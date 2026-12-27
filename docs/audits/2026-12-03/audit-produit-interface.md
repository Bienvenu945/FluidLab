# Audit FLUIDLAB — critique honnête et plan de refonte « iOS »

**Date :** 3 décembre 2026
**Périmètre :** archive `FluidLab-main.zip` (React 19 + Vite + Tailwind 4 + PWA, API Gemini via `api/` et `server.ts`)

> **Ce que j'ai fait / pas fait (pour que tu saches quoi croire)**
> - **Lu en entier :** configuration (`package.json`, `vite.config.ts`, `vercel.json`, `tsconfig.json`, `index.html`), `App.tsx`, `AppShell.tsx`, tout le backend IA (`api/`, `server.ts`), le stockage (IndexedDB + début de `localStore.ts`), `tutorClient.ts`, le hook PWA, `MathFormula.tsx`, le solveur de frottement du moteur, le début du Dashboard, et les sections 8 à 10 de ton cahier des charges.
> - **Survolé par recherche de motifs (grep) :** les autres vues et bibliothèques (≈ 22 000 lignes TS/TSX au total).
> - **Non exécuté :** `tsc`, `vitest`, `vite build` (pas de `node_modules`, pas de réseau ici). **Aucune mesure** Lighthouse / poids de bundle, **aucune capture d'écran** : les remarques de design viennent du code (classes Tailwind), pas d'un rendu visuel.
> - Les notes ci-dessous sont des **jugements**, pas des mesures.

---

## 0. Verdict en 30 secondes

FLUIDLAB a un **vrai fond** : un moteur scientifique propre, traçable, séparé de l'interface, un tuteur IA bridé pour ne pas inventer de chiffres, du hors-ligne sérieux. C'est rare, et c'est ce qui compte le plus.

Mais **la forme dessert le fond**. L'interface ressemble à un tableau de bord d'administration générique : cartes blanches bordées partout, texte minuscule, navigation mobile par hamburger avec 12 boutons. Sur téléphone, c'est un site de bureau rétréci, pas une app. C'est exactement ce que tu veux corriger, et c'est corrigeable sans toucher au moteur.

| Axe | Note indicative | En une phrase |
|---|---|---|
| Moteur scientifique | 8/10 | Isolé, documenté, testé. Échantillon relu seulement : un solveur + la structure. |
| Architecture / code | 6,5/10 | Propre (0 `any`, 0 `@ts-ignore`) mais vues géantes et `strict` TypeScript absent. |
| Backend IA / sécurité | 5/10 | Bonnes bases, mais limites de débit et quota **en mémoire** = peu fiables sur Vercel. |
| Données locales | 5,5/10 | Marche, mais tout est ré-écrit à chaque modification, et les échecs sont silencieux. |
| Accessibilité | 5/10 | Quelques bons réflexes ; contrastes et cibles tactiles insuffisants. |
| **Design / mobile** | **4/10** | Lisible, cohérent, mais générique et non pensé pour le tactile. |
| PWA / SEO | 6/10 | PWA présente ; une seule balise `<title>` pour 12 pages. |

---

## 1. Ce qui est vraiment bon (à ne pas casser)

1. **Moteur physique séparé de l'UI** (`src/physics/`). Chaque résultat porte sa formule LaTeX, ses hypothèses, sa méthode numérique et ses références. `solveFrictionFactor` est continu aux raccords (Poiseuille → transition → Colebrook), initialisé par Swamee-Jain, et la zone de transition est **honnêtement étiquetée** « interpolation pédagogique ».
2. **Tuteur IA discipliné** : le prompt système interdit d'inventer mesures, courbes ou références, et impose de traiter le moteur comme source de vérité. Repli automatique sur une recherche locale (RAG) hors ligne.
3. **Hygiène de code** : 0 `any`, 0 `@ts-ignore`, 0 `console.log`, 0 `TODO` dans `src/`.
4. **KaTeX en `trust: false`** : les deux `dangerouslySetInnerHTML` ne sont pas une faille.
5. **Sécurité de base** : en-têtes + CSP dans `vercel.json`, entrées clampées côté serveur, limite de taille de corps, cache de réponses.
6. **Hors-ligne d'abord, sans compte** : IndexedDB + miroir localStorage, import/export de projets, PWA installable.
7. **Découpage** : 10 vues chargées à la demande (`lazy`), palette de commandes, `prefers-reduced-motion` respecté.
8. **Un vrai cahier des charges** (§8 demande déjà « navigation compréhensible sur mobile » et autorise le verre dépoli). La refonte iOS est cohérente avec ta propre spec.

