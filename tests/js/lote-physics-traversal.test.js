const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Diorama = require('../../assets/js/lote-3d-diorama.js');

const dioramaSrc = fs.readFileSync(path.resolve(__dirname, '../../assets/js/lote-3d-diorama.js'), 'utf8');

test('S-trail tread yaw aligns perpendicular to path direction across straight and diagonal bends', () => {
  const dirs = [
    [0, -1],
    [-1, -1],
    [1, -1],
    [-0.6, -0.8],
    [0.85, -0.52]
  ];
  for (const [dx, dz] of dirs) {
    const yaw = Diorama.computeTrailSegmentYaw(dx, dz);
    const cosR = Math.cos(yaw), sinR = Math.sin(yaw);
    // Exact addBox transform: local +Z (0, 1) -> (-sinR, cosR), local +X (1, 0) -> (cosR, sinR)
    const fwdX = -sinR, fwdZ = cosR;
    const len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    assert.ok(Math.abs(fwdX - ux) < 1e-6 && Math.abs(fwdZ - uz) < 1e-6,
      `Expected tread depth (+Z) to align with (${ux.toFixed(3)}, ${uz.toFixed(3)}), got (${fwdX.toFixed(3)}, ${fwdZ.toFixed(3)})`);
    const sideX = cosR, sideZ = sinR;
    assert.ok(Math.abs(sideX * ux + sideZ * uz) < 1e-6, 'Tread width (+X) must be perpendicular to S-trail tangent');
  }
});

test('S-trail source fixes upside-down ribbon winding, side skirts, +0.14m lift, and final dock post', () => {
  assert.ok(dioramaSrc.includes('mb.addQuad(prevLeft, lPt, rPt, prevRight, earthBedCol, 31, [0, 1, 0])'),
    'S-trail ribbon quad must wind CCW facing +Y UP');
  assert.ok(!dioramaSrc.includes('mb.addQuad(prevLeft, prevRight, rPt, lPt, earthBedCol'),
    'Upside-down S-trail quad winding must be removed');
  assert.ok(dioramaSrc.includes('computeTrailSegmentYaw(dx, dz)'), 'S-trail step treads must use computeTrailSegmentYaw');
  assert.ok(dioramaSrc.includes('var isLastPt = (i === trailPts.length - 1);'), 'Final handrail post must connect to dock edge');
  assert.ok(dioramaSrc.includes('return ground + 0.14;'), 'S-trail bed must clear hillside slopes at +0.14m');
  assert.ok(dioramaSrc.includes('Math.max(ground + 0.12, kd.y + 0.08)'), 'S-trail end must never dip below shoreline grass');
  assert.ok(dioramaSrc.includes('SURROUNDINGS_TOPOLOGY.computeElevation(eyeX, eyeZ)'),
    '3rd-person camera must use surroundings elevation outside lot bounds (Kayak Dock, Barragem & Salto!)');
});

test('S-trail resolves smoothly walkable surface from Casinha down to wooden Kayak Launch Dock', () => {
  const kd = Diorama.WATER_WORLD_TOPOLOGY.kayakDock;
  const shoreZ = Diorama.SURROUNDINGS_TOPOLOGY.riverShoreSouthZ(kd.x);
  const startY = Diorama.resolveWalkerSurface({ x: 74.62, z: 4.25, floorLevel: 0 }).y;
  const midY = Diorama.resolveWalkerSurface({ x: 59.5, z: -9.8, floorLevel: 0 }).y;
  const approachY = Diorama.resolveWalkerSurface({ x: kd.x, z: shoreZ + 6.2, floorLevel: 0 }).y;
  const dockY = Diorama.resolveWalkerSurface({ x: kd.x, z: shoreZ + 4.8, floorLevel: 0 }).y;
  assert.ok(startY > midY, `Trail should descend from Casinha (${startY}) to mid S-bend (${midY})`);
  assert.ok(midY > approachY, `Trail should descend from mid S-bend (${midY}) to dock approach (${approachY})`);
  const approachGround = Diorama.SURROUNDINGS_TOPOLOGY.computeElevation(kd.x, shoreZ + 6.2);
  assert.ok(approachY >= approachGround + 0.05,
    `Trail approach surface (${approachY}) must stay cleanly above shoreline grass (${approachGround})`);
  assert.ok(Math.abs(dockY - (kd.y + 0.06)) < 0.02, `Dock top ${dockY} must align with wooden deck ${kd.y + 0.06}`);
});

test('Step transition physics distinguishes smooth step-up, agile hop-up, grounded step-down, and real edge fall', () => {
  assert.equal(Diorama.classifyStepTransition(0.0).kind, 'flat');
  const up = Diorama.classifyStepTransition(0.20);
  assert.equal(up.kind, 'step-up');
  assert.equal(up.keepGrounded, true);
  assert.ok(up.kneeLift > 0.5);

  const hop = Diorama.classifyStepTransition(0.40, { hopReady: true });
  assert.equal(hop.kind, 'hop-up');
  assert.equal(hop.keepGrounded, false);
  assert.ok(hop.hopVy >= 2.9);

  const dn = Diorama.classifyStepTransition(-0.22);
  assert.equal(dn.kind, 'step-down');
  assert.equal(dn.keepGrounded, true);
  assert.ok(dn.stepDownDip > 0.3);

  const fall = Diorama.classifyStepTransition(-1.85);
  assert.equal(fall.kind, 'edge-fall');
  assert.equal(fall.keepGrounded, false);
  assert.ok(fall.fallStartVy < 0);

  const blocked = Diorama.classifyStepTransition(0.85, { isNorthTrail: false });
  assert.equal(blocked.kind, 'blocked');
});

test('Edge detection and real falling work across the Barragem crest and open outdoor drops', () => {
  // Barragem sluice gate deck (x=-208.85, z=-107.0) drops 8.82 m to the basalt rock apron below (-9.52 m)!
  const damEdge = Diorama.detectDropEdge(-208.85, -107.0, 0, 0.22);
  assert.equal(damEdge.nearEdge, true, 'Barragem sluice crest rim must detect nearby drop edge');
  assert.equal(damEdge.steepEdge, true, 'Barragem sluice crest rim must detect steep drop edge');
  assert.ok(damEdge.dropM > 8.0, `Expected real drop > 8m at Barragem sluice rim, got ${damEdge.dropM}m`);

  // Spillway crest (x=-208.85, z=-89.0) drops 5.97 m
  const spillEdge = Diorama.detectDropEdge(-208.85, -89.0, 0, 0.22);
  assert.equal(spillEdge.steepEdge, true);
  assert.ok(spillEdge.dropM > 5.5, `Expected drop > 5.5m at spillway rim, got ${spillEdge.dropM}m`);

  // With allowDrop: true (Explorer), stepping past the Barragem crest rim is allowed to fall under gravity!
  const prevX = -208.8, nextX = -209.3, zDam = -107.0;
  const clampedRes = Diorama.resolveAnthropodeCollisions(nextX, zDam, prevX, zDam, 0, {
    species: 'maya', radius: 0.22, allowDrop: false, maxDropM: 0.44
  });
  const dropRes = Diorama.resolveAnthropodeCollisions(nextX, zDam, prevX, zDam, 0, {
    species: 'explorer', radius: 0.22, allowDrop: true, maxDropM: 0.44
  });
  assert.equal(clampedRes.hitEdge, true, 'Non-dropping actor should still be protected from Barragem crest fall');
  assert.equal(dropRes.hitEdge, false, 'Explorer with allowDrop must step cleanly off open edges');
  assert.ok(Math.abs(dropRes.x - nextX) < 1e-4, 'Explorer must pass edge coordinate cleanly so gravity takes over');
});

test('Double-tap W (hold second W) sprint state machine behaves accurately', () => {
  const st = { active: false, lastWDownMs: -99999, wHeld: false, upHeld: false };
  Diorama.updateDoubleTapSprint(st, 'keydown', 'KeyW', 1000, false);
  assert.equal(st.active, false, 'Single W press should walk');
  // Repeat while holding first W must NOT trigger sprint
  Diorama.updateDoubleTapSprint(st, 'keydown', 'KeyW', 1120, true);
  assert.equal(st.active, false, 'Held repeat W must not trigger double-tap sprint');
  // Slow second tap (> 340 ms) stays walking
  Diorama.updateDoubleTapSprint(st, 'keyup', 'KeyW', 1180, false);
  Diorama.updateDoubleTapSprint(st, 'keydown', 'KeyW', 1500, false);
  assert.equal(st.active, false, 'Slow W tap (>340ms) should not sprint');
  // Quick second tap (<= 340 ms) activates sprint and stays active while held
  Diorama.updateDoubleTapSprint(st, 'keyup', 'KeyW', 1580, false);
  Diorama.updateDoubleTapSprint(st, 'keydown', 'KeyW', 1720, false);
  assert.equal(st.active, true, 'Double W within 340ms must activate sprint');
  Diorama.updateDoubleTapSprint(st, 'keydown', 'KeyW', 1900, true);
  assert.equal(st.active, true, 'Holding second W keeps sprinting');
  Diorama.updateDoubleTapSprint(st, 'keyup', 'KeyW', 2200, false);
  assert.equal(st.active, false, 'Releasing W exits sprint cleanly');
  // ArrowUp double tap also works
  Diorama.updateDoubleTapSprint(st, 'keydown', 'ArrowUp', 3000, false);
  Diorama.updateDoubleTapSprint(st, 'keyup', 'ArrowUp', 3060, false);
  Diorama.updateDoubleTapSprint(st, 'keydown', 'ArrowUp', 3200, false);
  assert.equal(st.active, true, 'Double ArrowUp activates sprint');
  Diorama.updateDoubleTapSprint(st, 'reset', 'KeyW', 3300, false);
  assert.equal(st.active, false, 'Reset clears sprint safely on blur');
});

