
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

/* =========================================================
   ZAVEN HUB — CONFIGURAÇÃO SUPABASE
========================================================= */

const SUPABASE_URL = "https://awbpjojoybaxqtiimlst.supabase.co";

const SUPABASE_ANON_KEY = "sb_publishable_05tkgNHAVFQApt0lRT3AYw_I84Nsw-d";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* =========================================================
   UTILITÁRIOS
========================================================= */

const $ = (id) => document.getElementById(id);

const money = (value) =>
  Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });

let currentUser = null;
let currentSession = null;
let authMode = "login";
let editingCampaignId = null;
let toastTimeout = null;

function showToast(message, duration = 3000) {
  const toast = $("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, duration);
}

function setText(id, value) {
  const element = $(id);
  if (element) element.textContent = value;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[character];
  });
}

function formatDate(value) {
  if (!value) return "Data não disponível";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Data não disponível";
  }

  return date.toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short"
  });
}

function setButtonLoading(button, loading, loadingText = "Aguarde...") {
  if (!button) return;

  if (loading) {
    button.dataset.originalText = button.textContent;
    button.disabled = true;
    button.textContent = loadingText;
  } else {
    button.disabled = false;

    if (button.dataset.originalText) {
      button.textContent = button.dataset.originalText;
      delete button.dataset.originalText;
    }
  }
}

/* =========================================================
   NAVEGAÇÃO
========================================================= */

const pageNames = {
  inicio: "Visão geral",
  design: "Design Studio",
  tools: "Ferramentas",
  business: "Business",
  security: "Security Lab",
  notes: "Bloco de notas",
  email: "Email Marketing"
};

