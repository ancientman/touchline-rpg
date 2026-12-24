# touchline-RPG — Simulation & Physics Mathematical Specification

## 1. Attribute Scaling & Positional Familiarity

### 1.1 Positional Fit Multiplier ($M_{\text{fit}}$)
Each player has a primary role ($R_{\text{primary}} \in \{\text{GK}, \text{DEF}, \text{MID}, \text{FWD}\}$):
- **Natural Slot:** $M_{\text{fit}} = 1.00$
- **Adjacent Slot** ($\text{DEF} \leftrightarrow \text{MID}$ or $\text{MID} \leftrightarrow \text{FWD}$): $M_{\text{fit}} = 0.85$
- **Unfamiliar Slot** (e.g., $\text{DEF} \leftrightarrow \text{FWD}$ or outfield in $\text{GK}$): $M_{\text{fit}} = 0.70$

### 1.2 Fatigue-Scaled Effective Attribute ($A_{\text{eff}}$)
For any base attribute $A_{\text{base}} \in [1, 20]$ and current match fitness $F \in [0, 100]$:
$$A_{\text{eff}} = A_{\text{base}} \times M_{\text{fit}} \times \left(0.55 + 0.45 \cdot \frac{F}{100}\right) \times M_{\text{role/trait}}$$

---

## 2. Pitch Zones & Spatial Kinematics

### 2.1 Five-Zone Pitch Model
The pitch is partitioned longitudinally into 5 zones ($z \in \{0, 1, 2, 3, 4\}$ from home goal to away goal):
- $z = 0$: Home Penalty Box
- $z = 1$: Home Defensive Third
- $z = 2$: Central Midfield
- $z = 3$: Away Attacking Third
- $z = 4$: Away Penalty Box

### 2.2 Ball-Carrier Dribbling & Continuous Movement (Kinematic Layer)
Instead of instantaneous node-to-node ball transfers, each tick $t$ updates continuous positions $\mathbf{p}_i(t) = (x_i, y_i)$:
- **Carry State (`state = "DRIBBLE"`):**
  - The carrier $c$ advances toward an open space target $\mathbf{p}_{\text{target}}$ at speed:
    $$v_{\text{carry}} = v_{\text{base}} \times \left(0.75 + 0.025 \cdot \text{Pace}_{c,\text{eff}}\right) \times \left(0.85 + 0.15 \cdot \text{Tempo}\right)$$
  - The ball position $\mathbf{p}_{\text{ball}}(t)$ stays tethered ahead of the carrier along their heading unit vector $\hat{\mathbf{u}}_c$ with a subtle touch-oscillation cadence:
    $$\mathbf{p}_{\text{ball}}(t) = \mathbf{p}_c(t) + \hat{\mathbf{u}}_c \cdot \Big(d_{\text{touch}} + a_{\text{stride}} \left|\sin(\omega_{\text{stride}} t)\right|\Big)$$
  - Nearest defender $d$ closes down at speed $v_{\text{def}} = v_{\text{base}} \times (0.75 + 0.025 \cdot \text{Pace}_{d,\text{eff}}) \times (0.80 + 0.25 \cdot \text{Pressing})$.
  - **Dribble Trigger vs. Pass Trigger:** A carrier chooses to dribble when open space ahead exceeds threshold $R_{\text{space}}$ (scaled by $\text{Dribbling}_{c,\text{eff}}$ and `Inside FWD` / `Box-to-Box` role weights) and holds possession for $1\text{–}3$ ticks until either beating the defender, entering a shooting lane, or releasing a pass when defender distance $\|\mathbf{p}_d - \mathbf{p}_c\| < R_{\text{engage}}$.

---

## 3. Event Resolution Probabilities (Per Tick)

Let $\sigma(x) = \frac{1}{1 + e^{-x}}$ denote the logistic sigmoid function.

