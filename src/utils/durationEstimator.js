/**
 * Smart Time & Duration Estimator for "Game of Life"
 * Supports unlimited duration (including 3 to 5+ months / 90 to 150+ days or multi-year goals)
 * without any artificial upper cap.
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

export const DURATION_DAY_PRESETS = [
  { days: 14, label: '2 Minggu (14 Hari)' },
  { days: 30, label: '1 Bulan (30 Hari)' },
  { days: 60, label: '2 Bulan (60 Hari)' },
  { days: 90, label: '3 Bulan (90 Hari)' },
  { days: 120, label: '4 Bulan (120 Hari)' },
  { days: 150, label: '5 Bulan (150 Hari)' },
  { days: 180, label: '6 Bulan (180 Hari)' },
];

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
 * Formats minutes into a human-friendly Indonesian duration string.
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
 * Formats a total number of calendar days into an informative label with months/weeks equivalent.
 * @param {number} days
 * @returns {string}
 */
export function formatDurationDaysLabel(days) {
  const total = Math.max(1, Number(days) || 1);
  if (total >= 30) {
    const months = +(total / 30).toFixed(1);
    const weeks = Math.round(total / 7);
    return `${total} Hari (~${months} Bulan / ${weeks} Minggu)`;
  }
  if (total >= 7) {
    const weeks = +(total / 7).toFixed(1);
    return `${total} Hari (~${weeks} Minggu)`;
  }
  return `${total} Hari`;
}

/**
 * Locally estimates a realistic total duration (in calendar days) without any upper cap.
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
  const milestoneCount = Math.max(4, validMilestones.length || 6);

  let totalEstimatedMinutes = 0;
  let usedFallbackEstimation = false;
  let sourceExplanation = '';

  if (wordCount >= 30) {
    // Deep reading + hands-on exercises + project implementation from PDF content (no arbitrary upper cap)
    const readingAndPracticeMins = Math.round((wordCount / 120) * 45);
    const pageBonusMins = Math.max(0, Number(pdfPageCount) || 1) * 45;
    const milestoneBaseMins = milestoneCount * 240;
    totalEstimatedMinutes = Math.max(
      milestoneBaseMins,
      readingAndPracticeMins + pageBonusMins
    );
    sourceExplanation = `isi materi PDF (${wordCount} kata / ${pdfPageCount || 1} halaman)`;
  } else {
    usedFallbackEstimation = true;
    // Detect if the End Goal mentions long-term mastery or months
    const lowerGoal = (endGoalTitle || '').toLowerCase();
    const monthMatch = lowerGoal.match(/(\d+)\s*bulan/);
    if (monthMatch) {
      const targetMonths = Math.max(1, Number(monthMatch[1]));
      const activeDaysForMonths = Math.round(
        ((targetMonths * 30) * safeActiveDaysCount) / 7
      );
      totalEstimatedMinutes = activeDaysForMonths * safeDailyMinutes;
      sourceExplanation = `target ${targetMonths} bulan pada Tujuan Akhir & ${milestoneCount} fase milestone`;
    } else {
      // Comprehensive long-term mastery baseline: ~12-15 hours per milestone phase
      totalEstimatedMinutes = Math.round(milestoneCount * 720);
      sourceExplanation = `${milestoneCount} fase anak tangga (milestones) untuk penguasaan mendalam jangka panjang`;
    }
  }

  const requiredActiveDays = Math.max(
    milestoneCount,
    Math.ceil(totalEstimatedMinutes / safeDailyMinutes)
  );

  // Convert active study days to total calendar days based on activeDays per week (NO upper cap!)
  const rawCalendarDays = Math.ceil(
    (requiredActiveDays * 7) / safeActiveDaysCount
  );
  const recommendedDurationDays = Math.max(milestoneCount, rawCalendarDays);
  const estimatedRestDays = Math.max(
    0,
    recommendedDurationDays - requiredActiveDays
  );
  const totalEstimatedHours = +(totalEstimatedMinutes / 60).toFixed(1);

  const rationale = `Berdasarkan ${sourceExplanation} dengan target belajar ${safeDailyMinutes} menit/hari pada ${safeActiveDaysCount} hari aktif/minggu (~${totalEstimatedHours} jam total belajar terstruktur), disarankan durasi ${formatDurationDaysLabel(
    recommendedDurationDays
  )} (${requiredActiveDays} hari belajar aktif + ${estimatedRestDays} hari istirahat/recovery).`;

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
