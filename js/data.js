/* ==========================================================================
   Meadowline — Phase 3 Data Model
   Formations, Positional Fit, Outfield Tactical Roles, RPG Traits,
   Manager 3-Branch Skill Tree, 16-Player Roster, 6-Club League, Prospects
   ========================================================================== */

window.Meadowline = window.Meadowline || {};

(function (M) {
  'use strict';

  /* ------------------------------------------------------------------------
     1. FORMATIONS (4-3-3, 4-4-2, 3-5-2, 4-2-3-1)
     ------------------------------------------------------------------------ */
  M.FORMATIONS = {
    '4-3-3': {
      name: '4-3-3',
      desc: 'Balanced width with a three-man midfield and high wingers.',
      slots: [
        { idx: 0,  label: 'GK',  role: 'GK',  x: 0.07, y: 0.50, defaultTacticalRole: 'standard' },
        { idx: 1,  label: 'LB',  role: 'DEF', x: 0.24, y: 0.16, defaultTacticalRole: 'inverted-fb' },
        { idx: 2,  label: 'LCB', role: 'DEF', x: 0.21, y: 0.38, defaultTacticalRole: 'ball-playing-def' },
        { idx: 3,  label: 'RCB', role: 'DEF', x: 0.21, y: 0.62, defaultTacticalRole: 'standard' },
        { idx: 4,  label: 'RB',  role: 'DEF', x: 0.24, y: 0.84, defaultTacticalRole: 'standard' },
        { idx: 5,  label: 'CDM', role: 'MID', x: 0.43, y: 0.50, defaultTacticalRole: 'anchor-mid' },
        { idx: 6,  label: 'LCM', role: 'MID', x: 0.50, y: 0.27, defaultTacticalRole: 'box-to-box' },
        { idx: 7,  label: 'RCM', role: 'MID', x: 0.50, y: 0.73, defaultTacticalRole: 'adv-playmaker' },
        { idx: 8,  label: 'LW',  role: 'FWD', x: 0.72, y: 0.18, defaultTacticalRole: 'inside-fwd' },
        { idx: 9,  label: 'ST',  role: 'FWD', x: 0.77, y: 0.50, defaultTacticalRole: 'pressing-fwd' },
        { idx: 10, label: 'RW',  role: 'FWD', x: 0.72, y: 0.82, defaultTacticalRole: 'inside-fwd' }
      ]
    },
    '4-4-2': {
      name: '4-4-2',
      desc: 'Classic two-bank defensive structure with a twin-striker partnership.',
      slots: [
        { idx: 0,  label: 'GK',  role: 'GK',  x: 0.07, y: 0.50, defaultTacticalRole: 'standard' },
        { idx: 1,  label: 'LB',  role: 'DEF', x: 0.23, y: 0.15, defaultTacticalRole: 'standard' },
        { idx: 2,  label: 'LCB', role: 'DEF', x: 0.21, y: 0.38, defaultTacticalRole: 'ball-playing-def' },
        { idx: 3,  label: 'RCB', role: 'DEF', x: 0.21, y: 0.62, defaultTacticalRole: 'standard' },
        { idx: 4,  label: 'RB',  role: 'DEF', x: 0.23, y: 0.85, defaultTacticalRole: 'inverted-fb' },
        { idx: 5,  label: 'LM',  role: 'MID', x: 0.49, y: 0.16, defaultTacticalRole: 'box-to-box' },
        { idx: 6,  label: 'LCM', role: 'MID', x: 0.46, y: 0.39, defaultTacticalRole: 'anchor-mid' },
        { idx: 7,  label: 'RCM', role: 'MID', x: 0.46, y: 0.61, defaultTacticalRole: 'adv-playmaker' },
        { idx: 8,  label: 'RM',  role: 'MID', x: 0.49, y: 0.84, defaultTacticalRole: 'box-to-box' },
        { idx: 9,  label: 'LST', role: 'FWD', x: 0.75, y: 0.37, defaultTacticalRole: 'pressing-fwd' },
        { idx: 10, label: 'RST', role: 'FWD', x: 0.75, y: 0.63, defaultTacticalRole: 'inside-fwd' }
      ]
    },
    '3-5-2': {
      name: '3-5-2',
      desc: 'Back three with wing-backs and midfield numerical superiority.',
      slots: [
        { idx: 0,  label: 'GK',  role: 'GK',  x: 0.07, y: 0.50, defaultTacticalRole: 'standard' },
        { idx: 1,  label: 'LCB', role: 'DEF', x: 0.22, y: 0.26, defaultTacticalRole: 'ball-playing-def' },
        { idx: 2,  label: 'CCB', role: 'DEF', x: 0.20, y: 0.50, defaultTacticalRole: 'standard' },
        { idx: 3,  label: 'RCB', role: 'DEF', x: 0.22, y: 0.74, defaultTacticalRole: 'ball-playing-def' },
        { idx: 4,  label: 'LWB', role: 'MID', x: 0.46, y: 0.13, defaultTacticalRole: 'box-to-box' },
        { idx: 5,  label: 'CDM', role: 'MID', x: 0.42, y: 0.50, defaultTacticalRole: 'anchor-mid' },
        { idx: 6,  label: 'LCM', role: 'MID', x: 0.52, y: 0.32, defaultTacticalRole: 'box-to-box' },
        { idx: 7,  label: 'RCM', role: 'MID', x: 0.52, y: 0.68, defaultTacticalRole: 'adv-playmaker' },
        { idx: 8,  label: 'RWB', role: 'MID', x: 0.46, y: 0.87, defaultTacticalRole: 'box-to-box' },
        { idx: 9,  label: 'LST', role: 'FWD', x: 0.76, y: 0.37, defaultTacticalRole: 'pressing-fwd' },
        { idx: 10, label: 'RST', role: 'FWD', x: 0.76, y: 0.63, defaultTacticalRole: 'inside-fwd' }
      ]
    },
    '4-2-3-1': {
      name: '4-2-3-1',
      desc: 'Double pivot shielding the defense behind a creative attacking trio.',
      slots: [
        { idx: 0,  label: 'GK',  role: 'GK',  x: 0.07, y: 0.50, defaultTacticalRole: 'standard' },
        { idx: 1,  label: 'LB',  role: 'DEF', x: 0.23, y: 0.15, defaultTacticalRole: 'inverted-fb' },
        { idx: 2,  label: 'LCB', role: 'DEF', x: 0.21, y: 0.38, defaultTacticalRole: 'ball-playing-def' },
        { idx: 3,  label: 'RCB', role: 'DEF', x: 0.21, y: 0.62, defaultTacticalRole: 'standard' },
        { idx: 4,  label: 'RB',  role: 'DEF', x: 0.23, y: 0.85, defaultTacticalRole: 'standard' },
        { idx: 5,  label: 'LDM', role: 'MID', x: 0.40, y: 0.37, defaultTacticalRole: 'anchor-mid' },
        { idx: 6,  label: 'RDM', role: 'MID', x: 0.40, y: 0.63, defaultTacticalRole: 'box-to-box' },
        { idx: 7,  label: 'LAM', role: 'MID', x: 0.61, y: 0.20, defaultTacticalRole: 'adv-playmaker' },
        { idx: 8,  label: 'CAM', role: 'MID', x: 0.60, y: 0.50, defaultTacticalRole: 'adv-playmaker' },
        { idx: 9,  label: 'RAM', role: 'MID', x: 0.61, y: 0.80, defaultTacticalRole: 'box-to-box' },
        { idx: 10, label: 'ST',  role: 'FWD', x: 0.78, y: 0.50, defaultTacticalRole: 'pressing-fwd' }
      ]
    }
  };

  /* ------------------------------------------------------------------------
     2. SELECTABLE OUTFIELD TACTICAL ROLES & PHASE-BASED OFFSETS
     ------------------------------------------------------------------------ */
  M.SLOT_ROLES = {
    'standard': {
      id: 'standard', name: 'Standard', short: 'STD', allowedPos: ['GK', 'DEF', 'MID', 'FWD'],
      desc: 'Balanced positional discipline in both phases.',
      inPoss: { dx: 0, dyCenter: 0 }, outPoss: { dx: 0, dyCenter: 0 }
    },
    'ball-playing-def': {
      id: 'ball-playing-def', name: 'Ball-Playing DEF', short: 'BPD', allowedPos: ['DEF'],
      desc: '+10% Passing & progressive buildup; steps into midfield in possession.',
      inPoss: { dx: 0.06, dyCenter: 0.05 }, outPoss: { dx: -0.01, dyCenter: 0 }
    },
    'inverted-fb': {
      id: 'inverted-fb', name: 'Inverted FB', short: 'IFB', allowedPos: ['DEF'],
      desc: '+7% Passing & Composure; tucks inside into midfield in possession.',
      inPoss: { dx: 0.09, dyCenter: 0.40 }, outPoss: { dx: -0.01, dyCenter: 0 }
    },
    'anchor-mid': {
      id: 'anchor-mid', name: 'Anchor MID', short: 'ANC', allowedPos: ['MID'],
      desc: '+10% Defending & halves opponent counter-attack threat; holds deep.',
      inPoss: { dx: -0.06, dyCenter: 0.25 }, outPoss: { dx: -0.09, dyCenter: 0.30 }
    },
    'box-to-box': {
      id: 'box-to-box', name: 'Box-to-Box', short: 'B2B', allowedPos: ['MID'],
      desc: '+6% Pace, Defending & Finishing; surges forward & tracks back deep.',
      inPoss: { dx: 0.10, dyCenter: 0 }, outPoss: { dx: -0.08, dyCenter: 0 }
    },
    'adv-playmaker': {
      id: 'adv-playmaker', name: 'Adv. Playmaker', short: 'APM', allowedPos: ['MID'],
      desc: '+12% Passing & chance creation; floats into zone 14 in possession.',
      inPoss: { dx: 0.10, dyCenter: 0.18 }, outPoss: { dx: 0.03, dyCenter: 0 }
    },
    'inside-fwd': {
      id: 'inside-fwd', name: 'Inside FWD', short: 'IF', allowedPos: ['FWD'],
      desc: '+10% Finishing & sharper box xG; cuts inside toward goal in possession.',
      inPoss: { dx: 0.05, dyCenter: 0.36 }, outPoss: { dx: -0.03, dyCenter: -0.08 }
    },
    'pressing-fwd': {
      id: 'pressing-fwd', name: 'Pressing FWD', short: 'PF', allowedPos: ['FWD'],
      desc: '+6% opponent build-up turnover chance; harries defenders out of possession.',
      inPoss: { dx: 0.03, dyCenter: 0.05 }, outPoss: { dx: 0.09, dyCenter: 0.15 }
    }
  };

  M.createDefaultSlotRoles = function () {
    var map = {};
    Object.keys(M.FORMATIONS).forEach(function (fKey) {
      map[fKey] = M.FORMATIONS[fKey].slots.map(function (s) {
        return s.defaultTacticalRole || 'standard';
      });
    });
    return map;
  };

  /* ------------------------------------------------------------------------
     3. POSITIONAL FIT MULTIPLIER (modified by Manager 'squad-harmony' perk)
     ------------------------------------------------------------------------ */
  M.getPositionalFit = function (playerPos, slotRole, managerPerks) {
    var harmony = Array.isArray(managerPerks) && managerPerks.indexOf('squad-harmony') !== -1;
    if (playerPos === slotRole) {
      return { mult: 1.00, pct: 100, label: 'Natural', cls: 'fit-natural' };
    }
    if (playerPos === 'GK' || slotRole === 'GK') {
      var uMult = harmony ? 0.78 : 0.70;
      return { mult: uMult, pct: Math.round(uMult * 100), label: 'Unfamiliar', cls: 'fit-unfamiliar' };
    }
    var adjacent =
      (playerPos === 'DEF' && slotRole === 'MID') ||
      (playerPos === 'MID' && slotRole === 'DEF') ||
      (playerPos === 'MID' && slotRole === 'FWD') ||
      (playerPos === 'FWD' && slotRole === 'MID');
    if (adjacent) {
      var aMult = harmony ? 0.92 : 0.85;
      return { mult: aMult, pct: Math.round(aMult * 100), label: 'Adjacent', cls: 'fit-adjacent' };
    }
    var fMult = harmony ? 0.78 : 0.70;
    return { mult: fMult, pct: Math.round(fMult * 100), label: 'Unfamiliar', cls: 'fit-unfamiliar' };
  };

  /* ------------------------------------------------------------------------
     4. RPG PLAYER TRAITS
     ------------------------------------------------------------------------ */
  M.TRAITS = {
    'press-resistant': {
      id: 'press-resistant', name: 'Press-Resistant', short: 'Press-Res',
      desc: 'Halves (-50%) composure penalty under high pressing.',
      roles: ['GK', 'DEF', 'MID', 'FWD']
    },
    'engine': {
      id: 'engine', name: 'Engine', short: 'Engine',
      desc: 'Reduces match fitness drain by 22% every minute.',
      roles: ['DEF', 'MID', 'FWD']
    },
    'clinical': {
      id: 'clinical', name: 'Clinical', short: 'Clinical',
      desc: '+12% effective Finishing & sharper box conversion.',
      roles: ['MID', 'FWD']
    },
    'ironman': {
      id: 'ironman', name: 'Ironman', short: 'Ironman',
      desc: 'Halves (-50%) injury risk, even below 55% fitness.',
      roles: ['GK', 'DEF', 'MID', 'FWD']
    },
    'playmaker': {
      id: 'playmaker', name: 'Playmaker', short: 'Playmaker',
      desc: '+10% effective Passing & higher progression rate.',
      roles: ['GK', 'DEF', 'MID']
    },
    'sweeper': {
      id: 'sweeper', name: 'Sweeper', short: 'Sweeper',
      desc: '+10% effective Defending & stronger interceptions.',
      roles: ['GK', 'DEF', 'MID']
    }
  };

  /* ------------------------------------------------------------------------
     5. MANAGER RPG 3-BRANCH SKILL TREE
     ------------------------------------------------------------------------ */
  M.MANAGER_BRANCHES = [
    {
      id: 'tactician',
      name: 'Tactician',
      subtitle: 'Scouting & Match Craft',
      perks: [
        {
          id: 'opp-report',
          name: 'Detailed Opposition Report',
          cost: 1,
          desc: 'Reveals opponent\'s exact tactical slider setup in Scouting & grants +4% team Passing.'
        },
        {
          id: 'halftime-maestro',
          name: 'Locker Room Maestro',
          cost: 1,
          requires: 'opp-report',
          desc: 'Half-Time Team Talk buffs are 40% stronger with half the trade-off penalty.'
        }
      ]
    },
    {
      id: 'sports-science',
      name: 'Sports Science',
      subtitle: 'Conditioning & Injury Prevention',
      perks: [
        {
          id: 'redzone-shield',
          name: 'Load Management',
          cost: 1,
          desc: '-15% Red-Zone injury risk whenever a player\'s Fitness drops below 55%.'
        },
        {
          id: 'cryo-recovery',
          name: 'Cryo Recovery Protocol',
          cost: 1,
          requires: 'redzone-shield',
          desc: '+6% extra between-matchday fitness recovery for every squad player.'
        }
      ]
    },
    {
      id: 'man-management',
      name: 'Man-Management',
      subtitle: 'Youth Development & Cohesion',
      perks: [
        {
          id: 'youth-xp',
          name: 'Youth Academy Focus',
          cost: 1,
          desc: '+10% match XP for developing players (Lvl ≤ 3) & higher-ceiling Pre-Season prospects.'
        },
        {
          id: 'squad-harmony',
          name: 'Squad Harmony',
          cost: 1,
          requires: 'youth-xp',
          desc: 'Eases out-of-position fit (85%→92%, 70%→78%) & adds +4 Composure across the XI.'
        }
      ]
    }
  ];

  /* ------------------------------------------------------------------------
     6. HALF-TIME TEAM TALKS (Minute 45)
     ------------------------------------------------------------------------ */
  M.HALFTIME_TALKS = [
    {
      id: 'tactical-adjust',
      name: 'Tactical Adjustment',
      badge: 'Calm · Composure',
      desc: '+10% Composure & +8% Passing in the 2nd half (resists high pressing). Trade-off: slightly more cautious shot tempo.'
    },
    {
      id: 'fire-up',
      name: 'Fire Them Up',
      badge: 'Intense · Pressing',
      desc: '+14% Pressing intensity & +10% Finishing in the 2nd half. Trade-off: +18% higher stamina drain per minute.'
    },
    {
      id: 'pace-yourselves',
      name: 'Pace Yourselves',
      badge: 'Measured · Recovery',
      desc: '-25% stamina drain & -25% injury risk in the 2nd half. Trade-off: -8% pressing intensity.'
    }
  ];

  /* ------------------------------------------------------------------------
     6B. WEATHER CONDITIONS, SET-PIECE ROUTINES, CHEMISTRY LINKS & CUP BRACKET
     ------------------------------------------------------------------------ */
  M.WEATHER_TYPES = {
    'clear': {
      id: 'clear', name: 'Clear', icon: '☀',
      desc: 'Crisp turf and calm air — balanced passing and stamina.',
      drainMult: 1.00, longPassMult: 1.00, tempoBonus: 0, shotVar: 1.00
    },
    'light-rain': {
      id: 'light-rain', name: 'Light Rain', icon: '🌧',
      desc: 'Slick surface speeds up ball zip (+4% tempo), slight slip risk for keepers & passers.',
      drainMult: 1.04, longPassMult: 0.97, tempoBonus: 0.04, shotVar: 1.04
    },
    'heavy-turf': {
      id: 'heavy-turf', name: 'Heavy Turf', icon: '💧',
      desc: 'Sodden pitch raises stamina drain (+14%) and slows high-tempo long passes (-6%).',
      drainMult: 1.14, longPassMult: 0.94, tempoBonus: -0.03, shotVar: 0.98
    },
    'breezy': {
      id: 'breezy', name: 'Breezy', icon: '〰',
      desc: 'Swirling crosswind adds variance to long shots & aerial balls; favors short buildup.',
      drainMult: 1.02, longPassMult: 0.96, tempoBonus: 0, shotVar: 0.94
    }
  };

  M.pickMatchWeather = function (seedNum) {
    var keys = Object.keys(M.WEATHER_TYPES);
    var idx = Math.abs(Math.floor((seedNum * 13 + Math.random() * 4))) % keys.length;
    return keys[idx];
  };

  M.SET_PIECE_ROUTINES = {
    'near-post': {
      id: 'near-post', name: 'Near-Post Delivery',
      desc: 'Whipped near-post ball for attacking runners (+0.07 set-piece xG).'
    },
    'cutback': {
      id: 'cutback', name: 'Edge-of-Box Cutback',
      desc: 'Low pull-back to composed midfielders (+10% on-target accuracy).'
    },
    'short-corner': {
      id: 'short-corner', name: 'Short Corner',
      desc: 'Retains possession cleanly (+12% control, minimal counter-attack risk).'
    }
  };

  // Adjacent slot pairs per formation for Pairwise Chemistry
  M.FORMATION_LINKS = {
    '4-3-3':   [[1,2],[2,3],[3,4],[2,5],[3,5],[5,6],[5,7],[6,8],[7,10],[6,9],[7,9],[8,9],[9,10]],
    '4-4-2':   [[1,2],[2,3],[3,4],[1,5],[2,6],[3,7],[4,8],[5,6],[6,7],[7,8],[6,9],[7,10],[9,10]],
    '3-5-2':   [[1,2],[2,3],[1,4],[2,5],[3,8],[4,6],[5,6],[5,7],[7,8],[6,9],[7,10],[9,10]],
    '4-2-3-1': [[1,2],[2,3],[3,4],[2,5],[3,6],[5,6],[5,8],[6,8],[7,8],[8,9],[7,10],[8,10],[9,10]]
  };

  M.chemKey = function (idA, idB) {
    return idA < idB ? (idA + '|' + idB) : (idB + '|' + idA);
  };

  // 3-Round Meadowline Cup Bracket (6 clubs: 2 QFs + 2 Byes -> 2 SFs -> 1 Final)
  // Triggered after League Matchday 3 (QF), Matchday 6 (SF), and Matchday 9 (Final)
  M.createCupBracket = function () {
    var rivals = M.CLUBS.filter(function (c) { return !c.isUser; }).map(function (c) { return c.id; });
    // Shuffle rivals lightly
    for (var i = rivals.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = rivals[i]; rivals[i] = rivals[j]; rivals[j] = tmp;
    }
    return {
      roundIdx: 0, // 0: QF (after MD3), 1: SF (after MD6), 2: Final (after MD9), 3: Done
      champion: null,
      qf: [
        { home: M.USER_CLUB_ID, away: rivals[0], homeGoals: null, awayGoals: null, penHome: null, penAway: null, winner: null },
        { home: rivals[1], away: rivals[2], homeGoals: null, awayGoals: null, penHome: null, penAway: null, winner: null }
      ],
      byes: [rivals[3], rivals[4]],
      sf: [
        { home: null, away: rivals[3], homeGoals: null, awayGoals: null, penHome: null, penAway: null, winner: null },
        { home: null, away: rivals[4], homeGoals: null, awayGoals: null, penHome: null, penAway: null, winner: null }
      ],
      final: { home: null, away: null, homeGoals: null, awayGoals: null, penHome: null, penAway: null, winner: null }
    };
  };

  /* ------------------------------------------------------------------------
     7. 24-PLAYER SQUAD DEPTH (11 XI · 7 BENCH · 6 RESERVES/U-21) & GENERATOR
     ------------------------------------------------------------------------ */
  M.EXTRA_SQUAD_DEPTH = [
    { id: 'p17', number: 24, name: 'L. Lindqvist', pos: 'GK', role: 'U-21 Sweeper Keeper', age: 19, isYouth: true,
      pace: 58, passing: 68, defending: 68, finishing: 22, stamina: 74, composure: 70,
      fitness: 100, injuryProneness: 20, injuredWeeks: 0,
      level: 1, xp: 30, xpToNext: 90, traits: [], starter: false, slotIndex: -1, regStatus: 'reserve' },
    { id: 'p18', number: 16, name: 'M. Lindner', pos: 'DEF', role: 'Ball-Playing CB', age: 25, isYouth: false,
      pace: 69, passing: 72, defending: 74, finishing: 41, stamina: 79, composure: 73,
      fitness: 98, injuryProneness: 28, injuredWeeks: 0,
      level: 2, xp: 40, xpToNext: 100, traits: [], starter: false, slotIndex: -1, regStatus: 'bench' },
    { id: 'p19', number: 22, name: 'T. Boateng', pos: 'DEF', role: 'Wing-Back', age: 20, isYouth: true,
      pace: 83, passing: 67, defending: 68, finishing: 49, stamina: 84, composure: 65,
      fitness: 100, injuryProneness: 30, injuredWeeks: 0,
      level: 2, xp: 35, xpToNext: 100, traits: [], starter: false, slotIndex: -1, regStatus: 'bench' },
    { id: 'p20', number: 26, name: 'S. Holm', pos: 'DEF', role: 'U-21 Center-Back', age: 18, isYouth: true,
      pace: 68, passing: 65, defending: 70, finishing: 38, stamina: 78, composure: 69,
      fitness: 100, injuryProneness: 22, injuredWeeks: 0,
      level: 1, xp: 25, xpToNext: 90, traits: [], starter: false, slotIndex: -1, regStatus: 'reserve' },
    { id: 'p21', number: 20, name: 'F. Delacroix', pos: 'MID', role: 'Anchor Mid', age: 26, isYouth: false,
      pace: 64, passing: 74, defending: 76, finishing: 50, stamina: 82, composure: 76,
      fitness: 99, injuryProneness: 27, injuredWeeks: 0,
      level: 2, xp: 50, xpToNext: 100, traits: [], starter: false, slotIndex: -1, regStatus: 'reserve' },
    { id: 'p22', number: 27, name: 'K. Watanabe', pos: 'MID', role: 'U-21 Playmaker', age: 19, isYouth: true,
      pace: 74, passing: 75, defending: 58, finishing: 64, stamina: 76, composure: 73,
      fitness: 100, injuryProneness: 26, injuredWeeks: 0,
      level: 1, xp: 40, xpToNext: 90, traits: [], starter: false, slotIndex: -1, regStatus: 'reserve' },
    { id: 'p23', number: 21, name: 'E. Osei-Bonsu', pos: 'FWD', role: 'Inverted Winger', age: 20, isYouth: true,
      pace: 86, passing: 68, defending: 44, finishing: 71, stamina: 81, composure: 64,
      fitness: 100, injuryProneness: 33, injuredWeeks: 0,
      level: 2, xp: 35, xpToNext: 100, traits: [], starter: false, slotIndex: -1, regStatus: 'reserve' },
    { id: 'p24', number: 29, name: 'N. Lindstrom', pos: 'FWD', role: 'U-21 Pressing FWD', age: 18, isYouth: true,
      pace: 80, passing: 64, defending: 50, finishing: 73, stamina: 83, composure: 66,
      fitness: 100, injuryProneness: 24, injuredWeeks: 0,
      level: 1, xp: 20, xpToNext: 90, traits: [], starter: false, slotIndex: -1, regStatus: 'reserve' }
  ];

  M.createInitialRoster = function () {
    var core = [
      { id: 'p1', number: 1, name: 'H. Lindholm', pos: 'GK', role: 'Sweeper Keeper', age: 27,
        pace: 56, passing: 72, defending: 77, finishing: 28, stamina: 76, composure: 80,
        fitness: 98, injuryProneness: 22, injuredWeeks: 0,
        level: 3, xp: 65, xpToNext: 120, traits: [], starter: true, slotIndex: 0, regStatus: 'xi' },
      { id: 'p2', number: 13, name: 'T. Navarro', pos: 'GK', role: 'Shot Stopper', age: 24,
        pace: 50, passing: 61, defending: 73, finishing: 24, stamina: 72, composure: 71,
        fitness: 100, injuryProneness: 28, injuredWeeks: 0,
        level: 2, xp: 20, xpToNext: 100, traits: [], starter: false, slotIndex: -1, regStatus: 'bench' },

      { id: 'p3', number: 2, name: 'K. Okafor', pos: 'DEF', role: 'Attacking Full-Back', age: 23,
        pace: 81, passing: 70, defending: 71, finishing: 51, stamina: 82, composure: 64,
        fitness: 96, injuryProneness: 34, injuredWeeks: 0,
        level: 3, xp: 75, xpToNext: 120, traits: [], starter: true, slotIndex: 1, regStatus: 'xi' },
      { id: 'p4', number: 4, name: 'M. Vermeer', pos: 'DEF', role: 'Ball-Playing CB', age: 26,
        pace: 66, passing: 76, defending: 79, finishing: 42, stamina: 77, composure: 82,
        fitness: 97, injuryProneness: 26, injuredWeeks: 0,
        level: 4, xp: 50, xpToNext: 140, traits: ['press-resistant'], starter: true, slotIndex: 2, regStatus: 'xi' },
      { id: 'p5', number: 5, name: 'D. Kowalski', pos: 'DEF', role: 'Stopper CB', age: 28,
        pace: 63, passing: 62, defending: 81, finishing: 44, stamina: 79, composure: 68,
        fitness: 94, injuryProneness: 46, injuredWeeks: 0,
        level: 3, xp: 80, xpToNext: 120, traits: [], starter: true, slotIndex: 3, regStatus: 'xi' },
      { id: 'p6', number: 3, name: 'S. Takahashi', pos: 'DEF', role: 'Inverted Full-Back', age: 24,
        pace: 76, passing: 75, defending: 72, finishing: 50, stamina: 80, composure: 77,
        fitness: 95, injuryProneness: 30, injuredWeeks: 0,
        level: 3, xp: 45, xpToNext: 120, traits: [], starter: true, slotIndex: 4, regStatus: 'xi' },
      { id: 'p7', number: 15, name: 'R. Alvarez', pos: 'DEF', role: 'Utility Defender', age: 25,
        pace: 71, passing: 67, defending: 73, finishing: 45, stamina: 84, composure: 66,
        fitness: 100, injuryProneness: 24, injuredWeeks: 0,
        level: 2, xp: 50, xpToNext: 100, traits: [], starter: false, slotIndex: -1, regStatus: 'bench' },

      { id: 'p8', number: 6, name: 'E. Sorensen', pos: 'MID', role: 'Deep Playmaker', age: 27,
        pace: 65, passing: 83, defending: 74, finishing: 58, stamina: 81, composure: 85,
        fitness: 97, injuryProneness: 25, injuredWeeks: 0,
        level: 4, xp: 85, xpToNext: 140, traits: ['playmaker'], starter: true, slotIndex: 5, regStatus: 'xi' },
      { id: 'p9', number: 8, name: 'J. Mensah', pos: 'MID', role: 'Box-to-Box', age: 25,
        pace: 76, passing: 74, defending: 72, finishing: 67, stamina: 87, composure: 70,
        fitness: 95, injuryProneness: 38, injuredWeeks: 0,
        level: 3, xp: 90, xpToNext: 120, traits: ['engine'], starter: true, slotIndex: 6, regStatus: 'xi' },
      { id: 'p10', number: 10, name: 'L. Bellini', pos: 'MID', role: 'Advanced Playmaker', age: 24,
        pace: 73, passing: 81, defending: 56, finishing: 74, stamina: 71, composure: 79,
        fitness: 91, injuryProneness: 58, injuredWeeks: 0,
        level: 3, xp: 75, xpToNext: 120, traits: [], starter: true, slotIndex: 7, regStatus: 'xi' },
      { id: 'p11', number: 14, name: 'A. Petrov', pos: 'MID', role: 'Ball-Winning Mid', age: 26,
        pace: 68, passing: 69, defending: 78, finishing: 54, stamina: 86, composure: 62,
        fitness: 100, injuryProneness: 32, injuredWeeks: 0,
        level: 2, xp: 60, xpToNext: 100, traits: [], starter: false, slotIndex: -1, regStatus: 'bench' },
      { id: 'p12', number: 18, name: 'N. Diallo', pos: 'MID', role: 'Mezzala', age: 21, isYouth: true,
        pace: 79, passing: 73, defending: 63, finishing: 66, stamina: 78, composure: 58,
        fitness: 99, injuryProneness: 44, injuredWeeks: 0,
        level: 2, xp: 45, xpToNext: 100, traits: [], starter: false, slotIndex: -1, regStatus: 'bench' },

      { id: 'p13', number: 11, name: 'C. Ferreira', pos: 'FWD', role: 'Inside Forward', age: 23,
        pace: 85, passing: 71, defending: 46, finishing: 77, stamina: 76, composure: 61,
        fitness: 93, injuryProneness: 52, injuredWeeks: 0,
        level: 3, xp: 80, xpToNext: 120, traits: [], starter: true, slotIndex: 8, regStatus: 'xi' },
      { id: 'p14', number: 9, name: 'O. Bergstrom', pos: 'FWD', role: 'Complete Striker', age: 26,
        pace: 77, passing: 70, defending: 48, finishing: 82, stamina: 78, composure: 78,
        fitness: 96, injuryProneness: 35, injuredWeeks: 0,
        level: 4, xp: 70, xpToNext: 140, traits: ['clinical'], starter: true, slotIndex: 9, regStatus: 'xi' },
      { id: 'p15', number: 7, name: 'Y. Al-Mansoor', pos: 'FWD', role: 'Direct Winger', age: 22,
        pace: 84, passing: 73, defending: 49, finishing: 72, stamina: 79, composure: 67,
        fitness: 94, injuryProneness: 41, injuredWeeks: 0,
        level: 3, xp: 70, xpToNext: 120, traits: [], starter: true, slotIndex: 10, regStatus: 'xi' },
      { id: 'p16', number: 19, name: 'I. Novak', pos: 'FWD', role: 'Poacher', age: 25,
        pace: 74, passing: 63, defending: 40, finishing: 79, stamina: 73, composure: 74,
        fitness: 100, injuryProneness: 62, injuredWeeks: 0,
        level: 2, xp: 50, xpToNext: 100, traits: [], starter: false, slotIndex: -1, regStatus: 'bench' }
    ];
    return core.concat(M.EXTRA_SQUAD_DEPTH.map(function (p) { return Object.assign({}, p, { traits: [] }); }));
  };

  // Pre-season candidate generator (3 Youth Prospects + 3 Free Agents)
  M.generatePreseasonCandidates = function (seasonNum, managerPerks) {
    var youthBoost = Array.isArray(managerPerks) && managerPerks.indexOf('youth-xp') !== -1 ? 4 : 0;
    var firstInitials = ['A.', 'E.', 'L.', 'M.', 'S.', 'K.', 'T.', 'N.', 'R.', 'D.', 'F.', 'J.'];
    var lastNames = ['Halvorsen', 'Cordero', 'Bennani', 'Vargas', 'Kessler', 'Osei', 'Nystrom', 'Ito', 'Serrano', 'Bauer', 'Kone', 'Lombardi'];
    var used = {};
    function randName() {
      for (var tries = 0; tries < 20; tries++) {
        var nm = firstInitials[Math.floor(Math.random() * firstInitials.length)] + ' ' + lastNames[Math.floor(Math.random() * lastNames.length)];
        if (!used[nm]) { used[nm] = true; return nm; }
      }
      return 'J. Mercer';
    }
    function rInt(min, max) { return Math.floor(min + Math.random() * (max - min + 1)); }

    function makeCandidate(kind, pos, idx) {
      var isYouth = kind === 'youth';
      var base = isYouth ? (67 + youthBoost) : 73;
      var num = 20 + ((seasonNum * 7 + idx * 3) % 75);
      var roleLabel = pos === 'DEF' ? (isYouth ? 'Academy Full-Back' : 'Veteran Center-Back')
        : pos === 'MID' ? (isYouth ? 'Academy Playmaker' : 'Seasoned Anchor')
        : (isYouth ? 'Academy Winger' : 'Clinical Striker');

      var traitPool = pos === 'DEF' ? ['sweeper', 'ironman', 'press-resistant']
        : pos === 'MID' ? ['playmaker', 'engine', 'press-resistant']
        : ['clinical', 'engine', 'press-resistant'];

      return {
        id: 'cand_s' + seasonNum + '_' + kind + '_' + idx,
        candidateKind: kind,
        number: num,
        name: randName(),
        pos: pos,
        role: roleLabel,
        pace: Math.min(92, base + (pos === 'FWD' ? rInt(6, 13) : rInt(-2, 8))),
        passing: Math.min(92, base + (pos === 'MID' ? rInt(6, 12) : rInt(-4, 6))),
        defending: Math.min(92, base + (pos === 'DEF' ? rInt(6, 12) : rInt(-18, 2))),
        finishing: Math.min(92, base + (pos === 'FWD' ? rInt(6, 12) : rInt(-18, 2))),
        stamina: Math.min(92, base + rInt(2, 11)),
        composure: Math.min(92, base + (isYouth ? rInt(-4, 6) : rInt(4, 11))),
        fitness: 100,
        injuryProneness: rInt(20, 44),
        injuredWeeks: 0,
        level: isYouth ? 1 : 3,
        xp: 0,
        xpToNext: isYouth ? 90 : 120,
        traits: isYouth ? (youthBoost > 0 ? [traitPool[idx % traitPool.length]] : []) : [traitPool[idx % traitPool.length]],
        starter: false,
        slotIndex: -1
      };
    }

    return [
      makeCandidate('youth', 'DEF', 0),
      makeCandidate('youth', 'MID', 1),
      makeCandidate('youth', 'FWD', 2),
      makeCandidate('free', 'DEF', 3),
      makeCandidate('free', 'MID', 4),
      makeCandidate('free', 'FWD', 5)
    ];
  };

  /* ------------------------------------------------------------------------
     8. 6-CLUB LEAGUE, CURATED PALETTES, PROCEDURAL SVG CRESTS & KIT CLASHES
     ------------------------------------------------------------------------ */
  M.USER_CLUB_ID = 'alderbrook';

  M.TWILIGHT_SWATCHES = [
    { name: 'Mist Blue',    hex: '#6BA3BE' },
    { name: 'Terracotta',   hex: '#D4846A' },
    { name: 'Sage Emerald', hex: '#6DA888' },
    { name: 'Slate Indigo', hex: '#7889B3' },
    { name: 'Warm Ochre',   hex: '#C89B54' },
    { name: 'Dusty Plum',   hex: '#B87D8E' },
    { name: 'Deep Slate',   hex: '#2E4D5C' },
    { name: 'Forest Pine',  hex: '#2B523D' },
    { name: 'Burnt Clay',   hex: '#7E4332' },
    { name: 'Warm Cream',   hex: '#E6E1D6' }
  ];

  M.KIT_PATTERNS = [
    { id: 'shoulder-yoke',    name: 'Shoulder Yoke' },
    { id: 'solid',            name: 'Solid' },
    { id: 'vertical-stripes', name: 'Vertical Stripes' },
    { id: 'diagonal-sash',    name: 'Diagonal Sash' },
    { id: 'center-hoop',      name: 'Center Hoop' },
    { id: 'halves',           name: 'Split Halves' }
  ];

  M.CREST_SHAPES = [
    { id: 'shield',           name: 'Royal Shield' },
    { id: 'laurel',           name: 'Botanical Laurel' },
    { id: 'crown',            name: 'Imperial Crown' },
    { id: 'diamond',          name: 'Heraldic Diamond' },
    { id: 'botanical-circle', name: 'Botanical Circle' },
    { id: 'heater',           name: 'Classic Heater' },
    { id: 'pentagon',         name: 'Modern Pentagon' },
    { id: 'split-pennant',    name: 'Split Pennant' },
    { id: 'chevron-crest',    name: 'Chevron Crest' },
    { id: 'laurel-oval',      name: 'Laurel Oval' }
  ];

  M.MANAGER_PHILOSOPHIES = [
    { id: 'Gegenpress',     name: 'Gegenpress',     formation: '4-3-3',   tactics: { mentality: 72, pressing: 84, tempo: 76, defensiveLine: 78 }, bonus: '+5% Pressing & Transition Tempo familiarity' },
    { id: 'Tiki-Taka',      name: 'Tiki-Taka',      formation: '4-2-3-1', tactics: { mentality: 62, pressing: 60, tempo: 34, defensiveLine: 68 }, bonus: '+5% Short Passing & Composure familiarity' },
    { id: 'Counter-Attack', name: 'Counter-Attack', formation: '3-5-2',   tactics: { mentality: 42, pressing: 38, tempo: 84, defensiveLine: 32 }, bonus: '+5% Counter Surge & Direct Tempo familiarity' },
    { id: 'Catenaccio',     name: 'Catenaccio',     formation: '4-4-2',   tactics: { mentality: 34, pressing: 32, tempo: 52, defensiveLine: 26 }, bonus: '+5% Low-Block Compactness & Defending familiarity' },
    { id: 'Balanced',       name: 'Balanced',       formation: '4-3-3',   tactics: { mentality: 55, pressing: 55, tempo: 52, defensiveLine: 52 }, bonus: '+4% All-Phase Tactical Adaptability' }
  ];

  M.MANAGER_NATIONALITIES = ['ENG', 'ESP', 'GER', 'FRA', 'ITA', 'NED', 'POR', 'BRA', 'ARG', 'SWE', 'JPN', 'USA'];

  M.DEFAULT_MANAGER_PROFILE = {
    name: 'E. Vance',
    nationality: 'ENG',
    philosophy: 'Balanced'
  };

  M.CREST_MOTIFS = [
    { id: 'leaf-wave',     name: 'Leaf & River Wave' },
    { id: 'wing-compass',  name: 'Wing Compass' },
    { id: 'bridge-arches', name: 'Twin Bridge Arches' },
    { id: 'v-chevron',     name: 'Interlocking V' },
    { id: 'anvil-bars',    name: 'Anvil & Iron Bars' },
    { id: 'solar-arc',     name: 'Solar Arc' }
  ];

  M.DEFAULT_USER_IDENTITY = {
    name: 'Alderbrook FC',
    short: 'ALD',
    primary: '#6BA3BE',
    secondary: '#2E4D5C',
    changePrimary: '#E6E1D6',
    changeSecondary: '#2E4D5C',
    pattern: 'shoulder-yoke',
    crestShape: 'botanical-circle',
    crestMotif: 'leaf-wave'
  };

  M.CLUBS = [
    {
      id: 'alderbrook', name: 'Alderbrook FC', short: 'ALD', isUser: true,
      identity: 'Adaptive', formation: '4-3-3', cohesion: 76, physicality: 75, discipline: 76,
      primary: '#6BA3BE', secondary: '#2E4D5C', changePrimary: '#E6E1D6', changeSecondary: '#2E4D5C',
      pattern: 'shoulder-yoke', crestShape: 'botanical-circle', crestMotif: 'leaf-wave'
    },
    {
      id: 'opp1', name: 'Kestrel Harbor', short: 'KES', identity: 'High-Press', formation: '4-3-3',
      aiArchetype: 'Gegenpresser', weakestZone: 'High Line Space (Lofted Balls)', dangerMan: 'V. Richter',
      cohesion: 74, physicality: 82, discipline: 71,
      primary: '#D4846A', secondary: '#7E4332', changePrimary: '#DFD4BE', changeSecondary: '#7E4332',
      pattern: 'diagonal-sash', crestShape: 'chevron-crest', crestMotif: 'wing-compass',
      tactics: { mentality: 70, pressing: 86, tempo: 80, defensiveLine: 82 },
      summary: 'Gegenpresser: Relentless early counter-press; vulnerable to lofted balls behind the high line and late-game fatigue after 65\'.',
      threats: [
        { name: 'V. Richter', role: 'Pressing Forward', stat: 'PAC 83 · FIN 79', note: 'Hunts loose back-passes and triggers the press.' },
        { name: 'B. Hoyer', role: 'Ball-Winner', stat: 'DEF 81 · PHY 85', note: 'Harries midfielders; heavy tackles test fitness.' },
        { name: 'M. Kante-Silva', role: 'Right Winger', stat: 'PAC 86 · PAS 73', note: 'Attacks space immediately after turnovers.' }
      ],
      rosterNames: ['G. Braun', 'L. Weber', 'F. Hartmann', 'P. Krull', 'A. Beck', 'B. Hoyer', 'T. Seidel', 'J. Lindner', 'M. Kante-Silva', 'V. Richter', 'E. Brandt']
    },
    {
      id: 'opp2', name: 'Stonebridge Rovers', short: 'STN', identity: 'Low-Block Counter', formation: '4-4-2',
      aiArchetype: 'Low-Block Pragmatist', weakestZone: 'Wide Flanks (Crosses/Cutbacks)', dangerMan: 'R. Vance',
      cohesion: 79, physicality: 86, discipline: 84,
      primary: '#7889B3', secondary: '#353E54', changePrimary: '#DFE4EE', changeSecondary: '#353E54',
      pattern: 'vertical-stripes', crestShape: 'heater', crestMotif: 'bridge-arches',
      tactics: { mentality: 34, pressing: 30, tempo: 72, defensiveLine: 26 },
      summary: 'Low-Block Pragmatist: Ultra-compact 2-bank defense that concedes 60%+ possession and springs vertical counters on turnovers.',
      threats: [
        { name: 'K. McAllister', role: 'Target Striker', stat: 'FIN 81 · PHY 88', note: 'Holds up direct balls and finishes half-chances.' },
        { name: 'R. Vance', role: 'Counter Winger', stat: 'PAC 88 · FIN 75', note: 'Punishes high defensive lines on transitions.' },
        { name: 'C. O’Donnell', role: 'Center-Back', stat: 'DEF 84 · CMP 78', note: 'Dominates the box and organizes the low block.' }
      ],
      rosterNames: ['S. Doyle', 'M. Byrne', 'C. O’Donnell', 'G. Reid', 'T. Fraser', 'D. Walsh', 'H. Kerr', 'P. Murray', 'R. Vance', 'K. McAllister', 'J. Nolan']
    },
    {
      id: 'opp3', name: 'Valverde Union', short: 'VAL', identity: 'Possession', formation: '4-2-3-1',
      aiArchetype: 'Possession Purist', weakestZone: 'Wide Trap Channels (Mark Playmaker)', dangerMan: 'D. Morales',
      cohesion: 85, physicality: 65, discipline: 82,
      primary: '#6DA888', secondary: '#2B523D', changePrimary: '#E3EAE4', changeSecondary: '#2B523D',
      pattern: 'center-hoop', crestShape: 'pentagon', crestMotif: 'v-chevron',
      tactics: { mentality: 62, pressing: 58, tempo: 30, defensiveLine: 68 },
      summary: 'Possession Purist: Patient horizontal switches through Inverted FB + Adv. Playmaker; disrupted by Wide Trap & tight marking.',
      threats: [
        { name: 'D. Morales', role: 'Regista', stat: 'PAS 87 · CMP 88', note: 'Dictates tempo; rarely rattled under pressure.' },
        { name: 'S. Ibarra', role: 'False Nine', stat: 'PAS 82 · FIN 80', note: 'Drops between lines to create overloads.' },
        { name: 'A. Delgado', role: 'Left Interior', stat: 'PAS 81 · PAC 77', note: 'Late runs into the half-space.' }
      ],
      rosterNames: ['R. Castillo', 'P. Vega', 'M. Herrera', 'I. Soler', 'J. Pardo', 'D. Morales', 'A. Delgado', 'L. Fuentes', 'C. Reyes', 'S. Ibarra', 'N. Blanco']
    },
    {
      id: 'opp4', name: 'Northgate Iron', short: 'NGI', identity: 'Direct Wing-Play', formation: '3-5-2',
      aiArchetype: 'Direct Wing-Play', weakestZone: 'Central Channel (Anchor MID Cover)', dangerMan: 'O. Bakker',
      cohesion: 77, physicality: 89, discipline: 75,
      primary: '#C89B54', secondary: '#42392C', changePrimary: '#EAE0CC', changeSecondary: '#42392C',
      pattern: 'halves', crestShape: 'split-pennant', crestMotif: 'anvil-bars',
      tactics: { mentality: 68, pressing: 74, tempo: 78, defensiveLine: 62 },
      summary: 'Direct Wing-Play: Targets wide channels with heavy crosses & cutbacks; countered by an Anchor MID and compact box defense.',
      threats: [
        { name: 'E. Gundersen', role: 'Box-to-Box', stat: 'STA 90 · DEF 82', note: 'Covers every blade of grass for 90 minutes.' },
        { name: 'H. Vance-Cole', role: 'Power Forward', stat: 'FIN 83 · PAC 81', note: 'Thrives on crosses and second balls.' },
        { name: 'O. Bakker', role: 'Wing-Back', stat: 'PAC 84 · DEF 78', note: 'Overlaps aggressively and whips early crosses.' }
      ],
      rosterNames: ['K. De Vries', 'O. Bakker', 'T. Lind', 'M. Jansen', 'R. Smit', 'E. Gundersen', 'J. Vos', 'P. Kuiper', 'L. Visser', 'H. Vance-Cole', 'D. Bos']
    },
    {
      id: 'opp5', name: 'Solstice Athletic', short: 'SOL', identity: 'Chameleon', formation: '4-3-3',
      aiArchetype: 'Chameleon Tactician', weakestZone: 'Early Transitions (Adapts at 30\' & 60\')', dangerMan: 'A. Renard',
      cohesion: 87, physicality: 73, discipline: 85,
      primary: '#B87D8E', secondary: '#52313B', changePrimary: '#EFE3E7', changeSecondary: '#52313B',
      pattern: 'solid', crestShape: 'laurel-oval', crestMotif: 'solar-arc',
      tactics: { mentality: 66, pressing: 66, tempo: 54, defensiveLine: 68 },
      summary: 'Chameleon Tactician: Dynamically adapts sliders & shape at 30\' and 60\' to exploit your buildup focus and weakest flank.',
      threats: [
        { name: 'A. Renard', role: 'Playmaker', stat: 'PAS 88 · CMP 86', note: 'Threads incisive passes through narrow gaps.' },
        { name: 'K. Diagne', role: 'Inside Forward', stat: 'PAC 87 · FIN 84', note: 'Cuts inside with ruthless efficiency.' },
        { name: 'L. Moreau', role: 'Sweeper CB', stat: 'DEF 84 · PAS 81', note: 'Starts attacks from the halfway line.' }
      ],
      rosterNames: ['H. Laurent', 'T. Simon', 'L. Moreau', 'B. Garnier', 'R. Mercier', 'A. Renard', 'C. Perrin', 'J. Chevalier', 'K. Diagne', 'M. Girard', 'E. Faure']
    }
  ];

  // Apply customized user identity to the live Alderbrook club record
  M.applyUserClubIdentity = function (identity) {
    var userClub = M.CLUBS[0];
    if (!userClub || !identity) return;
    userClub.name = (identity.name || 'Alderbrook FC').trim() || 'Alderbrook FC';
    var customShort = (identity.short || identity.code || '').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
    userClub.short = customShort || userClub.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'ALD';
    userClub.primary = identity.primary || identity.primaryColor || '#6BA3BE';
    userClub.secondary = identity.secondary || identity.secondaryColor || '#2E4D5C';
    userClub.pattern = identity.pattern || 'shoulder-yoke';
    userClub.crestShape = identity.crestShape || 'shield';
    userClub.crestMotif = identity.crestMotif || 'leaf-wave';
  };

  function hexToRgb(hex) {
    var h = (hex || '#6BA3BE').replace('#', '');
    if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    var n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  M.colorDistance = function (hexA, hexB) {
    var a = hexToRgb(hexA), b = hexToRgb(hexB);
    return Math.hypot((a.r - b.r) * 0.9, (a.g - b.g) * 1.1, (a.b - b.b) * 0.8);
  };

  M.getContrastText = function (hex) {
    var c = hexToRgb(hex);
    var lum = (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255;
    return lum > 0.52 ? '#0F1412' : '#F2EFE9';
  };

  // Resolve kit clashes automatically + assign distinct Goalkeeper kits
  M.resolveMatchKits = function (homeClub, awayClub) {
    var homeKit = {
      primary: homeClub.primary || '#6BA3BE',
      secondary: homeClub.secondary || '#2E4D5C',
      pattern: homeClub.pattern || 'shoulder-yoke'
    };
    var clash = M.colorDistance(homeKit.primary, awayClub.primary || '#D4846A') < 96;
    var awayKit = {
      primary: clash ? (awayClub.changePrimary || '#E6E1D6') : (awayClub.primary || '#D4846A'),
      secondary: clash ? (awayClub.changeSecondary || '#42392C') : (awayClub.secondary || '#7E4332'),
      pattern: awayClub.pattern || 'solid',
      usingChangeKit: clash
    };

    // Distinct muted goalkeeper kits avoiding outfield clash
    var gkCandidates = ['#C9A255', '#7DA87B', '#B695C0', '#D9A75A'];
    function pickGk(excludeA, excludeB) {
      for (var i = 0; i < gkCandidates.length; i++) {
        if (M.colorDistance(gkCandidates[i], excludeA) > 85 && M.colorDistance(gkCandidates[i], excludeB) > 85) {
          return gkCandidates[i];
        }
      }
      return '#C9A255';
    }
    var homeGk = pickGk(homeKit.primary, awayKit.primary);
    var awayGk = pickGk(awayKit.primary, homeGk);

    return {
      home: homeKit,
      away: awayKit,
      homeGk: { primary: homeGk, secondary: '#1B2420', pattern: 'solid' },
      awayGk: { primary: awayGk, secondary: '#1B2420', pattern: 'solid' }
    };
  };

  // Procedural Ornate Heraldic 2D RPG SVG Crest Generator (viewBox 0 0 64 64)
  var _crestUid = 0;
  M.renderClubCrest = function (clubOrId, size, override) {
    var c = typeof clubOrId === 'string' ? M.getClubById(clubOrId) : clubOrId;
    if (!c) c = M.CLUBS[0];
    var sz = size || 28;
    var p = (override && override.primary) || c.primary || '#6BA3BE';
    var s = (override && override.secondary) || c.secondary || '#2E4D5C';
    var shape = (override && override.crestShape) || c.crestShape || 'heater';
    var motif = (override && override.crestMotif) || c.crestMotif || 'leaf-wave';
    var mono = ((override && override.short) || c.short || 'FC').slice(0, 3).toUpperCase();
    var uid = 'cr' + (++_crestUid);

    var shapeD = '';
    if (shape === 'botanical-circle' || shape === 'laurel') {
      shapeD = 'M32,12 A21,21 0 1,0 32,54 A21,21 0 1,0 32,12 Z';
    } else if (shape === 'diamond') {
      shapeD = 'M32,9 L53,33 L32,56 L11,33 Z';
    } else if (shape === 'pentagon') {
      shapeD = 'M32,11 L52,23 L45,51 L19,51 L12,23 Z';
    } else if (shape === 'split-pennant') {
      shapeD = 'M13,13 H51 V39 L32,55 L13,39 Z';
    } else if (shape === 'chevron-crest' || shape === 'crown') {
      shapeD = 'M12,16 L32,10 L52,16 V36 L32,55 L12,36 Z';
    } else if (shape === 'laurel-oval') {
      shapeD = 'M32,11 C44,11 51,20 51,33 C51,45 43,54 32,54 C21,54 13,45 13,33 C13,20 20,11 32,11 Z';
    } else {
      shapeD = 'M13,13 Q32,9 51,13 V32 C51,44 42,51 32,55 C22,51 13,44 13,32 Z';
    }

    var defs =
      '<defs>' +
        '<linearGradient id="' + uid + '_bg" x1="0%" y1="0%" x2="100%" y2="100%">' +
          '<stop offset="0%" stop-color="' + p + '" />' +
          '<stop offset="100%" stop-color="' + s + '" />' +
        '</linearGradient>' +
        '<linearGradient id="' + uid + '_gold" x1="0%" y1="0%" x2="100%" y2="100%">' +
          '<stop offset="0%" stop-color="#FFF0C2" />' +
          '<stop offset="42%" stop-color="#E2B55A" />' +
          '<stop offset="78%" stop-color="#B8832D" />' +
          '<stop offset="100%" stop-color="#F5DC93" />' +
        '</linearGradient>' +
        '<linearGradient id="' + uid + '_gloss" x1="0%" y1="0%" x2="0%" y2="100%">' +
          '<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.38" />' +
          '<stop offset="48%" stop-color="#FFFFFF" stop-opacity="0.04" />' +
          '<stop offset="100%" stop-color="#000000" stop-opacity="0.32" />' +
        '</linearGradient>' +
        '<clipPath id="' + uid + '_clip"><path d="' + shapeD + '"/></clipPath>' +
      '</defs>';

    // Ornate Gilded Laurel Wreath & Crown Finial
    var laurels =
      '<g fill="none" stroke="url(#' + uid + '_gold)" stroke-width="1.5" stroke-linecap="round" opacity="0.92">' +
        '<path d="M12,46 C5,39 4,26 10,17"/>' +
        '<path d="M52,46 C59,39 60,26 54,17"/>' +
        '<path d="M8,38 L4,35 M6,31 L3,28 M8,24 L6,20"/>' +
        '<path d="M56,38 L60,35 M58,31 L61,28 M56,24 L58,20"/>' +
      '</g>' +
      '<path d="M23,11 L25,5.5 L29,8.5 L32,4 L35,8.5 L39,5.5 L41,11 Z" fill="url(#' + uid + '_gold)" stroke="#23190B" stroke-width="0.7" stroke-linejoin="round"/>';

    // Shield Field with Heraldic Stripes, Filigree Inner Frame & Specular Gloss
    var shieldLayer =
      '<g clip-path="url(#' + uid + '_clip)">' +
        '<path d="' + shapeD + '" fill="url(#' + uid + '_bg)"/>' +
        '<path d="M32,8 H64 V64 H32 Z" fill="' + s + '" fill-opacity="0.28"/>' +
        '<path d="M8,8 L64,56" stroke="#FFFFFF" stroke-opacity="0.09" stroke-width="7"/>' +
        '<path d="M0,8 H64 V31 Q32,37 0,31 Z" fill="url(#' + uid + '_gloss)"/>' +
      '</g>' +
      '<path d="' + shapeD + '" fill="none" stroke="url(#' + uid + '_gold)" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<path d="' + shapeD + '" fill="none" stroke="#FFF0C2" stroke-opacity="0.38" stroke-width="0.9" transform="translate(32,33) scale(0.84) translate(-32,-33)"/>';

    var motifSvg = '';
    if (motif === 'leaf-wave') {
      motifSvg =
        '<path d="M32,17 C39,21 40,30 32,37 C24,30 25,21 32,17 Z" fill="#F6F1E5" stroke="#18201C" stroke-width="0.9"/>' +
        '<line x1="32" y1="20" x2="32" y2="35" stroke="#B8832D" stroke-width="1.2"/>' +
        '<path d="M19,40 Q25.5,36 32,40 T45,40" fill="none" stroke="url(#' + uid + '_gold)" stroke-width="2.4" stroke-linecap="round"/>';
    } else if (motif === 'wing-compass') {
      motifSvg =
        '<polygon points="32,16 36.5,27.5 47,30 36.5,33 32,44 27.5,33 17,30 27.5,27.5" fill="#F6F1E5" stroke="#18201C" stroke-width="0.8"/>' +
        '<circle cx="32" cy="30" r="3.4" fill="url(#' + uid + '_gold)" stroke="#18201C" stroke-width="0.7"/>';
    } else if (motif === 'bridge-arches') {
      motifSvg =
        '<path d="M17,40 V28 H47 V40 M19.5,40 A6.2,6.5 0 0,1 32,40 M32,40 A6.2,6.5 0 0,1 44.5,40" fill="none" stroke="#F6F1E5" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<line x1="17" y1="23" x2="47" y2="23" stroke="url(#' + uid + '_gold)" stroke-width="2.4" stroke-linecap="round"/>';
    } else if (motif === 'v-chevron') {
      motifSvg =
        '<polyline points="19,21 32,39 45,21" fill="none" stroke="#F6F1E5" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<polyline points="23,17 32,29 41,17" fill="none" stroke="url(#' + uid + '_gold)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>';
    } else if (motif === 'anvil-bars') {
      motifSvg =
        '<rect x="18" y="21" width="28" height="4.4" rx="1.5" fill="#F6F1E5"/>' +
        '<rect x="21" y="29" width="22" height="4.4" rx="1.5" fill="url(#' + uid + '_gold)"/>' +
        '<rect x="24" y="37" width="16" height="4.4" rx="1.5" fill="#F6F1E5" fill-opacity="0.9"/>';
    } else {
      motifSvg =
        '<path d="M19,36 A13,13 0 0,1 45,36" fill="none" stroke="url(#' + uid + '_gold)" stroke-width="2.8" stroke-linecap="round"/>' +
        '<circle cx="32" cy="36" r="5" fill="#F6F1E5"/>' +
        '<path d="M32,16 V21 M22,20 L25,24 M42,20 L39,24" stroke="#FFF0C2" stroke-width="2" stroke-linecap="round"/>';
    }

    // Bottom Scroll Ribbon (shown cleanly on crests >= 26px)
    var ribbon = sz >= 26
      ? '<path d="M16,49 Q32,45 48,49 L46,57 Q32,53 18,57 Z" fill="#121C19" stroke="url(#' + uid + '_gold)" stroke-width="1.3"/>' +
        '<text x="32" y="54.2" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.8" font-weight="700" fill="#FFF0C2" letter-spacing="0.8">' + mono + '</text>'
      : '';

    return '<svg class="club-crest" width="' + sz + '" height="' + sz + '" viewBox="0 0 64 64" aria-hidden="true">' +
      defs + laurels + shieldLayer + motifSvg + ribbon + '</svg>';
  };

  M.getClubById = function (id) {
    return M.CLUBS.find(function (c) { return c.id === id; });
  };

  M.generateSchedule = function () {
    var ids = M.CLUBS.map(function (c) { return c.id; });
    var fixed = ids[0];
    var rotating = ids.slice(1);
    var firstHalf = [];

    for (var round = 0; round < 5; round++) {
      var pairs = [];
      var order = [fixed].concat(rotating);
      for (var i = 0; i < 3; i++) {
        var a = order[i];
        var b = order[5 - i];
        var home = (round + i) % 2 === 0 ? a : b;
        var away = home === a ? b : a;
        pairs.push({ home: home, away: away, homeGoals: null, awayGoals: null, played: false });
      }
      firstHalf.push({ matchday: round + 1, fixtures: pairs });
      rotating.unshift(rotating.pop());
    }

    var secondHalf = firstHalf.map(function (md, idx) {
      return {
        matchday: idx + 6,
        fixtures: md.fixtures.map(function (f) {
          return { home: f.away, away: f.home, homeGoals: null, awayGoals: null, played: false };
        })
      };
    });

    return firstHalf.concat(secondHalf);
  };

  M.computeLeagueTable = function (schedule) {
    var rows = {};
    M.CLUBS.forEach(function (c) {
      rows[c.id] = {
        id: c.id, name: c.name, short: c.short, isUser: !!c.isUser,
        mp: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0
      };
    });

    schedule.forEach(function (md) {
      md.fixtures.forEach(function (f) {
        if (!f.played) return;
        var h = rows[f.home];
        var a = rows[f.away];
        h.mp += 1; a.mp += 1;
        h.gf += f.homeGoals; h.ga += f.awayGoals;
        a.gf += f.awayGoals; a.ga += f.homeGoals;
        if (f.homeGoals > f.awayGoals) { h.w += 1; h.pts += 3; a.l += 1; }
        else if (f.homeGoals < f.awayGoals) { a.w += 1; a.pts += 3; h.l += 1; }
        else { h.d += 1; h.pts += 1; a.d += 1; a.pts += 1; }
      });
    });

    return Object.keys(rows).map(function (k) {
      var r = rows[k];
      r.gd = r.gf - r.ga;
      return r;
    }).sort(function (a, b) {
      if (b.pts !== a.pts) return b.pts - a.pts;
      if (b.gd !== a.gd) return b.gd - a.gd;
      if (b.gf !== a.gf) return b.gf - a.gf;
      return a.name.localeCompare(b.name);
    });
  };

  M.DIFFICULTIES = {
    relaxed: {
      id: 'relaxed', name: 'Relaxed', short: 'Relaxed',
      desc: 'Chill, rewarding campaign — softer rivals, gentler fatigue (-25%), and +30% XP.',
      oppRatingDelta: -6, homeAttrMult: 1.07, drainMult: 0.74, injuryMult: 0.60,
      xpMult: 1.30, oppFitMin: 82, oppFitMax: 92, homeConvMult: 1.18, awayConvMult: 1.02
    },
    balanced: {
      id: 'balanced', name: 'Balanced', short: 'Balanced',
      desc: 'Fair tactical challenge — smart lineups & counters win consistently with brisk XP.',
      oppRatingDelta: -3, homeAttrMult: 1.04, drainMult: 0.85, injuryMult: 0.78,
      xpMult: 1.05, oppFitMin: 85, oppFitMax: 94, homeConvMult: 1.14, awayConvMult: 1.06
    },
    hardcore: {
      id: 'hardcore', name: 'Hardcore', short: 'Hardcore',
      desc: 'Tough classic simulation — full-strength rivals and punishing red-zone fatigue.',
      oppRatingDelta: 0, homeAttrMult: 1.00, drainMult: 1.00, injuryMult: 1.00,
      xpMult: 0.92, oppFitMin: 93, oppFitMax: 99, homeConvMult: 1.10, awayConvMult: 1.10
    }
  };

  M.buildOpponentSquad = function (opp, difficultyId) {
    var diff = M.DIFFICULTIES[difficultyId] || M.DIFFICULTIES.balanced;
    var form = M.FORMATIONS[opp.formation || '4-3-3'] || M.FORMATIONS['4-3-3'];
    var base = Math.round((opp.cohesion + opp.discipline) / 2) + diff.oppRatingDelta - 2;
    var fitSpan = Math.max(1, diff.oppFitMax - diff.oppFitMin);
    return opp.rosterNames.map(function (name, idx) {
      var slot = form.slots[idx];
      var pos = slot.role;
      var jitter = ((idx * 7) % 9) - 4;
      var rating = Math.max(58, Math.min(86, base + jitter));
      return {
        id: opp.id + '_p' + idx,
        number: idx + 1,
        name: name,
        pos: pos,
        pace: Math.min(88, rating + (pos === 'FWD' ? 4 : pos === 'GK' ? -18 : 0)),
        passing: Math.min(88, rating + (opp.identity === 'Possession' ? 4 : 0) + (pos === 'MID' ? 3 : 0)),
        defending: Math.min(88, rating + (pos === 'DEF' || pos === 'GK' ? 4 : -14)),
        finishing: Math.min(88, rating + (pos === 'FWD' ? 4 : -18)),
        stamina: Math.min(90, Math.round(opp.physicality * 0.90 + jitter)),
        composure: Math.min(88, Math.round(opp.discipline * 0.92 + jitter + diff.oppRatingDelta * 0.5)),
        fitness: diff.oppFitMin + ((idx * 3) % (fitSpan + 1)),
        injuryProneness: 28,
        injured: false,
        traits: [],
        slotIndex: idx
      };
    });
  };

  M.describeSlider = function (key, val) {
    if (key === 'mentality') {
      if (val < 32) return 'Cautious (' + val + ')';
      if (val < 46) return 'Measured (' + val + ')';
      if (val < 64) return 'Balanced (' + val + ')';
      if (val < 80) return 'Positive (' + val + ')';
      return 'Attacking (' + val + ')';
    }
    if (key === 'pressing') {
      if (val < 32) return 'Stand Off (' + val + ')';
      if (val < 48) return 'Selective (' + val + ')';
      if (val < 66) return 'Mid-Block (' + val + ')';
      if (val < 82) return 'High Press (' + val + ')';
      return 'Gegenpress (' + val + ')';
    }
    if (key === 'tempo') {
      if (val < 34) return 'Patient (' + val + ')';
      if (val < 62) return 'Controlled (' + val + ')';
      if (val < 80) return 'Up-Tempo (' + val + ')';
      return 'Direct (' + val + ')';
    }
    if (key === 'defensiveLine') {
      if (val < 34) return 'Deep (' + val + ')';
      if (val < 64) return 'Standard (' + val + ')';
      if (val < 80) return 'High (' + val + ')';
      return 'Aggressive (' + val + ')';
    }
    return String(val);
  };

  M.injuryLabel = function (val) {
    if (val < 33) return { text: 'Low', cls: 'inj-low' };
    if (val < 50) return { text: 'Mod', cls: 'inj-med' };
    return { text: 'High', cls: 'inj-high' };
  };

  M.fitnessClass = function (fit) {
    if (fit >= 65) return 'fit-good';
    if (fit >= 55) return 'fit-warn';
    return 'fit-risk';
  };

  /* ------------------------------------------------------------------------
     9. PHASE 7: CLUB FINANCES, WAGES, MORALE & FOG-OF-WAR TRANSFER MARKET
     ------------------------------------------------------------------------ */
  M.computePlayerOverall = function (p) {
    if (p.pos === 'GK') return Math.round(p.defending * 0.45 + p.composure * 0.30 + p.passing * 0.25);
    if (p.pos === 'DEF') return Math.round(p.defending * 0.38 + p.pace * 0.20 + p.passing * 0.20 + p.composure * 0.22);
    if (p.pos === 'MID') return Math.round(p.passing * 0.34 + p.composure * 0.26 + p.stamina * 0.20 + p.defending * 0.20);
    return Math.round(p.finishing * 0.36 + p.pace * 0.26 + p.composure * 0.20 + p.passing * 0.18);
  };

  M.computePlayerWage = function (p) {
    var ovr = M.computePlayerOverall(p);
    var lvl = p.level || 2;
    var base = Math.round(1.5 + Math.max(0, ovr - 68) * 0.24 + Math.max(0, lvl - 1) * 0.6);
    return Math.max(2, Math.min(12, base)); // $2k - $12k / wk (~$96k/wk 24-player squad vs $115k cap)
  };

  // Section 11.1: Market Valuation V_player with Age Curve M_age(a)
  M.computePlayerValue = function (p) {
    var ovr20 = Math.max(1, Math.min(20, M.computePlayerOverall(p) / 5));
    var age = typeof p.age === 'number' ? p.age : (p.isYouth || (p.level || 2) <= 1 ? 19 : 25);
    var mAge;
    if (age < 23) mAge = 1.25 - 0.03 * (23 - age);
    else if (age <= 27) mAge = 1.20;
    else mAge = Math.max(0.35, 1.20 - 0.09 * (age - 27));
    var nTraits = Array.isArray(p.traits) ? p.traits.length : 0;
    var lvl = p.level || 1;
    var val = 45 * Math.pow(ovr20 / 10, 2.6) * mAge * (1 + 0.08 * nTraits + 0.04 * (lvl - 1));
    return Math.max(30, Math.round(val / 10) * 10); // $k
  };

  // Non-destructively hydrate existing saves with Phase 6, 7, 8 & 10 player fields + 24-player depth
  M.hydrateRosterPhase7 = function (roster) {
    // Expand legacy 16-player saves to 24-player squad depth non-destructively
    if (roster.length < 22 && Array.isArray(M.EXTRA_SQUAD_DEPTH)) {
      var existingIds = {};
      roster.forEach(function (p) { existingIds[p.id] = true; });
      M.EXTRA_SQUAD_DEPTH.forEach(function (ep) {
        if (!existingIds[ep.id] && roster.length < 24) {
          roster.push(Object.assign({}, ep, { traits: [] }));
        }
      });
    }

    var benchCount = 0;
    roster.forEach(function (p, idx) {
      if (typeof p.age !== 'number') {
        p.age = p.isYouth ? 19 : (p.level >= 4 ? 26 : p.level === 1 ? 19 : 22 + (idx % 6));
      }
      if (typeof p.isYouth !== 'boolean') p.isYouth = p.age <= 21;
      if (typeof p.wage !== 'number') p.wage = M.computePlayerWage(p);
      if (!p.contractType) p.contractType = p.isYouth ? 'Youth' : 'Permanent';
      if (typeof p.morale !== 'number') p.morale = 80;
      if (!p.squadRole) p.squadRole = p.starter ? 'Key Starter' : (p.isYouth ? 'Prospect' : 'Rotation');
      if (typeof p.benchedStreak !== 'number') p.benchedStreak = 0;
      if (p.starter) {
        p.regStatus = 'xi';
      } else {
        if (p.regStatus !== 'bench' && p.regStatus !== 'reserve') {
          p.regStatus = benchCount < 7 ? 'bench' : 'reserve';
        }
        if (p.regStatus === 'bench') {
          if (benchCount < 7) benchCount += 1;
          else p.regStatus = 'reserve';
        }
      }
      // Phase 6B, 13 & All-Season History: Cumulative Career + Current-Season Stats + Season History
      if (!p.career) {
        p.career = {
          apps: 0, minutes: 0, goals: 0, assists: 0, keyPasses: 0, tackles: 0,
          cleanSheets: 0, goalsConceded: 0, xgTotal: 0, seasonsPlayed: 1,
          ratingSum: 0, avgRating: 0, formLast5: [], injuryHistory: []
        };
      } else {
        if (typeof p.career.cleanSheets !== 'number') p.career.cleanSheets = 0;
        if (typeof p.career.goalsConceded !== 'number') p.career.goalsConceded = 0;
        if (typeof p.career.xgTotal !== 'number') p.career.xgTotal = 0;
        if (typeof p.career.seasonsPlayed !== 'number') p.career.seasonsPlayed = 1;
      }
      if (!p.seasonStats) {
        p.seasonStats = {
          apps: p.career.apps || 0, minutes: p.career.minutes || 0,
          goals: p.career.goals || 0, assists: p.career.assists || 0,
          keyPasses: p.career.keyPasses || 0, tackles: p.career.tackles || 0,
          cleanSheets: p.career.cleanSheets || 0, goalsConceded: p.career.goalsConceded || 0,
          xgTotal: p.career.xgTotal || 0, ratingSum: p.career.ratingSum || 0,
          avgRating: p.career.avgRating || 0
        };
      }
      if (!Array.isArray(p.seasonHistory)) p.seasonHistory = [];
      if (!Array.isArray(p.awards)) p.awards = [];
      if (typeof p.dribbling !== 'number') {
        p.dribbling = Math.round((p.pace || 65) * 0.45 + (p.passing || 65) * 0.35 + (p.composure || 65) * 0.20);
      }
    });

    // Guarantee up to 7 Matchday Bench players if fewer than 7 are registered
    if (benchCount < 7) {
      roster.forEach(function (p) {
        if (!p.starter && p.regStatus !== 'bench' && benchCount < 7) {
          p.regStatus = 'bench';
          benchCount += 1;
        }
      });
    }
    return roster;
  };

  /* ------------------------------------------------------------------------
     10. PHASE 6A & 8: TACTICAL PRESETS, GRANULAR STRATEGY & TOUCHLINE SHOUTS
     ------------------------------------------------------------------------ */
  M.TACTICAL_PRESETS = [
    {
      id: 'gegenpress',
      name: 'Gegenpress 4-3-3',
      formation: '4-3-3',
      tactics: { mentality: 72, pressing: 85, tempo: 78, defensiveLine: 80 },
      strategy: { buildUpFocus: 'balanced', pressingTrigger: 'always', markingStyle: 'zonal' },
      slotRoles: ['standard', 'standard', 'ball-playing-def', 'standard', 'standard', 'anchor-mid', 'box-to-box', 'box-to-box', 'inside-fwd', 'pressing-fwd', 'inside-fwd'],
      setPieceRoutine: 'near-post'
    },
    {
      id: 'low-block',
      name: 'Low-Block Counter 3-5-2',
      formation: '3-5-2',
      tactics: { mentality: 35, pressing: 30, tempo: 85, defensiveLine: 28 },
      strategy: { buildUpFocus: 'balanced', pressingTrigger: 'mid-block', markingStyle: 'zonal' },
      slotRoles: ['standard', 'ball-playing-def', 'standard', 'ball-playing-def', 'box-to-box', 'anchor-mid', 'box-to-box', 'adv-playmaker', 'box-to-box', 'pressing-fwd', 'inside-fwd'],
      setPieceRoutine: 'cutback'
    },
    {
      id: 'control-poss',
      name: 'Control Possession 4-2-3-1',
      formation: '4-2-3-1',
      tactics: { mentality: 60, pressing: 58, tempo: 32, defensiveLine: 68 },
      strategy: { buildUpFocus: 'central', pressingTrigger: 'wide-trap', markingStyle: 'zonal' },
      slotRoles: ['standard', 'inverted-fb', 'ball-playing-def', 'standard', 'inverted-fb', 'anchor-mid', 'box-to-box', 'adv-playmaker', 'adv-playmaker', 'adv-playmaker', 'inside-fwd'],
      setPieceRoutine: 'short-corner'
    }
  ];

  M.TOUCHLINE_SHOUTS = [
    { id: 'push-higher', name: 'Push Higher', desc: '+12 Line & +10 Mentality; higher stamina wear' },
    { id: 'slow-tempo', name: 'Slow Tempo & Keep Ball', desc: '+8% pass retention & -12% stamina drain' },
    { id: 'exploit-flanks', name: 'Exploit Flanks', desc: '+18% wide cross & overlap frequency' },
    { id: 'drop-counter', name: 'Drop Deep & Counter', desc: 'Compact low block + counter-attack surge' }
  ];

  M.DEFAULT_MATCH_PLANS = {
    protectLead: true,   // Leading after 65': Line -20, Tempo -15, Mentality -15, Slow Tempo
    chaseLate: true,     // Trailing after 60': Mentality +25, Line +18, Pressing +15, Push Higher
    autoSubFatigue: true // After 55': auto-sub outfielders <54% (or <60% if high injury proneness)
  };

  // Compute live Tactical Counter-Fit Indicator (Phase 8B)
  M.evaluateCounterFit = function (opp, tactics, strategy, slotRoles) {
    var score = 58;
    var tips = [];
    var arch = opp.aiArchetype || opp.identity;
    var hasAnchor = (slotRoles || []).indexOf('anchor-mid') !== -1;

    if (arch === 'Gegenpresser') {
      if (tactics.tempo >= 68) { score += 14; tips.push('High Tempo bypasses their press with lofted balls.'); }
      else tips.push('Raise Tempo (>68) to exploit space behind their high line.');
      if (tactics.pressing <= 65) score += 6;
      if (strategy.buildUpFocus === 'left' || strategy.buildUpFocus === 'right') { score += 6; tips.push('Wide build-up outlets sidestep their central pressing trap.'); }
      else if (strategy.buildUpFocus === 'center') { score -= 5; }
      if (strategy.pressingTrigger === 'mid-block') { score += 7; }
      else if (strategy.pressingTrigger === 'high-gk') { score -= 4; }
      if (strategy.markingStyle === 'tight-danger') { score += 6; }
    } else if (arch === 'Low-Block Pragmatist') {
      if (strategy.buildUpFocus === 'left' || strategy.buildUpFocus === 'right') { score += 14; tips.push('Flank focus stretches their compact 2-bank block.'); }
      else if (strategy.buildUpFocus === 'center') { score -= 6; tips.push('Target flanks or use patient Tempo to unlock the low block.'); }
      else tips.push('Target flanks or use patient Tempo to unlock the low block.');
      if (hasAnchor) { score += 10; tips.push('Anchor MID shields against their vertical counters.'); }
      if (tactics.defensiveLine >= 74) { score -= 12; tips.push('Warning: Very High Line exposes space to R. Vance.'); }
      if (strategy.pressingTrigger === 'high-gk') { score += 5; }
      else if (strategy.pressingTrigger === 'wide-trap') { score += 3; }
      if (strategy.markingStyle === 'tight-danger') { score += 6; }
    } else if (arch === 'Possession Purist') {
      if (strategy.pressingTrigger === 'wide-trap') { score += 14; tips.push('Wide Trap disrupts their horizontal switches.'); }
      else if (strategy.pressingTrigger === 'high-gk') { score += 6; }
      if (strategy.markingStyle === 'tight-danger') { score += 12; tips.push('Tight-marking D. Morales cuts off their midfield engine.'); }
      else tips.push('Try Wide Trap + Tight Mark Danger Man to disrupt Valverde.');
      if (strategy.buildUpFocus === 'center') { score -= 4; }
      else if (strategy.buildUpFocus === 'left' || strategy.buildUpFocus === 'right') { score += 5; }
    } else if (arch === 'Direct Wing-Play') {
      if (hasAnchor) { score += 12; tips.push('Anchor MID protects the box against crosses/cutbacks.'); }
      if (tactics.defensiveLine <= 56) { score += 8; tips.push('Controlled Defensive Line limits wide channel space.'); }
      else tips.push('Drop Defensive Line slightly & deploy an Anchor MID.');
      if (strategy.pressingTrigger === 'wide-trap') { score += 9; tips.push('Wide Trap pins their overlapping wingers near the touchline.'); }
      else if (strategy.pressingTrigger === 'high-gk') { score -= 5; }
      if (strategy.markingStyle === 'tight-danger') { score += 7; }
      if (strategy.buildUpFocus === 'center') { score += 5; }
    } else {
      // Chameleon Tactician
      if (tactics.mentality >= 50 && tactics.mentality <= 70) score += 10;
      if (strategy.pressingTrigger === 'wide-trap' || strategy.pressingTrigger === 'mid-block') score += 6;
      if (strategy.markingStyle === 'tight-danger') score += 7;
      if (strategy.buildUpFocus === 'left' || strategy.buildUpFocus === 'right') score += 5;
      tips.push('Chameleon adapts at 30\' & 60\' — stay ready with Touchline Shouts.');
    }

    score = Math.max(25, Math.min(96, score));
    var label = score >= 76 ? 'Strong Counter-Fit' : score >= 58 ? 'Balanced Matchup' : 'Tactical Risk';
    var cls = score >= 76 ? 'fit-natural' : score >= 58 ? 'fit-adjacent' : 'fit-unfamiliar';
    return { score: score, label: label, cls: cls, tip: tips[0] || '' };
  };

  M.generateTransferMarket = function (seasonNum, tag) {
    var first = ['A.', 'B.', 'C.', 'D.', 'E.', 'F.', 'G.', 'H.', 'I.', 'J.', 'K.', 'L.', 'M.', 'N.', 'O.', 'P.', 'R.', 'S.', 'T.', 'V.'];
    var last = ['Sorenson', 'Bauer', 'Kone', 'Vargas', 'Ito', 'Nystrom', 'Cordero', 'Bennani', 'Kessler', 'Osei', 'Lombardi', 'Serrano', 'Mendes', 'Kovac', 'Lind', 'Reyes', 'Ferreira', 'Diop', 'Novotny', 'Gomez', 'Silva', 'Haddad'];
    var used = {};
    function rInt(min, max) { return Math.floor(min + Math.random() * (max - min + 1)); }
    function rName() {
      for (var t = 0; t < 30; t++) {
        var nm = first[Math.floor(Math.random() * first.length)] + ' ' + last[Math.floor(Math.random() * last.length)];
        if (!used[nm]) { used[nm] = true; return nm; }
      }
      return 'J. Mercer';
    }

    var positions = ['GK', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'MID', 'FWD', 'FWD', 'FWD', 'DEF'];
    var traitPools = {
      GK: ['sweeper', 'press-resistant', 'ironman'],
      DEF: ['sweeper', 'ironman', 'press-resistant', 'engine'],
      MID: ['playmaker', 'engine', 'press-resistant', 'sweeper'],
      FWD: ['clinical', 'engine', 'press-resistant']
    };

    function makeTarget(category, pos, idx) {
      var base = category === 'transfer' ? rInt(68, 81) : (category === 'loan' ? rInt(71, 82) : rInt(64, 75));
      var p = {
        id: 'mkt_' + seasonNum + '_' + tag + '_' + category + '_' + idx,
        marketCategory: category, // 'transfer' | 'loan' | 'free'
        scouted: false,
        number: 20 + ((seasonNum * 11 + idx * 3) % 78),
        name: rName(),
        pos: pos,
        role: pos === 'GK' ? 'Sweeper Keeper' : pos === 'DEF' ? 'Ball-Playing DEF' : pos === 'MID' ? 'Box-to-Box' : 'Inside Forward',
        pace: Math.min(93, Math.max(46, base + (pos === 'FWD' ? rInt(3, 10) : pos === 'GK' ? -16 : rInt(-4, 6)))),
        passing: Math.min(93, Math.max(50, base + (pos === 'MID' ? rInt(3, 10) : rInt(-5, 5)))),
        defending: Math.min(93, Math.max(36, base + (pos === 'DEF' || pos === 'GK' ? rInt(4, 10) : -18 + rInt(0, 8)))),
        finishing: Math.min(93, Math.max(24, base + (pos === 'FWD' ? rInt(4, 10) : -18 + rInt(0, 8)))),
        stamina: Math.min(93, Math.max(60, base + rInt(-2, 10))),
        composure: Math.min(93, Math.max(54, base + rInt(-4, 9))),
        fitness: rInt(88, 100),
        injuryProneness: rInt(18, 56),
        injuredWeeks: 0,
        level: category === 'free' ? rInt(2, 3) : rInt(2, 4),
        xp: 0,
        xpToNext: 120,
        traits: Math.random() < 0.65 ? [traitPools[pos][idx % traitPools[pos].length]] : [],
        morale: 82,
        squadRole: base >= 76 ? 'Key Starter' : 'Rotation',
        benchedStreak: 0,
        contractType: category === 'loan' ? 'Loan' : 'Permanent',
        starter: false,
        slotIndex: -1
      };
      var fullWage = M.computePlayerWage(p);
      p.age = category === 'free' ? rInt(24, 30) : (category === 'loan' ? rInt(19, 24) : rInt(19, 28));
      p.isYouth = p.age <= 21;
      var fullVal = M.computePlayerValue(p);
      p.wage = category === 'loan' ? Math.max(2, Math.round(fullWage * 0.5)) : fullWage; // 50% wage split on loans
      p.fee = category === 'transfer' ? fullVal : (category === 'loan' ? Math.max(20, Math.round((fullVal * 0.14) / 10) * 10) : 0); // Sec 11.1: V_loan = 0.14 * V_player
      // Fog-of-war deterministic range jitter (+/- 5..8 on 100-scale, ~1..2 on 1-20 scale)
      p.fogSeed = (idx * 17 + seasonNum * 7) % 5;
      return p;
    }

    var list = [];
    // 12 Transfer Targets
    for (var i = 0; i < 12; i++) list.push(makeTarget('transfer', positions[i % positions.length], i));
    // 6 Short-Term Loan Options
    var loanPos = ['GK', 'DEF', 'DEF', 'MID', 'MID', 'FWD'];
    for (var j = 0; j < 6; j++) list.push(makeTarget('loan', loanPos[j], j));
    // 4 Free Agents
    var freePos = ['DEF', 'MID', 'MID', 'FWD'];
    for (var k = 0; k < 4; k++) list.push(makeTarget('free', freePos[k], k));

    return list;
  };

  /* ------------------------------------------------------------------------
     11. PHASE 10 & SEC. 11: PERSISTENT RIVAL CLUB DNA & BOUNDED DRIFT
     ------------------------------------------------------------------------ */
  M.createInitialClubDNA = function () {
    var focusMap = {
      opp1: { transferFocus: 'High-Pace Wingers', adaptability: 0.32, transferBudget: 950 },
      opp2: { transferFocus: 'Physical Center-Backs', adaptability: 0.18, transferBudget: 820 },
      opp3: { transferFocus: 'Technical Playmakers', adaptability: 0.22, transferBudget: 1100 },
      opp4: { transferFocus: 'High-Pace Wingers', adaptability: 0.28, transferBudget: 900 },
      opp5: { transferFocus: 'Technical Playmakers', adaptability: 0.40, transferBudget: 1180 }
    };
    var dna = {};
    M.CLUBS.forEach(function (c) {
      if (c.isUser) return;
      var meta = focusMap[c.id] || { transferFocus: 'Technical Playmakers', adaptability: 0.25, transferBudget: 900 };
      var t = c.tactics || { mentality: 55, pressing: 55, tempo: 55, defensiveLine: 55 };
      // Generate persistent 24-player AI club depth (3 GK, 8 DEF, 7 MID, 6 FWD)
      var squad = [];
      var counts = [['GK', 3], ['DEF', 8], ['MID', 7], ['FWD', 6]];
      var avgBase = Math.round((c.cohesion + c.discipline + c.physicality) / 3);
      var pid = 0;
      counts.forEach(function (pair) {
        var pos = pair[0], n = pair[1];
        for (var i = 0; i < n; i++) {
          var tier = i < 2 ? 4 : (i < 4 ? 0 : -5);
          var base = Math.max(58, Math.min(86, avgBase + tier + ((pid * 3) % 5) - 2));
          squad.push({
            id: c.id + '_p' + (++pid),
            name: (c.rosterNames && c.rosterNames[pid - 1]) ? c.rosterNames[pid - 1] : (c.short + ' Squad #' + pid),
            pos: pos,
            age: 19 + ((pid * 5) % 12),
            pace: Math.min(92, Math.max(48, base + (pos === 'FWD' ? 6 : pos === 'GK' ? -15 : 0))),
            passing: Math.min(92, Math.max(50, base + (pos === 'MID' ? 5 : 0))),
            defending: Math.min(92, Math.max(38, base + (pos === 'DEF' || pos === 'GK' ? 6 : -14))),
            finishing: Math.min(92, Math.max(24, base + (pos === 'FWD' ? 6 : -16))),
            stamina: Math.min(92, Math.max(60, base + 2)),
            composure: Math.min(92, Math.max(54, base + 1)),
            injuryProneness: 22 + ((pid * 7) % 34),
            injuredWeeks: 0,
            level: i < 2 ? 3 : 2,
            traits: []
          });
        }
      });

      dna[c.id] = {
        clubId: c.id,
        preferredFormation: c.formation,
        secondaryFormation: null,
        activeFormation: c.formation,
        baseMentality: +(t.mentality / 100).toFixed(2),
        basePressing: +(t.pressing / 100).toFixed(2),
        baseTempo: +(t.tempo / 100).toFixed(2),
        baseLine: +(t.defensiveLine / 100).toFixed(2),
        curMentality: +(t.mentality / 100).toFixed(2),
        curPressing: +(t.pressing / 100).toFixed(2),
        curTempo: +(t.tempo / 100).toFixed(2),
        curLine: +(t.defensiveLine / 100).toFixed(2),
        transferFocus: meta.transferFocus,
        adaptability: meta.adaptability,
        transferBudget: meta.transferBudget,
        squad: squad,
        recentWindowShift: 'Core ' + c.formation + ' identity intact — scouting ' + meta.transferFocus + '.'
      };
    });
    return dna;
  };

  // Sync live M.CLUBS tactical profiles with persisted ClubDNA
  M.applyClubDNA = function (clubDNA) {
    if (!clubDNA) return;
    M.CLUBS.forEach(function (c) {
      if (c.isUser || !clubDNA[c.id]) return;
      var d = clubDNA[c.id];
      c.formation = d.activeFormation || d.preferredFormation;
      c.tactics = {
        mentality: Math.round(d.curMentality * 100),
        pressing: Math.round(d.curPressing * 100),
        tempo: Math.round(d.curTempo * 100),
        defensiveLine: Math.round(d.curLine * 100)
      };
      c.transferFocus = d.transferFocus;
      c.recentWindowShift = d.recentWindowShift;
      c.squadSize = Array.isArray(d.squad) ? d.squad.length : 24;
    });
  };

  // Section 11.2 & 11.3: Between-Window AI Transfers + Mean-Reverting Bounded Tactical Drift
  M.evolveRivalClubsForWindow = function (clubDNA, seasonNum, windowLabel) {
    if (!clubDNA) return;
    var TARGET_DEPTH = { GK: 3, DEF: 8, MID: 8, FWD: 6 };
    var FORMATIONS_LIST = ['4-3-3', '4-4-2', '3-5-2', '4-2-3-1'];
    var first = ['A.', 'B.', 'D.', 'E.', 'F.', 'G.', 'H.', 'I.', 'J.', 'K.', 'L.', 'M.', 'N.', 'O.', 'P.', 'R.', 'S.', 'T.', 'V.'];
    var last = ['Kone', 'Bauer', 'Vargas', 'Ito', 'Nystrom', 'Cordero', 'Bennani', 'Kessler', 'Osei', 'Lombardi', 'Serrano', 'Mendes', 'Kovac', 'Reyes', 'Diop', 'Novotny', 'Haddad'];
    function rInt(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); }
    function clamp01(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

    function dnaAttr20(p, focus) {
      if (focus === 'High-Pace Wingers') return p.pace / 5;
      if (focus === 'Physical Center-Backs') return (p.defending + p.stamina) / 10;
      return (p.passing + p.composure) / 10; // Technical Playmakers
    }

    Object.keys(clubDNA).forEach(function (cid) {
      var d = clubDNA[cid];
      if (!d || !Array.isArray(d.squad)) return;

      // 1. Occasionally sell a top performer or release an aging veteran (realistic churn)
      if (d.squad.length >= 23 && Math.random() < 0.45) {
        d.squad.sort(function (a, b) { return b.age - a.age; });
        var outgoing = d.squad.shift();
        if (outgoing) d.transferBudget += Math.round(M.computePlayerValue(outgoing) * 0.75);
      }

      // 2. Evaluate positional need N_need,g (Section 11.2)
      var bestGroup = 'MID', bestNeed = -1;
      ['GK', 'DEF', 'MID', 'FWD'].forEach(function (g) {
        var grp = d.squad.filter(function (p) { return p.pos === g && (p.injuredWeeks || 0) === 0; });
        grp.sort(function (a, b) { return M.computePlayerOverall(b) - M.computePlayerOverall(a); });
        var top2 = grp.slice(0, 2);
        var oTop2 = top2.length ? (top2.reduce(function (s, p) { return s + M.computePlayerOverall(p) / 5; }, 0) / top2.length) : 12.0;
        var need = Math.max(0, TARGET_DEPTH[g] - grp.length) + 0.45 * Math.max(0, 14.5 - oTop2);
        if (need > bestNeed) { bestNeed = need; bestGroup = g; }
      });

      // 3. Generate 5 candidates in g* and pick highest S_target(k) (Section 11.2)
      var dealsCount = Math.random() < 0.45 ? 2 : 1;
      var signedSummary = '';
      var deltaA20 = 0;
      var signedPos = bestGroup;

      for (var deal = 0; deal < dealsCount; deal++) {
        var pos = deal === 0 ? bestGroup : (d.transferFocus === 'High-Pace Wingers' ? 'FWD' : d.transferFocus === 'Physical Center-Backs' ? 'DEF' : 'MID');
        var existingGroup = d.squad.filter(function (p) { return p.pos === pos; });
        existingGroup.sort(function (a, b) { return M.computePlayerOverall(b) - M.computePlayerOverall(a); });
        var outgoingStarter = existingGroup[0] || null;

        var bestCand = null, bestScore = -999;
        for (var k = 0; k < 5; k++) {
          var base = rInt(69, 83);
          var cand = {
            id: cid + '_tr_' + seasonNum + '_' + deal + '_' + k,
            name: first[rInt(0, first.length - 1)] + ' ' + last[rInt(0, last.length - 1)],
            pos: pos,
            age: rInt(19, 27),
            pace: Math.min(94, Math.max(50, base + (pos === 'FWD' || d.transferFocus === 'High-Pace Wingers' ? rInt(3, 10) : rInt(-4, 5)))),
            passing: Math.min(94, Math.max(52, base + (d.transferFocus === 'Technical Playmakers' ? rInt(4, 10) : rInt(-4, 5)))),
            defending: Math.min(94, Math.max(38, base + (pos === 'DEF' || pos === 'GK' ? rInt(4, 10) : -14))),
            finishing: Math.min(94, Math.max(25, base + (pos === 'FWD' ? rInt(4, 10) : -16))),
            stamina: Math.min(94, Math.max(62, base + rInt(-2, 8))),
            composure: Math.min(94, Math.max(56, base + (d.transferFocus === 'Technical Playmakers' ? rInt(3, 8) : rInt(-3, 6)))),
            injuryProneness: rInt(18, 48),
            injuredWeeks: 0,
            level: rInt(2, 4),
            traits: []
          };
          var o20 = M.computePlayerOverall(cand) / 5;
          var aDna = dnaAttr20(cand, d.transferFocus);
          var inj20 = cand.injuryProneness / 5;
          var val = M.computePlayerValue(cand);
          var sTarget = 0.50 * o20 + 0.35 * aDna + 0.15 * (20 - inj20) - 0.25 * (val / Math.max(200, d.transferBudget));
          if (sTarget > bestScore) { bestScore = sTarget; bestCand = cand; }
        }

        if (bestCand && d.squad.length < 25) {
          d.squad.push(bestCand);
          var cost = Math.min(d.transferBudget, Math.round(M.computePlayerValue(bestCand) * 0.65));
          d.transferBudget = Math.max(350, d.transferBudget - cost);
          if (deal === 0) {
            signedPos = pos;
            if (outgoingStarter) {
              deltaA20 = dnaAttr20(bestCand, d.transferFocus) - dnaAttr20(outgoingStarter, d.transferFocus);
            }
            signedSummary = 'Signed ' + bestCand.pos + ' ' + bestCand.name + ' (OVR ' + M.computePlayerOverall(bestCand) + ')';
          }
        }
      }

      // 4. Bounded Mean-Reverting Tactical Drift (Section 11.3)
      var rho = 0.35;
      var signingShift = deltaA20 >= 2 ? clamp01(0.015 * deltaA20, -0.06, 0.06) : 0;
      function driftSlider(cur, base, signDelta) {
        var eps = ((Math.random() * 0.12) - 0.06) * d.adaptability;
        var next = (1 - rho) * cur + rho * base + eps + signDelta;
        return +clamp01(next, 0.20, 1.00).toFixed(2);
      }

      var prevLine = d.curLine, prevTempo = d.curTempo;
      var dMent = d.transferFocus === 'High-Pace Wingers' ? signingShift * 0.5 : 0;
      var dPress = d.transferFocus === 'Physical Center-Backs' ? -signingShift * 0.5 : signingShift * 0.4;
      var dTempo = d.transferFocus === 'High-Pace Wingers' ? signingShift : (d.transferFocus === 'Technical Playmakers' ? -signingShift * 0.6 : 0);
      var dLine = d.transferFocus === 'High-Pace Wingers' ? signingShift : (d.transferFocus === 'Physical Center-Backs' ? -signingShift * 0.5 : 0);

      d.curMentality = driftSlider(d.curMentality, d.baseMentality, dMent);
      d.curPressing = driftSlider(d.curPressing, d.basePressing, dPress);
      d.curTempo = driftSlider(d.curTempo, d.baseTempo, dTempo);
      d.curLine = driftSlider(d.curLine, d.baseLine, dLine);

      // 20% chance to adopt a secondary formation
      var formNote = '';
      if (Math.random() < 0.20) {
        var alts = FORMATIONS_LIST.filter(function (f) { return f !== d.preferredFormation; });
        d.secondaryFormation = alts[rInt(0, alts.length - 1)];
        d.activeFormation = Math.random() < 0.55 ? d.secondaryFormation : d.preferredFormation;
        formNote = ' · Added ' + d.secondaryFormation + ' look';
      } else {
        d.activeFormation = d.preferredFormation;
      }

      var lineDiff = +(d.curLine - prevLine).toFixed(2);
      var tempoDiff = +(d.curTempo - prevTempo).toFixed(2);
      var shiftNote = Math.abs(lineDiff) >= Math.abs(tempoDiff)
        ? ('Line ' + (lineDiff >= 0 ? '+' : '') + lineDiff.toFixed(2))
        : ('Tempo ' + (tempoDiff >= 0 ? '+' : '') + tempoDiff.toFixed(2));
      d.recentWindowShift = (windowLabel || 'Window') + ': ' + (signedSummary || 'Squad depth refreshed') + ' — ' + shiftNote + formNote + '.';
    });

    M.applyClubDNA(clubDNA);
  };

  /* ------------------------------------------------------------------------
     12. PHASE 13B: MULTI-SEASON HALL OF FAME & CLUB LEGENDS ARCHIVE
     ------------------------------------------------------------------------ */
  M.createInitialHallOfFame = function () {
    return {
      trophies: {
        leagueTitles: [],
        cupTitles: [],
        managerAwards: []
      },
      seasonLedger: [],
      seasonArchives: [],
      allTimeRecords: {
        matches: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, bestPts: 0, bestPtsSeason: null
      },
      legends: []
    };
  };

  M.createEmptySeasonStats = function () {
    return {
      apps: 0, minutes: 0, goals: 0, assists: 0, keyPasses: 0, tackles: 0,
      cleanSheets: 0, goalsConceded: 0, xgTotal: 0, ratingSum: 0, avgRating: 0
    };
  };

  M.checkLegendInduction = function (hof, player, triggerReason, seasonNum) {
    if (!hof || !player) return false;
    if (!Array.isArray(hof.legends)) hof.legends = [];
    if (hof.legends.some(function (l) { return l.id === player.id; })) return false;

    var c = player.career || {};
    var ga = (c.goals || 0) + (c.assists || 0);
    var seasons = c.seasonsPlayed || 1;
    var avgRat = c.avgRating || 0;
    var qualifiesMilestone = ga >= 50;
    var qualifiesDeparture = (triggerReason === 'departed' || triggerReason === 'retired') && seasons >= 3 && avgRat >= 7.4;

    if (!qualifiesMilestone && !qualifiesDeparture) return false;

    hof.legends.push({
      id: player.id,
      name: player.name,
      pos: player.pos,
      role: player.role,
      number: player.number,
      inductedSeason: seasonNum || 1,
      reason: qualifiesMilestone ? ('50+ Career G/A (' + ga + ')') : ('Club Icon (' + seasons + ' Seasons · ' + avgRat.toFixed(1) + ' Avg Rat)'),
      peakOvr: M.computePlayerOverall(player),
      peakAttrs: {
        pace: player.pace, passing: player.passing, defending: player.defending,
        finishing: player.finishing, stamina: player.stamina, composure: player.composure
      },
      traits: (player.traits || []).slice(),
      awards: (player.awards || []).slice(),
      career: {
        apps: c.apps || 0,
        goals: c.goals || 0,
        assists: c.assists || 0,
        avgRating: avgRat,
        seasonsPlayed: seasons
      }
    });
    return true;
  };
  /* ------------------------------------------------------------------------
     13. PHASE 15D: MULTI-SLOT OFFLINE SAVE SYSTEM (touchline_rpg_saves_v1)
     ------------------------------------------------------------------------ */
  M.MULTI_SAVE_KEY = 'touchline_rpg_saves_v1';

  M.createEmptySaveContainer = function () {
    return {
      version: 1,
      activeSlotId: 'slot_1',
      slots: { slot_1: null, slot_2: null, slot_3: null }
    };
  };

  M.readMultiSaveContainer = function () {
    try {
      var raw = localStorage.getItem(M.MULTI_SAVE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && parsed.slots && typeof parsed.slots === 'object') {
          if (!parsed.activeSlotId) parsed.activeSlotId = 'slot_1';
          ['slot_1', 'slot_2', 'slot_3'].forEach(function (sid) {
            if (!(sid in parsed.slots)) parsed.slots[sid] = null;
          });
          return parsed;
        }
      }
    } catch (e) {}
    return M.createEmptySaveContainer();
  };

  M.writeMultiSaveContainer = function (container) {
    try {
      localStorage.setItem(M.MULTI_SAVE_KEY, JSON.stringify(container));
      return true;
    } catch (e) {
      return false;
    }
  };

  M.buildSaveSlotRecord = function (careerState) {
    var table = M.computeLeagueTable(careerState.schedule || []);
    var posIdx = table.findIndex(function (r) { return r.isUser; });
    var mgr = careerState.manager || {};
    var prof = careerState.managerProfile || M.DEFAULT_MANAGER_PROFILE;
    var cid = careerState.clubIdentity || M.DEFAULT_USER_IDENTITY;
    return {
      meta: {
        updatedAt: new Date().toISOString(),
        season: careerState.season || 1,
        matchday: Math.min((careerState.matchdayIdx || 0) + 1, 10),
        leaguePosition: posIdx >= 0 ? posIdx + 1 : 1
      },
      profile: {
        manager: {
          name: prof.name || 'E. Vance',
          nationality: prof.nationality || 'ENG',
          philosophy: prof.philosophy || 'Balanced',
          level: mgr.level || 1,
          xp: mgr.xp || 0,
          skillPoints: typeof mgr.skillPoints === 'number' ? mgr.skillPoints : 1
        },
        club: {
          name: cid.name || 'Alderbrook FC',
          code: (cid.short || 'ALD').slice(0, 3).toUpperCase(),
          crestShape: cid.crestShape || 'shield',
          crestMotif: cid.crestMotif || 'leaf-wave',
          primaryColor: cid.primary || '#6BA3BE',
          secondaryColor: cid.secondary || '#2E4D5C',
          pattern: cid.pattern || 'shoulder-yoke',
          budget: ((careerState.finances && careerState.finances.transferBudget) || 1200) * 1000
        }
      },
      squad: (careerState.roster || []).map(function (p) { return { id: p.id, name: p.name, pos: p.pos, level: p.level }; }),
      standings: table,
      matchHistory: (careerState.analytics || []).slice(-30),
      careerState: careerState
    };
  };

  M.validateImportedSavePayload = function (obj) {
    if (!obj || typeof obj !== 'object') return { ok: false, error: 'File is not valid JSON.' };
    // Accept Phase 15 multi-slot export, single slot export, or legacy v4 career export
    if (obj.version === 1 && obj.slots && typeof obj.slots === 'object') {
      return { ok: true, kind: 'multi', payload: obj };
    }
    if (obj.careerState && Array.isArray(obj.careerState.roster) && Array.isArray(obj.careerState.schedule)) {
      return { ok: true, kind: 'slot', payload: obj.careerState };
    }
    if (Array.isArray(obj.roster) && obj.roster.length >= 11 && Array.isArray(obj.schedule) && obj.schedule.length === 10) {
      return { ok: true, kind: 'career', payload: obj };
    }
    return { ok: false, error: 'Unrecognized touchline-RPG save schema (expected v1 multi-slot or career export).' };
  };

  /* ------------------------------------------------------------------------
     14. PHASE 16: COUNTER-TACTIC BLUEPRINTS & PLAIN-ENGLISH SLIDER EFFECTS
     ------------------------------------------------------------------------ */
  M.COUNTER_TACTICS = {
    'Gegenpresser': {
      formation: '4-3-3',
      tactics: { mentality: 58, pressing: 52, tempo: 78, defensiveLine: 50 },
      strategy: { buildUpFocus: 'left', pressingTrigger: 'mid-block', markingStyle: 'tight-danger' },
      label: 'Direct Bypass vs Gegenpress',
      reason: 'High Tempo + Wide Outlets bypass their press & exploit space behind their high line.'
    },
    'Low-Block Pragmatist': {
      formation: '4-2-3-1',
      tactics: { mentality: 64, pressing: 68, tempo: 46, defensiveLine: 58 },
      strategy: { buildUpFocus: 'right', pressingTrigger: 'high-gk', markingStyle: 'tight-danger' },
      label: 'Flank Overload vs Low Block',
      reason: 'Flank focus stretches their 2-bank block while a controlled line prevents vertical counters.'
    },
    'Possession Purist': {
      formation: '4-3-3',
      tactics: { mentality: 56, pressing: 74, tempo: 66, defensiveLine: 62 },
      strategy: { buildUpFocus: 'left', pressingTrigger: 'wide-trap', markingStyle: 'tight-danger' },
      label: 'Wide Trap vs Possession',
      reason: 'Wide Pressing Trap + Tight Marking cuts off their playmaker & forces wide turnovers.'
    },
    'Direct Wing-Play': {
      formation: '4-2-3-1',
      tactics: { mentality: 54, pressing: 60, tempo: 56, defensiveLine: 46 },
      strategy: { buildUpFocus: 'central', pressingTrigger: 'wide-trap', markingStyle: 'tight-danger' },
      label: 'Compact Box vs Wing-Play',
      reason: 'Controlled Defensive Line + Wide Trap limits crosses while Anchor MID shields the box.'
    },
    'Chameleon Tactician': {
      formation: '4-3-3',
      tactics: { mentality: 60, pressing: 62, tempo: 58, defensiveLine: 56 },
      strategy: { buildUpFocus: 'left', pressingTrigger: 'mid-block', markingStyle: 'tight-danger' },
      label: 'Balanced Counter vs Chameleon',
      reason: 'Balanced shape with Mid-Block & Tight Marking stays resilient across 30\' & 60\' shifts.'
    }
  };

  M.describeSliderEffect = function (key, val) {
    if (key === 'mentality') {
      if (val >= 72) return 'Commits extra runners into box (+14% shot volume, +10% counter exposure).';
      if (val <= 36) return 'Holds compact defensive banks (-16% box xG conceded, fewer forward runs).';
      return 'Balanced risk-reward between midfield control and box arrivals.';
    }
    if (key === 'pressing') {
      if (val >= 72) return 'Aggressive press (+22% turnovers vs low-CMP foes, +16% stamina drain).';
      if (val <= 36) return 'Stands off in shape (-18% stamina wear, concedes build-up possession).';
      return 'Selective mid-block pressing with sustainable 90-minute fitness load.';
    }
    if (key === 'tempo') {
      if (val >= 72) return 'Vertical through/lofted balls (+18% counter speed, slightly lower pass %).';
      if (val <= 36) return 'Patient short recycling (+9% pass accuracy, drags defending block wide).';
      return 'Mixed rhythm balancing safe retention with progressive vertical passes.';
    }
    if (key === 'defensiveLine') {
      if (val >= 72) return 'Squeezes opponent half (+20% high recoveries, vulnerable to balls in behind).';
      if (val <= 36) return 'Deep low block (-22% box xG conceded, limits through-ball space).';
      return 'Standard defensive line protecting both box depth and midfield compactness.';
    }
    return '';
  };

  /* ========================================================================
     PHASE 23: WORLD PLAYER DATABASE (ALL 6 DOMESTIC CLUBS + 4 FOREIGN LEAGUES)
     155+ persistent players with attributes, traits, market value & history
     ======================================================================== */
  M.FOREIGN_LEAGUES = [
    {
      id: 'iberia', name: 'Iberia Primera', region: 'ESP / POR', badge: 'IBE',
      clubs: [
        { id: 'ib_sol', name: 'Real Solis', primary: '#F59E0B', secondary: '#451A03' },
        { id: 'ib_mar', name: 'Atlético Marbella', primary: '#EC4899', secondary: '#500724' },
        { id: 'ib_por', name: 'FC Douro', primary: '#2563EB', secondary: '#172554' }
      ],
      nats: ['ESP', 'POR', 'ARG', 'COL'],
      styleBonus: { passing: 5, composure: 4, pace: 2 }
    },
    {
      id: 'nordic', name: 'Nordic Eliteserien', region: 'NOR / SWE / DEN', badge: 'NOR',
      clubs: [
        { id: 'no_fjo', name: 'Fjord BK', primary: '#06B6D4', secondary: '#164E63' },
        { id: 'no_val', name: 'Valkyrja IF', primary: '#6366F1', secondary: '#1E1B4B' },
        { id: 'no_ska', name: 'Skagerrak FC', primary: '#10B981', secondary: '#064E3B' }
      ],
      nats: ['NOR', 'SWE', 'DEN', 'ISL'],
      styleBonus: { stamina: 6, defending: 4, finishing: 2 }
    },
    {
      id: 'alpen', name: 'Alpen Bundesliga', region: 'GER / AUT / SUI', badge: 'ALP',
      clubs: [
        { id: 'al_rhe', name: 'Rheinwerk 04', primary: '#EF4444', secondary: '#450A0A' },
        { id: 'al_tir', name: 'SV Tirol', primary: '#8B5CF6', secondary: '#2E1065' },
        { id: 'al_hel', name: 'FC Helvetia', primary: '#F97316', secondary: '#431407' }
      ],
      nats: ['GER', 'AUT', 'SUI', 'CRO'],
      styleBonus: { pace: 4, stamina: 4, defending: 3 }
    },
    {
      id: 'atlantico', name: 'Atlántico Serie A', region: 'BRA / ARG / URU', badge: 'ATL',
      clubs: [
        { id: 'at_rio', name: 'Estrela do Sul', primary: '#FBBF24', secondary: '#1E3A8A' },
        { id: 'at_pla', name: 'Club La Plata', primary: '#38BDF8', secondary: '#0C4A6E' },
        { id: 'at_mon', name: 'Montevideo SC', primary: '#A855F7', secondary: '#3B0764' }
      ],
      nats: ['BRA', 'ARG', 'URU', 'CHI'],
      styleBonus: { pace: 5, finishing: 5, passing: 3 }
    }
  ];

  function seededRand(seed) {
    var x = Math.imul(seed ^ 0x6d2b79f5, 0x27d4eb2d) >>> 0;
    x ^= x >>> 15;
    x = Math.imul(x, 0x85ebca6b) >>> 0;
    return ((x ^ (x >>> 13)) >>> 0) / 4294967296;
  }

  function buildHistoricalSeasons(seed, pos, ovr, age) {
    var yearsBack = Math.min(3, Math.max(1, age - 18));
    var hist = [];
    var totalApps = 0, totalMin = 0, totalG = 0, totalA = 0, ratingSum = 0;
    for (var y = yearsBack; y >= 1; y--) {
      var r1 = seededRand(seed + y * 131);
      var r2 = seededRand(seed + y * 257);
      var r3 = seededRand(seed + y * 389);
      var apps = Math.round(6 + r1 * 4);
      var mins = Math.round(apps * (68 + r2 * 20));
      var goals = pos === 'FWD' ? Math.round(2 + r2 * 6 + (ovr - 72) * 0.14)
        : pos === 'MID' ? Math.round(r2 * 4 + (ovr - 74) * 0.08)
        : pos === 'DEF' ? (r2 > 0.65 ? 1 : 0) : 0;
      var assists = pos === 'MID' ? Math.round(1 + r3 * 5)
        : pos === 'FWD' ? Math.round(r3 * 3)
        : pos === 'DEF' ? Math.round(r3 * 2) : 0;
      var avgRat = Number(Math.max(6.0, Math.min(8.4, 6.45 + (ovr - 70) * 0.04 + (r1 - 0.4) * 0.55)).toFixed(2));
      goals = Math.max(0, goals);
      assists = Math.max(0, assists);
      hist.push({
        season: 'Prior -' + y + 'Y',
        apps: apps, minutes: mins, goals: goals, assists: assists, avgRating: avgRat
      });
      totalApps += apps; totalMin += mins; totalG += goals; totalA += assists;
      ratingSum += avgRat * apps;
    }
    return {
      seasonHistory: hist,
      career: {
        apps: totalApps, minutes: totalMin, goals: totalG, assists: totalA,
        keyPasses: Math.round(totalApps * (pos === 'MID' ? 2.4 : 1.1)),
        tackles: Math.round(totalApps * (pos === 'DEF' ? 2.8 : pos === 'MID' ? 1.9 : 0.6)),
        cleanSheets: (pos === 'GK' || pos === 'DEF') ? Math.round(totalApps * 0.38) : 0,
        goalsConceded: (pos === 'GK' || pos === 'DEF') ? Math.round(totalApps * 0.9) : 0,
        ratingSum: ratingSum,
        avgRating: totalApps ? Number((ratingSum / totalApps).toFixed(2)) : 6.7,
        formLast5: [6.7, 6.9, 7.1, 6.8, 7.0],
        injuryHistory: [],
        seasonsPlayed: yearsBack
      }
    };
  }

  M.createWorldPlayerDatabase = function () {
    var players = [];
    var benchFirsts = ['A.', 'B.', 'C.', 'D.', 'E.', 'F.', 'G.', 'H.', 'I.', 'J.', 'K.', 'L.', 'M.', 'N.', 'O.', 'P.', 'R.', 'S.', 'T.', 'V.'];
    var benchLasts = ['Arias', 'Bauer', 'Cavalcanti', 'Dahl', 'Eriksen', 'Fontes', 'Gruber', 'Hagen', 'Ilic', 'Jansen', 'Keller', 'Lopes', 'Mendez', 'Nogueira', 'Olsen', 'Pinto', 'Ramos', 'Sorensen', 'Tavares', 'Vogel', 'Winkler', 'Zuber', 'Moretti', 'Silva', 'Lind', 'Costa', 'Berg', 'Kovacs', 'Novotny', 'Salazar'];
    var roleLabels = {
      GK: ['Sweeper Keeper', 'Shot Stopper', 'Commanding GK'],
      DEF: ['Ball-Playing CB', 'Stopper CB', 'Wing-Back', 'Inverted FB'],
      MID: ['Deep Playmaker', 'Box-to-Box', 'Anchor Mid', 'Adv. Playmaker'],
      FWD: ['Complete Striker', 'Inside Forward', 'Pressing FWD', 'Direct Winger']
    };
    var traitPools = {
      GK: ['sweeper', 'ironman', 'press-resistant'],
      DEF: ['sweeper', 'ironman', 'press-resistant', 'engine'],
      MID: ['playmaker', 'engine', 'press-resistant', 'sweeper'],
      FWD: ['clinical', 'engine', 'press-resistant']
    };
    var domNats = ['ENG', 'GER', 'ESP', 'FRA', 'NED', 'SCO', 'SWE', 'DEN'];

    // 1. All 5 Domestic Rival Clubs — 18 persistent players each (90 players)
    M.CLUBS.forEach(function (club, cIdx) {
      if (club.isUser) return;
      var form = M.FORMATIONS[club.formation || '4-3-3'] || M.FORMATIONS['4-3-3'];
      var base = Math.round((club.cohesion + club.discipline) / 2) - 4;
      var extraPos = ['GK', 'DEF', 'DEF', 'MID', 'MID', 'FWD', 'FWD'];

      for (var i = 0; i < 18; i++) {
        var seed = (cIdx + 1) * 1009 + i * 73;
        var isStarter = i < 11;
        var pos = isStarter ? form.slots[i].role : extraPos[i - 11];
        var name = isStarter && club.rosterNames[i]
          ? club.rosterNames[i]
          : (benchFirsts[(seed + i) % benchFirsts.length] + ' ' + benchLasts[(seed * 3 + i) % benchLasts.length]);
        var age = isStarter ? (22 + (seed % 9)) : (18 + (seed % 8));
        var jitter = ((i * 7 + cIdx * 3) % 9) - 4;
        var rBase = Math.max(60, Math.min(85, base + (isStarter ? 1 : -5) + jitter));

        var p = {
          id: 'w_' + club.id + '_' + i,
          number: isStarter ? (i + 1) : (12 + i),
          name: name,
          pos: pos,
          role: roleLabels[pos][seed % roleLabels[pos].length],
          age: age,
          nationality: domNats[(seed + cIdx) % domNats.length],
          clubId: club.id,
          clubName: club.name,
          leagueId: 'domestic',
          leagueName: 'Touchline Premier',
          kitPrimary: club.primary,
          kitSecondary: club.secondary,
          pace: Math.min(91, Math.max(46, rBase + (pos === 'FWD' ? 5 : pos === 'GK' ? -18 : 1))),
          passing: Math.min(91, Math.max(52, rBase + (club.identity === 'Possession' ? 4 : 0) + (pos === 'MID' ? 4 : 0))),
          defending: Math.min(91, Math.max(36, rBase + (pos === 'DEF' || pos === 'GK' ? 5 : -16))),
          finishing: Math.min(91, Math.max(24, rBase + (pos === 'FWD' ? 6 : -18))),
          stamina: Math.min(92, Math.max(62, Math.round(club.physicality * 0.90 + jitter))),
          composure: Math.min(91, Math.max(56, Math.round(club.discipline * 0.92 + jitter))),
          fitness: 92 + (i % 7),
          injuryProneness: 22 + (seed % 26),
          injuredWeeks: 0,
          level: isStarter ? (2 + (seed % 4)) : (1 + (seed % 2)),
          xp: 35, xpToNext: 110,
          traits: isStarter && (seed % 2 === 0) ? [traitPools[pos][seed % traitPools[pos].length]] : [],
          scouted: true,
          morale: 78 + (seed % 14),
          seasonStats: M.createEmptySeasonStats()
        };
        var ovr = M.computePlayerOverall(p);
        p.value = M.computePlayerValue(p);
        p.wage = M.computePlayerWage(p);
        var histObj = buildHistoricalSeasons(seed, pos, ovr, age);
        p.seasonHistory = histObj.seasonHistory;
        p.career = histObj.career;
        players.push(p);
      }
    });

    // 2. 4 Foreign Leagues — 11 named international stars/prospects per league (44 players)
    var foreignPools = {
      iberia: [
        ['R. Mendoza', 'GK'], ['D. Carvalho', 'DEF'], ['A. Serrano', 'DEF'], ['M. Guerreiro', 'DEF'],
        ['P. Alcantara', 'MID'], ['T. Neves-Cruz', 'MID'], ['G. Montoya', 'MID'], ['L. Valero', 'MID'],
        ['J. Fonseca', 'FWD'], ['C. Villalba', 'FWD'], ['I. Tejada', 'FWD']
      ],
      nordic: [
        ['E. Solberg', 'GK'], ['H. Lindstrom', 'DEF'], ['K. Nystrom', 'DEF'], ['O. Halvorsen', 'DEF'],
        ['S. Kristiansen', 'MID'], ['M. Engstrom', 'MID'], ['A. Holmgaard', 'MID'], ['V. Korhonen', 'MID'],
        ['N. Bjerre', 'FWD'], ['F. Ekman', 'FWD'], ['T. Sigurdsson', 'FWD']
      ],
      alpen: [
        ['L. Weiss', 'GK'], ['M. Kaufmann', 'DEF'], ['F. Baumgartner', 'DEF'], ['D. Kovacic', 'DEF'],
        ['J. Brandtner', 'MID'], ['S. Hofer', 'MID'], ['K. Vogt', 'MID'], ['R. Lindner-Kerr', 'MID'],
        ['T. Brenner', 'FWD'], ['A. Moser', 'FWD'], ['P. Novakovic', 'FWD']
      ],
      atlantico: [
        ['G. Peixoto', 'GK'], ['R. Barreto', 'DEF'], ['M. Santoro', 'DEF'], ['L. Cabrera', 'DEF'],
        ['D. Alencar', 'MID'], ['F. Paredes-Vega', 'MID'], ['N. Rocha', 'MID'], ['B. Gimenez', 'MID'],
        ['V. Cordero', 'FWD'], ['E. Quiroga', 'FWD'], ['T. Barbosa', 'FWD']
      ]
    };

    M.FOREIGN_LEAGUES.forEach(function (lg, lIdx) {
      var list = foreignPools[lg.id] || [];
      list.forEach(function (pair, idx) {
        var seed = (lIdx + 11) * 2027 + idx * 97;
        var club = lg.clubs[idx % lg.clubs.length];
        var pos = pair[1];
        var age = 19 + (seed % 10);
        var isMarquee = idx === 4 || idx === 8 || idx === 9;
        var base = isMarquee ? 79 : (70 + (seed % 8));
        var sb = lg.styleBonus || {};

        var p = {
          id: 'wf_' + lg.id + '_' + idx,
          number: 1 + ((idx * 3 + lIdx) % 34),
          name: pair[0],
          pos: pos,
          role: roleLabels[pos][seed % roleLabels[pos].length],
          age: age,
          nationality: lg.nats[(seed + idx) % lg.nats.length],
          clubId: club.id,
          clubName: club.name,
          leagueId: lg.id,
          leagueName: lg.name,
          kitPrimary: club.primary,
          kitSecondary: club.secondary,
          pace: Math.min(93, Math.max(48, base + (sb.pace || 0) + (pos === 'FWD' ? 5 : pos === 'GK' ? -18 : 0))),
          passing: Math.min(93, Math.max(54, base + (sb.passing || 0) + (pos === 'MID' ? 5 : 0))),
          defending: Math.min(93, Math.max(38, base + (sb.defending || 0) + (pos === 'DEF' || pos === 'GK' ? 5 : -16))),
          finishing: Math.min(93, Math.max(24, base + (sb.finishing || 0) + (pos === 'FWD' ? 6 : -18))),
          stamina: Math.min(94, Math.max(66, base + (sb.stamina || 0) + 2)),
          composure: Math.min(93, Math.max(58, base + (sb.composure || 0) + 1)),
          fitness: 94 + (idx % 6),
          injuryProneness: 20 + (seed % 26),
          injuredWeeks: 0,
          level: isMarquee ? 4 : (age <= 21 ? 2 : 3),
          xp: 40, xpToNext: 120,
          traits: isMarquee ? [traitPools[pos][seed % traitPools[pos].length]] : (seed % 3 === 0 ? [traitPools[pos][(seed + 1) % traitPools[pos].length]] : []),
          scouted: isMarquee, // Top stars are known; others can be scouted with 1 report!
          morale: 80 + (seed % 12),
          seasonStats: M.createEmptySeasonStats()
        };
        var ovr = M.computePlayerOverall(p);
        p.value = M.computePlayerValue(p);
        p.wage = M.computePlayerWage(p);
        var histObj = buildHistoricalSeasons(seed, pos, ovr, age);
        p.seasonHistory = histObj.seasonHistory;
        p.career = histObj.career;
        players.push(p);
      });
    });

    return players;
  };

  // Advance live season stats for all world players after each matchday
  M.simulateWorldMatchdayStats = function (worldDb, seasonNum, mdIdx) {
    if (!Array.isArray(worldDb)) return;
    worldDb.forEach(function (p, idx) {
      if (!p.seasonStats) p.seasonStats = M.createEmptySeasonStats();
      if (!p.career) p.career = { apps: 0, minutes: 0, goals: 0, assists: 0, keyPasses: 0, tackles: 0, cleanSheets: 0, goalsConceded: 0, ratingSum: 0, avgRating: 6.7, formLast5: [], injuryHistory: [] };
      var r = seededRand((seasonNum || 1) * 991 + (mdIdx || 0) * 137 + idx * 29);
      if (r < 0.22) return; // rotated/rested
      var mins = r > 0.45 ? 90 : 62;
      var ovr = M.computePlayerOverall(p);
      var gChance = p.pos === 'FWD' ? (0.28 + (ovr - 70) * 0.012) : p.pos === 'MID' ? 0.14 : p.pos === 'DEF' ? 0.04 : 0;
      var aChance = p.pos === 'MID' ? (0.24 + (ovr - 70) * 0.01) : p.pos === 'FWD' ? 0.15 : p.pos === 'DEF' ? 0.08 : 0;
      var g = Math.random() < gChance ? (Math.random() < 0.2 ? 2 : 1) : 0;
      var a = Math.random() < aChance ? 1 : 0;
      var rat = Number(Math.max(5.8, Math.min(9.4, 6.45 + g * 0.9 + a * 0.55 + (ovr - 72) * 0.03 + (Math.random() - 0.45) * 0.7)).toFixed(1));

      p.seasonStats.apps += 1;
      p.seasonStats.minutes += mins;
      p.seasonStats.goals += g;
      p.seasonStats.assists += a;
      p.seasonStats.tackles += p.pos === 'DEF' ? (2 + (idx % 3)) : p.pos === 'MID' ? (1 + (idx % 2)) : 0;
      p.seasonStats.keyPasses += p.pos === 'MID' ? (1 + (idx % 3)) : 0;
      p.seasonStats.ratingSum += rat;
      p.seasonStats.avgRating = Number((p.seasonStats.ratingSum / p.seasonStats.apps).toFixed(2));

      p.career.apps += 1;
      p.career.minutes += mins;
      p.career.goals += g;
      p.career.assists += a;
      p.career.ratingSum += rat;
      p.career.avgRating = Number((p.career.ratingSum / p.career.apps).toFixed(2));
      if (!Array.isArray(p.career.formLast5)) p.career.formLast5 = [];
      p.career.formLast5.push(rat);
      if (p.career.formLast5.length > 5) p.career.formLast5.shift();
    });
  };
})(window.Meadowline);
