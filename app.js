"use strict";

// ===== Data: Yarn categories (CYC-aligned, m/100g ranges) =====
// Average consumption is rough estimate of meters of yarn per cm^2 of fabric in stockinette/sc.
const YARN_CATEGORIES = [
  { id: 0, name: "0 — Кружевная (Lace)",   minM: 600, maxM: 9999, type: "Тонкая, паутинка",   hookMin: 1.4, hookMax: 2.25, needleMin: 1.5, needleMax: 2.25, consumPerCm2: 0.10, wpiRange: "30+" },
  { id: 1, name: "1 — Тонкая (Super Fine)", minM: 400, maxM: 600,  type: "Носочная, фингеринг", hookMin: 2.25, hookMax: 3.5,  needleMin: 2.25, needleMax: 3.25, consumPerCm2: 0.15, wpiRange: "14–30" },
  { id: 2, name: "2 — Лёгкая (Fine)",       minM: 280, maxM: 400,  type: "Спортивная",          hookMin: 3.5,  hookMax: 4.5,  needleMin: 3.25, needleMax: 3.75, consumPerCm2: 0.20, wpiRange: "12–14" },
  { id: 3, name: "3 — Средняя (Light)",     minM: 200, maxM: 280,  type: "DK / лёгкая камвольная", hookMin: 4.5, hookMax: 5.5, needleMin: 3.75, needleMax: 4.5, consumPerCm2: 0.25, wpiRange: "11–12" },
  { id: 4, name: "4 — Плотная (Medium)",    minM: 140, maxM: 200,  type: "Камвольная, Aran",    hookMin: 5.5,  hookMax: 6.5,  needleMin: 4.5,  needleMax: 5.5,  consumPerCm2: 0.32, wpiRange: "9–11" },
  { id: 5, name: "5 — Объёмная (Bulky)",    minM: 80,  maxM: 140,  type: "Толстая",             hookMin: 6.5,  hookMax: 9.0,  needleMin: 5.5,  needleMax: 8.0,  consumPerCm2: 0.42, wpiRange: "7–9" },
  { id: 6, name: "6 — Сверхобъёмная",       minM: 40,  maxM: 80,   type: "Super Bulky",         hookMin: 9.0,  hookMax: 15.0, needleMin: 8.0,  needleMax: 12.0, consumPerCm2: 0.58, wpiRange: "5–7" },
  { id: 7, name: "7 — Джамбо (Jumbo)",      minM: 0,   maxM: 40,   type: "Очень толстая",        hookMin: 15.0, hookMax: 25.0, needleMin: 12.0, needleMax: 25.0, consumPerCm2: 0.85, wpiRange: "<5" },
];

function categoryFromMeters(mPer100g) {
  if (!mPer100g || mPer100g <= 0) return null;
  return YARN_CATEGORIES.find(c => mPer100g >= c.minM && mPer100g < c.maxM) || YARN_CATEGORIES[YARN_CATEGORIES.length - 1];
}

function fmt(n, digits = 1) {
  if (n === null || n === undefined || !isFinite(n)) return "—";
  return Number(n).toLocaleString("ru-RU", { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}

// ===== Tabs =====
const tabs = document.querySelectorAll(".tab");
const panels = document.querySelectorAll(".panel");
tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    const id = tab.dataset.tab;
    tabs.forEach(t => { t.classList.toggle("is-active", t === tab); t.setAttribute("aria-selected", t === tab); });
    panels.forEach(p => p.classList.toggle("is-active", p.id === "panel-" + id));
  });
});

// ===== Theme toggle =====
const themeToggle = document.getElementById("theme-toggle");
const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
let currentTheme = prefersDark ? "dark" : "light";
function applyTheme() { document.documentElement.setAttribute("data-theme", currentTheme); }
applyTheme();
themeToggle.addEventListener("click", () => {
  currentTheme = currentTheme === "dark" ? "light" : "dark";
  applyTheme();
});

