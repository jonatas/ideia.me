const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Diorama = require('../../assets/js/lote-3d-diorama.js');
const Stone = require('../../assets/js/lote-stone.js');
const Lote = require('../../assets/js/lote-manager.js');
const root = path.resolve(__dirname, '../..');
const page = fs.readFileSync(path.join(root, 'lote.html'), 'utf8');
const ground = Diorama.buildParaisoWorldMeshes({ plants: [], biodiversity: [], layerState: { structures: false }, sunHour: 15.5 });
const structuresWorld = Diorama.buildParaisoWorldMeshes({ plants: [], biodiversity: [], layerState: { ...Lote.DEFAULT_LAYER_STATE }, sunHour: 15.5 });
const near = (a, b) => Math.abs(a - b) < 1e-5;

test('Stone cells cover each wall or repeating path tile before joints are cut', () => {
  for (const args of [[19, 5, 282, false], [8, 3, 452, false], [28, 4, 324, false], [22, 22, 37, true]]) {
    const cells = Stone.partition(...args);
    assert.deepEqual(cells, Stone.partition(...args));
    let area = 0;
    for (const cell of cells) {
      let twiceArea = 0;
      cell.forEach(([x, y], i) => {
        if (!args[3]) assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1);
        const [u, v] = cell[(i + 1) % cell.length];
        twiceArea += x * v - y * u;
      });
      assert.ok(twiceArea > 0, 'Stone must have a consistently wound face');
      area += twiceArea / 2;
    }
    assert.ok(Math.abs(area - 1) < 1e-7);
  }
});

test('Ateliê stonework reaches the tile dome and the brick post clears the fork', () => {
  const v = structuresWorld.triangles;
  let foot = Infinity, crest = -Infinity;
  const shades = new Set();
  const postCorners = new Set();
  for (let i = 0; i < v.length; i += 11) {
    const x = v[i], z = v[i + 2];
    if (x > 98 && x < 102 && z > 24 && z < 27 &&
        near(v[i + 6], 0.58) && near(v[i + 7], 0.41) && near(v[i + 8], 0.31)) {
      postCorners.add([x, z].join(','));
      assert.ok(Diorama.minDistanceToWalkways(x, z) > 0.48 + 0.095, 'Brick should clear tread and curb');
    }
    if (v[i + 10] !== 11 || v[i] < 57.55 || v[i] > 62.22 || v[i + 2] < 16.65 || v[i + 2] > 17.2) continue;
    foot = Math.min(foot, v[i + 1]);
    crest = Math.max(crest, v[i + 1]);
    shades.add(v[i + 6]);
  }
  assert.ok(foot < 2.41 && crest > 3.34 && crest < 3.45);
  assert.ok(shades.size > 20);
  assert.equal(postCorners.size, 4);
});

test('Garage basalt stands proud of the mortar in nine staggered courses that run into the ramp', () => {
  const v = structuresWorld.triangles;
  const courses = Array.from({ length: 9 }, () => new Set());
  const end = Diorama.computeRetainingWallRampProfile(112.1);
  const length = Math.hypot(24.1, 5.95);
  let mortar = 0, driveway = 0;
  for (let i = 0; i < v.length; i += 11) {
    const material = v[i + 10];
    if (material === 18) {
      assert.ok(v[i + 4] > 0.95, 'Driveway faces the sky');
      driveway++;
    }
    // Project the normal onto the slanting wall's outward axis to exclude bevels.
    const facing = (v[i + 3] * 5.95 - v[i + 5] * 24.1) / length;
    if ((material !== 16 && material !== 17) || facing < 0.9999) continue;
    const x = v[i] - 88, z = v[i + 2] - 41.30;
    const depth = (x * 5.95 - z * 24.1) / length;
    if (Math.abs(v[i] - 104.6) < 0.85 && v[i + 1] < 7.3) continue; // water-meter housing
    if (material === 17) {
      assert.ok(near(depth, 0.24));
      mortar++;
      continue;
    }
    assert.ok(depth > 0.245 && depth < 0.259);
    const along = (x * 24.1 + z * 5.95) / length;
    const down = 8.90 - 0.05 * along / length - v[i + 1];
    const row = Math.floor(down / (end.wallHeightM / 9));
    courses[row].add(v[i + 6]);
  }
  assert.ok(mortar && driveway);
  assert.ok(courses.every(row => row.size > 20), 'Every course contains varied stone faces');
  assert.ok(courses[0].size > courses[8].size * 1.5, 'Lower courses stop at the rising drive');
});

