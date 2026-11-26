/* ============================================================
   Landing page data, built from the question bank at build time
   ------------------------------------------------------------
   Produces /data/landing.json: bank totals, per-NP question and
   flashcard counts, and a small pool of questions for the
   try-it-free quiz. The landing page loads this (tens of KB)
   instead of the full quiz.json. Used by the Vite plugin in
   vite.config.js; pure, no browser APIs.
   ============================================================ */
import { buildOfficialBank, allSubjectsDeck, trimExplanation } from "./flashcardBank.js";
import { NP_TESTS } from "./siteConfig.js";
import { hasStructuredRationale, shortRationale } from "./rationale.js";

const POOL_GENERAL = 60;   // random questions from the whole bank
const POOL_PER_NP = 8;     // extra questions per NP for the "sample question" links
const MAX_STEM = 420;

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function usable(q) {
  return q && typeof q.question === "string" && q.question.length <= MAX_STEM &&
    Array.isArray(q.choices) && q.choices.length === 4 && q.choices.every((c) => typeof c === "string" && c.trim()) &&
    Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4 &&
    (hasStructuredRationale(q) || (typeof q.explanation === "string" && q.explanation.trim()));
}

function toPoolItem(q, np) {
  const answerText = q.choices[q.answer];
  return {
    np: np || null,
    question: q.question.trim(),
    choices: q.choices.map((c) => c.trim().replace(/^[A-Da-d][.)]\s+/, "")),
    answer: q.answer,
    rationale: shortRationale(q) || trimExplanation(q.explanation, answerText) || q.explanation.replace(/\*\*/g, "").trim(),
  };
}

export function buildLandingData(quiz, catalog, handwritten) {
  const all = Object.entries(quiz).flatMap(([quizId, list]) => (Array.isArray(list) ? list : []).map((q) => ({ quizId, q })));
  const withRationale = all.filter(({ q }) => hasStructuredRationale(q) || (typeof q.explanation === "string" && q.explanation.trim())).length;

  const { subjects } = buildOfficialBank(quiz, catalog, handwritten);
  const flashcards = allSubjectsDeck(subjects).cards;

  // A question's own `np` tag ("NP1"…"NP5") wins; untagged questions fall back to
  // the set-level draft mapping in siteConfig.js.
  const npOfSet = new Map();
  NP_TESTS.forEach((np) => np.quizIds.forEach((id) => npOfSet.set(id, np.id)));
  const npOf = (quizId, q) => (q && typeof q.np === "string" ? q.np.toLowerCase() : npOfSet.get(quizId));
  const npById = new Map(all.map(({ quizId, q }) => [q.id, npOf(quizId, q)]));

  const np = NP_TESTS.map((t) => {
    const questions = all.filter(({ quizId, q }) => npOf(quizId, q) === t.id).length;
    const cards = flashcards.filter((c) => c.source && (npById.get(c.id) || npOfSet.get(c.source.quizId)) === t.id).length;
    return { id: t.id, label: t.label, title: t.title, questions, flashcards: cards };
  });

  const candidates = all.filter(({ q }) => usable(q));
  const pool = shuffle(candidates).slice(0, POOL_GENERAL).map(({ quizId, q }) => toPoolItem(q, npOf(quizId, q)));
  NP_TESTS.forEach((t) => {
    const ofNp = candidates.filter(({ quizId, q }) => npOf(quizId, q) === t.id);
    shuffle(ofNp).slice(0, POOL_PER_NP).forEach(({ q }) => pool.push(toPoolItem(q, t.id)));
  });

  return {
    generatedAt: new Date().toISOString(),
    totals: {
      questions: all.length,
      flashcards: flashcards.length,
      rationalePercent: all.length ? Math.floor((withRationale / all.length) * 100) : 0,
    },
    np,
    pool,
  };
}
