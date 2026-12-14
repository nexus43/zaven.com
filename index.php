
<?php
declare(strict_types=1);

session_start();

/*
==================================================
 ZAVEN CHAT
 Plataforma de chat público
 PHP 8.1+ | SQLite | JavaScript
==================================================
*/

// CONFIGURAÇÕES
const MAX_MESSAGE_LENGTH = 1000;
const MAX_NICK_LENGTH = 20;
const MIN_NICK_LENGTH = 3;
const MESSAGE_LIMIT = 100;
const RATE_LIMIT_SECONDS = 2;

$dbFile = __DIR__ . '/zaven-chat.sqlite';

// TOKEN DE SEGURANÇA DA SESSÃO
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

$csrfToken = $_SESSION['csrf_token'];

// CONEXÃO COM O BANCO
try {
    $db = new PDO('sqlite:' . $dbFile);

    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

    $db->exec('PRAGMA journal_mode = WAL');
    $db->exec('PRAGMA synchronous = NORMAL');
    $db->exec('PRAGMA busy_timeout = 5000');

    $db->exec("
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nickname TEXT NOT NULL,
            message TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    ");

    $db->exec("
        CREATE INDEX IF NOT EXISTS idx_messages_id
        ON messages(id)
    ");

} catch (PDOException $e) {
    http_response_code(500);
    exit('Erro ao conectar ao banco de dados.');
}

// RESPOSTA JSON
function jsonResponse(array $data, int $status = 200): void {
    http_response_code($status);

    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');

    echo json_encode(
        $data,
        JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE
    );

    exit;
}

// LIMPEZA DE TEXTO
function cleanText(string $value): string {
    return trim(strip_tags($value));
}

// CONTAGEM DE CARACTERES UTF-8
function characterLength(string $value): int {
    $result = preg_match_all('/./us', $value, $matches);

    return $result === false ? 0 : $result;
}

// VALIDAÇÃO DO NICKNAME
function validNickname(string $nickname): bool {
    $length = characterLength($nickname);

    if ($length < MIN_NICK_LENGTH || $length > MAX_NICK_LENGTH) {
        return false;
    }

    return preg_match(
        '/^[\p{L}\p{N}_ -]+$/u',
        $nickname
    ) === 1;
}

// VALIDAÇÃO DA MENSAGEM
function validMessage(string $message): bool {
    $length = characterLength($message);

    return $length >= 1 && $length <= MAX_MESSAGE_LENGTH;
}

/*
==================================================
 API
==================================================
*/

if (isset($_GET['api'])) {

    $api = (string) $_GET['api'];

    // BUSCAR MENSAGENS
    if ($api === 'messages' && $_SERVER['REQUEST_METHOD'] === 'GET') {

        $after = max(0, (int) ($_GET['after'] ?? 0));

        // Libera o bloqueio da sessão durante a consulta.
        session_write_close();

        try {

            if ($after === 0) {

                // Primeira carga: últimas mensagens.
                $stmt = $db->prepare("
                    SELECT id, nickname, message, created_at
                    FROM messages
                    ORDER BY id DESC
                    LIMIT :limit
                ");

                $stmt->bindValue(':limit', MESSAGE_LIMIT, PDO::PARAM_INT);
                $stmt->execute();

                $messages = array_reverse($stmt->fetchAll());

            } else {

                // Próximas mensagens.
                $stmt = $db->prepare("
                    SELECT id, nickname, message, created_at
                    FROM messages
                    WHERE id > :after
                    ORDER BY id ASC
                    LIMIT :limit
                ");

                $stmt->bindValue(':after', $after, PDO::PARAM_INT);
                $stmt->bindValue(':limit', MESSAGE_LIMIT, PDO::PARAM_INT);
                $stmt->execute();

                $messages = $stmt->fetchAll();
            }

            jsonResponse([
                'success' => true,
                'messages' => $messages
            ]);

        } catch (PDOException $e) {
            jsonResponse([
                'success' => false,
                'error' => 'Erro ao consultar mensagens.'
            ], 500);
        }
    }

    // ENVIAR MENSAGEM
    if ($api === 'send' && $_SERVER['REQUEST_METHOD'] === 'POST') {

        $data = json_decode(
            file_get_contents('php://input'),
            true
        );

        if (!is_array($data)) {
            jsonResponse([
                'success' => false,
                'error' => 'Dados inválidos.'
            ], 400);
        }

        // TOKEN
        $receivedToken = (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');

        if (!hash_equals($csrfToken, $receivedToken)) {
            jsonResponse([
                'success' => false,
                'error' => 'Sessão inválida. Atualize a página.'
            ], 403);
        }

        $nickname = cleanText((string) ($data['nickname'] ?? ''));
        $message = cleanText((string) ($data['message'] ?? ''));

        if (!validNickname($nickname)) {
            jsonResponse([
                'success' => false,
                'error' => 'Nickname inválido.'
            ], 400);
        }

        if (!validMessage($message)) {
            jsonResponse([
                'success' => false,
                'error' => 'Mensagem vazia ou muito longa.'
            ], 400);
        }

        // LIMITE DE ENVIO POR SESSÃO
        $lastPost = (int) ($_SESSION['last_post'] ?? 0);

        if (time() - $lastPost < RATE_LIMIT_SECONDS) {
            jsonResponse([
                'success' => false,
                'error' => 'Aguarde antes de enviar outra mensagem.'
            ], 429);
        }

        $_SESSION['last_post'] = time();

        session_write_close();

        try {

            $stmt = $db->prepare("
                INSERT INTO messages (
                    nickname,
                    message,
                    created_at
                )
                VALUES (
                    :nickname,
                    :message,
                    :created_at
                )
            ");

            $stmt->execute([
                ':nickname' => $nickname,
                ':message' => $message,
                ':created_at' => gmdate('H:i')
            ]);

            jsonResponse([
                'success' => true,
                'id' => (int) $db->lastInsertId()
            ]);

        } catch (PDOException $e) {
            jsonResponse([
                'success' => false,
                'error' => 'Não foi possível enviar a mensagem.'
            ], 500);
        }
    }

    jsonResponse([
        'success' => false,
        'error' => 'Endpoint não encontrado.'
    ], 404);
}

// LIBERA A SESSÃO PARA A PÁGINA
session_write_close();

?>
<!DOCTYPE html>
<html lang="pt-BR">

<head>

<meta charset="UTF-8">

<meta name="viewport" content="width=device-width, initial-scale=1.0">

<meta name="theme-color" content="#080b12">

<meta name="description" content="Zaven Chat - Converse gratuitamente com pessoas online.">

<meta name="zaven-token" content="<?= htmlspecialchars($csrfToken, ENT_QUOTES, 'UTF-8') ?>">

<title>Zaven Chat</title>

<style>

/* =========================================
   CONFIGURAÇÕES
========================================= */

:root {
    --background: #080b12;
    --surface: #0d1420;
    --surface2: #121d2c;
    --surface3: #192638;

    --border: #25354b;

    --blue: #398cff;
    --blue2: #65aaff;

    --white: #f4f7fc;
    --muted: #8493a8;

    --green: #53d99a;
    --red: #ff7474;
}

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

html {
    scroll-behavior: smooth;
}

body {
    background: var(--background);
    color: var(--white);
    font-family: Arial, Helvetica, sans-serif;
    min-height: 100vh;
    overflow: hidden;
}

/* =========================================
   HEADER
========================================= */

.header {
    height: 72px;

    display: flex;
    align-items: center;
    justify-content: space-between;

    padding: 0 6%;

    background: var(--surface);

    border-bottom: 1px solid var(--border);
}

.logo {
    font-size: 24px;
    font-weight: 800;
    letter-spacing: 2px;
}

.logo span {
    color: var(--blue);
}

.header-right {
    display: flex;
    align-items: center;
    gap: 20px;
}

.connection {
    color: var(--green);
    font-size: 12px;
}

.connection.offline {
    color: var(--red);
}

/* =========================================
   LAYOUT
========================================= */

.app {
    max-width: 1250px;

    height: calc(100vh - 72px);

    margin: auto;

    padding: 25px;
}

.chat {
    height: 100%;

    display: flex;
    flex-direction: column;

    background: var(--surface);

    border: 1px solid var(--border);

    border-radius: 12px;

    overflow: hidden;
}

/* =========================================
   CHAT HEADER
========================================= */

.chat-header {
    min-height: 82px;

    padding: 18px 25px;

    display: flex;
    align-items: center;
    justify-content: space-between;

    border-bottom: 1px solid var(--border);
}

.chat-title {
    font-size: 18px;
    font-weight: 700;
}

.chat-subtitle {
    font-size: 12px;
    color: var(--muted);
    margin-top: 6px;
}

.room {
    padding: 9px 14px;

    border: 1px solid #294d78;

    border-radius: 20px;

    color: var(--blue2);

    font-size: 12px;
}

/* =========================================
   MENSAGENS
========================================= */

.messages {
    flex: 1;

    min-height: 0;

    overflow-y: auto;

    padding: 25px;

    display: flex;
    flex-direction: column;

    gap: 15px;

    scrollbar-width: thin;
    scrollbar-color: #31455f transparent;
}

.message {
    max-width: 78%;

    padding: 13px 16px;

    background: var(--surface2);

    border: 1px solid var(--border);

    border-radius: 9px;

    align-self: flex-start;

    overflow-wrap: anywhere;
}

.message.own {
    align-self: flex-end;

    background: #142b46;

    border-color: #28517e;
}

.message-info {
    display: flex;
    align-items: center;
    gap: 12px;

    margin-bottom: 8px;
}

.message-author {
    color: var(--blue2);

    font-size: 13px;

    font-weight: bold;
}

.message-time {
    font-size: 11px;
    color: var(--muted);
}

.message-content {
    font-size: 14px;

    color: #e6edf7;

    line-height: 1.6;

    white-space: pre-wrap;
}

.empty {
    margin: auto;

    text-align: center;

    color: var(--muted);

    font-size: 14px;

    line-height: 1.8;
}

/* =========================================
   COMPOSITOR
========================================= */

.composer {
    padding: 18px;

    display: flex;
    gap: 12px;

    border-top: 1px solid var(--border);
}

.composer input {
    flex: 1;

    min-width: 0;

    padding: 15px;

    background: #080e18;

    border: 1px solid var(--border);

    border-radius: 7px;

    color: white;

    outline: none;

    font-size: 14px;
}

.composer input:focus {
    border-color: var(--blue);
}

.send {
    padding: 0 25px;

    background: var(--blue);

    color: white;

    border: none;

    border-radius: 7px;

    font-weight: bold;

    cursor: pointer;

    transition: .2s;
}

.send:hover {
    background: #5ca4ff;
}

.send:disabled {
    opacity: .5;
    cursor: not-allowed;
}

/* =========================================
   AVISO
========================================= */

.notice {
    padding: 0 15px 14px;

    text-align: center;

    color: var(--muted);

    font-size: 11px;
}

/* =========================================
   LOGIN
========================================= */

.login-screen {
    position: fixed;

    inset: 0;

    z-index: 100;

    background: rgba(4, 7, 13, .97);

    display: flex;

    align-items: center;

    justify-content: center;

    padding: 20px;
}

.login-screen.hidden {
    display: none;
}

.login-card {
    width: 100%;

    max-width: 430px;

    padding: 38px;

    background: var(--surface);

    border: 1px solid var(--border);

    border-radius: 13px;
}

.login-logo {
    font-size: 25px;

    font-weight: 800;

    letter-spacing: 2px;

    margin-bottom: 30px;
}

.login-logo span {
    color: var(--blue);
}

.login-card h1 {
    font-size: 28px;

    margin-bottom: 12px;
}

.login-card h1 span {
    color: var(--blue);
}

.login-card p {
    color: var(--muted);

    font-size: 14px;

    line-height: 1.7;

    margin-bottom: 25px;
}

.login-card input {
    width: 100%;

    padding: 15px;

    background: #080e18;

    border: 1px solid var(--border);

    border-radius: 7px;

    color: white;

    outline: none;

    margin-bottom: 13px;
}

.login-card input:focus {
    border-color: var(--blue);
}

.login-button {
    width: 100%;

    padding: 15px;

    background: var(--blue);

    color: white;

    border: none;

    border-radius: 7px;

    font-weight: bold;

    cursor: pointer;
}

.login-error {
    min-height: 20px;

    margin-top: 12px;

    color: var(--red);

    font-size: 12px;
}

/* =========================================
   MOBILE
========================================= */

@media(max-width: 700px) {

    body {
        overflow: hidden;
    }

    .header {
        height: 65px;
        padding: 0 18px;
    }

    .logo {
        font-size: 20px;
    }

    .app {
        height: calc(100vh - 65px);
        padding: 8px;
    }

    .chat {
        border-radius: 8px;
    }

    .chat-header {
        min-height: 72px;
        padding: 15px;
    }

    .chat-title {
        font-size: 16px;
    }

    .room {
        font-size: 10px;
    }

    .messages {
        padding: 15px;
    }

    .message {
        max-width: 92%;
    }

    .composer {
        padding: 12px;
        gap: 8px;
    }

    .composer input {
        padding: 13px 10px;
        font-size: 13px;
    }

    .send {
        padding: 0 15px;
        font-size: 12px;
    }

    .login-card {
        padding: 27px;
    }
}

</style>

</head>

<body>

<!-- =====================================
     HEADER
===================================== -->

<header class="header">

    <div class="logo">
        ZAVEN<span> CHAT</span>
    </div>

    <div class="header-right">

        <div class="connection" id="connection">
            ● Conectando...
        </div>

    </div>

</header>

<!-- =====================================
     LOGIN
===================================== -->

<div class="login-screen" id="loginScreen">

    <div class="login-card">

        <div class="login-logo">
            ZAVEN<span> CHAT</span>
        </div>

        <h1>
            Entre na <span>conversa.</span>
        </h1>

        <p>
            Escolha um nickname para participar
            da comunidade. Não precisa criar uma conta.
        </p>

        <form id="loginForm">

            <input
                id="nicknameInput"
                type="text"
                minlength="3"
                maxlength="20"
                placeholder="Seu nickname"
                autocomplete="nickname"
                required
            >

            <button class="login-button" type="submit">
                Entrar no Zaven Chat
            </button>

        </form>

        <div class="login-error" id="loginError"></div>

    </div>

</div>

<!-- =====================================
     CHAT
===================================== -->

<main class="app">

    <section class="chat">

        <div class="chat-header">

            <div>

                <div class="chat-title">
                    Sala pública
                </div>

                <div class="chat-subtitle">
                    Converse com a comunidade Zaven.
                </div>

            </div>

            <div class="room">
                # geral
            </div>

        </div>

        <div class="messages" id="messages">

            <div class="empty">
                Carregando conversas...
            </div>

        </div>

        <form class="composer" id="messageForm">

            <input
                id="messageInput"
                type="text"
                maxlength="1000"
                placeholder="Digite sua mensagem..."
                autocomplete="off"
                required
            >

            <button
                class="send"
                type="submit"
                id="sendButton"
            >
                Enviar
            </button>

        </form>

        <div class="notice">
            Não compartilhe senhas, endereços ou informações pessoais.
        </div>

    </section>

</main>

<!-- =====================================
     JAVASCRIPT
===================================== -->

<script>

"use strict";

/* =====================================
   ELEMENTOS
===================================== */

const loginScreen = document.getElementById("loginScreen");

const loginForm = document.getElementById("loginForm");

const nicknameInput = document.getElementById("nicknameInput");

const loginError = document.getElementById("loginError");

const messagesArea = document.getElementById("messages");

const messageForm = document.getElementById("messageForm");

const messageInput = document.getElementById("messageInput");

const sendButton = document.getElementById("sendButton");

const connection = document.getElementById("connection");

const csrfToken = document
    .querySelector('meta[name="zaven-token"]')
    .content;

/* =====================================
   VARIÁVEIS
===================================== */

let nickname = localStorage.getItem("zaven_nickname") || "";

let lastMessageId = 0;

let isLoading = false;

let isSending = false;

let pollingTimer = null;

const API = "?api=";

/* =====================================
   VALIDAÇÃO DO NICK
===================================== */

function validNickname(value) {

    const length = [...value].length;

    return (
        length >= 3 &&
        length <= 20 &&
        /^[\p{L}\p{N}_ -]+$/u.test(value)
    );

}

/* =====================================
   ENTRAR
===================================== */

function enterChat(name) {

    nickname = name;

    localStorage.setItem("zaven_nickname", name);

    loginScreen.classList.add("hidden");

    messageInput.focus();

    loadMessages();

    startPolling();

}

/* =====================================
   LOGIN AUTOMÁTICO
===================================== */

if (validNickname(nickname)) {

    enterChat(nickname);

} else {

    localStorage.removeItem("zaven_nickname");

    nicknameInput.focus();

}

/* =====================================
   FORMULÁRIO DE LOGIN
===================================== */

loginForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const value = nicknameInput.value.trim();

    if (!validNickname(value)) {

        loginError.textContent =
            "Digite um nickname válido entre 3 e 20 caracteres.";

        return;

    }

    loginError.textContent = "";

    enterChat(value);

});

/* =====================================
   CRIAR MENSAGEM
===================================== */

function createMessage(data) {

    const message = document.createElement("article");

    message.className = "message";

    if (data.nickname === nickname) {

        message.classList.add("own");

    }

    const info = document.createElement("div");

    info.className = "message-info";

    const author = document.createElement("span");

    author.className = "message-author";

    author.textContent = data.nickname;

    const time = document.createElement("span");

    time.className = "message-time";

    time.textContent = data.created_at;

    const content = document.createElement("div");

    content.className = "message-content";

    // Nunca interpretar mensagens como HTML.
    content.textContent = data.message;

    info.appendChild(author);

    info.appendChild(time);

    message.appendChild(info);

    message.appendChild(content);

    messagesArea.appendChild(message);

    lastMessageId = Math.max(
        lastMessageId,
        Number(data.id)
    );

}

/* =====================================
   INDICADOR DE CONEXÃO
===================================== */

function setConnection(online) {

    if (online) {

        connection.textContent = "● Conectado";

        connection.classList.remove("offline");

    } else {

        connection.textContent = "● Reconectando...";

        connection.classList.add("offline");

    }

}

/* =====================================
   BUSCAR MENSAGENS
===================================== */

async function loadMessages() {

    if (isLoading || !nickname) return;

    isLoading = true;

    try {

        const response = await fetch(
            API + "messages&after=" + lastMessageId,
            {
                method: "GET",
                cache: "no-store"
            }
        );

        if (!response.ok) {

            throw new Error("Erro no servidor.");

        }

        const data = await response.json();

        if (!data.success) {

            throw new Error("Resposta inválida.");

        }

        setConnection(true);

        const empty = messagesArea.querySelector(".empty");

        if (data.messages.length > 0) {

            if (empty) {

                empty.remove();

            }

            const nearBottom =
                messagesArea.scrollHeight -
                messagesArea.scrollTop -
                messagesArea.clientHeight < 100;

            data.messages.forEach(createMessage);

            if (nearBottom) {

                messagesArea.scrollTop =
                    messagesArea.scrollHeight;

            }

        } else if (lastMessageId === 0 && !empty) {

            const placeholder = document.createElement("div");

            placeholder.className = "empty";

            placeholder.textContent =
                "Nenhuma mensagem ainda. Comece a conversa!";

            messagesArea.appendChild(placeholder);

        }

    } catch (error) {

        setConnection(false);

        console.error(error);

    } finally {

        isLoading = false;

    }

}

/* =====================================
   ATUALIZAÇÃO AUTOMÁTICA
===================================== */

function startPolling() {

    if (pollingTimer) {

        clearInterval(pollingTimer);

    }

    pollingTimer = setInterval(function() {

        if (document.visibilityState === "visible") {

            loadMessages();

        }

    }, 2000);

}

/* =====================================
   ENVIAR MENSAGEM
===================================== */

messageForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    if (isSending) return;

    const message = messageInput.value.trim();

    if (!message) return;

    if ([...message].length > 1000) {

        alert("Sua mensagem ultrapassou o limite.");

        return;

    }

    isSending = true;

    sendButton.disabled = true;

    try {

        const response = await fetch(API + "send", {

            method: "POST",

            headers: {

                "Content-Type": "application/json",

                "X-CSRF-Token": csrfToken

            },

            body: JSON.stringify({

                nickname: nickname,

                message: message

            })

        });

        const data = await response.json();

        if (!response.ok || !data.success) {

            alert(data.error || "Não foi possível enviar.");

            return;

        }

        messageInput.value = "";

        await loadMessages();

    } catch (error) {

        alert("Erro de conexão com o servidor.");

        setConnection(false);

    } finally {

        isSending = false;

        sendButton.disabled = false;

        messageInput.focus();

    }

});

/* =====================================
   VISIBILIDADE DA PÁGINA
===================================== */

document.addEventListener("visibilitychange", function() {

    if (document.visibilityState === "visible") {

        loadMessages();

    }

});

/* =====================================
   INICIALIZAÇÃO
===================================== */

console.log("Zaven Chat iniciado.");

</script>

</body>
</html>
