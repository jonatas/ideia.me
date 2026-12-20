const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const nature = require('../../assets/js/lote-nature.js');
const scene = require('../../assets/js/lote-3d-diorama.js');
const lote = require('../../assets/js/lote-manager.js');
const rows = lote.parseCSV(fs.readFileSync(path.join(__dirname, '../../_data/lote.csv'), 'utf8'));
const { plants, biodiversity } = lote.splitUnifiedLoteRecords(rows);
const fruits = biodiversity.filter(b => b.grupo_id === 'frutos');

test('Photographed fruit geometry retains realistic dimensions and distinct profiles', () => {
  assert.ok(fruits.length >= 24);
  const profiles = new Set();
  for (const { id } of fruits) {
    const size = nature.fruitDiameter(id);
    assert.ok(size > 0.015 && size <= 0.41, id);
    profiles.add(size);
    const mesh = scene.buildSpecimenMesh({ id, grupo_id: 'frutos' }, { whole: false });
    assert.ok(mesh.triangles.length / 33 > 50, id);
    assert.ok(mesh.triangles.every(Number.isFinite), id);
  }
  assert.ok(profiles.size >= 16);
  assert.ok(nature.fruitDiameter('fruto-kinkan') < nature.fruitDiameter('fruto-laranja-bahia'));
  assert.ok(nature.fruitDiameter('fruto-uva-niagara-rosada') < 0.03);
  assert.equal(nature.fruitDiameter('fruto-inga-cipo-vagem'), 0.4);
});

test('Walk targets follow branch attachments and the centre of each freestanding fruit', () => {
  const world = scene.buildParaisoWorldMeshes({ loteManager: lote, plants, biodiversity: fruits,
    growthYear: 2026, solarDate: '2026-12-21', layerState: { structures: false } });
  for (const fruit of fruits) {
    const target = world.pickTargets.find(t => t.id === fruit.id);
    assert.ok(target && Number.isFinite(target.bodyY), fruit.id);
    if (target.attachedPlantId) {
      assert.equal(target.attachedPlantId, fruit.planta_id);
      assert.ok(Number.isFinite(target.approach));
    } else {
      assert.ok(Math.abs(target.bodyY - target.baseY - nature.fruitHeight(fruit.id)) < 1e-6);
    }
  }
});
