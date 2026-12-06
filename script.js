
const SUPABASE_URL = "https://ityvvbskbjskmvzvhasm.supabase.co";
const SUPABASE_KEY = "sb_publishable_446y3B93JsHRSV2Yvdz7EA_zK40q7GP";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = id => document.getElementById(id);

let user = null;
let profile = null;
let currentServer = null;
let currentChannel = null;
let realtimeChannel = null;

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[c]);
}

function showError(message) {
  $("authError").textContent = message;
}

function openModal(title, fields, callback) {
  $("modalTitle").textContent = title;
  $("modalContent").innerHTML = fields.map(field => `
    <input
      id="modal_${field.id}"
      placeholder="${escapeHTML(field.placeholder)}"
      ${field.required === false ? "" : "required"}
      ${field.type === "select" ? "" : `type="${field.type || "text"}"`}
    >
  `).join("");

  if (fields.some(f => f.type === "select")) {
    $("modalContent").innerHTML = fields.map(field => {
      if (field.type !== "select") {
        return `<input id="modal_${field.id}" placeholder="${escapeHTML(field.placeholder)}">`;
      }

      return `<select id="modal_${field.id}">
        ${field.options.map(option =>
          `<option value="${escapeHTML(option.value)}">${escapeHTML(option.label)}</option>`
        ).join("")}
      </select>`;
    }).join("");
  }

  $("modalSubmit").onclick = async event => {
    event.preventDefault();
    const values = {};

    for (const field of fields) {
      values[field.id] = $("modal_" + field.id).value.trim();
      if (field.required !== false && !values[field.id]) return;
    }

    try {
      await callback(values);
      $("modal").close();
    } catch (error) {
      alert(error.message);
    }
  };

  $("modal").showModal();
}

function setAuthMode(register) {
  $("loginForm").classList.toggle("hidden", register);
  $("registerForm").classList.toggle("hidden", !register);
  $("authSubtitle").textContent = register
    ? "Crie sua conta ZAVEN"
    : "Entre na sua conta";
  $("switchAuth").textContent = register
    ? "Já tem conta? Entrar"
    : "Não tem conta? Criar conta";
  showError("");
}

$("switchAuth").addEventListener("click", () => {
  setAuthMode(!$("registerForm").classList.contains("hidden"));
});

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const { data, error } = await db.auth.signInWithPassword({
    email: $("loginEmail").value.trim(),
    password: $("loginPassword").value
  });

  if (error) return showError(error.message);
  await startApp(data.user);
});

$("registerForm").addEventListener("submit", async event => {
  event.preventDefault();

  const username = $("registerName").value.trim();
  const email = $("registerEmail").value.trim();
  const password = $("registerPassword").value;

  if (!/^[a-zA-Z0-9_.]{3,24}$/.test(username)) {
    return showError("Nome de usuário inválido. Use letras, números, ponto ou _.");
  }

  const { data, error } = await db.auth.signUp({
    email,
    password,
    options: { data: { username } }
  });

  if (error) return showError(error.message);

  if (data.session && data.user) {
    await startApp(data.user);
  } else {
    $("loginEmail").value = email;
    setAuthMode(false);
    showError("Conta criada. Confirme seu e-mail antes de entrar.");
  }
});

async function startApp(authUser) {
  user = authUser;

  const { data, error } = await db
    .from("profiles")
    .select("id, username")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    showError("Erro ao carregar perfil: " + error.message);
    return;
  }

  profile = data || {
    id: user.id,
    username: user.user_metadata?.username || user.email.split("@")[0]
  };

  $("myName").textContent = profile.username;
  $("myAvatar").textContent = profile.username.charAt(0).toUpperCase();

  $("auth").classList.add("hidden");
  $("app").classList.remove("hidden");

  await loadServers();
}

$("logout").addEventListener("click", async () => {
  if (realtimeChannel) await db.removeChannel(realtimeChannel);
  await db.auth.signOut();
  location.reload();
});

