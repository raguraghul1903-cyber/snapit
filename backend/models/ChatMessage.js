const mongoose = require('mongoose');

const comboItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    portion: { type: String, default: '1 serving' },
  },
  { _id: false }
);

const suggestedComboSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: ['Breakfast', 'Lunch', 'Dinner', 'Snack'],
      default: 'Lunch',
    },
    tags: { type: [String], default: [] },
    items: { type: [comboItemSchema], default: [] },
    calories: { type: Number, default: 0 },
    protein: { type: Number, default: 0 },
    carbs: { type: Number, default: 0 },
    fat: { type: Number, default: 0 },
    fiber: { type: Number, default: 0 },
    sugar: { type: Number, default: 0 },
    sodium: { type: Number, default: 0 },
    whyItFits: { type: String, default: '' },
  },
  { _id: false }
);

const chatMessageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, maxlength: 4000 },
    provider: { type: String, default: 'local-nutrition-coach' },
    suggestedCombos: { type: [suggestedComboSchema], default: [] },
    followUpPrompts: { type: [String], default: [] },
  },
  { timestamps: true }
);

chatMessageSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    user: this.user.toString(),
    role: this.role,
    content: this.content,
    provider: this.provider,
    suggestedCombos: this.suggestedCombos || [],
    followUpPrompts: this.followUpPrompts || [],
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('ChatMessage', chatMessageSchema);
