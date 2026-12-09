param([int]$Port = 8765)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path $PSScriptRoot).Path.TrimEnd('\')
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:$Port/")
$listener.Start()
$mimeTypes = @{
  '.css' = 'text/css; charset=utf-8'
  '.html' = 'text/html; charset=utf-8'
  '.ico' = 'image/x-icon'
  '.js' = 'text/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.png' = 'image/png'
  '.svg' = 'image/svg+xml'
  '.webmanifest' = 'application/manifest+json; charset=utf-8'
}

Write-Output "Checkmate disponible en http://127.0.0.1:$Port/"
$running = $true
while ($running) {
  $context = $listener.GetContext()
  $response = $context.Response
  $relativePath = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath.TrimStart('/')).Replace('/', '\')

  if ($relativePath -eq '_stop') {
    $bytes = [Text.Encoding]::UTF8.GetBytes('Checkmate detenido.')
    $response.StatusCode = 200
    $response.ContentType = 'text/plain; charset=utf-8'
    $response.ContentLength64 = $bytes.Length
    $response.OutputStream.Write($bytes, 0, $bytes.Length)
    $response.Close()
    $running = $false
    continue
  }

  if ([string]::IsNullOrWhiteSpace($relativePath)) {
    $relativePath = 'index.html'
  }

  $filePath = [IO.Path]::GetFullPath((Join-Path $root $relativePath))
  if (-not $filePath.StartsWith($root + '\', [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $filePath -PathType Leaf)) {
    $response.StatusCode = 404
    $response.Close()
    continue
  }

  try {
    $bytes = [IO.File]::ReadAllBytes($filePath)
    $extension = [IO.Path]::GetExtension($filePath).ToLowerInvariant()
    $response.StatusCode = 200
    $response.ContentType = if ($mimeTypes.ContainsKey($extension)) { $mimeTypes[$extension] } else { 'application/octet-stream' }
    $response.Headers['X-Content-Type-Options'] = 'nosniff'
    $response.Headers['Cache-Control'] = 'no-cache'
    $response.ContentLength64 = $bytes.Length
    $response.OutputStream.Write($bytes, 0, $bytes.Length)
  } catch {
    Write-Error "No se pudo servir '$filePath': $($_.Exception.Message)"
    $response.StatusCode = 500
  } finally {
    $response.Close()
  }
}

$listener.Stop()
$listener.Close()
