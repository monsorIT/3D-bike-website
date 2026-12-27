/* ============================================================
   APEX R9 — ui.js
   HUD (loader, progress, stage indicator, nav), GSAP text
   animations, smooth scroll, count-ups, magnetic CTA
   ============================================================ */

import { state, reduceMotion } from "./state.js";
import { STAGE_NAMES } from "./config.js";
import { dom } from "./dom.js";

/* ---------- HUD updates (called every frame from main.js) ---------- */
export function updateHUD() {
  const scrollP = state.scrollP;

  if (dom.progressFill) dom.progressFill.style.transform = `scaleX(${scrollP})`;

  const stageIdx = Math.min(5, Math.floor(scrollP * 5.999));
  if (dom.stageNameEl) {
    const num = String(stageIdx + 1).padStart(2, "0");
    if (dom.stageNumEl.textContent !== num) {
      dom.stageNumEl.textContent = num;
      dom.stageNameEl.textContent = STAGE_NAMES[stageIdx];
    }
  }

  // Nav active state follows the current stage
  document.querySelectorAll(".nav a").forEach((a) => {
    const href = stageIdx === 3 ? "#meter" : stageIdx === 4 ? "#specs" : stageIdx === 5 ? "#cta" : null;
    a.classList.toggle("active", href === a.getAttribute("href"));
  });
}

/* ---------- Loader helpers ---------- */
export function setProgress(pct) {
  dom.loaderFill.style.width = pct + "%";
  dom.loaderPct.textContent = pct + "%";
}

export function loaderDone() {
  dom.loaderEl.classList.add("done");
}

/* ---------- GSAP text overlays (scrubbed both ways) ---------- */
export function initTextAnimations() {
  if (!window.gsap || !window.ScrollTrigger) return; // graceful degrade
  gsap.registerPlugin(ScrollTrigger);

  document.querySelectorAll(".stage").forEach((sec) => {
    const content = sec.querySelector(".stage-content");
    if (!content) return;

    // Fade in while the section slides up into view
    gsap.fromTo(
      content,
      { opacity: 0, y: 70 },
      {
        opacity: 1,
        y: 0,
        ease: "none",
        scrollTrigger: {
          trigger: sec,
          start: "top 68%",
          end: "top 12%",
          scrub: true,
        },
      }
    );

    // Fade out as the section slides away above (skip CTA — it owns the page end)
    if (!sec.classList.contains("stage-cta")) {
      gsap.to(content, {
        opacity: 0,
        y: -50,
        ease: "none",
        scrollTrigger: {
          trigger: sec,
          start: "bottom 92%",
          end: "bottom 52%",
          scrub: true,
        },
      });
    }
  });
}

/* ---------- UI engine: smooth scroll, count-ups, magnetic CTA ---------- */
export function initUI() {
  // Lenis inertia scrolling, synced with ScrollTrigger
  let lenis = null;
  if (window.Lenis && window.gsap && !reduceMotion) {
    lenis = new Lenis({ lerp: 0.09 });
    lenis.on("scroll", () => window.ScrollTrigger && ScrollTrigger.update());
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // Anchor links glide to their stage
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id.length < 2) return;
      const el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(el, { duration: 1.6 });
      else el.scrollIntoView({ behavior: "smooth" });
    });
  });

  // Spec values count up when the dossier enters
  if (window.gsap) {
    document.querySelectorAll(".spec-value").forEach((el) => {
      const target = parseFloat(el.dataset.count || "0");
      const decimals = parseInt(el.dataset.decimals || "0", 10);
      const suffix = el.dataset.suffix || "";
      const obj = { v: 0 };
      gsap.to(obj, {
        v: target,
        duration: 1.8,
        ease: "power2.out",
        onUpdate: () => {
          const n = decimals
            ? obj.v.toFixed(decimals)
            : Math.round(obj.v).toLocaleString("en-US");
          el.textContent = n + suffix;
        },
        scrollTrigger: {
          trigger: el,
          start: "top 85%",
          once: true,
        },
      });
    });
  }

  // Magnetic CTA button
  const btn = document.querySelector(".cta-btn");
  if (btn && !reduceMotion && matchMedia("(pointer: fine)").matches) {
    btn.addEventListener("mousemove", (e) => {
      const r = btn.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      btn.style.transform = `translate(${dx * 0.18}px, ${dy * 0.28}px)`;
    });
    btn.addEventListener("mouseleave", () => {
      btn.style.transform = "";
    });
  }
}
