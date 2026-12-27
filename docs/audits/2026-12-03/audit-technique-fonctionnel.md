# FLUIDLAB — Audit technique, fonctionnel et feuille de route

**Version auditée :** archive `FluidLab-main.zip` fournie dans cette conversation  
**Date :** 3 décembre 2026  
**Périmètre :** code source, configuration, tests et cahier des charges présents dans l’archive  
**Nature de l’audit :** revue statique du dépôt. L’application déployée, son rendu navigateur, ses performances réelles et ses intégrations en production n’ont pas été exécutés ni vérifiés pendant cet audit.

---

## 1. Synthèse exécutive

FLUIDLAB n’est pas une simple maquette d’interface. Le dépôt contient déjà un véritable socle applicatif spécialisé en mécanique des fluides : moteurs de calcul déterministes, analyse de pompes, résolution de réseaux maillés, import de données, stockage local, rapports PDF, laboratoire virtuel, exercices, bibliothèque documentaire et assistant hybride Gemini/RAG.

**Verdict : produit déjà substantiel, mais pas encore démontré comme logiciel d’ingénierie validé pour un usage professionnel critique.** La priorité n’est pas d’ajouter beaucoup d’écrans. Elle est de fiabiliser les modèles, les déploiements, les données, les tests et la traçabilité scientifique.

### Évaluation synthétique

| Axe | Évaluation issue du code |
|---|---|
| Réalité fonctionnelle | Élevée : plusieurs fonctions ont une logique métier réelle |
| Architecture | Bonne base modulaire, avec une application encore concentrée dans un état global |
| Calcul scientifique | Prometteur ; validation indépendante et documentation des corrélations à renforcer |
| Assistant IA | Hybride et correctement séparé du moteur numérique, mais dépendant d’un service externe |
| Fonctionnement hors ligne | Partiel et utile ; l’IA Gemini, les polices externes et certains services ne sont pas hors ligne |
| Persistance | IndexedDB avec miroir/fallback localStorage |
| Sécurité | Plusieurs protections utiles ; limites importantes du quota mémoire et de l’architecture serveur |
| Tests | 4 fichiers de tests, environ 45 cas `it()` repérés ; exécution non effectuée |
| Design / UX | Interface React/Tailwind structurée ; audit visuel réel à effectuer dans un navigateur |
| Maturité production | Base sérieuse, mais validation et observabilité insuffisantes pour revendiquer une fiabilité industrielle |

### Les cinq priorités absolues

1. **Vérifier et corriger le modèle Gemini** : le code appelle `gemini-4-hydrogen`. L’existence et l’accès effectif à cet identifiant ne sont pas établis par le dépôt. Le tester réellement et choisir un modèle officiellement disponible avant de considérer l’assistant opérationnel.
2. **Rendre le quota fiable** : compteurs, cache et limitation de débit sont conservés dans des `Map`/variables mémoire. Ils peuvent être réinitialisés au redémarrage et diverger entre plusieurs instances serverless.
3. **Valider les calculs indépendamment** : les tests de cohérence internes sont utiles, mais ils ne remplacent pas des jeux de référence vérifiés, des comparaisons analytiques et des tests de limites.
4. **Sécuriser la chaîne de déploiement** : vérifier les routes `/api`, les secrets, les chemins SPA, les erreurs de build et le fonctionnement du service sur l’hébergeur réellement utilisé.
5. **Renforcer la traçabilité des résultats** : chaque résultat important doit exposer ses données d’entrée, unités, hypothèses, domaine de validité, méthode numérique, avertissements et références vérifiables.

---

## 2. Périmètre et inventaire du dépôt

L’archive contient environ 109 entrées, dont 50 fichiers TypeScript/TSX/CSS représentant environ 22 400 lignes. Le code applicatif est organisé en modules.

### Structure observée

