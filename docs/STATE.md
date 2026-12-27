# FLUIDLAB — État technique du dépôt (`docs/STATE.md`)

Dernière mise à jour : Phase 6 (Import `.glb` utilisateur en IndexedDB, éclatement automatique radial/axial, indexation `Ctrl/Cmd + K`, i18n FR/EN, accessibilité clavier, Playwright E2E et mise en production — Feuille de route v2)

## 1. Ce qui est déjà livré et validé

### Socle scientifique, unités SI & moteurs de calcul
- **Système SI strict & validation** (`src/physics/units/units.ts`) : conversions réversibles, gestion des divisions par zéro, bornes physiques et formatage virgule française.
- **15 calculateurs SI** (`src/physics/calculations/engine.ts`, `instruments_networks.ts`, `books_models.ts`) : section circulaire, débit/vitesse, masse volumique, hydrostatique, Reynolds, Bernoulli, pertes de charge Darcy–Weisbach + Colebrook–White itératif, Venturi, tube de Pitot, diaphragme ISO 5167, conduites parallèles, NPSHa, pompe volumétrique, Stokes/Poiseuille, gaz compressible.
- **Mode « Personnalisé » et corrélations $f(T)$** (`src/physics/fluids/customFluid.ts`, `fluidCorrelations.ts`, `FluidTemperaturePicker.tsx`) : couplage $\mu = \rho \nu$ en temps réel, propriétés dépendantes de la température pour eau, air, eau glycolée et eau de mer.
- **Analyse de pompes** (`src/physics/calculations/pumps.ts`, `src/physics/machines/pumps.ts`) : régression OLS polynomiale ($H(Q)$, $P_{abs}(Q)$, $\eta(Q)$, $NPSHr(Q)$), recherche du point de fonctionnement, lois d’affinité, associations série/parallèle, cavitation ($NPSHa(Q)$ dynamique), défauts couplés et pompes volumétriques/axiale.
- **Turbines hydrauliques** (`src/physics/machines/turbines.ts`) : solveurs Pelton, Francis et Kaplan (équation d’Euler, triangles des vitesses entrée/sortie, $n_q$ / $n_s$, cavitation Thoma $\sigma_{\text{inst}}$ vs $\sigma_{\text{crit}}$, vitesse d’emballement, bilan énergétique strict $P_h - P_{\text{pertes}} = P_{\text{arbre}}$ et assistant de sélection `recommendTurbineType`).
- **Compresseurs** (`src/physics/machines/compressors.ts`) : solveurs piston (espace mort $\varepsilon_0$, cinématique 4 phases), double vis ($V_i$) et centrifuge (pompage/blocage sonique) avec diagrammes P–V et T–s synchronisés et bilan énergétique fermé du 1er principe.
- **Réseaux maillés Hardy–Cross** (`src/physics/calculations/hardyCross.ts`) : solveur Darcy–Weisbach + Colebrook–White conservant les lois de nœuds et de mailles, présets urbain et pédagogique.
- **Import tabulaire, BOM & rapports PDF Courier** (`src/services/data/tabularImport.ts`, `src/services/export/bomExport.ts`, `src/services/export/pdfReport.ts`) : import/export CSV/XLSX sécurisé contre l’injection de formules, rapports PDF techniques en police `Courier` avec cartouche d’ingénierie, courbes ECharts, captures 3D assemblée & éclatée numérotée et nomenclature BOM complète.

