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
  const searchArea = page.slice(page.indexOf('id="map-cmdk-widget"'), page.indexOf('id="map-selection-share-bar"'));
  const opener = searchArea.match(/<button[^>]*id="btn-hud-flora"[^>]*>[\s\S]*?<\/button>/)?.[0];
  assert.ok(opener, 'catalog must be accessible without expanding Layers');
  assert.match(opener, /aria-controls="lote-catalog"/);
  assert.match(opener, /aria-haspopup="dialog"/);
  assert.match(opener, /<svg\b/, 'the flower remains available without the icon font');
  assert.doesNotMatch(opener, /hud-season-icon|data-quick-filter/);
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
