
/* =====================================================
   ZAVEN — JAVASCRIPT COMPLETO
   Login, servidores, capas, GIFs, canais, chat,
   amigos, mensagens privadas, notificações e perfil.
===================================================== */

const SUPABASE_URL = "https://ityvvbskbjskmvzvhasm.supabase.co";
const SUPABASE_KEY = "sb_publishable_446y3B93JsHRSV2Yvdz7EA_zK40q7GP";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const $ = (id) => document.getElementById(id);

let currentUser = null;
let currentProfile = null;
let currentServer = null;
let currentChannel = null;
let currentDirectUser = null;
let currentDirectProfile = null;

let realtimeMessages = null;
let realtimeDirect = null;
let realtimeNotifications = null;

let modalAction = null;
let modalMode = null;
let membersVisible = true;

/* =====================================================
   FUNÇÕES GERAIS
===================================================== */

function makeElement(tag, className = "", text = "") {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (text !== undefined && text !== null) {
    element.textContent = String(text);
  }

  return element;
}

function initials(name) {
  return String(name || "?").trim().charAt(0).toUpperCase();
}

function formatDate(date) {
  return new Date(date).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timer);

  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

function stopRealtime() {
  if (realtimeMessages) {
    supabaseClient.removeChannel(realtimeMessages);
    realtimeMessages = null;
  }

  if (realtimeDirect) {
    supabaseClient.removeChannel(realtimeDirect);
    realtimeDirect = null;
  }
}

function updateMyProfile() {
  const username = currentProfile?.username || "Usuário";

  $("myUsername").textContent = username;
  $("myAvatar").textContent = initials(username);
  $("myStatus").textContent = currentProfile?.status || "Online";
}

function setPage(page) {
  const pages = {
    home: "homePage",
    friends: "friendsPage",
    direct: "directPage",
    notifications: "notificationsPage",
    settings: "settingsPage"
  };

  document.querySelectorAll(".page").forEach((element) => {
    element.hidden = true;
  });

  if ($(pages[page])) {
    $(pages[page]).hidden = false;
  }

  document.querySelectorAll("[data-page]").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  if (page === "friends") {
    loadFriends();
    loadFriendRequests();
  }

  if (page === "notifications") {
    loadNotifications();
  }

  if (page === "settings") {
    $("settingsUsername").value = currentProfile?.username || "";
    $("settingsStatus").value = currentProfile?.status || "Online";
  }

  if (page === "direct" && !currentDirectUser) {
    $("directTitle").textContent = "Mensagens privadas";
    $("directMessages").replaceChildren(
      makeElement("p", "muted", "Escolha um amigo para iniciar uma conversa.")
    );
  }

  const titles = {
    home: currentServer?.name || "Mensagens",
    friends: "Amigos",
    direct: "Mensagens privadas",
    notifications: "Notificações",
    settings: "Configurações"
  };

  $("sidebarTitle").textContent = titles[page] || "Mensagens";
}

/* =====================================================
   MODAL
===================================================== */

function clearModalExtras() {
  document.querySelectorAll(".modal-extra").forEach((element) => {
    element.remove();
  });
}

function openModal(title, label, hint, action, mode = "normal") {
  clearModalExtras();

  $("modalTitle").textContent = title;
  $("modalLabel").textContent = label;
  $("modalInput").value = "";
  $("modalInput").placeholder = label;
  $("modalHint").textContent = hint || "";
  $("modalError").textContent = "";

  $("modalInput").hidden = false;
  $("modalLabel").hidden = false;

  modalAction = action;
  modalMode = mode;

  $("modal").hidden = false;
  $("modalInput").focus();
}

function addModalDescription(value = "") {
  const label = makeElement("label", "modal-extra", "Descrição do servidor");
  label.htmlFor = "serverDescriptionInput";

  const textarea = document.createElement("textarea");
  textarea.id = "serverDescriptionInput";
  textarea.className = "modal-extra";
  textarea.maxLength = 500;
  textarea.rows = 3;
  textarea.placeholder = "Conte um pouco sobre seu servidor...";
  textarea.value = value;

  textarea.style.width = "100%";
  textarea.style.marginTop = "8px";
  textarea.style.padding = "11px";
  textarea.style.background = "#17181d";
  textarea.style.color = "white";
  textarea.style.border = "1px solid #343640";
  textarea.style.borderRadius = "5px";
  textarea.style.resize = "vertical";

  $("modalForm").insertBefore(label, $("modalForm").querySelector(".primary"));
  $("modalForm").insertBefore(textarea, $("modalForm").querySelector(".primary"));
}

