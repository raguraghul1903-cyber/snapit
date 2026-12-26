const mongoose = require('mongoose');

const detectedItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    confidence: { type: Number, min: 0, max: 1, default: 0.85 },
    portionDescription: { type: String, default: '1 serving' },
    estimatedGrams: { type: Number, default: 150, min: 1 },
    category: { type: String, default: 'Meal' },
    calories: { type: Number, default: 0 },
    protein: { type: Number, default: 0 },
    carbs: { type: Number, default: 0 },
    fat: { type: Number, default: 0 },
    fiber: { type: Number, default: 0 },
    sugar: { type: Number, default: 0 },
    sodium: { type: Number, default: 0 },
  },
  { _id: false }
);

const scanSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['image-scan', 'text-estimate'], default: 'image-scan' },
    imageName: { type: String, default: '' },
    imageMimeType: { type: String, default: '' },
    imageSize: { type: Number, default: 0 },
    userHint: { type: String, default: '' },
    mealName: { type: String, required: true },
    suggestedCategory: {
      type: String,
      enum: ['Breakfast', 'Lunch', 'Dinner', 'Snack'],
      default: 'Lunch',
    },
    provider: {
      type: String,
      enum: ['gemini', 'openai', 'local-nutrition-engine', 'demo-classifier'],
      default: 'local-nutrition-engine',
    },
    model: { type: String, default: '' },
    confidence: { type: Number, min: 0, max: 1, default: 0.85 },
    items: { type: [detectedItemSchema], default: [] },
    nutritionSummary: {
      calories: { type: Number, default: 0 },
      protein: { type: Number, default: 0 },
      carbs: { type: Number, default: 0 },
      fat: { type: Number, default: 0 },
      fiber: { type: Number, default: 0 },
      sugar: { type: Number, default: 0 },
      sodium: { type: Number, default: 0 },
    },
    healthScore: { type: Number, min: 0, max: 100, default: 75 },
    insights: { type: [String], default: [] },
    warnings: { type: [String], default: [] },
    savedMealId: { type: mongoose.Schema.Types.ObjectId, ref: 'Meal', default: null },
  },
  { timestamps: true }
);

scanSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    user: this.user.toString(),
    type: this.type,
    imageName: this.imageName,
    imageMimeType: this.imageMimeType,
    imageSize: this.imageSize,
    userHint: this.userHint,
    mealName: this.mealName,
    suggestedCategory: this.suggestedCategory,
    provider: this.provider,
    model: this.model,
    confidence: this.confidence,
    items: this.items,
    nutritionSummary: this.nutritionSummary,
    healthScore: this.healthScore,
    insights: this.insights,
    warnings: this.warnings,
    savedMealId: this.savedMealId ? this.savedMealId.toString() : null,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('Scan', scanSchema);
