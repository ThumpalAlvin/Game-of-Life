/**
 * Smart Time & Duration Estimator for "Game of Life"
 * Calculates realistic study duration (durationDays), active vs rest days,
 * and study hours from PDF content or manual milestones, active weekdays, and daily minutes.
 */

export const DAYS_OF_WEEK = [
  { id: 1, short: 'Sen', label: 'Senin' },
  { id: 2, short: 'Sel', label: 'Selasa' },
  { id: 3, short: 'Rab', label: 'Rabu' },
  { id: 4, short: 'Kam', label: 'Kamis' },
  { id: 5, short: 'Jum', label: 'Jumat' },
  { id: 6, short: 'Sab', label: 'Sabtu' },
  { id: 0, short: 'Min', label: 'Minggu' },
];

export const DAILY_MINUTE_PRESETS = [30, 45, 60, 90, 120];

/**
 * Returns the JS weekday integer (0 = Sunday, 1 = Monday, ..., 6 = Saturday) for a 'YYYY-MM-DD' string.
 * @param {string} dateStr YYYY-MM-DD
 * @returns {number}
 */
export function getWeekdayFromISO(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day).getDay();
}

/**
 * Returns the Indonesian day name for a 'YYYY-MM-DD' date string.
 * @param {string} dateStr YYYY-MM-DD
 * @returns {string}
 */
export function getDayNameFromISO(dateStr) {
  const dayInt = getWeekdayFromISO(dateStr);
  const found = DAYS_OF_WEEK.find((d) => d.id === dayInt);
  return found ? found.label : '';
}

/**
 * Checks if a calendar date ('YYYY-MM-DD') is selected as an active study day.
 * @param {string} dateStr YYYY-MM-DD
 * @param {number[]} activeDays Array of weekday integers (0..6)
 * @returns {boolean}
 */
export function isDateActiveStudyDay(dateStr, activeDays = [1, 2, 3, 4, 5]) {
  if (!Array.isArray(activeDays) || activeDays.length === 0) return true;
  const weekday = getWeekdayFromISO(dateStr);
  return activeDays.includes(weekday);
}

/**
 * Formats minutes into a human-friendly Indonesian duration string (e.g. "60 menit (1 jam)" or "90 menit (1.5 jam)").
 * @param {number} minutes
 * @returns {string}
 */
export function formatMinutesLabel(minutes) {
  const mins = Math.max(1, Number(minutes) || 60);
  if (mins < 60) return `${mins} menit`;
  const hours = +(mins / 60).toFixed(1);
  return `${mins} menit (${hours} jam)`;
}

/**
 * Locally estimates a realistic total duration (in calendar days) without consuming any API tokens.
 *
 * @param {{
 *   endGoalTitle?: string,
 *   pdfText?: string,
 *   pdfPageCount?: number,
 *   manualMilestones?: Array<{ title: string }>,
 *   activeDays?: number[],
 *   dailyMinutes?: number
 * }} params
 * @returns {{
 *   recommendedDurationDays: number,
 *   requiredActiveDays: number,
 *   estimatedRestDays: number,
 *   totalEstimatedMinutes: number,
 *   totalEstimatedHours: number,
 *   rationale: string,
 *   usedFallbackEstimation: boolean
 * }}
 */
export function estimateOptimalDuration({
  endGoalTitle = '',
  pdfText = '',
  pdfPageCount = 0,
  manualMilestones = [],
  activeDays = [1, 2, 3, 4, 5],
  dailyMinutes = 60,
}) {
  const safeDailyMinutes = Math.max(15, Number(dailyMinutes) || 60);
  const safeActiveDaysCount = Math.max(
    1,
    Array.isArray(activeDays) && activeDays.length > 0 ? activeDays.length : 5
  );

  const words = pdfText ? pdfText.trim().split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const validMilestones = (manualMilestones || []).filter(
    (m) => m && m.title && m.title.trim().length > 0
  );
  const milestoneCount = Math.max(3, validMilestones.length || 4);

  let totalEstimatedMinutes = 0;
  let usedFallbackEstimation = false;
  let sourceExplanation = '';

  if (wordCount >= 30) {
    // Reading + deep comprehension + practical implementation time from PDF content
    // ~150 words of technical syllabus/material typically translates to ~25 mins of study & hands-on practice
    const readingAndPracticeMins = Math.round((wordCount / 150) * 35);
    const pageBonusMins = Math.max(0, Number(pdfPageCount) || 1) * 30;
    const milestoneBaseMins = milestoneCount * 90;
    totalEstimatedMinutes = Math.max(
      milestoneBaseMins,
      readingAndPracticeMins + pageBonusMins
    );
    totalEstimatedMinutes = Math.min(totalEstimatedMinutes, 5400); // cap at 90 hours for MVP
    sourceExplanation = `isi materi PDF (${wordCount} kata / ${pdfPageCount || 1} halaman)`;
  } else {
    // Fallback estimation based on milestone count and goal complexity
    usedFallbackEstimation = true;
    const goalLengthFactor = endGoalTitle && endGoalTitle.length > 45 ? 1.15 : 1.0;
    // Each milestone typically needs ~3 active study sessions of ~60 mins (180 mins per milestone)
    totalEstimatedMinutes = Math.round(milestoneCount * 150 * goalLengthFactor);
    sourceExplanation = `${milestoneCount} anak tangga (milestones) pada mode estimasi lokal`;
  }

  // Number of active study days needed
  const requiredActiveDays = Math.max(
    milestoneCount,
    Math.ceil(totalEstimatedMinutes / safeDailyMinutes)
  );

  // Convert active study days to total calendar days based on activeDays per week
  const rawCalendarDays = Math.ceil((requiredActiveDays * 7) / safeActiveDaysCount);
  const recommendedDurationDays = Math.min(60, Math.max(milestoneCount, rawCalendarDays));
  const estimatedRestDays = Math.max(0, recommendedDurationDays - requiredActiveDays);
  const totalEstimatedHours = +(totalEstimatedMinutes / 60).toFixed(1);

  const rationale = `Berdasarkan ${sourceExplanation} dengan target belajar ${safeDailyMinutes} menit/hari pada ${safeActiveDaysCount} hari aktif/minggu (~${totalEstimatedHours} jam total belajar efektif), disarankan total durasi ${recommendedDurationDays} hari kalender (${requiredActiveDays} hari belajar aktif + ${estimatedRestDays} hari istirahat/recovery).`;

  return {
    recommendedDurationDays,
    requiredActiveDays,
    estimatedRestDays,
    totalEstimatedMinutes,
    totalEstimatedHours,
    rationale,
    usedFallbackEstimation,
  };
}
