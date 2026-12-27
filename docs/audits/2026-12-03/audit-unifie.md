# FluidLab — Audit unifié et plan de solutions

**Version 3.1 · 27 décembre 2026**
Ce document remplace l’audit préliminaire (v1.0) et l’audit indépendant (v2). Votre projet n’a pas été modifié : tout ce qui suit est à appliquer.

---

## 1. Synthèse

FluidLab a une base solide et ne demande pas de réécriture. Il n’est pas encore prêt pour un usage d’ingénierie : les données peuvent être écrasées et certains résultats sont faux ou incohérents.

**Décisions retenues**

- FluidLab devient une **application web uniquement** (PWA installable et hors ligne). Capacitor est retiré.
- Les images passent en **WebP redimensionné**, sans doublons.
- Interface **ultra minimaliste** : l’accueil reprend les couleurs des modules, avec un seul élément visuel distinctif.

**Ordre d’exécution**

| Lot | Contenu | Gravité |
|---|---|---|
| 1 | Données, NPSH, saisies invalides | Critique |
| 2 | Turbines, politique de sécurité 3D, fichiers exposés | Haute |
| 3 | Retrait de Capacitor, images, chaîne de livraison | Haute |
| 4 | Interface et accessibilité | Moyenne à haute |

---

## 2. Base de l’audit

| Contrôle sur le projet actuel | Résultat |
|---|---|
| `bun install --frozen-lockfile` | Échec : `bun.lock` indique esbuild ^0.25.0, `package.json` ^0.28.0 |
| `tsc --noEmit` | Réussi (après `bun install`) |
| `vitest run` | 93 tests réussis, 15 fichiers |
| `vite build` | Réussi, fichiers de plus de 500 Ko signalés |
| `playwright test` | 2 réussis, 1 en échec |
| `bun audit` | 25 vulnérabilités (21 hautes, 4 modérées) |

Les parcours ont été faits dans Chromium (rendu logiciel) sur le build local avec les en-têtes de `vercel.json`. Le site déployé n’a pas été inspecté.

---

## 3. Lot 1 — Fiabilité (critique)

### 3.1 Les données illisibles sont écrasées

**Preuve (reproduite).** Un JSON tronqué dans `fluidlab_workspace_v2` est remplacé par un espace vide au rechargement, sans message. Au-delà de 4,5 millions de caractères, le code (`localStore.ts`) ignore aussi la lecture.

**Solution.** Distinguer « vide » et « illisible », et ne jamais écrire sur une donnée illisible.

```ts
type LoadResult =
  | { status: 'ok'; state: FluidLabState }
  | { status: 'empty' }
  | { status: 'corrupted'; raw: string };
```

En cas de `corrupted` : copier la chaîne sous une clé de secours, suspendre la sauvegarde automatique, proposer son téléchargement. Ensuite, migrer l’espace de travail vers IndexedDB : l’accueil l’annonce déjà, mais seuls les modèles 3D y sont.

**Terminé quand** un test charge un JSON corrompu et retrouve la chaîne intacte.

### 3.2 La marge de cavitation peut être surestimée

**Preuve (exécutée).** `pumps.ts` (lignes 899 et 920) multiplie le NPSHr par (D₂/D₁)². Un rognage de 250 à 212,5 mm fait passer le NPSHr de 6,00 à 4,33 m, sans avertissement. Or le NPSHr dépend surtout de l’entrée de roue, que le rognage extérieur ne modifie pas.

**Solution.**

```ts
const npshScale = Math.pow(nRatio, 2); // le rognage de D2 ne réduit pas le NPSHr
if (dRatio < 1) warnings.push('NPSHr après rognage : à confirmer par la courbe constructeur.');
```

Dans `calculateNpshaTool`, refuser aussi un NPSHr invalide : « abc » ou « -3 » sont aujourd’hui ignorés et le résultat affiche une aspiration positive.

**Terminé quand**, à vitesse constante, rogner ne diminue jamais le NPSHr.

### 3.3 Des saisies invalides sont remplacées en silence

**Preuve.**

- Une masse volumique de -850 est remplacée par 998,2 (`engine.ts`, ligne 158).
- Dans Réseaux, un diamètre de -200 devient 10 mm ; un champ effacé devient 20 mm.
- Environ 110 lignes de `src/features` suivent le motif `Number(...) || valeur` (toutes ne sont pas dangereuses).
- Une pression de vapeur effacée devient 0, ce qui surestime le NPSHa.

**Solution.** Un seul composant de saisie numérique pour toute l’application :

- il conserve le texte tapé, virgule comprise ;
- il affiche l’erreur sous le champ, avec l’unité et la plage admise ;
- il suspend le calcul tant qu’un champ est invalide ;
- toute valeur par défaut est visible et étiquetée.

