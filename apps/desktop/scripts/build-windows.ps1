$ErrorActionPreference = "Stop"

$desktopRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$repoRoot = (Resolve-Path (Join-Path $desktopRoot "..\..")).Path
$apiRoot = Join-Path $repoRoot "apps\api"
$webRoot = Join-Path $repoRoot "apps\web"
$buildRoot = Join-Path $desktopRoot "build"
$webStageRoot = Join-Path $webRoot ".desktop-build"
$webSource = Join-Path $webStageRoot "web-source"
$webRuntime = Join-Path $buildRoot "web-runtime"
$backendOutput = Join-Path $buildRoot "backend"

$python = Join-Path $apiRoot ".venv\Scripts\python.exe"
if (-not (Test-Path $python)) {
  $pythonCommand = Get-Command py -ErrorAction SilentlyContinue
  if ($pythonCommand) {
    $python = "py"
  } else {
    $pythonCommand = Get-Command python -ErrorAction SilentlyContinue
    if (-not $pythonCommand) { throw "Install Python 3.11+ or create apps\api\.venv before building the desktop app." }
    $python = $pythonCommand.Source
  }
}

if ($python -eq "py") {
  & py -3.12 -c "import sys; print(sys.version)"
  if ($LASTEXITCODE -ne 0) { throw "Python 3.12 is required for the Windows API bundle." }
  $pythonArgs = @("-3.12")
} else {
  $pythonArgs = @()
}

$sslModulePath = (& $python @pythonArgs -c "import ssl; print(ssl.__file__)").Trim()
if ($LASTEXITCODE -ne 0) { throw "Could not locate the Python SSL module for the API bundle." }
$sslDenylist = Join-Path (Split-Path $sslModulePath -Parent) "codex-rejected-cas.pem"
$sslDataArgs = @()
if (Test-Path $sslDenylist) {
  $sslDataArgs = @("--add-data", "$sslDenylist;.")
}

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) { throw "Node.js and npm are required to package the desktop app." }

