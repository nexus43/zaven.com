
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

/* =========================================================
   ZAVEN HUB — CONFIGURAÇÃO
========================================================= */

const SUPABASE_URL = "https://awbpjojoybaxqtiimlst.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_05tkgNHAVFQApt0lRT3AYw_I84Nsw-d";

const CONTACTS_TABLE = "zaven_email_contacts";
const CAMPAIGNS_TABLE = "zaven_email_campaigns";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const $ = (id) => document.getElementById(id);

let currentUser = null;
let authMode = "login";
let recoveryMode = false;
let editingCampaignId = null;
let toastTimeout = null;

/* =========================================================
   UTILITÁRIOS
========================================================= */

function setText(id, value) {
  const element = $(id);
  if (element) element.textContent = value ?? "";
}

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

function setMessage(message, isError = false) {
  const element = $("authMessage");
  if (!element) return;

  element.textContent = message;
  element.classList.toggle("error", isError);
}

function setLoading(button, loading, originalText) {
  if (!button) return;

  button.disabled = loading;

  if (loading) {
    button.dataset.originalText = button.textContent;
    button.textContent = "Aguarde...";
  } else {
    button.textContent =
      originalText || button.dataset.originalText || "Continuar";
  }
}

function formatCurrency(value) {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/* =========================================================
   NAVEGAÇÃO SPA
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
    page.classList.toggle("active", page.id === `page-${pageName}`);
  });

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

document.querySelectorAll("[data-go]").forEach((button) => {
  button.addEventListener("click", () => {
    navigateTo(button.dataset.go);
  });
});

$("menuBtn")?.addEventListener("click", () => {
  $("sidebar")?.classList.toggle("open");
});

/* =========================================================
   AUTENTICAÇÃO E ESTADO DA CONTA
========================================================= */

function updateAccountStatus(message) {
  const status = $("accountStatus");
  if (!status) return;

  status.replaceChildren();

  const indicator = document.createElement("i");
  const label = document.createElement("span");

  label.textContent = message;

  status.append(indicator, label);
}

function showAuthScreen() {
  currentUser = null;
  document.body.classList.remove("authenticated");

  setText("accountEmail", "");
  updateAccountStatus("Desconectado");
}

function showApp(user) {
  currentUser = user;

  document.body.classList.add("authenticated");

  setText("accountEmail", user.email || "");
  updateAccountStatus("Conta conectada");

  loadEmailData();
}

function setAuthMode(mode) {
  authMode = mode;

  const title = $("authTitle");
  const description = $("authDescription");
  const submit = $("authSubmit");
  const nameField = $("nameField");
  const password = $("authPassword");
  const forgot = $("forgotPassword");
  const switchText = $("authSwitchText");

  recoveryMode = mode === "recovery";

  nameField?.classList.toggle("hidden", mode !== "signup");

  if (password) {
    password.required = mode !== "recovery";
    password.autocomplete =
      mode === "recovery" ? "new-password" : "current-password";
    password.placeholder =
      mode === "recovery"
        ? "Digite sua nova senha"
        : "Mínimo de 8 caracteres";
  }

  if (mode === "login") {
    title.textContent = "Entre na sua conta";
    description.textContent = "Acesse seu espaço de trabalho ZAVEN.";
    submit.textContent = "Entrar";
    forgot?.classList.remove("hidden");
    switchText.innerHTML =
      'Ainda não tem conta? <button id="switchAuth" type="button">Criar conta</button>';
  }

  if (mode === "signup") {
    title.textContent = "Criar conta";
    description.textContent = "Crie seu acesso ao ZAVEN HUB.";
    submit.textContent = "Criar conta";
    forgot?.classList.add("hidden");
    switchText.innerHTML =
      'Já tem uma conta? <button id="switchAuth" type="button">Entrar</button>';
  }

  if (mode === "recovery") {
    title.textContent = "Redefinir senha";
    description.textContent =
      "Informe seu e-mail para receber o link de recuperação.";
    submit.textContent = "Enviar link";
    forgot?.classList.add("hidden");
    switchText.innerHTML =
      'Lembrou sua senha? <button id="switchAuth" type="button">Voltar ao login</button>';
  }

  if (mode === "new-password") {
    title.textContent = "Nova senha";
    description.textContent = "Defina uma nova senha para sua conta.";
    submit.textContent = "Salvar nova senha";
    forgot?.classList.add("hidden");
    switchText.innerHTML = "";
    if (password) password.required = true;
  }

  switchText?.classList.remove("hidden");
  setMessage("");
}

$("authSwitchText")?.addEventListener("click", (event) => {
  if (event.target.id !== "switchAuth") return;

  setAuthMode(authMode === "login" ? "signup" : "login");
});

$("forgotPassword")?.addEventListener("click", () => {
  setAuthMode("recovery");
});

$("authForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = $("authEmail")?.value.trim() || "";
  const password = $("authPassword")?.value || "";
  const name = $("authName")?.value.trim() || "";
  const button = $("authSubmit");

  if (!isValidEmail(email)) {
    setMessage("Informe um endereço de e-mail válido.", true);
    return;
  }

  if (authMode !== "recovery" && password.length < 8) {
    setMessage("A senha precisa ter pelo menos 8 caracteres.", true);
    return;
  }

  setLoading(button, true);

  try {
    if (authMode === "signup") {
      if (!name) {
        setMessage("Informe seu nome.", true);
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name
          },
          emailRedirectTo: window.location.origin + window.location.pathname
        }
      });

      if (error) throw error;

      if (data.session) {
        showApp(data.user);
        showToast("Conta criada com sucesso.");
      } else {
        setMessage(
          "Cadastro iniciado! Confira seu e-mail para confirmar a conta."
        );
      }

      return;
    }

    if (authMode === "recovery") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + window.location.pathname
      });

      if (error) throw error;

      setMessage("Se o endereço estiver cadastrado, você receberá um link de recuperação.");
      return;
    }

    if (authMode === "new-password") {
      const { error } = await supabase.auth.updateUser({
        password
      });

      if (error) throw error;

      recoveryMode = false;
      setAuthMode("login");
      setMessage("Senha atualizada. Entre com sua nova senha.");
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    showApp(data.user);
    showToast("Login realizado.");
  } catch (error) {
    setMessage(error.message || "Não foi possível concluir a operação.", true);
  } finally {
    setLoading(button, false);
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
  showToast("Você saiu da conta.");
});

