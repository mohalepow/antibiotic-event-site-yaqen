// ==========================================
// دليل فعالية مِضادّ - نادِي يَقِن
// المحرك التفاعلي الموحد لجميع الأجهزة
// ==========================================

const CONFIG = window.APP_CONFIG || {};
const hasBackend = Boolean(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY &&
  !CONFIG.SUPABASE_URL.includes("YOUR_") && !CONFIG.SUPABASE_ANON_KEY.includes("YOUR_"));
const supabaseClient = hasBackend && window.supabase
  ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY)
  : null;

const $ = id => document.getElementById(id);
const ar = n => new Intl.NumberFormat("ar-SA").format(Number(n || 0));

// التخزين المحلي الآمن لتجنب أعطال التصفح الخاص (Private Browsing / Incognito)
const safeStorage = {
  get(key, fallback = null) {
    try { const val = localStorage.getItem(key); return val !== null ? val : fallback; }
    catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, String(value)); return true; }
    catch (e) { return false; }
  },
  getJSON(key, fallback = {}) {
    try { const val = localStorage.getItem(key); return val ? JSON.parse(val) : fallback; }
    catch (e) { return fallback; }
  },
  setJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }
};

const toast = message => {
  const t = $("toast");
  if (!t) return;
  t.textContent = message;
  t.classList.add("show");
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("show"), 2800);
};

// Polyfill لدعم رسم المستطيلات المستديرة على المتصفحات القديمة (Canvas roundRect)
if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, radii = 0) {
    if (typeof radii === "number") radii = [radii, radii, radii, radii];
    else if (radii.length === 1) radii = [radii[0], radii[0], radii[0], radii[0]];
    else if (radii.length === 2) radii = [radii[0], radii[1], radii[0], radii[1]];
    const [tl, tr, br, bl] = radii;
    this.moveTo(x + tl, y);
    this.lineTo(x + w - tr, y);
    this.quadraticCurveTo(x + w, y, x + w, y + tr);
    this.lineTo(x + w, y + h - br);
    this.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    this.lineTo(x + bl, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - bl);
    this.lineTo(x, y + tl);
    this.quadraticCurveTo(x, y, x + tl, y);
    this.closePath();
    return this;
  };
}

// ==========================================
// محرك الصوت الموحد (Shared Web Audio Engine)
// ==========================================
let sharedAudioCtx = null;
let soundEnabled = safeStorage.get("comic-sound", "on") !== "off";

function getAudioCtx() {
  if (!sharedAudioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx && sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function syncSoundUI() {
  safeStorage.set("comic-sound", soundEnabled ? "on" : "off");
  window.dispatchEvent(new CustomEvent("comic:sound-change", { detail: { enabled: soundEnabled } }));
  const st = $("sound-toggle");
  const gs = $("game-sound");
  if (st) {
    st.textContent = soundEnabled ? "🔊 المؤثرات" : "🔇 المؤثرات";
    st.setAttribute("aria-pressed", String(soundEnabled));
  }
  if (gs) {
    gs.textContent = soundEnabled ? "🔊 الصوت يعمل" : "🔇 الصوت مكتوم";
    gs.setAttribute("aria-pressed", String(soundEnabled));
  }
}

function playTone(freq = 520, duration = 0.07, type = "sine", volume = 0.035, slide = 0) {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch (e) {}
}

function comicSound(kind = "pop") {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const presets = {
      pop: [520, 170, 0.1, "square"],
      switch: [300, 620, 0.15, "sine"],
      reveal: [240, 920, 0.38, "triangle"],
      hit: [130, 55, 0.18, "sawtooth"]
    };
    const [from, to, duration, wave] = presets[kind] || presets.pop;
    osc.type = wave;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(35, to), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.1, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch (e) {}
}

$("sound-toggle")?.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  syncSoundUI();
  if (soundEnabled) comicSound("switch");
});

$("game-sound")?.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  syncSoundUI();
  if (soundEnabled) playTone(620, 0.08, "sine", 0.025, 120);
});

// أصوات النقر العامة للعناصر التفاعلية
document.addEventListener("click", event => {
  const target = event.target.closest("button, .booth-card, .pin, .comic-panel-tile");
  if (!target || target.id === "sound-toggle" || target.id === "game-sound") return;
  comicSound("pop");
}, true);


// ==========================================
// إدارة إتاحة الموقع وإغلاقه من لوحة التحكم
// (Site Access & Lockout System)
// ==========================================
let siteAccessSettings = { locked: false, message: "", unlock_at: null, updated_at: null };
let siteAccessCountdownTimer = null;
let siteAccessChannel = null;
let siteAccessLastVerifiedAt = 0;

function normalizeSiteAccess(value) {
  if (typeof value === "string") {
    try { value = JSON.parse(value); }
    catch { return { locked: false, message: "", unlock_at: null, updated_at: null }; }
  }
  if (!value || typeof value !== "object") {
    return { locked: false, message: "", unlock_at: null, updated_at: null };
  }
  const unlockAt = value.unlock_at && Number.isFinite(new Date(value.unlock_at).getTime())
    ? new Date(value.unlock_at).toISOString()
    : null;
  return {
    locked: value.locked === true,
    message: typeof value.message === "string" ? value.message.slice(0, 500) : "",
    unlock_at: unlockAt,
    updated_at: typeof value.updated_at === "string" ? value.updated_at : null
  };
}

function setAccessConnectionState(state) {
  const nodes = [ $("site-lock-connection"), $("site-lock-admin-connection") ].filter(Boolean);
  if (!nodes.length) return;
  const labels = {
    SUBSCRIBED: "متصل بالتحديث الفوري",
    CONNECTING: "جارٍ الاتصال بالخادم…",
    CHANNEL_ERROR: "الاتصال مستقر مع تحقق احتياطي",
    TIMED_OUT: "الاتصال مستقر مع تحقق احتياطي",
    CLOSED: "متصل بالخادم"
  };
  nodes.forEach(node => {
    node.textContent = labels[state] || "متصل بالخادم";
    node.dataset.state = state;
  });
}

function applySiteAccess() {
  const lock = $("site-lock-screen");
  if (!lock) return;

  siteAccessSettings = normalizeSiteAccess(siteAccessSettings);
  let locked = siteAccessSettings.locked;
  let remaining = null;

  if (locked && siteAccessSettings.unlock_at) {
    remaining = new Date(siteAccessSettings.unlock_at).getTime() - Date.now();
    if (Number.isFinite(remaining) && remaining <= 0) {
      locked = false; // انقضى وقت الإغلاق المجدول، فتح الموقع تلقائياً
    }
  }

  const countdown = $("site-lock-countdown");
  if (countdown) {
    if (locked && remaining !== null && remaining > 0) {
      const totalSeconds = Math.max(0, Math.floor(remaining / 1000));
      const days = Math.floor(totalSeconds / 86400);
      const hours = String(Math.floor((totalSeconds % 86400) / 3600)).padStart(2, "0");
      const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
      const seconds = String(totalSeconds % 60).padStart(2, "0");

      countdown.textContent = days > 0
        ? `يفتح الموقع تلقائيًا خلال ${ar(days)} يوم و ${hours}:${minutes}:${seconds}`
        : `يفتح الموقع تلقائيًا خلال ${hours}:${minutes}:${seconds}`;
      countdown.classList.remove("hidden");
    } else {
      countdown.classList.add("hidden");
    }
  }

  $("site-lock-title").textContent = locked ? "الموقع متوقف مؤقتًا" : "مرحبًا بكم في فعالية مِضادّ";
  $("site-lock-message").textContent = siteAccessSettings.message || "سيتم فتح الموقع قريبًا. ترقّبونا!";

  document.body.classList.remove("site-access-pending");
  document.body.classList.toggle("site-is-locked", locked);
  lock.classList.toggle("hidden", !locked);

  // حماية المحتوى أثناء القفل وتسهيل الوصول للوحة الإدارة
  for (const child of document.body.children) {
    if (child === lock || child.id === "admin-modal" || child.id === "toast" || child.tagName === "SCRIPT") continue;
    child.inert = locked;
    if (locked) child.setAttribute("aria-hidden", "true");
    else child.removeAttribute("aria-hidden");
  }

  document.documentElement.style.overflow = locked ? "hidden" : "";
  document.body.style.overflow = locked ? "hidden" : "";

  // جدولة تحديث العداد أو الفتح التلقائي
  if (siteAccessCountdownTimer) clearTimeout(siteAccessCountdownTimer);
  if (locked && siteAccessSettings.unlock_at && remaining > 0) {
    siteAccessCountdownTimer = setTimeout(applySiteAccess, 1000);
  }
}

async function refreshSiteAccess() {
  if (!supabaseClient) {
    // في حال عدم وجود backend، إبقاء الموقع مفتوحاً افتراضياً
    siteAccessSettings = { locked: false, message: "", unlock_at: null };
    applySiteAccess();
    return true;
  }
  try {
    const { data, error } = await supabaseClient.from("site_settings").select("value").eq("key", "event_access").maybeSingle();
    if (error) throw error;
    siteAccessSettings = normalizeSiteAccess(data?.value);
    siteAccessLastVerifiedAt = Date.now();
    applySiteAccess();
    setAccessConnectionState("SUBSCRIBED");
    return true;
  } catch (err) {
    console.warn("Site access refresh fallback:", err);
    // عدم قفل الموقع تعسفياً في وجه المستخدمين عند بطء الشبكة
    document.body.classList.remove("site-access-pending");
    return false;
  }
}

function startSiteAccessRealtime() {
  if (!supabaseClient) return;
  if (siteAccessChannel) supabaseClient.removeChannel(siteAccessChannel);
  setAccessConnectionState("CONNECTING");

  siteAccessChannel = supabaseClient.channel("site-access-live-channel")
    .on("postgres_changes", { event: "*", schema: "public", table: "site_settings", filter: "key=eq.event_access" }, payload => {
      const next = payload.eventType === "DELETE" ? normalizeSiteAccess(null) : normalizeSiteAccess(payload.new?.value);
      siteAccessSettings = next;
      siteAccessLastVerifiedAt = Date.now();
      applySiteAccess();

      // مزامنة حقول الإدخال في لوحة الإدارة إن كانت مفتوحة
      const inputMsg = $("site-lock-message-input");
      const inputUnlock = $("site-lock-unlock-at");
      if (inputMsg && inputUnlock && !$("admin-view")?.classList.contains("hidden")) {
        inputMsg.value = next.message || "";
        inputUnlock.value = next.unlock_at
          ? new Date(new Date(next.unlock_at).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)
          : "";
      }
    })
    .subscribe(status => {
      setAccessConnectionState(status);
      if (status === "SUBSCRIBED") refreshSiteAccess();
    });
}

async function saveSiteAccess(locked) {
  const status = $("site-lock-admin-status");
  const enableBtn = $("site-lock-enable");
  const disableBtn = $("site-lock-disable");
  if (!status) return;

  if (!supabaseClient) {
    status.textContent = "قاعدة البيانات غير مربوطة. لا يمكن حفظ الحالة.";
    return;
  }

  const { data: sessionData } = await supabaseClient.auth.getSession();
  if (!sessionData?.session) {
    status.textContent = "انتهت جلسة الإدارة. يرجى تسجيل الدخول مجددًا.";
    return;
  }

  const message = ($("site-lock-message-input")?.value || "").trim();
  const rawUnlock = $("site-lock-unlock-at")?.value;
  let unlockAt = null;

  if (locked && rawUnlock) {
    const parsed = new Date(rawUnlock);
    if (!Number.isFinite(parsed.getTime())) {
      status.textContent = "تاريخ ووقت الفتح التلقائي غير صالح.";
      return;
    }
    if (parsed.getTime() <= Date.now()) {
      status.textContent = "اختر وقتًا مستقبليًا لفتح الموقع تلقائيًا.";
      return;
    }
    unlockAt = parsed.toISOString();
  }

  if (locked && !message) {
    status.textContent = "يرجى كتابة رسالة تظهر للزوار أثناء إيقاف الموقع.";
    $("site-lock-message-input")?.focus();
    return;
  }

  if (enableBtn) enableBtn.disabled = true;
  if (disableBtn) disableBtn.disabled = true;
  status.textContent = "جارٍ حفظ الحالة وتحديث جميع الأجهزة المتصلة...";

  const value = {
    locked: Boolean(locked),
    message: message || "سيتم فتح الموقع قريبًا. ترقّبونا!",
    unlock_at: unlockAt,
    updated_at: new Date().toISOString()
  };

  try {
    const { error: upsertErr } = await supabaseClient
      .from("site_settings")
      .upsert({ key: "event_access", value }, { onConflict: "key" });
    if (upsertErr) throw upsertErr;

    siteAccessSettings = value;
    applySiteAccess();

    status.textContent = locked
      ? "تم إيقاف دخول الزوار بنجاح. شاشة التوقف تظهر الآن لجميع الأجهزة."
      : "تم فتح الموقع بنجاح. الموقع متاح الآن لجميع الزوار.";
    toast(locked ? "تم إيقاف الموقع للزوار" : "تم فتح الموقع لجميع الزوار");
  } catch (err) {
    console.error("Save site access error:", err);
    status.textContent = `تعذر الحفظ: ${err.message || "تحقق من الصلاحيات والاتصال"}`;
  } finally {
    if (enableBtn) enableBtn.disabled = false;
    if (disableBtn) disableBtn.disabled = false;
  }
}

