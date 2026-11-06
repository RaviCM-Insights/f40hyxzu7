# Windows desktop build

The installer wraps the existing Next.js app in Electron and packages the FastAPI service as a Windows sidecar. On first launch, the API creates and migrates a private SQLite database under the current Windows user's app-data folder. PostgreSQL, Docker, Node.js, and Python are not needed after installation.

## Build the installer

From the repository root in PowerShell:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
& .\apps\desktop\scripts\build-windows.ps1
```

The script uses `apps/api/.venv` if present, otherwise Python 3.12 from the Windows `py` launcher. It builds the web production output, stages production-only web dependencies, bundles the API, then creates an NSIS installer. The first build needs network access to download npm and PyInstaller packages.

The installer is written to:

```text
apps/desktop/release/Personal-AI-Assistant-Setup-0.1.0.exe
```

## First run and NVIDIA key

Install and open **Personal AI Assistant**. Use **Settings → NVIDIA API key…** to save a key. The app encrypts the key using Electron's Windows secure storage and restarts its API service after saving. The key is never bundled into the executable or written to the repository `.env` file.

The packaged API receives `NVIDIA_API_KEY`, `NVIDIA_BASE_URL` (default `https://integrate.api.nvidia.com/v1`), and `NVIDIA_MODEL` (default `meta/muse-glimmer-30b`). Use the `NVIDIA_BASE_URL` spelling. NVIDIA chat requests require a model ID available to your account; `auto` is not a model ID, so the desktop launcher falls back to the configured NVIDIA default when `NVIDIA_MODEL=auto` is inherited from Windows.

App data (SQLite database, encrypted credentials, and logs) is stored in the Windows user profile's Electron app-data directory. Use **Help → Open app data folder** to find it.

The desktop app uses the existing backend and frontend features. Voice transcription/synthesis and model responses need network connectivity to NVIDIA. Password-reset email still requires SMTP configuration; the local desktop installer does not provision an email server.

## Background voice assistant

The Windows desktop build includes a separate local voice assistant. It starts listening when the app opens, stays active when the main window is hidden, and appears in the system tray. Say “Hey Assistant” or “Hey Nova”, then make one request. Right-click the tray icon to pause or resume listening, open the app, enable start-at-sign-in, or exit.

The wake phrase and spoken reply use the installed English (United States) Windows speech recognizer and voice. The assistant uses Ollama on 127.0.0.1 with the qwen3:1.7b model for file requests. It does not send assistant speech or file contents to NVIDIA.

Install Ollama from its official Windows download page, then run ollama pull qwen3:1.7b in PowerShell. The model download is about 1.4 GB. Set LOCAL_ASSISTANT_MODEL before starting the app to use a different locally installed Ollama model.

The assistant can search filenames and readable text in Documents, Desktop, and Downloads; read or summarize text-based documents and Word .docx files; open files; create .txt, .md, or .docx drafts in Documents\VoiceAssistant\Output; and move, rename, or delete files after spoken confirmation. It never overwrites an existing file and does not run arbitrary shell commands. PDF reading and spreadsheet editing are not included in this first version.

## Troubleshooting

- If the installer build fails, read the PowerShell error and rerun after resolving the named prerequisite. The build script does not inspect `.env`.
- Startup diagnostics are in `assistant-desktop.log` in the app data folder.
- Windows may show an unknown-publisher warning because this local build is unsigned. A trusted publisher certificate is needed to sign a distributed release.
- Image OCR requires Tesseract to be installed on Windows; normal text, PDF, Office, CSV, and audio features use the packaged dependencies.
