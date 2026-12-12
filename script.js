
"use strict";

// ==========================================
// ZAVEN EARTH - SISTEMA DE OBSERVAÇÃO
// NASA GIBS + NASA EONET + OPENSTREETMAP
// ==========================================

const $ = (id) => document.getElementById(id);

const eventList = $("eventList");
const eventCount = $("eventCount");
const connectionStatus = $("connectionStatus");
const mapStatus = $("mapStatus");
const imageDateInput = $("imageDate");
const imageDateLabel = $("imageDateLabel");

const NASA_BASE =
    "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best";

const EONET_API =
    "https://eonet.gsfc.nasa.gov/api/v3/events/geojson";

let eventsLayer = L.layerGroup();
let satelliteLayer = null;
let loadedEvents = [];

// ==========================================
// DATAS
// ==========================================

function getDateOffset(days) {
    const date = new Date();

    date.setUTCDate(date.getUTCDate() + days);

    return date.toISOString().slice(0, 10);
}

const today = getDateOffset(0);
const defaultDate = getDateOffset(-3);

imageDateInput.max = today;
imageDateInput.min = getDateOffset(-30);
imageDateInput.value = defaultDate;

// ==========================================
// MAPA
// ==========================================

const map = L.map("map", {
    center: [0, 0],
    zoom: 2,
    minZoom: 2,
    maxZoom: 9,
    worldCopyJump: true
});

const streetLayer = L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }
).addTo(map);

eventsLayer.addTo(map);

// ==========================================
// IMAGENS NASA GIBS
// ==========================================

function applySatelliteImage() {

    const layer = $("satelliteSelect").value;
    const date = imageDateInput.value;

    if (!date || date > today) {
        alert("Escolha uma data válida.");
        return;
    }

    if (satelliteLayer) {
        map.removeLayer(satelliteLayer);
    }

    const url =
        `${NASA_BASE}/${layer}/default/${date}/` +
        `GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`;

    satelliteLayer = L.tileLayer(url, {
        minZoom: 0,
        maxZoom: 9,
        maxNativeZoom: 9,
        opacity: 0.88,
        attribution: "NASA GIBS"
    });

    satelliteLayer.on("tileerror", () => {
        mapStatus.textContent = "VERIFICAR DATA";
    });

    satelliteLayer.on("tileload", () => {
        mapStatus.textContent = "IMAGEM CARREGADA";
    });

    satelliteLayer.addTo(map);

    imageDateLabel.textContent =
        "DATA DA IMAGEM: " + date;

    $("imageSource").textContent =
        layer.includes("Terra") ? "NASA TERRA" : "NASA AQUA";
}

// ==========================================
// CATEGORIAS DOS EVENTOS
// ==========================================

function getCategoryName(categories) {

    if (!Array.isArray(categories)) {
        return "Evento natural";
    }

    return categories
        .map(category => {
            if (typeof category === "string") {
                return category;
            }

            return category.title || category.id || "";
        })
        .filter(Boolean)
        .join(", ") || "Evento natural";
}

// ==========================================
// LOCALIZAÇÃO DOS EVENTOS
// ==========================================

function getCoordinates(geometry) {

    if (!geometry || !geometry.coordinates) {
        return null;
    }

    const coordinates = geometry.coordinates;

    if (geometry.type === "Point") {
        return [coordinates[1], coordinates[0]];
    }

    let points = [];

    if (geometry.type === "Polygon") {
        points = coordinates[0] || [];
    }

    if (geometry.type === "MultiPolygon") {
        points = coordinates[0]?.[0] || [];
    }

    if (geometry.type === "LineString") {
        points = coordinates;
    }

    if (geometry.type === "MultiPoint") {
        points = coordinates;
    }

    if (!points.length) {
        return null;
    }

    const validPoints = points.filter(point =>
        Array.isArray(point) &&
        Number.isFinite(point[0]) &&
        Number.isFinite(point[1])
    );

    if (!validPoints.length) {
        return null;
    }

    const longitude =
        validPoints.reduce((sum, point) => sum + point[0], 0) /
        validPoints.length;

    const latitude =
        validPoints.reduce((sum, point) => sum + point[1], 0) /
        validPoints.length;

    return [latitude, longitude];
}

// ==========================================
// POPUP SEGURO
// ==========================================

