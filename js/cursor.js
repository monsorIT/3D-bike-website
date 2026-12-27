/* ============================================================
   APEX R9 — cursor.js
   Bike-themed custom cursor: sprocket ring trails a red dot;
   morphs into a wrench over interactive elements
   ============================================================ */

import { dom } from "./dom.js";

export function initCursor() {
  const dot = dom.cursorDotEl;
  const ring = dom.cursorEl;
  if (!dot || !ring) return;

  let mx = window.innerWidth / 2, my = window.innerHeight / 2;
  let rx = mx, ry = my;
  let enabled = false;

  document.addEventListener("mousemove", (e) => {
    mx = e.clientX;
    my = e.clientY;
    if (!enabled) {
      // first real mouse event → this device has a mouse
      enabled = true;
      document.documentElement.classList.add("cursor-on");
    }
    // any movement restores visibility (guarantees recovery from any hide)
    dot.classList.remove("hidden");
    ring.classList.remove("hidden");
  });

  // Hide ONLY when the pointer truly leaves the window.
  // (document "mouseleave" fires spuriously — e.g. scrollbar hover or layered
  // elements during smooth scroll — which made the cursor vanish for users.)
  const hide = () => {
    dot.classList.add("hidden");
    ring.classList.add("hidden");
  };
  const show = () => {
    dot.classList.remove("hidden");
    ring.classList.remove("hidden");
  };
  document.addEventListener("mouseout", (e) => {
    if (!e.relatedTarget && !e.toElement) hide(); // no target = left the window
  });
  document.addEventListener("mouseenter", show); // instant recovery on re-entry
  window.addEventListener("blur", hide);
  window.addEventListener("focus", show);
  document.addEventListener("mouseover", (e) => {
    if (!(e.target instanceof Element)) return;
    const interactive = e.target.closest("a, button");
    ring.classList.toggle("hovering", !!interactive);
  });

  (function follow() {
    requestAnimationFrame(follow);
    rx += (mx - rx) * 0.16; // ring trails the dot with inertia
    ry += (my - ry) * 0.16;
    ring.style.transform = `translate3d(${rx - 22}px, ${ry - 22}px, 0)`;
    dot.style.transform = `translate3d(${mx - 3}px, ${my - 3}px, 0)`;
  })();
}
