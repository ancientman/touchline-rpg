/* ==========================================================================
   Meadowline — Phase 4 UI Controller & Game State
   Post-Match Tactical Telemetry, Weather & Set Pieces, Pairwise Chemistry,
   3-Round Meadowline Cup Bracket & Interactive 2D Penalty Shootout
   ========================================================================== */

(function (M) {
  'use strict';

  var STORAGE_KEY = 'meadowline_save_v4';
  var THEME_KEY = 'meadowline_theme_v1';

  var state = {
    season: 1,
    matchdayIdx: 0,
    formation: '4-3-3',
    slotRoles: {},
    roster: [],
    tactics: { mentality: 55, pressing: 55, tempo: 52, defensiveLine: 52 },
    strategy: { buildUpFocus: 'balanced', pressingTrigger: 'always', markingStyle: 'zonal' },
    matchMode: 'touchline',
    appMode: 'home',
    difficulty: 'balanced',
    assistedMode: true,
    autopilotOpts: { xi: true, tactics: true, upgrades: true },
    matchPlans: { protectLead: true, chaseLate: true, autoSubFatigue: true },
    tacticalOverlays: { lines: false, traps: false, runs: false },
    customPresets: [null, null, null],
    analytics: [],
    setPiece: { routine: 'near-post', takerId: 'p8' },
    chemistry: {},
    currentWeather: 'clear',
    schedule: [],
    cup: null,
    cupPending: false,
    clubIdentity: null,
    clubDNA: null,
    managerProfile: { name: 'E. Vance', nationality: 'ENG', philosophy: 'Balanced' },
    onboarded: true,
    finances: { transferBudget: 1200, wageBudget: 115, lastPayoutNote: '' },
    scoutReports: 2,
    transferMarket: [],
    worldPlayers: [],
    hallOfFame: null,
    manager: { level: 1, xp: 0, xpToNext: 100, skillPoints: 1, perks: [] },
    preseason: null
  };

  var engine = null;
  var renderer = null;
  var clubhouseRenderer = null;
  var homeHeroRenderer = null;
  var shootoutRenderer = null;
  var shootoutState = null;
  var simTimer = null;
  var isPaused = false;
  var simSpeed = 1;
  var selectedSlotIdx = null;
  var selectedRosterId = null;
  var selectedSubOutId = null;
  var selectedCandidateId = null;
  var activeHubTab = 'transfer';
  var activeRosterFilter = 'all';
  var activeRpgTab = 'squad';
  var activeRpgSquadFilter = 'xi';
  var activeWorldPos = 'ALL';
  var activeSlotId = 'slot_1';
  var needsOnboarding = false;
  var pbDraft = null;
  var activePresetId = null;
  var selectedCustomSlot = 0;
  var analyticsSelectedPlayers = [];
  var analyticsHitPoints = [];
  var activeAnalyticsTab = 'summary';
  var selectedArchiveSeason = null;
  var activeHistPos = 'ALL';
  var lastProgression = null;
  var lastMatchdayResults = [];
  var lastCupResultNote = '';
  var aiLiveAutopilot = false;
  var autopilotFeed = [];

  function $(id) { return document.getElementById(id); }

  function ordinal(n) {
    if (n === 1) return '1st';
    if (n === 2) return '2nd';
    if (n === 3) return '3rd';
    return n + 'th';
  }

  function hasManagerPerk(perkId) {
    return state.manager && Array.isArray(state.manager.perks) && state.manager.perks.indexOf(perkId) !== -1;
  }

  function awardManagerXp(amount) {
    var m = state.manager;
    m.xp += amount;
    while (m.xp >= m.xpToNext) {
      m.xp -= m.xpToNext;
      m.level += 1;
      m.skillPoints += 1;
      m.xpToNext = Math.round(m.xpToNext * 1.16);
    }
  }

  function hydrateLoadedCareer(parsed) {
    state = parsed;
    if (!state.slotRoles) state.slotRoles = M.createDefaultSlotRoles();
    if (!state.manager) state.manager = { level: 1, xp: 0, xpToNext: 100, skillPoints: 1, perks: [] };
    if (!state.managerProfile) state.managerProfile = Object.assign({}, M.DEFAULT_MANAGER_PROFILE);
    if (!state.setPiece) state.setPiece = { routine: 'near-post', takerId: 'p8' };
    if (!state.chemistry) state.chemistry = {};
    if (!state.cup) state.cup = M.createCupBracket();
    if (!state.clubIdentity) state.clubIdentity = Object.assign({}, M.DEFAULT_USER_IDENTITY);
    M.applyUserClubIdentity(state.clubIdentity);
    M.hydrateRosterPhase7(state.roster);
    if (!state.clubDNA) state.clubDNA = M.createInitialClubDNA();
    M.applyClubDNA(state.clubDNA);
    if (!state.finances) state.finances = { transferBudget: 1200, wageBudget: 115, lastPayoutNote: '' };
    if (state.finances.wageBudget < 115 && state.roster.length >= 22) state.finances.wageBudget = 115;
    if (!state.strategy) state.strategy = { buildUpFocus: 'balanced', pressingTrigger: 'always', markingStyle: 'zonal' };
    if (!state.matchMode) state.matchMode = 'touchline';
    if (!state.appMode) state.appMode = 'touchline';
    if (!state.difficulty || !M.DIFFICULTIES[state.difficulty]) state.difficulty = 'balanced';
    if (typeof state.assistedMode !== 'boolean') state.assistedMode = true;
    if (!state.autopilotOpts) state.autopilotOpts = { xi: true, tactics: true, upgrades: true };
    if (!state.matchPlans) state.matchPlans = Object.assign({}, M.DEFAULT_MATCH_PLANS);
    if (!state.tacticalOverlays) state.tacticalOverlays = { lines: false, traps: false, runs: false };
    if (!Array.isArray(state.customPresets)) state.customPresets = [null, null, null];
    if (!Array.isArray(state.analytics)) state.analytics = [];
    if (typeof state.scoutReports !== 'number') state.scoutReports = 2;
    if (!state.transferMarket || !state.transferMarket.length) {
      state.transferMarket = M.generateTransferMarket(state.season || 1, 'init');
    }
    if (!Array.isArray(state.worldPlayers) || state.worldPlayers.length < 40) {
      state.worldPlayers = M.createWorldPlayerDatabase();
    }
    if (!state.hallOfFame) state.hallOfFame = M.createInitialHallOfFame();
    if (!Array.isArray(state.hallOfFame.seasonArchives)) state.hallOfFame.seasonArchives = [];
    if (!state.hallOfFame.allTimeRecords) {
      state.hallOfFame.allTimeRecords = { matches: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, bestPts: 0, bestPtsSeason: null };
    }
    if (!state.currentWeather) state.currentWeather = M.pickMatchWeather(state.season * 10 + state.matchdayIdx);
  }

  function loadState() {
    try {
      // 1. Primary Phase 15D 3-slot save container (touchline_rpg_saves_v1)
      var container = M.readMultiSaveContainer();
      activeSlotId = container.activeSlotId || 'slot_1';
      var activeRec = container.slots[activeSlotId];
      if (activeRec && activeRec.careerState && Array.isArray(activeRec.careerState.roster) && activeRec.careerState.roster.length >= 11) {
        hydrateLoadedCareer(activeRec.careerState);
        needsOnboarding = false;
        return;
      }

      // 2. Non-destructive migration from legacy single-slot save (meadowline_save_v4)
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.roster) && parsed.roster.length >= 14 && Array.isArray(parsed.schedule) && parsed.schedule.length === 10) {
          hydrateLoadedCareer(parsed);
          needsOnboarding = false;
          saveState();
          return;
        }
      }
    } catch (e) {}

    // 3. Brand-new first boot: initialize fresh career & trigger onboarding Profile Builder
    resetCareer(true);
    needsOnboarding = true;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      var container = M.readMultiSaveContainer();
      container.activeSlotId = activeSlotId || 'slot_1';
      container.slots[container.activeSlotId] = M.buildSaveSlotRecord(state);
      M.writeMultiSaveContainer(container);
    } catch (e) {}
  }

  function resetCareer(skipSave) {
    state = {
      season: 1,
      matchdayIdx: 0,
      formation: '4-3-3',
      slotRoles: M.createDefaultSlotRoles(),
      roster: M.createInitialRoster(),
      tactics: { mentality: 55, pressing: 55, tempo: 52, defensiveLine: 52 },
      strategy: { buildUpFocus: 'balanced', pressingTrigger: 'always', markingStyle: 'zonal' },
      matchMode: 'touchline',
      appMode: 'home',
      difficulty: 'balanced',
      assistedMode: true,
      autopilotOpts: { xi: true, tactics: true, upgrades: true },
      matchPlans: Object.assign({}, M.DEFAULT_MATCH_PLANS),
      tacticalOverlays: { lines: false, traps: false, runs: false },
      customPresets: [null, null, null],
      analytics: [],
      setPiece: { routine: 'near-post', takerId: 'p8' },
      chemistry: {},
      currentWeather: M.pickMatchWeather(1),
      schedule: M.generateSchedule(),
      cup: M.createCupBracket(),
      cupPending: false,
      clubIdentity: Object.assign({}, M.DEFAULT_USER_IDENTITY),
      clubDNA: M.createInitialClubDNA(),
      managerProfile: Object.assign({}, M.DEFAULT_MANAGER_PROFILE),
      onboarded: !skipSave,
      finances: { transferBudget: 1200, wageBudget: 115, lastPayoutNote: '' },
      scoutReports: 2,
      transferMarket: M.generateTransferMarket(1, 'open'),
      worldPlayers: M.createWorldPlayerDatabase(),
      hallOfFame: M.createInitialHallOfFame(),
      manager: { level: 1, xp: 0, xpToNext: 100, skillPoints: 1, perks: [] },
      preseason: null
    };
    M.hydrateRosterPhase7(state.roster);
    M.applyUserClubIdentity(state.clubIdentity);
    M.applyClubDNA(state.clubDNA);
    if (!skipSave) saveState();
  }

  /* ------------------------------------------------------------------------
     CUP HELPERS
     ------------------------------------------------------------------------ */
  function getCupRoundName(rIdx) {
    return rIdx === 0 ? 'Quarter-Final' : rIdx === 1 ? 'Semi-Final' : 'Cup Final';
  }

  function getActiveUserCupTie() {
    if (!state.cup || !state.cupPending) return null;
    var r = state.cup.roundIdx;
    if (r === 0) return state.cup.qf.find(function (t) { return t.home === M.USER_CLUB_ID || t.away === M.USER_CLUB_ID; });
    if (r === 1) return state.cup.sf.find(function (t) { return t.home === M.USER_CLUB_ID || t.away === M.USER_CLUB_ID; });
    if (r === 2) {
      var f = state.cup.final;
      return (f.home === M.USER_CLUB_ID || f.away === M.USER_CLUB_ID) ? f : null;
    }
    return null;
  }

  function simulateAICupTie(tie) {
    var sim = M.simulateAIMatch(M.getClubById(tie.home), M.getClubById(tie.away));
    tie.homeGoals = sim.homeGoals;
    tie.awayGoals = sim.awayGoals;
    if (tie.homeGoals > tie.awayGoals) {
      tie.winner = tie.home;
    } else if (tie.awayGoals > tie.homeGoals) {
      tie.winner = tie.away;
    } else {
      tie.penHome = 4 + (Math.random() < 0.5 ? 1 : 0);
      tie.penAway = tie.penHome === 5 ? 3 : 5;
      tie.winner = tie.penHome > tie.penAway ? tie.home : tie.away;
    }
  }

  function advanceCupBracketAfterRound() {
    var cup = state.cup;
    if (!cup) return;
    if (cup.roundIdx === 0) {
      cup.qf.forEach(function (t) { if (!t.winner) simulateAICupTie(t); });
      cup.sf[0].home = cup.qf[0].winner;
      cup.sf[1].home = cup.qf[1].winner;
      cup.roundIdx = 1;
    } else if (cup.roundIdx === 1) {
      cup.sf.forEach(function (t) { if (!t.winner) simulateAICupTie(t); });
      cup.final.home = cup.sf[0].winner;
      cup.final.away = cup.sf[1].winner;
      cup.roundIdx = 2;
    } else if (cup.roundIdx === 2) {
      if (!cup.final.winner) simulateAICupTie(cup.final);
      cup.champion = cup.final.winner;
      cup.roundIdx = 3;
    }
    state.cupPending = false;
  }

  function currentMatchdayObj() {
    return state.schedule[Math.min(state.matchdayIdx, state.schedule.length - 1)];
  }

  function currentUserFixture() {
    var cupTie = getActiveUserCupTie();
    if (cupTie) return cupTie;
    var md = currentMatchdayObj();
    return md.fixtures.find(function (f) { return f.home === M.USER_CLUB_ID || f.away === M.USER_CLUB_ID; });
  }

  function currentOpponent() {
    var fx = currentUserFixture();
    return M.getClubById(fx.home === M.USER_CLUB_ID ? fx.away : fx.home);
  }

  function showToast(msg) {
    var el = $('game-toast');
    if (!el || !msg) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { el.hidden = true; }, 2400);
  }

  function showScreen(name) {
    ['home', 'prematch', 'match', 'postmatch', 'preseason', 'rpg-hub', 'autopilot'].forEach(function (s) {
      var el = $('screen-' + s);
      if (el) el.classList.toggle('active', s === name);
      var pill = $('pill-' + s);
      if (pill) pill.classList.toggle('active', s === name);
    });
    // Hide persistent PWA bottom tab bar during live 90-min pitch match so the stadium gets 100% focus
    var bnav = $('pwa-bottom-nav');
    if (bnav) bnav.hidden = (name === 'match');
    updateBottomNavActive(name);

    var isHome = name === 'home';
    if (isHome) {
      if (!homeHeroRenderer && $('home-hero-canvas')) {
        homeHeroRenderer = new M.HomeHeroRenderer($('home-hero-canvas'));
      }
      if (homeHeroRenderer) homeHeroRenderer.start();
    } else if (homeHeroRenderer) {
      homeHeroRenderer.stop();
    }
    var isRpg = name === 'rpg-hub';
    if (isRpg) {
      if (!clubhouseRenderer && $('rpg-clubhouse-canvas')) {
        clubhouseRenderer = new M.ClubhouseRenderer($('rpg-clubhouse-canvas'));
      }
      if (clubhouseRenderer) clubhouseRenderer.start();
    } else if (clubhouseRenderer) {
      clubhouseRenderer.stop();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateBottomNavActive(screenName) {
    var map = { home: 'home', prematch: 'touchline', postmatch: 'touchline', preseason: 'touchline', 'rpg-hub': 'rpg', autopilot: 'autopilot' };
    var target = map[screenName] || state.appMode || 'home';
    document.querySelectorAll('.bnav-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.bnav === target);
    });
  }

  function openGameHubPopup() {
    M.Audio.playClick();
    updateAssistedAndDifficultyUI();
    updateTopbar();
    if ($('game-hub-popup')) $('game-hub-popup').hidden = false;
  }

  function closeGameHubPopup() {
    if ($('game-hub-popup')) $('game-hub-popup').hidden = true;
  }

  function updateAppModeButtons() {
    var m = state.appMode || 'home';
    if ($('btn-appmode-home')) $('btn-appmode-home').classList.toggle('active', m === 'home');
    if ($('btn-appmode-touchline')) $('btn-appmode-touchline').classList.toggle('active', m === 'touchline');
    if ($('btn-appmode-rpg')) $('btn-appmode-rpg').classList.toggle('active', m === 'rpg');
    if ($('btn-appmode-autopilot')) $('btn-appmode-autopilot').classList.toggle('active', m === 'autopilot');
  }

  function renderHomeHub() {
    updateTopbar();
    updateAppModeButtons();
    updateAssistedAndDifficultyUI();
    var userClub = M.CLUBS[0];
    var table = M.computeLeagueTable(state.schedule);
    var posIdx = table.findIndex(function (r) { return r.isUser; });
    var userRow = table[posIdx] || { pts: 0, w: 0, d: 0, l: 0 };
    var opp = currentOpponent();
    var wObj = M.WEATHER_TYPES[state.currentWeather] || M.WEATHER_TYPES.clear;
    var cupTie = getActiveUserCupTie();

    if ($('home-club-crest')) $('home-club-crest').innerHTML = M.renderClubCrest(userClub, 62);
    if ($('home-club-name')) $('home-club-name').textContent = userClub.name;
    if ($('home-campaign-line')) {
      $('home-campaign-line').textContent =
        'Season ' + state.season + ' · Matchday ' + Math.min(state.matchdayIdx + 1, 10) + ' of 10 · Manager L' +
        state.manager.level + ' · ' + ordinal(posIdx + 1) + ' (' + userRow.pts + ' pts)';
    }
    if ($('home-next-fixture')) {
      $('home-next-fixture').textContent = (cupTie ? ('Cup ' + getCupRoundName(state.cup.roundIdx) + ': ') : 'Next Match: ') +
        'vs ' + opp.name + ' · ' + wObj.icon + ' ' + wObj.name;
    }

    // Render top 4 squad stars with close-up face-only RPG portraits
    var row = $('home-stars-row');
    if (row) {
      row.innerHTML = '';
      var top4 = state.roster.slice().sort(function (a, b) {
        return M.computePlayerOverall(b) - M.computePlayerOverall(a);
      }).slice(0, 4);
      var kit = { primary: userClub.primary, secondary: userClub.secondary, pattern: userClub.pattern };
      top4.forEach(function (p) {
        var ovr = M.computePlayerOverall(p);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'home-star-tile';
        btn.innerHTML =
          '<canvas width="108" height="132"></canvas>' +
          '<div class="home-star-meta">' +
            '<strong>' + p.name + '</strong>' +
            '<span>' + p.pos + ' · L' + p.level + ' · ' + ovr + ' OVR</span>' +
            '<span>FIT ' + Math.round(p.fitness) + '% · ' + (p.role || 'Starter') + '</span>' +
          '</div>';
        btn.addEventListener('click', function () { openPlayerProfile(p.id); });
        row.appendChild(btn);
        M.drawPlayerPortrait(btn.querySelector('canvas'), p, kit);
      });
    }
  }

  function switchAppMode(mode) {
    M.Audio.playClick();
    state.appMode = (mode === 'rpg' || mode === 'autopilot' || mode === 'home') ? mode : 'touchline';
    if (state.appMode === 'rpg') state.matchMode = 'director';
    if (state.appMode !== 'autopilot') aiLiveAutopilot = false;
    saveState();
    updateAppModeButtons();
    if (state.appMode === 'home') {
      renderHomeHub();
      showScreen('home');
    } else if (state.preseason) {
      renderPreSeason();
      showScreen('preseason');
    } else if (state.appMode === 'rpg') {
      renderRpgHub();
      showScreen('rpg-hub');
    } else if (state.appMode === 'autopilot') {
      renderAutopilotHub();
      showScreen('autopilot');
    } else {
      renderPrematch();
      showScreen('prematch');
    }
  }

  function switchRpgTab(tab) {
    activeRpgTab = tab;
    ['squad', 'world', 'league', 'tactics'].forEach(function (t) {
      var btn = $('btn-rpgtab-' + t);
      var pane = $('rpg-pane-' + t);
      if (btn) btn.classList.toggle('active', t === tab);
      if (pane) pane.hidden = t !== tab;
    });
    if (tab === 'world') renderWorldPlayerBrowser();
  }

  function createCompactPlayerCard(p, opts) {
    var o = opts || {};
    var tier = M.getPlayerRarityTier ? M.getPlayerRarityTier(p) : { id: 'bronze', label: 'COMMON' };
    var card = document.createElement('div');
    card.className = 'rpg-card-compact tier-' + tier.id;
    var c = p.career || {};
    var ss = p.seasonStats || {};
    var isExternal = !!o.isExternal;
    var isScouted = !isExternal || p.scouted !== false;
    var stats6 = [
      ['PAC', p.pace], ['PAS', p.passing], ['DEF', p.defending],
      ['FIN', p.finishing], ['STA', p.stamina], ['CMP', p.composure]
    ];
    var tilesHtml = stats6.map(function (st, idx) {
      var v20 = Math.max(1, Math.min(20, Math.round(st[1] / 5)));
      if (!isScouted) {
        var lo = Math.max(1, v20 - 2), hi = Math.min(20, v20 + 2);
        return '<div class="cc-stat-tile is-fog"><span>' + st[0] + '</span><strong>' + lo + '–' + hi + '</strong></div>';
      }
      var cls = v20 >= 16 ? ' is-gold' : v20 >= 13 ? ' is-emerald' : '';
      return '<div class="cc-stat-tile' + cls + '"><span>' + st[0] + '</span><strong>' + v20 + '</strong></div>';
    }).join('');

    var apps = (ss.apps || c.apps || 0);
    var goals = (ss.apps ? ss.goals : (c.goals || 0));
    var assists = (ss.apps ? ss.assists : (c.assists || 0));
    var avgRat = (ss.apps && ss.avgRating) ? ss.avgRating : (c.avgRating || 6.8);
    var firstTrait = (isScouted && p.traits && p.traits.length && M.TRAITS[p.traits[0]])
      ? '<span class="rpg-trait-pill">' + M.TRAITS[p.traits[0]].short + '</span>'
      : (!isScouted ? '<span class="player-role">Unscouted</span>' : '');
    var subLine = isExternal
      ? ((p.clubName || 'Club') + ' · ' + (p.nationality || 'INT') + ' · ' + (p.age || 24) + 'y')
      : ((p.role || p.pos) + ' · ' + (p.age || 24) + 'y');

    var actionsHtml = '';
    if (isExternal) {
      var fee = p.value || M.computePlayerValue(p);
      actionsHtml = '<div class="cc-actions">' +
        (!isScouted ? '<button type="button" class="btn btn-tactile btn-sm" data-wscout="' + p.id + '">Scout</button>' : '') +
        '<button type="button" class="btn btn-primary btn-sm" data-wrecruit="' + p.id + '">Sign $' + fee + 'k</button>' +
      '</div>';
    }

    card.innerHTML =
      '<div class="cc-top">' +
        '<div class="cc-name-wrap">' +
          '<span class="cc-name">#' + (p.number || 9) + ' ' + p.name + '</span>' +
          '<span class="cc-sub">' + subLine + '</span>' +
        '</div>' +
        '<span class="rarity-badge tier-' + tier.id + '">' + tier.label + '</span>' +
      '</div>' +
      '<div class="cc-portrait-wrap"><canvas class="rpg-portrait-canvas" width="108" height="132"></canvas></div>' +
      '<div class="cc-stat-tiles">' + tilesHtml + '</div>' +
      '<div class="cc-impact-row">' +
        '<span>' + apps + 'A · ' + goals + 'G/' + assists + 'A</span>' +
        '<span>★ ' + Number(avgRat).toFixed(1) + '</span>' +
      '</div>' +
      '<div class="cc-meta-pills">' +
        (isExternal
          ? '<span class="delta-chip">$' + (p.value || M.computePlayerValue(p)) + 'k</span>'
          : '<span class="fit-pill ' + M.fitnessClass(p.fitness) + '">FIT ' + Math.round(p.fitness) + '%</span>') +
        firstTrait +
      '</div>' +
      actionsHtml;

    card.addEventListener('click', function (e) {
      if (e.target.closest('button')) return;
      openPlayerProfile(isExternal ? p : p.id);
    });
    if (isExternal) {
      var scBtn = card.querySelector('[data-wscout]');
      if (scBtn) scBtn.addEventListener('click', function (e) { e.stopPropagation(); scoutWorldPlayer(p.id); });
      var recBtn = card.querySelector('[data-wrecruit]');
      if (recBtn) recBtn.addEventListener('click', function (e) { e.stopPropagation(); recruitWorldPlayer(p.id); });
    }

    var kit = isExternal
      ? { primary: p.kitPrimary || '#6366F1', secondary: p.kitSecondary || '#1E1B4B', pattern: 'solid' }
      : { primary: M.CLUBS[0].primary, secondary: M.CLUBS[0].secondary, pattern: M.CLUBS[0].pattern };
    M.drawPlayerPortrait(card.querySelector('.rpg-portrait-canvas'), p, kit);
    return card;
  }

  function setWorldStatus(msg, isErr) {
    var el = $('world-status-line');
    if (!el) return;
    el.textContent = msg || '';
    el.className = 'hub-status-line' + (isErr ? ' err' : '');
  }

  function scoutWorldPlayer(pid) {
    var p = (state.worldPlayers || []).find(function (x) { return x.id === pid; });
    if (!p || p.scouted) return;
    if ((state.scoutReports || 0) <= 0) {
      setWorldStatus('No Scout Reports left this matchday — reports replenish after each match.', true);
      return;
    }
    M.Audio.playClick();
    state.scoutReports -= 1;
    p.scouted = true;
    saveState();
    setWorldStatus('Scout Report complete: full attributes & traits unlocked for ' + p.name + ' (' + p.clubName + ', ' + p.leagueName + ')!', false);
    renderWorldPlayerBrowser();
  }

  function recruitWorldPlayer(pid) {
    var idx = (state.worldPlayers || []).findIndex(function (x) { return x.id === pid; });
    if (idx === -1) return;
    var p = state.worldPlayers[idx];
    if (state.roster.length >= 26) {
      setWorldStatus('Squad cap (26) reached — sell or loan out a player in Transfers first.', true);
      return;
    }
    var fee = p.value || M.computePlayerValue(p);
    var wage = p.wage || M.computePlayerWage(p);
    if (state.finances.transferBudget < fee) {
      setWorldStatus('Insufficient Transfer Budget ($' + fee + 'k required; you have $' + state.finances.transferBudget + 'k).', true);
      return;
    }
    if (currentWageBill() + wage > state.finances.wageBudget) {
      setWorldStatus('Wage cap exceeded ($' + (currentWageBill() + wage) + 'k > $' + state.finances.wageBudget + 'k/wk).', true);
      return;
    }
    M.Audio.playClick();
    state.finances.transferBudget -= fee;
    var benchCount = state.roster.filter(function (x) { return !x.starter && x.regStatus === 'bench'; }).length;
    var recruited = Object.assign({}, p, {
      id: 'p_rec_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      starter: false,
      slotIndex: -1,
      regStatus: benchCount < 7 ? 'bench' : 'reserve',
      contractType: 'Permanent',
      squadRole: 'Rotation',
      morale: 86,
      benchedStreak: 0,
      scouted: true
    });
    state.roster.push(recruited);
    state.worldPlayers.splice(idx, 1);
    saveState();
    setWorldStatus('✓ Recruited ' + recruited.name + ' from ' + p.clubName + ' (' + p.leagueName + ') for $' + fee + 'k!', false);
    renderWorldPlayerBrowser();
    if ($('player-profile-modal') && !$('player-profile-modal').hidden) $('player-profile-modal').hidden = true;
  }

  function renderWorldPlayerBrowser() {
    var sel = $('world-league-filter');
    var grid = $('world-cards-grid');
    if (!sel || !grid) return;

    if (!Array.isArray(state.worldPlayers) || state.worldPlayers.length < 40) {
      state.worldPlayers = M.createWorldPlayerDatabase();
    }

    // Populate club/league dropdown once
    if (!sel.options.length) {
      var opts = [
        ['all-world', 'All World Players (' + (state.roster.length + state.worldPlayers.length) + ')'],
        ['domestic-all', 'Touchline Premier — All 6 Clubs'],
        ['club:' + M.USER_CLUB_ID, 'My Club: ' + M.CLUBS[0].name]
      ];
      M.CLUBS.forEach(function (c) {
        if (!c.isUser) opts.push(['club:' + c.id, 'Club: ' + c.name + ' (' + c.identity + ')']);
      });
      opts.push(['foreign-all', 'Foreign Leagues — All 4 International Leagues']);
      M.FOREIGN_LEAGUES.forEach(function (lg) {
        opts.push(['league:' + lg.id, 'Foreign: ' + lg.name + ' (' + lg.region + ')']);
      });
      opts.forEach(function (pair) { sel.add(new Option(pair[1], pair[0])); });
      sel.value = 'foreign-all';
    }

    if ($('world-budget-pills')) {
      $('world-budget-pills').innerHTML =
        '<span class="fin-chip">Budget <strong>$' + state.finances.transferBudget.toLocaleString() + 'k</strong></span>' +
        '<span class="fin-chip">Wages <strong>$' + currentWageBill() + 'k/$' + state.finances.wageBudget + 'k</strong></span>' +
        '<span class="fin-chip">Scouts <strong>' + state.scoutReports + '</strong></span>';
    }

    var filterVal = sel.value || 'foreign-all';
    var q = ($('world-search-input') ? $('world-search-input').value : '').trim().toLowerCase();
    var sortBy = $('world-sort-select') ? $('world-sort-select').value : 'ovr';

    var userWrapped = state.roster.map(function (p) {
      return Object.assign({}, p, { clubId: M.USER_CLUB_ID, clubName: M.CLUBS[0].name, leagueId: 'domestic', leagueName: 'Touchline Premier', _isUserClub: true });
    });

    var pool = [];
    if (filterVal === 'all-world') pool = userWrapped.concat(state.worldPlayers);
    else if (filterVal === 'domestic-all') pool = userWrapped.concat(state.worldPlayers.filter(function (p) { return p.leagueId === 'domestic'; }));
    else if (filterVal === 'foreign-all') pool = state.worldPlayers.filter(function (p) { return p.leagueId !== 'domestic'; });
    else if (filterVal.indexOf('club:') === 0) {
      var cid = filterVal.slice(5);
      pool = cid === M.USER_CLUB_ID ? userWrapped : state.worldPlayers.filter(function (p) { return p.clubId === cid; });
    } else if (filterVal.indexOf('league:') === 0) {
      var lid = filterVal.slice(7);
      pool = state.worldPlayers.filter(function (p) { return p.leagueId === lid; });
    }

    if (activeWorldPos !== 'ALL') {
      pool = pool.filter(function (p) { return p.pos === activeWorldPos; });
    }
    if (q) {
      pool = pool.filter(function (p) {
        return (p.name || '').toLowerCase().indexOf(q) !== -1 ||
          (p.clubName || '').toLowerCase().indexOf(q) !== -1 ||
          (p.nationality || '').toLowerCase().indexOf(q) !== -1 ||
          (p.leagueName || '').toLowerCase().indexOf(q) !== -1;
      });
    }

    pool.sort(function (a, b) {
      if (sortBy === 'rating') return ((b.career && b.career.avgRating) || 0) - ((a.career && a.career.avgRating) || 0);
      if (sortBy === 'goals') return ((b.career && b.career.goals) || 0) - ((a.career && a.career.goals) || 0);
      if (sortBy === 'value') return (b.value || M.computePlayerValue(b)) - (a.value || M.computePlayerValue(a));
      if (sortBy === 'age') return (a.age || 25) - (b.age || 25);
      return M.computePlayerOverall(b) - M.computePlayerOverall(a);
    });

    if ($('world-count-label')) {
      $('world-count-label').textContent = 'Showing ' + Math.min(pool.length, 48) + ' of ' + pool.length + ' players';
    }

    grid.innerHTML = '';
    pool.slice(0, 48).forEach(function (p) {
      grid.appendChild(createCompactPlayerCard(p, { isExternal: !p._isUserClub }));
    });
  }

  function renderRpgHub() {
    updateTopbar();
    updateAppModeButtons();
    var opp = currentOpponent();
    var cupTie = getActiveUserCupTie();
    var mdNum = Math.min(state.matchdayIdx + 1, 10);
    var fxLabel = cupTie ? ('Cup ' + getCupRoundName(state.cup.roundIdx)) : ('Matchday ' + mdNum + ' of 10');

    $('rpg-hub-eyebrow').textContent = 'Season ' + state.season + ' · ' + fxLabel + ' · Clubhouse War-Room';
    $('rpg-hub-fixture-title').textContent = 'Next: vs ' + opp.name + ' (' + (opp.aiArchetype || opp.identity) + ')';

    // Update Procedural Clubhouse Canvas state
    var table = M.computeLeagueTable(state.schedule);
    var uPos = table.findIndex(function (r) { return r.isUser; });
    var uRow = table[uPos] || { pts: 0, w: 0, d: 0, l: 0 };
    var userClub = M.CLUBS[0];
    if (!clubhouseRenderer && $('rpg-clubhouse-canvas')) {
      clubhouseRenderer = new M.ClubhouseRenderer($('rpg-clubhouse-canvas'));
    }
    if (clubhouseRenderer) {
      clubhouseRenderer.setState({
        weatherId: state.currentWeather || 'clear',
        formation: state.formation,
        oppFormation: opp.formation || '4-3-3',
        homePrimary: userClub.primary,
        awayPrimary: opp.primary,
        fixtureLabel: fxLabel,
        oppName: opp.name,
        mgrLevel: state.manager.level,
        mgrXpPct: Math.round((state.manager.xp / Math.max(1, state.manager.xpToNext)) * 100),
        clubRecord: ordinal(uPos + 1) + ' · ' + uRow.pts + ' pts (' + uRow.w + 'W-' + uRow.d + 'D-' + uRow.l + 'L)'
      });
    }

    // Matchday & Season Timeline Ribbon
    var ribbon = $('rpg-timeline-ribbon');
    ribbon.innerHTML = '';
    state.schedule.forEach(function (md, idx) {
      var fx = md.fixtures.find(function (f) { return f.home === M.USER_CLUB_ID || f.away === M.USER_CLUB_ID; });
      if (!fx) return;
      var isHome = fx.home === M.USER_CLUB_ID;
      var rival = M.getClubById(isHome ? fx.away : fx.home);
      var played = fx.homeGoals !== null;
      var uG = isHome ? fx.homeGoals : fx.awayGoals;
      var oG = isHome ? fx.awayGoals : fx.homeGoals;
      var resStr = played ? ((uG > oG ? 'W ' : uG === oG ? 'D ' : 'L ') + uG + '–' + oG) : (isHome ? 'HOME' : 'AWAY');
      var chip = document.createElement('div');
      chip.className = 'timeline-chip' + (idx === state.matchdayIdx ? ' current' : '') + (played ? ' done' : '');
      chip.innerHTML =
        '<div class="tl-top"><span>MD ' + (idx + 1) + '</span><span>' + resStr + '</span></div>' +
        '<span class="tl-opp">' + rival.short + ' · ' + rival.formation + '</span>' +
        '<span class="tl-dna">' + (rival.aiArchetype || rival.identity) + '</span>';
      ribbon.appendChild(chip);

      if (idx === 2 || idx === 5 || idx === 8) {
        var cupChip = document.createElement('div');
        cupChip.className = 'timeline-chip special';
        var rName = idx === 2 ? 'Cup QF' : idx === 5 ? 'Cup SF' : 'Cup Final';
        cupChip.innerHTML = '<div class="tl-top"><span>CUP</span><span>KO</span></div><span class="tl-opp">' + rName + '</span><span class="tl-dna">Penalty Shootout</span>';
        ribbon.appendChild(cupChip);
      }
      if (idx === 4) {
        var winChip = document.createElement('div');
        winChip.className = 'timeline-chip special';
        winChip.innerHTML = '<div class="tl-top"><span>WINDOW</span><span>OPEN</span></div><span class="tl-opp">Mid-Season</span><span class="tl-dna">Transfers &amp; DNA</span>';
        ribbon.appendChild(winChip);
      }
    });

    // Squad RPG Portrait Cards
    var grid = $('rpg-cards-grid');
    grid.innerHTML = '';
    var list = state.roster.filter(function (p) {
      if (activeRpgSquadFilter === 'xi') return p.starter;
      if (activeRpgSquadFilter === 'bench') return !p.starter && p.regStatus === 'bench';
      if (activeRpgSquadFilter === 'reserve') return !p.starter && p.regStatus !== 'bench';
      return true;
    });
    if ($('rpg-squad-eyebrow')) {
      $('rpg-squad-eyebrow').textContent = state.roster.length + '-Player Squad · Showing ' + list.length + ' · Tap any portrait for Character Sheet';
    }
    list.forEach(function (p) {
      grid.appendChild(createCompactPlayerCard(p, { isExternal: false }));
    });

    // Stacked League Standings & Rival DNA Cards
    var stWrap = $('rpg-standings-stack');
    stWrap.innerHTML = '';
    table.forEach(function (row, idx) {
      var clubObj = M.getClubById(row.id) || {};
      var card = document.createElement('div');
      card.className = 'rpg-club-row-card' + (row.isUser ? ' is-user' : '');
      card.innerHTML =
        '<div><strong>' + (idx + 1) + '. ' + row.name + '</strong><div class="player-role">' + row.w + 'W-' + row.d + 'D-' + row.l + 'L · GD ' + (row.gd >= 0 ? '+' : '') + row.gd + (clubObj.aiArchetype ? (' · ' + clubObj.aiArchetype) : '') + '</div></div>' +
        '<span class="lvl-pill">' + row.pts + ' pts</span>';
      stWrap.appendChild(card);
    });

    // Quick Tactics & Presets inside RPG Hub
    var prWrap = $('rpg-presets-pills');
    prWrap.innerHTML = '';
    M.TACTICAL_PRESETS.forEach(function (pr) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'preset-pill' + (activePresetId === pr.id ? ' active' : '');
      b.textContent = pr.name;
      b.addEventListener('click', function () {
        applyBuiltInPreset(pr);
        renderRpgHub();
      });
      prWrap.appendChild(b);
    });
    var cf = M.evaluateCounterFit(opp, state.tactics, state.strategy, getCurrentSlotRoles());
    $('rpg-tactics-summary').innerHTML =
      '<div class="fin-chip">Formation<strong>' + state.formation + '</strong></div>' +
      '<div class="fin-chip">Counter-Fit<strong>' + cf.score + '% (' + cf.label + ')</strong></div>' +
      '<div class="fin-chip">Mentality / Line<strong>' + state.tactics.mentality + ' / ' + state.tactics.defensiveLine + '</strong></div>' +
      '<div class="fin-chip">Pressing / Tempo<strong>' + state.tactics.pressing + ' / ' + state.tactics.tempo + '</strong></div>';
  }

  function runRpgSimMatchday() {
    M.Audio.playClick();
    var healthyStarters = state.roster.filter(function (p) { return p.starter && (p.injuredWeeks || 0) === 0; });
    if (healthyStarters.length < 11) autoPickBestXI();
    var opp = currentOpponent();
    var mdNum = state.matchdayIdx + 1;
    engine = createCurrentMatchEngine(true);
    engine.simulateHeadless();

    var shootoutRes = null;
    if (engine.isCupMatch && engine.score.home === engine.score.away) {
      var hp = 4 + (Math.random() < 0.5 ? 1 : 0);
      var ap = hp === 5 ? 3 : 5;
      shootoutRes = { penHome: hp, penAway: ap, winner: hp > ap ? 'home' : 'away' };
    }

    var hG = engine.score.home, aG = engine.score.away;
    var outcome = hG > aG ? 'W' : (hG === aG ? 'D' : 'L');
    var scoreStr = hG + ' — ' + aG + (shootoutRes ? (' (' + shootoutRes.penHome + '–' + shootoutRes.penAway + 'p)') : '');
    var headline = (engine.isCupMatch ? 'CUP · ' : ('MD ' + mdNum + ' · ')) + M.CLUBS[0].short + ' vs ' + opp.short;
    var sub = 'xG ' + engine.stats.xg.home.toFixed(2) + ' – ' + engine.stats.xg.away.toFixed(2) + ' · ' + (outcome === 'W' ? 'Victory!' : outcome === 'D' ? 'Draw' : 'Defeat');

    // Apply progression, XP, morale, analytics snapshot, and rival fixtures
    openPostMatch(shootoutRes);
    var wasCup = engine.isCupMatch;
    var seasonComplete = !wasCup && state.matchdayIdx >= 9;

    // Update live ticker strip & play 1.5s animated RPG canvas ticker
    $('rpg-ticker-tag').textContent = outcome === 'W' ? 'WIN' : outcome === 'D' ? 'DRAW' : 'LOSS';
    $('rpg-ticker-msg').textContent = headline + ' · ' + scoreStr + ' (' + sub + ')';

    if (seasonComplete) {
      enterPreSeasonWindow();
      return;
    }

    proceedToNextMatchday();
    renderRpgHub();
    showScreen('rpg-hub');
    if (clubhouseRenderer) {
      clubhouseRenderer.triggerSimTicker({ score: scoreStr, headline: headline, sub: sub, outcome: outcome });
    }
  }

  function updateAudioButton() {
    var lbl = $('audio-btn-label') || $('btn-toggle-audio');
    if (lbl) lbl.textContent = M.Audio.isMuted() ? 'Sound: Off' : 'Sound: On';
  }

  function applyTheme(theme) {
    var mode = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = mode;
    var meta = $('meta-theme-color');
    if (meta) meta.setAttribute('content', mode === 'dark' ? '#0D122B' : '#EFE7D6');
    var btn = $('theme-btn-label') || $('btn-toggle-theme');
    if (btn) btn.textContent = mode === 'dark' ? 'Theme: Dark' : 'Theme: Light';
    try { localStorage.setItem(THEME_KEY, mode); } catch (e) {}
    if (engine && !$('post-pane-telemetry').hidden) {
      M.renderPassingNetwork($('canvas-pass-network'), engine);
      M.renderXgStepChart($('canvas-xg-chart'), engine.telemetry.xgTimeline, engine.opponent.name);
    }
  }

  function initTheme() {
    var saved = 'dark';
    try { saved = localStorage.getItem(THEME_KEY) || 'dark'; } catch (e) {}
    applyTheme(saved);
  }

  function registerPWA() {
    if ('serviceWorker' in navigator && (location.protocol === 'http:' || location.protocol === 'https:')) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
  }

  function updateTopbar() {
    var mdNum = Math.min(state.matchdayIdx + 1, 10);
    var cupTie = getActiveUserCupTie();
    var userClub = M.CLUBS[0];
    $('brand-crest-wrap').innerHTML = M.renderClubCrest(userClub, 32);
    $('season-meta').textContent = cupTie
      ? userClub.name + ' · S' + state.season + ' · Cup ' + getCupRoundName(state.cup.roundIdx)
      : userClub.name + ' · S' + state.season + ' · MD ' + mdNum + '/10';
    var rTitle = $('roster-club-title');
    if (rTitle) rTitle.textContent = userClub.name + ' Roster';

    var table = M.computeLeagueTable(state.schedule);
    var posIdx = table.findIndex(function (r) { return r.isUser; });
    var userRow = table[posIdx];
    $('club-record').innerHTML =
      '<svg class="ui-ico" viewBox="0 0 18 18" width="14" height="14" aria-hidden="true"><rect x="2.5" y="10" width="3.5" height="5" rx="0.6" fill="#FBBF24"/><rect x="7.2" y="7" width="3.6" height="8" rx="0.6" fill="#FDE68A"/><rect x="12" y="11.2" width="3.5" height="3.8" rx="0.6" fill="#FBBF24"/><polygon points="9,2.2 9.7,4 11.6,4.1 10.1,5.2 10.6,7 9,6 7.4,7 7.9,5.2 6.4,4.1 8.3,4" fill="#FDE68A"/></svg> ' +
      ordinal(posIdx + 1) + ' · ' + userRow.pts + ' pts';

    var sp = state.manager.skillPoints;
    if ($('mgr-btn-label')) $('mgr-btn-label').textContent = 'L' + state.manager.level;
    if ($('sp-badge')) {
      $('sp-badge').textContent = sp + ' SP';
      $('sp-badge').className = 'sp-dot' + (sp > 0 ? '' : ' empty');
    }
    if ($('hud-budget-val') && state.finances) {
      $('hud-budget-val').textContent = '$' + state.finances.transferBudget.toLocaleString() + 'k';
    }
    var bBadge = $('bnav-hub-badge');
    if (bBadge) {
      bBadge.hidden = sp <= 0;
      bBadge.textContent = String(sp);
    }
    if ($('saves-btn-label')) {
      var slotNum = (activeSlotId || 'slot_1').replace('slot_', '');
      $('saves-btn-label').textContent = '💾 Saves (S' + slotNum + ') & Profile';
    }
    updateAudioButton();
  }

  function renderLeagueTable(tableEl) {
    var rows = M.computeLeagueTable(state.schedule);
    var html = '<thead><tr><th>#</th><th>Club</th><th>MP</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th><th>PTS</th></tr></thead><tbody>';
    rows.forEach(function (r, idx) {
      var gdStr = r.gd > 0 ? '+' + r.gd : String(r.gd);
      var crest = M.renderClubCrest(r.id, 18);
      html += '<tr class="' + (r.isUser ? 'user-club-row' : '') + '"><td>' + (idx + 1) + '</td><td><span class="club-cell-inline">' + crest + '<span>' + r.name + '</span></span></td><td>' + r.mp + '</td><td>' + r.w + '</td><td>' + r.d + '</td><td>' + r.l + '</td><td>' + r.gf + '</td><td>' + r.ga + '</td><td>' + gdStr + '</td><td class="pts-cell">' + r.pts + '</td></tr>';
    });
    html += '</tbody>';
    tableEl.innerHTML = html;
  }

  function renderCupBracket(container) {
    var cup = state.cup;
    if (!cup || !container) return;
    function clubBadge(id) {
      if (!id) return 'TBD';
      var c = M.getClubById(id);
      return '<span class="club-cell-inline">' + M.renderClubCrest(c, 15) + '<span>' + c.short + '</span></span>';
    }
    function tieHtml(t) {
      var isUser = t.home === M.USER_CLUB_ID || t.away === M.USER_CLUB_ID;
      var score = t.winner
        ? (t.homeGoals + '–' + t.awayGoals + (t.penHome !== null ? ' (' + t.penHome + '–' + t.penAway + 'p)' : ''))
        : 'vs';
      return '<div class="cup-match-box' + (isUser ? ' user-tie' : '') + '"><span class="club-cell-inline">' + clubBadge(t.home) + ' <span style="opacity:0.5">v</span> ' + clubBadge(t.away) + '</span><span class="cup-score">' + score + '</span></div>';
    }
    var html =
      '<div><div class="cup-round-title">Quarter-Finals (After MD 3)</div>' + tieHtml(cup.qf[0]) + tieHtml(cup.qf[1]) + '</div>' +
      '<div><div class="cup-round-title">Semi-Finals (After MD 6)</div>' + tieHtml(cup.sf[0]) + tieHtml(cup.sf[1]) + '</div>' +
      '<div><div class="cup-round-title">touchline-RPG Cup Final (After MD 9)</div>' + tieHtml(cup.final) + '</div>';
    if (cup.champion) {
      var champ = M.getClubById(cup.champion);
      html += '<div class="tactical-advisory"><strong>Cup Winner:</strong> ' + M.renderClubCrest(champ, 16) + ' ' + champ.name + '</div>';
    }
    container.innerHTML = html;
  }

  /* ========================================================================
     MANAGER SKILL TREE MODAL
     ======================================================================== */
  function openSkillTree() {
    M.Audio.playClick();
    renderSkillTree();
    var st = $('save-io-status');
    if (st) { st.className = 'save-io-status'; st.textContent = 'Export or restore your full season, roster & skill tree (.json).'; }
    $('skill-tree-modal').hidden = false;
  }

  function exportSaveFile() {
    M.Audio.playClick();
    var now = new Date();
    function pad2(n) { return (n < 10 ? '0' : '') + n; }
    var stamp = now.getFullYear() + pad2(now.getMonth() + 1) + pad2(now.getDate()) + '-' + pad2(now.getHours()) + pad2(now.getMinutes());
    var payload = {
      app: 'touchline-RPG',
      schemaVersion: 4,
      exportedAt: now.toISOString(),
      state: state
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'touchline-rpg-save-s' + state.season + '-md' + (state.matchdayIdx + 1) + '-' + stamp + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);

    var st = $('save-io-status');
    if (st) {
      st.className = 'save-io-status ok';
      st.textContent = '✓ Exported Season ' + state.season + ' · Matchday ' + (state.matchdayIdx + 1) + ' backup.';
    }
  }

  function importSaveFile(file) {
    var st = $('save-io-status');
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ''));
        var incoming = (parsed && parsed.state) ? parsed.state : parsed;
        if (!incoming || !Array.isArray(incoming.roster) || incoming.roster.length < 14 || !Array.isArray(incoming.schedule) || incoming.schedule.length !== 10) {
          throw new Error('Invalid touchline-RPG save structure.');
        }
        clearTimeout(simTimer);
        if (renderer) renderer.stop();
        state = incoming;
        if (!state.slotRoles) state.slotRoles = M.createDefaultSlotRoles();
        if (!state.manager) state.manager = { level: 1, xp: 0, xpToNext: 100, skillPoints: 1, perks: [] };
        if (!state.setPiece) state.setPiece = { routine: 'near-post', takerId: state.roster[0].id };
        if (!state.chemistry) state.chemistry = {};
        if (!state.cup) state.cup = M.createCupBracket();
        if (!state.clubIdentity) state.clubIdentity = Object.assign({}, M.DEFAULT_USER_IDENTITY);
        M.applyUserClubIdentity(state.clubIdentity);
        M.hydrateRosterPhase7(state.roster);
        if (!state.finances) state.finances = { transferBudget: 1200, wageBudget: 85, lastPayoutNote: '' };
        if (typeof state.scoutReports !== 'number') state.scoutReports = 2;
        if (!Array.isArray(state.transferMarket) || !state.transferMarket.length) {
          state.transferMarket = M.generateTransferMarket(state.season || 1, 'imp');
        }
        if (!state.currentWeather) state.currentWeather = 'clear';

        saveState();
        renderSkillTree();
        updateTopbar();
        if (state.preseason) { renderPreSeason(); showScreen('preseason'); }
        else { renderPrematch(); showScreen('prematch'); }

        M.Audio.playClick();
        if (st) {
          st.className = 'save-io-status ok';
          st.textContent = '✓ Restored Season ' + state.season + ' · Matchday ' + (state.matchdayIdx + 1) + ' save!';
        }
      } catch (err) {
        if (st) {
          st.className = 'save-io-status err';
          st.textContent = 'Could not import save: ' + (err && err.message ? err.message : 'Invalid JSON.');
        }
      }
    };
    reader.readAsText(file);
  }
  function closeSkillTree() {
    $('skill-tree-modal').hidden = true;
    if ($('screen-prematch').classList.contains('active')) renderPrematch();
    updateTopbar();
  }

  function switchManagerModalTab(tab) {
    var isHof = tab === 'hof';
    $('btn-mtab-skills').classList.toggle('active', !isHof);
    $('btn-mtab-hof').classList.toggle('active', isHof);
    $('mgr-pane-skills').hidden = isHof;
    $('mgr-pane-hof').hidden = !isHof;
    $('mgr-modal-title').textContent = isHof ? 'Club Hall of Fame & Trophy Room' : 'Manager Skill Tree';
    if (isHof) renderHallOfFame();
  }

  function renderHallOfFame() {
    if (!state.hallOfFame) state.hallOfFame = M.createInitialHallOfFame();
    var hof = state.hallOfFame;
    var tr = hof.trophies || { leagueTitles: [], cupTitles: [], managerAwards: [] };

    function fmtSeasons(arr) {
      return arr && arr.length ? arr.map(function (s) { return 'S' + s; }).join(' · ') : 'None yet';
    }

    $('hof-trophy-cabinet').innerHTML =
      '<div class="trophy-box"><span class="trophy-count">' + tr.leagueTitles.length + '</span><span class="trophy-title">League Titles</span><span class="trophy-seasons">' + fmtSeasons(tr.leagueTitles) + '</span></div>' +
      '<div class="trophy-box"><span class="trophy-count">' + tr.cupTitles.length + '</span><span class="trophy-title">touchline-RPG Cups</span><span class="trophy-seasons">' + fmtSeasons(tr.cupTitles) + '</span></div>' +
      '<div class="trophy-box"><span class="trophy-count">' + tr.managerAwards.length + '</span><span class="trophy-title">Manager of the Season</span><span class="trophy-seasons">' + fmtSeasons(tr.managerAwards) + '</span></div>';

    // All-Time Club Records Strip
    var atr = hof.allTimeRecords || { matches: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, bestPts: 0, bestPtsSeason: null };
    var allPlayersByGoals = state.roster.slice().sort(function (a, b) { return ((b.career && b.career.goals) || 0) - ((a.career && a.career.goals) || 0); });
    var allPlayersByAssists = state.roster.slice().sort(function (a, b) { return ((b.career && b.career.assists) || 0) - ((a.career && a.career.assists) || 0); });
    var topG = allPlayersByGoals[0], topA = allPlayersByAssists[0];
    if ($('hof-alltime-bar')) {
      $('hof-alltime-bar').innerHTML =
        '<div class="fin-chip">All-Time Record<strong>' + atr.wins + 'W-' + atr.draws + 'D-' + atr.losses + 'L</strong></div>' +
        '<div class="fin-chip">All-Time GF/GA<strong>' + atr.gf + ' / ' + atr.ga + '</strong></div>' +
        '<div class="fin-chip">Best Season<strong>' + (atr.bestPtsSeason ? (atr.bestPts + ' pts (S' + atr.bestPtsSeason + ')') : '—') + '</strong></div>' +
        '<div class="fin-chip">All-Time Scorer<strong>' + (topG && topG.career && topG.career.goals ? (topG.name + ' (' + topG.career.goals + 'G)') : '—') + '</strong></div>' +
        '<div class="fin-chip">All-Time Playmaker<strong>' + (topA && topA.career && topA.career.assists ? (topA.name + ' (' + topA.career.assists + 'A)') : '—') + '</strong></div>';
    }

    var tbody = $('hof-ledger-tbody');
    tbody.innerHTML = '';
    if (!hof.seasonLedger || !hof.seasonLedger.length) {
      tbody.innerHTML = '<tr><td colspan="6" style="color:var(--slate-500)">Complete Matchday 10 to record your first season in the Club Ledger.</td></tr>';
      if ($('hof-season-archive')) $('hof-season-archive').hidden = true;
    } else {
      hof.seasonLedger.forEach(function (row) {
        var trEl = document.createElement('tr');
        trEl.className = 'hof-ledger-row';
        trEl.dataset.season = String(row.season);
        trEl.title = 'Click to inspect Season ' + row.season + ' full league table, awards & squad stats';
        trEl.innerHTML =
          '<td><strong>S' + row.season + '</strong></td>' +
          '<td>' + ordinal(row.finish) + ' (' + row.pts + ' pts)</td>' +
          '<td>' + row.record + '</td>' +
          '<td>' + row.gfGa + '</td>' +
          '<td>' + row.cupResult + '</td>' +
          '<td>' + row.topScorer + '</td>';
        trEl.addEventListener('click', function () {
          M.Audio.playClick();
          tbody.querySelectorAll('.hof-ledger-row').forEach(function (r) { r.classList.toggle('active', r === trEl); });
          renderSeasonArchiveDetail(row.season);
        });
        tbody.appendChild(trEl);
      });
    }

    var legGrid = $('hof-legends-grid');
    legGrid.innerHTML = '';
    if (!hof.legends || !hof.legends.length) {
      legGrid.innerHTML = '<span class="player-role">Players who reach 50+ career G/A or depart after 3+ seasons with 7.4+ avg rating are inducted automatically.</span>';
    } else {
      hof.legends.forEach(function (leg) {
        var card = document.createElement('div');
        card.className = 'legend-card';
        var traitsHtml = (leg.traits || []).map(function (tid) { return M.TRAITS[tid] ? '<span class="trait-chip">' + M.TRAITS[tid].short + '</span>' : ''; }).join(' ');
        var awardsHtml = (leg.awards || []).map(function (aw) { return '<span class="award-pill">★ ' + aw + '</span>'; }).join(' ');
        card.innerHTML =
          '<div class="prog-top"><span class="prog-name"><span class="pos-tag pos-' + leg.pos + '">' + leg.pos + '</span> ' + leg.name + '</span><span class="lvl-pill">OVR ' + leg.peakOvr + '</span></div>' +
          '<div class="player-role">' + leg.reason + ' · Inducted S' + leg.inductedSeason + '</div>' +
          '<div class="player-role">' + leg.career.apps + ' Apps · ' + leg.career.goals + 'G / ' + leg.career.assists + 'A · ' + (leg.career.avgRating ? leg.career.avgRating.toFixed(1) : '—') + ' Rat</div>' +
          (traitsHtml ? '<div class="player-subline">' + traitsHtml + '</div>' : '') +
          (awardsHtml ? '<div class="profile-awards-list">' + awardsHtml + '</div>' : '');
        legGrid.appendChild(card);
      });
    }
  }

  function renderSeasonArchiveDetail(seasonNum) {
    var box = $('hof-season-archive');
    if (!box || !state.hallOfFame || !Array.isArray(state.hallOfFame.seasonArchives)) return;
    var arch = state.hallOfFame.seasonArchives.find(function (a) { return a.season === seasonNum; });
    if (!arch) {
      box.hidden = false;
      box.innerHTML = '<span class="player-role">Detailed table &amp; squad stats archive was not saved for Season ' + seasonNum + '.</span>';
      return;
    }

    var aw = arch.awards || {};
    var awardsHtml =
      '<div class="archive-awards-row">' +
      (aw.goldenBoot ? '<span class="award-pill">★ Golden Boot: ' + aw.goldenBoot.name + ' (' + aw.goldenBoot.goals + 'G)</span>' : '') +
      (aw.playmaker ? '<span class="award-pill">★ Playmaker: ' + aw.playmaker.name + ' (' + aw.playmaker.assists + 'A)</span>' : '') +
      (aw.goldenGlove ? '<span class="award-pill">★ Golden Glove: ' + aw.goldenGlove.name + ' (' + aw.goldenGlove.cleanSheets + ' CS)</span>' : '') +
      (aw.managerOfSeason ? '<span class="award-pill">★ Manager: ' + aw.managerOfSeason.clubName + '</span>' : '') +
      '</div>';

    var tblRows = (arch.table || []).map(function (r, idx) {
      return '<tr' + (r.isUser ? ' class="user-club-row"' : '') + '><td>' + (idx + 1) + '</td><td>' + r.name + '</td><td>' + r.mp + '</td><td>' + r.w + '</td><td>' + r.d + '</td><td>' + r.l + '</td><td>' + r.gf + '</td><td>' + r.ga + '</td><td class="pts-cell">' + r.pts + '</td></tr>';
    }).join('');

    var topPlayers = (arch.playerStats || []).filter(function (p) { return p.apps > 0; }).slice(0, 8).map(function (p) {
      return '<div class="archive-player-chip"><span><strong>' + p.name + '</strong> (' + p.pos + ')</span><span>' + p.apps + 'A · ' + p.goals + 'G/' + p.assists + 'A · ' + (p.avgRating ? p.avgRating.toFixed(1) : '—') + '</span></div>';
    }).join('');

    box.hidden = false;
    box.innerHTML =
      '<div class="archive-detail-head"><strong>Season ' + arch.season + ' Complete Archive · Cup: ' + (arch.cupChampionName || arch.cupResult || '—') + '</strong>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="btn-close-archive-detail">Hide</button></div>' +
      awardsHtml +
      '<div class="table-wrap"><table class="league-table"><thead><tr><th>#</th><th>Club</th><th>MP</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>PTS</th></tr></thead><tbody>' + tblRows + '</tbody></table></div>' +
      '<div><span class="eyebrow">Squad Season Statistics (Top Contributors)</span><div class="archive-players-grid">' + (topPlayers || '<span class="player-role">No match appearances recorded.</span>') + '</div></div>';

    var closeBtn = $('btn-close-archive-detail');
    if (closeBtn) closeBtn.addEventListener('click', function () { box.hidden = true; });
  }

  function unlockPerk(perkId) {
    var perk = null;
    M.MANAGER_BRANCHES.forEach(function (b) { b.perks.forEach(function (pk) { if (pk.id === perkId) perk = pk; }); });
    if (!perk || hasManagerPerk(perkId)) return;
    if (perk.requires && !hasManagerPerk(perk.requires)) return;
    if (state.manager.skillPoints < perk.cost) return;
    M.Audio.playClick();
    state.manager.skillPoints -= perk.cost;
    state.manager.perks.push(perkId);
    saveState();
    renderSkillTree();
    updateTopbar();
  }

  function renderSkillTree() {
    var m = state.manager;
    $('mgr-level-label').textContent = 'Manager Level ' + m.level;
    $('mgr-xp-label').textContent = m.xp + ' / ' + m.xpToNext + ' XP';
    $('mgr-xp-bar').style.width = Math.min(100, Math.round((m.xp / m.xpToNext) * 100)) + '%';
    $('mgr-sp-count').textContent = String(m.skillPoints);

    var grid = $('skill-branches-grid');
    grid.innerHTML = '';
    M.MANAGER_BRANCHES.forEach(function (branch) {
      var col = document.createElement('div');
      col.className = 'skill-branch';
      var html = '<div class="branch-title">' + branch.name + '</div><div class="branch-sub">' + branch.subtitle + '</div>';
      branch.perks.forEach(function (pk) {
        var unlocked = hasManagerPerk(pk.id);
        var prereqMet = !pk.requires || hasManagerPerk(pk.requires);
        var canBuy = !unlocked && prereqMet && m.skillPoints >= pk.cost;
        var statusHtml = unlocked
          ? '<span class="delta-chip">✓ Unlocked</span>'
          : canBuy
          ? '<button class="btn btn-primary btn-sm unlock-perk-btn" data-perk="' + pk.id + '">Unlock (' + pk.cost + ' SP)</button>'
          : '<span class="player-role">' + (prereqMet ? 'Needs ' + pk.cost + ' SP' : 'Requires Tier 1') + '</span>';
        html += '<div class="perk-card ' + (unlocked ? 'unlocked' : (!prereqMet ? 'locked' : '')) + '"><div class="perk-name">' + pk.name + '</div><div class="perk-desc">' + pk.desc + '</div><div>' + statusHtml + '</div></div>';
      });
      col.innerHTML = html;
      grid.appendChild(col);
    });
    grid.querySelectorAll('.unlock-perk-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { unlockPerk(btn.dataset.perk); });
    });
  }

  /* ========================================================================
     PHASE 7: SCOUTING, TRANSFER & LOAN HUB (Budgets, Fog-of-War, Morale)
     ======================================================================== */
  function currentWageBill() {
    return state.roster.reduce(function (sum, p) { return sum + (p.wage || 3); }, 0);
  }

  function isTransferWindowOpen() {
    return !!state.preseason || state.matchdayIdx === 0 || state.matchdayIdx === 5;
  }

  function setHubStatus(msg, isErr) {
    var el = $('hub-status-line');
    if (!el) return;
    el.textContent = msg || '';
    el.className = 'hub-status-line' + (isErr ? ' err' : '');
  }

  function openTransferHub() {
    M.Audio.playClick();
    setHubStatus(state.finances.lastPayoutNote || '', false);
    renderTransferHub();
    $('transfer-hub-modal').hidden = false;
  }

  function closeTransferHub() {
    $('transfer-hub-modal').hidden = true;
    renderPrematch();
  }

  function convertBudget(toWage) {
    M.Audio.playClick();
    var f = state.finances;
    if (toWage) {
      if (f.transferBudget < 50) { setHubStatus('Need at least $50k Transfer Budget to convert.', true); return; }
      f.transferBudget -= 50;
      f.wageBudget += 1;
      setHubStatus('Converted $50k Transfer Budget → +$1k/wk Wage Cap.', false);
    } else {
      if (f.wageBudget - 1 < currentWageBill()) { setHubStatus('Cannot lower Wage Cap below current wage bill ($' + currentWageBill() + 'k/wk).', true); return; }
      f.wageBudget -= 1;
      f.transferBudget += 50;
      setHubStatus('Converted $1k/wk Wage Cap → +$50k Transfer Budget.', false);
    }
    saveState();
    renderTransferHub();
  }

  function scoutTarget(targetId) {
    var t = state.transferMarket.find(function (x) { return x.id === targetId; });
    if (!t || t.scouted) return;
    if (state.scoutReports <= 0) { setHubStatus('No Scout Reports left this matchday — reports refresh after each match.', true); return; }
    M.Audio.playClick();
    state.scoutReports -= 1;
    t.scouted = true;
    setHubStatus('Scout Report complete: exact attributes, injury proneness & traits revealed for ' + t.name + '!', false);
    saveState();
    renderTransferHub();
  }

  function signOrLoanTarget(targetId) {
    if (!isTransferWindowOpen()) {
      setHubStatus('Transfer Window is currently closed (Scouting only). Re-opens at Mid-Season (MD 5→6) and Pre-Season.', true);
      return;
    }
    if (state.roster.length >= 26) {
      setHubStatus('Maximum squad cap of 26 players reached — sell or loan out a player first.', true);
      return;
    }
    var idx = state.transferMarket.findIndex(function (x) { return x.id === targetId; });
    if (idx === -1) return;
    var t = state.transferMarket[idx];
    var f = state.finances;
    if (f.transferBudget < t.fee) {
      setHubStatus('Insufficient Transfer Budget ($' + t.fee + 'k required). Convert wage budget or sell a player.', true);
      return;
    }
    if (currentWageBill() + t.wage > f.wageBudget) {
      setHubStatus('Wage cap exceeded ($' + (currentWageBill() + t.wage) + 'k > $' + f.wageBudget + 'k/wk). Convert budget or offload a player.', true);
      return;
    }

    M.Audio.playClick();
    f.transferBudget -= t.fee;
    var benchCountNow = state.roster.filter(function (p) { return !p.starter && p.regStatus === 'bench'; }).length;
    var signed = Object.assign({}, t, {
      id: 'p_tr_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      starter: false,
      slotIndex: -1,
      regStatus: benchCountNow < 7 ? 'bench' : 'reserve',
      morale: 84,
      benchedStreak: 0
    });
    delete signed.marketCategory;
    delete signed.scouted;
    delete signed.fee;
    delete signed.fogSeed;

    // Morale impact: signing a competitor lowers existing Key Starters in same primary role by -8
    var affected = [];
    state.roster.forEach(function (p) {
      if (p.pos === signed.pos && p.squadRole === 'Key Starter') {
        p.morale = Math.max(25, (p.morale || 80) - 8);
        affected.push(p.name);
      }
    });

    state.roster.push(signed);
    state.transferMarket.splice(idx, 1);
    var dealLabel = signed.contractType === 'Loan' ? 'Loaned in ' : 'Signed ';
    var moraleNote = affected.length ? (' Competition lowered morale for ' + affected.slice(0, 2).join(', ') + ' (-8).') : '';
    setHubStatus(dealLabel + signed.name + ' (' + signed.pos + ', $' + signed.wage + 'k/wk)!' + moraleNote, false);
    saveState();
    renderTransferHub();
    renderRosterTable();
  }

  function sellOrLoanOutPlayer(playerId, mode) {
    if (!isTransferWindowOpen()) {
      setHubStatus('Transfer Window is closed — outgoing deals open at Mid-Season (MD 5→6) and Pre-Season.', true);
      return;
    }
    if (state.roster.length <= 18) {
      setHubStatus('Minimum squad depth of 18 players enforced — cannot offload further.', true);
      return;
    }
    var idx = state.roster.findIndex(function (p) { return p.id === playerId; });
    if (idx === -1) return;
    var p = state.roster[idx];
    if (p.contractType === 'Loan' && mode === 'sell') {
      setHubStatus('Cannot permanently sell a loaned-in player.', true);
      return;
    }

    M.Audio.playClick();
    if (mode === 'sell') {
      if (!state.hallOfFame) state.hallOfFame = M.createInitialHallOfFame();
      M.checkLegendInduction(state.hallOfFame, p, 'departed', state.season);
    }
    var val = M.computePlayerValue(p);
    var proceeds = mode === 'sell' ? Math.round((val * 0.80) / 10) * 10 : Math.round((val * 0.20) / 10) * 10;
    state.finances.transferBudget += proceeds;
    var wasStarter = p.starter;
    state.roster.splice(idx, 1);
    if (wasStarter) autoPickBestXI();
    setHubStatus((mode === 'sell' ? 'Sold ' : 'Loaned out ') + p.name + ' for +$' + proceeds + 'k (freed $' + p.wage + 'k/wk).', false);
    saveState();
    renderTransferHub();
    renderRosterTable();
  }

  function fogRange(val100, seed) {
    var v20 = Math.max(1, Math.min(20, Math.round(val100 / 5)));
    var lo = Math.max(1, v20 - 2 - (seed % 2));
    var hi = Math.min(20, v20 + 2 + ((seed + 1) % 2));
    return lo + '–' + hi;
  }

  function renderTransferHub() {
    var f = state.finances;
    var open = isTransferWindowOpen();
    $('hub-window-eyebrow').textContent = open
      ? (state.matchdayIdx === 5 ? 'Mid-Season Transfer Window · OPEN' : 'Transfer Window · OPEN')
      : 'Transfer Window · Closed (Scouting Only — Opens MD 5→6)';
    $('fin-transfer-val').textContent = '$' + f.transferBudget.toLocaleString() + 'k';
    $('fin-wage-val').textContent = '$' + currentWageBill() + 'k / $' + f.wageBudget + 'k';
    $('fin-scout-val').textContent = String(state.scoutReports);

    var counts = { transfer: 0, loan: 0, free: 0 };
    state.transferMarket.forEach(function (t) { if (counts[t.marketCategory] !== undefined) counts[t.marketCategory] += 1; });
    $('htab-transfer').textContent = 'Transfers (' + counts.transfer + ')';
    $('htab-loan').textContent = 'Loans (' + counts.loan + ')';
    $('htab-free').textContent = 'Free Agents (' + counts.free + ')';
    $('htab-squad').textContent = 'My Squad (' + state.roster.length + ')';

    ['transfer', 'loan', 'free', 'squad'].forEach(function (k) {
      $('htab-' + k).classList.toggle('active', activeHubTab === k);
    });

    var grid = $('hub-cards-grid');
    grid.innerHTML = '';

    if (activeHubTab === 'squad') {
      state.roster.forEach(function (p) {
        var card = document.createElement('div');
        card.className = 'hub-card';
        var val = M.computePlayerValue(p);
        var sellVal = Math.round((val * 0.80) / 10) * 10;
        var loanVal = Math.round((val * 0.20) / 10) * 10;
        var morCls = p.morale >= 75 ? 'mor-high' : p.morale >= 55 ? 'mor-mid' : 'mor-low';
        card.innerHTML =
          '<div class="prog-top"><span class="prog-name"><span class="pos-tag pos-' + p.pos + '">' + p.pos + '</span> ' + p.name + '</span><span class="morale-pill ' + morCls + '">MOR ' + p.morale + '</span></div>' +
          '<div class="player-subline"><span class="player-role">' + p.squadRole + ' · ' + p.contractType + ' · $' + p.wage + 'k/wk</span></div>' +
          '<div class="cand-stats"><span>PAC ' + Math.round(p.pace / 5) + '</span><span>PAS ' + Math.round(p.passing / 5) + '</span><span>DEF ' + Math.round(p.defending / 5) + '</span><span>FIN ' + Math.round(p.finishing / 5) + '</span><span>STA ' + Math.round(p.stamina / 5) + '</span><span>CMP ' + Math.round(p.composure / 5) + '</span></div>' +
          '<div class="hub-card-actions">' +
          '<button class="btn btn-ghost btn-sm" data-sell="' + p.id + '"' + (p.contractType === 'Loan' ? ' disabled' : '') + '>Sell (+$' + sellVal + 'k)</button>' +
          '<button class="btn btn-ghost btn-sm" data-loanout="' + p.id + '">Loan Out (+$' + loanVal + 'k)</button>' +
          '</div>';
        grid.appendChild(card);
      });
      grid.querySelectorAll('[data-sell]').forEach(function (b) { b.addEventListener('click', function () { sellOrLoanOutPlayer(b.dataset.sell, 'sell'); }); });
      grid.querySelectorAll('[data-loanout]').forEach(function (b) { b.addEventListener('click', function () { sellOrLoanOutPlayer(b.dataset.loanout, 'loan'); }); });
      return;
    }

    var list = state.transferMarket.filter(function (t) { return t.marketCategory === activeHubTab; });
    list.forEach(function (t) {
      var card = document.createElement('div');
      card.className = 'hub-card' + (t.scouted ? ' scouted' : '');
      var feeLabel = t.marketCategory === 'transfer' ? ('Fee $' + t.fee + 'k') : (t.marketCategory === 'loan' ? ('Loan $' + t.fee + 'k · 50% wage') : 'Free Agent');
      var statsHtml;
      var metaExtra;
      if (t.scouted) {
        var traitsStr = (t.traits && t.traits.length) ? t.traits.map(function (tid) { return M.TRAITS[tid] ? M.TRAITS[tid].short : tid; }).join(', ') : 'None';
        statsHtml =
          '<div class="cand-stats">' +
          '<span>PAC ' + Math.round(t.pace / 5) + '</span><span>PAS ' + Math.round(t.passing / 5) + '</span><span>DEF ' + Math.round(t.defending / 5) + '</span>' +
          '<span>FIN ' + Math.round(t.finishing / 5) + '</span><span>STA ' + Math.round(t.stamina / 5) + '</span><span>CMP ' + Math.round(t.composure / 5) + '</span>' +
          '</div>';
        metaExtra = '<span class="trait-chip">Trait: ' + traitsStr + '</span> <span class="player-role">INJ ' + t.injuryProneness + '</span>';
      } else {
        statsHtml =
          '<div class="cand-stats fog-stat">' +
          '<span>PAC ' + fogRange(t.pace, t.fogSeed) + '</span><span>PAS ' + fogRange(t.passing, t.fogSeed + 1) + '</span><span>DEF ' + fogRange(t.defending, t.fogSeed + 2) + '</span>' +
          '<span>FIN ' + fogRange(t.finishing, t.fogSeed + 3) + '</span><span>STA ' + fogRange(t.stamina, t.fogSeed + 4) + '</span><span>CMP ' + fogRange(t.composure, t.fogSeed + 2) + '</span>' +
          '</div>';
        metaExtra = '<span class="player-role">Trait: ? · INJ: ? (Unscouted)</span>';
      }

      var actionLabel = t.marketCategory === 'loan' ? ('Loan ($' + t.fee + 'k)') : (t.fee > 0 ? ('Sign ($' + t.fee + 'k)') : 'Sign Free');
      card.innerHTML =
        '<div class="prog-top"><span class="prog-name"><span class="pos-tag pos-' + t.pos + '">' + t.pos + '</span> ' + t.name + '</span><span class="lvl-pill">L' + t.level + '</span></div>' +
        '<div class="player-subline"><span class="player-role">' + feeLabel + ' · $' + t.wage + 'k/wk</span></div>' +
        statsHtml +
        '<div class="player-subline">' + metaExtra + '</div>' +
        '<div class="hub-card-actions">' +
        (!t.scouted ? '<button class="btn btn-ghost btn-sm" data-scout="' + t.id + '">Scout (1 Report)</button>' : '<span class="delta-chip">✓ Scouted</span>') +
        '<button class="btn btn-primary btn-sm" data-sign="' + t.id + '">' + actionLabel + '</button>' +
        '</div>';
      grid.appendChild(card);
    });

    grid.querySelectorAll('[data-scout]').forEach(function (b) { b.addEventListener('click', function () { scoutTarget(b.dataset.scout); }); });
    grid.querySelectorAll('[data-sign]').forEach(function (b) { b.addEventListener('click', function () { signOrLoanTarget(b.dataset.sign); }); });
  }

  /* ========================================================================
     PHASE 15C & 15D: MANAGER/CLUB PROFILE BUILDER & 3-SLOT SAVE DRAWER
     ======================================================================== */
  function openProfileBuilder(isOnboarding) {
    M.Audio.playClick();
    var prof = state.managerProfile || M.DEFAULT_MANAGER_PROFILE;
    var cid = state.clubIdentity || M.DEFAULT_USER_IDENTITY;
    pbDraft = {
      isOnboarding: !!isOnboarding,
      mgrName: prof.name || 'E. Vance',
      mgrNat: prof.nationality || 'ENG',
      mgrPhil: prof.philosophy || 'Balanced',
      clubName: cid.name || 'Alderbrook FC',
      clubCode: (cid.short || 'ALD').slice(0, 3).toUpperCase(),
      crestShape: (['shield', 'laurel', 'crown', 'diamond'].indexOf(cid.crestShape) !== -1) ? cid.crestShape : 'shield',
      primary: cid.primary || '#6BA3BE',
      secondary: cid.secondary || '#2E4D5C'
    };

    var natSel = $('pb-mgr-nat');
    if (natSel && !natSel.options.length) {
      M.MANAGER_NATIONALITIES.forEach(function (n) { natSel.add(new Option(n, n)); });
    }
    var philSel = $('pb-mgr-phil');
    if (philSel && !philSel.options.length) {
      M.MANAGER_PHILOSOPHIES.forEach(function (ph) { philSel.add(new Option(ph.name, ph.id)); });
    }

    $('pb-eyebrow').textContent = isOnboarding
      ? 'Welcome to touchline-RPG · First-Run Identity & Philosophy'
      : 'Edit Manager & Club Identity · Live Kit & Crest Preview';
    $('btn-save-profile-builder').textContent = isOnboarding
      ? 'Begin Career & Save to Slot ' + activeSlotId.replace('slot_', '')
      : 'Save Profile & Apply Kit Colors';

    renderProfileBuilder();
    $('profile-builder-modal').hidden = false;
  }

  function closeProfileBuilder() {
    $('profile-builder-modal').hidden = true;
    if (needsOnboarding) {
      needsOnboarding = false;
      state.onboarded = true;
      saveState();
    }
  }

  function renderProfileBuilder() {
    if (!pbDraft) return;
    $('pb-mgr-name').value = pbDraft.mgrName;
    $('pb-mgr-nat').value = pbDraft.mgrNat;
    $('pb-mgr-phil').value = pbDraft.mgrPhil;
    $('pb-club-name').value = pbDraft.clubName;
    $('pb-club-code').value = pbDraft.clubCode;
    $('pb-crest-shape').value = pbDraft.crestShape;

    var philObj = M.MANAGER_PHILOSOPHIES.find(function (x) { return x.id === pbDraft.mgrPhil; }) || M.MANAGER_PHILOSOPHIES[4];
    $('pb-preview-club').textContent = (pbDraft.clubName || 'Alderbrook FC') + ' (' + (pbDraft.clubCode || 'ALD') + ')';
    $('pb-preview-mgr').textContent = (pbDraft.mgrName || 'E. Vance') + ' (' + pbDraft.mgrNat + ') · ' + philObj.name;
    $('pb-philosophy-bonus').textContent = philObj.bonus;

    $('pb-crest-preview').innerHTML = M.renderClubCrest(M.CLUBS[0], 66, {
      primary: pbDraft.primary,
      secondary: pbDraft.secondary,
      crestShape: pbDraft.crestShape,
      short: pbDraft.clubCode
    });
    var samplePlayer = state.roster[7] || state.roster[0];
    if (samplePlayer && $('pb-portrait-preview')) {
      M.drawPlayerPortrait($('pb-portrait-preview'), samplePlayer, {
        primary: pbDraft.primary,
        secondary: pbDraft.secondary,
        pattern: (state.clubIdentity && state.clubIdentity.pattern) || 'shoulder-yoke'
      });
    }

    function paintSwatches(elId, key) {
      var wrap = $(elId);
      wrap.innerHTML = '';
      M.TWILIGHT_SWATCHES.forEach(function (sw) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'color-swatch-btn' + (pbDraft[key].toUpperCase() === sw.hex.toUpperCase() ? ' active' : '');
        btn.style.background = sw.hex;
        btn.title = sw.name;
        btn.addEventListener('click', function () {
          M.Audio.playClick();
          pbDraft[key] = sw.hex;
          renderProfileBuilder();
        });
        wrap.appendChild(btn);
      });
    }
    paintSwatches('pb-primary-swatches', 'primary');
    paintSwatches('pb-secondary-swatches', 'secondary');
  }

  function applyProfileBuilder() {
    if (!pbDraft) return;
    M.Audio.playClick();
    var prevPhil = state.managerProfile ? state.managerProfile.philosophy : null;
    state.managerProfile = {
      name: (pbDraft.mgrName || 'E. Vance').trim() || 'E. Vance',
      nationality: pbDraft.mgrNat || 'ENG',
      philosophy: pbDraft.mgrPhil || 'Balanced'
    };
    if (!state.clubIdentity) state.clubIdentity = Object.assign({}, M.DEFAULT_USER_IDENTITY);
    state.clubIdentity.name = (pbDraft.clubName || 'Alderbrook FC').trim() || 'Alderbrook FC';
    state.clubIdentity.short = (pbDraft.clubCode || '').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || state.clubIdentity.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'ALD';
    state.clubIdentity.crestShape = pbDraft.crestShape || 'shield';
    state.clubIdentity.primary = pbDraft.primary || '#6BA3BE';
    state.clubIdentity.secondary = pbDraft.secondary || '#2E4D5C';
    state.onboarded = true;
    needsOnboarding = false;

    // Apply tactical philosophy starting formation & slider familiarity on onboarding or change
    if (pbDraft.isOnboarding || prevPhil !== state.managerProfile.philosophy) {
      var philObj = M.MANAGER_PHILOSOPHIES.find(function (x) { return x.id === state.managerProfile.philosophy; });
      if (philObj) {
        state.formation = philObj.formation;
        state.tactics = Object.assign({}, philObj.tactics);
        autoPickBestXI();
      }
    }

    M.applyUserClubIdentity(state.clubIdentity);
    saveState();
    $('profile-builder-modal').hidden = true;
    updateTopbar();
    if (state.appMode === 'rpg' && !state.preseason) {
      renderRpgHub();
      showScreen('rpg-hub');
    } else if (!state.preseason) {
      renderPrematch();
    }
  }

  function setSavesStatus(msg, isErr) {
    var el = $('saves-io-status');
    if (!el) return;
    el.className = 'save-io-status ' + (isErr ? 'err' : 'ok');
    el.textContent = msg;
  }

  function openSavesModal() {
    M.Audio.playClick();
    saveState(); // ensure active slot is fresh before displaying
    renderSavesModal();
    $('saves-modal').hidden = false;
  }

  function closeSavesModal() {
    $('saves-modal').hidden = true;
  }

  function renderSavesModal() {
    var container = M.readMultiSaveContainer();
    var grid = $('saves-slots-grid');
    if (!grid) return;
    grid.innerHTML = '';

    ['slot_1', 'slot_2', 'slot_3'].forEach(function (sid, idx) {
      var rec = container.slots[sid];
      var isActive = activeSlotId === sid;
      var card = document.createElement('div');
      card.className = 'save-slot-card' + (isActive ? ' active-slot' : '');

      if (rec && rec.profile && rec.meta) {
        var club = rec.profile.club || {};
        var mgr = rec.profile.manager || {};
        var crestHtml = M.renderClubCrest(M.CLUBS[0], 36, {
          primary: club.primaryColor || '#6BA3BE',
          secondary: club.secondaryColor || '#2E4D5C',
          crestShape: club.crestShape || 'shield',
          short: club.code || 'ALD'
        });
        var dtStr = rec.meta.updatedAt ? new Date(rec.meta.updatedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Saved';
        card.innerHTML =
          '<div class="slot-head">' + crestHtml + '<div><strong>Slot ' + (idx + 1) + (isActive ? ' · ACTIVE' : '') + '</strong><div class="player-role">' + (club.name || 'Club') + ' (' + (club.code || 'FC') + ')</div></div></div>' +
          '<div class="slot-meta-lines">' +
            '<span>Manager: <strong>' + (mgr.name || 'E. Vance') + '</strong> (' + (mgr.nationality || 'ENG') + ' · L' + (mgr.level || 1) + ')</span>' +
            '<span>Season ' + rec.meta.season + ' · MD ' + rec.meta.matchday + ' · ' + ordinal(rec.meta.leaguePosition || 1) + '</span>' +
            '<span>Philosophy: ' + (mgr.philosophy || 'Balanced') + '</span>' +
            '<span>Updated: ' + dtStr + '</span>' +
          '</div>' +
          '<div class="slot-actions">' +
            (!isActive ? '<button type="button" class="btn btn-primary btn-sm" data-slot-load="' + sid + '">Load</button>' : '<button type="button" class="btn btn-tactile btn-sm" data-slot-save="' + sid + '">Save Now</button>') +
            (!isActive ? '<button type="button" class="btn btn-tactile btn-sm" data-slot-save="' + sid + '">Overwrite</button>' : '') +
            '<button type="button" class="btn btn-ghost btn-sm" data-slot-del="' + sid + '">Delete</button>' +
          '</div>';
      } else {
        card.innerHTML =
          '<div class="slot-head"><div><strong>Slot ' + (idx + 1) + (isActive ? ' · ACTIVE' : ' · Empty') + '</strong><div class="player-role">Available Career Slot</div></div></div>' +
          '<div class="slot-meta-lines"><span>Save your current career here or start a brand-new club.</span></div>' +
          '<div class="slot-actions">' +
            '<button type="button" class="btn btn-primary btn-sm" data-slot-new="' + sid + '">New Career</button>' +
            '<button type="button" class="btn btn-tactile btn-sm" data-slot-save="' + sid + '">Save Current</button>' +
          '</div>';
      }
      grid.appendChild(card);
    });

    grid.querySelectorAll('[data-slot-load]').forEach(function (b) {
      b.addEventListener('click', function () { loadSaveSlot(b.dataset.slotLoad); });
    });
    grid.querySelectorAll('[data-slot-save]').forEach(function (b) {
      b.addEventListener('click', function () { overwriteSaveSlot(b.dataset.slotSave); });
    });
    grid.querySelectorAll('[data-slot-del]').forEach(function (b) {
      b.addEventListener('click', function () { deleteSaveSlot(b.dataset.slotDel); });
    });
    grid.querySelectorAll('[data-slot-new]').forEach(function (b) {
      b.addEventListener('click', function () {
        activeSlotId = b.dataset.slotNew;
        resetCareer(true);
        closeSavesModal();
        openProfileBuilder(true);
      });
    });
  }

  function loadSaveSlot(slotId) {
    var container = M.readMultiSaveContainer();
    var rec = container.slots[slotId];
    if (!rec || !rec.careerState) return;
    M.Audio.playClick();
    activeSlotId = slotId;
    container.activeSlotId = slotId;
    M.writeMultiSaveContainer(container);
    hydrateLoadedCareer(rec.careerState);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    updateTopbar();
    if (state.preseason) { renderPreSeason(); showScreen('preseason'); }
    else if (state.appMode === 'rpg') { renderRpgHub(); showScreen('rpg-hub'); }
    else { renderPrematch(); showScreen('prematch'); }
    setSavesStatus('✓ Loaded Slot ' + slotId.replace('slot_', '') + ' (' + state.clubIdentity.name + ' · S' + state.season + ' MD ' + (state.matchdayIdx + 1) + ').', false);
    renderSavesModal();
  }

  function overwriteSaveSlot(slotId) {
    M.Audio.playClick();
    activeSlotId = slotId;
    saveState();
    updateTopbar();
    setSavesStatus('✓ Saved current career to Slot ' + slotId.replace('slot_', '') + '.', false);
    renderSavesModal();
  }

  function deleteSaveSlot(slotId) {
    M.Audio.playClick();
    var container = M.readMultiSaveContainer();
    container.slots[slotId] = null;
    M.writeMultiSaveContainer(container);
    setSavesStatus('Deleted Slot ' + slotId.replace('slot_', '') + '.', false);
    renderSavesModal();
  }

  function exportMultiSlotSave() {
    M.Audio.playClick();
    saveState();
    var container = M.readMultiSaveContainer();
    var blob = new Blob([JSON.stringify(container, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var stamp = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '-');
    a.href = url;
    a.download = 'touchline-rpg-saves-' + stamp + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    setSavesStatus('✓ Exported all 3 career slots (.json) cleanly.', false);
  }

  function importMultiSlotSave(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (ev) {
      try {
        var parsed = JSON.parse(ev.target.result);
        var check = M.validateImportedSavePayload(parsed);
        if (!check.ok) throw new Error(check.error);
        if (check.kind === 'multi') {
          M.writeMultiSaveContainer(check.payload);
          activeSlotId = check.payload.activeSlotId || 'slot_1';
          var rec = check.payload.slots[activeSlotId] || check.payload.slots.slot_1 || check.payload.slots.slot_2 || check.payload.slots.slot_3;
          if (rec && rec.careerState) hydrateLoadedCareer(rec.careerState);
        } else {
          hydrateLoadedCareer(check.payload);
          saveState();
        }
        updateTopbar();
        if (state.preseason) { renderPreSeason(); showScreen('preseason'); }
        else if (state.appMode === 'rpg') { renderRpgHub(); showScreen('rpg-hub'); }
        else { renderPrematch(); showScreen('prematch'); }
        renderSavesModal();
        M.Audio.playClick();
        setSavesStatus('✓ Restored career save (' + state.clubIdentity.name + ' · S' + state.season + ' MD ' + (state.matchdayIdx + 1) + ')!', false);
      } catch (err) {
        setSavesStatus('Import failed: ' + (err && err.message ? err.message : 'Invalid JSON.'), true);
      }
    };
    reader.readAsText(file);
  }

  /* ========================================================================
     CLUB IDENTITY CUSTOMIZER MODAL (Phase 5)
     ======================================================================== */
  function openClubCustomizer() {
    M.Audio.playClick();
    if (!state.clubIdentity) state.clubIdentity = Object.assign({}, M.DEFAULT_USER_IDENTITY);
    var patSel = $('select-kit-pattern');
    var shpSel = $('select-crest-shape');
    var motSel = $('select-crest-motif');
    if (!patSel.options.length) {
      M.KIT_PATTERNS.forEach(function (it) { patSel.add(new Option(it.name, it.id)); });
      M.CREST_SHAPES.forEach(function (it) { shpSel.add(new Option(it.name, it.id)); });
      M.CREST_MOTIFS.forEach(function (it) { motSel.add(new Option(it.name, it.id)); });
    }
    renderClubCustomizer();
    $('club-customizer-modal').hidden = false;
  }

  function closeClubCustomizer() {
    $('club-customizer-modal').hidden = true;
    M.applyUserClubIdentity(state.clubIdentity);
    saveState();
    renderPrematch();
  }

  function renderClubCustomizer() {
    var id = state.clubIdentity;
    $('input-club-name').value = id.name;
    $('select-kit-pattern').value = id.pattern;
    $('select-crest-shape').value = id.crestShape;
    $('select-crest-motif').value = id.crestMotif;

    $('customizer-crest-preview').innerHTML = M.renderClubCrest(M.CLUBS[0], 78, id);
    M.drawKitPreview($('customizer-kit-canvas'), { primary: id.primary, secondary: id.secondary, pattern: id.pattern });

    function buildSwatches(containerId, key) {
      var wrap = $(containerId);
      wrap.innerHTML = '';
      M.TWILIGHT_SWATCHES.forEach(function (sw) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'color-swatch-btn' + (id[key].toUpperCase() === sw.hex.toUpperCase() ? ' active' : '');
        btn.style.background = sw.hex;
        btn.title = sw.name;
        btn.addEventListener('click', function () {
          M.Audio.playClick();
          id[key] = sw.hex;
          M.applyUserClubIdentity(id);
          saveState();
          renderClubCustomizer();
          updateTopbar();
        });
        wrap.appendChild(btn);
      });
    }
    buildSwatches('swatch-primary-row', 'primary');
    buildSwatches('swatch-secondary-row', 'secondary');
  }

  /* ========================================================================
     SCREEN 1: PRE-MATCH SCOUTING, WEATHER, SET PIECES, MINI-PITCH & CHEMISTRY
     ======================================================================== */
  function getCurrentSlotRoles() {
    if (!state.slotRoles[state.formation]) {
      state.slotRoles[state.formation] = M.FORMATIONS[state.formation].slots.map(function (s) { return s.defaultTacticalRole || 'standard'; });
    }
    return state.slotRoles[state.formation];
  }

  function renderSetPieceControls() {
    var routineSel = $('select-setpiece-routine');
    var takerSel = $('select-setpiece-taker');
    routineSel.value = state.setPiece.routine || 'near-post';

    var starters = state.roster.filter(function (p) { return p.starter; }).sort(function (a, b) { return b.passing - a.passing; });
    takerSel.innerHTML = '';
    starters.forEach(function (p) {
      var opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name + ' (PAS ' + p.passing + ')';
      takerSel.appendChild(opt);
    });
    if (starters.some(function (p) { return p.id === state.setPiece.takerId; })) {
      takerSel.value = state.setPiece.takerId;
    } else if (starters.length) {
      state.setPiece.takerId = starters[0].id;
      takerSel.value = starters[0].id;
    }
    var rObj = M.SET_PIECE_ROUTINES[state.setPiece.routine] || M.SET_PIECE_ROUTINES['near-post'];
    $('setpiece-note').textContent = rObj.desc;
  }

  function renderPrematch() {
    updateTopbar();
    var fx = currentUserFixture();
    var opp = currentOpponent();
    var cupTie = getActiveUserCupTie();
    var isHome = fx.home === M.USER_CLUB_ID;
    var mdNum = Math.min(state.matchdayIdx + 1, 10);

    $('fixture-eyebrow').textContent = cupTie
      ? 'touchline-RPG Cup · ' + getCupRoundName(state.cup.roundIdx)
      : 'Matchday ' + mdNum + ' of 10 · ' + (isHome ? 'Home' : 'Away');
    $('opp-crest-wrap').innerHTML = M.renderClubCrest(opp, 38);
    $('opp-name').textContent = opp.name;
    $('opp-identity').textContent = opp.identity + ' · ' + opp.formation;
    $('opp-summary').textContent = opp.summary;

    // Weather strip
    var wObj = M.WEATHER_TYPES[state.currentWeather] || M.WEATHER_TYPES.clear;
    $('opp-weather-badge').textContent = wObj.icon + ' ' + wObj.name;
    $('opp-weather-note').textContent = wObj.desc;

    // Phase 8B & 9: Opposition Intelligence + Phase 10B: Persistent ClubDNA Dossier
    $('opp-archetype').textContent = opp.aiArchetype || opp.identity;
    $('opp-weak-zone').textContent = opp.weakestZone || 'Balanced';
    $('opp-danger-man').textContent = opp.dangerMan || (opp.threats[0] ? opp.threats[0].name : '—');
    if ($('opp-transfer-focus')) {
      $('opp-transfer-focus').textContent = opp.transferFocus || 'Balanced Recruitment';
      $('opp-window-shift').textContent = opp.recentWindowShift || ('Core ' + opp.formation + ' identity intact.');
    }

    $('opp-cohesion-val').textContent = opp.cohesion;
    $('opp-cohesion-bar').style.width = opp.cohesion + '%';
    $('opp-physicality-val').textContent = opp.physicality;
    $('opp-physicality-bar').style.width = opp.physicality + '%';
    $('opp-discipline-val').textContent = opp.discipline;
    $('opp-discipline-bar').style.width = opp.discipline + '%';

    var reportEl = $('opp-detailed-report');
    if (hasManagerPerk('opp-report')) {
      reportEl.hidden = false;
      $('opp-sliders-grid').innerHTML =
        '<div>Mentality: <strong>' + opp.tactics.mentality + '</strong></div>' +
        '<div>Pressing: <strong>' + opp.tactics.pressing + '</strong></div>' +
        '<div>Tempo: <strong>' + opp.tactics.tempo + '</strong></div>' +
        '<div>Def. Line: <strong>' + opp.tactics.defensiveLine + '</strong></div>';
    } else {
      reportEl.hidden = true;
    }

    var threatsEl = $('opp-threats');
    threatsEl.innerHTML = '';
    opp.threats.forEach(function (t) {
      var li = document.createElement('li');
      li.className = 'threat-item';
      li.innerHTML = '<div class="threat-top"><span>' + t.name + ' · ' + t.role + '</span><span class="threat-stat">' + t.stat + '</span></div><div class="threat-note">' + t.note + '</div>';
      threatsEl.appendChild(li);
    });

    $('tactics-formation-chip').textContent = state.formation;
    renderMatchModeUI();
    renderPresetsBar();
    var hubBtn = $('btn-transfer-hub');
    if (hubBtn) {
      hubBtn.textContent = isTransferWindowOpen()
        ? ('Scouting & Transfers · OPEN (' + state.scoutReports + ')')
        : ('Scouting (' + state.scoutReports + ')');
    }
    document.querySelectorAll('.form-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.formation === state.formation);
    });

    $('slider-mentality').value = state.tactics.mentality;
    $('slider-pressing').value = state.tactics.pressing;
    $('slider-tempo').value = state.tactics.tempo;
    $('slider-line').value = state.tactics.defensiveLine;
    $('select-buildup-focus').value = state.strategy.buildUpFocus || 'balanced';
    $('select-press-trigger').value = state.strategy.pressingTrigger || 'always';
    $('select-marking-style').value = state.strategy.markingStyle || 'zonal';
    updatePrematchSliderLabels();
    renderSetPieceControls();

    renderLeagueTable($('prematch-league-table'));
    renderCupBracket($('prematch-cup-bracket'));
    renderMiniPitch();
    renderRosterTable();
  }

  function updatePrematchSliderLabels() {
    var t = state.tactics;
    $('val-mentality').textContent = M.describeSlider('mentality', t.mentality);
    $('val-pressing').textContent = M.describeSlider('pressing', t.pressing);
    $('val-tempo').textContent = M.describeSlider('tempo', t.tempo);
    $('val-line').textContent = M.describeSlider('defensiveLine', t.defensiveLine);

    if ($('eff-mentality')) $('eff-mentality').textContent = M.describeSliderEffect('mentality', t.mentality);
    if ($('eff-pressing')) $('eff-pressing').textContent = M.describeSliderEffect('pressing', t.pressing);
    if ($('eff-tempo')) $('eff-tempo').textContent = M.describeSliderEffect('tempo', t.tempo);
    if ($('eff-line')) $('eff-line').textContent = M.describeSliderEffect('defensiveLine', t.defensiveLine);

    var opp = currentOpponent();
    var wObj = M.WEATHER_TYPES[state.currentWeather] || M.WEATHER_TYPES.clear;
    var cf = M.evaluateCounterFit(opp, state.tactics, state.strategy, getCurrentSlotRoles());
    var badgeEl = $('opp-counter-badge');
    if (badgeEl) {
      badgeEl.className = 'fit-badge ' + cf.cls;
      badgeEl.textContent = cf.label + ' (' + cf.score + '%)';
      $('opp-counter-tip').textContent = cf.tip;
    }

    var notes = [];
    if (opp.identity === 'High-Press') notes.push('Against a <strong>High-Press</strong>, try <strong>Ball-Playing DEF</strong> or <strong>Inverted FB</strong> roles.');
    else if (opp.identity === 'Low-Block Counter') notes.push('An <strong>Anchor MID</strong> shields against ' + opp.name + '\'s counter-attacks.');
    else notes.push('A <strong>Pressing FWD</strong> disrupts ' + opp.name + '\'s buildup.');
    if (wObj.id === 'heavy-turf') notes.push('Heavy Turf increases fatigue — consider calmer Tempo & Pressing.');
    $('tactical-advisory').innerHTML = notes.join(' ');
    renderReadinessCard();
  }

  function renderReadinessCard() {
    var alertsEl = $('readiness-alerts');
    var badgeEl = $('readiness-badge');
    if (!alertsEl || !badgeEl) return;

    var form = M.FORMATIONS[state.formation] || M.FORMATIONS['4-3-3'];
    var starters = state.roster.filter(function (p) { return p.starter; });
    var tired = starters.filter(function (p) { return p.fitness < 75; });
    var outOfPos = starters.filter(function (p) {
      var sl = form.slots[p.slotIndex];
      return sl && M.getPositionalFit(p.pos, sl.role, state.manager.perks).pct < 100;
    });
    var unspentSp = (state.manager && state.manager.skillPoints) || 0;

    var chips = [];
    if (tired.length > 0) chips.push('<span class="readiness-chip">⚠ ' + tired.length + ' Tired Starter' + (tired.length > 1 ? 's' : '') + ' (&lt;75% fit)</span>');
    if (outOfPos.length > 0) chips.push('<span class="readiness-chip">⚠ ' + outOfPos.length + ' Out-of-Position</span>');
    if (unspentSp > 0) chips.push('<span class="readiness-chip is-gold">★ ' + unspentSp + ' Unspent Manager SP</span>');

    if (!chips.length) {
      chips.push('<span class="readiness-chip is-ok">✓ All 11 Starters Fit (≥75%) &amp; 100% Natural Fit</span>');
      badgeEl.className = 'readiness-badge';
      badgeEl.textContent = 'Match Ready';
    } else {
      badgeEl.className = 'readiness-badge has-alerts';
      badgeEl.textContent = chips.length + ' Alert' + (chips.length > 1 ? 's' : '');
    }
    alertsEl.innerHTML = chips.join('');

    var opp = currentOpponent();
    var arch = opp.aiArchetype || 'Balanced';
    var blueprint = M.COUNTER_TACTICS[arch] || M.COUNTER_TACTICS['Chameleon Tactician'];
    if ($('readiness-counter-note')) {
      $('readiness-counter-note').textContent = blueprint.label + ': ' + blueprint.reason;
    }
    renderAssistedGuide();
  }

  /* ========================================================================
     PHASE 17: ASSISTED MODE GUIDE, DIFFICULTY SELECTOR & AI AUTOPILOT ENGINE
     ======================================================================== */
  function updateAssistedAndDifficultyUI() {
    var assistedOn = state.assistedMode !== false;
    var diffObj = (M.DIFFICULTIES && M.DIFFICULTIES[state.difficulty]) || { id: 'balanced', name: 'Balanced', desc: '' };
    if ($('btn-toggle-assisted')) $('btn-toggle-assisted').classList.toggle('active', assistedOn);
    if ($('assisted-btn-label')) $('assisted-btn-label').textContent = assistedOn ? 'Help: ON' : 'Help: OFF';
    if ($('difficulty-btn-label')) $('difficulty-btn-label').textContent = 'Difficulty: ' + diffObj.name;
    document.querySelectorAll('.diff-pill').forEach(function (b) {
      b.classList.toggle('active', b.dataset.diff === diffObj.id);
    });
    if ($('assisted-guide-banner')) $('assisted-guide-banner').hidden = !assistedOn;
  }

  function renderAssistedGuide() {
    updateAssistedAndDifficultyUI();
    var banner = $('assisted-guide-banner');
    if (!banner || banner.hidden) return;

    var form = M.FORMATIONS[state.formation] || M.FORMATIONS['4-3-3'];
    var starters = state.roster.filter(function (p) { return p.starter; });
    var tired = starters.filter(function (p) { return p.fitness < 75; });
    var outOfPos = starters.filter(function (p) {
      var sl = form.slots[p.slotIndex];
      return sl && M.getPositionalFit(p.pos, sl.role, state.manager.perks).pct < 100;
    });
    var step1Done = starters.length === 11 && tired.length === 0 && outOfPos.length === 0;

    var opp = currentOpponent();
    var cf = M.evaluateCounterFit(opp, state.tactics, state.strategy, getCurrentSlotRoles());
    var step2Done = cf.score >= 70;
    var mdNum = Math.min(state.matchdayIdx + 1, 10);
    var cupTie = getActiveUserCupTie();

    if ($('assisted-guide-headline')) {
      $('assisted-guide-headline').textContent = cupTie
        ? ('3 Simple Steps to Win the ' + getCupRoundName(state.cup.roundIdx) + ' vs ' + opp.name)
        : ('3 Simple Steps to Win Matchday ' + mdNum + ' vs ' + opp.name);
    }
    var diffObj = M.DIFFICULTIES[state.difficulty] || M.DIFFICULTIES.balanced;
    if ($('assisted-guide-sub')) {
      $('assisted-guide-sub').textContent = diffObj.name + ' Mode: ' + diffObj.desc;
    }

    if ($('astep-1')) $('astep-1').classList.toggle('is-done', step1Done);
    if ($('astep-1-badge')) $('astep-1-badge').textContent = step1Done ? '✓' : '1';
    if ($('astep-1-desc')) {
      $('astep-1-desc').textContent = step1Done
        ? 'Great! All 11 starters are fresh (≥75% fitness) and in their natural 100% positions.'
        : ((tired.length ? tired.length + ' tired starter(s) <75% fit. ' : '') + (outOfPos.length ? outOfPos.length + ' out of position. ' : '') + 'Click below to auto-pick your strongest fit XI.');
    }

    if ($('astep-2')) $('astep-2').classList.toggle('is-done', step2Done);
    if ($('astep-2-badge')) $('astep-2-badge').textContent = step2Done ? '✓' : '2';
    if ($('astep-2-desc')) {
      $('astep-2-desc').textContent = step2Done
        ? ('Matchup ' + cf.label + ' (' + cf.score + '%) — you are well set up to beat ' + opp.name + '\'s ' + (opp.aiArchetype || opp.identity) + '.')
        : (opp.name + ' plays ' + (opp.aiArchetype || opp.identity) + ' (weak to ' + (opp.weakestZone || 'counters') + '). Tap Apply Counter-Tactic for a proven game plan.');
    }
  }

  function setDifficulty(diffId) {
    if (!M.DIFFICULTIES || !M.DIFFICULTIES[diffId]) return;
    M.Audio.playClick();
    state.difficulty = diffId;
    saveState();
    renderAssistedGuide();
    if (state.appMode === 'autopilot') renderAutopilotHub();
    showToast('Difficulty: ' + M.DIFFICULTIES[diffId].name);
  }

  function cycleDifficulty() {
    var order = ['relaxed', 'balanced', 'hardcore'];
    var idx = order.indexOf(state.difficulty || 'balanced');
    setDifficulty(order[(idx + 1) % order.length]);
  }

  function toggleAssistedMode() {
    M.Audio.playClick();
    state.assistedMode = !state.assistedMode;
    saveState();
    renderAssistedGuide();
  }

  function pushAutopilotFeed(msg, tone) {
    var mdLabel = getActiveUserCupTie() ? ('Cup ' + getCupRoundName(state.cup.roundIdx)) : ('S' + state.season + ' MD' + Math.min(state.matchdayIdx + 1, 10));
    autopilotFeed.unshift({ tag: mdLabel, msg: msg, tone: tone || 'info' });
    if (autopilotFeed.length > 40) autopilotFeed.length = 40;
    renderAutopilotFeed();
  }

  function renderAutopilotFeed() {
    var el = $('ap-feed-list');
    if (!el) return;
    if (!autopilotFeed.length) {
      el.innerHTML = '<div class="ap-feed-item">Ready — click <strong>Watch AI Play Live (2D Pitch)</strong> or <strong>AI Sim 1 Matchday</strong> to let the AI Manager run your club.</div>';
      return;
    }
    el.innerHTML = autopilotFeed.map(function (it) {
      var cls = it.tone === 'win' ? ' ap-win' : it.tone === 'draw' ? ' ap-draw' : it.tone === 'loss' ? ' ap-loss' : '';
      return '<div class="ap-feed-item' + cls + '"><span class="ap-feed-time">[' + it.tag + ']</span>' + it.msg + '</div>';
    }).join('');
  }

  function renderAutopilotHub() {
    updateTopbar();
    updateAppModeButtons();
    updateAssistedAndDifficultyUI();
    var userClub = M.CLUBS[0];
    var table = M.computeLeagueTable(state.schedule);
    var posIdx = table.findIndex(function (r) { return r.isUser; });
    var userRow = table[posIdx] || { pts: 0, w: 0, d: 0, l: 0 };
    var opp = currentOpponent();
    var diffObj = M.DIFFICULTIES[state.difficulty] || M.DIFFICULTIES.balanced;

    if ($('ap-club-crest')) $('ap-club-crest').innerHTML = M.renderClubCrest(userClub, 52);
    if ($('ap-hero-title')) $('ap-hero-title').textContent = userClub.name + ' · AI Manager Autopilot';
    if ($('ap-kpi-pos')) $('ap-kpi-pos').textContent = ordinal(posIdx + 1) + ' · ' + userRow.pts + ' pts (' + userRow.w + 'W-' + userRow.d + 'D-' + userRow.l + 'L)';
    if ($('ap-kpi-opp')) $('ap-kpi-opp').textContent = opp.name + ' (' + opp.identity + ')';
    if ($('ap-kpi-diff')) $('ap-kpi-diff').textContent = diffObj.name;

    if ($('ap-opt-xi')) $('ap-opt-xi').checked = state.autopilotOpts.xi !== false;
    if ($('ap-opt-tactics')) $('ap-opt-tactics').checked = state.autopilotOpts.tactics !== false;
    if ($('ap-opt-upgrades')) $('ap-opt-upgrades').checked = state.autopilotOpts.upgrades !== false;

    if ($('ap-league-table')) renderLeagueTable($('ap-league-table'));
    renderAutopilotFeed();

    var healthEl = $('ap-squad-health');
    if (healthEl) {
      var starters = state.roster.filter(function (p) { return p.starter; });
      var avgFit = starters.length ? Math.round(starters.reduce(function (s, p) { return s + p.fitness; }, 0) / starters.length) : 100;
      var injured = state.roster.filter(function (p) { return (p.injuredWeeks || 0) > 0; }).length;
      healthEl.innerHTML =
        '<span class="readiness-chip is-ok">XI Avg Fitness: ' + avgFit + '%</span>' +
        '<span class="readiness-chip is-gold">Manager L' + state.manager.level + ' (' + state.manager.skillPoints + ' SP)</span>' +
        (injured > 0 ? '<span class="readiness-chip">Injured: ' + injured + '</span>' : '<span class="readiness-chip is-ok">0 Injured</span>');
    }
  }

  function aiPrepareForMatch() {
    var opp = currentOpponent();
    var notes = [];
    if (state.autopilotOpts.tactics !== false) {
      var arch = opp.aiArchetype || 'Chameleon Tactician';
      var bp = M.COUNTER_TACTICS[arch] || M.COUNTER_TACTICS['Chameleon Tactician'];
      state.formation = bp.formation;
      state.tactics = Object.assign({}, bp.tactics);
      state.strategy = Object.assign({}, bp.strategy);
      notes.push('applied ' + bp.label + ' (' + bp.formation + ')');
    }
    if (state.autopilotOpts.xi !== false) {
      M.pickBestFitXI(state.roster, state.formation, state.manager.perks);
      notes.push('selected freshest natural XI');
    }
    saveState();
    if (notes.length) pushAutopilotFeed('AI Manager ' + notes.join(' & ') + ' vs ' + opp.name + '.', 'info');
  }

  function aiAutoPickUpgrades() {
    if (state.autopilotOpts.upgrades === false) return [];
    var picked = [];
    if (lastProgression && Array.isArray(lastProgression.results)) {
      lastProgression.results.forEach(function (r) {
        if (!r.leveledUp || r.choicePicked || !r.choices || !r.choices.length) return;
        var p = state.roster.find(function (x) { return x.id === r.id; });
        if (!p) return;
        var choice = r.choices.find(function (c) { return c.kind === 'trait'; }) || r.choices[0];
        if (choice.kind === 'trait') {
          if (!Array.isArray(p.traits)) p.traits = [];
          if (p.traits.indexOf(choice.traitId) === -1) p.traits.push(choice.traitId);
        } else if (choice.kind === 'attr' && choice.attr) {
          p[choice.attr] = Math.min(99, (p[choice.attr] || 70) + 1);
        }
        r.choicePicked = choice.label;
        picked.push(p.name + ' → ' + choice.label);
      });
    }
    // Spend any available Manager SP on best unlocked branch perk
    while (state.manager && state.manager.skillPoints > 0) {
      var bought = false;
      M.MANAGER_BRANCHES.forEach(function (br) {
        br.perks.forEach(function (pk) {
          if (bought || state.manager.skillPoints < pk.cost) return;
          if (state.manager.perks.indexOf(pk.id) !== -1) return;
          if (pk.requires && state.manager.perks.indexOf(pk.requires) === -1) return;
          state.manager.perks.push(pk.id);
          state.manager.skillPoints -= pk.cost;
          picked.push('Manager Perk: ' + pk.name);
          bought = true;
        });
      });
      if (!bought) break;
    }
    if (picked.length) {
      saveState();
      pushAutopilotFeed('AI Upgrades: ' + picked.slice(0, 4).join(' · ') + (picked.length > 4 ? ' (+' + (picked.length - 4) + ' more)' : ''), 'info');
    }
    return picked;
  }

  function aiLiveAutoSubstitute(thresh, labelPrefix) {
    if (!engine || engine.finished || engine.subsUsed >= engine.maxSubs) return false;
    var tired = engine.homeOnPitch.filter(function (p) {
      if (p.pos === 'GK' || p.slotIndex === 0) return false;
      return p.injured || (engine.minute >= 52 && p.fitness < thresh);
    }).sort(function (a, b) { return (a.injured ? -100 : a.fitness) - (b.injured ? -100 : b.fitness); });
    if (!tired.length || !engine.homeBench.length) return false;
    var outP = tired[0];
    var slotRole = engine.getSlotForPlayer(outP, 'home').role;
    var cands = engine.homeBench.filter(function (b) {
      return !b.injured && (b.injuredWeeks || 0) === 0 && M.getPositionalFit(b.pos, slotRole, state.manager.perks).mult >= 0.85;
    }).sort(function (a, b) { return b.fitness - a.fitness; });
    if (!cands.length) return false;
    var r = engine.makeSubstitution(outP.id, cands[0].id);
    if (r && r.ok) {
      var note = labelPrefix + ': Subbed ' + outP.name + ' (' + (outP.injured ? 'INJ' : Math.round(outP.fitness) + '%') + ') → ' + cands[0].name + ' (' + Math.round(cands[0].fitness) + '%).';
      engine.addLog(engine.minute, note, 'sub');
      if (aiLiveAutopilot) {
        if ($('ap-live-status')) $('ap-live-status').textContent = engine.minute + '\' · ' + note;
        pushAutopilotFeed(engine.minute + '\' ' + note, 'info');
      }
      return true;
    }
    return false;
  }

  function startAiWatchLiveMatch() {
    M.Audio.playClick();
    aiPrepareForMatch();
    aiLiveAutopilot = true;
    state.matchMode = 'touchline';
    simSpeed = 2;
    document.querySelectorAll('.speed-btn').forEach(function (b) { b.classList.toggle('active', Number(b.dataset.speed) === 2); });
    startMatch();
  }

  function runAiSimOneMatchday() {
    M.Audio.playClick();
    if (state.preseason) {
      startNextSeasonFromPreSeason();
    }
    aiPrepareForMatch();
    var opp = currentOpponent();
    engine = createCurrentMatchEngine(true);
    engine.simulateHeadless();
    var shootoutRes = null;
    if (engine.isCupMatch && engine.score.home === engine.score.away) {
      var hPen = 4 + (Math.random() < 0.5 ? 1 : 0);
      var aPen = hPen === 5 ? 3 : 5;
      shootoutRes = { penHome: hPen, penAway: aPen, winner: hPen > aPen ? 'home' : 'away' };
    }
    var hG = engine.score.home, aG = engine.score.away;
    var tone = hG > aG ? 'win' : hG === aG ? 'draw' : 'loss';
    var resWord = hG > aG ? 'WIN' : hG === aG ? 'DRAW' : 'LOSS';
    openPostMatch(shootoutRes);
    aiAutoPickUpgrades();
    pushAutopilotFeed(
      '<strong>' + resWord + ' ' + hG + '–' + aG + '</strong> vs ' + opp.name +
      ' (xG ' + engine.stats.xg.home.toFixed(2) + '–' + engine.stats.xg.away.toFixed(2) + ').',
      tone
    );
    proceedToNextMatchday();
    if (!state.preseason) {
      renderAutopilotHub();
      showScreen('autopilot');
    }
  }

  function runAiSimSeason() {
    M.Audio.playClick();
    if (state.preseason) startNextSeasonFromPreSeason();
    var w = 0, d = 0, l = 0, count = 0;
    for (var guard = 0; guard < 16; guard++) {
      aiPrepareForMatch();
      var opp = currentOpponent();
      engine = createCurrentMatchEngine(true);
      engine.simulateHeadless();
      var shootoutRes = null;
      if (engine.isCupMatch && engine.score.home === engine.score.away) {
        var hPen = 4 + (Math.random() < 0.5 ? 1 : 0);
        var aPen = hPen === 5 ? 3 : 5;
        shootoutRes = { penHome: hPen, penAway: aPen, winner: hPen > aPen ? 'home' : 'away' };
      }
      var hG = engine.score.home, aG = engine.score.away;
      var tone = hG > aG ? 'win' : hG === aG ? 'draw' : 'loss';
      if (hG > aG) w++; else if (hG === aG) d++; else l++;
      count++;
      openPostMatch(shootoutRes);
      aiAutoPickUpgrades();
      pushAutopilotFeed('<strong>' + (hG > aG ? 'WIN' : hG === aG ? 'DRAW' : 'LOSS') + ' ' + hG + '–' + aG + '</strong> vs ' + opp.name + '.', tone);
      var wasCup = engine.isCupMatch;
      if (!wasCup && state.matchdayIdx >= 9) {
        enterPreSeasonWindow();
        break;
      }
      proceedToNextMatchday();
      if (state.preseason) break;
    }
    pushAutopilotFeed('AI Season Run Complete: ' + count + ' matches (' + w + 'W–' + d + 'D–' + l + 'L).', w >= l ? 'win' : 'draw');
  }

  function applyCounterTactic() {
    M.Audio.playClick();
    var opp = currentOpponent();
    var arch = opp.aiArchetype || 'Chameleon Tactician';
    var bp = M.COUNTER_TACTICS[arch] || M.COUNTER_TACTICS['Chameleon Tactician'];
    state.formation = bp.formation;
    state.tactics = Object.assign({}, bp.tactics);
    state.strategy = Object.assign({}, bp.strategy);
    autoPickBestXI();
    saveState();
    renderPrematch();
    showToast('Applied ' + bp.label + ' (' + bp.formation + ')');
  }

  /* ========================================================================
     PHASE 6A: ONE-TAP TACTICAL PRESETS & CUSTOM SAVE SLOTS
     ======================================================================== */
  function renderPresetsBar() {
    var wrap = $('presets-pills');
    if (!wrap) return;
    wrap.innerHTML = '';

    M.TACTICAL_PRESETS.forEach(function (pr) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-pill' + (activePresetId === pr.id ? ' active' : '');
      btn.textContent = pr.name;
      btn.addEventListener('click', function () { applyBuiltInPreset(pr); });
      wrap.appendChild(btn);
    });

    [0, 1, 2].forEach(function (idx) {
      var saved = state.customPresets[idx];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-pill custom-slot' + (activePresetId === ('slot-' + idx) ? ' active' : '');
      btn.textContent = saved ? ('Slot ' + (idx + 1) + ' (' + saved.formation + ')') : ('Slot ' + (idx + 1) + ' (Empty)');
      btn.addEventListener('click', function () {
        selectedCustomSlot = idx;
        activePresetId = 'slot-' + idx;
        if (saved) applyCustomPreset(idx);
        else renderPresetsBar();
      });
      wrap.appendChild(btn);
    });
  }

  function applyBuiltInPreset(pr) {
    M.Audio.playClick();
    activePresetId = pr.id;
    state.formation = pr.formation;
    state.tactics = Object.assign({}, pr.tactics);
    state.strategy = Object.assign({}, pr.strategy);
    state.slotRoles[pr.formation] = pr.slotRoles.slice();
    state.setPiece.routine = pr.setPieceRoutine || 'near-post';
    autoPickBestXI();
    saveState();
    renderPrematch();
  }

  function applyCustomPreset(idx) {
    var saved = state.customPresets[idx];
    if (!saved) return;
    M.Audio.playClick();
    state.formation = saved.formation;
    state.tactics = Object.assign({}, saved.tactics);
    state.strategy = Object.assign({}, saved.strategy || { buildUpFocus: 'balanced', pressingTrigger: 'always', markingStyle: 'zonal' });
    state.slotRoles[saved.formation] = saved.slotRoles.slice();
    state.setPiece.routine = saved.setPieceRoutine || state.setPiece.routine;
    autoPickBestXI();
    saveState();
    renderPrematch();
  }

  function saveCurrentToCustomSlot() {
    M.Audio.playClick();
    state.customPresets[selectedCustomSlot] = {
      formation: state.formation,
      tactics: Object.assign({}, state.tactics),
      strategy: Object.assign({}, state.strategy),
      slotRoles: getCurrentSlotRoles().slice(),
      setPieceRoutine: state.setPiece.routine
    };
    activePresetId = 'slot-' + selectedCustomSlot;
    saveState();
    renderPresetsBar();
  }

  function renderMatchModeUI() {
    var isDir = state.matchMode === 'director';
    var cupTie = getActiveUserCupTie();
    $('btn-mode-touchline').classList.toggle('active', !isDir);
    $('btn-mode-director').classList.toggle('active', isDir);
    $('director-plans-box').hidden = !isDir;
    $('btn-sim-5').hidden = !isDir;
    $('btn-sim-window').hidden = !isDir;
    $('btn-kickoff').textContent = isDir
      ? (cupTie ? 'Instant Sim Cup Tie' : 'Simulate Match (Instant)')
      : (cupTie ? 'Kick Off Cup Tie' : 'Kick Off Match');
    $('plan-protect-lead').checked = !!state.matchPlans.protectLead;
    $('plan-chase-late').checked = !!state.matchPlans.chaseLate;
    $('plan-auto-sub').checked = !!state.matchPlans.autoSubFatigue;
  }

  /* ========================================================================
     PHASE 6B: MINIMALIST RPG PLAYER PROFILE MODAL (8-Axis Radar)
     ======================================================================== */
  function openPlayerProfile(playerOrId) {
    var isObj = typeof playerOrId === 'object' && playerOrId !== null;
    var p = isObj ? playerOrId : (state.roster.find(function (x) { return x.id === playerOrId; }) || (state.worldPlayers || []).find(function (x) { return x.id === playerOrId; }));
    if (!p) return;
    var isExternal = !state.roster.some(function (x) { return x.id === p.id; });
    M.Audio.playClick();
    var c = p.career || { apps: 0, minutes: 0, goals: 0, assists: 0, keyPasses: 0, tackles: 0, avgRating: 0, formLast5: [], injuryHistory: [] };

    $('profile-role-eyebrow').textContent = p.pos + ' · ' + p.role + (isExternal ? (' · ' + (p.clubName || 'Club') + ' (' + (p.leagueName || 'World') + ')') : (' · ' + (p.squadRole || 'Rotation')));
    $('profile-player-name').textContent = '#' + (p.number || 9) + ' ' + p.name + (p.nationality ? (' (' + p.nationality + ')') : '');
    $('profile-sub-meta').textContent = 'Lvl ' + (p.level || 2) + ' · ' + (p.age || 24) + 'y · Val $' + (p.value || M.computePlayerValue(p)) + 'k · $' + (p.wage || M.computePlayerWage(p)) + 'k/wk';
    $('profile-lvl-label').textContent = 'Level ' + (p.level || 2) + ' · ' + M.computePlayerOverall(p) + ' OVR';
    $('profile-xp-label').textContent = (p.xp || 0) + ' / ' + (p.xpToNext || 100) + ' XP';
    $('profile-xp-bar').style.width = Math.min(100, Math.round(((p.xp || 0) / Math.max(1, p.xpToNext || 100)) * 100)) + '%';

    var club = M.CLUBS[0];
    var kit = isExternal
      ? { primary: p.kitPrimary || '#6366F1', secondary: p.kitSecondary || '#1E1B4B', pattern: 'solid' }
      : { primary: club.primary, secondary: club.secondary, pattern: club.pattern };
    M.drawPlayerPortrait($('profile-kit-canvas'), p, kit);
    M.renderPlayerRadar($('profile-radar-canvas'), p);

    var recBar = $('profile-recruit-bar');
    if (recBar) {
      if (isExternal) {
        var fee = p.value || M.computePlayerValue(p);
        recBar.hidden = false;
        recBar.innerHTML =
          '<span class="player-role">' + (p.scouted === false ? 'Unscouted international target' : 'Full scout report available') + '</span>' +
          '<div style="display:flex;gap:6px">' +
            (p.scouted === false ? '<button type="button" class="btn btn-tactile btn-sm" id="btn-prof-scout">Scout (1 Report)</button>' : '') +
            '<button type="button" class="btn btn-primary btn-sm" id="btn-prof-recruit">Recruit ($' + fee + 'k)</button>' +
          '</div>';
        if ($('btn-prof-scout')) $('btn-prof-scout').addEventListener('click', function () { scoutWorldPlayer(p.id); openPlayerProfile(p); });
        if ($('btn-prof-recruit')) $('btn-prof-recruit').addEventListener('click', function () { recruitWorldPlayer(p.id); });
      } else {
        recBar.hidden = true;
      }
    }

    $('profile-ledger').innerHTML =
      '<div class="ledger-box"><span class="ledger-val">' + c.apps + '</span><span class="ledger-lbl">Apps</span></div>' +
      '<div class="ledger-box"><span class="ledger-val">' + c.goals + '/' + c.assists + '</span><span class="ledger-lbl">G / A</span></div>' +
      '<div class="ledger-box"><span class="ledger-val">' + (c.avgRating ? c.avgRating.toFixed(1) : '—') + '</span><span class="ledger-lbl">Avg Rat</span></div>' +
      '<div class="ledger-box"><span class="ledger-val">' + Math.round(p.fitness) + '%</span><span class="ledger-lbl">Fitness</span></div>';

    var formEl = $('profile-form-dots');
    formEl.innerHTML = c.formLast5.length
      ? c.formLast5.map(function (r) {
          var cls = r >= 7.2 ? 'good' : r >= 6.4 ? 'avg' : 'poor';
          return '<span class="form-dot ' + cls + '">' + r.toFixed(1) + '</span>';
        }).join('')
      : '<span class="player-role">No matches recorded yet.</span>';

    var awEl = $('profile-awards-list');
    if (awEl) {
      awEl.innerHTML = (p.awards && p.awards.length)
        ? p.awards.map(function (aw) { return '<span class="award-pill">★ ' + aw + '</span>'; }).join('')
        : '<span class="player-role">No league awards won yet.</span>';
    }

    var trEl = $('profile-traits-list');
    trEl.innerHTML = (p.traits && p.traits.length)
      ? p.traits.map(function (tid) {
          var tr = M.TRAITS[tid];
          return tr ? '<div class="delta-chip">' + tr.name + ' — ' + tr.desc + '</div>' : '';
        }).join('')
      : '<span class="player-role">Unlock traits via Level-Up choices.</span>';

    // Top Pairwise Chemistry partners
    var partners = [];
    Object.keys(state.chemistry || {}).forEach(function (k) {
      var parts = k.split('|');
      if (parts[0] === p.id || parts[1] === p.id) {
        var mateId = parts[0] === p.id ? parts[1] : parts[0];
        var mate = state.roster.find(function (x) { return x.id === mateId; });
        if (mate && state.chemistry[k] > 0) partners.push({ name: mate.name, lvl: state.chemistry[k] });
      }
    });
    partners.sort(function (a, b) { return b.lvl - a.lvl; });
    $('profile-chem-list').innerHTML = partners.length
      ? partners.slice(0, 3).map(function (pt) {
          return '<span class="trait-chip">' + pt.name + ' (Link ' + pt.lvl + ' · +' + Math.min(5, pt.lvl) + '% synergy)</span>';
        }).join('')
      : '<span class="player-role">Start matches alongside teammates to build links.</span>';

    var histEl = $('profile-season-history');
    if (histEl) {
      var histRows = (p.seasonHistory || []).slice();
      var curS = p.seasonStats || {};
      if (curS.apps > 0) {
        histRows.push({ season: state.season, apps: curS.apps, goals: curS.goals || 0, assists: curS.assists || 0, avgRating: curS.avgRating || 0, current: true });
      }
      histEl.innerHTML = histRows.length
        ? histRows.map(function (h) {
            return '<div class="season-log-line"><span>Season ' + h.season + (h.current ? ' (Live)' : '') + '</span><span>' + h.apps + ' Apps · ' + h.goals + 'G / ' + h.assists + 'A · ' + (h.avgRating ? h.avgRating.toFixed(1) : '—') + ' Rat</span></div>';
          }).join('')
        : '<span class="player-role">No completed season stats yet.</span>';
    }

    $('profile-injury-log').textContent = (c.injuryHistory && c.injuryHistory.length)
      ? c.injuryHistory.slice(-3).map(function (inj) { return 'MD ' + inj.week + ': ' + inj.type; }).join(' · ')
      : 'Clean bill of health this season.';

    $('player-profile-modal').hidden = false;
  }

  /* ========================================================================
     PHASE 8C: SEASON ANALYTICS & PROGRESSION PLOT MAKER
     ======================================================================== */
  function switchAnalyticsTab(tabName) {
    activeAnalyticsTab = (tabName === 'plots' || tabName === 'history') ? tabName : 'summary';
    ['summary', 'history', 'plots'].forEach(function (k) {
      var btn = $('btn-antab-' + k);
      var pane = $('an-pane-' + k);
      if (btn) btn.classList.toggle('active', activeAnalyticsTab === k);
      if (pane) {
        pane.classList.toggle('active', activeAnalyticsTab === k);
        pane.hidden = activeAnalyticsTab !== k;
      }
    });
    if (activeAnalyticsTab === 'plots') renderAnalyticsUI();
    else if (activeAnalyticsTab === 'history') renderPastSeasonsArchive();
  }

  function buildLiveSeasonArchiveSnapshot() {
    var table = M.computeLeagueTable(state.schedule);
    var cupChampClub = (state.cup && state.cup.champion) ? M.getClubById(state.cup.champion) : null;
    var players = state.roster.map(function (p) {
      var ss = p.seasonStats || M.createEmptySeasonStats();
      return {
        id: p.id, name: p.name, pos: p.pos,
        level: p.level || 1, ovr: M.computePlayerOverall(p),
        apps: ss.apps || 0, minutes: ss.minutes || 0,
        goals: ss.goals || 0, assists: ss.assists || 0,
        tackles: ss.tackles || 0, keyPasses: ss.keyPasses || 0,
        cleanSheets: ss.cleanSheets || 0, avgRating: ss.avgRating || 0
      };
    });
    return {
      season: state.season,
      isLive: true,
      table: table,
      cupResult: getUserCupResultLabel(),
      cupChampionName: cupChampClub ? cupChampClub.name : 'In Progress',
      awards: null,
      playerStats: players
    };
  }

  function renderPastSeasonsArchive() {
    var pillsEl = $('hist-year-pills');
    if (!pillsEl) return;

    var hof = state.hallOfFame || M.createInitialHallOfFame();
    var archives = Array.isArray(hof.seasonArchives) ? hof.seasonArchives.slice() : [];
    // Include any older completed seasons from hof.seasons if missing a full archive object
    (hof.seasons || []).forEach(function (sRow) {
      if (!archives.some(function (a) { return a.season === sRow.season; })) {
        archives.push({
          season: sRow.season,
          table: [{ id: M.USER_CLUB_ID, name: M.CLUBS[0].name, isUser: true, mp: 10, w: sRow.w || 0, d: sRow.d || 0, l: sRow.l || 0, gf: sRow.gf || 0, ga: sRow.ga || 0, gd: (sRow.gf || 0) - (sRow.ga || 0), pts: sRow.pts || 0 }],
          cupResult: sRow.cupResult || '—',
          cupChampionName: sRow.cupResult || '—',
          awards: null,
          playerStats: []
        });
      }
    });
    archives.sort(function (a, b) { return b.season - a.season; });

    // Append current live season if not already archived
    if (!archives.some(function (a) { return a.season === state.season; })) {
      archives.unshift(buildLiveSeasonArchiveSnapshot());
    }

    // Default to most recent PAST completed season if one exists, otherwise current season
    if (selectedArchiveSeason === null || !archives.some(function (a) { return a.season === selectedArchiveSeason; })) {
      var pastOne = archives.find(function (a) { return !a.isLive; });
      selectedArchiveSeason = pastOne ? pastOne.season : archives[0].season;
    }

    pillsEl.innerHTML = '';
    archives.forEach(function (arch) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-pill' + (arch.season === selectedArchiveSeason ? ' active' : '');
      btn.textContent = 'Season ' + arch.season + (arch.isLive ? ' (Live)' : '');
      btn.addEventListener('click', function () {
        M.Audio.playClick();
        selectedArchiveSeason = arch.season;
        renderPastSeasonsArchive();
      });
      pillsEl.appendChild(btn);
    });

    var cur = archives.find(function (a) { return a.season === selectedArchiveSeason; }) || archives[0];
    var champ = (cur.table && cur.table[0]) ? cur.table[0].name : '—';
    var aw = cur.awards || {};
    var bannerEl = $('hist-banner');
    if (bannerEl) {
      bannerEl.innerHTML =
        '<span class="award-pill">🏆 ' + (cur.isLive ? 'Current Leader: ' : 'Champion: ') + champ + '</span>' +
        '<span class="award-pill">🥇 Cup: ' + (cur.cupChampionName || cur.cupResult || '—') + '</span>' +
        (aw.goldenBoot ? '<span class="award-pill">⚽ Golden Boot: ' + aw.goldenBoot.name + ' (' + aw.goldenBoot.goals + 'G)</span>' : '') +
        (aw.playmaker ? '<span class="award-pill">🎯 Playmaker: ' + aw.playmaker.name + ' (' + aw.playmaker.assists + 'A)</span>' : '') +
        (aw.goldenGlove ? '<span class="award-pill">🧤 Golden Glove: ' + aw.goldenGlove.name + ' (' + aw.goldenGlove.cleanSheets + ' CS)</span>' : '');
    }

    // 1. All 6 Clubs Standings Table
    var tTbl = $('hist-teams-table');
    if (tTbl) {
      var tRows = (cur.table || []).map(function (r, idx) {
        var club = M.getClubById(r.id);
        var crest = club ? M.renderClubCrest(club, 20) : '';
        var gd = typeof r.gd === 'number' ? r.gd : ((r.gf || 0) - (r.ga || 0));
        return '<tr' + (r.isUser ? ' class="user-club-row"' : '') + '>' +
          '<td>' + (idx + 1) + '</td>' +
          '<td><span class="club-cell-inline">' + crest + '<span>' + r.name + '</span></span></td>' +
          '<td>' + (r.mp || 0) + '</td><td>' + (r.w || 0) + '</td><td>' + (r.d || 0) + '</td><td>' + (r.l || 0) + '</td>' +
          '<td>' + (r.gf || 0) + '</td><td>' + (r.ga || 0) + '</td><td>' + (gd >= 0 ? '+' + gd : gd) + '</td>' +
          '<td class="pts-cell">' + (r.pts || 0) + '</td></tr>';
      }).join('');
      tTbl.innerHTML = '<thead><tr><th>#</th><th>Club</th><th>MP</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th><th>PTS</th></tr></thead><tbody>' + tRows + '</tbody>';
    }

    // 2. Full Squad Player Stats Table for that Year
    var pTbl = $('hist-players-table');
    if (pTbl) {
      var sortBy = $('hist-player-sort') ? $('hist-player-sort').value : 'rating';
      var list = (cur.playerStats || []).slice();
      if (activeHistPos !== 'ALL') {
        list = list.filter(function (p) { return p.pos === activeHistPos; });
      }
      list.sort(function (a, b) {
        if (sortBy === 'goals') return (b.goals || 0) - (a.goals || 0) || (b.avgRating || 0) - (a.avgRating || 0);
        if (sortBy === 'assists') return (b.assists || 0) - (a.assists || 0) || (b.avgRating || 0) - (a.avgRating || 0);
        if (sortBy === 'minutes') return (b.minutes || 0) - (a.minutes || 0) || (b.avgRating || 0) - (a.avgRating || 0);
        return (b.avgRating || 0) - (a.avgRating || 0) || (b.goals || 0) - (a.goals || 0);
      });

      var pRows = list.length
        ? list.map(function (p) {
            var inSquad = state.roster.some(function (x) { return x.id === p.id; });
            var nameHtml = inSquad
              ? '<button type="button" class="hist-player-link" data-hpid="' + p.id + '">' + p.name + '</button>'
              : p.name;
            return '<tr>' +
              '<td><span class="pos-tag pos-' + p.pos + '">' + p.pos + '</span></td>' +
              '<td>' + nameHtml + '</td>' +
              '<td>' + (p.apps || 0) + '</td>' +
              '<td>' + (p.minutes || 0) + '\'</td>' +
              '<td><strong>' + (p.goals || 0) + '</strong></td>' +
              '<td>' + (p.assists || 0) + '</td>' +
              '<td>' + (p.tackles != null ? p.tackles : '—') + '</td>' +
              '<td>' + (p.keyPasses != null ? p.keyPasses : '—') + '</td>' +
              '<td>' + (p.cleanSheets != null ? p.cleanSheets : '—') + '</td>' +
              '<td class="pts-cell">' + (p.avgRating ? p.avgRating.toFixed(1) : '—') + '</td>' +
              '</tr>';
          }).join('')
        : '<tr><td colspan="10" style="text-align:center;color:var(--slate-500)">No player appearances recorded for this filter.</td></tr>';

      pTbl.innerHTML = '<thead><tr><th>Pos</th><th>Player</th><th>Apps</th><th>Min</th><th>G</th><th>A</th><th>TKL</th><th>KP</th><th>CS</th><th>Rat</th></tr></thead><tbody>' + pRows + '</tbody>';
      pTbl.querySelectorAll('[data-hpid]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          openPlayerProfile(btn.dataset.hpid);
        });
      });
    }

    // 3. Team of the Season (if archived)
    var totsSec = $('hist-tots-section');
    var totsGrid = $('hist-tots-grid');
    if (totsSec && totsGrid) {
      if (aw.teamOfSeason && aw.teamOfSeason.length) {
        totsSec.hidden = false;
        totsGrid.innerHTML = aw.teamOfSeason.map(function (p) {
          return '<div class="tots-chip' + (p.isUser ? ' is-user' : '') + '">' +
            '<span><span class="pos-tag pos-' + p.pos + '">' + p.pos + '</span> ' + p.name + ' <small style="opacity:0.7">(' + (p.clubName || '') + ')</small></span>' +
            '<strong>' + p.avgRating.toFixed(1) + '</strong></div>';
        }).join('');
      } else {
        totsSec.hidden = true;
      }
    }
  }

  function renderAiAnalyticsSummary(snaps) {
    var kpiEl = $('ai-summary-kpis');
    if (!kpiEl) return;

    var table = M.computeLeagueTable(state.schedule);
    var posIdx = table.findIndex(function (r) { return r.isUser; });
    var userRow = table[posIdx] || { w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
    var opp = currentOpponent();
    var arch = opp ? (opp.aiArchetype || opp.identity) : 'Balanced';
    var bp = M.COUNTER_TACTICS[arch] || M.COUNTER_TACTICS['Chameleon Tactician'];

    // Next Matchup Game Plan (always available, even before MD1!)
    if ($('ai-next-opp-eyebrow')) {
      $('ai-next-opp-eyebrow').textContent = 'Upcoming Matchup · vs ' + (opp ? opp.name : 'Next Rival') + ' (' + arch + ')';
    }
    if ($('ai-next-plan-title')) {
      $('ai-next-plan-title').textContent = bp.label + ' (' + bp.formation + ')';
    }
    if ($('ai-next-plan-desc')) {
      $('ai-next-plan-desc').textContent =
        bp.reason + ' Target weak zone: ' + (opp && opp.weakestZone ? opp.weakestZone : 'space behind the press') +
        '. Recommended sliders: Mentality ' + bp.tactics.mentality + ', Pressing ' + bp.tactics.pressing +
        ', Tempo ' + bp.tactics.tempo + ', Line ' + bp.tactics.defensiveLine + '.';
    }

    var n = snaps.length;
    var totGF = 0, totGA = 0, totXgF = 0, totXgA = 0, totPoss = 0, totPress = 0, wins = 0, draws = 0, losses = 0, cleanSheets = 0;
    snaps.forEach(function (s) {
      totGF += s.goalsFor || 0;
      totGA += s.goalsAgainst || 0;
      totXgF += s.xGFor || 0;
      totXgA += s.xGAgainst || 0;
      totPoss += s.possession || 50;
      totPress += s.pressing || 55;
      if ((s.goalsFor || 0) > (s.goalsAgainst || 0)) wins++;
      else if ((s.goalsFor || 0) === (s.goalsAgainst || 0)) draws++;
      else losses++;
      if ((s.goalsAgainst || 0) === 0) cleanSheets++;
    });

    var xgDiff = Number((totGF - totXgF).toFixed(2));
    var defDiff = Number((totXgA - totGA).toFixed(2));
    var avgPoss = n ? Math.round(totPoss / n) : 50;
    var avgPress = n ? Math.round(totPress / n) : state.tactics.pressing;
    var avgFit = Math.round(state.roster.filter(function (p) { return p.starter; }).reduce(function (s, p) { return s + p.fitness; }, 0) / Math.max(1, state.roster.filter(function (p) { return p.starter; }).length));

    kpiEl.innerHTML =
      '<div class="ai-kpi-box"><span class="ai-kpi-label">Record &amp; Rank</span><span class="ai-kpi-val">' + (n ? (wins + 'W-' + draws + 'D-' + losses + 'L') : '0–0–0') + '</span><span class="ai-kpi-sub">' + ordinal(posIdx + 1) + ' · ' + userRow.pts + ' pts</span></div>' +
      '<div class="ai-kpi-box"><span class="ai-kpi-label">Finishing vs xG</span><span class="ai-kpi-val">' + (n ? ((xgDiff >= 0 ? '+' : '') + xgDiff.toFixed(1)) : '—') + '</span><span class="ai-kpi-sub">' + totGF + ' G vs ' + totXgF.toFixed(1) + ' xG</span></div>' +
      '<div class="ai-kpi-box"><span class="ai-kpi-label">Defense &amp; CS</span><span class="ai-kpi-val">' + (n ? (totGA + ' GA · ' + cleanSheets + ' CS') : '—') + '</span><span class="ai-kpi-sub">' + totXgA.toFixed(1) + ' xGA allowed</span></div>' +
      '<div class="ai-kpi-box"><span class="ai-kpi-label">Control &amp; Load</span><span class="ai-kpi-val">' + avgPoss + '% Poss</span><span class="ai-kpi-sub">Press ' + avgPress + ' · XI Fit ' + avgFit + '%</span></div>';

    // Latest Match AI Debrief
    var verdictEl = $('ai-debrief-verdict');
    var debriefEl = $('ai-debrief-text');
    if (!n) {
      verdictEl.className = 'ai-verdict-pill is-warn';
      verdictEl.textContent = 'Pre-Season / MD1';
      debriefEl.textContent = 'No completed matches in this filter yet. Kick off Matchday 1 or run AI Autopilot to generate match-by-match tactical intelligence and finishing diagnostics.';
    } else {
      var last = snaps[snaps.length - 1];
      var won = last.goalsFor > last.goalsAgainst;
      var drew = last.goalsFor === last.goalsAgainst;
      var xgEdge = Number(((last.xGFor || 0) - (last.xGAgainst || 0)).toFixed(2));
      var verdict = won
        ? (xgEdge >= 0.4 ? 'Dominant Win' : 'Clinical Victory')
        : drew
        ? (xgEdge >= 0.5 ? 'Unlucky Draw' : 'Hard-Fought Draw')
        : (xgEdge >= 0.2 ? 'Harsh Defeat' : 'Tactically Outplayed');
      verdictEl.className = 'ai-verdict-pill' + (won ? '' : drew ? ' is-warn' : ' is-loss');
      verdictEl.textContent = verdict + ' · ' + last.goalsFor + '–' + last.goalsAgainst;

      // Find top rated player in last match
      var mvpStr = '';
      if (last.playerRatings) {
        var bestId = null, bestRat = -1;
        Object.keys(last.playerRatings).forEach(function (pid) {
          if (last.playerRatings[pid].rating > bestRat) { bestRat = last.playerRatings[pid].rating; bestId = pid; }
        });
        var bestP = bestId && state.roster.find(function (x) { return x.id === bestId; });
        if (bestP) mvpStr = ' Standout performer: ' + bestP.name + ' (' + bestRat.toFixed(1) + ' rating).';
      }
      var oppLabel = last.oppName ? (' against ' + last.oppName) : '';
      debriefEl.textContent =
        'In S' + (last.season || state.season) + ' MD' + last.matchday + oppLabel + ', ' + M.CLUBS[0].name +
        ' finished ' + last.goalsFor + '–' + last.goalsAgainst + ' with ' + last.possession + '% possession and an xG battle of ' +
        (last.xGFor || 0).toFixed(2) + ' to ' + (last.xGAgainst || 0).toFixed(2) + '. ' +
        (xgEdge >= 0.4
          ? 'Your shape consistently created higher-quality chances in the final third.'
          : xgEdge <= -0.4
          ? 'The opponent generated cleaner box entries — tightening your defensive line or adding an Anchor MID will steady transitions.'
          : 'Margins were tight; composure and set-piece execution proved decisive.') + mvpStr;
    }

    // 3 Strategic Diagnosis Cards
    var stratGrid = $('ai-strategy-grid');
    if (stratGrid) {
      var attTag = !n ? 'Baseline' : xgDiff >= 0.8 ? 'Clinical' : xgDiff <= -0.8 ? 'Underperforming' : 'On Par';
      var attBody = !n
        ? 'Your starting front line averages strong finishing. Pair an Inside FWD with positive mentality to overload the box.'
        : xgDiff >= 0.8
        ? 'Scoring +' + xgDiff.toFixed(1) + ' goals above expected (' + totGF + 'G on ' + totXgF.toFixed(1) + ' xG). Keep feeding your Clinical forwards with controlled tempo.'
        : xgDiff <= -0.8
        ? 'Generating ' + totXgF.toFixed(1) + ' xG but converting ' + totGF + ' goals. Lower Tempo slightly for calmer box composure or prioritize Finishing/Clinical level-ups.'
        : 'Attack is converting right in line with chance quality (' + totGF + 'G vs ' + totXgF.toFixed(1) + ' xG). Use Wing Focus or Cutback set-pieces to boost xG per match.';

      var defTag = !n ? 'Balanced' : defDiff >= 0.6 ? 'Resilient' : defDiff <= -0.6 ? 'Exposed' : 'Steady';
      var defBody = !n
        ? 'Keep your back four at ≥75% fitness and use an Anchor MID against vertical counter-attacking sides.'
        : defDiff >= 0.6
        ? 'Conceding ' + defDiff.toFixed(1) + ' fewer goals than xGA (' + cleanSheets + ' clean sheets). Your keeper and defensive spacing are shielding the box effectively.'
        : defDiff <= -0.6
        ? 'Conceding more than expected (' + totGA + ' GA on ' + totXgA.toFixed(1) + ' xGA). Drop Defensive Line by 10–15 against fast wingers and mark the Danger Man tightly.'
        : 'Defensive shape is holding steady (' + (totGA / Math.max(1, n)).toFixed(1) + ' GA/match). Watch late-game fatigue after 65\' to prevent transition lapses.';

      var loadTag = avgFit >= 84 ? 'Fresh' : avgFit >= 72 ? 'Manageable' : 'Fatigue Risk';
      var loadBody = avgFit < 72
        ? 'Starting XI fitness is down to ' + avgFit + '%. Rotate tired starters (<75%) and dial Pressing below 60 to avoid red-zone (<55%) injuries.'
        : avgPress >= 72
        ? 'High pressing average (' + avgPress + ') creates turnovers but taxes stamina. Use Assisted Auto-Subs or Pace Yourselves at half-time when protecting leads.'
        : 'Squad load is well balanced (XI avg ' + avgFit + '% fit, avg Press ' + avgPress + '). You have the energy to press aggressively against possession rivals.';

      stratGrid.innerHTML =
        '<div class="ai-strat-card"><div class="ai-strat-head"><span>Attacking Efficiency</span><span class="ai-strat-tag">' + attTag + '</span></div><p class="ai-strat-body">' + attBody + '</p></div>' +
        '<div class="ai-strat-card"><div class="ai-strat-head"><span>Defensive Structure</span><span class="ai-strat-tag">' + defTag + '</span></div><p class="ai-strat-body">' + defBody + '</p></div>' +
        '<div class="ai-strat-card"><div class="ai-strat-head"><span>Pressing &amp; Stamina</span><span class="ai-strat-tag">' + loadTag + '</span></div><p class="ai-strat-body">' + loadBody + '</p></div>';
    }

    // Recent Match Verdicts Ledger
    var recEl = $('ai-recent-list');
    if (recEl) {
      var recent = snaps.slice(-5).reverse();
      recEl.innerHTML = recent.length
        ? recent.map(function (s) {
            var res = s.goalsFor > s.goalsAgainst ? 'W' : s.goalsFor === s.goalsAgainst ? 'D' : 'L';
            var cls = res === 'W' ? 'res-w' : res === 'D' ? 'res-d' : 'res-l';
            return '<div class="ai-recent-row">' +
              '<span><strong>S' + (s.season || 1) + ' MD' + s.matchday + '</strong>' + (s.oppName ? (' vs ' + s.oppName) : '') + '</span>' +
              '<span>xG ' + (s.xGFor || 0).toFixed(1) + '–' + (s.xGAgainst || 0).toFixed(1) + '</span>' +
              '<span class="batch-res-pill ' + cls + '">' + res + ' ' + s.goalsFor + '–' + s.goalsAgainst + '</span>' +
              '</div>';
          }).join('')
        : '<div class="player-role">Recent match verdicts will appear here after Matchday 1.</div>';
    }

    // Squad Form & Fatigue Watch
    var watchEl = $('ai-watch-list');
    if (watchEl) {
      var byRat = state.roster.filter(function (p) { return p.career && p.career.apps > 0; })
        .sort(function (a, b) { return (b.career.avgRating || 0) - (a.career.avgRating || 0); });
      var topScorer = state.roster.slice().sort(function (a, b) {
        return ((b.seasonStats && b.seasonStats.goals) || 0) - ((a.seasonStats && a.seasonStats.goals) || 0);
      })[0];
      var tiredXI = state.roster.filter(function (p) { return p.starter && p.fitness < 75; });
      var injured = state.roster.filter(function (p) { return (p.injuredWeeks || 0) > 0; });

      var items = [];
      if (byRat[0]) {
        items.push('<div class="ai-watch-chip"><strong>★ Top Form:</strong> ' + byRat[0].name + ' (' + byRat[0].pos + ') — ' + byRat[0].career.avgRating.toFixed(1) + ' avg rating across ' + byRat[0].career.apps + ' apps.</div>');
      }
      if (topScorer && topScorer.seasonStats && topScorer.seasonStats.goals > 0) {
        items.push('<div class="ai-watch-chip"><strong>⚽ Top Scorer:</strong> ' + topScorer.name + ' — ' + topScorer.seasonStats.goals + 'G / ' + (topScorer.seasonStats.assists || 0) + 'A this season.</div>');
      }
      if (tiredXI.length) {
        items.push('<div class="ai-watch-chip is-risk"><strong>⚠ Fatigue Alert:</strong> ' + tiredXI.map(function (p) { return p.name + ' (' + Math.round(p.fitness) + '%)'; }).slice(0, 3).join(', ') + ' — rotate before kickoff.</div>');
      }
      if (injured.length) {
        items.push('<div class="ai-watch-chip is-risk"><strong>✚ Injury Room:</strong> ' + injured.map(function (p) { return p.name + ' (' + p.injuredWeeks + 'w)'; }).join(', ') + '.</div>');
      }
      if (!items.length) {
        items.push('<div class="ai-watch-chip"><strong>✓ Squad Ready:</strong> All 11 starters are fresh (≥75% fitness) with zero injuries.</div>');
      }
      watchEl.innerHTML = items.join('');
    }
  }

  function openAnalyticsModal() {
    M.Audio.playClick();
    if (!analyticsSelectedPlayers.length) {
      analyticsSelectedPlayers = state.roster.slice(0, 3).map(function (p) { return p.id; });
    }
    switchAnalyticsTab(activeAnalyticsTab || 'summary');
    renderAnalyticsUI();
    $('analytics-modal').hidden = false;
  }

  function renderAnalyticsUI() {
    var chartType = $('an-chart-type').value;
    var scope = $('an-scope').value;
    var xAxis = $('an-x-axis').value;
    var yAxis = $('an-y-axis').value;

    // Populate multi-season filter dropdown dynamically from recorded snapshots
    var sfEl = $('an-season-filter');
    var allSnaps = state.analytics || [];
    if (sfEl) {
      var prevVal = sfEl.value || 'all';
      var seasonsMap = {};
      allSnaps.forEach(function (s) { seasonsMap[s.season || 1] = true; });
      seasonsMap[state.season || 1] = true;
      var sList = Object.keys(seasonsMap).map(Number).sort(function (a, b) { return a - b; });
      sfEl.innerHTML = '<option value="all">Season: All Seasons (' + sList.length + ')</option>' +
        sList.map(function (sn) { return '<option value="' + sn + '">Season ' + sn + '</option>'; }).join('');
      if (prevVal === 'all' || sList.indexOf(Number(prevVal)) !== -1) sfEl.value = prevVal;
    }
    var seasonFilter = sfEl ? sfEl.value : 'all';
    var pBar = $('an-player-bar');
    pBar.hidden = scope !== 'players';

    if (scope === 'players') {
      pBar.innerHTML = '';
      state.roster.slice(0, 14).forEach(function (p) {
        var checked = analyticsSelectedPlayers.indexOf(p.id) !== -1;
        var lbl = document.createElement('label');
        lbl.className = 'an-player-chip';
        lbl.innerHTML = '<input type="checkbox"' + (checked ? ' checked' : '') + ' /> ' + p.name;
        lbl.querySelector('input').addEventListener('change', function (e) {
          if (e.target.checked) {
            if (analyticsSelectedPlayers.length >= 4) analyticsSelectedPlayers.shift();
            analyticsSelectedPlayers.push(p.id);
          } else {
            analyticsSelectedPlayers = analyticsSelectedPlayers.filter(function (id) { return id !== p.id; });
          }
          renderAnalyticsUI();
        });
        pBar.appendChild(lbl);
      });
    }

    var snaps = seasonFilter === 'all'
      ? allSnaps
      : allSnaps.filter(function (s) { return String(s.season || 1) === String(seasonFilter); });
    renderAiAnalyticsSummary(snaps);
    var series = [];
    var invertY = yAxis === 'leaguePos';

    if (scope === 'team') {
      if (yAxis === 'xgVsGoals') {
        var cumXg = 0, cumG = 0;
        var xgPts = [], gPts = [];
        snaps.forEach(function (s, idx) {
          var xv = xAxis === 'possession' ? s.possession : (xAxis === 'pressing' ? s.pressing : (idx + 1));
          cumXg += s.xGFor; cumG += s.goalsFor;
          xgPts.push({ x: xv, y: Number(cumXg.toFixed(2)), tooltip: 'MD ' + s.matchday + ' Cum xG: ' + cumXg.toFixed(2) });
          gPts.push({ x: xv, y: cumG, tooltip: 'MD ' + s.matchday + ' Goals: ' + cumG });
        });
        series.push({ name: 'Cumulative xG', points: xgPts });
        series.push({ name: 'Actual Goals', points: gPts });
      } else {
        var pts = snaps.map(function (s, idx) {
          var xv = xAxis === 'possession' ? s.possession : (xAxis === 'pressing' ? s.pressing : (idx + 1));
          var yv = yAxis === 'points' ? s.points
            : yAxis === 'leaguePos' ? s.leaguePos
            : yAxis === 'fitness' ? s.squadAvgFitness
            : yAxis === 'avgRating' ? (s.avgTeamRating || 6.8)
            : s.points;
          return { x: xv, y: yv, tooltip: 'MD ' + s.matchday + ': ' + yv };
        });
        series.push({ name: M.CLUBS[0].name, points: pts });
      }
    } else {
      // Player Progression / Roster Comparison
      if (chartType === 'scatter') {
        var rPts = state.roster.map(function (p) {
          var c = p.career || { minutes: 0, avgRating: 6.5 };
          var xv = xAxis === 'minutes' ? c.minutes : (xAxis === 'pressing' ? p.stamina : p.level);
          var yv = yAxis === 'avgRating' ? (c.avgRating || 6.5)
            : yAxis === 'fitness' ? p.fitness
            : M.computePlayerOverall(p);
          return { x: xv, y: yv, shortLabel: p.name.split(' ').slice(-1)[0], tooltip: p.name + ' (' + xv + ', ' + yv + ')' };
        });
        series.push({ name: 'Squad Comparison', points: rPts });
      } else {
        analyticsSelectedPlayers.forEach(function (pid) {
          var p = state.roster.find(function (x) { return x.id === pid; });
          if (!p) return;
          var pPts = [];
          snaps.forEach(function (s, idx) {
            var rec = s.playerRatings && s.playerRatings[pid];
            if (rec) {
              var yv = yAxis === 'fitness' ? rec.fit : (yAxis === 'attrGrowth' ? rec.ovr : rec.rating);
              pPts.push({ x: idx + 1, y: yv, tooltip: p.name + ' MD ' + s.matchday + ': ' + yv });
            }
          });
          series.push({ name: p.name, points: pPts });
        });
      }
    }

    analyticsHitPoints = M.renderAnalyticsChart($('analytics-canvas'), {
      chartType: chartType,
      series: series,
      invertY: invertY,
      xLabel: xAxis.toUpperCase()
    });
  }

  function getStarterInSlot(slotIdx) {
    return state.roster.find(function (p) { return p.starter && p.slotIndex === slotIdx; });
  }

  function renderChemistrySvg() {
    var svg = $('minipitch-chem-svg');
    if (!svg) return;
    var form = M.FORMATIONS[state.formation] || M.FORMATIONS['4-3-3'];
    var links = M.FORMATION_LINKS[state.formation] || [];
    var linesHtml = '';

    links.forEach(function (pair) {
      var pA = getStarterInSlot(pair[0]);
      var pB = getStarterInSlot(pair[1]);
      if (!pA || !pB) return;
      var level = state.chemistry[M.chemKey(pA.id, pB.id)] || 0;
      if (level <= 0) return;
      var sA = form.slots[pair[0]];
      var sB = form.slots[pair[1]];
      var opacity = Math.min(0.85, 0.28 + level * 0.12);
      var strokeW = Math.min(1.6, 0.55 + level * 0.2);
      linesHtml += '<line x1="' + (sA.x * 100) + '" y1="' + (sA.y * 100) + '" x2="' + (sB.x * 100) + '" y2="' + (sB.y * 100) +
        '" stroke="#e4efe0" stroke-opacity="' + opacity.toFixed(2) + '" stroke-width="' + strokeW.toFixed(2) + '" stroke-linecap="round" />';
    });
    svg.innerHTML = linesHtml;
  }

  function renderSlotRolePicker() {
    var bar = $('slot-role-picker');
    if (selectedSlotIdx === null) { bar.hidden = true; return; }
    var form = M.FORMATIONS[state.formation];
    var slot = form.slots[selectedSlotIdx];
    if (!slot || slot.role === 'GK') { bar.hidden = true; return; }

    var rolesArr = getCurrentSlotRoles();
    var activeRoleId = rolesArr[selectedSlotIdx] || 'standard';
    var activeRole = M.SLOT_ROLES[activeRoleId] || M.SLOT_ROLES.standard;

    bar.hidden = false;
    $('role-picker-title').textContent = slot.label + ' Tactical Role (' + slot.role + ')';
    $('role-picker-desc').textContent = activeRole.desc;

    var pills = $('role-picker-pills');
    pills.innerHTML = '';
    Object.keys(M.SLOT_ROLES).forEach(function (rid) {
      var rObj = M.SLOT_ROLES[rid];
      if (rObj.allowedPos.indexOf(slot.role) === -1) return;
      var btn = document.createElement('button');
      btn.className = 'role-pill-btn' + (rid === activeRoleId ? ' active' : '');
      btn.textContent = rObj.name;
      btn.title = rObj.desc;
      btn.addEventListener('click', function () {
        M.Audio.playClick();
        rolesArr[selectedSlotIdx] = rid;
        saveState();
        renderMiniPitch();
        renderRosterTable();
      });
      pills.appendChild(btn);
    });
  }

  function renderMiniPitch() {
    var form = M.FORMATIONS[state.formation] || M.FORMATIONS['4-3-3'];
    var rolesArr = getCurrentSlotRoles();
    var container = $('minipitch-slots');
    container.innerHTML = '';
    renderChemistrySvg();

    form.slots.forEach(function (slot) {
      var p = getStarterInSlot(slot.idx);
      var tRoleId = rolesArr[slot.idx] || 'standard';
      var tRole = M.SLOT_ROLES[tRoleId] || M.SLOT_ROLES.standard;
      var node = document.createElement('div');
      node.className = 'mp-node' + (selectedSlotIdx === slot.idx ? ' selected' : '');
      node.style.left = (slot.x * 100) + '%';
      node.style.top = (slot.y * 100) + '%';

      if (p) {
        var fit = M.getPositionalFit(p.pos, slot.role, state.manager.perks);
        var shortName = p.name.split(' ').slice(-1)[0];
        var roleBadgeHtml = (slot.role !== 'GK' && tRoleId !== 'standard') ? '<span class="mp-trole-badge">' + tRole.short + '</span>' : '';
        node.title = p.name + ' (' + p.pos + ') · ' + slot.label + ' [' + tRole.name + '] — ' + fit.pct + '% ' + fit.label;
        node.innerHTML =
          '<div class="mp-disc">#' + p.number + '<span class="mp-fit-dot ' + fit.cls + '"></span>' + roleBadgeHtml + '</div>' +
          '<span class="mp-label">' + shortName + '</span>' +
          '<span class="mp-role-sub">' + slot.label + ' · ' + fit.pct + '%</span>';
      } else {
        node.innerHTML = '<div class="mp-disc" style="background:rgba(42,52,55,0.45)">+</div><span class="mp-label">Empty</span><span class="mp-role-sub">' + slot.label + '</span>';
      }

      node.addEventListener('click', function () { M.Audio.playClick(); handleSlotClick(slot.idx); });
      container.appendChild(node);
    });

    renderSlotRolePicker();
    renderSetPieceControls();

    var hintEl = $('minipitch-hint');
    if (selectedSlotIdx !== null) {
      var sObj = form.slots[selectedSlotIdx];
      var sp = getStarterInSlot(selectedSlotIdx);
      hintEl.innerHTML = 'Selected <strong>' + sObj.label + '</strong>' + (sp ? ' (' + sp.name + ')' : '') + ' — pick a role above, swap with another slot, or assign a roster player.';
    } else if (selectedRosterId !== null) {
      var rp = state.roster.find(function (x) { return x.id === selectedRosterId; });
      hintEl.innerHTML = 'Selected <strong>' + (rp ? rp.name : '') + '</strong> — click any pitch slot above to assign them.';
    } else {
      hintEl.textContent = 'Soft sage lines show Pairwise Chemistry built between adjacent starters (+Passing & Composure).';
    }
  }

  function handleSlotClick(slotIdx) {
    if (selectedRosterId !== null) {
      assignPlayerToSlot(selectedRosterId, slotIdx);
      selectedRosterId = null; selectedSlotIdx = null;
    } else if (selectedSlotIdx === null) {
      selectedSlotIdx = slotIdx;
    } else if (selectedSlotIdx === slotIdx) {
      selectedSlotIdx = null;
    } else {
      var pA = getStarterInSlot(selectedSlotIdx), pB = getStarterInSlot(slotIdx);
      if (pA) pA.slotIndex = slotIdx;
      if (pB) pB.slotIndex = selectedSlotIdx;
      selectedSlotIdx = null;
      saveState();
    }
    renderMiniPitch();
    renderRosterTable();
  }

  function assignPlayerToSlot(playerId, slotIdx) {
    var targetPlayer = state.roster.find(function (p) { return p.id === playerId; });
    if (!targetPlayer || (targetPlayer.injuredWeeks || 0) > 0) return;
    var occupant = getStarterInSlot(slotIdx);
    if (occupant && occupant.id === targetPlayer.id) return;
    if (targetPlayer.starter) {
      var prevSlot = targetPlayer.slotIndex;
      targetPlayer.slotIndex = slotIdx;
      targetPlayer.regStatus = 'xi';
      if (occupant) { occupant.slotIndex = prevSlot; occupant.regStatus = 'xi'; }
    } else {
      if (occupant) {
        occupant.starter = false;
        occupant.slotIndex = -1;
        occupant.regStatus = targetPlayer.regStatus === 'bench' ? 'bench' : 'reserve';
      }
      targetPlayer.starter = true;
      targetPlayer.slotIndex = slotIdx;
      targetPlayer.regStatus = 'xi';
    }
    M.hydrateRosterPhase7(state.roster);
    saveState();
  }

  function handleRosterClick(playerId) {
    var p = state.roster.find(function (x) { return x.id === playerId; });
    if (!p || (p.injuredWeeks || 0) > 0) return;
    M.Audio.playClick();
    if (selectedSlotIdx !== null) {
      assignPlayerToSlot(playerId, selectedSlotIdx);
      selectedSlotIdx = null; selectedRosterId = null;
    } else if (selectedRosterId === playerId) {
      selectedRosterId = null;
    } else if (selectedRosterId !== null) {
      var other = state.roster.find(function (x) { return x.id === selectedRosterId; });
      if (other && other.starter && !p.starter) assignPlayerToSlot(p.id, other.slotIndex);
      else if (other && !other.starter && p.starter) assignPlayerToSlot(other.id, p.slotIndex);
      else if (other && other.starter && p.starter) {
        var tmp = other.slotIndex; other.slotIndex = p.slotIndex; p.slotIndex = tmp; saveState();
      }
      selectedRosterId = null;
    } else {
      selectedRosterId = playerId;
    }
    renderMiniPitch();
    renderRosterTable();
  }

  function changeFormation(newFormation) {
    if (!M.FORMATIONS[newFormation] || state.formation === newFormation) return;
    M.Audio.playClick();
    state.formation = newFormation;
    selectedSlotIdx = null; selectedRosterId = null;

    var form = M.FORMATIONS[newFormation];
    var starters = state.roster.filter(function (p) { return p.starter; });
    var assigned = {}, remaining = starters.slice();
    form.slots.forEach(function (slot) {
      var idx = remaining.findIndex(function (p) { return p.pos === slot.role; });
      if (idx !== -1) { remaining[idx].slotIndex = slot.idx; assigned[slot.idx] = true; remaining.splice(idx, 1); }
    });
    form.slots.forEach(function (slot) {
      if (assigned[slot.idx] || !remaining.length) return;
      var idx = remaining.findIndex(function (p) { return M.getPositionalFit(p.pos, slot.role, state.manager.perks).label === 'Adjacent'; });
      if (idx !== -1) { remaining[idx].slotIndex = slot.idx; assigned[slot.idx] = true; remaining.splice(idx, 1); }
    });
    form.slots.forEach(function (slot) {
      if (assigned[slot.idx] || !remaining.length) return;
      remaining[0].slotIndex = slot.idx; assigned[slot.idx] = true; remaining.shift();
    });
    saveState();
    renderPrematch();
  }

  function autoPickBestXI() {
    M.pickBestFitXI(state.roster, state.formation, state.manager.perks);
    selectedSlotIdx = null; selectedRosterId = null;
    saveState();
    renderMiniPitch();
    renderRosterTable();
    renderReadinessCard();
  }

  function rotateTiredXI() {
    M.Audio.playClick();
    M.rotateTiredStarters(state.roster, state.formation, state.manager.perks, 75);
    selectedSlotIdx = null; selectedRosterId = null;
    saveState();
    renderMiniPitch();
    renderRosterTable();
    renderReadinessCard();
  }

  function toggleBenchReserve(playerId) {
    var p = state.roster.find(function (x) { return x.id === playerId; });
    if (!p || p.starter) return;
    M.Audio.playClick();
    if (p.regStatus === 'bench') {
      p.regStatus = 'reserve';
    } else {
      var benchList = state.roster.filter(function (x) { return !x.starter && x.regStatus === 'bench'; });
      if (benchList.length >= 7) {
        // Swap out the lowest-fitness/overall bench player to Reserves
        benchList.sort(function (a, b) { return M.computePlayerOverall(a) - M.computePlayerOverall(b); });
        benchList[0].regStatus = 'reserve';
      }
      p.regStatus = 'bench';
    }
    saveState();
    renderRosterTable();
  }

  function matchesRosterFilter(p) {
    if (activeRosterFilter === 'all') return true;
    if (activeRosterFilter === 'low-fit') return p.fitness < 75;
    if (activeRosterFilter === 'youth') return p.isYouth || (p.age && p.age <= 21);
    return p.pos === activeRosterFilter;
  }

  function renderRosterTable() {
    var tbody = $('roster-tbody');
    tbody.innerHTML = '';
    var form = M.FORMATIONS[state.formation] || M.FORMATIONS['4-3-3'];
    var rolesArr = getCurrentSlotRoles();

    var allStarters = state.roster.filter(function (p) { return p.starter; }).sort(function (a, b) { return a.slotIndex - b.slotIndex; });
    var posOrder = { GK: 0, DEF: 1, MID: 2, FWD: 3 };
    var allBench = state.roster.filter(function (p) { return !p.starter && p.regStatus === 'bench'; }).sort(function (a, b) { return posOrder[a.pos] - posOrder[b.pos] || a.number - b.number; });
    var allReserves = state.roster.filter(function (p) { return !p.starter && p.regStatus !== 'bench'; }).sort(function (a, b) { return posOrder[a.pos] - posOrder[b.pos] || a.number - b.number; });

    var sqEyebrow = $('roster-squad-eyebrow');
    if (sqEyebrow) {
      sqEyebrow.textContent = state.roster.length + '-Player Squad · ' + allStarters.length + ' XI · ' + allBench.length + ' Bench · ' + allReserves.length + ' Reserves';
    }
    if ($('reg-summary-pill')) $('reg-summary-pill').textContent = 'Bench ' + allBench.length + '/7';

    var starters = allStarters.filter(matchesRosterFilter);
    var bench = allBench.filter(matchesRosterFilter);
    var reserves = allReserves.filter(matchesRosterFilter);

    function addDivider(label) {
      var tr = document.createElement('tr');
      tr.className = 'roster-divider';
      tr.innerHTML = '<td colspan="13">' + label + '</td>';
      tbody.appendChild(tr);
    }

    function addRow(p) {
      var tr = document.createElement('tr');
      var injured = (p.injuredWeeks || 0) > 0;
      tr.className = 'roster-row' + (p.starter ? ' starter' : '') + (selectedRosterId === p.id ? ' selected-row' : '') + (injured ? ' injured-row' : '');
      var inj = M.injuryLabel(p.injuryProneness);
      var fitCls = M.fitnessClass(p.fitness);
      var slotCell;
      if (p.starter && p.slotIndex >= 0 && form.slots[p.slotIndex]) {
        var slot = form.slots[p.slotIndex];
        var pFit = M.getPositionalFit(p.pos, slot.role, state.manager.perks);
        var tRole = M.SLOT_ROLES[rolesArr[p.slotIndex] || 'standard'];
        var roleTag = (slot.role !== 'GK' && tRole && tRole.id !== 'standard') ? ' · ' + tRole.short : '';
        slotCell = '<span class="fit-badge ' + pFit.cls + '">' + slot.label + roleTag + ' (' + pFit.pct + '%)</span>';
      } else {
        var isBench = p.regStatus === 'bench';
        slotCell = '<button type="button" class="reg-toggle-btn ' + (isBench ? 'is-bench' : 'is-reserve') + '" data-reg-toggle="' + p.id + '" title="Toggle Matchday Bench (7) vs Rested Reserves (+28% fitness)">' + (isBench ? 'Bench' : 'Reserve') + '</button>';
      }
      var traitBadges = (p.traits || []).map(function (tid) {
        var tObj = M.TRAITS[tid];
        return tObj ? '<span class="trait-chip" title="' + tObj.desc + '">' + tObj.short + '</span>' : '';
      }).join('');
      function statCell(v) {
        var cls = v >= 78 ? 'stat-num-cell stat-high' : v < 60 ? 'stat-num-cell stat-low' : 'stat-num-cell';
        return '<td class="' + cls + '">' + v + '</td>';
      }
      var mor = typeof p.morale === 'number' ? p.morale : 80;
      var morCls = mor >= 75 ? 'mor-high' : mor >= 55 ? 'mor-mid' : 'mor-low';
      var ageTag = (p.age ? ' · ' + p.age + 'y' : '') + (p.isYouth ? ' U21' : '');
      tr.innerHTML =
        '<td><span class="pos-tag pos-' + p.pos + '">' + p.pos + '</span></td>' +
        '<td><div class="player-name-cell"><span class="player-name">#' + p.number + ' ' + p.name +
        ' <button type="button" class="profile-link-btn" data-profile="' + p.id + '" title="Open RPG Player Profile">ⓘ</button>' +
        (p.contractType === 'Loan' ? ' <span class="trait-chip">Loan</span>' : '') +
        (injured ? ' <span class="injury-chip">Out ' + p.injuredWeeks + 'w</span>' : '') +
        '</span><div class="player-subline"><span class="player-role">' + p.role + ageTag + ' · $' + (p.wage || 3) + 'k</span>' + traitBadges + '</div></div></td>' +
        '<td>' + slotCell + '</td>' +
        '<td><span class="lvl-pill">L' + p.level + '</span></td>' +
        statCell(p.pace) + statCell(p.passing) + statCell(p.defending) +
        statCell(p.finishing) + statCell(p.stamina) + statCell(p.composure) +
        '<td><span class="fit-pill ' + fitCls + '">' + Math.round(p.fitness) + '%</span></td>' +
        '<td><span class="morale-pill ' + morCls + '">' + mor + '</span></td>' +
        '<td><span class="inj-pill ' + inj.cls + '">' + inj.text + '</span></td>';
      var profBtn = tr.querySelector('[data-profile]');
      if (profBtn) {
        profBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          openPlayerProfile(p.id);
        });
      }
      var regBtn = tr.querySelector('[data-reg-toggle]');
      if (regBtn) {
        regBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          toggleBenchReserve(p.id);
        });
      }
      if (!injured) tr.addEventListener('click', function () { handleRosterClick(p.id); });
      tbody.appendChild(tr);
    }

    if (starters.length) {
      addDivider('Starting XI (' + starters.length + ' / 11 · ' + state.formation + ')');
      starters.forEach(addRow);
    }
    if (bench.length) {
      addDivider('Matchday Bench (' + bench.length + ' / 7 · Available for 5 Subs · +12% unused recovery)');
      bench.forEach(addRow);
    }
    if (reserves.length) {
      addDivider('Reserves & U-21 Prospects (' + reserves.length + ' · Rested +28% recovery)');
      reserves.forEach(addRow);
    }
    if (!starters.length && !bench.length && !reserves.length) {
      addDivider('No players match the current filter.');
    }

    var counts = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
    allStarters.forEach(function (p) { counts[p.pos] += 1; });
    $('xi-breakdown').textContent = counts.GK + ' GK · ' + counts.DEF + ' DEF · ' + counts.MID + ' MID · ' + counts.FWD + ' FWD';
    var valid = allStarters.length === 11;
    var statusEl = $('xi-status');
    statusEl.textContent = valid ? 'Starting XI Ready (11 / 11)' : 'Assign all 11 slots (' + allStarters.length + '/11)';
    statusEl.className = valid ? 'xi-status' : 'xi-status invalid';
    $('btn-kickoff').disabled = !valid;
    renderReadinessCard();
  }

  /* ========================================================================
     SCREEN 2: LIVE 90-MINUTE MATCH, HALF-TIME & PENALTY SHOOTOUT
     ======================================================================== */
  function createCurrentMatchEngine(includePlans) {
    var opp = currentOpponent();
    var cupTie = getActiveUserCupTie();
    return new M.MatchEngine(
      state.roster, opp, state.tactics, state.formation, getCurrentSlotRoles(), state.manager.perks,
      {
        weatherId: state.currentWeather,
        difficulty: state.difficulty || 'balanced',
        setPiece: state.setPiece,
        chemistryMap: state.chemistry,
        strategy: state.strategy,
        matchPlans: includePlans ? state.matchPlans : null,
        isCupMatch: !!cupTie,
        cupRoundName: cupTie ? getCupRoundName(state.cup.roundIdx) : ''
      }
    );
  }

  function renderLiveShouts() {
    var grid = $('live-shouts-grid');
    if (!grid) return;
    grid.innerHTML = '';
    M.TOUCHLINE_SHOUTS.forEach(function (sh) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shout-btn' + (engine && engine.activeShout === sh.id ? ' active' : '');
      btn.textContent = sh.name;
      btn.title = sh.desc;
      btn.addEventListener('click', function () {
        if (!engine || engine.finished) return;
        M.Audio.playClick();
        engine.applyTouchlineShout(sh.id);
        renderLiveShouts();
        renderMatchUI();
      });
      grid.appendChild(btn);
    });
  }

  function runDirectorInstantMatch() {
    engine = createCurrentMatchEngine(true);
    engine.simulateHeadless();
    var shootoutRes = null;
    if (engine.isCupMatch && engine.score.home === engine.score.away) {
      var hPen = 4 + (Math.random() < 0.5 ? 1 : 0);
      var aPen = hPen === 5 ? 3 : 5;
      shootoutRes = { penHome: hPen, penAway: aPen, winner: hPen > aPen ? 'home' : 'away' };
    }
    M.Audio.playWhistle('fulltime');
    openPostMatch(shootoutRes);
  }

  function simNextMatchdays(maxMatches) {
    M.Audio.playClick();
    var count = maxMatches || 5;
    var tableBefore = M.computeLeagueTable(state.schedule);
    var startPos = Math.max(1, tableBefore.findIndex(function (r) { return r.isUser; }) + 1);
    var startPts = (tableBefore[startPos - 1] && tableBefore[startPos - 1].pts) || 0;

    var matches = [];
    var totalXp = 0;
    var newInjuries = [];
    var levelUps = [];
    var stopTrigger = null;

    // Pre-check: if next fixture is already a Cup Knockout Tie, halt immediately so user can review lineup/shootout order
    var preCupTie = getActiveUserCupTie();
    if (preCupTie) {
      stopTrigger = M.evaluateBatchStopTriggers({
        cupTiePending: true,
        cupRoundName: getCupRoundName(state.cup.roundIdx)
      });
    }

    for (var step = 0; step < count && !stopTrigger; step++) {
      var healthyStarters = state.roster.filter(function (p) { return p.starter && (p.injuredWeeks || 0) === 0; });
      if (healthyStarters.length < 11) autoPickBestXI();

      var preInjMap = {};
      var keyStarterIds = {};
      state.roster.forEach(function (p) {
        if ((p.injuredWeeks || 0) > 0) preInjMap[p.id] = true;
        if (p.starter || p.squadRole === 'Key Starter') keyStarterIds[p.id] = true;
      });

      var opp = currentOpponent();
      var mdNum = state.matchdayIdx + 1;
      engine = createCurrentMatchEngine(true);
      engine.simulateHeadless();

      // openPostMatch applies progression, XP, morale, analytics snapshot, and simulates rival fixtures
      openPostMatch(null);

      var hG = engine.score.home, aG = engine.score.away;
      var pts = hG > aG ? 3 : (hG === aG ? 1 : 0);
      matches.push({
        label: 'MD ' + mdNum,
        oppName: opp.name,
        homeGoals: hG,
        awayGoals: aG,
        xgHome: engine.stats.xg.home.toFixed(2),
        xgAway: engine.stats.xg.away.toFixed(2),
        pts: pts,
        outcome: hG > aG ? 'W' : (hG === aG ? 'D' : 'L')
      });

      var matchKeyInjuries = [];
      if (lastProgression && Array.isArray(lastProgression.results)) {
        lastProgression.results.forEach(function (r) {
          totalXp += (r.xpGained || 0);
          if (r.leveledUp) {
            levelUps.push({ name: r.name, level: r.newLevel });
          }
          if ((r.injuredWeeks || 0) > 0 && !preInjMap[r.id]) {
            var injRec = { name: r.name, weeks: r.injuredWeeks, isKey: !!keyStarterIds[r.id] };
            newInjuries.push(injRec);
            if (injRec.isKey) matchKeyInjuries.push(injRec);
          }
        });
      }

      var wasSeasonEnd = state.matchdayIdx >= 9;
      proceedToNextMatchday();

      var midSeasonOpened = !wasSeasonEnd && state.matchdayIdx === 5;
      var preseasonOpened = !!state.preseason;
      var nextCupTie = !preseasonOpened ? getActiveUserCupTie() : null;

      var check = M.evaluateBatchStopTriggers({
        midSeasonOpened: midSeasonOpened,
        preseasonOpened: preseasonOpened,
        keyInjuries: matchKeyInjuries,
        cupTiePending: !!nextCupTie,
        cupRoundName: nextCupTie ? getCupRoundName(state.cup.roundIdx) : '',
        roster: state.roster,
        wageRemaining: state.finances.wageBudget - currentWageBill()
      });

      if (check && check.stop) {
        stopTrigger = check;
        break;
      }
    }

    var tableAfter = M.computeLeagueTable(state.schedule);
    var endPos = Math.max(1, tableAfter.findIndex(function (r) { return r.isUser; }) + 1);
    var endPts = (tableAfter[endPos - 1] && tableAfter[endPos - 1].pts) || startPts;

    if (!stopTrigger) {
      stopTrigger = {
        stop: false,
        severity: 'info',
        title: 'Batch Completed (' + matches.length + ' Matchday' + (matches.length === 1 ? '' : 's') + ')',
        detail: 'All ' + matches.length + ' scheduled matchdays simulated cleanly with no urgent alerts.'
      };
    }

    openBatchDigestModal({
      matches: matches,
      startPos: startPos,
      endPos: endPos,
      ptsGained: Math.max(0, endPts - startPts),
      totalXp: totalXp,
      newInjuries: newInjuries,
      levelUps: levelUps,
      stopTrigger: stopTrigger
    });
  }

  function openBatchDigestModal(digest) {
    if (!digest) return;
    var trig = digest.stopTrigger || { severity: 'info', title: 'Batch Complete', detail: '' };
    var banner = $('batch-stop-banner');
    banner.className = 'batch-stop-banner' + (trig.severity === 'danger' ? ' sev-danger' : trig.severity === 'warn' ? ' sev-warn' : '');
    $('batch-stop-title').textContent = trig.title;
    $('batch-stop-detail').textContent = trig.detail;
    $('batch-digest-title').textContent = 'Batch Sim Digest (' + digest.matches.length + ' Match' + (digest.matches.length === 1 ? '' : 'es') + ')';

    var posDeltaStr = ordinal(digest.startPos) + ' → ' + ordinal(digest.endPos);
    $('batch-kpi-grid').innerHTML =
      '<div class="batch-kpi"><span class="batch-kpi-val">' + digest.matches.length + '</span><span class="batch-kpi-lbl">Simmed</span></div>' +
      '<div class="batch-kpi"><span class="batch-kpi-val">+' + digest.ptsGained + '</span><span class="batch-kpi-lbl">Points</span></div>' +
      '<div class="batch-kpi"><span class="batch-kpi-val">' + posDeltaStr + '</span><span class="batch-kpi-lbl">Table Delta</span></div>' +
      '<div class="batch-kpi"><span class="batch-kpi-val">+' + digest.totalXp + '</span><span class="batch-kpi-lbl">Squad XP</span></div>';

    var mList = $('batch-matches-list');
    mList.innerHTML = digest.matches.length
      ? digest.matches.map(function (m) {
          var cls = m.outcome === 'W' ? 'res-w' : m.outcome === 'D' ? 'res-d' : 'res-l';
          return '<div class="batch-match-row">' +
            '<span class="batch-md-tag">' + m.label + '</span>' +
            '<span>vs ' + m.oppName + ' <small style="color:var(--slate-500)">(xG ' + m.xgHome + '–' + m.xgAway + ')</small></span>' +
            '<span class="batch-score">' + m.homeGoals + ' – ' + m.awayGoals + '</span>' +
            '<span class="batch-res-pill ' + cls + '">' + m.outcome + ' (+' + m.pts + ')</span>' +
            '</div>';
        }).join('')
      : '<div class="player-role">No league matches simulated before stop trigger fired.</div>';

    var aList = $('batch-alerts-list');
    var chips = [];
    digest.newInjuries.forEach(function (inj) {
      chips.push('<span class="injury-chip">' + (inj.isKey ? '★ ' : '') + inj.name + ' injured (' + inj.weeks + 'w)</span>');
    });
    digest.levelUps.forEach(function (lv) {
      chips.push('<span class="delta-chip">↑ ' + lv.name + ' reached L' + lv.level + '</span>');
    });
    aList.innerHTML = chips.length ? chips.join('') : '<span class="player-role">No new injuries or level-ups during this stretch.</span>';

    $('batch-digest-modal').hidden = false;
  }

  function closeBatchDigestModal() {
    $('batch-digest-modal').hidden = true;
    if (state.appMode === 'rpg' && !state.preseason) {
      renderRpgHub();
      showScreen('rpg-hub');
    }
  }

  function simToNextWindow() {
    M.Audio.playClick();
    for (var guard = 0; guard < 12; guard++) {
      var starters = state.roster.filter(function (p) { return p.starter && (p.injuredWeeks || 0) === 0; });
      if (starters.length < 11) autoPickBestXI();
      engine = createCurrentMatchEngine(true);
      engine.simulateHeadless();
      var shootoutRes = null;
      if (engine.isCupMatch && engine.score.home === engine.score.away) {
        var hp = 4 + (Math.random() < 0.5 ? 1 : 0);
        var ap = hp === 5 ? 3 : 5;
        shootoutRes = { penHome: hp, penAway: ap, winner: hp > ap ? 'home' : 'away' };
      }
      openPostMatch(shootoutRes);
      if (state.matchdayIdx >= 9) break;
      proceedToNextMatchday();
      // Stop right when Mid-Season Transfer Window opens (MD 5->6) or Pre-Season starts
      if (state.matchdayIdx === 5 || state.preseason) break;
    }
  }

  function startMatch() {
    if (state.matchMode === 'director') {
      runDirectorInstantMatch();
      return;
    }
    var opp = currentOpponent();
    engine = createCurrentMatchEngine(false);
    selectedSubOutId = null;
    isPaused = false;
    $('halftime-overlay').hidden = true;
    $('shootout-overlay').hidden = true;
    $('pause-banner').hidden = true;
    if ($('autopilot-live-banner')) $('autopilot-live-banner').hidden = !aiLiveAutopilot;
    if (aiLiveAutopilot && $('ap-live-status')) {
      $('ap-live-status').textContent = 'Kickoff vs ' + opp.name + ' — AI Manager controlling tactics, shouts & subs.';
    }

    M.Audio.playWhistle('kickoff');
    if (!renderer) renderer = new M.PitchRenderer($('pitch-canvas'), $('canvas-tooltip'));
    renderer.attachEngine(engine);
    renderer.setOverlays(state.tacticalOverlays || { lines: false, traps: false, runs: false });
    renderTacticalLensBar();
    renderer.start();

    var userClub = M.CLUBS[0];
    var kits = renderer.matchKits;
    $('sb-home-name').textContent = userClub.name;
    $('sb-away-name').textContent = opp.name;
    $('sb-home-crest').innerHTML = M.renderClubCrest(userClub, 30);
    $('sb-away-crest').innerHTML = M.renderClubCrest(opp, 30);
    $('sb-home-bar').style.background = kits.home.primary;
    $('sb-away-bar').style.background = kits.away.primary;
    $('sb-poss-bar-home').style.background = kits.home.primary;
    $('sb-poss-bar-away').style.background = kits.away.primary;
    $('sb-weather-pill').textContent = engine.weather.icon + ' ' + engine.weather.name;

    $('legend-home-name').textContent = userClub.short;
    $('legend-away-name').textContent = opp.name + (kits.away.usingChangeKit ? ' (Change Kit)' : '');
    $('legend-home-dot').style.background = kits.home.primary;
    $('legend-away-dot').style.background = kits.away.primary;

    $('live-mentality').value = state.tactics.mentality;
    $('live-pressing').value = state.tactics.pressing;
    $('live-tempo').value = state.tactics.tempo;
    $('live-line').value = state.tactics.defensiveLine;
    if ($('live-buildup-focus')) $('live-buildup-focus').value = state.strategy.buildUpFocus || 'balanced';
    if ($('live-press-trigger')) $('live-press-trigger').value = state.strategy.pressingTrigger || 'always';
    if ($('live-marking-style')) $('live-marking-style').value = state.strategy.markingStyle || 'zonal';
    updateLiveSliderLabels();
    renderLiveShouts();

    switchSidebarTab('log');
    showScreen('match');
    renderMatchUI();
    scheduleNextTick();
  }

  function tickDelayMs() { return simSpeed === 4 ? 150 : simSpeed === 2 ? 320 : 650; }

  function scheduleNextTick() {
    clearTimeout(simTimer);
    if (isPaused || !engine || engine.finished) return;
    simTimer = setTimeout(function () { runOneTick(); scheduleNextTick(); }, tickDelayMs());
  }

  function triggerAudioForEvents(events) {
    if (!events || !events.length) return;
    var g = false, s = false, p = false;
    events.forEach(function (ev) {
      if (ev.type === 'goal') g = true;
      else if (ev.type === 'shot' || ev.type === 'save' || ev.type === 'turnover') s = true;
      else if (ev.type === 'pass') p = true;
    });
    if (g) { M.Audio.playShot(); M.Audio.playGoal(); }
    else if (s) M.Audio.playShot();
    else if (p) M.Audio.playPass();
  }

  function showHalftimeLockerRoom() {
    var overlay = $('halftime-overlay');
    var optsEl = $('halftime-options');
    optsEl.innerHTML = '';
    var maestro = hasManagerPerk('halftime-maestro');
    $('halftime-sub').textContent =
      'Score: ' + M.CLUBS[0].name + ' ' + engine.score.home + ' – ' + engine.score.away + ' ' + engine.opponent.name + '.' +
      (maestro ? ' Locker Room Maestro active (+40% buff, -50% trade-off)!' : ' Pick a 2nd-half approach before resuming.');

    renderLiveAssistant();

    M.HALFTIME_TALKS.forEach(function (talk) {
      var btn = document.createElement('button');
      btn.className = 'talk-card';
      btn.innerHTML = '<span class="talk-title">' + talk.name + '</span><span class="talk-badge">' + talk.badge + '</span><span class="talk-desc">' + talk.desc + '</span>';
      btn.addEventListener('click', function () {
        M.Audio.playClick();
        engine.applyHalftimeTalk(talk.id);
        // Half-Time Team Talk lifts on-pitch squad morale (+5)
        state.roster.forEach(function (p) { if (p.starter) p.morale = Math.min(100, (p.morale || 80) + 5); });
        overlay.hidden = true;
        renderMatchUI();
        setPaused(false);
      });
      optsEl.appendChild(btn);
    });
    overlay.hidden = false;
  }

  function runOneTick() {
    if (!engine || engine.finished) return;
    var res = engine.stepMinute();
    renderer.ingestVisualEvents(res.visualEvents);
    engine.recordPositions(renderer.getHomePositionsSnapshot());
    triggerAudioForEvents(res.visualEvents);

    // AI Autopilot Live Coach OR Assisted Mode automatic fatigue/injury subs
    if (aiLiveAutopilot) {
      aiLiveAutoSubstitute(56, 'AI Manager');
      if (engine.minute > 10 && engine.minute < 86 && engine.minute % 15 === 5 && engine.getTacticalDiagnosis) {
        var diag = engine.getTacticalDiagnosis();
        var adj = diag.adjustments || {};
        ['mentality', 'pressing', 'tempo', 'defensiveLine'].forEach(function (k) {
          if (typeof adj[k] === 'number') state.tactics[k] = adj[k];
        });
        engine.updateHomeTactics(state.tactics);
        if (adj.shout && engine.applyTouchlineShout) engine.applyTouchlineShout(adj.shout);
        $('live-mentality').value = state.tactics.mentality;
        $('live-pressing').value = state.tactics.pressing;
        $('live-tempo').value = state.tactics.tempo;
        $('live-line').value = state.tactics.defensiveLine;
        if ($('ap-live-status')) $('ap-live-status').textContent = engine.minute + '\' · AI adjusted: ' + diag.headline;
      }
    } else if (state.assistedMode !== false) {
      aiLiveAutoSubstitute(52, 'Assisted Coach');
    }

    if (aiLiveAutopilot && res.halftime) {
      M.Audio.playWhistle('halftime');
      var diff = engine.score.home - engine.score.away;
      var talkId = diff < 0 ? 'fire-up' : diff > 0 ? 'pace-yourselves' : 'tactical-adjust';
      engine.applyHalftimeTalk(talkId);
      state.roster.forEach(function (p) { if (p.starter) p.morale = Math.min(100, (p.morale || 80) + 5); });
      if ($('ap-live-status')) $('ap-live-status').textContent = '45\' Half-Time · AI chose team talk: ' + talkId + ' — continuing 2nd half!';
      pushAutopilotFeed('45\' Half-Time (' + engine.score.home + '–' + engine.score.away + '): AI delivered ' + talkId + ' talk.', 'info');
    } else if (res.injuryTriggered && res.halftime) {
      M.Audio.playInjury();
      M.Audio.playWhistle('halftime');
      setPaused(true, 'Half-time (45\') + Injury alert — substitute injured player & pick Team Talk');
      switchSidebarTab('subs');
      showHalftimeLockerRoom();
    } else if (res.injuryTriggered && !aiLiveAutopilot) {
      M.Audio.playInjury();
      setPaused(true, 'Injury alert — pause to substitute injured player');
      switchSidebarTab('subs');
    } else if (res.halftime) {
      M.Audio.playWhistle('halftime');
      setPaused(true, 'Half-time (45\') — Choose your Locker Room Team Talk');
      showHalftimeLockerRoom();
    } else if (res.fulltime) {
      M.Audio.playWhistle('fulltime');
      isPaused = true;
      clearTimeout(simTimer);
      $('halftime-overlay').hidden = true;
      $('pause-banner').hidden = false;
      var needsShootout = engine.isCupMatch && engine.score.home === engine.score.away;
      if (aiLiveAutopilot) {
        var apShootout = null;
        if (needsShootout) {
          var hp = 4 + (Math.random() < 0.5 ? 1 : 0);
          var ap = hp === 5 ? 3 : 5;
          apShootout = { penHome: hp, penAway: ap, winner: hp > ap ? 'home' : 'away' };
        }
        var hG = engine.score.home, aG = engine.score.away;
        pushAutopilotFeed('Live 2D FT: <strong>' + (hG > aG ? 'WIN' : hG === aG ? 'DRAW' : 'LOSS') + ' ' + hG + '–' + aG + '</strong> vs ' + engine.opponent.name + '.', hG > aG ? 'win' : hG === aG ? 'draw' : 'loss');
        $('pause-banner-text').textContent = 'AI Autopilot Full-Time (' + hG + '–' + aG + ') — Opening Post-Match Report...';
        $('btn-toggle-play').textContent = 'Post-Match Report →';
        setTimeout(function () {
          if (!aiLiveAutopilot) return;
          openPostMatch(apShootout);
          aiAutoPickUpgrades();
        }, 1200);
      } else {
        $('pause-banner-text').textContent = needsShootout
          ? 'Level after 90\'! Click "Penalty Shootout →" to decide the Cup tie'
          : 'Full-time (90\') — Click "Post-Match Report →" for Telemetry, XP & Standings';
        $('btn-toggle-play').textContent = needsShootout ? 'Penalty Shootout →' : 'Post-Match Report →';
      }
    }
    renderMatchUI();
  }

  /* ========================================================================
     INTERACTIVE 2D PENALTY SHOOTOUT MINI-GAME
     ======================================================================== */
  function startPenaltyShootout() {
    if (!shootoutRenderer) shootoutRenderer = new M.ShootoutRenderer($('shootout-canvas'));
    var kickers = engine.homeOnPitch.filter(function (p) { return p.pos !== 'GK'; })
      .sort(function (a, b) { return (b.finishing + b.composure) - (a.finishing + a.composure); });
    shootoutState = {
      turn: 'home', // 'home' (user shoots) | 'away' (user dives as GK)
      homeKicks: [],
      awayKicks: [],
      homeScore: 0,
      awayScore: 0,
      kickers: kickers,
      kickerIdx: 0,
      style: 'placed', // 'placed' | 'driven'
      busy: false,
      winner: null
    };
    $('shootout-overlay').hidden = false;
    $('pause-banner').hidden = true;
    renderShootoutUI();
  }

  function isShootoutDecided(s) {
    var hTaken = s.homeKicks.length, aTaken = s.awayKicks.length;
    if (hTaken <= 5 && aTaken <= 5) {
      var hRem = 5 - hTaken, aRem = 5 - aTaken;
      if (s.homeScore > s.awayScore + aRem) return 'home';
      if (s.awayScore > s.homeScore + hRem) return 'away';
    }
    if (hTaken >= 5 && hTaken === aTaken && s.homeScore !== s.awayScore) {
      return s.homeScore > s.awayScore ? 'home' : 'away';
    }
    return null;
  }

  function renderShootoutUI() {
    var s = shootoutState;
    $('shootout-round-eyebrow').textContent = 'touchline-RPG Cup (' + engine.cupRoundName + ') · Penalty Shootout';
    $('shootout-score-pill').textContent = s.homeScore + ' – ' + s.awayScore;

    function dotsHtml(arr, label) {
      var html = '<span class="player-role" style="margin-right:4px">' + label + '</span>';
      var total = Math.max(5, arr.length);
      for (var i = 0; i < total; i++) {
        var cls = i < arr.length ? (arr[i] ? 'scored' : 'missed') : '';
        html += '<span class="pen-dot ' + cls + '"></span>';
      }
      return html;
    }
    $('shootout-dots-home').innerHTML = dotsHtml(s.homeKicks, 'ALD');
    $('shootout-dots-away').innerHTML = dotsHtml(s.awayKicks, engine.opponent.short);

    var ctrl = $('shootout-controls');
    if (s.winner) {
      $('shootout-prompt').textContent = s.winner === 'home'
        ? 'Alderbrook FC wins the shootout ' + s.homeScore + '–' + s.awayScore + '!'
        : engine.opponent.name + ' wins the shootout ' + s.awayScore + '–' + s.homeScore + '.';
      ctrl.innerHTML = '<button class="btn btn-primary btn-lg" id="btn-shootout-finish">Continue to Post-Match Report →</button>';
      $('btn-shootout-finish').addEventListener('click', function () {
        $('shootout-overlay').hidden = true;
        openPostMatch({ penHome: s.homeScore, penAway: s.awayScore, winner: s.winner });
      });
      return;
    }

    shootoutRenderer.drawIdle(s.turn);
    if (s.turn === 'home') {
      var kicker = s.kickers[s.kickerIdx % s.kickers.length];
      $('shootout-prompt').textContent = 'Your Kick: ' + kicker.name + ' (FIN ' + kicker.finishing + ' · CMP ' + kicker.composure + ')';
      ctrl.innerHTML =
        '<div style="display:flex;justify-content:center;gap:8px">' +
        '<button class="mini-tab ' + (s.style === 'placed' ? 'active' : '') + '" data-pstyle="placed">Placed (Accurate)</button>' +
        '<button class="mini-tab ' + (s.style === 'driven' ? 'active' : '') + '" data-pstyle="driven">Driven (Power)</button>' +
        '</div>' +
        '<div class="shootout-btn-row">' +
        '<button class="btn btn-primary btn-sm" data-aim="left">Aim Left</button>' +
        '<button class="btn btn-primary btn-sm" data-aim="center">Aim Center</button>' +
        '<button class="btn btn-primary btn-sm" data-aim="right">Aim Right</button>' +
        '</div>';
      ctrl.querySelectorAll('[data-pstyle]').forEach(function (b) {
        b.addEventListener('click', function () { s.style = b.dataset.pstyle; renderShootoutUI(); });
      });
      ctrl.querySelectorAll('[data-aim]').forEach(function (b) {
        b.addEventListener('click', function () { executeShootoutKick(b.dataset.aim); });
      });
    } else {
      var gk = engine.homeOnPitch[0];
      $('shootout-prompt').textContent = 'Defend Kick: ' + gk.name + ' — Choose Dive Direction';
      ctrl.innerHTML =
        '<div class="shootout-btn-row">' +
        '<button class="btn btn-ghost btn-sm" data-dive="left">Dive Left</button>' +
        '<button class="btn btn-ghost btn-sm" data-dive="center">Hold Center</button>' +
        '<button class="btn btn-ghost btn-sm" data-dive="right">Dive Right</button>' +
        '</div>';
      ctrl.querySelectorAll('[data-dive]').forEach(function (b) {
        b.addEventListener('click', function () { executeShootoutDive(b.dataset.dive); });
      });
    }
  }

  function executeShootoutKick(aim) {
    var s = shootoutState;
    if (s.busy || s.winner) return;
    s.busy = true;
    var zones = ['left', 'center', 'right'];
    var gkDive = zones[Math.floor(Math.random() * 3)];
    var kicker = s.kickers[s.kickerIdx % s.kickers.length];
    var skill = (kicker.finishing + kicker.composure) / 200; // ~0.65..0.85
    var scored;
    if (aim === gkDive) {
      scored = Math.random() < (s.style === 'driven' ? 0.36 + skill * 0.2 : 0.22 + skill * 0.15);
    } else {
      scored = Math.random() < (s.style === 'placed' ? 0.86 + skill * 0.1 : 0.78 + skill * 0.12);
    }
    M.Audio.playShot();
    shootoutRenderer.animateKick({ attacker: 'home', aim: aim, gkDive: gkDive, scored: scored }, function () {
      if (scored) { s.homeScore += 1; M.Audio.playGoal(); }
      s.homeKicks.push(scored);
      s.kickerIdx += 1;
      s.winner = isShootoutDecided(s);
      s.turn = 'away';
      s.busy = false;
      renderShootoutUI();
    });
  }

  function executeShootoutDive(gkDive) {
    var s = shootoutState;
    if (s.busy || s.winner) return;
    s.busy = true;
    var zones = ['left', 'center', 'right'];
    var aim = zones[Math.floor(Math.random() * 3)];
    var gk = engine.homeOnPitch[0];
    var gkSkill = (gk.defending + gk.composure) / 200;
    var scored = aim === gkDive ? (Math.random() > (0.58 + gkSkill * 0.25)) : (Math.random() < 0.84);
    M.Audio.playShot();
    shootoutRenderer.animateKick({ attacker: 'away', aim: aim, gkDive: gkDive, scored: scored }, function () {
      if (scored) s.awayScore += 1;
      s.awayKicks.push(scored);
      s.winner = isShootoutDecided(s);
      s.turn = 'home';
      s.busy = false;
      renderShootoutUI();
    });
  }

  function setPaused(paused, message) {
    if (!engine) return;
    if (engine.finished) {
      if (engine.isCupMatch && engine.score.home === engine.score.away) startPenaltyShootout();
      else openPostMatch(null);
      return;
    }
    isPaused = paused;
    if (isPaused) {
      clearTimeout(simTimer);
      $('btn-toggle-play').textContent = 'Resume';
      $('sb-status').textContent = 'PAUSED';
      $('pause-banner').hidden = false;
      $('pause-banner-text').textContent = message || 'Match Paused — Adjust tactics or make substitutions';
    } else {
      $('halftime-overlay').hidden = true;
      $('btn-toggle-play').textContent = 'Pause';
      $('sb-status').textContent = 'LIVE';
      $('pause-banner').hidden = true;
      scheduleNextTick();
    }
  }

  function updateLiveSliderLabels() {
    var t = state.tactics;
    $('live-val-mentality').textContent = M.describeSlider('mentality', t.mentality);
    $('live-val-pressing').textContent = M.describeSlider('pressing', t.pressing);
    $('live-val-tempo').textContent = M.describeSlider('tempo', t.tempo);
    $('live-val-line').textContent = M.describeSlider('defensiveLine', t.defensiveLine);

    var talkTag = (engine && engine.halftimeTalk)
      ? ' · ' + M.HALFTIME_TALKS.find(function (x) { return x.id === engine.halftimeTalk; }).name : '';
    var wTag = (engine && engine.weather) ? (' · ' + engine.weather.icon + ' ' + engine.weather.name) : '';
    $('sb-home-tactic').textContent = state.formation + ' · ' + M.describeSlider('mentality', t.mentality).split(' ')[0] + talkTag + wTag;
    $('live-tactic-note').textContent = 'Shape: ' + state.formation + '. Weather: ' + (engine && engine.weather ? engine.weather.name : 'Clear') + '.';
  }

  function renderLiveAssistant() {
    if (!engine || !engine.getTacticalDiagnosis) return;
    var diag = engine.getTacticalDiagnosis();
    if ($('live-diag-title')) $('live-diag-title').textContent = diag.headline;
    if ($('live-diag-detail')) $('live-diag-detail').textContent = diag.detail;
    if ($('btn-live-apply-diag')) $('btn-live-apply-diag').textContent = diag.actionLabel || 'Apply Adjustment';
    if ($('ht-diag-title')) $('ht-diag-title').textContent = diag.headline;
    if ($('ht-diag-detail')) $('ht-diag-detail').textContent = diag.detail;
    if ($('btn-ht-apply-diag')) $('btn-ht-apply-diag').textContent = diag.actionLabel || 'Apply Tactical Adjustment';
  }

  function applyAssistantAdjustment() {
    if (!engine || !engine.getTacticalDiagnosis) return;
    M.Audio.playClick();
    var diag = engine.getTacticalDiagnosis();
    var adj = diag.adjustments || {};
    ['mentality', 'pressing', 'tempo', 'defensiveLine'].forEach(function (k) {
      if (typeof adj[k] === 'number') state.tactics[k] = adj[k];
    });
    engine.updateHomeTactics(state.tactics);
    if (adj.shout && engine.triggerTouchlineShout) engine.triggerTouchlineShout(adj.shout);
    $('live-mentality').value = state.tactics.mentality;
    $('live-pressing').value = state.tactics.pressing;
    $('live-tempo').value = state.tactics.tempo;
    $('live-line').value = state.tactics.defensiveLine;
    if ($('live-buildup-focus')) $('live-buildup-focus').value = state.strategy.buildUpFocus || 'balanced';
    if ($('live-press-trigger')) $('live-press-trigger').value = state.strategy.pressingTrigger || 'always';
    if ($('live-marking-style')) $('live-marking-style').value = state.strategy.markingStyle || 'zonal';
    updateLiveSliderLabels();
    renderLiveShouts();
    renderMatchUI();
    saveState();
  }

  function renderMatchUI() {
    if (!engine) return;
    renderLiveAssistant();
    $('sb-home-goals').textContent = engine.score.home;
    $('sb-away-goals').textContent = engine.score.away;
    $('sb-clock').textContent = (engine.minute < 10 ? '0' : '') + engine.minute + '\'';
    $('sb-away-tactic').textContent = engine.aiPostureLabel + ' · ' + engine.awayFormation;
    updateLiveSliderLabels();

    if (!isPaused && !engine.finished) {
      $('sb-status').textContent = engine.isCupMatch ? 'CUP LIVE' : 'LIVE';
      $('btn-toggle-play').textContent = 'Pause';
    } else if (engine.finished) {
      $('sb-status').textContent = 'FULL TIME';
    }

    var totalPoss = engine.stats.possTicks.home + engine.stats.possTicks.away;
    var homePoss = Math.round((engine.stats.possTicks.home / totalPoss) * 100);
    $('stat-poss-home').textContent = homePoss + '%';
    $('stat-poss-away').textContent = (100 - homePoss) + '%';
    $('sb-poss-bar-home').style.width = homePoss + '%';
    $('sb-poss-bar-away').style.width = (100 - homePoss) + '%';
    $('stat-shots-home').textContent = engine.stats.shots.home + ' (' + engine.stats.shotsOnTarget.home + ')';
    $('stat-shots-away').textContent = engine.stats.shots.away + ' (' + engine.stats.shotsOnTarget.away + ')';
    $('stat-xg-home').textContent = engine.stats.xg.home.toFixed(2);
    $('stat-xg-away').textContent = engine.stats.xg.away.toFixed(2);
    var hPass = engine.stats.passAttempts.home ? Math.round((engine.stats.passes.home / engine.stats.passAttempts.home) * 100) : 0;
    var aPass = engine.stats.passAttempts.away ? Math.round((engine.stats.passes.away / engine.stats.passAttempts.away) * 100) : 0;
    $('stat-pass-home').textContent = hPass + '%';
    $('stat-pass-away').textContent = aPass + '%';

    var logEl = $('match-log');
    logEl.innerHTML = '';
    engine.logs.slice(0, 60).forEach(function (entry) {
      var div = document.createElement('div');
      div.className = 'log-entry type-' + entry.type;
      div.innerHTML = '<span class="log-min">' + entry.minute + '\'</span><span class="log-text">' + entry.text + '</span>';
      logEl.appendChild(div);
    });

    $('subs-badge').textContent = engine.subsUsed + '/' + engine.maxSubs;
    $('subs-remaining').textContent = (engine.maxSubs - engine.subsUsed) + ' left';
    renderSubsLists();
  }

  function renderSubsLists() {
    if (!engine) return;
    var onPitchEl = $('sub-onpitch-list'), benchEl = $('sub-bench-list');
    onPitchEl.innerHTML = ''; benchEl.innerHTML = '';
    var noSubsLeft = engine.subsUsed >= engine.maxSubs || engine.finished;

    engine.homeOnPitch.forEach(function (p) {
      var slot = engine.getSlotForPlayer(p, 'home');
      var row = document.createElement('div');
      row.className = 'sub-row' + (selectedSubOutId === p.id ? ' selected' : '') + (p.injured ? ' injured-badge-row' : '') + (noSubsLeft ? ' disabled' : '');
      row.innerHTML = '<div class="sub-row-left"><span class="pos-tag pos-' + p.pos + '">' + slot.label + '</span><span>' + p.name + (p.injured ? ' <strong>(INJ)</strong>' : '') + '</span></div><div class="sub-row-right"><span class="fit-pill ' + M.fitnessClass(p.fitness) + '">' + Math.round(p.fitness) + '%</span></div>';
      if (!noSubsLeft) row.addEventListener('click', function () { M.Audio.playClick(); selectedSubOutId = selectedSubOutId === p.id ? null : p.id; renderSubsLists(); });
      onPitchEl.appendChild(row);
    });

    engine.homeBench.forEach(function (p) {
      var row = document.createElement('div');
      var unavailable = noSubsLeft || p.injured || (p.injuredWeeks || 0) > 0 || !selectedSubOutId;
      row.className = 'sub-row' + (unavailable ? ' disabled' : '');
      row.innerHTML = '<div class="sub-row-left"><span class="pos-tag pos-' + p.pos + '">' + p.pos + '</span><span>' + p.name + ((p.injuredWeeks || 0) > 0 ? ' (Out)' : '') + '</span></div><div class="sub-row-right"><span class="fit-pill ' + M.fitnessClass(p.fitness) + '">' + Math.round(p.fitness) + '%</span></div>';
      if (!unavailable) row.addEventListener('click', function () { M.Audio.playClick(); var r = engine.makeSubstitution(selectedSubOutId, p.id); if (r.ok) { selectedSubOutId = null; renderMatchUI(); } });
      benchEl.appendChild(row);
    });
  }

  function renderTacticalLensBar() {
    var ov = state.tacticalOverlays || { lines: false, traps: false, runs: false };
    var allOn = !!(ov.lines && ov.traps && ov.runs);
    if ($('lens-all')) $('lens-all').classList.toggle('active', allOn);
    if ($('lens-lines')) $('lens-lines').classList.toggle('active', !!ov.lines);
    if ($('lens-traps')) $('lens-traps').classList.toggle('active', !!ov.traps);
    if ($('lens-runs')) $('lens-runs').classList.toggle('active', !!ov.runs);
    if (renderer) renderer.setOverlays(ov);
  }

  function toggleTacticalLens(key) {
    M.Audio.playClick();
    if (!state.tacticalOverlays) state.tacticalOverlays = { lines: false, traps: false, runs: false };
    var ov = state.tacticalOverlays;
    if (key === 'all') {
      var next = !(ov.lines && ov.traps && ov.runs);
      ov.lines = next; ov.traps = next; ov.runs = next;
    } else if (key === 'lines' || key === 'traps' || key === 'runs') {
      ov[key] = !ov[key];
    }
    saveState();
    renderTacticalLensBar();
  }

  function closeMobileMatchSheet() {
    var sb = $('match-sidebar');
    var bd = $('mobile-sheet-backdrop');
    if (sb) sb.classList.remove('mobile-sheet-open');
    if (bd) bd.hidden = true;
    document.querySelectorAll('.tab-btn').forEach(function (btn) { btn.classList.toggle('active', btn.dataset.tab === 'log'); });
    document.querySelectorAll('.tab-pane').forEach(function (pane) { pane.classList.toggle('active', pane.id === 'tab-log'); });
  }

  function switchSidebarTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(function (btn) { btn.classList.toggle('active', btn.dataset.tab === tabName); });
    document.querySelectorAll('.tab-pane').forEach(function (pane) { pane.classList.toggle('active', pane.id === 'tab-' + tabName); });

    // On mobile phones (<= 820px), open Strategy & Subs as a clean scrollable bottom-sheet popup
    var isPhone = window.matchMedia && window.matchMedia('(max-width: 820px)').matches;
    var sb = $('match-sidebar');
    var bd = $('mobile-sheet-backdrop');
    var titleEl = $('mobile-sheet-title');
    if (sb && bd) {
      var openSheet = isPhone && (tabName === 'tactics' || tabName === 'subs');
      sb.classList.toggle('mobile-sheet-open', openSheet);
      bd.hidden = !openSheet;
      if (titleEl) {
        titleEl.textContent = tabName === 'subs'
          ? ('Substitutions (' + (engine ? engine.subsUsed + '/' + engine.maxSubs : '0/5') + ')')
          : 'Live Strategy & Tactics';
      }
    }
  }

  function switchTacticsSubtab(subName) {
    ['sliders', 'shouts'].forEach(function (k) {
      var btn = $('btn-tsub-' + k);
      var pane = $('tsub-' + k);
      if (btn) btn.classList.toggle('active', k === subName);
      if (pane) {
        pane.classList.toggle('active', k === subName);
        pane.hidden = k !== subName;
      }
    });
  }

  function switchPrematchMobileTab(tabName) {
    var grid = $('prematch-grid');
    if (grid) grid.dataset.pmtab = tabName;
    document.querySelectorAll('.pm-tab-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.pmtab === tabName);
    });
  }

  /* ========================================================================
     SCREEN 3: POST-MATCH PROGRESSION, TACTICAL REVIEW TELEMETRY & CHEMISTRY
     ======================================================================== */
  function incrementPairwiseChemistry() {
    var links = M.FORMATION_LINKS[state.formation] || [];
    links.forEach(function (pair) {
      var pA = getStarterInSlot(pair[0]);
      var pB = getStarterInSlot(pair[1]);
      if (!pA || !pB) return;
      var k = M.chemKey(pA.id, pB.id);
      state.chemistry[k] = Math.min(10, (state.chemistry[k] || 0) + 1);
    });
  }

  function openPostMatch(shootoutResult) {
    clearTimeout(simTimer);
    if (renderer) renderer.stop();
    closeMobileMatchSheet();

    lastProgression = engine.computeProgression();
    incrementPairwiseChemistry();
    lastCupResultNote = '';
    lastMatchdayResults = [];

    var cupTie = getActiveUserCupTie();
    if (cupTie) {
      // Record Cup tie result
      var userIsHome = cupTie.home === M.USER_CLUB_ID;
      cupTie.homeGoals = userIsHome ? engine.score.home : engine.score.away;
      cupTie.awayGoals = userIsHome ? engine.score.away : engine.score.home;
      if (shootoutResult) {
        cupTie.penHome = userIsHome ? shootoutResult.penHome : shootoutResult.penAway;
        cupTie.penAway = userIsHome ? shootoutResult.penAway : shootoutResult.penHome;
        cupTie.winner = shootoutResult.winner === 'home' ? M.USER_CLUB_ID : engine.opponent.id;
      } else {
        cupTie.winner = engine.score.home > engine.score.away ? M.USER_CLUB_ID : engine.opponent.id;
      }
      var wasFinal = state.cup.roundIdx === 2;
      var cupRoundBefore = state.cup.roundIdx;
      advanceCupBracketAfterRound();
      if (cupTie.winner === M.USER_CLUB_ID) {
        var cupPrize = cupRoundBefore === 0 ? 120 : (cupRoundBefore === 1 ? 200 : 450);
        state.finances.transferBudget += cupPrize;
        state.finances.lastPayoutNote = 'Cup Prize Payout: +$' + cupPrize + 'k!';
        lastCupResultNote = wasFinal
          ? 'touchline-RPG CUP CHAMPIONS! (+60 Manager XP · +$' + cupPrize + 'k)'
          : 'Advanced in the touchline-RPG Cup! (+$' + cupPrize + 'k prize)';
        if (wasFinal) lastProgression.managerXpGained += 60;
      } else {
        lastCupResultNote = 'Eliminated from the touchline-RPG Cup.';
      }
    } else {
      // League matchday
      var mdObj = currentMatchdayObj();
      mdObj.fixtures.forEach(function (fx) {
        if (fx.home === M.USER_CLUB_ID || fx.away === M.USER_CLUB_ID) {
          fx.homeGoals = fx.home === M.USER_CLUB_ID ? engine.score.home : engine.score.away;
          fx.awayGoals = fx.away === M.USER_CLUB_ID ? engine.score.home : engine.score.away;
          fx.played = true;
        } else {
          var sim = M.simulateAIMatch(M.getClubById(fx.home), M.getClubById(fx.away));
          fx.homeGoals = sim.homeGoals; fx.awayGoals = sim.awayGoals; fx.played = true;
          lastMatchdayResults.push({ homeName: M.getClubById(fx.home).name, awayName: M.getClubById(fx.away).name, homeGoals: fx.homeGoals, awayGoals: fx.awayGoals });
        }
      });
    }

    var matchWon = shootoutResult ? (shootoutResult.winner === 'home') : (engine.score.home > engine.score.away);
    awardManagerXp(lastProgression.managerXpGained);
    var snapRatings = {};
    var ratingTotal = 0, ratingCount = 0;

    lastProgression.results.forEach(function (r) {
      var p = state.roster.find(function (x) { return x.id === r.id; });
      if (!p) return;
      if (!p.career) p.career = { apps: 0, minutes: 0, goals: 0, assists: 0, keyPasses: 0, tackles: 0, ratingSum: 0, avgRating: 0, formLast5: [], injuryHistory: [] };
      p.level = r.newLevel; p.xp = r.newXp; p.xpToNext = r.newXpToNext; p.fitness = Math.round(r.finalFitness);
      if (r.played) {
        p.benchedStreak = 0;
        p.morale = Math.min(100, (p.morale || 80) + 5 + (matchWon ? 4 : 0));
        p.career.apps += 1;
        p.career.minutes += r.minutes;
        p.career.goals += (r.goals || 0);
        p.career.assists += (r.assists || 0);
        p.career.tackles += (r.tackles || 0);
        p.career.keyPasses += (r.keyPasses || 0);
        if (p.pos === 'GK' || p.pos === 'DEF') {
          if (engine.score.away === 0 && r.minutes >= 60) p.career.cleanSheets = (p.career.cleanSheets || 0) + 1;
          p.career.goalsConceded = (p.career.goalsConceded || 0) + engine.score.away;
        }
        p.career.xgTotal = Number(((p.career.xgTotal || 0) + (r.goals ? Math.max(0.35, r.goals * 0.72) : 0.08)).toFixed(2));
        p.career.ratingSum += r.rating;
        p.career.avgRating = Number((p.career.ratingSum / p.career.apps).toFixed(2));

        // Update current-season stats alongside cumulative all-time career stats
        if (!p.seasonStats) p.seasonStats = M.createEmptySeasonStats();
        p.seasonStats.apps += 1;
        p.seasonStats.minutes += (r.minutes || 0);
        p.seasonStats.goals += (r.goals || 0);
        p.seasonStats.assists += (r.assists || 0);
        p.seasonStats.tackles += (r.tackles || 0);
        p.seasonStats.keyPasses += (r.keyPasses || 0);
        if (p.pos === 'GK' || p.pos === 'DEF') {
          if (engine.score.away === 0 && r.minutes >= 60) p.seasonStats.cleanSheets = (p.seasonStats.cleanSheets || 0) + 1;
          p.seasonStats.goalsConceded = (p.seasonStats.goalsConceded || 0) + engine.score.away;
        }
        p.seasonStats.xgTotal = Number(((p.seasonStats.xgTotal || 0) + (r.goals ? Math.max(0.35, r.goals * 0.72) : 0.08)).toFixed(2));
        p.seasonStats.ratingSum += r.rating;
        p.seasonStats.avgRating = Number((p.seasonStats.ratingSum / p.seasonStats.apps).toFixed(2));
        p.career.formLast5.push(r.rating);
        if (p.career.formLast5.length > 5) p.career.formLast5.shift();
        snapRatings[p.id] = { rating: r.rating, fit: Math.round(r.finalFitness), ovr: M.computePlayerOverall(p) };
        ratingTotal += r.rating; ratingCount += 1;
      } else if ((p.injuredWeeks || 0) === 0) {
        p.benchedStreak = (p.benchedStreak || 0) + 1;
        if (p.squadRole === 'Key Starter' && p.benchedStreak >= 3) {
          p.morale = Math.max(25, (p.morale || 80) - 10);
        }
      }
      if (r.injuredWeeks > 0 && r.played) {
        p.injuredWeeks = r.injuredWeeks; p.starter = false; p.slotIndex = -1;
        p.career.injuryHistory.push({ week: state.matchdayIdx + 1, type: r.injuredWeeks >= 2 ? 'Hamstring Strain (' + r.injuredWeeks + 'w)' : 'Impact Knock (1w)' });
      }
    });

    // Record Phase 8C Analytics Snapshot
    var tblSnap = M.computeLeagueTable(state.schedule);
    var uPos = tblSnap.findIndex(function (x) { return x.isUser; });
    var tPoss = engine.stats.possTicks.home + engine.stats.possTicks.away;
    var avgSqFit = Math.round(state.roster.reduce(function (s, x) { return s + x.fitness; }, 0) / state.roster.length);
    state.analytics = state.analytics || [];
    state.analytics.push({
      season: state.season,
      matchday: state.matchdayIdx + 1,
      oppName: engine.opponent ? engine.opponent.name : '',
      formation: state.formation,
      points: tblSnap[uPos] ? tblSnap[uPos].pts : 0,
      leaguePos: uPos + 1,
      xGFor: Number(engine.stats.xg.home.toFixed(2)),
      xGAgainst: Number(engine.stats.xg.away.toFixed(2)),
      goalsFor: engine.score.home,
      goalsAgainst: engine.score.away,
      possession: Math.round((engine.stats.possTicks.home / tPoss) * 100),
      pressing: state.tactics.pressing,
      squadAvgFitness: avgSqFit,
      avgTeamRating: ratingCount ? Number((ratingTotal / ratingCount).toFixed(2)) : 6.5,
      playerRatings: snapRatings
    });

    saveState();
    updateTopbar();

    var won = shootoutResult ? (shootoutResult.winner === 'home') : (engine.score.home > engine.score.away);
    var drew = !shootoutResult && engine.score.home === engine.score.away;
    var seasonComplete = !cupTie && state.matchdayIdx >= 9;

    $('post-result-tag').textContent = cupTie
      ? ('touchline-RPG CUP · ' + (won ? 'ADVANCE' : 'ELIMINATED'))
      : (seasonComplete ? 'SEASON ' + state.season + ' COMPLETE' : (won ? 'VICTORY' : drew ? 'DRAW' : 'DEFEAT'));
    $('post-score').textContent = engine.score.home + ' — ' + engine.score.away +
      (shootoutResult ? ' (' + shootoutResult.penHome + '–' + shootoutResult.penAway + 'p)' : '');
    $('post-home-name').textContent = M.CLUBS[0].name;
    $('post-away-name').textContent = engine.opponent.name;
    $('post-home-crest').innerHTML = M.renderClubCrest(M.CLUBS[0], 32);
    $('post-away-crest').innerHTML = M.renderClubCrest(engine.opponent, 32);

    $('post-narrative').textContent = lastCupResultNote ||
      ('Completed in ' + engine.weather.name + ' conditions with ' + engine.stats.setPieces.home + ' set-piece routine(s). Earned +' + lastProgression.managerXpGained + ' Manager XP.');

    var totalPoss = engine.stats.possTicks.home + engine.stats.possTicks.away;
    var homePoss = Math.round((engine.stats.possTicks.home / totalPoss) * 100);
    $('post-summary-metrics').innerHTML =
      '<div class="summary-chip">Possession <strong>' + homePoss + '%</strong></div>' +
      '<div class="summary-chip">Shots <strong>' + engine.stats.shots.home + ' – ' + engine.stats.shots.away + '</strong></div>' +
      '<div class="summary-chip">xG <strong>' + engine.stats.xg.home.toFixed(2) + ' – ' + engine.stats.xg.away.toFixed(2) + '</strong></div>' +
      '<div class="summary-chip">Manager XP <strong>+' + lastProgression.managerXpGained + '</strong></div>';

    $('other-results-list').innerHTML = lastMatchdayResults.length
      ? lastMatchdayResults.map(function (m) { return '<span class="other-result-pill">' + m.homeName + ' ' + m.homeGoals + ' – ' + m.awayGoals + ' ' + m.awayName + '</span>'; }).join('')
      : '<span class="other-result-pill">Cup Bracket Updated</span>';

    $('post-league-md').textContent = cupTie ? 'Cup Round' : ('MD ' + (state.matchdayIdx + 1) + '/10');
    renderLeagueTable($('postmatch-league-table'));

    if (lastProgression.motm) {
      $('post-motm').textContent = 'Player of the Match: ' + lastProgression.motm.name + ' (' + lastProgression.motm.rating.toFixed(1) + ')';
    }

    $('btn-next-matchday').textContent = seasonComplete
      ? 'Enter Pre-Season Squad Window →'
      : 'Continue & Run Recovery Tick →';

    switchPostTab('progression');
    renderProgressionCards();
    showScreen('postmatch');
  }

  function switchPostTab(tabName) {
    $('btn-ptab-progression').classList.toggle('active', tabName === 'progression');
    $('btn-ptab-telemetry').classList.toggle('active', tabName === 'telemetry');
    $('post-pane-progression').hidden = tabName !== 'progression';
    $('post-pane-telemetry').hidden = tabName !== 'telemetry';
    $('post-section-title').textContent = tabName === 'telemetry' ? 'Tactical Review Telemetry' : 'Post-Match XP & RPG Progression';
    if (tabName === 'telemetry' && engine) {
      M.renderPassingNetwork($('canvas-pass-network'), engine);
      M.renderXgStepChart($('canvas-xg-chart'), engine.telemetry.xgTimeline, engine.opponent.name);
    }
  }

  function applyLevelUpChoice(playerId, choiceIdx) {
    var entry = lastProgression.results.find(function (r) { return r.id === playerId; });
    var player = state.roster.find(function (p) { return p.id === playerId; });
    if (!entry || !player || entry.choicePicked) return;
    var choice = entry.choices[choiceIdx];
    if (!choice) return;
    M.Audio.playClick();
    if (choice.kind === 'attr') {
      player[choice.attr] = Math.min(99, (player[choice.attr] || 60) + 1);
      entry.choicePicked = choice.label;
    } else if (choice.kind === 'trait') {
      player.traits = player.traits || [];
      if (player.traits.indexOf(choice.traitId) === -1) player.traits.push(choice.traitId);
      entry.choicePicked = 'Unlocked ' + M.TRAITS[choice.traitId].name;
    }
    saveState();
    renderProgressionCards();
  }

  function renderProgressionCards() {
    var grid = $('progression-grid');
    grid.innerHTML = '';
    lastProgression.results
      .filter(function (r) { return r.played; })
      .sort(function (a, b) { return (b.leveledUp !== a.leveledUp) ? (b.leveledUp ? 1 : -1) : (b.rating - a.rating); })
      .forEach(function (r) {
        var card = document.createElement('div');
        card.className = 'prog-card' + (r.leveledUp ? ' leveled-up' : '');
        var pct = Math.min(100, Math.round((r.newXp / r.newXpToNext) * 100));
        var contrib = r.minutes + '\' played' + (r.goals ? ' · ' + r.goals + 'G' : '') + (r.assists ? ' · ' + r.assists + 'A' : '');
        var bottomHtml = '';
        if (r.leveledUp && !r.choicePicked) {
          bottomHtml = '<div class="levelup-prompt">LEVEL UP → L' + r.newLevel + '! Choose an upgrade:</div><div class="choice-grid">';
          r.choices.forEach(function (ch, idx) {
            bottomHtml += '<button class="choice-btn ' + (ch.kind === 'trait' ? 'choice-trait' : '') + '" data-pid="' + r.id + '" data-cidx="' + idx + '"><span class="choice-title">' + ch.label + '</span><span class="choice-desc">' + ch.desc + '</span></button>';
          });
          bottomHtml += '</div>';
        } else {
          bottomHtml = '<div class="attr-deltas">' +
            (r.choicePicked ? '<span class="delta-chip">✓ ' + r.choicePicked + '</span>' : '<span class="prog-meta">Banked +' + r.xpGained + ' XP toward L' + (r.newLevel + 1) + '</span>') +
            (r.injuredWeeks > 0 ? '<span class="injury-chip">Injured (' + r.injuredWeeks + 'w)</span>' : '') + '</div>';
        }
        card.innerHTML =
          '<div class="prog-top"><span class="prog-name"><span class="pos-tag pos-' + r.pos + '">' + r.pos + '</span> ' + r.name + '</span><span class="prog-rating">' + r.rating.toFixed(1) + '</span></div>' +
          '<div class="prog-meta">' + contrib + ' · End Fit ' + Math.round(r.finalFitness) + '%</div>' +
          '<div class="xp-bar-row"><span>Lvl ' + r.newLevel + ' (+' + r.xpGained + ' XP)</span><span>' + r.newXp + ' / ' + r.newXpToNext + '</span></div>' +
          '<div class="xp-track"><div class="xp-fill" style="width:' + pct + '%"></div></div>' + bottomHtml;
        grid.appendChild(card);
      });
    grid.querySelectorAll('.choice-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { applyLevelUpChoice(btn.dataset.pid, Number(btn.dataset.cidx)); });
    });
  }

  /* ========================================================================
     SCREEN 4: PRE-SEASON SQUAD WINDOW
     ======================================================================== */
  function getUserCupResultLabel() {
    if (!state.cup) return '—';
    if (state.cup.champion === M.USER_CLUB_ID) return 'Champions';
    if (state.cup.final && (state.cup.final.home === M.USER_CLUB_ID || state.cup.final.away === M.USER_CLUB_ID)) return 'Runners-Up';
    var inSf = (state.cup.sf || []).some(function (t) { return t.home === M.USER_CLUB_ID || t.away === M.USER_CLUB_ID; });
    return inSf ? 'Semi-Final' : 'Quarter-Final';
  }

  function enterPreSeasonWindow() {
    var table = M.computeLeagueTable(state.schedule);
    var posIdx = table.findIndex(function (r) { return r.isUser; });
    var userRow = table[posIdx] || { pts: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 };
    var prizeMgrXp = posIdx === 0 ? 120 : posIdx === 1 ? 85 : posIdx === 2 ? 60 : 40;
    var prizeSquadXp = posIdx === 0 ? 35 : posIdx === 1 ? 25 : 15;
    var leaguePrizeMoney = posIdx === 0 ? 600 : posIdx === 1 ? 420 : posIdx === 2 ? 300 : 180;
    state.finances.transferBudget += leaguePrizeMoney;
    state.finances.lastPayoutNote = 'End-of-Season League Prize (' + ordinal(posIdx + 1) + '): +$' + leaguePrizeMoney + 'k!';
    awardManagerXp(prizeMgrXp);

    // Phase 13A: Compute League-Wide End-of-Season Awards
    var awards = M.computeSeasonAwards({
      season: state.season,
      roster: state.roster,
      schedule: state.schedule,
      clubDNA: state.clubDNA,
      cup: state.cup
    });

    // Reward winning user players (+50 XP, +10 morale, permanent AwardWinner badge)
    var userAwardWinners = [];
    function grantUserAward(playerObj, awardLabel) {
      if (!playerObj || !playerObj.isUser) return;
      var rp = state.roster.find(function (x) { return x.id === playerObj.id; });
      if (!rp) return;
      var badge = 'S' + state.season + ' ' + awardLabel;
      if (!Array.isArray(rp.awards)) rp.awards = [];
      if (rp.awards.indexOf(badge) === -1) rp.awards.push(badge);
      rp.xp += 50;
      while (rp.xp >= rp.xpToNext) { rp.xp -= rp.xpToNext; rp.level += 1; rp.xpToNext = Math.round(rp.xpToNext * 1.18); }
      rp.morale = Math.min(100, (rp.morale || 80) + 10);
      userAwardWinners.push(rp.name + ' (' + awardLabel + ')');
    }
    grantUserAward(awards.goldenBoot, 'Golden Boot');
    grantUserAward(awards.playmaker, 'Playmaker');
    grantUserAward(awards.goldenGlove, 'Golden Glove');
    (awards.teamOfSeason || []).forEach(function (tPlayer) {
      grantUserAward(tPlayer, 'Team of the Season');
    });

    // Squad prize XP
    state.roster.forEach(function (p) {
      p.xp += prizeSquadXp;
      while (p.xp >= p.xpToNext) { p.xp -= p.xpToNext; p.level += 1; p.xpToNext = Math.round(p.xpToNext * 1.18); }
    });

    // Phase 13B: Persist Hall of Fame Trophy Cabinet, Season Ledger & Legends Induction
    if (!state.hallOfFame) state.hallOfFame = M.createInitialHallOfFame();
    var hof = state.hallOfFame;
    if (posIdx === 0 && hof.trophies.leagueTitles.indexOf(state.season) === -1) hof.trophies.leagueTitles.push(state.season);
    if (state.cup && state.cup.champion === M.USER_CLUB_ID && hof.trophies.cupTitles.indexOf(state.season) === -1) hof.trophies.cupTitles.push(state.season);
    if (awards.managerOfSeason && awards.managerOfSeason.isUser && hof.trophies.managerAwards.indexOf(state.season) === -1) hof.trophies.managerAwards.push(state.season);

    var topUserScorer = state.roster.slice().sort(function (a, b) { return ((b.seasonStats && b.seasonStats.goals) || 0) - ((a.seasonStats && a.seasonStats.goals) || 0); })[0];
    var topScorerStr = topUserScorer ? (topUserScorer.name + ' (' + ((topUserScorer.seasonStats && topUserScorer.seasonStats.goals) || 0) + 'G)') : '—';
    if (!hof.seasonLedger.some(function (row) { return row.season === state.season; })) {
      hof.seasonLedger.push({
        season: state.season,
        finish: posIdx + 1,
        pts: userRow.pts,
        record: userRow.w + '-' + userRow.d + '-' + userRow.l,
        gfGa: userRow.gf + '/' + userRow.ga,
        cupResult: getUserCupResultLabel(),
        topScorer: topScorerStr
      });

      // Archive full multi-season record (final 6-club table, awards, cup champion, and per-player season stats)
      if (!Array.isArray(hof.seasonArchives)) hof.seasonArchives = [];
      if (!hof.allTimeRecords) hof.allTimeRecords = { matches: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, bestPts: 0, bestPtsSeason: null };
      var atr = hof.allTimeRecords;
      atr.matches += (userRow.mp || 10);
      atr.wins += (userRow.w || 0);
      atr.draws += (userRow.d || 0);
      atr.losses += (userRow.l || 0);
      atr.gf += (userRow.gf || 0);
      atr.ga += (userRow.ga || 0);
      if ((userRow.pts || 0) > (atr.bestPts || 0)) {
        atr.bestPts = userRow.pts || 0;
        atr.bestPtsSeason = state.season;
      }

      var cupChampClub = (state.cup && state.cup.champion) ? M.getClubById(state.cup.champion) : null;
      var squadSeasonSnap = state.roster.map(function (p) {
        var ss = p.seasonStats || M.createEmptySeasonStats();
        return {
          id: p.id, name: p.name, pos: p.pos,
          level: p.level || 1, ovr: M.computePlayerOverall(p), age: p.age || 24,
          apps: ss.apps || 0, minutes: ss.minutes || 0,
          goals: ss.goals || 0, assists: ss.assists || 0,
          tackles: ss.tackles || 0, keyPasses: ss.keyPasses || 0,
          cleanSheets: ss.cleanSheets || 0, goalsConceded: ss.goalsConceded || 0,
          avgRating: ss.avgRating || 0
        };
      }).sort(function (a, b) { return b.avgRating - a.avgRating || b.goals - a.goals; });

      hof.seasonArchives.push({
        season: state.season,
        table: table.map(function (r) { return Object.assign({}, r); }),
        cupResult: getUserCupResultLabel(),
        cupChampionName: cupChampClub ? cupChampClub.name : getUserCupResultLabel(),
        awards: awards,
        playerStats: squadSeasonSnap
      });

      // Record per-season log on every player's permanent seasonHistory
      state.roster.forEach(function (p) {
        if (!Array.isArray(p.seasonHistory)) p.seasonHistory = [];
        var ss = p.seasonStats || {};
        if ((ss.apps || 0) > 0 && !p.seasonHistory.some(function (h) { return h.season === state.season; })) {
          p.seasonHistory.push({
            season: state.season,
            apps: ss.apps || 0,
            minutes: ss.minutes || 0,
            goals: ss.goals || 0,
            assists: ss.assists || 0,
            avgRating: ss.avgRating || 0
          });
        }
      });
    }
    state.roster.forEach(function (p) {
      M.checkLegendInduction(hof, p, 'milestone', state.season);
    });

    state.preseason = {
      championName: table[0].name, userPos: posIdx + 1, userPts: userRow.pts,
      prizeMgrXp: prizeMgrXp, prizeSquadXp: prizeSquadXp, movesLeft: 2,
      awards: awards,
      userAwardWinners: userAwardWinners,
      candidates: M.generatePreseasonCandidates(state.season + 1, state.manager.perks)
    };
    selectedCandidateId = null;
    saveState();
    renderPreSeason();
    showScreen('preseason');
    openSeasonAwardsModal(awards, userAwardWinners);
  }

  function openSeasonAwardsModal(awards, userWinners) {
    if (!awards) return;
    $('awards-season-eyebrow').textContent = 'Season ' + awards.season + ' · Official League Honors';
    function winnerCard(title, winner, statLine, isUser) {
      return '<div class="award-card' + (isUser ? ' is-user' : '') + '">' +
        '<span class="award-card-eyebrow">★ ' + title + '</span>' +
        '<span class="award-winner-name">' + (winner ? winner.name || winner.clubName : '—') + '</span>' +
        '<span class="award-winner-meta">' + (winner ? (winner.clubName + ' · ' + statLine) : '') + '</span>' +
        '</div>';
    }
    var gb = awards.goldenBoot, pm = awards.playmaker, gg = awards.goldenGlove, mg = awards.managerOfSeason;
    $('awards-major-grid').innerHTML =
      winnerCard('Golden Boot', gb, gb ? (gb.goals + ' Goals · ' + gb.minutes + '\' played') : '', gb && gb.isUser) +
      winnerCard('Playmaker Award', pm, pm ? (pm.assists + ' Assists · ' + pm.keyPasses + ' Key Passes') : '', pm && pm.isUser) +
      winnerCard('Golden Glove', gg, gg ? (gg.cleanSheets + ' Clean Sheets · ' + gg.goalsConceded + ' GA') : '', gg && gg.isUser) +
      winnerCard('Manager of the Season', mg ? { name: mg.isUser ? 'You (' + mg.clubName + ')' : mg.clubName + ' Boss', clubName: mg.clubName } : null,
        mg ? (mg.pts + ' pts · GD ' + (mg.gd >= 0 ? '+' : '') + mg.gd + ' · Score ' + mg.score) : '', mg && mg.isUser);

    $('awards-tots-grid').innerHTML = (awards.teamOfSeason || []).map(function (p) {
      return '<div class="tots-chip' + (p.isUser ? ' is-user' : '') + '">' +
        '<span><span class="pos-tag pos-' + p.pos + '">' + p.pos + '</span> ' + p.name + '</span>' +
        '<strong>' + p.avgRating.toFixed(1) + '</strong></div>';
    }).join('');

    var noteEl = $('awards-bonus-note');
    noteEl.textContent = (userWinners && userWinners.length)
      ? ('Club Honors Bonus (+50 XP, +10 Morale & permanent Profile Badge): ' + userWinners.join(', ') + '.')
      : 'Season archived to the Club Hall of Fame! Review your Trophy Room inside the Manager modal.';

    $('season-awards-modal').hidden = false;
  }

  function closeSeasonAwardsModal() {
    $('season-awards-modal').hidden = true;
  }

  function renderPreSeason() {
    updateTopbar();
    var ps = state.preseason;
    if (!ps) return;
    $('preseason-tag').textContent = 'END OF SEASON ' + state.season + ' · PRE-SEASON WINDOW';
    $('preseason-champion').textContent = 'League Champion: ' + ps.championName;
    $('preseason-summary').textContent =
      'Alderbrook FC finished ' + ordinal(ps.userPos) + ' (' + ps.userPts + ' pts). Awarded +' + ps.prizeMgrXp +
      ' Manager Prize XP & +' + ps.prizeSquadXp + ' Squad XP! Promote up to 2 youth prospects or sign free agents before Season ' + (state.season + 1) + '.';
    $('preseason-moves-chip').textContent = 'Moves Remaining: ' + ps.movesLeft + ' / 2';
    $('btn-start-next-season').textContent = 'Begin Season ' + (state.season + 1) + ' →';
    var awBanner = $('preseason-awards-banner');
    if (awBanner && ps.awards) {
      awBanner.hidden = false;
      var a = ps.awards;
      awBanner.innerHTML =
        '<span class="award-pill">★ Golden Boot: ' + (a.goldenBoot ? a.goldenBoot.name + ' (' + a.goldenBoot.goals + 'G)' : '—') + '</span>' +
        '<span class="award-pill">★ Playmaker: ' + (a.playmaker ? a.playmaker.name + ' (' + a.playmaker.assists + 'A)' : '—') + '</span>' +
        '<span class="award-pill">★ Golden Glove: ' + (a.goldenGlove ? a.goldenGlove.name + ' (' + a.goldenGlove.cleanSheets + ' CS)' : '—') + '</span>' +
        '<span class="award-pill">★ Manager: ' + (a.managerOfSeason ? a.managerOfSeason.clubName : '—') + '</span>';
    }

    var candEl = $('preseason-candidates');
    candEl.innerHTML = '';
    ps.candidates.forEach(function (c) {
      var card = document.createElement('div');
      card.className = 'cand-card' + (selectedCandidateId === c.id ? ' selected' : '') + (c.signed ? ' signed' : '');
      var kindTag = c.candidateKind === 'youth' ? 'Youth Prospect' : 'Free Agent';
      var traitsHtml = (c.traits || []).map(function (tid) { return M.TRAITS[tid] ? '<span class="trait-chip">' + M.TRAITS[tid].short + '</span>' : ''; }).join(' ');
      card.innerHTML =
        '<div class="prog-top"><span class="prog-name"><span class="pos-tag pos-' + c.pos + '">' + c.pos + '</span> ' + c.name + '</span><span class="lvl-pill">L' + c.level + '</span></div>' +
        '<div class="player-subline"><span class="player-role">' + kindTag + ' · ' + c.role + '</span> ' + traitsHtml + '</div>' +
        '<div class="cand-stats"><span>PAC ' + c.pace + '</span><span>PAS ' + c.passing + '</span><span>DEF ' + c.defending + '</span><span>FIN ' + c.finishing + '</span><span>STA ' + c.stamina + '</span><span>CMP ' + c.composure + '</span></div>' +
        (c.signed ? '<div style="margin-top:6px"><span class="delta-chip">✓ Signed</span></div>' : '');
      if (!c.signed && ps.movesLeft > 0) card.addEventListener('click', function () { M.Audio.playClick(); selectedCandidateId = selectedCandidateId === c.id ? null : c.id; renderPreSeason(); });
      candEl.appendChild(card);
    });

    var rosEl = $('preseason-roster-list');
    rosEl.innerHTML = '';
    state.roster.forEach(function (p) {
      var row = document.createElement('div');
      var disabled = !selectedCandidateId || ps.movesLeft <= 0;
      row.className = 'sub-row' + (disabled ? ' disabled' : '');
      row.innerHTML = '<div class="sub-row-left"><span class="pos-tag pos-' + p.pos + '">' + p.pos + '</span><span>#' + p.number + ' ' + p.name + ' (L' + p.level + ')</span></div><div class="sub-row-right"><span class="player-role">' + (disabled ? p.role : 'Click to swap out') + '</span></div>';
      if (!disabled) row.addEventListener('click', function () { swapPreSeasonPlayer(selectedCandidateId, p.id); });
      rosEl.appendChild(row);
    });
  }

  function swapPreSeasonPlayer(candId, outPlayerId) {
    var ps = state.preseason;
    if (!ps || ps.movesLeft <= 0) return;
    var cand = ps.candidates.find(function (c) { return c.id === candId && !c.signed; });
    var outIdx = state.roster.findIndex(function (p) { return p.id === outPlayerId; });
    if (!cand || outIdx === -1) return;
    M.Audio.playClick();
    var outP = state.roster[outIdx];
    if (!state.hallOfFame) state.hallOfFame = M.createInitialHallOfFame();
    M.checkLegendInduction(state.hallOfFame, outP, 'departed', state.season);
    var newPlayer = Object.assign({}, cand, { id: 'p_s' + (state.season + 1) + '_' + Math.floor(Math.random() * 10000), starter: outP.starter, slotIndex: outP.slotIndex, regStatus: outP.regStatus || 'reserve' });
    delete newPlayer.candidateKind; delete newPlayer.signed;
    state.roster[outIdx] = newPlayer;
    cand.signed = true; ps.movesLeft -= 1; selectedCandidateId = null;
    saveState();
    renderPreSeason();
  }

  function startNextSeasonFromPreSeason() {
    M.Audio.playClick();
    state.season += 1;
    state.matchdayIdx = 0;
    state.schedule = M.generateSchedule();
    state.cup = M.createCupBracket();
    state.cupPending = false;
    state.currentWeather = M.pickMatchWeather(state.season * 17);
    state.preseason = null;
    // Return expired half-season loans at start of new season & refresh market
    state.roster = state.roster.filter(function (p) { return p.contractType !== 'Loan'; });
    state.transferMarket = M.generateTransferMarket(state.season, 'pre');
    // Phase 10B: Between-Window Rival ClubDNA Evolution (Pre-Season)
    if (!state.clubDNA) state.clubDNA = M.createInitialClubDNA();
    M.evolveRivalClubsForWindow(state.clubDNA, state.season, 'Pre-Season S' + state.season);
    state.scoutReports = Math.min(6, (state.scoutReports || 0) + (hasManagerPerk('opp-report') ? 3 : 2));
    state.roster.forEach(function (p) {
      p.fitness = 96; p.injuredWeeks = 0; p.benchedStreak = 0;
      if (typeof p.age === 'number') { p.age += 1; p.isYouth = p.age <= 21; }
      if (p.career) p.career.seasonsPlayed = (p.career.seasonsPlayed || 1) + 1;
      // Reset per-season stats for the new campaign while preserving all-time career & seasonHistory
      p.seasonStats = M.createEmptySeasonStats();
    });
    autoPickBestXI();
    saveState();
    if (state.appMode === 'rpg') {
      renderRpgHub();
      showScreen('rpg-hub');
    } else {
      renderPrematch();
      showScreen('prematch');
    }
  }

  function proceedToNextMatchday() {
    M.Audio.playClick();
    var wasCup = engine && engine.isCupMatch;

    if (!wasCup && state.matchdayIdx >= 9) {
      enterPreSeasonWindow();
      return;
    }

    // Phase 10A Recovery tick: Reserves +28%, Unused Matchday Bench +12%, Played +14..20%
    var playedMap = {};
    if (lastProgression) lastProgression.results.forEach(function (r) { playedMap[r.id] = r.played; });
    var cryoBonus = hasManagerPerk('cryo-recovery') ? 6 : 0;
    state.roster.forEach(function (p) {
      if ((p.injuredWeeks || 0) > 0) {
        p.injuredWeeks = Math.max(0, p.injuredWeeks - 1);
        p.fitness = Math.min(88, p.fitness + 18 + cryoBonus);
      } else if (!playedMap[p.id]) {
        var restGain = p.regStatus === 'bench' ? 12 : 28;
        p.fitness = Math.min(100, p.fitness + restGain + cryoBonus);
      } else {
        p.fitness = Math.min(100, p.fitness + Math.round(14 + (p.stamina / 100) * 6) + cryoBonus);
      }
    });

    if (!wasCup) {
      if (Array.isArray(state.worldPlayers) && M.simulateWorldMatchdayStats) {
        M.simulateWorldMatchdayStats(state.worldPlayers, state.season, state.matchdayIdx);
      }
      state.matchdayIdx += 1;
      // Refresh Scout Reports each matchday (2 base, 3 with Detailed Opposition Report)
      state.scoutReports = Math.min(6, (state.scoutReports || 0) + (hasManagerPerk('opp-report') ? 3 : 2));
      // Mid-Season Sponsor Tranche, Transfer Window & Rival ClubDNA Evolution after MD 5 (idx 5)
      if (state.matchdayIdx === 5) {
        state.finances.transferBudget += 350;
        state.finances.lastPayoutNote = 'Mid-Season Sponsor Tranche: +$350k! Mid-Season Transfer Window is now OPEN.';
        state.transferMarket = M.generateTransferMarket(state.season, 'mid');
        if (!state.clubDNA) state.clubDNA = M.createInitialClubDNA();
        M.evolveRivalClubsForWindow(state.clubDNA, state.season, 'Mid-Season Window');
      }
      // Trigger Cup rounds after MD 3 (idx 3), MD 6 (idx 6), MD 9 (idx 9)
      var cupTriggers = { 3: 0, 6: 1, 9: 2 };
      if (cupTriggers[state.matchdayIdx] !== undefined && state.cup && state.cup.roundIdx === cupTriggers[state.matchdayIdx]) {
        state.cupPending = true;
        if (!getActiveUserCupTie()) {
          // User already eliminated — auto-resolve AI cup round
          advanceCupBracketAfterRound();
        }
      }
    }

    state.currentWeather = M.pickMatchWeather(state.season * 23 + state.matchdayIdx * 7 + (state.cupPending ? 3 : 0));

    var healthyStarters = state.roster.filter(function (p) { return p.starter && (p.injuredWeeks || 0) === 0; }).length;
    if (healthyStarters < 11) autoPickBestXI();
    else saveState();

    selectedSlotIdx = null; selectedRosterId = null;
    if (state.appMode === 'autopilot') {
      renderAutopilotHub();
      showScreen('autopilot');
    } else if (state.appMode === 'rpg') {
      renderRpgHub();
      showScreen('rpg-hub');
    } else {
      renderPrematch();
      showScreen('prematch');
    }
  }

  /* ========================================================================
     EVENT WIRING
     ======================================================================== */
  function bindEvents() {
    document.querySelectorAll('.form-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { changeFormation(btn.dataset.formation); });
    });

    document.querySelectorAll('.filter-pill').forEach(function (btn) {
      btn.addEventListener('click', function () {
        M.Audio.playClick();
        activeRosterFilter = btn.dataset.rfilter || 'all';
        document.querySelectorAll('.filter-pill').forEach(function (b) { b.classList.toggle('active', b === btn); });
        renderRosterTable();
      });
    });

    [['slider-mentality', 'mentality'], ['slider-pressing', 'pressing'], ['slider-tempo', 'tempo'], ['slider-line', 'defensiveLine']].forEach(function (pair) {
      $(pair[0]).addEventListener('input', function (e) { state.tactics[pair[1]] = Number(e.target.value); updatePrematchSliderLabels(); saveState(); });
    });
    [['live-mentality', 'mentality'], ['live-pressing', 'pressing'], ['live-tempo', 'tempo'], ['live-line', 'defensiveLine']].forEach(function (pair) {
      $(pair[0]).addEventListener('input', function (e) { state.tactics[pair[1]] = Number(e.target.value); if (engine) engine.updateHomeTactics(state.tactics); updateLiveSliderLabels(); saveState(); });
    });

    $('select-setpiece-routine').addEventListener('change', function (e) {
      state.setPiece.routine = e.target.value;
      renderSetPieceControls();
      saveState();
    });
    $('select-setpiece-taker').addEventListener('change', function (e) {
      state.setPiece.takerId = e.target.value;
      saveState();
    });
    $('select-buildup-focus').addEventListener('change', function (e) {
      state.strategy.buildUpFocus = e.target.value;
      updatePrematchSliderLabels();
      saveState();
    });
    $('select-press-trigger').addEventListener('change', function (e) {
      state.strategy.pressingTrigger = e.target.value;
      updatePrematchSliderLabels();
      saveState();
    });
    $('select-marking-style').addEventListener('change', function (e) {
      state.strategy.markingStyle = e.target.value;
      updatePrematchSliderLabels();
      saveState();
    });

    $('btn-save-custom-slot').addEventListener('click', saveCurrentToCustomSlot);
    $('btn-mode-touchline').addEventListener('click', function () { M.Audio.playClick(); state.matchMode = 'touchline'; saveState(); renderMatchModeUI(); });
    $('btn-mode-director').addEventListener('click', function () { M.Audio.playClick(); state.matchMode = 'director'; saveState(); renderMatchModeUI(); });
    $('plan-protect-lead').addEventListener('change', function (e) { state.matchPlans.protectLead = e.target.checked; saveState(); });
    $('plan-chase-late').addEventListener('change', function (e) { state.matchPlans.chaseLate = e.target.checked; saveState(); });
    $('plan-auto-sub').addEventListener('change', function (e) { state.matchPlans.autoSubFatigue = e.target.checked; saveState(); });
    $('btn-sim-5').addEventListener('click', function () { simNextMatchdays(5); });
    $('btn-sim-window').addEventListener('click', simToNextWindow);
    $('btn-close-batch-digest').addEventListener('click', closeBatchDigestModal);
    $('btn-batch-continue').addEventListener('click', closeBatchDigestModal);
    $('batch-digest-modal').addEventListener('click', function (e) { if (e.target === $('batch-digest-modal')) closeBatchDigestModal(); });

    $('btn-close-profile').addEventListener('click', function () { $('player-profile-modal').hidden = true; });
    $('player-profile-modal').addEventListener('click', function (e) { if (e.target === $('player-profile-modal')) $('player-profile-modal').hidden = true; });

    $('btn-open-analytics').addEventListener('click', openAnalyticsModal);
    $('btn-close-analytics').addEventListener('click', function () { $('analytics-modal').hidden = true; });
    $('analytics-modal').addEventListener('click', function (e) { if (e.target === $('analytics-modal')) $('analytics-modal').hidden = true; });
    if ($('btn-antab-summary')) $('btn-antab-summary').addEventListener('click', function () { M.Audio.playClick(); switchAnalyticsTab('summary'); });
    if ($('btn-antab-history')) $('btn-antab-history').addEventListener('click', function () { M.Audio.playClick(); switchAnalyticsTab('history'); });
    if ($('btn-antab-plots')) $('btn-antab-plots').addEventListener('click', function () { M.Audio.playClick(); switchAnalyticsTab('plots'); });
    if ($('hist-player-sort')) $('hist-player-sort').addEventListener('change', renderPastSeasonsArchive);
    document.querySelectorAll('#hist-pos-filters .filter-pill').forEach(function (btn) {
      btn.addEventListener('click', function () {
        M.Audio.playClick();
        activeHistPos = btn.dataset.hpos || 'ALL';
        document.querySelectorAll('#hist-pos-filters .filter-pill').forEach(function (b) { b.classList.toggle('active', b === btn); });
        renderPastSeasonsArchive();
      });
    });
    if ($('btn-an-apply-plan')) {
      $('btn-an-apply-plan').addEventListener('click', function () {
        applyCounterTactic();
        $('analytics-modal').hidden = true;
      });
    }
    ['an-season-filter', 'an-chart-type', 'an-scope', 'an-x-axis', 'an-y-axis'].forEach(function (id) {
      $(id).addEventListener('change', renderAnalyticsUI);
    });
    $('analytics-canvas').addEventListener('mousemove', function (e) {
      var rect = $('analytics-canvas').getBoundingClientRect();
      var mx = e.clientX - rect.left, my = e.clientY - rect.top;
      var best = null, bestD = 18;
      analyticsHitPoints.forEach(function (pt) {
        var d = Math.hypot(mx - pt.px, my - pt.py);
        if (d < bestD) { bestD = d; best = pt; }
      });
      var tip = $('analytics-tooltip');
      if (best) {
        tip.hidden = false;
        tip.style.left = best.px + 'px';
        tip.style.top = best.py + 'px';
        tip.textContent = best.label;
      } else {
        tip.hidden = true;
      }
    });
    $('analytics-canvas').addEventListener('mouseleave', function () { $('analytics-tooltip').hidden = true; });

    // League / Cup sidebar tabs
    $('btn-ltab-league').addEventListener('click', function () {
      $('btn-ltab-league').classList.add('active');
      $('btn-ltab-cup').classList.remove('active');
      $('prematch-league-pane').hidden = false;
      $('prematch-cup-pane').hidden = true;
      $('league-card-eyebrow').textContent = '6-Club Double Round-Robin';
      $('league-card-title').textContent = 'League Table';
    });
    $('btn-ltab-cup').addEventListener('click', function () {
      $('btn-ltab-cup').classList.add('active');
      $('btn-ltab-league').classList.remove('active');
      $('prematch-league-pane').hidden = true;
      $('prematch-cup-pane').hidden = false;
      $('league-card-eyebrow').textContent = '3-Round Knockout Bracket';
      $('league-card-title').textContent = 'touchline-RPG Cup';
      renderCupBracket($('prematch-cup-bracket'));
    });

    // Post-Match Progression / Tactical Review tabs
    $('btn-ptab-progression').addEventListener('click', function () { M.Audio.playClick(); switchPostTab('progression'); });
    $('btn-ptab-telemetry').addEventListener('click', function () { M.Audio.playClick(); switchPostTab('telemetry'); });

    $('btn-auto-xi').addEventListener('click', function () { M.Audio.playClick(); autoPickBestXI(); });
    $('btn-rotate-tired').addEventListener('click', rotateTiredXI);
    $('btn-apply-counter').addEventListener('click', applyCounterTactic);
    $('btn-live-apply-diag').addEventListener('click', applyAssistantAdjustment);
    $('btn-ht-apply-diag').addEventListener('click', applyAssistantAdjustment);

    // Phase 16D: Decluttered Top-Right Utility Menu Drawer
    if ($('btn-utility-menu')) {
      $('btn-utility-menu').addEventListener('click', function (e) {
        e.stopPropagation();
        openGameHubPopup();
      });
    }
    if ($('btn-close-game-hub')) $('btn-close-game-hub').addEventListener('click', function () { M.Audio.playClick(); closeGameHubPopup(); });
    if ($('game-hub-popup')) $('game-hub-popup').addEventListener('click', function (e) { if (e.target === $('game-hub-popup')) closeGameHubPopup(); });
    if ($('club-record')) $('club-record').addEventListener('click', function () { openAnalyticsModal(); switchAnalyticsTab('history'); });
    if ($('hud-budget-pill')) $('hud-budget-pill').addEventListener('click', openTransferHub);

    if ($('bnav-home')) $('bnav-home').addEventListener('click', function () { switchAppMode('home'); });
    if ($('bnav-matchday')) $('bnav-matchday').addEventListener('click', function () { switchAppMode('touchline'); });
    if ($('bnav-squad')) $('bnav-squad').addEventListener('click', function () { switchAppMode('rpg'); });
    if ($('bnav-ai')) $('bnav-ai').addEventListener('click', function () { switchAppMode('autopilot'); });
    if ($('bnav-hub')) $('bnav-hub').addEventListener('click', openGameHubPopup);

    if ($('ghub-open-transfers')) $('ghub-open-transfers').addEventListener('click', function () { closeGameHubPopup(); openTransferHub(); });
    if ($('ghub-open-manager')) $('ghub-open-manager').addEventListener('click', function () { closeGameHubPopup(); openSkillTree(); });
    if ($('ghub-open-world')) $('ghub-open-world').addEventListener('click', function () { closeGameHubPopup(); switchAppMode('rpg'); switchRpgTab('world'); });
    if ($('ghub-open-kits')) $('ghub-open-kits').addEventListener('click', function () { closeGameHubPopup(); openClubCustomizer(); });
    if ($('btn-open-analytics')) $('btn-open-analytics').addEventListener('click', closeGameHubPopup);
    if ($('btn-open-saves')) $('btn-open-saves').addEventListener('click', closeGameHubPopup);
    if ($('btn-reset-season')) $('btn-reset-season').addEventListener('click', closeGameHubPopup);
    $('btn-transfer-hub').addEventListener('click', openTransferHub);
    $('btn-close-transfer-hub').addEventListener('click', closeTransferHub);
    $('transfer-hub-modal').addEventListener('click', function (e) { if (e.target === $('transfer-hub-modal')) closeTransferHub(); });
    $('btn-conv-to-wage').addEventListener('click', function () { convertBudget(true); });
    $('btn-conv-to-transfer').addEventListener('click', function () { convertBudget(false); });
    ['transfer', 'loan', 'free', 'squad'].forEach(function (k) {
      $('htab-' + k).addEventListener('click', function () {
        M.Audio.playClick();
        activeHubTab = k;
        renderTransferHub();
      });
    });
    $('btn-customize-club').addEventListener('click', openClubCustomizer);
    $('btn-close-customizer').addEventListener('click', closeClubCustomizer);
    $('club-customizer-modal').addEventListener('click', function (e) { if (e.target === $('club-customizer-modal')) closeClubCustomizer(); });
    $('input-club-name').addEventListener('input', function (e) {
      state.clubIdentity.name = e.target.value;
      M.applyUserClubIdentity(state.clubIdentity);
      saveState();
      updateTopbar();
    });
    $('select-kit-pattern').addEventListener('change', function (e) {
      state.clubIdentity.pattern = e.target.value;
      M.applyUserClubIdentity(state.clubIdentity);
      saveState();
      renderClubCustomizer();
    });
    $('select-crest-shape').addEventListener('change', function (e) {
      state.clubIdentity.crestShape = e.target.value;
      M.applyUserClubIdentity(state.clubIdentity);
      saveState();
      renderClubCustomizer();
      updateTopbar();
    });
    $('select-crest-motif').addEventListener('change', function (e) {
      state.clubIdentity.crestMotif = e.target.value;
      M.applyUserClubIdentity(state.clubIdentity);
      saveState();
      renderClubCustomizer();
      updateTopbar();
    });
    $('btn-kickoff').addEventListener('click', startMatch);

    $('btn-toggle-play').addEventListener('click', function () {
      if (!engine) return;
      if (engine.finished) {
        if (engine.isCupMatch && engine.score.home === engine.score.away) startPenaltyShootout();
        else openPostMatch(null);
      } else {
        setPaused(!isPaused);
      }
    });

    document.querySelectorAll('.speed-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        simSpeed = Number(btn.dataset.speed);
        document.querySelectorAll('.speed-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
        if (!isPaused && engine && !engine.finished) scheduleNextTick();
      });
    });

    document.querySelectorAll('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { M.Audio.playClick(); switchSidebarTab(btn.dataset.tab); });
    });

    if ($('btn-close-match-sheet')) $('btn-close-match-sheet').addEventListener('click', function () { M.Audio.playClick(); closeMobileMatchSheet(); });
    if ($('mobile-sheet-backdrop')) $('mobile-sheet-backdrop').addEventListener('click', closeMobileMatchSheet);

    ['sliders', 'shouts'].forEach(function (k) {
      var btn = $('btn-tsub-' + k);
      if (btn) btn.addEventListener('click', function () { M.Audio.playClick(); switchTacticsSubtab(k); });
    });

    if ($('live-buildup-focus')) {
      $('live-buildup-focus').addEventListener('change', function (e) {
        state.strategy.buildUpFocus = e.target.value;
        if (engine) engine.updateHomeStrategy(state.strategy);
        if ($('select-buildup-focus')) $('select-buildup-focus').value = e.target.value;
        saveState();
      });
    }
    if ($('live-press-trigger')) {
      $('live-press-trigger').addEventListener('change', function (e) {
        state.strategy.pressingTrigger = e.target.value;
        if (engine) engine.updateHomeStrategy(state.strategy);
        if ($('select-press-trigger')) $('select-press-trigger').value = e.target.value;
        saveState();
      });
    }
    if ($('live-marking-style')) {
      $('live-marking-style').addEventListener('change', function (e) {
        state.strategy.markingStyle = e.target.value;
        if (engine) engine.updateHomeStrategy(state.strategy);
        if ($('select-marking-style')) $('select-marking-style').value = e.target.value;
        saveState();
      });
    }

    document.querySelectorAll('.pm-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { M.Audio.playClick(); switchPrematchMobileTab(btn.dataset.pmtab); });
    });

    document.querySelectorAll('.lens-pill').forEach(function (btn) {
      btn.addEventListener('click', function () { toggleTacticalLens(btn.dataset.lens); });
    });

    $('btn-next-matchday').addEventListener('click', proceedToNextMatchday);
    $('btn-start-next-season').addEventListener('click', startNextSeasonFromPreSeason);
    $('btn-view-season-awards').addEventListener('click', function () {
      if (state.preseason && state.preseason.awards) openSeasonAwardsModal(state.preseason.awards, state.preseason.userAwardWinners);
    });
    $('btn-close-awards').addEventListener('click', closeSeasonAwardsModal);
    $('btn-awards-continue').addEventListener('click', closeSeasonAwardsModal);
    $('season-awards-modal').addEventListener('click', function (e) { if (e.target === $('season-awards-modal')) closeSeasonAwardsModal(); });
    $('btn-mtab-skills').addEventListener('click', function () { M.Audio.playClick(); switchManagerModalTab('skills'); });
    $('btn-mtab-hof').addEventListener('click', function () { M.Audio.playClick(); switchManagerModalTab('hof'); });
    $('btn-preseason-skills').addEventListener('click', openSkillTree);
    $('btn-skill-tree').addEventListener('click', openSkillTree);
    $('btn-close-skill-tree').addEventListener('click', closeSkillTree);
    $('btn-open-saves').addEventListener('click', openSavesModal);
    $('brand-crest-wrap').addEventListener('click', function () { openProfileBuilder(false); });
    $('btn-close-saves').addEventListener('click', closeSavesModal);
    $('saves-modal').addEventListener('click', function (e) { if (e.target === $('saves-modal')) closeSavesModal(); });
    $('btn-saves-edit-profile').addEventListener('click', function () { closeSavesModal(); openProfileBuilder(false); });
    $('btn-saves-export').addEventListener('click', exportMultiSlotSave);
    $('btn-saves-import').addEventListener('click', function () {
      var inp = $('input-saves-import');
      inp.value = '';
      inp.click();
    });
    $('input-saves-import').addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) importMultiSlotSave(e.target.files[0]);
    });

    $('btn-close-pb').addEventListener('click', closeProfileBuilder);
    $('profile-builder-modal').addEventListener('click', function (e) { if (e.target === $('profile-builder-modal')) closeProfileBuilder(); });
    $('btn-save-profile-builder').addEventListener('click', applyProfileBuilder);
    $('pb-mgr-name').addEventListener('input', function (e) { if (pbDraft) { pbDraft.mgrName = e.target.value; renderProfileBuilder(); } });
    $('pb-mgr-nat').addEventListener('change', function (e) { if (pbDraft) { pbDraft.mgrNat = e.target.value; renderProfileBuilder(); } });
    $('pb-mgr-phil').addEventListener('change', function (e) { if (pbDraft) { pbDraft.mgrPhil = e.target.value; renderProfileBuilder(); } });
    $('pb-club-name').addEventListener('input', function (e) { if (pbDraft) { pbDraft.clubName = e.target.value; renderProfileBuilder(); } });
    $('pb-club-code').addEventListener('input', function (e) { if (pbDraft) { pbDraft.clubCode = e.target.value.toUpperCase().slice(0, 3); renderProfileBuilder(); } });
    $('pb-crest-shape').addEventListener('change', function (e) { if (pbDraft) { pbDraft.crestShape = e.target.value; renderProfileBuilder(); } });
    $('btn-export-save').addEventListener('click', exportSaveFile);
    $('btn-import-save').addEventListener('click', function () {
      var inp = $('input-import-save');
      inp.value = '';
      inp.click();
    });
    $('input-import-save').addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) importSaveFile(e.target.files[0]);
    });
    $('skill-tree-modal').addEventListener('click', function (e) { if (e.target === $('skill-tree-modal')) closeSkillTree(); });
    $('btn-toggle-audio').addEventListener('click', function () { M.Audio.toggleMute(); updateAudioButton(); });
    $('btn-toggle-theme').addEventListener('click', function () {
      M.Audio.playClick();
      var next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      applyTheme(next);
    });

    if ($('btn-appmode-home')) $('btn-appmode-home').addEventListener('click', function () { switchAppMode('home'); });
    $('btn-appmode-touchline').addEventListener('click', function () { switchAppMode('touchline'); });
    $('btn-appmode-rpg').addEventListener('click', function () { switchAppMode('rpg'); });
    $('btn-appmode-autopilot').addEventListener('click', function () { switchAppMode('autopilot'); });

    // Opening RPG Home Hub Portal Buttons
    if ($('home-nav-play')) $('home-nav-play').addEventListener('click', function () { switchAppMode('touchline'); });
    if ($('home-nav-ai-quick')) $('home-nav-ai-quick').addEventListener('click', function () { switchAppMode('autopilot'); startAiWatchLiveMatch(); });
    if ($('home-nav-all-cards')) $('home-nav-all-cards').addEventListener('click', function () { switchAppMode('rpg'); switchRpgTab('squad'); });
    if ($('portal-matchday')) $('portal-matchday').addEventListener('click', function () { switchAppMode('touchline'); });
    if ($('portal-season-rpg')) $('portal-season-rpg').addEventListener('click', function () { switchAppMode('rpg'); });
    if ($('portal-autopilot')) $('portal-autopilot').addEventListener('click', function () { switchAppMode('autopilot'); });
    if ($('portal-analytics')) $('portal-analytics').addEventListener('click', openAnalyticsModal);
    if ($('portal-transfers')) $('portal-transfers').addEventListener('click', openTransferHub);
    if ($('portal-manager')) $('portal-manager').addEventListener('click', openSkillTree);
    if ($('portal-saves')) $('portal-saves').addEventListener('click', openSavesModal);
    if ($('portal-roster')) $('portal-roster').addEventListener('click', function () {
      switchAppMode('rpg');
      switchRpgTab('world');
    });
    if ($('world-league-filter')) $('world-league-filter').addEventListener('change', renderWorldPlayerBrowser);
    if ($('world-search-input')) $('world-search-input').addEventListener('input', renderWorldPlayerBrowser);
    if ($('world-sort-select')) $('world-sort-select').addEventListener('change', renderWorldPlayerBrowser);
    document.querySelectorAll('#world-pos-filters .filter-pill').forEach(function (btn) {
      btn.addEventListener('click', function () {
        M.Audio.playClick();
        activeWorldPos = btn.dataset.wpos || 'ALL';
        document.querySelectorAll('#world-pos-filters .filter-pill').forEach(function (b) { b.classList.toggle('active', b === btn); });
        renderWorldPlayerBrowser();
      });
    });

    $('btn-toggle-assisted').addEventListener('click', toggleAssistedMode);
    $('btn-hide-assisted').addEventListener('click', toggleAssistedMode);
    $('btn-cycle-difficulty').addEventListener('click', cycleDifficulty);
    document.querySelectorAll('.diff-pill').forEach(function (btn) {
      btn.addEventListener('click', function () { setDifficulty(btn.dataset.diff); });
    });
    $('btn-assist-best-xi').addEventListener('click', function () { M.Audio.playClick(); autoPickBestXI(); renderAssistedGuide(); });
    $('btn-assist-counter').addEventListener('click', applyCounterTactic);
    $('btn-assist-kickoff').addEventListener('click', startMatch);
    $('btn-assist-ai-play').addEventListener('click', function () { switchAppMode('autopilot'); startAiWatchLiveMatch(); });

    $('btn-ai-watch-live').addEventListener('click', startAiWatchLiveMatch);
    $('btn-ai-sim-one').addEventListener('click', runAiSimOneMatchday);
    $('btn-ai-sim-season').addEventListener('click', runAiSimSeason);
    $('btn-ai-back-manual').addEventListener('click', function () { switchAppMode('touchline'); });
    $('btn-ap-clear-feed').addEventListener('click', function () { M.Audio.playClick(); autopilotFeed = []; renderAutopilotFeed(); });
    $('btn-ap-takeover').addEventListener('click', function () {
      M.Audio.playClick();
      aiLiveAutopilot = false;
      if ($('autopilot-live-banner')) $('autopilot-live-banner').hidden = true;
      setPaused(true, 'Manual control active — adjust tactics or resume when ready.');
    });
    ['ap-opt-xi', 'ap-opt-tactics', 'ap-opt-upgrades'].forEach(function (id) {
      var mapKey = id === 'ap-opt-xi' ? 'xi' : id === 'ap-opt-tactics' ? 'tactics' : 'upgrades';
      $(id).addEventListener('change', function (e) { state.autopilotOpts[mapKey] = e.target.checked; saveState(); });
    });
    $('btn-rpg-sim-one').addEventListener('click', runRpgSimMatchday);
    $('btn-rpg-sim-five').addEventListener('click', function () { simNextMatchdays(5); });
    $('btn-rpg-transfers').addEventListener('click', openTransferHub);
    $('btn-rpg-auto-xi').addEventListener('click', function () { M.Audio.playClick(); autoPickBestXI(); renderRpgHub(); });

    $('dock-sim-one').addEventListener('click', runRpgSimMatchday);
    $('dock-sim-five').addEventListener('click', function () { simNextMatchdays(5); });
    $('dock-tactics').addEventListener('click', function () { M.Audio.playClick(); switchRpgTab('tactics'); });
    $('dock-transfers').addEventListener('click', openTransferHub);
    $('dock-squad').addEventListener('click', function () { M.Audio.playClick(); switchRpgTab('squad'); });

    document.querySelectorAll('.rpg-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { M.Audio.playClick(); switchRpgTab(btn.dataset.rpgtab); });
    });
    document.querySelectorAll('#rpg-squad-filters .filter-pill').forEach(function (btn) {
      btn.addEventListener('click', function () {
        M.Audio.playClick();
        activeRpgSquadFilter = btn.dataset.rpgfilter || 'xi';
        document.querySelectorAll('#rpg-squad-filters .filter-pill').forEach(function (b) { b.classList.toggle('active', b === btn); });
        renderRpgHub();
      });
    });

    $('btn-reset-season').addEventListener('click', function () {
      clearTimeout(simTimer);
      if (renderer) renderer.stop();
      resetCareer();
      renderPrematch();
      showScreen('prematch');
    });
  }

  initTheme();
  registerPWA();
  loadState();
  bindEvents();
  updateAppModeButtons();
  updateAssistedAndDifficultyUI();
  if (state.appMode === 'home') { renderHomeHub(); showScreen('home'); }
  else if (state.preseason) { renderPreSeason(); showScreen('preseason'); }
  else if (state.appMode === 'rpg') { renderRpgHub(); showScreen('rpg-hub'); }
  else if (state.appMode === 'autopilot') { renderAutopilotHub(); showScreen('autopilot'); }
  else { renderPrematch(); showScreen('prematch'); }
  if (needsOnboarding) openProfileBuilder(true);
})(window.Meadowline);
