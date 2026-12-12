/* 菌络：地下森林 — 隐藏开发者入口
 * 正常界面不显示入口。依次按 ↑ ↑ ↓ ↓ ← → ← → B A 解锁。
 */
(function (root) {
  'use strict';
  var seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var pos = 0;
  var active = false;
  var game = null, ui = null;

  function panel() {
    var old = document.getElementById('dev-panel');
    if (old) old.remove();
    var el = document.createElement('div');
    el.id = 'dev-panel';
    el.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:500;border:2px solid #9ff0c4;background:#0b0d0a;color:#9ff0c4;padding:8px;font:11px Consolas,monospace;box-shadow:4px 4px 0 #000;max-width:520px';
    el.innerHTML = '<div style="display:flex;justify-content:space-between;gap:12px;margin-bottom:6px"><b>DEV · 菌络</b><button id="dev-close" style="background:#1a1410;color:#f0e6d2;border:1px solid #4a3524">×</button></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px">' +
      '<button data-d="scale1">×1</button><button data-d="scale10">×10</button><button data-d="scale100">×100</button><button data-d="scale1000">×1000</button>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px">' +
      '<button data-d="res6">资源+1e6</button><button data-d="res9">资源+1e9</button><button data-d="res12">资源+1e12</button><button data-d="genes">基因+50</button>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px">' +
      '<button data-d="unlock">解锁全层</button><button data-d="offline">模拟离线8h</button><button data-d="clear">直接通关</button><button data-d="prestige">强制孢子季</button>' +
      '</div>' +
      '<div id="dev-info" style="color:#8b7c68;line-height:1.5"></div>';
    document.body.appendChild(el);
    var buttons = el.querySelectorAll('button[data-d]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener('click', function () {
        var d = this.dataset.d;
        if (d === 'scale1') game.timeScale = 1;
        if (d === 'scale10') game.timeScale = 10;
        if (d === 'scale100') game.timeScale = 100;
        if (d === 'scale1000') game.timeScale = 1000;
        if (d === 'res6') game.devAddResources(1e6);
        if (d === 'res9') game.devAddResources(1e9);
        if (d === 'res12') game.devAddResources(1e12);
        if (d === 'genes') { game.meta.genePoints += 50; game.toast('DEV：基因点 +50', 'info'); }
        if (d === 'unlock') game.devUnlockAll();
        if (d === 'offline') {
          var r = game.settleOffline(8 * 3600);
          if (r && ui) ui.showOffline(r);
        }
        if (d === 'clear') game.devForceClear();
        if (d === 'prestige') {
          // 补足条件并触发孢子季，便于测试第二季
          game.run.strata[2].unlocked = true;
          game.run.resources.spore = Math.max(game.run.resources.spore, 1e6);
          game.run.motherBed = true;
          game.toast('DEV：已设置孢子季条件，打开孢子季面板。', 'info');
          if (ui) ui.openPrestige();
        }
        updateInfo();
      });
    }
    el.querySelector('#dev-close').onclick = function () { el.remove(); };
    updateInfo();
    function updateInfo() {
      var info = document.getElementById('dev-info');
      if (!info) return;
      var rates = game.getRates();
      info.textContent = 'timeScale=' + game.timeScale + ' | 季' + game.run.season + ' | 层' + (root.MushEconomy.highestUnlocked(game.run) + 1) +
        ' | 糖/s ' + root.MushEconomy.formatNumber(rates.total.sugar) + ' | 孢子/s ' + root.MushEconomy.formatNumber(rates.total.spore);
    }
  }

  function init(g, u) {
    game = g; ui = u;
    document.addEventListener('keydown', function (e) {
      if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
      var key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === seq[pos]) {
        pos++;
        if (pos >= seq.length) {
          pos = 0;
          active = !active;
          if (active) panel();
          else { var p = document.getElementById('dev-panel'); if (p) p.remove(); }
        }
      } else {
        pos = (key === seq[0]) ? 1 : 0;
      }
    });
    root.__MYCELIA_DEV__ = {
      on: function () { active = true; panel(); },
      off: function () { active = false; var p = document.getElementById('dev-panel'); if (p) p.remove(); },
      game: function () { return game; }
    };
  }

  root.MushDebug = { init: init };
})(typeof globalThis !== 'undefined' ? globalThis : this);