function navigateTo(pageName) {
  if (!pageNames[pageName]) return;

  document.querySelectorAll(".page").forEach((page) => {
    page.classList.remove("active");
  });

  const target = $("page-" + pageName);

  if (target) {
    target.classList.add("active");
  }

  document.querySelectorAll(".nav-item").forEach((button) => {
    button.classList.toggle(
      "active",
      button.dataset.page === pageName
    );
  });

  setText("pageCrumb", pageNames[pageName]);

  $("sidebar")?.classList.remove("open");

  if (pageName === "email" && currentUser) {
    loadEmailData();
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

document.querySelectorAll("[data-page]").forEach((element) => {
  element.addEventListener("click", (event) => {
    event.preventDefault();
    navigateTo(element.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach((element) => {
  element.addEventListener("click", () => {
    navigateTo(element.dataset.go);
  });
});

$("menuBtn")?.addEventListener("click", () => {
  $("sidebar")?.classList.toggle("open");
});

/* =========================================================
   AUTENTICAÇÃO
========================================================= */

function showAuthScreen(show) {
  const screen = $("authScreen");
  if (!screen) return;

  screen.classList.toggle("hidden", !show);
  document.body.classList.toggle("auth-active", show);
}

function setAuthMessage(message, type = "") {
  const element = $("authMessage");
  if (!element) return;

  element.textContent = message;
  element.className = "auth-message";

  if (type) {
    element.classList.add(type);
  }
}

function setAuthMode(mode) {
  authMode = mode;

  const nameField = $("nameField");
  const passwordField = $("authPassword")?.closest("label");
  const forgotButton = $("forgotPassword");
  const switchText = $("authSwitchText");
  const submit = $("authSubmit");

  if (nameField) {
    nameField.classList.toggle("hidden", mode !== "signup");
  }

  if (passwordField) {
    passwordField.classList.toggle("hidden", mode === "recovery-email");
  }

  if (forgotButton) {
    forgotButton.classList.toggle("hidden", mode !== "login");
  }

  if (mode === "login") {
    setText("authTitle", "Entre na sua conta");
    setText("authDescription", "Acesse seu espaço de trabalho ZAVEN.");
    setText("authSubmit", "Entrar");

    if (switchText) {
      switchText.innerHTML =
        'Ainda não tem conta? <button id="switchAuth" type="button">Criar conta</button>';
    }
  }

  if (mode === "signup") {
    setText("authTitle", "Criar conta");
    setText("authDescription", "Crie sua conta para acessar a ZAVEN HUB.");
    setText("authSubmit", "Criar conta");

    if (switchText) {
      switchText.innerHTML =
        'Já possui uma conta? <button id="switchAuth" type="button">Entrar</button>';
    }
  }

  if (mode === "recovery-email") {
    setText("authTitle", "Recuperar senha");
    setText(
      "authDescription",
      "Informe seu e-mail para receber o link de recuperação."
    );
    setText("authSubmit", "Enviar link");

    if (switchText) {
      switchText.innerHTML =
        '<button id="switchAuth" type="button">Voltar para entrar</button>';
    }
  }

  if (mode === "recovery-password") {
    setText("authTitle", "Nova senha");
    setText("authDescription", "Escolha uma nova senha para sua conta.");
    setText("authSubmit", "Salvar nova senha");

    if (passwordField) {
      passwordField.classList.remove("hidden");
    }

    if (switchText) {
      switchText.innerHTML = "";
    }
  }

  if (submit) {
    submit.disabled = false;
  }

  setAuthMessage("");

  bindAuthSwitch();
}

function bindAuthSwitch() {
  $("switchAuth")?.addEventListener("click", () => {
    setAuthMode(authMode === "login" ? "signup" : "login");
  });
}

$("forgotPassword")?.addEventListener("click", () => {
  setAuthMode("recovery-email");
});

$("authForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = $("authEmail")?.value.trim();
  const password = $("authPassword")?.value;
  const name = $("authName")?.value.trim();

  const submit = $("authSubmit");

  if (!email) {
    setAuthMessage("Informe seu endereço de e-mail.", "error");
    return;
  }

  if (authMode !== "recovery-email") {
    if (!password || password.length < 8) {
      setAuthMessage(
        "A senha precisa ter pelo menos 8 caracteres.",
        "error"
      );
      return;
    }
  }

  setButtonLoading(submit, true, "Processando...");

  try {
    if (authMode === "login") {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      currentSession = data.session;
      currentUser = data.user;

      showToast("Login realizado com sucesso!");
    }

    else if (authMode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name || ""
          }
        }
      });

      if (error) throw error;

      if (data.session) {
        currentSession = data.session;
        currentUser = data.user;
        showToast("Conta criada com sucesso!");
      } else {
        setAuthMessage(
          "Cadastro realizado! Confira seu e-mail para confirmar a conta.",
          "success"
        );
      }
    }

    else if (authMode === "recovery-email") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + window.location.pathname
      });

      if (error) throw error;

      setAuthMessage(
        "Se o endereço estiver cadastrado, você receberá um link de recuperação.",
        "success"
      );

      setButtonLoading(submit, false);
      return;
    }

    else if (authMode === "recovery-password") {
      const { error } = await supabase.auth.updateUser({
        password
      });

      if (error) throw error;

      setAuthMessage("Senha atualizada com sucesso!", "success");

      setTimeout(() => {
        setAuthMode("login");
      }, 1500);

      setButtonLoading(submit, false);
      return;
    }

    if (currentUser) {
      showAuthScreen(false);
      updateAccountInterface();
      navigateTo("inicio");
    }

  } catch (error) {
    console.error("Erro de autenticação:", error);

    let message = error.message || "Não foi possível concluir a operação.";

    if (message.toLowerCase().includes("invalid login credentials")) {
      message = "E-mail ou senha incorretos.";
    }

    if (message.toLowerCase().includes("email not confirmed")) {
      message = "Confirme seu e-mail antes de entrar.";
    }

    if (message.toLowerCase().includes("user already registered")) {
      message = "Este e-mail já possui uma conta.";
    }

    setAuthMessage(message, "error");

  } finally {
    setButtonLoading(submit, false);
  }
});

