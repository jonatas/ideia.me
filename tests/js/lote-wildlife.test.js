const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Wildlife = require('../../assets/js/lote-wildlife.js');
const Diorama = require('../../assets/js/lote-3d-diorama.js');
const Lote = require('../../assets/js/lote-manager.js');

const read = file => fs.readFileSync(path.resolve(__dirname, '../..', file), 'utf8');
const { plants, biodiversity } = Lote.splitUnifiedLoteRecords(Lote.parseCSV(read('_data/lote.csv')));
const world = Diorama.buildParaisoWorldMeshes({ plants, biodiversity, loteManager: Lote, mobile: true, cull: true });
const id = a => world.pickTargets[a.target].id;
const animal = name => structuredClone(world.animals.find(a => id(a) === name));
const flat = () => 0;

test('Every mapped animal has one route, leaving fungi, supports and field records fixed', () => {
  const mapped = biodiversity.filter(b => ['insetos', 'fauna'].includes(b.grupo_id) && Lote.hasValidCoords(b));
  assert.deepEqual(world.animals.map(id).sort(), mapped.map(b => b.id).sort());
  for (const a of structuredClone(world.animals)) {
    const target = world.pickTargets[a.target];
    assert.equal(a.home.x, Number(target.bio.mapa_x));
    assert.equal(a.home.z, Number(target.bio.mapa_y));
    assert.ok(a.triEnd > a.tri);
    let moved = false;
    for (let i = 0; i < 160; i++) {
      Wildlife.advance(a, a.duration / 80);
      assert.ok([a.x, a.y, a.z, a.yaw, a.effort].every(Number.isFinite), id(a));
      if (Math.hypot(a.x - a.home.x, a.y - a.home.y, a.z - a.home.z) > 0.06) moved = true;
    }
    assert.ok(moved, id(a));
    assert.equal(target.x, a.home.x);
    assert.equal(target.z, a.home.z);
  }
});

test('Flower visits land, pause, carry pollen and count only transfers between different blooms', () => {
  const a = animal('borboleta-prateada-maracuja');
  const first = a.legs[1], second = a.legs[2];
  assert.equal(first.from.type, 'flower');
  assert.equal(second.from.type, 'flower');
  Wildlife.advance(a, first.start + first.pause / 2);
  assert.equal(a.x, first.from.x);
  assert.equal(a.y, first.from.y);
  assert.equal(a.effort, 0);
  assert.equal(a.visits, 0);
  assert.equal(a.pollen, first.from);
  Wildlife.advance(a, second.start + second.pause / 2 - a.elapsed);
  assert.equal(a.visits, 1);
  assert.equal(a.activity, 'polinizando');
  const pose = structuredClone(a);
  Wildlife.advance(a, 0);
  assert.deepEqual(a, pose);
  const solo = Wildlife.plan('bee', 'bee', 0, 1, 0, 0.42, [first.from].map(site => ({ ...site, x: 1, z: 0 })), flat);
  Wildlife.advance(solo, solo.duration * 3);
  assert.equal(solo.visits, 0);
  const empty = Wildlife.plan('butterfly', 'butterfly', 0, 1, 0, 0.8, [], flat);
  Wildlife.advance(empty, empty.duration + 1);
  assert.equal(empty.pollen, null);
});

test('Birds return to perches, web spiders stay on silk and larvae stay on their leaf', () => {
  const bird = animal('fauna-tucano-bico-verde');
  const perch = bird.legs[1];
  assert.equal(perch.from.type, 'branch');
  assert.equal(perch.from, bird.legs.at(-1).from);
  Wildlife.advance(bird, perch.start + 1);
  assert.equal(bird.activity, 'no galho');
  assert.equal(bird.effort, 0);
  const larva = animal('lagarta-do-limoeiro');
  const web = animal('aranha-de-prata');
  const walker = animal('aranha-caranguejeira-vitalius');
  assert.equal(walker.mode, 'walk');
  for (let i = 0; i < 250; i++) {
    Wildlife.advance(larva, 0.1);
    Wildlife.advance(web, 0.1);
    assert.ok(Math.abs(larva.x - larva.home.x) < 0.10);
    assert.equal(larva.z, larva.home.z);
    assert.equal(web.z, web.home.z);
    assert.ok(Math.hypot(web.x - web.home.x, web.y - web.home.y) < 0.30);
  }
});

