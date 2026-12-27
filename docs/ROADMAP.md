# FLUIDLAB — Feuille de route v2 : laboratoire de machines hydrauliques et thermiques

Document destiné à l’agent de développement (Google AI Studio). Il complète `implementation_plan.md` (identité visuelle, accueil, palette de commandes, rapports PDF, Moody, Hardy–Cross), dont une grande partie est **déjà présente dans le dépôt**. Cette feuille de route ajoute le cœur du nouveau produit : **des machines (pompes, turbines, compresseurs) en 3D, avec vue éclatée, couplées au moteur physique**.

---

## 0. Règles de travail pour l’agent

1. Travailler **une phase à la fois**, dans l’ordre. Ne pas commencer la phase N+1 avant que les critères d’acceptation de la phase N soient remplis.
2. **Ne rien réécrire en bloc.** Lire le code existant, étendre, refactorer par petites étapes.
3. Après chaque tâche : `npm run lint` (tsc), `npm run test` (Vitest) et `npm run build` doivent passer.
4. **Aucune régression** sur : calculateurs, pompes, imports CSV/XLSX, rapports PDF, projets déjà sauvegardés (IndexedDB/localStorage).
5. Application **100 % hors ligne** (PWA) : pas d’API externe pour la physique, pas de CDN pour les modèles ou les textures.
6. Physique **déterministe, en unités SI**, testée unitairement. Toute formule affichée à l’écran passe par KaTeX (`MathFormula.tsx`).
7. L’assistant IA (`@google/genai`) reste **hors périmètre**.
8. Mobile d’abord : l’écran de référence est un téléphone milieu de gamme. Respecter `prefers-reduced-motion`.
9. À la fin de chaque phase : mettre à jour `docs/` et lister dans la réponse ce qui a été fait, ce qui reste, et les écarts avec ce document.

---

## 1. État des lieux (d’après l’arborescence du dépôt)

| Domaine | Déjà présent | Fichiers |
|---|---|---|
| Stack | React 19, TypeScript, Vite, Tailwind 4, three 0.187, ECharts, KaTeX, jsPDF, PWA, Vitest, serveur Express | `package.json`, `server.ts` |
| Physique | Moteur de calcul, pompes, réseaux, Hardy–Cross, instruments | `src/physics/calculations/` (`engine.ts`, `pumps.ts`, `hardyCross.ts`, `instruments_networks.ts`, `books_models.ts`) |
| 3D pompes | Vue écorchée, cavitation, série/parallèle, colline de rendement, écoulement | `src/components/scientific/three/` (`Pump3DViewer.tsx`, `FluidFlow3DViewer.tsx`, `EfficiencyHill3DChart.tsx`, `threeUtils.ts`) et `docs/architecture/visualisation-3d-pompes.md` |
| Schémas et courbes | Moody, schémas hydrauliques SVG, profil hydraulique, sélecteur de température | `MoodyDiagram.tsx`, `HydraulicSchematics.tsx`, `HydraulicProfileChart.tsx`, `FluidTemperaturePicker.tsx` |
| Modules | calculator, dashboard, datasets, help, history, laboratory, learning, library, networks, pumps, settings, simulations | `src/features/*` |

**Points faibles à traiter en premier** : fichiers trop gros — `PumpAnalysisView.tsx` (~100 Ko), `VirtualLabView.tsx` (~70 Ko), `TpReportsView.tsx` (~48 Ko), `App.tsx` (~30 Ko).

**Manque principal** : aucune vue éclatée, aucun chargement de modèles CAO (glTF), aucune turbine, aucun compresseur, pas de cadre commun « machine » réutilisable.

> Décision à acter : le plan précédent écartait Three.js pour les écoulements 1D. **On garde SVG + ECharts pour le 1D** (Bernoulli, Moody, réseaux) et **Three.js pour les machines**, chargé à la demande (lazy) pour ne pas alourdir le démarrage.

