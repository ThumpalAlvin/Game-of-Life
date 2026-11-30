/**
 * Smart Roadmap, Long-Term Schedule & Concrete AI Generator
 * - Produces detailed quests with:
 *   title, xp, estimatedMinutes, objective, steps (2-4 micro tasks with {id, text, completed:false}), and keyConcepts.
 * - Supports unlimited durationDays (3-5+ months or any custom duration).
 * - Strictly 1x API call on Generate; 0 tokens on reload, expanding quest details, or advancing days.
 * - Full deterministic Local Fallback with rich objective, 2-3 steps, and keyConcepts when no API key or empty PDF.
 */

import { addDaysISO, formatDateISO } from './gamification.js';
import {
  getDayNameFromISO,
  isDateActiveStudyDay,
} from './durationEstimator.js';
import {
  extractCandidateTopics,
  extractKeyConceptsFromText,
} from './pdfParser.js';
import {
  buildFallbackQuestDetail,
  deriveConceptsFromTitle,
  normalizeSteps,
} from './questDetails.js';

export const LOCAL_API_KEY_STORAGE = 'game_of_life_gemini_api_key_v1';

const GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-2.5-flash'];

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
 * Saves or clears the user's Gemini API key in browser localStorage.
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
 * Helper to call Gemini JSON generation across supported flash models.
 */
async function callGeminiJson(apiKey, prompt, temperature = 0.35) {
  let lastError = null;

  for (const modelName of GEMINI_MODELS) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature,
          },
        }),
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new Error(`HTTP ${response.status} (${modelName}): ${errText.slice(0, 120)}`);
      }

      const result = await response.json();
      const rawJsonText =
        result?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (!rawJsonText) {
        throw new Error('Respons AI kosong.');
      }

      return {
        data: JSON.parse(rawJsonText),
        modelUsed: modelName,
      };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Gagal memanggil Gemini API.');
}

/**
 * Returns default starter milestones with concrete measurable outcomes and keyConcepts.
 */
export function getDefaultMilestones(endGoalTitle = '', extractedTopics = [], pdfConcepts = []) {
  if (Array.isArray(extractedTopics) && extractedTopics.length >= 2) {
    return extractedTopics.map((topic, idx) => {
      const topicConcepts = deriveConceptsFromTitle(topic, 4);
      const mergedConcepts = [
        ...topicConcepts,
        ...(pdfConcepts || []).slice(idx * 2, idx * 2 + 3),
      ].slice(0, 4);
      return {
        id: `ms-${idx + 1}`,
        title: topic,
        description: `Menguasai konsep teknis, studi kasus, dan latihan terukur pada topik "${topic}".`,
        measurableOutcome: `Target Terukur: 1 rangkuman utuh + minimal 3 latihan/implementasi "${topic}" selesai 100%.`,
        keyConcepts: mergedConcepts.length > 0 ? mergedConcepts : ['Konsep Inti', 'Praktik Terukur'],
      };
    });
  }

  const cleanGoal = (endGoalTitle || 'Tujuan Akhir Utama').trim();
  const goalConcepts = deriveConceptsFromTitle(cleanGoal, 4);

  return [
    {
      id: 'ms-1',
      title: `Fase 1: Fondasi, Pemetaan Kurikulum & Setup — ${cleanGoal}`,
      description: 'Menyiapkan seluruh tools, memahami kerangka dasar, dan menyelesaikan latihan fundamental.',
      measurableOutcome: 'Target Terukur: Lingkungan kerja siap 100% + 5 konsep dasar terdokumentasi & teruji.',
      keyConcepts: goalConcepts.length > 0 ? goalConcepts : ['Setup Lingkungan', 'Konsep Fundamental', 'Alur Kerja'],
    },
    {
      id: 'ms-2',
      title: 'Fase 2: Penguasaan Komponen Inti & Latihan Terstruktur',
      description: 'Mempelajari mekanisme inti secara mendalam melalui latihan harian yang terukur.',
      measurableOutcome: 'Target Terukur: Menyelesaikan minimal 10 latihan terarah & 1 mini-prototype berfungsi.',
      keyConcepts: ['Arsitektur Inti', 'Modularisasi', 'Best Practices'],
    },
    {
      id: 'ms-3',
      title: 'Fase 3: Implementasi Proyek Nyata & Pemecahan Masalah',
      description: 'Membangun studi kasus/proyek nyata dari awal hingga berjalan sesuai standar.',
      measurableOutcome: 'Target Terukur: 1 proyek portofolio utama selesai dengan fitur inti berjalan tanpa bug.',
      keyConcepts: ['Studi Kasus', 'Debugging', 'Integrasi Sistem'],
    },
    {
      id: 'ms-4',
      title: 'Fase 4: Evaluasi, Pengujian Akhir & Finalisasi Target',
      description: 'Melakukan pengujian menyeluruh, refactoring/perbaikan, dan merampungkan Tujuan Akhir.',
      measurableOutcome: 'Target Terukur: Seluruh checklist evaluasi akhir lulus 100% & siap dipublikasikan.',
      keyConcepts: ['Testing & QA', 'Optimasi', 'Deployment'],
    },
  ];
}