// ===== Helpers =====
function getNum(id) {
  const el = document.getElementById(id);
  if (!el || el.value === "" || el.value === null) return null;
  const v = Number(el.value);
  return isFinite(v) ? v : null;
}
function markError(ids = [], message = "Заполните корректные числовые значения.") {
  ids.forEach(id => { const el = document.getElementById(id); if (el) el.classList.add("is-error"); });
  return `<div class="error-msg" data-testid="text-error"><strong>Ошибка.</strong> ${message}</div>`;
}
function clearErrors(ids = []) {
  ids.forEach(id => { const el = document.getElementById(id); if (el) el.classList.remove("is-error"); });
}

// ===== Build category scale table =====
(function buildScaleTable() {
  const tbody = document.querySelector("#th-scale-table tbody");
  YARN_CATEGORIES.forEach(c => {
    const tr = document.createElement("tr");
    tr.dataset.cat = c.id;
    const range = c.minM === 0 ? `< ${c.maxM}` : (c.maxM >= 9999 ? `> ${c.minM}` : `${c.minM}–${c.maxM}`);
    tr.innerHTML = `
      <td>${c.name}</td>
      <td>${range}</td>
      <td>${c.type}</td>
      <td>${c.hookMin}–${c.hookMax}</td>
      <td>${c.needleMin}–${c.needleMax}</td>
    `;
    tbody.appendChild(tr);
  });
})();

function highlightCategoryRow(catId) {
  document.querySelectorAll("#th-scale-table tbody tr").forEach(tr => {
    tr.classList.toggle("is-highlight", Number(tr.dataset.cat) === catId);
  });
}

// ===== TAB 1: Толщина пряжи =====
const thCalcBtn = document.getElementById("th-calc");
const thResetBtn = document.getElementById("th-reset");
const thResult = document.getElementById("th-result");

function calcThickness() {
  clearErrors(["th-length", "th-weight"]);
  const length = getNum("th-length");
  const weight = getNum("th-weight");

  if (!length || length <= 0 || !weight || weight <= 0) {
    thResult.innerHTML = markError(
      [!length || length <= 0 ? "th-length" : null, !weight || weight <= 0 ? "th-weight" : null].filter(Boolean),
      "Введите положительные значения длины и веса."
    );
    return;
  }

  const mPer100g = (length / weight) * 100;
  const tex = (weight / length) * 1000;
  const nm = 1000 / tex;
  // Empirical: WPI ≈ 0.8 × √(m/100g). Calibrated to CYC: DK ~12 at 240, Bulky ~8 at 100, Lace ~25+ at 700.
  const wpi = Math.round(0.8 * Math.sqrt(mPer100g) * 10) / 10;
  const cat = categoryFromMeters(mPer100g);

  highlightCategoryRow(cat ? cat.id : -1);

  thResult.innerHTML = `
    <div class="result-hero">
      <span class="label">Метраж приведённый</span>
      <div class="value" data-testid="text-thickness-m100g">${fmt(mPer100g, 0)} <span style="font-size:.5em;color:var(--text-muted);font-weight:500;font-family:var(--font-body)">м / 100 г</span></div>
      <div class="sub">${cat ? cat.name : ""}</div>
    </div>
    <div class="result-row"><span class="result-label">Категория</span><strong class="result-value" data-testid="text-thickness-category">${cat ? cat.name.split(" — ")[0] : "—"}</strong></div>
    <div class="result-row"><span class="result-label">Тип пряжи</span><strong class="result-value" data-testid="text-thickness-type">${cat ? cat.type : "—"}</strong></div>
    <div class="result-row"><span class="result-label">WPI (обвитий на дюйм)</span><strong class="result-value" data-testid="text-thickness-wpi">${fmt(wpi, 1)} <span class="unit">≈ ${cat ? cat.wpiRange : ""}</span></strong></div>
    <div class="result-row"><span class="result-label">Текс (г/1000 м)</span><strong class="result-value" data-testid="text-thickness-tex">${fmt(tex, 1)}</strong></div>
    <div class="result-row"><span class="result-label">Nm (м/г)</span><strong class="result-value" data-testid="text-thickness-nm">${fmt(nm, 2)}</strong></div>
    <div class="result-row"><span class="result-label">Рекомендуемый крючок</span><strong class="result-value" data-testid="text-thickness-hook">${cat ? cat.hookMin + "–" + cat.hookMax + " мм" : "—"}</strong></div>
    <div class="result-row"><span class="result-label">Рекомендуемые спицы</span><strong class="result-value" data-testid="text-thickness-needles">${cat ? cat.needleMin + "–" + cat.needleMax + " мм" : "—"}</strong></div>
    <div class="callout"><strong>Помните:</strong> WPI и категория — ориентиры. Для точного подбора инструмента всегда вяжите образец 10×10 см.</div>
  `;
}
thCalcBtn.addEventListener("click", calcThickness);
thResetBtn.addEventListener("click", () => {
  document.getElementById("th-length").value = "";
  document.getElementById("th-weight").value = "";
  clearErrors(["th-length", "th-weight"]);
  highlightCategoryRow(-1);
  thResult.innerHTML = `<div class="empty"><svg viewBox="0 0 64 64" width="56" height="56"><circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".35"/><path d="M14 32q18-22 36 0M14 32q18 22 36 0" stroke="currentColor" stroke-width="1.5" fill="none" opacity=".35"/></svg><p>Введите параметры мотка, чтобы увидеть категорию пряжи.</p></div>`;
});