---

## 2. Critique honnête

### 2.1 Design : propre, mais anonyme

- **Le « kit SaaS » au complet.** Même carte blanche + bordure fine + `rounded-lg/xl` (236 + 99 occurrences) sur tout, sans hiérarchie : une carte « hero » et une carte de détail ont le même poids.
- **Aucun relief ni matière** : 0 dégradé, 0 `backdrop-blur`, 17 `shadow-` seulement. Résultat plat, froid.
- **Aucun retour tactile** : 123 `hover:` mais **0 `active:`**. Sur téléphone, rien ne répond au doigt.
- **Tics de gabarit** : étiquettes en MAJUSCULES espacées (titres de groupes de la barre latérale, légendes de formules), chaînes séparées par des points médians (« Laboratoire numérique · Projet actif : … », pied de page), titres « MOT — fragment » (`FLUIDLAB — Poste d'ingénierie et d'expérimentation hydraulique`).
- **Textes trop petits** : 346 lignes en `text-xs` (12 px) et 72 lignes en 10–11 px. Le corps iOS est à 17 px.
- **Jargon dans les titres** : « Poste d'ingénierie », « Moteur autonome SI », « Banc 1D animé ». Un étudiant ne comprend pas d'emblée ce qu'il y trouve.
- **Pas de signature visuelle.** Rien ne dit « mécanique des fluides » au premier regard, alors que tu as un simulateur vivant sur le Dashboard (Re, f, v en direct) qui pourrait être ton élément mémorable.
- **Thème** : clair/sombre manuel uniquement, 0 `prefers-color-scheme` : l'app ignore le réglage du téléphone.

### 2.2 Mobile : un site de bureau rétréci

- **Navigation** : hamburger → grille de **12 boutons** (`AppShell.tsx`). Aucune barre d'onglets en bas, alors que c'est le geste n° 1 sur iOS/Android.
- **En-tête non collant** (pas de `sticky`) : on perd la navigation dès qu'on défile.
- **Aucune gestion des zones sûres** : `viewport-fit=cover` absent, 0 `env(safe-area-inset-*)`. Sur iPhone avec encoche ou barre d'accueil, le contenu peut passer dessous ou rester mal calé une fois installé.
- **Les champs de saisie vont faire zoomer Safari.** Les champs que j'ai ouverts (Calculs) sont en `text-sm` (14 px) ; aucun `text-base` près d'un champ dans tout le code. iOS Safari zoome automatiquement dès qu'un champ fait moins de 16 px. Sur 122 champs (`input/select/textarea`), c'est le défaut le plus visible sur iPhone. De plus `py-2` + 14 px ≈ 36 px de haut, sous les 44 px recommandés.
- **Clavier** : seulement 2 `inputMode` pour 28 `type="number"` + des champs texte ; 0 `autoComplete` / `enterKeyHint`. Le champ principal du calculateur est bien en `inputMode="decimal"`, les autres (ex. `calc-z1`) non.
- **Raccourci « Ctrl+K » affiché sur mobile** (bouton « Palette » du Dashboard) : sans clavier, c'est du bruit.
- **Toasts** rendus *dans* le flux en haut de `<main>` : si on a défilé, on ne les voit pas, et ils décalent le contenu.
- **`min-h-screen`** dans `AppShell` : sur iOS Safari, la hauteur bouge avec la barre d'adresse. Utiliser `min-h-dvh`.
- **Détection iOS du hook PWA** : `/iphone|ipad|ipod/` rate les iPad récents (iPadOS se déclare « Macintosh »).

### 2.3 Code et maintenabilité

