import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

/* CONFIGURAÇÃO SUPABASE */
const SUPABASE_URL = "https://awbpjojoybaxqtiimlst.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_05tkgNHAVFQApt0lRT3AYw_I84Nsw-d";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const $ = (id) => document.getElementById(id);

let page = "inicio";
let currentUser = null;
let authMode = "login";
let initializedForUser = null;

/* =====================================================
   AUTENTICAÇÃO
===================================================== */

function setNotice(text, error = false) {
  const el = $("authMessage");

  if (!el) return;

  el.textContent = text || "";
  el.style.color = error ? "#c64a4a" : "#673de6";
}

function setAuthMode(mode) {
  authMode = mode;

  const signup = mode === "signup";

  $("authTitle").textContent = signup
    ? "Crie sua conta"
    : "Entre na sua conta";

  $("authDescription").textContent = signup
    ? "Cadastre-se para acessar seu workspace."
    : "Acesse seu espaço de trabalho.";

  $("authSubmit").textContent = signup
    ? "Criar conta"
    : "Entrar";

  $("authNameWrap").classList.toggle("hidden", !signup);

  $("authName").required = signup;

  $("authSwitchText").textContent = signup
    ? "Já tem uma conta?"
    : "Ainda não tem uma conta?";

  $("switchAuth").textContent = signup
    ? "Entrar"
    : "Criar conta";

  $("forgotPassword").classList.toggle("hidden", signup);

  setNotice("");
}

function showApp(user) {
  currentUser = user;

  $("authScreen").classList.add("hidden");
  $("appShell").classList.remove("hidden");

  $("accountEmail").textContent = user.email || "";
  $("sidebarEmail").textContent = user.email || "Conta ZAVEN";

  if (page === "inicio") {
    $("accountEmail").title = "Conta conectada";
  }

  if (initializedForUser !== user.id) {
    initializedForUser = user.id;
    initializePage();
  }

  showPage(page, false);
}

function showAuth() {
  currentUser = null;
  initializedForUser = null;

  $("appShell").classList.add("hidden");
  $("authScreen").classList.remove("hidden");
}

async function startAuth() {

  $("switchAuth")?.addEventListener("click", () => {
    setAuthMode(authMode === "login" ? "signup" : "login");
  });

  /* CADASTRO E LOGIN */

  $("authForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = $("authEmail").value.trim();
    const password = $("authPassword").value;

    const submit = $("authSubmit");

    submit.disabled = true;
    submit.textContent = "Aguarde...";

    setNotice("");

    try {

      if (authMode === "signup") {

        const { data, error } = await supabase.auth.signUp({
          email,
          password,

          options: {
            data: {
              name: $("authName").value.trim()
            },

            emailRedirectTo: new URL(
              "index.html",
              location.href
            ).href
          }
        });

        if (error) throw error;

        setNotice(
          data.session
            ? "Conta criada e conectada."
            : "Cadastro iniciado. Confira seu e-mail para confirmar a conta."
        );

      } else {

        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;
      }

    } catch (error) {

      setNotice(
        error.message || "Não foi possível concluir a autenticação.",
        true
      );

    } finally {

      submit.disabled = false;

      submit.textContent = authMode === "signup"
        ? "Criar conta"
        : "Entrar";
    }
  });

  /* RECUPERAÇÃO DE SENHA */

  $("forgotPassword")?.addEventListener("click", async () => {

    const email = $("authEmail").value.trim();

    if (!email) {
      return setNotice(
        "Digite seu e-mail no campo acima.",
        true
      );
    }

    const redirectTo = new URL(
      "index.html",
      location.href
    ).href;

    const { error } = await supabase.auth.resetPasswordForEmail(
      email,
      { redirectTo }
    );

    setNotice(
      error
        ? error.message
        : "Se o endereço estiver cadastrado, você receberá instruções por e-mail."
    );
  });

  /* SAIR DA CONTA */

  $("logoutBtn")?.addEventListener("click", async () => {

    const { error } = await supabase.auth.signOut();

    if (error) {
      setNotice(error.message, true);
    } else {
      location.href = "index.html";
    }
  });

  /* MENU MOBILE */

  $("menuBtn")?.addEventListener("click", () => {
    $("sidebar").classList.toggle("open");
  });

  /* OBSERVAR SESSÃO */

  supabase.auth.onAuthStateChange((_event, session) => {

    if (session?.user) {
      showApp(session.user);
    } else {
      showAuth();
    }

  });

  /* VERIFICAR SESSÃO EXISTENTE */

  const { data, error } = await supabase.auth.getSession();

  if (error) {
    setNotice(error.message, true);
  }

  if (data.session?.user) {
    showApp(data.session.user);
  } else {
    showAuth();
  }
}

