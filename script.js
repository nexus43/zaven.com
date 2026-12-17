import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

/* =========================================================
   CONFIGURAÇÃO SUPABASE
   Use somente a chave publishable no frontend.
========================================================= */

const SUPABASE_URL = "https://awbpjojoybaxqtiimlst.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_05tkgNHAVFQApt0lRT3AYw_I84Nsw-d";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentUser = null;
let authMode = "login";
let recoveryMode = false;
let editingCampaignId = null;
let toastTimer = null;

/* =========================================================
   ELEMENTOS E UTILITÁRIOS
========================================================= */

const $ = (id) => document.getElementById(id);

function showToast(message, duration = 3000) {
  const toast = $("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, duration);
}

function setText(id, value) {
  const element = $(id);
  if (element) element.textContent = value;
}

function setButtonLoading(button, loading, loadingText = "Aguarde...") {
  if (!button) return;

  if (loading) {
    button.dataset.originalText = button.textContent;
    button.textContent = loadingText;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.originalText || button.textContent;
    button.disabled = false;
    delete button.dataset.originalText;
  }
}

function formatCurrency(value) {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function safeNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

/* =========================================================
   NAVEGAÇÃO SPA — NÃO RECARREGA A PÁGINA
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

  const target = $(`page-${pageName}`);
  if (target) target.classList.add("active");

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

  if (pageName === "design") {
    drawDesign();
  }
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

document.addEventListener("click", (event) => {
  const sidebar = $("sidebar");
  const menuButton = $("menuBtn");

  if (
    window.innerWidth <= 760 &&
    sidebar?.classList.contains("open") &&
    !sidebar.contains(event.target) &&
    !menuButton?.contains(event.target)
  ) {
    sidebar.classList.remove("open");
  }
});

/* =========================================================
   AUTENTICAÇÃO E ESTADO DA CONTA
========================================================= */

function showAuthScreen() {
  document.body.classList.remove("authenticated");
  currentUser = null;

  setText("accountEmail", "");
  setText("accountStatus", "Desconectado");
}

function showApp(user) {
  currentUser = user;
  document.body.classList.add("authenticated");

  setText("accountEmail", user.email || "");
  setText("accountStatus", "Conta conectada");

  loadEmailData();
}

function setAuthMessage(message, isError = false) {
  const element = $("authMessage");
  if (!element) return;

  element.textContent = message;
  element.classList.toggle("error", isError);
}

function setAuthMode(mode) {
   $("authSwitchText")?.classList.remove("hidden");
  authMode = mode;
  recoveryMode = false;

  $("nameField")?.classList.toggle("hidden", mode !== "signup");
  $("forgotPassword")?.classList.toggle("hidden", mode !== "login");
  $("passwordField")?.classList.remove("hidden");

  const password = $("authPassword");
  if (password) {
    password.required = true;
    password.value = "";
    password.autocomplete = mode === "signup" ? "new-password" : "current-password";
  }

  if (mode === "signup") {
    setText("authTitle", "Criar sua conta");
    setText("authDescription", "Cadastre-se para acessar seu espaço de trabalho.");
    setText("authSubmit", "Criar conta");

    $("authSwitchText").innerHTML =
      'Já tem uma conta? <button id="switchAuth" type="button">Entrar</button>';
  } else {
    setText("authTitle", "Entre na sua conta");
    setText("authDescription", "Acesse seu espaço de trabalho ZAVEN.");
    setText("authSubmit", "Entrar");

    $("authSwitchText").innerHTML =
      'Ainda não tem conta? <button id="switchAuth" type="button">Criar conta</button>';
  }

  $("switchAuth")?.addEventListener("click", () => {
    setAuthMode(authMode === "login" ? "signup" : "login");
  });

  setAuthMessage("");
}

function setRecoveryMode() {
  recoveryMode = true;
  authMode = "recovery";

  $("nameField")?.classList.add("hidden");
  $("forgotPassword")?.classList.add("hidden");
  $("authSwitchText")?.classList.add("hidden");
  $("passwordField")?.classList.remove("hidden");

  const password = $("authPassword");
  if (password) {
    password.required = true;
    password.value = "";
    password.autocomplete = "new-password";
    password.placeholder = "Digite sua nova senha";
  }

  setText("authTitle", "Redefinir senha");
  setText("authDescription", "Informe uma nova senha para sua conta.");
  setText("authSubmit", "Salvar nova senha");
  setAuthMessage("Digite uma nova senha com pelo menos 8 caracteres.");
}

$("switchAuth")?.addEventListener("click", () => {
  setAuthMode("signup");
});

$("forgotPassword")?.addEventListener("click", async () => {
  const email = $("authEmail")?.value.trim();

  if (!email) {
    setAuthMessage("Informe seu e-mail primeiro.", true);
    $("authEmail")?.focus();
    return;
  }

  const button = $("forgotPassword");
  button.disabled = true;
  setAuthMessage("Enviando solicitação...");

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + window.location.pathname
    });

    if (error) throw error;

    setAuthMessage("Se o endereço estiver cadastrado, você receberá um link para redefinir a senha.");
  } catch (error) {
    setAuthMessage(error.message || "Não foi possível solicitar a redefinição.", true);
  } finally {
    button.disabled = false;
  }
});

