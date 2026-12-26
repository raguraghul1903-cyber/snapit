# SNAPIT — Phase 3: Backend Development

This phase adds the full **Node.js + Express 5 + MongoDB (Mongoose)** backend with **JWT authentication**, user profiles/goals/settings, and complete CRUD **REST APIs** for the meal journal.

## Included

- **Express 5 Server** (`backend/server.js`): CORS configuration, JSON/URL-encoded body parsing, `.env` loading from `backend/.env`, Express 5 404 handler, and centralized error handling (`backend/middlewares/errorMiddleware.js`).
- **MongoDB & Mongoose Models**:
  - `backend/models/User.js` — user credentials (`passwordHash`), daily calorie/macro/fiber/weight goals, and app settings.
  - `backend/models/Meal.js` — meal entries linked to `user`, supporting `calories`, `protein`, `carbs`, `fat`, `fiber`, `sugar`, `sodium`, `source`, and optional `scanId`.
  - `backend/models/Scan.js` — persisted AI scan and nutrition estimation history.
  - `backend/models/ChatMessage.js` — persisted AI Nutrition Coach conversations.
- **Unified Data Store** (`backend/services/dataStore.js` & `backend/config/db.js`):
  - Uses **MongoDB Atlas / local MongoDB** automatically whenever a valid `MONGO_URI` is configured.
  - Falls back explicitly to a git-ignored local JSON store (`backend/data/dev-store.json`) when `ENABLE_DEV_FALLBACK=true` and MongoDB is not configured yet — reported transparently by `/api/health`.
- **Authentication & Security**:
  - Password hashing with `bcryptjs`.
  - Stateless JWT tokens (`jsonwebtoken`) signed with `JWT_SECRET` (`backend/utils/token.js`).
  - Route protection middleware (`backend/middlewares/authMiddleware.js`) expecting `Authorization: Bearer <token>`.
- **Frontend Integration**:
  - `vite.config.js` dev proxy forwarding `/api` → `http://localhost:5000`.
  - `src/services/api.js` REST client and `src/components/AuthModal.jsx` Sign In / Register modal.
  - Hybrid `src/context/SnapItContext.jsx` supporting both cloud-synced accounts and offline/guest `localStorage` mode.

## REST API Endpoints

### Health
- `GET /api/health` — uptime, active database mode (`mongodb` or `local-dev-fallback`), and AI provider status.

### Authentication & Profile (`/api/auth`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new account, hash password, seed 3 starter meals, return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate with email/password and return JWT |
| `GET` | `/api/auth/me` | Bearer | Get current user profile, goals, and settings |
| `PUT` | `/api/auth/goals` | Bearer | Update daily calories, protein, carbs, fat, fiber, weight, and goal type |
| `PUT` | `/api/auth/settings` | Bearer | Update display name, reminder, units, and week start |
| `POST` | `/api/auth/reset` | Bearer | Reset meals and goals to starter sample data |

### Meals Journal (`/api/meals`) — all routes require Bearer token
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/meals` | List meals (supports `?date=YYYY-MM-DD`, `?category=`, `?search=`, `?startDate=`, `?endDate=`) |
| `GET` | `/api/meals/summary` | Daily totals, remaining targets, and last-7-days calorie/macro history |
| `POST` | `/api/meals` | Create a new meal entry |
| `GET` | `/api/meals/:id` | Fetch a single meal owned by the signed-in user |
| `PUT` | `/api/meals/:id` | Update a meal entry |
| `DELETE` | `/api/meals/:id` | Delete a meal entry |

## Environment Setup

1. Copy `backend/.env.example` to `backend/.env`.
2. Set `MONGO_URI` (local MongoDB or your MongoDB Atlas connection string).
3. Set a strong random `JWT_SECRET` (at least 16 characters).
4. Start the backend and frontend:

```bash
# Terminal 1 – Backend API (http://localhost:5000)
npm --prefix backend install
npm --prefix backend run dev

# Terminal 2 – Frontend (http://localhost:5173)
npm install
npm run dev
```

## Notes

- `backend/.env` and `backend/data/dev-store.json` are excluded via `.gitignore`. Never commit secrets or database credentials.
- In guest mode (when not signed in), Phase 2 `localStorage` persistence continues to work seamlessly.
