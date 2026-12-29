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
const baseByDate = new Map();
function baseOffset(solarDate = settings.solarDate) {
  if (!baseByDate.has(solarDate)) baseByDate.set(solarDate, build({ solarDate }).triangles.length);
  return baseByDate.get(solarDate);
}
const tree = (id, solarDate = settings.solarDate) => {
  const world = build({ plants: [atTestSite(plant(id))], solarDate });
  world.addedOffset = baseOffset(solarDate);
  return world;
};

// Position, normal, UV and two material parameters, followed by the material flag.
function vertices(world, material) {
  const data = world.triangles;
  const start = Number.isFinite(world.addedOffset) ? world.addedOffset : 0;
  const result = [];
  for (let i = start; i < data.length; i += 11) {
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
    const validWingTile = (index >= 32 && index < 48) || [52, 53, 60, 61, 63].includes(index);
    assert.ok(validWingTile && !seen.has(index), b.id);
    seen.add(index);
  }
  assert.ok(seen.size >= 20);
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

test('Lima tree is 2022 at 3.5m, 3D plaquinhas are removed, and flowers/fruits attach proportionally to host plants', () => {
  const lima = plants.find(p => p.id === 'lima-da-persia');
  assert.ok(lima, 'lima-da-persia must exist');
  assert.equal(Number(lima.ano_base), 2022);
  assert.equal(Number(lima.altura_m), 3.5);
  const limaOnto = Diorama.computeTreeOntogeny(lima, 2026, 0);
  assert.ok(Math.abs(limaOnto.heightM - 3.5) < 0.01, `Lima 2026 height should be 3.5m, got ${limaOnto.heightM}`);

  // Verify no 3D plaquinha signboard box is placed beside plants
  const baseWorld = build({ plants: [], biodiversity: [] });
  const pearPlant = plants.find(p => p.id === 'pera-dagua-asiatica');
  const pearOnly = build({ plants: [atTestSite(pearPlant)], biodiversity: [] });
  const plaqueVerts = [];
  for (let i = baseWorld.triVertexCount * 11; i < pearOnly.triangles.length; i += 11) {
    const r = pearOnly.triangles[i + 6], g = pearOnly.triangles[i + 7], b = pearOnly.triangles[i + 8];
    if (Math.abs(r - 0.12) < 0.01 && Math.abs(g - 0.16) < 0.01 && Math.abs(b - 0.22) < 0.01) {
      plaqueVerts.push(i);
    }
  }
  assert.equal(plaqueVerts.length, 0, '3D plant plaquinhas must be removed from plant meshes');

  // Verify all mapped flores & frutos attach proportionally to their correspondent host plants (and no floating diamonds for frutos)
  const fullWorld = build({
    plants,
    biodiversity: biodiversity.filter(b => b.grupo_id === 'flores' || b.grupo_id === 'frutos')
  });
  assert.equal(vertices(fullWorld, 2).length, 0, 'No glowing floating diamond beacons should be emitted for flores or frutos');

  const pearTarget = fullWorld.pickTargets.find(t => t.type === 'plant' && t.id === 'pera-dagua-asiatica');
  const pearFlower = fullWorld.pickTargets.find(t => t.type === 'bio' && t.id === 'flor-pereira');
  const pearFruit = fullWorld.pickTargets.find(t => t.type === 'bio' && t.id === 'fruto-pera-dagua');
  assert.ok(pearTarget && pearFlower && pearFruit);
  assert.equal(pearFlower.attachedPlantId, 'pera-dagua-asiatica');
  assert.equal(pearFruit.attachedPlantId, 'pera-dagua-asiatica');
  assert.ok(pearFlower.bodyY > pearTarget.baseY + 0.4, 'Pear blossom must sit on an upper canopy branch, not on the ground');
  assert.ok(pearFruit.bodyY > pearTarget.baseY + 0.4, 'Pear fruit must hang from a canopy branch, not float on the ground');
  assert.ok(Math.hypot(pearFlower.x - pearFruit.x, pearFlower.z - pearFruit.z) > 0.15, 'Flower and fruit on same tree must use distinct branch slots');

  // Every linked flower/fruit with a mapped host plant must attach to its host
  const plantIds = new Set(plants.filter(p => Lote.parsePlantPins(p).length > 0).map(p => p.id));
  for (const b of biodiversity.filter(r => (r.grupo_id === 'flores' || r.grupo_id === 'frutos') && Lote.hasValidCoords(r))) {
    const t = fullWorld.pickTargets.find(pt => pt.type === 'bio' && pt.id === b.id);
    assert.ok(t, `Target missing for ${b.id}`);
    if (b.planta_id && plantIds.has(b.planta_id)) {
      assert.equal(t.attachedPlantId, b.planta_id, `${b.id} must attach to ${b.planta_id}`);
    }
  }
  // Standalone flower heights are species-proportional
  const portulaca = fullWorld.pickTargets.find(t => t.type === 'bio' && t.id === 'onze-horas-magenta');
  const sunflower = fullWorld.pickTargets.find(t => t.type === 'bio' && t.id === 'girassol-aframe');
  assert.ok(portulaca.y - portulaca.baseY < 0.25, 'Onze-horas must stay compact (~15cm), not 84cm');
  assert.ok(sunflower.y - sunflower.baseY > 1.20 && sunflower.y - sunflower.baseY < 1.55, 'Girassol should stand ~1.35m tall');
});

test('3D Move & Rotate [M]: plants, flowers, and drawn structures transform cleanly and round-trip to CSV', () => {
  // 1. Plant pin move + rotation persists cleanly through parsePlantPins and CSV exports (plantas.csv & lote.csv)
  const plantCopy = Object.assign({}, plants.find(p => p.id === 'laranja-lima'));
  Lote.setPlantPinTransform(plantCopy, 1, 102.4, 31.8, -45);
  const pins = Lote.parsePlantPins(plantCopy);
  assert.equal(pins[1].x, 102.4);
  assert.equal(pins[1].y, 31.8);
  assert.equal(pins[1].rotDeg, 315);
  assert.equal(plantCopy.rotacao_deg, '0;315;0');

  const plantsCsv = Lote.toCSV([plantCopy]);
  const reparsedPlant = Lote.parseCSV(plantsCsv)[0];
  assert.equal(reparsedPlant.mapa_x, plantCopy.mapa_x);
  assert.equal(reparsedPlant.mapa_y, plantCopy.mapa_y);
  assert.equal(reparsedPlant.rotacao_deg, '0;315;0');

  // 2. Biodiversity flower move + rotation round-trips through unified CSV and mergeBiodiversityWithSaved
  const bioCopy = [Object.assign({}, biodiversity.find(b => b.id === 'girassol-aframe'))];
  Lote.setBiodiversityPinTransform(bioCopy, 'girassol-aframe', 86.2, 24.5, 135);
  assert.equal(bioCopy[0].mapa_x, '86.2');
  assert.equal(bioCopy[0].mapa_y, '24.5');
  assert.equal(bioCopy[0].rotacao_deg, '135');
  const unifiedCsv = Lote.toUnifiedLoteCSV([plantCopy], bioCopy);
  const splitBack = Lote.splitUnifiedLoteRecords(Lote.parseCSV(unifiedCsv));
  assert.equal(splitBack.plants[0].rotacao_deg, '0;315;0');
  assert.equal(splitBack.biodiversity[0].mapa_x, '86.2');
  assert.equal(splitBack.biodiversity[0].rotacao_deg, '135');

  // 3. 3D ground raycast unprojection round-trips accurately on sloped terrain
  const view = Diorama.mat4LookAt([88, 22, 46], [88, 3, 22], [0, 1, 0]);
  const proj = Diorama.mat4Perspective(Math.PI / 3, 16 / 9, 0.2, 220);
  const vp = Diorama.mat4Multiply(proj, view);
  const sampleX = 85.4, sampleZ = 20.6, sampleY = Diorama.computeTerrainElevation(sampleX, sampleZ);
  const screenPt = Diorama.projectWorldToScreen(vp, sampleX, sampleY, sampleZ, 1280, 720);
  assert.ok(screenPt.visible);
  const ndcX = (screenPt.x / 1280) * 2 - 1;
  const ndcY = 1 - (screenPt.y / 720) * 2;
  const hitGround = Diorama.unprojectScreenToGround(vp, ndcX, ndcY, 2.5);
  assert.ok(hitGround && Math.hypot(hitGround.x - sampleX, hitGround.z - sampleZ) < 0.20,
    `Unprojected ground hit should match (${sampleX},${sampleZ}), got (${hitGround && hitGround.x},${hitGround && hitGround.z})`);

  // 4. Rotating a plant & moving/rotating a drawn 3D structure transforms geometry cleanly with finite vertices
  const p0 = atTestSite(plants.find(p => p.id === 'uva-3-niagara-rosada'));
  const pRot = Object.assign({}, p0, { rotacao_deg: '90' });
  const w0 = build({ plants: [p0] });
  const wRot = build({ plants: [pRot] });
  assert.ok(wRot.triangles.every(Number.isFinite) && wRot.lines.every(Number.isFinite));
  const ptRot = wRot.pickTargets.find(t => t.type === 'plant' && t.id === 'uva-3-niagara-rosada');
  assert.equal(ptRot.rotDeg, 90);
  // At least some vertices must differ after 90-degree rotation
  let changedCoords = 0;
  for (let i = 0; i < Math.min(w0.triangles.length, wRot.triangles.length); i += 11) {
    if (Math.abs(w0.triangles[i] - wRot.triangles[i]) > 0.05) changedCoords++;
  }
  assert.ok(changedCoords > 10, 'Rotating a 3D plant by 90° must rotate its geometry');

  const structMoved = Diorama.buildParaisoWorldMeshes({
    plants: [],
    biodiversity: [],
    loteManager: Lote,
    layerState: { structures: true, plants: false },
    structureTransforms: { 'tile-dome-wip': { dx: 2.5, dz: -1.2, rotDeg: 45 } }
  });
  assert.ok(structMoved.triangles.every(Number.isFinite) && structMoved.lines.every(Number.isFinite));
  const movedDome = structMoved.pickTargets.find(t => t.type === 'structure' && t.id === 'tile-dome-wip');
  assert.ok(movedDome);
  // Keep the 3D move anchored to the surveyed 2D center, including half decimetres.
  const dome = Lote.LOTE_GEOMETRY.structures.find(s => s.id === movedDome.id);
  const scale = Lote.LOTE_GEOMETRY.scalePxPerMeter;
  assert.ok(Math.abs(movedDome.x - (dome.cx / scale + 2.5)) < 0.01);
  assert.ok(Math.abs(movedDome.z - (dome.cy / scale - 1.2)) < 0.01);
  assert.equal(movedDome.rotDeg, 45);

  // 5. Destination surface attachment lifts flowers & seedlings onto Courtyard Flower Island, cushions, Dome beds & steps
  const islX = 97.90, islZ = 37.10;
  const rawIslY = Diorama.computeTerrainElevation(islX, islZ);
  const surfIslY = Diorama.computeSurfaceAttachmentY(islX, islZ);
  assert.ok(surfIslY >= rawIslY + 0.22, `Courtyard Island center must sit >=22cm above raw terrain (${surfIslY} vs ${rawIslY})`);
  const cushionY = Diorama.computeSurfaceAttachmentY(98.55, 35.75);
  assert.ok(cushionY >= Diorama.computeTerrainElevation(98.55, 35.75) + 0.50, 'Planter cushion must sit >=50cm above raw terrain');
  const domeBedY = Diorama.computeSurfaceAttachmentY(102.20, 18.85);
  assert.ok(Math.abs(domeBedY - 2.86) < 0.02, `Geodesic Dome raised bed must attach at ~2.86m, got ${domeBedY}`);

  // Freestanding flower & headlamp-equipped Explorer Kid mesh build cleanly with finite vertices
  const mirraMoved = Object.assign({}, biodiversity.find(b => b.grupo_id === 'flores' && !b.planta_id), {
    id: 'mirra-ilha-test',
    mapa_x: String(islX),
    mapa_y: String(islZ)
  });
  const worldIsland = Diorama.buildParaisoWorldMeshes({
    plants: [],
    biodiversity: [mirraMoved],
    loteManager: Lote,
    companionCritters: true,
    headlampEnabled: true
  });
  const mirraTarget = worldIsland.pickTargets.find(t => t.id === 'mirra-ilha-test');
  assert.ok(mirraTarget && Math.abs(mirraTarget.baseY - surfIslY) < 0.01, 'Moved flower on Courtyard Island must root on top of the green mound, never buried');
  assert.ok(worldIsland.triangles.every(Number.isFinite));
});
