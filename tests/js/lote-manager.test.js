const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const LoteManager = require('../../assets/js/lote-manager.js');

const ROOT = path.resolve(__dirname, '../..');
const UNIFIED_CSV_PATH = path.join(ROOT, '_data/lote.csv');
const CATEGORIES_CSV_PATH = path.join(ROOT, '_data/lote_categorias.csv');

function loadUnifiedSplit() {
  const unifiedRaw = fs.readFileSync(UNIFIED_CSV_PATH, 'utf8');
  const unifiedRows = LoteManager.parseCSV(unifiedRaw);
  return {
    unifiedRaw,
    unifiedRows,
    ...LoteManager.splitUnifiedLoteRecords(unifiedRows)
  };
}

test('Unified _data/lote.csv exists and parses all 120 plant varieties, 166 photo records, and 10 categories', () => {
  const { unifiedRows, plants, biodiversity } = loadUnifiedSplit();
  const categoriesRaw = fs.readFileSync(CATEGORIES_CSV_PATH, 'utf8');
  const categories = LoteManager.parseCSV(categoriesRaw);

  assert.equal(unifiedRows.length, 286, 'Unified lote.csv should contain 286 total records (120 plants + 166 photos)');
  assert.equal(plants.length, 120, 'Should contain all 120 plant entries');
  assert.equal(biodiversity.length, 166, 'Should contain all 166 biodiversity, fauna, construction & Ateliê entries');
  assert.equal(categories.length, 10, 'Should contain 10 structured botanical/agronomic categories');

  const categoryIds = new Set(categories.map((c) => c.categoria_id));
  for (const plant of plants) {
    assert.ok(plant.id, 'Plant must have an id');
    assert.ok(plant.nome_popular, `Plant ${plant.id} must have nome_popular`);
    assert.ok(plant.nome_cientifico, `Plant ${plant.id} must have nome_cientifico`);
    assert.ok(plant.familia, `Plant ${plant.id} must have familia`);
    assert.ok(plant.plantio, `Plant ${plant.id} must have plantio`);
    assert.ok(
      categoryIds.has(plant.categoria_id),
      `Plant ${plant.id} has unknown categoria_id: ${plant.categoria_id}`
    );
  }
});

test('formatPlaqueLines formats 4-line identification plaques correctly', () => {
  const { plants } = loadUnifiedSplit();
  const cereja = plants.find((p) => p.id === 'cereja-do-rio-grande');

  const plaque = LoteManager.formatPlaqueLines(cereja);
  assert.equal(plaque.line1, 'CEREJA-DO-RIO-GRANDE');
  assert.equal(plaque.line2, 'Eugenia involucrata • Myrtaceae');
  assert.equal(plaque.line3, 'Nativa do Sul do Brasil');
  assert.equal(plaque.line4, 'Plantio: Jan/2026 e Nov/2026');
});

test('computeLoteStats and filterPlants aggregate and filter accurately', () => {
  const { plants } = loadUnifiedSplit();
  const categories = LoteManager.parseCSV(fs.readFileSync(CATEGORIES_CSV_PATH, 'utf8'));

  const stats = LoteManager.computeLoteStats(plants, categories);
  assert.equal(stats.totalVarieties, 120);
  assert.equal(stats.byYear['2022'], 38);
  assert.equal(stats.byYear['2026'], 76);
  assert.equal(stats.pendingConfirmCount, 11);
  assert.equal(stats.pinnedCount, 111);

  const dec2026 = LoteManager.filterPlants(plants, { plantio: 'Dez/2026' });
  assert.equal(dec2026.length, 18);
  assert.deepEqual(
    dec2026.map((p) => p.id).sort(),
    [
      'caladium-carolyn-whorton',
      'camelia-branca',
      'camelia-rosa',
      'cardamomo',
      'cerejeira-sakura-okinawa',
      'galanga',
      'gengibre-sorvetao',
      'groselha-amarela',
      'heliconia-farinosa',
      'heliconia-nickeriensis',
      'heliconia-rostrata',
      'jasmim-do-imperador',
      'jurubeba',
      'palmeira-jucara',
      'physalis',
      'pimenta-do-reino',
      'pitangatuba',
      'pitomba-da-bahia'
    ]
  );

  const pinnedOnly = LoteManager.filterPlants(plants, { pinned: 'pinned' });
  assert.equal(pinnedOnly.length, 111);
  const unpinnedOnly = LoteManager.filterPlants(plants, { pinned: 'unpinned' });
  assert.equal(unpinnedOnly.length, 9);

  const frac = LoteManager.pinMetersToViewBoxFraction(105, 29.6);
  assert.equal(frac.cx, 1050);
  assert.equal(frac.cy, 296);
  assert.equal(frac.ratioX, (1050 + 30) / 1280);
  assert.equal(frac.ratioY, (296 + 30) / 680);

  // Mobile overview sub-1.0 visual scale normalizes element labels cleanly
  assert.equal(
    LoteManager.computeElementLabelTransform(900, 216, 0.5, 0),
    'translate(900, 216) scale(2) translate(-900, -216)'
  );

  const citricas = LoteManager.filterPlants(plants, { categoria_id: 'citricas' });
  assert.equal(citricas.length, 14);

  const viticultura = LoteManager.filterPlants(plants, { familia: 'Vitaceae' });
  assert.equal(viticultura.length, 6);

  const searchMyrtaceae = LoteManager.filterPlants(plants, { query: 'grumixama' });
  assert.equal(searchMyrtaceae.length, 1);
  assert.equal(searchMyrtaceae[0].nome_cientifico, 'Eugenia brasiliensis');
});