test('The upper lawn mesh stays under the paving at the garage wall toe', () => {
  const v = ground.triangles;
  let samples = 0;
  for (let i = 0; i < v.length; i += 33) {
    if (v[i] < 86 || v[i] > 114 || v[i + 2] < 38) continue;
    for (let j = 0; j < 3; j++) {
      const a = i + j * 11, b = i + ((j + 1) % 3) * 11;
      const x = (v[a] + v[b]) / 2, z = (v[a + 2] + v[b + 2]) / 2;
      if (x < 88.2 || x > 112.09) continue;
      const profile = Diorama.computeRetainingWallRampProfile(x);
      if (z > profile.wallFrontZ || z < profile.wallFrontZ - 1) continue;
      assert.ok((v[a + 1] + v[b + 1]) / 2 < profile.rampY + 0.068, 'Exposed turf at ' + [x, z]);
      samples++;
    }
  }
  assert.ok(samples > 100);
});

test('Season changes reuse the same terrain without sharing writable vertex buffers', () => {
  const options = { plants: [], biodiversity: [], layerState: { structures: false }, sunHour: 15.5 };
  const copy = Diorama.buildParaisoWorldMeshes(options);
  copy.triangles[0] = NaN;
  const next = Diorama.buildParaisoWorldMeshes({ ...options, growthYear: 2036 });
  assert.deepEqual(next.triangles, ground.triangles);
  assert.ok(Number.isFinite(next.triangles[0]));
});

test('Building geometry stays visible with construction photo markers disabled', () => {
  assert.equal(Lote.DEFAULT_LAYER_STATE.structures, true);
  assert.equal(Lote.DEFAULT_LAYER_STATE.construcoes, false);
  assert.equal(Lote.DEFAULT_LAYER_STATE.marcenaria, false);
  assert.equal(structuresWorld.pickTargets.filter(p => p.type === 'structure').length, 11);
});

test('Photo-matched white curbs and flagstones have upward-facing tops', () => {
  let tops = 0;
  const v = ground.triangles;
  for (let i = 0; i < v.length; i += 11) {
    const whiteCurb = near(v[i + 6], 0.87) && near(v[i + 7], 0.89) && near(v[i + 8], 0.91);
    const rustStone = near(v[i + 6], 0.64) && near(v[i + 7], 0.41) && near(v[i + 8], 0.25);
    if (!whiteCurb && !rustStone) continue;
    assert.ok(v[i + 4] > 0.8, 'Paving tops must receive daylight instead of being shaded as undersides');
    tops++;
  }
  assert.ok(tops > 1000);
});

test('Rust flagstones follow the actual terrain instead of sinking into or floating above sloped paths', () => {
  let stones = 0;
  const v = ground.triangles;
  for (let i = 0; i < v.length; i += 11) {
    if (!(near(v[i + 6], 0.64) && near(v[i + 7], 0.41) && near(v[i + 8], 0.25))) continue;
    const clearance = v[i + 1] - Diorama.computeTerrainElevation(v[i], v[i + 2]);
    assert.ok(clearance > 0.005 && clearance < 0.10, `Paving at (${v[i]}, ${v[i + 2]}) has ${clearance}m clearance`);
    stones++;
  }
  assert.ok(stones > 500);
});

