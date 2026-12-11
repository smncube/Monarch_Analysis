const palettes = {
  monarch: ["#fff1cf", "#f6bd54", "#e66a20", "#9f2d16"],
  milkweed: ["#f0f2de", "#b9ce9a", "#648c57", "#254d3a"],
  population: ["#f1f3f8", "#b7c8df", "#6488b2", "#233e67"],
  normalized_monarch: ["#f4e9f0", "#d6a9c6", "#b35b8d", "#70264e"],
  normalized_milkweed: ["#e9f4ee", "#a9d6be", "#4e9e74", "#1b5e3c"]
};

let DATA = {};
let CONFIG = {};
let layerInfo = {};
let geoLayer = null;
let legendControl = null;

const layerSelect = document.getElementById("layerSelect");
const yearSelect = document.getElementById("yearSelect");

const map = L.map("map", { preferCanvas: true });
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 18,
  attribution: "&copy; OpenStreetMap contributors"
}).addTo(map);

L.control.scale({
  position: "bottomleft",
  imperial: true,
  metric: true,
  maxWidth: 160
}).addTo(map);

const NorthArrow = L.Control.extend({
  options: { position: "topright" },
  onAdd: function () {
    const div = L.DomUtil.create("div", "north-arrow");
    div.setAttribute("aria-label", "North arrow");
    div.innerHTML = `
      <span>N</span>
      <svg width="22" height="28" viewBox="0 0 24 30" aria-hidden="true">
        <polygon points="12,2 4,26 12,21" fill="#242820" />
        <polygon points="12,2 20,26 12,21" fill="#9ea398" />
      </svg>
    `;
    return div;
  }
});
new NorthArrow().addTo(map);

function formatNumber(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return `N/A (< ${CONFIG.min_pop || 100} residents)`;
  }
  return Number(value).toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function colorFor(value, max, palette) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return "#d8d7d0";
  }
  const v = Math.max(0, Number(value));
  if (v === 0) return "#f3f0e8";
  const t = Math.min(1, Math.sqrt(v / Math.max(1, max)));
  const index = Math.min(3, Math.floor(t * 4));
  return palette[index];
}

function popupContent(p) {
  const population = Number.isFinite(Number(p.population))
    ? Number(p.population).toLocaleString("en-US", { maximumFractionDigits: 0 })
    : "No data";
  return `<div class="hex-popup">
    <strong>Hexagon ${p.hex_id}</strong><br>
    Monarch records this year: ${formatNumber(p.monarch_count)}<br>
    Milkweed records this year: ${formatNumber(p.milkweed_count)}<br>
    Monarch records, 2020–2025: ${formatNumber(p.monarch_total)}<br>
    Milkweed records, 2020–2025: ${formatNumber(p.milkweed_total)}<br>
    Estimated residents: ${population}<br>
    Monarch per 10,000 residents: ${formatNumber(p.monarch_per_10000_people)}<br>
    Milkweed per 10,000 residents: ${formatNumber(p.milkweed_per_10000_people)}
  </div>`;
}

function updateSummary(features, year) {
  let monarch = 0;
  let milkweed = 0;
  let population = 0;

  features.forEach(f => {
    const p = f.properties || {};
    monarch += Number(p.monarch_count) || 0;
    milkweed += Number(p.milkweed_count) || 0;
    population += Number(p.population) || 0;
  });

  document.getElementById("stat1").textContent = formatNumber(monarch);
  document.getElementById("stat2").textContent = formatNumber(milkweed);
  document.getElementById("stat3").textContent =
    population.toLocaleString("en-US", { maximumFractionDigits: 0 });
  document.getElementById("stat1Label").textContent = `Monarch records · ${year}`;
  document.getElementById("stat2Label").textContent = `Milkweed records · ${year}`;
}

function updateLegend(layer) {
  if (legendControl) map.removeControl(legendControl);
  const info = layerInfo[layer];
  const colors = palettes[layer];
  legendControl = L.control({ position: "bottomright" });

  legendControl.onAdd = function () {
    const div = L.DomUtil.create("div", "legend");
    div.innerHTML = `
      <div class="legend-title">${info.title}</div>
      <div class="legend-bar" style="background:linear-gradient(to right,${colors.join(",")})"></div>
      <div class="legend-labels">
        <span>0</span><span>${formatNumber(info.max)}</span>
      </div>
      <div style="margin-top:7px;color:#666">${info.unit}</div>
      <div style="margin-top:5px;color:#666">Gray = excluded / missing</div>`;
    return div;
  };
  legendControl.addTo(map);
}

function renderMap() {
  const year = yearSelect.value;
  const layer = layerSelect.value;
  const info = layerInfo[layer];
  const collection = DATA[String(year)];

  yearSelect.disabled = info.isCumulative;

  if (!collection || !Array.isArray(collection.features)) {
    console.error("Missing GeoJSON for year", year);
    return;
  }

  if (geoLayer) map.removeLayer(geoLayer);

  geoLayer = L.geoJSON(collection, {
    style: function (feature) {
      const p = feature.properties || {};
      const value = p[info.field];
      return {
        fillColor: colorFor(value, info.max, palettes[layer]),
        fillOpacity: 0.82,
        color: "#ffffff",
        weight: 0.45
      };
    },
    onEachFeature: function (feature, featureLayer) {
      featureLayer.bindPopup(popupContent(feature.properties || {}));
      featureLayer.bindTooltip(
        "Hexagon " + (feature.properties || {}).hex_id,
        { sticky: true }
      );
    }
  }).addTo(map);

  updateLegend(layer);
  updateSummary(collection.features, year);
}

async function initAtlas() {
  try {
    const [configRes, dataRes] = await Promise.all([
      fetch("data/atlas_config.json"),
      fetch("data/atlas_data.json")
    ]);

    if (!configRes.ok || !dataRes.ok) {
      throw new Error("Failed to load atlas JSON files.");
    }

    CONFIG = await configRes.json();
    DATA = await dataRes.json();

    document.getElementById("minPopText").textContent = CONFIG.min_pop;

    layerInfo = {
      monarch: {
        title: "Monarch observations",
        unit: "records",
        field: "monarch_count",
        max: CONFIG.limits.monarch,
        isCumulative: false
      },
      milkweed: {
        title: "Common milkweed observations",
        unit: "records",
        field: "milkweed_count",
        max: CONFIG.limits.milkweed,
        isCumulative: false
      },
      population: {
        title: "Estimated population",
        unit: "residents",
        field: "population",
        max: CONFIG.limits.population,
        isCumulative: true
      },
      normalized_monarch: {
        title: "Monarch records per 10,000 residents",
        unit: "records / 10,000 residents",
        field: "monarch_per_10000_people",
        max: CONFIG.limits.normalized_monarch,
        isCumulative: true
      },
      normalized_milkweed: {
        title: "Milkweed records per 10,000 residents",
        unit: "records / 10,000 residents",
        field: "milkweed_per_10000_people",
        max: CONFIG.limits.normalized_milkweed,
        isCumulative: true
      }
    };

    const [minLng, minLat, maxLng, maxLat] = CONFIG.bounds;
    map.fitBounds(
      [
        [minLat, minLng],
        [maxLat, maxLng]
      ],
      { padding: [12, 12] }
    );

    layerSelect.addEventListener("change", renderMap);
    yearSelect.addEventListener("change", renderMap);
    renderMap();
  } catch (err) {
    console.error(err);
    alert("Could not load map data. If running locally, serve this directory over HTTP (e.g., python -m http.server).");
  }
}

initAtlas();