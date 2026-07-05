"use strict";

const DATA_URL = "https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/data/exercises.json";
const ASSET_BASE = "https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/";
const PLAN_TARGETS = {
  full: ["chest", "back", "upper legs", "shoulders", "upper arms", "waist"],
  upper: ["chest", "back", "shoulders", "upper arms", "lower arms"],
  legs: ["upper legs", "lower legs", "waist"]
};
const HOME_EQUIPMENT = ["body weight", "band", "stability ball"];
const CALISTHENICS_EQUIPMENT = ["body weight"];
const DUMBBELL_EQUIPMENT = ["dumbbell", "body weight", "band", "kettlebell"];
const GYM_EQUIPMENT = ["barbell", "dumbbell", "cable", "leverage machine", "smith machine", "body weight", "ez barbell"];
const STORAGE_KEYS = {
  favorites: "leangain:favorites",
  log: "leangain:log",
  settings: "leangain:settings"
};

let exercises = [];
let currentPlan = [];
let level = "beginner";
let favorites = new Set(readJson(STORAGE_KEYS.favorites, []));
let workoutLog = readJson(STORAGE_KEYS.log, []);

const els = {
  statusDot: document.getElementById("statusDot"),
  statusText: document.getElementById("statusText"),
  weightInput: document.getElementById("weightInput"),
  daysSelect: document.getElementById("daysSelect"),
  equipmentSelect: document.getElementById("equipmentSelect"),
  focusSelect: document.getElementById("focusSelect"),
  settingsForm: document.getElementById("settingsForm"),
  randomizeBtn: document.getElementById("randomizeBtn"),
  todayTitle: document.getElementById("todayTitle"),
  todayText: document.getElementById("todayText"),
  planDays: document.getElementById("planDays"),
  planSets: document.getElementById("planSets"),
  planReps: document.getElementById("planReps"),
  proteinMetric: document.getElementById("proteinMetric"),
  calorieMetric: document.getElementById("calorieMetric"),
  heroImage: document.getElementById("heroImage"),
  planSummary: document.getElementById("planSummary"),
  exerciseList: document.getElementById("exerciseList"),
  completeWorkoutBtn: document.getElementById("completeWorkoutBtn"),
  searchInput: document.getElementById("searchInput"),
  categoryFilter: document.getElementById("categoryFilter"),
  equipmentFilter: document.getElementById("equipmentFilter"),
  favoriteFilter: document.getElementById("favoriteFilter"),
  cards: document.getElementById("cards"),
  logItems: document.getElementById("logItems"),
  clearLogBtn: document.getElementById("clearLogBtn"),
  modal: document.getElementById("modal"),
  modalImage: document.getElementById("modalImage"),
  modalEyebrow: document.getElementById("modalEyebrow"),
  modalTitle: document.getElementById("modalTitle"),
  modalMeta: document.getElementById("modalMeta"),
  modalInstructions: document.getElementById("modalInstructions"),
  closeModalBtn: document.getElementById("closeModalBtn")
};

init();

async function init() {
  restoreSettings();
  bindEvents();
  renderLog();
  try {
    setStatus("loading", "กำลังโหลดข้อมูลท่าฝึก");
    const res = await fetch(DATA_URL);
    if (!res.ok) throw new Error("โหลด dataset ไม่สำเร็จ");
    exercises = normalizeExercises(await res.json());
    if (!exercises.length) throw new Error("dataset ไม่มีท่าฝึกที่ใช้งานได้");
    setStatus("ready", `พร้อมใช้งาน ${exercises.length.toLocaleString()} ท่า`);
    populateFilters();
    generatePlan();
    renderLibrary();
  } catch (error) {
    setStatus("error", "โหลด dataset ไม่สำเร็จ");
    els.exerciseList.innerHTML = `<div class="error-box">ไม่สามารถดึงข้อมูลจาก GitHub ได้ตอนนี้ ลองเปิดหน้านี้ใหม่เมื่อมีอินเทอร์เน็ต หรือรันผ่าน local server แล้วลองอีกครั้ง</div>`;
    els.cards.innerHTML = "";
  }
}

