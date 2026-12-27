const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Motion = require('../../assets/js/lote-motion.js');
const Game = require('../../assets/js/lote-game.js');
const Diorama = require('../../assets/js/lote-3d-diorama.js');
const Lote = require('../../assets/js/lote-manager.js');

const read = file => fs.readFileSync(path.resolve(__dirname, '../..', file), 'utf8');
const POSES = new Function(read('js/yoga-poses.js') + '; return POSES;')();

test('Maya, Kid, and Ant action catalogs cover every requested behavior with unique shader codes', () => {
  const mayaIds = Motion.MAYA_ACTIONS.map(a => a.id);
  for (const req of ['roll', 'bark', 'wag', 'circle', 'scratch', 'sniff', 'rest', 'downdog', 'updog']) {
    assert.ok(mayaIds.includes(req), `Missing Maya action: ${req}`);
  }
  assert.ok(Motion.KID_IDLE_ACTIONS.length >= 6, 'Kid must have a rich idle repertoire');
  assert.ok(Motion.ANT_IDLE_ACTIONS.length >= 5, 'Ant must have a rich idle repertoire');
  const allCodes = [...Motion.MAYA_ACTIONS, ...Motion.KID_IDLE_ACTIONS, ...Motion.ANT_IDLE_ACTIONS].map(a => a.code);
  assert.equal(new Set(allCodes).size, allCodes.length, 'Every action must map to a unique GLSL code');
  assert.ok(Motion.MAYA_IDLE_CYCLE.every(id => mayaIds.includes(id)));
  assert.ok(Motion.KID_IDLE_CYCLE.every(id => Motion.KID_IDLE_ACTIONS.some(a => a.id === id)));
  assert.ok(Motion.ANT_IDLE_CYCLE.every(id => Motion.ANT_IDLE_ACTIONS.some(a => a.id === id)));
});

test('All 76 real yoga poses retarget cleanly onto Explorer, Dog (Maya), and Ant rigs with finite grounded kinematics', () => {
  assert.ok(POSES.length >= 69, `Expected >= 69 real poses, found ${POSES.length}`);
  const numericFields = [
    'bodyPitch', 'bodyRoll', 'pelvisY', 'ubPitch', 'headPitch',
    'laRot', 'leRot', 'raRot', 'reRot', 'llRot', 'lkRot', 'rlRot', 'rkRot',
    'hipsYaw', 'tailBoost', 'spinYaw', 'circleOffsetX', 'circleOffsetZ', 'bounceY'
  ];
  for (const pose of POSES) {
    for (const species of ['explorer', 'dog', 'ant']) {
      const frame = Motion.retargetYogaToAnthropode(pose, species, POSES);
      assert.equal(frame.species, species);
      for (const field of numericFields) {
        assert.ok(Number.isFinite(frame[field]), `${pose.id} (${species}) ${field} must be finite`);
      }
      assert.ok(frame.pelvisY >= -0.35 && frame.pelvisY <= 0.65, `${pose.id} (${species}) pelvisY out of bounds: ${frame.pelvisY}`);
    }
  }
  // Distinct biological semantics across key poses
  const downDogMaya = Motion.retargetYogaToAnthropode(POSES.find(p => p.id === 'adho-mukha-svanasana'), 'dog', POSES);
  const upSaluteMaya = Motion.retargetYogaToAnthropode(POSES.find(p => p.id === 'urdhva-hastasana'), 'dog', POSES);
  assert.ok(downDogMaya.bodyPitch > 0.2, 'Maya downward dog must pitch forward into play-bow');
  assert.ok(upSaluteMaya.bodyPitch < -0.3, 'Maya upward salute must rear up playfully');
  assert.ok(upSaluteMaya.tailBoost >= 0.9, 'Maya upward salute should wag excitedly');

  const upSaluteAnt = Motion.retargetYogaToAnthropode(POSES.find(p => p.id === 'urdhva-hastasana'), 'ant', POSES);
  assert.ok(upSaluteAnt.bodyPitch < -0.3, 'Ant upward salute should rear up onto hind legs');
});

test('Inherited yoga poses resolve parent vars faithfully', () => {
  const gorilla = POSES.find(p => p.id === 'padahastasana');
  const resolved = Motion.resolveYogaPoseVars(gorilla, POSES);
  assert.equal(resolved['--ub-rot'], 180, 'padahastasana inherits --ub-rot: 180 from uttanasana-a via padangusthasana');
  assert.equal(resolved['--la-rot'], -130, 'child pose overrides --la-rot');
});

