/**
 * Quest Detail Helpers (100% lokal, 0 token)
 * Menangani struktur detail misi harian:
 * - objective   : tujuan spesifik sesi + target output nyata
 * - steps       : 2–4 langkah kerja mikro { id, text, completed }
 * - keyConcepts : kata kunci / topik teknis yang dipraktikkan
 */

export const MAX_STEPS_PER_QUEST = 4;

const TITLE_STOPWORDS = new Set([
  'fase', 'tahap', 'bagian', 'sesi', 'hari', 'dan', 'atau', 'yang', 'untuk', 'dengan',
  'dari', 'pada', 'dalam', 'serta', 'the', 'and', 'for', 'with', 'of', 'to', 'in',
  'penguasaan', 'komponen', 'inti', 'latihan', 'terstruktur', 'implementasi', 'proyek',
  'nyata', 'pemecahan', 'masalah', 'evaluasi', 'pengujian', 'akhir', 'finalisasi',
  'target', 'fondasi', 'pemetaan', 'kurikulum', 'setup', 'dasar', 'konsep', 'materi',
  'pelajari', 'praktik', 'review', 'menjadi', 'membangun', 'meluncurkan', 'mandiri',
  'utama', 'tujuan', 'menguasai', 'bulan', 'minggu',
]);

/**
 * Mengambil 2–3 kata kunci sederhana dari sebuah judul (dipakai saat PDF kosong / mode manual).
 * @param {string} title
 * @param {number} [max=3]
 * @returns {string[]}
 */