/* O listener é registrado antes da leitura da sessão. */
supabase.auth.onAuthStateChange((event, session) => {
  if (event === "PASSWORD_RECOVERY") {
    showAuthScreen();
    setAuthMode("new-password");
    setMessage("Digite sua nova senha.");
    return;
  }

  if (session?.user) {
    showApp(session.user);
  } else {
    showAuthScreen();
  }
});

async function initializeAuth() {
  updateAccountStatus("Conectando");

  const { data, error } = await supabase.auth.getSession();

  if (error) {
    showAuthScreen();
    setAuthMode("login");
    setMessage("Não foi possível verificar sua sessão.", true);
    return;
  }

  if (data.session?.user) {
    showApp(data.session.user);
  } else {
    showAuthScreen();
    setAuthMode("login");
  }
}

/* =========================================================
   DESIGN STUDIO
========================================================= */

function wrapCanvasText(context, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = String(text).split(/\s+/);
  let line = "";
  let lines = 0;

  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;

    if (context.measureText(testLine).width > maxWidth && line) {
      context.fillText(line, x, y);
      y += lineHeight;
      lines++;

      if (lines >= maxLines) return y;

      line = word;
    } else {
      line = testLine;
    }
  }

  if (line && lines < maxLines) {
    context.fillText(line, x, y);
    y += lineHeight;
  }

  return y;
}

