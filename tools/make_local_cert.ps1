#requires -Version 5.1
<#
.SYNOPSIS
    Создаёт локальный удостоверяющий центр (CA) и TLS-сертификат для HTTPS-сервера ARVR.

.DESCRIPTION
    В каталоге .local-https/ появляются:
      rootCA.crt / rootCA.key  — локальный корневой сертификат и его ключ;
      server.crt / server.key  — сертификат и ключ для https://localhost:8443
                                 и для IP-адресов этого компьютера в локальной сети.

    Корневой сертификат создаётся один раз; при повторном запуске скрипт
    перевыпускает только серверный сертификат (например, если сменился IP).
    rootCA.key и server.key никому не передавайте.

.PARAMETER ExtraIp
    Дополнительные IPv4-адреса, которые нужно добавить в сертификат.

.PARAMETER ExtraDns
    Дополнительные DNS-имена, которые нужно добавить в сертификат.

.PARAMETER Trust
    Установить rootCA.crt в доверенные корневые сертификаты текущего
    пользователя Windows (появится системное окно подтверждения).

.EXAMPLE
    pwsh -ExecutionPolicy Bypass -File tools\make_local_cert.ps1

.EXAMPLE
    pwsh -ExecutionPolicy Bypass -File tools\make_local_cert.ps1 -Trust
#>
[CmdletBinding()]
param(
    [string]$CertDir = '',
    [string[]]$ExtraIp = @(),
    [string[]]$ExtraDns = @(),
    [switch]$Trust
)

$ErrorActionPreference = 'Stop'

# В Windows PowerShell 5.1 $PSScriptRoot ещё не заполнен в значениях параметров по умолчанию.
if (-not $CertDir) {
    $CertDir = Join-Path (Split-Path -Parent $PSScriptRoot) '.local-https'
}

function Get-OpenSslPath {
    $cmd = Get-Command openssl.exe -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $candidates = @(
        (Join-Path $env:ProgramFiles 'Git\usr\bin\openssl.exe'),
        (Join-Path $env:ProgramFiles 'Git\mingw64\bin\openssl.exe'),
        'C:\Program Files\Git\usr\bin\openssl.exe',
        'C:\Program Files\Git\mingw64\bin\openssl.exe',
        (Join-Path $env:ProgramFiles 'OpenSSL-Win64\bin\openssl.exe')
    )
    foreach ($candidate in $candidates) {
        if ($candidate -and (Test-Path -LiteralPath $candidate)) { return $candidate }
    }
    throw 'Не найден openssl.exe. Установите Git for Windows (в нём есть OpenSSL) или OpenSSL.'
}

$openssl = Get-OpenSslPath

function Invoke-OpenSsl {
    param([string[]]$OpenSslArgs)
    # Windows PowerShell 5.1 считает любую запись в stderr нативной программы
    # ошибкой при ErrorActionPreference = Stop, поэтому временно отключаем его.
    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        & $openssl @OpenSslArgs 2>$null | Out-Null
        return $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $prevEap
    }
}

$CertDir = [System.IO.Path]::GetFullPath($CertDir)
New-Item -ItemType Directory -Path $CertDir -Force | Out-Null

$caCertPath  = Join-Path $CertDir 'rootCA.crt'
$caKeyPath   = Join-Path $CertDir 'rootCA.key'
$srvCertPath = Join-Path $CertDir 'server.crt'
$srvKeyPath  = Join-Path $CertDir 'server.key'
$caCnfPath   = Join-Path $CertDir 'openssl-ca.cnf'
$srvCnfPath  = Join-Path $CertDir 'openssl-server.cnf'
$csrPath     = Join-Path $CertDir 'server.csr'

# --- 1. Локальный корневой сертификат (CA) ---------------------------------
if (-not ((Test-Path -LiteralPath $caCertPath) -and (Test-Path -LiteralPath $caKeyPath))) {
    Write-Host 'Создаю локальный корневой сертификат (CA) на 10 лет...'
    $caCnf = @'
[req]
default_bits = 4096
prompt = no
default_md = sha256
distinguished_name = dn
x509_extensions = v3_ca

[dn]
CN = ARVR Local Development CA
O = ARVR Local

[v3_ca]
subjectKeyIdentifier = hash
authorityKeyIdentifier = keyid:always,issuer
basicConstraints = critical, CA:true, pathlen:0
keyUsage = critical, keyCertSign, cRLSign
'@
    Set-Content -LiteralPath $caCnfPath -Value $caCnf -Encoding ascii
    $exitCode = Invoke-OpenSsl @(
        'req', '-x509', '-new', '-nodes', '-newkey', 'rsa:4096', '-sha256', '-days', '3650',
        '-keyout', $caKeyPath, '-out', $caCertPath, '-config', $caCnfPath
    )
    if ($exitCode -ne 0) { throw 'openssl не смог создать корневой сертификат.' }
} else {
    Write-Host 'Использую существующий корневой сертификат (CA).'
}

