# AUDIT TECHNIQUE ET PRODUIT — FLUIDLAB

**Version du document :** 1.0  
**Base de l'audit :** archive `FluidLab-main` transmise dans la conversation  
**Application :** FluidLab — Laboratoire numérique de mécanique des fluides  
**Objectif :** préparer une évaluation indépendante et approfondie par Claude.

---

## 1. Contexte et objectif

FluidLab est un projet logiciel orienté vers la mécanique des fluides et les outils d'ingénierie. L'objectif de cet audit est d'évaluer sérieusement le produit, au-delà d'une simple appréciation esthétique.

La direction recherchée est celle d'un logiciel professionnel, crédible et cohérent, qui ne donne pas l'impression d'être un assemblage générique de composants ou un tableau de bord produit automatiquement par une intelligence artificielle.

L'application doit développer une identité propre. La rigueur scientifique, la précision des résultats et l'efficacité du travail doivent primer sur les effets visuels.

**Principe directeur : la rigueur scientifique doit être plus visible que les effets visuels.**

## 2. Périmètre et limites de l'audit initial

L'analyse initiale a porté sur l'archive source fournie, et non sur une inspection complète et interactive du site déployé.

Le site communiqué est :

- https://fluid-lab-lemon.vercel.app/

L'outil de consultation n'a pas permis d'inspecter correctement le rendu déployé. Les observations visuelles ci-dessous proviennent donc principalement de l'examen des composants et des styles présents dans le code.

L'archive analysée semble être un instantané du projet. Les chiffres d'inventaire sont des observations statiques, pas des résultats d'exécution.

**Limites importantes :**

- Le build de production n'a pas été exécuté.
- Les tests n'ont pas été lancés.
- Les calculs scientifiques n'ont pas tous été vérifiés indépendamment.
- Les performances réelles, notamment WebGL, n'ont pas été mesurées.
- Le rendu responsive n'a pas été testé sur de vrais appareils.
- Les observations doivent être confirmées par une inspection indépendante.

Il ne faut donc pas interpréter cet audit comme une certification de qualité ou de validité scientifique.

## 3. Inventaire technique initial

L'archive présente notamment les caractéristiques suivantes :

- Environ 56 800 lignes de TypeScript, TSX et CSS recensées.
- 15 modules de tests scientifiques repérés.
- 96 cas de test déclarés.
- 15 sections principales de navigation recensées.
- Plusieurs domaines fonctionnels spécialisés.

Ces chiffres sont issus d'un inventaire statique et doivent être reproduits ou corrigés par l'audit indépendant.

### 3.1 Architecture observée

Les répertoires et domaines suivants ont notamment été identifiés :

- `physics/calculations/` : calculs physiques.
- `physics/units/` : unités et conversions SI.
- `physics/machines/` : modèles liés aux machines.
- `features/` : fonctionnalités et interfaces spécialisées.
- `services/storage/` : persistance et stockage local.

Cette séparation entre logique scientifique, fonctionnalités d'interface et stockage constitue une base architecturale intéressante.

### 3.2 Traçabilité des calculs

Le moteur semble produire des résultats structurés comprenant notamment :

- les données d'entrée ;
- les conversions en unités SI ;
- les formules ;
- les étapes de substitution ;
- les résultats secondaires ;
- les hypothèses et avertissements.

Cette démarche est à préserver et à approfondir. Elle peut devenir un élément distinctif majeur de FluidLab.

### 3.3 Machines et visualisations

L'archive contient des fonctionnalités liées aux machines et à leur représentation, notamment :

- modèles 3D ;
- nomenclatures ;
- pièces identifiables ;
- vues éclatées ;
- simulations de pompes ;
- turbines ;
- compresseurs.

Ces fonctionnalités peuvent contribuer fortement à l'identité d'un véritable laboratoire numérique d'ingénierie.

### 3.4 Stockage et fonctionnement local

Le projet comporte des éléments liés au stockage local, à IndexedDB, aux sauvegardes et au fonctionnement hors ligne. Cette orientation est pertinente pour un outil scientifique qui doit rester utilisable dans des environnements où la connexion n'est pas toujours fiable.

Il reste à vérifier la robustesse des mécanismes de sauvegarde, de restauration, de migration et de gestion des erreurs.

---

## 4. Critique de l'identité visuelle

### 4.1 Risque d'une interface trop démonstrative

L'examen du code a fait ressortir une accumulation possible de :

- micro-animations ;
- effets de survol ;
- surfaces translucides ;
- bordures lumineuses ;
- effets de profondeur ;
- effets décoratifs de type Spotlight ;
- animations d'apparition.

