# FLUIDLAB

## Laboratoire numérique de mécanique des fluides

**Comprendre. Calculer. Expérimenter.**

  -----------------------------------------------------------------------
  Élément                             Définition
  ----------------------------------- -----------------------------------
  Type de produit                     Application scientifique et
                                      pédagogique

  Plateforme                          Application web responsive

  Langue principale                   Français

  Public cible                        Étudiants, enseignants et élèves
                                      ingénieurs

  Technologies visées                 React, TypeScript, Vite, Gemini,
                                      Supabase

  Contact du projet                   factoengineering.group@gmail.com

  Statut du document                  Cahier des charges général et
                                      feuille de route de référence
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 1. Vision et positionnement

## 1.1 Présentation

FLUIDLAB est une application web spécialisée dans la mécanique des
fluides. Elle aide les utilisateurs à étudier, calculer, visualiser et
expérimenter les phénomènes liés au comportement des fluides au repos et
en mouvement.

La plateforme doit réunir progressivement :

-   un laboratoire de calcul scientifique ;
-   des expériences numériques interactives ;
-   une bibliothèque de notions, formules et méthodes ;
-   un espace d'exercices et d'apprentissage ;
-   un assistant pédagogique reposant sur Google Gemini ;
-   un espace de travaux pratiques et de rédaction de rapports.

FLUIDLAB doit rester utile même lorsque l'intelligence artificielle est
indisponible. Les calculs essentiels ne doivent jamais dépendre de
Gemini.

## 1.2 Problèmes à résoudre

Les étudiants rencontrent notamment les difficultés suivantes :

-   relier les équations aux phénomènes physiques ;
-   choisir une formule adaptée à une situation donnée ;
-   maîtriser les unités et les conversions ;
-   comprendre les étapes d'un calcul ;
-   interpréter les résultats ;
-   visualiser les effets d'une variation de paramètres ;
-   comparer des résultats théoriques et expérimentaux ;
-   préparer des comptes rendus structurés.

FLUIDLAB doit répondre à ces besoins par des outils précis, pédagogiques
et vérifiables.

## 1.3 Proposition de valeur

FLUIDLAB transforme les équations de mécanique des fluides en
expériences numériques compréhensibles et contrôlables.

L'application n'a pas pour objectif de remplacer les enseignants, les
laboratoires physiques ou les logiciels professionnels de CFD. Elle
fournit un environnement pédagogique spécialisé pour apprendre,
calculer, explorer et vérifier des modèles classiques.

## 1.4 Principes fondamentaux

  Principe               Exigence
  ---------------------- --------------------------------------------------
  Rigueur scientifique   Calculs déterministes, documentés et testés
  Pédagogie              Explications accessibles et progressives
  Transparence           Formules, unités et hypothèses visibles
  Fiabilité              Résultats reproductibles
  Accessibilité          Interface française et responsive
  Maintenabilité         Architecture modulaire et documentée
  Résilience             Fonctions scientifiques disponibles sans IA
  Utilité                Chaque fonctionnalité répond à un besoin concret

# 2. Public cible

## 2.1 Étudiants

-   comprendre les phénomènes physiques ;
-   effectuer des calculs et vérifier leurs démarches ;
-   réviser les notions ;
-   résoudre des exercices ;
-   préparer des travaux pratiques.

## 2.2 Enseignants

-   illustrer les notions du cours ;
-   préparer des exercices ;
-   présenter des expériences numériques ;
-   construire des activités pédagogiques ;
-   proposer des protocoles et des sujets de TP.

## 2.3 Élèves ingénieurs et chercheurs débutants

-   étudier des systèmes hydrauliques simples ;
-   analyser des données expérimentales ;
-   comparer des configurations ;
-   vérifier des résultats théoriques ;
-   explorer les limites d'un modèle.

# 3. Périmètre scientifique

## 3.1 Domaines couverts

  -----------------------------------------------------------------------
  Domaine                             Contenu prévu
  ----------------------------------- -----------------------------------
  Hydrostatique                       Pression, loi fondamentale,
                                      poussée, manométrie

  Cinématique des fluides             Débit, vitesse moyenne, lignes de
                                      courant

  Dynamique des fluides               Bernoulli, énergie, quantité de
                                      mouvement

  Écoulements internes                Conduites et canalisations

  Régimes d'écoulement                Nombre de Reynolds, régimes
                                      laminaire et turbulent

  Pertes de charge                    Pertes régulières et singulières

  Instruments de mesure               Pitot, Venturi, manomètres

  Machines hydrauliques               Pompes, hauteur manométrique,
                                      rendement

  Analyse dimensionnelle              Dimensions, unités et similitude
  -----------------------------------------------------------------------

