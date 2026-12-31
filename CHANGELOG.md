# Changelog — FLUIDLAB

## Giga Update 2026 (Engineering Evolution)

> Note : le numéro de version `package.json` reste à `1.0.0` jusqu’à confirmation explicite du propriétaire du projet pour le passage à `2.0.0`.

### Modifié / Ajouté
- **Identité visuelle & PWA (Étape 1)** : nouvelles icônes officielles `#1045ad` (`pwa-brand-192x192.png`, `pwa-brand-512x512.png`, `pwa-brand-maskable-512x512.png`, `apple-touch-icon.png`, `favicon-64.png`, `icon.svg`) et nettoyage des anciennes références.
- **Nettoyage des séparateurs `|` (Étape 2)** : remplacement ciblé des séparateurs décoratifs `|` par des mises en page `flex-wrap`, des lignes `group-row`, des bordures discrètes ou des puces typographiques `·` dans le pied de page, les pompes, les schémas hydrauliques, la palette de commandes, les rapports PDF/TP, la recherche RAG et les modules d’analyse (opérateurs mathématiques et types TypeScript préservés).
- **Markdown & LaTeX (Étape 3)** : prise en charge du Markdown inline sécurisé (`**gras**`, `*italique*`, `` `code` ``) directement dans `MathText` en nœuds React purs, sans altérer les segments KaTeX `$...$` et `$$...$$`.
- **Prévisualisation 3D (Étape 4)** : message officiel *« Prévisualisation 3D indisponible »* appliqué uniformément aux 8 panneaux de `LazyThreeViewers.tsx`, sans initialisation de scène Three.js/WebGL.
- **Graphiques 2D ECharts (Étape 5)** : enregistrement de `LegendComponent` dans `echartsSetup.ts`.
- **Catalogue de ressources externes (Étapes 6–8)** : ajout de `src/data/library/externalCatalogData.ts` (9 plateformes institutionnelles en libre accès : OpenStax, MIT OCW, Wikilivres FR, NIST, Wikimedia Commons, Engineering ToolBox) affiché séparément dans `LibraryRegistryPanel.tsx` avec le statut explicite « En ligne uniquement ».
- **Exercices & Quiz (Étape 9)** : ajout de 4 nouveaux exercices vérifiés numériquement (similitude des pompes, coup de bélier Joukowsky, puissance turbine hydraulique, QCM cavitation).
- **À propos de cette version (Étape 13)** : mise à jour de `DashboardAboutModal.tsx` et ajout de la suite de tests `tests/physics/giga_update_2026.test.ts`.