export function deriveConceptsFromTitle(title = '', max = 3) {
  const words = String(title)
    .replace(/[—–:()[\]#"'.,/\\|]+/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(
      (w) =>
        w.length >= 3 &&
        !/^\d+$/.test(w) &&
        !TITLE_STOPWORDS.has(w.toLowerCase())
    );

  const unique = [];
  for (const w of words) {
    if (!unique.some((u) => u.toLowerCase() === w.toLowerCase())) {
      unique.push(w);
    }
    if (unique.length >= max) break;
  }
  return unique;
}

/**
 * Menormalkan array langkah (boleh berisi string atau objek) menjadi
 * [{ id, text, completed }] dengan id stabil berbasis questId.
 * @param {string} questId
 * @param {Array<string | { id?: string, text?: string, completed?: boolean }>} rawSteps
 * @returns {Array<{ id: string, text: string, completed: boolean }>}
 */
export function normalizeSteps(questId, rawSteps = []) {
  if (!Array.isArray(rawSteps)) return [];
  return rawSteps
    .map((step) => (typeof step === 'string' ? { text: step } : step || {}))
    .filter((step) => step.text && String(step.text).trim())
    .slice(0, MAX_STEPS_PER_QUEST)
    .map((step, idx) => ({
      id: step.id || `${questId}-s${idx + 1}`,
      text: String(step.text).trim(),
      completed: Boolean(step.completed),
    }));
}

/**
 * Membuat template detail misi (objective + 2–3 steps + keyConcepts) secara lokal.
 *
 * @param {{
 *   questId: string,
 *   type: 'study' | 'practice' | 'review' | 'rest' | 'custom',
 *   topic?: string,
 *   title?: string,
 *   minutes?: number,
 *   concepts?: string[],
 *   measurableTarget?: string,
 *   isContinuation?: boolean,
 * }} params
 * @returns {{ objective: string, steps: Array<{id:string,text:string,completed:boolean}>, keyConcepts: string[] }}
 */
export function buildFallbackQuestDetail({
  questId,
  type = 'custom',
  topic = '',
  title = '',
  minutes = 30,
  concepts = [],
  measurableTarget = '',
  isContinuation = false,
}) {
  const safeTopic = (topic || title || 'materi hari ini').trim();
  const mins = Math.max(5, Number(minutes) || 30);
  const keyConcepts = (Array.isArray(concepts) && concepts.length > 0
    ? concepts
    : deriveConceptsFromTitle(safeTopic)
  ).slice(0, 5);
  const focus = keyConcepts.slice(0, 2).join(' & ');

  let objective = '';
  let stepTexts = [];

  switch (type) {
    case 'study':
      objective = `Memahami konsep inti "${safeTopic}"${
        focus ? ` (fokus: ${focus})` : ''
      } dan menghasilkan catatan ringkas berisi minimal 3 poin kunci.`;
      stepTexts = [
        `Pelajari materi "${safeTopic}" selama ±${Math.max(5, Math.round(mins * 0.5))} menit dan tandai bagian penting.`,
        `Tulis ringkasan 3–5 poin kunci${focus ? ` tentang ${focus}` : ''} dengan bahasamu sendiri.`,
      ];
      if (mins >= 20) {
        stepTexts.push('Buat 1 contoh sederhana / analogi untuk menguji pemahamanmu.');
      }
      break;

    case 'practice':
      objective = `Menerapkan "${safeTopic}" secara langsung dan menghasilkan 1 output latihan nyata yang selesai/berjalan.`;
      stepTexts = [
        `Siapkan lingkungan / kerangka latihan untuk "${safeTopic}" (±${Math.max(3, Math.round(mins * 0.2))} menit).`,
        `Kerjakan latihan inti${keyConcepts[0] ? ` yang mempraktikkan ${keyConcepts[0]}` : ''} sampai menghasilkan output.`,
        'Uji hasil latihan dan catat 1 kendala yang ditemui beserta solusinya.',
      ];
      break;

    case 'review':
      objective = 'Memverifikasi pemahaman sesi hari ini dan mencatat progres terukur untuk sesi berikutnya.';
      stepTexts = [
        `Jawab 3 pertanyaan uji mandiri tentang "${safeTopic}" tanpa melihat catatan.`,
        'Cocokkan jawaban dengan catatan dan tandai bagian yang belum dikuasai.',
        'Tulis 1 rencana perbaikan konkret untuk sesi berikutnya.',
      ];
      break;

    case 'rest':
      objective = 'Pemulihan energi tanpa kehilangan momentum (opsional, Daily Strike tetap aman).';
      stepTexts = [
        `Baca ulang 1 halaman catatan "${safeTopic}" (±10 menit).`,
        'Istirahat aktif: jalan kaki atau peregangan ringan.',
      ];
      break;

    default:
      objective =
        (measurableTarget || '').replace(/^Target Terukur:\s*/i, '').trim() ||
        `Menyelesaikan "${safeTopic}" sesuai target dalam ±${mins} menit.`;
      stepTexts = [
        'Siapkan bahan / alat yang dibutuhkan untuk misi ini.',
        `Kerjakan inti misi "${safeTopic}" dengan fokus penuh.`,
        'Periksa hasil akhir dan pastikan target tercapai.',
      ];
      break;
  }

  if (isContinuation) {
    stepTexts = ['Review singkat hasil sesi sebelumnya (±5 menit).', ...stepTexts];
  }

  return {
    objective,
    steps: normalizeSteps(questId, stepTexts),
    keyConcepts,
  };
}

/**
 * Memastikan sebuah quest (termasuk data lama di localStorage) selalu memiliki
 * objective, steps, dan keyConcepts agar panel detail selalu bisa dibuka.
 * @param {object} quest
 * @returns {object}
 */
export function normalizeQuest(quest) {
  if (!quest || typeof quest !== 'object') return quest;
  const id = quest.id || `quest-${Date.now()}`;
  const hasSteps = Array.isArray(quest.steps) && quest.steps.length > 0;
  const hasObjective = typeof quest.objective === 'string' && quest.objective.trim();
  const hasConcepts = Array.isArray(quest.keyConcepts) && quest.keyConcepts.length > 0;

  if (hasSteps && hasObjective && hasConcepts) {
    return { ...quest, id, steps: normalizeSteps(id, quest.steps) };
  }

  const fallback = buildFallbackQuestDetail({
    questId: id,
    type: quest.isOptional ? 'rest' : 'custom',
    title: quest.title,
    minutes: quest.estimatedMinutes,
    measurableTarget: quest.measurableTarget,
    concepts: hasConcepts ? quest.keyConcepts : [],
  });

  return {
    ...quest,
    id,
    objective: hasObjective ? quest.objective : fallback.objective,
    steps: hasSteps ? normalizeSteps(id, quest.steps) : fallback.steps,
    keyConcepts: hasConcepts ? quest.keyConcepts.slice(0, 5) : fallback.keyConcepts,
  };
}

/**
 * Deep-clone quest (termasuk steps) agar state hari berbeda tidak saling berbagi referensi.
 * @param {object} quest
 * @param {{ reset?: boolean }} [options] reset=true untuk mengosongkan status selesai
 * @returns {object}
 */
export function cloneQuest(quest, { reset = false } = {}) {
  const normalized = normalizeQuest(quest);
  return {
    ...normalized,
    completed: reset ? false : Boolean(normalized.completed),
    completedAt: reset ? null : normalized.completedAt || null,
    steps: (normalized.steps || []).map((s) => ({
      ...s,
      completed: reset ? false : Boolean(s.completed),
    })),
    keyConcepts: [...(normalized.keyConcepts || [])],
  };
}