```text
FluidLab-main/
├── api/
│   ├── _tutorCore.ts
│   ├── tutor.ts
│   └── tutor/status.ts
├── public/
│   └── assets/aistudio/
│       └── FLUIDLAB_Cahier_des_charges_et_feuille_de_route_*.md
├── src/
│   ├── components/
│   │   ├── layout/
│   │   └── scientific/
│   ├── core/models.ts
│   ├── data/
│   │   ├── exercises/
│   │   └── formulas/
│   ├── features/
│   │   ├── assistant/
│   │   ├── calculator/
│   │   ├── dashboard/
│   │   ├── datasets/
│   │   ├── history/
│   │   ├── laboratory/
│   │   ├── learning/
│   │   ├── library/
│   │   ├── networks/
│   │   ├── pumps/
│   │   ├── settings/
│   │   └── simulations/
│   ├── physics/
│   │   ├── calculations/
│   │   ├── fluids/
│   │   ├── units/
│   │   └── types.ts
│   ├── services/
│   │   ├── ai/
│   │   ├── data/
│   │   ├── export/
│   │   ├── rag/
│   │   └── storage/
│   └── hooks/
├── tests/physics/
├── server.ts
├── package.json
├── vite.config.ts
├── tsconfig.json
└── vercel.json
```

### Modules fonctionnels identifiés

| Module | Éléments effectivement présents dans le code |
|---|---|
| Tableau de bord | Accès rapide aux outils, notions, projets et indicateurs |
| Calculatrice scientifique | Calculs de mécanique des fluides et résultats détaillés |
| Données expérimentales | Import tabulaire, contrôle qualité et gestion de jeux de données |
| Pompes | Ajustement de courbes, point de fonctionnement, rendement et cavitation |
| Réseaux | Solveur de réseaux maillés basé sur Hardy-Cross |
| Laboratoire virtuel | Expériences hydrostatiques, conduite, Bernoulli et Venturi |
| Rapports de TP | Saisie d'essais et export de rapports |
| Bibliothèque | Formules, notions, références et recherche locale |
| Exercices | Banque d'exercices et suivi de tentatives |
| Assistant | Appel Gemini côté serveur et solution locale RAG |
| Historique / projets | Espace de travail, calculs et projets |
| Paramètres | Préférences, formatage et personnalisation des rapports |

**Conclusion d’inventaire :** le périmètre est cohérent avec le cahier des charges embarqué dans l’archive. Il couvre déjà un ensemble important de tâches pédagogiques et techniques.

---

## 3. Architecture technique

### Stack observée

- React 19 et TypeScript.
- Vite 8 et Tailwind CSS 4.
- `lucide-react` pour les icônes.
- ECharts pour les visualisations.
- KaTeX pour les équations.
- Motion pour les animations.
- `jspdf` et `jspdf-autotable` pour les exports PDF.
- `read-excel-file` et `write-excel-file` pour les fichiers tableurs.
- IndexedDB et localStorage pour les données locales.
- `vite-plugin-pwa` pour la PWA.
- Express pour le serveur de développement / exécution Node.
- API serverless Vercel dans `api/`.
- SDK `@google/genai` pour Gemini.

### Points positifs

- La logique scientifique est séparée des écrans React dans `src/physics/`.
- Les services de stockage, d’import, d’export, de RAG et d’IA ont leurs propres modules.
- Les vues sont chargées paresseusement (`lazy`) depuis `App.tsx`.
- Les fonctions de calcul retournent des objets structurés, avec résultats, étapes, hypothèses et avertissements.
- Les routes de l’application sont associées à des sections fonctionnelles.
- Le projet dispose de tests automatisés avec Vitest.

### Limites architecturales

- `App.tsx` centralise une part importante de l’état et des transitions entre fonctionnalités. Cela reste acceptable à ce stade, mais devient coûteux à maintenir.
- Les modèles métier, l’état global, la persistance et les composants doivent être davantage découplés.
- Le dépôt ne montre pas de couche de validation de schéma/versionnement indépendante pour chaque objet métier ; la fonction de sanitisation d’état est un bon début, à compléter.
- Le cahier des charges cite Supabase comme technologie envisagée, mais aucune dépendance Supabase ni intégration Supabase active n’a été identifiée dans le `package.json` et l’arborescence examinés. La version actuelle paraît principalement locale, avec une API Gemini.
- Le nom de package est encore `react-example`, la version `0.0.0`. Ce sont des détails faciles à corriger, mais ils donnent une impression de projet généré non finalisé.

### Architecture cible recommandée

