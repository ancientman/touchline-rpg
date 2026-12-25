# touchline-RPG — Project Specification & Roadmap

## 1. Core Concept & Stack
- **Genre:** Minimalist 2D Football (Soccer) RPG-Manager with deep spatial tactics, fatigue/injury physics, and multi-season progression.
- **Architecture:** Vanilla HTML5 Canvas + ES6 Modules (`index.html`, `styles.css`, `js/data.js`, `js/audio.js`, `js/engine.js`, `js/renderer.js`, `js/app.js`), offline PWA (`manifest.json`, `sw.js`, `icon.svg`), plus self-contained bundle `meadowline-standalone.html`.
- **Constraints:** Zero external runtime libraries, zero external image/audio files (all visuals procedural Canvas/SVG; all audio Web Audio API), `localStorage` persistence, `window.devicePixelRatio` capped at 2 for 60fps mobile Chrome/Android performance.

## 2. Visual & UX System (Twilight Botanical Theme)
- **Palette (Default Dark):**
  - Background: `#0F1412` | Card Surface: `#161E1B` (border `#25332E`)
  - Pitch Turf Stripes: `#192620` / `#1C2B24` | Chalk Markings: `rgba(216, 226, 220, 0.18)`
  - Home Kit Default: `#6BA3BE` (Mist Blue) | Away Kit Default: `#D4846A` (Terracotta)
  - Ball & Trails: `#F2EFE9` | Fitness Ring: `#6BBF8A` (High) → `#D9A75A` (Mid) → `#D96B6B` (Low <55%)
- **Light Theme:** Toggleable via header (`Theme: Dark / Light`), persisted in `localStorage`.
- **Mobile Android Layout (`@media (max-width: 820px)`):** Single-column flow with sticky top match canvas (`.pitch-card { position: sticky; top: 6px; }`), `44px+` touch targets, `touch-action: manipulation`.

## 3. Completed Systems (Do Not Break)
- **Phase 1–2:** 16-player squads (8 attributes on 1–20 scale + dynamic `fitness`, `sharpness`, `injuredWeeks`, `xp`, `level`, `traits`), 4 formations (`4-3-3`, `4-4-2`, `3-5-2`, `4-2-3-1`) with positional fit multipliers (`100%` / `85%` / `70%`), 6-club double round-robin league (10 matchdays), between-match recovery, and Web Audio procedural soundscape.
- **Phase 3:** 8 outfield tactical roles (`Ball-Playing DEF`, `Inverted FB`, `Anchor MID`, `Box-to-Box`, `Adv. Playmaker`, `Inside FWD`, `Pressing FWD`, `Standard`) with distinct in-possession vs. out-of-possession movement vectors, reactive AI managers, Half-Time Locker Room talks, 3-branch Manager Skill Tree, and Season 2+ Pre-Season youth/free-agent window.
- **Phase 4:** Post-match Tactical Review (2D Passing Network, Average Shape, xG Step-Chart), dynamic matchday weather (`Clear`, `Light Rain`, `Heavy Turf`, `Breezy`), set-piece routines, pairwise slot chemistry links, and 3-round Meadowline Cup with 2D Penalty Shootouts.
- **Visual & PWA Upgrade:** Procedural 2D stadium bowl, dugouts, 3D cross-hatched goal nets, corner floodlight cones, floating light motes, stylized top-down player silhouettes (shoulders, head, facing chevron, stride sway), and offline PWA caching.

---

## 4. Active Task — Phase 5: Bespoke Club Identity, Kit Patterns & Matchday Polish

Implement the following upgrades across `js/data.js`, `js/renderer.js`, `js/app.js`, `styles.css`, and regenerate `meadowline-standalone.html`:

### A. Procedural Minimalist Club Crests (`js/data.js`, `js/app.js`)
- Assign each of the 6 clubs (`Alderbrook FC`, `Kestrel Harbor`, `Stonebridge Rovers`, `Valverde Union`, `Northgate Iron`, `Solstice Athletic`) a curated, soothing two-tone palette and a **procedural inline SVG crest generator** (`renderClubCrest(clubId, size)`):
  - **Shield Shapes:** Classic Heater, Botanical Circle, Modern Pentagon, Split Pennant, Chevron Crest, Laurel Oval.
  - **Geometric Motifs:** Minimalist botanical leaf/river wave (Alderbrook), stylized wing/compass (Kestrel), twin bridge arches (Stonebridge), interlocking V-chevron (Valverde), anvil/bars (Northgate), solar arc (Solstice).
- Display crisp club crests beside club names in the Pre-Match Scouting header, League Table, Cup Bracket, Scoreboard HUD, and Post-Match summary.
- Add a **Club Identity Customizer** button on the Pre-Match screen allowing the user to customize their own club's name, primary/secondary kit colors (from curated low-glare twilight swatches), crest shape, and motif.

### B. Distinct 2D Kit Patterns & Goalkeeper Kits (`js/data.js`, `js/renderer.js`)
- Give each club a distinct top-down jersey pattern (`solid`, `vertical-stripes`, `diagonal-sash`, `center-hoop`, `halves`, `shoulder-yoke`) rendered cleanly onto the top-down player silhouettes' shoulders/torso in `js/renderer.js`, while keeping jersey numbers high-contrast and readable.
- Render Goalkeepers in a distinct muted contrasting kit (e.g., muted amber-gold `#C9A255` or soft sage-lime `#7DA87B`) so they are immediately distinguishable inside the box.
- Automatically resolve kit color clashes: if the opponent's primary color is too close in hue/luminance to the user's primary kit, switch the away side to their secondary/change kit colors.