function addModalCover(currentPath = "") {
  const label = makeElement("label", "modal-extra", "Capa do servidor (imagem ou GIF)");
  label.htmlFor = "serverCoverInput";

  const input = document.createElement("input");
  input.id = "serverCoverInput";
  input.className = "modal-extra";
  input.type = "file";
  input.accept = "image/png,image/jpeg,image/webp,image/gif";

  input.style.display = "block";
  input.style.width = "100%";
  input.style.margin = "10px 0";
  input.style.color = "#c9cad2";

  const note = makeElement(
    "p",
    "modal-extra muted",
    "Formatos: PNG, JPG, WEBP e GIF. Limite: 8 MB."
  );

  const preview = makeElement("div", "modal-extra");
  preview.id = "coverPreview";

  if (currentPath && currentServer) {
    const { data } = supabaseClient.storage
      .from("zaven-covers")
      .getPublicUrl(currentPath);

    const img = document.createElement("img");
    img.src = data.publicUrl;
    img.alt = "Capa atual do servidor";
    img.style.width = "100%";
    img.style.maxHeight = "120px";
    img.style.objectFit = "cover";
    img.style.borderRadius = "6px";
    preview.appendChild(img);
  }

  input.addEventListener("change", () => {
    preview.replaceChildren();

    const file = input.files?.[0];
    if (!file) return;

    const image = document.createElement("img");
    image.src = URL.createObjectURL(file);
    image.alt = "Prévia da nova capa";
    image.style.width = "100%";
    image.style.maxHeight = "120px";
    image.style.objectFit = "cover";
    image.style.borderRadius = "6px";

    preview.appendChild(image);
  });

  const button = $("modalForm").querySelector(".primary");

  $("modalForm").insertBefore(label, button);
  $("modalForm").insertBefore(input, button);
  $("modalForm").insertBefore(note, button);
  $("modalForm").insertBefore(preview, button);
}

function closeModal() {
  $("modal").hidden = true;
  modalAction = null;
  modalMode = null;
  clearModalExtras();
}

$("closeModal").addEventListener("click", closeModal);

$("modal").addEventListener("click", (event) => {
  if (event.target === $("modal")) closeModal();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeModal();
});

$("modalForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!modalAction) return;

  const name = $("modalInput").value.trim();

  if (!name) {
    $("modalError").textContent = "Preencha o campo.";
    return;
  }

  $("modalError").textContent = "";

  try {
    if (modalMode === "server") {
      const description = $("serverDescriptionInput")?.value.trim() || "";
      const cover = $("serverCoverInput")?.files?.[0] || null;

      await modalAction(name, description, cover);
    } else if (modalMode === "edit-server") {
      const description = $("serverDescriptionInput")?.value.trim() || "";
      const cover = $("serverCoverInput")?.files?.[0] || null;

      await modalAction(name, description, cover);
    } else {
      await modalAction(name);
    }
  } catch (error) {
    $("modalError").textContent = error.message || "Ocorreu um erro.";
  }
});

/* =====================================================
   AUTENTICAÇÃO
===================================================== */

$("showRegister").addEventListener("click", () => {
  $("loginBox").hidden = true;
  $("registerBox").hidden = false;
  $("authError").textContent = "";
});

$("showLogin").addEventListener("click", () => {
  $("registerBox").hidden = true;
  $("loginBox").hidden = false;
  $("authError").textContent = "";
});

$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = $("loginEmail").value.trim();
  const password = $("loginPassword").value;

  $("authError").textContent = "Entrando...";

  const { error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    $("authError").textContent = error.message;
  }
});

$("registerForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = $("registerName").value.trim();
  const email = $("registerEmail").value.trim();
  const password = $("registerPassword").value;

  if (username.length < 3) {
    $("authError").textContent = "O nome precisa ter pelo menos 3 caracteres.";
    return;
  }

  $("authError").textContent = "Criando conta...";

  const { error } = await supabaseClient.auth.signUp({
    email,
    password,
    options: {
      data: { username }
    }
  });

  if (error) {
    $("authError").textContent = error.message;
    return;
  }

  $("authError").textContent =
    "Conta criada! Se a confirmação de e-mail estiver ativada, confirme seu endereço para entrar.";
});

$("logout").addEventListener("click", async () => {
  stopRealtime();

  if (realtimeNotifications) {
    supabaseClient.removeChannel(realtimeNotifications);
    realtimeNotifications = null;
  }

  await supabaseClient.auth.signOut();
});

