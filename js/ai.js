/* LifeQuest — coach IA optionnel (Mistral, OpenAI ou endpoint compatible) */
(function () {
  const SYSTEM_PROMPT = `Tu es "Coach", le mentor d'un joueur dans l'app LifeQuest : il gamifie sa vie.
Le joueur crée des quêtes quotidiennes (cases à cocher) et des activités chronométrées avec un objectif de temps.
Tu réponds TOUJOURS en français, de façon courte, motivante, concrète et un peu "gaming" (XP, quêtes, boss, niveaux).
Structure tes réponses avec des points ou de courts paragraphes. Pas de markdown lourd.`;

  function config() {
    const s = window.LQStore.state.settings;
    const endpoint = s.endpoint === "custom" ? (s.customEndpoint || "").trim() : s.endpoint;
    return { endpoint: endpoint || "", model: (s.model || "").trim(), apiKey: (s.apiKey || "").trim() };
  }

  function isConfigured() {
    const c = config();
    return Boolean(c.endpoint && c.apiKey && c.model);
  }

  function buildContext() {
    const st = window.LQStore.state;
    const info = window.LQStore.levelInfo();
    const today = window.LQStore.dayLog();
    const days = Object.keys(st.log).sort().slice(-7);
    const week = days.map((d) => {
      const e = st.log[d];
      const done = Object.values(e.habits || {}).filter(Boolean).length;
      const mins = Object.values(e.minutes || {}).reduce((a, b) => a + b, 0);
      return `${d}: ${done} quêtes réussies, ${mins} min, ${e.xp || 0} XP`;
    });
    return [
      `Niveau ${info.level} — ${st.xp} XP (${info.into}/${info.need} vers le niveau suivant). Série actuelle : ${window.LQStore.streak()} jours.`,
      `Quêtes quotidiennes : ${st.habits.map((h) => h.name).join(", ") || "aucune"}.`,
      `Activités suivies (objectif min/jour) : ${st.activities.map((a) => `${a.name} (${a.dailyMinutes} min)`).join(", ") || "aucune"}.`,
      `Aujourd'hui : ${Object.values(today.habits || {}).filter(Boolean).length} quêtes réussies, ` +
        `${Object.values(today.minutes || {}).reduce((a, b) => a + b, 0)} min loguées.`,
      `7 derniers jours :\n${week.join("\n") || "aucun historique"}`
    ].join("\n");
  }

  async function chat(userMessage) {
    const c = config();
    if (!c.endpoint || !c.apiKey) throw new Error("Configure ta clé API dans Réglages.");
    const res = await fetch(c.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${c.apiKey}`
      },
      body: JSON.stringify({
        model: c.model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `${userMessage}\n\n--- Données du joueur ---\n${buildContext()}` }
        ],
        temperature: 0.7,
        max_tokens: 600
      })
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Erreur API (${res.status}) : ${body.slice(0, 200)}`);
    }
    const data = await res.json();
    const content = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!content) throw new Error("Réponse inattendue de l'API.");
    return content.trim();
  }

  window.LQAI = {
    isConfigured, chat,
    advice: () => chat("Donne-moi un conseil de coach pour bien jouer ma journée aujourd'hui, en t'appuyant sur mes stats."),
    suggestQuests: () => chat("Propose-moi 3 nouvelles quêtes quotidiennes adaptées à mon profil, avec un niveau de difficulté et l'XP suggéré."),
    weeklyReview: () => chat("Fais-moi un bilan de ma semaine : points forts, points faibles, et un défi « boss de la semaine ».")
  };
})();