// ===== TAB 2: Подбор крючка =====
const hkMode = document.getElementById("hk-mode");
const hkMetersFields = document.getElementById("hk-meters-fields");
const hkCatFields = document.getElementById("hk-cat-fields");
const hkCatSelect = document.getElementById("hk-category");
const hkResult = document.getElementById("hk-result");

// Populate categories
YARN_CATEGORIES.forEach(c => {
  const opt = document.createElement("option");
  opt.value = c.id;
  opt.textContent = c.name;
  hkCatSelect.appendChild(opt);
});
hkCatSelect.value = "4";

hkMode.addEventListener("change", () => {
  const isMeters = hkMode.value === "meters";
  hkMetersFields.hidden = !isMeters;
  hkCatFields.hidden = isMeters;
});

function purposeShift(p) {
  if (p === "dense") return -0.75;
  if (p === "airy") return 0.75;
  return 0;
}
function purposeLabel(p) {
  return { dense: "плотное полотно", airy: "воздушное полотно", balanced: "сбалансированное полотно" }[p] || p;
}

document.getElementById("hk-calc").addEventListener("click", () => {
  clearErrors(["hk-length", "hk-weight"]);
  let cat;
  let mPer100g = null;

  if (hkMode.value === "meters") {
    const len = getNum("hk-length");
    const w = getNum("hk-weight");
    if (!len || len <= 0 || !w || w <= 0) {
      hkResult.innerHTML = markError(
        [!len || len <= 0 ? "hk-length" : null, !w || w <= 0 ? "hk-weight" : null].filter(Boolean),
        "Введите длину и вес мотка."
      );
      return;
    }
    mPer100g = (len / w) * 100;
    cat = categoryFromMeters(mPer100g);
  } else {
    cat = YARN_CATEGORIES.find(c => c.id === Number(hkCatSelect.value));
  }

  if (!cat) { hkResult.innerHTML = `<div class="error-msg">Не удалось определить категорию пряжи.</div>`; return; }

  const purpose = document.getElementById("hk-purpose").value;
  const shift = purposeShift(purpose);
  const hMin = Math.max(0.5, cat.hookMin + shift);
  const hMax = Math.max(hMin, cat.hookMax + shift);
  const nMin = Math.max(0.5, cat.needleMin + shift);
  const nMax = Math.max(nMin, cat.needleMax + shift);
  const hRec = Math.round(((hMin + hMax) / 2) * 4) / 4; // round to .25

  hkResult.innerHTML = `
    <div class="result-hero">
      <span class="label">Рекомендованный крючок</span>
      <div class="value" data-testid="text-hook-recommended">${fmt(hRec, 2)} <span style="font-size:.5em;color:var(--text-muted);font-weight:500;font-family:var(--font-body)">мм</span></div>
      <div class="sub">для ${purposeLabel(purpose)}</div>
    </div>
    <div class="result-row"><span class="result-label">Категория пряжи</span><strong class="result-value" data-testid="text-hook-category">${cat.name.split(" — ")[0]} · ${cat.type}</strong></div>
    ${mPer100g ? `<div class="result-row"><span class="result-label">Метраж</span><strong class="result-value">${fmt(mPer100g,0)} м/100 г</strong></div>` : ""}
    <div class="result-row"><span class="result-label">Крючок (диапазон)</span><strong class="result-value" data-testid="text-hook-range">${fmt(hMin,2)}–${fmt(hMax,2)} мм</strong></div>
    <div class="result-row"><span class="result-label">Спицы (диапазон)</span><strong class="result-value" data-testid="text-needles-range">${fmt(nMin,2)}–${fmt(nMax,2)} мм</strong></div>
    <div class="callout">
      ${purpose === "dense" ? "<strong>Плотное полотно:</strong> крючок взят на ~0.75 мм меньше — идеально для амигуруми, сумок, корзин." : ""}
      ${purpose === "airy" ? "<strong>Воздушное полотно:</strong> крючок крупнее — для шалей, ажурных салфеток и летних топов." : ""}
      ${purpose === "balanced" ? "<strong>Сбалансированное полотно:</strong> универсальный выбор для одежды и аксессуаров." : ""}
    </div>
  `;
});

