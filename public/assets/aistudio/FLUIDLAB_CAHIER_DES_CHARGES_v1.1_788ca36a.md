# FLUIDLAB — Cahier des charges officiel
## Giga Update 2026 · Engineering Evolution

**Version du document :** 1.1 (protocole pour agent IA)  
**Version cible de l’application :** 2.0.0 (proposition à confirmer)  
**Période :** Décembre 2026  
**Statut :** Cahier des charges de référence — réalisation progressive  
**Application :** [FLUIDLAB](https://fluid-lab-lemon.vercel.app)  
**Dépôt :** [Bienvenu945/FluidLab](https://github.com/Bienvenu945/FluidLab)

---

## 0. PROTOCOLE OBLIGATOIRE POUR L’AGENT IA

> Cette section est prioritaire sur tout le reste du document. En cas de contradiction, applique la section 0 puis signale la contradiction.

### 0.1 Ton rôle
Tu interviens sur une application **existante et en ligne**. Tu la modifies ; tu ne la recrées pas. Ce document décrit la destination complète, **pas le travail d’une seule réponse**.

### 0.2 Une seule étape à la fois
- Tu travailles uniquement sur l’étape (tableau de la section 17) que le propriétaire nomme.
- Si aucune étape n’est nommée, tu fais l’étape 0 (audit) et rien d’autre.
- À la fin de l’étape, tu rends le rapport (0.6), puis tu **t’arrêtes** et attends « VALIDÉ ».
- Un problème vu hors de l’étape est noté dans le rapport, pas corrigé.

### 0.3 Avant d’écrire du code
1. Lis les fichiers concernés en entier.
2. Liste les fichiers que tu vas modifier et pourquoi.
3. Décris le comportement actuel, puis le comportement visé.
4. Si un fichier, une fonction ou une information manque, dis-le et pose la question. N’invente rien.

### 0.4 Interdictions absolues
- Réécrire l’application ou un fichier entier quand une modification ciblée suffit.
- Laisser du code abrégé (« // reste inchangé », « … »), des TODO ou des fonctions vides présentées comme terminées.
- Utiliser de fausses données, de faux boutons ou de fausses simulations.
- Changer la pile technique, ajouter une dépendance ou une API externe (**y compris l’API Gemini**) sans accord écrit.
- Modifier une formule ou le moteur scientifique hors d’une demande explicite, avec tests.
- Supprimer un fichier, une route, une fonctionnalité ou des données utilisateur.
- Modifier, désactiver ou contourner un test ou un workflow CI pour le faire « passer ».
- Changer le numéro de version, fusionner une branche ou déployer.
- Inventer un auteur, un livre, une URL, une licence, une norme ou une valeur physique.

### 0.5 Honnêteté sur les vérifications
Chaque vérification porte l’un de ces statuts :
- **EXÉCUTÉ – RÉUSSI** : commande lancée, sortie réelle copiée dans le rapport ;
- **EXÉCUTÉ – ÉCHEC** : erreur réelle copiée ;
- **NON EXÉCUTÉ** : tu ne peux pas la lancer ; donne au propriétaire la commande ou la manipulation à faire.

Relire le code n’est pas le tester. Une étape avec un échec ou une vérification indispensable non exécutée n’est **pas terminée**. Si tu ne peux pas créer de branche, de pull request ou de fichier image, dis-le clairement au lieu de faire semblant.

### 0.6 Rapport obligatoire en fin d’étape
1. Étape traitée.
2. Fichiers lus.
3. Fichiers modifiés, avec la raison.
4. Vérifications, avec leur statut (0.5).
5. Critères d’acceptation : chacun marqué OUI, NON ou NON VÉRIFIÉ, avec la preuve.
6. Problèmes restants et questions.
7. Comment le propriétaire peut tester sur téléphone.

---

## 1. Vision et objectifs

FLUIDLAB doit évoluer d’une collection de calculateurs scientifiques vers une plateforme universitaire et professionnelle d’ingénierie, consacrée notamment à la mécanique des fluides, à l’hydraulique, aux machines et aux disciplines techniques connexes.

La Giga Update vise à améliorer simultanément :

- la fiabilité scientifique et la lisibilité des résultats ;
- l’expérience utilisateur sur mobile et ordinateur ;
- les graphiques et les outils d’analyse 2D ;
- la richesse des ressources pédagogiques ;
- la qualité de la galerie scientifique ;
- le fonctionnement hors ligne et l’installation PWA ;
- la documentation, la maintenabilité et les tests.

### Principes directeurs

1. Préserver les calculs, les données et les fonctionnalités existantes.
2. Ne pas remplacer une fonctionnalité opérationnelle par une simple décoration.
3. Privilégier les solutions gratuites, libres ou déjà présentes dans le projet.
4. Maintenir une identité visuelle cohérente fondée sur le bleu profond du logo FLUIDLAB.
5. Éviter les animations et dépendances lourdes qui n’apportent pas de valeur fonctionnelle.
6. Concevoir une expérience cohérente sur téléphone et ordinateur.
7. Réaliser les changements progressivement, avec validation à chaque étape.
8. Ne jamais déclarer une fonctionnalité terminée sans vérification.

---

## 2. Périmètre technique de référence

Le dépôt actuel est une application React/PWA. Les choix techniques existants doivent être conservés sauf justification documentée.

| Domaine | Technologie présente | Orientation |
|---|---|---|
| Interface | React 19, TypeScript | Conserver |
| Bundler | Vite | Conserver |
| Styles | Tailwind CSS 4 | Conserver |
| Graphiques | Apache ECharts | Améliorer la configuration et les composants |
| Mathématiques | KaTeX | Fiabiliser le rendu |
| PWA | vite-plugin-pwa, Workbox | Corriger le manifeste et les caches |
| Stockage | localStorage, IndexedDB | Structurer et préserver les données |
| Rapports | jsPDF | Améliorer les rapports |
| Visualisation 3D | Three.js | Ne pas initialiser les vues 3D dans cette édition |
| Tests | Vitest, Playwright | Renforcer les tests |
| Serveur | Express | Conserver sauf nécessité démontrée |

**Règle d’architecture :** ne pas introduire une seconde bibliothèque de graphiques ou de rendu mathématique sans démontrer un besoin que les outils existants ne peuvent pas satisfaire.

---

## 3. Identité visuelle et installation PWA

### 3.1 Problème

Après installation de FLUIDLAB depuis Chrome, l’ancienne icône de l’application peut encore apparaître alors que le logo du site a été modifié.

### 3.2 Exigences

- Utiliser le nouveau logo comme source graphique officielle.
- Vérifier et remplacer les icônes PWA 192 × 192 et 512 × 512.
- Vérifier l’icône maskable 512 × 512.
- Vérifier le favicon et l’Apple Touch Icon.
- Contrôler les chemins d’icônes dans le manifeste web.
- Vérifier les références aux anciennes icônes dans le dépôt.
- Mettre en place une stratégie de cache et de versionnement adaptée.
- Vérifier la mise à jour du service worker.
- Préserver les données locales lors d’une mise à jour.
- Tester le comportement sur Chrome Android et sur ordinateur.

### 3.3 Critères d’acceptation

- Une nouvelle installation affiche le nouveau logo.
- Une installation existante reçoit correctement les ressources mises à jour lorsque le navigateur renouvelle son installation.
- Les icônes sont nettes, centrées et adaptées aux différents masquages.
- Aucun ancien logo ne subsiste dans les emplacements actifs.
- Les données utilisateur ne sont pas effacées par la mise à jour.

**Précaution :** le navigateur et Android peuvent conserver une icône déjà installée. Le renouvellement des fichiers et du manifeste doit être testé ; il ne faut pas promettre qu’un simple changement de fichier remplace immédiatement toutes les icônes déjà mises en cache par le système.

---

## 4. Nettoyage des séparateurs parasites « | »

### 4.1 Objectif

Supprimer les caractères `|` utilisés comme séparateurs décoratifs dans les résultats, les résumés et les informations de l’interface lorsqu’ils nuisent à la lisibilité.

### 4.2 Présentation attendue

Privilégier :

- des cartes de résultats ;
- des tableaux structurés ;
- des libellés et valeurs alignés ;
- des espacements cohérents ;
- des séparateurs visuels discrets ;
- des listes et sections clairement hiérarchisées.

### 4.3 Précautions

Ne pas supprimer les pipes qui ont une signification réelle dans :

- les expressions mathématiques ;
- les valeurs absolues ;
- les opérateurs logiques ;
- les tableaux Markdown ;
- les extraits de code ;
- les notations scientifiques.

Aucun remplacement global et aveugle des caractères ne doit être effectué.

### 4.4 Critères d’acceptation

- Les séparateurs décoratifs sont supprimés dans les zones ciblées.
- Les opérateurs mathématiques et le contenu de code restent intacts.
- Les résultats restent compréhensibles et bien alignés.
- Les textes longs se replient correctement sur les écrans étroits.

---

## 5. Rendu Markdown et LaTeX

### 5.1 Objectif

Éliminer les cas où les astérisques, marqueurs Markdown ou expressions LaTeX apparaissent bruts au lieu d’être formatés.

### 5.2 Types de contenu à gérer

**Markdown :**

- titres et sous-titres ;
- paragraphes ;
- emphase et gras ;
- listes ordonnées et non ordonnées ;
- tableaux ;
- liens ;
- blocs de code et citations.

**Mathématiques :**

- formules en ligne et en bloc ;
- fractions et racines ;
- indices et exposants ;
- lettres grecques ;
- sommes, intégrales et limites ;
- matrices ;
- équations longues et systèmes.

**Contenu technique :**

- unités SI ;
- symboles physiques ;
- variables ;
- notations et expressions de code.

### 5.3 Exigences

- Fiabiliser le rendu avec KaTeX déjà présent dans le projet.
- Définir clairement les délimiteurs mathématiques pris en charge.
- Distinguer le Markdown du contenu mathématique.
- Éviter les transformations globales de `*`, `_`, `|` et `\`.
- Gérer les formules longues sans débordement horizontal de la page.
- Prévoir un affichage de repli lisible si une formule est invalide.
- Sécuriser les contenus provenant de ressources externes.
- Tester les contenus français et les notations scientifiques.

### 5.4 Critères d’acceptation

Aucun marqueur Markdown brut ne doit rester visible lorsqu’il est censé être interprété. Les formules valides doivent être correctement rendues et les erreurs doivent être présentées proprement.

---

## 6. Prévisualisation 3D indisponible dans cette édition

### 6.1 Décision

Les panneaux de prévisualisation 3D ne doivent pas initialiser les moteurs de rendu dans cette version. Les modules et points d’intégration nécessaires à une réactivation future doivent être conservés.

### 6.2 Message officiel

> **Prévisualisation 3D indisponible**  
> La prévisualisation 3D n’est pas disponible dans cette version de FLUIDLAB. Veuillez patienter jusqu’à une prochaine version pour retrouver cette fonctionnalité.

### 6.3 Exigences

- Appliquer le même message à tous les panneaux de prévisualisation concernés.
- Ne pas lancer de scène Three.js, de canvas WebGL ou de chargement de modèles dans ces panneaux.
- Ne pas supprimer les calculateurs associés.
- Ne pas supprimer les données métier ou les modèles scientifiques.
- Ne pas casser les routes, menus ou liens vers les modules.
- Ne pas afficher de fausse animation ou de fausse simulation.
- Conserver une structure permettant une réactivation ultérieure.

### 6.4 Critères d’acceptation

Les panneaux concernés affichent le message officiel et n’initialisent aucun rendu 3D. Les calculs et fonctionnalités non dépendants de la visualisation restent opérationnels.

---

## 7. Graphiques scientifiques 2D

### 7.1 Vision

Améliorer les graphiques pour atteindre une présentation sobre, précise et interactive, inspirée de la lisibilité d’outils tels que GeoGebra, mais adaptée aux besoins de l’ingénierie.

La bibliothèque Apache ECharts existante est conservée.

### 7.2 Fonctions générales

- Axes X et Y gradués.
- Unités physiques clairement affichées.
- Grille principale et secondaire discrète.
- Plusieurs courbes sur un même graphique.
- Légendes interactives.
- Zoom et déplacement.
- Lecture précise des coordonnées.
- Infobulles lisibles.
- Points expérimentaux et théoriques.
- Échelles linéaires et logarithmiques lorsque pertinentes.
- Adaptation responsive.
- Export PNG, SVG et CSV lorsque techniquement pris en charge.

### 7.3 Prévention des chevauchements

- Éviter les étiquettes redondantes.
- Adapter la densité des graduations à la taille disponible.
- Utiliser des infobulles pour les valeurs détaillées.
- Décaler ou masquer intelligemment les annotations qui se chevauchent.
- Prévoir une légende repliable ou déplaçable.
- Ne pas afficher toutes les valeurs de chaque point lorsque cela nuit à la lecture.
- Permettre de sélectionner une courbe pour en examiner les valeurs.

### 7.4 Fonctions scientifiques avancées

Lorsque les données et modèles le permettent :

- interpolation ;
- régression ;
- recherche de maxima et minima ;
- détection d’intersections ;
- lignes de référence ;
- comparaison théorie/expérience ;
- incertitudes et intervalles de confiance ;
- export des données sources.

Ces fonctions doivent préciser leur méthode et ne doivent pas être appliquées automatiquement à des données incompatibles.

### 7.5 Graphiques prioritaires

- Courbes de pompes H(Q), P(Q) et η(Q).
- Courbes de turbines.
- Diagrammes thermodynamiques.
- Pertes de charge.
- Évolution du nombre de Reynolds.
- Pression, température, vitesse et débit.
- Caractéristiques de compresseurs.

### 7.6 Critères d’acceptation

Les axes, unités, légendes et valeurs sont lisibles sur mobile et desktop. Les annotations ne se chevauchent pas de façon gênante. Les interactions et exports sont testés.

---

## 8. Bibliothèque universitaire approfondie

### 8.1 Vision

Créer une bibliothèque structurée destinée aux étudiants, enseignants et praticiens. Le contenu doit être exact, pédagogique, vérifiable et correctement référencé.

### 8.2 Disciplines prioritaires

1. Mécanique des fluides.
2. Hydraulique générale.
3. Machines hydrauliques.
4. Thermodynamique.
5. Transfert thermique.
6. Mécanique générale.
7. Résistance des matériaux.
8. Électricité et électrotechnique.
9. Électronique.
10. Automatisme et régulation.
11. Mécanique industrielle.
12. Métrologie et instrumentation.
13. Maintenance industrielle.
14. Dessin technique et CAO.
15. Mathématiques appliquées.
16. Physique générale.

### 8.3 Niveaux pédagogiques

- Initiation.
- Universitaire.
- Avancé.
- Professionnel.

### 8.4 Types de ressources

- Cours structurés.
- Fiches de synthèse.
- Manuels et ouvrages légalement redistribuables.
- Fiches techniques.
- Exercices corrigés.
- Études de cas.
- Illustrations et schémas.
- Références bibliographiques.
- Documents pratiques et formulaires.

### 8.5 Métadonnées obligatoires

Chaque ressource intégrée doit comporter, selon disponibilité :

- identifiant unique ;
- titre ;
- description ;
- discipline et catégorie ;
- niveau ;
- langue ;
- auteur ou organisme ;
- source ;
- licence et conditions d’utilisation ;
- mots-clés ;
- statut de disponibilité hors ligne.

### 8.6 Qualité du contenu

- Éviter les doublons.
- Vérifier les formules et unités.
- Identifier les hypothèses.
- Donner les références bibliographiques.
- Distinguer les explications pédagogiques des normes officielles.
- Ne pas inventer d’auteurs, de sources ou de références.
- Signaler les contenus à vérifier.

---

## 9. Catalogue de ressources externes

### 9.1 Objectif

Compléter les ressources intégrées par un catalogue de ressources universitaires et techniques accessibles sur Internet.

### 9.2 Sources à examiner

- OpenStax.
- MIT OpenCourseWare.
- Wikibooks.
- Wikimedia Commons.
- Internet Archive, selon les droits applicables.
- Dépôts universitaires en libre accès.
- Documentation publique de fabricants et organismes techniques.

### 9.3 Informations affichées

Chaque entrée doit indiquer :

- titre ;
- auteur ou organisme ;
- discipline ;
- langue ;
- niveau ;
- URL d’origine ;
- type de ressource ;
- licence ou statut des droits lorsqu’il est connu ;
- disponibilité en ligne ou hors ligne.

### 9.4 Règles

- Ne jamais présenter un lien externe comme une ressource intégrée.
- Ne jamais déclarer une ressource disponible hors ligne avant téléchargement et vérification.
- Ne pas redistribuer un document sans autorisation.
- Prévoir les liens indisponibles ou modifiés.
- Privilégier les sources institutionnelles et fiables.

---

## 10. Quiz, exercices et évaluations

### 10.1 Types d’activités

- QCM.
- Vrai ou faux.
- Réponses numériques.
- Questions de raisonnement.
- Identification de composants sur schéma.
- Exercices de calcul.
- Exercices progressifs.
- Cas pratiques d’ingénierie.

### 10.2 Structure d’une question

Une question doit pouvoir comporter :

- identifiant ;
- énoncé ;
- discipline et thème ;
- niveau de difficulté ;
- choix de réponses, si applicable ;
- réponse attendue ;
- explication ;
- méthode de résolution ;
- formules utiles ;
- unités attendues ;
- erreurs fréquentes ;
- référence pédagogique.

### 10.3 Progression

- Score par tentative.
- Historique des résultats.
- Suivi par discipline.
- Reprise des quiz.
- Identification des thèmes à retravailler.
- Explication après réponse.
- Mode entraînement et mode évaluation.

Les scores et historiques doivent être conservés localement sans imposer un compte distant.

---

## 11. Galerie scientifique

### 11.1 Objectif

Enrichir la galerie avec des photographies réelles et des illustrations techniques 2D pertinentes.

### 11.2 Catégories

- Pompes et installations de pompage.
- Turbines hydrauliques.
- Compresseurs.
- Conduites et réseaux.
- Vannes et robinetterie.
- Instruments de mesure.
- Écoulements et phénomènes hydrauliques.
- Centrales hydroélectriques.
- Échangeurs thermiques.
- Machines industrielles.
- Schémas de principe.
- Coupes techniques et vues éclatées.

### 11.3 Métadonnées

Chaque image doit comporter, selon disponibilité :

- titre ;
- légende explicative ;
- catégorie ;
- source ;
- auteur ;
- licence ou indication de droits ;
- texte alternatif ;
- mots-clés.

### 11.4 Exigences techniques

- Formats optimisés pour le web.
- Chargement différé.
- Tailles adaptées aux écrans.
- Miniatures.
- Compression raisonnable.
- Mise en cache contrôlée.
- Aucun chargement massif inutile au démarrage.

Les illustrations provenant de livres ne peuvent être intégrées que si leur statut juridique autorise cette utilisation. À défaut, privilégier des schémas originaux ou des ressources libres correctement attribuées.

---

## 12. Modules complémentaires proposés

### 12.1 Centre de formules

Pour chaque formule :

- nom ;
- expression mathématique ;
- définition des variables ;
- unités SI ;
- conditions d’application ;
- exemple ;
- lien vers les calculateurs associés ;
- référence.

### 12.2 Fiches techniques des équipements

- principe de fonctionnement ;
- constitution ;
- caractéristiques ;
- domaines d’utilisation ;
- avantages et limites ;
- défauts fréquents ;
- entretien et maintenance ;
- schémas explicatifs.

### 12.3 Laboratoire de données expérimentales

- import CSV et XLSX ;
- visualisation des mesures ;
- comparaison avec les modèles théoriques ;
- détection de valeurs aberrantes ;
- indicateurs statistiques ;
- génération de graphiques ;
- export des résultats.

### 12.4 Comparateur de résultats

Comparer plusieurs calculs en affichant :

- hypothèses ;
- paramètres d’entrée ;
- résultats ;
- différences absolues et relatives ;
- unités ;
- graphiques comparatifs.

### 12.5 Glossaire technique

Dictionnaire français-anglais des termes d’ingénierie, avec définitions, symboles et liens vers les ressources associées.

### 12.6 Favoris et collections

Permettre de sauvegarder des cours, formules, exercices, images et résultats dans des collections personnelles.

### 12.7 Contrôle de qualité scientifique

Chaque calculateur doit préciser, lorsque pertinent :

- hypothèses physiques ;
- domaine de validité ;
- unités attendues ;
- limites du modèle ;
- avertissements ;
- références.

Un résultat calculable n’est pas automatiquement un résultat physiquement valide.

---

## 13. Expérience utilisateur et accessibilité

- Identité bleu profond cohérente avec le logo.
- Hiérarchie typographique uniforme.
- Contrastes suffisants.
- Interface responsive.
- Navigation clavier.
- États de chargement, d’erreur et de succès explicites.
- Messages d’avertissement non alarmistes.
- Textes longs repliés dans la largeur disponible.
- Formules longues consultables dans leur propre zone.
- Respect des préférences de réduction des animations.
- Éviter les animations décoratives coûteuses.
- Préserver la lisibilité en mode clair et sombre.

---

## 14. Mode hors ligne, stockage et mises à jour

### 14.1 Catégories de ressources

1. **Intégrées essentielles :** livrées avec l’application et disponibles hors ligne.
2. **Téléchargeables :** ressources choisies par l’utilisateur pour conservation locale.
3. **Externes :** accessibles via Internet, sans garantie hors ligne.

### 14.2 Exigences

- Préserver les calculs et parcours essentiels hors ligne.
- Ne pas mettre en cache indistinctement tous les documents volumineux.
- Charger les ressources à la demande.
- Contrôler la taille des caches.
- Prévoir une gestion des erreurs de stockage.
- Informer l’utilisateur lorsqu’une ressource nécessite Internet.
- Préserver les données locales lors des mises à jour.
- Tester les mises à jour du service worker et du manifeste.

---

## 15. Sécurité, droits et protection des données

- Valider les fichiers importés.
- Contrôler les liens externes.
- Assainir les contenus Markdown/HTML.
- Ne pas exécuter du contenu provenant de documents.
- Ne pas intégrer de secrets dans le dépôt.
- Ne pas collecter de données personnelles sans nécessité.
- Respecter les licences des documents, images et modèles.
- Afficher clairement les sources.
- Prévoir une procédure de retrait d’une ressource signalée comme non autorisée ou erronée.

---

## 16. Tests et assurance qualité

### 16.1 Tests scientifiques

Pour chaque calcul modifié :

- cas de référence ;
- cas limites ;
- unités ;
- cohérence dimensionnelle ;
- valeurs invalides ;
- tolérances numériques ;
- absence de régression.

### 16.2 Tests d’interface

- affichage mobile ;
- affichage desktop ;
- rendu Markdown ;
- rendu LaTeX ;
- tableaux ;
- textes longs ;
- graphiques ;
- navigation ;
- messages d’indisponibilité 3D.

### 16.3 Tests PWA

- installation neuve ;
- mise à jour d’une installation existante ;
- icônes ;
- manifeste ;
- service worker ;
- ressources hors ligne ;
- conservation des données.

### 16.4 Pipeline de validation

La CI doit au minimum réussir :

1. installation reproductible des dépendances ;
2. vérification TypeScript ;
3. tests unitaires et scientifiques ;
4. build de production.

Les tests Playwright doivent être ajoutés progressivement aux parcours critiques. Les previews de déploiement doivent être vérifiées avant intégration.

---

## 17. Organisation progressive de la réalisation

La Giga Update sera livrée comme une seule grande édition cohérente, mais développée par étapes indépendantes et vérifiables.

| Étape | Chantier | Livrable attendu |
|---|---|---|
| 0 | Audit initial et inventaire | État des lieux, risques, fichiers concernés |
| 1 | Logo et PWA | Icônes, manifeste et cache corrigés |
| 2 | Séparateurs parasites | Résultats et interfaces nettoyés |
| 3 | Markdown et LaTeX | Rendu homogène et testé |
| 4 | Prévisualisation 3D | Message officiel, aucun rendu initialisé |
| 5 | Graphiques 2D | Composants et graphiques professionnels |
| 6 | Architecture documentaire | Modèles de données et index |
| 7 | Bibliothèque universitaire | Contenus structurés et référencés |
| 8 | Catalogue externe | Répertoire de ressources vérifiées |
| 9 | Quiz et exercices | Banque de questions et progression |
| 10 | Galerie scientifique | Images, schémas et métadonnées |
| 11 | Modules complémentaires | Formules, glossaire, données, comparateur |
| 12 | Hors ligne et performances | Caches, stockage et chargement optimisés |
| 13 | Documentation et validation finale | Documentation, tests et rapport de livraison |

### Règles de travail Git

- Une branche dédiée par chantier cohérent.
- Commits descriptifs.
- Pull request pour chaque étape ou groupe étroitement lié.
- Vérification des changements avant fusion.
- CI obligatoire.
- Prévisualisation Vercel contrôlée lorsque disponible.
- Aucun merge sans autorisation explicite du propriétaire du projet.
- Ne jamais écraser ou supprimer des fichiers sans vérifier leurs usages.
- Ne jamais modifier le moteur scientifique dans une tâche purement visuelle sans justification et tests.

---

## 18. Critères globaux d’acceptation

La version ne pourra être déclarée prête que si les critères suivants sont satisfaits :

- [ ] Nouveau logo visible après installation PWA et mise à jour testée.
- [ ] Anciennes références d’icônes actives éliminées.
- [ ] Séparateurs décoratifs `|` supprimés dans les zones ciblées.
- [ ] Opérateurs mathématiques et code préservés.
- [ ] Markdown correctement interprété.
- [ ] Formules LaTeX correctement rendues.
- [ ] Formules longues utilisables sur mobile.
- [ ] Panneaux 3D affichant le message officiel.
- [ ] Aucun moteur 3D initialisé dans ces panneaux.
- [ ] Graphiques 2D lisibles et interactifs.
- [ ] Unités, axes et légendes correctement affichés.
- [ ] Bibliothèque enrichie, structurée et sourcée.
- [ ] Catalogue externe fonctionnel.
- [ ] Quiz avec corrections et explications.
- [ ] Galerie enrichie et documentée.
- [ ] Droits et licences des ressources vérifiés.
- [ ] Données locales préservées.
- [ ] Parcours essentiels hors ligne testés.
- [ ] Tests scientifiques réussis.
- [ ] Tests unitaires réussis.
- [ ] Build de production réussi.
- [ ] Parcours critiques vérifiés sur mobile et desktop.
- [ ] Déploiement vérifié avant annonce de disponibilité.

---

## 19. Livrables de la version

1. Application web mise à jour.
2. PWA installable avec le nouveau logo.
3. Graphiques 2D améliorés.
4. Rendu Markdown et LaTeX fiabilisé.
5. Bibliothèque universitaire enrichie.
6. Catalogue de ressources externes.
7. Galerie scientifique enrichie.
8. Quiz et exercices enrichis.
9. Centre de formules et modules complémentaires selon validation.
10. Documentation technique mise à jour.
11. Journal des modifications.
12. Rapport de tests et de validation.
13. Page « À propos de cette version ».

---

## 20. Décisions à confirmer

Les orientations déjà retenues sont :

- **Ambition documentaire :** bibliothèque universitaire approfondie.
- **Ressources :** ressources intégrées et catalogue externe.
- **Langues proposées :** français et anglais, à confirmer.
- **Format proposé :** cours interactifs, PDF et illustrations, à confirmer.
- **Version cible proposée :** FLUIDLAB 2.0.0, à confirmer.

Ces choix ne doivent pas bloquer l’audit initial. Les éléments encore ouverts seront tranchés avant le chantier qui en dépend.

---

## 21. Conclusion

La Giga Update doit faire de FLUIDLAB un laboratoire numérique d’ingénierie plus complet, plus pédagogique et plus fiable.

La priorité n’est pas d’ajouter artificiellement des fonctionnalités ou des documents. La priorité est de proposer des outils scientifiques justes, une interface lisible, des ressources de qualité et une expérience cohérente en ligne comme hors ligne.

**Règle finale : avancer étape par étape, tester chaque changement, préserver l’existant et ne publier que ce qui a été vérifié.**

*FLUIDLAB — Engineering. Simulation. Intelligence.*

---

## 22. Consignes précises par étape

| Étape | Point de vigilance | Preuve attendue |
|---|---|---|
| 0 | Aucun code modifié. Lire `package.json`, l’arborescence, la configuration Vite/PWA, `.github/workflows` et les tests. Lancer l’installation, TypeScript, les tests et le build si possible. | Liste des erreurs existantes, dont celles des workflows, avec leur cause probable |
| 1 | Demander le fichier source du logo s’il est introuvable. Ne pas en dessiner un autre. Reprendre le bleu déjà défini dans le projet. | Liste des icônes et chemins avant/après |
| 2 | Aucun rechercher-remplacer global sur `\|`. | Liste de chaque occurrence modifiée |
| 3 | Un seul composant de rendu partagé si possible. | Tests avec gras, tableau, `$\lvert x \rvert$`, formule longue et formule invalide |
| 4 | Le moteur 3D ne doit pas être chargé par ces panneaux. | Liste des panneaux et des imports concernés |
| 5 | Commencer par **un seul** graphique (pompe), le faire valider, puis généraliser. | Données identiques avant/après |
| 6 | Proposer le modèle de données et attendre l’accord avant de créer du contenu. | Schéma et un exemple |
| 7 | Lot maximal : 1 discipline et 5 ressources. | Source et licence de chaque ressource, ou mention « À VÉRIFIER » |
| 8 | Lot maximal : 10 liens. Un lien non ouvert n’est pas « vérifié ». | Tableau URL, statut, licence |
| 9 | Lot maximal : 1 thème et 10 questions. | Résolution détaillée et unités pour chaque calcul |
| 10 | Lot maximal : 10 images. | Auteur, source, licence de chaque image |
| 11 | Un seul module par session. | Critères du module définis avant le code |
| 12 | Ne rien effacer dans localStorage ou IndexedDB. | Test de mise à jour avec données existantes |
| 13 | Ne cocher que ce qui est prouvé. | Section 18 complétée avec preuves |

**Contenu à vérifier :** tout contenu marqué « À VÉRIFIER » reste hors publication jusqu’à validation par le propriétaire.
