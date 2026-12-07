
/* =========================================
   ZAVEN — APLICAÇÃO PRINCIPAL
   Supabase Auth + Database + Realtime
========================================= */

const SUPABASE_URL = "https://ityvvbskbjskmvzvhasm.supabase.co";
const SUPABASE_KEY = "sb_publishable_446y3B93JsHRSV2Yvdz7EA_zK40q7GP";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

/* ELEMENTOS */
const $ = (id) => document.getElementById(id);

const auth = $("auth");
const app = $("app");
const authError = $("authError");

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
let currentPage = "home";
let membersVisible = true;

/* FUNÇÕES GERAIS */

function escapeText(value) {
  return String(value ?? "");
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

function showError(element, message) {
  element.textContent = message || "";
}

function initials(name) {
  return escapeText(name).trim().charAt(0).toUpperCase() || "?";
}

function formatDate(date) {
  return new Date(date).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function setPage(page) {
  currentPage = page;

  document.querySelectorAll(".page").forEach((element) => {
    element.hidden = true;
  });

  const pageMap = {
    home: "homePage",
    friends: "friendsPage",
    direct: "directPage",
    notifications: "notificationsPage",
    settings: "settingsPage"
  };

  const target = $(pageMap[page]);
  if (target) target.hidden = false;

  document.querySelectorAll("[data-page]").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  $("sidebarTitle").textContent = page === "home"
    ? (currentServer?.name || "Mensagens")
    : ({
        friends: "Amigos",
        direct: "Mensagens privadas",
        notifications: "Notificações",
        settings: "Configurações"
      }[page] || "Mensagens");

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
      makeElement("p", "muted", "Escolha um amigo para começar uma conversa.")
    );
  }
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

function openModal(title, label, hint, action) {
  $("modalTitle").textContent = title;
  $("modalLabel").textContent = label;
  $("modalInput").value = "";
  $("modalInput").placeholder = label;
  $("modalHint").textContent = hint || "";
  $("modalError").textContent = "";
  modalAction = action;
  $("modal").hidden = false;
  $("modalInput").focus();
}

function closeModal() {
  $("modal").hidden = true;
  modalAction = null;
}

/* AUTENTICAÇÃO */

$("showRegister").addEventListener("click", () => {
  $("loginBox").hidden = true;
  $("registerBox").hidden = false;
  showError(authError, "");
});

$("showLogin").addEventListener("click", () => {
  $("registerBox").hidden = true;
  $("loginBox").hidden = false;
  showError(authError, "");
});

$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  showError(authError, "");

  const email = $("loginEmail").value.trim();
  const password = $("loginPassword").value;

  const { error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    showError(authError, error.message);
  }
});

$("registerForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  showError(authError, "");

  const username = $("registerName").value.trim();
  const email = $("registerEmail").value.trim();
  const password = $("registerPassword").value;

  if (username.length < 3) {
    showError(authError, "O nome precisa ter pelo menos 3 caracteres.");
    return;
  }

  const { error } = await supabaseClient.auth.signUp({
    email,
    password,
    options: {
      data: { username }
    }
  });

  if (error) {
    showError(authError, error.message);
    return;
  }

  showError(
    authError,
    "Conta criada! Se o Supabase solicitar confirmação, verifique seu e-mail."
  );
});

$("logout").addEventListener("click", async () => {
  stopRealtime();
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
    app.hidden = true;
    auth.hidden = false;
  }

  if (session?.user) {
    currentUser = session.user;
    setTimeout(initializeApp, 0);
  }
});

/* INICIALIZAÇÃO */

async function initializeApp() {
  if (!currentUser) return;

  auth.hidden = true;
  app.hidden = false;

  await loadProfile();
  await loadServers();
  await loadNotifications();
  subscribeNotifications();

  setPage("home");
}

async function loadProfile() {
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("id", currentUser.id)
    .maybeSingle();

  if (error) {
    showToast("Não foi possível carregar seu perfil.");
    return;
  }

  currentProfile = data || {
    id: currentUser.id,
    username: currentUser.user_metadata?.username || "Usuário",
    status: "Online"
  };

  updateMyProfile();
}

function updateMyProfile() {
  const username = currentProfile?.username || "Usuário";

  $("myUsername").textContent = username;
  $("myAvatar").textContent = initials(username);
  $("myStatus").textContent = currentProfile?.status || "Online";
}

/* SERVIDORES */

