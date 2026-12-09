$ErrorActionPreference = 'Stop'
$desktop = [Environment]::GetFolderPath('Desktop')
$shortcutPath = Join-Path $desktop 'Checkmate.lnk'
$targetPath = Join-Path $PSScriptRoot 'Iniciar Checkmate.bat'
$iconPath = Join-Path $PSScriptRoot 'assets\checkmate.ico'
$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = $targetPath
$shortcut.WorkingDirectory = $PSScriptRoot
$shortcut.Description = 'Abrir Checkmate: El último reino'
$shortcut.IconLocation = "$iconPath,0"
$shortcut.Save()
Write-Output "Acceso directo creado: $shortcutPath"
