const test = require('node:test');
const assert = require('node:assert/strict');
const scene = require('../../assets/js/lote-3d-diorama.js');

const eye = [0, 1.7, 0];
const viewProj = scene.mat4Multiply(
  scene.mat4Perspective(58 * Math.PI / 180, 16 / 9, 0.25, 220),
  scene.mat4LookAt(eye, [0, 1.7, -1], [0, 1, 0])
);
const wall = z => Float32Array.of(-4, -3, z, 8, 0, 0, 4, 10, 0);
const project = (target, blockers = [], seeking = false) =>
  scene.projectWalkTarget({ blockers }, target, eye, 0, viewProj, 960, 540, seeking);

test('Walk tests the visible body of every target, including selected markers and walls within the near plane', () => {
  for (const subject of [
    { type: 'plant', y: 6, ontogeny: { heightM: 5.6 } },
    { type: 'structure', y: 2 },
    { grupo_id: 'flores' },
    { grupo_id: 'frutos' },
    { grupo_id: 'insetos', bodyY: 1.7, span: 0.09 },
    { grupo_id: 'aves', bodyY: 1.7 },
    { organismKind: 'dog', bodyY: 0 },
    { organismKind: 'fungus' },
    { grupo_id: 'outros' }
  ]) {
    const t = { type: 'bio', x: 0, z: -3, y: 1.7, baseY: 0, isSelected: true, ...subject };
    const message = subject.grupo_id || subject.organismKind || subject.type;
    assert.ok(project(t), message);
    assert.ok(project(t, wall(-4)), message);
    assert.equal(project(t, wall(-1)), null, message);
    assert.equal(project(t, wall(-0.1)), null, message);
    assert.equal(project({ ...t, z: -15 }), null, message);
    assert.equal(project({ ...t, z: 2 }), null, message);
    assert.equal(project({ ...t, x: 3.8, z: -1 }), null, message);
  }
});

test('Magnifier can detect tiny bodies without letting them leak past walls or exceed range', () => {
  const insect = { type: 'bio', grupo_id: 'insetos', x: 0, z: -3, bodyY: 1.7, span: 0.03 };
  assert.equal(project(insect), null);
  assert.ok(project(insect, [], true));
  assert.equal(project(insect, wall(-2), true), null);
  assert.equal(project({ ...insect, z: -5.1 }, [], true), null);
});

function entry(id, walkDistM, sx = 480, sy = 280) {
  return { target: { type: 'bio', id, grupo_id: id }, walkDistM, sx, sy };
}

test('Stale focus, hover and selection cannot promote hidden or distant subjects', () => {
  const far = entry('far', 7), edge = entry('outside', 0.5, -3);
  far.target.isSelected = true;
  const opts = { inspectedTarget: far.target, hoveredTarget: far.target, cameraMode: 'walk' };
  assert.equal(scene.findClosestDioramaTarget([far, edge], [], opts), null);
  const middle = entry('middle', 3.2);
  const fallback = scene.selectWalkProximityHudItems([far, edge, middle, entry('other', 4.5)], opts);
  assert.deepEqual(fallback.items.map(i => i.target.id), ['middle']);
  const near = entry('near', 2.4);
  assert.equal(scene.findClosestDioramaTarget([middle, near], [], { ...opts, hoveredTarget: middle.target }), near.target);
  assert.equal(scene.findClosestDioramaTarget([far], [], { cameraMode: 'isometric' }), null);
});

test('Reticle favors fruit, blooms and activity while preserving close ties and decluttering during movement', () => {
  const plant = entry('tree', 0.8), flower = entry('flores', 0.9), fruit = entry('frutos', 0.95);
  const items = [plant, flower, fruit, entry('peripheral', 0.6, 35, 85)];
  const select = options => scene.selectWalkProximityHudItems(items, options);
  assert.equal(select().detailItem.target, flower.target);
  assert.equal(select({ previousTarget: fruit.target }).primaryItem.target, fruit.target);
  const walking = select({ walking: true });
  assert.equal(walking.items.length, 2);
  assert.equal(walking.detailItem, null);
  const animal = entry('aves', 0.95);
  animal.target.activity = 'flying';
  items.push(animal);
  assert.equal(select().primaryItem.target, animal.target);
  assert.equal(select({ hoveredTarget: plant.target }).primaryItem.target, plant.target);
});

test('Static occlusion respects real openings, solid partitions and the conference passes', () => {
  const world = scene.buildParaisoWorldMeshes({ plants: [], biodiversity: [], mobile: true, cull: true });
  const { center, yaw } = scene.SCANNED_EXTERIOR_ZONES.casinha;
  const local = (x, z) => [
    center.x + x * Math.cos(yaw) - z * Math.sin(yaw),
    scene.computeTerrainElevation(center.x, center.z) + 1.5,
    center.z + x * Math.sin(yaw) + z * Math.cos(yaw)
  ];
  const check = (a, b, expected) => {
    for (const groups of [world.sightGroups, undefined]) {
      assert.equal(scene.clearSight(world.blockers, a, ...b, groups), expected);
      assert.equal(scene.clearSight(world.blockers, b, ...a, groups), expected);
    }
  };
  assert.ok(world.sightGroups.length > 0);
  check(local(-3.5, 1.5), local(-2, 1.5), true);  // Doorway
  check(local(-3.5, 2.6), local(-2, 2.6), false); // Adjacent wall
  check(local(0, 1.5), local(0, -0.85), true);    // Open kitchen
  const wallPoint = scene.fromHouseLocal(-3.42, 0.32);
  const base = scene.computeTerrainElevation(91.4, 29.8);
  const preset = scene.WALK_PRESETS.find(p => p.id === 'conference-wall');
  check([preset.x, base + 1.7, preset.z], [wallPoint.x, base + 1.1, wallPoint.z], true);
});
