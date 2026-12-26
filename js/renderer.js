/* ==========================================================================
   Meadowline — Phase 5: Procedural 2D Stadium & Stylized Player Graphics
   1. Live PitchRenderer: Tiered Stadium Bowl, Dugouts, 3D Cross-Hatched Goals,
      Corner Floodlights & Motes, Top-Down Stylized Player Silhouettes with
      Stride Sway, Radial Fitness Rings, Ball Glow Trail, Celebration Ripples
   2. Post-Match Passing Network & Cumulative xG Step-Chart
   3. Minimalist 2D Penalty Shootout Renderer
   ========================================================================== */

window.Meadowline = window.Meadowline || {};

(function (M) {
  'use strict';

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function lerpAngle(a, b, t) {
    var diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return a + diff * t;
  }

  function getCanvasPalette() {
    var dark = document.documentElement.dataset.theme !== 'light';
    if (dark) {
      return {
        dark: true,
        stadiumBg: '#0B0F26',
        standOuter: '#111738',
        standMid: '#161E48',
        standInner: '#1C2658',
        seatRow: 'rgba(165, 180, 252, 0.09)',
        apron: '#0E1530',
        dugoutBg: '#1D254D',
        dugoutBorder: 'rgba(251, 191, 36, 0.42)',
        pitchBg: '#14533C',
        stripeA: '#165B42',
        stripeB: '#124C37',
        chalk: 'rgba(248, 250, 252, 0.56)',
        chalkDot: 'rgba(255, 255, 255, 0.80)',
        zoneDash: 'rgba(255, 255, 255, 0.075)',
        goalPost: '#F8FAFC',
        goalNet: 'rgba(241, 245, 249, 0.34)',
        homeToken: '#38BDF8',
        homeTrim: '#1D4ED8',
        awayToken: '#FB7185',
        awayTrim: '#BE123C',
        headFill: '#F1E8DC',
        headStroke: '#0F172A',
        tokenText: '#0B1026',
        tokenBorder: 'rgba(255, 255, 255, 0.88)',
        ballFill: '#FFFFFF',
        ballStroke: '#0F172A',
        passHome: '186, 230, 253',
        passAway: '253, 164, 175',
        chartBg: '#141938',
        chartGrid: 'rgba(165, 180, 252, 0.16)',
        chartText: '#99A9DB',
        chartLabel: '#F8FAFC',
        nodeLabel: '#F8FAFC'
      };
    }
    return {
      dark: false,
      stadiumBg: '#cfc7b8',
      standOuter: '#d7d0c2',
      standMid: '#dfd8cb',
      standInner: '#e7e1d5',
      seatRow: 'rgba(42, 52, 55, 0.07)',
      apron: '#c8c0b1',
      dugoutBg: '#ece6da',
      dugoutBorder: 'rgba(42, 52, 55, 0.24)',
      pitchBg: '#758d77',
      stripeA: '#7b937d',
      stripeB: '#738b75',
      chalk: 'rgba(246, 242, 234, 0.75)',
      chalkDot: 'rgba(246, 242, 234, 0.85)',
      zoneDash: 'rgba(246, 242, 234, 0.10)',
      goalPost: '#faf7f1',
      goalNet: 'rgba(246, 242, 234, 0.42)',
      homeToken: '#3c5966',
      homeTrim: '#283f4a',
      awayToken: '#b46a55',
      awayTrim: '#874837',
      headFill: '#efe8dd',
      headStroke: '#2a3437',
      tokenText: '#faf7f1',
      tokenBorder: 'rgba(250, 247, 241, 0.82)',
      ballFill: '#faf7f1',
      ballStroke: '#2a3437',
      passHome: '244, 241, 234',
      passAway: '245, 224, 214',
      chartBg: '#f3efe6',
      chartGrid: '#ddd5c5',
      chartText: '#68787c',
      chartLabel: '#2a3437',
      nodeLabel: 'rgba(42, 52, 55, 0.85)'
    };
  }

  /* ========================================================================
     1. LIVE 2D STADIUM & STYLIZED PLAYER PITCH RENDERER
     ======================================================================== */
  function PitchRenderer(canvas, tooltipEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tooltipEl = tooltipEl;
    this.engine = null;
    this.overlays = { lines: false, traps: false, runs: false };

    this.nodes = {};
    this.ball = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, z: 0, flight: null, trail: [] };
    this.passLines = [];
    this.carryTrails = []; // Visible dotted dribble carry paths
    this.activeCarry = null; // { id, tx, ty, timer }
    this.activeGkSweep = null; // { id, tx, ty, timer, success }
    this.ripples = [];
    this.particles = [];
    this.motes = [];

    this.hoveredId = null;
    this.rafId = null;
    this.lastTs = 0;

    this._initFloodlightMotes();
    this._bindHover();
  }

  PitchRenderer.prototype._initFloodlightMotes = function () {
    this.motes = [];
    var corners = [[0.03, 0.04], [0.97, 0.04], [0.03, 0.96], [0.97, 0.96]];
    for (var c = 0; c < corners.length; c++) {
      for (var i = 0; i < 5; i++) {
        var cx = corners[c][0], cy = corners[c][1];
        var dx = cx < 0.5 ? 1 : -1;
        var dy = cy < 0.5 ? 1 : -1;
        this.motes.push({
          baseX: cx + dx * (0.04 + Math.random() * 0.14),
          baseY: cy + dy * (0.04 + Math.random() * 0.14),
          r: 1.0 + Math.random() * 1.4,
          phase: Math.random() * Math.PI * 2,
          speed: 0.4 + Math.random() * 0.6
        });
      }
    }
  };

  PitchRenderer.prototype.setOverlays = function (cfg) {
    if (!cfg) return;
    this.overlays = {
      lines: !!cfg.lines,
      traps: !!cfg.traps,
      runs: !!cfg.runs
    };
  };

  PitchRenderer.prototype.attachEngine = function (engine) {
    this.engine = engine;
    this.matchKits = M.resolveMatchKits(M.CLUBS[0], engine.opponent);
    this.nodes = {};
    this.passLines = [];
    this.carryTrails = [];
    this.activeCarry = null;
    this.activeGkSweep = null;
    this.ripples = [];
    this.ball = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, z: 0, flight: null, trail: [] };
    this._initWeatherParticles();
    this._syncNodes(true);
  };

  PitchRenderer.prototype._initWeatherParticles = function () {
    this.particles = [];
    if (!this.engine || !this.engine.weather || this.engine.weather.id === 'clear') return;
    var wId = this.engine.weather.id;
    var count = wId === 'light-rain' ? 46 : wId === 'heavy-turf' ? 30 : 20;
    for (var i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random(), y: Math.random(),
        len: wId === 'breezy' ? (0.04 + Math.random() * 0.06) : (0.014 + Math.random() * 0.018),
        speed: wId === 'light-rain' ? (0.35 + Math.random() * 0.25) : (0.12 + Math.random() * 0.14),
        phase: Math.random() * Math.PI * 2
      });
    }
  };

  PitchRenderer.prototype.getHomePositionsSnapshot = function () {
    var snap = {};
    var self = this;
    Object.keys(this.nodes).forEach(function (id) {
      if (self.nodes[id].side === 'home') {
        snap[id] = { x: self.nodes[id].x, y: self.nodes[id].y };
      }
    });
    return snap;
  };

  PitchRenderer.prototype.start = function () {
    if (this.rafId) return;
    var self = this;
    this.lastTs = performance.now();
    function loop(ts) {
      var dt = Math.min(0.05, (ts - self.lastTs) / 1000);
      self.lastTs = ts;
      self._update(dt, ts / 1000);
      self._draw(ts / 1000);
      self.rafId = requestAnimationFrame(loop);
    }
    this.rafId = requestAnimationFrame(loop);
  };

  PitchRenderer.prototype.stop = function () {
    if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
  };

  PitchRenderer.prototype.ingestVisualEvents = function (events) {
    if (!events || !events.length) return;
    this._syncNodes(false);
    var self = this;
    events.forEach(function (ev) {
      var fromN = self.nodes[ev.fromId];
      var toN = self.nodes[ev.toId];
      if (!fromN || !toN) return;

      if (ev.type === 'pass' || ev.type === 'shot' || ev.type === 'save' || ev.type === 'goal') {
        self.passLines.push({
          x1: fromN.x, y1: fromN.y, x2: toN.x, y2: toN.y,
          team: ev.team, type: ev.type, passType: ev.passType || 'short',
          arcHeight: ev.arcHeight || 0, alpha: 0.85
        });
        // Trigger smooth parabolic 3D ball flight (height separation & apex scaling)
        if (ev.type === 'pass') {
          var arcH = ev.arcHeight || 0;
          var dur = ev.passType === 'lofted' ? 0.52 : ev.passType === 'switch' ? 0.44 : ev.passType === 'cross' ? 0.40 : 0.26;
          self.ball.flight = {
            x1: fromN.x, y1: fromN.y, x2: toN.x, y2: toN.y,
            arcHeight: arcH, passType: ev.passType || 'short',
            t: 0, dur: dur
          };
        }
      }

      if (ev.type === 'dribble') {
        // Launch visible continuous dribble carry surge + dotted carry trail
        var carryDx = ev.dx || (ev.team === 'home' ? 0.12 : -0.12);
        var carryDy = ev.dy || 0;
        var destX = clamp(fromN.x + carryDx, 0.06, 0.94);
        var destY = clamp(fromN.y + carryDy, 0.09, 0.91);
        self.activeCarry = {
          id: ev.fromId,
          tx: destX,
          ty: destY,
          team: ev.team,
          timer: 1.35
        };
        self.carryTrails.push({
          x1: fromN.x, y1: fromN.y,
          x2: destX, y2: destY,
          team: ev.team,
          alpha: 0.85
        });
        self.ripples.push({
          x: fromN.x, y: fromN.y, r: 5, maxR: 26,
          color: ev.team === 'home' ? '#a6cdb2' : '#e6bfb0',
          alpha: 0.58, speed: 3.4, decay: 0.9, width: 1.5
        });
      } else if (ev.type === 'gk-sweep') {
        // Sweeper-Keeper rushes out of the box toward the interception point
        self.activeGkSweep = {
          id: ev.gkId,
          tx: ev.tx,
          ty: ev.ty,
          timer: 1.25,
          success: !!ev.success
        };
        self.ripples.push({
          x: ev.tx, y: ev.ty, r: 6, maxR: 38,
          color: ev.success ? '#c9a255' : '#d96b6b',
          alpha: 0.85, speed: 3.6, decay: 0.72, width: 2.0
        });
      } else if (ev.type === 'foul') {
        self.ripples.push({
          x: toN.x, y: toN.y, r: 6, maxR: 38,
          color: '#d96b6b', alpha: 0.88, speed: 3.8, decay: 0.78, width: 2.0
        });
      } else if (ev.type === 'pass') {
        // Soft expanding ripple when a pass connects
        self.ripples.push({
          x: toN.x, y: toN.y, r: 5, maxR: 25,
          color: ev.team === 'home' ? '#d8e6de' : '#e6bfb0',
          alpha: 0.50, speed: 3.8, decay: 1.05, width: 1.4
        });
      } else if (ev.type === 'goal') {
        var gx = ev.team === 'home' ? 0.98 : 0.02;
        self.ball.tx = gx;
        self.ball.ty = 0.5;
        // Calm golden-cream multi-ring celebration around the scorer & goal
        self.ripples.push({
          x: fromN.x, y: fromN.y, r: 8, maxR: 62,
          color: '#f0d99b', alpha: 0.95, speed: 2.6, decay: 0.52, width: 2.4
        });
        self.ripples.push({
          x: fromN.x, y: fromN.y, r: 4, maxR: 40,
          color: '#f2efe9', alpha: 0.88, speed: 2.2, decay: 0.55, width: 1.8
        });
        self.ripples.push({
          x: gx, y: 0.5, r: 10, maxR: 76,
          color: '#f0d99b', alpha: 0.85, speed: 2.8, decay: 0.58, width: 2.2
        });
      } else if (ev.type === 'turnover') {
        self.ripples.push({
          x: toN.x, y: toN.y, r: 6, maxR: 34,
          color: '#d8ac5e', alpha: 0.78, speed: 4.2, decay: 0.9, width: 1.8
        });
      } else if (ev.type === 'save') {
        self.ripples.push({
          x: toN.x, y: toN.y, r: 6, maxR: 42,
          color: '#f2efe9', alpha: 0.82, speed: 4.0, decay: 0.85, width: 2.0
        });
      }
    });
  };

  PitchRenderer.prototype._syncNodes = function (snapImmediate) {
    if (!this.engine) return;
    var activeIds = {};
    var self = this;
    function upsert(player, side) {
      activeIds[player.id] = true;
      var target = self._computeTargetPos(player, side);
      if (!self.nodes[player.id]) {
        self.nodes[player.id] = {
          x: snapImmediate ? target.x : (side === 'home' ? 0.48 : 0.52),
          y: snapImmediate ? target.y : 0.97,
          tx: target.x, ty: target.y,
          angle: side === 'home' ? 0 : Math.PI,
          stridePhase: Math.random() * Math.PI * 2,
          moveSpeed: 0,
          side: side, player: player, phase: Math.random() * Math.PI * 2
        };
      } else {
        self.nodes[player.id].player = player;
        self.nodes[player.id].tx = target.x;
        self.nodes[player.id].ty = target.y;
      }
    }
    this.engine.homeOnPitch.forEach(function (p) { upsert(p, 'home'); });
    this.engine.awayOnPitch.forEach(function (p) { upsert(p, 'away'); });
    Object.keys(this.nodes).forEach(function (id) { if (!activeIds[id]) delete self.nodes[id]; });
  };

  // Phase-Based Roles + Section 7 Off-the-Ball Channel Runs, Overlapping Fullbacks & Defensive Compactness
  PitchRenderer.prototype._computeTargetPos = function (player, side) {
    var slot = this.engine.getSlotForPlayer(player, side);
    var tRoleObj = this.engine.getTacticalRole(player, side);
    var bx = slot.x, by = slot.y, role = slot.role;
    var tactics = this.engine.getTeamTactics(side);
    var ratings = this.engine.getTeamRatings ? this.engine.getTeamRatings(side) : { cohesion: 76, discipline: 76 };
    var hasBall = this.engine.possession === side;

    var ballZoneX = (this.engine.zone + 0.5) / 5;
    var relBallX = side === 'home' ? ballZoneX : (1 - ballZoneX);
    var relBallY = side === 'home' ? this.ball.y : (1 - this.ball.y);
    var laneShift = (this.engine.lane - 1) * 0.085;

    var lineOffset = ((tactics.defensiveLine - 50) / 50) * 0.11;
    var mentalityOffset = ((tactics.mentality - 50) / 50) * 0.11;
    var pressPush = (!hasBall && tactics.pressing > 50) ? ((tactics.pressing - 50) / 50) * 0.09 : 0;

    var x = bx, y = by;
    if (role === 'GK') {
      x = 0.065 + Math.max(0, lineOffset * 0.35);
      y = 0.50 + laneShift * 0.35;
    } else if (role === 'DEF') {
      x = bx + lineOffset + (relBallX - 0.5) * 0.24 + (hasBall ? 0.04 : -0.03) + pressPush * 0.5;
      y = by + laneShift * 0.7;
    } else if (role === 'MID') {
      x = bx + mentalityOffset * 0.8 + (relBallX - 0.5) * 0.30 + (hasBall ? 0.05 : -0.02) + pressPush;
      y = by + laneShift * 0.95;
    } else {
      x = bx + mentalityOffset + (relBallX - 0.5) * 0.26 + (hasBall ? 0.06 : -0.05) + pressPush * 0.7;
      y = by + laneShift * 0.85;
    }

    // Distinct phase-based tactical role offsets
    if (role !== 'GK' && tRoleObj) {
      var phaseOff = hasBall ? tRoleObj.inPoss : tRoleObj.outPoss;
      if (phaseOff) {
        x += phaseOff.dx || 0;
        if (phaseOff.dyCenter) y = lerp(y, 0.50, phaseOff.dyCenter);
      }
    }

    // --- SECTION 7.1: OFF-THE-BALL CHANNEL RUNS & OVERLAPPING FULLBACKS ---
    var relZone = side === 'home' ? this.engine.zone : (4 - this.engine.zone);
    var isCarrier = player.id === this.engine.ballCarrierId;
    var paceNorm = (player.pace || 72) / 100;
    var tempoNorm = tactics.tempo / 100;

    if (hasBall && !isCarrier && (relZone === 2 || relZone === 3)) {
      var rid = tRoleObj ? tRoleObj.id : 'standard';
      // 1. Channel Run (Inside FWD, Pressing FWD, Box-to-Box) into half-space gap ahead of carrier
      if (rid === 'inside-fwd' || rid === 'pressing-fwd' || rid === 'box-to-box') {
        var leadDx = 0.07 + paceNorm * 0.06 + tempoNorm * 0.04;
        var targetChannelY = by < 0.5 ? 0.31 : 0.69;
        x = Math.min(0.91, Math.max(x, relBallX + leadDx));
        y = lerp(y, targetChannelY, 0.34);
      }
      // 2. Overlapping Fullback (standard wide DEF, not Inverted FB) surging down touchline when carrier is inside
      var isWideDef = role === 'DEF' && (by < 0.25 || by > 0.75) && rid !== 'inverted-fb';
      if (isWideDef && Math.abs(relBallY - 0.5) < 0.24) {
        var sameFlank = (by < 0.5 && relBallY <= 0.55) || (by > 0.5 && relBallY >= 0.45);
        if (sameFlank) {
          x = Math.min(0.84, Math.max(x + 0.14, relBallX + 0.07));
          y = by < 0.5 ? 0.09 : 0.91; // Surge along touchline
        } else {
          // Weak-side fullback tucks inside to cover vacated flank
          y = lerp(y, 0.50, 0.22);
        }
      }
      // Anchor MID shifts slightly toward overlapping flank for rest defense
      if (rid === 'anchor-mid') {
        y = lerp(y, relBallY, 0.18);
      }
    }

    // --- SECTION 7.2: DEFENSIVE BLOCK COMPACTNESS & HORIZONTAL BALL-SIDE SHIFT ---
    if (!hasBall && (role === 'DEF' || role === 'MID')) {
      var disc20 = (ratings.discipline || 76) / 5;
      var coh20 = (ratings.cohesion || 76) / 5;
      var kShift = 0.35 + 0.25 * (disc20 / 20);
      y = by + kShift * (relBallY - 0.50);

      // Vertical & horizontal compactness compression when Mentality is low or defending deep (z in {0, 1})
      var mentNorm = tactics.mentality / 100;
      var compFactor = clamp((0.72 + 0.35 * mentNorm) * (1.15 - 0.15 * (coh20 / 20)), 0.62, 1.05);
      if (relZone <= 1) compFactor *= 0.86;
      var blockCenterX = clamp(0.18 + relBallX * 0.42 + lineOffset * 0.5, 0.14, 0.58);
      x = blockCenterX + (x - blockCenterX) * compFactor;
      y = lerp(y, clamp(relBallY, 0.24, 0.76), (1 - compFactor) * 0.45);
    }

    x = clamp(x, 0.05, 0.94);
    y = clamp(y, 0.08, 0.92);
    if (side === 'away') { x = 1 - x; y = 1 - y; }
    return { x: x, y: y };
  };

  PitchRenderer.prototype._update = function (dt, timeSec) {
    if (!this.engine) return;
    this._syncNodes(false);

    var smooth = 1 - Math.exp(-3.4 * dt);
    var carrierNode = this.nodes[this.engine.ballCarrierId];
    var self = this;

    // Keep active dribble carrier surging visibly into open space
    if (this.activeCarry) {
      this.activeCarry.timer -= dt;
      if (this.activeCarry.timer <= 0 || this.engine.ballCarrierId !== this.activeCarry.id) {
        this.activeCarry = null;
      }
    }
    if (this.activeGkSweep) {
      this.activeGkSweep.timer -= dt;
      if (this.activeGkSweep.timer <= 0) {
        this.activeGkSweep = null;
      }
    }

    Object.keys(this.nodes).forEach(function (id) {
      var n = self.nodes[id];
      var driftX = Math.cos(timeSec * 0.9 + n.phase) * 0.0042;
      var driftY = Math.sin(timeSec * 1.1 + n.phase) * 0.0055;
      var targetX = n.tx + driftX;
      var targetY = n.ty + driftY;

      // Override target with active continuous dribble carry or Sweeper-Keeper rush-out!
      var isDribblingNow = self.activeCarry && self.activeCarry.id === id;
      var isGkSweeping = self.activeGkSweep && self.activeGkSweep.id === id;
      if (isDribblingNow) {
        targetX = self.activeCarry.tx;
        targetY = self.activeCarry.ty;
      } else if (isGkSweeping) {
        targetX = self.activeGkSweep.tx;
        targetY = self.activeGkSweep.ty;
      }

      if (carrierNode && n.side !== carrierNode.side && n.player.slotIndex > 0) {
        var oppTactics = self.engine.getTeamTactics(n.side);
        var isPressingFwd = self.engine.getTacticalRole(n.player, n.side).id === 'pressing-fwd';
        if (oppTactics.pressing >= 52 || isPressingFwd || self.activeCarry) {
          var dist = Math.hypot(carrierNode.x - n.x, carrierNode.y - n.y);
          var reach = isPressingFwd ? 0.28 : 0.24;
          if (dist < reach && dist > 0.03) {
            var pull = clamp(((oppTactics.pressing - 45) / 55) * 0.38 + (isPressingFwd ? 0.20 : 0) + (self.activeCarry ? 0.14 : 0), 0.14, 0.58);
            targetX = lerp(targetX, carrierNode.x, pull);
            targetY = lerp(targetY, carrierNode.y, pull);
          }
        }
      }

      var prevX = n.x, prevY = n.y;
      var nodeSmooth = (isDribblingNow || isGkSweeping) ? (1 - Math.exp(-5.6 * dt)) : smooth;
      n.x = lerp(n.x, targetX, nodeSmooth);
      n.y = lerp(n.y, targetY, nodeSmooth);

      var vx = (n.x - prevX) / Math.max(0.001, dt);
      var vy = (n.y - prevY) / Math.max(0.001, dt);
      var speed = Math.hypot(vx, vy);
      n.moveSpeed = lerp(n.moveSpeed || 0, speed, Math.min(1, dt * 8));
      n.stridePhase = (n.stridePhase || 0) + dt * (2.5 + clamp(n.moveSpeed * 28, 0, 12));

      // Smooth facing direction: face movement when striding, otherwise face the ball
      var desiredAngle;
      if (n.moveSpeed > 0.035) {
        desiredAngle = Math.atan2(vy, vx);
      } else {
        desiredAngle = Math.atan2(self.ball.y - n.y, self.ball.x - n.x);
      }
      n.angle = lerpAngle(n.angle || 0, desiredAngle, Math.min(1, dt * 7));
    });

    // Soft pairwise repulsion so players never overlap or clump awkwardly on the pitch
    var nodeIds = Object.keys(this.nodes);
    var minSep = 0.056;
    for (var ai = 0; ai < nodeIds.length; ai++) {
      var nA = this.nodes[nodeIds[ai]];
      for (var bi = ai + 1; bi < nodeIds.length; bi++) {
        var nB = this.nodes[nodeIds[bi]];
        var dx = nB.x - nA.x;
        var dy = nB.y - nA.y;
        var dist = Math.hypot(dx, dy);
        if (dist > 0.0001 && dist < minSep) {
          var push = (minSep - dist) * 0.24;
          var ux = dx / dist, uy = dy / dist;
          nA.x = clamp(nA.x - ux * push, 0.04, 0.96);
          nA.y = clamp(nA.y - uy * push, 0.06, 0.94);
          nB.x = clamp(nB.x + ux * push, 0.04, 0.96);
          nB.y = clamp(nB.y + uy * push, 0.06, 0.94);
        }
      }
    }

    // Continuous DRIBBLE tether cadence vs parabolic PASS_FLIGHT (MATH_MODEL Sec 2.2 & 6.1)
    if (this.ball.flight) {
      var fl = this.ball.flight;
      fl.t += dt / fl.dur;
      if (fl.t >= 1) {
        this.ball.x = fl.x2;
        this.ball.y = fl.y2;
        this.ball.z = 0;
        this.ball.flight = null;
      } else {
        var ease = fl.t;
        this.ball.x = lerp(fl.x1, fl.x2, ease);
        this.ball.y = lerp(fl.y1, fl.y2, ease);
        // Parabolic height arc: 4 * t * (1 - t) * arcHeight
        this.ball.z = 4 * ease * (1 - ease) * fl.arcHeight;
      }
    } else {
      this.ball.z = lerp(this.ball.z || 0, 0, Math.min(1, dt * 12));
      if (carrierNode) {
        var ang = carrierNode.angle || (carrierNode.side === 'home' ? 0 : Math.PI);
        var touchDist = 0.015 + 0.008 * Math.abs(Math.sin((carrierNode.stridePhase || timeSec * 5)));
        this.ball.tx = clamp(carrierNode.x + Math.cos(ang) * touchDist, 0.02, 0.98);
        this.ball.ty = clamp(carrierNode.y + Math.sin(ang) * touchDist, 0.04, 0.96);
      }
      var ballSmooth = 1 - Math.exp(-9.5 * dt);
      this.ball.x = lerp(this.ball.x, this.ball.tx, ballSmooth);
      this.ball.y = lerp(this.ball.y, this.ball.ty, ballSmooth);
    }

    // Subtle ball soft-glow trail
    if (!this.ball.trail) this.ball.trail = [];
    var lastPt = this.ball.trail[this.ball.trail.length - 1];
    if (!lastPt || Math.hypot(this.ball.x - lastPt.x, this.ball.y - lastPt.y) > 0.0025) {
      this.ball.trail.push({ x: this.ball.x, y: this.ball.y, alpha: 0.65 });
      if (this.ball.trail.length > 16) this.ball.trail.shift();
    }
    for (var ti = this.ball.trail.length - 1; ti >= 0; ti--) {
      this.ball.trail[ti].alpha -= dt * 1.4;
      if (this.ball.trail[ti].alpha <= 0.02) this.ball.trail.splice(ti, 1);
    }

    for (var i = this.passLines.length - 1; i >= 0; i--) {
      this.passLines[i].alpha -= dt * 0.42;
      if (this.passLines[i].alpha <= 0.01) this.passLines.splice(i, 1);
    }
    for (var ci = this.carryTrails.length - 1; ci >= 0; ci--) {
      this.carryTrails[ci].alpha -= dt * 0.36;
      if (this.carryTrails[ci].alpha <= 0.01) this.carryTrails.splice(ci, 1);
    }
    for (var j = this.ripples.length - 1; j >= 0; j--) {
      var rp = this.ripples[j];
      rp.r += (rp.maxR - rp.r) * Math.min(1, dt * (rp.speed || 4.0));
      rp.alpha -= dt * (rp.decay || 0.85);
      if (rp.alpha <= 0.01) this.ripples.splice(j, 1);
    }

    var wId = this.engine.weather ? this.engine.weather.id : 'clear';
    this.particles.forEach(function (pt) {
      if (wId === 'light-rain') {
        pt.x = (pt.x + dt * pt.speed * 0.35) % 1;
        pt.y = (pt.y + dt * pt.speed) % 1;
      } else if (wId === 'breezy') {
        pt.x = (pt.x + dt * pt.speed * 1.4) % 1;
        pt.y = (pt.y + Math.sin(timeSec + pt.phase) * dt * 0.02 + 1) % 1;
      } else if (wId === 'heavy-turf') {
        pt.y = (pt.y + dt * pt.speed * 0.25) % 1;
      }
    });
  };

  /* ------------------------------------------------------------------------
     PROCEDURAL 2D ARCHITECTURAL STADIUM BOWL + 3D GOALS + FLOODLIGHTS
     ------------------------------------------------------------------------ */
  function drawGoal3D(ctx, x, y, w, h, side, pal) {
    var isLeft = side === 'left';
    var backX = isLeft ? x - w : x + w;

    // Soft ground shadow behind goal
    ctx.save();
    ctx.fillStyle = pal.dark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(34, 46, 38, 0.20)';
    ctx.fillRect(isLeft ? backX - 3 : x, y + 3, w + 3, h + 2);

    // Recessed net interior
    ctx.fillStyle = pal.dark ? 'rgba(10, 16, 13, 0.55)' : 'rgba(246, 242, 234, 0.22)';
    ctx.fillRect(isLeft ? backX : x, y, w, h);

    // Fine cross-hatched net mesh
    ctx.strokeStyle = pal.goalNet;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    var step = 5;
    for (var gy = y + step; gy < y + h; gy += step) {
      ctx.moveTo(isLeft ? backX : x, gy);
      ctx.lineTo(isLeft ? x : backX, gy);
    }
    for (var gx = step; gx < w; gx += step) {
      var lx = isLeft ? (backX + gx) : (x + gx);
      ctx.moveTo(lx, y);
      ctx.lineTo(lx, y + h);
    }
    ctx.stroke();

    // 3D depth back stanchions & crossbar frame
    ctx.strokeStyle = pal.goalPost;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    // Back frame slightly inset for 3D perspective
    ctx.moveTo(x, y);
    ctx.lineTo(backX, y + 3);
    ctx.lineTo(backX, y + h - 3);
    ctx.lineTo(x, y + h);
    ctx.stroke();

    // Crisp front goalposts
    ctx.fillStyle = pal.goalPost;
    ctx.beginPath(); ctx.arc(x, y, 2.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y + h, 2.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawStadiumAndPitch(ctx, w, h, padX, padY, includeStadium, matchKits, timeSec, weatherId) {
    var pal = getCanvasPalette();
    var pw = w - padX * 2;
    var ph = h - padY * 2;
    var homeAccent = (matchKits && matchKits.home) ? matchKits.home.primary : pal.homeToken;
    var awayAccent = (matchKits && matchKits.away) ? matchKits.away.primary : pal.awayToken;

    if (includeStadium) {
      // 1. Tiered Architectural Stadium Bowl
      ctx.fillStyle = pal.stadiumBg;
      ctx.fillRect(0, 0, w, h);

      // Outer tier
      ctx.fillStyle = pal.standOuter;
      ctx.fillRect(4, 4, w - 8, h - 8);

      // Mid tier
      ctx.fillStyle = pal.standMid;
      ctx.fillRect(14, 13, w - 28, h - 26);

      // Inner tier
      ctx.fillStyle = pal.standInner;
      ctx.fillRect(24, 22, w - 48, h - 44);

      // Subtle architectural seat-row lines along top & bottom stands
      ctx.strokeStyle = pal.seatRow;
      ctx.lineWidth = 1;
      for (var r = 8; r < padY - 12; r += 5) {
        ctx.beginPath();
        ctx.moveTo(padX - 10, r);
        ctx.lineTo(w - padX + 10, r);
        ctx.moveTo(padX - 10, h - r);
        ctx.lineTo(w - padX + 10, h - r);
        ctx.stroke();
      }
      // Side stand seat rows
      for (var sr = 8; sr < padX - 16; sr += 6) {
        ctx.beginPath();
        ctx.moveTo(sr, padY - 6);
        ctx.lineTo(sr, h - padY + 6);
        ctx.moveTo(w - sr, padY - 6);
        ctx.lineTo(w - sr, h - padY + 6);
        ctx.stroke();
      }

      // Perimeter apron around turf
      ctx.fillStyle = pal.apron;
      ctx.fillRect(padX - 14, padY - 11, pw + 28, ph + 22);
      ctx.strokeStyle = pal.dugoutBorder;
      ctx.lineWidth = 1;
      ctx.strokeRect(padX - 14, padY - 11, pw + 28, ph + 22);

      // Technical Area Dugouts along bottom touchline
      var dugW = clamp(pw * 0.11, 54, 86);
      var dugH = 10;
      var dugY = padY + ph + 4;
      var homeDugX = padX + pw * 0.5 - dugW - 22;
      var awayDugX = padX + pw * 0.5 + 22;

      // Home dugout
      ctx.fillStyle = pal.dugoutBg;
      ctx.fillRect(homeDugX, dugY, dugW, dugH);
      ctx.strokeStyle = homeAccent;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(homeDugX, dugY, dugW, dugH);

      // Away dugout
      ctx.fillStyle = pal.dugoutBg;
      ctx.fillRect(awayDugX, dugY, dugW, dugH);
      ctx.strokeStyle = awayAccent;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(awayDugX, dugY, dugW, dugH);
    } else {
      ctx.fillStyle = pal.pitchBg;
      ctx.fillRect(0, 0, w, h);
    }

    // 2. Mowed Turf Stripes
    var stripes = 10;
    var stripeW = pw / stripes;
    for (var s = 0; s < stripes; s++) {
      ctx.fillStyle = s % 2 === 0 ? pal.stripeA : pal.stripeB;
      ctx.fillRect(padX + s * stripeW, padY, stripeW + 0.5, ph);
    }

    // 2B. Ultra-low-opacity (3%-4%) procedural turf wear near penalty spots, goalmouths & center circle
    if (includeStadium) {
      var wearSpots = [
        [padX + pw * 0.50, padY + ph * 0.50, ph * 0.08],
        [padX + pw * 0.11, padY + ph * 0.50, ph * 0.05],
        [padX + pw * 0.89, padY + ph * 0.50, ph * 0.05],
        [padX + pw * 0.025, padY + ph * 0.50, ph * 0.07],
        [padX + pw * 0.975, padY + ph * 0.50, ph * 0.07]
      ];
      wearSpots.forEach(function (ws) {
        var wg = ctx.createRadialGradient(ws[0], ws[1], 1, ws[0], ws[1], ws[2]);
        wg.addColorStop(0, pal.dark ? 'rgba(182, 166, 134, 0.042)' : 'rgba(116, 102, 74, 0.045)');
        wg.addColorStop(1, 'rgba(182, 166, 134, 0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(ws[0], ws[1], ws[2], 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 3. Crisp Chalk Pitch Markings
    ctx.strokeStyle = pal.chalk;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(padX, padY, pw, ph);

    ctx.beginPath();
    ctx.moveTo(padX + pw / 2, padY);
    ctx.lineTo(padX + pw / 2, padY + ph);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(padX + pw / 2, padY + ph / 2, ph * 0.145, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = pal.chalkDot;
    ctx.beginPath();
    ctx.arc(padX + pw / 2, padY + ph / 2, 2.5, 0, Math.PI * 2);
    ctx.fill();

    var boxW = pw * 0.155, boxH = ph * 0.54;
    var sixW = pw * 0.055, sixH = ph * 0.25;
    var goalW = includeStadium ? 15 : 8;
    var goalH = ph * 0.145;

    ctx.strokeRect(padX, padY + (ph - boxH) / 2, boxW, boxH);
    ctx.strokeRect(padX, padY + (ph - sixH) / 2, sixW, sixH);
    ctx.strokeRect(padX + pw - boxW, padY + (ph - boxH) / 2, boxW, boxH);
    ctx.strokeRect(padX + pw - sixW, padY + (ph - sixH) / 2, sixW, sixH);

    // Penalty arcs & corner arcs
    ctx.beginPath();
    ctx.arc(padX + pw * 0.11, padY + ph / 2, ph * 0.115, -0.68, 0.68);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(padX + pw * 0.89, padY + ph / 2, ph * 0.115, Math.PI - 0.68, Math.PI + 0.68);
    ctx.stroke();

    var cr = 8;
    ctx.beginPath(); ctx.arc(padX, padY, cr, 0, Math.PI * 0.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(padX + pw, padY, cr, Math.PI * 0.5, Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(padX, padY + ph, cr, -Math.PI * 0.5, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(padX + pw, padY + ph, cr, Math.PI, Math.PI * 1.5); ctx.stroke();

    // 4. 3D-Style Goal Frames with Cross-Hatched Nets
    drawGoal3D(ctx, padX, padY + (ph - goalH) / 2, goalW, goalH, 'left', pal);
    drawGoal3D(ctx, padX + pw, padY + (ph - goalH) / 2, goalW, goalH, 'right', pal);

    // 4B. Subtle Corner Flags (gently swaying in Breezy weather)
    if (includeStadium) {
      var isBreezy = weatherId === 'breezy';
      var t = timeSec || 0;
      var flags = [
        [padX, padY, 1],
        [padX + pw, padY, -1],
        [padX, padY + ph, 1],
        [padX + pw, padY + ph, -1]
      ];
      flags.forEach(function (fl, fi) {
        var sway = Math.sin(t * (isBreezy ? 5.2 : 1.4) + fi * 1.1) * (isBreezy ? 3.4 : 0.9);
        ctx.save();
        ctx.strokeStyle = pal.goalPost;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(fl[0], fl[1]);
        ctx.lineTo(fl[0], fl[1] - 9);
        ctx.stroke();

        ctx.fillStyle = fi % 2 === 0 ? homeAccent : awayAccent;
        ctx.beginPath();
        ctx.moveTo(fl[0], fl[1] - 9);
        ctx.lineTo(fl[0] + fl[2] * 7 + sway * 0.5, fl[1] - 6.5 + sway * 0.4);
        ctx.lineTo(fl[0], fl[1] - 4.2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });
    }

    // 5. Corner Floodlight Pylons & Warm Low-Opacity Light Cones
    if (includeStadium) {
      var lights = [
        [10, 10, padX + pw * 0.28, padY + ph * 0.34],
        [w - 10, 10, padX + pw * 0.72, padY + ph * 0.34],
        [10, h - 10, padX + pw * 0.28, padY + ph * 0.66],
        [w - 10, h - 10, padX + pw * 0.72, padY + ph * 0.66]
      ];
      lights.forEach(function (lt) {
        if (pal.dark) {
          var cone = ctx.createRadialGradient(lt[0], lt[1], 4, lt[2], lt[3], Math.max(w, h) * 0.42);
          cone.addColorStop(0, 'rgba(244, 236, 214, 0.11)');
          cone.addColorStop(0.55, 'rgba(244, 236, 214, 0.035)');
          cone.addColorStop(1, 'rgba(244, 236, 214, 0)');
          ctx.fillStyle = cone;
          ctx.fillRect(0, 0, w, h);
        }
        // Floodlight housing
        ctx.fillStyle = pal.dark ? '#23302b' : '#68787c';
        ctx.beginPath(); ctx.arc(lt[0], lt[1], 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pal.dark ? '#f4ecd6' : '#faf7f1';
        ctx.beginPath(); ctx.arc(lt[0], lt[1], 2.5, 0, Math.PI * 2); ctx.fill();
      });
    }

    // Subtle pitch edge vignette in Twilight Dark Mode
    if (pal.dark) {
      var vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.34, w / 2, h / 2, Math.max(w, h) * 0.70);
      vig.addColorStop(0, 'rgba(5, 9, 7, 0)');
      vig.addColorStop(1, 'rgba(5, 9, 7, 0.44)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    return { pw: pw, ph: ph, pal: pal };
  }

  /* ------------------------------------------------------------------------
     STYLIZED TOP-DOWN PLAYER SILHOUETTE WITH 6 DISTINCT 2D KIT PATTERNS
     ------------------------------------------------------------------------ */
  function paintKitPattern(ctx, sw, sh, kit) {
    var pri = kit.primary;
    var sec = kit.secondary;
    var pat = kit.pattern || 'solid';

    ctx.fillStyle = pri;
    ctx.fillRect(-sw, -sh, sw * 2, sh * 2);

    ctx.fillStyle = sec;
    if (pat === 'vertical-stripes') {
      // Three crisp stripes running across shoulders/torso
      ctx.fillRect(-sw, -sh * 0.85, sw * 2, sh * 0.34);
      ctx.fillRect(-sw, -sh * 0.17, sw * 2, sh * 0.34);
      ctx.fillRect(-sw, sh * 0.51, sw * 2, sh * 0.34);
    } else if (pat === 'diagonal-sash') {
      ctx.save();
      ctx.rotate(-0.55);
      ctx.fillRect(-sw * 1.4, -sh * 0.24, sw * 2.8, sh * 0.48);
      ctx.restore();
    } else if (pat === 'center-hoop') {
      ctx.fillRect(-sw * 0.36, -sh, sw * 0.72, sh * 2);
    } else if (pat === 'halves') {
      ctx.fillRect(-sw, 0, sw * 2, sh);
    } else if (pat === 'shoulder-yoke') {
      ctx.fillRect(-sw, -sh, sw * 0.72, sh * 2);
    }
  }

  function drawStylizedPlayer(ctx, pos, n, nodeRadius, ringRadius, isHovered, pal, matchKits) {
    var fit = clamp(n.player.fitness, 0, 100);
    var isGk = n.player.pos === 'GK' || n.player.slotIndex === 0;
    var kit;
    if (matchKits) {
      kit = isGk
        ? (n.side === 'home' ? matchKits.homeGk : matchKits.awayGk)
        : (n.side === 'home' ? matchKits.home : matchKits.away);
    } else {
      kit = {
        primary: n.side === 'home' ? pal.homeToken : pal.awayToken,
        secondary: n.side === 'home' ? pal.homeTrim : pal.awayTrim,
        pattern: 'shoulder-yoke'
      };
    }

    var sway = Math.sin(n.stridePhase || 0) * clamp((n.moveSpeed || 0) * 1.1, 0, 0.14);
    var facing = (n.angle || 0) + sway;

    // 1. Soft ground shadow
    ctx.beginPath();
    ctx.ellipse(pos.x + 1.5, pos.y + 3.2, nodeRadius * 0.95, nodeRadius * 0.72, 0, 0, Math.PI * 2);
    ctx.fillStyle = pal.dark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(34, 46, 38, 0.24)';
    ctx.fill();

    // 2. Outer radial fitness ring
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, ringRadius, 0, Math.PI * 2);
    ctx.strokeStyle = pal.dark ? 'rgba(216, 226, 220, 0.13)' : 'rgba(246, 242, 234, 0.24)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    var ringColor = fit < 55 || n.player.injured ? '#d96b6b' : fit < 65 ? '#d9a75a' : '#6bbf8a';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, ringRadius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (fit / 100));
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = isHovered ? 3.0 : 2.3;
    ctx.lineCap = 'round';
    ctx.stroke();

    // 3. Crisp Broadcast-Style Circular Jersey Token + Directional Facing Pointer
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(facing);

    var chevX = nodeRadius + 1.5;
    ctx.beginPath();
    ctx.moveTo(chevX + 3.2, 0);
    ctx.lineTo(chevX - 1.0, -2.8);
    ctx.lineTo(chevX - 1.0, 2.8);
    ctx.closePath();
    ctx.fillStyle = isHovered ? '#FFFFFF' : 'rgba(255, 255, 255, 0.78)';
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, nodeRadius, 0, Math.PI * 2);
    ctx.clip();
    paintKitPattern(ctx, nodeRadius, nodeRadius, kit);
    // Subtle top specular highlight for 3D broadcast token feel
    var gloss = ctx.createRadialGradient(-nodeRadius * 0.3, -nodeRadius * 0.3, 1, 0, 0, nodeRadius * 1.1);
    gloss.addColorStop(0, 'rgba(255, 255, 255, 0.32)');
    gloss.addColorStop(0.6, 'rgba(255, 255, 255, 0)');
    gloss.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
    ctx.fillStyle = gloss;
    ctx.fillRect(-nodeRadius, -nodeRadius, nodeRadius * 2, nodeRadius * 2);
    ctx.restore();

    ctx.strokeStyle = isHovered ? '#FDE68A' : pal.tokenBorder;
    ctx.lineWidth = isHovered ? 2.0 : 1.35;
    ctx.beginPath();
    ctx.arc(0, 0, nodeRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 4. Crisp high-contrast upright jersey number (scales with token size)
    var ink = M.getContrastText(kit.primary);
    var fontSize = clamp(nodeRadius * 0.86, 7.5, 10.5).toFixed(1);
    ctx.fillStyle = ink;
    ctx.font = '700 ' + fontSize + 'px "Inter", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = ink === '#0F1412' ? 'rgba(255, 255, 255, 0.78)' : 'rgba(11, 16, 38, 0.78)';
    ctx.strokeText(String(n.player.number), pos.x, pos.y + 0.5);
    ctx.fillText(String(n.player.number), pos.x, pos.y + 0.5);

    if (n.player.injured) {
      ctx.fillStyle = '#e27b68';
      ctx.beginPath();
      ctx.arc(pos.x + nodeRadius * 0.85, pos.y - nodeRadius * 0.85, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Mini top-down kit preview for Club Identity Customizer modal
  M.drawKitPreview = function (canvas, kit) {
    if (!canvas || !kit) return;
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 88, h = 88;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.save();
    ctx.scale(dpr, dpr);
    var pal = getCanvasPalette();
    ctx.fillStyle = pal.pitchBg;
    ctx.fillRect(0, 0, w, h);
    var dummyNode = {
      side: 'home', angle: -Math.PI / 2, stridePhase: 0, moveSpeed: 0,
      player: { number: 10, pos: 'MID', slotIndex: 5, fitness: 96, injured: false }
    };
    drawStylizedPlayer(ctx, { x: w / 2, y: h / 2 + 2 }, dummyNode, 21, 27, false, pal, { home: kit, away: kit, homeGk: kit, awayGk: kit });
    ctx.restore();
  };

  PitchRenderer.prototype._draw = function (timeSec) {
    var canvas = this.canvas;
    var ctx = this.ctx;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(300, Math.round(rect.width));
    var h = Math.max(200, Math.round(rect.height));

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    var padX = Math.round(clamp(w * 0.042, 16, 40));
    var padY = Math.round(clamp(h * 0.052, 14, 34));
    var wIdNow = (this.engine && this.engine.weather) ? this.engine.weather.id : 'clear';
    var dims = drawStadiumAndPitch(ctx, w, h, padX, padY, true, this.matchKits, timeSec, wIdNow);
    var pw = dims.pw, ph = dims.ph, pal = dims.pal;

    if (this.engine && this.engine.weather && this.engine.weather.id === 'heavy-turf') {
      ctx.fillStyle = pal.dark ? 'rgba(10, 18, 14, 0.16)' : 'rgba(46, 62, 50, 0.10)';
      ctx.fillRect(padX, padY, pw, ph);
    }

    ctx.save();
    ctx.strokeStyle = pal.zoneDash;
    ctx.setLineDash([4, 6]);
    for (var z = 1; z < 5; z++) {
      var zx = padX + (pw / 5) * z;
      ctx.beginPath(); ctx.moveTo(zx, padY); ctx.lineTo(zx, padY + ph); ctx.stroke();
    }
    ctx.restore();

    function toPx(nx, ny) { return { x: padX + nx * pw, y: padY + ny * ph }; }

    // Phase 12B: Toggleable low-opacity 2D Tactical Overlays (beneath player silhouettes)
    if (this.engine && (this.overlays.lines || this.overlays.traps || this.overlays.runs)) {
      this._drawTacticalOverlays(ctx, padX, padY, pw, ph, pal, timeSec);
    }

    // Dotted dribble carry paths (clearly distinguish ball carries from passes)
    this.carryTrails.forEach(function (tr) {
      var p1 = toPx(tr.x1, tr.y1);
      var p2 = toPx(tr.x2, tr.y2);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = tr.team === 'home'
        ? 'rgba(166, 205, 178, ' + (tr.alpha * 0.72).toFixed(2) + ')'
        : 'rgba(212, 132, 106, ' + (tr.alpha * 0.72).toFixed(2) + ')';
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    });

    // Fading passing lines
    this.passLines.forEach(function (line) {
      var p1 = toPx(line.x1, line.y1);
      var p2 = toPx(line.x2, line.y2);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.quadraticCurveTo((p1.x + p2.x) / 2, (p1.y + p2.y) / 2 - 12, p2.x, p2.y);
      ctx.strokeStyle = (line.type === 'goal' || line.type === 'shot' || line.type === 'save')
        ? 'rgba(242, 239, 233, ' + (line.alpha * 0.85).toFixed(2) + ')'
        : line.team === 'home'
        ? 'rgba(' + pal.passHome + ', ' + (line.alpha * 0.56).toFixed(2) + ')'
        : 'rgba(' + pal.passAway + ', ' + (line.alpha * 0.54).toFixed(2) + ')';
      ctx.lineWidth = (line.type === 'goal' || line.type === 'shot' || line.type === 'save') ? 2.2 : 1.6;
      ctx.stroke();
      ctx.restore();
    });

    // Soft expanding ripples (passes, tackles, saves, goal celebration)
    this.ripples.forEach(function (rp) {
      var pos = toPx(rp.x, rp.y);
      ctx.save();
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = rp.color;
      ctx.globalAlpha = Math.max(0, rp.alpha);
      ctx.lineWidth = rp.width || 1.8;
      ctx.stroke();
      ctx.restore();
    });

    // Proportional broadcast player tokens (never overcrowded on mobile or desktop!)
    var nodeRadius = clamp(Math.min(pw, ph) * 0.032, 7.6, 12.8);
    var ringRadius = nodeRadius + clamp(nodeRadius * 0.30, 2.4, 3.8);
    var self = this;

    Object.keys(this.nodes).forEach(function (id) {
      var n = self.nodes[id];
      var pos = toPx(n.x, n.y);
      var isCarrier = self.engine && self.engine.ballCarrierId === id;
      if ((self.activeCarry && self.activeCarry.id === id) || isCarrier) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, ringRadius + 4.5, 0, Math.PI * 2);
        ctx.strokeStyle = isCarrier ? 'rgba(253, 224, 71, 0.72)' : 'rgba(242, 239, 233, 0.42)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.restore();
      }
      drawStylizedPlayer(ctx, pos, n, nodeRadius, ringRadius, self.hoveredId === id, pal, self.matchKits);

      // Clean broadcast surname pill beneath active ball carrier
      if (isCarrier && pw >= 320) {
        var lastNm = (n.player.name || '').split(' ').slice(-1)[0];
        ctx.save();
        ctx.font = '600 9px "Inter", sans-serif';
        var tw = ctx.measureText(lastNm).width + 10;
        var ly = pos.y + ringRadius + 8;
        ctx.fillStyle = 'rgba(11, 15, 38, 0.84)';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(pos.x - tw / 2, ly - 6, tw, 12, 4) : ctx.rect(pos.x - tw / 2, ly - 6, tw, 12);
        ctx.fill();
        ctx.fillStyle = '#FDE68A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lastNm, pos.x, ly);
        ctx.restore();
      }
    });

    // Warm cream ball with soft-glow motion trail
    if (this.ball.trail && this.ball.trail.length > 1) {
      this.ball.trail.forEach(function (pt, idx) {
        var tp = toPx(pt.x, pt.y);
        var frac = (idx + 1) / self.ball.trail.length;
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, 1.8 + frac * 3.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(242, 239, 233, ' + (pt.alpha * frac * 0.28).toFixed(3) + ')';
        ctx.fill();
      });
    }

    var bPos = toPx(this.ball.x, this.ball.y);
    var ballZ = this.ball.z || 0; // 0..0.65 normalized loft height
    var liftPx = ballZ * 26;      // Parabolic vertical separation from ground shadow
    var ballRadius = 5.0 * (1 + ballZ * 0.42); // Scales up to +25%+ at apex

    // Ground shadow stays on turf at (bPos.x, bPos.y) and softens as ball rises
    ctx.beginPath();
    ctx.ellipse(bPos.x + 1.5, bPos.y + 2.2, 5.0 * (1 - ballZ * 0.25), 3.6 * (1 - ballZ * 0.25), 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, ' + clamp(0.34 - ballZ * 0.22, 0.10, 0.34).toFixed(2) + ')';
    ctx.fill();

    // Elevated ball sprite & soft glow halo
    var drawBy = bPos.y - liftPx;
    var halo = ctx.createRadialGradient(bPos.x, drawBy, 2, bPos.x, drawBy, 14 + ballZ * 6);
    halo.addColorStop(0, 'rgba(242, 239, 233, 0.34)');
    halo.addColorStop(1, 'rgba(242, 239, 233, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(bPos.x, drawBy, 14 + ballZ * 6, 0, Math.PI * 2); ctx.fill();

    ctx.beginPath(); ctx.arc(bPos.x, drawBy, ballRadius, 0, Math.PI * 2); ctx.fillStyle = pal.ballFill; ctx.fill();
    ctx.strokeStyle = pal.ballStroke; ctx.lineWidth = 1.1; ctx.stroke();

    // Gentle floating light motes near floodlight beams (Dark Mode atmosphere)
    if (pal.dark && this.motes.length) {
      var tSec = timeSec || 0;
      ctx.save();
      this.motes.forEach(function (m) {
        var mx = (m.baseX + Math.sin(tSec * m.speed + m.phase) * 0.015) * w;
        var my = (m.baseY + Math.cos(tSec * m.speed * 0.8 + m.phase) * 0.015) * h;
        var alpha = 0.08 + 0.14 * (0.5 + 0.5 * Math.sin(tSec * 1.4 + m.phase));
        ctx.fillStyle = 'rgba(244, 236, 214, ' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // Subtle weather particles
    if (this.particles.length && this.engine && this.engine.weather) {
      var wId = this.engine.weather.id;
      ctx.save();
      if (wId === 'light-rain') {
        ctx.strokeStyle = 'rgba(244, 241, 234, 0.20)';
        ctx.lineWidth = 1.05;
        this.particles.forEach(function (pt) {
          var px = pt.x * w, py = pt.y * h;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + pt.len * w * 0.45, py + pt.len * h * 1.1); ctx.stroke();
        });
      } else if (wId === 'breezy') {
        ctx.strokeStyle = 'rgba(246, 242, 234, 0.16)';
        ctx.lineWidth = 1.15;
        this.particles.forEach(function (pt) {
          var px = pt.x * w, py = pt.y * h;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + pt.len * w * 0.5, py - 4, px + pt.len * w, py); ctx.stroke();
        });
      } else if (wId === 'heavy-turf') {
        ctx.fillStyle = 'rgba(224, 236, 224, 0.15)';
        this.particles.forEach(function (pt) {
          ctx.beginPath(); ctx.arc(pt.x * w, pt.y * h, 1.7, 0, Math.PI * 2); ctx.fill();
        });
      }
      ctx.restore();
    }

    ctx.restore();
  };

  PitchRenderer.prototype._bindHover = function () {
    var self = this;
    this.canvas.addEventListener('mousemove', function (e) {
      if (!self.engine) return;
      var rect = self.canvas.getBoundingClientRect();
      var w = rect.width, h = rect.height;
      var mx = e.clientX - rect.left, my = e.clientY - rect.top;
      var padX = Math.round(clamp(w * 0.055, 34, 48));
      var padY = Math.round(clamp(h * 0.075, 28, 42));
      var pw = w - padX * 2, ph = h - padY * 2;
      var found = null, bestDist = 22;
      Object.keys(self.nodes).forEach(function (id) {
        var n = self.nodes[id];
        var px = padX + n.x * pw, py = padY + n.y * ph;
        var d = Math.hypot(mx - px, my - py);
        if (d < bestDist) { bestDist = d; found = { id: id, node: n, px: px, py: py }; }
      });
      if (found) {
        self.hoveredId = found.id;
        var p = found.node.player;
        var slot = self.engine.getSlotForPlayer(p, found.node.side);
        var posFit = self.engine.getPlayerFit(p, found.node.side);
        var tRole = self.engine.getTacticalRole(p, found.node.side);
        var traitText = (p.traits && p.traits.length)
          ? '<br/>Traits: ' + p.traits.map(function (t) { return M.TRAITS[t] ? M.TRAITS[t].short : t; }).join(', ') : '';
        self.tooltipEl.hidden = false;
        self.tooltipEl.style.left = found.px + 'px';
        self.tooltipEl.style.top = found.py + 'px';
        self.tooltipEl.innerHTML =
          '<strong>' + p.name + '</strong> · ' + slot.label + ' (' + tRole.name + ' · ' + posFit.pct + '% fit)<br/>' +
          'Fitness: ' + Math.round(p.fitness) + '% · CMP ' + p.composure +
          (p.injured ? ' · <span style="color:#f4a89a">Injured</span>' : '') + traitText;
      } else {
        self.hoveredId = null;
        self.tooltipEl.hidden = true;
      }
    });
    this.canvas.addEventListener('mouseleave', function () {
      self.hoveredId = null;
      self.tooltipEl.hidden = true;
    });
  };

  function hexToRgba(hex, alpha) {
    var h = (hex || '#6BA3BE').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16) || 107;
    var g = parseInt(h.slice(2, 4), 16) || 163;
    var b = parseInt(h.slice(4, 6), 16) || 190;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha.toFixed(2) + ')';
  }

  function convexHull(pts) {
    if (pts.length <= 3) return pts.slice();
    var p = pts.slice().sort(function (a, b) { return a.x === b.x ? a.y - b.y : a.x - b.x; });
    function cross(o, a, b) { return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); }
    var lower = [];
    for (var i = 0; i < p.length; i++) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p[i]) <= 0) lower.pop();
      lower.push(p[i]);
    }
    var upper = [];
    for (var j = p.length - 1; j >= 0; j--) {
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p[j]) <= 0) upper.pop();
      upper.push(p[j]);
    }
    upper.pop();
    lower.pop();
    return lower.concat(upper);
  }

  function drawArrowHead(ctx, x, y, angle, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size, -size * 0.55);
    ctx.lineTo(-size, size * 0.55);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  // Phase 12B: Minimalist Twilight Tactical Overlays (opacity 0.18 - 0.32 beneath player silhouettes)
  PitchRenderer.prototype._drawTacticalOverlays = function (ctx, padX, padY, pw, ph, pal, timeSec) {
    var eng = this.engine;
    if (!eng) return;
    var self = this;
    function toPx(nx, ny) { return { x: padX + nx * pw, y: padY + ny * ph }; }

    var homeCol = (this.matchKits && this.matchKits.home) ? this.matchKits.home.primary : pal.homeToken;
    var awayCol = (this.matchKits && this.matchKits.away) ? this.matchKits.away.primary : pal.awayToken;
    var attSide = eng.possession || 'home';
    var defSide = attSide === 'home' ? 'away' : 'home';
    var defCol = defSide === 'home' ? homeCol : awayCol;
    var attCol = attSide === 'home' ? homeCol : awayCol;

    var allNodes = Object.keys(this.nodes).map(function (id) { return self.nodes[id]; });
    var defNodes = allNodes.filter(function (n) { return n.side === defSide; });
    var attNodes = allNodes.filter(function (n) { return n.side === attSide; });
    var carrierNode = this.nodes[eng.ballCarrierId] || null;

    // 1. ENGAGEMENT LINE & DEFENSIVE BLOCK COMPACTNESS POLYGON (MATH_MODEL.md Sec 7.2 & 8.3)
    if (this.overlays.lines) {
      var hTac = eng.getTeamTactics('home');
      var aTac = eng.getTeamTactics('away');
      var hLine = clamp((hTac.defensiveLine || 52) / 100, 0.2, 1.0);
      var aLine = clamp((aTac.defensiveLine || 52) / 100, 0.2, 1.0);
      var xEngHome = padX + pw * (0.22 + 0.58 * hLine);
      var xEngAway = padX + pw * (1 - (0.22 + 0.58 * aLine));

      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = hexToRgba(homeCol, 0.30);
      ctx.beginPath(); ctx.moveTo(xEngHome, padY + 4); ctx.lineTo(xEngHome, padY + ph - 4); ctx.stroke();
      ctx.strokeStyle = hexToRgba(awayCol, 0.30);
      ctx.beginPath(); ctx.moveTo(xEngAway, padY + 4); ctx.lineTo(xEngAway, padY + ph - 4); ctx.stroke();

      ctx.setLineDash([]);
      ctx.font = '600 8.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = hexToRgba(homeCol, 0.42);
      ctx.fillText('ENGAGE', xEngHome, padY + 12);
      ctx.fillStyle = hexToRgba(awayCol, 0.42);
      ctx.fillText('ENGAGE', xEngAway, padY + ph - 6);

      var blockPts = defNodes
        .filter(function (n) {
          var slot = eng.getSlotForPlayer(n.player, defSide);
          return slot && (slot.role === 'DEF' || slot.role === 'MID');
        })
        .map(function (n) { return toPx(n.x, n.y); });

      if (blockPts.length >= 3) {
        var hull = convexHull(blockPts);
        ctx.beginPath();
        hull.forEach(function (pt, idx) {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.closePath();
        ctx.fillStyle = hexToRgba(defCol, 0.18);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(defCol, 0.30);
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. PRESSING TRAP ZONES & CLOSING VECTORS (MATH_MODEL.md Sec 8.3)
    if (this.overlays.traps) {
      var dTac = eng.getTeamTactics(defSide);
      var dRat = eng.getTeamRatings ? eng.getTeamRatings(defSide) : { discipline: 76 };
      var avgFit = defNodes.length
        ? defNodes.reduce(function (s, n) { return s + (n.player.fitness || 80); }, 0) / defNodes.length
        : 80;
      var P = clamp((dTac.pressing || 55) / 100, 0.2, 1.0);
      var iTrap = P * (0.75 + 0.25 * ((dRat.discipline || 76) / 100)) * (0.55 + 0.45 * (avgFit / 100));
      var pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.2);

      ctx.save();
      var bx = this.ball.x, by = this.ball.y;
      var flankY = by < 0.5 ? 0.14 : 0.86;
      var trapZones = [
        { x: clamp(bx, 0.24, 0.76), y: flankY, r: 28 + pulse * 8, active: iTrap > 0.45 || (defSide === 'home' && eng.strategy && eng.strategy.pressingTrigger === 'wide-trap') },
        { x: defSide === 'home' ? 0.38 : 0.62, y: 0.50, r: 24 + pulse * 6, active: iTrap > 0.60 }
      ];
      trapZones.forEach(function (tz) {
        if (!tz.active) return;
        var c = toPx(tz.x, tz.y);
        ctx.beginPath();
        ctx.arc(c.x, c.y, tz.r, 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(defCol, 0.14 + pulse * 0.06);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(defCol, 0.24 + pulse * 0.08);
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      if (carrierNode) {
        var cp = toPx(carrierNode.x, carrierNode.y);
        var closers = defNodes
          .filter(function (n) {
            var sl = eng.getSlotForPlayer(n.player, defSide);
            return sl && sl.role !== 'GK';
          })
          .map(function (n) {
            return { n: n, d: Math.hypot(n.x - carrierNode.x, n.y - carrierNode.y) };
          })
          .sort(function (a, b) { return a.d - b.d; })
          .slice(0, iTrap > 0.65 ? 3 : 2);

        closers.forEach(function (item) {
          var dp = toPx(item.n.x, item.n.y);
          var ang = Math.atan2(cp.y - dp.y, cp.x - dp.x);
          var ex = cp.x - Math.cos(ang) * 18;
          var ey = cp.y - Math.sin(ang) * 18;
          ctx.beginPath();
          ctx.setLineDash([3, 4]);
          ctx.moveTo(dp.x, dp.y);
          ctx.lineTo(ex, ey);
          ctx.strokeStyle = hexToRgba(defCol, 0.30);
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.setLineDash([]);
          drawArrowHead(ctx, ex, ey, ang, 6, hexToRgba(defCol, 0.32));
        });
      }
      ctx.restore();
    }

    // 3. OFF-THE-BALL RUNS & TOP-2 PASSING LANES (MATH_MODEL.md Sec 7.1)
    if (this.overlays.runs) {
      ctx.save();
      attNodes.forEach(function (n) {
        if (carrierNode && n.player.id === carrierNode.player.id) return;
        var sl = eng.getSlotForPlayer(n.player, attSide);
        if (!sl || sl.role === 'GK') return;
        var dx = n.tx - n.x, dy = n.ty - n.y;
        var dist = Math.hypot(dx, dy);
        var endX = n.tx, endY = n.ty;
        if (dist < 0.032 && (sl.role === 'FWD' || (sl.role === 'DEF' && (sl.y < 0.28 || sl.y > 0.72)))) {
          var dir = attSide === 'home' ? 1 : -1;
          endX = clamp(n.x + dir * 0.085, 0.08, 0.92);
          endY = clamp(n.y + (sl.role === 'FWD' ? (0.5 - n.y) * 0.18 : 0), 0.10, 0.90);
          dist = Math.hypot(endX - n.x, endY - n.y);
        }
        if (dist < 0.032) return;

        var p1 = toPx(n.x, n.y);
        var p2 = toPx(endX, endY);
        var mx = (p1.x + p2.x) * 0.5;
        var my = (p1.y + p2.y) * 0.5 - (p1.y < padY + ph * 0.5 ? 14 : -14);
        ctx.beginPath();
        ctx.setLineDash([3, 4]);
        ctx.moveTo(p1.x, p1.y);
        ctx.quadraticCurveTo(mx, my, p2.x, p2.y);
        ctx.strokeStyle = hexToRgba(attCol, 0.30);
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.setLineDash([]);
        var headAng = Math.atan2(p2.y - my, p2.x - mx);
        drawArrowHead(ctx, p2.x, p2.y, headAng, 6, hexToRgba(attCol, 0.32));
      });

      if (carrierNode) {
        var cp2 = toPx(carrierNode.x, carrierNode.y);
        var passTargets = attNodes
          .filter(function (n) { return n.player.id !== carrierNode.player.id; })
          .map(function (n) {
            var d = Math.hypot(n.x - carrierNode.x, n.y - carrierNode.y);
            var minDefDist = defNodes.reduce(function (best, dn) {
              return Math.min(best, Math.hypot(dn.x - n.x, dn.y - n.y));
            }, 1);
            var forwardBonus = (attSide === 'home' ? (n.x - carrierNode.x) : (carrierNode.x - n.x)) * 0.6;
            var score = (1 - Math.abs(d - 0.18) * 1.8) + minDefDist * 1.6 + forwardBonus + (n.player.composure || 70) / 220;
            return { n: n, score: score };
          })
          .sort(function (a, b) { return b.score - a.score; })
          .slice(0, 2);

        passTargets.forEach(function (pt) {
          var tp = toPx(pt.n.x, pt.n.y);
          ctx.beginPath();
          ctx.moveTo(cp2.x, cp2.y);
          ctx.lineTo(tp.x, tp.y);
          ctx.strokeStyle = pal.dark ? 'rgba(242, 239, 233, 0.24)' : 'rgba(42, 52, 55, 0.24)';
          ctx.lineWidth = 1.4;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(tp.x, tp.y, 17, 0, Math.PI * 2);
          ctx.strokeStyle = pal.dark ? 'rgba(242, 239, 233, 0.26)' : 'rgba(42, 52, 55, 0.26)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        });
      }
      ctx.restore();
    }
  };

  /* ========================================================================
     2. POST-MATCH 2D PASSING NETWORK & AVERAGE SHAPE CANVAS
     ======================================================================== */
  M.renderPassingNetwork = function (canvas, engine) {
    if (!canvas || !engine || !engine.telemetry) return;
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(360, Math.round(rect.width || 520));
    var h = Math.max(220, Math.round(rect.height || 320));
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    ctx.save();
    ctx.scale(dpr, dpr);

    var padX = 22, padY = 18;
    var dims = drawStadiumAndPitch(ctx, w, h, padX, padY, false);
    var pw = dims.pw, ph = dims.ph, pal = dims.pal;
    function toPx(nx, ny) { return { x: padX + nx * pw, y: padY + ny * ph }; }

    var samples = engine.telemetry.posSamples;
    var avgMap = {};
    Object.keys(samples).forEach(function (id) {
      var s = samples[id];
      if (s.count > 0) {
        avgMap[id] = { x: s.sumX / s.count, y: s.sumY / s.count, name: s.name, number: s.number, touches: engine.telemetry.touches[id] || 1 };
      }
    });

    var pairs = engine.telemetry.passPairs;
    var maxPasses = 1;
    Object.keys(pairs).forEach(function (k) { if (pairs[k] > maxPasses) maxPasses = pairs[k]; });

    Object.keys(pairs).forEach(function (k) {
      var count = pairs[k];
      if (count < 2) return;
      var parts = k.split('|');
      var a = avgMap[parts[0]], b = avgMap[parts[1]];
      if (!a || !b) return;
      var p1 = toPx(a.x, a.y), p2 = toPx(b.x, b.y);
      var ratio = count / maxPasses;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = 'rgba(242, 239, 233, ' + (0.20 + ratio * 0.56).toFixed(2) + ')';
      ctx.lineWidth = 1.2 + ratio * 4.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    });

    var maxTouches = 1;
    Object.keys(avgMap).forEach(function (id) { if (avgMap[id].touches > maxTouches) maxTouches = avgMap[id].touches; });

    Object.keys(avgMap).forEach(function (id) {
      var n = avgMap[id];
      var pos = toPx(n.x, n.y);
      var r = 9 + (n.touches / maxTouches) * 7;
      ctx.beginPath(); ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.fillStyle = pal.homeToken; ctx.fill();
      ctx.strokeStyle = pal.tokenBorder; ctx.lineWidth = 1.6; ctx.stroke();

      ctx.fillStyle = pal.tokenText;
      ctx.font = '700 9.5px "Inter", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(n.number), pos.x, pos.y + 0.5);

      var last = n.name.split(' ').slice(-1)[0];
      ctx.fillStyle = pal.nodeLabel;
      ctx.font = '600 9px "Inter", sans-serif';
      ctx.fillText(last, pos.x, pos.y + r + 8);
    });

    ctx.restore();
  };

  /* ========================================================================
     3. POST-MATCH CUMULATIVE xG STEP-CHART CANVAS
     ======================================================================== */
  M.renderXgStepChart = function (canvas, xgTimeline, oppName) {
    if (!canvas || !xgTimeline || !xgTimeline.length) return;
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(360, Math.round(rect.width || 520));
    var h = Math.max(220, Math.round(rect.height || 320));
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    ctx.save();
    ctx.scale(dpr, dpr);

    var pal = getCanvasPalette();
    ctx.fillStyle = pal.chartBg;
    ctx.fillRect(0, 0, w, h);

    var padL = 42, padR = 18, padT = 26, padB = 32;
    var cw = w - padL - padR, ch = h - padT - padB;

    var maxXg = 1.0;
    xgTimeline.forEach(function (pt) {
      if (pt.homeXg > maxXg) maxXg = pt.homeXg;
      if (pt.awayXg > maxXg) maxXg = pt.awayXg;
    });
    maxXg = Math.ceil(maxXg * 2) / 2 + 0.25;

    function xPx(min) { return padL + (min / 90) * cw; }
    function yPx(val) { return padT + ch - (val / maxXg) * ch; }

    ctx.strokeStyle = pal.chartGrid;
    ctx.lineWidth = 1;
    for (var i = 0; i <= 4; i++) {
      var gv = (maxXg / 4) * i;
      var gy = yPx(gv);
      ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(w - padR, gy); ctx.stroke();
      ctx.fillStyle = pal.chartText;
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(gv.toFixed(1), padL - 6, gy);
    }

    [0, 15, 30, 45, 60, 75, 90].forEach(function (m) {
      ctx.fillStyle = pal.chartText;
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(m + '\'', xPx(m), h - 14);
    });

    function drawStepSeries(key, color, sideTag) {
      ctx.beginPath();
      xgTimeline.forEach(function (pt, idx) {
        var px = xPx(pt.minute), py = yPx(pt[key]);
        if (idx === 0) ctx.moveTo(px, py);
        else { ctx.lineTo(px, yPx(xgTimeline[idx - 1][key])); ctx.lineTo(px, py); }
      });
      ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.stroke();

      xgTimeline.forEach(function (pt) {
        if (pt.goalSide === sideTag) {
          ctx.beginPath(); ctx.arc(xPx(pt.minute), yPx(pt[key]), 4.8, 0, Math.PI * 2);
          ctx.fillStyle = color; ctx.fill();
          ctx.strokeStyle = pal.ballFill; ctx.lineWidth = 1.6; ctx.stroke();
        }
      });
    }

    drawStepSeries('homeXg', pal.homeToken, 'home');
    drawStepSeries('awayXg', pal.awayToken, 'away');

    ctx.fillStyle = pal.homeToken; ctx.fillRect(padL + 6, 8, 10, 4);
    ctx.fillStyle = pal.chartLabel; ctx.font = '600 11px "Inter", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(M.CLUBS[0].name, padL + 20, 11);

    ctx.fillStyle = pal.awayToken; ctx.fillRect(padL + 125, 8, 10, 4);
    ctx.fillStyle = pal.chartLabel;
    ctx.fillText(oppName || 'Opponent', padL + 139, 11);

    ctx.restore();
  };

  /* ========================================================================
     4. MINIMALIST 2D PENALTY SHOOTOUT CANVAS RENDERER
     ======================================================================== */
  function ShootoutRenderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.drawIdle();
  }

  ShootoutRenderer.prototype.drawFrame = function (state) {
    var canvas = this.canvas;
    var ctx = this.ctx;
    var w = 480, h = 230;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.save();
    ctx.scale(dpr, dpr);

    var pal = getCanvasPalette();
    ctx.fillStyle = pal.pitchBg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = pal.chalk;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(50, 42, 380, 165);
    ctx.strokeRect(140, 42, 200, 62);

    // 3D Goal frame & cross-hatched net
    ctx.fillStyle = 'rgba(242, 239, 233, 0.10)';
    ctx.fillRect(150, 14, 180, 28);
    ctx.strokeStyle = pal.goalNet;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (var gx = 160; gx < 330; gx += 10) { ctx.moveTo(gx, 14); ctx.lineTo(gx, 42); }
    for (var gy = 21; gy < 42; gy += 7) { ctx.moveTo(150, gy); ctx.lineTo(330, gy); }
    ctx.stroke();

    ctx.strokeStyle = pal.goalPost;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(150, 14, 180, 28);

    ctx.fillStyle = pal.ballFill;
    ctx.beginPath(); ctx.arc(240, 178, 3, 0, Math.PI * 2); ctx.fill();

    var gkX = state.gkX || 240, gkY = state.gkY || 46;
    ctx.beginPath(); ctx.ellipse(gkX, gkY, 14, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = state.attacker === 'home' ? pal.awayToken : pal.homeToken;
    ctx.fill();
    ctx.strokeStyle = pal.tokenBorder; ctx.lineWidth = 1.5; ctx.stroke();

    var kX = state.kickerX || 240, kY = state.kickerY || 198;
    ctx.beginPath(); ctx.ellipse(kX, kY, 13, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = state.attacker === 'home' ? pal.homeToken : pal.awayToken;
    ctx.fill();
    ctx.strokeStyle = pal.tokenBorder; ctx.lineWidth = 1.5; ctx.stroke();

    var bX = state.ballX || 240, bY = state.ballY || 178;
    ctx.beginPath(); ctx.arc(bX, bY, 6, 0, Math.PI * 2);
    ctx.fillStyle = pal.ballFill; ctx.fill();
    ctx.strokeStyle = pal.ballStroke; ctx.lineWidth = 1.2; ctx.stroke();

    if (state.banner) {
      ctx.fillStyle = 'rgba(15, 20, 18, 0.88)';
      ctx.fillRect(155, 102, 170, 28);
      ctx.fillStyle = '#f2efe9';
      ctx.font = '700 13px "Inter", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(state.banner, 240, 116);
    }
    ctx.restore();
  };

  ShootoutRenderer.prototype.drawIdle = function (attacker) {
    this.drawFrame({ attacker: attacker || 'home', gkX: 240, gkY: 46, kickerX: 240, kickerY: 198, ballX: 240, ballY: 178 });
  };

  ShootoutRenderer.prototype.animateKick = function (opts, onDone) {
    var self = this;
    var zoneX = { left: 172, center: 240, right: 308 };
    var targetX = zoneX[opts.aim] || 240;
    var gkTargetX = zoneX[opts.gkDive] || 240;
    var targetY = opts.scored ? 26 : 54;
    var startTs = performance.now();
    var dur = 620;
    function tick(ts) {
      var t = clamp((ts - startTs) / dur, 0, 1);
      var ease = 1 - Math.pow(1 - t, 3);
      self.drawFrame({
        attacker: opts.attacker,
        gkX: lerp(240, gkTargetX, ease), gkY: 46,
        kickerX: 240, kickerY: lerp(198, 182, Math.min(1, t * 2)),
        ballX: lerp(240, targetX, ease), ballY: lerp(178, targetY, ease),
        banner: t >= 0.92 ? (opts.scored ? 'GOAL!' : 'SAVED!') : null
      });
      if (t < 1) requestAnimationFrame(tick);
      else setTimeout(function () { if (onDone) onDone(); }, 550);
    }
    requestAnimationFrame(tick);
  };

  M.PitchRenderer = PitchRenderer;
  M.ShootoutRenderer = ShootoutRenderer;

  /* ========================================================================
     5. PHASE 6B: 8-AXIS RPG PLAYER ATTRIBUTE RADAR CHART (devicePixelRatio)
     ======================================================================== */
  M.renderPlayerRadar = function (canvas, player) {
    if (!canvas || !player) return;
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 260, h = 230;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.save();
    ctx.scale(dpr, dpr);

    var pal = getCanvasPalette();
    ctx.fillStyle = pal.chartBg;
    ctx.fillRect(0, 0, w, h);

    var cx = w / 2, cy = h / 2 + 2;
    var maxR = 76;
    var drib = player.dribbling || Math.round((player.pace || 65) * 0.45 + (player.passing || 65) * 0.35 + (player.composure || 65) * 0.20);
    var durability = Math.max(15, 100 - (player.injuryProneness || 35));

    var axes = [
      { label: 'PAC', val: player.pace || 60 },
      { label: 'PAS', val: player.passing || 60 },
      { label: 'DRI', val: drib },
      { label: 'DEF', val: player.defending || 60 },
      { label: 'FIN', val: player.finishing || 60 },
      { label: 'STA', val: player.stamina || 60 },
      { label: 'CMP', val: player.composure || 60 },
      { label: 'DUR', val: durability }
    ];
    var N = axes.length;

    // 4 concentric octagonal grid rings
    ctx.strokeStyle = pal.chartGrid;
    ctx.lineWidth = 1;
    for (var ring = 1; ring <= 4; ring++) {
      var rr = (maxR / 4) * ring;
      ctx.beginPath();
      for (var i = 0; i < N; i++) {
        var ang = -Math.PI / 2 + (Math.PI * 2 * i) / N;
        var px = cx + Math.cos(ang) * rr;
        var py = cy + Math.sin(ang) * rr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Spokes & axis labels
    axes.forEach(function (ax, i) {
      var ang = -Math.PI / 2 + (Math.PI * 2 * i) / N;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
      ctx.strokeStyle = pal.chartGrid;
      ctx.stroke();

      var lx = cx + Math.cos(ang) * (maxR + 18);
      var ly = cy + Math.sin(ang) * (maxR + 15);
      ctx.fillStyle = pal.chartText;
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ax.label + ' ' + Math.round(ax.val / 5), lx, ly);
    });

    // Data polygon
    ctx.beginPath();
    axes.forEach(function (ax, i) {
      var ang = -Math.PI / 2 + (Math.PI * 2 * i) / N;
      var frac = clamp(ax.val / 100, 0.1, 1);
      var px = cx + Math.cos(ang) * (maxR * frac);
      var py = cy + Math.sin(ang) * (maxR * frac);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = pal.dark ? 'rgba(107, 163, 190, 0.28)' : 'rgba(60, 89, 102, 0.22)';
    ctx.fill();
    ctx.strokeStyle = pal.homeToken;
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Vertex dots
    axes.forEach(function (ax, i) {
      var ang = -Math.PI / 2 + (Math.PI * 2 * i) / N;
      var frac = clamp(ax.val / 100, 0.1, 1);
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * (maxR * frac), cy + Math.sin(ang) * (maxR * frac), 3.0, 0, Math.PI * 2);
      ctx.fillStyle = pal.ballFill;
      ctx.fill();
    });

    ctx.restore();
  };

  /* ========================================================================
     6. PHASE 8C: SEASON ANALYTICS & PROGRESSION PLOT MAKER CANVAS
     ======================================================================== */
  M.renderAnalyticsChart = function (canvas, cfg) {
    if (!canvas || !cfg) return [];
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(300, Math.round(rect.width || 620));
    var h = Math.max(240, Math.round(rect.height || 300));
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    ctx.save();
    ctx.scale(dpr, dpr);

    var pal = getCanvasPalette();
    ctx.fillStyle = pal.chartBg;
    ctx.fillRect(0, 0, w, h);

    var padL = 48, padR = 22, padT = 30, padB = 36;
    var cw = w - padL - padR, ch = h - padT - padB;
    var series = cfg.series || [];
    var hitPoints = [];

    if (!series.length || !series.some(function (s) { return s.points.length > 0; })) {
      ctx.fillStyle = pal.chartText;
      ctx.font = '500 13px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Play or simulate at least 1 matchday to populate Season Analytics.', w / 2, h / 2);
      ctx.restore();
      return [];
    }

    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    series.forEach(function (s) {
      s.points.forEach(function (pt) {
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.y > maxY) maxY = pt.y;
      });
    });
    if (minX === maxX) { minX -= 1; maxX += 1; }
    if (minY === maxY) { minY -= 1; maxY += 1; }
    var yPad = (maxY - minY) * 0.12;
    minY = Math.max(0, minY - yPad);
    maxY = maxY + yPad;

    function xPx(v) { return padL + ((v - minX) / (maxX - minX)) * cw; }
    function yPx(v) {
      var frac = (v - minY) / (maxY - minY);
      return cfg.invertY ? (padT + frac * ch) : (padT + ch - frac * ch);
    }

    // Gridlines & Y labels
    ctx.strokeStyle = pal.chartGrid;
    ctx.lineWidth = 1;
    for (var i = 0; i <= 4; i++) {
      var yv = minY + ((maxY - minY) / 4) * i;
      var gy = yPx(yv);
      ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(w - padR, gy); ctx.stroke();
      ctx.fillStyle = pal.chartText;
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(Math.abs(yv) >= 10 ? Math.round(yv) : yv.toFixed(1), padL - 6, gy);
    }

    // X labels
    for (var j = 0; j <= 4; j++) {
      var xv = minX + ((maxX - minX) / 4) * j;
      ctx.fillStyle = pal.chartText;
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(Math.abs(xv) >= 10 || Number.isInteger(xv) ? Math.round(xv) : xv.toFixed(1), xPx(xv), h - 18);
    }

    // Axis titles
    ctx.fillStyle = pal.chartText;
    ctx.font = '600 10px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cfg.xLabel || 'X', padL + cw / 2, h - 5);

    var colors = ['#6BA3BE', '#D4846A', '#6DA888', '#D8AC5E', '#B87D8E'];
    series.forEach(function (s, si) {
      var col = s.color || colors[si % colors.length];
      if (cfg.chartType === 'line' && s.points.length > 1) {
        ctx.beginPath();
        s.points.forEach(function (pt, idx) {
          var px = xPx(pt.x), py = yPx(pt.y);
          if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      var placedLabels = [];
      s.points.forEach(function (pt) {
        var px = xPx(pt.x), py = yPx(pt.y);
        ctx.beginPath();
        ctx.arc(px, py, cfg.chartType === 'scatter' ? 5.5 : 4.2, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.strokeStyle = pal.ballFill;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        if (cfg.chartType === 'scatter' && pt.shortLabel) {
          var nearRight = px > w - padR - 74;
          var lx = nearRight ? px - 8 : px + 7;
          var ly = py + 3;
          // Stagger overlapping labels vertically
          for (var tries = 0; tries < 5; tries++) {
            var clash = placedLabels.some(function (pl) {
              return Math.abs(pl.x - lx) < 52 && Math.abs(pl.y - ly) < 11;
            });
            if (!clash) break;
            ly += (tries % 2 === 0 ? -11 : 11) * (Math.floor(tries / 2) + 1);
          }
          ly = clamp(ly, padT + 10, h - padB - 4);
          placedLabels.push({ x: lx, y: ly });
          ctx.fillStyle = pal.chartLabel;
          ctx.font = '600 9.5px "Inter", sans-serif';
          ctx.textAlign = nearRight ? 'right' : 'left';
          ctx.fillText(pt.shortLabel, lx, ly);
        }
        hitPoints.push({ px: px, py: py, label: pt.tooltip || (s.name + ': ' + pt.y) });
      });

      // Legend
      var lx = padL + si * 126;
      if (lx + 100 < w) {
        ctx.fillStyle = col; ctx.fillRect(lx, 10, 10, 4);
        ctx.fillStyle = pal.chartLabel; ctx.font = '600 10.5px "Inter", sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(s.name, lx + 14, 13);
      }
    });

    ctx.restore();
    return hitPoints;
  };

  /* ========================================================================
     7. PHASE 14A & RPG VISUALS: DETAILED 2D TACTICAL RPG HERO PORTRAITS
     ======================================================================== */
  M.getPlayerRarityTier = function (player) {
    var ovr = M.computePlayerOverall ? M.computePlayerOverall(player) : 70;
    if (ovr >= 82) return { id: 'legendary', label: 'LEGENDARY', rimA: '#FFF5C2', rimB: '#F0B429', glow: 'rgba(246, 196, 69, 0.62)', bgA: '#5E3E10', bgB: '#1B1126', accent: '#FFB703' };
    if (ovr >= 78) return { id: 'gold', label: 'EPIC', rimA: '#F5D0FE', rimB: '#A855F7', glow: 'rgba(168, 85, 247, 0.52)', bgA: '#3B1D5E', bgB: '#12182B', accent: '#C084FC' };
    if (ovr >= 73) return { id: 'emerald', label: 'RARE', rimA: '#A7F3D0', rimB: '#10B981', glow: 'rgba(16, 185, 129, 0.48)', bgA: '#0E4B3B', bgB: '#0B1D24', accent: '#34D399' };
    return { id: 'bronze', label: 'COMMON', rimA: '#BAE6FD', rimB: '#38BDF8', glow: 'rgba(56, 189, 248, 0.42)', bgA: '#163A59', bgB: '#0D1726', accent: '#38BDF8' };
  };

  /* ========================================================================
     HIGH-DETAIL PAINTERLY 2D RPG PORTRAIT RENDERER (32 Illustrated Faces)
     Uses 2 local 4x4 painted portrait sprite sheets (./assets/portraits-1.jpg
     & portraits-2.jpg) with instant procedural fallback while loading.
     ======================================================================== */
  var _portraitSheets = [null, null];
  var _portraitLoaded = [false, false];
  var _portraitQueue = [];

  function initPortraitSheets() {
    if (_portraitSheets[0]) return;
    ['./assets/portraits-1.jpg', './assets/portraits-2.jpg'].forEach(function (src, idx) {
      var img = new Image();
      img.onload = function () {
        _portraitLoaded[idx] = true;
        var q = _portraitQueue.slice();
        _portraitQueue.length = 0;
        q.forEach(function (item) {
          if (item && item.canvas && item.player) {
            M.drawPlayerPortrait(item.canvas, item.player, item.clubKit);
          }
        });
      };
      img.src = src;
      _portraitSheets[idx] = img;
    });
  }

  M.drawPlayerPortrait = function (canvas, player, clubKit) {
    if (!canvas || !player) return;
    initPortraitSheets();
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var w = 108, h = 132;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    var pal = getCanvasPalette();
    var tier = M.getPlayerRarityTier(player);
    var ovr = M.computePlayerOverall ? M.computePlayerOverall(player) : 72;

    // Unsigned 32-bit FNV-1a triple hashes for rich deterministic variety
    var str = (player.id || '') + '|' + (player.name || '') + '|' + (player.pos || '');
    var h1 = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h1 ^= str.charCodeAt(i);
      h1 = Math.imul(h1, 16777619);
    }
    h1 = h1 >>> 0;

    var portraitIdx = h1 % 32;
    var sheetIdx = portraitIdx < 16 ? 0 : 1;
    var sheetImg = _portraitSheets[sheetIdx];

    if (sheetImg && _portraitLoaded[sheetIdx] && sheetImg.naturalWidth > 0) {
      var cellIdx = portraitIdx % 16;
      var col = cellIdx % 4;
      var row = Math.floor(cellIdx / 4);
      var cellW = sheetImg.naturalWidth / 4;
      var cellH = sheetImg.naturalHeight / 4;
      // Slight 3% inset crop to eliminate any seam bleed between cells, centered on face
      var insetX = cellW * 0.03;
      var insetY = cellH * 0.02;
      var srcW = cellW - insetX * 2;
      var srcH = cellH - insetY * 2;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(4, 4, w - 8, h - 8, 10) : ctx.rect(4, 4, w - 8, h - 8);
      ctx.clip();

      // Cover-fit the square portrait into the 100x124 card interior (face-centered)
      var innerW = w - 8, innerH = h - 8;
      var drawH = innerH;
      var drawW = drawH * (srcW / srcH);
      var drawX = 4 - (drawW - innerW) / 2;
      var drawY = 4;
      ctx.drawImage(sheetImg, col * cellW + insetX, row * cellH + insetY, srcW, srcH, drawX, drawY, drawW, drawH);

      // Subtle rarity glow rim at top + clean dark gradient at bottom so OVR plaque pops
      var topGlow = ctx.createLinearGradient(0, 4, 0, 34);
      topGlow.addColorStop(0, hexToRgba(tier.accent, 0.24));
      topGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topGlow;
      ctx.fillRect(4, 4, innerW, 30);

      var botFade = ctx.createLinearGradient(0, h - 34, 0, h - 4);
      botFade.addColorStop(0, 'rgba(8, 12, 28, 0)');
      botFade.addColorStop(1, 'rgba(8, 12, 28, 0.82)');
      ctx.fillStyle = botFade;
      ctx.fillRect(4, h - 34, innerW, 30);
      ctx.restore();

      // Ornate Rarity-Tinted Beveled RPG Frame, Flanges, POS, LVL & OVR Plaque
      var rimGradArt = ctx.createLinearGradient(0, 0, w, h);
      rimGradArt.addColorStop(0, tier.rimA);
      rimGradArt.addColorStop(0.45, tier.rimB);
      rimGradArt.addColorStop(0.75, '#99752A');
      rimGradArt.addColorStop(1, tier.rimA);

      ctx.strokeStyle = rimGradArt;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(3, 3, w - 6, h - 6, 10) : ctx.rect(3, 3, w - 6, h - 6);
      ctx.stroke();

      ctx.fillStyle = rimGradArt;
      ctx.beginPath();
      ctx.moveTo(2, 46); ctx.lineTo(7, 51); ctx.lineTo(7, 74); ctx.lineTo(2, 79); ctx.closePath();
      ctx.moveTo(w - 2, 46); ctx.lineTo(w - 7, 51); ctx.lineTo(w - 7, 74); ctx.lineTo(w - 2, 79); ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(12, 16, 36, 0.92)';
      ctx.strokeStyle = tier.rimB;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(7, 7, 30, 17, 7) : ctx.rect(7, 7, 30, 17);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = tier.rimA;
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(player.pos || 'MID', 22, 15.8);

      ctx.fillStyle = 'rgba(12, 16, 36, 0.92)';
      ctx.strokeStyle = tier.rimB;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(w - 33, 7, 26, 17, 7) : ctx.rect(w - 33, 7, 26, 17);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = tier.rimA;
      ctx.fillText('L' + (player.level || 1), w - 20, 15.8);

      ctx.fillStyle = 'rgba(10, 14, 34, 0.95)';
      ctx.strokeStyle = rimGradArt;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 33, h - 22);
      ctx.lineTo(w / 2 + 33, h - 22);
      ctx.lineTo(w / 2 + 38, h - 4);
      ctx.lineTo(w / 2 - 38, h - 4);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = tier.rimA;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText(ovr + ' OVR', w / 2, h - 12.2);

      ctx.restore();
      return;
    } else if (_portraitQueue.length < 180) {
      _portraitQueue.push({ canvas: canvas, player: player, clubKit: clubKit });
    }

    var h2 = Math.imul(h1 ^ 0x9e3779b9, 2246822519) >>> 0;
    var h3 = Math.imul(h2 ^ 0x85ebca6b, 3266489917) >>> 0;

    var skinPalettes = [
      { base: '#F3C7A4', hi: '#FFE5CE', mid: '#DFAA82', shade: '#BA805A', deep: '#8F5838', blush: 'rgba(226, 108, 92, 0.28)', lipA: '#CE7A6B', lipB: '#A35448' },
      { base: '#E6B086', hi: '#FAD0AC', mid: '#CD9368', shade: '#A36A42', deep: '#784626', blush: 'rgba(214, 98, 82, 0.26)', lipA: '#BF6E5E', lipB: '#924A3E' },
      { base: '#D2966B', hi: '#EBB58D', mid: '#B87A50', shade: '#8E5532', deep: '#66381D', blush: 'rgba(196, 88, 72, 0.24)', lipA: '#AA5E50', lipB: '#7E3E34' },
      { base: '#B5784E', hi: '#D0946A', mid: '#985E38', shade: '#724022', deep: '#4E2913', blush: 'rgba(176, 74, 60, 0.22)', lipA: '#904D40', lipB: '#683128' },
      { base: '#8B5434', hi: '#AA6E4B', mid: '#713F23', shade: '#502813', deep: '#35180A', blush: 'rgba(148, 60, 50, 0.20)', lipA: '#703A30', lipB: '#4E241C' },
      { base: '#673C24', hi: '#855338', mid: '#502B17', shade: '#361A0C', deep: '#220E05', blush: 'rgba(122, 46, 40, 0.18)', lipA: '#552A22', lipB: '#3A1B15' }
    ];
    var hairPalettes = [
      { base: '#18181E', mid: '#2B2C36', hi: '#4A4E60', shade: '#0B0B0F' },
      { base: '#322017', mid: '#4A3122', hi: '#6F4D37', shade: '#1B100A' },
      { base: '#583720', mid: '#734A2B', hi: '#9C6C44', shade: '#351F10' },
      { base: '#8A5F2C', mid: '#A8793E', hi: '#D4A862', shade: '#5B3C17' },
      { base: '#4E231A', mid: '#6C3224', hi: '#964C37', shade: '#2E120C' },
      { base: '#2C323B', mid: '#444E5B', hi: '#717E90', shade: '#181C22' }
    ];
    var eyePalettes = [
      { main: '#257A67', inner: '#6BE2C4', ring: '#0E3B31' },
      { main: '#2569A8', inner: '#7CC6FF', ring: '#0F2E4F' },
      { main: '#6E4422', inner: '#C48A47', ring: '#341D0B' },
      { main: '#466B32', inner: '#9FD16B', ring: '#203614' },
      { main: '#44587A', inner: '#98B4E0', ring: '#1D283D' },
      { main: '#8A5624', inner: '#E0A854', ring: '#42260C' }
    ];

    var sp = skinPalettes[h1 % skinPalettes.length];
    var hp = hairPalettes[(h1 >>> 3) % hairPalettes.length];
    var ep = eyePalettes[(h1 >>> 6) % eyePalettes.length];
    var jawShape = (h1 >>> 9) % 5;
    var hairStyle = (h1 >>> 12) % 8;
    var browStyle = (h1 >>> 15) % 5;
    var exprStyle = (h1 >>> 18) % 4; // 0: confident smirk, 1: intense focus, 2: warm smile, 3: stoic determined
    var eyeType = (h2) % 3;
    var noseW = 3.7 + ((h2 >>> 2) % 3) * 0.72;
    var hasFreckles = ((h2 >>> 5) % 5) === 0 && (h1 % skinPalettes.length) <= 2;
    var hasDimple = ((h2 >>> 8) % 3) === 0;
    var hasMole = ((h3 >>> 2) % 5) === 0;
    var hasBrowNotch = ((h3 >>> 5) % 6) === 0;
    var isVeteran = (player.age || 24) >= 27;
    var facialHair = (player.age || 24) >= 23 ? ((h2 >>> 10) % 5) : 0; // 0/4: clean, 1: stubble, 2: goatee, 3: full sculpted beard

    var kitPri = (clubKit && clubKit.primary) || pal.homeToken;
    var kitSec = (clubKit && clubKit.secondary) || pal.homeTrim;

    // 1. Clipped Vibrant Rarity-Tinted RPG Card Interior
    ctx.save();
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(4, 4, w - 8, h - 8, 10) : ctx.rect(4, 4, w - 8, h - 8);
    ctx.clip();

    var bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.40, 6, w * 0.5, h * 0.54, h * 0.80);
    bgGrad.addColorStop(0, tier.bgA);
    bgGrad.addColorStop(0.58, tier.bgB);
    bgGrad.addColorStop(1, '#070A16');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Radiant burst rays + stadium bokeh behind head
    ctx.save();
    ctx.translate(w / 2, 58);
    for (var ray = 0; ray < 14; ray++) {
      ctx.rotate((Math.PI * 2) / 14);
      ctx.fillStyle = hexToRgba(tier.accent, 0.06);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(-6, -78); ctx.lineTo(6, -78); ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    var halo = ctx.createRadialGradient(w / 2, 56, 8, w / 2, 56, 48);
    halo.addColorStop(0, tier.glow);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);

    var cx = w / 2, cy = 62;

    // 2. Sculpted Neck with Sternocleidomastoid Tendon Shading & Tiny Collar Hint
    var neckGrad = ctx.createLinearGradient(cx - 16, cy + 28, cx + 16, cy + 56);
    neckGrad.addColorStop(0, sp.shade);
    neckGrad.addColorStop(0.35, sp.base);
    neckGrad.addColorStop(0.68, sp.mid);
    neckGrad.addColorStop(1, sp.deep);
    ctx.fillStyle = neckGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 14.5, cy + 27);
    ctx.lineTo(cx + 14.5, cy + 27);
    ctx.lineTo(cx + 18, h);
    ctx.lineTo(cx - 18, h);
    ctx.closePath();
    ctx.fill();

    // Neck tendon contours + throat hollow shadow
    ctx.strokeStyle = hexToRgba(sp.shade, 0.65);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy + 33); ctx.quadraticCurveTo(cx - 6, cy + 44, cx - 2.5, cy + 52);
    ctx.moveTo(cx + 9, cy + 33); ctx.quadraticCurveTo(cx + 6, cy + 44, cx + 2.5, cy + 52);
    ctx.stroke();

    // Cast shadow from jaw onto neck
    ctx.fillStyle = 'rgba(18, 8, 6, 0.36)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 34.5, 16, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Minimal club collar accent at very bottom edge
    ctx.fillStyle = kitPri;
    ctx.beginPath();
    ctx.moveTo(cx - 26, h);
    ctx.quadraticCurveTo(cx - 18, h - 18, cx - 14, h - 22);
    ctx.quadraticCurveTo(cx, h - 10, cx + 14, h - 22);
    ctx.quadraticCurveTo(cx + 18, h - 18, cx + 26, h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = kitSec;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 3. Back Hair Volume (for wavy/curly/fringe styles)
    if (hairStyle === 2 || hairStyle === 3 || hairStyle === 5) {
      ctx.fillStyle = hp.shade;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 8, 31.5, 32, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Anatomically Detailed Ears (helix highlight, antihelix ridge, tragus, concha)
    [-25.5, 25.5].forEach(function (ex) {
      var side = ex < 0 ? -1 : 1;
      var earX = cx + ex, earY = cy + 2.2;
      var eGrad = ctx.createLinearGradient(earX - side * 4, earY - 7, earX + side * 4, earY + 7);
      eGrad.addColorStop(0, sp.base);
      eGrad.addColorStop(0.6, sp.mid);
      eGrad.addColorStop(1, sp.shade);
      ctx.fillStyle = eGrad;
      ctx.strokeStyle = '#171212';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(earX, earY, 5.4, 9.0, side * 0.14, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Inner concha shadow pocket
      ctx.fillStyle = hexToRgba(sp.deep, 0.45);
      ctx.beginPath();
      ctx.ellipse(earX - side * 1.1, earY + 0.6, 2.5, 4.6, side * 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Antihelix ridge + tragus highlight
      ctx.strokeStyle = hexToRgba(sp.hi, 0.45);
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(earX + side * 0.4, earY - 0.5, 3.2, side < 0 ? 2.2 : -1.0, side < 0 ? 4.2 : 1.0);
      ctx.stroke();
    });

    // 5. Sculpted Close-Up Head & Jawline Silhouette (5 geometries)
    var jawW = jawShape === 2 ? 22.8 : jawShape === 1 ? 18.6 : jawShape === 3 ? 17.6 : jawShape === 4 ? 16.8 : 20.2;
    var chinY = jawShape === 1 ? 34.8 : jawShape === 2 ? 32.2 : jawShape === 4 ? 35.2 : 33.4;
    var cheekW = jawShape === 3 ? 27.2 : 26.0;

    function traceFacePath() {
      ctx.beginPath();
      ctx.moveTo(cx - cheekW, cy - 11);
      ctx.bezierCurveTo(cx - cheekW - 1, cy + 6, cx - jawW - 1, cy + 20, cx - jawW * 0.56, cy + chinY - 4);
      ctx.quadraticCurveTo(cx, cy + chinY + 2.2, cx + jawW * 0.56, cy + chinY - 4);
      ctx.bezierCurveTo(cx + jawW + 1, cy + 20, cx + cheekW + 1, cy + 6, cx + cheekW, cy - 11);
      ctx.bezierCurveTo(cx + cheekW, cy - 31, cx + 14, cy - 37.5, cx, cy - 37.5);
      ctx.bezierCurveTo(cx - 14, cy - 37.5, cx - cheekW, cy - 31, cx - cheekW, cy - 11);
      ctx.closePath();
    }

    traceFacePath();
    var faceGrad = ctx.createRadialGradient(cx - 7, cy - 11, 3, cx + 2, cy + 4, 40);
    faceGrad.addColorStop(0, sp.hi);
    faceGrad.addColorStop(0.50, sp.base);
    faceGrad.addColorStop(0.86, sp.mid);
    faceGrad.addColorStop(1, sp.shade);
    ctx.fillStyle = faceGrad;
    ctx.fill();

    // Clip all painterly facial planes & features inside face contour
    ctx.save();
    traceFacePath();
    ctx.clip();

    // Directional key-light / cool-shadow plane modeling (left lit, right soft shadow)
    var rightPlane = ctx.createLinearGradient(cx + 8, cy, cx + 28, cy);
    rightPlane.addColorStop(0, 'rgba(26, 16, 36, 0)');
    rightPlane.addColorStop(1, 'rgba(26, 16, 36, 0.30)');
    ctx.fillStyle = rightPlane;
    ctx.fillRect(cx + 6, cy - 39, 24, 78);

    // Subtle stadium floodlight rim-highlight along right jaw & temple edge
    var rimLight = ctx.createLinearGradient(cx + 21, cy - 12, cx + 27, cy + 12);
    rimLight.addColorStop(0, 'rgba(255, 255, 255, 0)');
    rimLight.addColorStop(1, hexToRgba(tier.accent, 0.34));
    ctx.fillStyle = rimLight;
    ctx.fillRect(cx + 20, cy - 22, 8, 52);

    // Temple hollows & buccal (under-cheekbone) athletic sculpting
    [-1, 1].forEach(function (side) {
      // Temple shadow
      var tSh = ctx.createRadialGradient(cx + side * 21, cy - 15, 1, cx + side * 21, cy - 15, 10);
      tSh.addColorStop(0, 'rgba(34, 16, 12, 0.22)');
      tSh.addColorStop(1, 'rgba(34, 16, 12, 0)');
      ctx.fillStyle = tSh;
      ctx.beginPath(); ctx.arc(cx + side * 21, cy - 15, 10, 0, Math.PI * 2); ctx.fill();

      // Warm cheek subsurface blush
      var blushG = ctx.createRadialGradient(cx + side * 14, cy + 7.2, 1, cx + side * 14, cy + 7.2, 10);
      blushG.addColorStop(0, sp.blush);
      blushG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = blushG;
      ctx.beginPath(); ctx.arc(cx + side * 14, cy + 7.2, 10, 0, Math.PI * 2); ctx.fill();

      // Zygomatic cheekbone highlight plane
      ctx.fillStyle = 'rgba(255, 246, 236, 0.22)';
      ctx.beginPath();
      ctx.ellipse(cx + side * 14.2, cy + 3.4, 5.2, 2.2, side * 0.28, 0, Math.PI * 2);
      ctx.fill();

      // Subtle under-cheekbone hollow shadow (chiseled look)
      ctx.strokeStyle = hexToRgba(sp.shade, 0.28);
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + side * 21, cy + 7);
      ctx.quadraticCurveTo(cx + side * 15, cy + 14, cx + side * 11, cy + 17);
      ctx.stroke();

      // Nasolabial laugh-line contour (stronger for veterans)
      ctx.strokeStyle = hexToRgba(sp.shade, isVeteran ? 0.36 : 0.18);
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(cx + side * (noseW + 1.4), cy + 8.5);
      ctx.quadraticCurveTo(cx + side * (noseW + 5.8), cy + 13.5, cx + side * (noseW + 5.2), cy + 18.8);
      ctx.stroke();
    });

    // Forehead brow-ridge highlight & optional veteran expression lines
    ctx.fillStyle = 'rgba(255, 248, 238, 0.18)';
    ctx.beginPath();
    ctx.ellipse(cx - 2.5, cy - 17.5, 12.5, 4.5, -0.06, 0, Math.PI * 2);
    ctx.fill();
    if (isVeteran) {
      ctx.strokeStyle = hexToRgba(sp.shade, 0.26);
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy - 20.5); ctx.quadraticCurveTo(cx, cy - 21.8, cx + 9, cy - 20.5);
      ctx.moveTo(cx - 6.5, cy - 17.8); ctx.quadraticCurveTo(cx, cy - 18.7, cx + 6.5, cy - 17.8);
      ctx.stroke();
    }

    // Chin highlight ball
    ctx.fillStyle = 'rgba(255, 246, 236, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx - 0.8, cy + chinY - 7.5, 5.0, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Freckles or beauty mark
    if (hasFreckles) {
      ctx.fillStyle = 'rgba(130, 72, 42, 0.38)';
      [[-13, 4.5], [-10, 6.2], [-15, 7.2], [-7.5, 4.2], [7.5, 4.2], [10.2, 6.2], [13.2, 4.8], [15, 7.2], [-2.5, 3.2], [2.5, 3.6], [0.2, 5.2]].forEach(function (f) {
        ctx.beginPath(); ctx.arc(cx + f[0], cy + f[1], 0.72, 0, Math.PI * 2); ctx.fill();
      });
    }
    if (hasMole) {
      ctx.fillStyle = 'rgba(58, 30, 18, 0.75)';
      ctx.beginPath(); ctx.arc(cx + (h3 % 2 === 0 ? 12.2 : -11.4), cy + 12.8, 0.95, 0, Math.PI * 2); ctx.fill();
    }

    // 6. Textured Multi-Grain Facial Hair (strictly natural dark hair palette + bristle strokes)
    if (facialHair === 1) {
      // Designer stubble with textured micro-dots
      ctx.fillStyle = hexToRgba(hp.shade, 0.20);
      ctx.beginPath();
      ctx.moveTo(cx - 23.5, cy + 9);
      ctx.quadraticCurveTo(cx - 18, cy + 28, cx, cy + chinY + 2);
      ctx.quadraticCurveTo(cx + 18, cy + 28, cx + 23.5, cy + 9);
      ctx.quadraticCurveTo(cx + 13, cy + 21, cx, cy + 20.5);
      ctx.quadraticCurveTo(cx - 13, cy + 21, cx - 23.5, cy + 9);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = hexToRgba(hp.base, 0.38);
      for (var stI = 0; stI < 44; stI++) {
        var ang = ((stI * 37) % 180) * (Math.PI / 180);
        var rad = 12 + ((stI * 19) % 10);
        var sx = cx + Math.cos(ang) * rad * 1.05;
        var sy = cy + 15 + Math.sin(ang) * rad * 0.85;
        ctx.fillRect(sx, sy, 0.85, 1.15);
      }
    } else if (facialHair === 2) {
      // Sculpted Goatee + Mustache + Grain Strokes
      ctx.fillStyle = hexToRgba(hp.base, 0.84);
      ctx.beginPath();
      ctx.moveTo(cx - 9.2, cy + 15.2);
      ctx.quadraticCurveTo(cx, cy + 12.0, cx + 9.2, cy + 15.2);
      ctx.quadraticCurveTo(cx + 10.6, cy + 29, cx, cy + chinY + 1.5);
      ctx.quadraticCurveTo(cx - 10.6, cy + 29, cx - 9.2, cy + 15.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = sp.base;
      ctx.beginPath(); ctx.ellipse(cx, cy + 18.2, 6.8, 3.3, 0, 0, Math.PI * 2); ctx.fill();
      // Soul patch + bristle highlight
      ctx.fillStyle = hp.base;
      ctx.beginPath(); ctx.ellipse(cx, cy + 23.2, 2.2, 1.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = hexToRgba(hp.hi, 0.45);
      ctx.lineWidth = 0.7;
      for (var gI = -6; gI <= 6; gI += 2.4) {
        ctx.beginPath(); ctx.moveTo(cx + gI, cy + 25.5); ctx.lineTo(cx + gI * 0.85, cy + 31.5); ctx.stroke();
      }
    } else if (facialHair === 3) {
      // Full Groomed Athletic Beard with directional hair texture
      ctx.fillStyle = hexToRgba(hp.base, 0.88);
      ctx.beginPath();
      ctx.moveTo(cx - 24.5, cy + 6);
      ctx.quadraticCurveTo(cx - 20.5, cy + 28, cx, cy + chinY + 2.5);
      ctx.quadraticCurveTo(cx + 20.5, cy + 28, cx + 24.5, cy + 6);
      ctx.lineTo(cx + 19.5, cy + 11.5);
      ctx.quadraticCurveTo(cx + 11.5, cy + 16, cx + 7.5, cy + 14.0);
      ctx.quadraticCurveTo(cx, cy + 12.2, cx - 7.5, cy + 14.0);
      ctx.quadraticCurveTo(cx - 11.5, cy + 16, cx - 19.5, cy + 11.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = sp.base;
      ctx.beginPath(); ctx.ellipse(cx, cy + 18.2, 7.2, 3.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = hp.base;
      ctx.beginPath(); ctx.ellipse(cx, cy + 23.2, 2.5, 1.8, 0, 0, Math.PI * 2); ctx.fill();
      // Layered beard grain strokes
      ctx.strokeStyle = hexToRgba(hp.hi, 0.36);
      ctx.lineWidth = 0.75;
      for (var bI = -16; bI <= 16; bI += 3.2) {
        ctx.beginPath();
        ctx.moveTo(cx + bI, cy + 22 + Math.abs(bI) * 0.15);
        ctx.lineTo(cx + bI * 0.88, cy + 30 + (16 - Math.abs(bI)) * 0.2);
        ctx.stroke();
      }
    }

    // 7. ULTRA-DETAILED EYES (sockets, eyelid folds, tear ducts, radial iris fibers, 3 catchlights, lashes)
    var eyeH = eyeType === 1 ? 4.0 : eyeType === 2 ? 2.9 : 3.4;
    var eyeW = eyeType === 2 ? 6.4 : 6.0;
    [-10.4, 10.4].forEach(function (ox) {
      var side = ox < 0 ? -1 : 1;
      var ex = cx + ox, ey = cy - 3.6;

      // Deep eye-socket ambient occlusion
      var sock = ctx.createRadialGradient(ex, ey - 1.2, 1.5, ex, ey, 10.5);
      sock.addColorStop(0, 'rgba(34, 18, 12, 0.28)');
      sock.addColorStop(1, 'rgba(34, 18, 12, 0)');
      ctx.fillStyle = sock;
      ctx.beginPath(); ctx.ellipse(ex, ey - 0.5, 9.6, 6.8, 0, 0, Math.PI * 2); ctx.fill();

      // Brow-bone highlight strip directly above eyelid
      ctx.strokeStyle = 'rgba(255, 246, 236, 0.22)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ex - eyeW * 0.7, ey - eyeH * 1.9);
      ctx.quadraticCurveTo(ex + side * 1.5, ey - eyeH * 2.3, ex + eyeW * 0.9, ey - eyeH * 1.6);
      ctx.stroke();

      // Upper eyelid crease fold
      ctx.strokeStyle = hexToRgba(sp.deep, 0.65);
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(ex - eyeW * 0.95, ey - eyeH * 0.75);
      ctx.quadraticCurveTo(ex, ey - eyeH * 2.0, ex + eyeW * 0.95, ey - eyeH * 0.65);
      ctx.stroke();

      // Sclera almond clip
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ex - eyeW, ey + 0.3);
      ctx.quadraticCurveTo(ex, ey - eyeH * 1.52, ex + eyeW, ey + 0.2);
      ctx.quadraticCurveTo(ex, ey + eyeH * 1.20, ex - eyeW, ey + 0.3);
      ctx.closePath();

      var sclGrad = ctx.createLinearGradient(ex, ey - eyeH, ex, ey + eyeH);
      sclGrad.addColorStop(0, '#DCE0E8');
      sclGrad.addColorStop(0.35, '#FAF8F2');
      sclGrad.addColorStop(1, '#EFECE6');
      ctx.fillStyle = sclGrad;
      ctx.fill();
      ctx.clip();

      // Pink inner tear-duct corner (caruncle)
      var tearX = ex - side * (eyeW - 0.8);
      ctx.fillStyle = 'rgba(218, 124, 118, 0.75)';
      ctx.beginPath(); ctx.arc(tearX, ey + 0.3, 1.5, 0, Math.PI * 2); ctx.fill();

      // Upper eyelid shadow cast onto eyeball
      ctx.fillStyle = 'rgba(24, 28, 42, 0.22)';
      ctx.fillRect(ex - eyeW, ey - eyeH * 1.55, eyeW * 2, eyeH * 0.82);

      // Multi-layered Iris with dark limbal ring + radial starburst fibers
      var irR = eyeH * 0.98;
      var irGrad = ctx.createRadialGradient(ex, ey + 0.2, irR * 0.2, ex, ey + 0.2, irR);
      irGrad.addColorStop(0, ep.inner);
      irGrad.addColorStop(0.65, ep.main);
      irGrad.addColorStop(1, ep.ring);
      ctx.fillStyle = irGrad;
      ctx.beginPath(); ctx.arc(ex, ey + 0.1, irR, 0, Math.PI * 2); ctx.fill();

      // 8 delicate radial iris fibers
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 0.55;
      for (var fAng = 0; fAng < 8; fAng++) {
        var a = (fAng * Math.PI) / 4 + 0.2;
        ctx.beginPath();
        ctx.moveTo(ex + Math.cos(a) * irR * 0.45, ey + 0.1 + Math.sin(a) * irR * 0.45);
        ctx.lineTo(ex + Math.cos(a) * irR * 0.90, ey + 0.1 + Math.sin(a) * irR * 0.90);
        ctx.stroke();
      }

      // Dark limbal outer ring
      ctx.strokeStyle = ep.ring;
      ctx.lineWidth = 0.95;
      ctx.beginPath(); ctx.arc(ex, ey + 0.1, irR, 0, Math.PI * 2); ctx.stroke();

      // Lower iris bright crescent refraction
      ctx.fillStyle = 'rgba(255, 255, 255, 0.30)';
      ctx.beginPath(); ctx.arc(ex, ey + irR * 0.42, irR * 0.42, 0, Math.PI * 2); ctx.fill();

      // Deep Pupil
      ctx.fillStyle = '#090B0E';
      ctx.beginPath(); ctx.arc(ex, ey, irR * 0.48, 0, Math.PI * 2); ctx.fill();

      // Dual Stadium Floodlight Specular Catchlights
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(ex + 1.15, ey - 1.05, 1.0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex - 1.0, ey + 0.95, 0.46, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Crisp tapered upper lash line + outer wing
      ctx.strokeStyle = '#121014';
      ctx.lineWidth = 1.85;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - eyeW - 0.3, ey + 0.3);
      ctx.quadraticCurveTo(ex, ey - eyeH * 1.54, ex + eyeW + side * 0.8, ey + 0.05);
      ctx.stroke();

      // Lower waterline & subtle lower lid rim
      ctx.strokeStyle = 'rgba(255, 232, 224, 0.45)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(ex - eyeW * 0.7, ey + 0.8);
      ctx.quadraticCurveTo(ex, ey + eyeH * 1.18, ex + eyeW * 0.7, ey + 0.7);
      ctx.stroke();

      ctx.strokeStyle = hexToRgba(sp.shade, 0.62);
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(ex - eyeW * 0.8, ey + 1.2);
      ctx.quadraticCurveTo(ex, ey + eyeH * 1.38, ex + eyeW * 0.8, ey + 1.1);
      ctx.stroke();

      // Under-eye athletic contour + veteran crow's feet
      ctx.strokeStyle = hexToRgba(sp.shade, 0.32);
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(ex - side * 4.2, ey + eyeH + 2.0);
      ctx.quadraticCurveTo(ex, ey + eyeH + 3.4, ex + side * 4.8, ey + eyeH + 1.5);
      ctx.stroke();
      if (isVeteran) {
        ctx.beginPath();
        ctx.moveTo(ex + side * (eyeW + 0.6), ey + 0.2);
        ctx.lineTo(ex + side * (eyeW + 3.0), ey - 0.8);
        ctx.moveTo(ex + side * (eyeW + 0.5), ey + 1.3);
        ctx.lineTo(ex + side * (eyeW + 2.8), ey + 1.8);
        ctx.stroke();
      }
    });

    // 8. Individual-Hair Layered Eyebrows (base shape + 10 directional hair strokes + optional notch)
    [-1, 1].forEach(function (side) {
      var bx1 = cx + side * 4.0;
      var bx2 = cx + side * 17.0;
      var by1 = browStyle === 2 ? cy - 9.0 : browStyle === 4 ? cy - 8.4 : cy - 10.2;
      var byMid = browStyle === 0 ? cy - 13.4 : browStyle === 1 ? cy - 12.5 : browStyle === 2 ? cy - 10.6 : cy - 12.8;
      var by2 = browStyle === 3 ? cy - 11.4 : cy - 9.8;
      var thick = browStyle === 1 ? 3.0 : browStyle === 2 ? 2.6 : 2.2;

      // Soft brow shadow base
      ctx.strokeStyle = hexToRgba(hp.base, 0.85);
      ctx.lineWidth = thick;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx1, by1);
      ctx.quadraticCurveTo(cx + side * 10.6, byMid, bx2, by2);
      ctx.stroke();

      // 10 fine individual brow hair strokes
      ctx.strokeStyle = hexToRgba(hp.shade, 0.85);
      ctx.lineWidth = 0.85;
      for (var bi = 0; bi <= 9; bi++) {
        var tB = bi / 9;
        var pxB = (1 - tB) * (1 - tB) * bx1 + 2 * (1 - tB) * tB * (cx + side * 10.6) + tB * tB * bx2;
        var pyB = (1 - tB) * (1 - tB) * by1 + 2 * (1 - tB) * tB * byMid + tB * tB * by2;
        ctx.beginPath();
        ctx.moveTo(pxB - side * 0.8, pyB + 1.1);
        ctx.lineTo(pxB + side * 1.1, pyB - 1.2);
        ctx.stroke();
      }
      // Subtle top highlight sheen
      ctx.strokeStyle = hexToRgba(hp.hi, 0.55);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(bx1 + side * 1.2, by1 - 0.6);
      ctx.quadraticCurveTo(cx + side * 10.6, byMid - 0.7, bx2 - side * 1.2, by2 - 0.5);
      ctx.stroke();

      // Optional stylish eyebrow scar/notch on left brow
      if (hasBrowNotch && side === -1) {
        ctx.strokeStyle = sp.base;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx - 12.2, cy - 13.8);
        ctx.lineTo(cx - 11.4, cy - 10.2);
        ctx.stroke();
      }
    });

    // 9. Sculpted 3D Nose (dual side planes, ridge highlight, tip dot, alar wings, nostrils, philtrum)
    // Right nose side shadow plane
    ctx.fillStyle = hexToRgba(sp.shade, 0.42);
    ctx.beginPath();
    ctx.moveTo(cx + 0.8, cy - 4.2);
    ctx.lineTo(cx + 3.8, cy + 6.4);
    ctx.quadraticCurveTo(cx + 1.4, cy + 9.4, cx - 2.4, cy + 7.8);
    ctx.lineTo(cx - 0.4, cy - 4.2);
    ctx.closePath();
    ctx.fill();

    // Soft left bridge contour
    ctx.strokeStyle = hexToRgba(sp.shade, 0.28);
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(cx - 1.8, cy - 3.0);
    ctx.lineTo(cx - 2.6, cy + 5.6);
    ctx.stroke();

    // Bright nose bridge ridge + rounded tip specular highlight
    ctx.strokeStyle = 'rgba(255, 248, 240, 0.42)';
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 0.6, cy - 2.6);
    ctx.lineTo(cx - 0.8, cy + 5.4);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 250, 244, 0.48)';
    ctx.beginPath();
    ctx.ellipse(cx - 0.5, cy + 6.2, 2.0, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted alar wings & underside nose curve
    ctx.strokeStyle = sp.deep;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx - noseW - 0.5, cy + 5.8);
    ctx.quadraticCurveTo(cx - noseW - 0.8, cy + 8.4, cx - noseW * 0.4, cy + 8.9);
    ctx.quadraticCurveTo(cx, cy + 9.6, cx + noseW * 0.4, cy + 8.9);
    ctx.quadraticCurveTo(cx + noseW + 0.8, cy + 8.4, cx + noseW + 0.5, cy + 5.8);
    ctx.stroke();

    // Crisp dark nostrils
    ctx.fillStyle = 'rgba(32, 14, 10, 0.62)';
    ctx.beginPath(); ctx.ellipse(cx - noseW * 0.52, cy + 7.8, 1.45, 0.78, -0.22, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + noseW * 0.52, cy + 7.8, 1.45, 0.78, 0.22, 0, Math.PI * 2); ctx.fill();

    // Philtrum columns & center dimple
    ctx.strokeStyle = hexToRgba(sp.hi, 0.28);
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(cx - 1.8, cy + 9.6); ctx.lineTo(cx - 2.2, cy + 14.5);
    ctx.moveTo(cx + 1.8, cy + 9.6); ctx.lineTo(cx + 2.2, cy + 14.5);
    ctx.stroke();

    // 10. Detailed Mouth (cupid's bow, corner shadows, teeth peek on smile, glossy lower lip)
    var mouthY = cy + 17.6;
    var mW = exprStyle === 2 ? 9.6 : exprStyle === 0 ? 8.6 : 8.0;
    var leftLift = exprStyle === 2 ? -1.5 : exprStyle === 0 ? -0.2 : 0.4;
    var rightLift = exprStyle === 2 ? -1.5 : exprStyle === 0 ? -2.2 : 0.4;

    // Upper lip (shadowed cupid's bow)
    ctx.fillStyle = sp.lipB;
    ctx.beginPath();
    ctx.moveTo(cx - mW, mouthY + leftLift);
    ctx.quadraticCurveTo(cx - mW * 0.36, mouthY - 3.1, cx, mouthY - 1.4);
    ctx.quadraticCurveTo(cx + mW * 0.36, mouthY - 3.1, cx + mW, mouthY + rightLift);
    ctx.quadraticCurveTo(cx, mouthY + 0.9, cx - mW, mouthY + leftLift);
    ctx.closePath();
    ctx.fill();

    // Lower lip fullness with gradient
    var lipGrad = ctx.createLinearGradient(cx, mouthY, cx, mouthY + 5);
    lipGrad.addColorStop(0, sp.lipA);
    lipGrad.addColorStop(1, sp.lipB);
    ctx.fillStyle = lipGrad;
    ctx.beginPath();
    ctx.moveTo(cx - mW * 0.88, mouthY + leftLift + 0.4);
    ctx.quadraticCurveTo(cx, mouthY + 4.8, cx + mW * 0.88, mouthY + rightLift + 0.4);
    ctx.quadraticCurveTo(cx, mouthY + 0.7, cx - mW * 0.88, mouthY + leftLift + 0.4);
    ctx.closePath();
    ctx.fill();

    // Subtle upper teeth glint on warm smile expression
    if (exprStyle === 2) {
      ctx.fillStyle = '#F6F4EE';
      ctx.beginPath();
      ctx.moveTo(cx - mW * 0.56, mouthY - 0.1);
      ctx.quadraticCurveTo(cx, mouthY + 1.5, cx + mW * 0.56, mouthY - 0.1);
      ctx.quadraticCurveTo(cx, mouthY - 0.3, cx - mW * 0.56, mouthY - 0.1);
      ctx.closePath();
      ctx.fill();
    }

    // Glossy lower lip highlight + vertical micro-lines
    ctx.fillStyle = 'rgba(255, 242, 236, 0.44)';
    ctx.beginPath();
    ctx.ellipse(cx - 0.6, mouthY + 2.3, 3.6, 1.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp mouth parting line + corner dimple accents
    ctx.strokeStyle = 'rgba(38, 14, 12, 0.78)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - mW, mouthY + leftLift);
    ctx.quadraticCurveTo(cx, mouthY + 0.8, cx + mW, mouthY + rightLift);
    ctx.stroke();

    ctx.fillStyle = 'rgba(42, 16, 12, 0.45)';
    ctx.beginPath(); ctx.arc(cx - mW - 0.3, mouthY + leftLift, 0.9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + mW + 0.3, mouthY + rightLift, 0.9, 0, Math.PI * 2); ctx.fill();

    // Labiomental (under-lip) shadow crease
    ctx.strokeStyle = hexToRgba(sp.deep, 0.55);
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(cx - 4.8, mouthY + 6.0);
    ctx.quadraticCurveTo(cx, mouthY + 7.6, cx + 4.8, mouthY + 6.0);
    ctx.stroke();

    if (hasDimple) {
      ctx.strokeStyle = hexToRgba(sp.shade, 0.52);
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.arc(cx - mW - 3.4, mouthY + 0.4, 2.3, -0.75, 0.75);
      ctx.stroke();
    }

    ctx.restore(); // end face clip

    // Crisp RPG ink contour around the face
    traceFacePath();
    ctx.strokeStyle = '#141114';
    ctx.lineWidth = 1.45;
    ctx.stroke();

    // 11. 8 Layered Multi-Strand Hairstyles + Tapered Temple Sideburns
    ctx.save();
    // Soft temple sideburns
    ctx.fillStyle = hexToRgba(hp.base, 0.88);
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy - 10); ctx.lineTo(cx - 22.5, cy - 8); ctx.lineTo(cx - 24, cy + 2); ctx.lineTo(cx - 26, cy - 1); ctx.closePath();
    ctx.moveTo(cx + 26, cy - 10); ctx.lineTo(cx + 22.5, cy - 8); ctx.lineTo(cx + 24, cy + 2); ctx.lineTo(cx + 26, cy - 1); ctx.closePath();
    ctx.fill();

    ctx.fillStyle = hp.base;
    ctx.strokeStyle = '#0F0D12';
    ctx.lineWidth = 1.3;

    if (hairStyle === 0) {
      // Textured Athletic Quiff
      ctx.beginPath();
      ctx.moveTo(cx - 26, cy - 8);
      ctx.bezierCurveTo(cx - 29, cy - 34, cx - 12, cy - 47, cx + 4, cy - 45);
      ctx.bezierCurveTo(cx + 23, cy - 43, cx + 28, cy - 26, cx + 26, cy - 8);
      ctx.quadraticCurveTo(cx + 21, cy - 20, cx + 10, cy - 22);
      ctx.quadraticCurveTo(cx - 4, cy - 19.5, cx - 16, cy - 24);
      ctx.quadraticCurveTo(cx - 22, cy - 18, cx - 26, cy - 8);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (hairStyle === 1) {
      // Classic Side-Part Taper
      ctx.beginPath();
      ctx.moveTo(cx - 26, cy - 6);
      ctx.bezierCurveTo(cx - 28, cy - 36, cx - 6, cy - 44, cx + 12, cy - 42);
      ctx.bezierCurveTo(cx + 28, cy - 38, cx + 28, cy - 20, cx + 26, cy - 6);
      ctx.quadraticCurveTo(cx + 20, cy - 22, cx + 4, cy - 23);
      ctx.quadraticCurveTo(cx - 12, cy - 17, cx - 20, cy - 21);
      ctx.quadraticCurveTo(cx - 24, cy - 14, cx - 26, cy - 6);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (hairStyle === 2) {
      // Wavy Flow
      ctx.beginPath();
      ctx.moveTo(cx - 27, cy - 2);
      ctx.bezierCurveTo(cx - 32, cy - 32, cx - 14, cy - 46, cx, cy - 44);
      ctx.bezierCurveTo(cx + 16, cy - 46, cx + 32, cy - 32, cx + 27, cy - 2);
      ctx.quadraticCurveTo(cx + 20, cy - 18, cx + 8, cy - 22);
      ctx.quadraticCurveTo(cx, cy - 16, cx - 10, cy - 22);
      ctx.quadraticCurveTo(cx - 20, cy - 16, cx - 27, cy - 2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (hairStyle === 3) {
      // Tight Curly Crop
      ctx.beginPath();
      ctx.ellipse(cx, cy - 27, 25, 14, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      [[-18, -24, 8], [-9, -32, 9], [0, -35, 9.5], [10, -32, 9], [18, -24, 8], [-22, -16, 6.5], [22, -16, 6.5], [-4, -27, 7], [6, -27, 7]].forEach(function (c) {
        ctx.beginPath(); ctx.arc(cx + c[0], cy + c[1], c[2], 0, Math.PI * 2); ctx.fill();
      });
    } else if (hairStyle === 4) {
      // Swept-Back Undercut
      ctx.beginPath();
      ctx.moveTo(cx - 24, cy - 12);
      ctx.bezierCurveTo(cx - 24, cy - 36, cx - 8, cy - 45, cx, cy - 45);
      ctx.bezierCurveTo(cx + 10, cy - 45, cx + 25, cy - 36, cx + 24, cy - 12);
      ctx.quadraticCurveTo(cx + 14, cy - 25, cx, cy - 24);
      ctx.quadraticCurveTo(cx - 14, cy - 25, cx - 24, cy - 12);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (hairStyle === 5) {
      // Messy Forward Fringe
      ctx.beginPath();
      ctx.moveTo(cx - 26, cy - 6);
      ctx.bezierCurveTo(cx - 28, cy - 36, cx - 8, cy - 44, cx, cy - 43);
      ctx.bezierCurveTo(cx + 10, cy - 44, cx + 28, cy - 36, cx + 26, cy - 6);
      ctx.lineTo(cx + 18, cy - 17);
      ctx.lineTo(cx + 10, cy - 13);
      ctx.lineTo(cx + 2, cy - 19);
      ctx.lineTo(cx - 6, cy - 13);
      ctx.lineTo(cx - 15, cy - 18);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (hairStyle === 6) {
      // Slicked-Back Pompadour
      ctx.beginPath();
      ctx.moveTo(cx - 25, cy - 11);
      ctx.bezierCurveTo(cx - 27, cy - 38, cx - 10, cy - 48, cx + 6, cy - 46);
      ctx.bezierCurveTo(cx + 22, cy - 44, cx + 27, cy - 30, cx + 25, cy - 11);
      ctx.quadraticCurveTo(cx + 14, cy - 24, cx - 2, cy - 25);
      ctx.quadraticCurveTo(cx - 16, cy - 24, cx - 25, cy - 11);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else {
      // Crisp Short Athletic Fade
      ctx.beginPath();
      ctx.moveTo(cx - 25, cy - 12);
      ctx.bezierCurveTo(cx - 26, cy - 33, cx - 12, cy - 40, cx, cy - 40);
      ctx.bezierCurveTo(cx + 12, cy - 40, cx + 26, cy - 33, cx + 25, cy - 12);
      ctx.quadraticCurveTo(cx + 14, cy - 24, cx, cy - 23.5);
      ctx.quadraticCurveTo(cx - 14, cy - 24, cx - 25, cy - 12);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // Layered Multi-Strand Hair Depth & Specular Crown Ribbons
    ctx.lineCap = 'round';
    ctx.strokeStyle = hexToRgba(hp.shade, 0.65);
    ctx.lineWidth = 1.25;
    for (var ds = -14; ds <= 14; ds += 4.6) {
      ctx.beginPath();
      ctx.moveTo(cx + ds, cy - 24);
      ctx.quadraticCurveTo(cx + ds * 0.7, cy - 33, cx + ds * 0.45, cy - 40);
      ctx.stroke();
    }
    ctx.strokeStyle = hexToRgba(hp.hi, 0.78);
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy - 30); ctx.quadraticCurveTo(cx - 3, cy - 38, cx + 12, cy - 31);
    ctx.moveTo(cx - 11, cy - 26); ctx.quadraticCurveTo(cx + 2, cy - 32, cx + 15, cy - 26);
    ctx.moveTo(cx - 6, cy - 36); ctx.quadraticCurveTo(cx + 4, cy - 41, cx + 13, cy - 36);
    ctx.stroke();
    ctx.restore();

    ctx.restore(); // end card interior clip

    // 12. Elaborate Colorful Rarity-Tinted Beveled RPG Frame with Corner Accents
    var rimGrad = ctx.createLinearGradient(0, 0, w, h);
    rimGrad.addColorStop(0, tier.rimA);
    rimGrad.addColorStop(0.45, tier.rimB);
    rimGrad.addColorStop(0.75, '#99752A');
    rimGrad.addColorStop(1, tier.rimA);

    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(3, 3, w - 6, h - 6, 10) : ctx.rect(3, 3, w - 6, h - 6);
    ctx.stroke();

    // Left & Right beveled gem flanges
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.moveTo(2, 46); ctx.lineTo(7, 51); ctx.lineTo(7, 74); ctx.lineTo(2, 79); ctx.closePath();
    ctx.moveTo(w - 2, 46); ctx.lineTo(w - 7, 51); ctx.lineTo(w - 7, 74); ctx.lineTo(w - 2, 79); ctx.closePath();
    ctx.fill();

    // Top-Left Position Shield Pill
    ctx.fillStyle = 'rgba(12, 16, 36, 0.94)';
    ctx.strokeStyle = tier.rimB;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(7, 7, 30, 17, 7) : ctx.rect(7, 7, 30, 17);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = tier.rimA;
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(player.pos || 'MID', 22, 15.8);

    // Top-Right Level Gem Pill
    ctx.fillStyle = 'rgba(12, 16, 36, 0.94)';
    ctx.strokeStyle = tier.rimB;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(w - 33, 7, 26, 17, 7) : ctx.rect(w - 33, 7, 26, 17);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = tier.rimA;
    ctx.fillText('L' + (player.level || 1), w - 20, 15.8);

    // Bottom Beveled OVR Shield Plaque
    ctx.fillStyle = 'rgba(10, 14, 34, 0.96)';
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 33, h - 22);
    ctx.lineTo(w / 2 + 33, h - 22);
    ctx.lineTo(w / 2 + 38, h - 4);
    ctx.lineTo(w / 2 - 38, h - 4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = tier.rimA;
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText(ovr + ' OVR', w / 2, h - 12.2);

    ctx.restore();
  };

  /* ========================================================================
     8. PHASE 14A: PROCEDURAL 2D RPG CLUBHOUSE & MATCHDAY BOARD CANVAS
     ======================================================================== */
  function ClubhouseRenderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rafId = null;
    this.lastTs = 0;
    this.state = null;
    this.ticker = null; // { text, sub, score, outcome, timer, dur, onDone }
    this.motes = [];
    for (var i = 0; i < 24; i++) {
      this.motes.push({
        x: Math.random(), y: Math.random(),
        r: 1 + Math.random() * 1.8,
        vx: (Math.random() - 0.5) * 0.014,
        vy: -0.008 - Math.random() * 0.012,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  ClubhouseRenderer.prototype.setState = function (info) {
    this.state = info;
  };

  ClubhouseRenderer.prototype.triggerSimTicker = function (info, onDone) {
    this.ticker = {
      score: info.score || '0 — 0',
      headline: info.headline || 'Matchday Complete',
      sub: info.sub || '',
      outcome: info.outcome || 'D',
      timer: 0,
      dur: 1.5,
      onDone: onDone || null
    };
  };

  ClubhouseRenderer.prototype.start = function () {
    if (this.rafId) return;
    var self = this;
    this.lastTs = performance.now();
    function loop(ts) {
      var dt = Math.min(0.05, (ts - self.lastTs) / 1000);
      self.lastTs = ts;
      self._update(dt);
      self._draw(ts / 1000);
      self.rafId = requestAnimationFrame(loop);
    }
    this.rafId = requestAnimationFrame(loop);
  };

  ClubhouseRenderer.prototype.stop = function () {
    if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
  };

  ClubhouseRenderer.prototype._update = function (dt) {
    this.motes.forEach(function (m) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < 0) { m.y = 1; m.x = Math.random(); }
      if (m.x < 0) m.x = 1;
      if (m.x > 1) m.x = 0;
    });
    if (this.ticker) {
      this.ticker.timer += dt;
      if (this.ticker.timer >= this.ticker.dur) {
        var cb = this.ticker.onDone;
        this.ticker = null;
        if (cb) cb();
      }
    }
  };

  ClubhouseRenderer.prototype._draw = function (t) {
    var canvas = this.canvas;
    var ctx = this.ctx;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(300, Math.round(rect.width || 640));
    var h = Math.max(210, Math.round(rect.height || 260));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    var pal = getCanvasPalette();
    var info = this.state || {};
    var weather = info.weatherId || 'clear';

    // 1. Vibrant Champions Night Clubhouse Wall (Royal Indigo & Electric Violet)
    var wallGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (pal.dark) {
      wallGrad.addColorStop(0, '#0C1130');
      wallGrad.addColorStop(0.55, '#1A1846');
      wallGrad.addColorStop(1, '#121538');
    } else {
      wallGrad.addColorStop(0, '#E3DDD1');
      wallGrad.addColorStop(0.55, '#ECE7DC');
      wallGrad.addColorStop(1, '#DCD4C5');
    }
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, h);

    // Architectural timber wall slats
    ctx.strokeStyle = pal.dark ? 'rgba(216, 226, 220, 0.035)' : 'rgba(42, 52, 55, 0.05)';
    ctx.lineWidth = 1;
    for (var sx = 18; sx < w; sx += 26) {
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, h); ctx.stroke();
    }

    // 2. Dynamic Weather Window Cone (left architectural window)
    var lightCol = weather === 'light-rain' ? 'rgba(130, 178, 200, 0.12)'
      : weather === 'heavy-turf' ? 'rgba(110, 145, 130, 0.10)'
      : 'rgba(242, 220, 172, 0.13)';
    var cone = ctx.createRadialGradient(w * 0.14, 0, 10, w * 0.25, h * 0.45, w * 0.55);
    cone.addColorStop(0, lightCol);
    cone.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cone;
    ctx.fillRect(0, 0, w, h);

    // Soft weather rain streaks if light-rain
    if (weather === 'light-rain') {
      ctx.strokeStyle = 'rgba(180, 212, 226, 0.14)';
      ctx.lineWidth = 1;
      for (var ri = 0; ri < 18; ri++) {
        var rx = ((ri * 59 + t * 38) % (w * 0.45));
        var ry = ((ri * 37 + t * 95) % h);
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 14); ctx.stroke();
      }
    }

    // 3. Central Animated Tactical War-Room Chalkboard
    var bx = Math.round(w * 0.06), by = 18;
    var bw = Math.round(w * 0.88), bh = h - 64;
    ctx.fillStyle = pal.dark ? '#192620' : '#6F8872';
    ctx.strokeStyle = pal.dark ? '#2A3A34' : '#536A56';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 10) : ctx.rect(bx, by, bw, bh);
    ctx.fill();
    ctx.stroke();

    // Chalk pitch markings on the tactical board
    ctx.strokeStyle = pal.chalk;
    ctx.lineWidth = 1.1;
    ctx.strokeRect(bx + 12, by + 10, bw - 24, bh - 20);
    ctx.beginPath();
    ctx.moveTo(bx + bw / 2, by + 10);
    ctx.lineTo(bx + bw / 2, by + bh - 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx + bw / 2, by + bh / 2, Math.min(24, bh * 0.20), 0, Math.PI * 2);
    ctx.stroke();

    // Animated user formation tokens on tactical board
    var formSlots = (M.FORMATIONS[info.formation || '4-3-3'] || M.FORMATIONS['4-3-3']).slots;
    var homeCol = info.homePrimary || pal.homeToken;
    var awayCol = info.awayPrimary || pal.awayToken;

    // Subtle animated tactical pass arrows between midfield & attack
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = hexToRgba(homeCol, 0.38);
    ctx.lineWidth = 1.4;
    var pMid = formSlots[5], pFwd = formSlots[9];
    if (pMid && pFwd) {
      var mx1 = bx + 14 + pMid.x * (bw - 28), my1 = by + 12 + pMid.y * (bh - 24);
      var fx2 = bx + 14 + pFwd.x * (bw - 28), fy2 = by + 12 + pFwd.y * (bh - 24);
      ctx.beginPath();
      ctx.moveTo(mx1, my1);
      ctx.quadraticCurveTo((mx1 + fx2) / 2, (my1 + fy2) / 2 - 14, fx2, fy2);
      ctx.stroke();
    }
    ctx.restore();

    formSlots.forEach(function (sl, idx) {
      var bobX = Math.sin(t * 1.4 + idx * 0.7) * 3.5;
      var bobY = Math.cos(t * 1.2 + idx * 0.9) * 2.5;
      var px = bx + 16 + sl.x * (bw * 0.56) + bobX;
      var py = by + 14 + sl.y * (bh - 28) + bobY;
      ctx.beginPath();
      ctx.arc(px, py, 5.2, 0, Math.PI * 2);
      ctx.fillStyle = homeCol;
      ctx.fill();
      ctx.strokeStyle = pal.ballFill;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    });

    // Rival preview tokens (right half)
    var oppSlots = (M.FORMATIONS[info.oppFormation || '4-3-3'] || M.FORMATIONS['4-3-3']).slots;
    oppSlots.slice(0, 6).forEach(function (sl, idx) {
      var px = bx + bw - 16 - sl.x * (bw * 0.38) + Math.cos(t * 1.3 + idx) * 2.5;
      var py = by + 14 + sl.y * (bh - 28) + Math.sin(t * 1.1 + idx) * 2.0;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(awayCol, 0.78);
      ctx.fill();
    });

    // Floating warm dust motes
    this.motes.forEach(function (m) {
      var a = 0.16 + 0.14 * Math.sin(t * 2 + m.phase);
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(242, 236, 218, ' + a.toFixed(2) + ')';
      ctx.fill();
    });

    // Top-right Matchday / Rival DNA pill inside war-room board
    ctx.fillStyle = pal.dark ? 'rgba(15, 20, 18, 0.72)' : 'rgba(250, 247, 241, 0.85)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(bx + 10, by + 8, Math.min(bw - 20, 245), 22, 6) : ctx.rect(bx + 10, by + 8, Math.min(bw - 20, 245), 22);
    ctx.fill();
    ctx.fillStyle = pal.dark ? '#E6ECE8' : '#2A3437';
    ctx.font = '600 10.5px "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText((info.fixtureLabel || 'Matchday 1') + ' · vs ' + (info.oppName || 'Opponent'), bx + 18, by + 19);

    // 4. Bottom Live Manager XP & Reputation Bar
    var barY = h - 34;
    var mgrLvl = info.mgrLevel || 1;
    var xpPct = clamp(info.mgrXpPct || 0, 0, 100);
    ctx.fillStyle = pal.dark ? '#98ABA2' : '#536266';
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('MANAGER L' + mgrLvl + ' · ' + (info.clubRecord || '1st · 0 pts'), bx, barY + 2);

    var trackX = bx, trackY = barY + 12, trackW = bw, trackH = 7;
    ctx.fillStyle = pal.dark ? 'rgba(216, 226, 220, 0.12)' : 'rgba(42, 52, 55, 0.14)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(trackX, trackY, trackW, trackH, 4) : ctx.rect(trackX, trackY, trackW, trackH);
    ctx.fill();

    ctx.fillStyle = '#6DA888';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(trackX, trackY, Math.max(8, trackW * (xpPct / 100)), trackH, 4) : ctx.rect(trackX, trackY, Math.max(8, trackW * (xpPct / 100)), trackH);
    ctx.fill();

    // 5. 1.5s Animated RPG Score / Highlight Ticker Overlay (after Sim Matchday)
    if (this.ticker) {
      var prog = clamp(this.ticker.timer / this.ticker.dur, 0, 1);
      var alpha = prog < 0.15 ? prog / 0.15 : (prog > 0.85 ? (1 - prog) / 0.15 : 1);
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      var tw = Math.min(bw - 16, 360), th = 72;
      var tx = (w - tw) / 2, ty = by + (bh - th) / 2;
      ctx.fillStyle = 'rgba(15, 20, 18, 0.92)';
      ctx.strokeStyle = this.ticker.outcome === 'W' ? '#6DA888' : this.ticker.outcome === 'L' ? '#D4846A' : '#D6A449';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(tx, ty, tw, th, 10) : ctx.rect(tx, ty, tw, th);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F2EFE9';
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(this.ticker.score, w / 2, ty + 26);

      ctx.fillStyle = '#A6CDB2';
      ctx.font = '600 11px "Inter", sans-serif';
      ctx.fillText(this.ticker.headline, w / 2, ty + 48);

      if (this.ticker.sub) {
        ctx.fillStyle = '#98ABA2';
        ctx.font = '500 10px "Inter", sans-serif';
        ctx.fillText(this.ticker.sub, w / 2, ty + 62);
      }
      ctx.restore();
    }

    ctx.restore();
  };

  M.ClubhouseRenderer = ClubhouseRenderer;

  /* ========================================================================
     9. PHASE 20: ANIMATED COLORFUL RPG STADIUM OPENING HERO CANVAS
     ======================================================================== */
  function HomeHeroRenderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rafId = null;
    this.motes = [];
    for (var i = 0; i < 36; i++) {
      this.motes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.1 + Math.random() * 2.2,
        vy: -0.014 - Math.random() * 0.022,
        vx: (Math.random() - 0.5) * 0.012,
        hue: i % 3 === 0 ? '#FFE28A' : i % 3 === 1 ? '#5EEAD4' : '#C084FC',
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  HomeHeroRenderer.prototype.start = function () {
    if (this.rafId) return;
    var self = this;
    function loop(ts) {
      self._draw(ts / 1000);
      self.rafId = requestAnimationFrame(loop);
    }
    this.rafId = requestAnimationFrame(loop);
  };

  HomeHeroRenderer.prototype.stop = function () {
    if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
  };

  HomeHeroRenderer.prototype._draw = function (t) {
    var canvas = this.canvas;
    var ctx = this.ctx;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(320, Math.round(rect.width || 960));
    var h = Math.max(200, Math.round(rect.height || 260));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Elaborate Champions Night Sky (Deep Royal Indigo -> Electric Violet -> Magenta Horizon)
    var sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0B0F2E');
    sky.addColorStop(0.38, '#211955');
    sky.addColorStop(0.72, '#4A1D6E');
    sky.addColorStop(1, '#1B1442');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Vivid Aurora / Stadium Sunset Glow (Solar Gold + Magenta + Electric Cyan)
    var sun = ctx.createRadialGradient(w * 0.5, h * 0.62, 10, w * 0.5, h * 0.62, w * 0.52);
    sun.addColorStop(0, 'rgba(251, 191, 36, 0.52)');
    sun.addColorStop(0.36, 'rgba(236, 72, 153, 0.34)');
    sun.addColorStop(0.70, 'rgba(56, 189, 248, 0.24)');
    sun.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);

    // 2. Sweeping Colorful Stadium Floodlight Cones (Gold, Cyan, Magenta)
    var towers = [w * 0.14, w * 0.34, w * 0.66, w * 0.86];
    var beamCols = ['rgba(253, 224, 71, 0.30)', 'rgba(56, 189, 248, 0.30)', 'rgba(244, 114, 182, 0.28)', 'rgba(253, 224, 71, 0.30)'];
    towers.forEach(function (tx, idx) {
      var sway = Math.sin(t * 0.7 + idx * 1.4) * 16;
      var beam = ctx.createLinearGradient(tx, 16, tx + sway, h * 0.88);
      beam.addColorStop(0, beamCols[idx % beamCols.length]);
      beam.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(tx - 6, 18);
      ctx.lineTo(tx + 6, 18);
      ctx.lineTo(tx + 72 + sway, h);
      ctx.lineTo(tx - 72 + sway, h);
      ctx.closePath();
      ctx.fill();

      // Floodlight lamp cluster
      ctx.fillStyle = '#FFF6D6';
      ctx.beginPath();
      ctx.arc(tx, 18, 4.4, 0, Math.PI * 2);
      ctx.fill();
    });

    // 3. Iconic Grand Stadium Silhouette Arch & Tiered Bowl
    ctx.strokeStyle = 'rgba(246, 206, 110, 0.48)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(w * 0.06, h * 0.66);
    ctx.quadraticCurveTo(w * 0.5, h * 0.08, w * 0.94, h * 0.66);
    ctx.stroke();

    ctx.fillStyle = 'rgba(10, 20, 28, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.68);
    ctx.quadraticCurveTo(w * 0.5, h * 0.46, w, h * 0.68);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // 4. Lush Perspective Emerald Pitch Foreground with Glowing Chalk Lines
    var pitchTop = h * 0.68;
    var pitchGrad = ctx.createLinearGradient(0, pitchTop, 0, h);
    pitchGrad.addColorStop(0, '#14533C');
    pitchGrad.addColorStop(0.5, '#1D7352');
    pitchGrad.addColorStop(1, '#0F3E2D');
    ctx.fillStyle = pitchGrad;
    ctx.fillRect(0, pitchTop, w, h - pitchTop);

    // Perspective mowed turf stripes
    ctx.strokeStyle = 'rgba(167, 243, 208, 0.16)';
    ctx.lineWidth = 1.2;
    for (var i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * (w * 0.06), pitchTop);
      ctx.lineTo(w * 0.5 + i * (w * 0.14), h);
      ctx.stroke();
    }

    // Center circle & halfway line
    ctx.strokeStyle = 'rgba(255, 244, 210, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, pitchTop + 2);
    ctx.lineTo(w, pitchTop + 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(w * 0.5, pitchTop + (h - pitchTop) * 0.45, w * 0.14, (h - pitchTop) * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 5. Floating Luminous Embers & Magical RPG Sparks
    this.motes.forEach(function (m) {
      var my = ((m.y + t * m.vy) % 1 + 1) % 1;
      var mx = ((m.x + t * m.vx) % 1 + 1) % 1;
      var a = 0.35 + 0.45 * Math.sin(t * 2.6 + m.phase);
      ctx.globalAlpha = a;
      ctx.fillStyle = m.hue;
      ctx.beginPath();
      ctx.arc(mx * w, my * h, m.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.restore();
  };

  M.HomeHeroRenderer = HomeHeroRenderer;
})(window.Meadowline);
