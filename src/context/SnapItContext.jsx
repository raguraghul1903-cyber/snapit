import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api.js';

const SnapItContext = createContext(null);
const STORAGE_KEY = 'snapit-v2-clean';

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
  name: 'Guest',
  reminder: 'Off',
  units: 'Metric',
  weekStart: 'Monday',
};

const makeId = () =>
  globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const defaults = () => ({ meals: [], goals: defaultGoals, settings: defaultSettings });

function loadLocal() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return defaults();
    const parsed = JSON.parse(saved);
    return {
      meals: Array.isArray(parsed.meals) ? parsed.meals : [],
      goals: { ...defaultGoals, ...(parsed.goals || {}) },
      settings: { ...defaultSettings, ...(parsed.settings || {}) },
    };
  } catch {
    return defaults();
  }
}

// Offline client-side estimate when backend server isn't running or user is in guest mode
function buildOfflineEstimate(label) {
  const raw = String(label || '').trim();
  const text = raw.toLowerCase();
  const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;

  let items = [];
  if (/biriyani|biryani|briyani/.test(text)) {
    const pieceMatch = text.match(/(\d+)\s*(?:chicken\s*pieces?|pieces?\s*(?:of\s*)?chicken|pcs?|drumsticks?)/);
    if (pieceMatch) {
      const pcs = Math.max(1, Number(pieceMatch[1]) || 2);
      items.push(
        { name: 'Biriyani rice (kuska)', confidence: 0.85, portionDescription: '1 plate rice (~250g)', estimatedGrams: 250, category: 'Carb', calories: 370, protein: 6.5, carbs: 56, fat: 13, fiber: 2.3, sugar: 2, sodium: 775 },
        { name: 'Biryani / curry chicken piece (bone-in)', confidence: 0.86, portionDescription: `${pcs} pieces (~${pcs * 70}g edible meat)`, estimatedGrams: pcs * 70, category: 'Protein', calories: pcs * 140, protein: round1(pcs * 16.1), carbs: round1(pcs * 2.1), fat: round1(pcs * 7.5), fiber: round1(pcs * 0.2), sugar: round1(pcs * 0.4), sodium: pcs * 182 }
      );
    } else {
      items.push({ name: 'Chicken biriyani', confidence: 0.86, portionDescription: '1 plate (incl. ~2 pieces, ~320g)', estimatedGrams: 320, category: 'Meal', calories: 560, protein: 29.4, carbs: 68.8, fat: 17.9, fiber: 3.8, sugar: 3.5, sodium: 1184 });
    }
    if (/raita|raitha/.test(text)) {
      items.push({ name: 'Cucumber / onion raita', confidence: 0.88, portionDescription: '1 small bowl (~100g)', estimatedGrams: 100, category: 'Dairy', calories: 58, protein: 3.2, carbs: 4.5, fat: 3, fiber: 0.4, sugar: 3.2, sodium: 185 });
    }
  } else if (/idli|idly/.test(text)) {
    const qty = Number((text.match(/(\d+)\s*idli/) || [])[1]) || 2;
    items.push(
      { name: 'Steamed idli', confidence: 0.88, portionDescription: `${qty} pieces (~${qty * 60}g)`, estimatedGrams: qty * 60, category: 'Carb', calories: Math.round(qty * 88), protein: round1(qty * 2.9), carbs: round1(qty * 18), fat: round1(qty * 0.4), fiber: round1(qty * 1.1), sugar: round1(qty * 0.3), sodium: qty * 138 },
      { name: 'Vegetable sambar', confidence: 0.82, portionDescription: '1 bowl (~150g)', estimatedGrams: 150, category: 'Meal', calories: 98, protein: 4.2, carbs: 15.8, fat: 2.1, fiber: 3.9, sugar: 3.2, sodium: 480 }
    );
  } else if (/dosa|dosai/.test(text)) {
    items.push(
      { name: 'Dosa', confidence: 0.85, portionDescription: '1 dosa (~120g)', estimatedGrams: 120, category: 'Carb', calories: 202, protein: 4.7, carbs: 34.8, fat: 4.4, fiber: 2.3, sugar: 1, sodium: 312 },
      { name: 'Vegetable sambar', confidence: 0.82, portionDescription: '1 bowl (~150g)', estimatedGrams: 150, category: 'Meal', calories: 98, protein: 4.2, carbs: 15.8, fat: 2.1, fiber: 3.9, sugar: 3.2, sodium: 480 }
    );
  }

  if (items.length === 0) {
    return {
      id: null,
      type: 'image-scan',
      mealName: raw || 'Food name needed',
      suggestedCategory: 'Lunch',
      provider: 'demo-classifier',
      model: 'offline-browser-fallback',
      confidence: 0,
      needsHint: true,
      items: [],
      nutritionSummary: { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0 },
      healthScore: 0,
      insights: [],
      warnings: [
        'Sign in for full backend nutrition matching, or type your dish (e.g. "biriyani with 2 chicken pieces and raita") for an instant estimate.',
      ],
      savedMealId: null,
    };
  }

  const summary = items.reduce(
    (acc, it) => ({
      calories: Math.round(acc.calories + it.calories),
      protein: round1(acc.protein + it.protein),
      carbs: round1(acc.carbs + it.carbs),
      fat: round1(acc.fat + it.fat),
      fiber: round1(acc.fiber + it.fiber),
      sugar: round1(acc.sugar + it.sugar),
      sodium: Math.round(acc.sodium + it.sodium),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0 }
  );

  return {
    id: makeId(),
    type: 'image-scan',
    mealName: raw.charAt(0).toUpperCase() + raw.slice(1),
    suggestedCategory: 'Lunch',
    provider: 'demo-classifier',
    model: 'offline-browser-fallback',
    confidence: 0.85,
    needsHint: false,
    items,
    nutritionSummary: summary,
    healthScore: 72,
    insights: [
      'Estimate based on cooked edible portions including oil/ghee. Sign in with Gemini API enabled for automatic photo-pixel scanning.',
    ],
    warnings: ['Guest mode estimate — sign in to save scan history to MongoDB Atlas.'],
    savedMealId: null,
  };
}

// Offline client-side Nutrition Coach reply when user is in guest mode or backend is offline
function buildOfflineCoachReply(message, dietPreference, goals, meals) {
  const todayStr = today();
  const todayTotals = meals
    .filter((m) => m.date === todayStr)
    .reduce((acc, m) => ({ calories: acc.calories + Number(m.calories || 0), protein: acc.protein + Number(m.protein || 0) }), { calories: 0, protein: 0 });
  const weightKg = Number(goals?.weight) >= 25 ? Number(goals.weight) : 65;
  const calGoal = Number(goals?.calories) || 2200;
  const proGoal = Number(goals?.protein) || Math.round(weightKg * 1.4);
  const remCal = Math.max(0, Math.round(calGoal - todayTotals.calories));
  const remPro = Math.max(0, Math.round((proGoal - todayTotals.protein) * 10) / 10);
  const currentRatio = Math.round((todayTotals.protein / Math.max(weightKg, 1)) * 10) / 10;
  const isVeg = /veg|vegetarian|paneer|dal/i.test(`${message} ${dietPreference}`);

  const combos = isVeg
    ? [
        {
          id: `local-${makeId()}`,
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
          whyItFits: `Solid vegetarian protein (${Math.round((27.3 / weightKg) * 100) / 100} g/kg) matched to your ${weightKg} kg target.`,
        },
        {
          id: `local-${makeId()}`,
          title: 'Greek yogurt, oats & berry bowl',
          category: 'Breakfast',
          tags: ['vegetarian', 'high-protein'],
          items: [
            { name: 'Cooked oatmeal', portion: '200g' },
            { name: 'Greek yogurt', portion: '150g' },
            { name: 'Mixed berries', portion: '80g' },
          ],
          calories: 348,
          protein: 22.5,
          carbs: 41.4,
          fat: 11.1,
          fiber: 7.1,
          sugar: 12.8,
          sodium: 155,
          whyItFits: 'Light, fiber-rich vegetarian option that keeps remaining calories flexible.',
        },
      ]
    : [
        {
          id: `local-${makeId()}`,
          title: 'Grilled chicken, brown rice & greens',
          category: 'Lunch',
          tags: ['high-protein', 'balanced'],
          items: [
            { name: 'Grilled chicken breast', portion: '160g' },
            { name: 'Cooked brown rice', portion: '150g' },
            { name: 'Fresh garden salad', portion: '150g' },
          ],
          calories: 531,
          protein: 56.8,
          carbs: 48,
          fat: 10.9,
          fiber: 5.7,
          sugar: 4.5,
          sodium: 297,
          whyItFits: `Strong lean-protein boost (+${Math.round((56.8 / weightKg) * 100) / 100} g/kg) for ${weightKg} kg body weight.`,
        },
        {
          id: `local-${makeId()}`,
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
          whyItFits: 'Balanced Indian evening meal rich in fiber and steady carbs.',
        },
      ];

  return {
    id: makeId(),
    role: 'assistant',
    content:
      `At **${weightKg} kg** (**${goals?.weightGoal || 'Maintain weight'}**), you've logged **${Math.round(todayTotals.calories).toLocaleString()} / ${calGoal.toLocaleString()} kcal** and **${currentRatio} g/kg** protein today. ` +
      `With **${remCal.toLocaleString()} kcal** and **${remPro} g protein** remaining, here are two smart food combinations *(sign in with backend running for full AI conversation memory & Gemini coaching)*:`,
    provider: 'local-nutrition-coach',
    suggestedCombos: combos,
    followUpPrompts: [
      'Make it vegetarian and high protein',
      'Suggest a light Indian dinner combo',
      'How much protein per kg do I need?',
    ],
    createdAt: new Date().toISOString(),
  };
}

export function SnapItProvider({ children }) {
  const [data, setData] = useState(loadLocal);
  const [token, setToken] = useState(getStoredToken);
  const [user, setUser] = useState(null);
  const [scans, setScans] = useState([]);
  const [coachMessages, setCoachMessages] = useState([]);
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
  const [authReady, setAuthReady] = useState(() => !getStoredToken());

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
      const [meRes, mealsRes, scansRes, coachRes] = await Promise.all([
        api.getMe(),
        api.listMeals(),
        api.getScanHistory(15),
        api.getCoachHistory().catch(() => ({ messages: [] })),
      ]);
      setUser(meRes.user);
      setData({
        meals: mealsRes.meals || [],
        goals: { ...defaultGoals, ...(meRes.user.goals || {}) },
        settings: { ...defaultSettings, ...(meRes.user.settings || {}) },
      });
      setScans(scansRes.scans || []);
      setCoachMessages(coachRes.messages || []);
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
      try {
        const online = await checkHealth();
        if (online && getStoredToken()) {
          await syncAccountData();
        }
      } finally {
        setAuthReady(true);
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
    const res = await api.register({ name, email, password, seedSamples: false });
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
    setCoachMessages([]);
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
      if (res.scan && !res.scan.needsHint && res.scan.id) {
        setScans((old) => [res.scan, ...old]);
      }
      return res.scan;
    }
    const offlineScan = buildOfflineEstimate(hint || file?.name?.replace(/\.[a-z0-9]+$/i, ''));
    if (backendStatus.reachable && !isAuthenticated && !offlineScan.needsHint) {
      offlineScan.warnings = [
        'Sign in to run the backend AI recognition pipeline and persist scan history. Showing a quick guest estimate.',
      ];
    }
    return offlineScan;
  }, [isAuthenticated, backendStatus.reachable]);

  const estimateNutrition = useCallback(async (description) => {
    if (isAuthenticated && backendStatus.reachable) {
      const res = await api.estimateNutrition(description);
      if (res.scan && !res.scan.needsHint && res.scan.id) {
        setScans((old) => [res.scan, ...old]);
      }
      return res.scan;
    }
    const offlineScan = buildOfflineEstimate(description);
    offlineScan.type = 'text-estimate';
    if (backendStatus.reachable && !isAuthenticated && !offlineScan.needsHint) {
      offlineScan.warnings = [
        'Sign in to use the full backend USDA/IFCT + AI nutrition estimator. Showing a quick guest estimate.',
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

  const sendCoachMessage = useCallback(async (message, dietPreference = 'Any') => {
    if (isAuthenticated && backendStatus.reachable) {
      const res = await api.sendCoachMessage(message, dietPreference);
      setCoachMessages((old) => [...old, res.userMessage, res.assistantMessage]);
      return res;
    }
    const userMsg = {
      id: makeId(),
      role: 'user',
      content: message,
      provider: 'user',
      suggestedCombos: [],
      followUpPrompts: [],
      createdAt: new Date().toISOString(),
    };
    const assistantMsg = buildOfflineCoachReply(message, dietPreference, data.goals, data.meals);
    setCoachMessages((old) => [...old, userMsg, assistantMsg]);
    return { userMessage: userMsg, assistantMessage: assistantMsg };
  }, [isAuthenticated, backendStatus.reachable, data.goals, data.meals]);

  const clearCoachHistory = useCallback(async () => {
    if (isAuthenticated && backendStatus.reachable) {
      await api.clearCoachHistory();
    }
    setCoachMessages([]);
  }, [isAuthenticated, backendStatus.reachable]);

  const value = useMemo(
    () => ({
      meals: data.meals,
      goals: data.goals,
      settings: data.settings,
      scans,
      coachMessages,
      user,
      isAuthenticated,
      authReady,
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
      sendCoachMessage,
      clearCoachHistory,
    }),
    [
      data,
      scans,
      coachMessages,
      user,
      isAuthenticated,
      authReady,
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
      sendCoachMessage,
      clearCoachHistory,
    ]
  );

  return <SnapItContext.Provider value={value}>{children}</SnapItContext.Provider>;
}

export function useSnapIt() {
  const context = useContext(SnapItContext);
  if (!context) throw new Error('useSnapIt must be used inside SnapItProvider');
  return context;
}
