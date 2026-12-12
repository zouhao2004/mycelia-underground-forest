/* 菌络：地下森林 — 游戏状态与操作 */
(function (root) {
  'use strict';
  var D = root.MushData;
  var E = root.MushEconomy;

  function nowMs() { return Date.now(); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function normalizeMeta(meta) {
    var base = E.newMeta(Date.now());
    meta = meta || {};
    for (var k in base) if (meta[k] === undefined) meta[k] = base[k];
    if (!meta.stats) meta.stats = base.stats;
    for (var sk in base.stats) if (meta.stats[sk] === undefined) meta.stats[sk] = base.stats[sk];
    if (!meta.settings) meta.settings = base.settings;
    for (var stk in base.settings) if (meta.settings[stk] === undefined) meta.settings[stk] = base.settings[stk];
    if (!meta.flags) meta.flags = base.flags;
    for (var fk in base.flags) if (meta.flags[fk] === undefined) meta.flags[fk] = base.flags[fk];
    if (!meta.achievements) meta.achievements = {};
    if (!meta.codex) meta.codex = {};
    if (!meta.genes) meta.genes = {};
    if (!meta.stats.firstPlayedAt || meta.stats.firstPlayedAt <= 0) meta.stats.firstPlayedAt = Date.now();
    if (!meta.stats.daysPlayed) meta.stats.daysPlayed = [];
    if (!meta.stats.seasons) meta.stats.seasons = [];
    if (!meta.stats.facilityTypesEver) meta.stats.facilityTypesEver = {};
    return meta;
  }

  function normalizeRun(run, meta) {
    if (!run) return E.newRun(meta, { now: Date.now() });
    if (!run.resources) run.resources = clone(D.START_RESOURCES);
    for (var r of D.RESOURCE_ORDER) if (typeof run.resources[r] !== 'number' || !isFinite(run.resources[r])) run.resources[r] = 0;
    for (var r2 of D.RESOURCE_ORDER) run.resources[r2] = E.sanitize(run.resources[r2]);
    if (!run.strata || run.strata.length !== 5) run.strata = E.newRun(meta, { now: Date.now() }).strata;
    for (var i = 0; i < 5; i++) {
      var st = run.strata[i] = run.strata[i] || { id: D.STRATA[i].id, unlocked: i === 0, nodes: [] };
      if (st.unlocked === undefined) st.unlocked = i === 0;
      if (!st.nodes || st.nodes.length !== 7) {
        st.nodes = [];
        for (var j = 0; j < 7; j++) st.nodes.push({ facilityId: null, level: 0, invested: {} });
      }
      for (var j2 = 0; j2 < st.nodes.length; j2++) {
        var n = st.nodes[j2];
        if (!n.invested) n.invested = {};
        if (n.facilityId && !D.FACILITIES[n.facilityId]) { n.facilityId = null; n.level = 0; }
        n.level = Math.max(0, Math.min(20, Math.floor(n.level || 0)));
      }
    }
    if (!run.upgrades) run.upgrades = {};
    if (!run.contracts) run.contracts = [];
    if (!run.mutations) run.mutations = [];
    if (!run.pulse) run.pulse = { charges: 1, maxCharges: 1, nextChargeAt: 0, activeUntil: 0, activeLayer: -1, afterglowUntil: 0 };
    if (!run.timers) run.timers = { autoPulseAt: 0, autoBuyAt: 0, autoSporeAt: 0, autoConnectAt: 0, sporeRainAt: 0 };
    if (!run.ritual) run.ritual = { status: 'idle', phase: 0, progress: 0, chain: [], chainIndex: 0, chainDeadline: 0, fails: 0, perfect: false };
    if (!run.flags) run.flags = { tutorialDone: !!(meta.flags && meta.flags.seenIntro), hat: false, resignUsed: false, endingSeen: false };
    if (run.flags.tutorialDone === undefined) run.flags.tutorialDone = !!(meta.flags && meta.flags.seenIntro);
    if (!run.stats) run.stats = {};
    var defaults = {
      seasonSpores: 0, facilitiesBuilt: 0, facilityTypes: { gland: true, hypha: true },
      contractsChosen: 0, resigns: 0, peakSugar: 0, peakSpore: 0,
      geneGained: 0
    };
    for (var k in defaults) if (run.stats[k] === undefined) run.stats[k] = defaults[k];
    if (!run.stats.facilityTypes) run.stats.facilityTypes = { gland: true, hypha: true };
    if (!run.contractOffers) run.contractOffers = [];
    run.season = Math.max(1, Math.floor(run.season || 1));
    run.cycle = Math.max(1, Math.floor(run.cycle || 1));
    if (run.seasonSpores === undefined) run.seasonSpores = run.stats.seasonSpores || 0;
    if (!run.startedAt) run.startedAt = Date.now();
    if (!run.runStartedAt) run.runStartedAt = Date.now();
    if (!run.motherName) run.motherName = meta.motherName || '母菌';
    return run;
  }

  function Game(saved) {
    this.meta = null;
    this.run = null;
    this.listeners = {};
    this.currentRates = { total: { sugar: 0, hypha: 0, phosphate: 0, spore: 0 }, gross: { sugar: 0, hypha: 0, phosphate: 0, spore: 0 }, effects: {} };
    this.ui = { currentLayer: 0, selectedNode: null, tab: 'build', buyAmount: 1 };
    this.lastTickAt = Date.now();
    this.lastSaveAt = 0;
    this.timeScale = 1;
    this.offlineReport = null;
    this.mutationOffer = null;
    this.ritualPaused = false;
    this.devMode = false;
    this.started = false;
    this.imported = !!(saved && saved.__imported);
    this.init(saved);
  }

  Game.prototype.on = function (evt, fn) {
    (this.listeners[evt] = this.listeners[evt] || []).push(fn);
  };
  Game.prototype.emit = function (evt, payload) {
    var arr = this.listeners[evt] || [];
    for (var i = 0; i < arr.length; i++) {
      try { arr[i](payload); } catch (e) { console.error(e); }
    }
  };

  Game.prototype.init = function (saved) {
    var meta = (saved && saved.meta) || E.newMeta(Date.now());
    this.meta = normalizeMeta(meta);
    this.run = normalizeRun((saved && saved.run) || null, this.meta);
    if (saved && saved.lastSavedAt) this.lastSavedAt = saved.lastSavedAt;
    else this.lastSavedAt = Date.now();
    E.recordDay(this.meta);

    // 初始图鉴
    this.unlockCodexSilent('stratum_s1');
    this.unlockCodexSilent('story_log');
    if (!this.meta.stats.facilityTypesEver) this.meta.stats.facilityTypesEver = {};
    for (var i = 0; i < this.run.strata[0].nodes.length; i++) {
      var n = this.run.strata[0].nodes[i];
      if (n.facilityId) {
        this.unlockCodexSilent('fac_' + n.facilityId);
        this.meta.stats.facilityTypesEver[n.facilityId] = true;
      }
    }
    if (this.run.contracts) this.run.contracts.forEach(function (c) { this.unlockCodexSilent('con_' + c); }, this);
    if (this.run.mutations) this.run.mutations.forEach(function (m) { this.unlockCodexSilent('mut_' + m); }, this);
    for (var s = 0; s < 5; s++) if (this.run.strata[s].unlocked) this.unlockCodexSilent('stratum_' + D.STRATA[s].id);

    var hour = new Date().getHours();
    if (hour >= 0 && hour < 4) this.meta.flags.nightVisit = true;
    if (this.run.flags.tutorialDone) this.meta.flags.seenIntro = true;

    // 离线结算
    var elapsed = (Date.now() - this.lastSavedAt) / 1000;
    if (saved && elapsed > 60) {
      this.offlineReport = this.settleOffline(elapsed);
    }
    this.lastTickAt = Date.now();
    this.updatePulseMax();
    this.ensureContractOffers();
    this.checkAchievements();
    this.currentRates = E.computeRates(this.run, this.meta, Date.now());
    this.started = true;
    this.emit('loaded', this.offlineReport);
  };

  Game.prototype.save = function (manual) {
    this.lastSaveAt = Date.now();
    if (root.MushSave && root.MushSave.save) {
      var ok = root.MushSave.save(this);
      if (manual) this.toast(ok ? '已保存到本地。' : '保存失败：本地存储不可用。', ok ? 'ok' : 'bad');
      return ok;
    }
    return false;
  };

  Game.prototype.toast = function (text, kind) {
    this.emit('toast', { text: text, kind: kind || 'info' });
  };

  Game.prototype.log = function (text) {
    this.emit('log', { text: text, at: Date.now() });
  };

  Game.prototype.updatePulseMax = function () {
    var eff = E.getEffects(this.run, this.meta);
    var max = 1 + Math.max(0, Math.floor(eff.pulseCharges));
    if (!this.run.pulse) this.run.pulse = { charges: max, maxCharges: max, activeUntil: 0, activeLayer: -1, afterglowUntil: 0 };
    this.run.pulse.maxCharges = max;
    if (this.run.pulse.charges > max) this.run.pulse.charges = max;
    if (this.run.pulse.charges === undefined || !isFinite(this.run.pulse.charges)) this.run.pulse.charges = max;
    this.run.pulse.currentMax = max;
  };

  Game.prototype.tick = function (dtSeconds) {
    if (!this.run || !this.meta) return;
    var dt = Math.max(0, Math.min(3600, Number(dtSeconds) || 0));
    if (dt <= 0) return;
    var now = Date.now();
    var rates = E.computeRates(this.run, this.meta, now);
    this.currentRates = rates;
    for (var ri = 0; ri < D.RESOURCE_ORDER.length; ri++) {
      var r = D.RESOURCE_ORDER[ri];
      this.run.resources[r] = E.sanitize((this.run.resources[r] || 0) + rates.total[r] * dt);
    }
    this.run.seasonSpores = (this.run.seasonSpores || 0) + rates.total.spore * dt;
    this.run.stats.seasonSpores = (this.run.stats.seasonSpores || 0) + rates.total.spore * dt;
    this.run.stats.peakSugar = Math.max(this.run.stats.peakSugar || 0, rates.total.sugar);
    this.run.stats.peakSpore = Math.max(this.run.stats.peakSpore || 0, rates.total.spore);
    var st = this.meta.stats;
    st.totalSugar += rates.total.sugar * dt;
    st.totalHypha += rates.total.hypha * dt;
    st.totalPhosphate += rates.total.phosphate * dt;
    st.totalSpore += rates.total.spore * dt;
    st.peakSugarRate = Math.max(st.peakSugarRate || 0, rates.total.sugar);
    st.peakSporeRate = Math.max(st.peakSporeRate || 0, rates.total.spore);
    st.totalPlaySeconds += dt;
    st.totalSeconds = (st.totalSeconds || 0) + dt;
    this.run.stats.peakSugarRate = Math.max(this.run.stats.peakSugarRate || 0, rates.total.sugar);
    this.run.stats.peakSporeRate = Math.max(this.run.stats.peakSporeRate || 0, rates.total.spore);

    // 脉冲充能
    var eff = rates.effects;
    this.run.pulse.maxCharges = 1 + Math.max(0, Math.floor(eff.pulseCharges || 0));
    var cooldown = Math.max(12, D.PULSE_COOLDOWN + (eff.pulseCooldown || 0));
    var maxCharges = this.run.pulse.maxCharges;
    if (this.run.pulse.charges < maxCharges) {
      this.run.pulse.charges = Math.min(maxCharges, this.run.pulse.charges + dt / cooldown);
    }
    if (this.run.pulse.charges > maxCharges) this.run.pulse.charges = maxCharges;

    // 自动化
    if (eff.autoPulse && now >= (this.run.timers.autoPulseAt || 0)) {
      var layer = E.highestUnlocked(this.run);
      this.usePulse(layer, true);
      this.run.timers.autoPulseAt = now + 60000;
    }
    if (eff.autoBuy && now >= (this.run.timers.autoBuyAt || 0)) {
      this.autoBuyOne();
      this.run.timers.autoBuyAt = now + Math.max(1, eff.autoBuyInterval || 3) * 1000;
    }
    if ((eff.autoSpore || eff.sporeBurst) && now >= (this.run.timers.autoSporeAt || 0)) {
      var add = rates.total.spore * 10;
      if (add > 0) {
        this.run.resources.spore = E.sanitize((this.run.resources.spore || 0) + add);
        this.run.seasonSpores += add;
        this.run.stats.seasonSpores += add;
      }
      this.run.timers.autoSporeAt = now + (eff.sporeBurst ? 30000 : 60000);
    }
    if (eff.sporeRain && now >= (this.run.timers.sporeRainAt || 0)) {
      var add2 = rates.total.spore * 60;
      if (add2 > 0) {
        this.run.resources.spore = E.sanitize((this.run.resources.spore || 0) + add2);
        this.run.seasonSpores += add2;
        this.run.stats.seasonSpores += add2;
        this.toast('孢子雨：+' + E.formatNumber(add2, this.meta.settings.numberFormat) + ' 孢子', 'spore');
      }
      this.run.timers.sporeRainAt = now + 600000;
    }
    if (eff.autoConnect && now >= (this.run.timers.autoConnectAt || 0)) {
      this.autoConnectOne();
      this.run.timers.autoConnectAt = now + 300000;
    }

    this.tickRitual(dt, now);
    this.meta.flags.lastSeenAt = now;
    this.meta.stats.currentSeason = this.run.season;
    if (this.run.seasonSpores > (this.meta.stats.maxSeasonSpores || 0)) this.meta.stats.maxSeasonSpores = this.run.seasonSpores;
    if (this.run.stats.seasonSpores > (this.meta.stats.maxSeasonSpores || 0)) this.meta.stats.maxSeasonSpores = this.run.stats.seasonSpores;

    // 按天记录
    E.recordDay(this.meta);
    this.updatePulseMax();
    this.checkAchievements();
    this.emit('tick', { rates: rates, now: now });
  };

  Game.prototype.autoBuyOne = function () {
    var best = null;
    for (var s = 0; s < 5; s++) {
      if (!this.run.strata[s].unlocked) continue;
      for (var n = 0; n < 7; n++) {
        var node = this.run.strata[s].nodes[n];
        if (!node.facilityId) continue;
        var cost = E.getFacilityUpgradeCost(this.run, this.meta, s, n);
        if (!cost || !E.canAfford(this.run, cost)) continue;
        var total = 0;
        for (var r in cost) total += Number(cost[r]);
        if (!best || total < best.total) best = { s: s, n: n, total: total };
      }
    }
    if (best) {
      var res = E.upgradeFacility(this.run, this.meta, best.s, best.n);
      if (res.ok) {
        this.emit('purchase', { type: 'autoLevel', s: best.s, n: best.n });
        this.uiDirty = true;
      }
    }
  };

  Game.prototype.autoConnectOne = function () {
    var candidate = null;
    var next = E.highestUnlocked(this.run) + 1;
    // 优先补当前层的覆盖，再考虑最便宜的节点
    for (var s = Math.min(E.highestUnlocked(this.run), 4); s >= 0; s--) {
      if (!this.run.strata[s].unlocked) continue;
      for (var n = 0; n < 7; n++) {
        if (this.run.strata[s].nodes[n].facilityId) continue;
        var order = ['gland', 'hypha', 'rotwood', 'phosphate', 'sporecap'];
        for (var oi = 0; oi < order.length; oi++) {
          var fid = order[oi];
          var f = D.FACILITIES[fid];
          if (D.STRATA[s].idx < f.unlockStratum) continue;
          if (f.unique === 'stratum' && E.countFacilityInStratum(this.run, s, fid) > 0) continue;
          if (f.unique === 'global' && E.hasFacilityType(this.run, fid)) continue;
          if (E.canBuild(this.run, this.meta, s, n, fid)) {
            candidate = { s: s, n: n, fid: fid };
            break;
          }
        }
        if (candidate) break;
      }
      if (candidate) break;
    }
    if (candidate) {
      var res = E.buyNodeAndFacility(this.run, this.meta, candidate.s, candidate.n, candidate.fid);
      if (res.ok) {
        this.toast('自动连接：' + D.FACILITIES[candidate.fid].name, 'ok');
        this.unlockCodex('fac_' + candidate.fid);
        this.emit('purchase', { type: 'autoBuild', s: candidate.s, n: candidate.n });
      }
    }
  };

  Game.prototype.usePulse = function (layer, silent) {
    if (layer === undefined || layer === null) layer = this.ui.currentLayer;
    if (!this.run.strata[layer] || !this.run.strata[layer].unlocked) { if (!silent) this.toast('这一层还没有连接。', 'bad'); return false; }
    if ((this.run.pulse.charges || 0) < 1) { if (!silent) this.toast('脉冲还在恢复。', 'bad'); return false; }
    var now = Date.now();
    var eff = E.getEffects(this.run, this.meta);
    var duration = D.PULSE_DURATION * 1000;
    this.run.pulse.charges = Math.max(0, this.run.pulse.charges - 1);
    this.run.pulse.activeLayer = layer;
    this.run.pulse.activeUntil = now + duration;
    this.run.pulse.afterglowUntil = now + duration + ((eff.afterglow) ? 20000 : 0);
    this.run.flags.tutorialDone = true;
    this.meta.flags.seenIntro = true;
    if (!silent) {
      this.log('营养脉冲：' + D.STRATA[layer].name);
      this.toast('脉冲涌入' + D.STRATA[layer].name + '。', 'pulse');
    }
    this.checkAchievements();
    this.emit('pulse', { layer: layer, until: this.run.pulse.activeUntil });
    return true;
  };

  Game.prototype.startPulseCooldown = function () {
    // 充能由 tick 平滑处理，保留接口
  };

  Game.prototype.purchaseBuild = function (s, n, fid) {
    var res = E.buyNodeAndFacility(this.run, this.meta, s, n, fid);
    if (!res.ok) {
      this.toast('建造失败：' + (res.reason || '资源不足'), 'bad');
      return res;
    }
    this.run.stats.facilitiesBuilt = (this.run.stats.facilitiesBuilt || 0) + 1;
    if (!this.run.stats.facilityTypes) this.run.stats.facilityTypes = {};
    this.run.stats.facilityTypes[fid] = true;
    if (!this.meta.stats.facilityTypesEver) this.meta.stats.facilityTypesEver = {};
    this.meta.stats.facilityTypesEver[fid] = true;
    this.meta.stats.facilitiesTotal = (this.meta.stats.facilitiesTotal || 0) + 1;
    this.unlockCodex('fac_' + fid);
    if (fid === 'altar') {
      this.unlockCodex('story_mother');
      this.toast('母菌祭坛已建。它在等待回流。', 'ok');
    } else {
      this.toast(D.FACILITIES[fid].name + ' 已生长。', 'ok');
    }
    this.ui.selectedNode = n;
    this.emit('purchase', { type: 'build', s: s, n: n, fid: fid });
    this.checkAchievements();
    this.save(false);
    return res;
  };

  Game.prototype.purchaseUpgrade = function (id) {
    var res = E.buyUpgrade(this.run, this.meta, id);
    if (!res.ok) { this.toast('升级失败：' + (res.reason || '资源不足'), 'bad'); return res; }
    this.meta.stats.upgradesTotal = (this.meta.stats.upgradesTotal || 0) + 1;
    var u = E.find(D.UPGRADES, id);
    this.toast('升级：' + (u ? u.name : id), 'ok');
    this.ensureContractOffers();
    this.emit('purchase', { type: 'upgrade', id: id });
    this.checkAchievements();
    this.save(false);
    return res;
  };

  Game.prototype.getFacilityUpgradeTotal = function (s, n, amount) {
    var level = this.run.strata[s].nodes[n].level;
    var f = D.FACILITIES[this.run.strata[s].nodes[n].facilityId];
    if (!f) return { count: 0, cost: {}, levels: [] };
    var max = f.maxLevel;
    var remaining = amount === 'max' ? max - level : Math.max(1, Number(amount) || 1);
    remaining = Math.min(remaining, max - level);
    var total = {};
    var levels = [];
    // 用当前成本逐级模拟（不修改状态）
    var fake = clone(this.run);
    for (var i = 0; i < remaining; i++) {
      var cost = E.getFacilityUpgradeCost(fake, this.meta, s, n);
      if (!cost) break;
      var can = true;
      for (var r in cost) if ((fake.resources[r] || 0) < cost[r]) { can = false; break; }
      if (!can) break;
      levels.push({ level: fake.strata[s].nodes[n].level + 1, cost: cost });
      for (var r2 in cost) total[r2] = (total[r2] || 0) + cost[r2];
      // 模拟支付并升级，以计算下一级成本
      for (var r3 in cost) fake.resources[r3] = Math.max(0, (fake.resources[r3] || 0) - cost[r3]);
      fake.strata[s].nodes[n].level += 1;
    }
    return { count: levels.length, cost: total, levels: levels };
  };

  Game.prototype.upgradeFacility = function (s, n, amount) {
    amount = amount || 1;
    if (amount === 1) {
      var res = E.upgradeFacility(this.run, this.meta, s, n);
      if (!res.ok) { this.toast('升级失败：' + (res.reason || '资源不足'), 'bad'); return res; }
      this.emit('purchase', { type: 'level', s: s, n: n, level: res.level });
      this.checkAchievements();
      this.save(false);
      return res;
    }
    var total = this.getFacilityUpgradeTotal(s, n, amount);
    if (!total.count) { this.toast('资源不足或已满级。', 'bad'); return { ok: false }; }
    var count = 0;
    for (var i = 0; i < total.count; i++) {
      var res2 = E.upgradeFacility(this.run, this.meta, s, n);
      if (!res2.ok) break;
      count++;
    }
    if (!count) { this.toast('资源不足。', 'bad'); return { ok: false }; }
    var finalLevel = this.run.strata[s].nodes[n].level;
    this.toast('设施升至 Lv' + finalLevel + '。', 'ok');
    this.emit('purchase', { type: 'level', s: s, n: n, level: finalLevel });
    this.checkAchievements();
    this.save(false);
    return { ok: true, count: count, level: finalLevel };
  };

  Game.prototype.sellFacility = function (s, n) {
    var res = E.sellFacility(this.run, s, n);
    if (!res.ok) return res;
    this.toast('已拆除 ' + (D.FACILITIES[res.old] ? D.FACILITIES[res.old].name : '设施') + '，返还 80% 资源。', 'info');
    this.ui.selectedNode = null;
    this.emit('purchase', { type: 'sell', s: s, n: n });
    this.save(false);
    return res;
  };

  Game.prototype.unlockStratum = function (sIdx) {
    var res = E.unlockStratum(this.run, this.meta, sIdx);
    if (!res.ok) { this.toast('解锁失败：' + (res.reason || '条件不足'), 'bad'); return res; }
    this.unlockCodex('stratum_' + D.STRATA[sIdx].id);
    if (sIdx === 1) { this.unlockCodex('story_surface'); this.unlockCodex('creature_worm'); }
    if (sIdx === 2) { this.unlockCodex('creature_beetle'); this.unlockCodex('creature_moth'); }
    if (sIdx === 3) { this.unlockCodex('creature_lichen'); }
    if (sIdx === 4) { this.unlockCodex('creature_archaea'); }
    this.toast('新的地层：' + D.STRATA[sIdx].name + '。', 'unlock');
    this.run.contractOffers = [];
    this.ensureContractOffers();
    this.ui.currentLayer = sIdx;
    this.ui.selectedNode = null;
    this.emit('unlock', { sIdx: sIdx });
    this.checkAchievements();
    this.save(false);
    return res;
  };

  Game.prototype.ensureContractOffers = function () {
    if (E.highestUnlocked(this.run) < 1) { this.run.contractOffers = []; return; }
    var slots = E.getContractSlots(this.run, this.meta);
    if (this.run.contracts.length >= slots) { this.run.contractOffers = []; return; }
    if (this.run.contractOffers && this.run.contractOffers.length >= 3) return;
    var pool = D.CONTRACTS.map(function (c) { return c.id; }).filter(function (id) {
      return this.run.contracts.indexOf(id) < 0 && this.run.contractOffers.indexOf(id) < 0;
    }, this);
    var offers = [];
    while (offers.length < 3 && pool.length) {
      var idx = Math.floor(Math.random() * pool.length);
      offers.push(pool.splice(idx, 1)[0]);
    }
    this.run.contractOffers = offers;
  };

  Game.prototype.chooseContract = function (id) {
    if (this.run.contractOffers.indexOf(id) < 0) return { ok: false };
    var slots = E.getContractSlots(this.run, this.meta);
    if (this.run.contracts.length >= slots) { this.toast('契约槽已满。', 'bad'); return { ok: false }; }
    this.run.contracts.push(id);
    this.run.stats.contractsChosen = (this.run.stats.contractsChosen || 0) + 1;
    this.meta.stats.contractsTotal = (this.meta.stats.contractsTotal || 0) + 1;
    this.meta.stats.contractsChosenTotal = (this.meta.stats.contractsChosenTotal || 0) + 1;
    this.run.contractOffers = [];
    this.ensureContractOffers();
    this.unlockCodex('con_' + id);
    this.toast('契约：' + E.find(D.CONTRACTS, id).name, 'ok');
    this.emit('contract', { id: id });
    this.checkAchievements();
    this.save(false);
    return { ok: true };
  };

  Game.prototype.resignContract = function (id) {
    var eff = E.getEffects(this.run, this.meta);
    if (!eff.freeResign) { this.toast('还没有重签契约的能力。', 'bad'); return { ok: false }; }
    if (this.run.flags.resignUsed) { this.toast('本季的重签已经用过了。', 'bad'); return { ok: false }; }
    var idx = this.run.contracts.indexOf(id);
    if (idx < 0) return { ok: false };
    this.run.contracts.splice(idx, 1);
    this.run.stats.resigns = (this.run.stats.resigns || 0) + 1;
    this.meta.stats.resignsTotal = (this.meta.stats.resignsTotal || 0) + 1;
    this.run.flags.resignUsed = true;
    this.run.contractOffers = [];
    this.ensureContractOffers();
    this.toast('契约已重签，旧的连接断开。', 'info');
    this.emit('contract', { id: id, resign: true });
    this.checkAchievements();
    this.save(false);
    return { ok: true };
  };

  Game.prototype.buyGene = function (id) {
    var g = E.find(D.GENES, id);
    if (!g || this.meta.genes[id]) return { ok: false };
    if (this.meta.genePoints < g.cost) { this.toast('基因点不足。', 'bad'); return { ok: false }; }
    for (var i = 0; i < (g.req || []).length; i++) if (!this.meta.genes[g.req[i]]) { this.toast('需要先解锁前置基因。', 'bad'); return { ok: false }; }
    this.meta.genePoints -= g.cost;
    this.meta.genes[id] = true;
    this.toast('基因解锁：' + g.name, 'gene');
    this.ensureContractOffers();
    this.emit('gene', { id: id });
    this.checkAchievements();
    this.save(false);
    return { ok: true };
  };

  Game.prototype.canBuildMotherBed = function () {
    return E.canBuildMotherBed(this.run, this.meta);
  };

  Game.prototype.buildMotherBed = function () {
    if (this.run.motherBed) { this.toast('孢子母床已经凝结。', 'info'); return { ok: false }; }
    if (!E.canBuildMotherBed(this.run, this.meta)) {
      this.toast('还不能凝结母床：需要虫巢层 85% 覆盖和足够资源。', 'bad');
      return { ok: false };
    }
    var cost = E.motherBedCost(this.run);
    E.pay(this.run, cost);
    this.run.motherBed = true;
    this.toast('孢子母床凝结完成。可以进入孢子季了。', 'unlock');
    this.unlockCodex('story_first_season');
    this.emit('motherbed');
    this.save(false);
    return { ok: true };
  };

  Game.prototype.getMutationOffer = function () {
    if (this.mutationOffer && this.mutationOffer.length === 3) return this.mutationOffer.slice();
    var ids = D.MUTATIONS.map(function (m) { return m.id; }).filter(function (id) { return id !== 'steady'; });
    var picks = ['steady'];
    while (picks.length < 3 && ids.length) {
      picks.push(ids.splice(Math.floor(Math.random() * ids.length), 1)[0]);
    }
    // 随机顺序，但稳健始终存在
    picks.sort(function () { return Math.random() - 0.5; });
    this.mutationOffer = picks;
    return picks.slice();
  };

  Game.prototype.getPrestigePreview = function () {
    return {
      gain: E.computePrestigeGain(this.run, this.meta),
      motherBed: this.run.motherBed,
      can: E.canPrestige(this.run, this.meta),
      coverage: E.coverage(this.run, 2)
    };
  };

  Game.prototype.prestige = function (mutations) {
    if (!E.canPrestige(this.run, this.meta)) { this.toast('还不能进入孢子季。', 'bad'); return { ok: false }; }
    mutations = mutations || [];
    if (mutations.length !== 2) { this.toast('请选择 2 个突变。', 'bad'); return { ok: false }; }
    var gain = E.computePrestigeGain(this.run, this.meta);
    this.meta.genePoints += gain;
    this.meta.stats.geneEarnedTotal = (this.meta.stats.geneEarnedTotal || 0) + gain;
    this.run.stats.geneGained = (this.run.stats.geneGained || 0) + gain;
    this.meta.stats.seasonsCompleted = (this.meta.stats.seasonsCompleted || 0) + 1;
    var day = this.clearDay();
    this.meta.stats.seasons.push({
      season: this.run.season, day: day, gene: gain,
      spores: this.run.stats.seasonSpores || 0, at: Date.now()
    });
    this.meta.stats.bestSeasonDays = this.meta.stats.bestSeasonDays ? Math.min(this.meta.stats.bestSeasonDays, day) : day;
    this.unlockCodexSilent('story_first_season');
    var eff = E.getEffects(this.run, this.meta);
    var retained = null;
    if (eff.keepFacility) {
      var best = null;
      for (var s = 0; s < 5; s++) {
        for (var n = 0; n < 7; n++) {
          var node = this.run.strata[s].nodes[n];
          var fdef = node.facilityId ? D.FACILITIES[node.facilityId] : null;
          if (fdef && !fdef.unique && node.facilityId !== 'altar' && (!best || node.level > best.level)) best = { facilityId: node.facilityId, level: node.level };
        }
      }
      if (best) retained = best;
    }
    var oldSeason = this.run.season;
    var oldCycle = this.run.cycle;
    var blessing = this.run.blessing;
    for (var mi = 0; mi < mutations.length; mi++) this.unlockCodexSilent('mut_' + mutations[mi]);
    this.mutationOffer = null;
    this.run = E.newRun(this.meta, {
      season: oldSeason + 1, cycle: oldCycle, blessing: blessing,
      mutations: mutations, retained: retained, now: Date.now()
    });
    this.ui.currentLayer = 0;
    this.ui.selectedNode = null;
    this.ui.tab = 'build';
    this.run.contractOffers = [];
    this.ensureContractOffers();
    this.toast('孢子季 ' + oldSeason + ' 结束。获得 ' + gain + ' 基因点。', 'prestige');
    this.log('枯荣：第 ' + oldSeason + ' 季结束，第 ' + (oldSeason + 1) + ' 季开始。');
    this.checkAchievements();
    this.save(false);
    return { ok: true, gain: gain, retained: retained };
  };

  Game.prototype.clearDay = function () {
    var first = this.meta.stats.firstPlayedAt || Date.now();
    return Math.max(1, Math.floor((Date.now() - first) / 86400000) + 1);
  };

  Game.prototype.startRitual = function () {
    if (!E.ritualAvailable(this.run, this.meta)) { this.toast('仪式条件尚未满足。', 'bad'); return { ok: false }; }
    this.run.ritual = {
      status: 'active', phase: 1, progress: 0,
      chain: [], chainIndex: 0, chainDeadline: 0, fails: 0, perfect: false, startedAt: Date.now()
    };
    this.meta.stats.ritualAttempts = (this.meta.stats.ritualAttempts || 0) + 1;
    this.ritualPaused = false;
    this.unlockCodex('story_mother');
    this.toast('大回流开始。让四种资源在祭坛里保持稳定。', 'ritual');
    this.emit('ritualStart');
    this.save(false);
    return { ok: true };
  };

  Game.prototype.ritualPhaseTarget = function () {
    var t = E.ritualTargets();
    var map = { 1: 'sugar', 2: 'hypha', 3: 'phosphate', 4: 'spore' };
    return { resource: map[this.run.ritual.phase] || 'sugar', amount: t[map[this.run.ritual.phase]] || 0 };
  };

  Game.prototype.tickRitual = function (dt, now) {
    var r = this.run.ritual;
    if (!r || r.status !== 'active') return;
    var target = this.ritualPhaseTarget();
    if (!target.resource || !target.amount) return;
    if ((this.run.resources[target.resource] || 0) >= target.amount) {
      var duration = E.ritualDuration(this.run, this.meta);
      var pulse = this.run.pulse.activeUntil > now && this.run.pulse.activeLayer === this.ui.currentLayer ? 1.5 : 1;
      r.progress += (dt / duration) * pulse;
      if (r.progress >= 1) {
        this.run.resources[target.resource] = E.sanitize((this.run.resources[target.resource] || 0) - target.amount);
        r.progress = 0;
        r.phase += 1;
        if (r.phase > 4) {
          r.status = 'chain';
          r.phase = 5;
          r.chainIndex = 0;
          r.chain = shuffle([0, 1, 2, 3, 4, 5]);
          r.chainDeadline = now + 3000 + (E.getEffects(this.run, this.meta).autoPulse ? 1000 : 0);
          r.perfect = true;
          this.toast('四相稳定。最后，点亮脉冲链。', 'ritual');
          this.emit('ritualChain');
        } else {
          this.toast('回流完成一相：' + D.RESOURCES[target.resource].name, 'ok');
        }
      }
    }
    if (r.status === 'chain' && !this.ritualPaused && now > r.chainDeadline) {
      r.chainIndex = 0;
      r.fails = (r.fails || 0) + 1;
      r.perfect = false;
      r.chainDeadline = now + 3000;
      this.toast('脉冲链断了，重新开始（不损失资源）。', 'bad');
    }
  };

  Game.prototype.chainClick = function (idx) {
    var r = this.run.ritual;
    if (!r || r.status !== 'chain') return false;
    if (idx === r.chain[r.chainIndex]) {
      r.chainIndex += 1;
      r.chainDeadline = Date.now() + 3000;
      if (r.chainIndex >= r.chain.length) {
        this.completeRitual(r.perfect);
      }
      return true;
    }
    r.chainIndex = 0;
    r.fails = (r.fails || 0) + 1;
    r.perfect = false;
    r.chainDeadline = Date.now() + 3000;
    this.toast('顺序错了，脉冲链重置。', 'bad');
    return false;
  };

  Game.prototype.completeRitual = function (perfect) {
    var r = this.run.ritual;
    r.status = 'done';
    r.phase = 6;
    this.run.cleared = true;
    this.run.flags.endingSeen = false;
    var day = this.clearDay();
    this.meta.stats.clears = (this.meta.stats.clears || 0) + 1;
    this.meta.stats.firstClearAt = this.meta.stats.firstClearAt || Date.now();
    this.meta.stats.bestClearDays = this.meta.stats.bestClearDays ? Math.min(this.meta.stats.bestClearDays, day) : day;
    this.meta.stats.bestClearAt = Date.now();
    this.meta.stats.lastClearDays = day;
    if (perfect) {
      this.meta.stats.ritualPerfects = (this.meta.stats.ritualPerfects || 0) + 1;
      this.meta.flags.ritualPerfect = true;
    }
    this.meta.stats.seasons.push({ season: this.run.season, day: day, clear: true, at: Date.now() });
    this.unlockCodex('story_heart');
    this.unlockCodex('story_cycle');
    this.toast('母菌苏醒。世界树开始呼吸。', 'clear');
    this.log('通关：第 ' + day + ' 天，第 ' + this.run.season + ' 季。');
    this.emit('clear', { day: day, perfect: perfect });
    this.checkAchievements();
    this.save(false);
  };

  Game.prototype.startNextCycle = function (blessingId) {
    if (!this.run.cleared) return { ok: false };
    var oldCycle = this.run.cycle || 1;
    this.meta.stats.cycle = oldCycle + 1;
    this.meta.stats.clears = this.meta.stats.clears || 0;
    this.run = E.newRun(this.meta, {
      season: 1, cycle: oldCycle + 1, blessing: blessingId,
      mutations: [], now: Date.now()
    });
    this.ui.currentLayer = 0;
    this.ui.selectedNode = null;
    this.ui.tab = 'build';
    this.mutationOffer = null;
    this.run.contractOffers = [];
    this.ensureContractOffers();
    this.unlockCodex('story_cycle');
    this.toast('第二轮回开始。母菌问：这一次，你想长成什么样子？', 'prestige');
    this.emit('nextCycle', { blessing: blessingId, cycle: oldCycle + 1 });
    this.save(false);
    return { ok: true };
  };

  Game.prototype.renameMother = function (name) {
    name = String(name || '').trim().slice(0, 12);
    if (!name) return false;
    this.meta.motherName = name;
    this.run.motherName = name;
    this.meta.flags.motherRenamed = true;
    this.toast('母菌记住了这个名字：' + name, 'ok');
    this.checkAchievements();
    this.save(false);
    return true;
  };

  Game.prototype.toggleHat = function () {
    this.run.flags.hat = !this.run.flags.hat;
    this.meta.flags.hat = this.run.flags.hat;
    this.toast(this.run.flags.hat ? '给菌丝戴上了一顶像素小帽。' : '摘下了小帽。', 'ok');
    this.checkAchievements();
    this.save(false);
  };

  Game.prototype.registerFireflyClick = function () {
    this.meta.flags.fireflyClicks = (this.meta.flags.fireflyClicks || 0) + 1;
    this.unlockCodex('creature_firefly');
    if (this.meta.flags.fireflyClicks === 10) this.toast('萤火虫记住了你。', 'ok');
    this.checkAchievements();
  };

  Game.prototype.markWhisper = function (index) {
    if (!this.meta.flags.whispersRead) this.meta.flags.whispersRead = {};
    this.meta.flags.whispersRead[index] = true;
    this.checkAchievements();
  };

  Game.prototype.registerCreditsTime = function (seconds) {
    this.meta.flags.creditsTime = Math.max(this.meta.flags.creditsTime || 0, seconds);
    this.checkAchievements();
  };

  Game.prototype.unlockCodexSilent = function (id) {
    if (!this.meta.codex) this.meta.codex = {};
    if (!this.meta.codex[id]) this.meta.codex[id] = true;
  };

  Game.prototype.unlockCodex = function (id) {
    if (!id) return false;
    if (!this.meta.codex) this.meta.codex = {};
    if (this.meta.codex[id]) return false;
    if (!E.find(D.CODEX, id)) return false;
    this.meta.codex[id] = true;
    var count = Object.keys(this.meta.codex).length;
    if (count % 10 === 0) this.toast('图鉴 ' + count + ' 条：全局产出 +1%。', 'codex');
    this.checkAchievements();
    this.emit('codex', { id: id, count: count });
    return true;
  };

  Game.prototype.checkAchievements = function () {
    if (root.MushAchievements && root.MushAchievements.check) {
      root.MushAchievements.check(this);
    }
  };

  Game.prototype.settleOffline = function (seconds) {
    if (!isFinite(seconds) || seconds < 5) return null;
    var now = Date.now();
    this.run.pulse.activeUntil = 0;
    this.run.pulse.afterglowUntil = 0;
    var report = E.calcOffline(this.run, this.meta, seconds, now);
    E.applyOffline(this.run, report);
    this.run.seasonSpores = (this.run.seasonSpores || 0) + report.gains.spore;
    this.run.stats.seasonSpores = (this.run.stats.seasonSpores || 0) + report.gains.spore;
    var st = this.meta.stats;
    st.offlineCount = (st.offlineCount || 0) + 1;
    st.offlineMaxSeconds = Math.max(st.offlineMaxSeconds || 0, report.seconds);
    st.offlineSugarMax = Math.max(st.offlineSugarMax || 0, report.gains.sugar);
    st.totalSugar += report.gains.sugar;
    st.totalHypha += report.gains.hypha;
    st.totalPhosphate += report.gains.phosphate;
    st.totalSpore += report.gains.spore;
    st.lastOfflineAt = now;
    if (report.rawSeconds >= D.OFFLINE_CAP_SECONDS - 60) this.meta.flags.offlineCapped = true;
    this.lastTickAt = now;
    this.checkAchievements();
    this.emit('offline', report);
    this.save(false);
    return report;
  };

  Game.prototype.getRates = function () {
    this.currentRates = E.computeRates(this.run, this.meta, Date.now());
    return this.currentRates;
  };

  Game.prototype.getGoal = function () {
    return E.getGoal(this.run, this.meta);
  };

  Game.prototype.getSelectedNode = function () {
    if (this.ui.selectedNode === null || this.ui.selectedNode === undefined) return null;
    var st = this.run.strata[this.ui.currentLayer];
    if (!st || !st.nodes[this.ui.selectedNode]) return null;
    return st.nodes[this.ui.selectedNode];
  };

  Game.prototype.devAddResources = function (amount) {
    for (var r of D.RESOURCE_ORDER) this.run.resources[r] = E.sanitize((this.run.resources[r] || 0) + amount);
    this.toast('DEV：资源 +' + E.formatNumber(amount), 'info');
  };

  Game.prototype.devUnlockAll = function () {
    for (var s = 0; s < 5; s++) {
      this.run.strata[s].unlocked = true;
      this.unlockCodexSilent('stratum_' + D.STRATA[s].id);
    }
    this.ensureContractOffers();
    this.toast('DEV：全部地层已解锁。', 'info');
    this.emit('unlock');
  };

  Game.prototype.devForceClear = function () {
    if (!this.run.strata[4].unlocked) this.devUnlockAll();
    var st = this.run.strata[4];
    if (!st.nodes[0].facilityId) {
      E.pay(this.run, { sugar: 0 });
      st.nodes[0].facilityId = 'altar';
      st.nodes[0].level = 2;
      st.nodes[0].invested = {};
    }
    this.run.ritual.status = 'chain';
    this.run.ritual.phase = 5;
    this.run.ritual.chain = [0, 1, 2, 3, 4, 5];
    this.run.ritual.chainIndex = 5;
    this.completeRitual(true);
  };

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  root.MushGame = { Game: Game, normalizeMeta: normalizeMeta, normalizeRun: normalizeRun };
})(typeof globalThis !== 'undefined' ? globalThis : this);
