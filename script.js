
import { CreateMLCEngine } from "https://esm.run/@mlc-ai/web-llm";

const MODEL = "Qwen2.5-Coder-0.5B-Instruct-q4f16_1-MLC";

let engine = null;
let loading = false;
let generating = false;
let history = [];
let projects = [];

const input = document.getElementById("userInput");
const sendButton = document.getElementById("sendButton");
const loadButton = document.getElementById("loadModel");
const messages = document.getElementById("messages");
const welcome = document.getElementById("welcome");

const modelStatus = document.getElementById("modelStatus");
const modelProgress = document.getElementById("modelProgress");
const statusDot = document.getElementById("statusDot");

const SYSTEM_PROMPT = `
Você é a ZAVEN AI, uma inteligência artificial especializada em
criação de sites e programação.

Responda sempre em português brasileiro.

Suas funções:
- Ajudar a criar sites profissionais.
- Escrever HTML, CSS e JavaScript.
- Explicar códigos.
- Corrigir erros.
- Criar páginas responsivas.
- Ajudar com projetos de programação.

Quando o usuário pedir um site completo, forneça o código
HTML completo dentro de um bloco de código html.

Seja clara, educada e objetiva.
Não diga que executou ações que não executou.
`;

// CARREGAR MODELO

async function loadAI() {
    if (engine || loading) return;

    if (!navigator.gpu) {
        modelStatus.textContent = "WebGPU indisponível";
        modelProgress.textContent = "Este navegador ou dispositivo não suporta WebGPU.";
        alert("Seu navegador ou dispositivo não possui suporte ao WebGPU.");
        return;
    }

    loading = true;
    loadButton.disabled = true;
    loadButton.textContent = "Carregando...";
    statusDot.className = "status-dot loading";
    modelStatus.textContent = "Baixando modelo";
    modelProgress.textContent = "Preparando a inteligência artificial...";

    try {
        engine = await CreateMLCEngine(MODEL, {
            initProgressCallback: (progress) => {
                const percent = Math.round((progress.progress || 0) * 100);

                modelStatus.textContent = "Preparando IA";
                modelProgress.textContent =
                    progress.text || `${percent}% carregado`;
            }
        });

        statusDot.className = "status-dot ready";
        modelStatus.textContent = "IA pronta";
        modelProgress.textContent = "Modelo executado neste navegador";

        loadButton.textContent = "Modelo carregado";
        sendButton.disabled = false;

    } catch (error) {
        console.error(error);

        engine = null;
        statusDot.className = "status-dot";
        modelStatus.textContent = "Falha ao carregar";
        modelProgress.textContent = "Verifique memória, GPU e conexão.";

        loadButton.disabled = false;
        loadButton.textContent = "Tentar novamente";

        alert("Não foi possível carregar o modelo. " + error.message);

    } finally {
        loading = false;
    }
}

// INICIAR MODELO PELO BOTÃO

loadButton.addEventListener("click", loadAI);

// INTERFACE DO CHAT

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

// IDENTIFICAR CÓDIGO GERADO

