const path = require("path");
const ayurvedaData = require(path.join(__dirname, "..", "data", "ayurvedaData.json"));

const normalizeSymptom = (symptom) => symptom.trim().toLowerCase();
const VALID_AGE_GROUPS = ["young", "adult", "elderly"];
const VALID_LIFESTYLES = ["student", "working", "other"];
const VALID_ACTIVITY_LEVELS = ["low", "medium", "high"];

const toStructuredDiet = (diet) => {
  if (diet && Array.isArray(diet.eat) && Array.isArray(diet.avoid)) {
    return diet;
  }

  if (Array.isArray(diet)) {
    return {
      eat: diet.slice(0, Math.max(1, Math.ceil(diet.length / 2))),
      avoid: diet.slice(Math.max(1, Math.ceil(diet.length / 2)))
    };
  }

  return { eat: [], avoid: [] };
};

const toStructuredRemedies = (entry) => {
  if (Array.isArray(entry.remedies)) {
    return entry.remedies.map((item) => {
      if (typeof item === "string") {
        return { title: item, howToUse: "Use as per tolerance and routine." };
      }
      return {
        title: item.title || "Ayurvedic remedy",
        howToUse: item.howToUse || "Use as per tolerance and routine.",
        ...(item.recipe ? { recipe: item.recipe } : {})
      };
    });
  }

  if (Array.isArray(entry.recommendations)) {
    return entry.recommendations.map((item) => ({
      title: item,
      howToUse: "Use as per tolerance and routine."
    }));
  }

  return [];
};

const defaultRoutineTemplate = {
  morning: [
    { time_offset: "+30m", activity: "Warm Water", details: "Drink warm water to kickstart digestion." },
    { time_offset: "+1h", activity: "Primary Remedy", details: "Use the suggested remedy once." },
    { time_offset: "+1.5h", activity: "Breathing/Yoga", details: "Do gentle breathing for 10 minutes." }
  ],
  afternoon: [{ time_offset: "13:00", activity: "Lunch", details: "Eat a warm, light lunch." }],
  evening: [{ time_offset: "+1h", activity: "Evening Support", details: "Hydrate and take light support drink." }],
  night: [{ time_offset: "-3h", activity: "Dinner", details: "Take an early, light dinner." }]
};

const findSymptomInfo = (normalized) =>
  ayurvedaData.find((entry) => {
    const primary = normalizeSymptom(entry.symptom || "");
    const aliases = Array.isArray(entry.symptoms_alias)
      ? entry.symptoms_alias.map((a) => normalizeSymptom(a))
      : [];
    return primary === normalized || aliases.includes(normalized);
  });

const normalizeProfile = (profile = {}) => {
  const ageGroup = VALID_AGE_GROUPS.includes(profile.age_group) ? profile.age_group : "adult";
  const lifestyle = VALID_LIFESTYLES.includes(profile.lifestyle) ? profile.lifestyle : "other";
  const activityLevel = VALID_ACTIVITY_LEVELS.includes(profile.activity_level)
    ? profile.activity_level
    : "medium";
  return { ageGroup, lifestyle, activityLevel };
};

const adjustYogaForProfile = (yogaList, profile) => {
  const baseYoga = Array.isArray(yogaList) && yogaList.length > 0 ? yogaList : ["Gentle breathing"];

  if (profile.ageGroup === "elderly") {
    return baseYoga.map((item) => `${item} - light mode (5-7 minutes, no strain)`);
  }

  if (profile.activityLevel === "low") {
    return baseYoga.map((item) => `${item} - beginner pace (8-10 minutes)`);
  }

  if (profile.activityLevel === "high") {
    return baseYoga.map((item) => `${item} - moderate pace (10-15 minutes)`);
  }

  return baseYoga;
};

const enrichYogaBySymptom = (normalizedSymptom, yogaList) => {
  if (normalizedSymptom === "cold") {
    return ["Anulom Vilom", "Kapalbhati (gentle)", ...yogaList];
  }
  return yogaList;
};

const adjustLifestyleGuidance = (lifestyleList, profile) => {
  const base = Array.isArray(lifestyleList) ? [...lifestyleList] : [];

  if (profile.lifestyle === "student") {
    base.push("Use flexible 20-30 minute windows around classes and study blocks.");
  }

  if (profile.lifestyle === "working") {
    base.push("Use tighter scheduling with calendar reminders and fixed meal timing.");
  }

  return base;
};

const buildPersonalizationMeta = (profile) => ({
  ageAdjusted: profile.ageGroup !== "adult",
  lifestyleAdjusted: profile.lifestyle === "student" || profile.lifestyle === "working",
  activityAdjusted: profile.activityLevel !== "medium"
});

const getRecommendationsBySymptom = (symptom, profileInput = {}) => {
  if (!symptom || typeof symptom !== "string") {
    throw new Error("Missing or invalid symptom. Provide a non-empty string.");
  }

  const profile = normalizeProfile(profileInput);
  const normalized = normalizeSymptom(symptom);
  const symptomInfo = findSymptomInfo(normalized);

  if (!symptomInfo) {
    return {
      matched: false,
      matchedSymptom: normalized,
      dosha: "general",
      remedies: [
        {
          title: "General wellness support",
          howToUse: "Hydrate with warm water, take adequate rest, and monitor symptom progression."
        }
      ],
      diet: {
        eat: ["Light, warm, freshly prepared meals"],
        avoid: ["Very cold, overly processed, or heavy late-night meals"]
      },
      lifestyle: ["Avoid overexertion and maintain hydration."],
      yoga: adjustYogaForProfile(
        enrichYogaBySymptom(normalized, ["Gentle stretching and deep breathing"]),
        profile
      ),
      routineTemplate: defaultRoutineTemplate,
      fallbackMessage:
        "Symptom not found in Ayurveda dataset. Showing safe preventive recommendations.",
      personalization: buildPersonalizationMeta(profile)
    };
  }

  return {
    matched: true,
    matchedSymptom: symptomInfo.symptom,
    dosha: symptomInfo.dosha,
    remedies: toStructuredRemedies(symptomInfo),
    diet: toStructuredDiet(symptomInfo.diet),
    lifestyle: adjustLifestyleGuidance(symptomInfo.lifestyle, profile),
    yoga: adjustYogaForProfile(enrichYogaBySymptom(normalized, symptomInfo.yoga), profile),
    routineTemplate: symptomInfo.routine_template || defaultRoutineTemplate,
    profile,
    personalization: buildPersonalizationMeta(profile)
  };
};

module.exports = { getRecommendationsBySymptom, normalizeProfile };