function bindEvents() {
  document.querySelectorAll("[data-level]").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-level]").forEach(item => item.classList.remove("active"));
      button.classList.add("active");
      level = button.dataset.level;
      saveSettings();
      generatePlan();
      renderLibrary();
    });
  });

  els.settingsForm.addEventListener("submit", event => {
    event.preventDefault();
    saveSettings();
    generatePlan();
  });

  els.randomizeBtn.addEventListener("click", () => generatePlan(true));
  els.weightInput.addEventListener("change", () => {
    saveSettings();
    updateNutrition();
  });

  [els.daysSelect, els.equipmentSelect, els.focusSelect].forEach(input => {
    input.addEventListener("change", () => {
      saveSettings();
      generatePlan();
    });
  });

  [els.searchInput, els.categoryFilter, els.equipmentFilter, els.favoriteFilter].forEach(input => {
    input.addEventListener("input", renderLibrary);
  });

  els.completeWorkoutBtn.addEventListener("click", completeWorkout);
  els.clearLogBtn.addEventListener("click", () => {
    workoutLog = [];
    localStorage.setItem(STORAGE_KEYS.log, JSON.stringify(workoutLog));
    renderLog();
  });

  els.closeModalBtn.addEventListener("click", closeModal);
  els.modal.addEventListener("click", event => {
    if (event.target === els.modal) closeModal();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeModal();
  });
}

function setStatus(type, text) {
  els.statusDot.className = `status-dot ${type === "ready" ? "ready" : type === "error" ? "error" : ""}`;
  els.statusText.textContent = text;
}

function populateFilters() {
  const categories = unique(exercises.map(item => item.category)).sort();
  const equipment = unique(exercises.map(item => item.equipment)).sort();
  els.categoryFilter.innerHTML = `<option value="">ทุกส่วนร่างกาย</option>${categories.map(value => `<option value="${escapeHtml(value)}">${titleCase(value)}</option>`).join("")}`;
  els.equipmentFilter.innerHTML = `<option value="">ทุกอุปกรณ์</option>${equipment.map(value => `<option value="${escapeHtml(value)}">${titleCase(value)}</option>`).join("")}`;
}

function generatePlan(forceShuffle = false) {
  if (!exercises.length) return;
  const settings = getSettings();
  const targets = PLAN_TARGETS[settings.focus] || PLAN_TARGETS.full;
  const equipmentPool = getEquipmentPool(settings.equipment);
  const planSize = settings.days >= 5 ? 6 : 5;
  const selected = [];
  const shuffledTargets = forceShuffle ? shuffle([...targets]) : targets;

  shuffledTargets.forEach(category => {
    if (selected.length >= planSize) return;
    const options = exercises.filter(item =>
      item.category === category &&
      isExerciseAllowedForSettings(item, settings, equipmentPool) &&
      !selected.some(existing => existing.id === item.id)
    );
    const picked = weightedPick(options, selected);
    if (picked) selected.push(picked);
  });

  if (selected.length < planSize) {
    const backups = shuffle(exercises.filter(item =>
      isExerciseAllowedForSettings(item, settings, equipmentPool) &&
      !selected.some(existing => existing.id === item.id)
    ));
    selected.push(...backups.slice(0, planSize - selected.length));
  }

  currentPlan = selected.slice(0, planSize);
  updateNutrition();
  renderPlan();
  saveSettings();
}

function weightedPick(options, selected) {
  if (!options.length) return null;
  const compoundWords = ["squat", "press", "row", "deadlift", "pull", "push", "dip", "lunge", "raise", "plank"];
  const preferred = options.filter(item => compoundWords.some(word => item.name.includes(word)));
  const pool = preferred.length ? preferred : options;
  const offset = (selected.length * 17 + new Date().getDate()) % pool.length;
  return pool[offset];
}