async function loadServers() {
  const { data: memberships, error } = await supabaseClient
    .from("zaven_members")
    .select("server_id")
    .eq("user_id", currentUser.id);

  if (error) {
    showToast("Erro ao carregar seus servidores.");
    return;
  }

  const serverIds = [...new Set((memberships || []).map((item) => item.server_id))];

  $("serverList").replaceChildren();

  if (!serverIds.length) {
    currentServer = null;
    $("serverNavigation").hidden = true;
    $("welcomePanel").hidden = false;
    $("messageForm").hidden = true;
    $("messages").replaceChildren();
    $("channelTitle").textContent = "início";
    $("serverSubtitle").textContent = "";
    $("memberList").replaceChildren();
    return;
  }

  const { data: servers, error: serverError } = await supabaseClient
    .from("zaven_servers")
    .select("*")
    .in("id", serverIds)
    .order("created_at", { ascending: true });

  if (serverError) {
    showToast("Não foi possível listar os servidores.");
    return;
  }

  (servers || []).forEach((server) => {
    const button = makeElement("button", "server-icon", initials(server.name));
    button.title = server.name;
    button.classList.toggle("active", currentServer?.id === server.id);

    button.addEventListener("click", () => selectServer(server));
    $("serverList").appendChild(button);
  });

  if (currentServer && servers?.some((server) => server.id === currentServer.id)) {
    currentServer = servers.find((server) => server.id === currentServer.id);
  } else {
    currentServer = servers?.[0] || null;
  }

  if (currentServer) {
    await selectServer(currentServer);
  }
}

async function selectServer(server) {
  currentServer = server;
  currentChannel = null;
  currentDirectUser = null;

  stopRealtime();

  document.querySelectorAll(".server-icon").forEach((button) => {
    button.classList.toggle(
      "active",
      button.title === server.name
    );
  });

  $("serverNavigation").hidden = false;
  $("welcomePanel").hidden = true;
  $("messageForm").hidden = true;
  $("sidebarTitle").textContent = server.name;
  $("serverSubtitle").textContent = " / " + server.name;
  $("channelTitle").textContent = "selecione-um-canal";

  await loadChannels();
  await loadMembers();
  setPage("home");
}

$("createServer").addEventListener("click", () => {
  openModal(
    "Criar servidor",
    "Nome do servidor",
    "Escolha um nome para sua comunidade.",
    createServer
  );
});

async function createServer(name) {
  const inviteCode = crypto.randomUUID().replaceAll("-", "").slice(0, 10);

  const { data: server, error } = await supabaseClient
    .from("zaven_servers")
    .insert({
      name,
      owner_id: currentUser.id,
      invite_code: inviteCode
    })
    .select()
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
    showToast("Servidor criado, mas não foi possível adicionar sua conta.");
    throw memberError;
  }

  closeModal();
  showToast("Servidor criado! Convite: " + inviteCode);
  await loadServers();
}

/* ENTRAR EM SERVIDOR */

$("joinServer").addEventListener("click", () => {
  openModal(
    "Entrar em servidor",
    "Código de convite",
    "Cole o código de convite recebido.",
    joinServer
  );
});

async function joinServer(code) {
  const { data: server, error } = await supabaseClient
    .from("zaven_servers")
    .select("*")
    .eq("invite_code", code.trim())
    .maybeSingle();

  if (error || !server) {
    throw new Error("Convite não encontrado.");
  }

  const { error: memberError } = await supabaseClient
    .from("zaven_members")
    .insert({
      server_id: server.id,
      user_id: currentUser.id,
      role: "member"
    });

  if (memberError && !String(memberError.code).includes("23505")) {
    throw memberError;
  }

  closeModal();
  showToast("Você entrou no servidor!");
  await loadServers();
}

/* CANAIS */

async function loadChannels() {
  if (!currentServer) return;

  const { data, error } = await supabaseClient
    .from("zaven_channels")
    .select("*")
    .eq("server_id", currentServer.id)
    .order("created_at", { ascending: true });

  if (error) {
    showToast("Erro ao carregar canais.");
    return;
  }

  $("textChannels").replaceChildren();
  $("voiceChannels").replaceChildren();

  (data || []).forEach((channel) => {
    const isVoice = channel.type === "voice";
    const button = makeElement(
      "button",
      "channel-item" + (currentChannel?.id === channel.id ? " active" : "")
    );

    const symbol = makeElement("span", "hash", isVoice ? "◖" : "#");
    const name = makeElement("span", "", channel.name);

    button.append(symbol, name);

    button.addEventListener("click", () => {
      if (isVoice) {
        showToast("Canal de voz: chamadas ainda não estão conectadas.");
        return;
      }
      selectChannel(channel);
    });

    (isVoice ? $("voiceChannels") : $("textChannels")).appendChild(button);
  });

  if (!currentChannel) {
    const firstTextChannel = (data || []).find((channel) => channel.type === "text");
    if (firstTextChannel) await selectChannel(firstTextChannel);
  }
}

