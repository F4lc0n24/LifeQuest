/* LifeQuest — application principale */
(function () {
  const { state, save, dayLog, todayKey, addXp, levelInfo, streak } = window.LQStore;
  const $ = (sel) => document.querySelector(sel);
  const HABIT_ICONS = ["🧘", "🏃", "📚", "💧", "🛏️", "🥗", "🧹", "💪", "🎸", "✍️", "🧠", "☀️", "🚭", "📵", "🙏"];
  let timer = { activityId: null, start: null, interval: null, elapsed: 0 };
  let deferredInstall = null;

  /* ---------- Navigation ---------- */
  function goto(tab) {
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.id === `tab-${tab}`));
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    window.scrollTo({ top: 0 });
    render(tab);
  }
  document.querySelectorAll(".tab-btn").forEach((b) => b.addEventListener("click", () => goto(b.dataset.tab)));
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-action='goto']");
    if (t) goto(t.dataset.tab);
  });

  /* ---------- Toast ---------- */
  let toastTimer = null;
  function toast(msg, cls = "") {
    const el = $("#toast");
    el.textContent = msg;
    el.className = `toast ${cls}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2200);
  }

  /* ---------- Header ---------- */
  function renderHeader() {
    const info = levelInfo();
    $("#level-label").textContent = `Niveau ${info.level}`;
    $("#xp-fill").style.width = `${info.pct}%`;
    $("#xp-text").textContent = `${state.xp} XP — ${info.into}/${info.need}`;
  }

  /* ---------- Aujourd'hui ---------- */
  function scheduleOf(h) {
    const day = new Date().getDay();
    if (h.schedule === "week") return day >= 1 && day <= 5;
    if (h.schedule === "weekend") return day === 0 || day === 6;
    return true;
  }

  function renderToday() {
    const d = new Date();
    $("#today-date").textContent = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    const log = dayLog();

    const habits = state.habits.filter(scheduleOf);
    const list = $("#habit-list");
    list.innerHTML = "";
    habits.forEach((h) => {
      const done = Boolean(log.habits[h.id]);
      const li = document.createElement("li");
      li.className = done ? "done" : "";
      li.innerHTML = `<span class="check-box">✔</span><span class="check-name">${h.icon} ${escapeHtml(h.name)}</span><span class="check-xp">+${h.xp} XP</span>`;
      li.addEventListener("click", () => toggleHabit(h, li));
      list.appendChild(li);
    });
    $("#habits-empty").classList.toggle("hidden", habits.length > 0);

    const totalMin = state.activities.reduce((a, b) => a + b.dailyMinutes, 0);
    const doneMin = state.activities.reduce((a, act) => a + Math.min(log.minutes[act.id] || 0, act.dailyMinutes), 0);
    const pct = totalMin ? Math.round((doneMin / totalMin) * 100) : 0;
    $("#day-fill").style.width = `${pct}%`;
    $("#day-label").textContent = `${pct} % du temps prévu accompli`;
    $("#streak-value").textContent = streak();

    const sel = $("#timer-activity");
    sel.innerHTML = `<option value="">— Choisir une activité —</option>` +
      state.activities.map((a) => `<option value="${a.id}">${a.emoji} ${escapeHtml(a.name)}</option>`).join("");
    if (timer.activityId) sel.value = timer.activityId;

    renderActivityProgress();
  }

  function renderActivityProgress() {
    const log = dayLog();
    const ul = $("#activity-progress");
    ul.innerHTML = "";
    const tracked = state.activities;
    tracked.forEach((a) => {
      const mins = log.minutes[a.id] || 0;
      const pct = Math.min(100, Math.round((mins / a.dailyMinutes) * 100));
      const li = document.createElement("li");
      li.innerHTML = `
        <div class="progress-top">
          <span>${a.emoji} ${escapeHtml(a.name)}</span>
          <span class="muted">${mins} / ${a.dailyMinutes} min ${pct >= 100 ? "✅" : ""}</span>
        </div>
        <div class="mini-bar"><div class="mini-fill ${pct >= 100 ? "full" : ""}" style="width:${pct}%"></div></div>`;
      ul.appendChild(li);
    });
    $("#activities-empty").classList.toggle("hidden", state.activities.length > 0);
  }

  function toggleHabit(h, li) {
    const log = dayLog();
    if (log.habits[h.id]) {
      log.habits[h.id] = false;
      addXp(-h.xp);
      toast(`Quête annulée (-${h.xp} XP)`);
    } else {
      log.habits[h.id] = true;
      addXp(h.xp);
      toast(`Quête réussie ! +${h.xp} XP`, "xp");
    }
    save();
    renderHeader();
    renderToday();
    renderStats();
  }

  /* ---------- Minuteur ---------- */
  function fmt(sec) {
    const m = Math.floor(sec / 60), s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function tickTimer() {
    const sec = timer.start ? Math.floor((Date.now() - timer.start) / 1000) + timer.elapsed : timer.elapsed;
    $("#timer-display").textContent = fmt(sec);
  }

  function stopTimer(commit) {
    if (!timer.interval) return;
    clearInterval(timer.interval);
    timer.interval = null;
    const sec = Math.floor((Date.now() - timer.start) / 1000) + timer.elapsed;
    $("#timer-display").classList.remove("running");
    $("#timer-toggle").textContent = "▶ Démarrer";
    timer.start = null;
    timer.elapsed = 0;
    if (commit && sec >= 60 && timer.activityId) {
      const act = state.activities.find((a) => a.id === timer.activityId);
      const mins = Math.floor(sec / 60);
      const log = dayLog();
      log.minutes[act.id] = (log.minutes[act.id] || 0) + mins;
      const gained = mins * act.xpPerMinute;
      addXp(gained);
      save();
      toast(`+${mins} min sur ${act.name} — +${gained} XP`, "xp");
    } else if (commit && sec < 60) {
      toast("Moins d'une minute : rien n'est compté");
    }
    timer.activityId = null;
    renderHeader();
    renderToday();
    renderStats();
  }

  $("#timer-toggle").addEventListener("click", () => {
    const id = $("#timer-activity").value;
    if (timer.interval) { stopTimer(true); return; }
    if (!id) { toast("Choisis d'abord une activité !"); return; }
    if (!state.activities.some((a) => a.id === id)) { toast("Activité introuvable"); return; }
    timer.activityId = id;
    timer.start = Date.now();
    timer.interval = setInterval(tickTimer, 500);
    $("#timer-display").classList.add("running");
    $("#timer-toggle").textContent = "⏹ Arrêter & valider";
    tickTimer();
  });

  $("#timer-reset").addEventListener("click", () => {
    if (timer.interval) { clearInterval(timer.interval); timer.interval = null; }
    timer = { activityId: null, start: null, interval: null, elapsed: 0 };
    $("#timer-display").textContent = "00:00";
    $("#timer-display").classList.remove("running");
    $("#timer-toggle").textContent = "▶ Démarrer";
  });

  /* ---------- Gestion quêtes & activités ---------- */
  function fillIconSelect() {
    $("#habit-icon").innerHTML = HABIT_ICONS.map((i) => `<option value="${i}">${i}</option>`).join("");
  }

  function renderQuests() {
    const ul = $("#habit-manage");
    ul.innerHTML = "";
    state.habits.forEach((h) => {
      const li = document.createElement("li");
      const sched = h.schedule === "week" ? "Lun → Ven" : h.schedule === "weekend" ? "Week-end" : "Tous les jours";
      li.innerHTML = `<span>${h.icon}</span><div class="meta"><b>${escapeHtml(h.name)}</b><span>${sched} · +${h.xp} XP</span></div>`;
      const del = document.createElement("button");
      del.className = "icon-btn";
      del.textContent = "🗑️";
      del.addEventListener("click", () => {
        state.habits = state.habits.filter((x) => x.id !== h.id);
        save(); renderQuests(); renderToday();
      });
      li.appendChild(del);
      ul.appendChild(li);
    });

    const ua = $("#activity-manage");
    ua.innerHTML = "";
    state.activities.forEach((a) => {
      const li = document.createElement("li");
      li.innerHTML = `<span>${a.emoji}</span><div class="meta"><b>${escapeHtml(a.name)}</b><span>Objectif ${a.dailyMinutes} min/jour · ${a.xpPerMinute} XP/min</span></div>`;
      const del = document.createElement("button");
      del.className = "icon-btn";
      del.textContent = "🗑️";
      del.addEventListener("click", () => {
        state.activities = state.activities.filter((x) => x.id !== a.id);
        save(); renderQuests(); renderToday();
      });
      li.appendChild(del);
      ua.appendChild(li);
    });
  }

  $("#habit-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#habit-name").value.trim();
    if (!name) return;
    state.habits.push({
      id: window.LQStore.uid(), name,
      icon: $("#habit-icon").value || "✅",
      schedule: $("#habit-days").value,
      xp: Number($("#habit-xp").value) || 10
    });
    save();
    $("#habit-name").value = "";
    renderQuests(); renderToday();
    toast("Quête ajoutée ! 📜");
  });

  $("#activity-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#activity-name").value.trim();
    if (!name) return;
    state.activities.push({
      id: window.LQStore.uid(), name,
      emoji: ($("#activity-emoji").value || "📌").slice(0, 2),
      dailyMinutes: Math.max(5, Number($("#activity-minutes").value) || 60),
      xpPerMinute: Number($("#activity-xp").value) || 1
    });
    save();
    $("#activity-name").value = "";
    renderQuests(); renderToday();
    toast("Activité ajoutée ! 🎯");
  });

  /* ---------- Stats ---------- */
  function lastDays(n) {
    const out = [];
    const d = new Date();
    for (let i = n - 1; i >= 0; i--) {
      const c = new Date(d);
      c.setDate(d.getDate() - i);
      out.push(c);
    }
    return out;
  }

  function renderStats() {
    const info = levelInfo();
    $("#stat-total-xp").textContent = state.xp;
    $("#stat-level").textContent = info.level;
    $("#stat-streak").textContent = streak();
    const doneQuests = Object.values(state.log).reduce((acc, e) => acc + Object.values(e.habits || {}).filter(Boolean).length, 0);
    const totalMin = Object.values(state.log).reduce((acc, e) => acc + Object.values(e.minutes || {}).reduce((a, b) => a + b, 0), 0);
    $("#stat-completed").textContent = doneQuests;
    $("#stat-minutes").textContent = totalMin;
    $("#stat-days").textContent = Object.keys(state.log).filter((k) => state.log[k].xp > 0).length;

    const days = lastDays(14);
    const max = Math.max(10, ...days.map((d) => state.log[todayKey(d)]?.xp || 0));
    $("#chart").innerHTML = days.map((d) => {
      const xp = state.log[todayKey(d)]?.xp || 0;
      const h = Math.round((xp / max) * 100);
      const label = d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
      return `<div class="col" title="${label} : ${xp} XP"><div class="bar" style="height:${h}%"></div><span>${d.getDate()}/${d.getMonth() + 1}</span></div>`;
    }).join("");

    const ul = $("#time-breakdown");
    ul.innerHTML = "";
    const totals = {};
    lastDays(7).forEach((d) => {
      const e = state.log[todayKey(d)];
      if (!e) return;
      Object.entries(e.minutes || {}).forEach(([id, m]) => { totals[id] = (totals[id] || 0) + m; });
    });
    const rows = state.activities.map((a) => ({ a, m: totals[a.id] || 0 })).filter((r) => r.m > 0).sort((x, y) => y.m - x.m);
    const maxM = Math.max(1, ...rows.map((r) => r.m));
    rows.forEach(({ a, m }) => {
      const li = document.createElement("li");
      li.innerHTML = `
        <div class="progress-top"><span>${a.emoji} ${escapeHtml(a.name)}</span><span class="muted">${m} min</span></div>
        <div class="mini-bar"><div class="mini-fill" style="width:${Math.round((m / maxM) * 100)}%"></div></div>`;
      ul.appendChild(li);
    });
    $("#breakdown-empty").classList.toggle("hidden", rows.length > 0);
  }

  /* ---------- Coach IA ---------- */
  function renderAiStatus() {
    const on = window.LQAI.isConfigured();
    $("#ai-status").innerHTML = on
      ? `<span class="ai-badge on">✅ Coach connecté</span>`
      : `<span class="ai-badge off">⚡ Mode sans IA — ajoute une clé API dans Réglages pour activer le coach</span>`;
  }

  async function runAi(fn, btn) {
    if (!window.LQAI.isConfigured()) {
      toast("Ajoute d'abord ta clé API dans Réglages ⚙️");
      return;
    }
    const out = $("#ai-output");
    $("#ai-loading").classList.remove("hidden");
    out.classList.add("hidden");
    btn.disabled = true;
    try {
      const text = await fn();
      out.textContent = text;
      out.classList.remove("hidden");
    } catch (err) {
      out.textContent = `⚠️ ${err.message}`;
      out.classList.remove("hidden");
    } finally {
      $("#ai-loading").classList.add("hidden");
      btn.disabled = false;
    }
  }

  $("#ai-advice").addEventListener("click", (e) => runAi(window.LQAI.advice, e.currentTarget));
  $("#ai-quests").addEventListener("click", (e) => runAi(window.LQAI.suggestQuests, e.currentTarget));
  $("#ai-review").addEventListener("click", (e) => runAi(window.LQAI.weeklyReview, e.currentTarget));

  /* ---------- Réglages IA ---------- */
  function loadAiForm() {
    const s = state.settings;
    $("#ai-endpoint").value = s.endpoint || "https://api.mistral.ai/v1/chat/completions";
    $("#ai-custom-endpoint").value = s.customEndpoint || "";
    $("#ai-model").value = s.model || "";
    $("#ai-key").value = s.apiKey || "";
    $("#custom-endpoint-field").classList.toggle("hidden", s.endpoint !== "custom");
  }

  $("#ai-endpoint").addEventListener("change", () => {
    $("#custom-endpoint-field").classList.toggle("hidden", $("#ai-endpoint").value !== "custom");
  });

  $("#ai-form").addEventListener("submit", (e) => {
    e.preventDefault();
    state.settings.endpoint = $("#ai-endpoint").value;
    state.settings.customEndpoint = $("#ai-custom-endpoint").value.trim();
    state.settings.model = $("#ai-model").value.trim();
    state.settings.apiKey = $("#ai-key").value.trim();
    save();
    $("#ai-form-status").textContent = "✅ Enregistré sur cet appareil.";
    renderAiStatus();
  });

  $("#ai-test").addEventListener("click", async () => {
    $("#ai-form").dispatchEvent(new Event("submit"));
    $("#ai-form-status").textContent = "⏳ Test en cours…";
    try {
      const reply = await window.LQAI.chat("Réponds juste : « Connexion OK ! »");
      $("#ai-form-status").textContent = `✅ ${reply}`;
    } catch (err) {
      $("#ai-form-status").textContent = `⚠️ ${err.message}`;
    }
  });

  $("#ai-clear").addEventListener("click", () => {
    state.settings.apiKey = "";
    $("#ai-key").value = "";
    save();
    $("#ai-form-status").textContent = "Clé effacée.";
    renderAiStatus();
  });

  /* ---------- Données : export / import / sync ---------- */
  function download(filename, text) {
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  $("#export-btn").addEventListener("click", () => {
    download(`lifequest-${todayKey()}.json`, window.LQStore.exportJson());
    $("#data-status").textContent = "✅ Fichier exporté.";
  });

  $("#import-btn").addEventListener("click", () => $("#import-file").click());
  $("#import-file").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        window.LQStore.importJson(reader.result);
        renderAll();
        $("#data-status").textContent = "✅ Données importées !";
      } catch {
        $("#data-status").textContent = "⚠️ Fichier invalide.";
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  });

  function showModal(title, body) {
    $("#modal-title").textContent = title;
    $("#modal-body").textContent = body;
    $("#modal").classList.remove("hidden");
  }

  $("#sync-btn").addEventListener("click", () => {
    const code = window.LQStore.syncCode();
    showModal("🔗 Code de synchronisation", `Copie ce code et colle-le dans « Réglages → Code de sync » sur ton autre appareil :\n\n${code}`);
  });

  $("#modal-copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("#modal-body").textContent);
      toast("Copié ! 📋");
    } catch {
      toast("Impossible de copier automatiquement");
    }
  });
  $("#modal-close").addEventListener("click", () => $("#modal").classList.add("hidden"));

  $("#sync-paste").addEventListener("click", () => {
    const code = $("#sync-code-input").value;
    if (!code.trim()) { toast("Colle d'abord un code de sync"); return; }
    try {
      window.LQStore.fromSyncCode(code);
      renderAll();
      toast("Données synchronisées ! 🔗");
    } catch {
      toast("Code invalide");
    }
  });

  $("#reset-btn").addEventListener("click", () => {
    if (confirm("Tout effacer (XP, quêtes, historique) ? Action irréversible.")) {
      window.LQStore.reset();
      renderAll();
      toast("Nouvelle partie ! 🎮");
    }
  });

  /* ---------- Installation PWA ---------- */
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstall = e;
    $("#install-btn").classList.remove("hidden");
  });
  $("#install-btn").addEventListener("click", async () => {
    if (!deferredInstall) return;
    deferredInstall.prompt();
    await deferredInstall.userChoice;
    deferredInstall = null;
    $("#install-btn").classList.add("hidden");
  });

  /* ---------- Utilitaires ---------- */
  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function renderAll() {
    renderHeader();
    renderToday();
    renderQuests();
    renderStats();
    renderAiStatus();
    loadAiForm();
  }

  function render(tab) {
    if (tab === "today") { renderHeader(); renderToday(); }
    else if (tab === "quests") renderQuests();
    else if (tab === "stats") renderStats();
    else if (tab === "coach") renderAiStatus();
    else if (tab === "settings") loadAiForm();
  }

  /* ---------- Démarrage ---------- */
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  fillIconSelect();
  renderAll();
  goto("today");
})();
