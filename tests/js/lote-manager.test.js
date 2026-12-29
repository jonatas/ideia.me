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

test('Unified _data/lote.csv exists and parses all 123 plant varieties, 177 photo records, and 10 categories', () => {
  const { unifiedRows, plants, biodiversity } = loadUnifiedSplit();
  const categoriesRaw = fs.readFileSync(CATEGORIES_CSV_PATH, 'utf8');
  const categories = LoteManager.parseCSV(categoriesRaw);

  assert.equal(unifiedRows.length, 300, 'Unified lote.csv should contain 300 total records (123 plants + 177 photos)');
  assert.equal(plants.length, 123, 'Should contain all 123 plant entries');
  assert.equal(biodiversity.length, 177, 'Should contain all 177 biodiversity, fauna, construction & Ateliê entries');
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
  assert.equal(stats.totalVarieties, 123);
  assert.equal(stats.byYear['2022'], 38);
  assert.equal(stats.byYear['2026'], 76);
  assert.equal(stats.pendingConfirmCount, 12);
  assert.equal(stats.pinnedCount, 115);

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
  assert.equal(pinnedOnly.length, 115);
  const unpinnedOnly = LoteManager.filterPlants(plants, { pinned: 'unpinned' });
  assert.equal(unpinnedOnly.length, 8);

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
  assert.equal(reparsedSplit.plants.length, 123);
  assert.equal(reparsedSplit.biodiversity.length, 177);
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
  assert.ok(ids.includes('house-drainage'), '2D LOTE_GEOMETRY must include left-side house-drainage structure feeding the pond');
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
  assert.equal(labelMatches.length, 28, 'All 28 lot structure and boundary SVG text labels (including Pergolado, 5m Tile Dome & Tapered Retaining Wall) must be zoom-normalized');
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

  assert.equal(bioItems.length, 177, 'Should contain 177 curated Paraíso biodiversity, fauna, construction & Ateliê woodwork records');

  const stats = LoteManager.computeBiodiversityStats(bioItems);
  assert.equal(stats.byGroup.fauna, 9);
  assert.equal(stats.byGroup.insetos, 48);
  assert.equal(stats.byGroup.flores, 23);
  assert.equal(stats.byGroup.frutos, 24);
  assert.equal(stats.byGroup.hortalicas, 19);
  assert.equal(stats.byGroup.fungos, 11);
  assert.equal(stats.byGroup.construcoes, 21);
  assert.equal(stats.byGroup.marcenaria, 22);
  assert.ok(stats.correlatedFruitsCount >= 21, 'At least 21 fruit photos must be correlated to planted orchard varieties');
  assert.ok(bioItems.some((b) => b.id === 'fauna-tucano-bico-verde' && b.planta_id === 'abacate-2022'), 'Must include Green-billed Toucan correlated to Abacate');
  assert.ok(bioItems.some((b) => b.id === 'fauna-pavo-mata-atlantica' && b.grupo_id === 'fauna'), 'Must include Red-ruffed Fruitcrow (Pavó)');
  assert.ok(bioItems.some((b) => b.id === 'fungo-veu-de-noiva' && b.grupo_id === 'fungos'), 'Must include Phallus indusiatus bridal veil fungus');
  assert.ok(bioItems.some((b) => b.id === 'domo-geodesico-exterior' && b.grupo_id === 'construcoes'), 'Must include geodesic dome exterior photo');
  assert.ok(bioItems.some((b) => b.id === 'atelie-fachada-espinha-peixe' && b.grupo_id === 'construcoes'), 'Must include Ateliê chevron facade photo');
  assert.ok(bioItems.some((b) => b.id === 'atelie-dome-builder-visao-ar' && b.grupo_id === 'marcenaria'), 'Must include Ateliê Dome-Builder AR jig photo');
  assert.ok(bioItems.some((b) => b.id === 'mariposa-espelho-rothschildia' && b.grupo_id === 'insetos'), 'Must include Rothschildia mirror silk moth');
  assert.ok(bioItems.some((b) => b.id === 'borboleta-oitenta-diaethria' && b.grupo_id === 'insetos'), 'Must include Diaethria clymena 88 butterfly');
  assert.ok(bioItems.some((b) => b.id === 'mariposa-cauda-andorinha-sematura' && b.grupo_id === 'insetos'), 'Must include Sematura lunus swallowtail moth');
  assert.ok(bioItems.some((b) => b.id === 'tesourinha-predadora-doru' && b.grupo_id === 'insetos'), 'Must include Doru luteipes predatory earwig');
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

test('3D Isometric Diorama & First-Person Walkthrough engine builds valid WebGL meshes, terrain elevation, sun vectors and 3D-to-2D projections', () => {
  const Diorama3D = require('../../assets/js/lote-3d-diorama.js');
  const { plants, biodiversity } = loadUnifiedSplit();

  // 1. Polygon containment, real Paraíso GPS pin & 3.00m A-Frame-to-Dome elevation drop invariants
  assert.ok(Diorama3D.PARAISO_GEO_PIN, 'Diorama3D must export official Paraíso GPS pin calibration');
  assert.ok(Math.abs(Diorama3D.PARAISO_GEO_PIN.lat - (-26.6648331)) < 1e-6);
  assert.ok(Math.abs(Diorama3D.PARAISO_GEO_PIN.lon - (-53.6546946)) < 1e-6);

  assert.equal(Diorama3D.isPointInPolygon(100.1, 18.8, Diorama3D.LOT_POLYGON_METERS), true, 'Geodesic Dome center must lie inside lot triangle');
  assert.equal(Diorama3D.isPointInPolygon(20.0, 48.0, Diorama3D.LOT_POLYGON_METERS), false, 'Lower-left exterior dark triangle must lie outside lot');

  const houseFrontBottomElev = Diorama3D.computeTerrainElevation(91.4, 29.8);
  const house6x7UnderfloorElev = Diorama3D.computeTerrainElevation(92.1, 17.8);
  const geodesicDomeElev = Diorama3D.computeTerrainElevation(100.15, 18.85);
  const pergoladoElev = Diorama3D.computeTerrainElevation(105.35, 17.85);
  const bambooElev = Diorama3D.computeTerrainElevation(105.0, 10.0);
  const casinhaElev = Diorama3D.computeTerrainElevation(79.7, 9.8);
  const fogueiraElev = Diorama3D.computeTerrainElevation(70.0, 13.55);
  const atelieElev = Diorama3D.computeTerrainElevation(63.6, 11.2);
  const garageElev = Diorama3D.computeTerrainElevation(102.0, 39.0);
  const palmeiraAzulTopElev = Diorama3D.computeTerrainElevation(107.9, 48.5);
  const upperTriangleElev = Diorama3D.computeTerrainElevation(102.0, 46.5);

  // Shared 2.40m topological valley plateau: Ateliê, Fogueira, Casinha, Porão 6×7m, Domo, Pergolado, and Bambu & Redes
  assert.ok(
    Math.abs(house6x7UnderfloorElev - geodesicDomeElev) < 0.06 &&
    Math.abs(pergoladoElev - geodesicDomeElev) < 0.06 &&
    Math.abs(bambooElev - geodesicDomeElev) < 0.06 &&
    Math.abs(casinhaElev - geodesicDomeElev) < 0.06 &&
    Math.abs(fogueiraElev - geodesicDomeElev) < 0.06 &&
    Math.abs(atelieElev - geodesicDomeElev) < 0.06,
    `Ateliê (${atelieElev.toFixed(2)}m), Fogueira (${fogueiraElev.toFixed(2)}m), Casinha (${casinhaElev.toFixed(2)}m), Porão (${house6x7UnderfloorElev.toFixed(2)}m), Domo (${geodesicDomeElev.toFixed(2)}m), Pergolado (${pergoladoElev.toFixed(2)}m) & Bambu (${bambooElev.toFixed(2)}m) must share the same 2.40m topological level`
  );
  assert.ok(
    Math.abs((houseFrontBottomElev - geodesicDomeElev) - 3.0) < 0.08,
    `Front bottom of 6x6m house (${houseFrontBottomElev.toFixed(3)}m) must sit 3.00m above Porão & Geodesic Dome (${geodesicDomeElev.toFixed(3)}m)`
  );
  assert.ok(
    Math.abs((garageElev - houseFrontBottomElev) - 0.5) < 0.08,
    `Garage (${garageElev.toFixed(3)}m) must sit 0.50m higher than the 6x6m house front (${houseFrontBottomElev.toFixed(3)}m)`
  );
  assert.ok(
    (upperTriangleElev - garageElev) >= 2.85 && (palmeiraAzulTopElev - garageElev) >= 2.95,
    `Upper retaining-wall triangle (${upperTriangleElev.toFixed(2)}m) & Palmeira-Azul apex (${palmeiraAzulTopElev.toFixed(2)}m) must sit ~3.0m above Garage (${garageElev.toFixed(2)}m)`
  );
  assert.ok(
    palmeiraAzulTopElev > garageElev && palmeiraAzulTopElev > houseFrontBottomElev && palmeiraAzulTopElev > atelieElev,
    'Palmeira-Azul (107.9, 48.5) must be the top elevation benchmark of the land'
  );

  // Smooth curve invariant on both side paths (no stairs/cliffs), with Dome-side East path steeper than West path
  for (let z = 30; z > 16; z -= 1) {
    const eastStepDrop = Diorama3D.computeTerrainElevation(96.0, z) - Diorama3D.computeTerrainElevation(96.0, z - 1);
    const westStepDrop = Diorama3D.computeTerrainElevation(87.5, z) - Diorama3D.computeTerrainElevation(87.5, z - 1);
    assert.ok(eastStepDrop >= -0.02 && eastStepDrop <= 0.50, `East Dome-side path must be a smooth ramp without cliff/stairs at Z=${z} (drop=${eastStepDrop.toFixed(3)}m/m)`);
    assert.ok(westStepDrop >= -0.02 && westStepDrop <= 0.36, `West path must be a gentle smooth ramp without cliff/stairs at Z=${z} (drop=${westStepDrop.toFixed(3)}m/m)`);
  }
  const eastMidSlope = Diorama3D.computeTerrainElevation(96.0, 28.5) - Diorama3D.computeTerrainElevation(96.0, 19.2);
  const westMidSlope = Diorama3D.computeTerrainElevation(87.5, 28.5) - Diorama3D.computeTerrainElevation(87.5, 19.2);
  assert.ok(
    eastMidSlope > westMidSlope + 0.45,
    `East path closer to the Dome (${eastMidSlope.toFixed(2)}m drop over Z=28.5->19.2) must be steeper than West path (${westMidSlope.toFixed(2)}m drop)`
  );

  const pondCenterElev = Diorama3D.computeTerrainElevation(98.1, 10.1);
  const pondRimElev = Diorama3D.computeTerrainElevation(93.5, 10.1);
  assert.ok(pondCenterElev < pondRimElev - 0.8, 'Basalt pond basin must be recessed below surrounding hillside terrain');

  // 2. Solar azimuth/altitude & night mode transitions
  const afternoonSun = Diorama3D.computeSunState(15.5);
  const nightSun = Diorama3D.computeSunState(21.0);
  assert.equal(afternoonSun.isNight, false);
  assert.ok(afternoonSun.dir[1] > 0.25, 'Afternoon sun must have positive Y altitude');
  assert.equal(nightSun.isNight, true);
  assert.ok(nightSun.nightBlend > 0.85, '21:00 must trigger warm night window/campfire/dome glow');

  // 3. Full procedural world mesh generation from unified _data/lote.csv
  const world = Diorama3D.buildParaisoWorldMeshes({
    plants,
    biodiversity,
    loteManager: LoteManager,
    layerState: Object.assign({}, LoteManager.DEFAULT_LAYER_STATE, { structures: true, construcoes: true, marcenaria: true }),
    sunHour: 16.0,
    growthYear: 2026,
    selectedPlantId: 'bergamota-mimosa',
    timeSec: 1.5
  });

  assert.ok(world.triangles instanceof Float32Array);
  assert.ok(world.lines instanceof Float32Array);
  assert.ok(world.triVertexCount > 18000, `Expected rich detailed 3D diorama mesh (>18k vertices including 3-floor house, curbed stone paths & stepped pond), got ${world.triVertexCount}`);
  assert.ok(world.lineVertexCount > 1000, `Expected crisp architectural, window mullion & geodesic strut lines (>1000 vertices), got ${world.lineVertexCount}`);
  assert.ok(Diorama3D.WALK_PRESETS.some((p) => p.id === 'lake-facade'), 'WALK_PRESETS must include lake-facade viewpoint facing the 3-floor north house elevation');

  const structTargets = world.pickTargets.filter((t) => t.type === 'structure');
  const plantTargets = world.pickTargets.filter((t) => t.type === 'plant');
  const bioTargets = world.pickTargets.filter((t) => t.type === 'bio');
  assert.equal(structTargets.length, 11, 'All 11 Paraíso constructions (including pergolado-bambu, house-drainage & 5m tile-dome-wip) must be pickable in 3D');
  assert.ok(structTargets.some((t) => t.id === 'house-drainage'), '3D pickTargets must include house-drainage');
  assert.ok(structTargets.some((t) => t.id === 'tile-dome-wip'), '3D pickTargets must include WIP Ø 5m Old-Roof-Tile Dome');
  assert.ok(structTargets.some((t) => t.id === 'pergolado-bambu'), '3D pickTargets must include Pergolado behind Dome');
  const atelieStruct = LoteManager.LOTE_GEOMETRY.structures.find((s) => s.id === 'atelie');
  assert.ok(atelieStruct && atelieStruct.dimensionsMeters.includes('5,0 m') && atelieStruct.description.includes('2 portões'), 'Ateliê metadata must reflect 5.0m height and two mirrored gates');
  const atelieTarget = structTargets.find((t) => t.id === 'atelie');
  assert.ok(atelieTarget && (atelieTarget.y - atelieElev) >= 5.0, '3D Ateliê structure marker must sit above its 5.0m ridge');
  assert.ok(LoteManager.LOTE_GEOMETRY.structures.some((s) => s.id === 'pergolado-bambu'), 'LOTE_GEOMETRY.structures must register pergolado-bambu');
  assert.ok(Diorama3D.WALK_PRESETS.some((p) => p.id === 'pergolado-bambu'), 'WALK_PRESETS must include pergolado-bambu viewpoint');
  assert.ok(Diorama3D.WALK_PRESETS.some((p) => p.id === 'inside-office' && p.floorLevel === 2), 'WALK_PRESETS must include inside-office on Floor 2');
  assert.ok(Diorama3D.WALK_PRESETS.some((p) => p.id === 'tile-dome'), 'WALK_PRESETS must include tile-dome viewpoint');
  assert.ok(plantTargets.length >= 140, `All 142 pinned trees must be pickable in 3D, got ${plantTargets.length}`);
  assert.ok(bioTargets.length >= 150, `All 155 pinned biodiversity items must be pickable in 3D, got ${bioTargets.length}`);

  const bergamotaTarget = plantTargets.find((t) => t.id === 'bergamota-mimosa');
  assert.ok(bergamotaTarget && bergamotaTarget.lines && bergamotaTarget.lines.line1, '3D plant target must carry 4-line botanical plaque metadata for Walk mode');

  // 4. Orthographic & Perspective matrix projection sanity check
  const proj = Diorama3D.mat4Perspective(Math.PI / 3, 16 / 9, 0.25, 220);
  const view = Diorama3D.mat4LookAt([96.5, 4.2, 18.8], [100.15, 3.5, 18.85], [0, 1, 0]);
  const vp = Diorama3D.mat4Multiply(proj, view);
  const screenDome = Diorama3D.projectWorldToScreen(vp, 100.15, 3.5, 18.85, 1280, 720);
  assert.equal(screenDome.visible, true);
  assert.ok(Math.abs(screenDome.x - 640) < 40, 'Looking straight at Dome center must project near horizontal screen center');

  // 5. Verify lote.html includes alternating base-view toggle buttons & diorama stage
  const html = fs.readFileSync(path.join(ROOT, 'lote.html'), 'utf8');
  assert.ok(html.includes('lote-3d-diorama.js'), 'lote.html must load lote-3d-diorama.js');
  assert.ok(html.includes('data-base-view="satellite"'), 'lote.html must include Satélite 2D base layer button');
  assert.ok(html.includes('data-base-view="diorama"'), 'lote.html must include Diorama 3D base layer button');
  assert.ok(html.includes('data-base-view="walk"'), 'lote.html must include Caminhar 3D base layer button');
  assert.ok(html.includes('id="lote-diorama-3d-stage"'), 'lote.html must include #lote-diorama-3d-stage');
});

test('Embedded Cmd-K search, Biodiversity map menu, heartbeat pin bump logic, and shareable URL selection round-trip accurately', () => {
  const Diorama3D = require('../../assets/js/lote-3d-diorama.js');

  // 1. Few-results heartbeat threshold (1..12 items out of full catalog)
  assert.equal(LoteManager.shouldTriggerFewResultsBump(0, 120), false);
  assert.equal(LoteManager.shouldTriggerFewResultsBump(1, 120), true);
  assert.equal(LoteManager.shouldTriggerFewResultsBump(7, 120), true);
  assert.equal(LoteManager.shouldTriggerFewResultsBump(12, 120), true);
  assert.equal(LoteManager.shouldTriggerFewResultsBump(13, 120), false);
  assert.equal(LoteManager.shouldTriggerFewResultsBump(120, 120), false);

  // 2. Heartbeat scale curve strictly capped to 3.0 seconds & reduced-motion accessibility
  assert.equal(Diorama3D.computeHeartbeatScale(0.5, true), 1.55, 'Reduced motion must return static enlarged scale during 3s window');
  assert.equal(Diorama3D.computeHeartbeatScale(3.1, true), 1.0, 'Reduced motion bump must clear to 1.0 after 3 seconds');
  const peakBeat = Diorama3D.computeHeartbeatScale(0.42, false);
  assert.ok(peakBeat > 1.75, `Expected lub-dub second peak > 1.75 during first beat, got ${peakBeat}`);
  assert.equal(Diorama3D.computeHeartbeatScale(3.0, false), 1.0, 'Heartbeat must stop and return 1.0 at 3.0 seconds');
  assert.equal(Diorama3D.computeHeartbeatScale(8.5, false), 1.0, 'Heartbeat must never keep beating past 3.0 seconds');
  assert.equal(Diorama3D.computeHeartbeatScale(-1.0, false), 1.0, 'Inactive negative elapsed time must return 1.0');

  // 3. Shareable URL query parameter serialization & parsing
  const serialized = LoteManager.serializeShareStateToSearch({
    plantIds: ['bergamota-mimosa', 'lichia-bengal', 'bergamota-mimosa'],
    bioIds: ['fauna-tucano-bico-verde'],
    view: 'diorama',
    query: 'bergamota',
    categoria_id: 'citricas',
    bioQuery: '',
    bioGroup: 'fauna'
  });
  assert.ok(serialized.startsWith('?'), 'Non-empty share state must start with ?');
  assert.ok(serialized.includes('plants=bergamota-mimosa,lichia-bengal'), 'Share URL must preserve human-readable comma-separated plant IDs');

  const parsed = LoteManager.parseShareStateFromSearch(serialized);
  assert.deepEqual(parsed.plantIds, ['bergamota-mimosa', 'lichia-bengal']);
  assert.deepEqual(parsed.bioIds, ['fauna-tucano-bico-verde']);
  assert.equal(parsed.view, 'diorama');
  assert.equal(parsed.query, 'bergamota');
  assert.equal(parsed.categoria_id, 'citricas');
  assert.equal(parsed.bioGroup, 'fauna');

  assert.equal(LoteManager.serializeShareStateToSearch({ view: 'satellite', categoria_id: 'all', bioGroup: 'all' }), '', 'Default empty state must produce clean empty query string');

  // 4. Verify unified single Cmd-K search (plants + biodiversity + structures), aligned top HUD icons, and removal of stacked top bars
  const { plants, biodiversity } = loadUnifiedSplit();
  const tucanoSearch = LoteManager.searchUnifiedLoteItems(plants, biodiversity, LoteManager.LOTE_GEOMETRY.structures, { query: 'tucano' });
  assert.ok(tucanoSearch.some((r) => r.kind === 'bio' && r.id === 'fauna-tucano-bico-verde' && r.thumbUrl), 'Unified search must find biodiversity fauna records with thumbnails');
  const domoSearch = LoteManager.searchUnifiedLoteItems(plants, biodiversity, LoteManager.LOTE_GEOMETRY.structures, { query: 'domo' });
  assert.ok(domoSearch.some((r) => r.kind === 'structure' && r.id === 'dome'), 'Unified search must find lot structures');
  assert.ok(domoSearch.some((r) => r.kind === 'bio'), 'Unified search must also find biodiversity/construction photos even when opt-in photo layers are off');
  const bergamotaSearch = LoteManager.searchUnifiedLoteItems(plants, biodiversity, LoteManager.LOTE_GEOMETRY.structures, { query: 'bergamota' });
  assert.ok(bergamotaSearch.some((r) => r.kind === 'plant' && r.id === 'bergamota-mimosa'), 'Unified search must find planted orchard varieties');
  assert.ok(bergamotaSearch.some((r) => r.kind === 'bio' && r.id === 'fruto-bergamota-mimosa'), 'Unified search must surface correlated harvest photos alongside planted trees');

  const html = fs.readFileSync(path.join(ROOT, 'lote.html'), 'utf8');
  assert.ok(html.includes('id="map-cmdk-input"'), 'lote.html must embed unified Cmd-K search input on map');
  assert.equal(html.includes('id="btn-map-bio-menu"'), false, 'Separate Biodiversity search menu must be removed in favor of the single unified search');
  assert.equal(html.includes('<section class="lote-hero'), false, 'Stacked top .lote-hero bar must be removed so the game opens almost full screen');
  assert.ok(html.includes('id="hud-top-actions-toolbar"'), 'lote.html must include aligned top HUD icon toolbar');
  assert.ok(html.includes('id="btn-hud-time"') && html.includes('id="hud-time-popover"'), 'lote.html must include unified Time & Timestamp control');
  assert.ok(html.includes('id="diorama-season"') && html.includes('id="diorama-growth-slider"'), 'lote.html must integrate Season & Growth timeline inside unified Timestamp popover');
  assert.ok(html.includes('id="btn-hud-layers"') && html.includes('id="hud-layers-popover"'), 'lote.html must integrate Layers inside the map/diorama/walk HUD');
  assert.ok(html.includes('id="btn-diorama-settings"') && html.includes('id="btn-diorama-mode"') && html.includes('id="btn-map-fullscreen"'), 'Opções, Caminhar and Tela cheia must be aligned in the top HUD');
  assert.ok(html.includes('id="map-selection-share-bar"'), 'lote.html must include persistent selection & URL share bar on map');
  assert.ok(html.includes('@keyframes lote-pin-heartbeat'), 'lote.html must define cardiac double-bump pin animation');
  assert.ok(html.includes('id="map-point-thumb-tooltip"'), 'lote.html must include hover picture thumbnail tooltip');
  assert.ok(html.includes('id="plant-detail-dialog"'), 'lote.html must include [E] closest plant detail dialog');

  // 5. Closest object resolution on Diorama & Walk modes for [E] inspection
  const sampleProjected = [
    { target: { type: 'plant', id: 'lichia', pinIndex: 0, x: 92, z: 24 }, sx: 610, sy: 340, dist3d: 14.2 },
    { target: { type: 'bio', id: 'fauna-tucano-bico-verde', x: 88, z: 18 }, sx: 480, sy: 290, dist3d: 4.1 },
    { target: { type: 'structure', id: 'dome', x: 100.15, z: 18.85 }, sx: 780, sy: 310, dist3d: 9.0 }
  ];
  const hovOverride = { type: 'structure', id: 'atelie', x: 63.6, z: 11.2 };
  assert.equal(
    Diorama3D.findClosestDioramaTarget(sampleProjected, [], { hoveredTarget: hovOverride, cameraMode: 'isometric', cssW: 1280, cssH: 720 }).id,
    'atelie',
    'Direct hovered target must always take priority for [E] details'
  );
  assert.equal(
    Diorama3D.findClosestDioramaTarget(sampleProjected, [], { cameraMode: 'walk', cssW: 1280, cssH: 720 }).id,
    'fauna-tucano-bico-verde',
    'Walk mode must pick the closest object in front of the walker'
  );
  assert.equal(
    Diorama3D.findClosestDioramaTarget(sampleProjected, [], { cameraMode: 'isometric', pointerLocal: { sx: 775, sy: 312 }, cssW: 1280, cssH: 720 }).id,
    'dome',
    'Isometric mode with pointer inside canvas must pick projected object closest to cursor'
  );
});

test('Species-accurate 3D botanical architecture, young-to-adult ontogeny (2022..2038), and WIP Ø 5m Old-Roof-Tile Dome invariants hold across all 123 varieties', () => {
  const Diorama3D = require('../../assets/js/lote-3d-diorama.js');
  const { plants, biodiversity } = loadUnifiedSplit();

  // 1. WIP Ø 5m Old-Roof-Tile Dome geometry (recalibrated on Dec-2026 UHD Drone Ortho to 66.0, 22.55), +0.95m retaining terrace & red-earth ramp
  const tileDomeStruct = LoteManager.LOTE_GEOMETRY.structures.find((s) => s.id === 'tile-dome-wip');
  assert.ok(tileDomeStruct, 'LOTE_GEOMETRY.structures must register tile-dome-wip');
  assert.ok(Math.abs(tileDomeStruct.r - 25.2) < 0.3, 'Ø 5.0m Old-Roof-Tile Dome must have radius ~25.2px (~2.52m at 10px/m)');
  assert.equal(tileDomeStruct.cx, 660.0);
  assert.equal(tileDomeStruct.cy, 225.5);
  const tileDomeElev = Diorama3D.computeTerrainElevation(66.0, 22.55);
  const atelieYardElev = Diorama3D.computeTerrainElevation(63.6, 11.2);
  const rampMidElev = Diorama3D.computeTerrainElevation(63.1, 17.5);
  assert.ok(
    Math.abs((tileDomeElev - atelieYardElev) - 0.95) < 0.08,
    `Ø 5m Old-Roof-Tile Dome terrace (${tileDomeElev.toFixed(2)}m) must sit ~0.95m above Ateliê/Depósito floor (${atelieYardElev.toFixed(2)}m)`
  );
  assert.ok(
    rampMidElev > atelieYardElev + 0.25 && rampMidElev < tileDomeElev - 0.20,
    `Diagonal red-earth ramp (${rampMidElev.toFixed(2)}m) must smoothly bridge the 2.40m courtyard and 3.35m Tile Dome terrace`
  );

  // 2. Audit every single one of the 123 planted varieties across all 20 botanical archetypes & ontogenetic growth curves!
  const validArchetypes = new Set(Diorama3D.BOTANICAL_ARCHETYPES);
  assert.equal(validArchetypes.size, 20, 'Engine must define 20 distinct botanical 3D architectural archetypes');
  const seenArchetypes = new Set();

  for (const plant of plants) {
    const profile = Diorama3D.classifyPlantArchitecture(plant);
    assert.ok(validArchetypes.has(profile.archetype), `Plant ${plant.id} classified into unknown archetype ${profile.archetype}`);
    assert.ok(profile.habitLabel && profile.leafMorphology, `Plant ${plant.id} must expose botanical habitLabel and leafMorphology`);
    seenArchetypes.add(profile.archetype);

    const o2022 = Diorama3D.computeTreeOntogeny(plant, 2022);
    const o2026 = Diorama3D.computeTreeOntogeny(plant, 2026);
    const o2030 = Diorama3D.computeTreeOntogeny(plant, 2030);
    const o2038 = Diorama3D.computeTreeOntogeny(plant, 2038);

    assert.ok(
      o2022.heightM <= o2026.heightM && o2026.heightM <= o2030.heightM && o2030.heightM <= o2038.heightM,
      `Height of ${plant.id} must grow monotonically from 2022 (${o2022.heightM}m) -> 2038 (${o2038.heightM}m)`
    );
    assert.ok(
      o2026.crownRadiusM <= o2038.crownRadiusM && o2026.trunkRadiusM <= o2038.trunkRadiusM,
      `Crown and trunk of ${plant.id} must thicken monotonically from young to adult`
    );
  }

  assert.equal(seenArchetypes.size, 20, `All 20 botanical archetypes must be actively utilized across the 123 varieties (got ${seenArchetypes.size}: ${[...seenArchetypes].join(', ')})`);

  // 3. Key species morphological & ontogenetic lifecycle checks
  const bergamota = plants.find((p) => p.id === 'bergamota-mimosa');
  const araucaria = plants.find((p) => p.id === 'pinheiro-do-parana');
  const bismarckia = plants.find((p) => p.id === 'palmeira-azul');
  const cacau = plants.find((p) => p.id === 'cacau');
  const jabuticaba = plants.find((p) => p.id === 'jabuticaba-preta');
  const jequitiba = plants.find((p) => p.id === 'jequitiba-branco');
  const babosa = plants.find((p) => p.id === 'babosa-2022');
  const pessego = plants.find((p) => p.id === 'pessego-amarelo');

  assert.equal(Diorama3D.classifyPlantArchitecture(bergamota).archetype, 'citrus-upright');
  assert.equal(Diorama3D.classifyPlantArchitecture(pessego).archetype, 'prunus-vase');
  assert.equal(Diorama3D.classifyPlantArchitecture(bismarckia).archetype, 'bismarckia-fan-palm');
  assert.equal(Diorama3D.classifyPlantArchitecture(jabuticaba).cauliflorous, true, 'Jabuticaba must model trunk cauliflory');
  assert.equal(Diorama3D.classifyPlantArchitecture(cacau).cauliflorous, true, 'Cacau must model trunk/jorquette cauliflory');

  // Young 2026 Cacau sapling vs 2038 adult Cacao tree
  const cacau2026 = Diorama3D.computeTreeOntogeny(cacau, 2026);
  const cacau2038 = Diorama3D.computeTreeOntogeny(cacau, 2038);
  assert.equal(cacau2026.stage, 'sapling');
  assert.equal(cacau2026.hasNurseryStake, true);
  assert.equal(cacau2026.fruitingIntensity, 0, 'Newly planted Nov/2026 Cacau sapling must not bear pods yet in 2026');
  assert.equal(cacau2038.stage, 'adult');
  assert.ok(cacau2038.fruitingIntensity > 0.8, '12-year-old adult Cacau in 2038 must bear abundant cauliflorous pods');

  // Araucaria angustifolia ontogenetic metamorphosis: 110cm (1.10m) juvenile conical whorls in 2026 -> tall self-pruned candelabra umbrella in 2038/2045!
  const arau2026 = Diorama3D.computeTreeOntogeny(araucaria, 2026);
  const arau2038 = Diorama3D.computeTreeOntogeny(araucaria, 2038);
  assert.ok(Math.abs(arau2026.heightM - 1.10) <= 0.02, `Pinheiro-do-Paraná must stand at ~110cm (1.10m) in 2026, got ${arau2026.heightM}m`);
  assert.ok(arau2026.selfPrunedRatio < 0.36, `Juvenile 2026 Araucária must retain low conifer whorls (${arau2026.selfPrunedRatio})`);
  assert.ok(arau2038.selfPrunedRatio > 0.68 && arau2038.heightM > 7.2, `Adult 2038 Araucária must self-prune into tall candelabra crown (${arau2038.heightM}m, ratio=${arau2038.selfPrunedRatio})`);

  // Scale realism, planting-month progression, <50cm 2026 mudas, & 8m/6m/4m/2m Caneleiras surrounding Jequitibá:
  // - Nov/Dez 2026 newly-planted mudas are compact (<= 25cm), while Jan/2026 mudas (other than Jequitibá) are ~21-44cm (< 50cm).
  // - Jequitibá-Branco arrived at 50cm (mudaHeightM = 0.50) in Jan/2026 and reached 140cm (1.40m) in 2026.
  // - The 4 Caneleiras (canela pins #0..#3) surrounding Jequitibá-Branco stand at 8m, 6m, 4m, and 2m in 2026!
  const plants2026 = plants.filter((p) => String(p.ano_base) === '2026');
  assert.ok(plants2026.length >= 70, `Expected >= 70 varieties planted in 2026, got ${plants2026.length}`);
  for (const p26 of plants2026) {
    const onto26 = Diorama3D.computeTreeOntogeny(p26, 2026, 0);
    if (p26.id === 'jequitiba-branco') {
      assert.equal(onto26.mudaHeightM, 0.50, 'Jequitibá-Branco must arrive as a 50cm (0.50m) muda');
      assert.ok(
        Math.abs(onto26.heightM - 1.40) <= 0.02,
        `Jequitibá-Branco must stand at ~140cm (1.40m) in 2026, got ${onto26.heightM}m`
      );
    } else if (p26.id === 'manga-haden') {
      assert.ok(
        Math.abs(onto26.heightM - 1.80) <= 0.02 && onto26.stage === 'juvenile',
        `Manga Haden must honor its field-measured 1.80m juvenile crown in 2026, got ${onto26.heightM}m (${onto26.stage})`
      );
    } else if (p26.id === 'manga-palmer') {
      assert.ok(
        Math.abs(onto26.heightM - 0.50) <= 0.02,
        `Manga Palmer must honor its field-measured 0.50m sapling height in 2026, got ${onto26.heightM}m`
      );
    } else {
      assert.ok(
        onto26.mudaHeightM <= 0.25 && onto26.heightM < 0.50,
        `2026-planted variety ${p26.id} (${p26.plantio}) must be a compact muda < 50cm in 2026, got heightM=${onto26.heightM}m (muda=${onto26.mudaHeightM}m)`
      );
      if (p26.plantio === 'Nov/2026' || p26.plantio === 'Dez/2026') {
        assert.ok(
          onto26.heightM <= 0.26,
          `Newly planted ${p26.plantio} muda ${p26.id} must be extra compact (<= 26cm), got ${onto26.heightM}m`
        );
      }
    }
  }

  // Compound planting-month schedule ('Jan/2026 e Nov/2026') differentiates older Jan pin from newer Nov pin
  const cerejaRG = plants.find((p) => p.id === 'cereja-do-rio-grande');
  assert.ok(
    Diorama3D.computeTreeOntogeny(cerejaRG, 2026, 0).heightM > Diorama3D.computeTreeOntogeny(cerejaRG, 2026, 1).heightM + 0.06,
    'Jan/2026 pin #0 of Cereja-do-Rio-Grande must be taller than Nov/2026 pin #1'
  );

  // Caneleiras surrounding Jequitibá-Branco (pins #0..#3) must stand at 8m, 6m, 4m, and 2m in 2026!
  const canela = plants.find((p) => p.id === 'canela');
  assert.ok(canela, 'canela must exist in _data/lote.csv');
  const canelaSurroundHeights = [0, 1, 2, 3]
    .map((idx) => Diorama3D.computeTreeOntogeny(canela, 2026, idx).heightM)
    .sort((a, b) => b - a);
  assert.deepEqual(
    canelaSurroundHeights,
    [8.0, 6.0, 4.0, 2.0],
    `Four Caneleiras surrounding Jequitibá-Branco must measure 8m, 6m, 4m, and 2m in 2026 (got ${canelaSurroundHeights.join(', ')})`
  );

  const pupunha = plants.find((p) => p.id === 'palmito-pupunha');
  const jucara = plants.find((p) => p.id === 'palmeira-jucara');
  const macaEva = plants.find((p) => p.id === 'maca-eva');
  const jeq2045 = Diorama3D.computeTreeOntogeny(jequitiba, 2045);
  const arau2045 = Diorama3D.computeTreeOntogeny(araucaria, 2045);
  const pup2045 = Diorama3D.computeTreeOntogeny(pupunha, 2045);
  const juc2045 = Diorama3D.computeTreeOntogeny(JucaraOrCheck(jucara), 2045);
  const bis2045 = Diorama3D.computeTreeOntogeny(bismarckia, 2045);
  const berg2045 = Diorama3D.computeTreeOntogeny(bergamota, 2045);
  const maca2045 = Diorama3D.computeTreeOntogeny(macaEva, 2045);

  function JucaraOrCheck(item) {
    assert.ok(item, 'palmeira-jucara must exist in _data/lote.csv');
    return item;
  }

  assert.ok(Diorama3D.computeTreeOntogeny(babosa, 2038).heightM < 0.65);
  assert.ok(Diorama3D.computeTreeOntogeny(jequitiba, 2038).heightM > 14.5, 'Jequitibá-Branco must exceed 14.5m by 2038');
  assert.ok(jeq2045.heightM > 18.0 && arau2045.heightM > 16.5, `Emergent Jequitibá (${jeq2045.heightM}m) & Pinheiro (${arau2045.heightM}m) must soar above 16.5-19m by 2045`);
  assert.ok(
    pup2045.heightM > 12.0 && juc2045.heightM > 11.0 && bis2045.heightM > 9.8,
    `Tall Palms (Pupunha=${pup2045.heightM}m, Juçara=${juc2045.heightM}m, Palmeira-Azul=${bis2045.heightM}m) must tower well above orchard trees`
  );
  assert.ok(
    jeq2045.heightM > pup2045.heightM && arau2045.heightM > pup2045.heightM && bis2045.heightM > berg2045.heightM * 2.3 && maca2045.heightM < 4.3,
    'Stratified canopy order must hold: Emergent Giants (Jequitibá, Pinheiro) > Tall Palms > Orchard Fruit Trees'
  );

  // 4. Verify WebGL mesh generation across young (2022), current (2026), mature (2038), and emergent canopy (2045) timelines without any NaN vertices
  for (const yr of [2022, 2026, 2038, 2045]) {
    const w = Diorama3D.buildParaisoWorldMeshes({
      plants,
      biodiversity,
      loteManager: LoteManager,
      layerState: Object.assign({}, LoteManager.DEFAULT_LAYER_STATE, { structures: true, construcoes: true, marcenaria: true }),
      sunHour: 15.5,
      growthYear: yr,
      timeSec: 1.0
    });
    assert.ok(w.triVertexCount > 16000, `World at growthYear=${yr} must generate rich geometry, got ${w.triVertexCount}`);
    for (let i = 0; i < w.triangles.length; i += 97) {
      assert.ok(Number.isFinite(w.triangles[i]), `Non-finite triangle float at index ${i} in year ${yr}`);
    }
  }
});

test('Walkable multi-floor doorways, decks, and internal staircases allow entering first floor without falling and climbing upstairs to second floor & lake balcony', () => {
  const Diorama3D = require('../../assets/js/lote-3d-diorama.js');

  // 1. Round-trip House local <-> world coordinate transforms
  const worldPt = Diorama3D.fromHouseLocal(1.1, 6.45);
  const localBack = Diorama3D.toHouseLocal(worldPt.x, worldPt.z);
  assert.ok(Math.abs(localBack.lx - 1.1) < 1e-6 && Math.abs(localBack.lz - 6.45) < 1e-6);

  // 2. Walking from South Reading Terrace (outdoor floorLevel = 0) straight through the South Sliding Door into 1º Andar MUST NOT fall!
  const southPatioStart = Diorama3D.fromHouseLocal(0.95, 7.25);
  let state = { x: southPatioStart.x, z: southPatioStart.z, floorLevel: 0 };
  assert.ok(Diorama3D.resolveWalkerSurface(state).y >= 5.40, 'South Reading Terrace outside door must sit at ~5.44m');

  for (let lz = 6.8; lz >= -5.6; lz -= 0.8) {
    const nextW = Diorama3D.fromHouseLocal(0.95, lz);
    state = Diorama3D.stepWalkerState(state, nextW.x, nextW.z);
    assert.ok(
      state.elevation >= 5.40,
      `Walker entering South Sliding Door must NEVER fall through the 5.42m floor at lz=${lz.toFixed(1)} (got y=${state.elevation}m, floorLevel=${state.floorLevel})`
    );
  }
  assert.equal(state.floorLevel, 2, 'Walker inside main living & Home Office must be on floorLevel 2 (1º Andar)');

  // 3. Climbing UPSTAIRS via the 95°-rotated Transverse Tansu Bookshelf Stairs (lz = -0.70, lx: -2.65 -> +0.20) from 1º Andar (5.42m) to 2º Andar (7.94m)!
  const stairEntry = Diorama3D.fromHouseLocal(-2.65, -0.70);
  state = Diorama3D.stepWalkerState(state, stairEntry.x, stairEntry.z);
  let prevElev = state.elevation;
  for (let lx = -2.35; lx <= 0.25; lx += 0.42) {
    const nextStair = Diorama3D.fromHouseLocal(lx, -0.68);
    state = Diorama3D.stepWalkerState(state, nextStair.x, nextStair.z);
    assert.ok(state.elevation >= prevElev - 0.01, `Climbing 95°-rotated Tansu stairs must ascend monotonically at lx=${lx.toFixed(2)} (${prevElev} -> ${state.elevation})`);
    prevElev = state.elevation;
  }
  assert.equal(state.floorLevel, 3, 'Reaching the top of the 95°-rotated Tansu stairs must transition walker to floorLevel 3 (2º Andar • Mezanino & Varanda)');
  assert.ok(Math.abs(state.elevation - 7.94) < 0.05, `2º Andar loft floor must sit at ~7.94m, got ${state.elevation}m`);

  // Walk out through the open Upstairs Balcony Door onto the 3rd-Floor Panoramic Tempered-Glass Lake Balcony (lz = -6.8)
  const midLoft = Diorama3D.fromHouseLocal(0.4, -5.5);
  state = Diorama3D.stepWalkerState(state, midLoft.x, midLoft.z);
  const onBalcony = Diorama3D.fromHouseLocal(0.4, -6.85);
  state = Diorama3D.stepWalkerState(state, onBalcony.x, onBalcony.z);
  assert.equal(state.floorLevel, 3, 'Walking onto the 3rd-floor Lake Glass Balcony must stay safely on floorLevel 3');
  assert.ok(Math.abs(state.elevation - 7.94) < 0.05);

  // Tempered-glass railing at lz = -7.20 must prevent falling off the 3rd-floor balcony
  const beyondRail = Diorama3D.fromHouseLocal(0.4, -8.5);
  state = Diorama3D.stepWalkerState(state, beyondRail.x, beyondRail.z);
  assert.equal(state.floorLevel, 3);
  assert.ok(Diorama3D.toHouseLocal(state.x, state.z).lz >= -7.21, 'Tempered-glass balcony railing must stop walker safely at lz >= -7.20');

  // 4. Descending back DOWN the 95°-rotated Tansu Stairs to 1º Andar (5.42m), then DOWN the adjacent Right-to-Left Porão Stairs to Subsolo (2.44m)!
  state = Diorama3D.stepWalkerState(state, midLoft.x, midLoft.z);
  const topTansu = Diorama3D.fromHouseLocal(0.10, -0.68);
  state = Diorama3D.stepWalkerState(state, topTansu.x, topTansu.z);
  for (let lx = -0.35; lx >= -2.60; lx -= 0.45) {
    const pDn = Diorama3D.fromHouseLocal(lx, -0.68);
    state = Diorama3D.stepWalkerState(state, pDn.x, pDn.z);
  }
  assert.equal(state.floorLevel, 2, 'Walking down the 95°-rotated Tansu stairs must return cleanly to 1º Andar (floorLevel 2)');

  // Descend West Porão Stairs 50cm parallel to the West wall (lx = -2.56, lz: -1.32 -> -4.55) with hinged hatch open into Subsolo (2.44m)!
  const topPoraoStair = Diorama3D.fromHouseLocal(-2.56, -1.32);
  state = Diorama3D.stepWalkerState(state, topPoraoStair.x, topPoraoStair.z, { poraoHatchOpen: true });
  for (let lz = -1.75; lz >= -4.55; lz -= 0.50) {
    const pSub = Diorama3D.fromHouseLocal(-2.56, lz);
    state = Diorama3D.stepWalkerState(state, pSub.x, pSub.z, { poraoHatchOpen: true });
  }
  assert.equal(state.floorLevel, 1, 'Descending West-wall-parallel interior staircase must arrive in Subsolo / Porão (floorLevel 1)');
  assert.ok(Math.abs(state.elevation - 2.44) < 0.05, `Subsolo / Porão floor must be flat at 2.44m, got ${state.elevation}m`);

  // Climb back UP from Subsolo (lx = -2.56, lz: -4.45 -> -1.35) to verify two-way Subsolo <-> 1º Andar traversal, then descend again!
  for (let lz = -4.35; lz <= -1.35; lz += 0.50) {
    const pUp1 = Diorama3D.fromHouseLocal(-2.56, lz);
    state = Diorama3D.stepWalkerState(state, pUp1.x, pUp1.z, { poraoHatchOpen: true });
  }
  assert.equal(state.floorLevel, 2, 'Climbing up West-wall-parallel Subsolo stairs must return cleanly to 1º Andar (floorLevel 2)');
  for (let lz = -1.75; lz >= -4.55; lz -= 0.50) {
    const pSub2 = Diorama3D.fromHouseLocal(-2.56, lz);
    state = Diorama3D.stepWalkerState(state, pSub2.x, pSub2.z, { poraoHatchOpen: true });
  }
  assert.equal(state.floorLevel, 1);

  // 5. Walking out North Lake Green French Doors and back in from outdoors without falling or hitting hillside bumps!
  const outNorthPatio = Diorama3D.fromHouseLocal(0.8, -7.35);
  state = Diorama3D.stepWalkerState(state, outNorthPatio.x, outNorthPatio.z);
  assert.equal(state.floorLevel, 0, 'Stepping out North Lake French Doors must transition cleanly to outdoor sandstone patio');
  assert.ok(Math.abs(state.elevation - 2.44) < 0.05);

  const backInSubsolo = Diorama3D.fromHouseLocal(0.8, -6.20);
  state = Diorama3D.stepWalkerState(state, backInSubsolo.x, backInSubsolo.z);
  assert.equal(state.floorLevel, 1, 'Walking back in through North Lake French Doors must enter Subsolo (floorLevel 1)');
  const deepBackSubsolo = Diorama3D.fromHouseLocal(-1.2, -0.40);
  state = Diorama3D.stepWalkerState(state, deepBackSubsolo.x, deepBackSubsolo.z);
  assert.ok(Math.abs(state.elevation - 2.44) < 0.05, 'Deep back of Subsolo must remain completely level at 2.44m');

  // 6. Direct floor switcher helper & raised outdoor decks (Pergolado 2.64m, Bambu & Redes 2.68m, Ateliê 2.44m)
  assert.equal(Diorama3D.changeHouseFloor(state, 3).floorLevel, 3);
  assert.ok(Math.abs(Diorama3D.resolveWalkerSurface({ x: 105.3, z: 18.0, floorLevel: 0 }).y - 2.64) < 0.03, 'Pergolado wooden deck must be walkable at 2.64m');
  assert.ok(Math.abs(Diorama3D.resolveWalkerSurface({ x: 105.0, z: 10.0, floorLevel: 0 }).y - 2.68) < 0.03, 'Bambu & Redes wooden deck must be walkable at 2.68m');
  assert.ok(Math.abs(Diorama3D.resolveWalkerSurface({ x: 63.75, z: 10.9, floorLevel: 0 }).y - 2.44) < 0.03, 'Ateliê concrete slab must be walkable at 2.44m');
});

test('DJI Mini 5 Pro drone pipeline: canopy/height per-pin metrics, 3D CHM anchoring, aerial snapshots, split-compare curtain, and structure calibrator', () => {
  const Diorama3D = require('../../assets/js/lote-3d-diorama.js');

  // 1. Multi-pin canopy diameter (copa_d_m) & height (altura_m) parsing, updating, splicing & CSV round-trip
  const multiCitrus = {
    id: 'bergamota-mimosa',
    nome_popular: 'Bergamota Mimosa (Comum)',
    nome_cientifico: 'Citrus deliciosa',
    familia: 'Rutaceae',
    categoria_id: 'citricas',
    plantio: 'Set/2022',
    ano_base: '2022',
    quantidade: '3',
    mapa_x: '85.8;108.0;81.3',
    mapa_y: '7.9;27.2;27.1',
    copa_d_m: '2.6;;2.1',
    altura_m: '2.9;2.4;2.5'
  };

  const pins = LoteManager.parsePlantPins(multiCitrus);
  assert.equal(pins.length, 3);
  assert.equal(pins[0].copaD, 2.6);
  assert.equal(pins[0].alturaM, 2.9);
  assert.equal(pins[1].copaD, null, 'Empty middle semicolon slot must parse as null');
  assert.equal(pins[1].alturaM, 2.4);
  assert.equal(pins[2].copaD, 2.1);
  assert.equal(pins[2].alturaM, 2.5);

  // Calibrate pin #1 canopy diameter via setPlantPinCanopyMetrics
  LoteManager.setPlantPinCanopyMetrics(multiCitrus, 1, 2.35, undefined);
  assert.equal(multiCitrus.copa_d_m, '2.6;2.35;2.1');
  assert.equal(multiCitrus.altura_m, '2.9;2.4;2.5');

  // Removing pin #0 in trash must splice its copa_d_m & altura_m in lockstep so pin #1 & #2 keep theirs!
  const listCopy = [Object.assign({}, multiCitrus)];
  LoteManager.removePlantOrPinInTrash(listCopy, 'bergamota-mimosa', 0);
  assert.equal(listCopy[0].mapa_x, '108;81.3');
  assert.equal(listCopy[0].copa_d_m, '2.35;2.1');
  assert.equal(listCopy[0].altura_m, '2.4;2.5');

  // Round-trip through unified CSV
  const csvStr = LoteManager.toUnifiedLoteCSV(listCopy, []);
  const reparsed = LoteManager.splitUnifiedLoteRecords(LoteManager.parseCSV(csvStr));
  assert.equal(reparsed.plants[0].copa_d_m, '2.35;2.1');
  assert.equal(reparsed.plants[0].altura_m, '2.4;2.5');

  // 2. 3D Diorama ontogeny anchors directly to drone-measured altura_m & copa_d_m while growing monotonically 2022..2045
  const o22 = Diorama3D.computeTreeOntogeny(multiCitrus, 2022, 0);
  const o26 = Diorama3D.computeTreeOntogeny(multiCitrus, 2026, 0);
  const o32 = Diorama3D.computeTreeOntogeny(multiCitrus, 2032, 0);
  const o45 = Diorama3D.computeTreeOntogeny(multiCitrus, 2045, 0);
  assert.equal(o26.measuredFromDrone, true);
  assert.equal(o26.heightM, 2.9, '2026 height must match drone-measured altura_m (2.9m) on pin #0');
  assert.equal(o26.crownDiameterM, 2.6, '2026 crown diameter must match drone-measured copa_d_m (2.6m) on pin #0');
  assert.equal(o26.crownRadiusM, 1.3);
  assert.ok(
    o22.heightM <= o26.heightM && o26.heightM <= o32.heightM && o32.heightM <= o45.heightM,
    `Drone-anchored height must remain monotonic (${o22.heightM} -> ${o26.heightM} -> ${o32.heightM} -> ${o45.heightM})`
  );
  assert.ok(
    o22.crownRadiusM <= o26.crownRadiusM && o26.crownRadiusM <= o32.crownRadiusM && o32.crownRadiusM <= o45.crownRadiusM,
    `Drone-anchored crown radius must remain monotonic (${o22.crownRadiusM} -> ${o26.crownRadiusM} -> ${o32.crownRadiusM} -> ${o45.crownRadiusM})`
  );

  // 3. Snapshots registry (_data/lote_snapshots.json) & Before/After split-curtain clip geometry
  const snapsPath = path.join(ROOT, '_data/lote_snapshots.json');
  assert.ok(fs.existsSync(snapsPath), '_data/lote_snapshots.json must exist');
  const rawSnaps = JSON.parse(fs.readFileSync(snapsPath, 'utf8'));
  const normalizedSnaps = LoteManager.normalizeSnapshotsList(rawSnaps);
  assert.ok(normalizedSnaps.length >= 1);
  assert.equal(normalizedSnaps[0].id, '2026-base');

  const clip50 = LoteManager.computeSnapshotCompareGeometry(50);
  assert.deepEqual(clip50, { percent: 50, x: -30, y: -30, width: 640, height: 680, dividerX: 610 });
  const clip25 = LoteManager.computeSnapshotCompareGeometry(25);
  assert.equal(clip25.width, 320);
  assert.equal(clip25.dividerX, 290);

  // 4. Structure Calibrator SVG polygon/circle metrics in meters (10 px = 1.0 m)
  const domeStruct = LoteManager.LOTE_GEOMETRY.structures.find((s) => s.id === 'dome');
  const domeMetrics = LoteManager.computeStructureMetricsMeters(domeStruct);
  assert.equal(domeMetrics.type, 'circle');
  assert.ok(Math.abs(domeMetrics.diameterM - 5.96) < 0.05);
  assert.ok(Math.abs(domeMetrics.areaSqMeters - 27.9) < 0.6);

  const pondStruct = LoteManager.LOTE_GEOMETRY.structures.find((s) => s.id === 'wip-pond');
  const pondPts = LoteManager.parseSvgPointsString(pondStruct.points);
  assert.equal(pondPts.length, 4);
  assert.equal(LoteManager.serializeSvgPointsList(pondPts), pondStruct.points);
  const pondMetrics = LoteManager.computeStructureMetricsMeters(pondStruct);
  assert.equal(pondMetrics.type, 'polygon');
  assert.ok(pondMetrics.areaSqMeters > 45 && pondMetrics.areaSqMeters < 55);

  // 5. Shareable URL query parameters for snapshots, split compare & 1:1 canopies
  const snapQuery = LoteManager.serializeShareStateToSearch({
    view: 'satellite',
    canopies: true,
    snapshotId: '2026-12-mini5',
    compareSnapshotId: '2026-base',
    splitPercent: 35
  });
  const parsedSnapState = LoteManager.parseShareStateFromSearch(snapQuery);
  assert.equal(parsedSnapState.canopies, true);
  assert.equal(parsedSnapState.snapshotId, '2026-12-mini5');
  assert.equal(parsedSnapState.compareSnapshotId, '2026-base');
  assert.equal(parsedSnapState.splitPercent, 35);

  // 6. Verify lote.html UI controls & air-gapped Docker ODM skill documentation
  const html = fs.readFileSync(path.join(ROOT, 'lote.html'), 'utf8');
  assert.ok(html.includes('id="lote-snapshot-bar"'), 'lote.html must include aerial snapshot switcher bar');
  assert.ok(html.includes('id="snapshot-split-slider"'), 'lote.html must include Before/After curtain range slider');
  assert.ok(html.includes('id="svg-canopy-rings-layer"'), 'lote.html must include 1:1 canopy rings SVG layer');
  assert.ok(html.includes('data-layer-id="canopies"'), 'lote.html must include Copas 1:1 layer chip');
  assert.ok(html.includes('id="btn-toggle-calibrator"'), 'lote.html must include Calibrar Drone maintenance toggle');
  assert.ok(html.includes('id="lote-drone-calibrator-bar"'), 'lote.html must include drone geometry calibrator bar');
  assert.ok(html.includes('id="edit-copa-d"') && html.includes('id="edit-altura-m"'), 'Edit dialog must include copa_d_m and altura_m inputs');

  const droneSkillPath = path.join(ROOT, '.agents/skills/paraiso-drone-mapper/SKILL.md');
  assert.ok(fs.existsSync(droneSkillPath), 'paraiso-drone-mapper skill must exist');
  const droneSkillMd = fs.readFileSync(droneSkillPath, 'utf8');
  assert.ok(droneSkillMd.includes('--network none'), 'OpenDroneMap Docker workflow must enforce --network none air-gapped execution');
});

// Check the rendered mesh separately from walking logic, which can cross solid scenery.
function mobileMeshBounds(scene, { center, yaw }) {
  const { triangles } = scene.buildParaisoWorldMeshes({
    plants: [], biodiversity: [], layerState: { structures: true }, loteManager: LoteManager, mobile: true, sunHour: 12
  });
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const faces = [];
  for (let i = 0; i < triangles.length; i += 33) {
    if (Math.abs(triangles[i] - center.x) > 6 || Math.abs(triangles[i + 2] - center.z) > 6) continue;
    const points = [i, i + 11, i + 22].map(j => {
      const x = triangles[j] - center.x, z = triangles[j + 2] - center.z;
      return [x * cos + z * sin, triangles[j + 1] - 2.44, z * cos - x * sin];
    });
    faces.push([0, 1, 2].map(k => points.map(p => p[k])));
  }
  return (x, y, z, halfWidth, halfHeight, halfDepth) => faces.some(face =>
    face.every((values, k) => {
      const midpoint = [x, y, z][k], radius = [halfWidth, halfHeight, halfDepth][k];
      return Math.min(...values) < midpoint + radius && Math.max(...values) > midpoint - radius;
    }));
}

test('Ateliê workstations stand on the workshop floor and leave the gate open', () => {
  const scene = require('../../assets/js/lote-3d-diorama.js');
  const shop = scene.SCANNED_ATELIE;
  assert.equal(shop.rollingBench.width, 3.40);
  assert.equal(shop.sawBench.height, 0.86);
  assert.equal(shop.miterSaw.radius, 0.15);
  for (const id of ['atelie-bench', 'atelie-saw', 'atelie-sander']) {
    const preset = scene.WALK_PRESETS.find(p => p.id === id);
    assert.ok(preset, id);
    assert.equal(scene.resolveWalkerSurface(preset).y, 2.44);
  }
  const { center, yaw } = shop;
  let state = { ...center, floorLevel: 0 };
  for (let x = 4.5; x > 2.9; x -= 0.15) {
    state = scene.stepWalkerState(state, center.x + x * Math.cos(yaw) + 1.6 * Math.sin(yaw),
      center.z + x * Math.sin(yaw) - 1.6 * Math.cos(yaw));
    assert.equal(state.floorLevel, 0);
    assert.equal(state.elevation, 2.44);
  }
  const overlaps = mobileMeshBounds(scene, shop);
  assert.ok(!overlaps(3.82, 1, -1.6, 0.2, 0.90, 0.45), 'clear gate');
  assert.ok(overlaps(1.16, 1.04, -2.80, 0.03, 0.01, 0.03), 'rolling bench top');
  assert.ok(overlaps(0.78, 1.26, 3.04, 0.02, 0.02, 0.02), 'miter saw blade');
  assert.ok(overlaps(0.58, 1.27, 0.48, 0.01, 0.01, 0.01), 'sander disc');
});

test('3D LiDAR house scan calibration: true see-through West/East/North/South window cutouts, wall-mounted musical instruments gallery, and music-wall Walk preset', () => {
  const Diorama3D = require('../../assets/js/lote-3d-diorama.js');
  const { plants, biodiversity } = loadUnifiedSplit();

  assert.ok(Diorama3D.SCANNED_HOUSE_INTERIOR, 'Diorama3D must expose SCANNED_HOUSE_INTERIOR registry');
  const wins = Diorama3D.SCANNED_HOUSE_INTERIOR.windows;
  const insts = Diorama3D.SCANNED_HOUSE_INTERIOR.wallInstruments;

  assert.ok(wins.length >= 15, `Expected >= 15 LiDAR-calibrated windows across North, West, West-return, East, and South walls, got ${wins.length}`);
  assert.ok(wins.some((w) => w.id === 'west-panoramic-sofa' && w.wall === 'west'), 'Must include Tall Panoramic West Sofa Window');
  assert.equal(wins.filter((w) => w.id.startsWith('west-clerestory-')).length, 4, 'West wall must place all 4 horizontal clerestory ribbon windows beneath the instrument gallery');
  assert.ok(wins.some((w) => w.id === 'west-setback-eave' && w.wall === 'west-return'), 'West setback return wall must include eave clerestory window above conference passes');
  assert.ok(wins.some((w) => w.id === 'east-panoramic-lake' && w.wall === 'east'), 'East wall must include Tall Panoramic Lake Window');
  assert.equal(wins.filter((w) => w.id.startsWith('east-kitchen-')).length, 3, 'East wall must place the 3 horizontal kitchen windows above stove, counter & sink');
  assert.ok(wins.some((w) => w.id === 'south-west-multipane' && w.wall === 'south'), 'South gable wall must include see-through West multi-pane window');

  assert.equal(insts.length, 11, 'Must model all 11 scanned wall & music-corner instruments with exact reference sizes');
  assert.ok(insts.some((i) => i.id === 'oud-bandolim-amber' && i.lenM === 0.82), 'Must feature the 82cm honey-amber pear-bodied Oud/Mandocello across mullion 1-2');
  assert.ok(insts.some((i) => i.id === 'ukulele-bambu-atelie' && i.lenM === 0.58), 'Must feature the 58cm Ateliê Monobloc Bamboo Ukulele on the West pine wall');
  assert.ok(insts.some((i) => i.id === 'ukulele-mahogany-concert' && i.widthM === 0.20), 'Must feature the 55cm x 20cm waisted mahogany concert ukulele');
  assert.ok(insts.some((i) => i.id === 'handpan-mandala-disc' && i.diameterM === 0.39), 'Must feature the Ø 39cm painted Mandala Handpan disc above West Clerestory #4');
  assert.ok(insts.some((i) => i.id === 'digital-piano-88'), 'Must feature the 88-key digital piano on X-stand below West Clerestories #3 & #4');

  const musicPreset = Diorama3D.WALK_PRESETS.find((p) => p.id === 'music-wall');
  assert.ok(musicPreset && musicPreset.floorLevel === 2, 'WALK_PRESETS must include 1st-person Parede de Instrumentos viewpoint on Floor 2');
  const surf = Diorama3D.resolveWalkerSurface({ x: musicPreset.x, z: musicPreset.z, floorLevel: musicPreset.floorLevel });
  assert.ok(Math.abs(surf.y - 5.42) < 0.03, 'music-wall preset must stand cleanly on the 5.42m 1º Andar hardwood floor');

  const world = Diorama3D.buildParaisoWorldMeshes({
    plants,
    biodiversity,
    loteManager: LoteManager,
    layerState: Object.assign({}, LoteManager.DEFAULT_LAYER_STATE, { structures: true, construcoes: true, marcenaria: true }),
    sunHour: 15.5,
    growthYear: 2026,
    timeSec: 1.0
  });
  for (let i = 0; i < world.triangles.length; i += 31) {
    assert.ok(Number.isFinite(world.triangles[i]), `Non-finite triangle vertex float at index ${i}`);
  }

  const scanSkillPath = path.join(ROOT, '.agents/skills/paraiso-3d-scan-diorama/SKILL.md');
  assert.ok(fs.existsSync(scanSkillPath), 'paraiso-3d-scan-diorama skill must exist');
  const scanSkillMd = fs.readFileSync(scanSkillPath, 'utf8');
  assert.ok(scanSkillMd.includes('10 cm') && scanSkillMd.includes('deferredWindowQuads'), '3D scan diorama skill must document 10cm orthographic grid extraction and see-through window cutouts');
});

test('Stone car driveway ramp alongside tapered basalt retaining wall (2.95m left at X=112.1 -> 0.30m right at X=88.0 -> Estrada Leste) & 2D/3D front LiDAR proportions hold', () => {
  const Diorama3D = require('../../assets/js/lote-3d-diorama.js');

  const leftFromHouse = Diorama3D.computeRetainingWallRampProfile(111.9);
  const midWall = Diorama3D.computeRetainingWallRampProfile(96.0);
  const rightFromHouse = Diorama3D.computeRetainingWallRampProfile(88.0);

  assert.equal(leftFromHouse.wallHeightM, 2.95, `Left end of retaining wall from house (X=111.9, Divisa Jair) must start at 2.95m, got ${leftFromHouse.wallHeightM}m`);
  assert.equal(rightFromHouse.wallHeightM, 0.30, `Right end of retaining wall from house (X=88.0) must end at 0.30m, got ${rightFromHouse.wallHeightM}m`);
  assert.ok(leftFromHouse.wallZ >= 47.1 && rightFromHouse.wallZ >= 41.2, 'Basalt retaining wall must reflect LiDAR-scanned deep ~9.5m garage alignment');
  assert.ok(
    leftFromHouse.wallHeightM > midWall.wallHeightM && midWall.wallHeightM > rightFromHouse.wallHeightM,
    `Retaining wall height must taper monotonically from 2.95m -> ${midWall.wallHeightM}m -> 0.30m`
  );
  assert.ok(
    Math.abs(leftFromHouse.rampY - 5.90) < 0.02 && Math.abs(rightFromHouse.rampY - 8.60) < 0.02,
    `Stone ramp alongside wall must climb from 5.90m (${leftFromHouse.rampY}m) up to 8.60m (${rightFromHouse.rampY}m)`
  );

  // Western flare into Estrada Leste (X=88.0 -> 84.2) climbs final 0.35m (8.60m -> 8.95m) flush into the +3.0m road
  const rampCrestY = Diorama3D.evaluateStoneCarRampSurfaceY(88.2, 39.5);
  const streetEntryY = Diorama3D.evaluateStoneCarRampSurfaceY(84.4, 37.2);
  assert.ok(rampCrestY >= 8.55 && streetEntryY >= 8.90, `Street flare must climb smoothly from ${rampCrestY}m to ${streetEntryY}m street level`);

  // Walk mode follows the stone car ramp smoothly from garage bay (5.97m) up past the Island & Cedros to Estrada Leste (~9.00m)
  let walker = { x: 111.5, z: 45.2, floorLevel: 0 };
  const startSurf = Diorama3D.resolveWalkerSurface(walker);
  walker = Diorama3D.stepWalkerState(walker, 95.0, 41.2);
  const midSurf = Diorama3D.resolveWalkerSurface(walker);
  walker = Diorama3D.stepWalkerState(walker, 84.5, 37.3);
  const topSurf = Diorama3D.resolveWalkerSurface(walker);
  assert.ok(
    startSurf.y < midSurf.y && midSurf.y < topSurf.y && (topSurf.y - startSurf.y) > 2.85,
    `Walker climbing stone car ramp must ascend ~3.0m smoothly (${startSurf.y}m -> ${midSurf.y}m -> ${topSurf.y}m)`
  );

  // Verify 2D map structures & scanned South Front Sliding Door registry match the new 3D LiDAR proportions
  assert.ok(
    Diorama3D.SCANNED_HOUSE_INTERIOR.windows.some((w) => w.id === 'south-front-sliding-door' && w.wall === 'south'),
    'SCANNED_HOUSE_INTERIOR must register the calibrated South Front Sliding Glass Door'
  );
  const garage2d = LoteManager.LOTE_GEOMETRY.structures.find((s) => s.id === 'garage');
  const island2d = LoteManager.LOTE_GEOMETRY.structures.find((s) => s.id === 'stone-island-stairs');
  assert.ok(garage2d && garage2d.points.includes('1121,472.5'), '2D Garage polygon must reflect deep 47.25m LiDAR retaining wall corner');
  assert.ok(
    garage2d && garage2d.points.includes('1016,372 1118.5,397.3 1121,472.5') && !garage2d.points.includes('1094,371'),
    '2D Garage polygon must follow the straight North garage division line without distorted NE curve vertices'
  );
  assert.ok(island2d && island2d.points.includes('1002.5,380.5'), '2D Island polygon must reflect expanded 100.25m East nose');

  // Verify Garage Suspended Flowers Wire System (2 main posts <-> stone wall) & 5 small Jasmine car-shade posts in 3D + 2D SVG
  assert.ok(Diorama3D.GARAGE_SUSPENDED_ARBOR, 'Diorama3D must expose GARAGE_SUSPENDED_ARBOR registry');
  assert.equal(Diorama3D.GARAGE_SUSPENDED_ARBOR.mainPosts.length, 2, 'Garage suspended flowers system must have 2 main wire-coordinating posts');
  assert.equal(Diorama3D.GARAGE_SUSPENDED_ARBOR.jasminePosts.length, 5, 'Garage car-shade trellis must have 5 small jasmine posts on the north side of the car');
  const mp0 = Diorama3D.GARAGE_SUSPENDED_ARBOR.mainPosts[0];
  const mp1 = Diorama3D.GARAGE_SUSPENDED_ARBOR.mainPosts[1];
  const lineDx = mp1.x - mp0.x;
  const lineDz = mp1.z - mp0.z;
  const lineLen = Math.hypot(lineDx, lineDz);
  assert.ok(lineDx > 0 && lineDz > 0 && lineLen > 5.0, 'Garage division arbor line must advance monotonically in +x and +z');
  const orderedArborPosts = [mp0, ...Diorama3D.GARAGE_SUSPENDED_ARBOR.jasminePosts, mp1];
  let maxArborPerpDist = 0;
  for (let i = 0; i < orderedArborPosts.length; i++) {
    const pt = orderedArborPosts[i];
    const perpDist = Math.abs((pt.x - mp0.x) * lineDz - (pt.z - mp0.z) * lineDx) / lineLen;
    if (perpDist > maxArborPerpDist) maxArborPerpDist = perpDist;
    if (i > 0) {
      const prev = orderedArborPosts[i - 1];
      assert.ok(
        pt.x > prev.x && pt.z > prev.z,
        `Garage arbor post #${i} (${pt.x}, ${pt.z}) must have monotonically increasing x and z after (${prev.x}, ${prev.z})`
      );
    }
  }
  assert.ok(
    maxArborPerpDist < 0.12,
    `All garage mainPosts and 5 jasminePosts follow the curved eastThroatBorder garage division line (max perp dist ${maxArborPerpDist.toFixed(4)}m < 0.12m)`
  );
  assert.ok(Diorama3D.GARAGE_SUSPENDED_ARBOR.wireCount >= 5 && Diorama3D.GARAGE_SUSPENDED_ARBOR.suspendedFlowerBaskets >= 6, 'Must model tensioned wires to stone wall and suspended flower baskets');
  const loteHtml = fs.readFileSync(path.join(ROOT, 'lote.html'), 'utf8');
  assert.ok(loteHtml.includes('id="garage-suspended-flowers-arbor"'), '2D SVG map must render the garage suspended flowers wires and 5 jasmine car-shade posts');
});

test('Cedro-Português (Cupressus lusitanica) models 9 5m 2021 front-house screen trees and 20 Jan/2026 mudas at 0.5m along Divisa Jair to Pergolado', () => {
  const Diorama3D = require('../../assets/js/lote-3d-diorama.js');
  const { plants } = loadUnifiedSplit();

  const cedro2021 = plants.find((p) => p.id === 'cedro-portugues-2021');
  const cedroJair = plants.find((p) => p.id === 'cedro-portugues-divisa-jair');
  assert.ok(cedro2021, 'cedro-portugues-2021 must exist in _data/lote.csv');
  assert.ok(cedroJair, 'cedro-portugues-divisa-jair must exist in _data/lote.csv');

  // 1. 9 trees planted in 2021 next to the flower island in front of the house, all 5.0m tall in 2026
  const pinsFront = LoteManager.parsePlantPins(cedro2021);
  assert.equal(pinsFront.length, 9, 'Front-house 2021 Cedro-Português row must have 9 trees');
  for (let i = 0; i < pinsFront.length; i++) {
    const onto = Diorama3D.computeTreeOntogeny(cedro2021, 2026, i);
    assert.equal(onto.archetype, 'cupressus-pyramid');
    assert.equal(onto.heightM, 5.0, `Front Cedro-Português #${i + 1} must stand at 5.0m in 2026`);
    assert.ok(Diorama3D.isPointInPolygon(pinsFront[i].x, pinsFront[i].y), `Front Cedro-Português #${i + 1} must sit inside lot polygon`);
  }

  // 2. 20 mudas planted in Jan/2026 along Divisa Jair (108.6, 6.0 -> 112.79, 54.8) from corner (Z~38.4) to Pergolado (Z~19.4) at 0.5m setback
  const pinsJair = LoteManager.parsePlantPins(cedroJair);
  assert.equal(pinsJair.length, 20, 'Divisa Jair Jan/2026 Cedro-Português row must have 20 mudas');
  for (let j = 0; j < pinsJair.length; j++) {
    const pt = pinsJair[j];
    const ontoJ = Diorama3D.computeTreeOntogeny(cedroJair, 2026, j);
    assert.ok(ontoJ.heightM < 0.50, `Jan/2026 Cedro-Português muda #${j + 1} must be <50cm in 2026 (${ontoJ.heightM}m)`);
    // Perpendicular distance to Divisa Jair line (108.6, 6.0) -> (112.79, 54.8)
    const dx = 4.19, dz = 48.8, len = Math.hypot(dx, dz);
    const perpDist = Math.abs((pt.x - 108.6) * dz - (pt.y - 6.0) * dx) / len;
    assert.ok(Math.abs(perpDist - 0.50) <= 0.06, `Divisa Jair muda #${j + 1} must sit ~0.50m inside Divisa Jair at 0.1m grid precision (got ${perpDist.toFixed(3)}m)`);
  }
});

test('3D LiDAR exterior scans (lado_casa, fogueira, casinha) calibrate D-shaped Lago de Pedra, Meia-Lua amphitheater, open Casinha veranda & SW Bottle Pavilion across 3D and 2D', () => {
  const Diorama3D = require('../../assets/js/lote-3d-diorama.js');
  const zones = Diorama3D.SCANNED_EXTERIOR_ZONES;
  assert.ok(zones && zones.ladoCasa && zones.fogueira && zones.casinha, 'Diorama3D must export SCANNED_EXTERIOR_ZONES for all 3 exterior LiDAR scans');

  // 1. lado_casa: D-shaped stepped basalt lake + Ø 2.0m East peninsula alcove + Y-fork apex (100.35, 26.45)
  assert.equal(zones.ladoCasa.pondShape, 'd-stadium-stepped-basalt');
  assert.ok(zones.ladoCasa.eastPeninsulaAlcove.radiusM >= 0.95 && zones.ladoCasa.eastPeninsulaAlcove.x > 101.5);
  assert.ok(Diorama3D.computeTerrainElevation(101.2, 10.1) < Diorama3D.computeTerrainElevation(93.5, 10.1) - 0.8, 'Expanded D-shaped lake basin must stay recessed while keeping West promenade flat at 2.40m');

  // 2. fogueira: Ø 1.16m fire pit + ~9.6m x 1.12m 4-course curved Meia-Lua dry-stone retaining wall + 2 carved diamonds on Ateliê center pier
  assert.ok(zones.fogueira.meiaLuaRetainingWall.spanMeters >= 9.0 && zones.fogueira.meiaLuaRetainingWall.heightMeters >= 1.05);
  assert.equal(zones.fogueira.meiaLuaRetainingWall.courses, 4);
  assert.equal(zones.fogueira.atelieCenterPierDiamonds, 2);

  // 3. casinha: recessed room + NE 11-baluster covered veranda + West walkway shrine pillar + SW Brick & Bottle Pavilion
  assert.equal(zones.casinha.footprintLayout, 'open-kitchen-west-hall');
  assert.ok(zones.casinha.verandaBalusters >= 10);
  assert.ok(zones.casinha.swBrickBottlePavilion.slabHeightM >= 1.80 && zones.casinha.swBrickBottlePavilion.bottleWallHeightM >= 1.00);

  // 4. 2D proportional SVG & LOTE_GEOMETRY metadata reflect the 3 exterior LiDAR scans
  const pond2d = LoteManager.LOTE_GEOMETRY.structures.find((s) => s.id === 'wip-pond');
  const casinha2d = LoteManager.LOTE_GEOMETRY.structures.find((s) => s.id === 'casinha');
  const fogueira2d = LoteManager.LOTE_GEOMETRY.structures.find((s) => s.id === 'patio-circle');
  assert.ok(pond2d && pond2d.dimensionsMeters.includes('7,8 m × 8,0 m'), '2D Lago de Pedra metadata must reflect scanned 7.8m x 8.0m D-shaped basin');
  assert.ok(casinha2d && casinha2d.description.includes('balaustrada'), '2D Casinha metadata must describe the NE colonnette balustrade veranda');
  assert.ok(fogueira2d && fogueira2d.cx === 706.5 && fogueira2d.dimensionsMeters.includes('9,6 m'), '2D Área do Fogo metadata must reflect UHD-calibrated 70.65m fire pit & 9.6m Meia-Lua wall');

  const loteHtml = fs.readFileSync(path.join(ROOT, 'lote.html'), 'utf8');
  assert.ok(loteHtml.includes('A 10.2 10.2 0 0 0 1025.5 129.5'), '2D SVG wip-pond must render the semicircular East stone peninsula alcove');
  assert.ok(loteHtml.includes('cx="706.5" cy="138.5"'), '2D SVG patio-circle must render the UHD-calibrated fire pit center at (706.5, 138.5)');

  // 5. Updated 10cm-grid LiDAR scans + Dec-2026 UHD Drone Orthophoto recalibration
  assert.ok(zones.circolozao && zones.circolozao.portholeCount === 5, 'Circolozao 360° scan must register all 5 sunburst porthole windows');
  assert.ok(Math.abs(zones.circolozao.fittedMeanRadiusM - 2.52) < 0.03, 'Circolozao fitted mean wall radius must match Ø 5.04m');
  assert.equal(zones.fogueira.atelieCenterPierEmblem, 'carved-pentagram-diamond-plus-apex-triangle');
  assert.equal(zones.fogueira.atelieInterior.walkInNwAlcove.slattedPineDoorSlats, 14);
  assert.equal(zones.casinha.blueRoofFascia, true);
  assert.equal(zones.casinha.neHardwoodKitchenDeck.northColonialWindowPanes, 24);

  // Walkability inside Ateliê NW alcove (2.44m), Casinha West/NE verandas (2.44m), and recalibrated Circolozao 5m interior (66.00, 22.55 -> 3.35m via 28.0° ESE portal!)
  assert.ok(Math.abs(Diorama3D.resolveWalkerSurface({ x: 60.15, z: 7.85, floorLevel: 0 }).y - 2.44) < 0.03, 'Ateliê connected NW alcove must be walkable at 2.44m');
  assert.ok(Math.abs(Diorama3D.resolveWalkerSurface({ x: 76.35, z: 10.85, floorLevel: 0 }).y - 2.44) < 0.03, 'Casinha West Woodstove Veranda must be walkable at 2.44m');
  assert.ok(Math.abs(Diorama3D.resolveWalkerSurface({ x: 66.00, z: 22.55, floorLevel: 0 }).y - 3.35) < 0.03, 'Circolozao (Domo de Telhas 5m) interior must be walkable at 3.35m');
  assert.ok(
    zones.circolozao.entranceCenterDeg >= 24.0 && zones.circolozao.entranceCenterDeg <= 34.0,
    `Circolozao entrance (${zones.circolozao.entranceCenterDeg}°) must match 28° ESE portal seen on UHD drone ortho`
  );
  assert.equal(zones.circolozao.entranceJambStyle, 'twin-180deg-u-turn-bullnose-scrolls');
  const entRadTest = zones.circolozao.entranceCenterDeg * Math.PI / 180;
  const stepIntoCircolozao = Diorama3D.stepWalkerState(
    { x: 66.00 + Math.cos(entRadTest) * 2.95, z: 22.55 + Math.sin(entRadTest) * 2.95, floorLevel: 0 },
    66.00 + Math.cos(entRadTest) * 1.85,
    22.55 + Math.sin(entRadTest) * 1.85
  );
  assert.ok(Math.hypot(stepIntoCircolozao.x - 66.00, stepIntoCircolozao.z - 22.55) < 2.00, '28° ESE twin-U-scroll portal of Circolozao must allow walking smoothly inside');
  const blockedBackWall = Diorama3D.stepWalkerState({ x: 66.20, z: 25.45, floorLevel: 0 }, 66.05, 24.90);
  assert.ok(Math.hypot(blockedBackWall.x - 66.00, blockedBackWall.z - 22.55) > 2.65, 'Uphill +Z back wall of Circolozao must block walking through solid stacked-tile masonry');
  assert.ok(Diorama3D.WALK_PRESETS.some((p) => p.id === 'inside-atelie'), 'WALK_PRESETS must include inside-atelie 1st-person viewpoint');
  assert.ok(Diorama3D.WALK_PRESETS.some((p) => p.id === 'casinha-veranda'), 'WALK_PRESETS must include casinha-veranda 1st-person viewpoint');
});

test('Front courtyard cubic Bezier borders (FRONT_COURTYARD_CURVES) weld to Terraço edges and preserve >= 1.00m clear path around Ilha & Escada', () => {
  const Diorama3D = require('../../assets/js/lote-3d-diorama.js');
  const curves = Diorama3D.FRONT_COURTYARD_CURVES;
  assert.ok(curves, 'Diorama3D must export FRONT_COURTYARD_CURVES');

  const { westSBorder, islandBorder, eastThroatBorder, curbHalfWidthM } = curves;
  assert.ok(Array.isArray(westSBorder) && westSBorder.length > 0, 'FRONT_COURTYARD_CURVES.westSBorder must be a non-empty cubic Bezier chain');
  assert.ok(Array.isArray(islandBorder) && islandBorder.length > 0, 'FRONT_COURTYARD_CURVES.islandBorder must be a non-empty cubic Bezier chain');
  assert.ok(Array.isArray(eastThroatBorder) && eastThroatBorder.length > 0, 'FRONT_COURTYARD_CURVES.eastThroatBorder must be a non-empty cubic Bezier chain');
  assert.equal(typeof curbHalfWidthM, 'number', 'FRONT_COURTYARD_CURVES.curbHalfWidthM must be a numeric curb half-width in meters');
  assert.ok(curbHalfWidthM > 0 && curbHalfWidthM < 0.25, `curbHalfWidthM must be positive and realistic (got ${curbHalfWidthM})`);

  // Verify Terraço weld anchors at start of West S-Curve and East Throat chains
  const westStart = westSBorder[0][0];
  const eastStart = eastThroatBorder[0][0];
  assert.ok(
    Array.isArray(westStart) && Math.abs(westStart[0] - 93.39) <= 0.20 && Math.abs(westStart[1] - 31.20) <= 0.20,
    `westSBorder[0][0] must weld directly onto South Terraço front edge (~93.39, ~31.20); got (${westStart && westStart[0]}, ${westStart && westStart[1]})`
  );
  assert.ok(
    Array.isArray(eastStart) && Math.abs(eastStart[0] - 96.65) <= 0.20 && Math.abs(eastStart[1] - 29.85) <= 0.20,
    `eastThroatBorder[0][0] must weld directly onto SE Terraço / Y-fork entrance (~96.65, ~29.85); got (${eastStart && eastStart[0]}, ${eastStart && eastStart[1]})`
  );
  const eastEnd = eastThroatBorder[eastThroatBorder.length - 1][eastThroatBorder[eastThroatBorder.length - 1].length - 1];
  assert.ok(
    Array.isArray(eastEnd) && Math.abs(eastEnd[0] - 111.85) <= 0.20 && Math.abs(eastEnd[1] - 39.73) <= 0.20,
    `eastThroatBorder must expand across the jasmine-covered triangle all the way to the NE garage corner (~111.85, ~39.73); got (${eastEnd && eastEnd[0]}, ${eastEnd && eastEnd[1]})`
  );
  const loteHtml = fs.readFileSync(path.join(__dirname, '../../lote.html'), 'utf8');
  assert.ok(
    !loteHtml.includes('M 965.5 294.0 L 964.0 308.0'),
    'lote.html must not contain the old narrow diagonal stone path fragment (replaced by unified expanded courtyard polygon)'
  );
  assert.ok(
    loteHtml.includes('C 1113.0 389.8, 1101.5 381.8, 1087.5 373.0'),
    'lote.html unified stone-paths polygon must sweep along the expanded outer east curve across the jasmine-covered triangle'
  );

  function sampleCubicBezierChain(segs, stepsPerSeg = 24) {
    const pts = [];
    for (let s = 0; s < segs.length; s++) {
      const seg = segs[s];
      const kStart = s === 0 ? 0 : 1;
      if (seg.length === 2) {
        const [p0, p1] = seg;
        for (let k = kStart; k <= stepsPerSeg; k++) {
          const t = k / stepsPerSeg;
          pts.push([p0[0] + t * (p1[0] - p0[0]), p0[1] + t * (p1[1] - p0[1])]);
        }
      } else {
        const [p0, p1, p2, p3] = seg;
        for (let k = kStart; k <= stepsPerSeg; k++) {
          const t = k / stepsPerSeg;
          const mt = 1 - t;
          const b0 = mt * mt * mt;
          const b1 = 3 * mt * mt * t;
          const b2 = 3 * mt * t * t;
          const b3 = t * t * t;
          pts.push([
            b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0],
            b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1]
          ]);
        }
      }
    }
    return pts;
  }

  function minCenterlineDistance(ptsA, ptsB) {
    let minDist = Infinity;
    for (let i = 0; i < ptsA.length; i++) {
      const ax = ptsA[i][0];
      const az = ptsA[i][1];
      for (let j = 0; j < ptsB.length; j++) {
        const d = Math.hypot(ax - ptsB[j][0], az - ptsB[j][1]);
        if (d < minDist) minDist = d;
      }
    }
    return minDist;
  }

  const westPts = sampleCubicBezierChain(westSBorder, 24);
  const islandPts = sampleCubicBezierChain(islandBorder, 24);
  const eastPts = sampleCubicBezierChain(eastThroatBorder, 24);

  const minWestClearM = minCenterlineDistance(westPts, islandPts) - 2 * curbHalfWidthM;
  const minEastClearM = minCenterlineDistance(eastPts, islandPts) - 2 * curbHalfWidthM;

  assert.ok(
    minWestClearM >= 1.00,
    `Minimum clear inner-border width between westSBorder and islandBorder must be >= 1.00m everywhere (got ${minWestClearM.toFixed(3)}m)`
  );
  assert.ok(
    minEastClearM >= 1.00,
    `Minimum clear inner-border width between eastThroatBorder and islandBorder must be >= 1.00m everywhere (got ${minEastClearM.toFixed(3)}m)`
  );

  // Verify 2D LoteManager structure polygon reflects calibrated fuller Island anchors & crisp grass-vs-stone divider curbs
  const island2d = LoteManager.LOTE_GEOMETRY.structures.find((s) => s.id === 'stone-island-stairs');
  assert.equal(
    island2d && island2d.points,
    '969.8,344.0 993.2,354.2 1002.5,380.5 986.5,399.5 955.8,395.8 962.0,373.0 960.5,357.2',
    '2D stone-island-stairs polygon must match fuller calibrated anchors closer to stairs while preserving 1002.5,380.5 East nose'
  );
  assert.ok(
    loteHtml.includes('id="front-courtyard-grass-stone-curbs"'),
    'lote.html must render crisp white concrete divider lines separating grass and stone across the front courtyard & stairs'
  );
});



