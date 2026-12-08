# FLUIDLAB — État technique du dépôt (`docs/STATE.md`)

Dernière mise à jour : Phase 3 (Machines réceptrices — turbines Pelton, Francis et Kaplan 3D, triangles des vitesses, cavitation Thoma et assistant H/Q/n_s — Feuille de route v2)

## 1. Ce qui est déjà livré et validé

### Socle scientifique, unités SI & moteurs de calcul
- **Système SI strict & validation** (`src/physics/units/units.ts`) : conversions réversibles, gestion des divisions par zéro, bornes physiques et formatage virgule française.
- **15 calculateurs SI** (`src/physics/calculations/engine.ts`, `instruments_networks.ts`, `books_models.ts`) : section circulaire, débit/vitesse, masse volumique, hydrostatique, Reynolds, Bernoulli, pertes de charge Darcy–Weisbach + Colebrook–White itératif, Venturi, tube de Pitot, diaphragme ISO 5167, conduites parallèles, NPSHa, pompe volumétrique, Stokes/Poiseuille, gaz compressible.
- **Mode « Personnalisé » et corrélations $f(T)$** (`src/physics/fluids/customFluid.ts`, `fluidCorrelations.ts`, `FluidTemperaturePicker.tsx`) : couplage $\mu = \rho \nu$ en temps réel, propriétés dépendantes de la température pour eau, air, eau glycolée et eau de mer.
- **Analyse de pompes** (`src/physics/calculations/pumps.ts`, `src/physics/machines/pumps.ts`) : régression OLS polynomiale ($H(Q)$, $P_{abs}(Q)$, $\eta(Q)$, $NPSHr(Q)$), recherche du point de fonctionnement, lois d’affinité, associations série/parallèle, cavitation ($NPSHa(Q)$ dynamique), défauts couplés et pompes volumétriques/axiale.
- **Turbines hydrauliques** (`src/physics/machines/turbines.ts`) : solveurs Pelton, Francis et Kaplan (équation d’Euler, triangles des vitesses entrée/sortie, $n_q$ / $n_s$, cavitation Thoma $\sigma_{\text{inst}}$ vs $\sigma_{\text{crit}}$, vitesse d’emballement, bilan énergétique strict $P_h - P_{\text{pertes}} = P_{\text{arbre}}$ et assistant de sélection `recommendTurbineType`).
- **Réseaux maillés Hardy–Cross** (`src/physics/calculations/hardyCross.ts`) : solveur Darcy–Weisbach + Colebrook–White conservant les lois de nœuds et de mailles, présets urbain et pédagogique.
- **Import tabulaire & rapports PDF** (`src/services/data/tabularImport.ts`, `src/services/export/pdfReport.ts`) : import CSV/XLSX sécurisé contre l’injection de formules, export PDF avec logo et en-tête personnalisable (`PdfBrandingSettings`), export SVG/PNG des courbes.

### Interface scientifique, visualisation 3D & persistance
- **Thème & ergonomie adaptative** (`src/index.css`, `src/components/layout/AppShell.tsx`) : mode clair/système/sombre, tiroir latéral repliable sur mobile/tablette, grilles fluides, barre de commandes `Ctrl/Cmd + K` (`CommandPalette.tsx`).
- **Formules KaTeX** (`src/components/scientific/MathFormula.tsx`) : rendu typographique de toutes les équations, substitutions et avertissements.
- **Courbes 2D/3D ECharts** (`MoodyDiagram.tsx`, `HydraulicProfileChart.tsx`, `ScientificChart.tsx`) : diagramme de Moody log-log temps réel, profil piézométrique et ligne de charge, bouton plein écran et export image.
- **Moteur 3D machines générique & vue éclatée** (`src/components/scientific/three/machine/`, `src/data/machines/catalog.ts`, `turbinesCatalog.ts`, `src/physics/machines/common.ts`) : `MachineViewer` (tactile 1/2 doigts, plein écran, réinitialisation caméra, repli WebGL SVG, respect de `prefers-reduced-motion`), `loadMachineModel` (GLTFLoader + Draco local `/public/decoders/draco/` + MeshoptDecoder + repli procédural), `PartRegistry` (`PART_<id>`), `ExplodedController`, `SectionPlaneController`, `HotspotLayer`, `MachinePartsTree` et `PartInfoPanel`.
- **Scènes Three.js existantes** (`src/components/scientific/three/`) : `Pump3DViewer.tsx`, `PumpFamily3DViewer.tsx`, `Turbine3DViewer.tsx` (Pelton 9 pièces, Francis 10 pièces, Kaplan 13 pièces — Annexe A.2), `FluidFlow3DViewer.tsx`, `EfficiencyHill3DChart.tsx`.
- **Pipeline CAO & licences** : `docs/MODELS_PIPELINE.md` et `public/models/LICENSES.md`.
- **Hors-ligne & stockage** (`vite.config.ts`, `indexedDbStore.ts`, `localStore.ts`) : PWA Workbox sans CDN externe, synchronisation multi-onglets `BroadcastChannel`, historique et projets sauvegardés.
- **Périmètre respecté** : aucune trace d’assistant IA dans l’interface (`@google/genai` exclu du code actif).

---

## 2. Écarts et manques par rapport à la feuille de route v2 (`docs/ROADMAP.md`)

| Domaine | État actuel | Cible Feuille de route v2 | Phase cible |
|---|---|---|---|
| Architecture 3D machines & éclaté | `MachineViewer`, `PartRegistry`, `ExplodedController`, `SectionPlane`, `HotspotLayer`, `PartInfoPanel`, `loadMachineModel` livrés ; `Pump3DViewer` migré | — (Phase 1 validée) | Phase 1 (Livrée) |
| Pompes enrichies | Centrifuge couplée ($N$, rognage $D_2$, bague usée, désamorçage, banc d’essai virtuel) + engrenages, piston et axiale 3D | — (Phase 2 validée) | Phase 2 (Livrée) |
| Turbines hydrauliques | Pelton, Francis, Kaplan (`physics/machines/turbines.ts`), triangles de vitesses, choix par $n_s$, colline $\eta(Q, N)$ et scènes 3D éclatées Annexe A.2 | — (Phase 3 validée) | Phase 3 (Livrée) |
| Compresseurs | Absents | Piston, vis, centrifuge (`physics/machines/compressors.ts`), cycles $P$–$V$ et $T$–$s$ synchronisés, pompage/blocage | Phase 4 |
| Scénarios TP, démontage & quiz | Rapports TP et exercices généraux présents ; pas de mode démontage guidé 3D ni nomenclature PDF | Scénarios guidés, mode démontage pas à pas, quiz pièces, captures 3D + nomenclature CSV/XLSX/PDF | Phase 5 |
| Import `.glb` utilisateur | Absent | Glisser-déposer `.glb` stocké en IndexedDB, éclatement automatique radial/axial, catalogue indexé dans `Ctrl/Cmd + K` | Phase 6 |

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
- **Documentation** : `docs/MODELS_PIPELINE.md` (Annexe B) et `public/models/LICENSES.md`.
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
- **Prochaine étape** : Phase 4 — Compresseurs, turbines thermiques (vapeur/gaz, Grévesse pp. 222–269) et machines à fluides compressibles.




