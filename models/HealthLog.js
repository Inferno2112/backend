const mongoose = require("mongoose");

const healthLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    symptom: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    ageGroup: {
      type: String,
      enum: ["young", "adult", "elderly"],
      default: "adult"
    },
    lifestyle: {
      type: String,
      enum: ["student", "working", "other"],
      default: "other"
    },
    activityLevel: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium"
    },
    severityScore: {
      type: Number,
      min: 1,
      max: 5,
      default: 1
    },
    date: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: false
  }
);

module.exports = mongoose.model("HealthLog", healthLogSchema);
