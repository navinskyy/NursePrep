// Reaction check: tap when the pad turns teal. Five rounds, then your
// average. The cue is text as well as color.
const ROUNDS = 5;

export function mount(root) {
  let state = "idle"; // idle | waiting | go | result | done
  let goAt = 0;
  let timer = null;
  let times = [];

  root.innerHTML = `
    <div class="game-toolbar">
      <p class="game-stat">Round <strong data-pos>1</strong> of ${ROUNDS}</p>
      <p class="game-stat">Average: <strong data-avg>–</strong></p>
      <button type="button" class="btn btn-secondary" data-new>Restart</button>
    </div>
    <button type="button" class="reaction-pad" data-state="idle">
      <span class="reaction-title">Tap to start</span>
      <span class="reaction-sub">When the pad turns teal, tap as fast as you can.</span>
    </button>
    <p class="game-message" role="status" aria-live="polite"></p>`;

  const pad = root.querySelector(".reaction-pad");
  const title = root.querySelector(".reaction-title");
  const sub = root.querySelector(".reaction-sub");
  const message = root.querySelector(".game-message");

  function set(next, t, s) {
    state = next;
    pad.dataset.state = next;
    title.textContent = t;
    sub.textContent = s;
  }

  function arm() {
    set("waiting", "Wait for teal…", "Don't tap yet.");
    clearTimeout(timer);
    timer = setTimeout(() => {
      goAt = performance.now();
      set("go", "Tap now!", "");
      message.textContent = "Tap now";
    }, 1200 + Math.random() * 2600);
  }

  function update() {
    root.querySelector("[data-pos]").textContent = String(Math.min(times.length + 1, ROUNDS));
    root.querySelector("[data-avg]").textContent = times.length
      ? `${Math.round(times.reduce((a, b) => a + b, 0) / times.length)} ms` : "–";
  }

  function reset() {
    clearTimeout(timer);
    times = [];
    message.textContent = "";
    update();
    set("idle", "Tap to start", "When the pad turns teal, tap as fast as you can.");
  }

  pad.addEventListener("pointerdown", (e) => { e.preventDefault(); press(); });
  pad.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); press(); }
  });

  function press() {
    if (state === "idle" || state === "result") { message.textContent = ""; arm(); return; }
    if (state === "waiting") {
      clearTimeout(timer);
      set("result", "Too soon", "Wait for teal. Tap to try this round again.");
      message.textContent = "Too soon. Tap to try again.";
      return;
    }
    if (state === "go") {
      const ms = Math.round(performance.now() - goAt);
      times.push(ms);
      update();
      if (times.length >= ROUNDS) {
        const best = Math.min(...times);
        set("done", `${ms} ms`, `Average ${Math.round(times.reduce((a, b) => a + b, 0) / times.length)} ms · best ${best} ms. Restart to play again.`);
        message.textContent = `Done. Average ${Math.round(times.reduce((a, b) => a + b, 0) / times.length)} milliseconds.`;
        return;
      }
      set("result", `${ms} ms`, "Tap for the next round.");
      message.textContent = `${ms} milliseconds.`;
    }
  }

  root.querySelector("[data-new]").addEventListener("click", reset);
  return () => clearTimeout(timer);
}
