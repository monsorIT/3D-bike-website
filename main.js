/* ============================================================
   APEX R9 — main.js
   Three.js scene + scroll-driven camera choreography
   Bike: assets/sports_bike.glb ("Sports Bike" by Futurealiti,
   CC BY 4.0) — auto-scaled, auto-grounded, facing +Z
   ============================================================ */

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Reflector } from "three/addons/objects/Reflector.js";

/* ------------------------------------------------------------
   0. Globals
------------------------------------------------------------ */
const canvas = document.getElementById("scene");
const loaderEl = document.getElementById("loader");
const loaderFill = document.getElementById("loader-fill");
const loaderPct = document.getElementById("loader-pct");
const progressFill = document.getElementById("progress-fill");
const stageNumEl = document.getElementById("stage-num");
const stageNameEl = document.getElementById("stage-name");
const navLinks = [...document.querySelectorAll(".nav a")];
const NAV_MAP = { 3: "#meter", 4: "#specs", 5: "#cta" }; // stage idx -> href

const STAGE_NAMES = ["Overview", "Design", "Engine", "Cockpit", "Performance", "Own it"];

/* Which way the loaded bike faces: +1 = front toward +Z, -1 = front toward -Z.
   (Checked per model — drives the cockpit camera placement.) */
const MODEL_FACING = 1;

const BG = new THREE.Color("#0a0a0d");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let renderer, scene, camera, bike, bikeParts = {};
let ring, dust;

/* Drag-to-rotate (hero stage) */
let userRotY = 0;      // user-applied Y rotation
let rotVel = 0;        // spin inertia (rad/frame)
let dragging = false;
let resetLerp = false; // returning to 0 after double-click
let dragAnchor = 0;
let keyframes = [];          // camera keyframes (built from bike bbox)
let dashPoint = new THREE.Vector3();
let distScale = 1;           // portrait screens push camera back
const clock = new THREE.Clock();
let scrollP = 0;             // 0..1 page scroll progress

