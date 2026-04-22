const express = require("express");
const { submitSymptom, getHealthHistory } = require("../controllers/healthController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/symptom", authMiddleware, submitSymptom);
router.get("/history", authMiddleware, getHealthHistory);

module.exports = router;