function updateAccountInterface() {
  if (currentUser) {
    setText("accountStatus", "Conectado");
    setText("accountEmail", currentUser.email || "");
    $("logoutBtn")?.classList.remove("hidden");
  } else {
    setText("accountStatus", "Desconectado");
    setText("accountEmail", "");
    $("logoutBtn")?.classList.add("hidden");
  }
}

$("logoutBtn")?.addEventListener("click", async () => {
  try {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    currentUser = null;
    currentSession = null;

    updateAccountInterface();
    showAuthScreen(true);
    setAuthMode("login");

    showToast("Você saiu da sua conta.");

  } catch (error) {
    console.error(error);
    showToast("Não foi possível sair da conta.");
  }
});

supabase.auth.onAuthStateChange((event, session) => {
  currentSession = session;
  currentUser = session?.user || null;

  updateAccountInterface();

  if (event === "PASSWORD_RECOVERY") {
    showAuthScreen(true);
    setAuthMode("recovery-password");
    return;
  }

  if (currentUser) {
    showAuthScreen(false);
  } else {
    showAuthScreen(true);
    setAuthMode("login");
  }
});

async function initializeAuth() {
  try {
    const { data, error } = await supabase.auth.getSession();

    if (error) throw error;

    currentSession = data.session;
    currentUser = data.session?.user || null;

    updateAccountInterface();

    if (currentUser) {
      showAuthScreen(false);
    } else {
      showAuthScreen(true);
      setAuthMode("login");
    }

  } catch (error) {
    console.error("Erro ao iniciar autenticação:", error);

    setText("accountStatus", "Erro de conexão");
    showAuthScreen(true);
    setAuthMessage("Não foi possível conectar ao Supabase.", "error");
  }
}

/* =========================================================
   DESIGN STUDIO
========================================================= */

const designCanvas = $("designCanvas");
const designContext = designCanvas?.getContext("2d");

function drawDesign() {
  if (!designCanvas || !designContext) return;

  const brand = $("designBrand")?.value || "ZAVEN STUDIO";
  const title = $("designTitle")?.value || "";
  const description = $("designDesc")?.value || "";
  const highlight = $("designPrice")?.value || "";
  const color = $("designColor")?.value || "#3478f6";

  const format = $("designFormat")?.value || "square";

  const dimensions = {
    square: [540, 540],
    portrait: [432, 540],
    story: [304, 540]
  };

  const [width, height] = dimensions[format] || dimensions.square;

  designCanvas.width = width;
  designCanvas.height = height;

  const ctx = designContext;

  ctx.fillStyle = "#080b12";
  ctx.fillRect(0, 0, width, height);

  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, "#101827");

  ctx.globalAlpha = 0.2;
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 15px Arial";
  ctx.fillText(brand.toUpperCase(), 38, 55);

  ctx.fillStyle = color;
  ctx.fillRect(38, 80, 48, 4);

  ctx.fillStyle = "#ffffff";
  ctx.font = `bold ${Math.min(width * 0.075, 34)}px Arial`;

  const titleLines = wrapText(
    ctx,
    title.toUpperCase(),
    width - 76
  );

  let titleY = height * 0.38;

  titleLines.slice(0, 4).forEach((line) => {
    ctx.fillText(line, 38, titleY);
    titleY += Math.min(width * 0.095, 43);
  });

  ctx.fillStyle = "#c1cad8";
  ctx.font = `${Math.max(12, width * 0.027)}px Arial`;

  const descriptionLines = wrapText(
    ctx,
    description,
    width - 76
  );

  let descriptionY = titleY + 20;

  descriptionLines.slice(0, 4).forEach((line) => {
    ctx.fillText(line, 38, descriptionY);
    descriptionY += 21;
  });

  const buttonY = height - 100;

  ctx.fillStyle = color;
  ctx.fillRect(38, buttonY, width - 76, 48);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 14px Arial";
  ctx.textAlign = "center";
  ctx.fillText(
    highlight.toUpperCase(),
    width / 2,
    buttonY + 30
  );

  ctx.textAlign = "left";

  ctx.fillStyle = "#78869b";
  ctx.font = "10px Arial";
  ctx.fillText("ZAVEN HUB", 38, height - 30);
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = "";

  for (const word of words) {
    const testLine = line ? line + " " + word : word;

    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = testLine;
    }
  }

  if (line) lines.push(line);

  return lines;
}

