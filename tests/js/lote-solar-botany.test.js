const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Diorama = require('../../assets/js/lote-3d-diorama.js');
const Lote = require('../../assets/js/lote-manager.js');
const plants = Lote.splitUnifiedLoteRecords(Lote.parseCSV(fs.readFileSync(path.join(__dirname, '../../_data/lote.csv'), 'utf8'))).plants;

test('Paraíso summer has a near-zenith noon sun and longer daylight than winter', () => {
  const summer = Diorama.computeSunState(12, '2026-12-21');
  const winter = Diorama.computeSunState(12, '2026-06-21');
  const summerNoon = Diorama.computeSunState(summer.solarNoonHour, summer.date);
  const winterNoon = Diorama.computeSunState(winter.solarNoonHour, winter.date);
  assert.ok(Math.abs(summerNoon.elevationDeg - 86.8) < 0.5);
  assert.ok(Math.abs(winterNoon.elevationDeg - 39.9) < 0.5);
  assert.ok(summer.dayLengthHours > 13.7 && summer.dayLengthHours < 14);
  assert.ok(winter.dayLengthHours > 10.3 && winter.dayLengthHours < 10.6);
  assert.ok(summer.sunriseHour < winter.sunriseHour);
  assert.ok(summer.sunsetHour > winter.sunsetHour);
  assert.ok(summer.solarNoonHour > 12.5 && summer.solarNoonHour < 12.7, 'UTC−3 civil noon differs from solar noon at −53.65° longitude');
  assert.ok(summerNoon.azimuthDeg < 0.01 || summerNoon.azimuthDeg > 359.99);
});

test('Sunrise bearings and map-space vectors follow the actual rotated survey', () => {
  for (const [date, southeast] of [['2026-12-21', true], ['2026-06-21', false]]) {
    const state = Diorama.computeSunState(12, date);
    const rise = Diorama.computeSunState(state.sunriseHour, date);
    assert.ok(Math.abs(rise.elevationDeg + 0.833) < 0.001);
    assert.equal(rise.azimuthDeg > 90, southeast, 'Summer sunrise is southeast; winter sunrise northeast');
    const noon = Diorama.computeSunState(state.solarNoonHour, date);
    const rotation = Diorama.PARAISO_GEO_PIN.mapRotationDeg * Math.PI / 180;
    const horizontal = Math.cos(noon.elevationDeg * Math.PI / 180);
    assert.ok(Math.abs(noon.dir[0] - horizontal * Math.sin(rotation)) < 1e-8);
    assert.ok(Math.abs(noon.dir[2] + horizontal * Math.cos(rotation)) < 1e-8);
  }
});

test('Midnight, leap days, invalid dates and all four seasonal paths stay finite', () => {
  const midnight = Diorama.computeSunState(0, '2026-06-21');
  assert.equal(midnight.hour, 0);
  assert.equal(midnight.isNight, true);
  assert.ok(midnight.elevationDeg < 0);
  assert.deepEqual(midnight.sunColor, [0, 0, 0], 'No direct sunlight below the horizon');
  assert.equal(Diorama.computeSunState(12, '2024-02-29').date, '2024-02-29');
  assert.equal(Diorama.computeSunState(12, '2026-02-30').date, '2026-12-21');
  assert.equal(Diorama.computeSunState(NaN, 'invalid').hour, 15.5);
  for (const date of ['2026-03-20', '2026-06-21', '2026-09-22', '2026-12-21']) {
    for (let hour = 0; hour <= 24; hour += 0.5) {
      const sun = Diorama.computeSunState(hour, date);
      assert.ok(Math.abs(Math.hypot(...sun.dir) - 1) < 1e-10);
      assert.ok(sun.dir.every(Number.isFinite));
      assert.ok(sun.nightBlend >= 0 && sun.nightBlend <= 1);
    }
  }
});

test('Deciduous figs, peaches and vines lose winter foliage while citrus and palms remain evergreen', () => {
  for (const id of ['figo-roxo', 'pessego-amarelo', 'uva-1-isabel']) {
    const plant = plants.find(p => p.id === id);
    assert.ok(plant, `Fixture ${id} exists in the actual inventory`);
    assert.equal(Diorama.computePlantSeasonState(plant, '2026-06-21').leafFraction, 0);
    assert.equal(Diorama.computePlantSeasonState(plant, '2026-12-21').leafFraction, 1);
    assert.equal(Diorama.computePlantSeasonState(plant, '2026-06-21').fruitAllowed, false);
  }
  for (const plant of plants.filter(p => ['citricas', 'palmeiras'].includes(p.categoria_id))) {
    assert.equal(Diorama.computePlantSeasonState(plant, '2026-06-21').leafFraction, 1);
  }
  const sakura = plants.find(p => /sakura/.test(p.id));
  assert.equal(Diorama.computePlantSeasonState(sakura, '2026-09-22').flowers, true);
  assert.equal(Diorama.computePlantSeasonState(sakura, '2026-12-21').flowers, false);
});

test('Species details stay lightweight and winter fig meshes expose their branching', () => {
  const settings = { plants: [], biodiversity: [], layerState: { structures: false }, loteManager: Lote, growthYear: 2045, sunHour: 12, solarDate: '2026-12-21', reducedMotion: true };
  const base = Diorama.buildParaisoWorldMeshes(settings);
  for (const id of ['palmeira-azul', 'figo-roxo', 'manga-palmer', 'banana-prata', 'acai']) {
    const original = plants.find(p => p.id === id || p.id.startsWith(id));
    assert.ok(original, `Actual inventory fixture for ${id}`);
    const plant = { ...original, mapa_x: '78', mapa_y: '16', quantidade: '1' };
    const summer = Diorama.buildParaisoWorldMeshes({ ...settings, plants: [plant] });
    const addedVertices = summer.triVertexCount - base.triVertexCount;
    assert.ok(addedVertices > 0 && addedVertices < 3000, `${id} adds ${addedVertices / 3} triangles, within the 1,000 triangle per plant budget`);
    assert.ok(summer.triangles.every(Number.isFinite));
    if (id === 'figo-roxo') {
      const winter = Diorama.buildParaisoWorldMeshes({ ...settings, plants: [plant], solarDate: '2026-06-21' });
      assert.ok(winter.triVertexCount < summer.triVertexCount);
    }
  }
});
