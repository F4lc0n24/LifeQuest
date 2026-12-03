/* LifeQuest — stockage local, export/import, code de sync */
(function () {
  const KEY = "lifequest.v1";

  const DEFAULT_STATE = {
    xp: 0,
    activities: [],
    habits: [],
    log: {},
    settings: { endpoint: "", customEndpoint: "", model: "", apiKey: "" }
  };

  let state = load();

  function uid() {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return { ...structuredClone(DEFAULT_STATE), ...parsed,
        settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) } };
    } catch {
      return structuredClone(DEFAULT_STATE);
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
    if (!state.log[key]) state.log[key] = { habits: {}, minutes: {}, xp: 0 };
    return state.log[key];
  }

  function addXp(amount) {
    state.xp = Math.max(0, state.xp + amount);
    dayLog().xp += amount;
    save();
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

  function exportJson() {
    return JSON.stringify({ app: "lifequest", version: 1, exportedAt: new Date().toISOString(), state }, null, 2);
  }

  function importJson(text) {
    const data = JSON.parse(text);
    const next = data && data.state ? data.state : data;
    if (!next || typeof next !== "object" || !Array.isArray(next.activities)) {
      throw new Error("Format invalide");
    }
    state = { ...structuredClone(DEFAULT_STATE), ...next,
      settings: { ...DEFAULT_STATE.settings, ...(next.settings || {}) } };
    save();
  }

  function syncCode() {
    const json = JSON.stringify(state);
    return btoa(unescape(encodeURIComponent(json)));
  }

  function fromSyncCode(code) {
    const json = decodeURIComponent(escape(atob(code.trim())));
    return importJson(json);
  }

  function reset() {
    state = structuredClone(DEFAULT_STATE);
    localStorage.removeItem(KEY);
    save();
  }

  window.LQStore = {
    get state() { return state; },
    uid, save, dayLog, todayKey, addXp, levelInfo, streak,
    exportJson, importJson, syncCode, fromSyncCode, reset
  };
})();
