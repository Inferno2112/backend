const { getRecommendationsBySymptom } = require("../utils/recommendationEngine");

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

module.exports = { getRecommendationBySymptom };