## 3.2 Hypothèses de la première version

La première version se concentre sur les fluides newtoniens,
principalement incompressibles, et sur des modèles classiques
d'écoulements internes.

Les premiers outils privilégient les cas suivants :

-   écoulements stationnaires ;
-   modèles unidimensionnels ;
-   conduites circulaires ;
-   propriétés de fluide supposées connues ;
-   géométries et conditions clairement définies.

Les simulations CFD tridimensionnelles, les écoulements compressibles
complexes et la turbulence avancée ne sont pas des fonctionnalités de la
première version.

**Distinction obligatoire :** une animation illustrative ne doit jamais
être présentée comme une simulation numérique CFD validée. Chaque
visualisation doit préciser si elle est schématique, fondée sur un
modèle analytique ou issue d'une simulation numérique.

# 4. Architecture fonctionnelle

## Module A --- Tableau de bord

Le tableau de bord est le point d'entrée de l'application. Il doit
présenter :

-   un accueil personnalisé ;
-   les accès rapides aux outils ;
-   les derniers calculs réalisés ;
-   les expériences récentes ;
-   les cours consultés ;
-   la progression pédagogique ;
-   les recommandations de révision ;
-   une recherche globale.

Les indicateurs doivent provenir des données réelles de l'utilisateur.
Aucune statistique fictive ne doit être affichée comme une donnée
personnelle.

## Module B --- Calculateur scientifique

Le calculateur constitue le cœur technique de FLUIDLAB. Les calculs sont
réalisés par un moteur scientifique déterministe, indépendant de Gemini.

### Calculs prioritaires

  Outil                    Grandeur ou relation
  ------------------------ ---------------------------------------------------
  Débit volumique          Q = V/t ou Q = A·v
  Section circulaire       A = πD²/4
  Vitesse moyenne          v = Q/A
  Masse volumique          ρ = m/V
  Pression hydrostatique   p = p₀ + ρgh
  Nombre de Reynolds       Re = ρvD/μ
  Bernoulli                p/(ρg) + v²/(2g) + z = constante, sous hypothèses
  Darcy-Weisbach           h_f = f(L/D)(v²/2g)
  Perte singulière         h_s = K(v²/2g)

Chaque calcul doit afficher :

1.  les données d'entrée ;
2.  les unités et les conversions éventuelles ;
3.  les hypothèses du modèle ;
4.  la formule utilisée ;
5.  le remplacement numérique ;
6.  les étapes intermédiaires ;
7.  le résultat final avec unité ;
8.  une interprétation physique ;
9.  les avertissements et limites applicables.

### Exemple : nombre de Reynolds

L'utilisateur renseigne la masse volumique ρ, la vitesse moyenne v, le
diamètre intérieur D et la viscosité dynamique μ.

La relation utilisée est :

\[ Re = `\frac{\rho vD}{\mu}`{=tex} \]

Pour une conduite circulaire, l'application peut proposer les repères
pédagogiques usuels : régime généralement laminaire en dessous d'environ
2 300, zone de transition autour de 2 300 à 4 000, régime généralement
turbulent au-delà. Ces valeurs sont des repères et non des frontières
universelles.

## Module C --- Laboratoire virtuel

Le laboratoire permet de modifier des paramètres et d'observer leurs
effets. Chaque expérience comporte un mode de visualisation et un mode
de calcul utilisant exactement les mêmes paramètres et le même modèle
physique.

### Expérience 1 : écoulement dans une conduite

Paramètres : diamètre, débit ou vitesse, longueur, fluide, viscosité et
rugosité.

Résultats : vitesse moyenne, nombre de Reynolds, facteur de frottement
selon la corrélation retenue, pertes de charge et graphiques
d'évolution.

### Expérience 2 : théorème de Bernoulli

Paramètres : altitudes, sections, vitesses, pressions et propriétés du
fluide.

Résultats : évolution des termes de pression, de vitesse et de position,
avec affichage des hypothèses et des éventuelles pertes prises en
compte.