**Terminé quand** vide, négatif et texte produisent une erreur, jamais un résultat.

---

## 4. Lot 2 — Crédibilité et sécurité

### 4.1 Turbines : puissance et triangles des vitesses se contredisent

La puissance d’Euler doit égaler ρ·g·Q·H_Euler. Avec les réglages par défaut :

| Turbine | Affichée | Recalculée | Écart |
|---|---|---|---|
| Pelton | 4 438 kW | 4 463 kW | +0,6 % |
| Kaplan | 4 240 kW | 3 723 kW | -12 % |
| Francis | 14 421 kW | 10 919 kW | -24 % |
| Francis, ouverture 40 % | 4 116 kW | 2 405 kW | -42 % |

**Cause.** La puissance vient d’un rendement empirique, les triangles de coefficients séparés (`turbines.ts`).

**Solution.** Calculer les triangles, en déduire H_Euler, puis la puissance, à partir d’un modèle unique. En attendant, afficher « Modèle illustratif, non prédictif ». Les chutes hors domaine doivent produire une erreur : -50 m est aujourd’hui ramené à 2 m.

**Terminé quand** un test impose moins de 1 % d’écart sur toute la plage.

### 4.2 La politique de sécurité casse une partie de la 3D

**Preuve (reproduite).** WebAssembly, les workers `blob:` et les lectures `blob:` sont bloqués. Un `.glb` texturé perd sa texture. Les `.glb` compressés Draco ou Meshopt échouent probablement (non testé).

**Solution** dans `vercel.json` (vérifiée pour la texture et l’erreur WebAssembly) :

```text
script-src 'self' 'wasm-unsafe-eval';
connect-src 'self' blob:;
worker-src 'self' blob:;
```

Ne pas ajouter `'unsafe-eval'`.

### 4.3 Des documents internes sont publiés avec le site

**Preuve.** Le build contient dans `assets/aistudio/` deux anciens audits, un cahier des charges et une feuille de route en `.md`, accessibles à qui connaît l’adresse.

**Solution.** Les déplacer dans `docs/`, hors de `public/`.

La bibliothèque pointe aussi vers trois PDF (cours, Landau, Grévesse) absents de l’archive : ces liens sont à vérifier. Avant de les publier, assurez-vous d’avoir le droit de diffuser ces ouvrages.

---

## 5. Lot 3 — Application web, images et livraison

Les gains ci-dessous ont été **mesurés sur une copie d’essai** : typage, 93 tests et build réussis. Le rendu visuel n’y a pas été contrôlé.

| Mesure | Actuel | Après |
|---|---|---|
| Dossier `public/` | 11 Mo | 3,5 Mo |
| Dossier `src/` | 7,3 Mo | 2,6 Mo |
| Build `dist/` | 23 Mo | 11 Mo |
| Cache hors ligne initial | 20,5 Mo (160 fichiers) | 5,9 Mo (132 fichiers) |
| Vulnérabilités | 25 | 3 modérées |

### 5.1 Retirer Capacitor

1. Supprimer `capacitor.config.ts` et `.github/workflows/capacitor-build.yml`.
2. Retirer de `package.json` les quatre paquets `@capacitor/*` et les scripts `cap:*`.
3. Régénérer `bun.lock` avec `bun install`.
4. Conserver la PWA (`vite-plugin-pwa`) : elle assure l’installation et le hors-ligne.

L’ancien workflow assurait aussi le contrôle du code. Il faut le remplacer, par exemple par `.github/workflows/ci.yml` :

```yaml
name: CI web
on: [push, pull_request]
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2
      - run: bun install --frozen-lockfile
      - run: bun run lint
      - run: bun run test
      - run: bun run build
```

**Conséquence à accepter :** plus d’APK ni de version iOS.

### 5.2 Optimiser les images

| Cible | Action | Gain mesuré |
|---|---|---|
| Galerie (`public/assets/gallery`) | WebP, largeur 960 px, qualité 78 | 8,2 Mo → 2,4 Mo |
| Logo PNG 1254 px | WebP 256 px, favicon 64 px, icône Apple 180 px | 1,8 Mo → 89 Ko au total |
| `src/assets/images` | Supprimer : six doublons non référencés | 4,9 Mo |

Changements associés :

- remplacer `.jpg` par `.webp` dans `realEquipmentGallery.ts` ;
- pointer le logo vers `assets/brand/logo.webp` (quatre composants et `index.html`) ;
- retirer de `vite.config.ts` le plugin `copy-unbundled-src-assets` ;
- ajouter `webp` aux motifs du cache, en exclure la galerie et `og-image.jpg`, et mettre la galerie en cache à la première consultation ;
- garder `og-image.jpg` en JPEG pour les réseaux sociaux.