// ===== TAB 3: Расчёт изделия =====
// Presets — average garment "area" mapping. body = approximate fabric area in cm^2 for size SM, scaled by sizeFactor.
const GARMENT_PRESETS = [
  { id: "scarf",   name: "Шарф",           sizes: { "Стандарт (20×160 см)": 20*160, "Длинный (25×200 см)": 25*200 }, defaultLen: 160 },
  { id: "snood",   name: "Снуд / шарф-хомут", sizes: { "Узкий (25×60 см)": 25*60*2, "Объёмный (35×70 см)": 35*70*2 }, defaultLen: 60 },
  { id: "hat",     name: "Шапка",          sizes: { "Детская (50 см)": 50*22, "S/M (55 см)": 55*24, "L (58 см)": 58*26 }, defaultLen: 24 },
  { id: "mittens", name: "Варежки (пара)", sizes: { "S (20 см)": 2*20*22, "M (22 см)": 2*22*24, "L (24 см)": 2*24*26 }, defaultLen: 24 },
  { id: "socks",   name: "Носки (пара)",   sizes: { "36–37": 2*22*22, "38–39": 2*23*24, "40–41": 2*24*26, "42–44": 2*25*28 }, defaultLen: 24 },
  { id: "sweater_kid", name: "Свитер детский", sizes: { "Рост 92":  2*32*40, "Рост 104": 2*36*44, "Рост 116": 2*40*48 }, defaultLen: 44 },
  { id: "sweater", name: "Свитер взрослый", sizes: { "XS": 2*46*60, "S": 2*48*62, "M": 2*52*64, "L": 2*56*66, "XL": 2*60*68 }, defaultLen: 62 },
  { id: "cardigan", name: "Кардиган",       sizes: { "S": 2*50*65 + 2*22*60, "M": 2*54*67 + 2*24*62, "L": 2*58*70 + 2*26*64 }, defaultLen: 67 },
  { id: "plaid",   name: "Плед",            sizes: { "Детский (90×120)": 90*120, "Полуторный (140×200)": 140*200, "Двуспальный (180×220)": 180*220 }, defaultLen: 120 },
  { id: "cushion", name: "Подушка",         sizes: { "40×40 (2 стороны)": 40*40*2, "50×50 (2 стороны)": 50*50*2 }, defaultLen: 40 },
  { id: "amigurumi", name: "Амигуруми (игрушка)", sizes: { "Маленькая (≈100 см²)": 100, "Средняя (≈300 см²)": 300, "Большая (≈600 см²)": 600 }, defaultLen: 15 },
];

const gmType = document.getElementById("gm-type");
const gmSize = document.getElementById("gm-size");
const gmLen = document.getElementById("gm-len");
const gmResult = document.getElementById("gm-result");

GARMENT_PRESETS.forEach(p => {
  const opt = document.createElement("option");
  opt.value = p.id; opt.textContent = p.name;
  gmType.appendChild(opt);
});

function populateGmSizes() {
  const preset = GARMENT_PRESETS.find(p => p.id === gmType.value);
  gmSize.innerHTML = "";
  Object.keys(preset.sizes).forEach(k => {
    const opt = document.createElement("option");
    opt.value = k; opt.textContent = k;
    gmSize.appendChild(opt);
  });
  if (!gmLen.value) gmLen.value = preset.defaultLen;
}
gmType.addEventListener("change", populateGmSizes);
gmType.value = "sweater";
populateGmSizes();