---

## 2. Architecture cible

```
src/
  components/scientific/three/
    machine/
      MachineViewer.tsx        # canvas, caméra, lumières, cycle de vie, dispose
      ExplodedController.ts    # facteur d’éclatement 0→1, vecteurs par pièce
      PartRegistry.ts          # id de pièce → Object3D
      PartInfoPanel.tsx        # fiche pièce (rôle, matériau, formule liée)
      SectionPlane.ts          # plan de coupe (clippingPlanes)
      HotspotLayer.tsx         # repères et annotations
      loadMachineModel.ts      # GLTFLoader + Draco/Meshopt + repli procédural
  physics/machines/
    common.ts                  # types, similitude, rendements
    pumps.ts (réexport ou extension de calculations/pumps.ts)
    turbines.ts
    compressors.ts
  data/machines/
    catalog.ts                 # MachineDefinition[]
  features/machines/
    MachinesHome.tsx, PumpLab.tsx, TurbineLab.tsx, CompressorLab.tsx
public/models/                 # .glb optimisés + LICENSES.md
docs/                          # ROADMAP.md, MODELS_PIPELINE.md, STATE.md
```

Modèle de données minimal :

```ts
type MachineFamily = 'pump' | 'turbine' | 'compressor';

interface MachinePart {
  id: string;                       // ex. 'impeller'
  labelFr: string;                  // ex. 'Roue'
  role: string;                     // une à deux phrases
  group: 'rotor' | 'stator' | 'seal' | 'bearing' | 'casing' | 'fastener' | 'auxiliary';
  meshName: string;                 // nœud glTF : 'PART_impeller'
  explodeVector: [number, number, number]; // direction normalisée
  explodeDistance: number;          // en mètres, à l’échelle du modèle
  explodeOrder: number;             // ordre en mode séquentiel
  material?: string;
  physicsLinks?: string[];          // ids de formules ou de grandeurs liées
}

interface MachineDefinition {
  id: string;
  family: MachineFamily;
  type: string;                     // 'centrifugal', 'pelton', 'piston'…
  labelFr: string;
  modelUrl?: string;                // .glb ; absent = modèle procédural
  proceduralBuilder?: string;
  parts: MachinePart[];
  hotspots: { partId: string; textFr: string }[];
}
```

---

## 3. Phases

### Phase 0 — Audit et fondations

**Objectif** : une base saine avant d’ajouter des machines.

- [ ] Produire `docs/STATE.md` : ce qui est livré du plan précédent (Moody, schémas, f(T), Hardy–Cross, palette Ctrl+K, logo PDF) et ce qui manque.
- [ ] Découper `PumpAnalysisView.tsx`, `VirtualLabView.tsx`, `TpReportsView.tsx`, `App.tsx` en sous-composants et hooks, **sans changer le comportement**.
- [ ] Écrire des tests de non-régression numériques sur `engine.ts`, `pumps.ts`, `hardyCross.ts` **avant** de refactorer.
- [ ] Étendre `src/physics/types.ts` avec `MachineFamily` et les types de la section 2.
- [ ] Vite : isoler `three` dans un chunk séparé (`manualChunks`), import dynamique des vues 3D.
- [ ] PWA : ne pas inclure les `.glb` dans le precache ; cache à l’exécution (CacheFirst) pour les modèles.

**Acceptation** : build, lint et tests verts ; comportement identique avant/après ; taille du bundle initial non augmentée ; aucun composant de `features/` au-delà d’environ 600 lignes.

---

### Phase 1 — Moteur 3D générique et vue éclatée

**Objectif** : un seul visualiseur réutilisé par toutes les machines.

