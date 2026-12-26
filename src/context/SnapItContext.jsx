import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api.js';

const SnapItContext = createContext(null);
const STORAGE_KEY = 'snapit-phase2-v1';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const defaultGoals = {
  calories: 2200,
  protein: 120,
  carbs: 250,
  fat: 70,
  fiber: 30,
  weight: '65',
  weightGoal: 'Maintain weight',
};

const defaultSettings = {
  name: 'Raghul G',
  reminder: 'Off',
  units: 'Metric',
  weekStart: 'Monday',
};

const makeId = () =>
  globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const sampleMeals = () => [
  {
    id: makeId(),
    name: 'Avocado toast & eggs',
    category: 'Breakfast',
    date: today(),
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
    id: makeId(),
    name: 'Chicken grain bowl',
    category: 'Lunch',
    date: today(),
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
    id: makeId(),
    name: 'Greek yogurt & berries',
    category: 'Snack',
    date: today(),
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

const defaults = () => ({ meals: sampleMeals(), goals: defaultGoals, settings: defaultSettings });

function loadLocal() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return defaults();
    const parsed = JSON.parse(saved);
    return {
      meals: Array.isArray(parsed.meals) ? parsed.meals : sampleMeals(),
      goals: { ...defaultGoals, ...(parsed.goals || {}) },
      settings: { ...defaultSettings, ...(parsed.settings || {}) },
    };
  } catch {
    return defaults();
  }
}

// Offline client-side estimate when backend server isn't running
function buildOfflineEstimate(label) {
  const name = label?.trim() || 'Balanced meal (offline estimate)';
  const items = [
    {
      name: 'Grilled chicken breast',
      confidence: 0.75,
      portionDescription: '1 fillet (~160g)',
      estimatedGrams: 160,
      category: 'Protein',
      calories: 264,
      protein: 49.6,
      carbs: 0,
      fat: 5.8,
      fiber: 0,
      sugar: 0,
      sodium: 118,
    },
    {
      name: 'Steamed rice',
      confidence: 0.75,
      portionDescription: '1 cup (~180g)',
      estimatedGrams: 180,
      category: 'Carb',
      calories: 234,
      protein: 4.9,
      carbs: 50.8,
      fat: 0.5,
      fiber: 0.7,
      sugar: 0.2,
      sodium: 2,
    },
    {
      name: 'Fresh garden salad',
      confidence: 0.78,
      portionDescription: '1 bowl (~150g)',
      estimatedGrams: 150,
      category: 'Vegetable',
      calories: 83,
      protein: 3.2,
      carbs: 9.6,
      fat: 3.6,
      fiber: 3.3,
      sugar: 4.2,
      sodium: 173,
    },
  ];
  return {
    id: makeId(),
    type: 'image-scan',
    mealName: name,
    suggestedCategory: 'Lunch',
    provider: 'demo-classifier',
    model: 'offline-browser-fallback',
    confidence: 0.76,
    items,
    nutritionSummary: { calories: 581, protein: 57.7, carbs: 60.4, fat: 9.9, fiber: 4, sugar: 4.4, sodium: 293 },
    healthScore: 84,
    insights: [
      'Start the SNAPIT backend server (`npm --prefix backend run dev`) for full USDA/IFCT food matching or Gemini AI Vision.',
    ],
    warnings: ['Offline browser fallback active — backend API not reachable.'],
    savedMealId: null,
  };
}