function drawDesign() {
  const canvas = $("designCanvas");
  if (!canvas) return;

  const formats = {
    square: [1080, 1080],
    portrait: [1080, 1350],
    story: [1080, 1920]
  };

  const format = $("designFormat")?.value || "square";
  const [width, height] = formats[format];

  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  const color = $("designColor")?.value || "#3478f6";

  const brand = $("designBrand")?.value || "ZAVEN STUDIO";
  const title = $("designTitle")?.value || "IDEIAS QUE VIRAM RESULTADOS";
  const description = $("designDesc")?.value || "";
  const highlight = $("designPrice")?.value || "CONHEÇA AGORA";

  context.fillStyle = "#0a1220";
  context.fillRect(0, 0, width, height);

  const gradient = context.createRadialGradient(
    width * 0.75, height * 0.25, 10,
    width * 0.75, height * 0.25, width * 0.8
  );

  gradient.addColorStop(0, color);
  gradient.addColorStop(1, "#0a1220");

  context.globalAlpha = 0.34;
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  context.globalAlpha = 1;

  context.strokeStyle = color;
  context.globalAlpha = 0.35;
  context.lineWidth = 3;

  context.beginPath();
  context.arc(width * 0.82, height * 0.22, width * 0.19, 0, Math.PI * 2);
  context.stroke();

  context.beginPath();
  context.arc(width * 0.82, height * 0.22, width * 0.27, 0, Math.PI * 2);
  context.stroke();

  context.globalAlpha = 1;

  const margin = width * 0.09;

  context.fillStyle = "#ffffff";
  context.font = "700 34px Arial";
  context.fillText(brand.toUpperCase(), margin, height * 0.15);

  context.fillStyle = color;
  context.fillRect(margin, height * 0.19, 95, 8);

  context.fillStyle = "#ffffff";
  context.font = `900 ${Math.round(width * 0.075)}px Arial`;

  let titleY = height * 0.40;

  titleY = wrapCanvasText(
    context,
    title.toUpperCase(),
    margin,
    titleY,
    width - margin * 2,
    width * 0.09,
    4
  );

  context.fillStyle = "#b7c5da";
  context.font = `${Math.round(width * 0.026)}px Arial`;

  wrapCanvasText(
    context,
    description,
    margin,
    titleY + 35,
    width - margin * 2,
    width * 0.04,
    4
  );

  const buttonY = height * 0.78;

  context.fillStyle = color;
  context.fillRect(margin, buttonY, width * 0.58, height * 0.075);

  context.fillStyle = "#ffffff";
  context.font = `700 ${Math.round(width * 0.026)}px Arial`;
  context.fillText(highlight.toUpperCase(), margin + 25, buttonY + height * 0.048);

  context.fillStyle = "#8192aa";
  context.font = "500 22px Arial";
  context.fillText("ZAVEN HUB", margin, height * 0.93);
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
  const canvas = $("designCanvas");
  if (!canvas) return;

  drawDesign();

  const link = document.createElement("a");
  link.download = "zaven-design.png";
  link.href = canvas.toDataURL("image/png");
  link.click();

  showToast("Arte exportada em PNG.");
});

/* =========================================================
   FERRAMENTAS — CONTADOR DE TEXTO
========================================================= */

function updateTextCounter() {
  const text = $("counterText")?.value || "";

  setText("charCount", text.length);

  const words = text.trim()
    ? text.trim().split(/\s+/).length
    : 0;

  setText("wordCount", words);
}

$("counterText")?.addEventListener("input", updateTextCounter);

/* =========================================================
   FERRAMENTAS — JSON
========================================================= */

function processJSON(minify = false) {
  const input = $("jsonInput")?.value || "";
  const result = $("jsonResult");

  if (!result) return;

  try {
    const parsed = JSON.parse(input);

    result.textContent = minify
      ? JSON.stringify(parsed)
      : JSON.stringify(parsed, null, 2);

    result.style.color = "#91b9ff";
  } catch {
    result.textContent = "JSON inválido. Verifique a estrutura.";
    result.style.color = "#ff9b9b";
  }
}

$("formatJson")?.addEventListener("click", () => processJSON(false));
$("minifyJson")?.addEventListener("click", () => processJSON(true));

/* =========================================================
   FERRAMENTAS — PALETA DE CORES
========================================================= */

function randomColor() {
  return "#" + Math.floor(Math.random() * 16777215)
    .toString(16)
    .padStart(6, "0");
}

