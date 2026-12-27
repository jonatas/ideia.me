const test = require('node:test');
const assert = require('node:assert/strict');

const Proposals = require('../../assets/js/lote-garage-proposals.js');
const Diorama3D = require('../../assets/js/lote-3d-diorama.js');
const Game = require('../../assets/js/lote-game.js');

test('garage geometry matches calibrated 4-bay trapezoid span and wall profile', () => {
  assert.equal(Proposals.GARAGE_GEOMETRY.archCount, 4);
  assert.equal(Proposals.GARAGE_GEOMETRY.bayCount, 3);
  assert.ok(Proposals.GARAGE_GEOMETRY.spanWestM > Proposals.GARAGE_GEOMETRY.spanEastM);
  assert.ok(Proposals.GARAGE_GEOMETRY.areaM2 > 70 && Proposals.GARAGE_GEOMETRY.areaM2 < 95);
});

test('cable catenary thrust explains legacy failure and exceeds unrestrained arch thrust', () => {
  const cableThrust = Proposals.computeCableThrustKgf(360, 10.18, 0.14);
  const archThrust = Proposals.computeArchUnrestrainedThrustKgf(360, 10.18, 1.52);
  assert.ok(cableThrust > 3000, `Expected high cable pull (>3000 kgf), got ${cableThrust}`);
  assert.ok(archThrust < cableThrust * 0.15, `Arch thrust (${archThrust}) must be far below shallow cable thrust (${cableThrust})`);
});

test('4 structural proposals including 4-leg squared Quad Dome have complete specs, BOM, steps, maintenance, and capacity ordering', () => {
  assert.equal(Proposals.GARAGE_PROPOSALS.length, 4);
  const boxTunnel = Proposals.getProposalById('box-arch-tunnel');
  const fanRib = Proposals.getProposalById('fan-rib-arches');
  const crisscross = Proposals.getProposalById('crisscross-arches');
  const quadDome = Proposals.getProposalById('quad-dome-geodesic');
  assert.ok(fanRib.safeLoadAvgKg > Proposals.EXISTING_SYSTEM.safeLoadAvgKg * 5);
  assert.ok(boxTunnel.safeLoadAvgKg > fanRib.safeLoadAvgKg);
  assert.ok(quadDome.safeLoadAvgKg > boxTunnel.safeLoadAvgKg);
  assert.ok(crisscross.safeLoadAvgKg > quadDome.safeLoadAvgKg);

  assert.equal(quadDome.zones, undefined, 'Quad Dome should model only the main squared garage block (no ramp coverage)');
  assert.ok(quadDome.referenceUrl.includes('aa56012ab4835ee59f43de45f513b993.jpg'));
  assert.ok(/rosqueáve/i.test(quadDome.name.pt) && quadDome.materials.some(m => /contraporca/i.test(m.item)), 'Quad Dome must specify threaded-end pipes and locknuts');

  for (const prop of Proposals.GARAGE_PROPOSALS) {
    assert.ok(prop.referenceUrl && prop.referenceUrl.startsWith('https://'), `${prop.id} must link its reference`);
    assert.ok(prop.materials.length >= 5, `${prop.id} needs complete BOM`);
    assert.ok(prop.steps.length === 5, `${prop.id} needs 5 execution steps`);
    assert.ok(prop.maintenance.length >= 3, `${prop.id} needs maintenance plan`);
    assert.ok(prop.refStandards.length >= 2, `${prop.id} needs reference standards`);
    assert.ok(prop.pros.length >= 2 && prop.cons.length >= 2);
  }
});

test('2027 construction event activates strictly from 2027 onward without altering 2020-2026', () => {
  assert.equal(Proposals.isEventActive('garage-arches-2027', 2020), false);
  assert.equal(Proposals.isEventActive('garage-arches-2027', 2026), false);
  assert.equal(Proposals.getEventsForYear(2026).length, 0);
  assert.equal(Proposals.isEventActive('garage-arches-2027', 2027), true);
  assert.equal(Proposals.isEventActive('garage-arches-2027', 2035), true);
  assert.equal(Proposals.getEventsForYear(2027).length, 1);

  const ms2027 = Game.TIMELINE_MILESTONES.find(m => m.year === 2027);
  assert.ok(ms2027, 'TIMELINE_MILESTONES must include 2027 garage renewal event');
  assert.ok(ms2027.title.pt && ms2027.title.en);
});

