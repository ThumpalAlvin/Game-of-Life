/**
 * Smart Roadmap & Daily Schedule Generator (One-Shot API + Safe Local Fallback)
 * - Never hardcodes API keys (reads from import.meta.env.VITE_GEMINI_API_KEY or localStorage).
 * - Never calls API automatically on page load or day change (strictly 1x call when user clicks Generate).
 * - Provides a complete deterministic Local Fallback Generator when no API key is configured
 *   or when PDF text is empty/diagram-only.
 */

import { addDaysISO, formatDateISO } from './gamification';
import {
  getDayNameFromISO,
  isDateActiveStudyDay,
} from './durationEstimator';
import { extractCandidateTopics } from './pdfParser';

export const LOCAL_API_KEY_STORAGE = 'game_of_life_gemini_api_key_v1';

/**
 * Retrieves the configured API key from Vite environment variables (.env) or browser localStorage.
 * @returns {{ apiKey: string, source: 'env' | 'localStorage' | 'none' }}
 */
export function getConfiguredApiKey() {
  try {
    const envKey =
      typeof import.meta !== 'undefined' &&
      import.meta.env &&
      import.meta.env.VITE_GEMINI_API_KEY
        ? String(import.meta.env.VITE_GEMINI_API_KEY).trim()
        : '';

    if (envKey) {
      return { apiKey: envKey, source: 'env' };
    }
  } catch (e) {
    // Ignore in non-Vite environments
  }

  try {
    const storedKey = window.localStorage.getItem(LOCAL_API_KEY_STORAGE);
    if (storedKey && storedKey.trim()) {
      return { apiKey: storedKey.trim(), source: 'localStorage' };
    }
  } catch (e) {
    // Ignore storage errors
  }

  return { apiKey: '', source: 'none' };
}

/**
 * Saves or clears the user's optional API key in browser localStorage.
 * @param {string} key
 */
export function saveLocalApiKey(key) {
  try {
    const cleaned = (key || '').trim();
    if (!cleaned) {
      window.localStorage.removeItem(LOCAL_API_KEY_STORAGE);
    } else {
      window.localStorage.setItem(LOCAL_API_KEY_STORAGE, cleaned);
    }
  } catch (e) {
    console.error('Failed to save API key to localStorage:', e);
  }
}

/**
 * Returns default starter milestones based on an End Goal title and optional PDF topics.
 * @param {string} endGoalTitle
 * @param {string[]} [extractedTopics]
 * @returns {Array<{ id: string, title: string, description: string }>}
 */
export function getDefaultMilestones(endGoalTitle = '', extractedTopics = []) {
  if (Array.isArray(extractedTopics) && extractedTopics.length >= 2) {
    return extractedTopics.map((topic, idx) => ({
      id: `ms-${idx + 1}`,
      title: topic,
      description: `Tahap ${idx + 1}: Memahami konsep inti, latihan terarah, dan evaluasi untuk "${topic}".`,
    }));
  }

  const cleanGoal = (endGoalTitle || 'Tujuan Akhir Utama').trim();
  return [
    {
      id: 'ms-1',
      title: `Fondasi & Pemetaan Konsep Dasar — ${cleanGoal}`,
      description: 'Memahami konsep fundamental, menyiapkan lingkungan belajar/kerja, dan memetakan materi inti.',
    },
    {
      id: 'ms-2',
      title: 'Pendalaman Materi Inti & Latihan Terstruktur',
      description: 'Mempelajari komponen utama secara mendalam disertai latihan praktik bertahap.',
    },
    {
      id: 'ms-3',
      title: 'Implementasi Proyek / Studi Kasus Nyata',
      description: 'Menerapkan seluruh materi yang telah dipelajari ke dalam proyek nyata atau simulasi komprehensif.',
    },
    {
      id: 'ms-4',
      title: 'Evaluasi, Optimasi & Finalisasi Tujuan Akhir',
      description: 'Me-review hasil praktik, memperbaiki kelemahan, dan merampungkan target Tujuan Akhir.',
    },
  ];
}

/**
 * Distributes a list of milestones across 1..durationDays with explicit startDay and endDay ranges.
 * @param {Array<{ id?: string, title: string, description?: string }>} rawMilestones
 * @param {number} durationDays
 * @returns {Array<{ id: string, order: number, title: string, description: string, startDay: number, endDay: number }>}
 */