test('Default map layers enable Construções and living biodiversity while keeping construction/workshop photo pins opt-in', () => {
  const layers = LoteManager.DEFAULT_LAYER_STATE;
  for (const id of ['construcoes', 'marcenaria']) assert.equal(layers[id], false);
  for (const id of ['structures', 'plants', 'fauna', 'insetos', 'flores', 'frutos', 'hortalicas', 'fungos']) assert.equal(layers[id], true);
});

test('Front-door curved stairs climb flush onto stone car ramp and bamboo organ elements sit in the carved right-hand bank closer to Cedros-Portugueses (IMG_0561.HEIC)', () => {
  const Diorama3D = require('../../assets/js/lote-3d-diorama.js');
  const { plants, biodiversity } = loadUnifiedSplit();

  // 1. Walking forward from the front-door courtyard (X=95.0, Z=35.4) straight up Caminho da Escada onto the stone ramp (Z=40.4)
  //    must climb smoothly ~1.5m to meet the ~7.22m stone car ramp flush without any >0.35m vertical cliff!
  let walker = { x: 95.0, z: 35.4, floorLevel: 0 };
  const startElev = Diorama3D.resolveWalkerSurface(walker).y;
  let prevY = startElev;
  const stairSamplePath = [
    [95.3, 36.0],
    [95.6, 36.6],
    [95.8, 37.3],
    [95.6, 38.0],
    [95.3, 38.7],
    [95.0, 39.35],
    [95.0, 39.85],
    [95.0, 40.45]
  ];
  for (const [nx, nz] of stairSamplePath) {
    walker = Diorama3D.stepWalkerState(walker, nx, nz);
    const curY = walker.elevation;
    assert.ok(curY >= prevY - 0.02, `Front-door stairs must climb monotonically at (${nx}, ${nz}): ${prevY}m -> ${curY}m`);
    assert.ok(curY - prevY <= 0.42, `Front-door stairs must meet the stone ramp flush without any vertical wall jump at (${nx}, ${nz}): +${(curY - prevY).toFixed(3)}m`);
    prevY = curY;
  }
  const rampAt95 = Diorama3D.computeRetainingWallRampProfile(95.0).rampY + 0.068;
  assert.ok(Math.abs(prevY - rampAt95) < 0.02, `Top of front-door stairs must arrive flush on the ${rampAt95}m stone ramp surface (got ${prevY}m)`);
  assert.ok(prevY - startElev > 1.25, `Front-door stairs must climb >1.25m from courtyard (${startElev}m) to ramp (${prevY}m)`);

  // 2. Bamboo organ, horizontal bamboo border log, stone sphere on log & river-pebble cairn sit on the RIGHT (West, X < 94.15) side of the stairs
  //    in the carved embankment shelf closer to the 9 Cedro-Português trees (X = 85..93)!
  const bank = Diorama3D.BAMBOO_ORGAN_CARVED_BANK;
  assert.ok(bank && bank.sideOfFrontDoorStairs === 'right-west-carved-bank');
  assert.ok(bank.organPipesSpanX[1] < bank.stairLandingRampMouthX[0], 'Bamboo organ pipes must sit strictly to the right (west, lower X) of the front-door stairs');
  assert.ok(bank.stoneSphereOnLog.x < bank.organPipesSpanX[0] && bank.riverPebbleCairn.x < bank.stoneSphereOnLog.x, 'Stone sphere and river cairn must continue rightward toward the Portuguese cedars');

  const lowerLawnY = Diorama3D.computeTerrainElevation(93.0, 35.3);
  const carvedShelfY = Diorama3D.computeTerrainElevation(93.0, 37.25);
  const upperCedroShoulderY = Diorama3D.computeTerrainElevation(93.0, 38.65);
  assert.ok(
    carvedShelfY - lowerLawnY >= 0.55 && upperCedroShoulderY - carvedShelfY >= 0.45,
    `Right side of stairs must form a 2-tier carved embankment (${lowerLawnY}m lawn -> ${carvedShelfY}m bamboo shelf -> ${upperCedroShoulderY}m Cedro shoulder)`
  );

  // 3. All 9 front Cedro-Português trees stand on the right (west, X <= 93.2) side of the stairs, and bamboo photo records map to the carved right bank
  const cedros = LoteManager.parsePlantPins(plants.find((p) => p.id === 'cedro-portugues-2021'));
  assert.equal(cedros.length, 9);
  for (const pin of cedros) {
    assert.ok(pin.x <= 93.5, `Front Cedro-Português pin (${pin.x}, ${pin.y}) must stay on the right/west side of Caminho da Escada without blocking the stairs`);
  }
  const organBio = biodiversity.find((b) => b.id === 'atelie-orgao-bambu-cairns-rio');
  const wallOrganBio = biodiversity.find((b) => b.id === 'construcao-muro-pedra-orgao-bambu');
  assert.ok(Number(organBio.mapa_x) >= 91.8 && Number(organBio.mapa_x) <= 102.0, 'atelie-orgao-bambu-cairns-rio pin must sit in the front entrance/ramp bank zone');
  assert.ok(Number(wallOrganBio.mapa_x) >= 91.8 && Number(wallOrganBio.mapa_x) <= 102.0, 'construcao-muro-pedra-orgao-bambu pin must sit in the front entrance/ramp bank zone');
});