function isExerciseAllowedForSettings(item, settings, equipmentPool) {
  if (!equipmentPool.includes(item.equipment)) return false;
  if (settings.equipment !== "calisthenics") return true;

  const excludedWords = ["boxing", "walk", "run", "stretch", "stationary", "bike"];
  return item.equipment === "body weight" &&
    item.category !== "cardio" &&
    !excludedWords.some(word => item.name.includes(word));
}

function renderPlan() {
  const settings = getSettings();
  const isCalisthenics = settings.equipment === "calisthenics";
  const setRange = level === "beginner" ? "2-3" : level === "intermediate" ? "3-4" : "4";
  const repRange = isCalisthenics ? (level === "advanced" ? "5-10" : "6-15") : (level === "advanced" ? "6-10" : "8-12");
  const estimatedSets = currentPlan.length * (level === "beginner" ? 3 : 4);
  const focusLabel = isCalisthenics
    ? "Calisthenics Muscle Gain"
    : settings.focus === "upper" ? "Upper Body Gain" : settings.focus === "legs" ? "Legs & Core Gain" : "Full Body Hypertrophy";

  els.todayTitle.textContent = focusLabel;
  els.todayText.textContent = isCalisthenics
    ? "เน้นท่าน้ำหนักตัวเป็นหลัก เล่นให้เหลือแรงอีก 1-2 ครั้งก่อนฟอร์มเสีย แล้วเพิ่มความยากด้วยมุมตัว tempo หรือ variation แทนการเพิ่มน้ำหนัก"
    : settings.equipment === "home"
    ? "ใช้ท่าน้ำหนักตัวและอุปกรณ์ง่าย ๆ ฝึกให้ถึงใกล้หมดแรงแบบฟอร์มยังดี แล้วเพิ่มจำนวนครั้งก่อนเพิ่มความยาก"
    : "เริ่มด้วยท่าหลักที่ใช้กล้ามหลายส่วน ตามด้วยท่าเสริมเพื่อเพิ่ม volume โดยยังเหลือแรงกินและพักให้พอ";
  els.planDays.textContent = settings.days;
  els.planSets.textContent = estimatedSets;
  els.planReps.textContent = repRange;
  els.planSummary.textContent = isCalisthenics
    ? `เลือก ${currentPlan.length} ท่า ฝึกท่าละ ${setRange} เซ็ต ช่วง ${repRange} ครั้ง พัก 60-150 วินาที แล้วค่อยขยับไป variation ที่ยากขึ้น`
    : `เลือก ${currentPlan.length} ท่า ฝึกท่าละ ${setRange} เซ็ต ช่วง ${repRange} ครั้ง พัก 90-150 วินาที`;
  if (currentPlan[0]) {
    els.heroImage.src = assetUrl(currentPlan[0].image);
  }

  els.exerciseList.innerHTML = currentPlan.map((item, index) => `
    <article class="plan-row">
      <div class="thumb"><img src="${assetUrl(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy"></div>
      <div>
        <h3>${index + 1}. ${titleCase(item.name)}</h3>
        <div class="meta">
          <span class="pill">${titleCase(item.category)}</span>
          <span class="pill">${titleCase(item.equipment)}</span>
          <span class="pill">${titleCase(item.target)}</span>
        </div>
      </div>
      <div class="row-actions">
        <button class="icon-btn ${favorites.has(item.id) ? "active" : ""}" type="button" aria-label="บันทึกท่าที่ชอบ" data-fav="${item.id}">♥</button>
        <button class="small-btn" type="button" data-open="${item.id}">ดูฟอร์ม</button>
      </div>
    </article>
  `).join("");

  bindDynamicButtons(els.exerciseList);
}

