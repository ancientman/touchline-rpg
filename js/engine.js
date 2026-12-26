/* ==========================================================================
   Meadowline — Phase 6 Kinematics & Physics Engine (MATH_MODEL.md Sec 2.2, 3.3, 6, 7)
   Continuous DRIBBLE carries, 5 Pass Types, Tackles/Interceptions/Blocks/Fouls,
   Channel Runs, Overlapping Fullbacks, and Defensive Block Compactness
   ========================================================================== */

window.Meadowline = window.Meadowline || {};

(function (M) {
  'use strict';

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function sigmoid(x) { return 1 / (1 + Math.exp(-x)); }

  function weightedPick(items, weightFn) {
    var total = 0;
    var weights = items.map(function (it) {
      var w = Math.max(0.01, weightFn(it));
      total += w;
      return w;
    });
    var r = Math.random() * total;
    for (var i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  function hasTrait(player, traitId) {
    return Array.isArray(player.traits) && player.traits.indexOf(traitId) !== -1;
  }

  M.simulateAIMatch = function (homeClub, awayClub) {
    var homeStr = (homeClub.cohesion + homeClub.discipline + homeClub.physicality) / 3 + 3.5;
    var awayStr = (awayClub.cohesion + awayClub.discipline + awayClub.physicality) / 3;
    var diff = (homeStr - awayStr) / 18;
    var homeLambda = clamp(1.32 + diff * 0.55 + (homeClub.identity === 'High-Press' ? 0.15 : 0), 0.45, 2.8);
    var awayLambda = clamp(1.12 - diff * 0.45 + (awayClub.identity === 'Possession' ? 0.12 : 0), 0.40, 2.6);

    function sampleGoals(lambda) {
      var g = 0;
      for (var i = 0; i < 6; i++) {
        if (Math.random() < lambda / 6) g += 1;
      }
      return g;
    }

    return { homeGoals: sampleGoals(homeLambda), awayGoals: sampleGoals(awayLambda) };
  };

  function MatchEngine(roster, opponent, homeTactics, homeFormation, homeSlotRoles, managerPerks, options) {
    var opts = options || {};
    this.opponent = opponent;
    this.homeFormation = homeFormation || '4-3-3';
    this.awayFormation = opponent.formation || '4-3-3';
    this.homeFormObj = M.FORMATIONS[this.homeFormation] || M.FORMATIONS['4-3-3'];
    this.awayFormObj = M.FORMATIONS[this.awayFormation] || M.FORMATIONS['4-3-3'];

    this.homeSlotRoles = Array.isArray(homeSlotRoles) && homeSlotRoles.length === 11
      ? homeSlotRoles.slice()
      : this.homeFormObj.slots.map(function (s) { return s.defaultTacticalRole || 'standard'; });
    this.managerPerks = Array.isArray(managerPerks) ? managerPerks.slice() : [];

    this.weather = M.WEATHER_TYPES[opts.weatherId] || M.WEATHER_TYPES.clear;
    this.difficulty = (M.DIFFICULTIES && M.DIFFICULTIES[opts.difficulty]) || (M.DIFFICULTIES ? M.DIFFICULTIES.balanced : { oppRatingDelta: -3, homeAttrMult: 1.04, drainMult: 0.85, injuryMult: 0.78, xpMult: 1.05, homeConvMult: 1.14, awayConvMult: 1.06 });
    this.setPiece = opts.setPiece || { routine: 'near-post', takerId: null };
    this.chemistryMap = opts.chemistryMap || {};
    this.isCupMatch = !!opts.isCupMatch;
    this.cupRoundName = opts.cupRoundName || '';
    this.strategy = Object.assign({ buildUpFocus: 'balanced', pressingTrigger: 'always', markingStyle: 'zonal' }, opts.strategy || {});
    this.matchPlans = opts.matchPlans || null;
    this.activeShout = null; // 'push-higher' | 'slow-tempo' | 'exploit-flanks' | 'drop-counter'
    this.counterSurgeTicks = 0; // Sec 8.2 Counter-Attack Surge (3 ticks)
    this.counterSurgeSide = null;
    this.plansFired = { protectLead: false, chaseLate: false, unlockLowBlock: false };

    this.homeTactics = Object.assign({}, homeTactics);
    this.awayBaseTactics = Object.assign({}, opponent.tactics);
    this.awayTactics = Object.assign({}, opponent.tactics);
    this.aiPosture = 'base';
    this.aiPostureLabel = opponent.identity;
    this.halftimeTalk = null;

    var starters = roster.filter(function (p) { return p.starter; }).map(function (p) {
      return Object.assign({}, p, {
        traits: (p.traits || []).slice(),
        injured: false, onPitch: true, subbedOff: false, fatigueWarned: false,
        matchStats: {
          minutes: 0, passes: 0, passAttempts: 0, tackles: 0,
          shots: 0, goals: 0, assists: 0, saves: 0, pressErrors: 0
        }
      });
    });

    starters.sort(function (a, b) {
      return (a.slotIndex >= 0 ? a.slotIndex : 99) - (b.slotIndex >= 0 ? b.slotIndex : 99);
    });
    starters.forEach(function (p, i) { p.slotIndex = i; });

    // Phase 10A: Matchday Bench registration (max 7 subs; Reserves remain rested off the matchday sheet)
    var benchPool = roster.filter(function (p) { return !p.starter && p.regStatus === 'bench'; });
    if (benchPool.length < 7) {
      roster.forEach(function (p) {
        if (!p.starter && benchPool.indexOf(p) === -1 && benchPool.length < 7) benchPool.push(p);
      });
    }
    var bench = benchPool.slice(0, 7).map(function (p) {
      return Object.assign({}, p, {
        traits: (p.traits || []).slice(),
        injured: (p.injuredWeeks || 0) > 0,
        onPitch: false, subbedOff: false, fatigueWarned: false,
        matchStats: {
          minutes: 0, passes: 0, passAttempts: 0, tackles: 0,
          shots: 0, goals: 0, assists: 0, saves: 0, pressErrors: 0
        }
      });
    });

    this.homeOnPitch = starters;
    this.homeBench = bench;
    this.homeSubbedOff = [];
    this.awayOnPitch = M.buildOpponentSquad(opponent, opts.difficulty || 'balanced');

    this.minute = 0;
    this.finished = false;
    this.subsUsed = 0;
    this.maxSubs = 5;

    // Continuous Kinematic State (MATH_MODEL.md Sec 2.2)
    this.possession = 'home';
    this.zone = 2;
    this.lane = 1;
    this.ballCarrierId = this.homeOnPitch[5].id;
    this.ballState = 'DRIBBLE'; // 'DRIBBLE' | 'PASS_FLIGHT' | 'LOOSE'
    this.dribbleTicks = 0;
    this.dribbleTarget = { x: 0.55, y: 0.50 };
    this.throughBallBonusXg = 0;
    this.shortBuildupSpaceBonus = 0; // +12% space opened in z=2 after GK short buildup (Sec 9.2)

    this.score = { home: 0, away: 0 };
    this.stats = {
      possTicks: { home: 1, away: 1 },
      shots: { home: 0, away: 0 },
      shotsOnTarget: { home: 0, away: 0 },
      xg: { home: 0, away: 0 },
      passes: { home: 0, away: 0 },
      passAttempts: { home: 0, away: 0 },
      pressTurnovers: { home: 0, away: 0 },
      injuries: { home: 0, away: 0 },
      setPieces: { home: 0 },
      dribblesWon: { home: 0, away: 0 },
      fouls: { home: 0, away: 0 },
      blocks: { home: 0, away: 0 }
    };

    this.telemetry = {
      posSamples: {},
      passPairs: {},
      touches: {},
      xgTimeline: [{ minute: 0, homeXg: 0, awayXg: 0, goalSide: null }]
    };

    this.logs = [];
    var prefix = this.isCupMatch ? ('touchline-RPG Cup (' + this.cupRoundName + '): ') : '';
    this.addLog(
      0,
      prefix + 'Kickoff (' + this.homeFormation + ', ' + this.weather.name + ') vs ' + opponent.name +
      ' (' + opponent.identity + ' · ' + this.awayFormation + ').',
      'info'
    );
  }

  MatchEngine.prototype.recordPositions = function (posMap) {
    var self = this;
    this.homeOnPitch.forEach(function (p) {
      var sample = posMap && posMap[p.id];
      var slot = self.getSlotForPlayer(p, 'home');
      var x = sample ? sample.x : slot.x;
      var y = sample ? sample.y : slot.y;
      if (!self.telemetry.posSamples[p.id]) {
        self.telemetry.posSamples[p.id] = { sumX: 0, sumY: 0, count: 0, name: p.name, number: p.number, pos: p.pos };
      }
      var rec = self.telemetry.posSamples[p.id];
      rec.sumX += x;
      rec.sumY += y;
      rec.count += 1;
    });
  };

  MatchEngine.prototype.hasPerk = function (perkId) { return this.managerPerks.indexOf(perkId) !== -1; };
  MatchEngine.prototype.addLog = function (min, text, type) { this.logs.unshift({ minute: min, text: text, type: type || 'info' }); };
  MatchEngine.prototype.updateHomeTactics = function (newTactics) { this.homeTactics = Object.assign({}, newTactics); };

  MatchEngine.prototype.updateHomeStrategy = function (newStrategy) {
    this.strategy = Object.assign(this.strategy, newStrategy || {});
  };

  MatchEngine.prototype.applyTouchlineShout = function (shoutId) {
    var sh = M.TOUCHLINE_SHOUTS.find(function (s) { return s.id === shoutId; });
    if (!sh) return;
    this.activeShout = shoutId;
    this.addLog(this.minute, 'Touchline Shout — ' + sh.name + ': ' + sh.desc, 'sub');
  };

  MatchEngine.prototype.applyHalftimeTalk = function (talkId) {
    if (this.halftimeTalk) return;
    var talkObj = M.HALFTIME_TALKS.find(function (t) { return t.id === talkId; });
    if (!talkObj) return;
    this.halftimeTalk = talkId;
    var maestroNote = this.hasPerk('halftime-maestro') ? ' (Boosted by Locker Room Maestro!)' : '';
    this.addLog(45, 'Half-Time Team Talk — ' + talkObj.name + ': ' + talkObj.badge + maestroNote, 'sub');
  };

  MatchEngine.prototype.getSlotForPlayer = function (player, side) {
    var form = side === 'home' ? this.homeFormObj : this.awayFormObj;
    return form.slots[clamp(player.slotIndex || 0, 0, 10)];
  };

  MatchEngine.prototype.getTacticalRole = function (player, side) {
    var idx = clamp(player.slotIndex || 0, 0, 10);
    var roleId = side === 'home'
      ? (this.homeSlotRoles[idx] || 'standard')
      : (this.awayFormObj.slots[idx].defaultTacticalRole || 'standard');
    return M.SLOT_ROLES[roleId] || M.SLOT_ROLES.standard;
  };

  MatchEngine.prototype.teamHasRole = function (side, roleId) {
    var self = this;
    return this.getTeamLineup(side).some(function (p) {
      return !p.injured && self.getTacticalRole(p, side).id === roleId;
    });
  };

  MatchEngine.prototype.getPlayerFit = function (player, side) {
    var slot = this.getSlotForPlayer(player, side);
    return M.getPositionalFit(player.pos, slot.role, side === 'home' ? this.managerPerks : []);
  };

  MatchEngine.prototype.getChemistryBonus = function (player) {
    var links = M.FORMATION_LINKS[this.homeFormation] || [];
    var idx = player.slotIndex;
    var sum = 0;
    var self = this;
    links.forEach(function (pair) {
      var otherSlot = pair[0] === idx ? pair[1] : (pair[1] === idx ? pair[0] : -1);
      if (otherSlot === -1) return;
      var mate = self.homeOnPitch.find(function (x) { return x.slotIndex === otherSlot; });
      if (!mate) return;
      var level = self.chemistryMap[M.chemKey(player.id, mate.id)] || 0;
      sum += Math.min(5, level);
    });
    return clamp(sum * 0.005, 0, 0.06);
  };

  // Derived Dribbling attribute (compatible with existing save schema)
  MatchEngine.prototype.getBaseAttr = function (player, attr) {
    if (attr === 'dribbling') {
      return player.dribbling || Math.round((player.pace || 65) * 0.45 + (player.passing || 65) * 0.35 + (player.composure || 65) * 0.20);
    }
    return player[attr] || 60;
  };

  MatchEngine.prototype.getEffectiveAttr = function (player, attr, oppPressing, side) {
    var isHome = (side || 'home') === 'home';
    var fitRatio = clamp(player.fitness / 100, 0.15, 1);
    var fitnessScale = 0.55 + 0.45 * fitRatio; // MATH_MODEL Sec 1.2
    var posFit = this.getPlayerFit(player, side || 'home').mult;
    var baseVal = this.getBaseAttr(player, attr);
    if (isHome && attr === 'composure' && this.hasPerk('squad-harmony')) baseVal += 4;

    var val = baseVal * fitnessScale * posFit;
    if (isHome && this.difficulty && this.difficulty.homeAttrMult) {
      val *= this.difficulty.homeAttrMult;
    }

    if (isHome && (attr === 'passing' || attr === 'composure')) {
      val *= (1 + this.getChemistryBonus(player));
      // Phase 7: Squad Morale modifier (low morale < 55 applies subtle composure/cohesion penalty)
      var morale = typeof player.morale === 'number' ? player.morale : 80;
      if (morale < 55) {
        val *= (1 - ((55 - morale) / 55) * 0.10);
      } else if (morale >= 82) {
        val *= 1.03;
      }
    }

    if (attr === 'passing') {
      var teamTact = this.getTeamTactics(side || 'home');
      if (teamTact.tempo >= 60) val *= this.weather.longPassMult;
    }

    var tRole = this.getTacticalRole(player, side || 'home').id;
    if (tRole === 'ball-playing-def' && attr === 'passing') val *= 1.10;
    else if (tRole === 'inverted-fb' && (attr === 'passing' || attr === 'composure')) val *= 1.07;
    else if (tRole === 'anchor-mid' && attr === 'defending') val *= 1.10;
    else if (tRole === 'box-to-box' && (attr === 'pace' || attr === 'defending' || attr === 'dribbling')) val *= 1.06;
    else if (tRole === 'box-to-box' && attr === 'finishing') val *= 1.05;
    else if (tRole === 'adv-playmaker' && (attr === 'passing' || attr === 'dribbling')) val *= 1.12;
    else if (tRole === 'inside-fwd' && (attr === 'finishing' || attr === 'dribbling')) val *= 1.10;

    if (isHome && attr === 'passing' && this.hasPerk('opp-report')) val *= 1.04;

    if (attr === 'finishing' && hasTrait(player, 'clinical')) val *= 1.15;
    if (attr === 'passing' && hasTrait(player, 'playmaker')) val *= 1.10;
    if (attr === 'defending' && hasTrait(player, 'sweeper')) val *= 1.10;

    var talkBoost = this.hasPerk('halftime-maestro') ? 1.4 : 1.0;
    if (isHome && this.minute > 45 && this.halftimeTalk) {
      if (this.halftimeTalk === 'tactical-adjust' && attr === 'passing') val *= (1 + 0.08 * talkBoost);
      if (this.halftimeTalk === 'fire-up' && attr === 'finishing') val *= (1 + 0.10 * talkBoost);
    }

    if (oppPressing > 45 && (attr === 'passing' || attr === 'finishing' || attr === 'pace' || attr === 'dribbling')) {
      var effComp = (player.composure || 65) + (isHome && this.hasPerk('squad-harmony') ? 4 : 0);
      if (isHome) effComp *= (1 + this.getChemistryBonus(player));
      if (tRole === 'inverted-fb') effComp *= 1.07;
      if (isHome && this.minute > 45 && this.halftimeTalk === 'tactical-adjust') effComp *= (1 + 0.10 * talkBoost);
      var pressIntensity = (oppPressing - 45) / 55;
      var composureGap = Math.max(0, (78 - effComp) / 78);
      var penalty = pressIntensity * composureGap * 0.34;
      if (hasTrait(player, 'press-resistant')) penalty *= 0.5;
      val *= (1 - penalty);
    }

    if (player.injured) val *= 0.45;
    return Math.max(10, val);
  };

  MatchEngine.prototype.getTeamLineup = function (side) {
    return side === 'home' ? this.homeOnPitch : this.awayOnPitch;
  };

  MatchEngine.prototype.getTeamRatings = function (side) {
    if (side === 'away') {
      return { cohesion: this.opponent.cohesion, physicality: this.opponent.physicality, discipline: this.opponent.discipline };
    }
    var homeClub = M.CLUBS[0];
    return { cohesion: homeClub.cohesion || 76, physicality: homeClub.physicality || 75, discipline: homeClub.discipline || 76 };
  };

  MatchEngine.prototype.getTeamTactics = function (side) {
    if (side === 'away') return this.awayTactics;
    var t = Object.assign({}, this.homeTactics);
    if (this.minute > 45 && this.halftimeTalk) {
      var talkBoost = this.hasPerk('halftime-maestro') ? 1.4 : 1.0;
      var tradeScale = this.hasPerk('halftime-maestro') ? 0.5 : 1.0;
      if (this.halftimeTalk === 'fire-up') t.pressing = clamp(Math.round(t.pressing + 14 * talkBoost), 10, 98);
      else if (this.halftimeTalk === 'pace-yourselves') t.pressing = clamp(Math.round(t.pressing - 8 * tradeScale), 10, 95);
    }
    if (this.activeShout === 'push-higher') {
      t.defensiveLine = clamp(t.defensiveLine + 12, 10, 96);
      t.mentality = clamp(t.mentality + 10, 10, 96);
    } else if (this.activeShout === 'slow-tempo') {
      t.tempo = clamp(t.tempo - 14, 12, 95);
    } else if (this.activeShout === 'drop-counter') {
      t.defensiveLine = clamp(t.defensiveLine - 16, 15, 85);
      t.mentality = clamp(t.mentality - 12, 15, 85);
      t.tempo = clamp(t.tempo + 12, 20, 95);
    }
    return t;
  };

  // Phase 9 Reactive AI + Chameleon Tactician (t = 30' & t = 60')
  MatchEngine.prototype._evaluateReactiveAI = function () {
    // Chameleon Tactician adapts at 30' and 60' based on user buildup focus & tempo
    if (this.opponent.aiArchetype === 'Chameleon Tactician' && (this.minute === 30 || this.minute === 60)) {
      if (this.homeTactics.tempo >= 65) {
        this.awayTactics.defensiveLine = clamp(this.awayTactics.defensiveLine - 12, 28, 70);
        this.aiPostureLabel = 'Chameleon (Deep Counter)';
        this.addLog(this.minute, 'Chameleon AI: ' + this.opponent.name + ' drops their line to neutralize your direct tempo!', 'press');
      } else {
        this.awayTactics.pressing = clamp(this.awayTactics.pressing + 12, 50, 88);
        this.aiPostureLabel = 'Chameleon (High Trap)';
        this.addLog(this.minute, 'Chameleon AI: ' + this.opponent.name + ' steps up their press to disrupt your buildup!', 'press');
      }
      return;
    }

    var diff = this.score.away - this.score.home;
    var b = this.awayBaseTactics;
    var nextPosture = 'base';
    if (this.minute >= 62 && diff < 0) nextPosture = 'chasing';
    else if (this.minute >= 65 && diff > 0) nextPosture = 'protecting';
    else if (this.minute >= 35 && diff <= -2) nextPosture = 'all-out';

    if (nextPosture === this.aiPosture) return;
    this.aiPosture = nextPosture;

    if (nextPosture === 'chasing') {
      this.awayTactics = {
        mentality: clamp(b.mentality + 18, 20, 95), pressing: clamp(b.pressing + 12, 20, 95),
        tempo: clamp(b.tempo + 14, 20, 95), defensiveLine: clamp(b.defensiveLine + 16, 20, 92)
      };
      this.aiPostureLabel = 'Chasing Equalizer';
      this.addLog(this.minute, 'AI Tactical Shift: ' + this.opponent.name + ' pushes their defensive line high and ups the tempo, chasing a late goal!', 'press');
    } else if (nextPosture === 'protecting') {
      this.awayTactics = {
        mentality: clamp(b.mentality - 20, 15, 80), pressing: clamp(b.pressing - 16, 15, 80),
        tempo: clamp(b.tempo - 12, 18, 80), defensiveLine: clamp(b.defensiveLine - 20, 16, 75)
      };
      this.aiPostureLabel = 'Protecting Lead (Low Block)';
      this.addLog(this.minute, 'AI Tactical Shift: ' + this.opponent.name + ' drops into a compact low block to protect their lead.', 'press');
    } else if (nextPosture === 'all-out') {
      this.awayTactics = {
        mentality: clamp(b.mentality + 14, 20, 95), pressing: clamp(b.pressing + 14, 20, 95),
        tempo: clamp(b.tempo + 12, 20, 95), defensiveLine: clamp(b.defensiveLine + 12, 20, 90)
      };
      this.aiPostureLabel = 'Aggressive Press';
      this.addLog(this.minute, 'AI Tactical Shift: Trailing by two, ' + this.opponent.name + ' commits numbers forward and steps up their press.', 'press');
    } else {
      this.awayTactics = Object.assign({}, b);
      this.aiPostureLabel = this.opponent.identity;
      this.addLog(this.minute, 'AI Tactical Shift: ' + this.opponent.name + ' settles back into their ' + this.opponent.identity + ' shape.', 'info');
    }
  };

  MatchEngine.prototype.makeSubstitution = function (outId, inId) {
    if (this.subsUsed >= this.maxSubs) return { ok: false, reason: 'No substitutions remaining.' };
    var outIdx = this.homeOnPitch.findIndex(function (p) { return p.id === outId; });
    var inIdx = this.homeBench.findIndex(function (p) { return p.id === inId; });
    if (outIdx === -1 || inIdx === -1) return { ok: false, reason: 'Invalid substitution selection.' };

    var outP = this.homeOnPitch[outIdx];
    var inP = this.homeBench[inIdx];
    if (inP.injured || (inP.injuredWeeks || 0) > 0) return { ok: false, reason: inP.name + ' is injured and unavailable.' };

    inP.slotIndex = outP.slotIndex;
    inP.onPitch = true;
    outP.onPitch = false;
    outP.subbedOff = true;

    this.homeOnPitch[outIdx] = inP;
    this.homeBench.splice(inIdx, 1);
    this.homeSubbedOff.push(outP);
    this.subsUsed += 1;

    if (this.ballCarrierId === outP.id) this.ballCarrierId = inP.id;

    var slot = this.getSlotForPlayer(inP, 'home');
    var fit = this.getPlayerFit(inP, 'home');
    this.addLog(
      this.minute,
      'Substitution: ' + inP.name + ' (' + Math.round(inP.fitness) + '% fit · ' + slot.label + ' ' + fit.pct + '%) replaces ' +
      outP.name + (outP.injured ? ' (injured).' : ' (' + Math.round(outP.fitness) + '% fit).'),
      'sub'
    );
    return { ok: true, outPlayer: outP, inPlayer: inP };
  };

  MatchEngine.prototype.pickPlayerForZone = function (side, zone, excludeId) {
    var self = this;
    var lineup = this.getTeamLineup(side);
    var relZone = side === 'home' ? zone : (4 - zone);
    return weightedPick(lineup, function (p) {
      if (p.id === excludeId) return 0.001;
      var role = self.getSlotForPlayer(p, side).role;
      var base = 1;
      if (relZone === 0) base = role === 'GK' ? 5 : role === 'DEF' ? 4 : 0.6;
      else if (relZone === 1) base = role === 'DEF' ? 5 : role === 'MID' ? 3 : role === 'GK' ? 1.2 : 0.5;
      else if (relZone === 2) base = role === 'MID' ? 6 : role === 'DEF' ? 2.2 : role === 'FWD' ? 2.2 : 0.1;
      else if (relZone === 3) base = role === 'FWD' ? 5.5 : role === 'MID' ? 4 : role === 'DEF' ? 1.1 : 0.05;
      else base = role === 'FWD' ? 7 : role === 'MID' ? 2.8 : role === 'DEF' ? 0.5 : 0.02;
      return base * (p.injured ? 0.4 : 1);
    });
  };

  // Select among the 5 Pass Types (MATH_MODEL.md Sec 6.1)
  MatchEngine.prototype._choosePassType = function (carrier, receiver, attSide, attTactics, defTactics, relZone) {
    var slotA = this.getSlotForPlayer(carrier, attSide);
    var slotB = this.getSlotForPlayer(receiver, attSide);
    var distNorm = Math.hypot(slotB.x - slotA.x, slotB.y - slotA.y);
    var distMeters = distNorm * 105; // ~105m pitch length
    var isWideAtt = relZone >= 3 && (this.lane === 0 || this.lane === 2);

    if (isWideAtt && Math.random() < 0.58) {
      return {
        type: 'cross',
        label: Math.random() < 0.45 ? 'Cutback' : 'Cross',
        distPen: 0.09,
        lofted: true,
        arcHeight: 0.34,
        xgBonus: 0.06
      };
    }
    if (attTactics.tempo > 70 && defTactics.defensiveLine > 65 && relZone <= 2 && Math.random() < 0.42) {
      return {
        type: 'lofted',
        label: 'Lofted Over-the-Top',
        distPen: 0.12,
        lofted: true,
        arcHeight: 0.62,
        xgBonus: 0.08
      };
    }
    if (defTactics.defensiveLine >= 60 && relZone >= 2 && Math.random() < 0.30) {
      return {
        type: 'through',
        label: 'Through Ball',
        distPen: 0.14,
        lofted: false,
        arcHeight: 0.0,
        xgBonus: 0.12
      };
    }
    if (distMeters > 28) {
      return {
        type: 'switch',
        label: 'Progressive Switch',
        distPen: 0.14,
        lofted: true,
        arcHeight: 0.32,
        xgBonus: 0.02
      };
    }
    return {
      type: 'short',
      label: 'Short Combination',
      distPen: 0.02,
      lofted: false,
      arcHeight: 0.0,
      xgBonus: 0
    };
  };

  MatchEngine.prototype._resolveHomeSetPiece = function (visualEvents) {
    var self = this;
    var taker = this.homeOnPitch.find(function (p) { return p.id === self.setPiece.takerId && !p.injured; });
    if (!taker) taker = this.homeOnPitch.slice().sort(function (a, b) { return b.passing - a.passing; })[0];
    var routine = M.SET_PIECE_ROUTINES[this.setPiece.routine] || M.SET_PIECE_ROUTINES['near-post'];
    this.stats.setPieces.home += 1;

    var target = this.pickPlayerForZone('home', routine.id === 'cutback' ? 3 : 4, taker.id);
    var keeper = this.awayOnPitch[0];
    var takerPass = this.getEffectiveAttr(taker, 'passing', 30, 'home');
    var targetFin = this.getEffectiveAttr(target, 'finishing', 30, 'home');
    var effGk = this.getEffectiveAttr(keeper, 'defending', 0, 'away');

    this.stats.passAttempts.home += 1;
    this.stats.passes.home += 1;
    taker.matchStats.passAttempts += 1;
    taker.matchStats.passes += 1;
    var pairKey = M.chemKey(taker.id, target.id);
    this.telemetry.passPairs[pairKey] = (this.telemetry.passPairs[pairKey] || 0) + 1;
    this.telemetry.touches[taker.id] = (this.telemetry.touches[taker.id] || 0) + 1;
    this.telemetry.touches[target.id] = (this.telemetry.touches[target.id] || 0) + 1;

    visualEvents.push({
      type: 'pass', passType: routine.id === 'near-post' ? 'cross' : 'short',
      arcHeight: routine.id === 'near-post' ? 0.42 : 0.0,
      fromId: taker.id, toId: target.id, team: 'home'
    });

    if (routine.id === 'short-corner' && Math.random() < 0.48) {
      this.zone = 3;
      this.ballCarrierId = target.id;
      this.addLog(this.minute, 'Set Piece (' + routine.name + '): ' + taker.name + ' works it short to ' + target.name + ' to sustain pressure.', 'info');
      return null;
    }

    var baseXg = routine.id === 'near-post' ? 0.24 : (routine.id === 'cutback' ? 0.19 : 0.17);
    var xg = clamp(baseXg + (takerPass - 70) * 0.002 + (targetFin - effGk) * 0.0035, 0.06, 0.52);
    this.stats.shots.home += 1;
    this.stats.xg.home += xg;
    target.matchStats.shots += 1;

    var onTargetProb = clamp(0.46 + (routine.id === 'cutback' ? 0.10 : 0) + (targetFin - 65) * 0.007, 0.28, 0.85);
    if (Math.random() < onTargetProb) {
      this.stats.shotsOnTarget.home += 1;
      if (Math.random() < clamp(xg * 1.10, 0.06, 0.58)) {
        this.score.home += 1;
        target.matchStats.goals += 1;
        if (taker.id !== target.id) taker.matchStats.assists += 1;
        visualEvents.push({ type: 'goal', fromId: target.id, toId: keeper.id, team: 'home' });
        this.addLog(this.minute, 'GOAL! Set Piece (' + routine.name + ') — ' + taker.name + ' finds ' + target.name + ' (' + this.score.home + '–' + this.score.away + ')!', 'goal');
        this.possession = 'away'; this.zone = 2; this.lane = 1;
        this.ballCarrierId = this.awayOnPitch[9].id;
        return 'home';
      } else {
        visualEvents.push({ type: 'save', fromId: target.id, toId: keeper.id, team: 'home' });
        this.addLog(this.minute, 'Set Piece (' + routine.name + '): ' + taker.name + ' picks out ' + target.name + ', denied by ' + keeper.name + '.', 'info');
        this.possession = 'away'; this.zone = 4; this.ballCarrierId = keeper.id;
        return null;
      }
    } else {
      visualEvents.push({ type: 'shot', fromId: target.id, toId: keeper.id, team: 'home' });
      this.possession = 'away'; this.zone = 4; this.ballCarrierId = keeper.id;
      return null;
    }
  };

  // MATH_MODEL Section 10.1: Conditional Match Plans (evaluated every 5 mins in Director Mode)
  MatchEngine.prototype.evaluateConditionalPlans = function () {
    if (!this.matchPlans || this.minute % 5 !== 0 || this.minute < 5) return;
    var diff = this.score.home - this.score.away;

    // 1. Leading after 65': drop Line -20, Tempo -15, Mentality -15 & Slow Tempo shout
    if (this.matchPlans.protectLead && !this.plansFired.protectLead && diff > 0 && this.minute >= 65) {
      this.plansFired.protectLead = true;
      this.homeTactics.defensiveLine = clamp(this.homeTactics.defensiveLine - 20, 15, 90);
      this.homeTactics.tempo = clamp(this.homeTactics.tempo - 15, 15, 90);
      this.homeTactics.mentality = clamp(this.homeTactics.mentality - 15, 15, 90);
      this.applyTouchlineShout('slow-tempo');
      this.addLog(this.minute, 'Match Plan Triggered: Protecting lead — dropped line & slowed tempo.', 'sub');
    }

    // 2. Trailing after 60': Mentality +25, Line +18, Pressing +15 & Push Higher shout
    if (this.matchPlans.chaseLate && !this.plansFired.chaseLate && diff < 0 && this.minute >= 60) {
      this.plansFired.chaseLate = true;
      this.homeTactics.mentality = clamp(this.homeTactics.mentality + 25, 20, 95);
      this.homeTactics.defensiveLine = clamp(this.homeTactics.defensiveLine + 18, 20, 95);
      this.homeTactics.pressing = clamp(this.homeTactics.pressing + 15, 20, 95);
      this.applyTouchlineShout('push-higher');
      this.addLog(this.minute, 'Match Plan Triggered: Chasing late goal — pushed line & mentality high!', 'sub');
    }

    // 3. Drawing after 75' vs Low Block: switch BuildUpFocus to Flanks
    if (!this.plansFired.unlockLowBlock && diff === 0 && this.minute >= 75 && this.awayTactics.defensiveLine < 38) {
      this.plansFired.unlockLowBlock = true;
      this.strategy.buildUpFocus = 'left';
      this.applyTouchlineShout('exploit-flanks');
    }

    // 4. Auto-Sub fatigued or injured outfielders (t >= 55, max 5 subs)
    if (this.matchPlans.autoSubFatigue && this.minute >= 55 && this.subsUsed < this.maxSubs) {
      var self = this;
      var tired = this.homeOnPitch.filter(function (p) {
        if (p.pos === 'GK' || p.slotIndex === 0) return false;
        var thresh = p.injuryProneness >= 48 ? 60 : 54;
        return p.injured || p.fitness < thresh;
      }).sort(function (a, b) { return a.fitness - b.fitness; });

      if (tired.length > 0 && this.homeBench.length > 0) {
        var outP = tired[0];
        var slotRole = this.getSlotForPlayer(outP, 'home').role;
        var candidates = this.homeBench.filter(function (b) {
          return !b.injured && (b.injuredWeeks || 0) === 0 && M.getPositionalFit(b.pos, slotRole, self.managerPerks).mult >= 0.85;
        }).sort(function (a, b) { return b.fitness - a.fitness; });
        if (candidates.length > 0) {
          this.makeSubstitution(outP.id, candidates[0].id);
        }
      }
    }
  };

  // Headless 90-minute simulation for Director Mode (<20ms)
  MatchEngine.prototype.simulateHeadless = function () {
    while (!this.finished) {
      var res = this.stepMinute();
      this.evaluateConditionalPlans();
      this.recordPositions(null);
      if (res.halftime && !this.halftimeTalk) {
        var diff = this.score.home - this.score.away;
        this.applyHalftimeTalk(diff < 0 ? 'fire-up' : diff > 0 ? 'pace-yourselves' : 'tactical-adjust');
      }
    }
  };

  MatchEngine.prototype.stepMinute = function () {
    if (this.finished) return { visualEvents: [], injuryTriggered: false, halftime: false, fulltime: true };

    this.minute += 1;
    this._evaluateReactiveAI();

    var visualEvents = [];
    var injuryTriggered = false;
    var minuteGoalSide = null;
    var self = this;

    var homeEffTactics = this.getTeamTactics('home');
    var talkBoost = this.hasPerk('halftime-maestro') ? 1.4 : 1.0;
    var tradeScale = this.hasPerk('halftime-maestro') ? 0.5 : 1.0;

    // 1. Per-minute fitness drain & injury probability
    function checkInjury(p, extraMult) {
      if (p.injured) return false;
      var physFactor = 0.55 + (self.opponent.physicality / 100) * 1.2;
      var proneFactor = 0.45 + (p.injuryProneness / 100) * 1.3;
      var ironmanMult = hasTrait(p, 'ironman') ? 0.50 : 1.0;
      var paceTalkShield = (self.minute > 45 && self.halftimeTalk === 'pace-yourselves') ? Math.max(0.55, 1 - 0.25 * talkBoost) : 1.0;
      var injProb;
      if (p.fitness >= 55) {
        injProb = 0.0001 * physFactor * proneFactor * ironmanMult * paceTalkShield;
      } else {
        var deficit = (55 - p.fitness) / 55;
        var redZonePerk = self.hasPerk('redzone-shield') ? 0.85 : 1.0;
        injProb = (0.0005 + Math.pow(deficit, 2.2) * 0.052) * physFactor * proneFactor * ironmanMult * redZonePerk * paceTalkShield;
      }
      injProb *= (extraMult || 1.0) * (self.difficulty ? self.difficulty.injuryMult : 0.78);
      if (Math.random() < injProb) {
        p.injured = true;
        p.injuredWeeks = 1 + (Math.random() < 0.35 ? 1 : 0);
        self.stats.injuries.home += 1;
        injuryTriggered = true;
        self.addLog(self.minute, 'INJURY: ' + p.name + ' pulls up after a heavy challenge (' + Math.round(p.fitness) + '% fitness, out ' + p.injuredWeeks + 'w)!', 'injury');
        return true;
      }
      return false;
    }

    if (this.counterSurgeTicks > 0) this.counterSurgeTicks -= 1;

    var talkDrain = 1.0;
    if (this.minute > 45 && this.halftimeTalk === 'fire-up') talkDrain = 1 + 0.18 * tradeScale;
    else if (this.minute > 45 && this.halftimeTalk === 'pace-yourselves') talkDrain = Math.max(0.55, 1 - 0.25 * talkBoost);
    if (this.activeShout === 'slow-tempo') talkDrain *= 0.88;
    else if (this.activeShout === 'push-higher') talkDrain *= 1.08;

    this.homeOnPitch.forEach(function (p) {
      p.matchStats.minutes += 1;
      var slotRole = self.getSlotForPlayer(p, 'home').role;
      var tRole = self.getTacticalRole(p, 'home').id;
      var posMult = slotRole === 'GK' ? 0.14 : slotRole === 'DEF' ? 0.36 : slotRole === 'MID' ? 0.48 : 0.44;
      var tacticEffort = 0.68 + (homeEffTactics.pressing / 100) * 0.46 + (homeEffTactics.tempo / 100) * 0.28;
      var oppWear = 0.85 + (self.opponent.physicality / 100) * 0.3;
      var stamResist = 1.28 - (p.stamina / 100) * 0.52;
      var engineMult = hasTrait(p, 'engine') ? 0.78 : 1.0;
      var roleDrain = (tRole === 'box-to-box' || tRole === 'pressing-fwd') ? 1.06 : 1.0;

      var drain = posMult * tacticEffort * oppWear * stamResist * engineMult * roleDrain * talkDrain * self.weather.drainMult * (self.difficulty ? self.difficulty.drainMult : 0.85);
      p.fitness = clamp(p.fitness - drain, 12, 100);

      if (p.fitness < 55 && !p.fatigueWarned && !p.injured) {
        p.fatigueWarned = true;
        self.addLog(self.minute, p.name + ' drops below 55% fitness — elevated injury risk (' + self.weather.name + ').', 'press');
      }
      checkInjury(p, 1.0);
    });

    var homePhysWear = 0.90 + (this.getTeamRatings('home').physicality / 100) * 0.24;
    this.awayOnPitch.forEach(function (p) {
      var posMult = p.pos === 'GK' ? 0.14 : p.pos === 'DEF' ? 0.36 : p.pos === 'MID' ? 0.47 : 0.43;
      var tacticEffort = 0.68 + (self.awayTactics.pressing / 100) * 0.46 + (self.awayTactics.tempo / 100) * 0.26;
      var stamResist = 1.26 - (p.stamina / 100) * 0.48;
      var gegenLate = (self.opponent.aiArchetype === 'Gegenpresser' && self.minute > 65) ? 1.20 : 1.0;
      p.fitness = clamp(p.fitness - posMult * tacticEffort * homePhysWear * stamResist * self.weather.drainMult * gegenLate, 18, 100);
    });

    // 2. Two kinematic micro-phases per minute (DRIBBLE / PASS / TACKLE / INTERCEPTION / SHOT / BLOCK)
    for (var step = 0; step < 2; step++) {
      var attSide = this.possession;
      var defSide = attSide === 'home' ? 'away' : 'home';
      var attTactics = this.getTeamTactics(attSide);
      var defTactics = this.getTeamTactics(defSide);
      var defRatings = this.getTeamRatings(defSide);

      this.stats.possTicks[attSide] += 1;

      var carrier = this.getTeamLineup(attSide).find(function (p) { return p.id === self.ballCarrierId; }) ||
        this.pickPlayerForZone(attSide, this.zone, null);
      this.ballCarrierId = carrier.id;
      if (attSide === 'home') {
        this.telemetry.touches[carrier.id] = (this.telemetry.touches[carrier.id] || 0) + 1;
      }

      var relZone = attSide === 'home' ? this.zone : (4 - this.zone);
      var defender = this.pickPlayerForZone(defSide, this.zone, null);
      var carrierRole = this.getTacticalRole(carrier, attSide).id;
      var defRole = this.getTacticalRole(defender, defSide).id;

      // Home Set-Piece trigger in final third
      if (attSide === 'home' && relZone >= 3 && Math.random() < 0.10) {
        var spGoal = this._resolveHomeSetPiece(visualEvents);
        if (spGoal) minuteGoalSide = spGoal;
        break;
      }

      // Low-Composure defensive clearance under high box pressure (MATH_MODEL Sec 6.2)
      if (relZone === 0 && defTactics.pressing >= 68 && carrier.composure < 68 && Math.random() < 0.28) {
        this.zone = 2;
        this.possession = defSide;
        var clearReceiver = this.pickPlayerForZone(defSide, 2, null);
        this.ballCarrierId = clearReceiver.id;
        this.ballState = 'PASS_FLIGHT';
        visualEvents.push({
          type: 'pass', passType: 'lofted', arcHeight: 0.65,
          fromId: carrier.id, toId: clearReceiver.id, team: attSide
        });
        if (Math.random() < 0.45) {
          this.addLog(this.minute, carrier.name + ' hacks a hurried lofted clearance upfield under box pressure.', 'press');
        }
        continue;
      }

      // Effective attributes scaled to 1..20 for MATH_MODEL logistic sigmoids
      var cDrib20 = this.getEffectiveAttr(carrier, 'dribbling', defTactics.pressing, attSide) / 5;
      var cPace20 = this.getEffectiveAttr(carrier, 'pace', defTactics.pressing, attSide) / 5;
      var cPass20 = this.getEffectiveAttr(carrier, 'passing', defTactics.pressing, attSide) / 5;
      var cComp20 = this.getEffectiveAttr(carrier, 'composure', 0, attSide) / 5;
      var dDef20 = this.getEffectiveAttr(defender, 'defending', 0, defSide) / 5;
      var dPace20 = this.getEffectiveAttr(defender, 'pace', 0, defSide) / 5;

      // Pressing penalty (MATH_MODEL Sec 3.1)
      var deltaPress = Math.max(0, 12 * (defTactics.pressing / 100) - cComp20) * 0.03;
      if (hasTrait(carrier, 'press-resistant') || (attSide === 'home' && this.getChemistryBonus(carrier) > 0.02)) {
        deltaPress *= 0.75;
      }

      // --- B0. DYNAMIC SHORT VS. LONG GK DISTRIBUTION (MATH_MODEL Sec 9.2) ---
      if (carrier.pos === 'GK' || carrier.slotIndex === 0) {
        this.dribbleTicks = 0;
        this.ballState = 'PASS_FLIGHT';
        var tau = attTactics.tempo / 100;
        var gkPass20 = cPass20;
        var gkComp20 = cComp20;
        var avgDefFit = this.getTeamLineup(defSide).reduce(function (acc, p) { return acc + p.fitness; }, 0) / 11;
        var iTrap = (defTactics.pressing / 100) * (0.75 + 0.25 * (defRatings.discipline / 100)) * (0.55 + 0.45 * (avgDefFit / 100));
        var wShort = sigmoid(2.4 * (0.65 - tau) + 0.15 * (gkPass20 + gkComp20 - 20) - 1.4 * iTrap);

        this.stats.passAttempts[attSide] += 1;
        if (attSide === 'home') carrier.matchStats.passAttempts += 1;

        if (Math.random() < wShort) {
          // Short Buildup Pass (Roll / Ground pass to DEF or Anchor MID in z=1)
          var shortZone = attSide === 'home' ? 1 : 3;
          var shortTarget = this.getTeamLineup(attSide).find(function (p) {
            return p.id !== carrier.id && self.getTacticalRole(p, attSide).id === 'anchor-mid' && !p.injured;
          }) || this.pickPlayerForZone(attSide, shortZone, carrier.id);

          var recvComp20 = this.getEffectiveAttr(shortTarget, 'composure', 0, attSide) / 5;
          var highPressTrap = defTactics.pressing > 75 && recvComp20 < 13.5;
          var shortFailProb = clamp(0.04 + (highPressTrap ? 0.18 : 0.02) + deltaPress * 0.4, 0.03, 0.30);

          if (Math.random() < shortFailProb) {
            // Turnover on short buildup under high press
            if (defSide === 'home') defender.matchStats.tackles += 1;
            this.stats.pressTurnovers[defSide] += 1;
            visualEvents.push({ type: 'pass', passType: 'short', arcHeight: 0, fromId: carrier.id, toId: defender.id, team: attSide });
            visualEvents.push({ type: 'turnover', fromId: shortTarget.id, toId: defender.id, team: defSide });
            this.addLog(this.minute, 'High press traps ' + shortTarget.name + ' on ' + carrier.name + '\'s short buildup — ' + defender.name + ' steals!', 'press');
            // Trigger Counter-Attack Surge (Sec 8.2) if intercepting against a High Line (L > 65)
          if (attTactics.defensiveLine > 65) {
            this.counterSurgeTicks = 3;
            this.counterSurgeSide = defSide;
          }
          this.possession = defSide;
            this.zone = shortZone;
            this.ballCarrierId = defender.id;
            continue;
          }

          // Clean short buildup: retains possession & opens +12% space in midfield on next pass
          this.zone = shortZone;
          this.lane = Math.floor(Math.random() * 3);
          this.shortBuildupSpaceBonus = 0.12;
          this.stats.passes[attSide] += 1;
          if (attSide === 'home') {
            carrier.matchStats.passes += 1;
            var spk = M.chemKey(carrier.id, shortTarget.id);
            this.telemetry.passPairs[spk] = (this.telemetry.passPairs[spk] || 0) + 1;
            this.telemetry.touches[shortTarget.id] = (this.telemetry.touches[shortTarget.id] || 0) + 1;
          }
          visualEvents.push({ type: 'pass', passType: 'short', arcHeight: 0, fromId: carrier.id, toId: shortTarget.id, team: attSide });
          if (Math.random() < 0.35) {
            this.addLog(this.minute, carrier.name + ' rolls it short to ' + shortTarget.name + ', drawing the press out.', 'info');
          }
          this.ballCarrierId = shortTarget.id;
          continue;
        } else {
          // Long Distribution Kick (Lofted Ball to FWD / Wide Channel in z in {2, 3})
          var longZone = attSide === 'home' ? (Math.random() < 0.6 ? 2 : 3) : (Math.random() < 0.6 ? 2 : 1);
          var longTarget = this.pickPlayerForZone(attSide, longZone, carrier.id);
          var oppCb = this.pickPlayerForZone(defSide, longZone, null);
          var ltPace20 = this.getEffectiveAttr(longTarget, 'pace', 0, attSide) / 5;
          var ltComp20 = this.getEffectiveAttr(longTarget, 'composure', 0, attSide) / 5;
          var cbDef20 = this.getEffectiveAttr(oppCb, 'defending', 0, defSide) / 5;
          var duelProb = sigmoid(0.14 * ((ltPace20 + ltComp20) * 0.5 - cbDef20) + 0.08 * ((this.getTeamRatings(attSide).physicality - defRatings.physicality) / 10));

          if (Math.random() < duelProb) {
            this.zone = longZone;
            this.lane = Math.random() < 0.5 ? 0 : 2;
            this.stats.passes[attSide] += 1;
            if (attSide === 'home') {
              carrier.matchStats.passes += 1;
              var lpk = M.chemKey(carrier.id, longTarget.id);
              this.telemetry.passPairs[lpk] = (this.telemetry.passPairs[lpk] || 0) + 1;
              this.telemetry.touches[longTarget.id] = (this.telemetry.touches[longTarget.id] || 0) + 1;
            }
            visualEvents.push({ type: 'pass', passType: 'lofted', arcHeight: 0.64, fromId: carrier.id, toId: longTarget.id, team: attSide });
            if (Math.random() < 0.42) {
              this.addLog(this.minute, carrier.name + ' launches a long distribution kick over the press — ' + longTarget.name + ' wins the aerial duel.', 'info');
            }
            this.ballCarrierId = longTarget.id;
            continue;
          } else {
            if (defSide === 'home') oppCb.matchStats.tackles += 1;
            visualEvents.push({ type: 'pass', passType: 'lofted', arcHeight: 0.64, fromId: carrier.id, toId: oppCb.id, team: attSide });
            visualEvents.push({ type: 'turnover', fromId: longTarget.id, toId: oppCb.id, team: defSide });
            this.zone = longZone;
            // Trigger Counter-Attack Surge (Sec 8.2) if intercepting against a High Line (L > 65)
          if (attTactics.defensiveLine > 65) {
            this.counterSurgeTicks = 3;
            this.counterSurgeSide = defSide;
          }
          this.possession = defSide;
            this.ballCarrierId = oppCb.id;
            continue;
          }
        }
      }

      // --- A. CONTINUOUS DRIBBLE / TAKE-ON TRIGGER (MATH_MODEL Sec 2.2 & 3.3) ---
      var roleDribBoost = (carrierRole === 'inside-fwd' || carrierRole === 'box-to-box' || carrierRole === 'adv-playmaker') ? 0.16 : 0;
      var dribbleProb = clamp(0.38 + (cDrib20 - 12) * 0.03 + roleDribBoost - (this.dribbleTicks * 0.16), 0.22, 0.68);

      if (relZone >= 1 && relZone <= 3 && this.dribbleTicks < 2 && Math.random() < dribbleProb) {
        this.ballState = 'DRIBBLE';
        this.dribbleTicks += 1;

        // Defender engagement tackle vs dribble take-on (Sec 3.3 & 6.2)
        var pDribble = sigmoid(0.20 * (cDrib20 - dDef20) + 0.08 * (cPace20 - dPace20) - 0.5 * deltaPress);
        var pTackle = sigmoid(0.20 * (dDef20 - cDrib20) + 0.08 * (dPace20 - cPace20) + 0.10 * (defRatings.physicality / 50));

        if (Math.random() < pDribble / (pDribble + pTackle * 0.78)) {
          // Successful continuous dribble carry! Hold ball on carrier for this tick so the carry is clearly visible
          this.stats.dribblesWon[attSide] += 1;
          var prevZone = this.zone;
          this.zone = attSide === 'home' ? Math.min(4, this.zone + 1) : Math.max(0, this.zone - 1);
          var dirSign = attSide === 'home' ? 1 : -1;
          var carryDx = dirSign * (0.11 + clamp((cPace20 - 10) * 0.008, 0, 0.06));
          var carryDy = (Math.random() - 0.5) * 0.10;
          this.dribbleTarget = { playerId: carrier.id, dx: carryDx, dy: carryDy };

          visualEvents.push({
            type: 'dribble',
            fromId: carrier.id,
            toId: defender.id,
            team: attSide,
            dx: carryDx,
            dy: carryDy
          });

          if (Math.random() < 0.62) {
            var verb = this.zone !== prevZone ? 'drives forward past ' : 'carries the ball past ';
            this.addLog(this.minute, carrier.name + ' ' + verb + defender.name + ' on a progressive dribble.', 'info');
          }

          // If still in midfield/buildup, end tick here so the carrier visibly glides with the ball before passing next minute
          var carryRelZone = attSide === 'home' ? this.zone : (4 - this.zone);
          if (carryRelZone <= 3 && Math.random() < 0.72) {
            break;
          }
          // Otherwise fall through to shoot after beating the defender into the box!
        } else {
          // Tackle resolved: Clean Win, 15% Loose-Ball Deflection, or Foul (Sec 6.2)
          this.dribbleTicks = 0;
          var roll = Math.random();
          if (roll < 0.15) {
            // 50/50 Loose-ball deflection
            this.ballState = 'LOOSE';
            var winnerSide = Math.random() < 0.5 ? attSide : defSide;
            var picker = this.pickPlayerForZone(winnerSide, this.zone, null);
            this.possession = winnerSide;
            this.ballCarrierId = picker.id;
            visualEvents.push({ type: 'turnover', fromId: carrier.id, toId: picker.id, team: winnerSide });
            continue;
          } else if (roll < 0.27) {
            // Foul! Spikes injury risk 1.8x on hard challenge; penalty if inside box!
            this.stats.fouls[defSide] += 1;
            if (attSide === 'home') checkInjury(carrier, 1.8);
            visualEvents.push({ type: 'foul', fromId: defender.id, toId: carrier.id, team: defSide });

            if (relZone === 4) {
              // Penalty Kick awarded!
              var penKeeper = this.getTeamLineup(defSide)[0];
              this.stats.shots[attSide] += 1;
              this.stats.shotsOnTarget[attSide] += 1;
              this.stats.xg[attSide] += 0.76;
              if (attSide === 'home') carrier.matchStats.shots += 1;
              if (Math.random() < 0.78) {
                this.score[attSide] += 1;
                minuteGoalSide = attSide;
                if (attSide === 'home') carrier.matchStats.goals += 1;
                visualEvents.push({ type: 'goal', fromId: carrier.id, toId: penKeeper.id, team: attSide });
                this.addLog(this.minute, 'PENALTY GOAL! ' + defender.name + ' brings down ' + carrier.name + ' — ' + carrier.name + ' converts (' + this.score.home + '–' + this.score.away + ')!', attSide === 'home' ? 'goal' : 'away-goal');
                // Trigger Counter-Attack Surge (Sec 8.2) if intercepting against a High Line (L > 65)
          if (attTactics.defensiveLine > 65) {
            this.counterSurgeTicks = 3;
            this.counterSurgeSide = defSide;
          }
          this.possession = defSide; this.zone = 2; this.lane = 1;
                this.ballCarrierId = this.getTeamLineup(defSide)[9].id;
                break;
              } else {
                if (defSide === 'home') penKeeper.matchStats.saves += 1;
                visualEvents.push({ type: 'save', fromId: carrier.id, toId: penKeeper.id, team: attSide });
                this.addLog(this.minute, 'PENALTY SAVED! ' + penKeeper.name + ' denies ' + carrier.name + ' from the spot!', 'press');
                // Trigger Counter-Attack Surge (Sec 8.2) if intercepting against a High Line (L > 65)
          if (attTactics.defensiveLine > 65) {
            this.counterSurgeTicks = 3;
            this.counterSurgeSide = defSide;
          }
          this.possession = defSide; this.zone = defSide === 'home' ? 0 : 4;
                this.ballCarrierId = penKeeper.id;
                break;
              }
            } else {
              this.addLog(this.minute, 'Foul by ' + defender.name + ' on ' + carrier.name + ' — free kick awarded.', 'press');
              continue;
            }
          } else {
            // Clean standing/sliding tackle win
            if (defSide === 'home') defender.matchStats.tackles += 1;
            visualEvents.push({ type: 'turnover', fromId: carrier.id, toId: defender.id, team: defSide });
            // Trigger Counter-Attack Surge (Sec 8.2) if intercepting against a High Line (L > 65)
          if (attTactics.defensiveLine > 65) {
            this.counterSurgeTicks = 3;
            this.counterSurgeSide = defSide;
          }
          this.possession = defSide;
            this.ballCarrierId = defender.id;
            continue;
          }
        }
      } else {
        // --- B. FIVE PASS TYPES + LANE INTERCEPTION + OFFSIDE CHECK (Sec 6.1, 6.2, 7.1) ---
        this.dribbleTicks = 0;
        this.ballState = 'PASS_FLIGHT';

        var hasPressingFwd = this.teamHasRole(defSide, 'pressing-fwd');
        var hasAnchorMid = this.teamHasRole(defSide, 'anchor-mid');
        var buildupSpace = this.shortBuildupSpaceBonus || 0;
        this.shortBuildupSpaceBonus = 0;
        var advanceChance = clamp(
          0.42 + (attTactics.mentality - 50) * 0.004 + (attTactics.tempo - 50) * 0.0025 +
          (cPass20 - dDef20) * 0.02 + this.weather.tempoBonus + buildupSpace +
          (carrierRole === 'adv-playmaker' && relZone >= 2 ? 0.06 : 0) +
          (carrierRole === 'ball-playing-def' && relZone <= 2 ? 0.04 : 0),
          0.20, 0.85
        );

        var nextZone = this.zone;
        if (Math.random() < advanceChance) {
          nextZone = attSide === 'home' ? Math.min(4, this.zone + 1) : Math.max(0, this.zone - 1);
        } else if (Math.random() < 0.22) {
          nextZone = attSide === 'home' ? Math.max(1, this.zone - 1) : Math.min(3, this.zone + 1);
        }

        var nextLane = Math.random() < 0.45 ? this.lane : Math.floor(Math.random() * 3);
        if (attSide === 'home') {
          if (this.strategy.buildUpFocus === 'left' && Math.random() < 0.62) nextLane = 0;
          else if (this.strategy.buildUpFocus === 'right' && Math.random() < 0.62) nextLane = 2;
          else if (this.strategy.buildUpFocus === 'central' && Math.random() < 0.62) nextLane = 1;
          else if (this.activeShout === 'exploit-flanks' && Math.random() < 0.65) nextLane = Math.random() < 0.5 ? 0 : 2;
        } else if (this.opponent.aiArchetype === 'Direct Wing-Play' && Math.random() < 0.60) {
          nextLane = Math.random() < 0.5 ? 0 : 2;
        }
        var receiver = this.pickPlayerForZone(attSide, nextZone, carrier.id);
        var passMeta = this._choosePassType(carrier, receiver, attSide, attTactics, defTactics, relZone);

        // Compactness & Granular Strategy modifiers (Sec 7.2 & 8.3)
        var compactDef = (defTactics.mentality < 46 || (defSide === 'home' ? this.zone <= 1 : this.zone >= 3));
        var anchorMult = (hasAnchorMid || defRole === 'anchor-mid') ? 1.15 : 1.0;
        var compactMult = (compactDef && !passMeta.lofted) ? 1.20 : 1.0;
        var shoutRetain = (attSide === 'home' && this.activeShout === 'slow-tempo') ? -0.06 : 0;
        var wideTrapBonus = (defSide === 'home' && this.strategy.pressingTrigger === 'wide-trap' && (this.lane === 0 || this.lane === 2)) ? 0.05 : 0;
        var tightDangerBonus = (defSide === 'home' && this.strategy.markingStyle === 'tight-danger' && carrier.name === this.opponent.dangerMan) ? 0.08 : 0;
        var counterSurgeBoost = (this.counterSurgeTicks > 0 && this.counterSurgeSide === attSide) ? -0.05 : 0;

        var rawInt = sigmoid(
          0.18 * (dDef20 - cPass20) + 0.12 * (defTactics.pressing / 100) - (passMeta.lofted ? 0.10 : 0) +
          (hasPressingFwd && relZone <= 2 ? 0.18 : 0) - 1.35
        );
        var pInt = clamp(rawInt * anchorMult * compactMult + deltaPress * 0.5 + passMeta.distPen * 0.4 + shoutRetain + wideTrapBonus + tightDangerBonus + counterSurgeBoost, 0.04, 0.44);

        // Lofted over-the-top bypasses ground interceptors, resolved via aerial duel (Pace + Physicality)
        if (passMeta.type === 'lofted') {
          var rPace20 = this.getEffectiveAttr(receiver, 'pace', 0, attSide) / 5;
          var aerialWin = sigmoid(0.18 * (rPace20 - dPace20) + 0.08 * ((this.getTeamRatings(attSide).physicality - defRatings.physicality) / 10));
          pInt = clamp(1 - aerialWin, 0.15, 0.65);
        }

        this.stats.passAttempts[attSide] += 1;
        if (attSide === 'home') carrier.matchStats.passAttempts += 1;

        if (Math.random() < pInt) {
          // Intercepted!
          if (defSide === 'home') defender.matchStats.tackles += 1;
          if (defTactics.pressing >= 55 && carrier.composure < 72) {
            this.stats.pressTurnovers[defSide] += 1;
            if (attSide === 'home') carrier.matchStats.pressErrors += 1;
            if (Math.random() < 0.45) {
              this.addLog(
                this.minute,
                (defSide === 'home' ? M.CLUBS[0].name : this.opponent.name) + ' intercepts ' + carrier.name + '\'s ' + passMeta.label.toLowerCase() + ' via ' + defender.name + '!',
                'press'
              );
            }
          }
          visualEvents.push({
            type: 'pass', passType: passMeta.type, arcHeight: passMeta.arcHeight,
            fromId: carrier.id, toId: defender.id, team: attSide
          });
          visualEvents.push({ type: 'turnover', fromId: carrier.id, toId: defender.id, team: defSide });
          // Trigger Counter-Attack Surge (Sec 8.2) if intercepting against a High Line (L > 65)
          if (attTactics.defensiveLine > 65) {
            this.counterSurgeTicks = 3;
            this.counterSurgeSide = defSide;
          }
          this.possession = defSide;
          this.ballCarrierId = defender.id;
          this.throughBallBonusXg = 0;
          continue;
        }

        // Offside discipline check on Through Balls / Lofted channel runs (Sec 7.1)
        if ((passMeta.type === 'through' || passMeta.type === 'lofted') && nextZone !== this.zone && relZone >= 2) {
          var rComp20 = this.getEffectiveAttr(receiver, 'composure', 0, attSide) / 5;
          var teamDisc20 = this.getTeamRatings(attSide).discipline / 5;
          var pOnside = sigmoid(0.22 * (rComp20 + teamDisc20 - 20));
          if (Math.random() > clamp(pOnside, 0.72, 0.96)) {
            this.addLog(this.minute, 'Offside flag raised against ' + receiver.name + ' timing the channel run.', 'info');
            // Trigger Counter-Attack Surge (Sec 8.2) if intercepting against a High Line (L > 65)
          if (attTactics.defensiveLine > 65) {
            this.counterSurgeTicks = 3;
            this.counterSurgeSide = defSide;
          }
          this.possession = defSide;
            this.ballCarrierId = defender.id;
            this.throughBallBonusXg = 0;
            continue;
          }
        }

        // --- SWEEPER-KEEPER RUSH-OUT VS. THROUGH / LOFTED BALLS (MATH_MODEL Sec 9.1) ---
        var nextRelZone = attSide === 'home' ? nextZone : (4 - nextZone);
        if ((passMeta.type === 'through' || passMeta.type === 'lofted') && nextRelZone >= 3) {
          var defGk = this.getTeamLineup(defSide)[0];
          var isSweeperGk = hasTrait(defGk, 'sweeper') || (defGk.role && defGk.role.indexOf('Sweeper') !== -1);
          if (isSweeperGk || defTactics.defensiveLine > 65) {
            var gkPace20 = this.getEffectiveAttr(defGk, 'pace', 0, defSide) / 5;
            var gkComp20 = this.getEffectiveAttr(defGk, 'composure', 0, defSide) / 5;
            var attPace20 = this.getEffectiveAttr(receiver, 'pace', 0, attSide) / 5;
            var mSweeper = isSweeperGk ? 1.15 : 1.00;
            var vGk = (0.76 + 0.024 * gkPace20) * mSweeper;
            var vAtt = 0.78 + 0.025 * attPace20;
            // Arrival time race to target space (~18-24m from goal)
            var tGk = 0.17 / vGk;
            var tAtt = 0.19 / vAtt;

            if (tGk <= tAtt + 0.25 && Math.random() < 0.58) {
              var pSweep = sigmoid(0.22 * (gkPace20 + gkComp20 - attPace20 - 10) + 0.35 * (tAtt - tGk));
              var sweepX = defSide === 'home' ? 0.21 : 0.79;
              var sweepY = nextLane === 0 ? 0.32 : (nextLane === 2 ? 0.68 : 0.50);

              if (Math.random() < pSweep) {
                // Sweeper-Keeper Success: rushes outside box, clears/passes to fullback!
                if (defSide === 'home') defGk.matchStats.saves += 1;
                var fbTarget = this.getTeamLineup(defSide).find(function (p) { return p.pos === 'DEF' && !p.injured; }) || defGk;
                visualEvents.push({
                  type: 'pass', passType: passMeta.type, arcHeight: passMeta.arcHeight,
                  fromId: carrier.id, toId: defGk.id, team: attSide
                });
                visualEvents.push({
                  type: 'gk-sweep', gkId: defGk.id, tx: sweepX, ty: sweepY, side: defSide, success: true
                });
                visualEvents.push({
                  type: 'pass', passType: 'switch', arcHeight: 0.28,
                  fromId: defGk.id, toId: fbTarget.id, team: defSide
                });
                this.addLog(
                  this.minute,
                  'Sweeper-Keeper! ' + defGk.name + ' rushes off his line to intercept ' + carrier.name + '\'s ' + passMeta.label.toLowerCase() + ' and finds ' + fbTarget.name + '.',
                  'sub'
                );
                // Trigger Counter-Attack Surge (Sec 8.2) if intercepting against a High Line (L > 65)
          if (attTactics.defensiveLine > 65) {
            this.counterSurgeTicks = 3;
            this.counterSurgeSide = defSide;
          }
          this.possession = defSide;
                this.zone = defSide === 'home' ? 1 : 3;
                this.ballCarrierId = fbTarget.id;
                this.throughBallBonusXg = 0;
                continue;
              } else {
                // Caught in No-Man's-Land: +0.28 xG boost for attacker!
                visualEvents.push({
                  type: 'gk-sweep', gkId: defGk.id, tx: sweepX, ty: sweepY, side: defSide, success: false
                });
                this.addLog(
                  this.minute,
                  defGk.name + ' rushes out and is caught in no-man\'s-land — ' + receiver.name + ' rounds the keeper!',
                  'press'
                );
                passMeta.xgBonus = (passMeta.xgBonus || 0) + 0.28;
              }
            }
          }
        }

        // Pass completed!
        this.zone = nextZone;
        this.lane = nextLane;
        this.stats.passes[attSide] += 1;
        if (attSide === 'home') {
          carrier.matchStats.passes += 1;
          var pk = M.chemKey(carrier.id, receiver.id);
          this.telemetry.passPairs[pk] = (this.telemetry.passPairs[pk] || 0) + 1;
          this.telemetry.touches[receiver.id] = (this.telemetry.touches[receiver.id] || 0) + 1;
        }

        visualEvents.push({
          type: 'pass', passType: passMeta.type, arcHeight: passMeta.arcHeight,
          fromId: carrier.id, toId: receiver.id, team: attSide
        });

        this.throughBallBonusXg = passMeta.xgBonus || 0;
        var prevCarrier = carrier;
        carrier = receiver;
        this.ballCarrierId = receiver.id;
      }

      // --- C. SHOT, SHOT BLOCK & EXPECTED GOALS (MATH_MODEL Sec 3.4 & 6.2) ---
      var newRelZone = attSide === 'home' ? this.zone : (4 - this.zone);
      var shotChance = newRelZone === 4 ? 0.56 : (newRelZone === 3 ? 0.16 + (attTactics.mentality - 50) * 0.0018 : 0);
      if (this.throughBallBonusXg >= 0.10) shotChance = Math.min(0.82, shotChance + 0.25);
      if (attSide === 'home' && this.minute > 45 && this.halftimeTalk === 'tactical-adjust') shotChance *= (1 - 0.04 * tradeScale);

      if (shotChance > 0 && Math.random() < shotChance) {
        var shooter = carrier;
        var keeper = this.getTeamLineup(defSide)[0];
        var blocker = this.pickPlayerForZone(defSide, this.zone, keeper.id);

        // Shot Block check inside shooting cone (Sec 6.2)
        var blockProb = clamp(0.08 + (this.getEffectiveAttr(blocker, 'defending', 0, defSide) / 100) * 0.10 + (defRatings.discipline / 100) * 0.06, 0.08, 0.26);
        if (Math.random() < blockProb) {
          this.stats.shots[attSide] += 1;
          this.stats.blocks[defSide] += 1;
          if (defSide === 'home') blocker.matchStats.tackles += 1;
          visualEvents.push({ type: 'turnover', fromId: shooter.id, toId: blocker.id, team: defSide });
          if (Math.random() < 0.55) {
            this.addLog(this.minute, 'Crucial block by ' + blocker.name + ' to deflect ' + shooter.name + '\'s strike!', 'info');
          }
          // Trigger Counter-Attack Surge (Sec 8.2) if intercepting against a High Line (L > 65)
          if (attTactics.defensiveLine > 65) {
            this.counterSurgeTicks = 3;
            this.counterSurgeSide = defSide;
          }
          this.possession = defSide;
          this.ballCarrierId = blocker.id;
          this.throughBallBonusXg = 0;
          break;
        }

        var effFin20 = this.getEffectiveAttr(shooter, 'finishing', defTactics.pressing * 0.7, attSide) / 5;
        var effGk20 = this.getEffectiveAttr(keeper, 'defending', 0, defSide) / 5;
        var shooterRole = this.getTacticalRole(shooter, attSide).id;

        var xgZone = newRelZone === 4 ? 0.24 : 0.07;
        var lowBlockMult = (defTactics.defensiveLine < 35 && newRelZone === 4) ? 0.78 : 1.0; // Sec 8.3 Low Block -22% box xG
        var surgeMult = (this.counterSurgeTicks > 0 && this.counterSurgeSide === attSide) ? 1.16 : 1.0;
        var traitMult = (hasTrait(shooter, 'clinical') ? 1.15 : 1.0) * (shooterRole === 'inside-fwd' ? 1.08 : 1.0);
        var xg = clamp(xgZone * (0.60 + 0.04 * effFin20) * (1.25 - 0.03 * effGk20) * traitMult * lowBlockMult * surgeMult + this.throughBallBonusXg, 0.03, 0.65);
        this.throughBallBonusXg = 0;

        this.stats.shots[attSide] += 1;
        this.stats.xg[attSide] += xg;
        if (attSide === 'home') shooter.matchStats.shots += 1;

        var weatherShotMult = newRelZone === 3 ? this.weather.shotVar : 1.0;
        var onTargetProb = clamp((0.44 + (effFin20 - 13) * 0.04) * weatherShotMult, 0.24, 0.84);

        if (Math.random() < onTargetProb) {
          this.stats.shotsOnTarget[attSide] += 1;
          var convMult = attSide === 'home'
            ? (this.difficulty ? this.difficulty.homeConvMult : 1.14)
            : (this.difficulty ? this.difficulty.awayConvMult : 1.06);
          var goalProb = clamp(xg * convMult * (this.weather.id === 'light-rain' ? 1.04 : 1.0), 0.04, 0.68);
          if (Math.random() < goalProb) {
            this.score[attSide] += 1;
            minuteGoalSide = attSide;
            if (attSide === 'home') {
              shooter.matchStats.goals += 1;
              if (prevCarrier && prevCarrier.id !== shooter.id) prevCarrier.matchStats.assists += 1;
            }
            visualEvents.push({ type: 'goal', fromId: shooter.id, toId: keeper.id, team: attSide });
            this.addLog(
              this.minute,
              'GOAL! ' + shooter.name + ' finishes cleanly' +
              (prevCarrier && prevCarrier.id !== shooter.id ? ' from ' + prevCarrier.name + '\'s pass' : '') +
              ' (' + this.score.home + '–' + this.score.away + ').',
              attSide === 'home' ? 'goal' : 'away-goal'
            );
            // Trigger Counter-Attack Surge (Sec 8.2) if intercepting against a High Line (L > 65)
          if (attTactics.defensiveLine > 65) {
            this.counterSurgeTicks = 3;
            this.counterSurgeSide = defSide;
          }
          this.possession = defSide; this.zone = 2; this.lane = 1;
            this.ballCarrierId = this.getTeamLineup(defSide)[9].id;
            break;
          } else {
            if (defSide === 'home') keeper.matchStats.saves += 1;
            visualEvents.push({ type: 'save', fromId: shooter.id, toId: keeper.id, team: attSide });
            if (xg >= 0.16) this.addLog(this.minute, 'Sharp save by ' + keeper.name + ' to deny ' + shooter.name + '\'s strike.', 'info');
            // Trigger Counter-Attack Surge (Sec 8.2) if intercepting against a High Line (L > 65)
          if (attTactics.defensiveLine > 65) {
            this.counterSurgeTicks = 3;
            this.counterSurgeSide = defSide;
          }
          this.possession = defSide; this.zone = defSide === 'home' ? 0 : 4;
            this.ballCarrierId = keeper.id;
            break;
          }
        } else {
          visualEvents.push({ type: 'shot', fromId: shooter.id, toId: keeper.id, team: attSide });
          if (xg >= 0.18) this.addLog(this.minute, shooter.name + ' drags a promising effort just wide of the post.', 'info');
          // Trigger Counter-Attack Surge (Sec 8.2) if intercepting against a High Line (L > 65)
          if (attTactics.defensiveLine > 65) {
            this.counterSurgeTicks = 3;
            this.counterSurgeSide = defSide;
          }
          this.possession = defSide; this.zone = defSide === 'home' ? 0 : 4;
          this.ballCarrierId = keeper.id;
          break;
        }
      }
    }

    this.telemetry.xgTimeline.push({
      minute: this.minute,
      homeXg: Number(this.stats.xg.home.toFixed(3)),
      awayXg: Number(this.stats.xg.away.toFixed(3)),
      goalSide: minuteGoalSide
    });

    var halftime = this.minute === 45;
    if (halftime) this.addLog(45, 'Half-time whistle. Choose a Locker Room Team Talk before the second half.', 'info');

    var fulltime = this.minute >= 90;
    if (fulltime) {
      this.finished = true;
      var tieNote = (this.isCupMatch && this.score.home === this.score.away) ? ' Level after 90\' — Penalty Shootout required!' : '';
      this.addLog(90, 'Full-time! ' + M.CLUBS[0].name + ' ' + this.score.home + ' – ' + this.score.away + ' ' + this.opponent.name + '.' + tieNote, 'info');
    }

    return { visualEvents: visualEvents, injuryTriggered: injuryTriggered, halftime: halftime, fulltime: fulltime };
  };

  function buildLevelUpChoices(player) {
    var attrPools = {
      GK: ['defending', 'composure', 'passing'],
      DEF: ['defending', 'stamina', 'composure', 'pace'],
      MID: ['passing', 'composure', 'stamina', 'defending'],
      FWD: ['finishing', 'pace', 'composure', 'passing']
    };
    var pool = attrPools[player.pos] || ['passing', 'stamina', 'composure'];
    var choices = [
      { kind: 'attr', attr: pool[0], label: '+1 ' + pool[0].charAt(0).toUpperCase() + pool[0].slice(1), desc: 'Permanent core attribute boost' },
      { kind: 'attr', attr: pool[1], label: '+1 ' + pool[1].charAt(0).toUpperCase() + pool[1].slice(1), desc: 'Permanent core attribute boost' }
    ];
    var owned = player.traits || [];
    var availableTraits = Object.keys(M.TRAITS).filter(function (tid) {
      var tr = M.TRAITS[tid];
      return owned.indexOf(tid) === -1 && tr.roles.indexOf(player.pos) !== -1;
    });
    availableTraits.slice(0, 2).forEach(function (tid) {
      var tr = M.TRAITS[tid];
      choices.push({ kind: 'trait', traitId: tid, label: 'Trait: ' + tr.name, desc: tr.desc });
    });
    return choices;
  }

  MatchEngine.prototype.computeProgression = function () {
    var allHome = this.homeOnPitch.concat(this.homeSubbedOff).concat(this.homeBench);
    var won = this.score.home > this.score.away;
    var drew = this.score.home === this.score.away;
    var cleanSheet = this.score.away === 0;
    var youthXpPerk = this.hasPerk('youth-xp');
    var xpScale = (this.difficulty && this.difficulty.xpMult) ? this.difficulty.xpMult : 1.05;

    var results = [];
    var motm = null;

    allHome.forEach(function (p) {
      var st = p.matchStats;
      var played = st.minutes > 0;
      if (!played) {
        results.push({
          id: p.id, name: p.name, pos: p.pos, played: false, minutes: 0,
          rating: 0, xpGained: 0, leveledUp: false, levelsGained: 0,
          newLevel: p.level, newXp: p.xp, newXpToNext: p.xpToNext,
          choices: [], choicePicked: null, finalFitness: p.fitness,
          injuredWeeks: p.injured ? Math.max(1, p.injuredWeeks || 1) : (p.injuredWeeks || 0)
        });
        return;
      }

      var rating = 6.2;
      if (won) rating += 0.45;
      else if (drew) rating += 0.15;
      else rating -= 0.25;
      rating += st.goals * 1.15 + st.assists * 0.75 + st.tackles * 0.18 + st.saves * 0.25 - st.pressErrors * 0.22;
      if (cleanSheet && (p.pos === 'GK' || p.pos === 'DEF')) rating += 0.55;
      if (st.passAttempts >= 4) rating += (st.passes / st.passAttempts - 0.75) * 1.2;
      rating = clamp(Math.round(rating * 10) / 10, 5.0, 9.8);

      var xpGained = Math.round((
        34 + st.minutes * 0.62 + Math.max(0, rating - 5.6) * 22 +
        st.goals * 22 + st.assists * 15 + st.saves * 8 + (won ? 20 : drew ? 14 : 10)
      ) * xpScale);
      if (youthXpPerk && p.level <= 3) xpGained = Math.round(xpGained * 1.12);

      var newXp = p.xp + xpGained;
      var newLevel = p.level;
      var newXpToNext = p.xpToNext;
      var levelsGained = 0;

      while (newXp >= newXpToNext) {
        newXp -= newXpToNext;
        newLevel += 1;
        newXpToNext = Math.round(newXpToNext * 1.12);
        levelsGained += 1;
      }

      var entry = {
        id: p.id, name: p.name, pos: p.pos, played: true, minutes: st.minutes,
        goals: st.goals, assists: st.assists, tackles: st.tackles, keyPasses: Math.floor(st.passes / 5),
        rating: rating, xpGained: xpGained,
        leveledUp: levelsGained > 0, levelsGained: levelsGained,
        newLevel: newLevel, newXp: newXp, newXpToNext: newXpToNext,
        choices: levelsGained > 0 ? buildLevelUpChoices(p) : [],
        choicePicked: null, finalFitness: p.fitness,
        injuredWeeks: p.injured ? Math.max(1, p.injuredWeeks || 1) : 0
      };
      if (!motm || entry.rating > motm.rating) motm = entry;
      results.push(entry);
    });

    var xpScaleMgr = (this.difficulty && this.difficulty.xpMult) ? this.difficulty.xpMult : 1.05;
    var managerXpGained = Math.round(((won ? 68 : drew ? 42 : 28) + (cleanSheet ? 14 : 0) + (this.stats.injuries.home === 0 ? 8 : 0)) * xpScaleMgr);
    return { results: results, motm: motm, managerXpGained: managerXpGained };
  };

  M.MatchEngine = MatchEngine;

  /* ========================================================================
     PHASE 11B: SMART STOP-TRIGGER EVALUATOR FOR MULTI-MATCHDAY BATCH SIM
     ======================================================================== */
  M.evaluateBatchStopTriggers = function (ctx) {
    if (!ctx) return { stop: false };

    // 1. Transfer Window Opens (Mid-Season MD 5->6 or Pre-Season)
    if (ctx.preseasonOpened) {
      return {
        stop: true,
        code: 'transfer-window',
        severity: 'info',
        title: 'Pre-Season Transfer Window Opened',
        detail: 'Season concluded! Review league standings, promote youth prospects, or sign free agents.'
      };
    }
    if (ctx.midSeasonOpened) {
      return {
        stop: true,
        code: 'transfer-window',
        severity: 'info',
        title: 'Mid-Season Transfer Window Opened',
        detail: 'Matchday 5 complete — Mid-Season Sponsor Tranche received and rival clubs have evolved.'
      };
    }

    // 2. Key Starter Injury (any Starting XI or Key Starter injured this match)
    if (Array.isArray(ctx.keyInjuries) && ctx.keyInjuries.length > 0) {
      var names = ctx.keyInjuries.map(function (inj) {
        return inj.name + ' (' + inj.weeks + 'w)';
      }).join(', ');
      return {
        stop: true,
        code: 'key-injury',
        severity: 'danger',
        title: 'Key Starter Injury Alert',
        detail: 'Paused for lineup review: ' + names + ' picked up an injury.'
      };
    }

    // 3. Cup Knockout Tie (next fixture is a touchline-RPG Cup elimination tie)
    if (ctx.cupTiePending) {
      return {
        stop: true,
        code: 'cup-tie',
        severity: 'warn',
        title: 'Cup Knockout Tie Next (' + (ctx.cupRoundName || 'Elimination') + ')',
        detail: 'Review your Starting XI, set-piece taker, and penalty shootout readiness before kickoff.'
      };
    }

    // 4. Morale / Budget Alert (any player morale < 45 or wage budget negative)
    var lowMorale = Array.isArray(ctx.roster)
      ? ctx.roster.filter(function (p) { return typeof p.morale === 'number' && p.morale < 45; })
      : [];
    var wageNeg = typeof ctx.wageRemaining === 'number' && ctx.wageRemaining < 0;
    if (lowMorale.length > 0 || wageNeg) {
      var parts = [];
      if (lowMorale.length > 0) {
        parts.push(lowMorale.map(function (p) { return p.name + ' (MOR ' + p.morale + ')'; }).slice(0, 3).join(', '));
      }
      if (wageNeg) parts.push('Wage budget negative ($' + ctx.wageRemaining + 'k/wk)');
      return {
        stop: true,
        code: 'morale-budget',
        severity: 'warn',
        title: 'Squad Morale / Budget Alert',
        detail: parts.join(' · ')
      };
    }

    return { stop: false };
  };

  /* ========================================================================
     PHASE 13A: LEAGUE-WIDE END-OF-SEASON AWARDS & TEAM OF THE SEASON
     ======================================================================== */
  M.computeSeasonAwards = function (ctx) {
    var season = (ctx && ctx.season) || 1;
    var roster = (ctx && ctx.roster) || [];
    var schedule = (ctx && ctx.schedule) || [];
    var clubDNA = (ctx && ctx.clubDNA) || {};
    var table = M.computeLeagueTable(schedule);

    var tableById = {};
    table.forEach(function (row) { tableById[row.id] = row; });

    // Build league-wide player performance pool across all 6 clubs
    var pool = [];

    // 1. User club players (grounded in current season stats so S2+ awards don't double-count S1)
    roster.forEach(function (p) {
      var c = p.seasonStats || p.career || {};
      var apps = c.apps || 0;
      var mins = c.minutes || 0;
      pool.push({
        id: p.id,
        name: p.name,
        pos: p.pos,
        clubId: M.USER_CLUB_ID,
        clubName: M.CLUBS[0].name,
        isUser: true,
        apps: apps,
        minutes: mins,
        goals: c.goals || 0,
        assists: c.assists || 0,
        keyPasses: c.keyPasses || 0,
        cleanSheets: c.cleanSheets || 0,
        goalsConceded: c.goalsConceded || 0,
        xgTotal: c.xgTotal || Math.max(0.5, (c.goals || 0) * 0.92),
        avgRating: c.avgRating || 6.4
      });
    });

    // 2. Rival AI clubs (deterministic stats derived from actual League Table GF/GA/Pts + ClubDNA)
    M.CLUBS.forEach(function (club, cIdx) {
      if (club.isUser) return;
      var row = tableById[club.id] || { mp: 10, w: 3, d: 3, l: 4, gf: 12, ga: 12, pts: 12 };
      var dna = clubDNA[club.id];
      var sq = (dna && Array.isArray(dna.squad) && dna.squad.length) ? dna.squad : [];

      function pickNames(pos, count, fallbackPrefix) {
        var found = sq.filter(function (sp) { return sp.pos === pos; })
          .sort(function (a, b) { return M.computePlayerOverall(b) - M.computePlayerOverall(a); })
          .slice(0, count);
        var out = found.map(function (sp) { return { id: sp.id, name: sp.name, ovr: M.computePlayerOverall(sp) }; });
        while (out.length < count) {
          var rName = (club.rosterNames && club.rosterNames[(out.length + cIdx) % club.rosterNames.length]) || (club.short + ' ' + fallbackPrefix + (out.length + 1));
          out.push({ id: club.id + '_' + pos + '_' + out.length, name: rName, ovr: 74 });
        }
        return out;
      }

      var gks = pickNames('GK', 1, 'GK');
      var defs = pickNames('DEF', 4, 'DEF');
      var mids = pickNames('MID', 3, 'MID');
      var fwds = pickNames('FWD', 3, 'FWD');

      var gf = Math.max(4, row.gf || 10);
      var ga = Math.max(3, row.ga || 10);
      var mp = Math.max(6, row.mp || 10);
      var perfBonus = ((row.pts || 12) - 14) * 0.035;
      var estCleanSheets = Math.max(0, Math.min(mp, Math.round(mp * Math.max(0.08, 0.56 - (ga / mp) * 0.24))));

      // GK
      pool.push({
        id: gks[0].id, name: gks[0].name, pos: 'GK', clubId: club.id, clubName: club.name, isUser: false,
        apps: mp, minutes: mp * 90, goals: 0, assists: 0, keyPasses: 2,
        cleanSheets: estCleanSheets, goalsConceded: ga, xgTotal: 0.1,
        avgRating: Number(clamp(6.55 + (estCleanSheets * 0.11) - (ga / mp) * 0.18 + perfBonus, 5.8, 8.6).toFixed(2))
      });

      // DEF (4)
      defs.forEach(function (d, i) {
        pool.push({
          id: d.id, name: d.name, pos: 'DEF', clubId: club.id, clubName: club.name, isUser: false,
          apps: Math.max(6, mp - (i === 3 ? 1 : 0)), minutes: Math.max(540, (mp - (i === 3 ? 1 : 0)) * 88),
          goals: i === 0 ? Math.max(0, Math.round(gf * 0.08)) : 0,
          assists: i <= 1 ? Math.max(0, Math.round(gf * 0.10)) : 0,
          keyPasses: 6 + (3 - i) * 2, cleanSheets: estCleanSheets, goalsConceded: ga, xgTotal: 0.9,
          avgRating: Number(clamp(6.50 + (d.ovr - 72) * 0.04 + perfBonus + (estCleanSheets * 0.05) - i * 0.06, 5.9, 8.5).toFixed(2))
        });
      });

      // MID (3)
      var midAstShares = [0.34, 0.20, 0.12];
      var midGoalShares = [0.16, 0.12, 0.08];
      mids.forEach(function (m, i) {
        var g = Math.max(0, Math.round(gf * midGoalShares[i]));
        var a = Math.max(0, Math.round(gf * midAstShares[i]));
        pool.push({
          id: m.id, name: m.name, pos: 'MID', clubId: club.id, clubName: club.name, isUser: false,
          apps: mp, minutes: mp * 86, goals: g, assists: a,
          keyPasses: 10 + a * 3 + (2 - i) * 3, cleanSheets: 0, goalsConceded: ga, xgTotal: Math.max(0.8, g * 0.95),
          avgRating: Number(clamp(6.62 + (m.ovr - 72) * 0.045 + perfBonus + a * 0.08 + g * 0.06 - i * 0.07, 6.0, 8.7).toFixed(2))
        });
      });

      // FWD (3)
      var fwdGoalShares = [0.38, 0.20, 0.10];
      var fwdAstShares = [0.14, 0.16, 0.08];
      fwds.forEach(function (f, i) {
        var g = Math.max(0, Math.round(gf * fwdGoalShares[i]));
        var a = Math.max(0, Math.round(gf * fwdAstShares[i]));
        pool.push({
          id: f.id, name: f.name, pos: 'FWD', clubId: club.id, clubName: club.name, isUser: false,
          apps: mp, minutes: Math.max(540, mp * (88 - i * 6)), goals: g, assists: a,
          keyPasses: 7 + a * 2, cleanSheets: 0, goalsConceded: ga, xgTotal: Math.max(0.8, g * (0.94 + i * 0.06)),
          avgRating: Number(clamp(6.58 + (f.ovr - 72) * 0.045 + perfBonus + g * 0.10 + a * 0.06 - i * 0.08, 5.9, 8.8).toFixed(2))
        });
      });
    });

    // Golden Boot: top goals -> fewer minutes -> higher xG efficiency
    var goldenBoot = pool.slice().sort(function (a, b) {
      if (b.goals !== a.goals) return b.goals - a.goals;
      if (a.minutes !== b.minutes) return a.minutes - b.minutes;
      return (b.goals / Math.max(0.5, b.xgTotal)) - (a.goals / Math.max(0.5, a.xgTotal));
    })[0];

    // Playmaker Award: top assists -> keyPasses -> avgRating
    var playmaker = pool.slice().sort(function (a, b) {
      if (b.assists !== a.assists) return b.assists - a.assists;
      if (b.keyPasses !== a.keyPasses) return b.keyPasses - a.keyPasses;
      return b.avgRating - a.avgRating;
    })[0];

    // Golden Glove: GK with most clean sheets -> lowest goals conceded per 90
    var gkPool = pool.filter(function (p) { return p.pos === 'GK' && p.apps > 0; });
    var goldenGlove = gkPool.sort(function (a, b) {
      if (b.cleanSheets !== a.cleanSheets) return b.cleanSheets - a.cleanSheets;
      var ga90A = a.goalsConceded / Math.max(1, a.minutes / 90);
      var ga90B = b.goalsConceded / Math.max(1, b.minutes / 90);
      return ga90A - ga90B;
    })[0] || pool[0];

    // Manager of the Season: 0.55 * LeaguePoints + 0.25 * GoalDiff + 0.20 * OverperformanceVsExpected
    var mgrCandidates = table.map(function (row) {
      var club = M.CLUBS.find(function (c) { return c.id === row.id; }) || { cohesion: 75, physicality: 75, discipline: 75 };
      var strength = (club.cohesion + club.physicality + club.discipline) / 3;
      var expectedPts = 13.5 + (strength - 76) * 0.65;
      var overperf = row.pts - expectedPts;
      var score = 0.55 * row.pts + 0.25 * row.gd + 0.20 * overperf;
      return {
        clubId: row.id,
        clubName: row.name,
        isUser: !!row.isUser,
        pts: row.pts,
        gd: row.gd,
        overperf: Number(overperf.toFixed(1)),
        score: Number(score.toFixed(2))
      };
    }).sort(function (a, b) { return b.score - a.score; });
    var managerOfSeason = mgrCandidates[0];

    // Team of the Season (Best XI: 1 GK, 4 DEF, 3 MID, 3 FWD, min 6 apps)
    function pickBest(pos, count) {
      var eligible = pool.filter(function (p) { return p.pos === pos && p.apps >= 6; });
      if (eligible.length < count) eligible = pool.filter(function (p) { return p.pos === pos && p.apps > 0; });
      eligible.sort(function (a, b) { return b.avgRating - a.avgRating || b.goals - a.goals; });
      return eligible.slice(0, count);
    }
    var teamOfSeason = []
      .concat(pickBest('GK', 1))
      .concat(pickBest('DEF', 4))
      .concat(pickBest('MID', 3))
      .concat(pickBest('FWD', 3));

    return {
      season: season,
      goldenBoot: goldenBoot,
      playmaker: playmaker,
      goldenGlove: goldenGlove,
      managerOfSeason: managerOfSeason,
      teamOfSeason: teamOfSeason
    };
  };

  /* ========================================================================
     PHASE 16: SMART BEST-FIT XI, FATIGUE ROTATION & LIVE/HALFTIME ASSISTANT
     ======================================================================== */
  M.pickBestFitXI = function (roster, formation, managerPerks) {
    var form = M.FORMATIONS[formation] || M.FORMATIONS['4-3-3'];
    var healthy = roster.filter(function (p) { return (p.injuredWeeks || 0) === 0; });
    roster.forEach(function (p) { p.starter = false; p.slotIndex = -1; });

    var used = {};
    form.slots.forEach(function (slot) {
      // Priority 1: Healthy, >= 78% fitness, 100% natural positional fit, highest OVR
      var tier1 = healthy.filter(function (p) {
        return !used[p.id] && p.fitness >= 78 && M.getPositionalFit(p.pos, slot.role, managerPerks).pct === 100;
      }).sort(function (a, b) { return M.computePlayerOverall(b) - M.computePlayerOverall(a) || b.fitness - a.fitness; });

      // Priority 2: Healthy, 100% natural fit (any fitness), highest OVR * fitness
      var tier2 = healthy.filter(function (p) {
        return !used[p.id] && M.getPositionalFit(p.pos, slot.role, managerPerks).pct === 100;
      }).sort(function (a, b) { return (M.computePlayerOverall(b) * b.fitness) - (M.computePlayerOverall(a) * a.fitness); });

      // Priority 3: Best remaining healthy player by fit * OVR * fitness
      var tier3 = healthy.filter(function (p) { return !used[p.id]; }).sort(function (a, b) {
        var sa = M.computePlayerOverall(a) * M.getPositionalFit(a.pos, slot.role, managerPerks).mult * (0.5 + 0.5 * a.fitness / 100);
        var sb = M.computePlayerOverall(b) * M.getPositionalFit(b.pos, slot.role, managerPerks).mult * (0.5 + 0.5 * b.fitness / 100);
        return sb - sa;
      });

      var pick = tier1[0] || tier2[0] || tier3[0];
      if (pick) {
        pick.starter = true;
        pick.slotIndex = slot.idx;
        pick.regStatus = 'xi';
        used[pick.id] = true;
      }
    });

    // Register top 7 non-starters onto Matchday Bench
    var nonStarters = roster.filter(function (p) { return !p.starter; }).sort(function (a, b) {
      var ia = (a.injuredWeeks || 0) > 0 ? -1 : 0, ib = (b.injuredWeeks || 0) > 0 ? -1 : 0;
      if (ia !== ib) return ib - ia;
      return (M.computePlayerOverall(b) * (0.6 + 0.4 * b.fitness / 100)) - (M.computePlayerOverall(a) * (0.6 + 0.4 * a.fitness / 100));
    });
    nonStarters.forEach(function (p, i) { p.regStatus = i < 7 ? 'bench' : 'reserve'; });
  };

  M.rotateTiredStarters = function (roster, formation, managerPerks, threshold) {
    var cut = threshold || 75;
    var form = M.FORMATIONS[formation] || M.FORMATIONS['4-3-3'];
    var rotated = 0;
    var starters = roster.filter(function (p) { return p.starter; });

    starters.forEach(function (st) {
      if (st.fitness >= cut && (st.injuredWeeks || 0) === 0) return;
      var slot = form.slots[st.slotIndex];
      if (!slot) return;

      var pool = roster.filter(function (p) {
        return !p.starter && (p.injuredWeeks || 0) === 0 && p.fitness > st.fitness + 5;
      }).sort(function (a, b) {
        var fa = M.getPositionalFit(a.pos, slot.role, managerPerks).mult;
        var fb = M.getPositionalFit(b.pos, slot.role, managerPerks).mult;
        if (fb !== fa) return fb - fa;
        return (b.fitness * 0.6 + M.computePlayerOverall(b) * 0.4) - (a.fitness * 0.6 + M.computePlayerOverall(a) * 0.4);
      });

      var rep = pool[0];
      if (rep && M.getPositionalFit(rep.pos, slot.role, managerPerks).mult >= 0.85) {
        var prevReg = rep.regStatus;
        rep.starter = true;
        rep.slotIndex = st.slotIndex;
        rep.regStatus = 'xi';
        st.starter = false;
        st.slotIndex = -1;
        st.regStatus = prevReg === 'bench' ? 'bench' : 'reserve';
        rotated += 1;
      }
    });
    return rotated;
  };

  MatchEngine.prototype.getTacticalDiagnosis = function () {
    var hG = this.score.home, aG = this.score.away;
    var hXg = this.stats.xg.home, aXg = this.stats.xg.away;
    var totPoss = Math.max(1, this.stats.possTicks.home + this.stats.possTicks.away);
    var homePoss = Math.round((this.stats.possTicks.home / totPoss) * 100);
    var avgFit = this.homeOnPitch.reduce(function (s, p) { return s + p.fitness; }, 0) / Math.max(1, this.homeOnPitch.length);

    if (aXg > hXg + 0.45 || aG > hG) {
      if (this.homeTactics.defensiveLine >= 65) {
        return {
          headline: 'Exposed Behind High Line (' + aXg.toFixed(2) + ' xGA)',
          detail: this.opponent.name + ' is finding space behind your defenders. Drop Line -14 and switch to Counter.',
          actionLabel: 'Drop Line & Compact',
          adjustments: { defensiveLine: Math.max(26, this.homeTactics.defensiveLine - 14), pressing: Math.max(35, this.homeTactics.pressing - 10), shout: 'drop-counter' }
        };
      }
      return {
        headline: 'Trailing on Score/Chances (' + hG + '–' + aG + ')',
        detail: 'Low shot creation (' + hXg.toFixed(2) + ' xG). Push Mentality +14 and Exploit Flanks to stretch their block.',
        actionLabel: 'Push Higher & Stretch',
        adjustments: { mentality: Math.min(88, this.homeTactics.mentality + 14), tempo: Math.min(82, this.homeTactics.tempo + 10), shout: 'exploit-flanks' }
      };
    }

    if (hG > aG && this.minute >= 45) {
      return {
        headline: 'Protecting a Lead (' + hG + '–' + aG + ' · Avg Fit ' + Math.round(avgFit) + '%)',
        detail: 'Control possession and reduce stamina burn by slowing tempo and tightening your defensive line.',
        actionLabel: 'Slow Tempo & Lock Down',
        adjustments: { tempo: Math.max(30, this.homeTactics.tempo - 14), defensiveLine: Math.max(32, this.homeTactics.defensiveLine - 10), shout: 'slow-tempo' }
      };
    }

    if (avgFit < 66) {
      return {
        headline: 'Squad Fatigue Rising (Avg Fit ' + Math.round(avgFit) + '%)',
        detail: 'Red-zone injury risk is climbing. Ease Pressing -15 and slow Tempo to protect tired legs.',
        actionLabel: 'Conserve Stamina',
        adjustments: { pressing: Math.max(30, this.homeTactics.pressing - 15), tempo: Math.max(34, this.homeTactics.tempo - 10), shout: 'slow-tempo' }
      };
    }

    if (hXg < 0.45 && this.minute >= 30) {
      return {
        headline: 'Struggling to Break Through (' + hXg.toFixed(2) + ' xG · ' + homePoss + '% Poss)',
        detail: 'Your build-up is stalling outside the box. Raise Mentality +12 and Tempo +10 to force vertical runs.',
        actionLabel: 'Boost Attacking Tempo',
        adjustments: { mentality: Math.min(85, this.homeTactics.mentality + 12), tempo: Math.min(82, this.homeTactics.tempo + 10), shout: 'push-higher' }
      };
    }

    return {
      headline: 'Balanced Control (' + hXg.toFixed(2) + ' vs ' + aXg.toFixed(2) + ' xG)',
      detail: 'Shape is holding well (' + homePoss + '% possession). Push wide overloads to turn pressure into goals.',
      actionLabel: 'Exploit Flanks',
      adjustments: { mentality: Math.min(78, this.homeTactics.mentality + 6), shout: 'exploit-flanks' }
    };
  };
})(window.Meadowline);
