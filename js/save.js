/* 菌络：地下森林 — 本地存档、导出与导入 */
(function (root) {
  'use strict';
  var D = root.MushData;
  var KEY = 'mycelia_save_v1';
  var BACKUP = 'mycelia_save_v1_backup';
  var VERSION = 1;

  function storageAvailable() {
    try {
      var k = '__mycelia_test__';
      localStorage.setItem(k, '1');
      localStorage.removeItem(k);
      return true;
    } catch (e) { return false; }
  }

  function finiteDeep(v, depth) {
    depth = depth || 0;
    if (depth > 12) return true;
    if (typeof v === 'number') return isFinite(v) && !isNaN(v);
    if (v && typeof v === 'object') {
      for (var k in v) {
        if (!Object.prototype.hasOwnProperty.call(v, k)) continue;
        if (!finiteDeep(v[k], depth + 1)) return false;
      }
    }
    return true;
  }

  function validate(data) {
    if (!data || typeof data !== 'object') return { ok: false, error: '不是有效的存档对象。' };
    if (!data.meta || !data.run) return { ok: false, error: '存档缺少 meta 或 run。' };
    if (!Array.isArray(data.run.strata) || data.run.strata.length !== 5) return { ok: false, error: '地层数据不完整。' };
    for (var s = 0; s < data.run.strata.length; s++) {
      if (!data.run.strata[s] || !Array.isArray(data.run.strata[s].nodes) || data.run.strata[s].nodes.length !== 7) {
        return { ok: false, error: '节点数据不完整。' };
      }
    }
    if (!data.run.resources) return { ok: false, error: '资源数据缺失。' };
    if (!finiteDeep(data.run.resources)) return { ok: false, error: '资源数值包含非法值。' };
    if (data.meta.stats && !finiteDeep(data.meta.stats)) return { ok: false, error: '统计数值包含非法值。' };
    return { ok: true };
  }

  function load() {
    if (!storageAvailable()) return null;
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { return null; }
    if (!raw) return null;
    try {
      var data = JSON.parse(raw);
      var v = validate(data);
      if (!v.ok) throw new Error(v.error);
      return data;
    } catch (e) {
      try {
        var backup = localStorage.getItem(BACKUP);
        if (backup) {
          var b = JSON.parse(backup);
          if (validate(b).ok) return b;
        }
      } catch (e2) { /* ignore */ }
      return null;
    }
  }

  function save(game) {
    if (!storageAvailable()) return false;
    var now = Date.now();
    var data = {
      version: VERSION,
      meta: game.meta,
      run: game.run,
      lastSavedAt: now
    };
    try {
      var old = localStorage.getItem(KEY);
      if (old) localStorage.setItem(BACKUP, old);
      localStorage.setItem(KEY, JSON.stringify(data));
      game.lastSavedAt = now;
      if (game.meta) game.meta.lastSavedAt = now;
      return true;
    } catch (e) {
      console.warn('save failed', e);
      return false;
    }
  }

  function exportText(game) {
    var data = {
      version: VERSION,
      exportedAt: new Date().toISOString(),
      meta: game.meta,
      run: game.run,
      lastSavedAt: Date.now()
    };
    return JSON.stringify(data, null, 2);
  }

  function download(game) {
    var text = exportText(game);
    var blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var d = new Date();
    var stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '-' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0');
    a.href = url;
    a.download = 'mycelia-save-' + stamp + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    game.meta.flags.exported = true;
    game.checkAchievements();
    game.save(false);
    return text;
  }

  function importText(text) {
    var data;
    try {
      text = String(text || '').replace(/^\uFEFF/, '');
      data = JSON.parse(text);
    } catch (e) { return { ok: false, error: 'JSON 解析失败。' }; }
    var v = validate(data);
    if (!v.ok) return v;
    return { ok: true, data: data };
  }

  function clear() {
    try {
      localStorage.removeItem(KEY);
      localStorage.removeItem(BACKUP);
      return true;
    } catch (e) { return false; }
  }

  root.MushSave = {
    KEY: KEY, BACKUP: BACKUP, VERSION: VERSION,
    load: load, save: save, validate: validate,
    exportText: exportText, download: download, importText: importText,
    clear: clear, storageAvailable: storageAvailable
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