supabaseClient.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_OUT") {
    currentUser = null;
    currentProfile = null;
    currentServer = null;
    currentChannel = null;
    currentDirectUser = null;

    stopRealtime();

    if (realtimeNotifications) {
      supabaseClient.removeChannel(realtimeNotifications);
      realtimeNotifications = null;
    }

    $("app").hidden = true;
    $("auth").hidden = false;
  }

  if (session?.user) {
    currentUser = session.user;
    setTimeout(initializeApp, 0);
  }
});

/* =====================================================
   INICIALIZAÇÃO E PERFIL
===================================================== */

async function initializeApp() {
  if (!currentUser) return;

  $("auth").hidden = true;
  $("app").hidden = false;

  await loadProfile();
  await loadServers();
  subscribeNotifications();
  await loadNotifications();

  setPage("home");
}

async function loadProfile() {
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("id", currentUser.id)
    .maybeSingle();

  if (error) {
    showToast("Erro ao carregar perfil: " + error.message);
    return;
  }

  currentProfile = data || {
    id: currentUser.id,
    username: currentUser.user_metadata?.username || "Usuário",
    status: "Online"
  };

  updateMyProfile();
}

/* =====================================================
   SERVIDORES
===================================================== */

$("createServer").addEventListener("click", () => {
  openModal(
    "Criar servidor",
    "Nome do servidor",
    "Crie seu servidor e personalize a descrição e a capa.",
    createServer,
    "server"
  );

  addModalDescription();
  addModalCover();
});

async function createServer(name, description, coverFile) {
  const inviteCode = crypto.randomUUID().replaceAll("-", "").slice(0, 12);

  const { data: server, error } = await supabaseClient
    .from("zaven_servers")
    .insert({
      name,
      description,
      owner_id: currentUser.id,
      invite_code: inviteCode
    })
    .select("*")
    .single();

  if (error) throw error;

  const { error: memberError } = await supabaseClient
    .from("zaven_members")
    .insert({
      server_id: server.id,
      user_id: currentUser.id,
      role: "owner"
    });

  if (memberError) {
    throw new Error(
      "Servidor criado, mas não foi possível adicionar você como membro: " +
      memberError.message
    );
  }

  if (coverFile) {
    const coverPath = await uploadServerCover(coverFile);

    const { error: coverError } = await supabaseClient
      .from("zaven_servers")
      .update({ cover_path: coverPath })
      .eq("id", server.id)
      .eq("owner_id", currentUser.id);

    if (coverError) {
      throw new Error("Servidor criado, mas a capa não foi salva: " + coverError.message);
    }
  }

  closeModal();
  showToast("Servidor criado! Convite: " + inviteCode);

  await loadServers();
}

async function uploadServerCover(file) {
  const allowedTypes = [
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif"
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error("Escolha uma imagem PNG, JPG, WEBP ou GIF.");
  }

  if (file.size > 8 * 1024 * 1024) {
    throw new Error("A capa precisa ter no máximo 8 MB.");
  }

  const extension = file.name.split(".").pop().toLowerCase();
  const path = currentUser.id + "/" + crypto.randomUUID() + "." + extension;

  const { error } = await supabaseClient.storage
    .from("zaven-covers")
    .upload(path, file, {
      upsert: false,
      contentType: file.type
    });

  if (error) throw error;

  return path;
}

async function loadServers() {
  const { data: memberships, error } = await supabaseClient
    .from("zaven_members")
    .select("server_id")
    .eq("user_id", currentUser.id);

  if (error) {
    showToast("Erro ao carregar membros: " + error.message);
    return;
  }

  const ids = [...new Set((memberships || []).map((item) => item.server_id))];

  $("serverList").replaceChildren();

  if (!ids.length) {
    currentServer = null;
    currentChannel = null;

    $("serverNavigation").hidden = true;
    $("welcomePanel").hidden = false;
    $("messageForm").hidden = true;
    $("messages").replaceChildren();
    $("memberList").replaceChildren();
    $("channelTitle").textContent = "início";
    $("serverSubtitle").textContent = "";

    removeServerBanner();
    return;
  }

  const { data: servers, error: serverError } = await supabaseClient
    .from("zaven_servers")
    .select("*")
    .in("id", ids)
    .order("created_at", { ascending: true });

  if (serverError) {
    showToast("Erro ao carregar servidores: " + serverError.message);
    return;
  }

  (servers || []).forEach((server) => {
    const button = makeElement(
      "button",
      "server-icon",
      initials(server.name)
    );

    button.title = server.name;

    if (currentServer?.id === server.id) {
      button.classList.add("active");
    }

    button.addEventListener("click", () => selectServer(server));
    $("serverList").appendChild(button);
  });

  const selected = servers.find((server) => server.id === currentServer?.id);
  currentServer = selected || servers[0];

  if (currentServer) {
    await selectServer(currentServer);
  }
}