document.getElementById("gm-calc").addEventListener("click", () => {
  const errFields = [];
  clearErrors(["gm-st","gm-rows","gm-skein-m","gm-skein-g","gm-sample-m"]);

  const stitches = getNum("gm-st");
  const rows = getNum("gm-rows");
  const skeinM = getNum("gm-skein-m");
  const skeinG = getNum("gm-skein-g");
  const sampleM = getNum("gm-sample-m");
  const patternK = Number(document.getElementById("gm-pattern").value);
  const sparePct = getNum("gm-spare") ?? 15;

  if (!stitches || stitches <= 0) errFields.push("gm-st");
  if (!rows || rows <= 0) errFields.push("gm-rows");
  if (!skeinM || skeinM <= 0) errFields.push("gm-skein-m");
  if (!skeinG || skeinG <= 0) errFields.push("gm-skein-g");
  if (errFields.length) { gmResult.innerHTML = markError(errFields, "Введите плотность и параметры мотка."); return; }

  const preset = GARMENT_PRESETS.find(p => p.id === gmType.value);
  const areaCm2 = preset.sizes[gmSize.value];

  // Per-cm² consumption: prefer user sample, else estimate from yarn category
  let consumPerCm2;
  if (sampleM && sampleM > 0) {
    consumPerCm2 = sampleM / 100; // m per cm^2 (10x10 = 100 cm^2)
  } else {
    const mPer100g = (skeinM / skeinG) * 100;
    const cat = categoryFromMeters(mPer100g);
    consumPerCm2 = cat ? cat.consumPerCm2 : 0.3;
  }

  // Adjust by gauge: if user's stitch density differs from a reference (22 st × 28 rows / 10cm), scale by total stitches per cm^2
  const userStPerCm2 = (stitches * rows) / 100;
  const refStPerCm2 = (22 * 28) / 100; // = 6.16
  const gaugeFactor = userStPerCm2 / refStPerCm2;

  const baseMeters = areaCm2 * consumPerCm2 * gaugeFactor * patternK;
  const totalMeters = baseMeters * (1 + sparePct / 100);
  const totalGrams = totalMeters * (skeinG / skeinM);
  const skeinsExact = totalMeters / skeinM;
  const skeinsCeil = Math.ceil(skeinsExact);

  // Estimate total stitches in piece
  const widthCm = Math.sqrt(areaCm2); // for square-ish display
  const totalStitches = Math.round((areaCm2 / 100) * stitches * rows);

  gmResult.innerHTML = `
    <div class="result-hero">
      <span class="label">Понадобится мотков</span>
      <div class="value" data-testid="text-garment-skeins">${skeinsCeil}<span style="font-size:.5em;color:var(--text-muted);font-weight:500;font-family:var(--font-body);margin-left:6px">× ${fmt(skeinM,0)}/${fmt(skeinG,0)} г</span></div>
      <div class="sub">≈ ${fmt(skeinsExact, 2)} мотка по расчёту, округлено вверх</div>
    </div>
    <div class="result-row"><span class="result-label">Изделие</span><strong class="result-value" data-testid="text-garment-name">${preset.name} · ${gmSize.value}</strong></div>
    <div class="result-row"><span class="result-label">Площадь полотна</span><strong class="result-value" data-testid="text-garment-area">${fmt(areaCm2, 0)} <span class="unit">см²</span></strong></div>
    <div class="result-row"><span class="result-label">Метров пряжи</span><strong class="result-value" data-testid="text-garment-meters">${fmt(totalMeters, 0)} <span class="unit">м</span></strong></div>
    <div class="result-row"><span class="result-label">Граммов пряжи</span><strong class="result-value" data-testid="text-garment-grams">${fmt(totalGrams, 0)} <span class="unit">г</span></strong></div>
    <div class="result-row"><span class="result-label">Без запаса</span><strong class="result-value">${fmt(baseMeters, 0)} м · ${fmt(baseMeters * skeinG/skeinM, 0)} г</strong></div>
    <div class="result-row"><span class="result-label">Всего петель в изделии</span><strong class="result-value" data-testid="text-garment-stitches">≈ ${fmt(totalStitches, 0)}</strong></div>
    <div class="result-row"><span class="result-label">Расход на см²</span><strong class="result-value">${fmt(consumPerCm2, 3)} м/см² ${sampleM ? '<span class="badge">по образцу</span>' : '<span class="badge accent">оценка</span>'}</strong></div>
    <div class="callout"><strong>Совет.</strong> Запас ${sparePct}% уже включён. Для крупных изделий и редких партий пряжи увеличьте до 20–25%.</div>
  `;
});