test('Hover cape glide physics deploys mid-air, caps fall speed, boosts forward glide, and recharges on landing', () => {
  const cape = { active: false, energy: 1.0, maxDurationSec: 3.6, rechargeRate: 0.9, glideBlend: 0, wavePhase: 0 };
  // Cannot deploy while standing grounded
  const grounded = Diorama.stepHoverCapePhysics(cape, 0.016, { airborne: false, vy: 0, togglePressed: true });
  assert.equal(grounded.gliding, false);

  // Deploy mid-air with double-Space (second Space while airborne!)
  const deploy = Diorama.stepHoverCapePhysics(cape, 0.016, { airborne: true, vy: -4.2, gravity: 11.5, togglePressed: true });
  assert.equal(deploy.gliding, true);
  assert.equal(deploy.deployedNow, true);
  assert.equal(deploy.speedMultiplier, 1.28);
  assert.ok(deploy.vy > 0, 'Cape deploy should give gentle upward lift puff');

  // Step 2 seconds gliding: sink speed capped gently around -1.55 m/s and energy drains smoothly
  let res = deploy;
  for (let i = 0; i < 40; i++) {
    res = Diorama.stepHoverCapePhysics(cape, 0.05, { airborne: true, vy: res.vy, gravity: 11.5 });
  }
  assert.equal(res.gliding, true);
  assert.ok(res.vy >= -1.7 && res.vy <= -1.3, `Expected controlled hover sink speed near -1.55 m/s, got ${res.vy}`);
  assert.ok(cape.energy < 0.6 && cape.energy > 0.3, `Expected partial stamina drain, got ${cape.energy}`);
  assert.ok(cape.glideBlend > 0.9, 'Cape unfurl blend should reach open state');

  // Drain completely -> cape auto-folds
  for (let i = 0; i < 40; i++) {
    res = Diorama.stepHoverCapePhysics(cape, 0.05, { airborne: true, vy: res.vy, gravity: 11.5 });
  }
  assert.equal(res.gliding, false, 'Cape must fold cleanly when glide energy depletes');

  // Touching ground recharges stamina smoothly back to 1.0
  for (let i = 0; i < 25; i++) {
    Diorama.stepHoverCapePhysics(cape, 0.05, { airborne: false, vy: 0, gravity: 11.5 });
  }
  assert.equal(cape.energy, 1.0, 'Landing must recharge hover cape energy');
});

test('3D hover cape bone, shader uniform uMoveExt, and double-Space wiring are intact', () => {
  assert.ok(dioramaSrc.includes('var capeBone = -21.0;'), 'Cape mesh must use dedicated bone flag -21.0');
  assert.ok(dioramaSrc.includes('aMatFlag >= -21.5'), 'VERT_SRC must decode cape bone -21.0 to boneId 11.0');
  assert.ok(dioramaSrc.includes('uniform vec4 uMoveExt;'), 'POSE_SHADER must declare uMoveExt');
  assert.ok(dioramaSrc.includes('boneId > 10.5 && boneId < 11.5'), 'POSE_SHADER must animate cape bone 11.0');
  assert.ok(dioramaSrc.includes('gl.uniform4f(loc.uMoveExt, explorerRunBlend, hoverCapeState.glideBlend, explorerEdgeBlend, hoverCapeState.wavePhase)'),
    'pose() must upload uMoveExt to GPU');
});

test('Water & grass physics eliminate unintended floating standable points across reservoir, pond, Salto pools, and front lawn', () => {
  // 1) Old floating -3.65m box on open reservoir water (-190, -89) is gone: now resolves strictly below yRiver (-3.80m) & triggers water hazard
  const resWater = Diorama.evaluateWaterBodyPhysicsAt(-190.0, -89.0);
  assert.equal(resWater.inWater, true, 'Open upstream reservoir (-190, -89) must register as water');
  const resFloorY = Diorama.resolveWalkerSurface({ x: -190.0, z: -89.0, floorLevel: 0, rawFloat: true }).y;
  assert.ok(resFloorY < Diorama.SURROUNDINGS_TOPOLOGY.yRiverM - 0.3,
    `Reservoir water surface must not have a floating -3.65m dry platform (got ${resFloorY})`);
  assert.equal(Diorama.evaluateExplorerWaterHazard(-190.0, -89.0, { altitudeM: 0 }).lethal, true);

  // 2) Shoreline water band right past riverShoreSouthZ(65) triggers water physics immediately (no 4.8m standable water shelf)
  const zShore65 = Diorama.SURROUNDINGS_TOPOLOGY.riverShoreSouthZ(65.0);
  assert.equal(Diorama.evaluateWaterBodyPhysicsAt(65.0, zShore65 - 0.45).inWater, true);
  assert.equal(Diorama.evaluateExplorerWaterHazard(65.0, zShore65 - 0.45, { altitudeM: 0 }).lethal, true);

  // 3) Lago de Pedra wet D-basin has zero floating standable dry shelves while NW/SW grass corners outside the curved coping stones stay free
  assert.equal(Diorama.evaluateWaterBodyPhysicsAt(98.6, 9.9).inWater, true, 'Center of Lago de Pedra must be water');
  const pondWaterY = Diorama.computeTerrainElevation(94.6, 10.1) - 0.24;
  const pondSurfY = Diorama.resolveWalkerSurface({ x: 98.6, z: 9.9, floorLevel: 0, rawFloat: true }).y;
  assert.ok(pondSurfY < pondWaterY - 0.25, `Lago de Pedra center must not float above water (${pondSurfY} vs ${pondWaterY})`);
  assert.equal(Diorama.evaluateExplorerWaterHazard(98.6, 9.9, { altitudeM: 0 }).lethal, true);
  // NW lawn grass corner (95.30, 6.35) outside curved D-pond coping stones must NOT be blocked by the old rectangular pushObb!
  const nwGrassMove = Diorama.resolveAnthropodeCollisions(95.30, 6.35, 94.90, 6.35, 0, {
    species: 'toad', radius: 0.08, allowDrop: true
  });
  assert.ok(Math.hypot(nwGrassMove.x - 95.30, nwGrassMove.z - 6.35) < 0.02,
    `NW grass outside curved D-pond must not hit invisible rectangular OBB: got (${nwGrassMove.x}, ${nwGrassMove.z})`);

  // 4) Front green grass lawn (91.0, 34.0) west of westSBorder curb has zero floating +6.8cm stone-plaza lift
  assert.equal(Diorama.isInsidePavedFrontCourtyard(91.0, 34.0), false);
  const rawLawnY = Diorama.computeTerrainElevation(91.0, 34.0);
  const walkLawnY = Diorama.resolveWalkerSurface({ x: 91.0, z: 34.0, floorLevel: 0, rawFloat: true }).y;
  assert.ok(Math.abs(walkLawnY - rawLawnY) < 1e-4,
    `Front grass lawn (${walkLawnY}) must match exact terrain elevation (${rawLawnY}) without floating +6.8cm plaza box`);
  // Actual stone courtyard east of westSBorder (98.2, 33.2) keeps its +6.8cm stone paver lift
  assert.equal(Diorama.isInsidePavedFrontCourtyard(98.2, 33.2), true);

  // 5) Salto Canal Lateral (-363.5, -69.5) and Mini-Cascata pool (-378.2, -76.5) register as water (not floating -25.12m dry shelves)
  assert.equal(Diorama.evaluateWaterBodyPhysicsAt(-363.5, -69.5).inWater, true);
  assert.equal(Diorama.evaluateExplorerWaterHazard(-363.5, -69.5, { altitudeM: 0 }).lethal, true);
  assert.equal(Diorama.evaluateWaterBodyPhysicsAt(-378.2, -76.5).inWater, true);
});

