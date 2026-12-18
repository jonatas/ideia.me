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

  function movement(kind, id) {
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
  function plan(kind, id, x, y, z, seed, sites, ground, favourites) {
    const mode = movement(kind, id);
    if (!mode) return null;
    const bird = mode === 'bird', flying = bird || mode === 'pollinator' || mode === 'fly';
    const home = { x, y, z };
    let state = Math.floor(seed * 4294967296) >>> 0;
    function rand() {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    }
    const stops = [home];
    if (flying) {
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
        stops.push({ ...site, y: site.y + (bird ? 0.21 : kind === 'butterfly' || kind === 'moth' ? 0.055 : 0.08) });
        if (stops.length === 3) break;
      }
    }
    // If filters hide all flowers or trees, fly a local circuit. Never
    // report pollination of an invisible flower or invent a new inventory pin.
    if (mode === 'crawl') {
      stops.push({ x: x - 0.095, y: y + 0.004, z }, { x: x + 0.09, y: y - 0.004, z });
    } else {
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
    const speed = (bird ? 2.4 : flying ? 1.25 : mode === 'hop' ? 1.1 :
      mode === 'crawl' ? 0.045 : kind === 'stick' ? 0.055 : 0.23) * (0.8 + rand() * 0.38);
    let duration = 0;
    const legs = stops.map((from, i) => {
      const to = stops[(i + 1) % stops.length];
      const d = distance(from, to);
      const travel = Math.max(0.4, d / speed);
      const pause = from.type ? (bird ? 3 : 1.5) + 2 * rand() : flying ? 0.25 + rand() * 0.36 : 0.7 + 2 * rand();
      const start = duration;
      duration += travel + pause;
      const heights = [];
      if (mode === 'walk' || mode === 'hop') {
        for (let j = 0; j <= 8; j++) {
          heights.push(ground(lerp(from.x, to.x, j / 8), lerp(from.z, to.z, j / 8)) + y - ground(x, z));
        }
      }
      const heading = mode === 'web' || mode === 'crawl' ? 0 :
        Math.atan2(to.z - from.z, to.x - from.x) + (kind === 'bird' ? 0 : kind === 'toad' ? -Math.PI / 2 : Math.PI / 2);
      return { from, to, start, travel, pause, heading, heights, bend: (rand() - 0.5) * Math.min(d, 1.25) };
    });
    return { mode, kind, seed, home, legs, duration, flying, cycle: 0, elapsed: 0, leg: 0, pollen: null, deposited: false, visits: 0 };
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
      const k = Math.min(7, Math.floor(u * 8));
      a.y = lerp(heights[k], heights[k + 1], u * 8 - k);
    }
    // A turn in open air is a hover, not a folded-wing landing.
    const airborne = a.flying && !from.type;
    a.effort = Math.max(airborne ? 0.78 * (1 - u) : 0, Math.min(1, arc * 4));
    const phase = a.seed * tau + a.cycle * 2.4 + time * (a.mode === 'bird' ? 15 : 9);
    if (a.flying) {
      const side = arc * (leg.bend * Math.cos(a.cycle * 2.4) + 0.06 * Math.sin(phase * 0.63));
      a.x += side * Math.sin(leg.heading);
      a.z -= side * Math.cos(leg.heading);
      a.y += arc * ((a.mode === 'bird' ? 0.84 : 0.36) + 0.086 * Math.sin(phase));
    } else if (a.mode === 'hop') a.y += arc * 0.23;
    else if (a.mode === 'swim') a.y += arc * 0.035 * Math.sin(phase);
    if (airborne || (t > 0 && a.flying)) a.activity = 'em voo';
    else if (t > 0) a.activity = a.mode === 'hop' ? 'saltando' : a.mode === 'swim' ? 'nadando' : 'andando';
    else if (from.type === 'flower') a.activity = a.deposited ? 'polinizando' : 'na flor';
    else a.activity = from.type === 'branch' ? 'no galho' : 'em repouso';
    return a;
  }

  return { movement, plan, advance };
});