- [ ] `MachineViewer` : rotation, zoom, déplacement (tactile : 1 doigt tourne, 2 doigts zoom et déplacent), réinitialisation de la caméra, plein écran.
- [ ] `loadMachineModel` : GLTFLoader + DRACOLoader/MeshoptDecoder (décodeurs servis en local), indicateur de chargement, **repli sur le modèle procédural existant** si le fichier manque.
- [ ] `PartRegistry` : retrouver chaque pièce par son nom de nœud `PART_<id>`.
- [ ] `ExplodedController` : curseur « Éclaté » de 0 à 1, deux modes (simultané, séquentiel par `explodeOrder`), interpolation douce, **retour exact à la position assemblée à 0**.
- [ ] Sélection d’une pièce : surbrillance, isolement, mode fantôme (autres pièces translucides), masquage ; liste hiérarchique des pièces avec cases de visibilité.
- [ ] Plan de coupe réglable (`clippingPlanes`) en complément de l’éclaté.
- [ ] Fiche pièce (`PartInfoPanel`) : nom, rôle, matériau, formule liée affichée en KaTeX.
- [ ] Repères numérotés (hotspots) qui suivent la pièce, désactivables.
- [ ] `docs/architecture/pipeline-modeles-3d.md` (voir annexe B) et `public/models/LICENSES.md`.
- [ ] Migrer `Pump3DViewer` comme premier client, sans perdre ses modes `cutaway`, `cavitation`, `series_parallel`.

**Acceptation** : tests unitaires de `ExplodedController` (facteur 0 = position d’origine, facteur 1 = vecteur × distance) ; pas de fuite mémoire (`renderer.info.memory` stable après 20 montages/démontages) ; 30 images/s minimum sur le téléphone de référence ; animation remplacée par un changement instantané si `prefers-reduced-motion` ; échec WebGL géré avec un message et une image de repli.

---

### Phase 2 — Pompes

**Objectif** : pompe centrifuge complète, puis autres types.

**2.1 Pompe centrifuge (priorité)**
- [ ] Modèle avec toutes les pièces de l’annexe A.1, vue éclatée et écorchée.
- [ ] Chaque pièce reliée à sa physique : roue (hauteur d’Euler), volute (conversion d’énergie cinétique en pression), bague d’usure (fuites de recirculation, rendement volumétrique), garniture mécanique (étanchéité), paliers et arbre.
- [ ] Simulation couplée : débit Q, vitesse N, diamètre de roue (rognage) → H(Q), P(Q), η(Q), NPSHr ; **lois de similitude** (Q ∝ N, H ∝ N², P ∝ N³) ; point de fonctionnement avec la courbe de réseau.
- [ ] Défauts pédagogiques : cavitation (existant), désamorçage, usure des bagues (baisse du rendement).
- [ ] Banc d’essai virtuel : relevé de points (Q, H, P) saisis ou importés (CSV/XLSX existant), tracé des courbes caractéristiques.

**2.2 Autres pompes** (par ordre) : volumétrique à engrenages (débit = cylindrée × N × η_vol), à piston, axiale.

**Acceptation** : au moins 5 cas de référence où H, P et η calculés correspondent aux valeurs attendues (tolérance relative 1e-6) ; toutes les pièces listées sont présentes, sélectionnables, avec une fiche non vide ; changer N ou Q met à jour la vitesse visuelle, les particules, les courbes et les valeurs affichées en moins de 100 ms.

---

### Phase 3 — Machines réceptrices (turbines hydrauliques)

**Objectif** : Pelton, Francis, Kaplan.

