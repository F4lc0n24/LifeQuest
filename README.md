# ⚔️ LifeQuest v3.1 — Ton Life OS gamifié

Application web **PWA** (PC + mobile) qui transforme ta vie en jeu vidéo :
quêtes quotidiennes, planning hebdomadaire, **objectifs évolutifs**, **journal**,
**finance**, **santé**, **rêves**, **badges**, **heatmap d'activité**, sons,
confettis — et un **coach IA multi-clés** (bascule automatique) qui apprend
à te connaître.

100 % local : aucune inscription, aucun serveur, tes données restent sur ton appareil.

---

## ✨ Nouveautés v3.2

- 🎯 **Pass « Sharp Design »** : principes appris des skills [Sharp-design](https://github.com/ostaver/Sharp-design), [better-design](https://github.com/Moddingflow/better-design), [frontend-ai-skills](https://github.com/JustineBijuPaul/frontend-ai-skills) et [better-web-ui](https://github.com/aladicf/better-web-ui).
- 💡 **Lumière physique** (Arcadium) : plus de « lift » décoratif au survol — la lueur n'appartient qu'aux éléments actifs (XP, série, niveau).
- ⌨️ **Accessibilité clavier** : contour `focus-visible` sur tous les boutons, chips et onglets ; `aria-live` sur le chat et les toasts ; labels sur les boutons icônes.
- 📱 **Cibles tactiles ≥ 44px** sur la barre d'onglets ; `prefers-reduced-motion` coupe maintenant toutes les animations.
- 🔢 **Chiffres alignés** (tabular-nums) sur stats, série, niveau et finance ; micro-labels en petites capitales espacées façon borne d'arcade.
- 🗂️ **États vides travaillés** : bordure pointillée douce au lieu d'un simple texte grisé.

## ✨ Nouveautés v3.1

- 🎨 **Design premium** : police **Outfit**, dégradés animés (anneau du jour, titres, boutons), shimmer sur la barre d'XP, cartes en relief au survol, tabbar flottante en pilule, scrollbar custom.
- 🤖 **Coach IA conversationnel** : discute avec ton coach dans un vrai chat — les réponses s'affichent **mot à mot en streaming**, la **conversation est mémorisée** (60 messages) et le coach garde le fil entre tes sessions.
- 🔁 **Toujours multi-clés** : si une clé échoue, il passe automatiquement à la suivante (streaming, puis repli non-stream).
- ⚡ Chaque réponse du coach se termine par une **micro-mission** à faire dans les 2 h.

## ✨ Nouveautés v3

- 🧬 **Onglet Vie** : journal intime avec questions d'inspiration 🎲, recherche, séries d'écriture 🔥.
- 📋 **Bilan de semaine** : note /5, victoire, leçon (+50 XP).
- 💰 **Finance** : revenus, dépenses, solde du mois, budget mensuel avec barre d'alerte.
- 😴 **Santé** : sommeil, poids, hydratation (8 verres d'eau cliquables 💧), historique 7 jours.
- 😍 **Rêves** : ajoute tes grands rêves avec date cible et étapes cochables.
- 📝 **Notes rapides** : capture tes idées en un clin d'œil.
- 🏅 **12 badges** à débloquer (séries, niveaux, journal, finance, journée parfaite…).
- 🔥 **Heatmap d'activité** : 12 semaines d'XP, style GitHub.
- 🎵 **Sons** (WebAudio) : blip XP, fanfare de niveau, cloche de badge — coupables en un clic.
- 🎉 **Confettis** : level-up, journée parfaite, badge débloqué.
- 🌌 **Design aurora** : blobs animés, dégradés, 7 onglets.
- 🧠 **Portrait de ma vie** : le coach IA dresse ton portrait d'après toutes tes données.

## 🗺️ Les 7 onglets

| Onglet | Contenu |
|---|---|
| 🏠 Jour | Anneau de progression, check-in, quêtes, minuteur, hydratation |
| 📅 Semaine | Planning 7 jours, charge par jour, humeur de la semaine |
| 🎯 Buts | Objectifs évolutifs, activités avec jours, quêtes avec jours |
| 🧬 Vie | Journal, bilans, finance, santé, rêves, notes |
| 📊 Stats | XP, niveaux, badges, heatmap, graphiques 14 jours |
| 🤖 Coach | Conseil, quêtes, bilan, évolution IA, apprentissage, portrait |
| ⚙️ Plus | Profil, clés API multi-fournisseurs, sons, export/import/sync |

## 🚀 En ligne

L'app est publiée via **GitHub Pages** : ouvre le site, puis installe-la
(« Ajouter à l'écran d'accueil » sur mobile, icône d'installation sur PC).
Hors ligne une fois installée (service worker, cache v7).

## 🚀 Lancer en local (dev)

```bash
python3 -m http.server 8080
# ou : npx serve .
```

Puis http://localhost:8080

## 🤖 Activer le coach IA (optionnel)

Onglet ⚙️ Plus → ajoute **autant de clés que tu veux** (Gemini gratuit,
OpenRouter, Grok, Mistral, OpenAI ou endpoint personnalisé). Si une clé échoue,
l'app **bascule automatiquement sur la suivante**. Tu peux tester chaque clé 🧪
et changer leur priorité ⬆️. La clé ne quitte jamais ton appareil.

Fonctions IA : conseil du jour, suggestions de quêtes, bilan de semaine,
**évolution des objectifs** (propositions JSON validées par toi),
**« Apprends à me connaître »** (questions/réponses mémorisées) et
**portrait de ta vie**. Le contexte du coach inclut humeur, sommeil, eau,
finance, journal et rêves.
Sans IA : tout fonctionne, avec calibration automatique par règles.

## 💾 Données & sync

Tout est local. Réglages → Export/Import JSON, ou « 🔗 Code de sync »
(code à copier-coller entre appareils).

## 🗂️ Structure

```
lifequest/
├── index.html            # Interface (7 onglets + onboarding + modales)
├── manifest.webmanifest  # Manifest PWA
├── sw.js                 # Service worker (hors ligne, cache v7)
├── css/style.css         # Design aurora, responsive, animations
├── js/
│   ├── store.js          # État, migration v1→v3.1 (mémoire du coach), XP, badges, finance, journal
│   ├── ai.js             # Coach IA multi-clés (failover), streaming SSE, contexte enrichi
│   └── app.js            # UI complète : journal, finance, santé, sons, confettis…
└── icons/
```