New-Item -ItemType Directory -Force -Path $buildRoot | Out-Null
$env:npm_config_cache = Join-Path $buildRoot "npm-cache"
foreach ($generated in @(
  @{ Path = $webSource; Root = $webStageRoot },
  @{ Path = $webRuntime; Root = $buildRoot },
  @{ Path = $backendOutput; Root = $buildRoot }
)) {
  $resolvedTarget = [System.IO.Path]::GetFullPath($generated.Path)
  $resolvedAllowedRoot = [System.IO.Path]::GetFullPath($generated.Root) + [System.IO.Path]::DirectorySeparatorChar
  if (-not $resolvedTarget.StartsWith($resolvedAllowedRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "Refusing to clean a generated path outside its build folder: $resolvedTarget"
  }
  if (Test-Path $resolvedTarget) { Remove-Item -LiteralPath $resolvedTarget -Recurse -Force }
}
New-Item -ItemType Directory -Force -Path $webStageRoot, $webSource, $webRuntime, $backendOutput | Out-Null

# Copy only source files and exclude every environment file so the desktop build
# cannot read or embed development secrets from the web workspace.
$excludedDirectories = @("node_modules", ".next", ".git", ".venv", "venv", ".npm-cache", ".desktop-build")
$excludedFiles = @(".env*")
& robocopy $webRoot $webSource /E /XD $excludedDirectories /XF $excludedFiles /NFL /NDL /NJH /NJS /NP
if ($LASTEXITCODE -ge 8) { throw "Could not stage the web source for a clean desktop build." }

Push-Location $webSource
try {
  $sourceNodeModules = Join-Path $webRoot "node_modules"
  if (Test-Path (Join-Path $sourceNodeModules "next\package.json")) {
    Copy-Item -LiteralPath $sourceNodeModules -Destination (Join-Path $webSource "node_modules") -Recurse
  } else {
    npm ci
    if ($LASTEXITCODE -ne 0) { throw "Could not install web build dependencies." }
  }
  $env:NEXT_TELEMETRY_DISABLED = "1"
  $env:NEXT_PUBLIC_API_BASE_URL = "/api"
  $env:API_INTERNAL_URL = "http://127.0.0.1:8000"
  npm run build
  if ($LASTEXITCODE -ne 0) { throw "The Next.js production build failed." }
} finally { Pop-Location }

Copy-Item -LiteralPath (Join-Path $webSource ".next") -Destination (Join-Path $webRuntime ".next") -Recurse
Copy-Item -LiteralPath (Join-Path $webSource "package.json") -Destination $webRuntime
Copy-Item -LiteralPath (Join-Path $webSource "package-lock.json") -Destination $webRuntime
Copy-Item -LiteralPath (Join-Path $webSource "next.config.mjs") -Destination $webRuntime
Copy-Item -LiteralPath (Join-Path $webSource "node_modules") -Destination (Join-Path $webRuntime "node_modules") -Recurse
Push-Location $webRuntime
try {
  npm prune --omit=dev --ignore-scripts --offline
  if ($LASTEXITCODE -ne 0) { throw "Could not trim the web runtime to production dependencies." }
} finally { Pop-Location }

if (Test-Path $webSource) {
  $resolvedSource = [System.IO.Path]::GetFullPath($webSource)
  $resolvedStageRoot = [System.IO.Path]::GetFullPath($webStageRoot) + [System.IO.Path]::DirectorySeparatorChar
  if (-not $resolvedSource.StartsWith($resolvedStageRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "Refusing to remove a staged path outside the web build folder: $resolvedSource"
  }
  Remove-Item -LiteralPath $resolvedSource -Recurse -Force -ErrorAction SilentlyContinue
}

Push-Location $apiRoot
try {
  if ($python -eq "py") {
    & py -3.12 -m pip install --no-build-isolation .
    if ($LASTEXITCODE -ne 0) { throw "Could not install the API package into the build Python environment." }
    & py -3.12 -m pip install "pyinstaller>=6.11,<7"
    if ($LASTEXITCODE -ne 0) { throw "Could not install PyInstaller." }
    & py -3.12 -m PyInstaller --noconfirm --clean --onefile --console --specpath (Join-Path $buildRoot "spec") --name personal-assistant-api --distpath $backendOutput --workpath (Join-Path $buildRoot "pyinstaller") --paths $apiRoot --add-data "$apiRoot\migrations;migrations" --add-data "$apiRoot\alembic.ini;." @sslDataArgs --collect-all app --collect-all alembic --collect-all sqlalchemy --collect-all fastapi --collect-all starlette --collect-all uvicorn --collect-all pydantic --collect-all pydantic_settings --collect-all httpx --collect-all certifi --collect-all openai --collect-all grpc --collect-all riva --collect-all pytesseract --collect-all PIL --collect-all docx --collect-all pptx --collect-all openpyxl --collect-all pypdf --collect-all pwdlib --collect-all argon2 --collect-all jwt --collect-all tzdata (Join-Path $apiRoot "desktop_launcher.py")
  } else {
    & $python @pythonArgs -m pip install --no-build-isolation .
    if ($LASTEXITCODE -ne 0) { throw "Could not install the API package into the build Python environment." }
    & $python @pythonArgs -m pip install "pyinstaller>=6.11,<7"
    if ($LASTEXITCODE -ne 0) { throw "Could not install PyInstaller." }
    & $python @pythonArgs -m PyInstaller --noconfirm --clean --onefile --console --specpath (Join-Path $buildRoot "spec") --name personal-assistant-api --distpath $backendOutput --workpath (Join-Path $buildRoot "pyinstaller") --paths $apiRoot --add-data "$apiRoot\migrations;migrations" --add-data "$apiRoot\alembic.ini;." @sslDataArgs --collect-all app --collect-all alembic --collect-all sqlalchemy --collect-all fastapi --collect-all starlette --collect-all uvicorn --collect-all pydantic --collect-all pydantic_settings --collect-all httpx --collect-all certifi --collect-all openai --collect-all grpc --collect-all riva --collect-all pytesseract --collect-all PIL --collect-all docx --collect-all pptx --collect-all openpyxl --collect-all pypdf --collect-all pwdlib --collect-all argon2 --collect-all jwt --collect-all tzdata (Join-Path $apiRoot "desktop_launcher.py")
  }
  if ($LASTEXITCODE -ne 0) { throw "The API executable build failed." }
} finally { Pop-Location }

Push-Location $desktopRoot
try {
  if (-not (Test-Path (Join-Path $desktopRoot "node_modules\electron-builder"))) {
    npm install
    if ($LASTEXITCODE -ne 0) { throw "Could not install Electron packaging dependencies." }
  }
  if (-not (Test-Path (Join-Path $desktopRoot "node_modules\electron\dist\electron.exe"))) {
    if (-not $env:ELECTRON_MIRROR) { $env:ELECTRON_MIRROR = "https://npmmirror.com/mirrors/electron/" }
    node (Join-Path $desktopRoot "node_modules\electron\install.js")
    if ($LASTEXITCODE -ne 0) { throw "Could not download the Electron Windows runtime." }
  }
  npm run dist:win
  if ($LASTEXITCODE -ne 0) { throw "The Windows installer build failed." }
} finally { Pop-Location }

Write-Host "Windows installer created in: $(Join-Path $desktopRoot 'release')"