### Interface scientifique, visualisation 3D & persistance
- **Thème & ergonomie adaptative** (`src/index.css`, `src/components/layout/AppShell.tsx`) : mode clair/système/sombre, tiroir latéral repliable sur mobile/tablette, grilles fluides, barre de commandes `Ctrl/Cmd + K` (`CommandPalette.tsx`).
- **Formules KaTeX** (`src/components/scientific/MathFormula.tsx`) : rendu typographique de toutes les équations, substitutions et avertissements.
- **Courbes 2D/3D ECharts** (`MoodyDiagram.tsx`, `HydraulicProfileChart.tsx`, `ScientificChart.tsx`) : diagramme de Moody log-log temps réel, profil piézométrique et ligne de charge, bouton plein écran et export image.
- **Moteur 3D machines générique & vue éclatée** (`src/components/scientific/three/machine/`, `src/data/machines/catalog.ts`, `turbinesCatalog.ts`, `compressorsCatalog.ts`, `src/physics/machines/common.ts`) : `MachineViewer` (tactile 1/2 doigts, plein écran, réinitialisation caméra, modes contrôlés pour démontage/quiz, capture PNG avec repères numérotés via `captureMachineCanvasWithHotspots`), `loadMachineModel` (GLTFLoader + Draco local `/public/decoders/draco/` + MeshoptDecoder + repli procédural), `PartRegistry` (`PART_<id>`), `ExplodedController`, `SectionPlaneController`, `HotspotLayer`, `MachinePartsTree`, `PartInfoPanel` et `UniversalMachine3DViewer`.
- **Scènes Three.js existantes** (`src/components/scientific/three/`) : `Pump3DViewer.tsx`, `PumpFamily3DViewer.tsx`, `Turbine3DViewer.tsx`, `Compressor3DViewer.tsx`, `UniversalMachine3DViewer.tsx`, `FluidFlow3DViewer.tsx`, `EfficiencyHill3DChart.tsx`.
- **Pédagogie, TP & Quiz 3D** (`src/data/exercises/tpScenariosData.ts`, `machineQuizData.ts`, `GuidedTpScenariosPanel.tsx`, `MachineDisassemblyQuizPanel.tsx`, `TpMachineBomSection.tsx`) : 4 scénarios TP guidés (`Observer -> Manipuler -> Mesurer -> Conclure`) reliés à la bibliothèque scientifique, mode démontage pas à pas et quiz interactif sur les 10 machines du catalogue.
- **Modèles 3D utilisateur (.glb) & Éclatement automatique** (`src/services/storage/customGlbStore.ts`, `src/components/scientific/three/machine/autoExplodeGlb.ts`, `CustomGlb3DViewer.tsx`, `src/features/models/CustomModelsView.tsx`, `CustomModelPartsEditor.tsx`) : glisser-déposer `.glb` validé (`<= 15 Mo`, `<= 250 000` triangles), stocké hors ligne dans IndexedDB (`fluidlab_custom_models_db`), normalisé autour de l’origine, éclaté automatiquement (`auto`, `radial`, `axial_z`, `axial_y`), export/import JSON et rapport PDF Courier BOM.
- **Catalogue indexé, i18n FR/EN & accessibilité** (`CommandPalette.tsx`, `src/i18n/translations.ts`, `I18nContext.tsx`, `MachinePartsTree.tsx`) : les 10 machines du catalogue et les modèles `.glb` utilisateur sont indexés dans `Ctrl/Cmd + K` ; navigation clavier (`ArrowUp`/`ArrowDown`/`Home`/`End`) dans la liste des pièces ; français par défaut + anglais technique dans *Paramètres*.
- **Pipeline CAO & licences** : `docs/architecture/pipeline-modeles-3d.md` et `public/models/LICENSES.md`.
- **Hors-ligne & stockage** (`vite.config.ts`, `indexedDbStore.ts`, `localStore.ts`, `customGlbStore.ts`, `vercel.json`) : PWA Workbox sans CDN externe, synchronisation multi-onglets `BroadcastChannel`, en-têtes CSP stricts et rewrites SPA Vercel prêts pour la production.
- **Périmètre respecté** : aucune trace d’assistant IA dans l’interface (`@google/genai` exclu du code actif).

---

## 2. Écarts et manques par rapport à la feuille de route v2 (`docs/ROADMAP.md`)

