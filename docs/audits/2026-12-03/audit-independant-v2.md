# FluidLab — Audit indépendant (v2)

Claude · 27 décembre 2026 · Suite de l’audit préliminaire v1.0

## Verdict

FluidLab a une base solide, mais je ne le mettrais pas en production comme outil d’ingénierie en l’état. L’identité visuelle n’est pas le premier problème. Il faut d’abord régler la perte possible des données, deux familles de résultats non fiables (marge de cavitation après rognage, turbines Francis et Kaplan) et le remplacement silencieux des saisies.

Ordre conseillé :

1. Protéger les données enregistrées (P1).
2. Corriger le NPSHr et les saisies silencieuses (P2, P3).
3. Corriger ou étiqueter les modèles de turbines (P4).
4. Corriger la politique de sécurité qui casse la 3D (P5).
5. Traiter ensuite l’interface.

## Ce qui a été exécuté

Aucun fichier de votre archive n’a été modifié ; tout a été fait sur une copie.

| Contrôle | Résultat |
| --- | --- |
| `bun install --frozen-lockfile` | **Échec** : `bun.lock` indique esbuild ^0.25.0, `package.json` ^0.28.0 |
| `bun install` puis `tsc --noEmit` | Réussi, aucune erreur |
| `vitest run` | 93 tests réussis sur 93, 15 fichiers |
| `vite build` | Réussi ; avertissement sur les fichiers de plus de 500 Ko |
| `playwright test` | 2 réussis, 1 en échec |
| `bun audit` | 25 vulnérabilités (21 hautes, 4 modérées) : `tar`, `glob`, `minimatch` |
| Parcours des 15 routes | Bureau 1440 px et mobile 390 px ; accueil aussi à 820 px |

Les essais en navigateur utilisent Chromium avec rendu logiciel, sur le build servi localement avec les en-têtes de `vercel.json`. Le site Vercel déployé n’a pas été inspecté.

## Problèmes prioritaires

### P1 · Critique · Un stockage illisible est écrasé sans avertissement

- **Preuve (reproduite) :** j’ai placé un JSON tronqué dans `fluidlab_workspace_v2` puis rechargé la page. La donnée d’origine a disparu, remplacée par un espace vide, sans message. Voir `loadWorkspaceState`, `src/services/storage/localStore.ts`.
- **Lu dans le code :** au-delà de 4,5 millions de caractères, la lecture est aussi ignorée et renvoie un état vide.
- **Impact :** perte définitive des projets, calculs et rapports.
- **Correction :** copier la valeur brute sous une clé de secours, bloquer l’écriture, afficher l’erreur et proposer le téléchargement. À terme, déplacer l’espace de travail vers IndexedDB.
- **À protéger :** la migration v1 vers v2.
- **Acceptation :** un test charge un JSON corrompu et retrouve la chaîne d’origine intacte.

L’accueil annonce « Stockage local IndexedDB », alors que les projets et calculs sont dans `localStorage`.

### P2 · Critique · La marge de cavitation peut être surestimée

- **Preuve (exécutée) :** `computeAffinityTransform` (`src/physics/calculations/pumps.ts`, lignes 899 et 920) multiplie le NPSHr par (D₂/D₁)². En rognant la roue de 250 à 212,5 mm, un NPSHr de 6,00 m devient 4,33 m, sans avertissement.
- **Pourquoi c’est faux :** le NPSHr dépend surtout de l’entrée de la roue, que le rognage du diamètre extérieur ne modifie pas. Il ne doit pas baisser ; il peut même monter un peu au débit déplacé.
- **Second cas :** dans `calculateNpshaTool` (`instruments_networks.ts`), un NPSHr saisi « abc » ou « -3 » est ignoré et le résultat affiche « Condition d’aspiration positive ».
- **Correction :** ne pas réduire le NPSHr avec D₂ ; signaler qu’une courbe constructeur est nécessaire. Refuser un NPSHr invalide.
- **À protéger :** les lois d’affinité sur Q, H et P.
- **Acceptation :** à vitesse constante, rogner ne diminue jamais le NPSHr ; une saisie invalide produit une erreur.

### P3 · Critique · Des saisies invalides sont remplacées par des valeurs par défaut

Le constat du rapport v1 est **confirmé et plus étendu**.

