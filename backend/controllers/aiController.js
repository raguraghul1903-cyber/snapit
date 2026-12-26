const {
  getAiStatus,
  recognizeFoodImage,
  estimateNutritionFromText,
} = require('../services/aiService');
const {
  searchFoods,
  recalculateMealEstimate,
} = require('../services/nutritionEstimator');
const {
  listMealsByUser,
  createScan,
  listScansByUser,
  findScanById,
  markScanSaved,
  createMeal,
  listChatMessages,
  saveChatMessage,
  clearChatMessages,
} = require('../services/dataStore');
const { computeBodyMetrics, chatWithNutritionCoach } = require('../services/nutritionCoach');
const { getTodayKey } = require('../utils/token');

const getTodayTotals = async (userId) => {
  const meals = await listMealsByUser(userId, { date: getTodayKey() });
  return meals.reduce(
    (acc, m) => ({
      calories: acc.calories + Number(m.calories || 0),
      protein: acc.protein + Number(m.protein || 0),
      carbs: acc.carbs + Number(m.carbs || 0),
      fat: acc.fat + Number(m.fat || 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
};

const getStatus = (_req, res) => {
  res.status(200).json({
    success: true,
    ai: getAiStatus(),
  });
};

const recognizeFood = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a food image using the "image" field.',
      });
    }

    const userHint = String(req.body.hint || '').trim();
    const todayTotals = await getTodayTotals(req.user.id);

    const analysis = await recognizeFoodImage({
      imageBuffer: req.file.buffer,
      mimeType: req.file.mimetype,
      fileName: req.file.originalname,
      userHint,
      userGoals: req.user.goals || {},
      todayTotals,
    });

    if (analysis.needsHint) {
      return res.status(200).json({
        success: true,
        needsHint: true,
        message: 'Could not identify the food without a live AI vision key. Add a short meal hint for accurate nutrition estimates.',
        scan: {
          id: null,
          type: 'image-scan',
          imageName: req.file.originalname,
          userHint,
          ...analysis,
        },
      });
    }

    const scan = await createScan(req.user.id, {
      type: 'image-scan',
      imageName: req.file.originalname,
      imageMimeType: req.file.mimetype,
      imageSize: req.file.size,
      userHint,
      ...analysis,
    });

    return res.status(200).json({
      success: true,
      needsHint: false,
      message:
        analysis.provider === 'demo-classifier'
          ? 'Food scan analyzed using the local demo classifier and nutrition engine.'
          : `Food scan analyzed successfully by ${analysis.provider}.`,
      scan,
    });
  } catch (error) {
    next(error);
  }
};

const estimateNutrition = async (req, res, next) => {
  try {
    const description = String(req.body.description || '').trim();
    if (description.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Please describe your meal (e.g., "2 boiled eggs and 1 bowl oatmeal").',
      });
    }

    const todayTotals = await getTodayTotals(req.user.id);
    const analysis = await estimateNutritionFromText({
      description,
      userGoals: req.user.goals || {},
      todayTotals,
    });

    const scan = await createScan(req.user.id, {
      type: 'text-estimate',
      userHint: description,
      ...analysis,
    });

    return res.status(200).json({
      success: true,
      message: 'Nutrition breakdown estimated successfully.',
      scan,
    });
  } catch (error) {
    next(error);
  }
};

const recalculate = async (req, res, next) => {
  try {
    const items = Array.isArray(req.body.items) ? req.body.items : null;
    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least one food item to recalculate nutrition.',
      });
    }
    const todayTotals = await getTodayTotals(req.user.id);
    const result = recalculateMealEstimate(items, req.user.goals || {}, todayTotals);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const searchFoodDb = (req, res) => {
  const results = searchFoods(req.query.q || '');
  return res.status(200).json({
    success: true,
    count: results.length,
    foods: results,
  });
};

const getScanHistory = async (req, res, next) => {
  try {
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
    const scans = await listScansByUser(req.user.id, limit);
    return res.status(200).json({
      success: true,
      count: scans.length,
      scans,
    });
  } catch (error) {
    next(error);
  }
};

const saveScanAsMeal = async (req, res, next) => {
  try {
    const scanId = req.params.id;
    const scan = await findScanById(req.user.id, scanId);
    if (!scan) {
      return res.status(404).json({ success: false, message: 'Scan record not found.' });
    }

    const summary = req.body.nutritionSummary || scan.nutritionSummary || {};
    const mealName = String(req.body.name || scan.mealName || 'Scanned meal').trim();
    const category = req.body.category || scan.suggestedCategory || 'Lunch';
    const date = req.body.date || getTodayKey();
    const time = req.body.time || new Date().toTimeString().slice(0, 5);
    const items = Array.isArray(req.body.items) ? req.body.items : scan.items;
    const detail =
      req.body.detail ||
      (items?.length ? items.map((i) => i.name).slice(0, 3).join(' · ') : 'AI estimated meal');

    const meal = await createMeal(req.user.id, {
      name: mealName,
      category,
      date,
      time,
      detail,
      calories: summary.calories,
      protein: summary.protein,
      carbs: summary.carbs,
      fat: summary.fat,
      fiber: summary.fiber || 0,
      sugar: summary.sugar || 0,
      sodium: summary.sodium || 0,
      source: scan.type === 'text-estimate' ? 'ai-estimate' : 'ai-scan',
      scanId: scan.id,
    });

    await markScanSaved(req.user.id, scan.id, meal.id);

    return res.status(201).json({
      success: true,
      message: 'Meal saved to your journal.',
      meal,
    });
  } catch (error) {
    next(error);
  }
};

const getCoachHistory = async (req, res, next) => {
  try {
    const [messages, todayTotals] = await Promise.all([
      listChatMessages(req.user.id, 40),
      getTodayTotals(req.user.id),
    ]);
    const metrics = computeBodyMetrics(req.user.goals || {}, todayTotals);
    return res.status(200).json({
      success: true,
      metrics,
      messages,
    });
  } catch (error) {
    next(error);
  }
};

const sendCoachMessage = async (req, res, next) => {
  try {
    const message = String(req.body.message || '').trim();
    const dietPreference = String(req.body.dietPreference || 'Any').trim();
    if (message.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a message or question for your AI Nutrition Coach.',
      });
    }

    const [history, todayTotals] = await Promise.all([
      listChatMessages(req.user.id, 12),
      getTodayTotals(req.user.id),
    ]);

    const userMsg = await saveChatMessage(req.user.id, {
      role: 'user',
      content: message,
      provider: 'user',
    });

    const aiResponse = await chatWithNutritionCoach({
      message,
      dietPreference,
      goals: req.user.goals || {},
      todayTotals,
      history,
      userName: req.user.name,
    });

    const assistantMsg = await saveChatMessage(req.user.id, {
      role: 'assistant',
      content: aiResponse.reply,
      provider: aiResponse.provider,
      suggestedCombos: aiResponse.suggestedCombos,
      followUpPrompts: aiResponse.followUpPrompts,
    });

    return res.status(200).json({
      success: true,
      userMessage: userMsg,
      assistantMessage: assistantMsg,
      metrics: aiResponse.metrics,
      provider: aiResponse.provider,
    });
  } catch (error) {
    next(error);
  }
};

const clearCoachHistory = async (req, res, next) => {
  try {
    await clearChatMessages(req.user.id);
    return res.status(200).json({
      success: true,
      message: 'AI Coach conversation cleared.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStatus,
  recognizeFood,
  estimateNutrition,
  recalculate,
  searchFoodDb,
  getScanHistory,
  saveScanAsMeal,
  getCoachHistory,
  sendCoachMessage,
  clearCoachHistory,
};