Pris séparément, ces effets ne sont pas nécessairement problématiques. Leur accumulation peut toutefois donner à l'application une apparence de template premium ou de produit généré par IA.

### 4.2 Références de conception

FluidLab pourrait s'inspirer des principes d'interface des logiciels techniques professionnels, sans les copier :

- **MATLAB** : rigueur, outils scientifiques, graphiques et environnement de travail.
- **AutoCAD** : précision, organisation et densité fonctionnelle.
- **ANSYS Fluent** : crédibilité scientifique et visualisation des phénomènes.
- **COMSOL Multiphysics** : hiérarchie technique et cohérence des outils.

L'objectif n'est pas de reproduire leurs interfaces, mais de comprendre comment elles organisent l'information et inspirent confiance.

### 4.3 Direction artistique recommandée

Explorer une identité de type **Engineering Workbench** :

- fond graphite ou gris minéral, sans noir absolu omniprésent ;
- une couleur d'accent principale ;
- couleurs secondaires réservées aux états et aux informations scientifiques ;
- typographie sobre ;
- chiffres tabulaires pour les résultats numériques ;
- grilles techniques discrètes ;
- axes et légendes de graphiques précis ;
- tableaux denses mais lisibles ;
- cartes utilisées uniquement lorsqu'elles représentent une véritable unité fonctionnelle ;
- animations réservées aux phénomènes physiques et aux changements d'état.

### 4.4 Effets à réexaminer

Évaluer la nécessité de conserver ou de réduire :

- curseur personnalisé ;
- effets magnétiques sur les boutons ;
- effets Spotlight systématiques ;
- animations d'apparition répétées ;
- halos lumineux décoratifs ;
- glassmorphism décoratif.

La suppression ne doit pas être automatique : chaque effet doit être évalué selon son utilité, son coût et sa cohérence avec l'identité du produit.

---

## 5. Critique de l'expérience utilisateur

### 5.1 Tableau de bord

Le tableau de bord semble présenter simultanément plusieurs éléments : catégories, raccourcis, indicateurs, activité récente et galerie.

Le risque est de disperser l'attention au lieu d'aider l'utilisateur à accomplir rapidement une tâche.

**Orientation recommandée :** transformer l'accueil en véritable poste de travail scientifique.

Les priorités devraient être :

1. reprendre un travail récent ;
2. démarrer un calcul ;
3. ouvrir un laboratoire ou un module ;
4. consulter les résultats et projets récents ;
5. accéder aux ressources et à la documentation.

Chaque élément doit avoir une fonction claire. Éviter les blocs décoratifs qui n'aident pas l'utilisateur à travailler.

### 5.2 Références de conception dans le code

Dans `DashboardView.tsx`, les commentaires suivants ont été repérés :

- `SnapTube-inspired Focal Hero`
- `SnapTube-style`
- `SnapTube-style Quick Action Grid`

Une inspiration extérieure n'est pas un défaut en soi. Cependant, les codes d'une application de consommation de contenu ne sont pas nécessairement adaptés à un environnement d'ingénierie.

Il est recommandé de repenser ces zones selon les usages d'un laboratoire numérique : outils, projets, calculs, résultats, historique et documentation.

### 5.3 Navigation desktop, tablette et mobile

Une observation initiale indique que `BottomNavBar` est rendu systématiquement dans `AppShell`, alors qu'une barre latérale desktop existe également.

À vérifier en exécution.

Architecture de navigation recommandée :

- **Desktop :** navigation latérale structurée.
- **Mobile :** navigation inférieure limitée aux destinations essentielles.
- **Tablette :** navigation adaptative selon l'espace disponible.

L'objectif est d'éviter les navigations redondantes et de conserver un accès rapide aux fonctions principales.

---

## 6. Observations techniques et qualité logicielle

### 6.1 Dépendances et configuration

Les éléments suivants ont été signalés lors de l'examen initial :

- dépendance `@google/genai` présente, sans utilisation repérée dans les sources examinées ;
- variables Gemini dans `.env.example`, possiblement héritées d'une ancienne configuration ;
- nom de package `react-example` ;
- version de package `0.0.0`.

Ces éléments doivent être vérifiés avant toute suppression ou modification. Il faut distinguer les dépendances réellement inutilisées des usages indirects, scripts, outils ou fonctionnalités conditionnelles.

### 6.2 Taille des composants

Certains composants semblent volumineux. Exemples signalés :

- `DashboardView.tsx` : environ 1 000 lignes ;
- plusieurs panneaux de machines dépasseraient également une taille importante.

Un composant volumineux n'est pas automatiquement mal conçu. Toutefois, lorsque plusieurs responsabilités sont regroupées, les modifications deviennent plus risquées et les tests plus difficiles.