test('toCSV round-trips parsed records accurately', () => {
  const sample = [
    { id: 'cereja', nome_popular: 'Cereja-do-Rio-Grande', origem: 'Sul, Brasil' }
  ];
  const csv = LoteManager.toCSV(sample, ['id', 'nome_popular', 'origem']);
  const parsed = LoteManager.parseCSV(csv);
  assert.deepEqual(parsed, sample);
});

test('Unified lote.csv has no separate plant/biodiversity duplicate CSVs and auto-generates assets/data/lote.csv', () => {
  assert.equal(fs.existsSync(path.join(ROOT, '_data/lote_plantas.csv')), false, 'Old _data/lote_plantas.csv must be unified into _data/lote.csv');
  assert.equal(fs.existsSync(path.join(ROOT, '_data/lote_biodiversidade.csv')), false, 'Old _data/lote_biodiversidade.csv must be unified into _data/lote.csv');
  assert.equal(fs.existsSync(path.join(ROOT, 'assets/data/lote_plantas.csv')), false, 'Old assets/data/lote_plantas.csv must be removed');
  assert.equal(fs.existsSync(path.join(ROOT, 'assets/data/lote_biodiversidade.csv')), false, 'Old assets/data/lote_biodiversidade.csv must be removed');

  const assetsUnifiedTemplate = fs.readFileSync(path.join(ROOT, 'assets/data/lote.csv'), 'utf8');
  assert.ok(assetsUnifiedTemplate.includes('site.data.lote'), 'assets/data/lote.csv should be auto-rendered from site.data.lote by Jekyll');

  const { plants, biodiversity } = loadUnifiedSplit();
  const roundTrippedUnifiedCsv = LoteManager.toUnifiedLoteCSV(plants, biodiversity);
  const reparsedSplit = LoteManager.splitUnifiedLoteRecords(LoteManager.parseCSV(roundTrippedUnifiedCsv));
  assert.equal(reparsedSplit.plants.length, 120);
  assert.equal(reparsedSplit.biodiversity.length, 166);
});

