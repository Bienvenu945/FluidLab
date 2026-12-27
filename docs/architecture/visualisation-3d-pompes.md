# Architecture Three.js — Prévisualisateurs 3D Pompes (FLUIDLAB)

Ce document décrit l’architecture modulaire implémentée dans `src/components/scientific/three/` pour la visualisation 3D WebGL des pompes centrifuges et réseaux multi-pompes.

## 1. Socle technique partagé (`threeUtils.ts`)
- **Initialisation WebGL sécurisée** : `detectSoftwareGl()` adapte automatiquement le coût GPU (pixel ratio, antialiasing, shadows, cadence de rendu `scheduleAfterDraw()`) entre GPU matériel et rasterizer logiciel sans jamais altérer la géométrie.
- **Environnement studio physique** : `setupStudioEnvironment()` utilise `RoomEnvironment` via `PMREMGenerator` (aucun asset HDR externe, zéro risque 404 hors ligne).
- **Palette hydraulique continue** : `sampleHydraulicColor(t, out)` mappe la grandeur physique normalisée $t \in [0, 1]$ (pression locale ou rendement $\eta$) du bleu profond au rouge corail sans allocation mémoire dans la boucle d’animation.
- **Gestion mémoire stricte** : `disposeObject3D(root)` libère systématiquement `BufferGeometry`, `Material` et textures lors de chaque reconstruction de géométrie ou démontage de composant.

## 2. Module 1 — Vue 3D écorchée de pompe centrifuge (`mode="cutaway"`)
- **Structure modulaire** :
  1. `Skid & Motor Group` : châssis ancré au sol (`y = -1.35`), moteur nervuré avec pieds de montage et arbre moteur.
  2. `Impeller Group` : roue centrifuge à 7 aubages courbes extrudés (`ExtrudeGeometry`) + flasque arrière + ogive d’entrée. La vitesse angulaire visuelle suit proportionnellement $N_1$ (tr/min).
  3. `Spiral Volute Cutaway` : volute spirale (`CatmullRomCurve3` + `TubeGeometry`) translucide (`opacity: 0.26`, `depthWrite: false`) débouchant tangentiellement vers la bride de refoulement verticale (`+Y`), avec tubulure d’aspiration axiale (`+Z`).
  4. `Vector & Particle Layer` : flèches 3D (`ArrowHelper`) à l’entrée axiale et au refoulement radial + `InstancedMesh` recyclé (`FLOW_PARTICLE_COUNT = 220`, `frustumCulled = false`) accélérant dans la spirale selon le débit réel $Q$.

## 3. Module 2 — Visualisation 3D de la cavitation (`mode="cavitation"`)
- **Critère physique temps réel** : évalue $\Delta \mathrm{NPSH} = \mathrm{NPSH}_a - \mathrm{NPSH}_r$.
- **Collier de dépression à l’œil d’aspiration** : change dynamiquement de teinte (bleu $\ge 0{,}5\text{ m}$, ambre $< 0{,}5\text{ m}$, rouge $< 0\text{ m}$).
- **Essaim de bulles de vapeur recyclé (`InstancedMesh`, `BUBBLE_COUNT = 200`)** :
  - Invisible (`scale = 1e-4`) tant que $\Delta \mathrm{NPSH} \ge 0{,}8\text{ m}$.
  - Croissance progressive le long des bords d’attaque des aubes lorsque la pression chute sous la marge critique, suivie d’une implosion rapide (effondrement du rayon vers $0$) à l’entrée haute pression de la volute.

## 4. Module 3 — Banc d’essai 3D Série vs Parallèle (`mode="series_parallel"`)
- **Deux groupes moto-pompes (Pompe A & Pompe B)** reliés par collecteurs paramétriques :
  - **Configuration Série (`combineMode="series"`)** : l’aspiration alimente A (bleu basse pression), une conduite inter-étages relie le refoulement de A à l’aspiration de B (pression intermédiaire ambre/émeraude), et B refoule à pression cumulée $H_A + H_B$ (rouge haute pression).
  - **Configuration Parallèle (`combineMode="parallel"`)** : collecteur d’aspiration commun vers A et B, clapets anti-retour cylindriques sur chaque colonne montante de refoulement et collecteur supérieur cumulant les flux $Q_A + Q_B$.

## 5. Surface 3D de rendement (`EfficiencyHill3DChart.tsx`)
- Génère le maillage indexé (`BufferGeometry` avec `vertexColors`) à partir de `computePumpEfficiencyHillSurface(fitEta, N1, Qmax)`, superpose les lignes iso-$Q$ / iso-$N$ en filaire et positionne le marqueur 3D du point de fonctionnement courant $(Q_{\text{op}}, N_1, \eta_{\text{op}})$.