/* =====================================================
   NAVEGAÇÃO ENTRE AS PÁGINAS
===================================================== */

function showPage(target, updateHash = true) {

  const allowed = [
    "inicio",
    "design",
    "tools",
    "business",
    "security",
    "notes",
    "email"
  ];

  page = allowed.includes(target)
    ? target
    : "inicio";

  /* MOSTRAR A TELA SELECIONADA */

  document.querySelectorAll("[data-view]").forEach(view => {

    view.classList.toggle(
      "active",
      view.dataset.view === page
    );

  });

  /* ATUALIZAR MENU */

  document.querySelectorAll("[data-nav]").forEach(link => {

    const active = link.dataset.nav === page;

    link.classList.toggle("active", active);

    if (active) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }

  });

  /* TÍTULOS */

  const titles = {
    inicio: "Visão geral",
    design: "Design Studio",
    tools: "Ferramentas",
    business: "Negócios",
    security: "Segurança",
    notes: "Notas",
    email: "Email Marketing"
  };

  $("currentPageTitle").textContent = titles[page];

  /* FECHAR MENU MOBILE */

  $("sidebar").classList.remove("open");

  /* ATUALIZAR ENDEREÇO SEM RECARREGAR */

  if (
    updateHash &&
    location.hash !== "#" + page
  ) {
    history.pushState(
      { page },
      "",
      "#" + page
    );
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

/* =====================================================
   INICIALIZAR TODOS OS SERVIÇOS
===================================================== */

function initializePage() {

  initDesign();
  initTools();
  initBusiness();
  initSecurity();
  initNotes();
  initEmail();

  /* MENU LATERAL */

  document.querySelectorAll("[data-nav]").forEach(link => {

    link.addEventListener("click", event => {

      event.preventDefault();

      showPage(link.dataset.nav);

    });

  });

  /* CARTÕES DO PAINEL */

  document.querySelectorAll("[data-go]").forEach(link => {

    link.addEventListener("click", event => {

      event.preventDefault();

      showPage(link.dataset.go);

    });

  });

  /* ABRIR A TELA INDICADA NO ENDEREÇO */

  showPage(
    location.hash.slice(1) || "inicio",
    false
  );

  /* BOTÕES VOLTAR E AVANÇAR DO NAVEGADOR */

  window.addEventListener("popstate", () => {

    showPage(
      location.hash.slice(1) || "inicio",
      false
    );

  });
}

/* =====================================================
   DESIGN STUDIO
===================================================== */

function initDesign() {

  const canvas = $("designCanvas");
  const ctx = canvas?.getContext("2d");

  if (!canvas || !ctx) return;

  function draw() {

    const format = $("designFormat").value;

    canvas.width = format === "landscape"
      ? 1200
      : 1080;

    canvas.height = format === "landscape"
      ? 675
      : format === "story"
        ? 1350
        : 1080;

    const w = canvas.width;
    const h = canvas.height;

    const color = $("designColor").value;

    /* FUNDO */

    const gradient = ctx.createLinearGradient(
      0,
      0,
      w,
      h
    );

    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "#17132b");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    /* ELEMENTO DECORATIVO */

    ctx.fillStyle = "rgba(255,255,255,.08)";

    ctx.beginPath();

    ctx.arc(
      w * .84,
      h * .17,
      Math.min(w, h) * .23,
      0,
      Math.PI * 2
    );

    ctx.fill();

    /* TEXTO */

    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const brand =
      $("designBrand").value.trim() ||
      "ZAVEN STUDIO";

    const title =
      $("designTitle").value.trim() ||
      "Sua ideia começa aqui";

    const desc =
      $("designDesc").value.trim() ||
      "Adicione uma descrição para sua arte.";

    ctx.font = `700 ${Math.round(w * .027)}px Arial`;

    ctx.fillText(
      brand.slice(0, 35),
      w / 2,
      h * .35
    );

    ctx.font = `800 ${Math.round(w * .065)}px Arial`;

    const words = title.split(/\s+/);

    let line = "";
    let lines = [];

    for (const word of words) {

      const test = line
        ? line + " " + word
        : word;

      if (
        ctx.measureText(test).width > w * .82 &&
        line
      ) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    }

    if (line) {
      lines.push(line);
    }

    lines.slice(0, 3).forEach((txt, i) => {

      ctx.fillText(
        txt,
        w / 2,
        h * .48 +
        (
          i -
          (Math.min(lines.length, 3) - 1) / 2
        ) * w * .075
      );

    });

    /* DESCRIÇÃO */

    ctx.font = `400 ${Math.round(w * .025)}px Arial`;

    ctx.fillStyle = "rgba(255,255,255,.88)";

    ctx.fillText(
      desc.slice(0, 75),
      w / 2,
      h * .68
    );

    /* LINHA DECORATIVA */

    ctx.fillStyle = "#fff";

    ctx.fillRect(
      w * .43,
      h * .78,
      w * .14,
      Math.max(3, w * .004)
    );
  }

  [
    "designBrand",
    "designTitle",
    "designDesc",
    "designColor",
    "designFormat"
  ].forEach(id => {

    $(id)?.addEventListener("input", draw);

  });

  /* EXPORTAR PNG */

  $("downloadDesign")?.addEventListener("click", () => {

    const link = document.createElement("a");

    link.download = "zaven-hub-design.png";

    link.href = canvas.toDataURL("image/png");

    link.click();

    $("designStatus").textContent =
      "Arte exportada em PNG.";
  });

  draw();
}