$("authForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = $("authEmail")?.value.trim() || "";
  const password = $("authPassword")?.value || "";
  const name = $("authName")?.value.trim() || "";
  const button = $("authSubmit");

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setAuthMessage("Digite um endereço de e-mail válido.", true);
    return;
  }

  if (authMode !== "recovery" && password.length < 8) {
    setAuthMessage("A senha precisa ter pelo menos 8 caracteres.", true);
    return;
  }

  if (authMode === "signup" && !name) {
    setAuthMessage("Informe seu nome.", true);
    return;
  }

  setButtonLoading(button, true, "Processando...");
  setAuthMessage("");

  try {
    if (authMode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name }
        }
      });

      if (error) throw error;

      if (data.session) {
        showApp(data.session.user);
        showToast("Conta criada com sucesso!");
      } else {
        setAuthMessage("Cadastro iniciado. Confira seu e-mail para confirmar a conta.");
      }
    } else if (authMode === "recovery" || recoveryMode) {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;

      recoveryMode = false;
      setAuthMode("login");
      setAuthMessage("Senha atualizada. Agora entre com sua nova senha.");
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      showApp(data.user);
      navigateTo("inicio");
      showToast("Login realizado com sucesso!");
    }
  } catch (error) {
    setAuthMessage(error.message || "Ocorreu um erro. Tente novamente.", true);
  } finally {
    setButtonLoading(button, false);
  }
});

$("logoutBtn")?.addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    showToast("Não foi possível sair da conta.");
    return;
  }

  showAuthScreen();
  setAuthMode("login");
  showToast("Sessão encerrada.");
});

supabase.auth.onAuthStateChange((event, session) => {
  if (event === "PASSWORD_RECOVERY") {
    showAuthScreen();
    setRecoveryMode();
    return;
  }

  if (session?.user) {
    showApp(session.user);
  } else if (event === "SIGNED_OUT" || !session) {
    showAuthScreen();
  }
});

async function initializeAuth() {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;

    if (data.session?.user) {
      showApp(data.session.user);
    } else {
      showAuthScreen();
      setAuthMode("login");
    }
  } catch (error) {
    showAuthScreen();
    setAuthMessage("Não foi possível verificar a sessão. Atualize a página.", true);
    console.error("Erro ao inicializar autenticação:", error);
  }
}

/* =========================================================
   DESIGN STUDIO
========================================================= */

const designInputs = [
  "designBrand",
  "designTitle",
  "designDesc",
  "designPrice",
  "designColor",
  "designFormat"
];

designInputs.forEach((id) => {
  $(id)?.addEventListener("input", drawDesign);
  $(id)?.addEventListener("change", drawDesign);
});

