
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

/* CONFIGURAÇÃO: substitua pelos dados públicos do seu projeto Supabase.
   Use Project URL e anon/public key. NUNCA coloque service_role aqui. */
const SUPABASE_URL = "https://awbpjojoybaxqtiimlst.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_05tkgNHAVFQApt0lRT3AYw_I84Nsw-d";

const $ = (id) => document.getElementById(id);
const toast = (message) => {
  const el = $("toast"); if (!el) return;
  el.textContent = message; el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 2600);
};

const configReady = SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("COLE_AQUI") && SUPABASE_ANON_KEY.length > 20 &&
  !SUPABASE_ANON_KEY.includes("COLE_AQUI");
const supabase = configReady ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
}) : null;

let authMode = "login";
let currentUser = null;
let authListenerRegistered = false;

function setAuthMessage(message, isError = false) {
  const el = $("authMessage");
  if (!el) return;
  el.textContent = message;
  el.classList.toggle("error", isError);
}

function setAuthMode(mode) {
  authMode = mode;
  const signup = mode === "signup";
  $("authTitle").textContent = signup ? "Crie sua conta" : "Entre na sua conta";
  $("authDescription").textContent = signup
    ? "Cadastre seu e-mail para começar a usar o ZAVEN HUB."
    : "Acesse seu espaço de trabalho ZAVEN.";
  $("nameField").classList.toggle("hidden", !signup);
  $("authPassword").autocomplete = signup ? "new-password" : "current-password";
  $("authSubmit").textContent = signup ? "Criar conta" : "Entrar";
  $("forgotPassword").classList.toggle("hidden", signup);
  const switchText = $("authSwitchText");
  switchText.firstChild.textContent = signup ? "Já tem uma conta? " : "Ainda não tem conta? ";
  $("switchAuth").textContent = signup ? "Entrar" : "Criar conta";
  setAuthMessage("");
}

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

$("switchAuth").addEventListener("click", () => {
  setAuthMode(authMode === "login" ? "signup" : "login");
});

$("authForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase) {
    setAuthMessage("Não foi possível conectar ao Supabase. Confira a URL e a chave pública no script.js.", true);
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

  const button = $("authSubmit");
  button.disabled = true;
  button.textContent = "Aguarde...";

  try {
    if (authMode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name },
          emailRedirectTo: `${location.origin}${location.pathname}`
        }
      });
      if (error) throw error;

      if (data.session && data.user) {
        showAuthenticated(data.user);
        toast("Conta criada. Bem-vindo ao ZAVEN HUB!");
      } else {
        setAuthMessage("Cadastro criado! Confirme seu e-mail pelo link enviado. Depois, volte ao ZAVEN HUB e entre com sua conta.");
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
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
    setAuthMessage(messages[message] || message || "Não foi possível concluir. Tente novamente.", true);
  } finally {
    button.disabled = false;
    button.textContent = authMode === "signup" ? "Criar conta" : "Entrar";
  }
});

