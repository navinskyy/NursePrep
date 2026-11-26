/* ============================================================
   NursePrep — landing page
   ------------------------------------------------------------
   - Try-it-free quiz: 5 random questions (or 1 sample per NP)
     from /data/landing.json, with right/wrong and the rationale.
   - Bank totals and per-NP counts from the same file.
   - The PNLE countdown, the trust line, testimonials and
     "coming soon" labels come from js/siteConfig.js.
   - Feature and NP cards fade in once when scrolled to.
   ============================================================ */
import { animateIfAllowed, prefersReducedMotion, stagger } from "./motion.js";
import {
  NEXT_PNLE_DATE, QUESTIONS_REVIEWED_BY, TESTIMONIALS, FEATURE_READY,
} from "./siteConfig.js";

const QUIZ_LENGTH = 5;
const LETTERS = ["A", "B", "C", "D"];
const roundDown = (n, step) => `${(Math.floor(n / step) * step).toLocaleString("en-PH")}+`;
const $ = (id) => document.getElementById(id);

$("year").textContent = String(new Date().getFullYear());

// ----- settings from siteConfig.js -----
function applyConfig() {
  document.querySelectorAll("[data-soon]").forEach((el) => {
    el.hidden = !!FEATURE_READY[el.dataset.soon];
  });

  if (QUESTIONS_REVIEWED_BY) {
    $("trustLine").textContent = `Questions written and reviewed by ${QUESTIONS_REVIEWED_BY}, based on the PRC Board of Nursing table of specifications.`;
    $("trustLine").hidden = false;
    $("faqWhoAnswer").textContent = `Questions are written and reviewed by ${QUESTIONS_REVIEWED_BY}.`;
    $("faqWho").hidden = false;
  }

  if (TESTIMONIALS.length) {
    $("testimonialGrid").replaceChildren(...TESTIMONIALS.map((t) => {
      const li = document.createElement("li");
      li.className = "testimonial";
      const quote = document.createElement("blockquote");
      quote.textContent = `“${t.quote}”`;
      const who = document.createElement("p");
      who.className = "testimonial-who";
      who.textContent = [t.name, t.detail].filter(Boolean).join(" · ");
      li.append(quote, who);
      return li;
    }));
    $("testimonials").hidden = false;
  }

  renderCountdown();
}

// Days until NEXT_PNLE_DATE, counted in Philippine time.
function renderCountdown() {
  const el = $("pnleCountdown");
  if (!NEXT_PNLE_DATE || !/^\d{4}-\d{2}-\d{2}$/.test(NEXT_PNLE_DATE)) return;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
  const toUTC = (s) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
  const days = Math.round((toUTC(NEXT_PNLE_DATE) - toUTC(today)) / 86400000);
  if (days < 0) return;
  el.textContent = days === 0 ? "The PNLE is today. Good luck!" : `Next PNLE in ${days} day${days === 1 ? "" : "s"}`;
  el.hidden = false;
}

// ----- try-it-free quiz -----
const quiz = { pool: [], items: [], index: 0, score: 0, mode: "five", np: null };
const quizBody = $("quizBody");
const quizProgress = $("quizProgress");
const npLabel = (id) => (id ? id.replace("np", "NP ").replace(/\d$/, (d) => ["I", "II", "III", "IV", "V"][d - 1]) : "");

function pick(list, n) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

function startFive() {
  quiz.mode = "five";
  quiz.np = null;
  quiz.items = pick(quiz.pool, QUIZ_LENGTH);
  quiz.index = 0;
  quiz.score = 0;
  renderQuestion();
}

function startSample(np) {
  const ofNp = quiz.pool.filter((q) => q.np === np);
  if (!ofNp.length) { startFive(); return; }
  quiz.mode = "sample";
  quiz.np = np;
  quiz.items = pick(ofNp, 1);
  quiz.index = 0;
  quiz.score = 0;
  renderQuestion();
}

function enter(el) {
  if (!prefersReducedMotion()) {
    void animateIfAllowed(el, { opacity: [0, 1], translateY: [6, 0], duration: 220, ease: "outCubic" }).catch(() => undefined);
  }
}

function renderQuestion() {
  const item = quiz.items[quiz.index];
  quizProgress.textContent = quiz.mode === "sample"
    ? `Sample question · ${npLabel(quiz.np)}`
    : `Question ${quiz.index + 1} of ${quiz.items.length}`;

  const wrap = document.createElement("div");
  const stem = document.createElement("p");
  stem.className = "preview-question";
  stem.id = "quizStem";
  stem.textContent = item.question;

  const list = document.createElement("ul");
  list.className = "preview-choices";
  list.setAttribute("aria-labelledby", "quizStem");
  item.choices.forEach((text, i) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "preview-choice quiz-choice";
    btn.dataset.index = String(i);
    btn.innerHTML = `<span class="choice-key">${LETTERS[i]}.</span> <span class="choice-text"></span>`;
    btn.querySelector(".choice-text").textContent = text;
    btn.addEventListener("click", () => answer(i));
    li.append(btn);
    list.append(li);
  });

  const feedback = document.createElement("div");
  feedback.className = "quiz-feedback";
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");

  wrap.append(stem, list, feedback);
  quizBody.replaceChildren(wrap);
  enter(wrap);
}

