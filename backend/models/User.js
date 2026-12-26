const mongoose = require('mongoose');

const goalSchema = new mongoose.Schema(
  {
    calories: { type: Number, default: 2200, min: 500, max: 10000 },
    protein: { type: Number, default: 120, min: 0, max: 1000 },
    carbs: { type: Number, default: 250, min: 0, max: 1000 },
    fat: { type: Number, default: 70, min: 0, max: 1000 },
    fiber: { type: Number, default: 30, min: 0, max: 200 },
    weight: { type: String, default: '65' },
    weightGoal: {
      type: String,
      enum: ['Maintain weight', 'Lose weight', 'Gain weight'],
      default: 'Maintain weight',
    },
  },
  { _id: false }
);

const settingsSchema = new mongoose.Schema(
  {
    name: { type: String, default: 'SnapIt User', trim: true, maxlength: 80 },
    reminder: {
      type: String,
      enum: ['Off', 'Morning', 'Afternoon', 'Evening'],
      default: 'Off',
    },
    units: {
      type: String,
      enum: ['Metric', 'Imperial'],
      default: 'Metric',
    },
    weekStart: {
      type: String,
      enum: ['Monday', 'Sunday'],
      default: 'Monday',
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    goals: { type: goalSchema, default: () => ({}) },
    settings: { type: settingsSchema, default: () => ({}) },
  },
  { timestamps: true }
);

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    goals: this.goals,
    settings: {
      ...(this.settings?.toObject ? this.settings.toObject() : this.settings),
      name: this.settings?.name || this.name,
    },
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('User', userSchema);
