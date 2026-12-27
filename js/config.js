/* ============================================================
   APEX R9 — config.js
   Tunable constants for the whole experience
   ============================================================ */

// Stage labels for the HUD indicator (bottom-left), in scroll order
export const STAGE_NAMES = ["Overview", "Design", "Engine", "Cockpit", "Performance", "Own it"];

// Which way the loaded bike faces: +1 = front toward +Z, -1 = front toward -Z.
// (Checked per model — drives the cockpit camera placement.)
export const MODEL_FACING = 1;

// Approx tyre radius (metres) — converts linear speed to wheel rotation
export const WHEEL_R = 0.31;

// Device pixel ratio cap — the single biggest GPU cost saver on hi-dpi screens
export const DPR_CAP = 1.5;
