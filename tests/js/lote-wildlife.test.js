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
  const bird = animal('fauna-sabia-laranjeira');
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
    caterpillar: 0.08, toad: 0.16 };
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
