import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

/* =========================================================
   CONFIGURAÇÃO SUPABASE
   ========================================================= */

const SUPABASE_URL = "https://awbpjojoybaxqtiimlst.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_05tkgNHAVFQApt0lRT3AYw_I84Nsw-d";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const page = document.body.dataset.page;
const $ = (id) => document.getElementById(id);

let currentUser = null;
let authMode = "login";
let toastTimeout;

/* =========================================================
   FUNÇÕES GERAIS
   ========================================================= */

function toast(message) {
  const element = $("toast");
  if (!element) return;

  element.textContent = message;
  element.classList.add("show");

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => element.classList.remove("show"), 3200);
}

function setMessage(message, isError = false) {
  const element = $("authMessage");
  if (!element) return;

  element.textContent = message;
  element.style.color = isError ? "#ff8792" : "#66a0ff";
}

function showApp(user) {
  currentUser = user;

  $("authScreen")?.classList.add("hidden");
  $("app")?.classList.remove("hidden");

  const account = $("accountEmail");
  if (account) account.textContent = user.email || "Conta";

  document.querySelectorAll("[data-link]").forEach((link) => {
    link.classList.toggle("active", link.dataset.link === page);
  });

  const names = {
    home: "Início",
    design: "Design Studio",
    tools: "Ferramentas",
    business: "Business",
    security: "Security Lab",
    notes: "Notes",
    email: "Email Marketing"
  };

  if ($("pageCrumb")) {
    $("pageCrumb").textContent = names[page] || "ZAVEN HUB";
  }

  initializePage();
}

function showLogin() {
  currentUser = null;

  if (page !== "home") {
    window.location.replace("index.html");
    return;
  }

  $("app")?.classList.add("hidden");
  $("authScreen")?.classList.remove("hidden");
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function downloadFile(filename, content, type = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  anchor.click();

  URL.revokeObjectURL(url);
}

function money(value) {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

/* =========================================================
   AUTENTICAÇÃO
   ========================================================= */

function setAuthMode(mode) {
  authMode = mode;

  const nameInput = $("authName");
  const nameLabel = $("nameLabel");
  const passwordInput = $("authPassword");
  const passwordLabel = $("passwordLabel");
  const submit = $("authSubmit");
  const title = $("authTitle");
  const description = $("authDescription");
  const switchText = $("authSwitchText");
  const switchButton = $("switchAuth");
  const forgot = $("forgotPassword");

  if (!submit || !title) return;

  setMessage("");

  if (mode === "signup") {
    title.textContent = "Criar sua conta";
    description.textContent = "Cadastre-se para acessar a ZAVEN HUB.";
    nameInput?.classList.remove("hidden");
    nameLabel?.classList.remove("hidden");
    if (nameInput) nameInput.required = true;
    if (passwordInput) {
      passwordInput.required = true;
      passwordInput.autocomplete = "new-password";
    }
    if (passwordLabel) passwordLabel.classList.remove("hidden");
    submit.textContent = "Criar conta";
    switchText.textContent = "Já possui uma conta?";
    switchButton.textContent = "Entrar";
    forgot?.classList.add("hidden");
  } else if (mode === "forgot") {
    title.textContent = "Recuperar senha";
    description.textContent = "Informe seu email para receber o link de recuperação.";
    nameInput?.classList.add("hidden");
    nameLabel?.classList.add("hidden");
    if (nameInput) nameInput.required = false;
    if (passwordInput) passwordInput.required = false;
    passwordInput?.classList.add("hidden");
    passwordLabel?.classList.add("hidden");
    submit.textContent = "Enviar link";
    switchText.textContent = "Lembrou sua senha?";
    switchButton.textContent = "Voltar ao login";
    forgot?.classList.add("hidden");
  } else if (mode === "recovery") {
    title.textContent = "Nova senha";
    description.textContent = "Escolha uma nova senha para sua conta.";
    nameInput?.classList.add("hidden");
    nameLabel?.classList.add("hidden");
    if (nameInput) nameInput.required = false;
    passwordInput?.classList.remove("hidden");
    passwordLabel?.classList.remove("hidden");
    if (passwordInput) {
      passwordInput.required = true;
      passwordInput.autocomplete = "new-password";
    }
    submit.textContent = "Salvar nova senha";
    switchText.textContent = "Deseja voltar?";
    switchButton.textContent = "Ir para login";
    forgot?.classList.add("hidden");
  } else {
    title.textContent = "Entre na sua conta";
    description.textContent = "Acesse seus serviços da ZAVEN HUB.";
    nameInput?.classList.add("hidden");
    nameLabel?.classList.add("hidden");
    if (nameInput) nameInput.required = false;
    passwordInput?.classList.remove("hidden");
    passwordLabel?.classList.remove("hidden");
    if (passwordInput) {
      passwordInput.required = true;
      passwordInput.autocomplete = "current-password";
    }
    submit.textContent = "Entrar";
    switchText.textContent = "Ainda não tem uma conta?";
    switchButton.textContent = "Criar conta";
    forgot?.classList.remove("hidden");
  }
}

function initializeAuth() {
  if (!$("authForm")) return;

  $("switchAuth")?.addEventListener("click", () => {
    if (authMode === "login") setAuthMode("signup");
    else setAuthMode("login");
  });

  $("forgotPassword")?.addEventListener("click", () => setAuthMode("forgot"));

  $("authForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = $("authEmail")?.value.trim();
    const password = $("authPassword")?.value;
    const name = $("authName")?.value.trim();
    const submit = $("authSubmit");

    if (!email) {
      setMessage("Informe um email válido.", true);
      return;
    }

    if (authMode !== "forgot" && (!password || password.length < 6)) {
      setMessage("A senha precisa ter pelo menos 6 caracteres.", true);
      return;
    }

    submit.disabled = true;
    setMessage("Processando...");

    try {
      if (authMode === "signup") {
        if (!name) throw new Error("Informe seu nome.");

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name }
          }
        });

        if (error) throw error;

        if (data.session) {
          showApp(data.user);
          toast("Conta criada com sucesso!");
        } else {
          setMessage("Cadastro recebido! Confira seu email para confirmar a conta.");
        }
      } else if (authMode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        showApp(data.user);
        toast("Login realizado!");
      } else if (authMode === "forgot") {
        const redirectTo = new URL("index.html", window.location.href).href;

        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo
        });

        if (error) throw error;

        setMessage("Se o email estiver cadastrado, você receberá as instruções de recuperação.");
      } else if (authMode === "recovery") {
        const { error } = await supabase.auth.updateUser({ password });

        if (error) throw error;

        setMessage("Senha alterada. Você já pode entrar.");
        setAuthMode("login");
      }
    } catch (error) {
      setMessage(error.message || "Não foi possível concluir a operação.", true);
    } finally {
      submit.disabled = false;
    }
  });
}

