/* 菌络：地下森林 — DOM 界面 */
(function (root) {
  'use strict';
  var D = root.MushData;
  var E = root.MushEconomy;
  var R = root.MushRenderer;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n) { return E.formatNumber(n, this && this.game ? this.game.meta.settings.numberFormat : 'sci'); }
  function pct(n) { return Math.floor(n * 100) + '%'; }
  function durationText(sec) {
    sec = Math.max(0, Math.floor(sec));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h > 0) return h + '小时' + (m ? m + '分' : '');
    if (m > 0) return m + '分' + (s ? s + '秒' : '');
    return s + '秒';
  }
  function dateText(ts) {
    if (!ts) return '—';
    var d = new Date(ts);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function icon(id, cls) { return '<canvas class="' + (cls || 'res-icon') + '" data-icon="' + esc(id) + '" width="16" height="16"></canvas>'; }

  function UI(game, renderer) {
    this.game = game;
    this.renderer = renderer;
    this.modal = null;
    this.modalKind = null;
    this.modalData = null;
    this.sideDirty = true;
    this.lastSideRefresh = 0;
    this.ritualTimer = null;
    this.creditsTimer = null;
    this.pendingImport = null;
    this.helpTab = 'basics';
    this.codexTab = 'all';
    this.achTab = 'all';
    this.fxLevel = (game.meta.settings && game.meta.settings.fxLevel) || 'high';
    this.lastResources = {};
    this.gainAcc = {};
    this.lastGainFlush = 0;
    this.lastFloatAt = {};
    this.lastResFlash = {};
    this.lastPipUpdate = 0;
    this.unreadAchievements = 0;
    this.achievementQueue = [];
    this.achievementShowing = false;
    this.hoverText = null;
    this.pipState = {};
    this.init();
  }

  UI.prototype.init = function () {
    var self = this;
    this.el = {
      resources: document.getElementById('resource-bar'),
      season: document.getElementById('season-chip'),
      layerTabs: document.getElementById('layer-tabs'),
      sceneMeta: document.getElementById('scene-meta'),
      sceneHint: document.getElementById('scene-hint'),
      sideTabs: document.getElementById('side-tabs'),
      sideContent: document.getElementById('side-content'),
      goalTitle: document.getElementById('goal-title'),
      goalDetail: document.getElementById('goal-detail'),
      goalAction: document.getElementById('goal-action'),
      pulseBtn: document.getElementById('btn-pulse'),
      pulseFill: document.getElementById('pulse-fill'),
      pulseCount: document.getElementById('pulse-count'),
      pulseStatus: document.getElementById('pulse-status'),
      mother: document.getElementById('btn-mother'),
      ritual: document.getElementById('btn-ritual'),
      save: document.getElementById('btn-save'),
      saveStatus: document.getElementById('save-status'),
      toast: document.getElementById('toasts'),
      fxLayer: document.getElementById('fx-layer'),
      modalRoot: document.getElementById('modal-root'),
      title: document.getElementById('title-screen'),
      start: document.getElementById('btn-start'),
      titleHelp: document.getElementById('btn-title-help'),
      titleClear: document.getElementById('btn-title-clear'),
      titleScreen: document.getElementById('title-screen')
    };
    this.buildResources();
    this.buildLayerTabs();
    this.buildTabPips();
    this.snapshotResources();
    this.bind();
    this.applyFxLevel(this.fxLevel, true);
    this.render();
    this.renderer.onSelect = function (s, n) {
      self.game.ui.currentLayer = s;
      self.game.ui.selectedNode = n;
      self.game.ui.tab = 'build';
      self.setTab('build');
      self.markDirty();
      self.renderer.draw(performance.now());
    };
    this.renderer.onHover = function (info) {
      self.hoverText = info ? info.text : null;
      self.updateFast();
    };
    this.renderer.draw(performance.now());
  };

  UI.prototype.snapshotResources = function () {
    var r = this.game.run.resources;
    for (var i = 0; i < D.RESOURCE_ORDER.length; i++) {
      var id = D.RESOURCE_ORDER[i];
      this.lastResources[id] = r[id] || 0;
      this.gainAcc[id] = 0;
    }
    this.lastGainFlush = performance.now();
  };

  UI.prototype.buildTabPips = function () {
    var buttons = this.el.sideTabs.querySelectorAll('button[data-tab]');
    for (var i = 0; i < buttons.length; i++) {
      if (buttons[i].querySelector('.tab-pip')) continue;
      var pip = document.createElement('i');
      pip.className = 'tab-pip hidden';
      buttons[i].appendChild(pip);
    }
    var ach = document.getElementById('btn-achievements');
    if (ach && !ach.querySelector('.tab-pip')) {
      var ap = document.createElement('i');
      ap.className = 'tab-pip achievement-pip hidden';
      ach.appendChild(ap);
    }
  };

  UI.prototype.applyFxLevel = function (level, initial) {
    if (level !== 'high' && level !== 'low' && level !== 'off') level = 'high';
    this.fxLevel = level;
    this.game.meta.settings.fxLevel = level;
    document.body.dataset.fx = level;
    if (this.renderer && this.renderer.setFxLevel) {
      this.renderer.setFxLevel(level, !!this.game.meta.settings.reducedMotion);
    }
    if (!initial) {
      this.game.save(false);
      this.markDirty();
      this.updateFast();
      this.render();
    }
  };


  UI.prototype.buildResources = function () {
    var html = '';
    for (var i = 0; i < D.RESOURCE_ORDER.length; i++) {
      var r = D.RESOURCES[D.RESOURCE_ORDER[i]];
      html += '<div class="res-chip" data-res="' + r.id + '" title="' + esc(r.name) + '：' + esc(r.desc) + '">' +
        icon(r.icon, 'res-icon') +
        '<div class="res-main"><div class="res-top"><span class="res-name">' + esc(r.name) + '</span><b class="res-value" id="res-' + r.id + '">0</b></div>' +
        '<span class="res-rate" id="rate-' + r.id + '">+0/s</span></div></div>';
    }
    this.el.resources.innerHTML = html;
    this.paintIcons(this.el.resources);
  };

  UI.prototype.buildLayerTabs = function () {
    var html = '';
    for (var i = 0; i < D.STRATA.length; i++) {
      html += '<button class="layer-tab" data-layer="' + i + '" role="tab">' +
        '<span class="dot"></span>' + (i + 1) + ' ' + esc(D.STRATA[i].short) + '<span class="lock">锁</span></button>';
    }
    this.el.layerTabs.innerHTML = html;
  };

  UI.prototype.bind = function () {
    var self = this;
    this.el.layerTabs.addEventListener('click', function (e) {
      var b = e.target.closest('.layer-tab');
      if (!b) return;
      var i = Number(b.dataset.layer);
      if (self.game.run.strata[i].unlocked) {
        self.game.ui.currentLayer = i;
        self.game.ui.selectedNode = null;
        self.markDirty();
        self.renderer.resize();
        self.renderer.draw(performance.now());
        self.updateFast();
      } else {
        self.openUnlock(i);
      }
    });
    this.el.sideTabs.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-tab]');
      if (!b) return;
      self.setTab(b.dataset.tab);
    });
    this.el.sideContent.addEventListener('click', function (e) {
      var b = e.target.closest('[data-action]');
      if (!b || b.disabled) return;
      self.handleSideAction(b.dataset, b);
    });
    this.el.pulseBtn.addEventListener('click', function () { self.game.usePulse(self.game.ui.currentLayer); self.markDirty(); self.updateFast(); });
    this.el.save.addEventListener('click', function () { self.game.save(true); self.updateSaveStatus(); });
    this.el.goalAction.addEventListener('click', function () { self.handleGoalAction(); });
    this.el.mother.addEventListener('click', function () { self.openPrestige(); });
    this.el.ritual.addEventListener('click', function () { self.openRitual(); });
    document.getElementById('btn-achievements').addEventListener('click', function () { self.openAchievements(); });
    document.getElementById('btn-codex').addEventListener('click', function () { self.openCodex(); });
    document.getElementById('btn-help').addEventListener('click', function () { self.openHelp(); });
    document.getElementById('btn-settings').addEventListener('click', function () { self.openSettings(); });
    this.el.start.addEventListener('click', function () { self.startGame(); });
    this.el.titleHelp.addEventListener('click', function () { self.openHelp(); });
    this.el.titleClear.addEventListener('click', function () {
      self.openConfirm({
        title: '删除旧存档', danger: true, requireText: '重置',
        body: '<p>这会删除本地存档，包括成就、图鉴和基因。此操作不可撤销。</p><p class="warn-box">如果还想保留，请先在设置中导出存档。</p>',
        confirmLabel: '删除并重新开始',
        onConfirm: function () { window.__NO_SAVE__ = true; root.MushSave.clear(); location.reload(); }
      });
    });
    document.getElementById('modal-root').addEventListener('click', function (e) {
      var overlay = e.target.closest('.modal-overlay');
      if (!overlay) return;
      if (e.target === overlay) { self.closeModal(); return; }
      var b = e.target.closest('[data-act]');
      if (!b) return;
      self.handleModalAction(b.dataset, b);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { self.closeModal(); return; }
      var tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (!self.el.title.classList.contains('gone')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        self.game.usePulse(self.game.ui.currentLayer);
        self.markDirty(); self.updateFast();
      } else if (/^[1-5]$/.test(e.key)) {
        var idx = Number(e.key) - 1;
        if (self.game.run.strata[idx].unlocked) {
          self.game.ui.currentLayer = idx;
          self.game.ui.selectedNode = null;
          self.markDirty();
          self.renderer.resize();
          self.renderer.draw(performance.now());
          self.updateFast();
        }
      } else if (e.key === 'b' || e.key === 'B') self.setTab('build');
      else if (e.key === 'u' || e.key === 'U') self.setTab('upgrades');
      else if (e.key === 'c' || e.key === 'C') self.setTab('contracts');
      else if (e.key === 'g' || e.key === 'G') self.setTab('genes');
    });

    this.game.on('toast', function (t) { self.toast(t.text, t.kind); });
    this.game.on('offline', function (r) { self.pendingOffline = r; });
    this.game.on('clear', function (p) { self.openEnding(p); });
    this.game.on('purchase', function () { self.markDirty(); self.updateFast(); });
    this.game.on('unlock', function () { self.markDirty(); self.updateLayerTabs(); });
    this.game.on('contract', function () { self.markDirty(); });
    this.game.on('gene', function () { self.markDirty(); });
    this.game.on('achievement', function (a) { self.markDirty(); self.showAchievement(a); });
    this.game.on('ritualStart', function () { if (self.modalKind === 'ritual') self.renderRitualModal(); });
    this.game.on('ritualChain', function () { if (self.modalKind === 'ritual') self.renderRitualModal(); });
  };

  UI.prototype.startGame = function () {
    this.el.title.classList.add('gone');
    this.game.meta.flags.seenIntro = true;
    this.game.save(false);
    var self = this;
    setTimeout(function () {
      self.renderer.resize();
      self.renderer.draw(performance.now());
    }, 60);
    this.renderer.resize();
    this.renderer.draw(performance.now());
    if (!this.game.meta.stats._introShown) {
      this.game.meta.stats._introShown = true;
      this.game.save(false);
      this.openModal({
        title: '第一次生长', size: 'small',
        body: '<p>你是一株从倒木里醒来的菌丝。点击场景中的节点，选择设施建造；设施会自动生产资源。</p>' +
          '<ul><li>顶部四种资源：糖、菌丝、磷、孢子。</li><li>左下角脉冲可以短时间强化当前层，按空格也可以。</li><li>每层 7 个节点，覆盖度达标后解锁下一层。</li><li>离线最多累计 8 小时收益，回来会显示明细。</li></ul>' +
          '<p class="info-box">没有失败。建错了可以拆除并返还 80% 资源；孢子季会保留成就、图鉴和基因。</p>',
        footer: '<button class="small-btn primary" data-act="close">开始生长</button>',
        onClose: function () { self.checkPendingOffline(); }
      });
    } else {
      this.checkPendingOffline();
    }
    this.updateFast();
  };

  UI.prototype.checkPendingOffline = function () {
    if (this.pendingOffline) {
      var r = this.pendingOffline;
      this.pendingOffline = null;
      this.showOffline(r);
    }
  };

  UI.prototype.paintIcons = function (container) {
    if (!container) return;
    var canvases = container.querySelectorAll('canvas[data-icon]');
    for (var i = 0; i < canvases.length; i++) {
      var cv = canvases[i];
      var id = cv.dataset.icon;
      var spr = R.SPRITES[id] || R.SPRITES[id + 'Icon'] || R.SPRITES.gland;
      var ctx = cv.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 16, 16);
      if (spr) ctx.drawImage(spr, 0, 0);
    }
  };

  UI.prototype.markDirty = function () { this.sideDirty = true; };

  UI.prototype.setTab = function (tab) {
    this.game.ui.tab = tab;
    var buttons = this.el.sideTabs.querySelectorAll('button[data-tab]');
    for (var i = 0; i < buttons.length; i++) buttons[i].classList.toggle('active', buttons[i].dataset.tab === tab);
    this.markDirty();
    this.renderSide();
  };

  UI.prototype.updateLayerTabs = function () {
    var buttons = this.el.layerTabs.querySelectorAll('.layer-tab');
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      var unlocked = this.game.run.strata[i].unlocked;
      b.classList.toggle('locked', !unlocked);
      b.classList.toggle('active', i === this.game.ui.currentLayer);
      var lock = b.querySelector('.lock');
      if (lock) lock.style.display = unlocked ? 'none' : 'inline';
      var dot = b.querySelector('.dot');
      if (dot) dot.style.background = unlocked ? (i === this.game.ui.currentLayer ? 'var(--sugar)' : 'var(--hypha)') : '#5d5144';
    }
  };

  UI.prototype.render = function () {
    this.updateLayerTabs();
    this.updateFast();
    this.renderSide();
  };

  UI.prototype.updateFast = function () {
    if (!this.game || !this.game.run) return;
    var g = this.game, run = g.run, rates = g.currentRates || g.getRates();
    var mode = g.meta.settings.numberFormat;
    for (var i = 0; i < D.RESOURCE_ORDER.length; i++) {
      var r = D.RESOURCE_ORDER[i];
      var val = document.getElementById('res-' + r);
      var rate = document.getElementById('rate-' + r);
      if (val) val.textContent = E.formatNumber(run.resources[r] || 0, mode);
      if (rate) {
        var txt = '+' + E.formatNumber(rates.total[r] || 0, mode) + '/s';
        if (r === 'spore' && rates.limitedBy) txt += ' · 受' + (rates.limitedBy === 'sugar' ? '糖' : '磷') + '限制';
        rate.textContent = txt;
      }
    }
    this.trackResourceFeedback(run, rates);
    this.el.season.textContent = '第 ' + run.season + ' 季 · 第 ' + g.clearDay() + ' 天';
    var max = run.pulse.maxCharges || 1;
    var charges = Math.floor(run.pulse.charges || 0);
    this.el.pulseCount.textContent = charges + ' / ' + max;
    var active = run.pulse.activeUntil > Date.now();
    var fill = active ? Math.max(0, (run.pulse.activeUntil - Date.now()) / (D.PULSE_DURATION * 1000)) : (run.pulse.charges / max);
    this.el.pulseFill.style.width = Math.max(0, Math.min(1, fill)) * 100 + '%';
    this.el.pulseBtn.disabled = (run.pulse.charges || 0) < 1;
    this.el.pulseBtn.innerHTML = active ? '脉冲中…' : '施放脉冲 <kbd>Space</kbd>';
    this.el.pulseBtn.classList.remove('can-breathe');
    if (active) {
      this.el.pulseStatus.textContent = '当前层 +' + Math.round((D.PULSE_BASE + (rates.effects.pulseEffect || 0)) * 100) + '% · 剩余 ' + Math.ceil((run.pulse.activeUntil - Date.now()) / 1000) + 's';
    } else if ((run.pulse.charges || 0) < max) {
      this.el.pulseStatus.textContent = '充能 ' + Math.floor((run.pulse.charges || 0) * 100) + '%';
    } else {
      this.el.pulseStatus.textContent = '对当前层生效 10 秒';
    }
    var layer = D.STRATA[g.ui.currentLayer];
    var cov = E.coverage(run, g.ui.currentLayer);
    this.el.sceneMeta.textContent = layer.name + ' · 覆盖 ' + Math.floor(cov * 100) + '%';
    this.el.sceneHint.textContent = this.hoverText || (layer.subtitle + ' · 点击节点建造或升级');

    var goal = g.getGoal();
    this.el.goalTitle.textContent = goal.title;
    this.el.goalDetail.textContent = goal.detail;
    var actionMap = { pulse: '施放脉冲', unlock: '解锁', next: '查看条件', prestige: '孢子季', ritual: '开始回流', altar: '去树根层', free: '继续', grow: '' };
    var showGoalAction = false;
    if (goal.action && actionMap[goal.action] !== undefined) {
      if (goal.action === 'grow' || !actionMap[goal.action]) {
        this.el.goalAction.classList.add('hidden');
      } else {
        this.el.goalAction.classList.remove('hidden');
        this.el.goalAction.textContent = actionMap[goal.action];
        showGoalAction = true;
      }
    } else {
      this.el.goalAction.classList.add('hidden');
    }
    this.el.goalAction.classList.toggle('primary', showGoalAction);
    this.el.goalAction.classList.toggle('can-breathe', showGoalAction && this.fxLevel === 'high');
    var showMother = !run.cleared && (run.motherBed || (run.strata[2].unlocked && E.coverage(run, 2) >= 0.85));
    this.el.mother.classList.toggle('hidden', !showMother);
    this.el.mother.textContent = run.motherBed ? '进入孢子季' : '孢子母床';
    this.el.mother.classList.toggle('ritual', !run.motherBed);
    this.el.mother.classList.toggle('primary', run.motherBed);
    var showRitual = E.ritualAvailable(run, g.meta) || run.ritual.status === 'active' || run.ritual.status === 'chain' || run.ritual.status === 'done';
    this.el.ritual.classList.toggle('hidden', !showRitual);
    this.el.ritual.textContent = run.ritual.status === 'done' ? '结局' : (run.ritual.status === 'active' || run.ritual.status === 'chain' ? '大回流进行中' : '大回流');
    this.updatePips();
    this.updateSaveStatus();

    if (this.sideDirty || Date.now() - this.lastSideRefresh > 1800) {
      var tab = g.ui.tab;
      if (!this.sideDirty && (tab === 'build' || tab === 'upgrades' || tab === 'contracts')) this.sideDirty = true;
      if (this.sideDirty) this.renderSide();
    }
  };

  UI.prototype.trackResourceFeedback = function (run, rates) {
    var now = performance.now();
    if (!this.lastGainFlush) this.lastGainFlush = now;
    for (var i = 0; i < D.RESOURCE_ORDER.length; i++) {
      var r = D.RESOURCE_ORDER[i];
      var cur = run.resources[r] || 0;
      var prev = this.lastResources[r];
      if (prev === undefined) { this.lastResources[r] = cur; continue; }
      var diff = cur - prev;
      if (diff > 0) this.gainAcc[r] = (this.gainAcc[r] || 0) + diff;
      this.lastResources[r] = cur;
    }
    if (now - this.lastGainFlush < 900) return;
    this.lastGainFlush = now;
    var changed = false;
    for (var j = 0; j < D.RESOURCE_ORDER.length; j++) {
      var id = D.RESOURCE_ORDER[j];
      var gain = this.gainAcc[id] || 0;
      this.gainAcc[id] = 0;
      if (gain <= 0.01) continue;
      var stock = run.resources[id] || 0;
      var big = stock > 0 && gain >= stock * 0.08;
      var minGain = Math.max(0.05, stock * 0.001);
      var canShow = this.fxLevel === 'high' || (this.fxLevel === 'low' && big);
      if (!canShow || gain < minGain) continue;
      if (now - (this.lastFloatAt[id] || 0) < 2200) continue;
      this.lastFloatAt[id] = now;
      this.spawnResourceFloat(id, gain, big);
      this.flashResourceChip(id, big);
      changed = true;
    }
  };

  UI.prototype.spawnResourceFloat = function (r, amount, big) {
    if (!this.el.fxLayer || document.getElementById('title-screen').classList.contains('gone') === false) return;
    var chip = document.querySelector('.res-chip[data-res="' + r + '"]');
    if (!chip) return;
    var rect = chip.getBoundingClientRect();
    if (!rect.width) return;
    var el = document.createElement('span');
    el.className = 'fx-float' + (big ? ' big' : '') + ' fx-' + r;
    el.textContent = '+' + E.formatNumber(amount, this.game.meta.settings.numberFormat);
    el.style.left = Math.round(rect.left + rect.width * 0.62) + 'px';
    el.style.top = Math.round(rect.bottom + 1) + 'px';
    this.el.fxLayer.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1050);
    while (this.el.fxLayer.children.length > 4) this.el.fxLayer.removeChild(this.el.fxLayer.firstChild);
  };

  UI.prototype.flashResourceChip = function (r, big) {
    if (this.fxLevel === 'off') return;
    var chip = document.querySelector('.res-chip[data-res="' + r + '"]');
    if (!chip) return;
    var now = performance.now();
    if (now - (this.lastResFlash[r] || 0) < 700) return;
    this.lastResFlash[r] = now;
    chip.classList.remove('gain', 'big-gain');
    void chip.offsetWidth;
    chip.classList.add(big ? 'big-gain' : 'gain');
    setTimeout(function () { chip.classList.remove('gain', 'big-gain'); }, 420);
  };

  UI.prototype.updatePips = function (force) {
    var now = performance.now();
    if (!force && now - this.lastPipUpdate < 700) return;
    this.lastPipUpdate = now;
    var g = this.game;
    var run = g.run;
    var affordableUpgrade = false;
    for (var i = 0; i < D.UPGRADES.length; i++) {
      var u = D.UPGRADES[i];
      if (run.upgrades[u.id] || !E.upgradeAvailable(run, u.id)) continue;
      if (E.canAfford(run, E.getUpgradeCost(run, g.meta, u.id))) { affordableUpgrade = true; break; }
    }
    var offers = !!(run.contractOffers && run.contractOffers.length);
    var geneReady = false;
    var point = g.meta.genePoints || 0;
    for (var j = 0; j < D.GENES.length; j++) {
      var gn = D.GENES[j];
      if (g.meta.genes[gn.id]) continue;
      if ((gn.req || []).some(function (rid) { return !g.meta.genes[rid]; })) continue;
      if (point >= gn.cost) { geneReady = true; break; }
    }
    var states = { upgrades: affordableUpgrade, contracts: offers, genes: geneReady };
    var buttons = this.el.sideTabs.querySelectorAll('button[data-tab]');
    for (var k = 0; k < buttons.length; k++) {
      var tab = buttons[k].dataset.tab;
      var pip = buttons[k].querySelector('.tab-pip');
      if (!pip) continue;
      var show = !!states[tab] && g.ui.tab !== tab;
      pip.classList.toggle('hidden', !show);
    }
    var ap = document.querySelector('#btn-achievements .tab-pip');
    if (ap) ap.classList.toggle('hidden', this.unreadAchievements <= 0);
  };

  UI.prototype.showAchievement = function (a) {
    if (!a) return;
    this.unreadAchievements += 1;
    if (this.achievementShowing) {
      this.achievementQueue.push(a);
      this.updatePips(true);
      return;
    }
    this.displayAchievement(a);
  };

  UI.prototype.displayAchievement = function (a) {
    var self = this;
    this.achievementShowing = true;
    var el = document.createElement('div');
    el.className = 'achievement-pop';
    el.innerHTML = '<div class="ach-badge-px">◆</div><div class="ach-copy"><b>成就解锁</b><span>' + esc(a.name) + '</span><em>' + esc(a.desc) + (a.reward ? ' · ' + esc(a.reward) : '') + '</em></div><div class="ach-sparks"><i></i><i></i><i></i><i></i></div>';
    this.el.toast.appendChild(el);
    while (this.el.toast.querySelectorAll('.toast').length > 2) {
      var old = this.el.toast.querySelector('.toast');
      if (!old) break;
      this.el.toast.removeChild(old);
    }
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
      self.achievementShowing = false;
      if (self.achievementQueue.length) {
        self.displayAchievement(self.achievementQueue.shift());
      }
      self.updatePips(true);
    }, 4200);
    this.updatePips(true);
  };

  UI.prototype.updateSaveStatus = function () {
    var t = this.game.lastSavedAt ? new Date(this.game.lastSavedAt) : null;
    this.el.saveStatus.textContent = t ? '已保存 ' + String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0') : '自动保存已开启';
  };

  UI.prototype.toast = function (text, kind) {
    if (kind === 'achievement') return; // 由 game.achievement 事件生成结构化徽章通知
    var div = document.createElement('div');
    div.className = 'toast ' + (kind || 'info');
    div.textContent = text;
    this.el.toast.appendChild(div);
    var maxNormal = this.achievementShowing ? 2 : 3;
    while (this.el.toast.querySelectorAll('.toast').length > maxNormal) {
      var old = this.el.toast.querySelector('.toast');
      if (!old) break;
      this.el.toast.removeChild(old);
    }
    setTimeout(function () {
      if (div.parentNode) div.parentNode.removeChild(div);
    }, 3200);
  };

  UI.prototype.handleGoalAction = function () {
    var goal = this.game.getGoal();
    var self = this;
    if (goal.action === 'pulse') this.game.usePulse(this.game.ui.currentLayer);
    else if (goal.action === 'unlock') this.openUnlock(goal.sIdx || E.highestUnlocked(this.game.run) + 1);
    else if (goal.action === 'next') this.openUnlock(goal.sIdx || E.highestUnlocked(this.game.run) + 1);
    else if (goal.action === 'prestige') this.openPrestige();
    else if (goal.action === 'ritual') this.openRitual();
    else if (goal.action === 'altar') {
      this.game.ui.currentLayer = 4;
      this.markDirty();
      this.renderer.draw(performance.now());
      this.toast('在世界树根选择一个节点，建造母菌祭坛。', 'info');
    } else if (goal.action === 'free') this.openEnding({ day: this.game.meta.stats.bestClearDays || this.game.clearDay(), perfect: false });
    this.updateFast();
  };

  UI.prototype.handleSideAction = function (data, el) {
    var g = this.game;
    var s = Number(data.s), n = Number(data.n);
    if (data.action === 'select-node') {
      g.ui.currentLayer = s;
      g.ui.selectedNode = n;
      this.markDirty(); this.setTab('build');
      this.renderer.draw(performance.now());
    } else if (data.action === 'clear-node') {
      g.ui.selectedNode = null;
      this.markDirty();
    } else if (data.action === 'build') {
      g.purchaseBuild(s, n, data.fid);
      this.markDirty();
    } else if (data.action === 'upgrade-facility') {
      g.upgradeFacility(s, n, data.amount || 1);
      this.markDirty();
    } else if (data.action === 'sell') {
      var self = this;
      var node = g.run.strata[s].nodes[n];
      this.openConfirm({
        title: '拆除设施', danger: true,
        body: '<p>拆除后会返还 80% 已投入资源，节点会重新变成空地。</p>',
        confirmLabel: '拆除',
        onConfirm: function () { g.sellFacility(s, n); self.closeModal(); self.markDirty(); }
      });
    } else if (data.action === 'buy-upgrade') {
      g.purchaseUpgrade(data.id);
      this.markDirty();
    } else if (data.action === 'choose-contract') {
      g.chooseContract(data.id);
      this.markDirty();
    } else if (data.action === 'resign-contract') {
      var self2 = this;
      this.openConfirm({
        title: '重签契约', body: '<p>断开会重新生成 3 个契约选项。本季只能免费重签一次。</p>', confirmLabel: '重签',
        onConfirm: function () { g.resignContract(data.id); self2.closeModal(); self2.markDirty(); }
      });
    } else if (data.action === 'buy-gene') {
      g.buyGene(data.id);
      this.markDirty();
    } else if (data.action === 'open-codex') {
      this.openCodex();
    } else if (data.action === 'open-mother') {
      this.openPrestige();
    } else if (data.action === 'amount') {
      g.ui.buyAmount = data.amount === 'max' ? 'max' : Number(data.amount);
      this.markDirty(); this.renderSide();
    } else if (data.action === 'unlock') {
      this.openUnlock(Number(data.sIdx));
    } else if (data.action === 'rename-mother') {
      var self3 = this;
      this.openModal({
        title: '给母菌起名', size: 'small',
        body: '<p>母菌会记住这个名字，之后每周目都可以改。</p><div class="field"><label>名字（最多 12 个字符）</label><input id="mother-name-input" maxlength="12" value="' + esc(g.meta.motherName) + '"></div>',
        footer: '<button class="small-btn" data-act="close">取消</button><button class="small-btn" data-act="save-mother-name">保存</button>',
        onOpen: function (rootEl) {
          var input = rootEl.querySelector('#mother-name-input');
          if (input) input.focus();
        },
        onClose: function () { }
      });
    }
    this.updateFast();
  };

  UI.prototype.renderSide = function () {
    if (!this.game || !this.game.run) return;
    this.sideDirty = false;
    this.lastSideRefresh = Date.now();
    var tab = this.game.ui.tab;
    var scroll = this.el.sideContent.scrollTop;
    var html = '';
    if (tab === 'build') html = this.sideBuild();
    else if (tab === 'upgrades') html = this.sideUpgrades();
    else if (tab === 'contracts') html = this.sideContracts();
    else if (tab === 'genes') html = this.sideGenes();
    else if (tab === 'codex') html = this.sideCodex();
    this.el.sideContent.innerHTML = html;
    this.paintIcons(this.el.sideContent);
    this.el.sideContent.scrollTop = scroll;
  };

  UI.prototype.costHTML = function (cost) {
    var parts = [];
    for (var r in cost) {
      if (!cost[r]) continue;
      var ok = (this.game.run.resources[r] || 0) >= cost[r];
      parts.push('<span class="' + (ok ? '' : 'bad') + '">' + D.RESOURCES[r].name + ' ' + E.formatNumber(cost[r], this.game.meta.settings.numberFormat) + '</span>');
    }
    return parts.join(' · ');
  };

  UI.prototype.sideBuild = function () {
    var g = this.game, run = g.run, s = g.ui.currentLayer;
    var st = D.STRATA[s], cov = E.coverage(run, s);
    var html = '<div class="section-title"><h3>' + esc(st.name) + '</h3><span>覆盖 ' + Math.floor(cov * 100) + '% · ' + Math.floor(cov * 7) + '/7</span></div>';
    html += '<div class="progress"><i style="width:' + (cov * 100) + '%"></i></div>';
    var nextIdx = s + 1;
    if (run.strata[nextIdx] && !run.strata[nextIdx].unlocked) {
      var need = D.STRATA[nextIdx];
      var okCov = cov >= need.prevCoverage;
      var status = E.getUnlockStatus(run, g.meta, nextIdx);
      html += '<div class="card compact"><div class="card-head"><div><div class="card-title">下一层：' + esc(need.name) + '</div><div class="card-sub">' + (okCov ? '覆盖度已满足' : '需要 ' + Math.floor(need.prevCoverage * 100) + '% 覆盖度') + '</div></div>' +
        '<button class="small-btn" data-action="unlock" data-s-idx="' + nextIdx + '">查看</button></div>' +
        (status.cost ? '<div class="card-desc">成本：' + this.costHTML(status.cost) + '</div>' : '') + '</div>';
    }
    var node = g.getSelectedNode();
    if (!node) {
      html += '<div class="info-box">点击场景中的节点查看详情。空节点可以直接殖民并建造；已建设施可以升级或拆除。</div>';
      html += '<div class="section-title"><h3>节点</h3><span>选择</span></div>';
      for (var i = 0; i < 7; i++) {
        var nd = run.strata[s].nodes[i];
        var f = nd.facilityId ? D.FACILITIES[nd.facilityId] : null;
        html += '<button class="facility-pick" data-action="select-node" data-s="' + s + '" data-n="' + i + '">' +
          (f ? icon(f.icon, 'res-icon') : '<span style="width:32px;height:32px;flex:0 0 32px;border:1px dashed var(--line);display:inline-block"></span>') +
          '<span class="fp-main"><span class="fp-title">节点 ' + (i + 1) + (f ? ' · ' + esc(f.name) + ' Lv' + nd.level : ' · 空地') + '</span>' +
          '<span class="fp-desc">' + (f ? esc(f.role) : '殖民并建造一座设施') + '</span></span></button>';
      }
      return html;
    }
    var nd2 = run.strata[s].nodes[g.ui.selectedNode];
    if (!nd2.facilityId) {
      html += '<div class="card"><div class="card-head"><div><div class="card-title">节点 ' + (g.ui.selectedNode + 1) + ' · 空地</div>' +
        '<div class="card-sub">殖民成本：' + this.costHTML(E.getNodeCost(run, g.meta, s, g.ui.selectedNode)) + '</div></div>' +
        '<button class="small-btn ghost" data-action="select-node" data-s="' + s + '" data-n="' + g.ui.selectedNode + '">已选</button></div>';
      html += '<div class="card-desc">建造会自动殖民这个节点。选择一种设施：</div></div>';
      for (var fi = 0; fi < D.FACILITY_ORDER.length; fi++) {
        var fid = D.FACILITY_ORDER[fi];
        var f2 = D.FACILITIES[fid];
        if (s + 1 < f2.unlockStratum) continue;
        var total = E.getBuildTotal(run, g.meta, s, g.ui.selectedNode, fid);
        var can = E.canBuild(run, g.meta, s, g.ui.selectedNode, fid);
        var uniqueBlocked = false;
        if (f2.unique === 'global' && E.hasFacilityType(run, fid)) uniqueBlocked = true;
        if (f2.unique === 'stratum' && E.countFacilityInStratum(run, s, fid) > 0) uniqueBlocked = true;
        var reason = uniqueBlocked ? '本层/本图已有' : (!can ? '资源不足' : '');
        html += '<button class="facility-pick" data-action="build" data-s="' + s + '" data-n="' + g.ui.selectedNode + '" data-fid="' + fid + '" ' + (can ? '' : 'disabled') + '>' +
          icon(f2.icon, 'res-icon') +
          '<span class="fp-main"><span class="fp-title">' + esc(f2.name) + ' <span class="pill ' + (f2.tier >= 4 ? 'purple' : f2.tier >= 3 ? 'amber' : '') + '">Lv1</span></span>' +
          '<span class="fp-desc">' + esc(f2.desc) + '</span>' +
          '<span class="fp-cost">' + this.costHTML(total) + (reason ? ' · <span class="danger">' + reason + '</span>' : '') + '</span></span></button>';
      }
      return html;
    }
    var fdef = D.FACILITIES[nd2.facilityId];
    var out = E.computeFacilityOutput(run, g.meta, s, g.ui.selectedNode, nd2, Date.now(), E.getEffects(run, g.meta));
    html += '<div class="card"><div class="card-head"><div><div class="node-name">' + esc(fdef.name) + '</div>' +
      '<div class="node-tags"><span class="pill amber">Lv' + nd2.level + ' / ' + fdef.maxLevel + '</span><span class="pill">' + esc(fdef.role) + '</span></div></div>' +
      icon(fdef.icon, 'node-sprite-large') + '</div>' +
      '<div class="card-desc">' + esc(fdef.desc) + '</div>';
    html += '<div class="divider"></div>';
    for (var r in out) {
      if (out[r] <= 0) continue;
      html += '<div class="stat-line"><span>' + D.RESOURCES[r].name + '产出</span><span>+' + E.formatNumber(out[r], this.game.meta.settings.numberFormat) + '/s</span></div>';
    }
    if (fdef.layerBonus) html += '<div class="stat-line"><span>本层增益</span><span>+' + Math.round(fdef.layerBonus * nd2.level * 100) + '%</span></div>';
    if (fdef.adjacency) {
      var adjText = [];
      for (var ar in fdef.adjacency) adjText.push('相邻' + D.RESOURCES[ar].name + ' +' + Math.round(fdef.adjacency[ar] * 100) + '%');
      html += '<div class="stat-line"><span>邻接效果</span><span>' + adjText.join('，') + '</span></div>';
    }
    var cost = E.getFacilityUpgradeCost(run, g.meta, s, g.ui.selectedNode);
    if (cost) {
      var totalInfo = g.getFacilityUpgradeTotal(s, g.ui.selectedNode, g.ui.buyAmount);
      html += '<div class="divider"></div><div class="stat-line"><span>下一级成本</span><span>' + this.costHTML(cost) + '</span></div>';
      html += '<div class="buy-row"><div class="seg">' +
        '<button data-action="amount" data-amount="1" class="' + (g.ui.buyAmount === 1 ? 'active' : '') + '">×1</button>' +
        '<button data-action="amount" data-amount="10" class="' + (g.ui.buyAmount === 10 ? 'active' : '') + '">×10</button>' +
        '<button data-action="amount" data-amount="max" class="' + (g.ui.buyAmount === 'max' ? 'active' : '') + '">最大</button></div>' +
        '<button class="small-btn primary' + (totalInfo.count && this.fxLevel === 'high' ? ' can-breathe' : '') + '" data-action="upgrade-facility" data-s="' + s + '" data-n="' + g.ui.selectedNode + '" data-amount="' + g.ui.buyAmount + '" ' + (totalInfo.count ? '' : 'disabled') + '>' + (totalInfo.count ? '升级 ' + totalInfo.count + ' 级' : '资源不足') + '</button></div>';
      if (g.ui.buyAmount === 'max') html += '<div class="card-sub">最大可升 ' + totalInfo.count + ' 级，合计 ' + this.costHTML(totalInfo.cost) + '</div>';
      else if (g.ui.buyAmount === 10) html += '<div class="card-sub">本次可升 ' + totalInfo.count + ' 级，合计 ' + this.costHTML(totalInfo.cost) + '</div>';
    } else {
      html += '<div class="info-box">已满级。</div>';
    }
    var investedText = nd2.invested && Object.keys(nd2.invested).length ? this.costHTML(nd2.invested) : '初始设施';
    html += '<div class="divider"></div><div class="card-row"><span class="muted">已投入：' + investedText + '</span>' +
      '<button class="small-btn ghost" data-action="sell" data-s="' + s + '" data-n="' + g.ui.selectedNode + '">拆除</button></div>';
    if (nd2.facilityId === 'altar') {
      html += '<div class="card-row"><button class="small-btn ghost" data-action="rename-mother">给母菌起名</button></div>';
    }
    html += '</div>';
    html += '<button class="small-btn ghost wide" data-action="clear-node">返回节点列表</button>';
    return html;
  };

  UI.prototype.sideUpgrades = function () {
    var g = this.game, run = g.run;
    var html = '<div class="section-title"><h3>研究</h3><span>' + (this.game.meta.stats.upgradesTotal || 0) + ' 项已购</span></div>';
    var rec = [];
    for (var i = 0; i < D.UPGRADES.length; i++) {
      var u = D.UPGRADES[i];
      if (run.upgrades[u.id]) continue;
      if (!E.upgradeAvailable(run, u.id)) continue;
      if (rec.length < 3) rec.push(u);
    }
    if (rec.length) {
      html += '<div class="info-box"><b>关键提示</b><br>' + rec.map(function (u) { return esc(u.name) + '：' + esc(u.desc); }).join('<br>') + '</div>';
    }
    var primaryId = null;
    for (var ri = 0; ri < rec.length; ri++) {
      if (E.canAfford(run, E.getUpgradeCost(run, g.meta, rec[ri].id))) { primaryId = rec[ri].id; break; }
    }
    var cats = [['sugar', '糖路线'], ['hypha', '菌丝路线'], ['phosphate', '磷路线'], ['spore', '孢子路线'], ['utility', '共生与便利']];
    for (var ci = 0; ci < cats.length; ci++) {
      var cat = cats[ci][0];
      html += '<div class="section-title"><h3>' + cats[ci][1] + '</h3><span>' + D.UPGRADES.filter(function (x) { return x.cat === cat && run.upgrades[x.id]; }).length + '/' + D.UPGRADES.filter(function (x) { return x.cat === cat; }).length + '</span></div>';
      for (var j = 0; j < D.UPGRADES.length; j++) {
        var u2 = D.UPGRADES[j];
        if (u2.cat !== cat) continue;
        var owned = !!run.upgrades[u2.id];
        var avail = E.upgradeAvailable(run, u2.id);
        var cost = E.getUpgradeCost(run, g.meta, u2.id);
        var can = avail && E.canAfford(run, cost);
        var reqText = '';
        if (!avail) {
          reqText = '需 ' + D.STRATA[u2.req.s - 1].short + '层' + (u2.req.cov ? ' ' + Math.floor(u2.req.cov * 100) + '% 覆盖' : '');
        }
        html += '<div class="card compact ' + (owned ? 'locked' : can ? 'afford' : '') + (primaryId === u2.id ? ' recommended' : '') + '">' +
          '<div class="card-head"><div><div class="card-title">' + esc(u2.name) + ' <span class="pill">T' + u2.tier + '</span></div>' +
          '<div class="card-desc">' + esc(u2.desc) + '</div></div></div>' +
          '<div class="card-row"><span class="cost">' + (owned ? '<span class="ok">已研究</span>' : reqText || this.costHTML(cost)) + '</span>' +
          (owned ? '' : '<button class="small-btn' + (primaryId === u2.id ? ' primary can-breathe' : '') + '" data-action="buy-upgrade" data-id="' + u2.id + '" ' + (can ? '' : 'disabled') + '>研究</button>') + '</div></div>';
      }
    }
    return html;
  };

  UI.prototype.sideContracts = function () {
    var g = this.game, run = g.run;
    var slots = E.getContractSlots(run, g.meta);
    var html = '<div class="section-title"><h3>共生契约</h3><span>' + run.contracts.length + ' / ' + slots + ' 槽</span></div>';
    html += '<div class="info-box">每进入新地层或解锁额外槽位，会出现 3 个契约。契约在本季内持续，效果在顶部产出中生效。</div>';
    if (run.contracts.length) {
      for (var i = 0; i < run.contracts.length; i++) {
        var c = E.find(D.CONTRACTS, run.contracts[i]);
        if (!c) continue;
        html += '<div class="card compact"><div class="card-head"><div><div class="card-title">' + esc(c.name) + '</div>' +
          '<div class="contract-effects">' + esc(c.desc) + '</div></div><span class="pill green">生效</span></div>' +
          '<div class="card-row"><span class="muted">' + esc(c.codex) + '</span>' +
          (E.getEffects(run, g.meta).freeResign && !run.flags.resignUsed ? '<button class="small-btn ghost" data-action="resign-contract" data-id="' + c.id + '">重签</button>' : '') +
          '</div></div>';
      }
    } else {
      html += '<div class="empty-note">还没有契约。抵达浅根层后会出现第一个选择。</div>';
    }
    if (run.contractOffers && run.contractOffers.length) {
      html += '<div class="section-title"><h3>可选契约</h3><span>选择 1 个</span></div>';
      for (var j = 0; j < run.contractOffers.length; j++) {
        var id = run.contractOffers[j];
        var off = E.find(D.CONTRACTS, id);
        html += '<div class="card"><div class="card-title">' + esc(off.name) + '</div><div class="card-desc">' + esc(off.desc) + '</div>' +
          '<div class="card-row"><span class="muted">' + esc(off.codex) + '</span><button class="small-btn' + (j === 0 ? ' primary' : '') + '" data-action="choose-contract" data-id="' + id + '">签订</button></div></div>';
      }
    } else if (run.contracts.length >= slots) {
      html += '<div class="empty-note">契约槽已满。重签能力可以更换一个契约。</div>';
    }
    if (E.getEffects(run, g.meta).freeResign && run.flags.resignUsed) html += '<div class="card-sub">本季重签已使用。</div>';
    return html;
  };

  UI.prototype.sideGenes = function () {
    var g = this.game, meta = g.meta;
    var html = '<div class="section-title"><h3>基因螺旋</h3><span class="num" style="color:var(--spore)">' + meta.genePoints + ' 基因点</span></div>';
    html += '<div class="info-box">基因在孢子季之间永久保留。每季结束会按孢子、层数与契约获得基因点。这里的能力不是简单倍率，而是开局资源、自动化和规则便利。</div>';
    var branches = [
      ['sugar', '糖分支'], ['hypha', '菌丝分支'], ['phosphate', '磷分支'],
      ['spore', '孢子分支'], ['symbiosis', '共生分支'], ['ultimate', '终极']
    ];
    var genePrimaryUsed = false;
    for (var b = 0; b < branches.length; b++) {
      var bid = branches[b][0];
      html += '<div class="gene-branch"><div class="branch-head"><span>' + branches[b][1] + '</span><span>' + D.GENES.filter(function (x) { return x.branch === bid && meta.genes[x.id]; }).length + '/' + D.GENES.filter(function (x) { return x.branch === bid; }).length + '</span></div>';
      for (var i = 0; i < D.GENES.length; i++) {
        var gn = D.GENES[i];
        if (gn.branch !== bid) continue;
        var owned = !!meta.genes[gn.id];
        var reqOk = (gn.req || []).every(function (r) { return meta.genes[r]; });
        var can = !owned && reqOk && meta.genePoints >= gn.cost;
        var primaryGene = can && !genePrimaryUsed;
        if (primaryGene) genePrimaryUsed = true;
        html += '<div class="gene-node ' + (owned ? 'owned' : (!reqOk ? 'locked' : '')) + '"><span class="dot"></span><div class="g-main">' +
          '<div class="g-name">' + esc(gn.name) + '</div><div class="g-desc">' + esc(gn.desc) + '</div>' +
          (!reqOk ? '<div class="g-desc">前置：' + gn.req.map(function (r) { return esc(E.find(D.GENES, r).name); }).join('、') + '</div>' : '') +
          '</div><div style="text-align:right"><div class="g-cost">' + (owned ? '已解锁' : gn.cost + ' 点') + '</div>' +
          (!owned ? '<button class="small-btn' + (primaryGene ? ' primary' : '') + '" data-action="buy-gene" data-id="' + gn.id + '" ' + (can ? '' : 'disabled') + '>解锁</button>' : '') + '</div></div>';
      }
      html += '</div>';
    }
    return html;
  };

  UI.prototype.sideCodex = function () {
    var meta = this.game.meta;
    var total = D.CODEX.length;
    var count = Object.keys(meta.codex || {}).length;
    var cats = { facility: '设施', contract: '契约', mutation: '突变', stratum: '地层', creature: '生物', story: '故事' };
    var html = '<div class="section-title"><h3>森林图鉴</h3><span>' + count + ' / ' + total + '</span></div>';
    html += '<div class="card"><div class="card-title">记录 ' + count + ' 条</div><div class="progress"><i style="width:' + (count / total * 100) + '%"></i></div>' +
      '<div class="card-sub">每 10 条记录提供 +1% 全局产出（最多 +4%）。图鉴在孢子季与周目重置后保留。</div></div>';
    for (var cat in cats) {
      var a = D.CODEX.filter(function (x) { return x.cat === cat; }).length;
      var b = D.CODEX.filter(function (x) { return x.cat === cat && meta.codex[x.id]; }).length;
      html += '<div class="stat-line"><span>' + cats[cat] + '</span><span>' + b + ' / ' + a + '</span></div>';
    }
    html += '<button class="small-btn wide" data-action="open-codex">打开完整图鉴</button>';
    html += '<div class="divider"></div><div class="card-sub">低语：' + (meta.flags.whispersRead ? Object.keys(meta.flags.whispersRead).length : 0) + ' / ' + D.WHISPERS.length + ' 条已读。帮助页里可以找到它们。</div>';
    return html;
  };

  /* ---------------- 弹窗 ---------------- */
  UI.prototype.openModal = function (opts) {
    this.closeModal(true);
    this.modalKind = opts.kind || 'generic';
    this.modal = opts;
    this.modalData = opts.data || null;
    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = '<div class="modal ' + (opts.size || '') + '" role="dialog" aria-modal="true">' +
      '<div class="modal-head"><div><h2>' + esc(opts.title || '') + '</h2>' + (opts.sub ? '<span class="sub">' + esc(opts.sub) + '</span>' : '') + '</div>' +
      '<button class="modal-x" data-act="close" aria-label="关闭">×</button></div>' +
      '<div class="modal-body" id="modal-body"></div>' +
      (opts.footer ? '<div class="modal-foot">' + opts.footer + '</div>' : '') + '</div>';
    this.el.modalRoot.appendChild(overlay);
    overlay.querySelector('#modal-body').innerHTML = opts.body || '';
    this.paintIcons(overlay);
    if (opts.onOpen) opts.onOpen(overlay);
    var self = this;
    overlay.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'import-file') self.handleImportFile(e.target);
    });
    return overlay;
  };

  UI.prototype.setModalBody = function (html) {
    var body = this.el.modalRoot.querySelector('#modal-body');
    if (body) { body.innerHTML = html; this.paintIcons(body); }
  };

  UI.prototype.closeModal = function (silent) {
    if (this.creditsTimer) { clearInterval(this.creditsTimer); this.creditsTimer = null; }
    if (this.ritualTimer) { clearInterval(this.ritualTimer); this.ritualTimer = null; }
    if (this.modal && this.modal.onClose && !silent) {
      try { this.modal.onClose(); } catch (e) { console.error(e); }
    }
    this.el.modalRoot.innerHTML = '';
    this.modal = null;
    this.modalKind = null;
    this.modalData = null;
  };

  UI.prototype.handleModalAction = function (data, el) {
    var g = this.game;
    if (data.act === 'close') { this.closeModal(); return; }
    if (data.act === 'help-tab') {
      this.helpTab = data.tab;
      this.openHelp(this.helpTab);
      return;
    }
    if (data.act === 'whisper') {
      g.markWhisper(Number(data.index));
      this.openHelp('whispers');
      return;
    }
    if (data.act === 'credits') { this.openCredits(); return; }
    if (data.act === 'save-mother-name') {
      var input = document.getElementById('mother-name-input');
      if (input && g.renameMother(input.value)) this.closeModal();
      return;
    }
    if (data.act === 'unlock') {
      var sIdx = Number(data.sIdx);
      var res = g.unlockStratum(sIdx);
      if (res.ok) { this.closeModal(); this.markDirty(); this.render(); }
      return;
    }
    if (data.act === 'build-mother') {
      if (g.buildMotherBed()) { this.closeModal(); this.openPrestige(); }
      return;
    }
    if (data.act === 'prestige-select') {
      this.openMutationSelect();
      return;
    }
    if (data.act === 'mutation-toggle') {
      var id = data.id;
      var sel = this.modalData.selected || [];
      var idx = sel.indexOf(id);
      if (idx >= 0) sel.splice(idx, 1);
      else if (sel.length < 2) sel.push(id);
      this.modalData.selected = sel;
      this.renderMutationBody();
      return;
    }
    if (data.act === 'mutation-confirm') {
      var selected = (this.modalData && this.modalData.selected) || [];
      if (selected.length !== 2) { this.toast('请选择 2 个突变。', 'bad'); return; }
      var res2 = g.prestige(selected);
      if (res2.ok) {
        this.closeModal();
        this.game.ui.currentLayer = 0;
        this.game.ui.selectedNode = null;
        this.markDirty();
        this.render();
        this.openPrestigeResult(res2);
      }
      return;
    }
    if (data.act === 'ritual-start') {
      if (g.startRitual()) this.renderRitualModal();
      return;
    }
    if (data.act === 'ritual-pulse') {
      g.usePulse(4);
      this.renderRitualModal();
      return;
    }
    if (data.act === 'chain') {
      g.chainClick(Number(data.index));
      if (g.run.cleared) return;
      this.renderRitualModal();
      return;
    }
    if (data.act === 'ending-continue') {
      g.run.flags.endingSeen = true;
      this.closeModal();
      this.markDirty();
      return;
    }
    if (data.act === 'next-cycle') {
      this.openBlessing();
      return;
    }
    if (data.act === 'blessing') {
      var bid = data.id;
      g.startNextCycle(bid);
      this.closeModal();
      this.markDirty();
      this.render();
      return;
    }
    if (data.act === 'open-settings') { this.openSettings(); return; }
    if (data.act === 'open-help') { this.openHelp(); return; }
    if (data.act === 'open-achievements') { this.openAchievements(); return; }
    if (data.act === 'open-codex') { this.openCodex(); return; }
    if (data.act === 'save-now') {
      g.save(true);
      this.updateSaveStatus();
      this.toast('已保存。', 'ok');
      return;
    }
    if (data.act === 'export') {
      root.MushSave.download(g);
      this.toast('存档已导出。', 'ok');
      return;
    }
    if (data.act === 'import') {
      var fileInput = document.getElementById('import-file');
      if (fileInput) fileInput.click();
      return;
    }
    if (data.act === 'reset-game') {
      var self = this;
      this.openConfirm({
        title: '删除存档并重新开始', danger: true, requireText: '重置',
        body: '<p>会删除本地存档、成就、图鉴、基因与统计。此操作不可撤销。</p><p class="warn-box">建议先导出存档。</p>',
        confirmLabel: '确认删除',
        onConfirm: function () { window.__NO_SAVE__ = true; root.MushSave.clear(); location.reload(); }
      });
      return;
    }
    if (data.act === 'toggle-format') {
      g.meta.settings.numberFormat = g.meta.settings.numberFormat === 'sci' ? 'cn' : 'sci';
      g.save(false);
      this.openSettings();
      this.updateFast();
      return;
    }
    if (data.act === 'toggle-motion') {
      g.meta.settings.reducedMotion = !g.meta.settings.reducedMotion;
      document.body.classList.toggle('reduced-motion', g.meta.settings.reducedMotion);
      if (this.renderer && this.renderer.setFxLevel) this.renderer.setFxLevel(this.fxLevel, g.meta.settings.reducedMotion);
      g.save(false);
      this.openSettings();
      return;
    }
    if (data.act === 'set-fx') {
      this.applyFxLevel(data.level, false);
      this.openSettings();
      return;
    }
    if (data.act === 'toggle-sound') {
      g.meta.settings.sound = !g.meta.settings.sound;
      if (root.MushAudio) root.MushAudio.setEnabled(g.meta.settings.sound);
      g.save(false);
      this.openSettings();
      return;
    }
    if (data.act === 'toggle-hat') {
      g.toggleHat();
      this.openSettings();
      return;
    }
    if (data.act === 'codex-tab') {
      this.codexTab = data.tab;
      this.openCodex(this.codexTab);
      return;
    }
    if (data.act === 'ach-tab') {
      this.achTab = data.tab;
      this.openAchievements(this.achTab);
      return;
    }
    if (data.act === 'confirm') {
      if (this.modalData && this.modalData.confirm) this.modalData.confirm();
      return;
    }
    if (data.act === 'credits-close') {
      this.closeModal();
      return;
    }
  };

  UI.prototype.openHelp = function (tab) {
    this.helpTab = tab || this.helpTab || 'basics';
    var tabs = [['basics', '基础'], ['offline', '离线'], ['prestige', '孢子季'], ['endgame', '终局'], ['controls', '操作'], ['whispers', '低语']];
    var body = '<div class="help-toc">' + tabs.map(function (t) {
      return '<button class="' + (this.helpTab === t[0] ? 'active' : '') + '" data-act="help-tab" data-tab="' + t[0] + '">' + t[1] + '</button>';
    }, this).join('') + '</div>';
    if (this.helpTab === 'basics') {
      body += '<h3>你是什么</h3><p>' + esc(D.HELP.intro) + '</p><ul>' + D.HELP.basics.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    } else if (this.helpTab === 'offline') {
      body += '<h3>离线收益</h3><p>' + esc(D.HELP.offline) + '</p><div class="info-box">每次离线最多计入 8 小时。离线效率基础 40%，可通过“离线适应”、基因、契约提升到最多 65%。</div>';
    } else if (this.helpTab === 'prestige') {
      body += '<h3>孢子季</h3><p>' + esc(D.HELP.prestige) + '</p>';
    } else if (this.helpTab === 'endgame') {
      body += '<h3>大回流</h3><p>' + esc(D.HELP.endgame) + '</p>';
    } else if (this.helpTab === 'controls') {
      body += '<h3>操作</h3><ul>' + D.HELP.controls.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    } else {
      body += '<h3>低语</h3><p class="muted">点击每条低语，听清它。全部 8 条会解锁一个隐藏成就。</p>';
      for (var i = 0; i < D.WHISPERS.length; i++) {
        var read = this.game.meta.flags.whispersRead && this.game.meta.flags.whispersRead[i];
        body += '<div class="whisper ' + (read ? 'read' : '') + '" data-act="whisper" data-index="' + i + '">' + (read ? esc(D.WHISPERS[i]) : '……（点击倾听）') + '</div>';
      }
    }
    this.openModal({
      title: '帮助', sub: '菌络 · 地下森林', kind: 'help', size: 'large', body: body,
      footer: '<button class="small-btn" data-act="open-settings">设置与存档</button><button class="small-btn ghost" data-act="credits">制作名单</button><button class="small-btn" data-act="close">关闭</button>'
    });
  };

  UI.prototype.openAchievements = function (cat) {
    this.achTab = cat || 'all';
    this.unreadAchievements = 0;
    this.achievementQueue = [];
    this.updatePips(true);
    var meta = this.game.meta;
    var cats = { flow: '流程', mgmt: '经营', challenge: '挑战', hidden: '隐藏' };
    var unlocked = Object.keys(meta.achievements || {}).length;
    var body = '<div class="stat-grid">' +
      '<div class="stat-box"><small>成就进度</small><b>' + unlocked + ' / ' + D.ACHIEVEMENTS.length + '</b></div>' +
      '<div class="stat-box"><small>当前周目</small><b>第 ' + (meta.stats.cycle || 1) + ' 轮回 · 第 ' + this.game.run.season + ' 季</b></div>' +
      '<div class="stat-box"><small>累计游玩</small><b>' + durationText(meta.stats.totalPlaySeconds || 0) + '</b></div>' +
      '<div class="stat-box"><small>最快通关</small><b>' + (meta.stats.bestClearDays ? meta.stats.bestClearDays + ' 天' : '未通关') + '</b></div>' +
      '<div class="stat-box"><small>峰值糖/秒</small><b>' + E.formatNumber(meta.stats.peakSugarRate || 0, meta.settings.numberFormat) + '</b></div>' +
      '<div class="stat-box"><small>图鉴</small><b>' + Object.keys(meta.codex || {}).length + ' / ' + D.CODEX.length + '</b></div>' +
      '</div>';
    body += '<div class="help-toc" style="margin-top:10px">' +
      '<button class="' + (this.achTab === 'all' ? 'active' : '') + '" data-act="ach-tab" data-tab="all">全部</button>' +
      Object.keys(cats).map(function (k) { return '<button class="' + (this.achTab === k ? 'active' : '') + '" data-act="ach-tab" data-tab="' + k + '">' + cats[k] + '</button>'; }, this).join('') + '</div>';
    var list = D.ACHIEVEMENTS.filter(function (a) { return this.achTab === 'all' || a.cat === this.achTab; }, this);
    var currentCat = '';
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      if (a.cat !== currentCat) {
        currentCat = a.cat;
        body += '<div class="ach-cat">' + cats[a.cat] + '</div>';
      }
      var done = meta.achievements[a.id];
      var hidden = a.hidden && !done;
      body += '<div class="ach-row ' + (done ? 'done' : '') + '"><div class="ach-badge">' + (done ? '✓' : hidden ? '?' : '·') + '</div><div class="ach-main">' +
        '<div class="ach-name">' + (hidden ? '隐藏成就' : esc(a.name)) + '</div>' +
        '<div class="ach-desc">' + (hidden ? '线索：' + esc(a.hint || '在地底深处寻找。') : esc(a.desc)) + '</div>' +
        (a.reward ? '<div class="ach-meta">奖励：' + esc(a.reward) + '</div>' : '') +
        (done ? '<div class="ach-meta">完成于 ' + dateText(done.at) + '</div>' : '') +
        '</div></div>';
    }
    this.openModal({ title: '成就与纪录', sub: '永久保留', kind: 'achievements', size: 'large', body: body, footer: '<button class="small-btn" data-act="close">关闭</button>' });
  };

  UI.prototype.openCodex = function (tab) {
    this.codexTab = tab || this.codexTab || 'all';
    var meta = this.game.meta;
    var cats = { all: '全部', facility: '设施', contract: '契约', mutation: '突变', stratum: '地层', creature: '生物', story: '故事' };
    var count = Object.keys(meta.codex || {}).length;
    var body = '<div class="section-title"><h3>记录 ' + count + ' / ' + D.CODEX.length + '</h3><span>每 10 条 +1% 全局产出</span></div>' +
      '<div class="progress"><i style="width:' + (count / D.CODEX.length * 100) + '%"></i></div>' +
      '<div class="help-toc">' + Object.keys(cats).map(function (k) {
        return '<button class="' + (this.codexTab === k ? 'active' : '') + '" data-act="codex-tab" data-tab="' + k + '">' + cats[k] + '</button>';
      }, this).join('') + '</div>';
    var list = D.CODEX.filter(function (c) { return this.codexTab === 'all' || c.cat === this.codexTab; }, this);
    var current = '';
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.cat !== current) {
        current = c.cat;
        body += '<div class="ach-cat">' + cats[c.cat] + '</div>';
      }
      var known = !!meta.codex[c.id];
      body += '<div class="codex-entry ' + (known ? '' : 'locked') + '"><b>' + (known ? esc(c.name) : '???') + '</b>' +
        '<span>' + (known ? esc(c.desc) : (c.cat === 'creature' || c.cat === 'story' ? '尚未记录。在场景与流程中寻找。' : '尚未记录。')) + '</span></div>';
    }
    this.openModal({ title: '森林图鉴', sub: '跨周目保留', kind: 'codex', size: 'large', body: body, footer: '<button class="small-btn" data-act="close">关闭</button>' });
  };

  UI.prototype.openSettings = function () {
    var meta = this.game.meta;
    var sound = !!meta.settings.sound;
    var reduced = !!meta.settings.reducedMotion;
    var hat = !!this.game.run.flags.hat;
    var fx = meta.settings.fxLevel || 'high';
    var body = '<h3>显示与反馈</h3>' +
      '<div class="card compact"><div class="card-row"><span>特效强度</span><div class="fx-seg">' +
      '<button class="' + (fx === 'high' ? 'active' : '') + '" data-act="set-fx" data-level="high">高</button>' +
      '<button class="' + (fx === 'low' ? 'active' : '') + '" data-act="set-fx" data-level="low">低</button>' +
      '<button class="' + (fx === 'off' ? 'active' : '') + '" data-act="set-fx" data-level="off">关闭</button></div></div>' +
      '<div class="card-sub">高：环境粒子、菌络流光、节点呼吸与脉冲；低：缩减粒子与自动脉冲；关闭：关闭环境特效，保留选中、悬停、按压和键盘焦点。</div></div>' +
      '<div class="card compact"><div class="card-row"><span>数字格式</span><button class="small-btn" data-act="toggle-format">' + (meta.settings.numberFormat === 'cn' ? '中文大数单位' : '科学计数法') + '</button></div>' +
      '<div class="card-sub">' + (meta.settings.numberFormat === 'cn' ? '万 / 亿 / 兆 / 京，超过 1e20 用科学计数法。' : '例如 1.23e8，避免长数字挤坏界面。') + '</div></div>' +
      '<div class="card compact"><div class="card-row"><span>减少动态效果</span><button class="small-btn" data-act="toggle-motion">' + (reduced ? '已开启' : '已关闭') + '</button></div>' +
      '<div class="card-sub">开启后关闭环境漂移、呼吸光和扫光，但保留选中、悬停、按压与键盘焦点。</div></div>' +
      '<div class="card compact"><div class="card-row"><span>音效（WebAudio 方波）</span><button class="small-btn" data-act="toggle-sound">' + (sound ? '已开启' : '已关闭') + '</button></div></div>' +
      '<div class="card compact"><div class="card-row"><span>给所有设施戴像素小帽</span><button class="small-btn" data-act="toggle-hat">' + (hat ? '已戴上' : '未戴上') + '</button></div></div>' +
      '<h3>存档</h3>' +
      '<div class="card"><div class="card-sub">本地自动保存每 30 秒，切后台与关闭页面前也会保存。手动保存总是可用。</div>' +
      '<div class="modal-actions" style="justify-content:flex-start;margin-top:8px">' +
      '<button class="small-btn" data-act="save-now">手动保存</button>' +
      '<button class="small-btn" data-act="export">导出存档</button>' +
      '<button class="small-btn" data-act="import">导入存档</button>' +
      '<input type="file" id="import-file" accept=".json,application/json" class="hidden">' +
      '</div></div>' +
      '<div class="warn-box">删除存档会同时删除成就、图鉴、基因和统计，需要二次确认。</div>' +
      '<div class="modal-actions" style="justify-content:flex-start"><button class="small-btn danger" data-act="reset-game">删除存档并重新开始</button>' +
      '<button class="small-btn ghost" data-act="credits">制作名单</button></div>';
    this.openModal({ title: '设置', kind: 'settings', size: 'small', body: body, footer: '<button class="small-btn" data-act="close">关闭</button>' });
  };

  UI.prototype.handleImportFile = function (input) {
    var self = this;
    var file = input.files && input.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var res = root.MushSave.importText(String(reader.result));
      if (!res.ok) { self.toast('导入失败：' + res.error, 'bad'); return; }
      self.pendingImport = res.data;
      self.openConfirm({
        title: '导入存档', danger: true,
        body: '<p>导入会替换当前全部进度（包括成就与图鉴）。当前存档会先备份到本地备份槽。</p>' +
          '<p>导入的存档：第 ' + (res.data.run.season || 1) + ' 季 · 第 ' + (res.data.meta.stats.cycle || 1) + ' 轮回 · 游玩 ' + durationText(res.data.meta.stats.totalPlaySeconds || 0) + '</p>',
        confirmLabel: '确认导入',
        onConfirm: function () { self.applyImport(self.pendingImport); }
      });
    };
    reader.readAsText(file, 'utf-8');
    input.value = '';
  };

  UI.prototype.applyImport = function (data) {
    var g = this.game;
    try { root.MushSave.save(g); } catch (e) { /* 当前状态先写入备份槽 */ }
    g.meta = root.MushGame.normalizeMeta(data.meta);
    g.run = root.MushGame.normalizeRun(data.run, g.meta);
    g.lastSavedAt = Date.now();
    g.ui.currentLayer = 0;
    g.ui.selectedNode = null;
    g.ui.tab = 'build';
    g.ensureContractOffers();
    g.updatePulseMax();
    g.currentRates = E.computeRates(g.run, g.meta, Date.now());
    g.save(false);
    document.body.classList.toggle('reduced-motion', !!g.meta.settings.reducedMotion);
    if (root.MushAudio) root.MushAudio.setEnabled(!!g.meta.settings.sound);
    this.applyFxLevel(g.meta.settings.fxLevel || 'high', true);
    this.snapshotResources();
    this.closeModal();
    this.markDirty();
    this.render();
    this.renderer.resize();
    this.renderer.draw(performance.now());
    this.toast('存档导入完成。', 'ok');
    this.pendingImport = null;
  };

  UI.prototype.openUnlock = function (sIdx) {
    var g = this.game;
    if (!D.STRATA[sIdx]) return;
    if (g.run.strata[sIdx].unlocked) { g.ui.currentLayer = sIdx; this.markDirty(); return; }
    var st = E.getUnlockStatus(g.run, g.meta, sIdx);
    var target = D.STRATA[sIdx];
    var prev = D.STRATA[sIdx - 1];
    var cov = E.coverage(g.run, sIdx - 1);
    var body = '<p>' + esc(target.desc) + '</p>' +
      '<div class="stat-grid">' +
      '<div class="stat-box"><small>上一层的覆盖度</small><b>' + Math.floor(cov * 100) + '% / ' + Math.floor(target.prevCoverage * 100) + '%</b></div>' +
      '<div class="stat-box"><small>层系数</small><b>×' + E.formatNumber(target.K, g.meta.settings.numberFormat) + '</b></div>' +
      '</div>' +
      '<h3>所需资源</h3><div class="card"><div class="card-desc">' + this.costHTML(st.cost || E.unlockCost(g.run, sIdx)) + '</div></div>';
    if (target.requiresMark) {
      body += '<div class="info-box">需要“母菌印记”：完成至少一次孢子季。' + ((g.meta.stats.seasonsCompleted || 0) >= 1 ? '已获得。' : '尚未获得。') + '</div>';
    }
    if (!st.ok) body += '<div class="warn-box">尚未满足：' + esc(st.reason || '条件不足') + '</div>';
    var footer = '<button class="small-btn ghost" data-act="close">关闭</button>' +
      (st.ok ? '<button class="small-btn primary" data-act="unlock" data-s-idx="' + sIdx + '">解锁 ' + esc(target.name) + '</button>' : '<button class="small-btn" disabled>尚未满足</button>');
    this.openModal({ title: '前往 ' + target.name, sub: esc(target.subtitle), kind: 'unlock', size: 'small', body: body, footer: footer });
  };

  UI.prototype.openPrestige = function () {
    var g = this.game;
    if (g.run.cleared) { this.toast('母菌已经苏醒。可以继续经营，或进入下一周目。', 'info'); return; }
    var p = g.getPrestigePreview();
    var body = '<p>孢子季会让森林枯荣：节点、设施、资源和本季升级重置；成就、统计、图鉴、基因与基因点保留。</p>' +
      '<div class="stat-grid">' +
      '<div class="stat-box"><small>预计基因点</small><b>' + p.gain + '</b></div>' +
      '<div class="stat-box"><small>虫巢层覆盖</small><b>' + Math.floor(p.coverage * 100) + '%</b></div>' +
      '<div class="stat-box"><small>孢子母床</small><b>' + (p.motherBed ? '已凝结' : '未凝结') + '</b></div>' +
      '<div class="stat-box"><small>当前季</small><b>第 ' + g.run.season + ' 季</b></div>' +
      '</div>' +
      '<h3>保留</h3><p>成就 · 统计 · 图鉴 · 基因树 · 基因点 · 皮肤与设置 · 历史纪录</p>' +
      '<h3>重置</h3><p>节点 · 设施 · 等级 · 糖/菌丝/磷/孢子 · 本季升级 · 契约 · 当前层进度</p>';
    if (!p.motherBed) {
      var can = E.canBuildMotherBed(g.run, g.meta);
      body += '<div class="card"><div class="card-title">孢子母床</div><div class="card-desc">在虫巢层达到 85% 覆盖，并支付以下资源，凝结出母床。</div>' +
        '<div class="card-desc">' + this.costHTML(E.motherBedCost(g.run)) + '</div></div>';
      if (!can) body += '<div class="warn-box">当前还不能凝结：需要虫巢层 85% 覆盖，并拥有足够资源。</div>';
    }
    var footer = '<button class="small-btn ghost" data-act="close">取消</button>';
    if (!p.motherBed) footer += '<button class="small-btn primary" data-act="build-mother" ' + (E.canBuildMotherBed(g.run, g.meta) ? '' : 'disabled') + '>凝结孢子母床</button>';
    else footer += '<button class="small-btn primary" data-act="prestige-select">选择突变并枯荣</button>';
    this.openModal({ title: '孢子季', sub: '枯荣与基因', kind: 'prestige', size: 'small', body: body, footer: footer });
  };

  UI.prototype.openMutationSelect = function () {
    var g = this.game;
    var offer = g.getMutationOffer();
    this.modalData = { selected: [], offer: offer };
    this.modalKind = 'mutations';
    var body = '<p>选择 <b>2 个</b>突变，它们只在本季生效。至少会有一个无副作用的“稳健”选项。</p><div class="modal-grid three" id="mutation-grid"></div>' +
      '<div id="mutation-warning" class="warn-box hidden">请选择 2 个突变。</div>';
    this.openModal({
      title: '选择本季突变', sub: '新策略', kind: 'mutations', size: 'large', body: body,
      data: { selected: [], offer: offer },
      footer: '<button class="small-btn ghost" data-act="close">取消</button><button class="small-btn primary" data-act="mutation-confirm">确认枯荣</button>',
      onOpen: function () { this.renderMutationBody(); }.bind(this)
    });
    this.renderMutationBody();
  };

  UI.prototype.renderMutationBody = function () {
    var g = this.game;
    var offer = this.modalData.offer || [];
    var selected = this.modalData.selected || [];
    var grid = document.getElementById('mutation-grid');
    if (!grid) return;
    grid.innerHTML = offer.map(function (id) {
      var m = E.find(D.MUTATIONS, id);
      var on = selected.indexOf(id) >= 0;
      return '<button class="choice-card ' + (on ? 'selected' : '') + '" data-act="mutation-toggle" data-id="' + id + '">' +
        '<h4>' + esc(m.name) + '</h4><p>' + esc(m.desc) + '</p><span class="tag">' + (id === 'steady' ? '稳健 · 无副作用' : '规则变化') + '</span></button>';
    }).join('');
    var warn = document.getElementById('mutation-warning');
    if (warn) warn.classList.toggle('hidden', selected.length === 2);
  };

  UI.prototype.openPrestigeResult = function (res) {
    this.toast('第 ' + (this.game.run.season - 1) + ' 季结束，获得 ' + res.gain + ' 基因点。', 'prestige');
    this.openModal({
      title: '枯荣完成', size: 'small',
      body: '<p>孢子升上地面。森林没有立刻活过来，但土里多了一层新的网。</p>' +
        '<div class="stat-grid"><div class="stat-box"><small>获得基因点</small><b>' + res.gain + '</b></div>' +
        '<div class="stat-box"><small>当前季</small><b>第 ' + this.game.run.season + ' 季</b></div></div>' +
        (res.retained ? '<div class="info-box">季末记忆保留了 ' + esc(D.FACILITIES[res.retained.facilityId].name) + ' Lv' + res.retained.level + '。</div>' : '') +
        '<p>打开右侧“基因”面板，用基因点解锁永久能力。' + (this.game.meta.stats.seasonsCompleted >= 1 ? '地下水脉的母菌印记已经生效。' : '') + '</p>',
      footer: '<button class="small-btn primary" data-act="close">继续生长</button>'
    });
  };

  UI.prototype.openRitual = function () {
    this.renderRitualModal();
    var self = this;
    if (this.ritualTimer) clearInterval(this.ritualTimer);
    this.ritualTimer = setInterval(function () {
      if (self.modalKind === 'ritual') self.renderRitualModal();
    }, 400);
    if (this.game.run.ritual.status === 'chain') this.game.ritualPaused = false;
  };

  UI.prototype.renderRitualModal = function () {
    var g = this.game;
    var r = g.run.ritual;
    var targets = E.ritualTargets();
    var body = '';
    var footer = '';
    if (r.status === 'idle') {
      body = '<p>在世界树根建造母菌祭坛，并将四相资源注入。仪式失败不会损失资源，可以重试。</p>' +
        '<div class="stat-grid">' +
        '<div class="stat-box"><small>水脉覆盖</small><b>' + Math.floor(E.coverage(g.run, 3) * 100) + '% / 70%</b></div>' +
        '<div class="stat-box"><small>树根覆盖</small><b>' + Math.floor(E.coverage(g.run, 4) * 100) + '% / 100%</b></div>' +
        '<div class="stat-box"><small>祭坛等级</small><b>Lv' + E.altarLevel(g.run) + ' / 2</b></div>' +
        '<div class="stat-box"><small>目标</small><b>四相注入</b></div></div>' +
        '<h3>四相目标</h3><table class="modal-table"><tr><th>相</th><th>资源</th><th>目标</th><th>当前</th></tr>' +
        D.RESOURCE_ORDER.map(function (r) {
          return '<tr><td>' + D.RESOURCES[r].name + '</td><td>' + D.RESOURCES[r].full + '</td><td class="num">' + E.formatNumber(targets[r], g.meta.settings.numberFormat) + '</td><td class="num">' + E.formatNumber(g.run.resources[r], g.meta.settings.numberFormat) + '</td></tr>';
        }).join('') + '</table>';
      if (!E.ritualAvailable(g.run, g.meta)) {
        body += '<div class="warn-box">尚未满足：需要水脉覆盖 70%、树根覆盖 100%、母菌祭坛 Lv2。</div>';
      } else {
        body += '<div class="info-box">仪式分四阶段。每阶段需要把对应资源保持在目标以上，进度条才会增长；完成时消耗该资源。之后的脉冲链按顺序点亮节点即可。</div>';
      }
      footer = '<button class="small-btn ghost" data-act="close">关闭</button>' +
        (E.ritualAvailable(g.run, g.meta) ? '<button class="small-btn ritual primary" data-act="ritual-start">开始四相注入</button>' : '');
    } else if (r.status === 'active') {
      var cur = g.ritualPhaseTarget();
      var targetAmount = cur.amount;
      var has = g.run.resources[cur.resource] >= targetAmount;
      body = '<p>四相注入进行中。完成一相会消耗对应的目标资源，然后进入下一相。脉冲可以加速当前阶段。</p>';
      var phaseNames = ['糖相', '菌丝相', '磷相', '孢子相'];
      var resNames = ['sugar', 'hypha', 'phosphate', 'spore'];
      for (var i = 0; i < 4; i++) {
        var ph = i + 1;
        var done = r.phase > ph;
        var active = r.phase === ph;
        body += '<div class="ritual-phase ' + (done ? 'done' : active ? 'active' : '') + '"><div class="rp-head"><span>' + phaseNames[i] + ' · ' + D.RESOURCES[resNames[i]].name + '</span><b>' + (done ? '完成' : active ? Math.floor(r.progress * 100) + '%' : '等待') + '</b></div>';
        if (active) {
          body += '<div class="progress"><i style="width:' + Math.floor(r.progress * 100) + '%"></i></div>' +
            '<div class="card-sub">目标 ' + E.formatNumber(targetAmount, g.meta.settings.numberFormat) + ' · 当前 ' + E.formatNumber(g.run.resources[cur.resource], g.meta.settings.numberFormat) + (has ? '（稳定）' : '（不足，进度暂停）') + '</div>';
        }
        body += '</div>';
      }
      body += '<div class="info-box">脉冲加速：' + (g.run.pulse.activeUntil > Date.now() && g.run.pulse.activeLayer === 4 ? '已激活' : '未激活') + '。祭坛等级：Lv' + E.altarLevel(g.run) + '。</div>';
      footer = '<button class="small-btn ghost" data-act="ritual-pulse">施放脉冲稳定</button><button class="small-btn" data-act="close">收起（进度继续）</button>';
    } else if (r.status === 'chain') {
      var remain = Math.max(0, (r.chainDeadline - Date.now()) / 1000);
      body = '<p>最后一步：按顺序点亮 6 个根节点。每个节点有 3 秒窗口；点错或超时会重置链条，但不会损失资源。</p>' +
        '<div class="chain-grid">' + [0, 1, 2, 3, 4, 5].map(function (i) {
          var done = r.chainIndex > i;
          var next = r.chain[r.chainIndex] === i;
          return '<button class="chain-btn ' + (done ? 'done' : next ? 'next' : '') + '" data-act="chain" data-index="' + i + '">' + (done ? '✓' : next ? '◆' : '·') + '<br><small>' + (i + 1) + '</small></button>';
        }).join('') + '</div>' +
        '<div class="stat-line"><span>当前窗口</span><span>' + remain.toFixed(1) + ' 秒</span></div>' +
        '<div class="progress"><i style="width:' + Math.min(100, remain / 3 * 100) + '%"></i></div>' +
        '<div class="card-sub">已失败 ' + (r.fails || 0) + ' 次 · 完美链成就只在一次全连时触发。</div>';
      footer = '<button class="small-btn" data-act="close">暂停链条</button><button class="small-btn" data-act="ritual-pulse">施放脉冲</button>';
    } else {
      body = '<p>母菌已经苏醒。世界树的心跳从地底传上来，森林开始重新呼吸。</p>' +
        '<div class="info-box">你可以继续自由生长、补图鉴与成就，或进入下一周目。</div>';
      footer = '<button class="small-btn primary" data-act="close">继续生长</button><button class="small-btn ritual" data-act="next-cycle">进入下一周目</button>';
    }
    if (this.modalKind === 'ritual') {
      this.setModalBody(body);
      var foot = this.el.modalRoot.querySelector('.modal-foot');
      if (foot) foot.innerHTML = footer;
    } else {
      this.openModal({ title: '大回流', sub: '终局仪式', kind: 'ritual', size: 'large', body: body, footer: footer, onClose: function () {
        if (this.game.run.ritual.status === 'chain') this.game.ritualPaused = true;
      }.bind(this) });
    }
  };

  UI.prototype.openEnding = function (payload) {
    var g = this.game;
    var meta = g.meta;
    var day = payload && payload.day ? payload.day : (meta.stats.bestClearDays || g.clearDay());
    var perfect = payload && payload.perfect;
    var body = '<div style="text-align:center;padding:10px 0 2px"><div class="title-kicker">THE WORLD TREE REMEMBERS</div>' +
      '<h1 style="font-size:42px;letter-spacing:8px;color:var(--sugar);text-shadow:3px 3px 0 #3f7d4e,6px 6px 0 #0b0d0a;margin:8px 0">母菌苏醒</h1>' +
      '<p style="color:var(--text2)">第 ' + day + ' 天 · 第 ' + g.run.season + ' 季 · 第 ' + (g.run.cycle || 1) + ' 轮回</p></div>' +
      '<p>你把糖、菌丝、磷与孢子一起送进祭坛。母菌的心跳穿过世界树的巨根，穿过地下水脉，穿过虫巢与腐叶。地面上的枯枝没有立刻发芽，但土里已经有了一张新的网。</p>' +
      '<p class="info-box">通关后可以继续自由生长，或进入下一周目。成就、图鉴、基因与统计全部保留。</p>' +
      '<h3>本局记录</h3><div class="stat-grid">' +
      '<div class="stat-box"><small>通关用时</small><b>' + day + ' 天</b></div>' +
      '<div class="stat-box"><small>孢子季</small><b>第 ' + g.run.season + ' 季</b></div>' +
      '<div class="stat-box"><small>峰值糖/秒</small><b>' + E.formatNumber(meta.stats.peakSugarRate, meta.settings.numberFormat) + '</b></div>' +
      '<div class="stat-box"><small>峰值孢子/秒</small><b>' + E.formatNumber(meta.stats.peakSporeRate, meta.settings.numberFormat) + '</b></div>' +
      '<div class="stat-box"><small>累计基因</small><b>' + (meta.stats.geneEarnedTotal || 0) + '</b></div>' +
      '<div class="stat-box"><small>完美脉冲链</small><b>' + (perfect ? '是' : (meta.stats.ritualPerfects ? '曾完成' : '否')) + '</b></div>' +
      '</div>' +
      '<p class="muted" style="margin-top:12px">“这一次，你想长成什么样子？”</p>';
    var footer = '<button class="small-btn ghost" data-act="open-achievements">查看成就</button>' +
      '<button class="small-btn primary" data-act="ending-continue">继续生长</button>' +
      '<button class="small-btn ritual" data-act="next-cycle">进入下一周目</button>';
    this.openModal({ title: '通关', sub: '大回流完成', kind: 'ending', size: 'large', body: body, footer: footer });
  };

  UI.prototype.openBlessing = function () {
    var g = this.game;
    var body = '<p>选择一条“母菌祝福”，带入下一周目。周目内所有成本会提高 25%，但祝福与基因会保留。</p><div class="modal-grid three">' +
      D.BLESSINGS.map(function (b) {
        return '<button class="choice-card" data-act="blessing" data-id="' + b.id + '"><h4>' + esc(b.name) + '</h4><p>' + esc(b.desc) + '</p><span class="tag">永久带入本周目</span></button>';
      }).join('') + '</div>';
    this.openModal({ title: '第二轮回', sub: '选择祝福', kind: 'blessing', size: 'large', body: body, footer: '<button class="small-btn ghost" data-act="close">再想想</button>' });
  };

  UI.prototype.openCredits = function () {
    var g = this.game;
    var start = Date.now();
    var body = '<div class="credits"><b>菌络：地下森林</b><br><br>' +
      '企划 / 数值 / 像素 / 前端<br><b>独立制作</b><br><br>' +
      '引擎：HTML + CSS + 原生 JavaScript<br>渲染：程序化 Canvas 像素画<br>存档：localStorage<br><br>' +
      '特别感谢<br>每一个愿意在土里等待的人<br><br>' +
      '<span class="muted">片尾之后，别急着关掉。</span></div>' +
      '<div class="stat-line"><span>停留时间</span><span id="credits-time">0.0 秒</span></div>' +
      '<div class="info-box">停留 10 秒会触发一个隐藏成就。</div>';
    this.openModal({
      title: '制作名单', kind: 'credits', size: 'small', body: body,
      footer: '<button class="small-btn" data-act="credits-close">关闭</button>',
      onOpen: function (rootEl) {
        var el = rootEl.querySelector('#credits-time');
        var timer = setInterval(function () {
          var sec = (Date.now() - start) / 1000;
          if (el) el.textContent = sec.toFixed(1) + ' 秒';
          g.registerCreditsTime(sec);
          if (sec >= 10 && el) el.textContent = '10.0 秒 · 记录了';
        }, 200);
        this.creditsTimer = timer;
      }.bind(this)
    });
  };

  UI.prototype.openConfirm = function (opts) {
    var body = (opts.body || '') +
      (opts.requireText ? '<div class="field"><label>输入“' + esc(opts.requireText) + '”确认</label><input id="confirm-input" autocomplete="off" placeholder="' + esc(opts.requireText) + '"></div>' : '') +
      '<div id="confirm-warning" class="warn-box hidden">文字不匹配。</div>';
    var self = this;
    var confirmData = {
      confirm: function () {
        if (opts.requireText) {
          var input = document.getElementById('confirm-input');
          if (!input || input.value.trim() !== opts.requireText) {
            var w = document.getElementById('confirm-warning');
            if (w) w.classList.remove('hidden');
            return;
          }
        }
        opts.onConfirm();
      }
    };
    this.openModal({
      title: opts.title || '确认', kind: 'confirm', size: 'small',
      data: confirmData,
      body: body,
      footer: '<button class="small-btn ghost" data-act="close">取消</button><button class="small-btn ' + (opts.danger ? 'danger' : 'primary') + '" data-act="confirm">' + esc(opts.confirmLabel || '确认') + '</button>',
      onOpen: function (rootEl) {
        var input = rootEl.querySelector('#confirm-input');
        if (input) input.focus();
      }
    });
  };

  UI.prototype.showOffline = function (report) {
    this.pendingOffline = null;
    var g = this.game;
    var mode = g.meta.settings.numberFormat;
    var body = '<p>你离开了 ' + durationText(report.rawSeconds) + '。离线收益最多累计 8 小时，本次计入 <b>' + durationText(report.seconds) + '</b>，效率 <b>' + Math.round(report.efficiency * 100) + '%</b>。</p>' +
      (report.capped ? '<div class="warn-box">离开时间超过 8 小时，超出部分没有计入。</div>' : '') +
      '<div class="offline-gain">' +
      D.RESOURCE_ORDER.map(function (r) {
        return '<div class="g"><span>' + D.RESOURCES[r].name + '</span><b>+' + E.formatNumber(report.gains[r], mode) + '</b></div>';
      }).join('') + '</div>' +
      '<div class="card-sub" style="margin-top:6px">有效时长：' + durationText(report.seconds * report.efficiency) + '。离线不触发脉冲、自动购买与自动殖民。</div>' +
      (report.limitedBy ? '<div class="info-box">孢子转化受到离线糖/磷收益限制，只消耗了部分投入。</div>' : '') +
      '<div class="card-sub">孢子转化消耗：糖 ' + E.formatNumber(report.consumed.sugar, mode) + ' · 磷 ' + E.formatNumber(report.consumed.phosphate, mode) + '</div>';
    this.openModal({
      title: '离线收益', sub: '森林在你离开时也在生长', kind: 'offline', size: 'small', body: body,
      footer: '<button class="small-btn primary" data-act="close">收取并继续</button>'
    });
  };

  root.MushUI = { UI: UI };
})(typeof globalThis !== 'undefined' ? globalThis : this);