/* =====================================================
   FERRAMENTAS
===================================================== */

function initTools() {

  /* CONTADOR DE TEXTO */

  const textArea = $("counterText");

  function countText() {

    const value = textArea.value;

    $("charCount").textContent = value.length;

    $("wordCount").textContent =
      (value.trim().match(/\S+/g) || []).length;

    $("lineCount").textContent =
      value
        ? value.split(/\r\n|\r|\n/).length
        : 0;
  }

  textArea?.addEventListener("input", countText);

  countText();

  /* FORMATADOR JSON */

  const processJson = (compact) => {

    try {

      const result = JSON.stringify(
        JSON.parse($("jsonInput").value),
        null,
        compact ? 0 : 2
      );

      $("jsonResult").textContent = result;

      $("jsonResult").dataset.value = result;

    } catch (error) {

      $("jsonResult").textContent =
        "JSON inválido: " + error.message;

      delete $("jsonResult").dataset.value;
    }
  };

  $("formatJson")?.addEventListener("click", () => {
    processJson(false);
  });

  $("minifyJson")?.addEventListener("click", () => {
    processJson(true);
  });

  /* COPIAR JSON */

  $("copyJson")?.addEventListener("click", async () => {

    const value = $("jsonResult").dataset.value;

    if (!value) return;

    try {

      await navigator.clipboard.writeText(value);

      $("copyJson").textContent = "Copiado!";

    } catch {

      $("jsonResult").textContent +=
        "\nNão foi possível acessar a área de transferência.";
    }
  });

  /* PALETA DE CORES */

  function generatePalette() {

    const box = $("palette");

    box.innerHTML = "";

    for (let i = 0; i < 5; i++) {

      const color =
        "#" +
        Math.floor(Math.random() * 0xffffff)
          .toString(16)
          .padStart(6, "0");

      const button = document.createElement("button");

      button.type = "button";
      button.className = "swatch";
      button.style.backgroundColor = color;
      button.title = color;

      button.setAttribute(
        "aria-label",
        "Copiar " + color
      );

      button.addEventListener("click", async () => {

        try {

          await navigator.clipboard.writeText(color);

          $("paletteStatus").textContent =
            color + " copiado.";

        } catch {

          $("paletteStatus").textContent =
            "Código: " + color;
        }
      });

      box.append(button);
    }
  }

  $("newPalette")?.addEventListener(
    "click",
    generatePalette
  );

  generatePalette();

  /* CALCULADORA */

  $("calculate")?.addEventListener("click", () => {

    const aRaw = $("calcA").value;
    const bRaw = $("calcB").value;
    const op = $("calcOp").value;

    if (aRaw === "" || bRaw === "") {

      return $("calcResult").textContent =
        "Preencha os dois números.";
    }

    const a = Number(aRaw);
    const b = Number(bRaw);

    if (
      !Number.isFinite(a) ||
      !Number.isFinite(b)
    ) {

      return $("calcResult").textContent =
        "Digite números válidos.";
    }

    if (op === "/" && b === 0) {

      return $("calcResult").textContent =
        "Não é possível dividir por zero.";
    }

    const result =
      op === "+"
        ? a + b
        : op === "-"
          ? a - b
          : op === "*"
            ? a * b
            : a / b;

    $("calcResult").textContent =
      "Resultado: " +
      new Intl.NumberFormat("pt-BR", {
        maximumFractionDigits: 8
      }).format(result);
  });
}