### Expérience 3 : Venturimètre

Visualisation d'une conduite convergente-divergente, variation de
pression et de vitesse, et estimation du débit selon le modèle retenu.
Les coefficients et hypothèses utilisés doivent être visibles.

### Expérience 4 : hydrostatique

Modification de la profondeur, de la masse volumique et de la pression
de référence afin d'observer l'évolution de la pression.

## Module D --- Bibliothèque scientifique

La bibliothèque est organisée par chapitre et contient :

-   définitions ;
-   formules ;
-   symboles et unités ;
-   conditions d'application ;
-   démonstrations accessibles ;
-   exemples résolus ;
-   schémas techniques ;
-   références bibliographiques.

Chaque formule doit préciser le domaine dans lequel elle est valide, les
hypothèses nécessaires et les conventions de signe utilisées.

## Module E --- Espace pédagogique

Fonctionnalités prévues :

-   exercices classés par chapitre ;
-   QCM ;
-   exercices numériques ;
-   corrections détaillées ;
-   niveaux de difficulté ;
-   suivi de progression ;
-   séries d'exercices créées par les enseignants.

Les réponses numériques doivent être évaluées par des règles explicites
et tolérances configurables, pas uniquement par une appréciation libre
de l'IA.

## Module F --- Assistant pédagogique Gemini

Gemini intervient comme tuteur spécialisé. Il peut :

-   expliquer une formule ;
-   détailler une étape de calcul ;
-   aider à identifier une erreur de raisonnement ;
-   proposer un exercice adapté ;
-   reformuler une notion ;
-   expliquer un phénomène physique ;
-   accompagner l'utilisateur dans une démarche de résolution.

L'assistant reçoit un contexte structuré : question, données, unités,
modèle utilisé, hypothèses et résultat calculé.

**Règle absolue :** Gemini ne remplace pas le moteur scientifique et ne
modifie jamais silencieusement ses résultats. Il peut expliquer,
commenter ou signaler une incohérence, mais les valeurs numériques de
référence proviennent des fonctions scientifiques testées.

## Module G --- Travaux pratiques et rapports

L'utilisateur peut :

-   créer une expérience ;
-   définir un protocole ;
-   saisir des mesures ;
-   calculer des grandeurs dérivées ;
-   produire des tableaux ;
-   tracer des graphiques ;
-   comparer théorie et expérience ;
-   calculer des écarts et, lorsque les données le permettent, des
    incertitudes ;
-   générer un rapport PDF en français.

Un rapport doit distinguer clairement les mesures, les valeurs
calculées, les hypothèses et les commentaires.

# 5. Exigences non fonctionnelles

  Domaine                Exigence
  ---------------------- -----------------------------------------------------
  Performance            Navigation fluide et calculs réactifs
  Responsive             Téléphone, tablette et ordinateur
  Accessibilité          Contrastes, navigation clavier, libellés explicites
  Fiabilité              Résultats reproductibles et testés
  Sécurité               Protection des clés et des données
  Maintenabilité         Code modulaire, typé et documenté
  Compatibilité          Navigateurs modernes
  Internationalisation   Français par défaut, extensible
  Résilience             Outils essentiels utilisables sans IA
  Sauvegarde             Persistance des données utilisateur

## 5.1 Langue et conventions

Le français est la langue principale et obligatoire de l'interface :

-   navigation et menus ;
-   formulaires et validations ;
-   cours et exercices ;
-   messages d'erreur ;
-   assistant pédagogique ;
-   documentation utilisateur ;
-   rapports PDF.

Les nombres, séparateurs décimaux et unités doivent suivre des
conventions cohérentes avec la langue française et le système
international. Le code source peut conserver des noms techniques
anglais.

# 6. Architecture technique

## 6.1 Technologies envisagées

  Technologie                            Rôle
  -------------------------------------- ------------------------------------------
  React + TypeScript                     Interface et logique applicative
  Vite                                   Développement et compilation
  Tailwind CSS ou CSS Modules            Styles et responsive design
  Google Gemini API                      Assistant pédagogique
  Supabase                               Authentification, PostgreSQL et stockage
  Recharts ou bibliothèque équivalente   Graphiques
  KaTeX                                  Rendu des équations
  Zod                                    Validation des données
  React Router                           Navigation
  Vitest                                 Tests unitaires
  Playwright                             Tests de parcours utilisateur