- **Moteur (exécuté) :** une masse volumique de -850 donne le débit massique de l’eau (998,2), sans avertissement (`engine.ts`, ligne 158). Un champ `p0` rempli d’espaces est lu comme 0.
- **Interface (reproduit) :** dans Réseaux, un diamètre saisi à -200 devient 10 mm ; un champ effacé devient 20 mm.
- **Ampleur :** environ 110 lignes de `src/features` suivent un motif `Number(...) || valeur`. Toutes ne sont pas dangereuses. En NPSH, une pression de vapeur effacée devient 0, ce qui surestime le NPSHa (`PumpNpshTab.tsx`, `PumpSetupPanel.tsx`).
- **Modèles de machines :** une chute de -50 m est ramenée à 2 m sans le dire (`turbines.ts`).
- **Correction :** un champ numérique commun qui conserve le texte saisi, affiche l’erreur et suspend le calcul. Toute valeur par défaut doit être visible.
- **À protéger :** la virgule décimale et les préréglages.
- **Acceptation :** vide, négatif et texte donnent une erreur sur le champ, jamais un résultat.

### P4 · Haute · Turbines : puissance et triangles des vitesses se contredisent

La puissance d’Euler devrait être égale à ρ·g·Q·H\_Euler. J’ai comparé les deux valeurs produites par le modèle avec les réglages par défaut.

| Turbine | Puissance d’Euler affichée | Recalcul depuis H\_Euler | Écart |
| --- | --- | --- | --- |
| Pelton | 4 438 kW | 4 463 kW | +0,6 % |
| Kaplan | 4 240 kW | 3 723 kW | -12 % |
| Francis | 14 421 kW | 10 919 kW | -24 % |
| Francis, ouverture 40 % | 4 116 kW | 2 405 kW | -42 % |

- **Cause (lue dans le code) :** la puissance vient d’un rendement empirique (ligne 828), les triangles de coefficients séparés comme 0,28, 2,1 et 0,72 (vers les lignes 810 à 824).
- **Impact :** un étudiant qui vérifie le calcul à la main ne retrouve pas le résultat.
- **Correction :** déduire le rendement et les triangles d’un même modèle. En attendant, afficher « modèle illustratif, non prédictif » ; je n’ai pas vu de mention de ce type dans les écrans Turbines.
- **À protéger :** les vues 3D et les courbes.
- **Acceptation :** un test impose un écart inférieur à 1 % sur toute la plage de réglage.

### P5 · Haute · La politique de sécurité casse une partie de la 3D

- **Preuve (reproduite) :** avec la CSP de `vercel.json`, WebAssembly, les workers `blob:` et les lectures `blob:` sont bloqués. Un `.glb` texturé importé perd sa texture. L’erreur WebAssembly apparaît sur `/turbines`, `/compresseurs` et `/banc-1d`.
- **Conséquence probable, non testée :** les `.glb` compressés Draco ou Meshopt ne se chargent pas. Un `.glb` simple fonctionne.
- **Correction (vérifiée pour la texture et l’erreur WebAssembly) :** ajouter `'wasm-unsafe-eval'` à `script-src`, et `blob:` à `connect-src` et `worker-src`.
- **À protéger :** ne pas ajouter `'unsafe-eval'` ni ouvrir de domaine externe.
- **Acceptation :** un test E2E avec ces en-têtes importe un `.glb` texturé et un `.glb` Draco sans erreur console.

## Audit scientifique : ce qui tient

- **Colebrook–White :** écart maximal de 9 × 10⁻¹¹ avec ma résolution indépendante par dichotomie, sur 25 cas (Re de 4 001 à 10⁸).
- **Hardy–Cross :** les deux réseaux fournis convergent (6 et 5 itérations), masse conservée et charges cohérentes à 2 × 10⁻⁶ m près.
- **Venturi, diaphragme, Poiseuille, NPSHa, relations isentropiques :** formules conformes à la lecture, sans recalcul numérique systématique.
- **Zone de transition :** l’interpolation entre Re 2 300 et 4 000 est annoncée à l’utilisateur.

Points mineurs à corriger :

- Le « mCE » utilise 998,2 × 9,81 dans le résultat hydrostatique et 9 806,65 Pa dans la table d’unités.
- `normalizeUnitToken('mPa')` renvoie `MPa`, soit un facteur 10⁹ (lu dans le code ; chemin d’appel non testé).
- Le solveur de réseaux ne gère qu’un nœud à charge imposée et dépend de mailles déclarées à la main.