async function loadServers() {
  const { data, error } = await db
    .from("zaven_members")
    .select("server_id, zaven_servers(id, name)")
    .eq("user_id", user.id);

  if (error) {
    alert("Erro ao carregar servidores: " + error.message);
    return;
  }

  $("serverList").innerHTML = "";

  for (const item of data || []) {
    const server = item.zaven_servers;
    if (!server) continue;

    const button = document.createElement("button");
    button.className = "server-button" +
      (currentServer?.id === server.id ? " selected" : "");
    button.title = server.name;
    button.textContent = server.name.charAt(0).toUpperCase();
    button.addEventListener("click", () => selectServer(server));

    $("serverList").appendChild(button);
  }
}

$("createServer").addEventListener("click", () => {
  openModal("Criar servidor", [
    { id: "name", placeholder: "Nome do servidor" }
  ], async values => {
    const { data: server, error } = await db
      .from("zaven_servers")
      .insert({ name: values.name, owner_id: user.id })
      .select()
      .single();

    if (error) throw error;

    const { error: memberError } = await db
      .from("zaven_members")
      .insert({
        server_id: server.id,
        user_id: user.id,
        role: "owner"
      });

    if (memberError) throw memberError;

    await loadServers();
    await selectServer(server);
  });
});

$("joinServer").addEventListener("click", () => {
  openModal("Entrar em servidor", [
    { id: "invite", placeholder: "Código de convite" }
  ], async values => {
    const { data: server, error } = await db
      .from("zaven_servers")
      .select("*")
      .eq("invite_code", values.invite)
      .single();

    if (error || !server) throw new Error("Convite não encontrado.");

    const { error: joinError } = await db
      .from("zaven_members")
      .insert({
        server_id: server.id,
        user_id: user.id,
        role: "member"
      });

    if (joinError) throw joinError;

    await loadServers();
    await selectServer(server);
  });
});

async function selectServer(server) {
  currentServer = server;
  currentChannel = null;

  $("serverName").textContent = server.name;
  $("channelName").textContent = "Selecione um canal";
  $("messages").classList.add("hidden");
  $("messageForm").classList.add("hidden");
  $("welcome").classList.remove("hidden");

  await loadChannels();
  await loadMembers();
  await loadServers();
}

async function loadChannels() {
  const { data, error } = await db
    .from("zaven_channels")
    .select("*")
    .eq("server_id", currentServer.id)
    .order("created_at");

  if (error) {
    alert(error.message);
    return;
  }

  $("textChannels").innerHTML = "";
  $("voiceChannels").innerHTML = "";

  for (const channel of data || []) {
    const button = document.createElement("button");
    button.className = "channel-button";
    button.textContent = (channel.type === "voice" ? "◖ " : "# ") + channel.name;

    button.addEventListener("click", () => {
      if (channel.type === "voice") {
        alert("O canal de voz está criado. A conexão WebRTC ainda precisa ser configurada.");
      } else {
        selectChannel(channel);
      }
    });

    (channel.type === "voice" ? $("voiceChannels") : $("textChannels"))
      .appendChild(button);
  }
}

$("createChannel").addEventListener("click", () => {
  if (!currentServer) return alert("Selecione um servidor primeiro.");

  openModal("Criar canal", [
    { id: "name", placeholder: "Nome do canal" },
    {
      id: "type",
      type: "select",
      options: [
        { value: "text", label: "Canal de texto" },
        { value: "voice", label: "Canal de voz" }
      ]
    }
  ], async values => {
    const { error } = await db.from("zaven_channels").insert({
      server_id: currentServer.id,
      name: values.name.toLowerCase().replace(/\s+/g, "-"),
      type: values.type
    });

    if (error) throw error;
    await loadChannels();
  });
});

async function selectChannel(channel) {
  currentChannel = channel;

  $("channelName").textContent = channel.name;
  $("welcome").classList.add("hidden");
  $("messages").classList.remove("hidden");
  $("messageForm").classList.remove("hidden");

  document.querySelectorAll(".channel-button").forEach(button => {
    button.classList.toggle("active",
      button.textContent.trim().endsWith(channel.name));
  });

  if (realtimeChannel) {
    await db.removeChannel(realtimeChannel);
  }

  await loadMessages();

  realtimeChannel = db.channel("zaven-channel-" + channel.id)
    .on("postgres_changes", {
      event: "INSERT",
      schema: "public",
      table: "zaven_messages",
      filter: "channel_id=eq." + channel.id
    }, () => loadMessages())
    .subscribe();
}