### C. Soothing Minimalist UI & Matchday Atmosphere Polish (`styles.css`, `js/renderer.js`, `js/app.js`)
- **Minimalist Broadcast Scoreboard Pill:** Style the live match score header like a clean, calm broadcast graphic featuring both clubs' SVG crests, primary color bars, live match clock, possession bar, and weather badge.
- **Pitch Surface Detail:** Add subtle, ultra-low-opacity (`3%–4%`) procedural turf wear near the penalty spots and center circle, plus subtle corner flags that gently sway in `Breezy` weather.
- **Save Backup & Android Haptics:** Add **Export Save (.json)** and **Import Save** buttons in the Manager modal, plus gentle `navigator.vibrate` pulses (`10ms` whistle, `[18, 40, 24]` goal, `25ms` injury) gated by the existing Sound toggle.

## 5. Active Task — Phase 6: One-Tap Tactical Presets & Minimalist RPG Player Profile

Implement across `js/data.js`, `js/engine.js`, `js/renderer.js`, `js/app.js`, `styles.css`, and regenerate `meadowline-standalone.html`:

### A. One-Tap Tactical Presets (`js/data.js`, `js/app.js`, `styles.css`)
- Add a compact horizontal **Tactical Presets** bar above the Pre-Match formation pitch (`min-height: 44px` touch pills for mobile).
- **3 Built-In Archetype Presets:**
  - `Gegenpress 4-3-3` (High Pressing `0.85`, High Line `0.80`, High Tempo `0.78`, Attacking Mentality `0.72`; auto-assigns `Pressing FWD` and `Box-to-Box` roles to top-stamina players).
  - `Low-Block Counter 3-5-2` (Low Pressing `0.30`, Deep Line `0.28`, Direct Tempo `0.85`, Cautious Mentality `0.35`; auto-assigns `Anchor MID` and `Ball-Playing DEF`).
  - `Control Possession 4-2-3-1` (Balanced Pressing `0.58`, High Line `0.68`, Patient Tempo `0.32`, Controlled Mentality `0.60`; auto-assigns `Inverted FB` and `Adv. Playmaker`).
- **3 Custom User Save Slots (`Slot 1`, `Slot 2`, `Slot 3`):** Let the user save/overwrite their current formation, tactical sliders, slot roles, and set-piece routine into `localStorage` with one tap, and apply any preset with a single tap (updating the mini-pitch and sliders immediately).

### B. Minimalist RPG Player Profile Card (`js/engine.js`, `js/renderer.js`, `js/app.js`, `styles.css`)
- Track cumulative per-season and career stats on each `Player` (`appearances`, `minutes`, `goals`, `assists`, `keyPasses`, `tackles`, `avgRating`, `formLast5: number[]`, `injuryHistory: { week: number, type: string }[]`).
- Clicking any player's name/badge in the Roster, Mini-Pitch, Live Match, or Post-Match screen opens a clean, soothing **RPG Player Profile Modal** (bottom-sheet style on `@media (max-width: 820px)`):
  - **Header & Progression:** Player name, primary/adjacent roles, Level badge, XP progress bar to next level, and a miniature procedural kit/jersey preview.
  - **8-Axis Attribute Radar Chart:** Draw a crisp, low-glare twilight **Canvas Radar Polygon** (`devicePixelRatio`-scaled) mapping all 8 core attributes (`Pace`, `Passing`, `Dribbling`, `Defending`, `Finishing`, `Stamina`, `Composure`, `Durability` inverted from `injuryProneness`) with subtle hexagonal grid rings.
  - **Unlocked RPG Traits & Synergy Notes:** Display each unlocked trait with an icon pill, exact simulation modifier description (e.g., `Engine: -25% pressing stamina drain`), and top pairwise chemistry partners (`+5% pass/composure`).
  - **Season Ledger & Form Strip:** Compact 4-stat summary (`Apps`, `G / A`, `Avg Rating`, `Fitness %`), 5-dot form sparkline (`formLast5`), and concise injury log.

  cd C:\xData\repositories\touchline-rpg

@'

---

## 6. Pass Taxonomy & Defensive Interventions

### 6.1 Five Pass Types & Ball Flight Kinematics
Pass selection scales dynamically with `Tempo`, zone geometry, and player roles:
- **Short Combination ($d < 18\text{m}$):** Ground line; lowest turnover penalty ($\delta_{\text{distance}} = 0.02$).
- **Progressive Switch ($d > 28\text{m}$):** Medium parabolic arc; ball sprite radius scales $+25\%$ at apex; uses `Passing` + `Composure`.
- **Ground Through Ball:** Fast lead pass into a runner's sprint vector behind high defensive lines; $-0.14$ base difficulty penalty, unlocks $+0.12\text{ xG}$ 1v1 chance.
- **Lofted / Over-the-Top Ball:** High parabolic arc (`Tempo > 0.70` vs. `Defensive Line > 0.65`) where ball sprite separates from its ground shadow; bypasses ground interceptors and triggers an aerial duel (`Pace` + `Physicality`).
- **Cross / Cutback:** Whipped curved Bézier arc (`Cross`) or sharp ground pullback (`Cutback`) from wide attacking third (`z in {3, 4}`).

