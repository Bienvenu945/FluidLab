# Documentation FLUIDLAB

Documentation du projet **FLUIDLAB**, laboratoire numérique de mécanique des fluides et des machines hydrauliques et thermiques.

## Repères principaux

- [Cahier des charges](./specifications/cahier-des-charges.md) — vision, périmètre, exigences et feuille de route générale.
- [État technique](./STATE.md) — fonctionnalités recensées, état déclaré et écarts connus.
- [Feuille de route technique](./ROADMAP.md) — plan de réalisation des machines et de leurs outils.
- [Pipeline des modèles 3D](./architecture/pipeline-modeles-3d.md) — préparation CAO, export glTF et intégration hors ligne.
- [Visualisation 3D des pompes](./architecture/visualisation-3d-pompes.md) — organisation des scènes et composants Three.js.

## Organisation

- `specifications/` : cahiers des charges et exigences produit.
- `architecture/` : architecture logicielle et conventions techniques.
- `audits/` : audits historiques, classés par date.
- `ROADMAP.md` et `STATE.md` : documents de pilotage conservés à la racine pour maintenir les références existantes.

## À propos des audits

Les audits sont conservés comme **archives datées**, pas comme description garantie de l'état actuel du code. Ils portent sur des versions ou archives différentes. Leurs constats doivent être revérifiés avant toute décision technique.

## Règles de maintenance

1. Mettre à jour `STATE.md` lorsqu'une fonctionnalité est réellement vérifiée ou qu'un écart est confirmé.
2. Modifier `ROADMAP.md` lorsque les priorités ou critères d'acceptation évoluent.
3. Placer les nouvelles spécifications dans `specifications/`.
4. Placer les décisions et documents d'architecture dans `architecture/`.
5. Conserver les audits historiques dans `audits/`, avec leur date et leur périmètre.
6. Ne pas présenter un audit statique comme une validation par exécution.
