const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const User = require('../models/User');
const Meal = require('../models/Meal');
const Scan = require('../models/Scan');
const ChatMessage = require('../models/ChatMessage');
const { getDbState } = require('../config/db');
const { defaultGoals, defaultSettings, buildSampleMeals } = require('../utils/token');

const FALLBACK_FILE = process.env.DEV_STORE_FILE
  ? path.resolve(process.env.DEV_STORE_FILE)
  : path.join(__dirname, '..', 'data', 'dev-store.json');

const useMongo = () => getDbState().mode === 'mongodb' && mongoose.connection.readyState === 1;

const ensureFallbackFile = () => {
  const dir = path.dirname(FALLBACK_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(FALLBACK_FILE)) {
    fs.writeFileSync(FALLBACK_FILE, JSON.stringify({ users: [], meals: [], scans: [], chats: [] }, null, 2));
  }
};

const readStore = () => {
  ensureFallbackFile();
  try {
    const parsed = JSON.parse(fs.readFileSync(FALLBACK_FILE, 'utf8'));
    return { users: [], meals: [], scans: [], chats: [], ...parsed };
  } catch {
    return { users: [], meals: [], scans: [], chats: [] };
  }
};

const writeStore = (store) => {
  ensureFallbackFile();
  fs.writeFileSync(FALLBACK_FILE, JSON.stringify(store, null, 2));
};

const newId = () => crypto.randomBytes(12).toString('hex');

const toPublicUser = (user) => ({
  id: user.id || user._id?.toString(),
  name: user.name,
  email: user.email,
  goals: { ...defaultGoals(), ...(user.goals || {}) },
  settings: { ...defaultSettings(user.name), ...(user.settings || {}) },
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

// ---- USERS ----
const findUserByEmail = async (email, { includePassword = false } = {}) => {
  const normalized = String(email || '').trim().toLowerCase();
  if (useMongo()) {
    const doc = await User.findOne({ email: normalized });
    if (!doc) return null;
    const obj = doc.toPublicJSON();
    return includePassword ? { ...obj, passwordHash: doc.passwordHash } : obj;
  }
  const store = readStore();
  const user = store.users.find((u) => u.email === normalized);
  if (!user) return null;
  const obj = toPublicUser(user);
  return includePassword ? { ...obj, passwordHash: user.passwordHash } : obj;
};

const findUserById = async (id) => {
  if (!id) return null;
  if (useMongo()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const doc = await User.findById(id);
    return doc ? doc.toPublicJSON() : null;
  }
  const store = readStore();
  const user = store.users.find((u) => u.id === id);
  return user ? toPublicUser(user) : null;
};

const createUser = async ({ name, email, passwordHash }) => {
  const normalized = String(email || '').trim().toLowerCase();
  const goals = defaultGoals();
  const settings = defaultSettings(name);

  if (useMongo()) {
    const doc = await User.create({ name, email: normalized, passwordHash, goals, settings });
    return doc.toPublicJSON();
  }

  const store = readStore();
  const now = new Date().toISOString();
  const user = {
    id: newId(),
    name,
    email: normalized,
    passwordHash,
    goals,
    settings,
    createdAt: now,
    updatedAt: now,
  };
  store.users.push(user);
  writeStore(store);
  return toPublicUser(user);
};

const updateUser = async (id, patch) => {
  if (useMongo()) {
    const doc = await User.findByIdAndUpdate(id, { $set: patch }, { returnDocument: 'after', runValidators: true });
    return doc ? doc.toPublicJSON() : null;
  }
  const store = readStore();
  const idx = store.users.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  const current = store.users[idx];
  const updated = {
    ...current,
    ...patch,
    goals: patch.goals ? { ...defaultGoals(), ...current.goals, ...patch.goals } : current.goals,
    settings: patch.settings ? { ...defaultSettings(current.name), ...current.settings, ...patch.settings } : current.settings,
    updatedAt: new Date().toISOString(),
  };
  store.users[idx] = updated;
  writeStore(store);
  return toPublicUser(updated);
};

// ---- MEALS ----
const listMealsByUser = async (userId, { date, category, search, startDate, endDate } = {}) => {
  if (useMongo()) {
    const filter = { user: userId };
    if (date) filter.date = date;
    else if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = startDate;
      if (endDate) filter.date.$lte = endDate;
    }
    if (category && category !== 'All') filter.category = category;
    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ name: regex }, { category: regex }, { detail: regex }];
    }
    const docs = await Meal.find(filter).sort({ date: -1, time: -1, createdAt: -1 });
    return docs.map((d) => d.toPublicJSON());
  }

  const store = readStore();
  let meals = store.meals.filter((m) => m.user === userId);
  if (date) meals = meals.filter((m) => m.date === date);
  else {
    if (startDate) meals = meals.filter((m) => m.date >= startDate);
    if (endDate) meals = meals.filter((m) => m.date <= endDate);
  }
  if (category && category !== 'All') meals = meals.filter((m) => m.category === category);
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    meals = meals.filter((m) => `${m.name} ${m.category} ${m.detail || ''}`.toLowerCase().includes(q));
  }
  return meals.sort((a, b) => {
    const da = `${a.date} ${a.time || '00:00'} ${a.createdAt || ''}`;
    const db = `${b.date} ${b.time || '00:00'} ${b.createdAt || ''}`;
    return db.localeCompare(da);
  });
};