document.getElementById("gm-reset").addEventListener("click", () => {
  ["gm-st","gm-rows","gm-skein-m","gm-skein-g","gm-sample-m","gm-len"].forEach(id => document.getElementById(id).value = "");
  document.getElementById("gm-spare").value = 15;
  document.getElementById("gm-pattern").value = "1";
  clearErrors(["gm-st","gm-rows","gm-skein-m","gm-skein-g"]);
  gmResult.innerHTML = `<div class="empty"><svg viewBox="0 0 64 64" width="56" height="56"><path d="M10 22h44v28a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6V22z M22 22V14a10 10 0 0 1 20 0v8" fill="none" stroke="currentColor" stroke-width="2" opacity=".45"/></svg><p>Выберите тип изделия и плотность образца — рассчитаем метры, граммы и мотки.</p></div>`;
});

// ===== TAB 4: Простые формы =====
const shForm = document.getElementById("sh-form");
const shBWrap = document.getElementById("sh-b-wrap");
const shResult = document.getElementById("sh-result");

function updateShBVisibility() {
  if (shForm.value === "square") {
    shBWrap.style.display = "none";
  } else {
    shBWrap.style.display = "";
  }
}
shForm.addEventListener("change", updateShBVisibility);
updateShBVisibility();

document.getElementById("sh-calc").addEventListener("click", () => {
  clearErrors(["sh-a","sh-b","sh-st","sh-rows","sh-skein-m","sh-skein-g"]);
  const errFields = [];

  const a = getNum("sh-a");
  const isSquare = shForm.value === "square";
  const b = isSquare ? a : getNum("sh-b");
  const st = getNum("sh-st");
  const rows = getNum("sh-rows");
  const skeinM = getNum("sh-skein-m");
  const skeinG = getNum("sh-skein-g");
  const sampleM = getNum("sh-sample-m");
  const patternK = Number(document.getElementById("sh-pattern").value);
  const volumeK = Number(document.getElementById("sh-volume").value);
  const sparePct = getNum("sh-spare") ?? 15;

  if (!a || a <= 0) errFields.push("sh-a");
  if (!isSquare && (!b || b <= 0)) errFields.push("sh-b");
  if (!st || st <= 0) errFields.push("sh-st");
  if (!rows || rows <= 0) errFields.push("sh-rows");
  if (!skeinM || skeinM <= 0) errFields.push("sh-skein-m");
  if (!skeinG || skeinG <= 0) errFields.push("sh-skein-g");
  if (errFields.length) { shResult.innerHTML = markError(errFields, "Заполните размеры, плотность и параметры мотка."); return; }

  const area = a * b; // cm^2

  let consumPerCm2;
  if (sampleM && sampleM > 0) {
    consumPerCm2 = sampleM / 100;
  } else {
    const mPer100g = (skeinM / skeinG) * 100;
    const cat = categoryFromMeters(mPer100g);
    consumPerCm2 = cat ? cat.consumPerCm2 : 0.3;
  }

  const gaugeFactor = ((st * rows) / 100) / ((22 * 28) / 100);
  const baseMeters = area * consumPerCm2 * gaugeFactor * patternK * volumeK;
  const totalMeters = baseMeters * (1 + sparePct / 100);
  const totalGrams = totalMeters * (skeinG / skeinM);
  const skeinsExact = totalMeters / skeinM;
  const skeinsCeil = Math.ceil(skeinsExact);

  const widthSt = Math.round((a / 10) * st);
  const heightRows = Math.round((b / 10) * rows);

  shResult.innerHTML = `
    <div class="result-hero">
      <span class="label">Понадобится мотков</span>
      <div class="value" data-testid="text-shape-skeins">${skeinsCeil}<span style="font-size:.5em;color:var(--text-muted);font-weight:500;font-family:var(--font-body);margin-left:6px">× ${fmt(skeinM,0)}/${fmt(skeinG,0)} г</span></div>
      <div class="sub">≈ ${fmt(skeinsExact, 2)} мотка по расчёту</div>
    </div>
    <div class="result-row"><span class="result-label">Размер</span><strong class="result-value" data-testid="text-shape-size">${fmt(a,1)} × ${fmt(b,1)} см</strong></div>
    <div class="result-row"><span class="result-label">Площадь</span><strong class="result-value" data-testid="text-shape-area">${fmt(area, 0)} <span class="unit">см²</span></strong></div>
    <div class="result-row"><span class="result-label">Метров пряжи</span><strong class="result-value" data-testid="text-shape-meters">${fmt(totalMeters, 0)} <span class="unit">м</span></strong></div>
    <div class="result-row"><span class="result-label">Граммов пряжи</span><strong class="result-value" data-testid="text-shape-grams">${fmt(totalGrams, 0)} <span class="unit">г</span></strong></div>
    <div class="result-row"><span class="result-label">Без запаса</span><strong class="result-value">${fmt(baseMeters, 0)} м · ${fmt(baseMeters * skeinG/skeinM, 0)} г</strong></div>
    <div class="result-row"><span class="result-label">Петель × Рядов</span><strong class="result-value" data-testid="text-shape-stitches">${widthSt} × ${heightRows}</strong></div>
    <div class="result-row"><span class="result-label">Коэф. узора · объём</span><strong class="result-value">×${patternK.toFixed(2)} · ×${volumeK.toFixed(2)}</strong></div>
    <div class="callout">${sampleM ? "<strong>Расчёт по вашему образцу.</strong> Это самый точный режим." : "<strong>Оценка по категории пряжи.</strong> Свяжите образец 10×10 см и впишите его расход — точность значительно вырастет."}</div>
  `;
});

