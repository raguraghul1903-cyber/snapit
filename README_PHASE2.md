# SNAPIT — Phase 2 Functional Frontend

This project builds on the supplied SNAPIT Phase 1 React + Vite dashboard and preserves its green/white visual language.

## Included

- My Meals: list, add, edit, delete, search, date filter and meal-category filter.
- Meal fields: name, category, date, time, serving/notes, calories, protein, carbohydrates and fat.
- Shared state: React Context API (`src/context/SnapItContext.jsx`).
- Persistence: browser `localStorage` under `snapit-phase2-v1`.
- Dashboard: live calorie and macro totals, dynamic goals and recent meals.
- Nutrition: daily macro progress, last-seven-days calorie chart and date-based nutrition history.
- My Goals: editable calorie, protein, carbohydrate, fat and weight targets.
- Settings: profile name, reminder preference, units and week-start preference.
- Food Scanner frontend: image capture/upload, preview, sample recognition result and saving the sample to the meal journal.

## Run in Visual Studio Code

1. Extract this ZIP to a folder.
2. Open that folder in VS Code.
3. Open Terminal → New Terminal.
4. Run:

   ```bash
   npm install
   npm run dev
   ```

5. Open the local URL printed by Vite (normally `http://localhost:5173`).

## Important notes

- `node_modules` is intentionally excluded. Install dependencies on your own computer with `npm install`; do not copy `node_modules` from another operating system.
- The first run seeds three sample meals for the current date. After that, edits are saved in the browser's localStorage.
- Use Settings → Reset data to restore the sample data.
- The scanner currently uses a fixed demo estimate (Chicken rice: 610 kcal, P 42 g, C 64 g, F 18 g). It does not perform AI image recognition yet. A real model/API and backend are not included in this frontend-only Phase 2.
- Data is stored only in the current browser on the current device. Clearing browser site data will remove it. There is no account sync or server database yet.