Les dépendances seront ajoutées au besoin. Il ne faut pas installer
toute la liste dès le démarrage.

## 6.2 Architecture logique

``` text
Interface React
  ├── Pages et composants
  ├── Formulaires et visualisations
  └── Navigation
        |
Services applicatifs
  ├── Validation
  ├── Gestion des expériences
  ├── Historique
  └── Export des rapports
        |
Moteur scientifique indépendant
  ├── Calculs
  ├── Unités
  ├── Modèles physiques
  └── Vérifications
        |
Services externes
  ├── Backend sécurisé Gemini
  └── Supabase
```

## 6.3 Sécurité de Gemini

La clé API Gemini ne doit jamais être inscrite dans le code React livré
au navigateur, dans un dépôt public ou dans un fichier `.env` exposé au
client.

Les appels doivent passer par un service serveur sécurisé, par exemple
une Supabase Edge Function. Cette fonction doit gérer les secrets,
vérifier les droits d'accès, valider les entrées et appliquer des
limites d'utilisation.

Google AI Studio peut servir à prototyper les instructions et les
interactions avec Gemini. Pour une application publiée, la gestion des
clés et des appels doit être réalisée côté serveur.

## 6.4 Structure cible du projet

``` text
fluidlab/
├── public/
│   ├── images/
│   └── icons/
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── router.tsx
│   │   └── providers/
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── charts/
│   │   └── scientific/
│   ├── features/
│   │   ├── dashboard/
│   │   ├── calculator/
│   │   ├── simulations/
│   │   ├── library/
│   │   ├── learning/
│   │   ├── assistant/
│   │   └── laboratory/
│   ├── physics/
│   │   ├── hydrostatics/
│   │   ├── kinematics/
│   │   ├── dynamics/
│   │   ├── reynolds/
│   │   ├── bernoulli/
│   │   ├── head-loss/
│   │   └── units/
│   ├── services/
│   │   ├── ai/
│   │   ├── reports/
│   │   └── storage/
│   ├── data/
│   │   ├── fluids/
│   │   ├── formulas/
│   │   └── exercises/
│   ├── hooks/
│   ├── types/
│   ├── utils/
│   └── styles/
├── supabase/
│   ├── migrations/
│   └── functions/
│       └── fluid-tutor/
├── tests/
│   ├── physics/
│   ├── components/
│   └── integration/
├── docs/
│   ├── architecture/vue-generale.md
│   ├── architecture/modeles-scientifiques.md
│   └── user-guide.md
├── package.json
├── tsconfig.json
└── vite.config.ts
```

Cette arborescence est une cible évolutive. Les dossiers seront créés
lorsqu'une fonctionnalité les justifiera.

# 7. Moteur scientifique : exigences détaillées

Le moteur scientifique est le principal facteur de crédibilité de
FLUIDLAB. Il doit être indépendant de l'interface et de Gemini, afin de
pouvoir être testé, réutilisé et audité.

## 7.1 Bibliothèque d'unités

Les calculs internes doivent utiliser le système international (SI).

  Grandeur                Unité SI                    Symbole
  ----------------------- --------------------------- ---------
  Longueur                mètre                       m
  Masse                   kilogramme                  kg
  Temps                   seconde                     s
  Surface                 mètre carré                 m²
  Volume                  mètre cube                  m³
  Débit volumique         mètre cube par seconde      m³/s
  Vitesse                 mètre par seconde           m/s
  Accélération            mètre par seconde carrée    m/s²
  Masse volumique         kilogramme par mètre cube   kg/m³
  Pression                pascal                      Pa
  Viscosité dynamique     pascal-seconde              Pa·s
  Viscosité cinématique   mètre carré par seconde     m²/s
  Force                   newton                      N
  Énergie                 joule                       J
  Puissance               watt                        W

Le système doit gérer les conversions d'unités de façon centralisée. Les
valeurs affichées peuvent être converties dans une unité choisie par
l'utilisateur, mais les calculs doivent reposer sur des valeurs SI
normalisées.

## 7.2 Règles de validation

Chaque calcul doit vérifier :