/* ------------------------------------------------------------
   1. Renderer / scene / camera
------------------------------------------------------------ */
function initScene() {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // updated once per frame in animate()
  // (the mirror floor triggers a second render per frame — without this,
  //  the 641k-triangle bike would be walked for shadows twice every frame)

  scene = new THREE.Scene();
  scene.background = BG;
  scene.fog = new THREE.Fog(BG, 9, 26);

  camera = new THREE.PerspectiveCamera(
    42,
    window.innerWidth / window.innerHeight,
    0.1,
    80
  );

  // Studio environment (PBR reflections)
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;

  // Key light
  const key = new THREE.DirectionalLight("#ffffff", 2.4);
  key.position.set(3.5, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); // dark floor forgives the lower res — big GPU saving
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 20;
  key.shadow.camera.left = -5;
  key.shadow.camera.right = 5;
  key.shadow.camera.top = 5;
  key.shadow.camera.bottom = -5;
  key.shadow.bias = -0.0004;
  scene.add(key);

  // Cool rim light from behind (kept subtle — strong rim tint bleeds onto paint)
  const rim = new THREE.DirectionalLight("#8fa3ff", 0.6);
  rim.position.set(-4, 3, -6);
  scene.add(rim);

  // Warm low fill to lift the front
  const fill = new THREE.PointLight("#ff6a5e", 1.6, 8);
  fill.position.set(-2.5, 0.9, 3.5);
  scene.add(fill);

  // Reflective studio floor — mirror layer under a dark glass layer
  const mirror = new Reflector(new THREE.CircleGeometry(9, 64), {
    clipBias: 0.003,
    textureWidth: 512,
    textureHeight: 512,
    color: 0x555555,
  });
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.y = 0.0;
  scene.add(mirror);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(30, 64),
    new THREE.MeshStandardMaterial({
      color: "#131317",
      roughness: 0.9,
      metalness: 0.05,
      transparent: true,
      opacity: 0.82,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.012;
  floor.receiveShadow = true;
  scene.add(floor);

  // Glowing accent ring under the bike
  ring = new THREE.Mesh(
    new THREE.RingGeometry(1.42, 1.45, 128),
    new THREE.MeshBasicMaterial({
      color: 0xe8483f,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  scene.add(ring);

  // Atmospheric dust motes
  const dustCount = 260;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 9;
    dustPos[i * 3 + 1] = Math.random() * 2.6;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 9;
  }
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0x9aa4c8,
      size: 0.014,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      sizeAttenuation: true,
    })
  );
  scene.add(dust);
}

/* ------------------------------------------------------------
   2. Load the bike
------------------------------------------------------------ */
function loadBike(onReady) {
  const manager = new THREE.LoadingManager();
  const gltfLoader = new GLTFLoader(manager);

  manager.onProgress = (_url, loaded, total) => {
    const pct = Math.round((loaded / total) * 100);
    loaderFill.style.width = pct + "%";
    loaderPct.textContent = pct + "%";
  };

  manager.onLoad = () => {
    loaderFill.style.width = "100%";
    loaderPct.textContent = "100%";
    onReady();
  };

  manager.onError = (url) => {
    loaderPct.textContent = "Model failed to load: " + url;
  };

  gltfLoader.load(
    "assets/sports_bike.glb",
    (gltf) => {
      bike = gltf.scene;
      bike.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      scene.add(bike);

      // Auto-fit: normalize scale (~2 m bike length) and ground the bike so
      // its lowest point sits exactly on the floor — works with any model
      const box = new THREE.Box3().setFromObject(bike);
      const size = box.getSize(new THREE.Vector3());
      if (size.z > 4 || size.z < 0.8) {
        const s = 2.02 / size.z;
        bike.scale.setScalar(s);
        box.setFromObject(bike);
      }
      const lifted = new THREE.Box3().setFromObject(bike);
      bike.position.y -= lifted.min.y;

      // Collect animation-ready nodes (may be absent — code skips missing ones)
      ["Body", "Fork", "Wheel_Front", "Wheel_Rear", "Swingarm", "Side_Stand"]
        .forEach((name) => (bikeParts[name] = bike.getObjectByName(name) || null));

      if (bikeParts.Side_Stand) bikeParts.Side_Stand.rotation.x = -1.2;

      buildCameraKeyframes();
    },
    (xhr) => {
      // byte-level progress for this single asset
      if (xhr.total > 0) {
        const pct = Math.round((xhr.loaded / xhr.total) * 100);
        loaderFill.style.width = pct + "%";
        loaderPct.textContent = pct + "%";
      }
    },
    (err) => {
      console.error("GLB load error:", err);
      loaderPct.textContent = "Model failed — showing text version";
      // Don't trap the visitor on the loading screen: reveal the text site
      setTimeout(() => onReady(), 1800);
    }
  );
}

/* ------------------------------------------------------------
   3. Camera keyframes — derived from the bike's real bounding box
      so framing stays correct even if the model changes later
------------------------------------------------------------ */
function buildCameraKeyframes() {
  const box = new THREE.Box3().setFromObject(bike);
  const size = box.getSize(new THREE.Vector3()); // ~2.0 long, ~1.17 high
  const center = box.getCenter(new THREE.Vector3());

  const L = size.z;   // length (front = +Z)
  const H = size.y;   // height
  const cx = center.x, cy = center.y, cz = center.z;

  // Dashboard / instrument cluster: just behind the windscreen, below mirror line
  dashPoint.set(
    cx,
    box.min.y + H * 0.78,
    MODEL_FACING > 0 ? box.max.z - L * 0.3 : box.min.z + L * 0.3
  );

  const y0 = box.min.y; // ground line
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const K = (at, pos, tgt) => ({ at, pos, tgt });
  const F = MODEL_FACING;

  keyframes = [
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
    K(0.60, dashPoint.clone().add(V(0.06, 0.30, -0.58 * F)), dashPoint.clone()),
    K(0.70, dashPoint.clone().add(V(0.04, 0.24, -0.40 * F)), dashPoint.clone()),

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

function evaluateCamera(p) {
  if (!keyframes.length) return;
  const k = keyframes;
  let i = 0;
  while (i < k.length - 2 && p >= k[i + 1].at) i++;

  const a = k[i], b = k[i + 1];
  const span = Math.max(b.at - a.at, 1e-5);
  let u = THREE.MathUtils.clamp((p - a.at) / span, 0, 1);
  u = u * u * (3 - 2 * u); // smoothstep

  tmpPos.lerpVectors(a.pos, b.pos, u);
  tmpTgt.lerpVectors(a.tgt, b.tgt, u);

  // Portrait screens: dolly everything back from the target
  tmpA.subVectors(tmpPos, tmpTgt).multiplyScalar(distScale);
  camera.position.copy(tmpTgt).add(tmpA);
  camera.lookAt(tmpTgt);
}

/* ------------------------------------------------------------
   4. Idle life — wheels roll, fork micro-steers, body breathes
------------------------------------------------------------ */
const WHEEL_R = 0.31; // approx tyre radius (metres)

function idleLife(t, delta, p) {
  if (!bike) return;

  // Wheel spin: slow idle, faster while the zoom stage (0.20–0.30) plays
  const zoomWindow = smooth01((p - 0.16) / 0.06) * (1 - smooth01((p - 0.30) / 0.08));
  const speed = reduceMotion ? 0 : 0.55 + zoomWindow * 7;
  const dRot = (speed * delta) / WHEEL_R;
  if (bikeParts.Wheel_Front) bikeParts.Wheel_Front.rotation.x += dRot;
  if (bikeParts.Wheel_Rear) bikeParts.Wheel_Rear.rotation.x += dRot;

  // Fork micro-steer, growing while approaching the meter stage
  const meterIn = smooth01((p - 0.50) / 0.10) * (1 - smooth01((p - 0.70) / 0.10));
  const steer = reduceMotion
    ? 0
    : Math.sin(t * 0.6) * 0.02 + meterIn * 0.16 + zoomWindow * Math.sin(t * 2) * 0.05;
  if (bikeParts.Fork) bikeParts.Fork.rotation.y = steer;

  // Gentle body sway so the bike never looks frozen (+ user drag rotation).
  // The user rotation fades out as you scroll past the hero so the scroll
  // choreography always meets the bike in its canonical orientation.
  const rotFactor = 1 - smooth01((p - 0.10) / 0.12);
  if (!reduceMotion) {
    bike.rotation.y = userRotY * rotFactor + Math.sin(t * 0.25) * 0.035;
    bike.position.y = Math.sin(t * 0.8) * 0.006;
  } else {
    bike.rotation.y = userRotY * rotFactor;
  }

  // Spin inertia: keeps rotating after release, gliding to a stop
  if (!dragging) {
    if (resetLerp) {
      userRotY += (0 - userRotY) * Math.min(1, delta * 6);
      if (Math.abs(userRotY) < 0.002) { userRotY = 0; resetLerp = false; }
    } else if (Math.abs(rotVel) > 0.0004) {
      userRotY += rotVel;
      rotVel *= Math.pow(0.93, delta * 60);
    } else {
      rotVel = 0;
    }
  }
}

function smooth01(x) {
  return THREE.MathUtils.clamp(x, 0, 1);
}

/* ------------------------------------------------------------
   5. Render loop
------------------------------------------------------------ */
function pageProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 ? THREE.MathUtils.clamp(window.scrollY / max, 0, 1) : 0;
}

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  const t = clock.getElapsedTime();
  scrollP = pageProgress();

  evaluateCamera(scrollP);
  idleLife(t, delta, scrollP);

  // single shadow update per frame (see shadowMap.autoUpdate note in init)
  if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true;

  // Cinematic FOV: widen slightly at speed, compress on the cockpit close-up
  if (bike && !reduceMotion) {
    const meterIn = smooth01((scrollP - 0.50) / 0.10) * (1 - smooth01((scrollP - 0.70) / 0.10));
    const targetFov = 42 - meterIn * 8;
    if (Math.abs(camera.fov - targetFov) > 0.01) {
      camera.fov += (targetFov - camera.fov) * 0.08;
      camera.updateProjectionMatrix();
    }
  }

  // Ring pulse + drifting dust
  if (ring && !reduceMotion) {
    ring.material.opacity = 0.22 + Math.sin(t * 1.4) * 0.12;
    ring.scale.setScalar(1 + Math.sin(t * 1.4) * 0.006);
  }
  if (dust && !reduceMotion) {
    dust.rotation.y = t * 0.02;
    dust.position.y = Math.sin(t * 0.35) * 0.06;
  }

  // UI: progress bar + stage indicator + nav active state
  if (progressFill) progressFill.style.transform = `scaleX(${scrollP})`;
  const stageIdx = Math.min(5, Math.floor(scrollP * 5.999));
  if (stageNameEl) {
    const num = String(stageIdx + 1).padStart(2, "0");
    if (stageNumEl.textContent !== num) {
      stageNumEl.textContent = num;
      stageNameEl.textContent = STAGE_NAMES[stageIdx];
    }
  }
  if (navLinks.length) {
    const href = NAV_MAP[stageIdx];
    navLinks.forEach((a) =>
      a.classList.toggle("active", href === a.getAttribute("href"))
    );
  }

  // Subtle camera breathing
  if (!reduceMotion && bike) {
    camera.position.y += Math.sin(t * 0.5) * 0.006;
  }

  renderer.render(scene, camera);
}

/* ------------------------------------------------------------
   6. UI engine — smooth scroll, count-ups, magnetic CTA
------------------------------------------------------------ */
function initUI() {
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

/* ------------------------------------------------------------
   7. Custom cursor — sprocket ring + wrench on interactive hover
------------------------------------------------------------ */
function initCursor() {
  const dot = document.getElementById("cursor-dot");
  const ring = document.getElementById("cursor");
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

/* ------------------------------------------------------------
   7b. Text overlays (GSAP ScrollTrigger, scrubbed both ways)
------------------------------------------------------------ */
function initTextAnimations() {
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

/* ------------------------------------------------------------
   8. Resize / viewport handling
------------------------------------------------------------ */
let resizeTimer = 0;
function onResize() {
  const aspect = window.innerWidth / window.innerHeight;
  distScale = aspect < 0.9 ? 1.5 : aspect < 1.3 ? 1.15 : 1;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  // ScrollTrigger.refresh() is expensive — debounce continuous resizes
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }, 200);
}

/* ------------------------------------------------------------
   9. Drag-to-rotate the bike (hero stage only, mouse devices)
------------------------------------------------------------ */
function initDragRotate() {
  if (!window.matchMedia("(pointer: fine)").matches) return;
  const cursor = document.getElementById("cursor");

  // Attach to the document (not just the canvas) so the drag always starts,
  // no matter which overlay element sits under the cursor. Interactive
  // elements (links/buttons/nav/footer) are excluded.
  document.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.pointerType === "touch") return;
    if (scrollP > 0.1) return; // hero stage only
    const t = e.target instanceof Element ? e.target : null;
    if (t && t.closest("a, button, .site-header, .site-footer, .stage-indicator")) return;
    dragging = true;
    dragAnchor = e.clientX;
    rotVel = 0;
    resetLerp = false;
    document.body.classList.add("dragging");
    cursor && cursor.classList.add("dragging");
  });

  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragAnchor;
    dragAnchor = e.clientX;
    userRotY += dx * 0.008;
    rotVel = THREE.MathUtils.clamp(dx * 0.008, -0.22, 0.22); // flick inertia
  });

  window.addEventListener("pointerup", (e) => {
    if (!dragging || e.pointerType === "touch") return;
    dragging = false;
    document.body.classList.remove("dragging");
    cursor && cursor.classList.remove("dragging");
  });
  // Never get stuck in drag mode: pointer cancelled (alt-tab, touch glitch)
  // or the window losing focus mid-drag both release the bike
  window.addEventListener("pointercancel", () => {
    dragging = false;
    document.body.classList.remove("dragging");
    cursor && cursor.classList.remove("dragging");
  });
  window.addEventListener("blur", () => {
    dragging = false;
    document.body.classList.remove("dragging");
    cursor && cursor.classList.remove("dragging");
  });

  // Double-click: glide back to the hero angle
  document.addEventListener("dblclick", (e) => {
    if (scrollP > 0.1) return;
    if (e.target instanceof Element && e.target.closest("a, button")) return;
    resetLerp = true;
    rotVel = 0;
  });

  // Show the sprocket ring in accent color when a grab is possible
  document.addEventListener("mouseover", (e) => {
    if (!(e.target instanceof Element) || !cursor) return;
    cursor.classList.toggle(
      "grabbable",
      scrollP < 0.1 &&
        !(e.target.closest("a, button, .site-header, .site-footer, .stage-indicator"))
    );
  });
}

/* ------------------------------------------------------------
   10. Fallback if WebGL is unavailable
------------------------------------------------------------ */
function showFallback() {
  const div = document.createElement("div");
  div.className = "no-webgl";
  div.innerHTML =
    "<p>This experience needs WebGL, which your browser has disabled.<br/>" +
    "The text sections below still work.</p>";
  document.body.appendChild(div);
}

/* ------------------------------------------------------------
   11. Boot
------------------------------------------------------------ */
function boot() {
  try {
    initScene();
  } catch (e) {
    console.error(e);
    showFallback();
    loaderEl.classList.add("done");
    return;
  }

  onResize();
  window.addEventListener("resize", onResize);

  loadBike(() => {
    loaderEl.classList.add("done");
    initTextAnimations();
    initUI();
    initCursor();
    initDragRotate();
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });

  animate();
}

boot();