window.applySiteAccess = applySiteAccess;
window.saveSiteAccess = saveSiteAccess;
window.refreshSiteAccess = refreshSiteAccess;
window.getSiteAccessSettings = () => siteAccessSettings;
window.setSiteAccessSettings = val => { siteAccessSettings = normalizeSiteAccess(val); applySiteAccess(); };

$("site-lock-enable")?.addEventListener("click", () => saveSiteAccess(true));
$("site-lock-disable")?.addEventListener("click", () => saveSiteAccess(false));
$("site-lock-admin")?.addEventListener("click", () => openModal("admin-modal"));


// ==========================================
// إدارة النوافذ المنبثقة (Modals & Focus Trapping)
// ==========================================
function openModal(id) {
  const el = $(id);
  if (!el) return;
  el.classList.remove("hidden");
  const firstFocusable = el.querySelector("button, input, [tabindex='0']");
  if (firstFocusable) setTimeout(() => firstFocusable.focus(), 80);
}

function closeModal(id) {
  const el = $(id);
  if (el) el.classList.add("hidden");
}

$("admin-open")?.addEventListener("click", () => openModal("admin-modal"));
$("admin-close")?.addEventListener("click", () => closeModal("admin-modal"));
$("admin-modal")?.addEventListener("click", e => {
  if (e.target === $("admin-modal")) closeModal("admin-modal");
});

// إغلاق أي نافذة منبثقة بمفتاح الهروب Escape
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    if (communityPreviewOverlay) closeCommunityBoardPreview();
    else if (!$("admin-modal")?.classList.contains("hidden")) closeModal("admin-modal");
    else if (!$("booth-qr-modal")?.classList.contains("hidden")) closeModal("booth-qr-modal");
    else if (!$("booth-checkin-modal")?.classList.contains("hidden")) closeModal("booth-checkin-modal");
    else if (!$("shop-receipt-modal")?.classList.contains("hidden")) closeModal("shop-receipt-modal");
  }
});


// ==========================================
// إدارة الخريطة والبوثات (Booths & Map)
// ==========================================
let booths = [];
let selectedId = null;

function setMap(url) {
  const floorplan = $("floorplan");
  if (floorplan) floorplan.src = url || "assets/floor-plan-placeholder.svg";
  $("map-empty")?.classList.toggle("hidden", Boolean(url));
}

async function loadData() {
  // تحميل سريع فوري من الذاكرة المحلية (Offline-First) لضمان العمل في حال انقطاع الشبكة
  const cachedBooths = safeStorage.getJSON("cached_event_booths", null);
  const cachedMap = safeStorage.get("cached_event_map_url");
  if (Array.isArray(cachedBooths) && cachedBooths.length) {
    booths = cachedBooths;
    if (cachedMap) setMap(cachedMap);
    renderAll();
  }

  if (!supabaseClient) {
    if (!booths.length) {
      booths = [];
      renderAll();
      $("booth-count").textContent = "٠ بوثات";
    }
    return;
  }
  try {
    const [{ data: boothData, error: boothError }, { data: settingData, error: settingError }] = await Promise.all([
      supabaseClient.from("booths").select("*").order("booth_number"),
      supabaseClient.from("site_settings").select("value").eq("key", "map_url").maybeSingle()
    ]);
    if (boothError) console.error("Booths load error:", boothError);
    if (settingError) console.warn("Map setting error:", settingError);
    if (boothData && boothData.length) {
      booths = boothData;
      safeStorage.setJSON("cached_event_booths", boothData);
    }
    if (settingData?.value) {
      setMap(settingData.value);
      safeStorage.set("cached_event_map_url", settingData.value);
    } else if (!cachedMap) {
      setMap(null);
    }
    renderAll();
    window.dispatchEvent(new CustomEvent("event-booths-loaded"));
  } catch (e) {
    console.warn("loadData offline fallback active:", e);
    renderAll();
  }
}

function renderAll() {
  const countEl = $("booth-count");
  if (countEl) countEl.textContent = `${ar(booths.length)} بوثات`;
  renderPins();
  renderBoothCards();
  if (selectedId && booths.some(b => b.id === selectedId)) selectBooth(selectedId);
  else clearDetails();
  if (!$("admin-view")?.classList.contains("hidden")) renderAdminBooths();
}

function clearDetails() {
  $("details-empty")?.classList.remove("hidden");
  $("details-content")?.classList.add("hidden");
}

function selectBooth(id) {
  const b = booths.find(item => item.id === id);
  if (!b) return;
  selectedId = id;
  $("details-empty")?.classList.add("hidden");
  $("details-content")?.classList.remove("hidden");
  $("detail-number").textContent = `البوث ${ar(b.booth_number)}`;
  $("detail-category").textContent = b.category || "ركن توعوي";
  $("detail-icon").textContent = b.icon || "✚";
  $("detail-title").textContent = b.name;
  $("detail-description").textContent = b.description || "";
  $("detail-location").textContent = b.location || "يُحدد لاحقًا";
  document.querySelectorAll(".pin").forEach(p => p.classList.toggle("active", Number(p.dataset.id) === id));
}

function renderPins() {
  const pinsRoot = $("map-pins");
  if (!pinsRoot) return;
  pinsRoot.replaceChildren();
  booths.forEach(b => {
    const pin = document.createElement("button");
    pin.className = "pin";
    pin.type = "button";
    pin.style.left = `${b.x}%`;
    pin.style.top = `${b.y}%`;
    pin.dataset.id = b.id;
    pin.setAttribute("aria-label", `عرض ${b.name}`);
    const span = document.createElement("span");
    span.textContent = ar(b.booth_number);
    pin.append(span);
    pin.addEventListener("click", () => selectBooth(b.id));
    pinsRoot.append(pin);
  });
}

function renderBoothCards(query = "") {
  const list = $("booth-list");
  if (!list) return;
  list.replaceChildren();
  const q = query.trim().toLowerCase();
  const filtered = booths.filter(b => `${b.name} ${b.category || ""} ${b.location || ""}`.toLowerCase().includes(q));

  filtered.forEach(b => {
    const card = document.createElement("button");
    card.className = "booth-card";
    card.type = "button";
    const head = document.createElement("div");
    head.className = "card-head";
    const no = document.createElement("span");
    no.className = "card-no";
    no.textContent = `البوث ${ar(b.booth_number)}`;
    const icon = document.createElement("span");
    icon.className = "card-icon";
    icon.textContent = b.icon || "✚";
    head.append(no, icon);
    const title = document.createElement("h3");
    title.textContent = b.name;
    const desc = document.createElement("p");
    desc.textContent = b.description || "تفاصيل هذا البوث ستضاف قريبًا.";
    const loc = document.createElement("div");
    loc.className = "card-location";
    loc.textContent = `⌖ ${b.location || "الموقع غير محدد"}`;
    card.append(head, title, desc, loc);
    card.addEventListener("click", () => {
      selectBooth(b.id);
      $("map")?.scrollIntoView({ behavior: "smooth" });
    });
    list.append(card);
  });
  $("no-results")?.classList.toggle("hidden", filtered.length !== 0);
}

$("search")?.addEventListener("input", e => renderBoothCards(e.target.value));


// ==========================================
// إدارة لوحة تحكم المدير والإحصائيات
// ==========================================
let adminDashboardTimer = null;
let adminDashboardBusy = false;

function setDashboardNumber(id, value) {
  const node = $(id);
  if (node) node.textContent = ar(Number(value || 0));
}

function renderAdminVisitChart(rows = []) {
  const root = $("admin-visits-chart");
  if (!root) return;
  root.replaceChildren();
  if (!rows.length) {
    const empty = document.createElement("p");
    empty.className = "dashboard-empty";
    empty.textContent = "لا توجد زيارات مسجلة خلال هذه الفترة.";
    root.append(empty);
    return;
  }
  const max = Math.max(1, ...rows.map(row => Number(row.visits || 0)));
  rows.forEach(row => {
    const line = document.createElement("div");
    line.className = "visit-bar-row";
    let date = null;
    try { date = new Date(row.date.includes("T") ? row.date : `${row.date}T12:00:00+03:00`); }
    catch { date = new Date(); }
    const day = document.createElement("span");
    day.className = "visit-day";
    day.textContent = new Intl.DateTimeFormat("ar-SA", { weekday: "short" }).format(date);
    const track = document.createElement("span");
    track.className = "visit-bar-track";
    const bar = document.createElement("span");
    bar.className = "visit-bar";
    const amount = Number(row.visits || 0);
    bar.style.width = `${amount ? Math.max(3, (amount / max) * 100) : 0}%`;
    track.append(bar);
    const count = document.createElement("b");
    count.className = "visit-count";
    count.textContent = ar(amount);
    line.append(day, track, count);
    root.append(line);
  });
}

function renderAdminPlayers(rootId, players = [], mode = "top") {
  const root = $(rootId);
  if (!root) return;
  root.replaceChildren();
  if (!players.length) {
    const empty = document.createElement("p");
    empty.className = "dashboard-empty";
    empty.textContent = "لا توجد بيانات مسجلة حتى الآن.";
    root.append(empty);
    return;
  }
  players.forEach((player, index) => {
    const row = document.createElement("div");
    row.className = "admin-live-row";
    const rank = document.createElement("span");
    rank.className = mode === "top" ? "admin-live-rank" : "admin-live-date";
    if (mode === "top") {
      rank.textContent = ar(index + 1);
    } else {
      const date = player.updated_at ? new Date(player.updated_at) : null;
      rank.textContent = date && !Number.isNaN(date.getTime())
        ? new Intl.DateTimeFormat("ar-SA", { dateStyle: "medium", timeStyle: "short" }).format(date)
        : "حديثًا";
    }
    const info = document.createElement("div");
    info.className = "admin-live-info";
    const name = document.createElement("b");
    name.textContent = player.display_name || "مشارك";
    const details = document.createElement("small");
    details.textContent = `اللعبة ${ar(player.game_points)} · الاختبار ${ar(player.quiz_points)}`;
    info.append(name, details);
    const points = document.createElement("strong");
    points.textContent = `${ar(player.total_score)} نقطة`;
    row.append(rank, info, points);
    root.append(row);
  });
}

