// Validates public/data/quiz.json and writes question-review/validation-report.md.
//   node scripts/question-upgrade/validate.mjs
// Exit code is 1 if any structural error is found (bad options/answer/ids), so it can run in CI.
import { readFileSync, writeFileSync, mkdirSync } from "fs";

const quiz = JSON.parse(readFileSync("public/data/quiz.json", "utf8"));
const REQUIRED = ["id", "question", "choices", "answer", "np", "topic", "difficulty", "rationale_correct", "rationale_wrong", "reference", "status"];
const NPS = ["NP1", "NP2", "NP3", "NP4", "NP5"];
const DIFFICULTIES = ["easy", "medium", "hard"];
const STATUSES = ["original", "ai_edited", "ai_generated", "reviewed"];
const LETTERS = ["A", "B", "C", "D"];

const all = Object.entries(quiz).flatMap(([quizId, list]) => list.map((q, i) => ({ quizId, n: i + 1, q })));
const where = ({ quizId, n, q }) => `${quizId} #${n} (${q.id || "no id"})`;
const norm = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const stemOnly = (t) => String(t || "").replace(/^\s*Situation:[\s\S]*?\n\n/, "");
const sentences = (t) => (String(t || "").match(/[^.!?]+[.!?]+(\s|$)/g) || []).length;
const pct = (n, d) => (d ? `${((n / d) * 100).toFixed(1)}%` : "–");
const tally = (list, key) => list.reduce((m, x) => { const k = key(x) ?? "(missing)"; m[k] = (m[k] || 0) + 1; return m; }, {});

const errors = [];      // structural: break the quiz
const missing = {};     // field -> count
const issues = { shortRationale: [], badRationaleWrong: [], allNone: [], badValue: [], dupOptions: [] };

const seenIds = new Map();
for (const e of all) {
  const { q } = e;
  for (const f of REQUIRED) {
    const v = q[f];
    if (v === undefined || v === null || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && !v.length)) missing[f] = (missing[f] || 0) + 1;
  }
  if (q.id) { if (seenIds.has(q.id)) errors.push(`Duplicate id ${q.id}: ${where(e)} and ${where(seenIds.get(q.id))}`); else seenIds.set(q.id, e); }
  if (!Array.isArray(q.choices) || q.choices.length !== 4) errors.push(`Not exactly 4 options: ${where(e)}`);
  else {
    if (q.choices.some((c) => typeof c !== "string" || !c.trim())) errors.push(`Empty option: ${where(e)}`);
    if (new Set(q.choices.map(norm)).size !== 4) issues.dupOptions.push(where(e));
    if (q.choices.some((c) => /^(all|none) of the (above|choices|options)\.?$/i.test(String(c).trim()))) issues.allNone.push(where(e));
  }
  if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) errors.push(`No valid correct answer (answer=${JSON.stringify(q.answer)}): ${where(e)}`);
  if (q.np !== undefined && !NPS.includes(q.np)) issues.badValue.push(`np="${q.np}": ${where(e)}`);
  if (q.difficulty !== undefined && !DIFFICULTIES.includes(q.difficulty)) issues.badValue.push(`difficulty="${q.difficulty}": ${where(e)}`);
  if (q.status !== undefined && !STATUSES.includes(q.status)) issues.badValue.push(`status="${q.status}": ${where(e)}`);
  if (q.rationale_correct !== undefined && sentences(q.rationale_correct) < 2) issues.shortRationale.push(where(e));
  if (q.rationale_wrong !== undefined) {
    const rw = q.rationale_wrong;
    const ok = Array.isArray(rw) && rw.length === 4 && rw[q.answer] === null &&
      rw.every((r, i) => i === q.answer || (typeof r === "string" && r.trim()));
    if (!ok) issues.badRationaleWrong.push(where(e));
  }
}

// ---- duplicates: exact stems, and near-duplicates by shared word trigrams ----
const exact = new Map();
all.forEach((e) => { const k = norm(stemOnly(e.q.question)); const l = exact.get(k) || []; l.push(e); exact.set(k, l); });
const exactDups = [...exact.values()].filter((l) => l.length > 1);

const grams = all.map((e) => {
  const w = norm(stemOnly(e.q.question)).split(" ");
  const s = new Set();
  for (let i = 0; i + 2 < w.length; i++) s.add(`${w[i]} ${w[i + 1]} ${w[i + 2]}`);
  return s;
});
const index = new Map();
grams.forEach((s, i) => s.forEach((g) => { const l = index.get(g) || []; l.push(i); index.set(g, l); }));
const near = [];
grams.forEach((s, i) => {
  if (s.size < 4) return;
  const shared = new Map();
  s.forEach((g) => (index.get(g) || []).forEach((j) => { if (j > i) shared.set(j, (shared.get(j) || 0) + 1); }));
  shared.forEach((n, j) => {
    const jac = n / (s.size + grams[j].size - n);
    if (jac >= 0.8 && norm(stemOnly(all[i].q.question)) !== norm(stemOnly(all[j].q.question))) near.push({ a: all[i], b: all[j], jac });
  });
});