async function initializeSession() {
  initializeAuth();

  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
      if (page === "home") {
        setAuthMode("recovery");
        $("authScreen")?.classList.remove("hidden");
        $("app")?.classList.add("hidden");
      }
      return;
    }

    if (session?.user) {
      showApp(session.user);
    } else {
      showLogin();
    }
  });

  const { data, error } = await supabase.auth.getSession();

  if (error) {
    console.error("Erro ao consultar sessão:", error);
    showLogin();
    return;
  }

  if (data.session?.user) {
    showApp(data.session.user);
  } else {
    showLogin();
  }
}

$("logoutBtn")?.addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    toast("Não foi possível sair: " + error.message);
    return;
  }

  window.location.href = "index.html";
});

/* =========================================================
   MENU RESPONSIVO
   ========================================================= */

$("menuBtn")?.addEventListener("click", () => {
  $("sidebar")?.classList.toggle("open");
});

document.querySelectorAll(".nav-item").forEach((link) => {
  link.addEventListener("click", () => {
    $("sidebar")?.classList.remove("open");
  });
});

/* =========================================================
   DESIGN STUDIO
   ========================================================= */

function initializeDesign() {
  const canvas = $("designCanvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  function draw() {
    const format = $("designFormat").value;
    const dimensions = {
      square: [1080, 1080],
      portrait: [1080, 1350],
      story: [1080, 1920]
    };

    [canvas.width, canvas.height] = dimensions[format];

    const color = $("designColor").value;
    const brand = $("designBrand").value || "ZAVEN";
    const title = $("designTitle").value || "Sua próxima ideia";
    const description = $("designDesc").value || "";

    ctx.fillStyle = "#080f1d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, 20);

    const gradient = ctx.createRadialGradient(
      canvas.width * .8, canvas.height * .2, 20,
      canvas.width * .8, canvas.height * .2, canvas.width * .8
    );
    gradient.addColorStop(0, color + "66");
    gradient.addColorStop(1, "#080f1d00");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const margin = canvas.width * .09;

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 48px Arial";
    ctx.fillText(brand.toUpperCase(), margin, canvas.height * .18);

    ctx.fillStyle = color;
    ctx.fillRect(margin, canvas.height * .23, 110, 9);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 82px Arial";

    const words = title.split(/\s+/);
    let line = "";
    let y = canvas.height * .43;
    const maxWidth = canvas.width - margin * 2;

    for (const word of words) {
      const test = line ? line + " " + word : word;

      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, margin, y);
        y += 100;
        line = word;
      } else {
        line = test;
      }
    }

    if (line) ctx.fillText(line, margin, y);

    ctx.fillStyle = "#b9c7dc";
    ctx.font = "34px Arial";

    const descWords = description.split(/\s+/);
    let descLine = "";
    let descY = y + 100;

    for (const word of descWords) {
      const test = descLine ? descLine + " " + word : word;

      if (ctx.measureText(test).width > maxWidth && descLine) {
        ctx.fillText(descLine, margin, descY);
        descY += 48;
        descLine = word;
      } else {
        descLine = test;
      }
    }

    if (descLine) ctx.fillText(descLine, margin, descY);

    ctx.fillStyle = color;
    ctx.fillRect(margin, canvas.height * .82, 180, 8);

    ctx.fillStyle = "#8294ad";
    ctx.font = "24px Arial";
    ctx.fillText("ZAVEN HUB", margin, canvas.height * .88);
  }

  ["designBrand", "designTitle", "designDesc", "designColor", "designFormat"]
    .forEach((id) => $(id)?.addEventListener("input", draw));

  $("downloadDesign")?.addEventListener("click", () => {
    canvas.toBlob((blob) => {
      if (!blob) {
        toast("Não foi possível exportar a arte.");
        return;
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "zaven-design.png";
      link.click();
      URL.revokeObjectURL(url);
      toast("Arte exportada!");
    }, "image/png");
  });

  draw();
}