// ===== TAB 5: Сравнение =====
document.getElementById("cmp-calc").addEventListener("click", () => {
  const get = (id) => getNum(id);
  const getT = (id) => document.getElementById(id).value.trim();
  const dataA = { name: getT("cmp-a-name") || "Пряжа A", m: get("cmp-a-m"), g: get("cmp-a-g"), p: get("cmp-a-p"), c: getT("cmp-a-c") };
  const dataB = { name: getT("cmp-b-name") || "Пряжа B", m: get("cmp-b-m"), g: get("cmp-b-g"), p: get("cmp-b-p"), c: getT("cmp-b-c") };

  const errs = [];
  ["cmp-a-m","cmp-a-g","cmp-b-m","cmp-b-g"].forEach(id => { if (!getNum(id) || getNum(id) <= 0) errs.push(id); });
  if (errs.length) { document.getElementById("cmp-result").innerHTML = markError(errs, "Заполните длину и вес обоих мотков."); return; }

  function row(d) {
    const mPer100g = (d.m / d.g) * 100;
    const cat = categoryFromMeters(mPer100g);
    const pricePer100m = d.p ? (d.p / d.m) * 100 : null;
    const pricePer100g = d.p ? (d.p / d.g) * 100 : null;
    return { ...d, mPer100g, cat, pricePer100m, pricePer100g };
  }
  const A = row(dataA), B = row(dataB);

  function fmtPrice(v) { return v ? fmt(v, 2) + " ₽" : "—"; }

  let winMeter = "draw", winPrice = "draw";
  if (A.pricePer100m && B.pricePer100m) {
    if (A.pricePer100m < B.pricePer100m) winPrice = "a";
    else if (A.pricePer100m > B.pricePer100m) winPrice = "b";
  }
  if (A.mPer100g > B.mPer100g) winMeter = "a";
  else if (A.mPer100g < B.mPer100g) winMeter = "b";

  const cls = (w, side) => w === side ? "cmp-winner" : "";

  document.getElementById("cmp-result").innerHTML = `
    <table class="cmp-table">
      <thead><tr><th>Параметр</th><th>${A.name}</th><th>${B.name}</th></tr></thead>
      <tbody>
        <tr><td>Состав</td><td>${A.c || "—"}</td><td>${B.c || "—"}</td></tr>
        <tr><td>Метраж, м/100 г</td><td class="${cls(winMeter,'a')}" data-testid="text-compare-a-m100g">${fmt(A.mPer100g, 0)}</td><td class="${cls(winMeter,'b')}" data-testid="text-compare-b-m100g">${fmt(B.mPer100g, 0)}</td></tr>
        <tr><td>Категория</td><td>${A.cat ? A.cat.name.split(" — ")[0] : "—"}</td><td>${B.cat ? B.cat.name.split(" — ")[0] : "—"}</td></tr>
        <tr><td>Тип</td><td>${A.cat ? A.cat.type : "—"}</td><td>${B.cat ? B.cat.type : "—"}</td></tr>
        <tr><td>Цена за 100 м</td><td class="${cls(winPrice,'a')}" data-testid="text-compare-a-price100m">${fmtPrice(A.pricePer100m)}</td><td class="${cls(winPrice,'b')}" data-testid="text-compare-b-price100m">${fmtPrice(B.pricePer100m)}</td></tr>
        <tr><td>Цена за 100 г</td><td>${fmtPrice(A.pricePer100g)}</td><td>${fmtPrice(B.pricePer100g)}</td></tr>
        <tr><td>Рекомендованный крючок</td><td>${A.cat ? A.cat.hookMin+'–'+A.cat.hookMax+' мм' : '—'}</td><td>${B.cat ? B.cat.hookMin+'–'+B.cat.hookMax+' мм' : '—'}</td></tr>
      </tbody>
    </table>
    <div class="callout" data-testid="text-compare-summary">
      <strong>Итог.</strong>
      ${winMeter === "a" ? `<b>${A.name}</b> тоньше (больше метров на 100 г).` : winMeter === "b" ? `<b>${B.name}</b> тоньше (больше метров на 100 г).` : "Метраж одинаков."}
      ${A.pricePer100m && B.pricePer100m ?
        (winPrice === "a" ? ` <b>${A.name}</b> выгоднее по цене за метр.` : winPrice === "b" ? ` <b>${B.name}</b> выгоднее по цене за метр.` : " Цена за метр одинакова.")
        : ""}
    </div>
  `;
});