export function distributeMilestonesAcrossDays(rawMilestones, durationDays) {
  const safeDuration = Math.max(1, Number(durationDays) || 14);
  const validList =
    Array.isArray(rawMilestones) && rawMilestones.length > 0
      ? rawMilestones.filter((m) => m && m.title && m.title.trim())
      : getDefaultMilestones();

  const count = validList.length;
  const distributed = [];

  for (let i = 0; i < count; i++) {
    const startDay = Math.floor((i * safeDuration) / count) + 1;
    const nextStart = Math.floor(((i + 1) * safeDuration) / count) + 1;
    const endDay = Math.max(startDay, Math.min(safeDuration, nextStart - 1));

    distributed.push({
      id: validList[i].id || `ms-${i + 1}`,
      order: i + 1,
      title: validList[i].title.trim(),
      description:
        (validList[i].description || '').trim() ||
        `Fokus penyelesaian tahap ${i + 1} pada Hari ke-${startDay} s/d Hari ke-${endDay}.`,
      startDay,
      endDay: i === count - 1 ? safeDuration : endDay,
    });
  }

  return distributed;
}

/**
 * Splits dailyMinutes into 2 or 3 concrete study quest blocks with proportional XP weights.
 * @param {{
 *   dayNumber: number,
 *   milestone: { id: string, order: number, title: string },
 *   dailyMinutes: number,
 *   dayIndexInMilestone: number
 * }} params
 * @returns {Array<{
 *   id: string,
 *   title: string,
 *   estimatedMinutes: number,
 *   xp: number,
 *   category: string,
 *   completed: boolean,
 *   completedAt: null,
 *   isOptional: boolean,
 *   milestoneId: string
 * }>}
 */
function buildActiveDayQuests({
  dayNumber,
  milestone,
  dailyMinutes,
  dayIndexInMilestone,
}) {
  const totalMins = Math.max(15, Number(dailyMinutes) || 60);

  if (totalMins <= 35) {
    const m1 = Math.round(totalMins * 0.6);
    const m2 = Math.max(5, totalMins - m1);
    return [
      {
        id: `rm-d${dayNumber}-q1`,
        title: `[Tahap ${milestone.order}] Pelajari & Praktik Inti: ${milestone.title} (Sesi #${dayIndexInMilestone})`,
        estimatedMinutes: m1,
        xp: Math.max(20, Math.round(m1 * 1.2)),
        category: 'Intelligence',
        completed: false,
        completedAt: null,
        isOptional: false,
        milestoneId: milestone.id,
      },
      {
        id: `rm-d${dayNumber}-q2`,
        title: `[Tahap ${milestone.order}] Rangkum Catatan & Evaluasi Progres Hari ke-${dayNumber}`,
        estimatedMinutes: m2,
        xp: Math.max(15, Math.round(m2 * 1.2)),
        category: 'Wisdom',
        completed: false,
        completedAt: null,
        isOptional: false,
        milestoneId: milestone.id,
      },
    ];
  }

  // For >= 40 mins/day: 3 balanced quests (Deep Study 40%, Hands-on Practice 40%, Review/Recall 20%)
  const m1 = Math.round(totalMins * 0.4);
  const m2 = Math.round(totalMins * 0.4);
  const m3 = Math.max(10, totalMins - m1 - m2);

  return [
    {
      id: `rm-d${dayNumber}-q1`,
      title: `[Tahap ${milestone.order}] Deep Study & Eksplorasi Materi: ${milestone.title}`,
      estimatedMinutes: m1,
      xp: Math.max(25, Math.round(m1 * 1.1)),
      category: 'Intelligence',
      completed: false,
      completedAt: null,
      isOptional: false,
      milestoneId: milestone.id,
    },
    {
      id: `rm-d${dayNumber}-q2`,
      title: `[Tahap ${milestone.order}] Latihan Praktik / Implementasi Mandiri (Hari ke-${dayNumber})`,
      estimatedMinutes: m2,
      xp: Math.max(25, Math.round(m2 * 1.2)),
      category: 'Discipline',
      completed: false,
      completedAt: null,
      isOptional: false,
      milestoneId: milestone.id,
    },
    {
      id: `rm-d${dayNumber}-q3`,
      title: `[Tahap ${milestone.order}] Review Aktif & Dokumentasi Hasil Belajar`,
      estimatedMinutes: m3,
      xp: Math.max(15, Math.round(m3 * 1.1)),
      category: 'Wisdom',
      completed: false,
      completedAt: null,
      isOptional: false,
      milestoneId: milestone.id,
    },
  ];
}