export function SnapItProvider({ children }) {
  const [data, setData] = useState(loadLocal);
  const [token, setToken] = useState(getStoredToken);
  const [user, setUser] = useState(null);
  const [scans, setScans] = useState([]);
  const [backendStatus, setBackendStatus] = useState({
    reachable: false,
    dbMode: 'checking',
    message: 'Checking API...',
  });
  const [aiStatus, setAiStatus] = useState({
    mode: 'local-fallback',
    provider: 'local-nutrition-engine',
    model: '',
  });
  const [syncing, setSyncing] = useState(false);

  const isAuthenticated = Boolean(token && user);

  // Persist guest data in localStorage
  useEffect(() => {
    if (isAuthenticated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Unable to save SNAPIT data:', error);
    }
  }, [data, isAuthenticated]);

  const checkHealth = useCallback(async () => {
    try {
      const res = await api.health();
      setBackendStatus({
        reachable: true,
        dbMode: res.database?.mode || 'mongodb',
        dbConnected: Boolean(res.database?.connected),
        message: res.database?.message || 'Connected to SNAPIT API',
      });
      if (res.ai) setAiStatus(res.ai);
      return true;
    } catch {
      setBackendStatus({
        reachable: false,
        dbMode: 'browser-local',
        dbConnected: false,
        message: 'Backend API offline — using local browser storage.',
      });
      return false;
    }
  }, []);

  const syncAccountData = useCallback(async () => {
    const activeToken = getStoredToken();
    if (!activeToken) return;
    setSyncing(true);
    try {
      const [meRes, mealsRes, scansRes] = await Promise.all([
        api.getMe(),
        api.listMeals(),
        api.getScanHistory(15),
      ]);
      setUser(meRes.user);
      setData({
        meals: mealsRes.meals || [],
        goals: { ...defaultGoals, ...(meRes.user.goals || {}) },
        settings: { ...defaultSettings, ...(meRes.user.settings || {}) },
      });
      setScans(scansRes.scans || []);
    } catch (err) {
      if (err.status === 401) {
        setStoredToken('');
        setToken('');
        setUser(null);
      }
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const online = await checkHealth();
      if (online && getStoredToken()) {
        await syncAccountData();
      }
    })();
  }, [checkHealth, syncAccountData]);

  const login = useCallback(async ({ email, password }) => {
    const res = await api.login({ email, password });
    setStoredToken(res.token);
    setToken(res.token);
    setUser(res.user);
    await syncAccountData();
    return res.user;
  }, [syncAccountData]);

  const register = useCallback(async ({ name, email, password }) => {
    const res = await api.register({ name, email, password, seedSamples: true });
    setStoredToken(res.token);
    setToken(res.token);
    setUser(res.user);
    await syncAccountData();
    return res.user;
  }, [syncAccountData]);

  const logout = useCallback(() => {
    setStoredToken('');
    setToken('');
    setUser(null);
    setScans([]);
    setData(loadLocal());
  }, []);

  const addMeal = useCallback(async (meal) => {
    if (isAuthenticated) {
      const res = await api.createMeal(meal);
      setData((old) => ({ ...old, meals: [res.meal, ...old.meals] }));
      return res.meal;
    }
    const created = { ...meal, id: makeId() };
    setData((old) => ({ ...old, meals: [created, ...old.meals] }));
    return created;
  }, [isAuthenticated]);

  const updateMeal = useCallback(async (id, changes) => {
    if (isAuthenticated) {
      const res = await api.updateMeal(id, changes);
      setData((old) => ({
        ...old,
        meals: old.meals.map((m) => (m.id === id ? res.meal : m)),
      }));
      return res.meal;
    }
    setData((old) => ({
      ...old,
      meals: old.meals.map((m) => (m.id === id ? { ...m, ...changes, id } : m)),
    }));
    return { ...changes, id };
  }, [isAuthenticated]);

  const deleteMeal = useCallback(async (id) => {
    if (isAuthenticated) {
      await api.deleteMeal(id);
    }
    setData((old) => ({ ...old, meals: old.meals.filter((m) => m.id !== id) }));
  }, [isAuthenticated]);

  const updateGoals = useCallback(async (goals) => {
    if (isAuthenticated) {
      const res = await api.updateGoals(goals);
      setUser(res.user);
      setData((old) => ({ ...old, goals: { ...defaultGoals, ...res.goals } }));
      return res.goals;
    }
    setData((old) => ({ ...old, goals: { ...old.goals, ...goals } }));
    return goals;
  }, [isAuthenticated]);

  const updateSettings = useCallback(async (settings) => {
    if (isAuthenticated) {
      const res = await api.updateSettings(settings);
      setUser(res.user);
      setData((old) => ({ ...old, settings: { ...defaultSettings, ...res.settings } }));
      return res.settings;
    }
    setData((old) => ({ ...old, settings: { ...old.settings, ...settings } }));
    return settings;
  }, [isAuthenticated]);

  const resetData = useCallback(async () => {
    if (isAuthenticated) {
      const res = await api.resetData();
      setUser(res.user);
      setData({
        meals: res.meals || [],
        goals: { ...defaultGoals, ...res.goals },
        settings: { ...defaultSettings, ...res.settings },
      });
      return;
    }
    setData(defaults());
  }, [isAuthenticated]);

  const recognizeFood = useCallback(async (file, hint = '') => {
    if (isAuthenticated && backendStatus.reachable) {
      const res = await api.recognizeFood(file, hint);
      setScans((old) => [res.scan, ...old]);
      return res.scan;
    }
    // If backend is reachable but user is in guest mode, prompt sign-in only via warning or run offline fallback
    const offlineScan = buildOfflineEstimate(hint || file?.name?.replace(/\.[a-z0-9]+$/i, ''));
    if (backendStatus.reachable && !isAuthenticated) {
      offlineScan.warnings = [
        'Sign in to run the backend AI recognition pipeline and persist scan history. Showing a quick guest preview.',
      ];
    }
    return offlineScan;
  }, [isAuthenticated, backendStatus.reachable]);

  const estimateNutrition = useCallback(async (description) => {
    if (isAuthenticated && backendStatus.reachable) {
      const res = await api.estimateNutrition(description);
      setScans((old) => [res.scan, ...old]);
      return res.scan;
    }
    const offlineScan = buildOfflineEstimate(description);
    offlineScan.type = 'text-estimate';
    if (backendStatus.reachable && !isAuthenticated) {
      offlineScan.warnings = [
        'Sign in to use the full backend USDA/IFCT + AI nutrition estimator. Showing a quick guest preview.',
      ];
    }
    return offlineScan;
  }, [isAuthenticated, backendStatus.reachable]);

  const saveScanAsMeal = useCallback(async (scan, overrides) => {
    if (isAuthenticated && backendStatus.reachable && scan?.id) {
      const res = await api.saveScanAsMeal(scan.id, overrides);
      setData((old) => ({ ...old, meals: [res.meal, ...old.meals] }));
      setScans((old) => old.map((s) => (s.id === scan.id ? { ...s, savedMealId: res.meal.id } : s)));
      return res.meal;
    }
    const summary = overrides.nutritionSummary || scan.nutritionSummary || {};
    const detail = overrides.items?.map((i) => i.name).slice(0, 3).join(' · ') || 'AI estimated meal';
    return addMeal({
      name: overrides.name || scan.mealName,
      category: overrides.category || scan.suggestedCategory || 'Lunch',
      date: today(),
      time: new Date().toTimeString().slice(0, 5),
      detail,
      calories: summary.calories || 0,
      protein: summary.protein || 0,
      carbs: summary.carbs || 0,
      fat: summary.fat || 0,
      fiber: summary.fiber || 0,
      sugar: summary.sugar || 0,
      sodium: summary.sodium || 0,
      source: scan.type === 'text-estimate' ? 'ai-estimate' : 'ai-scan',
    });
  }, [isAuthenticated, backendStatus.reachable, addMeal]);

  const value = useMemo(
    () => ({
      meals: data.meals,
      goals: data.goals,
      settings: data.settings,
      scans,
      user,
      isAuthenticated,
      backendStatus,
      aiStatus,
      syncing,
      login,
      register,
      logout,
      addMeal,
      updateMeal,
      deleteMeal,
      updateGoals,
      updateSettings,
      resetData,
      recognizeFood,
      estimateNutrition,
      saveScanAsMeal,
    }),
    [
      data,
      scans,
      user,
      isAuthenticated,
      backendStatus,
      aiStatus,
      syncing,
      login,
      register,
      logout,
      addMeal,
      updateMeal,
      deleteMeal,
      updateGoals,
      updateSettings,
      resetData,
      recognizeFood,
      estimateNutrition,
      saveScanAsMeal,
    ]
  );

  return <SnapItContext.Provider value={value}>{children}</SnapItContext.Provider>;
}

export function useSnapIt() {
  const context = useContext(SnapItContext);
  if (!context) throw new Error('useSnapIt must be used inside SnapItProvider');
  return context;
}