/**
 * Distributes a list of milestones across 1..durationDays with explicit startDay and endDay ranges.
 */
export function distributeMilestonesAcrossDays(rawMilestones, durationDays, pdfConcepts = []) {
  const safeDuration = Math.max(1, Number(durationDays) || 14);
  const validList =
    Array.isArray(rawMilestones) && rawMilestones.length > 0
      ? rawMilestones.filter((m) => m && m.title && m.title.trim())
      : getDefaultMilestones('', [], pdfConcepts);

  const count = validList.length;
  const distributed = [];

  for (let i = 0; i < count; i++) {
    const startDay = Math.floor((i * safeDuration) / count) + 1;
    const nextStart = Math.floor(((i + 1) * safeDuration) / count) + 1;
    const endDay = Math.max(startDay, Math.min(safeDuration, nextStart - 1));

    const itemConcepts =
      Array.isArray(validList[i].keyConcepts) && validList[i].keyConcepts.length > 0
        ? validList[i].keyConcepts
        : [
            ...deriveConceptsFromTitle(validList[i].title, 3),
            ...(pdfConcepts || []).slice(i * 2, i * 2 + 2),
          ].slice(0, 4);

    distributed.push({
      id: validList[i].id || `ms-${i + 1}`,
      order: i + 1,
      title: validList[i].title.trim(),
      description:
        (validList[i].description || '').trim() ||
        `Fokus penyelesaian tahap ${i + 1} pada Hari ke-${startDay} s/d Hari ke-${endDay}.`,
      measurableOutcome:
        (validList[i].measurableOutcome || '').trim() ||
        `Target Terukur: Tuntaskan seluruh sub-modul & deliverable Tahap ${i + 1} sebelum Hari ke-${
          i === count - 1 ? safeDuration : endDay
        }.`,
      keyConcepts: itemConcepts.length > 0 ? itemConcepts : ['Konsep Teknis', 'Implementasi'],
      subModules: Array.isArray(validList[i].subModules)
        ? validList[i].subModules
        : [],
      startDay,
      endDay: i === count - 1 ? safeDuration : endDay,
    });
  }

  return distributed;
}

/**
 * Builds rich, expandable active-day quests with:
 * title, xp, estimatedMinutes, objective, steps (2-4 actionable sub-tasks), and keyConcepts.
 */