function generatePalette() {
  const palette = $("palette");
  if (!palette) return;

  palette.replaceChildren();

  for (let index = 0; index < 5; index++) {
    const color = randomColor();

    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.className = "swatch";
    swatch.style.background = color;
    swatch.title = `Copiar ${color}`;
    swatch.setAttribute("aria-label", `Copiar cor ${color}`);

    const label = document.createElement("span");
    label.textContent = color.toUpperCase();

    swatch.append(label);

    swatch.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(color);
        showToast(`Cor ${color} copiada.`);
      } catch {
        showToast("Não foi possível copiar a cor.");
      }
    });

    palette.append(swatch);
  }
}

$("newPalette")?.addEventListener("click", generatePalette);

/* =========================================================
   FERRAMENTAS — CALCULADORA
========================================================= */

$("calculate")?.addEventListener("click", () => {
  const a = Number($("calcA")?.value);
  const b = Number($("calcB")?.value);
  const operator = $("calcOp")?.value;

  if ($("calcA")?.value.trim() === "" || $("calcB")?.value.trim() === "") {
    setText("calcResult", "Informe os dois números.");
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
    `Resultado: ${Number(result.toFixed(8))}`
  );
});

/* =========================================================
   BUSINESS — ESTIMADOR DE PROJETO
========================================================= */

function calculateEstimate() {
  const hours = Number($("hours")?.value);
  const rate = Number($("hourRate")?.value);
  const extra = Number($("extraCost")?.value);

  if (
    !Number.isFinite(hours) ||
    !Number.isFinite(rate) ||
    !Number.isFinite(extra) ||
    hours < 0 ||
    rate < 0 ||
    extra < 0
  ) {
    setText("estimateTotal", "Valores inválidos");
    return;
  }

  setText("estimateTotal", formatCurrency(hours * rate + extra));
}

$("estimateBtn")?.addEventListener("click", calculateEstimate);

/* =========================================================
   BUSINESS — CHECKLIST
========================================================= */

const CHECKLIST_KEY = "zaven_hub_checklist_v1";

function loadChecklist() {
  const checklist = $("checklist");
  if (!checklist) return;

  try {
    const saved = JSON.parse(localStorage.getItem(CHECKLIST_KEY) || "[]");

    checklist.querySelectorAll('input[type="checkbox"]').forEach((input, index) => {
      input.checked = Boolean(saved[index]);

      input.addEventListener("change", saveChecklist);
    });
  } catch {
    localStorage.removeItem(CHECKLIST_KEY);
  }
}

function saveChecklist() {
  const checklist = $("checklist");
  if (!checklist) return;

  const values = [...checklist.querySelectorAll('input[type="checkbox"]')]
    .map((input) => input.checked);

  localStorage.setItem(CHECKLIST_KEY, JSON.stringify(values));
}

/* =========================================================
   BLOCO DE NOTAS
========================================================= */

const NOTES_KEY = "zaven_hub_notes_v1";

function loadNotes() {
  const notes = $("notesArea");
  if (!notes) return;

  notes.value = localStorage.getItem(NOTES_KEY) || "";
  setText("saveState", "Pronto");
}

let notesSaveTimeout;

$("notesArea")?.addEventListener("input", () => {
  setText("saveState", "Salvando...");

  clearTimeout(notesSaveTimeout);

  notesSaveTimeout = setTimeout(() => {
    localStorage.setItem(NOTES_KEY, $("notesArea").value);
    setText("saveState", "Salvo");
  }, 350);
});