```mermaid
flowchart TB
    UI["Interface React / PWA"]
    APP["Cas d'usage et orchestration"]
    DOMAIN["Domaine scientifique<br/>modèles, unités, règles"]
    ENGINES["Moteurs déterministes<br/>calculs, pompes, réseaux"]
    PORTS["Ports / interfaces"]
    LOCAL["Stockage local<br/>IndexedDB"]
    API["API sécurisée"]
    AI["Fournisseur IA<br/>Gemini ou autre service gratuit"]
    DOCS["Corpus local<br/>bibliothèque et RAG"]
    EXPORT["Exports<br/>PDF / CSV / XLSX"]

    UI --> APP
    APP --> DOMAIN
    DOMAIN --> ENGINES
    APP --> PORTS
    PORTS --> LOCAL
    APP --> API
    API --> AI
    APP --> DOCS
    APP --> EXPORT
```

Cette architecture n’impose pas d’ajouter immédiatement un serveur ou une base de données distante. Elle vise surtout à isoler les responsabilités et à conserver un cœur scientifique testable sans réseau.

---

## 4. Audit du moteur scientifique

### Capacités repérées

Le code comprend notamment :

- Géométrie de section circulaire.
- Débit volumique et vitesse moyenne.
- Nombre de Reynolds.
- Pression hydrostatique.
- Équation de Bernoulli.
- Pertes de charge et facteur de frottement.
- Venturi et diaphragme.
- Tube de Pitot.
- Conduites en parallèle.
- NPSHa et analyse de cavitation.
- Analyse de courbes de pompes.
- Lois d’affinité et rognage de roue.
- Association de pompes en série et en parallèle.
- Résolution de réseaux maillés par Hardy-Cross.
- Propriétés de fluides dépendantes de la température pour l’eau, l’air, l’eau glycolée et l’eau de mer.

### Forces scientifiques

1. **Calculs déterministes** : les valeurs essentielles sont produites par des fonctions TypeScript, pas par le modèle IA.
2. **Unités SI** : un catalogue d’unités et des fonctions de conversion sont présents.
3. **Résultats explicables** : certains calculs exposent les étapes, équations, substitutions et interprétations.
4. **Avertissements** : plusieurs fonctions signalent les données manquantes, les plages inhabituelles ou les risques physiques.
5. **Données de pompes** : les points peuvent porter une provenance (import, saisie manuelle, etc.), ce qui est une bonne base pour distinguer données mesurées et données calculées.
6. **Réseaux** : le solveur fournit des résidus de boucle et de bilan massique, ainsi que l’historique d’itération.

### Risques et validations nécessaires

Les tests actuels vérifient des propriétés utiles : convergence de réseaux de démonstration, conservation de débit, cohérence de courbes, cas de cavitation, conversions et résultats attendus sur certains instruments. Ils ne démontrent cependant pas l’exactitude générale de toutes les formules.

À traiter avant de présenter FLUIDLAB comme outil de dimensionnement professionnel :

- Constituer un référentiel de cas de validation indépendants, avec sources précises et valeurs de référence.
- Ajouter des tests aux limites : Reynolds proche des transitions, très faibles/grands débits, diamètres extrêmes, pressions proches de la pression de vapeur, viscosités très faibles/élevées.
- Vérifier les unités à chaque frontière de fonction, notamment les unités de viscosité, rugosité, pression et puissance.
- Tester les entrées invalides : `NaN`, `Infinity`, chaînes vides, valeurs négatives, valeurs nulles, valeurs hors domaine.
- Documenter les hypothèses sur les pertes singulières, les conditions aux limites, la compressibilité et les propriétés constantes.
- Vérifier les domaines de validité des corrélations empiriques, et afficher clairement les extrapolations.
- Éviter d’afficher une précision numérique supérieure à celle permise par les données expérimentales.
- Faire relire les modèles par un enseignant ou ingénieur hydraulicien.

### Point particulier : corrélations de propriétés de fluides

`fluidCorrelations.ts` contient des corrélations paramétriques et des approximations pour plusieurs familles de fluides. Le code fournit des étiquettes de validité et des avertissements, ce qui est positif. En revanche, une corrélation approximative doit être explicitement présentée comme telle, avec référence, plage de température, concentration et incertitude lorsque ces informations sont disponibles.

