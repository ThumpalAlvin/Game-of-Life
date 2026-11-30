/**
 * Smart Roadmap, Long-Term Schedule & Concrete AI Generator
 * - Supports unlimited durationDays (3 months / 90 days, 5 months / 150 days, 365+ days).
 * - Uses Gemini API key from .env or localStorage to generate concrete, measurable steps & KPIs.
 * - Includes on-demand Gemini AI Habit Recommender and Daily Quest Refiner.
 * - Includes Safe Local Fallback Generator when no API key is configured.
 */

import { addDaysISO, formatDateISO } from './gamification';
import {
  getDayNameFromISO,
  isDateActiveStudyDay,
} from './durationEstimator';
import { extractCandidateTopics } from './pdfParser';

export const LOCAL_API_KEY_STORAGE = 'game_of_life_gemini_api_key_v1';

// Ordered list of Gemini models to try so every user API key works reliably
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
 * Returns default starter milestones with concrete measurable outcomes.
 */
export function getDefaultMilestones(endGoalTitle = '', extractedTopics = []) {
  if (Array.isArray(extractedTopics) && extractedTopics.length >= 2) {
    return extractedTopics.map((topic, idx) => ({
      id: `ms-${idx + 1}`,
      title: topic,
      description: `Menguasai konsep teknis, studi kasus, dan latihan terukur pada topik "${topic}".`,
      measurableOutcome: `Target Terukur: 1 rangkuman utuh + minimal 3 latihan/implementasi "${topic}" selesai 100%.`,
    }));
  }

  const cleanGoal = (endGoalTitle || 'Tujuan Akhir Utama').trim();
  return [
    {
      id: 'ms-1',
      title: `Fase 1: Fondasi, Pemetaan Kurikulum & Setup — ${cleanGoal}`,
      description: 'Menyiapkan seluruh tools, memahami kerangka dasar, dan menyelesaikan latihan fundamental.',
      measurableOutcome: 'Target Terukur: Lingkungan kerja siap 100% + 5 konsep dasar terdokumentasi & teruji.',
    },
    {
      id: 'ms-2',
      title: 'Fase 2: Penguasaan Komponen Inti & Latihan Terstruktur',
      description: 'Mempelajari mekanisme inti secara mendalam melalui latihan harian yang terukur.',
      measurableOutcome: 'Target Terukur: Menyelesaikan minimal 10 latihan terarah & 1 mini-prototype berfungsi.',
    },
    {
      id: 'ms-3',
      title: 'Fase 3: Implementasi Proyek Nyata & Pemecahan Masalah',
      description: 'Membangun studi kasus/proyek nyata dari awal hingga berjalan sesuai standar.',
      measurableOutcome: 'Target Terukur: 1 proyek portofolio utama selesai dengan fitur inti berjalan tanpa bug.',
    },
    {
      id: 'ms-4',
      title: 'Fase 4: Evaluasi, Pengujian Akhir & Finalisasi Target',
      description: 'Melakukan pengujian menyeluruh, refactoring/perbaikan, dan merampungkan Tujuan Akhir.',
      measurableOutcome: 'Target Terukur: Seluruh checklist evaluasi akhir lulus 100% & siap dipublikasikan.',
    },
  ];
}

/**
 * Distributes a list of milestones across 1..durationDays with explicit startDay and endDay ranges.
 * Works for any durationDays (14, 90, 150, 365, etc. — no limit!).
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
      measurableOutcome:
        (validList[i].measurableOutcome || '').trim() ||
        `Target Terukur: Tuntaskan seluruh sub-modul & deliverable Tahap ${i + 1} sebelum Hari ke-${
          i === count - 1 ? safeDuration : endDay
        }.`,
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
 * Builds concrete, quantified active-day quests using a milestone and its specific subModule (if available from Gemini AI).
 */
