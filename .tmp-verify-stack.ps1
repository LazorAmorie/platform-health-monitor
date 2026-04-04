$ErrorActionPreference = 'Stop'

$root = 'D:\Geo\Project\platform-health-monitor'
$edgePath = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'

$serverLog = Join-Path $root '.tmp-server.log'
$serverErr = Join-Path $root '.tmp-server.err'
$exampleLog = Join-Path $root '.tmp-example.log'
$exampleErr = Join-Path $root '.tmp-example.err'
$dashboardLog = Join-Path $root '.tmp-dashboard.log'
$dashboardErr = Join-Path $root '.tmp-dashboard.err'
$resultsPath = Join-Path $root '.tmp-verify-results.txt'

function Wait-Http {
  param(
    [string]$Url,
    [int]$Attempts = 120,
    [int]$DelayMs = 1000
  )

  for ($attempt = 0; $attempt -lt $Attempts; $attempt++) {
    try {
      Invoke-WebRequest -UseBasicParsing $Url | Out-Null
      return $true
    } catch {
      Start-Sleep -Milliseconds $DelayMs
    }
  }

  return $false
}

function Stop-ListeningPorts {
  param([int[]]$Ports)

  Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
    Where-Object { $Ports -contains $_.LocalPort } |
    Select-Object -ExpandProperty OwningProcess -Unique |
    ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }
}

function Tail-IfExists {
  param([string]$Path)

  if (Test-Path $Path) {
    Get-Content $Path -Tail 80
  }
}

$server = $null
$example = $null
$dashboard = $null

try {
  Stop-ListeningPorts -Ports @(3000, 4000, 5000)
  Remove-Item $serverLog,$serverErr,$exampleLog,$exampleErr,$dashboardLog,$dashboardErr -ErrorAction SilentlyContinue
  Remove-Item $resultsPath -ErrorAction SilentlyContinue

  $env:DB_HOST = '127.0.0.1'
  $env:DB_PORT = '55432'
  $env:DB_USER = 'monitor'
  $env:DB_PASSWORD = '5002'
  $env:DB_NAME = 'platform_health'
  $server = Start-Process node `
    -WorkingDirectory (Join-Path $root 'server') `
    -ArgumentList 'src/index.js' `
    -RedirectStandardOutput $serverLog `
    -RedirectStandardError $serverErr `
    -PassThru

  if (-not (Wait-Http -Url 'http://127.0.0.1:4000/health' -Attempts 60 -DelayMs 500)) {
    throw 'Server did not become ready on port 4000.'
  }

  $env:MONITOR_SERVER = 'http://127.0.0.1:4000'
  $env:PORT = '5000'
  $example = Start-Process node `
    -WorkingDirectory (Join-Path $root 'examples\express-app') `
    -ArgumentList 'index.js' `
    -RedirectStandardOutput $exampleLog `
    -RedirectStandardError $exampleErr `
    -PassThru

  if (-not (Wait-Http -Url 'http://127.0.0.1:5000/api/hello' -Attempts 60 -DelayMs 500)) {
    throw 'Example app did not become ready on port 5000.'
  }

  $env:NEXT_PUBLIC_MONITOR_SERVER = 'http://127.0.0.1:4000'
  $dashboard = Start-Process node `
    -WorkingDirectory (Join-Path $root 'dashboard') `
    -ArgumentList 'node_modules/next/dist/bin/next','dev','--hostname','127.0.0.1','--port','3000' `
    -RedirectStandardOutput $dashboardLog `
    -RedirectStandardError $dashboardErr `
    -PassThru

  if (-not (Wait-Http -Url 'http://127.0.0.1:3000' -Attempts 120 -DelayMs 1000)) {
    throw 'Dashboard did not become ready on port 3000.'
  }

  Invoke-WebRequest -UseBasicParsing http://127.0.0.1:5000/api/users/42 | Out-Null
  Invoke-WebRequest -UseBasicParsing http://127.0.0.1:5000/api/products | Out-Null

  try {
    Invoke-WebRequest -UseBasicParsing http://127.0.0.1:5000/api/error | Out-Null
  } catch {
  }

  Start-Sleep -Seconds 4

  $services = @(Invoke-RestMethod http://127.0.0.1:4000/services)
  $metrics = @(Invoke-RestMethod 'http://127.0.0.1:4000/metrics?service=example-service&limit=10')
  $dom = & $edgePath --headless=new --disable-gpu --virtual-time-budget=10000 --dump-dom http://127.0.0.1:3000

  $results = @(
    "service_names=$($services.name -join ',')"
    "metric_endpoints=$($metrics.endpoint -join ',')"
    "dom_has_observed=$([bool]($dom -match 'Observed services'))"
    "dom_has_example_service=$([bool]($dom -match 'example-service'))"
    "dom_has_status_column=$([bool]($dom -match '>Status<'))"
  )

  Set-Content $resultsPath $results
  $results | ForEach-Object { Write-Output $_ }
} finally {
  if ($dashboard) {
    Stop-Process -Id $dashboard.Id -Force -ErrorAction SilentlyContinue
  }
  if ($example) {
    Stop-Process -Id $example.Id -Force -ErrorAction SilentlyContinue
  }
  if ($server) {
    Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue
  }
}