**Recommandation :** ajouter à chaque modèle une fiche de validation : référence bibliographique, équation, unités, domaine, hypothèses, cas de test et niveau de confiance.

---

## 5. Audit de l’assistant IA

### Fonctionnement réel dans le code

L’assistant n’est pas simplement une zone de discussion décorative. Le chemin d’exécution est identifiable :

1. L’utilisateur saisit une question dans `AssistantView.tsx`.
2. L’interface peut transmettre un contexte structuré issu d’un calcul, d’un TP, d’un jeu de données, d’une pompe ou d’un projet.
3. `tutorClient.ts` envoie la requête à `/api/tutor`.
4. `api/tutor.ts` valide et transmet la demande à `api/_tutorCore.ts`.
5. Le serveur appelle le SDK Google GenAI avec `GEMINI_API_KEY`.
6. Le modèle reçoit une instruction système qui impose le français, la rigueur scientifique, la transparence des hypothèses et l’interdiction de fabriquer des mesures ou références.
7. Si l’API est indisponible, la clé manque, le quota est atteint ou l’application est hors ligne, l’interface peut basculer vers `localRag.ts`.
8. Le RAG local recherche dans la bibliothèque, les références, les propriétés de fluides, les rugosités et, selon l’autorisation de partage, certaines données du projet.

### Bonne décision de conception

Le moteur de calcul reste indépendant de Gemini. L’IA est censée interpréter les résultats, expliquer les phénomènes et aider l’étudiant ; elle ne doit pas inventer ni remplacer les valeurs calculées. C’est la bonne architecture pour un outil scientifique.

### Ce qui est gratuit et ce qui ne l’est pas nécessairement

- **RAG local :** traitement effectué dans l’application, sans appel à un fournisseur IA externe ; il peut rester utilisable hors ligne.
- **Moteurs de calcul :** exécutés localement dans le navigateur.
- **Gemini :** nécessite une clé API et une connexion réseau. L’existence d’un niveau gratuit dépend des conditions, quotas, modèles et politiques Google en vigueur. Le dépôt ne peut pas garantir une gratuité illimitée.
- **Hébergement :** Vercel et d’autres plateformes proposent des offres gratuites sous conditions et limites susceptibles de changer.
- **Polices :** la configuration PWA met en cache Google Fonts, mais le premier chargement nécessite une connexion si les polices ne sont pas déjà en cache.

**Conclusion :** FLUIDLAB peut proposer une expérience utile sans frais d’API grâce aux calculs et au RAG local. En revanche, il ne faut pas promettre que toutes les réponses génératives Gemini seront gratuites ou toujours disponibles.

### Anomalie à vérifier en priorité : identifiant du modèle

Le backend appelle explicitement :

```ts
model: 'gemini-4-hydrogen'
```

Cet identifiant est présent dans le code, mais son existence, son statut et son accessibilité avec la clé configurée ne sont pas prouvés par l’archive. Il faut tester une requête réelle depuis le déploiement et sélectionner un identifiant de modèle officiellement documenté et accessible au projet. Tant que ce test n’a pas réussi, l’assistant Gemini doit être considéré comme **non vérifié en production**.

### Limites du quota actuel

Le code conserve en mémoire :

- le compteur quotidien ;
- les fenêtres de limitation par adresse IP ;
- le cache des réponses.

Cela fonctionne comme protection de base sur une instance persistante, mais ce n’est pas une comptabilité fiable dans un environnement serverless multi-instance. Un redémarrage peut remettre les compteurs à zéro ; plusieurs instances peuvent appliquer des compteurs différents.

Le plafond `GEMINI_DAILY_QUOTA_LIMIT` est donc une protection applicative indicative, et non une garantie de contrôle du coût ou du quota global Google.

**Correctif recommandé :**
- utiliser une persistance partagée avec atomicité pour les quotas si le backend devient multi-instance ;
- conserver une limite dure au niveau du fournisseur lorsque c’est disponible ;
- limiter la taille de l’historique et du contexte ;
- éviter de transmettre des données de projet sans consentement explicite ;
- documenter clairement les données envoyées au fournisseur IA ;
- afficher l’état réel du service et du quota, sans promettre une disponibilité permanente.

