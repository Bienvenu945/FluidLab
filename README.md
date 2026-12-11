# FLUIDLAB — Architecture Scientifique Découplée (React + FastAPI)

**FLUIDLAB** est une plateforme d’ingénierie et de travaux pratiques en mécanique des fluides et turbomachines.  
L’interface utilisateur (React, TypeScript, Apache ECharts, Three.js) est strictement découplée du moteur de génération de courbes et de calcul numérique, entièrement exécuté par un **backend Python indépendant (FastAPI + NumPy + SciPy + Pydantic + Uvicorn)**.

---

## 1. Architecture du projet

```text
PROJECT/
├── src/                          # Frontend React + TypeScript + Vite
│   ├── components/
│   │   └── scientific/
│   │       └── ScientificChart.tsx  # Graphe Apache ECharts (zoom, précision .2d/.3d/.4d, Auto Y)
│   ├── features/                 # Vues métier (pompes, turbines, compresseurs, labo virtuel, calculateurs)
│   ├── hooks/
│   │   └── useCurveApi.ts        # Hook React debounced + AbortController anti-race-condition
│   ├── services/
│   │   └── curveApi.ts           # Client HTTP typé vers l’API Python (sans fallback TS)
│   └── physics/                  # Calculs scalaires locaux & modèles de données
│
├── backend/                      # Moteur scientifique Python (FastAPI + NumPy + SciPy)
│   ├── app/
│   │   ├── main.py               # Point d’entrée FastAPI, CORS & /health
│   │   ├── api/routes/curves.py  # Routes REST (/api/courbe & /api/curves/*)
│   │   ├── core/                 # Configuration & gestionnaires d’erreurs HTTP JSON
│   │   ├── schemas/curve.py      # Contrats Pydantic d’entrée/sortie (NaN -> null)
│   │   ├── services/curve_service.py # Orchestration des études & courbes
│   │   ├── engines/
│   │   │   ├── numerical_engine.py     # Colebrook-White (SciPy), pompes, turbines, compresseurs, profils
│   │   │   └── interpolation_engine.py # Régressions, racines brentq & grilles 2D/3D
│   │   └── utils/validation.py   # Validation numérique et sanitisation IEEE-754
│   ├── tests/                    # Suite pytest (API + physique numérique)
│   ├── requirements.txt          # Dépendances de production
│   ├── requirements-dev.txt      # Dépendances de test (pytest, httpx)
│   └── render.yaml               # Blueprint de déploiement Render
│
├── tests/                        # Suite Vitest frontend
├── .env.example                  # Variables d’environnement frontend
└── vercel.json                   # Configuration & CSP pour déploiement frontend
```

---

## 2. Démarrage en développement local

### Backend Python (port `8000`)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows : .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- Documentation interactive Swagger : `http://localhost:8000/docs`
- Vérification de santé : `http://localhost:8000/health`

### Frontend React / Vite (port `3000`)

```bash
npm install
npm run dev
```

En mode développement (`import.meta.env.DEV`), si `VITE_API_URL` n’est pas défini, le client `src/services/curveApi.ts` cible automatiquement `http://localhost:8000`.  
Vous pouvez également créer un `.env.local` à la racine :

```env
VITE_API_URL=http://localhost:8000
```

---

## 3. Variables d’environnement

### Frontend (`.env.example`)
| Variable | Description | Exemple |
| --- | --- | --- |
| `VITE_API_URL` | URL publique du backend Python FastAPI (obligatoire en production) | `https://mon-api-python.onrender.com` |
| `VITE_BASE_PATH` | Chemin de base du déploiement statique | `/` |

> **Sécurité build production :** en build de production (`npm run build`), aucune URL `localhost` n’est embarquée dans `dist/`. Si `VITE_API_URL` est absent en production, le client signale explicitement une erreur de configuration (`CONFIG_ERROR`) sans masquer le problème par un calcul local.

