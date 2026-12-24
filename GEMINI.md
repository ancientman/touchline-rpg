# touchline-RPG — Repository & Architecture Rules

## 1. Stack & Zero-Dependency Constraint
- Pure HTML5 Canvas + vanilla ES6 modules (`index.html`, `styles.css`, `js/data.js`, `js/audio.js`, `js/engine.js`, `js/renderer.js`, `js/app.js`).
- Zero external runtime libraries, frameworks, image assets, or audio files (all graphics procedural Canvas/SVG; all sound Web Audio API).
- Always regenerate the self-contained single-file bundle `touchline-rpg-standalone.html` after any code change.
- Update `sw.js` cache version if adding new files so offline Android PWA caching stays valid.

## 2. Twilight Botanical Aesthetic (Default Dark Mode)
- Keep visuals soothing, low-glare, and minimalist: BG `#0F1412`, Card `#161E1B` (border `#25332E`), Pitch `#192620`/`#1C2B24`, Chalk `rgba(216,226,220,0.18)`, Ball `#F2EFE9`.
- Support both Dark and Light themes across DOM (`styles.css`) and all Canvas renderers (`js/renderer.js`).
- Preserve procedural 2D stadium bowl, top-down player silhouettes, radial fitness rings, and smooth 60fps rendering (`devicePixelRatio` capped at 2).

## 3. Mobile-First Android PWA UX
- Maintain `@media (max-width: 820px)` single-column layout with sticky top match canvas (`.pitch-card { position: sticky; top: 6px; }`), `44px+` touch targets, and `touch-action: manipulation`.
- Persist all career/league/manager state in `localStorage` without breaking existing save schemas.

## 4. Verification Before Finishing
- Serve `index.html` locally and verify desktop (`1440x900`) and mobile (`390x844`) viewports with zero console or page errors.