---

## 6. Stockage, fonctionnement hors ligne et PWA

### Ce qui existe

- `localStore.ts` conserve un espace de travail et des préférences dans le navigateur.
- `indexedDbStore.ts` ajoute IndexedDB et prévoit un fallback localStorage.
- Le code contient une fonction de sanitisation et d’hydratation d’état.
- `useOfflineAndPwa.ts` détecte l’état réseau et gère la proposition d’installation.
- `vite.config.ts` configure un manifeste PWA, des icônes, l’auto-update et la mise en cache de ressources statiques.

### Ce que « hors ligne » signifie réellement ici

Les calculs, plusieurs outils, la bibliothèque locale et le RAG local peuvent fonctionner sans Gemini. Mais cela ne prouve pas que chaque écran, chaque ressource et chaque scénario de première visite fonctionnent hors ligne.

### Améliorations recommandées

- Tester une première installation, puis une ouverture en mode avion.
- Tester une mise à jour PWA lorsque l’utilisateur possède des données locales non synchronisées.
- Ajouter une sauvegarde/restauration complète du workspace en JSON.
- Afficher la date de dernière sauvegarde et l’état de persistance.
- Prévoir une migration explicite entre versions du schéma de données.
- Tester les quotas IndexedDB, les refus d’écriture et le stockage saturé.
- Permettre l’export des projets et données afin d’éviter le verrouillage dans un navigateur.
- Héberger localement les polices si l’expérience doit être totalement autonome.

---

## 7. Sécurité et confidentialité

### Mesures positives repérées

- La clé Gemini est utilisée côté serveur et non dans le code client examiné.
- Les entrées de question et de contexte sont bornées et assainies côté backend.
- Le corps JSON est limité à 64 Ko.
- Des en-têtes de sécurité sont définis.
- Les imports CSV neutralisent certains préfixes de formules de tableur.
- Les imports JSON filtrent des clés dangereuses liées au prototype.
- Les couleurs CSS et les contenus de tooltip sont contrôlés dans les fonctions testées.
- Le rendu de texte de l’assistant utilise des composants React et ne semble pas injecter directement du HTML brut.

### Points à améliorer

1. **Quota mémoire :** voir la section IA ; il ne protège pas durablement une API publique.
2. **Origine des requêtes :** définir une politique CORS/CSRF cohérente et limiter les origines autorisées si l’API est utilisée depuis un domaine public.
3. **Abus automatisés :** ajouter une protection adaptée au déploiement, sans se fier uniquement à l’adresse IP en mémoire.
4. **Confidentialité :** expliquer précisément ce qui est envoyé à Gemini et demander le consentement avant le partage de données de projet.
5. **Secrets :** vérifier que les variables réelles ne sont jamais commitées. L’archive contient `.env.example`, ce qui est normal ; elle ne doit pas contenir de véritable clé.
6. **CSP :** la politique CSP de `vercel.json` doit être testée avec les dépendances et les ressources effectivement chargées. Ne pas la relâcher globalement pour corriger une erreur isolée.
7. **Sauvegardes :** les données locales du navigateur peuvent être perdues à la suppression des données du site ou au changement d’appareil.

---

## 8. UX, interface et direction artistique

### Ce que le code permet de constater

- L’interface utilise React, Tailwind, Lucide, des composants dédiés et des vues séparées.
- La navigation est regroupée par domaines : ingénierie/données, référence/apprentissage, assistance/espace.
- Les équations sont rendues avec KaTeX.
- Les graphiques et schémas scientifiques disposent de composants dédiés.
- Des animations sont présentes pour certains schémas hydrauliques.
- Le code prévoit les préférences clair/sombre et le respect de `prefers-reduced-motion`.
- La navigation comprend une palette de commandes.

### Limite de cet audit

Aucune capture du navigateur ni session interactive n’a été fournie. Il est donc impossible de certifier ici la qualité réelle du rendu, les espacements, les contrastes, les problèmes sur mobile ou la fluidité des interactions. Une analyse visuelle doit être faite après lancement de la version auditée.

### Direction artistique recommandée : « laboratoire numérique calme »

Pour un outil d’ingénierie, le design doit être élégant mais rester au service de la lecture des données.

