const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nature = require('../../assets/js/lote-nature.js');
const Diorama = require('../../assets/js/lote-3d-diorama.js');
const Lote = require('../../assets/js/lote-manager.js');

const { plants, biodiversity } = Lote.splitUnifiedLoteRecords(Lote.parseCSV(
  fs.readFileSync(path.join(__dirname, '../../_data/lote.csv'), 'utf8')));
const settings = { loteManager: Lote, growthYear: 2045, solarDate: '2026-10-10',
  layerState: { structures: false }, sunHour: 12, reducedMotion: true };
const build = options => Diorama.buildParaisoWorldMeshes({ ...settings, ...options });
const plant = id => plants.find(p => p.id === id);
const atTestSite = item => ({ ...item, mapa_x: '78', mapa_y: '16' });
const tree = (id, solarDate = settings.solarDate) => build({ plants: [atTestSite(plant(id))], solarDate });

// Position, normal, UV and two material parameters, followed by the material flag.
function vertices(world, material) {
  const data = world.triangles;
  const result = [];
  for (let i = 0; i < data.length; i += 11) {
    if (data[i + 10] === material) result.push(data.subarray(i, i + 11));
  }
  return result;
}

function tiles(world, material, grid) {
  return new Set(vertices(world, material).map(v => Math.floor(v[6] * grid) + grid * Math.floor(v[7] * grid)));
}

test('Inventory species select different blades and bark, including paired pitanga and alternate citrus', () => {
  for (const [id, type] of Object.entries({
    'pitanga-preta': 'pitanga', 'pitanga-vermelha': 'pitanga', 'limao-galego': 'citrus',
    'limao-taiti': 'citrus', 'jabuticaba-preta': 'myrtle', 'goiaba-vermelha': 'guava',
    'manga-palmer': 'mango', 'pessego-amarelo': 'peach', 'inga-banana': 'pinnate',
    'pinheiro-do-parana': 'araucaria', 'cedro-portugues-2021': 'cypress'
  })) assert.equal(Diorama.classifyPlantArchitecture(plant(id)).leafType, type, id);
  const { pitanga, citrus, mango } = Nature.leaves;
  assert.ok(pitanga.paired && !citrus.paired);
  assert.ok(pitanga.cm < citrus.cm && citrus.cm < mango.cm);
  assert.ok(vertices(tree('pitanga-preta'), 6).length);
  assert.ok(vertices(tree('limao-galego'), 5).length);
});

test('Shoots are reproducible across reloads and keep distinct leaf and flower tiles through the seasons', () => {
  const pitanga = tree('pitanga-preta');
  assert.deepEqual(pitanga.triangles, tree('pitanga-preta').triangles);
  assert.deepEqual(tiles(pitanga, 4, 8), new Set([0, 1, 8, 9, 62]));
  assert.deepEqual(tiles(tree('limao-galego', '2026-06-21'), 4, 4), new Set([1]));
  assert.deepEqual(tiles(tree('ameixa-santa-rosa', '2026-06-21'), 4, 4), new Set());
  assert.deepEqual(tiles(tree('pessego-branco', '2026-06-21'), 4, 8), new Set([55]));
  assert.ok(new Set(vertices(pitanga, 4).map(v => v[4])).size > 12, 'shoots face multiple directions');
});

test('Even with simultaneous fruit and flowers each orchard variety fits the 1,000 triangle budget', () => {
  const base = build({}).triVertexCount;
  for (const p of plants) {
    const world = build({ plants: [atTestSite(p)] });
    const count = (world.triVertexCount - base) / 3;
    assert.ok(count > 0 && count < 1000, p.id + ' adds ' + count);
    assert.ok(world.triangles.every(Number.isFinite), p.id);
  }
});

test('Each recorded butterfly and moth has its own tile and two wings hinged on the thorax', () => {
  const seen = new Set();
  for (const b of biodiversity.filter(b => /^(borboleta|mariposa)-/.test(b.id))) {
    const world = build({ biodiversity: [atTestSite(b)] });
    const wings = vertices(world, 7);
    assert.equal(wings.length, 12, b.id);
    assert.deepEqual(new Set(wings.map(v => Math.sign(v[9]))), new Set([-1, 0, 1]));
    for (const v of wings) assert.ok(Math.abs(v[0] - v[9] - 78) < 0.00001);
    const tile = tiles(world, 7, 8);
    assert.equal(tile.size, 1);
    const [index] = tile;
    assert.ok(index >= 32 && index < 48 && !seen.has(index), b.id);
    seen.add(index);
  }
  assert.ok(seen.size >= 15);
});

test('Wildlife retains the observation position and unmapped records stay off the lot', () => {
  const observations = biodiversity.filter(b => ['insetos', 'fauna', 'fungos'].includes(b.grupo_id));
  const world = build({ biodiversity: observations });
  assert.ok(world.triangles.every(Number.isFinite) && world.lines.every(Number.isFinite));
  for (const b of observations) {
    const target = world.pickTargets.find(t => t.type === 'bio' && t.id === b.id);
    if (!Lote.hasValidCoords(b)) {
      assert.equal(target, undefined, b.id);
      continue;
    }
    assert.ok(target.organismKind, b.id);
    assert.equal(target.x, Number(b.mapa_x));
    assert.equal(target.z, Number(b.mapa_y));
  }
  const larva = id => build({ biodiversity: [biodiversity.find(b => b.id === id)] });
  const banded = larva('lagarta-do-limoeiro');
  assert.equal(vertices(banded, 7).length, 0);
  assert.ok(larva('taturana-amarela').lineVertexCount > banded.lineVertexCount);
  assert.ok(larva('lagarta-esfinge').triVertexCount > banded.triVertexCount);
});

test('Shared walks preserve growth year and fall back to inventory year for invalid values', () => {
  const ids = query => Lote.searchUnifiedLoteItems(plants, biodiversity, [], { query }).map(item => item.id);
  assert.deepEqual(ids('limao'), ids('Limão'));
  assert.ok(ids('limao').includes('limao-galego'));
  const share = growthYear => Lote.serializeShareStateToSearch({ growthYear, view: 'walk' });
  for (const year of [2020, 2022, 2034, 2045]) assert.equal(Lote.parseShareStateFromSearch(share(year)).growthYear, year);
  for (const year of ['abc', 2046, 2025.5, 2019, 2026]) {
    assert.equal(share(year), '?view=walk');
    assert.equal(Lote.parseShareStateFromSearch('?year=' + year).growthYear, 2026);
  }
});