- **Vues géantes** : `CalculatorView.tsx` 1 508 lignes, `PumpAnalysisView.tsx` 1 369, `TpReportsView.tsx` 1 089, `DatasetsView.tsx` 922. Impossibles à relire ou tester par morceaux.
- **`tsconfig.json` sans `"strict": true`.** Les contrôles de nullité sont désactivés : le « 0 `any` » est moins rassurant qu'il n'en a l'air. `experimentalDecorators` est un reste inutile.
- **`App.tsx` = objet-dieu** : ≈ 15 handlers qui réécrivent un seul `workspace`. Risque de désynchronisation : `workspace.calculations` **duplique** `project.calculations` (copié à la main à chaque changement de projet).
- **Routeur maison** (`pushState` + table de slugs) : OK pour l'instant, mais pas de page 404, pas d'état de sous-vue dans l'URL, aucun `document.title` mis à jour par section.
- **Suppressions sans confirmation ni annulation** : projet, calcul, relevé, jeu de données (`HistoryView` l.335/385/417, `DatasetsView` l.585). Seul « Tout effacer » a une double confirmation.
- **Zéro test d'interface.** Les 4 fichiers de tests (≈ 45 tests) ne couvrent que `physics/`. Ta spec (§10.2) exige navigation, formulaires, sauvegarde/rechargement, mobile : rien de tout ça n'est testé.
- **Pas de CI**, pas d'ESLint/Prettier (`lint` = `tsc --noEmit`).

### 2.4 Données locales

- **Tout l'espace de travail est sérialisé à chaque modification** : `JSON.stringify(state)` synchrone vers localStorage (limite ≈ 5 Mo, thread principal) **et** écriture IndexedDB, sans anti-rebond. IndexedDB rouvre une connexion à chaque sauvegarde.
- **Échecs silencieux** : `catch { /* Ignore quota errors */ }`. Si le quota saute, l'utilisateur croit que c'est sauvegardé.
- **Gonflement** : le logo PDF (`logoDataUrl`) et les jeux de données vivent dans le même objet que tout le reste.
- **Multi-onglets** : dernier écrit gagne, aucune synchro → perte de données possible.
- **Risque iOS à connaître** : Safari peut purger le stockage d'un site **non installé** après ≈ 7 jours sans visite. Pour des étudiants qui reviennent avant un TP, c'est réel. Les PWA ajoutées à l'écran d'accueil sont épargnées.
- **Écart avec la spec** : §9 prévoit Supabase/comptes ; le code est 100 % local. Rien de mal à ça, mais mets la spec à jour.

### 2.5 Backend IA et sécurité