[
  "designBrand",
  "designTitle",
  "designDesc",
  "designPrice",
  "designColor",
  "designFormat"
].forEach((id) => {
  $(id)?.addEventListener("input", drawDesign);
  $(id)?.addEventListener("change", drawDesign);
});

$("downloadDesign")?.addEventListener("click", () => {
  if (!designCanvas) return;

  drawDesign();

  designCanvas.toBlob((blob) => {
    if (!blob) {
      showToast("Não foi possível gerar a imagem.");
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "zaven-design.png";
    link.click();

    URL.revokeObjectURL(url);

    showToast("Arte exportada com sucesso!");
  }, "image/png");
});

/* =========================================================
   CONTADOR DE TEXTO
========================================================= */

function updateTextCounter() {
  const text = $("counterText")?.value || "";

  const words = text.trim()
    ? text.trim().split(/\s+/).length
    : 0;

  setText("charCount", text.length);
  setText("wordCount", words);
}

$("counterText")?.addEventListener("input", updateTextCounter);

/* =========================================================
   FORMATADOR JSON
========================================================= */

function processJSON(minify = false) {
  const input = $("jsonInput")?.value || "";

  try {
    const parsed = JSON.parse(input);

    const result = minify
      ? JSON.stringify(parsed)
      : JSON.stringify(parsed, null, 2);

    $("jsonInput").value = result;

    setText("jsonResult", "JSON válido e processado.");
    $("jsonResult")?.classList.remove("error");

  } catch (error) {
    setText("jsonResult", "JSON inválido: " + error.message);
    $("jsonResult")?.classList.add("error");
  }
}

$("formatJson")?.addEventListener("click", () => processJSON(false));
$("minifyJson")?.addEventListener("click", () => processJSON(true));

/* =========================================================
   GERADOR DE CORES
========================================================= */

function randomColor() {
  return "#" + Math.floor(Math.random() * 16777215)
    .toString(16)
    .padStart(6, "0");
}

function generatePalette() {
  const palette = $("palette");
  if (!palette) return;

  palette.innerHTML = "";

  for (let i = 0; i < 5; i++) {
    const color = randomColor();

    const item = document.createElement("button");
    item.type = "button";
    item.className = "palette-color";
    item.style.backgroundColor = color;
    item.title = "Copiar " + color;
    item.setAttribute("aria-label", "Copiar cor " + color);

    const label = document.createElement("span");
    label.textContent = color.toUpperCase();

    item.appendChild(label);

    item.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(color);
        showToast("Cor copiada: " + color);
      } catch {
        showToast("Não foi possível copiar a cor.");
      }
    });

    palette.appendChild(item);
  }
}

$("newPalette")?.addEventListener("click", generatePalette);

/* =========================================================
   CALCULADORA
========================================================= */

$("calculate")?.addEventListener("click", () => {
  const a = Number($("calcA")?.value);
  const b = Number($("calcB")?.value);
  const operation = $("calcOp")?.value;

  if ($("calcA")?.value.trim() === "" ||
      $("calcB")?.value.trim() === "") {
    setText("calcResult", "Informe os dois números.");
    return;
  }

  let result;

  switch (operation) {
    case "+":
      result = a + b;
      break;

    case "-":
      result = a - b;
      break;

    case "*":
      result = a * b;
      break;

    case "/":
      if (b === 0) {
        setText("calcResult", "Não é possível dividir por zero.");
        return;
      }

      result = a / b;
      break;

    default:
      return;
  }

  setText(
    "calcResult",
    "Resultado: " + result.toLocaleString("pt-BR")
  );
});