test('Mobile batches cover the original draw order once and share poses after worker transfer', () => {
  const { batches, animals } = structuredClone({ batches: world.batches, animals: world.animals });
  let next = 0;
  for (const b of batches) {
    assert.equal(b.start, next);
    assert.ok(b.end > next && b.end % 3 === 0);
    if (b.animal) assert.ok(animals.includes(b.animal));
    else for (let i = b.start * 11; i < b.end * 11; i += 11) {
      const t = world.triangles;
      assert.ok(Math.hypot(t[i] - b.x, t[i + 1] - b.y, t[i + 2] - b.z) <= b.r);
    }
    next = b.end;
  }
  assert.equal(next, world.triVertexCount);
  assert.equal(batches.filter(b => b.animal).length, animals.length);
});

test('The offline cache and page include every worker module at the same version', () => {
  const page = read('lote.html'), cache = read('lote/service-worker.js');
  const modules = read('lote/mesh-worker.js').match(/\/assets\/js\/lote-[\w-]+\.js\?v=\d+/g);
  assert.ok(modules.length >= 5);
  for (const asset of modules) {
    assert.ok(page.includes(asset), asset);
    assert.ok(cache.includes(asset), asset);
  }
  assert.ok(cache.includes("'/lote/mesh-worker.js'"));
});

test('Wildlife sizes use centimetres on the actual animated mesh, independent of the pick radius', () => {
  const limits = { butterfly: 0.121, moth: 0.141, bee: 0.06, fly: 0.035, spider: 0.17,
    hopper: 0.07, beetle: 0.07, bug: 0.03, stick: 0.16, mantis: 0.10, damselfly: 0.08,
    caterpillar: 0.08, toad: 0.16, dog: 1.30 };
  for (const a of world.animals) {
    const limit = a.kind === 'bird' ? (/azulao|coleirinho|sabia/.test(id(a)) ? 0.36 : 1) : limits[a.kind];
    const extent = [0, 1, 2].map(axis => {
      const values = [];
      for (let i = a.tri; i < a.triEnd; i++) values.push(world.triangles[i * 11 + axis]);
      return Math.max(...values) - Math.min(...values);
    });
    assert.ok(a.scale > 0 && Math.max(...extent) > 0.01 && Math.max(...extent) <= limit, id(a) + ' ' + extent);
  }
});

test('Walk mode hides tiny, offscreen and occluded bodies even when their pins were hovered', () => {
  const a = animal('louva-a-deus');
  const t = { ...world.pickTargets[a.target], bodyY: a.home.y };
  const body = { visible: true, x: 320, y: 240, w: 2.2, ndcZ: 0.8 };
  const visible = (eye, changes = {}) =>
    Diorama.visibleInsect(world.blockers, eye, t, { ...body, ...changes }, 640, 480);
  const basement = [93.02, 4.1, 18.98];
  assert.ok(a.home.y > 2.44 && a.home.y < 2.46);
  for (const leg of a.legs) assert.ok(leg.heights.every(y => y > 2.44));
  assert.ok(visible(basement));
  assert.ok(!visible(basement, { x: -1 }));
  assert.ok(!visible(basement, { w: 5.5 }));
  assert.ok(!visible([94, 7, 18], { w: 4.54 }), 'upstairs floor blocks the mantis');
  assert.ok(!visible([94, 4, 11]));
  assert.equal(Diorama.findClosestDioramaTarget([], [t], { cameraMode: 'walk', hoveredTarget: t }), null);
});

