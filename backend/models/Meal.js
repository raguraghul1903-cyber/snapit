const mongoose = require('mongoose');

const mealSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: {
      type: String,
      enum: ['Breakfast', 'Lunch', 'Dinner', 'Snack'],
      default: 'Lunch',
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },
    time: { type: String, default: '12:00' },
    detail: { type: String, default: '', maxlength: 240 },
    calories: { type: Number, required: true, min: 0, max: 10000 },
    protein: { type: Number, default: 0, min: 0, max: 1000 },
    carbs: { type: Number, default: 0, min: 0, max: 1000 },
    fat: { type: Number, default: 0, min: 0, max: 1000 },
    fiber: { type: Number, default: 0, min: 0, max: 500 },
    sugar: { type: Number, default: 0, min: 0, max: 500 },
    sodium: { type: Number, default: 0, min: 0, max: 20000 },
    source: {
      type: String,
      enum: ['manual', 'ai-scan', 'ai-estimate', 'seed'],
      default: 'manual',
    },
    scanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Scan', default: null },
  },
  { timestamps: true }
);

mealSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    user: this.user.toString(),
    name: this.name,
    category: this.category,
    date: this.date,
    time: this.time,
    detail: this.detail,
    calories: this.calories,
    protein: this.protein,
    carbs: this.carbs,
    fat: this.fat,
    fiber: this.fiber || 0,
    sugar: this.sugar || 0,
    sodium: this.sodium || 0,
    source: this.source,
    scanId: this.scanId ? this.scanId.toString() : null,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('Meal', mealSchema);
