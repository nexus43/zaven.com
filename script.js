
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  // NOTIFICAÇÕES
  const toast = (message) => {
    const el = $("toast");
    el.textContent = message;
    el.classList.add("show");

    clearTimeout(toast.timer);

    toast.timer = setTimeout(() => {
      el.classList.remove("show");
    }, 2400);
  };

  // NAVEGAÇÃO
  const pageNames = {
    inicio: "Visão geral",
    design: "Design Studio",
    tools: "Ferramentas",
    business: "Business",
    security: "Security Lab",
    notes: "Bloco de notas"
  };

  function showPage(name) {
    if (!pageNames[name]) return;

    document.querySelectorAll(".page").forEach(page => {
      page.classList.toggle("active", page.id === `page-${name}`);
    });

    document.querySelectorAll(".nav-item").forEach(button => {
      button.classList.toggle("active", button.dataset.page === name);
    });

    $("pageCrumb").textContent = pageNames[name];
    $("sidebar").classList.remove("open");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

    if (name === "design") {
      drawDesign();
    }
  }

  document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
      showPage(button.dataset.page);
    });
  });

  document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => {
      showPage(button.dataset.go);
    });
  });

  $("menuBtn").addEventListener("click", () => {
    $("sidebar").classList.toggle("open");
  });

  document.addEventListener("click", event => {
    if (
      window.innerWidth <= 760 &&
      $("sidebar").classList.contains("open") &&
      !$("sidebar").contains(event.target) &&
      !$("menuBtn").contains(event.target)
    ) {
      $("sidebar").classList.remove("open");
    }
  });

  // DESIGN STUDIO
  const canvas = $("designCanvas");
  const ctx = canvas.getContext("2d");

  function drawDesign() {
    const format = $("designFormat").value;

    const dimensions =
      format === "portrait" ? [432, 540] :
      format === "story" ? [304, 540] :
      [540, 540];

    canvas.width = dimensions[0];
    canvas.height = dimensions[1];

    const w = canvas.width;
    const h = canvas.height;
    const accent = $("designColor").value;

    const gradient = ctx.createLinearGradient(0, 0, w, h);

    gradient.addColorStop(0, "#101b2d");
    gradient.addColorStop(1, "#080d17");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = accent;
    ctx.globalAlpha = .18;

    ctx.beginPath();
    ctx.arc(w * .85, h * .18, Math.min(w, h) * .43, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;

    ctx.strokeStyle = accent;
    ctx.globalAlpha = .65;
    ctx.lineWidth = 1;

    ctx.strokeRect(24, 24, w - 48, h - 48);

    ctx.globalAlpha = 1;

    const pad = w * .09;

    ctx.fillStyle = "#a9c8ff";
    ctx.font = `bold ${Math.max(10, w * .025)}px Arial`;

    ctx.fillText(
      ($("designBrand").value || "ZAVEN").toUpperCase().slice(0, 35),
      pad,
      h * .14
    );

    // TÍTULO
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${Math.max(25, w * .09)}px Arial`;

    const words = (
      $("designTitle").value || "SUA IDEIA AQUI"
    ).toUpperCase().split(/\s+/);

    const maxWidth = w - pad * 2;
    let lines = [];
    let line = "";

    words.forEach(word => {
      const test = line ? `${line} ${word}` : word;

      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    });

    if (line) lines.push(line);

    const lineHeight = Math.max(31, w * .105);
    const titleStart = h * .39 - ((lines.length - 1) * lineHeight) / 2;

    lines.slice(0, 5).forEach((text, index) => {
      ctx.fillText(
        text,
        pad,
        titleStart + index * lineHeight,
        maxWidth
      );
    });

    // DESCRIÇÃO
    ctx.fillStyle = "#aab8cc";
    ctx.font = `${Math.max(12, w * .027)}px Arial`;

    const desc = $("designDesc").value || "";
    const descWords = desc.split(/\s+/);

    let descLine = "";
    let descLines = [];

    descWords.forEach(word => {
      const test = descLine ? `${descLine} ${word}` : word;

      if (ctx.measureText(test).width > maxWidth && descLine) {
        descLines.push(descLine);
        descLine = word;
      } else {
        descLine = test;
      }
    });

    if (descLine) descLines.push(descLine);

    descLines.slice(0, 4).forEach((text, index) => {
      ctx.fillText(
        text,
        pad,
        titleStart + lines.length * lineHeight + 22 +
        index * Math.max(17, w * .04),
        maxWidth
      );
    });

    // BOTÃO DE DESTAQUE
    const badgeY = h * .79;

    ctx.fillStyle = accent;
    ctx.fillRect(
      pad,
      badgeY,
      maxWidth,
      Math.max(42, h * .09)
    );

    ctx.fillStyle = "#fff";
    ctx.font = `bold ${Math.max(13, w * .033)}px Arial`;

    ctx.fillText(
      ($("designPrice").value || "SAIBA MAIS").toUpperCase().slice(0, 25),
      pad + 14,
      badgeY + Math.max(27, h * .057),
      maxWidth - 28
    );

    ctx.fillStyle = "#71839d";
    ctx.font = `${Math.max(9, w * .019)}px Arial`;

    ctx.fillText(
      "ZAVEN HUB  •  CRIATIVIDADE SEM LIMITES",
      pad,
      h - pad * .62
    );
  }

  [
    "designBrand",
    "designTitle",
    "designDesc",
    "designPrice",
    "designColor",
    "designFormat"
  ].forEach(id => {
    $(id).addEventListener("input", drawDesign);
  });

  $("downloadDesign").addEventListener("click", () => {
    drawDesign();

    const link = document.createElement("a");

    link.download = "zaven-design.png";
    link.href = canvas.toDataURL("image/png");

    link.click();

    toast("Arte PNG exportada.");
  });

  drawDesign();

  // CONTADOR DE TEXTO
  function updateCounter() {
    const value = $("counterText").value;

    $("charCount").textContent = value.length;

    const trimmed = value.trim();

    $("wordCount").textContent =
      trimmed ? trimmed.split(/\s+/).length : 0;
  }

  $("counterText").addEventListener("input", updateCounter);

  // FORMATADOR JSON
  function processJson(compact) {
    const output = $("jsonResult");

    try {
      const parsed = JSON.parse($("jsonInput").value);

      output.textContent = JSON.stringify(
        parsed,
        null,
        compact ? 0 : 2
      );

      output.style.color = "#91b9ff";

    } catch (error) {
      output.textContent =
        "JSON inválido. Confira vírgulas, aspas e chaves.";

      output.style.color = "#ff9a9a";
    }
  }

  $("formatJson").addEventListener("click", () => {
    processJson(false);
  });

  $("minifyJson").addEventListener("click", () => {
    processJson(true);
  });

  // GERADOR DE PALETAS
  function makePalette() {
    const holder = $("palette");

    holder.innerHTML = "";

    for (let i = 0; i < 5; i++) {
      const color = "#" +
        Math.floor(Math.random() * 16777215)
          .toString(16)
          .padStart(6, "0");

      const swatch = document.createElement("button");

      swatch.className = "swatch";
      swatch.style.background = color;
      swatch.title = `Copiar ${color}`;

      const label = document.createElement("span");

      label.textContent = color.toUpperCase();

      swatch.appendChild(label);

      swatch.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(color);
          toast(`${color.toUpperCase()} copiado.`);
        } catch {
          toast(`Cor: ${color.toUpperCase()}`);
        }
      });

      holder.appendChild(swatch);
    }
  }

  $("newPalette").addEventListener("click", makePalette);

  makePalette();

  // CALCULADORA
  $("calculate").addEventListener("click", () => {
    const aText = $("calcA").value;
    const bText = $("calcB").value;

    if (aText === "" || bText === "") {
      $("calcResult").textContent = "Preencha os dois números.";
      return;
    }

    const a = Number(aText);
    const b = Number(bText);
    const op = $("calcOp").value;

    if (op === "/" && b === 0) {
      $("calcResult").textContent =
        "Não é possível dividir por zero.";
      return;
    }

    const result =
      op === "+" ? a + b :
      op === "-" ? a - b :
      op === "*" ? a * b :
      a / b;

    $("calcResult").textContent =
      `Resultado: ${
        Number.isFinite(result)
          ? result.toLocaleString("pt-BR", {
              maximumFractionDigits: 8
            })
          : "inválido"
      }`;
  });

  // ESTIMADOR DE PROJETOS
  const money = value => {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });
  };

  $("estimateBtn").addEventListener("click", () => {
    const hours = Number($("hours").value);
    const rate = Number($("hourRate").value);
    const extra = Number($("extraCost").value);

    if (
      [hours, rate, extra].some(
        number => !Number.isFinite(number) || number < 0
      )
    ) {
      toast("Use valores válidos e não negativos.");
      return;
    }

    $("estimateTotal").textContent =
      money(hours * rate + extra);
  });

  $("estimateBtn").click();

  // BLOCO DE NOTAS
  const NOTES_KEY = "zaven_hub_notes_v1";

  try {
    $("notesArea").value =
      localStorage.getItem(NOTES_KEY) || "";
  } catch {
    $("saveState").textContent =
      "Armazenamento indisponível";
  }

  $("notesArea").addEventListener("input", () => {
    try {
      localStorage.setItem(
        NOTES_KEY,
        $("notesArea").value
      );

      $("saveState").textContent =
        "Salvo neste navegador";

    } catch {
      $("saveState").textContent =
        "Não foi possível salvar";
    }
  });

  $("clearNotes").addEventListener("click", () => {
    if (!confirm("Deseja apagar todas as anotações deste navegador?")) {
      return;
    }

    $("notesArea").value = "";

    try {
      localStorage.removeItem(NOTES_KEY);
    } catch {}

    $("saveState").textContent = "Anotações limpas";

    toast("Anotações apagadas.");
  });

  $("downloadNotes").addEventListener("click", () => {
    const blob = new Blob(
      [$("notesArea").value],
      { type: "text/plain;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "anotacoes-zaven.txt";

    link.click();

    URL.revokeObjectURL(url);

    toast("Arquivo TXT exportado.");
  });

})();
