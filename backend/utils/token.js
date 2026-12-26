const jwt = require('jsonwebtoken');

let warnedSecret = false;

const getJwtSecret = () => {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16) {
    return process.env.JWT_SECRET.trim();
  }
  if (!warnedSecret) {
    console.warn('[AUTH] JWT_SECRET is missing or too short. Using an ephemeral dev secret — set JWT_SECRET in backend/.env.');
    warnedSecret = true;
  }
  return 'snapit-local-dev-jwt-secret-change-in-production';
};

const generateToken = (userId) =>
  jwt.sign({ id: userId }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const verifyToken = (token) => jwt.verify(token, getJwtSecret());

const getTodayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const defaultGoals = () => ({
  calories: 2200,
  protein: 120,
  carbs: 250,
  fat: 70,
  fiber: 30,
  weight: '65',
  weightGoal: 'Maintain weight',
});

const defaultSettings = (name = 'SnapIt User') => ({
  name,
  reminder: 'Off',
  units: 'Metric',
  weekStart: 'Monday',
});

const buildSampleMeals = () => {
  const date = getTodayKey();
  return [
    {
      name: 'Avocado toast & eggs',
      category: 'Breakfast',
      date,
      time: '08:30',
      detail: '2 slices · 2 eggs',
      calories: 420,
      protein: 22,
      carbs: 36,
      fat: 21,
      fiber: 8,
      sugar: 4,
      sodium: 480,
      source: 'seed',
    },
    {
      name: 'Chicken grain bowl',
      category: 'Lunch',
      date,
      time: '12:45',
      detail: 'Chicken · rice · greens',
      calories: 610,
      protein: 42,
      carbs: 64,
      fat: 18,
      fiber: 7,
      sugar: 5,
      sodium: 620,
      source: 'seed',
    },
    {
      name: 'Greek yogurt & berries',
      category: 'Snack',
      date,
      time: '15:20',
      detail: '1 bowl · mixed berries',
      calories: 180,
      protein: 16,
      carbs: 22,
      fat: 3,
      fiber: 3,
      sugar: 12,
      sodium: 75,
      source: 'seed',
    },
  ];
};

module.exports = {
  generateToken,
  verifyToken,
  getTodayKey,
  defaultGoals,
  defaultSettings,
  buildSampleMeals,
};