function drawDesign() {
  const canvas = $("designCanvas");
  if (!canvas) return;

  const context = canvas.getContext("2d");
  const format = $("designFormat")?.value || "square";

  const dimensions = {
    square: [1080, 1080],
    portrait: [1080, 1350],
    story: [1080, 1920]
  };

  const [width, height] = dimensions[format] || dimensions.square;

  canvas.width = width;
  canvas.height = height;

  const color = $("designColor")?.value || "#3478f6";
  const brand = $("designBrand")?.value || "ZAVEN STUDIO";
  const title = $("designTitle")?.value || "IDEIAS QUE VIRAM RESULTADOS";
  const description = $("designDesc")?.value || "";
  const highlight = $("designPrice")?.value || "CONHEÇA AGORA";

  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#0a1425");
  gradient.addColorStop(0.55, "#102849");
  gradient.addColorStop(1, "#080b12");

  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  const glow = context.createRadialGradient(
    width * 0.78, height * 0.28, 10,
    width * 0.78, height * 0.28, width * 0.7
  );

  glow.addColorStop(0, `${color}88`);
  glow.addColorStop(1, `${color}00`);

  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);

  context.strokeStyle = `${color}66`;
  context.lineWidth = 3;
  context.strokeRect(45, 45, width - 90, height - 90);

  const scale = width / 540;
  const left = width * 0.105;

  context.fillStyle = "#ffffff";
  context.font = `800 ${30 * scale}px Inter, Arial`;
  context.fillText(brand.toUpperCase().slice(0, 35), left, height * 0.19);

  context.fillStyle = color;
  context.fillRect(left, height * 0.225, 85 * scale, 7 * scale);

  context.fillStyle = "#f2f6ff";
  context.font = `900 ${58 * scale}px Inter, Arial`;

  const words = title.toUpperCase().split(/\s+/);
  const lines = [];
  let line = "";

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (context.measureText(test).width > width * 0.78 && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }

  if (line) lines.push(line);

  let y = height * 0.40;
  const lineHeight = 70 * scale;

  lines.slice(0, 5).forEach((text) => {
    context.fillText(text, left, y);
    y += lineHeight;
  });

  context.fillStyle = "#b7c5da";
  context.font = `400 ${25 * scale}px Inter, Arial`;

  const descriptionLines = wrapCanvasText(
    context,
    description,
    width * 0.78
  );

  descriptionLines.slice(0, 4).forEach((text, index) => {
    context.fillText(text, left, y + 35 * scale + index * 38 * scale);
  });

  const buttonY = height * 0.79;
  const buttonWidth = Math.min(width * 0.72, 540 * scale);

  context.fillStyle = color;
  context.beginPath();
  context.roundRect(left, buttonY, buttonWidth, 78 * scale, 12 * scale);
  context.fill();

  context.fillStyle = "#ffffff";
  context.font = `800 ${24 * scale}px Inter, Arial`;
  context.fillText(highlight.toUpperCase(), left + 25 * scale, buttonY + 49 * scale);

  context.fillStyle = "#8194b2";
  context.font = `500 ${17 * scale}px Inter, Arial`;
  context.fillText("ZAVEN HUB  ·  CRIATIVIDADE DIGITAL", left, height * 0.92);
}

function wrapCanvasText(context, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = "";

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;

    if (context.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }

  if (line) lines.push(line);
  return lines;
}

$("downloadDesign")?.addEventListener("click", () => {
  const canvas = $("designCanvas");
  if (!canvas) return;

  drawDesign();

  canvas.toBlob((blob) => {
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

    showToast("Arte exportada em PNG!");
  }, "image/png");
});

/* =========================================================
   CONTADOR DE TEXTO
========================================================= */

function updateTextCounter() {
  const text = $("counterText")?.value || "";
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  setText("charCount", text.length);
  setText("wordCount", words);
}

$("counterText")?.addEventListener("input", updateTextCounter);

/* =========================================================
   FORMATADOR JSON
========================================================= */