test('Unified evaluateSurfaceAt & wall barrier engine keep Kid feet strictly on top of floors/pavers and forbid crossing walls', () => {
  // 1) Garage cobblestone ramp-transition apron (103.5, 41.2 — exact spot where Kid shoes sank 15cm!) matches visual quad 1:1 & classifies as path (NOT slope!)
  const garSurf = Diorama.evaluateSurfaceAt(103.5, 41.2, 0, { rawFloat: true });
  const zGarN = 37.20 + (39.73 - 37.20) * ((103.5 - 101.60) / 10.25);
  const rpG = Diorama.computeRetainingWallRampProfile(103.5);
  const expectedQuadY = 5.90 + (rpG.rampY - 5.90) * ((41.2 - zGarN) / (rpG.rampNorthZ - zGarN)) + 0.068;
  assert.ok(Math.abs(garSurf.y - expectedQuadY) < 0.005,
    `Garage cobblestone surface (${garSurf.y}) must match visual stone quad (${expectedQuadY}) so Kid shoes never sink`);
  assert.equal(garSurf.surfaceKind, 'path', 'Flat/apron garage cobblestones must classify as path, not slope');
  assert.equal(garSurf.onPath, 1);

  // 2) Chaikin stone walkways lift +4.8cm onto flagstone top & classify as path
  const walkPt = [98.0, 24.5];
  if (Diorama.minDistanceToWalkways(walkPt[0], walkPt[1]) <= 0.50) {
    const pathSurf = Diorama.evaluateSurfaceAt(walkPt[0], walkPt[1], 0, { rawFloat: true });
    assert.equal(pathSurf.surfaceKind, 'path');
    assert.ok(pathSurf.y >= Diorama.computeTerrainElevation(walkPt[0], walkPt[1]) + 0.045);
  }

  // 3) South Terracotta Reading Terrace sits flush at 5.48m box top & classifies as deck
  const terrPt = Diorama.fromHouseLocal(-1.2, 7.3);
  const terrSurf = Diorama.evaluateSurfaceAt(terrPt.x, terrPt.z, 0, { rawFloat: true });
  assert.ok(Math.abs(terrSurf.y - 5.48) < 0.01, `South Terracotta Terrace must match 5.48m brick top, got ${terrSurf.y}`);
  assert.equal(terrSurf.surfaceKind, 'deck');

  // 4) Solid Basalt Garage Retaining Wall blocks crossing South through the 3m wall
  const wp104 = Diorama.computeRetainingWallRampProfile(104.0);
  const hitGarageWall = Diorama.resolveAnthropodeCollisions(104.0, wp104.wallFrontZ + 0.8, 104.0, wp104.wallFrontZ - 0.6, 0, {
    species: 'explorer', radius: 0.22, footWorldY: wp104.rampY + 0.068, allowDrop: true
  });
  assert.equal(hitGarageWall.hitWall, true, 'Basalt garage retaining wall must block walking through wall');
  assert.ok(hitGarageWall.z <= wp104.wallFrontZ - 0.21, `Walker must stay north of basalt wall (${hitGarageWall.z} vs ${wp104.wallFrontZ})`);

  // 5) Solid Casa A-Frame West roof/wall & closed South West window forbid crossing into fl=2, while open South Sliding Door (lx=0.95) enters cleanly
  const outWestSlope = Diorama.fromHouseLocal(-3.6, 3.0);
  const intoWestRoof = Diorama.fromHouseLocal(-2.6, 3.0);
  const blockedRoof = Diorama.stepWalkerState({ x: outWestSlope.x, z: outWestSlope.z, floorLevel: 0 }, intoWestRoof.x, intoWestRoof.z);
  assert.equal(blockedRoof.floorLevel, 0, 'Walking against West A-Frame roof slope must NOT teleport into 1º Andar');
  assert.ok(Diorama.toHouseLocal(blockedRoof.x, blockedRoof.z).lx <= -3.25);

  const outClosedWin = Diorama.fromHouseLocal(-1.5, 6.8);
  const intoClosedWin = Diorama.fromHouseLocal(-1.5, 5.8);
  const blockedWin = Diorama.stepWalkerState({ x: outClosedWin.x, z: outClosedWin.z, floorLevel: 0 }, intoClosedWin.x, intoClosedWin.z);
  assert.equal(blockedWin.floorLevel, 0, 'Walking into closed South West colonial window must NOT cross wall into 1º Andar');

  const outOpenDoor = Diorama.fromHouseLocal(0.95, 6.8);
  const intoOpenDoor = Diorama.fromHouseLocal(0.95, 5.9);
  const enteredDoor = Diorama.stepWalkerState({ x: outOpenDoor.x, z: outOpenDoor.z, floorLevel: 0 }, intoOpenDoor.x, intoOpenDoor.z);
  assert.equal(enteredDoor.floorLevel, 2, 'Walking through open South Sliding Door (lx=0.95) must enter 1º Andar cleanly');

  // 6) Ateliê solid back/side walls block crossing while open Right Gate allows entry
  const aC = Math.cos(Diorama.SCANNED_ATELIE.yaw), aS = Math.sin(Diorama.SCANNED_ATELIE.yaw);
  const atPt = (lx, lz) => [
    Diorama.SCANNED_ATELIE.center.x + lx * aC - lz * aS,
    Diorama.SCANNED_ATELIE.center.z + lx * aS + lz * aC
  ];
  const swOut = atPt(0.0, 4.35), swIn = atPt(0.0, 3.25);
  const hitAtelieSw = Diorama.resolveAnthropodeCollisions(swIn[0], swIn[1], swOut[0], swOut[1], 0, {
    species: 'explorer', radius: 0.22, footWorldY: 2.44, allowDrop: true
  });
  assert.equal(hitAtelieSw.hitWall, true, 'Ateliê solid SW stacked-tile wall must block walking through');
  const gateOut = atPt(4.25, -1.80), gateIn = atPt(3.25, -1.80);
  const passAtelieGate = Diorama.resolveAnthropodeCollisions(gateIn[0], gateIn[1], gateOut[0], gateOut[1], 0, {
    species: 'explorer', radius: 0.22, footWorldY: 2.44, allowDrop: true
  });
  assert.equal(passAtelieGate.hitWall, false, 'Ateliê open Right Gate must allow smooth walk-in entry');

  // 7) 3rd-Person Chase Camera Wall-Occlusion Clipping: camera NEVER crosses behind solid retaining or building walls!
  const wpStairs = Diorama.computeRetainingWallRampProfile(95.8);
  // Kid stands 0.25m in front of the Basalt Retaining Wall facing North (chase camera tries to go 2.35m South behind wall)
  const kidNearWallZ = wpStairs.wallFrontZ - 0.25;
  const clipBasalt = Diorama.clipCameraRayToWalls(
    [95.8, 7.6, kidNearWallZ],
    [95.8, 8.2, kidNearWallZ + 2.35],
    0,
    { minClearanceM: 0.32, wallMarginM: 0.14 }
  );
  assert.equal(clipBasalt.clipped, true, '3rd-person camera backing into Basalt Retaining Wall must clip');
  assert.ok(clipBasalt.eye[2] < wpStairs.wallFrontZ - 0.05, `Camera Z (${clipBasalt.eye[2]}) must stay strictly north of wallFrontZ (${wpStairs.wallFrontZ})`);

  // Kid inside Casa A-Frame 1º Andar (fl=2) backing toward closed South-West colonial window wall (lx=-1.5, lz=6.38)
  const inHouseAnchor = Diorama.fromHouseLocal(-1.5, 5.5);
  const outHouseRawEye = Diorama.fromHouseLocal(-1.5, 7.8);
  const clipHouseWall = Diorama.clipCameraRayToWalls(
    [inHouseAnchor.x, 6.3, inHouseAnchor.z],
    [outHouseRawEye.x, 6.9, outHouseRawEye.z],
    2,
    { minClearanceM: 0.32, wallMarginM: 0.14 }
  );
  assert.equal(clipHouseWall.clipped, true, '3rd-person camera inside 1º Andar must clip against South Gable wall');
  assert.ok(Diorama.toHouseLocal(clipHouseWall.eye[0], clipHouseWall.eye[2]).lz < 6.36, 'Camera must remain inside 1º Andar room');

  // Kid walking through open South Sliding Door (lx=0.95) does NOT falsely clip the camera in the open doorway
  const inDoorAnchor = Diorama.fromHouseLocal(0.95, 5.6);
  const outDoorEye = Diorama.fromHouseLocal(0.95, 7.6);
  const passDoorCam = Diorama.clipCameraRayToWalls(
    [inDoorAnchor.x, 6.3, inDoorAnchor.z],
    [outDoorEye.x, 6.8, outDoorEye.z],
    2,
    { minClearanceM: 0.32, wallMarginM: 0.14 }
  );
  assert.equal(passDoorCam.clipped, false, 'Open South Sliding Door must allow unobstructed 3rd-person camera sightline');
});

