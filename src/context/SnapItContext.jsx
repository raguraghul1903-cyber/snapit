import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const SnapItContext = createContext(null);
const STORAGE_KEY = 'snapit-phase2-v1';
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const defaultGoals = { calories: 2200, protein: 120, carbs: 250, fat: 70, weight: '65', weightGoal: 'Maintain weight' };
const defaultSettings = { name: 'Raghul G', reminder: 'Off', units: 'Metric', weekStart: 'Monday' };
const makeId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const sampleMeals = () => [
  { id: makeId(), name: 'Avocado toast & eggs', category: 'Breakfast', date: today(), time: '08:30', detail: '2 slices · 2 eggs', calories: 420, protein: 22, carbs: 36, fat: 21 },
  { id: makeId(), name: 'Chicken grain bowl', category: 'Lunch', date: today(), time: '12:45', detail: 'Chicken · rice · greens', calories: 610, protein: 42, carbs: 64, fat: 18 },
  { id: makeId(), name: 'Greek yogurt & berries', category: 'Snack', date: today(), time: '15:20', detail: '1 bowl · mixed berries', calories: 180, protein: 16, carbs: 22, fat: 3 },
];
const defaults = () => ({ meals: sampleMeals(), goals: defaultGoals, settings: defaultSettings });

function loadInitial() {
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

export function SnapItProvider({ children }) {
  const [data, setData] = useState(loadInitial);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
    catch (error) { console.error('Unable to save SNAPIT data:', error); }
  }, [data]);

  const value = useMemo(() => ({
    meals: data.meals,
    goals: data.goals,
    settings: data.settings,
    addMeal: meal => setData(old => ({ ...old, meals: [{ ...meal, id: makeId() }, ...old.meals] })),
    updateMeal: (id, changes) => setData(old => ({ ...old, meals: old.meals.map(m => m.id === id ? { ...m, ...changes, id } : m) })),
    deleteMeal: id => setData(old => ({ ...old, meals: old.meals.filter(m => m.id !== id) })),
    updateGoals: goals => setData(old => ({ ...old, goals: { ...old.goals, ...goals } })),
    updateSettings: settings => setData(old => ({ ...old, settings: { ...old.settings, ...settings } })),
    resetData: () => setData(defaults()),
  }), [data]);

  return <SnapItContext.Provider value={value}>{children}</SnapItContext.Provider>;
}

export function useSnapIt() {
  const context = useContext(SnapItContext);
  if (!context) throw new Error('useSnapIt must be used inside SnapItProvider');
  return context;
}
