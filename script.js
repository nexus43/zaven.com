
const canvas = document.getElementById("artCanvas");
const ctx = canvas.getContext("2d");

const fields = {
    company: document.getElementById("company"),
    title: document.getElementById("title"),
    description: document.getElementById("description"),
    price: document.getElementById("price"),
    extra: document.getElementById("extra"),
    primary: document.getElementById("primaryColor"),
    accent: document.getElementById("accentColor"),
    background: document.getElementById("backgroundColor"),
    template: document.getElementById("template"),
    format: document.getElementById("format")
};

let productImage = null;

const original = {
    company: "SUA EMPRESA",
    title: "SUPER OFERTA",
    description: "Aproveite esta oportunidade especial!",
    price: "49,90",
    extra: "OFERTA POR TEMPO LIMITADO",
    primary: "#1769ff",
    accent: "#00d5ff",
    background: "#080d18",
    template: "modern",
    format: "square"
};

const formats = {
    square: [1080, 1080],
    portrait: [1080, 1350],
    story: [1080, 1920]
};

function getData() {
    return {
        company: fields.company.value.trim() || "SUA EMPRESA",
        title: fields.title.value.trim() || "SUA PROMOÇÃO",
        description: fields.description.value.trim(),
        price: fields.price.value.trim(),
        extra: fields.extra.value.trim(),
        primary: fields.primary.value,
        accent: fields.accent.value,
        background: fields.background.value,
        template: fields.template.value,
        format: fields.format.value
    };
}

function roundedRect(x, y, w, h, r, color) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = color;
    ctx.fill();
}