test('Conference passes face a reachable first-floor walk preset beside the piano', () => {
  const scene = require('../../assets/js/lote-3d-diorama.js');
  const preset = scene.WALK_PRESETS.find(p => p.id === 'conference-wall');
  const eye = scene.resolveWalkerSurface(preset);
  assert.equal(eye.y, 5.42);
  const rack = scene.fromHouseLocal(-3.42, 0.32);
  const dx = rack.x - preset.x, dz = rack.z - preset.z;
  assert.ok(Math.abs(Math.atan2(dx, -dz) * 180 / Math.PI - preset.yawDeg) < 10);
  assert.ok(Math.abs(Math.atan2(6.49 - eye.y - eye.eyeOffset, Math.hypot(dx, dz)) * 180 / Math.PI - preset.pitchDeg) < 5);
});

test('Live search navigation, Enter focus + nature reset, cross-mode focus plans, WASD diorama pan & SW cache versions stay in sync', () => {
  const csvPath = path.join(ROOT, '_data', 'lote.csv');
  const { plants, biodiversity } = LoteManager.splitUnifiedLoteRecords(
    LoteManager.parseCSV(fs.readFileSync(csvPath, 'utf8'))
  );
  const structures = LoteManager.LOTE_GEOMETRY.structures;

  // 1. Round-trip pinMetersToViewBoxFraction <-> viewBoxFractionToPinMeters
  const frac = LoteManager.pinMetersToViewBoxFraction(95.0, 7.6);
  const back = LoteManager.viewBoxFractionToPinMeters(frac.ratioX, frac.ratioY);
  assert.ok(Math.abs(back.x - 95.0) <= 0.11 && Math.abs(back.y - 7.6) <= 0.11, 'viewBoxFractionToPinMeters must invert pinMetersToViewBoxFraction');

  // 2. Accent-insensitive search + resolveSearchItemFocusTarget across plants, correlated bio items, and structures
  const jequitibaMatches = LoteManager.searchUnifiedLoteItems(plants, biodiversity, structures, { query: 'jequitiba' });
  assert.ok(jequitibaMatches.length >= 1, 'Accent-insensitive search for "jequitiba" must match Jequitibá-Branco');
  const jeqTarget = LoteManager.resolveSearchItemFocusTarget(jequitibaMatches[0], plants, structures);
  assert.equal(jeqTarget.hasCoords, true);
  assert.equal(jeqTarget.kind, 'plant');
  assert.ok(jeqTarget.x > 0 && jeqTarget.y > 0);

  const atelieMatches = LoteManager.searchUnifiedLoteItems(plants, biodiversity, structures, { query: 'atelie', scope: 'structures' });
  assert.ok(atelieMatches.length >= 1, 'Accent-insensitive search for "atelie" must match Ateliê & Marcenaria');
  const atelieTarget = LoteManager.resolveSearchItemFocusTarget(atelieMatches[0], plants, structures);
  assert.equal(atelieTarget.hasCoords, true);
  assert.equal(atelieTarget.kind, 'structure');

  // 3. Cross-mode focus plan frames Satellite 2D >= 2.5x, Diorama 3D <= 10.2m, and Walk 3D on explored point
  const explored = { active: true, x: jeqTarget.x, y: jeqTarget.y, label: jeqTarget.label, kind: jeqTarget.kind, id: jeqTarget.id };
  const satPlan = LoteManager.computeModeSwitchFocusPlan(explored, 'satellite', { currentSatelliteZoom: 1, isMobile: false });
  assert.equal(satPlan.shouldFocus, true);
  assert.ok(satPlan.satelliteZoom >= 2.5, 'Switching back to Satellite 2D must zoom closer (>= 2.5x) onto explored location');

  const dioPlan = LoteManager.computeModeSwitchFocusPlan(explored, 'diorama', { currentSatelliteZoom: 2.55 });
  assert.equal(dioPlan.shouldFocus, true);
  assert.ok(dioPlan.dioramaHalfH <= 10.5, 'Switching to Diorama 3D must zoom closer (<= 10.5m half-height) onto explored location');

  const walkPlan = LoteManager.computeModeSwitchFocusPlan(explored, 'walk', {});
  assert.equal(walkPlan.shouldFocus, true);
  assert.equal(walkPlan.x, jeqTarget.x);
  assert.equal(walkPlan.y, jeqTarget.y);

  // 4. lote.html wires Enter/click to commitUnifiedSearchNavigation (clearing search so all nature remains visible)
  //    and lote/service-worker.js precaches the exact ?v= script URLs referenced in lote.html
  const loteHtml = fs.readFileSync(path.join(ROOT, 'lote.html'), 'utf8');
  assert.ok(loteHtml.includes('function commitUnifiedSearchNavigation('), 'lote.html must define commitUnifiedSearchNavigation');
  assert.ok(loteHtml.includes('function previewNavigateSearchItem('), 'lote.html must define previewNavigateSearchItem');
  assert.ok(loteHtml.includes('id="svg-explored-area-layer"'), 'lote.html must render #svg-explored-area-layer halo');

  const swJs = fs.readFileSync(path.join(ROOT, 'lote', 'service-worker.js'), 'utf8');
  const dioVerMatch = loteHtml.match(/\/assets\/js\/lote-3d-diorama\.js\?v=\d+/);
  const mgrVerMatch = loteHtml.match(/\/assets\/js\/lote-manager\.js\?v=\d+/);
  assert.ok(dioVerMatch && swJs.includes(dioVerMatch[0]), `service-worker.js must precache ${dioVerMatch && dioVerMatch[0]}`);
  assert.ok(mgrVerMatch && swJs.includes(mgrVerMatch[0]), `service-worker.js must precache ${mgrVerMatch && mgrVerMatch[0]}`);
});

