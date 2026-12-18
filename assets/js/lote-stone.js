/* Paraíso stonework. Coordinates in metres. Generate the same stone joints
 * for every date, search and camera position, with no runtime photo loading. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LoteStone = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function randomStream(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  // Clip to the side of a perpendicular bisector containing the current
  // stone's centre. Neighbours share an exact edge before bevel and joint.
  function clip(poly, x, y, dx, dy) {
    const limit = (dx * dx + dy * dy) / 2;
    const distance = p => (p[0] - x) * dx + (p[1] - y) * dy - limit;
    let prev = poly[poly.length - 1], before = distance(prev);
    const out = [];
    for (const p of poly) {
      const after = distance(p);
      if ((before < 0) !== (after < 0)) out.push(mix(prev, p, before / (before - after)));
      if (after <= 0) out.push(p);
      before = after;
      prev = p;
    }
    return out;
  }

  // One jittered site per cell with occasional doubles and omissions.
  // Horizontal compression in the partition produces longer bedding stones.
  function partition(cols, rows, seed, wrap) {
    const rand = randomStream(seed);
    const sites = [];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        if (rand() < 0.11) continue;
        const x = i + 0.05 + rand() * 0.9, y = j + 0.05 + rand() * 0.9;
        sites.push([x, y]);
        if (rand() < 0.15) sites.push([i + 0.97 - (x - i) * 0.88, j + 0.1 + 0.8 * rand()]);
      }
    }
    return sites.map(([x, y]) => {
      const left = wrap ? x - 3 : 0, right = wrap ? x + 3 : cols;
      const bottom = wrap ? y - 3 : 0, top = wrap ? y + 3 : rows;
      let poly = [[left, bottom], [right, bottom], [right, top], [left, top]];
      for (const [u, v] of sites) {
        let dx = u - x, dy = v - y;
        if (wrap) {
          dx -= Math.round(dx / cols) * cols;
          dy -= Math.round(dy / rows) * rows;
        }
        if ((dx || dy) && dx * dx + dy * dy < 36) poly = clip(poly, x, y, dx, dy);
      }
      return poly.map(([u, v]) => [u / cols, v / rows]);
    });
  }

  // Clip off sharp corners. Each original edge retains at least half its length.
  function dress(poly, rand) {
    return poly.flatMap((p, i) => {
      const cut = 0.05 + rand() * 0.19;
      return [-1, 1].map(s => mix(p, poly[(i + s + poly.length) % poly.length], cut));
    });
  }

  // Warm faces sampled in construcao-domo-telhas-antigas-5m.jpg. Keep
  // shadows out of the base colors so they respond to the simulated sun.
  const palette = [
    [210, 154, 106], [184, 126, 67], [205, 152, 101], [159, 139, 118],
    [144, 99, 65], [123, 99, 78], [177, 134, 91], [132, 110, 89]
  ];

  function fieldstone(rand, light) {
    const rgb = palette[Math.floor(rand() * palette.length)];
    return [...rgb.map(c => c * light / 255), 1];
  }

  // In wall coordinates u runs along the wall, v from foot to crest.
  // Depth is positive towards the exposed face. Fit a narrow recessed joint,
  // a chipped bevel and a slightly proud centre into every cell.
  function buildWall(cols, rows, seed, point) {
    const rand = randomStream(seed + 87);
    const faces = [];
    // Recessed earth behind the joints. Carry it around the bend so the
    // hillside cannot shine through the gaps, even from the back.
    const earth = [0.23, 0.14, 0.085, 1];
    for (let i = 0; i < cols; i++) {
      const u = i / cols, t = (i + 1) / cols;
      faces.push([point(u, 0, 0), point(u, 0.95, 0), point(t, 0.95, 0), point(t, 0, 0), earth]);
      faces.push([point(u, 0.95, 0), point(u, 0.95, -0.19), point(t, 0.95, -0.19), point(t, 0.95, 0), earth]);
      faces.push([point(u, 0.95, -0.19), point(u, 0, -0.19), point(t, 0, -0.19), point(t, 0.95, -0.19), earth]);
    }
    for (const cell of partition(cols, rows, seed, false)) {
      const poly = dress(cell, rand);
      const cx = cell.reduce((sum, p) => sum + p[0], 0) / cell.length;
      const cy = cell.reduce((sum, p) => sum + p[1], 0) / cell.length;
      const center = [cx, cy];
      const depth = 0.092 + rand() * 0.056;
      const faceColor = fieldstone(rand, 0.77 + rand() * 0.21);
      const sideColor = faceColor.map((c, k) => k === 3 ? c : c * 0.50);
      const crown = point(cx, cy, depth + 0.006 + rand() * 0.019);
      const bevel = poly.map(p => point(...mix(p, center, 0.17 + rand() * 0.17), depth + rand() * 0.013));
      const edge = poly.map(p => point(...mix(p, center, 0.048), 0.043 + rand() * 0.018));
      const back = poly.map(p => point(...mix(p, center, 0.008), -0.14));
      for (let i = 0; i < poly.length; i++) {
        const j = (i + 1) % poly.length;
        // point() is parameterised so that vertical cross tangent faces out.
        faces.push([crown, bevel[j], bevel[i], faceColor]);
        faces.push([bevel[i], bevel[j], edge[j], edge[i], faceColor]);
        faces.push([edge[i], edge[j], back[j], back[i], sideColor]);
      }
    }
    return faces;
  }

  // Fixed survey geometry. Build only when the structures layer first opens.
  let walls;
  function addWalls(mb, elevation, meiaLua) {
    if (!walls) {
      const front = buildWall(19, 5, 282, (u, v, depth) => [
        57.55 + 4.67 * u, 2.365 + v * (1.01 + 0.026 * Math.sin(43 * u)), 16.84 + 0.115 * v - depth
      ]);
      const wing = buildWall(8, 3, 452, (u, v, depth) => {
        u = 1 - u;
        const x = 63.85 + Math.sin(u * Math.PI * 0.75), z = 15.75 + 1.8 * u;
        return [x - depth, elevation(x, z) - 0.055 + 0.54 * v, z];
      });
      const arc = buildWall(28, meiaLua.courses, 324, (u, v, depth) => {
        const a = Math.PI * u;
        const [cx, cz] = meiaLua.apex;
        const [endX, endZ] = u < 0.5 ? meiaLua.start : meiaLua.end;
        const x = cx - Math.abs(cx - endX) * Math.cos(a);
        const z = endZ + (cz - endZ) * Math.sin(a);
        const inset = depth - 0.075 * v;
        const height = meiaLua.heightMeters * (0.72 + 0.28 * Math.sin(a));
        return [x + inset * Math.cos(a), elevation(x, z) - 0.08 + height * v, z - inset * Math.sin(a)];
      });
      walls = front.concat(wing, arc);
    }
    for (const face of walls) {
      if (face.length === 4) mb.addTri(...face, 11);
      else mb.addQuad(...face, 11);
    }
  }

  // aranha-caranguejeira-vitalius.jpg: shaded stone samples range from
  // RGB 94/84/77 to 120/104/91. The wider bamboo-organ photo shows the
  // staggered courses, generous pale joints and occasional narrow fillers.
  // Work down from the coping so the courses disappear into the ramp.
  function garageBlocks(profile, halfThickness) {
    const rand = randomStream(814);
    const blocks = [];
    const width = 112.1 - 88, rise = 47.25 - 41.30;
    const length = Math.hypot(width, rise);
    const tx = width / length, tz = rise / length;
    const start = profile(88), end = profile(112.1);
    function point([s, down], proud) {
      const offset = halfThickness + proud;
      return [88 + s * tx + tz * offset,
        start.wallTopY + (end.wallTopY - start.wallTopY) * s / length - down,
        start.wallZ + s * tz - tx * offset];
    }
    const course = end.wallHeightM / 9;
    for (let row = 0; row < 9; row++) {
      for (let s = 0, next; s < length; s = next) {
        const w = !s && row % 2 ? 0.19 : 0.29 + rand() * 0.14;
        next = length - s - w < 0.17 ? length : s + w;
        const top = row * course;
        // The east end is always the lower end of the pavement.
        if (top >= profile(88 + tx * next).wallHeightM) continue;
        const inset = () => 0.016 + 0.010 * rand();
        const bottom = top + course;
        const corners = [
          [s + inset(), top + inset()], [next - inset(), top + inset()],
          [next - inset(), bottom - inset()], [s + inset(), bottom - inset()]
        ];
        const center = [(s + next) / 2, top + course / 2];
        const depth = 0.006 + rand() * 0.012;
        const outline = corners.flatMap((p, i) => {
          const cut = 0.015 + 0.09 * rand() ** 3;
          return [mix(p, corners[(i + 3) % 4], cut), mix(p, corners[(i + 1) % 4], cut)];
        });
        const rim = outline.map(p => point(p, -0.002));
        const face = outline.map(p => point(mix(p, center, 0.045 + rand() * 0.044), depth));
        const value = 0.39 + rand() * 0.16, warmth = rand() * 0.065;
        const color = [value + warmth, value * 0.89, value * 0.82 - warmth, 1];
        blocks.push({ rim, face, color });
      }
    }
    return blocks;
  }

  let garage;
  function addGarageWall(mb, profile, halfThickness) {
    if (!garage) garage = garageBlocks(profile, halfThickness);
    for (const { rim, face, color } of garage) {
      for (let i = 1; i < face.length - 1; i++) {
        mb.addTri(face[0], face[i], face[i + 1], color, 16);
      }
      for (let i = 0; i < rim.length; i++) {
        const j = (i + 1) % rim.length;
        mb.addQuad(rim[i], rim[j], face[j], face[i], color, 16);
      }
    }
  }

  // A seamless 4 m square of the basalt/ochre mosaic seen in
  // construcao-conjunto-caminhos-domo.jpg. R blends basalt into rust, G
  // stores relative brightness including the rim, B stores the brick path
  // relief. Alpha supplies repeatable aggregate noise to all stone materials.
  function pavingTexture(size) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const rand = randomStream(425);
    ctx.fillStyle = 'rgb(28,108,0)';
    ctx.fillRect(0, 0, size, size);
    ctx.lineJoin = 'round';
    for (const cell of partition(22, 22, 37, true)) {
      const poly = dress(cell, rand);
      const rust = Math.round(232 * Math.pow(rand(), 3.3));
      const light = Math.round(109 + rand() * 66);
      const gap = size * (0.001 + rand() * 0.0016);
      const minX = Math.min(...poly.map(p => p[0])), maxX = Math.max(...poly.map(p => p[0]));
      const minY = Math.min(...poly.map(p => p[1])), maxY = Math.max(...poly.map(p => p[1]));
      for (let x = Math.ceil(-maxX); x <= -minX + 1; x++) {
        for (let y = Math.ceil(-maxY); y <= -minY + 1; y++) {
          ctx.beginPath();
          for (const [u, v] of poly) ctx.lineTo((u + x) * size, (v + y) * size);
          ctx.closePath();
          ctx.fillStyle = 'rgb(' + rust + ',' + light + ',0)';
          ctx.fill();
          ctx.lineWidth = gap + size * 0.0026;
          ctx.strokeStyle = 'rgb(' + rust + ',' + (light - 31) + ',0)';
          ctx.stroke();
          ctx.lineWidth = gap;
          ctx.strokeStyle = 'rgb(30,88,0)';
          ctx.stroke();
        }
      }
    }
    const data = ctx.getImageData(0, 0, size, size).data;
    // Right-angle herringbone. The 4-cell repeat keeps all edges tileable.
    const brick = size / 32;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (x + y * size) * 4;
        const k = (Math.floor(x / brick) - Math.floor(y / brick) + 32) % 4;
        const u = (x % brick + 0.5) / brick, v = (y % brick + 0.5) / brick;
        const edge = k < 2 ? Math.min(v, 1 - v, k === 0 ? u : 1 - u)
          : Math.min(u, 1 - u, k === 3 ? v : 1 - v);
        data[i + 2] = edge < 0.035 ? 83 : edge < 0.065 ? 149 : k < 2 ? 202 : 180;
        data[i + 3] = rand() * 255;
      }
    }
    return new Uint8Array(data.buffer);
  }

  function paintMapPattern(pattern) {
    const rand = randomStream(35);
    const colors = ['#665b55', '#78665c', '#9b7056', '#605953', '#847466', '#57504d'];
    for (const cell of partition(8, 8, 85, false)) {
      const stone = document.createElementNS(pattern.namespaceURI, 'polygon');
      stone.setAttribute('points', dress(cell, rand).map(([x, y]) =>
        (x * 16).toFixed(2) + ',' + (y * 16).toFixed(2)).join(' '));
      stone.setAttribute('fill', colors[Math.floor(rand() * colors.length)]);
      pattern.appendChild(stone);
    }
  }

  return { addWalls, addGarageWall, pavingTexture, partition, paintMapPattern };
});