| Domaine | État actuel | Cible Feuille de route v2 | Phase cible |
|---|---|---|---|
| Architecture 3D machines & éclaté | `MachineViewer`, `PartRegistry`, `ExplodedController`, `SectionPlane`, `HotspotLayer`, `PartInfoPanel`, `loadMachineModel` livrés ; `Pump3DViewer` migré | — (Phase 1 validée) | Phase 1 (Livrée) |
| Pompes enrichies | Centrifuge couplée ($N$, rognage $D_2$, bague usée, désamorçage, banc d’essai virtuel) + engrenages, piston et axiale 3D | — (Phase 2 validée) | Phase 2 (Livrée) |
| Turbines hydrauliques | Pelton, Francis, Kaplan (`physics/machines/turbines.ts`), triangles de vitesses, choix par $n_s$, colline $\eta(Q, N)$ et scènes 3D éclatées Annexe A.2 | — (Phase 3 validée) | Phase 3 (Livrée) |
| Compresseurs | Piston, double vis et centrifuge (`physics/machines/compressors.ts`), P–V et T–s synchronisés 3D, étagement, pompage/blocage et défauts | — (Phase 4 validée) | Phase 4 (Livrée) |
| Scénarios TP, démontage & quiz | 4 TP guidés, démontage 3D pas à pas, quiz pièces, captures 3D + nomenclature CSV/XLSX/PDF en police Courier | — (Phase 5 validée) | Phase 5 (Livrée) |
| Import `.glb` utilisateur, catalogue & qualité | Glisser-déposer `.glb` en IndexedDB, éclatement auto radial/axial, JSON config, catalogue indexé dans `Ctrl/Cmd + K`, i18n FR/EN, accessibilité clavier, E2E Playwright et config Vercel | — (Phase 6 validée) | Phase 6 (Livrée) |

---

## 3. Journal de la Phase 0 — Audit et fondations (Validée)

### Référence mesurée avant refactorisation (baseline)
- Tests Vitest : 9 fichiers, 72 tests passés (`tests/physics/phase0_regression.test.ts`).
- Taille maximale des fichiers refactorisés : **594 lignes** (`HelpTutorialView.tsx`) ; aucun fichier `src/features/` ou `src/App.tsx` au-dessus de 600 lignes.
- Bundle Vite initial : `index-*.js` = **773,34 Ko** (gzip **232,24 Ko**), aucune référence à `vendor-three` dans le chunk initial.

---

## 4. Journal de la Phase 1 — Moteur 3D générique et vue éclatée (Validée)

- **Catalogue & physique des pièces** : `src/physics/machines/common.ts` (dictionnaire de formules KaTeX liées aux organes + lois de similitude) et `src/data/machines/catalog.ts` (`CENTRIFUGAL_PUMP_DEFINITION` avec les 21 pièces `PART_<id>` de l’Annexe A.1 et 9 repères numérotés).
- **Noyau 3D générique** (`src/components/scientific/three/machine/`) : `PartRegistry.ts`, `ExplodedController.ts`, `SectionPlane.ts`, `loadMachineModel.ts` (Draco local dans `public/decoders/draco/` + MeshoptDecoder + repli procédural), `HotspotLayer.tsx`, `MachinePartsTree.tsx`, `PartInfoPanel.tsx`, `MachineDockControls.tsx`, `MachineWebGLFallback.tsx` et `MachineViewer.tsx`.
- **Migration premier client** : `pumpProceduralBuilder.ts` + `Pump3DViewer.tsx` migré sur `MachineViewer` en conservant intégralement les modes `cutaway`, `cavitation`, `series_parallel` et la télémétrie temps réel.
- **Documentation** : `docs/architecture/pipeline-modeles-3d.md` (Annexe B) et `public/models/LICENSES.md`.
- **Tests & vérifications** : `tests/physics/phase1_machine_3d.test.ts` (7 tests dont éclatement 0→1, ordre séquentiel, sélection/isolement/fantôme, plan de coupe, repli procédural et 20 cycles création/disposition sans erreur) ; `npm run lint`, `npm run test` et `npm run build` validés.

---

## 5. Journal de la Phase 2 — Pompes enrichies (Validée)

- **Physique & défauts couplés** (`src/physics/machines/pumps.ts`, `src/physics/machines/common.ts`) :
  - Centrifuge (`simulateCentrifugalLive`, `computeCentrifugalFaultFactors`) : couplage temps réel vitesse $N$, rognage $D_2/D_1$, usure des bagues d’étanchéité (jeu radial $j_{\text{jeu}}$, fuites internes, perte $\eta_v$ et $H$) et désamorçage par entrée d’air.
  - Pompes complémentaires : volumétrique à engrenages extérieurs (`evaluateGearPump`, glissement laminaire $k_{\text{jeu}}\Delta P/\mu$), volumétrique à piston (`evaluatePistonPump`, cinématique bielle-manivelle 1–3 cylindres simple/double effet et pulsation $Q(\theta)$) et axiale à hélice orientable (`evaluateAxialPump`, triangle des vitesses, calage $\beta_2$ et surcharge à débit nul).