test('Basement excavation does not create a cross-slope trench in the photographed west path', () => {
  for (const z of [20, 22, 24]) {
    const heights = [87, 87.45, 87.9].map(x => Diorama.computeTerrainElevation(x, z));
    assert.ok(Math.max(...heights) - Math.min(...heights) < 0.15, `Unexpected crossfall at Z=${z}`);
  }
  assert.ok(Math.abs(Diorama.computeTerrainElevation(92.1, 17.8) - 2.4) < 0.08, 'The measured basement level is preserved');
});

test('The photographed circular pond refuge remains excavated below its existing water surface', () => {
  const x = 97.45, z = 11.45;
  assert.ok(Diorama.computeTerrainElevation(x, z) < 1.12);
  // Check the rendered triangles, not only the analytical height function.
  const v = ground.triangles;
  const heights = [];
  for (let i = 0; i < v.length; i += 33) {
    const ax = v[i], az = v[i + 2], bx = v[i + 11], bz = v[i + 13], cx = v[i + 22], cz = v[i + 24];
    const denom = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(denom) < 1e-9) continue;
    const a = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / denom;
    const b = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / denom;
    const c = 1 - a - b;
    if (a >= -1e-6 && b >= -1e-6 && c >= -1e-6) heights.push(a * v[i + 1] + b * v[i + 12] + c * v[i + 23]);
  }
  assert.ok(heights.length > 0);
  assert.ok(Math.max(...heights) < 1.16, 'The coarse terrain must not bridge over and fill the well');
});

test('Terrace preset shows the exterior and the 2D east path preserves the 3D corner clearance', () => {
  const terrace = Diorama.WALK_PRESETS.find(p => p.id === 'terrace');
  assert.ok(Diorama.toHouseLocal(terrace.x, terrace.z).lz > 8, 'Start outside the front gable rather than at the doorway');
  assert.equal((page.match(/L 962\.5 218\.0 L 962\.5 234\.0 L 956\.5 248\.0/g) || []).length, 2, 'SVG paving and its outline must agree at the house corner');
});

test('SW Terraço entrance flares smoothly in rust flagstone with zero stale checkered stub or crossing internal curbs', () => {
  assert.ok(!page.includes('M 848.8 281.2'), 'lote.html must not contain the stale disconnected pre-drone SW apron stub');
  assert.equal((page.match(/M 848\.6 266\.7 C 858\.5 275\.4/g) || []).length, 3, 'SVG SW flared apron base fill, stone pattern, and curb must match');
  const v = structuresWorld.triangles;
  let swPatioMouthStones = 0;
  for (let i = 0; i < v.length; i += 11) {
    const x = v[i], z = v[i + 2];
    if (x < 83.5 || x > 88.2 || z < 26.5 || z > 31.2) continue;
    const isGarageChecker =
      (near(v[i + 6], 0.28) && near(v[i + 7], 0.31) && near(v[i + 8], 0.35)) ||
      (near(v[i + 6], 0.34) && near(v[i + 7], 0.37) && near(v[i + 8], 0.42)) ||
      (near(v[i + 6], 0.44) && near(v[i + 7], 0.35) && near(v[i + 8], 0.28));
    assert.ok(!isGarageChecker, `Stale garage-checkered SW apron vertex found at (${x.toFixed(2)}, ${z.toFixed(2)})`);
    const isRustStone = near(v[i + 6], 0.64) && near(v[i + 7], 0.41) && near(v[i + 8], 0.25);
    if (isRustStone && x > 87.6 && z > 28.9 && z < 30.7) {
      swPatioMouthStones++;
    }
    const isWhiteCurb = near(v[i + 6], 0.87) && near(v[i + 7], 0.89) && near(v[i + 8], 0.91);
    if (isWhiteCurb) {
      const hl = Diorama.toHouseLocal(x, z);
      assert.ok(
        !(hl.lx > -3.28 && hl.lx < -2.25 && hl.lz > 6.45 && hl.lz < 8.27),
        `White curb vertex (${x.toFixed(2)}, ${z.toFixed(2)}) must trim flush at the South Terracotta Patio edge`
      );
      assert.ok(
        !(x > 87.15 && x < 87.95 && z > 29.05 && z < 30.35),
        `Internal crossing white curb found inside flared SW entrance apron at (${x.toFixed(2)}, ${z.toFixed(2)})`
      );
    }
  }
  assert.ok(swPatioMouthStones >= 12, `Expected flared rust flagstone apron across SW patio mouth, got ${swPatioMouthStones}`);
});