function drawText(text, x, y, maxWidth, fontSize, color, weight = "bold", align = "left") {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${fontSize}px Arial`;
    ctx.textAlign = align;
    ctx.textBaseline = "alphabetic";

    const words = text.split(/\s+/);
    let line = "";
    let lines = [];

    for (const word of words) {
        const test = line ? line + " " + word : word;

        if (ctx.measureText(test).width > maxWidth && line) {
            lines.push(line);
            line = word;
        } else {
            line = test;
        }
    }

    if (line) lines.push(line);

    lines.forEach((item, index) => {
        ctx.fillText(item, x, y + index * fontSize * 1.2, maxWidth);
    });

    return lines.length * fontSize * 1.2;
}

function drawImageCover(img, x, y, w, h) {
    const imageRatio = img.width / img.height;
    const areaRatio = w / h;

    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;

    if (imageRatio > areaRatio) {
        sw = img.height * areaRatio;
        sx = (img.width - sw) / 2;
    } else {
        sh = img.width / areaRatio;
        sy = (img.height - sh) / 2;
    }

    ctx.save();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 30);
    ctx.clip();

    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);

    ctx.restore();
}

function drawDecorations(w, h, color, accent) {
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, accent);

    ctx.save();
    ctx.globalAlpha = 0.13;

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(w * 0.88, h * 0.12, w * 0.28, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(w * 0.05, h * 0.85, w * 0.24, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function drawBackground(data, w, h) {
    if (data.template === "elegant") {
        ctx.fillStyle = "#17130f";
    } else {
        ctx.fillStyle = data.background;
    }

    ctx.fillRect(0, 0, w, h);

    if (data.template === "modern") {
        drawDecorations(w, h, data.primary, data.accent);

        const gradient = ctx.createLinearGradient(0, 0, w, h);
        gradient.addColorStop(0, data.background);
        gradient.addColorStop(1, data.primary + "55");

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, w, h);
    }

    if (data.template === "minimal") {
        ctx.fillStyle = data.background;
        ctx.fillRect(0, 0, w, h);
    }

    if (data.template === "sale") {
        ctx.fillStyle = data.primary;
        ctx.beginPath();
        ctx.moveTo(w * 0.65, 0);
        ctx.lineTo(w, 0);
        ctx.lineTo(w, h);
        ctx.lineTo(w * 0.8, h);
        ctx.fill();

        ctx.fillStyle = data.accent;
        ctx.globalAlpha = 0.16;
        ctx.fillRect(0, h * 0.75, w, h * 0.25);
        ctx.globalAlpha = 1;
    }

    if (data.template === "elegant") {
        ctx.strokeStyle = "#c9a66b";
        ctx.lineWidth = 4;
        ctx.strokeRect(35, 35, w - 70, h - 70);
    }
}

function render() {
    const data = getData();
    const [w, h] = formats[data.format];

    canvas.width = w;
    canvas.height = h;

    const scale = w / 1080;
    const story = data.format === "story";

    const margin = 75 * scale;
    const center = w / 2;

    drawBackground(data, w, h);

    const isElegant = data.template === "elegant";
    const textColor = isElegant ? "#f4e8d1" : "#ffffff";
    const muted = isElegant ? "#c9bba7" : "#c4d3e8";

    // Marca
    const brandY = story ? 125 : 105;

    ctx.fillStyle = isElegant ? "#c9a66b" : data.accent;
    ctx.fillRect(margin, brandY - 23 * scale, 7 * scale, 37 * scale);

    drawText(
        data.company.toUpperCase(),
        margin + 22 * scale,
        brandY,
        w - margin * 2,
        28 * scale,
        textColor
    );

    // Linha decorativa
    ctx.fillStyle = isElegant ? "#c9a66b" : data.primary;
    ctx.fillRect(margin, brandY + 35 * scale, w - margin * 2, 3 * scale);

    // Conteúdo principal
    const titleY = story ? 300 : 235;
    const titleSize = story ? 90 : 82;

    const titleHeight = drawText(
        data.title.toUpperCase(),
        margin,
        titleY,
        w - margin * 2,
        titleSize * scale,
        textColor
    );

    const descriptionY = titleY + titleHeight + 20 * scale;

    drawText(
        data.description,
        margin,
        descriptionY,
        w - margin * 2,
        30 * scale,
        muted,
        "normal"
    );

    // Área da imagem
    const imageY = story ? 650 : 440;
    const imageHeight = story ? 520 : 390;

    const imageX = margin;
    const imageWidth = w - margin * 2;

    if (productImage) {
        drawImageCover(
            productImage,
            imageX,
            imageY,
            imageWidth,
            imageHeight
        );
    } else {
        const placeholder = ctx.createLinearGradient(
            imageX, imageY, imageX + imageWidth, imageY + imageHeight
        );

        placeholder.addColorStop(0, data.primary);
        placeholder.addColorStop(1, data.background);

        roundedRect(
            imageX,
            imageY,
            imageWidth,
            imageHeight,
            30 * scale,
            placeholder
        );

        ctx.save();
        ctx.fillStyle = "#ffffff";
        ctx.globalAlpha = 0.14;
        ctx.font = `bold ${100 * scale}px Arial`;
        ctx.textAlign = "center";
        ctx.fillText("Z", center, imageY + imageHeight / 2 + 35 * scale);
        ctx.restore();

        drawText(
            "SUA IMAGEM AQUI",
            center,
            imageY + imageHeight / 2 + 100 * scale,
            imageWidth - 30,
            22 * scale,
            "#ffffff",
            "bold",
            "center"
        );
    }

    // Preço e informações
    const bottomY = imageY + imageHeight + 95 * scale;

    if (data.price) {
        const priceGradient = ctx.createLinearGradient(
            margin, bottomY, w - margin, bottomY
        );

        priceGradient.addColorStop(0, data.primary);
        priceGradient.addColorStop(1, data.accent);

        roundedRect(
            margin,
            bottomY - 58 * scale,
            w - margin * 2,
            155 * scale,
            22 * scale,
            priceGradient
        );

        drawText(
            "POR APENAS",
            margin + 30 * scale,
            bottomY - 15 * scale,
            w - margin * 2 - 60 * scale,
            20 * scale,
            "#ffffff"
        );

        drawText(
            "R$ " + data.price,
            margin + 30 * scale,
            bottomY + 65 * scale,
            w - margin * 2 - 60 * scale,
            66 * scale,
            "#ffffff"
        );
    }

    // Texto adicional
    const footerY = h - 105 * scale;

    if (data.extra) {
        drawText(
            data.extra.toUpperCase(),
            center,
            footerY,
            w - margin * 2,
            23 * scale,
            textColor,
            "bold",
            "center"
        );
    }

    // Assinatura
    ctx.save();
    ctx.globalAlpha = 0.65;

    drawText(
        "CRIADO COM ZAVEN DESIGN",
        center,
        h - 48 * scale,
        w - margin * 2,
        15 * scale,
        muted,
        "bold",
        "center"
    );

    ctx.restore();

    document.getElementById("resolution").textContent =
        `${w} × ${h}`;

    document.getElementById("primaryValue").textContent =
        data.primary.toUpperCase();

    document.getElementById("accentValue").textContent =
        data.accent.toUpperCase();

    document.getElementById("backgroundValue").textContent =
        data.background.toUpperCase();
}

// Atualização automática
Object.values(fields).forEach(field => {
    field.addEventListener("input", render);
    field.addEventListener("change", render);
});

// Upload de imagem
document.getElementById("imageUpload").addEventListener("change", event => {
    const file = event.target.files[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        alert("Selecione uma imagem JPG, PNG ou WEBP.");
        event.target.value = "";
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        alert("A imagem deve ter no máximo 10 MB.");
        event.target.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = () => {
        const img = new Image();

        img.onload = () => {
            productImage = img;
            render();
        };

        img.onerror = () => {
            alert("Não foi possível carregar essa imagem.");
        };

        img.src = reader.result;
    };

    reader.readAsDataURL(file);
});

// Remover imagem
document.getElementById("removeImage").addEventListener("click", () => {
    productImage = null;
    document.getElementById("imageUpload").value = "";
    render();
});

// Restaurar configurações
function resetEditor() {
    Object.keys(original).forEach(key => {
        fields[key].value = original[key];
    });

    productImage = null;
    document.getElementById("imageUpload").value = "";

    render();
}

document.getElementById("resetBtn").addEventListener("click", resetEditor);

// Exportar PNG
function downloadArt() {
    render();

    canvas.toBlob(blob => {
        if (!blob) {
            alert("Não foi possível gerar a imagem.");
            return;
        }

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "zaven-arte-promocional.png";

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
}

document.getElementById("downloadBtn").addEventListener("click", downloadArt);
document.getElementById("downloadTop").addEventListener("click", downloadArt);

// Inicialização
render();
