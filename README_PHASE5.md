# SNAPIT — Phase 5: AI Nutrition Estimation & AI Nutrition Coach

This phase transforms detected food items and natural-language meal descriptions into **complete macro & micronutrient estimates**, **health scores**, **goal-aware insights**, and an interactive **AI Nutrition Coach chat agent** that recommends food combinations based on body weight and daily calorie ratios.

## Included

### 1. AI Nutrition Estimation Engine
- **Reference Food Database** (`backend/data/nutritionDatabase.js`):
  - 50+ common **global and Indian foods** (e.g., *idli, dosa, sambar, coconut chutney, poha, upma, chapati, paratha, dal tadka, rajma, chana masala, paneer tikka, chicken biryani, raita, avocado toast, boiled eggs, oatmeal, Greek yogurt, berries, grilled chicken, salmon, tofu, rice, quinoa, pasta, salad, almonds, whey shake, smoothies*).
  - Per-100g nutrition data for **calories, protein, carbohydrates, fat, fiber, sugar, and sodium**.
- **Portion & Text Parser** (`backend/services/nutritionEstimator.js`):
  - Parses natural-language descriptions such as `"2 idli with sambar and coconut chutney"` or `"250g grilled chicken, 150g rice"`.
  - Supports quantities and units (`g`, `grams`, `kg`, `oz`, `cup`, `bowl`, `plate`, `slice`, `piece`, `tbsp`, `tsp`, `glass`, `half`).
  - Uses **Gemini** or **OpenAI** when configured, falling back automatically to the local USDA/IFCT reference engine.
- **Health Score & Personalized Insights**:
  - Calculates a **0–100 Health Score** factoring in protein ratio, fiber density, sugar, sodium, and calorie balance.
  - Generates **goal-aware insights** comparing the meal against the user's remaining daily calorie and protein targets.
- **Interactive Frontend Controls** (`src/components/FoodScanner.jsx`):
  - **Describe meal** tab with clickable example prompts.
  - Live **portion multiplier buttons** (`0.5×`, `1×`, `1.5×`, `2×`) that rescale every macro and micronutrient in real time.
  - Ability to remove items, edit meal name/category, inspect fiber/sugar/sodium, and save directly to the journal (`source: "ai-estimate"`).

### 2. AI Nutrition Coach & Food Combination Agent
- **Body-Weight Ratio Engine** (`backend/services/nutritionCoach.js`):
  - Uses body weight (`kg`), goal type (`Lose weight`, `Maintain weight`, `Gain weight`), daily calorie/macro goals, and today's logged totals.
  - Computes recommended protein-per-kg ranges:
    - **Maintain weight:** `1.2–1.6 g/kg` (`~30 kcal/kg`)
    - **Lose weight:** `1.6–2.0 g/kg` (`~26 kcal/kg`)
    - **Gain weight:** `1.6–2.2 g/kg` (`~35 kcal/kg`)
  - Also extracts body weight directly from chat messages (e.g., `"I weigh 70 kg, suggest a high-protein vegetarian Indian dinner"`).
- **Interactive Chat UI** (`src/components/NutritionCoach.jsx`):
  - Accessible from the sidebar under **AI Coach** and from the Dashboard shortcut banner.
  - Top live metrics strip: Body Weight, Protein Ratio (`g/kg`), Remaining Calories today, and Weight Goal.
  - Dietary filter pills: `Any`, `Vegetarian`, `High Protein`, `Indian`, `Low Carb`, `Vegan`.
  - Embedded **Food Combination Cards** showing exact items, portions, macros, `+g/kg protein` contribution, rationale, and a one-click **`+ Log this combo`** button.
  - Persistent chat history stored in MongoDB (`backend/models/ChatMessage.js`) or local dev store, plus offline guest mode fallback.

## API Endpoints

### Nutrition Estimation
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/ai/foods?q=` | Public | Search the built-in USDA/IFCT reference food database |
| `POST` | `/api/ai/estimate-nutrition` | Bearer | Estimate full nutrition breakdown, health score & insights from plain text `{ "description": "..." }` |
| `POST` | `/api/ai/recalculate` | Bearer | Recalculate totals, health score & insights for an edited `{ "items": [...] }` list |

### AI Nutrition Coach Agent
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/ai/coach/history` | Bearer | Retrieve chat history and live body-weight/calorie ratio metrics |
| `POST` | `/api/ai/coach/chat` | Bearer | Send `{ "message": "...", "dietPreference": "Any" }` and receive reply + food combo cards + follow-up prompts |
| `DELETE` | `/api/ai/coach/history` | Bearer | Clear the user's AI Coach chat thread |

## Sample Queries to Try

- `"Suggest dinner for my remaining calories"`
- `"I weigh 70 kg, suggest a high-protein vegetarian Indian dinner"`
- `"How much protein per kg do I need?"`
- `"Build a full-day meal plan for my weight"`
- *(Food Scanner → Describe meal)* `"2 idli with sambar and coconut chutney"`

## Limitations

- Nutrition values are estimates intended for everyday tracking, not clinical or medical dietary advice. Actual calories vary by oil, sauces, brand, and exact portion weight.
- For live conversational reasoning and photo-based portion estimation, configure `GEMINI_API_KEY` (or `OPENAI_API_KEY`) in `backend/.env`.