test('Structure photo associations reference real inventory items and do not mislabel Casinha as the campfire', () => {
  const literal = page.match(/var STRUCTURE_PHOTO_IDS = (\{[\s\S]*?\n      \});/)[1];
  const mapping = vm.runInNewContext('(' + literal + ')');
  const records = Lote.parseCSV(fs.readFileSync(path.join(root, '_data/lote.csv'), 'utf8'));
  const ids = new Set(records.map(p => p.id));
  for (const references of Object.values(mapping)) {
    for (const id of references) assert.ok(ids.has(id), `Photo ${id} must exist`);
  }
  assert.equal(mapping['half-moon-campfire'].length, 0, 'No unrelated garden photo substitutes for a missing campfire reference');
  assert.equal(mapping['patio-circle'].length, 0, 'The 2D fire area uses the same honest missing-photo state');
  assert.equal(mapping['deposito-madeira'].length, 0);
});

test('Both A-frame roofs have parallel planes (+50 cm upper offset), two-roof aligned side dormers, and zero interior walls crossing the roof', () => {
  const profiles = Diorama.HOUSE_ROOF_PROFILES;
  const pitch = roof => (roof.ridgeY - roof.eaveY) / roof.halfWidth;
  assert.ok(Math.abs(pitch(profiles.north) - pitch(profiles.south)) < 1e-12);
  assert.ok(Math.abs(profiles.north.ridgeY - profiles.south.ridgeY - 0.50) < 1e-10, 'The larger second roof must sit exactly 50 cm (+0.50 m) upper to the first roof');
  const north = profiles.north;
  assert.ok(Math.abs(north.ridgeY - north.wallHalfWidth * pitch(north) - north.wallTopY) < 1e-10, 'The larger roof must meet its existing side walls');
  const world = structuresWorld;
  const normals = { north: [], south: [] };
  const dormerRoofTris = { east: [], west: [] };
  const hY = Diorama.computeTerrainElevation(91.4, 29.8);
  const mPitch = pitch(north);
  const vertices = world.triangles;

  for (let i = 0; i < vertices.length; i += 33) {
    const isRoofMetal = vertices[i + 10] === 25 || (near(vertices[i + 6], 0.60) && near(vertices[i + 7], 0.64) && near(vertices[i + 8], 0.69));
    const isSolarBlue = vertices[i + 10] === 26 || (near(vertices[i + 6], 0.06) && near(vertices[i + 7], 0.16) && near(vertices[i + 8], 0.36));
    const isExteriorVentPipe = near(vertices[i + 6], 0.88) && near(vertices[i + 7], 0.91) && near(vertices[i + 8], 0.94);
    const isMainFloor = near(vertices[i + 6], 0.54) && near(vertices[i + 7], 0.36) && near(vertices[i + 8], 0.21);
    const pts = [0, 11, 22].map(offset => ({
      ...Diorama.toHouseLocal(vertices[i + offset], vertices[i + offset + 2]),
      ly: vertices[i + offset + 1] - hY
    }));

    // Verify 6x6m South cabin floor slab stays strictly inside ±south.wallHalfWidth (±3.22m)!
    if (isMainFloor && pts.every(p => p.lz >= profiles.south.zStart + 0.01 && p.lz <= 6.5)) {
      for (const p of pts) {
        assert.ok(Math.abs(p.lx) <= profiles.south.wallHalfWidth, `South cabin floor vertex at lx=${p.lx.toFixed(2)} protrudes outside ±${profiles.south.wallHalfWidth}m wall`);
      }
    }

    // Verify ZERO non-roof house triangles of ANY color/material come within 5 cm of (or cross above) either A-Frame roof plane!
    if (!isRoofMetal && !isSolarBlue && !isExteriorVentPipe && pts.some(p => Math.abs(p.lx) < 4.2 && p.lz >= -7.95 && p.lz <= 7.08 && p.ly > 1.2)) {
      for (const p of pts) {
        if (Math.abs(p.lx) > 4.2 || p.lz < -7.95 || p.lz > 7.08 || p.ly <= 1.2) continue;
        if (p.lz >= -4.85 && p.lz <= -1.85 && p.ly >= 2.30) continue; // projecting 2nd-floor side dormers & floor slab
        if (p.ly > 5.80 && Math.abs(p.lx) < 0.35) continue;          // ridge-top Starlink dish
        if (p.lx > 1.65 && p.lx < 2.05 && p.lz > 0.65 && p.lz < 1.05) continue; // exterior chimney flue
        const activeRidge = p.lz <= profiles.north.zEnd + 0.005 ? profiles.north.ridgeY : profiles.south.ridgeY;
        const roofY = activeRidge - Math.abs(p.lx) * mPitch;
        assert.ok(p.ly <= roofY - 0.05, `House polygon vertex at (lx=${p.lx.toFixed(2)}, ly=${p.ly.toFixed(2)}, lz=${p.lz.toFixed(2)}) comes within 5cm of or crosses roof (${roofY.toFixed(2)}m)`);
      }
    }

    if (!isRoofMetal) continue;
    const minZ = Math.min(...pts.map(p => p.lz));
    const maxZ = Math.max(...pts.map(p => p.lz));
    if (pts.every(p => p.lx > -0.01 && p.lx < 4.6) && maxZ - minZ >= 6) {
      const module = minZ < -1 ? 'north' : 'south';
      normals[module].push([vertices[i + 3], vertices[i + 4], vertices[i + 5]]);
    } else if (pts.every(p => p.ly > 3.2 && p.lz > -5.1 && p.lz < -1.7)) {
      if (pts.every(p => p.lx > 1.2)) dormerRoofTris.east.push(pts);
      if (pts.every(p => p.lx < -1.2)) dormerRoofTris.west.push(pts);
    }
  }

  assert.equal(normals.north.length, 2);
  assert.equal(normals.south.length, 2);
  const a = normals.north[0], b = normals.south[0];
  const dot = a.reduce((sum, value, index) => sum + value * b[index], 0);
  assert.ok(Math.abs(dot) > 0.99999, 'The actual rendered larger and smaller roof planes must be parallel');

  // Both 2nd-floor side dormers ("small houses") have two pitched roof slopes (4 triangles each) reaching north.halfWidth!
  assert.equal(dormerRoofTris.east.length, 4, 'East 2nd-floor small house dormer must have two pitched corrugated roof quads (4 triangles)');
  assert.equal(dormerRoofTris.west.length, 4, 'West 2nd-floor small house dormer must have two pitched corrugated roof quads (4 triangles)');
  const maxEastDormerX = Math.max(...dormerRoofTris.east.flat().map(p => p.lx));
  const minWestDormerX = Math.min(...dormerRoofTris.west.flat().map(p => p.lx));
  assert.ok(Math.abs(maxEastDormerX - profiles.north.halfWidth) < 1e-5, 'East dormer overhanging eaves must align with larger North roof halfWidth');
  assert.ok(Math.abs(minWestDormerX + profiles.north.halfWidth) < 1e-5, 'West dormer overhanging eaves must align with larger North roof halfWidth');
});