$("forgotPassword").addEventListener("click", async () => {
  if (!supabase) {
    setAuthMessage("Não foi possível conectar ao Supabase.", true);
    return;
  }
  const email = $("authEmail").value.trim().toLowerCase();
  if (!email) {
    setAuthMessage("Informe seu e-mail para receber o link de redefinição.", true);
    return;
  }
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}${location.pathname}`
    });
    if (error) throw error;
    setAuthMessage("Se o endereço estiver cadastrado, você receberá um e-mail com as instruções de redefinição.");
  } catch (error) {
    setAuthMessage(error.message || "Não foi possível enviar o e-mail.", true);
  }
});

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

async function initializeAuth() {
  if (!supabase) {
    showUnauthenticated();
    setAuthMessage("Não foi possível conectar ao Supabase. Confira as configurações do projeto.", true);
    return;
  }

  // Registra o observador antes de consultar a sessão para não perder o retorno do link de confirmação.
  if (!authListenerRegistered) {
    authListenerRegistered = true;
    supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        showAuthenticated(session.user);
        if (event === "SIGNED_IN") toast("Acesso liberado. Bem-vindo ao ZAVEN HUB!");
      } else if (event === "SIGNED_OUT") {
        showUnauthenticated();
      }
    });
  }

  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (data.session?.user) showAuthenticated(data.session.user);
    else showUnauthenticated();
  } catch (error) {
    showUnauthenticated();
    setAuthMessage("Erro ao verificar sua sessão: " + (error.message || "tente novamente."), true);
  }
}

/* Navegação */
const pageNames = { inicio:"Visão geral", design:"Design Studio", tools:"Ferramentas", business:"Business", security:"Security Lab", notes:"Bloco de notas", email:"Email Marketing" };
function showPage(name) {
  if (!pageNames[name]) return;
  document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === `page-${name}`));
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.page === name));
  $("pageCrumb").textContent = pageNames[name]; $("sidebar").classList.remove("open");
  window.scrollTo({ top:0, behavior:"smooth" }); if (name === "design") drawDesign(); if (name === "email") loadEmailWorkspace();
}
document.querySelectorAll("[data-page]").forEach(btn => btn.addEventListener("click", (event) => { event.preventDefault(); showPage(btn.dataset.page); }));
document.querySelectorAll("[data-go]").forEach(btn => btn.addEventListener("click", () => showPage(btn.dataset.go)));
$("menuBtn").addEventListener("click", () => $("sidebar").classList.toggle("open"));
document.addEventListener("click", e => {
  if (window.innerWidth <= 760 && $("sidebar").classList.contains("open") && !$("sidebar").contains(e.target) && !$("menuBtn").contains(e.target)) $("sidebar").classList.remove("open");
});

/* Design Studio */
const canvas = $("designCanvas"); const ctx = canvas.getContext("2d");
function drawDesign() {
  const format = $("designFormat").value;
  const dimensions = format === "portrait" ? [432,540] : format === "story" ? [304,540] : [540,540];
  canvas.width = dimensions[0]; canvas.height = dimensions[1];
  const w=canvas.width,h=canvas.height,accent=$("designColor").value;
  const gradient=ctx.createLinearGradient(0,0,w,h); gradient.addColorStop(0,"#101b2d"); gradient.addColorStop(1,"#080d17"); ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  ctx.fillStyle=accent;ctx.globalAlpha=.18;ctx.beginPath();ctx.arc(w*.85,h*.18,Math.min(w,h)*.43,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  ctx.strokeStyle=accent;ctx.globalAlpha=.65;ctx.lineWidth=1;ctx.strokeRect(24,24,w-48,h-48);ctx.globalAlpha=1;
  const pad=w*.09,maxWidth=w-pad*2;ctx.fillStyle="#a9c8ff";ctx.font=`bold ${Math.max(10,w*.025)}px Arial`;ctx.fillText(($("designBrand").value||"ZAVEN").toUpperCase().slice(0,35),pad,h*.14);
  ctx.fillStyle="#fff";ctx.font=`900 ${Math.max(25,w*.09)}px Arial`;
  const words=($("designTitle").value||"SUA IDEIA AQUI").toUpperCase().split(/\s+/);let lines=[],line="";
  words.forEach(word=>{const test=line?`${line} ${word}`:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word;}else line=test;});if(line)lines.push(line);
  const lineHeight=Math.max(31,w*.105),titleStart=h*.39-((lines.length-1)*lineHeight)/2;
  lines.slice(0,5).forEach((ln,i)=>ctx.fillText(ln,pad,titleStart+i*lineHeight,maxWidth));
  ctx.fillStyle="#aab8cc";ctx.font=`${Math.max(12,w*.027)}px Arial`;const descWords=($("designDesc").value||"").split(/\s+/);let descLine="",descLines=[];
  descWords.forEach(word=>{const t=descLine?`${descLine} ${word}`:word;if(ctx.measureText(t).width>maxWidth&&descLine){descLines.push(descLine);descLine=word;}else descLine=t;});if(descLine)descLines.push(descLine);
  descLines.slice(0,4).forEach((ln,i)=>ctx.fillText(ln,pad,titleStart+lines.length*lineHeight+22+i*Math.max(17,w*.04),maxWidth));
  const badgeY=h*.79;ctx.fillStyle=accent;ctx.fillRect(pad,badgeY,maxWidth,Math.max(42,h*.09));ctx.fillStyle="#fff";ctx.font=`bold ${Math.max(13,w*.033)}px Arial`;ctx.fillText(($("designPrice").value||"SAIBA MAIS").toUpperCase().slice(0,25),pad+14,badgeY+Math.max(27,h*.057),maxWidth-28);
  ctx.fillStyle="#71839d";ctx.font=`${Math.max(9,w*.019)}px Arial`;ctx.fillText("ZAVEN HUB  •  CRIATIVIDADE SEM LIMITES",pad,h-pad*.62);
}
["designBrand","designTitle","designDesc","designPrice","designColor","designFormat"].forEach(id=>$(id).addEventListener("input",drawDesign));
$("downloadDesign").addEventListener("click",()=>{drawDesign();const link=document.createElement("a");link.download="zaven-design.png";link.href=canvas.toDataURL("image/png");link.click();toast("Arte PNG exportada.");});drawDesign();

/* Ferramentas */
function updateCounter(){const value=$("counterText").value;$("charCount").textContent=value.length;const trimmed=value.trim();$("wordCount").textContent=trimmed?trimmed.split(/\s+/).length:0;}
$("counterText").addEventListener("input",updateCounter);
function processJson(compact){const output=$("jsonResult");try{const parsed=JSON.parse($("jsonInput").value);output.textContent=JSON.stringify(parsed,null,compact?0:2);output.style.color="#91b9ff";}catch{output.textContent="JSON inválido. Confira vírgulas, aspas e chaves.";output.style.color="#ff9a9a";}}
$("formatJson").addEventListener("click",()=>processJson(false));$("minifyJson").addEventListener("click",()=>processJson(true));
function makePalette(){const holder=$("palette");holder.innerHTML="";for(let i=0;i<5;i++){const color="#"+Math.floor(Math.random()*16777215).toString(16).padStart(6,"0"),swatch=document.createElement("button");swatch.className="swatch";swatch.style.background=color;swatch.title=`Copiar ${color}`;const label=document.createElement("span");label.textContent=color.toUpperCase();swatch.appendChild(label);swatch.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(color);toast(`${color.toUpperCase()} copiado.`);}catch{toast(`Cor: ${color.toUpperCase()}`);}});holder.appendChild(swatch);}}
$("newPalette").addEventListener("click",makePalette);makePalette();
$("calculate").addEventListener("click",()=>{const aText=$("calcA").value,bText=$("calcB").value;if(aText===""||bText===""){$("calcResult").textContent="Preencha os dois números.";return;}const a=Number(aText),b=Number(bText),op=$("calcOp").value;if(op==="/"&&b===0){$("calcResult").textContent="Não é possível dividir por zero.";return;}const result=op==="+"?a+b:op==="-"?a-b:op==="*"?a*b:a/b;$("calcResult").textContent=`Resultado: ${Number.isFinite(result)?result.toLocaleString("pt-BR",{maximumFractionDigits:8}):"inválido"}`;});

/* Business */
const money=value=>value.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
$("estimateBtn").addEventListener("click",()=>{const hours=Number($("hours").value),rate=Number($("hourRate").value),extra=Number($("extraCost").value);if([hours,rate,extra].some(n=>!Number.isFinite(n)||n<0)){toast("Use valores válidos e não negativos.");return;}$("estimateTotal").textContent=money(hours*rate+extra);});$("estimateBtn").click();

/* Notas: permanecem locais neste navegador; não use para dados confidenciais. */
const NOTES_KEY="zaven_hub_notes_v1";
try{$("notesArea").value=localStorage.getItem(NOTES_KEY)||"";}catch{$("saveState").textContent="Armazenamento indisponível";}
$("notesArea").addEventListener("input",()=>{try{localStorage.setItem(NOTES_KEY,$("notesArea").value);$("saveState").textContent="Salvo neste navegador";}catch{$("saveState").textContent="Não foi possível salvar";}});
$("clearNotes").addEventListener("click",()=>{if(!confirm("Deseja apagar todas as anotações deste navegador?"))return;$("notesArea").value="";try{localStorage.removeItem(NOTES_KEY);}catch{}$("saveState").textContent="Anotações limpas";toast("Anotações apagadas.");});
$("downloadNotes").addEventListener("click",()=>{const blob=new Blob([$("notesArea").value],{type:"text/plain;charset=utf-8"}),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="anotacoes-zaven.txt";link.click();URL.revokeObjectURL(url);toast("Arquivo TXT exportado.");});

/* EMAIL MARKETING — contatos e campanhas no Supabase */
const emailTemplates = {
  blank: { subject: "", body: "" },
  welcome: { subject: "Boas-vindas à ZAVEN HUB", body: "Olá!\\n\\nÉ um prazer ter você por aqui. A ZAVEN HUB reúne ferramentas para criar, aprender e organizar seu trabalho digital.\\n\\nAcompanhe nossas próximas novidades!\\n\\nEquipe ZAVEN HUB" },
  update: { subject: "Novidades da ZAVEN HUB", body: "Olá!\\n\\nTemos novidades para compartilhar com você.\\n\\nAcesse a ZAVEN HUB para conhecer as atualizações.\\n\\nEquipe ZAVEN HUB" },
  announcement: { subject: "Um comunicado da ZAVEN HUB", body: "Olá!\\n\\nQueremos compartilhar uma informação importante com você.\\n\\n[Escreva seu comunicado aqui.]\\n\\nEquipe ZAVEN HUB" }
};
let emailWorkspaceLoaded = false;
let savedCampaigns = [];
let savedContacts = [];
const escapeEmailHtml = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function updateCampaignPreview() {
  const subject = $("campaignSubject").value.trim();
  const body = $("campaignBody").value.trim();
  $("previewSubject").textContent = subject || "Assunto da campanha";
  $("previewTitle").textContent = subject || "Sua mensagem aparecerá aqui";
  $("previewBody").textContent = body || "Digite o conteúdo da campanha para visualizar como ele ficará.";
}
function setEmailListMessage(id, message) { const el = $(id); if (el) el.innerHTML = `<p class="hint">${escapeEmailHtml(message)}</p>`; }
async function loadEmailWorkspace() {
  if (!supabase || !currentUser) { setEmailListMessage("campaignList", "Entre na sua conta para acessar campanhas."); setEmailListMessage("contactList", "Entre na sua conta para acessar contatos."); return; }
  const [campaignResult, contactResult] = await Promise.all([
    supabase.from("zaven_email_campaigns").select("id,name,subject,body,status,created_at,updated_at").order("updated_at", {ascending:false}),
    supabase.from("zaven_email_contacts").select("id,name,email,created_at").order("created_at", {ascending:false})
  ]);
  if (campaignResult.error) { setEmailListMessage("campaignList", "Não foi possível carregar campanhas. Execute o SQL de configuração do Email Marketing no Supabase."); console.error(campaignResult.error); }
  else { savedCampaigns = campaignResult.data || []; renderCampaigns(); }
  if (contactResult.error) { setEmailListMessage("contactList", "Não foi possível carregar contatos. Execute o SQL de configuração do Email Marketing no Supabase."); console.error(contactResult.error); }
  else { savedContacts = contactResult.data || []; renderContacts(); }
  $("emailContactCount").textContent = savedContacts.length;
  $("emailCampaignCount").textContent = savedCampaigns.length;
  $("emailDraftCount").textContent = savedCampaigns.filter(c => c.status === "draft").length;
  emailWorkspaceLoaded = true;
}
function renderCampaigns() {
  const list = $("campaignList"); list.replaceChildren();
  if (!savedCampaigns.length) { setEmailListMessage("campaignList", "Nenhuma campanha salva ainda."); return; }
  savedCampaigns.forEach(campaign => {
    const row = document.createElement("article"); row.className = "email-list-row";
    const info = document.createElement("div"); info.className = "email-row-info";
    const title = document.createElement("b"); title.textContent = campaign.name || "Campanha sem nome";
    const detail = document.createElement("span"); detail.textContent = campaign.subject || "Sem assunto";
    const status = document.createElement("small"); status.textContent = campaign.status === "draft" ? "RASCUNHO" : String(campaign.status || "SALVA").toUpperCase();
    info.append(title, detail, status);
    const actions = document.createElement("div"); actions.className = "email-row-actions";
    const edit = document.createElement("button"); edit.type = "button"; edit.className = "secondary-btn"; edit.textContent = "Editar";
    edit.addEventListener("click", () => { $("campaignName").value=campaign.name||""; $("campaignSubject").value=campaign.subject||""; $("campaignBody").value=campaign.body||""; updateCampaignPreview(); $("campaignName").dataset.editId=campaign.id; window.scrollTo({top:0,behavior:"smooth"}); });
    const remove = document.createElement("button"); remove.type = "button"; remove.className = "secondary-btn danger-btn"; remove.textContent = "Excluir";
    remove.addEventListener("click", async () => { if (!confirm(`Excluir a campanha “${campaign.name}”?`)) return; const {error}=await supabase.from("zaven_email_campaigns").delete().eq("id",campaign.id); if(error){toast("Não foi possível excluir: "+error.message);return;} toast("Campanha excluída."); loadEmailWorkspace(); });
    actions.append(edit,remove); row.append(info,actions); list.append(row);
  });
}
function renderContacts() {
  const list=$("contactList"); list.replaceChildren();
  if(!savedContacts.length){setEmailListMessage("contactList","Nenhum contato cadastrado.");return;}
  savedContacts.forEach(contact=>{
    const row=document.createElement("article");row.className="email-list-row";
    const info=document.createElement("div");info.className="email-row-info";
    const name=document.createElement("b");name.textContent=contact.name||contact.email;
    const email=document.createElement("span");email.textContent=contact.email;
    info.append(name,email);
    const remove=document.createElement("button");remove.type="button";remove.className="secondary-btn danger-btn";remove.textContent="Remover";
    remove.addEventListener("click",async()=>{if(!confirm(`Remover ${contact.email} da lista?`))return;const {error}=await supabase.from("zaven_email_contacts").delete().eq("id",contact.id);if(error){toast("Não foi possível remover: "+error.message);return;}toast("Contato removido.");loadEmailWorkspace();});
    row.append(info,remove);list.append(row);
  });
}
$("campaignTemplate").addEventListener("change",()=>{const t=emailTemplates[$("campaignTemplate").value];if(!t)return;$("campaignSubject").value=t.subject;$("campaignBody").value=t.body.replace(/\\n/g,"\n");updateCampaignPreview();});
["campaignSubject","campaignBody"].forEach(id=>$(id).addEventListener("input",updateCampaignPreview));
$("previewCampaign").addEventListener("click",()=>{updateCampaignPreview();toast("Pré-visualização atualizada.");});
$("saveCampaign").addEventListener("click",async()=>{
  if(!supabase||!currentUser){toast("Entre na sua conta para salvar campanhas.");return;}
  const name=$("campaignName").value.trim(),subject=$("campaignSubject").value.trim(),body=$("campaignBody").value.trim();
  if(!name||!subject||!body){toast("Preencha o nome, o assunto e a mensagem.");return;}
  const editId=$("campaignName").dataset.editId;
  const payload={user_id:currentUser.id,name,subject,body,status:"draft",updated_at:new Date().toISOString()};
  const query=editId?supabase.from("zaven_email_campaigns").update(payload).eq("id",editId):supabase.from("zaven_email_campaigns").insert(payload);
  const {error}=await query;
  if(error){toast("Erro ao salvar. Confira as tabelas e políticas RLS no Supabase.");console.error(error);return;}
  delete $("campaignName").dataset.editId;toast("Rascunho salvo com sucesso.");loadEmailWorkspace();
});
$("refreshCampaigns").addEventListener("click",loadEmailWorkspace);
$("emailContactForm").addEventListener("submit",async event=>{
  event.preventDefault();if(!supabase||!currentUser){toast("Entre na sua conta para cadastrar contatos.");return;}
  const name=$("contactName").value.trim(),email=$("contactEmail").value.trim().toLowerCase();
  if(!$("contactConsent").checked){toast("Confirme a autorização do contato.");return;}
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){toast("Informe um e-mail válido.");return;}
  const {error}=await supabase.from("zaven_email_contacts").insert({user_id:currentUser.id,name,email,consent:true});
  if(error){toast(error.code==="23505"?"Este contato já está cadastrado.":"Não foi possível cadastrar o contato.");console.error(error);return;}
  event.currentTarget.reset();toast("Contato adicionado.");loadEmailWorkspace();
});

setAuthMode("login");
initializeAuth();
