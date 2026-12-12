
const API_URL = "https://SEU-BACKEND.onrender.com";

const input = document.getElementById("siteUrl");
const button = document.getElementById("scanButton");
const statusBox = document.getElementById("status");
const results = document.getElementById("results");

function showStatus(message, error = false) {
  statusBox.textContent = message;
  statusBox.style.color = error ? "#ff5d70" : "#35dfd0";
}

function normalizeUrl(value) {
  let text = value.trim();

  if (!text) {
    throw new Error("Digite o endereço de um site.");
  }

  if (!/^https?:\/\//i.test(text)) {
    text = "https://" + text;
  }

  const url = new URL(text);

  if (url.protocol !== "https:") {
    throw new Error("Por segurança, somente HTTPS é permitido.");
  }

  if (url.username || url.password) {
    throw new Error("Não informe credenciais na URL.");
  }

  if (url.port && url.port !== "443") {
    throw new Error("Somente a porta HTTPS padrão é permitida.");
  }

  if (url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Informe somente o domínio, sem caminhos.");
  }

  return url.origin;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function renderFinding(item) {
  const labels = {
    high: "ALTO",
    medium: "MÉDIO",
    low: "BAIXO",
    info: "INFO",
    pass: "OK"
  };

  const severity = labels[item.severity] || "INFO";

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

function renderReport(data) {
  const checks = data.checks || [];

  const count = level =>
    checks.filter(item => item.severity === level).length;

  document.getElementById("highCount").textContent = count("high");
  document.getElementById("mediumCount").textContent = count("medium");
  document.getElementById("lowCount").textContent = count("low");
  document.getElementById("passCount").textContent = count("pass");

  document.getElementById("targetName").textContent =
    data.target + " • " +
    new Date(data.scanned_at).toLocaleString("pt-BR");

  document.getElementById("httpStatus").textContent =
    "HTTP " + data.http_status;

  document.getElementById("findings").innerHTML =
    checks.map(renderFinding).join("");

  const contact = document.getElementById("securityContact");

  if (data.security_contact) {
    const safeContact = escapeHTML(data.security_contact);
    contact.textContent = "Contato publicado pelo site: " + safeContact;
  } else {
    contact.textContent =
      "Nenhum contato público foi encontrado em security.txt.";
  }

  results.classList.remove("hidden");
  results.scrollIntoView({ behavior: "smooth" });
}

button.addEventListener("click", async () => {
  try {
    const target = normalizeUrl(input.value);

    if (API_URL.includes("SEU-BACKEND")) {
      throw new Error("Configure a URL do backend no app.js.");
    }

    button.disabled = true;
    button.innerHTML = "<span>ANALISANDO...</span><span>◌</span>";
    results.classList.add("hidden");

    showStatus("Consultando configurações públicas do domínio...");

    const response = await fetch(API_URL + "/api/scan", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ target })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Não foi possível analisar o domínio.");
    }

    renderReport(data);
    showStatus("Análise passiva concluída.");
  } catch (error) {
    showStatus(error.message || "Erro ao realizar a análise.", true);
  } finally {
    button.disabled = false;
    button.innerHTML = "<span>INICIAR SCAN</span><span>→</span>";
  }
});