function processJSON(minify = false) {
  const input = $("jsonInput")?.value || "";
  const result = $("jsonResult");

  if (!result) return;

  try {
    const parsed = JSON.parse(input);
    const formatted = minify
      ? JSON.stringify(parsed)
      : JSON.stringify(parsed, null, 2);

    result.textContent = formatted;
    showToast(minify ? "JSON compactado." : "JSON formatado.");
  } catch (error) {
    result.textContent = `JSON inválido: ${error.message}`;
    showToast("Verifique a estrutura do JSON.");
  }
}

$("formatJson")?.addEventListener("click", () => processJSON(false));
$("minifyJson")?.addEventListener("click", () => processJSON(true));

/* =========================================================
   GERADOR DE PALETAS
========================================================= */

function generatePalette() {
  const palette = $("palette");
  if (!palette) return;

  palette.replaceChildren();

  for (let index = 0; index < 5; index++) {
    const color = "#" + Math.floor(Math.random() * 16777215)
      .toString(16)
      .padStart(6, "0");

    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.className = "swatch";
    swatch.style.background = color;
    swatch.title = `Copiar ${color}`;
    swatch.setAttribute("aria-label", `Copiar cor ${color}`);

    const label = document.createElement("span");
    label.textContent = color.toUpperCase();

    swatch.appendChild(label);

    swatch.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(color.toUpperCase());
        showToast(`Cor ${color.toUpperCase()} copiada!`);
      } catch {
        showToast(`Cor: ${color.toUpperCase()}`);
      }
    });

    palette.appendChild(swatch);
  }
}

$("newPalette")?.addEventListener("click", generatePalette);

/* =========================================================
   CALCULADORA
========================================================= */

$("calculate")?.addEventListener("click", () => {
  const a = Number($("calcA")?.value);
  const b = Number($("calcB")?.value);
  const operator = $("calcOp")?.value;

  if ($("calcA")?.value === "" || $("calcB")?.value === "") {
    setText("calcResult", "Preencha os dois números.");
    return;
  }

  let result;

  switch (operator) {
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
    `Resultado: ${Number(result.toFixed(10)).toLocaleString("pt-BR")}`
  );
});

/* =========================================================
   ESTIMADOR BUSINESS
========================================================= */

function calculateEstimate() {
  const hours = safeNumber($("hours")?.value);
  const rate = safeNumber($("hourRate")?.value);
  const extra = safeNumber($("extraCost")?.value);

  if (hours < 0 || rate < 0 || extra < 0) {
    showToast("Os valores não podem ser negativos.");
    return;
  }

  const total = (hours * rate) + extra;
  setText("estimateTotal", formatCurrency(total));
}

$("estimateBtn")?.addEventListener("click", calculateEstimate);

/* =========================================================
   CHECKLIST
========================================================= */

const CHECKLIST_KEY = "zaven_hub_checklist_v1";

function loadChecklist() {
  const checklist = $("checklist");
  if (!checklist) return;

  let saved = [];

  try {
    saved = JSON.parse(localStorage.getItem(CHECKLIST_KEY) || "[]");
  } catch {
    saved = [];
  }

  checklist.querySelectorAll('input[type="checkbox"]').forEach((input, index) => {
    input.checked = Boolean(saved[index]);

    input.addEventListener("change", saveChecklist);
  });
}

function saveChecklist() {
  const values = [...document.querySelectorAll("#checklist input")]
    .map((input) => input.checked);

  localStorage.setItem(CHECKLIST_KEY, JSON.stringify(values));
}

/* =========================================================
   BLOCO DE NOTAS
========================================================= */

const NOTES_KEY = "zaven_hub_notes_v1";
let notesSaveTimer = null;

function loadNotes() {
  const notes = $("notesArea");
  if (!notes) return;

  notes.value = localStorage.getItem(NOTES_KEY) || "";
  setText("saveState", "Pronto");
}

$("notesArea")?.addEventListener("input", () => {
  setText("saveState", "Salvando...");

  clearTimeout(notesSaveTimer);

  notesSaveTimer = setTimeout(() => {
    try {
      localStorage.setItem(NOTES_KEY, $("notesArea").value);
      setText("saveState", "Salvo");
    } catch {
      setText("saveState", "Não foi possível salvar");
      showToast("O armazenamento do navegador está indisponível.");
    }
  }, 350);
});

