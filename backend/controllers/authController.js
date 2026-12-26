const bcrypt = require('bcryptjs');
const {
  findUserByEmail,
  createUser,
  updateUser,
  seedMealsForUser,
} = require('../services/dataStore');
const { generateToken, defaultGoals, defaultSettings } = require('../utils/token');

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const register = async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (name.length < 2) {
      return res.status(400).json({ success: false, message: 'Name must be at least 2 characters.' });
    }
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const user = await createUser({ name, email, passwordHash });

    if (req.body.seedSamples !== false) {
      await seedMealsForUser(user.id, { replace: false });
    }

    const token = generateToken(user.id);
    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user,
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const userWithHash = await findUserByEmail(email, { includePassword: true });
    if (!userWithHash) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, userWithHash.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const { passwordHash: _omit, ...user } = userWithHash;
    const token = generateToken(user.id);
    return res.status(200).json({
      success: true,
      message: 'Signed in successfully.',
      token,
      user,
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
};

const updateGoals = async (req, res, next) => {
  try {
    const allowedWeightGoals = ['Maintain weight', 'Lose weight', 'Gain weight'];
    const current = { ...defaultGoals(), ...(req.user.goals || {}) };
    const nextGoals = {
      calories: req.body.calories !== undefined ? Math.max(500, Math.min(10000, Number(req.body.calories))) : current.calories,
      protein: req.body.protein !== undefined ? Math.max(0, Math.min(1000, Number(req.body.protein))) : current.protein,
      carbs: req.body.carbs !== undefined ? Math.max(0, Math.min(1000, Number(req.body.carbs))) : current.carbs,
      fat: req.body.fat !== undefined ? Math.max(0, Math.min(1000, Number(req.body.fat))) : current.fat,
      fiber: req.body.fiber !== undefined ? Math.max(0, Math.min(200, Number(req.body.fiber))) : current.fiber,
      weight: req.body.weight !== undefined ? String(req.body.weight) : current.weight,
      weightGoal: allowedWeightGoals.includes(req.body.weightGoal) ? req.body.weightGoal : current.weightGoal,
    };

    const user = await updateUser(req.user.id, { goals: nextGoals });
    return res.status(200).json({
      success: true,
      message: 'Goals updated successfully.',
      goals: user.goals,
      user,
    });
  } catch (error) {
    next(error);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const current = { ...defaultSettings(req.user.name), ...(req.user.settings || {}) };
    const nextName = req.body.name !== undefined ? String(req.body.name).trim() : current.name;
    const nextSettings = {
      name: nextName || req.user.name,
      reminder: ['Off', 'Morning', 'Afternoon', 'Evening'].includes(req.body.reminder) ? req.body.reminder : current.reminder,
      units: ['Metric', 'Imperial'].includes(req.body.units) ? req.body.units : current.units,
      weekStart: ['Monday', 'Sunday'].includes(req.body.weekStart) ? req.body.weekStart : current.weekStart,
    };

    const user = await updateUser(req.user.id, {
      name: nextSettings.name,
      settings: nextSettings,
    });
    return res.status(200).json({
      success: true,
      message: 'Settings updated successfully.',
      settings: user.settings,
      user,
    });
  } catch (error) {
    next(error);
  }
};

const resetDemoData = async (req, res, next) => {
  try {
    const goals = defaultGoals();
    const settings = defaultSettings(req.user.name);
    const user = await updateUser(req.user.id, { goals, settings });
    const meals = await seedMealsForUser(req.user.id, { replace: true });
    return res.status(200).json({
      success: true,
      message: 'Account data reset to sample meals and default goals.',
      user,
      meals,
      goals,
      settings,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateGoals,
  updateSettings,
  resetDemoData,
};
