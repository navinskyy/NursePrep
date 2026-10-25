// Word scramble: 5 nursing terms per round, each with a one-line hint.
import { animateIfAllowed } from "../motion.js";
import { TERMS, shuffle } from "./content.js";

const ROUND = 5;

function scramble(word) {
  let out = word;
  for (let i = 0; i < 10 && out === word; i++) out = shuffle(word.split("")).join("");
  return out;
}

export function mount(root) {
  let list = [];
  let index = 0;
  let solved = 0;

  root.innerHTML = `
    <div class="game-toolbar">
      <p class="game-stat">Word <strong data-pos>1</strong> of ${ROUND}</p>
      <p class="game-stat">Solved: <strong data-solved>0</strong></p>
      <button type="button" class="btn btn-secondary" data-new>New round</button>
    </div>
    <div class="scramble-board">
      <div class="scramble-tiles" aria-hidden="true"></div>
      <p class="scramble-hint"></p>
      <form class="scramble-form" novalidate>
        <label class="sr-only" for="scrambleInput">Your answer</label>
        <input id="scrambleInput" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Type the word">
        <button type="submit" class="btn btn-primary">Check</button>
      </form>
      <div class="scramble-actions">
        <button type="button" class="btn btn-ghost" data-reveal>Show answer</button>
        <button type="button" class="btn btn-ghost" data-next>Skip</button>
      </div>
    </div>
    <p class="game-message" role="status" aria-live="polite"></p>`;

  const tiles = root.querySelector(".scramble-tiles");
  const hint = root.querySelector(".scramble-hint");
  const input = root.querySelector("#scrambleInput");
  const message = root.querySelector(".game-message");
  const posEl = root.querySelector("[data-pos]");
  const solvedEl = root.querySelector("[data-solved]");
  const form = root.querySelector(".scramble-form");
  const nextBtn = root.querySelector("[data-next]");
  let answered = false;

  function show() {
    const term = list[index];
    answered = false;
    posEl.textContent = String(index + 1);
    tiles.replaceChildren(...scramble(term.word).split("").map((ch) => {
      const s = document.createElement("span");
      s.textContent = ch;
      return s;
    }));
    hint.textContent = `Hint: ${term.hint}`;
    input.value = "";
    input.disabled = false;
    form.querySelector("button").disabled = false;
    nextBtn.textContent = "Skip";
    message.textContent = `Scrambled letters: ${tiles.textContent.split("").join(" ")}`;
    void animateIfAllowed(tiles.children, { opacity: [0, 1], translateY: [6, 0], delay: (_, i) => i * 25, duration: 200, ease: "outCubic" });
  }

  function finishWord(text) {
    answered = true;
    input.disabled = true;
    form.querySelector("button").disabled = true;
    message.textContent = text;
    nextBtn.textContent = index === ROUND - 1 ? "See results" : "Next word";
    nextBtn.focus();
  }

  function start() {
    list = shuffle(TERMS).slice(0, ROUND);
    index = 0; solved = 0;
    solvedEl.textContent = "0";
    root.querySelector(".scramble-board").hidden = false;
    show();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (answered) return;
    const guess = input.value.trim().toUpperCase().replace(/\s+/g, "");
    if (!guess) return;
    if (guess === list[index].word) {
      solved++;
      solvedEl.textContent = String(solved);
      tiles.replaceChildren(...list[index].word.split("").map((ch) => { const s = document.createElement("span"); s.className = "is-right"; s.textContent = ch; return s; }));
      finishWord(`Correct: ${list[index].word}.`);
    } else {
      message.textContent = "Not quite. Try again, or use Show answer.";
      void animateIfAllowed(input, { translateX: [0, -6, 6, -4, 4, 0], duration: 300, ease: "outQuad" });
    }
  });

  root.querySelector("[data-reveal]").addEventListener("click", () => {
    if (answered) return;
    tiles.replaceChildren(...list[index].word.split("").map((ch) => { const s = document.createElement("span"); s.textContent = ch; return s; }));
    finishWord(`The word was ${list[index].word}.`);
  });

  nextBtn.addEventListener("click", () => {
    if (index < ROUND - 1) {
      index++;
      show();
      input.focus();
    } else if (answered) {
      root.querySelector(".scramble-board").hidden = true;
      message.textContent = `Round done: ${solved} of ${ROUND} solved.`;
    } else {
      finishWord(`The word was ${list[index].word}.`);
    }
  });

  root.querySelector("[data-new]").addEventListener("click", start);

  start();
  return () => {};
}