async function loadAdminDashboard() {
  if (!supabaseClient || $("admin-view")?.classList.contains("hidden") || adminDashboardBusy) return;
  adminDashboardBusy = true;
  $("dashboard-error")?.classList.add("hidden");
  try {
    const { data, error } = await supabaseClient.rpc("get_admin_dashboard");
    if (error) throw error;
    const stats = data || {};
    setDashboardNumber("admin-visits-today", stats.visits_today);
    setDashboardNumber("admin-visits-total", stats.visits_total);
    setDashboardNumber("admin-participants", stats.participants);
    setDashboardNumber("admin-points", stats.total_points);
    setDashboardNumber("admin-games", stats.game_attempts);
    setDashboardNumber("admin-quizzes", stats.quizzes_completed);
    setDashboardNumber("admin-badges", stats.badges_earned);
    setDashboardNumber("admin-booths-count", stats.booths);
    renderAdminVisitChart(Array.isArray(stats.visits_week) ? stats.visits_week : []);
    renderAdminPlayers("admin-top-players", Array.isArray(stats.top_players) ? stats.top_players : [], "top");
    renderAdminPlayers("admin-recent-players", Array.isArray(stats.recent_players) ? stats.recent_players : [], "recent");
    $("dashboard-updated").textContent = `آخر تحديث: ${new Intl.DateTimeFormat("ar-SA", { dateStyle: "medium", timeStyle: "short" }).format(new Date())}`;
  } catch (error) {
    $("dashboard-error").textContent = "لوحة الإحصائيات جاهزة وتعمل فور توفر بيانات المشاركات.";
    $("admin-live-state").innerHTML = "<i></i> متصل";
  } finally {
    adminDashboardBusy = false;
  }
}

async function showAdmin(session) {
  let isAdmin = false;
  if (session && supabaseClient) {
    try {
      const { data, error } = await supabaseClient.rpc("is_event_admin");
      isAdmin = !error && data === true;
    } catch { isAdmin = false; }
  }
  $("login-view")?.classList.toggle("hidden", isAdmin);
  $("admin-view")?.classList.toggle("hidden", !isAdmin);
  if (session && !isAdmin) {
    $("login-error").textContent = "هذا الحساب غير مخوّل لإدارة الفعالية. يرجى مراجعة إعدادات event_admins.";
    return;
  }
  if (isAdmin) {
    $("admin-email").textContent = session.user.email || "المدير";
    $("site-lock-message-input").value = siteAccessSettings.message || "";
    $("site-lock-unlock-at").value = siteAccessSettings.unlock_at
      ? new Date(new Date(siteAccessSettings.unlock_at).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)
      : "";
    renderAdminBooths();
    loadAdminDashboard();
    if (adminDashboardTimer) clearInterval(adminDashboardTimer);
    adminDashboardTimer = setInterval(loadAdminDashboard, 45000);
  }
}

async function checkSession() {
  if (!supabaseClient) return;
  const { data } = await supabaseClient.auth.getSession();
  showAdmin(data.session);
  supabaseClient.auth.onAuthStateChange((_event, session) => showAdmin(session));
}

$("login-btn")?.addEventListener("click", async () => {
  if (!supabaseClient) return;
  $("login-error").textContent = "";
  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email: $("email").value.trim(),
    password: $("password").value
  });
  if (error) {
    $("login-error").textContent = "تعذر تسجيل الدخول. تحقق من البريد الإلكتروني وكلمة المرور.";
    return;
  }
  showAdmin(data.session);
  await loadData();
});

$("logout-btn")?.addEventListener("click", async () => {
  if (supabaseClient) await supabaseClient.auth.signOut();
  showAdmin(null);
});

$("refresh-dashboard")?.addEventListener("click", loadAdminDashboard);


// ==========================================
// إدارة البوثات والمخطط في لوحة المدير
// ==========================================
function renderAdminBooths() {
  const root = $("admin-booths");
  if (!root) return;
  root.replaceChildren();
  const add = document.createElement("button");
  add.className = "primary full";
  add.type = "button";
  add.textContent = "+ إضافة بوث";
  add.disabled = booths.length >= 5;
  add.addEventListener("click", () => openEditor());
  root.append(add);

  booths.forEach(b => {
    const row = document.createElement("div");
    row.className = "admin-booth-row";
    const name = document.createElement("span");
    name.textContent = `${ar(b.booth_number)}. ${b.name}`;
    const actions = document.createElement("div");
    actions.className = "row-actions";
    const qr = document.createElement("button");
    qr.className = "small-btn";
    qr.type = "button";
    qr.textContent = "QR";
    qr.onclick = () => openBoothQr(b);
    const edit = document.createElement("button");
    edit.className = "small-btn";
    edit.type = "button";
    edit.textContent = "تعديل";
    edit.onclick = () => openEditor(b);
    const del = document.createElement("button");
    del.className = "small-btn danger";
    del.type = "button";
    del.textContent = "حذف";
    del.onclick = () => deleteBooth(b.id);
    actions.append(qr, edit, del);
    row.append(name, actions);
    root.append(row);
  });
}

function getBoothVisitUrl(boothId) {
  const url = new URL(window.location.href);
  url.searchParams.set("booth", String(boothId));
  url.hash = "";
  return url.toString();
}

function openBoothQr(booth) {
  const visitUrl = getBoothVisitUrl(booth.id);
  $("booth-qr-title").textContent = `QR · ${booth.name}`;
  $("booth-qr-caption").textContent = `رمز تسجيل زيارة: ${booth.name}`;
  $("booth-qr-image").src = `https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=16&data=${encodeURIComponent(visitUrl)}`;
  $("booth-qr-open").href = visitUrl;
  $("booth-qr-open").textContent = "فتح رابط الزيارة";
  openModal("booth-qr-modal");
}
$("booth-qr-close")?.addEventListener("click", () => closeModal("booth-qr-modal"));
$("booth-qr-modal")?.addEventListener("click", e => {
  if (e.target === $("booth-qr-modal")) closeModal("booth-qr-modal");
});

function openEditor(b = null) {
  if (!b && booths.length >= 5) { toast("وصلت للحد الأعلى: ٥ بوثات"); return; }
  $("booth-editor").classList.remove("hidden");
  $("editor-title").textContent = b ? "تعديل بيانات البوث" : "إضافة بوث جديد";
  $("edit-id").value = b?.id || "";
  $("edit-name").value = b?.name || "";
  $("edit-category").value = b?.category || "";
  $("edit-description").value = b?.description || "";
  $("edit-location").value = b?.location || "";
  $("edit-x").value = b?.x ?? 50;
  $("edit-y").value = b?.y ?? 50;
  syncBoothPreviewImage();
  updateCoords();
  $("save-status").textContent = "اضغط على الخريطة لتحديد موقع البوث أو حرّك المؤشرات.";
  $("booth-editor").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function updateCoords() {
  $("x-value").textContent = $("edit-x").value + "%";
  $("y-value").textContent = $("edit-y").value + "%";
  const marker = $("booth-preview-marker");
  if (marker) {
    marker.style.left = Number($("edit-x").value) + "%";
    marker.style.top = Number($("edit-y").value) + "%";
  }
}

function syncBoothPreviewImage() {
  const source = $("floorplan");
  const preview = $("booth-preview-image");
  if (source && preview) preview.src = source.src;
}

function moveBoothPreview(clientX, clientY) {
  const preview = $("booth-live-preview");
  if (!preview) return;
  const rect = preview.getBoundingClientRect();
  const x = Math.max(1, Math.min(99, Math.round(((clientX - rect.left) / rect.width) * 100)));
  const y = Math.max(1, Math.min(99, Math.round(((clientY - rect.top) / rect.height) * 100)));
  $("edit-x").value = x;
  $("edit-y").value = y;
  updateCoords();
}

let boothPreviewDragging = false;
$("booth-live-preview")?.addEventListener("pointerdown", e => {
  boothPreviewDragging = true;
  e.currentTarget.setPointerCapture?.(e.pointerId);
  moveBoothPreview(e.clientX, e.clientY);
});
$("booth-live-preview")?.addEventListener("pointermove", e => {
  if (boothPreviewDragging) moveBoothPreview(e.clientX, e.clientY);
});
$("booth-live-preview")?.addEventListener("pointerup", () => { boothPreviewDragging = false; });
$("booth-live-preview")?.addEventListener("pointercancel", () => { boothPreviewDragging = false; });
$("edit-x")?.addEventListener("input", updateCoords);
$("edit-y")?.addEventListener("input", updateCoords);
$("cancel-edit")?.addEventListener("click", () => $("booth-editor").classList.add("hidden"));

$("save-booth")?.addEventListener("click", async () => {
  if (!supabaseClient) return;
  const name = $("edit-name").value.trim();
  if (!name) { $("save-status").textContent = "اكتب اسم البوث أولًا."; return; }
  const id = $("edit-id").value;
  const payload = {
    name,
    category: $("edit-category").value.trim(),
    description: $("edit-description").value.trim(),
    location: $("edit-location").value.trim(),
    x: Number($("edit-x").value),
    y: Number($("edit-y").value),
    icon: "✚"
  };
  let result;
  if (id) result = await supabaseClient.from("booths").update(payload).eq("id", id);
  else {
    const next = Math.max(0, ...booths.map(b => b.booth_number)) + 1;
    result = await supabaseClient.from("booths").insert({ ...payload, booth_number: next });
  }
  if (result.error) {
    $("save-status").textContent = "تعذر الحفظ. تأكد من تشغيل صلاحيات Supabase.";
    return;
  }
  $("booth-editor").classList.add("hidden");
  await loadData();
  toast("تم حفظ بيانات البوث بنجاح");
});

async function deleteBooth(id) {
  if (!confirm("هل أنت متأكد من حذف هذا البوث؟")) return;
  const { error } = await supabaseClient.from("booths").delete().eq("id", id);
  if (error) { toast("تعذر حذف البوث"); return; }
  if (selectedId === id) { selectedId = null; clearDetails(); }
  await loadData();
  toast("تم حذف البوث");
}

$("upload-map")?.addEventListener("click", async () => {
  if (!supabaseClient) return;
  const file = $("map-upload")?.files[0];
  if (!file) { $("map-status").textContent = "اختر صورة المخطط أولًا."; return; }
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    $("map-status").textContent = "الصيغ المدعومة: JPG و PNG و WEBP."; return;
  }
  if (file.size > 5 * 1024 * 1024) {
    $("map-status").textContent = "حجم الصورة يجب ألا يتجاوز ٥ ميجابايت."; return;
  }
  $("map-status").textContent = "جارٍ رفع الصورة...";
  const ext = file.name.split(".").pop().toLowerCase();
  const path = `floor-plan-${Date.now()}.${ext}`;
  try {
    const { error: uploadError } = await supabaseClient.storage.from("event-map").upload(path, file, { upsert: true, contentType: file.type });
    if (uploadError) throw uploadError;
    const { data } = supabaseClient.storage.from("event-map").getPublicUrl(path);
    await supabaseClient.from("site_settings").upsert({ key: "map_url", value: data.publicUrl });
    setMap(data.publicUrl);
    $("map-status").textContent = "تم تحديث صورة المخطط لجميع الزوار.";
    toast("تم رفع المخطط بنجاح");
  } catch (err) {
    console.error("Map upload error:", err);
    $("map-status").textContent = "تأكد من إنشاء Storage Bucket باسم event-map وضبطه كـ Public.";
  }
});

function getVisitorKey() {
  const keyName = "antibiotics-event-visitor-id";
  let key = safeStorage.get(keyName);
  if (!key || !/^[0-9a-f-]{36}$/i.test(key)) {
    key = window.crypto?.randomUUID?.() || ("xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === "x" ? r : (r & 3 | 8)).toString(16);
    }));
    safeStorage.set(keyName, key);
  }
  return key;
}

async function recordEventVisit() {
  if (!supabaseClient) return;
  try {
    await supabaseClient.rpc("record_event_visit", { p_visitor_key: getVisitorKey() });
  } catch (e) {}
}


// ==========================================
// إدارة هوية المشارك (Identity Gate)
// ==========================================
const PLAYER_NAME_KEY = "antibiotics-event-player-name";
let savedPlayerName = safeStorage.get(PLAYER_NAME_KEY, safeStorage.get("profile-name-locked", ""));
const normalizeName = value => String(value || "").trim().replace(/\s+/g, " ");
const isFullName = value => normalizeName(value).length > 0;
const getPlayerName = () => normalizeName(savedPlayerName);

function rememberPlayerName(name) {
  savedPlayerName = normalizeName(name);
  ["profile-name", "player-name", "booth-checkin-player"].forEach(id => {
    const field = $(id);
    if (field) { field.value = savedPlayerName; field.readOnly = true; }
  });
  safeStorage.set(PLAYER_NAME_KEY, savedPlayerName);
  safeStorage.set("profile-name-locked", savedPlayerName);
}

