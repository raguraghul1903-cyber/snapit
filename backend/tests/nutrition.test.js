const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  scaleFromPer100g,
  matchFoodsInText,
  calculateHealthScore,
  generateInsights,
  searchFoods,
  recalculateMealEstimate,
} = require('../services/nutritionEstimator');
const { computeBodyMetrics } = require('../services/nutritionCoach');

describe('Phase 5 — Nutrition Estimator unit tests', () => {
  it('scales per-100g macros accurately by portion weight', () => {
    const scaled = scaleFromPer100g(
      { calories: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0, sugar: 0, sodium: 74 },
      150
    );
    assert.equal(scaled.calories, 248);
    assert.equal(scaled.protein, 46.5);
    assert.equal(scaled.fat, 5.4);
    assert.equal(scaled.sodium, 111);
  });

  it('parses natural-language Indian meal descriptions with quantities', () => {
    const items = matchFoodsInText('2 idli with sambar and coconut chutney');
    assert.equal(items.length, 3);
    assert.ok(items.some((i) => i.name.toLowerCase().includes('idli') && i.estimatedGrams === 120));
    assert.ok(items.some((i) => i.name.toLowerCase().includes('sambar')));
    assert.ok(items.some((i) => i.name.toLowerCase().includes('chutney')));
  });

  it('parses biriyani with explicit chicken pieces without double-counting', () => {
    const items = matchFoodsInText('biriyani with 2 chicken pieces and raita');
    assert.equal(items.length, 3);
    assert.ok(items.some((i) => i.name.toLowerCase().includes('biriyani rice')));
    const chicken = items.find((i) => i.name.toLowerCase().includes('chicken piece'));
    assert.ok(chicken, 'expected bone-in chicken piece item');
    assert.equal(chicken.estimatedGrams, 140);
    assert.ok(!items.some((i) => i.name.toLowerCase().includes('grilled chicken breast')));
  });

  it('searches the built-in USDA/IFCT food reference database', () => {
    const results = searchFoods('biryani');
    assert.ok(results.length >= 1);
    assert.equal(results[0].key, 'chicken-biryani');
  });

  it('clamps health score between 15 and 98 and rewards protein + fiber', () => {
    const healthy = calculateHealthScore({ calories: 450, protein: 35, carbs: 45, fat: 12, fiber: 8, sugar: 4, sodium: 320 });
    const heavy = calculateHealthScore({ calories: 1200, protein: 12, carbs: 160, fat: 55, fiber: 0.5, sugar: 65, sodium: 1800 });
    assert.ok(healthy >= 85 && healthy <= 98, `Expected high score, got ${healthy}`);
    assert.ok(heavy >= 15 && heavy < healthy, `Expected low score, got ${heavy}`);
  });

  it('generates goal-aware insights comparing against remaining daily calories', () => {
    const insights = generateInsights(
      { calories: 500, protein: 38, carbs: 45, fat: 15, fiber: 7, sugar: 4, sodium: 300 },
      { calories: 2200, protein: 120 },
      { calories: 1200, protein: 60 }
    );
    assert.ok(insights.length >= 2);
    assert.ok(insights.some((line) => line.includes('1,700 / 2,200 kcal')));
  });

  it('recalculates meal totals when items are edited or removed', () => {
    const result = recalculateMealEstimate(
      [
        { name: 'Grilled chicken', estimatedGrams: 150, calories: 248, protein: 46.5, carbs: 0, fat: 5.4, fiber: 0, sugar: 0, sodium: 111 },
        { name: 'Steamed broccoli', estimatedGrams: 100, calories: 35, protein: 2.4, carbs: 7.2, fat: 0.4, fiber: 3.3, sugar: 1.4, sodium: 41 },
      ],
      { calories: 2200, protein: 120 }
    );
    assert.equal(result.nutritionSummary.calories, 283);
    assert.equal(result.nutritionSummary.protein, 48.9);
    assert.equal(result.nutritionSummary.fiber, 3.3);
  });
});

describe('AI Nutrition Coach — Body weight & ratio calculations', () => {
  it('computes higher protein g/kg ratios for weight-loss goals', () => {
    const maintain = computeBodyMetrics({ weight: '70', weightGoal: 'Maintain weight', calories: 2100 }, { calories: 500, protein: 40 });
    const lose = computeBodyMetrics({ weight: '70', weightGoal: 'Lose weight', calories: 1800 }, { calories: 500, protein: 40 });
    assert.equal(maintain.weightKg, 70);
    assert.ok(lose.recommendedProteinPerKg > maintain.recommendedProteinPerKg);
    assert.equal(maintain.remaining.calories, 1600);
    assert.equal(maintain.currentProteinPerKg, 0.6);
  });
});
