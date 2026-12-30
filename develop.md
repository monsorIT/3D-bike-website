# Bike 3D Website — Development Log

Scroll-driven 3D bike website: hero → zoom → engine → meter (dashboard) close-up → specs → CTA.
Stack: **Plain HTML/CSS/JS + Three.js + GSAP ScrollTrigger + Lenis** (no build step).

**Main bike model: `assets/sports_bike.glb`** ("Sports Bike" by Futurealiti, CC BY 4.0,
641k tris) — all scene code loads this file. Previous model kept in the repo
(`assets/sport-motorcycle.glb`) as a rollback option.

> Check off `[x]` when a task is done. Notes under each task record decisions made.

---

## 0. Assets

- [x] **0.1 Download a bike 3D model**
  - Final source: **vinish.dev free motorcycle library** (12 bikes, CC BY 4.0, no login,
    direct download) — chosen after earlier options proved too low-poly
- [x] **0.2 Upgrade model quality**
  - **Chosen model: `assets/sport-motorcycle.glb`** (user confirmed)
    - Fully-faired sports bike, 85,525 triangles, 51 materials, 18 texture maps
    - 3.6 MB GLB, real-world scale (metres), +Y up, facing +Z, origin between tyres
    - Animation-ready nodes: `Body`, `Fork`, `Wheel_Front`, `Wheel_Rear`,
      `Swingarm`, `Side_Stand` (real pivots — wheels roll, fork steers, bike leans)
    - Includes `dials` texture (1024×512 — actual gauge faces for the meter close-up),
      carbon, leather, rubber + normal maps
  - Backup models kept in `assets/` (user may swap later, one-line change):
    - `street-motorcycle.glb` (88.4k tris, naked roadster, colour dash)
    - `cafe-racer.glb` (84.1k tris, retro twin, wire wheels)
    - `cruiser-motorcycle.glb` (84.9k tris, V-twin cruiser)
  - If ever insufficient: photoreal 4K models on Sketchfab need a free account login
- [x] **0.3 Prepare model in scene**
  - Load `assets/sport-motorcycle.glb` via GLTFLoader ✅
  - Dashboard target computed from real bounding box (`dashPoint`, just behind windscreen)
  - `Fork` pivot used for micro-steer; wheels idle-spin, bike sways gently
  - Side stand rotated up so bike sits level on its wheels
- [x] **0.4 Model swap — photoreal "Sports Bike"** (user-supplied, Dec 24 2026)
  - File: `assets/sports_bike.glb` (34.6 MB, glTF binary v2, verified)
  - Source: Sketchfab — "Sports Bike" by **Futurealiti**; license **CC BY 4.0**
    (embedded in file metadata, checked) → footer credit updated
  - Specs: **641,501 triangles**, 29 meshes, 22 materials, 2 textures
    (one 4096², one 2048²) — photoreal, 7.5× the previous model's density
  - No named Fork/Wheel/Swingarm nodes (flat mesh list) → wheel-spin/fork-steer
    idle animations auto-skip (code uses getObjectByName || null); body sway remains
  - Robustness added in `main.js`: auto-normalize scale to ~2 m length and
    auto-ground the model (lowest point → y = 0) — works for any future swap
  - Old model kept: `assets/sport-motorcycle.glb` (rollback = one-line change)
- [x] **0.5 Web-optimize the bike model** — done with `gltfpack` (meshopt):
  **34.6 MB → 13.3 MB (-61%)**, geometry NOT simplified (all 641,501 triangles
  kept) — positions/normals/uvs quantized + compressed. `js/bike.js` now wires
  `MeshoptDecoder` from three's addons. Visually verified identical across
  hero/cockpit stages. Original uncompressed file kept outside the repo at
  `/tmp/opencode/sports_bike-ORIGINAL.glb` (user also has their own download);
  the old low-poly `sport-motorcycle.glb` remains in-repo as rollback.

## 1. Project scaffold

- [x] **1.1 Create `index.html`** — fixed canvas + 6 overlay stages (hero / zoom / engine /
  meter / specs / CTA) + loading screen + header nav + footer credit.
- [x] **1.2 Create `style.css`** — dark studio theme, Space Grotesk + Inter, responsive
  rules, reduced-motion support.
