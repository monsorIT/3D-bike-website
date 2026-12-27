/* ============================================================
   APEX R9 — motion.js
   Idle life (wheel spin, fork steer, body sway) + drag-to-rotate
   ============================================================ */

import * as THREE from "three";
import { state, reduceMotion } from "./state.js";
import { WHEEL_R } from "./config.js";
import { dom } from "./dom.js";

export function idleLife(t, delta, p) {
  if (!state.bike) return;

  // Wheel spin: slow idle, faster while the zoom stage (0.20–0.30) plays
  const zoomWindow = smooth01((p - 0.16) / 0.06) * (1 - smooth01((p - 0.30) / 0.08));
  const speed = reduceMotion ? 0 : 0.55 + zoomWindow * 7;
  const dRot = (speed * delta) / WHEEL_R;
  if (state.bikeParts.Wheel_Front) state.bikeParts.Wheel_Front.rotation.x += dRot;
  if (state.bikeParts.Wheel_Rear) state.bikeParts.Wheel_Rear.rotation.x += dRot;

  // Fork micro-steer, growing while approaching the meter stage
  const meterIn = smooth01((p - 0.50) / 0.10) * (1 - smooth01((p - 0.70) / 0.10));
  const steer = reduceMotion
    ? 0
    : Math.sin(t * 0.6) * 0.02 + meterIn * 0.16 + zoomWindow * Math.sin(t * 2) * 0.05;
  if (state.bikeParts.Fork) state.bikeParts.Fork.rotation.y = steer;

  // Gentle body sway so the bike never looks frozen (+ user drag rotation).
  // The user rotation fades out as you scroll past the hero so the scroll
  // choreography always meets the bike in its canonical orientation.
  const rotFactor = 1 - smooth01((p - 0.10) / 0.12);
  if (!reduceMotion) {
    state.bike.rotation.y = state.userRotY * rotFactor + Math.sin(t * 0.25) * 0.035;
    state.bike.position.y = Math.sin(t * 0.8) * 0.006;
  } else {
    state.bike.rotation.y = state.userRotY * rotFactor;
  }

  // Spin inertia: keeps rotating after release, gliding to a stop
  if (!state.dragging) {
    if (state.resetLerp) {
      state.userRotY += (0 - state.userRotY) * Math.min(1, delta * 6);
      if (Math.abs(state.userRotY) < 0.002) { state.userRotY = 0; state.resetLerp = false; }
    } else if (Math.abs(state.rotVel) > 0.0004) {
      state.userRotY += state.rotVel;
      state.rotVel *= Math.pow(0.93, delta * 60);
    } else {
      state.rotVel = 0;
    }
  }
}

export function smooth01(x) {
  return THREE.MathUtils.clamp(x, 0, 1);
}

/* ------------------------------------------------------------
   Drag-to-rotate the bike (hero stage only, mouse devices)
------------------------------------------------------------ */
export function initDragRotate() {
  if (!window.matchMedia("(pointer: fine)").matches) return;
  const cursor = dom.cursorEl;

  const endDrag = () => {
    state.dragging = false;
    document.body.classList.remove("dragging");
    cursor && cursor.classList.remove("dragging");
  };

  // Attach to the document (not just the canvas) so the drag always starts,
  // no matter which overlay element sits under the cursor. Interactive
  // elements (links/buttons/nav/footer) are excluded.
  document.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.pointerType === "touch") return;
    if (state.scrollP > 0.1) return; // hero stage only
    const t = e.target instanceof Element ? e.target : null;
    if (t && t.closest("a, button, .site-header, .site-footer, .stage-indicator")) return;
    state.dragging = true;
    state.dragAnchor = e.clientX;
    state.rotVel = 0;
    state.resetLerp = false;
    document.body.classList.add("dragging");
    cursor && cursor.classList.add("dragging");
  });

  window.addEventListener("pointermove", (e) => {
    if (!state.dragging) return;
    const dx = e.clientX - state.dragAnchor;
    state.dragAnchor = e.clientX;
    state.userRotY += dx * 0.008;
    state.rotVel = THREE.MathUtils.clamp(dx * 0.008, -0.22, 0.22); // flick inertia
  });

  window.addEventListener("pointerup", (e) => {
    if (!state.dragging || e.pointerType === "touch") return;
    endDrag();
  });
  // Never get stuck in drag mode: pointer cancelled (alt-tab, touch glitch)
  // or the window losing focus mid-drag both release the bike
  window.addEventListener("pointercancel", endDrag);
  window.addEventListener("blur", endDrag);

  // Double-click: glide back to the hero angle
  document.addEventListener("dblclick", (e) => {
    if (state.scrollP > 0.1) return;
    if (e.target instanceof Element && e.target.closest("a, button")) return;
    state.resetLerp = true;
    state.rotVel = 0;
  });

  // Show the sprocket ring in accent color when a grab is possible
  document.addEventListener("mouseover", (e) => {
    if (!(e.target instanceof Element) || !cursor) return;
    cursor.classList.toggle(
      "grabbable",
      state.scrollP < 0.1 &&
        !(e.target.closest("a, button, .site-header, .site-footer, .stage-indicator"))
    );
  });
}
