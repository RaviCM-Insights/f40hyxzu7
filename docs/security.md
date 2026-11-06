# Security review and production checklist

## Implemented safeguards

- Passwords are hashed with Argon2; nonexistent-user logins perform a dummy Argon2 verification, login attempts are throttled per client IP, and failure logs never include credentials or email addresses.
- Password recovery uses cryptographically random, single-use tokens; only token hashes are stored, links expire, reset requests return an account-neutral message, requests are rate limited, and successful resets revoke existing sessions. Reset tokens are sent by authenticated TLS SMTP and kept in a URL fragment so they are not sent in HTTP requests or referrers.
- Signed session cookies are HTTP-only, configurable as `Secure`, and `SameSite=Lax` in development / `Strict` in production. Production uses `__Host-` cookie names. Mutating authenticated requests require a matching CSRF cookie and header, and browser mutations reject origins outside the configured allowlist.
- Session tokens carry a database-backed version. Logging out increments it, invalidating copied cookies across browsers; account deletion requires the current password and removes the account's records.
- CORS origins and API Host headers are configured with exact allowlists; wildcard origins and hosts are rejected. Credentials are enabled only for configured browser origins.
- Production rejects insecure origins/cookies, weak/default database credentials, and non-NVIDIA or non-HTTPS provider URLs. NVIDIA credentials cannot be forwarded to arbitrary URLs through environment misconfiguration.
- Production OpenAPI/Swagger routes are disabled. FastAPI validation responses omit submitted values and exception context so passwords and prompts are not echoed in 422 errors.
- Next.js renders with a per-request nonce CSP, disables inline event handlers, and restricts scripts, forms, frames, network connections, and media. The permissions policy allows microphone access only on the app's own origin, because voice input needs it.
- Request bodies are capped before FastAPI parses or spools multipart uploads; file-specific limits, per-account document count/storage quotas, and UTF-8/content checks also apply.
- API quotas limit chat requests per minute/day, tools, uploads, and speech. Uvicorn caps concurrent requests. Quota state is bounded in memory and applies to a single API process; production replicas require shared rate limiting and durable financial-budget alerts.
- The API's throttle key tables are memory-bounded. Compose binds published ports to loopback, isolates PostgreSQL from outbound networks, allows only the API outbound access for NVIDIA, and trusts forwarded client addresses only from the fixed web-container IP.
- Docker runtime processes use non-root users; SQLAlchemy exceptions hide bound parameter values from logs.
- API responses use `Cache-Control: no-store`; logout and account deletion clear browser cache, cookies, and storage.
- ORM queries for conversations, memories, documents, and tools are scoped to the authenticated user. Deleting an account cascades through private records.
- Uploads accept only `.txt` and `.md`, enforce a byte limit, require UTF-8, and store extracted text rather than executing or serving uploaded files.
- Calculator expressions are parsed through a strict AST allowlist; no `eval`, shell, filesystem, or arbitrary tool name is available.
- Audit rows omit prompts, tool input, passwords, cookies, and provider credentials.
- The NVIDIA key stays on the API server. API errors are returned in a sanitized form.
- Voice routes require a signed-in account and CSRF protection. Microphone audio is converted in the browser to a short WAV recording, sent to the API only after the user stops recording, and forwarded to NVIDIA for transcription; this application does not store audio.
- Speech endpoint calls are rate limited per account to cap accidental loops and API-key abuse.
- User prompts and selected context are transmitted to NVIDIA to generate an answer. Review NVIDIA's data handling and retention before using sensitive information.

## Required before public deployment

- Set `APP_ENV=production`, a unique random `SECRET_KEY` (32+ characters), a random PostgreSQL password (24+ characters), exact deployment `API_ALLOWED_HOSTS` and HTTPS `API_CORS_ORIGINS`, `AUTH_COOKIE_SECURE=true`, `AUTH_COOKIE_SAMESITE=strict`, and TLS termination. Production configuration rejects development secrets and credentials.
- Put the web app and API behind one HTTPS origin or explicitly configure a secure same-site deployment. Verify cookie, CSRF, CORS, and reverse-proxy behavior in that environment.
- Set Uvicorn's `FORWARDED_ALLOW_IPS` to the exact trusted proxy address for the deployment. Never expose the API directly while trusting arbitrary forwarded headers.
- Replace in-process request quotas with shared storage when using multiple workers/replicas; configure provider billing caps/alerts because request quotas are not an exact dollar budget.
- Configure a supported NVIDIA model and valid key; review provider data handling/retention for the account and jurisdiction.
- Configure encrypted off-site PostgreSQL backups, test restores, upgrades, monitoring, log retention, and alerting. The repository only documents a manual GPG backup example; it does not automate backups or alerts.
- Configure a real authenticated SMTP relay and sender address; email delivery is not usable until these are supplied. Add account email verification, MFA, and account abuse controls before opening registration to the public.
- Add malware scanning if the accepted upload types expand beyond inert UTF-8 text/Markdown; uploads are currently stored as database text, never executed or served as files.
- Add a shared provider-usage ledger or provider billing alerts for strict monthly spend enforcement. Current code limits call count and output tokens per process, not monetary usage.
- Review dependency audit results and run the test suite against the production database version.

This is an application baseline, not a completed third-party penetration test. Email verification, MFA, durable idle-session tracking, shared distributed quotas, automated encrypted off-site backups, alert delivery, SMTP provider setup, and production TLS/firewall settings remain deployment work. Review the code and hosting configuration before public exposure.

