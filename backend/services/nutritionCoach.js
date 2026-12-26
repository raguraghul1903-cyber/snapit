const crypto = require('crypto');

const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;

// Curated food combinations covering Indian & Global meals, veg/non-veg/vegan/low-carb
const COMBO_LIBRARY = [
  // Breakfast
  {
    id: 'bf-idli-sambar-eggs',
    title: 'High-protein idli, sambar & boiled eggs',
    category: 'Breakfast',
    tags: ['indian', 'high-protein', 'balanced'],
    items: [
      { name: 'Steamed idli', portion: '2 pieces' },
      { name: 'Vegetable sambar', portion: '1 bowl' },
      { name: 'Boiled eggs', portion: '2 large' },
    ],
    calories: 429,
    protein: 22.6,
    carbs: 52.8,
    fat: 13.4,
    fiber: 6.1,
    sugar: 4.9,
    sodium: 880,
    whyItFits: 'Balanced South Indian morning combo with slow carbs and quality egg protein.',
  },
  {
    id: 'bf-oats-yogurt-berries',
    title: 'Greek yogurt, oats & berry power bowl',
    category: 'Breakfast',
    tags: ['vegetarian', 'high-protein', 'balanced'],
    items: [
      { name: 'Cooked oatmeal', portion: '1 bowl (200g)' },
      { name: 'Greek yogurt', portion: '150g' },
      { name: 'Mixed berries', portion: '80g' },
      { name: 'Almonds', portion: '10g' },
    ],
    calories: 348,
    protein: 22.5,
    carbs: 41.4,
    fat: 11.1,
    fiber: 7.1,
    sugar: 12.8,
    sodium: 155,
    whyItFits: 'Light, fiber-rich vegetarian breakfast that keeps you full with minimal sugar spikes.',
  },
  {
    id: 'bf-avocado-egg-toast',
    title: 'Avocado toast & scrambled eggs',
    category: 'Breakfast',
    tags: ['vegetarian', 'balanced', 'low-carb'],
    items: [
      { name: 'Whole wheat toast', portion: '2 slices' },
      { name: 'Fresh avocado', portion: '1/2 avocado' },
      { name: 'Scrambled eggs', portion: '2 eggs' },
    ],
    calories: 475,
    protein: 22.3,
    carbs: 38.4,
    fat: 26.7,
    fiber: 9.2,
    sugar: 5.0,
    sodium: 668,
    whyItFits: 'Healthy fats plus solid protein to stabilize energy through the morning.',
  },
  {
    id: 'bf-poha-sprouts',
    title: 'Vegetable poha with curd & peanuts',
    category: 'Breakfast',
    tags: ['indian', 'vegetarian', 'balanced'],
    items: [
      { name: 'Vegetable poha', portion: '1 plate (180g)' },
      { name: 'Greek yogurt / curd', portion: '120g' },
      { name: 'Almonds / roasted nuts', portion: '15g' },
    ],
    calories: 409,
    protein: 19.7,
    carbs: 49.3,
    fat: 15.4,
    fiber: 5.8,
    sugar: 7.5,
    sodium: 503,
    whyItFits: 'Easy-to-digest Indian breakfast upgraded with curd and nuts for extra protein.',
  },
  // Lunch
  {
    id: 'ln-chicken-quinoa-salad',
    title: 'Grilled chicken, brown rice & greens',
    category: 'Lunch',
    tags: ['high-protein', 'balanced', 'gluten-free'],
    items: [
      { name: 'Grilled chicken breast', portion: '160g' },
      { name: 'Cooked brown rice', portion: '150g' },
      { name: 'Fresh garden salad', portion: '150g' },
    ],
    calories: 531,
    protein: 56.8,
    carbs: 48.0,
    fat: 10.9,
    fiber: 5.7,
    sugar: 4.5,
    sodium: 297,
    whyItFits: 'Lean high-protein plate ideal for hitting daily g/kg targets without excess calories.',
  },
  {
    id: 'ln-rajma-rice-raita',
    title: 'Rajma, steamed rice & cucumber raita',
    category: 'Lunch',
    tags: ['indian', 'vegetarian', 'balanced'],
    items: [
      { name: 'Rajma (kidney bean curry)', portion: '1 bowl (200g)' },
      { name: 'Steamed white rice', portion: '150g' },
      { name: 'Cucumber raita', portion: '100g' },
    ],
    calories: 509,
    protein: 19.7,
    carbs: 84.0,
    fat: 9.9,
    fiber: 11.4,
    sugar: 8.2,
    sodium: 807,
    whyItFits: 'Classic vegetarian complete-protein pairing with strong fiber for lasting fullness.',
  },
  {
    id: 'ln-chana-chapati-salad',
    title: 'Chana masala, 2 chapatis & salad',
    category: 'Lunch',
    tags: ['indian', 'vegetarian', 'vegan', 'balanced'],
    items: [
      { name: 'Chana masala', portion: '1 bowl (200g)' },
      { name: 'Whole wheat chapati', portion: '2 pieces' },
      { name: 'Fresh garden salad', portion: '120g' },
    ],
    calories: 566,
    protein: 23.7,
    carbs: 88.1,
    fat: 13.5,
    fiber: 18.4,
    sugar: 10.8,
    sodium: 969,
    whyItFits: 'Plant-based fiber powerhouse that fits steady fat loss or maintenance targets.',
  },
  {
    id: 'ln-biryani-raita-salad',
    title: 'Smart chicken biryani, raita & salad',
    category: 'Lunch',
    tags: ['indian', 'high-protein'],
    items: [
      { name: 'Chicken biryani', portion: '250g' },
      { name: 'Cucumber raita', portion: '100g' },
      { name: 'Fresh garden salad', portion: '100g' },
    ],
    calories: 533,
    protein: 28.3,
    carbs: 64.7,
    fat: 18.2,
    fiber: 5.6,
    sugar: 8.8,
    sodium: 1200,
    whyItFits: 'Portion-controlled biryani paired with cooling raita and fiber-rich salad.',
  },
  // Dinner
  {
    id: 'dn-paneer-chapati-broccoli',
    title: 'Paneer tikka, 2 chapatis & broccoli',
    category: 'Dinner',
    tags: ['indian', 'vegetarian', 'high-protein'],
    items: [
      { name: 'Paneer tikka', portion: '140g' },
      { name: 'Whole wheat chapati', portion: '2 pieces' },
      { name: 'Steamed broccoli', portion: '100g' },
    ],
    calories: 552,
    protein: 27.3,
    carbs: 56.3,
    fat: 25.2,
    fiber: 10.2,
    sugar: 6.4,
    sodium: 758,
    whyItFits: 'Slow-digesting casein protein from paneer helps overnight recovery.',
  },
  {
    id: 'dn-salmon-sweetpotato-broccoli',
    title: 'Baked salmon, sweet potato & broccoli',
    category: 'Dinner',
    tags: ['high-protein', 'low-carb', 'balanced'],
    items: [
      { name: 'Baked salmon fillet', portion: '150g' },
      { name: 'Roasted sweet potato', portion: '140g' },
      { name: 'Steamed broccoli', portion: '120g' },
    ],
    calories: 477,
    protein: 38.8,
    carbs: 37.6,
    fat: 19.4,
    fiber: 8.6,
    sugar: 10.8,
    sodium: 191,
    whyItFits: 'Omega-3 rich, low-sodium dinner supporting recovery and heart health.',
  },
  {
    id: 'dn-tofu-quinoa-salad',
    title: 'Stir-fried tofu, quinoa & garden greens',
    category: 'Dinner',
    tags: ['vegetarian', 'vegan', 'high-protein', 'low-carb'],
    items: [
      { name: 'Stir-fried tofu', portion: '160g' },
      { name: 'Cooked quinoa', portion: '150g' },
      { name: 'Fresh garden salad', portion: '140g' },
    ],
    calories: 487,
    protein: 34.8,
    carbs: 46.5,
    fat: 20.1,
    fiber: 10.1,
    sugar: 6.7,
    sodium: 200,
    whyItFits: 'Complete vegan protein with clean carbs and very low sodium.',
  },
  {
    id: 'dn-dal-chapati-curd',
    title: 'Light dal tadka, 2 chapatis & curd',
    category: 'Dinner',
    tags: ['indian', 'vegetarian', 'balanced'],
    items: [
      { name: 'Dal tadka', portion: '180g' },
      { name: 'Whole wheat chapati', portion: '2 pieces' },
      { name: 'Greek yogurt / curd', portion: '100g' },
    ],
    calories: 498,
    protein: 29.5,
    carbs: 72.7,
    fat: 9.8,
    fiber: 12.5,
    sugar: 7.4,
    sodium: 765,
    whyItFits: 'Comforting, light evening Indian combo with balanced protein and fiber.',
  },
  {
    id: 'dn-chicken-soup-salad',
    title: 'Grilled chicken, veg soup & greens',
    category: 'Dinner',
    tags: ['high-protein', 'low-carb', 'weight-loss'],
    items: [
      { name: 'Grilled chicken breast', portion: '140g' },
      { name: 'Vegetable soup', portion: '250g' },
      { name: 'Fresh garden salad', portion: '120g' },
    ],
    calories: 417,
    protein: 50.9,
    carbs: 26.4,
    fat: 10.7,
    fiber: 7.1,
    sugar: 10.6,
    sodium: 1042,
    whyItFits: 'High-volume, low-calorie dinner built for fat loss while protecting muscle mass.',
  },
  // Snacks
  {
    id: 'sn-yogurt-banana-almonds',
    title: 'Greek yogurt, banana & almonds',
    category: 'Snack',
    tags: ['vegetarian', 'high-protein', 'balanced'],
    items: [
      { name: 'Greek yogurt', portion: '150g' },
      { name: 'Banana', portion: '1 small (90g)' },
      { name: 'Almonds', portion: '15g' },
    ],
    calories: 276,
    protein: 19.0,
    carbs: 29.6,
    fat: 10.6,
    fiber: 4.2,
    sugar: 17.0,
    sodium: 55,
    whyItFits: 'Quick pre- or post-workout combo pairing fast fruit energy with protein.',
  },
  {
    id: 'sn-eggs-apple',
    title: '2 boiled eggs & crisp apple',
    category: 'Snack',
    tags: ['high-protein', 'low-carb', 'weight-loss'],
    items: [
      { name: 'Boiled eggs', portion: '2 large (100g)' },
      { name: 'Apple', portion: '1 medium' },
    ],
    calories: 250,
    protein: 13.1,
    carbs: 26.2,
    fat: 11.0,
    fiber: 4.4,
    sugar: 20.0,
    sodium: 126,
    whyItFits: 'Portable, calorie-controlled snack to bridge the gap until dinner.',
  },
  {
    id: 'sn-pb-toast-shake',
    title: 'Protein shake & peanut butter toast',
    category: 'Snack',
    tags: ['vegetarian', 'high-protein', 'gain-weight'],
    items: [
      { name: 'Whey protein shake', portion: '300ml' },
      { name: 'Whole wheat toast', portion: '1 slice' },
      { name: 'Peanut butter', portion: '1 tbsp (16g)' },
    ],
    calories: 338,
    protein: 33.9,
    carbs: 25.8,
    fat: 11.7,
    fiber: 3.3,
    sugar: 7.5,
    sodium: 426,
    whyItFits: 'High-protein snack tailored for lean muscle gain or filling a large protein gap.',
  },
];

