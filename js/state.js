/* ============================================================
   APEX R9 — state.js
   Shared mutable state, single source of truth across modules
   ============================================================ */

import * as THREE from "three";

export const BG = new THREE.Color("#0a0a0d");

// Reduced-motion preference, read once at boot
export const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const state = {
  // Three.js core
  renderer: null,
  scene: null,
  camera: null,

  // Loaded bike
  bike: null,
  bikeParts: {},          // named animation nodes (Fork, Wheel_*, …) — may be absent

  // Scene props we animate
  ring: null,             // glowing accent ring under the bike
  dust: null,             // drifting dust motes

  // Camera choreography
  keyframes: [],          // {at, pos, tgt} built from the bike's bounding box
  dashPoint: new THREE.Vector3(),
  distScale: 1,           // portrait screens dolly the camera back

  // Scroll
  scrollP: 0,             // 0..1 page scroll progress, updated every frame

  // Drag-to-rotate (hero stage)
  userRotY: 0,            // user-applied Y rotation
  rotVel: 0,              // spin inertia (rad/frame)
  dragging: false,
  resetLerp: false,       // gliding back to 0 after double-click
  dragAnchor: 0,
};
