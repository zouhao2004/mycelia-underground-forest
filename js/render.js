/* 菌络：地下森林 — 像素场景渲染 */
(function (root) {
  'use strict';
  var D = root.MushData;
  var E = root.MushEconomy;
  var PAL = D.PALETTE;
  var W = 320, H = 180;

  function color(c) { return PAL[c] || '#ff00ff'; }

  function makeSprite(rows) {
    var c = document.createElement('canvas');
    c.width = 16; c.height = 16;
    var x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    for (var y = 0; y < rows.length && y < 16; y++) {
      var row = rows[y] || '';
      for (var i = 0; i < 16; i++) {
        var ch = row[i];
        if (!ch || ch === '.') continue;
        var idx;
        if (ch >= '0' && ch <= '9') idx = Number(ch);
        else if (ch === 'a') idx = 10;
        else if (ch === 'b') idx = 11;
        else if (ch === 'c') idx = 12;
        else if (ch === 'd') idx = 13;
        else continue;
        x.fillStyle = color(idx);
        x.fillRect(i, y, 1, 1);
      }
    }
    return c;
  }

  var SPRITE_ROWS = {
    gland: [
      '................',
      '................',
      '......0000......',
      '.....088880.....',
      '....08888880....',
      '...0888888880...',
      '...0888888880...',
      '...0888888880...',
      '....08888880....',
      '.....088880.....',
      '......0880......',
      '.......00.......',
      '......0..0......',
      '.....080..080...',
      '......0..0......',
      '................'
    ],
    hypha: [
      '.......77.......',
      '.......66.......',
      '......0660......',
      '......0660......',
      '.....06660......',
      '....0666660.....',
      '...0660.0660....',
      '..0660...0660...',
      '.0660.....0660..',
      '.060.......060..',
      '..0.........0...',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    rotwood: [
      '................',
      '................',
      '....00000000....',
      '...0333333330...',
      '..033333333330..',
      '..032222222230..',
      '..033333333330..',
      '..030044440030..',
      '..033333333330..',
      '..032222222230..',
      '...0333333330...',
      '....00000000....',
      '.....0..0.......',
      '....0....0......',
      '................',
      '................'
    ],
    phosphate: [
      '................',
      '.......0........',
      '......070.......',
      '.....07770......',
      '....0777770.....',
      '...077777770....',
      '...07777770.....',
      '....077770......',
      '...0.0770.0.....',
      '..070.00.070....',
      '..0770..0770....',
      '...07700770.....',
      '....077770......',
      '.....0000.......',
      '................',
      '................'
    ],
    sporecap: [
      '................',
      '......0000......',
      '.....0aaaa0.....',
      '....0aaaaaa0....',
      '...0aaaaaaaa0...',
      '..0aaaaaaaaaa0..',
      '..0aaaaaaaaaa0..',
      '...0000000000...',
      '......0bb0......',
      '......0bb0......',
      '......0bb0......',
      '......0bb0......',
      '.....00bb00.....',
      '....0..bb..0....',
      '................',
      '................'
    ],
    beetle: [
      '................',
      '....00000000....',
      '...0888888880...',
      '..088888888880..',
      '..080088880080..',
      '..088800088880..',
      '..088800088880..',
      '..080088880080..',
      '..088888888880..',
      '...0888888880...',
      '....00000000....',
      '.....0....0.....',
      '....0......0....',
      '................',
      '................',
      '................'
    ],
    siphon: [
      '................',
      '.....0000.......',
      '....0cccc0......',
      '...0cc00cc0.....',
      '...0c0..0c0.....',
      '...0c0..0c0.....',
      '...0c0..0c0.....',
      '...0c0..0c0.....',
      '...0c0000c0.....',
      '...0cccccc0.....',
      '....0cccc0......',
      '.....0000.......',
      '....077770......',
      '...07777770.....',
      '....000000......',
      '................'
    ],
    beacon: [
      '.......00.......',
      '......0880......',
      '.....088880.....',
      '....08888880....',
      '....08888880....',
      '.....088880.....',
      '......0880......',
      '.......00.......',
      '......0..0......',
      '.....0....0.....',
      '....0......0....',
      '...0........0...',
      '..0..........0..',
      '.0............0.',
      '................',
      '................'
    ],
    altar: [
      '................',
      '....00000000....',
      '...0333333330...',
      '..033333333330..',
      '..030000000030..',
      '..030.07770.030.',
      '..0300777770030.',
      '..0300777770030.',
      '..030.07770.030.',
      '..030000000030..',
      '..033333333330..',
      '...0333333330...',
      '....00000000....',
      '................',
      '................',
      '................'
    ],
    hat: [
      '................',
      '................',
      '................',
      '................',
      '.......00.......',
      '......0880......',
      '.....088880.....',
      '....08888880....',
      '...0888888880...',
      '..000000000000..',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    sugarIcon: [
      '................',
      '................',
      '......00........',
      '.....0880.......',
      '....088880......',
      '...08888880.....',
      '..0888888880....',
      '..088888880.....',
      '...0888880......',
      '....08880.......',
      '.....080........',
      '......0.........',
      '................',
      '................',
      '................',
      '................'
    ],
    hyphaIcon: [
      '................',
      '.......77.......',
      '.......66.......',
      '......0660......',
      '......0660......',
      '.....066660.....',
      '....06600660....',
      '...0660..0660...',
      '..0660....0660..',
      '..060......060..',
      '...0........0...',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    phosphateIcon: [
      '................',
      '.......0........',
      '......070.......',
      '.....07770......',
      '....0777770.....',
      '...077777770....',
      '...07777770.....',
      '....077770......',
      '.....0770.......',
      '......00........',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    sporeIcon: [
      '................',
      '................',
      '......0000......',
      '.....0aaaa0.....',
      '....0aaaaaa0....',
      '...0aaaaaaaa0...',
      '...0aaaaaaaa0...',
      '....0aaaaaa0....',
      '.....0aaaa0.....',
      '......0000......',
      '.....0....0.....',
      '....0......0....',
      '................',
      '................',
      '................',
      '................'
    ]
  };

  var SPRITES = {};
  var SPRITE_KEYS = Object.keys(SPRITE_ROWS);
  for (var si = 0; si < SPRITE_KEYS.length; si++) SPRITES[SPRITE_KEYS[si]] = makeSprite(SPRITE_ROWS[SPRITE_KEYS[si]]);

  function px(ctx, x, y, w, h, c) {
    ctx.fillStyle = color(c);
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function line(ctx, x0, y0, x1, y1, c, thickness) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    var dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    var err = dx + dy;
    ctx.fillStyle = color(c);
    while (true) {
      ctx.fillRect(x0, y0, thickness || 1, thickness || 1);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  // 3x5 像素数字，用于节点编号
  var DIGITS = {
    0: ['111', '101', '101', '101', '111'],
    1: ['010', '110', '010', '010', '111'],
    2: ['111', '001', '111', '100', '111'],
    3: ['111', '001', '111', '001', '111'],
    4: ['101', '101', '111', '001', '001'],
    5: ['111', '100', '111', '001', '111'],
    6: ['111', '100', '111', '101', '111'],
    7: ['111', '001', '010', '010', '010']
  };
  function drawNumber(ctx, n, x, y, c) {
    var s = String(n);
    for (var i = 0; i < s.length; i++) {
      var d = DIGITS[s[i]];
      if (!d) continue;
      for (var yy = 0; yy < 5; yy++) {
        for (var xx = 0; xx < 3; xx++) {
          if (d[yy][xx] === '1') px(ctx, x + i * 4 + xx, y + yy, 1, 1, c);
        }
      }
    }
  }

  function seeded(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeParticlePool(n) {
    var arr = [];
    for (var i = 0; i < n; i++) {
      arr.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, color: 6, size: 1, gravity: 0 });
    }
    return arr;
  }

  function makeEffectPool(n) {
    var arr = [];
    for (var i = 0; i < n; i++) {
      arr.push({ active: false, type: 'ring', x: 0, y: 0, start: 0, dur: 1, r0: 0, r1: 0, color: 7 });
    }
    return arr;
  }

  function drawBackground(layerIdx) {
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    var rand = seeded(1337 + layerIdx * 977);
    var st = D.STRATA[layerIdx];
    // 基础土壤
    px(c, 0, 0, W, H, 1);
    px(c, 0, 28, W, 14, 2);
    px(c, 0, 42, W, 138, 1);
    // 顶部腐叶/岩层
    for (var i = 0; i < 90; i++) {
      var x = Math.floor(rand() * W), y = Math.floor(rand() * 28);
      var col = [2, 3, 4, 5][Math.floor(rand() * 4)];
      px(c, x, y, 1 + Math.floor(rand() * 3), 1, col);
    }
    // 背景颗粒
    for (var j = 0; j < 260; j++) {
      var xx = Math.floor(rand() * W), yy = 42 + Math.floor(rand() * 138);
      var cc = rand() < 0.55 ? 2 : (rand() < 0.5 ? 3 : 4);
      px(c, xx, yy, 1, 1, cc);
    }
    if (st.bg === 'litter') {
      for (var k = 0; k < 42; k++) {
        var lx = Math.floor(rand() * W), ly = 50 + Math.floor(rand() * 120);
        var lc = [4, 5, 9][Math.floor(rand() * 3)];
        px(c, lx, ly, 5, 2, lc);
        px(c, lx + 1, ly - 1, 3, 1, lc);
        px(c, lx + 2, ly + 2, 1, 1, 2);
      }
      // 小蘑菇与枯枝
      for (var m = 0; m < 7; m++) {
        var mx = 18 + Math.floor(rand() * 285), my = 55 + Math.floor(rand() * 105);
        px(c, mx, my, 1, 5, 11);
        px(c, mx - 2, my, 5, 2, 9);
        px(c, mx - 1, my - 1, 3, 1, 9);
      }
      line(c, 10, 175, 80, 70, 3, 2);
      line(c, 80, 70, 110, 52, 3, 2);
      line(c, 220, 180, 280, 62, 2, 2);
      line(c, 44, 180, 125, 92, 2, 1);
      line(c, 240, 180, 205, 74, 3, 1);
    } else if (st.bg === 'roots') {
      for (var r = 0; r < 15; r++) {
        var sx = Math.floor(rand() * W), sy = 50 + Math.floor(rand() * 100);
        var ex = sx + Math.floor((rand() - 0.5) * 90), ey = sy + 18 + Math.floor(rand() * 70);
        line(c, sx, sy, ex, ey, 3, 2);
        line(c, sx + 3, sy + 6, ex + 10, ey - 5, 2, 1);
        if (rand() < 0.5) px(c, ex, ey, 2, 2, 4);
      }
      for (var rk = 0; rk < 22; rk++) {
        px(c, Math.floor(rand() * W), 48 + Math.floor(rand() * 120), 3 + Math.floor(rand() * 6), 2, 2);
      }
      for (var rt = 0; rt < 5; rt++) {
        var tx = 30 + rt * 62;
        line(c, tx, 0, tx + 12, 60, 3, 2);
        line(c, tx + 2, 22, tx + 24, 73, 2, 1);
      }
    } else if (st.bg === 'nest') {
      for (var hx = 15; hx < W; hx += 38) {
        for (var hy = 58; hy < H; hy += 32) {
          line(c, hx, hy, hx + 10, hy, 3, 1);
          line(c, hx + 10, hy, hx + 14, hy + 7, 3, 1);
          line(c, hx + 14, hy + 7, hx + 8, hy + 13, 3, 1);
          line(c, hx + 8, hy + 13, hx - 2, hy + 9, 3, 1);
          line(c, hx - 2, hy + 9, hx, hy, 3, 1);
          if (rand() < 0.4) px(c, hx + 6, hy + 6, 2, 2, 8);
        }
      }
      for (var b = 0; b < 32; b++) {
        var bx = Math.floor(rand() * W), by = 55 + Math.floor(rand() * 115);
        px(c, bx, by, 2, 1, 9);
      }
      for (var eg = 0; eg < 9; eg++) {
        var ex2 = Math.floor(rand() * W), ey2 = 60 + Math.floor(rand() * 100);
        px(c, ex2, ey2, 5, 2, 11);
        px(c, ex2 + 1, ey2 + 2, 3, 1, 2);
      }
    } else if (st.bg === 'aquifer') {
      for (var wy = 92; wy < 170; wy += 12) {
        px(c, 0, wy, W, 3, 12);
        px(c, 0, wy + 3, W, 1, 13);
      }
      for (var w = 0; w < 70; w++) {
        var wx = Math.floor(rand() * W), wyy = 86 + Math.floor(rand() * 80);
        px(c, wx, wyy, 1, 1, rand() < 0.5 ? 7 : 12);
      }
      line(c, 0, 78, W, 74, 3, 2);
      for (var q = 0; q < 22; q++) {
        px(c, Math.floor(rand() * W), 48 + Math.floor(rand() * 110), 2, 4, 12);
      }
      for (var glow = 0; glow < 8; glow++) {
        var gx = Math.floor(rand() * W), gy = 90 + Math.floor(rand() * 70);
        px(c, gx, gy, 4, 1, 7);
        px(c, gx + 1, gy - 1, 2, 1, 7);
      }
    } else if (st.bg === 'heart') {
      for (var col = 0; col < 4; col++) {
        var cx = 34 + col * 82;
        for (var y2 = 0; y2 < H; y2 += 3) {
          var off = Math.sin((y2 + col * 20) / 18) * 7;
          px(c, cx + off, y2, 9, 3, 3);
          px(c, cx + off + 2, y2, 4, 3, 2);
        }
        line(c, cx + 2, 30, cx - 30, 180, 2, 2);
        line(c, cx + 7, 30, cx + 55, 180, 2, 2);
      }
      for (var g = 0; g < 55; g++) {
        px(c, Math.floor(rand() * W), 55 + Math.floor(rand() * 115), 1, 1, rand() < 0.5 ? 8 : 9);
      }
      px(c, 150, 156, 20, 16, 3);
      px(c, 155, 152, 10, 6, 9);
      for (var h = 0; h < 8; h++) {
        var hx2 = Math.floor(rand() * W), hy2 = 52 + Math.floor(rand() * 100);
        px(c, hx2 - 2, hy2, 5, 2, 9);
        px(c, hx2 - 1, hy2 - 1, 3, 1, 11);
      }
    }
    // 底部岩层
    px(c, 0, 174, W, 6, 2);
    for (var rb = 0; rb < 30; rb++) {
      px(c, Math.floor(rand() * W), 170 + Math.floor(rand() * 10), 2 + Math.floor(rand() * 5), 1, 3);
    }
    // 边缘暗角（硬边，不使用渐变）
    px(c, 0, 0, 2, H, 0);
    px(c, W - 2, 0, 2, H, 0);
    return cv;
  }

  function Renderer(canvas, game) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.game = game;
    this.scale = 3;
    this.bgCache = {};
    this.fireflies = [];
    this.hover = null;
    this.onSelect = null;
    this.onHover = null;
    this.time0 = performance.now();
    this.fxLevel = 'high';
    this.reducedMotion = false;
    this.paused = false;
    this.particles = makeParticlePool(96);
    this.particleCursor = 0;
    this.effects = makeEffectPool(40);
    this.effectCursor = 0;
    this.ambient = null;
    this.ambientLayer = -1;
    this.lastNow = this.time0;
    this.upgradeCache = {};
    this.lastUpgradeScan = 0;
    this.nodePulseAt = {};
    this.reveal = null;
    this.pulseFlashUntil = 0;
    this.achievementFlashUntil = 0;
    this.connectionGlowUntil = 0;
    this.connectionGlowKey = '';
    this.lastRunKey = '';
    this.hoverKey = '';
    this.ctx.imageSmoothingEnabled = false;
    this.bindGameEvents();
    this.resize();
    this.bind();
  }

  Renderer.prototype.setFxLevel = function (level, reducedMotion) {
    if (level !== 'high' && level !== 'low' && level !== 'off') level = 'high';
    this.fxSetting = level;
    this.reducedMotion = !!reducedMotion;
    this.fxLevel = (this.reducedMotion && level === 'high') ? 'low' : level;
    this.ambient = null;
    this.ambientLayer = -1;
    this.upgradeCache = {};
    this.lastUpgradeScan = 0;
    if (this.fxLevel === 'off') {
      for (var i = 0; i < this.particles.length; i++) this.particles[i].active = false;
      for (var j = 0; j < this.effects.length; j++) this.effects[j].active = false;
      this.reveal = null;
    }
    this.draw(performance.now());
  };

  Renderer.prototype.setPaused = function (paused) {
    this.paused = !!paused;
    if (!this.paused) this.lastNow = performance.now();
  };

  Renderer.prototype.bindGameEvents = function () {
    var self = this;
    if (!this.game || !this.game.on) return;
    this.game.on('purchase', function (p) {
      if (!p || self.paused) return;
      if (p.s === undefined || p.n === undefined) return;
      if (p.type === 'build' || p.type === 'autoBuild') self.spawnBuild(p.s, p.n);
      else if (p.type === 'level' || p.type === 'autoLevel') self.spawnUpgrade(p.s, p.n);
    });
    this.game.on('pulse', function (p) {
      self.pulseFlashUntil = performance.now() + 420;
      if (self.fxLevel === 'off' || self.paused) return;
      var st = D.STRATA[p.layer];
      if (!st) return;
      for (var i = 0; i < 6; i++) {
        var node = st.nodes[i];
        self.spawnParticle(node.x, node.y - 12, (Math.random() - 0.5) * 12, -8 - Math.random() * 8, 0.55, 7, 1, 6);
      }
    });
    this.game.on('unlock', function (p) {
      if (!p || p.sIdx === undefined) return;
      self.reveal = { layer: p.sIdx, start: performance.now(), duration: 1200 };
      self.bgCache[p.sIdx] = self.bgCache[p.sIdx] || drawBackground(p.sIdx);
      self.upgradeCache = {};
      self.lastUpgradeScan = 0;
    });
    this.game.on('achievement', function () {
      self.achievementFlashUntil = performance.now() + 500;
    });
    this.game.on('nextCycle', function () { self.resetRunFx(); });
  };

  Renderer.prototype.resetRunFx = function () {
    for (var i = 0; i < this.particles.length; i++) this.particles[i].active = false;
    for (var j = 0; j < this.effects.length; j++) this.effects[j].active = false;
    this.reveal = null;
    this.upgradeCache = {};
    this.lastUpgradeScan = 0;
    this.nodePulseAt = {};
  };

  Renderer.prototype.spawnParticle = function (x, y, vx, vy, life, color, size, gravity) {
    var p = this.particles[this.particleCursor++ % this.particles.length];
    p.active = true;
    p.x = x; p.y = y; p.vx = vx; p.vy = vy;
    p.life = life; p.maxLife = life; p.color = color;
    p.size = size || 1; p.gravity = gravity || 0;
  };

  Renderer.prototype.spawnBurst = function (x, y, count, color, power) {
    if (this.fxLevel === 'off') return;
    power = power || 1;
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var s = (8 + Math.random() * 18) * power;
      this.spawnParticle(x, y, Math.cos(a) * s, Math.sin(a) * s - 8 * power, 0.35 + Math.random() * 0.25, color, Math.random() < 0.25 ? 2 : 1, 34);
    }
  };

  Renderer.prototype.spawnRing = function (x, y, color, maxR, dur, delay) {
    if (this.fxLevel === 'off') return;
    var e = this.effects[this.effectCursor++ % this.effects.length];
    e.active = true; e.type = 'ring'; e.x = x; e.y = y;
    e.start = performance.now() + (delay || 0); e.dur = dur || 0.35;
    e.r0 = 6; e.r1 = maxR || 18; e.color = color || 7;
  };

  Renderer.prototype.spawnFlash = function (x, y) {
    if (this.fxLevel === 'off') return;
    var e = this.effects[this.effectCursor++ % this.effects.length];
    e.active = true; e.type = 'flash'; e.x = x; e.y = y;
    e.start = performance.now(); e.dur = 0.16; e.color = 11;
  };

  Renderer.prototype.spawnClick = function (s, n) {
    if (this.fxLevel === 'off') return;
    var pos = D.STRATA[s].nodes[n];
    this.spawnRing(pos.x, pos.y - 8, 7, 15, 0.24);
    this.spawnBurst(pos.x, pos.y - 8, 5, 7, 0.8);
  };

  Renderer.prototype.spawnBuild = function (s, n) {
    if (this.fxLevel === 'off') return;
    var pos = D.STRATA[s].nodes[n];
    this.spawnRing(pos.x, pos.y - 8, 6, 16, 0.4);
    this.spawnBurst(pos.x, pos.y - 10, 5, 6, 1.1);
  };

  Renderer.prototype.spawnUpgrade = function (s, n) {
    if (this.fxLevel === 'off') return;
    var pos = D.STRATA[s].nodes[n];
    this.spawnFlash(pos.x, pos.y - 8);
    this.spawnRing(pos.x, pos.y - 8, 7, 22, 0.55);
    this.spawnRing(pos.x, pos.y - 8, 8, 17, 0.42, 90);
    this.spawnBurst(pos.x, pos.y - 10, this.fxLevel === 'high' ? 9 : 4, 7, 1.4);
    this.connectionGlowUntil = performance.now() + 520;
    this.connectionGlowKey = s + ':' + (n > 0 ? n - 1 : n);
  };

  Renderer.prototype.ensureAmbient = function (layer) {
    if (this.ambient && this.ambientLayer === layer) return;
    var high = this.fxLevel === 'high';
    var low = this.fxLevel === 'low';
    var rand = seeded(9001 + layer * 733);
    var motes = [];
    var spores = [];
    var strands = [];
    var moteCount = high ? 24 : (low ? 9 : 0);
    var sporeCount = high ? 10 : (low ? 4 : 0);
    var strandCount = high ? 3 : (low ? 1 : 0);
    for (var i = 0; i < moteCount; i++) {
      motes.push({
        x: rand() * W, y: 42 + rand() * 124,
        vx: (rand() - 0.5) * 1.2, vy: 0.2 + rand() * 0.7,
        phase: rand() * 10, color: [2, 3, 4, 12][Math.floor(rand() * 4)],
        size: rand() < 0.15 ? 2 : 1
      });
    }
    for (var j = 0; j < sporeCount; j++) {
      spores.push({
        x: rand() * W, y: 55 + rand() * 105,
        vx: (rand() - 0.5) * 2.2, vy: -1.2 - rand() * 2.2,
        phase: rand() * 10, size: rand() < 0.2 ? 2 : 1,
        color: rand() < 0.35 ? 8 : 7
      });
    }
    for (var k = 0; k < strandCount; k++) {
      strands.push({
        y: 48 + k * 34 + rand() * 14,
        amp: 2 + rand() * 4,
        phase: rand() * 10,
        color: k === 0 ? 2 : 1
      });
    }
    this.ambient = { motes: motes, spores: spores, strands: strands };
    this.ambientLayer = layer;
  };

  Renderer.prototype.resize = function () {
    var wrap = this.canvas.parentElement;
    var availW = wrap ? wrap.clientWidth : 960;
    var availH = wrap ? wrap.clientHeight : 540;
    if (!availW || !availH) { availW = 960; availH = 540; }
    var s = Math.floor(Math.min(availW / W, availH / H));
    s = Math.max(1, Math.min(5, s));
    this.scale = s;
    this.canvas.width = W * s;
    this.canvas.height = H * s;
    this.canvas.style.width = (W * s) + 'px';
    this.canvas.style.height = (H * s) + 'px';
    this.ctx.imageSmoothingEnabled = false;
  };

  Renderer.prototype.bind = function () {
    var self = this;
    this.canvas.addEventListener('mousemove', function (e) {
      var p = self.toLogical(e);
      var oldHover = self.hover;
      self.hover = self.findNode(p.x, p.y);
      var key = self.hover ? (self.hover.s + ':' + self.hover.n) : '';
      if (key !== self.hoverKey) {
        self.hoverKey = key;
        if (self.onHover) self.onHover(self.hover ? self.hoverInfo(self.hover.s, self.hover.n) : null);
      }
      if (self.hover) self.canvas.style.cursor = 'pointer';
      else if (self.findFirefly(p.x, p.y) >= 0) self.canvas.style.cursor = 'pointer';
      else self.canvas.style.cursor = 'default';
    });
    this.canvas.addEventListener('mouseleave', function () {
      self.hover = null;
      self.hoverKey = '';
      if (self.onHover) self.onHover(null);
    });
    this.canvas.addEventListener('click', function (e) {
      var p = self.toLogical(e);
      var fi = self.findFirefly(p.x, p.y);
      if (fi >= 0) {
        self.spawnRing(p.x, p.y, 7, 12, 0.22);
        self.game.registerFireflyClick();
        self.game.toast('萤火虫绕着你飞了一圈。', 'info');
        return;
      }
      var node = self.findNode(p.x, p.y);
      if (node) self.spawnClick(node.s, node.n);
      if (node && self.onSelect) self.onSelect(node.s, node.n);
    });
  };

  Renderer.prototype.toLogical = function (e) {
    var r = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (W / r.width),
      y: (e.clientY - r.top) * (H / r.height)
    };
  };

  Renderer.prototype.findNode = function (x, y) {
    var layer = this.game.ui.currentLayer;
    var nodes = D.STRATA[layer].nodes;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (x > n.x - 18 && x < n.x + 18 && y > n.y - 32 && y < n.y + 12) return { s: layer, n: i };
    }
    return null;
  };

  Renderer.prototype.hoverInfo = function (s, n) {
    var node = this.game.run.strata[s].nodes[n];
    if (!node || !node.facilityId) return { text: '节点 ' + (n + 1) + ' · 未殖民，点击建造' };
    var f = D.FACILITIES[node.facilityId];
    var txt = '节点 ' + (n + 1) + ' · ' + f.name + ' Lv' + node.level;
    var cost = E.getFacilityUpgradeCost(this.game.run, this.game.meta, s, n);
    if (cost && E.canAfford(this.game.run, cost)) txt += ' · 可升级';
    return { text: txt };
  };

  Renderer.prototype.findFirefly = function (x, y) {
    for (var i = 0; i < this.fireflies.length; i++) {
      var f = this.fireflies[i];
      var dx = x - f.x, dy = y - f.y;
      if (dx * dx + dy * dy < 55) return i;
    }
    return -1;
  };

  Renderer.prototype.draw = function (now) {
    var ctx = this.ctx;
    var s = this.scale;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    var layer = this.game.ui.currentLayer;
    var run = this.game.run;
    var st = D.STRATA[layer];
    var nodes = run.strata[layer].nodes;
    var dt = Math.max(0, Math.min(0.12, (now - this.lastNow) / 1000));
    this.lastNow = now;

    if (!this.bgCache[layer]) this.bgCache[layer] = drawBackground(layer);
    ctx.drawImage(this.bgCache[layer], 0, 0);

    var runKey = run.season + ':' + run.cycle + ':' + run.runStartedAt;
    if (runKey !== this.lastRunKey) {
      this.lastRunKey = runKey;
      this.resetRunFx();
    }

    this.ensureAmbient(layer);
    if (!this.paused) this.updateAmbient(dt, now);
    this.scanUpgrades(now);

    if (this.reveal && now > this.reveal.start + this.reveal.duration) this.reveal = null;
    var revealT = 1;
    if (this.reveal && this.reveal.layer === layer) {
      revealT = Math.max(0, Math.min(1, (now - this.reveal.start) / this.reveal.duration));
    }

    if (this.fxLevel !== 'off') this.drawFarStrands(now);
    if (this.fxLevel !== 'off') this.drawMotes(now);
    this.drawConnections(ctx, now, layer, nodes, st, revealT);
    this.drawNodes(ctx, now, layer, nodes, st, revealT);
    if (this.fxLevel !== 'off') this.drawSpores(now);
    if (this.fxLevel !== 'off') {
      this.drawEffects(ctx, now);
      this.drawParticles(ctx, now, dt);
    }
    this.drawFireflies(ctx, now, layer);
    this.drawPulseBorder(ctx, now, layer);
  };

  Renderer.prototype.updateAmbient = function (dt, now) {
    var a = this.ambient;
    if (!a || dt <= 0) return;
    var i;
    for (i = 0; i < a.motes.length; i++) {
      var m = a.motes[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y > 176) { m.y = 42; m.x = (m.x * 1.71 + 23) % W; }
      if (m.y < 38) m.y = 174;
      if (m.x < -2) m.x = W + 1;
      if (m.x > W + 2) m.x = -1;
    }
    for (i = 0; i < a.spores.length; i++) {
      var sp = a.spores[i];
      sp.x += (sp.vx + Math.sin(now / 1900 + sp.phase) * 2.2) * dt;
      sp.y += sp.vy * dt;
      if (sp.y < 38) { sp.y = 172; sp.x = (sp.x * 1.37 + 47) % W; }
      if (sp.x < -2) sp.x = W + 1;
      if (sp.x > W + 2) sp.x = -1;
    }
  };

  Renderer.prototype.drawFarStrands = function (now) {
    var a = this.ambient;
    if (!a) return;
    var ctx = this.ctx;
    for (var i = 0; i < a.strands.length; i++) {
      var s = a.strands[i];
      for (var x = 0; x < W; x += 16) {
        if ((x / 16 + i * 2) % 3 === 0) continue;
        var y = Math.round(s.y + Math.sin(now / 7600 + x * 0.045 + s.phase) * s.amp);
        px(ctx, x, y, 6, 1, s.color);
        if ((x + i * 48) % 96 === 0) {
          px(ctx, x + 4, y - 2, 1, 2, s.color);
        }
      }
    }
  };

  Renderer.prototype.drawMotes = function (now) {
    var a = this.ambient;
    if (!a) return;
    var ctx = this.ctx;
    for (var i = 0; i < a.motes.length; i++) {
      var m = a.motes[i];
      var tw = Math.sin(now / 1300 + m.phase) > -0.4 ? 1 : 0;
      if (!tw) continue;
      px(ctx, m.x, m.y, m.size, m.size, m.color);
    }
  };

  Renderer.prototype.drawSpores = function (now) {
    var a = this.ambient;
    if (!a) return;
    var ctx = this.ctx;
    for (var i = 0; i < a.spores.length; i++) {
      var s = a.spores[i];
      var tw = Math.sin(now / 700 + s.phase) > -0.3 ? 1 : 0;
      if (!tw) continue;
      px(ctx, s.x, s.y, s.size, s.size, s.color);
      if (s.size > 1) px(ctx, s.x - 1, s.y + 1, 1, 1, 6);
    }
  };

  Renderer.prototype.nodeScore = function (node) {
    if (!node.facilityId) return 0;
    var f = D.FACILITIES[node.facilityId];
    var score = node.level || 1;
    if (f.output) for (var r in f.output) score += f.output[r] * 100;
    if (f.layerBonus) score += 20;
    return score;
  };

  Renderer.prototype.drawConnections = function (ctx, now, layer, nodes, st, revealT) {
    var reveal = this.reveal && this.reveal.layer === layer;
    for (var i = 0; i < 6; i++) {
      var a = st.nodes[i], b = st.nodes[i + 1];
      var bothBuilt = nodes[i].facilityId && nodes[i + 1].facilityId;
      if (reveal) {
        line(ctx, a.x, a.y - 2, b.x, b.y - 2, 2, 1);
        var segLit = revealT * 7 > i + 0.15;
        if (segLit) {
          line(ctx, a.x, a.y - 2, b.x, b.y - 2, 5, 1);
          line(ctx, a.x, a.y - 1, b.x, b.y - 1, 6, 1);
        }
        continue;
      }
      if (!bothBuilt) {
        // 未殖民段保留暗色网络骨架，解锁动画结束后不会突然消失。
        line(ctx, a.x, a.y - 2, b.x, b.y - 2, 2, 1);
        continue;
      }
      line(ctx, a.x, a.y - 2, b.x, b.y - 2, 5, 1);
      line(ctx, a.x, a.y - 1, b.x, b.y - 1, 6, 1);
      if (this.connectionGlowUntil > now && this.connectionGlowKey === (layer + ':' + i)) {
        line(ctx, a.x, a.y - 3, b.x, b.y - 3, 7, 1);
        line(ctx, a.x, a.y, b.x, b.y, 7, 1);
      }
      var flowCount = this.fxLevel === 'high' ? 2 : (this.fxLevel === 'low' ? 1 : 0);
      if (!flowCount) continue;
      var dir = this.nodeScore(nodes[i + 1]) >= this.nodeScore(nodes[i]) ? 1 : -1;
      if (this.nodeScore(nodes[i + 1]) === this.nodeScore(nodes[i])) dir = (i % 2 === 0) ? 1 : -1;
      for (var k = 0; k < flowCount; k++) {
        var t = (now / 1500 + i * 0.17 + k * 0.46) % 1;
        if (dir < 0) t = 1 - t;
        var fx = a.x + (b.x - a.x) * t;
        var fy = a.y - 2 + (b.y - a.y) * t;
        px(ctx, fx - 1, fy - 1, 2, 2, k === 0 ? 7 : 8);
        if (this.fxLevel === 'high') {
          var tt = t - dir * 0.035;
          if (tt >= 0 && tt <= 1) {
            var tx = a.x + (b.x - a.x) * tt;
            var ty = a.y - 2 + (b.y - a.y) * tt;
            px(ctx, tx, ty, 1, 1, 6);
          }
        }
      }
    }
  };

  Renderer.prototype.scanUpgrades = function (now) {
    if (this.fxLevel === 'off') { this.upgradeCache = {}; return; }
    if (now - this.lastUpgradeScan < 600) return;
    this.lastUpgradeScan = now;
    var layer = this.game.ui.currentLayer;
    var nodes = this.game.run.strata[layer].nodes;
    var cache = {};
    for (var n = 0; n < 7; n++) {
      var node = nodes[n];
      if (!node.facilityId) continue;
      var f = D.FACILITIES[node.facilityId];
      if (!f || node.level >= f.maxLevel) continue;
      var cost = E.getFacilityUpgradeCost(this.game.run, this.game.meta, layer, n);
      if (cost && E.canAfford(this.game.run, cost)) cache[layer + ':' + n] = true;
    }
    this.upgradeCache = cache;
  };

  Renderer.prototype.drawNodes = function (ctx, now, layer, nodes, st, revealT) {
    for (var n = 0; n < 7; n++) {
      var node = nodes[n];
      var pos = st.nodes[n];
      var key = layer + ':' + n;
      var isHover = this.hover && this.hover.s === layer && this.hover.n === n;
      var isSelected = this.game.ui.selectedNode === n;
      var lit = !this.reveal || this.reveal.layer !== layer || n < revealT * 7;
      // 地面小丘
      px(ctx, pos.x - 10, pos.y - 2, 20, 4, lit ? 2 : 1);
      px(ctx, pos.x - 6, pos.y - 4, 12, 2, lit ? 3 : 2);
      if (!lit) {
        px(ctx, pos.x - 2, pos.y - 12, 4, 6, 2);
        drawNumber(ctx, n + 1, pos.x - 2, pos.y + 11, 2);
        continue;
      }
      if (!node.facilityId) {
        // 未殖民节点：明显变暗、无呼吸与粒子
        px(ctx, pos.x - 4, pos.y - 12, 8, 2, 3);
        px(ctx, pos.x - 1, pos.y - 15, 2, 8, 4);
        px(ctx, pos.x - 4, pos.y - 12, 8, 1, 2);
        if (isHover) this.drawBrackets(ctx, pos.x, pos.y, 12, 20, 7);
        if (isSelected) {
          this.drawBrackets(ctx, pos.x, pos.y, 14, 22, 8);
          this.drawBrackets(ctx, pos.x, pos.y, 11, 19, 7);
        }
        drawNumber(ctx, n + 1, pos.x - 2, pos.y + 11, isSelected ? 8 : 3);
        continue;
      }
      var fdef = D.FACILITIES[node.facilityId];
      // 设施阴影与轮廓
      px(ctx, pos.x - 15, pos.y + 7, 30, 3, 0);
      var glowColor = 6;
      if (fdef && fdef.output) {
        if (fdef.output.sugar) glowColor = 8;
        if (fdef.output.phosphate) glowColor = 7;
        if (fdef.output.spore) glowColor = 10;
        if (node.facilityId === 'beacon' || node.facilityId === 'altar') glowColor = 8;
      }
      // 缓慢呼吸的生产光；关闭特效时只留下静态暗线，不参与动画
      var breathe = 0.5 + 0.5 * Math.sin(now / 1250 + n * 1.7 + layer);
      var glow = this.fxLevel === 'off' ? 3 : (breathe > 0.55 ? glowColor : 5);
      px(ctx, pos.x - 10, pos.y + 7, 20, 1, glow);
      if (this.fxLevel !== 'off' && breathe > 0.72) {
        px(ctx, pos.x - 14, pos.y + 8, 4, 1, glowColor);
        px(ctx, pos.x + 10, pos.y + 8, 4, 1, glowColor);
      }
      ctx.drawImage(SPRITES[node.facilityId] || SPRITES.gland, pos.x - 16, pos.y - 24, 32, 32);
      // 等级标记
      var tier = Math.floor(node.level / 5);
      for (var t = 0; t < tier; t++) {
        px(ctx, pos.x - 12 + t * 6, pos.y + 8, 3, 2, t >= 4 ? 8 : 7);
      }
      // 高等级光点
      if (this.fxLevel !== 'off' && node.level >= 5) {
        var hi = Math.sin(now / 700 + n) > 0 ? 7 : 6;
        px(ctx, pos.x + 9, pos.y - 22, 2, 2, hi);
      }
      if (node.level >= 20) {
        px(ctx, pos.x - 17, pos.y - 25, 3, 2, 8);
        px(ctx, pos.x + 14, pos.y - 25, 3, 2, 8);
        px(ctx, pos.x - 17, pos.y + 3, 3, 2, 8);
        px(ctx, pos.x + 14, pos.y + 3, 3, 2, 8);
      }
      if (this.game.run.flags.hat) {
        ctx.drawImage(SPRITES.hat, pos.x - 16, pos.y - 38, 32, 32);
      }
      // 生产脉冲：每隔数秒向外扩散一次
      if (this.fxLevel === 'high') {
        if (!this.nodePulseAt[key]) this.nodePulseAt[key] = now + 1400 + ((n * 370 + layer * 911) % 2100);
        if (now >= this.nodePulseAt[key]) {
          this.spawnRing(pos.x, pos.y - 8, 7, 20, 0.3);
          this.nodePulseAt[key] = now + 2900 + ((n * 271 + layer * 433) % 1500);
        }
      }
      // 可升级节点的间歇边角闪光
      if (this.upgradeCache[key] && this.fxLevel === 'high') {
        var phase = (now + n * 333 + layer * 177) % 2300;
        if (phase < 170) {
          px(ctx, pos.x - 18, pos.y - 26, 3, 1, 8);
          px(ctx, pos.x - 18, pos.y - 23, 1, 3, 8);
          px(ctx, pos.x + 15, pos.y - 26, 3, 1, 7);
          px(ctx, pos.x + 17, pos.y - 23, 1, 3, 7);
        }
      }
      if (isHover && !isSelected) this.drawBrackets(ctx, pos.x, pos.y, 18, 30, 7);
      if (isSelected) {
        this.drawBrackets(ctx, pos.x, pos.y, 20, 32, 8);
        this.drawBrackets(ctx, pos.x, pos.y, 16, 28, 7);
        var halo = Math.floor(now / 650) % 2 === 0;
        if (halo) {
          px(ctx, pos.x - 12, pos.y + 10, 3, 1, 7);
          px(ctx, pos.x + 9, pos.y + 10, 3, 1, 7);
        }
      }
      drawNumber(ctx, n + 1, pos.x - 2, pos.y + 11, isSelected ? 8 : 4);
    }
  };

  Renderer.prototype.drawEffects = function (ctx, now) {
    for (var i = 0; i < this.effects.length; i++) {
      var e = this.effects[i];
      if (!e.active || now < e.start) continue;
      var p = (now - e.start) / (e.dur * 1000);
      if (p >= 1) { e.active = false; continue; }
      if (e.type === 'flash') {
        px(ctx, e.x - 16, e.y - 24, 32, 1, 11);
        px(ctx, e.x - 16, e.y + 7, 32, 1, 11);
        px(ctx, e.x - 16, e.y - 24, 1, 32, 11);
        px(ctx, e.x + 15, e.y - 24, 1, 32, 11);
        px(ctx, e.x - 13, e.y - 21, 2, 2, 7);
        px(ctx, e.x + 11, e.y - 21, 2, 2, 7);
        continue;
      }
      var r = Math.round(e.r0 + (e.r1 - e.r0) * p);
      var c = p < 0.55 ? e.color : 6;
      px(ctx, e.x - r, e.y - r, r * 2, 1, c);
      px(ctx, e.x - r, e.y + r, r * 2, 1, c);
      px(ctx, e.x - r, e.y - r, 1, r * 2, c);
      px(ctx, e.x + r, e.y - r, 1, r * 2, c);
      if (r > 9) {
        px(ctx, e.x - r, e.y - r, 2, 2, c);
        px(ctx, e.x + r - 1, e.y - r, 2, 2, c);
        px(ctx, e.x - r, e.y + r - 1, 2, 2, c);
        px(ctx, e.x + r - 1, e.y + r - 1, 2, 2, c);
      }
    }
  };

  Renderer.prototype.drawParticles = function (ctx, now, dt) {
    for (var i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      var c = p.life < p.maxLife * 0.35 ? 5 : p.color;
      px(ctx, p.x, p.y, p.size, p.size, c);
    }
  };

  Renderer.prototype.drawFireflies = function (ctx, now, layer) {
    this.fireflies = [];
    var base = [[44, 62], [154, 52], [270, 66], [226, 150], [94, 146]];
    var count = this.fxLevel === 'off' ? 3 : (this.fxLevel === 'low' ? 2 : 3);
    for (var f = 0; f < count; f++) {
      var bx = base[f % base.length][0] + layer * 7;
      var by = base[f % base.length][1] + (this.fxLevel === 'off' ? 0 : Math.sin(now / 900 + f * 2) * 5);
      var fx = bx + (this.fxLevel === 'off' ? 0 : Math.sin(now / 1700 + f) * 9);
      var fy = by + (this.fxLevel === 'off' ? 0 : Math.cos(now / 1300 + f) * 3);
      this.fireflies.push({ x: fx, y: fy });
      var glow = this.fxLevel === 'off' ? 6 : (Math.sin(now / 300 + f) > 0 ? 7 : 6);
      px(ctx, fx - 1, fy - 1, 3, 3, glow);
      px(ctx, fx + 2, fy, 1, 1, 8);
      px(ctx, fx, fy + 2, 1, 1, 5);
    }
  };

  Renderer.prototype.drawPulseBorder = function (ctx, now, layer) {
    var active = this.game.run.pulse.activeUntil > Date.now() && this.game.run.pulse.activeLayer === layer;
    var flash = this.pulseFlashUntil > now;
    if (!active && !flash) return;
    var c = flash ? 8 : 7;
    px(ctx, 0, 0, W, 1, c);
    px(ctx, 0, H - 1, W, 1, c);
    px(ctx, 0, 0, 1, H, flash ? 8 : 6);
    px(ctx, W - 1, 0, 1, H, flash ? 8 : 6);
    if (flash) {
      for (var i = 0; i < 6; i++) {
        px(ctx, (i * 58 + now / 20) % W, 0, 2, 1, 11);
      }
    }
  };

  Renderer.prototype.drawBrackets = function (ctx, x, y, halfW, height, c) {
    var top = y - height;
    var w = halfW;
    var h = height;
    px(ctx, x - w, top, 5, 1, c); px(ctx, x - w, top, 1, 5, c);
    px(ctx, x + w - 4, top, 5, 1, c); px(ctx, x + w - 1, top, 1, 5, c);
    px(ctx, x - w, y + 4, 5, 1, c); px(ctx, x - w, y, 1, 5, c);
    px(ctx, x + w - 4, y + 4, 5, 1, c); px(ctx, x + w - 1, y, 1, 5, c);
  };

  root.MushRenderer = { Renderer: Renderer, SPRITES: SPRITES, drawBackground: drawBackground, makeSprite: makeSprite };
})(typeof globalThis !== 'undefined' ? globalThis : this);
