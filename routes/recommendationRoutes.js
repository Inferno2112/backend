const express = require("express");
const { getAllSymptoms, getRecommendationBySymptom } = require("../controllers/recommendationController");

const router = express.Router();

router.get("/", getAllSymptoms);
router.get("/:symptom", getRecommendationBySymptom);

module.exports = router;
