# ⚔️ LifeQuest v2 — Ta vie, en jeu

Application web **PWA** (PC + mobile) qui transforme ta vie en jeu vidéo :
planning hebdomadaire, **objectifs évolutifs**, quêtes quotidiennes, minuteur,
XP, niveaux, séries 🔥, check-in humeur/énergie — et un **coach IA** qui apprend
à te connaître et adapte la difficulté tout seul.

100 % local : aucune inscription, aucun serveur, tes données restent sur ton appareil.

---

## ✨ Nouveautés v2

- 🧭 **Onboarding** : 4 questions au premier lancement (prénom, domaines prioritaires, temps dispo, premier objectif) → l'app génère tes quêtes de départ.
- 📅 **Planning hebdomadaire** : chaque activité et quête a ses **jours d'activation** ; vue semaine avec charge par jour.
- 🏆 **Objectifs évolutifs** : progrès par petits pas, et **toutes les 7 jours la difficulté s'ajuste** (règles auto, ou propositions de l'IA que tu valides).
- 🧭 **Check-in quotidien** : humeur + énergie en 10 secondes (+5 XP) — le coach s'y adapte.
- 🎓 **Apprentissage** : le coach te pose des questions, garde tes réponses en mémoire et les réutilise.
- 🌟 **Journée parfaite** : tout coché + tout le temps fait = +50 XP bonus.
- ✨ **Design pro** : anneau de progression, animations de level-up, thème néon raffiné, layout desktop 2 colonnes.

## 🗺️ Les 6 onglets

| Onglet | Contenu |
|---|---|
| 🏠 Jour | Anneau de progression, check-in, quêtes, minuteur, temps par activité |
| 📅 Planning | Semaine type (7 jours) + charge par jour |
| 🎯 Objectifs | Objectifs évolutifs, activités avec jours, quêtes avec jours |
| 📊 Stats | XP, niveaux, série, humeur/énergie sur 7 jours, répartition du temps |
| 🤖 Coach | Conseil, quêtes suggérées, bilan, évolution IA, questions perso |
| ⚙️ Plus | Profil, clé API, export/import/sync, installation |

## 🚀 En ligne

L'app est publiée via **GitHub Pages** : ouvre le site, puis installe-la
(« Ajouter à l'écran d'accueil » sur mobile, icône d'installation sur PC).
Hors ligne une fois installée (service worker).

## 🚀 Lancer en local (dev)

```bash
python3 -m http.server 8080
# ou : npx serve .
```

Puis http://localhost:8080

## 🤖 Activer le coach IA (optionnel)

Onglet ⚙️ Plus → Fournisseur (Mistral, OpenAI, ou endpoint compatible OpenAI),
modèle, clé API → Enregistrer → Tester. La clé ne quitte jamais ton appareil.

Fonctions IA : conseil du jour, suggestions de quêtes, bilan de semaine,
**évolution des objectifs** (propositions JSON validées par toi), et
**« Apprends à me connaître »** (questions/réponses mémorisées).
Sans IA : tout fonctionne, avec calibration automatique par règles.

## 💾 Données & sync

Tout est local. Réglages → Export/Import JSON, ou « 🔗 Code de sync »
(code à copier-coller entre appareils).

## 🗂️ Structure

```
lifequest/
├── index.html            # Interface (6 onglets + onboarding + overlays)
├── manifest.webmanifest  # Manifest PWA
├── sw.js                 # Service worker (hors ligne, cache v2)
├── css/style.css         # Thème néon, responsive, animations
├── js/
│   ├── store.js          # État, migration v1→v2, XP/niveaux, objectifs, planning
│   ├── ai.js             # Coach IA : contexte enrichi, évolution, apprentissage
│   └── app.js            # UI, wizard, timer, stats, évolutions
└── icons/
```
