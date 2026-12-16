
/* CONFIGURAÇÃO SUPABASE */
const SUPABASE_URL = "https://awbpjojoybaxqtiimlst.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_05tkgNHAVFQApt0lRT3AYw_I84Nsw-d";

const supabaseConfigured =
  SUPABASE_URL.startsWith("https://") &&
  SUPABASE_ANON_KEY.length > 30 &&
  !SUPABASE_URL.includes("COLOQUE_");

const supabase = supabaseConfigured
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

let currentUser = null;
let currentPlan = null;
let authMode = "login";

const $ = id => document.getElementById(id);

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2800);
}

function setAuthMessage(message, isError = false) {
  $("authMessage").textContent = message;
  $("authMessage").style.color = isError ? "#ff8d8d" : "#42c99a";
}

function setTrialMessage(message, isError = false) {
  $("trialMessage").textContent = message;
  $("trialMessage").style.color = isError ? "#ff8d8d" : "#42c99a";
}

/* AUTENTICAÇÃO */
function setAuthMode(mode) {
  authMode = mode;
  $("loginTab").classList.toggle("active", mode === "login");
  $("registerTab").classList.toggle("active", mode === "register");
  $("passwordArea").classList.toggle("hidden", mode === "magic");
  $("authSubmit").textContent = mode === "login" ? "Entrar" : "Criar conta";
  $("authMessage").textContent = "";
}

$("loginTab").addEventListener("click", () => setAuthMode("login"));
$("registerTab").addEventListener("click", () => setAuthMode("register"));
$("magicLink").addEventListener("click", async () => {
  const email = $("email").value.trim();
  if (!supabase) return setAuthMessage("Configure o Supabase primeiro.", true);
  if (!email) return setAuthMessage("Informe seu e-mail.", true);
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: location.origin + location.pathname }
  });
  setAuthMessage(error ? error.message : "Confira seu e-mail para acessar sua conta.", !!error);
});

$("authForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!supabase) return setAuthMessage("Configure a URL e a chave pública do Supabase no script.js.", true);

  const email = $("email").value.trim();
  const password = $("password").value;

  if (authMode === "register") {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: location.origin + location.pathname }
    });
    setAuthMessage(error ? error.message : "Cadastro enviado! Confirme seu e-mail para entrar.", !!error);
  } else {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setAuthMessage(error ? error.message : "Login realizado!");
    if (!error) await loadSession();
  }
});

async function loadSession() {
  if (!supabase) return;
  const { data, error } = await supabase.auth.getSession();
  if (error) console.error(error);
  currentUser = data.session?.user || null;
  await updateApp();
}

async function updateApp() {
  $("authScreen").classList.toggle("hidden", !!currentUser);
  $("app").classList.toggle("hidden", !currentUser);

  if (!currentUser) return;

  $("userEmail").textContent = currentUser.email || "";
  $("trialEmail").value = currentUser.email || "";

  await loadPlan();
}

async function loadPlan() {
  if (!currentUser || !supabase) return;

  const { data, error } = await supabase.rpc("get_my_plan");

  if (error) {
    console.error("Erro ao consultar plano:", error);
    currentPlan = { plan: "FREE", status: "free", trial_ends_at: null };
  } else {
    currentPlan = data;
  }

  const plan = currentPlan?.plan || "FREE";
  $("planBadge").textContent = plan;
  $("sidePlan").textContent = plan;
  $("homePlan").textContent = plan;
  $("subscriptionPlan").textContent = plan;

  if (plan === "PRO") {
    $("subscriptionDescription").textContent = "Seu acesso PRO está ativo.";
    $("sidePlanText").textContent = "Plano PRO ativo";
  } else {
    $("subscriptionDescription").textContent = "Você está utilizando o plano gratuito.";
    $("sidePlanText").textContent = "Plano gratuito";
  }

  const trialText = currentPlan?.trial_ends_at
    ? `Seu teste termina em ${new Date(currentPlan.trial_ends_at).toLocaleString("pt-BR")}.`
    : "";

  $("trialRemaining").textContent = trialText;
}

$("activateTrial").addEventListener("click", async () => {
  if (!supabase) return setTrialMessage("Configure o Supabase primeiro.", true);
  if (!currentUser) return setTrialMessage("Entre na sua conta antes de ativar.", true);

  const email = $("trialEmail").value.trim().toLowerCase();
  if (email !== (currentUser.email || "").toLowerCase()) {
    return setTrialMessage("Informe o mesmo e-mail da sua conta autenticada.", true);
  }

  const { error } = await supabase.rpc("activate_my_trial");
  if (error) {
    setTrialMessage(error.message, true);
    return;
  }

  setTrialMessage("Solicitação processada. Atualizando seu plano...");
  await loadPlan();
  toast("Teste PRO atualizado.");
});

$("logoutButton").addEventListener("click", async () => {
  if (supabase) await supabase.auth.signOut();
  currentUser = null;
  currentPlan = null;
  await updateApp();
});

/* NAVEGAÇÃO */
const pageNames = {
  home: "Visão geral",
  design: "Design Studio",
  tools: "Ferramentas",
  business: "Business",
  security: "Security Lab",
  notes: "Bloco de notas",
  subscription: "Meu plano"
};

function navigate(page) {
  document.querySelectorAll(".page").forEach(el => el.classList.remove("active"));
  document.querySelectorAll(".nav-item[data-page]").forEach(el => el.classList.remove("active"));
  $("page-" + page)?.classList.add("active");
  document.querySelector(`.nav-item[data-page="${page}"]`)?.classList.add("active");
  $("breadcrumb").textContent = pageNames[page] || page;
  $("sidebar").classList.remove("open");
}