function removeServerBanner() {
  $("serverBanner")?.remove();
}

function renderServerBanner(server) {
  removeServerBanner();

  const banner = makeElement("div", "server-banner");
  banner.id = "serverBanner";

  banner.style.margin = "12px 20px 0";
  banner.style.padding = "14px";
  banner.style.borderRadius = "8px";
  banner.style.background = "#25262d";
  banner.style.border = "1px solid #343640";
  banner.style.overflow = "hidden";

  if (server.cover_path) {
    const { data } = supabaseClient.storage
      .from("zaven-covers")
      .getPublicUrl(server.cover_path);

    const image = document.createElement("img");
    image.src = data.publicUrl;
    image.alt = "Capa de " + server.name;
    image.style.display = "block";
    image.style.width = "100%";
    image.style.height = "150px";
    image.style.objectFit = "cover";
    image.style.borderRadius = "6px";
    image.onerror = () => image.remove();

    banner.appendChild(image);
  }

  const title = makeElement("h3", "", server.name);
  title.style.margin = "10px 0 5px";

  const description = makeElement(
    "p",
    "muted",
    server.description || "Este servidor ainda não tem uma descrição."
  );

  description.style.margin = "0";
  description.style.lineHeight = "1.5";

  banner.append(title, description);

  const messages = $("messages");
  messages.parentElement.insertBefore(banner, messages);
}

async function selectServer(server) {
  currentServer = server;
  currentChannel = null;
  currentDirectUser = null;

  stopRealtime();

  document.querySelectorAll(".server-icon").forEach((button) => {
    button.classList.toggle("active", button.title === server.name);
  });

  $("serverNavigation").hidden = false;
  $("welcomePanel").hidden = true;
  $("messageForm").hidden = true;

  $("sidebarTitle").textContent = server.name;
  $("serverSubtitle").textContent = " / " + server.name;
  $("channelTitle").textContent = "selecione-um-canal";

  renderServerBanner(server);

  await loadChannels();
  await loadMembers();

  setPage("home");
}

/* EDITAR SERVIDOR */

$("sidebarMenu").addEventListener("click", () => {
  if (!currentServer) {
    showToast("Selecione um servidor primeiro.");
    return;
  }

  openModal(
    "Editar servidor",
    "Nome do servidor",
    "Atualize o nome, a descrição ou a capa.",
    updateServer,
    "edit-server"
  );

  $("modalInput").value = currentServer.name || "";
  addModalDescription(currentServer.description || "");
  addModalCover(currentServer.cover_path || "");
});

async function updateServer(name, description, coverFile) {
  if (!currentServer) throw new Error("Nenhum servidor selecionado.");

  const updates = {
    name,
    description
  };

  if (coverFile) {
    updates.cover_path = await uploadServerCover(coverFile);
  }

  const { data, error } = await supabaseClient
    .from("zaven_servers")
    .update(updates)
    .eq("id", currentServer.id)
    .eq("owner_id", currentUser.id)
    .select("*")
    .single();

  if (error) throw error;

  currentServer = data;

  closeModal();
  showToast("Informações do servidor atualizadas.");

  await loadServers();
}

/* ENTRAR EM SERVIDOR */

$("joinServer").addEventListener("click", () => {
  openModal(
    "Entrar em servidor",
    "Código de convite",
    "Cole o código de convite que recebeu.",
    joinServer
  );
});

async function joinServer(code) {
  const { data, error } = await supabaseClient.rpc(
    "zaven_join_server",
    { p_invite_code: code.trim() }
  );

  if (error) throw error;

  closeModal();
  showToast("Você entrou no servidor!");
  await loadServers();
}

/* =====================================================
   CANAIS
===================================================== */

$("createTextChannel").addEventListener("click", () => {
  if (!currentServer) return showToast("Selecione um servidor.");

  openModal(
    "Criar canal de texto",
    "Nome do canal",
    "Exemplo: geral ou novidades.",
    (name) => createChannel(name, "text")
  );
});

$("createVoiceChannel").addEventListener("click", () => {
  if (!currentServer) return showToast("Selecione um servidor.");

  openModal(
    "Criar canal de voz",
    "Nome do canal",
    "Exemplo: conversa ou reunião.",
    (name) => createChannel(name, "voice")
  );
});

async function createChannel(name, type) {
  const cleanName = name.trim().toLowerCase().replace(/\s+/g, "-");

  const { error } = await supabaseClient
    .from("zaven_channels")
    .insert({
      server_id: currentServer.id,
      name: cleanName,
      type
    });

  if (error) throw error;

  closeModal();
  showToast("Canal criado.");
  await loadChannels();
}

