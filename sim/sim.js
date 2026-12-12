/* 菌络：地下森林 — 平衡模拟器
 * 用法：node sim/sim.js [days]
 * 环境变量：SIM_MODE=normal|light|idle
 * 使用与游戏相同的 economy.js / data.js。
 */
'use strict';
const D = require('../js/data.js');
const E = require('../js/economy.js');

const MODE = process.env.SIM_MODE || 'normal';
const SCHEDULES = {
  normal: [[0, 12], [300, 10], [720, 15]], // 每天 3 次：约 37 分钟主动操作
  light: [[0, 8], [600, 10]],              // 每天 2 次：约 18 分钟
  idle: [[0, 3]]                           // 每天 1 次、3 分钟、无脉冲/契约
};
const ACTIVITY = { sessions: SCHEDULES[MODE] || SCHEDULES.normal };

function fmt(n) { return E.formatNumber(n); }
function nowMs(t) { return t * 1000; }

function createWorld() {
  const meta = E.newMeta(0);
  meta.stats.firstPlayedAt = 0;
  const run = E.newRun(meta, { now: 0 });
  return { meta, run, t: 0, events: [], cleared: false, clearT: null, prestigeT: null };
}

function addResources(run, rates, dt) {
  for (const r of D.RESOURCE_ORDER) run.resources[r] = E.sanitize((run.resources[r] || 0) + rates.total[r] * dt);
  run.seasonSpores = (run.seasonSpores || 0) + rates.total.spore * dt;
  run.stats.seasonSpores = (run.stats.seasonSpores || 0) + rates.total.spore * dt;
}

function addMetaTotals(meta, rates, dt) {
  const s = meta.stats;
  s.totalSugar += rates.total.sugar * dt;
  s.totalHypha += rates.total.hypha * dt;
  s.totalPhosphate += rates.total.phosphate * dt;
  s.totalSpore += rates.total.spore * dt;
  s.peakSugarRate = Math.max(s.peakSugarRate, rates.total.sugar);
  s.peakSporeRate = Math.max(s.peakSporeRate, rates.total.spore);
}

function chooseContracts(world) {
  if (MODE === 'idle') return;
  const { meta, run } = world;
  if (E.highestUnlocked(run) < 1) return;
  const slots = E.getContractSlots(run, meta);
  const order = ['root', 'worm', 'firefly', 'moth', 'crystal', 'beetle', 'lichen', 'archaea'];
  for (const id of order) {
    if (run.contracts.length >= slots) break;
    if (run.contracts.indexOf(id) < 0) {
      run.contracts.push(id);
      run.stats.contractsChosen++;
      meta.stats.contractsTotal++;
      meta.stats.contractsChosenTotal++;
      world.events.push({ t: world.t, type: 'contract', id });
    }
  }
}

function spendGenes(world) {
  const { meta } = world;
  const order = ['sugarMemory', 'hyphaMemory', 'pMemory', 'sporeMemory', 'sugarPulse', 'spread', 'pLight', 'wind', 'contractMemory', 'autoPulse', 'autoConnect', 'symbiosis', 'motherMemory', 'sugarBuild', 'coldCatalyst', 'sporeRain', 'resign'];
  let changed = true;
  while (changed) {
    changed = false;
    for (const id of order) {
      const g = E.find(D.GENES, id);
      if (!g || meta.genes[id]) continue;
      if (meta.genePoints < g.cost) continue;
      if (g.req && g.req.some(r => !meta.genes[r])) continue;
      meta.genePoints -= g.cost;
      meta.genes[id] = true;
      changed = true;
      world.events.push({ t: world.t, type: 'gene', id });
    }
  }
}