- Fond clair légèrement cassé ou fond sombre profond, sans contraste agressif.
- Surfaces translucides limitées aux panneaux secondaires, avec flou modéré.
- Cartes sobres, bordures fines, ombres légères et hiérarchie typographique nette.
- Couleur principale froide (bleu pétrole / cyan) réservée aux actions et données actives.
- Couleurs d’état cohérentes : succès, avertissement, erreur.
- Chiffres tabulaires, unités alignées et résultats importants faciles à comparer.
- Formules et hypothèses présentées dans des blocs lisibles.
- Sur mobile : navigation compacte, formulaires en une colonne, graphiques redimensionnés et tableaux utilisables sans zoom excessif.
- Animations discrètes, jamais au détriment de la lisibilité ou des performances.

**À éviter :** le verre dépoli sur chaque composant, les reflets décoratifs trop présents, les dégradés omniprésents et les animations longues. Le « Liquid Glass » doit être une finition, pas le système de conception entier.

### Tests UX indispensables

- Téléphone Android de petite largeur et téléphone grand écran.
- Ordinateur avec clavier uniquement.
- Thème clair et sombre.
- État hors ligne, chargement lent, erreur API et quota épuisé.
- Formulaires avec valeurs extrêmes et messages d’erreur.
- Graphiques avec beaucoup de points.
- Navigation directe vers une URL interne puis actualisation.
- Accessibilité : focus visible, libellés, contraste, navigation clavier et lecteurs d’écran.

---

## 9. Tests et qualité logicielle

### Tests identifiés

Le dépôt contient quatre fichiers de tests dans `tests/physics/`, avec environ 45 cas `it()` détectés par recherche statique. Ils couvrent notamment :

- calculs du moteur ;
- propriétés de fluides en fonction de la température ;
- convergence Hardy-Cross ;
- analyse de pompes ;
- instruments de mesure ;
- import tabulaire et contrôle qualité ;
- sanitisation JSON ;
- fallback RAG ;
- export PDF et hydratation ;
- validation de requêtes API et absence de clé Gemini ;
- protection de certaines entrées HTML/CSV.

### Important

**Les tests n’ont pas été exécutés pendant cet audit.** L’archive ne contient pas de dossier `node_modules/`. Le nombre de tests détectés ne constitue donc pas un résultat de pipeline vert.

### Commandes de validation à exécuter dans le projet

```bash
npm install
npm run lint
npm test
npm run build
```

Ou, si le projet est géré avec Bun, utiliser le gestionnaire retenu par l’équipe et le lockfile correspondant. Éviter de mélanger npm et Bun sans décision claire.

### À ajouter

- tests unitaires systématiques de toutes les fonctions scientifiques ;
- tests de propriétés (conservation, monotonie, invariants) ;
- tests de régression sur cas réels de laboratoire ;
- tests d’intégration des API et du stockage ;
- tests de parcours utilisateur critiques ;
- contrôle automatique des dépendances et vulnérabilités ;
- pipeline CI qui bloque une livraison si lint, tests ou build échouent.

---

## 10. Déploiement et configuration

### Fichiers observés

- `vite.config.ts` : Vite, React, Tailwind, PWA et cache.
- `server.ts` : serveur Express, routes du tuteur et middleware Vite en développement.
- `api/tutor.ts` et `api/tutor/status.ts` : fonctions destinées à un environnement de type Vercel.
- `vercel.json` : build Vite, réécriture SPA, en-têtes et CSP.
- `.env.example` : variables documentées.

### Points à vérifier

- Le déploiement doit réellement exposer `/api/tutor` et `/api/tutor/status`.
- Une version hébergée uniquement en statique ne peut pas exécuter le backend Gemini ; le client prévoit déjà un fallback RAG dans ce cas.
- Les chemins d’API utilisent des chemins absolus `/api/...`. Vérifier les sous-chemins et domaines de déploiement.
- Vérifier que les secrets sont configurés dans l’environnement serveur, jamais dans les variables `VITE_*`.
- Vérifier les routes internes après actualisation directe.
- Vérifier que la CSP ne bloque pas les appels API, polices, scripts ou workers requis.
- Vérifier que le serveur Express et les fonctions serverless ne sont pas confondus dans les procédures de déploiement.

