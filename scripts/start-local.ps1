[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$localRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$localBackend = Join-Path $localRoot 'backend'
$localFrontend = Join-Path $localRoot 'frontend'
$localNode = (Get-Command node.exe -ErrorAction Stop).Source
$localNpm = (Get-Command npm.cmd -ErrorAction Stop).Source
$localDocker = (Get-Command docker.exe -ErrorAction Stop).Source

# Read only public connection settings; credentials stay in the existing .env files.
$localSettingsProbe = @'
try {
const fs=require("node:fs"),path=require("node:path");
const backend=process.argv[2],frontend=process.argv[3];
const dotenv=require(path.join(backend,"node_modules/dotenv"));
const b=dotenv.parse(fs.readFileSync(path.join(backend,".env")));
const f=dotenv.parse(fs.readFileSync(path.join(frontend,".env.local")));
const db=new URL(b.DATABASE_URL),redis=new URL(b.REDIS_URL),site=new URL(b.FRONTEND_URL);
const port=Number(b.PORT),api="http://127.0.0.1:"+port;
if(b.NODE_ENV!=="development"||db.hostname!=="127.0.0.1"||db.port!=="55432"||db.pathname!=="/press_release"||
   !["postgres:","postgresql:"].includes(db.protocol)||redis.protocol!=="redis:"||redis.hostname!=="127.0.0.1"||redis.port!=="56379"||
   b.REDIS_ENABLED==="false"||site.protocol!=="http:"||!["localhost","127.0.0.1"].includes(site.hostname)||site.origin!==b.FRONTEND_URL||
   !Number.isInteger(port)||port<1||port>65535)throw Error("Expected the existing local development PostgreSQL, Redis and frontend configuration");
for(const key of ["LOCAL_API_ORIGIN","PUBLIC_API_BASE_URL"])if(f[key]&&f[key]!==api)throw Error(key+" must match the local backend origin");
if(f.SITE_URL&&f.SITE_URL!==site.origin)throw Error("SITE_URL must match backend FRONTEND_URL");
console.log(JSON.stringify({api,site:site.origin,host:site.hostname,frontendPort:Number(site.port||80)}));
} catch {
  console.error("Local configuration validation failed. Check the existing development environment files and loopback service URLs.");
  process.exitCode=1;
}
'@
$localSettingsJson = $localSettingsProbe | & $localNode --input-type=commonjs - $localBackend $localFrontend
if ($LASTEXITCODE -ne 0) { throw 'Could not validate local environment files. Existing configuration was preserved.' }
$localSettings = $localSettingsJson | ConvertFrom-Json
$localHash = [Security.Cryptography.SHA256]::Create()
try { $localKey = ([BitConverter]::ToString($localHash.ComputeHash([Text.Encoding]::UTF8.GetBytes($localRoot)))).Replace('-','').Substring(0,12) }
finally { $localHash.Dispose() }
$localLogs = Join-Path ([IO.Path]::GetTempPath()) ('the-press-release-' + $localKey)
$null = New-Item -ItemType Directory -Path $localLogs -Force

function Test-LocalDocker {
    try { & $localDocker info --format '{{.ServerVersion}}' *> $null; return $LASTEXITCODE -eq 0 }
    catch { return $false }
}

function Test-LocalHttp([string]$Url, [switch]$JsonHealth) {
    try {
        $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 10
        if ($response.StatusCode -ne 200) { return $false }
        if ($JsonHealth) { return ($response.Content | ConvertFrom-Json).status -eq 'ok' }
        return $true
    } catch { return $false }
}

function Wait-LocalHttp([string]$Url, [switch]$JsonHealth) {
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        if (Test-LocalHttp -Url $Url -JsonHealth:$JsonHealth) { return }
        Start-Sleep -Seconds 1
    }
    throw "Service did not become ready: $Url. Check logs in $localLogs"
}

function Invoke-LocalNpm([string]$Directory, [string]$Script) {
    Push-Location -LiteralPath $Directory
    try {
        & $localNpm run $Script
        if ($LASTEXITCODE -ne 0) { throw "npm run $Script failed" }
    } finally { Pop-Location }
}

function Assert-LocalPortFree([int]$Port) {
    if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) {
        throw "Port $Port is occupied by a service that is not healthy. Close its existing terminal and run this script again."
    }
}