- **Limite de débit et quota journalier en mémoire** (`Map` dans `_tutorCore.ts`). Sur Vercel (fonctions éphémères, plusieurs instances), chaque instance a ses propres compteurs : le plafond « 250/jour » **n'est pas un vrai plafond**. Risque : quota Gemini épuisé par un tiers, ou facture si la clé est liée à un compte payant.
- **Endpoint public sans aucune barrière** (pas de jeton, pas de captcha, pas de contrôle d'origine) qui appelle un LLM : c'est un proxy ouvert limité seulement par l'IP.
- **Le nom du modèle est codé en dur à 4 endroits** (`_tutorCore.ts` ×3, `tutorClient.ts` ×1). À passer en variable d'environnement.
- **Message d'erreur 403 destiné à AI Studio** (« Vérifiez … Settings > Secrets ») affiché à l'utilisateur final.
- **`history` fourni par le client** accepte des tours `model` fabriqués. Risque faible (limité à la session de l'utilisateur), à plafonner quand même.
- **`server.ts`** (Express) n'envoie ni CSP ni `X-Frame-Options` : les protections diffèrent selon l'hébergeur (Vercel vs Cloud Run).
- **`npm start` = `node server.ts`** : les imports sans extension (`'./api/_tutorCore'`) font échouer Node en ESM natif. **À vérifier** : probablement cassé hors `tsx`.
- **Fichiers publics inutiles** : `public/assets/aistudio/` expose ton cahier des charges (36 Ko) et un doublon du fichier de vérification Google.

### 2.6 Dépendances et build

- `name: "react-example"` dans `package.json`.
- Outils de build placés dans `dependencies` : `vite`, `vitest`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `vite-plugin-pwa`, `@types/katex`.
- **`motion` installé mais jamais importé** (0 usage). Dommage : c'est justement la bibliothèque qu'il te faut pour les animations « ressort » iOS.
- `autoprefixer` : aucun `postcss.config` dans l'archive, et Tailwind 4 gère les préfixes → inutile à priori.
- `import * as echarts from 'echarts'` (2 fichiers) charge **toute** la bibliothèque. Utilise `echarts/core` + les modules nécessaires.
- Pas de `manualChunks` ; `maximumFileSizeToCacheInBytes: 6 Mo` laisse penser que le bundle est lourd. À mesurer (voir §5).
- `devOptions.enabled: true` (PWA) : un service worker actif en dev provoque des caches périmés trompeurs.
- **Polices Google Fonts** (DM Sans + Outfit) : requête externe bloquante, rend le premier chargement hors ligne fragile, ajoute une dépendance tierce.

### 2.7 Accessibilité

Contrastes calculés (WCAG, seuil 4,5:1 pour du petit texte) :

| Combinaison utilisée | Ratio | Verdict |
|---|---|---|
| `text-slate-400` sur blanc (légendes, kbd, titres de groupes) | **2,56:1** | Échec |
| `text-slate-500` sur `slate-900` (mode sombre) | **3,75:1** | Échec |
| Texte blanc sur `sky-600` (bouton « Assistant IA ») | **4,10:1** | Échec |

Autres points : seulement 30 attributs `aria-` pour ≈ 22 000 lignes ; 1 seul `focus-visible` ; le guide d'installation iOS est une fenêtre modale **sans** `role="dialog"`, `aria-modal`, Échap ni piégeage du focus ; le bouton hamburger n'a pas `aria-expanded`.

### 2.8 SEO / PWA

- Une seule `<title>` / description pour 12 URL du sitemap : Google verra des pages quasi identiques. Mets à jour `document.title` à chaque section.
- `apple-mobile-web-app-status-bar-style="default"` et `background_color: #f8fafc` : l'écran de lancement ne suit pas le thème sombre.
- Pas de `shortcuts` ni de `screenshots` dans le manifeste (ce qui donne un aspect « installé » plus soigné).

---

## 3. Problèmes classés par priorité

| P | Problème | Où | Correctif | Effort |
|---|---|---|---|---|
| **P0** | Quota/limite de débit en mémoire | `api/_tutorCore.ts` | Stockage partagé (Upstash Redis / Vercel KV) + alerte de budget côté Google | ½ j |
| **P0** | Champs < 16 px → zoom iOS | partout (122 champs) | Règle CSS globale (§4.5-B) | 10 min |
| **P0** | Suppressions sans annulation | `HistoryView`, `DatasetsView`… | Toast « Annuler » (§4.5-D) | ½ j |
| **P0** | Échecs de sauvegarde silencieux | `localStore.ts`, `indexedDbStore.ts` | Toast d'erreur + indicateur « non sauvegardé » | 2 h |
| **P1** | `strict` TypeScript absent | `tsconfig.json` | `"strict": true`, corriger par vagues | 1–2 j |
| **P1** | Sauvegarde totale à chaque changement | `App.tsx`, `localStore.ts` | Anti-rebond (500 ms) + une connexion IDB réutilisée | 3 h |
| **P1** | Contrastes (3 cas ci-dessus) | CSS global | Jetons de couleur AA (§4.5-B) | 2 h |
| **P1** | Modèle Gemini codé en dur ; message « Secrets » | `_tutorCore.ts`, `tutorClient.ts` | `GEMINI_MODEL` en env ; message neutre | 30 min |
| **P1** | Navigation mobile | `AppShell.tsx` | Barre d'onglets (§4.5-C) | 1 j |
| **P2** | Vues géantes | 4 fichiers > 900 lignes | Découper : sélecteur / formulaire / résultat | 3–5 j |
| **P2** | Tests UI absents, pas de CI | — | Playwright (iPhone SE, Pixel) + GitHub Actions | 1–2 j |
| **P2** | Deps inutiles / mal rangées | `package.json` | Nettoyer, renommer, déplacer en `devDependencies` | 30 min |
| **P2** | ECharts complet ; polices externes | `ScientificChart.tsx`, `index.html` | `echarts/core` ; pile système | ½ j |
| **P2** | `<title>` unique ; `npm start` | `App.tsx`, `package.json` | Titre par section ; vérifier/corriger le script | 1 h |
| **P2** | Sync multi-onglets, `navigator.storage.persist()` | stockage | `BroadcastChannel` + rappel d'export | ½ j |

---

## 4. Refonte « iOS » : direction et plan

### 4.1 Ce que « iOS » veut dire ici (et ce que ça ne veut pas dire)

On reprend les **patterns d'interaction** (barre d'onglets, grands titres, listes groupées, feuilles modales, contrôles segmentés, barres translucides, mouvement à ressort, retour tactile) pas les logos ni les ressources d'Apple. La police SF et les SF Symbols ne sont pas redistribuables sur le web : on utilise la **pile système** (`-apple-system`) et **lucide** (déjà installé) avec un trait fin.

Un point de réalisme : si une partie de tes utilisateurs est sur **Android d'entrée de gamme** ou sur réseau lent, vérifie-le (statistiques d'usage, retours terrain). Dans ce cas : le flou (`backdrop-filter`) est coûteux, donc **limité à 2 surfaces** (barre du haut, barre d'onglets), avec repli en couleur pleine ; et l'allègement du bundle (§2.6) compte autant que le style.

### 4.2 Plan de design (jetons)

**Couleurs** (clair / sombre) :

| Rôle | Clair | Sombre |
|---|---|---|
| Fond groupé | `#F2F2F7` | `#000000` |
| Surface (lignes, cartes) | `#FFFFFF` | `#1C1C1E` |
| Texte | `#000000` | `#FFFFFF` |
| Teinte d'action | `#0066CC` (≈ 5,6:1 sur blanc) | `#0A84FF` |
| Eau (visualisations vivantes uniquement) | `#30B0C7` | `#40C8E0` |
| Alerte (cavitation, avertissements) | `#C93400` | `#FF9F0A` |

> Le bleu iOS classique `#007AFF` fait ≈ 4,0:1 sur blanc : il échoue pour du petit texte. D'où `#0066CC` pour les liens/boutons textuels. Pareil pour le gris secondaire d'Apple (opacité 0,6 ≈ 3,4:1) : monte à 0,72.

**Typographie** : une seule famille, la pile système. Échelle : grand titre 34/41 gras · titre 22 · intitulé 17 semi-gras · corps 17 · légende 13 · mini 11. Chiffres de résultats en `tabular-nums`. Les formules restent en KaTeX.

**Mise en page** :
- *Mobile* : une colonne, grand titre qui se réduit au défilement, **listes groupées** (lignes séparées par un filet de 0,5 px) à la place des piles de cartes bordées, barre d'onglets en bas.
- *Tablette/bureau* : barre latérale translucide à sélection arrondie, vue **maître-détail** (liste | contenu) pour Bibliothèque, Projets et Pompes.

**Le seul geste « spectaculaire » : le « débit vivant ».** Ton Dashboard calcule déjà Re, f et v en direct. Transforme-le en hero : une conduite animée dont la vitesse des particules suit *v*, et dont le motif change avec le régime (filets rectilignes en laminaire, agité en turbulent), pilotée par de gros curseurs. C'est la chose mémorable ; tout le reste reste calme. Animation figée si `prefers-reduced-motion`.

**Principes** : (1) la donnée d'abord (chiffre en grand, unité en secondaire) ; (2) un seul accent ; (3) séparateurs fins plutôt que bordure + ombre sur chaque carte ; (4) le mouvement répond à une action, il ne décore pas.

**Texte à réécrire** (phrases simples, majuscule en début de phrase seulement, plus de « MOT — fragment ») :

| Avant | Après |
|---|---|
| `FLUIDLAB — Poste d'ingénierie et d'expérimentation hydraulique` | Grand titre « Aujourd'hui » + sous-titre = nom du projet |
| « Banc 1D animé » | « Écoulement en direct » |
| « Moteur autonome SI » | « Fonctionne sans connexion » |
| « Bibliothèque & RAG » | « Bibliothèque » |
| « Réseaux maillés » | « Réseaux de conduites » |

### 4.3 Navigation cible

Barre d'onglets (mobile) : **Accueil · Calculs · Pompes · Apprendre · Plus**.
« Plus » ouvre une feuille avec : Données, Réseaux, Rapports, Projets, Assistant IA, Paramètres. L'Assistant garde aussi son entrée depuis les résultats (« Demander au tuteur », déjà présent).
Sur grand écran : on garde la barre latérale actuelle, mais sans la rangée de liens redondante dans l'en-tête.

### 4.4 Aujourd'hui → cible

| Élément | Aujourd'hui | Cible iOS |
|---|---|---|
| Navigation mobile | Hamburger + grille de 12 boutons | Barre d'onglets 5 entrées + feuille « Plus » |
| En-tête | Barre blanche non collante | Barre translucide collante + grand titre qui se réduit |
| Cartes | Bordure + `rounded` sur tout | Listes groupées arrondies (12–14 px) ; **une** carte hero |
| Formulaires | Champs bordés 14 px | Lignes « libellé / valeur », champs 17 px, unité en sélecteur |
| Onglets internes | Boutons | Contrôle segmenté |
| Modales | Boîte centrée, fond noir 50 % | Feuille du bas avec poignée, glisser pour fermer |
| Suppression | Directe | Glisser pour supprimer + toast « Annuler » |
| Toasts | Bandeau dans le flux | Capsule fixe sous la zone sûre, 6 s, bouton « Annuler » |
| Réglages | Boutons | Listes groupées + interrupteurs + pas-à-pas pour les décimales |
| Thème | Manuel | Auto (système) + clair + sombre |
| Retour tactile | `hover:` seulement | `:active` (réduit à 97 %), cibles ≥ 44 px |
| Polices | DM Sans + Outfit (Google) | Pile système, corps 17 px |
| Icônes | lucide 14–16 px | lucide 22–24 px, `strokeWidth={1.75}` |

### 4.5 Code prêt à coller

**A. `index.html` (balises `<head>`)**

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="color-scheme" content="light dark" />
<meta name="theme-color" content="#F2F2F7" media="(prefers-color-scheme: light)" />
<meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<!-- Supprimer les 3 <link> Google Fonts (preconnect ×2 + stylesheet) -->
```

Avec `black-translucent`, le contenu passe sous la barre d'état : l'en-tête **doit** ajouter `env(safe-area-inset-top)` (voir C). Mets aussi `background_color` du manifeste à `#F2F2F7`.

**B. `src/index.css` : jetons, verre, retour tactile, champs 16 px**

```css
@import "tailwindcss";
@import "katex/dist/katex.min.css";
@custom-variant dark (&:where(.dark, .dark *));

:root {
  --bg: #F2F2F7;
  --surface: #FFFFFF;
  --label: #000000;
  --label-2: rgb(60 60 67 / .72);       /* Apple: .6 (≈3,4:1) → .72 pour AA */
  --separator: rgb(60 60 67 / .29);
  --tint: #0066CC;
  --water: #30B0C7;
  --warn: #C93400;
}
:root.dark {
  --bg: #000000;
  --surface: #1C1C1E;
  --label: #FFFFFF;
  --label-2: rgb(235 235 245 / .6);
  --separator: rgb(84 84 88 / .6);
  --tint: #0A84FF;
  --water: #40C8E0;
  --warn: #FF9F0A;
}

@theme inline {
  --color-bg: var(--bg);
  --color-surface: var(--surface);
  --color-label: var(--label);
  --color-label-2: var(--label-2);
  --color-sep: var(--separator);
  --color-tint: var(--tint);
  --color-water: var(--water);
  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, "Segoe UI", Roboto, sans-serif;
  --font-display: -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif;
}

@layer base {
  html { -webkit-text-size-adjust: 100%; -webkit-tap-highlight-color: transparent; }
  body { background: var(--bg); color: var(--label); font: 17px/1.4 var(--font-sans); -webkit-font-smoothing: antialiased; }
  /* Évite le zoom automatique de Safari iOS sur les 122 champs */
  @media (pointer: coarse) { input, select, textarea { font-size: 16px !important; } }
}

/* Barres translucides : 2 surfaces maximum (en-tête + barre d'onglets) */
.glass {
  background: color-mix(in srgb, var(--surface) 72%, transparent);
  -webkit-backdrop-filter: saturate(180%) blur(20px);
  backdrop-filter: saturate(180%) blur(20px);
}
@supports not (backdrop-filter: blur(1px)) { .glass { background: var(--surface); } }
@media (prefers-reduced-transparency: reduce) { .glass { background: var(--surface); backdrop-filter: none; -webkit-backdrop-filter: none; } }

/* Retour tactile */
.press { transition: transform .2s cubic-bezier(.32,.72,0,1), opacity .2s; touch-action: manipulation; }
.press:active { transform: scale(.97); opacity: .86; }

/* Liste groupée */
.group-list { background: var(--surface); border-radius: 14px; overflow: hidden; }
.group-list > * + * { border-top: .5px solid var(--separator); }
```

Thème automatique (à mettre dans `App.tsx` à la place de l'effet actuel ; ajoute `'system'` au type `theme` de `FluidLabSettings`) :

```tsx
useEffect(() => {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const apply = () => {
    const t = workspace.settings.theme;               // 'system' | 'light' | 'dark'
    document.documentElement.classList.toggle('dark', t === 'dark' || (t === 'system' && mq.matches));
  };
  apply();
  mq.addEventListener('change', apply);
  return () => mq.removeEventListener('change', apply);
}, [workspace.settings.theme]);
```

**C. Barre d'onglets : `src/components/layout/TabBar.tsx`**

```tsx
import { Calculator, Compass, Ellipsis, Gauge, GraduationCap } from 'lucide-react';
import type { NavSectionId } from './AppShell';

const TABS = [
  { id: 'dashboard',  label: 'Accueil',   icon: Compass },
  { id: 'calculator', label: 'Calculs',   icon: Calculator },
  { id: 'pumps',      label: 'Pompes',    icon: Gauge },
  { id: 'exercises',  label: 'Apprendre', icon: GraduationCap },
] as const;

export function TabBar({ active, onNavigate, onOpenMore }: {
  active: NavSectionId;
  onNavigate: (id: NavSectionId) => void;
  onOpenMore: () => void;
}) {
  const item = 'press flex min-h-[49px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium';
  return (
    <nav
      aria-label="Navigation principale"
      className="glass no-print fixed inset-x-0 bottom-0 z-40 border-t border-sep pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {TABS.map(({ id, label, icon: Icon }) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={active === id ? 'page' : undefined}
              className={`${item} w-full ${active === id ? 'text-tint' : 'text-label-2'}`}
            >
              <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
              {label}
            </button>
          </li>
        ))}
        <li>
          <button type="button" onClick={onOpenMore} className={`${item} w-full text-label-2`}>
            <Ellipsis className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            Plus
          </button>
        </li>
      </ul>
    </nav>
  );
}
```

Dans `AppShell` : afficher `<TabBar />`, retirer le hamburger sur mobile, mettre `min-h-dvh` à la place de `min-h-screen`, ajouter `pb-[calc(49px+env(safe-area-inset-bottom)+16px)] lg:pb-8` à `<main>`, et rendre l'en-tête `sticky top-0 z-30 glass pt-[env(safe-area-inset-top)]`. La feuille « Plus » reprend la liste `ALL_NAV_ITEMS` déjà définie, en `group-list`.

**D. Toast fixe + « Annuler » (suppressions réversibles)**

```tsx
// AppShell.tsx : remplace le bandeau dans <main>
{toast && (
  <div role="status" aria-live="polite"
    className="glass no-print fixed inset-x-4 top-[calc(env(safe-area-inset-top)+8px)] z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-sep px-4 py-3 shadow-lg">
    <span className="flex-1 text-[15px] text-label">{toast.message}</span>
    {toast.onUndo && (
      <button type="button" onClick={toast.onUndo} className="press text-[15px] font-semibold text-tint">Annuler</button>
    )}
  </div>
)}
```

```ts
// ToastNotice : ajouter  onUndo?: () => void   (et passer le délai de 4,5 s à 6 s si onUndo)
// App.tsx : exemple pour les jeux de données
const handleDeleteDataset = (id: string) => {
  const removed = activeProject.datasets.find((d) => d.id === id);
  setWorkspace((prev) => updateActiveProjectInState(prev, (p) => ({
    ...p, datasets: p.datasets.filter((d) => d.id !== id),
  })));
  showToast('info', 'Jeu de données supprimé', removed ? { onUndo: () => handleSaveDataset(removed) } : undefined);
};
```

Applique le même schéma aux projets, calculs et relevés. (`showToast` doit accepter un 3ᵉ argument optionnel.)

**E. Limite de débit partagée côté serveur (P0)**

```ts
// api/_tutorCore.ts : remplace les Map en mémoire
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const redis = Redis.fromEnv();
const perMinute = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(10, '1 m'), prefix: 'tutor:min' });

// dans processTutorRequest, avant l'appel Gemini :
const { success } = await perMinute.limit(params.clientIp);
if (!success) { /* renvoyer le 429 existant */ }
const day = new Date().toISOString().slice(0, 10);
const used = await redis.incr(`tutor:day:${day}`);
await redis.expire(`tutor:day:${day}`, 90_000);
if (used > DAILY_FREE_TIER_CAP) { /* renvoyer le 429 « budget quotidien » */ }
```

Ajoute en plus une alerte de budget / un plafond de quota sur la clé côté Google, quoi que fasse le code.

### 4.6 Pièges à éviter

- **Ne pas empiler le verre partout** : coûteux sur appareils modestes, et nuit au contraste (§8.1 de ta spec le dit déjà).
- **Ne pas simuler une fausse app native** (fausse barre d'état, faux bouton retour système).
- **Ne pas animer chaque section au chargement** : une animation d'entrée au maximum (le « débit vivant »), le reste répond au doigt.
- **Haptique** : `navigator.vibrate` n'existe pas sur iOS Safari. Safari 17.4+ propose `<input type="checkbox" switch>` (interrupteur natif, retour haptique) : à tester pour les Réglages.
- **Ne pas redessiner 12 vues d'un coup** : commence par Calculs (écran le plus utilisé), puis Accueil, puis Pompes.

---

## 5. Feuille de route

| Étape | Contenu | Durée indicative |
|---|---|---|
| **0. Correctifs bloquants** | Quota partagé (E), échecs de sauvegarde visibles, suppression réversible (D), `GEMINI_MODEL`, message 403, `package.json` nettoyé | 1–2 j |
| **1. Gains rapides visuels** | A + B (viewport, jetons, pile système, champs 16 px, `.press`, thème auto, contrastes), toast fixe, en-tête collant | 1–2 j |
| **2. Coque iOS** | `TabBar`, feuille « Plus », grands titres, composants `BottomSheet`, `Segmented`, `GroupList` / `Row` | 3–5 j |
| **3. Écrans** | Calculs (découper les 1 508 lignes), Accueil avec « débit vivant » (avec `motion`, déjà installé), Pompes, Bibliothèque en maître-détail | 1–2 sem. |
| **4. Qualité** | `"strict": true`, Playwright (iPhone SE 375 px, Pixel), axe-core, Lighthouse, CI GitHub Actions | 2–3 j |

Les durées sont des ordres de grandeur pour un développeur seul ; ajuste selon ton rythme.

### Définition de « terminé » (à vérifier sur un vrai téléphone)

- [ ] Aucun zoom automatique en touchant un champ (iPhone).
- [ ] Toute action tactile ≥ 44 × 44 px ; état `:active` visible.
- [ ] Rien ne passe sous l'encoche ni la barre d'accueil (mode installé et Safari).
- [ ] Contraste ≥ 4,5:1 (petit texte) en clair **et** en sombre, vérifié par un outil.
- [ ] Toute suppression est annulable pendant 6 s.
- [ ] Mode sombre qui suit le réglage du téléphone.
- [ ] Lighthouse mobile : Performance, Accessibilité, PWA ≥ 90 ; poids du bundle initial mesuré **avant/après**.
- [ ] Navigation entière faisable au pouce, sans menu hamburger.
- [ ] `prefers-reduced-motion` : plus aucune animation continue.

---

## 6. À confirmer de ton côté

1. **Qui sont tes utilisateurs réels** (iPhone / Android / PC, réseau) ? Ça dicte le budget de flou et d'animations.
2. **`npm start` fonctionne-t-il en production** hors Vercel ? (Je pense que non, sans l'avoir exécuté.)
3. **Poids réel du bundle** : lance `npx vite-bundle-visualizer` ; je soupçonne ECharts complet + jsPDF + lecteur Excel.
4. **Utilises-tu Cloud Run / AI Studio en plus de Vercel ?** Si non, `server.ts` peut être réservé au développement.

Si tu veux, la prochaine étape logique est de me demander l'étape 1 (jetons + `TabBar` + champs) appliquée directement sur ton code.
