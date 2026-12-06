
"use strict";

// ========================================
// CONFIGURAÇÃO DO SUPABASE
// ========================================

// No Supabase: Project Settings > API
// Use a Project URL e a chave pública anon/publishable.
// Nunca coloque a chave service_role aqui.

const SUPABASE_URL = "https://ityvvbskbjskmvzvhasm.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_446y3B93JsHRSV2Yvdz7EA_zK40q7GP";

const configured =
  SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("COLOQUE_") &&
  !SUPABASE_ANON_KEY.includes("COLOQUE_");

const db = configured
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// ========================================
// ELEMENTOS
// ========================================

const authSection = document.getElementById("auth-section");
const appSection = document.getElementById("app-section");

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

const loginTab = document.getElementById("login-tab");
const registerTab = document.getElementById("register-tab");

const authMessage = document.getElementById("auth-message");
const feedMessage = document.getElementById("feed-message");

const logoutButton = document.getElementById("logout-btn");
const postForm = document.getElementById("post-form");
const postContent = document.getElementById("post-content");
const postsList = document.getElementById("posts-list");

const headerStatus = document.getElementById("header-status");
const sidebarUsername = document.getElementById("sidebar-username");
const userAvatar = document.getElementById("user-avatar");
const composerAvatar = document.getElementById("composer-avatar");

const characterCount = document.getElementById("character-count");
const refreshButton = document.getElementById("refresh-btn");

let currentUser = null;
let currentUsername = "";

// ========================================
// MENSAGENS
// ========================================

function showMessage(element, message, error = false) {
  element.textContent = message;
  element.classList.toggle("error", error);
}

function showAuthMessage(message, error = false) {
  showMessage(authMessage, message, error);
}

function showFeedMessage(message, error = false) {
  showMessage(feedMessage, message, error);
}

function friendlyError(error) {
  const message = error?.message || "Ocorreu um erro inesperado.";

  if (message.includes("Invalid login credentials")) {
    return "E-mail ou senha incorretos.";
  }

  if (message.includes("User already registered")) {
    return "Este e-mail já possui uma conta.";
  }

  if (message.toLowerCase().includes("password")) {
    return "Confira sua senha. Ela precisa ter pelo menos 8 caracteres.";
  }

  if (message.toLowerCase().includes("email")) {
    return "Confira o endereço de e-mail informado.";
  }

  return message;
}

function setButtonLoading(form, loading, loadingText) {
  const button = form.querySelector('button[type="submit"]');

  if (!button) return;

  if (loading) {
    button.dataset.originalText = button.textContent;
    button.textContent = loadingText;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.originalText || "Enviar";
    button.disabled = false;
  }
}

// ========================================
// TROCAR ENTRE LOGIN E CADASTRO
// ========================================

function setAuthMode(mode) {
  const isLogin = mode === "login";

  loginForm.classList.toggle("hidden", !isLogin);
  registerForm.classList.toggle("hidden", isLogin);

  loginTab.classList.toggle("active", isLogin);
  registerTab.classList.toggle("active", !isLogin);

  showAuthMessage("");
}

loginTab.addEventListener("click", () => {
  setAuthMode("login");
});

registerTab.addEventListener("click", () => {
  setAuthMode("register");
});

// ========================================
// ATUALIZAR INTERFACE DO USUÁRIO
// ========================================

function updateUserInterface(user, username) {
  currentUser = user;
  currentUsername = username || "Usuário";

  const firstLetter = currentUsername.charAt(0).toUpperCase() || "Z";

  sidebarUsername.textContent = currentUsername;
  userAvatar.textContent = firstLetter;
  composerAvatar.textContent = firstLetter;

  headerStatus.textContent = "Conectado como " + currentUsername;

  authSection.classList.add("hidden");
  appSection.classList.remove("hidden");
  logoutButton.classList.remove("hidden");
}

function showLoggedOut() {
  currentUser = null;
  currentUsername = "";

  authSection.classList.remove("hidden");
  appSection.classList.add("hidden");
  logoutButton.classList.add("hidden");

  headerStatus.textContent = "Conecte-se ao mundo";
  postsList.replaceChildren();
}

// ========================================
// BUSCAR NOME DO PERFIL
// ========================================

async function getUsername(user) {
  const { data, error } = await db
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Erro ao buscar perfil:", error);
    return user.user_metadata?.username || "Usuário";
  }

  return data?.username || user.user_metadata?.username || "Usuário";
}

