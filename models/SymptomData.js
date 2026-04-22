const mongoose = require("mongoose");

const symptomDataSchema = new mongoose.Schema(
  {
    symptom: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    dosha: {
      type: String,
      required: true,
      trim: true
    },
    recommendations: {
      type: [String],
      default: []
    },
    diet: {
      type: [String],
      default: []
    },
    yoga: {
      type: [String],
      default: []
    },
    lifestyle: {
      type: [String],
      default: []
    },
    routine_template: {
      type: [String],
      default: []
    }
  },
  { timestamps: false }
);

module.exports = mongoose.model("SymptomData", symptomDataSchema);