/* =====================================================
   NEGÓCIOS
===================================================== */

function initBusiness() {

  const currency = n =>
    Number(n).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });

  let estimate = 0;

  /* CALCULADORA DE ORÇAMENTO */

  $("estimateBtn")?.addEventListener("click", () => {

    const hours = Number($("hours").value);
    const rate = Number($("hourRate").value);
    const extra = Number($("extraCost").value);

    if (
      [hours, rate, extra].some(
        v => !Number.isFinite(v) || v < 0
      )
    ) {

      return $("estimateTotal").textContent =
        "Confira os valores";
    }

    estimate = hours * rate + extra;

    $("estimateTotal").textContent =
      currency(estimate);

    $("estimateLabel").textContent =
      $("projectName").value.trim() ||
      "Valor estimado";
  });

  /* COPIAR ORÇAMENTO */

  $("copyEstimate")?.addEventListener("click", async () => {

    const text =
      `${$("estimateLabel").textContent}: ${currency(estimate)}`;

    try {

      await navigator.clipboard.writeText(text);

      $("copyEstimate").textContent = "Copiado!";

    } catch {

      $("copyEstimate").textContent =
        "Copie: " + currency(estimate);
    }
  });

  /* LISTA DE TAREFAS */

  const key = "zaven_hub_tasks_v2";

  let tasks = [];

  try {

    tasks = JSON.parse(
      localStorage.getItem(key) || "[]"
    );

    if (!Array.isArray(tasks)) {
      tasks = [];
    }

  } catch {
    tasks = [];
  }

  const save = () => {

    localStorage.setItem(
      key,
      JSON.stringify(tasks)
    );

  };

  function render() {

    const box = $("checklist");

    box.innerHTML = "";

    tasks.forEach(task => {

      const row = document.createElement("div");

      row.className =
        "task-row" + (task.done ? " done" : "");

      const check = document.createElement("input");

      check.type = "checkbox";
      check.checked = task.done;

      check.setAttribute(
        "aria-label",
        "Concluir tarefa"
      );

      check.addEventListener("change", () => {

        task.done = check.checked;

        save();
        render();

      });

      const text = document.createElement("span");

      text.className = "task-text";
      text.textContent = task.text;

      const del = document.createElement("button");

      del.className = "delete-task";
      del.type = "button";
      del.textContent = "×";

      del.setAttribute(
        "aria-label",
        "Excluir tarefa"
      );

      del.addEventListener("click", () => {

        tasks = tasks.filter(
          t => t.id !== task.id
        );

        save();
        render();

      });

      row.append(check, text, del);

      box.append(row);

    });

    $("taskSummary").textContent =
      `${tasks.filter(t => t.done).length} de ${tasks.length} concluídas`;
  }

  $("taskForm")?.addEventListener("submit", event => {

    event.preventDefault();

    const text = $("taskInput").value.trim();

    if (!text) return;

    tasks.push({
      id: crypto.randomUUID?.() || String(Date.now()),
      text,
      done: false
    });

    $("taskInput").value = "";

    save();
    render();

  });

  $("clearCompleted")?.addEventListener("click", () => {

    tasks = tasks.filter(t => !t.done);

    save();
    render();

  });

  render();
}

/* =====================================================
   SEGURANÇA
===================================================== */

function initSecurity() {

  const key = "zaven_security_checks_v1";

  let saved = {};

  try {

    saved = JSON.parse(
      localStorage.getItem(key) || "{}"
    );

  } catch {
    saved = {};
  }

  const checks = [
    ...document.querySelectorAll("[data-security]")
  ];

  function update() {

    const done = checks.filter(
      c => c.checked
    ).length;

    $("securityProgress").style.width =
      (done / checks.length * 100) + "%";

    $("securityProgressText").textContent =
      `${done} de ${checks.length} concluídos`;

    localStorage.setItem(
      key,
      JSON.stringify(
        Object.fromEntries(
          checks.map(c => [
            c.dataset.security,
            c.checked
          ])
        )
      )
    );
  }

  checks.forEach(c => {

    c.checked = Boolean(
      saved[c.dataset.security]
    );

    c.addEventListener("change", update);

  });

  update();
}