const findMealById = async (userId, mealId) => {
  if (useMongo()) {
    if (!mongoose.Types.ObjectId.isValid(mealId)) return null;
    const doc = await Meal.findOne({ _id: mealId, user: userId });
    return doc ? doc.toPublicJSON() : null;
  }
  const store = readStore();
  return store.meals.find((m) => m.id === mealId && m.user === userId) || null;
};

const createMeal = async (userId, payload) => {
  const clean = {
    user: userId,
    name: String(payload.name || '').trim(),
    category: ['Breakfast', 'Lunch', 'Dinner', 'Snack'].includes(payload.category) ? payload.category : 'Lunch',
    date: payload.date,
    time: payload.time || '12:00',
    detail: String(payload.detail || '').trim(),
    calories: Number(payload.calories) || 0,
    protein: Number(payload.protein) || 0,
    carbs: Number(payload.carbs) || 0,
    fat: Number(payload.fat) || 0,
    fiber: Number(payload.fiber) || 0,
    sugar: Number(payload.sugar) || 0,
    sodium: Number(payload.sodium) || 0,
    source: ['manual', 'ai-scan', 'ai-estimate', 'seed'].includes(payload.source) ? payload.source : 'manual',
    scanId: payload.scanId || null,
  };

  if (useMongo()) {
    const doc = await Meal.create(clean);
    return doc.toPublicJSON();
  }

  const store = readStore();
  const now = new Date().toISOString();
  const meal = { id: newId(), ...clean, createdAt: now, updatedAt: now };
  store.meals.unshift(meal);
  writeStore(store);
  return meal;
};

const updateMeal = async (userId, mealId, patch) => {
  if (useMongo()) {
    if (!mongoose.Types.ObjectId.isValid(mealId)) return null;
    const doc = await Meal.findOneAndUpdate(
      { _id: mealId, user: userId },
      { $set: patch },
      { returnDocument: 'after', runValidators: true }
    );
    return doc ? doc.toPublicJSON() : null;
  }

  const store = readStore();
  const idx = store.meals.findIndex((m) => m.id === mealId && m.user === userId);
  if (idx === -1) return null;
  store.meals[idx] = { ...store.meals[idx], ...patch, updatedAt: new Date().toISOString() };
  writeStore(store);
  return store.meals[idx];
};

const deleteMeal = async (userId, mealId) => {
  if (useMongo()) {
    if (!mongoose.Types.ObjectId.isValid(mealId)) return false;
    const doc = await Meal.findOneAndDelete({ _id: mealId, user: userId });
    return Boolean(doc);
  }
  const store = readStore();
  const before = store.meals.length;
  store.meals = store.meals.filter((m) => !(m.id === mealId && m.user === userId));
  if (store.meals.length === before) return false;
  writeStore(store);
  return true;
};

const seedMealsForUser = async (userId, { replace = false } = {}) => {
  const samples = buildSampleMeals();
  if (useMongo()) {
    if (replace) await Meal.deleteMany({ user: userId });
    const docs = await Meal.insertMany(samples.map((s) => ({ ...s, user: userId })));
    return docs.map((d) => d.toPublicJSON());
  }
  const store = readStore();
  if (replace) store.meals = store.meals.filter((m) => m.user !== userId);
  const now = new Date().toISOString();
  const created = samples.map((s) => ({ id: newId(), user: userId, ...s, scanId: null, createdAt: now, updatedAt: now }));
  store.meals = [...created, ...store.meals];
  writeStore(store);
  return created;
};

