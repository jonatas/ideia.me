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

test('Paraíso sunset sky palette tracks golden hour, fiery horizon, rose-magenta afterglow and dark night', () => {
  const summer = Diorama.computeSunState(12, '2026-12-23');
  const golden = Diorama.computeSunState(summer.sunsetHour - 0.35, '2026-12-23');
  const sunset = Diorama.computeSunState(summer.sunsetHour, '2026-12-23');
  const afterglow = Diorama.computeSunState(summer.sunsetHour + 0.2, '2026-12-23');
  const noon = Diorama.computeSunState(summer.solarNoonHour, '2026-12-23');
  const night = Diorama.computeSunState(21, '2026-12-23');

  for (const state of [noon, golden, sunset, afterglow, night]) {
    for (const key of ['skyBg', 'skyZenith', 'skyMid', 'skyHorizon', 'sunGlowColor', 'sunColor']) {
      assert.equal(state[key].length, 3, key);
      assert.ok(state[key].every(v => Number.isFinite(v) && v >= 0 && v <= 1), `${key}: ${state[key]}`);
    }
    assert.ok(state.twilightGlow >= 0 && state.twilightGlow <= 1);
    assert.ok(state.sunsetPeak >= 0 && state.sunsetPeak <= 1);
    assert.ok(state.afterglowBlend >= 0 && state.afterglowBlend <= 1);
  }
  assert.ok(noon.skyZenith[2] > noon.skyZenith[0], 'Midday zenith remains blue');
  assert.ok(noon.twilightGlow < 0.01, 'Midday has no twilight tint');
  assert.ok(golden.skyHorizon[0] > golden.skyHorizon[2], 'Golden hour horizon is warm apricot');
  assert.ok(golden.skyZenith[2] > golden.skyZenith[1], 'Golden hour zenith retains periwinkle-violet');
  assert.ok(sunset.skyHorizon[0] > 0.8 && sunset.skyHorizon[2] < 0.35, 'Sunset peak horizon is fiery tangerine');
  assert.ok(sunset.sunsetPeak > 0.85, 'Sunset hour hits fiery peak');
  assert.ok(afterglow.afterglowBlend > 0.75, 'Civil twilight triggers rose-magenta afterglow');
  assert.ok(afterglow.skyMid[0] > afterglow.skyMid[1] && afterglow.skyMid[2] > afterglow.skyMid[1], 'Afterglow mid-sky shifts rose-magenta');
  assert.ok(night.twilightGlow < 0.05 && night.skyZenith[0] < 0.05, 'Late night stays dark');
  assert.deepEqual(night.sunColor, [0, 0, 0], 'No direct sun below horizon at night');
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

const byId = id => plants.find(p => p.id === id);
const treeAt = (id, year, index = 0) => Diorama.computeTreeOntogeny(byId(id), year, index);

test('The full inventory grows monotonically through every year and honors each individual height and spread', () => {
  for (const plant of plants) {
    const pins = Lote.parsePlantPins(plant);
    for (let i = 0; i < Math.max(1, pins.length); i++) {
      let previous = null;
      for (let year = 2022; year <= 2045; year++) {
        const tree = Diorama.computeTreeOntogeny(plant, year, i);
        const label = [plant.id, i, year].join('/');
        for (const field of ['heightM', 'crownRadiusM', 'trunkRadiusM']) {
          assert.ok(Number.isFinite(tree[field]) && tree[field] >= 0, label);
          if (previous) assert.ok(previous[field] <= tree[field], label + ' ' + field);
        }
        assert.ok(tree.heightM <= tree.adultHeightM, label);
        if (year < Number(plant.ano_base)) {
          assert.equal(tree.heightM + tree.crownRadiusM + tree.fruitingIntensity, 0, label);
        }
        if (year === 2026 && pins[i]) {
          if (pins[i].alturaM) assert.equal(tree.heightM, pins[i].alturaM, label);
          if (pins[i].copaD) assert.equal(tree.crownDiameterM, pins[i].copaD, label);
        }
        previous = tree;
      }
    }
  }
  assert.equal(treeAt('pinheiro-do-parana', 2026).measuredHeightM, 1.1);
  assert.equal(treeAt('jequitiba-branco', 2026).measuredHeightM, 1.4);
  assert.equal(treeAt('canela', 2026, 7).measuredHeightM, 3.8);
  assert.equal(treeAt('canela', 2026, 8).measuredHeightM, null);
});

test('A planting-year measurement cannot make a nursery tree reach its mature size the next year', () => {
  const plant = { ...byId('jatoba'), altura_m: '1.1', copa_d_m: '0.6' };
  const next = Diorama.computeTreeOntogeny(plant, 2027);
  assert.ok(next.heightM > 1.1 && next.heightM < 2);
  assert.ok(next.crownDiameterM > 0.6 && next.crownDiameterM < 1.2);
  const wide = { ...plant, altura_m: '', copa_d_m: '11.8', ano_medicao: 2032 };
  assert.equal(Diorama.computeTreeOntogeny(wide, 2032).crownDiameterM, 11.8);
  assert.equal(Diorama.computeTreeOntogeny(wide, 2045).crownDiameterM, 11.8);
});

test('Growth habit and season distinguish Brazilian fruit trees, emergents, palms and vines', () => {
  assert.ok(treeAt('inga-banana', 2032).crownDiameterM > 2 * treeAt('jatoba', 2032).crownDiameterM);
  assert.ok(treeAt('pitanga-preta', 2045).heightM < treeAt('cereja-do-rio-grande', 2045).heightM);
  assert.ok(treeAt('pitangatuba', 2045).heightM < treeAt('pitanga-preta', 2045).heightM);
  assert.equal(treeAt('jatoba', 2035).stage, 'juvenile');
  assert.equal(treeAt('inga-banana', 2035).stage, 'adult');
  assert.notEqual(treeAt('inga-banana', 2032, 0).heightM, treeAt('inga-banana', 2032, 1).heightM);
  assert.equal(treeAt('pimenta-do-reino', 2035).archetype, 'liana-climber');
  assert.equal(treeAt('palmeira-jucara', 2035).profile.clumping, false);
  assert.equal(treeAt('palmito-pupunha', 2035).profile.clumping, true);
  for (const id of ['guajuvira', 'jequitiba-branco', 'jenipapo']) {
    const winter = Diorama.computePlantSeasonState(byId(id), '2026-06-21');
    assert.ok(winter.leafFraction > 0 && winter.leafFraction < 1);
  }
  for (const id of ['jabuticaba-preta', 'pitanga-vermelha', 'cereja-do-rio-grande']) {
    assert.equal(Diorama.computePlantSeasonState(byId(id), '2026-09-22').flowers, true);
    assert.equal(Diorama.computePlantSeasonState(byId(id), '2026-11-15').fruitAllowed, true);
    assert.equal(Diorama.computePlantSeasonState(byId(id), '2026-06-21').fruitAllowed, false);
  }
});

test('Branch competition is directional, respects canopy strata and survives filtering', () => {
  const a = { ...byId('inga-banana'), mapa_x: '80', mapa_y: '20' };
  const b = { ...a, id: 'neighbor', mapa_x: '82' };
  const index = neighbors => Diorama.indexPlantCrowns([a, ...neighbors], Lote.parsePlantPins, 2045).get(a.id)[0];
  const crowded = index([b]);
  assert.ok(Diorama.branchReach(crowded.neighbours, 0) < 1);
  assert.equal(Diorama.branchReach(crowded.neighbours, Math.PI), 1);
  assert.equal(index([{ ...b, mapa_x: '100' }]).neighbours.length, 0);
  assert.equal(index([{ ...b, nome_cientifico: 'Aloe vera' }]).neighbours.length, 0);
  const settings = { visiblePlants: [a], loteManager: Lote, layerState: { structures: false }, growthYear: 2045, reducedMotion: true };
  const world = plants => Diorama.buildParaisoWorldMeshes({ ...settings, plants });
  const filtered = world([a, b]);
  assert.equal(filtered.pickTargets.filter(t => t.type === 'plant').length, 1);
  assert.deepEqual(filtered.triangles, world([b, a]).triangles);
  assert.notDeepEqual(filtered.triangles, world([a]).triangles);
  const earlier = Diorama.buildParaisoWorldMeshes({ ...settings, plants: [a], growthYear: 2025 });
  assert.equal(earlier.pickTargets.filter(t => t.type === 'plant').length, 0);
});

test('Local seasons follow dated orchard records, including winter citrus and early blooms', () => {
  const state = (id, date) => Diorama.computePlantSeasonState(byId(id), date);
  assert.ok(state('pessego-branco', '2024-06-03').flowers);
  assert.ok(state('ameixa-santa-rosa', '2022-07-08').flowers);
  assert.ok(state('laranja-lima', '2026-06-09').fruitAllowed);
  assert.equal(state('laranja-lima', '2026-12-21').fruitAllowed, false);
  assert.equal(state('uva-3-niagara-rosada', '2024-12-15').fruitAllowed, true);
  assert.equal(state('inga-banana', '2024-02-17').fruitAllowed, true);
  const leaves = day => state('figo-roxo', '2026-09-' + day).leafFraction;
  assert.ok(leaves('01') < leaves('10') && leaves('10') < leaves('21'));
});

test('Dormant crowns cast lighter shadows and the native tree meshes stay within budget', () => {
  const settings = { plants: [], layerState: { structures: false }, loteManager: Lote, growthYear: 2045,
    sunHour: 12, solarDate: '2026-12-21', reducedMotion: true };
  const base = Diorama.buildParaisoWorldMeshes(settings);
  const build = (id, solarDate = settings.solarDate) => Diorama.buildParaisoWorldMeshes({
    ...settings, solarDate, plants: [{ ...byId(id), mapa_x: '82', mapa_y: '26' }]
  });
  for (const id of ['inga-banana', 'jatoba', 'jequitiba-branco', 'pinheiro-do-parana', 'pitanga-preta', 'palmito-pupunha']) {
    const mesh = build(id);
    const triangles = (mesh.triVertexCount - base.triVertexCount) / 3;
    assert.ok(triangles > 0 && triangles < 1000, id + ' adds ' + triangles);
    assert.ok(mesh.triangles.every(Number.isFinite));
  }
  function shadowAlpha(mesh) {
    // Interleaved vertex layout ends with alpha and material. Shadows use material 3.
    const data = mesh.triangles;
    for (let i = data.length - 1; i >= 10; i -= 11) {
      if (data[i] === 3) return data[i - 1];
    }
    assert.fail('Missing ground shadow');
  }
  assert.ok(shadowAlpha(build('figo-roxo', '2026-06-21')) < shadowAlpha(build('figo-roxo')));
});

test('Guajuvira grows from June 2020 and Banana de Mico occupies the gap in the helicônia bed', () => {
  assert.equal(byId('guajuvira').plantio, 'Jun/2020');
  assert.equal(byId('guajuvira').ano_base, '2020');
  assert.equal(treeAt('guajuvira', 2026).ageYears, 6.52);
  assert.ok(treeAt('guajuvira', 2026).heightM > treeAt('guajuvira', 2022).heightM);
  const plant = byId('banana-de-mico');
  assert.equal(plant.plantio, 'Fev/2023');
  assert.equal(treeAt(plant.id, 2026).subType, 'guaimbe');
  const heliconias = plants.filter(p => p.id.startsWith('heliconia-'));
  for (const coord of ['mapa_x', 'mapa_y']) {
    const center = heliconias.reduce((total, p) => total + Number(p[coord]), 0) / heliconias.length;
    const midpoint = (Number(byId('cardamomo')[coord]) + center) / 2;
    assert.ok(Math.abs(Number(plant[coord]) - midpoint) < 0.05);
  }
});

test('Monthly growth starts at each pin’s planting month and retains December measurements', () => {
  const cherry = plants.find(p => p.id === 'cereja-do-rio-grande');
  assert.equal(Diorama.computeTreeOntogeny(cherry, 2026, 0, 10).ageMonths, 9);
  assert.equal(Diorama.computeTreeOntogeny(cherry, 2026, 1, 10).heightM, 0);
  assert.equal(Diorama.computeTreeOntogeny(cherry, 2026, 1, 11).ageMonths, 0);
  for (const plant of plants) {
    const count = Math.max(1, Lote.parsePlantPins(plant).length);
    for (let i = 0; i < count; i++) {
      const start = Diorama.parsePlantingSchedule(plant, i);
      let height = 0, diameter = 0;
      for (let year = start.plantYr; year <= 2045; year++) {
        for (let m = 1; m <= 12; m++) {
          const tree = Diorama.computeTreeOntogeny(plant, year, i, m);
          const label = [plant.id, i, year, m].join('/');
          assert.equal(tree.heightM > 0, year > start.plantYr || m >= start.plantMonth, label);
          assert.ok(tree.heightM >= height && tree.crownDiameterM >= diameter, label);
          height = tree.heightM;
          diameter = tree.crownDiameterM;
          if (m === 12) {
            const annual = Diorama.computeTreeOntogeny(plant, year, i);
            assert.equal(height, annual.heightM, label);
            assert.equal(diameter, annual.crownDiameterM, label);
            if (year === tree.referenceYear) {
              if (tree.measuredHeightM !== null) assert.equal(height, tree.measuredHeightM, label);
              if (tree.measuredCrownDiameterM !== null) assert.equal(diameter, tree.measuredCrownDiameterM, label);
            }
          }
        }
      }
    }
  }
});