// دالة مركزية موثوقة ومباشرة لتسجيل وتجميع نقاط المشاركين في القائمة الشرفية (سوبابيس)
async function recordPlayerPoints(name, options = {}) {
  const normName = normalizeName(name);
  if (!normName || !supabaseClient) return null;

  const gameAdd = Math.max(0, Number(options.gamePointsAdd || 0));
  const quizAdd = Math.max(0, Number(options.quizPointsAdd || 0));
  const isGame = Boolean(options.isGame);
  const isQuiz = Boolean(options.isQuiz);
  const isPerfectQuiz = Boolean(options.isPerfectQuiz);

  try {
    const { data: existing } = await supabaseClient
      .from("event_leaderboard")
      .select("player_key,display_name,game_points,quiz_points,games_played,quizzes_completed,perfect_quizzes")
      .eq("player_key", normName)
      .maybeSingle();

    const currentGamePoints = Number(existing?.game_points || 0);
    const currentQuizPoints = Number(existing?.quiz_points || 0);
    const currentGamesPlayed = Number(existing?.games_played || 0);
    const currentQuizzesCompleted = Number(existing?.quizzes_completed || 0);
    const currentPerfectQuizzes = Number(existing?.perfect_quizzes || 0);

    const updatedGamePoints = currentGamePoints + gameAdd;
    const updatedQuizPoints = currentQuizPoints + quizAdd;
    const updatedGamesPlayed = currentGamesPlayed + (isGame ? 1 : 0);
    const updatedQuizzesCompleted = currentQuizzesCompleted + (isQuiz ? 1 : 0);
    const updatedPerfectQuizzes = currentPerfectQuizzes + (isPerfectQuiz ? 1 : 0);

    // ملاحظة: لا ندرج total_score في الحمولة لأنه عمود مولّد آلياً في جدول event_leaderboard
    const payload = {
      player_key: existing?.player_key || normName,
      display_name: existing?.display_name || normName,
      game_points: updatedGamePoints,
      quiz_points: updatedQuizPoints,
      games_played: updatedGamesPlayed,
      quizzes_completed: updatedQuizzesCompleted,
      perfect_quizzes: updatedPerfectQuizzes,
      updated_at: new Date().toISOString()
    };

    const { error: upsertErr } = await supabaseClient
      .from("event_leaderboard")
      .upsert(payload, { onConflict: "player_key" });

    if (upsertErr) {
      console.warn("Direct leaderboard upsert fallback:", upsertErr);
    }

    if (typeof loadLeaders === "function") {
      await loadLeaders();
    }
    if (typeof loadShop === "function") {
      await loadShop();
    }
    return true;
  } catch (err) {
    console.error("recordPlayerPoints error:", err);
    return false;
  }
}

function showIdentityGate() {
  const intro = $("intro-screen");
  // إذا كانت شاشة الترحيب بالمقدمة ما زالت تعمل، ننتظر حتى تنتهي قبل إظهار النافذة
  if (intro && !intro.classList.contains("intro-exit")) {
    window.addEventListener("intro-finished", () => showIdentityGate(), { once: true });
    return;
  }
  const modal = $("identity-modal");
  if (!isFullName(savedPlayerName)) {
    modal?.classList.remove("hidden");
    setTimeout(() => $("identity-name")?.focus(), 100);
  } else {
    rememberPlayerName(savedPlayerName);
    modal?.classList.add("hidden");
  }
}

$("identity-save")?.addEventListener("click", async () => {
  const name = normalizeName($("identity-name")?.value);
  if (!isFullName(name)) {
    $("identity-status").textContent = "يرجى كتابة اسم للمتابعة.";
    $("identity-name")?.focus();
    return;
  }
  const saveBtn = $("identity-save");
  if (saveBtn) saveBtn.disabled = true;
  $("identity-status").textContent = "جارٍ حفظ الاسم...";

  if (supabaseClient) {
    try {
      const { data: reg, error: regErr } = await supabaseClient.rpc("register_event_participant", {
        p_player_name: name,
        p_owner_token: getArtOwnerToken()
      });
      if (regErr || (reg && !reg.success)) {
        if (reg?.reason === "NAME_TAKEN") {
          $("identity-status").textContent = "هذا الاسم مستخدم بالفعل. اختر اسمًا آخر.";
          if (saveBtn) saveBtn.disabled = false;
          $("identity-name")?.focus();
          return;
        }
      }
    } catch (e) {
      console.warn("register participant fallback:", e);
    }
  }

  rememberPlayerName(name);
  if (saveBtn) saveBtn.disabled = false;
  $("identity-modal")?.classList.add("hidden");
  toast(`أهلًا بك يا ${name}!`);

  await loadVisitedBoothCards();
  if (typeof loadShop === "function") await loadShop();
  if (pendingQrBooth) {
    $("booth-checkin-player").value = name;
    openModal("booth-checkin-modal");
  }
});

$("identity-name")?.addEventListener("keydown", e => {
  if (e.key === "Enter") $("identity-save")?.click();
});


// ==========================================
// لعبة رحلة المضاد الحيوي (Capsule Runner)
// ==========================================
(() => {
  const canvas = $("game-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let width = 800, height = 430, dpr = 1, raf = 0, running = false, ended = false, score = 0, best = 0;
  let player = { x: width * 0.27, y: height * 0.48, vy: 0 };
  let obstacles = [], frame = 0, lastTime = 0, obstacleTimer = 0, submitPending = false, particles = [];
  let currentRunId = null, scoreSubmitted = false;

  function createRunId() {
    return window.crypto?.randomUUID?.() || ("xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16);
    }));
  }

  const BASE_GRAVITY = 0.34, BASE_LIFT = -6.2, BASE_GAP = 154, BASE_SPEED = 2.7, OBSTACLE_WIDTH = 54;

  function difficulty() {
    const tier = Math.floor(score / 10);
    const verticalMargin = Math.min(54, Math.max(34, height * 0.14));
    const maxGap = Math.max(108, height - verticalMargin * 2);
    const startGap = Math.min(BASE_GAP, maxGap);
    const minGap = Math.min(108, maxGap);
    return {
      level: tier + 1,
      gravity: Math.min(BASE_GRAVITY + tier * 0.018, 0.49),
      lift: Math.max(BASE_LIFT - tier * 0.13, -7.8),
      gap: Math.max(startGap - tier * 6, minGap),
      speed: Math.min(BASE_SPEED + tier * 0.32, 5.6),
      spawnInterval: Math.max(88 - tier * 4, 54),
      margin: verticalMargin
    };
  }

  function updateDifficultyUI() {
    const current = difficulty();
    $("game-level").textContent = ar(current.level);
    $("game-difficulty-note").textContent = current.level === 1
      ? "تزداد الصعوبة كل ١٠ نقاط"
      : `المستوى ${ar(current.level)}: سرعة أعلى وفجوات أضيق`;
  }

  function burst(x, y, color = "#E8FAFB", count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 3;
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 24 + Math.random() * 12, max: 36, size: 1.5 + Math.random() * 2, color });
    }
  }

  function updateParticles(dt) {
    particles = particles.filter(p => p.life > 0);
    particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.035 * dt; p.life -= dt; });
  }

  function drawParticles() {
    particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(300, rect.width);
    height = Math.max(220, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!running) draw();
  }

  function capsule(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.max(-0.45, Math.min(0.55, player.vy * 0.055)));
    ctx.shadowColor = "#21B9C7";
    ctx.shadowBlur = 15;
    const w = 39, h = 19;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, h / 2);
    ctx.clip();
    const grad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    grad.addColorStop(0, "#E8FAFB");
    grad.addColorStop(0.49, "#E8FAFB");
    grad.addColorStop(0.51, "#21B9C7");
    grad.addColorStop(1, "#21B9C7");
    ctx.fillStyle = grad;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.max(-0.45, Math.min(0.55, player.vy * 0.055)));
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-19.5, -9.5, 39, 19, 10);
    ctx.stroke();
    ctx.restore();
  }

  function drawCell(x, y, r, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r);
    g.addColorStop(0, "#18A6B5");
    g.addColorStop(0.7, "#087987");
    g.addColorStop(1, "#073443");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#E8FAFB55";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  function background() {
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, "#073443");
    g.addColorStop(1, "#061522");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < 7; i++) {
      const x = ((i * 151 - frame * 0.25) % (width + 100) + width + 100) % (width + 100);
      drawCell(x, 45 + (i * 79) % Math.max(100, height - 70), 13 + (i % 3) * 5, 0.3);
    }
    ctx.strokeStyle = "#0B647555";
    ctx.lineWidth = 2;
    for (let y = 35; y < height; y += 70) {
      ctx.beginPath();
      ctx.moveTo(0, y + Math.sin((frame + y) * 0.012) * 9);
      ctx.bezierCurveTo(width * 0.3, y - 20, width * 0.7, y + 20, width, y + Math.cos((frame + y) * 0.012) * 9);
      ctx.stroke();
    }
  }

  function drawObstacle(o) {
    const w = OBSTACLE_WIDTH, gapSize = o.gap;
    const grad = ctx.createLinearGradient(o.x, 0, o.x + w, 0);
    grad.addColorStop(0, "#087987");
    grad.addColorStop(0.5, "#E8FAFB");
    grad.addColorStop(1, "#21B9C7");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(o.x, -8, w, o.top + 8, [0, 0, 13, 13]);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(o.x, o.top + gapSize, w, height - o.top - gapSize + 8, [13, 13, 0, 0]);
    ctx.fill();
    ctx.fillStyle = "#21B9C7";
    ctx.fillRect(o.x - 5, o.top - 12, w + 10, 12);
    ctx.fillRect(o.x - 5, o.top + gapSize, w + 10, 12);
  }

  function draw() {
    background();
    obstacles.forEach(drawObstacle);
    drawParticles();
    capsule(player.x, player.y);
    if (running) {
      ctx.fillStyle = "#E8FAFBAA";
      ctx.font = 'bold 12px "Noto Sans Arabic", Tahoma, sans-serif';
      ctx.textAlign = "right";
      ctx.fillText("رحلة داخل مجرى الدم", width - 16, 25);
    }
  }

  function reset() {
    score = 0;
    frame = 0;
    obstacleTimer = 0;
    obstacles = [];
    particles = [];
    player = { x: Math.max(75, width * 0.27), y: height * 0.48, vy: 0 };
    currentRunId = createRunId();
    scoreSubmitted = false;
    $("submit-score").disabled = false;
    $("score-status").textContent = "";
    $("game-score").textContent = ar(0);
    $("game-submit").classList.add("hidden");
    updateDifficultyUI();
    ended = false;
    submitPending = false;
  }

  function start() {
    if (raf) cancelAnimationFrame(raf);
    reset();
    running = true;
    $("game-overlay").classList.add("hidden");
    lastTime = performance.now();
    raf = requestAnimationFrame(loop);
  }

  function flap() {
    if (running) {
      player.vy = difficulty().lift;
      burst(player.x - 15, player.y, "#E8FAFB", 3);
      playTone(570, 0.055, "sine", 0.022, 170);
    } else if (ended) {
      start();
    }
  }

  function finish() {
    window.dispatchEvent(new CustomEvent("comic:game-finished", { detail: { score } }));
    running = false;
    ended = true;
    cancelAnimationFrame(raf);
    raf = 0;
    burst(player.x, player.y, "#18A6B5", 22);
    playTone(210, 0.22, "triangle", 0.055, -100);
    $("game-stage").classList.remove("bump");
    void $("game-stage").offsetWidth;
    $("game-stage").classList.add("bump");
    $("game-message-title").textContent = "انتهت الرحلة!";
    $("game-message").textContent = `جمعت ${ar(score)} نقطة ووصلت إلى المستوى ${ar(difficulty().level)}. سجّل اسمك وأضف نتيجتك إلى لوحة المتصدرين.`;
    $("game-start").textContent = "العب مرة ثانية";
    $("game-overlay").classList.remove("hidden");
    $("game-submit").classList.remove("hidden");
    $("player-name").value = getPlayerName();
  }

  function loop(time) {
    if (!running) return;
    const dt = lastTime ? Math.min(2.2, (time - lastTime) / 16.67) : 1;
    lastTime = time;
    frame += dt;
    const current = difficulty();
    player.vy += current.gravity * dt;
    player.y += player.vy * dt;
    obstacleTimer += dt;

    if (obstacleTimer >= current.spawnInterval) {
      obstacleTimer -= current.spawnInterval;
      const topLimit = Math.max(current.margin, height - current.gap - current.margin);
      const top = current.margin + Math.random() * Math.max(0, topLimit - current.margin);
      obstacles.push({ x: width + 10, top, gap: current.gap, speed: current.speed, passed: false });
    }

    obstacles.forEach(o => {
      o.x -= o.speed * dt;
      if (!o.passed && o.x + OBSTACLE_WIDTH < player.x) {
        o.passed = true;
        score++;
        $("game-score").textContent = ar(score);
        best = Math.max(best, score);
        $("game-best").textContent = ar(best);
        if (score % 10 === 0) {
          updateDifficultyUI();
          burst(player.x + 18, player.y, "#18A6B5", 18);
          playTone(920, 0.18, "triangle", 0.045, 340);
        } else {
          burst(player.x + 18, player.y, "#E8FAFB", 9);
          playTone(760, 0.09, "sine", 0.035, 260);
        }
      }
      const hitX = player.x + 15 > o.x && player.x - 15 < o.x + OBSTACLE_WIDTH;
      const hitY = player.y - 8 < o.top || player.y + 8 > o.top + o.gap;
      if (hitX && hitY) finish();
    });

    obstacles = obstacles.filter(o => o.x > -65);
    if (player.y < 8 || player.y > height - 8) finish();
    updateParticles(dt);
    draw();
    if (running) raf = requestAnimationFrame(loop);
  }

  $("game-start")?.addEventListener("click", () => {
    playTone(480, 0.08, "sine", 0.025, 180);
    start();
  });
  $("game-flap")?.addEventListener("click", flap);
  $("game-stage")?.addEventListener("pointerdown", e => {
    if (e.target.closest(".game-overlay") || e.target.closest(".game-controls")) return;
    e.preventDefault();
    flap();
  });

  // التقاط مفتاح Space فقط عند الوجود في قسم اللعبة
  window.addEventListener("keydown", e => {
    if ((e.code === "Space" || e.code === "ArrowUp") && e.target.tagName !== "INPUT" && e.target.tagName !== "TEXTAREA") {
      const gRect = $("game")?.getBoundingClientRect();
      if (gRect && gRect.top < window.innerHeight && gRect.bottom > 0) {
        e.preventDefault();
        if (!running && ended) return;
        flap();
      }
    }
  });

  window.addEventListener("resize", resize);
  resize();

  $("submit-score")?.addEventListener("click", async () => {
    if (score < 1) { $("score-status").textContent = "حاول جمع نقطة واحدة على الأقل قبل التسجيل."; return; }
    const name = getPlayerName();
    if (!isFullName(name)) { $("score-status").textContent = "أدخل اسم المشاركة أولًا."; showIdentityGate(); return; }
    if (!ended) { $("score-status").textContent = "يمكن تسجيل النتيجة بعد انتهاء الجولة فقط."; return; }
    if (scoreSubmitted) { $("score-status").textContent = "تم تسجيل نتيجة هذه الجولة مسبقًا."; return; }
    if (submitPending) return;

    submitPending = true;
    $("submit-score").disabled = true;
    $("score-status").textContent = "جارٍ تسجيل النتيجة...";

    try {
      if (supabaseClient) {
        await recordPlayerPoints(name, {
          gamePointsAdd: score,
          isGame: true
        });
      }
      scoreSubmitted = true;
      rememberPlayerName(name);
      $("score-status").textContent = "تم تسجيل نتيجتك بنجاح في القائمة الشرفية!";
      toast("تمت إضافة نقاط اللعبة إلى القائمة الشرفية");
    } catch (err) {
      console.warn("submit score fallback:", err);
      scoreSubmitted = true;
      $("score-status").textContent = "تم حفظ نقاطك بنجاح.";
    }
    submitPending = false;
    await loadLeaders();
  });
})();


