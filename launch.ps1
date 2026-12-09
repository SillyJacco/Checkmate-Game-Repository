$ErrorActionPreference = 'Stop'
$url = 'http://127.0.0.1:8765/'
$serverReady = $false

try {
  $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
  $serverReady = $response.StatusCode -eq 200 -and $response.Content -match '<title>CHECKMATE</title>'
} catch {
  $serverReady = $false
}

if (-not $serverReady) {
  $serverPath = Join-Path $PSScriptRoot 'serve.ps1'
  $arguments = '-NoProfile -ExecutionPolicy Bypass -File "' + $serverPath + '"'
  Start-Process -FilePath 'powershell.exe' -ArgumentList $arguments -WindowStyle Hidden

  for ($attempt = 0; $attempt -lt 40; $attempt++) {
    Start-Sleep -Milliseconds 250
    try {
      $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
      if ($response.StatusCode -eq 200 -and $response.Content -match '<title>CHECKMATE</title>') {
        $serverReady = $true
        break
      }
    } catch {
      $serverReady = $false
    }
  }
}

if (-not $serverReady) {
  throw 'No se pudo iniciar el servidor local de Checkmate en el puerto 8765.'
}

Start-Process $url
