# Verification report

Capabilities below are marked verified only when the corresponding check completed successfully. These checks reduce known defects; they do not prove that the application is bug-free or secure against every attack.

## Environment

- Node.js 24.14.1 and npm 11.11.0 are available.
- The bundled Python 3.12.14 environment was used for API checks.
- Docker is unavailable on this host, so PostgreSQL and Compose could not be started here.

## Completed checks

- Backend suite: `51 passed`, including authentication and CSRF, expiring/single-use reset links, session revocation, account-enumeration protection and limits, STARTTLS mail composition, optional SMTP configuration parsing, user isolation, quotas, voice routes, uploads, and stream handling.
- Ruff: `All checks passed`.
- Python dependency consistency: `pip check` passed.
- SQLite Alembic migration to `0003_password_reset_tokens` applied successfully; the reset-token table is present in the local database.
- Frontend strict TypeScript check: `npm run typecheck` passed.
- Frontend lint: `npm run lint` passed with 10 CSS selector-specificity warnings; no lint errors.
- Frontend production build: `npm run build` passed. The home page is dynamically rendered for the per-request nonce CSP.
- Live browser check: the app loaded at `http://localhost:3000/`; `/api/health/ready` returned `{"status":"ok","database":"ready"}` through the same-origin proxy.
- Live browser check: the rebuilt `/reset-password` page rendered both password fields from a fragment token and removed that token from the displayed URL after reading it.
- Live browser check: `/api/voice/voices` returned supported languages and NVIDIA voice options. The assistant UI loaded with language and voice selectors.
- The current API is running with `APP_ENV=development`, so `/api/docs` is intentionally available for local development. A separate production-config import check confirmed `docs_url`, `redoc_url`, and `openapi_url` are all disabled in production.
- Password-reset API behavior and STARTTLS mail composition were tested with mocked SMTP. The current API environment has no SMTP relay credentials, so real inbox delivery was not tested; configure the documented SMTP variables to enable it.
- Live browser check: the app HTML has nonce attributes on its script elements. A prior HTTP smoke check also verified a request-specific CSP nonce, security response headers, microphone permission limited to the app origin, and no `X-Powered-By` header.
- NVIDIA authentication/model discovery and a short non-sensitive chat completion succeeded in earlier checks. Live speech-to-text and text-to-speech inference were not run because they can consume provider quota.
- API tests verify that malformed validation input is not echoed, account-scoped quotas are enforced, and unexpected hosts are rejected.
- Compose YAML parses successfully. PostgreSQL is isolated from outbound networks, API and web ports bind to loopback, and the API trusts only the configured web-container forwarded address.
- CI pins GitHub Actions by commit SHA and includes Python/Node dependency audits; Dependabot is configured for weekly updates.

## Checks blocked by this host

- `npm audit --audit-level=high` could not contact `registry.npmjs.org` because DNS/network access is blocked. This is not a clean audit result. Run the CI audit in a network-enabled environment.
- `pip-audit` is not installed locally. CI installs it and runs `pip-audit --local`; that result is still pending a CI run.
- Direct shell requests to the local ports were blocked by the sandbox. Live HTTP checks were performed through the already-running browser instead.
- Docker Compose and PostgreSQL startup/migrations could not be exercised because Docker is not installed. SQLite migration tests passed; production PostgreSQL deployment still needs a real run.
- Live SMTP delivery and inbox-link behavior were not verified without provider credentials.
- Automated GPG backups, off-site storage, and restore drills are not implemented or verified. The repository documents a manual backup example only.

## Production work still required

- Configure and verify HTTPS/TLS, DNS, firewalling, and reverse-proxy behavior for the real deployment.
- Use shared rate-limit storage and provider billing alerts for multiple workers/replicas and strict spend control; current quotas are in-memory per process and are not a dollar budget.
- Configure authenticated TLS SMTP, email verification, MFA, durable idle-session tracking, monitoring, alert delivery, encrypted off-site backups, and tested restores before public exposure.
- Review the provider's data retention terms and run an independent security review against the deployed environment.

