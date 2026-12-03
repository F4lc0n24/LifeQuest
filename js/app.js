/* LifeQuest v2 — application principale */
(function () {
  const S = window.LQStore;
  const { state, save, dayLog, todayKey, levelInfo, streak, scheduledToday } = S;
  const $ = (sel) => document.querySelector(sel);
  const HABIT_ICONS = ["🧘", "🏃", "📚", "💧", "🛏️", "🥗", "🧹", "💪", "🎸", "✍️", "🧠", "☀️", "📵", "🙏", "💰"];
  const FOCUS_AREAS = ["Sport", "Santé", "Travail", "Études", "Créativité", "Relations", "Argent", "Mental", "Sommeil", "Apprentissage", "Spiritualité", "Organisation"];
  const DAY_LABELS = ["D", "L", "M", "M", "J", "V", "S"];
  const DAY_NAMES = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
  const TEMPLATES = {
    Sport: { habits: [["🏃", "Bouger 30 min", 20]], activities: [["🏃", "Sport", 30, 2]] },
    Santé: { habits: [["💧", "Boire 2 L d'eau", 10]], activities: [["🥗", "Cuisine saine", 20, 1]] },
    Travail: { habits: [], activities: [["💻", "Travail focus", 90, 2]] },
    Études: { habits: [], activities: [["📚", "Révisions", 60, 2]] },
    Créativité: { habits: [["✍️", "Créer 20 min", 10]], activities: [] },
    Relations: { habits: [["💬", "Contact avec un proche", 10]], activities: [] },
    Argent: { habits: [["💰", "Suivre mes dépenses", 10]], activities: [] },
    Mental: { habits: [["🧘", "Méditer 10 min", 10]], activities: [] },
    Sommeil: { habits: [["🛏️", "Écran off avant 23 h", 20]], activities: [] },
    Apprentissage: { habits: [["📚", "Lire 15 min", 10]], activities: [["📖", "Apprentissage", 30, 1]] },
    Spiritualité: { habits: [["🙏", "Moment calme", 10]], activities: [] },
    Organisation: { habits: [["☀️", "Planifier ma journée", 10]], activities: [] }
  };
  const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
  let timer = { activityId: null, start: null, interval: null, elapsed: 0 };
  let deferredInstall = null;
  let selectedActivityDays = [...ALL_DAYS];
  let selectedHabitDays = [...ALL_DAYS];
  let obStep = 0;
  let obData = { name: "", focus: [], time: 60, goal: "", pace: "équilibré" };

  /* ================= Utilitaires ================= */
  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = String(str);
    return div.innerHTML;
  }

  let toastTimer = null;
  function toast(msg, cls = "") {
    const el = $("#toast");
    el.textContent = msg;
    el.className = `toast ${cls}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2400);
  }

  function gainXp(amount) {
    const newLevel = S.addXp(amount);
    renderHeader();
    if (newLevel) showLevelUp(newLevel);
  }

  function showLevelUp(level) {
    $("#levelup-num").textContent = level;
    $("#levelup").classList.remove("hidden");
  }
  $("#levelup-close").addEventListener("click", () => $("#levelup").classList.add("hidden"));

  function makeChips(container, items, values, selected, onSelect, cls = "") {
    container.innerHTML = "";
    items.forEach((label, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `chip ${cls}`;
      b.textContent = label;
      if (selected.includes(values[i])) b.classList.add("active");
      b.addEventListener("click", () => {
        b.classList.toggle("active");
        onSelect(values[i], b.classList.contains("active"));
      });
      container.appendChild(b);
    });
  }

  function toggleInArray(arr, value, on) {
    const i = arr.indexOf(value);
    if (on && i === -1) arr.push(value);
    if (!on && i !== -1) arr.splice(i, 1);
  }

  /* ================= Navigation ================= */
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
  $("#avatar-btn").addEventListener("click", () => goto("settings"));

  function render(tab) {
    if (tab === "today") { renderHeader(); renderToday(); }
    else if (tab === "planning") renderPlanning();
    else if (tab === "goals") { renderGoals(); renderManage(); }
    else if (tab === "stats") renderStats();
    else if (tab === "coach") renderCoach();
    else if (tab === "settings") { loadProfileForm(); renderKeys(); }
  }

  /* ================= Header ================= */
  function renderHeader() {
    const info = levelInfo();
    $("#level-label").textContent = `Niveau ${info.level}`;
    $("#xp-fill").style.width = `${info.pct}%`;
    $("#xp-text").textContent = `${state.xp} XP — ${info.into}/${info.need}`;
    $("#avatar-btn").textContent = (state.profile.name || "?").trim().charAt(0).toUpperCase() || "?";
  }

  /* ================= Onboarding ================= */
  function startOnboarding() {
    obStep = 0;
    obData = { name: "", focus: [], time: 60, goal: "", pace: "équilibré" };
    makeChips($("#ob-focus"), FOCUS_AREAS, FOCUS_AREAS, [], (v, on) => toggleInArray(obData.focus, v, on));
    makeChips($("#ob-time"), ["30 min", "1 h", "1 h 30", "2 h", "3 h +"], [30, 60, 90, 120, 180], [60], (v) => { obData.time = v; });
    makeChips($("#ob-pace"), ["😌 Détendu", "⚖️ Équilibré", "🔥 Intense"], ["détendu", "équilibré", "intense"], ["équilibré"], (v) => { obData.pace = v; });
    $("#ob-name").value = "";
    $("#ob-goal").value = "";
    showObStep(0);
    $("#onboarding").classList.remove("hidden");
  }

  function showObStep(i) {
    obStep = i;
    document.querySelectorAll(".ob-step").forEach((s) => s.classList.toggle("hidden", Number(s.dataset.step) !== i));
    document.querySelectorAll(".ob-dot").forEach((d, di) => d.classList.toggle("active", di <= i));
    $("#ob-back").style.visibility = i === 0 ? "hidden" : "visible";
    $("#ob-next").textContent = i === 3 ? "🚀 Commencer l'aventure" : "Continuer →";
  }

  $("#ob-next").addEventListener("click", () => {
    if (obStep === 0) {
      obData.name = $("#ob-name").value.trim();
      if (!obData.name) { toast("Dis-moi ton prénom !"); return; }
      showObStep(1);
    } else if (obStep === 1) {
      if (!obData.focus.length) { toast("Choisis au moins un domaine"); return; }
      showObStep(2);
    } else if (obStep === 2) {
      showObStep(3);
    } else {
      obData.goal = $("#ob-goal").value.trim();
      finishOnboarding();
    }
  });
  $("#ob-back").addEventListener("click", () => showObStep(Math.max(0, obStep - 1)));

  function finishOnboarding() {
    state.profile.name = obData.name;
    state.profile.focusAreas = obData.focus;
    state.profile.timePerDay = obData.time;
    state.profile.pace = obData.pace;
    state.profile.onboarded = true;

    obData.focus.slice(0, 4).forEach((area) => {
      (TEMPLATES[area]?.habits || []).forEach(([icon, name, xp]) => {
        if (!state.habits.some((h) => h.name === name)) {
          state.habits.push({ id: S.uid(), name, icon, days: [...ALL_DAYS], xp });
        }
      });
      (TEMPLATES[area]?.activities || []).forEach(([emoji, name, min, xpm]) => {
        if (!state.activities.some((a) => a.name === name)) {
          state.activities.push({ id: S.uid(), name, emoji, dailyMinutes: min, xpPerMinute: xpm, days: [...ALL_DAYS], lastAdjust: null });
        }
      });
    });

    if (obData.goal) {
      state.goals.push({
        id: S.uid(), emoji: "🏆", title: obData.goal,
        targetValue: 10, unit: "étapes", currentValue: 0,
        weeklyTarget: 2, deadline: "", why: "",
        history: [], lastAdjust: null
      });
    }
    save();
    $("#onboarding").classList.add("hidden");
    renderAll();
    toast(`Bienvenue dans le jeu, ${obData.name} ! ⚔️`, "xp");
  }

  $("#onboard-again").addEventListener("click", startOnboarding);

  /* ================= Aujourd'hui ================= */
  function renderToday() {
    const d = new Date();
    $("#today-date").textContent = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    const hour = d.getHours();
    const part = hour < 12 ? "Bon matin" : hour < 18 ? "Bel après-midi" : "Bonne soirée";
    $("#greeting").textContent = `${part}, ${state.profile.name || "héros"} !`;

    const planned = S.plannedMinutesForDay(d);
    const done = S.doneMinutesForDay(d);
    const pct = planned ? Math.min(100, Math.round((done / planned) * 100)) : 0;
    $("#ring-fill").style.strokeDashoffset = 264 - (264 * pct) / 100;
    $("#ring-pct").textContent = `${pct}%`;
    $("#streak-value").textContent = streak();

    renderCheckin();
    renderHabitList();
    renderTimerSelect();
    renderActivityProgress();
  }

  function renderCheckin() {
    const log = dayLog();
    const moods = ["😞", "😕", "😐", "🙂", "😄"];
    const energies = ["🪫", "🔋", "🔋", "⚡", "🚀"];
    makeChips($("#checkin-mood"), moods, [0, 1, 2, 3, 4], log.mood != null ? [log.mood] : [], (v) => setCheckin("mood", v), "big");
    makeChips($("#checkin-energy"), energies, [0, 1, 2, 3, 4], log.energy != null ? [log.energy] : [], (v) => setCheckin("energy", v), "big");
    $("#checkin-status").textContent = log.mood != null ? "Fait ✅" : "";
    $("#checkin-status").className = log.mood != null ? "badge ok" : "badge";
  }

  function setCheckin(field, value) {
    dayLog()[field] = value;
    save();
    renderCheckin();
    gainXp(5);
    toast(field === "mood" ? "Humeur enregistrée +5 XP" : "Énergie enregistrée +5 XP", "xp");
  }

  function renderHabitList() {
    const log = dayLog();
    const habits = scheduledToday(state.habits);
    const list = $("#habit-list");
    list.innerHTML = "";
    habits.forEach((h) => {
      const done = Boolean(log.habits[h.id]);
      const li = document.createElement("li");
      li.className = done ? "done" : "";
      li.innerHTML = `<span class="check-box">✔</span><span class="check-name">${h.icon} ${escapeHtml(h.name)}</span><span class="check-xp">+${h.xp} XP</span>`;
      li.addEventListener("click", () => toggleHabit(h));
      list.appendChild(li);
    });
    $("#habits-empty").classList.toggle("hidden", habits.length > 0);
  }

  function toggleHabit(h) {
    const log = dayLog();
    if (log.habits[h.id]) {
      log.habits[h.id] = false;
      gainXp(-h.xp);
      toast(`Quête annulée (-${h.xp} XP)`);
    } else {
      log.habits[h.id] = true;
      gainXp(h.xp);
      toast(`Quête réussie ! +${h.xp} XP`, "xp");
      checkPerfectDay();
    }
    save();
    renderToday();
    renderStats();
  }

  function checkPerfectDay() {
    const log = dayLog();
    if (log.perfect) return;
    const habits = scheduledToday(state.habits);
    const acts = scheduledToday(state.activities);
    if (!habits.length && !acts.length) return;
    const habitsOk = habits.every((h) => log.habits[h.id]);
    const actsOk = acts.every((a) => (log.minutes[a.id] || 0) >= a.dailyMinutes);
    if (habitsOk && actsOk) {
      log.perfect = true;
      gainXp(50);
      toast("🌟 JOURNÉE PARFAITE ! +50 XP bonus", "xp");
    }
  }

  function renderActivityProgress() {
    const log = dayLog();
    const ul = $("#activity-progress");
    ul.innerHTML = "";
    scheduledToday(state.activities).forEach((a) => {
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
    $("#activities-empty").classList.toggle("hidden", scheduledToday(state.activities).length > 0);
  }

  /* ================= Minuteur ================= */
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
      dayLog().minutes[act.id] = (dayLog().minutes[act.id] || 0) + mins;
      gainXp(mins * act.xpPerMinute);
      toast(`+${mins} min sur ${act.name} — +${mins * act.xpPerMinute} XP`, "xp");
      checkPerfectDay();
    } else if (commit && sec < 60) {
      toast("Moins d'une minute : rien n'est compté");
    }
    timer.activityId = null;
    renderToday();
    renderStats();
  }

  $("#timer-toggle").addEventListener("click", () => {
    if (timer.interval) { stopTimer(true); return; }
    const id = $("#timer-activity").value;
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

  function renderTimerSelect() {
    const today = scheduledToday(state.activities);
    const others = state.activities.filter((a) => !today.includes(a));
    const opt = (a) => `<option value="${a.id}">${a.emoji} ${escapeHtml(a.name)}</option>`;
    $("#timer-activity").innerHTML = `<option value="">— Choisir une activité —</option>` +
      (today.length ? `<optgroup label="Prévu aujourd'hui">${today.map(opt).join("")}</optgroup>` : "") +
      (others.length ? `<optgroup label="Autres">${others.map(opt).join("")}</optgroup>` : "");
    if (timer.activityId) $("#timer-activity").value = timer.activityId;
  }

  /* ================= Planning ================= */
  function renderPlanning() {
    const grid = $("#week-grid");
    grid.innerHTML = "";
    const today = new Date();
    const monday = new Date(today);
    monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    let weekTotal = 0;

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const isToday = todayKey(d) === todayKey();
      const isPast = d < today && !isToday;
      const acts = scheduledToday(state.activities, d);
      const hab = scheduledToday(state.habits, d);
      const mins = acts.reduce((a, x) => a + x.dailyMinutes, 0);
      weekTotal += mins;

      const col = document.createElement("div");
      col.className = `day-col ${isToday ? "today" : ""} ${isPast ? "past" : ""}`;
      col.innerHTML = `<h4>${DAY_NAMES[d.getDay()].slice(0, 3)} ${d.getDate()}</h4><span class="load">${mins} min</span>`;
      acts.forEach((a) => {
        const el = document.createElement("div");
        el.className = "plan-item";
        el.innerHTML = `<span class="mi">${a.emoji}</span>${escapeHtml(a.name)} <b>${a.dailyMinutes}′</b>`;
        col.appendChild(el);
      });
      hab.forEach((h) => {
        const el = document.createElement("div");
        el.className = "plan-item habit";
        el.innerHTML = `<span class="mi">${h.icon}</span>${escapeHtml(h.name)}`;
        col.appendChild(el);
      });
      if (!acts.length && !hab.length) col.insertAdjacentHTML("beforeend", `<span class="plan-empty">Repos 😴</span>`);
      grid.appendChild(col);
    }
    $("#planning-total").textContent = `${weekTotal} min planifiées`;

    const maxMin = Math.max(30, ...ALL_DAYS.map((day) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + day);
      return S.plannedMinutesForDay(d);
    }));
    $("#load-chart").innerHTML = ALL_DAYS.map((day) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + day);
      const m = S.plannedMinutesForDay(d);
      const h = Math.round((m / maxMin) * 100);
      return `<div class="col" title="${DAY_NAMES[day]} : ${m} min"><div class="bar" style="height:${h}%"></div><span>${DAY_LABELS[day]}</span></div>`;
    }).join("");
  }

  /* ================= Objectifs ================= */
  function renderGoals() {
    const ul = $("#goal-list");
    ul.innerHTML = "";
    state.goals.forEach((g) => {
      const pct = S.goalPct(g);
      const week = S.goalWeekProgress(g);
      const li = document.createElement("li");
      li.className = "goal-item";
      li.innerHTML = `
        <div class="goal-top">
          <span style="font-size:1.4rem">${g.emoji}</span>
          <div class="goal-title"><b>${escapeHtml(g.title)}</b></div>
          <button class="icon-btn" data-del-goal="${g.id}" title="Supprimer">🗑️</button>
        </div>
        <div class="mini-bar" style="margin:10px 0 8px"><div class="mini-fill ${pct >= 100 ? "full" : ""}" style="width:${pct}%"></div></div>
        <div class="goal-stats">
          <span><b>${g.currentValue || 0}</b> / ${g.targetValue} ${escapeHtml(g.unit)} (${pct}%)</span>
          <span>Semaine : <b>${week}</b>${g.weeklyTarget ? ` / ${g.weeklyTarget}` : ""} ${escapeHtml(g.unit)}</span>
        </div>`;
      const actions = document.createElement("div");
      actions.className = "goal-actions";
      const input = document.createElement("input");
      input.type = "number";
      input.className = "input time-input";
      input.min = "0";
      input.step = "0.5";
      input.placeholder = "1";
      const add = document.createElement("button");
      add.className = "btn small primary";
      add.textContent = "+ Progresser";
      add.addEventListener("click", () => {
        const v = Number(input.value) || 1;
        S.addGoalProgress(g.id, v);
        gainXp(Math.round(10 + v));
        renderGoals();
        toast(`${g.emoji} +${v} ${g.unit} vers « ${g.title} » !`, "xp");
      });
      actions.appendChild(input);
      actions.appendChild(add);
      li.appendChild(actions);
      ul.appendChild(li);
    });
    $("#goals-empty").classList.toggle("hidden", state.goals.length > 0);
    document.querySelectorAll("[data-del-goal]").forEach((b) =>
      b.addEventListener("click", () => {
        state.goals = state.goals.filter((g) => g.id !== b.dataset.delGoal);
        save(); renderGoals();
      }));
  }

  $("#goal-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#goal-name").value.trim();
    if (!name) return;
    state.goals.push({
      id: S.uid(),
      emoji: ($("#goal-emoji").value || "🏆").slice(0, 2),
      title: name,
      targetValue: Math.max(1, Number($("#goal-target").value) || 10),
      unit: ($("#goal-unit").value || "étapes").trim(),
      currentValue: 0,
      weeklyTarget: Math.max(0, Number($("#goal-weekly").value) || 0),
      deadline: "", why: "", history: [], lastAdjust: null
    });
    save();
    $("#goal-name").value = "";
    renderGoals();
    toast("Objectif ajouté ! 🏆");
  });

  function daysLabel(days) {
    if (!days || days.length === 7) return "tous les jours";
    if (days.length === 5 && [1, 2, 3, 4, 5].every((d) => days.includes(d))) return "lun → ven";
    if (days.length === 2 && [0, 6].every((d) => days.includes(d))) return "week-end";
    return (days || []).map((d) => DAY_LABELS[d]).join(" ");
  }

  function renderManage() {
    const ua = $("#activity-manage");
    ua.innerHTML = "";
    state.activities.forEach((a) => {
      const li = document.createElement("li");
      li.innerHTML = `<span>${a.emoji}</span><div class="meta"><b>${escapeHtml(a.name)}</b>
        <span>${a.dailyMinutes} min/jour · ${a.xpPerMinute} XP/min · ${daysLabel(a.days)}</span></div>`;
      const del = document.createElement("button");
      del.className = "icon-btn"; del.textContent = "🗑️";
      del.addEventListener("click", () => {
        state.activities = state.activities.filter((x) => x.id !== a.id);
        save(); renderManage(); renderToday();
      });
      li.appendChild(del);
      ua.appendChild(li);
    });

    const uh = $("#habit-manage");
    uh.innerHTML = "";
    state.habits.forEach((h) => {
      const li = document.createElement("li");
      li.innerHTML = `<span>${h.icon}</span><div class="meta"><b>${escapeHtml(h.name)}</b>
        <span>+${h.xp} XP · ${daysLabel(h.days)}</span></div>`;
      const del = document.createElement("button");
      del.className = "icon-btn"; del.textContent = "🗑️";
      del.addEventListener("click", () => {
        state.habits = state.habits.filter((x) => x.id !== h.id);
        save(); renderManage(); renderToday();
      });
      li.appendChild(del);
      uh.appendChild(li);
    });
  }

  makeChips($("#activity-days"), DAY_LABELS, ALL_DAYS, selectedActivityDays, (v, on) => toggleInArray(selectedActivityDays, v, on));
  makeChips($("#habit-days"), DAY_LABELS, ALL_DAYS, selectedHabitDays, (v, on) => toggleInArray(selectedHabitDays, v, on));

  $("#activity-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#activity-name").value.trim();
    if (!name) return;
    state.activities.push({
      id: S.uid(), name,
      emoji: ($("#activity-emoji").value || "📌").slice(0, 2),
      dailyMinutes: Math.max(5, Number($("#activity-minutes").value) || 60),
      xpPerMinute: Number($("#activity-xp").value) || 1,
      days: [...selectedActivityDays], lastAdjust: null
    });
    save();
    $("#activity-name").value = "";
    renderManage(); renderToday();
    toast("Activité ajoutée ! 🎯");
  });

  $("#habit-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#habit-name").value.trim();
    if (!name) return;
    state.habits.push({
      id: S.uid(), name,
      icon: $("#habit-icon").value || "✅",
      days: [...selectedHabitDays],
      xp: Number($("#habit-xp").value) || 10
    });
    save();
    $("#habit-name").value = "";
    renderManage(); renderToday();
    toast("Quête ajoutée ! 📜");
  });

  function fillIconSelect() {
    $("#habit-icon").innerHTML = HABIT_ICONS.map((i) => `<option value="${i}">${i}</option>`).join("");
  }

  /* ---- Évolution (IA ou règles) ---- */
  $("#evolve-ai").addEventListener("click", () => runEvolution(true));

  async function runEvolution(useAi) {
    if (useAi && !window.LQAI.isConfigured()) {
      toast("Pas d'IA configurée : calibration auto ⚙️");
      return runRuleEvolution();
    }
    if (useAi) {
      const btn = $("#evolve-ai");
      btn.disabled = true;
      try {
        const proposals = await window.LQAI.evolveGoals();
        showEvolveModal(proposals);
      } catch (err) {
        toast(`⚠️ ${err.message}`);
      } finally { btn.disabled = false; }
      return;
    }
    return runRuleEvolution();
  }

  function runRuleEvolution() {
    const proposals = [];
    const now = Date.now();
    state.goals.forEach((g) => {
      if (!g.weeklyTarget) return;
      if (!g.lastAdjust) { g.lastAdjust = now; return; }
      if (now - g.lastAdjust < 7 * 86400000) return;
      const ratio = S.goalWeekProgress(g) / g.weeklyTarget;
      if (ratio >= 0.8) {
        proposals.push({ kind: "goal", id: g.id, field: "weeklyTarget", newValue: Math.max(1, Math.round(g.weeklyTarget * 1.15)), reason: `Cible atteinte à ${Math.round(ratio * 100)} % — on monte d'un cran !` });
      } else if (ratio <= 0.4 && g.weeklyTarget >= 3) {
        proposals.push({ kind: "goal", id: g.id, field: "weeklyTarget", newValue: Math.max(1, Math.round(g.weeklyTarget * 0.8)), reason: `Seulement ${Math.round(ratio * 100)} % — on allège pour tenir.` });
      }
    });
    state.activities.forEach((a) => {
      if (!a.lastAdjust) { a.lastAdjust = now; return; }
      if (now - a.lastAdjust < 7 * 86400000) return;
      let total = 0;
      Object.keys(state.log).filter((d) => (now - new Date(d)) / 86400000 <= 7)
        .forEach((d) => { total += state.log[d].minutes[a.id] || 0; });
      const ratio = total / (a.dailyMinutes * 7);
      if (ratio >= 0.8) {
        proposals.push({ kind: "activity", id: a.id, field: "dailyMinutes", newValue: Math.round(a.dailyMinutes * 1.15), reason: `${Math.round(ratio * 100)} % du temps tenu — tu peux plus !` });
      } else if (ratio <= 0.4 && a.dailyMinutes > 10) {
        proposals.push({ kind: "activity", id: a.id, field: "dailyMinutes", newValue: Math.max(5, Math.round(a.dailyMinutes * 0.8)), reason: `${Math.round(ratio * 100)} % seulement — on réduit pour tenir.` });
      }
    });
    save();
    if (!proposals.length) { toast("✅ Tout est bien calibré, rien à changer !"); return; }
    showEvolveModal(proposals);
  }

  function showEvolveModal(proposals) {
    const list = $("#evolve-list");
    list.innerHTML = "";
    const valid = proposals.filter((p) => {
      const item = p.kind === "goal" ? state.goals.find((g) => g.id === p.id) : state.activities.find((a) => a.id === p.id);
      return item && typeof p.newValue === "number" && p.newValue > 0;
    });
    if (!valid.length) { toast("✅ Rien à ajuster pour l'instant !"); return; }
    valid.forEach((p) => {
      const item = p.kind === "goal" ? state.goals.find((g) => g.id === p.id) : state.activities.find((a) => a.id === p.id);
      const div = document.createElement("div");
      div.className = "evolve-item";
      div.innerHTML = `<label><input type="checkbox" checked data-ev="${p.id}:${p.field}:${p.newValue}">
        <span>${item.emoji || item.icon || "•"} <b>${escapeHtml(item.name || item.title)}</b> : ${p.field === "dailyMinutes" ? item.dailyMinutes : item.weeklyTarget} → <b>${p.newValue}</b> ${p.field === "dailyMinutes" ? "min/jour" : "/semaine"}</span></label>
        <span class="why">💡 ${escapeHtml(p.reason || "")}</span>`;
      list.appendChild(div);
    });
    $("#evolve-modal").classList.remove("hidden");
  }

  $("#evolve-apply").addEventListener("click", () => {
    let n = 0;
    document.querySelectorAll("[data-ev]:checked").forEach((cb) => {
      const [id, field, value] = cb.dataset.ev.split(":");
      const item = state.goals.find((g) => g.id === id) || state.activities.find((a) => a.id === id);
      if (item) { item[field] = Number(value); item.lastAdjust = Date.now(); n += 1; }
    });
    save();
    $("#evolve-modal").classList.add("hidden");
    renderGoals(); renderManage();
    toast(n ? `⚙️ ${n} ajustement(s) appliqué(s) !` : "Aucun ajustement appliqué");
  });
  $("#evolve-cancel").addEventListener("click", () => $("#evolve-modal").classList.add("hidden"));

  /* ================= Stats ================= */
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
      return `<div class="col" title="${todayKey(d)} : ${xp} XP"><div class="bar" style="height:${h}%"></div><span>${d.getDate()}/${d.getMonth() + 1}</span></div>`;
    }).join("");

    const moodDays = lastDays(7);
    const hasMood = moodDays.some((d) => state.log[todayKey(d)]?.mood != null);
    const dotRow = (v, color) => Array.from({ length: 5 }, (_, i) =>
      `<span class="mood-dot" style="${i <= v - 1 ? `background:${color};border-color:${color}` : ""}"></span>`).join("");
    $("#mood-chart").innerHTML = moodDays.map((d) => {
      const e = state.log[todayKey(d)] || {};
      return `<div class="mood-row"><span class="date">${d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span>
        <span>😊</span><span class="mood-dots">${dotRow(e.mood != null ? e.mood : 0, "var(--gold)")}</span>
        <span>⚡</span><span class="mood-dots">${dotRow(e.energy != null ? e.energy : 0, "var(--accent2)")}</span></div>`;
    }).join("");
    $("#mood-empty").classList.toggle("hidden", hasMood);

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

  /* ================= Coach ================= */
  function renderCoach() {
    const on = window.LQAI.isConfigured();
    $("#ai-status").innerHTML = on
      ? `<span class="badge ok">✅ Connecté</span>`
      : `<span class="badge">⚡ Sans IA — ajoute une clé dans « Plus »</span>`;
    const j = state.profile.journal || [];
    const ul = $("#journal-list");
    ul.innerHTML = j.slice(-8).reverse().map((entry) =>
      `<li><div class="q">🎓 ${escapeHtml(entry.q)}</div><div class="a">💬 ${escapeHtml(entry.a)}</div><div class="d">${new Date(entry.date).toLocaleDateString("fr-FR")}${entry.coach ? ` — ${escapeHtml(entry.coach)}` : ""}</div></li>`
    ).join("");
    $("#journal-empty").classList.toggle("hidden", j.length > 0);
  }

  async function runAi(fn, btn) {
    if (!window.LQAI.isConfigured()) { toast("Ajoute ta clé API dans « Plus » ⚙️"); return; }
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
  $("#ai-evolve").addEventListener("click", () => runEvolution(true));

  $("#ai-ask").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    const out = $("#ai-output");
    if (!window.LQAI.isConfigured()) {
      const fallbackQuestions = [
        "Qu'est-ce qui te démotive le plus en ce moment ?",
        "À quel moment de la journée es-tu le plus productif ?",
        "Quelle habitude voudrais-tu avoir dans 6 mois ?",
        "Qu'est-ce qui t'a déjà fait abandonner par le passé ?",
        "Quelle victoire te rendrait fier cette semaine ?"
      ];
      const j = state.profile.journal || [];
      const q = fallbackQuestions[j.length % fallbackQuestions.length];
      const a = prompt(q);
      if (a && a.trim()) {
        saveJournal(q, a.trim(), "");
        renderCoach();
        gainXp(15);
        toast("Noté dans mon carnet ! +15 XP 🎓", "xp");
      }
      return;
    }
    btn.disabled = true;
    $("#ai-loading").classList.remove("hidden");
    try {
      const q = await window.LQAI.askMe();
      $("#ai-loading").classList.add("hidden");
      out.textContent = q;
      out.classList.remove("hidden");
      const a = prompt(q);
      if (a && a.trim()) {
        const reaction = await window.LQAI.reactToAnswer(q, a.trim()).catch(() => "");
        saveJournal(q, a.trim(), reaction);
        out.textContent = `${q}\n\n→ Toi : « ${a.trim()} »\n\n${reaction}`;
        renderCoach();
        gainXp(15);
        toast("Le coach t'apprend à te connaître ! +15 XP", "xp");
      }
    } catch (err) {
      out.textContent = `⚠️ ${err.message}`;
      out.classList.remove("hidden");
    } finally {
      $("#ai-loading").classList.add("hidden");
      btn.disabled = false;
    }
  });

  function saveJournal(q, a, coach) {
    state.profile.journal = state.profile.journal || [];
    state.profile.journal.push({ q, a, coach, date: new Date().toISOString() });
    state.profile.journal = state.profile.journal.slice(-50);
    save();
  }

  /* ================= Réglages ================= */
  function loadProfileForm() {
    $("#profile-name").value = state.profile.name || "";
    $("#profile-time").value = String(state.profile.timePerDay || 60);
    makeChips($("#profile-focus"), FOCUS_AREAS, FOCUS_AREAS, state.profile.focusAreas || [], (v, on) => toggleInArray(state.profile.focusAreas, v, on));
    $("#profile-status").textContent = "";
  }
  $("#profile-save").addEventListener("click", () => {
    state.profile.name = $("#profile-name").value.trim();
    state.profile.timePerDay = Number($("#profile-time").value) || 60;
    save();
    renderHeader();
    $("#profile-status").textContent = "✅ Profil enregistré.";
  });

  const MODEL_HINTS = {
    "https://api.mistral.ai/v1/chat/completions": "mistral-small-latest",
    "https://api.openai.com/v1/chat/completions": "gpt-4o-mini",
    "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions": "gemini-2.0-flash",
    "https://openrouter.ai/api/v1/chat/completions": "google/gemini-2.0-flash-exp:free",
    "https://api.x.ai/v1/chat/completions": "grok-3-mini"
  };

  function maskKey(k) {
    return k.length > 10 ? `${k.slice(0, 5)}…${k.slice(-4)}` : "•••";
  }

  function renderKeys() {
    const ul = $("#keys-list");
    ul.innerHTML = "";
    const keys = state.settings.keys || [];
    keys.forEach((k, i) => {
      const li = document.createElement("li");
      li.innerHTML = `<div class="meta"><b>${escapeHtml(window.LQAI.providerName(k.endpoint))} · ${escapeHtml(k.model || "?")}</b>
        <span>${maskKey(k.apiKey || "")} · priorité ${i + 1}</span></div>`;
      const up = document.createElement("button");
      up.className = "icon-btn"; up.textContent = "⬆️"; up.title = "Monter en priorité";
      up.disabled = i === 0;
      up.addEventListener("click", () => {
        if (i === 0) return;
        const arr = state.settings.keys;
        [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
        save(); renderKeys();
      });
      const test = document.createElement("button");
      test.className = "icon-btn"; test.textContent = "🧪"; test.title = "Tester cette clé";
      test.addEventListener("click", async () => {
        test.textContent = "⏳";
        const r = await window.LQAI.testKey(k.id);
        test.textContent = "🧪";
        toast(r.ok ? `✅ ${r.label} : ${r.content}` : `⚠️ ${r.label} : ${r.error}`);
      });
      const del = document.createElement("button");
      del.className = "icon-btn"; del.textContent = "🗑️"; del.title = "Supprimer";
      del.addEventListener("click", () => {
        state.settings.keys = state.settings.keys.filter((x) => x.id !== k.id);
        save(); renderKeys(); renderCoach();
      });
      li.appendChild(up); li.appendChild(test); li.appendChild(del);
      ul.appendChild(li);
    });
    $("#keys-empty").classList.toggle("hidden", keys.length > 0);
  }

  $("#key-provider").addEventListener("change", () => {
    const ep = $("#key-provider").value;
    $("#key-custom-field").classList.toggle("hidden", ep !== "custom");
    if (MODEL_HINTS[ep]) $("#key-model").value = MODEL_HINTS[ep];
  });
  $("#key-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const provider = $("#key-provider").value;
    const endpoint = provider === "custom" ? $("#key-custom-endpoint").value.trim() : provider;
    const model = $("#key-model").value.trim() || MODEL_HINTS[provider] || "";
    const apiKey = $("#key-api").value.trim();
    if (!endpoint) { toast("Indique une URL d'API"); return; }
    if (!apiKey) { toast("Colle ta clé API !"); return; }
    if (state.settings.keys.some((k) => k.apiKey === apiKey)) { toast("Cette clé est déjà enregistrée"); return; }
    state.settings.keys.push({ id: S.uid(), endpoint, model, apiKey });
    save();
    $("#key-api").value = "";
    renderKeys(); renderCoach();
    $("#keys-status").textContent = `✅ ${window.LQAI.providerName(endpoint)} ajouté${model ? ` (modèle ${model})` : ""}.`;
    toast("Clé ajoutée ! 🔑");
  });
  $("#keys-test").addEventListener("click", async () => {
    $("#keys-status").textContent = "⏳ Test de la chaîne en cours…";
    const r = await window.LQAI.testChain();
    $("#keys-status").textContent = r.ok
      ? `✅ ${r.content} (via ${r.label})`
      : `⚠️ ${r.error}`;
  });
  $("#keys-clear").addEventListener("click", () => {
    if (!confirm("Effacer toutes les clés API enregistrées ?")) return;
    state.settings.keys = [];
    save();
    renderKeys(); renderCoach();
    $("#keys-status").textContent = "Toutes les clés ont été effacées.";
  });

  /* ================= Données ================= */
  function download(filename, text) {
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }
  $("#export-btn").addEventListener("click", () => {
    download(`lifequest-${todayKey()}.json`, S.exportJson());
    $("#data-status").textContent = "✅ Fichier exporté.";
  });
  $("#import-btn").addEventListener("click", () => $("#import-file").click());
  $("#import-file").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        S.importJson(reader.result);
        renderAll();
        $("#data-status").textContent = "✅ Données importées !";
      } catch { $("#data-status").textContent = "⚠️ Fichier invalide."; }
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
    showModal("🔗 Code de synchronisation", `Copie ce code et colle-le dans « Plus → Coller un code de sync » sur ton autre appareil :\n\n${S.syncCode()}`);
  });
  $("#modal-copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("#modal-body").textContent); toast("Copié ! 📋"); }
    catch { toast("Impossible de copier automatiquement"); }
  });
  $("#modal-close").addEventListener("click", () => $("#modal").classList.add("hidden"));

  $("#sync-paste").addEventListener("click", () => {
    const code = $("#sync-code-input").value;
    if (!code.trim()) { toast("Colle d'abord un code de sync"); return; }
    try {
      S.fromSyncCode(code);
      renderAll();
      toast("Données synchronisées ! 🔗");
    } catch { toast("Code invalide"); }
  });

  $("#reset-btn").addEventListener("click", () => {
    if (confirm("Tout effacer (XP, quêtes, objectifs, historique) ? Action irréversible.")) {
      S.reset();
      renderAll();
      startOnboarding();
    }
  });

  /* ================= PWA ================= */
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

  /* ================= Démarrage ================= */
  function renderAll() {
    renderHeader();
    renderToday();
    renderPlanning();
    renderGoals();
    renderManage();
    renderStats();
    renderCoach();
    renderTimerSelect();
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  fillIconSelect();
  renderAll();
  runRuleEvolution();
  if (!state.profile.onboarded) startOnboarding();
  goto("today");
})();