- **Catalogues & moteurs 3D** (`src/data/machines/catalog.ts`, `pumpProceduralBuilder.ts`, `pumpFamiliesBuilders.ts`, `PumpFamily3DViewer.tsx`) :
  - `GEAR_PUMP_DEFINITION`, `PISTON_PUMP_DEFINITION` et `AXIAL_PUMP_DEFINITION` avec pièces `PART_<id>`, vue éclatée/écorchée, repères et fiches KaTeX.
  - Rognage de roue dynamique sur `PART_impeller`, surbrillance + boucles de fuite sur `PART_wear_ring_front`/`back`, bulles d’air à l’aspiration en mode désamorçage.
- **Interface & banc d’essai virtuel** (`PumpLiveSimulationCard.tsx`, `PumpOperatingTab.tsx`, `PumpFamiliesTab.tsx`, `PumpFamiliesCharts.tsx`) : curseurs couplés, comparaison $H_0(Q)$ vs $H(Q)$ simulée, vanne de laminage $\sum K$ + relevé de points dans le tableau et 5e onglet dédié aux pompes à engrenages, à piston et axiale.
- **Tests & vérifications** : `tests/physics/phase2_pumps.test.ts` (6 cas analytiques de référence à tolérance relative $< 10^{-6}$, validation complète des 4 catalogues 3D dans `PartRegistry`, latence $< 100\text{ ms}$) ; `npm run lint`, `npm run test` et `npm run build` validés.

---

## 6. Journal de la Phase 3 — Turbines hydrauliques & Micro-centrales (Validée — Grévesse pp. 146–191)

- **Physique & équations d’Euler** (`src/physics/machines/turbines.ts`, `src/physics/machines/common.ts`) :
  - Solveurs SI alignés sur **Grévesse (*Mécanique Appliquée*, 1985, pp. 146–191)** pour Pelton (tuyère $t$, aiguille $a$, déflecteur étrier-écran $d$, critère $D/d \ge 9$, angle de fuite $\alpha = 5^\circ\text{–}10^\circ$), Francis (bâche spirale $BS$, distributeur $Ds$, diffuseur coudé $Df$ avec récupération $W_{2-3} = gH_{\text{AV}} + (v_2^2-v_3^2)/2$ et dépression d’aspiration $p_a - p_2$) et Kaplan (double réglage conjugué directrices + pales tangentes à $\vec{w}$, groupes bulbes).
  - Cascade complète des chutes et rendements : $H_n = H - Y/g$, $H_u = \eta_g H_n$, $\eta_g = \eta_h \cdot \eta_m$, $\eta_{\text{inst}} = P_u / (\rho g Q_v H)$ et bilan strict $P_h - P_{\text{pertes}} = P_u = \frac{\pi n M}{30}$.
  - Tableau exact de choix par vitesse spécifique $n_s = \frac{n\sqrt{P_{\text{kW}}}}{H_n^{5/4}}$ (Grévesse p. 182 : Pelton $2\text{–}62$, Francis $50\text{–}800$, Kaplan $500\text{–}1000+$) avec gestion des recouvrements (Ex. 2 p. 183) et solveurs micro-centrales **Turgo** ($D/d \ge 4$) & **Michell–Banki** ($1/3 + 2/3$, double impulsion, $\eta = 80\text{–}88\,\%$).
- **Catalogues & moteurs 3D** (`src/data/machines/turbinesCatalog.ts`, `turbineProceduralBuilders.ts`, `Turbine3DViewer.tsx`, `src/data/formulas/libraryData.ts`) :
  - `PELTON_TURBINE_DEFINITION` (9 pièces), `FRANCIS_TURBINE_DEFINITION` (10 pièces) et `KAPLAN_TURBINE_DEFINITION` (13 pièces) enrichis avec la nomenclature Grévesse et indexés avec `src_grevesse` dans la bibliothèque des formules.
