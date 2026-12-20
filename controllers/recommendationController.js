const path = require("path");
const ayurvedaData = require(path.join(__dirname, "..", "data", "ayurvedaData.json"));
const { getRecommendationsBySymptom } = require("../utils/recommendationEngine");

const getAllSymptoms = (req, res) => {
  try {
    const symptoms = ayurvedaData.map((entry) => ({
      symptom: entry.symptom,
      dosha: entry.dosha,
      aliases: Array.isArray(entry.symptoms_alias) ? entry.symptoms_alias : []
    }));
    return res.status(200).json({
      success: true,
      data: { symptoms }
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: "Failed to fetch symptoms list" });
  }
};

const getRecommendationBySymptom = (req, res) => {
  try {
    const { symptom } = req.params;
    if (!symptom) {
      return res.status(400).json({ success: false, error: "symptom parameter is required" });
    }

    const recommendations = getRecommendationsBySymptom(symptom);
    return res.status(200).json({
      success: true,
      data: { recommendations }
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: "Failed to fetch recommendations" });
  }
};

module.exports = { getAllSymptoms, getRecommendationBySymptom };
