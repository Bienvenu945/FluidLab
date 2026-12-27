# Pipeline de préparation et d’optimisation des modèles 3D (`docs/architecture/pipeline-modeles-3d.md`)

Ce document formalise la convention CAO → glTF appliquée aux machines hydrauliques et thermiques dans FLUIDLAB afin de garantir la compatibilité avec `MachineViewer`, l’éclatement automatique/guidé et le fonctionnement 100 % hors ligne (PWA).

---

## 1. Sources CAO acceptées
- Logiciels CAO : **SolidWorks**, **Autodesk Fusion**, **FreeCAD** ou modèles libres compatibles (STEP / IGES / BREP).
- Export recommandé depuis la CAO : format **STEP (AP214 / AP242)** afin de conserver l’arbre d’assemblage par pièce.

## 2. Préparation et nettoyage (Blender / FreeCAD)
1. Importer l’assemblage STEP dans FreeCAD ou Blender.
2. **Simplification géométrique** : supprimer la visserie redondante, les chanfreins microscopiques, les filetages non visibles et les conduits internes sans rôle pédagogique.
3. **Décimation** : réduire le maillage tout en conservant les courbures fonctionnelles (aubes, volute, aubages directeurs, segments).
4. **Séparation par pièce** : **une pièce mécanique = un nœud `Object3D` distinct**, avec son pivot centré sur sa géométrie propre ou aligné sur l’axe principal selon sa cinématique.

## 3. Convention de nommage, repère et échelle
- **Nom des nœuds** : obligatoirement préfixé par `PART_<id>`, conformément à l’Annexe A de `docs/ROADMAP.md` (ex. `PART_casing_volute`, `PART_impeller`, `PART_mechanical_seal`, `PART_shaft`).
- **Repère orthonormal standard glTF** :
  - Axe **+Z** : axe principal de rotation de l’arbre (côté aspiration vers `+Z`, moteur vers `-Z`).
  - Axe **+Y** : verticale vers le haut (refoulement radial des pompes centrifuges vers `+Y`).
  - Axe **+X** : axe transversal droit.
- **Unités** : **mètres (m)** à l’échelle 1:1 (ou échelle uniforme normalisée à la racine).
- **Origine `(0, 0, 0)`** : centre géométrique de l’arbre au droit de la roue / du premier étage.

## 4. Export `.glb` et compression locale (sans CDN)
1. Exporter en **glTF binaire (`.glb`)** avec application des transformations (`Apply Scale & Rotation`).
2. Compresser avec **`gltf-transform`** (compression géométrique **Draco** ou **Meshopt** et réduction des textures éventuelles à $\le 512 \times 512$ px) :
   ```bash
   npx @gltf-transform/cli optimize entree.glb public/models/machine.glb --compress meshopt
   # ou avec Draco :
   npx @gltf-transform/cli draco entree.glb public/models/machine.glb
   ```
3. Décodeurs embarqués localement dans l’application :
   - **Draco** : `/public/decoders/draco/` (`draco_decoder.js`, `draco_decoder.wasm`, `draco_wasm_wrapper.js`).
   - **Meshopt** : intégré directement via `three/addons/libs/meshopt_decoder.module.js` dans le chunk `vendor-three`.
   - Service Worker Workbox (`vite.config.ts`) : fichiers `.glb/.gltf/.bin` exclus du precache initial et servis en `CacheFirst` sous `fluidlab-3d-models`.

## 5. Budgets géométriques et mémoire
- **Plafond maximal par machine** : **150 000 triangles** et **5 Mo** pour le fichier `.glb`.
- **Cible mobile recommandée** : **< 80 000 triangles** et **< 2 Mo**.
- **Repli procédural obligatoire** : toute `MachineDefinition` déclare un `proceduralBuilder` ; si `modelUrl` est absent ou introuvable hors ligne, `loadMachineModel` bascule automatiquement sur le modèle procédural nommé `PART_<id>`.

## 6. Traçabilité des licences
Tout modèle tiers ou CAO ajouté dans `public/models/` doit être renseigné au préalable dans `public/models/LICENSES.md` (fichier, auteur, source, licence compatible MIT/BSD/Apache/CC-BY/CC0). Tout modèle à usage non commercial ou interdisant l’intégration applicative est refusé.

## 7. Import libre utilisateur (`.glb` en IndexedDB & éclatement automatique — Phase 6)
1. Dans l’espace **Modèles 3D personnalisés** (`/modeles-3d`), l’utilisateur peut déposer par glisser-déposer n’importe quel assemblage glTF binaire (`.glb`) issu de SolidWorks, Autodesk Fusion ou Blender, même sans métadonnées `PART_<id>` préparées à l’avance.
2. **Validation & persistance hors ligne** : `validateGlbBinaryBuffer` vérifie l’en-tête binaire glTF v2 et les limites (`<= 5 Mo` / `<= 150 000` triangles recommandés ; plafond WebGL strict `15 Mo` / `250 000` triangles) avant stockage dans la base IndexedDB `fluidlab_custom_models_db`.
3. **Normalisation & éclatement automatique (`autoExplodeGlb.ts`)** : la scène est normalisée autour de l’origine (`~2,4 m`), chaque nœud logique reçoit un identifiant déterministe, puis `computeAutoExplodeForNodes` calcule l’éclatement selon les centroïdes (`auto`, `radial`, `axial_z`, `axial_y`) dans le repère parent de chaque pièce.
4. **Édition & échange JSON** : l’utilisateur peut renommer les pièces, modifier le groupe, le rôle et le vecteur `[X, Y, Z]`, exporter/réimporter la configuration JSON et générer un rapport technique PDF Courier avec nomenclature BOM.