function answer(choice) {
  const item = quiz.items[quiz.index];
  const right = choice === item.answer;
  if (right) quiz.score++;

  quizBody.querySelectorAll(".quiz-choice").forEach((btn) => {
    const i = Number(btn.dataset.index);
    btn.disabled = true;
    if (i === item.answer) {
      btn.classList.add("is-correct");
      btn.insertAdjacentHTML("beforeend", ' <span class="choice-tag">Correct answer</span>');
    } else if (i === choice) {
      btn.classList.add("is-wrong");
      btn.insertAdjacentHTML("beforeend", ' <span class="choice-tag is-wrong">Your answer</span>');
    }
  });

  const feedback = quizBody.querySelector(".quiz-feedback");
  const verdict = document.createElement("p");
  verdict.className = `quiz-verdict ${right ? "is-right" : "is-wrong"}`;
  verdict.textContent = right ? "Correct!" : `Not quite. The answer is ${LETTERS[item.answer]}.`;

  const rationale = document.createElement("div");
  rationale.className = "preview-rationale";
  rationale.innerHTML = '<p class="rationale-label">Rationale</p><p class="rationale-text"></p>';
  rationale.querySelector(".rationale-text").textContent = item.rationale;

  const actions = document.createElement("div");
  actions.className = "quiz-actions";
  const next = document.createElement("button");
  next.type = "button";
  next.className = "btn btn-primary";
  const last = quiz.index === quiz.items.length - 1;
  next.textContent = quiz.mode === "sample" ? "Try 5 random questions" : last ? "See my score" : "Next question";
  next.addEventListener("click", () => {
    if (quiz.mode === "sample") startFive();
    else if (last) renderResult();
    else { quiz.index++; renderQuestion(); }
    quizBody.querySelector("button")?.focus({ preventScroll: true });
  });
  actions.append(next);

  feedback.replaceChildren(verdict, rationale, actions);
  enter(feedback);
  next.focus({ preventScroll: true });
}

function renderResult() {
  quizProgress.textContent = "Your score";
  const total = quiz.items.length;
  const pct = Math.round((quiz.score / total) * 100);
  const wrap = document.createElement("div");
  wrap.className = "quiz-result";
  wrap.innerHTML = `
    <p class="quiz-score"><strong></strong> <span>out of ${total}</span></p>
    <p class="quiz-result-text"></p>
    <div class="quiz-actions">
      <a class="btn btn-primary" href="register.html">Create your free account to keep going</a>
      <button type="button" class="btn btn-secondary" id="quizAgain">Try 5 more</button>
    </div>`;
  wrap.querySelector("strong").textContent = String(quiz.score);
  wrap.querySelector(".quiz-result-text").textContent = pct >= 80
    ? "Strong start. Keep practicing to stay sharp across all five NP tests."
    : pct >= 60
      ? "Good effort. The rationales are where the learning happens."
      : "Every miss is a lesson. Practice with rationales and you'll see it improve.";
  wrap.querySelector("#quizAgain").addEventListener("click", startFive);
  quizBody.replaceChildren(wrap);
  enter(wrap);
  wrap.querySelector("a").focus({ preventScroll: true });
}

// NP cards: "Try a sample question" loads one question from that NP.
document.querySelectorAll("[data-np]").forEach((link) => {
  link.addEventListener("click", (e) => {
    if (!quiz.pool.length) return; // data not loaded: plain anchor jump
    e.preventDefault();
    startSample(link.dataset.np);
    $("try").scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    quizBody.querySelector("button")?.focus({ preventScroll: true });
  });
});

// ----- data from /data/landing.json -----
async function loadData() {
  try {
    const res = await fetch("/data/landing.json");
    if (!res.ok) throw new Error(`landing.json ${res.status}`);
    const data = await res.json();

    $("statQuestions").textContent = roundDown(data.totals.questions, 100);
    $("statFlashcards").textContent = roundDown(data.totals.flashcards, 100);
    $("statRationale").textContent = `${data.totals.rationalePercent}%`;

    data.np.forEach((np) => {
      const el = document.querySelector(`[data-np-counts="${np.id}"]`);
      if (el) el.textContent = `${np.questions.toLocaleString("en-PH")} questions · ${np.flashcards.toLocaleString("en-PH")} flashcards`;
    });

    quiz.pool = data.pool.filter((q) => Array.isArray(q.choices) && q.choices.length === 4);
    if (quiz.pool.length >= QUIZ_LENGTH) startFive();
  } catch (err) {
    // Keep the static sample question; the page still works without the data.
    console.warn("Landing data unavailable:", err);
  }
}

// ----- scroll reveals -----
function revealOnScroll() {
  if (prefersReducedMotion() || !("IntersectionObserver" in window)) return;
  [".feature-card", ".np-card"].forEach((selector) => {
    const items = document.querySelectorAll(selector);
    if (!items.length) return;
    const parent = items[0].parentElement;
    if (parent.getBoundingClientRect().top < window.innerHeight) return;
    items.forEach((el) => { el.style.opacity = "0"; });
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      observer.disconnect();
      void animateIfAllowed(items, {
        opacity: [0, 1], translateY: [12, 0], delay: stagger(45), duration: 320, ease: "outCubic",
      }).finally(() => items.forEach((el) => { el.style.opacity = ""; el.style.transform = ""; }));
    }, { rootMargin: "0px 0px -10% 0px" });
    observer.observe(parent);
  });
}

applyConfig();
revealOnScroll();
void loadData();