/* =========================================================
   FERRAMENTAS
   ========================================================= */

function initializeTools() {
  const counter = $("counterText");

  function updateCounter() {
    if (!counter) return;

    const text = counter.value;
    $("charCount").textContent = text.length;
    $("wordCount").textContent = text.trim()
      ? text.trim().split(/\s+/).length
      : 0;
  }

  counter?.addEventListener("input", updateCounter);
  updateCounter();

  $("formatJson")?.addEventListener("click", () => {
    try {
      const parsed = JSON.parse($("jsonInput").value);
      $("jsonResult").textContent = JSON.stringify(parsed, null, 2);
    } catch (error) {
      $("jsonResult").textContent = "JSON inválido: " + error.message;
    }
  });

  $("minifyJson")?.addEventListener("click", () => {
    try {
      const parsed = JSON.parse($("jsonInput").value);
      $("jsonResult").textContent = JSON.stringify(parsed);
    } catch (error) {
      $("jsonResult").textContent = "JSON inválido: " + error.message;
    }
  });

  function generatePalette() {
    const palette = $("palette");
    if (!palette) return;

    palette.innerHTML = "";

    for (let i = 0; i < 5; i++) {
      const color = "#" + Math.floor(Math.random() * 16777215)
        .toString(16).padStart(6, "0");

      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "color-chip";
      chip.style.background = color;
      chip.title = "Copiar " + color;
      chip.innerHTML = `<span>${color}</span>`;

      chip.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(color);
          toast(color + " copiado!");
        } catch {
          toast("Não foi possível copiar automaticamente.");
        }
      });

      palette.appendChild(chip);
    }
  }

  $("newPalette")?.addEventListener("click", generatePalette);
  generatePalette();

  $("calculate")?.addEventListener("click", () => {
    const a = Number($("calcA").value);
    const b = Number($("calcB").value);
    const op = $("calcOp").value;

    if ($("calcA").value === "" || $("calcB").value === "") {
      $("calcResult").textContent = "Preencha os dois números.";
      return;
    }

    if (op === "/" && b === 0) {
      $("calcResult").textContent = "Não é possível dividir por zero.";
      return;
    }

    const result = {
      "+": a + b,
      "-": a - b,
      "*": a * b,
      "/": a / b
    }[op];

    $("calcResult").textContent = "Resultado: " + result;
  });
}