test('3D aerodynamic flight, hover-cape swoop/flare, and elastic wall/tree-trunk/canopy/dome bouncing work accurately', () => {
  // 1) Aerodynamic flight momentum, pitch-coupled swoop acceleration, banking, coasting & 28m altitude envelope
  const fState = {
    vx: 0, vy: 0, vz: 0, swoopBoost: 0, bankRad: 0, pitchRad: 0,
    bounceVx: 0, bounceVy: 0, bounceVz: 0, bounceCooldownSec: 0, bounceRollImpulse: 0, lastYawRad: 0
  };
  let fOut;
  // Dive-swoop forward while banking right
  for (let i = 0; i < 12; i++) {
    fOut = Diorama.stepFlightDynamics(fState, 0.05, {
      yawRad: i * 0.06,
      pitchRad: -0.58,
      forward: 1,
      strafe: 0.4,
      vertical: 0,
      speed: 7.5,
      altitudeM: 16.0,
      maxAltitudeM: 28.0
    });
  }
  assert.ok(fOut.swoopBoost > 0.10, `Diving forward must build aerodynamic swoop boost, got ${fOut.swoopBoost}`);
  assert.ok(fOut.vy < -1.0, `Pitching down while flying forward must dive smoothly, got vy=${fOut.vy}`);
  assert.ok(fOut.bankRad < -0.10, `Turning/strafing right must bank aircraft roll negatively, got ${fOut.bankRad}`);

  // Coasting on key release (momentum decays smoothly rather than stopping in 1 frame!)
  const coastOut = Diorama.stepFlightDynamics(fState, 0.04, {
    yawRad: 0.72, pitchRad: 0, forward: 0, strafe: 0, vertical: 0, speed: 7.5, altitudeM: fOut.nextAltitudeM, maxAltitudeM: 28.0
  });
  assert.equal(coastOut.coasting, true, 'Releasing flight keys must coast smoothly with air drag');
  assert.ok(coastOut.speed > 2.5, 'Coasting flyer retains momentum immediately after key release');

  // 2) Hover-cape dive swoop & pull-up flare lift
  const cape = { active: true, energy: 0.95, maxDurationSec: 3.6, rechargeRate: 0.9, glideBlend: 1, wavePhase: 0, swoopEnergy: 0 };
  let cRes;
  for (let i = 0; i < 10; i++) {
    cRes = Diorama.stepHoverCapePhysics(cape, 0.05, { airborne: true, vy: -1.6, gravity: 11.5, pitchRad: -0.65 });
  }
  assert.ok(cRes.speedMultiplier > 1.40, `Hover-cape dive must increase airspeed multiplier, got ${cRes.speedMultiplier}`);
  const flareRes = Diorama.stepHoverCapePhysics(cape, 0.08, { airborne: true, vy: cRes.vy, gravity: 11.5, pitchRad: 0.62 });
  assert.ok(flareRes.vy > cRes.vy + 0.45, `Pulling up after hover-cape dive must flare upward (${flareRes.vy} vs ${cRes.vy})`);

  // 3) 3D Tree Physics: tiny herbs (<38cm) don't block walkers; mature trees bounce trunks AND springy 3D leafy canopies!
  const mockPlants = [
    {
      type: 'plant', id: 'morango-1', x: 88.0, z: 20.0, baseY: 2.45,
      ontogeny: { heightM: 0.22, trunkRadiusM: 0.01, crownRadiusM: 0.18, selfPrunedRatio: 0.2 }
    },
    {
      type: 'plant', id: 'manga-haden', x: 85.0, z: 20.0, baseY: 2.45,
      ontogeny: { heightM: 4.20, trunkRadiusM: 0.22, crownRadiusM: 1.85, selfPrunedRatio: 0.38 }
    }
  ];
  const walkOverHerb = Diorama.resolveAnthropodeCollisions(88.0, 20.0, 88.0, 20.5, 0, {
    species: 'explorer', radius: 0.22, footWorldY: 2.45, pickTargets: mockPlants, allowDrop: true
  });
  assert.equal(walkOverHerb.hitWall, false, 'Tiny 22cm strawberry herb must NOT block Kid like a steel pole');

  const hitMangoTrunk = Diorama.resolveAnthropodeCollisions(85.0, 20.10, 85.0, 20.80, 0, {
    species: 'explorer', radius: 0.22, footWorldY: 2.45, pickTargets: mockPlants, allowDrop: true
  });
  assert.equal(hitMangoTrunk.hitWall, true, 'Mature Mango tree trunk must collide solidly');
  assert.equal(hitMangoTrunk.hitKind, 'tree-trunk');
  assert.ok(hitMangoTrunk.normalZ > 0.9, `Trunk outward normal must point toward approaching actor, got ${hitMangoTrunk.normalZ}`);

  // Diving onto the top of the Mango tree's 3D leafy crown (crown spans Y = 4.05..6.65m) bounces UPWARD like a leafy trampoline!
  const hitMangoCrownTop = Diorama.resolveAnthropodeCollisions(85.15, 20.15, 85.15, 20.65, 0, {
    species: 'explorer', radius: 0.22, actorHeightM: 0.94, footWorldY: 5.75,
    isGliding: true, isAirborne: true, pickTargets: mockPlants, allowDrop: true
  });
  assert.equal(hitMangoCrownTop.hitWall, true, 'Gliding/flying into 3D tree crown must detect 3D canopy collision');
  assert.equal(hitMangoCrownTop.hitKind, 'tree-canopy');
  assert.ok(hitMangoCrownTop.normalY > 0.45, `Top-of-canopy hit must produce upward 3D normal, got ny=${hitMangoCrownTop.normalY}`);
  const canopyBounce = Diorama.computeObstacleBounce(
    { vx: 0, vy: -2.4, vz: -4.2 },
    hitMangoCrownTop,
    { isGliding: true, isAirborne: true, yawRad: 0 }
  );
  assert.equal(canopyBounce.bounced, true, 'Hitting 3D tree canopy while gliding must trigger elastic bounce');
  assert.ok(canopyBounce.vy > 1.0, `Diving onto tree canopy must bounce upward (vy=${canopyBounce.vy})`);

  // 4) Elastic wall bounce with tangential slide preservation + 30m Reserve Forest Tree collision + Free roof overflight
  const wpWall = Diorama.computeRetainingWallRampProfile(102.0);
  const wallCol = Diorama.resolveAnthropodeCollisions(102.0, wpWall.wallFrontZ + 0.3, 102.0, wpWall.wallFrontZ - 0.5, 0, {
    species: 'toucan', radius: 0.20, footWorldY: 7.2, isFlying: true, allowDrop: true
  });
  assert.equal(wallCol.hitWall, true, 'Flying Toucan below 8.88m wall crest must collide with Basalt Retaining Wall');
  const wallBounce = Diorama.computeObstacleBounce(
    { vx: 3.5, vy: 0.2, vz: 6.0 },
    wallCol,
    { isFlying: true, yawRad: 2.6 }
  );
  assert.equal(wallBounce.bounced, true, 'Flying into Basalt Retaining Wall must rebound elastically');
  assert.ok(wallBounce.vz < -1.0, `Rebound must reflect North away from wall (vz=${wallBounce.vz})`);
  assert.ok(wallBounce.vx > 2.0, `Oblique wall bounce must preserve tangential flight momentum (vx=${wallBounce.vx})`);

  // Flying ABOVE Casa A-Frame ridge (Y = 12.2m > 11.05m) soars freely without hitting invisible sky walls!
  const houseCenter = Diorama.fromHouseLocal(0, 2.0);
  const overHouseStep = Diorama.stepWalkerState(
    { x: houseCenter.x - 2.0, z: houseCenter.z, floorLevel: 0, footWorldY: 12.2, isAirborne: true },
    houseCenter.x, houseCenter.z
  );
  assert.ok(Math.hypot(overHouseStep.x - houseCenter.x, overHouseStep.z - houseCenter.z) < 0.05, 'Flying at Y=12.2m above Casa A-Frame roof ridge must soar freely overhead');

  // 30m Reserve Forest Tree stem collision works out-of-the-box without needing pickTargets
  const sampleStem = Diorama.RESERVE_APP_STEMS[0];
  const hitReserveTree = Diorama.resolveAnthropodeCollisions(sampleStem.x + 0.05, sampleStem.z, sampleStem.x + 0.9, sampleStem.z, 0, {
    species: 'toucan', radius: 0.20, footWorldY: sampleStem.y + 1.0, isFlying: true, allowDrop: true, growthYear: 2026
  });
  assert.equal(hitReserveTree.hitWall, true, '30m APP Reserve forest trees must physically collide & bounce');

  // 5) Retaining Wall Coping & Flush Upper-Terrace Shoulder eliminate grid-offset trench and detect true 2.75m+ cliff drop edge!
  const wpCrest = Diorama.computeRetainingWallRampProfile(102.0);
  const crestSurf = Diorama.evaluateSurfaceAt(102.0, wpCrest.wallZ + 0.08, 0, { rawFloat: true });
  const shoulderSurf = Diorama.evaluateSurfaceAt(102.0, wpCrest.wallZ + 0.55, 0, { rawFloat: true });
  assert.ok(crestSurf.y > 8.80 && shoulderSurf.y > 8.80, `Upper retaining wall coping (${crestSurf.y}) & grass shoulder (${shoulderSurf.y}) must have zero sinkhole trench`);
  const crestEdge = Diorama.detectDropEdge(102.0, wpCrest.wallFrontZ + 0.12, 0, 0.22);
  assert.equal(crestEdge.nearEdge, true, 'Standing on basalt retaining wall coping must detect cliff edge');
  assert.equal(crestEdge.steepEdge, true, 'Standing on basalt retaining wall coping must flag steepEdge');
  assert.ok(crestEdge.dropM > 2.5, `Retaining wall crest drop must exceed 2.5m, got ${crestEdge.dropM}`);
});