### 3.1 Pressing Penalty ($\Delta_{\text{press}}$)
When an opponent defender closes within pressing range of carrier $c$:
$$\Delta_{\text{press}} = \max\Big(0,\; 12 \cdot \text{Opp.Pressing} - \text{Composure}_{c,\text{eff}}\Big) \times 0.03$$
*(Modified by `-25%` if carrier has trait `PressResistant` or active `Pairwise Chemistry` link.)*

### 3.2 Pass Completion Probability ($P_{\text{pass}}$)
For passer $c$, receiver $r$, and nearest interceptor $d$:
$$P_{\text{pass}} = \sigma\Big(0.18 \cdot (\text{Passing}_{c,\text{eff}} - \text{Defending}_{d,\text{eff}}) - \Delta_{\text{press}} + 0.05 \cdot (\text{Team.Cohesion} - 10) - \delta_{\text{weather}} - \delta_{\text{distance}}\Big)$$
- $\delta_{\text{weather}}$: `0.00` (`Clear`), `0.04` (`Light Rain`), `0.06` (`Breezy` long passes), `0.08` (`Heavy Turf`).
- $\delta_{\text{distance}}$: `0.02` (short), `0.08` (medium), `0.18` (long progressive switch).

### 3.3 Dribble / Take-On Resolution ($P_{\text{dribble}}$)
When defender $d$ engages carrier $c$ during a dribble (`\|\mathbf{p}_d - \mathbf{p}_c\| < R_{\text{engage}}`):
$$P_{\text{dribble}} = \sigma\Big(0.20 \cdot (\text{Dribbling}_{c,\text{eff}} - \text{Defending}_{d,\text{eff}}) + 0.08 \cdot (\text{Pace}_{c,\text{eff}} - \text{Pace}_{d,\text{eff}}) - 0.5 \cdot \Delta_{\text{press}}\Big)$$
- **Success:** Carrier bursts past defender ($+1$ zone progression or high-value cutback lane opened).
- **Failure:** Tackle / turnover to opponent at $\mathbf{p}_c(t)$.

### 3.4 Shot & Expected Goals ($xG$)
Attempted when carrier enters $z \in \{3, 4\}$ with an open shooting angle:
$$xG = xG_{\text{zone}} \times \left(0.60 + 0.04 \cdot \text{Finishing}_{c,\text{eff}}\right) \times \left(1.25 - 0.03 \cdot \text{GK.Defending}_{\text{eff}}\right) \times M_{\text{trait}}$$
- $xG_{\text{zone}} = 0.07$ in Attacking Third ($z=3$), $0.24$ inside Penalty Box ($z=4$).
- `Clinical` trait: $M_{\text{trait}} = 1.15$.

---

## 4. Fatigue Decay & Injury Risk Model

### 4.1 Per-Minute Fitness Drain ($\Delta F_t$)
$$\Delta F_t = -\Big(0.28 + 0.35 \cdot \text{Team.Pressing} + 0.20 \cdot \text{Team.Tempo}\Big) \times \left(1.35 - 0.03 \cdot \text{Stamina}_{c}\right) \times M_{\text{weather}} \times M_{\text{role/trait}}$$
- `Heavy Turf` weather: $M_{\text{weather}} = 1.12$.
- `Engine` trait: $M_{\text{trait}} = 0.75$ (`-25%` drain).

### 4.2 Per-Minute Injury Probability ($P_{\text{injury}, t}$)
$$P_{\text{injury}, t} = P_0 \times \left(1 + \frac{\text{InjuryProneness}_c}{10}\right) \times \left(1 + 2.5 \cdot \max\left(0,\; \frac{60 - F_c}{60}\right)^2\right) \times \left(0.80 + 0.40 \cdot \frac{\text{Opp.Physicality}}{20}\right) \times M_{\text{perks}}$$
- Baseline $P_0 = 0.00015$ per active minute.
- **Red-Zone Penalty ($F_c < 60\%$):** Quadratic surge below $60\%$ fitness (up to $3.5\times$ multiplier as $F_c \to 0$).
- **Modifiers ($M_{\text{perks}}$):** `Ironman` trait $= 0.70$; Manager `Load Management` skill $= 0.85$ when $F_c < 55\%$; `Heavy Turf` $= 1.10$.
- **Recovery Duration:** Sampled uniformly from $1\text{–}4$ weeks, reduced by $1$ week (min $1$) if Manager has `Cryo Recovery`.