// ========================================
// CADASTRO
// ========================================

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!db) {
    showAuthMessage("Configure o Supabase no início do script.js.", true);
    return;
  }

  const username = document
    .getElementById("register-username")
    .value.trim();

  const email = document
    .getElementById("register-email")
    .value.trim();

  const password = document
    .getElementById("register-password")
    .value;

  if (username.length < 3 || username.length > 24) {
    showAuthMessage("O nome precisa ter entre 3 e 24 caracteres.", true);
    return;
  }

  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    showAuthMessage("Use somente letras, números e underline no nome.", true);
    return;
  }

  if (password.length < 8) {
    showAuthMessage("A senha precisa ter pelo menos 8 caracteres.", true);
    return;
  }

  setButtonLoading(registerForm, true, "Criando conta...");
  showAuthMessage("Estamos criando sua conta...");

  try {
    const { data, error } = await db.auth.signUp({
      email,
      password,
      options: {
        data: {
          username
        }
      }
    });

    if (error) throw error;

    if (data.session && data.user) {
      const name = await getUsername(data.user);
      updateUserInterface(data.user, name);
      await loadPosts();
      registerForm.reset();
    } else {
      showAuthMessage(
        "Cadastro realizado! Confira seu e-mail para confirmar a conta antes de entrar."
      );
      registerForm.reset();
      setAuthMode("login");
    }
  } catch (error) {
    console.error("Erro no cadastro:", error);
    showAuthMessage(friendlyError(error), true);
  } finally {
    setButtonLoading(registerForm, false);
  }
});

// ========================================
// LOGIN
// ========================================

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!db) {
    showAuthMessage("Configure o Supabase no início do script.js.", true);
    return;
  }

  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;

  setButtonLoading(loginForm, true, "Entrando...");
  showAuthMessage("Verificando seus dados...");

  try {
    const { data, error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    const name = await getUsername(data.user);

    updateUserInterface(data.user, name);
    loginForm.reset();

    await loadPosts();
  } catch (error) {
    console.error("Erro no login:", error);
    showAuthMessage(friendlyError(error), true);
  } finally {
    setButtonLoading(loginForm, false);
  }
});

// ========================================
// SAIR DA CONTA
// ========================================

logoutButton.addEventListener("click", async () => {
  if (!db) return;

  logoutButton.disabled = true;

  try {
    const { error } = await db.auth.signOut();

    if (error) throw error;

    showLoggedOut();
    setAuthMode("login");
    showAuthMessage("Você saiu da sua conta.");
  } catch (error) {
    console.error("Erro ao sair:", error);
    showFeedMessage(friendlyError(error), true);
  } finally {
    logoutButton.disabled = false;
  }
});

// ========================================
// PUBLICAR
// ========================================

postContent.addEventListener("input", () => {
  characterCount.textContent =
    postContent.value.length + " / 1000";
});

postForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!db || !currentUser) return;

  const content = postContent.value.trim();

  if (!content) {
    showFeedMessage("Escreva alguma coisa antes de publicar.", true);
    return;
  }

  const button = postForm.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "Publicando...";

  try {
    const { error } = await db
      .from("posts")
      .insert({
        user_id: currentUser.id,
        content
      });

    if (error) throw error;

    postContent.value = "";
    characterCount.textContent = "0 / 1000";

    showFeedMessage("Publicação criada com sucesso!");
    await loadPosts();
  } catch (error) {
    console.error("Erro ao publicar:", error);
    showFeedMessage(friendlyError(error), true);
  } finally {
    button.disabled = false;
    button.textContent = "Publicar";
  }
});

// ========================================
// FORMATAR DATA
// ========================================

function formatDate(dateString) {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "Data desconhecida";
  }

  return date.toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short"
  });
}

// ========================================
// CARREGAR PUBLICAÇÕES
// ========================================

async function loadPosts() {
  if (!db) return;

  postsList.replaceChildren();

  const loading = document.createElement("div");
  loading.className = "loading";
  loading.textContent = "Carregando publicações...";
  postsList.appendChild(loading);

  try {
    const { data, error } = await db
      .from("posts")
      .select(`
        id,
        user_id,
        content,
        created_at,
        profiles!posts_user_id_fkey(username),
        likes(user_id)
      `)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    postsList.replaceChildren();

    if (!data || data.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-feed";
      empty.textContent = "Ainda não há publicações. Seja o primeiro a compartilhar algo!";
      postsList.appendChild(empty);
      return;
    }

    data.forEach((post) => {
      postsList.appendChild(createPostElement(post));
    });
  } catch (error) {
    console.error("Erro ao carregar feed:", error);

    postsList.replaceChildren();

    const message = document.createElement("div");
    message.className = "empty-feed";
    message.textContent = "Não foi possível carregar o feed. Verifique a conexão e tente novamente.";

    postsList.appendChild(message);
  }
}