/* =====================================================
   NOTAS
===================================================== */

function initNotes() {

  const key = "zaven_hub_notes_v2";

  const title = $("notesTitle");
  const area = $("notesArea");
  const state = $("saveState");

  let saved = {};

  try {

    saved = JSON.parse(
      localStorage.getItem(key) || "{}"
    );

  } catch {
    saved = {};
  }

  title.value = saved.title || "";
  area.value = saved.body || "";

  let saveTimer;

  function save() {

    state.textContent = "Salvando...";

    clearTimeout(saveTimer);

    saveTimer = setTimeout(() => {

      localStorage.setItem(
        key,
        JSON.stringify({
          title: title.value,
          body: area.value,
          updatedAt: new Date().toISOString()
        })
      );

      state.textContent = "Salvo neste navegador";

    }, 250);
  }

  title.addEventListener("input", save);
  area.addEventListener("input", save);

  /* LIMPAR NOTAS */

  $("clearNotes")?.addEventListener("click", () => {

    if (!confirm("Limpar esta anotação?")) {
      return;
    }

    title.value = "";
    area.value = "";

    localStorage.removeItem(key);

    state.textContent = "Anotação limpa";
  });

  /* BAIXAR TXT */

  $("downloadNotes")?.addEventListener("click", () => {

    const blob = new Blob(
      [
        `${title.value || "Minhas notas"}\n\n${area.value}`
      ],
      {
        type: "text/plain;charset=utf-8"
      }
    );

    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");

    a.href = url;
    a.download = "zaven-notas.txt";

    a.click();

    URL.revokeObjectURL(url);
  });
}

/* =====================================================
   EMAIL MARKETING — SUPABASE
===================================================== */

