/* Local, illustrative foraging routes. The photographed observation is home.
 * The clock advances only while the diorama is visible and motion is enabled. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LoteWildlife = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const tau = Math.PI * 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const ease = t => t * t * (3 - 2 * t);
  const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  const angleDelta = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
  const angleLerp = (from, to, t) => from + angleDelta(from, to) * t;

  const DOG_CLEARANCE_M = 0.34;
  const LOT_BOUNDS = { minX: 4.2, maxX: 116.5, minZ: 2.7, maxZ: 57.4 };

  // Solid ground-level Paraíso obstacles that Maya (and dog rides/summons) must always contour around,
  // never walking over or cutting across (campfire stone ring, retaining walls, domes, houses, pond water, props).
  const PARAISO_DOG_OBSTACLES = (() => {
    const list = [
      // Campfire stone ring & flames (center 70.65, 13.85, outer boulder rim ~0.82m -> 0.92m solid radius)
      { id: 'fire-pit', type: 'circle', cx: 70.65, cz: 13.85, r: 0.92 },
      // NE boulder herb/sapling planter rings, stacked firewood & wagon-wheel cart bench near Fogueira
      { id: 'ne-planter-1', type: 'circle', cx: 72.35, cz: 10.55, r: 0.50 },
      { id: 'ne-planter-2', type: 'circle', cx: 73.55, cz: 11.15, r: 0.49 },
      { id: 'fogueira-wood-stack', type: 'obb', cx: 72.75, cz: 9.75, hx: 0.76, hz: 0.30, yaw: -0.45 },
      { id: 'fogueira-cart-bench', type: 'obb', cx: 72.60, cz: 12.00, hx: 0.70, hz: 0.30, yaw: 0.22 },
      { id: 'casinha-herb-ring', type: 'circle', cx: 75.75, cz: 14.75, r: 0.68 },
      // Meia-Lua retaining wall & stone bench (2 connected OBB chords leaving the 2.5m West Ramp at x~66.0 and East Path 4 at x~78.6 wide open!)
      { id: 'meia-lua-west-wall', type: 'obb', cx: 69.10, cz: 17.80, hx: 2.05, hz: 0.42, yaw: 0.27 },
      { id: 'meia-lua-east-wall', type: 'obb', cx: 74.15, cz: 16.85, hx: 3.38, hz: 0.48, yaw: -0.42 },
      // Ateliê workshop hall & NW alcove (leaving SE front yard stop at 68.35, 13.45 open)
      { id: 'atelie-hall', type: 'obb', cx: 62.64, cz: 10.33, hx: 5.05, hz: 3.92, yaw: 0.475 },
      // Depósito de Madeira shed & lumber stacks
      { id: 'deposito-madeira', type: 'obb', cx: 48.68, cz: 15.00, hx: 4.20, hz: 3.55, yaw: 0.34 },
      // Domo de Telhas Antigas Ø 5m (circolozao) & frost cloche
      { id: 'tile-dome', type: 'circle', cx: 66.00, cz: 22.55, r: 2.62 },
      { id: 'frost-cloche', type: 'circle', cx: 63.35, cz: 18.85, r: 0.40 },
      // Casinha enclosed adobe room & kitchen/laundry block (keeping West Veranda home at 76.15, 10.65 open!)
      // Local casinha center=(79.35, 9.75), yaw=0.066: enclosed lx in [-2.82, 4.12], lz in [-3.35, 3.35] -> local center (0.65, 0.0)
      {
        id: 'casinha-body',
        type: 'obb',
        cx: 79.35 + 0.65 * Math.cos(0.066),
        cz: 9.75 + 0.65 * Math.sin(0.066),
        hx: 3.47,
        hz: 3.35,
        yaw: 0.066
      },
      // Casinha South veranda end earth wall (lx in [-3.98, -2.82], lz in [3.12, 3.38] -> local center (-3.40, 3.25))
      {
        id: 'casinha-south-wall',
        type: 'obb',
        cx: 79.35 - 3.40 * Math.cos(0.066) - 3.25 * Math.sin(0.066),
        cz: 9.75 - 3.40 * Math.sin(0.066) + 3.25 * Math.cos(0.066),
        hx: 0.58,
        hz: 0.16,
        yaw: 0.066
      },
      // West walkway shrine pillar, timber chest, AC Green-Roof pavilion & Taipa de Pedras wall
      { id: 'shrine-pillar', type: 'circle', cx: 80.45, cz: 22.95, r: 0.36 },
      { id: 'west-chest', type: 'obb', cx: 86.40, cz: 26.80, hx: 0.50, hz: 0.32, yaw: 0.08 },
      { id: 'ac-green-house', type: 'obb', cx: 82.85, cz: 31.85, hx: 1.32, hz: 1.46, yaw: 0.08 },
      { id: 'taipa-de-pedras', type: 'obb', cx: 82.94, cz: 33.47, hx: 2.72, hz: 0.42, yaw: 0.156 },
      // Casa A-Frame main building footprint (origin 91.85, 22.75, yaw 0.085, lx in [-3.65, 3.65], lz in [-7.05, 6.55] -> local center (0, -0.25))
      {
        id: 'casa-aframe',
        type: 'obb',
        cx: 91.85 + 0.25 * Math.sin(0.085),
        cz: 22.75 - 0.25 * Math.cos(0.085),
        hx: 3.65,
        hz: 6.80,
        yaw: 0.085
      },
      // Maya's Cedar Doghouse (keeping her white ceramic water bowl at 100.34, 33.45 accessible!)
      { id: 'maya-doghouse', type: 'obb', cx: 100.75, cz: 32.60, hx: 0.56, hz: 0.64, yaw: 0.08 },
      // Front Courtyard Flower Island & Carved-Bank Bamboo Organ
      { id: 'courtyard-flower-island', type: 'circle', cx: 98.10, cz: 37.20, r: 2.02 },
      { id: 'bamboo-organ-bank', type: 'obb', cx: 93.00, cz: 37.15, hx: 1.24, hz: 0.36, yaw: 0.13 },
      // Ø 6.0m Geodesic Dome (leaves clean garden corridor at x ~ 96.48 between Casa A-Frame and Dome!)
      { id: 'geodesic-dome', type: 'circle', cx: 100.15, cz: 18.85, r: 3.00 },
      // Lago de Pedra stepped basalt water basin (Maya walks around the stone rim, never across the water)
      { id: 'stone-pond', type: 'obb', cx: 98.80, cz: 9.95, hx: 3.86, hz: 4.00, yaw: 0.0 },
      // Bambu & Redes solid bar counter, projector sheet & café table (in world space, yaw = 0.05 around 105.0, 10.0)
      {
        id: 'bamboo-bar',
        type: 'obb',
        cx: 105.0 + 2.35 * Math.cos(0.05) - 1.10 * Math.sin(0.05),
        cz: 10.0 + 2.35 * Math.sin(0.05) + 1.10 * Math.cos(0.05),
        hx: 0.25,
        hz: 1.00,
        yaw: 0.05
      },
      {
        id: 'bamboo-yoga-sheet',
        type: 'obb',
        cx: 105.0 + 3.85 * Math.sin(0.05),
        cz: 10.0 - 3.85 * Math.cos(0.05),
        hx: 1.34,
        hz: 0.12,
        yaw: 0.05
      }
    ];
    return list;
  })();

  // Obstacle-free Paraíso patrol & companion circuit for Maya (3-year-old Border Collie),
  // connecting her Casinha West Veranda scan home with the Campfire, Ateliê, Orchard,
  // Casa A-Frame courtyard, her blue-roofed Doghouse water bowl, Dome path and Stone Pond walk.
  const DOG_PATROL_STOPS = [
    { x: 72.25, z: 14.65, role: 'sniff', activity: 'farejando a fogueira', pause: 2.1, fast: false },
    { x: 68.35, z: 13.45, role: 'companion', activity: 'acompanhando no ateliê', pause: 3.6, fast: false },
    { x: 75.80, z: 18.40, role: 'herding', activity: 'observando o pomar', pause: 1.8, fast: true },
    { x: 85.30, z: 27.50, role: 'patrol', activity: 'vigiando a trilha', pause: 1.5, fast: false },
    { x: 95.10, z: 32.15, role: 'companion', activity: 'aguardando na casa', pause: 3.1, fast: false },
    { x: 99.55, z: 33.15, role: 'water', activity: 'bebendo água na casinha', pause: 2.9, fast: false },
    { x: 96.48, z: 19.15, role: 'herding', activity: 'rondando o domo', pause: 1.7, fast: true },
    { x: 93.80, z: 13.45, role: 'sniff', activity: 'observando o lago', pause: 2.4, fast: false },
    { x: 83.40, z: 13.85, role: 'patrol', activity: 'farejando o pomar norte', pause: 1.5, fast: false }
  ];

  function toObbLocal(obs, x, z) {
    const dx = x - obs.cx, dz = z - obs.cz;
    const c = Math.cos(obs.yaw || 0), s = Math.sin(obs.yaw || 0);
    return { lx: dx * c + dz * s, lz: -dx * s + dz * c };
  }

  function fromObbLocal(obs, lx, lz) {
    const c = Math.cos(obs.yaw || 0), s = Math.sin(obs.yaw || 0);
    return { x: obs.cx + lx * c - lz * s, z: obs.cz + lx * s + lz * c };
  }

  // Signed clearance (> 0 outside inflated obstacle, < 0 penetrating inflated obstacle).
  function pointObstacleClearance(px, pz, obs, margin = 0) {
    if (obs.type === 'circle') {
      return Math.hypot(px - obs.cx, pz - obs.cz) - (obs.r + margin);
    }
    const loc = toObbLocal(obs, px, pz);
    const hx = obs.hx + margin, hz = obs.hz + margin;
    const qx = Math.abs(loc.lx) - hx, qz = Math.abs(loc.lz) - hz;
    const outD = Math.hypot(Math.max(qx, 0), Math.max(qz, 0));
    const inD = Math.min(Math.max(qx, qz), 0);
    return outD + inD;
  }

  function minPointClearance(px, pz, obstacles, margin = 0) {
    let best = Infinity;
    for (let i = 0; i < obstacles.length; i++) {
      const c = pointObstacleClearance(px, pz, obstacles[i], margin);
      if (c < best) best = c;
    }
    return best;
  }

  function nudgeClearOfObstacles(pt, obstacles, margin = DOG_CLEARANCE_M) {
    let x = clamp(pt.x, LOT_BOUNDS.minX, LOT_BOUNDS.maxX);
    let z = clamp(pt.z, LOT_BOUNDS.minZ, LOT_BOUNDS.maxZ);
    if (!Array.isArray(obstacles) || !obstacles.length) return { x, z };
    const pad = margin + 0.06;
    for (let pass = 0; pass < 4; pass++) {
      let moved = false;
      for (let i = 0; i < obstacles.length; i++) {
        const obs = obstacles[i];
        if (obs.type === 'circle') {
          let dx = x - obs.cx, dz = z - obs.cz;
          let d = Math.hypot(dx, dz);
          const minR = obs.r + pad;
          if (d < minR) {
            if (d < 1e-5) { dx = 1; dz = 0; d = 1; }
            x = obs.cx + (dx / d) * minR;
            z = obs.cz + (dz / d) * minR;
            moved = true;
          }
        } else {
          const loc = toObbLocal(obs, x, z);
          const hx = obs.hx + pad, hz = obs.hz + pad;
          if (Math.abs(loc.lx) < hx && Math.abs(loc.lz) < hz) {
            const dL = loc.lx + hx, dR = hx - loc.lx;
            const dF = loc.lz + hz, dB = hz - loc.lz;
            const m = Math.min(dL, dR, dF, dB);
            let nlx = loc.lx, nlz = loc.lz;
            if (m === dL) nlx = -hx;
            else if (m === dR) nlx = hx;
            else if (m === dF) nlz = -hz;
            else nlz = hz;
            const w = fromObbLocal(obs, nlx, nlz);
            x = w.x; z = w.z;
            moved = true;
          }
        }
      }
      x = clamp(x, LOT_BOUNDS.minX, LOT_BOUNDS.maxX);
      z = clamp(z, LOT_BOUNDS.minZ, LOT_BOUNDS.maxZ);
      if (!moved) break;
    }
    return { x, z };
  }

  // Exact segment [A, B] intersection against a single inflated obstacle; returns entry parameter t in [0, 1] or null.
  function segmentObstacleHitT(ax, az, bx, bz, obs, margin) {
    const eps = 1e-4;
    if (obs.type === 'circle') {
      const R = Math.max(0.01, obs.r + margin - eps);
      const dx = bx - ax, dz = bz - az;
      const fx = ax - obs.cx, fz = az - obs.cz;
      const a = dx * dx + dz * dz;
      if (a < 1e-9) return Math.hypot(fx, fz) < R ? 0 : null;
      const tProj = clamp(-(fx * dx + fz * dz) / a, 0, 1);
      const cx = ax + dx * tProj - obs.cx, cz = az + dz * tProj - obs.cz;
      if (cx * cx + cz * cz >= R * R) return null;
      const b = 2 * (fx * dx + fz * dz);
      const c = fx * fx + fz * fz - R * R;
      const disc = Math.max(0, b * b - 4 * a * c);
      const tEnter = (-b - Math.sqrt(disc)) / (2 * a);
      return clamp(tEnter, 0, 1);
    }
    // Oriented bounding box via 2D Liang-Barsky slab clipping
    const la = toObbLocal(obs, ax, az);
    const lb = toObbLocal(obs, bx, bz);
    const hx = Math.max(0.01, obs.hx + margin - eps);
    const hz = Math.max(0.01, obs.hz + margin - eps);
    let t0 = 0, t1 = 1;
    const dlx = lb.lx - la.lx, dlz = lb.lz - la.lz;
    if (Math.abs(dlx) < 1e-9) {
      if (Math.abs(la.lx) >= hx) return null;
    } else {
      let tx0 = (-hx - la.lx) / dlx, tx1 = (hx - la.lx) / dlx;
      if (tx0 > tx1) { const tmp = tx0; tx0 = tx1; tx1 = tmp; }
      t0 = Math.max(t0, tx0);
      t1 = Math.min(t1, tx1);
      if (t0 > t1) return null;
    }
    if (Math.abs(dlz) < 1e-9) {
      if (Math.abs(la.lz) >= hz) return null;
    } else {
      let tz0 = (-hz - la.lz) / dlz, tz1 = (hz - la.lz) / dlz;
      if (tz0 > tz1) { const tmp = tz0; tz0 = tz1; tz1 = tmp; }
      t0 = Math.max(t0, tz0);
      t1 = Math.min(t1, tz1);
      if (t0 > t1) return null;
    }
    return t0;
  }

  function findFirstBlockingObstacle(a, b, obstacles, margin, ignoredIds) {
    let bestObs = null;
    let bestT = Infinity;
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      if (ignoredIds && ignoredIds.has(obs)) continue;
      const t = segmentObstacleHitT(a.x, a.z, b.x, b.z, obs, margin);
      if (t !== null && t < bestT) {
        bestT = t;
        bestObs = obs;
      }
    }
    return bestObs;
  }

  function isSegmentClear(a, b, obstacles, margin) {
    return findFirstBlockingObstacle(a, b, obstacles, margin, null) === null;
  }

  function polyLength(pts) {
    let len = 0;
    for (let i = 1; i < pts.length; i++) {
      len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    }
    return len;
  }

  function inLotBounds(p) {
    return p.x >= LOT_BOUNDS.minX && p.x <= LOT_BOUNDS.maxX &&
           p.z >= LOT_BOUNDS.minZ && p.z <= LOT_BOUNDS.maxZ;
  }

  // Generate smooth left/right tangent contour candidates around a circle or OBB.
  function buildBypassCandidates(a, b, obs, margin) {
    const candidates = [];
    const dx = b.x - a.x, dz = b.z - a.z;
    const segLen = Math.hypot(dx, dz) || 1;
    const ux = dx / segLen, uz = dz / segLen;
    const nx = -uz, nz = ux;

    if (obs.type === 'circle') {
      // 3-waypoint rounded shoulder arc around either side of the circle;
      // R_arc is scaled by 1/cos(0.37) so even the straight chords stay strictly outside (obs.r + margin).
      const R = obs.r + margin;
      const shoulder = 0.74; // ~42.4 deg
      const rArc = (R + 0.10) / Math.cos(shoulder * 0.5);
      const cS = Math.cos(shoulder), sS = Math.sin(shoulder);
      for (const side of [1, -1]) {
        const mx = nx * side, mz = nz * side;
        const p1 = { x: obs.cx + (mx * cS - ux * sS) * rArc, z: obs.cz + (mz * cS - uz * sS) * rArc };
        const p2 = { x: obs.cx + mx * rArc, z: obs.cz + mz * rArc };
        const p3 = { x: obs.cx + (mx * cS + ux * sS) * rArc, z: obs.cz + (mz * cS + uz * sS) * rArc };
        candidates.push([p1, p2, p3]);
      }
      return candidates;
    }

    // Oriented bounding box: build 4 padded exterior corners in CCW perimeter order
    const pad = margin + 0.18;
    const hx = obs.hx + pad, hz = obs.hz + pad;
    const corners = [
      fromObbLocal(obs, -hx, -hz),
      fromObbLocal(obs, hx, -hz),
      fromObbLocal(obs, hx, hz),
      fromObbLocal(obs, -hx, hz)
    ];
    // 1-corner, 2-corner and 3-corner perimeter detours (both CW and CCW)
    for (let i = 0; i < 4; i++) {
      candidates.push([corners[i]]);
      candidates.push([corners[i], corners[(i + 1) % 4]]);
      candidates.push([corners[i], corners[(i + 3) % 4]]);
      candidates.push([corners[i], corners[(i + 1) % 4], corners[(i + 2) % 4]]);
      candidates.push([corners[i], corners[(i + 3) % 4], corners[(i + 2) % 4]]);
    }
    return candidates;
  }

  // Deterministic 2D obstacle-contouring router (contorna fogueira, casas, domos, lago e troncos).
  function contourPath(from, to, obstacles = PARAISO_DOG_OBSTACLES, margin = DOG_CLEARANCE_M) {
    const obsList = Array.isArray(obstacles) ? obstacles : [];
    const start = nudgeClearOfObstacles(from, obsList, margin);
    const goal = nudgeClearOfObstacles(to, obsList, margin);
    if (!obsList.length || Math.hypot(goal.x - start.x, goal.z - start.z) < 1e-4) {
      return [start, goal];
    }

    function routeSegment(a, b, depth, visited) {
      const hit = findFirstBlockingObstacle(a, b, obsList, margin, visited);
      if (!hit || depth >= 7) return [a, b];

      const cands = buildBypassCandidates(a, b, hit, margin);
      // Score directness + ensure candidate clears `hit` itself
      const valid = [];
      for (let i = 0; i < cands.length; i++) {
        const wps = cands[i].map(p => ({
          x: clamp(p.x, LOT_BOUNDS.minX, LOT_BOUNDS.maxX),
          z: clamp(p.z, LOT_BOUNDS.minZ, LOT_BOUNDS.maxZ)
        }));
        const chain = [a, ...wps, b];
        let clearsThis = true;
        for (let k = 0; k < chain.length - 1; k++) {
          if (segmentObstacleHitT(chain[k].x, chain[k].z, chain[k + 1].x, chain[k + 1].z, hit, margin * 0.96) !== null) {
            clearsThis = false;
            break;
          }
        }
        if (!clearsThis) continue;
        const inBoundsBonus = wps.every(inLotBounds) ? 0 : 25;
        let overlapPenalty = 0;
        for (let w = 0; w < wps.length; w++) {
          const clr = minPointClearance(wps[w].x, wps[w].z, obsList, margin);
          if (clr < 0) overlapPenalty += (-clr + 0.5) * 8;
        }
        valid.push({ wps, cost: polyLength(chain) + inBoundsBonus + overlapPenalty });
      }
      valid.sort((u, v) => u.cost - v.cost);

      const nextVisited = new Set(visited);
      nextVisited.add(hit);

      // Evaluate top 2 left/right bypasses recursively and keep the shortest completely clear route
      let bestRoute = null;
      let bestScore = Infinity;
      const limit = Math.min(valid.length, 3);
      for (let c = 0; c < limit; c++) {
        const wps = valid[c].wps.map(p => nudgeClearOfObstacles(p, obsList, margin));
        const nodes = [a, ...wps, b];
        const stitched = [a];
        for (let s = 0; s < nodes.length - 1; s++) {
          const sub = routeSegment(nodes[s], nodes[s + 1], depth + 1, nextVisited);
          for (let j = 1; j < sub.length; j++) stitched.push(sub[j]);
        }
        let violations = 0;
        for (let s = 0; s < stitched.length - 1; s++) {
          if (!isSegmentClear(stitched[s], stitched[s + 1], obsList, margin * 0.95)) violations++;
        }
        const score = polyLength(stitched) + violations * 200;
        if (score < bestScore) {
          bestScore = score;
          bestRoute = stitched;
          if (violations === 0 && c === 0) break;
        }
      }
      return bestRoute || [a, b];
    }

    let pts = routeSegment(start, goal, 0, new Set());

    // Collision-checked visibility shortcutting (preserves rounded circle shoulders because skipping them hits the circle!)
    const simplified = [pts[0]];
    let idx = 0;
    while (idx < pts.length - 1) {
      let nextIdx = idx + 1;
      for (let probe = pts.length - 1; probe > idx + 1; probe--) {
        if (isSegmentClear(pts[idx], pts[probe], obsList, margin)) {
          nextIdx = probe;
          break;
        }
      }
      simplified.push(pts[nextIdx]);
      idx = nextIdx;
    }

    // Gentle collision-checked corner chamfering around sharp building turns
    if (simplified.length > 2) {
      const smooth = [simplified[0]];
      for (let i = 1; i < simplified.length - 1; i++) {
        const prev = smooth[smooth.length - 1];
        const cur = simplified[i];
        const next = simplified[i + 1];
        const d1 = Math.hypot(cur.x - prev.x, cur.z - prev.z);
        const d2 = Math.hypot(next.x - cur.x, next.z - cur.z);
        if (d1 > 0.55 && d2 > 0.55) {
          const cut1 = Math.min(0.32, d1 * 0.28);
          const cut2 = Math.min(0.32, d2 * 0.28);
          const pA = { x: cur.x - ((cur.x - prev.x) / d1) * cut1, z: cur.z - ((cur.z - prev.z) / d1) * cut1 };
          const pB = { x: cur.x + ((next.x - cur.x) / d2) * cut2, z: cur.z + ((next.z - cur.z) / d2) * cut2 };
          if (isSegmentClear(prev, pA, obsList, margin * 0.98) &&
              isSegmentClear(pA, pB, obsList, margin * 0.98) &&
              isSegmentClear(pB, next, obsList, margin * 0.98)) {
            smooth.push(pA, pB);
            continue;
          }
        }
        smooth.push(cur);
      }
      smooth.push(simplified[simplified.length - 1]);
      pts = smooth;
    } else {
      pts = simplified;
    }

    return pts;
  }

  // Uniform arc-length resampling of a contoured 2D path into (samples + 1) points + segment headings.
  function sampleContourSpline(from, to, obstacles = PARAISO_DOG_OBSTACLES, margin = DOG_CLEARANCE_M, samples = 24, headingOffset = Math.PI / 2) {
    const pts = contourPath(from, to, obstacles, margin);
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
    }
    const total = cum[cum.length - 1];
    const xs = [], zs = [];
    let seg = 0;
    for (let j = 0; j <= samples; j++) {
      if (j === 0) {
        xs.push(pts[0].x);
        zs.push(pts[0].z);
        continue;
      }
      if (j === samples || total < 1e-6) {
        xs.push(pts[pts.length - 1].x);
        zs.push(pts[pts.length - 1].z);
        continue;
      }
      const targetS = (j / samples) * total;
      while (seg < cum.length - 2 && cum[seg + 1] < targetS) seg++;
      const span = Math.max(1e-6, cum[seg + 1] - cum[seg]);
      const t = clamp((targetS - cum[seg]) / span, 0, 1);
      xs.push(lerp(pts[seg].x, pts[seg + 1].x, t));
      zs.push(lerp(pts[seg].z, pts[seg + 1].z, t));
    }
    const yaws = [];
    for (let j = 0; j < samples; j++) {
      const dx = xs[j + 1] - xs[j], dz = zs[j + 1] - zs[j];
      if (Math.hypot(dx, dz) < 1e-6) {
        yaws.push(yaws.length ? yaws[yaws.length - 1] : headingOffset);
      } else {
        yaws.push(Math.atan2(dz, dx) + headingOffset);
      }
    }
    return { points: pts, xs, zs, yaws, lengthM: Math.max(total, Math.hypot(to.x - from.x, to.z - from.z)) };
  }

  function movement(kind, id) {
    if (kind === 'dog') return 'dog';
    if (kind === 'bird') return /garca|colhereiro/.test(id) ? 'walk' : 'bird';
    if (['bee', 'butterfly', 'moth', 'fly'].includes(kind)) return 'pollinator';
    if (kind === 'damselfly') return 'fly';
    if (kind === 'caterpillar') return 'crawl';
    if (kind === 'spider' && !id.includes('caranguejeira')) return 'web';
    if (kind === 'hopper' || kind === 'toad') return 'hop';
    if (id.includes('mergulhador')) return 'swim';
    if (['spider', 'beetle', 'mantis', 'stick', 'bug'].includes(kind)) return 'walk';
    return null;
  }

  // Plan once per mesh. Store plain data so a worker can transfer the plan
  // alongside the geometry. Sampled ground tracks hug paths, slopes and contour around obstacles.
  function plan(kind, id, x, y, z, seed, sites, ground, favourites, scale = 1, extraObstacles = null) {
    const mode = movement(kind, id);
    if (!mode) return null;
    const bird = mode === 'bird', flying = bird || mode === 'pollinator' || mode === 'fly';
    const home = mode === 'dog'
      ? { x, y, z, role: 'veranda', activity: 'descansando atenta na varanda', pause: 4.0 }
      : { x, y, z };
    let state = Math.floor(seed * 4294967296) >>> 0;
    function rand() {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    }
    const stops = [home];
    let dogObstacles = [];
    if (mode === 'dog') {
      const onParaisoLot = x >= 40 && x <= 118 && z >= 4 && z <= 56;
      if (onParaisoLot) {
        const extra = Array.isArray(extraObstacles)
          ? extraObstacles.filter(o => o && Math.hypot((o.cx || 0) - x, (o.cz || 0) - z) > 0.75)
          : [];
        dogObstacles = PARAISO_DOG_OBSTACLES.concat(extra);
        for (const wp of DOG_PATROL_STOPS) {
          if (Math.hypot(wp.x - x, wp.z - z) < 0.8) continue;
          const safeWp = nudgeClearOfObstacles(wp, dogObstacles, DOG_CLEARANCE_M);
          const wy = ground(safeWp.x, safeWp.z) + y - ground(x, z);
          // Living-ecosystem coupling: linger slightly longer when nearby orchard blooms or bird perches are active
          const nearLife = Array.isArray(sites) && sites.some(s => Math.hypot(s.x - safeWp.x, s.z - safeWp.z) < 4.5);
          stops.push({
            x: safeWp.x,
            y: wy,
            z: safeWp.z,
            role: wp.role,
            activity: wp.activity,
            pause: wp.pause + (nearLife ? 0.55 : 0) + rand() * 0.65,
            fast: wp.fast
          });
        }
      } else {
        if (Array.isArray(extraObstacles) && extraObstacles.length) dogObstacles = extraObstacles;
        while (stops.length < 4) {
          const a = seed * tau + stops.length * 1.85 + rand() * 0.45;
          const r = 3.2 * (0.7 + 0.3 * rand());
          const u = x + r * Math.cos(a), w = z + r * Math.sin(a);
          stops.push({
            x: u,
            y: ground(u, w) + y - ground(x, z),
            z: w,
            role: 'patrol',
            activity: 'vigiando atenta',
            pause: 1.8 + rand(),
            fast: stops.length === 2
          });
        }
      }
    } else if (flying) {
      const candidates = [];
      for (const site of sites) {
        const d = distance(home, site);
        if (d > (bird ? 9 : 7.5) || d < 0.25) continue;
        const preferred = site.type === (mode === 'pollinator' ? 'flower' : 'branch');
        if (!preferred && site.type === 'flower') continue;
        // Spread favourite sites across the local patch. Avoid sending
        // every pollinator to the same nearest flower in a busy garden.
        const crowd = favourites ? (favourites.get(site) || 0) : 0;
        candidates.push({ site, score: (preferred ? 0 : 20) + Math.min(6, crowd * 2.5) + d * (0.72 + rand() * 0.56) });
      }
      candidates.sort((a, b) => a.score - b.score);
      for (const { site } of candidates) {
        if (stops.some(p => distance(p, site) < 0.32)) continue;
        if (favourites && stops.length === 1) favourites.set(site, (favourites.get(site) || 0) + 1);
        stops.push({ ...site, y: site.y + scale * (bird ? 0.21 : 0.08) });
        if (stops.length === 3) break;
      }
    }
    // If filters hide all flowers or trees, fly a local circuit. Never
    // report pollination of an invisible flower or invent a new inventory pin.
    if (mode === 'crawl') {
      stops.push({ x: x - 0.095, y: y + 0.004, z }, { x: x + 0.09, y: y - 0.004, z });
    } else if (mode !== 'dog') {
      const radius = flying ? (bird ? 1.85 : 0.83) : mode === 'web' ? 0.27 : mode === 'hop' ? 0.56 : 0.42;
      while (stops.length < 4) {
        const a = seed * tau + stops.length * 1.9 + rand() * 0.57;
        const r = radius * (0.6 + 0.4 * rand());
        const u = x + r * Math.cos(a);
        const w = mode === 'web' ? z : z + r * Math.sin(a);
        const v = mode === 'web' ? y + r * Math.sin(a) :
          flying ? Math.max(y + 0.5 * rand(), ground(u, w) + 0.55) :
          mode === 'swim' ? y : ground(u, w) + y - ground(x, z);
        stops.push({ x: u, y: v, z: w });
      }
    }
    if (flying && stops[1].type) stops.push(stops[1]); // return to a favourite perch
    const speed = (mode === 'dog' ? 1.56 : bird ? 2.4 : flying ? 1.25 : mode === 'hop' ? 1.1 :
      mode === 'crawl' ? 0.045 : kind === 'stick' ? 0.055 : 0.23) * (mode === 'dog' ? 0.94 + rand() * 0.14 : 0.8 + rand() * 0.38);
    let duration = 0;
    const legs = stops.map((from, i) => {
      const to = stops[(i + 1) % stops.length];
      let d = distance(from, to);
      const fast = Boolean(mode === 'dog' && to.fast);
      const legSpeed = fast ? speed * 1.48 : speed;
      const heights = [];
      let xs = null, zs = null, yaws = null;
      let heading = mode === 'web' || mode === 'crawl' ? 0 :
        Math.atan2(to.z - from.z, to.x - from.x) + (kind === 'bird' ? 0 : kind === 'toad' ? -Math.PI / 2 : Math.PI / 2);
      let endHeading = heading;

      if (mode === 'dog' && dogObstacles.length) {
        const spline = sampleContourSpline(from, to, dogObstacles, DOG_CLEARANCE_M, 24, Math.PI / 2);
        xs = spline.xs;
        zs = spline.zs;
        yaws = spline.yaws;
        d = spline.lengthM;
        heading = yaws[0];
        endHeading = yaws[yaws.length - 1];
        for (let j = 0; j < xs.length; j++) {
          heights.push(ground(xs[j], zs[j]) + y - ground(x, z));
        }
      } else if (mode === 'walk' || mode === 'hop' || mode === 'dog') {
        const samples = mode === 'dog' ? 24 : 8;
        for (let j = 0; j <= samples; j++) {
          heights.push(ground(lerp(from.x, to.x, j / samples), lerp(from.z, to.z, j / samples)) + y - ground(x, z));
        }
      }

      const travel = Math.max(0.4, d / legSpeed);
      const pause = mode === 'dog' ? (from.pause || 2.2) :
        from.type ? (bird ? 3 : 1.5) + 2 * rand() : flying ? 0.25 + rand() * 0.36 : 0.7 + 2 * rand();
      const start = duration;
      duration += travel + pause;
      return { from, to, start, travel, pause, heading, endHeading, xs, zs, yaws, heights, fast, bend: (rand() - 0.5) * Math.min(d, 1.25) };
    });
    return { mode, kind, scale, seed, home, legs, duration, flying, cycle: 0, elapsed: 0, leg: 0, pollen: null, deposited: false, visits: 0 };
  }

  // One small mutable pose per animal. No geometry allocation, path search
  // or terrain sampling on the animation thread.
  function advance(a, dt) {
    a.elapsed += dt;
    let leg = a.legs[a.leg];
    while (a.elapsed >= leg.start + leg.travel + leg.pause) {
      if (leg.to.type === 'flower' && a.mode === 'pollinator') {
        a.deposited = !!a.pollen && a.pollen !== leg.to;
        if (a.deposited) a.visits++;
        a.pollen = leg.to;
      }
      a.leg = (a.leg + 1) % a.legs.length;
      if (!a.leg) {
        a.elapsed -= a.duration;
        a.cycle++;
      }
      leg = a.legs[a.leg];
    }
    const { from, to, heights } = leg;
    const time = a.elapsed - leg.start;
    const t = Math.max(0, (time - leg.pause) / leg.travel);
    const u = ease(t), arc = 4 * u * (1 - u);
    const prev = a.legs[(a.leg + a.legs.length - 1) % a.legs.length];
    const prevEnd = prev.endHeading !== undefined ? prev.endHeading : prev.heading;
    const turnDuringPause = angleLerp(prevEnd, leg.heading, ease(Math.min(1, time / leg.pause)));

    if (leg.xs && leg.zs && leg.xs.length > 1) {
      if (t <= 0) {
        a.x = leg.xs[0];
        a.z = leg.zs[0];
        a.y = heights.length ? heights[0] : from.y;
        a.yaw = turnDuringPause;
      } else {
        const nSeg = leg.xs.length - 1;
        const pos = u * nSeg;
        const k = Math.min(nSeg - 1, Math.floor(pos));
        const frac = pos - k;
        a.x = lerp(leg.xs[k], leg.xs[k + 1], frac);
        a.z = lerp(leg.zs[k], leg.zs[k + 1], frac);
        a.y = heights.length ? lerp(heights[k], heights[k + 1], frac) : lerp(from.y, to.y, u);
        if (leg.yaws && leg.yaws.length) {
          const kNext = Math.min(leg.yaws.length - 1, k + 1);
          a.yaw = angleLerp(leg.yaws[k], leg.yaws[kNext], frac);
        } else {
          a.yaw = turnDuringPause;
        }
      }
    } else {
      a.yaw = turnDuringPause;
      a.x = lerp(from.x, to.x, u);
      a.z = lerp(from.z, to.z, u);
      a.y = lerp(from.y, to.y, u);
      if (heights.length) {
        const nSeg = heights.length - 1;
        const k = Math.min(nSeg - 1, Math.floor(u * nSeg));
        a.y = lerp(heights[k], heights[k + 1], u * nSeg - k);
      }
    }
    // A turn in open air is a hover, not a folded-wing landing.
    const airborne = a.flying && !from.type;
    const peakEffort = a.mode === 'dog' ? (leg.fast ? 1.0 : 0.72) : 1.0;
    a.effort = Math.max(airborne ? 0.78 * (1 - u) : 0, Math.min(peakEffort, arc * 4 * peakEffort));
    const phase = a.seed * tau + a.cycle * 2.4 + time * (a.mode === 'bird' ? 15 : 9);
    if (a.flying) {
      const side = arc * (leg.bend * Math.cos(a.cycle * 2.4) + 0.06 * Math.sin(phase * 0.63));
      a.x += side * Math.sin(leg.heading);
      a.z -= side * Math.cos(leg.heading);
      a.y += arc * ((a.mode === 'bird' ? 0.84 : 0.36) + 0.086 * Math.sin(phase));
    } else if (a.mode === 'hop') a.y += arc * 0.23;
    else if (a.mode === 'swim') a.y += arc * 0.035 * Math.sin(phase);
    if (a.mode === 'dog') {
      a.activity = t > 0 ? (leg.fast ? 'pastoreando alegre' : 'troteando pelo lote') : (from.activity || 'vigiando atenta');
    } else if (airborne || (t > 0 && a.flying)) a.activity = 'em voo';
    else if (t > 0) a.activity = a.mode === 'hop' ? 'saltando' : a.mode === 'swim' ? 'nadando' : 'andando';
    else if (from.type === 'flower') a.activity = a.deposited ? 'polinizando' : 'na flor';
    else a.activity = from.type === 'branch' ? 'no galho' : 'em repouso';
    return a;
  }

  return {
    DOG_CLEARANCE_M,
    PARAISO_DOG_OBSTACLES,
    pointObstacleClearance,
    minPointClearance,
    nudgeClearOfObstacles,
    contourPath,
    sampleContourSpline,
    movement,
    plan,
    advance
  };
});
