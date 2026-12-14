param(
    [Parameter(Mandatory)]
    [string]$Apk
)

$ErrorActionPreference = 'Stop'
$apkPath = (Resolve-Path -LiteralPath $Apk).Path
$sdkRoot = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { $env:ANDROID_SDK_ROOT }
if (-not $sdkRoot -and $env:LOCALAPPDATA) {
    $sdkRoot = Join-Path $env:LOCALAPPDATA 'Android/Sdk'
}
if (-not $sdkRoot) { throw 'Android SDK location is not configured.' }

$aapt = Get-ChildItem -LiteralPath (Join-Path $sdkRoot 'build-tools') -Filter aapt.exe -File -Recurse |
    Select-Object -First 1
if (-not $aapt) { throw 'aapt.exe was not found in Android SDK build-tools.' }

$manifest = & $aapt.FullName dump xmltree $apkPath AndroidManifest.xml
if ($LASTEXITCODE -ne 0) { throw 'Could not inspect the APK manifest.' }

foreach ($attribute in @('allowBackup', 'usesCleartextTraffic')) {
    if (-not ($manifest -match "^\s+A: android:$attribute\(0x[0-9a-f]+\)=\(type 0x12\)0x0$")) {
        throw "The packaged manifest must declare android:$attribute=false."
    }
}
Write-Output 'APK manifest disables backup and cleartext traffic.'
