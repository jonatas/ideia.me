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