const getProteinFactorForGoal = (weightGoal = 'Maintain weight') => {
  if (weightGoal === 'Lose weight') return { min: 1.6, max: 2.0, target: 1.8, kcalPerKg: 26 };
  if (weightGoal === 'Gain weight') return { min: 1.6, max: 2.2, target: 1.9, kcalPerKg: 35 };
  return { min: 1.2, max: 1.6, target: 1.4, kcalPerKg: 30 };
};

const computeBodyMetrics = (goals = {}, todayTotals = {}) => {
  const parsedWeight = Number(goals.weight);
  const weightKg = Number.isFinite(parsedWeight) && parsedWeight >= 25 && parsedWeight <= 300 ? parsedWeight : 65;
  const weightGoal = goals.weightGoal || 'Maintain weight';
  const ratios = getProteinFactorForGoal(weightGoal);

  const recommendedProtein = Math.round(weightKg * ratios.target);
  const recommendedCalories = Math.round(weightKg * ratios.kcalPerKg);
  const calorieGoal = Number(goals.calories) || recommendedCalories;
  const proteinGoal = Number(goals.protein) || recommendedProtein;

  const consumedCalories = Math.round(Number(todayTotals.calories) || 0);
  const consumedProtein = round1(Number(todayTotals.protein) || 0);
  const consumedCarbs = round1(Number(todayTotals.carbs) || 0);
  const consumedFat = round1(Number(todayTotals.fat) || 0);

  return {
    weightKg,
    weightGoal,
    calorieGoal,
    proteinGoal,
    recommendedCalories,
    recommendedProtein,
    proteinPerKgRange: `${ratios.min}–${ratios.max} g/kg`,
    recommendedProteinPerKg: ratios.target,
    currentProteinPerKg: round1(consumedProtein / Math.max(weightKg, 1)),
    caloriesPerKgGoal: round1(calorieGoal / Math.max(weightKg, 1)),
    consumed: {
      calories: consumedCalories,
      protein: consumedProtein,
      carbs: consumedCarbs,
      fat: consumedFat,
    },
    remaining: {
      calories: Math.max(0, calorieGoal - consumedCalories),
      protein: Math.max(0, round1(proteinGoal - consumedProtein)),
      carbs: Math.max(0, round1((Number(goals.carbs) || 250) - consumedCarbs)),
      fat: Math.max(0, round1((Number(goals.fat) || 70) - consumedFat)),
    },
  };
};

