// Applies one Part A batch of rationale/tag edits to public/data/quiz.json.
//   node scripts/question-upgrade/apply-batch.mjs question-review/batches/A-001.json [--write]
//
// A batch file is a list of { id, np, topic, integrated?, difficulty, rationale_correct,
// rationale_wrong, reference, question?, choices? }. The answer key is never changed here:
// questions with a doubtful key are left as they are and listed in question-review/flagged.md.
// Every entry is checked before anything is written; the before/after snapshot goes to
// question-review/batches/<name>.before-after.md.
import { readFileSync, writeFileSync, existsSync } from "fs";
import { basename } from "path";

const [file] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const WRITE = process.argv.includes("--write");
if (!file) { console.error("Usage: node scripts/question-upgrade/apply-batch.mjs <batch.json> [--write]"); process.exit(1); }
if (!existsSync("backups/2026-11-26-before-question-upgrade/quiz.json")) { console.error("Backup not found. Refusing to run."); process.exit(1); }

const QUIZ = "public/data/quiz.json";
const quiz = JSON.parse(readFileSync(QUIZ, "utf8"));
const batch = JSON.parse(readFileSync(file, "utf8"));
const NPS = ["NP1", "NP2", "NP3", "NP4", "NP5"];
const DIFF = ["easy", "medium", "hard"];
const INTEGRATED = ["fundamentals", "pharmacology", "leadership", "ethics-law"];
const sentences = (t) => (String(t).match(/[^.!?]+[.!?]+(\s|$)/g) || []).length;

const located = new Map();
for (const [quizId, list] of Object.entries(quiz)) list.forEach((q, i) => located.set(q.id, { quizId, i, q }));

const problems = [];
for (const e of batch) {
  const loc = located.get(e.id);
  if (!loc) { problems.push(`${e.id}: not found`); continue; }
  const q = loc.q;
  const choices = e.choices || q.choices;
  if (!Array.isArray(choices) || choices.length !== 4 || choices.some((c) => !String(c).trim())) problems.push(`${e.id}: needs exactly 4 non-empty options`);
  if (!NPS.includes(e.np)) problems.push(`${e.id}: np "${e.np}"`);
  if (!DIFF.includes(e.difficulty)) problems.push(`${e.id}: difficulty "${e.difficulty}"`);
  if (!e.topic || !String(e.topic).trim()) problems.push(`${e.id}: topic missing`);
  if (!e.reference || !String(e.reference).trim()) problems.push(`${e.id}: reference missing`);
  if (e.integrated && (!Array.isArray(e.integrated) || e.integrated.some((t) => !INTEGRATED.includes(t)))) problems.push(`${e.id}: integrated ${JSON.stringify(e.integrated)}`);
  const n = sentences(e.rationale_correct || "");
  if (n < 2 || n > 4) problems.push(`${e.id}: rationale_correct has ${n} sentences (want 2–4)`);
  const rw = e.rationale_wrong;
  if (!Array.isArray(rw) || rw.length !== 4 || rw[q.answer] !== null || rw.some((r, i) => i !== q.answer && !(typeof r === "string" && r.trim())))
    problems.push(`${e.id}: rationale_wrong must have 4 entries with null at the answer (index ${q.answer})`);
  if (e.choices && e.choices.some((c, i) => i === q.answer && c.trim().toLowerCase() !== q.choices[i].trim().toLowerCase() && !e.allowAnswerTextEdit))
    problems.push(`${e.id}: wording of the correct option changed; set allowAnswerTextEdit after checking it means the same`);
}
if (problems.length) { console.error("Batch rejected:\n- " + problems.join("\n- ")); process.exit(1); }

const snapshots = [];
for (const e of batch) {
  const { quizId, i, q } = located.get(e.id);
  const before = JSON.parse(JSON.stringify(q));
  const next = {
    id: q.id,
    question: e.question ?? q.question,
    choices: e.choices ?? q.choices,
    answer: q.answer,
    explanation: q.explanation,
    np: e.np,
    topic: e.topic,
    ...(e.integrated?.length ? { integrated: e.integrated } : {}),
    difficulty: e.difficulty,
    rationale_correct: e.rationale_correct.trim(),
    rationale_wrong: e.rationale_wrong.map((r) => (r === null ? null : r.trim())),
    reference: e.reference,
    // Questions the AI wrote stay "ai_generated"; edited originals become "ai_edited".
    status: q.status === "ai_generated" || q.status === "reviewed" ? q.status : "ai_edited",
    ...(q.situation_id ? { situation_id: q.situation_id } : {}),
  };
  quiz[quizId][i] = next;
  snapshots.push({ quizId, n: i + 1, before, after: next });
}

const L = ["A", "B", "C", "D"];
const md = [
  `# ${basename(file, ".json")}: before and after`,
  "",
  ...snapshots.flatMap(({ quizId, n, before, after }) => [
    `## ${quizId} #${n} (${after.id})`,
    "",
    `**${after.np} · ${after.topic} · ${after.difficulty}** · reference: ${after.reference}${after.integrated ? ` · integrated: ${after.integrated.join(", ")}` : ""}`,
    "",
    ...(before.question !== after.question ? ["Question before:", "", "> " + before.question.replace(/\n/g, "\n> "), "", "Question after:", "", "> " + after.question.replace(/\n/g, "\n> "), ""] : ["> " + after.question.replace(/\n/g, "\n> "), ""]),
    ...after.choices.map((c, i) => `${L[i]}. ${c}${i === after.answer ? " ✔" : ""}${before.choices[i] !== c ? `  _(was: ${before.choices[i]})_` : ""}`),
    "",
    "**Before (explanation):**", "", before.explanation.replace(/\*\*/g, ""), "",
    "**After (rationale_correct):**", "", after.rationale_correct, "",
    "**After (rationale_wrong):**", "",
    ...after.rationale_wrong.map((r, i) => (r ? `- ${L[i]}: ${r}` : null)).filter(Boolean),
    "",
  ]),
].join("\n");

if (!WRITE) { console.log(`Batch OK: ${batch.length} questions. Dry run; add --write to apply.`); process.exit(0); }
writeFileSync(QUIZ, JSON.stringify(quiz, null, 2) + "\n");
writeFileSync(file.replace(/\.json$/, ".before-after.md"), md);
console.log(`Applied ${batch.length} questions. Before/after: ${file.replace(/\.json$/, ".before-after.md")}`);
