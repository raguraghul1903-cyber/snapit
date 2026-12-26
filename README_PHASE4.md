# SNAPIT — Phase 4: AI Food Recognition

This phase replaces the fixed Phase 2 mock scanner result with a real **backend image-upload and AI food recognition pipeline** supporting **Google Gemini Vision**, **OpenAI Vision**, and a transparent local fallback classifier.

## Included

- **Image Upload Pipeline** (`backend/routes/aiRoutes.js`):
  - Uses `multer` (`memoryStorage`) with strict **8 MB file-size limit** and `image/*` MIME-type validation (`JPG`, `PNG`, `WEBP`, `HEIC`).
  - Friendly `413` / `400` JSON errors handled through `backend/middlewares/errorMiddleware.js`.
- **Multi-Provider AI Vision Service** (`backend/services/aiService.js`):
  - **Primary (Live):** Google Gemini Vision (`GEMINI_API_KEY`, default model `gemini-2.5-flash`) using structured JSON output.
  - **Secondary (Live):** OpenAI Vision (`OPENAI_API_KEY`, default model `gpt-4o-mini`) when `GEMINI_API_KEY` is not set.
  - **Fallback (Offline / No API Key):** Heuristic local classifier that matches image filenames and optional user hints against the SNAPIT reference database (and returns explicit warnings telling the user when demo mode is active).
- **Structured Recognition Output**:
  - Overall `mealName`, `suggestedCategory` (`Breakfast`, `Lunch`, `Dinner`, `Snack`), `confidence` score (`0–1`), active `provider` & `model`, and `warnings`.
  - Per-item `items[]` list with item name, confidence percentage, portion description, and estimated grams.
- **Scan History & Save-to-Journal** (`backend/controllers/aiController.js` & `backend/models/Scan.js`):
  - Every recognized photo is saved to the user's scan history.
  - Users can review, edit the meal name/category, remove misidentified items, scale portions, and save the final meal directly into `/api/meals` with `source: "ai-scan"`.
- **Frontend Food Scanner** (`src/components/FoodScanner.jsx`):
  - Drag-and-drop upload, file picker, and mobile camera capture (`capture="environment"`).
  - Live image preview with change/remove controls and optional meal hint input.
  - Provider status badge (`gemini live`, `openai live`, or `Local engine`).
  - Recent AI scans history panel.

## API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/ai/status` | Public | Returns active AI provider (`gemini`, `openai`, or `local-nutrition-engine`), mode, and capabilities |
| `POST` | `/api/ai/recognize` | Bearer | Multipart form-data upload (`image` file + optional `hint` text) returning detected food items & nutrition |
| `GET` | `/api/ai/scans` | Bearer | List the authenticated user's recent scan records (`?limit=15`) |
| `POST` | `/api/ai/scans/:id/save-meal` | Bearer | Convert a reviewed scan (with optional edited items/summary) into a saved meal journal entry |

## Enabling Live AI Vision

Add one of the following keys to `backend/.env` and restart the backend server:

```env
# Option 1: Google Gemini (recommended)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash

# Option 2: OpenAI
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4o-mini
```

Without an API key, `POST /api/ai/recognize` still succeeds using `demo-classifier` and clearly displays a banner explaining how to enable pixel-level vision recognition.

## Verification Example

```bash
curl -X POST http://localhost:5000/api/ai/recognize \
  -H "Authorization: Bearer <YOUR_JWT>" \
  -F "image=@lunch.jpg" \
  -F "hint=chicken biryani with cucumber raita"
```