- [ ] `physics/machines/turbines.ts` : puissance hydraulique P_h = ρ·g·Q·H_n, puissance à l’arbre = η·P_h ; équation d’Euler pour turbines ; triangles de vitesses (u, c, w) ; vitesse spécifique n_s ; coefficient de Thoma σ pour la cavitation ; vitesse d’emballement.
- [ ] Pelton : vitesse du jet c₁ = C_v·√(2·g·H), rapport optimal u/c₁ voisin de 0,45 à 0,5 ; réglage par pointeau et déflecteur.
- [ ] Francis : bâche spirale, avant-distributeur, directrices (angle α₁), roue, aspirateur.
- [ ] Kaplan : double réglage (directrices + pas des pales).
- [ ] Assistant de choix de type selon (H, Q, n_s) ; **plages à sourcer** dans la bibliographie existante (`books_models.ts`), pas de valeurs inventées.
- [ ] 3D : vue éclatée et écorchée de chaque turbine (annexe A.2) ; particules qui suivent le triangle des vitesses ; curseurs d’ouverture, de charge et de vitesse.
- [ ] Courbes : rendement en fonction du débit, **courbe colline** (réutiliser `EfficiencyHill3DChart`).

**Acceptation** : tests unitaires sur Euler, P_h, n_s et σ avec cas calculés à la main ; l’ouverture du distributeur modifie Q, P et η de façon cohérente ; le bilan « puissance hydraulique − pertes = puissance à l’arbre » est vérifié.

---

### Phase 4 — Compresseurs

**Objectif** : volumétriques et centrifuges, avec thermodynamique correcte.

- [ ] `physics/machines/compressors.ts` : gaz parfait ; rapport de compression r = p₂/p₁ ; compression isentropique T₂s = T₁·r^((γ−1)/γ) ; travail isentropique ; rendement isentropique ; compression polytropique (exposant n) ; rendement volumétrique d’un compresseur à piston avec espace mort ; compression étagée avec refroidissement intermédiaire (rapport par étage optimal = r^(1/N)).
- [ ] Centrifuge : courbe caractéristique (rapport de pression en fonction du débit réduit), **ligne de pompage (surge)** et blocage (choke), lois de similitude simplifiées.
- [ ] Diagrammes ECharts : P–V et T–s avec **point mobile synchronisé avec l’animation 3D** (cycle du piston : admission, compression, refoulement, détente).
- [ ] 3D : piston (carter, vilebrequin, bielle, piston, segments, cylindre, clapets, culasse), à vis (deux rotors engrenés), centrifuge (roue, diffuseur, volute) ; vue éclatée pour chacun (annexe A.3).
- [ ] Défauts : fuite des segments, clapet défaillant, entrée en pompage.

**Acceptation** : cas de référence (air, γ = 1,4) vérifiés contre les formules ; bilan d’énergie fermé ; le point P–V suit la position du piston image par image.

---

### Phase 5 — Pédagogie, TP et rapports

- [ ] Scénarios guidés (observer, manipuler, mesurer, conclure) rattachés aux modules `learning` et `library`.
- [ ] Mode « démontage » : retirer les pièces une à une avec une explication à chaque étape ; quiz de reconnaissance des pièces.
- [ ] Rapports PDF : captures 3D, vue éclatée avec **repères numérotés et nomenclature** (n°, pièce, rôle, matériau), paramètres, courbes, résultats ; export de la nomenclature en CSV/XLSX.
- [ ] Rattacher les machines à l’historique et aux projets existants.

**Acceptation** : un TP complet (par exemple « courbe caractéristique d’une pompe ») se déroule de bout en bout et produit un PDF avec logo, captures et nomenclature, hors ligne.

---

### Phase 6 — Modèles utilisateur, catalogue, qualité et mise en production

- [ ] Import d’un `.glb` par l’utilisateur (glisser-déposer), stocké dans IndexedDB, avec validation de taille et du nombre de triangles.
- [ ] **Éclatement automatique** pour les modèles non préparés : direction radiale ou axiale selon le centroïde de chaque pièce ; interface pour renommer les pièces et ajuster les vecteurs ; export/import de la configuration en JSON.
- [ ] Catalogue des machines indexé dans la palette de commandes (`Ctrl/Cmd + K`).
- [ ] Qualité : tests de bout en bout (Playwright) pour un parcours par machine, audit Lighthouse (PWA hors ligne), accessibilité (navigation clavier dans la liste des pièces, descriptions textuelles, contrastes), structure d’internationalisation (français par défaut).
- [ ] Déploiement Vercel et documentation à jour.

