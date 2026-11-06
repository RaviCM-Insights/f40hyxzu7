import hashlib
import time
from collections import OrderedDict, deque
from threading import Lock

_attempts: OrderedDict[str, deque[float]] = OrderedDict()
_lock = Lock()
_max_keys = 10_000


def _digest(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def _consume_limits(limits: list[tuple[str, int, int]]) -> int | None:
    now = time.monotonic()
    with _lock:
        active: list[tuple[str, deque[float], int, int]] = []
        for key, maximum, window_seconds in limits:
            bucket = _attempts.get(key)
            if bucket is not None:
                while bucket and now - bucket[0] >= window_seconds:
                    bucket.popleft()
                _attempts.move_to_end(key)
                if len(bucket) >= maximum:
                    return max(1, int(window_seconds - (now - bucket[0])))
            active.append((key, bucket or deque(), maximum, window_seconds))

        for key, bucket, _maximum, _window in active:
            if key not in _attempts and len(_attempts) >= _max_keys:
                _attempts.popitem(last=False)
            bucket.append(now)
            _attempts[key] = bucket
            _attempts.move_to_end(key)
    return None


def consume_request_limit(client_ip: str, normalized_email: str) -> int | None:
    return _consume_limits(
        [
            (f"request-email:{_digest(normalized_email)}", 3, 3_600),
            (f"request-ip:{_digest(client_ip)}", 20, 3_600),
        ]
    )


def consume_confirm_limit(client_ip: str, token_hash: str) -> int | None:
    return _consume_limits(
        [
            (f"confirm-ip:{_digest(client_ip)}", 10, 60),
            (f"confirm-token:{token_hash}", 5, 3_600),
        ]
    )


def clear_password_reset_limits() -> None:
    with _lock:
        _attempts.clear()
