const {
  listMealsByUser,
  findMealById,
  createMeal,
  updateMeal,
  deleteMeal,
} = require('../services/dataStore');
const { getTodayKey } = require('../utils/token');

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const validCategories = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

const computeTotals = (meals) =>
  meals.reduce(
    (acc, m) => ({
      calories: Math.round((acc.calories + Number(m.calories || 0)) * 10) / 10,
      protein: Math.round((acc.protein + Number(m.protein || 0)) * 10) / 10,
      carbs: Math.round((acc.carbs + Number(m.carbs || 0)) * 10) / 10,
      fat: Math.round((acc.fat + Number(m.fat || 0)) * 10) / 10,
      fiber: Math.round((acc.fiber + Number(m.fiber || 0)) * 10) / 10,
      sugar: Math.round((acc.sugar + Number(m.sugar || 0)) * 10) / 10,
      sodium: Math.round((acc.sodium + Number(m.sodium || 0)) * 10) / 10,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0 }
  );

const listMeals = async (req, res, next) => {
  try {
    const { date, category, search, startDate, endDate } = req.query;
    const meals = await listMealsByUser(req.user.id, { date, category, search, startDate, endDate });
    return res.status(200).json({
      success: true,
      count: meals.length,
      totals: computeTotals(meals),
      meals,
    });
  } catch (error) {
    next(error);
  }
};

const getMeal = async (req, res, next) => {
  try {
    const meal = await findMealById(req.user.id, req.params.id);
    if (!meal) {
      return res.status(404).json({ success: false, message: 'Meal not found.' });
    }
    return res.status(200).json({ success: true, meal });
  } catch (error) {
    next(error);
  }
};

const addMeal = async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const date = req.body.date || getTodayKey();
    const calories = Number(req.body.calories);

    if (!name) {
      return res.status(400).json({ success: false, message: 'Meal name is required.' });
    }
    if (!dateRegex.test(date)) {
      return res.status(400).json({ success: false, message: 'Date must use YYYY-MM-DD format.' });
    }
    if (Number.isNaN(calories) || calories < 0 || calories > 10000) {
      return res.status(400).json({ success: false, message: 'Calories must be between 0 and 10000.' });
    }

    const meal = await createMeal(req.user.id, {
      ...req.body,
      name,
      date,
      calories,
      category: validCategories.includes(req.body.category) ? req.body.category : 'Lunch',
    });

    return res.status(201).json({
      success: true,
      message: 'Meal logged successfully.',
      meal,
    });
  } catch (error) {
    next(error);
  }
};

const editMeal = async (req, res, next) => {
  try {
    const patch = {};
    const fields = ['name', 'category', 'date', 'time', 'detail', 'calories', 'protein', 'carbs', 'fat', 'fiber', 'sugar', 'sodium'];
    for (const field of fields) {
      if (req.body[field] !== undefined) {
        if (['calories', 'protein', 'carbs', 'fat', 'fiber', 'sugar', 'sodium'].includes(field)) {
          patch[field] = Math.max(0, Number(req.body[field]) || 0);
        } else if (field === 'category') {
          if (validCategories.includes(req.body.category)) patch.category = req.body.category;
        } else if (field === 'date') {
          if (!dateRegex.test(req.body.date)) {
            return res.status(400).json({ success: false, message: 'Date must use YYYY-MM-DD format.' });
          }
          patch.date = req.body.date;
        } else {
          patch[field] = String(req.body[field]).trim();
        }
      }
    }

    const meal = await updateMeal(req.user.id, req.params.id, patch);
    if (!meal) {
      return res.status(404).json({ success: false, message: 'Meal not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Meal updated successfully.',
      meal,
    });
  } catch (error) {
    next(error);
  }
};

const removeMeal = async (req, res, next) => {
  try {
    const deleted = await deleteMeal(req.user.id, req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Meal not found.' });
    }
    return res.status(200).json({ success: true, message: 'Meal deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

const getSummary = async (req, res, next) => {
  try {
    const targetDate = dateRegex.test(req.query.date || '') ? req.query.date : getTodayKey();
    const allMeals = await listMealsByUser(req.user.id);
    const todayMeals = allMeals.filter((m) => m.date === targetDate);
    const totals = computeTotals(todayMeals);
    const goals = req.user.goals || { calories: 2200, protein: 120, carbs: 250, fat: 70, fiber: 30 };

    const week = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(`${targetDate}T12:00:00`);
      d.setDate(d.getDate() - (6 - i));
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const dayMeals = allMeals.filter((m) => m.date === key);
      return {
        date: key,
        label: d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 1),
        mealCount: dayMeals.length,
        ...computeTotals(dayMeals),
      };
    });

    return res.status(200).json({
      success: true,
      date: targetDate,
      mealCount: todayMeals.length,
      totals,
      goals,
      remaining: {
        calories: Math.max(0, Math.round(goals.calories - totals.calories)),
        protein: Math.max(0, Math.round((goals.protein - totals.protein) * 10) / 10),
        carbs: Math.max(0, Math.round((goals.carbs - totals.carbs) * 10) / 10),
        fat: Math.max(0, Math.round((goals.fat - totals.fat) * 10) / 10),
      },
      week,
      weekAverageCalories: Math.round(week.reduce((sum, d) => sum + d.calories, 0) / 7),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listMeals,
  getMeal,
  addMeal,
  editMeal,
  removeMeal,
  getSummary,
};