const BUILD_PLAN = [
  ['gland', 'hypha', 'gland', 'hypha', 'rotwood', 'gland', 'hypha'],
  ['gland', 'phosphate', 'gland', 'hypha', 'phosphate', 'rotwood', 'gland'],
  ['gland', 'sporecap', 'phosphate', 'gland', 'hypha', 'beetle', 'sporecap'],
  ['gland', 'hypha', 'sporecap', 'phosphate', 'gland', 'siphon', 'beacon'],
  ['hypha', 'gland', 'sporecap', 'phosphate', 'altar', 'siphon', 'beacon']
];

function tryBuild(world, saveForRitual) {
  const { meta, run, t } = world;
  for (let s = 0; s < D.STRATA.length; s++) {
    if (!run.strata[s].unlocked) continue;
    const plan = BUILD_PLAN[s];
    for (let n = 0; n < 7; n++) {
      const node = run.strata[s].nodes[n];
      if (node.facilityId) continue;
      const fid = plan[n];
      if (!fid) continue;
      // 深层祭坛太贵时，先放一放，让同层其他节点先提供覆盖与产量。
      if (fid === 'altar' && !E.canBuild(run, meta, s, n, 'altar')) continue;
      if (saveForRitual && fid !== 'altar') continue;
      if (E.canBuild(run, meta, s, n, fid)) {
        const res = E.buyNodeAndFacility(run, meta, s, n, fid);
        if (res.ok) {
          world.events.push({ t, type: 'build', s, n, id: fid });
          meta.stats.facilitiesTotal++;
        }
      }
    }
  }
}

function tryUpgrades(world, saveForRitual) {
  if (saveForRitual) return;
  const { meta, run, t } = world;
  const list = D.UPGRADES.slice().sort((a, b) => a.tier - b.tier || a.id.localeCompare(b.id));
  for (const u of list) {
    if (run.upgrades[u.id]) continue;
    if (!E.upgradeAvailable(run, u.id)) continue;
    const cost = E.getUpgradeCost(run, meta, u.id);
    if (E.canAfford(run, cost)) {
      const res = E.buyUpgrade(run, meta, u.id);
      if (res.ok) {
        world.events.push({ t, type: 'upgrade', id: u.id });
        meta.stats.upgradesTotal++;
      }
    }
  }
}

function tryFacilityUpgrades(world, saveForRitual) {
  if (saveForRitual) return;
  const { meta, run, t } = world;
  // 每轮只买最便宜的 3 个，避免一次清空资源
  for (let k = 0; k < 3; k++) {
    let best = null;
    for (let s = 0; s < D.STRATA.length; s++) {
      if (!run.strata[s].unlocked) continue;
      for (let n = 0; n < 7; n++) {
        const node = run.strata[s].nodes[n];
        if (!node.facilityId) continue;
        const f = D.FACILITIES[node.facilityId];
        if (!f || node.level >= Math.min(20, 6 + s * 3)) continue;
        const cost = E.getFacilityUpgradeCost(run, meta, s, n);
        if (!cost || !E.canAfford(run, cost)) continue;
        const total = Object.values(cost).reduce((a, b) => a + b, 0);
        if (!best || total < best.total) best = { s, n, total };
      }
    }
    if (!best) return;
    const res = E.upgradeFacility(run, meta, best.s, best.n);
    if (res.ok) world.events.push({ t, type: 'level', s: best.s, n: best.n, level: res.level });
    else return;
  }
}

function tryUnlock(world) {
  const { meta, run, t } = world;
  const next = E.highestUnlocked(run) + 1;
  if (next >= D.STRATA.length) return;
  const st = E.getUnlockStatus(run, meta, next);
  if (st.ok) {
    const res = E.unlockStratum(run, meta, next);
    if (res.ok) {
      world.events.push({ t, type: 'stratum', s: next, name: D.STRATA[next].name });
      chooseContracts(world);
    }
  }
}