function buildActiveDayQuests({
  dayNumber,
  milestone,
  dailyMinutes,
  activeDayIndexInMilestone,
  totalActiveDaysInMilestone,
  pdfConcepts = [],
}) {
  const totalMins = Math.max(15, Number(dailyMinutes) || 60);
  const subModules = Array.isArray(milestone.subModules)
    ? milestone.subModules
    : [];

  let subMod = null;
  if (subModules.length > 0) {
    const ratio =
      totalActiveDaysInMilestone > 1
        ? (activeDayIndexInMilestone - 1) / totalActiveDaysInMilestone
        : 0;
    const subIdx = Math.min(
      subModules.length - 1,
      Math.floor(ratio * subModules.length)
    );
    subMod = subModules[subIdx];
  }

  const sessionNumber = activeDayIndexInMilestone;
  const subTopicTitle = subMod?.topic
    ? subMod.topic
    : `${milestone.title} (Sesi #${sessionNumber})`;

  // Resolve keyConcepts from subModule -> milestone -> PDF -> title
  const baseConcepts =
    Array.isArray(subMod?.keyConcepts) && subMod.keyConcepts.length > 0
      ? subMod.keyConcepts
      : Array.isArray(milestone.keyConcepts) && milestone.keyConcepts.length > 0
      ? milestone.keyConcepts
      : [
          ...deriveConceptsFromTitle(subTopicTitle, 3),
          ...(pdfConcepts || []).slice(0, 2),
        ];
  const resolvedConcepts = baseConcepts.slice(0, 5);

  if (totalMins <= 35) {
    const m1 = Math.round(totalMins * 0.6);
    const m2 = Math.max(5, totalMins - m1);
    const q1Id = `rm-d${dayNumber}-q1`;
    const q2Id = `rm-d${dayNumber}-q2`;

    const q1Fallback = buildFallbackQuestDetail({
      questId: q1Id,
      type: 'study',
      topic: subTopicTitle,
      minutes: m1,
      concepts: resolvedConcepts,
    });

    const q2Fallback = buildFallbackQuestDetail({
      questId: q2Id,
      type: 'practice',
      topic: subTopicTitle,
      minutes: m2,
      concepts: resolvedConcepts,
    });

    return [
      {
        id: q1Id,
        title: subMod?.studyAction
          ? `${subMod.studyAction} — [${subTopicTitle}]`
          : `Pelajari & Bedah Konsep: ${subTopicTitle}`,
        objective: subMod?.studyObjective || q1Fallback.objective,
        measurableTarget: subMod?.studyObjective || q1Fallback.objective,
        steps:
          Array.isArray(subMod?.studySteps) && subMod.studySteps.length >= 2
            ? normalizeSteps(q1Id, subMod.studySteps)
            : q1Fallback.steps,
        keyConcepts: resolvedConcepts,
        estimatedMinutes: m1,
        xp: Math.max(20, Math.round(m1 * 1.2)),
        category: 'Intelligence',
        completed: false,
        completedAt: null,
        isOptional: false,
        milestoneId: milestone.id,
      },
      {
        id: q2Id,
        title: subMod?.practiceDeliverable
          ? `${subMod.practiceDeliverable}`
          : `Latihan Terukur & Evaluasi Sesi #${sessionNumber}: ${subTopicTitle}`,
        objective: subMod?.practiceObjective || q2Fallback.objective,
        measurableTarget: subMod?.practiceObjective || q2Fallback.objective,
        steps:
          Array.isArray(subMod?.practiceSteps) && subMod.practiceSteps.length >= 2
            ? normalizeSteps(q2Id, subMod.practiceSteps)
            : q2Fallback.steps,
        keyConcepts: resolvedConcepts,
        estimatedMinutes: m2,
        xp: Math.max(15, Math.round(m2 * 1.2)),
        category: 'Discipline',
        completed: false,
        completedAt: null,
        isOptional: false,
        milestoneId: milestone.id,
      },
    ];
  }

  // >= 40 mins/day: 3 concrete, expandable quests (Study, Practice Deliverable, Review/Verification)
  const m1 = Math.round(totalMins * 0.4);
  const m2 = Math.round(totalMins * 0.4);
  const m3 = Math.max(10, totalMins - m1 - m2);

  const q1Id = `rm-d${dayNumber}-q1`;
  const q2Id = `rm-d${dayNumber}-q2`;
  const q3Id = `rm-d${dayNumber}-q3`;

  const q1Fallback = buildFallbackQuestDetail({
    questId: q1Id,
    type: 'study',
    topic: subTopicTitle,
    minutes: m1,
    concepts: resolvedConcepts,
    isContinuation: sessionNumber > 1,
  });

  const q2Fallback = buildFallbackQuestDetail({
    questId: q2Id,
    type: 'practice',
    topic: subTopicTitle,
    minutes: m2,
    concepts: resolvedConcepts,
  });

  const q3Fallback = buildFallbackQuestDetail({
    questId: q3Id,
    type: 'review',
    topic: subTopicTitle,
    minutes: m3,
    concepts: resolvedConcepts,
  });

  return [
    {
      id: q1Id,
      title: subMod?.studyAction
        ? `[Sesi #${sessionNumber}] ${subMod.studyAction}`
        : `[Sesi #${sessionNumber}] Pelajari Materi & Bedah Teknis: ${subTopicTitle}`,
      objective:
        subMod?.studyObjective ||
        subMod?.measurableTarget ||
        q1Fallback.objective,
      measurableTarget:
        subMod?.studyObjective ||
        subMod?.measurableTarget ||
        q1Fallback.objective,
      steps:
        Array.isArray(subMod?.studySteps) && subMod.studySteps.length >= 2
          ? normalizeSteps(q1Id, subMod.studySteps)
          : q1Fallback.steps,
      keyConcepts: resolvedConcepts,
      estimatedMinutes: m1,
      xp: Math.max(25, Math.round(m1 * 1.1)),
      category: 'Intelligence',
      completed: false,
      completedAt: null,
      isOptional: false,
      milestoneId: milestone.id,
    },
    {
      id: q2Id,
      title: subMod?.practiceDeliverable
        ? `[Praktik #${sessionNumber}] ${subMod.practiceDeliverable}`
        : `[Praktik #${sessionNumber}] Eksekusi Latihan & Output Konkret: ${subTopicTitle}`,
      objective:
        subMod?.practiceObjective ||
        (subMod?.practiceDeliverable
          ? `Menghasilkan output nyata: ${subMod.practiceDeliverable} selesai dan teruji dalam ${m2} menit.`
          : q2Fallback.objective),
      measurableTarget:
        subMod?.practiceObjective ||
        (subMod?.practiceDeliverable
          ? `Output Terukur: ${subMod.practiceDeliverable}`
          : q2Fallback.objective),
      steps:
        Array.isArray(subMod?.practiceSteps) && subMod.practiceSteps.length >= 2
          ? normalizeSteps(q2Id, subMod.practiceSteps)
          : q2Fallback.steps,
      keyConcepts: resolvedConcepts,
      estimatedMinutes: m2,
      xp: Math.max(25, Math.round(m2 * 1.25)),
      category: 'Discipline',
      completed: false,
      completedAt: null,
      isOptional: false,
      milestoneId: milestone.id,
    },
    {
      id: q3Id,
      title: subMod?.reviewMetric
        ? `[Evaluasi #${sessionNumber}] ${subMod.reviewMetric}`
        : `[Evaluasi #${sessionNumber}] Uji Pemahaman & Catat Progres (${subTopicTitle})`,
      objective:
        subMod?.reviewObjective ||
        subMod?.reviewMetric ||
        q3Fallback.objective,
      measurableTarget:
        subMod?.reviewObjective ||
        subMod?.reviewMetric ||
        q3Fallback.objective,
      steps:
        Array.isArray(subMod?.reviewSteps) && subMod.reviewSteps.length >= 2
          ? normalizeSteps(q3Id, subMod.reviewSteps)
          : q3Fallback.steps,
      keyConcepts: resolvedConcepts,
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
 * Builds the optional light quest for a Rest / Recovery Day with full expandable detail structure.
 */
function buildRestDayQuests({ dayNumber, milestone }) {
  const questId = `rm-d${dayNumber}-rest-q1`;
  const detail = buildFallbackQuestDetail({
    questId,
    type: 'rest',
    topic: milestone.title,
    minutes: 15,
    concepts: milestone.keyConcepts || deriveConceptsFromTitle(milestone.title),
  });

  return [
    {
      id: questId,
      title: `(Opsional — Rest Day) Review Ringan 10-15 Menit: "${milestone.title}"`,
      objective: detail.objective,
      measurableTarget: detail.objective,
      steps: detail.steps,
      keyConcepts: detail.keyConcepts,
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
 * Assembles the full 1..durationDays schedule from distributed milestones.
 */
function assembleScheduleFromMilestones({
  endGoalTitle,
  milestones,
  activeDays,
  dailyMinutes,
  durationDays,
  startDateISO,
  generatedMode,
  generatorMessage,
  pdfMeta,
  pdfConcepts = [],
}) {
  const safeDuration = Math.max(1, Number(durationDays) || 14);
  const safeDailyMinutes = Math.max(15, Number(dailyMinutes) || 60);
  const safeActiveDays =
    Array.isArray(activeDays) && activeDays.length > 0
      ? activeDays
      : [1, 2, 3, 4, 5];

  const milestoneActiveCounts = {};
  const milestoneCurrentActiveIdx = {};
  for (const m of milestones) {
    milestoneActiveCounts[m.id] = 0;
    milestoneCurrentActiveIdx[m.id] = 0;
  }

  for (let d = 1; d <= safeDuration; d++) {
    const dateISO = addDaysISO(startDateISO, d - 1);
    const isActive = isDateActiveStudyDay(dateISO, safeActiveDays);
    const activeMilestone =
      milestones.find((m) => d >= m.startDay && d <= m.endDay) ||
      milestones[milestones.length - 1];
    if (isActive && activeMilestone) {
      milestoneActiveCounts[activeMilestone.id] =
        (milestoneActiveCounts[activeMilestone.id] || 0) + 1;
    }
  }

  const days = [];
  for (let d = 1; d <= safeDuration; d++) {
    const dateISO = addDaysISO(startDateISO, d - 1);
    const dayName = getDayNameFromISO(dateISO);
    const isActive = isDateActiveStudyDay(dateISO, safeActiveDays);
    const activeMilestone =
      milestones.find((m) => d >= m.startDay && d <= m.endDay) ||
      milestones[milestones.length - 1];

    if (isActive) {
      milestoneCurrentActiveIdx[activeMilestone.id] =
        (milestoneCurrentActiveIdx[activeMilestone.id] || 0) + 1;
    }

    const quests = isActive
      ? buildActiveDayQuests({
          dayNumber: d,
          milestone: activeMilestone,
          dailyMinutes: safeDailyMinutes,
          activeDayIndexInMilestone:
            milestoneCurrentActiveIdx[activeMilestone.id] || 1,
          totalActiveDaysInMilestone:
            milestoneActiveCounts[activeMilestone.id] || 1,
          pdfConcepts,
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
    generatedMode,
    generatorMessage,
    pdfMeta: pdfMeta
      ? {
          fileName: pdfMeta.fileName,
          pageCount: pdfMeta.pageCount,
          wordCount: pdfMeta.wordCount,
          isEmptyOrMinimal: pdfMeta.isEmptyOrMinimal,
          extractedConcepts: pdfConcepts.slice(0, 15),
        }
      : null,
    milestones,
    days,
  };
}

/**
 * Deterministic Local Fallback Generator (supports unlimited durationDays and generates full objective, steps, and keyConcepts).
 */
export function generateLocalFallbackRoadmap({
  endGoalTitle,
  pdfMeta = null,
  manualMilestones = [],
  activeDays = [1, 2, 3, 4, 5],
  dailyMinutes = 60,
  durationDays = 90,
  startDateISO = formatDateISO(new Date()),
  fallbackReason = 'Dibuat menggunakan Local Smart Generator (lengkap dengan Objective, Steps & Key Concepts).',
}) {
  const safeDuration = Math.max(1, Number(durationDays) || 90);
  const extractedTopics =
    pdfMeta && pdfMeta.text ? extractCandidateTopics(pdfMeta.text) : [];
  const pdfConcepts =
    pdfMeta?.extractedConcepts && pdfMeta.extractedConcepts.length > 0
      ? pdfMeta.extractedConcepts
      : pdfMeta?.text
      ? extractKeyConceptsFromText(pdfMeta.text)
      : deriveConceptsFromTitle(endGoalTitle, 6);

  const seedMilestones =
    Array.isArray(manualMilestones) &&
    manualMilestones.some((m) => m && m.title && m.title.trim())
      ? manualMilestones
      : getDefaultMilestones(endGoalTitle, extractedTopics, pdfConcepts);

  const milestones = distributeMilestonesAcrossDays(
    seedMilestones,
    safeDuration,
    pdfConcepts
  );

  return assembleScheduleFromMilestones({
    endGoalTitle,
    milestones,
    activeDays,
    dailyMinutes,
    durationDays: safeDuration,
    startDateISO,
    generatedMode: 'local_fallback',
    generatorMessage: fallbackReason,
    pdfMeta,
    pdfConcepts,
  });
}

/**
 * One-Shot Gemini AI Roadmap Generator:
 * Calls Gemini API 1x to create milestones and sub-modules complete with objective, 2-4 micro steps, and keyConcepts.
 */
export async function generateRoadmapOneShot({
  endGoalTitle,
  pdfMeta = null,
  manualMilestones = [],
  activeDays = [1, 2, 3, 4, 5],
  dailyMinutes = 60,
  durationDays = 90,
  startDateISO = formatDateISO(new Date()),
  useAiIfAvailable = true,
}) {
  const { apiKey } = getConfiguredApiKey();
  const safeDuration = Math.max(1, Number(durationDays) || 90);
  const safeDailyMinutes = Math.max(15, Number(dailyMinutes) || 60);
  const pdfConcepts =
    pdfMeta?.extractedConcepts && pdfMeta.extractedConcepts.length > 0
      ? pdfMeta.extractedConcepts
      : pdfMeta?.text
      ? extractKeyConceptsFromText(pdfMeta.text)
      : deriveConceptsFromTitle(endGoalTitle, 6);

  if (!useAiIfAvailable || !apiKey) {
    return generateLocalFallbackRoadmap({
      endGoalTitle,
      pdfMeta,
      manualMilestones,
      activeDays,
      dailyMinutes: safeDailyMinutes,
      durationDays: safeDuration,
      startDateISO,
      fallbackReason: !apiKey
        ? 'Jadwal dibuat dengan Local Smart Fallback lengkap dengan Objective, Steps, dan Key Concepts (0 Token).'
        : 'Jadwal berhasil dibuat menggunakan mode Local Smart Planner.',
    });
  }

  const targetMilestoneCount =
    safeDuration >= 120
      ? 8
      : safeDuration >= 60
      ? 6
      : safeDuration >= 21
      ? 5
      : 4;

  const pdfSnippet =
    pdfMeta && pdfMeta.text && pdfMeta.text.trim().length >= 25
      ? pdfMeta.text.slice(0, 7000)
      : 'Tidak ada teks PDF (susun kurikulum mendalam berdasarkan Tujuan Akhir dan referensi milestone).';

  const manualHints =
    Array.isArray(manualMilestones) && manualMilestones.length > 0
      ? manualMilestones.map((m, i) => `${i + 1}. ${m.title}`).join('\n')
      : '';

  const prompt = `Kamu adalah Senior Technical & Mastery Curriculum Architect untuk aplikasi "Game of Life".
Buatkan kurikulum bertahap yang SANGAT KONKRET, SPESIFIK, dan TERUKUR untuk:
- Tujuan Akhir (End Goal): "${endGoalTitle}"
- Jangka Waktu Total: ${safeDuration} hari (~${+(safeDuration / 30).toFixed(1)} bulan)
- Durasi Belajar per Hari Aktif: ${safeDailyMinutes} menit/hari (${activeDays.length} hari aktif/minggu)
- Referensi Milestone Awal:
${manualHints}
- Materi / Silabus PDF:
${pdfSnippet}

ATURAN WAJIB:
1. Buat tepat ${targetMilestoneCount} Fase Anak Tangga (milestones) yang membagi ${safeDuration} hari.
2. Setiap milestone WAJIB memiliki:
   - "title": Judul fase spesifik
   - "description": Penjelasan konkret apa yang dipelajari dan dibangun
   - "measurableOutcome": Indikator kelulusan terukur dengan angka jelas
   - "keyConcepts": Array berisi 3-5 kata kunci/topik teknis utama di fase ini
   - "subModules": Array berisi 5 sampai 6 sub-modul berurutan. Setiap sub-modul WAJIB punya:
     * "topic": Nama materi/topik spesifik
     * "keyConcepts": Array 2-4 kata kunci/konsep teknis yang dipraktikkan
     * "studyAction": Judul misi belajar konsep (${Math.round(safeDailyMinutes * 0.4)} menit)
     * "studyObjective": Tujuan spesifik sesi belajar & output catatan yang dihasilkan
     * "studySteps": Array berisi 3 langkah kerja mikro (string) yang berurutan dan actionable untuk sesi belajar
     * "practiceDeliverable": Judul misi praktik/implementasi (${Math.round(safeDailyMinutes * 0.4)} menit)
     * "practiceObjective": Tujuan spesifik sesi praktik & target output nyata yang harus selesai
     * "practiceSteps": Array berisi 3 langkah kerja mikro (string) yang berurutan dan actionable untuk sesi praktik
     * "reviewMetric": Judul misi evaluasi (${Math.max(10, Math.round(safeDailyMinutes * 0.2))} menit)
     * "reviewObjective": Tujuan verifikasi hasil belajar hari tersebut
     * "reviewSteps": Array berisi 2-3 langkah kerja mikro (string) untuk menguji hasil

Keluarkan HANYA JSON valid dengan struktur:
{
  "milestones": [
    {
      "id": "ms-1",
      "order": 1,
      "title": "Fase 1: ...",
      "description": "...",
      "measurableOutcome": "Target Terukur: ...",
      "keyConcepts": ["Konsep A", "Konsep B"],
      "subModules": [
        {
          "topic": "...",
          "keyConcepts": ["Konsep A", "Konsep B"],
          "studyAction": "...",
          "studyObjective": "...",
          "studySteps": ["Langkah 1...", "Langkah 2...", "Langkah 3..."],
          "practiceDeliverable": "...",
          "practiceObjective": "...",
          "practiceSteps": ["Langkah 1...", "Langkah 2...", "Langkah 3..."],
          "reviewMetric": "...",
          "reviewObjective": "...",
          "reviewSteps": ["Langkah 1...", "Langkah 2..."]
        }
      ]
    }
  ]
}`;

  try {
    const { data, modelUsed } = await callGeminiJson(apiKey, prompt, 0.35);

    if (!Array.isArray(data?.milestones) || data.milestones.length === 0) {
      throw new Error('Format milestones dari Gemini AI tidak valid.');
    }

    const distributedMilestones = distributeMilestonesAcrossDays(
      data.milestones,
      safeDuration,
      pdfConcepts
    );

    return assembleScheduleFromMilestones({
      endGoalTitle,
      milestones: distributedMilestones,
      activeDays,
      dailyMinutes: safeDailyMinutes,
      durationDays: safeDuration,
      startDateISO,
      generatedMode: 'ai_oneshot',
      generatorMessage: `Kurikulum konkret ${safeDuration} hari berhasil disusun oleh Gemini AI (${modelUsed}) lengkap dengan Objective, Steps & Key Concepts!`,
      pdfMeta,
      pdfConcepts,
    });
  } catch (error) {
    console.warn('Gemini AI Generator fallback triggered:', error);
    return generateLocalFallbackRoadmap({
      endGoalTitle,
      pdfMeta,
      manualMilestones,
      activeDays,
      dailyMinutes: safeDailyMinutes,
      durationDays: safeDuration,
      startDateISO,
      fallbackReason: `Gagal memanggil Gemini API (${error.message}). Sistem otomatis menggunakan Safe Local Fallback Generator lengkap dengan Objective & Steps.`,
    });
  }
}

/**
 * Generates 4 concrete, measurable daily Good Habits tailored to the user's End Goal using Gemini AI.
 */
export async function generateAiHabitsForGoal(endGoalTitle) {
  const { apiKey } = getConfiguredApiKey();
  if (!apiKey) {
    throw new Error(
      'Masukkan Gemini API Key terlebih dahulu melalui tombol "AI Key" di Navbar.'
    );
  }

  const prompt = `Kamu adalah Habit & High-Performance Coach untuk aplikasi "Game of Life".
Berdasarkan Tujuan Akhir pengguna: "${endGoalTitle}", buatkan 4 Kebiasaan Baik Harian (Daily Good Habits) yang SANGAT KONKRET dan TERUKUR DENGAN ANGKA JELAS.

Keluarkan HANYA JSON valid dengan struktur berikut:
{
  "habits": [
    {
      "title": "Nama kebiasaan konkret",
      "targetMetric": "Target terukur harian (contoh: 20 menit tanpa distraksi / 10 halaman / 2 soal)",
      "category": "Discipline",
      "xp": 20
    }
  ]
}`;

  const { data } = await callGeminiJson(apiKey, prompt, 0.4);
  if (!Array.isArray(data?.habits) || data.habits.length === 0) {
    throw new Error('Respons rekomendasi kebiasaan dari AI tidak valid.');
  }

  return data.habits.map((h, idx) => ({
    id: `habit-ai-${Date.now()}-${idx}`,
    title: String(h.title || 'Kebiasaan Positif Baru').trim(),
    targetMetric: String(h.targetMetric || '1 sesi penuh setiap hari').trim(),
    category: h.category || 'Discipline',
    xp: Math.min(50, Math.max(10, Number(h.xp) || 20)),
    streak: 0,
    bestStreak: 0,
    totalCompletions: 0,
    completedToday: false,
    lastCompletedDate: null,
  }));
}
