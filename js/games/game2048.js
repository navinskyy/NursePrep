// 2048: arrow keys, swipe, or the on-screen arrows. The break timer keeps
// sessions short.
import { animateIfAllowed } from "../motion.js";

const SIZE = 4;
const BEST_KEY = "np-2048-best";

function readBest() {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}
function writeBest(v) {
  try { localStorage.setItem(BEST_KEY, String(v)); } catch { /* storage unavailable */ }
}

// Slides one row toward index 0 and merges equal neighbours once.
export function slideRow(row) {
  const vals = row.filter(Boolean);
  const out = [];
  let gained = 0;
  for (let i = 0; i < vals.length; i++) {
    if (vals[i] === vals[i + 1]) { out.push(vals[i] * 2); gained += vals[i] * 2; i++; }
    else out.push(vals[i]);
  }
  while (out.length < SIZE) out.push(0);
  return { row: out, gained };
}

export function mount(root) {
  let board, score, best = readBest(), won, over;

  root.innerHTML = `
    <div class="game-toolbar">
      <p class="game-stat">Score: <strong data-score>0</strong></p>
      <p class="game-stat">Best: <strong data-best>${best}</strong></p>
      <button type="button" class="btn btn-secondary" data-new>New game</button>
    </div>
    <div class="g2048-board" tabindex="0" aria-label="2048 board. Use arrow keys or swipe to move tiles."></div>
    <div class="g2048-arrows" role="group" aria-label="Move tiles">
      <button type="button" data-dir="up" aria-label="Up">↑</button>
      <button type="button" data-dir="left" aria-label="Left">←</button>
      <button type="button" data-dir="down" aria-label="Down">↓</button>
      <button type="button" data-dir="right" aria-label="Right">→</button>
    </div>
    <p class="game-message" role="status" aria-live="polite"></p>`;

  const boardEl = root.querySelector(".g2048-board");
  const message = root.querySelector(".game-message");

  function addTile() {
    const empty = [];
    board.forEach((row, r) => row.forEach((v, c) => { if (!v) empty.push([r, c]); }));
    if (!empty.length) return null;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    board[r][c] = Math.random() < 0.9 ? 2 : 4;
    return `${r},${c}`;
  }

  function canMove() {
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
      const v = board[r][c];
      if (!v) return true;
      if (c < SIZE - 1 && board[r][c + 1] === v) return true;
      if (r < SIZE - 1 && board[r + 1][c] === v) return true;
    }
    return false;
  }

  function render(newKey) {
    root.querySelector("[data-score]").textContent = String(score);
    root.querySelector("[data-best]").textContent = String(best);
    boardEl.replaceChildren();
    board.forEach((row, r) => row.forEach((v, c) => {
      const cell = document.createElement("div");
      cell.className = "g2048-cell";
      if (v) {
        cell.dataset.v = String(Math.min(v, 4096));
        cell.textContent = String(v);
      }
      boardEl.append(cell);
      if (newKey === `${r},${c}`) void animateIfAllowed(cell, { scale: [0.6, 1], duration: 140, ease: "outBack" });
    }));
  }

  function move(dir) {
    if (over) return;
    const before = JSON.stringify(board);
    let gained = 0;
    const get = (i, j) => {
      if (dir === "left") return [i, j];
      if (dir === "right") return [i, SIZE - 1 - j];
      if (dir === "up") return [j, i];
      return [SIZE - 1 - j, i];
    };
    for (let i = 0; i < SIZE; i++) {
      const line = [...Array(SIZE).keys()].map((j) => { const [r, c] = get(i, j); return board[r][c]; });
      const res = slideRow(line);
      gained += res.gained;
      res.row.forEach((v, j) => { const [r, c] = get(i, j); board[r][c] = v; });
    }
    if (JSON.stringify(board) === before) return;
    score += gained;
    if (score > best) { best = score; writeBest(best); }
    const key = addTile();
    render(key);
    if (!won && board.some((row) => row.includes(2048))) {
      won = true;
      message.textContent = "You made 2048! Keep going or take a breather.";
    }
    if (!canMove()) {
      over = true;
      message.textContent = `No moves left. Final score ${score}.`;
    }
  }

  function start() {
    board = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
    score = 0; won = false; over = false;
    message.textContent = "";
    addTile(); addTile();
    render();
  }

  const KEYS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };
  const onKey = (e) => {
    const dir = KEYS[e.key];
    if (!dir || e.target.closest("input, textarea, select")) return;
    if (!root.isConnected) return;
    e.preventDefault();
    move(dir);
  };
  document.addEventListener("keydown", onKey);

  let startPt = null;
  boardEl.addEventListener("pointerdown", (e) => { startPt = [e.clientX, e.clientY]; });
  boardEl.addEventListener("pointerup", (e) => {
    if (!startPt) return;
    const dx = e.clientX - startPt[0], dy = e.clientY - startPt[1];
    startPt = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
  });
  root.querySelector(".g2048-arrows").addEventListener("click", (e) => {
    const b = e.target.closest("[data-dir]");
    if (b) move(b.dataset.dir);
  });
  root.querySelector("[data-new]").addEventListener("click", start);

  start();
  return () => document.removeEventListener("keydown", onKey);
}