### 6.2 Defensive Duels & Interventions
- **Lane Interception ($P_{\text{int}}$):** Checked for any defender $d$ within corridor width $w_{\text{int}}$ of a ground pass segment:
  $$P_{\text{int}} = \sigma\Big(0.18 \cdot (\text{Defending}_{d,\text{eff}} - \text{Passing}_{c,\text{eff}}) + 0.12 \cdot \text{Pressing} - 0.10 \cdot \mathbb{I}[\text{Lofted/Cross}]\Big)$$
  *(Boosted $+15\%$ for `Anchor MID` roles.)*
- **Standing / Sliding Tackle ($P_{\text{tackle}}$):** Checked when defender $d$ closes within engagement radius $R_{\text{engage}}$ of carrier $c$:
  $$P_{\text{tackle}} = \sigma\Big(0.20 \cdot (\text{Defending}_{d,\text{eff}} - \text{Dribbling}_{c,\text{eff}}) + 0.08 \cdot (\text{Pace}_{d,\text{eff}} - \text{Pace}_{c,\text{eff}}) + 0.10 \cdot \frac{\text{Team.Physicality}}{10}\Big)$$
  - Resolves into **Clean Possession Win**, **50/50 Loose-Ball Deflection** (15%), or **Foul** (spiking carrier injury risk by $1.8\times$ on hard challenges and awarding a free kick or penalty).
- **Shot Block & Clearance:** Defenders inside the shooting cone ($\theta < 12^\circ$) roll a block check (`Defending` + `Tactical Discipline`); under high box pressure, low-`Composure` defenders execute a lofted **Clearance** upfield.
'@ | Add-Content -Path "MATH_MODEL.md" -Encoding UTF8

---

## 6. Active Task — Phase 7: Mid-Season Scouting, Transfer & Loan Hub

Implement across `js/data.js`, `js/engine.js`, `js/app.js`, `styles.css`, and regenerate `meadowline-standalone.html`:

### A. Club Finances, Transfer Budget & Wage Cap (`js/data.js`, `js/engine.js`)
- Track club financials in save state: `transferBudget` (starting `$1,200k`), `wageBudget` (weekly cap `$85k/wk`), and per-player `wage` (`$2k–$12k/wk` scaled by overall rating and level) + `contractType` (`Permanent`, `Loan`, `Youth`).
- Award prize payouts after Matchday 5 (mid-season sponsor tranche), Cup rounds, and end-of-season league placement.
- Allow sliding budget allocation (`Transfer ↔ Wage` converter at `1:50` ratio) inside the Transfer Hub.

### B. Scouting Fog-of-War & Mid-Season Window (`js/data.js`, `js/app.js`, `styles.css`)
- Open a **Mid-Season Transfer Window** between Matchday 5 and Matchday 6 (plus the existing Pre-Season window), accessible via a compact **Scouting & Transfers** button (`44px+` mobile touch target, bottom-sheet modal on `@media (max-width: 820px)`).
- Generate a pool of 12 transfer targets, 6 short-term loan options (half-season loan fee, `50%` wage split, zero permanent fee), and 4 free agents.
- **Fog-of-War Scouting:** Unscouted targets display estimated attribute ranges (e.g., `Pace: 13–17`, `Trait: ?`). Spending 1 **Scout Report** (2 reports refreshed per matchday; 3 if Manager unlocked `Detailed Opposition Report`) reveals exact 1–20 attributes, `injuryProneness`, and hidden RPG traits.

### C. Squad Morale, Playing-Time Promises & Outgoing Deals (`js/engine.js`, `js/app.js`)
- Track `morale` (`0–100`) and `squadRole` (`Key Starter`, `Rotation`, `Prospect`) on every player.
- Signing a competitor in the same primary role or benching a `Key Starter` for 3+ consecutive matchdays lowers morale (`-8` to `-12`), applying a subtle composure/cohesion penalty until resolved via playing time, a Half-Time talk, or listing for transfer/loan.
- Allow selling or loaning out squad players (minimum squad size `14` enforced) to free up `wageBudget` and fund incoming signings.

---

## 7. Active Task — Phase 8: Dual Match Modes (Live Touchline vs. Season Director), Deep Tactical Matchups & Progression Plot Maker

Implement across `js/data.js`, `js/engine.js`, `js/renderer.js`, `js/app.js`, `styles.css`, and regenerate `meadowline-standalone.html`:

### A. Dual Match Modes: Touchline Manager vs. Director (Instant Sim) (`js/engine.js`, `js/app.js`)
- Add a clear mode selector on the Pre-Match screen (and career setup):
  1. **Touchline Mode (Live Match):** Full 90-minute 2D match with live tactical adjustments, pause-anytime touchline shouts, and substitutions.
  2. **Director Mode (Plan & Instant Sim):** Pre-match tactical gameplan screen followed by **Simulate Match** (and **Sim to Next Window / End of Season** option). Runs the exact `js/engine.js` 90-minute tick model headlessly in <50ms, applying pre-set **Conditional Match Plans** (e.g., *"If leading after 65': drop Line -0.20, Tempo -0.15"*; *"If trailing after 60': Mentality +0.25, sub lowest-fitness FWD"*; *"Sub any player below 52% fitness"*), then opens a rich **Instant Sim Match Report** (scoreline, key events timeline, xG, injuries, and XP).

