
import { CreateMLCEngine } from "https://esm.run/@mlc-ai/web-llm";

// MODELO LOCAL
const MODEL = "SmolLM2-360M-Instruct-q4f16_1-MLC";

// LIMITES
const MAX_USER_MESSAGES = 30;
const MAX_HISTORY_MESSAGES = 12;
const MAX_RESPONSE_TOKENS = 800;

let engine = null;
let loading = false;
let generating = false;
let userMessageCount = 0;
let history = [];
let projects = [];

const input = document.getElementById("userInput");
const sendButton = document.getElementById("sendButton");
const messages = document.getElementById("messages");
const welcome = document.getElementById("welcome");

const modelStatus = document.getElementById("modelStatus");
const modelProgress = document.getElementById("modelProgress");
const statusDot = document.getElementById("statusDot");
const usage = document.getElementById("usage");
const limitMessage = document.getElementById("limitMessage");

const SYSTEM_PROMPT = `
Você é a ZAVEN AI, uma inteligência artificial especializada em
programação e criação de sites.

REGRAS:
- Responda em português brasileiro.
- Seja clara, educada e objetiva.
- Ajude com HTML, CSS, JavaScript e programação.
- Crie sites modernos, profissionais e responsivos.
- Explique códigos quando solicitado.
- Quando o usuário pedir um site completo, forneça o código
  completo em blocos identificados pela linguagem.
- Não invente que executou ou publicou projetos.
- Não diga que possui recursos que não possui.
`;

// ATUALIZAR STATUS

function setStatus(status, description, state = "") {
    modelStatus.textContent = status;
    modelProgress.textContent = description;
    statusDot.className = "status-dot " + state;
}

// CARREGAMENTO AUTOMÁTICO

async function initializeAI() {
    if (loading || engine) return;

    loading = true;
    input.disabled = true;
    sendButton.disabled = true;

    setStatus("Iniciando IA", "Verificando compatibilidade...", "loading");
    usage.textContent = "Preparando modelo local...";

    if (!window.isSecureContext) {
        setStatus("Conexão não segura", "Abra o site por HTTPS.", "error");
        usage.textContent = "O navegador precisa de HTTPS.";
        loading = false;
        return;
    }

    if (!navigator.gpu) {
        setStatus("WebGPU indisponível", "Dispositivo incompatível.", "error");
        usage.textContent = "Este dispositivo não suporta WebGPU.";
        loading = false;
        return;
    }

    try {
        setStatus("Baixando modelo", "O primeiro acesso pode demorar...", "loading");

        engine = await CreateMLCEngine(MODEL, {
            initProgressCallback: (progress) => {
                setStatus(
                    "Preparando IA",
                    progress.text || "Carregando modelo...",
                    "loading"
                );

                usage.textContent = progress.text || "Carregando...";
            }
        });

        setStatus(
            "IA pronta",
            "Modelo executado neste navegador.",
            "ready"
        );

        input.disabled = false;
        input.placeholder = "Descreva o que deseja criar...";
        updateLimit();

    } catch (error) {
        console.error(error);
        engine = null;

        setStatus(
            "Falha ao carregar",
            "Verifique WebGPU e memória disponível.",
            "error"
        );

        usage.textContent = "Não foi possível iniciar a IA.";
        input.disabled = true;
        sendButton.disabled = true;

    } finally {
        loading = false;
    }
}

// CRIAR MENSAGEM

function addMessage(role, content) {
    const message = document.createElement("div");
    message.className = `message ${role}`;

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = role === "user" ? "Você" : "N";

    const contentArea = document.createElement("div");
    contentArea.className = "message-content";

    const name = document.createElement("strong");
    name.textContent = role === "user" ? "Você" : "ZAVEN AI";

    const text = document.createElement("p");
    text.textContent = content;

    contentArea.append(name, text);
    message.append(avatar, contentArea);
    messages.appendChild(message);

    welcome.classList.add("hidden");

    message.scrollIntoView({
        behavior: "smooth",
        block: "end"
    });

    return { message, contentArea, text };
}

// EXTRAIR HTML DA RESPOSTA

function extractHTML(response) {
    const block = response.match(/```html\s*([\s\S]*?)```/i);

    if (block) return block[1].trim();

    const documentMatch = response.match(
        /<!DOCTYPE html>[\s\S]*?<\/html>/i
    );

    return documentMatch ? documentMatch[0] : null;
}

// BAIXAR ARQUIVOS

function downloadFile(content, filename, type) {
    const blob = new Blob([content], {
        type: type + ";charset=utf-8"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// MOSTRAR CÓDIGO

function showCode(container, code) {
    const wrapper = document.createElement("div");
    wrapper.className = "code-output";

    const header = document.createElement("div");
    header.className = "code-header";

    const label = document.createElement("span");
    label.textContent = "Código HTML";

    const actions = document.createElement("div");
    actions.className = "code-actions";

    const copyButton = document.createElement("button");
    copyButton.textContent = "Copiar";

    copyButton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(code);
            copyButton.textContent = "Copiado!";
        } catch {
            copyButton.textContent = "Falha ao copiar";
        }
    });

    const downloadButton = document.createElement("button");
    downloadButton.textContent = "Baixar";

    downloadButton.addEventListener("click", () => {
        downloadFile(code, "site-zaven.html", "text/html");
    });

    const previewButton = document.createElement("button");
    previewButton.textContent = "Prévia";

    previewButton.addEventListener("click", () => {
        const oldPreview = wrapper.querySelector("iframe");
        if (oldPreview) oldPreview.remove();

        const preview = document.createElement("iframe");

        preview.title = "Prévia do site";
        preview.setAttribute("sandbox", "allow-scripts");
        preview.style.width = "100%";
        preview.style.height = "350px";
        preview.style.background = "white";
        preview.style.border = "0";
        preview.style.borderTop = "1px solid #29292e";
        preview.srcdoc = code;

        wrapper.appendChild(preview);
    });

    actions.append(copyButton, downloadButton, previewButton);
    header.append(label, actions);

    const pre = document.createElement("pre");
    const codeElement = document.createElement("code");

    codeElement.textContent = code;

    pre.appendChild(codeElement);
    wrapper.append(header, pre);
    container.appendChild(wrapper);
}