---

## 5. Between-Match Recovery & RPG Progression

- **Weekly Fitness Recovery:**
  $$\Delta F_{\text{week}} = \Big(20 + 0.40 \cdot \text{Stamina}_c\Big) \times M_{\text{cryo}}$$
- **Match XP Formula:**
  $$\text{XP}_{\text{match}} = 15 + 0.35 \cdot \text{MinutesPlayed} + 25 \cdot \text{Goals} + 15 \cdot \text{Assists} + 5 \cdot \text{KeyActions} + \text{ResultBonus}$$
  where $\text{ResultBonus} \in \{20 \text{ (Win)},\; 10 \text{ (Draw)},\; 0 \text{ (Loss)}\}$, scaled by $+10\%$ for U-23 players if Manager unlocked `Youth Academy Focus`.
- **Level-Up Threshold:** $\text{XP}_{\text{next}}(L) = 100 \times L^{1.25}$.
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

---

## 6. Pass Taxonomy & Defensive Interventions

### 6.1 Pass Types & Ball Flight Kinematics
Selected dynamically from `Tempo`, zone geometry, and player roles:
- **Short Combination ($d < 18\text{m}$):** Ground line; lowest turnover penalty ($\delta_{\text{distance}} = 0.02$).
- **Progressive Switch ($d > 28\text{m}$):** Medium parabolic arc; ball radius scales $+25\%$ at apex; uses `Passing` + `Composure`.
- **Ground Through Ball:** Lead pass into a runner's sprint path behind high defensive lines; $-0.14$ base difficulty penalty, unlocks $+0.12\text{ xG}$ 1v1 chance.
- **Lofted / Over-the-Top Ball:** High parabolic arc (`Tempo > 0.70` vs. `Defensive Line > 0.65`) where ball sprite separates from its ground shadow; bypasses ground interceptors, resolved via aerial duel (`Pace` + `Physicality`).
- **Cross / Cutback:** Whipped curved Bézier arc (`Cross`) or sharp ground pullback (`Cutback`) from wide attacking third (`z in {3, 4}`).

### 6.2 Defensive Duels & Interventions
- **Lane Interception ($P_{\text{int}}$):** Checked for defenders within corridor width $w_{\text{int}}$ of a ground pass segment:
  $$P_{\text{int}} = \sigma\Big(0.18 \cdot (\text{Defending}_{d,\text{eff}} - \text{Passing}_{c,\text{eff}}) + 0.12 \cdot \text{Pressing} - 0.10 \cdot \mathbb{I}[\text{Lofted/Cross}]\Big)$$
  *(Boosted $+15\%$ for `Anchor MID` roles.)*
- **Standing / Sliding Tackle ($P_{\text{tackle}}$):** Checked when defender $d$ enters engagement radius $R_{\text{engage}}$ of carrier $c$:
  $$P_{\text{tackle}} = \sigma\Big(0.20 \cdot (\text{Defending}_{d,\text{eff}} - \text{Dribbling}_{c,\text{eff}}) + 0.08 \cdot (\text{Pace}_{d,\text{eff}} - \text{Pace}_{c,\text{eff}}) + 0.10 \cdot \frac{\text{Team.Physicality}}{10}\Big)$$
  - Resolves into **Clean Possession Win**, **50/50 Loose-Ball Deflection** (15%), or **Foul** ($1.8\times$ injury risk spike on hard challenges; awards free kick or penalty).
- **Shot Block & Clearance:** Defenders inside shooting cone ($\theta < 12^\circ$) roll a block check (`Defending` + `Tactical Discipline`); under high box pressure, low-`Composure` defenders execute a lofted **Clearance** upfield.

---

## 7. Off-the-Ball Kinematics & Team Compactness

