# Licences et provenance des modèles 3D (`public/models/LICENSES.md`)

Chaque ressource 3D (`.glb`, `.gltf`, `.bin`) placée dans `public/models/` doit figurer dans le tableau ci-dessous avant d’être référencée par `src/data/machines/catalog.ts`.

| Identifiant machine | Fichier | Source / Auteur | Licence | Notes techniques |
|---|---|---|---|---|
| `centrifugal-pump-iso` | *(Repli procédural actif par défaut)* | Équipe FLUIDLAB (géométrie Three.js paramétrique) | MIT | Modèle procédural 21 pièces (`PART_<id>`) conforme Annexe A.1. Prêt à être remplacé par `public/models/centrifugal_pump.glb` lorsqu’un fichier STEP/glTF est ajouté. |

## Règles d’ajout d’un nouveau fichier `.glb`
1. Vérifier que la licence autorise la redistribution dans une application web/mobile commerciale ou éducative (`CC0`, `CC BY 4.0`, `MIT`, `Apache-2.0`, `BSD`).
2. Refuser strictement toute ressource `CC-BY-NC` ou propriétaire sans autorisation écrite.
3. Optimiser le fichier selon `docs/MODELS_PIPELINE.md` (< 150 000 triangles, < 5 Mo) et valider les noms `PART_<id>` dans `PartRegistry`.