const extractWeightFromMessage = (message = '') => {
  const match = message.match(/(\d{2,3}(?:\.\d+)?)\s*(kg|kgs|kilograms?|lb|lbs|pounds?)\b/i);
  if (!match) return null;
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const kg = unit.startsWith('lb') || unit.startsWith('pound') ? Math.round(value * 0.453592 * 10) / 10 : value;
  return kg >= 25 && kg <= 300 ? kg : null;
};

const pickCombos = ({ message = '', dietPreference = 'Any', metrics }) => {
  const lower = `${message} ${dietPreference}`.toLowerCase();
  let preferredCategory = null;
  if (/breakfast|morning|idli|dosa|oats/.test(lower)) preferredCategory = 'Breakfast';
  else if (/lunch|midday|afternoon|rice|biryani/.test(lower)) preferredCategory = 'Lunch';
  else if (/dinner|night|evening|supper/.test(lower)) preferredCategory = 'Dinner';
  else if (/snack|pre.?workout|post.?workout|evening snack/.test(lower)) preferredCategory = 'Snack';

  const wantsFullDay = /full.?day|whole day|meal plan|all meals|day plan/.test(lower);
  const wantsVeg = /\bveg\b|vegetarian|no meat|paneer|dal/.test(lower);
  const wantsVegan = /vegan|plant.?based/.test(lower);
  const wantsIndian = /indian|south indian|north indian|idli|dosa|chapati|roti|dal|biryani|rajma|chana/.test(lower);
  const wantsHighProtein = /high.?protein|muscle|protein|gym|workout|bulk|gain/.test(lower);
  const wantsLowCarb = /low.?carb|keto|cut|fat loss|lose weight|lean/.test(lower);

  if (wantsFullDay) {
    const score = (c) => {
      let s = 0;
      if (wantsVegan && c.tags.includes('vegan')) s += 8;
      else if (wantsVeg && c.tags.includes('vegetarian')) s += 6;
      if (wantsIndian && c.tags.includes('indian')) s += 5;
      if (wantsHighProtein && c.tags.includes('high-protein')) s += 4;
      if (wantsLowCarb && c.tags.includes('low-carb')) s += 4;
      return s;
    };
    return ['Breakfast', 'Lunch', 'Snack', 'Dinner']
      .map((cat) =>
        COMBO_LIBRARY.filter((c) => c.category === cat)
          .sort((a, b) => score(b) - score(a))[0]
      )
      .filter(Boolean);
  }

  const targetCal =
    metrics.remaining.calories > 150
      ? Math.min(metrics.remaining.calories, preferredCategory === 'Snack' ? 350 : 650)
      : preferredCategory === 'Snack'
      ? 260
      : 500;

  const scored = COMBO_LIBRARY.map((combo) => {
    let score = 0;
    if (preferredCategory && combo.category === preferredCategory) score += 12;
    if (wantsVegan) score += combo.tags.includes('vegan') ? 10 : -8;
    else if (wantsVeg) score += combo.tags.includes('vegetarian') ? 8 : -8;
    if (wantsIndian && combo.tags.includes('indian')) score += 6;
    if (wantsHighProtein && combo.tags.includes('high-protein')) score += 6;
    if (wantsLowCarb && combo.tags.includes('low-carb')) score += 6;

    // Fit closely to remaining calories without overshooting wildly
    const diff = Math.abs(combo.calories - targetCal);
    score += Math.max(0, 8 - diff / 80);
    if (metrics.remaining.calories > 0 && combo.calories <= metrics.remaining.calories + 60) {
      score += 4;
    }
    // Bonus when protein gap is large
    if (metrics.remaining.protein >= 30 && combo.protein >= 25) {
      score += 5;
    }
    return { combo, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.combo);
};

const buildLocalCoachReply = ({ message, dietPreference, metrics }) => {
  const lower = message.toLowerCase();
  const isWeightQuestion = /weight|protein per kg|ratio|g\/kg|how much protein|how many calories|bmr|target/.test(lower);
  const isRemainingQuestion = /left|remaining|today|status|summary|progress|balance/.test(lower);
  const isFullDay = /full.?day|whole day|meal plan|all meals|day plan/.test(lower);

  const combos = pickCombos({ message, dietPreference, metrics });
  const comboTotal = combos.reduce(
    (acc, c) => ({
      calories: acc.calories + c.calories,
      protein: round1(acc.protein + c.protein),
    }),
    { calories: 0, protein: 0 }
  );

  let reply = '';
  if (isFullDay) {
    reply =
      `Here is a full-day food combination plan tailored to **${metrics.weightKg} kg** (${metrics.weightGoal}) targeting **${metrics.calorieGoal.toLocaleString()} kcal** and **${metrics.proteinGoal} g protein** (${metrics.recommendedProteinPerKg} g/kg).\n\n` +
      `Combined plan total: **${comboTotal.calories.toLocaleString()} kcal** and **${comboTotal.protein} g protein** (${round1(comboTotal.protein / metrics.weightKg)} g/kg). You can log any combo directly into today's journal with one click!`;
  } else if (isWeightQuestion) {
    reply =
      `At **${metrics.weightKg} kg** with the goal **"${metrics.weightGoal}"**, a practical daily guideline is:\n` +
      `• **Calories:** ~${metrics.recommendedCalories.toLocaleString()} kcal/day (your goal: **${metrics.calorieGoal.toLocaleString()} kcal**, ~${metrics.caloriesPerKgGoal} kcal/kg)\n` +
      `• **Protein:** **${metrics.proteinPerKgRange}** (~${metrics.recommendedProtein} g/day at ${metrics.recommendedProteinPerKg} g/kg)\n` +
      `• **Today so far:** ${metrics.consumed.calories.toLocaleString()} kcal eaten, **${metrics.consumed.protein} g protein** (${metrics.currentProteinPerKg} g/kg logged).\n\n` +
      `You have **${metrics.remaining.calories.toLocaleString()} kcal** and **${metrics.remaining.protein} g protein** remaining today. Here are food combinations matched to your ratio:`;
  } else if (isRemainingQuestion) {
    reply =
      `Today you've logged **${metrics.consumed.calories.toLocaleString()} / ${metrics.calorieGoal.toLocaleString()} kcal** and **${metrics.consumed.protein} / ${metrics.proteinGoal} g protein** (${metrics.currentProteinPerKg} g/kg of your ${metrics.weightKg} kg body weight).\n\n` +
      `Remaining targets: **${metrics.remaining.calories.toLocaleString()} kcal**, **${metrics.remaining.protein} g protein**, **${metrics.remaining.carbs} g carbs**, and **${metrics.remaining.fat} g fat**. Here are smart combinations that fit comfortably:`;
  } else {
    reply =
      `Based on your **${metrics.weightKg} kg** body weight (**${metrics.weightGoal}**) and **${metrics.remaining.calories.toLocaleString()} kcal / ${metrics.remaining.protein} g protein** left today (${metrics.currentProteinPerKg} g/kg logged so far), here are the best food combinations for you${dietPreference && dietPreference !== 'Any' ? ` (${dietPreference})` : ''}:`;
  }

  const followUpPrompts = [
    'Make it vegetarian and high protein',
    'Suggest a light Indian dinner combo',
    'Build a full-day meal plan for my weight',
    'How much protein per kg do I need?',
  ];

  return {
    reply,
    suggestedCombos: combos,
    followUpPrompts,
    provider: 'local-nutrition-coach',
    model: 'snapit-ratio-engine-v1',
  };
};

const extractJson = (rawText) => {
  const cleaned = String(rawText || '').trim();
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : cleaned;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1) throw new Error('Coach JSON missing.');
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
};

const normalizeCombos = (list) =>
  (Array.isArray(list) ? list : []).slice(0, 4).map((c) => ({
    id: String(c.id || crypto.randomBytes(6).toString('hex')),
    title: String(c.title || 'Balanced meal combo').trim(),
    category: ['Breakfast', 'Lunch', 'Dinner', 'Snack'].includes(c.category) ? c.category : 'Lunch',
    tags: Array.isArray(c.tags) ? c.tags.slice(0, 4).map(String) : ['balanced'],
    items: (Array.isArray(c.items) ? c.items : []).map((it) => ({
      name: String(it.name || it).trim(),
      portion: String(it.portion || '1 serving').trim(),
    })),
    calories: Math.max(0, Math.round(Number(c.calories) || 0)),
    protein: Math.max(0, round1(c.protein)),
    carbs: Math.max(0, round1(c.carbs)),
    fat: Math.max(0, round1(c.fat)),
    fiber: Math.max(0, round1(c.fiber)),
    sugar: Math.max(0, round1(c.sugar)),
    sodium: Math.max(0, Math.round(Number(c.sodium) || 0)),
    whyItFits: String(c.whyItFits || '').trim(),
  }));

const buildCoachSystemPrompt = (metrics, dietPreference, userName) => `You are SNAPIT's friendly, practical AI Nutrition Coach.
You reply to ${userName || 'the user'} with personalized food combination recommendations strictly grounded in their body weight ratio and daily calories:
- Body weight: ${metrics.weightKg} kg
- Goal: ${metrics.weightGoal}
- Daily calorie goal: ${metrics.calorieGoal} kcal (${metrics.caloriesPerKgGoal} kcal/kg)
- Daily protein goal: ${metrics.proteinGoal} g (recommended ${metrics.proteinPerKgRange})
- Consumed today: ${metrics.consumed.calories} kcal, ${metrics.consumed.protein} g protein (${metrics.currentProteinPerKg} g/kg), ${metrics.consumed.carbs} g carbs, ${metrics.consumed.fat} g fat
- Remaining today: ${metrics.remaining.calories} kcal, ${metrics.remaining.protein} g protein, ${metrics.remaining.carbs} g carbs, ${metrics.remaining.fat} g fat
- Dietary preference filter: ${dietPreference || 'Any'}

Return ONLY valid JSON matching this schema:
{
  "reply": "Clear, concise, friendly response directly answering the user's question and referencing their weight/calorie ratio when helpful. Max 160 words.",
  "suggestedCombos": [
    {
      "title": "Concise meal combo name",
      "category": "Breakfast | Lunch | Dinner | Snack",
      "tags": ["indian", "high-protein", "vegetarian"],
      "items": [{"name": "Food item", "portion": "e.g. 150g or 2 pieces"}],
      "calories": number,
      "protein": number,
      "carbs": number,
      "fat": number,
      "fiber": number,
      "sugar": number,
      "sodium": number,
      "whyItFits": "1 short sentence explaining why this combo fits their remaining calories & body weight ratio."
    }
  ],
  "followUpPrompts": ["2 to 4 short clickable follow-up questions"]
}`;

const chatWithNutritionCoach = async ({
  message,
  dietPreference = 'Any',
  goals = {},
  todayTotals = {},
  history = [],
  userName = '',
}) => {
  const cleanMessage = String(message || '').trim();
  const overrideWeight = extractWeightFromMessage(cleanMessage);
  const effectiveGoals = overrideWeight ? { ...goals, weight: String(overrideWeight) } : goals;
  const metrics = computeBodyMetrics(effectiveGoals, todayTotals);

  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  const openAiKey = (process.env.OPENAI_API_KEY || '').trim();
  const systemPrompt = buildCoachSystemPrompt(metrics, dietPreference, userName);
  const recentHistory = history
    .slice(-6)
    .map((h) => `${h.role === 'user' ? 'User' : 'Coach'}: ${h.content}`)
    .join('\n');

  const promptText = `${systemPrompt}\n\nRecent conversation:\n${recentHistory || '(new conversation)'}\n\nUser query: ${cleanMessage}`;

  if (geminiKey) {
    try {
      const model = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }],
          generationConfig: { temperature: 0.4, responseMimeType: 'application/json' },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const parsed = extractJson(data?.candidates?.[0]?.content?.parts?.[0]?.text || '');
        return {
          reply: String(parsed.reply || 'Here are my suggested food combinations for your goals:'),
          suggestedCombos: normalizeCombos(parsed.suggestedCombos),
          followUpPrompts: Array.isArray(parsed.followUpPrompts) ? parsed.followUpPrompts.slice(0, 4).map(String) : [],
          provider: 'gemini',
          model,
          metrics,
        };
      }
      console.warn('[COACH] Gemini error status:', res.status);
    } catch (err) {
      console.warn('[COACH] Gemini call failed, using local coach engine:', err.message);
    }
  } else if (openAiKey) {
    try {
      const model = (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.4,
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: promptText }],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const parsed = extractJson(data?.choices?.[0]?.message?.content || '');
        return {
          reply: String(parsed.reply || 'Here are my suggested food combinations for your goals:'),
          suggestedCombos: normalizeCombos(parsed.suggestedCombos),
          followUpPrompts: Array.isArray(parsed.followUpPrompts) ? parsed.followUpPrompts.slice(0, 4).map(String) : [],
          provider: 'openai',
          model,
          metrics,
        };
      }
      console.warn('[COACH] OpenAI error status:', res.status);
    } catch (err) {
      console.warn('[COACH] OpenAI call failed, using local coach engine:', err.message);
    }
  }

  const local = buildLocalCoachReply({ message: cleanMessage, dietPreference, metrics });
  return { ...local, metrics };
};

module.exports = {
  computeBodyMetrics,
  chatWithNutritionCoach,
};