test('Unified Salto & Marmitas single-source-of-truth physics covers slabs, monolith, collars, water slide, canyon trees & camera clipping', () => {
  const sl = Diorama.WATER_WORLD_TOPOLOGY.salto;
  assert.ok(sl.bounds && Array.isArray(sl.rockSlabs) && sl.rockSlabs.length === 3);
  assert.ok(Array.isArray(sl.rockStacks) && sl.rockStacks.length >= 20);
  assert.ok(Array.isArray(sl.canyonTrees) && sl.canyonTrees.length >= 20);
  assert.ok(sl.waterSlide && sl.waterSlide.id === 'toboagua-natural');

  // 1) Exact topY surface parity on Mirante, Diving Shelf, Hero Monolith, Sun-deck & Ofurô shelf
  const mirante = Diorama.evaluateSaltoSolidAt(-380.8, -92.0);
  assert.equal(mirante.id, 'mirante-ofuro');
  assert.equal(mirante.topY, -20.80);
  assert.equal(Diorama.evaluateSurfaceAt(-380.8, -92.0, 0, { rawFloat: true }).y, -20.80);

  const diveShelf = Diorama.evaluateSaltoSolidAt(-351.0, -74.5);
  assert.equal(diveShelf.topY, -17.25);
  assert.equal(Diorama.evaluateSurfaceAt(-351.0, -74.5, 0, { rawFloat: true }).y, -17.25);

  // Hero Monolith ("Saltão") recalibrated from 2026-12-28 4K video (~8.0m mossy spire above Poço Inferior + 8-step Subida do Saltão!)
  const monolithTop = Diorama.evaluateSaltoSolidAt(-363.2, -79.4);
  assert.equal(monolithTop.id, 'monolith-main');
  assert.equal(monolithTop.topY, -17.25);

  assert.ok(Array.isArray(sl.climbRoute) && sl.climbRoute.length === 10, 'Subida do Saltão must expose all 10 calibrated climbing steps');
  assert.equal(Diorama.evaluateSaltoSolidAt(-369.6, -78.6).id, 'saltao-step-0');
  assert.equal(Diorama.evaluateSaltoSolidAt(-369.6, -78.6).topY, -24.85);
  assert.equal(Diorama.evaluateSaltoSolidAt(-357.8, -85.6).id, 'saltao-jump-lip');
  assert.equal(Diorama.evaluateSaltoSolidAt(-357.8, -85.6).topY, -19.05);
  for (let ci = 1; ci < sl.climbRoute.length; ci++) {
    const prevS = sl.climbRoute[ci - 1], curS = sl.climbRoute[ci];
    assert.ok(curS.y >= prevS.y, `Climb step ${curS.id} must stay >= previous step (${curS.y} >= ${prevS.y})`);
    assert.ok(curS.y - prevS.y <= 0.90, `Climb step delta ${curS.id} must stay playable (${curS.y - prevS.y}m)`);
  }

  // 2) Natural sloped water slide interpolates smoothly from yTop (-18.75) to yBot (-19.22)
  const slideStart = Diorama.evaluateSaltoSolidAt(-340.6, -77.6);
  const slideMid = Diorama.evaluateSaltoSolidAt(-343.4, -77.6);
  const slideEnd = Diorama.evaluateSaltoSolidAt(-346.2, -77.6);
  assert.equal(slideStart.id, 'toboagua-natural');
  assert.ok(slideStart.topY > slideMid.topY && slideMid.topY > slideEnd.topY, 'Water slide must slope smoothly downstream');

  // 3) Marmitas pothole collar (safe raised stone at -9.54) vs abyssal ellipse mouth (lethal!)
  const h1 = sl.marmitasPotholes[0];
  const collarPtX = h1.x + (h1.waterRx + h1.collarRx) * 0.5;
  assert.equal(Diorama.evaluateMarmitasHazard(collarPtX, h1.z, { altitudeM: 0 }).lethal, false, 'Outer stone collar must stay safe');
  assert.equal(Diorama.evaluateSaltoSolidAt(collarPtX, h1.z).topY, h1.collarTopY, 'Outer collar topY must match visual cap (-9.54)');
  assert.equal(Diorama.evaluateMarmitasHazard(h1.x, h1.z, { altitudeM: 0 }).lethal, true, 'Inside abyssal water ellipse must be lethal');

  // 4) Hero Monolith blocks horizontal walking/low-flight, bounces flyers elastically & allows soaring freely above -14.20m
  const hitMono = Diorama.resolveAnthropodeCollisions(-363.2, -82.0, -363.2, -84.2, 0, {
    species: 'toucan', radius: 0.22, footWorldY: -22.0, isFlying: true, allowDrop: true
  });
  assert.equal(hitMono.hitWall, true, 'Flying/swimming actor must collide with 11.4m Hero Monolith');
  assert.equal(hitMono.hitKind, 'wall');
  assert.ok(hitMono.normalZ < -0.5, `Expected outward -Z normal facing Poço Inferior, got nz=${hitMono.normalZ}`);
  const monoBounce = Diorama.computeObstacleBounce({ vx: 0, vy: 0, vz: 5.0 }, hitMono, { isFlying: true, yawRad: 0 });
  assert.equal(monoBounce.bounced, true);
  assert.ok(monoBounce.vz < -1.0, 'Monolith impact must rebound cleanly back into Poço Inferior');

  const overMono = Diorama.resolveAnthropodeCollisions(-363.2, -79.4, -363.2, -84.2, 0, {
    species: 'toucan', radius: 0.22, footWorldY: -12.0, isFlying: true, allowDrop: true
  });
  assert.equal(overMono.hitWall, false, 'Flying cleanly above Hero Monolith top (-14.20m) must pass unobstructed');

  // 5) Stepped rock slab cliff face blocks horizontal penetration at lower elevation
  const hitSlab = Diorama.resolveAnthropodeCollisions(-310.5, -89.0, -312.5, -89.0, 0, {
    species: 'explorer', radius: 0.22, footWorldY: -14.6, allowDrop: true
  });
  assert.equal(hitSlab.hitWall, true, '5m vertical cliff face of slab-marmitas must block horizontal entry');

  // 6) Canyon rim bounds contain walkers inside Salto West/North/South while leaving East corridor to Dam open
  const westClamp = Diorama.resolveAnthropodeCollisions(-390.0, -89.0, -383.0, -89.0, 0, {
    species: 'explorer', radius: 0.22, footWorldY: -22.0, allowDrop: true
  });
  assert.ok(westClamp.x >= sl.bounds.xMin + 0.21, `West canyon bound must clamp (${westClamp.x} >= ${sl.bounds.xMin})`);
  const eastOpen = Diorama.resolveAnthropodeCollisions(-285.0, -89.0, -291.0, -89.0, 0, {
    species: 'explorer', radius: 0.22, footWorldY: -9.75, allowDrop: true
  });
  assert.ok(Math.abs(eastOpen.x - (-285.0)) < 1e-4, 'East corridor toward Dam must remain open');

  // 7) V-gorge Atlantic Forest canyon trees collide & 3rd-person camera ray-clips against Hero Monolith!
  const sampleTree = sl.canyonTrees[0];
  const hitTree = Diorama.resolveAnthropodeCollisions(sampleTree.x + 0.1, sampleTree.z, sampleTree.x + 1.0, sampleTree.z, 0, {
    species: 'toucan', radius: 0.20, footWorldY: sampleTree.y + 1.0, isFlying: true, allowDrop: true
  });
  assert.equal(hitTree.hitWall, true, 'Salto canyon trees must physically collide');

  const clipMono = Diorama.clipCameraRayToWalls([-363.2, -23.0, -85.0], [-363.2, -22.5, -77.5], 0, { minClearanceM: 0.32, wallMarginM: 0.14 });
  assert.equal(clipMono.clipped, true, '3rd-person chase camera must clip against the 11.4m Hero Monolith');
  assert.ok(clipMono.eye[2] < -81.9, `Camera Z (${clipMono.eye[2]}) must stay outside recalibrated monolith (rz=2.9)`);

  // 8) Waterfall chute barriers prevent walking behind curtains into hollow rock gaps
  assert.ok(Array.isArray(sl.cliffBarriers) && sl.cliffBarriers.length >= 5, 'Waterfall chute & gorge cliff barriers must be defined');
  const behindMarmitas = Diorama.resolveAnthropodeCollisions(-313.5, -89.0, -315.5, -89.0, 0, {
    species: 'explorer', radius: 0.22, footWorldY: -14.5, allowDrop: true
  });
  assert.equal(behindMarmitas.hitWall, true, 'Solid waterfall-chute cliff barrier must block entering behind Salto das Marmitas');
  assert.ok(behindMarmitas.x <= -313.9, `Explorer must stay outside Marmitas chute barrier, got x=${behindMarmitas.x}`);

  // 9) Boy idle animation 10s delay + 12s rest cooldown, reduced 3-pose cycle, fixed wave arm pivot + normal rotation, and floating dive crystals removed
  const Motion = require('../../assets/js/lote-motion.js');
  assert.equal(Motion.KID_IDLE_CYCLE.length, 3, 'Boy idle rotation must be trimmed to 3 calm animations');
  assert.ok(dioramaSrc.includes('kSt.stillSec < 10.0'), 'Explorer must wait 10 full seconds stationary before triggering idle animations');
  assert.ok(dioramaSrc.includes('kSt.restCooldown = 12.0'), 'Explorer must rest neutrally 12 seconds between idle animations');
  assert.ok(dioramaSrc.includes('vec2 rElb = vec2(0.136, 0.450);'), 'Wave animation elbow pivot must align with arm ring');
  assert.ok(dioramaSrc.includes('uMotion.x > 10.5 && uMotion.x < 11.5'), 'VERT_SRC must rotate waving arm normals to prevent inverted shading');
  assert.ok(!dioramaSrc.includes('mb.addJewel(bxD, ringY + 0.55, bzD'), 'Non-interactive floating dive crystals must be removed');
});

test('Maura bug fixes: Salto floor seals under-rock holes, stretch clears Scout hat, Mandala exit restores 3rd-person, pumpkins grounded, Maya greets at stairs & off-zone quest hidden', () => {
  const sl = Diorama.WATER_WORLD_TOPOLOGY.salto;
  // 1) Zero under-rock surface holes anywhere inside Salto canyon bounds
  let underRockCount = 0;
  for (let x = -384; x <= -290; x += 2) {
    for (let z = -106; z <= -62; z += 2) {
      const sy = Diorama.resolveWalkerSurface({ x, z, floorLevel: 0 }).y;
      assert.ok(sy >= -26.7, `Salto floor dropped to ${sy} at (${x}, ${z}) — must never fall beneath canyon slabs`);
      for (const sk of sl.rockStacks) {
        if (sk.solid && sk.walkable && Math.hypot((x - sk.x) / sk.rx, (z - sk.z) / sk.rz) <= 0.90 && sy < sk.yBase - 0.1) {
          underRockCount++;
        }
      }
      for (const sb of sl.rockSlabs) {
        if (Math.abs(x - sb.x) <= sb.sx * 0.5 && Math.abs(z - sb.z) <= sb.sz * 0.5 && sy < sb.yBase - 0.1) {
          underRockCount++;
        }
      }
    }
  }
  assert.equal(underRockCount, 0, 'No walkable coordinate may sit beneath a Salto rockStack or rockSlab');

  // 2) Full-depth rock stack/slab collision blocks entry even when footWorldY is artificially low
  const lowHitMono = Diorama.resolveAnthropodeCollisions(-363.2, -82.0, -363.2, -84.2, 0, {
    species: 'explorer', radius: 0.22, footWorldY: -27.5, allowDrop: true
  });
  assert.equal(lowHitMono.hitWall, true, 'Full-depth rock monolith must block entry even below yBase');

  // 3) Stretch pose (mAct === 13) uses outward V-stretch in p.xy clear of Scout hat brim + rotated normals
  assert.ok(dioramaSrc.includes('float stretchAmt = 2.18'), 'Stretch pose must flare arms outward in p.xy');
  assert.ok(dioramaSrc.includes('uMotion.x > 12.5 && uMotion.x < 13.5'), 'VERT_SRC must rotate stretch arm normals');

  // 4) Grounded pumpkin & moranga patch replaces glowing green prism for horta-aboboras-morangas
  assert.ok(dioramaSrc.includes("bio.id === 'horta-aboboras-morangas'"), 'Pumpkins & morangas must have dedicated grounded patch mesh');

  // 5) Maya greeting spot at game start is clear of all obstacles & Casinha da Maya pill exists
  const Wildlife = require('../../assets/js/lote-wildlife.js');
  assert.ok(dioramaSrc.includes('var MAYA_START_GREETING_SPOT = { x: 92.50, z: 33.40 };'), 'Maya must start near the front stairs');
  assert.ok(Wildlife.minPointClearance(92.50, 33.40, Wildlife.PARAISO_DOG_OBSTACLES, 0.34) > 1.0, 'Maya greeting spot must stay clear of obstacles');
  assert.ok(dioramaSrc.includes("label: 'Casinha da Maya'"), 'Casinha da Maya named landmark pill must be rendered in Walk mode');

  // 6) Mandala Arena exit restores saved thirdPerson mode, starts pulled back & off-zone quest pill hides > 80m
  const gameSrc = fs.readFileSync(path.join(__dirname, '../../assets/js/lote-game.js'), 'utf8');
  assert.ok(gameSrc.includes('prevMandalaThirdPerson'), 'Mandala Arena must save & restore thirdPerson mode on exit');
  assert.ok(!gameSrc.includes('v.setThirdPersonMode(false);\n          v.focusWorldPoint(portal.x'), 'Mandala exit must not hardcode setThirdPersonMode(false)');
  assert.ok(dioramaSrc.includes('var arDist = 7.85;'), 'Mandala Arena camera must start pulled back cleanly');
  assert.ok(gameSrc.includes('guidance.distanceM > 80'), 'Off-zone quest encouragement pill must hide when > 80m away');

  // 7) Voice Feedback microphone captures composited game context screenshot & persists locally in IndexedDB
  assert.ok(dioramaSrc.includes('captureContextScreenshotDataUrl: function'), 'Diorama must expose composite WebGL+HUD screenshot capture');
  assert.ok(gameSrc.includes('paradise_explorer_feedback_v1'), 'Feedback widget must persist entries locally in IndexedDB');
  assert.ok(gameSrc.includes('var snap = captureGameContextSnapshot();'), 'Activating feedback mic must capture screenshot & context before opening drawer');
});

