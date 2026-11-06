# Architecture and first milestone

## Release scope

The first release is a single-user-ready, multi-account web application with account isolation. It includes email/password authentication, persistent conversations, provider-backed streaming chat, user-controlled memories, text/Markdown documents, lexical retrieval with source cards, calculator and time tools, export/deletion, browser-recorded multilingual transcription, multilingual spoken replies, PostgreSQL migrations, and a responsive web client. No email/calendar integration, semantic embeddings, or autonomous consequential actions are presented as active.

## Component flow

```mermaid
flowchart LR
  Browser[Next.js web client] -->|same-origin /api, HttpOnly session + CSRF header| API[FastAPI]
  API --> Auth[Authentication and account isolation]
  API --> Orchestrator[Assistant orchestration]
  Orchestrator --> Memory[Approved memory retrieval]
  Orchestrator --> Knowledge[Text/Markdown chunk search]
  Orchestrator --> Provider[LLM provider interface]
  Provider --> NVIDIA[NVIDIA NIM Chat Completions API]
  Browser -->|WAV after the user stops recording| Speech[Voice API]
  Speech --> ASR[NVIDIA multilingual ASR]
  Speech --> TTS[NVIDIA multilingual TTS]
  Desktop[Windows Electron tray] -->|starts and manages| Listener[Windows local speech listener]
  Listener -->|wake phrase and dictation| LocalAssistant[Local file assistant]
  LocalAssistant -->|HTTP on loopback| Ollama[Locally installed Ollama model]
  LocalAssistant -->|allowlisted operations| UserFiles[Documents, Desktop, Downloads]
  API --> Tools[Allowlisted tools and audit]
  Auth --> DB[(PostgreSQL)]
  Orchestrator --> DB
  Memory --> DB
  Knowledge --> DB
  Tools --> DB
```

The API owns secrets and data access. The browser never receives the provider key. Every query for private data includes the authenticated account ID. Session cookies are HTTP-only, same-site, and paired with a double-submit CSRF token. Production should place the web app and API behind one HTTPS origin (the included Next.js rewrite does that for browser traffic).

## Technology and dependency decisions

- Next.js App Router, React, strict TypeScript, and Tailwind CSS for the client.
- FastAPI, Pydantic settings/schemas, SQLAlchemy 2.x, Alembic, and PostgreSQL for the API and persistence.
- NVIDIA NIM client behind an `LLMProvider` protocol; the model ID is server configured or selected from models returned by the configured account.
- Argon2 password hashing and signed short-lived session cookies. No API credential is saved in a browser setting.
- Plain-text chunk search is the initial document index. pgvector is deferred until embedding search is needed.
- Redis is omitted because this local first release does not need distributed jobs or cache. The small auth throttle is process-local and must be replaced by shared rate limiting before a multi-worker public deployment.
- Docker Compose provides PostgreSQL, API migrations/startup, and the web service. Python checks ran with the bundled runtime; Docker is unavailable on this host, so Compose and PostgreSQL startup could not be executed here.

## Request/data boundaries

1. Browser sends same-origin API requests with cookies and `X-CSRF-Token` on state changes.
2. FastAPI validates CSRF, session, payload limits, ownership, and tool schemas.
3. The orchestrator loads only recent messages and the account's relevant approved memories/document passages.
4. Provider output streams as server-sent events and is persisted after successful completion.
5. Audit rows record tool names, outcome, and time; they omit prompt contents and arguments.

## Assumptions and open decisions

- NVIDIA NIM is the configured provider. A valid NVIDIA API key and a model available to that key are required for real responses.
- Speech models support a finite language set. The voice picker reflects the runtime voice list and does not claim universal language coverage.
- Accounts are independent; there is no public self-service account recovery in this first cut.
- Uploads support `.txt`, `.md`, `.pdf`, `.csv`, `.docx`, `.xlsx`, and `.pptx`, capped at 1 MiB by default. Extracted text is stored in PostgreSQL, not the filesystem.
- The initial memory/document search is lexical, not semantic. Results are useful for exact terms, but less capable for paraphrases.
- Public deployment requires HTTPS, a strong secret, allowed-origin review, shared rate limiting, backups, and operational monitoring.

