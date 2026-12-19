/* Local, illustrative foraging routes. The photographed observation is home.
 * The clock advances only while the diorama is visible and motion is enabled. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LoteWildlife = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const tau = Math.PI * 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);

  // Obstacle-free Paraíso patrol & companion circuit for Maya (3-year-old Border Collie),
  // connecting her Casinha West Veranda scan home with the Campfire, Ateliê, Orchard,
  // Casa A-Frame courtyard, her blue-roofed Doghouse water bowl, Dome path and Stone Pond walk.
  const DOG_PATROL_STOPS = [
    { x: 72.10, z: 14.55, role: 'sniff', activity: 'farejando a fogueira', pause: 2.1, fast: false },
    { x: 68.35, z: 13.45, role: 'companion', activity: 'acompanhando no ateliê', pause: 3.6, fast: false },
    { x: 75.80, z: 18.40, role: 'herding', activity: 'observando o pomar', pause: 1.8, fast: true },
    { x: 85.30, z: 27.50, role: 'patrol', activity: 'vigiando a trilha', pause: 1.5, fast: false },
    { x: 95.10, z: 32.15, role: 'companion', activity: 'aguardando na casa', pause: 3.1, fast: false },
    { x: 97.60, z: 30.85, role: 'water', activity: 'bebendo água na casinha', pause: 2.9, fast: false },
    { x: 96.35, z: 19.15, role: 'herding', activity: 'rondando o domo', pause: 1.7, fast: true },
    { x: 93.80, z: 13.45, role: 'sniff', activity: 'observando o lago', pause: 2.4, fast: false },
    { x: 83.40, z: 13.85, role: 'patrol', activity: 'farejando o pomar norte', pause: 1.5, fast: false }
  ];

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
  // alongside the geometry. Sampled ground tracks hug paths and slopes.
  function plan(kind, id, x, y, z, seed, sites, ground, favourites, scale = 1) {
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
    if (mode === 'dog') {
      const onParaisoLot = x >= 40 && x <= 118 && z >= 4 && z <= 56;
      if (onParaisoLot) {
        for (const wp of DOG_PATROL_STOPS) {
          if (Math.hypot(wp.x - x, wp.z - z) < 0.8) continue;
          const wy = ground(wp.x, wp.z) + y - ground(x, z);
          // Living-ecosystem coupling: linger slightly longer when nearby orchard blooms or bird perches are active
          const nearLife = Array.isArray(sites) && sites.some(s => Math.hypot(s.x - wp.x, s.z - wp.z) < 4.5);
          stops.push({
            x: wp.x,
            y: wy,
            z: wp.z,
            role: wp.role,
            activity: wp.activity,
            pause: wp.pause + (nearLife ? 0.55 : 0) + rand() * 0.65,
            fast: wp.fast
          });
        }
      } else {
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
      const d = distance(from, to);
      const fast = Boolean(mode === 'dog' && to.fast);
      const legSpeed = fast ? speed * 1.48 : speed;
      const travel = Math.max(0.4, d / legSpeed);
      const pause = mode === 'dog' ? (from.pause || 2.2) :
        from.type ? (bird ? 3 : 1.5) + 2 * rand() : flying ? 0.25 + rand() * 0.36 : 0.7 + 2 * rand();
      const start = duration;
      duration += travel + pause;
      const heights = [];
      if (mode === 'walk' || mode === 'hop' || mode === 'dog') {
        const samples = mode === 'dog' ? 24 : 8;
        for (let j = 0; j <= samples; j++) {
          heights.push(ground(lerp(from.x, to.x, j / samples), lerp(from.z, to.z, j / samples)) + y - ground(x, z));
        }
      }
      const heading = mode === 'web' || mode === 'crawl' ? 0 :
        Math.atan2(to.z - from.z, to.x - from.x) + (kind === 'bird' ? 0 : kind === 'toad' ? -Math.PI / 2 : Math.PI / 2);
      return { from, to, start, travel, pause, heading, heights, fast, bend: (rand() - 0.5) * Math.min(d, 1.25) };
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
    const delta = leg.heading - prev.heading;
    a.yaw = prev.heading + Math.atan2(Math.sin(delta), Math.cos(delta)) * ease(Math.min(1, time / leg.pause));
    a.x = lerp(from.x, to.x, u);
    a.z = lerp(from.z, to.z, u);
    a.y = lerp(from.y, to.y, u);
    if (heights.length) {
      const nSeg = heights.length - 1;
      const k = Math.min(nSeg - 1, Math.floor(u * nSeg));
      a.y = lerp(heights[k], heights[k + 1], u * nSeg - k);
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

  return { movement, plan, advance };
});