test('7-scan detail calibration: Ateliê tools & benches, 2-tier circular stone bench + upper topology, AC green-roof house + Taipa de Pedras, Casinha open space & Maya Border Collie', () => {
  const Diorama3D = require('../../assets/js/lote-3d-diorama.js');
  const { plants, biodiversity } = loadUnifiedSplit();
  const structures = LoteManager.LOTE_GEOMETRY.structures;

  const zones = Diorama3D.SCANNED_EXTERIOR_ZONES;
  assert.ok(zones.fogueira.circularStoneBench && zones.fogueira.circularStoneBench.seatHeightMeters === 0.56, 'Banco Redondo de Pedras must define 0.56m seat tier');
  assert.equal(zones.fogueira.circularStoneBench.earthFilledStoneStairs, true, 'Banco Redondo must be earth-filled behind the crest with stepped stone stairs');
  assert.ok(zones.fogueira.circularStoneBench.toeDistanceFromFireM < 4.60, 'Banco Redondo front toe must sit ~4.42m from the recalibrated fireplace');
  assert.ok(zones.fogueira.circularStoneBench.westAtelieCrestHeightM >= 1.40, 'Banco Redondo backrest must rise closer to Ateliê');
  assert.ok(zones.fogueira.atelieInterior.swMasterCarpentryBench.lengthM === 3.50, 'Ateliê must include 3.50m SW master carpentry workbench');
  assert.ok(zones.fogueira.atelieInterior.centralTableSawIsland, 'Ateliê must include central table-saw island');
  assert.equal(zones.casinha.swBrickBottlePavilion.isAcGreenRoofHouse, true, 'AC little house must feature living green roof');
  assert.equal(zones.casinha.swBrickBottlePavilion.woodenLouverDoorSlats, 16, 'AC little house must include 16-slat louver door');
  assert.equal(zones.casinha.swBrickBottlePavilion.acCondenserUnit, true, 'AC little house must house the split AC condenser');
  assert.ok(zones.casinha.taipaDePedras && Math.abs(zones.casinha.taipaDePedras.lengthM - 5.34) < 0.1, 'Taipa de Pedras must span ~5.34m behind the AC house');
  assert.ok(zones.houseSurrounding && zones.houseSurrounding.mayaDoghouse, 'Casa surroundings must register Maya blue-roofed doghouse');
  assert.ok(Diorama3D.WALK_PRESETS.some((p) => p.id === 'ac-taipa'), 'WALK_PRESETS must expose ac-taipa walkthrough preset');

  // Verify +1.30m earth-filled taipa rise (ZERO drop behind the stones!) from 2.40m fireplace floor up to 5.40m upper orchard ground
  assert.equal(zones.fogueira.circularStoneBench.isEarthFilledTaipa, true, 'Banco Redondo must be marked as an earth-filled taipa');
  assert.ok(zones.fogueira.circularStoneBench.taipaPlateauGainMeters >= 1.30, 'Banco Redondo taipa must gain >= 1.30m above the 2.40m floor');
  for (const angFrac of [0.46, 0.56, 0.64]) {
    const a = angFrac * Math.PI;
    // Ray 83° (0.46*pi) enters the recalibrated Circolozão (66.0, 22.55) 3.35m portal forecourt beyond r=7.5m,
    // while rays 101° and 115° climb continuously up into the 5.40m upper orchard!
    const radii = angFrac < 0.50 ? [3.6, 5.80, 7.25] : [3.6, 5.80, 7.25, 8.75, 11.8];
    const samples = radii.map((r) => Diorama3D.computeTerrainElevation(69.85 - Math.cos(a) * r, 13.65 + Math.sin(a) * r));
    const minCrestGain = angFrac <= 0.58 ? 1.28 : 1.05;
    assert.ok(samples[1] - samples[0] >= minCrestGain, `Taipa crest along ray ${(angFrac * 180).toFixed(0)}° must rise >= +${minCrestGain}m above fireplace floor (${samples[0].toFixed(2)} -> ${samples[1].toFixed(2)})`);
    for (let k = 1; k < samples.length; k++) {
      assert.ok(
        samples[k] > samples[k - 1] + 0.08,
        `Earth-filled taipa terrain along ray ${(angFrac * 180).toFixed(0)}° must climb monotonically without any drop behind the taipa (${samples.map((v) => v.toFixed(2)).join(' -> ')})`
      );
    }
  }
  // Verify the terrain on the right (West) side of the Casinha cobblestone stone path (Path 4)
  // slopes smoothly down from the bench taipa to the stone path curb (ZERO steep vertical cliff!)
  for (const zCheck of [18, 20, 22, 24]) {
    const yCurb = Diorama3D.computeTerrainElevation(78.6, zCheck);
    const yOneM = Diorama3D.computeTerrainElevation(77.6, zCheck);
    const yTwoM = Diorama3D.computeTerrainElevation(76.6, zCheck);
    assert.ok(yOneM - yCurb < 0.42 && yTwoM - yOneM < 0.45, `Slope beside stone path at z=${zCheck} must be gentle with no cliff (${yTwoM.toFixed(2)} -> ${yOneM.toFixed(2)} -> ${yCurb.toFixed(2)})`);
  }
  const blueLinePts = [[77.6, 15.8], [76.5, 16.9], [75.3, 18.0], [74.1, 19.1]];
  const blueLineYs = blueLinePts.map(([bx, bz]) => Diorama3D.computeTerrainElevation(bx, bz));
  for (let bi = 1; bi < blueLineYs.length; bi++) {
    assert.ok(blueLineYs[bi] > blueLineYs[bi - 1] + 0.14, `Blue-line ramp from East wing to bench back must climb smoothly (${blueLineYs.map((v) => v.toFixed(2)).join(' -> ')})`);
  }
  // Verify recalibrated Circolozão's 28.0° ESE entrance forecourt stays low (~3.35..3.60m, ZERO artificial mound blocking the doorway!)
  const yCircoloFloor = Diorama3D.computeTerrainElevation(66.0, 22.55);
  for (const dFront of [2.6, 3.4, 4.2, 5.0]) {
    const fx = 66.0 + Math.cos((28.0 * Math.PI) / 180) * dFront;
    const fz = 22.55 + Math.sin((28.0 * Math.PI) / 180) * dFront;
    const fy = Diorama3D.computeTerrainElevation(fx, fz);
    assert.ok(
      fy >= yCircoloFloor - 0.08 && fy <= yCircoloFloor + 0.30,
      `Circolozão entrance forecourt at d=${dFront}m (${fx.toFixed(2)}, ${fz.toFixed(2)}) must stay low near ${yCircoloFloor.toFixed(2)}m (got ${fy.toFixed(2)}m)`
    );
  }
  // Verify the >= 2.50 m open West bench entrance & small ramp between the Ateliê white gate (65.37, 16.05) and bench West end:
  assert.equal(zones.fogueira.meiaLuaRetainingWall.westRampEntrance.openBenchEnd, true);
  assert.equal(zones.fogueira.meiaLuaRetainingWall.westRampEntrance.widthMeters, 2.50);
  assert.equal(zones.fogueira.meiaLuaRetainingWall.westRampEntrance.flankedByDualTaipas, true);
  const benchBackWestX = 69.85 - 5.33 * Math.cos(0.320 * Math.PI);
  const benchBackWestZ = 13.65 + 5.33 * Math.sin(0.320 * Math.PI);
  const gapToAtelieM = Math.hypot(benchBackWestX - 65.37, benchBackWestZ - 16.05);
  assert.ok(gapToAtelieM >= 2.40 && gapToAtelieM <= 2.95, `Space between stone bench West end and Ateliê must be >= ~2.50m (got ${gapToAtelieM.toFixed(2)}m)`);
  const yAtelieGateFront = Diorama3D.computeTerrainElevation(66.20, 16.10);
  const yWestRampMid = Diorama3D.computeTerrainElevation(66.00, 17.75);
  const yWestRampTop = Diorama3D.computeTerrainElevation(65.80, 19.15);
  assert.ok(yAtelieGateFront < 2.52, `Ateliê gate apron at West ramp mouth must stay flat near 2.44m (got ${yAtelieGateFront.toFixed(2)}m)`);
  assert.ok(yWestRampMid > yAtelieGateFront + 0.25 && yWestRampTop > yWestRampMid + 0.20, `Small West ramp must climb smoothly between both taipas (${yAtelieGateFront.toFixed(2)} -> ${yWestRampMid.toFixed(2)} -> ${yWestRampTop.toFixed(2)})`);
  // Verify the East stone wing descends smoothly behind the herb ring down to the cobblestone walkway
  const yHerbFront = Diorama3D.computeTerrainElevation(76.36, 14.67);
  const yWalkwayEntry = Diorama3D.computeTerrainElevation(77.60, 14.80);
  const yEastCrestStart = Diorama3D.computeTerrainElevation(74.90, 16.25);
  const yEastCrestMid = Diorama3D.computeTerrainElevation(76.10, 15.90);
  const yEastCrestEnd = Diorama3D.computeTerrainElevation(77.50, 15.50);
  assert.ok(yHerbFront < 2.55 && yWalkwayEntry < 2.55, `Ground in front of East stone wing must stay flat near 2.42m (${yHerbFront.toFixed(2)}m, ${yWalkwayEntry.toFixed(2)}m)`);
  assert.ok(yEastCrestStart > yEastCrestMid && yEastCrestMid > yEastCrestEnd, `East stone wing crest must descend smoothly toward the walkway (${yEastCrestStart.toFixed(2)} -> ${yEastCrestMid.toFixed(2)} -> ${yEastCrestEnd.toFixed(2)})`);
  const yFireFloor = Diorama3D.computeTerrainElevation(70.65, 13.85);
  for (const p of plants) {
    for (const pt of LoteManager.parsePlantPins(p)) {
      if (pt.x >= 68.5 && pt.x <= 74.2 && pt.y >= 19.2 && pt.y <= 26.8 && Math.hypot(pt.x - 66.0, pt.y - 22.55) > 3.6) {
        const yTree = Diorama3D.computeTerrainElevation(pt.x, pt.y);
        assert.ok(
          yTree >= yFireFloor + 1.30,
          `${p.nome_popular} (${pt.x}, ${pt.y}) behind Banco Redondo taipa must sit >= +1.30m above fireplace floor (${yTree.toFixed(2)}m vs ${(yFireFloor + 1.30).toFixed(2)}m)`
        );
      }
    }
  }

  // Verify level AC house pad & upper bank behind Taipa de Pedras
  const yAcPad = Diorama3D.computeTerrainElevation(82.85, 31.85);
  const yBehindTaipa = Diorama3D.computeTerrainElevation(83.2, 34.8);
  assert.ok(yBehindTaipa - yAcPad > 0.72, `Bank behind Taipa de Pedras (${yBehindTaipa.toFixed(2)}m) must rise >0.72m above AC house pad (${yAcPad.toFixed(2)}m)`);

  // Verify Maya searchable & correlated in unified lote.csv
  const mayaMatches = LoteManager.searchUnifiedLoteItems(plants, biodiversity, structures, { query: 'maya' });
  const collieMatches = LoteManager.searchUnifiedLoteItems(plants, biodiversity, structures, { query: 'border collie' });
  assert.ok(mayaMatches.some((m) => m.id === 'fauna-maya-border-collie'), 'Cmd-K unified search for "maya" must locate Maya');
  assert.ok(collieMatches.some((m) => m.id === 'fauna-maya-border-collie'), 'Cmd-K unified search for "border collie" must locate Maya');
});

