/* 菌络：地下森林 — 成就判定 */
(function (root) {
  'use strict';
  var D = root.MushData;
  var E = root.MushEconomy;

  function has(game, id) { return !!(game.meta.achievements && game.meta.achievements[id]); }
  function count(o) { return o ? Object.keys(o).length : 0; }
  function anyLevel20(run) {
    for (var s = 0; s < 5; s++) {
      for (var n = 0; n < 7; n++) {
        if (run.strata[s].nodes[n].facilityId && run.strata[s].nodes[n].level >= 20) return true;
      }
    }
    return false;
  }
  function fullStrata(run) {
    var c = 0;
    for (var s = 0; s < 5; s++) if (run.strata[s].unlocked && E.coverage(run, s) >= 0.999) c++;
    return c;
  }
  function consecutiveDays(days) {
    if (!days || days.length < 7) return false;
    var stamps = [];
    for (var i = 0; i < days.length; i++) {
      var parts = String(days[i]).split('-');
      if (parts.length !== 3) continue;
      var t = Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      if (isFinite(t)) stamps.push(t / 86400000);
    }
    stamps = stamps.filter(function (v, idx) { return stamps.indexOf(v) === idx; }).sort(function (a, b) { return a - b; });
    var run = 1;
    for (var j = 1; j < stamps.length; j++) {
      if (stamps[j] === stamps[j - 1] + 1) run++;
      else run = 1;
      if (run >= 7) return true;
    }
    return false;
  }

  var checks = {
    first_breath: function (g) { return !!g.run.flags.tutorialDone; },
    first_root: function (g) { return (g.run.stats.facilitiesBuilt || 0) >= 1; },
    sweet: function (g) { return (g.meta.stats.totalSugar || 0) >= 1000; },
    litter_full: function (g) { return E.coverage(g.run, 0) >= 0.999; },
    first_phosphate: function (g) { return (g.meta.stats.totalPhosphate || 0) > 0 || (g.run.resources.phosphate || 0) > 0; },
    first_spore: function (g) { return (g.meta.stats.totalSpore || 0) > 0 || (g.run.resources.spore || 0) > 0; },
    first_season: function (g) { return (g.meta.stats.seasonsCompleted || 0) >= 1; },
    world_root: function (g) { return !!(g.run.strata[4] && g.run.strata[4].unlocked); },
    mother_awake: function (g) { return (g.meta.stats.clears || 0) >= 1; },
    small_network: function (g) { return (g.run.stats.facilitiesBuilt || 0) >= 15; },
    facility_encyclopedia: function (g) {
      var t = g.meta.stats.facilityTypesEver || {};
      for (var i = 0; i < D.FACILITY_ORDER.length; i++) if (!t[D.FACILITY_ORDER[i]]) return false;
      return true;
    },
    sugar_flood: function (g) { return (g.meta.stats.peakSugarRate || 0) >= 1e8; },
    spore_cloud: function (g) { return (g.run.stats.seasonSpores || 0) >= 1e6; },
    contract_collector: function (g) { return (g.run.contracts || []).length >= 6; },
    gene_scholar: function (g) { return count(g.meta.genes) >= 10; },
    codex_half: function (g) { return count(g.meta.codex) >= 22; },
    offline_harvest: function (g) { return (g.meta.stats.offlineSugarMax || 0) >= 1e10; },
    automated_life: function (g) { return !!g.run.upgrades.autoBuy; },
    facility_master: function (g) { return anyLevel20(g.run); },
    minimal_network: function (g) {
      if (!g.run.cleared) return false;
      var types = Object.keys(g.run.stats.facilityTypes || {}).filter(function (id) { return id !== 'altar'; });
      return types.length <= 4;
    },
    no_contract: function (g) { return !!g.run.cleared && (g.meta.stats.contractsChosenTotal || 0) === 0; },
    ten_days: function (g) { return !!g.run.cleared && (g.meta.stats.lastClearDays || 99) <= 10; },
    gene_burst: function (g) { return (g.run.stats.geneGained || 0) >= 60; },
    perfect_pulse: function (g) { return (g.meta.stats.ritualPerfects || 0) >= 1; },
    no_resign: function (g) { return !!g.run.cleared && (g.meta.stats.resignsTotal || 0) === 0; },
    two_seasons: function (g) { return !!g.run.cleared && (g.run.season || 1) <= 2; },
    offline_master: function (g) { return (g.meta.stats.offlineMaxSeconds || 0) >= D.OFFLINE_CAP_SECONDS - 60; },
    double_full: function (g) { return fullStrata(g.run) >= 2; },
    night_visit: function (g) { return !!g.meta.flags.nightVisit; },
    firefly_date: function (g) { return (g.meta.flags.fireflyClicks || 0) >= 10; },
    name_mother: function (g) { return !!g.meta.flags.motherRenamed; },
    save_traveler: function (g) { return !!g.meta.flags.exported; },
    whisper_collector: function (g) { return count(g.meta.flags.whispersRead) >= 8; },
    seven_days: function (g) { return consecutiveDays(g.meta.stats.daysPlayed); },
    after_credits: function (g) { return (g.meta.flags.creditsTime || 0) >= 10; },
    mushroom_hat: function (g) { return !!(g.meta.flags.hat || g.run.flags.hat); }
  };

  function check(game) {
    var now = Date.now();
    if (game._lastAchCheck && now - game._lastAchCheck < 400) return [];
    game._lastAchCheck = now;
    var unlocked = [];
    for (var i = 0; i < D.ACHIEVEMENTS.length; i++) {
      var a = D.ACHIEVEMENTS[i];
      if (has(game, a.id)) continue;
      var fn = checks[a.id];
      if (!fn) continue;
      var ok = false;
      try { ok = fn(game); } catch (e) { console.warn('achievement check failed', a.id, e); }
      if (ok) {
        game.meta.achievements[a.id] = { at: now };
        unlocked.push(a);
        if (game.toast) game.toast('成就解锁：' + a.name, 'achievement');
        if (game.emit) game.emit('achievement', a);
      }
    }
    if (unlocked.length && game.save) game.save(false);
    return unlocked;
  }

  function progress(game) {
    var total = D.ACHIEVEMENTS.length;
    return { unlocked: count(game.meta.achievements), total: total };
  }

  root.MushAchievements = { check: check, progress: progress, checks: checks };
})(typeof globalThis !== 'undefined' ? globalThis : this);