// ---- situations with a single question ----
const sit = tally(all.filter((e) => e.q.situation_id), (e) => e.q.situation_id);
const loneSituations = Object.entries(sit).filter(([, n]) => n < 2).map(([k]) => k);

// ---- distributions ----
const dist = (list) => {
  const c = [0, 0, 0, 0];
  list.forEach((e) => { if (Number.isInteger(e.q.answer) && e.q.answer >= 0 && e.q.answer < 4) c[e.q.answer]++; });
  return LETTERS.map((L, i) => `${L} ${pct(c[i], list.length)}`).join(" · ");
};
const perNp = NPS.concat(["(missing)"]).map((np) => ({ np, list: all.filter((e) => (e.q.np ?? "(missing)") === np) })).filter((x) => x.list.length);

// ---- report ----
const table = (obj) => ["| Value | Count |", "|---|---|", ...Object.entries(obj).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k} | ${v} (${pct(v, all.length)}) |`)].join("\n");
const listOrNone = (arr, limit = 200) => (arr.length ? arr.slice(0, limit).map((x) => `- ${x}`).join("\n") + (arr.length > limit ? `\n- …and ${arr.length - limit} more` : "") : "None.");

const report = [
  "# Question bank validation report",
  "",
  `Generated ${new Date().toISOString()} from public/data/quiz.json.`,
  "",
  `**${all.length} questions** in ${Object.keys(quiz).length} sets. Structural errors: **${errors.length}**.`,
  "",
  "## Structural errors (break the quiz)",
  listOrNone(errors),
  "",
  "## Missing fields",
  REQUIRED.map((f) => `- ${f}: ${missing[f] || 0} missing`).join("\n"),
  "",
  "## Counts",
  "### Per NP", table(tally(all, (e) => e.q.np)),
  "### Per difficulty", table(tally(all, (e) => e.q.difficulty)),
  "### Per status", table(tally(all, (e) => e.q.status)),
  "",
  "## Correct-answer distribution",
  `- Overall: ${dist(all)}`,
  ...perNp.map(({ np, list }) => `- ${np} (${list.length}): ${dist(list)}`),
  "",
  `## Exact duplicate questions (${exactDups.length})`,
  listOrNone(exactDups.map((l) => l.map(where).join("  ↔  "))),
  "",
  `## Near-duplicate questions (${near.length}, ≥80% similar wording)`,
  listOrNone(near.map(({ a, b, jac }) => `${(jac * 100).toFixed(0)}%: ${where(a)} ↔ ${where(b)}`)),
  "",
  `## Short rationale_correct (under 2 sentences): ${issues.shortRationale.length}`,
  listOrNone(issues.shortRationale),
  "",
  `## rationale_wrong not one entry per wrong option: ${issues.badRationaleWrong.length}`,
  listOrNone(issues.badRationaleWrong),
  "",
  `## Options that repeat each other: ${issues.dupOptions.length}`,
  listOrNone(issues.dupOptions),
  "",
  `## "All of the above" / "None of the above" options: ${issues.allNone.length}`,
  listOrNone(issues.allNone),
  "",
  `## Invalid np / difficulty / status values: ${issues.badValue.length}`,
  listOrNone(issues.badValue),
  "",
  `## Situation sets with only one question: ${loneSituations.length}`,
  listOrNone(loneSituations),
  "",
].join("\n");

mkdirSync("question-review", { recursive: true });
writeFileSync("question-review/validation-report.md", report);

console.log(`${all.length} questions · structural errors ${errors.length} · exact dups ${exactDups.length} · near dups ${near.length}`);
console.log("missing:", JSON.stringify(missing));
console.log("status:", JSON.stringify(tally(all, (e) => e.q.status)), "| np:", JSON.stringify(tally(all, (e) => e.q.np)));
console.log("answers overall:", dist(all));
console.log(`short rationales ${issues.shortRationale.length} · bad rationale_wrong ${issues.badRationaleWrong.length} · all/none options ${issues.allNone.length} · repeated options ${issues.dupOptions.length}`);
console.log("Full report: question-review/validation-report.md");
process.exit(errors.length ? 1 : 0);