/**
 * Builds the optional light quest for a Rest / Recovery Day.
 */
function buildRestDayQuests({ dayNumber, milestone }) {
  return [
    {
      id: `rm-d${dayNumber}-rest-q1`,
      title: `(Opsional — Rest Day) Review Ringan 10 Menit atau Istirahat Aktif (${milestone.title})`,
      estimatedMinutes: 15,
      xp: 20,
      category: 'Vitality',
      completed: false,
      completedAt: null,
      isOptional: true,
      milestoneId: milestone.id,
    },
  ];
}

/**
 * Deterministic Local Fallback Generator.
 * Works without any API token and handles empty/diagram PDFs or custom user milestones.
 *
 * @param {{
 *   endGoalTitle: string,
 *   pdfMeta?: { fileName?: string, text?: string, wordCount?: number, pageCount?: number, isEmptyOrMinimal?: boolean },
 *   manualMilestones?: Array<{ id?: string, title: string, description?: string }>,
 *   activeDays: number[],
 *   dailyMinutes: number,
 *   durationDays: number,
 *   startDateISO?: string,
 *   fallbackReason?: string
 * }} params
 */
export function generateLocalFallbackRoadmap({
  endGoalTitle,
  pdfMeta = null,
  manualMilestones = [],
  activeDays = [1, 2, 3, 4, 5],
  dailyMinutes = 60,
  durationDays = 14,
  startDateISO = formatDateISO(new Date()),
  fallbackReason = 'Dibuat menggunakan Local Smart Generator (Mode Tanpa Token / Fallback Aman).',
}) {
  const safeDuration = Math.min(90, Math.max(1, Number(durationDays) || 14));
  const safeDailyMinutes = Math.max(15, Number(dailyMinutes) || 60);
  const safeActiveDays =
    Array.isArray(activeDays) && activeDays.length > 0 ? activeDays : [1, 2, 3, 4, 5];

  const extractedTopics =
    pdfMeta && pdfMeta.text ? extractCandidateTopics(pdfMeta.text) : [];

  const seedMilestones =
    Array.isArray(manualMilestones) &&
    manualMilestones.some((m) => m && m.title && m.title.trim())
      ? manualMilestones
      : getDefaultMilestones(endGoalTitle, extractedTopics);

  const milestones = distributeMilestonesAcrossDays(seedMilestones, safeDuration);

  const days = [];
  for (let d = 1; d <= safeDuration; d++) {
    const dateISO = addDaysISO(startDateISO, d - 1);
    const dayName = getDayNameFromISO(dateISO);
    const isActive = isDateActiveStudyDay(dateISO, safeActiveDays);
    const activeMilestone =
      milestones.find((m) => d >= m.startDay && d <= m.endDay) ||
      milestones[milestones.length - 1];
    const dayIndexInMilestone = Math.max(1, d - activeMilestone.startDay + 1);

    const quests = isActive
      ? buildActiveDayQuests({
          dayNumber: d,
          milestone: activeMilestone,
          dailyMinutes: safeDailyMinutes,
          dayIndexInMilestone,
        })
      : buildRestDayQuests({
          dayNumber: d,
          milestone: activeMilestone,
        });

    days.push({
      dayNumber: d,
      dateISO,
      dayName,
      isRestDay: !isActive,
      milestoneId: activeMilestone.id,
      milestoneTitle: activeMilestone.title,
      targetMinutes: isActive ? safeDailyMinutes : 0,
      quests,
    });
  }

  return {
    id: `roadmap-${Date.now()}`,
    endGoalTitle: (endGoalTitle || 'Tujuan Akhir Utama').trim(),
    createdAt: startDateISO,
    startDateISO,
    currentDay: 1,
    durationDays: safeDuration,
    dailyMinutes: safeDailyMinutes,
    activeDays: safeActiveDays,
    generatedMode: 'local_fallback',
    generatorMessage: fallbackReason,
    pdfMeta: pdfMeta
      ? {
          fileName: pdfMeta.fileName,
          pageCount: pdfMeta.pageCount,
          wordCount: pdfMeta.wordCount,
          isEmptyOrMinimal: pdfMeta.isEmptyOrMinimal,
        }
      : null,
    milestones,
    days,
  };
}