test('Walk 3D adaptive proximity HUD hides distant clutter (2.65m default -> 5.0m empty fallback, max 4) and gates photo/details to <= 1.0m', () => {
  const Diorama3D = require('../../assets/js/lote-3d-diorama.js');

  // 1. Tall adult tree trunk distance is measured at ground baseY rather than 5m crown top
  const tallTree = { type: 'plant', id: 'ameixa-gema-de-ouro', x: 90.6, y: 7.4, baseY: 2.4, z: 20.0 };
  const trunkDist = Diorama3D.computeWalkTargetDistanceM(tallTree, 90.0, 2.4, 20.0);
  assert.ok(Math.abs(trunkDist - 0.6) < 0.01, `Tall tree 0.6m from walker must measure ~0.6m at trunk (got ${trunkDist})`);

  // 2. When nearby objects exist within 2.65m, do NOT expand to 5.0m and do NOT unlock details/photo if > 1.0m
  const mixedItems = [
    { target: { type: 'plant', id: 'ameixa-1', x: 91.8, baseY: 2.4, z: 20.0 }, sx: 620, sy: 350, dist3d: 2.5 }, // 1.8m
    { target: { type: 'bio', id: 'borboleta', x: 92.3, baseY: 2.4, z: 20.0 }, sx: 650, sy: 340, dist3d: 2.4 },   // 2.3m
    { target: { type: 'plant', id: 'physalis', x: 93.8, baseY: 2.4, z: 20.0 }, sx: 700, sy: 330, dist3d: 4.1 },  // 3.8m (hidden!)
    { target: { type: 'plant', id: 'guarana', x: 96.9, baseY: 2.4, z: 20.0 }, sx: 800, sy: 320, dist3d: 7.2 }    // 6.9m (hidden!)
  ];
  const nearSel = Diorama3D.selectWalkProximityHudItems(mixedItems, { walkX: 90.0, walkGroundY: 2.4, walkZ: 20.0, cssW: 1280, cssH: 720 });
  assert.equal(nearSel.expanded, false, 'Should keep tight 2.65m radius when nearby objects are present');
  assert.equal(nearSel.items.length, 2, 'Should hide 3.8m and 6.9m items when 1.8m and 2.3m items exist');
  assert.equal(nearSel.detailItem, null, 'Picture and full details must stay hidden at 1.8m (> 1.0m)');

  // 3. When ZERO objects exist within 2.65m, expand cleanly to 5.0m while still hiding > 5.0m clutter
  const sparseItems = mixedItems.slice(2); // only 3.8m and 6.9m
  const expandedSel = Diorama3D.selectWalkProximityHudItems(sparseItems, { walkX: 90.0, walkGroundY: 2.4, walkZ: 20.0, cssW: 1280, cssH: 720 });
  assert.equal(expandedSel.expanded, true, 'Should expand to 5.0m when no items exist within 2.65m');
  assert.equal(expandedSel.activeRadiusM, 5.0);
  assert.equal(expandedSel.items.length, 1, 'Should show the 3.8m item and still hide the 6.9m item');
  assert.equal(expandedSel.items[0].target.id, 'physalis');
  assert.equal(expandedSel.detailItem, null, 'Expanded 3.8m pill must NOT show picture or full detail card');

  // 4. Stepping within <= 1.0m unlocks detailItem (picture thumbnail + multi-line details) and caps dense clusters to max 4
  const denseClose = Array.from({ length: 8 }, (_, idx) => ({
    target: { type: 'plant', id: 'muda-' + idx, x: 90.5 + idx * 0.25, baseY: 2.4, z: 20.0 },
    sx: 640 + idx * 12,
    sy: 360,
    dist3d: 1.5
  }));
  const closeSel = Diorama3D.selectWalkProximityHudItems(denseClose, { walkX: 90.0, walkGroundY: 2.4, walkZ: 20.0, cssW: 1280, cssH: 720 });
  assert.equal(closeSel.items.length, 4, 'Dense nearby clusters must be capped to 4 most important items');
  assert.ok(closeSel.detailItem && closeSel.detailItem.target.id === 'muda-0', 'Closest item at 0.5m (<= 1.0m) must unlock picture & full details');
});

