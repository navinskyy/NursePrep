// Merges an export from admin-review.html into public/data/quiz.json.
//   node scripts/question-upgrade/apply-reviews.mjs path/to/question-reviews-YYYY-MM-DD.json
// Sets status "reviewed" on each listed question and appends reviewer notes to
// question-review/review-notes.md. Unknown ids are reported, not guessed.
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, existsSync } from "fs";

const file = process.argv[2];
if (!file) { console.error("Usage: node scripts/question-upgrade/apply-reviews.mjs <export.json>"); process.exit(1); }

const QUIZ = "public/data/quiz.json";
const quiz = JSON.parse(readFileSync(QUIZ, "utf8"));
const { reviews = [] } = JSON.parse(readFileSync(file, "utf8"));

const byId = new Map(Object.values(quiz).flat().map((q) => [q.id, q]));
let applied = 0;
const unknown = [];
const notes = [];
for (const r of reviews) {
  const q = byId.get(r.id);
  if (!q) { unknown.push(r.id); continue; }
  if (q.status !== "reviewed") { q.status = "reviewed"; applied++; }
  if (r.note) notes.push(`- ${r.id} (${r.reviewerName || "reviewer"}, ${r.reviewedAt || ""}): ${r.note}`);
}

writeFileSync(QUIZ, JSON.stringify(quiz, null, 2) + "\n");
if (notes.length) {
  mkdirSync("question-review", { recursive: true });
  const path = "question-review/review-notes.md";
  if (!existsSync(path)) writeFileSync(path, "# Reviewer notes\n\n");
  appendFileSync(path, `\n## Imported ${new Date().toISOString().slice(0, 10)} from ${file}\n\n${notes.join("\n")}\n`);
}
console.log(`Marked ${applied} question(s) reviewed (${reviews.length} in export).`);
if (unknown.length) console.log(`Not found in quiz.json (edited or removed?): ${unknown.join(", ")}`);