# --- 2. Список имён и адресов для серверного сертификата -------------------
$allIps = [System.Collections.Generic.List[string]]::new()
$allIps.Add('127.0.0.1')
try {
    $detected = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction Stop |
        Where-Object {
            $_.IPAddress -notlike '127.*' -and
            $_.IPAddress -notlike '169.254.*'
        } | Select-Object -ExpandProperty IPAddress
    foreach ($ip in $detected) { $allIps.Add($ip) }
} catch {
    Write-Warning 'Не удалось автоматически получить IP-адреса адаптеров.'
}
foreach ($ip in $ExtraIp) { $allIps.Add($ip) }

$sanLines = [System.Collections.Generic.List[string]]::new()
$sanLines.Add('DNS.1 = localhost')
$dnsIndex = 2
$allDns = [System.Collections.Generic.List[string]]::new()
$allDns.Add('localhost')
foreach ($dns in (@($env:COMPUTERNAME) + $ExtraDns)) {
    if ($dns -and ($dns -match '^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$') -and ($allDns -notcontains $dns)) {
        $allDns.Add($dns)
        $sanLines.Add("DNS.$dnsIndex = $dns")
        $dnsIndex++
    }
}
$sanLines.Add('IP.1 = 127.0.0.1')
$sanLines.Add('IP.2 = ::1')
$ipIndex = 3
$uniqueIps = [System.Collections.Generic.List[string]]::new()
$uniqueIps.Add('127.0.0.1')
foreach ($ip in $allIps) {
    $parsed = $null
    if ([System.Net.IPAddress]::TryParse($ip, [ref]$parsed) -and
        $parsed.AddressFamily -eq [System.Net.Sockets.AddressFamily]::InterNetwork -and
        ($uniqueIps -notcontains $ip)) {
        $uniqueIps.Add($ip)
        $sanLines.Add("IP.$ipIndex = $ip")
        $ipIndex++
    }
}

# --- 3. Серверный ключ и сертификат, подписанный нашим CA -----------------
$srvCnf = @"
[req]
default_bits = 2048
prompt = no
default_md = sha256
distinguished_name = dn
req_extensions = v3_req

[dn]
CN = arvr.local
O = ARVR Local

[v3_req]
basicConstraints = critical, CA:false
keyUsage = critical, digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth
subjectAltName = @alt_names

[alt_names]
$($sanLines -join "`n")
"@
Set-Content -LiteralPath $srvCnfPath -Value $srvCnf -Encoding ascii

Write-Host 'Создаю серверный сертификат...'
$exitCode = Invoke-OpenSsl @(
    'req', '-new', '-nodes', '-newkey', 'rsa:2048', '-sha256',
    '-keyout', $srvKeyPath, '-out', $csrPath, '-config', $srvCnfPath
)
if ($exitCode -ne 0) { throw 'openssl не смог создать запрос на сертификат.' }

$exitCode = Invoke-OpenSsl @(
    'x509', '-req', '-in', $csrPath, '-CA', $caCertPath, '-CAkey', $caKeyPath, '-CAcreateserial',
    '-out', $srvCertPath, '-days', '397', '-sha256', '-extfile', $srvCnfPath, '-extensions', 'v3_req'
)
if ($exitCode -ne 0) { throw 'openssl не смог подписать серверный сертификат.' }
Remove-Item -LiteralPath $csrPath -Force -ErrorAction SilentlyContinue

# --- 4. Необязательное добавление CA в доверенные (Windows) ----------------
if ($Trust) {
    Write-Host 'Устанавливаю rootCA.crt в доверенные корневые сертификаты текущего пользователя...'
    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    & certutil.exe -user -addstore Root $caCertPath
    $exitCode = $LASTEXITCODE
    $ErrorActionPreference = $prevEap
    if ($exitCode -ne 0) {
        Write-Warning 'certutil завершился с ошибкой. Установите rootCA.crt вручную.'
    }
}

# --- 5. Итог ----------------------------------------------------------------
Write-Host ''
Write-Host "Готово. Каталог сертификатов: $CertDir"
Write-Host "  rootCA.crt — локальный корневой сертификат (устанавливается как доверенный)"
Write-Host "  server.crt / server.key — сертификат и ключ HTTPS-сервера"
Write-Host 'Сертификат выдан для:'
Write-Host "  DNS: $($allDns -join ', ')"
Write-Host "  IP:  $($uniqueIps -join ', ')"
Write-Host ''
Write-Host 'Запуск HTTPS-сервера с этим сертификатом (из корня проекта):'
Write-Host '  py tools/serve_https.py --cert .local-https/server.crt --key .local-https/server.key'
Write-Host '  (если в .local-https есть mkcert-cert.pem и mkcert-key.pem, сервер по умолчанию берёт их)'
Write-Host ''
Write-Host 'Чтобы браузер на этом ПК доверял сертификату, один раз установите rootCA.crt:'
Write-Host '  двойной клик по rootCA.crt -> «Установить сертификат» -> «Текущий пользователь»'
Write-Host '  -> «Поместить все сертификаты в следующее хранилище» -> «Доверенные корневые'
Write-Host '  центры сертификации». Либо запустите скрипт с ключом -Trust.'
Write-Host 'На Android (Pixel 8): settings -> Security -> Install a CA certificate -> rootCA.crt.'