**Acceptation** : un modèle importé par l’utilisateur s’éclate correctement sans configuration manuelle ; l’application fonctionne hors ligne avec au moins une machine par famille ; Lighthouse PWA et accessibilité sans erreur bloquante.

---

## 4. Idées pour plus tard (hors périmètre actuel)

- Champs d’écoulement pré-calculés hors ligne (OpenFOAM) puis affichés dans le navigateur.
- Réalité augmentée / WebXR pour poser la machine sur une table.
- Ventilateurs, échangeurs, vannes ; couplage machines et réseau maillé (Hardy–Cross).
- WebGPU quand la compatibilité sera suffisante.

---

## Annexe A — Nomenclature des pièces (noms de nœuds `PART_<id>`)

**A.1 Pompe centrifuge** : `casing_volute`, `casing_cover`, `impeller`, `wear_ring_front`, `wear_ring_back`, `shaft`, `shaft_sleeve`, `key`, `impeller_nut`, `mechanical_seal`, `gland_housing`, `bearing_housing`, `bearing_drive`, `bearing_thrust`, `coupling`, `gasket`, `o_ring`, `suction_flange`, `discharge_flange`, `baseplate`, `motor`.

**A.2 Turbines**
- Pelton : `injector_nozzle`, `needle`, `deflector`, `runner`, `buckets`, `shaft`, `casing`, `bearings`, `brake_jet`.
- Francis : `spiral_case`, `stay_vanes`, `guide_vanes`, `guide_ring`, `runner`, `shaft`, `draft_tube`, `head_cover`, `bearing`, `seal`.
- Kaplan : mêmes pièces que Francis, plus `blades`, `hub`, `blade_servo`.

**A.3 Compresseurs**
- Piston : `crankcase`, `crankshaft`, `connecting_rod`, `piston`, `piston_rings`, `cylinder`, `cylinder_head`, `valve_suction`, `valve_discharge`, `flywheel`.
- Vis : `rotor_male`, `rotor_female`, `casing`, `bearings`, `inlet_port`, `outlet_port`, `slide_valve`.
- Centrifuge : `impeller`, `diffuser`, `volute`, `shaft`, `labyrinth_seal`, `bearings`, `inlet_guide_vanes`.

## Annexe B — Convention des modèles 3D (`docs/architecture/pipeline-modeles-3d.md`)

1. **Source** : SolidWorks, Fusion, FreeCAD ou modèle libre → export **STEP**.
2. **Nettoyage** : import dans Blender ou FreeCAD, suppression des vis et détails inutiles, décimation, une pièce = un objet.
3. **Nommage** : `PART_<id>` selon l’annexe A ; l’axe de rotation de la machine est l’axe **Z**, Y vers le haut, unités en **mètres**, origine au centre de l’arbre.
4. **Export** : glTF binaire (`.glb`), puis compression avec `gltf-transform` (Draco ou Meshopt), textures réduites.
5. **Budget** : moins de 150 000 triangles et 5 Mo par machine (cible mobile : moins de 80 000 triangles).
6. **Licence** : renseigner chaque modèle (source, auteur, licence) dans `public/models/LICENSES.md`. Refuser tout modèle dont la licence interdit l’usage dans une application.

## Annexe C — Prompt de lancement pour l’agent

> Lis `docs/ROADMAP.md` en entier, puis `docs/STATE.md` et l’arborescence de `src/`. Exécute **uniquement la Phase N**. Avant de coder, propose-moi un plan de 5 à 10 étapes et la liste des fichiers que tu comptes modifier. Travaille par petites étapes, lance `npm run lint`, `npm run test` et `npm run build` après chacune. À la fin, donne-moi : ce qui est fait, ce qui reste, les écarts avec la feuille de route, et les critères d’acceptation vérifiés.