### B. Deep Pre-Match & Live Managerial Strategy (`js/data.js`, `js/engine.js`, `js/app.js`)
- **Opposition Intelligence & Matchup Matrix:** Expand the Pre-Match Scouting panel to show the opponent's probable formation, weakest defensive zone (`Left Flank`, `Central Channel`, `High Line Space`), key danger man, and a live **Tactical Counter-Fit Indicator** showing how your chosen formation/sliders match up against their style.
- **Granular Strategy Controls (Pre-Match & Live Touchline Drawer):**
  - Add **Build-Up Focus** (`Left Flank`, `Central`, `Right Flank`, `Balanced`), **Pressing Trigger** (`Always`, `On Bad Touch / Wide Trap`, `Mid-Block Only`), **Marking Style** (`Zonal` vs. `Tight Mark Danger Man`), and **In-Match Touchline Shouts** (`Push Higher`, `Slow Tempo & Keep Ball`, `Exploit Flanks`, `Drop Deep & Counter`) usable anytime without opening a full modal.

### C. Season Analytics & Progression Plot Maker (`js/engine.js`, `js/renderer.js`, `js/app.js`, `styles.css`)
- Record matchday snapshots (`matchday`, `points`, `leaguePos`, `xGFor`, `xGAgainst`, `possession`, `squadAvgFitness`, `playerRatings`, `playerAttributes`, `playerXP`) across seasons in `localStorage`.
- Add an **Analytics & Plot Maker** view (`devicePixelRatio`-scaled twilight Canvas chart builder, responsive on `@media (max-width: 820px)`):
  - **Custom Axis / Metric Selector:** Let the user pick **Chart Type** (`Line Trend` or `Scatter Comparison`), **Scope** (`Team Season Arc` or `Player Progression / Roster Comparison`), **X-Axis** (`Matchday`, `Minutes`, `Possession %`, `Pressing`), and **Y-Axis** (`Points`, `League Position`, `Cumulative xG vs Goals`, `Avg Rating`, `Attribute Growth`, `Fitness / Injury Load`), with multi-player overlay checkboxes (up to 4 players) and interactive tap/hover data tooltips.

  ---

## 8. Active Task — Phase 9: AI Manager Personalities & Tactical Counter-Play

Implement across `js/data.js`, `js/engine.js`, `js/app.js`, and regenerate `meadowline-standalone.html`:
- Assign each rival club a distinct **AI Manager Archetype** shown on the Pre-Match Opposition Intelligence card:
  1. **Gegenpresser** (`Pressing 0.86`, `Line 0.82`, `Tempo 0.80`): Aggressive early press; vulnerable to `Lofted Balls` behind the high line and late-game fatigue (`t > 65'`).
  2. **Low-Block Pragmatist** (`Pressing 0.30`, `Line 0.26`, `Mentality 0.34`): Ultra-compact 2-bank defense; concedes possession (`60%+`) and punishes turnovers via `M_counter` (`Section 8.2`).
  3. **Possession Purist** (`Tempo 0.30`, `Line 0.68`, `Inverted FB` + `Adv. Playmaker`): Patient horizontal switches; disrupted by `Wide Trap` pressing triggers and tight-marking the `Adv. Playmaker`.
  4. **Direct Wing-Play** (`Tempo 0.78`, `BuildUpFocus: Flanks`, `Cross/Cutback` heavy): Targets wide channels; countered by `Anchor MID` + compact box defense.
  5. **Chameleon Tactician**: Adapts formation and sliders dynamically at `t = 30'` and `t = 60'` based on your buildup focus and weakest flank.

  ---

## 9. Active Task — Phase 10: 25-Player Squad Depth & Persistent Rival Club DNA

Implement across `js/data.js`, `js/engine.js`, `js/app.js`, `styles.css`, and regenerate `meadowline-standalone.html`:

### A. 25-Player Squad Architecture & Matchday Registration (`js/data.js`, `js/engine.js`, `js/app.js`)
- Expand starting rosters for all 6 clubs from 16 to **23–25 players** (`3 GK`, `7–8 DEF`, `7–8 MID`, `5–6 FWD`), segmented into:
  - **Starting XI (`11`):** Active on pitch.
  - **Matchday Bench (`7`):** Available for up to 5 in-match substitutions; regains partial fitness (`+12%`) when unused.
  - **Reserves / U-21 Prospects (`5–7`):** Rested during matchdays (`+28%` fitness recovery), eligible for cup rotation, loan spells, or promotion without bloating the live sub drawer.
- Add role/status filter pills (`All`, `GK`, `DEF`, `MID`, `FWD`, `Low Fitness`, `Youth`) above the roster table so a 25-man squad stays scannable on mobile (`@media (max-width: 820px)`).
- Enforce a `18`-player minimum and `26`-player maximum squad cap in the Transfer Hub.

