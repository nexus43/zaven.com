import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

/* CONFIGURAÇÃO SUPABASE */
const SUPABASE_URL = "https://awbpjojoybaxqtiimlst.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_05tkgNHAVFQApt0lRT3AYw_I84Nsw-d";

const TERMS_VERSION = "1.0";
const PRIVACY_VERSION = "1.0";

const $ = (id) => document.getElementById(id);

const toast = (message) => {
  const el = $("toast");
  if (!el) return;

  el.textContent = message;
  el.classList.add("show");

  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 2600);
};

const configReady =
  SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("COLE_AQUI") &&
  SUPABASE_ANON_KEY.length > 20 &&
  !SUPABASE_ANON_KEY.includes("COLE_AQUI");

const supabase = configReady
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

let authMode = "login";
let currentUser = null;
let authListenerRegistered = false;

/* MENSAGENS DE AUTENTICAÇÃO */
function setAuthMessage(message, isError = false) {
  const el = $("authMessage");
  if (!el) return;

  el.textContent = message;
  el.classList.toggle("error", isError);
}

/* ALTERNAR LOGIN E CADASTRO */
function setAuthMode(mode) {
  authMode = mode;

  const signup = mode === "signup";

  $("authTitle").textContent = signup
    ? "Crie sua conta"
    : "Entre na sua conta";

  $("authDescription").textContent = signup
    ? "Cadastre seu e-mail para começar a usar o ZAVEN HUB."
    : "Acesse seu espaço de trabalho ZAVEN.";

  $("nameField").classList.toggle("hidden", !signup);
  $("termsAcceptField").classList.toggle("hidden", !signup);

  $("authPassword").autocomplete = signup
    ? "new-password"
    : "current-password";

  $("authSubmit").textContent = signup
    ? "Criar conta"
    : "Entrar";

  $("forgotPassword").classList.toggle("hidden", signup);

  const switchText = $("authSwitchText");

  switchText.firstChild.textContent = signup
    ? "Já tem uma conta? "
    : "Ainda não tem conta? ";

  $("switchAuth").textContent = signup
    ? "Entrar"
    : "Criar conta";

  $("acceptTerms").checked = false;

  setAuthMessage("");
}

/* ESTADO DE LOGIN */
function showAuthenticated(user) {
  if (!user) return;

  currentUser = user;

  document.body.classList.add("authenticated");

  $("accountEmail").textContent = user.email || "Conta ZAVEN";
  $("accountStatus").innerHTML = "<i></i> Conta conectada";

  showPage("inicio");
}

function showUnauthenticated() {
  currentUser = null;

  document.body.classList.remove("authenticated");

  $("accountEmail").textContent = "";
  $("accountStatus").innerHTML = "<i></i> Desconectado";

  setAuthMode("login");
}

/* TROCAR LOGIN/CADASTRO */
$("switchAuth").addEventListener("click", () => {
  setAuthMode(authMode === "login" ? "signup" : "login");
});