test('LOTE_GEOMETRY calibrates proportions from 6m Dome (10px = 1m) and maps key structures', () => {
  assert.equal(LoteManager.LOTE_GEOMETRY.scalePxPerMeter, 10.0);
  assert.equal(LoteManager.LOTE_GEOMETRY.domeReference.diameterMeters, 6.0);
  assert.equal(LoteManager.pxToMeters(60), 6.0);
  assert.equal(LoteManager.metersToPx(6.0), 60);

  const ids = LoteManager.LOTE_GEOMETRY.structures.map((s) => s.id);
  assert.ok(ids.includes('dome'));
  assert.ok(ids.includes('wip-pond'));
  assert.ok(ids.includes('bamboo-structure'));
  assert.ok(ids.includes('main-house'));
  assert.ok(ids.includes('stone-paths'));
  assert.ok(ids.includes('casinha'));
  assert.ok(ids.includes('atelie'));
  assert.ok(ids.includes('deposito-madeira'));
  const dome = LoteManager.LOTE_GEOMETRY.structures.find((s) => s.id === 'dome');
  assert.equal(dome.color, '#22c55e', 'Dome (Greenhouse) should use green color');
  const pond = LoteManager.LOTE_GEOMETRY.structures.find((s) => s.id === 'wip-pond');
  assert.equal(pond.color, '#38bdf8', 'WIP Pond should use blue color');
  const bamboo = LoteManager.LOTE_GEOMETRY.structures.find((s) => s.id === 'bamboo-structure');
  assert.equal(bamboo.url, '/bamboo-web-structure-project');
  const mainHouse = LoteManager.LOTE_GEOMETRY.structures.find((s) => s.id === 'main-house');
  assert.equal(mainHouse.url, '/home-office');
  assert.ok(mainHouse.aFrame6x6Points, 'Main house must define the 6x6m A-frame section');
  assert.ok(mainHouse.aFrame7x6Points, 'Main house must define the 7x6m A-frame extension');
  assert.ok(mainHouse.solarPoints, 'Main house must define the 6x6m solar panel array');
  assert.ok(mainHouse.solarUpperPoints, 'Main house must define the 7x6m upper solar panel array');
  assert.equal(LoteManager.LOTE_GEOMETRY.boundaryMetrics.divisaJairMeters, 49.1);

  // Verify Limite Oeste endpoints (S -> NW) lie horizontally at y = 60 in the rotated coordinate system
  const rotS = LoteManager.rotateImagePx(283, 1178);
  const rotNW = LoteManager.rotateImagePx(45, 180);
  assert.equal(rotS.y, 60);
  assert.equal(rotNW.y, 60);
});

test('hasValidCoords rejects null/empty and computePinLabelPlacements rotates close labels to prevent overlap', () => {
  assert.equal(LoteManager.hasValidCoords({ mapa_x: null, mapa_y: null }), false);
  assert.equal(LoteManager.hasValidCoords({ mapa_x: '', mapa_y: '' }), false);
  assert.equal(LoteManager.hasValidCoords({ mapa_x: '26.0', mapa_y: '33.5' }), true);

  const closePins = [
    { id: 'limao-taiti', cx: 233, cy: 339, text: 'Limão Taiti' },
    { id: 'tangerina-ponkan', cx: 260, cy: 335, text: 'Tangerina Ponkan' }
  ];
  const placements = LoteManager.computePinLabelPlacements(closePins);
  assert.ok(placements['limao-taiti']);
  assert.ok(placements['tangerina-ponkan']);
  assert.notEqual(
    placements['limao-taiti'].angleDeg,
    placements['tangerina-ponkan'].angleDeg,
    'Close pins must be assigned distinct rotation angles so their labels fan out without overlapping'
  );
});

test('parsePlantPins and setPlantPins support multiple pins per plant and auto-update quantidade', () => {
  const plant = {
    id: 'tangerina-ponkan',
    nome_popular: 'Tangerina Ponkan',
    quantidade: '1',
    mapa_x: '88.5',
    mapa_y: '23.3'
  };

  const pins = LoteManager.parsePlantPins(plant);
  assert.equal(pins.length, 1);
  assert.equal(pins[0].x, 88.5);
  assert.equal(pins[0].y, 23.3);

  pins.push({ index: 1, x: 90.2, y: 24.1 });
  LoteManager.setPlantPins(plant, pins, true);

  assert.equal(plant.quantidade, '2', 'Adding a 2nd pin must auto-increment quantidade from 1 to 2');
  assert.equal(plant.mapa_x, '88.5;90.2');
  assert.equal(plant.mapa_y, '23.3;24.1');

  const reparsed = LoteManager.parsePlantPins(plant);
  assert.equal(reparsed.length, 2);
});