test('jasmine wet load projection flags overload on legacy wood system by 2026 and handles 2035 margins across all 4 options', () => {
  const cmp2026 = Proposals.getLoadComparisonForYear(2026);
  assert.equal(cmp2026.rows.find(r => r.id === 'legacy-wood-cables').status, 'overload');

  const cmp2035 = Proposals.getLoadComparisonForYear(2035);
  for (const pid of ['box-arch-tunnel', 'fan-rib-arches', 'crisscross-arches', 'quad-dome-geodesic']) {
    assert.equal(cmp2035.rows.find(r => r.id === pid).status, 'ok', `${pid} should handle 2035 peak safely`);
  }
});

test('parabolic arch curve hits exact endpoints and apex rise', () => {
  const start = [101.79, 8.90, 33.23];
  const end = [101.55, 8.90, 44.65];
  const p0 = Proposals.computeArchCurvePoint(0, start, end, 1.52);
  const pm = Proposals.computeArchCurvePoint(0.5, start, end, 1.52);
  const p1 = Proposals.computeArchCurvePoint(1, start, end, 1.52);
  assert.deepEqual(p0, start);
  assert.deepEqual(p1, end);
  assert.ok(Math.abs(pm[1] - (8.90 + 1.52)) < 1e-6);
});

test('3D diorama preserves legacy 2026 garage and renders all four distinct 2027 proposals', () => {
  const m2026 = Diorama3D.buildParaisoWorldMeshes({
    sunHour: 15.5,
    growthYear: 2026,
    layerState: { plants: false, biodiversity: false }
  });
  assert.equal(m2026.pickTargets.some(t => t.id === 'garage-arches-2027'), false);

  const triCounts = {};
  for (const pid of ['box-arch-tunnel', 'fan-rib-arches', 'crisscross-arches', 'quad-dome-geodesic']) {
    const m = Diorama3D.buildParaisoWorldMeshes({
      sunHour: 15.5,
      growthYear: 2027,
      garageProposalId: pid,
      layerState: { plants: false, biodiversity: false }
    });
    assert.equal(m.pickTargets.some(t => t.id === 'garage-arches-2027'), true);
    triCounts[pid] = Math.round(m.triangles.length / 33);
  }
  assert.equal(new Set(Object.values(triCounts)).size, 4, 'All 4 proposals must generate distinct 3D geometry');
});

test('Quad Dome 2027 rotates -29 deg onto 4 concrete columns leveled at wall height (8.88 m) with foot on Island beside stairs and open House + Car Ramp arches', () => {
  const quadDome = Proposals.getProposalById('quad-dome-geodesic');
  assert.ok(quadDome.rotatedLayout, 'Quad Dome must define rotatedLayout');
  const lay = quadDome.rotatedLayout;
  assert.equal(lay.yawDeg, -29.0);
  assert.equal(lay.wallLevelY, 8.88);
  assert.equal(lay.feet.length, 4);

  // 1) Foot 0 lands on the Courtyard Island right beside Caminho da Escada
  const fIsland = lay.feet[0];
  assert.equal(fIsland.id, 'island-stairs');
  assert.ok(fIsland.x >= 96.4 && fIsland.x <= 99.0 && fIsland.z >= 37.0 && fIsland.z <= 39.2,
    `Expected Island foot beside stairs, got (${fIsland.x}, ${fIsland.z})`);
  const islandSurfY = Diorama3D.resolveWalkerSurface({ x: fIsland.x, z: fIsland.z, floorLevel: 0, rawFloat: true }).y;
  assert.ok(islandSurfY > Diorama3D.computeTerrainElevation(fIsland.x, fIsland.z) + 0.15,
    'Island foot must sit inside raised Courtyard Island polygon');

  // 2) Zero concrete column obstructs the Stone Car Ramp or Front Sandstone Stairs
  for (const foot of lay.feet) {
    assert.equal(Diorama3D.evaluateStoneCarRampSurfaceY(foot.x, foot.z), null,
      `Concrete column ${foot.id} (${foot.x}, ${foot.z}) must not block car ramp or stairs`);
  }

  // 3) Foot 3 aligns with the upper basalt retaining wall crest (~8.87-8.88 m)
  const fWall = lay.feet[3];
  const wallProf = Diorama3D.computeRetainingWallRampProfile(fWall.x);
  assert.ok(Math.abs(fWall.z - wallProf.wallZ) < 0.35, `Wall foot Z (${fWall.z}) should meet retaining wall crest (${wallProf.wallZ})`);
  assert.ok(Math.abs(lay.wallLevelY - wallProf.wallTopY) < 0.05, 'Columns must level horizontally at retaining wall crest height');

  // 4) BOM & specs explicitly document concrete columns leveled at wall height
  assert.ok(quadDome.materials.some(m => /colunas.*cimento/i.test(m.item)), 'Materials must include concrete leveling columns');
});