/* CADASTRO E LOGIN */
$("authForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!supabase) {
    setAuthMessage(
      "Não foi possível conectar ao Supabase. Confira a URL e a chave pública no script.js.",
      true
    );
    return;
  }

  const email = $("authEmail").value.trim().toLowerCase();
  const password = $("authPassword").value;
  const name = $("authName").value.trim();

  if (!email || !password) {
    setAuthMessage("Preencha o e-mail e a senha.", true);
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setAuthMessage("Informe um endereço de e-mail válido.", true);
    return;
  }

  if (password.length < 8) {
    setAuthMessage("A senha precisa ter pelo menos 8 caracteres.", true);
    return;
  }

  if (authMode === "signup" && !name) {
    setAuthMessage("Informe seu nome para criar a conta.", true);
    return;
  }

  /* O aceite é obrigatório somente no cadastro */
  if (authMode === "signup" && !$("acceptTerms").checked) {
    setAuthMessage(
      "Você precisa aceitar os Termos de Uso e a Política de Privacidade para criar sua conta.",
      true
    );
    return;
  }

  const button = $("authSubmit");

  button.disabled = true;
  button.textContent = "Aguarde...";

  try {
    if (authMode === "signup") {
      const acceptedAt = new Date().toISOString();

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,

            /* Registro informativo do aceite no cadastro.
               Para auditoria confiável, registre também no banco
               por uma operação protegida no servidor. */
            terms_accepted: true,
            terms_version: TERMS_VERSION,
            privacy_version: PRIVACY_VERSION,
            terms_accepted_at: acceptedAt
          },

          emailRedirectTo: `${location.origin}${location.pathname}`
        }
      });

      if (error) throw error;

      if (data.session && data.user) {
        showAuthenticated(data.user);
        toast("Conta criada. Bem-vindo ao ZAVEN HUB!");
      } else {
        setAuthMessage(
          "Cadastro criado! Confirme seu e-mail pelo link enviado. Depois, volte ao ZAVEN HUB e entre com sua conta."
        );
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      showAuthenticated(data.user);
      toast("Login realizado com sucesso.");
    }
  } catch (error) {
    const message = String(error?.message || "");

    const messages = {
      "Invalid login credentials": "E-mail ou senha incorretos.",
      "Email not confirmed": "Confirme seu e-mail pelo link enviado antes de entrar.",
      "User already registered": "Este e-mail já possui cadastro. Tente entrar."
    };

    setAuthMessage(
      messages[message] || message || "Não foi possível concluir. Tente novamente.",
      true
    );
  } finally {
    button.disabled = false;
    button.textContent = authMode === "signup"
      ? "Criar conta"
      : "Entrar";
  }
});