test('The lens frames centimetre-scale bodies on either screen orientation without changing the mesh', () => {
  for (const aspect of [390/844, 1250/800]) {
    const zoom = Diorama.insectZoom(0.09, 2.2, aspect);
    const fraction = zoom * 0.09 / (2 * 2.2 * Math.tan(29 * Math.PI/180) * Math.min(1, aspect));
    assert.ok(fraction > 0.30 && fraction < 0.42);
  }
  assert.equal(Diorama.insectZoom(0.02, 6, 1), 48);
  assert.equal(Diorama.insectZoom(0.14, 0.35, 1), 2);
});

test('Maya (3-year-old Border Collie) patrols Paraíso companion stops, hugs sloped ground and pauses cleanly', () => {
  const maya = animal('fauna-maya-border-collie');
  assert.ok(maya, 'fauna-maya-border-collie must be planned as an animated 3D organism');
  assert.equal(maya.mode, 'dog');
  assert.equal(maya.kind, 'dog');
  assert.equal(maya.legs.length, 10, 'Maya patrol circuit should connect 10 Paraíso companion & patrol stops');
  assert.ok(maya.legs.every(l => l.heights.length === 25), 'Every dog leg must sample 24 slope intervals (25 heights)');
  assert.ok(Math.abs(maya.home.y - 2.44) < 0.03, `Maya veranda home floor (${maya.home.y}) must rest flush on Casinha 2.44m veranda`);

  // Verify resting state at Casinha veranda home
  Wildlife.advance(maya, maya.legs[0].pause * 0.5);
  assert.equal(maya.effort, 0);
  assert.equal(maya.activity, 'descansando atenta na varanda');
  const frozen = structuredClone(maya);
  Wildlife.advance(maya, 0);
  assert.deepEqual(maya, frozen, 'Reduced-motion zero-dt step must keep Maya deterministic');

  // Verify trotting & brisk herding sprint legs across the lot
  const seenActivities = new Set([maya.activity]);
  let maxDistFromVeranda = 0;
  for (let step = 0; step < 240; step++) {
    Wildlife.advance(maya, maya.duration / 200);
    seenActivities.add(maya.activity);
    maxDistFromVeranda = Math.max(maxDistFromVeranda, Math.hypot(maya.x - maya.home.x, maya.z - maya.home.z));
    assert.ok(maya.y >= 1.8 && maya.y <= 9.2, `Maya elevation (${maya.y}) must stay grounded on Paraíso terrain`);
  }
  assert.ok(maxDistFromVeranda > 20, `Maya patrol must reach Casa A-Frame & Doghouse (>20m from Casinha, got ${maxDistFromVeranda.toFixed(1)}m)`);
  assert.ok(seenActivities.has('troteando pelo lote'), 'Maya must exhibit patrol trotting state');
  assert.ok(seenActivities.has('pastoreando alegre'), 'Maya must exhibit brisk Border Collie herding sprint state');
  assert.ok(seenActivities.has('acompanhando no ateliê') || seenActivities.has('bebendo água na casinha'), 'Maya must visit companion/water waypoints');

  // Off-lot synthetic fallback check
  const syntheticDog = Wildlife.plan('dog', 'fauna-maya-border-collie', 0, 1, 0, 0.37, [], flat);
  assert.equal(syntheticDog.legs.length, 4);
  Wildlife.advance(syntheticDog, syntheticDog.duration * 0.4);
  assert.ok(Number.isFinite(syntheticDog.x) && Number.isFinite(syntheticDog.yaw));
});