// ---- SCANS ----
const createScan = async (userId, payload) => {
  const clean = {
    user: userId,
    type: payload.type || 'image-scan',
    imageName: payload.imageName || '',
    imageMimeType: payload.imageMimeType || '',
    imageSize: payload.imageSize || 0,
    userHint: payload.userHint || '',
    mealName: payload.mealName || 'Scanned meal',
    suggestedCategory: ['Breakfast', 'Lunch', 'Dinner', 'Snack'].includes(payload.suggestedCategory)
      ? payload.suggestedCategory
      : 'Lunch',
    provider: payload.provider || 'local-nutrition-engine',
    model: payload.model || '',
    confidence: Number(payload.confidence ?? 0.85),
    items: Array.isArray(payload.items) ? payload.items : [],
    nutritionSummary: payload.nutritionSummary || {
      calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0,
    },
    healthScore: Number(payload.healthScore ?? 75),
    insights: Array.isArray(payload.insights) ? payload.insights : [],
    warnings: Array.isArray(payload.warnings) ? payload.warnings : [],
    savedMealId: payload.savedMealId || null,
  };

  if (useMongo()) {
    const doc = await Scan.create(clean);
    return doc.toPublicJSON();
  }
  const store = readStore();
  const scan = { id: newId(), ...clean, createdAt: new Date().toISOString() };
  store.scans.unshift(scan);
  writeStore(store);
  return scan;
};

const listScansByUser = async (userId, limit = 20) => {
  if (useMongo()) {
    const docs = await Scan.find({ user: userId }).sort({ createdAt: -1 }).limit(limit);
    return docs.map((d) => d.toPublicJSON());
  }
  const store = readStore();
  return store.scans.filter((s) => s.user === userId).slice(0, limit);
};

const findScanById = async (userId, scanId) => {
  if (useMongo()) {
    if (!mongoose.Types.ObjectId.isValid(scanId)) return null;
    const doc = await Scan.findOne({ _id: scanId, user: userId });
    return doc ? doc.toPublicJSON() : null;
  }
  const store = readStore();
  return store.scans.find((s) => s.id === scanId && s.user === userId) || null;
};

const markScanSaved = async (userId, scanId, mealId) => {
  if (useMongo()) {
    if (!mongoose.Types.ObjectId.isValid(scanId)) return null;
    const doc = await Scan.findOneAndUpdate(
      { _id: scanId, user: userId },
      { $set: { savedMealId: mealId } },
      { returnDocument: 'after' }
    );
    return doc ? doc.toPublicJSON() : null;
  }
  const store = readStore();
  const idx = store.scans.findIndex((s) => s.id === scanId && s.user === userId);
  if (idx === -1) return null;
  store.scans[idx] = { ...store.scans[idx], savedMealId: mealId };
  writeStore(store);
  return store.scans[idx];
};

// ---- AI COACH CHAT ----
const listChatMessages = async (userId, limit = 40) => {
  if (useMongo()) {
    const docs = await ChatMessage.find({ user: userId }).sort({ createdAt: 1 }).limit(limit);
    return docs.map((d) => d.toPublicJSON());
  }
  const store = readStore();
  return store.chats.filter((c) => c.user === userId).slice(-limit);
};

const saveChatMessage = async (userId, payload) => {
  const clean = {
    user: userId,
    role: payload.role === 'user' ? 'user' : 'assistant',
    content: String(payload.content || '').slice(0, 4000),
    provider: payload.provider || 'local-nutrition-coach',
    suggestedCombos: Array.isArray(payload.suggestedCombos) ? payload.suggestedCombos : [],
    followUpPrompts: Array.isArray(payload.followUpPrompts) ? payload.followUpPrompts : [],
  };
  if (useMongo()) {
    const doc = await ChatMessage.create(clean);
    return doc.toPublicJSON();
  }
  const store = readStore();
  const msg = { id: newId(), ...clean, createdAt: new Date().toISOString() };
  store.chats.push(msg);
  // Keep latest 80 messages per user in local fallback
  const userMsgs = store.chats.filter((c) => c.user === userId);
  if (userMsgs.length > 80) {
    const dropIds = new Set(userMsgs.slice(0, userMsgs.length - 80).map((m) => m.id));
    store.chats = store.chats.filter((c) => !dropIds.has(c.id));
  }
  writeStore(store);
  return msg;
};

const clearChatMessages = async (userId) => {
  if (useMongo()) {
    await ChatMessage.deleteMany({ user: userId });
    return true;
  }
  const store = readStore();
  store.chats = store.chats.filter((c) => c.user !== userId);
  writeStore(store);
  return true;
};

module.exports = {
  findUserByEmail,
  findUserById,
  createUser,
  updateUser,
  listMealsByUser,
  findMealById,
  createMeal,
  updateMeal,
  deleteMeal,
  seedMealsForUser,
  createScan,
  listScansByUser,
  findScanById,
  markScanSaved,
  listChatMessages,
  saveChatMessage,
  clearChatMessages,
};
