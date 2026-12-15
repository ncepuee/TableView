$ErrorActionPreference = 'Stop'
if (!$IsWindows -or $env:GITHUB_ACTIONS -ne 'true') { throw 'Run on a Windows GitHub-hosted runner' }
$stage = Join-Path $env:RUNNER_TEMP ('tableview-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $stage | Out-Null
$installer = Join-Path $stage 'Obsidian.exe'
curl.exe --fail --silent --show-error --location --retry 3 --max-time 240 'https://github.com/obsidianmd/obsidian-releases/releases/download/v1.15.1/Obsidian-1.15.1.exe' --output $installer
if ($LASTEXITCODE -or (Get-FileHash -LiteralPath $installer -Algorithm SHA256).Hash -ne '218c7d30acc065355ce94719dd996d5e2a2347cde3811ea5dc29380583f02b58') {
    throw 'Unexpected Windows installer'
}
# Extract the official x64 bundle without installing it into the runner account.
7z.exe e -y "-o$stage" $installer '$PLUGINSDIR/app-64.7z' | Out-Null
if ($LASTEXITCODE) { throw 'Could not unpack the installer' }
$app = Join-Path $stage 'desktop'
7z.exe x -y "-o$app" (Join-Path $stage 'app-64.7z') | Out-Null
if ($LASTEXITCODE) { throw 'Could not unpack the desktop app' }
node tests/desktop/run.mjs (Join-Path $app 'Obsidian.exe')
if ($LASTEXITCODE) { throw 'Obsidian integration test failed' }