Recommandation : découper selon les responsabilités réelles, sans créer artificiellement une multitude de composants minuscules.

### 6.3 Tests

L'inventaire initial a repéré 15 modules de tests scientifiques et 96 cas déclarés. Un seul fichier de tests E2E aurait été identifié.

Ce constat doit être confirmé par l'auditeur indépendant.

Les tests devraient couvrir plusieurs niveaux :

- tests unitaires des formules ;
- tests des conversions et unités ;
- tests des cas limites ;
- tests d'intégration entre modules ;
- tests des parcours utilisateurs ;
- tests responsive ;
- tests d'accessibilité ;
- tests de non-régression.

Les tests scientifiques sont essentiels, mais ils ne remplacent pas les tests de l'interface et des parcours réels.

---

## 7. Audit scientifique : priorité absolue

Le projet semble inclure plusieurs méthodes et modèles classiques de mécanique des fluides, notamment :

- Hagen–Poiseuille ;
- Colebrook–White ;
- Darcy–Weisbach ;
- Bernoulli ;
- nombre de Reynolds ;
- Hardy–Cross ;
- modèles de pompes ;
- turbines ;
- compresseurs.

Cette liste est un inventaire des éléments repérés, pas une validation de leur implémentation.

### 7.1 Exemple de validation à examiner

Dans `calculateFlowAndVelocity`, l'examen initial a relevé qu'une masse volumique optionnelle invalide ou négative pouvait être remplacée silencieusement par la valeur de l'eau (998,2 kg/m³).

Ce comportement doit être confirmé dans la version actuelle.

Si une donnée est fournie par l'utilisateur mais invalide, le logiciel devrait normalement signaler l'erreur plutôt que la remplacer silencieusement par une valeur par défaut. Une valeur par défaut volontaire doit être distinguée d'une saisie invalide.

### 7.2 Exigences scientifiques recommandées

Pour chaque modèle :

1. associer les équations à des références bibliographiques précises ;
2. documenter les hypothèses ;
3. indiquer les limites de validité ;
4. préciser les unités attendues ;
5. vérifier les conversions ;
6. tester plusieurs cas numériques de référence indépendants ;
7. documenter les méthodes numériques et leurs critères de convergence ;
8. signaler les données manquantes ou incohérentes ;
9. ajouter des tests de non-régression ;
10. rendre les étapes de calcul compréhensibles et vérifiables.

La confiance dans un logiciel scientifique repose sur la possibilité de comprendre et de vérifier ses résultats.

---

## 8. Synthèse des constats et priorités

| Domaine | Constat initial | Priorité proposée |
|---|---|---|
| Validation scientifique | Valeurs invalides potentiellement remplacées silencieusement | Critique |
| Identité visuelle | Accumulation possible d'effets décoratifs | Haute |
| Tableau de bord | Hiérarchie de l'information à clarifier | Haute |
| Tests d'interface | Couverture E2E apparemment limitée | Haute |
| Navigation responsive | Risque de navigation redondante | Haute |
| Architecture des composants | Certains composants très volumineux | Moyenne |
| Dépendances | Éléments potentiellement inutilisés ou hérités | Moyenne |
| Documentation scientifique | Références, hypothèses et limites à renforcer | Haute |
| Performance | Mesures réelles non effectuées | À mesurer |
| Accessibilité | Audit non effectué | À mesurer |

Ces priorités sont des propositions issues de l'analyse initiale. L'audit indépendant devra les confirmer, les reclasser ou les invalider sur la base de preuves.

---

## 9. Feuille de route proposée

### Phase 0 — Fiabilisation

- vérifier les validations scientifiques ;
- examiner les conversions et les cas limites ;
- nettoyer les dépendances après vérification ;
- contrôler la configuration de production ;
- exécuter le build et les tests ;
- établir une base de mesures de performance.

### Phase 1 — Identité visuelle

- définir une charte graphique ;
- repenser le tableau de bord ;
- réorganiser la navigation ;
- normaliser typographie, espacements et composants ;
- réduire les effets décoratifs injustifiés ;
- créer des règles cohérentes pour les graphiques, tableaux et formulaires.

### Phase 2 — Expérience utilisateur

- examiner chaque module ;
- améliorer les formulaires scientifiques ;
- améliorer les tableaux de résultats ;
- uniformiser les graphiques et visualisations 3D ;
- optimiser l'expérience mobile et tablette ;
- clarifier les erreurs, avertissements et états de chargement.

### Phase 3 — Qualité et robustesse

- développer les tests E2E par parcours ;
- renforcer les tests de régression scientifique ;
- effectuer un audit d'accessibilité ;
- mesurer les performances WebGL ;
- vérifier les sauvegardes et restaurations ;
- tester le comportement hors ligne ;
- vérifier les navigateurs et appareils ciblés.