- [x] **1.3 Create `main.js`** — Three.js r164 via importmap:
  ACES tone mapping, RoomEnvironment PBR reflections, key + rim + warm fill lights,
  soft contact shadow on dark studio floor, fog for depth.
- [x] **1.4 Local server + smoke test** — `python3 -m http.server 8000`;
  verified via headless Chrome screenshots at every scroll stage.

## 2. Scroll choreography (core feature)

Scroll container ≈ 500vh; fixed canvas; GSAP timeline with `scrub` so the animation
plays forward AND backward with the scrollbar.

- [x] **2.1 Define camera keyframes** — all derived from the model's real bounding box
  so framing survives model swaps; hold-positions aligned to section centres
  (p = 0 / .25 / .50 / .75 / 1.0).
- [x] **2.2 Wire scroll-driven camera** — page scroll progress mapped through a
  piecewise smoothstep keyframe evaluator (camera position + look-at), fully
  reversible, no snapping.
- [x] **2.3 Idle motion** — wheels roll (faster during the zoom stage), fork
  micro-steers toward camera on the meter approach, gentle body sway.
- [x] **2.4 Scrub smoothing** — smoothstep easing per segment; scrub tween for text.
- [x] **2.5 Smooth scrolling** — Lenis inertia scroll synced to ScrollTrigger;
  anchor links glide via lenis.scrollTo; native fallback if Lenis unavailable.
- [x] **2.6 Cinematic FOV** — camera widens slightly at speed and compresses to
  ~34° during the cockpit close-up (dolly-zoom feel).

## 3. Text & UI overlays

- [x] **3.1 Hero copy** — APEX R9 + "Born to outrun the road." + scroll hint. ✅
- [x] **3.2 Meter section copy** — drafted: "Every ride, measured to perfection." +
  cockpit subtext — awaiting user's own text (task 5.2).
- [x] **3.3 Specs section** — grid: 1,099cc inline-four / 299 km/h / 3.1 s / 199 kg.
- [x] **3.4 CTA + footer** — "Book a test ride" button.
  Footer branding: **"© 2026 Apex Motorcycles — designed by Arif Tonoy"** (user's name,
  replacing the old credit, per user request). The CC BY 4.0 model license still
  requires attribution, so the vinish.dev credit remains as 45%-opacity fine print
  (`credit-model` class). Fully removing it would need a CC0 model swap. ✅
- [x] **3.5 Sync text animations** — each stage's text fades/slides in and out with
  scrubbed ScrollTriggers, windows matched to when content is centred on screen.
- [x] **3.6 Text legibility over the white bike** (user request) — layered text-shadows
  on titles/subtext, brighter body-text colour, and a soft radial dark vignette
  (`.stage-content::before`) behind every text block so white type separates from
  the white fairing without a hard panel.
- [x] **3.7 Professional polish pass** (researched from Awwwards bike-launch sites:
  Radian SOTD, Ducati Superleggera scrollytelling) —
  - New 6th stage **ENGINE** ("The heart of the apex", low side-front camera)
  - **Lenis inertia smooth-scrolling** synced with ScrollTrigger
  - Scroll progress bar (top) + stage indicator "04 — Cockpit" (bottom-left)
  - Spec values **count up** on entry; nav links get active underline + hover animation
  - **Marquee ticker** divider in specs stage
  - Feature chips (zoom) + cockpit mini-stats (meter) for richer content
  - Cinematic FOV dolly-zoom (compresses to 34° on the cockpit close-up)
  - Magnetic CTA button with shine sweep
  - Film-grain + vignette overlays, favicon, OG/meta tags
  - Scene: **mirror floor** (Reflector under dark glass), pulsing red accent ring,
    drifting dust motes
- [x] **3.8 Custom cursor** (user request) — default cursor replaced on mouse devices:
  red dot + trailing **sprocket ring** with inertia; morphs into a **white wrench**
  over links/buttons. Enabled on first real `mousemove` (touch devices unaffected),
  `html.cursor-on` class gates the CSS.
- [x] **3.9 Cursor vanish fix** (user-reported bug) — root causes:
  1. `document mouseleave` fires spuriously (scrollbar hover, layered elements
     during Lenis scroll) → custom cursor hid while native cursor was suppressed
     = nothing at all. Fixed: hide only on true window exit (`mouseout` with no
     `relatedTarget`, `window blur`), instant recovery via `mouseenter`.
  2. Red dot was invisible over red surfaces (CTA button) → added a dark halo
     ring around the dot; hover ring opacity raised 0.25 → 0.5.
  Also guarded the hover detector against non-Element event targets.
  Verified via scripted event tests: move → visible, spurious mouseout → stays
  visible, true window exit → hides, any later mousemove → always recovers.