$("createTextChannel").addEventListener("click", () => {
  if (!currentServer) return showToast("Selecione um servidor primeiro.");

  openModal(
    "Criar canal de texto",
    "Nome do canal",
    "Exemplo: geral, novidades ou programação.",
    (name) => createChannel(name, "text")
  );
});

$("createVoiceChannel").addEventListener("click", () => {
  if (!currentServer) return showToast("Selecione um servidor primeiro.");

  openModal(
    "Criar canal de voz",
    "Nome do canal",
    "Exemplo: conversa ou reunião.",
    (name) => createChannel(name, "voice")
  );
});

async function createChannel(name, type) {
  if (!currentServer) throw new Error("Selecione um servidor.");

  const { error } = await supabaseClient
    .from("zaven_channels")
    .insert({
      server_id: currentServer.id,
      name: name.trim().toLowerCase().replace(/\s+/g, "-"),
      type
    });

  if (error) throw error;

  closeModal();
  showToast("Canal criado.");
  await loadChannels();
}

async function selectChannel(channel) {
  currentChannel = channel;
  currentDirectUser = null;

  stopRealtime();

  $("channelTitle").textContent = channel.name;
  $("messageForm").hidden = false;
  $("welcomePanel").hidden = true;

  $("messages").replaceChildren();
  $("messageInput").placeholder = "Enviar mensagem em #" + channel.name;

  await loadMessages();
  subscribeMessages();

  document.querySelectorAll(".channel-item").forEach((button) => {
    button.classList.toggle(
      "active",
      button.textContent.trim().endsWith(channel.name)
    );
  });
}

/* MENSAGENS DO SERVIDOR */

async function loadMessages() {
  if (!currentChannel) return;

  const { data, error } = await supabaseClient
    .from("zaven_messages")
    .select("*")
    .eq("channel_id", currentChannel.id)
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) {
    showToast("Não foi possível carregar as mensagens.");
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
    .channel("zaven-channel-" + currentChannel.id)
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
  const name = makeElement("strong", "", username);
  const date = makeElement("time", "", formatDate(message.created_at));
  const text = makeElement("div", "message-text", message.content || "");

  meta.append(name, date);
  body.append(meta, text);

  if (message.attachment_url) {
    const fileLink = makeElement("a", "message-file", message.attachment_name || "Abrir anexo");
    fileLink.href = "#";
    fileLink.addEventListener("click", async (event) => {
      event.preventDefault();

      const { data, error } = await supabaseClient.storage
        .from("zaven-files")
        .createSignedUrl(message.attachment_url, 60 * 10);

      if (error || !data?.signedUrl) {
        showToast("Não foi possível abrir o arquivo.");
        return;
      }

      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    });
    body.appendChild(fileLink);
  }

  const actions = makeElement("div", "message-actions");
  const reactButton = makeElement("button", "", "👍 Reagir");
  reactButton.addEventListener("click", () => reactToMessage(message.id, "👍"));
  actions.appendChild(reactButton);

  if (message.user_id === currentUser.id) {
    const deleteButton = makeElement("button", "", "Excluir");
    deleteButton.addEventListener("click", () => deleteMessage(message.id));
    actions.appendChild(deleteButton);
  }

  body.appendChild(actions);
  container.append(avatar, body);
  $("messages").appendChild(container);
}

function scrollMessages() {
  const messages = $("messages");
  messages.scrollTop = messages.scrollHeight;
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
        .upload(attachmentPath, file, {
          upsert: false
        });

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
    showToast(error.message || "Erro ao enviar mensagem.");
  }
});

async function deleteMessage(messageId) {
  if (!confirm("Deseja excluir esta mensagem?")) return;

  const { error } = await supabaseClient
    .from("zaven_messages")
    .delete()
    .eq("id", messageId)
    .eq("user_id", currentUser.id);

  if (error) {
    showToast("Não foi possível excluir.");
    return;
  }

  await loadMessages();
}

async function reactToMessage(messageId, emoji) {
  const { error } = await supabaseClient
    .from("zaven_reactions")
    .insert({
      message_id: messageId,
      user_id: currentUser.id,
      emoji
    });

  if (error) {
    showToast("Não foi possível registrar a reação.");
    return;
  }

  showToast("Reação adicionada: " + emoji);
}

/* MEMBROS DO SERVIDOR */