function Start-LocalNode([string]$Name, [string]$Directory, [string]$Script, [string[]]$ExtraArguments = @()) {
    $savedNodeEnv = [Environment]::GetEnvironmentVariable('NODE_ENV','Process')
    try {
        $env:NODE_ENV = 'development'
        $arguments = @('"' + $Script + '"') + $ExtraArguments
        return Start-Process -FilePath $localNode -ArgumentList $arguments -WorkingDirectory $Directory -WindowStyle Hidden -PassThru `
            -RedirectStandardOutput (Join-Path $localLogs ($Name + '.out.log')) -RedirectStandardError (Join-Path $localLogs ($Name + '.err.log'))
    } finally { [Environment]::SetEnvironmentVariable('NODE_ENV',$savedNodeEnv,'Process') }
}

if (-not (Test-LocalDocker)) {
    Write-Host 'Starting Docker Desktop...'
    & $localDocker desktop start
    if ($LASTEXITCODE -ne 0) { throw 'Docker Desktop could not start' }
    for ($attempt = 0; $attempt -lt 120 -and -not (Test-LocalDocker); $attempt++) { Start-Sleep -Seconds 1 }
    if (-not (Test-LocalDocker)) { throw 'Docker Desktop is not ready. Finish its startup, then rerun this script.' }
}

Push-Location -LiteralPath $localBackend
try {
    & $localDocker compose -p tpr_phase2b up -d --wait --pull never --no-build postgres redis
    if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL and Redis did not become healthy' }
} finally { Pop-Location }
Invoke-LocalNpm -Directory $localBackend -Script 'db:migrate:deploy'

if (-not (Test-LocalHttp -Url ($localSettings.api + '/health') -JsonHealth)) {
    Assert-LocalPortFree -Port ([Uri]$localSettings.api).Port
    Invoke-LocalNpm -Directory $localBackend -Script 'build'
    $null = Start-LocalNode -Name 'backend' -Directory $localBackend -Script (Join-Path $localBackend 'dist/main.js')
}
Wait-LocalHttp -Url ($localSettings.api + '/health/ready') -JsonHealth

$localWorkerPath = Join-Path $localBackend 'dist/publishing/worker.js'
$localWorkers = @(Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object {
    ([string]$_.CommandLine).IndexOf($localWorkerPath,[StringComparison]::OrdinalIgnoreCase) -ge 0
})
if (-not $localWorkers.Count) {
    if (-not (Test-Path -LiteralPath $localWorkerPath)) { throw 'The publication worker is not built. Build the backend before starting it.' }
    $localWorker = Start-LocalNode -Name 'worker' -Directory $localBackend -Script $localWorkerPath
    for ($attempt = 0; $attempt -lt 40; $attempt++) {
        if ($localWorker.HasExited) { throw "Publication worker exited. Check logs in $localLogs" }
        if (Select-String -LiteralPath (Join-Path $localLogs 'worker.out.log') -SimpleMatch 'Publication worker ready' -Quiet -ErrorAction SilentlyContinue) { break }
        Start-Sleep -Milliseconds 250
    }
    if (-not (Select-String -LiteralPath (Join-Path $localLogs 'worker.out.log') -SimpleMatch 'Publication worker ready' -Quiet)) {
        throw "Publication worker did not report ready. Check logs in $localLogs"
    }
}

if (-not (Test-LocalHttp -Url ($localSettings.site + '/'))) {
    # A running development server can need time to compile its first page.
    if (-not (Get-NetTCPConnection -LocalPort $localSettings.frontendPort -State Listen -ErrorAction SilentlyContinue)) {
        $null = Start-LocalNode -Name 'frontend' -Directory $localFrontend -Script (Join-Path $localFrontend 'server.mjs') `
            -ExtraArguments @('--dev','--hostname',$localSettings.host,'--port',[string]$localSettings.frontendPort)
    }
}
Wait-LocalHttp -Url ($localSettings.site + '/')
Wait-LocalHttp -Url ($localSettings.site + '/api/health/ready') -JsonHealth

$localCorsProbe = @'
(async()=>{const api=process.argv[2],site=process.argv[3];
const preflight=origin=>fetch(api+"/auth/login",{method:"OPTIONS",headers:{Origin:origin,"Access-Control-Request-Method":"POST","Access-Control-Request-Headers":"content-type,x-csrf-token"}});
const allowed=await preflight(site),denied=await preflight("https://untrusted.example");
if(allowed.headers.get("access-control-allow-origin")!==site||allowed.headers.get("access-control-allow-credentials")!=="true"||denied.headers.has("access-control-allow-origin"))throw Error("CORS validation failed");
console.log("CORS verified: configured frontend allowed with credentials; untrusted origin rejected.");
})().catch(error=>{console.error(error.message);process.exitCode=1;});
'@
$localCorsProbe | & $localNode --input-type=commonjs - $localSettings.api $localSettings.site
if ($LASTEXITCODE -ne 0) { throw 'Frontend/backend CORS validation failed' }
Write-Host "The Press Release is ready: $($localSettings.site)"
Write-Host "API, PostgreSQL, Redis, publication worker and same-origin proxy are ready. Runtime logs: $localLogs"