- [x] **3.10 Drag-to-rotate the bike** (user request) — hero stage only
  (`scrollP < 0.1`), mouse devices: click-drag spins the bike with flick inertia
  (velocity persists after release, damped glide to stop), double-click glides
  back to the hero angle. Cursor turns accent-red when a grab is possible and
  while dragging; text selection suppressed during drag. Rotation composes with
  the idle sway (`userRotY * rotFactor + sway`) and **fades back to the canonical
  orientation as you scroll past the hero** so the scroll choreography (cockpit
  camera etc.) always meets the bike where it expects it. Touch devices
  unaffected (page scroll). Verified via scripted drag events (screenshot showed
  the bike rotated from its default hero angle).
- [x] **3.11 Drag reliability fix** (user reported drag not working) —
  listeners moved from canvas `mousedown`/`mousemove` to document
  `pointerdown`/`pointermove`/`pointerup` so the drag starts regardless of
  which overlay element is under the cursor; links/buttons/nav/footer excluded.
  OS reduce-motion no longer disables dragging (only the inertia glide is
  affected by it). If a stale cached `main.js` was the cause on the user's
  machine, a hard refresh (Ctrl+Shift+R) picks this up.
  **Root cause confirmed by hit-test:** `elementFromPoint` at the drag point
  returns the `.scroll-track` container (not the canvas), so the original
  canvas-attached `mousedown` never fired for real clicks. Document-level
  pointer listeners receive these events via bubbling — verified with a
  simulated drag through the real target path (screenshot: bike rotated).
- [x] **4.4 Performance pass** (user reported slowdown "after the cursor change")
  — diagnosed: the cursor adds two composited layers + one tiny rAF loop
  (negligible). The real cost arrived with the 641k-triangle model: main render
  + mirror pass + shadow pass ≈ 1.9M tris/frame. Applied:
  1. pixel ratio capped 2 → **1.5** (fewer fragment shading pixels)
  2. shadow map 2048 → **1024** (dark floor forgives it)
  3. **single shadow update per frame** (`shadowMap.autoUpdate = false` +
     `needsUpdate = true` per RAF) — previously shadows re-rendered for the
     mirror camera AND the main camera every frame

## 4. Polish & robustness

- [x] **4.1 Loading screen** — byte-level progress %, brand mark, fade-out on ready.
- [x] **4.2 Responsive** — portrait screens dolly the camera back (distScale), CSS
  breakpoints for grid/nav/footer; touch scroll drives the same scrub.
- [x] **4.3 Fallbacks** — WebGL failure → on-page message; GLB failure → loader error
  text; GSAP missing → camera still works, text stays readable.
- [ ] **4.4 Performance check** — pixel ratio capped at 2; FPS on a real mid-range
  device still to verify.
- [ ] **4.5 Browser test** — desktop verified via headless Chrome (all 5 stages
  screenshot-checked); Firefox + real mobile still to test.

## 5. Review loop (with user)

- [x] **5.1 First demo** — all 5 scroll stages screenshot-verified via headless Chrome;
  fixes applied: keyframe/section alignment, floor material, rim-light tint, meter
  camera aim, text fade windows, red fill light. **Awaiting user review.**
- [ ] **5.2 Replace drafted copy** with user's real text (meter section + bike name).
- [ ] **5.3 User feedback iteration** — colors, camera moves, pacing.

## 6. Production release

- [x] **6.1 Repo cleanup** — removed the 3 unused backup GLBs (~10 MB);
  `assets/` now ships only `sport-motorcycle.glb` (re-download URLs kept in
  task 0.2 above).
- [x] **6.2 README.md** — stages table, features, run + GitHub Pages deploy
  instructions, structure, tech, credits (vinish.dev CC BY 4.0), author Arif Tonoy.
- [x] **6.3 LICENSE** — MIT for the site code (© 2026 Arif Tonoy) with an explicit
  third-party-assets note for the CC BY 4.0 model.