### B. Persistent Rival Club Identity & Transfer-Window Evolution (`js/data.js`, `js/engine.js`, `js/app.js`)
- Give every AI league club a persistent **`ClubDNA`** profile stored in `localStorage` across seasons:
  - `preferredFormation`, `baseMentality`, `basePressing`, `baseTempo`, `baseLine`, `transferFocus` (e.g., `"High-Pace Wingers"`, `"Physical Center-Backs"`, `"Technical Playmakers"`), and `adaptability` (`0.15–0.40`).
- **Between-Window AI Evolution:** At every Mid-Season and Pre-Season transfer window, each AI club:
  1. Executes 1–2 realistic AI transfers/loans aligned with its `transferFocus` (replacing aging/injured starters or selling a top performer to an external league).
  2. Applies a bounded **Tactical Drift** ($\Delta \in [-0.08, +0.08]$ on sliders, with a `20%` chance to add a secondary formation) reflecting their new signings while preserving their recognizable club identity.
  3. Updates their **Scouting Dossier** on the Pre-Match screen with a *"Recent Window Shift"* note (e.g., *"Signed a pacy Poacher — Defensive Line pushed +0.06 higher"*).

  ---

## 11. AI Transfer Valuation, Squad Need & Bounded Tactical Drift

### 11.1 Player Market Valuation ($V_{\text{player}}$)
For any player with overall rating $\bar{O} \in [1, 20]$, age $a$, level $L$, and unlocked trait count $n_{\text{traits}}$:
$$V_{\text{player}} = 45\text{k} \times \left(\frac{\bar{O}}{10}\right)^{2.6} \times M_{\text{age}}(a) \times \left(1 + 0.08 \cdot n_{\text{traits}} + 0.04 \cdot (L - 1)\right)$$
where the age curve multiplier $M_{\text{age}}(a)$ peaks during prime years:
$$M_{\text{age}}(a) = \begin{cases} 1.25 - 0.03 \cdot (23 - a) & a < 23 \text{ (youth potential premium)} \\ 1.20 & 23 \le a \le 27 \text{ (peak value)} \\ \max\big(0.35,\; 1.20 - 0.09 \cdot (a - 27)\big) & a > 27 \text{ (depreciation)} \end{cases}$$
- **Half-Season Loan Fee:** $V_{\text{loan}} = 0.14 \cdot V_{\text{player}}$, with $50\%$ weekly wage split.

### 11.2 AI Club Squad Need & Target Fit Score ($S_{\text{target}}$)
At each transfer window, an AI club evaluates every position group $g \in \{\text{GK}, \text{DEF}, \text{MID}, \text{FWD}\}$ against target depth $N_{\text{target}, g} \in \{3, 8, 8, 6\}$:
$$N_{\text{need}, g} = \max\left(0,\; N_{\text{target}, g} - N_{\text{healthy}, g}\right) + 0.45 \cdot \max\left(0,\; 14.5 - \bar{O}_{\text{top2}, g}\right)$$
When scouting candidate $k$ in needed group $g^*$, the AI club scores fit against its persistent `ClubDNA`:
$$S_{\text{target}}(k) = 0.50 \cdot \bar{O}_k + 0.35 \cdot A_{\text{DNA}, k} + 0.15 \cdot (20 - \text{InjuryProneness}_k) - 0.25 \cdot \frac{V_{\text{player}}(k)}{\text{Club.TransferBudget}}$$
where $A_{\text{DNA}, k}$ is the player's key attribute matching the club's `transferFocus` (e.g., `Pace` for `"High-Pace Wingers"`, `Passing + Composure` for `"Technical Playmakers"`, `Defending + Stamina` for `"Physical Center-Backs"`).

### 11.3 Bounded Tactical Drift Across Transfer Windows ($\Delta \mathbf{T}_{\text{AI}}$)
After executing its window signings, each AI club updates its tactical sliders around its anchor `ClubDNA` ($\mathbf{T}_{\text{DNA}}$) using mean-reverting bounded drift:
$$T_j^{(w+1)} = \text{clamp}_{[0.20, 1.00]}\Big((1 - \rho) \cdot T_j^{(w)} + \rho \cdot T_{j,\text{DNA}} + \epsilon_j + \delta_{\text{signing}, j}\Big)$$
- **Mean-Reversion Rate:** $\rho = 0.35$ (prevents identity loss over 10+ seasons).
- **Bounded Random Drift:** $\epsilon_j \sim \mathcal{U}(-0.06, +0.06) \times \text{Club.Adaptability}$.
- **Signing-Induced Shift ($\delta_{\text{signing}, j}$):** If a new starter's key attribute exceeds the outgoing starter by $\Delta A \ge 2$, the corresponding slider shifts by $\delta_{\text{signing}, j} = \text{clamp}_{[-0.06, +0.06]}(0.015 \cdot \Delta A)$ (e.g., signing a $+4$ `Pace` striker pushes `Tempo` and `DefensiveLine` up by $+0.06$).

---

## 10. Active Task — Phase 11: Multi-Matchday Batch Simulation & Smart Stop Triggers

Implement across `js/engine.js`, `js/app.js`, `styles.css`, and regenerate `meadowline-standalone.html`:

### A. Calendar Batch Simulation Controls (`js/app.js`, `styles.css`)
- In **Director Mode**, add a compact **Sim Next 5 Matchdays** button (`min-height: 44px` mobile touch target) beside the primary **Simulate Match** action on the Pre-Match / Calendar header.
- Each simulated matchday runs the full headless 90-minute engine (`js/engine.js`) with active **Conditional Match Plans** (`MATH_MODEL.md` Section 10), applies between-match recovery ticks, advances rival AI fixtures, and records season analytics snapshots.