// ===== TAB 6: Конвертер =====
function bindConverter(srcId, dstId, factor) {
  const src = document.getElementById(srcId);
  const dst = document.getElementById(dstId);
  src.addEventListener("input", () => {
    if (src.value === "") { dst.value = ""; return; }
    const v = Number(src.value);
    dst.value = isFinite(v) ? +(v * factor).toFixed(4) : "";
  });
  dst.addEventListener("input", () => {
    if (dst.value === "") { src.value = ""; return; }
    const v = Number(dst.value);
    src.value = isFinite(v) ? +(v / factor).toFixed(4) : "";
  });
}
bindConverter("cv-m", "cv-y", 1.0936133);     // m -> yd
bindConverter("cv-g", "cv-oz", 0.03527396);   // g -> oz

// Tex <-> Nm
const cvTex = document.getElementById("cv-tex");
const cvNm = document.getElementById("cv-nm");
cvTex.addEventListener("input", () => {
  const v = Number(cvTex.value);
  cvNm.value = cvTex.value === "" || !isFinite(v) || v <= 0 ? "" : +(1000 / v).toFixed(3);
});
cvNm.addEventListener("input", () => {
  const v = Number(cvNm.value);
  cvTex.value = cvNm.value === "" || !isFinite(v) || v <= 0 ? "" : +(1000 / v).toFixed(3);
});

// Skeins from total meters
const cvSkeinM = document.getElementById("cv-skein-m");
const cvTotalM = document.getElementById("cv-total-m");
const cvSkeins = document.getElementById("cv-skeins");
const cvSkeinsExact = document.getElementById("cv-skeins-exact");
function recalcSkeinsConv() {
  const s = Number(cvSkeinM.value), t = Number(cvTotalM.value);
  if (!s || s <= 0 || !t || t <= 0) { cvSkeins.textContent = "—"; cvSkeinsExact.textContent = "—"; return; }
  cvSkeinsExact.textContent = fmt(t / s, 2);
  cvSkeins.textContent = Math.ceil(t / s);
}
cvSkeinM.addEventListener("input", recalcSkeinsConv);
cvTotalM.addEventListener("input", recalcSkeinsConv);
