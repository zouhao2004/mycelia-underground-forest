/* 菌络：地下森林 — 可选 WebAudio 方波音效（默认关闭） */
(function (root) {
  'use strict';
  var ctx = null;
  var enabled = false;

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, vol, type) {
    var c = ensure();
    if (!c) return;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'square';
    o.frequency.value = freq;
    g.gain.value = 0;
    o.connect(g); g.connect(c.destination);
    var t = c.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol || 0.03, t + 0.005);
    g.gain.setValueAtTime(vol || 0.03, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function play(kind) {
    if (!enabled) return;
    if (kind === 'pulse') { tone(220, 0.07, 0.025); setTimeout(function () { tone(330, 0.09, 0.025); }, 55); }
    else if (kind === 'ok') tone(440, 0.06, 0.02);
    else if (kind === 'bad') tone(110, 0.12, 0.025, 'sawtooth');
    else if (kind === 'achievement') { tone(523, 0.08, 0.03); setTimeout(function () { tone(784, 0.12, 0.03); }, 80); }
    else if (kind === 'unlock') { tone(294, 0.1, 0.03); setTimeout(function () { tone(440, 0.12, 0.03); }, 100); setTimeout(function () { tone(587, 0.16, 0.03); }, 210); }
    else if (kind === 'prestige') { tone(196, 0.15, 0.03); setTimeout(function () { tone(392, 0.2, 0.025); }, 140); }
    else if (kind === 'clear') { tone(392, 0.2, 0.03); setTimeout(function () { tone(523, 0.25, 0.03); }, 180); setTimeout(function () { tone(784, 0.4, 0.03); }, 400); }
  }

  root.MushAudio = {
    setEnabled: function (v) { enabled = !!v; if (enabled) ensure(); },
    isEnabled: function () { return enabled; },
    play: play
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
