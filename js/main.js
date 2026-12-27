/* ============================================================
   APEX R9 — main.js
   Boot sequence, render loop, resize & fallback handling
   ============================================================ */

import * as THREE from "three";
import { state, reduceMotion } from "./state.js";
import { initScene } from "./scene.js";
import { loadBike } from "./bike.js";
import { evaluateCamera } from "./camera-rig.js";
import { idleLife, smooth01 } from "./motion.js";
import { dom } from "./dom.js";
import { updateHUD, loaderDone, initUI, initTextAnimations } from "./ui.js";
import { initCursor } from "./cursor.js";

const clock = new THREE.Clock();
let resizeTimer = 0;

/* ---------- Render loop ---------- */
function pageProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 ? THREE.MathUtils.clamp(window.scrollY / max, 0, 1) : 0;
}

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  const t = clock.getElapsedTime();
  state.scrollP = pageProgress();

  evaluateCamera(state.scrollP);
  idleLife(t, delta, state.scrollP);

  // single shadow update per frame (see shadowMap.autoUpdate note in scene.js)
  if (state.renderer.shadowMap) state.renderer.shadowMap.needsUpdate = true;

  // Cinematic FOV: compress on the cockpit close-up (dolly-zoom feel)
  if (state.bike && !reduceMotion) {
    const meterIn = smooth01((state.scrollP - 0.50) / 0.10) * (1 - smooth01((state.scrollP - 0.70) / 0.10));
    const targetFov = 42 - meterIn * 8;
    if (Math.abs(state.camera.fov - targetFov) > 0.01) {
      state.camera.fov += (targetFov - state.camera.fov) * 0.08;
      state.camera.updateProjectionMatrix();
    }
  }

  // Ring pulse + drifting dust
  if (state.ring && !reduceMotion) {
    state.ring.material.opacity = 0.22 + Math.sin(t * 1.4) * 0.12;
    state.ring.scale.setScalar(1 + Math.sin(t * 1.4) * 0.006);
  }
  if (state.dust && !reduceMotion) {
    state.dust.rotation.y = t * 0.02;
    state.dust.position.y = Math.sin(t * 0.35) * 0.06;
  }

  updateHUD();

  // Subtle camera breathing
  if (!reduceMotion && state.bike) {
    state.camera.position.y += Math.sin(t * 0.5) * 0.006;
  }

  state.renderer.render(state.scene, state.camera);
}

/* ---------- Resize / viewport handling ---------- */
function onResize() {
  const aspect = window.innerWidth / window.innerHeight;
  state.distScale = aspect < 0.9 ? 1.5 : aspect < 1.3 ? 1.15 : 1;
  state.camera.aspect = aspect;
  state.camera.updateProjectionMatrix();
  state.renderer.setSize(window.innerWidth, window.innerHeight);
  // ScrollTrigger.refresh() is expensive — debounce continuous resizes
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }, 200);
}

/* ---------- Fallback if WebGL is unavailable ---------- */
function showFallback() {
  const div = document.createElement("div");
  div.className = "no-webgl";
  div.innerHTML =
    "<p>This experience needs WebGL, which your browser has disabled.<br/>" +
    "The text sections below still work.</p>";
  document.body.appendChild(div);
}

/* ---------- Boot ---------- */
function boot() {
  try {
    initScene();
  } catch (e) {
    console.error(e);
    showFallback();
    loaderDone();
    return;
  }

  onResize();
  window.addEventListener("resize", onResize);

  loadBike(() => {
    loaderDone();
    initTextAnimations();
    initUI();
    initCursor();
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });

  animate();
}

boot();