/* =========================================================
   BUSINESS
   ========================================================= */

function initializeBusiness() {
  $("estimateBtn")?.addEventListener("click", () => {
    const hours = Number($("hours").value);
    const rate = Number($("hourRate").value);
    const extra = Number($("extraCost").value);

    if (
      $("hours").value === "" ||
      $("hourRate").value === "" ||
      $("extraCost").value === "" ||
      !Number.isFinite(hours) ||
      !Number.isFinite(rate) ||
      !Number.isFinite(extra) ||
      hours < 0 || rate < 0 || extra < 0
    ) {
      $("estimateTotal").textContent = "Informe valores válidos e não negativos.";
      return;
    }

    $("estimateTotal").textContent =
      "Total estimado: " + money(hours * rate + extra);
  });

  const checklist = $("checklist");
  if (checklist) {
    const key = "zaven_business_checklist";

    try {
      const saved = JSON.parse(localStorage.getItem(key) || "[]");
      checklist.querySelectorAll('input[type="checkbox"]').forEach((input, index) => {
        input.checked = Boolean(saved[index]);
      });
    } catch {
      localStorage.removeItem(key);
    }

    checklist.addEventListener("change", () => {
      const values = [...checklist.querySelectorAll('input[type="checkbox"]')]
        .map((input) => input.checked);

      localStorage.setItem(key, JSON.stringify(values));
    });
  }
}

/* =========================================================
   SECURITY LAB
   ========================================================= */

function initializeSecurity() {
  $("checkPassword")?.addEventListener("click", () => {
    const password = $("passwordCheck").value;
    const result = $("passwordResult");

    if (!password) {
      result.textContent = "Digite uma senha de exemplo para analisar.";
      return;
    }

    let score = 0;
    const checks = [
      [password.length >= 12, "12 ou mais caracteres"],
      [/[a-z]/.test(password), "letras minúsculas"],
      [/[A-Z]/.test(password), "letras maiúsculas"],
      [/[0-9]/.test(password), "números"],
      [/[^A-Za-z0-9]/.test(password), "símbolos"]
    ];

    checks.forEach(([passed]) => {
      if (passed) score++;
    });

    const labels = checks.map(([passed, label]) =>
      `${passed ? "✓" : "–"} ${label}`
    );

    const strength = score <= 2 ? "Precisa melhorar" :
      score <= 4 ? "Razoável" : "Boa combinação de critérios";

    result.textContent =
      `${strength}\n\n${labels.join("\n")}\n\n` +
      "Esta é uma verificação local simples, não uma garantia de segurança.";

    $("passwordCheck").value = "";
  });
}

/* =========================================================
   NOTES — SALVAMENTO LOCAL POR CONTA
   ========================================================= */

function initializeNotes() {
  const titleInput = $("notesTitle");
  const area = $("notesArea");
  const list = $("notesList");

  if (!titleInput || !area || !list || !currentUser) return;

  const storageKey = `zaven_notes_${currentUser.id}`;
  let notes = [];

  try {
    notes = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (!Array.isArray(notes)) notes = [];
  } catch {
    notes = [];
  }

  let selectedId = null;

  function persist() {
    localStorage.setItem(storageKey, JSON.stringify(notes));
  }

  function render() {
    list.innerHTML = "";

    if (!notes.length) {
      list.textContent = "Nenhuma anotação salva.";
      return;
    }

    notes.forEach((note) => {
      const item = document.createElement("div");
      item.className = "saved-item";

      const info = document.createElement("div");
      const strong = document.createElement("strong");
      const small = document.createElement("small");

      strong.textContent = note.title || "Sem título";
      small.textContent = new Date(note.updatedAt).toLocaleString("pt-BR");
      info.append(strong, small);

      const actions = document.createElement("div");
      actions.className = "button-row";

      const open = document.createElement("button");
      open.className = "secondary-btn";
      open.textContent = "Abrir";
      open.type = "button";
      open.addEventListener("click", () => {
        selectedId = note.id;
        titleInput.value = note.title;
        area.value = note.body;
        $("saveState").textContent = "Anotação carregada.";
      });

      actions.append(open);
      item.append(info, actions);
      list.append(item);
    });
  }

  $("saveNotes")?.addEventListener("click", () => {
    const title = titleInput.value.trim();
    const body = area.value;

    if (!title && !body.trim()) {
      toast("Escreva algo antes de salvar.");
      return;
    }

    const now = new Date().toISOString();

    if (selectedId) {
      const note = notes.find((item) => item.id === selectedId);
      if (note) {
        note.title = title;
        note.body = body;
        note.updatedAt = now;
      }
    } else {
      selectedId = crypto.randomUUID();
      notes.unshift({
        id: selectedId,
        title,
        body,
        updatedAt: now
      });
    }

    persist();
    render();
    $("saveState").textContent = "Salvo neste navegador.";
    toast("Anotação salva!");
  });

  $("newNote")?.addEventListener("click", () => {
    selectedId = null;
    titleInput.value = "";
    area.value = "";
    $("saveState").textContent = "Nova anotação.";
  });

  $("clearNotes")?.addEventListener("click", () => {
    if (!selectedId) {
      toast("Abra uma anotação antes de excluir.");
      return;
    }

    notes = notes.filter((note) => note.id !== selectedId);
    selectedId = null;
    titleInput.value = "";
    area.value = "";
    persist();
    render();
    $("saveState").textContent = "Anotação excluída.";
    toast("Anotação excluída.");
  });

  $("downloadNotes")?.addEventListener("click", () => {
    const content = `# ${titleInput.value || "Anotação"}\n\n${area.value}`;
    downloadFile("zaven-anotacao.txt", content);
  });

  render();
}

