"use strict";

// ─── Stopwords (Indonesia + Inggris) ────────────────────────────────
const STOPWORDS = new Set([
  "dan","yang","di","ke","dari","ini","itu","dengan","untuk","pada",
  "adalah","atau","juga","sudah","bisa","ada","akan","ini","itu","kami",
  "kamu","anda","mereka","kita","saya","dia","apa","bagaimana","mengapa",
  "the","a","an","in","of","to","for","and","or","is","are","was","it",
  "be","this","that","with","as","at","by","on","not","but","from",
]);

/**
 * Tokenisasi teks menjadi array kata (huruf kecil, hilangkan stopword)
 * @param {string} text
 * @returns {string[]}
 */
function tokenize(text) {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

/**
 * Hitung Term Frequency: { kata: frekuensi/total }
 * @param {string[]} tokens
 * @returns {Object}
 */
function calcTF(tokens) {
  if (!tokens.length) return {};
  const freq = {};
  tokens.forEach((t) => (freq[t] = (freq[t] || 0) + 1));
  const total = tokens.length;
  const tf = {};
  for (const [t, cnt] of Object.entries(freq)) {
    tf[t] = cnt / total;
  }
  return tf;
}

/**
 * Hitung Inverse Document Frequency dari kumpulan dokumen (token arrays)
 * Pakai smoothed IDF: log((N+1)/(df+1)) + 1
 * @param {string[][]} tokenizedDocs
 * @returns {Object}
 */
function calcIDF(tokenizedDocs) {
  const N = tokenizedDocs.length;
  const df = {};
  for (const doc of tokenizedDocs) {
    for (const term of new Set(doc)) {
      df[term] = (df[term] || 0) + 1;
    }
  }
  const idf = {};
  for (const [term, count] of Object.entries(df)) {
    idf[term] = Math.log((N + 1) / (count + 1)) + 1;
  }
  return idf;
}

/**
 * Hitung vektor TF-IDF: { kata: tf*idf }
 * @param {Object} tf
 * @param {Object} idf
 * @returns {Object}
 */
function calcTFIDF(tf, idf) {
  const vec = {};
  for (const [term, tfScore] of Object.entries(tf)) {
    if (idf[term]) vec[term] = tfScore * idf[term];
  }
  return vec;
}

/**
 * Cosine similarity antara dua vektor sparse (object {key: value})
 * @param {Object} vecA
 * @param {Object} vecB
 * @returns {number} 0..1
 */
function cosine(vecA, vecB) {
  let dot = 0, magA = 0, magB = 0;
  for (const [key, val] of Object.entries(vecA)) {
    dot  += val * (vecB[key] || 0);
    magA += val * val;
  }
  for (const val of Object.values(vecB)) {
    magB += val * val;
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom > 0 ? dot / denom : 0;
}

/**
 * Normalisasi array skor ke [0, 1] dengan min-max
 * @param {Array<{content_id, score}>} items
 * @returns {Array<{content_id, score}>}
 */
function normalize(items) {
  if (!items.length) return [];
  const max = Math.max(...items.map((i) => i.score));
  const min = Math.min(...items.map((i) => i.score));
  const range = max - min || 1;
  return items.map((i) => ({
    content_id: i.content_id,
    score: Math.round(((i.score - min) / range) * 10000) / 10000,
  }));
}

module.exports = { tokenize, calcTF, calcIDF, calcTFIDF, cosine, normalize };
