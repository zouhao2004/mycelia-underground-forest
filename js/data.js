/* 菌络：地下森林 — 静态数据
 * 经典脚本 + UMD：浏览器挂到 window.MushData，Node 直接 require。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MushData = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var PALETTE = {
    0: '#0b0d0a', 1: '#211810', 2: '#3a2a1e', 3: '#5a4230',
    4: '#7b7a35', 5: '#4a8f5a', 6: '#5fd18f', 7: '#a8f5cf',
    8: '#e8c15a', 9: '#c46a4a', 10: '#a06cd5', 11: '#f0e6d2',
    12: '#2b6f77', 13: '#163c4a'
  };

  var RESOURCES = {
    sugar:    { id: 'sugar',    name: '糖',   full: '糖分',   color: '#e8c15a', icon: 'sugar',    desc: '菌络的基础燃料，来自植物根须与腐木。' },
    hypha:    { id: 'hypha',    name: '菌丝', full: '菌丝',   color: '#57c785', icon: 'hypha',    desc: '网络的长度与触手，用来殖民节点。' },
    phosphate:{ id: 'phosphate',name: '磷',   full: '磷光',   color: '#9ff0c4', icon: 'phosphate',desc: '深层矿物催化出的冷光，用于高级升级与孢子转化。' },
    spore:    { id: 'spore',    name: '孢子', full: '孢子',   color: '#a06cd5', icon: 'spore',    desc: '糖与磷凝结出的未来，用于自动化、契约与孢子季。' }
  };

  var RESOURCE_ORDER = ['sugar', 'hypha', 'phosphate', 'spore'];
  var RESOURCE_KEYS = RESOURCE_ORDER;

  // 层系数 K。不同资源按不同指数缩放，避免孢子在深层失控。
  var STRATA = [
    {
      id: 's1', idx: 1, name: '腐叶层', short: '腐叶', K: 1,
      subtitle: '枯叶、浅根、第一口甜露',
      unlock: null, prevCoverage: 0,
      desc: '枯死的落叶压成柔软的黑土。你的第一根菌丝在倒木下醒来。',
      color: '#6b6b2e', bg: 'litter',
      coverageGoal: 0.6,
      nodes: [
        { x: 34, y: 122 }, { x: 78, y: 108 }, { x: 121, y: 130 },
        { x: 164, y: 104 }, { x: 208, y: 126 }, { x: 252, y: 110 }, { x: 292, y: 121 }
      ]
    },
    {
      id: 's2', idx: 2, name: '浅根层', short: '浅根', K: 30,
      subtitle: '盘根、磷矿、甲虫的隧道',
      unlock: { sugar: 6000, hypha: 400 }, prevCoverage: 0.6,
      desc: '树根在这里交错成网，岩缝里渗出冷蓝色的磷光。',
      color: '#4a3524', bg: 'roots',
      coverageGoal: 0.65,
      nodes: [
        { x: 34, y: 115 }, { x: 78, y: 129 }, { x: 121, y: 104 },
        { x: 164, y: 124 }, { x: 208, y: 103 }, { x: 252, y: 127 }, { x: 292, y: 111 }
      ]
    },
    {
      id: 's3', idx: 3, name: '虫巢层', short: '虫巢', K: 900,
      subtitle: '虫壳、蜜囊、孢子雾',
      unlock: { sugar: 2000000, hypha: 80000, phosphate: 1500 }, prevCoverage: 0.65,
      desc: '甲虫在黑暗里搬运蜜露，旧虫壳堆成温暖的巢。你听见孢子伞张开的声音。',
      color: '#6b6b2e', bg: 'nest',
      coverageGoal: 0.7,
      nodes: [
        { x: 34, y: 127 }, { x: 78, y: 111 }, { x: 121, y: 126 },
        { x: 164, y: 106 }, { x: 208, y: 122 }, { x: 252, y: 108 }, { x: 292, y: 128 }
      ]
    },
    {
      id: 's4', idx: 4, name: '地下水脉', short: '水脉', K: 27000,
      subtitle: '暗河、荧光、虹吸',
      unlock: { sugar: 5000000000, hypha: 5000000, phosphate: 80000, spore: 5000 },
      prevCoverage: 0.7, requiresMark: true,
      desc: '地下河在岩层间呼吸，荧光苔藓贴满水面。这里的水能把你送到世界树的根。',
      color: '#2b6f77', bg: 'aquifer',
      coverageGoal: 0.75,
      nodes: [
        { x: 34, y: 130 }, { x: 78, y: 114 }, { x: 121, y: 131 },
        { x: 164, y: 110 }, { x: 208, y: 128 }, { x: 252, y: 112 }, { x: 292, y: 126 }
      ]
    },
    {
      id: 's5', idx: 5, name: '世界树根', short: '树根', K: 810000,
      subtitle: '巨根、心材、母菌',
      unlock: { sugar: 600000000000, hypha: 40000000, phosphate: 1500000, spore: 150000 },
      prevCoverage: 0.7,
      desc: '世界树的巨根像城墙一样横贯地底。母菌的心跳从这里传来。',
      color: '#9a5b4a', bg: 'heart',
      coverageGoal: 1,
      nodes: [
        { x: 34, y: 120 }, { x: 78, y: 134 }, { x: 121, y: 106 },
        { x: 164, y: 126 }, { x: 208, y: 104 }, { x: 252, y: 132 }, { x: 292, y: 114 }
      ]
    }
  ];

  function scaleFor(K, resource) {
    if (resource === 'sugar') return K;
    if (resource === 'hypha') return Math.pow(K, 0.9);
    if (resource === 'phosphate') return Math.pow(K, 0.8);
    return Math.pow(K, 0.6);
  }

  var FACILITIES = {
    gland: {
      id: 'gland', name: '糖解腺', role: '糖生产', unlockStratum: 1,
      desc: '把根须里的糖分吸进菌络，滴落成琥珀色的甜露。',
      cost: { sugar: 15 }, output: { sugar: 1.5 }, maxLevel: 20,
      adjacency: 0, unique: false, tier: 1, icon: 'gland',
      tags: ['基础', '糖']
    },
    hypha: {
      id: 'hypha', name: '初生菌丝', role: '菌丝生产', unlockStratum: 1,
      desc: '一条不断分叉的细须，为网络提供长度与新的触手。',
      cost: { sugar: 20 }, output: { hypha: 0.6 }, maxLevel: 20,
      adjacency: 0, unique: false, tier: 1, icon: 'hypha',
      tags: ['基础', '菌丝']
    },
    rotwood: {
      id: 'rotwood', name: '腐木分解场', role: '糖与菌丝', unlockStratum: 1,
      desc: '菌丝钻进倒木，把木质素拆成糖和新的菌丝。相邻节点获得少量糖加成。',
      cost: { sugar: 180, hypha: 30 }, output: { sugar: 0.8, hypha: 0.2 },
      maxLevel: 20, adjacency: { sugar: 0.05 }, unique: false, tier: 1, icon: 'rotwood',
      tags: ['混合', '邻接']
    },
    phosphate: {
      id: 'phosphate', name: '磷矿囊', role: '磷生产', unlockStratum: 2,
      desc: '从岩缝里慢慢渗出冷磷。它不显眼，却是所有催化的瓶颈。',
      cost: { sugar: 1200, hypha: 160 }, output: { phosphate: 0.06 },
      maxLevel: 20, adjacency: 0, unique: false, tier: 2, icon: 'phosphate',
      tags: ['磷', '催化']
    },
    sporecap: {
      id: 'sporecap', name: '孢子伞', role: '孢子生产', unlockStratum: 3,
      desc: '伞盖张开时，糖与磷在菌褶里凝成孢子。每枚孢子都要吃掉糖和磷。',
      cost: { sugar: 8000, hypha: 1200, phosphate: 120 }, output: { spore: 0.025 },
      consume: { sugar: 120, phosphate: 0.4 },
      maxLevel: 20, adjacency: 0, unique: false, tier: 2, icon: 'sporecap',
      tags: ['孢子', '转化']
    },
    beetle: {
      id: 'beetle', name: '虫蜜共生巢', role: '糖与邻接', unlockStratum: 3,
      desc: '甲虫把蜜露搬进六角巢，交换菌丝的保护。相邻节点的糖产出提高。',
      cost: { sugar: 24000, hypha: 2600, phosphate: 300 }, output: { sugar: 1.2 },
      maxLevel: 20, adjacency: { sugar: 0.12 }, unique: false, tier: 2, icon: 'beetle',
      tags: ['糖', '邻接']
    },
    siphon: {
      id: 'siphon', name: '地下水脉虹吸', role: '菌丝与邻接', unlockStratum: 4,
      desc: '把暗河的水吸进菌络，带着矿物一起冲上浅层。相邻节点的菌丝产出提高。',
      cost: { sugar: 300000, hypha: 30000, phosphate: 1500 }, output: { hypha: 8 },
      maxLevel: 20, adjacency: { hypha: 0.15 }, unique: false, tier: 3, icon: 'siphon',
      tags: ['菌丝', '邻接']
    },
    beacon: {
      id: 'beacon', name: '萤火虫灯塔', role: '整层增益', unlockStratum: 4,
      desc: '萤火虫聚在灯笼里，为整层菌络提供光与节律。每层只能建一座。',
      cost: { sugar: 5000000, hypha: 400000, phosphate: 15000, spore: 1200 },
      output: {}, maxLevel: 20, layerBonus: 0.08, pulseBonus: 0.15,
      unique: 'stratum', tier: 3, icon: 'beacon', tags: ['增益', '脉冲']
    },
    altar: {
      id: 'altar', name: '母菌祭坛', role: '四资源与终局', unlockStratum: 5,
      desc: '三块旧石环抱一枚菌核。它是大回流的容器，也是母菌听见你的地方。',
      cost: { sugar: 3000000000000, hypha: 300000000, phosphate: 3000000, spore: 300000 },
      output: { sugar: 15, hypha: 3, phosphate: 0.4, spore: 0.06 },
      maxLevel: 5, layerBonus: 0.08, unique: 'global', absoluteCost: true,
      tier: 4, icon: 'altar', tags: ['终局', '四资源']
    }
  };

  var FACILITY_ORDER = ['gland', 'hypha', 'rotwood', 'phosphate', 'sporecap', 'beetle', 'siphon', 'beacon', 'altar'];

  // 32 项升级。effect 的聚合见 economy.js。
  var UPGRADES = [
    { id: 'sugar1', name: '甜露导管 I', cat: 'sugar', tier: 1, desc: '糖产量 +25%。', cost: { sugar: 100 }, req: { s: 1 }, effect: { sugarMult: 1.25 } },
    { id: 'sugar2', name: '甜露导管 II', cat: 'sugar', tier: 2, desc: '糖产量 ×1.5。', cost: { sugar: 5000 }, req: { s: 2 }, effect: { sugarMult: 1.5 } },
    { id: 'honeycomb', name: '蜜腺共鸣', cat: 'sugar', tier: 2, desc: '相邻设施的糖加成额外 +10%。', cost: { sugar: 20000, hypha: 1000 }, req: { s: 2 }, effect: { adjacencySugar: 0.10 } },
    { id: 'sugar3', name: '糖晶析出', cat: 'sugar', tier: 3, desc: '糖产量 +40%。', cost: { sugar: 500000, phosphate: 2000 }, req: { s: 3, cov: 0.4 }, effect: { sugarMult: 1.40 } },
    { id: 'sugar4', name: '深层甜脉', cat: 'sugar', tier: 4, desc: '糖产量 ×2。', cost: { sugar: 50000000, phosphate: 100000 }, req: { s: 3, cov: 0.7 }, effect: { sugarMult: 2 } },
    { id: 'sugar5', name: '糖蜜回流', cat: 'sugar', tier: 5, desc: '脉冲期间糖产量额外 +50%。', cost: { sugar: 2000000000, phosphate: 500000, spore: 10000 }, req: { s: 4, cov: 0.5 }, effect: { pulseSugar: 0.5 } },
    { id: 'altarSugar', name: '母菌嗜糖', cat: 'sugar', tier: 6, desc: '祭坛的糖产出 ×3。', cost: { sugar: 50000000000, spore: 1000000 }, req: { s: 5 }, effect: { altarSugarMult: 3 } },

    { id: 'hypha1', name: '菌丝增粗 I', cat: 'hypha', tier: 1, desc: '菌丝产量 +25%。', cost: { sugar: 150 }, req: { s: 1 }, effect: { hyphaMult: 1.25 } },
    { id: 'hypha2', name: '菌丝增粗 II', cat: 'hypha', tier: 2, desc: '菌丝产量 ×1.5。', cost: { sugar: 8000, hypha: 500 }, req: { s: 2 }, effect: { hyphaMult: 1.5 } },
    { id: 'expand1', name: '快速蔓延', cat: 'hypha', tier: 2, desc: '殖民节点成本 -10%。', cost: { hypha: 30000 }, req: { s: 2 }, effect: { nodeCostMult: 0.90 } },
    { id: 'hyphaAdj', name: '网络共振', cat: 'hypha', tier: 3, desc: '相邻设施的菌丝加成额外 +12%。', cost: { hypha: 1000000, phosphate: 5000 }, req: { s: 3, cov: 0.4 }, effect: { adjacencyHypha: 0.12 } },
    { id: 'hypha4', name: '深根导管', cat: 'hypha', tier: 4, desc: '菌丝产量 ×2。', cost: { hypha: 100000000, phosphate: 200000 }, req: { s: 4, cov: 0.5 }, effect: { hyphaMult: 2 } },
    { id: 'coverageGlobal', name: '无限菌络', cat: 'hypha', tier: 5, desc: '总覆盖度每 10% 提供 +1% 全局产出（上限 +10%）。', cost: { hypha: 100000000000, spore: 10000000 }, req: { s: 5, cov: 0.5 }, effect: { coverageGlobal: 0.01 } },

    { id: 'p1', name: '磷光催化 I', cat: 'phosphate', tier: 2, desc: '磷产量 +30%。', cost: { sugar: 2000, phosphate: 200 }, req: { s: 2 }, effect: { phosphateMult: 1.30 } },
    { id: 'pRich', name: '磷矿富集', cat: 'phosphate', tier: 2, desc: '磷产量再 +25%。', cost: { phosphate: 50000 }, req: { s: 2, cov: 0.5 }, effect: { phosphateMult: 1.25 } },
    { id: 'p2', name: '磷光催化 II', cat: 'phosphate', tier: 3, desc: '磷产量 ×1.8。', cost: { phosphate: 2000000, spore: 10000 }, req: { s: 3, cov: 0.5 }, effect: { phosphateMult: 1.80 } },
    { id: 'conversion', name: '冷磷燃烧', cat: 'phosphate', tier: 4, desc: '所有孢子转化的投入效率 +15%。', cost: { phosphate: 500000000, spore: 500000 }, req: { s: 4, cov: 0.6 }, effect: { conversionMult: 1.15 } },
    { id: 'pCycle', name: '磷循环', cat: 'phosphate', tier: 5, desc: '孢子消耗的磷 -20%。', cost: { phosphate: 20000000000, spore: 2000000 }, req: { s: 5 }, effect: { sporePhosphateCostMult: 0.8 } },

    { id: 'spore1', name: '孢子囊 I', cat: 'spore', tier: 3, desc: '孢子产量 +30%。', cost: { sugar: 5000, phosphate: 500 }, req: { s: 3 }, effect: { sporeMult: 1.30 } },
    { id: 'sporeAuto', name: '孢子雾', cat: 'spore', tier: 3, desc: '每 30 秒自动收集 10 秒的孢子产量。', cost: { sugar: 200000, phosphate: 2000, spore: 1000 }, req: { s: 3, cov: 0.5 }, effect: { sporeBurst: true } },
    { id: 'spore2', name: '孢子囊 II', cat: 'spore', tier: 4, desc: '孢子产量 ×1.8。', cost: { sugar: 50000000, phosphate: 100000, spore: 20000 }, req: { s: 4, cov: 0.5 }, effect: { sporeMult: 1.80 } },
    { id: 'sporeOffline', name: '风媒传播', cat: 'spore', tier: 4, desc: '离线孢子转化效率 +25%。', cost: { sugar: 1000000000, spore: 500000 }, req: { s: 4, cov: 0.7 }, effect: { offlineSporeMult: 1.25 } },
    { id: 'altarSpore', name: '母菌孢子', cat: 'spore', tier: 6, desc: '祭坛的孢子产出 ×3。', cost: { sugar: 100000000000, phosphate: 2000000, spore: 1000000 }, req: { s: 5 }, effect: { altarSporeMult: 3 } },

    { id: 'contractSlot', name: '契约印记', cat: 'utility', tier: 2, desc: '契约槽 +1。', cost: { sugar: 10000, hypha: 1000, phosphate: 500 }, req: { s: 2 }, effect: { contractSlots: 1 } },
    { id: 'pulseCd', name: '脉冲节律', cat: 'utility', tier: 1, desc: '脉冲冷却 -5 秒。', cost: { sugar: 2000 }, req: { s: 1 }, effect: { pulseCooldown: -5 } },
    { id: 'pulsePower', name: '脉冲增幅', cat: 'utility', tier: 2, desc: '脉冲效果 +40%。', cost: { sugar: 100000, phosphate: 2000 }, req: { s: 2 }, effect: { pulseEffect: 0.40 } },
    { id: 'afterglow', name: '余波', cat: 'utility', tier: 3, desc: '脉冲结束后，该层额外 +30% 持续 20 秒。', cost: { sugar: 5000000, spore: 10000 }, req: { s: 3, cov: 0.5 }, effect: { afterglow: true } },
    { id: 'autoPulse', name: '自动脉冲', cat: 'utility', tier: 4, desc: '每 60 秒自动对产量最高的层施放脉冲。', cost: { sugar: 50000000, phosphate: 100000, spore: 10000 }, req: { s: 4, cov: 0.4 }, effect: { autoPulse: true } },
    { id: 'autoBuy', name: '自动购买', cat: 'utility', tier: 4, desc: '自动购买已建设施的最便宜等级。', cost: { sugar: 2000000000, spore: 100000 }, req: { s: 4, cov: 0.6 }, effect: { autoBuy: true } },
    { id: 'offline1', name: '离线适应', cat: 'utility', tier: 4, desc: '离线效率 +10%。', cost: { sugar: 500000000, spore: 50000 }, req: { s: 4, cov: 0.5 }, effect: { offlineEff: 0.10 } },
    { id: 'keepFacility', name: '季末记忆', cat: 'utility', tier: 5, desc: '孢子季后保留 1 个设施等级。', cost: { sugar: 10000000000, phosphate: 1000000, spore: 100000 }, req: { s: 5 }, effect: { keepFacility: true } },
    { id: 'ritualPrep', name: '大回流预演', cat: 'utility', tier: 5, desc: '仪式每阶段所需时间 -5 秒。', cost: { sugar: 100000000000, spore: 1000000 }, req: { s: 5, cov: 0.7 }, effect: { ritualDuration: -5 } }
  ];

  var CONTRACTS = [
    { id: 'firefly', name: '萤火虫共生', desc: '离线产出 +15%，脉冲效果 +10%。', effects: { offlineEff: 0.15, pulseEffect: 0.10 }, codex: '萤火虫把你的菌丝当成夜航的跑道。' },
    { id: 'beetle', name: '甲虫清道夫', desc: '每 60 秒自动收集一次孢子，孢子 +15%；糖 -5%。', effects: { autoSpore: true, sporeMult: 1.15, sugarMult: 0.95 }, codex: '甲虫不生产蜜，它只是把蜜搬到更合适的地方。' },
    { id: 'lichen', name: '地衣覆盖', desc: '离线效率 +10%；糖 -5%。', effects: { offlineEff: 0.10, sugarMult: 0.95 }, codex: '地衣是最早登陆的共生者，它记得干燥之前的雨。' },
    { id: 'root', name: '根须盟约', desc: '糖 +30%；磷 -10%。', effects: { sugarMult: 1.30, phosphateMult: 0.90 }, codex: '树根同意让你借道，但要求你把一部分磷留在浅层。' },
    { id: 'worm', name: '蚯蚓松土', desc: '殖民成本 -15%，菌丝 +10%。', effects: { nodeCostMult: 0.85, hyphaMult: 1.10 }, codex: '蚯蚓翻过的土更松，菌丝走得更快。' },
    { id: 'moth', name: '夜蛾传粉', desc: '孢子 +25%；孢子转化的糖消耗 +10%。', effects: { sporeMult: 1.25, sporeSugarCost: 1.10 }, codex: '夜蛾在孢子伞之间飞行，翅膀上沾满了未来。' },
    { id: 'archaea', name: '古菌低语', desc: '基因点 +10%；所有产出 -5%。', effects: { geneGain: 1.10, allMult: 0.95 }, codex: '古菌在热泉边低语，它们见过森林之前的世界。' },
    { id: 'crystal', name: '水晶共生', desc: '磷 +25%；孢子 -10%。', effects: { phosphateMult: 1.25, sporeMult: 0.90 }, codex: '水晶在黑暗里生长，把磷光折成一小片星空。' }
  ];

  var MUTATIONS = [
    { id: 'glycolysis', name: '糖酵解', desc: '糖→菌丝与孢子的转化效率 +40%；糖设施成本 +8%。', effects: { conversionMult: 1.40, sugarFacilityCost: 1.08 } },
    { id: 'deeproot', name: '深根', desc: '殖民成本 -25%；上一层所有产出 -5%。', effects: { nodeCostMult: 0.75, prevStratumPenalty: 0.05 } },
    { id: 'sporefog', name: '孢子雾', desc: '每 30 秒自动收集孢子；孢子产量 -10%。', effects: { autoSpore: true, sporeMult: 0.90 } },
    { id: 'phosphor', name: '磷火', desc: '磷 +50%；糖 -8%。', effects: { phosphateMult: 1.50, sugarMult: 0.92 } },
    { id: 'frenzy', name: '共生狂热', desc: '契约效果 +20%；脉冲效果 -5%。', effects: { contractEffect: 1.20, pulseEffect: -0.05 } },
    { id: 'night', name: '夜行', desc: '离线效率 +20%；脉冲冷却 +10 秒。', effects: { offlineEff: 0.20, pulseCooldown: 10 } },
    { id: 'thrift', name: '节俭', desc: '建筑成本 -12%；升级成本 +8%。', effects: { buildingCost: 0.88, upgradeCost: 1.08 } },
    { id: 'fastgrow', name: '快速生长', desc: '每季前 10 分钟所有产出 ×2。', effects: { earlyMult: 2 } },
    { id: 'steady', name: '稳健', desc: '所有资源产出 +10%，无副作用。', effects: { allMult: 1.10 } }
  ];

  var GENES = [
    { id: 'sugarMemory', branch: 'sugar', name: '糖忆', desc: '每季开局 +500 糖。', cost: 5, req: [], effect: { start: { sugar: 500 } } },
    { id: 'sugarPulse', branch: 'sugar', name: '甜脉', desc: '糖产量 +10%。', cost: 15, req: ['sugarMemory'], effect: { sugarMult: 1.10 } },
    { id: 'sugarBuild', branch: 'sugar', name: '糖构', desc: '糖设施建造成本 -8%。', cost: 30, req: ['sugarPulse'], effect: { sugarFacilityCost: 0.92 } },
    { id: 'hyphaMemory', branch: 'hypha', name: '菌忆', desc: '每季开局 +200 菌丝。', cost: 5, req: [], effect: { start: { hypha: 200 } } },
    { id: 'spread', branch: 'hypha', name: '蔓延', desc: '殖民成本 -10%。', cost: 15, req: ['hyphaMemory'], effect: { nodeCostMult: 0.90 } },
    { id: 'autoConnect', branch: 'hypha', name: '自动连接', desc: '每 5 分钟自动殖民最便宜的节点。', cost: 40, req: ['spread'], effect: { autoConnect: true } },
    { id: 'pMemory', branch: 'phosphate', name: '磷忆', desc: '每季开局 +50 磷。', cost: 8, req: [], effect: { start: { phosphate: 50 } } },
    { id: 'pLight', branch: 'phosphate', name: '磷光', desc: '磷产量 +15%。', cost: 18, req: ['pMemory'], effect: { phosphateMult: 1.15 } },
    { id: 'coldCatalyst', branch: 'phosphate', name: '冷催化', desc: '孢子转化效率 +10%。', cost: 35, req: ['pLight'], effect: { conversionMult: 1.10 } },
    { id: 'sporeMemory', branch: 'spore', name: '孢忆', desc: '每季开局 +10 孢子。', cost: 8, req: [], effect: { start: { spore: 10 } } },
    { id: 'wind', branch: 'spore', name: '风媒', desc: '离线效率 +5%。', cost: 18, req: ['sporeMemory'], effect: { offlineEff: 0.05 } },
    { id: 'sporeRain', branch: 'spore', name: '孢子雨', desc: '每 10 分钟获得 60 秒的孢子产量。', cost: 40, req: ['wind'], effect: { sporeRain: true } },
    { id: 'contractMemory', branch: 'symbiosis', name: '契约记忆', desc: '契约槽 +1。', cost: 20, req: [], effect: { contractSlots: 1 } },
    { id: 'symbiosis', branch: 'symbiosis', name: '共生增效', desc: '契约效果 +10%。', cost: 25, req: ['contractMemory'], effect: { contractEffect: 1.10 } },
    { id: 'resign', branch: 'symbiosis', name: '重签', desc: '每季可免费重签 1 次契约。', cost: 30, req: ['symbiosis'], effect: { freeResign: true } },
    { id: 'motherMemory', branch: 'ultimate', name: '母菌记忆', desc: '孢子季后保留 1 个设施等级。', cost: 60, req: ['sugarPulse', 'spread', 'pLight'], effect: { keepFacility: true } },
    { id: 'autoPulse', branch: 'ultimate', name: '自动脉冲', desc: '每 45 秒自动施放脉冲。', cost: 50, req: ['sporeMemory', 'contractMemory'], effect: { autoPulse: true } }
  ];

  var ACHIEVEMENTS = [
    { id: 'first_breath', cat: 'flow', name: '初醒', desc: '完成教学与第一次脉冲。', reward: '' },
    { id: 'first_root', cat: 'flow', name: '第一根须', desc: '建造第一个设施。', reward: '' },
    { id: 'sweet', cat: 'flow', name: '甜味', desc: '累计获得 1,000 糖。', reward: '' },
    { id: 'litter_full', cat: 'flow', name: '腐叶之下', desc: '让腐叶层覆盖度达到 100%。', reward: '' },
    { id: 'first_phosphate', cat: 'flow', name: '磷光', desc: '首次获得磷。', reward: '' },
    { id: 'first_spore', cat: 'flow', name: '孢子初绽', desc: '首次获得孢子。', reward: '' },
    { id: 'first_season', cat: 'flow', name: '第一次枯荣', desc: '完成首次孢子季。', reward: '离线效率 +1%' },
    { id: 'world_root', cat: 'flow', name: '根抵世界', desc: '到达世界树根层。', reward: '' },
    { id: 'mother_awake', cat: 'flow', name: '母菌苏醒', desc: '完成大回流，通关。', reward: '全局产出 +2%' },

    { id: 'small_network', cat: 'mgmt', name: '小小网络', desc: '单季建造 15 个设施。', reward: '' },
    { id: 'facility_encyclopedia', cat: 'mgmt', name: '设施百科', desc: '建造全部 9 种设施（任意周目）。', reward: '' },
    { id: 'sugar_flood', cat: 'mgmt', name: '甜蜜洪流', desc: '糖产量峰值达到 1e8/秒。', reward: '' },
    { id: 'spore_cloud', cat: 'mgmt', name: '孢子云', desc: '单季累计获得 1e6 孢子。', reward: '' },
    { id: 'contract_collector', cat: 'mgmt', name: '契约收藏', desc: '单季同时拥有 6 个契约。', reward: '' },
    { id: 'gene_scholar', cat: 'mgmt', name: '基因学者', desc: '解锁 10 个基因节点。', reward: '' },
    { id: 'codex_half', cat: 'mgmt', name: '图鉴过半', desc: '图鉴完成 50%。', reward: '全局产出 +1%' },
    { id: 'offline_harvest', cat: 'mgmt', name: '离线丰收', desc: '一次离线收益达到 1e10 糖。', reward: '离线效率 +2%' },
    { id: 'automated_life', cat: 'mgmt', name: '自动化生活', desc: '解锁自动购买。', reward: '自动购买频率提高' },
    { id: 'facility_master', cat: 'mgmt', name: '设施大师', desc: '任一设施达到 Lv20。', reward: '全局产出 +1%' },

    { id: 'minimal_network', cat: 'challenge', name: '极简菌络', desc: '通关时使用不超过 4 种生产设施（不含祭坛）。', reward: '' },
    { id: 'no_contract', cat: 'challenge', name: '无契约', desc: '不签任何契约通关。', reward: '' },
    { id: 'ten_days', cat: 'challenge', name: '十日枯荣', desc: '在 10 天内通关。', reward: '' },
    { id: 'gene_burst', cat: 'challenge', name: '基因爆发', desc: '单季获得至少 60 基因点。', reward: '' },
    { id: 'perfect_pulse', cat: 'challenge', name: '完美脉冲', desc: '终局脉冲链一次全连。', reward: '脉冲充能 +1' },
    { id: 'no_resign', cat: 'challenge', name: '不改初心', desc: '全程不重签契约通关。', reward: '' },
    { id: 'two_seasons', cat: 'challenge', name: '双季通关', desc: '只用 2 个孢子季通关。', reward: '' },
    { id: 'offline_master', cat: 'challenge', name: '离线大师', desc: '单次离线达到 8 小时上限并收取。', reward: '' },
    { id: 'double_full', cat: 'challenge', name: '极限扩张', desc: '单季同时让两层覆盖度达到 100%。', reward: '' },

    { id: 'night_visit', cat: 'hidden', name: '夜访菌络', desc: '在 00:00～04:00 打开游戏。', hidden: true, hint: '有些访客只在深夜出现。', reward: '' },
    { id: 'firefly_date', cat: 'hidden', name: '萤火虫之约', desc: '点击场景中的萤火虫 10 次。', hidden: true, hint: '场景里的小光点并不是装饰。', reward: '' },
    { id: 'name_mother', cat: 'hidden', name: '给母菌起名', desc: '在祭坛界面重命名母菌。', hidden: true, hint: '母菌也喜欢有自己的名字。', reward: '' },
    { id: 'save_traveler', cat: 'hidden', name: '存档旅人', desc: '导出一次存档。', hidden: true, hint: '这片森林可以被装进一个文件里。', reward: '' },
    { id: 'whisper_collector', cat: 'hidden', name: '低语收集者', desc: '阅读帮助页全部 6 条低语。', hidden: true, hint: '帮助页的字里行间，藏着别的东西。', reward: '' },
    { id: 'seven_days', cat: 'hidden', name: '七日共生', desc: '连续 7 天打开游戏。', hidden: true, hint: '连续七天，菌络会记住你。', reward: '' },
    { id: 'after_credits', cat: 'hidden', name: '片尾之后', desc: '看完制作人员名单并停留 10 秒。', hidden: true, hint: '片尾之后，别急着关掉。', reward: '' },
    { id: 'mushroom_hat', cat: 'hidden', name: '蘑菇帽', desc: '给任意设施戴上像素小帽。', hidden: true, hint: '菌丝也有戴帽子的自由。', reward: '外观：蘑菇帽' }
  ];

  var CODEX = [
    { id: 'fac_gland', cat: 'facility', name: '糖解腺', desc: '双瓣的腺体，把根须里的蔗糖拆成菌丝能吸收的甜露。' },
    { id: 'fac_hypha', cat: 'facility', name: '初生菌丝', desc: '一条会分叉的细须。它没有眼睛，却知道往有糖的地方长。' },
    { id: 'fac_rotwood', cat: 'facility', name: '腐木分解场', desc: '倒木是森林的旧账本，菌丝正在一页页吃掉它。' },
    { id: 'fac_phosphate', cat: 'facility', name: '磷矿囊', desc: '冷磷在囊里结霜。它很慢，但没有它，孢子只是糖水。' },
    { id: 'fac_sporecap', cat: 'facility', name: '孢子伞', desc: '伞盖张开时，糖与磷在菌褶里变成孢子。每一次转化都在消耗现在。' },
    { id: 'fac_beetle', cat: 'facility', name: '虫蜜共生巢', desc: '甲虫带来蜜露，菌丝替它们分解枯木。六角巢是双方签下的合同。' },
    { id: 'fac_siphon', cat: 'facility', name: '地下水脉虹吸', desc: '暗河从岩层深处流过，带着远古的矿物。吸上来，浅层就会长得更快。' },
    { id: 'fac_beacon', cat: 'facility', name: '萤火虫灯塔', desc: '萤火虫不产糖，它们只负责让整层看见彼此。' },
    { id: 'fac_altar', cat: 'facility', name: '母菌祭坛', desc: '三块旧石，一枚会跳动的菌核。大回流将从这里开始。' },

    { id: 'con_firefly', cat: 'contract', name: '萤火虫共生', desc: '萤火虫把你的菌丝当成夜航跑道，作为回报，它们照亮黑暗中的产量。' },
    { id: 'con_beetle', cat: 'contract', name: '甲虫清道夫', desc: '甲虫把散落的孢子搬回巢里。它们不生产，只是不让东西浪费。' },
    { id: 'con_lichen', cat: 'contract', name: '地衣覆盖', desc: '地衣记得干燥之前的雨，它让菌络在离线时也能缓慢呼吸。' },
    { id: 'con_root', cat: 'contract', name: '根须盟约', desc: '树根允许你借道，但要求把一部分磷留在浅层。' },
    { id: 'con_worm', cat: 'contract', name: '蚯蚓松土', desc: '蚯蚓翻过的土更松，菌丝走得更快。' },
    { id: 'con_moth', cat: 'contract', name: '夜蛾传粉', desc: '夜蛾在孢子伞之间飞行，翅膀上沾满未来。' },
    { id: 'con_archaea', cat: 'contract', name: '古菌低语', desc: '古菌在热泉边低语，它们见过森林之前的世界，也知道基因点的味道。' },
    { id: 'con_crystal', cat: 'contract', name: '水晶共生', desc: '水晶在黑暗里生长，把磷光折成一小片星空。' },

    { id: 'mut_glycolysis', cat: 'mutation', name: '糖酵解', desc: '把糖拆得更彻底，菌丝长得更快，但腺体本身会变得昂贵。' },
    { id: 'mut_deeproot', cat: 'mutation', name: '深根', desc: '把资源压向更深处，浅层会变瘦，但新的节点更容易抵达。' },
    { id: 'mut_sporefog', cat: 'mutation', name: '孢子雾', desc: '孢子自动飘回菌络，代价是伞盖不再那么饱满。' },
    { id: 'mut_phosphor', cat: 'mutation', name: '磷火', desc: '磷在体内燃烧，糖被烤干了一些，但冷光更亮。' },
    { id: 'mut_frenzy', cat: 'mutation', name: '共生狂热', desc: '契约被菌丝紧紧缠住，效果更强，脉冲却变得迟钝。' },
    { id: 'mut_night', cat: 'mutation', name: '夜行', desc: '在黑暗中呼吸得更深，脉冲的节律被拉长。' },
    { id: 'mut_thrift', cat: 'mutation', name: '节俭', desc: '用更少的材料建造，但升级时更挑剔。' },
    { id: 'mut_fastgrow', cat: 'mutation', name: '快速生长', desc: '新一季的前十分钟，菌络像被雨淋过一样疯长。' },
    { id: 'mut_steady', cat: 'mutation', name: '稳健', desc: '没有副作用的选择。母菌说，稳一点也很好。' },

    { id: 'stratum_s1', cat: 'stratum', name: '腐叶层', desc: '枯叶、浅根、第一口甜露。所有森林都从一层腐烂的过去开始。' },
    { id: 'stratum_s2', cat: 'stratum', name: '浅根层', desc: '盘根错节，磷矿在岩缝里发冷光。这里是菌络第一次学会向下。' },
    { id: 'stratum_s3', cat: 'stratum', name: '虫巢层', desc: '虫壳堆成温床，蜜露在六角巢里发酵。孢子伞在这里第一次张开。' },
    { id: 'stratum_s4', cat: 'stratum', name: '地下水脉', desc: '暗河在岩层间呼吸，荧光苔藓贴满水面。水会把你送到世界树的根。' },
    { id: 'stratum_s5', cat: 'stratum', name: '世界树根', desc: '巨根像城墙一样横贯地底。母菌的心跳从心材深处传来。' },

    { id: 'creature_firefly', cat: 'creature', name: '荧光萤火虫', desc: '它们把菌丝当成跑道，在夜里一圈圈巡逻。', hint: '在场景里点一点那些光点。' },
    { id: 'creature_beetle', cat: 'creature', name: '蜜露甲虫', desc: '甲虫把蜜露搬进巢里，换取菌丝分解枯木的服务。' },
    { id: 'creature_moth', cat: 'creature', name: '夜蛾', desc: '夜蛾的翅膀上沾着孢子。它们是地下森林的传粉者。' },
    { id: 'creature_worm', cat: 'creature', name: '松土蚯蚓', desc: '蚯蚓看不见菌丝，但它们翻过的土总是更容易走。' },
    { id: 'creature_lichen', cat: 'creature', name: '地衣', desc: '地衣是菌与藻的古老联盟，比森林更早学会共生。' },
    { id: 'creature_archaea', cat: 'creature', name: '古菌', desc: '古菌住在热泉边，它们记得没有氧气的世界。' },

    { id: 'story_log', cat: 'story', name: '倒木的低语', desc: '你从一截倒木里醒来。木头记得自己曾经是一棵树，树记得自己曾经有过叶子。' },
    { id: 'story_mother', cat: 'story', name: '母菌的梦', desc: '母菌在很深的地方做梦。梦里森林还活着，叶子把阳光切成碎片。' },
    { id: 'story_first_season', cat: 'story', name: '第一个孢子季', desc: '孢子升上地面，森林没有立刻活过来。但土里多了一层新的网。' },
    { id: 'story_surface', cat: 'story', name: '失落的地面', desc: '地面上的树桩围成一圈，像一场没有结束的会议。' },
    { id: 'story_heart', cat: 'story', name: '世界树之心', desc: '世界树的心材还在跳。它跳得很慢，慢到足以让一整个森林在两次心跳之间枯荣。' },
    { id: 'story_cycle', cat: 'story', name: '第二轮回', desc: '通关之后，你选择回到土里。母菌问：这一次，你想长成什么样子？' }
  ];

  var BLESSINGS = [
    { id: 'growth', name: '生长祝福', desc: '下一周目全局产出 +25%。', effect: { allMult: 1.25 } },
    { id: 'slumber', name: '沉睡祝福', desc: '下一周目离线效率 +15%。', effect: { offlineEff: 0.15 } },
    { id: 'inheritance', name: '遗产祝福', desc: '下一周目开局获得 5,000 糖、500 菌丝、100 磷、10 孢子。', effect: { start: { sugar: 5000, hypha: 500, phosphate: 100, spore: 10 } } }
  ];

  var WHISPERS = [
    '有些访客只在深夜出现。',
    '场景里的小光点并不是装饰。',
    '母菌也喜欢有自己的名字。',
    '这片森林可以被装进一个文件里。',
    '帮助页的字里行间，藏着别的东西。',
    '连续七天，菌络会记住你。',
    '片尾之后，别急着关掉。',
    '菌丝也有戴帽子的自由。'
  ];

  var HELP = {
    intro: '你是一株从倒木里醒来的菌丝网络。向下生长，连接树根、虫巢与水脉，经历孢子季，最后把四种资源回流给母菌。',
    basics: [
      '点击场景里的节点，选择设施进行建造。建造会自动殖民该节点。',
      '设施会自动生产资源。资源用于继续建造、升级和转化。',
      '每层有 7 个节点，覆盖度达到要求即可解锁下一层。',
      '营养脉冲可以短时间强化整层产出，点击左下角脉冲按钮施放。',
      '在右侧面板切换“升级/契约/基因/图鉴”，查看当前可做的事。',
      '孢子季会重置本季进度，但保留基因、成就、统计和图鉴。'
    ],
    offline: '离线收益最多累计 8 小时。基础效率 55%，可通过升级、基因和契约提升到最多 80%。离线时脉冲和自动购买不生效，孢子转化最多消耗离线糖收益的 50%。',
    prestige: '孢子在虫巢层凝结成母床后，你可以进入孢子季。重置网络，获得基因点，选择突变，并用基因点解锁永久能力。至少完成一次孢子季，才能打开通往地下水脉的路。',
    controls: [
      '鼠标点击节点：选择/建造/升级',
      '空格：施放脉冲',
      '1–5：切换层',
      'Esc：关闭弹窗',
      'B：建造面板',
      'U：升级面板',
      'C：契约面板',
      'G：基因面板'
    ],
    endgame: '在世界树根建造母菌祭坛，达到 75% 的水脉覆盖后开启大回流。四相注入需要维持每种资源在阈值以上；随后的脉冲链要在 3 秒内点亮每个节点。失败不会损失资源，可以重试。'
  };

  var FACILITY_CODEX_IDS = FACILITY_ORDER.map(function (id) { return 'fac_' + id; });

  return {
    PALETTE: PALETTE,
    RESOURCES: RESOURCES,
    RESOURCE_ORDER: RESOURCE_ORDER,
    RESOURCE_KEYS: RESOURCE_KEYS,
    STRATA: STRATA,
    FACILITIES: FACILITIES,
    FACILITY_ORDER: FACILITY_ORDER,
    FACILITY_CODEX_IDS: FACILITY_CODEX_IDS,
    UPGRADES: UPGRADES,
    CONTRACTS: CONTRACTS,
    MUTATIONS: MUTATIONS,
    GENES: GENES,
    ACHIEVEMENTS: ACHIEVEMENTS,
    CODEX: CODEX,
    BLESSINGS: BLESSINGS,
    WHISPERS: WHISPERS,
    HELP: HELP,
    VERSION: 1,
    PACE_COST: 6,
    PACE_RITUAL: 6,
    START_RESOURCES: { sugar: 30, hypha: 12, phosphate: 0, spore: 0 },
    OFFLINE_CAP_SECONDS: 8 * 3600,
    OFFLINE_BASE_EFF: 0.40,
    OFFLINE_MAX_EFF: 0.65,
    PULSE_BASE: 1.6,
    PULSE_DURATION: 10,
    PULSE_COOLDOWN: 50,
    MAX_LEVEL_DEFAULT: 20,
    scaleFor: scaleFor
  };
});
