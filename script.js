```javascript
const SUPABASE_URL = "https://ityvvbskbjskmvzvhasm.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_446y3B93JsHRSV2Yvdz7EA_zK40q7GP";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentUser = null;
let selectedFile = null;
let selectedRecipient = null;
let messageSubscription = null;
let mediaRecorder = null;
let recordedChunks = [];
let recordedStream = null;

const $ = id => document.getElementById(id);

function showMessage(message) {
  $("authMessage").textContent = message;
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function safeTextWithHashtags(value = "") {
  return escapeHTML(value).replace(
    /#([\p{L}\p{N}_]+)/gu,
    '<span class="hashtag">#$1</span>'
  ).replace(/\n/g, "<br>");
}

function switchPage(page) {
  document.querySelectorAll(".page").forEach(item => item.classList.add("hidden"));
  document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));

  const pageElement = $(page + "Page");
  if (pageElement) pageElement.classList.remove("hidden");

  const button = document.querySelector(`[data-page="${page}"]`);
  if (button) button.classList.add("active");

  const titles = {
    home: "Início",
    explore: "Explorar",
    videos: "Vídeos",
    messages: "Mensagens",
    profile: "Meu perfil",
    create: "Criar publicação"
  };

  $("pageTitle").textContent = titles[page] || "ZAVEN";

  if (page === "profile") loadProfile();
  if (page === "videos") loadVideos();
  if (page === "messages") loadConversations();
}

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => switchPage(button.dataset.page));
});

async function ensureProfile(user, username = "") {
  const { data, error } = await db
    .from("profiles")
    .select("id, username, bio")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw error;
  if (data) return data;

  const chosenName = username ||
    user.user_metadata?.username ||
    user.email?.split("@")[0] ||
    "usuario";

  const { data: created, error: insertError } = await db
    .from("profiles")
    .insert({
      id: user.id,
      username: chosenName,
      bio: ""
    })
    .select()
    .single();

  if (insertError) throw insertError;
  return created;
}

async function enterApp(user) {
  currentUser = user;

  try {
    const profile = await ensureProfile(user);
    $("currentUsername").textContent = "@" + profile.username;
    $("profileName").textContent = "@" + profile.username;
    $("profileAvatar").textContent = profile.username.charAt(0).toUpperCase();
    $("authScreen").classList.add("hidden");
    $("app").classList.remove("hidden");
    await loadFeed();
  } catch (error) {
    showMessage("Erro ao carregar perfil: " + error.message);
  }
}

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const email = $("loginEmail").value.trim();
  const password = $("loginPassword").value;

  const { data, error } = await db.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    showMessage(error.message);
    return;
  }

  await enterApp(data.user);
});

$("registerForm").addEventListener("submit", async event => {
  event.preventDefault();

  const username = $("registerUsername").value.trim();
  const email = $("registerEmail").value.trim();
  const password = $("registerPassword").value;

  if (!/^[a-zA-Z0-9_.]{3,24}$/.test(username)) {
    showMessage("Use de 3 a 24 caracteres no usuário: letras, números, _ ou .");
    return;
  }

  const { data, error } = await db.auth.signUp({
    email,
    password,
    options: {
      data: { username }
    }
  });

  if (error) {
    showMessage(error.message);
    return;
  }

  if (data.session && data.user) {
    try {
      await ensureProfile(data.user, username);
      await enterApp(data.user);
    } catch (profileError) {
      showMessage(profileError.message);
    }
  } else {
    $("loginEmail").value = email;
    showMessage("Conta criada! Confirme seu e-mail e depois entre.");
  }
});

$("logoutBtn").addEventListener("click", async () => {
  await db.auth.signOut();
  currentUser = null;
  $("app").classList.add("hidden");
  $("authScreen").classList.remove("hidden");
});

$("goHomeCreate").addEventListener("click", () => switchPage("home"));

$("mediaFile").addEventListener("change", event => {
  selectedFile = event.target.files[0] || null;
  showPreview(selectedFile);
});

function showPreview(file) {
  const preview = $("mediaPreview");
  preview.innerHTML = "";

  if (!file) return;

  const url = URL.createObjectURL(file);
  const element = document.createElement(
    file.type.startsWith("video/") ? "video" : "img"
  );

  element.src = url;
  if (element.tagName === "VIDEO") {
    element.controls = true;
  }

  preview.appendChild(element);
}

$("recordBtn").addEventListener("click", async () => {
  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
    $("recordBtn").textContent = "● Gravar vídeo";
    $("recordStatus").textContent = "Finalizando gravação...";
    return;
  }

  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    $("recordStatus").textContent = "Seu navegador não oferece suporte à gravação.";
    return;
  }

  try {
    recordedStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    });

    recordedChunks = [];

    const options = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? { mimeType: "video/webm;codecs=vp9" }
      : { mimeType: "video/webm" };

    mediaRecorder = new MediaRecorder(recordedStream, options);

    mediaRecorder.ondataavailable = event => {
      if (event.data.size > 0) recordedChunks.push(event.data);
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: "video/webm" });
      selectedFile = new File([blob], "zaven-video.webm", {
        type: "video/webm"
      });

      $("mediaFile").value = "";
      showPreview(selectedFile);
      $("recordStatus").textContent = "Vídeo gravado! Agora você pode publicar.";
      recordedStream.getTracks().forEach(track => track.stop());
      recordedStream = null;
    };

    mediaRecorder.start();
    $("recordBtn").textContent = "■ Parar gravação";
    $("recordStatus").textContent = "Gravando... Clique novamente para parar.";
  } catch (error) {
    $("recordStatus").textContent = "Não foi possível acessar a câmera: " + error.message;
  }
});

async function uploadMedia(file) {
  const extension = file.name.split(".").pop().toLowerCase();
  const path = `${currentUser.id}/${crypto.randomUUID()}.${extension}`;

  const { error } = await db.storage
    .from("publicacoes")
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false
    });

  if (error) throw error;

  const { data } = db.storage
    .from("publicacoes")
    .getPublicUrl(path);

  return data.publicUrl;
}

$("publishBtn").addEventListener("click", async () => {
  if (!currentUser) return;

  const content = $("postText").value.trim();

  if (!content && !selectedFile) {
    alert("Escreva algo ou selecione um arquivo.");
    return;
  }

  $("publishBtn").disabled = true;
  $("publishBtn").textContent = "Publicando...";

  try {
    let mediaUrl = null;
    let mediaType = null;

    if (selectedFile) {
      mediaUrl = await uploadMedia(selectedFile);
      mediaType = selectedFile.type.startsWith("video/") ? "video" : "image";
    }

    const { error } = await db.from("posts").insert({
      user_id: currentUser.id,
      content,
      image_url: mediaUrl
    });

    if (error) throw error;

    $("postText").value = "";
    $("mediaFile").value = "";
    $("mediaPreview").innerHTML = "";
    $("recordStatus").textContent = mediaType
      ? "Publicação enviada!"
      : "Publicação criada!";

    selectedFile = null;
    await loadFeed();
  } catch (error) {
    alert("Não foi possível publicar: " + error.message);
  } finally {
    $("publishBtn").disabled = false;
    $("publishBtn").textContent = "Publicar";
  }
});

async function getProfiles(userIds) {
  if (!userIds.length) return {};

  const { data, error } = await db
    .from("profiles")
    .select("id, username")
    .in("id", userIds);

  if (error) throw error;

  return Object.fromEntries((data || []).map(profile => [
    profile.id,
    profile.username
  ]));
}

async function renderPosts(container, posts) {
  container.innerHTML = "";

  if (!posts.length) {
    container.innerHTML = '<div class="panel">Nenhuma publicação encontrada.</div>';
    return;
  }

  const userIds = [...new Set(posts.map(post => post.user_id))];
  const profiles = await getProfiles(userIds);

  const postIds = posts.map(post => post.id);

  const { data: likes, error: likesError } = await db
    .from("likes")
    .select("post_id, user_id")
    .in("post_id", postIds);

  if (likesError) throw likesError;

  for (const post of posts) {
    const postLikes = (likes || []).filter(like => like.post_id === post.id);
    const liked = postLikes.some(like => like.user_id === currentUser.id);
    const username = profiles[post.user_id] || "Usuário";

    const article = document.createElement("article");
    article.className = "post-card";

    const mediaUrl = post.image_url || post.media_url || "";
    const isVideo = /\.(mp4|webm|mov)(\?|$)/i.test(mediaUrl);

    article.innerHTML = `
      <div class="post-header">
        <span class="post-author">@${escapeHTML(username)}</span>
        <span class="post-date">${new Date(post.created_at).toLocaleString("pt-BR")}</span>
      </div>
      <div class="post-text">${safeTextWithHashtags(post.content || "")}</div>
      ${mediaUrl ? (
        isVideo
          ? `<video class="post-media" src="${escapeHTML(mediaUrl)}" controls playsinline></video>`
          : `<img class="post-media" src="${escapeHTML(mediaUrl)}" alt="Publicação">`
      ) : ""}
      <div class="post-actions">
        <button class="like-button">${liked ? "♥" : "♡"} ${postLikes.length} Curtidas</button>
        ${post.user_id === currentUser.id ? '<button class="delete-button">Excluir</button>' : ""}
      </div>
    `;

    article.querySelector(".like-button").addEventListener("click", async () => {
      await toggleLike(post.id, liked);
      await loadFeed();
    });

    const deleteButton = article.querySelector(".delete-button");
    if (deleteButton) {
      deleteButton.addEventListener("click", async () => {
        if (!confirm("Deseja excluir esta publicação?")) return;

        const { error } = await db.from("posts")
          .delete()
          .eq("id", post.id)
          .eq("user_id", currentUser.id);

        if (error) {
          alert(error.message);
          return;
        }

        await loadFeed();
      });
    }

    container.appendChild(article);
  }
}

async function loadFeed() {
  const { data, error } = await db
    .from("posts")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    $("feed").textContent = error.message;
    return;
  }

  try {
    await renderPosts($("feed"), data || []);
  } catch (renderError) {
    $("feed").textContent = renderError.message;
  }
}

async function toggleLike(postId, alreadyLiked) {
  if (alreadyLiked) {
    const { error } = await db.from("likes")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", currentUser.id);

    if (error) alert(error.message);
  } else {
    const { error } = await db.from("likes").insert({
      post_id: postId,
      user_id: currentUser.id
    });

    if (error) alert(error.message);
  }
}

async function loadVideos() {
  const { data, error } = await db
    .from("posts")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    $("videosFeed").textContent = error.message;
    return;
  }

  const videos = (data || []).filter(post =>
    /\.(mp4|webm|mov)(\?|$)/i.test(post.image_url || post.media_url || "")
  );

  await renderPosts($("videosFeed"), videos);
}

$("searchBtn").addEventListener("click", async () => {
  const term = $("hashtagSearch").value.trim().replace(/^#/, "");

  if (!term) {
    await loadFeed();
    return;
  }

  const { data, error } = await db
    .from("posts")
    .select("*")
    .ilike("content", `%${term}%`)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    $("exploreFeed").textContent = error.message;
    return;
  }

  await renderPosts($("exploreFeed"), data || []);
});

async function loadProfile() {
  const { data: profile, error } = await db
    .from("profiles")
    .select("username, bio")
    .eq("id", currentUser.id)
    .single();

  if (error) {
    $("profileBio").textContent = error.message;
    return;
  }

  $("profileName").textContent = "@" + profile.username;
  $("profileAvatar").textContent = profile.username.charAt(0).toUpperCase();
  $("profileBio").textContent = profile.bio || "Sem biografia.";
  $("bioInput").value = profile.bio || "";

  const { data: posts, error: postsError } = await db
    .from("posts")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (postsError) {
    $("profileFeed").textContent = postsError.message;
    return;
  }

  await renderPosts($("profileFeed"), posts || []);
}

$("saveBioBtn").addEventListener("click", async () => {
  const bio = $("bioInput").value.trim();

  const { error } = await db.from("profiles")
    .update({ bio })
    .eq("id", currentUser.id);

  if (error) {
    alert(error.message);
    return;
  }

  $("profileBio").textContent = bio || "Sem biografia.";
  alert("Biografia atualizada!");
});

async function loadConversations() {
  $("conversationList").innerHTML =
    '<p class="post-date">Digite o nome de usuário para abrir uma conversa.</p>';
}

$("openConversationBtn").addEventListener("click", async () => {
  const username = $("recipientUsername").value.trim();

  if (!username) return;

  const { data: profile, error } = await db
    .from("profiles")
    .select("id, username")
    .eq("username", username)
    .maybeSingle();

  if (error || !profile) {
    alert("Usuário não encontrado.");
    return;
  }

  if (profile.id === currentUser.id) {
    alert("Escolha outro usuário.");
    return;
  }

  selectedRecipient = profile;
  $("chatTitle").textContent = "Conversa com @" + profile.username;
  await loadMessages();

  if (messageSubscription) {
    await db.removeChannel(messageSubscription);
  }

  messageSubscription = db.channel("chat-" + currentUser.id + "-" + profile.id)
    .on("postgres_changes", {
      event: "INSERT",
      schema: "public",
      table: "mensagens"
    }, payload => {
      const row = payload.new;
      if (
        row.remetente_id === currentUser.id ||
        row.destinatario_id === currentUser.id
      ) {
        loadMessages();
      }
    })
    .subscribe();
});

async function loadMessages() {
  if (!selectedRecipient) return;

  const { data, error } = await db.from("mensagens")
    .select("*")
    .or(
      `and(remetente_id.eq.${currentUser.id},destinatario_id.eq.${selectedRecipient.id}),and(remetente_id.eq.${selectedRecipient.id},destinatario_id.eq.${currentUser.id})`
    )
    .order("created_at", { ascending: true });

  if (error) {
    $("chatMessages").textContent =
      "Não foi possível carregar mensagens. Verifique as colunas da tabela mensagens.";
    return;
  }

  $("chatMessages").innerHTML = "";

  for (const message of data || []) {
    const element = document.createElement("div");
    element.className = "chat-message " +
      (message.remetente_id === currentUser.id ? "mine" : "");

    element.textContent = message.conteudo || message.mensagem || "";
    $("chatMessages").appendChild(element);
  }

  $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
}

$("messageForm").addEventListener("submit", async event => {
  event.preventDefault();

  if (!selectedRecipient) {
    alert("Abra uma conversa primeiro.");
    return;
  }

  const content = $("messageInput").value.trim();
  if (!content) return;

  const { error } = await db.from("mensagens").insert({
    remetente_id: currentUser.id,
    destinatario_id: selectedRecipient.id,
    conteudo: content
  });

  if (error) {
    alert("Erro ao enviar: " + error.message);
    return;
  }

  $("messageInput").value = "";
  await loadMessages();
});

$("endCallBtn").addEventListener("click", () => {
  if (recordedStream) {
    recordedStream.getTracks().forEach(track => track.stop());
    recordedStream = null;
  }

  $("callPanel").classList.add("hidden");
});

/*
  Inicialização de sessão.
*/
async function initialize() {
  const { data } = await db.auth.getSession();

  if (data.session?.user) {
    await enterApp(data.session.user);
  }
}

initialize();
```
