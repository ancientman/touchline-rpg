/* ==========================================================================
   Meadowline — Procedural Ambient Audio (Web Audio API)
   Soft wooden pass clicks, muted shot thuds, gentle referee whistle,
   and warm crowd swell on goals.
   ========================================================================== */

window.Meadowline = window.Meadowline || {};

(function (M) {
  'use strict';

  var MUTE_KEY = 'meadowline_muted_v1';
  var ctx = null;
  var noiseBuffer = null;
  var muted = false;
  var lastPassMs = 0;

  try {
    muted = localStorage.getItem(MUTE_KEY) === 'true';
  } catch (e) {
    muted = false;
  }

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    if (!noiseBuffer && ctx) {
      var len = Math.floor(ctx.sampleRate * 2.5);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = noiseBuffer.getChannelData(0);
      // Warm pink-ish noise
      var b0 = 0, b1 = 0, b2 = 0;
      for (var i = 0; i < len; i++) {
        var white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.18) * 0.5;
      }
    }
    return ctx;
  }

  function isMuted() {
    return muted;
  }

  // Safely guarded Android haptic feedback tied to the Sound/Feedback toggle
  function vibrate(pattern) {
    if (muted) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(pattern); } catch (e) {}
    }
  }

  function setMuted(val) {
    muted = !!val;
    try {
      localStorage.setItem(MUTE_KEY, String(muted));
    } catch (e) {}
  }

  function toggleMute() {
    setMuted(!muted);
    if (!muted) {
      ensureContext();
      playClick();
    }
    return muted;
  }

  // Soft wooden marimba-like click for passes
  function playPass() {
    var nowMs = performance.now();
    if (nowMs - lastPassMs < 150) return;
    lastPassMs = nowMs;

    var ac = ensureContext();
    if (!ac) return;
    var t = ac.currentTime;

    var osc = ac.createOscillator();
    var gain = ac.createGain();
    var filter = ac.createBiquadFilter();

    osc.type = 'triangle';
    var pitch = 340 + Math.random() * 90;
    osc.frequency.setValueAtTime(pitch, t);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.55, t + 0.045);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, t);
    filter.Q.setValueAtTime(1.6, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.055, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);

    osc.start(t);
    osc.stop(t + 0.06);
  }

  // Low muted leather thud for shots & tackles
  function playShot() {
    var ac = ensureContext();
    if (!ac) return;
    var t = ac.currentTime;

    var osc = ac.createOscillator();
    var gain = ac.createGain();
    var filter = ac.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(138, t);
    osc.frequency.exponentialRampToValueAtTime(46, t + 0.12);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.14, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);

    osc.start(t);
    osc.stop(t + 0.15);
  }

  // Gentle, airy referee whistle (kickoff / halftime / fulltime)
  function playWhistle(kind) {
    if (kind === 'halftime' || kind === 'fulltime') {
      vibrate(10);
    }
    var ac = ensureContext();
    if (!ac) return;
    var t = ac.currentTime;

    var bursts;
    if (kind === 'fulltime') {
      bursts = [[0, 0.14], [0.22, 0.14], [0.46, 0.38]];
    } else if (kind === 'halftime') {
      bursts = [[0, 0.15], [0.24, 0.24]];
    } else {
      bursts = [[0, 0.26]];
    }

    bursts.forEach(function (b) {
      var start = t + b[0];
      var dur = b[1];

      var osc1 = ac.createOscillator();
      var osc2 = ac.createOscillator();
      var lfo = ac.createOscillator();
      var lfoGain = ac.createGain();
      var filter = ac.createBiquadFilter();
      var gain = ac.createGain();

      osc1.type = 'sine';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(2320, start);
      osc2.frequency.setValueAtTime(2385, start);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(19, start);
      lfoGain.gain.setValueAtTime(14, start);
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2350, start);
      filter.Q.setValueAtTime(3.0, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.035, start + 0.03);
      gain.gain.setValueAtTime(0.032, start + Math.max(0.04, dur - 0.05));
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);

      osc1.start(start);
      osc2.start(start);
      lfo.start(start);
      osc1.stop(start + dur + 0.02);
      osc2.stop(start + dur + 0.02);
      lfo.stop(start + dur + 0.02);
    });
  }

  // Faint warm crowd swell + calm harmonic shimmer on goals
  function playGoal() {
    vibrate([18, 40, 24]);
    var ac = ensureContext();
    if (!ac || !noiseBuffer) return;
    var t = ac.currentTime;

    // 1. Warm filtered crowd noise swell
    var src = ac.createBufferSource();
    src.buffer = noiseBuffer;

    var filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, t);
    filter.frequency.linearRampToValueAtTime(860, t + 0.55);
    filter.frequency.linearRampToValueAtTime(480, t + 2.2);
    filter.Q.setValueAtTime(0.9, t);

    var gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.3);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(t);
    src.stop(t + 2.35);

    // 2. Subtle warm major triad shimmer
    [261.63, 329.63, 392.00].forEach(function (freq) {
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.018, t + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 1.85);
    });
  }

  // Subtle woody UI tap
  function playClick() {
    var ac = ensureContext();
    if (!ac) return;
    var t = ac.currentTime;
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(290, t + 0.03);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.03, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  // Injury alert haptic pulse (25ms) + soft low thud
  function playInjury() {
    vibrate(25);
    playShot();
  }

  M.Audio = {
    isMuted: isMuted,
    setMuted: setMuted,
    toggleMute: toggleMute,
    vibrate: vibrate,
    playPass: playPass,
    playShot: playShot,
    playWhistle: playWhistle,
    playGoal: playGoal,
    playInjury: playInjury,
    playClick: playClick
  };
})(window.Meadowline);