-   que les champs obligatoires sont renseignés ;
-   que les valeurs sont numériques et finies ;
-   que les grandeurs devant être positives le sont ;
-   que les unités sont compatibles ;
-   que les divisions par zéro sont empêchées ;
-   que les hypothèses du modèle sont satisfaites autant que possible ;
-   que les résultats ne sont ni `NaN` ni infinis.

Les erreurs doivent être formulées en français et expliquer comment
corriger la saisie.

## 7.3 Modèles et hypothèses documentés

Chaque fonction de calcul doit être accompagnée d'une fiche comprenant :

-   nom du modèle ;
-   équation ;
-   définition des variables ;
-   unités ;
-   hypothèses ;
-   domaine de validité ;
-   méthode numérique éventuelle ;
-   références techniques ;
-   cas de test de référence.

Exemple : le calcul de Darcy-Weisbach doit préciser comment le facteur
de frottement est obtenu. En régime laminaire, une relation adaptée peut
être utilisée sous les hypothèses correspondantes. En régime turbulent,
le choix de corrélation ou la résolution d'une relation telle que
Colebrook-White doit être documenté. Il ne faut pas utiliser
arbitrairement une valeur constante du facteur de frottement.

## 7.4 Traçabilité d'un résultat

Un résultat enregistré doit conserver suffisamment d'informations pour
être reproduit :

-   données d'entrée ;
-   unités d'origine ;
-   valeurs converties ;
-   version du modèle ;
-   hypothèses ;
-   résultat ;
-   date de calcul.

# 8. Expérience utilisateur et identité visuelle

## 8.1 Direction artistique

FLUIDLAB doit adopter une identité de logiciel scientifique
professionnel : claire, précise, élégante et moderne.

Pistes visuelles :

-   interface claire ou sombre avec contraste maîtrisé ;
-   surfaces discrètes et hiérarchie visuelle nette ;
-   accent bleu scientifique ou cyan, utilisé avec retenue ;
-   typographie lisible ;
-   graphiques sobres avec axes, unités et légendes ;
-   schémas techniques propres ;
-   animations fonctionnelles, jamais décoratives au détriment de la
    lisibilité.

L'effet « verre » ou glassmorphism peut être utilisé sur quelques
panneaux, mais ne doit pas nuire au contraste, à la performance ou à
l'accessibilité.

## 8.2 Navigation principale proposée

-   Vue d'ensemble
-   Calculs
-   Laboratoire
-   Bibliothèque
-   Exercices
-   Assistant IA
-   Travaux pratiques
-   Historique
-   Paramètres

La navigation doit rester compréhensible sur mobile. Les outils
scientifiques les plus utilisés doivent être accessibles en peu
d'actions.

## 8.3 États d'interface obligatoires

Chaque écran doit prévoir :

-   état initial ;
-   chargement ;
-   absence de données ;
-   résultat ;
-   erreur de validation ;
-   erreur réseau ;
-   accès non autorisé, si applicable.

Aucun bouton ne doit être purement décoratif : chaque action visible
doit fonctionner ou être clairement indiquée comme indisponible.

# 9. Données et persistance

## 9.1 Données locales

Avant l'intégration du backend, les prototypes peuvent utiliser des
données locales clairement identifiées comme exemples. Elles ne doivent
pas être confondues avec des données réelles ou synchronisées.

## 9.2 Données persistantes

Avec Supabase, les entités principales pourront inclure :

-   profils ;
-   préférences ;
-   calculs enregistrés ;
-   expériences ;
-   mesures ;
-   rapports ;
-   exercices ;
-   tentatives ;
-   cours et contenus ;
-   classes et groupes, dans une version pédagogique ultérieure.

Les règles d'accès doivent garantir qu'un utilisateur ne consulte que
les données auxquelles il est autorisé à accéder. Les politiques RLS
doivent être conçues et testées avant la mise en production.

## 9.3 Mode sans compte

Une première utilisation sans inscription est souhaitable pour permettre
de tester les calculs de base. La sauvegarde cloud et les fonctions de
classe pourront nécessiter un compte.

# 10. Qualité, tests et validation scientifique

## 10.1 Tests du moteur

Chaque fonction scientifique doit posséder des tests unitaires couvrant
:

-   un cas nominal ;
-   des valeurs limites ;
-   des entrées invalides ;
-   les conversions d'unités ;
-   les cas particuliers ;
-   les tolérances numériques.

