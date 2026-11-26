/* ============================================================
   NursePrep — landing page settings
   ------------------------------------------------------------
   Edit the values here; nothing else needs to change. Anything
   left as null is hidden on the page (or shown as "coming soon")
   instead of displaying a placeholder.
   This file has no browser-only code, so the build can import it.
   ============================================================ */

// Date of the next PNLE (first exam day), "YYYY-MM-DD", Philippine time.
// Update it each exam cycle. null hides the countdown.
export const NEXT_PNLE_DATE = null;

// Who wrote and reviewed the questions, e.g. "registered nurses and clinical instructors".
// null hides the trust line under the hero stats and the FAQ answer about it.
export const QUESTIONS_REVIEWED_BY = null;

// Real quotes only: [{ quote: "...", name: "First name L.", detail: "BSN graduate, 2026" }].
// An empty list hides the "What reviewees say" section.
export const TESTIMONIALS = [];

// Features advertised on the page that the app does not have yet.
// While false, they are labeled "Coming soon".
export const FEATURE_READY = {
  wouldIPass: false,
  npMockExams: false,
};

// DRAFT mapping of existing quiz sets to the five Nursing Practice tests,
// used for the coverage counts and sample questions. Review it against the
// PRC table of specifications. Fundamentals, pharmacology, leadership and the
// mixed PNLE/med-surg exams are integrated across all tests, so they are not
// counted under a single NP.
export const NP_TESTS = [
  {
    id: "np1",
    label: "NP I",
    title: "Community Health Nursing",
    quizIds: ["community-1", "community-2", "community-3", "community-4", "community-5"],
  },
  {
    id: "np2",
    label: "NP II",
    title: "Care of Mother, Child, Adolescent & Growth and Development",
    quizIds: ["maternal-maternalHealth", "maternal-pediatric"],
  },
  {
    id: "np3",
    label: "NP III",
    title: "Care of Clients with Physiologic & Psychosocial Alterations (Part A)",
    quizIds: ["medSurg-cardio-1", "medSurg-cardio-2", "medSurg-gi-1", "medSurg-gi-2"],
  },
  {
    id: "np4",
    label: "NP IV",
    title: "Care of Clients with Physiologic & Psychosocial Alterations (Part B)",
    quizIds: ["medSurg-hema-onco", "medSurg-oncology", "medSurg-neuro-sensory"],
  },
  {
    id: "np5",
    label: "NP V",
    title: "Maladaptive Patterns of Behavior + Life-Threatening, High-Acuity & Emergency Conditions",
    quizIds: ["psychiatric-1", "psychiatric-2", "psychiatric-3", "psych-part-1", "psych-part-2", "psych-part-3", "psych-part-4", "psych-part-5"],
  },
];