$("clearNotes")?.addEventListener("click", () => {
  if (!confirm("Deseja realmente apagar suas anotações?")) return;

  $("notesArea").value = "";
  localStorage.removeItem(NOTES_KEY);
  setText("saveState", "Apagado");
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
   EMAIL MARKETING — PRÉ-VISUALIZAÇÃO
========================================================= */

const templates = {
  blank: {
    subject: "",
    body: ""
  },
  welcome: {
    subject: "Boas-vindas à ZAVEN HUB",
    body: "Olá!\n\nSeja bem-vindo(a) à ZAVEN HUB.\n\nEstamos felizes por ter você conosco.\n\nAté breve,\nEquipe ZAVEN HUB"
  },
  update: {
    subject: "Tem novidades chegando!",
    body: "Olá!\n\nTemos novidades para compartilhar com você.\n\nAcompanhe nossas atualizações para conhecer os próximos recursos.\n\nEquipe ZAVEN HUB"
  },
  announcement: {
    subject: "Comunicado importante",
    body: "Olá!\n\nTemos um comunicado importante para compartilhar.\n\nAgradecemos sua atenção.\n\nEquipe ZAVEN HUB"
  }
};

function updateCampaignPreview() {
  const subject = $("campaignSubject")?.value.trim() || "";
  const name = $("campaignName")?.value.trim() || "";
  const body = $("campaignBody")?.value || "";

  setText("previewSubject", subject || "Assunto da campanha");
  setText("previewTitle", name || "Sua mensagem aparecerá aqui");
  setText(
    "previewBody",
    body || "Digite o conteúdo da campanha para visualizar como ele ficará."
  );
}

$("previewCampaign")?.addEventListener("click", updateCampaignPreview);

["campaignName", "campaignSubject", "campaignBody"].forEach((id) => {
  $(id)?.addEventListener("input", updateCampaignPreview);
});

$("campaignTemplate")?.addEventListener("change", () => {
  const template = templates[$("campaignTemplate").value];
  if (!template) return;

  $("campaignSubject").value = template.subject;
  $("campaignBody").value = template.body;

  updateCampaignPreview();
});

/* =========================================================
   EMAIL MARKETING — AUTORIZAÇÃO E SESSÃO
========================================================= */

function requireUser() {
  if (!currentUser) {
    showToast("Entre na sua conta para continuar.");
    return false;
  }

  return true;
}

/* =========================================================
   EMAIL MARKETING — CAMPANHAS
========================================================= */

async function loadCampaigns() {
  if (!requireUser()) return;

  const list = $("campaignList");
  if (!list) return;

  list.textContent = "Carregando campanhas...";

  const { data, error } = await supabase
    .from(CAMPAIGNS_TABLE)
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Não foi possível carregar as campanhas.";
    console.error(error);
    return;
  }

  list.replaceChildren();

  if (!data?.length) {
    list.textContent = "Nenhuma campanha salva ainda.";
    setText("emailCampaignCount", "0");
    setText("emailDraftCount", "0");
    return;
  }

  setText("emailCampaignCount", data.length);
  setText(
    "emailDraftCount",
    data.filter((campaign) => campaign.status === "draft").length
  );

  data.forEach((campaign) => {
    const row = document.createElement("div");
    row.className = "email-list-row";

    const info = document.createElement("div");
    info.className = "email-row-info";

    const title = document.createElement("b");
    title.textContent = campaign.name;

    const subject = document.createElement("span");
    subject.textContent = campaign.subject;

    const status = document.createElement("small");
    status.textContent = campaign.status === "draft" ? "RASCUNHO" : campaign.status.toUpperCase();

    info.append(title, subject, status);

    const actions = document.createElement("div");
    actions.className = "email-row-actions";

    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "secondary-btn";
    edit.textContent = "Editar";

    edit.addEventListener("click", () => {
      editingCampaignId = campaign.id;

      $("campaignName").value = campaign.name;
      $("campaignSubject").value = campaign.subject;
      $("campaignBody").value = campaign.body;

      $("saveCampaign").textContent = "Atualizar campanha";

      updateCampaignPreview();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "secondary-btn danger-btn";
    remove.textContent = "Excluir";

    remove.addEventListener("click", async () => {
      if (!confirm("Excluir esta campanha?")) return;

      const { error } = await supabase
        .from(CAMPAIGNS_TABLE)
        .delete()
        .eq("id", campaign.id);

      if (error) {
        showToast("Não foi possível excluir a campanha.");
        console.error(error);
        return;
      }

      showToast("Campanha excluída.");
      await loadCampaigns();
    });

    actions.append(edit, remove);
    row.append(info, actions);
    list.append(row);
  });
}

$("saveCampaign")?.addEventListener("click", async () => {
  if (!requireUser()) return;

  const name = $("campaignName")?.value.trim() || "";
  const subject = $("campaignSubject")?.value.trim() || "";
  const body = $("campaignBody")?.value.trim() || "";
  const button = $("saveCampaign");

  if (!name || !subject || !body) {
    showToast("Preencha o nome, o assunto e a mensagem.");
    return;
  }

  setLoading(button, true);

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
        .from(CAMPAIGNS_TABLE)
        .update(campaignData)
        .eq("id", editingCampaignId);
    } else {
      result = await supabase
        .from(CAMPAIGNS_TABLE)
        .insert(campaignData);
    }

    if (result.error) throw result.error;

    editingCampaignId = null;

    $("campaignName").value = "";
    $("campaignSubject").value = "";
    $("campaignBody").value = "";
    $("saveCampaign").textContent = "Salvar rascunho";

    updateCampaignPreview();

    showToast("Campanha salva.");
    await loadCampaigns();
  } catch (error) {
    console.error(error);
    showToast("Erro ao salvar campanha.");
  } finally {
    setLoading(button, false, "Salvar rascunho");
    if (editingCampaignId === null) {
      button.textContent = "Salvar rascunho";
    }
  }
});

$("refreshCampaigns")?.addEventListener("click", loadCampaigns);

/* =========================================================
   EMAIL MARKETING — CONTATOS
========================================================= */

async function loadContacts() {
  if (!requireUser()) return;

  const list = $("contactList");
  if (!list) return;

  list.textContent = "Carregando contatos...";

  const { data, error } = await supabase
    .from(CONTACTS_TABLE)
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Não foi possível carregar os contatos.";
    console.error(error);
    return;
  }

  list.replaceChildren();

  setText("emailContactCount", data?.length || 0);

  if (!data?.length) {
    list.textContent = "Nenhum contato cadastrado.";
    return;
  }

  data.forEach((contact) => {
    const row = document.createElement("div");
    row.className = "email-list-row";

    const info = document.createElement("div");
    info.className = "email-row-info";

    const name = document.createElement("b");
    name.textContent = contact.name || "Contato";

    const email = document.createElement("span");
    email.textContent = contact.email;

    const consent = document.createElement("small");
    consent.textContent = contact.consent ? "CONSENTIMENTO REGISTRADO" : "SEM CONSENTIMENTO";

    info.append(name, email, consent);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "secondary-btn danger-btn";
    remove.textContent = "Remover";

    remove.addEventListener("click", async () => {
      if (!confirm("Remover este contato?")) return;

      const { error } = await supabase
        .from(CONTACTS_TABLE)
        .delete()
        .eq("id", contact.id);

      if (error) {
        showToast("Não foi possível remover o contato.");
        console.error(error);
        return;
      }

      showToast("Contato removido.");
      await loadContacts();
    });

    row.append(info, remove);
    list.append(row);
  });
}

