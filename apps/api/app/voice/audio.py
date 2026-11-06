import io
import wave

MAX_RECORDING_SECONDS = 30
SAMPLE_RATE_HZ = 16_000


def validate_recording(audio: bytes) -> None:
    """Require a bounded, mono 16 kHz PCM WAV before forwarding it to NVIDIA."""
    try:
        with wave.open(io.BytesIO(audio), "rb") as recording:
            channels = recording.getnchannels()
            sample_width = recording.getsampwidth()
            sample_rate = recording.getframerate()
            frame_count = recording.getnframes()
            compression = recording.getcomptype()
            if (
                compression != "NONE"
                or channels != 1
                or sample_width != 2
                or sample_rate != SAMPLE_RATE_HZ
                or frame_count <= 0
                or frame_count > SAMPLE_RATE_HZ * MAX_RECORDING_SECONDS
            ):
                raise ValueError("unsupported WAV format or duration")
            if len(recording.readframes(frame_count)) != frame_count * channels * sample_width:
                raise ValueError("truncated WAV data")
    except (wave.Error, EOFError, OSError) as exc:
        raise ValueError("invalid WAV data") from exc
