# SNAPIT — Smart Nutrition Tracker (Phases 1–6 Complete)

[![Live Demo](https://img.shields.io/badge/Live%20Demo-snapit--web.onrender.com-2f7954?style=for-the-badge)](https://snapit-web.onrender.com)
[![API Health](https://img.shields.io/badge/API-snapit--api--d0yk.onrender.com-3b82f6?style=for-the-badge)](https://snapit-api-d0yk.onrender.com/api/health)
[![SNAPIT CI](https://github.com/raguraghul1903-cyber/snapit/actions/workflows/ci.yml/badge.svg)](https://github.com/raguraghul1903-cyber/snapit/actions/workflows/ci.yml)

SNAPIT is a full-stack AI-assisted food recognition and nutrition tracking web application built with **React + Vite**, **Node.js + Express 5**, **MongoDB + Mongoose**, **JWT authentication**, and **AI vision & nutrition estimation**.

## Live Links

- **Web App:** https://snapit-web.onrender.com
- **Backend API Health:** https://snapit-api-d0yk.onrender.com/api/health
- **Note:** Hosted on Render's free tier — if the backend API has been idle for ~15 minutes, the first request may take 30–50 seconds to wake up.

## Roadmap Status

| Phase | Scope | Status | Docs |
| --- | --- | --- | --- |
| **Phase 1** | Dashboard UI (green/white design system, calorie ring, macro bars, weekly chart) | Completed | [README_PHASE1.md](./README_PHASE1.md) |
| **Phase 2** | Functional frontend (CRUD meals, search/filters, goals, settings, localStorage) | Completed | [README_PHASE2.md](./README_PHASE2.md) |
| **Phase 3** | Backend development (Node.js, Express 5, MongoDB/Mongoose, REST APIs, JWT Auth) | Completed | [README_PHASE3.md](./README_PHASE3.md) |
| **Phase 4** | AI food recognition (image upload via `multer`, Gemini/OpenAI Vision + demo fallback) | Completed | [README_PHASE4.md](./README_PHASE4.md) |
| **Phase 5** | AI nutrition estimation & AI Coach (USDA/IFCT DB, portion scaling, micronutrients, health score, body-weight ratio chat agent) | Completed | [README_PHASE5.md](./README_PHASE5.md) |
| **Phase 6** | Testing and deployment (unit/API tests, GitHub Actions CI, Docker, Render, Vercel) | Completed | [README_PHASE6.md](./README_PHASE6.md) |

## Architecture Overview

```text
SNAPIT_Phase2_Complete/
├── index.html
├── vite.config.js                 # Vite dev proxy (/api -> http://localhost:5000)
├── src/
│   ├── App.jsx                    # Dashboard, My Meals, Nutrition, Goals, Settings, Scanner
│   ├── styles.css                 # SNAPIT green/white UI system
│   ├── context/SnapItContext.jsx  # Hybrid API + localStorage state & auth session
│   ├── services/api.js            # Fetch client with JWT bearer token & FormData uploads
│   └── components/
│       ├── AuthModal.jsx          # Sign in / Register modal
│       └── FoodScanner.jsx        # Phase 4 & 5 photo scan + text estimator + portion scaling
└── backend/
    ├── server.js                  # Express 5 entry point
    ├── .env.example               # Environment variable template (copy to backend/.env)
    ├── config/db.js               # MongoDB Atlas connection manager (+ optional dev fallback)
    ├── models/
    │   ├── User.js                # User, goals & settings schema
    │   ├── Meal.js                # Meal journal schema (with fiber, sugar, sodium, source)
    │   └── Scan.js                # AI scan & estimation history schema
    ├── services/
    │   ├── dataStore.js           # Unified Mongoose / local dev JSON store repository
    │   ├── aiService.js           # Gemini Vision / OpenAI Vision + local fallback classifier
    │   └── nutritionEstimator.js  # Portion scaler, meal text parser, health score & insights
    ├── data/
    │   └── nutritionDatabase.js   # 50+ global & Indian foods per-100g reference data
    ├── middlewares/
    │   ├── authMiddleware.js      # JWT verification
    │   └── errorMiddleware.js     # Express 5 404 + global error handler
    ├── controllers/
    │   ├── authController.js
    │   ├── mealController.js
    │   └── aiController.js
    └── routes/
        ├── healthRoutes.js
        ├── authRoutes.js
        ├── mealRoutes.js
        └── aiRoutes.js
```

## Quick Start

### 1. Install dependencies

```bash
npm install
npm --prefix backend install
```

### 2. Configure environment variables

Copy `backend/.env.example` to `backend/.env` and configure:

- `MONGO_URI`: Replace `YOUR_PASSWORD` with your MongoDB Atlas password (or local MongoDB URI).
  - *Tip:* While `ENABLE_DEV_FALLBACK=true` and `MONGO_URI` is still a placeholder, the backend boots with a local dev JSON store (`backend/data/dev-store.json`) so you can test every endpoint immediately.
- `JWT_SECRET`: A long random secret string for signing JWT tokens.
- `GEMINI_API_KEY` *(optional)*: Enables live **Google Gemini Vision** food recognition & AI text nutrition estimation (`gemini-2.5-flash`).
- `OPENAI_API_KEY` *(optional)*: Alternative live vision provider (`gpt-4o-mini`).

### 3. Run backend & frontend

Open two terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm --prefix backend run dev

# Terminal 2 — Frontend Dashboard (http://localhost:5173)
npm run dev
```

## REST API Reference

### Health
- `GET /api/health` — API uptime, database mode (`mongodb` or `local-dev-fallback`), AI provider status

### Auth & Profile (Phase 3)
- `POST /api/auth/register` — Create account, hash password (`bcryptjs`), seed starter meals, return JWT
- `POST /api/auth/login` — Authenticate and return JWT
- `GET /api/auth/me` *(protected)* — Fetch current user profile, goals & settings
- `PUT /api/auth/goals` *(protected)* — Update daily calorie/macro/fiber/weight goals
- `PUT /api/auth/settings` *(protected)* — Update profile name, reminder, units & week start
- `POST /api/auth/reset` *(protected)* — Reset meals and goals to defaults

### Meals Journal (Phase 3)
- `GET /api/meals` *(protected)* — List meals (`?date=YYYY-MM-DD&category=&search=`)
- `GET /api/meals/summary` *(protected)* — Daily totals, remaining targets, and 7-day history
- `POST /api/meals` *(protected)* — Create a meal
- `GET /api/meals/:id` *(protected)* — Get single meal
- `PUT /api/meals/:id` *(protected)* — Update meal
- `DELETE /api/meals/:id` *(protected)* — Delete meal

### AI Food Recognition, Nutrition Estimation & Coach Agent (Phases 4 & 5+)
- `GET /api/ai/status` — Check active AI provider (`gemini`, `openai`, or `local-nutrition-engine`)
- `GET /api/ai/foods?q=` — Search built-in USDA/IFCT reference food database
- `POST /api/ai/recognize` *(protected, multipart `image` + optional `hint`)* — Recognize food items from photo & estimate nutrition
- `POST /api/ai/estimate-nutrition` *(protected)* — Estimate full macros, fiber, sugar, sodium, health score & insights from plain-text description
- `POST /api/ai/recalculate` *(protected)* — Recalculate totals & insights after portion edits
- `GET /api/ai/scans` *(protected)* — Retrieve user's scan history
- `POST /api/ai/scans/:id/save-meal` *(protected)* — Save an analyzed scan directly to the Meals collection
- `GET /api/ai/coach/history` *(protected)* — Fetch AI Coach chat thread and live body-weight/calorie ratio metrics
- `POST /api/ai/coach/chat` *(protected)* — Ask the AI Coach for food combinations tailored to body weight, protein g/kg ratio, remaining calories, and diet preference
- `DELETE /api/ai/coach/history` *(protected)* — Clear AI Coach conversation history

## Build Production Frontend

```bash
npm run build
```

## Security Notes

- `backend/.env` and `backend/data/dev-store.json` are excluded via `.gitignore`. Never commit API keys, database passwords, or JWT secrets.