test('computeElementLabelTransform normalizes lot element labels dynamically on zoom like plant labels', () => {
  assert.equal(LoteManager.computeElementLabelTransform(907, 172, 1, 0), '');
  assert.equal(LoteManager.computeElementLabelTransform(1124, 304, 1, 85.1), 'rotate(85.1, 1124, 304)');
  assert.equal(
    LoteManager.computeElementLabelTransform(907, 172, 5, 0),
    'translate(907, 172) scale(0.2) translate(-907, -172)'
  );
  assert.equal(
    LoteManager.computeElementLabelTransform(1124, 304, 5, 85.1),
    'translate(1124, 304) rotate(85.1) scale(0.2) translate(-1124, -304)'
  );

  const loteHtml = fs.readFileSync(path.join(ROOT, 'lote.html'), 'utf8');
  const labelMatches = loteHtml.match(/<text class="map-element-label"[^>]*>/g) || [];
  assert.equal(labelMatches.length, 23, 'All 23 lot structure and boundary SVG text labels must be zoom-normalized');
});

test('removePlantOrPinInTrash removes a specific pin, last pin, or unpinned plant dropped into trash', () => {
  const samplePlants = [
    {
      id: 'goiaba-maca',
      nome_popular: 'Goiaba Maçã',
      quantidade: '2',
      mapa_x: '80.8;72.3',
      mapa_y: '20.8;19.5'
    },
    {
      id: 'planta-engano',
      nome_popular: 'Planta por Engano',
      quantidade: '1',
      mapa_x: '',
      mapa_y: ''
    }
  ];

  // 1. Dropping pin #0 of a multi-pin plant removes that pin and decrements quantity
  const resPin0 = LoteManager.removePlantOrPinInTrash(samplePlants, 'goiaba-maca', 0);
  assert.equal(resPin0.removed, true);
  assert.equal(resPin0.action, 'pin');
  assert.equal(resPin0.remainingPins, 1);
  assert.equal(samplePlants[0].mapa_x, '72.3');
  assert.equal(samplePlants[0].quantidade, '1');

  // 2. Dropping a pinned plant card without pinIndex removes its last remaining pin
  const resLastPin = LoteManager.removePlantOrPinInTrash(samplePlants, 'goiaba-maca');
  assert.equal(resLastPin.removed, true);
  assert.equal(resLastPin.action, 'pin');
  assert.equal(resLastPin.remainingPins, 0);
  assert.equal(samplePlants[0].mapa_x, '');

  // 3. Dropping an unpinned plant card removes the plant entry itself
  const resUnpinned = LoteManager.removePlantOrPinInTrash(samplePlants, 'planta-engano');
  assert.equal(resUnpinned.removed, true);
  assert.equal(resUnpinned.action, 'plant');
  assert.equal(samplePlants.length, 1);
});

