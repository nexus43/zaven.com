
import ipaddress
import socket
from datetime import datetime, timezone
from urllib.parse import urlsplit

import requests
from flask import Flask, request, jsonify

app = Flask(__name__)

TIMEOUT = (5, 12)
MAX_RESPONSE_SIZE = 1024 * 1024
USER_AGENT = "ZAVEN-Security-Scanner/1.0"


@app.after_request
def cors(response):
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "POST, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    return response


@app.get("/health")
def health():
    return jsonify({
        "service": "ZAVEN Security Scanner",
        "status": "online"
    })


@app.route("/api/scan", methods=["OPTIONS"])
def options():
    return "", 204


def validate_target(value):
    if not isinstance(value, str):
        raise ValueError("Endereço inválido.")

    value = value.strip()

    if not value.startswith("https://"):
        raise ValueError("Somente endereços HTTPS são permitidos.")

    parsed = urlsplit(value)

    if parsed.scheme != "https" or not parsed.hostname:
        raise ValueError("URL HTTPS inválida.")

    if parsed.username or parsed.password:
        raise ValueError("Credenciais na URL não são permitidas.")

    if parsed.port not in (None, 443):
        raise ValueError("Somente a porta HTTPS padrão é permitida.")

    if parsed.path not in ("", "/") or parsed.query or parsed.fragment:
        raise ValueError("Informe somente o domínio.")

    host = parsed.hostname.lower().rstrip(".")

    try:
        host = host.encode("idna").decode("ascii")
        ipaddress.ip_address(host)
        raise ValueError("Informe um domínio, não um endereço IP.")
    except ValueError as error:
        if "Informe um domínio" in str(error):
            raise

    if "." not in host or host == "localhost":
        raise ValueError("Domínio público inválido.")

    return host, "https://" + host


def validate_public_dns(host):
    try:
        records = socket.getaddrinfo(
            host,
            443,
            type=socket.SOCK_STREAM
        )
    except socket.gaierror:
        raise ValueError("Não foi possível localizar o domínio.")

    addresses = set()

    for record in records:
        address = record[4][0]
        ip = ipaddress.ip_address(address)

        if not ip.is_global:
            raise ValueError("O domínio não aponta para um IP público.")

        addresses.add(address)

    if not addresses:
        raise ValueError("Nenhum endereço público encontrado.")


def new_session():
    session = requests.Session()
    session.trust_env = False
    session.headers.update({
        "User-Agent": USER_AGENT,
        "Accept": "*/*"
    })
    return session


def safe_get(session, url):
    response = session.get(
        url,
        timeout=TIMEOUT,
        allow_redirects=False,
        stream=True
    )

    length = response.headers.get("Content-Length")

    if length and length.isdigit() and int(length) > MAX_RESPONSE_SIZE:
        response.close()
        raise ValueError("Resposta do servidor muito grande.")

    return response


def add(checks, title, severity, detail, recommendation):
    checks.append({
        "title": title,
        "severity": severity,
        "detail": detail,
        "recommendation": recommendation
    })