document.querySelectorAll(".nav-item[data-page]").forEach(button => {
  button.addEventListener("click", () => navigate(button.dataset.page));
});

document.querySelectorAll("[data-goto]").forEach(button => {
  button.addEventListener("click", () => navigate(button.dataset.goto));
});

$("menuButton").addEventListener("click", () => $("sidebar").classList.toggle("open"));

/* DESIGN STUDIO */
const canvas = $("designCanvas");
const ctx = canvas.getContext("2d");

function renderDesign() {
  const [width, height] = $("designFormat").value.split(",").map(Number);
  canvas.width = width;
  canvas.height = height;

  const color = $("designColor").value;
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#101d35");
  gradient.addColorStop(1, "#070c16");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = color;
  ctx.fillRect(70, 70, 8, height - 140);

  const brand = $("designBrand").value || "ZAVEN";
  const title = $("designTitle").value || "";
  const description = $("designDescription").value || "";
  const highlight = $("designHighlight").value || "";

  const scale = width / 1200;
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold ${20 * scale}px Arial`;
  ctx.fillText(brand.toUpperCase(), 110 * scale, 115 * scale);

  ctx.fillStyle = color;
  ctx.font = `bold ${15 * scale}px Arial`;
  ctx.fillText(highlight.toUpperCase(), 110 * scale, 210 * scale);

  ctx.fillStyle = "#ffffff";
  ctx.font = `bold ${Math.min(52 * scale, height * .1)}px Arial`;
  const words = title.split(" ");
  let line = "";
  let y = 290 * scale;
  const maxWidth = width - 220 * scale;
  for (const word of words) {
    const test = line + word + " ";
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line.trim(), 110 * scale, y);
      line = word + " ";
      y += 65 * scale;
    } else line = test;
  }
  ctx.fillText(line.trim(), 110 * scale, y);

  ctx.fillStyle = "#aab8ce";
  ctx.font = `${19 * scale}px Arial`;
  const descWords = description.split(" ");
  line = "";
  y += 70 * scale;
  for (const word of descWords) {
    const test = line + word + " ";
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line.trim(), 110 * scale, y);
      line = word + " ";
      y += 29 * scale;
    } else line = test;
  }
  ctx.fillText(line.trim(), 110 * scale, y);

  ctx.fillStyle = color;
  ctx.fillRect(width - 170 * scale, height - 85 * scale, 65 * scale, 4 * scale);
}

$("renderDesign").addEventListener("click", renderDesign);
$("designFormat").addEventListener("change", renderDesign);
$("downloadDesign").addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = "zaven-design.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
});

/* CONTADOR */
$("textCounter").addEventListener("input", () => {
  const text = $("textCounter").value;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  $("textStats").textContent = `${text.length} caracteres · ${words} palavras`;
});

/* FORMATADOR JSON */
$("formatJson").addEventListener("click", () => {
  try {
    const parsed = JSON.parse($("jsonInput").value);
    $("jsonOutput").textContent = JSON.stringify(parsed, null, 2);
  } catch {
    $("jsonOutput").textContent = "JSON inválido. Confira a sintaxe.";
  }
});

/* PALETAS */
function generatePalette() {
  const palette = $("palette");
  palette.innerHTML = "";
  for (let i = 0; i < 5; i++) {
    const color = "#" + Math.floor(Math.random() * 16777215).toString(16).padStart(6, "0");
    const item = document.createElement("button");
    item.className = "palette-color";
    item.style.background = color;
    item.title = color;
    item.setAttribute("aria-label", "Copiar " + color);
    item.addEventListener("click", async () => {
      await navigator.clipboard.writeText(color);
      toast("Cor copiada: " + color);
    });
    palette.appendChild(item);
  }
}
$("generatePalette").addEventListener("click", generatePalette);

/* CALCULADORA */
$("calculate").addEventListener("click", () => {
  const a = Number($("calcA").value);
  const b = Number($("calcB").value);
  const op = $("calcOp").value;
  if ($("calcA").value === "" || $("calcB").value === "") return $("calcResult").textContent = "Preencha os dois números.";
  if (op === "/" && b === 0) return $("calcResult").textContent = "Não é possível dividir por zero.";
  const result = op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : a / b;
  $("calcResult").textContent = "Resultado: " + result;
});

/* BUSINESS */
$("estimateProject").addEventListener("click", () => {
  const hours = Math.max(0, Number($("projectHours").value));
  const rate = Math.max(0, Number($("hourRate").value));
  $("projectEstimate").textContent = (hours * rate).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
});

/* BLOCO DE NOTAS */
const notesKey = "zaven_hub_notes_v1";
$("notesArea").value = localStorage.getItem(notesKey) || "";

$("notesArea").addEventListener("input", () => {
  localStorage.setItem(notesKey, $("notesArea").value);
  $("notesStatus").textContent = "Salvo localmente";
});

$("clearNotes").addEventListener("click", () => {
  $("notesArea").value = "";
  localStorage.removeItem(notesKey);
  $("notesStatus").textContent = "Anotações limpas";
});

$("exportNotes").addEventListener("click", () => {
  const blob = new Blob([$("notesArea").value], { type: "text/plain;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "zaven-anotacoes.txt";
  link.click();
  URL.revokeObjectURL(link.href);
});

/* INICIALIZAÇÃO */
async function initialize() {
  renderDesign();
  generatePalette();

  if (!supabase) {
    setAuthMessage("Configure SUPABASE_URL e SUPABASE_ANON_KEY para habilitar login e cadastro.", true);
    return;
  }

  supabase.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;
    setTimeout(() => updateApp(), 0);
  });

  await loadSession();
}

initialize();