### 7.1 Off-the-Ball Channel Runs & Overlapping Fullbacks
When carrier $c$ holds possession in zones $z \in \{2, 3\}$, eligible teammates $r$ trigger continuous off-the-ball runs toward open space $\mathbf{p}_{\text{run}}$:
- **Trigger Conditions:**
  - **Channel Run (`Inside FWD`, `Pressing FWD`, `Box-to-Box`):** Triggered when carrier $c$ faces forward with open space between opposing center-back and fullback ($\Delta y_{\text{gap}} > w_{\text{channel}}$). Target $\mathbf{p}_{\text{run}} = (x_c + \Delta x_{\text{lead}},\; y_{\text{gap}})$, where $\Delta x_{\text{lead}}$ scales with $\text{Pace}_{r,\text{eff}}$ and `Tempo`.
  - **Overlapping Fullback (`Inverted FB` = off, standard wide `DEF`):** Triggered when wide teammate (`Inside FWD` or wide `MID`) cuts inside toward the half-space ($|y_c - y_{\text{center}}| < y_{\text{half}}$) in $z \in \{2, 3\}$. Fullback surges along the touchline ($y_{\text{touchline}} \pm 3\text{m}$) past $x_c$, while `Anchor MID` or weak-side `DEF` shifts laterally to cover the vacated flank.
- **Run Velocity & Offside Discipline:**
  $$v_{\text{run}} = v_{\text{base}} \times \left(0.78 + 0.025 \cdot \text{Pace}_{r,\text{eff}}\right) \times \left(0.85 + 0.15 \cdot \text{Tempo}\right)$$
  Runners decelerate and time lateral bends near the opponent's last defender $x_{\text{line}}$ with offside avoidance probability $P_{\text{onside}} = \sigma\big(0.22 \cdot (\text{Composure}_{r,\text{eff}} + \text{Team.TacticalDiscipline} - 20)\big)$.

### 7.2 Defensive Block Compactness & Horizontal Shifting
Out-of-possession defenders $i \in \text{DEF} \cup \text{MID}$ compute target anchor positions $\mathbf{p}_{i,\text{def}} = (x_{i,\text{def}}, y_{i,\text{def}})$ each tick rather than holding static formation coordinates:
- **Horizontal Ball-Side Shift:** The entire defensive block shifts laterally toward ball coordinate $y_{\text{ball}}$:
  $$y_{i,\text{def}} = y_{i,\text{base}} + \kappa_{\text{shift}} \cdot (y_{\text{ball}} - y_{\text{center}}), \quad \kappa_{\text{shift}} = 0.35 + 0.25 \cdot \frac{\text{Team.TacticalDiscipline}}{20}$$
- **Vertical & Horizontal Compactness Compression:** Inter-line spacing shrinks when `Mentality` is low or when defending inside $z \in \{0, 1\}$:
  $$\Delta x_{\text{lines}} = \Delta x_{\text{base}} \times \left(0.72 + 0.35 \cdot \text{Mentality}\right) \times \left(1.15 - 0.15 \cdot \frac{\text{Team.Cohesion}}{20}\right)$$
  This compresses central passing corridors (increasing lane interception width $w_{\text{int}}$ by $+20\%$) while deliberately leaving weak-side switch space open.

  ---

## 8. Attacking & Defending Strategy Engine

### 8.1 Tactical Control Vector ($\mathbf{T}$)
Each team's strategy is governed by four continuous tactical sliders ($[0.20, 1.00]$) plus discrete selections:
$$\mathbf{T} = \big(\text{Mentality } M,\; \text{Pressing } P,\; \text{Tempo } \tau,\; \text{DefensiveLine } L,\; \text{Formation},\; \text{SetPieceRoutine}\big)$$