async function loadChannels() {
  if (!currentServer) return;

  const { data, error } = await supabaseClient
    .from("zaven_channels")
    .select("*")
    .eq("server_id", currentServer.id)
    .order("created_at", { ascending: true });

  if (error) {
    showToast("Erro ao carregar canais: " + error.message);
    return;
  }

  $("textChannels").replaceChildren();
  $("voiceChannels").replaceChildren();

  const channels = data || [];

  channels.forEach((channel) => {
    const isVoice = channel.type === "voice";

    const button = makeElement(
      "button",
      "channel-item",
      ""
    );

    const symbol = makeElement(
      "span",
      "hash",
      isVoice ? "◖" : "#"
    );

    const name = makeElement("span", "", channel.name);

    button.append(symbol, name);

    button.addEventListener("click", () => {
      if (isVoice) {
        showToast("Chamadas de voz ainda não estão conectadas.");
        return;
      }

      selectChannel(channel);
    });

    (isVoice ? $("voiceChannels") : $("textChannels"))
      .appendChild(button);
  });

  if (!currentChannel) {
    const first = channels.find((channel) => channel.type === "text");

    if (first) {
      await selectChannel(first);
    } else {
      $("messages").replaceChildren();
      $("messageForm").hidden = true;
      $("channelTitle").textContent = "sem-canais";
    }
  }
}

async function selectChannel(channel) {
  currentChannel = channel;
  currentDirectUser = null;

  stopRealtime();

  $("channelTitle").textContent = channel.name;
  $("messageForm").hidden = false;
  $("welcomePanel").hidden = true;
  $("messageInput").placeholder = "Enviar mensagem em #" + channel.name;

  $("messages").replaceChildren();

  document.querySelectorAll(".channel-item").forEach((button) => {
    button.classList.toggle(
      "active",
      button.textContent.trim() === "#" + channel.name
    );
  });

  await loadMessages();
  subscribeMessages();
}

/* =====================================================
   MENSAGENS DO SERVIDOR
===================================================== */

async function loadMessages() {
  if (!currentChannel) return;

  const { data, error } = await supabaseClient
    .from("zaven_messages")
    .select("*")
    .eq("channel_id", currentChannel.id)
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) {
    showToast("Erro ao carregar mensagens: " + error.message);
    return;
  }

  $("messages").replaceChildren();

  for (const message of data || []) {
    await renderMessage(message);
  }

  scrollMessages();
}

function subscribeMessages() {
  if (!currentChannel) return;

  realtimeMessages = supabaseClient
    .channel("zaven-messages-" + currentChannel.id)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "zaven_messages",
        filter: "channel_id=eq." + currentChannel.id
      },
      async (payload) => {
        if (payload.new.user_id === currentUser.id) return;

        await renderMessage(payload.new);
        scrollMessages();
      }
    )
    .subscribe();
}

async function renderMessage(message) {
  const { data: profile } = await supabaseClient
    .from("profiles")
    .select("username")
    .eq("id", message.user_id)
    .maybeSingle();

  const username = profile?.username || "Usuário";

  const container = makeElement("article", "message");
  const avatar = makeElement("div", "avatar", initials(username));
  const body = makeElement("div", "message-body");
  const meta = makeElement("div", "message-meta");

  meta.append(
    makeElement("strong", "", username),
    makeElement("time", "", formatDate(message.created_at))
  );

  body.append(
    meta,
    makeElement("div", "message-text", message.content || "")
  );

  if (message.attachment_url) {
    const link = makeElement(
      "a",
      "message-file",
      message.attachment_name || "Abrir anexo"
    );

    link.href = "#";

    link.addEventListener("click", async (event) => {
      event.preventDefault();

      const { data, error } = await supabaseClient.storage
        .from("zaven-files")
        .createSignedUrl(message.attachment_url, 600);

      if (error || !data?.signedUrl) {
        showToast("Não foi possível abrir o arquivo.");
        return;
      }

      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    });

    body.appendChild(link);
  }

  const actions = makeElement("div", "message-actions");

  const reactButton = makeElement("button", "", "👍");
  reactButton.title = "Reagir à mensagem";
  reactButton.addEventListener("click", () => {
    reactToMessage(message.id, "👍");
  });

  actions.appendChild(reactButton);

  if (message.user_id === currentUser.id) {
    const deleteButton = makeElement("button", "", "Excluir");

    deleteButton.addEventListener("click", () => {
      deleteMessage(message.id);
    });

    actions.appendChild(deleteButton);
  }

  body.appendChild(actions);
  container.append(avatar, body);

  $("messages").appendChild(container);
}