Les résultats doivent être comparés à des calculs de référence
indépendants, réalisés à la main ou issus de références techniques
fiables.

## 10.2 Tests de l'application

Les tests doivent couvrir :

-   navigation entre les pages ;
-   saisie et validation des formulaires ;
-   calcul et affichage des résultats ;
-   sauvegarde et rechargement ;
-   comportement mobile ;
-   erreurs réseau ;
-   accès aux données ;
-   appel sécurisé à Gemini ;
-   génération des rapports.

## 10.3 Critères de qualité

Une fonctionnalité n'est considérée comme terminée que si :

1.  elle répond à un besoin identifié ;
2.  ses règles scientifiques sont documentées ;
3.  les validations fonctionnent ;
4.  les tests passent ;
5.  son interface est utilisable sur mobile et ordinateur ;
6.  ses erreurs sont compréhensibles ;
7.  sa documentation est mise à jour.

# 11. Feuille de route de réalisation

Le projet sera construit progressivement. Chaque étape doit aboutir à un
résultat utilisable et vérifiable. Il ne faut pas tenter de générer
toute l'application en une seule demande à Google AI Studio.

## Étape 0 --- Cadrage et fondations

**Objectif :** établir une base de projet saine.

Livrables :

-   dépôt Git initial ;
-   application React + TypeScript + Vite ;
-   conventions de code ;
-   architecture initiale ;
-   identité visuelle ;
-   navigation de base ;
-   documentation du projet.

Critères de validation :

-   le projet s'installe et compile ;
-   la navigation fonctionne ;
-   l'affichage est responsive ;
-   aucune page ne contient de faux outil présenté comme opérationnel.

## Étape 1 --- Interface et tableau de bord

**Objectif :** livrer une coque applicative cohérente.

Livrables :

-   tableau de bord ;
-   navigation ;
-   pages principales avec états vides honnêtes ;
-   composants réutilisables ;
-   système de notification ;
-   thème et paramètres visuels.

Critères de validation :

-   tous les liens de navigation mènent à une page ;
-   l'interface fonctionne sur petit écran ;
-   les composants respectent le système graphique ;
-   les données de démonstration sont identifiées.

## Étape 2 --- Moteur scientifique et unités

**Objectif :** construire les fondations mathématiques avant de
multiplier les écrans.

Livrables :

-   types de grandeurs et unités ;
-   conversions SI ;
-   validation des entrées ;
-   fonctions pures de calcul ;
-   tests unitaires ;
-   documentation des formules.

Critères de validation :

-   chaque fonction possède des tests ;
-   les erreurs de saisie sont gérées ;
-   les unités affichées sont cohérentes ;
-   les résultats sont reproductibles.

## Étape 3 --- Calculateur scientifique initial

**Objectif :** proposer un premier outil réellement utile.

Ordre recommandé :

1.  section circulaire ;
2.  débit et vitesse moyenne ;
3.  masse volumique ;
4.  pression hydrostatique ;
5.  nombre de Reynolds ;
6.  Bernoulli ;
7.  pertes de charge.

Chaque calcul est livré séparément, testé et documenté avant d'ajouter
le suivant.

Critères de validation :

-   saisie avec unités ;
-   résultat exact selon le modèle ;
-   étapes de calcul ;
-   interprétation ;
-   historique local ou sauvegardé ;
-   tests automatisés.

## Étape 4 --- Laboratoire virtuel

**Objectif :** relier les paramètres, les calculs et les visualisations.

Ordre recommandé :

1.  hydrostatique ;
2.  écoulement en conduite ;
3.  nombre de Reynolds ;
4.  Bernoulli ;
5.  Venturimètre.

Critères de validation :

-   les contrôles modifient réellement les paramètres ;
-   les résultats sont recalculés ;
-   graphique et calcul utilisent les mêmes données ;
-   les hypothèses sont visibles ;
-   l'animation ne prétend pas représenter une CFD si ce n'est pas le
    cas.

## Étape 5 --- Bibliothèque scientifique

**Objectif :** construire une base pédagogique fiable.

Livrables :

-   chapitres ;
-   fiches de formules ;
-   définitions ;
-   exemples résolus ;
-   recherche et filtres ;
-   références bibliographiques.

Critères de validation :

-   contenu relu ;
-   symboles et unités uniformes ;
-   hypothèses indiquées ;
-   liens entre notions, calculs et expériences.