test('Outside-lot context suppression & unified full-world Diorama <-> 3D navigation work cleanly', () => {
  const gameSrc = fs.readFileSync(path.join(__dirname, '../../assets/js/lote-game.js'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(__dirname, '../../lote.html'), 'utf8');

  // 1) Maya & lot-only stories are completely suppressed outside the core lot (Barragem / Lajeado / Salto / Marmitas)
  assert.ok(gameSrc.includes('function isOutsideCoreLot(pose)'), 'lote-game.js must define canonical isOutsideCoreLot helper');
  assert.ok(gameSrc.includes('btnMaya.hidden = Boolean(awayFromLot'), 'Maya HUD button must hide outside core lot');
  assert.ok(gameSrc.includes('if (isOutsideCoreLot(getPlayerPose())) return;'), 'Maya summon/hint must no-op outside core lot');
  assert.ok(gameSrc.includes('if (awayFromLot || (rideSt && rideSt.active))'), 'In-lot discovery prompts must hide outside core lot');
  assert.ok(gameSrc.includes('var wwMinX = -392, wwMaxX = -184'), 'Minimap must switch to Water World view at Barragem/Salto');

  // 2) Full-world Diorama bounds & zoom derive directly from SURROUNDINGS_TOPOLOGY with zero old lot-only clamps
  assert.ok(dioramaSrc.includes('minX: SURROUNDINGS_TOPOLOGY.domainX[0] + 6'), 'ISO_WORLD_BOUNDS must derive from SURROUNDINGS_TOPOLOGY.domainX');
  assert.ok(dioramaSrc.includes('var ISO_ZOOM_LIMITS = { min: 3.2, max: 215.0 };'), 'Full-world Diorama zoom must reach 215m');
  assert.ok(dioramaSrc.includes('mat4Ortho(-halfW, halfW, -halfH, halfH, -900.0, 900.0)'), 'Ortho depth must not clip full 620m world or 50m canyon');
  assert.ok(!dioramaSrc.includes('clamp(Number(xm) || 88, 6, 116.5)'), 'focusWorldPoint must allow focusing Dam & Salto outside lot');
  assert.ok(dioramaSrc.includes('focusFullWorldDiorama: function ()'), 'Viewer must expose focusFullWorldDiorama()');
  assert.ok(dioramaSrc.includes('setIsoWalkMode: function (on)'), 'Viewer must expose setIsoWalkMode() for walking directly on Diorama');

  // 3) Single-source preset routing & full-map controls in lote.html
  assert.ok(htmlSrc.includes('id="btn-diorama-full-map"'), 'Diorama toolbar must expose Mapa Total button');
  assert.ok(htmlSrc.includes('id="btn-diorama-iso-walk"'), 'Diorama toolbar must expose Andar no Diorama toggle');
  assert.ok(htmlSrc.includes('preset.x < -80 || preset.z < -15'), 'Presets outside lot must auto-route into Água & Salto row');
});

test('Directional arrow guides on Salto/PCH deaths, adaptive session help escalation & scene-first ? help modal', () => {
  const Game = require('../../assets/js/lote-game.js');
  // 1) Route arrows for Salto Marmitas, Subida do Saltão, PCH Barragem & Lago -> Kayak Dock
  const mGuide = Diorama.computeRouteArrowGuide(-296.0, -86.5, { kind: 'pothole' });
  assert.equal(mGuide.zoneKey, 'salto-marmitas');
  assert.equal(mGuide.nextTarget.id, 'pad-m2', 'Standing at pad-m1 must point forward to pad-m2');
  assert.ok(mGuide.waypoints.length >= 2, 'Marmitas route must show multi-step arrow chain');

  const sGuide = Diorama.computeRouteArrowGuide(-377.4, -93.8, { kind: 'deep-water' });
  assert.equal(sGuide.zoneKey, 'salto-veu-duplo');
  assert.equal(sGuide.nextTarget.id, 'saltao-step-0', 'From pad-v1 must point to start of Subida do Saltão');

  const damGuide = Diorama.computeRouteArrowGuide(-210.0, -100.0, { kind: 'river' });
  assert.equal(damGuide.zoneKey, 'pch-barragem');
  assert.ok(damGuide.waypoints.length >= 2, 'PCH Dam guide must lead safely toward Salto');

  const lakeGuide = Diorama.computeRouteArrowGuide(40.0, -35.0, { kind: 'river' });
  assert.equal(lakeGuide.zoneKey, 'lago-rio');
  assert.equal(lakeGuide.nextTarget.id, 'kayak-dock', 'Open lake guide must point back to Kayak Dock');

  // 2) Scene-first ? help modal adapts to current scene
  assert.equal(Game.getSceneHelpForPose({ x: -301, z: -89 }, {}, 'pt').id, 'salto-marmitas');
  assert.equal(Game.getSceneHelpForPose({ x: -301, z: -89 }, {}, 'pt').hasRouteGuide, true);
  assert.equal(Game.getSceneHelpForPose({ x: -205, z: -107 }, {}, 'pt').id, 'pch-barragem');
  assert.equal(Game.getSceneHelpForPose({ x: 100.15, z: 18.85 }, {}, 'pt').id, 'domo');
  assert.equal(Game.getSceneHelpForPose({ x: 95, z: 37 }, { mandala3dActive: true }, 'pt').id, 'mandala-3d');

  // 3) Adaptive help stays 100% NON-BLOCKING in-scene (no blurred modal covering the rocks!) with 3D foot trail + landing rings + danger rings
  const gameSrc = fs.readFileSync(path.join(__dirname, '../../assets/js/lote-game.js'), 'utf8');
  assert.ok(!gameSrc.includes('openAdaptiveHelpModal(info, count)'), 'Adaptive help must NOT block the 3D scene with a centered modal');
  assert.ok(gameSrc.includes('showInSceneCoachBanner(sc, info, count)'), 'Repeated deaths must show the slim non-blocking top coach strip');
  assert.ok(gameSrc.includes('sessionHelp.mutedZones[coachBannerZoneId] = true'), 'Player must be able to dismiss coach banner per zone');
  assert.ok(dioramaSrc.includes('onHazardRespawn({'), 'Diorama must notify game controller on hazard deaths');
  assert.ok(dioramaSrc.includes('var footScr = projectWorldToScreen(viewProj, walkState.x'), '3D route trail must start directly from the player feet');
  assert.ok(dioramaSrc.includes('var holesGuide = WATER_WORLD_TOPOLOGY.salto.marmitasPotholes'), 'In-scene 3D guide must highlight nearby lethal Marmitas potholes');

  // 4) 5-second wall/corner stuck rescue repositions player + camera cleanly into open view with zero modal!
  const saltoRescue = Diorama.computeWallRescuePose(-363.2, -82.0, 0, -1, 0);
  assert.equal(saltoRescue.zoneKey, 'salto-veu-duplo');
  assert.equal(saltoRescue.pitchRad, -0.26, 'Salto rescue must reframe camera slightly elevated to show path');
  assert.ok(saltoRescue.nextTarget && Number.isFinite(saltoRescue.yawRad), 'Salto rescue must aim camera toward next safe rock');

  const lotRescue = Diorama.computeWallRescuePose(91.85, 22.75, 0, 1, 0);
  assert.equal(lotRescue.zoneKey, 'lote');
  assert.ok(Math.hypot(lotRescue.x - 91.85, lotRescue.z - 22.75) >= 1.5, 'Lot wall rescue must move player cleanly away from wall');
  assert.ok(dioramaSrc.includes('wallStuckState.stuckSec >= 5.0'), 'Must trigger rescue after 5 continuous seconds stuck');
  assert.ok(gameSrc.includes("if (info.kind === 'wall-stuck')"), 'Wall-stuck rescue must display non-blocking coach strip without modal');
});

test('Maya refined yoga idles (Adho Mukha, Chaturanga, Up Dog) & terrain slope alignment (no harsh flips or spinning)', () => {
  const Motion = require('../../assets/js/lote-motion.js');
  assert.equal(Motion.getActionCode('chaturanga'), 23, 'Chaturanga action must map to shader code 23');
  assert.deepEqual(
    Motion.MAYA_IDLE_CYCLE,
    ['downdog', 'chaturanga', 'updog', 'sniff', 'rest'],
    'Maya automatic idle rotation must favor calm grounded poses over roll/circle spinning'
  );
  assert.ok(!Motion.MAYA_IDLE_CYCLE.includes('roll'), 'Automatic idle must exclude harsh body flips');
  assert.ok(!Motion.MAYA_IDLE_CYCLE.includes('circle'), 'Automatic idle must exclude spinning in place');
  assert.ok(dioramaSrc.includes('mAct > 22.5 && mAct < 23.5'), 'POSE_SHADER must implement Chaturanga (code 23)');
  assert.ok(dioramaSrc.includes('a.slopePitch') && dioramaSrc.includes('a.slopeRoll'), 'Maya must sample 4-point terrain slope pitch & roll');
  assert.ok(dioramaSrc.includes("} else if (a.mode === 'dog') {\n          gl.uniform4f(loc.uTopo, a.slopePitch || 0, a.slopeRoll || 0, 0, 1);"), 'pose() must pass Maya terrain slope to uTopo');
  assert.ok(dioramaSrc.includes('uOrigin.w == 5.0 && (abs(uTopo.x) + abs(uTopo.y) > 0.001)'), 'VERT_SRC must rotate Maya normals on slopes');
});

test('Dome Mosaic Mystery & Night Sky Connect-the-Dots Astronomy mini-games (zero modals, pure state machines)', () => {
  const Game = require('../../assets/js/lote-game.js');
  // 1) Dome Mosaic Mystery (5 motifs, riddle clues, sequential solve)
  let dm = Game.createDomeMosaicGameState();
  assert.equal(dm.active, true);
  assert.equal(dm.order.length, 5);
  const wrong = Game.checkDomeMosaicGuess(dm, 'cat');
  assert.equal(wrong.correct, false);
  for (let i = 0; i < dm.order.length; i++) {
    const res = Game.checkDomeMosaicGuess(dm, dm.order[i].id);
    assert.equal(res.correct, true);
    dm = res.state;
  }
  assert.equal(dm.active, false);
  assert.equal(dm.solvedIds.length, 5);

  // 2) Night Sky Constellation Connect-the-Dots Puzzle + Planets
  let sp = Diorama.createStarPuzzleState([{ id: 'crux', starCount: 3 }, { id: 'orion', starCount: 2 }]);
  assert.equal(Diorama.stepStarPuzzleClick(sp, 2).result, 'wrong');
  sp = Diorama.stepStarPuzzleClick(sp, 0).state;
  sp = Diorama.stepStarPuzzleClick(sp, 1).state;
  const cruxDone = Diorama.stepStarPuzzleClick(sp, 2);
  assert.equal(cruxDone.result, 'constellation-complete');
  sp = cruxDone.state;
  sp = Diorama.stepStarPuzzleClick(sp, 0).state;
  const allDone = Diorama.stepStarPuzzleClick(sp, 1);
  assert.equal(allDone.result, 'all-complete');
  assert.equal(allDone.state.active, false);
  assert.ok(dioramaSrc.includes('CELESTIAL_PLANETS'), 'Night sky must render Southern-sky planets including ringed Saturn');
  assert.ok(dioramaSrc.includes('tryStarPuzzleClick(e.clientX, e.clientY)'), 'Stars & planets must be directly clickable in 3D night sky');
});

test('Real feedback JSON batch (2026-12-29): doghouse curb alignment, ant tripod gait, safe yoga head/pitch, stepped Tansu stairs, Salto mirante safety, stale arrow clearing & Mandala Predator Frog', () => {
  const Motion = require('../../assets/js/lote-motion.js');
  const Wildlife = require('../../assets/js/lote-wildlife.js');
  const gameSrc = fs.readFileSync(path.join(__dirname, '../../assets/js/lote-game.js'), 'utf8');

  // 1) Maya doghouse aligned parallel to eastThroatBorder white curb (+0.45 rad) with clean grass clearance for corners & water bowl
  const dogObs = Wildlife.PARAISO_DOG_OBSTACLES.find(o => o.id === 'maya-doghouse');
  assert.equal(dogObs.cx, 101.78);
  assert.equal(dogObs.cz, 32.08);
  assert.equal(dogObs.yaw, 0.45);
  assert.ok(dioramaSrc.includes('var dogCx = 101.78, dogCz = 32.08, dogYaw = 0.45;'));
  const bowlX = dogObs.cx - Math.sin(dogObs.yaw) * 0.48 - Math.cos(dogObs.yaw) * 0.68;
  const bowlZ = dogObs.cz + Math.cos(dogObs.yaw) * 0.48 - Math.sin(dogObs.yaw) * 0.68;
  assert.ok(Diorama.isInsidePavedFrontCourtyard(bowlX, bowlZ) === false, 'Maya water bowl must sit on grass, not inside paved front courtyard');
  assert.ok(Math.hypot(bowlX - 101.79, bowlZ - 33.23) > 0.6, 'Maya water bowl must clear wooden garage post');

  // 2) Articulated ant tripod gait (lift + sweep + antenna sweep + gaster sway)
  assert.ok(dioramaSrc.includes('p.z -= 0.026 * scurry * aLeg;') && dioramaSrc.includes('aAntTip'), 'Ant gait must articulate legs, bob, antennae & gaster');

  // 3) Explorer yoga pose safety clamp (prevents supine/inverted twisted head under dining table)
  const supinePose = { id: 'savasana-test', vars: { '--fig-rot': 90, '--head-rot': 120, '--fig-y': 140 } };
  const ret = Motion.retargetYogaToAnthropode(supinePose, 'explorer', [supinePose]);
  assert.ok(Math.abs(ret.bodyPitch) <= 0.851, `Explorer bodyPitch must clamp safely, got ${ret.bodyPitch}`);
  assert.ok(Math.abs(ret.headPitch) <= 0.651, `Explorer headPitch must clamp safely, got ${ret.headPitch}`);

  // 4) Discrete stepped Tansu stairs (not smooth escalator ramp)
  assert.ok(dioramaSrc.includes('var tread2 = Math.min(10, Math.floor(t2 * 10));'), 'Casa A-Frame Tansu stairs must step discretely per tread');

  // 7) Stale route arrows clear on arenaConfinement / focusWorldPoint / >65m away
  assert.ok(dioramaSrc.includes('arenaConfinement !== null || rgTooFar'), 'Stale Salto arrows must never bleed into Mandala arena or >65m away');

  // 8) Mandala 3D Predator Frog risk-reward when flying
  assert.ok(gameSrc.includes('var mandalaFrogPredator ='), 'Mandala Arena must spawn chasing Predator Frog for flying creatures');

  // 9) Salto Mirante top & pad-v0 stepping stone stay safe (never lethal!)
  assert.equal(Diorama.evaluateExplorerWaterHazard(-378.7, -91.3, { altitudeM: 0 }).lethal, false, 'Standing atop Mirante do Ofuro must NEVER be lethal');
  const padV0 = Diorama.WATER_WORLD_TOPOLOGY.salto.parkourPads.find(p => p.id === 'pad-v0');
  assert.ok(padV0 && Diorama.evaluateExplorerWaterHazard(padV0.x, padV0.z, { altitudeM: 0 }).lethal === false, 'pad-v0 stepping stone must safely bridge shoreline to pad-v1');
});

test('Basement hatch (tampao-porao): closed solid floor physics, hinged 95.5° swing against balcao-sala, yellow pull button & [E] prompt', () => {
  const gameSrc = fs.readFileSync(path.resolve(__dirname, '../../assets/js/lote-game.js'), 'utf8');
  const cssSrc = fs.readFileSync(path.resolve(__dirname, '../../assets/css/lote-game.css'), 'utf8');
  const hatchCenter = Diorama.fromHouseLocal(-2.56, -3.20);
  const hatchNorth = Diorama.fromHouseLocal(-2.56, -4.40);
  const hatchTop = Diorama.fromHouseLocal(-2.56, -1.60);

  // 1) Closed by default: walking over tampao-porao on 1º Andar (fl=2) keeps feet flush on solid planks (5.42m), NEVER sinking into stairs!
  assert.equal(Diorama.getDefaultPoraoHatchOpen(), false);
  const closedSurf = Diorama.evaluateSurfaceAt(hatchCenter.x, hatchCenter.z, 2, { rawFloat: true });
  assert.equal(closedSurf.y, 5.42, 'Closed hatch must support Explorer solidly at 5.42m');
  assert.equal(closedSurf.surfaceKind, 'deck', 'Closed hatch must classify as deck, not stairs');
  const closedNorth = Diorama.evaluateSurfaceAt(hatchNorth.x, hatchNorth.z, 2, { rawFloat: true });
  assert.equal(closedNorth.y, 5.42, 'Closed hatch north end must not sink toward Subsolo (2.44m)');

  // Closed hatch blocks fl 2->1 and fl 1->2 transitions and seals Subsolo ceiling at 5.24m
  const blockedDown = Diorama.stepWalkerState({ x: hatchCenter.x, z: hatchCenter.z, floorLevel: 2 }, hatchNorth.x, hatchNorth.z, { poraoHatchOpen: false });
  assert.equal(blockedDown.floorLevel, 2, 'Closed hatch must block descending from 1º Andar to Subsolo');
  const blockedUp = Diorama.stepWalkerState({ x: hatchCenter.x, z: hatchCenter.z, floorLevel: 1 }, hatchTop.x, hatchTop.z, { poraoHatchOpen: false });
  assert.equal(blockedUp.floorLevel, 1, 'Closed hatch must block climbing through solid trapdoor from Subsolo');
  const blockedUpHL = Diorama.toHouseLocal(blockedUp.x, blockedUp.z);
  assert.ok(blockedUpHL.lz <= -2.44, `Closed hatch underside must clamp climber cleanly below lid (got lz=${blockedUpHL.lz.toFixed(3)})`);
  const closedCeil = Diorama.resolveCeilingHeight(hatchCenter.x, hatchCenter.z, 1, 2.44);
  assert.equal(closedCeil.kind, 'house-porao-slab', 'Closed hatch must seal Subsolo stairwell ceiling');
  assert.equal(closedCeil.ceilingY, 5.24);

  // 2) Open hatch: exposes stair slope on fl=2, opens Subsolo stairwell ceiling, allows fl 2->1 and fl 1->2!
  Diorama.setDefaultPoraoHatchOpen(true);
  try {
    const openSurf = Diorama.evaluateSurfaceAt(hatchCenter.x, hatchCenter.z, 2, { rawFloat: true });
    assert.equal(openSurf.surfaceKind, 'stairs', 'Open hatch must expose walkable basement stairs');
    assert.ok(openSurf.y < 5.0 && openSurf.y > 3.0, `Expected mid-stair elevation between 3.0m and 5.0m, got ${openSurf.y}`);
    const openCeil = Diorama.resolveCeilingHeight(hatchCenter.x, hatchCenter.z, 1, 2.44);
    assert.equal(openCeil.kind, 'house-stairwell', 'Open hatch must uncover Subsolo stairwell ceiling');

    const stepDown = Diorama.stepWalkerState({ x: hatchCenter.x, z: hatchCenter.z, floorLevel: 2 }, hatchNorth.x, hatchNorth.z, { poraoHatchOpen: true });
    assert.equal(stepDown.floorLevel, 1, 'Open hatch must allow descending to Subsolo');
    const stepUp = Diorama.stepWalkerState({ x: hatchCenter.x, z: hatchCenter.z, floorLevel: 1 }, hatchTop.x, hatchTop.z, { poraoHatchOpen: true });
    assert.equal(stepUp.floorLevel, 2, 'Open hatch must allow ascending to 1º Andar');
  } finally {
    Diorama.setDefaultPoraoHatchOpen(false);
  }

  // 3) Geometry rests flush against balcao-sala front lip (-3.06m, h=0.84m) when opened 95.5°, with clickable yellow button & chair slide!
  const ang = (Math.PI * 95.5) / 180;
  const openTopLx = -2.98 + 0.84 * Math.cos(ang);
  const openTopLy = 0.004 + 0.84 * Math.sin(ang);
  assert.ok(Math.abs(openTopLx - (-3.06)) < 0.002, `Expected open door lip flush at balcao-sala (-3.06m), got ${openTopLx}`);
  assert.ok(openTopLy > 0.83 && openTopLy < 0.86, `Expected open door top resting just below cabinet lip (0.86m), got ${openTopLy}`);
  assert.ok(dioramaSrc.includes('Math.PI * 95.5 / 180'), 'Hatch must rotate 95.5° around West hinge');
  assert.ok(dioramaSrc.includes('var chairLx = isHatchOpen ? -1.78 : -2.44;'), 'Computer chair must slide east off open stairwell');
  assert.ok(dioramaSrc.includes('function tryPoraoHatchClick(clientX, clientY)'), 'Yellow pull button must be directly clickable in 3D');
  assert.ok(dioramaSrc.includes('togglePoraoHatch: function ()'), 'Viewer API must expose togglePoraoHatch()');
  assert.ok(dioramaSrc.includes('getPoraoHatchWorldPos: function ()'), 'Viewer API must expose getPoraoHatchWorldPos()');
  assert.ok(gameSrc.includes('activePoraoHatch'), 'lote-game.js must wire proximity [E] prompt for basement hatch');
  assert.ok(gameSrc.includes("Abrir tampão do porão") && gameSrc.includes("Fechar tampão do porão"), 'Prompt labels must cover open & close states');
  assert.ok(cssSrc.includes('bottom: max(10.8rem, calc(env(safe-area-inset-bottom, 0px) + 10.0rem));'), 'Feedback mic dock must clear Walk tip pill');
});

test('Waimiri Atroari Jamaxi Backpack Portal sits in Casa 1º Andar Instruments & Talk Crachás corner and 3D Ant slides across white patterns', () => {
  const jb = Diorama.computeHouseJamaxiBackpackWorldPos();
  assert.equal(jb.floorLevel, 2, 'Jamaxi backpack portal must sit on 1º Andar (floorLevel 2)');
  assert.equal(jb.onSameFloor, true);
  assert.ok(jb.lookDot > 0.99, `Standing pose must face the Jamaxi backpack directly (got lookDot=${jb.lookDot})`);
  assert.ok(jb.distM > 1.1 && jb.distM < 1.6, `Standing pose should be ~1.33m from Jamaxi backpack (got ${jb.distM})`);
  const distToTalks = Math.hypot(jb.x - jb.talksX, jb.z - jb.talksZ);
  const distToInstruments = Math.hypot(jb.x - jb.instrumentsX, jb.z - jb.instrumentsZ);
  assert.ok(distToTalks < 0.95, `Jamaxi backpack must be right beside Talk Crachás (got ${distToTalks.toFixed(2)}m)`);
  assert.ok(distToInstruments < 1.45, `Jamaxi backpack must be in the Wall of Instruments corner (got ${distToInstruments.toFixed(2)}m)`);
  const standSurf = Diorama.resolveWalkerSurface({ x: jb.standX, z: jb.standZ, floorLevel: 2, bodyRadius: 0.20 });
  assert.equal(standSurf.floorLevel, 2, 'Corner standing pose must rest solidly on 1º Andar hardwood floor');

  // 3D Ant pattern collision & sliding inside the Jamaxi Backpack Realm
  const realm = {
    rows: 4,
    cols: 5,
    cellSizeM: 0.26,
    originX: 60.0,
    originZ: 28.0,
    flag: { r: 2, c: 3 },
    grid: [
      [1, 1, 1, 1, 1],
      [1, 0, 0, 1, 1],
      [1, 1, 0, 0, 1],
      [1, 1, 1, 1, 1]
    ]
  };
  const startX = realm.originX + 1.5 * realm.cellSizeM;
  const startZ = realm.originZ + 1.5 * realm.cellSizeM;
  // Moving left into black wall (1,0) must be blocked!
  const hitBlack = Diorama.slideJamaxiAntOnGrid(realm, startX, startZ, startX - 0.24, startZ);
  assert.equal(hitBlack.col, 1);
  assert.equal(hitBlack.row, 1);
  assert.equal(hitBlack.reachedFlag, false);
  // Moving right along white arumã corridor (1,1) -> (1,2) must succeed!
  const stepWhite = Diorama.slideJamaxiAntOnGrid(realm, startX, startZ, startX + 0.26, startZ);
  assert.equal(stepWhite.col, 2);
  assert.equal(stepWhite.row, 1);
  // Moving down (1,2) -> (2,2) and right (2,2) -> (2,3) reaches the Flag!
  const downWhite = Diorama.slideJamaxiAntOnGrid(realm, stepWhite.x, stepWhite.z, stepWhite.x, stepWhite.z + 0.26);
  assert.equal(downWhite.row, 2);
  assert.equal(downWhite.col, 2);
  const atFlag = Diorama.slideJamaxiAntOnGrid(realm, downWhite.x, downWhite.z, downWhite.x + 0.26, downWhite.z);
  assert.equal(atFlag.row, 2);
  assert.equal(atFlag.col, 3);
  assert.equal(atFlag.reachedFlag, true, '3D Ant must detect reaching the bottom-right Flag cell');
});

test('Wheel/scroll in walk mode NEVER moves the character (arrows/WASD only)', () => {
  assert.ok(!dioramaSrc.includes('queueScrollWalkImpulse(scrollMoveState, clampedDy,'),
    'Wheel handler in walk mode must NOT push/move the player character');
  assert.ok(!dioramaSrc.includes('applyWalkerMove(walkState.x + sinY * stepM, walkState.z - cosY * stepM);'),
    'Raw wheel teleport must remain removed');
  assert.ok(dioramaSrc.includes('resetScrollWalkImpulse(scrollMoveState);'),
    'Walk wheel handler must ensure residual scroll impulse stays cleared');
});

test('Feedback batch (2026-12-29T182303Z): 200ms Space-release hover cape drop, binocular self-hide & forward eye offset, hermetic Domo Geodésico walls for ant & all creatures', () => {
  // 1) Hover cape keeps gliding while Space is held, then folds & falls 200ms after Space is released!
  const cape = { active: false, energy: 1.0, maxDurationSec: 3.6, rechargeRate: 0.9, glideBlend: 0, wavePhase: 0, releaseElapsedSec: 0 };
  const dep = Diorama.stepHoverCapePhysics(cape, 0.016, { airborne: true, vy: -3.0, gravity: 11.5, togglePressed: true, spaceHeld: true });
  assert.equal(dep.gliding, true);
  // Hold Space for 500ms -> stays gliding
  let rHold = dep;
  for (let i = 0; i < 10; i++) rHold = Diorama.stepHoverCapePhysics(cape, 0.05, { airborne: true, vy: rHold.vy, gravity: 11.5, spaceHeld: true });
  assert.equal(rHold.gliding, true, 'Cape must stay open while Space is held');
  // Release Space for 120ms -> still within 200ms grace
  let rRel = rHold;
  for (let i = 0; i < 3; i++) rRel = Diorama.stepHoverCapePhysics(cape, 0.04, { airborne: true, vy: rRel.vy, gravity: 11.5, spaceHeld: false });
  assert.equal(rRel.gliding, true, 'Cape should stay open briefly (<200ms) after Space release');
  // Release Space past 200ms -> cape folds immediately so gravity drops Explorer down!
  for (let i = 0; i < 3; i++) rRel = Diorama.stepHoverCapePhysics(cape, 0.04, { airborne: true, vy: rRel.vy, gravity: 11.5, spaceHeld: false });
  assert.equal(rRel.gliding, false, 'Cape MUST close 200ms after releasing Space so player falls/lands');
  assert.ok(dioramaSrc.includes('spaceHeld: Boolean(holdingSpace)'), 'Walk tick must pass holdingSpace to stepHoverCapePhysics');

  // 2) Binoculars hide player self mesh AND push eye camera forward for Explorer (never occluded by head/hat)
  assert.ok(dioramaSrc.includes("var binocFwd = binocCid === 'maya' ? 0.68 : (binocCid === 'explorer' ? 0.48 : 0.24);"),
    'Binocular view must offset eye forward in front of Explorer head/hat');
  assert.ok(dioramaSrc.includes('a.hideForOptics = Boolean(') && dioramaSrc.includes('opticalZoom > 1.05 &&'),
    'Player mesh must hide during binoculars so head never clips view');

  // 3) Hermetic Domo Geodésico walls & cheek walls block ant (r=0.03) and explorer from entering walls or raised soil bed!
  const antWall = Diorama.resolveAnthropodeCollisions(98.25, 18.85 + 0.55, 98.40, 18.85, 0, { species: 'ant', radius: 0.03, canClimb: true, footWorldY: 2.46 });
  assert.ok(antWall.hitWall, 'Ant must be blocked by Domo Geodésico white mosaic doorway cheek wall (never enter wall!)');

  const antInner = Diorama.resolveAnthropodeCollisions(102.20, 18.85, 101.60, 18.85, 0, { species: 'ant', radius: 0.03, canClimb: true, footWorldY: 2.46 });
  assert.ok(Math.hypot(antInner.x - 100.15, antInner.z - 18.85) <= 1.76, `Ant inside dome must stay inside coping rim (<=1.76m), got ${Math.hypot(antInner.x - 100.15, antInner.z - 18.85).toFixed(3)}m`);

  const antOuter = Diorama.resolveAnthropodeCollisions(102.95, 18.85, 103.50, 18.85, 0, { species: 'ant', radius: 0.03, canClimb: true, footWorldY: 2.46 });
  assert.ok(Math.hypot(antOuter.x - 100.15, antOuter.z - 18.85) >= 3.06, `Ant outside dome must stay outside outer tile wall (>=3.06m), got ${Math.hypot(antOuter.x - 100.15, antOuter.z - 18.85).toFixed(3)}m`);

  const antDoor = Diorama.resolveAnthropodeCollisions(97.20, 18.85, 96.80, 18.85, 0, { species: 'ant', radius: 0.03, canClimb: true, footWorldY: 2.46 });
  assert.equal(antDoor.hitWall, false, 'Ant walking straight through the center of the West Dome doorway must enter freely');

  const stepBlocked = Diorama.stepWalkerState({ x: 97.0, z: 19.35, floorLevel: 0, footWorldY: 2.46 }, 97.5, 19.35);
  assert.ok(Math.hypot(stepBlocked.x - 100.15, stepBlocked.z - 18.85) >= 3.10 || stepBlocked.x <= 97.1, 'stepWalkerState must block walking diagonally into Dome doorway cheek/curb');
});
