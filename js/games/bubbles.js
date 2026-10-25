// Bubble pop: bubbles drift up for 45 seconds; tap to pop. With reduced
// motion they appear in place instead of drifting.
import { animateIfAllowed, prefersReducedMotion, stopAnimations } from "../motion.js";

const ROUND_SECS = 45;
const COLORS = ["var(--pink-400)", "var(--mint)", "var(--amber)", "var(--cyan)"];

export function mount(root) {
  let spawnTimer = null;
  let clock = null;
  let popped = 0;
  let left = ROUND_SECS;
  let playing = false;

  root.innerHTML = `
    <div class="game-toolbar">
      <p class="game-stat">Popped: <strong data-popped>0</strong></p>
      <p class="game-stat">Time: <strong data-left>${ROUND_SECS}</strong>s</p>
      <button type="button" class="btn btn-secondary" data-start>Start</button>
    </div>
    <div class="bubble-field" aria-label="Bubble field"><p class="bubble-empty">Press Start, then tap the bubbles.</p></div>
    <p class="game-message" role="status" aria-live="polite"></p>`;

  const field = root.querySelector(".bubble-field");
  const poppedEl = root.querySelector("[data-popped]");
  const leftEl = root.querySelector("[data-left]");
  const startBtn = root.querySelector("[data-start]");
  const message = root.querySelector(".game-message");
  const reduced = prefersReducedMotion();

  function spawn() {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "bubble";
    b.setAttribute("aria-label", "Bubble");
    const size = 42 + Math.floor(Math.random() * 30);
    const w = field.clientWidth, h = field.clientHeight;
    b.style.width = b.style.height = `${size}px`;
    b.style.left = `${Math.random() * Math.max(0, w - size)}px`;
    b.style.setProperty("--bubble", COLORS[Math.floor(Math.random() * COLORS.length)]);
    if (reduced) {
      b.style.top = `${Math.random() * Math.max(0, h - size)}px`;
      field.append(b);
      setTimeout(() => b.remove(), 3500);
      return;
    }
    b.style.top = `${h}px`;
    field.append(b);
    void animateIfAllowed(b, {
      translateY: [0, -(h + size + 20)],
      translateX: [0, (Math.random() - 0.5) * 60],
      duration: 5000 + Math.random() * 3000,
      ease: "linear",
    }).then(() => b.remove()).catch(() => b.remove());
  }

  field.addEventListener("pointerdown", (e) => {
    const b = e.target.closest(".bubble");
    if (!b || b.classList.contains("is-popping")) return;
    e.preventDefault();
    pop(b);
  });
  field.addEventListener("keydown", (e) => {
    const b = e.target.closest(".bubble");
    if (b && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pop(b); }
  });

  function pop(b) {
    b.classList.add("is-popping");
    popped++;
    poppedEl.textContent = String(popped);
    stopAnimations(b);
    if (reduced) { b.remove(); return; }
    void animateIfAllowed(b, { scale: [1, 1.35], opacity: [1, 0], duration: 160, ease: "outQuad" }).finally(() => b.remove());
  }

  function end() {
    playing = false;
    clearInterval(spawnTimer); clearInterval(clock);
    spawnTimer = clock = null;
    field.querySelectorAll(".bubble").forEach((b) => { stopAnimations(b); b.remove(); });
    startBtn.textContent = "Play again";
    message.textContent = `Time! You popped ${popped} bubbles.`;
  }

  startBtn.addEventListener("click", () => {
    if (playing) return;
    playing = true;
    popped = 0; left = ROUND_SECS;
    poppedEl.textContent = "0"; leftEl.textContent = String(left);
    message.textContent = "";
    field.replaceChildren();
    startBtn.textContent = "Playing…";
    spawn();
    spawnTimer = setInterval(spawn, 650);
    clock = setInterval(() => {
      left--;
      leftEl.textContent = String(left);
      if (left <= 0) end();
    }, 1000);
  });

  return () => {
    clearInterval(spawnTimer); clearInterval(clock);
    field.querySelectorAll(".bubble").forEach((b) => stopAnimations(b));
  };
}
