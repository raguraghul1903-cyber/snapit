const { NUTRITION_DATABASE } = require('../data/nutritionDatabase');

const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;

const scaleFromPer100g = (per100g, grams) => {
  const factor = Math.max(0.05, Number(grams) || 100) / 100;
  return {
    calories: Math.round(per100g.calories * factor),
    protein: round1(per100g.protein * factor),
    carbs: round1(per100g.carbs * factor),
    fat: round1(per100g.fat * factor),
    fiber: round1((per100g.fiber || 0) * factor),
    sugar: round1((per100g.sugar || 0) * factor),
    sodium: Math.round((per100g.sodium || 0) * factor),
  };
};

const summarizeItems = (items) =>
  items.reduce(
    (acc, item) => ({
      calories: Math.round(acc.calories + (Number(item.calories) || 0)),
      protein: round1(acc.protein + (Number(item.protein) || 0)),
      carbs: round1(acc.carbs + (Number(item.carbs) || 0)),
      fat: round1(acc.fat + (Number(item.fat) || 0)),
      fiber: round1(acc.fiber + (Number(item.fiber) || 0)),
      sugar: round1(acc.sugar + (Number(item.sugar) || 0)),
      sodium: Math.round(acc.sodium + (Number(item.sodium) || 0)),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0 }
  );

const suggestCategoryFromText = (text = '', fallback = 'Lunch') => {
  const lower = text.toLowerCase();
  const hour = new Date().getHours();
  if (/breakfast|idli|dosa|oat|toast|egg|pancake|poha|upma|smoothie|coffee/.test(lower)) return 'Breakfast';
  if (/snack|yogurt|berry|berries|banana|apple|almond|nut|chocolate|shake|fries/.test(lower)) return 'Snack';
  if (/dinner|steak|soup|pasta|pizza|salmon|roti|chapati|paneer/.test(lower)) return 'Dinner';
  if (/lunch|biryani|bowl|rice|salad|wrap|sandwich|dal|chana|rajma/.test(lower)) return 'Lunch';
  if (hour < 11) return 'Breakfast';
  if (hour < 15) return 'Lunch';
  if (hour < 18) return 'Snack';
  return fallback;
};

const UNIT_GRAM_HINTS = {
  g: 1,
  gram: 1,
  grams: 1,
  kg: 1000,
  oz: 28.35,
  tbsp: 16,
  tablespoon: 16,
  tsp: 5,
  teaspoon: 5,
  cup: 200,
  cups: 200,
  bowl: 250,
  bowls: 250,
  plate: 300,
  plates: 300,
  glass: 240,
  glasses: 240,
};

const normalizeFoodText = (rawText = '') =>
  String(rawText)
    .toLowerCase()
    .replace(/[_\-.]+/g, ' ')
    .replace(/\b(biriyani|briyani|biriyanis|biryanis)\b/g, 'biryani')
    .replace(/\b(chiken|chickn)\b/g, 'chicken')
    .replace(/\b(raitha)\b/g, 'raita')
    .replace(/\b(chappathi|chappati|chapathi)\b/g, 'chapati')
    .replace(/\b(pcs|pc)\b/g, 'pieces')
    .replace(/\b(two)\b/g, '2')
    .replace(/\b(three)\b/g, '3')
    .replace(/\b(four)\b/g, '4')
    .replace(/\b(five)\b/g, '5')
    .replace(/\b(one)\b/g, '1')
    .replace(/\s+/g, ' ')
    .trim();

const matchFoodsInText = (rawText = '') => {
  const cleaned = normalizeFoodText(rawText);
  if (!cleaned) return [];

  // Special accurate handling for Indian biryani + explicit piece counts
  // e.g. "biriyani with 2 chicken pieces and raita" -> biryani rice + 2 chicken pieces (no double-counting!)
  const hasBiryani = /\bbiryani\b/.test(cleaned);
  const hasExplicitChickenPieces = /(\d+(?:\.\d+)?)\s*(?:chicken\s*pieces?|pieces?\s*(?:of\s*)?chicken|drumsticks?|leg\s*pieces?)/.test(cleaned);
  const hasExplicitMuttonPieces = /(\d+(?:\.\d+)?)\s*(?:mutton\s*pieces?|pieces?\s*(?:of\s*)?mutton)/.test(cleaned);

  // Split natural meal clauses on commas, 'and', 'with', '+', '&', newlines
  const clauses = cleaned
    .split(/,|\band\b|\bwith\b|\+|&|\n|\//g)
    .map((s) => s.trim())
    .filter(Boolean);

  const matched = [];
  const usedKeys = new Set();

  for (const clause of clauses) {
    // Extract quantity & unit if present
    const qtyMatch = clause.match(/(\d+(?:\.\d+)?|\bhalf\b|\ba\b|\ban\b)\s*(g|grams?|kg|oz|tbsp|tablespoons?|tsp|teaspoons?|cups?|bowls?|plates?|glass(?:es)?|slices?|pieces?|servings?|eggs?|idlis?|dosas?|chapatis?|rotis?|parathas?)?/i);
    let qty = 1;
    let unit = '';
    if (qtyMatch) {
      const qRaw = qtyMatch[1].toLowerCase();
      qty = qRaw === 'half' ? 0.5 : qRaw === 'a' || qRaw === 'an' ? 1 : Number(qRaw) || 1;
      unit = (qtyMatch[2] || '').toLowerCase();
    }

    // Score database entries by longest matching alias
    let best = null;
    let bestScore = 0;

    for (const entry of NUTRITION_DATABASE) {
      // Avoid double-counting full chicken-biryani when the user explicitly listed chicken/mutton pieces
      if (hasBiryani && (hasExplicitChickenPieces || hasExplicitMuttonPieces) && (entry.key === 'chicken-biryani' || entry.key === 'mutton-biryani')) {
        continue;
      }
      for (const alias of entry.aliases) {
        const re = new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (re.test(clause)) {
          const score = alias.length + (entry.name.toLowerCase() === clause ? 10 : 0);
          if (score > bestScore) {
            best = entry;
            bestScore = score;
          }
        }
      }
    }

    // If biryani + explicit pieces skipped chicken-biryani, insert biryani-rice as the base
    if (!best && hasBiryani && (hasExplicitChickenPieces || hasExplicitMuttonPieces) && /\bbiryani\b/.test(clause) && !usedKeys.has('biryani-rice')) {
      best = NUTRITION_DATABASE.find((e) => e.key === 'biryani-rice') || null;
      bestScore = 10;
    }

    if (best && !usedKeys.has(best.key)) {
      usedKeys.add(best.key);
      let estimatedGrams = best.defaultGrams;
      let portionDescription = best.servingLabel;

      if (unit && UNIT_GRAM_HINTS[unit]) {
        estimatedGrams = Math.round(qty * UNIT_GRAM_HINTS[unit]);
        portionDescription = `${qty} ${unit} (~${estimatedGrams}g)`;
      } else if (qty !== 1) {
        estimatedGrams = Math.round(qty * best.defaultGrams);
        portionDescription = `${qty} × ${best.servingLabel} (~${estimatedGrams}g)`;
      } else {
        portionDescription = `${best.servingLabel} (~${estimatedGrams}g)`;
      }

      const scaled = scaleFromPer100g(best.per100g, estimatedGrams);
      matched.push({
        name: best.name,
        confidence: Math.min(0.96, 0.78 + bestScore * 0.015),
        portionDescription,
        estimatedGrams,
        category: best.category,
        ...scaled,
      });
    }
  }

  // Secondary whole-text scan for phrases without delimiters
  if (matched.length === 0) {
    for (const entry of NUTRITION_DATABASE) {
      if (usedKeys.has(entry.key)) continue;
      if (hasBiryani && (hasExplicitChickenPieces || hasExplicitMuttonPieces) && (entry.key === 'chicken-biryani' || entry.key === 'mutton-biryani')) {
        continue;
      }
      for (const alias of entry.aliases) {
        if (cleaned.includes(alias) && alias.length >= 3) {
          usedKeys.add(entry.key);
          const scaled = scaleFromPer100g(entry.per100g, entry.defaultGrams);
          matched.push({
            name: entry.name,
            confidence: 0.72,
            portionDescription: `${entry.servingLabel} (~${entry.defaultGrams}g)`,
            estimatedGrams: entry.defaultGrams,
            category: entry.category,
            ...scaled,
          });
          break;
        }
      }
      if (matched.length >= 4) break;
    }
  }

  return matched;
};

const calculateHealthScore = (summary) => {
  if (!summary || summary.calories <= 0) return 50;
  let score = 70;
  const proteinCalories = summary.protein * 4;
  const proteinPct = proteinCalories / Math.max(summary.calories, 1);

  if (proteinPct >= 0.2 && proteinPct <= 0.4) score += 12;
  else if (proteinPct >= 0.14) score += 6;
  else if (proteinPct < 0.08) score -= 8;

  if (summary.fiber >= 6) score += 10;
  else if (summary.fiber >= 3) score += 5;
  else if (summary.fiber < 1) score -= 4;

  if (summary.sugar > 28) score -= 12;
  else if (summary.sugar > 18) score -= 5;
  else if (summary.sugar <= 8) score += 4;

  if (summary.sodium > 1100) score -= 12;
  else if (summary.sodium > 750) score -= 5;
  else if (summary.sodium <= 450) score += 4;

  if (summary.calories > 950) score -= 8;
  return Math.max(15, Math.min(98, Math.round(score)));
};

const generateInsights = (summary, goals = {}, todayTotals = null) => {
  const insights = [];
  const calGoal = Number(goals.calories) || 2200;
  const proGoal = Number(goals.protein) || 120;
  const remainingCal = todayTotals ? Math.max(0, calGoal - (todayTotals.calories || 0)) : calGoal;

  const proteinPct = summary.calories > 0 ? Math.round(((summary.protein * 4) / summary.calories) * 100) : 0;
  if (proteinPct >= 25) {
    insights.push(`Strong protein balance (${proteinPct}% of calories) — supports satiety and muscle recovery.`);
  } else if (summary.protein < 15 && summary.calories >= 250) {
    insights.push('Consider adding a lean protein source (eggs, Greek yogurt, tofu, dal, or chicken) to stay fuller longer.');
  }

  if (summary.fiber >= 5) {
    insights.push(`Great fiber content (${summary.fiber} g) for steady energy and digestion.`);
  } else if (summary.calories >= 300) {
    insights.push('Adding greens, vegetables, or whole grains would boost fiber density.');
  }

  if (summary.sodium >= 800) {
    insights.push(`Moderate-to-high sodium (${summary.sodium} mg). Balance with plenty of water and low-sodium meals later.`);
  }

  if (summary.sugar >= 20) {
    insights.push(`Higher sugar meal (${summary.sugar} g). Pair with fiber or protein to slow glucose spikes.`);
  }

  if (todayTotals) {
    const projected = Math.round((todayTotals.calories || 0) + summary.calories);
    if (projected <= calGoal) {
      insights.push(`Fits your daily target: ${projected.toLocaleString()} / ${calGoal.toLocaleString()} kcal (${Math.max(0, calGoal - projected).toLocaleString()} kcal left after saving).`);
    } else {
      insights.push(`Would put today at ${projected.toLocaleString()} kcal (${(projected - calGoal).toLocaleString()} kcal over your ${calGoal.toLocaleString()} kcal goal).`);
    }
    const proteinLeftAfter = Math.round(proGoal - ((todayTotals.protein || 0) + summary.protein));
    if (proteinLeftAfter > 0) {
      insights.push(`You would still have ${proteinLeftAfter} g protein left to hit today's ${proGoal} g target.`);
    }
  } else if (summary.calories > remainingCal * 0.5) {
    insights.push(`This meal accounts for roughly ${Math.round((summary.calories / calGoal) * 100)}% of your daily calorie goal.`);
  }

  return insights.slice(0, 4);
};

const searchFoods = (query = '') => {
  const q = String(query || '').trim().toLowerCase();
  const list = q
    ? NUTRITION_DATABASE.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.category.toLowerCase().includes(q) ||
          f.aliases.some((a) => a.includes(q))
      )
    : NUTRITION_DATABASE.slice(0, 20);

  return list.slice(0, 25).map((f) => ({
    key: f.key,
    name: f.name,
    category: f.category,
    defaultGrams: f.defaultGrams,
    servingLabel: f.servingLabel,
    per100g: f.per100g,
    perServing: scaleFromPer100g(f.per100g, f.defaultGrams),
  }));
};

const recalculateMealEstimate = (items = [], goals = {}, todayTotals = null) => {
  const normalized = items
    .map((item) => ({
      name: String(item.name || 'Food item').trim(),
      confidence: Number(item.confidence ?? 0.9),
      portionDescription: item.portionDescription || `${Math.round(Number(item.estimatedGrams) || 100)}g`,
      estimatedGrams: Math.max(1, Math.round(Number(item.estimatedGrams) || 100)),
      category: item.category || 'Meal',
      calories: Math.max(0, Math.round(Number(item.calories) || 0)),
      protein: Math.max(0, round1(item.protein)),
      carbs: Math.max(0, round1(item.carbs)),
      fat: Math.max(0, round1(item.fat)),
      fiber: Math.max(0, round1(item.fiber)),
      sugar: Math.max(0, round1(item.sugar)),
      sodium: Math.max(0, Math.round(Number(item.sodium) || 0)),
    }))
    .filter((i) => i.name);

  const nutritionSummary = summarizeItems(normalized);
  const healthScore = calculateHealthScore(nutritionSummary);
  const insights = generateInsights(nutritionSummary, goals, todayTotals);

  return { items: normalized, nutritionSummary, healthScore, insights };
};

module.exports = {
  scaleFromPer100g,
  summarizeItems,
  suggestCategoryFromText,
  matchFoodsInText,
  calculateHealthScore,
  generateInsights,
  searchFoods,
  recalculateMealEstimate,
};