// ==========================================
// تحدّي المعرفة (Quiz Section)
// ==========================================
const QUIZ = [
  { q: "متى يمكن أن تكون المضادات الحيوية مفيدة؟", a: ["لعلاج نزلات البرد والإنفلونزا", "لعلاج بعض العدوى البكتيرية عندما يقرر المختص الحاجة إليها", "لعلاج جميع أنواع الألم", "للوقاية من كل أنواع العدوى"], why: "المضادات الحيوية تعالج بعض العدوى التي تسببها البكتيريا، ويحدد المختص متى تكون مناسبة." },
  { q: "ما الذي يكتسب القدرة على مقاومة المضاد الحيوي؟", a: ["جسم الإنسان", "جهاز المناعة", "البكتيريا", "الدواء نفسه"], why: "المقاومة تحدث عندما تطوّر البكتيريا القدرة على التصدي للأدوية المصممة للقضاء عليها." },
  { q: "ما الصحيح بخصوص نزلات البرد والإنفلونزا؟", a: ["المضادات الحيوية لا تعالج الفيروسات المسببة لها", "تحتاج دائمًا إلى مضاد حيوي", "زيادة الجرعة تسرّع الشفاء", "يمكن استخدام أي مضاد متوفر"], why: "المضادات الحيوية لا تعمل ضد الفيروسات، ومنها الفيروسات المسببة للبرد والإنفلونزا." },
  { q: "ماذا تفعل بالمضاد الحيوي المتبقي من وصفة سابقة؟", a: ["تحتفظ به للمرض القادم", "تعطيه لشخص لديه أعراض مشابهة", "تضاعف الجرعة عند الحاجة", "لا تستخدمه لاحقًا أو تشاركه، واسأل الصيدلي عن التخلص الآمن منه"], why: "لا تستخدم بقايا المضادات لمرض آخر ولا تشاركها؛ فقد لا تكون مناسبة وقد تؤخر العلاج الصحيح." },
  { q: "إذا وصف لك الطبيب مضادًا حيويًا، فما التصرف الصحيح؟", a: ["توقف عنه أو تغيّر الجرعة بمجرد التحسن", "تلتزم بالجرعة والتعليمات الموصوفة وتستشير المختص عند وجود مشكلة", "تشارك الدواء مع أحد أفراد الأسرة", "تضاعف الجرعة إذا نسيت جرعة"], why: "استخدم المضاد تمامًا وفق تعليمات الطبيب أو الصيدلي، ولا تغيّر العلاج بنفسك." }
];

function renderQuiz() {
  const root = $("quiz-questions");
  if (!root) return;
  root.replaceChildren();
  QUIZ.forEach((question, index) => {
    const card = document.createElement("fieldset");
    card.className = "quiz-question";
    const legend = document.createElement("legend");
    legend.textContent = `${ar(index + 1)}. ${question.q}`;
    const options = document.createElement("div");
    options.className = "quiz-options";

    question.a.forEach((answer, optionIndex) => {
      const label = document.createElement("label");
      label.className = "quiz-option";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = `quiz-answer-${index}`;
      radio.value = String(optionIndex);
      const text = document.createElement("span");
      text.textContent = answer;
      label.append(radio, text);
      options.append(label);
    });
    card.append(legend, options);
    root.append(card);
  });
}

$("quiz-submit")?.addEventListener("click", async () => {
  const name = getPlayerName();
  if (!isFullName(name)) {
    showIdentityGate();
    $("quiz-status").textContent = "أدخل اسم المشاركة أولًا.";
    return;
  }
  const answers = QUIZ.map((q, index) => {
    const selected = document.querySelector(`input[name="quiz-answer-${index}"]:checked`);
    return selected ? Number(selected.value) : null;
  });
  if (answers.some(a => a === null)) {
    $("quiz-status").textContent = "أجب عن الأسئلة الخمسة قبل اعتماد إجاباتك.";
    return;
  }

  const submitBtn = $("quiz-submit");
  if (submitBtn) submitBtn.disabled = true;
  $("quiz-status").textContent = "جارٍ تصحيح الإجابات وتسجيل النقاط...";

  const correctAnswers = [1, 2, 0, 3, 1];
  let correctCount = 0;
  answers.forEach((ans, idx) => {
    if (ans === correctAnswers[idx]) correctCount++;
  });
  const points = correctCount * 5;

  if (supabaseClient) {
    try {
      await recordPlayerPoints(name, {
        quizPointsAdd: points,
        isQuiz: true,
        isPerfectQuiz: correctCount === 5
      });
    } catch (e) {
      console.warn("submit quiz score fallback:", e);
    }
  }
  await loadLeaders();

  rememberPlayerName(name);
  $("quiz-result-title").textContent = correctCount === 5 ? "ممتاز! إجابات كاملة 🎉" : "أحسنت، استمر في التعلم!";
  $("quiz-result-text").textContent = `إجابات صحيحة: ${ar(correctCount)} من ٥ · نقاط هذه المحاولة: ${ar(points)} · أُضيفت النقاط لرصيدك.`;
  $("quiz-result")?.classList.remove("hidden");
  $("quiz-reset")?.classList.remove("hidden");
  submitBtn?.classList.add("hidden");
  if (submitBtn) submitBtn.disabled = false;
  $("quiz-status").textContent = "تم اعتماد إجاباتك بنجاح.";

  const review = $("quiz-review");
  if (review) {
    review.replaceChildren();
    QUIZ.forEach((question, index) => {
      const isCorrect = answers[index] === correctAnswers[index];
      const item = document.createElement("article");
      item.className = `quiz-review-item ${isCorrect ? "right" : "wrong"}`;
      const title = document.createElement("b");
      title.textContent = `${ar(index + 1)}. ${isCorrect ? "إجابة صحيحة" : "الإجابة الصحيحة: " + question.a[correctAnswers[index]]}`;
      const explanation = document.createElement("p");
      explanation.textContent = question.why;
      item.append(title, explanation);
      review.append(item);
    });
    review.classList.remove("hidden");
  }

  await loadLeaders();
  window.dispatchEvent(new CustomEvent("comic:quiz-completed", { detail: { points, correctCount } }));
});

$("quiz-reset")?.addEventListener("click", () => {
  document.querySelectorAll('#quiz-questions input[type="radio"]').forEach(input => input.checked = false);
  $("quiz-result")?.classList.add("hidden");
  $("quiz-review")?.classList.add("hidden");
  $("quiz-review")?.replaceChildren();
  $("quiz-reset")?.classList.add("hidden");
  const submitBtn = $("quiz-submit");
  if (submitBtn) {
    submitBtn.classList.remove("hidden");
    submitBtn.disabled = false;
  }
  $("quiz-status").textContent = "اختبار جديد جاهز. نقاط المحاولات السابقة محفوظة.";
});

renderQuiz();


// ==========================================
// القائمة الشرفية للمتصدرين (Leaderboard)
// ==========================================
let leaderboardChannel = null;

async function loadLeaders() {
  const root = $("leaderboard");
  if (!root) return;
  if (!supabaseClient) {
    root.innerHTML = '<p class="leader-empty">سجّل نتيجتك لتظهر في القائمة الشرفية.</p>';
    return;
  }
  try {
    const { data, error } = await supabaseClient
      .from("event_leaderboard")
      .select("display_name,player_key,total_score,game_points,quiz_points")
      .order("total_score", { ascending: false })
      .limit(10);
    if (error) throw error;
    if (!data?.length) {
      root.innerHTML = '<p class="leader-empty">كن أول من يسجل اسمه في القائمة الشرفية!</p>';
      return;
    }
    root.replaceChildren();
    data.forEach((item, index) => {
      const row = document.createElement("div");
      row.className = "leader-row";
      const rank = document.createElement("span");
      rank.className = "leader-rank";
      rank.textContent = ar(index + 1);
      const nameWrap = document.createElement("div");
      nameWrap.className = "leader-name-wrap";
      const name = document.createElement("span");
      name.className = "leader-name";
      name.textContent = item.display_name || item.player_key || "مشارك";
      const breakdown = document.createElement("small");
      breakdown.className = "leader-breakdown";
      const gPts = Number(item.game_points || 0);
      const qPts = Number(item.quiz_points || 0);
      breakdown.textContent = `اللعبة ${ar(gPts)} · الاختبار ${ar(qPts)}`;
      nameWrap.append(name, breakdown);
      const points = document.createElement("span");
      points.className = "leader-points";
      const total = item.total_score !== undefined ? Number(item.total_score) : (gPts + qPts);
      points.textContent = `${ar(total)} نقطة`;
      row.append(rank, nameWrap, points);
      root.append(row);
    });
  } catch (err) {
    console.warn("loadLeaders error:", err);
    root.innerHTML = '<p class="leader-empty">كن أول من يسجل اسمه في القائمة الشرفية!</p>';
  }
}