function renderLibrary() {
  if (!exercises.length) return;
  const query = els.searchInput.value.trim().toLowerCase();
  const category = els.categoryFilter.value;
  const equipment = els.equipmentFilter.value;
  const favoritesOnly = els.favoriteFilter.value === "favorites";
  const filtered = exercises.filter(item => {
    const matchesQuery = !query ||
      item.name.includes(query) ||
      item.target.includes(query) ||
      item.equipment.includes(query);
    return matchesQuery &&
      (!category || item.category === category) &&
      (!equipment || item.equipment === equipment) &&
      (!favoritesOnly || favorites.has(item.id));
  }).slice(0, 24);

  if (!filtered.length) {
    els.cards.innerHTML = `<div class="empty">ไม่พบท่าฝึกตามตัวกรองนี้ ลองเปลี่ยนอุปกรณ์หรือคำค้นหา</div>`;
    return;
  }

  els.cards.innerHTML = filtered.map(item => `
    <article class="exercise-card">
      <img src="${assetUrl(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy">
      <div class="exercise-card-body">
        <div>
          <h3>${titleCase(item.name)}</h3>
          <div class="meta">
            <span class="pill">${titleCase(item.category)}</span>
            <span class="pill">${titleCase(item.equipment)}</span>
          </div>
        </div>
        <div class="card-actions">
          <button class="icon-btn ${favorites.has(item.id) ? "active" : ""}" type="button" aria-label="บันทึกท่าที่ชอบ" data-fav="${item.id}">♥</button>
          <button class="small-btn" type="button" data-open="${item.id}">ดูรายละเอียด</button>
        </div>
      </div>
    </article>
  `).join("");
  bindDynamicButtons(els.cards);
}

function bindDynamicButtons(container) {
  container.querySelectorAll("[data-open]").forEach(button => {
    button.addEventListener("click", () => openExercise(button.dataset.open));
  });
  container.querySelectorAll("[data-fav]").forEach(button => {
    button.addEventListener("click", () => toggleFavorite(button.dataset.fav));
  });
}

function openExercise(id) {
  const item = exercises.find(exercise => exercise.id === id);
  if (!item) return;
  els.modalImage.src = assetUrl(item.gif_url || item.image);
  els.modalEyebrow.textContent = `${titleCase(item.category)} · ${titleCase(item.equipment)}`;
  els.modalTitle.textContent = titleCase(item.name);
  els.modalMeta.innerHTML = `
    <span class="pill">Target: ${titleCase(item.target)}</span>
    <span class="pill">Muscle: ${titleCase(item.muscle_group || "-")}</span>
    ${item.media_id ? `<span class="pill">Media ID: ${escapeHtml(item.media_id)}</span>` : ""}
    <span class="pill">ID: ${item.id}</span>
  `;
  els.modalInstructions.textContent = item.instructions?.en || "ไม่มีคำแนะนำสำหรับท่านี้";
  els.modal.classList.add("open");
}

function closeModal() {
  els.modal.classList.remove("open");
  els.modalImage.removeAttribute("src");
}

function toggleFavorite(id) {
  if (favorites.has(id)) favorites.delete(id);
  else favorites.add(id);
  localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify([...favorites]));
  renderPlan();
  renderLibrary();
}

function completeWorkout() {
  if (!currentPlan.length) return;
  const entry = {
    date: new Date().toLocaleDateString("th-TH", { year: "numeric", month: "short", day: "numeric" }),
    focus: els.todayTitle.textContent,
    count: currentPlan.length
  };
  workoutLog = [entry, ...workoutLog].slice(0, 8);
  localStorage.setItem(STORAGE_KEYS.log, JSON.stringify(workoutLog));
  renderLog();
}

function renderLog() {
  if (!workoutLog.length) {
    els.logItems.innerHTML = `<div class="empty">ยังไม่มีประวัติ กดบันทึกหลังฝึกเสร็จเพื่อเริ่มติดตามความสม่ำเสมอ</div>`;
    return;
  }
  els.logItems.innerHTML = workoutLog.map(item => `
    <div class="log-item">
      <strong>${escapeHtml(item.date)}</strong>
      <span>${escapeHtml(item.focus)} · ${item.count} ท่า</span>
    </div>
  `).join("");
}

