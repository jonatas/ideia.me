const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nature = require('../../assets/js/lote-nature.js');
const Lote = require('../../assets/js/lote-manager.js');

const rows = Lote.parseCSV(fs.readFileSync(path.join(__dirname, '../../_data/lote.csv'), 'utf8'));
const flowers = Lote.splitUnifiedLoteRecords(rows).biodiversity.filter(row => row.grupo_id === 'flores');

// Collect the same model operations used by the catalog and the mesh worker.
function model(id, attached, origin = [0, 0, 0]) {
  const faces = [], stems = [], buds = [];
  const mesh = {
    addTri(a, b, c, rgb) { faces.push({ a, b, c, rgb }); },
    addBranch(a, b, width, end, sides) { stems.push({ a, b, width, end, sides }); },
    addOrganicOval(x, y, z, rx, ry, rz) { buds.push({ x, y, z, rx, ry, rz }); }
  };
  const marker = Nature.addFlower(mesh, ...origin, id, { attached, angle: 0.8 });
  const triangles = faces.length + stems.reduce((sum, s) => sum + 2 * s.sides, 0) + buds.length * 36;
  return { marker, faces, stems, buds, triangles };
}

test('Flower photo sites coincide with the detailed heads, including when host trees are filtered out', () => {
  assert.ok(flowers.length >= 23);
  for (const { id, planta_id } of flowers) {
    for (const attached of planta_id ? [true, false] : [false]) {
      const origin = [78, 2.44, 12];
      const site = Nature.flowerSite(id, attached);
      if (attached) assert.deepEqual(site, [0, 0, 0], id);
      else assert.ok(site[1] > 0, id);
      const diameter = Nature.flowerDiameter(id);
      assert.ok(diameter > 0.01 && diameter < 0.25, id);
      const center = site.map((v, i) => v + origin[i]);
      const { marker, faces, triangles } = model(id, attached, origin);
      assert.ok(marker > center[1] && marker < center[1] + 0.3, id);
      assert.ok(triangles < 800, id + ' adds ' + triangles + ' triangles');
      const near = faces.filter(({ a }) => Math.hypot(...a.map((v, i) => v - center[i])) < diameter * 0.6);
      assert.ok(near.length > 16, id);
      for (const { a, b, c, rgb } of faces) {
        assert.ok([...a, ...b, ...c, ...rgb].every(Number.isFinite), id);
        const [u, v, w] = b.map((p, i) => p - a[i]);
        const [x, y, z] = c.map((p, i) => p - a[i]);
        assert.ok(Math.hypot(v*z - w*y, w*x - u*z, u*y - v*x) > 1e-10, id + ' degenerate petal');
      }
    }
  }
});

test('Photo variants retain different forms and scales across builds', () => {
  const ids = ['bromelia-roseta-rosa', 'bromelia-caraguata', 'bromelia-aechmea-rubra'];
  assert.equal(new Set(ids.map(id => model(id, false).triangles)).size, 3);
  assert.ok(Nature.flowerDiameter('girassol-aframe') > 4 * Nature.flowerDiameter('onze-horas-magenta'));
  const passion = model('flor-maracuja', true);
  assert.deepEqual(model('flor-maracuja', true), passion);
  assert.ok(passion.faces.filter(({ rgb }) => rgb[2] > rgb[0] && rgb[0] > rgb[1]).length >= 40,
    'Passionflower has a ring of violet corona filaments');
});