**Compromis :** une photo de galerie jamais consultée ne sera pas disponible hors ligne.

**Terminé quand** la galerie et le logo s’affichent sur ordinateur et mobile, en ligne puis hors ligne.

### 5.3 Nettoyer le reste

- Retirer `@google/genai` (jamais importée) et les variables Gemini de `.env.example`.
- Renommer le paquet `react-example` en `fluidlab` et fixer une version.
- Corriger le test E2E : il cherche « Langue active », le champ s’appelle « Langue de l’interface ». L’ajouter ensuite à la CI.

---

## 6. Lot 4 — Interface épurée et ultra minimaliste

### Diagnostic

Les modules Calculs et Réseaux sont réussis : formules, unités, hypothèses, limites. L’accueil a ses propres couleurs (fond sombre, orange, cyan) et ressemble à une page de présentation. **Les modules deviennent la référence.**

### Couleurs communes à tous les écrans

| Rôle | Clair | Sombre |
|---|---|---|
| Fond | `#F2F2F7` | `#000000` |
| Surface | `#FFFFFF` | `#1C1C1E` |
| Texte | `#0F172A` | `#F8FAFC` |
| Accent unique | `#0066CC` | `#40C8E0` |

Ces valeurs sont déjà définies dans `src/index.css`. L’accueil doit utiliser les variables (`--bg`, `--surface`, `--label`, `--tint`) au lieu de couleurs écrites en dur. Orange et rouge restent réservés aux alertes. Clair par défaut.

### Nouvel accueil

Maquette : [FluidLab — Accueil minimaliste](https://claude.ai/artifact/BBSiTTdYRX9KtuUoFxYigb) (thème clair, format ordinateur).

1. **En-tête** : nom et quatre liens (Calculs, Machines, Laboratoire, Ressources).
2. **Signature** : des lignes de courant fines autour d’un cylindre, en SVG, sans image.
3. **Une question** : « Que voulez-vous calculer ? », suivie de la recherche.
4. **Cinq raccourcis** en texte simple.
5. **Reprendre** : trois travaux récents, avec leur résultat.

Retirés de l’accueil : grand logo, slogan, cartes à icônes, gros chiffres, galerie (déplacée dans Ressources).

### Règles

| Élément | Règle |
|---|---|
| Typographie | Une police, chiffres tabulaires, 12 px minimum |
| Surfaces | Bordures fines, sans halo ni verre dépoli |
| Animation | Réservée aux phénomènes physiques et aux changements d’état |

**Terminé quand** l’accueil et les modules partagent les mêmes variables de couleur, en clair comme en sombre, et que la recherche est visible sans défiler sur ordinateur et mobile.

**Reste à dessiner :** le thème sombre, l’écran mobile, et l’état sans travail récent (une invitation à lancer un premier calcul).

### Corrections

| Constat | Solution |
|---|---|
| Barre inférieure visible sur ordinateur, en plus de deux menus | La réserver au mobile (`AppShell.tsx`, ligne 682) |
| Accueil de 5 906 px (ordinateur) et 15 363 px (mobile) | Accueil minimaliste ci-dessus |
| Libellés tronqués sur les cartes | Cartes remplacées par des liens texte |
| Bandeau de confidentialité sur la navigation mobile | Le placer au-dessus de la barre |
| Champs sans nom accessible : Réseaux 44/44, Rapports 14/15, Projets 4/4 | Associer chaque libellé |
| Texte sous 12 px (environ 250 éléments dans Turbines) | Appliquer la charte |
| Curseur personnalisé, boutons magnétiques, halos | Supprimer |
| `DashboardView.tsx` de 1 130 lignes | Un composant par bloc |

---

## 7. Ce qui fonctionne et doit être préservé

- **Colebrook–White** : écart maximal de 9 × 10⁻¹¹ avec une résolution indépendante, sur 25 cas.
- **Hardy–Cross** : les deux réseaux fournis convergent, masse conservée.
- **Traçabilité** : conversions SI, substitutions, hypothèses.
- **Hors-ligne** : Calculs, Turbines et Réseaux se rechargent sans connexion.
- **Modules** actuels et vues 3D.

Points mineurs : le « mCE » a deux définitions (998,2 × 9,81 et 9 806,65 Pa) ; `normalizeUnitToken('mPa')` renvoie `MPa` (lu dans le code) ; le solveur de réseaux n’accepte qu’un nœud à charge imposée.

---

## 8. Non vérifié

- Compresseurs, pompes volumétriques et axiales.
- Références bibliographiques et pages citées.
- Contraste, navigation clavier complète, appareils réels.
- Performances WebGL avec une carte graphique.
- Site déployé sur Vercel.