/* =========================================================
   BUSINESS — ESTIMADOR
========================================================= */

function calculateEstimate() {
  const hours = Number($("hours")?.value || 0);
  const rate = Number($("hourRate")?.value || 0);
  const extra = Number($("extraCost")?.value || 0);

  if (hours < 0 || rate < 0 || extra < 0) {
    showToast("Os valores não podem ser negativos.");
    return;
  }

  const total = hours * rate + extra;

  setText("estimateTotal", money(total));
}

$("estimateBtn")?.addEventListener("click", calculateEstimate);

/* =========================================================
   BLOCO DE NOTAS
========================================================= */

const NOTES_STORAGE_KEY = "zaven_hub_notes_v1";

function loadNotes() {
  try {
    const notes = localStorage.getItem(NOTES_STORAGE_KEY);

    if ($("notesArea")) {
      $("notesArea").value = notes || "";
    }
  } catch (error) {
    console.error("Erro ao carregar notas:", error);
  }
}

function saveNotes() {
  try {
    localStorage.setItem(
      NOTES_STORAGE_KEY,
      $("notesArea")?.value || ""
    );

    setText("saveState", "Salvo");
  } catch (error) {
    console.error(error);
    setText("saveState", "Erro ao salvar");
  }
}

let notesSaveTimeout;

$("notesArea")?.addEventListener("input", () => {
  setText("saveState", "Salvando...");

  clearTimeout(notesSaveTimeout);

  notesSaveTimeout = setTimeout(saveNotes, 400);
});

$("clearNotes")?.addEventListener("click", () => {
  const confirmed = confirm(
    "Tem certeza de que deseja apagar todas as anotações?"
  );

  if (!confirmed) return;

  if ($("notesArea")) {
    $("notesArea").value = "";
  }

  saveNotes();
  showToast("Anotações apagadas.");
});

