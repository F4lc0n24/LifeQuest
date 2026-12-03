/* LifeQuest v2.3 — coach IA multi-clés avec bascule automatique */
(function () {
  const SYSTEM_PROMPT = `Tu es "Coach", le mentor d'un joueur dans LifeQuest, une app qui gamifie sa vie.
Tu connais son profil, son humeur, son énergie, ses objectifs et son historique.
Règles :
- Réponds TOUJOURS en français, de façon courte, concrète, motivante, avec un ton légèrement "gaming" (XP, quêtes, boss, niveaux).
- Tiens compte de son énergie et de son humeur récentes : s'il est fatigué, allège ; s'il est en forme, challenge.
- Adapte tes conseils à ses domaines prioritaires et à son temps disponible.
- Structure avec des points courts. Pas de markdown lourd.`;

  const PROVIDER_NAMES = {
    "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions": "Gemini",
    "https://openrouter.ai/api/v1/chat/completions": "OpenRouter",
    "https://api.x.ai/v1/chat/completions": "Grok",
    "https://api.mistral.ai/v1/chat/completions": "Mistral",
    "https://api.openai.com/v1/chat/completions": "OpenAI"
  };

  function providerName(endpoint) {
    return PROVIDER_NAMES[endpoint] || (endpoint || "").replace(/^https?:\/\//, "").split("/")[0] || "Perso";
  }

  function getKeys() {
    const keys = Array.isArray(window.LQStore.state.settings.keys) ? window.LQStore.state.settings.keys : [];
    return keys.filter((k) => k && k.endpoint && k.apiKey && k.model);
  }

  function isConfigured() {
    return getKeys().length > 0;
  }

  function buildContext() {
    const st = window.LQStore.state;
    const { dayLog, levelInfo, streak, scheduledToday, goalWeekProgress } = window.LQStore;
    const info = levelInfo();
    const today = dayLog();
    const p = st.profile;

    const days = Object.keys(st.log).sort().slice(-7);
    const week = days.map((d) => {
      const e = st.log[d];
      const done = Object.values(e.habits || {}).filter(Boolean).length;
      const mins = Object.values(e.minutes || {}).reduce((a, b) => a + b, 0);
      const me = e.mood != null ? `humeur ${e.mood}/5, énergie ${e.energy != null ? e.energy + "/5" : "?"}` : "pas de check-in";
      return `${d}: ${done} quêtes, ${mins} min, ${e.xp || 0} XP, ${me}`;
    });

    const checkins = days.filter((d) => st.log[d].mood != null)
      .map((d) => `${d}: humeur ${st.log[d].mood}/5, énergie ${st.log[d].energy || "?"}/5`);

    const goals = st.goals.map((g) =>
      `- ${g.emoji} ${g.title} : ${g.currentValue || 0}/${g.targetValue} ${g.unit} (${window.LQStore.goalPct(g)}%), cette semaine : ${goalWeekProgress(g)} ${g.unit}, cible hebdo : ${g.weeklyTarget || "?"} ${g.unit}${g.why ? `, pourquoi : ${g.why}` : ""}`
    ).join("\n") || "aucun";

    const todayPlan = scheduledToday(st.activities)
      .map((a) => `${a.name} (${a.dailyMinutes} min)`)
      .join(", ") || "rien de prévu";

    const jEntries = (st.journal || []).slice(-3)
      .map((j) => `${(j.date || "").slice(0, 10)}: ${j.type === "review" ? "[bilan hebdo] " : ""}${(j.text || "").slice(0, 160)}`)
      .join("\n") || "aucune";
    const month = window.LQStore.financeMonth();
    const inc = month.filter((t) => t.type === "income").reduce((a, t) => a + t.amount, 0);
    const exp = month.filter((t) => t.type === "expense").reduce((a, t) => a + t.amount, 0);
    const last7 = Object.keys(st.log).filter((d) => (new Date() - new Date(d)) / 86400000 <= 7);
    const avg = (f) => {
      const vals = last7.map((d) => st.log[d][f]).filter((v) => v != null);
      return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : "?";
    };
    const dreams = (st.dreams || []).map((d) => d.title).join(", ") || "aucun";

    return [
      `PROFIL : ${p.name || "joueur anonyme"}, rythme ${p.pace}, ${p.timePerDay} min/jour disponibles, domaines prioritaires : ${p.focusAreas.join(", ") || "non précisés"}.`,
      `Niveau ${info.level} — ${st.xp} XP. Série : ${streak()} jours.`,
      `PLANNING DU JOUR : ${todayPlan}.`,
      `OBJECTIFS EN COURS :\n${goals}`,
      `CHECK-INS RÉCENTS :\n${checkins.join("\n") || "aucun"}`,
      `7 DERNIERS JOURS :\n${week.join("\n") || "aucun historique"}`,
      `SANTÉ (moyennes 7j) : sommeil ${avg("sleep")} h, eau ${avg("water")} verres/jour.`,
      `FINANCE (ce mois) : revenus ${inc.toFixed(2)} €, dépenses ${exp.toFixed(2)} €, budget ${st.finance.budget || "non défini"} €.`,
      `JOURNAL RÉCENT :\n${jEntries}`,
      `RÊVES : ${dreams}.`,
      p.journal && p.journal.length
        ? `CE QUE TU AS DÉJÀ APPRIS SUR LUI :\n${p.journal.slice(-6).map((j) => `Q: ${j.q} → R: ${j.a}`).join("\n")}`
        : "TU NE CONNAIS PAS ENCORE GRAND-CHOSE DE LUI."
    ].join("\n\n");
  }

  async function callKey(key, userMessage, opts = {}) {
    const body = {
      model: key.model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `${userMessage}\n\n--- Données du joueur ---\n${buildContext()}` }
      ],
      temperature: 0.7
    };
    if (opts.maxTokens) body.max_tokens = opts.maxTokens;
    const res = await fetch(key.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${key.apiKey}` },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      throw new Error(`${res.status} — ${errBody.slice(0, 120)}`);
    }
    const data = await res.json();
    const content = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!content) throw new Error("réponse inattendue");
    return content.trim();
  }

  async function chatRaw(userMessage, opts = {}) {
    const keys = getKeys();
    if (!keys.length) throw new Error("Ajoute au moins une clé API dans l'onglet Plus.");
    const errors = [];
    for (const k of keys) {
      try {
        const content = await callKey(k, userMessage, opts);
        return { content, label: providerName(k.endpoint), model: k.model };
      } catch (err) {
        errors.push(`${providerName(k.endpoint)} (${k.model}) : ${err.message}`);
      }
    }
    throw new Error(`Toutes les clés ont échoué → ${errors.join(" | ")}`);
  }

  async function chat(userMessage, opts = {}) {
    const r = await chatRaw(userMessage, opts);
    return r.content;
  }

  async function testKey(keyId) {
    const k = window.LQStore.state.settings.keys.find((x) => x.id === keyId);
    if (!k) return { ok: false, error: "Clé introuvable" };
    try {
      const content = await callKey(k, "Réponds juste : « Connexion OK ! »");
      return { ok: true, label: providerName(k.endpoint), content };
    } catch (err) {
      return { ok: false, label: providerName(k.endpoint), error: err.message };
    }
  }

  async function testChain() {
    try {
      const r = await chatRaw("Réponds juste : « Connexion OK ! »");
      return { ok: true, label: r.label, content: r.content };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  function parseJsonLoose(text) {
    const match = text.match(/\[[\s\S]*\]/);
    if (!match) throw new Error("Réponse IA non exploitable");
    return JSON.parse(match[0]);
  }

  window.LQAI = {
    isConfigured, chat, chatRaw, testKey, testChain, providerName, getKeys,

    advice: () => chat("Donne-moi un conseil de coach pour bien jouer ma journée aujourd'hui, adapté à mon énergie et à mon planning."),

    suggestQuests: () => chat("Propose-moi 3 nouvelles quêtes quotidiennes adaptées à mon profil, avec difficulté et XP suggérés."),

    weeklyReview: () => chat("Fais-moi un bilan de ma semaine : points forts, points faibles, un défi « boss de la semaine »."),

    askMe: () => chat("Pose-moi UNE seule question personnelle (sur mes motivations, mes obstacles, mes habitudes ou mes envies) pour mieux me connaître. Pas de conseil, juste la question, courte."),

    evolveGoals: async function () {
      const st = window.LQStore.state;
      if (!st.goals.length && !st.activities.length) throw new Error("Crée d'abord des objectifs ou des activités.");
      const raw = await chat(
        `Analyse ma semaine et propose une évolution de la difficulté. Réponds UNIQUEMENT avec un tableau JSON (rien d'autre) :
[{"kind":"goal" ou "activity", "id":"<l'id exact>", "field":"weeklyTarget" (pour goal) ou "dailyMinutes" (pour activity), "newValue":<nombre entier>, "reason":"<raison courte en français, max 12 mots>"}]
Règles : si la cible hebdo est atteinte à 80%+ → augmente de 10-20%. Si en dessous de 40% → baisse de 15-25%. Sinon ne propose rien pour cet élément. Maximum 4 propositions, ordonnées par impact. Si tout va bien, tableau vide [].`,
        { maxTokens: 500 }
      );
      return parseJsonLoose(raw);
    },

    reactToAnswer: (question, answer) => chat(`Je viens de répondre à ta question "${question}" : "${answer}". En une ou deux phrases max, réagis et note ce que ça t'apprend sur moi.`),

    portrait: () => chat("Fais-moi le portrait de qui je suis en ce moment, d'après toutes mes données (habitudes, humeur, argent, santé, journal, rêves) : forces, angles morts, et une phrase de prophétie motivateuse si je continue comme ça.", { maxTokens: 700 })
  };
})();