function bestFacility(run) {
  let best = null;
  for (let s = 0; s < run.strata.length; s++) {
    for (const node of run.strata[s].nodes) {
      const f = node.facilityId ? D.FACILITIES[node.facilityId] : null;
      if (f && !f.unique && node.facilityId !== 'altar' && (!best || node.level > best.level)) {
        best = { facilityId: node.facilityId, level: node.level };
      }
    }
  }
  return best;
}

function doPrestige(world) {
  const { meta, t } = world;
  let run = world.run;
  if (run.season !== 1 || run.motherBed || run.cleared) return;
  if (E.coverage(run, 2) < 0.85) return;
  if (!E.canBuildMotherBed(run, meta)) return;
  E.pay(run, E.motherBedCost(run));
  run.motherBed = true;
  world.events.push({ t, type: 'motherbed' });
  const gain = E.computePrestigeGain(run, meta);
  meta.genePoints += gain;
  meta.stats.geneEarnedTotal += gain;
  meta.stats.seasonsCompleted++;
  meta.stats.seasons.push({ season: run.season, day: Math.floor(t / 86400) + 1, gene: gain, spores: run.stats.seasonSpores });
  spendGenes(world);
  const retained = meta.genes.motherMemory ? bestFacility(run) : null;
  const season = run.season + 1;
  run = E.newRun(meta, { season, cycle: run.cycle, mutations: ['steady', 'thrift'], retained, now: nowMs(t) });
  world.run = run;
  world.prestigeT = t;
  world.events.push({ t, type: 'prestige', gain, season });
  spendGenes(world);
}

function ritualReady(world) {
  return E.ritualAvailable(world.run, world.meta);
}

function canClear(world) {
  const targets = E.ritualTargets();
  for (const r in targets) if ((world.run.resources[r] || 0) < targets[r]) return false;
  return true;
}

function simulateSession(world, durSeconds) {
  const end = world.t + durSeconds;
  let nextPulse = world.t;
  while (world.t < end) {
    const dt = Math.min(10, end - world.t);
    const { run, meta } = world;
    if (MODE !== 'idle' && world.t >= nextPulse) {
      const layer = E.highestUnlocked(run);
      run.pulse.activeLayer = layer;
      run.pulse.activeUntil = nowMs(world.t + 10);
      run.pulse.afterglowUntil = nowMs(world.t + 30);
      nextPulse = world.t + 50;
    }
    const rates = E.computeRates(run, meta, nowMs(world.t));
    addResources(run, rates, dt);
    addMetaTotals(meta, rates, dt);

    // 仪式就绪后停止买升级，开始为终局攒资源；这是模拟策略，不是游戏强制。
    const saveForRitual = E.ritualAvailable(run, meta) && E.coverage(run, 4) >= 1;
    chooseContracts(world);
    tryUnlock(world);
    tryBuild(world, saveForRitual);
    tryUpgrades(world, saveForRitual);
    tryFacilityUpgrades(world, saveForRitual);

    doPrestige(world);

    if (ritualReady(world) && canClear(world) && !run.cleared) {
      const dur = E.ritualDuration(run, meta);
      world.t += dur * 4 + 30;
      run.cleared = true;
      meta.stats.clears = 1;
      meta.stats.bestClearDays = Math.floor(world.t / 86400) + 1;
      meta.stats.bestSeasonDays = meta.stats.bestClearDays;
      world.cleared = true;
      world.clearT = world.t;
      world.events.push({ t: world.t, type: 'clear', day: Math.floor(world.t / 86400) + 1 });
      return;
    }
    world.t += dt;
    if (world.t - (world.lastLog || 0) > 86400) {
      world.lastLog = world.t;
      const rates2 = E.computeRates(run, meta, nowMs(world.t));
      world.events.push({
        t: world.t, type: 'day', day: Math.floor(world.t / 86400) + 1,
        season: run.season, s: E.highestUnlocked(run) + 1,
        sugar: fmt(run.resources.sugar), hypha: fmt(run.resources.hypha),
        phosphate: fmt(run.resources.phosphate), spore: fmt(run.resources.spore),
        rate: fmt(rates2.total.sugar) + '/s', sporeRate: fmt(rates2.total.spore) + '/s',
        contracts: run.contracts.length,
        cov: run.strata.map((st, i) => st.unlocked ? E.coverage(run, i).toFixed(2) : '-').join('|')
      });
    }
  }
}