$("downloadNotes")?.addEventListener("click", () => {
  const content = $("notesArea")?.value || "";

  const blob = new Blob([content], {
    type: "text/plain;charset=utf-8"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "zaven-anotacoes.txt";
  link.click();

  URL.revokeObjectURL(url);

  showToast("Arquivo TXT exportado.");
});

/* =========================================================
   EMAIL MARKETING — CONFIGURAÇÃO
========================================================= */

/*
  TABELA email_contacts:

  id          uuid (primary key, default gen_random_uuid())
  user_id     uuid (references auth.users)
  name        text
  email       text
  consent     boolean
  created_at  timestamptz

  TABELA email_campaigns:

  id          uuid (primary key, default gen_random_uuid())
  user_id     uuid (references auth.users)
  name        text
  subject     text
  body        text
  status      text
  created_at  timestamptz
  updated_at  timestamptz

  IMPORTANTE:
  Ative RLS e crie políticas para que cada usuário
  acesse apenas seus próprios registros.
*/

const CONTACTS_TABLE = "email_contacts";
const CAMPAIGNS_TABLE = "email_campaigns";

let contactsCache = [];
let campaignsCache = [];

function requireUser() {
  if (!currentUser) {
    showToast("Entre na sua conta primeiro.");
    return false;
  }

  return true;
}

/* =========================================================
   MODELOS DE CAMPANHA
========================================================= */

const campaignTemplates = {
  blank: {
    subject: "",
    body: ""
  },

  welcome: {
    subject: "Boas-vindas à ZAVEN HUB!",
    body:
      "Olá!\n\n" +
      "É um prazer ter você conosco.\n\n" +
      "A ZAVEN HUB reúne ferramentas e recursos para ajudar você a criar, aprender e organizar seus projetos.\n\n" +
      "Obrigado por acompanhar nosso trabalho!\n\n" +
      "Equipe ZAVEN HUB"
  },

  update: {
    subject: "Confira as novidades da ZAVEN HUB",
    body:
      "Olá!\n\n" +
      "Temos novidades para compartilhar.\n\n" +
      "Estamos trabalhando para melhorar nossos recursos e oferecer uma experiência cada vez melhor.\n\n" +
      "Acompanhe nossas próximas atualizações!\n\n" +
      "Equipe ZAVEN HUB"
  },

  announcement: {
    subject: "Comunicado ZAVEN HUB",
    body:
      "Olá!\n\n" +
      "Temos um comunicado importante.\n\n" +
      "Escreva aqui as informações que deseja compartilhar.\n\n" +
      "Atenciosamente,\n" +
      "Equipe ZAVEN HUB"
  }
};

$("campaignTemplate")?.addEventListener("change", () => {
  const template = campaignTemplates[$("campaignTemplate").value];

  if (!template) return;

  $("campaignSubject").value = template.subject;
  $("campaignBody").value = template.body;

  updateCampaignPreview();
});

/* =========================================================
   PRÉ-VISUALIZAÇÃO
========================================================= */

function updateCampaignPreview() {
  const name = $("campaignName")?.value.trim();
  const subject = $("campaignSubject")?.value.trim();
  const body = $("campaignBody")?.value.trim();

  setText(
    "previewSubject",
    subject || "Assunto da campanha"
  );

  setText(
    "previewTitle",
    name || "Sua mensagem aparecerá aqui"
  );

  setText(
    "previewBody",
    body || "Digite o conteúdo da campanha para visualizar como ele ficará."
  );
}

$("previewCampaign")?.addEventListener("click", () => {
  updateCampaignPreview();
  showToast("Prévia atualizada.");
});

[
  "campaignName",
  "campaignSubject",
  "campaignBody"
].forEach((id) => {
  $(id)?.addEventListener("input", updateCampaignPreview);
});

/* =========================================================
   CARREGAR DADOS DO EMAIL MARKETING
========================================================= */

async function loadEmailData() {
  if (!requireUser()) return;

  await Promise.all([
    loadContacts(),
    loadCampaigns()
  ]);

  updateEmailStats();
}

/* =========================================================
   CONTATOS
========================================================= */

async function loadContacts() {
  if (!currentUser) return;

  const container = $("contactList");

  if (container) {
    container.innerHTML = '<p class="hint">Carregando contatos...</p>';
  }

  try {
    const { data, error } = await supabase
      .from(CONTACTS_TABLE)
      .select("*")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    contactsCache = data || [];

    renderContacts();

  } catch (error) {
    console.error("Erro ao carregar contatos:", error);

    if (container) {
      container.innerHTML =
        '<p class="hint">Não foi possível carregar os contatos. Confira a configuração da tabela no Supabase.</p>';
    }
  }
}

function renderContacts() {
  const container = $("contactList");
  if (!container) return;

  if (contactsCache.length === 0) {
    container.innerHTML =
      '<p class="hint">Nenhum contato cadastrado ainda.</p>';
    return;
  }

  container.innerHTML = contactsCache.map((contact) => `
    <div class="email-list-item">
      <div class="email-list-info">
        <strong>${escapeHTML(contact.name || "Sem nome")}</strong>
        <span>${escapeHTML(contact.email)}</span>
        <small>Consentimento registrado · ${formatDate(contact.created_at)}</small>
      </div>

      <button
        class="secondary-btn email-delete-btn"
        type="button"
        data-delete-contact="${escapeHTML(contact.id)}"
      >
        Remover
      </button>
    </div>
  `).join("");
}

$("emailContactForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!requireUser()) return;

  const name = $("contactName")?.value.trim() || "";
  const email = $("contactEmail")?.value.trim().toLowerCase();
  const consent = $("contactConsent")?.checked;

  if (!email) {
    showToast("Informe um endereço de e-mail.");
    return;
  }

  if (!consent) {
    showToast("É necessário confirmar a autorização.");
    return;
  }

  const submit = $("emailContactForm")?.querySelector(
    'button[type="submit"]'
  );

  setButtonLoading(submit, true, "Adicionando...");

  try {
    const alreadyExists = contactsCache.some(
      (contact) => contact.email.toLowerCase() === email
    );

    if (alreadyExists) {
      showToast("Este contato já está cadastrado.");
      return;
    }

    const { error } = await supabase
      .from(CONTACTS_TABLE)
      .insert({
        user_id: currentUser.id,
        name,
        email,
        consent: true
      });

    if (error) throw error;

    $("contactName").value = "";
    $("contactEmail").value = "";
    $("contactConsent").checked = false;

    await loadContacts();
    updateEmailStats();

    showToast("Contato adicionado com sucesso!");

  } catch (error) {
    console.error("Erro ao adicionar contato:", error);

    showToast(
      "Não foi possível adicionar. Confira as tabelas e permissões do Supabase."
    );

  } finally {
    setButtonLoading(submit, false);
  }
});

$("contactList")?.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-delete-contact]");

  if (!button) return;
  if (!requireUser()) return;

  const id = button.dataset.deleteContact;

  const confirmed = confirm(
    "Deseja realmente remover este contato?"
  );

  if (!confirmed) return;

  button.disabled = true;

  try {
    const { error } = await supabase
      .from(CONTACTS_TABLE)
      .delete()
      .eq("id", id)
      .eq("user_id", currentUser.id);

    if (error) throw error;

    await loadContacts();
    updateEmailStats();

    showToast("Contato removido.");

  } catch (error) {
    console.error(error);
    showToast("Não foi possível remover o contato.");
    button.disabled = false;
  }
});

