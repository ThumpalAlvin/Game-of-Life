/**
 * Client-side PDF Text Extractor using pdfjs-dist
 * Extracts text, candidate milestone topics, and technical keyConcepts from uploaded .pdf files.
 */

let pdfjsLibPromise = null;

async function getPdfJs() {
  if (window.pdfjsLib) {
    return window.pdfjsLib;
  }
  if (!pdfjsLibPromise) {
    pdfjsLibPromise = import('pdfjs-dist').then((lib) => {
      const pdfjs = lib.default || lib;
      if (pdfjs.GlobalWorkerOptions && !pdfjs.GlobalWorkerOptions.workerSrc) {
        pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version || '4.8.69'}/pdf.worker.min.mjs`;
      }
      return pdfjs;
    });
  }
  return pdfjsLibPromise;
}

const STOPWORDS = new Set([
  'yang', 'dan', 'atau', 'untuk', 'dengan', 'dari', 'pada', 'dalam', 'adalah',
  'akan', 'dapat', 'sebagai', 'oleh', 'tidak', 'ini', 'itu', 'juga', 'serta',
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'are', 'was', 'were',
  'have', 'has', 'had', 'not', 'but', 'you', 'all', 'can', 'her', 'his', 'one',
  'our', 'out', 'day', 'get', 'use', 'how', 'new', 'now', 'way', 'may', 'bab',
  'modul', 'halaman', 'bagian', 'tahap', 'minggu', 'chapter', 'module', 'page',
]);

/**
 * Extracts technical keywords / key concepts from raw PDF text.
 * @param {string} rawText
 * @param {number} [maxConcepts=24]
 * @returns {string[]}
 */
export function extractKeyConceptsFromText(rawText, maxConcepts = 24) {
  if (!rawText || rawText.trim().length < 20) {
    return [];
  }

  const tokens = rawText
    .replace(/[^a-zA-Z0-9+#._/-]+/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[._/-]+|[._/-]+$/g, '').trim())
    .filter(
      (t) =>
        t.length >= 4 &&
        t.length <= 28 &&
        !/^\d+$/.test(t) &&
        !STOPWORDS.has(t.toLowerCase())
    );

  const freq = new Map();
  const displayForm = new Map();
  for (const token of tokens) {
    const lower = token.toLowerCase();
    freq.set(lower, (freq.get(lower) || 0) + 1);
    if (!displayForm.has(lower)) {
      displayForm.set(lower, token);
    }
  }

  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxConcepts)
    .map(([lower]) => displayForm.get(lower));
}

/**
 * Extracts text and metadata from a PDF File object in the browser.
 * Never throws on scanned/diagram PDFs; instead returns isEmptyOrMinimal = true for safe fallback.
 */
export async function extractPdfTextFromFile(file) {
  if (!file) {
    throw new Error('File PDF tidak ditemukan.');
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdfjs = await getPdfJs();
    const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
    const pdfDocument = await loadingTask.promise;
    const pageCount = pdfDocument.numPages || 0;

    const pageTexts = [];
    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      const page = await pdfDocument.getPage(pageNum);
      const textContent = await page.getTextContent();
      const strings = (textContent.items || [])
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean);
      pageTexts.push(strings.join(' '));
    }

    const fullText = pageTexts
      .join('\n')
      .replace(/\s+/g, ' ')
      .trim();

    const words = fullText ? fullText.split(/\s+/).filter(Boolean) : [];
    const wordCount = words.length;
    const isEmptyOrMinimal = wordCount < 25;

    const extractedTopics = extractCandidateTopics(fullText);
    const extractedConcepts = extractKeyConceptsFromText(fullText);

    return {
      fileName: file.name,
      pageCount,
      text: fullText,
      wordCount,
      isEmptyOrMinimal,
      extractedTopics,
      extractedConcepts,
      warningMessage: isEmptyOrMinimal
        ? 'Teks PDF kosong atau sangat sedikit (kemungkinan berupa scan gambar/diagram). Mode Fallback Aman diaktifkan: template objective & steps tetap dibuat otomatis.'
        : null,
    };
  } catch (error) {
    console.warn('PDF extraction fallback triggered:', error);
    return {
      fileName: file.name,
      pageCount: 1,
      text: '',
      wordCount: 0,
      isEmptyOrMinimal: true,
      extractedTopics: [],
      extractedConcepts: [],
      warningMessage:
        'Tidak dapat membaca teks dari PDF ini (file terenkripsi atau berupa gambar/diagram). Mode Fallback Aman diaktifkan secara otomatis.',
    };
  }
}

/**
 * Extracts up to 6 candidate topics/headings from raw PDF text to seed initial milestones.
 * @param {string} rawText
 * @returns {string[]}
 */
export function extractCandidateTopics(rawText) {
  if (!rawText || rawText.trim().length < 25) {
    return [];
  }

  const segments = rawText
    .split(/(?:[\r\n]+|[•●▪]|(?:\b(?:Bab|Chapter|Modul|Module|Bagian|Tahap|Minggu|Week)\s+\d+[:.-]?))/i)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12 && s.length <= 110);

  const uniqueTopics = [];
  for (const seg of segments) {
    const cleaned = seg.replace(/^[-–—0-9.)+\s]+/, '').trim();
    if (
      cleaned.length >= 10 &&
      !uniqueTopics.some((t) => t.toLowerCase() === cleaned.toLowerCase())
    ) {
      uniqueTopics.push(cleaned);
    }
    if (uniqueTopics.length >= 5) break;
  }

  if (uniqueTopics.length >= 2) {
    return uniqueTopics;
  }

  const words = rawText.split(/\s+/).filter(Boolean);
  if (words.length < 30) return [];

  const chunkCount = Math.min(4, Math.max(2, Math.floor(words.length / 80)));
  const chunkSize = Math.floor(words.length / chunkCount);
  const topics = [];

  for (let i = 0; i < chunkCount; i++) {
    const slice = words.slice(i * chunkSize, i * chunkSize + 8).join(' ');
    topics.push(`Pemahaman & Praktik: ${slice}...`);
  }

  return topics;
}
