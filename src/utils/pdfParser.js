/**
 * Client-side PDF Text Extractor using pdfjs-dist
 * Extracts text from uploaded .pdf files in the browser, detects empty/diagram-only PDFs,
 * and derives candidate learning topics for milestones.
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

/**
 * Extracts text and metadata from a PDF File object in the browser.
 * Never throws on scanned/diagram PDFs; instead returns isEmptyOrMinimal = true for safe fallback.
 *
 * @param {File} file
 * @returns {Promise<{
 *   fileName: string,
 *   pageCount: number,
 *   text: string,
 *   wordCount: number,
 *   isEmptyOrMinimal: boolean,
 *   extractedTopics: string[],
 *   warningMessage: string | null
 * }>}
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

    return {
      fileName: file.name,
      pageCount,
      text: fullText,
      wordCount,
      isEmptyOrMinimal,
      extractedTopics,
      warningMessage: isEmptyOrMinimal
        ? 'Teks PDF kosong atau sangat sedikit (kemungkinan berupa scan gambar/diagram). Mode Fallback Aman diaktifkan: kamu tetap bisa mengedit Anak Tangga (Milestones) secara manual.'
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

  // Split by common sentence or bullet boundaries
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

  // Fallback chunking by words if text is one continuous paragraph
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