test('Every dance mode produces continuous finite motion for Explorer, Dog, and Ant across full cycles', () => {
  assert.ok(Motion.DANCE_MODES.length >= 5);
  const mirrorPose = POSES.find(p => p.id === 'vrksasana');
  for (const dance of Motion.DANCE_MODES) {
    for (const species of ['explorer', 'dog', 'ant']) {
      let varied = false;
      const f0 = Motion.sampleDanceFrame(dance.id, 0, species, mirrorPose, POSES);
      for (let step = 1; step <= 16; step++) {
        const f = Motion.sampleDanceFrame(dance.id, step * 0.45, species, mirrorPose, POSES);
        assert.ok(Number.isFinite(f.bounceY) && Number.isFinite(f.laRot) && Number.isFinite(f.spinYaw), `${dance.id}/${species}`);
        if (Math.abs(f.laRot - f0.laRot) > 0.05 || Math.abs(f.hipsYaw - f0.hipsYaw) > 0.05 || Math.abs(f.spinYaw - f0.spinYaw) > 0.2 || Math.abs(f.bounceY - f0.bounceY) > 0.002) {
          varied = true;
        }
      }
      assert.ok(varied, `Dance ${dance.id} on ${species} must animate dynamically`);
    }
  }
  const twirlDog = Motion.sampleDanceFrame('twirl', 1.0, 'dog', mirrorPose, POSES);
  assert.ok(twirlDog.spinYaw > 0.5 && Math.hypot(twirlDog.circleOffsetX, twirlDog.circleOffsetZ) > 0.1);
});

test('Motion mastery tracks unique tricks & mirrored poses and unlocks advanced dances cleanly', () => {
  let st = Game.createInitialState('pt');
  const m0 = Motion.computeMotionMastery(st);
  assert.deepEqual(m0.unlockedDances.sort(), ['bounce', 'flow', 'mirror']);
  assert.equal(m0.nextUnlock.id, 'wave');

  // Repeat trick does not duplicate stars
  const r1 = Game.recordMayaTrick(st, 'roll');
  assert.equal(r1.isNew, true);
  assert.equal(r1.state.natureStars, 1);
  const r1dup = Game.recordMayaTrick(r1.state, 'roll');
  assert.equal(r1dup.isNew, false);
  assert.equal(r1dup.state.natureStars, 1);

  // Reach 3 points -> unlocks 'wave'
  let s = Game.recordMayaTrick(r1.state, 'bark').state;
  const r3 = Game.recordMirroredPose(s, 'adho-mukha-svanasana');
  assert.ok(r3.unlockedNow.includes('wave'), '3rd point must unlock Body Wave dance');

  // Reach 5 points -> unlocks 'twirl'
  s = Game.recordMayaTrick(r3.state, 'scratch').state;
  const r5 = Game.recordMirroredPose(s, 'vrksasana');
  assert.ok(r5.unlockedNow.includes('twirl'), '5th point must unlock Twirl dance');

  // State persistence round-trip
  const mem = new Map();
  const storage = { getItem: k => mem.get(k) || null, setItem: (k, v) => mem.set(k, v) };
  assert.equal(Game.saveGameState(storage, r5.state), true);
  const reloaded = Game.loadGameState(storage, 'pt');
  assert.deepEqual(reloaded.motionMastery.tricksDone.sort(), ['bark', 'roll', 'scratch']);
  assert.deepEqual(reloaded.motionMastery.posesDone.sort(), ['adho-mukha-svanasana', 'vrksasana']);
});

test('Companion ants build with articulated mode=ant geometry oriented forward (-Z) when companionCritters is enabled', () => {
  const { plants, biodiversity } = Lote.splitUnifiedLoteRecords(Lote.parseCSV(read('_data/lote.csv')));
  const world = Diorama.buildParaisoWorldMeshes({ plants, biodiversity, loteManager: Lote, companionCritters: true, mobile: true, cull: true });
  const compAnts = world.animals.filter(a => a.mode === 'ant' && world.pickTargets[a.target].id.startsWith('companion-ant-'));
  assert.equal(compAnts.length, 6, 'Should build 6 articulated companion ants');
  for (const ant of compAnts) {
    assert.ok(ant.triEnd - ant.tri >= 60, 'Companion ant should include segmented body + jointed leg meshes');
    assert.ok(ant.lineEnd - ant.line >= 28, 'Companion ant should include 6 legs + 2 curved antennae lines');
  }
});