function scrollMessages() {
  const element = $("messages");
  element.scrollTop = element.scrollHeight;
}

$("messageForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentChannel) return;

  const content = $("messageInput").value.trim();
  const file = $("attachment").files[0];

  if (!content && !file) return;

  let attachmentPath = null;
  let attachmentName = null;

  try {
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        showToast("O arquivo precisa ter até 10 MB.");
        return;
      }

      attachmentName = file.name;
      attachmentPath = currentUser.id + "/" + crypto.randomUUID();

      const { error: uploadError } = await supabaseClient.storage
        .from("zaven-files")
        .upload(attachmentPath, file);

      if (uploadError) throw uploadError;
    }

    const { error } = await supabaseClient
      .from("zaven_messages")
      .insert({
        channel_id: currentChannel.id,
        user_id: currentUser.id,
        content,
        attachment_url: attachmentPath,
        attachment_name: attachmentName
      });

    if (error) throw error;

    $("messageInput").value = "";
    $("attachment").value = "";

    await loadMessages();
  } catch (error) {
    showToast("Erro ao enviar: " + error.message);
  }
});

async function deleteMessage(id) {
  if (!confirm("Deseja excluir esta mensagem?")) return;

  const { error } = await supabaseClient
    .from("zaven_messages")
    .delete()
    .eq("id", id)
    .eq("user_id", currentUser.id);

  if (error) {
    showToast("Erro ao excluir mensagem: " + error.message);
    return;
  }

  await loadMessages();
}

async function reactToMessage(messageId, emoji) {
  const { error } = await supabaseClient
    .from("zaven_reactions")
    .upsert(
      {
        message_id: messageId,
        user_id: currentUser.id,
        emoji
      },
      {
        onConflict: "message_id,user_id,emoji",
        ignoreDuplicates: true
      }
    );

  if (error) {
    showToast("Não foi possível registrar a reação: " + error.message);
    return;
  }

  showToast("Reação adicionada!");
}

/* =====================================================
   MEMBROS
===================================================== */

async function loadMembers() {
  if (!currentServer) return;

  const { data: members, error } = await supabaseClient
    .from("zaven_members")
    .select("user_id")
    .eq("server_id", currentServer.id);

  if (error) {
    showToast("Erro ao carregar membros: " + error.message);
    return;
  }

  $("memberList").replaceChildren();

  const ids = [...new Set((members || []).map((item) => item.user_id))];

  if (!ids.length) return;

  const { data: profiles } = await supabaseClient
    .from("profiles")
    .select("id, username")
    .in("id", ids);

  (profiles || []).forEach((profile) => {
    const row = makeElement("div", "member-row");

    row.append(
      makeElement("div", "avatar", initials(profile.username)),
      makeElement("span", "", profile.username || "Usuário")
    );

    $("memberList").appendChild(row);
  });
}

$("toggleMembers").addEventListener("click", () => {
  membersVisible = !membersVisible;
  $("membersPanel").classList.toggle("visible", membersVisible);
});

/* =====================================================
   AMIGOS
===================================================== */

$("addFriendForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = $("friendUsername").value.trim();

  const { data: profile, error } = await supabaseClient
    .from("profiles")
    .select("id, username")
    .ilike("username", username)
    .maybeSingle();

  if (error || !profile) {
    showToast("Usuário não encontrado.");
    return;
  }

  if (profile.id === currentUser.id) {
    showToast("Você não pode adicionar a si mesmo.");
    return;
  }

  const { data: existing, error: existingError } = await supabaseClient
    .from("zaven_friendships")
    .select("id, status")
    .or(
      `and(requester_id.eq.${currentUser.id},receiver_id.eq.${profile.id}),and(requester_id.eq.${profile.id},receiver_id.eq.${currentUser.id})`
    )
    .maybeSingle();

  if (existingError) {
    showToast("Erro ao verificar amizade: " + existingError.message);
    return;
  }

  if (existing) {
    showToast("Já existe uma solicitação ou amizade.");
    return;
  }

  const { error: insertError } = await supabaseClient
    .from("zaven_friendships")
    .insert({
      requester_id: currentUser.id,
      receiver_id: profile.id,
      status: "pending"
    });

  if (insertError) {
    showToast("Erro ao enviar solicitação: " + insertError.message);
    return;
  }

  $("friendUsername").value = "";
  showToast("Solicitação enviada.");
});