### B. Automated Stop Triggers & Batch Summary Digest (`js/engine.js`, `js/app.js`)
- Halt the batch loop immediately and surface a clean **Batch Sim Digest Modal** (bottom-sheet on `@media (max-width: 820px)`) whenever any stop condition fires—or after all 5 matchdays complete:
  1. **Transfer Window Opens:** Mid-Season window (after Matchday 5) or Pre-Season window opens.
  2. **Key Starter Injury:** Any player assigned to the Starting XI or tagged `Key Starter` suffers an injury (`injuredWeeks > 0`).
  3. **Cup Knockout Tie:** Next fixture is a Meadowline Cup elimination match (so the user can review lineup/shootout order manually).
  4. **Morale / Budget Alert:** Any player's morale drops below `45` or wage budget goes negative.
- **Batch Sim Digest Modal:** Displays match-by-match scorelines, points gained, league table delta (`e.g., 4th → 2nd`), total XP earned, any new injuries/level-ups, and a highlighted banner explaining which stop trigger paused the simulation.

---

## 11. Active Task — Phase 12: Toggleable 2D Canvas Tactical Overlays

Implement across `js/renderer.js`, `js/app.js`, `styles.css`, and regenerate `meadowline-standalone.html`:

### A. Tactical Lens Toggle Controls (`js/app.js`, `styles.css`)
- Add a compact **Tactical Lens** toggle bar (`min-height: 44px` touch pills, persisted in `localStorage`, defaulting to `Off` for clean presentation) directly beneath the live match canvas:
  - `All Overlays` (master quick-toggle)
  - `Lines & Compactness`
  - `Pressing Traps`
  - `Runs & Passing Lanes`

### B. Minimalist Twilight Canvas Overlays (`js/renderer.js`)
Render all overlays at low opacity (`0.18–0.32`) beneath player silhouettes so pitch legibility stays calm and uncluttered:
- **Engagement Line & Defensive Block (`Lines & Compactness`):** Draw a subtle dashed transverse line at $x_{\text{engage}}$ (`MATH_MODEL.md` Section 8.3) for both teams in their kit accent colors, plus a faint translucent convex polygon connecting the defending back-4/5 and midfield line to visualize horizontal shifting and vertical compactness.
- **Pressing Trap Zones & Closing Vectors (`Pressing Traps`):** Draw soft pulsing target rings around active pressing trap zones (touchline channels or central `Anchor MID` pockets when $I_{\text{trap}} > 0.65$) and thin dashed closing-down vectors from closing defenders to the ball carrier.
- **Off-the-Ball Runs & Passing Lanes (`Runs & Passing Lanes`):** Render curved, fading dotted arrow arcs from off-the-ball runners (`Channel Runs`, `Overlapping FBs`) to their target coordinates $\mathbf{p}_{\text{run}}$ (`Section 7.1`), plus faint straight sightlines to the carrier's top 2 highest-$P_{\text{pass}}$ teammates.


---

## 12. Active Task — Phase 13: End-of-Season Awards & Multi-Season Club Hall of Fame

Implement across `js/data.js`, `js/engine.js`, `js/app.js`, `styles.css`, and regenerate `meadowline-standalone.html`:

### A. End-of-Season Awards Ceremony (`js/engine.js`, `js/app.js`, `styles.css`)
- At the conclusion of Matchday 10 (prior to opening the Pre-Season Transfer Window), compute league-wide winners across all 6 clubs and display a clean **Season Awards Banner & Modal** (bottom-sheet on `@media (max-width: 820px)`):
  - **Golden Boot:** Top league goalscorer (tie-breaker: fewer minutes played, then higher `xG` efficiency).
  - **Playmaker Award:** Top league assist provider (tie-breaker: `keyPasses`).
  - **Golden Glove:** Goalkeeper with most clean sheets (tie-breaker: lowest goals conceded per 90).
  - **Manager of the Season:** Awarded via weighted score (`0.55 * LeaguePoints + 0.25 * GoalDiff + 0.20 * OverperformanceVsExpected`).
  - **Team of the Season (Best XI):** Highest `avgRating` at each formation slot (`min 6 appearances`).
- Award winning user players `+50 XP`, a `+10` morale boost, and a permanent `AwardWinner` badge on their RPG Player Profile.

### B. Multi-Season Club Hall of Fame & Trophy Room (`js/data.js`, `js/app.js`, `styles.css`)
- Persist a `hallOfFame` archive in `localStorage` across seasons containing:
  - **Trophy Cabinet:** Count and season list of League Titles, Meadowline Cups, and Manager of the Season trophies.
  - **Season-by-Season Ledger:** Compact table of `Season`, `League Finish`, `W-D-L`, `GF/GA`, `Cup Result`, and `Top Scorer`.
  - **Club Legends Inductees:** Automatically induct any user player who retires, departs after `3+ seasons` with `avgRating >= 7.4`, or reaches `50+ career goals/assists`, preserving their peak attributes, unlocked traits, and career totals in a browsable **Hall of Fame** tab inside the Manager modal.

  ---

