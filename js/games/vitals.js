// Spot the normal value: 8 relaxed rounds, no timer. Each round shows one
// in-range reading and two out-of-range ones for the same measurement.
import { animateIfAllowed } from "../motion.js";
import { VITALS, shuffle } from "./content.js";

const ROUND = 8;

export function mount(root) {
  let rounds = [];
  let index = 0;
  let score = 0;

  root.innerHTML = `
    <div class="game-toolbar">
      <p class="game-stat">Round <strong data-pos>1</strong> of ${ROUND}</p>
      <p class="game-stat">Score: <strong data-score>0</strong></p>
      <button type="button" class="btn btn-secondary" data-new>New game</button>
    </div>
    <div class="vitals-board">
      <p class="vitals-question">Which <span data-name></span> reading is normal for a resting adult?</p>
      <div class="vitals-options" role="group" aria-label="Readings"></div>
      <p class="vitals-range" hidden></p>
      <button type="button" class="btn btn-primary" data-next hidden>Next</button>
    </div>
    <p class="game-message" role="status" aria-live="polite"></p>`;

  const nameEl = root.querySelector("[data-name]");
  const options = root.querySelector(".vitals-options");
  const rangeEl = root.querySelector(".vitals-range");
  const nextBtn = root.querySelector("[data-next]");
  const message = root.querySelector(".game-message");
  const board = root.querySelector(".vitals-board");

  function makeRound() {
    const vital = VITALS[Math.floor(Math.random() * VITALS.length)];
    const normal = vital.normal();
    const wrong = new Set();
    while (wrong.size < 2) {
      const v = vital.abnormal();
      if (v !== normal) wrong.add(v);
    }
    return { vital, normal, choices: shuffle([normal, ...wrong]) };
  }

  function show() {
    const r = rounds[index];
    root.querySelector("[data-pos]").textContent = String(index + 1);
    nameEl.textContent = r.vital.name.toLowerCase();
    rangeEl.hidden = true;
    nextBtn.hidden = true;
    message.textContent = "";
    options.replaceChildren(...r.choices.map((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "vital-option";
      b.textContent = c;
      return b;
    }));
    void animateIfAllowed(options.children, { opacity: [0, 1], translateY: [6, 0], delay: (_, i) => i * 50, duration: 200, ease: "outCubic" });
  }

  options.addEventListener("click", (e) => {
    const b = e.target.closest(".vital-option");
    if (!b || !nextBtn.hidden) return;
    const r = rounds[index];
    const right = b.textContent === r.normal;
    if (right) score++;
    root.querySelector("[data-score]").textContent = String(score);
    options.querySelectorAll(".vital-option").forEach((o) => {
      o.disabled = true;
      if (o.textContent === r.normal) { o.classList.add("is-right"); o.insertAdjacentHTML("beforeend", ' <span class="tag">Normal</span>'); }
      else if (o === b) o.classList.add("is-wrong");
    });
    rangeEl.textContent = `Normal range: ${r.vital.range}`;
    rangeEl.hidden = false;
    message.textContent = right ? "Correct." : `Not quite. ${r.normal} is in range.`;
    nextBtn.textContent = index === ROUND - 1 ? "See results" : "Next";
    nextBtn.hidden = false;
    nextBtn.focus();
  });

  nextBtn.addEventListener("click", () => {
    if (index < ROUND - 1) { index++; show(); return; }
    board.hidden = true;
    message.textContent = `You spotted ${score} of ${ROUND} normal readings.`;
  });

  function start() {
    rounds = Array.from({ length: ROUND }, makeRound);
    index = 0; score = 0;
    root.querySelector("[data-score]").textContent = "0";
    board.hidden = false;
    show();
  }

  root.querySelector("[data-new]").addEventListener("click", start);
  start();
  return () => {};
}