async function loadMembers() {
  if (!currentServer) return;

  const { data: members, error } = await supabaseClient
    .from("zaven_members")
    .select("user_id")
    .eq("server_id", currentServer.id);

  if (error) {
    showToast("Erro ao carregar membros.");
    return;
  }

  $("memberList").replaceChildren();

  const ids = [...new Set((members || []).map((member) => member.user_id))];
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

/* AMIGOS */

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
    showToast("Você não pode adicionar sua própria conta.");
    return;
  }

  const { data: existing } = await supabaseClient
    .from("zaven_friendships")
    .select("id, status")
    .or(
      `and(requester_id.eq.${currentUser.id},receiver_id.eq.${profile.id}),and(requester_id.eq.${profile.id},receiver_id.eq.${currentUser.id})`
    )
    .maybeSingle();

  if (existing) {
    showToast("Já existe uma solicitação ou amizade com essa pessoa.");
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
    showToast("Não foi possível enviar a solicitação.");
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
    showToast("Erro ao carregar amigos.");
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
    showToast("Erro ao carregar solicitações.");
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

    accept.addEventListener("click", () => respondFriendRequest(request.id, "accepted"));
    reject.addEventListener("click", () => respondFriendRequest(request.id, "rejected"));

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
    showToast("Não foi possível atualizar a solicitação.");
    return;
  }

  await loadFriendRequests();
  await loadFriends();
  showToast(status === "accepted" ? "Amizade aceita!" : "Solicitação recusada.");
}

/* MENSAGENS PRIVADAS */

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

  const filter = `and(sender_id.eq.${currentUser.id},receiver_id.eq.${currentDirectUser}),and(sender_id.eq.${currentDirectUser},receiver_id.eq.${currentUser.id})`;

  const { data, error } = await supabaseClient
    .from("zaven_direct_messages")
    .select("*")
    .or(filter)
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) {
    showToast("Não foi possível carregar a conversa.");
    return;
  }

  $("directMessages").replaceChildren();

  (data || []).forEach((message) => {
    const row = makeElement("article", "message");
    const name = message.sender_id === currentUser.id
      ? currentProfile?.username
      : currentDirectProfile?.username;

    const body = makeElement("div", "message-body");
    const meta = makeElement("div", "message-meta");
    meta.append(
      makeElement("strong", "", name || "Usuário"),
      makeElement("time", "", formatDate(message.created_at))
    );

    body.append(meta, makeElement("div", "message-text", message.content));
    row.append(makeElement("div", "avatar", initials(name)), body);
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
        const belongsToConversation =
          (message.sender_id === currentUser.id && message.receiver_id === currentDirectUser) ||
          (message.sender_id === currentDirectUser && message.receiver_id === currentUser.id);

        if (belongsToConversation) loadDirectMessages();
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
    showToast("Não foi possível enviar a mensagem.");
    return;
  }

  $("directInput").value = "";
  await loadDirectMessages();
});

/* NOTIFICAÇÕES */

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
      loadNotifications
    )
    .subscribe();
}

/* CONFIGURAÇÕES */

$("settingsButton").addEventListener("click", () => setPage("settings"));

$("settingsForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = $("settingsUsername").value.trim();
  const status = $("settingsStatus").value;

  if (username.length < 3) {
    $("settingsMessage").textContent = "Use pelo menos 3 caracteres.";
    return;
  }

  const { error } = await supabaseClient
    .from("profiles")
    .update({ username, status })
    .eq("id", currentUser.id);

  if (error) {
    $("settingsMessage").textContent = "Não foi possível salvar: " + error.message;
    return;
  }

  currentProfile.username = username;
  currentProfile.status = status;
  updateMyProfile();

  $("settingsMessage").textContent = "Alterações salvas.";
  showToast("Perfil atualizado.");
});

/* COMPARTILHAMENTO DE TELA — CAPTURA LOCAL */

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
      showToast("Compartilhamento de tela encerrado.");
    });

    showToast("Captura de tela iniciada neste dispositivo.");
    return screenStream;
  } catch {
    showToast("Compartilhamento cancelado ou não permitido.");
    return null;
  }
}

/* NAVEGAÇÃO */

document.querySelectorAll("[data-page]").forEach((button) => {
  button.addEventListener("click", () => {
    setPage(button.dataset.page);
  });
});

$("sidebarMenu").addEventListener("click", () => {
  if (!currentServer) {
    showToast("Selecione ou crie um servidor.");
    return;
  }

  const invite = currentServer.invite_code;
  showToast("Código de convite: " + invite);
});

$("closeModal").addEventListener("click", closeModal);

$("modal").addEventListener("click", (event) => {
  if (event.target === $("modal")) closeModal();
});

$("modalForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!modalAction) return;

  const value = $("modalInput").value.trim();
  if (!value) return;

  $("modalError").textContent = "";

  try {
    await modalAction(value);
  } catch (error) {
    $("modalError").textContent = error.message || "Ocorreu um erro.";
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeModal();
});

/* INÍCIO DA SESSÃO */

async function checkSession() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    showError(authError, error.message);
    return;
  }

  if (data.session?.user) {
    currentUser = data.session.user;
    await initializeApp();
  } else {
    auth.hidden = false;
    app.hidden = true;
  }
}

checkSession();
