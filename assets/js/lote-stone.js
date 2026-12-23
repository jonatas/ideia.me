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
  // When retaining=true (earth-filled terrace steps), omit the rear vertical
  // drop curtain so no back wall can ever protrude above filled upper ground.
  function buildWall(cols, rows, seed, point, retaining, maxV) {
    const rand = randomStream(seed + 87);
    const faces = [];
    const earth = [0.23, 0.14, 0.085, 1];
    const backDepth = retaining ? -0.07 : -0.19;
    const capV = maxV ? u => Math.max(0, Math.min(1, maxV(u))) : () => 1;
    for (let i = 0; i < cols; i++) {
      const u = i / cols, t = (i + 1) / cols;
      const v0 = capV(u) * 0.94, v1 = capV(t) * 0.94;
      if (v0 <= 0.02 && v1 <= 0.02) continue;
      faces.push([point(u, 0, 0), point(u, v0, 0), point(t, v1, 0), point(t, 0, 0), earth]);
      faces.push([point(u, v0, 0), point(u, v0, backDepth), point(t, v1, backDepth), point(t, v1, 0), earth]);
      if (!retaining) {
        faces.push([point(u, v0, -0.19), point(u, 0, -0.19), point(t, 0, -0.19), point(t, v1, -0.19), earth]);
      }
    }
    for (const cell of partition(cols, rows, seed, false)) {
      let poly = dress(cell, rand);
      const cxRaw = cell.reduce((sum, p) => sum + p[0], 0) / cell.length;
      const minY = Math.min(...poly.map(p => p[1]));
      if (maxV && minY >= capV(cxRaw) - 0.035) continue;
      if (maxV) {
        poly = poly.map(p => [p[0], Math.min(p[1], capV(p[0]))]);
        const spanY = Math.max(...poly.map(p => p[1])) - Math.min(...poly.map(p => p[1]));
        if (spanY < 0.03) continue;
      }
      const cx = poly.reduce((sum, p) => sum + p[0], 0) / poly.length;
      const cy = poly.reduce((sum, p) => sum + p[1], 0) / poly.length;
      const center = [cx, cy];
      const depth = 0.092 + rand() * 0.056;
      const faceColor = fieldstone(rand, 0.77 + rand() * 0.21);
      const sideColor = faceColor.map((c, k) => k === 3 ? c : c * 0.50);
      const crown = point(cx, cy, depth + 0.006 + rand() * 0.019);
      const bevel = poly.map(p => point(...mix(p, center, 0.17 + rand() * 0.17), depth + rand() * 0.013));
      const edge = poly.map(p => point(...mix(p, center, 0.048), 0.043 + rand() * 0.018));
      const back = poly.map(p => point(...mix(p, center, 0.008), retaining ? -0.06 : -0.14));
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
  function addWalls(mb, elevation, meiaLua, taipa) {
    if (!walls) {
      const smooth = (e0, e1, x) => {
        const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
        return t * t * (3 - 2 * t);
      };
      const front = buildWall(19, 5, 282, (u, v, depth) => [
        57.55 + 4.67 * u, 2.365 + v * (1.01 + 0.026 * Math.sin(43 * u)), 16.84 + 0.115 * v - depth
      ]);
      // Other-side entrance dry-stone taipa flanking the Ateliê/Circolozão (right) side of the 2.5m West ramp,
      // clear of the Ateliê white gate corner (65.37, 16.05) and rising smoothly into the 3.35m Circolozão terrace.
      const wrStartX = 65.10, wrStartZ = 16.35;
      const wrEndX = 64.80, wrEndZ = 19.15;
      const wrDx = wrEndX - wrStartX, wrDz = wrEndZ - wrStartZ;
      const wrLen = Math.hypot(wrDx, wrDz) || 1;
      const wrNx = wrDz / wrLen, wrNz = -wrDx / wrLen; // points East (+X) out into the 2.5m small ramp
      const wrFullH = 0.88;
      const wing = buildWall(12, 3, 452, (u, v, depth) => {
        const wx = wrStartX + wrDx * u;
        const wz = wrStartZ + wrDz * u;
        const yFoot = elevation(wx + wrNx * 0.40, wz + wrNz * 0.40) - 0.08;
        const off = depth - 0.09 * v;
        return [wx + wrNx * off, yFoot + wrFullH * v, wz + wrNz * off];
      }, true, u => {
        const wx = wrStartX + wrDx * u;
        const wz = wrStartZ + wrDz * u;
        const yFoot = elevation(wx + wrNx * 0.40, wz + wrNz * 0.40) - 0.08;
        const yBack = Math.max(3.36, elevation(wx - wrNx * 0.50, wz - wrNz * 0.50) + 0.02);
        const yCrest = 2.52 + (yBack - 2.52) * smooth(0.0, 0.34, u);
        return Math.max(0.10, Math.min(1, (yCrest - yFoot) / wrFullH));
      });
      // Short curved stone return tucking the downhill nose of the Ateliê-side taipa cleanly behind the Ateliê SW corner
      const wrNose = buildWall(4, 2, 459, (u, v, depth) => {
        const wx = 64.25 + (wrStartX - 64.25) * u;
        const wz = 16.75 + (wrStartZ - 16.75) * u;
        const yFoot = elevation(wx, wz - 0.35) - 0.07;
        const off = depth - 0.07 * v;
        return [wx - 0.45 * off, yFoot + 0.56 * v, wz - 0.89 * off];
      }, true, u => 0.78 - 0.56 * smooth(0.45, 1.0, u));

      // Scanned Concentric Circular Stone Bench & Multi-Tier Earth-Filled Stone Stairs
      // ('Banco Redondo de Pedras com Topologia da Parte de Cima' — banco_redondo_de_pedras_com_topologia_da_parte_de_cima_14_23_40):
      // Centered around (70.45, 12.50) closer to the Fireplace (71.15, 13.55), with ZERO rear drop:
      // every stone tier is 100% earth-filled flush to `elevation(...)` behind its crest and steps
      // continuously uphill like giant amphitheater stone stairs integrating the 2.40m & 5.40m grounds!
      const cX = (meiaLua && meiaLua.arcCenterX) || 69.85;
      const cZ = (meiaLua && meiaLua.arcCenterZ) || 13.65;
      const rToe = (meiaLua && meiaLua.toeRadiusMeters) || 4.55;
      const seatDepth = (meiaLua && meiaLua.seatDepthMeters) || 0.78;
      const rBack = rToe + seatDepth; // 5.33m
      const a0 = 0.320 * Math.PI, a1 = 0.845 * Math.PI;

      function radialPoint(a, r) {
        return [cX - r * Math.cos(a), cZ + r * Math.sin(a)];
      }

      function benchProfile(u) {
        const a = a0 + (a1 - a0) * u;
        const nx = Math.cos(a), nz = -Math.sin(a); // unit inward normal toward fireplace center
        const [tx, tz] = radialPoint(a, rToe - 0.18);
        const footY = elevation(tx, tz);
        const seatY = 2.96 + 0.04 * Math.sin(Math.PI * u);
        const [bx, bz] = radialPoint(a, rBack + 0.24);
        const fullCrestY = Math.max(3.72, seatY + 0.74, elevation(bx, bz) + 0.015);
        // Smoothly descend at BOTH open ends: West (u: 0.00 -> 0.22, leaving 2.50 m space to Ateliê!)
        // and East (u: 0.65 -> 1.00) toward the herb planter ring & Casinha cobblestone walkway.
        const westDrop = 1 - smooth(0.00, 0.22, u);
        const eastDrop = smooth(0.65, 1.00, u);
        const endDrop = Math.max(westDrop, eastDrop);
        const crestY = fullCrestY + (seatY + 0.02 - fullCrestY) * endDrop;
        return { a, nx, nz, footY, seatY, crestY };
      }

      // Tier 1A: Lower dry-stone bench riser at r = 4.50m (closest to fireplace!)
      const benchRiser = buildWall(26, 3, 317, (u, v, depth) => {
        const g = benchProfile(u);
        const r = rToe - depth + 0.03 * v;
        const [px, pz] = radialPoint(g.a, r);
        return [px, g.footY - 0.07 + (g.seatY - (g.footY - 0.07)) * v, pz];
      }, true);

      // Tier 1B: 0.78m-deep curved fieldstone bench seat slabs (r = 4.43..5.32m)
      const seatRand = randomStream(512);
      const seatSlabs = [];
      const seatCols = 26;
      for (let i = 0; i < seatCols; i++) {
        const u0 = i / seatCols, u1 = (i + 1) / seatCols;
        const g0 = benchProfile(u0), g1 = benchProfile(u1);
        const col = fieldstone(seatRand, 0.80 + seatRand() * 0.18);
        const [fx0, fz0] = radialPoint(g0.a, rToe - 0.06);
        const [fx1, fz1] = radialPoint(g1.a, rToe - 0.06);
        const [bx1, bz1] = radialPoint(g1.a, rBack + 0.05);
        const [bx0, bz0] = radialPoint(g0.a, rBack + 0.05);
        seatSlabs.push([
          [fx0, g0.seatY, fz0],
          [bx0, g0.seatY + 0.03, bz0],
          [bx1, g1.seatY + 0.03, bz1],
          [fx1, g1.seatY, fz1],
          col
        ]);
      }

      // Tier 2: Upright megalithic stone taipa backrest at r = 5.28m, full +130cm on West/South and descending smoothly on the East toward the Casinha walkway!
      const backFullH = 0.86;
      const backrest = buildWall(28, meiaLua.courses || 4, 324, (u, v, depth) => {
        const g = benchProfile(u);
        const r = rBack - depth + 0.14 * v;
        const [px, pz] = radialPoint(g.a, r);
        const y0 = g.seatY - 0.03;
        return [px, y0 + backFullH * v, pz];
      }, true, u => {
        const g = benchProfile(u);
        return Math.max(0.05, Math.min(1, (g.crestY - (g.seatY - 0.03)) / backFullH));
      });

      // Stone West end-cap closing the 0.78m open radial cheek of the bench seat facing the small West ramp
      const [wrToeX, wrToeZ] = radialPoint(a0, rToe);
      const [wrBackX, wrBackZ] = radialPoint(a0, rBack);
      const westBenchEnd = buildWall(3, 3, 413, (u, v, depth) => {
        const g = benchProfile(0);
        const r = rBack - (rBack - rToe) * u;
        const [px, pz] = radialPoint(a0, r);
        const tx = -Math.sin(a0), tz = -Math.cos(a0); // points West-NW out into the small ramp
        return [px + tx * depth, g.footY - 0.07 + (g.seatY - (g.footY - 0.07)) * v, pz + tz * depth];
      }, true);

      // Left-of-Ramp Dry-Stone Taipa: continues uphill from the open West bench back corner (67.69, 17.00) to (67.15, 19.35),
      // leaving 2.50 m clear space to the Ateliê SW corner & flanking taipa while retaining the orchard bank on the left of the ramp.
      const wlTopX = 67.15, wlTopZ = 19.35;
      const wlDx = wrBackX - wlTopX, wlDz = wrBackZ - wlTopZ;
      const wlLen = Math.hypot(wlDx, wlDz) || 1;
      const wlNx = wlDz / wlLen, wlNz = -wlDx / wlLen; // points West-NW out into the small ramp
      const wlFullH = 0.82;
      const westBenchTaipa = buildWall(10, 3, 415, (u, v, depth) => {
        const wx = wlTopX + wlDx * u;
        const wz = wlTopZ + wlDz * u;
        const yFoot = elevation(wx + wlNx * 0.38, wz + wlNz * 0.38) - 0.08;
        const off = depth - 0.09 * v;
        return [wx + wlNx * off, yFoot + wlFullH * v, wz + wlNz * off];
      }, true, u => {
        const wx = wlTopX + wlDx * u;
        const wz = wlTopZ + wlDz * u;
        const yFoot = elevation(wx + wlNx * 0.38, wz + wlNz * 0.38) - 0.08;
        const yBank = elevation(wx - wlNx * 0.26, wz - wlNz * 0.26) + 0.015;
        const yCrest = Math.max(yFoot + 0.14, yBank * (1 - 0.10 * u) + 2.94 * (0.10 * u));
        return Math.max(0.12, Math.min(1, (yCrest - yFoot) / wlFullH));
      });

      // Stone East end-cap closing the 0.78m radial cheek of the bench seat between benchRiser (rToe) and eastTaipaWing (rBack)
      const [erToeX, erToeZ] = radialPoint(a1, rToe);
      const [erBackX, erBackZ] = radialPoint(a1, rBack);
      const eastBenchEnd = buildWall(3, 3, 417, (u, v, depth) => {
        const g = benchProfile(1);
        const r = rToe + (rBack - rToe) * u;
        const [px, pz] = radialPoint(a1, r);
        // Outward East tangent perpendicular to the radial cheek face
        const tx = Math.sin(a1), tz = Math.cos(a1);
        return [px + tx * depth, g.footY - 0.07 + (g.seatY - (g.footY - 0.07)) * v, pz + tz * depth];
      }, true);

      // Low Descending East Stone Wing: continues smoothly from the bench East end (~2.98m) behind the circular herb planter ring,
      // staying low (~2.92..2.86m) and curving smoothly down to ground level (~2.44m) beside the West cobblestone walkway.
      const [ewStartX, ewStartZ] = [erBackX, erBackZ];
      const ewEndX = 77.85, ewEndZ = 15.35;
      const ewDx = ewEndX - ewStartX, ewDz = ewEndZ - ewStartZ;
      const ewLen = Math.hypot(ewDx, ewDz) || 1;
      const ewNx = ewDz / ewLen, ewNz = -ewDx / ewLen; // points North (-Z) toward the lower 2.40m floor
      const wingFullH = 0.66;
      function eastWingBounds(u) {
        const wx = ewStartX + ewDx * u;
        const wz = ewStartZ + ewDz * u;
        const yFoot = elevation(wx + ewNx * 0.42, wz + ewNz * 0.42) - 0.07;
        const yCrest = 2.98 - 0.10 * smooth(0.0, 0.70, u) - 0.44 * smooth(0.70, 1.0, u);
        return { wx, wz, yFoot, yCrest };
      }
      const eastTaipaWing = buildWall(12, 3, 419, (u, v, depth) => {
        const w = eastWingBounds(u);
        const off = depth - 0.08 * v;
        return [w.wx + ewNx * off, w.yFoot + wingFullH * v, w.wz + ewNz * off];
      }, true, u => {
        const w = eastWingBounds(u);
        return Math.max(0.06, Math.min(1, (w.yCrest - w.yFoot) / wingFullH));
      });

      // Scanned Dry-Stone 'Taipa de Pedras' Retaining Wall behind the AC Green-Roof Little House (AC_green_roof_14_23_40 — also earth-filled!)
      const tp = taipa || { start: [80.30, 33.05], end: [85.58, 33.88], heightMeters: 1.08, courses: 4 };
      const tDx = tp.end[0] - tp.start[0], tDz = tp.end[1] - tp.start[1];
      const tLen = Math.hypot(tDx, tDz) || 1;
      const tNx = tDz / tLen, tNz = -tDx / tLen; // points North-NW toward the AC Green-Roof House
      const taipaWall = buildWall(18, tp.courses || 4, 619, (u, v, depth) => {
        const wx = tp.start[0] + tDx * u;
        const wz = tp.start[1] + tDz * u;
        const base = elevation(wx + tNx * 0.45, wz + tNz * 0.45) - 0.08;
        const crestFill = elevation(wx - tNx * 0.45, wz - tNz * 0.45);
        const hWall = Math.max(0.35, crestFill - base + 0.02);
        const off = depth - 0.12 * v;
        return [wx + tNx * off, base + hWall * v, wz + tNz * off];
      }, true);

      walls = front.concat(wing, wrNose, benchRiser, seatSlabs, backrest, westBenchEnd, westBenchTaipa, eastBenchEnd, eastTaipaWing, taipaWall);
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

  function addRampNorthTaipa(mb, profile, elevation, startX, endX) {
    const sx = Math.min(startX, endX);
    const ex = Math.max(startX, endX);
    const span = Math.max(0.5, ex - sx);
    const cols = Math.max(10, Math.round(span * 3.8));
    const taipa = buildWall(cols, 3, 731, (u, v, depth) => {
      const wx = sx + span * u;
      const p = profile(wx);
      const wz = p.rampNorthZ;
      const crest = p.rampY + 0.05;
      const groundAtFoot = elevation(wx, wz - 0.38) - 0.08;
      const base = Math.min(crest - 0.22, groundAtFoot);
      const off = depth - 0.08 * v;
      // Outward normal faces North (-Z) toward the Jenipapo island and house
      return [wx, base + (crest - base) * v, wz - off];
    }, true);
    for (const face of taipa) {
      if (face.length === 4) mb.addTri(...face, 11);
      else mb.addQuad(...face, 11);
    }
  }

  return { addWalls, addGarageWall, addRampNorthTaipa, pavingTexture, partition, paintMapPattern };
});