def analyze_headers(response):
    headers = response.headers
    checks = []

    hsts = headers.get("Strict-Transport-Security")

    if hsts:
        add(checks, "HSTS", "pass",
            "O cabeçalho HSTS foi encontrado.",
            "Mantenha uma política HSTS adequada.")
    else:
        add(checks, "HSTS ausente", "medium",
            "O servidor não enviou Strict-Transport-Security.",
            "Avalie configurar HSTS após confirmar o funcionamento completo do HTTPS.")

    csp = headers.get("Content-Security-Policy")

    if not csp:
        add(checks, "CSP ausente", "medium",
            "Não foi encontrada uma Content Security Policy.",
            "Configure uma política CSP adequada aos recursos do site.")
    elif "'unsafe-inline'" in csp or "'unsafe-eval'" in csp:
        add(checks, "CSP para revisar", "medium",
            "A política contém permissões que podem reduzir sua proteção.",
            "Revise as permissões e prefira nonces ou hashes quando possível.")
    else:
        add(checks, "Content Security Policy", "pass",
            "Foi encontrada uma política CSP.",
            "Revise periodicamente as regras da política.")

    xframe = headers.get("X-Frame-Options", "")
    frame_ancestors = bool(csp and "frame-ancestors" in csp.lower())

    if xframe or frame_ancestors:
        add(checks, "Proteção contra enquadramento", "pass",
            "Foi encontrada uma proteção contra enquadramento.",
            "Confira se a política permite apenas os domínios necessários.")
    else:
        add(checks, "Proteção contra enquadramento ausente", "medium",
            "Não foi encontrado X-Frame-Options nem frame-ancestors.",
            "Avalie configurar uma dessas proteções.")

    nosniff = headers.get("X-Content-Type-Options", "")

    if nosniff.lower() == "nosniff":
        add(checks, "X-Content-Type-Options", "pass",
            "O valor nosniff foi encontrado.",
            "Mantenha o cabeçalho nas respostas apropriadas.")
    else:
        add(checks, "Proteção MIME ausente", "low",
            "O valor nosniff não foi encontrado.",
            "Avalie configurar X-Content-Type-Options: nosniff.")

    referrer = headers.get("Referrer-Policy")

    if referrer:
        add(checks, "Referrer-Policy", "pass",
            "Política encontrada: " + referrer[:100],
            "Confirme se ela evita compartilhar informações desnecessárias.")
    else:
        add(checks, "Referrer-Policy ausente", "low",
            "Não foi encontrada uma política de referência.",
            "Avalie configurar strict-origin-when-cross-origin.")

    permissions = headers.get("Permissions-Policy")

    if permissions:
        add(checks, "Permissions-Policy", "pass",
            "Foi encontrada uma política de permissões.",
            "Permita somente recursos necessários.")
    else:
        add(checks, "Permissions-Policy ausente", "info",
            "Não foi encontrada uma política de permissões.",
            "Avalie restringir recursos do navegador não utilizados.")

    cookies = []
    raw_headers = getattr(response.raw, "headers", None)

    if raw_headers and hasattr(raw_headers, "getlist"):
        cookies = raw_headers.getlist("Set-Cookie")

    if not cookies:
        add(checks, "Cookies", "info",
            "A página inicial não enviou cookies nesta resposta.",
            "Verifique também as respostas das áreas de login.")
    else:
        missing = []

        for cookie in cookies:
            parts = [part.strip().lower() for part in cookie.split(";")]
            name = parts[0].split("=")[0] if parts else "cookie"

            for flag in ("secure", "httponly"):
                if flag not in parts:
                    missing.append(name + ": " + flag)

            if not any(part.startswith("samesite=") for part in parts):
                missing.append(name + ": samesite")

        if missing:
            add(checks, "Cookies para revisar", "medium",
                "Atributos não encontrados: " + ", ".join(missing[:8]),
                "Revise Secure, HttpOnly e SameSite conforme a finalidade de cada cookie.")
        else:
            add(checks, "Atributos de cookies", "pass",
                "Os cookies observados apresentam os atributos verificados.",
                "Mantenha as configurações adequadas.")

    if headers.get("Server") or headers.get("X-Powered-By"):
        add(checks, "Informações de tecnologia", "info",
            "A resposta divulga informações sobre o servidor ou tecnologia.",
            "Avalie reduzir informações de versão desnecessárias.")

    return checks


def find_security_contact(session, base_url):
    url = base_url + "/.well-known/security.txt"

    try:
        response = safe_get(session, url)

        try:
            if response.status_code != 200:
                return None

            content = response.raw.read(8192, decode_content=True)
            text = content.decode("utf-8", errors="replace")

            for line in text.splitlines():
                line = line.strip()

                if line.lower().startswith("contact:"):
                    return line[8:].strip()[:300]

            return None
        finally:
            response.close()

    except (requests.RequestException, ValueError):
        return None


@app.post("/api/scan")
def scan():
    data = request.get_json(silent=True) or {}

    try:
        host, base_url = validate_target(data.get("target"))
        validate_public_dns(host)

        with new_session() as session:
            response = safe_get(session, base_url + "/")

            try:
                if 300 <= response.status_code < 400:
                    return jsonify({
                        "error": "O site redirecionou. Informe o endereço HTTPS final."
                    }), 400

                if response.status_code >= 500:
                    return jsonify({
                        "error": "O servidor respondeu com erro HTTP."
                    }), 502

                status_code = response.status_code
                checks = analyze_headers(response)

            finally:
                response.close()

            contact = find_security_contact(session, base_url)

        return jsonify({
            "target": base_url,
            "http_status": status_code,
            "scanned_at": datetime.now(timezone.utc).isoformat(),
            "security_contact": contact,
            "checks": checks
        })

    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    except requests.Timeout:
        return jsonify({"error": "Tempo limite de conexão excedido."}), 504

    except requests.RequestException:
        return jsonify({"error": "Falha na conexão HTTPS."}), 502

    except Exception:
        app.logger.exception("Erro inesperado")
        return jsonify({"error": "Erro interno do scanner."}), 500


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
