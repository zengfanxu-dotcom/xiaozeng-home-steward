param(
  [switch]$NoOpen
)

$ErrorActionPreference = 'Stop'

$projectDirectory = $PSScriptRoot
$appUrl = 'http://localhost:3000/'

function Test-XiaozengApp {
  $client = New-Object System.Net.Sockets.TcpClient
  try {
    $connection = $client.BeginConnect('127.0.0.1', 3000, $null, $null)
    if (-not $connection.AsyncWaitHandle.WaitOne(500)) {
      return $false
    }
    $client.EndConnect($connection)
    return $true
  }
  catch {
    return $false
  }
  finally {
    $client.Close()
  }
}

if (-not (Test-XiaozengApp)) {
  $npm = Get-Command 'npm.cmd' -ErrorAction SilentlyContinue

  if (-not $npm) {
    Add-Type -AssemblyName PresentationFramework
    [System.Windows.MessageBox]::Show(
      'Node.js was not found. Xiaozeng Home Steward cannot start.',
      'Xiaozeng Home Steward'
    ) | Out-Null
    exit 1
  }

  Start-Process `
    -FilePath $npm.Source `
    -ArgumentList @('run', 'dev') `
    -WorkingDirectory $projectDirectory `
    -WindowStyle Hidden | Out-Null

  $isReady = $false
  for ($attempt = 0; $attempt -lt 120; $attempt++) {
    Start-Sleep -Milliseconds 500
    if (Test-XiaozengApp) {
      $isReady = $true
      break
    }
  }

  if (-not $isReady) {
    Add-Type -AssemblyName PresentationFramework
    [System.Windows.MessageBox]::Show(
      'Xiaozeng Home Steward took too long to start. Please try again.',
      'Xiaozeng Home Steward'
    ) | Out-Null
    exit 1
  }
}

if (-not $NoOpen) {
  Start-Process -FilePath $appUrl
}
