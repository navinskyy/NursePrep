// Memory match: find 8 pairs. Icons mode is pure relaxation; nursing mode
// pairs a drug with its class.
import { animateIfAllowed } from "../motion.js";
import { icon } from "../icons.js";
import { DRUG_PAIRS, shuffle } from "./content.js";

const ICON_SET = ["stethoscope", "pill", "brain", "cross", "baby", "flame", "star", "zap", "gem", "crown", "medal", "sparkle"];

export function mount(root) {
  let mode = "icons";
  let cards = [];
  let open = [];
  let matched = 0;
  let moves = 0;
  let locked = false;
  let flipBackTimer = null;

  root.innerHTML = `
    <div class="game-toolbar">
      <div class="segmented" role="group" aria-label="Card set">
        <button type="button" data-mode="icons" aria-pressed="true">Icons</button>
        <button type="button" data-mode="nursing" aria-pressed="false">Drug ↔ class</button>
      </div>
      <p class="game-stat">Moves: <strong data-moves>0</strong></p>
      <button type="button" class="btn btn-secondary" data-new>New game</button>
    </div>
    <div class="memory-grid" role="group" aria-label="Memory cards"></div>
    <p class="game-message" role="status" aria-live="polite"></p>`;

  const grid = root.querySelector(".memory-grid");
  const movesEl = root.querySelector("[data-moves]");
  const message = root.querySelector(".game-message");

  function deal() {
    clearTimeout(flipBackTimer);
    open = []; matched = 0; moves = 0; locked = false;
    movesEl.textContent = "0";
    message.textContent = "";
    if (mode === "icons") {
      const names = shuffle(ICON_SET).slice(0, 8);
      cards = shuffle(names.flatMap((n) => [{ pair: n, face: icon(n, 28), label: n }, { pair: n, face: icon(n, 28), label: n }]));
    } else {
      const pairs = shuffle(DRUG_PAIRS).slice(0, 8);
      cards = shuffle(pairs.flatMap(([drug, cls]) => [
        { pair: drug, face: `<span class="memory-text is-drug"></span>`, text: drug, label: drug },
        { pair: drug, face: `<span class="memory-text"></span>`, text: cls, label: cls },
      ]));
    }
    grid.classList.toggle("is-text", mode === "nursing");
    grid.replaceChildren(...cards.map((c, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "memory-card";
      b.dataset.index = String(i);
      b.setAttribute("aria-label", `Card ${i + 1}, face down`);
      b.innerHTML = `<span class="memory-face" aria-hidden="true">${c.face}</span>`;
      if (c.text) b.querySelector(".memory-text").textContent = c.text;
      return b;
    }));
  }

  function reveal(btn, card, show) {
    btn.classList.toggle("is-open", show);
    btn.setAttribute("aria-label", show ? `${card.label}` : `Card ${Number(btn.dataset.index) + 1}, face down`);
  }

  grid.addEventListener("click", (e) => {
    const btn = e.target.closest(".memory-card");
    if (!btn || locked || btn.classList.contains("is-open") || btn.classList.contains("is-matched")) return;
    const card = cards[Number(btn.dataset.index)];
    reveal(btn, card, true);
    void animateIfAllowed(btn, { scale: [0.94, 1], duration: 160, ease: "outQuad" });
    open.push(btn);
    if (open.length < 2) return;

    moves++;
    movesEl.textContent = String(moves);
    const [a, b] = open;
    const ca = cards[Number(a.dataset.index)];
    const cb = cards[Number(b.dataset.index)];
    if (ca.pair === cb.pair) {
      a.classList.add("is-matched"); b.classList.add("is-matched");
      a.disabled = true; b.disabled = true;
      open = [];
      matched++;
      message.textContent = mode === "nursing" ? `Match: ${ca.pair}.` : "Match!";
      if (matched === cards.length / 2) {
        message.textContent = `All pairs found in ${moves} moves. Nice.`;
      }
    } else {
      locked = true;
      flipBackTimer = setTimeout(() => {
        reveal(a, ca, false); reveal(b, cb, false);
        open = []; locked = false;
      }, 850);
    }
  });

  root.querySelectorAll("[data-mode]").forEach((btn) => btn.addEventListener("click", () => {
    mode = btn.dataset.mode;
    root.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    deal();
  }));
  root.querySelector("[data-new]").addEventListener("click", deal);

  deal();
  return () => clearTimeout(flipBackTimer);
}