- [x] **6.4 Repo files** — `.gitignore` (OS/logs/editor), `robots.txt`.
- [x] **6.5 SEO/social meta** — Twitter card tags added (title/description already
  present), theme-color, favicon.
- [x] **6.6 Final verification** — headless Chrome pass over all 6 stages,
  zero JS exceptions.
- [x] **6.7 Social sharing preview** (user request) — fresh stage screenshots
  captured; `assets/preview/og-hero.jpg` (1200×630, 55 KB) wired into
  `og:image`/`og:image:*`/`twitter:image`/`twitter:card: summary_large_image`
  with an alt text and a deploy note about switching to an absolute URL;
  README now opens with a hero/cockpit/engine screenshot table.
  Remaining relative-URL caveat: replace with absolute URL once the final
  GitHub Pages address is known.
- [x] **6.8 Professional file restructure** (user request) — the monolithic
  `style.css` + `main.js` split into focused modules (no build step — native
  ES modules):
  - `css/`: base (tokens/reset) · loader · header · stages · fx (HUD/cursor)
    · responsive (media queries)
  - `js/`: config (constants) · state (shared mutable state) · dom (DOM refs)
    · scene (renderer/lights/floor/ring/dust) · bike (GLB load + auto-fit) ·
    camera-rig (keyframes/evaluation) · motion (idle life + drag) ·
    ui (HUD/GSAP/smooth scroll/count-ups) · cursor · main (boot/render loop)
  - Two integration bugs caught & fixed during verification: missing `dom`
    re-export in main.js, missing `reduceMotion` import, and a leftover
    `dom.` reference in bike.js's onLoad that blocked the loader dismissal
  - Verified: all 10 modules pass syntax check, all 6 stages render,
    0 runtime exceptions, HUD/indicator/nav correct
  - README structure section updated to the new tree
- [x] **6.10 Go-live touches** (pre-Pages small fixes, user request):
  - README "Run locally" corrected (`cd 3D-bike-website`, clone command added)
  - **Live demo link** added at the top of the README
  - og:image/twitter:image/og:url switched to the **absolute Pages URL**
    (https://monsorit.github.io/3D-bike-website/) — scrapers now render the
    full preview card everywhere
  - `.nojekyll` added so GitHub Pages serves assets as-is
  - README deploy section rewritten to the one-click Pages setup
- [x] **6.11 LIVE 🚀** — Pages build was configured but never triggered
  (zero workflow runs despite settings being saved — Save button disabled).
  Fixed with an empty "Trigger GitHub Pages build" commit (a59c193) →
  "pages build and deployment" ran green → **site live at
  https://monsorit.github.io/3D-bike-website/** — verified end-to-end:
  index, all 10 JS modules, CSS, the 13.3 MB GLB and the og:image all
  return 200 with correct content.
- [x] **6.9 Final code review (pre-push)** — main.js read end-to-end:
  - Fixed stale header comment (old model path), duplicate/confused section
    numbering, removed unused vars (`tmpB`, `track`), moved `dragAnchor` into globals
  - Nav active-state updated in the render loop (removed the 300 ms `setInterval`)
  - Resize: ScrollTrigger refresh debounced (200 ms)
  - Drag: never sticks — `pointercancel` + window `blur` release the bike
  - GLB failure no longer traps the visitor: loader dismisses after 1.8 s and
    the text experience still runs
  - CSS: removed a duplicated `text-align` rule
  - develop.md stale references synced with the current model & 6-stage structure

---

## Key decisions

| Decision | Choice | Reason |
|---|---|---|
| Stack | HTML/CSS/JS + Three.js + GSAP | No build step; best fit for cinematic scroll site |
| Bike model | **Futurealiti "Sports Bike" (Sketchfab), CC BY 4.0, 641k tris, 34.6 MB** | User-supplied photoreal file; license verified via embedded metadata. Earlier vinish.dev model kept as rollback |
| Model credit | Fine-print "Sports Bike by Futurealiti (Sketchfab), CC BY 4.0" in footer | CC BY requires attribution; user name is the main branding |
| Site author | **Arif Tonoy** — footer + page title | User request |
| Bike name | APEX R9 (placeholder) | User chose "you invent a name" |
| Meter text | Drafted by me | User reviews and replaces |
| Scroll engine | GSAP ScrollTrigger scrub | Industry standard for scrollytelling; reversible animation |