test('Maya always contours around the campfire stone ring, buildings, pond water and tree trunks without colliding', () => {
  const maya = animal('fauna-maya-border-collie');
  const fireCx = 70.65, fireCz = 13.85;
  let minFireDist = Infinity;
  let minStructClearance = Infinity;
  for (let step = 0; step < 1000; step++) {
    Wildlife.advance(maya, maya.duration / 1000);
    const dFire = Math.hypot(maya.x - fireCx, maya.z - fireCz);
    if (dFire < minFireDist) minFireDist = dFire;
    const clr = Wildlife.minPointClearance(maya.x, maya.z, Wildlife.PARAISO_DOG_OBSTACLES, 0.18);
    if (clr < minStructClearance) minStructClearance = clr;
  }
  assert.ok(minFireDist >= 1.18, `Maya patrol must contour around campfire (70.65, 13.85); min distance was ${minFireDist.toFixed(3)}m`);
  assert.ok(minStructClearance >= 0, `Maya patrol must stay clear of all Paraíso structures & pond; min clearance was ${minStructClearance.toFixed(3)}m`);

  // Direct cross-campfire summon / ride contour check
  const crossSpline = Wildlife.sampleContourSpline(
    { x: 72.50, z: 14.20 },
    { x: 68.50, z: 13.50 },
    Wildlife.PARAISO_DOG_OBSTACLES,
    Wildlife.DOG_CLEARANCE_M,
    36
  );
  assert.ok(crossSpline.points.length >= 4, 'Path across campfire must insert exterior contour waypoints');
  for (let i = 0; i < crossSpline.xs.length; i++) {
    const df = Math.hypot(crossSpline.xs[i] - fireCx, crossSpline.zs[i] - fireCz);
    assert.ok(df >= 1.22, `Contoured ride/summon sample ${i} crossed too close to campfire (${df.toFixed(3)}m)`);
  }

  // Player-controlled Maya / walker solid collision check against campfire
  const pushed = Diorama.resolveAnthropodeCollisions(70.68, 13.86, 72.0, 14.2, 0, { radius: 0.24, species: 'dog' });
  assert.ok(pushed.hitWall, 'Walking straight into campfire must trigger solid collision pushout');
  assert.ok(Math.hypot(pushed.x - fireCx, pushed.z - fireCz) >= 1.13, 'Collision pushout must keep Maya outside campfire boulders');

  // Verify 2.0m L-shaped Casinha cobblestone sidewalk polyline reaching North Reserve boundary
  const casinhaLPath = Diorama.STONE_WALKWAY_POLYLINES
    ? Diorama.STONE_WALKWAY_POLYLINES[9]
    : null;
  if (casinhaLPath) {
    assert.equal(casinhaLPath.at(-1)[1], 4.25);
  }
});

