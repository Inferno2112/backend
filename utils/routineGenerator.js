const parseTimeToMinutes = (timeStr) => {
  if (!timeStr || typeof timeStr !== "string" || !timeStr.includes(":")) {
    throw new Error("Invalid time format. Use HH:MM in 24-hour format.");
  }

  const [hoursRaw, minutesRaw] = timeStr.split(":");
  const hours = Number(hoursRaw);
  const minutes = Number(minutesRaw);

  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    throw new Error("Invalid time format. Use HH:MM in 24-hour format.");
  }

  return hours * 60 + minutes;
};

const formatMinutesToTime = (totalMinutes) => {
  let minutes = totalMinutes % (24 * 60);
  if (minutes < 0) {
    minutes += 24 * 60;
  }
  const hh = String(Math.floor(minutes / 60)).padStart(2, "0");
  const mm = String(minutes % 60).padStart(2, "0");
  return `${hh}:${mm}`;
};

const getIntensityConfig = (profile = {}) => {
  const isElderly = profile.ageGroup === "elderly";
  const isLowActivity = profile.activityLevel === "low";
  const isHighActivity = profile.activityLevel === "high";

  return {
    isElderly,
    isLowActivity,
    isHighActivity,
    lifestyle: profile.lifestyle || "other"
  };
};

const parseOffsetToMinutes = (offset, wakeMins, sleepMins) => {
  if (/^\d{2}:\d{2}$/.test(offset)) {
    return parseTimeToMinutes(offset);
  }

  const match = offset.match(/^([+-])(\d+(?:\.\d+)?)([mh])$/i);
  if (!match) {
    throw new Error(`Invalid time offset '${offset}' in routine_template`);
  }

  const sign = match[1];
  const value = Number(match[2]);
  const unit = match[3].toLowerCase();
  const delta = unit === "h" ? value * 60 : value;

  if (sign === "+") {
    return wakeMins + delta;
  }
  return sleepMins - delta;
};

const shouldIncludeActivity = (activityName, intensity) => {
  const lower = (activityName || "").toLowerCase();
  if (intensity.isElderly && (lower.includes("kapalbhati") || lower.includes("intense"))) {
    return false;
  }
  return true;
};

const adjustStepDetails = (step, intensity) => {
  let details = step.details || "";
  if (intensity.isElderly) {
    details = `${details} (Light intensity for elderly profile.)`;
  } else if (intensity.isLowActivity) {
    details = `${details} (Keep pace gentle due to low activity level.)`;
  } else if (intensity.isHighActivity) {
    details = `${details} (Moderate intensity allowed for active profile.)`;
  }

  if (intensity.lifestyle === "student") {
    details = `${details} Flexible timing window: +/-20 minutes.`;
  } else if (intensity.lifestyle === "working") {
    details = `${details} Keep this step on fixed schedule.`;
  }

  return details.trim();
};

const generateRoutine = (wakeUpTime, sleepTime, recommendations, profileInput = {}) => {
  if (!recommendations || typeof recommendations !== "object") {
    throw new Error("Invalid recommendations input for routine generation.");
  }

  const profile = recommendations.profile || profileInput || {};
  const intensity = getIntensityConfig(profile);
  const wakeMins = parseTimeToMinutes(wakeUpTime);
  const sleepMins = parseTimeToMinutes(sleepTime);
  const template = recommendations.routineTemplate || {};

  const periods = ["morning", "afternoon", "evening", "night"];
  const timeline = [];

  periods.forEach((period) => {
    const steps = Array.isArray(template[period]) ? template[period] : [];
    steps.forEach((step) => {
      if (!step || !step.time_offset || !shouldIncludeActivity(step.activity, intensity)) {
        return;
      }

      const minutes = parseOffsetToMinutes(step.time_offset, wakeMins, sleepMins);
      timeline.push({
        time: formatMinutesToTime(minutes),
        activity: step.activity,
        details: adjustStepDetails(step, intensity)
      });
    });
  });

  timeline.sort((a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));
  return timeline;
};

module.exports = { generateRoutine, parseTimeToMinutes };
