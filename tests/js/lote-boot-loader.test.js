const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Boot = require('../../assets/js/lote-boot-loader.js');

const ROOT = path.resolve(__dirname, '../..');

test('BOOT_STAGES & MOTION_LESSONS cover parallel boot pipeline and all core motion mechanics in PT & EN', () => {
  assert.deepEqual(Boot.BOOT_STAGES.map((s) => s.id), ['data', 'scripts', 'webgl', 'world', 'ready']);
  const totalWeight = Boot.BOOT_STAGES.reduce((acc, s) => acc + s.weight, 0);
  assert.equal(totalWeight, 100);
  for (const st of Boot.BOOT_STAGES) {
    assert.ok(st.label.pt && st.label.en && st.detail.pt && st.detail.en);
  }

  assert.equal(Boot.MOTION_LESSONS.length, 5);
  assert.deepEqual(
    Boot.MOTION_LESSONS.map((l) => l.id),
    ['walk-run', 'jump-cape', 'interact-hatch', 'camera-diorama', 'water-salto']
  );
  for (const lesson of Boot.MOTION_LESSONS) {
    assert.ok(lesson.badge.pt && lesson.badge.en);
    assert.ok(lesson.title.pt && lesson.title.en);
    assert.ok(lesson.desc.pt && lesson.desc.en);
    assert.ok(lesson.tip.pt && lesson.tip.en);
    assert.ok((Array.isArray(lesson.keys) && lesson.keys.length >= 2) || (lesson.keys && lesson.keys.pt.length >= 2 && lesson.keys.en.length >= 2));
  }
});

test('Boot stage state machine computes monotonic progress and isolates errors cleanly', () => {
  const st = Boot.createBootState();
  assert.equal(Boot.computeBootProgress(st), 0);

  Boot.markBootStage(st, 'scripts', 'done', { ms: 42 });
  assert.equal(Boot.computeBootProgress(st), 25);
  assert.equal(st.stages.scripts.ms, 42);

  Boot.markBootStage(st, 'data', 'done', { ms: 10 });
  Boot.markBootStage(st, 'webgl', 'active');
  assert.equal(Boot.computeBootProgress(st), 49);

  Boot.markBootStage(st, 'webgl', 'done', { ms: 18 });
  Boot.markBootStage(st, 'world', 'done', { ms: 260 });
  Boot.markBootStage(st, 'ready', 'done');
  assert.equal(Boot.computeBootProgress(st), 100);
  assert.ok(st.readyAt > 0);
  assert.equal(st.failed, false);

  Boot.markBootStage(st, 'world', 'error', { note: 'timeout' });
  assert.equal(st.failed, true);
});

test('shouldShowBootOnLoad activates for 3D/walk/game/intro routes and honors nointro', () => {
  assert.equal(Boot.shouldShowBootOnLoad(''), false);
  assert.equal(Boot.shouldShowBootOnLoad('?view=walk'), true);
  assert.equal(Boot.shouldShowBootOnLoad('?view=diorama'), true);
  assert.equal(Boot.shouldShowBootOnLoad('?view=game'), true);
  assert.equal(Boot.shouldShowBootOnLoad('?game=1'), true);
  assert.equal(Boot.shouldShowBootOnLoad('?intro=1'), true);
  assert.equal(Boot.shouldShowBootOnLoad('?view=walk&nointro=1'), false);
});

test('runParallelTasks runs tasks concurrently, isolates rejections, and enforces per-task timeout', async () => {
  const started = [];
  const results = await Boot.runParallelTasks([
    { id: 'fast', run: () => { started.push('fast'); return Promise.resolve(1); } },
    { id: 'fail', run: () => { started.push('fail'); return Promise.reject(new Error('boom')); } },
    { id: 'slow', run: () => { started.push('slow'); return new Promise((r) => setTimeout(() => r(2), 400)); } }
  ], { timeoutMs: 80 });

  assert.deepEqual(started, ['fast', 'fail', 'slow']);
  assert.equal(results[0].status, 'fulfilled');
  assert.equal(results[0].value.value, 1);
  assert.equal(results[1].status, 'rejected');
  assert.match(results[1].reason.error, /boom/);
  assert.equal(results[2].status, 'rejected');
  assert.match(results[2].reason.error, /timeout:slow/);
});

test('Boot loader enforces zero innerHTML, native <progress> compliance, deferred parallel scripts, fetchpriority budget, and SW cache registration', () => {
  const js = fs.readFileSync(path.join(ROOT, 'assets/js/lote-boot-loader.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'assets/css/lote-boot-loader.css'), 'utf8');
  const html = fs.readFileSync(path.join(ROOT, 'lote.html'), 'utf8');
  const sw = fs.readFileSync(path.join(ROOT, 'lote/service-worker.js'), 'utf8');
  const diorama = fs.readFileSync(path.join(ROOT, 'assets/js/lote-3d-diorama.js'), 'utf8');

  assert.ok(!/\.innerHTML\b/.test(js), 'Boot loader must never use innerHTML');
  assert.ok(js.includes("createEl('progress'"), 'Boot loader must use native <progress> element');
  assert.ok(js.includes("role: 'status'") && js.includes("'aria-live': 'polite'"), 'Boot loader must announce progress politely');

  const cssNoComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(cssNoComments.includes('appearance: none;'));
  assert.ok(cssNoComments.includes('overflow: clip;'));
  assert.ok(!cssNoComments.includes('border-radius: inherit'));
  assert.ok(!/::-webkit-progress-value\s*,\s*.*::-moz-progress-bar/.test(cssNoComments), 'Vendor progress pseudo-elements must not be grouped');
  assert.ok(css.includes('--progress-bar-indeterminate-animation-duration: 10s;'), 'Reduced motion should slow indeterminate animation rather than stop it');

  assert.ok(html.includes('/assets/css/lote-boot-loader.css?v=3'));
  assert.ok(html.includes('/assets/js/lote-boot-loader.js?v=3'));
  assert.ok(html.includes('id="lote-boot-overlay"'));
  assert.ok(html.includes('<script defer fetchpriority="high" src="/assets/js/lote-3d-diorama.js?v='));
  assert.ok(html.includes('<script defer fetchpriority="high" src="/assets/js/lote-game.js?v='));
  assert.ok(html.includes('<script defer src="/assets/js/lote-wildlife.js?v='));
  const highMatches = html.match(/fetchpriority="high"/g) || [];
  assert.ok(highMatches.length <= 2, `Expected at most 2 fetchpriority="high" scripts, got ${highMatches.length}`);

  assert.ok(sw.includes("'/assets/css/lote-boot-loader.css?v=3'"));
  assert.ok(sw.includes("'/assets/js/lote-boot-loader.js?v=3'"));
  assert.ok(diorama.includes('var onWorldReady = options.onWorldReady || function () {};'));
  assert.ok(diorama.includes('onWorldReady({'));
});