### Nettoyage du projet

- Remplacer `react-example` par un nom de package cohérent, par exemple `fluidlab`.
- Passer la version `0.0.0` à une version initiale explicite.
- Documenter la commande de développement, le build, les tests et les environnements.
- Clarifier si Bun ou npm est le gestionnaire officiel.
- Ajouter une documentation d’installation et de déploiement reproductible.

---

## 11. Écart entre cahier des charges et code actuel

Le cahier des charges présent dans `public/assets/aistudio/` décrit FLUIDLAB comme un laboratoire numérique francophone, destiné aux étudiants, enseignants et élèves ingénieurs. Il insiste sur les calculs déterministes, la transparence, les outils pédagogiques, l’assistant Gemini et l’utilité hors ligne.

| Exigence du cahier des charges | État observé dans le dépôt |
|---|---|
| Calculs scientifiques indépendants de l’IA | Présents |
| Formules, unités et étapes de calcul | Présents sur plusieurs outils |
| Bibliothèque de notions et formules | Présente |
| Exercices et apprentissage | Présents |
| Assistant pédagogique Gemini | Code présent, modèle et production à vérifier |
| Mode documentaire local | Présent |
| Laboratoire virtuel | Présent |
| Analyse de données expérimentales | Présente |
| Pompes et réseaux hydrauliques | Présents |
| Rapports de TP | Présents |
| Fonctionnement hors ligne | Partiel ; à valider en conditions réelles |
| Architecture Supabase envisagée dans le document | Non identifiée dans le code examiné |
| Validation scientifique par référence indépendante | À renforcer |
| Synchronisation multi-appareils | Non identifiée dans la version examinée |

---

## 12. Feuille de route priorisée

La feuille de route ci-dessous est organisée par lots de livraison cohérents. Chaque lot doit aboutir à un résultat vérifiable ; il ne s’agit pas d’ajouter des écrans sans validation.

### Lot 0 — Stabilisation et vérité du produit

**Objectif :** savoir précisément ce qui fonctionne en production.

- Exécuter lint, tests et build.
- Vérifier les routes API sur le domaine déployé.
- Vérifier la clé et l’identifiant du modèle Gemini.
- Tester l’assistant avec quota disponible, quota dépassé et clé absente.
- Tester la PWA hors ligne.
- Vérifier l’import CSV/XLSX et l’export PDF sur mobile.
- Corriger les erreurs bloquantes avant toute nouvelle fonctionnalité.

**Livrable :** rapport de validation reproductible et liste d’anomalies priorisées.

### Lot 1 — Fiabilité scientifique

- Créer une fiche de référence pour chaque modèle.
- Ajouter les cas de validation numériques indépendants.
- Couvrir les limites physiques et les erreurs d’unités.
- Vérifier les corrélations de fluides et leurs domaines.
- Ajouter une traçabilité des sources et des hypothèses dans les résultats.
- Faire relire les modèles par un référent scientifique.

**Livrable :** dossier de validation scientifique et suite de tests de référence.

### Lot 2 — Données et projets robustes

- Formaliser les versions de schéma.
- Ajouter sauvegarde et restauration JSON.
- Gérer les conflits et erreurs de persistance.
- Améliorer l’export des données et des études.
- Ajouter des métadonnées de provenance, date, auteur et instrument.
- Garantir qu’une mise à jour PWA ne détruit pas le travail en cours.

**Livrable :** espace de travail durable, exportable et récupérable.

### Lot 3 — Assistant fiable et économique

- Vérifier le modèle Gemini et le comportement réel de l’API.
- Revoir le quota et le rate limiting pour l’environnement de déploiement.
- Améliorer le RAG local : pertinence, classement, sources et absence de réponse lorsqu’aucun document n’est pertinent.
- Afficher clairement si une réponse vient de Gemini, du cache ou du RAG local.
- Ajouter un consentement explicite au partage de données de projet.
- Ajouter des tests de non-invention et de fidélité au contexte numérique.

**Livrable :** assistant transparent, utile même sans IA distante, avec limites visibles.

### Lot 4 — UX professionnelle et mobile