function runSim(days, verbose) {
  const world = createWorld();
  let lastT = 0;
  for (let day = 0; day < days && !world.cleared; day++) {
    for (const [startMin, durMin] of ACTIVITY.sessions) {
      const start = day * 86400 + startMin * 60;
      const gap = start - lastT;
      if (gap > 0) {
        world.run.pulse.activeUntil = 0;
        world.run.pulse.afterglowUntil = 0;
        const off = E.calcOffline(world.run, world.meta, gap, nowMs(lastT));
        E.applyOffline(world.run, off);
        world.run.seasonSpores = (world.run.seasonSpores || 0) + off.gains.spore;
        world.run.stats.seasonSpores = (world.run.stats.seasonSpores || 0) + off.gains.spore;
        world.meta.stats.offlineCount++;
        world.meta.stats.offlineMaxSeconds = Math.max(world.meta.stats.offlineMaxSeconds, off.seconds);
        for (const r of D.RESOURCE_ORDER) {
          const key = 'total' + r.charAt(0).toUpperCase() + r.slice(1);
          world.meta.stats[key] += off.gains[r];
        }
        world.t = start;
        if (verbose) world.events.push({ t: start, type: 'offline', hours: (off.seconds / 3600).toFixed(1), gains: off.gains, eff: off.efficiency });
      } else {
        world.t = Math.max(world.t, start);
      }
      simulateSession(world, durMin * 60);
      lastT = world.t;
      if (world.cleared) break;
    }
    if (world.cleared) break;
  }
  return world;
}

function summarize(world) {
  const { meta, run } = world;
  return {
    mode: MODE,
    days: world.cleared ? Math.floor(world.clearT / 86400) + 1 : null,
    season: run.season,
    strata: E.highestUnlocked(run) + 1,
    peakSugar: meta.stats.peakSugarRate,
    peakSpore: meta.stats.peakSporeRate,
    genes: meta.stats.geneEarnedTotal,
    prestiges: meta.stats.seasonsCompleted,
    events: world.events
  };
}

if (require.main === module) {
  const days = Number(process.argv[2] || 30);
  const verbose = process.argv[3] !== 'quiet';
  const world = runSim(days, verbose);
  const sum = summarize(world);
  console.log('=== 菌络模拟结果 ===');
  console.log('模式:', MODE);
  console.log('通关:', world.cleared ? `第 ${sum.days} 天` : '未通关');
  console.log('季数:', sum.season, '层数:', sum.strata, '基因:', sum.genes, '孢子季:', sum.prestiges);
  console.log('峰值糖/秒:', fmt(sum.peakSugar), '峰值孢子/秒:', fmt(sum.peakSpore));
  console.log('最终资源:', Object.fromEntries(D.RESOURCE_ORDER.map(r => [r, fmt((world.run.resources && world.run.resources[r]) || 0)])));
  if (verbose) {
    console.log('--- 事件 ---');
    for (const e of world.events) {
      if (e.type === 'day') {
        console.log(`D${e.day} S${e.season} 层${e.s} 覆盖${e.cov} 糖${e.sugar} 菌${e.hypha} 磷${e.phosphate} 孢${e.spore} 速率${e.rate} 契约${e.contracts}`);
      } else if (e.type === 'stratum' || e.type === 'prestige' || e.type === 'clear' || e.type === 'offline' || e.type === 'motherbed') {
        console.log(`[${(e.t / 86400).toFixed(2)}d]`, JSON.stringify(e));
      }
    }
  }
}

module.exports = { runSim, summarize };
