// One-time migration of public/data/quiz.json to the reviewed-question format.
//   node scripts/question-upgrade/migrate.mjs            (dry run: report only)
//   node scripts/question-upgrade/migrate.mjs --write    (write the files)
//
// - id: the hash each question's flashcard progress is already stored under,
//   so progress and bookmarks survive later wording edits.
// - status: "ai_generated" for questions written by the AI assistant (identified from
//   git history: commits fbc2f59 and 5146571), "original" for everything else.
// - situation_id: shared by questions that open with the same "Situation: ..." text.
// - Exact duplicates (same question and same answer) are removed, keeping the copy in
//   the most specific subject set. Same question with a different answer is NOT removed;
//   it is listed in question-review/flagged.md.
// Back up first: backups/2026-11-26-before-question-upgrade/.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { execSync } from "child_process";
import { legacyCardId } from "../../js/flashcardBank.js";

const WRITE = process.argv.includes("--write");
const QUIZ = "public/data/quiz.json";
const CATALOG = "public/data/quiz-catalog.json";
const REVIEW_DIR = "question-review";

if (!existsSync("backups/2026-11-26-before-question-upgrade/quiz.json")) {
  console.error("Backup not found. Refusing to run.");
  process.exit(1);
}

const quiz = JSON.parse(readFileSync(QUIZ, "utf8"));
const catalog = JSON.parse(readFileSync(CATALOG, "utf8"));
const norm = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// ---- which questions the AI assistant wrote ----
const AI_SETS = /^(psych-part-\d|pharma-part-\d|leadership-part-\d|pnle-exam-[12])$/;
const PARTLY_AI_SETS = /^(community-\d|maternal-maternalHealth|maternal-pediatric)$/;
const beforeFill = JSON.parse(execSync("git show fbc2f59~1:public/data/quiz.json", { maxBuffer: 64 * 1024 * 1024 }).toString("utf8"));
const preexisting = new Set(Object.values(beforeFill).flat().map((x) => norm(x.question)));
const statusFor = (quizId, q) => {
  if (AI_SETS.test(quizId)) return "ai_generated";
  if (PARTLY_AI_SETS.test(quizId) && !preexisting.has(norm(q.question))) return "ai_generated";
  return "original";
};

// ---- set order: catalog order first, then anything uncatalogued ----
const categoryOf = new Map();
const order = [];
for (const c of catalog.categories) for (const z of c.quizzes) { categoryOf.set(z.quizId, c.id); order.push(z.quizId); }
for (const k of Object.keys(quiz)) if (!order.includes(k)) order.push(k);
// Lower = preferred home for a duplicate: subject sets over mixed PNLE sets over uncatalogued ones.
const rank = (quizId) => {
  const c = categoryOf.get(quizId);
  if (!c) return 3;
  if (c === "pnleSets" || c === "allTopics") return 2;
  return 1;
};

// ---- stamp ids, status, situation_id ----
const entries = [];
const sitIds = new Map();
for (const quizId of order) {
  (quiz[quizId] || []).forEach((q, index) => {
    const id = legacyCardId(q);
    const m = /^\s*Situation:\s*([\s\S]*?)\n\n/.exec(q.question);
    let situation_id;
    if (m) {
      const key = `${quizId}|${norm(m[1])}`;
      if (!sitIds.has(key)) {
        const n = [...sitIds.keys()].filter((k) => k.startsWith(`${quizId}|`)).length + 1;
        sitIds.set(key, `sit-${quizId}-${String(n).padStart(2, "0")}`);
      }
      situation_id = sitIds.get(key);
    }
    const out = { id, question: q.question, choices: q.choices, answer: q.answer, explanation: q.explanation, status: statusFor(quizId, q) };
    if (situation_id) out.situation_id = situation_id;
    entries.push({ quizId, index, q: out });
  });
}

// ---- duplicates ----
const byId = new Map();
entries.forEach((e) => { const list = byId.get(e.q.id) || []; list.push(e); byId.set(e.q.id, list); });
const removed = [];
for (const list of byId.values()) {
  if (list.length < 2) continue;
  const keep = [...list].sort((a, b) => rank(a.quizId) - rank(b.quizId) || order.indexOf(a.quizId) - order.indexOf(b.quizId) || a.index - b.index)[0];
  list.forEach((e) => { if (e !== keep) { e.remove = true; removed.push({ e, keep }); } });
}

const byStem = new Map();
entries.filter((e) => !e.remove).forEach((e) => {
  const k = norm(e.q.question); const list = byStem.get(k) || []; list.push(e); byStem.set(k, list);
});
const conflicts = [...byStem.values()].filter((l) => l.length > 1);

// ---- build output ----
const out = {};
for (const quizId of Object.keys(quiz)) out[quizId] = [];
entries.filter((e) => !e.remove).forEach((e) => out[e.quizId].push(e.q));
const ids = Object.values(out).flat().map((q) => q.id);
if (new Set(ids).size !== ids.length) { console.error("Duplicate ids remain; aborting."); process.exit(1); }

const counts = { total: ids.length, removed: removed.length, conflicts: conflicts.length };
const statusCount = Object.values(out).flat().reduce((m, q) => (m[q.status] = (m[q.status] || 0) + 1, m), {});
console.log(JSON.stringify({ ...counts, statusCount, situations: sitIds.size }, null, 2));

if (!WRITE) { console.log("Dry run. Re-run with --write to apply."); process.exit(0); }

writeFileSync(QUIZ, JSON.stringify(out, null, 2) + "\n");
for (const c of catalog.categories) for (const z of c.quizzes) if (out[z.quizId]) z.itemCount = out[z.quizId].length;
writeFileSync(CATALOG, JSON.stringify(catalog, null, 2) + "\n");

mkdirSync(REVIEW_DIR, { recursive: true });
const short = (t) => t.replace(/\s+/g, " ").slice(0, 140);
writeFileSync(`${REVIEW_DIR}/removed-duplicates.md`, [
  "# Removed duplicate questions",
  "",
  "Exact duplicates (same question and same correct answer). One copy was kept, preferring the subject-specific set.",
  "",
  "| Removed from | Kept in | Question |",
  "|---|---|---|",
  ...removed.map(({ e, keep }) => `| ${e.quizId} #${e.index + 1} | ${keep.quizId} #${keep.index + 1} | ${short(e.q.question).replace(/\|/g, "\\|")} |`),
  "",
].join("\n"));

const flaggedPath = `${REVIEW_DIR}/flagged.md`;
const flagged = existsSync(flaggedPath) ? readFileSync(flaggedPath, "utf8") : "# Flagged questions\n\nQuestions to review with an RN. Nothing listed here was changed.\n";
writeFileSync(flaggedPath, flagged + [
  "",
  "## Same question, different answer keys (found during migration)",
  "",
  ...conflicts.map((l) => `- **${short(l[0].q.question)}**\n${l.map((e) => `  - ${e.quizId} (id ${e.q.id}): answer = "${e.q.choices[e.q.answer]}"`).join("\n")}\n  - Reason: the same stem has different keys. Usually the options differ; check that each version's key fits its own options.`),
  "",
].join("\n"));
console.log(`Wrote ${QUIZ}, ${CATALOG}, ${REVIEW_DIR}/removed-duplicates.md and ${flaggedPath}.`);