## Étape 6 --- Exercices et apprentissage

**Objectif :** permettre à l'étudiant de s'entraîner et de mesurer sa
progression.

Livrables :

-   banque d'exercices ;
-   QCM ;
-   exercices numériques ;
-   correction détaillée ;
-   historique des tentatives ;
-   progression.

Critères de validation :

-   réponses évaluées par des règles explicites ;
-   explications accessibles ;
-   difficulté et chapitre identifiés ;
-   progression issue des tentatives réelles.

## Étape 7 --- Assistant Gemini

**Objectif :** ajouter un tuteur IA encadré par les outils
scientifiques.

Livrables :

-   fonction serveur sécurisée ;
-   gestion des secrets ;
-   instructions système spécialisées ;
-   contexte de calcul structuré ;
-   réponses en français ;
-   gestion des erreurs et quotas.

Critères de validation :

-   aucune clé dans le navigateur ;
-   Gemini distingue faits, hypothèses et incertitudes ;
-   il ne remplace pas les résultats du moteur ;
-   les réponses peuvent être signalées ou réévaluées ;
-   l'application reste fonctionnelle sans Gemini.

## Étape 8 --- Travaux pratiques et rapports

**Objectif :** passer du calcul individuel à l'exploitation de données.

Livrables :

-   éditeur de protocole ;
-   saisie de mesures ;
-   tableaux et graphiques ;
-   comparaison théorie-expérience ;
-   calcul d'écarts et d'incertitudes adaptés ;
-   export PDF.

Critères de validation :

-   rapport fidèle aux données ;
-   unités présentes ;
-   hypothèses et méthodes mentionnées ;
-   export lisible en français.

## Étape 9 --- Comptes, synchronisation et espace enseignant

**Objectif :** rendre possible un usage régulier dans un établissement.

Livrables :

-   authentification ;
-   sauvegarde cloud ;
-   gestion de profils ;
-   classes et groupes ;
-   création et distribution d'exercices ;
-   suivi des résultats selon les autorisations.

Critères de validation :

-   politiques RLS testées ;
-   données isolées par utilisateur ou groupe ;
-   rôles clairement définis ;
-   parcours enseignant et étudiant vérifiés.

## Étape 10 --- Stabilisation et publication

**Objectif :** préparer une version publique fiable.

Livrables :

-   tests de bout en bout ;
-   audit de sécurité ;
-   optimisation des performances ;
-   documentation utilisateur ;
-   documentation technique ;
-   politique de confidentialité ;
-   déploiement ;
-   suivi des erreurs et sauvegardes.

Critères de validation :

-   parcours critiques testés ;
-   aucune clé secrète exposée ;
-   procédure de restauration définie ;
-   limites scientifiques documentées ;
-   version et notes de publication disponibles.

# 12. Méthode de travail avec Google AI Studio

Google AI Studio sera utilisé comme environnement d'assistance au
développement et d'intégration de Gemini. Il ne doit pas être considéré
comme un substitut à la revue du code, aux tests ou à la validation
scientifique.

## 12.1 Règles de collaboration

À chaque étape :

1.  rappeler à l'IA le contexte général de FLUIDLAB ;
2.  préciser l'étape active et son objectif ;
3.  limiter la demande aux fichiers et fonctionnalités concernés ;
4.  exiger une intégration dans l'architecture existante ;
5.  demander les fichiers complets lorsqu'une modification importante
    est nécessaire ;
6.  demander les tests associés ;
7.  compiler et vérifier avant de passer à l'étape suivante ;
8.  mettre à jour la documentation et le journal des changements.

## 12.2 Règles à donner systématiquement à l'IA

-   Ne pas réécrire arbitrairement les fonctionnalités déjà validées.
-   Ne pas supprimer du code sans expliquer pourquoi.
-   Ne pas créer de boutons factices.
-   Ne pas inventer de résultats scientifiques.
-   Ne pas utiliser Gemini pour effectuer les calculs de référence.
-   Ne pas exposer de clé API dans le frontend.
-   Respecter TypeScript et les types existants.
-   Respecter la langue française dans l'interface.
-   Ajouter ou mettre à jour les tests.
-   Signaler explicitement toute fonctionnalité non terminée.
-   Ne pas passer à l'étape suivante sans validation de l'étape
    courante.