function buildActiveDayQuests({
  dayNumber,
  milestone,
  dailyMinutes,
  activeDayIndexInMilestone,
  totalActiveDaysInMilestone,
}) {
  const totalMins = Math.max(15, Number(dailyMinutes) || 60);
  const subModules = Array.isArray(milestone.subModules)
    ? milestone.subModules
    : [];

  // Pick the concrete subModule corresponding to this day's progress inside the milestone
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
    : `${milestone.title} (Bagian #${sessionNumber})`;

  if (totalMins <= 35) {
    const m1 = Math.round(totalMins * 0.6);
    const m2 = Math.max(5, totalMins - m1);
    return [
      {
        id: `rm-d${dayNumber}-q1`,
        title: subMod?.studyAction
          ? `${subMod.studyAction} — [${subTopicTitle}]`
          : `Pelajari & Bedah Konsep: ${subTopicTitle} (${m1} Menit Fokus)`,
        measurableTarget:
          subMod?.measurableTarget ||
          `Target Terukur: 1 catatan ringkasan konsep + minimal 2 contoh kasus dipahami.`,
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
        title: subMod?.practiceDeliverable
          ? `${subMod.practiceDeliverable}`
          : `Latihan Terukur & Evaluasi Sesi #${sessionNumber}: ${subTopicTitle}`,
        measurableTarget:
          subMod?.reviewMetric ||
          `Target Terukur: Selesaikan 1 output latihan nyata & cek 3 poin pemahaman.`,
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

  // >= 40 mins/day: 3 concrete, quantified quests (40% Deep Concept, 40% Concrete Deliverable, 20% Verification/Metric Check)
  const m1 = Math.round(totalMins * 0.4);
  const m2 = Math.round(totalMins * 0.4);
  const m3 = Math.max(10, totalMins - m1 - m2);

  return [
    {
      id: `rm-d${dayNumber}-q1`,
      title: subMod?.studyAction
        ? `[Sesi #${sessionNumber}] ${subMod.studyAction}`
        : `[Sesi #${sessionNumber}] Pelajari Materi & Bedah Teknis: ${subTopicTitle}`,
      measurableTarget:
        subMod?.measurableTarget ||
        `Target Terukur: Rangkum minimal 3-5 poin kunci dari "${subTopicTitle}" dalam ${m1} menit.`,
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
      title: subMod?.practiceDeliverable
        ? `[Praktik #${sessionNumber}] ${subMod.practiceDeliverable}`
        : `[Praktik #${sessionNumber}] Eksekusi Latihan / Buat Output Konkret: ${subTopicTitle}`,
      measurableTarget:
        subMod?.practiceDeliverable
          ? `Output Terukur: ${subMod.practiceDeliverable} selesai 100% dalam ${m2} menit.`
          : `Output Terukur: 1 latihan praktik / implementasi selesai dan berjalan baik.`,
      estimatedMinutes: m2,
      xp: Math.max(25, Math.round(m2 * 1.25)),
      category: 'Discipline',
      completed: false,
      completedAt: null,
      isOptional: false,
      milestoneId: milestone.id,
    },
    {
      id: `rm-d${dayNumber}-q3`,
      title: subMod?.reviewMetric
        ? `[Evaluasi #${sessionNumber}] ${subMod.reviewMetric}`
        : `[Evaluasi #${sessionNumber}] Uji Pemahaman & Catat Progres Terukur (${subTopicTitle})`,
      measurableTarget:
        subMod?.reviewMetric ||
        `Target Terukur: Verifikasi hasil latihan hari ke-${dayNumber} & tulis 1 checklist perbaikan.`,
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
      title: `(Opsional — Rest Day) Review Ringan 10-15 Menit: Flashcard / Catatan "${milestone.title}"`,
      measurableTarget: 'Opsional: Baca ulang 1 halaman catatan tanpa beban (Streak tetap aman!).',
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
 * Assembles the full 1..durationDays schedule from distributed milestones (supports unlimited days: 90, 150, 365+).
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
}) {
  const safeDuration = Math.max(1, Number(durationDays) || 14);
  const safeDailyMinutes = Math.max(15, Number(dailyMinutes) || 60);
  const safeActiveDays =
    Array.isArray(activeDays) && activeDays.length > 0
      ? activeDays
      : [1, 2, 3, 4, 5];

  // Pre-count active days per milestone for smooth progression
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
        }
      : null,
    milestones,
    days,
  };
}

/**
 * Deterministic Local Fallback Generator (supports unlimited durationDays without any API token).
 */
export function generateLocalFallbackRoadmap({
  endGoalTitle,
  pdfMeta = null,
  manualMilestones = [],
  activeDays = [1, 2, 3, 4, 5],
  dailyMinutes = 60,
  durationDays = 90,
  startDateISO = formatDateISO(new Date()),
  fallbackReason = 'Dibuat menggunakan Local Smart Generator (Mode Tanpa Token / Fallback Aman).',
}) {
  const safeDuration = Math.max(1, Number(durationDays) || 90);
  const extractedTopics =
    pdfMeta && pdfMeta.text ? extractCandidateTopics(pdfMeta.text) : [];

  const seedMilestones =
    Array.isArray(manualMilestones) &&
    manualMilestones.some((m) => m && m.title && m.title.trim())
      ? manualMilestones
      : getDefaultMilestones(endGoalTitle, extractedTopics);

  const milestones = distributeMilestonesAcrossDays(
    seedMilestones,
    safeDuration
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
  });
}

/**
 * One-Shot Gemini AI Roadmap Generator:
 * Calls Gemini API 1x to create concrete, quantifiable milestones and detailed sub-modules
 * with measurable deliverables, then expands them across any duration (e.g. 90-150+ days / 3-5+ months).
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
        ? 'Jadwal dibuat dengan Local Smart Fallback (Tambahkan Gemini API Key di Navbar untuk langkah AI yang lebih spesifik & terukur).'
        : 'Jadwal berhasil dibuat menggunakan mode Local Smart Planner.',
    });
  }

  // Decide optimal number of milestones based on total duration (e.g. 6-10 phases for 3-5 months)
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
Buatkan kurikulum bertahap yang SANGAT KONKRET, SPESIFIK, dan TERUKUR DENGAN ANGKA JELAS untuk:
- Tujuan Akhir (End Goal): "${endGoalTitle}"
- Jangka Waktu Total: ${safeDuration} hari (~${+(safeDuration / 30).toFixed(1)} bulan)
- Durasi Belajar per Hari Aktif: ${safeDailyMinutes} menit/hari (${activeDays.length} hari aktif/minggu)
- Referensi Milestone Awal dari User:
${manualHints}
- Materi / Silabus PDF:
${pdfSnippet}

ATURAN WAJIB:
1. Buat tepat ${targetMilestoneCount} Fase Anak Tangga (milestones) yang membagi ${safeDuration} hari secara proporsional.
2. Setiap milestone WAJIB memiliki:
   - "title": Judul fase yang spesifik dan konkret
   - "description": Penjelasan konkret apa yang dipelajari dan dibangun
   - "measurableOutcome": Indikator kelulusan terukur dengan angka jelas (contoh: "Membangun 1 REST API dengan 6 endpoint, 10 unit test lulus, dan dokumentasi lengkap")
   - "subModules": Array berisi 5 sampai 7 sub-modul konkret secara berurutan. Setiap sub-modul WAJIB punya:
     * "topic": Nama materi/topik spesifik
     * "studyAction": Langkah belajar konkret & terukur untuk sesi ${Math.round(safeDailyMinutes * 0.4)} menit (sebutkan jumlah konsep/bab/studi kasus yang dibedah)
     * "practiceDeliverable": Tugas praktik/latihan nyata untuk sesi ${Math.round(safeDailyMinutes * 0.4)} menit (sebutkan angka output nyata, misal: "Tulis 3 fungsi...", "Selesaikan 4 soal...", "Bangun 1 komponen...")
     * "measurableTarget": Kriteria selesai yang bisa dihitung jelas
     * "reviewMetric": Cara menguji/mengevaluasi hasil belajar dalam ${Math.max(10, Math.round(safeDailyMinutes * 0.2))} menit

Keluarkan HANYA JSON valid dengan format berikut:
{
  "milestones": [
    {
      "id": "ms-1",
      "order": 1,
      "title": "Fase 1: ...",
      "description": "...",
      "measurableOutcome": "Target Terukur: ...",
      "subModules": [
        {
          "topic": "...",
          "studyAction": "...",
          "practiceDeliverable": "...",
          "measurableTarget": "...",
          "reviewMetric": "..."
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
      safeDuration
    );

    return assembleScheduleFromMilestones({
      endGoalTitle,
      milestones: distributedMilestones,
      activeDays,
      dailyMinutes: safeDailyMinutes,
      durationDays: safeDuration,
      startDateISO,
      generatedMode: 'ai_oneshot',
      generatorMessage: `Kurikulum konkret ${safeDuration} hari berhasil disusun oleh Gemini AI (${modelUsed}) dengan target terukur di setiap tahap!`,
      pdfMeta,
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
      fallbackReason: `Gagal memanggil Gemini API (${error.message}). Sistem otomatis menggunakan Safe Local Fallback Generator.`,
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
Berdasarkan Tujuan Akhir pengguna: "${endGoalTitle}", buatkan 4 Kebiasaan Baik Harian (Daily Good Habits) yang SANGAT KONKRET dan TERUKUR DENGAN ANGKA JELAS (misal durasi menit, jumlah halaman, jumlah latihan, atau ritual disiplin).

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
}
Pilihan category: "Discipline", "Intelligence", "Vitality", "Wisdom", "Mindfulness". Nilai xp antara 15 sampai 35.`;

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
