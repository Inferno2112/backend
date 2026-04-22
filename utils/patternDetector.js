const HealthLog = require("../models/HealthLog");

const average = (list) => {
  if (!list.length) return 0;
  return list.reduce((sum, item) => sum + item, 0) / list.length;
};

const detectRepeatedPattern = async (userId, symptom) => {
  if (!userId || !symptom) {
    throw new Error("userId and symptom are required for pattern detection");
  }

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const normalizedSymptom = symptom.trim().toLowerCase();
  const recentHistory = await HealthLog.find({
    userId,
    date: { $gte: thirtyDaysAgo }
  }).select("symptom severityScore date");

  const sameSymptomCount = recentHistory.reduce((acc, log) => {
    if ((log.symptom || "").toLowerCase() === normalizedSymptom) {
      return acc + 1;
    }
    return acc;
  }, 0);

  const symptomLogs = recentHistory
    .filter((log) => (log.symptom || "").toLowerCase() === normalizedSymptom)
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const fourteenDaysAgo = new Date(now);
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

  const recentWindow = symptomLogs.filter((log) => new Date(log.date) >= sevenDaysAgo);
  const previousWindow = symptomLogs.filter((log) => {
    const d = new Date(log.date);
    return d >= fourteenDaysAgo && d < sevenDaysAgo;
  });

  const recentAvgSeverity = average(recentWindow.map((log) => log.severityScore || 1));
  const previousAvgSeverity = average(previousWindow.map((log) => log.severityScore || 1));
  const severityIncreasing = recentAvgSeverity > previousAvgSeverity && recentWindow.length >= 1;
  const frequencyIncreasing = recentWindow.length > previousWindow.length && previousWindow.length >= 1;

  let patternAlert = "";
  let doctorConsultationSuggested = false;
  if (sameSymptomCount >= 3) {
    patternAlert = `Frequent ${normalizedSymptom} detected - possible low immunity. Reported ${sameSymptomCount} times in last 30 days.`;
  }

  if (sameSymptomCount >= 3 && (severityIncreasing || frequencyIncreasing)) {
    doctorConsultationSuggested = true;
    patternAlert = `${patternAlert} Severity trend appears to be increasing. Consider consulting a doctor for a clinical assessment.`;
  }

  return {
    patternAlert,
    historyCount: sameSymptomCount,
    totalRecentLogs: recentHistory.length,
    severityIncreasing,
    doctorConsultationSuggested
  };
};

module.exports = { detectRepeatedPattern };
