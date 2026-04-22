const HealthLog = require("../models/HealthLog");
const { getRecommendationsBySymptom, normalizeProfile } = require("../utils/recommendationEngine");
const { detectRepeatedPattern } = require("../utils/patternDetector");
const { generateRoutine, parseTimeToMinutes } = require("../utils/routineGenerator");

const VALID_AGE_GROUPS = ["young", "adult", "elderly"];
const VALID_LIFESTYLES = ["student", "working", "other"];
const VALID_ACTIVITY_LEVELS = ["low", "medium", "high"];

const estimateSeverityScore = (symptom, profile) => {
  const symptomRisk = /breath|chest|severe|fever/.test(symptom) ? 3 : 2;
  const ageModifier = profile.ageGroup === "elderly" ? 1 : 0;
  const activityModifier = profile.activityLevel === "low" ? 1 : 0;
  return Math.min(5, Math.max(1, symptomRisk + ageModifier + activityModifier));
};

/**
 * POST /api/health/symptom
 *
 * Example request body:
 * {
 *   "symptom": "cold",
 *   "wake_up_time": "08:00",
 *   "sleep_time": "23:00",
 *   "age_group": "young",
 *   "lifestyle": "student",
 *   "activity_level": "low"
 * }
 *
 * Example success response:
 * {
 *   "success": true,
 *   "data": {
 *     "matchedSymptom": "cold",
 *     "dosha": "Kapha",
 *     "recommendations": {
 *       "remedies": [],
 *       "diet": {},
 *       "lifestyle": [],
 *       "yoga": []
 *     },
 *     "routine": [],
 *     "patternAlert": "",
 *     "historyCount": 0,
 *     "personalization": {
 *       "ageAdjusted": false,
 *       "lifestyleAdjusted": true,
 *       "activityAdjusted": true
 *     }
 *   }
 * }
 */
const submitSymptom = async (req, res) => {
  try {
    const {
      symptom,
      wake_up_time: wakeUpTime,
      sleep_time: sleepTime,
      age_group: ageGroupRaw,
      lifestyle: lifestyleRaw,
      activity_level: activityLevelRaw
    } = req.body;

    console.log("[POST /api/health/symptom] Incoming request:", {
      userId: req.user && req.user.id,
      symptom,
      wakeUpTime,
      sleepTime,
      ageGroupRaw,
      lifestyleRaw,
      activityLevelRaw
    });

    if (!symptom || typeof symptom !== "string" || symptom.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: "Missing symptom. Please provide a valid symptom string."
      });
    }

    if (!wakeUpTime || !sleepTime) {
      return res.status(400).json({
        success: false,
        error: "wake_up_time and sleep_time are required in HH:MM format"
      });
    }

    if (ageGroupRaw && !VALID_AGE_GROUPS.includes(ageGroupRaw)) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid age_group. Use young, adult, or elderly." });
    }
    if (lifestyleRaw && !VALID_LIFESTYLES.includes(lifestyleRaw)) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid lifestyle. Use student, working, or other." });
    }
    if (activityLevelRaw && !VALID_ACTIVITY_LEVELS.includes(activityLevelRaw)) {
      return res.status(400).json({
        success: false,
        error: "Invalid activity_level. Use low, medium, or high."
      });
    }

    parseTimeToMinutes(wakeUpTime);
    parseTimeToMinutes(sleepTime);

    const normalizedSymptom = symptom.trim().toLowerCase();
    const profile = normalizeProfile({
      age_group: ageGroupRaw,
      lifestyle: lifestyleRaw,
      activity_level: activityLevelRaw
    });

    const recommendations = getRecommendationsBySymptom(normalizedSymptom, {
      age_group: profile.ageGroup,
      lifestyle: profile.lifestyle,
      activity_level: profile.activityLevel
    });
    const canonicalSymptom =
      recommendations.matched && recommendations.matchedSymptom
        ? recommendations.matchedSymptom.toLowerCase()
        : normalizedSymptom;
    console.log("[POST /api/health/symptom] Matched symptom:", canonicalSymptom);

    const patternInfo = await detectRepeatedPattern(req.user.id, canonicalSymptom);
    const routine = generateRoutine(wakeUpTime, sleepTime, recommendations, profile);
    console.log("[POST /api/health/symptom] Generated routine:", routine);

    await HealthLog.create({
      userId: req.user.id,
      symptom: canonicalSymptom,
      ageGroup: profile.ageGroup,
      lifestyle: profile.lifestyle,
      activityLevel: profile.activityLevel,
      severityScore: estimateSeverityScore(canonicalSymptom, profile),
      date: new Date()
    });

    return res.status(200).json({
      success: true,
      data: {
        matchedSymptom: recommendations.matchedSymptom || canonicalSymptom,
        dosha: recommendations.dosha,
        recommendations: {
          remedies: recommendations.remedies,
          diet: recommendations.diet,
          lifestyle: recommendations.lifestyle,
          yoga: recommendations.yoga
        },
        routine,
        patternAlert: patternInfo.patternAlert,
        historyCount: patternInfo.historyCount,
        personalization: {
          ageAdjusted: recommendations.personalization ? recommendations.personalization.ageAdjusted : false,
          lifestyleAdjusted: recommendations.personalization
            ? recommendations.personalization.lifestyleAdjusted
            : false,
          activityAdjusted: recommendations.personalization
            ? recommendations.personalization.activityAdjusted
            : false
        },
        ...(recommendations.matched
          ? {}
          : {
              fallbackMessage:
                recommendations.fallbackMessage ||
                "Symptom not found in dataset. Returning safe preventive recommendations."
            })
      }
    });
  } catch (error) {
    if (error.message.includes("Invalid time format")) {
      return res.status(400).json({ success: false, error: error.message });
    }
    if (error.message.includes("symptom")) {
      return res.status(400).json({ success: false, error: error.message });
    }
    return res.status(500).json({ success: false, error: "Failed to process symptom submission" });
  }
};

const getHealthHistory = async (req, res) => {
  try {
    const history = await HealthLog.find({ userId: req.user.id }).sort({ date: -1 }).limit(50);
    return res.status(200).json({
      success: true,
      data: { history }
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: "Failed to fetch health history" });
  }
};

module.exports = { submitSymptom, getHealthHistory };