- Réaliser un audit visuel sur vrais appareils.
- Uniformiser les composants, formulaires, tableaux et états vides.
- Améliorer les graphiques et leur export.
- Définir le système de design « laboratoire numérique calme ».
- Tester accessibilité, clavier, contrastes et réduction des animations.
- Optimiser les écrans lourds et le temps de chargement.

**Livrable :** interface cohérente, responsive et validée par parcours utilisateur.

### Lot 5 — Livraison et maintenance

- CI : lint, tests, build et audit des dépendances.
- Environnements distincts de développement et production.
- Journalisation des erreurs serveur sans données personnelles inutiles.
- Documentation utilisateur et documentation technique.
- Procédure de sauvegarde, restauration et publication.
- Versionnement et notes de version.

**Livrable :** version publiable et maintenable avec procédure de release.

---

## 13. Indicateurs de qualité à suivre

| Indicateur | Cible de maturité |
|---|---|
| Build de production | Réussite systématique |
| Tests automatisés | Tous les tests critiques exécutés en CI |
| Calculs critiques | Cas de référence documentés et vérifiés |
| Résultats | Unités, hypothèses et limites visibles |
| Assistant | Origine de réponse et indisponibilité clairement indiquées |
| Données | Export et restauration testés |
| PWA | Parcours hors ligne validés |
| Mobile | Aucun débordement ou formulaire inutilisable |
| Sécurité | Secrets hors client, quotas robustes, imports contrôlés |
| Déploiement | API et navigation interne testées sur le domaine réel |

---

## 14. Décisions recommandées

1. **Ne pas réécrire l’application.** Le dépôt contient déjà un socle utile ; une refonte totale introduirait des risques et ferait perdre des fonctionnalités.
2. **Ne pas ajouter Supabase tout de suite.** Le stockage local est cohérent avec le principe offline-first. Une synchronisation distante ne doit être ajoutée que lorsqu’un besoin multi-appareil ou collaboratif est clairement défini, et seulement avec une solution compatible avec la contrainte de gratuité.
3. **Ne pas faire dépendre les calculs de Gemini.** Le moteur scientifique doit rester autonome.
4. **Ne pas confondre quota applicatif et gratuité garantie.** Les limites de Gemini et de l’hébergeur dépendent de leurs offres et peuvent évoluer.
5. **Ne pas déclarer le produit “validé professionnellement” avant les tests scientifiques et de terrain.**
6. **Conserver le français comme langue principale**, avec une terminologie technique cohérente et des unités SI explicites.
7. **Faire passer la fiabilité avant l’effet visuel.** Le design peut devenir plus raffiné, mais les résultats, les hypothèses et les données doivent rester au premier plan.

---

## 15. Conclusion

FLUIDLAB possède déjà les éléments d’un véritable laboratoire numérique pédagogique en mécanique des fluides. Sa valeur ne réside pas seulement dans son interface : elle réside dans la combinaison de moteurs de calcul déterministes, d’outils d’analyse de pompes et de réseaux, de données expérimentales, d’un laboratoire virtuel, d’une bibliothèque et d’un assistant hybride.

Le projet est donc **plus avancé qu’un prototype illustratif**, mais son niveau de fiabilité scientifique et opérationnelle reste à démontrer. La meilleure suite consiste à stabiliser l’existant, valider les modèles, vérifier l’assistant Gemini en production, rendre la persistance et les quotas robustes, puis améliorer l’expérience utilisateur sur des appareils réels.

**La prochaine version de FLUIDLAB doit être moins une accumulation de fonctionnalités et davantage une version vérifiée, traçable, récupérable et digne de confiance.**

---

## Annexe — Commandes de contrôle

À lancer depuis la racine du dépôt, avec les dépendances installées :

```bash
npm install
npm run lint
npm test
npm run build
```

Pour démarrer le serveur de développement :

```bash
npm run dev
```

Pour vérifier les routes de l’assistant sur un déploiement :

```bash
curl -i https://VOTRE-DOMAINE/api/tutor/status
```

Ne jamais inscrire une clé Gemini réelle dans le dépôt ou dans une variable préfixée `VITE_`. Configurer `GEMINI_API_KEY` uniquement dans l’environnement serveur sécurisé.
