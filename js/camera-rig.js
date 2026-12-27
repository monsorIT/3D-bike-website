/* ============================================================
   APEX R9 — camera-rig.js
   Scroll-driven camera choreography: keyframes built from the
   bike's real bounding box, so framing survives model swaps
   ============================================================ */

import * as THREE from "three";
import { state } from "./state.js";
import { MODEL_FACING } from "./config.js";

export function buildCameraKeyframes() {
  const bike = state.bike;
  const box = new THREE.Box3().setFromObject(bike);
  const size = box.getSize(new THREE.Vector3()); // ~2.0 long, ~1.17 high
  const center = box.getCenter(new THREE.Vector3());

  const L = size.z;   // length (front = +Z)
  const H = size.y;   // height
  const cx = center.x, cy = center.y, cz = center.z;

  // Dashboard / instrument cluster: just behind the windscreen, below mirror line
  state.dashPoint.set(
    cx,
    box.min.y + H * 0.78,
    MODEL_FACING > 0 ? box.max.z - L * 0.3 : box.min.z + L * 0.3
  );

  const y0 = box.min.y; // ground line
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const K = (at, pos, tgt) => ({ at, pos, tgt });
  const F = MODEL_FACING;

  state.keyframes = [
    // STAGE 1 · hero — wide 3/4 front beauty shot, bike low in frame under the title
    K(0.0,  V(cx + 2.3, cy + 0.85, cz + 3.6), V(cx, H * 0.78, cz)),
    K(0.14, V(cx + 1.7, cy + 0.65, cz + 3.0), V(cx, H * 0.76, cz)),

    // STAGE 2 · zoom — glide in toward the tank (section centred at p = 0.20)
    K(0.20, V(cx + 1.1, cy + 0.05, cz + 1.95), V(cx, H * 0.55, cz + L * 0.06)),
    K(0.30, V(cx + 0.9, cy - 0.05, cz + 1.7), V(cx, H * 0.55, cz + L * 0.08)),

    // STAGE 3 · engine — low side-front view of the motor (p = 0.40)
    K(0.40, V(cx - 0.95, y0 + H * 0.48, cz + 1.3), V(cx, y0 + H * 0.34, cz)),
    K(0.50, V(cx - 0.62, y0 + H * 0.42, cz + 0.95), V(cx, y0 + H * 0.30, cz)),

    // STAGE 4 · meter — RIDER'S-EYE view: camera sits behind the bars at the
    // driver's eye height, looking forward down at the cluster (p = 0.60)
    K(0.60, state.dashPoint.clone().add(V(0.06, 0.30, -0.58 * F)), state.dashPoint.clone()),
    K(0.70, state.dashPoint.clone().add(V(0.04, 0.24, -0.40 * F)), state.dashPoint.clone()),

    // STAGE 5 · specs — pull back to a reveal (p = 0.80)
    K(0.80, V(cx - 2.3, cy + 0.30, cz + 3.4), V(cx, H * 0.48, cz)),
    K(0.90, V(cx - 1.8, cy + 0.20, cz + 3.9), V(cx, H * 0.48, cz)),

    // STAGE 6 · cta — slow rear-quarter drift (p = 1.0)
    K(1.0,  V(cx + 0.85, cy + 0.25, cz - 4.4), V(cx, H * 0.42, cz)),
  ];
}

/* Piecewise smoothstep evaluation of the keyframe list */
const tmpPos = new THREE.Vector3();
const tmpTgt = new THREE.Vector3();
const tmpA = new THREE.Vector3();

export function evaluateCamera(p) {
  if (!state.keyframes.length) return;
  const k = state.keyframes;
  let i = 0;
  while (i < k.length - 2 && p >= k[i + 1].at) i++;

  const a = k[i], b = k[i + 1];
  const span = Math.max(b.at - a.at, 1e-5);
  let u = THREE.MathUtils.clamp((p - a.at) / span, 0, 1);
  u = u * u * (3 - 2 * u); // smoothstep

  tmpPos.lerpVectors(a.pos, b.pos, u);
  tmpTgt.lerpVectors(a.tgt, b.tgt, u);

  // Portrait screens: dolly everything back from the target
  tmpA.subVectors(tmpPos, tmpTgt).multiplyScalar(state.distScale);
  state.camera.position.copy(tmpTgt).add(tmpA);
  state.camera.lookAt(tmpTgt);
}
