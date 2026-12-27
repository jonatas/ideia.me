const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const scene = require('../../assets/js/lote-3d-diorama.js');
const lote = require('../../assets/js/lote-manager.js');
const root = path.join(__dirname, '../..');
const rows = lote.parseCSV(fs.readFileSync(path.join(root, '_data/lote.csv'), 'utf8'));
const { plants, biodiversity } = lote.splitUnifiedLoteRecords(rows);
const specimens = biodiversity.filter(r => ['flores','frutos'].includes(r.grupo_id));

test('Every flower and fruit pairs a local photo with finite detail and whole-plant views', () => {
  assert.ok(specimens.length >= 47);
  for (const row of specimens) {
    for (const url of [row.foto_url, row.thumb_url]) {
      assert.match(url, /^\/images\/lote\//);
      assert.ok(fs.existsSync(path.join(root, url)), url);
    }
    for (const whole of [false,true]) {
      const model = scene.buildSpecimenMesh(row, {
        whole, plants, parsePins: lote.parsePlantPins, year: 2026, solarDate: '2026-12-21'
      });
      assert.ok(model.triangles.length && model.triangles.length % 33 === 0, row.id);
      assert.ok(model.triangles.every(Number.isFinite), row.id);
      assert.ok(model.center.every(Number.isFinite) && Number.isFinite(model.yaw), row.id);
      assert.ok(Number.isFinite(model.span) && model.span > 0, row.id);
    }
  }
});

test('Catalog and worker modules have matching offline cache keys', () => {
  const read = file => fs.readFileSync(path.join(root, file), 'utf8');
  const cache = read('lote/service-worker.js');
  const page = read('lote.html');
  for (const key of ['js/lote-nature.js','js/lote-3d-diorama.js','js/lote-catalog.js','css/lote-catalog.css']) {
    const url = page.split('"').find(value => value.startsWith('/assets/' + key + '?v='));
    assert.ok(url && cache.includes("'" + url + "'"), key);
    if (!key.includes('catalog')) assert.ok(read('lote/mesh-worker.js').includes("'" + url + "'"));
  }
});

test('The map has a dedicated catalog opener independent of the seasonal icon and filters', () => {
  const page = fs.readFileSync(path.join(root, 'lote.html'), 'utf8');
  const gearTrayIdx = page.indexOf('id="hud-postgame-gear-tray"');
  const catIdx = page.indexOf('id="btn-hud-catalog"');
  assert.ok(catIdx > 0 && (gearTrayIdx < 0 || catIdx < gearTrayIdx), 'catalog must stay in primary top bar outside collapsed gear tray');
  const opener = page.slice(page.lastIndexOf('<button', catIdx)).match(/^<button[^>]*id="btn-hud-catalog"[^>]*>[\s\S]*?<\/button>/)?.[0];
  assert.ok(opener, 'catalog must be accessible without expanding Layers');
  assert.match(opener, /aria-controls="lote-catalog"/);
  assert.match(opener, /aria-haspopup="dialog"/);
  assert.match(opener, /<svg\b/, 'the book remains available without the icon font');
  assert.match(opener, /aria-label="Catálogo 3D"/);
  assert.doesNotMatch(opener, /hud-season-icon|data-quick-filter|<span/);
  assert.doesNotMatch(page, /id="hud-season-icon"[^>]*bi-flower/);
});

function checkMesh(mesh, id) {
  assert.ok(mesh && mesh.span > 0 && Number.isFinite(mesh.span), id);
  assert.ok(mesh.center.every(Number.isFinite), id);
  assert.ok(mesh.triangles.length && mesh.triangles.length % 33 === 0, id);
  assert.ok(mesh.triangles.every(Number.isFinite), id);
  assert.ok(mesh.lines.length % 14 === 0 && mesh.lines.every(Number.isFinite), id);
}

test('Every structure and named object has an isolated, turntable-ready mesh', () => {
  const read = scene.buildCatalogArchitecture();
  const objects = scene.getStructureTargets().concat(scene.getCatalogParts());
  assert.equal(new Set(objects.map(r => r.id)).size, objects.length);
  for (const item of objects) checkMesh(read(item.id, item.yaw), item.id);
  assert.ok(read('main-house').span < 25, 'exclude the driveway');
  assert.ok(read('deposito-madeira').span < 20, 'exclude the garage wall');
  assert.ok(read('disc-sander').span < 1, 'exclude the supporting post');
  assert.ok(read('digital-piano-88').lines.length);
  assert.equal(read('unknown'), null);
});

test('The catalog renders plants per pin, unplaced plants and living observations at scene scale', () => {
  const options = { plants, parsePins: lote.parsePlantPins, year: 2026, solarDate: '2026-12-20' };
  for (const plant of plants) {
    const count = Math.max(1, lote.parsePlantPins(plant).length);
    for (let pinIndex = 0; pinIndex < count; pinIndex++) {
      checkMesh(scene.buildLivingMesh(plant, { ...options, pinIndex }), plant.id);
    }
  }
  for (const row of biodiversity.filter(r => ['fauna','insetos','fungos'].includes(r.grupo_id))) {
    const mesh = scene.buildLivingMesh(row, options);
    checkMesh(mesh, row.id);
    if (row.grupo_id === 'insetos') assert.ok(mesh.span < .4, row.id);
  }
  assert.equal(scene.buildLivingMesh({ id: 'photo', grupo_id: 'marcenaria' }, options), null);
});

test('Catalog indexes every category, model and map pin without assigning geometry to photo beacons', () => {
  const { catalogIndex } = require('../../assets/js/lote-catalog.js');
  const nature = require('../../assets/js/lote-nature.js');
  const { items, groups } = catalogIndex({
    scene: () => ({ plants, transforms: { 'main-house': { dx: 2, dz: -1 } } }),
    records: () => biodiversity, categories: {},
    structurePhotos: { 'main-house': ['construcao-casa-aframe-fachada'] }
  }, scene, lote, nature);
  const lookup = id => items.find(item => item.id === id);
  assert.equal(items.length, [...groups.values()].reduce((n, group) => n + group.count, 0));
  for (const group of lote.BIODIVERSITY_GROUPS) {
    assert.equal(groups.get(group.id).count, biodiversity.filter(row => row.grupo_id === group.id).length);
  }
  for (const plant of plants) {
    const pins = lote.parsePlantPins(plant);
    const entries = items.filter(item => item.id === plant.id);
    assert.equal(entries.length, pins.length || 1);
    assert.ok(entries.every(item => item.hasModel));
    if (!pins.length) assert.equal(entries[0].point, null);
    else assert.deepEqual(entries.map(item => item.point), pins);
  }
  for (const object of scene.getStructureTargets().concat(scene.getCatalogParts())) {
    assert.equal(lookup(object.id).model.id, object.id);
  }
  assert.equal(lookup('construcao-casa-aframe-fachada').model.id, 'main-house');
  assert.equal(lookup('main-house').photo.id, 'construcao-casa-aframe-fachada');
  assert.equal(lookup('digital-piano-88').point.x, lookup('main-house').model.x + 2);
  assert.equal(lookup('digital-piano-88').point.y, lookup('main-house').model.z - 1);
  assert.ok(lookup('atelie').search.includes('atelie'));
  assert.equal(lookup('horta-beterraba-domo').hasModel, false);
  assert.equal(lookup('horta-babosa-aloe').living.id, 'babosa-2022');
  assert.equal(lookup('fauna-tucano-bico-verde').living.id, 'fauna-tucano-bico-verde');
  assert.equal(lookup('lagarta-do-limoeiro').living.id, 'lagarta-do-limoeiro');
});

test('Catalog exposes category samples as a keyboard toolbar above the results', () => {
  const dialog = fs.readFileSync(path.join(root, '_includes/lote-catalog.html'), 'utf8');
  assert.doesNotMatch(dialog, /<select\b|role="combobox"/);
  assert.match(dialog, /id="lc-group" role="toolbar"/);
  assert.ok(dialog.indexOf('id="lc-group"') < dialog.indexOf('id="lc-list"'));
  for (const id of ['prev', 'next']) {
    assert.match(dialog, new RegExp('id="lc-' + id + '" aria-label="[^"]+" aria-controls="lc-group"'));
  }
});

test('The timeline uses individual planting dates and only follows a host in whole-plant view', () => {
  const { catalogIndex, plantTimeline } = require('../../assets/js/lote-catalog.js');
  const state = { plants, year: 2026, solarDate: '2022-04-21' };
  const { items } = catalogIndex({
    scene: () => state, records: () => biodiversity, categories: {}
  }, scene, lote, require('../../assets/js/lote-nature.js'));
  const timeline = (item, whole = false) => plantTimeline(item, whole, state, scene, lote);
  const cherries = items.filter(item => item.id === 'cereja-do-rio-grande');
  assert.equal(timeline(cherries[0]).value, 2026 * 12 + 3);
  assert.equal(timeline(cherries[1]).value, 2026 * 12 + 10);
  assert.equal(timeline(cherries[1]).start, 2026 * 12 + 10);
  assert.equal(timeline(items.find(item => item.id === 'lagarta-do-limoeiro')), null);
  assert.equal(timeline(items.find(item => item.id === 'main-house')), null);
  const detail = items.find(item => item.detail && item.host);
  assert.equal(timeline(detail), null);
  assert.equal(timeline(detail, true).plant, detail.host);
  assert.equal(timeline({ ...detail, host: cherries[0].row, point: cherries[1].point }, true).pinIndex, 1);
});

test('A catalog month changes both plant dimensions and Southern Hemisphere foliage without changing the map', () => {
  const { plantTimeline, plantSample } = require('../../assets/js/lote-catalog.js');
  const state = Object.freeze({ plants, year: 2026, solarDate: '2026-12-21' });
  const timeline = id => plantTimeline({ living: plants.find(p => p.id === id) }, false, state, scene, lote);
  const sample = (t, value) => plantSample(t, value, state, scene, lote);
  const plum = timeline('ameixa-santa-rosa');
  const seedling = sample(plum, plum.start);
  const summer = sample(plum, plum.value);
  const winter = sample(plum, plum.value - 5);
  assert.equal(seedling.growth.ageMonths, 0);
  assert.equal(summer.growth.ageMonths, 51);
  assert.equal(summer.season.leafFraction, 1);
  assert.ok(sample(plum, plum.value - 8).season.autumnTint > 0);
  assert.equal(winter.season.leafFraction, 0);
  assert.ok(winter.triangles.length < summer.triangles.length);
  assert.equal(winter.season.flowers, true);
  assert.ok(sample(plum, plum.value - 3).season.leafFraction > 0);
  assert.ok(seedling.span < summer.span && summer.span < sample(plum, plum.end).span);
  const citrus = timeline('tangerina-ponkan');
  assert.equal(sample(citrus, citrus.value - 5).season.leafFraction, 1);
  const survey = sample(citrus, citrus.value).growth;
  assert.equal(survey.heightM, 2.6);
  assert.equal(survey.crownDiameterM, 1.2);
  assert.equal(survey.heightM, survey.measuredHeightM);
  assert.equal(survey.crownDiameterM, survey.measuredCrownDiameterM);
});

test('The height ruler follows the trunk at the surveyed ground level through zoom, tilt and rotation', () => {
  const { heightScale } = require('../../assets/js/lote-catalog.js');
  const pine = plants.find(p => p.id === 'pinheiro-do-parana');
  const opts = { plants, parsePins: lote.parsePlantPins, year: 2040, month: 5, solarDate: '2040-05-21' };
  const mesh = scene.buildLivingMesh(pine, opts);
  const { root, growth } = mesh;
  const pin = lote.parsePlantPins(pine)[0];
  assert.deepEqual(root, [pin.x, scene.computeTerrainElevation(pin.x, pin.y), pin.y]);
  const center = [root[0] + .3, root[1] + growth.heightM / 2, root[2] - .2];
  for (const tilt of [0, .25, -.9]) {
    for (const zoom of [1, 2, 8]) {
      for (const yaw of [0, .8, Math.PI]) {
        const eye = [center[0] + 50 * Math.cos(tilt) * Math.sin(yaw),
          center[1] + 50 * Math.sin(tilt), center[2] + 50 * Math.cos(tilt) * Math.cos(yaw)];
        const view = scene.mat4LookAt(eye, center, [0, 1, 0]);
        const ortho = scene.mat4Ortho(-20/zoom, 20/zoom, -10/zoom, 10/zoom, .001, 100);
        const matrix = scene.mat4Multiply(ortho, view);
        const axis = heightScale(root, growth.heightM, matrix, 400, 200, scene);
        const pixels = 10 * zoom * Math.cos(tilt);
        assert.ok(Math.abs(axis.zero - axis.tip - growth.heightM * pixels) < .001);
        assert.ok(axis.marker >= 14 && axis.marker <= 186);
        assert.ok(axis.ticks.length >= 2);
        for (const tick of axis.ticks) {
          assert.ok(tick.top >= 8 && tick.top <= 192);
          assert.ok(Math.abs(tick.top - axis.marker) >= 21);
          assert.ok(Math.abs(axis.zero - Number(tick.label.replace(',', '.')) * pixels - tick.top) < .01);
        }
      }
    }
  }
});

test('Ruler labels use centimetres for seedlings and stay legible in a fixed adult frame', () => {
  const { heightScale } = require('../../assets/js/lote-catalog.js');
  const camera = scene.mat4Ortho(-1, 1, -1, 1, .001, 100);
  const small = heightScale([0, -.8, -1], .2, camera, 400, 400, scene);
  assert.equal(small.ticks[0].label, '0');
  assert.equal(small.ticks[1].label, '40'); // 20 cm is occupied by the tip badge.
  const fixed = heightScale([0, -.8, -1], .2, scene.mat4Ortho(-10,10,-10,10,.001,100), 200, 200, scene);
  assert.ok(fixed.zero - fixed.marker >= 22);
  assert.ok(fixed.ticks.slice(1).every(tick => tick.label.endsWith(' m')));
  assert.equal(heightScale([0, -2, -1], .2, camera, 400, 400, scene), null);
});