/* =========================================================
   CAMPANHAS
========================================================= */

async function loadCampaigns() {
  if (!currentUser) return;

  const container = $("campaignList");

  if (container) {
    container.innerHTML = '<p class="hint">Carregando campanhas...</p>';
  }

  try {
    const { data, error } = await supabase
      .from(CAMPAIGNS_TABLE)
      .select("*")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    campaignsCache = data || [];

    renderCampaigns();

  } catch (error) {
    console.error("Erro ao carregar campanhas:", error);

    if (container) {
      container.innerHTML =
        '<p class="hint">Não foi possível carregar campanhas. Confira a tabela no Supabase.</p>';
    }
  }
}

function renderCampaigns() {
  const container = $("campaignList");
  if (!container) return;

  if (campaignsCache.length === 0) {
    container.innerHTML =
      '<p class="hint">Nenhuma campanha salva ainda.</p>';
    return;
  }

  container.innerHTML = campaignsCache.map((campaign) => `
    <div class="email-list-item campaign-item">
      <div class="email-list-info">
        <strong>${escapeHTML(campaign.name)}</strong>
        <span>${escapeHTML(campaign.subject)}</span>
        <small>
          Rascunho · ${formatDate(campaign.updated_at || campaign.created_at)}
        </small>
      </div>

      <div class="email-item-actions">
        <button
          class="secondary-btn"
          type="button"
          data-edit-campaign="${escapeHTML(campaign.id)}"
        >
          Editar
        </button>

        <button
          class="secondary-btn email-delete-btn"
          type="button"
          data-delete-campaign="${escapeHTML(campaign.id)}"
        >
          Excluir
        </button>
      </div>
    </div>
  `).join("");
}

function resetCampaignEditor() {
  editingCampaignId = null;

  $("campaignName").value = "";
  $("campaignSubject").value = "";
  $("campaignBody").value = "";
  $("campaignTemplate").value = "blank";

  const button = $("saveCampaign");

  if (button) {
    button.textContent = "Salvar rascunho";
  }

  updateCampaignPreview();
}

