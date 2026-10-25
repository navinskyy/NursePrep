/* ============================================================
   NursePrep — Take a break
   ------------------------------------------------------------
   A 5-minute break timer plus a set of short games. Each game
   lives in js/games/ and is loaded only when opened. Games give
   no XP, streaks or leaderboard points.
   ============================================================ */
import { animateIfAllowed, prefersReducedMotion, stagger } from "./motion.js";

const BREAK_SECS = 5 * 60;
const RETURN_KEY = "np-break-return";
const RING = 2 * Math.PI * 19;

const GAMES = [
  { id: "memory", title: "Memory match", desc: "Flip cards to find the pairs. Icons, or drugs and their classes.", length: "~2 min",
    icon: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    load: () => import("./games/memory.js") },
  { id: "scramble", title: "Word scramble", desc: "Unscramble five nursing terms, with a hint for each.", length: "~2 min",
    icon: '<path d="M4 18L8.5 6 13 18M5.6 14h5.8"/><path d="M15 9h5l-5 9h5"/>',
    load: () => import("./games/scramble.js") },
  { id: "breathing", title: "Breathing", desc: "One minute of slow, guided breaths.", length: "1 min",
    icon: '<path d="M3 9h11a3 3 0 1 0-3-3"/><path d="M3 15h15a3 3 0 1 1-3 3"/><path d="M3 12h8"/>',
    load: () => import("./games/breathing.js") },
  { id: "bubbles", title: "Bubble pop", desc: "Pop drifting bubbles for 45 seconds. Pure stress relief.", length: "45 sec",
    icon: '<circle cx="9" cy="14" r="5"/><circle cx="17" cy="7" r="3"/><circle cx="18.5" cy="16.5" r="2"/>',
    load: () => import("./games/bubbles.js") },
  { id: "vitals", title: "Spot the normal", desc: "Pick the normal adult reading out of three. No timer.", length: "~2 min",
    icon: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
    load: () => import("./games/vitals.js") },
  { id: "sudoku", title: "Mini sudoku", desc: "A 6×6 puzzle: each row, column and box gets 1–6.", length: "~4 min",
    icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
    load: () => import("./games/sudoku.js") },
  { id: "2048", title: "2048", desc: "Slide and merge tiles. The break timer keeps it short.", length: "Your call",
    icon: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><path d="M16 15h3v3h-3z"/>',
    load: () => import("./games/game2048.js") },
  { id: "reaction", title: "Reaction check", desc: "Tap when the pad turns teal. Five rounds.", length: "~1 min",
    icon: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    load: () => import("./games/reaction.js") },
];

// ----- where "Back to studying" goes -----
// Remember the study page the user came from (same site, not the break page).
function studyReturnUrl() {
  try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && ref.origin === location.origin && !/\/(break|login|register|index)\.html$|\/$/.test(ref.pathname)) {
      sessionStorage.setItem(RETURN_KEY, ref.pathname.replace(/^\//, "") + ref.search);
    }
    return sessionStorage.getItem(RETURN_KEY) || "dashboard.html";
  } catch {
    return "dashboard.html";
  }
}
const returnUrl = studyReturnUrl();
document.getElementById("endBreakLink").href = returnUrl;
document.getElementById("resumeStudyLink").href = returnUrl;

// ----- break timer -----
const timeEl = document.getElementById("breakTime");
const ringEl = document.getElementById("breakRing");
const dialog = document.getElementById("breakOverDialog");
let total = BREAK_SECS;
let endsAt = Date.now() + total * 1000;
let tickHandle = null;

ringEl.style.strokeDasharray = String(RING);

function renderTimer() {
  const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
  timeEl.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  ringEl.style.strokeDashoffset = String(RING * (1 - left / total));
  if (left === 0) {
    clearInterval(tickHandle);
    tickHandle = null;
    if (!dialog.open) {
      dialog.showModal();
      void animateIfAllowed(dialog, { opacity: [0, 1], scale: [0.96, 1], duration: 220, ease: "outCubic" });
    }
  }
}

function startTimer(secs) {
  total = secs;
  endsAt = Date.now() + secs * 1000;
  clearInterval(tickHandle);
  tickHandle = setInterval(renderTimer, 500);
  renderTimer();
}

document.getElementById("extendBreakBtn").addEventListener("click", () => {
  dialog.close();
  startTimer(BREAK_SECS);
});
dialog.addEventListener("cancel", (e) => {
  // Escape behaves like "5 more minutes" rather than leaving the break unbounded.
  e.preventDefault();
  dialog.close();
  startTimer(BREAK_SECS);
});

// ----- picker -----
const pickerView = document.getElementById("pickerView");
const gameView = document.getElementById("gameView");
const gameGrid = document.getElementById("gameGrid");
const gameRoot = document.getElementById("gameRoot");
let cleanup = null;

function svg(paths) {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

gameGrid.innerHTML = GAMES.map((g) => `
  <li>
    <a class="game-tile" href="#${g.id}" data-game="${g.id}">
      <span class="game-tile-head">${svg(g.icon)}<span class="game-tile-title">${g.title}</span></span>
      <span class="game-tile-desc">${g.desc}</span>
      <span class="game-tile-length">${g.length}</span>
    </a>
  </li>`).join("");

if (!prefersReducedMotion()) {
  void animateIfAllowed(gameGrid.querySelectorAll(".game-tile"), {
    opacity: [0, 1], translateY: [10, 0], delay: stagger(35), duration: 260, ease: "outCubic",
  });
}

// ----- open / close a game (hash-based so Back works) -----
async function route() {
  const id = location.hash.slice(1);
  const game = GAMES.find((g) => g.id === id);
  if (cleanup) { try { cleanup(); } catch { /* ignore */ } cleanup = null; }
  gameRoot.replaceChildren();

  if (!game) {
    gameView.hidden = true;
    pickerView.hidden = false;
    document.title = "Take a Break | NursePrep";
    return;
  }

  pickerView.hidden = true;
  gameView.hidden = false;
  document.getElementById("gameTitle").textContent = game.title;
  document.getElementById("gameDesc").textContent = game.desc;
  document.title = `${game.title} | Take a Break | NursePrep`;
  gameRoot.innerHTML = '<p class="game-loading">Loading…</p>';
  try {
    const mod = await game.load();
    if (location.hash.slice(1) !== id) return; // user navigated away meanwhile
    gameRoot.replaceChildren();
    cleanup = mod.mount(gameRoot) || null;
    document.getElementById("gameTitle").focus({ preventScroll: true });
    if (!prefersReducedMotion()) {
      void animateIfAllowed(gameRoot, { opacity: [0, 1], translateY: [8, 0], duration: 220, ease: "outCubic" });
    }
  } catch (err) {
    console.error("Failed to load game:", err);
    gameRoot.innerHTML = '<p class="game-message">This game couldn\'t load. Check your connection and try again.</p>';
  }
}

document.getElementById("backToGames").addEventListener("click", () => {
  // Clearing the hash (rather than history.back) keeps the user on this page
  // even when they opened a game link directly.
  history.pushState(null, "", location.pathname + location.search);
  void route().then(() => gameGrid.querySelector(".game-tile")?.focus({ preventScroll: true }));
});
window.addEventListener("hashchange", () => { void route(); });
window.addEventListener("pagehide", () => { if (cleanup) cleanup(); });

startTimer(BREAK_SECS);
void route();