/* RECUPERAÇÃO DE SENHA */
$("forgotPassword").addEventListener("click", async () => {
  if (!supabase) {
    setAuthMessage("Não foi possível conectar ao Supabase.", true);
    return;
  }

  const email = $("authEmail").value.trim().toLowerCase();

  if (!email) {
    setAuthMessage(
      "Informe seu e-mail para receber o link de redefinição.",
      true
    );
    return;
  }

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}${location.pathname}`
    });

    if (error) throw error;

    setAuthMessage(
      "Se o endereço estiver cadastrado, você receberá um e-mail com as instruções de redefinição."
    );
  } catch (error) {
    setAuthMessage(
      error.message || "Não foi possível enviar o e-mail.",
      true
    );
  }
});

/* SAIR DA CONTA */
$("logoutBtn").addEventListener("click", async () => {
  if (!supabase) return;

  const { error } = await supabase.auth.signOut();

  if (error) {
    toast("Não foi possível sair: " + error.message);
    return;
  }

  showUnauthenticated();
  toast("Você saiu da sua conta.");
});

/* INICIALIZAÇÃO DA AUTENTICAÇÃO */
async function initializeAuth() {
  if (!supabase) {
    showUnauthenticated();

    setAuthMessage(
      "Não foi possível conectar ao Supabase. Confira as configurações do projeto.",
      true
    );

    return;
  }

  if (!authListenerRegistered) {
    authListenerRegistered = true;

    supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        showAuthenticated(session.user);

        if (event === "SIGNED_IN") {
          toast("Acesso liberado. Bem-vindo ao ZAVEN HUB!");
        }
      } else if (event === "SIGNED_OUT") {
        showUnauthenticated();
      }
    });
  }

  try {
    const { data, error } = await supabase.auth.getSession();

    if (error) throw error;

    if (data.session?.user) {
      showAuthenticated(data.session.user);
    } else {
      showUnauthenticated();
    }
  } catch (error) {
    showUnauthenticated();

    setAuthMessage(
      "Erro ao verificar sua sessão: " +
      (error.message || "tente novamente."),
      true
    );
  }
}

/* DOCUMENTOS LEGAIS */
function openLegal(type) {
  const overlay = $("legalOverlay");
  const terms = $("legalTerms");
  const privacy = $("legalPrivacy");
  const title = $("legalTitle");

  overlay.classList.remove("hidden");

  const showTerms = type === "terms";

  terms.classList.toggle("hidden", !showTerms);
  privacy.classList.toggle("hidden", showTerms);

  title.textContent = showTerms
    ? "Termos de Uso"
    : "Política de Privacidade";

  document.querySelectorAll("[data-legal-tab]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.legalTab === type
    );
  });

  $("closeLegal").focus();
}

function closeLegal() {
  $("legalOverlay").classList.add("hidden");
}

document.querySelectorAll("[data-legal-open]").forEach(button => {
  button.addEventListener("click", () => {
    openLegal(button.dataset.legalOpen);
  });
});

document.querySelectorAll("[data-legal-tab]").forEach(button => {
  button.addEventListener("click", () => {
    openLegal(button.dataset.legalTab);
  });
});

$("closeLegal").addEventListener("click", closeLegal);
$("legalDone").addEventListener("click", closeLegal);

$("legalOverlay").addEventListener("click", event => {
  if (event.target === $("legalOverlay")) {
    closeLegal();
  }
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !$("legalOverlay").classList.contains("hidden")) {
    closeLegal();
  }
});

/* NAVEGAÇÃO */
const pageNames = {
  inicio: "Visão geral",
  design: "Design Studio",
  tools: "Ferramentas",
  business: "Business",
  security: "Security Lab",
  notes: "Bloco de notas"
};

function showPage(name) {
  if (!pageNames[name]) return;

  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle("active", page.id === `page-${name}`);
  });

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle("active", button.dataset.page === name);
  });

  $("pageCrumb").textContent = pageNames[name];
  $("sidebar").classList.remove("open");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

  if (name === "design") {
    drawDesign();
  }
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", event => {
    event.preventDefault();
    showPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.go);
  });
});

$("menuBtn").addEventListener("click", () => {
  $("sidebar").classList.toggle("open");
});

document.addEventListener("click", event => {
  if (
    window.innerWidth <= 760 &&
    $("sidebar").classList.contains("open") &&
    !$("sidebar").contains(event.target) &&
    !$("menuBtn").contains(event.target)
  ) {
    $("sidebar").classList.remove("open");
  }
});

/* DESIGN STUDIO */
const canvas = $("designCanvas");
const ctx = canvas.getContext("2d");

function drawDesign() {
  const format = $("designFormat").value;

  const dimensions =
    format === "portrait" ? [432, 540] :
    format === "story" ? [304, 540] :
    [540, 540];

  canvas.width = dimensions[0];
  canvas.height = dimensions[1];

  const w = canvas.width;
  const h = canvas.height;
  const accent = $("designColor").value;

  const gradient = ctx.createLinearGradient(0, 0, w, h);
  gradient.addColorStop(0, "#101b2d");
  gradient.addColorStop(1, "#080d17");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = accent;
  ctx.globalAlpha = .18;
  ctx.beginPath();
  ctx.arc(w * .85, h * .18, Math.min(w, h) * .43, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = accent;
  ctx.globalAlpha = .65;
  ctx.lineWidth = 1;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.globalAlpha = 1;

  const pad = w * .09;
  const maxWidth = w - pad * 2;

  ctx.fillStyle = "#a9c8ff";
  ctx.font = `bold ${Math.max(10, w * .025)}px Arial`;
  ctx.fillText(
    ($("designBrand").value || "ZAVEN").toUpperCase().slice(0, 35),
    pad,
    h * .14
  );

  ctx.fillStyle = "#fff";
  ctx.font = `900 ${Math.max(25, w * .09)}px Arial`;

  const words = ($("designTitle").value || "SUA IDEIA AQUI")
    .toUpperCase()
    .split(/\s+/);

  let lines = [];
  let line = "";

  words.forEach(word => {
    const test = line ? `${line} ${word}` : word;

    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  });

  if (line) lines.push(line);

  const lineHeight = Math.max(31, w * .105);
  const titleStart = h * .39 - ((lines.length - 1) * lineHeight) / 2;

  lines.slice(0, 5).forEach((text, index) => {
    ctx.fillText(text, pad, titleStart + index * lineHeight, maxWidth);
  });

  ctx.fillStyle = "#aab8cc";
  ctx.font = `${Math.max(12, w * .027)}px Arial`;

  const descWords = ($("designDesc").value || "").split(/\s+/);
  let descLine = "";
  let descLines = [];

  descWords.forEach(word => {
    const test = descLine ? `${descLine} ${word}` : word;

    if (ctx.measureText(test).width > maxWidth && descLine) {
      descLines.push(descLine);
      descLine = word;
    } else {
      descLine = test;
    }
  });

  if (descLine) descLines.push(descLine);

  descLines.slice(0, 4).forEach((text, index) => {
    ctx.fillText(
      text,
      pad,
      titleStart + lines.length * lineHeight + 22 + index * Math.max(17, w * .04),
      maxWidth
    );
  });

  const badgeY = h * .79;

  ctx.fillStyle = accent;
  ctx.fillRect(pad, badgeY, maxWidth, Math.max(42, h * .09));

  ctx.fillStyle = "#fff";
  ctx.font = `bold ${Math.max(13, w * .033)}px Arial`;
  ctx.fillText(
    ($("designPrice").value || "SAIBA MAIS").toUpperCase().slice(0, 25),
    pad + 14,
    badgeY + Math.max(27, h * .057),
    maxWidth - 28
  );

  ctx.fillStyle = "#71839d";
  ctx.font = `${Math.max(9, w * .019)}px Arial`;
  ctx.fillText(
    "ZAVEN HUB  •  CRIATIVIDADE SEM LIMITES",
    pad,
    h - pad * .62
  );
}

[
  "designBrand",
  "designTitle",
  "designDesc",
  "designPrice",
  "designColor",
  "designFormat"
].forEach(id => {
  $(id).addEventListener("input", drawDesign);
});

$("downloadDesign").addEventListener("click", () => {
  drawDesign();

  const link = document.createElement("a");
  link.download = "zaven-design.png";
  link.href = canvas.toDataURL("image/png");
  link.click();

  toast("Arte PNG exportada.");
});

drawDesign();

/* FERRAMENTAS */
function updateCounter() {
  const value = $("counterText").value;

  $("charCount").textContent = value.length;

  const trimmed = value.trim();

  $("wordCount").textContent = trimmed
    ? trimmed.split(/\s+/).length
    : 0;
}

$("counterText").addEventListener("input", updateCounter);

function processJson(compact) {
  const output = $("jsonResult");

  try {
    const parsed = JSON.parse($("jsonInput").value);

    output.textContent = JSON.stringify(
      parsed,
      null,
      compact ? 0 : 2
    );

    output.style.color = "#91b9ff";
  } catch {
    output.textContent = "JSON inválido. Confira vírgulas, aspas e chaves.";
    output.style.color = "#ff9a9a";
  }
}

$("formatJson").addEventListener("click", () => processJson(false));
$("minifyJson").addEventListener("click", () => processJson(true));

function makePalette() {
  const holder = $("palette");
  holder.innerHTML = "";

  for (let i = 0; i < 5; i++) {
    const color = "#" +
      Math.floor(Math.random() * 16777215)
        .toString(16)
        .padStart(6, "0");

    const swatch = document.createElement("button");

    swatch.className = "swatch";
    swatch.style.background = color;
    swatch.title = `Copiar ${color}`;

    const label = document.createElement("span");
    label.textContent = color.toUpperCase();

    swatch.appendChild(label);

    swatch.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(color);
        toast(`${color.toUpperCase()} copiado.`);
      } catch {
        toast(`Cor: ${color.toUpperCase()}`);
      }
    });

    holder.appendChild(swatch);
  }
}

$("newPalette").addEventListener("click", makePalette);
makePalette();

$("calculate").addEventListener("click", () => {
  const aText = $("calcA").value;
  const bText = $("calcB").value;

  if (aText === "" || bText === "") {
    $("calcResult").textContent = "Preencha os dois números.";
    return;
  }

  const a = Number(aText);
  const b = Number(bText);
  const op = $("calcOp").value;

  if (op === "/" && b === 0) {
    $("calcResult").textContent = "Não é possível dividir por zero.";
    return;
  }

  const result =
    op === "+" ? a + b :
    op === "-" ? a - b :
    op === "*" ? a * b :
    a / b;

  $("calcResult").textContent =
    `Resultado: ${
      Number.isFinite(result)
        ? result.toLocaleString("pt-BR", { maximumFractionDigits: 8 })
        : "inválido"
    }`;
});

/* =====================================================
   GERADOR DE NICK
===================================================== */

const nickFirstParts = [
  "Nova", "Dark", "Cyber", "Neo", "Shadow",
  "Pixel", "Blue", "Night", "Alpha", "Ghost",
  "Frost", "Rapid", "Zero", "Ultra", "Fire",
  "Storm", "Cloud", "Zaven", "Silver", "Quantum",
  "Lunar", "Atomic", "Phantom", "Hyper", "Aero"
];

const nickSecondParts = [
  "Fox", "Wolf", "Byte", "Core", "Tech",
  "Storm", "Blade", "Wave", "Nexus", "Spark",
  "Vision", "Code", "X", "Prime", "Flow",
  "Hunter", "Pulse", "Pixel", "Bot", "Zone",
  "Craft", "Runner", "Nova", "Quest", "Labs"
];

/*
  Gera um número aleatório com Web Crypto.
  A rejeição evita o viés que poderia ocorrer usando
  simplesmente valor % limite.
*/
function secureRandomInt(max) {
  if (!Number.isInteger(max) || max < 1 || max > 0x100000000) {
    throw new Error("Limite aleatório inválido.");
  }

  if (!window.crypto || !window.crypto.getRandomValues) {
    throw new Error("Seu navegador não oferece geração criptográfica segura.");
  }

  const range = 0x100000000;
  const limit = Math.floor(range / max) * max;
  const randomBuffer = new Uint32Array(1);

  let value;

  do {
    crypto.getRandomValues(randomBuffer);
    value = randomBuffer[0];
  } while (value >= limit);

  return value % max;
}

function pickRandom(items) {
  return items[secureRandomInt(items.length)];
}

function generateNick() {
  const first = pickRandom(nickFirstParts);
  const second = pickRandom(nickSecondParts);

  const addNumber = secureRandomInt(2) === 1;
  const number = addNumber
    ? String(secureRandomInt(900) + 100)
    : "";

  const nick = `${first}${second}${number}`;

  $("nickResult").value = nick;
}

$("generateNick").addEventListener("click", generateNick);

generateNick();

/* =====================================================
   FUNÇÃO DE CÓPIA
===================================================== */

async function copyText(text) {
  if (!text) {
    toast("Não há conteúdo para copiar.");
    return false;
  }

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const temporary = document.createElement("textarea");

      temporary.value = text;
      temporary.setAttribute("readonly", "");
      temporary.style.position = "fixed";
      temporary.style.opacity = "0";
      temporary.style.pointerEvents = "none";

      document.body.appendChild(temporary);
      temporary.select();

      const copied = document.execCommand("copy");
      temporary.remove();

      if (!copied) {
        throw new Error("Não foi possível copiar.");
      }
    }

    return true;
  } catch {
    toast("Não foi possível copiar automaticamente.");
    return false;
  }
}

$("copyNick").addEventListener("click", async () => {
  const copied = await copyText($("nickResult").value);

  if (copied) {
    toast("Nick copiado.");
  }
});

/* =====================================================
   GERADOR DE SENHAS
===================================================== */

const passwordLength = $("passwordLength");
const passwordLengthValue = $("passwordLengthValue");

const passwordSets = {
  upper: "ABCDEFGHJKLMNPQRSTUVWXYZ",
  lower: "abcdefghijkmnopqrstuvwxyz",
  numbers: "23456789",
  symbols: "!@#$%&*+-=?_"
};

passwordLength.addEventListener("input", () => {
  passwordLengthValue.textContent =
    `${passwordLength.value} caracteres`;
});

/*
  Embaralhamento Fisher-Yates com Web Crypto.
*/
function secureShuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [array[i], array[j]] = [array[j], array[i]];
  }

  return array;
}

function generatePassword() {
  const length = Number(passwordLength.value);

  const selectedSets = [];

  if ($("passwordUpper").checked) {
    selectedSets.push(passwordSets.upper);
  }

  if ($("passwordLower").checked) {
    selectedSets.push(passwordSets.lower);
  }

  if ($("passwordNumbers").checked) {
    selectedSets.push(passwordSets.numbers);
  }

  if ($("passwordSymbols").checked) {
    selectedSets.push(passwordSets.symbols);
  }

  if (selectedSets.length === 0) {
    toast("Selecione pelo menos um tipo de caractere.");
    return;
  }

  if (length < selectedSets.length) {
    toast("Aumente o tamanho para incluir todos os tipos selecionados.");
    return;
  }

  try {
    const allCharacters = selectedSets.join("");
    const passwordCharacters = [];

    /*
      Garante pelo menos um caractere de cada categoria
      que o usuário selecionou.
    */
    selectedSets.forEach(set => {
      passwordCharacters.push(
        set[secureRandomInt(set.length)]
      );
    });

    /*
      Completa o restante da senha usando todos
      os conjuntos selecionados.
    */
    while (passwordCharacters.length < length) {
      passwordCharacters.push(
        allCharacters[secureRandomInt(allCharacters.length)]
      );
    }

    secureShuffle(passwordCharacters);

    const password = passwordCharacters.join("");

    $("passwordResult").value = password;
    $("passwordResult").type = "password";

    $("togglePasswordVisibility").textContent = "◉";
    $("togglePasswordVisibility").setAttribute(
      "aria-label",
      "Mostrar senha"
    );

    toast("Nova senha gerada.");
  } catch (error) {
    toast(error.message || "Não foi possível gerar a senha.");
  }
}

$("generatePassword").addEventListener("click", generatePassword);

$("copyPassword").addEventListener("click", async () => {
  const password = $("passwordResult").value;
  const copied = await copyText(password);

  if (copied) {
    toast("Senha copiada.");
  }
});

$("togglePasswordVisibility").addEventListener("click", () => {
  const input = $("passwordResult");
  const button = $("togglePasswordVisibility");

  const isHidden = input.type === "password";

  input.type = isHidden ? "text" : "password";

  button.textContent = isHidden ? "◎" : "◉";
  button.setAttribute(
    "aria-label",
    isHidden ? "Ocultar senha" : "Mostrar senha"
  );
});

/* Gera a primeira senha ao carregar */
generatePassword();

/* BUSINESS */
const money = value => value.toLocaleString("pt-BR", {
  style: "currency",
  currency: "BRL"
});

$("estimateBtn").addEventListener("click", () => {
  const hours = Number($("hours").value);
  const rate = Number($("hourRate").value);
  const extra = Number($("extraCost").value);

  if ([hours, rate, extra].some(n => !Number.isFinite(n) || n < 0)) {
    toast("Use valores válidos e não negativos.");
    return;
  }

  $("estimateTotal").textContent = money(hours * rate + extra);
});

$("estimateBtn").click();

/* NOTAS LOCAIS */
const NOTES_KEY = "zaven_hub_notes_v1";

try {
  $("notesArea").value = localStorage.getItem(NOTES_KEY) || "";
} catch {
  $("saveState").textContent = "Armazenamento indisponível";
}

$("notesArea").addEventListener("input", () => {
  try {
    localStorage.setItem(NOTES_KEY, $("notesArea").value);
    $("saveState").textContent = "Salvo neste navegador";
  } catch {
    $("saveState").textContent = "Não foi possível salvar";
  }
});

$("clearNotes").addEventListener("click", () => {
  if (!confirm("Deseja apagar todas as anotações deste navegador?")) {
    return;
  }

  $("notesArea").value = "";

  try {
    localStorage.removeItem(NOTES_KEY);
  } catch {}

  $("saveState").textContent = "Anotações limpas";
  toast("Anotações apagadas.");
});

$("downloadNotes").addEventListener("click", () => {
  const blob = new Blob(
    [$("notesArea").value],
    { type: "text/plain;charset=utf-8" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "anotacoes-zaven.txt";
  link.click();

  URL.revokeObjectURL(url);

  toast("Arquivo TXT exportado.");
});

/* INICIAR */
setAuthMode("login");
initializeAuth();
