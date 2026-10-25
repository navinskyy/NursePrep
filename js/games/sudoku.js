// Mini sudoku: 6×6 grid with 2×3 boxes, so a puzzle takes a few minutes.
// Any valid completion counts as solved.
import { animateIfAllowed } from "../motion.js";
import { shuffle } from "./content.js";

const N = 6, BR = 2, BC = 3; // box rows × box cols
const GIVENS = 16;

// A valid solved grid from the standard pattern, then shuffled within the
// rules (rows inside bands, bands, columns inside stacks, stacks, digits).
export function makeSolution() {
  const pattern = (r, c) => (BC * (r % BR) + Math.floor(r / BR) + c) % N;
  const bands = shuffle([...Array(N / BR).keys()]);
  const rows = bands.flatMap((b) => shuffle([...Array(BR).keys()]).map((r) => b * BR + r));
  const stacks = shuffle([...Array(N / BC).keys()]);
  const cols = stacks.flatMap((s) => shuffle([...Array(BC).keys()]).map((c) => s * BC + c));
  const digits = shuffle([1, 2, 3, 4, 5, 6]);
  return rows.map((r) => cols.map((c) => digits[pattern(r, c)]));
}

export function conflicts(grid) {
  const bad = new Set();
  const mark = (cells) => {
    const seen = new Map();
    cells.forEach(([r, c]) => {
      const v = grid[r][c];
      if (!v) return;
      if (seen.has(v)) { bad.add(`${r},${c}`); bad.add(seen.get(v)); } else seen.set(v, `${r},${c}`);
    });
  };
  for (let i = 0; i < N; i++) {
    mark([...Array(N).keys()].map((c) => [i, c]));
    mark([...Array(N).keys()].map((r) => [r, i]));
  }
  for (let br = 0; br < N; br += BR) for (let bc = 0; bc < N; bc += BC) {
    const cells = [];
    for (let r = br; r < br + BR; r++) for (let c = bc; c < bc + BC; c++) cells.push([r, c]);
    mark(cells);
  }
  return bad;
}

export function mount(root) {
  let grid = [], fixed = [], sel = null;

  root.innerHTML = `
    <div class="game-toolbar">
      <p class="game-stat">Fill each row, column and 2×3 box with 1–6.</p>
      <button type="button" class="btn btn-secondary" data-new>New puzzle</button>
    </div>
    <div class="sudoku-grid" role="group" aria-label="Sudoku grid, 6 by 6"></div>
    <div class="sudoku-pad" role="group" aria-label="Numbers">
      ${[1, 2, 3, 4, 5, 6].map((n) => `<button type="button" data-num="${n}">${n}</button>`).join("")}
      <button type="button" data-num="0" aria-label="Erase">⌫</button>
    </div>
    <p class="game-message" role="status" aria-live="polite"></p>`;

  const gridEl = root.querySelector(".sudoku-grid");
  const message = root.querySelector(".game-message");

  function newPuzzle() {
    const solution = makeSolution();
    const keep = new Set(shuffle([...Array(N * N).keys()]).slice(0, GIVENS));
    grid = solution.map((row, r) => row.map((v, c) => (keep.has(r * N + c) ? v : 0)));
    fixed = grid.map((row) => row.map((v) => v !== 0));
    sel = null;
    message.textContent = "";
    gridEl.replaceChildren();
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "sudoku-cell";
      b.dataset.r = String(r); b.dataset.c = String(c);
      if (c % BC === BC - 1 && c !== N - 1) b.classList.add("box-right");
      if (r % BR === BR - 1 && r !== N - 1) b.classList.add("box-bottom");
      if (fixed[r][c]) b.classList.add("is-given");
      gridEl.append(b);
    }
    paint();
  }

  function paint() {
    const bad = conflicts(grid);
    gridEl.querySelectorAll(".sudoku-cell").forEach((b) => {
      const r = Number(b.dataset.r), c = Number(b.dataset.c), v = grid[r][c];
      b.textContent = v ? String(v) : "";
      b.classList.toggle("is-selected", !!sel && sel[0] === r && sel[1] === c);
      b.classList.toggle("is-conflict", bad.has(`${r},${c}`));
      b.setAttribute("aria-label", `Row ${r + 1}, column ${c + 1}${v ? `, ${v}` : ", empty"}${fixed[r][c] ? ", given" : ""}${bad.has(`${r},${c}`) ? ", conflicts" : ""}`);
    });
    const full = grid.every((row) => row.every(Boolean));
    if (full && bad.size === 0) {
      message.textContent = "Solved! Every row, column and box checks out.";
      void animateIfAllowed(gridEl.querySelectorAll(".sudoku-cell"), { scale: [1, 1.06, 1], delay: (_, i) => i * 12, duration: 260, ease: "outQuad" });
    }
  }

  function select(r, c) {
    sel = [r, c];
    paint();
    gridEl.querySelector(`[data-r="${r}"][data-c="${c}"]`)?.focus();
  }

  function put(n) {
    if (!sel) { message.textContent = "Pick an empty square first."; return; }
    const [r, c] = sel;
    if (fixed[r][c]) return;
    grid[r][c] = n;
    paint();
  }

  gridEl.addEventListener("click", (e) => {
    const b = e.target.closest(".sudoku-cell");
    if (b) select(Number(b.dataset.r), Number(b.dataset.c));
  });
  gridEl.addEventListener("keydown", (e) => {
    if (!sel) return;
    const [r, c] = sel;
    const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (moves[e.key]) {
      e.preventDefault();
      select(Math.min(N - 1, Math.max(0, r + moves[e.key][0])), Math.min(N - 1, Math.max(0, c + moves[e.key][1])));
    } else if (/^[1-6]$/.test(e.key)) { put(Number(e.key)); }
    else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") { put(0); }
  });
  root.querySelector(".sudoku-pad").addEventListener("click", (e) => {
    const b = e.target.closest("[data-num]");
    if (b) put(Number(b.dataset.num));
  });
  root.querySelector("[data-new]").addEventListener("click", newPuzzle);

  newPuzzle();
  return () => {};
}