test('Casinha has a clear hall, recessed door, open kitchen, laundry and reserve sightline', () => {
  const scene = require('../../assets/js/lote-3d-diorama.js');
  const house = scene.SCANNED_EXTERIOR_ZONES.casinha;
  const intersects = mobileMeshBounds(scene, house);
  assert.equal(house.hallWidth, 1);
  assert.ok(!intersects(-3.45, 1, 1.46, 0.39, 0.91, 1.4), 'west hall');
  assert.ok(!intersects(-2.92, 1, 1.54, 0.35, 0.90, 0.37), 'room door');
  assert.ok(intersects(-1.65, 0.4, 2.71, 0.12, 0.08, 0.14), 'toilet');
  assert.ok(intersects(-3.20, 1.5, 3.31, 0.10, 0.5, 0.05), 'far-left bird relief');
  assert.ok(!intersects(0.35, 1, 1.5, 0.55, 0.88, 1.9), 'front to kitchen');
  assert.ok(!intersects(0, 1, -1.15, 3.94, 0.85, 0.41), 'kitchen to deck');
  assert.ok(!intersects(0, 1.48, -3.18, 1.4, 0.45, 0.12), 'view above stove');
  assert.ok(intersects(-0.39, 0.87, -2.76, 0.25, 0.03, 0.20), 'cooktop');
  assert.ok(intersects(house.washer.x, 0.96, 0, 0.23, 0.04, 0.18), 'washer lid');
  assert.ok(!intersects(house.tanque.x, 0.74, 0.07, 0.13, 0.06, 0.06), 'open tanque');
  assert.ok(intersects(house.tanque.x, 1.05, 0.10, 0.05, 0.05, 0.05), 'tap');
  const { center, yaw } = house;
  let walker = { ...center, floorLevel: 0 };
  for (let x = -4; x <= 4; x += 0.15) {
    walker = scene.stepWalkerState(walker, center.x + x * Math.cos(yaw) + 1.15 * Math.sin(yaw),
      center.z + x * Math.sin(yaw) - 1.15 * Math.cos(yaw));
    assert.equal(walker.floorLevel, 0);
    assert.equal(walker.elevation, 2.448);
  }
});

