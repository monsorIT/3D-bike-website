# APEX R9 — 3D Scroll Experience

🔗 **[Live demo → https://monsorit.github.io/3D-bike-website/](https://monsorit.github.io/3D-bike-website/)**

A cinematic, scroll-driven product website for a concept sports bike, built with
**Three.js + GSAP ScrollTrigger + Lenis**. No build step, no frameworks — plain
HTML/CSS/JS.

| | |
|---|---|
| ![Hero](assets/preview/screen-hero.jpg) | ![Cockpit](assets/preview/screen-meter.jpg) |
| ![Engine](assets/preview/screen-engine.jpg) | *Six scroll-driven stages, one continuous camera move.* |

A 3D bike opens the page; scrolling brings it closer, dives into the cockpit's
digital cluster, reveals the engine, then pulls back into a spec dossier and a
final call-to-action — all fully reversible, scrubbed frame-by-frame to the
scrollbar.

**Designed & built by [Arif Tonoy](https://github.com/ariftonoy).**

---

## Stages

| # | Stage | Camera | Content |
|---|-------|--------|---------|
| 01 | Overview | wide ¾ front beauty shot | APEX R9 hero title |
| 02 | Design | glide to the tank | "Sculpted in motion" + feature chips |
| 03 | Engine | low side-front shot | "The heart of the apex" |
| 04 | Cockpit | telephoto dive into the dash | "Every ride, measured to perfection" + mini-stats |
| 05 | Performance | pull-back reveal | spec grid with count-up + marquee ticker |
| 06 | Own it | slow rear-quarter drift | Book a test ride |

## Features

- Scroll-scrubbed camera choreography (reversible, no snapping)
- Real-time mirror floor, pulsing accent ring, atmospheric dust motes
- Cinematic FOV dolly-zoom on the cockpit close-up
- **Drag-to-rotate** the bike on the hero stage (flick inertia, double-click reset)
- Rider's-eye cockpit camera — the dash shown exactly as the driver sees it
- Lenis inertia smooth-scrolling, synced with ScrollTrigger
- Spec numbers count up; text fades/slides in sync with the camera
- Custom bike-themed cursor (sprocket ring → wrench on links)
- Film grain + vignette grading, loading screen with byte-level progress
- Responsive (portrait cameras dollied back), reduced-motion support,
  WebGL/asset fallbacks

## Run locally

```bash
git clone https://github.com/monsorIT/3D-bike-website.git
cd 3D-bike-website
python3 -m http.server 8000
# open http://localhost:8000
```

Any static file server works (`npx serve`, VS Code Live Server, …).
A server is required because the model loads via `fetch`.

> The bike model ships **meshopt-compressed** (34.6 MB → 13.3 MB, geometry
> untouched) — decoded in-browser by `MeshoptDecoder`, wired in `js/bike.js`.

## Deploy (GitHub Pages)

Enabled via: Settings → Pages → Source: **Deploy from a branch** →
Branch: **main**, Folder: **/ (root)** → Save.

Live at: **https://monsorit.github.io/3D-bike-website/**

Works on Netlify / Vercel / Cloudflare Pages as-is (drag & drop the folder).

## Structure

```
├── index.html                 # page markup + 6 scroll stages
├── css/                       # styles, split by concern
│   ├── base.css               # design tokens, reset, canvas
│   ├── loader.css             # boot loading screen
│   ├── header.css             # brand + stage-aware navigation
│   ├── stages.css             # the six stages, specs, marquee, CTA, footer
│   ├── fx.css                 # overlays, HUD, custom cursor, fallback
│   └── responsive.css         # breakpoints + reduced motion
├── js/                        # ES modules, no build step
│   ├── main.js                # boot, render loop, resize, fallback
│   ├── config.js              # tunable constants (stages, facing, DPR cap)
│   ├── state.js               # shared mutable state
│   ├── dom.js                 # all DOM references
│   ├── scene.js               # renderer, lights, mirror floor, ring, dust
│   ├── bike.js                # GLB loading + auto-fit (scale & grounding)
│   ├── camera-rig.js          # scroll-driven camera keyframes
│   ├── motion.js              # idle life + drag-to-rotate
│   ├── ui.js                  # HUD, GSAP text, smooth scroll, count-ups
│   └── cursor.js              # bike-themed custom cursor
├── assets/sports_bike.glb     # the bike (Futurealiti, CC BY 4.0, 13.3 MB meshopt-compressed)
├── assets/preview/            # social preview (og:image) + README screenshots
├── develop.md                 # full development log / task board
└── robots.txt
```

## Tech

- [Three.js r164](https://threejs.org/) (importmap, no bundler)
- [GSAP 3 + ScrollTrigger](https://gsap.com/)
- [Lenis](https://lenis.darkroom.engineering/) smooth scroll
- Fonts: Space Grotesk + Inter (Google Fonts)

## Credits & license

- **3D model:** ["Sports Bike" by Futurealiti (Sketchfab)](https://sketchfab.com/3d-models/sports-bike-a80259b859c842d5824c25c61e0fc421) —
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Attribution is kept
  in the site footer as required by the license. 641k-triangle photoreal model.
- **Site code:** © 2026 Arif Tonoy — [MIT](LICENSE)

> The bike name, brand and all performance figures are fictional, created for
> this concept showcase.
