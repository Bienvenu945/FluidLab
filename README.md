# FLUIDLAB

**Laboratoire numérique de mécanique des fluides et des machines hydrauliques et thermiques.**

FLUIDLAB est une application scientifique en français destinée aux étudiants, enseignants et praticiens qui souhaitent calculer, explorer et documenter des phénomènes de mécanique des fluides. Elle réunit des calculateurs fondés sur les unités SI, des outils d'analyse de machines, des visualisations 2D/3D et des supports pédagogiques dans une application web installable (PWA).

- **Application en ligne :** https://fluid-lab-lemon.vercel.app
- **Dépôt :** https://github.com/Bienvenu945/FluidLab
- **Branche principale :** `main`
- **Langue par défaut :** français (anglais technique également disponible)

---

## Sommaire

- [Objectifs](#objectifs)
- [Fonctionnalités](#fonctionnalités)
- [Technologies](#technologies)
- [Architecture du dépôt](#architecture-du-dépôt)
- [Installation et démarrage](#installation-et-démarrage)
- [Scripts disponibles](#scripts-disponibles)
- [Tests et qualité](#tests-et-qualité)
- [Fonctionnement hors ligne et données](#fonctionnement-hors-ligne-et-données)
- [Documentation technique](#documentation-technique)
- [Limites et précautions scientifiques](#limites-et-précautions-scientifiques)
- [État du projet](#état-du-projet)
- [Contribution](#contribution)
- [Équipe](#équipe)

## Objectifs

FLUIDLAB cherche à rendre les outils de mécanique des fluides et d'étude des machines plus accessibles, tout en conservant une démarche d'ingénierie :

1. expliciter les grandeurs, unités, hypothèses et méthodes utilisées ;
2. séparer les calculs scientifiques de leur présentation graphique ;
3. conserver les projets et résultats localement ;
4. relier les modèles physiques aux visualisations et aux exercices ;
5. permettre la production de données et de rapports réutilisables.

La version présente dans ce dépôt est une **application web React/PWA**. Une application desktop native (par exemple avec Tauri) n'est pas actuellement déclarée dans la configuration du projet.

## Fonctionnalités

Les fonctionnalités ci-dessous sont répertoriées dans le code et dans l'état technique du dépôt. Leur présence dans le projet ne signifie pas que chaque parcours a été validé sur tous les appareils.

### Calculs et mécanique des fluides

- Calculateurs de géométrie de conduite, débit, vitesse et masse volumique.
- Hydrostatique, équation de Bernoulli et nombre de Reynolds.
- Pertes de charge régulières (Darcy–Weisbach) et facteur de frottement (Colebrook–White).
- Venturi, tube de Pitot, diaphragme et instruments de mesure.
- Conduites en parallèle et résolution de réseaux maillés par Hardy–Cross.
- Calculs liés aux pompes volumétriques et à la cavitation (NPSH).

Les calculs sont organisés autour des unités SI et de fonctions dédiées dans `src/physics/`.

### Machines hydrauliques et thermiques

- **Pompes :** exploitation de points de fonctionnement, ajustement de courbes, point de fonctionnement, lois d'affinité, associations série/parallèle et analyse de cavitation.
- **Turbines :** modèles Pelton, Francis et Kaplan, ainsi que des modèles de micro-hydraulique Turgo et Michell–Banki.
- **Compresseurs :** modèles à piston, à vis et centrifuges, avec indicateurs thermodynamiques et diagrammes associés.

### Visualisation et apprentissage

- Graphiques scientifiques 2D avec ECharts ; les composants de visualisation 3D sont conservés dans le dépôt, mais leurs panneaux affichent actuellement le statut « En cours de développement ». 
- Catalogue, modèles et composants de machines 3D conservés pour une remise en service ultérieure ; l'affichage interactif n'est pas annoncé comme opérationnel dans la version actuelle.
- Laboratoire virtuel, scénarios de travaux pratiques et exercices.
- Bibliothèque de formules, ressources et aide intégrée.
- Historique des calculs et jeux de données.

### Données, import et rapports

- Import de jeux de mesures CSV et XLSX.
- Export de données et de nomenclatures (BOM) en CSV/XLSX.
- Génération de rapports techniques PDF.
- Gestion de projets et de paramètres de travail.
- Import de modèles 3D utilisateur au format glTF binaire `.glb`, avec stockage local et outils d'édition de nomenclature.

## Technologies

| Domaine | Technologies utilisées |
|---|---|
| Interface | React 19, TypeScript |
| Bundler et serveur de développement | Vite 8, Express, tsx |
| Styles | Tailwind CSS 4 |
| Animation | Motion |
| Graphiques | Apache ECharts |
| 3D | Three.js, GLTFLoader |
| Formules | KaTeX |
| Rapports | jsPDF, jspdf-autotable |
| Tableurs | read-excel-file, write-excel-file |
| Application installable | vite-plugin-pwa, Workbox |
| Tests | Vitest, Playwright |
| Gestion du stockage | localStorage et IndexedDB |

Les versions exactes et les scripts de référence sont définis dans `package.json` et `bun.lock`.

## Architecture du dépôt

```text
FluidLab/
├── .github/
│   └── workflows/
│       └── ci.yml              # Vérifications automatiques GitHub Actions
├── docs/                       # Audits, feuille de route et documentation
├── public/
│   ├── assets/                 # Ressources statiques
│   ├── decoders/               # Décodeurs 3D locaux
│   └── models/                 # Modèles 3D et informations de licence
├── src/
│   ├── app/                    # Routage et structure applicative
│   ├── components/             # Composants d'interface et composants 3D
│   ├── core/                   # Modèles et types métier
│   ├── data/                   # Données pédagogiques et catalogues
│   ├── features/               # Modules fonctionnels
│   ├── hooks/                  # Hooks React et espace de travail
│   ├── i18n/                   # Français et anglais
│   ├── physics/                # Calculs, unités et modèles physiques
│   ├── services/               # Stockage, import/export et services
│   └── utils/                  # Utilitaires
├── tests/
│   ├── e2e/                    # Tests de parcours Playwright
│   └── physics/                # Tests scientifiques et unitaires
├── index.html
├── package.json
├── server.ts
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── playwright.config.ts
└── vercel.json
```

Les modules fonctionnels sont regroupés dans `src/features/` : calculateur, tableau de bord, jeux de données, historique, laboratoire, apprentissage, bibliothèque, réseaux, pompes, turbines, compresseurs, modèles 3D, simulations et paramètres.

## Installation et démarrage

### Prérequis

- Node.js 22 (version utilisée par la CI du dépôt).
- npm fourni avec Node.js.
- Git.

### Cloner le dépôt

```bash
git clone https://github.com/Bienvenu945/FluidLab.git
cd FluidLab
```

### Installer les dépendances

```bash
bun install --frozen-lockfile
```

### Démarrer en développement

```bash
bun run dev
```

Le serveur de développement Express/Vite utilise le port `3000` par défaut. Si nécessaire, il peut être remplacé avec la variable d'environnement `PORT`.

### Construire et prévisualiser la version de production

```bash
bun run build
bun run preview
```

Vite génère la version de production dans `dist/`. La commande `preview` sert ce build localement pour vérification.

### Variables d'environnement

Le fichier `.env.example` documente les variables actuellement prévues :

- `APP_URL` : URL de déploiement de l'application.
- `VITE_BASE_PATH` : chemin de base, `/` par défaut.

Copier ce fichier vers `.env` uniquement si une configuration locale est nécessaire. Ne jamais committer de secrets ou de clés privées.

## Scripts disponibles

| Commande | Rôle |
|---|---|
| `bun run dev` | Lance le serveur de développement Express/Vite |
| `bun run build` | Produit le build web/PWA |
| `bun run preview` | Prévisualise le build Vite |
| `bun run lint` | Vérifie les types TypeScript avec `tsc --noEmit` |
| `bun run test` | Exécute les tests Vitest |
| `bun run test:e2e` | Exécute les tests de bout en bout Playwright |
| `bun run start` | Lance le serveur Express en mode production |
| `bun run clean` | Supprime les répertoires/fichiers de sortie prévus par le script |

Pour lancer les tests E2E localement, construire d'abord l'application puis installer le navigateur Playwright si nécessaire :

```bash
bun run build
bunx playwright install chromium
bun run test:e2e
```

## Tests et qualité

La CI définie dans `.github/workflows/ci.yml` se déclenche lors des `push` et des `pull_request` vers `main` ou `master`. Elle exécute actuellement :

1. installation reproductible avec `bun install --frozen-lockfile` ;
2. vérification TypeScript via `bun run lint` ;
3. tests unitaires et scientifiques via `bun run test` ;
4. build de production via `bun run build`.

La configuration Playwright existe dans le dépôt, mais la CI actuelle ne lance pas encore `bun run test:e2e`.

Avant de proposer une modification du moteur scientifique, ajouter ou adapter les tests numériques correspondants. Vérifier les unités, les domaines de validité, les cas limites et la cohérence dimensionnelle des résultats.

## Fonctionnement hors ligne et données

FLUIDLAB est conçu comme une PWA installable. Le service worker et Workbox sont configurés dans `vite.config.ts`. Les ressources statiques et certains fichiers volumineux disposent de stratégies de cache dédiées.

Les données de travail sont conservées côté navigateur :
- `localStorage` pour l'espace de travail et ses paramètres ;
- `IndexedDB` pour les modèles 3D utilisateur et les données associées.

Le fonctionnement hors ligne dépend des ressources déjà mises en cache et des capacités du navigateur. Une première visite et le téléchargement initial des ressources nécessitent une connexion.

Le dépôt ne déclare pas actuellement de service de synchronisation cloud ni de compte utilisateur centralisé. Les données locales ne doivent donc pas être considérées comme automatiquement synchronisées entre appareils.

## Documentation technique

Les documents de référence sont regroupés dans [`docs/`](./docs/) :

- [État technique du projet](./docs/STATE.md) — fonctionnalités répertoriées, phases livrées et état déclaré.
- [Feuille de route](./docs/ROADMAP.md) — orientations et règles de développement.
- [Pipeline des modèles 3D](./docs/architecture/pipeline-modeles-3d.md) — préparation et intégration des modèles.
- [Architecture 3D des pompes](./docs/architecture/visualisation-3d-pompes.md) — vues et composants Three.js.
- [Audits FLUIDLAB](./docs/audits/) — analyses techniques antérieures et recommandations.

Les audits sont des documents datés : vérifier leur date et leur périmètre avant d'appliquer une recommandation. Un constat ancien ne décrit pas nécessairement le code courant.

## Limites et précautions scientifiques

FLUIDLAB est un outil pédagogique et d'aide à l'analyse. Les résultats dépendent des données saisies, des hypothèses et du domaine de validité de chaque modèle.

- Vérifier les unités, conditions aux limites, propriétés du fluide et hypothèses avant d'interpréter un résultat.
- Comparer les résultats importants à des données expérimentales, aux courbes constructeur ou à une référence technique fiable.
- Ne pas utiliser seul le logiciel pour dimensionner, certifier ou piloter une installation réelle présentant des enjeux de sécurité.
- Les visualisations 3D servent à comprendre les phénomènes et ne constituent pas nécessairement une simulation CFD.

## État du projet

Le dépôt contient déjà un ensemble important de fonctionnalités et une documentation technique. Cela ne signifie pas que tous les modules sont certifiés, que tous les appareils sont compatibles ou que tous les parcours ont été validés en production.

Pour connaître les éléments déclarés livrés et les écarts recensés, consulter [`docs/STATE.md`](./docs/STATE.md), [`docs/ROADMAP.md`](./docs/ROADMAP.md) et les audits datés de `docs/audits/`.

## Contribution

Les contributions doivent préserver les principes suivants :

1. **Pas de réécriture générale** lorsqu'une extension ciblée suffit.
2. **Calculs déterministes** : les résultats physiques ne doivent pas dépendre d'un service d'IA ou d'une API distante.
3. **Unités SI explicites** et conversions centralisées.
4. **Tests avant livraison** : ajouter des tests pour chaque correction scientifique ou régression.
5. **Hors ligne** : éviter les CDN et dépendances réseau indispensables à l'utilisation des fonctions centrales.
6. **Modèles 3D traçables** : documenter la provenance et la licence de tout modèle ajouté.
7. **Documentation à jour** : mettre à jour les documents d'état lorsqu'une fonctionnalité est réellement livrée et vérifiée.

Flux de contribution recommandé :

```bash
git checkout -b feat/nom-de-la-fonctionnalite
# effectuer les changements
bun run lint
bun run test
bun run build
git commit -m "feat: décrire le changement"
git push -u origin feat/nom-de-la-fonctionnalite
```

Ouvrir ensuite une Pull Request vers `main`.

## Équipe

**FACTO ENGINEERING** (factoengineering.group@gmail.com) — conception et développement de FLUIDLAB.

---

**Note de licence :** aucun fichier `LICENSE` n'a été identifié à la racine du dépôt lors de la rédaction de ce README. En l'absence d'une licence explicite, ne présumez pas que le code peut être réutilisé, redistribué ou modifié librement.