async function initEmail() {

  const contactsTable = "zaven_email_contacts";
  const campaignsTable = "zaven_email_campaigns";

  /* PROTEGER TEXTO EXIBIDO NA LISTA */

  const escapeHtml = value =>
    String(value ?? "").replace(
      /[&<>"']/g,
      char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[char])
    );

  /* CARREGAR CONTATOS */

  async function loadContacts() {

    $("contactList").innerHTML =
      '<p class="helper-text">Carregando...</p>';

    const { data, error } = await supabase
      .from(contactsTable)
      .select("id,name,email,created_at")
      .order("created_at", {
        ascending: false
      });

    if (error) {

      $("contactList").textContent =
        "Não foi possível carregar: " + error.message;

      return;
    }

    $("emailContactCount").textContent =
      data.length;

    $("contactList").innerHTML =
      data.map(c => `
        <div class="data-item">
          <div class="data-item-main">
            <b>${escapeHtml(c.name)}</b>
            <span>${escapeHtml(c.email)}</span>
          </div>
          <button
            class="delete-btn"
            type="button"
            data-contact-delete="${c.id}"
          >
            Excluir
          </button>
        </div>
      `).join("") ||
      '<p class="helper-text">Nenhum contato cadastrado.</p>';

    /* EXCLUIR CONTATO */

    $("contactList")
      .querySelectorAll("[data-contact-delete]")
      .forEach(button => {

        button.addEventListener("click", async () => {

          if (!confirm("Excluir este contato?")) {
            return;
          }

          const { error } = await supabase
            .from(contactsTable)
            .delete()
            .eq("id", button.dataset.contactDelete);

          if (error) {

            alert(
              "Erro ao excluir: " + error.message
            );

          } else {

            loadContacts();

          }
        });
      });
  }

  /* CARREGAR CAMPANHAS */

  async function loadCampaigns() {

    $("campaignList").innerHTML =
      '<p class="helper-text">Carregando...</p>';

    const { data, error } = await supabase
      .from(campaignsTable)
      .select("id,name,subject,body,status,created_at")
      .order("updated_at", {
        ascending: false
      });

    if (error) {

      $("campaignList").textContent =
        "Não foi possível carregar: " + error.message;

      return;
    }

    $("emailCampaignCount").textContent =
      data.length;

    $("emailDraftCount").textContent =
      data.filter(c => c.status === "draft").length;

    $("campaignList").innerHTML =
      data.map(c => `
        <div class="data-item">
          <div class="data-item-main">
            <b>${escapeHtml(c.name)}</b>
            <span>${escapeHtml(c.subject)} · Rascunho</span>
          </div>
          <button
            class="delete-btn"
            type="button"
            data-campaign-delete="${c.id}"
          >
            Excluir
          </button>
        </div>
      `).join("") ||
      '<p class="helper-text">Nenhuma campanha salva.</p>';

    /* EXCLUIR CAMPANHA */

    $("campaignList")
      .querySelectorAll("[data-campaign-delete]")
      .forEach(button => {

        button.addEventListener("click", async () => {

          if (!confirm("Excluir este rascunho?")) {
            return;
          }

          const { error } = await supabase
            .from(campaignsTable)
            .delete()
            .eq("id", button.dataset.campaignDelete);

          if (error) {

            alert(
              "Erro ao excluir: " + error.message
            );

          } else {

            loadCampaigns();

          }
        });
      });
  }

  /* CADASTRAR CONTATO */

  $("emailContactForm")?.addEventListener(
    "submit",
    async event => {

      event.preventDefault();

      if (!$("contactConsent").checked) {

        return alert(
          "Confirme que a pessoa autorizou o contato."
        );
      }

      const button = $("emailContactForm")
        .querySelector('button[type="submit"]');

      button.disabled = true;

      const { error } = await supabase
        .from(contactsTable)
        .insert({
          user_id: currentUser.id,
          name: $("contactName").value.trim(),
          email: $("contactEmail").value.trim().toLowerCase(),
          consent: true
        });

      button.disabled = false;

      if (error) {

        alert(
          "Não foi possível salvar o contato: " +
          error.message
        );

      } else {

        $("emailContactForm").reset();

        loadContacts();

      }
    }
  );

  /* MODELOS DE CAMPANHA */

  const templates = {

    blank: "",

    welcome:
      "Olá!\n\nSeja bem-vindo(a). Obrigado por acompanhar nosso trabalho.\n\nAté breve!",

    news:
      "Olá!\n\nTemos novidades para compartilhar com você.\n\nAcompanhe nossos canais oficiais para saber mais.",

    update:
      "Olá!\n\nEsta é uma atualização importante sobre nossos serviços.\n\nObrigado pela atenção."
  };

  $("campaignTemplate")?.addEventListener(
    "change",
    () => {

      $("campaignBody").value =
        templates[$("campaignTemplate").value] || "";

    }
  );

  /* PRÉ-VISUALIZAÇÃO */

  $("previewCampaign")?.addEventListener(
    "click",
    () => {

      $("previewSubject").textContent =
        $("campaignSubject").value.trim() ||
        "Assunto do e-mail";

      $("previewTitle").textContent =
        $("campaignName").value.trim() ||
        "Título da campanha";

      $("previewBody").textContent =
        $("campaignBody").value ||
        "O conteúdo aparecerá aqui.";
    }
  );

  /* SALVAR RASCUNHO */

  $("saveCampaign")?.addEventListener(
    "click",
    async () => {

      const name =
        $("campaignName").value.trim();

      const subject =
        $("campaignSubject").value.trim();

      const body =
        $("campaignBody").value.trim();

      if (!name || !subject || !body) {

        return alert(
          "Preencha o nome, o assunto e o conteúdo da campanha."
        );
      }

      const button = $("saveCampaign");

      button.disabled = true;

      const { error } = await supabase
        .from(campaignsTable)
        .insert({
          user_id: currentUser.id,
          name,
          subject,
          body,
          status: "draft"
        });

      button.disabled = false;

      if (error) {

        alert(
          "Não foi possível salvar: " + error.message
        );

      } else {

        alert("Rascunho salvo com sucesso.");

        $("campaignName").value = "";
        $("campaignSubject").value = "";
        $("campaignBody").value = "";

        loadCampaigns();

      }
    }
  );

  /* ATUALIZAR LISTAS */

  $("refreshContacts")?.addEventListener(
    "click",
    loadContacts
  );

  $("refreshCampaigns")?.addEventListener(
    "click",
    loadCampaigns
  );

  /* CARREGAR DADOS INICIAIS */

  await Promise.all([
    loadContacts(),
    loadCampaigns()
  ]);
}

/* =====================================================
   INICIAR APLICAÇÃO
===================================================== */

startAuth();