test('MASTER_AR_ANCHORS, plaque AR fiducial matrix, and lote_soundscape.json align with Paraíso AR iOS & Home Server', () => {
  assert.equal(LoteManager.MASTER_AR_ANCHORS.length, 6);
  const domePortal = LoteManager.MASTER_AR_ANCHORS.find((a) => a.id === 'dome-west-portal');
  assert.deepEqual(
    { mapaX: domePortal.mapaX, mapaY: domePortal.mapaY, elevM: domePortal.elevM },
    { mapaX: 97.17, mapaY: 18.85, elevM: 2.40 }
  );

  const uri = LoteManager.formatPlaqueARUri('cereja-do-rio-grande', 1);
  assert.equal(uri, 'paraiso://plaque/cereja-do-rio-grande/1');
  assert.deepEqual(LoteManager.parsePlaqueARUri(uri), { plantId: 'cereja-do-rio-grande', pinIndex: 1 });
  assert.equal(LoteManager.parsePlaqueARUri('https://example.com'), null);

  const mat0 = LoteManager.computePlaqueFiducialMatrix('cereja-do-rio-grande', 0);
  const mat1 = LoteManager.computePlaqueFiducialMatrix('cereja-do-rio-grande', 1);
  assert.equal(mat0.length, 6);
  assert.equal(mat0[0].length, 6);
  // Orientation corner invariants: (0,0)=true, (0,5)=true, (5,0)=true, (5,5)=false
  assert.equal(mat0[0][0], true);
  assert.equal(mat0[0][5], true);
  assert.equal(mat0[5][0], true);
  assert.equal(mat0[5][5], false);
  assert.notDeepEqual(mat0, mat1, 'Different pin indices of the same variety must produce distinct fiducial matrices');

  const soundscapeRaw = fs.readFileSync(path.join(ROOT, '_data/lote_soundscape.json'), 'utf8');
  const soundscape = JSON.parse(soundscapeRaw);
  assert.equal(soundscape.version, 1);
  assert.ok(Array.isArray(soundscape.stems));
});