function extractHTML(text) {
    const match = text.match(/```html\s*([\s\S]*?)```/i);

    if (match) return match[1].trim();

    const documentMatch = text.match(
        /<!DOCTYPE html>[\s\S]*?<\/html>/i
    );

    if (documentMatch) return documentMatch[0];

    return null;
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
            copyButton.textContent = "Não foi possível copiar";
        }
    });

    const downloadButton = document.createElement("button");
    downloadButton.textContent = "Baixar HTML";

    downloadButton.addEventListener("click", () => {
        const blob = new Blob([code], {
            type: "text/html;charset=utf-8"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "site-zaven.html";
        link.click();

        URL.revokeObjectURL(url);
    });

    const previewButton = document.createElement("button");
    previewButton.textContent = "Prévia";

    previewButton.addEventListener("click", () => {
        const preview = document.createElement("iframe");

        preview.title = "Prévia do site gerado";
        preview.setAttribute("sandbox", "allow-scripts");
        preview.style.width = "100%";
        preview.style.height = "350px";
        preview.style.background = "white";
        preview.style.border = "0";
        preview.style.borderTop = "1px solid #29292e";

        preview.srcdoc = code;

        if (wrapper.querySelector("iframe")) {
            wrapper.querySelector("iframe").remove();
        }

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

// ENVIAR MENSAGEM PARA A IA

async function sendMessage() {
    const prompt = input.value.trim();

    if (!prompt || generating) return;

    if (!engine) {
        alert("Primeiro carregue o modelo de IA.");
        return;
    }

    generating = true;
    sendButton.disabled = true;

    addMessage("user", prompt);

    history.push({
        role: "user",
        content: prompt
    });

    input.value = "";

    const response = addMessage("assistant", "Pensando...");

    response.text.textContent = "";

    const messagesForAI = [
        {
            role: "system",
            content: SYSTEM_PROMPT
        },
        ...history.slice(-12)
    ];

    let fullResponse = "";

    try {
        const stream = await engine.chat.completions.create({
            messages: messagesForAI,
            temperature: 0.5,
            max_tokens: 1800,
            stream: true
        });

        for await (const chunk of stream) {
            const part = chunk.choices?.[0]?.delta?.content || "";

            fullResponse += part;
            response.text.textContent = fullResponse;

            response.message.scrollIntoView({
                behavior: "smooth",
                block: "end"
            });
        }

        history.push({
            role: "assistant",
            content: fullResponse
        });

        const html = extractHTML(fullResponse);

        if (html) {
            showCode(response.contentArea, html);

            projects.unshift({
                name: "Projeto " + (projects.length + 1),
                code: html
            });

            updateProjects();
        }

    } catch (error) {
        console.error(error);

        response.text.textContent =
            "Não consegui gerar uma resposta. Tente novamente.";

    } finally {
        generating = false;
        sendButton.disabled = false;
        input.focus();
    }
}

// BOTÃO ENVIAR

sendButton.addEventListener("click", sendMessage);

// ENTER PARA ENVIAR

input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
});

// ATIVAR BOTÃO QUANDO EXISTIR TEXTO

input.addEventListener("input", () => {
    sendButton.disabled = !input.value.trim() || !engine || generating;
});

// SUGESTÕES INICIAIS

document.querySelectorAll(".suggestion").forEach(button => {
    button.addEventListener("click", () => {
        input.value = button.dataset.prompt;
        sendMessage();
    });
});

// NOVA CONVERSA

document.getElementById("newChat").addEventListener("click", newChat);

document.getElementById("clearChat").addEventListener("click", newChat);

function newChat() {
    history = [];
    messages.innerHTML = "";
    welcome.classList.remove("hidden");
    input.value = "";

    sendButton.disabled = !engine;
}

// PROJETOS

function updateProjects() {
    const list = document.getElementById("projectList");

    list.innerHTML = "";

    projects.forEach((project, index) => {
        const item = document.createElement("div");
        item.className = "project-item";

        const name = document.createElement("strong");
        name.textContent = project.name;

        const download = document.createElement("button");
        download.textContent = "Baixar";
        download.style.marginLeft = "15px";

        download.addEventListener("click", () => {
            const blob = new Blob([project.code], {
                type: "text/html;charset=utf-8"
            });

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = `projeto-zaven-${index + 1}.html`;
            link.click();

            URL.revokeObjectURL(url);
        });

        item.append(name, download);
        list.appendChild(item);
    });
}

// NAVEGAÇÃO

document.getElementById("showChat").addEventListener("click", () => {
    document.getElementById("chatView").classList.remove("hidden");
    document.querySelector(".composer-area").classList.remove("hidden");
    document.getElementById("projectsView").classList.add("hidden");
});

document.getElementById("showProjects").addEventListener("click", () => {
    document.getElementById("chatView").classList.add("hidden");
    document.querySelector(".composer-area").classList.add("hidden");
    document.getElementById("projectsView").classList.remove("hidden");
});

// ESTADO INICIAL

sendButton.disabled = true;
modelStatus.textContent = "IA não carregada";
modelProgress.textContent = "Carregue o modelo para começar";