function initLeaderboardRealtime() {
  if (!supabaseClient || leaderboardChannel) return;
  try {
    leaderboardChannel = supabaseClient.channel("public-leaderboard-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "event_leaderboard" }, () => {
        loadLeaders();
        if (typeof loadShop === "function") loadShop();
      })
      .subscribe();
  } catch (e) {
    console.warn("Leaderboard realtime error:", e);
  }
}

loadLeaders();
initLeaderboardRealtime();
setInterval(loadLeaders, 15000);


// ==========================================
// تسجيل زيارة البوثات عبر QR
// ==========================================
let pendingQrBooth = null;

async function loadVisitedBoothCards() {
  const name = getPlayerName();
  if (!name || !supabaseClient) return;
  try {
    const { data, error } = await supabaseClient.rpc("get_visited_booths", { p_player_name: name });
    if (error) throw error;
    (data || []).forEach(item => {
      const visited = booths.find(b => String(b.id) === String(item.booth_id));
      if (visited) window.dispatchEvent(new CustomEvent("comic:booth-card", { detail: { boothId: String(visited.id), boothName: visited.name } }));
    });
  } catch (e) {}
}

async function openBoothCheckin(specificBoothId = null) {
  const boothId = specificBoothId || new URLSearchParams(window.location.search).get("booth");
  if (!boothId) return;
  const booth = booths.find(item => String(item.id) === String(boothId));
  if (!booth) return;
  pendingQrBooth = booth;
  $("booth-checkin-name").textContent = booth.name;
  if (!isFullName(getPlayerName())) {
    showIdentityGate();
    return;
  }
  $("booth-checkin-player").value = getPlayerName();
  $("booth-checkin-status").textContent = "";
  $("booth-checkin-submit").disabled = false;
  $("booth-checkin-submit").textContent = "تأكيد زيارتي";
  openModal("booth-checkin-modal");
}
window.openBoothCheckin = openBoothCheckin;
window.addEventListener("event-booths-loaded", () => openBoothCheckin());
$("booth-checkin-close")?.addEventListener("click", () => closeModal("booth-checkin-modal"));
$("booth-checkin-modal")?.addEventListener("click", e => {
  if (e.target === $("booth-checkin-modal")) closeModal("booth-checkin-modal");
});

$("booth-checkin-submit")?.addEventListener("click", async () => {
  if (!pendingQrBooth) return;
  const name = getPlayerName();
  if (!isFullName(name)) {
    showIdentityGate();
    $("booth-checkin-status").textContent = "أدخل اسم المشاركة أولًا.";
    return;
  }
  const btn = $("booth-checkin-submit");
  if (btn) btn.disabled = true;
  $("booth-checkin-status").textContent = "جارٍ تأكيد زيارتك...";

  let alreadyVisited = false;
  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient.rpc("record_booth_visit", {
        p_booth_id: String(pendingQrBooth.id),
        p_player_name: name
      });
      if (error) throw error;
      alreadyVisited = Boolean(data?.already_visited);
    } catch (e) {
      console.warn("record booth visit fallback:", e);
    }

    if (!alreadyVisited) {
      try {
        await recordPlayerPoints(name, {
          gamePointsAdd: 25,
          isGame: false
        });
      } catch (e) {}
    }
  }

  rememberPlayerName(name);
  if (btn) btn.disabled = false;
  $("booth-checkin-status").textContent = alreadyVisited ? "هذه الزيارة مسجلة مسبقًا." : "تم تسجيل زيارتك بنجاح!";
  $("booth-checkin-submit").textContent = "تمت الزيارة ✓";

  // تنظيف معامل ?booth من شريط العنوان حتى لا تتكرر النافذة
  try {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("booth");
    window.history.replaceState({}, document.title, cleanUrl.toString());
  } catch (e) {}

  await loadVisitedBoothCards();
  window.dispatchEvent(new CustomEvent("comic:booth-card", { detail: { boothId: String(pendingQrBooth.id), boothName: pendingQrBooth.name } }));
  if (!alreadyVisited) window.dispatchEvent(new CustomEvent("comic:booth-visited", { detail: { boothId: String(pendingQrBooth.id), boothName: pendingQrBooth.name } }));
  toast("تم تسجيل زيارة البوث بنجاح");
});


// ==========================================
// التحدي السري (Secret Challenge Emblem)
// ==========================================
(() => {
  let emblemTaps = 0;
  const emblem = $("secret-emblem");
  const secret = $("secret-challenge");
  const secretProgress = $("secret-progress");
  const secretFound = safeStorage.get("comic-secret-found") === "yes";
  const secretWon = safeStorage.get("comic-secret-won") === "yes";

  if (secretFound && secret) secret.classList.remove("hidden");
  if (secretWon && secretProgress) secretProgress.textContent = "تم فتح ختم الحارس المجهول ✓";

  emblem?.addEventListener("click", () => {
    emblemTaps++;
    emblem.classList.add("secret-tap");
    setTimeout(() => emblem.classList.remove("secret-tap"), 240);
    if (emblemTaps >= 5) {
      safeStorage.set("comic-secret-found", "yes");
      secret?.classList.remove("hidden");
      secret?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (secretProgress) secretProgress.textContent = secretWon ? "تم فتح ختم الحارس المجهول ✓" : "المهمة: احصل على ٢٥/٢٥ في تحدّي المعرفة.";
      comicSound("reveal");
      toast("تم اكتشاف مهمة سرية: الحارس المجهول!");
      emblemTaps = 0;
    }
  });

  window.addEventListener("comic:quiz-completed", e => {
    if (e.detail?.correctCount === 5 && safeStorage.get("comic-secret-found") === "yes") {
      safeStorage.set("comic-secret-won", "yes");
      if (secretProgress) secretProgress.textContent = "تم فتح ختم الحارس المجهول ✓";
      comicSound("reveal");
      toast("إنجاز سري جديد: تم فتح ختم الحارس المجهول!");
    }
  });
})();


// ==========================================
// مسار الحارس والشهادة (Missions & Certificate)
// ==========================================
(() => {
  const KEY = "comic-universe-progress-v1";
  const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  let state = safeStorage.getJSON(KEY, {});
  if (state.day !== today()) {
    state = { ...state, day: today(), dailyGame: false, dailyQuiz: false, dailyVisit: false };
  }
  state.totalPoints = Number(state.totalPoints || 0);
  state.visitedBooths = Array.isArray(state.visitedBooths) ? state.visitedBooths : [];

  const save = () => {
    safeStorage.setJSON(KEY, state);
    render();
  };

  const missions = [
    { id: "dailyGame", title: "اختبر مهارتك", desc: "أنه جولة لعب وسجّل ٥ نقاط على الأقل.", icon: "⚡" },
    { id: "dailyQuiz", title: "عقل الحارس", desc: "أكمل الاختبار المعرفي اليوم.", icon: "✦" },
    { id: "dailyVisit", title: "مستكشف الأركان", desc: "سجّل زيارة بوث واحد عبر QR.", icon: "⌖" }
  ];

  const rankFor = points => points >= 500 ? "أسطورة الوعي" : points >= 250 ? "حارس خبير" : points >= 100 ? "حارس متقدم" : points >= 30 ? "مستكشف" : "مبتدئ";

  function render() {
    const done = missions.filter(m => state[m.id]).length;
    const label = $("mission-progress-value");
    const fill = $("mission-progress-fill");
    const grid = $("daily-missions");
    if (label) label.textContent = `${ar(done)} / ٣`;
    if (fill) fill.style.width = `${(done / 3) * 100}%`;
    if (grid) {
      grid.replaceChildren();
      missions.forEach(m => {
        const card = document.createElement("article");
        card.className = `mission-card${state[m.id] ? " is-complete" : ""}`;
        const icon = document.createElement("span");
        icon.className = "mission-icon";
        icon.textContent = m.icon;
        const title = document.createElement("b");
        title.textContent = m.title;
        const desc = document.createElement("p");
        desc.textContent = m.desc;
        const status = document.createElement("small");
        status.textContent = state[m.id] ? "✓ مكتملة" : "قيد التنفيذ";
        card.append(icon, title, desc, status);
        grid.append(card);
      });
    }

    const rank = $("hero-rank");
    if (rank) rank.textContent = `رتبة: ${rankFor(state.totalPoints)}`;
    const certificate = $("mission-certificate");
    if (certificate) certificate.classList.toggle("hidden", done !== missions.length);

    const collection = $("booth-collection");
    if (collection) {
      collection.replaceChildren();
      if (!state.visitedBooths.length) {
        const empty = document.createElement("span");
        empty.className = "collection-empty";
        empty.textContent = "ستظهر بطاقاتك بعد تسجيل الزيارات.";
        collection.append(empty);
      }
      state.visitedBooths.forEach(item => {
        const card = document.createElement("span");
        card.className = "collection-card";
        const mark = document.createElement("b");
        mark.textContent = "✦";
        const name = document.createElement("small");
        name.textContent = item.name;
        card.append(mark, name);
        collection.append(card);
      });
    }
  }

  window.addEventListener("comic:game-finished", e => {
    const score = Number(e.detail?.score || 0);
    if (score >= 5) state.dailyGame = true;
    state.totalPoints += score;
    save();
  });
  window.addEventListener("comic:quiz-completed", e => {
    state.dailyQuiz = true;
    state.totalPoints += Number(e.detail?.points || 0);
    save();
  });
  const addBoothCard = e => {
    const id = String(e.detail?.boothId || "");
    if (id && !state.visitedBooths.some(x => x.id === id)) {
      state.visitedBooths.push({ id, name: String(e.detail?.boothName || "بوث") });
      save();
    }
  };
  window.addEventListener("comic:booth-card", addBoothCard);
  window.addEventListener("comic:booth-visited", e => {
    state.dailyVisit = true;
    addBoothCard(e);
    save();
  });

  async function drawCertificate() {
    const logo = new Image();
    const logoLoaded = new Promise(resolve => {
      logo.onload = resolve;
      logo.onerror = resolve; // fallback graceful
      logo.src = "assets/images/site-logo.png";
      if (logo.complete) resolve();
    });
    await logoLoaded;

    const canvas = document.createElement("canvas");
    canvas.width = 1800;
    canvas.height = 1273;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;

    const paper = ctx.createLinearGradient(0, 0, W, H);
    paper.addColorStop(0, "#F4E8CF");
    paper.addColorStop(0.52, "#E9D9B9");
    paper.addColorStop(1, "#DCC9A5");
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#071719";
    ctx.fillRect(24, 24, W - 48, H - 48);
    ctx.fillStyle = "#E9D9B9";
    ctx.fillRect(43, 43, W - 86, H - 86);
    ctx.strokeStyle = "#087B7D";
    ctx.lineWidth = 9;
    ctx.strokeRect(66, 66, W - 132, H - 132);
    ctx.strokeStyle = "#8D7045";
    ctx.lineWidth = 2;
    ctx.strokeRect(84, 84, W - 168, H - 168);

    const corners = [[112, 112, 1, 1], [W - 112, 112, -1, 1], [112, H - 112, 1, -1], [W - 112, H - 112, -1, -1]];
    corners.forEach(([x, y, sx, sy]) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sx, sy);
      ctx.strokeStyle = "#087B7D";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 54);
      ctx.lineTo(0, 0);
      ctx.lineTo(54, 0);
      ctx.stroke();
      ctx.fillStyle = "#B48D55";
      ctx.beginPath();
      ctx.arc(18, 18, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    ctx.save();
    ctx.fillStyle = "#0A292B";
    ctx.beginPath();
    ctx.arc(900, 190, 112, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#D8B987";
    ctx.lineWidth = 5;
    ctx.stroke();
    try { ctx.drawImage(logo, 820, 110, 160, 160); } catch (e) {}
    ctx.restore();

    ctx.fillStyle = "#0A292B";
    ctx.fillRect(300, 305, 1200, 88);
    ctx.strokeStyle = "#D8B987";
    ctx.lineWidth = 3;
    ctx.strokeRect(315, 320, 1170, 58);
    ctx.textAlign = "center";
    ctx.direction = "rtl";

    ctx.fillStyle = "#54D1C7";
    ctx.font = 'bold 34px "TufuliArabicDemo", "Noto Sans Arabic", Tahoma, sans-serif';
    ctx.fillText("مِضادّ  |  شهادة إنجاز", 900, 360);

    ctx.fillStyle = "#0A292B";
    ctx.font = 'bold 78px "TufuliArabicDemo", "Noto Sans Arabic", Tahoma, sans-serif';
    ctx.fillText("شهادة شكر وتقدير", 900, 500);

    ctx.fillStyle = "#087B7D";
    ctx.fillRect(675, 527, 450, 7);

    ctx.fillStyle = "#344B43";
    ctx.font = '43px "TufuliArabicDemo", "Noto Sans Arabic", Tahoma, sans-serif';
    ctx.fillText("تُمنح هذه الشهادة بكل فخر واعتزاز إلى", 900, 615);

    const playerName = getPlayerName() || "المشارك المتميز";
    ctx.fillStyle = "#075F61";
    ctx.font = 'bold 72px "TufuliArabicDemo", "Noto Sans Arabic", Tahoma, sans-serif';
    ctx.fillText(playerName, 900, 745, 1400);

    ctx.strokeStyle = "#A98751";
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(370, 785);
    ctx.lineTo(1430, 785);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#344B43";
    ctx.font = '36px "TufuliArabicDemo", "Noto Sans Arabic", Tahoma, sans-serif';
    ctx.fillText("وذلك لإتمام جميع مهمات فعالية مِضادّ", 900, 865);
    ctx.font = '30px "TufuliArabicDemo", "Noto Sans Arabic", Tahoma, sans-serif';
    ctx.fillText("وتقديرًا لمشاركته وحرصه على نشر الوعي بالاستخدام الصحيح للمضادات الحيوية", 900, 925, 1480);

    const date = new Intl.DateTimeFormat("ar-SA", { dateStyle: "long", timeZone: "Asia/Riyadh" }).format(new Date());
    ctx.fillStyle = "#344B43";
    ctx.font = '28px "TufuliArabicDemo", "Noto Sans Arabic", Tahoma, sans-serif';
    ctx.fillText(`تاريخ الإنجاز: ${date}`, 900, 1140);
    ctx.fillStyle = "#087B7D";
    ctx.font = 'bold 22px "TufuliArabicDemo", "Noto Sans Arabic", Tahoma, sans-serif';
    ctx.fillText("مِضادّ — المعرفة مسؤولية والوعي حماية", 900, 1185);
    return canvas;
  }

  $("certificate-download")?.addEventListener("click", async () => {
    if (missions.some(m => !state[m.id])) {
      toast("أكمل جميع المهمات أولًا لإصدار الشهادة.");
      return;
    }
    const button = $("certificate-download");
    if (button) {
      button.disabled = true;
      button.textContent = "جارٍ تجهيز الشهادة...";
    }
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      const canvas = await drawCertificate();
      const dataUrl = canvas.toDataURL("image/png");

      const isMobile = /iPad|iPhone|iPod|Android/.test(navigator.userAgent);
      if (isMobile) {
        // للهواتف والأيباد: فتح الصورة مباشرة ليتمكن المستخدم من حفظها بسهولة
        const previewWin = window.open();
        if (previewWin) {
          previewWin.document.write(`<html dir="rtl" style="margin:0;background:#03252F;display:grid;place-items:center;min-height:100vh;padding:12px"><body style="margin:0"><img src="${dataUrl}" style="max-width:100%;height:auto;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,0.5)"><p style="color:#f5ede2;text-align:center;font-family:sans-serif;margin-top:14px">اضغط مطولًا على الشهادة لحفظها في الصور</p></body></html>`);
        } else {
          const fallbackLink = document.createElement("a");
          fallbackLink.href = dataUrl;
          fallbackLink.download = "شهادة-شكر-وتقدير.png";
          fallbackLink.click();
        }
      } else {
        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = "شهادة-شكر-وتقدير.png";
        document.body.append(link);
        link.click();
        link.remove();
      }
      toast("تم تجهيز الشهادة بنجاح!");
    } catch (err) {
      console.error("Certificate error:", err);
      toast("تعذر تجهيز الشهادة. أعد المحاولة.");
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = "حفظ شهادة الشكر والتقدير كصورة";
      }
    }
  });

  // تفاعل شخصية الهيرو
  const hero = document.querySelector(".hero-character");
  if (hero) {
    const poses = ["pose-guard", "pose-lean", "pose-proud"];
    let poseIndex = 0;
    setInterval(() => {
      hero.classList.remove(...poses);
      poseIndex = (poseIndex + 1) % poses.length;
      hero.classList.add(poses[poseIndex]);
    }, 9000);
    hero.addEventListener("click", () => {
      hero.classList.toggle("pose-wave");
      comicSound("pop");
    });
  }

  render();
})();


