/* ============================================================
   Break games — light nursing content
   ------------------------------------------------------------
   Short, original lists written for NursePrep. Keep entries
   textbook-standard; these are for relaxed review, not testing.
   ============================================================ */

// Word scramble: term + one-line hint.
export const TERMS = [
  { word: "TACHYCARDIA", hint: "Adult heart rate above 100 beats per minute" },
  { word: "BRADYCARDIA", hint: "Adult heart rate below 60 beats per minute" },
  { word: "HYPOXIA", hint: "Not enough oxygen reaching the tissues" },
  { word: "ASEPSIS", hint: "Absence of disease-causing microorganisms" },
  { word: "DYSPNEA", hint: "Difficult or labored breathing" },
  { word: "EDEMA", hint: "Excess fluid in the interstitial spaces" },
  { word: "CYANOSIS", hint: "Bluish skin or mucous membranes from low oxygen" },
  { word: "HEMATURIA", hint: "Blood in the urine" },
  { word: "OLIGURIA", hint: "Abnormally low urine output" },
  { word: "POLYURIA", hint: "Passing large volumes of urine" },
  { word: "APNEA", hint: "A pause in breathing" },
  { word: "EPISTAXIS", hint: "Nosebleed" },
  { word: "JAUNDICE", hint: "Yellowing of skin and sclera from high bilirubin" },
  { word: "PRURITUS", hint: "Itching" },
  { word: "DIAPHORESIS", hint: "Profuse sweating" },
  { word: "ERYTHEMA", hint: "Redness of the skin" },
  { word: "NYSTAGMUS", hint: "Involuntary, rhythmic eye movements" },
  { word: "DYSPHAGIA", hint: "Difficulty swallowing" },
  { word: "ANURIA", hint: "Little to no urine output" },
  { word: "HEMOPTYSIS", hint: "Coughing up blood" },
  { word: "ORTHOPNEA", hint: "Shortness of breath when lying flat" },
  { word: "SYNCOPE", hint: "Brief loss of consciousness; fainting" },
  { word: "TINNITUS", hint: "Ringing or buzzing in the ears" },
  { word: "ATAXIA", hint: "Loss of muscle coordination" },
  { word: "APHASIA", hint: "Impaired ability to use or understand language" },
  { word: "NOCTURIA", hint: "Waking at night to urinate" },
  { word: "PALLOR", hint: "Unusually pale skin" },
  { word: "STRIDOR", hint: "High-pitched breath sound from upper airway narrowing" },
  { word: "PETECHIAE", hint: "Pinpoint red-purple spots from small bleeds under the skin" },
  { word: "LOCHIA", hint: "Vaginal discharge after childbirth" },
];

// Memory match (nursing mode): generic drug ↔ class. Classes are unique so
// every card has exactly one partner.
export const DRUG_PAIRS = [
  ["Furosemide", "Loop diuretic"],
  ["Hydrochlorothiazide", "Thiazide diuretic"],
  ["Spironolactone", "Potassium-sparing diuretic"],
  ["Metoprolol", "Beta blocker"],
  ["Lisinopril", "ACE inhibitor"],
  ["Losartan", "Angiotensin receptor blocker"],
  ["Amlodipine", "Calcium channel blocker"],
  ["Atorvastatin", "Statin"],
  ["Warfarin", "Vitamin K antagonist"],
  ["Clopidogrel", "Antiplatelet"],
  ["Digoxin", "Cardiac glycoside"],
  ["Metformin", "Biguanide"],
  ["Omeprazole", "Proton pump inhibitor"],
  ["Famotidine", "H2 receptor blocker"],
  ["Salbutamol", "Short-acting beta-2 agonist"],
  ["Prednisone", "Corticosteroid"],
  ["Ceftriaxone", "Cephalosporin"],
  ["Morphine", "Opioid analgesic"],
  ["Naloxone", "Opioid antagonist"],
  ["Ibuprofen", "NSAID"],
  ["Lorazepam", "Benzodiazepine"],
  ["Sertraline", "SSRI"],
  ["Lithium", "Mood stabilizer"],
  ["Levothyroxine", "Thyroid hormone"],
  ["Isoniazid", "Antituberculosis agent"],
];

// Spot the normal value: typical adult resting reference ranges.
// `normal` produces an in-range reading, `abnormal` an out-of-range one.
const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const randf = (min, max, dp = 1) => (min + Math.random() * (max - min)).toFixed(dp);
const pick = (...fns) => fns[Math.floor(Math.random() * fns.length)]();

export const VITALS = [
  {
    name: "Heart rate",
    range: "60–100 bpm",
    normal: () => `${rand(62, 98)} bpm`,
    abnormal: () => pick(() => `${rand(38, 52)} bpm`, () => `${rand(112, 150)} bpm`),
  },
  {
    name: "Respiratory rate",
    range: "12–20 breaths/min",
    normal: () => `${rand(13, 19)} /min`,
    abnormal: () => pick(() => `${rand(5, 9)} /min`, () => `${rand(24, 34)} /min`),
  },
  {
    name: "Temperature (oral)",
    range: "36.5–37.5 °C",
    normal: () => `${randf(36.6, 37.3)} °C`,
    abnormal: () => pick(() => `${randf(34.5, 35.6)} °C`, () => `${randf(38.2, 39.8)} °C`),
  },
  {
    name: "Oxygen saturation",
    range: "95–100%",
    normal: () => `${rand(96, 100)}%`,
    abnormal: () => `${rand(82, 91)}%`,
  },
  {
    name: "Blood pressure",
    range: "below 120/80 mmHg",
    normal: () => `${rand(104, 118)}/${rand(64, 78)}`,
    abnormal: () => pick(() => `${rand(145, 175)}/${rand(92, 108)}`, () => `${rand(76, 86)}/${rand(42, 50)}`),
  },
  {
    name: "Serum potassium",
    range: "3.5–5.0 mEq/L",
    normal: () => `${randf(3.7, 4.8)} mEq/L`,
    abnormal: () => pick(() => `${randf(2.4, 3.1)} mEq/L`, () => `${randf(5.6, 6.8)} mEq/L`),
  },
  {
    name: "Serum sodium",
    range: "135–145 mEq/L",
    normal: () => `${rand(137, 143)} mEq/L`,
    abnormal: () => pick(() => `${rand(118, 129)} mEq/L`, () => `${rand(150, 160)} mEq/L`),
  },
  {
    name: "Fasting blood glucose",
    range: "70–100 mg/dL",
    normal: () => `${rand(76, 98)} mg/dL`,
    abnormal: () => pick(() => `${rand(42, 60)} mg/dL`, () => `${rand(140, 260)} mg/dL`),
  },
];

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