test('Biodiversity & Ateliê catalog records inside unified _data/lote.csv have valid thumbnails and fruit correlations', () => {
  const { plants, biodiversity: bioItems } = loadUnifiedSplit();
  const plantIds = new Set(plants.map((p) => p.id));

  assert.equal(bioItems.length, 166, 'Should contain 166 curated Paraíso biodiversity, fauna, construction & Ateliê woodwork records');

  const stats = LoteManager.computeBiodiversityStats(bioItems);
  assert.equal(stats.byGroup.fauna, 8);
  assert.equal(stats.byGroup.insetos, 39);
  assert.equal(stats.byGroup.flores, 23);
  assert.equal(stats.byGroup.frutos, 24);
  assert.equal(stats.byGroup.hortalicas, 19);
  assert.equal(stats.byGroup.fungos, 11);
  assert.equal(stats.byGroup.construcoes, 20);
  assert.equal(stats.byGroup.marcenaria, 22);
  assert.ok(stats.correlatedFruitsCount >= 21, 'At least 21 fruit photos must be correlated to planted orchard varieties');
  assert.ok(bioItems.some((b) => b.id === 'fauna-tucano-bico-verde' && b.planta_id === 'abacate-2022'), 'Must include Green-billed Toucan correlated to Abacate');
  assert.ok(bioItems.some((b) => b.id === 'fauna-pavo-mata-atlantica' && b.grupo_id === 'fauna'), 'Must include Red-ruffed Fruitcrow (Pavó)');
  assert.ok(bioItems.some((b) => b.id === 'fungo-veu-de-noiva' && b.grupo_id === 'fungos'), 'Must include Phallus indusiatus bridal veil fungus');
  assert.ok(bioItems.some((b) => b.id === 'domo-geodesico-exterior' && b.grupo_id === 'construcoes'), 'Must include geodesic dome exterior photo');
  assert.ok(bioItems.some((b) => b.id === 'atelie-fachada-espinha-peixe' && b.grupo_id === 'construcoes'), 'Must include Ateliê chevron facade photo');
  assert.ok(bioItems.some((b) => b.id === 'atelie-dome-builder-visao-ar' && b.grupo_id === 'marcenaria'), 'Must include Ateliê Dome-Builder AR jig photo');
  assert.ok(bioItems.some((b) => b.id === 'mariposa-espelho-rothschildia' && b.grupo_id === 'insetos'), 'Must include Rothschildia mirror silk moth');
  assert.ok(bioItems.some((b) => b.id === 'fruto-inga-cipo-vagem' && b.planta_id === 'inga-banana'), 'Must correlate Inga edulis pod to inga-banana');

  for (const item of bioItems) {
    assert.ok(item.id, 'Biodiversity item must have id');
    assert.ok(item.photo_ref, `Biodiversity item ${item.id} must have photo_ref for scavenger deduplication`);
    assert.ok(item.thumb_url, `Biodiversity item ${item.id} must have thumb_url`);
    assert.ok(item.foto_url, `Biodiversity item ${item.id} must have foto_url`);
    const thumbDisk = path.join(ROOT, item.thumb_url.replace(/^\//, ''));
    const fotoDisk = path.join(ROOT, item.foto_url.replace(/^\//, ''));
    assert.ok(fs.existsSync(thumbDisk), `Thumbnail missing on disk: ${thumbDisk}`);
    assert.ok(fs.existsSync(fotoDisk), `Full photo missing on disk: ${fotoDisk}`);
    if (item.planta_id) {
      assert.ok(plantIds.has(item.planta_id), `Biodiversity item ${item.id} references unknown planta_id ${item.planta_id}`);
    }
  }

  // Test bidirectional correlation & multi-layer filtering
  const corr = LoteManager.correlateBiodiversityWithPlants(bioItems, plants);
  assert.ok(corr.byBioId['fruto-bergamota-mimosa'], 'Bergamota photo must correlate to planted Bergamota');
  assert.equal(corr.byBioId['fruto-bergamota-mimosa'].plant.id, 'bergamota-mimosa');
  assert.equal(corr.byBioId['fruto-bergamota-mimosa'].isPlantedOnMap, true);
  assert.ok(corr.byPlantId['amora-grande'].length >= 2, 'Amora Grande must link back to its branch & harvest photos');

  const onlyFungiAndFruits = LoteManager.filterBiodiversity(bioItems, {
    layerState: { fauna: false, insetos: false, flores: false, frutos: true, hortalicas: false, fungos: true, construcoes: false, marcenaria: false }
  });
  assert.equal(onlyFungiAndFruits.length, 24 + 11);

  const correlatedOnly = LoteManager.filterBiodiversity(bioItems, { correlatedOnly: true });
  assert.equal(correlatedOnly.length, stats.correlatedCount);

  // Test editing biodiversity positions, unpinning, merging saved positions, and exporting official CSV
  const sampleBio = Object.assign({}, bioItems[0]);
  LoteManager.setBiodiversityPin(sampleBio, 94.36, 22.14);
  assert.equal(sampleBio.mapa_x, '94.4');
  assert.equal(sampleBio.mapa_y, '22.1');

  const merged = LoteManager.mergeBiodiversityWithSaved(bioItems, [sampleBio]);
  assert.equal(merged.length, bioItems.length);
  assert.equal(merged[0].mapa_x, '94.4');
  assert.equal(merged[0].mapa_y, '22.1');

  const unpinRes = LoteManager.unpinBiodiversityItem(merged, sampleBio.id);
  assert.equal(unpinRes.unpinned, true);
  assert.equal(merged[0].mapa_x, '');
  assert.equal(merged[0].mapa_y, '');

  const exportedUnifiedCsv = LoteManager.toUnifiedLoteCSV(plants, merged);
  const reparsedSplit = LoteManager.splitUnifiedLoteRecords(LoteManager.parseCSV(exportedUnifiedCsv));
  assert.equal(reparsedSplit.plants.length, plants.length);
  assert.equal(reparsedSplit.biodiversity.length, bioItems.length);
  assert.equal(reparsedSplit.biodiversity[0].mapa_x, '');
});