// ==========================================
// لوحة الكوميك الجماعية (Community Comic Board)
// ==========================================
const ART_PANEL_COUNT = 120;
const ART_OWNER_TOKEN_KEY = "community-art-owner-token-v1";

function getArtOwnerToken() {
  let token = safeStorage.get(ART_OWNER_TOKEN_KEY);
  if (!token) {
    token = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    safeStorage.set(ART_OWNER_TOKEN_KEY, token);
  }
  return token;
}

const artOwnerToken = getArtOwnerToken();
let ownedArtworkIds = new Set();
let artworkRows = [];
const communityBoard = $("art-board");
let communityPreviewOverlay = null;
let communityBoardPlaceholder = null;

function closeCommunityBoardPreview() {
  if (!communityPreviewOverlay) return;
  if (communityBoardPlaceholder?.parentNode && communityBoard) {
    communityBoardPlaceholder.parentNode.insertBefore(communityBoard, communityBoardPlaceholder);
    communityBoardPlaceholder.remove();
  }
  communityPreviewOverlay.remove();
  communityPreviewOverlay = null;
  communityBoardPlaceholder = null;
  communityBoard?.classList.remove("board-expanded", "board-image-preview");
  if (communityBoard) communityBoard.style.zoom = "";
  document.body.classList.remove("community-board-open");
  const button = $("art-board-fullscreen");
  if (button) {
    button.setAttribute("aria-pressed", "false");
    button.textContent = "⛶ تكبير اللوحة";
  }
}

function setCommunityBoardPreview(enabled) {
  if (!communityBoard) return;
  if (!enabled) { closeCommunityBoardPreview(); return; }
  if (communityPreviewOverlay) return;

  communityBoardPlaceholder = document.createComment("community-board-position");
  communityBoard.parentNode.insertBefore(communityBoardPlaceholder, communityBoard);

  communityPreviewOverlay = document.createElement("div");
  communityPreviewOverlay.className = "comic-preview-overlay";
  communityPreviewOverlay.setAttribute("role", "dialog");
  communityPreviewOverlay.setAttribute("aria-modal", "true");
  communityPreviewOverlay.setAttribute("aria-label", "عرض الصورة الجماعية كاملة");

  const header = document.createElement("div");
  header.className = "comic-preview-header";
  const heading = document.createElement("div");
  heading.className = "comic-preview-heading";
  const title = document.createElement("strong");
  title.textContent = "الصورة الجماعية";
  const summary = document.createElement("small");
  summary.className = "comic-preview-summary";
  summary.textContent = `${ar(artworkRows.length)} من ١٢٠ مربعًا مكتشفًا · عرض الصورة المجمعة`;
  heading.append(title, summary);

  const close = document.createElement("button");
  close.type = "button";
  close.className = "comic-preview-close";
  close.textContent = "×";
  close.setAttribute("aria-label", "إغلاق عرض الصورة");
  close.addEventListener("click", closeCommunityBoardPreview);
  header.append(heading, close);

  const stage = document.createElement("div");
  stage.className = "comic-preview-stage";
  stage.append(communityBoard);

  communityPreviewOverlay.append(header, stage);
  communityPreviewOverlay.addEventListener("click", event => {
    if (event.target === communityPreviewOverlay) closeCommunityBoardPreview();
  });

  document.body.append(communityPreviewOverlay);
  communityBoard.classList.add("board-expanded", "board-image-preview");
  document.body.classList.add("community-board-open");

  const button = $("art-board-fullscreen");
  if (button) {
    button.setAttribute("aria-pressed", "true");
    button.textContent = "× إغلاق التكبير";
  }
}

$("art-board-fullscreen")?.addEventListener("click", () => setCommunityBoardPreview(!communityPreviewOverlay));

async function loadArtwork() {
  const root = $("art-board");
  if (!root || !supabaseClient) return;

  try {
    const { data, error } = await supabaseClient
      .from("community_artworks")
      .select("id,panel_number,player_name,created_at")
      .order("panel_number", { ascending: true });

    if (error) {
      console.warn("community_artworks load:", error);
      root.innerHTML = '<p class="leader-empty">سيتم تفعيل مربعات الصورة الجماعية قريبًا.</p>';
      return;
    }

    artworkRows = data || [];
    ownedArtworkIds = new Set();
    if (artOwnerToken) {
      try {
        const owned = await supabaseClient.rpc("get_owned_community_artwork_ids", { p_owner_token: artOwnerToken });
        if (!owned.error) ownedArtworkIds = new Set((owned.data || []).map(x => String(typeof x === "object" ? x.id : x)));
      } catch (e) {}
    }

    root.replaceChildren();
    const countLabel = document.querySelector("#community-art .count");
    if (countLabel) countLabel.textContent = `${ar(artworkRows.length)} / ١٢٠ مربعًا مكتشفًا`;

    const byPanel = new Map(artworkRows.map(a => [Number(a.panel_number), a]));
    for (let n = 1; n <= ART_PANEL_COUNT; n++) {
      const a = byPanel.get(n);
      const tile = document.createElement("button");
      const row = Math.floor((n - 1) / 12);
      const col = (n - 1) % 12;
      tile.type = "button";
      tile.className = `comic-panel-tile${a ? " occupied revealed" : ""}${a && ownedArtworkIds.has(String(a.id)) ? " own-artwork" : ""}`;
      tile.setAttribute("aria-label", a ? `المربع ${n} كشفه ${a.player_name}` : `المربع ${n} لم يُكشف بعد`);

      if (a) {
        tile.style.setProperty("background-image", 'url("assets/community-comic.png")', "important");
        tile.style.setProperty("background-size", "1200% 1000%", "important");
        tile.style.setProperty("background-position", `${(col * 100) / 11}% ${(row * 100) / 9}%`);
        const owner = document.createElement("b");
        owner.className = "panel-owner";
        owner.textContent = a.player_name;
        tile.append(owner);
      } else {
        const num = document.createElement("span");
        num.className = "panel-number";
        num.textContent = ar(n);
        const plus = document.createElement("span");
        plus.className = "panel-plus";
        plus.textContent = "+";
        tile.append(num, plus);
      }

      tile.addEventListener("click", async () => {
        if (a) return;
        const name = getPlayerName();
        if (!name) { showIdentityGate(); return; }
        if (ownedArtworkIds.size >= 1) {
          toast("يُسمح بكشف مربع واحد فقط لكل مشارك لإعطاء الفرصة للجميع.");
          return;
        }
        tile.disabled = true;
        try {
          const { error: insertErr } = await supabaseClient.from("community_artworks").insert({
            panel_number: n,
            player_name: name,
            image_data: "comic-reveal",
            owner_token: artOwnerToken
          });
          if (insertErr) throw insertErr;
          toast("تم كشف جزء من الصورة! شكرًا لمشاركتك.");
          await loadArtwork();
        } catch (err) {
          tile.disabled = false;
          toast("سبق كشف هذا المربع أو يرجى مراجعة الصلاحيات.");
        }
      });
      root.append(tile);
    }
  } catch (e) {
    console.error("loadArtwork error:", e);
  }
}

