# SNAPIT — Phase 1: Dashboard UI

This phase establishes the core **React + Vite** dashboard layout and calm green/white visual design system for SNAPIT.

## Included

- **App Shell & Navigation**:
  - Fixed left sidebar with the `snapit` brand mark, navigation menu (`Dashboard`, `My Meals`, `Nutrition`, `My Goals`, `Settings`), help card, and user profile section.
  - Responsive slide-out mobile drawer with scrim overlay and hamburger toggle button.
  - Topbar with breadcrumb navigation, live date pill, and notification indicator.
- **Dashboard Overview Cards**:
  - Personalized time-of-day greeting (`Good morning / afternoon / evening`) and quick **Log a meal** primary action button.
  - **Calorie Intake Card**: large calorie total, circular conic-gradient progress ring, linear progress track, daily goal, and remaining calories summary.
  - **Macronutrients Balance Card**: protein, carbs, and fat totals, stacked horizontal proportion bar, legend, and individual macro progress bars.
  - **Today's Meals Card**: meal rows with category icons, timestamps, serving notes, calories, macro breakdowns, and search input.
  - **Smart Scanner Promo Card**: deep forest-green call-to-action card introducing food photo scanning.
  - **Weekly Calories Card**: 7-day bar chart with average daily calorie readout and goal caption.
  - **Daily Tip Banner** and footer status indicator.
- **Design System (`src/styles.css`)**:
  - Typography: `Manrope` (headings & KPIs) and `DM Sans` (body & controls).
  - Palette: soft off-white canvas (`#f5f7f2`), crisp white cards with subtle borders (`#e9ede6`), forest green brand accents (`#2f7954` / `#285f42`), and warm peach/purple/amber macro indicators.
  - Icons: `lucide-react`.
  - Responsive breakpoints for desktop, laptop (`≤1180px`), tablet (`≤950px`), mobile (`≤680px`), and small phones (`≤420px`).

## Tech Stack

- **React 18** + **Vite 6**
- **Lucide React** icons
- Plain CSS design tokens & CSS Grid / Flexbox

## Run Locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

## What Came Next

- **Phase 2** ([README_PHASE2.md](./README_PHASE2.md)) — interactive CRUD meals, filters, editable goals/settings, and `localStorage` persistence.
- **Phase 3** ([README_PHASE3.md](./README_PHASE3.md)) — Express 5 backend, MongoDB/Mongoose, JWT authentication, and REST APIs.
- **Phase 4** ([README_PHASE4.md](./README_PHASE4.md)) — AI food recognition from uploaded meal photos.
- **Phase 5** ([README_PHASE5.md](./README_PHASE5.md)) — AI nutrition estimation and conversational AI Nutrition Coach.