## 12.3 Gestion des versions

Chaque étape validée doit être enregistrée dans Git avec un message
explicite, par exemple :

``` bash
git add .
git commit -m "feat: add validated hydrostatic calculator"
```

Il est conseillé de conserver :

-   `README.md` : présentation et démarrage ;
-   `ROADMAP.md` : étapes et état d'avancement ;
-   `CHANGELOG.md` : changements par version ;
-   `docs/architecture/modeles-scientifiques.md` (document à rédiger) : modèles et hypothèses ;
-   `docs/architecture/vue-generale.md` (document à rédiger) : architecture technique.

# 13. Gestion des risques

  -----------------------------------------------------------------------
  Risque                  Conséquence             Mesure préventive
  ----------------------- ----------------------- -----------------------
  Formule incorrecte      Résultat trompeur       Références, revue et
                                                  tests

  Unités incohérentes     Erreur de calcul        Normalisation SI
                                                  centralisée

  Hallucination de Gemini Mauvaise explication    Contexte structuré et
                                                  séparation calcul/IA

  Clé API exposée         Abus et coûts           Appels serveur
                                                  uniquement

  Fonctionnalités trop    Projet inachevé         Priorisation et
  nombreuses                                      validation incrémentale

  Interface trop lourde   Mauvaise expérience     Tests sur appareils
                                                  modestes

  Données perdues         Perte de travail        Sauvegardes et
                                                  stratégie de
                                                  persistance

  Animation trompeuse     Mauvaise compréhension  Étiquetage des modèles
                                                  et limites
  -----------------------------------------------------------------------

# 14. Périmètre recommandé de la première version utilisable

La première version publique ne doit pas essayer de contenir toute la
vision finale.

Elle doit être suffisamment complète pour rendre un service concret :

-   tableau de bord fonctionnel ;
-   calculateur avec unités ;
-   débit, vitesse, section, pression hydrostatique et Reynolds ;
-   résultats détaillés ;
-   première expérience interactive de conduite ;
-   bibliothèque de formules correspondantes ;
-   tests du moteur scientifique ;
-   interface responsive en français.

Gemini, les classes, les rapports avancés et les expériences plus
complexes pourront être ajoutés ensuite, une fois les fondations
fiables.

# 15. Définition de « terminé »

Une fonctionnalité est considérée comme terminée uniquement si :

-   elle fonctionne réellement ;
-   elle est intégrée à la navigation ;
-   elle gère les erreurs et les états vides ;
-   elle est utilisable sur mobile et ordinateur ;
-   elle respecte les conventions de langue et d'unités ;
-   ses calculs sont testés, si elle en contient ;
-   ses limites sont documentées ;
-   aucune donnée de démonstration n'est présentée comme réelle ;
-   les fichiers et la documentation sont à jour.

# 16. Livrables du projet

À terme, le projet doit fournir :

1.  application web React/TypeScript ;
2.  dépôt source versionné ;
3.  moteur scientifique indépendant ;
4.  tests automatisés ;
5.  base de contenus pédagogiques ;
6.  service backend sécurisé pour Gemini ;
7.  schéma de base de données et migrations ;
8.  documentation technique ;
9.  guide utilisateur en français ;
10. rapports PDF et exports de données ;
11. procédure de déploiement et de sauvegarde.

# 17. Décisions structurantes

Les décisions suivantes servent de garde-fous au projet :

-   FLUIDLAB est un outil de mécanique des fluides, pas un chatbot
    généraliste.
-   La langue de l'interface est le français.
-   Le moteur scientifique est indépendant de Gemini.
-   Les calculs sont transparents et reproductibles.
-   Les visualisations indiquent leur nature et leurs limites.
-   Les fonctionnalités sont construites et validées progressivement.
-   La sécurité des clés et des données est obligatoire.
-   La première version vise un périmètre restreint mais réellement
    fiable.

------------------------------------------------------------------------

## Contact du projet

**Équipe de développement :** FACTO ENGINEERING\
**Adresse électronique :** factoengineering.group@gmail.com

------------------------------------------------------------------------

*Document de référence FLUIDLAB --- Cahier des charges général et
feuille de route. Toute évolution importante du périmètre, des modèles
scientifiques ou de l'architecture doit être reportée dans une nouvelle
version de ce document.*