$("clearNotes")?.addEventListener("click", () => {
  if (!confirm("Deseja realmente apagar todas as anotações?")) return;

  $("notesArea").value = "";
  localStorage.removeItem(NOTES_KEY);
  setText("saveState", "Limpo");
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
   EMAIL MARKETING — MODELOS E PRÉ-VISUALIZAÇÃO
========================================================= */

const campaignTemplates = {
  blank: {
    name: "",
    subject: "",
    body: ""
  },
  welcome: {
    name: "Boas-vindas",
    subject: "Boas-vindas à ZAVEN HUB",
    body: "Olá!\n\nSeja bem-vindo(a) à ZAVEN HUB.\n\nEstamos felizes por ter você conosco.\n\nEquipe ZAVEN HUB"
  },
  update: {
    name: "Atualização de novidades",
    subject: "Confira as novidades da ZAVEN HUB",
    body: "Olá!\n\nTemos novidades para compartilhar com você.\n\nAcompanhe as atualizações da ZAVEN HUB.\n\nEquipe ZAVEN HUB"
  },
  announcement: {
    name: "Comunicado",
    subject: "Comunicado importante",
    body: "Olá!\n\nTemos um comunicado importante para compartilhar.\n\nObrigado por acompanhar a ZAVEN HUB.\n\nEquipe ZAVEN HUB"
  }
};

$("campaignTemplate")?.addEventListener("change", () => {
  const template = campaignTemplates[$("campaignTemplate").value];
  if (!template) return;

  $("campaignName").value = template.name;
  $("campaignSubject").value = template.subject;
  $("campaignBody").value = template.body;

  updateCampaignPreview();
});

function updateCampaignPreview() {
  const name = $("campaignName")?.value.trim();
  const subject = $("campaignSubject")?.value.trim();
  const body = $("campaignBody")?.value.trim();

  setText("previewSubject", subject || "Assunto da campanha");
  setText("previewTitle", name || "Sua mensagem aparecerá aqui");
  setText(
    "previewBody",
    body || "Digite o conteúdo da campanha para visualizar como ele ficará."
  );
}

["campaignName", "campaignSubject", "campaignBody"].forEach((id) => {
  $(id)?.addEventListener("input", updateCampaignPreview);
});

$("previewCampaign")?.addEventListener("click", () => {
  updateCampaignPreview();
  showToast("Pré-visualização atualizada.");
});

/* =========================================================
   EMAIL MARKETING — CONSULTAS SUPABASE
========================================================= */

function requireUser() {
  if (!currentUser) {
    showToast("Entre na sua conta para continuar.");
    return false;
  }

  return true;
}

function setEmailLoading(message = "Carregando...") {
  $("campaignList").innerHTML = `<p class="hint">${escapeHTML(message)}</p>`;
  $("contactList").innerHTML = `<p class="hint">${escapeHTML(message)}</p>`;
}

async function loadEmailData() {
  if (!requireUser()) return;

  setEmailLoading();

  await Promise.all([
    loadCampaigns(),
    loadContacts()
  ]);
}

async function loadCampaigns() {
  if (!currentUser) return;

  const list = $("campaignList");

  try {
    const { data, error } = await supabase
      .from("email_campaigns")
      .select("id,user_id,name,subject,body,status,created_at,updated_at")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const campaigns = data || [];

    setText("emailCampaignCount", campaigns.length);
    setText(
      "emailDraftCount",
      campaigns.filter((campaign) => campaign.status === "draft").length
    );

    renderCampaigns(campaigns);
  } catch (error) {
    console.error("Erro ao carregar campanhas:", error);
    list.innerHTML = '<p class="hint">Não foi possível carregar as campanhas. Verifique as tabelas e as políticas RLS.</p>';
  }
}

function renderCampaigns(campaigns) {
  const list = $("campaignList");
  if (!list) return;

  list.replaceChildren();

  if (!campaigns.length) {
    const empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = "Nenhuma campanha salva ainda.";
    list.appendChild(empty);
    return;
  }

  campaigns.forEach((campaign) => {
    const row = document.createElement("div");
    row.className = "email-list-row";

    const info = document.createElement("div");
    info.className = "email-row-info";

    const title = document.createElement("b");
    title.textContent = campaign.name || "Campanha sem nome";

    const subject = document.createElement("span");
    subject.textContent = campaign.subject || "Sem assunto";

    const status = document.createElement("small");
    status.textContent = String(campaign.status || "draft").toUpperCase();

    info.append(title, subject, status);

    const actions = document.createElement("div");
    actions.className = "email-row-actions";

    const editButton = document.createElement("button");
    editButton.className = "secondary-btn";
    editButton.type = "button";
    editButton.textContent = "Editar";
    editButton.addEventListener("click", () => editCampaign(campaign));

    const deleteButton = document.createElement("button");
    deleteButton.className = "secondary-btn danger-btn";
    deleteButton.type = "button";
    deleteButton.textContent = "Excluir";
    deleteButton.addEventListener("click", () => deleteCampaign(campaign.id));

    actions.append(editButton, deleteButton);
    row.append(info, actions);
    list.appendChild(row);
  });
}

async function saveCampaign() {
  if (!requireUser()) return;

  const name = $("campaignName").value.trim();
  const subject = $("campaignSubject").value.trim();
  const body = $("campaignBody").value.trim();

  if (!name || !subject || !body) {
    showToast("Preencha o nome, o assunto e a mensagem.");
    return;
  }

  const button = $("saveCampaign");
  setButtonLoading(button, true, "Salvando...");

  const campaignData = {
    user_id: currentUser.id,
    name,
    subject,
    body,
    status: "draft",
    updated_at: new Date().toISOString()
  };

  try {
    let result;

    if (editingCampaignId) {
      result = await supabase
        .from("email_campaigns")
        .update(campaignData)
        .eq("id", editingCampaignId)
        .eq("user_id", currentUser.id)
        .select()
        .single();
    } else {
      result = await supabase
        .from("email_campaigns")
        .insert({
          ...campaignData,
          created_at: new Date().toISOString()
        })
        .select()
        .single();
    }

    if (result.error) throw result.error;

    resetCampaignEditor();
    await loadCampaigns();

    showToast("Rascunho salvo com sucesso!");
  } catch (error) {
    console.error("Erro ao salvar campanha:", error);
    showToast(`Erro ao salvar: ${error.message || "verifique o Supabase."}`);
  } finally {
    setButtonLoading(button, false);
  }
}

$("saveCampaign")?.addEventListener("click", saveCampaign);

function editCampaign(campaign) {
  editingCampaignId = campaign.id;

  $("campaignName").value = campaign.name || "";
  $("campaignSubject").value = campaign.subject || "";
  $("campaignBody").value = campaign.body || "";

  $("campaignTemplate").value = "blank";
  $("cancelCampaignEdit")?.classList.remove("hidden");

  setText("saveCampaign", "Atualizar rascunho");

  updateCampaignPreview();
  $("campaignName")?.focus();

  showToast("Campanha carregada para edição.");
}

function resetCampaignEditor() {
  editingCampaignId = null;

  $("campaignName").value = "";
  $("campaignSubject").value = "";
  $("campaignBody").value = "";
  $("campaignTemplate").value = "blank";

  $("cancelCampaignEdit")?.classList.add("hidden");
  setText("saveCampaign", "Salvar rascunho");

  updateCampaignPreview();
}

$("cancelCampaignEdit")?.addEventListener("click", () => {
  resetCampaignEditor();
  showToast("Edição cancelada.");
});

async function deleteCampaign(id) {
  if (!requireUser()) return;
  if (!confirm("Deseja excluir esta campanha?")) return;

  try {
    const { error } = await supabase
      .from("email_campaigns")
      .delete()
      .eq("id", id)
      .eq("user_id", currentUser.id);

    if (error) throw error;

    if (editingCampaignId === id) {
      resetCampaignEditor();
    }

    await loadCampaigns();
    showToast("Campanha excluída.");
  } catch (error) {
    console.error("Erro ao excluir campanha:", error);
    showToast("Não foi possível excluir a campanha.");
  }
}

$("refreshCampaigns")?.addEventListener("click", loadEmailData);

/* =========================================================
   EMAIL MARKETING — CONTATOS
========================================================= */

async function loadContacts() {
  if (!currentUser) return;

  const list = $("contactList");

  try {
    const { data, error } = await supabase
      .from("email_contacts")
      .select("id,user_id,name,email,consent,created_at")
      .eq("user_id", currentUser.id)
      .eq("consent", true)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const contacts = data || [];
    setText("emailContactCount", contacts.length);

    renderContacts(contacts);
  } catch (error) {
    console.error("Erro ao carregar contatos:", error);
    list.innerHTML = '<p class="hint">Não foi possível carregar os contatos. Verifique a tabela e as políticas RLS.</p>';
  }
}

function renderContacts(contacts) {
  const list = $("contactList");
  if (!list) return;

  list.replaceChildren();

  if (!contacts.length) {
    const empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = "Nenhum contato cadastrado.";
    list.appendChild(empty);
    return;
  }

  contacts.forEach((contact) => {
    const row = document.createElement("div");
    row.className = "email-list-row";

    const info = document.createElement("div");
    info.className = "email-row-info";

    const name = document.createElement("b");
    name.textContent = contact.name || "Contato";

    const email = document.createElement("span");
    email.textContent = contact.email;

    const consent = document.createElement("small");
    consent.textContent = "CONSENTIMENTO REGISTRADO";

    info.append(name, email, consent);

    const remove = document.createElement("button");
    remove.className = "secondary-btn danger-btn";
    remove.type = "button";
    remove.textContent = "Remover";
    remove.addEventListener("click", () => deleteContact(contact.id));

    row.append(info, remove);
    list.appendChild(row);
  });
}

$("emailContactForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!requireUser()) return;

  const name = $("contactName").value.trim();
  const email = $("contactEmail").value.trim().toLowerCase();
  const consent = $("contactConsent").checked;
  const submitButton = event.currentTarget.querySelector('button[type="submit"]');

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showToast("Digite um endereço de e-mail válido.");
    return;
  }

  if (!consent) {
    showToast("Confirme que existe autorização para contato.");
    return;
  }

  setButtonLoading(submitButton, true, "Adicionando...");

  try {
    const { error } = await supabase
      .from("email_contacts")
      .insert({
        user_id: currentUser.id,
        name: name || null,
        email,
        consent: true,
        created_at: new Date().toISOString()
      });

    if (error) throw error;

    $("emailContactForm").reset();

    await loadContacts();
    showToast("Contato adicionado com sucesso!");
  } catch (error) {
    console.error("Erro ao adicionar contato:", error);

    if (error.code === "23505") {
      showToast("Este contato já está cadastrado.");
    } else {
      showToast(`Não foi possível adicionar: ${error.message || "verifique o Supabase."}`);
    }
  } finally {
    setButtonLoading(submitButton, false);
  }
});

async function deleteContact(id) {
  if (!requireUser()) return;
  if (!confirm("Deseja remover este contato da sua lista?")) return;

  try {
    const { error } = await supabase
      .from("email_contacts")
      .delete()
      .eq("id", id)
      .eq("user_id", currentUser.id);

    if (error) throw error;

    await loadContacts();
    showToast("Contato removido.");
  } catch (error) {
    console.error("Erro ao remover contato:", error);
    showToast("Não foi possível remover o contato.");
  }
}

/* =========================================================
   INICIALIZAÇÃO
========================================================= */

function initializeInterface() {
  generatePalette();
  drawDesign();
  updateTextCounter();
  updateCampaignPreview();
  calculateEstimate();
  loadNotes();
  loadChecklist();
}

initializeInterface();
initializeAuth();