function createPopup(properties) {

    const container = document.createElement("div");

    const title = document.createElement("strong");
    title.textContent = properties.title || "Evento natural";

    const category = document.createElement("p");
    category.textContent =
        "Categoria: " + getCategoryName(properties.categories);

    const date = document.createElement("p");
    date.textContent =
        "Data: " + (properties.date || "Não informada");

    container.append(title, category, date);

    if (properties.description) {
        const description = document.createElement("p");
        description.textContent = properties.description;
        container.appendChild(description);
    }

    if (properties.link) {
        const link = document.createElement("a");

        link.href = properties.link;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Consultar evento na NASA";

        container.appendChild(link);
    }

    return container;
}

// ==========================================
// EXIBIR EVENTOS NO MAPA
// ==========================================

function displayEvents(features) {

    eventsLayer.clearLayers();

    const visibleEvents = [];

    features.forEach(feature => {

        const properties = feature.properties || {};
        const position = getCoordinates(feature.geometry);

        if (!position) return;

        const marker = L.circleMarker(position, {
            radius: 7,
            color: "#48a5ff",
            fillColor: "#1685ff",
            fillOpacity: 0.85,
            weight: 2
        });

        marker.bindPopup(createPopup(properties));

        marker.addTo(eventsLayer);

        visibleEvents.push({
            properties,
            position,
            marker
        });

    });

    loadedEvents = visibleEvents;

    renderEventList();

    eventCount.textContent = visibleEvents.length;

    $("mapStatus").textContent = "MAPA ATIVO";
}

// ==========================================
// LISTA DE EVENTOS
// ==========================================

function renderEventList() {

    eventList.replaceChildren();

    if (!loadedEvents.length) {

        const empty = document.createElement("p");

        empty.className = "loading";
        empty.textContent = "Nenhum evento encontrado nesta categoria.";

        eventList.appendChild(empty);

        return;
    }

    loadedEvents.forEach(event => {

        const properties = event.properties;

        const item = document.createElement("article");
        item.className = "event-item";

        const title = document.createElement("h4");
        title.textContent = properties.title || "Evento natural";

        const description = document.createElement("p");

        description.textContent =
            properties.description ||
            "Não há descrição disponível para este evento.";

        const category = document.createElement("span");

        category.className = "event-category";

        category.textContent =
            getCategoryName(properties.categories).toUpperCase();

        item.append(title, description, category);

        item.addEventListener("click", () => {

            map.setView(event.position, 6);

            event.marker.openPopup();

        });

        eventList.appendChild(item);

    });
}

// ==========================================
// BUSCAR EVENTOS NA NASA EONET
// ==========================================

async function loadEvents() {

    eventList.replaceChildren();

    const loading = document.createElement("p");

    loading.className = "loading";
    loading.textContent = "Consultando NASA EONET...";

    eventList.appendChild(loading);

    const category = $("categoryFilter").value;

    const params = new URLSearchParams({
        status: "open",
        days: "30",
        limit: "200"
    });

    if (category !== "all") {
        params.set("category", category);
    }

    try {

        const response = await fetch(
            `${EONET_API}?${params.toString()}`,
            { cache: "no-store" }
        );

        if (!response.ok) {
            throw new Error("A NASA EONET respondeu com erro.");
        }

        const data = await response.json();

        if (!Array.isArray(data.features)) {
            throw new Error("Formato de dados inesperado.");
        }

        displayEvents(data.features);

        connectionStatus.textContent = "DADOS CONECTADOS";

        $("refreshButton").textContent = "↻ ATUALIZAR DADOS";

    } catch (error) {

        console.error("Erro EONET:", error);

        eventList.replaceChildren();

        const errorMessage = document.createElement("p");

        errorMessage.className = "loading";
        errorMessage.textContent =
            "Não foi possível carregar os eventos. " +
            "Verifique sua conexão e tente novamente.";

        eventList.appendChild(errorMessage);

        eventCount.textContent = "--";

        connectionStatus.textContent = "ERRO DE CONEXÃO";

    }
}

// ==========================================
// BOTÕES
// ==========================================

$("applyImageButton").addEventListener(
    "click",
    applySatelliteImage
);

$("refreshButton").addEventListener(
    "click",
    loadEvents
);

$("categoryFilter").addEventListener(
    "change",
    loadEvents
);

// ==========================================
// INICIALIZAÇÃO
// ==========================================

map.whenReady(() => {

    mapStatus.textContent = "MAPA ATIVO";

    applySatelliteImage();

    loadEvents();

});

// ==========================================
// ATUALIZAÇÃO AUTOMÁTICA
// ==========================================

// Atualiza os eventos a cada 15 minutos.

setInterval(() => {
    loadEvents();
}, 15 * 60 * 1000);
