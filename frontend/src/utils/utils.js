/**
 * utils.js — shared helpers untuk algoritma client-side (useMemo)
 *
 * Dibuat lebih ringan dari versi backend karena berjalan di thread
 * utama browser. Tidak ada TF-IDF penuh — pakai keyword overlap
 * agar tidak blocking render.
 */

const STOPWORDS = new Set([
  "dan","yang","di","ke","dari","ini","itu","dengan","untuk","pada",
  "adalah","atau","juga","sudah","bisa","ada","akan","kami","kamu",
  "the","a","an","in","of","to","for","and","or","is","are","it",
]);

/** Tokenisasi sederhana — split & lowercase */
export function tokenize(text = "") {
  return text
    .toLowerCase()
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

/**
 * Jaccard similarity antara dua set kata
 * Lebih ringan dari cosine TF-IDF untuk client-side
 */
export function jaccardSimilarity(tokensA, tokensB) {
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  const intersection = [...setA].filter((w) => setB.has(w)).length;
  const union = new Set([...setA, ...setB]).size;
  return union > 0 ? intersection / union : 0;
}

/** Normalisasi skor array ke [0, 1] */
export function normalize(items) {
  if (!items.length) return items;
  const max = Math.max(...items.map((i) => i.score), 0.0001);
  return items.map((i) => ({ ...i, score: Math.round((i.score / max) * 10000) / 10000 }));
}
