// Box-style breathing: 4s in, 4s hold, 4s out, 5 cycles (one minute).
// With reduced motion the circle stays still and only the text guides.
import { animateIfAllowed, prefersReducedMotion, stopAnimations } from "../motion.js";

const PHASES = [
  { label: "Breathe in", secs: 4, scale: 1 },
  { label: "Hold", secs: 4, scale: 1 },
  { label: "Breathe out", secs: 4, scale: 0.62 },
];
const CYCLES = 5;

export function mount(root) {
  let timers = [];
  let running = false;

  root.innerHTML = `
    <div class="breath-stage">
      <div class="breath-circle" aria-hidden="true"><span class="breath-count"></span></div>
      <p class="breath-phase" role="status" aria-live="polite">Ready when you are.</p>
      <p class="breath-cycle">One minute, five slow breaths.</p>
      <button type="button" class="btn btn-primary" data-toggle>Start</button>
    </div>`;

  const circle = root.querySelector(".breath-circle");
  const count = root.querySelector(".breath-count");
  const phaseEl = root.querySelector(".breath-phase");
  const cycleEl = root.querySelector(".breath-cycle");
  const toggle = root.querySelector("[data-toggle]");

  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  function stop(text = "Paused. Start again whenever you like.") {
    timers.forEach(clearTimeout);
    timers = [];
    running = false;
    stopAnimations(circle);
    circle.style.transform = "";
    count.textContent = "";
    phaseEl.textContent = text;
    toggle.textContent = "Start";
  }

  function runPhase(cycle, p) {
    if (!running) return;
    if (p === PHASES.length) {
      if (cycle + 1 === CYCLES) {
        stop("Done. Notice how you feel.");
        cycleEl.textContent = "One minute, five slow breaths.";
        return;
      }
      runPhase(cycle + 1, 0);
      return;
    }
    const phase = PHASES[p];
    phaseEl.textContent = phase.label;
    cycleEl.textContent = `Breath ${cycle + 1} of ${CYCLES}`;
    for (let s = 0; s < phase.secs; s++) later(() => { count.textContent = String(phase.secs - s); }, s * 1000);
    if (!prefersReducedMotion() && phase.label !== "Hold") {
      void animateIfAllowed(circle, { scale: phase.scale, duration: phase.secs * 1000, ease: "inOutSine" });
    }
    later(() => runPhase(cycle, p + 1), phase.secs * 1000);
  }

  toggle.addEventListener("click", () => {
    if (running) { stop(); return; }
    running = true;
    toggle.textContent = "Stop";
    if (!prefersReducedMotion()) circle.style.transform = "scale(0.62)";
    runPhase(0, 0);
  });

  return () => stop();
}
