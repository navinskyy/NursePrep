/* ============================================================
   NursePrep — landing page
   ------------------------------------------------------------
   - Hero preview: plays "answer → correct → rationale" once, so
     the motion explains what the product does. Without motion
     (or without JS) the answered state is simply shown.
   - Feature cards and subject chips fade in once when scrolled
     into view.
   - Email dialog: native <dialog>, copy-to-clipboard with a
     status message for screen readers.
   ============================================================ */
import { animateIfAllowed, prefersReducedMotion, stagger } from "./motion.js";

const root = document.documentElement;

document.getElementById("year").textContent = String(new Date().getFullYear());

// ----- hero preview -----
function playPreview() {
  const preview = document.querySelector(".preview");
  if (!preview) return;
  if (!root.classList.contains("motion-ok") || prefersReducedMotion()) {
    root.classList.add("preview-done");
    return;
  }
  const choices = preview.querySelectorAll(".preview-choice");
  const correct = preview.querySelector(".preview-choice.is-correct");
  const tag = preview.querySelector(".choice-tag");
  const rationale = preview.querySelector(".preview-rationale");

  void animateIfAllowed(choices, {
    opacity: [0, 1],
    translateY: [6, 0],
    delay: stagger(60, { start: 250 }),
    duration: 260,
    ease: "outCubic",
  })
    .then(() => new Promise((r) => setTimeout(r, 450)))
    .then(() => {
      root.classList.add("preview-done");
      return Promise.all([
        animateIfAllowed(correct, { scale: [1, 1.015, 1], duration: 320, ease: "outQuad" }),
        animateIfAllowed(tag, { opacity: [0, 1], scale: [0.8, 1], duration: 220, ease: "outBack" }),
        animateIfAllowed(rationale, { opacity: [0, 1], translateY: [8, 0], duration: 300, delay: 160, ease: "outCubic" }),
      ]);
    })
    .catch(() => root.classList.add("preview-done"));
}

// ----- scroll reveals -----
function revealOnScroll() {
  const groups = [
    document.querySelectorAll(".feature-card"),
    document.querySelectorAll(".subject-list li"),
  ].filter((list) => list.length);
  if (prefersReducedMotion() || !("IntersectionObserver" in window)) return;

  groups.forEach((items) => {
    const parent = items[0].parentElement;
    // Only hide what's still below the fold; never hide content already on screen.
    if (parent.getBoundingClientRect().top < window.innerHeight) return;
    items.forEach((el) => { el.style.opacity = "0"; });

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      observer.disconnect();
      void animateIfAllowed(items, {
        opacity: [0, 1],
        translateY: [12, 0],
        delay: stagger(45),
        duration: 320,
        ease: "outCubic",
      }).finally(() => items.forEach((el) => { el.style.opacity = ""; el.style.transform = ""; }));
    }, { rootMargin: "0px 0px -10% 0px" });
    observer.observe(parent);
  });
}

// ----- email dialog -----
const COPY_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>';
const CHECK_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

function initEmailDialog() {
  const trigger = document.getElementById("connectTrigger");
  const dialog = document.getElementById("connectDialog");
  const closeBtn = document.getElementById("connectClose");
  const copyBtn = document.getElementById("copyBtn");
  const input = document.getElementById("connectEmailInput");
  const status = document.getElementById("copyStatus");
  if (!trigger || !dialog) return;

  let closing = false;

  trigger.addEventListener("click", () => {
    status.textContent = "";
    dialog.showModal();
    closeBtn.focus();
    void animateIfAllowed(dialog, { opacity: [0, 1], scale: [0.96, 1], translateY: [8, 0], duration: 220, ease: "outCubic" });
  });

  async function close() {
    if (closing || !dialog.open) return;
    closing = true;
    try {
      await animateIfAllowed(dialog, { opacity: [1, 0], scale: [1, 0.97], duration: 150, ease: "inCubic" });
    } catch { /* fall through and close */ }
    dialog.close();
    dialog.style.opacity = "";
    dialog.style.transform = "";
    closing = false;
  }

  closeBtn.addEventListener("click", close);
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); void close(); });
  // Click on the backdrop (outside the dialog box) closes it.
  dialog.addEventListener("click", (e) => {
    const r = dialog.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) void close();
  });
  dialog.addEventListener("close", () => trigger.focus());

  copyBtn.addEventListener("click", async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(input.value);
      ok = true;
    } catch {
      input.select();
      try { ok = document.execCommand("copy"); } catch { ok = false; }
    }
    status.textContent = ok ? "Email address copied." : "Couldn't copy. Select the address and copy it.";
    if (ok) {
      copyBtn.innerHTML = CHECK_ICON;
      setTimeout(() => { copyBtn.innerHTML = COPY_ICON; }, 1500);
    }
  });
}

playPreview();
revealOnScroll();
initEmailDialog();