async function loadFriends() {
  const { data, error } = await supabaseClient
    .from("zaven_friendships")
    .select("*")
    .eq("status", "accepted")
    .or(
      `requester_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`
    );

  if (error) {
    showToast("Erro ao carregar amigos: " + error.message);
    return;
  }

  $("friendsList").replaceChildren();

  for (const friendship of data || []) {
    const friendId = friendship.requester_id === currentUser.id
      ? friendship.receiver_id
      : friendship.requester_id;

    const { data: profile } = await supabaseClient
      .from("profiles")
      .select("id, username")
      .eq("id", friendId)
      .maybeSingle();

    if (!profile) continue;

    const row = makeElement("div", "friend-row");

    row.append(
      makeElement("div", "avatar", initials(profile.username)),
      makeElement("strong", "", profile.username || "Usuário")
    );

    const actions = makeElement("div", "friend-actions");
    const messageButton = makeElement("button", "", "Mensagem");

    messageButton.addEventListener("click", () => {
      openDirectMessage(profile);
    });

    actions.appendChild(messageButton);
    row.appendChild(actions);

    $("friendsList").appendChild(row);
  }
}

async function loadFriendRequests() {
  const { data, error } = await supabaseClient
    .from("zaven_friendships")
    .select("*")
    .eq("receiver_id", currentUser.id)
    .eq("status", "pending");

  if (error) {
    showToast("Erro ao carregar solicitações: " + error.message);
    return;
  }

  $("friendRequests").replaceChildren();

  $("friendBadge").hidden = !data?.length;
  $("friendBadge").textContent = data?.length || 0;

  for (const request of data || []) {
    const { data: profile } = await supabaseClient
      .from("profiles")
      .select("id, username")
      .eq("id", request.requester_id)
      .maybeSingle();

    const row = makeElement("div", "friend-row");

    row.append(
      makeElement("div", "avatar", initials(profile?.username)),
      makeElement("strong", "", profile?.username || "Usuário")
    );

    const actions = makeElement("div", "friend-actions");
    const accept = makeElement("button", "accept", "Aceitar");
    const reject = makeElement("button", "", "Recusar");

    accept.addEventListener("click", () => {
      respondFriendRequest(request.id, "accepted");
    });

    reject.addEventListener("click", () => {
      respondFriendRequest(request.id, "rejected");
    });

    actions.append(accept, reject);
    row.appendChild(actions);

    $("friendRequests").appendChild(row);
  }
}

async function respondFriendRequest(id, status) {
  const { error } = await supabaseClient
    .from("zaven_friendships")
    .update({ status })
    .eq("id", id)
    .eq("receiver_id", currentUser.id);

  if (error) {
    showToast("Erro ao atualizar solicitação: " + error.message);
    return;
  }

  await loadFriendRequests();
  await loadFriends();

  showToast(status === "accepted" ? "Amizade aceita!" : "Solicitação recusada.");
}

/* =====================================================
   MENSAGENS PRIVADAS
===================================================== */

async function openDirectMessage(profile) {
  currentDirectUser = profile.id;
  currentDirectProfile = profile;

  stopRealtime();
  setPage("direct");

  $("directTitle").textContent = "Conversa com " + profile.username;
  $("directMessages").replaceChildren();

  await loadDirectMessages();
  subscribeDirectMessages();
}

async function loadDirectMessages() {
  if (!currentDirectUser) return;

  const filter =
    `and(sender_id.eq.${currentUser.id},receiver_id.eq.${currentDirectUser}),` +
    `and(sender_id.eq.${currentDirectUser},receiver_id.eq.${currentUser.id})`;

  const { data, error } = await supabaseClient
    .from("zaven_direct_messages")
    .select("*")
    .or(filter)
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) {
    showToast("Erro ao carregar conversa: " + error.message);
    return;
  }

  $("directMessages").replaceChildren();

  (data || []).forEach((message) => {
    const username = message.sender_id === currentUser.id
      ? currentProfile?.username
      : currentDirectProfile?.username;

    const row = makeElement("article", "message");
    const body = makeElement("div", "message-body");
    const meta = makeElement("div", "message-meta");

    meta.append(
      makeElement("strong", "", username || "Usuário"),
      makeElement("time", "", formatDate(message.created_at))
    );

    body.append(
      meta,
      makeElement("div", "message-text", message.content)
    );

    row.append(
      makeElement("div", "avatar", initials(username)),
      body
    );

    $("directMessages").appendChild(row);
  });

  $("directMessages").scrollTop = $("directMessages").scrollHeight;
}