async function loadMessages() {
  if (!currentChannel) return;

  const { data, error } = await db
    .from("zaven_messages")
    .select("id, user_id, content, attachment_url, attachment_name, created_at")
    .eq("channel_id", currentChannel.id)
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) {
    $("messages").textContent = "Erro: " + error.message;
    return;
  }

  const ids = [...new Set((data || []).map(message => message.user_id))];

  let profiles = [];
  if (ids.length) {
    const result = await db.from("profiles")
      .select("id, username")
      .in("id", ids);

    if (!result.error) profiles = result.data || [];
  }

  $("messages").innerHTML = "";

  for (const message of data || []) {
    const sender = profiles.find(p => p.id === message.user_id);
    const name = sender?.username || "Usuário";

    const article = document.createElement("article");
    article.className = "message";

    const body = document.createElement("div");
    body.className = "message-body";

    const meta = document.createElement("div");
    meta.className = "message-meta";

    const time = new Date(message.created_at).toLocaleString("pt-BR");

    meta.textContent = name + " ";
    const date = document.createElement("time");
    date.textContent = time;
    meta.appendChild(date);

    const content = document.createElement("div");
    content.className = "message-content";
    content.textContent = message.content;

    body.append(meta, content);

    if (message.attachment_url) {
      const file = document.createElement("a");
      file.href = message.attachment_url;
      file.target = "_blank";
      file.rel = "noopener noreferrer";
      file.textContent = "📎 " + (message.attachment_name || "Abrir anexo");
      body.appendChild(file);
    }

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = name.charAt(0).toUpperCase();

    article.append(avatar, body);
    $("messages").appendChild(article);
  }

  $("messages").scrollTop = $("messages").scrollHeight;
}

$("messageForm").addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentChannel) return;

  const content = $("messageInput").value.trim();
  const file = $("attachment").files[0];

  if (!content && !file) return;

  let attachmentUrl = null;
  let attachmentName = null;

  try {
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        throw new Error("O arquivo deve ter no máximo 10 MB.");
      }

      const path = user.id + "/" + crypto.randomUUID() + "-" +
        file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

      const { error: uploadError } = await db.storage
        .from("zaven-files")
        .upload(path, file);

      if (uploadError) throw uploadError;

      const { data: signed, error: signedError } = await db.storage
        .from("zaven-files")
        .createSignedUrl(path, 60 * 60 * 24);

      if (signedError) throw signedError;

      attachmentUrl = signed.signedUrl;
      attachmentName = file.name;
    }

    const { error } = await db.from("zaven_messages").insert({
      channel_id: currentChannel.id,
      user_id: user.id,
      content,
      attachment_url: attachmentUrl,
      attachment_name: attachmentName
    });

    if (error) throw error;

    $("messageInput").value = "";
    $("attachment").value = "";
    await loadMessages();
  } catch (error) {
    alert("Não foi possível enviar: " + error.message);
  }
});

async function loadMembers() {
  if (!currentServer) return;

  const { data, error } = await db
    .from("zaven_members")
    .select("user_id")
    .eq("server_id", currentServer.id);

  if (error) {
    $("memberList").textContent = error.message;
    return;
  }

  const ids = (data || []).map(item => item.user_id);
  $("memberList").innerHTML = "";

  if (!ids.length) return;

  const { data: people, error: profileError } = await db
    .from("profiles")
    .select("id, username")
    .in("id", ids);

  if (profileError) {
    $("memberList").textContent = profileError.message;
    return;
  }

  for (const person of people || []) {
    const member = document.createElement("div");
    member.className = "member";

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = person.username.charAt(0).toUpperCase();

    const name = document.createElement("span");
    name.textContent = person.username;

    member.append(avatar, name);
    $("memberList").appendChild(member);
  }
}

$("toggleMembers").addEventListener("click", () => {
  $("membersPanel").classList.toggle("hidden");
});

async function initialize() {
  const { data, error } = await db.auth.getSession();

  if (error) {
    showError(error.message);
    return;
  }

  if (data.session?.user) {
    await startApp(data.session.user);
  }
}

initialize();
