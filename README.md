# ⚔️ LifeQuest — Ta vie, en jeu

Application web **PWA** (PC + mobile) qui transforme ta vie en jeu vidéo :
quêtes quotidiennes, minuteur d'activités, XP, niveaux, séries 🔥, stats —
et un **coach IA optionnel** branché sur ta propre clé API.

100 % local : aucune inscription, aucun serveur, tes données restent sur ton appareil.

---

## ✨ Fonctionnalités

- **Quêtes quotidiennes** : tes habitudes en cases à cocher, chacune rapporte des XP (10 à 50 selon la difficulté).
- **Activités suivies** : découpe ta journée en activités avec un **temps à passer** (ex. Sport 45 min, Lecture 30 min). Un minuteur enregistre ton temps réel.
- **Progression de jeu** : XP, niveaux (barre en haut), série de jours 🔥, pourcentage de la journée accomplie.
- **Stats** : XP des 14 derniers jours, total, répartition du temps par activité sur 7 jours.
- **Coach IA (optionnel)** : conseil du jour, suggestions de quêtes, bilan de semaine — fonctionne avec **Mistral AI**, **OpenAI** ou n'endpoint compatible OpenAI.
- **Hors ligne** : une fois installée, l'app marche sans connexion (service worker).

## 🚀 Lancer l'app

Aucun build nécessaire. Depuis le dossier :

```bash
# Option 1 — Python
python3 -m http.server 8080

# Option 2 — Node
npx serve .
```

Puis ouvrir **http://localhost:8080** sur ton PC.

### 📲 Installer sur mobile (et PC)

1. Sers l'app sur le réseau local : `python3 -m http.server 8080 --bind 0.0.0.0`
2. Sur ton téléphone, ouvre `http://<IP-de-ton-PC>:8080` (même Wi-Fi).
3. **Android (Chrome)** : menu ⋮ → *Ajouter à l'écran d'accueil*. Le bouton « 📲 Installer » apparaît aussi dans Réglages.
4. **iPhone (Safari)** : bouton Partager → *Sur l'écran d'accueil*.
5. **PC (Chrome/Edge)** : icône d'installation dans la barre d'adresse.

> En production, héberge le dossier sur n'importe quel hébergeur statique
> (GitHub Pages, Netlify, Cloudflare Pages…) pour un accès permanent en HTTPS —
> obligatoire pour l'installation PWA hors localhost.

## 🤖 Activer le coach IA

1. Dans **Réglages → Clé API** : choisis le fournisseur (Mistral, OpenAI, ou personnalisé compatible OpenAI).
2. Mets le **modèle** (ex. `mistral-small-latest`, `gpt-4o-mini`).
3. Colle ta **clé API** → 💾 Enregistrer → **Tester la connexion**.

Ta clé est stockée uniquement dans le `localStorage` de ton navigateur, jamais envoyée ailleurs que vers l'API choisie. Tu peux l'effacer à tout moment.

## 💾 Données & synchronisation PC ↔ mobile

Tout est stocké localement (aucun serveur). Trois façons de transférer :

- **Export/Import JSON** : Réglages → Exporter, envoie le fichier (mail, cloud…), puis Importer sur l'autre appareil.
- **Code de synchronisation** : Réglages → « 🔗 Code de sync » sur l'appareil A, copie le code, colle-le sur l'appareil B → « Appliquer le code collé ».
- L'app **remplace** les données de l'appareil B par celles du code : fais un export avant, par prudence.

> Une sync automatique P2P sans aucun serveur n'est pas techniquement possible
> dans un navigateur (WebRTC exige un serveur de signalisation). Si tu veux une
> vraie sync automatique plus tard, l'option la plus simple est d'héberger un
> petit serveur ou d'utiliser un backend temps réel.

## 🗂️ Structure

```
lifequest/
├── index.html            # Interface (5 onglets)
├── manifest.webmanifest  # Manifest PWA
├── sw.js                 # Service worker (hors ligne)
├── css/style.css         # Thème sombre "jeu vidéo"
├── js/
│   ├── store.js          # État, XP/niveaux/série, export/import, code de sync
│   ├── ai.js             # Coach IA (Mistral / OpenAI / compatible)
│   └── app.js            # UI, minuteur, stats, réglages
└── icons/                # Icônes PWA (SVG + PNG 192/512)
```

## 🛠️ Personnaliser

- **XP et niveaux** : `levelInfo()` dans `js/store.js` (premier niveau = 100 XP, +25 % par niveau).
- **Icônes de quêtes** : liste `HABIT_ICONS` dans `js/app.js`.
- **Prompt du coach** : `SYSTEM_PROMPT` dans `js/ai.js`.