// ATUALIZAR PROJETOS

function updateProjects() {
    const list = document.getElementById("projectList");

    list.innerHTML = "";

    if (projects.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-projects";
        empty.textContent = "Nenhum projeto criado nesta sessão.";
        list.appendChild(empty);
        return;
    }

    projects.forEach((project, index) => {
        const item = document.createElement("div");
        item.className = "project-item";

        const name = document.createElement("strong");
        name.textContent = project.name;

        const download = document.createElement("button");
        download.textContent = "Baixar HTML";

        download.addEventListener("click", () => {
            downloadFile(
                project.code,
                `projeto-zaven-${index + 1}.html`,
                "text/html"
            );
        });

        item.append(name, download);
        list.appendChild(item);
    });
}

// CONTROLE DO LIMITE DE 30 MENSAGENS

function updateLimit() {
    const reachedLimit = userMessageCount >= MAX_USER_MESSAGES;

    limitMessage.classList.toggle("hidden", !reachedLimit);

    input.disabled = !engine || reachedLimit;

    sendButton.disabled =
        !engine ||
        reachedLimit ||
        generating ||
        !input.value.trim();

    if (reachedLimit) {
        input.placeholder = "Limite atingido. Inicie outra conversa.";
        usage.textContent = "30 de 30 mensagens utilizadas.";
    } else {
        usage.textContent =
            `${userMessageCount} de ${MAX_USER_MESSAGES} mensagens utilizadas.`;
    }
}

// ENVIAR MENSAGEM PARA A IA

async function sendMessage() {
    const prompt = input.value.trim();

    if (!prompt || !engine || generating) return;

    if (userMessageCount >= MAX_USER_MESSAGES) {
        updateLimit();
        return;
    }

    generating = true;
    userMessageCount++;

    input.value = "";
    input.disabled = true;
    sendButton.disabled = true;

    addMessage("user", prompt);

    history.push({
        role: "user",
        content: prompt
    });

    const response = addMessage("assistant", "Pensando...");

    const messagesForAI = [
        {
            role: "system",
            content: SYSTEM_PROMPT
        },
        ...history.slice(-MAX_HISTORY_MESSAGES)
    ];

    let fullResponse = "";

    try {
        const stream = await engine.chat.completions.create({
            messages: messagesForAI,
            temperature: 0.5,
            max_tokens: MAX_RESPONSE_TOKENS,
            stream: true
        });

        response.text.textContent = "";

        for await (const chunk of stream) {
            const part = chunk.choices?.[0]?.delta?.content || "";

            fullResponse += part;
            response.text.textContent = fullResponse;

            response.message.scrollIntoView({
                behavior: "smooth",
                block: "end"
            });
        }

        if (!fullResponse.trim()) {
            fullResponse = "Não consegui produzir uma resposta.";
            response.text.textContent = fullResponse;
        }

        history.push({
            role: "assistant",
            content: fullResponse
        });

        const html = extractHTML(fullResponse);

        if (html) {
            showCode(response.contentArea, html);

            projects.unshift({
                name: "Projeto " + projects.length + 1,
                code: html
            });

            updateProjects();
        }

    } catch (error) {
        console.error("Erro na geração:", error);

        response.text.textContent =
            "Ocorreu um erro durante a geração. Tente novamente.";
    } finally {
        generating = false;
        updateLimit();
        input.focus();
    }
}

// BOTÃO ENVIAR

sendButton.addEventListener("click", sendMessage);

// ENTER PARA ENVIAR

input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
});

// ATUALIZAR BOTÃO AO DIGITAR

input.addEventListener("input", updateLimit);

// SUGESTÕES

document.querySelectorAll(".suggestion").forEach(button => {
    button.addEventListener("click", () => {
        if (!engine) {
            alert("A IA ainda está carregando. Aguarde.");
            return;
        }

        input.value = button.dataset.prompt;
        updateLimit();
        sendMessage();
    });
});

// NOVA CONVERSA

function newChat() {
    if (generating) return;

    history = [];
    userMessageCount = 0;

    messages.innerHTML = "";
    input.value = "";

    welcome.classList.remove("hidden");

    updateLimit();
    input.focus();
}

document.getElementById("newChat").addEventListener("click", newChat);
document.getElementById("clearChat").addEventListener("click", newChat);

document.getElementById("newChatFromLimit")
    .addEventListener("click", newChat);

// NAVEGAÇÃO

const chatView = document.getElementById("chatView");
const composerArea = document.getElementById("composerArea");
const projectsView = document.getElementById("projectsView");

document.getElementById("showChat").addEventListener("click", () => {
    chatView.classList.remove("hidden");
    composerArea.classList.remove("hidden");
    projectsView.classList.add("hidden");

    document.getElementById("showChat").classList.add("active");
    document.getElementById("showProjects").classList.remove("active");
});

document.getElementById("showProjects").addEventListener("click", () => {
    chatView.classList.add("hidden");
    composerArea.classList.add("hidden");
    projectsView.classList.remove("hidden");

    document.getElementById("showProjects").classList.add("active");
    document.getElementById("showChat").classList.remove("active");

    updateProjects();
});

// INICIALIZAÇÃO

sendButton.disabled = true;
input.disabled = true;

updateProjects();
initializeAI();