function updateNutrition() {
  const weight = Number(els.weightInput.value || 55);
  els.proteinMetric.textContent = `${Math.round(weight * 1.6)}-${Math.round(weight * 2)} g`;
  els.calorieMetric.textContent = level === "advanced" ? "+300" : "+250";
}

function getSettings() {
  return {
    weight: Number(els.weightInput.value || 55),
    days: Number(els.daysSelect.value || 4),
    equipment: els.equipmentSelect.value,
    focus: els.focusSelect.value,
    level
  };
}

function saveSettings() {
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(getSettings()));
}

function restoreSettings() {
  const settings = readJson(STORAGE_KEYS.settings, null);
  if (!settings) {
    updateNutrition();
    return;
  }
  els.weightInput.value = settings.weight || 55;
  els.daysSelect.value = String(settings.days || 4);
  els.equipmentSelect.value = settings.equipment || "dumbbell";
  els.focusSelect.value = settings.focus || "full";
  level = settings.level || "beginner";
  document.querySelectorAll("[data-level]").forEach(button => {
    button.classList.toggle("active", button.dataset.level === level);
  });
  updateNutrition();
}

function getEquipmentPool(value) {
  if (value === "calisthenics") return CALISTHENICS_EQUIPMENT;
  if (value === "home") return HOME_EQUIPMENT;
  if (value === "gym") return GYM_EQUIPMENT;
  return DUMBBELL_EQUIPMENT;
}

function normalizeExercises(rawItems) {
  if (!Array.isArray(rawItems)) return [];

  return rawItems
    .filter(item =>
      item &&
      typeof item.id === "string" &&
      typeof item.name === "string" &&
      typeof item.category === "string" &&
      typeof item.equipment === "string" &&
        typeof item.target === "string"
    )
    .map(item => ({
      id: item.id,
      name: item.name.toLowerCase().trim(),
      category: item.category.toLowerCase().trim(),
      equipment: item.equipment.toLowerCase().trim(),
      target: item.target.toLowerCase().trim(),
      muscle_group: typeof item.muscle_group === "string" ? item.muscle_group.toLowerCase().trim() : "",
          image: typeof item.image === "string" ? item.image : createExerciseArt(item),
          gif_url: typeof item.gif_url === "string" ? item.gif_url : createExerciseArt(item),
          media_id: typeof item.media_id === "string" ? item.media_id : "",
          instructions: {
            en: item.instructions?.en || "No instructions available for this exercise."
          }
        }));
}

function assetUrl(path) {
  if (!path) return "";
  if (path.startsWith("data:") || path.startsWith("http")) return path;
  return `${ASSET_BASE}${path}`;
}

function createExerciseArt(item) {
  const name = titleCase(item.name || "Exercise");
  const category = titleCase(item.category || "Workout");
  const target = titleCase(item.target || "Strength");
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420">
      <rect width="640" height="420" fill="#eef5f1"/>
      <rect x="34" y="34" width="572" height="352" rx="18" fill="#ffffff" stroke="#d9e1db" stroke-width="3"/>
      <circle cx="150" cy="154" r="52" fill="#117c63" opacity="0.92"/>
      <path d="M150 216c-58 0-96 36-103 91h206c-7-55-45-91-103-91Z" fill="#17211b" opacity="0.88"/>
      <path d="M333 132h180M333 182h132M333 232h202" stroke="#117c63" stroke-width="18" stroke-linecap="round"/>
      <text x="68" y="344" fill="#607065" font-family="Segoe UI, Arial, sans-serif" font-size="24" font-weight="700">${escapeSvg(category)} · ${escapeSvg(target)}</text>
      <text x="68" y="80" fill="#17211b" font-family="Segoe UI, Arial, sans-serif" font-size="34" font-weight="800">${escapeSvg(name).slice(0, 34)}</text>
    </svg>
  `;

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function titleCase(value) {
  return String(value || "")
    .split(" ")
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function shuffle(values) {
  return values
    .map(value => ({ value, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(item => item.value);
}

function readJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeSvg(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

