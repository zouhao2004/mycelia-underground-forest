/* 菌络：地下森林 — 共享经济核心
 * 浏览器与 Node 模拟器共用，保证模拟公式与游戏一致。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./data.js'));
  else root.MushEconomy = factory(root.MushData);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (D) {
  'use strict';

  var EPS = 1e-9;
  var MAX_SAFE = 1e300;

  function clamp(n, min, max) {
    n = Number(n);
    if (!isFinite(n) || isNaN(n)) n = 0;
    return Math.max(min, Math.min(max, n));
  }
  function sanitize(n) {
    n = Number(n);
    if (!isFinite(n) || isNaN(n) || n < 0) return 0;
    return Math.min(n, MAX_SAFE);
  }
  function sumCost(a) {
    var total = 0;
    for (var k in a) if (Object.prototype.hasOwnProperty.call(a, k)) total += sanitize(a[k]);
    return total;
  }

  function defaultEffects() {
    return {
      sugarMult: 1, hyphaMult: 1, phosphateMult: 1, sporeMult: 1, allMult: 1,
      adjacencySugar: 0, adjacencyHypha: 0,
      nodeCostMult: 1, buildingCost: 1, upgradeCost: 1, sugarFacilityCost: 1,
      conversionMult: 1, sporeSugarCost: 1, sporePhosphateCostMult: 1,
      pulseEffect: 0, pulseCooldown: 0, pulseCharges: 0,
      offlineEff: 0, offlineSporeMult: 1,
      contractSlots: 0, contractEffect: 1, geneGain: 1,
      autoPulse: false, autoBuy: false, autoSpore: false, sporeBurst: false,
      autoConnect: false, keepFacility: false, freeResign: false, sporeRain: false,
      altarSugarMult: 1, altarSporeMult: 1,
      coverageGlobal: 0,
      earlyMult: 1, prevStratumPenalty: 0,
      ritualDuration: 0,
      autoBuyInterval: 3,
      start: { sugar: 0, hypha: 0, phosphate: 0, spore: 0 },
      blessingId: null,
      saveHat: false
    };
  }

  var MULT_KEYS = ['sugarMult', 'hyphaMult', 'phosphateMult', 'sporeMult', 'allMult', 'conversionMult', 'offlineSporeMult', 'contractEffect', 'geneGain', 'sugarFacilityCost', 'sporeSugarCost', 'sporePhosphateCostMult', 'earlyMult'];
  var ADD_KEYS = ['adjacencySugar', 'adjacencyHypha', 'pulseEffect', 'pulseCooldown', 'pulseCharges', 'offlineEff', 'contractSlots', 'coverageGlobal', 'prevStratumPenalty', 'ritualDuration'];
  var BOOL_KEYS = ['autoPulse', 'autoBuy', 'autoSpore', 'sporeBurst', 'autoConnect', 'keepFacility', 'freeResign', 'sporeRain'];

  function applyEffect(eff, effect, contractBoost) {
    if (!effect) return;
    var ce = contractBoost || 1;
    for (var k in effect) {
      if (!Object.prototype.hasOwnProperty.call(effect, k)) continue;
      var v = effect[k];
      if (k === 'start') {
        for (var r in v) eff.start[r] = (eff.start[r] || 0) + v[r];
      } else if (k === 'altarSugarMult' || k === 'altarSporeMult' || k === 'nodeCostMult' || k === 'buildingCost' || k === 'upgradeCost') {
        if (k === 'altarSugarMult' || k === 'altarSporeMult') eff[k] *= v;
        else eff[k] *= v;
      } else if (k === 'sporeSugarCost' || k === 'sporePhosphateCostMult') {
        eff[k] *= v;
      } else if (MULT_KEYS.indexOf(k) >= 0) {
        if (v > 1) eff[k] *= (1 + (v - 1) * ce);
        else eff[k] *= v;
      } else if (ADD_KEYS.indexOf(k) >= 0) {
        eff[k] += (v > 0 ? v * ce : v);
      } else if (BOOL_KEYS.indexOf(k) >= 0) {
        if (v) eff[k] = true;
      } else if (k === 'autoBuyInterval') {
        eff.autoBuyInterval = Math.min(eff.autoBuyInterval, v);
      } else if (k === 'blessingId') {
        eff.blessingId = v;
      } else if (k === 'saveHat') {
        eff.saveHat = !!v;
      } else if (k === 'startResources') {
        for (var rr in v) eff.start[rr] = (eff.start[rr] || 0) + v[rr];
      }
    }
  }

  function getEffects(state, meta) {
    var eff = defaultEffects();
    var i, j, k;
    var up = state.upgrades || {};
    for (i = 0; i < D.UPGRADES.length; i++) {
      var u = D.UPGRADES[i];
      if (up[u.id]) applyEffect(eff, u.effect, 1);
    }
    // 基因中的契约效果先算
    var geneNodes = (meta && meta.genes) || {};
    for (i = 0; i < D.GENES.length; i++) {
      var g = D.GENES[i];
      if (geneNodes[g.id]) {
        applyEffect(eff, g.effect, 1);
      }
    }
    // 突变先算，其中“共生狂热”会增强契约效果
    var muts = state.mutations || [];
    for (i = 0; i < muts.length; i++) {
      var m = find(D.MUTATIONS, muts[i]);
      if (m) applyEffect(eff, m.effects, 1);
    }
    var contractBoost = eff.contractEffect;
    var contracts = state.contracts || [];
    for (i = 0; i < contracts.length; i++) {
      var c = find(D.CONTRACTS, contracts[i]);
      if (c) applyEffect(eff, c.effects, contractBoost);
    }
    // 成就永久奖励
    var ach = (meta && meta.achievements) || {};
    if (ach.first_season) eff.offlineEff += 0.01;
    if (ach.mother_awake) eff.allMult *= 1.02;
    if (ach.codex_half) eff.allMult *= 1.01;
    if (ach.offline_harvest) eff.offlineEff += 0.02;
    if (ach.automated_life) eff.autoBuyInterval = Math.max(1, eff.autoBuyInterval - 1);
    if (ach.facility_master) eff.allMult *= 1.01;
    if (ach.perfect_pulse) eff.pulseCharges += 1;
    // 图鉴：每 10 条 +1% 全局，最多 +4%
    var codexCount = meta && meta.codex ? Object.keys(meta.codex).length : 0;
    eff.allMult *= (1 + Math.min(4, Math.floor(codexCount / 10)) * 0.01);
    // 周目祝福
    if (state.blessing) {
      var bl = find(D.BLESSINGS, state.blessing);
      if (bl) applyEffect(eff, bl.effect, 1);
    }
    // 周目成本修正由各成本函数统一应用，避免重复乘算。
    eff.codexCount = codexCount;
    return eff;
  }

  function find(arr, id) {
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }

  function coverage(state, sIdx) {
    var st = state.strata && state.strata[sIdx];
    if (!st || !st.nodes) return 0;
    var n = 0;
    for (var i = 0; i < st.nodes.length; i++) if (st.nodes[i].facilityId) n++;
    return n / 7;
  }

  function totalCoverage(state) {
    var sum = 0, count = 0;
    for (var i = 0; i < D.STRATA.length; i++) {
      if (state.strata[i] && state.strata[i].unlocked) {
        sum += coverage(state, i);
        count++;
      }
    }
    return count ? sum / D.STRATA.length : 0;
  }

  function highestUnlocked(state) {
    var h = -1;
    for (var i = 0; i < D.STRATA.length; i++) if (state.strata[i] && state.strata[i].unlocked) h = i;
    return h;
  }

  function prevCoverage(state, sIdx) {
    return sIdx > 0 ? coverage(state, sIdx - 1) : 0;
  }

  function costMult(state) {
    return Math.pow(1.25, Math.max(0, (state.cycle || 1) - 1));
  }

  function resourceCostScale(K, resource) {
    if (resource === 'sugar') return Math.pow(K, 1.05);
    if (resource === 'hypha') return Math.pow(K, 0.85);
    if (resource === 'phosphate') return Math.pow(K, 0.85);
    return Math.pow(K, 0.65);
  }

  function getNodeCost(state, meta, sIdx, nodeIdx) {
    var K = D.STRATA[sIdx].K;
    var base = sIdx === 0 ? 14 : 25;
    var cost = base * Math.pow(K, 0.9) * Math.pow(1.85, nodeIdx);
    var eff = getEffects(state, meta);
    // 开局第一层不放大殖民成本，保证 1～3 分钟内能落下第一个新节点。
    var pace = sIdx === 0 ? 1 : D.PACE_COST;
    cost *= eff.nodeCostMult * costMult(state) * pace;
    return { hypha: sanitize(cost) };
  }

  function getBuildCost(state, meta, sIdx, facId) {
    var f = D.FACILITIES[facId];
    if (!f) return {};
    var eff = getEffects(state, meta);
    var K = D.STRATA[sIdx].K;
    var out = {};
    for (var r in f.cost) {
      var v = f.cost[r];
      if (!f.absoluteCost) v *= resourceCostScale(K, r);
      if (r === 'sugar' && f.output && f.output.sugar > 0) v *= eff.sugarFacilityCost;
      v *= eff.buildingCost * costMult(state) * D.PACE_COST;
      out[r] = sanitize(v);
    }
    return out;
  }

  function addCosts(a, b) {
    var out = {};
    for (var k in a) out[k] = (out[k] || 0) + a[k];
    for (var j in b) out[j] = (out[j] || 0) + b[j];
    for (var r in out) out[r] = sanitize(out[r]);
    return out;
  }

  function getBuildTotal(state, meta, sIdx, nodeIdx, facId) {
    return addCosts(getNodeCost(state, meta, sIdx, nodeIdx), getBuildCost(state, meta, sIdx, facId));
  }

  function canAfford(state, cost) {
    for (var k in cost) if ((state.resources[k] || 0) + EPS < cost[k]) return false;
    return true;
  }

  function pay(state, cost) {
    if (!canAfford(state, cost)) return false;
    for (var k in cost) state.resources[k] = sanitize((state.resources[k] || 0) - cost[k]);
    return true;
  }

  function hasFacilityType(state, facId) {
    for (var i = 0; i < state.strata.length; i++) {
      if (!state.strata[i].unlocked) continue;
      for (var n = 0; n < state.strata[i].nodes.length; n++) {
        if (state.strata[i].nodes[n].facilityId === facId) return true;
      }
    }
    return false;
  }

  function countFacility(state, facId) {
    var c = 0;
    for (var i = 0; i < state.strata.length; i++) {
      if (!state.strata[i].unlocked) continue;
      for (var n = 0; n < state.strata[i].nodes.length; n++) {
        if (state.strata[i].nodes[n].facilityId === facId) c++;
      }
    }
    return c;
  }

  function canBuild(state, meta, sIdx, nodeIdx, facId) {
    if (!state.strata[sIdx] || !state.strata[sIdx].unlocked) return false;
    var node = state.strata[sIdx].nodes[nodeIdx];
    if (!node || node.facilityId) return false;
    var f = D.FACILITIES[facId];
    if (!f) return false;
    if (D.STRATA[sIdx].idx < f.unlockStratum) return false;
    if (f.unique === 'global' && hasFacilityType(state, facId)) return false;
    if (f.unique === 'stratum' && countFacilityInStratum(state, sIdx, facId) > 0) return false;
    return canAfford(state, getBuildTotal(state, meta, sIdx, nodeIdx, facId));
  }

  function countFacilityInStratum(state, sIdx, facId) {
    var c = 0;
    var nodes = state.strata[sIdx].nodes;
    for (var i = 0; i < nodes.length; i++) if (nodes[i].facilityId === facId) c++;
    return c;
  }

  function getFacilityUpgradeCost(state, meta, sIdx, nodeIdx) {
    var node = state.strata[sIdx].nodes[nodeIdx];
    if (!node || !node.facilityId) return null;
    var f = D.FACILITIES[node.facilityId];
    if (!f) return null;
    if (node.level >= f.maxLevel) return null;
    var eff = getEffects(state, meta);
    var K = D.STRATA[sIdx].K;
    var growth = f.absoluteCost ? 1.9 : 1.34;
    var out = {};
    for (var r in f.cost) {
      var v = f.cost[r];
      if (!f.absoluteCost) v *= resourceCostScale(K, r);
      if (r === 'sugar' && f.output && f.output.sugar > 0) v *= eff.sugarFacilityCost;
      v *= Math.pow(growth, node.level);
      v *= eff.upgradeCost * costMult(state) * D.PACE_COST;
      out[r] = sanitize(v);
    }
    return out;
  }

  function facilityLevelMilestone(level) {
    return Math.pow(2, Math.floor(level / 5));
  }

  function adjacencyBonus(state, sIdx, nodeIdx, resource, eff) {
    var nodes = state.strata[sIdx].nodes;
    var total = 0;
    for (var d = -1; d <= 1; d += 2) {
      var idx = nodeIdx + d;
      if (idx < 0 || idx >= nodes.length) continue;
      var n = nodes[idx];
      if (!n.facilityId) continue;
      var f = D.FACILITIES[n.facilityId];
      if (f && f.adjacency && f.adjacency[resource]) {
        total += f.adjacency[resource];
      }
    }
    if (total > 0 && eff) {
      if (resource === 'sugar') total += eff.adjacencySugar;
      if (resource === 'hypha') total += eff.adjacencyHypha;
    }
    return Math.min(1.0, total);
  }

  function layerBeaconBonus(state, sIdx) {
    var nodes = state.strata[sIdx].nodes;
    var bonus = 0;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (!n.facilityId) continue;
      var f = D.FACILITIES[n.facilityId];
      if (f && f.layerBonus) bonus += f.layerBonus * n.level;
    }
    return bonus;
  }

  function pulseActive(state, sIdx, now) {
    return state.pulse && state.pulse.activeUntil > now && state.pulse.activeLayer === sIdx;
  }

  function pulseAfterglow(state, sIdx, now) {
    return state.pulse && state.pulse.afterglowUntil > now && state.pulse.activeUntil <= now && state.pulse.activeLayer === sIdx;
  }

  function computeFacilityOutput(state, meta, sIdx, nodeIdx, node, now, eff) {
    var f = D.FACILITIES[node.facilityId];
    var out = { sugar: 0, hypha: 0, phosphate: 0, spore: 0 };
    if (!f) return out;
    var K = D.STRATA[sIdx].K;
    var level = node.level || 1;
    var milestone = facilityLevelMilestone(level);
    var layerBonus = 1 + layerBeaconBonus(state, sIdx);
    var prevBonus = 1 + 0.25 * prevCoverage(state, sIdx);
    var pulseMul = 1;
    if (pulseActive(state, sIdx, now)) {
      var beaconPulse = 0;
      // 灯塔额外脉冲效果（任意等级）
      var nodes = state.strata[sIdx].nodes;
      for (var bi = 0; bi < nodes.length; bi++) {
        if (nodes[bi].facilityId === 'beacon') { beaconPulse = D.FACILITIES.beacon.pulseBonus || 0; break; }
      }
      pulseMul = 1 + D.PULSE_BASE + eff.pulseEffect + beaconPulse;
    }
    if (pulseAfterglow(state, sIdx, now)) pulseMul *= 1.3;
    var early = 1;
    if (eff.earlyMult > 1 && state.runStartedAt && (now - state.runStartedAt) < 600000) early = eff.earlyMult;
    var prevPenalty = 1;
    if (eff.prevStratumPenalty > 0 && sIdx < highestUnlocked(state)) prevPenalty = 1 - eff.prevStratumPenalty;
    var globalCoverage = 1 + Math.min(0.10, eff.coverageGlobal * Math.floor(totalCoverage(state) * 10));
    var core = level * milestone * layerBonus * prevBonus * globalCoverage * pulseMul * early * prevPenalty * eff.allMult;
    for (var r in f.output) {
      var base = f.output[r];
      var scale = D.scaleFor(K, r);
      var adj = 1 + adjacencyBonus(state, sIdx, nodeIdx, r, eff);
      var mult = 1;
      if (r === 'sugar') mult = eff.sugarMult;
      else if (r === 'hypha') mult = eff.hyphaMult;
      else if (r === 'phosphate') mult = eff.phosphateMult;
      else if (r === 'spore') mult = eff.sporeMult;
      if (node.facilityId === 'altar' && r === 'sugar') mult *= eff.altarSugarMult;
      if (node.facilityId === 'altar' && r === 'spore') mult *= eff.altarSporeMult;
      if (pulseActive(state, sIdx, now) && r === 'sugar' && eff.pulseSugar) {
        // pulseSugar 在聚合里不是默认字段，单独从升级读取
      }
      out[r] = sanitize(base * scale * core * adj * mult);
    }
    return out;
  }

  function getPulseSugarBonus(state) {
    var b = 0;
    for (var i = 0; i < D.UPGRADES.length; i++) {
      var u = D.UPGRADES[i];
      if (u.id === 'sugar5' && state.upgrades[u.id]) b += 0.5;
    }
    return b;
  }

  function computeRates(state, meta, now, opts) {
    opts = opts || {};
    now = now || Date.now();
    var eff = getEffects(state, meta);
    var gross = { sugar: 0, hypha: 0, phosphate: 0, spore: 0 };
    var perStratum = [];
    var sugarCostPerSpore = 120 * eff.sporeSugarCost / eff.conversionMult;
    var phosphateCostPerSpore = 0.4 * eff.sporePhosphateCostMult / eff.conversionMult;
    var pulseSugarBonus = getPulseSugarBonus(state);
    for (var s = 0; s < D.STRATA.length; s++) {
      if (!state.strata[s] || !state.strata[s].unlocked) { perStratum.push({ total: { sugar: 0, hypha: 0, phosphate: 0, spore: 0 }, sporeDemand: 0 }); continue; }
      var nodes = state.strata[s].nodes;
      var layer = { sugar: 0, hypha: 0, phosphate: 0, spore: 0 };
      for (var n = 0; n < nodes.length; n++) {
        if (!nodes[n].facilityId) continue;
        var o = computeFacilityOutput(state, meta, s, n, nodes[n], now, eff);
        if (pulseActive(state, s, now) && opts.activePulse !== false) {
          o.sugar *= (1 + pulseSugarBonus);
        }
        layer.sugar += o.sugar;
        layer.hypha += o.hypha;
        layer.phosphate += o.phosphate;
        layer.spore += o.spore;
      }
      gross.sugar += layer.sugar;
      gross.hypha += layer.hypha;
      gross.phosphate += layer.phosphate;
      gross.spore += layer.spore;
      perStratum.push({ total: layer, sporeDemand: layer.spore * sugarCostPerSpore });
    }
    var actualSpore = gross.spore;
    if (gross.spore > 0) {
      var maxBySugar = sugarCostPerSpore > 0 ? gross.sugar / sugarCostPerSpore : gross.spore;
      var maxByP = phosphateCostPerSpore > 0 ? gross.phosphate / phosphateCostPerSpore : gross.spore;
      actualSpore = Math.min(gross.spore, maxBySugar, maxByP);
    }
    actualSpore = sanitize(actualSpore);
    var total = {
      sugar: sanitize(gross.sugar - actualSpore * sugarCostPerSpore),
      hypha: sanitize(gross.hypha),
      phosphate: sanitize(gross.phosphate - actualSpore * phosphateCostPerSpore),
      spore: actualSpore
    };
    return {
      gross: gross, total: total, perStratum: perStratum, effects: eff,
      consumption: { sugar: actualSpore * sugarCostPerSpore, phosphate: actualSpore * phosphateCostPerSpore },
      sporeCost: { sugar: sugarCostPerSpore, phosphate: phosphateCostPerSpore },
      limitedBy: gross.spore > actualSpore + EPS ? (gross.sugar / (sugarCostPerSpore || 1) < gross.phosphate / (phosphateCostPerSpore || 1) ? 'sugar' : 'phosphate') : null
    };
  }

  function getUpgradeCost(state, meta, id) {
    var u = find(D.UPGRADES, id);
    if (!u) return null;
    var eff = getEffects(state, meta);
    var out = {};
    for (var r in u.cost) out[r] = sanitize(u.cost[r] * eff.upgradeCost * costMult(state) * D.PACE_COST);
    return out;
  }

  function upgradeAvailable(state, id) {
    var u = find(D.UPGRADES, id);
    if (!u) return false;
    if (state.upgrades[u.id]) return false;
    var sIdx = (u.req.s || 1) - 1;
    if (!state.strata[sIdx] || !state.strata[sIdx].unlocked) return false;
    if (u.req.cov && coverage(state, sIdx) + EPS < u.req.cov) return false;
    return true;
  }

  function canBuyUpgrade(state, meta, id) {
    if (!upgradeAvailable(state, id)) return false;
    return canAfford(state, getUpgradeCost(state, meta, id));
  }

  function getContractSlots(state, meta) {
    var eff = getEffects(state, meta);
    return Math.min(6, 4 + eff.contractSlots);
  }

  function activeContractEffects(state, meta) {
    return getEffects(state, meta);
  }

  function computePrestigeGain(state, meta) {
    var spores = (state.seasonSpores || 0);
    var strata = 0;
    for (var i = 0; i < state.strata.length; i++) if (state.strata[i].unlocked) strata++;
    var contracts = (state.contracts || []).length;
    var eff = getEffects(state, meta);
    var raw = 6 * Math.pow(Math.max(0, spores) / 1000, 0.3) + 4 * strata + 2 * contracts;
    raw *= eff.geneGain;
    if (!isFinite(raw) || isNaN(raw)) raw = 0;
    return Math.max(0, Math.min(80, Math.floor(raw)));
  }

  function canBuildMotherBed(state, meta) {
    if (state.motherBed) return false;
    if (!state.strata[2] || !state.strata[2].unlocked) return false;
    if (coverage(state, 2) + EPS < 0.85) return false;
    var cost = motherBedCost(state);
    return canAfford(state, cost);
  }

  function motherBedCost(state) {
    var m = costMult(state) * D.PACE_COST * 12;
    return { sugar: sanitize(5e5 * m), hypha: sanitize(2e4 * m), phosphate: sanitize(2e3 * m), spore: sanitize(1e3 * m) };
  }

  function canPrestige(state, meta) {
    if (!state.motherBed) return false;
    if (state.cleared) return false;
    return true;
  }

  function ritualTargets() {
    return {
      sugar: 150000000000000,
      hypha: 1e10,
      phosphate: 1e8,
      spore: 5e6
    };
  }

  function ritualDuration(state, meta) {
    var eff = getEffects(state, meta);
    return Math.max(15, 30 + eff.ritualDuration);
  }

  function altarLevel(state) {
    for (var s = 0; s < state.strata.length; s++) {
      for (var n = 0; n < state.strata[s].nodes.length; n++) {
        if (state.strata[s].nodes[n].facilityId === 'altar') return state.strata[s].nodes[n].level;
      }
    }
    return 0;
  }

  function ritualAvailable(state, meta) {
    if (state.cleared) return false;
    if (!state.strata[4] || !state.strata[4].unlocked) return false;
    if (altarLevel(state) < 2) return false;
    if (coverage(state, 3) + EPS < 0.7) return false;
    if (coverage(state, 4) + EPS < 1.0) return false;
    return true;
  }

  function getUnlockStatus(state, meta, sIdx) {
    var target = D.STRATA[sIdx];
    if (!target) return { ok: false, reason: '没有这一层' };
    if (state.strata[sIdx].unlocked) return { ok: true, unlocked: true };
    var prev = D.STRATA[sIdx - 1];
    if (!state.strata[sIdx - 1] || !state.strata[sIdx - 1].unlocked) return { ok: false, reason: '上一层尚未解锁' };
    var cov = coverage(state, sIdx - 1);
    if (cov + EPS < target.prevCoverage) return { ok: false, reason: '上一层覆盖度不足', needCov: target.prevCoverage, cov: cov };
    if (target.requiresMark && !(meta && meta.stats && meta.stats.seasonsCompleted >= 1)) {
      return { ok: false, reason: '需要母菌印记（完成一次孢子季）', needMark: true };
    }
    var cost = unlockCost(state, sIdx);
    if (!canAfford(state, cost)) return { ok: false, reason: '资源不足', cost: cost, cov: cov };
    return { ok: true, cost: cost, cov: cov };
  }

  function unlockCost(state, sIdx) {
    var target = D.STRATA[sIdx];
    var m = costMult(state) * D.PACE_COST;
    var out = {};
    if (!target.unlock) return out;
    for (var r in target.unlock) out[r] = sanitize(target.unlock[r] * m);
    return out;
  }

  function buyNodeAndFacility(state, meta, sIdx, nodeIdx, facId) {
    if (!canBuild(state, meta, sIdx, nodeIdx, facId)) return { ok: false, reason: '条件不足' };
    var total = getBuildTotal(state, meta, sIdx, nodeIdx, facId);
    pay(state, total);
    var node = state.strata[sIdx].nodes[nodeIdx];
    node.facilityId = facId;
    node.level = 1;
    node.invested = total;
    if (!state.stats) state.stats = {};
    state.stats.facilitiesBuilt = (state.stats.facilitiesBuilt || 0) + 1;
    if (!state.stats.facilityTypes) state.stats.facilityTypes = {};
    state.stats.facilityTypes[facId] = true;
    return { ok: true, cost: total };
  }

  function upgradeFacility(state, meta, sIdx, nodeIdx) {
    var cost = getFacilityUpgradeCost(state, meta, sIdx, nodeIdx);
    if (!cost) return { ok: false, reason: '已满级' };
    if (!canAfford(state, cost)) return { ok: false, reason: '资源不足' };
    pay(state, cost);
    var node = state.strata[sIdx].nodes[nodeIdx];
    node.level += 1;
    for (var r in cost) node.invested[r] = (node.invested[r] || 0) + cost[r];
    return { ok: true, cost: cost, level: node.level };
  }

  function sellFacility(state, sIdx, nodeIdx) {
    var node = state.strata[sIdx].nodes[nodeIdx];
    if (!node.facilityId) return { ok: false };
    var refund = {};
    for (var r in node.invested) refund[r] = sanitize(node.invested[r] * 0.8);
    for (var k in refund) state.resources[k] = sanitize((state.resources[k] || 0) + refund[k]);
    var old = node.facilityId;
    node.facilityId = null; node.level = 0; node.invested = {};
    return { ok: true, refund: refund, old: old };
  }

  function buyUpgrade(state, meta, id) {
    if (!upgradeAvailable(state, id)) return { ok: false, reason: '未解锁' };
    var cost = getUpgradeCost(state, meta, id);
    if (!canAfford(state, cost)) return { ok: false, reason: '资源不足' };
    pay(state, cost);
    state.upgrades[id] = true;
    return { ok: true, cost: cost };
  }

  function unlockStratum(state, meta, sIdx) {
    var st = getUnlockStatus(state, meta, sIdx);
    if (!st.ok) return { ok: false, reason: st.reason, status: st };
    pay(state, st.cost);
    state.strata[sIdx].unlocked = true;
    return { ok: true, cost: st.cost };
  }

  function calcOffline(state, meta, seconds, now) {
    var capped = Math.min(Math.max(0, seconds), D.OFFLINE_CAP_SECONDS);
    var eff = getEffects(state, meta);
    var efficiency = Math.min(D.OFFLINE_MAX_EFF, D.OFFLINE_BASE_EFF + eff.offlineEff);
    var savedPulse = state.pulse;
    if (state.pulse) state.pulse = { activeUntil: 0, activeLayer: -1, afterglowUntil: 0, charges: state.pulse.charges, maxCharges: state.pulse.maxCharges, nextChargeAt: state.pulse.nextChargeAt };
    var rates = computeRates(state, meta, now || Date.now(), { activePulse: false });
    if (savedPulse) state.pulse = savedPulse;
    var gains = {
      sugar: sanitize(rates.gross.sugar * capped * efficiency),
      hypha: sanitize(rates.gross.hypha * capped * efficiency),
      phosphate: sanitize(rates.gross.phosphate * capped * efficiency),
      spore: sanitize(rates.gross.spore * capped * efficiency * eff.offlineSporeMult)
    };
    var maxBySugar = rates.sporeCost.sugar > 0 ? (gains.sugar * 0.5) / rates.sporeCost.sugar : gains.spore;
    var maxByP = rates.sporeCost.phosphate > 0 ? (gains.phosphate * 0.5) / rates.sporeCost.phosphate : gains.spore;
    var actualSpore = Math.min(gains.spore, maxBySugar, maxByP);
    var sugarConsumed = actualSpore * rates.sporeCost.sugar;
    var pConsumed = actualSpore * rates.sporeCost.phosphate;
    gains.spore = sanitize(actualSpore);
    gains.sugar = sanitize(gains.sugar - sugarConsumed);
    gains.phosphate = sanitize(gains.phosphate - pConsumed);
    return {
      seconds: capped, rawSeconds: seconds, capped: seconds > D.OFFLINE_CAP_SECONDS,
      efficiency: efficiency, gains: gains,
      consumed: { sugar: sugarConsumed, phosphate: pConsumed },
      limitedBy: gains.spore + EPS < rates.total.spore * capped * efficiency * eff.offlineSporeMult ? 'inputs' : null,
      rates: rates
    };
  }

  function applyOffline(state, result) {
    for (var r in result.gains) state.resources[r] = sanitize((state.resources[r] || 0) + result.gains[r]);
    if (!state.stats) state.stats = {};
    state.stats.offlineCollected = (state.stats.offlineCollected || 0) + 1;
    state.stats.offlineMaxSeconds = Math.max(state.stats.offlineMaxSeconds || 0, result.seconds);
  }

  function getGoal(state, meta) {
    if (!state.flags || !state.flags.tutorialDone) {
      return { key: 'tutorial', title: '施放第一次营养脉冲', detail: '点击左下角的脉冲按钮，或按空格。脉冲会强化当前层的产出。', action: 'pulse' };
    }
    var next = highestUnlocked(state) + 1;
    if (next < D.STRATA.length) {
      var st = getUnlockStatus(state, meta, next);
      if (st.ok) {
        var costText = costString(st.cost);
        return { key: 'unlock', title: '解锁 ' + D.STRATA[next].name, detail: '资源已足够：' + costText + '。在左侧层标签处解锁。', action: 'unlock', sIdx: next };
      }
      var target = D.STRATA[next];
      var parts = [];
      if (st.needCov) parts.push('上一层覆盖 ' + Math.floor(st.cov * 100) + '% / ' + Math.floor(st.needCov * 100) + '%');
      if (st.needMark) parts.push('完成一次孢子季');
      if (st.cost) parts.push('资源：' + costString(st.cost));
      return { key: 'next', title: '前往 ' + target.name, detail: parts.join(' · ') || st.reason, action: 'next', sIdx: next };
    }
    if (!state.motherBed && state.strata[2] && state.strata[2].unlocked && coverage(state, 2) >= 0.85) {
      return { key: 'motherbed', title: '凝结孢子母床', detail: '在孢子季面板凝结母床，准备第一次枯荣。', action: 'prestige' };
    }
    if (!state.motherBed && state.strata[2] && state.strata[2].unlocked && coverage(state, 2) < 0.85) {
      return { key: 's3cov', title: '让虫巢层覆盖到 85%', detail: '当前 ' + Math.floor(coverage(state, 2) * 100) + '%。孢子母床需要更完整的虫巢网络。', action: 'grow' };
    }
    if (canPrestige(state, meta)) {
      return { key: 'prestige', title: '进入孢子季', detail: '本季可以枯荣了。保留基因与图鉴，换取突变与永久能力。', action: 'prestige' };
    }
    if (state.strata[4] && state.strata[4].unlocked && (altarLevel(state) < 2 || coverage(state, 4) < 0.999)) {
      var bits = [];
      if (altarLevel(state) < 1) bits.push('建造母菌祭坛');
      else if (altarLevel(state) < 2) bits.push('把祭坛升到 Lv2');
      if (coverage(state, 4) < 0.999) bits.push('让世界树根覆盖度达到 100%');
      return { key: 'altar', title: bits[0] || '准备大回流', detail: bits.join(' · ') + '。', action: 'altar' };
    }
    if (ritualAvailable(state, meta)) {
      return { key: 'ritual', title: '开始大回流', detail: '祭坛已经就绪。注入四相资源，唤醒母菌。', action: 'ritual' };
    }
    if (state.cleared) {
      return { key: 'free', title: '自由生长', detail: '母菌已经苏醒。继续补图鉴、冲成就，或进入下一周目。', action: 'free' };
    }
    return { key: 'grow', title: '继续生长', detail: '扩张节点、提升设施等级，准备下一层。', action: 'grow' };
  }

  function costString(cost) {
    var parts = [];
    for (var r in cost) {
      if (cost[r] <= 0) continue;
      parts.push(formatNumber(cost[r]) + D.RESOURCES[r].name);
    }
    return parts.join(' + ');
  }

  function formatNumber(n, mode) {
    n = Number(n);
    if (!isFinite(n) || isNaN(n)) return '0';
    if (n <= 0) return '0';
    if (n >= 1e300) return '1e300';
    mode = mode || 'sci';
    if (mode === 'cn') {
      if (n >= 1e20) return sci(n);
      if (n >= 1e16) return trim(n / 1e16) + '京';
      if (n >= 1e12) return trim(n / 1e12) + '兆';
      if (n >= 1e8) return trim(n / 1e8) + '亿';
      if (n >= 1e4) return trim(n / 1e4) + '万';
      return plain(n);
    }
    if (n >= 1e6 || (n > 0 && n < 0.01)) return sci(n);
    return plain(n);
  }
  function trim(n) {
    if (n >= 100) return Math.floor(n).toString();
    if (n >= 10) return (Math.floor(n * 10) / 10).toString();
    return (Math.floor(n * 100) / 100).toString();
  }
  function plain(n) {
    if (n >= 1000) return Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    if (n >= 100) return Math.floor(n).toString();
    if (n >= 10) return (Math.floor(n * 10) / 10).toString();
    if (n >= 1) return (Math.floor(n * 100) / 100).toString();
    return n.toFixed(2);
  }
  function sci(n) {
    var e = Math.floor(Math.log10(n));
    var m = n / Math.pow(10, e);
    if (m >= 9.995) { m = 1; e += 1; }
    return (Math.floor(m * 100) / 100).toString() + 'e' + e;
  }

  function makeNode() { return { facilityId: null, level: 0, invested: {} }; }

  function newRun(meta, opts) {
    opts = opts || {};
    var now = opts.now || Date.now();
    var run = {
      season: opts.season || 1,
      cycle: opts.cycle || 1,
      blessing: opts.blessing || null,
      runStartedAt: now,
      cleared: false,
      resources: JSON.parse(JSON.stringify(D.START_RESOURCES)),
      strata: [],
      upgrades: {},
      contracts: [],
      mutations: (opts.mutations || []).slice(),
      motherBed: false,
      motherName: (meta && meta.motherName) || '母菌',
      pulse: { charges: 1, maxCharges: 1, nextChargeAt: 0, activeUntil: 0, activeLayer: -1, afterglowUntil: 0 },
      timers: { autoPulseAt: 0, autoBuyAt: 0, autoSporeAt: 0, autoConnectAt: 0, sporeRainAt: 0 },
      ritual: { status: 'idle', phase: 0, progress: 0, chain: [], chainIndex: 0, chainDeadline: 0, fails: 0, perfect: false },
      flags: { tutorialDone: !!(meta && meta.flags && meta.flags.seenIntro), hat: false, resignUsed: false, endingSeen: false },
      stats: {
        seasonSpores: 0, facilitiesBuilt: 0, facilityTypes: {},
        contractsChosen: 0, resigns: 0, peakSugar: 0, peakSpore: 0,
        startResources: JSON.parse(JSON.stringify(D.START_RESOURCES)),
        geneGained: 0
      },
      contractOffers: [],
      retainedFacility: opts.retained || null
    };
    for (var s = 0; s < D.STRATA.length; s++) {
      var st = { id: D.STRATA[s].id, unlocked: s === 0, nodes: [] };
      for (var n = 0; n < 7; n++) st.nodes.push(makeNode());
      run.strata.push(st);
    }
    // 起始两个节点
    var retained = opts.retained;
    if (retained && D.FACILITIES[retained.facilityId]) {
      run.strata[0].nodes[0].facilityId = retained.facilityId;
      run.strata[0].nodes[0].level = clamp(Math.floor(retained.level || 1), 1, D.FACILITIES[retained.facilityId].maxLevel);
      run.strata[0].nodes[0].invested = {};
    } else {
      run.strata[0].nodes[0].facilityId = 'gland';
      run.strata[0].nodes[0].level = 1;
    }
    run.strata[0].nodes[1].facilityId = 'hypha';
    run.strata[0].nodes[1].level = 1;

    // 基因/祝福开局资源
    var fakeMeta = meta || { genes: {}, achievements: {}, codex: {} };
    var eff = getEffects(run, fakeMeta);
    for (var r in eff.start) {
      if (D.RESOURCES[r]) run.resources[r] = sanitize((run.resources[r] || 0) + eff.start[r]);
    }
    run.stats.facilitiesBuilt = 0;
    run.stats.facilityTypes = { gland: true, hypha: true };
    run.stats.startResources = JSON.parse(JSON.stringify(run.resources));
    return run;
  }

  function newMeta(now) {
    now = now || Date.now();
    return {
      version: D.VERSION,
      achievements: {},
      codex: {},
      genes: {},
      genePoints: 0,
      motherName: '母菌',
      stats: {
        firstPlayedAt: now,
        totalPlaySeconds: 0,
        daysPlayed: [],
        seasonsCompleted: 0,
        clears: 0,
        bestClearDays: null,
        bestSeasonDays: null,
        peakSugarRate: 0,
        peakSporeRate: 0,
        totalSugar: 0,
        totalHypha: 0,
        totalPhosphate: 0,
        totalSpore: 0,
        offlineMaxSeconds: 0,
        offlineCount: 0,
        geneEarnedTotal: 0,
        contractsTotal: 0,
        contractsChosenTotal: 0,
        resignsTotal: 0,
        upgradesTotal: 0,
        facilitiesTotal: 0,
        ritualAttempts: 0,
        ritualPerfects: 0,
        seasons: [],
        cycle: 1
      },
      settings: {
        numberFormat: 'sci',
        reducedMotion: false,
        sound: false,
        fontScale: 100,
        autoSave: true,
        fxLevel: 'high'
      },
      flags: {
        seenIntro: false,
        seenHelp: false,
        whispersRead: {},
        hat: false,
        creditsTime: 0,
        fireflyClicks: 0,
        exported: false
      },
      lastSavedAt: now
    };
  }

  function recordDay(meta) {
    var d = new Date();
    var key = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    if (!meta.stats.daysPlayed) meta.stats.daysPlayed = [];
    if (meta.stats.daysPlayed.indexOf(key) < 0) meta.stats.daysPlayed.push(key);
  }

  return {
    EPS: EPS,
    MAX_SAFE: MAX_SAFE,
    clamp: clamp,
    sanitize: sanitize,
    defaultEffects: defaultEffects,
    getEffects: getEffects,
    find: find,
    coverage: coverage,
    totalCoverage: totalCoverage,
    highestUnlocked: highestUnlocked,
    prevCoverage: prevCoverage,
    costMult: costMult,
    resourceCostScale: resourceCostScale,
    getNodeCost: getNodeCost,
    getBuildCost: getBuildCost,
    getBuildTotal: getBuildTotal,
    addCosts: addCosts,
    canAfford: canAfford,
    pay: pay,
    canBuild: canBuild,
    hasFacilityType: hasFacilityType,
    countFacility: countFacility,
    getFacilityUpgradeCost: getFacilityUpgradeCost,
    facilityLevelMilestone: facilityLevelMilestone,
    adjacencyBonus: adjacencyBonus,
    layerBeaconBonus: layerBeaconBonus,
    computeFacilityOutput: computeFacilityOutput,
    computeRates: computeRates,
    getUpgradeCost: getUpgradeCost,
    upgradeAvailable: upgradeAvailable,
    canBuyUpgrade: canBuyUpgrade,
    getContractSlots: getContractSlots,
    activeContractEffects: activeContractEffects,
    computePrestigeGain: computePrestigeGain,
    canBuildMotherBed: canBuildMotherBed,
    motherBedCost: motherBedCost,
    canPrestige: canPrestige,
    ritualTargets: ritualTargets,
    ritualDuration: ritualDuration,
    altarLevel: altarLevel,
    ritualAvailable: ritualAvailable,
    getUnlockStatus: getUnlockStatus,
    unlockCost: unlockCost,
    buyNodeAndFacility: buyNodeAndFacility,
    upgradeFacility: upgradeFacility,
    sellFacility: sellFacility,
    buyUpgrade: buyUpgrade,
    unlockStratum: unlockStratum,
    calcOffline: calcOffline,
    applyOffline: applyOffline,
    getGoal: getGoal,
    formatNumber: formatNumber,
    costString: costString,
    newRun: newRun,
    newMeta: newMeta,
    recordDay: recordDay
  };
});