### Backend (`backend/app/core/config.py`)
| Variable | Description | Exemple |
| --- | --- | --- |
| `FRONTEND_URL` | Origine(s) frontend autorisée(s) par CORS (séparées par des virgules) | `https://fluidlab.vercel.app` |
| `ALLOWED_ORIGINS` | Origines CORS additionnelles éventuelles | `https://preview.fluidlab.app` |
| `APP_ENV` | Environnement d’exécution (`development` ou `production`) | `production` |

---

## 4. Déploiement

### Backend sur Render (`backend/render.yaml`)

1. Créer un nouveau **Web Service** ou **Blueprint** sur Render pointant vers ce dépôt.
2. Vérifier les paramètres du service définis dans `backend/render.yaml` :
   - **Root Directory** : `backend`
   - **Runtime** : `Python` (`3.11.9`)
   - **Build Command** : `pip install -r requirements.txt`
   - **Start Command** : `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path** : `/health`
3. Configurer la variable d’environnement `FRONTEND_URL` sur Render avec l’URL de production du frontend (ex. `https://mon-frontend.vercel.app`) afin d’autoriser les requêtes CORS.

### Frontend sur Vercel / Netlify

1. Configurer `VITE_API_URL` dans les variables d’environnement du projet avec l’URL HTTPS Render (sans slash final, ex. `https://fluidlab-curve-engine.onrender.com`).
2. `vercel.json` autorise déjà les connexions sortantes HTTPS (`connect-src 'self' https: ...`) dans l’en-tête `Content-Security-Policy`.
3. Construire avec `npm run build` (`dist/`).

---

## 5. Endpoints de l’API Python

| Méthode | Route | Rôle scientifique |
| --- | --- | --- |
| `GET` | `/health` | État et version du service FastAPI |
| `GET` / `POST` | `/api/courbe` | Générateur paramétrique générique (`sine`, `cosine`, `polynomial`, `exponential`, `logarithmic`, `rational`, `gaussian`, `damped_oscillation`, `moody`, `hydraulic_profile`, `pipe_head_loss`, `venturi_calibration`) |
| `POST` | `/api/curves/regression` | Régression polynomiale moindres carrés ($R^2$, RMSE, équation LaTeX) |
| `POST` | `/api/curves/moody` | Diagramme de Moody (laminaire $64/Re$ + Colebrook-White via `scipy.optimize.brentq`) |
| `POST` | `/api/curves/hydraulic-profile` | Profils de vitesse, pression et piézométrie le long d’une conduite |
| `POST` | `/api/curves/pipe-sweep` | Balayage $\Delta H(Q)$ Darcy-Weisbach |
| `POST` | `/api/curves/venturi-sweep` | Courbe de calibration $\Delta P(Q)$ Venturi |
| `POST` | `/api/curves/pump-study` | Courbes $H(Q)$, $P(Q)$, $\eta(Q)$, point de fonctionnement, NPSHa/NPSHr & colline de rendement |
| `POST` | `/api/curves/pump-affinity` | Lois de similitude (vitesse $N$ et rognage roue $D$) |
| `POST` | `/api/curves/pump-combine` | Couplage de deux pompes en série et en parallèle |
| `POST` | `/api/curves/pump-family` | Courbes caractéristiques engrenages, pistons et hélice axiale |
| `POST` | `/api/curves/turbine` | Courbes & colline de rendement Pelton, Francis et Kaplan |
| `POST` | `/api/curves/compressor` | Cycles $P$–$V$, $T$–$s$ et carte compresseur (pistons, vis, centrifuge) |

Toutes les valeurs non finies (`NaN`, `±Inf`) issues des discontinuités ou domaines restreints sont converties en `null` JSON côté Python et rendues avec rupture propre (`connectNulls: false`) dans Apache ECharts.

---

## 6. Tests et vérifications

```bash
# Tests unitaires & API Python (backend)
cd backend && pytest tests -v

# Tests unitaires frontend
npx vitest run

# Vérification TypeScript & build production
npm run lint
npm run build
```