test('Service worker and lote.html load lote-motion.js at the same version', () => {
  const page = read('lote.html');
  const sw = read('lote/service-worker.js');
  for (const asset of ['js/lote-motion.js', 'js/lote-3d-diorama.js', 'js/lote-game.js', 'css/lote-game.css']) {
    const m = page.match(new RegExp('/assets/' + asset.replace('.', '\\.') + '\\?v=\\d+'));
    assert.ok(m && sw.includes("'" + m[0] + "'"), `Service worker must match lote.html version for ${asset}`);
  }
});

test('All 7 Explorer outfits encode exact rigid bone IDs across arms, forearms, legs, torso, and head', () => {
  const { plants, biodiversity } = Lote.splitUnifiedLoteRecords(Lote.parseCSV(read('_data/lote.csv')));
  const world = Diorama.buildParaisoWorldMeshes({ plants, biodiversity, loteManager: Lote, companionCritters: true, mobile: true, cull: true });
  const explorers = world.animals.filter(a => a.mode === 'explorer');
  assert.equal(explorers.length, 7, 'All 7 Explorer outfits must be present');
  for (const ex of explorers) {
    const seen = new Set();
    for (let i = ex.tri; i < ex.triEnd; i++) {
      const f = world.triangles[i * 11 + 10];
      if (f <= -10.5 && f >= -20.5) seen.add(Math.floor(-f - 9.5));
      else if (f <= -100.5 && f >= -120.5) seen.add(Math.floor(-f - 109.5));
      else if (f === -1.0) seen.add(0);
    }
    for (let bone = 0; bone <= 10; bone++) {
      assert.ok(seen.has(bone), `Outfit ${ex.outfit} missing rigid bone ${bone}`);
    }
  }
});