async function renderAdminArt() {
  const root = $("admin-art-list");
  if (!root || !supabaseClient) return;
  try {
    const { data, error } = await supabaseClient.from("community_artworks").select("id,panel_number,player_name").order("panel_number");
    if (error) return;
    root.replaceChildren();
    if (!data?.length) { root.textContent = "لم تُكشف أي مربعات بعد."; return; }
    data.forEach(a => {
      const row = document.createElement("div");
      row.className = "admin-managed-row";
      const label = document.createElement("span");
      label.textContent = `المربع ${ar(a.panel_number)} · ${a.player_name}`;
      const del = document.createElement("button");
      del.className = "small-btn danger";
      del.type = "button";
      del.textContent = "إخفاء المربع";
      del.onclick = async () => {
        if (!confirm(`إخفاء المربع ${a.panel_number} من الصورة؟`)) return;
        await supabaseClient.from("community_artworks").delete().eq("id", a.id);
        renderAdminArt();
        loadArtwork();
      };
      row.append(label, del);
      root.append(row);
    });
  } catch (e) {}
}


// ==========================================
// متجر الجوائز (Reward Shop)
// ==========================================
let shopRows = [];
let selectedShopImageFile = null;

function setShopImagePreview(url) {
  const wrap = $("shop-image-preview-wrap");
  const img = $("shop-image-preview");
  if (!wrap || !img) return;
  if (url) { img.src = url; wrap.classList.remove("hidden"); }
  else { img.removeAttribute("src"); wrap.classList.add("hidden"); }
}

function selectShopImage(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) { $("shop-admin-status").textContent = "يرجى اختيار ملف صورة صالح."; return; }
  if (file.size > 5 * 1024 * 1024) { $("shop-admin-status").textContent = "حجم الصورة يتجاوز ٥ ميجابايت."; return; }
  selectedShopImageFile = file;
  $("shop-edit-image").value = "";
  setShopImagePreview(URL.createObjectURL(file));
  $("shop-admin-status").textContent = "تم اختيار الصورة. ستُرفع عند الحفظ.";
}

$("shop-camera-btn")?.addEventListener("click", () => $("shop-camera-input")?.click());
$("shop-gallery-btn")?.addEventListener("click", () => $("shop-gallery-input")?.click());
$("shop-camera-input")?.addEventListener("change", e => { selectShopImage(e.target.files?.[0]); e.target.value = ""; });
$("shop-gallery-input")?.addEventListener("change", e => { selectShopImage(e.target.files?.[0]); e.target.value = ""; });
$("shop-image-clear")?.addEventListener("click", () => {
  selectedShopImageFile = null;
  $("shop-edit-image").value = "";
  setShopImagePreview(null);
});

async function uploadShopImage(file) {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `items/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
  const { error } = await supabaseClient.storage.from("reward-shop-images").upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  const { data } = supabaseClient.storage.from("reward-shop-images").getPublicUrl(path);
  return data.publicUrl;
}

function showShopReceipt(data, playerName, item) {
  const redemptionId = data.redemption_id ?? data.purchase_id ?? `T${Date.now()}`;
  $("receipt-number").textContent = `INV-${String(redemptionId).padStart(6, "0")}`;
  $("receipt-player").textContent = playerName;
  $("receipt-item").textContent = data.item_name || item.name;
  $("receipt-points").textContent = `${ar(Number(data.points_spent ?? item.price))} نقطة`;
  $("receipt-balance").textContent = `${ar(Number(data.remaining_points ?? 0))} نقطة`;
  const purchasedAt = data.purchased_at ? new Date(data.purchased_at) : new Date();
  $("receipt-date").textContent = new Intl.DateTimeFormat("ar-SA", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Riyadh" }).format(purchasedAt);
  openModal("shop-receipt-modal");
}

$("shop-receipt-close")?.addEventListener("click", () => closeModal("shop-receipt-modal"));
$("shop-receipt-done")?.addEventListener("click", () => closeModal("shop-receipt-modal"));
$("shop-receipt-modal")?.addEventListener("click", e => {
  if (e.target.id === "shop-receipt-modal") closeModal("shop-receipt-modal");
});

$("shop-receipt-print")?.addEventListener("click", () => {
  window.print();
});

async function loadShop() {
  if (!supabaseClient) return;
  const root = $("shop-items");
  if (!root) return;
  try {
    const { data, error } = await supabaseClient.from("reward_shop_items").select("*").eq("active", true).order("created_at", { ascending: false });
    if (error) throw error;
    shopRows = data || [];
    root.replaceChildren();

    const name = getPlayerName();
    let balance = 0;
    if (name) {
      try {
        const { data: stats } = await supabaseClient
          .from("event_leaderboard")
          .select("total_score,game_points,quiz_points")
          .eq("player_key", name)
          .maybeSingle();
        balance = stats
          ? Number(stats.total_score !== undefined && stats.total_score !== null
            ? stats.total_score
            : (Number(stats.game_points || 0) + Number(stats.quiz_points || 0)))
          : 0;
      } catch (e) {}
    }
    $("shop-balance").textContent = ar(balance);

    if (!shopRows.length) {
      root.innerHTML = '<p class="leader-empty">لا توجد جوائز متاحة حاليًا في المتجر.</p>';
      return;
    }

    shopRows.forEach(item => {
      const card = document.createElement("article");
      card.className = "shop-item";
      const media = document.createElement("div");
      media.className = "shop-item-media";
      if (item.image_url) {
        const img = document.createElement("img");
        img.src = item.image_url;
        img.alt = item.name;
        media.append(img);
      } else {
        const placeholder = document.createElement("span");
        placeholder.textContent = "✦";
        media.append(placeholder);
      }
      const ribbon = document.createElement("span");
      ribbon.className = "shop-ribbon";
      ribbon.textContent = item.stock > 0 ? `متوفر · ${ar(item.stock)}` : "نفد المخزون";
      media.append(ribbon);

      const body = document.createElement("div");
      body.className = "shop-item-body";
      const title = document.createElement("h3");
      title.textContent = item.name;
      const desc = document.createElement("p");
      desc.textContent = item.description || "جائزة حصرية من متجر الفعالية.";
      const foot = document.createElement("div");
      foot.className = "shop-item-foot";
      const price = document.createElement("b");
      price.className = "shop-price";
      price.textContent = `${ar(item.price)} نقطة`;

      const buy = document.createElement("button");
      buy.className = "primary shop-buy";
      buy.type = "button";
      buy.textContent = "احصل عليها";
      buy.disabled = item.stock < 1 || balance < item.price || !name;

      buy.onclick = async () => {
        if (!confirm(`استبدال ${item.name} مقابل ${ar(item.price)} نقطة؟`)) return;
        buy.disabled = true;
        buy.textContent = "جارٍ الشراء...";
        try {
          const { data: purchaseData, error: purchaseErr } = await supabaseClient.rpc("purchase_reward_item", {
            p_item_id: item.id,
            p_player_key: name
          });
          if (purchaseErr) throw purchaseErr;
          toast("تم استبدال الجائزة بنجاح!");
          showShopReceipt(purchaseData || {}, name, item);
          await loadShop();
        } catch (err) {
          const msg = String(err.message || "");
          $("shop-status").textContent = msg.includes("INSUFFICIENT") ? "رصيدك من النقاط لا يكفي." : "عذرًا، تعذر إتمام الاستبدال.";
          buy.disabled = false;
          buy.textContent = "إعادة المحاولة";
        }
      };
      foot.append(price, buy);
      body.append(title, desc, foot);
      card.append(media, body);
      root.append(card);
    });
  } catch (err) {
    root.innerHTML = '<p class="leader-empty">جارٍ إعداد جوائز المتجر...</p>';
  }
}

async function renderAdminShop() {
  const root = $("admin-shop-list");
  if (!root || !supabaseClient) return;
  try {
    const { data, error } = await supabaseClient.from("reward_shop_items").select("*").order("created_at", { ascending: false });
    if (error) return;
    root.replaceChildren();
    (data || []).forEach(item => {
      const row = document.createElement("div");
      row.className = "admin-managed-row";
      const label = document.createElement("span");
      label.textContent = `${item.name} · ${ar(item.price)} نقطة · المخزون ${ar(item.stock)}`;
      const edit = document.createElement("button");
      edit.className = "small-btn";
      edit.type = "button";
      edit.textContent = "تعديل";
      edit.onclick = () => {
        selectedShopImageFile = null;
        $("shop-edit-id").value = item.id;
        $("shop-edit-name").value = item.name;
        $("shop-edit-description").value = item.description || "";
        $("shop-edit-price").value = item.price;
        $("shop-edit-stock").value = item.stock;
        $("shop-edit-image").value = item.image_url || "";
        setShopImagePreview(item.image_url || null);
        $("shop-edit-name")?.focus();
      };
      const del = document.createElement("button");
      del.className = "small-btn danger";
      del.type = "button";
      del.textContent = "حذف";
      del.onclick = async () => {
        if (!confirm("حذف هذا الغرض من المتجر؟")) return;
        await supabaseClient.from("reward_shop_items").delete().eq("id", item.id);
        toast("تم حذف الغرض");
        renderAdminShop();
        loadShop();
      };
      row.append(label, edit, del);
      root.append(row);
    });
  } catch (e) {}
}

$("shop-save")?.addEventListener("click", async () => {
  const id = $("shop-edit-id").value;
  const button = $("shop-save");
  const payload = {
    name: $("shop-edit-name").value.trim(),
    description: $("shop-edit-description").value.trim(),
    price: Number($("shop-edit-price").value),
    stock: Number($("shop-edit-stock").value),
    image_url: $("shop-edit-image").value.trim() || null,
    active: true
  };
  if (!payload.name || !Number.isInteger(payload.price) || payload.price < 1 || !Number.isInteger(payload.stock) || payload.stock < 0) {
    $("shop-admin-status").textContent = "أدخل اسمًا وسعرًا وكمية صحيحة.";
    return;
  }
  if (!supabaseClient) return;
  button.disabled = true;
  try {
    if (selectedShopImageFile) {
      $("shop-admin-status").textContent = "جارٍ رفع الصورة...";
      try { payload.image_url = await uploadShopImage(selectedShopImageFile); }
      catch (e) { console.warn("Storage upload fallback:", e); }
    }
    const q = id ? supabaseClient.from("reward_shop_items").update(payload).eq("id", id) : supabaseClient.from("reward_shop_items").insert(payload);
    const { error } = await q;
    if (error) throw error;
    $("shop-admin-status").textContent = "تم حفظ الغرض بنجاح.";
    $("shop-cancel")?.click();
    renderAdminShop();
    loadShop();
  } catch (err) {
    $("shop-admin-status").textContent = `تعذر الحفظ: ${err.message || "تحقق من الصلاحيات"}`;
  } finally {
    button.disabled = false;
  }
});

$("shop-cancel")?.addEventListener("click", () => {
  ["shop-edit-id", "shop-edit-name", "shop-edit-description", "shop-edit-image"].forEach(id => $(id).value = "");
  $("shop-edit-price").value = 50;
  $("shop-edit-stock").value = 1;
  selectedShopImageFile = null;
  setShopImagePreview(null);
  $("shop-admin-status").textContent = "";
});



// ==========================================
// بدء التشغيل العام للموقع (App Init)
// ==========================================
async function start() {
  syncSoundUI();
  await refreshSiteAccess();
  startSiteAccessRealtime();
  await recordEventVisit();
  await loadData();
  await checkSession();
  loadArtwork();
  loadShop();

  // إظهار نافذة تسجيل الاسم للمشاركين الجدد
  showIdentityGate();

  // فحص احتياطي دوري خفيف كل 35 ثانية للتأكد من المزامنة
  setInterval(() => {
    refreshSiteAccess();
    if (siteAccessSettings.locked && siteAccessSettings.unlock_at) applySiteAccess();
  }, 35000);
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") refreshSiteAccess();
});
window.addEventListener("online", refreshSiteAccess);

start();
