const {
  matchFoodsInText,
  suggestCategoryFromText,
  summarizeItems,
  calculateHealthScore,
  generateInsights,
  scaleFromPer100g,
} = require('./nutritionEstimator');
const { NUTRITION_DATABASE } = require('../data/nutritionDatabase');

const getGeminiKey = () => (process.env.GEMINI_API_KEY || '').trim();
const getOpenAiKey = () => (process.env.OPENAI_API_KEY || '').trim();
const getGeminiModel = () => (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
const getOpenAiModel = () => (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();

const getAiStatus = () => {
  if (getGeminiKey()) {
    return {
      configured: true,
      mode: 'live',
      provider: 'gemini',
      model: getGeminiModel(),
      capabilities: ['food-image-recognition', 'text-nutrition-estimation', 'portion-scaling', 'goal-insights'],
    };
  }
  if (getOpenAiKey()) {
    return {
      configured: true,
      mode: 'live',
      provider: 'openai',
      model: getOpenAiModel(),
      capabilities: ['food-image-recognition', 'text-nutrition-estimation', 'portion-scaling', 'goal-insights'],
    };
  }
  return {
    configured: false,
    mode: 'local-fallback',
    provider: 'local-nutrition-engine',
    model: 'usda-ifct-reference-v1',
    message: 'Set GEMINI_API_KEY (or OPENAI_API_KEY) in backend/.env to enable live AI vision recognition. Local nutrition estimation engine is active.',
    capabilities: ['heuristic-image-matching', 'text-nutrition-estimation', 'portion-scaling', 'goal-insights'],
  };
};

const extractJson = (rawText) => {
  const cleaned = String(rawText || '').trim();
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : cleaned;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error('AI response did not contain valid JSON.');
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
};

const AI_SYSTEM_PROMPT = `You are SNAPIT's expert nutritionist and computer-vision food analyzer.
Analyze the provided meal (image and/or text description) and return ONLY a strict JSON object with this exact schema:
{
  "mealName": "Concise overall meal title",
  "suggestedCategory": "Breakfast | Lunch | Dinner | Snack",
  "confidence": 0.0 to 1.0,
  "items": [
    {
      "name": "Specific food item",
      "confidence": 0.0 to 1.0,
      "portionDescription": "e.g. 1 bowl (~250g) or 2 pieces",
      "estimatedGrams": number,
      "category": "Protein | Carb | Vegetable | Fruit | Dairy | Fat | Drink | Meal",
      "calories": number,
      "protein": number,
      "carbs": number,
      "fat": number,
      "fiber": number,
      "sugar": number,
      "sodium": number
    }
  ],
  "warnings": ["Optional uncertainty notes, e.g. hidden cooking oil or dressing"]
}
Be realistic with portion sizes and calories (never return all zeros). Do not include markdown outside JSON.`;

const callGemini = async ({ promptText, imageBuffer, mimeType }) => {
  const key = getGeminiKey();
  const model = getGeminiModel();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;

  const parts = [{ text: `${AI_SYSTEM_PROMPT}\n\n${promptText}` }];
  if (imageBuffer && mimeType) {
    parts.push({
      inline_data: {
        mime_type: mimeType,
        data: imageBuffer.toString('base64'),
      },
    });
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 220)}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return { parsed: extractJson(text), provider: 'gemini', model };
};

const callOpenAi = async ({ promptText, imageBuffer, mimeType }) => {
  const key = getOpenAiKey();
  const model = getOpenAiModel();

  const content = [{ type: 'text', text: `${AI_SYSTEM_PROMPT}\n\n${promptText}` }];
  if (imageBuffer && mimeType) {
    const b64 = imageBuffer.toString('base64');
    content.push({
      type: 'image_url',
      image_url: { url: `data:${mimeType};base64,${b64}` },
    });
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content }],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenAI API error (${response.status}): ${errText.slice(0, 220)}`);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content || '';
  return { parsed: extractJson(text), provider: 'openai', model };
};

const normalizeAiOutput = (parsed, { provider, model, userGoals, todayTotals, fallbackWarnings = [] }) => {
  const validCategories = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
  const items = Array.isArray(parsed.items)
    ? parsed.items.map((item) => ({
        name: String(item.name || 'Detected food').trim(),
        confidence: Math.max(0.1, Math.min(1, Number(item.confidence ?? 0.85))),
        portionDescription: String(item.portionDescription || `${Math.round(Number(item.estimatedGrams) || 150)}g`),
        estimatedGrams: Math.max(1, Math.round(Number(item.estimatedGrams) || 150)),
        category: String(item.category || 'Meal'),
        calories: Math.max(0, Math.round(Number(item.calories) || 0)),
        protein: Math.max(0, Math.round((Number(item.protein) || 0) * 10) / 10),
        carbs: Math.max(0, Math.round((Number(item.carbs) || 0) * 10) / 10),
        fat: Math.max(0, Math.round((Number(item.fat) || 0) * 10) / 10),
        fiber: Math.max(0, Math.round((Number(item.fiber) || 0) * 10) / 10),
        sugar: Math.max(0, Math.round((Number(item.sugar) || 0) * 10) / 10),
        sodium: Math.max(0, Math.round(Number(item.sodium) || 0)),
      }))
    : [];

  const nutritionSummary = summarizeItems(items);
  const healthScore = calculateHealthScore(nutritionSummary);
  const insights = generateInsights(nutritionSummary, userGoals, todayTotals);
  const warnings = [...(Array.isArray(parsed.warnings) ? parsed.warnings : []), ...fallbackWarnings];

  return {
    mealName: String(parsed.mealName || (items[0]?.name || 'Analyzed meal')).trim(),
    suggestedCategory: validCategories.includes(parsed.suggestedCategory)
      ? parsed.suggestedCategory
      : suggestCategoryFromText(parsed.mealName || ''),
    provider,
    model,
    confidence: Math.max(0.1, Math.min(1, Number(parsed.confidence ?? 0.85))),
    items,
    nutritionSummary,
    healthScore,
    insights,
    warnings,
  };
};

const buildLocalFallbackFromContext = ({ textHint = '', fileName = '', isImage = false, userGoals, todayTotals }) => {
  const combinedText = `${textHint} ${fileName.replace(/\.[a-z0-9]+$/i, '')}`.trim();
  let items = matchFoodsInText(combinedText);
  const warnings = [];

  if (isImage) {
    warnings.push(
      'Demo classifier active: add GEMINI_API_KEY (or OPENAI_API_KEY) to backend/.env for real computer-vision food detection from pixels.'
    );
  }

  if (items.length === 0) {
    // Provide a realistic multi-item balanced plate instead of a single hardcoded line
    const fallbackEntries = ['grilled-chicken', 'steamed-rice', 'salad']
      .map((k) => NUTRITION_DATABASE.find((e) => e.key === k))
      .filter(Boolean);

    items = fallbackEntries.map((entry) => ({
      name: entry.name,
      confidence: 0.78,
      portionDescription: `${entry.servingLabel} (~${entry.defaultGrams}g)`,
      estimatedGrams: entry.defaultGrams,
      category: entry.category,
      ...scaleFromPer100g(entry.per100g, entry.defaultGrams),
    }));

    warnings.push(
      combinedText
        ? `Could not match "${combinedText}" directly in local food database. Showing an editable balanced plate estimate — adjust items or use a specific hint (e.g. "2 idli, sambar, coconut chutney").`
        : 'Add a meal hint (e.g. "chicken biryani and raita" or "2 idli with sambar") for instant accurate matching without an API key.'
    );
  }

  const mealName = textHint.trim()
    ? textHint.trim().charAt(0).toUpperCase() + textHint.trim().slice(1)
    : items.map((i) => i.name).slice(0, 2).join(' & ');

  const nutritionSummary = summarizeItems(items);
  const avgConfidence = items.reduce((s, i) => s + i.confidence, 0) / items.length;

  return {
    mealName,
    suggestedCategory: suggestCategoryFromText(`${textHint} ${mealName}`),
    provider: isImage ? 'demo-classifier' : 'local-nutrition-engine',
    model: 'usda-ifct-reference-v1',
    confidence: Math.round(avgConfidence * 100) / 100,
    items,
    nutritionSummary,
    healthScore: calculateHealthScore(nutritionSummary),
    insights: generateInsights(nutritionSummary, userGoals, todayTotals),
    warnings,
  };
};

const recognizeFoodImage = async ({ imageBuffer, mimeType, fileName = '', userHint = '', userGoals = {}, todayTotals = null }) => {
  const promptText = userHint
    ? `Identify every visible food item in this photo and estimate portion sizes & nutrition. User hint: "${userHint}".`
    : 'Identify every visible food item in this photo and estimate realistic portion sizes & nutrition.';

  if (getGeminiKey()) {
    try {
      const result = await callGemini({ promptText, imageBuffer, mimeType });
      return normalizeAiOutput(result.parsed, {
        provider: result.provider,
        model: result.model,
        userGoals,
        todayTotals,
      });
    } catch (error) {
      console.warn('[AI] Gemini vision call failed, falling back to local estimator:', error.message);
      return buildLocalFallbackFromContext({
        textHint: userHint,
        fileName,
        isImage: true,
        userGoals,
        todayTotals,
      });
    }
  }

  if (getOpenAiKey()) {
    try {
      const result = await callOpenAi({ promptText, imageBuffer, mimeType });
      return normalizeAiOutput(result.parsed, {
        provider: result.provider,
        model: result.model,
        userGoals,
        todayTotals,
      });
    } catch (error) {
      console.warn('[AI] OpenAI vision call failed, falling back to local estimator:', error.message);
      return buildLocalFallbackFromContext({
        textHint: userHint,
        fileName,
        isImage: true,
        userGoals,
        todayTotals,
      });
    }
  }

  return buildLocalFallbackFromContext({
    textHint: userHint,
    fileName,
    isImage: true,
    userGoals,
    todayTotals,
  });
};

const estimateNutritionFromText = async ({ description, userGoals = {}, todayTotals = null }) => {
  const cleanDesc = String(description || '').trim();
  const promptText = `Estimate the full nutrition breakdown for this meal description: "${cleanDesc}". Include calories, protein, carbs, fat, fiber, sugar, and sodium.`;

  if (getGeminiKey()) {
    try {
      const result = await callGemini({ promptText });
      return normalizeAiOutput(result.parsed, {
        provider: result.provider,
        model: result.model,
        userGoals,
        todayTotals,
      });
    } catch (error) {
      console.warn('[AI] Gemini text estimation failed, falling back to local estimator:', error.message);
    }
  } else if (getOpenAiKey()) {
    try {
      const result = await callOpenAi({ promptText });
      return normalizeAiOutput(result.parsed, {
        provider: result.provider,
        model: result.model,
        userGoals,
        todayTotals,
      });
    } catch (error) {
      console.warn('[AI] OpenAI text estimation failed, falling back to local estimator:', error.message);
    }
  }

  return buildLocalFallbackFromContext({
    textHint: cleanDesc,
    isImage: false,
    userGoals,
    todayTotals,
  });
};

module.exports = {
  getAiStatus,
  recognizeFoodImage,
  estimateNutritionFromText,
};
