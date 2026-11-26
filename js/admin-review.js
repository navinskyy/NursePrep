/* ============================================================
   NursePrep — admin question review
   ------------------------------------------------------------
   Lists questions from quiz.json by status, NP and set.
   "Mark as reviewed" writes questionReviews/{questionId} in
   Firestore (admins only, see firestore.rules). "Export reviews"
   downloads them for scripts/question-upgrade/apply-reviews.mjs,
   which sets status "reviewed" in quiz.json.
   ============================================================ */
import { auth, db } from "../firebase/firebase.js";
import { onAuthStateChanged } from "firebase/auth";
import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc } from "firebase/firestore";
import { LETTERS } from "./rationale.js";

const PAGE_SIZE = 20;
const $ = (id) => document.getElementById(id);
const state = { items: [], reviews: new Map(), page: 0, user: null };

function effectiveStatus(item) {
  return state.reviews.has(item.q.id) ? "reviewed" : item.q.status || "original";
}

function filtered() {
  const status = $("fStatus").value;
  const np = $("fNp").value;
  const set = $("fSet").value;
  const term = $("fSearch").value.trim().toLowerCase();
  return state.items.filter((item) => {
    const s = effectiveStatus(item);
    if (status === "needs" && !(s === "ai_generated" || s === "ai_edited")) return false;
    if (status !== "needs" && status !== "all" && s !== status) return false;
    if (np === "none" && item.q.np) return false;
    if (np && np !== "none" && item.q.np !== np) return false;
    if (set && item.quizId !== set) return false;
    if (term && !`${item.q.question} ${item.q.topic || ""} ${item.q.id}`.toLowerCase().includes(term)) return false;
    return true;
  });
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderItem(item) {
  const { q } = item;
  const status = effectiveStatus(item);
  const li = el("li", "ra-item");

  const meta = el("p", "ra-meta");
  meta.append(
    el("span", `ra-chip is-${status}`, status.replace("_", "-")),
    el("span", "", `${item.title} #${item.n}`),
    el("span", "", q.np ? `${q.np}${q.topic ? ` · ${q.topic}` : ""}` : "NP not tagged"),
    el("span", "", q.difficulty || ""),
    el("span", "ra-id", q.id),
  );

  const stem = el("p", "ra-question", q.question);
  const choices = el("ol", "ra-choices");
  q.choices.forEach((c, i) => {
    const row = el("li", i === q.answer ? "is-answer" : "");
    row.append(el("span", "ra-key", `${LETTERS[i]}.`), document.createTextNode(` ${c}`));
    if (i === q.answer) row.append(el("span", "ra-answer-tag", " Correct answer"));
    if (Array.isArray(q.rationale_wrong) && q.rationale_wrong[i]) row.append(el("span", "ra-why", q.rationale_wrong[i]));
    choices.append(row);
  });

  const body = el("div", "ra-rationale");
  if (q.rationale_correct) {
    body.append(el("p", "ra-label", "Why it's correct"), el("p", "", q.rationale_correct));
  }
  if (q.explanation) {
    const details = el("details", "ra-original");
    details.append(el("summary", "", q.rationale_correct ? "Original explanation" : "Explanation"), el("p", "", q.explanation));
    if (!q.rationale_correct) details.open = true;
    body.append(details);
  }
  if (q.reference) body.append(el("p", "ra-ref", `Reference: ${q.reference}`));

  const actions = el("div", "ra-actions");
  const review = state.reviews.get(q.id);
  if (review) {
    actions.append(el("span", "ra-reviewed-by", `Reviewed by ${review.reviewerName || "admin"}${review.note ? `: "${review.note}"` : ""}`));
    const undo = el("button", "btn btn-secondary", "Undo review");
    undo.type = "button";
    undo.addEventListener("click", () => setReviewed(item, false, undo));
    actions.append(undo);
  } else {
    const note = el("input", "ra-note");
    note.type = "text";
    note.maxLength = 1000;
    note.placeholder = "Optional note (e.g. checked against DOH guideline)";
    note.setAttribute("aria-label", `Review note for ${q.id}`);
    const mark = el("button", "btn btn-primary", "Mark as reviewed");
    mark.type = "button";
    mark.addEventListener("click", () => setReviewed(item, true, mark, note.value.trim()));
    actions.append(note, mark);
  }

  li.append(meta, stem, choices, body, actions);
  return li;
}

function render() {
  const list = filtered();
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  state.page = Math.min(state.page, pages - 1);
  const slice = list.slice(state.page * PAGE_SIZE, (state.page + 1) * PAGE_SIZE);
  $("raCount").textContent = `${list.length.toLocaleString()} question${list.length === 1 ? "" : "s"} · ${state.reviews.size.toLocaleString()} reviewed in total`;
  $("raList").replaceChildren(...slice.map(renderItem));
  $("raList").start = state.page * PAGE_SIZE + 1;
  $("pageInfo").textContent = `Page ${state.page + 1} of ${pages}`;
  $("prevPage").disabled = state.page === 0;
  $("nextPage").disabled = state.page >= pages - 1;
  $("exportBtn").disabled = state.reviews.size === 0;
}

async function setReviewed(item, reviewed, button, note = "") {
  button.disabled = true;
  try {
    const ref = doc(db, "questionReviews", item.q.id);
    if (reviewed) {
      const data = {
        status: "reviewed",
        reviewedBy: state.user.uid,
        reviewerName: (state.user.displayName || state.user.email || "admin").slice(0, 120),
        reviewedAt: serverTimestamp(),
      };
      if (note) data.note = note.slice(0, 1000);
      await setDoc(ref, data);
      state.reviews.set(item.q.id, { ...data, reviewedAt: new Date() });
    } else {
      await deleteDoc(ref);
      state.reviews.delete(item.q.id);
    }
    render();
  } catch (err) {
    console.error("Review save failed:", err);
    button.disabled = false;
    alert("Couldn't save the review. Check your connection and that your account is an admin.");
  }
}

function exportReviews() {
  const rows = [...state.reviews.entries()].map(([id, r]) => ({
    id,
    reviewerName: r.reviewerName || "",
    reviewedAt: r.reviewedAt?.toDate ? r.reviewedAt.toDate().toISOString() : new Date(r.reviewedAt || Date.now()).toISOString(),
    note: r.note || "",
  }));
  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), reviews: rows }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `question-reviews-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function load(user) {
  state.user = user;
  const adminSnap = await getDoc(doc(db, "admins", user.uid)).catch(() => null);
  if (!adminSnap || !adminSnap.exists()) {
    $("raState").textContent = "This page is for question reviewers. Ask the owner to add your account as an admin.";
    return;
  }
  $("raState").textContent = "Loading questions…";
  const [quiz, catalog, reviews] = await Promise.all([
    fetch("/data/quiz.json").then((r) => r.json()),
    fetch("/data/quiz-catalog.json").then((r) => r.json()),
    getDocs(collection(db, "questionReviews")),
  ]);
  const titles = new Map(catalog.categories.flatMap((c) => c.quizzes.map((z) => [z.quizId, z.title])));
  state.items = Object.entries(quiz).flatMap(([quizId, list]) =>
    list.map((q, i) => ({ quizId, n: i + 1, title: titles.get(quizId) || quizId, q })));
  reviews.forEach((d) => state.reviews.set(d.id, d.data()));

  $("fSet").append(...Object.keys(quiz).map((id) => {
    const o = document.createElement("option");
    o.value = id;
    o.textContent = titles.get(id) || id;
    return o;
  }));
  $("raState").hidden = true;
  $("raApp").hidden = false;
  render();
}

["fStatus", "fNp", "fSet"].forEach((id) => $(id).addEventListener("change", () => { state.page = 0; render(); }));
$("fSearch").addEventListener("input", () => { state.page = 0; render(); });
$("raFilters").addEventListener("submit", (e) => e.preventDefault());
$("prevPage").addEventListener("click", () => { state.page--; render(); window.scrollTo(0, 0); });
$("nextPage").addEventListener("click", () => { state.page++; render(); window.scrollTo(0, 0); });
$("exportBtn").addEventListener("click", exportReviews);

onAuthStateChanged(auth, (user) => {
  if (!user) { window.location.href = "login.html"; return; }
  load(user).catch((err) => {
    console.error("Review page failed to load:", err);
    $("raState").textContent = "Couldn't load the review list. Refresh to try again.";
  });
});
