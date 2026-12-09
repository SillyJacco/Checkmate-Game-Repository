$ErrorActionPreference = 'Stop'
$url = 'http://127.0.0.1:8765/_stop'

try {
  Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 3 | Out-Null
  Write-Output 'Servidor local de Checkmate detenido.'
} catch {
  Write-Output 'El servidor local de Checkmate ya estaba detenido.'
}
