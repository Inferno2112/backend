const express = require("express");
const { getRecommendationBySymptom } = require("../controllers/recommendationController");

const router = express.Router();

router.get("/:symptom", getRecommendationBySymptom);

module.exports = router;
