#!/usr/bin/env python3
"""Локальный HTTPS-сервер для проекта «Внутри ПК».

Отдаёт корень репозитория по HTTPS. По умолчанию используется сертификат mkcert
.local-https/mkcert-cert.pem и ключ .local-https/mkcert-key.pem; если их нет —
самоподписанный .local-https/server.crt / server.key от tools/make_local_cert.ps1.

Примеры:
    py tools/serve_https.py
    py tools/serve_https.py --port 8443 --bind 0.0.0.0
    py tools/serve_https.py --cert .local-https/mkcert-cert.pem --key .local-https/mkcert-key.pem
    py tools/serve_https.py --bind 127.0.0.1

Остановить сервер: Ctrl+C.
"""
from __future__ import annotations

import argparse
import functools
import http.server
import ipaddress
import socket
import ssl
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CERT_DIR = REPO_ROOT / ".local-https"

# Сертификат и ключ mkcert (лежат в .local-https/, каталог в .gitignore).
MKCERT_CERT = "mkcert-cert.pem"
MKCERT_KEY = "mkcert-key.pem"
# Запасной вариант: самоподписанный сертификат от tools/make_local_cert.ps1.
SELFSIGNED_CERT = "server.crt"
SELFSIGNED_KEY = "server.key"


def lan_ips() -> list[str]:
    """IPv4-адреса этой машины, кроме loopback и link-local."""
    ips: set[str] = set()
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ips.add(info[4][0])
    except OSError:
        pass
    # Адрес интерфейса, через который идёт маршрут по умолчанию.
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("192.0.2.1", 80))
            ips.add(s.getsockname()[0])
    except OSError:
        pass
    return sorted(
        ip for ip in ips
        if not ip.startswith("127.") and not ip.startswith("169.254.")
    )


def cert_hosts(cert_file: Path) -> list[str]:
    """DNS-имена и IP-адреса из Subject Alternative Name сертификата."""
    try:
        decoded = ssl._ssl._test_decode_cert(str(cert_file))  # type: ignore[attr-defined]
    except Exception:
        return []
    hosts: list[str] = []
    for kind, value in decoded.get("subjectAltName", ()):
        if kind in ("DNS", "IP Address"):
            hosts.append(value)
    return hosts


def is_ip(value: str) -> bool:
    try:
        ipaddress.ip_address(value)
    except ValueError:
        return False
    return True


def is_lan_ipv4(value: str) -> bool:
    try:
        ip = ipaddress.ip_address(value)
    except ValueError:
        return False
    return ip.version == 4 and not ip.is_loopback and not ip.is_link_local


def pick_certificates(cert_dir: Path) -> tuple[Path, Path]:
    candidates = (
        (cert_dir / MKCERT_CERT, cert_dir / MKCERT_KEY),
        (cert_dir / SELFSIGNED_CERT, cert_dir / SELFSIGNED_KEY),
    )
    for cert_file, key_file in candidates:
        if cert_file.exists() and key_file.exists():
            return cert_file, key_file
    return candidates[-1]


def main() -> int:
    ap = argparse.ArgumentParser(description="HTTPS-сервер для проекта ARVR / «Внутри ПК»")
    ap.add_argument("--port", type=int, default=8000, help="порт (по умолчанию 8000)")
    ap.add_argument(
        "--bind",
        default="0.0.0.0",
        help="адрес прослушивания (по умолчанию 0.0.0.0 — доступно и в локальной сети)",
    )
    ap.add_argument("--cert-dir", default=str(DEFAULT_CERT_DIR), help="каталог с сертификатами")
    ap.add_argument("--cert", help="путь к PEM-сертификату (отменяет автопоиск в --cert-dir)")
    ap.add_argument("--key", help="путь к PEM-ключу (указывается вместе с --cert)")
    ap.add_argument(
        "--directory",
        default=str(REPO_ROOT),
        help="каталог сайта (по умолчанию корень репозитория)",
    )
    args = ap.parse_args()

    cert_dir = Path(args.cert_dir).expanduser().resolve()
    if bool(args.cert) != bool(args.key):
        ap.error("--cert и --key нужно указывать вместе")
    if args.cert:
        cert_file = Path(args.cert).expanduser().resolve()
        key_file = Path(args.key).expanduser().resolve()
    else:
        cert_file, key_file = pick_certificates(cert_dir)

    if not cert_file.exists() or not key_file.exists():
        print(f"Не найдены сертификаты в {cert_dir}", file=sys.stderr)
        print(
            "Положите туда сертификат и ключ mkcert (mkcert-cert.pem / mkcert-key.pem)\n"
            "или создайте локальный CA:  powershell -ExecutionPolicy Bypass -File tools\\make_local_cert.ps1\n"
            "Другие пути можно указать через --cert и --key.",
            file=sys.stderr,
        )
        return 2

    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.minimum_version = ssl.TLSVersion.TLSv1_2
    try:
        ctx.load_cert_chain(certfile=str(cert_file), keyfile=str(key_file))
    except ssl.SSLError as exc:
        print(f"Не удалось загрузить сертификат/ключ: {exc}", file=sys.stderr)
        print(f"  сертификат: {cert_file}\n  ключ:       {key_file}", file=sys.stderr)
        return 2

    hosts = cert_hosts(cert_file)

    handler = functools.partial(
        http.server.SimpleHTTPRequestHandler, directory=args.directory
    )

    class Server(http.server.ThreadingHTTPServer):
        allow_reuse_address = True
        daemon_threads = True

    with Server((args.bind, args.port), handler) as httpd:
        httpd.socket = ctx.wrap_socket(httpd.socket, server_side=True)
        print("HTTPS-сервер запущен:")
        print(f"  сертификат: {cert_file}")
        if hosts:
            print(f"  выдан для:  {', '.join(hosts)}")
        if "localhost" in hosts or not hosts:
            url_hosts = ["localhost"]
        else:
            url_hosts = [next((h for h in hosts if not is_ip(h)), hosts[0])]
        if args.bind == "0.0.0.0":
            for host in hosts:
                if is_lan_ipv4(host) and host not in url_hosts:
                    url_hosts.append(host)
        for host in url_hosts:
            print(f"  https://{host}:{args.port}/versions/v2.8/src/")
        if args.bind == "0.0.0.0" and hosts:
            uncovered = [ip for ip in lan_ips() if ip not in hosts]
            if uncovered:
                print(
                    "  IP вне сертификата (браузер покажет предупреждение): "
                    + ", ".join(uncovered)
                )
        print(f"  каталог: {args.directory}")
        print("Остановить сервер: Ctrl+C")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nСервер остановлен.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