test('LoteSoundscape spatial 3D Web Audio engine, circadian Day/Night weights, and authentic Paraíso night stems + temporary day placeholders', () => {
  const LoteSoundscape = require('../../assets/js/lote-soundscape.js');
  const { plants, biodiversity } = loadUnifiedSplit();
  const plantIds = new Set(plants.map((p) => p.id));
  const bioIds = new Set(biodiversity.map((b) => b.id));

  const soundscape = JSON.parse(fs.readFileSync(path.join(ROOT, '_data/lote_soundscape.json'), 'utf8'));
  assert.ok(soundscape.stems.length >= 15, 'Should include authentic EXIF-free Paraíso bird, insect & water recordings with amphibians/Ateliê cleaned');
  assert.ok(Array.isArray(soundscape.themes) && soundscape.themes.length >= 9, 'Should expose spatial-auto + selectable realistic night/twilight insect & bird themes');
  assert.ok(!soundscape.stems.some((s) => s.taxonGroup === 'anfibios'), 'Amphibian stems must be removed from lote_soundscape.json');
  assert.equal(LoteSoundscape.DAY_ATELIE_NOTES_HZ, undefined, 'Ateliê background notes must be removed from LoteSoundscape');

  const nightStems = soundscape.stems.filter((s) => s.periodoAtivo === 'noturno');
  assert.ok(nightStems.length >= 9, 'All nocturnal stems must be authentic Paraíso recordings');
  for (const ns of nightStems) {
    assert.equal(ns.originType, 'paraiso_live_recording', `Night stem ${ns.id} must be an authentic Paraíso recording`);
  }

  for (const stem of soundscape.stems) {
    assert.ok(stem.id && stem.nomePopular && stem.nomeCientifico, `Stem ${stem.id} must define names`);
    assert.ok(['aves', 'insetos', 'agua'].includes(stem.taxonGroup), `Invalid taxonGroup on ${stem.id}`);
    assert.ok(['diurno', 'crepuscular', 'noturno', 'continuo'].includes(stem.periodoAtivo), `Invalid periodoAtivo on ${stem.id}`);
    assert.ok(/^CC(0| BY)/i.test(stem.license), `Stem ${stem.id} must carry open CC0/CC-BY license (got ${stem.license})`);
    if (stem.plantaId) assert.ok(plantIds.has(stem.plantaId), `Stem ${stem.id} references unknown plantaId ${stem.plantaId}`);
    if (stem.bioId) assert.ok(bioIds.has(stem.bioId), `Stem ${stem.id} references unknown bioId ${stem.bioId}`);

    const diskPath = path.join(ROOT, stem.audioUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Audio stem file missing on disk: ${stem.audioUrl}`);
    const stat = fs.statSync(diskPath);
    assert.ok(stat.size > 4000 && stat.size < 450000, `Audio stem ${stem.id} should be a compact 4-450KB clip (got ${stat.size}B)`);
  }

  // Circadian gating: Sabiá-Laranjeira sings by day (+35°) and sleeps at night (-18°); real Paraíso night chorus reverses!
  assert.equal(LoteSoundscape.computeCircadianWeight('diurno', 12.5, 35.0), 1);
  assert.equal(LoteSoundscape.computeCircadianWeight('diurno', 22.0, -18.0), 0);
  assert.equal(LoteSoundscape.computeCircadianWeight('noturno', 22.0, -18.0), 1);
  assert.equal(LoteSoundscape.computeCircadianWeight('noturno', 12.5, 35.0), 0);

  // Hourly circadian bell curve: real 21h Paraíso cricket recording peaks at ~21.3h
  const realAframe21h = soundscape.stems.find((s) => s.id === 'paraiso-real-grilos-aframe-21h');
  assert.ok(realAframe21h && realAframe21h.originType === 'paraiso_live_recording', 'Must include integrated real Paraíso 21h nocturnal cricket recording');
  const weightAt21h = LoteSoundscape.computeHourlyActivityWeight(realAframe21h, 21.3);
  const weightAt03h30 = LoteSoundscape.computeHourlyActivityWeight(realAframe21h, 3.5);
  assert.ok(weightAt21h > 0.98, `21h Paraíso stem must peak at 21.3h (got ${weightAt21h})`);
  assert.ok(weightAt03h30 < 0.25, `21h Paraíso stem must fade gently before dawn (got ${weightAt03h30})`);

  // Spatial 3D distance & stereo azimuth check at Casa A-Frame (91.4, 29.8)
  const nearAframeNight = LoteSoundscape.computeSpatialStemMix(
    realAframe21h,
    { x: 88.5, y: 5.4, z: 29.8, yawRad: 0, mode: 'walk' }, // A-Frame is +2.9m to the East (+X = right ear when yaw=0)
    { hour: 21.3, elevationDeg: -16.0 },
    {}
  );
  const farWestNight = LoteSoundscape.computeSpatialStemMix(
    realAframe21h,
    { x: 45.0, y: 2.4, z: 15.0, yawRad: 0, mode: 'walk' },
    { hour: 21.3, elevationDeg: -16.0 },
    {}
  );
  assert.ok(nearAframeNight.gain > 0.85, `Real A-Frame 21h crickets must be clear beside A-Frame at night (got ${nearAframeNight.gain})`);
  assert.ok(nearAframeNight.pan > 0.5, `A-Frame to the right of walker (+X) must pan to right stereo channel (got ${nearAframeNight.pan})`);
  assert.ok(farWestNight.gain < 0.22, `Real A-Frame 21h crickets must attenuate cleanly at 45m distance (got ${farWestNight.gain})`);

  // Service worker precaches lote-soundscape.js
  const loteHtml = fs.readFileSync(path.join(ROOT, 'lote.html'), 'utf8');
  const swJs = fs.readFileSync(path.join(ROOT, 'lote', 'service-worker.js'), 'utf8');
  const soundVerMatch = loteHtml.match(/\/assets\/js\/lote-soundscape\.js\?v=\d+/);
  assert.ok(soundVerMatch && swJs.includes(soundVerMatch[0]), 'service-worker.js must precache lote-soundscape.js');
});

test('DJI Mini 5 Pro 2026-12-20 first flight: bare-earth SfM DTM topology, EXIF-free 4K orthophoto snapshot, and CHM orchard calibration', () => {
  const Diorama3D = require('../../assets/js/lote-3d-diorama.js');
  const { plants } = loadUnifiedSplit();

  // 1. Bare-earth Drone DTM residual grid metadata & anchor protection
  assert.ok(Diorama3D.DRONE_DTM_TOPOLOGY, 'Diorama3D must export DRONE_DTM_TOPOLOGY');
  assert.equal(Diorama3D.DRONE_DTM_TOPOLOGY.surveyDate, '2026-12-20');
  assert.equal(Diorama3D.DRONE_DTM_TOPOLOGY.cols, 31);
  assert.equal(Diorama3D.DRONE_DTM_TOPOLOGY.rows, 16);
  assert.equal(Diorama3D.DRONE_DTM_TOPOLOGY.deltaCm.length, 16);
  assert.equal(Diorama3D.DRONE_DTM_TOPOLOGY.deltaCm[0].length, 31);

  // LiDAR-surveyed building pads must remain exact (0.00m residual)
  assert.equal(Diorama3D.sampleDroneDtmResidual(64, 12), 0, 'Ateliê pad residual must stay 0m');
  assert.equal(Diorama3D.sampleDroneDtmResidual(100, 19), 0, 'Domo 6m pad residual must stay 0m');
  assert.equal(Diorama3D.sampleDroneDtmResidual(91.4, 29.8), 0, 'Casa A-Frame front pad residual must stay 0m');
  assert.equal(Diorama3D.sampleDroneDtmResidual(108, 48.5), 0, 'Palmeira-Azul upper triangle residual must stay 0m');

  // Newly surveyed West Trail uphill rise & SW cornfield hillside must lift above flat pre-drone model
  const westTrailDelta = Diorama3D.sampleDroneDtmResidual(28, 8);
  const swHillsideDelta = Diorama3D.sampleDroneDtmResidual(60, 42);
  assert.ok(westTrailDelta >= 0.55 && westTrailDelta <= 1.10, `West Trail (28,8) must reflect real +0.6..1.0m drone DTM rise (got ${westTrailDelta.toFixed(2)}m)`);
  assert.ok(swHillsideDelta >= 2.40 && swHillsideDelta <= 3.20, `SW Cornfield hillside (60,42) must reflect real +2.5..3.1m drone DTM rise (got ${swHillsideDelta.toFixed(2)}m)`);
  assert.ok(Diorama3D.computeTerrainElevation(28, 8) > 3.0, 'West Trail terrain elevation must exceed 3.0m after drone DTM integration');
  assert.ok(Diorama3D.computeTerrainElevation(60, 42) > 8.5, 'SW hillside across Estrada Leste must rise above 8.5m after drone DTM integration');
  assert.ok(Diorama3D.sampleDroneDtmResidual(80, 44) >= 1.80, 'Multi-flight evening oblique sweep must resolve the continuous Estrada Leste climb near (80,44)');

  // 2. Dec-2026 Ultra-HD orthophoto snapshot promoted as main satellite view & historical pre-drone archived
  const snaps = JSON.parse(fs.readFileSync(path.join(ROOT, '_data/lote_snapshots.json'), 'utf8'));
  const baseSnap = snaps.find((s) => s.id === '2026-base');
  const decSnap = snaps.find((s) => s.id === '2026-12-mini5');
  assert.ok(baseSnap && baseSnap.src === '/images/lote/snapshots/2026-09-pre-drone.jpg', '2026-base must preserve historical pre-drone aerial for Before/After comparison');
  assert.ok(decSnap, '_data/lote_snapshots.json must register 2026-12-mini5');
  assert.equal(decSnap.src, '/images/lote/snapshots/2026-12-ortho.webp?v=2');
  assert.ok(decSnap.gsdCm <= 2.6, `Dec-2026 Ultra-HD orthophoto GSD should be ~2.5 cm/px (got ${decSnap.gsdCm})`);

  const webpPath = path.join(ROOT, 'images/lote/snapshots/2026-12-ortho.webp');
  const preDronePath = path.join(ROOT, 'images/lote/snapshots/2026-09-pre-drone.jpg');
  const baseJpgPath = path.join(ROOT, 'images/lote-aereo.jpg');
  assert.ok(fs.existsSync(webpPath), 'images/lote/snapshots/2026-12-ortho.webp must exist');
  assert.ok(fs.existsSync(preDronePath), 'images/lote/snapshots/2026-09-pre-drone.jpg must exist');
  assert.ok(fs.existsSync(baseJpgPath), 'images/lote-aereo.jpg must exist');

  const webpBuf = fs.readFileSync(webpPath);
  assert.equal(webpBuf.slice(0, 4).toString('ascii'), 'RIFF');
  assert.equal(webpBuf.slice(8, 12).toString('ascii'), 'WEBP');
  assert.equal(webpBuf.indexOf(Buffer.from('EXIF')), -1, 'Exported orthophoto WebP must contain ZERO EXIF chunks');
  assert.equal(webpBuf.indexOf(Buffer.from('XMP ')), -1, 'Exported orthophoto WebP must contain ZERO XMP chunks');
  const jpgBuf = fs.readFileSync(baseJpgPath);
  assert.equal(jpgBuf.indexOf(Buffer.from('Exif')), -1, 'Promoted lote-aereo.jpg must contain ZERO EXIF chunks');

  // 3. lote.html main satellite image defaults directly to the Ultra-HD Dec-2026 orthophoto & SW precaches both
  const loteHtml = fs.readFileSync(path.join(ROOT, 'lote.html'), 'utf8');
  assert.ok(loteHtml.includes('href="/images/lote/snapshots/2026-12-ortho.webp?v=2"'), 'lote.html main satellite view must default directly to 2026-12-ortho.webp?v=2');
  const swJs = fs.readFileSync(path.join(ROOT, 'lote', 'service-worker.js'), 'utf8');
  assert.ok(swJs.includes('/images/lote/snapshots/2026-12-ortho.webp?v=2'), 'service-worker.js must precache 2026-12-ortho.webp?v=2 for offline use');
  assert.ok(swJs.includes('/images/lote/snapshots/2026-09-pre-drone.jpg'), 'service-worker.js must precache archived pre-drone aerial for offline Before/After');

  // 4. Verified mature orchard CHM calibration anchors 3D tree ontogeny in 2026
  const ponkan = plants.find((p) => p.id === 'tangerina-ponkan');
  assert.ok(ponkan && Number(ponkan.altura_m) >= 2.0, 'tangerina-ponkan must carry calibrated drone CHM altura_m');
  const ponkan26 = Diorama3D.computeTreeOntogeny(ponkan, 2026, 0);
  assert.equal(ponkan26.measuredFromDrone, true);
  assert.equal(ponkan26.heightM, Number(ponkan.altura_m));
});

test('DJI Mini 5 Pro 2026-12-21 low-hover & high-360 SfM: extended surroundings valley, river shoreline, and overhanging A-Frame proportions', () => {
  const Diorama3D = require('../../assets/js/lote-3d-diorama.js');
  const surr = Diorama3D.SURROUNDINGS_TOPOLOGY;

  assert.ok(surr, 'Diorama3D must export SURROUNDINGS_TOPOLOGY');
  assert.equal(surr.surveyDate, '2026-12-21');
  assert.equal(surr.yRiverM, -3.80, 'Gravity-locked SfM river water level must be -3.80m (6.20m below 2.40m valley plateau)');

  // Core lot coordinates must delegate identically to computeTerrainElevation
  assert.equal(surr.computeElevation(100.15, 18.85), Diorama3D.computeTerrainElevation(100.15, 18.85));
  assert.equal(surr.computeElevation(91.4, 29.8), Diorama3D.computeTerrainElevation(91.4, 29.8));

  // Riparian bank North of Limite Oeste slopes cleanly down from 2.40m to the River at Z ~ -34m
  const zSouthAtHouse = surr.riverShoreSouthZ(92);
  const zNorthAtHouse = surr.riverShoreNorthZ(92);
  assert.ok(zSouthAtHouse <= -28 && zSouthAtHouse >= -40, `South riverbank north of house should sit ~32-36m north of Limite Oeste (got ${zSouthAtHouse})`);
  assert.ok(zNorthAtHouse <= -140 && zNorthAtHouse >= -185, `Opposite forested peninsula north of house should sit ~148-175m north (got ${zNorthAtHouse})`);
  assert.ok(surr.computeElevation(92, -16) < 1.0 && surr.computeElevation(92, -16) > -3.8, 'Riparian bank halfway to river must slope below valley plateau');
  assert.ok(surr.computeElevation(92, -80) < surr.yRiverM, 'Submerged riverbed at Z=-80m must sit cleanly below river surface');
  assert.ok(surr.computeElevation(140, -172) > 4.0, 'Forested NE Peninsula across river must rise above river level');

  // South pastures & mountain ridges climb steadily beyond Estrada Leste (Z > 60m)
  assert.ok(surr.computeElevation(70, 150) > 22.0, 'Surrounding mountain ridges South of pastures must rise above 22m');

  // World mesh builds cleanly with finite vertices & preserves exact 11 structure pickTargets
  const world = Diorama3D.buildParaisoWorldMeshes({ sunHour: 14, growthYear: 2026, plants: [], biodiversity: [] });
  assert.equal(world.pickTargets.filter((t) => t.type === 'structure').length, 11);
  for (let i = 0; i < world.triangles.length; i += 137) {
    assert.ok(Number.isFinite(world.triangles[i]), `Non-finite vertex float at ${i}`);
  }
});

test('DJI Mini 5 Pro 2026-12-25: basalt dam, rock apron, and Salto do Rio das Flores parkour & diving world', () => {
  const Diorama3D = require('../../assets/js/lote-3d-diorama.js');
  const ww = Diorama3D.WATER_WORLD_TOPOLOGY;
  assert.ok(ww && ww.dam && ww.salto, 'Diorama3D must export WATER_WORLD_TOPOLOGY with dam and salto');
  assert.equal(ww.surveyDate, '2026-12-28');
  assert.equal(ww.riparianReserveM, 30, 'Lake perimeter must model the full 30m APP riparian forest reserve');

  // Monotonic downstream gravity staircase: Reservoir -> Dam apron/Marmitas -> Intermediário -> Lagoa do Salto -> Poço Inferior
  const falls = ww.salto.waterfalls;
  assert.equal(falls.length, 3, 'Salto do Rio das Flores must define all 3 waterfalls');
  assert.ok(ww.dam.reservoirY > ww.dam.tailwaterY);
  assert.ok(falls[0].topY > falls[0].bottomY && falls[1].topY > falls[1].bottomY && falls[2].topY > falls[2].bottomY);
  assert.ok(falls[0].bottomY > falls[1].bottomY && falls[1].bottomY > falls[2].bottomY);

  // All 7 new walk presets exist
  for (const pid of ['lake-kayak-dock', 'dam-spillway', 'dam-rock-apron', 'salto-marmitas', 'salto-lagoa', 'salto-veu-duplo', 'salto-ofuro']) {
    assert.ok(Diorama3D.WALK_PRESETS.some((p) => p.id === pid), `WALK_PRESETS must include ${pid}`);
  }

  // Parkour stepping stones & diving ledges resolve accurately
  const evalSalto = Diorama3D.evaluateSaltoParkourAndWater;
  assert.equal(typeof evalSalto, 'function');
  const onDiveShelf = evalSalto(-350.5, -74.5);
  assert.equal(onDiveShelf.inSalto, true);
  assert.equal(onDiveShelf.onPad, true);
  assert.equal(onDiveShelf.canDive, true);
  assert.equal(onDiveShelf.diveId, 'dive-lagoa');
  assert.equal(Diorama3D.resolveWalkerSurface({ x: -350.5, z: -74.5, floorLevel: 0 }).y, -17.25);

  const inLagoon = evalSalto(-347.0, -89.0);
  assert.equal(inLagoon.inWater, true);
  assert.equal(inLagoon.zoneId, 'lagoa-do-salto');
  assert.equal(Diorama3D.resolveWalkerSurface({ x: -347.0, z: -89.0, floorLevel: 0 }).y, -19.38);

  const onMarmitaPad = evalSalto(-301.0, -89.2);
  assert.equal(onMarmitaPad.onPad, true);
  assert.equal(onMarmitaPad.padId, 'pad-m2');
  assert.equal(Diorama3D.resolveWalkerSurface({ x: -301.0, z: -89.2, floorLevel: 0 }).y, -9.46);

  // Deadly Marmitas potholes ("caldeirões mortais"): all 5 lethal at ground/low-altitude, clear when flying high, safe from parkour pads!
  const holes = ww.salto.marmitasPotholes;
  assert.ok(Array.isArray(holes) && holes.length === 5, 'Marmitas must declare all 5 deadly potholes');
  for (const h of holes) {
    assert.equal(Diorama3D.evaluateMarmitasHazard(h.x, h.z, { altitudeM: 0 }).lethal, true, `${h.id} must be lethal on foot`);
    assert.equal(Diorama3D.evaluateMarmitasHazard(h.x, h.z, { altitudeM: 0.35 }).lethal, true, `${h.id} must be lethal when dipping low`);
    assert.equal(Diorama3D.evaluateMarmitasHazard(h.x, h.z, { altitudeM: 1.5 }).lethal, false, `${h.id} must be clearable flying overhead`);
  }
  for (const pad of ww.salto.parkourPads.filter((p) => p.id.startsWith('pad-m'))) {
    assert.equal(Diorama3D.evaluateMarmitasHazard(pad.x, pad.z, { ignoreAltitude: true }).lethal, false, `Parkour pad ${pad.id} must stay safe`);
  }
  assert.equal(Diorama3D.evaluateMarmitasHazard(-301.0, -87.5, { ignoreAltitude: true }).lethal, false, 'salto-marmitas spawn must stay safe');

  // Phase 1 water rule: Explorer cannot swim yet (must die & respawn in deep waterfall pools and lake outside dock/dam!)
  assert.equal(Diorama3D.WATER_RULES.explorerCanSwim, false);
  assert.equal(Diorama3D.evaluateExplorerWaterHazard(-347.0, -89.0, { altitudeM: 0 }).kind, 'deep-water');
  assert.equal(Diorama3D.evaluateExplorerWaterHazard(-369.5, -90.5, { altitudeM: 0 }).kind, 'deep-water');
  assert.equal(Diorama3D.evaluateExplorerWaterHazard(-324.0, -89.0, { altitudeM: 0 }).kind, 'deep-water');
  assert.equal(Diorama3D.evaluateExplorerWaterHazard(56.0, -60.0, { altitudeM: 0 }).kind, 'river');
  assert.equal(Diorama3D.evaluateExplorerWaterHazard(56.0, -60.0, { altitudeM: 0, inKayak: true }).lethal, false);
  assert.equal(Diorama3D.evaluateExplorerWaterHazard(-369.5, -90.5, { altitudeM: 1.5 }).lethal, false);
  // Every water/Salto walk preset MUST stand on safe dry ground (never spawn dead!)
  for (const pid of ['lake-kayak-dock', 'dam-spillway', 'dam-rock-apron', 'salto-marmitas', 'salto-lagoa', 'salto-veu-duplo', 'salto-ofuro']) {
    const pr = Diorama3D.WALK_PRESETS.find((p) => p.id === pid);
    assert.equal(Diorama3D.evaluateExplorerWaterHazard(pr.x, pr.z, { ignoreAltitude: true }).lethal, false, `Preset ${pid} must spawn on safe dry ground`);
  }

  // Dam crest & outside Salto check
  assert.equal(evalSalto(92, 22).inSalto, false);
  assert.equal(Diorama3D.resolveWalkerSurface({ x: -205.0, z: -50.0, floorLevel: 0 }).y, ww.dam.crestY);

  // Authentic 12-species PCH Salto das Flores APP reforestation (age 18 in 2026) & growthYear scaling
  assert.equal(Diorama3D.RESERVE_APP_PLANTED_YEAR, 2008);
  assert.equal(Diorama3D.RESERVE_APP_SPECIES.length, 12);
  const canaf = Diorama3D.RESERVE_APP_SPECIES.find((s) => s.id === 'canafistula');
  const g2012 = Diorama3D.computeReserveTreeOntogeny(canaf, 2012, 0.5);
  const g2026 = Diorama3D.computeReserveTreeOntogeny(canaf, 2026, 0.5);
  const g2038 = Diorama3D.computeReserveTreeOntogeny(canaf, 2038, 0.5);
  assert.ok(g2012.heightM < g2026.heightM && g2026.heightM < g2038.heightM, 'Reserve trees must grow monotonically with growthYear');
  assert.ok(g2026.heightM >= 8.5 && g2026.heightM <= 11.0, `Drone-calibrated 18yr Canafístula height expected ~9.4m, got ${g2026.heightM}`);

  // Dam apron & embankment exclusion zone keeps tree density light around X=-245..-200
  const damNear = Diorama3D.RESERVE_APP_STEMS.filter((st) => st.x > -245 && st.x < -195 && st.dIn < 15.0);
  assert.equal(damNear.length, 0, 'Dam embankments & spillway apron must remain clear of dense reserve trees');
});