/**
 * One-Shot Generator: Makes at most 1 API call per user click on "Generate Jadwal".
 * If no API key is present, or if PDF is empty and user prefers local fallback, or if API call errors,
 * gracefully returns the local fallback roadmap so the user is never blocked.
 */
export async function generateRoadmapOneShot({
  endGoalTitle,
  pdfMeta = null,
  manualMilestones = [],
  activeDays = [1, 2, 3, 4, 5],
  dailyMinutes = 60,
  durationDays = 14,
  startDateISO = formatDateISO(new Date()),
  useAiIfAvailable = true,
}) {
  const { apiKey } = getConfiguredApiKey();

  // If no API key is configured or user chose local mode, use deterministic Local Fallback immediately (0 API calls)
  if (!useAiIfAvailable || !apiKey) {
    return generateLocalFallbackRoadmap({
      endGoalTitle,
      pdfMeta,
      manualMilestones,
      activeDays,
      dailyMinutes,
      durationDays,
      startDateISO,
      fallbackReason: !apiKey
        ? 'Jadwal berhasil dibuat dengan Local Smart Fallback (Tanpa API Key / 0 Token).'
        : 'Jadwal berhasil dibuat menggunakan mode Local Smart Planner.',
    });
  }

  const safeDuration = Math.min(60, Math.max(1, Number(durationDays) || 14));
  const safeDailyMinutes = Math.max(15, Number(dailyMinutes) || 60);
  const safeActiveDays =
    Array.isArray(activeDays) && activeDays.length > 0 ? activeDays : [1, 2, 3, 4, 5];

  // Prepare day calendar metadata so the 1-shot prompt knows which days are Active vs Rest Day
  const calendarOutline = [];
  for (let d = 1; d <= safeDuration; d++) {
    const dateISO = addDaysISO(startDateISO, d - 1);
    const dayName = getDayNameFromISO(dateISO);
    const isActive = isDateActiveStudyDay(dateISO, safeActiveDays);
    calendarOutline.push(
      `Day ${d} (${dayName}, ${dateISO}): ${isActive ? `ACTIVE (${safeDailyMinutes} mins)` : 'REST_DAY'}`
    );
  }

  const pdfSnippet =
    pdfMeta && pdfMeta.text && pdfMeta.text.trim().length >= 25
      ? pdfMeta.text.slice(0, 6000)
      : 'Tidak ada teks PDF (gunakan Tujuan Akhir dan daftar milestone berikut).';

  const manualMilestoneHints =
    Array.isArray(manualMilestones) && manualMilestones.length > 0
      ? manualMilestones.map((m, i) => `${i + 1}. ${m.title}`).join('\n')
      : 'Buat 3 sampai 5 milestones bertahap yang logis.';

  const prompt = `Kamu adalah AI Curriculum & Gamification Planner untuk aplikasi "Game of Life".
Buat 1 paket Roadmap Belajar & Jadwal Misi Harian (One-Shot JSON) dengan ketentuan:
- Tujuan Akhir (End Goal): "${endGoalTitle}"
- Total Durasi: ${safeDuration} hari (Day 1 s/d Day ${safeDuration})
- Target Durasi Belajar Hari Aktif: ${safeDailyMinutes} menit/hari
- Referensi Milestone Awal:
${manualMilestoneHints}
- Cuplikan Materi PDF:
${pdfSnippet}
- Kalender Hari Aktif vs Rest Day:
${calendarOutline.join('\n')}

Keluarkan HANYA JSON valid dengan struktur persis berikut:
{
  "milestones": [
    {
      "id": "ms-1",
      "order": 1,
      "title": "Judul Anak Tangga 1",
      "description": "Deskripsi singkat target tahap ini",
      "startDay": 1,
      "endDay": 4
    }
  ],
  "days": [
    {
      "dayNumber": 1,
      "isRestDay": false,
      "milestoneId": "ms-1",
      "quests": [
        {
          "title": "Judul misi spesifik",
          "estimatedMinutes": 30,
          "xp": 35,
          "category": "Intelligence",
          "isOptional": false
        }
      ]
    }
  ]
}
Aturan penting:
1. Untuk hari ACTIVE, buat 2-3 misi spesifik yang total estimatedMinutes-nya = ${safeDailyMinutes} menit, dengan xp antara 15-60 per misi.
2. Untuk hari REST_DAY (isRestDay: true), berikan tepat 1 misi ringan dengan isOptional: true, estimatedMinutes: 15, xp: 20.
3. Pastikan rentang startDay dan endDay pada milestones mencakup Day 1 sampai Day ${safeDuration}.`;

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`API HTTP ${response.status}`);
    }

    const result = await response.json();
    const rawJsonText =
      result?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawJsonText);

    if (
      !Array.isArray(parsed.milestones) ||
      parsed.milestones.length === 0 ||
      !Array.isArray(parsed.days)
    ) {
      throw new Error('Struktur JSON dari API tidak lengkap.');
    }

    // Normalize AI output and fill any missing calendar fields deterministically
    const normalizedMilestones = distributeMilestonesAcrossDays(
      parsed.milestones,
      safeDuration
    );

    const normalizedDays = [];
    for (let d = 1; d <= safeDuration; d++) {
      const dateISO = addDaysISO(startDateISO, d - 1);
      const dayName = getDayNameFromISO(dateISO);
      const isActive = isDateActiveStudyDay(dateISO, safeActiveDays);
      const aiDay = parsed.days.find((item) => Number(item.dayNumber) === d);
      const activeMilestone =
        normalizedMilestones.find((m) => d >= m.startDay && d <= m.endDay) ||
        normalizedMilestones[normalizedMilestones.length - 1];

      let quests = [];
      if (aiDay && Array.isArray(aiDay.quests) && aiDay.quests.length > 0) {
        quests = aiDay.quests.map((q, idx) => ({
          id: `rm-d${d}-q${idx + 1}`,
          title: String(q.title || `Misi Hari ke-${d}`),
          estimatedMinutes: Math.max(5, Number(q.estimatedMinutes) || 20),
          xp: Math.max(10, Number(q.xp) || 25),
          category: q.category || (isActive ? 'Intelligence' : 'Vitality'),
          completed: false,
          completedAt: null,
          isOptional: !isActive ? true : Boolean(q.isOptional),
          milestoneId: activeMilestone.id,
        }));
      } else {
        quests = isActive
          ? buildActiveDayQuests({
              dayNumber: d,
              milestone: activeMilestone,
              dailyMinutes: safeDailyMinutes,
              dayIndexInMilestone: Math.max(1, d - activeMilestone.startDay + 1),
            })
          : buildRestDayQuests({
              dayNumber: d,
              milestone: activeMilestone,
            });
      }

      normalizedDays.push({
        dayNumber: d,
        dateISO,
        dayName,
        isRestDay: !isActive,
        milestoneId: activeMilestone.id,
        milestoneTitle: activeMilestone.title,
        targetMinutes: isActive ? safeDailyMinutes : 0,
        quests,
      });
    }

    return {
      id: `roadmap-${Date.now()}`,
      endGoalTitle: (endGoalTitle || 'Tujuan Akhir Utama').trim(),
      createdAt: startDateISO,
      startDateISO,
      currentDay: 1,
      durationDays: safeDuration,
      dailyMinutes: safeDailyMinutes,
      activeDays: safeActiveDays,
      generatedMode: 'ai_oneshot',
      generatorMessage: 'Jadwal berhasil dibuat melalui 1x pemanggilan AI One-Shot Generator.',
      pdfMeta: pdfMeta
        ? {
            fileName: pdfMeta.fileName,
            pageCount: pdfMeta.pageCount,
            wordCount: pdfMeta.wordCount,
            isEmptyOrMinimal: pdfMeta.isEmptyOrMinimal,
          }
        : null,
      milestones: normalizedMilestones,
      days: normalizedDays,
    };
  } catch (error) {
    console.warn('AI One-Shot Generator gagal, beralih ke Safe Local Fallback:', error);
    return generateLocalFallbackRoadmap({
      endGoalTitle,
      pdfMeta,
      manualMilestones,
      activeDays,
      dailyMinutes,
      durationDays,
      startDateISO,
      fallbackReason: `API tidak dapat dijangkau (${error.message}). Sistem otomatis menggunakan Safe Local Fallback Generator tanpa membakar token.`,
    });
  }
}
