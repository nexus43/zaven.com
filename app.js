
/*
  IMPORTANTE:
  Depois de publicar o backend no Render,
  coloque a URL dele aqui.
*/
const API_URL = "https://SEU-BACKEND.onrender.com";

const siteUrl = document.getElementById("siteUrl");
const authorized = document.getElementById("authorized");
const generateButton = document.getElementById("generateToken");
const verificationBox = document.getElementById("verificationBox");
const tokenValue = document.getElementById("tokenValue");
const copyButton = document.getElementById("copyToken");
const startButton = document.getElementById("startScan");
const statusMessage = document.getElementById("statusMessage");
const results = document.getElementById("results");

let currentToken = "";

function setMessage(message, error = false) {
  statusMessage.textContent = message;
  statusMessage.style.color = error ? "#ff5d70" : "#35e0d0";
}

function normalizeDomain(value) {
  let input = value.trim();

  if (!input) {
    throw new Error("Digite o domínio do seu site.");
  }

  if (!/^https?:\/\//i.test(input)) {
    input = "https://" + input;
  }

  const url = new URL(input);

  if (url.protocol !== "https:") {
    throw new Error("Use um endereço HTTPS.");
  }

  if (url.username || url.password) {
    throw new Error("O endereço não pode conter credenciais.");
  }

  if (url.port && url.port !== "443") {
    throw new Error("Somente a porta HTTPS padrão é permitida.");
  }

  if (url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Digite somente o domínio, sem caminhos ou parâmetros.");
  }

  return url.origin;
}

function createToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);

  return Array.from(bytes)
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

generateButton.addEventListener("click", () => {
  try {
    normalizeDomain(siteUrl.value);

    if (!authorized.checked) {
      throw new Error("Confirme que você tem autorização para analisar o site.");
    }

    currentToken = createToken();
    tokenValue.textContent = currentToken;

    verificationBox.classList.remove("hidden");
    results.classList.add("hidden");

    setMessage(
      "Código criado. Publique o arquivo de verificação no seu domínio antes de iniciar a análise."
    );
  } catch (error) {
    setMessage(error.message, true);
  }
});

copyButton.addEventListener("click", async () => {
  if (!currentToken) return;

  try {
    await navigator.clipboard.writeText(currentToken);
    copyButton.textContent = "COPIADO";
  } catch {
    setMessage("Não foi possível copiar automaticamente. Selecione e copie o código.", true);
  }
});

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function renderFinding(item) {
  const severityLabels = {
    high: "ALTO",
    medium: "MÉDIO",
    low: "BAIXO",
    info: "INFO",
    pass: "OK"
  };

  const severity = severityLabels[item.severity] || "INFO";

  return `
    <article class="finding">
      <div class="finding-top">
        <h4>${escapeHTML(item.title)}</h4>
        <span class="severity ${escapeHTML(item.severity)}">
          ${severity}
        </span>
      </div>
      <p>${escapeHTML(item.detail)}</p>
      <p class="recommendation">
        <strong>Recomendação:</strong>
        ${escapeHTML(item.recommendation)}
      </p>
    </article>
  `;
}

function displayReport(data) {
  const checks = data.checks || [];

  const count = severity =>
    checks.filter(item => item.severity === severity).length;

  document.getElementById("highCount").textContent = count("high");
  document.getElementById("mediumCount").textContent = count("medium");
  document.getElementById("lowCount").textContent = count("low");
  document.getElementById("passCount").textContent = count("pass");

  document.getElementById("scannedHost").textContent =
    data.target + " • " + new Date(data.scanned_at).toLocaleString("pt-BR");

  document.getElementById("httpStatus").textContent =
    "HTTP " + data.http_status;

  document.getElementById("findings").innerHTML =
    checks.map(renderFinding).join("");

  results.classList.remove("hidden");
  results.scrollIntoView({ behavior: "smooth", block: "start" });
}

startButton.addEventListener("click", async () => {
  try {
    const target = normalizeDomain(siteUrl.value);

    if (!authorized.checked) {
      throw new Error("Confirme a autorização.");
    }

    if (!currentToken) {
      throw new Error("Gere o código de verificação primeiro.");
    }

    if (API_URL.includes("SEU-BACKEND")) {
      throw new Error("Configure a URL do backend no arquivo app.js.");
    }

    startButton.disabled = true;
    startButton.textContent = "ANALISANDO...";
    results.classList.add("hidden");

    setMessage("Conectando ao backend e verificando o domínio...");

    const response = await fetch(`${API_URL}/api/scan`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        target,
        token: currentToken
      })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || `Erro HTTP ${response.status}`);
    }

    displayReport(data);
    setMessage("Análise concluída. Confira os resultados abaixo.");
  } catch (error) {
    setMessage(error.message || "Não foi possível realizar a análise.", true);
  } finally {
    startButton.disabled = false;
    startButton.textContent = "VERIFICAR DOMÍNIO E INICIAR ANÁLISE";
  }
});