- **Interface, graphiques & micro-hydro** (`src/features/turbines/*`) : onglet *Turbines hydrauliques* (`/turbines`) doté de la cascade $H / H_n / H_u$, des triangles des vitesses SVG, de la colline 3D $\eta(Q, N)$, du tableau $n_s$ interactif avec cas d’application Grévesse et du module `MicroHydroPanel` (Turgo & Michell–Banki).
- **Tests & vérifications** : `tests/physics/phase3_turbines.test.ts` enrichi avec les cas numériques de référence Grévesse (Pelton p. 169, Ex. 1–3 p. 183, QCM Q43 p. 277, diffuseur pp. 173–174, Turgo & Michell–Banki pp. 184–189).

---

## 7. Journal de la Phase 4 — Compresseurs & Thermodynamique des gaz (Validée)

- **Thermodynamique & solveurs machines** (`src/physics/machines/compressors.ts`, `src/physics/machines/common.ts`) :
  - Gaz parfaits configurables (Air $\gamma = 1{,}40$, $\text{N}_2$, $\text{CO}_2$, $\text{CH}_4$, $\text{He}$), compression isentropique $T_{2s} = T_1 r^{(\gamma-1)/\gamma}$, travail isentropique $w_s = c_p(T_{2s}-T_1)$, évolution polytropique réelle $w_n$ (limite isotherme $r_s T_1 \ln r$), et étagement inter-refroidi optimal $r_{\text{étage}} = r^{1/N}$.
  - **Compresseur à piston** : rendement volumétrique avec espace mort $\eta_v = 1 - \varepsilon_0(r^{1/n}-1)$, évaluation cinématique bielle-manivelle 4 phases (`expansion`, `suction`, `compression`, `discharge`) et défauts couplés (`ringLeakFault`, `valveLeakFault`).
  - **Compresseur à double vis** : rapport volumétrique interne $V_i$ (pénalité de sous/sur-compression hors $r = V_i^n$), tiroir de régulation de charge ($30\text{–}100\,\%$) et jeu aux rotors.
  - **Compresseur centrifuge** : débit réduit $Q_{\text{corr}}$, carte $r(Q_{\text{corr}})$ avec **ligne de pompage (surge)** et **blocage sonique (choke)**, aubes de pré-rotation IGV et lois de similitude simplifiées sur $N$.
  - **Bilan énergétique fermé du 1er Principe** : $P_{\text{arbre}} = \dot{m}\,c_p(T_{2,\text{final}}-T_1) + \dot{Q}_{\text{rejet}} + P_{\text{méca}}$ vérifié à $< 10^{-9}\text{ kW}$.
- **Catalogues & moteurs 3D Annexe A.3** (`src/data/machines/compressorsCatalog.ts`, `compressorProceduralBuilders.ts`, `Compressor3DViewer.tsx`) :
  - `PISTON_COMPRESSOR_DEFINITION` (10 pièces `PART_<id>`), `SCREW_COMPRESSOR_DEFINITION` (7 pièces) et `CENTRIFUGAL_COMPRESSOR_DEFINITION` (7 pièces), tous dotés de la vue éclatée, du plan de coupe, des repères interactifs et de la synchronisation temps réel de l’angle vilebrequin $\theta \to$ diagrammes ECharts **P–V** et **T–s**.
- **Interface & navigation** (`src/features/compressors/*`, `routing.tsx`, `CommandPalette.tsx`, `libraryData.ts`) : onglet `/compresseurs` indexé dans `Ctrl/Cmd + K` et fiche dédiée `lib_compressors`.
- **Tests & vérifications** : `tests/physics/phase4_compressors.test.ts` (Air $\gamma = 1{,}4$, espace mort, étagement, synchronisation P–V 4 phases, vis $V_i$, centrifuge pompage/blocage et 24 nœuds `PART_<id>` Annexe A.3).

---

## 8. Journal de la Phase 5 — Pédagogie, TP guidés, Démontage 3D & Rapports PDF Courier (Validée)

- **Rapports PDF techniques en police Courier** (`src/services/export/pdfReport.ts`, `src/services/storage/localStore.ts`) :
  - Mise en page d’ingénierie complète en police `'courier'` (`normal`, `bold`, `oblique`) sur `jsPDF` & `jspdf-autotable` : cadre périmétrique de folio, cartouche 2×2 (`REF. FLD-...`, date, auteur, fluide, logo et en-tête personnalisables), bandeaux de section, tableaux numériques alignés à droite, courbes ECharts, figures côte à côte `Fig. 2A` (assemblée) & `Fig. 2B` (éclatée avec repères bleus `1..H`), nomenclature complète des organes et bloc visa/pagination `PAGE X / N`.
