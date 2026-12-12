/* 菌络：地下森林 — 启动与主循环 */
(function (root) {
  'use strict';
  var D = root.MushData;

  function boot() {
    var canvas = document.getElementById('scene');
    var saved = null;
    try { saved = root.MushSave.load(); } catch (e) { saved = null; }

    var game = new root.MushGame.Game(saved);
    var renderer = new root.MushRenderer.Renderer(canvas, game);
    var ui = new root.MushUI.UI(game, renderer);

    root.game = game;
    root.ui = ui;
    root.renderer = renderer;
    root.MushDebug.init(game, ui);

    var fxLevel = (game.meta.settings && game.meta.settings.fxLevel) || 'high';
    if (fxLevel !== 'high' && fxLevel !== 'low' && fxLevel !== 'off') fxLevel = 'high';
    document.body.dataset.fx = fxLevel;
    if (renderer.setFxLevel) renderer.setFxLevel(fxLevel, !!game.meta.settings.reducedMotion);

    var title = document.getElementById('title-screen');
    var startBtn = document.getElementById('btn-start');
    var clearLink = document.getElementById('btn-title-clear');
    if (saved) {
      startBtn.textContent = '继续生长';
      if (clearLink) clearLink.classList.remove('hidden');
    } else {
      startBtn.textContent = '开始生长';
      if (clearLink) clearLink.classList.add('hidden');
    }
    document.body.classList.toggle('reduced-motion', !!game.meta.settings.reducedMotion);
    if (root.MushAudio) root.MushAudio.setEnabled(!!game.meta.settings.sound);
    if (game.offlineReport) ui.pendingOffline = game.offlineReport;

    // 画面先绘制在标题后面，避免标题关闭时闪黑
    renderer.resize();
    renderer.draw(performance.now());

    var playing = false;
    var last = performance.now();
    var lastFast = 0;
    var lastDraw = 0;
    var lastAutoSave = 0;

    function startPlaying() {
      if (playing) return;
      playing = true;
      game.lastTickAt = Date.now();
      last = performance.now();
      lastAutoSave = performance.now();
      if (renderer.setPaused) renderer.setPaused(false);
      game.save(false);
      ui.markDirty();
      ui.updateFast();
    }

    startBtn.addEventListener('click', function () {
      // UI.startGame 会隐藏标题、打开首次教学；之后再开始 tick
      ui.startGame();
      startPlaying();
    });

    window.addEventListener('resize', function () {
      renderer.resize();
      renderer.draw(performance.now());
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (renderer.setPaused) renderer.setPaused(true);
        if (playing && !window.__NO_SAVE__) game.save(false);
        return;
      }
      if (renderer.setPaused) renderer.setPaused(false);
      if (!playing) return;
      var elapsed = (Date.now() - game.lastTickAt) / 1000;
      if (elapsed > 60) {
        var report = game.settleOffline(elapsed);
        if (report) ui.showOffline(report);
      } else if (elapsed > 0) {
        game.tick(elapsed);
      }
      last = performance.now();
      game.lastTickAt = Date.now();
    });

    window.addEventListener('beforeunload', function () {
      if (playing && !window.__NO_SAVE__) game.save(false);
    });

    var lastAch = 0;
    game.on('purchase', function (p) {
      if (root.MushAudio) root.MushAudio.play(p && p.type === 'upgrade' ? 'ok' : 'ok');
    });
    game.on('achievement', function () {
      if (root.MushAudio) root.MushAudio.play('achievement');
    });
    game.on('unlock', function () { if (root.MushAudio) root.MushAudio.play('unlock'); });
    game.on('pulse', function () { if (root.MushAudio) root.MushAudio.play('pulse'); });
    game.on('clear', function () { if (root.MushAudio) root.MushAudio.play('clear'); });

    function frame(now) {
      requestAnimationFrame(frame);
      if (!playing) {
        if (now - lastDraw > 120) { renderer.draw(now); lastDraw = now; }
        return;
      }
      var realDt = Math.min(1, (now - last) / 1000);
      last = now;
      if (!document.hidden) {
        var dt = realDt * (game.timeScale || 1);
        if (dt > 0) {
          // 大倍率时拆成多个小步，避免成就/自动化的时间跳跃过大
          var steps = Math.min(60, Math.ceil(dt / 0.5));
          var step = dt / steps;
          for (var i = 0; i < steps; i++) game.tick(step);
        }
        game.lastTickAt = Date.now();
      }
      if (now - lastFast > 100) {
        ui.updateFast();
        lastFast = now;
      }
      var fxNow = renderer.fxLevel || 'high';
      var drawGap = fxNow === 'high' ? 33 : (fxNow === 'low' ? 80 : 120);
      if (renderer.reducedMotion) drawGap = Math.max(drawGap, 120);
      if (now - lastDraw > drawGap) {
        renderer.draw(now);
        lastDraw = now;
      }
      if (game.meta.settings.autoSave !== false && now - lastAutoSave > 30000) {
        game.save(false);
        lastAutoSave = now;
        ui.updateSaveStatus();
      }
      if (now - lastAch > 1200) {
        game.checkAchievements();
        lastAch = now;
      }
    }
    requestAnimationFrame(frame);

    // 页面已加载完成
    setTimeout(function () {
      var bootMsg = document.getElementById('boot-msg');
      if (bootMsg) bootMsg.textContent = '';
    }, 100);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(typeof globalThis !== 'undefined' ? globalThis : this);