### 8.2 Attacking Strategy Mechanics (In-Possession)
- **Possession vs. Direct Transition Weight ($W_{\text{direct}}$):**
  Determines whether the carrier recycles safely or forces vertical passes/runs:
  $$W_{\text{direct}} = 0.55 \cdot \tau + 0.30 \cdot M + 0.15 \cdot \left(1 - \frac{\text{Opp.Pressing}}{1.2}\right)$$
  - High $W_{\text{direct}}$ favors **Through Balls**, **Lofted Balls**, and **Channel Runs** (`Section 6.1 & 7.1`).
  - Low $W_{\text{direct}}$ favors **Short Combinations** and **Progressive Switches** to pull the opponent's block horizontally (`Section 7.2`).
- **Attacking Width & Overloads:**
  - `Inverted FB` shifts fullback target $y$ inward by $\Delta y = 0.35 \cdot (y_{\text{center}} - y_{\text{base}})$, adding $+1$ central overload in zone $z=2$ (`+0.08` central pass progression) while relying on `Anchor MID` for rest-defense cover.
  - `Inside FWD` narrows wide attackers into half-spaces, creating overlap lanes (`Section 7.1`) and increasing shot frequency in $z=3$.
- **Counter-Attack Surge Multiplier ($M_{\text{counter}}$):**
  Triggered for $3\text{ ticks}$ immediately after a clean **Tackle** or **Lane Interception** in $z \in \{0, 1, 2\}$ when opponent's `DefensiveLine` $L > 0.65$:
  $$M_{\text{counter}} = 1 + 0.35 \cdot \tau \cdot \max(0,\; L_{\text{opp}} - 0.50)$$
  Boosts carrier/runner sprint velocity $v_{\text{carry}}, v_{\text{run}}$ and reduces defender recovery alignment by $20\%$.

### 8.3 Defending Strategy Mechanics (Out-of-Possession)
- **Engagement Trigger Line ($x_{\text{engage}}$):**  
  Determines where defenders initiate active pressing instead of holding shape:
  $$x_{\text{engage}} = x_{\text{own\_goal}} + \text{PitchLength} \times \left(0.22 + 0.58 \cdot L\right)$$
  - **High Line ($L > 0.70$):** Compresses play into opponent's half (`+25%` turnover rate vs. low-`Composure` defenders) but exposes space behind ($x > x_{\text{engage}}$) to **Through Balls** and **Lofted Balls**.
  - **Low Block ($L < 0.35$):** Anchors 2 compact banks near $z \in \{0, 1\}$, shrinking inter-line spacing $\Delta x_{\text{lines}}$ (`Section 7.2`) and cutting opponent box $xG$ by $-22\%$, while conceding midfield possession.
- **Pressing Trap Intensity ($I_{\text{trap}}$):**
  When opponent ball carrier enters touchline channels or central `Anchor MID` zone:
  $$I_{\text{trap}} = P \times \left(0.75 + 0.25 \cdot \frac{\text{Team.TacticalDiscipline}}{20}\right) \times \left(0.55 + 0.45 \cdot \frac{\bar{F}_{\text{pressers}}}{100}\right)$$
  Scales closing speed $v_{\text{def}}$, increases $\Delta_{\text{press}}$ (`Section 3.1`), and drains pressing squad stamina per `Section 4.1`.

  ---

## 9. Goalkeeper Sweeper-Keeper & Distribution Mechanics

### 9.1 Sweeper-Keeper Rush-Outs vs. Through Balls
When an opponent plays a **Ground Through Ball** or **Lofted Ball** into the space behind the defensive line ($x_{\text{target}} > x_{\text{line}}$), the defending Goalkeeper evaluates a rush-out interception if they have the `Sweeper` trait or `DefensiveLine > 0.65`:
- **Arrival Time Race ($\Delta t_{\text{rush}}$):**
  $$t_{\text{GK}} = \frac{\|\mathbf{p}_{\text{target}} - \mathbf{p}_{\text{GK}}\|}{v_{\text{GK}}}, \qquad v_{\text{GK}} = v_{\text{base}} \times \left(0.76 + 0.024 \cdot \text{Pace}_{\text{GK,eff}}\right) \times M_{\text{sweeper}}$$
  where $M_{\text{sweeper}} = 1.15$ if the GK holds the `Sweeper` trait (`1.00` otherwise).