- **Captures 3D hors ligne & nomenclature BOM** (`src/components/scientific/three/machine/captureMachineSnapshot.ts`, `buildMachineById.ts`, `UniversalMachine3DViewer.tsx`, `src/services/export/bomExport.ts`, `TpMachineBomSection.tsx`) :
  - Capture instantanée WebGL assemblée et éclatée avec incrustation Canvas2D des repères numérotés alignés sur `definition.hotspots`.
  - Exports **BOM CSV** (UTF-8 `\uFEFF`, séparateur `;`) et **BOM XLSX** sécurisés contre l’injection de formules, plus branchement direct `"Rapport PDF"` depuis les ateliers Pompes, Turbines et Compresseurs vers `TpReportsView` et `HistoryView`.
- **TP guidés & Démontage 3D pas à pas + Quiz** (`src/data/exercises/tpScenariosData.ts`, `machineQuizData.ts`, `GuidedTpScenariosPanel.tsx`, `MachineDisassemblyQuizPanel.tsx`, `ExercisesView.tsx`, `LibraryView.tsx`) :
  - 4 scénarios guidés en 4 étapes (`Observer -> Manipuler -> Mesurer -> Conclure`) reliés à la bibliothèque scientifique et capables de générer un brouillon TP prérempli.
  - Mode démontage/remontage pas à pas selon `explodeOrder` et quiz interactif bimanuel (cliquer la pièce sur la maquette 3D ou identifier l’organe surligné) sur les 10 machines du catalogue.
- **Tests & vérifications** : `tests/physics/phase5_tp_reports.test.ts` vérifiant les 10 nomenclatures `PartRegistry`, l’assainissement CSV/XLSX, les 4 TP guidés, le démontage/quiz 3D et la génération PDF `/Courier` + images embarquées.
- **Prochaine étape** : Maintenance et évolutions hors périmètre v2 (champs OpenFOAM pré-calculés, WebXR, ventilateurs).

---

## 9. Journal de la Phase 6 — Modèles utilisateur, catalogue, qualité et production (Validée)

- **Stockage IndexedDB & validation binaire `.glb`** (`src/services/storage/customGlbStore.ts`) : base `fluidlab_custom_models_db` (`custom_models_meta` + `custom_models_files`), vérification de l’en-tête binaire glTF v2 (`0x46546C67`), seuils Annexe B (`5 Mo` / `150 000` triangles recommandés ; plafond `15 Mo` / `250 000` triangles), export/import JSON sécurisé contre la pollution de prototype.
- **Éclatement automatique & atelier `/modeles-3d`** (`autoExplodeGlb.ts`, `CustomGlb3DViewer.tsx`, `CustomModelsView.tsx`, `CustomModelPartsEditor.tsx`, `loadMachineModel.ts`, `MachineViewer.tsx`) : normalisation studio (`~2,4 m`), détection automatique de l’axe principal et calcul des vecteurs d’éclatement (`auto`, `radial`, `axial_z`, `axial_y`) projetés dans le repère parent de chaque nœud, générateur d’assemblage `.glb` de démonstration via `GLTFExporter` et export PDF Courier + BOM.
- **Catalogue indexé dans `Ctrl/Cmd + K`** (`CommandPalette.tsx`, `App.tsx`) : les 10 machines intégrées (`MACHINE_CATALOG`) et les modèles `.glb` importés par l’utilisateur s’ouvrent directement depuis la palette de commandes vers le bon onglet/sous-type.
- **Qualité, accessibilité, i18n & production** (`src/i18n/`, `SettingsView.tsx`, `AppShell.tsx`, `MachinePartsTree.tsx`, `tests/physics/phase6_custom_glb_quality.test.ts`, `tests/e2e/fluidlab_machines.spec.ts`, `playwright.config.ts`, `vercel.json`) : navigation clavier complète (`role="listbox"`, `ArrowUp`/`ArrowDown`/`Home`/`End`) et descriptions `sr-only`, structure FR (défaut) / EN technique, tests unitaires + suite E2E Playwright prête et bundle vérifié sans import Three.js dans `index-*.js`.





