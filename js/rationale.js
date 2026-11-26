/* ============================================================
   Question rationales
   ------------------------------------------------------------
   Questions may carry the reviewed two-part rationale
   (rationale_correct + rationale_wrong, one entry per choice with
   null at the correct one) or only the original `explanation`.
   Every page formats them through here so they read the same.
   Pure: no DOM, safe to import at build time.
   ============================================================ */

export const LETTERS = ["A", "B", "C", "D"];

export function hasStructuredRationale(q) {
  return !!(q && typeof q.rationale_correct === "string" && q.rationale_correct.trim());
}

/** The "why other options are wrong" lines, e.g. "B. Pulse over 100: why it is wrong." */
export function wrongOptionLines(q) {
  if (!Array.isArray(q?.rationale_wrong)) return [];
  return q.rationale_wrong
    .map((reason, i) => (reason && i !== q.answer && q.choices?.[i]
      ? `${LETTERS[i]}. ${q.choices[i]}: ${reason}`
      : null))
    .filter(Boolean);
}

/** Plain-text rationale for display (quiz feedback, Review Mistakes, saved mistakes). */
export function formatRationale(q) {
  if (!q) return "";
  if (!hasStructuredRationale(q)) return typeof q.explanation === "string" ? q.explanation : "";
  const lines = wrongOptionLines(q);
  return lines.length
    ? `${q.rationale_correct.trim()}\n\nWhy the other options are wrong:\n${lines.map((l) => `- ${l}`).join("\n")}`
    : q.rationale_correct.trim();
}

/** Short rationale for flashcards and the landing page quiz: the "why it's right" part only. */
export function shortRationale(q) {
  return hasStructuredRationale(q) ? q.rationale_correct.trim() : "";
}