test('Physical 3D stones block ground-level Toad laterally and support landing/stopping cleanly ON TOP when jumping', () => {
  const stones = Diorama.getPhysicalStones();
  assert.ok(Array.isArray(stones) && stones.length >= 90, `Expected comprehensive 3D stone physics catalog, got ${stones && stones.length}`);

  // Test across multiple distinct Paraíso stone types: Casinha rockery boulder, Front lawn boulder, River-stone cairn, Pond coping stone, Circular Stone Bench
  const samples = [
    { label: 'Casinha ochre boulder (rk=6)', x: 74.8 + 6 * 0.78, z: 14.55 + 6 * 0.06, prevX: 74.8 + 6 * 0.78, prevZ: 13.85 },
    { label: 'Front lawn fieldstone boulder', x: 89.65, z: 35.05, prevX: 89.65, prevZ: 34.40 },
    { label: 'Bamboo organ river-pebble cairn', x: 91.80, z: 37.08, prevX: 91.80, prevZ: 36.60 },
    { label: 'Lago de Pedra South basalt block', x: 95.35 + 2 * 0.62, z: 14.18, prevX: 95.35 + 2 * 0.62, prevZ: 14.70 }
  ];

  for (const s of samples) {
    const baseTerrainY = Diorama.computeTerrainElevation(s.x, s.z);
    const phys = Diorama.evaluateStonePhysicsAt(s.x, s.z, 0.08);
    assert.ok(phys.onStone, `${s.label} must register as a physical 3D stone`);
    assert.ok(phys.topY > baseTerrainY + 0.15, `${s.label} topY (${phys.topY}) must sit proudly above terrain (${baseTerrainY.toFixed(3)})`);

    // 1) Walking at ground level WITHOUT jumping: Toad MUST be blocked outside the stone (never inside!)
    const groundFootY = Diorama.computeTerrainElevation(s.prevX, s.prevZ);
    const blocked = Diorama.resolveAnthropodeCollisions(s.x, s.z, s.prevX, s.prevZ, 0, {
      radius: 0.08,
      species: 'toad',
      footWorldY: groundFootY,
      allowDrop: true
    });
    assert.ok(blocked.hitWall, `${s.label} must laterally block Toad when walking at ground level`);
    assert.ok(Math.hypot(blocked.x - s.x, blocked.z - s.z) > 0.12, `${s.label} must keep Toad outside stone interior`);

    // 2) Jumping ABOVE the stone crown: Toad clears lateral collision and lands ON TOP of the stone surface!
    const airborne = Diorama.resolveAnthropodeCollisions(s.x, s.z, s.prevX, s.prevZ, 0, {
      radius: 0.08,
      species: 'toad',
      footWorldY: phys.topY + 0.18,
      allowDrop: true
    });
    assert.ok(Math.hypot(airborne.x - s.x, airborne.z - s.z) < 0.01, `${s.label} must allow jumping Toad over stone crown`);
    const landedSurf = Diorama.resolveWalkerSurface({ x: airborne.x, z: airborne.z, floorLevel: 0, bodyRadius: 0.08 });
    assert.ok(Math.abs(landedSurf.y - phys.topY) < 0.005, `${s.label} must stop Toad ON TOP of stone (${landedSurf.y} vs ${phys.topY})`);

    // 3) While standing still on top of the stone, Toad is NOT pushed off
    const resting = Diorama.resolveAnthropodeCollisions(s.x + 0.02, s.z, s.x, s.z, 0, {
      radius: 0.08,
      species: 'toad',
      footWorldY: landedSurf.y,
      allowDrop: true
    });
    assert.ok(Math.hypot(resting.x - (s.x + 0.02), resting.z - s.z) < 0.01, `${s.label} must let Toad stand stably on top of the stone`);
  }

  // Campfire stone ring check: Toad jumping onto outer campfire boulder (r ~ 0.60m) lands ON TOP of the stone, while fire center (70.65, 13.85) stays blocked!
  const fireStoneX = 70.65 + 0.58, fireStoneZ = 13.85;
  const fireStonePhys = Diorama.evaluateStonePhysicsAt(fireStoneX, fireStoneZ, 0.08);
  assert.ok(fireStonePhys.onStone, 'Campfire perimeter boulder must have physical stone top surface');
  const toadOnFireStone = Diorama.resolveAnthropodeCollisions(fireStoneX, fireStoneZ, 71.8, 13.85, 0, {
    radius: 0.08,
    species: 'toad',
    footWorldY: fireStonePhys.topY + 0.15,
    allowDrop: true
  });
  assert.ok(Math.hypot(toadOnFireStone.x - fireStoneX, toadOnFireStone.z - fireStoneZ) < 0.02, 'Jumping Toad must land on top of campfire perimeter boulder');
  const toadIntoFlames = Diorama.resolveAnthropodeCollisions(70.65, 13.85, fireStoneX, fireStoneZ, 0, {
    radius: 0.08,
    species: 'toad',
    footWorldY: fireStonePhys.topY + 0.25,
    allowDrop: true
  });
  assert.ok(Math.hypot(toadIntoFlames.x - 70.65, toadIntoFlames.z - 13.85) >= 0.52, 'Inner campfire flames must remain blocked even mid-jump');
});