$("emailContactForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!requireUser()) return;

  const name = $("contactName")?.value.trim() || "";
  const email = $("contactEmail")?.value.trim().toLowerCase() || "";
  const consent = $("contactConsent")?.checked || false;
  const button = event.submitter;

  if (!isValidEmail(email)) {
    showToast("Informe um e-mail válido.");
    return;
  }

  if (!consent) {
    showToast("É necessário confirmar o consentimento.");
    return;
  }

  setLoading(button, true);

  try {
    const { error } = await supabase
      .from(CONTACTS_TABLE)
      .insert({
        user_id: currentUser.id,
        name,
        email,
        consent: true
      });

    if (error) throw error;

    $("emailContactForm").reset();

    showToast("Contato adicionado.");
    await loadContacts();
  } catch (error) {
    console.error(error);

    if (error.code === "23505") {
      showToast("Este e-mail já está cadastrado.");
    } else {
      showToast("Não foi possível adicionar o contato.");
    }
  } finally {
    setLoading(button, false, "Adicionar contato");
  }
});

/* =========================================================
   EMAIL MARKETING — CARREGAMENTO GERAL
========================================================= */

async function loadEmailData() {
  if (!currentUser) return;

  await Promise.all([
    loadCampaigns(),
    loadContacts()
  ]);
}

/* =========================================================
   INICIALIZAÇÃO
========================================================= */

function initializeModules() {
  drawDesign();
  updateTextCounter();
  generatePalette();
  calculateEstimate();
  loadNotes();
  loadChecklist();
  updateCampaignPreview();
}

initializeModules();
initializeAuth();