// ========================================
// CRIAR ELEMENTO DE PUBLICAÇÃO
// ========================================

function createPostElement(post) {
  const username = post.profiles?.username || "Usuário";
  const likes = post.likes || [];

  const likedByMe = currentUser
    ? likes.some((like) => like.user_id === currentUser.id)
    : false;

  const article = document.createElement("article");
  article.className = "post";

  const header = document.createElement("div");
  header.className = "post-header";

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = username.charAt(0).toUpperCase();

  const author = document.createElement("div");
  author.className = "post-author";

  const authorName = document.createElement("strong");
  authorName.textContent = username;

  const date = document.createElement("span");
  date.className = "post-date";
  date.textContent = formatDate(post.created_at);

  author.append(authorName, date);
  header.append(avatar, author);

  const content = document.createElement("p");
  content.className = "post-content";
  content.textContent = post.content;

  const actions = document.createElement("div");
  actions.className = "post-actions";

  const likeButton = document.createElement("button");
  likeButton.className = "like-button" + (likedByMe ? " liked" : "");
  likeButton.type = "button";
  likeButton.textContent = (likedByMe ? "♥" : "♡") + " Curtir (" + likes.length + ")";

  likeButton.addEventListener("click", () => {
    toggleLike(post.id, likedByMe, likeButton);
  });

  actions.appendChild(likeButton);

  if (currentUser && post.user_id === currentUser.id) {
    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "Excluir";

    deleteButton.addEventListener("click", () => {
      deletePost(post.id, deleteButton);
    });

    actions.appendChild(deleteButton);
  }

  article.append(header, content, actions);

  return article;
}

// ========================================
// CURTIR E DESCURTIR
// ========================================

async function toggleLike(postId, alreadyLiked, button) {
  if (!currentUser || !db) {
    showFeedMessage("Entre na sua conta para curtir publicações.", true);
    return;
  }

  button.disabled = true;

  try {
    let result;

    if (alreadyLiked) {
      result = await db
        .from("likes")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", currentUser.id);
    } else {
      result = await db
        .from("likes")
        .insert({
          post_id: postId,
          user_id: currentUser.id
        });
    }

    if (result.error) throw result.error;

    await loadPosts();
  } catch (error) {
    console.error("Erro ao atualizar curtida:", error);
    showFeedMessage(friendlyError(error), true);
  } finally {
    button.disabled = false;
  }
}

// ========================================
// EXCLUIR PUBLICAÇÃO
// ========================================

async function deletePost(postId, button) {
  if (!currentUser || !db) return;

  const confirmed = window.confirm(
    "Tem certeza de que deseja excluir esta publicação?"
  );

  if (!confirmed) return;

  button.disabled = true;

  try {
    const { error } = await db
      .from("posts")
      .delete()
      .eq("id", postId)
      .eq("user_id", currentUser.id);

    if (error) throw error;

    showFeedMessage("Publicação excluída.");
    await loadPosts();
  } catch (error) {
    console.error("Erro ao excluir publicação:", error);
    showFeedMessage(friendlyError(error), true);
  } finally {
    button.disabled = false;
  }
}

// ========================================
// ATUALIZAR FEED
// ========================================

refreshButton.addEventListener("click", async () => {
  refreshButton.disabled = true;
  refreshButton.textContent = "Atualizando...";

  await loadPosts();

  refreshButton.disabled = false;
  refreshButton.textContent = "Atualizar";
});

// ========================================
// INICIALIZAÇÃO
// ========================================

async function initializeZaven() {
  if (!db) {
    showAuthMessage(
      "O site está pronto, mas falta configurar a URL e a chave pública do Supabase.",
      true
    );
    return;
  }

  try {
    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    if (data.session?.user) {
      const user = data.session.user;
      const username = await getUsername(user);

      updateUserInterface(user, username);
      await loadPosts();
    } else {
      showLoggedOut();
    }
  } catch (error) {
    console.error("Erro ao iniciar ZAVEN:", error);
    showAuthMessage("Não foi possível conectar à sua conta. Tente novamente.", true);
  }
}

// Atualizar a interface quando o estado de autenticação mudar
if (db) {
  db.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") {
      showLoggedOut();
    }

    if (event === "SIGNED_IN" && session?.user) {
      setTimeout(async () => {
        const username = await getUsername(session.user);
        updateUserInterface(session.user, username);
        await loadPosts();
      }, 0);
    }
  });
}

initializeZaven();