**Non vérifié :** les compresseurs, les familles de pompes volumétriques et axiales, et les références aux ouvrages (pages citées comprises).

## Produit et interface

| Gravité | Constat | Correction |
| --- | --- | --- |
| Haute | La barre inférieure mobile reste affichée sur bureau, en plus du menu supérieur et de la barre latérale des modules | La réserver aux petits écrans (`AppShell.tsx`, ligne 682) |
| Haute | L’accueil mesure 5 906 px sur bureau et 15 363 px sur mobile | Le limiter à : reprendre, calculer, ouvrir un module, résultats récents |
| Moyenne | L’accueil est sombre et promotionnel, les modules clairs et techniques | Prendre les modules comme référence visuelle |
| Moyenne | À 1440 px, « Calculs Scientifiques » et « Visualisation Avancée » sont tronqués | Raccourcir les libellés ou élargir les cartes |
| Moyenne | Sur mobile, le bandeau de confidentialité chevauche la navigation | Le décaler au-dessus de la barre |
| Haute | Champs sans nom accessible : 44 sur 44 dans Réseaux, 14 sur 15 dans Rapports, 4 sur 4 dans Projets | Relier chaque libellé à son champ |
| Moyenne | Texte de moins de 12 px très fréquent (environ 250 éléments dans Turbines) | Fixer 12 px au minimum |

Les écrans Calculs et Réseaux sont les plus réussis : denses, lisibles, avec formules, limites et hypothèses. C’est déjà l’identité recherchée. Il n’est pas nécessaire d’inventer une nouvelle direction artistique, seulement d’aligner l’accueil sur eux et de retirer le curseur personnalisé, les boutons magnétiques et les halos.

Le contraste, la navigation au clavier complète et les appareils réels n’ont pas été évalués.

## Technique

- **Installation non reproductible :** régénérer `bun.lock`. La CI fait `npm install` sans fichier de verrouillage, donc les versions peuvent changer d’une exécution à l’autre.
- **Test E2E en échec :** il cherche « Langue active », le champ s’appelle « Langue de l’interface ». La CI ne lance pas les tests E2E.
- **Dépendances :** `@google/genai` n’est importée nulle part ; la retirer avec les variables Gemini de `.env.example`. Déplacer `@capacitor/cli` en dépendance de développement ; les paquets signalés par l’audit semblent venir de l’outillage, pas du site livré (chaîne vérifiée pour `tar` seulement).
- **Poids :** le mode hors ligne met en cache 160 fichiers, soit 20,5 Mo, dès la première visite. `dist/src` (4,8 Mo) est une copie d’images ; vérifier son utilité avant de la retirer.
- **Composants :** `DashboardView.tsx` compte 1 130 lignes. Le découper lors de la refonte de l’accueil.
- **Point fort vérifié :** après une première visite, Calculs, Turbines et Réseaux se rechargent hors ligne.

## Retour sur le rapport v1

| Constat v1 | Statut |
| --- | --- |
| Valeurs invalides remplacées en silence | Confirmé, plus étendu (P3) |
| Barre inférieure redondante | Confirmé à l’écran |
| `@google/genai` inutilisée | Confirmé |
| Nom `react-example`, version 0.0.0 | Confirmé |
| Un seul fichier E2E | Confirmé : 3 scénarios |
| Références « SnapTube » dans le code | Confirmé (`DashboardView.tsx`, lignes 501 à 626) |
| 96 cas de test | 93 exécutés |
| Effets décoratifs partout | Nuancé : concentrés sur l’accueil et la coque ; les modules sont sobres |

## Plan d’action

| Lot | Contenu | Terminé quand |
| --- | --- | --- |
| 1. Fiabilité | P1, P2, P3 | Les tests de régression correspondants passent |
| 2. Crédibilité | P4, P5, mCE et mPa | Puissances cohérentes, aucune erreur console en 3D |
| 3. Chaîne de livraison | Lockfile, E2E dans la CI, dépendances | CI verte à partir d’une installation verrouillée |
| 4. Interface | Navigation, accueil, libellés, tailles de texte | Parcours validés sur mobile et bureau |

**À conserver :** la traçabilité des calculs (conversions SI, substitutions, hypothèses), le solveur de Colebrook, le solveur de réseaux, le mode hors ligne et les écrans de modules. Une réécriture n’est pas justifiée.