function subscribeDirectMessages() {
  if (!currentDirectUser) return;

  realtimeDirect = supabaseClient
    .channel("zaven-dm-" + currentUser.id + "-" + currentDirectUser)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "zaven_direct_messages"
      },
      (payload) => {
        const message = payload.new;

        const belongs =
          (message.sender_id === currentUser.id &&
            message.receiver_id === currentDirectUser) ||
          (message.sender_id === currentDirectUser &&
            message.receiver_id === currentUser.id);

        if (belongs) loadDirectMessages();
      }
    )
    .subscribe();
}

$("directForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentDirectUser) {
    showToast("Abra uma conversa primeiro.");
    return;
  }

  const content = $("directInput").value.trim();
  if (!content) return;

  const { error } = await supabaseClient
    .from("zaven_direct_messages")
    .insert({
      sender_id: currentUser.id,
      receiver_id: currentDirectUser,
      content
    });

  if (error) {
    showToast("Erro ao enviar mensagem: " + error.message);
    return;
  }

  $("directInput").value = "";
  await loadDirectMessages();
});

/* =====================================================
   NOTIFICAÇÕES
===================================================== */

async function loadNotifications() {
  const { data, error } = await supabaseClient
    .from("zaven_notifications")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return;

  $("notificationsList").replaceChildren();

  const unread = (data || []).filter((item) => !item.read).length;

  $("notificationBadge").hidden = unread === 0;
  $("notificationBadge").textContent = unread;

  if (!data?.length) {
    $("notificationsList").appendChild(
      makeElement("p", "muted", "Você não tem notificações.")
    );
    return;
  }

  data.forEach((notification) => {
    const row = makeElement("div", "notification-row");
    const content = makeElement("div", "message-body");

    content.append(
      makeElement("div", "", notification.content),
      makeElement("time", "muted", formatDate(notification.created_at))
    );

    if (!notification.read) {
      row.style.borderLeft = "3px solid var(--accent)";
    }

    row.appendChild(content);
    $("notificationsList").appendChild(row);
  });
}

function subscribeNotifications() {
  if (realtimeNotifications) {
    supabaseClient.removeChannel(realtimeNotifications);
  }

  realtimeNotifications = supabaseClient
    .channel("zaven-notifications-" + currentUser.id)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "zaven_notifications",
        filter: "user_id=eq." + currentUser.id
      },
      () => loadNotifications()
    )
    .subscribe();
}

/* =====================================================
   CONFIGURAÇÕES DO PERFIL
===================================================== */

$("settingsButton").addEventListener("click", () => {
  setPage("settings");
});

$("settingsForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = $("settingsUsername").value.trim();
  const status = $("settingsStatus").value;

  if (username.length < 3) {
    $("settingsMessage").textContent =
      "O nome precisa ter pelo menos 3 caracteres.";
    return;
  }

  $("settingsMessage").textContent = "Salvando...";

  const { data, error } = await supabaseClient
    .from("profiles")
    .update({
      username,
      status
    })
    .eq("id", currentUser.id)
    .select()
    .maybeSingle();

  if (error) {
    $("settingsMessage").textContent =
      "Não foi possível salvar: " + error.message;
    return;
  }

  if (!data) {
    $("settingsMessage").textContent =
      "Nenhum perfil foi atualizado. Verifique se existe uma linha em profiles para esta conta e se a política RLS permite a atualização.";
    return;
  }

  currentProfile = data;
  updateMyProfile();

  $("settingsMessage").textContent = "Alterações salvas com sucesso.";
  showToast("Perfil atualizado.");
});

/* =====================================================
   COMPARTILHAMENTO DE TELA LOCAL
===================================================== */

let screenStream = null;

async function startScreenShare() {
  if (!navigator.mediaDevices?.getDisplayMedia) {
    showToast("Seu navegador não oferece compartilhamento de tela.");
    return null;
  }

  try {
    screenStream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: false
    });

    screenStream.getVideoTracks()[0].addEventListener("ended", () => {
      screenStream = null;
      showToast("Compartilhamento encerrado.");
    });

    showToast("Captura de tela iniciada neste dispositivo.");
    return screenStream;
  } catch (error) {
    showToast("Compartilhamento cancelado ou não permitido.");
    return null;
  }
}

/* =====================================================
   NAVEGAÇÃO
===================================================== */

document.querySelectorAll("[data-page]").forEach((button) => {
  button.addEventListener("click", () => {
    setPage(button.dataset.page);
  });
});

/* =====================================================
   INICIALIZAÇÃO
===================================================== */

async function checkSession() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    $("authError").textContent = error.message;
    return;
  }

  if (data.session?.user) {
    currentUser = data.session.user;
    await initializeApp();
  } else {
    $("auth").hidden = false;
    $("app").hidden = true;
  }
}

checkSession();
