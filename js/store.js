/* LifeQuest v3.1 — Life OS gamifié : stockage complet + migration v1→v3.1 */
(function () {
  const KEY = "lifequest.v1";
  const VERSION = 3;

  function defaultState() {
    return {
      version: VERSION,
      xp: 0,
      profile: { name: "", focusAreas: [], timePerDay: 60, pace: "équilibré", onboarded: false, journal: [] },
      activities: [],
      habits: [],
      goals: [],
      journal: [],
      notes: [],
      dreams: [],
      coachChat: [],
      finance: { budget: 0, transactions: [] },
      badges: {},
      log: {},
      settings: { endpoint: "", customEndpoint: "", model: "", apiKey: "", keys: [], sound: true }
    };
  }

  let state = load();

  function uid() {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  function migrate(raw) {
    const def = defaultState();
    const s = { ...def, ...raw };
    s.profile = { ...def.profile, ...(raw.profile || {}) };
    s.settings = { ...def.settings, ...(raw.settings || {}) };
    if (typeof s.settings.sound !== "boolean") s.settings.sound = true;
    if (!Array.isArray(s.settings.keys)) s.settings.keys = [];
    if (!s.settings.keys.length && s.settings.apiKey && s.settings.endpoint) {
      s.settings.keys.push({
        id: Math.random().toString(36).slice(2, 10),
        endpoint: s.settings.endpoint === "custom" ? s.settings.customEndpoint : s.settings.endpoint,
        model: s.settings.model,
        apiKey: s.settings.apiKey
      });
    }
    s.goals = Array.isArray(raw.goals) ? raw.goals : [];
    s.journal = Array.isArray(raw.journal) ? raw.journal : [];
    s.notes = Array.isArray(raw.notes) ? raw.notes : [];
    s.dreams = Array.isArray(raw.dreams) ? raw.dreams : [];
    if (!Array.isArray(s.coachChat)) s.coachChat = [];
    s.badges = raw.badges && typeof raw.badges === "object" ? raw.badges : {};
    s.finance = { budget: Number((raw.finance || {}).budget) || 0, transactions: [] };
    if (Array.isArray((raw.finance || {}).transactions)) s.finance.transactions = raw.finance.transactions;
    s.activities = (s.activities || []).map((a) => ({
      ...a,
      days: Array.isArray(a.days) && a.days.length ? a.days : [0, 1, 2, 3, 4, 5, 6],
      lastAdjust: a.lastAdjust || null
    }));
    s.habits = (s.habits || []).map((h) => {
      let days;
      if (Array.isArray(h.days) && h.days.length) days = h.days;
      else if (h.schedule === "week") days = [1, 2, 3, 4, 5];
      else if (h.schedule === "weekend") days = [0, 6];
      else days = [0, 1, 2, 3, 4, 5, 6];
      return { ...h, days, xp: Number(h.xp) || 10 };
    });
    s.log = s.log || {};
    return s;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      return migrate(JSON.parse(raw));
    } catch {
      return defaultState();
    }
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  function todayKey(d = new Date()) {
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  function dayLog(key = todayKey()) {
    if (!state.log[key]) state.log[key] = { habits: {}, minutes: {}, xp: 0, mood: null, energy: null, perfect: false, water: 0, sleep: null, weight: null };
    const e = state.log[key];
    e.habits = e.habits || {}; e.minutes = e.minutes || {}; e.xp = e.xp || 0;
    if (e.water == null) e.water = 0;
    return e;
  }

  function addXp(amount) {
    const before = levelInfo().level;
    state.xp = Math.max(0, state.xp + amount);
    dayLog().xp += amount;
    save();
    const after = levelInfo().level;
    return after > before ? after : null;
  }

  function levelInfo(xp = state.xp) {
    let level = 1, need = 100, cursor = 0;
    while (xp >= cursor + need) {
      cursor += need;
      level += 1;
      need = Math.round(need * 1.25);
    }
    return { level, into: xp - cursor, need, pct: Math.min(100, Math.round(((xp - cursor) / need) * 100)) };
  }

  function streak() {
    let count = 0;
    const d = new Date();
    for (;;) {
      const entry = state.log[todayKey(d)];
      const active = entry && ((entry.habits && Object.values(entry.habits).some(Boolean)) ||
        (entry.minutes && Object.values(entry.minutes).some((m) => m > 0)));
      if (active) { count += 1; d.setDate(d.getDate() - 1); }
      else if (count === 0 && todayKey(d) === todayKey()) { d.setDate(d.getDate() - 1); }
      else break;
    }
    return count;
  }

  function journalStreak() {
    const days = new Set(state.journal.filter((j) => j.type !== "review").map((j) => (j.date || "").slice(0, 10)));
    let count = 0;
    const d = new Date();
    if (!days.has(todayKey())) d.setDate(d.getDate() - 1);
    while (days.has(todayKey(d))) { count += 1; d.setDate(d.getDate() - 1); }
    return count;
  }

  function scheduledToday(list, d = new Date()) {
    const day = d.getDay();
    return (list || []).filter((x) => (x.days || [0, 1, 2, 3, 4, 5, 6]).includes(day));
  }

  function plannedMinutesForDay(d) {
    return scheduledToday(state.activities, d).reduce((a, x) => a + (Number(x.dailyMinutes) || 0), 0);
  }

  function doneMinutesForDay(d) {
    const e = state.log[todayKey(d)];
    if (!e) return 0;
    return scheduledToday(state.activities, d)
      .reduce((a, x) => a + Math.min(e.minutes[x.id] || 0, Number(x.dailyMinutes) || 0), 0);
  }

  function addGoalProgress(goalId, amount) {
    const g = state.goals.find((x) => x.id === goalId);
    if (!g) return;
    g.currentValue = Math.max(0, (Number(g.currentValue) || 0) + amount);
    g.history = g.history || [];
    g.history.push({ date: new Date().toISOString(), delta: amount, value: g.currentValue });
    save();
  }

  function goalWeekProgress(g) {
    const hist = (g.history || []).filter((h) => (new Date() - new Date(h.date)) / 86400000 <= 7);
    return hist.reduce((a, h) => a + h.delta, 0);
  }

  function goalPct(g) {
    const target = Number(g.targetValue) || 1;
    return Math.min(100, Math.round(((Number(g.currentValue) || 0) / target) * 100));
  }

  function financeMonth() {
    const prefix = todayKey().slice(0, 7);
    return state.finance.transactions.filter((t) => (t.date || "").startsWith(prefix));
  }

  function badgeDefs() {
    return [
      { id: "first", icon: "🌱", name: "Premier pas", desc: "Réussis ta première quête" },
      { id: "streak3", icon: "🔥", name: "Habitué", desc: "Série de 3 jours" },
      { id: "streak7", icon: "⚡", name: "Semaine de fer", desc: "Série de 7 jours" },
      { id: "streak30", icon: "👑", name: "Machine", desc: "Série de 30 jours" },
      { id: "lvl5", icon: "🛡️", name: "Adepte", desc: "Atteins le niveau 5" },
      { id: "lvl10", icon: "🗡️", name: "Vétéran", desc: "Atteins le niveau 10" },
      { id: "quests100", icon: "💯", name: "Centurion", desc: "100 quêtes réussies" },
      { id: "min1000", icon: "⏱️", name: "Marathonien", desc: "1000 minutes enregistrées" },
      { id: "pen7", icon: "🖋️", name: "Plume fidèle", desc: "7 jours de journal d'affilée" },
      { id: "fin10", icon: "🧮", name: "Comptable", desc: "10 transactions notées" },
      { id: "goal100", icon: "🌟", name: "Étoile filante", desc: "Termine un objectif à 100 %" },
      { id: "perfect", icon: "🌌", name: "Journée parfaite", desc: "Accomplis tout un jour" }
    ];
  }

  function checkBadges() {
    const quests = Object.values(state.log).reduce((acc, e) => acc + Object.values(e.habits || {}).filter(Boolean).length, 0);
    const mins = Object.values(state.log).reduce((acc, e) => acc + Object.values(e.minutes || {}).reduce((a, b) => a + b, 0), 0);
    const goal100 = state.goals.some((g) => goalPct(g) >= 100);
    const stats = {
      first: quests >= 1, streak3: streak() >= 3, streak7: streak() >= 7, streak30: streak() >= 30,
      lvl5: levelInfo().level >= 5, lvl10: levelInfo().level >= 10,
      quests100: quests >= 100, min1000: mins >= 1000,
      pen7: journalStreak() >= 7, fin10: state.finance.transactions.length >= 10,
      goal100, perfect: Object.values(state.log).some((e) => e.perfect)
    };
    const unlocked = [];
    badgeDefs().forEach((b) => {
      if (stats[b.id] && !state.badges[b.id]) {
        state.badges[b.id] = new Date().toISOString();
        unlocked.push(b);
      }
    });
    if (unlocked.length) save();
    return unlocked;
  }

  function exportJson() {
    return JSON.stringify({ app: "lifequest", version: VERSION, exportedAt: new Date().toISOString(), state }, null, 2);
  }

  function importJson(text) {
    const data = JSON.parse(text);
    const next = data && data.state ? data.state : data;
    if (!next || typeof next !== "object" || !Array.isArray(next.activities)) throw new Error("Format invalide");
    state = migrate(next);
    save();
  }

  function syncCode() {
    return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
  }

  function fromSyncCode(code) {
    return importJson(decodeURIComponent(escape(atob(code.trim()))));
  }

  function reset() {
    state = defaultState();
    save();
  }

  window.LQStore = {
    get state() { return state; },
    VERSION, uid, save, dayLog, todayKey, addXp, levelInfo, streak, journalStreak,
    scheduledToday, plannedMinutesForDay, doneMinutesForDay,
    addGoalProgress, goalWeekProgress, goalPct,
    financeMonth, badgeDefs, checkBadges,
    exportJson, importJson, syncCode, fromSyncCode, reset
  };
})();