**Recommandation générale :** ne pas recommencer FluidLab depuis zéro. Faire évoluer progressivement l'existant, préserver les fonctionnalités utiles et éviter toute refonte qui détruirait le moteur scientifique ou les modules déjà construits.

---

## 10. Appréciation globale provisoire

| Dimension | Appréciation qualitative |
|---|---|
| Ambition fonctionnelle | Très forte |
| Architecture initiale | Bonne base |
| Travail scientifique | Prometteur, à vérifier |
| Identité visuelle | À différencier |
| Expérience utilisateur | À approfondir |
| Assurance qualité | À renforcer |
| Maturité de production | Non certifiée |

Il ne s'agit pas de notes de certification. Les calculs, le rendu réel, les performances et la robustesse en production restent à vérifier.

### Conclusion

FluidLab ne semble pas manquer de fonctionnalités. Son enjeu principal est de construire une identité cohérente, une meilleure hiérarchie de l'information et une assurance qualité à la hauteur de ses ambitions.

Le produit doit être perçu comme un véritable environnement de travail en ingénierie : précis, fiable, lisible, documenté et utile.

**Règle non négociable : ne jamais sacrifier la rigueur scientifique pour obtenir une interface plus jolie.**

---

# 11. Mission confiée à Claude : audit indépendant

Claude doit traiter ce document comme un **rapport préliminaire**, et non comme une vérité à confirmer.

L'objectif est de réaliser un audit indépendant, critique et fondé sur des preuves du dépôt source et, si possible, de l'application déployée.

## Consignes à Claude

1. Examiner réellement le dépôt et les fichiers concernés avant de conclure.
2. Vérifier chaque constat de ce rapport : confirmer, nuancer ou réfuter.
3. Ne pas inventer de défauts, de fonctionnalités, de mesures ou de résultats de tests.
4. Distinguer clairement :
   - les faits observés ;
   - les hypothèses ;
   - les risques ;
   - les recommandations ;
   - les éléments non vérifiés.
5. Citer les chemins de fichiers et, lorsque possible, les lignes concernées.
6. Exécuter les commandes de build et les tests lorsque l'environnement le permet. Rapporter les commandes et leurs résultats exacts.
7. Ne pas modifier le code pendant l'audit, sauf demande explicite ultérieure.
8. Ne pas proposer une refonte complète par réflexe.
9. Préserver les fonctionnalités, le moteur scientifique et les choix techniques pertinents.
10. Privilégier des recommandations concrètes, hiérarchisées et vérifiables.

## Livrables attendus

### A. Audit du produit et de l'interface

- identité visuelle ;
- cohérence des composants ;
- navigation ;
- hiérarchie de l'information ;
- ergonomie des modules ;
- responsive design ;
- accessibilité ;
- signes de design générique ou artificiel.

### B. Audit technique

- architecture ;
- qualité et maintenabilité du code ;
- dépendances ;
- gestion des erreurs ;
- stockage local ;
- sécurité côté client ;
- performance ;
- build et déploiement.

### C. Audit scientifique

- exactitude des équations implémentées ;
- cohérence dimensionnelle ;
- conversions d'unités ;
- hypothèses et domaines de validité ;
- méthodes numériques ;
- cas limites ;
- références bibliographiques ;
- tests indépendants.

### D. Plan d'action

Pour chaque problème :

| Champ | Attendu |
|---|---|
| Problème | Description précise |
| Preuve | Fichier, ligne, capture ou résultat de test |
| Gravité | Critique, haute, moyenne ou faible |
| Impact | Conséquence pour l'utilisateur ou le produit |
| Correction | Action concrète |
| Risque de régression | Ce qu'il faut protéger |
| Critère d'acceptation | Comment vérifier que la correction est réussie |

### E. Verdict final

Claude devra conclure sur :

- les forces réelles de FluidLab ;
- ses faiblesses les plus importantes ;
- les risques avant mise en production ;
- les améliorations à fort impact ;
- ce qu'il faut absolument conserver ;
- ce qu'il faut supprimer ou simplifier ;
- les priorités de développement.

## Résultat recherché

Faire de FluidLab un logiciel de mécanique des fluides avec une identité propre, une expérience professionnelle et une base scientifique vérifiable.

Il ne s'agit pas de rendre l'application simplement plus moderne ou plus spectaculaire. Il s'agit de la rendre plus crédible, plus utile, plus rigoureuse et plus aboutie.

**FluidLab doit ressembler à un produit d'ingénierie conçu avec intention, pas à une interface générique générée par IA.**