## 13. Active Task — Phase 14: Mobile-First Season Simulator RPG Mode & Procedural RPG Visuals

Implement across `js/renderer.js`, `js/engine.js`, `js/app.js`, `styles.css`, and regenerate `meadowline-standalone.html`:

### A. Dedicated Season Simulator RPG Hub (`js/app.js`, `styles.css`)
- Add a top-level mode toggle (`Touchline Live` vs. `Season Sim RPG`) persisted in `localStorage`.
- When `Season Sim RPG` is active, replace the live match canvas with a **procedural 2D RPG Clubhouse & Matchday Board Canvas** (`devicePixelRatio` capped at 2) featuring:
  - **Twilight Botanical RPG Scene:** Procedural dugout/tactical war-room backdrop with dynamic weather lighting, floating dust motes, animated tactical board pieces, and live manager XP/reputation bar.
  - **Character & Squad RPG Cards:** Procedural player portraits (kit jersey, hair/skin palette, role emblem, level badge, morale aura ring, and mini-form sparkline) that open a swipeable bottom-sheet RPG character sheet on tap.
  - **Matchday & Season Timeline Ribbon:** Interactive horizontal fixture strip showing past results, cup ties, transfer windows, and upcoming rival `ClubDNA` badges.

### B. One-Handed Phone-First UX (`styles.css`, `js/app.js`)
- On `@media (max-width: 820px)`, anchor primary Season Sim controls in a **sticky bottom thumb-zone dock** (`min-height: 48px` buttons, `8px` gap, `padding-bottom: env(safe-area-inset-bottom)`):
  - **Primary CTA:** `Sim Matchday` (runs headless 90-min engine + Conditional Match Plans in `<50ms` and plays a crisp 1.5s animated RPG score/highlight ticker).
  - **Secondary CTAs:** `Sim 5 Days` (with smart stop triggers), `Tactics`, `Transfers`, and `Squad`.
- Convert all multi-column desktop tables (squad, scouting, league table, plot maker) into horizontally swipeable tab views or stacked RPG cards on narrow screens (`<= 430px`) with zero horizontal page overflow.

---

## 14. Active Task — Phase 15: Botanical Gold UI Overhaul, Collectible Player Cards, Profile Builder & Multi-Slot Save Data

Implement across `index.html`, `styles.css`, `js/data.js`, `js/renderer.js`, `js/app.js`, `manifest.json`, `sw.js`, and regenerate `meadowline-standalone.html`:

### A. Botanical Emerald & Brushed Antique Gold UI Overhaul (`styles.css`, `index.html`, `js/app.js`)
Upgrade the Twilight Botanical theme into a tactile, beveled glassmorphic RPG interface:
- **Core Surface & Accent Tokens:**
  - Deep Forest Emerald background: `#0F1D18`
  - Base Panel Surface: `#152520`
  - Elevated Card / Button Surface: `#1B2E27` with top-edge glassmorphic rim highlight (`inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 6px 18px rgba(0, 0, 0, 0.45)`)
  - Brushed Antique Gold primary accent & bevel border: `#C9A44C` (`rgba(201, 164, 76, 0.45)` 1px borders)
  - Pitch Emerald active pill/toggle glow: `#2E6F53` (`rgba(46, 111, 83, 0.35)` outer glow)
- **Header, Chevron Tabs & Utility Controls:**
  - Restyle the header emblem, serif `Touchline` title with gold `RPG` badge, dynamic club/season/matchday subtitle, and `Touchline Live` / `Season Sim RPG` mode switcher with glowing active state.
  - Convert the 4-step workflow bar (`1. Scouting & XI`, `2. Matchday`, `3. Progression`, `4. Pre-Season`) into interlocking chevron step tabs with a brushed-gold active highlight.
  - Add crisp inline SVG icons and tactile beveled borders to utility buttons (`Analytics`, `Manager L4 [SP]`, `Saves / Profile`, `Theme`, `Sound`, `Reset`).

### B. Collectible RPG Player Cards & Procedural Portraits (`js/renderer.js`, `js/app.js`, `styles.css`)
- **Ornate Brushed-Gold Card Frame:** Replace flat avatar boxes with layered rarity frames (`COMMON`, `RARE`, `EPIC`, `LEGENDARY`) featuring corner filigree accents, stadium/botanical backdrop depth, top-left position badge (`GK`/`DEF`/`MID`/`FWD`), top-right level badge (`L1`–`L99`), and bottom shield badge (`OVR`).
- **Deterministic Procedural Portrait Generator:** Render layered SVG/Canvas portraits from player seed—hairstyles, facial hair, skin tones, kit collar/trim tinted dynamically to the active Club Kit Colors, and club crest badge.
- **Segmented Glassmorphic Attribute Gauges:** Render core attributes (`PAC`, `PAS`, `DEF`, `FIN`, `STA`, `CMP`) as segmented glassmorphic bars with color-graded fills (cyan → emerald → gold) paired with an optional subtle hexagonal attribute radar overlay, plus bottom `FIT %`, `MOR`, form pips, and trait pill.