$("saveCampaign")?.addEventListener("click", async () => {
  if (!requireUser()) return;

  const name = $("campaignName")?.value.trim();
  const subject = $("campaignSubject")?.value.trim();
  const body = $("campaignBody")?.value.trim();

  if (!name || !subject || !body) {
    showToast("Preencha o nome, assunto e mensagem.");
    return;
  }

  const button = $("saveCampaign");

  setButtonLoading(button, true, "Salvando...");

  try {
    const campaignData = {
      user_id: currentUser.id,
      name,
      subject,
      body,
      status: "draft",
      updated_at: new Date().toISOString()
    };

    let result;

    if (editingCampaignId) {
      result = await supabase
        .from(CAMPAIGNS_TABLE)
        .update(campaignData)
        .eq("id", editingCampaignId)
        .eq("user_id", currentUser.id);
    } else {
      result = await supabase
        .from(CAMPAIGNS_TABLE)
        .insert(campaignData);
    }

    if (result.error) throw result.error;

    showToast(
      editingCampaignId
        ? "Campanha atualizada!"
        : "Rascunho salvo com sucesso!"
    );

    resetCampaignEditor();

    await loadCampaigns();
    updateEmailStats();

  } catch (error) {
    console.error("Erro ao salvar campanha:", error);

    showToast(
      "Não foi possível salvar. Verifique a tabela e as políticas RLS."
    );

  } finally {
    setButtonLoading(button, false);
  }
});

$("campaignList")?.addEventListener("click", async (event) => {
  const editButton = event.target.closest("[data-edit-campaign]");
  const deleteButton = event.target.closest("[data-delete-campaign]");

  if (!editButton && !deleteButton) return;
  if (!requireUser()) return;

  if (editButton) {
    const campaign = campaignsCache.find(
      (item) => String(item.id) === editButton.dataset.editCampaign
    );

    if (!campaign) return;

    editingCampaignId = campaign.id;

    $("campaignName").value = campaign.name || "";
    $("campaignSubject").value = campaign.subject || "";
    $("campaignBody").value = campaign.body || "";
    $("campaignTemplate").value = "blank";

    const button = $("saveCampaign");

    if (button) {
      button.textContent = "Atualizar campanha";
    }

    updateCampaignPreview();

    $("campaignName")?.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

    showToast("Campanha carregada para edição.");
  }

  if (deleteButton) {
    const id = deleteButton.dataset.deleteCampaign;

    const confirmed = confirm(
      "Deseja excluir esta campanha?"
    );

    if (!confirmed) return;

    deleteButton.disabled = true;

    try {
      const { error } = await supabase
        .from(CAMPAIGNS_TABLE)
        .delete()
        .eq("id", id)
        .eq("user_id", currentUser.id);

      if (error) throw error;

      if (String(editingCampaignId) === String(id)) {
        resetCampaignEditor();
      }

      await loadCampaigns();
      updateEmailStats();

      showToast("Campanha excluída.");

    } catch (error) {
      console.error(error);
      showToast("Não foi possível excluir a campanha.");
      deleteButton.disabled = false;
    }
  }
});

$("refreshCampaigns")?.addEventListener("click", async () => {
  if (!requireUser()) return;

  await Promise.all([
    loadCampaigns(),
    loadContacts()
  ]);

  updateEmailStats();

  showToast("Dados atualizados.");
});

/* =========================================================
   ESTATÍSTICAS DO EMAIL MARKETING
========================================================= */

function updateEmailStats() {
  setText("emailContactCount", contactsCache.length);
  setText("emailCampaignCount", campaignsCache.length);

  const drafts = campaignsCache.filter(
    (campaign) => campaign.status === "draft"
  ).length;

  setText("emailDraftCount", drafts);
}

/* =========================================================
   INICIALIZAÇÃO
========================================================= */

function initializeInterface() {
  drawDesign();
  updateTextCounter();
  generatePalette();
  calculateEstimate();
  loadNotes();
  updateCampaignPreview();

  navigateTo("inicio");
}

initializeInterface();
initializeAuth();