- **Rush-Out Trigger & Clearance Outcome:**
  - Triggered when $t_{\text{GK}} \le t_{\text{attacker}} + 0.25\text{s}$ and $\|\mathbf{p}_{\text{target}} - \mathbf{p}_{\text{goal}}\| < 26\text{m}$.
  - **Interception Success ($P_{\text{sweep}}$):**
    $$P_{\text{sweep}} = \sigma\Big(0.22 \cdot (\text{Pace}_{\text{GK,eff}} + \text{Composure}_{\text{GK,eff}} - \text{Pace}_{\text{att,eff}} - 10) + 0.35 \cdot (t_{\text{attacker}} - t_{\text{GK}})\Big)$$
  - **Success:** GK rushes outside the box, executes a first-time lofted clearance or controlled pass to a fullback, and immediately retreats to goal coordinates.
  - **Failure (Caught in No-Man's-Land):** Attacker rounds or chips the stranded GK, boosting shot $xG$ by $+0.28$.

### 9.2 Short Buildup vs. Long GK Distribution
When the GK collects a save, goal kick, or back-pass, distribution mode is chosen dynamically from `Tempo` $\tau$, `Mentality` $M$, and opponent pressing intensity $I_{\text{trap}}$:
- **Short Distribution Weight ($W_{\text{short}}$):**
  $$W_{\text{short}} = \sigma\Big(2.4 \cdot (0.65 - \tau) + 0.15 \cdot (\text{Passing}_{\text{GK,eff}} + \text{Composure}_{\text{GK,eff}} - 20) - 1.4 \cdot I_{\text{trap}}\Big)$$
- **Short Buildup Pass (Roll / Ground Pass to `DEF` or `Anchor MID`):**
  - High base completion ($P_{\text{pass}}$ with $\delta_{\text{distance}} = 0.03$), retains possession in $z=1$ and draws opponent pressers forward (`+12%` space opened in $z=2$ on the subsequent pass).
  - Vulnerable if `Composure` of receiving `DEF` is low against `Pressing > 0.75`.
- **Long Distribution Kick (Lofted Ball to `FWD` / Wide Channel in $z \in \{2, 3\}$):**
  - Triggered when $1 - W_{\text{short}}$ is sampled or under heavy box press.
  - Bypasses $z=1$ press completely; resolved as a 50/50 aerial/second-ball duel in midfield weighted by target receiver's `Pace` + `Composure` vs. opposing center-back's `Defending` + `Team.Physicality`.

  ---

## 10. Conditional Match Plans & Director Mode Automation

### 10.1 Automated Tactical Triggers (`Director Mode` & `Touchline Auto-Assist`)
In `Director Mode`, the headless 90-minute simulator evaluates up to 3 prioritized user-defined `IF (condition) THEN (action)` rules at each 5-minute checkpoint ($t \in \{5, 10, \dots, 85\}$):
- **Scoreline & Time Triggers:**
  - `Leading` ($\Delta S > 0$) and $t \ge 65$: shifts $\Delta L = -0.20$, $\Delta \tau = -0.15$, $\Delta M = -0.15$, and activates `Slow Tempo & Keep Ball` shout (`+0.08` short pass retention, `-12%` stamina drain).
  - `Trailing` ($\Delta S < 0$) and $t \ge 60$: shifts $\Delta M = +0.25$, $\Delta L = +0.18$, $\Delta P = +0.15$, and triggers `Push Higher` shout.
  - `Drawing` ($\Delta S = 0$) and $t \ge 75$ against `Low Block` ($L_{\text{opp}} < 0.38$): switches `BuildUpFocus` to `Flanks` (`+18%` cross/cutback frequency).
- **Fatigue & Injury-Prevention Auto-Subs ($t \ge 55$, max 5 subs):**
  - Automatically replaces any outfield starter with $F_c < F_{\text{threshold}}$ (default `54%`, or `60%` if `InjuryProneness >= 14`) with the highest-fit bench player in the same/adjacent role (`M_fit >= 0.85`).

  ---

## 12. Multi-Season Aging Curves, Retirement & Youth Academy Generation

### 12.1 Annual Aging Curve & Attribute Drift ($\Delta A_{\text{season}}$)
At the end of each season (prior to Pre-Season), every player increments age $a \leftarrow a + 1$ and rolls seasonal attribute changes across physical (`Pace`, `Stamina`), technical (`Passing`, `Dribbling`, `Finishing`, `Defending`), and mental (`Composure`) groups:
- **Youth Growth Phase ($a \le 22$):**
  $$\Delta A_{\text{season}} = \text{round}\Big(\mathcal{U}(0.4, 1.4) \times \left(0.65 + 0.35 \cdot \frac{\text{MinutesPlayed}}{900}\right) \times M_{\text{youth}}\Big)$$
  where $M_{\text{youth}} = 1.15$ if Manager unlocked `Youth Academy Focus` (`1.00` otherwise), capped at player's hidden `potentialCeiling` ($\in [14, 20]$).
- **Prime Plateau ($23 \le a \le 29$):**
  - Physical and technical attributes remain stable ($\Delta \in \{0, +1\}$ for high `avgRating >= 7.3`), while `Composure` can still gain $+1$ up to age $31$.
- **Post-30 Decline Curve ($a \ge 30$):**
  - **Physical Decay (`Pace`, `Stamina`):** Accelerates quadratically past age 30:
    $$\Delta A_{\text{phys}} = -\text{round}\Big(\big(0.35 + 0.14 \cdot (a - 30)^2\big) \times M_{\text{sports\_sci}} \times \mathcal{U}(0.75, 1.25)\Big)$$
    *(mitigated by $M_{\text{sports\_sci}} = 0.80$ if Manager unlocked `Cryo Recovery` or player holds `Ironman` trait).*
  - **Technical & Mental Retention:** `Passing`, `Finishing`, `Defending`, and `Composure` resist decline until $a \ge 33$, decaying at $0.45 \times |\Delta A_{\text{phys}}|$ thereafter.

### 12.2 Retirement Probability ($P_{\text{retire}}$)
Evaluated after seasonal aging for any player aged $a \ge 32$:
$$P_{\text{retire}}(a) = \text{clamp}_{[0, 1]}\Big(0.08 \cdot (a - 31)^{1.65} + 0.15 \cdot \mathbb{I}[\text{InjuredWeeks} \ge 3] + 0.12 \cdot \mathbb{I}[\text{MinutesPlayed} < 180] - 0.10 \cdot \mathbb{I}[\text{KeyStarter}]\Big)$$
- Mandatory retirement triggers at $a \ge 38$ (or $a \ge 40$ for `GK`).
- Retiring players meeting Hall of Fame thresholds (`3+ seasons` with `avgRating >= 7.4` or `50+ career G+A`) automatically induct into `hallOfFame` (`SPEC.md` Section 12).

### 12.3 Annual Youth Academy Intake Generation
Each Pre-Season generates $N_{\text{intake}} = 3$ (or $4$ with `Youth Academy Focus`) U-18 prospects ($a \in \{16, 17, 18\}$) per club:
- **Base Starting Attributes:** Sampled from $\mathcal{N}(\mu_0, \sigma_0^2)$ with $\mu_0 = 8.5 + 0.8 \cdot \mathbb{I}[\text{YouthFocus}]$ and $\sigma_0 = 1.8$, clamped to $[5, 14]$.
- **Potential Ceiling ($C_{\text{pot}}$):**
  $$C_{\text{pot}} = \text{clamp}_{[12, 20]}\Big(\text{round}\big(\mathcal{N}(14.8 + 0.9 \cdot \mathbb{I}[\text{YouthFocus}],\; 2.1)\big)\Big)$$
- **Academy Trait Spark:** $25\%$ chance (`35%` with `Youth Academy Focus`) to spawn with 1 innate level-1 RPG trait (`Engine`, `PressResistant`, `Clinical`, or `Sweeper` for GK).