### C. First-Run Manager & Club Profile Builder (`js/data.js`, `js/app.js`, `styles.css`)
- **Onboarding & Edit Modal:** Show a tactile botanical-gold **Club & Manager Profile Builder** on first boot when no active career exists (and allow editing anytime via the header crest or `Manager` button):
  - **Manager Profile:** `name`, `nationality`, `philosophy` (`Gegenpress`, `Tiki-Taka`, `Counter-Attack`, `Catenaccio`, `Balanced` — granting a starting tactical familiarity bonus), `level`, `xp`, and `skillPoints`.
  - **Club Identity:** `name`, 3-letter `code`, `crestShape` (`shield`, `laurel`, `crown`, `diamond`), `primaryColor`, and `secondaryColor` (live-updating the header crest and squad player card kits).

### D. Multi-Slot Offline Save System & Portable JSON Backup (`js/data.js`, `js/app.js`)
- **3 Independent Save Slots (`touchline_rpg_saves_v1`):** Store `slot_1`, `slot_2`, `slot_3`, and `activeSlotId` in `localStorage` with automatic background saving after matchdays, transfers, squad changes, and progression upgrades.
- **Save Slot Drawer & JSON Export/Import:** Display each slot's Club Name, Crest, Manager Name & Level, Season, Matchday, League Position, and `updatedAt` timestamp with **Load**, **Overwrite / Save**, **Delete**, **Export Save (`.json`)**, and **Import Save (`.json`)** (with schema version validation).
- **Save Schema (`touchline_rpg_saves_v1`):**
  ```json
  {
    "version": 1,
    "activeSlotId": "slot_1",
    "slots": {
      "slot_1": {
        "meta": { "updatedAt": "2026-12-25T12:30:00.000Z", "season": 1, "matchday": 1, "leaguePosition": 1 },
        "profile": {
          "manager": { "name": "E. Vance", "nationality": "ENG", "philosophy": "Tiki-Taka", "level": 1, "xp": 0, "skillPoints": 2 },
          "club": { "name": "Alderbrook FC", "code": "ALB", "crestShape": "shield", "primaryColor": "#7EC8E3", "secondaryColor": "#C9A44C", "budget": 2500000 }
        },
        "squad": [],
        "standings": [],
        "matchHistory": []
      }
    }
  }
  ```

### E. Android WebAPK & GitHub Pages Subpath Compliance (`manifest.json`, `sw.js`, `index.html`)
- Ensure all asset, manifest, script, and service worker paths use relative `./` prefixes (zero leading `/` paths) for `/touchline-rpg/` compatibility.
- Provide real `192x192` (`./icon-192.png`) and `512x512` (`./icon-512.png`) PNG icons (`"type": "image/png"`, `"purpose": "any"`) alongside `"id": "./index.html"`, `"start_url": "./index.html"`, `"scope": "./"`, `"display": "standalone"`, and `#0F1D18` theme/background colors so Android Chrome installs the standalone WebAPK cleanly.
- Precache all icons, styles, and ES modules in `sw.js`, bump the `sw.js` cache version, and regenerate `meadowline-standalone.html`.

---

## 15. Active Task — Phase 16: Guided UX, Smart Auto-Lineup & Tactical Clarity

Implement across `index.html`, `styles.css`, `js/data.js`, `js/engine.js`, and `js/app.js`, preserving the dark botanical emerald (`#0F1D18`) and brushed-gold (`#C9A44C`) theme:

### A. One-Tap Smart XI & Fatigue Rotation (`js/engine.js`, `js/app.js`)
- Add a prominent **`Best Fit XI`** button on the Pre-Match screen that auto-selects the highest-OVR starting lineup restricted to healthy players with `>= 78%` fitness and `100%` natural positional fit (with graceful fallback when depth is depleted).
- Add a **`Rotate Tired (<75%)`** quick-action that swaps out any starter below `75%` fitness for the fittest available natural/adjacent squad replacement.

### B. Pre-Match Readiness & Counter Alerts (`js/data.js`, `js/app.js`, `styles.css`)
- Display a clean **Pre-Match Readiness Card** directly above Kickoff/Sim flagging tired starters (`<75%` fitness), out-of-position starters (`<100%` fit), and unspent Manager Skill Points (`SP > 0`).
- Include a 1-tap **`Apply Counter-Tactic`** button tailored to the upcoming opponent's AI Manager Archetype (`Gegenpresser`, `Low-Block Pragmatist`, `Possession Purist`, `Direct Wing-Play`, `Chameleon Tactician`).

### C. Plain-English Tactical Feedback & Halftime Assistant (`js/data.js`, `js/engine.js`, `js/app.js`)
- Display live 1-line mechanical effect descriptions directly underneath each of the 4 tactical sliders (`Mentality`, `Pressing`, `Tempo`, `Defensive Line`) and role badges.
- Upgrade both the **Half-Time Locker Room** modal and the **Live Touchline Tactics** panel with a live diagnostic tip explaining why the team is conceding or struggling to score, paired with a 1-tap **`Apply Tactical Adjustment`** button.

### D. Decluttered Mobile-First Navigation (`index.html`, `styles.css`, `js/app.js`)
- Consolidate secondary utility buttons (`Analytics`, `Saves`, `Theme`, `Sound`, `Reset`) into a clean top-right **Menu** drawer (`min-height: 44px` touch targets) so the active Club Crest, Manager SP badge, 4-step chevron workflow bar, and primary Matchday action remain uncluttered on Android phone screens.
- Bump `sw.js` cache version and regenerate `meadowline-standalone.html`.