test('Ceiling detection, edge detection, rotated Bambu floor surfaces, and anthropode collisions work accurately', () => {
  // Bambu & Redes rotated surfaces: deck (2.68m), taut hammock pit net (~2.72m), wooden rim (2.84m), low dock (2.43m)
  const deckPt = Diorama.fromBambooLocal(0.0, -1.55);
  assert.equal(Diorama.resolveWalkerSurface({ x: deckPt.x, z: deckPt.z, floorLevel: 0 }).y, 2.68);
  const netPt = Diorama.fromBambooLocal(-1.05, 2.35);
  const netY = Diorama.resolveWalkerSurface({ x: netPt.x, z: netPt.z, floorLevel: 0 }).y;
  assert.ok(netY >= 2.70 && netY <= 2.76, `Hammock net surface should sit on net (got ${netY})`);
  const rimPt = Diorama.fromBambooLocal(-2.04, 2.35);
  assert.equal(Diorama.resolveWalkerSurface({ x: rimPt.x, z: rimPt.z, floorLevel: 0 }).y, 2.84);
  const dockPt = Diorama.fromBambooLocal(-2.90, 0.0);
  assert.equal(Diorama.resolveWalkerSurface({ x: dockPt.x, z: dockPt.z, floorLevel: 0 }).y, 2.43);

  // Ceiling detection: Bambu vault, projector box underside, suspended hammock, Casa A-Frame floors, Dome 6m
  const projPt = Diorama.fromBambooLocal(0.0, -0.75);
  const projCeil = Diorama.resolveCeilingHeight(projPt.x, projPt.z, 0);
  assert.equal(projCeil.kind, 'bamboo-projector');
  assert.ok(projCeil.clearanceM < 2.3 && projCeil.clearanceM > 1.8);

  const hamPt = Diorama.fromBambooLocal(1.35, -0.45);
  const hamCeil = Diorama.resolveCeilingHeight(hamPt.x, hamPt.z, 0);
  assert.equal(hamCeil.kind, 'bamboo-hammock');
  assert.ok(hamCeil.clearanceM < 1.3);

  const domeCeil = Diorama.resolveCeilingHeight(100.15, 18.85, 0);
  assert.equal(domeCeil.kind, 'geodesic-dome');
  assert.ok(domeCeil.clearanceM > 2.5 && domeCeil.clearanceM < 3.5);

  const loftPt = Diorama.fromHouseLocal(0.0, -2.5);
  assert.equal(Diorama.resolveCeilingHeight(loftPt.x, loftPt.z, 1).kind, 'house-porao-slab');
  assert.equal(Diorama.resolveCeilingHeight(loftPt.x, loftPt.z, 2).kind, 'house-loft-slab');
  assert.equal(Diorama.resolveCeilingHeight(loftPt.x, loftPt.z, 3).kind, 'house-loft-rafters');

  // Open sky outside structures
  assert.equal(Diorama.resolveCeilingHeight(40.0, 40.0, 0).ceilingY, Infinity);

  // Edge detection near Bambu deck rim vs center
  const centerEdge = Diorama.detectDropEdge(deckPt.x, deckPt.z, 0, 0.22);
  assert.equal(centerEdge.nearEdge, false);
  const rimEdgePt = Diorama.fromBambooLocal(2.60, -1.55);
  const rimEdge = Diorama.detectDropEdge(rimEdgePt.x, rimEdgePt.z, 0, 0.22);
  assert.equal(rimEdge.nearEdge, true);
  assert.ok(rimEdge.dropM >= 0.24);

  // Collisions: East bar counter, Yoga projector sheet, campfire, player<->Maya separation
  const sheetHit = Diorama.fromBambooLocal(0.0, -3.85);
  const sheetPrev = Diorama.fromBambooLocal(0.0, -3.10);
  const resSheet = Diorama.resolveAnthropodeCollisions(sheetHit.x, sheetHit.z, sheetPrev.x, sheetPrev.z, 0, { radius: 0.22 });
  assert.equal(resSheet.hitWall, true, 'Must collide with hanging Yoga projector sheet');

  const barHit = Diorama.fromBambooLocal(2.35, 1.1);
  const barPrev = Diorama.fromBambooLocal(1.60, 1.1);
  const resBar = Diorama.resolveAnthropodeCollisions(barHit.x, barHit.z, barPrev.x, barPrev.z, 0, { radius: 0.22 });
  assert.equal(resBar.hitWall, true, 'Must collide with Bambu bar counter');

  const sepRes = Diorama.resolveAnthropodeCollisions(105.0, 12.0, 105.0, 12.6, 0, { radius: 0.22, otherActors: [{ x: 105.0, z: 12.0, r: 0.34 }] });
  assert.ok(Math.hypot(sepRes.x - 105.0, sepRes.z - 12.0) >= 0.55, 'Kid and Maya must maintain separation radius');

  // Campfire pit (calibrated center 70.65, 13.85)
  const fpRes = Diorama.resolveAnthropodeCollisions(70.65, 13.85, 70.65, 15.4, 0, { radius: 0.22 });
  assert.ok(Math.hypot(fpRes.x - 70.65, fpRes.z - 13.85) >= 0.92);

  // Boy (explorer) can leave the lot North boundary (Z < 2.5 -> Z < 0) freely along the Casinha -> Kayak S-Trail all the way onto the Kayak Dock!
  const kd = Diorama.WATER_WORLD_TOPOLOGY.kayakDock;
  const kdShoreZ = Diorama.SURROUNDINGS_TOPOLOGY.riverShoreSouthZ(kd.x);
  const trailPts = Diorama.WATER_WORLD_TOPOLOGY.kayakTrail.controlPoints.slice();
  trailPts[trailPts.length - 1] = [kd.x, kdShoreZ + 4.8];
  let wState = { x: trailPts[0][0], z: trailPts[0][1], floorLevel: 0 };
  for (let seg = 0; seg < trailPts.length - 1; seg++) {
    const [ax, az] = trailPts[seg];
    const [bx, bz] = trailPts[seg + 1];
    for (let s = 1; s <= 12; s++) {
      const u = s / 12;
      const wantX = ax + (bx - ax) * u;
      const wantZ = az + (bz - az) * u;
      const stepped = Diorama.stepWalkerState(wState, wantX, wantZ);
      const col = Diorama.resolveAnthropodeCollisions(stepped.x, stepped.z, wState.x, wState.z, 0, {
        radius: 0.22,
        species: 'explorer'
      });
      assert.equal(col.hitEdge, false, `Explorer must not snag on drop-edge at (${wantX.toFixed(2)}, ${wantZ.toFixed(2)})`);
      assert.ok(Math.hypot(col.x - wantX, col.z - wantZ) < 0.05, `Explorer blocked at (${wantX.toFixed(2)}, ${wantZ.toFixed(2)}) -> (${col.x.toFixed(2)}, ${col.z.toFixed(2)})`);
      wState = { x: col.x, z: col.z, floorLevel: stepped.floorLevel };
    }
  }
  assert.ok(wState.z < -20, `Explorer must cross far outside the North lot boundary onto the Kayak Dock (reached z=${wState.z.toFixed(2)})`);
  const dockSurf = Diorama.resolveWalkerSurface({ x: kd.x, z: kdShoreZ + 1.0, floorLevel: 0 });
  assert.ok(Math.abs(dockSurf.y - (kd.y + 0.06)) < 0.02, `Explorer must stand flush on the wooden kayak dock deck (${dockSurf.y} vs ${kd.y + 0.06})`);
});