/* =========================================================
   EMAIL MARKETING — SUPABASE
   ========================================================= */

const CONTACTS_TABLE = "zaven_email_contacts";
const CAMPAIGNS_TABLE = "zaven_email_campaigns";

async function initializeEmail() {
  if (!currentUser) return;

  const contactList = $("contactList");
  const campaignList = $("campaignList");

  if (!contactList || !campaignList) return;

  async function loadContacts() {
    const { data, error } = await supabase
      .from(CONTACTS_TABLE)
      .select("id,name,email,consent,created_at")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) {
      contactList.textContent = "Erro ao carregar contatos: " + error.message;
      return [];
    }

    contactList.innerHTML = "";

    if (!data.length) {
      contactList.textContent = "Nenhum contato cadastrado.";
    }

    data.forEach((contact) => {
      const item = document.createElement("div");
      item.className = "saved-item";

      const info = document.createElement("div");
      const name = document.createElement("strong");
      const email = document.createElement("small");

      name.textContent = contact.name;
      email.textContent = contact.email + " • Consentimento registrado";
      info.append(name, email);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "danger-btn";
      remove.textContent = "Excluir";

      remove.addEventListener("click", async () => {
        if (!confirm("Excluir este contato?")) return;

        const { error: deleteError } = await supabase
          .from(CONTACTS_TABLE)
          .delete()
          .eq("id", contact.id)
          .eq("user_id", currentUser.id);

        if (deleteError) {
          toast("Erro ao excluir: " + deleteError.message);
          return;
        }

        toast("Contato excluído.");
        await refresh();
      });

      item.append(info, remove);
      contactList.append(item);
    });

    $("emailContactCount").textContent = data.length;
    return data;
  }

  async function loadCampaigns() {
    const { data, error } = await supabase
      .from(CAMPAIGNS_TABLE)
      .select("id,name,subject,body,status,created_at,updated_at")
      .eq("user_id", currentUser.id)
      .order("updated_at", { ascending: false });

    if (error) {
      campaignList.textContent = "Erro ao carregar campanhas: " + error.message;
      return [];
    }

    campaignList.innerHTML = "";

    if (!data.length) {
      campaignList.textContent = "Nenhuma campanha salva.";
    }

    data.forEach((campaign) => {
      const item = document.createElement("div");
      item.className = "saved-item";

      const info = document.createElement("div");
      const name = document.createElement("strong");
      const subject = document.createElement("small");

      name.textContent = campaign.name;
      subject.textContent = `${campaign.subject} • ${campaign.status}`;
      info.append(name, subject);

      const actions = document.createElement("div");
      actions.className = "button-row";

      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "secondary-btn";
      edit.textContent = "Editar";

      edit.addEventListener("click", () => {
        $("campaignId").value = campaign.id;
        $("campaignName").value = campaign.name;
        $("campaignSubject").value = campaign.subject;
        $("campaignBody").value = campaign.body;
        updatePreview();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "danger-btn";
      remove.textContent = "Excluir";

      remove.addEventListener("click", async () => {
        if (!confirm("Excluir esta campanha?")) return;

        const { error: deleteError } = await supabase
          .from(CAMPAIGNS_TABLE)
          .delete()
          .eq("id", campaign.id)
          .eq("user_id", currentUser.id);

        if (deleteError) {
          toast("Erro ao excluir: " + deleteError.message);
          return;
        }

        toast("Campanha excluída.");
        await refresh();
      });

      actions.append(edit, remove);
      item.append(info, actions);
      campaignList.append(item);
    });

    $("emailCampaignCount").textContent = data.length;
    $("emailDraftCount").textContent =
      data.filter((item) => item.status === "draft").length;

    return data;
  }

  async function refresh() {
    await Promise.all([loadContacts(), loadCampaigns()]);
  }

  $("emailContactForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = $("contactName").value.trim();
    const email = $("contactEmail").value.trim().toLowerCase();
    const consent = $("contactConsent").checked;

    if (!name || !email || !consent) {
      toast("Preencha os campos e confirme a autorização.");
      return;
    }

    const { error } = await supabase.from(CONTACTS_TABLE).insert({
      user_id: currentUser.id,
      name,
      email,
      consent: true
    });

    if (error) {
      toast("Não foi possível adicionar: " + error.message);
      return;
    }

    $("emailContactForm").reset();
    toast("Contato autorizado adicionado.");
    await refresh();
  });

  function updatePreview() {
    $("previewSubject").textContent =
      "Assunto: " + ($("campaignSubject").value || "Sem assunto");

    $("previewTitle").textContent =
      $("campaignName").value || "Sua campanha";

    $("previewBody").textContent =
      $("campaignBody").value || "Escreva sua mensagem para visualizar.";
  }

  ["campaignName", "campaignSubject", "campaignBody"]
    .forEach((id) => $(id)?.addEventListener("input", updatePreview));

  $("campaignTemplate")?.addEventListener("change", () => {
    const templates = {
      announcement:
        "Temos novidades para compartilhar com você!\n\nConfira as atualizações e saiba mais sobre o que estamos preparando.\n\nEquipe ZAVEN",
      welcome:
        "Olá!\n\nSeja bem-vindo(a). É ótimo ter você conosco.\n\nEquipe ZAVEN",
      update:
        "Olá!\n\nEstamos passando para compartilhar uma atualização importante.\n\nAcompanhe nossos canais oficiais para saber mais.\n\nEquipe ZAVEN"
    };

    $("campaignBody").value = templates[$("campaignTemplate").value] || "";
    updatePreview();
  });

  $("previewCampaign")?.addEventListener("click", () => {
    updatePreview();
    toast("Pré-visualização atualizada.");
  });

  $("campaignForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const id = $("campaignId").value;
    const name = $("campaignName").value.trim();
    const subject = $("campaignSubject").value.trim();
    const body = $("campaignBody").value.trim();

    if (!name || !subject || !body) {
      toast("Preencha todos os campos da campanha.");
      return;
    }

    const payload = {
      user_id: currentUser.id,
      name,
      subject,
      body,
      status: "draft",
      updated_at: new Date().toISOString()
    };

    let result;

    if (id) {
      result = await supabase
        .from(CAMPAIGNS_TABLE)
        .update(payload)
        .eq("id", id)
        .eq("user_id", currentUser.id);
    } else {
      result = await supabase
        .from(CAMPAIGNS_TABLE)
        .insert(payload);
    }

    if (result.error) {
      toast("Erro ao salvar campanha: " + result.error.message);
      return;
    }

    $("campaignForm").reset();
    $("campaignId").value = "";
    updatePreview();
    toast("Rascunho salvo no Supabase!");
    await refresh();
  });

  $("refreshCampaigns")?.addEventListener("click", refresh);

  await refresh();
}

/* =========================================================
   INICIALIZAÇÃO DOS SERVIÇOS
   ========================================================= */

function initializePage() {
  if (page === "design") initializeDesign();
  if (page === "tools") initializeTools();
  if (page === "business") initializeBusiness();
  if (page === "security") initializeSecurity();
  if (page === "notes") initializeNotes();
  if (page === "email") initializeEmail();
}

initializeSession();
