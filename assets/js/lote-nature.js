/* Procedural botanical and wildlife materials for Paraíso. One local texture,
 * generated once per WebGL context. No network requests or photo decoding. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LoteNature = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Nominal blade length in cm and width/length ratio. The atlas represents
  // roughly a metre of foliage. Juvenile and large crowns use different spans.
  const leaves = {
    pitanga: { cm: 4.5, width: 0.48, paired: true, shades: ['#213f1e','#3c6229','#699039','#9db94c'], flush: '#be5230' },
    citrus:  { cm: 8, width: 0.50, shades: ['#1c381c','#2f5525','#517c2f','#83aa3d'], flush: '#b5d048' },
    mango:   { cm: 17, width: 0.22, shades: ['#1e3c23','#375d28','#5b8039','#85a44e'], flush: '#b45736' },
    myrtle:  { cm: 6, width: 0.44, paired: true, shades: ['#203b21','#355a2e','#5d813f','#91ae5c'], flush: '#b5613e' },
    guava:   { cm: 11, width: 0.52, paired: true, shades: ['#395626','#5b7837','#84a04b','#a7bf60'], flush: '#c7bf50' },
    peach:   { cm: 10, width: 0.26, shades: ['#2e4f24','#4d7430','#729a40','#9fbc55'], flush: '#c3c560' },
    pinnate: { cm: 9, width: 0.42, paired: true, shades: ['#26461b','#416625','#6c9037','#9bba51'], flush: '#cdb54c' },
    broad:   { cm: 12, width: 0.51, shades: ['#1f3f25','#375c2d','#5e843a','#90ae53'], flush: '#b7bf62' },
    araucaria: { cm: 6, width: 0.17, paired: true, shades: ['#153d2e','#265635','#47753c','#749946'], flush: '#9ebe56' },
    cypress: { cm: 4, width: 0.24, paired: true, shades: ['#153b2f','#245237','#386e46','#588050'], flush: '#8fb772' }
  };
  const types = Object.keys(leaves);

  function leafType(arch) {
    if (arch.leafType) return arch.leafType;
    if (arch.subType === 'cupressus') return 'cypress';
    if (arch.subType === 'araucaria') return 'araucaria';
    if (arch.archetype === 'citrus-upright') return 'citrus';
    if (arch.subType === 'mango' || arch.archetype === 'theobroma-jorquette') return 'mango';
    if (arch.subType === 'guava') return 'guava';
    if (arch.subType === 'peach') return 'peach';
    if (arch.archetype === 'myrtaceae-mottled' && arch.subType !== 'caneleira-tall') return 'myrtle';
    if (arch.archetype === 'pinnate-umbrella-forest' && !arch.centralLeader && arch.subType !== 'emergent-bole') return 'pinnate';
    return 'broad';
  }

  function randomStream(seed) {
    return function () {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function stroke(ctx, color, width, x, y, u, v) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  }

  function blade(ctx, spec, x, y, angle, length, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const w = spec.width * length * 0.68;
    const l = length;
    // Different highlights on the two sides of the central fold.
    const shade = ctx.createLinearGradient(0, -w, 0, w);
    shade.addColorStop(0, '#ffffff36');
    shade.addColorStop(0.48, '#ffffff08');
    shade.addColorStop(0.51, '#09251350');
    shade.addColorStop(1, '#09251308');
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(l * 0.21, -w, l * 0.68, -w, l, -w * 0.12);
    ctx.bezierCurveTo(l * 0.72, w * 0.76, l * 0.24, w * 1.22, 0, 0);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.strokeStyle = '#102d193d';
    ctx.lineWidth = 0.75;
    ctx.stroke();
    stroke(ctx, '#e7ed9b80', 0.9, 0, 0, l * 0.92, -w * 0.09);
    const guava = spec === leaves.guava;
    const veins = guava ? 10 : 5;
    for (let i = 1; i <= veins; i++) {
      const u = i * l * 0.76 / (veins + 1);
      for (const side of [-1, 1]) stroke(ctx, guava ? '#edea9899' : '#e0e5ac40', guava ? 1 : 0.6,
        u, 0, u + l * 0.14, w * 0.55 * side);
    }
    ctx.restore();
  }

  // Fan of woody shoots. Opposite leaves share a node, alternate ones are staggered.
  function paintShoot(ctx, spec, index) {
    const rand = randomStream(713 + index);
    const length = spec.cm * 5.95;
    const needle = spec === leaves.araucaria || spec === leaves.cypress;
    const count = needle ? 23 : Math.round(6 + 35 / spec.cm);
    const shoots = [];
    for (let i = 0; i < count; i++) {
      const a = (i / (count - 1) - 0.5) * 2.9;
      const x = 256 + Math.sin(a) * (242 - length * 0.85) * (0.78 + rand() * 0.22);
      const y = 25 + length * 0.55 + 190 * (1 - Math.cos(a)) + rand() * 56;
      const ox = 256 + (x - 256) * 0.18, oy = 320 + rand() * 105;
      stroke(ctx, '#715436', 4, 256, 510, ox, oy);
      stroke(ctx, '#897442', 2, ox, oy, x, y);
      shoots.push({x, y, ox, oy});
    }
    for (const {x, y, ox, oy} of shoots) {
      const angle = Math.atan2(y - oy, x - ox);
      const nodes = Math.ceil(Math.hypot(x - ox, y - oy) / (length * (needle ? 0.28 : spec.paired ? 0.63 : 0.39)));
      const copper = rand() < 0.26;
      const sunBias = (rand() - 0.35) * 0.65;
      for (let i = 0; i <= nodes; i++) {
        const t = i / nodes;
        const size = length * (0.8 + rand() * 0.34) * (1 - 0.26 * t);
        for (const side of [-1, 1]) {
          if (!spec.paired && side !== (i % 2 ? 1 : -1)) continue;
          const isFlushTip = copper && (i === nodes || (!needle && nodes >= 3 && i === nodes - 1 && rand() < 0.45));
          const shadeIdx = Math.max(0, Math.min(3, Math.floor(rand() * 2.8 + t * 1.35 + sunBias)));
          const color = isFlushTip ? spec.flush : spec.shades[shadeIdx];
          blade(ctx, spec, ox + (x - ox) * t, oy + (y - oy) * t, angle + side * (0.65 + rand() * 0.68), size, color);
        }
      }
    }
  }

  // Wing palettes and distinguishing marks from images/lote/biodiversidade.
  const wings = {
    'borboleta-prateada-maracuja': ['#ffad1c','#bc4920','#241816','#ffda68'],
    'borboleta-estaladeira': ['#665d50','#253345','#18171c','#eef7ec'],
    'borboleta-azul-relampago': ['#32b9fd','#473227','#312422','#eef5df'],
    'borboleta-vanessa-do-sul': ['#805747','#ee947d','#342531','#fff1de'],
    'borboleta-pixixica': ['#151522','#252031','#11121c','#ff8d0e'],
    'mariposa-imperial': ['#b07426','#e1b62e','#69361e','#fff5c5'],
    'mariposa-rei-citheronia': ['#5d3720','#997846','#482e21','#ffe09c'],
    'mariposa-geometra-domo': ['#c9c9bf','#eeefeb','#403d3d','#959187'],
    'mariposa-cauda-curta-branca': ['#d6d5bb','#fafbee','#938d7c','#a2ac9c'],
    'mariposa-listrada-riacho': ['#f8e5af','#584437','#3a3129','#ffdb4d'],
    'mariposa-floco-algodao': ['#fef8de','#dfddd8','#938378','#fff7db'],
    'mariposa-espelho-rothschildia': ['#946633','#442820','#281913','#fff1d3'],
    'mariposa-folha-seca-domo': ['#855736','#ae7749','#533621','#825439'],
    'mariposa-onca-pantherodes': ['#ffd953','#f5bb19','#59412e','#bc9146'],
    'mariposa-leopardo-hypercompe': ['#fffcdf','#d7d4bd','#403d37','#efedd9'],
    'borboleta-oitenta-diaethria': ['#d61f2c','#f7f5ee','#17161a','#17161a'],
    'mariposa-casca-rendada-geometridae': ['#9b947f','#cfc9b4','#353129','#6e6755'],
    'mariposa-cauda-andorinha-sematura': ['#4c433a','#685c4f','#241f1b','#efe7d1'],
    'mariposa-arlequim-idalus': ['#faf8f2','#e8be36','#2b2625','#d92b2b'],
    'mariposa-cinza-crista-lasiocampidae': ['#77756f','#b4b2aa','#45433e','#e3e1d8']
  };
  const wingNames = Object.keys(wings);
  const extraWingTiles = [52, 53, 60, 61, 63];
  function wingTile(i) {
    return i < 16 ? 32 + i : extraWingTiles[i - 16];
  }

  function spot(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
  }

  function paintWing(ctx, id) {
    const [root, field, edge, accent] = wings[id];
    const moth = id.startsWith('mariposa');
    const gradient = ctx.createLinearGradient(0, 0, 205, 0);
    gradient.addColorStop(0, root);
    gradient.addColorStop(0.55, field);
    gradient.addColorStop(1, edge);
    // The wing root is at the left. Draw the hindwing behind the forewing.
    for (const hind of [true, false]) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(3, 117);
      if (hind) {
        ctx.bezierCurveTo(57, 86, 174, 85, 166, 165);
        ctx.bezierCurveTo(151, 226, 91, 254, 54, 225);
        ctx.quadraticCurveTo(25, 219, 3, 142);
      } else {
        ctx.bezierCurveTo(78, 70, 202, -2, 244, 16);
        ctx.bezierCurveTo(252, moth ? 113 : 70, 220, 141, 168, 143);
        ctx.quadraticCurveTo(102, 170, 3, 137);
      }
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.clip();
      for (let i = 0; i < 8; i++) {
        const a = (hind ? 0.27 : -0.48) + i * (hind ? 0.15 : 0.086);
        const dx = Math.cos(a), dy = Math.sin(a);
        const r = hind ? 121 : 198;
        stroke(ctx, edge + 'bc', moth ? 1.5 : 3, 3, 125, 3 + dx * 255, 125 + dy * 255);
        let x = 3 + dx * r, y = 125 + dy * r;
        if (id.includes('pixixica')) {
          if (hind || i < 2) spot(ctx, x, y, 11, accent);
          if (!hind) spot(ctx, 64, 106, 6, '#e71922');
        } else if (id.includes('relampago')) {
          if (!hind) spot(ctx, 121 + i * 2, 63 + i * 10, 7, accent);
        } else if (id.includes('espelho')) {
          ctx.fillStyle = accent;
          ctx.beginPath(); ctx.moveTo(40, 124); ctx.lineTo(x * 0.74, y); ctx.lineTo(x * 0.57, y - 23); ctx.fill();
          break;
        } else if (id.includes('oitenta')) {
          if (hind && i === 3) {
            for (const [cx, cy] of [[86, 152], [116, 174]]) {
              spot(ctx, cx, cy, 18, edge); spot(ctx, cx, cy, 13, '#f7f5ee');
              spot(ctx, cx - 4, cy - 3, 4.5, edge); spot(ctx, cx + 5, cy + 4, 4.5, edge);
            }
            ctx.strokeStyle = edge; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(98, 162, 34, -0.7, 2.3); ctx.stroke();
          } else if (!hind && i === 2) {
            stroke(ctx, edge, 12, 86, 20, 198, 118);
            stroke(ctx, '#f7f5ee', 7, 118, 12, 222, 98);
          }
        } else if (id.includes('sematura')) {
          if (i === 2) {
            stroke(ctx, accent, 8, hind ? 46 : 74, hind ? 98 : 34, hind ? 132 : 172, hind ? 222 : 142);
            stroke(ctx, accent, 4, hind ? 64 : 104, hind ? 95 : 24, hind ? 150 : 196, hind ? 208 : 134);
            if (hind) {
              spot(ctx, 118, 212, 13, '#e59838'); spot(ctx, 118, 212, 9, '#161414'); spot(ctx, 115, 209, 3, accent);
            }
          }
        } else if (id.includes('idalus')) {
          if (i === 2) {
            spot(ctx, 34, 122, 20, accent);
            stroke(ctx, '#faf8f2', 14, 52, 84, 145, 168);
          }
          if (!hind && i % 2 === 0) spot(ctx, x * 0.78, y * 0.85, 7, edge);
        } else if (id.includes('casca-rendada') || id.includes('cinza-crista')) {
          for (let j = 1; j <= 3; j++) {
            stroke(ctx, j === 2 ? accent : edge + '99', j === 2 ? 4 : 2.5,
              42 * j, hind ? 92 : 34, 34 * j + (hind ? 24 : 52), hind ? 228 : 144);
          }
        } else if (id.includes('leopardo') || id.includes('onca')) {
          for (let j = 1; j < 4; j++) {
            const u = x * j / 3, v = 125 + (y - 125) * j / 3;
            spot(ctx, u, v, 7, edge); spot(ctx, u, v, 4, accent);
          }
        } else if (!moth || i % 3 === 0) {
          const eye = hind && id.includes('vanessa') && i % 2 === 0;
          spot(ctx, x, y, eye ? 14 : 7, accent);
          if (eye) { spot(ctx, x, y, 11, edge); spot(ctx, x - 3, y - 3, 4, '#83becd'); }
        }
      }
      ctx.restore();
    }
  }

  // Top two rows for broadleaf shoots, third for wings, last for conifers and flowers.
  function foliageTile(type) {
    const i = types.indexOf(type);
    return i < 8 ? i : i + 4;
  }

  function createAtlas(mobile) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = mobile ? 1024 : 2048;
    const ctx = canvas.getContext('2d');
    if (mobile) ctx.scale(0.5, 0.5);
    types.forEach(name => {
      const i = foliageTile(name);
      ctx.save();
      ctx.translate((i % 4) * 512, Math.floor(i / 4) * 512);
      ctx.beginPath(); ctx.rect(3, 3, 506, 506); ctx.clip();
      paintShoot(ctx, leaves[name], i);
      ctx.restore();
    });
    wingNames.forEach((id, i) => {
      const tile = wingTile(i);
      ctx.save();
      ctx.translate((tile % 8) * 256, Math.floor(tile / 8) * 256);
      paintWing(ctx, id);
      ctx.restore();
    });
    // Small, light-catching clusters at the tips of fruiting branches.
    for (const tile of [54, 55, 62]) {
      const petals = tile === 62 ? 4 : 5;
      ctx.save();
      ctx.translate((tile % 8) * 256, Math.floor(tile / 8) * 256);
      ctx.scale(0.5, 0.5);
      for (const [u, v, r] of [[170, 168, 85], [366, 178, 68], [278, 342, 88]]) {
        for (let i = 0; i < petals; i++) {
          const a = i * Math.PI * 2 / petals + v;
          spot(ctx, u + Math.cos(a) * r * 0.68, v + Math.sin(a) * r * 0.68, r * 0.51,
            tile === 55 ? '#ffc1d3' : '#fff9df');
        }
        spot(ctx, u, v, r * 0.31, '#edb23d');
      }
      ctx.restore();
    }
    return canvas;
  }

  function addBlossom(mb, [x, y, z], angle, radius, arch) {
    const tile = arch.leafType === 'pitanga' ? 62 : arch.archetype === 'prunus-vase' ? 55 : 54;
    const corner = (s, t) => [x + radius * (s * Math.cos(angle) - 0.42 * t * Math.sin(angle)),
      y + radius * t, z + radius * (s * Math.sin(angle) + 0.42 * t * Math.cos(angle))];
    mb.addNatureQuad(corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1),
      tile % 8, Math.floor(tile / 8), 8, 1, 0);
  }

  function addSprays(mb, type, center, radii, yaw, seed, tint, pitch) {
    const tile = foliageTile(type);
    const rand = randomStream(1 + Math.floor(seed * 65536));
    const [rx, ry, rz] = radii;
    const count = Math.max(...radii) < 0.22 ? (mb.mobile ? 4 : 6) : (mb.mobile ? 7 : 10);
    for (let i = 0; i < count; i++) {
      // Diverge from a common branch tip in three dimensions, including downward shoots.
      const a = yaw + i * 2.399963 + rand() * 0.35;
      const rise = Math.min(0.98, Math.max(-0.98, (i + 0.5) / count * 1.88 - 0.85 + pitch));
      const horizontal = Math.sqrt(1 - rise * rise);
      const dx = Math.cos(a), dz = Math.sin(a);
      const roll = (rand() - 0.5) * 2.6;
      const breadth = 0.65 + rand() * 0.25;
      const lateral = [-dz * Math.cos(roll) - dx * rise * Math.sin(roll),
        horizontal * Math.sin(roll), dx * Math.cos(roll) - dz * rise * Math.sin(roll)];
      const axis = [dx * horizontal, rise, dz * horizontal];
      const reach = 0.91 + rand() * 0.26;
      const corner = (end, side) => center.map((v, k) =>
        v + radii[k] * (axis[k] * (end ? reach : -0.12) + side * lateral[k] * breadth));
      mb.addNatureQuad(corner(false, -1), corner(false, 1), corner(true, 1), corner(true, -1),
        tile % 4, Math.floor(tile / 4), 4, 0.74 + 0.14 * rise + rand() * 0.17, tint);
    }
  }

  // Organisms are enlarged field markers. Coordinates and photo targets stay
  // at the observation, even if the associated plant has since been moved.
  const dark = [0.14, 0.105, 0.085, 1], cream = [0.94, 0.89, 0.72, 1];
  const green = [0.40, 0.62, 0.16, 1], amber = [0.98, 0.63, 0.10, 1];

  function kindOf(bio) {
    const id = bio.id || '';
    if (bio.grupo_id === 'fauna') {
      if (/maya|cachorr|collie|canis/.test(id)) return 'dog';
      if (id.includes('sapo')) return 'toad';
      return /sabia|coleirinho|tucano|colhereiro|garca|pavo|azulao/.test(id) ? 'bird' : null;
    }
    if (bio.grupo_id === 'fungos') return /orelha|prateleira|ganoderma|poliporo|pleurotus|shimeji/.test(id) ? 'shelf' : 'mushroom';
    if (bio.grupo_id !== 'insetos') return null;
    if (/^borboleta/.test(id)) return 'butterfly';
    if (/^mariposa/.test(id)) return 'moth';
    if (/^(lagarta|taturana)/.test(id)) return 'caterpillar';
    if (/^aranha/.test(id)) return 'spider';
    if (/^(donzelinha|lacraia-dagua)/.test(id)) return 'damselfly';
    if (/^mamangava/.test(id)) return 'bee';
    if (/^mosca/.test(id)) return 'fly';
    if (/^bicho-pau/.test(id)) return 'stick';
    if (/^louva/.test(id)) return 'mantis';
    if (/^(gafanhoto|esperanca)/.test(id)) return 'hopper';
    if (/^(percevejo|tesourinha)/.test(id)) return 'bug';
    return /^besouro/.test(id) ? 'beetle' : null;
  }

  // Approximate metres for the photographed head (whole spike for tiny florets)
  // and its centre relative to the root. Unlinked orchard records keep a twig.
  const flowerProfiles = {
    'girassol-aframe': [0.21, 0, 1.29, 0.02],
    'florada-ameixeira': [0.032, 0, 0.39, 0],
    'flor-pessegueiro': [0.038, 0, 0.39, 0],
    'flor-pereira': [0.034, 0, 0.39, 0],
    'flor-maracuja': [0.084, 0, 0.46, 0],
    'flor-jasmim-poeta': [0.026, 0, 0.36, 0],
    'flor-jurubeba': [0.028, 0, 0.36, 0],
    'bromelia-aechmea-rubra': [0.18, 0, 0.16, 0],
    'bromelia-caraguata': [0.19, 0, 0.38, 0],
    'acucena-amarilis': [0.14, 0, 0.46, 0.065],
    'gladiolo-amarelo': [0.075, 0, 0.64, 0.043],
    'cravina-jardim': [0.04, 0, 0.22, 0],
    'amor-perfeito': [0.043, 0, 0.16, 0],
    'flor-estrela-orbea': [0.065, 0, 0.04, 0],
    'moreia-bicolor': [0.063, 0, 0.46, 0],
    'mirra-falso-incenso': [0.14, 0, 0.68, 0],
    'flor-mamoeiro': [0.05, 0, 1.68, 0.069],
    'cacho-floral-ameixeira': [0.033, 0, 0.39, 0],
    'lirio-hemerocalis-dourado': [0.114, 0, 0.49, 0.042],
    'onze-horas-magenta': [0.034, 0, 0.113, 0],
    'flor-romazeira': [0.047, 0, 1.12, 0.17],
    'bromelia-roseta-rosa': [0.105, 0, 0.255, 0],
    'flor-coleus-coracao-magoado': [0.11, 0, 0.395, 0]
  };

  function flowerSite(id, attached) {
    if (attached) return [0, 0, 0];
    return flowerProfiles[id] ? flowerProfiles[id].slice(1) : [0, 0.22, 0];
  }

  function flowerDiameter(id) {
    return flowerProfiles[id] ? flowerProfiles[id][0] : 0.04;
  }

  function addFlower(mb, x, y, z, id, attach) {
    // Keep the focal bloom, its photo comparison and the pollinator on one site.
    const attached = Boolean(attach && attach.attached);
    const yaw = attach && Number.isFinite(attach.angle) ? attach.angle : 0;
    const [dx, dy, dz] = flowerSite(id, attached);
    const root = [x, y, z], head = [x + dx, y + dy, z + dz];
    const radius = flowerDiameter(id) / 2;
    const tau = Math.PI * 2;
    const stem = [0.21, 0.45, 0.11, 1], blade = [0.12, 0.33, 0.085, 1];
    const white = [0.99, 0.965, 0.915, 1], pink = [0.99, 0.65, 0.72, 1];
    const yellow = [1, 0.77, 0.065, 1], scarlet = [0.83, 0.058, 0.035, 1];
    const wine = [0.25, 0.035, 0.075, 1], magenta = [0.91, 0.035, 0.36, 1];
    const lilac = [0.67, 0.55, 0.91, 1], twig = [0.33, 0.21, 0.12, 1];
    const offset = (p, u, v, w) => [p[0] + u, p[1] + v, p[2] + w];
    const around = (p, a, d, h) => offset(p, d * Math.cos(a), h, d * Math.sin(a));
    const rod = (a, b, r, color = stem) => mb.addBranch(a, b, r, r * 0.63, 3, color);
    const oval = (p, r, h, color) => mb.addOrganicOval(...p, r, h, r, color);
    const tri = (a, b, c, color) => mb.addTri(a, b, c, color, 0);

    // One local polar frame for the petals, coloured throat, anthers and disk.
    // A tilted flower must keep all its parts on the same axis.
    function frame(origin, scale, tilt = 0, azimuth = 0) {
      const ct = Math.cos(tilt), st = Math.sin(tilt);
      const ca = Math.cos(azimuth), sa = Math.sin(azimuth);
      return (a, d, h, across = 0) => {
        const u = d * Math.cos(a) - across * Math.sin(a);
        const v = d * Math.sin(a) + across * Math.cos(a);
        const w = v * ct + h * st;
        return offset(origin, scale * (u * ca + w * sa), scale * (h * ct - v * st), scale * (w * ca - u * sa));
      };
    }

    // A folded midrib, lifted shoulders and a recurved or pointed tip.
    function petal(p, a, width, color, { throat = color, rise = 0.21, curl = 0.12, tip = 0.65, start = 0 } = {}) {
      const base = p(a, start, 0);
      const left = p(a, 0.55, rise * 0.55, -width), right = p(a, 0.55, rise * 0.55, width);
      const mid = p(a, 0.56, rise * 0.55 - 0.065);
      const lobeL = p(a, 0.87, rise, -width * tip), lobeR = p(a, 0.87, rise, width * tip);
      const fold = p(a, 0.88, rise - 0.05), end = p(a, 1, rise - curl);
      tri(base, mid, left, throat);
      tri(base, right, mid, throat);
      tri(left, mid, fold, color);
      tri(left, fold, lobeL, color);
      tri(mid, right, lobeR, color);
      tri(mid, lobeR, fold, color);
      tri(lobeL, fold, end, color);
      tri(fold, lobeR, end, color);
    }

    function leavesAt(origin, count, reach, height, width, bend, color = blade) {
      for (let i = 0; i < count; i++) {
        const length = reach * (1 - 0.08 * (i % 3));
        const rise = height * (1 - 0.09 * (i % 4)) / length;
        petal(frame(origin, length), i * 2.4, width / length, i % 3 ? color : stem,
          { rise, curl: bend / length, tip: 0.36 });
      }
    }

    function disk(p, r, height, color, n = 10) {
      const center = p(0, 0, height);
      for (let i = 0; i < n; i++) {
        tri(center, p(tau * (i + 1) / n, r, height * 0.5), p(tau * i / n, r, height * 0.5), color);
      }
    }

    function stamens(p, count, length, pigment) {
      for (let i = 0; i < count; i++) {
        const a = i * tau / count, r = 0.29 + 0.06 * (i % 2);
        const tip = p(a, r, length * (i % 2 ? 1 : 0.83));
        rod(p(a, 0.06, 0), tip, radius * 0.024, cream);
        tri(p(a, r - 0.055, length, -0.052), p(a, r, length + 0.06), p(a, r + 0.045, length, 0.062), pigment);
        tri(tip, p(a, r - 0.055, length, -0.052), p(a, r + 0.045, length, 0.062), pigment);
      }
    }

    if (/ameixeira|pereira|pessegueiro|jasmim|jurubeba|maracuja/.test(id)) {
      // The first floret sits exactly at the assigned branch slot. The others
      // branch from the same pedicel and stay attached in the filtered view.
      const fork = offset(head, 0, -0.032, -0.009);
      const onBranch = attached && attach.branchPt;
      rod(onBranch || (attached ? offset(fork, -0.04, -0.018, 0) : root), fork, 0.004, twig);
      rod(fork, head, 0.002);
      if (!/ameixeira/.test(id)) leavesAt(fork, 3, 0.07, 0.014, /pessegueiro/.test(id) ? 0.009 : 0.018, 0.021);
      if (/maracuja/.test(id)) {
        const p = frame(head, radius, 0.55, yaw);
        const purple = [0.29, 0.08, 0.38, 1], lime = [0.74, 0.78, 0.27, 1];
        for (let i = 0; i < 10; i++) petal(p, i * tau / 10, 0.18, i % 2 ? white : cream, { rise: 0.12 });
        // Banded corona filaments and five radial anthers beneath three styles.
        for (let i = 0; i < 48; i++) {
          const a = i * tau / 48;
          const l = p(a, 0.53, 0.20, -0.019), r = p(a, 0.53, 0.20, 0.019);
          tri(p(a, 0.13, 0.11), r, l, purple);
          tri(l, r, p(a, i % 2 ? 0.77 : 0.86, 0.25, 0.035), white);
        }
        rod(head, p(0, 0, 0.50), 0.003, lime);
        for (let i = 0; i < 5; i++) {
          const a = i * tau / 5;
          rod(p(a, 0, 0.33), p(a, 0.32, 0.35), 0.0017, lime);
          rod(p(a, 0.32, 0.35, -0.105), p(a, 0.32, 0.35, 0.105), 0.0028, lime);
        }
        for (let i = 0; i < 3; i++) rod(p(0, 0, 0.49), p(i * tau / 3, 0.23, 0.63), 0.0015, cream);
        return head[1] + 0.055;
      }

      const peach = /pessegueiro/.test(id), jasmine = /jasmim/.test(id), nightshade = /jurubeba/.test(id);
      const count = peach ? 1 : /cacho/.test(id) ? 5 : jasmine ? 2 : 3;
      for (let i = 0; i < count; i++) {
        const a = yaw + i * 2.4;
        const pos = i ? around(head, a, 2.1 * radius, i % 2 ? -0.014 : 0.01) : head;
        if (i) rod(fork, pos, 0.0016);
        const p = frame(pos, radius, 0.64, i ? a : yaw);
        for (let j = 0; j < 5; j++) {
          petal(p, tau * j / 5 + 0.3, jasmine ? 0.27 : 0.40, peach ? pink : nightshade ? lilac : white,
            { throat: peach ? magenta : nightshade ? [0.44, 0.32, 0.60, 1] : cream,
              tip: nightshade ? 0.16 : 0.71, rise: peach ? 0.42 : 0.22 });
        }
        if (nightshade) rod(pos, p(0, 0, 0.51), 0.0035, yellow);
        else if (!jasmine) stamens(p, peach ? 12 : 7, 0.38, /pereira/.test(id) ? dark : amber);
        disk(p, 0.21, 0.10, jasmine ? cream : yellow);
      }
      if (jasmine || peach || /pereira/.test(id)) {
        for (let i = 0; i < 3; i++) {
          const tip = around(head, yaw + 2.1 * i, 0.034, 0.025 - i * 0.014);
          rod(fork, tip, 0.0017);
          oval(tip, jasmine ? 0.0035 : 0.006, jasmine ? 0.012 : 0.007, /pereira/.test(id) ? white : pink);
        }
      }
      return head[1] + 0.052;
    }

    if (/girassol/.test(id)) {
      rod(root, head, 0.015);
      for (let i = 0; i < 6; i++) {
        const a = i * 2.4, base = offset(root, 0, 0.37 + i * 0.14, 0);
        const joint = around(base, a, 0.055, 0.04);
        rod(base, joint, 0.005);
        petal(frame(joint, 0.24 - i * 0.014), a, 0.36, blade, { rise: 0.04, curl: 0.27, tip: 0.41 });
      }
      const p = frame(head, radius, 1.04);
      for (let i = 0; i < 28; i++) {
        petal(p, i * tau / 28, 0.11, i % 3 ? yellow : [0.98, 0.61, 0.02, 1],
          { start: 0.39, rise: i % 2 ? 0.07 : 0.19, curl: 0.14, tip: 0.58 });
      }
      disk(p, 0.54, 0.19, [0.26, 0.125, 0.035, 1], 25);
      // Sunflower seed spirals over a convex central disk.
      for (let i = 0; i < 97; i++) {
        const a = i * 2.399963, r = 0.5 * Math.sqrt(i / 97), h = 0.206 - 0.176 * r;
        tri(p(a, r - 0.035, h, -0.023), p(a, r, h, 0.036), p(a, r + 0.03, h, -0.021),
          r < 0.27 ? dark : [0.71, 0.40, 0.08, 1]);
      }
      return head[1] + 0.13;
    }

    if (/bromelia/.test(id)) {
      const spray = /caraguata/.test(id), red = /rubra/.test(id);
      leavesAt(root, 14, spray ? 0.36 : 0.28, spray ? 0.37 : 0.24, spray ? 0.018 : 0.036, 0.11);
      rod(root, head, 0.013, red ? scarlet : pink);
      if (spray) {
        for (let i = 0; i < 13; i++) {
          const a = i * 2.4, base = offset(head, 0, -0.10 + i * 0.012, 0);
          const tip = around(base, a, 0.083 - 0.003 * i, 0.04);
          rod(base, tip, 0.011, pink);
          for (let j = -1; j <= 1; j++) {
            petal(frame(tip, 0.028), a + j * 0.94, 0.32, j ? pink : magenta, { rise: 0.67, curl: -0.22, tip: 0.38 });
          }
          tri(tip, around(tip, a, 0.01, 0.025), around(tip, a + 0.54, 0.016, 0.026), lilac);
        }
      } else {
        for (let i = 0; i < (red ? 8 : 30); i++) {
          const a = i * 2.4, ring = Math.floor(i / 10);
          const p = frame(offset(head, 0, ring * 0.011, 0), radius * (1 - ring * 0.21));
          petal(p, a, red ? 0.19 : 0.26, red ? [0.91, 0.04, 0.14, 1] : i % 3 ? pink : white,
            { rise: red ? 0.16 : 0.43 + ring * 0.26, curl: -0.09, tip: 0.33 });
        }
        if (red) {
          oval(head, 0.029, 0.035, wine);
          for (let i = 0; i < 32; i++) {
            const a = i * 2.4, r = 0.027 * Math.sqrt(i / 32);
            const p = around(head, a, r, 0.036 * Math.sqrt(1 - (r / 0.029) ** 2));
            tri(offset(p, -0.003, 0, -0.002), offset(p, 0, 0.003, 0.004), offset(p, 0.003, 0, 0), pink);
          }
        }
      }
      return head[1] + (spray ? 0.13 : 0.08);
    }

    if (/acucena|gladiolo|lirio|moreia/.test(id)) {
      const amaryllis = /acucena/.test(id), spike = /gladiolo/.test(id), iris = /moreia/.test(id);
      leavesAt(root, 9, spike ? 0.105 : 0.23, spike ? 0.48 : 0.30, amaryllis ? 0.024 : 0.014, spike ? -0.04 : 0.124);
      const stalk = offset(head, 0, spike ? 0.18 : -0.04, -dz);
      rod(root, stalk, amaryllis ? 0.013 : 0.007);
      const count = spike ? 5 : 2;
      for (let i = 0; i < count; i++) {
        const pos = spike ? offset(head, (i % 2) * 0.034 - (i === 2 ? 0.04 : 0), [0,-1,1,-2,2][i] * 0.074, 0)
          : i ? offset(head, -radius * 1.6, -0.034, -radius) : head;
        const junction = spike ? offset(pos, -pos[0] + x, -0.024, -dz) : stalk;
        rod(junction, pos, spike || iris ? 0.004 : 0.007);
        const azimuth = i ? spike ? (i % 2 ? 0.62 : -0.62) : -1.1 : 0;
        const p = frame(pos, radius, iris ? 0.42 : spike || amaryllis ? 1.06 : 0.75, azimuth);
        for (let j = 0; j < 6; j++) {
          const a = j * tau / 6 + Math.PI / 2;
          petal(p, a, iris ? 0.39 : j % 2 ? 0.31 : 0.26, iris ? cream : amaryllis ? scarlet : yellow,
            { throat: iris ? white : amaryllis ? [0.69, 0.035, 0.03, 1] : amber,
              rise: iris ? 0.18 : 0.52, curl: iris ? 0.055 : 0.16, tip: iris ? 0.76 : 0.63 });
          if (iris && j % 2 === 0) {
            tri(p(a, 0.18, 0.09), p(a, 0.52, 0.145, 0.18), p(a, 0.52, 0.145, -0.18), wine);
          } else if (!iris) {
            tri(p(a, 0.04, 0.03, -0.045), p(a, 0.04, 0.03, 0.045), p(a, 0.78, 0.445), amaryllis ? cream : [1, 0.9, 0.35, 1]);
          }
        }
        if (iris) disk(p, 0.26, 0.21, white, 6);
        else stamens(p, 6, 0.64, amaryllis ? cream : amber);
      }
      if (amaryllis || spike) {
        const bud = offset(stalk, spike ? 0 : 0.116, spike ? 0.036 : 0.012, 0);
        rod(stalk, bud, 0.006);
        oval(bud, 0.015, 0.039, spike ? [0.78, 0.76, 0.13, 1] : pink);
      }
      return head[1] + (spike ? 0.22 : radius + 0.033);
    }

    if (/mirra|coleus/.test(id)) {
      const coleus = /coleus/.test(id);
      rod(root, offset(head, 0, 0.068, 0), 0.009);
      for (let i = 0; i < 5; i++) {
        const p = frame(offset(root, 0, (dy - 0.10) * (i + 1) / 5, 0), (coleus ? 0.11 : 0.16) - i * 0.008);
        for (const side of [0, Math.PI]) {
          const a = side + i * 1.57;
          petal(p, a, 0.40, coleus ? green : blade, { rise: 0.14, curl: 0.19 });
          if (coleus) {
            tri(p(a, 0.02, 0.01), p(a, 0.55, 0.125, 0.24), p(a, 0.55, 0.125, -0.24), wine);
            tri(p(a, 0.55, 0.125, -0.24), p(a, 0.55, 0.125, 0.24), p(a, 0.87, 0.17), magenta);
          }
        }
      }
      for (let k = 0; k < 5; k++) {
        const a = k * 2.4, base = offset(head, 0, -0.067, 0);
        const tip = around(head, a, k ? radius : 0, k ? 0.024 : 0.067);
        rod(base, tip, 0.003);
        for (let i = 1; i <= 14; i++) {
          const bud = base.map((v, j) => v + (tip[j] - v) * i / 14);
          const p = frame(bud, coleus ? 0.014 : 0.010);
          const angle = a + i * 2.4;
          const pigment = coleus ? [0.34, 0.17, 0.82, 1] : (i % 3 ? white : lilac);
          tri(bud, p(angle, 1, 0.55, 0.38), p(angle, 1, 0.55, -0.38), pigment);
          tri(bud, p(angle, 0.83, 0.26), p(angle, 0.78, 1.17), pigment);
        }
      }
      return head[1] + 0.10;
    }

    if (/mamoeiro|romazeira/.test(id)) {
      const papaya = /mamoeiro/.test(id);
      const crown = offset(root, 0, papaya ? 1.82 : 0.82, 0);
      rod(root, crown, papaya ? 0.055 : 0.024, papaya ? [0.39, 0.45, 0.22, 1] : twig);
      for (let i = 0; i < 6; i++) {
        const a = i * tau / 6;
        const tip = around(crown, a, papaya ? 0.49 : 0.33, papaya ? 0.12 : 0.24 + (i % 3) * 0.085);
        rod(crown, tip, papaya ? 0.012 : 0.009, papaya ? stem : twig);
        leavesAt(tip, papaya ? 7 : 5, papaya ? 0.175 : 0.08, 0.04, papaya ? 0.041 : 0.014, 0.032);
      }
      const calyx = offset(head, 0, -0.012, -0.019);
      rod(papaya ? offset(root, 0, dy, 0) : crown, calyx, 0.008, papaya ? stem : twig);
      if (!papaya) leavesAt(calyx, 4, 0.075, 0.025, 0.014, 0.04);
      oval(calyx, 0.014, 0.018, papaya ? green : scarlet);
      const p = frame(head, radius, 0.90);
      for (let i = 0; i < (papaya ? 5 : 6); i++) {
        petal(p, tau * i / (papaya ? 5 : 6), papaya ? 0.24 : 0.3, papaya ? white : scarlet,
          { throat: papaya ? cream : [0.95, 0.20, 0.04, 1], rise: 0.42, curl: papaya ? 0.48 : 0.15 });
      }
      stamens(p, papaya ? 5 : 12, 0.31, papaya ? cream : yellow);
      return head[1] + 0.075;
    }

    if (/orbea/.test(id)) {
      for (let i = 0; i < 8; i++) {
        const base = around(root, i * 2.4, 0.052, 0);
        rod(base, around(base, i * 2.4, 0.02, 0.073), 0.011);
      }
      rod(root, head, 0.005);
      const p = frame(head, radius, 0.13);
      for (let i = 0; i < 5; i++) {
        const a = tau * i / 5;
        petal(p, a, 0.39, cream, { throat: wine, tip: 0.19, rise: 0.12, curl: 0.24 });
        for (let j = 0; j < 9; j++) {
          const d = 0.54 + 0.097 * (j % 3), u = (Math.floor(j / 3) - 1) * (1 - d) * 0.48;
          tri(p(a, d, 0.085, u - 0.057), p(a, d + 0.067, 0.126, u), p(a, d, 0.085, u + 0.057), wine);
        }
      }
      for (let i = 0; i < 24; i++) {
        const a = tau * i / 24, b = tau * (i + 1) / 24;
        tri(p(a, 0.22, 0.23), p(b, 0.36, 0.17), p(a, 0.36, 0.17), cream);
        tri(p(a, 0.22, 0.23), p(b, 0.22, 0.23), p(b, 0.36, 0.17), i % 3 ? cream : wine);
      }
      disk(p, 0.22, 0.22, wine);
      return head[1] + 0.05;
    }

    // Compact bedding plants. The pansy's dark lower blotches and the
    // double magenta Portulaca are taken from the corresponding photos.
    const pansy = /amor-perfeito/.test(id), double = /onze-horas/.test(id);
    for (let k = 0; k < 4; k++) {
      const a = k * 2.4;
      const tip = k ? around(head, a, 0.051, -0.018 - 0.008 * k) : head;
      rod(root, tip, 0.003);
      leavesAt(offset(tip, 0, -0.045, 0), 5, 0.044, 0.019, double ? 0.004 : pansy ? 0.019 : 0.01, 0.02);
      const p = frame(tip, radius, pansy ? 0.98 : 0.48, k ? a : 0);
      for (let i = 0; i < 5; i++) {
        const angle = i * tau / 5 + 1.57;
        const color = pansy ? (k === 1 ? amber : k === 2 ? scarlet : [1, 0.87, 0.32, 1])
          : (k === 3 && !double ? lilac : magenta);
        petal(p, angle, 0.43, color, { throat: pansy && (i < 2 || i === 4) ? wine : color, tip: 0.83 });
        if (double) petal(frame(tip, radius * 0.75, 0.48, k ? a : 0), angle + 0.62, 0.44, magenta, { rise: 0.56 });
        if (!pansy && !double) {
          for (const u of [-0.20, 0.20]) {
            tri(p(angle, 0.87, 0.21, u - 0.11), p(angle, 0.87, 0.21, u + 0.11), p(angle, 0.97, 0.10, u), k ? pink : white);
          }
        }
      }
      disk(p, 0.17, 0.14, pansy || double ? yellow : white);
    }
    return head[1] + 0.043;
  }

  // Approximate width and height in metres per individual fruit, including
  // varieties whose photographed ripeness differs from the seasonal foliage.
  const fruitProfiles = {
    'pera-dagua': [0.068, 0.092, 0xb9be42, 'pear'],
    'bergamota-mimosa': [0.064, 0.054, 0xef840e],
    'bergamota-montenegrina': [0.063, 0.055, 0xdab229],
    'tangerina-ponkan': [0.083, 0.066, 0xf9980c],
    'tangerina-morgote': [0.07, 0.064, 0xf5770a],
    'laranja-lima': [0.075, 0.074, 0xe8c82e],
    'laranja-bahia': [0.091, 0.099, 0xf7b918],
    'laranja-valencia': [0.074, 0.082, 0xeca01a],
    'laranja-sanguinea': [0.077, 0.079, 0xe77813],
    'limao-galego': [0.047, 0.049, 0x85b121],
    kinkan: [0.026, 0.036, 0xf98a13],
    amora: [0.017, 0.037, 0x351531],
    carambola: [0.074, 0.115, 0xf5c527, 'star'],
    pessego: [0.07, 0.069, 0xf7b176, 'peach'],
    ameixa: [0.048, 0.054, 0xba253b, 'peach'],
    banana: [0.038, 0.145, 0x679435],
    roma: [0.088, 0.083, 0xc94626],
    uva: [0.021, 0.022, 0x854358],
    mamao: [0.12, 0.205, 0x417038, 'pear'],
    morango: [0.034, 0.043, 0xe82826, 'heart'],
    abacate: [0.09, 0.135, 0x518533, 'pear'],
    inga: [0.038, 0.40, 0x879c4a],
    // Remaining orchard varieties inherit their seasonal tree colour.
    manga: [0.092, 0.138, null, 'mango'],
    figo: [0.044, 0.057, null, 'pear'],
    caqui: [0.082, 0.066],
    goiaba: [0.075, 0.087, null, 'pear'],
    'goiaba-maca': [0.083, 0.08],
    pitanga: [0.024, 0.019, null, 'ribbed'],
    pitangatuba: [0.038, 0.034, null, 'ribbed'],
    macadamia: [0.035, 0.036],
    graviola: [0.14, 0.23, null, 'heart'],
    atemoia: [0.10, 0.125, null, 'heart'],
    caju: [0.046, 0.073, null, 'pear'],
    acerola: [0.025, 0.021, null, 'ribbed'],
    lichia: [0.032, 0.037],
    calabura: [0.014, 0.014],
    cereja: [0.025, 0.03],
    grumixama: [0.023, 0.021],
    maracuja: [0.079, 0.095],
    coco: [0.20, 0.24],
    mirtilo: [0.014, 0.013],
    framboesa: [0.019, 0.022, null, 'heart']
  };
  function fruitProfile(id) {
    const name = id.replace(/^fruto-/, '');
    const [species, variety] = name.split('-');
    return fruitProfiles[species + '-' + variety] || fruitProfiles[species];
  }
  function fruitDiameter(id) {
    const [w, h] = fruitProfile(id) || [0.07, 0.07];
    return Math.max(w, h);
  }
  const peduncle = [0.32, 0.37, 0.11, 1];
  const bladeGreen = [0.20, 0.44, 0.14, 1];
  const fruitColor = hex => [(hex >> 16) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255, 1];

  // One continuous skin. Vary the radius along the axis to get a neck,
  // shoulders or a taper. Smooth per-vertex normals keep fruits organically round instead of boxy.
  function fruitSkin(mb, x, y, z, width, height, color, form, compact) {
    const star = form === 'star';
    const sides = star ? 10 : form === 'ribbed' ? (compact ? 8 : 16) : compact ? 6 : 20;
    const bands = compact ? (sides > 6 ? 3 : 4) : 14;
    // Rounded skin has continuous lighting, while carambola ridges and peach seam retain crisp character.
    const smooth = !star && form !== 'peach';
    let prev, previousNormals;
    for (let i = 0; i <= bands; i++) {
      const a = i * Math.PI / bands, v = Math.cos(a);
      const taper = form === 'pear' ? 0.88 - 0.44 * v : form === 'heart' ? 0.95 + 0.34 * v : 1;
      const radius = Math.sin(a) * width * taper / 2;
      const row = [], normals = [];
      for (let j = 0; j < sides; j++) {
        const phi = j * 2 * Math.PI / sides;
        const crease = form === 'peach' && j === Math.round(sides / 4);
        const r = radius * ((star && j % 2) ? 0.53 : crease || (form === 'ribbed' && j % 2) ? 0.83 : 1);
        const bend = form === 'mango' ? width * 0.17 * v * v : 0;
        row.push([x + r * Math.cos(phi) + bend, y + height * v / 2, z + r * Math.sin(phi)]);
        if (smooth) {
          const slope = form === 'pear' ? -0.44 : form === 'heart' ? 0.34 : 0;
          const ny = width/height * (v*taper - (1-v*v)*slope);
          const len = Math.hypot(Math.sin(a), ny);
          normals.push([Math.cos(phi)*Math.sin(a)/len, ny/len, Math.sin(phi)*Math.sin(a)/len]);
        }
      }
      if (prev) for (let j = 0; j < sides; j++) {
        const k = (j + 1) % sides;
        const shade = form === 'peach' && j < sides / 2 && i < bands * 0.68
          ? [color[0], color[1] * 0.55, color[2] * 0.72, 1] : color;
        if (i > 1) mb.addTri(prev[j], prev[k], row[j], shade, 0,
          previousNormals[j], previousNormals[k], normals[j]);
        if (i < bands) mb.addTri(row[j], prev[k], row[k], shade, 0,
          normals[j], previousNormals[k], normals[k]);
      }
      prev = row;
      previousNormals = normals;
    }
  }

  function fruitLeaf(mb, base, angle, length, ratio, drop = 0.12) {
    const dx = length * Math.cos(angle), dz = length * Math.sin(angle);
    const point = (t, s) => [base[0] + t * dx - s * dz, base[1] + length *
      (0.19 * Math.sin(t * Math.PI) - t * drop - Math.abs(s) * 0.32), base[2] + t * dz + s * dx];
    const mid = point(0.46, 0), tip = point(1, 0);
    for (const s of [-1, 1]) {
      const edge = point(0.46, s * ratio * 0.5);
      const shade = s === 1 ? bladeGreen : [0.13, 0.35, 0.11, 1];
      const a = point(0.17, s * ratio * 0.32), b = point(0.74, s * ratio * 0.34);
      const rim = s === 1 ? [base, a, edge, b, tip] : [tip, b, edge, a, base];
      for (let i = 0; i < 4; i++) mb.addTri(mid, rim[i], rim[i + 1], shade, 0);
    }
    mb.addLine(base, mid, green);
    mb.addLine(mid, tip, green);
  }

  // Fingers curve up from successive hands on the same hanging stalk.
  function bananaBunch(mb, x, y, z, stem, compact) {
    mb.addBranch(stem, [x, y - 0.21, z], 0.016, 0.008, 5, peduncle);
    for (let tier = 0; tier < 3; tier++) {
      const count = compact ? 5 : 8;
      for (let i = 0; i < count; i++) {
        const angle = i * 2 * Math.PI / count + tier * 0.4;
        const pt = (r, h) => [x + r * Math.cos(angle), y + 0.05 - tier * 0.084 + h, z + r * Math.sin(angle)];
        const col = (i + tier) % 3 ? [0.37, 0.56, 0.16, 1] : [0.48, 0.61, 0.21, 1];
        const sides = compact ? 4 : 6;
        mb.addBranch(pt(0.01, 0), pt(0.072, 0.016), 0.009, 0.019, sides, col);
        mb.addBranch(pt(0.072, 0.016), pt(0.103, 0.071), 0.019, 0.014, sides, col);
        mb.addBranch(pt(0.103, 0.071), pt(0.106, 0.095), 0.014, 0.003, sides, col);
        if (!compact) mb.addBranch(pt(0.106, 0.095), pt(0.105, 0.10), 0.004, 0.002, 4, dark);
      }
    }
    fruitSkin(mb, x, y - 0.255, z, 0.073, 0.123, [0.45, 0.10, 0.20, 1], 'heart', compact);
  }

  function grapeBunch(mb, x, y, z, color, compact) {
    const rows = compact ? [4, 3, 1] : [5, 5, 4, 3, 1];
    const top = y + (rows.length - 1) * 0.0095;
    mb.addBranch([x, top + 0.023, z], [x, -0.019 * (rows.length - 1) + top, z], 0.0025, 0.001, 3, peduncle);
    rows.forEach((n, row) => {
      const r = n === 1 ? 0 : n * 0.0035;
      for (let k = 0; k < n; k++) {
        const a = k * 2 * Math.PI / n + row * 0.8;
        const pos = [x + Math.cos(a) * r, top - row * 0.019, z + Math.sin(a) * r];
        if (n > 1 && !compact) mb.addBranch([x, pos[1] + 0.009, z], pos, 0.0014, 0.001, 3, peduncle);
        if (compact) mb.addLowPolySphere(...pos, 0.011, 0.012, 0.011, 3, 5, color, 0);
        else mb.addOrganicOval(...pos, 0.011, 0.012, 0.011, k % 3 ? color : [0.39, 0.16, 0.28, 1]);
      }
    });
  }

  // The seasonal orchard has many repeated fruits. Keep their real dimensions
  // and the host's cultivar colour, but spend the detail budget on observations.
  function addOrchardFruit(mb, id, x, y, z, branch, arch) {
    if (arch.archetype === 'musa-banana-clump') {
      const top = [x, y + 0.17, z];
      mb.addBranch(branch, top, 0.021, 0.014, 4, peduncle);
      bananaBunch(mb, x, y, z, top, true);
      return;
    }
    if (arch.archetype === 'vitis-espalier') {
      mb.addBranch(branch, [x, y + 0.042, z], 0.004, 0.002, 3, peduncle);
      grapeBunch(mb, x, y, z, arch.fruitColor, true);
      return;
    }
    const fallback = arch.archetype === 'myrtaceae-mottled' ? 0.034 :
      arch.archetype === 'shrub-berry-bloom' || arch.subType === 'spice-vine' ? 0.016 : 0.069;
    const [w, h, , form] = fruitProfile(id) || [fallback, fallback];
    const stem = Math.min(0.005, w / 10);
    mb.addBranch(branch, [x + (form === 'mango' ? 0.17*w : 0), y + h*0.44, z], stem, stem*0.5, 3, peduncle);
    if (form) fruitSkin(mb, x, y, z, w, h, arch.fruitColor, form, true);
    else mb.addOrganicOval(x, y, z, w/2, h/2, w/2, arch.fruitColor);
  }

  function fruitHeight(id) {
    return id.includes('mamao') ? 1.68 : id.includes('morango') ? 0.04 : id.includes('roma') ? 0.91 : 0.65;
  }

  function addFruit(mb, x, y, z, id, attach) {
    const [w, h, rgb, form] = fruitProfile(id) || [0.07, 0.07, 0xf29614];
    const color = fruitColor(rgb || 0xf29614);
    const banana = id.includes('banana'), grape = id.includes('uva');
    const angle = attach && attach.angle || 0;
    const rod = (p, q, r = 0.003) => mb.addBranch(p, q, r, r * 0.65, 4, peduncle);
    const bush = !attach || !attach.attached;
    if (bush && id.includes('mamao')) {
      const crown = [x, y + 1.9, z];
      mb.addBranch([x, y, z], crown, 0.06, 0.04, 7, [0.48, 0.50, 0.34, 1]);
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4;
        const leaf = [x + Math.cos(a) * 0.41, y + 2 + 0.13 * Math.cos(i), z + Math.sin(a) * 0.41];
        rod(crown, leaf, 0.013);
        for (let j = -2; j <= 2; j++) fruitLeaf(mb, leaf, a + j * 0.73, 0.20, 0.46);
        const fx = x + Math.cos(a) * 0.106, fz = z + Math.sin(a) * 0.106, fy = y + fruitHeight(id) - i % 2 * 0.17;
        rod([x, fy + 0.16, z], [fx, fy + 0.095, fz], 0.009);
        fruitSkin(mb, fx, fy, fz, w, h, color, form, true);
      }
      return y + 1.82;
    }
    const oldY = y;
    if (bush) {
      // Retain a grounded sprig even when the host layer is turned off.
      y += fruitHeight(id);
    }
    const stalk = [x, y + (banana ? 0.17 : grape ? 0.06 : h / 2 + 0.024), z];
    const start = attach && attach.branchPt;
    if (bush) {
      rod([x - 0.08, oldY, z - 0.06], stalk, 0.009);
      // Add graceful leafy side shoots on unattached fruiting shrubs (e.g. Romãzeira) so it reads as a real bush rather than a bare stick
      if (!id.includes('morango')) {
        for (let bS = 0; bS < 3; bS++) {
          const bA = angle + bS * 2.1 + 0.4;
          const bY0 = oldY + (y - oldY) * (0.34 + bS * 0.20);
          const bTip = [x + Math.cos(bA) * 0.16, bY0 + 0.14, z + Math.sin(bA) * 0.16];
          rod([x - 0.04 * (1 - bS * 0.3), bY0, z - 0.03 * (1 - bS * 0.3)], bTip, 0.0055);
          fruitLeaf(mb, bTip, bA, 0.075, 0.42, 0.06);
          fruitLeaf(mb, bTip, bA + 1.8, 0.065, 0.40, 0.08);
        }
      }
    } else if (start) rod(start, stalk, banana ? 0.019 : 0.006);
    if (banana) {
      bananaBunch(mb, x, y, z, stalk, false);
      return y + 0.20;
    }

    const leaf = leaves[attach && attach.arch && attach.arch.leafType] ||
      (/laranja|limao|tangerina|bergamota|kinkan/.test(id) ? leaves.citrus :
        /ameixa|pessego/.test(id) ? leaves.peach : leaves.broad);
    const lobes = id.includes('mamao') ? 7 : grape || id.includes('morango') ? 3 : 1;
    const length = id.includes('morango') ? 0.047 : id.includes('kinkan') ? 0.055 : leaf.cm / 100;
    for (const side of [-1, 1]) {
      for (let i = 0; i < lobes; i++) {
        fruitLeaf(mb, stalk, angle + (side < 0 ? Math.PI : 0) + 0.55 * (i - (lobes - 1) / 2),
          length * (side < 0 ? 0.77 : 1), leaf.width, side < 0 ? 0.26 : -0.08);
      }
    }

    if (grape) {
      grapeBunch(mb, x, y, z, color, false);
    } else if (id.includes('amora')) {
      for (const s of [-1, 1]) {
        const cx = x + s * 0.013;
        rod(stalk, [cx, y + 0.015, z], 0.0016);
        const col = s < 0 && id.includes('ramo') ? [0.76, 0.11, 0.16, 1] : color;
        mb.addOrganicOval(cx, y, z, 0.007, 0.018, 0.007, col);
        for (let i = 0; i < 25; i++) {
          const t = (i + 0.5) / 25, r = Math.sqrt(1 - (2*t - 1)**2) * 0.006;
          mb.addLowPolySphere(cx + Math.cos(i*2.4)*r, y + (t-0.5)*0.031, z + Math.sin(i*2.4)*r,
            0.003, 0.004, 0.003, 3, 5, col, 0);
        }
      }
    } else if (id.includes('inga')) {
      // Gently bowed pod with two ridged seams. The harvest photo shows
      // the white arils, revealed in the catalog only.
      const pod = (t, side) => [x + 0.032 * Math.sin(Math.PI*t) + side * 0.015, y + h*(0.5-t), z];
      rod(stalk, pod(0, 0));
      for (let i = 0; i < 12; i++) {
        const a = i/12, b = (i+1)/12;
        mb.addBranch(pod(a, 0), pod(b, 0), 0.015, 0.015, 6, color);
        for (const s of [-1, 1]) rod(pod(a, s), pod(b, s));
        if (attach && attach.catalog) {
          const c = pod((a+b)/2, 0);
          mb.addOrganicOval(c[0], c[1], z + 0.012, 0.014, 0.018, 0.009, cream);
        }
      }
    } else {
      const count = id.includes('kinkan') ? 3 : /pessego|ameixa|galego|sanguinea-colheita/.test(id) ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const cx = x + (i - (count - 1)/2) * w, cy = y - (i%2)*h*0.18;
        rod(stalk, [cx, cy + h*0.44, z]);
        fruitSkin(mb, cx, cy, z, w, h, color, form, false);
        if (id.includes('bahia')) mb.addOrganicOval(cx, cy-h/2, z, 0.008, 0.004, 0.008, peduncle);
        const crown = id.includes('roma');
        const size = crown ? 0.016 : Math.min(0.012, w * 0.2);
        for (let j = 0; j < 5; j++) {
          const a = j * Math.PI * 0.4;
          const edge = (delta, r, offset) => [cx + Math.cos(a+delta) * r,
            cy + (crown ? -1 : 1) * (h/2 + offset), z + Math.sin(a+delta) * r];
          mb.addTri(edge(-0.68,size*0.53,-0.002), edge(0.68,size*0.53,-0.002),
            edge(0,size,crown ? size : -size*0.09), crown ? color : bladeGreen, 0);
        }
        if (id.includes('morango') || id.includes('pera')) {
          const seed = id.includes('pera') ? peduncle : cream;
          for (let j = 0; j < 46; j++) {
            const t = 0.18 + j/46 * 0.68, v = Math.cos(t*Math.PI);
            const r = Math.sin(t*Math.PI) * w/2 * (form === 'pear' ? 0.88 - v*0.44 : 0.95 + v*0.34);
            const p = [cx + Math.cos(j*2.4)*r*0.98, cy + v*h/2, z + Math.sin(j*2.4)*r*0.98];
            mb.addTri(p, [p[0]+0.001,p[1]+0.002,p[2]], [p[0]-0.001,p[1]+0.002,p[2]], seed, 0);
          }
        }
      }
      if (attach && attach.catalog && id.includes('sanguinea-polpa')) {
        // Cut face with a pith border and alternating pulp segments.
        for (let j = 0; j < 12; j++) {
          const pt = (k, r) => [x + Math.cos(k*Math.PI/6)*r, y + Math.sin(k*Math.PI/6)*r, z + w/2];
          mb.addTri(pt(j, w*0.45), pt(j+1, w*0.45), pt(j, 0), cream, 0);
          const a = pt(j+0.02, w*0.4), b = pt(j+0.98, w*0.4);
          mb.addTri([x,y,z+w/2+0.001], a, b, j%2 ? [0.78,0.12,0.08,1] : [0.89,0.23,0.1,1], 0);
        }
      }
    }
    return stalk[1] + 0.026;
  }

  // Illustrative game sizes, with a small allowance for visibility. The source
  // meshes have different nominal spans (e.g. 54 cm butterfly, 62 cm moth).
  const bodyScale = {
    mushroom: 0.32, shelf: 0.65, toad: 0.36, caterpillar: 0.13,
    stick: 0.34, mantis: 0.21, hopper: 0.16, bug: 0.07, beetle: 0.11,
    bee: 0.11, fly: 0.06, damselfly: 0.15
  };
  function organismScale(kind, id) {
    if (kind === 'butterfly') return (/pixixica/.test(id) ? 4 : /oitenta/.test(id) ? 7 : /azul-relampago/.test(id) ? 12 : 8) / 54;
    if (kind === 'moth') return (/imperial|citheronia|rothschildia/.test(id) ? 14 : /sematura/.test(id) ? 9.5 : 6) / 62;
    if (kind === 'bird') return /garca|colhereiro/.test(id) ? 1 : /tucano|pavo/.test(id) ? 0.68 : /sabia/.test(id) ? 0.36 : 0.25;
    if (kind === 'spider') return id.includes('caranguejeira') ? 0.35 : 0.11;
    if (kind === 'beetle' && /rinoceronte|chifre|coelosis/.test(id)) return 0.16;
    if (kind === 'beetle' && /serra-pau/.test(id)) return 0.13;
    if (kind === 'bug' && /tesourinha/.test(id)) return 0.068;
    return bodyScale[kind] || 1;
  }

  function addOrganism(mb, bio, kind, x, ground, z, phase, beginBody = () => {}) {
    const id = String(bio.id || '');
    const scale = organismScale(kind, id);
    let y = ground;
    const point = (u, v, w) => [x + u * scale, y + v * scale, z + w * scale];
    const oval = (u, v, w, rx, ry, rz, col) =>
      mb.addOrganicOval(...point(u, v, w), rx * scale, ry * scale, rz * scale, col);
    const rod = (a, b, r, col = dark) => mb.addBranch(a, b, r * scale, r * 0.48 * scale, 3, col);
    if (kind === 'shelf' || kind === 'mushroom') {
      const cap = id.includes('vermelha') ? [0.91, 0.24, 0.06, 1] :
        /shimeji|pleurotus|veu|campanulada/.test(id) ? cream : [0.68, 0.39, 0.18, 1];
      if (kind === 'shelf') {
        mb.addBranch(point(-0.24, 0.08, 0), point(0.23, 0.23, 0), 0.105 * scale, 0.09 * scale, 7, [0.31, 0.19, 0.11, 1]);
      }
      for (let i = 0; i < (id.includes('colonia') ? 7 : 3); i++) {
        const u = Math.cos(i * 2.4) * 0.15, w = Math.sin(i * 2.4) * 0.13;
        const h = 0.13 + 0.058 * (i % 4);
        if (kind === 'mushroom') mb.addCylinder(...point(u, 0, w), 0.023 * scale, 0.017 * scale, h * scale, 5, cream, 0);
        oval(u, h, w, 0.11, 0.024, 0.105, cream);
        oval(u, h + 0.024, w, 0.11, kind === 'shelf' ? 0.028 : 0.084, 0.11, cap);
      }
      return y + 0.48 * scale;
    }
    const web = kind === 'spider' && !id.includes('caranguejeira');
    const flying = ['bee', 'fly', 'damselfly', 'butterfly', 'moth'].includes(kind);
    if (web) {
      const silk = [0.81, 0.87, 0.91, 0.46];
      const strand = (a, r) => [x + Math.cos(a) * r, y + 1.12 + Math.sin(a) * r, z + 0.065 * scale];
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 5;
        mb.addLine(strand(a, 0), strand(a, 0.61), silk);
        for (let j = 1; j <= 4; j++) mb.addLine(strand(a, j * 0.12), strand(a + Math.PI / 5, j * 0.12), silk);
      }
    }
    if (kind === 'dog') {
      beginBody(y, scale);
      // Maya: 3-year-old Red / Cinnamon-Caramel & Snow-White Border Collie (calibrated 1:1 from maya_dog_14_23_40 scan).
      // Local forward is -Z (head/muzzle), +Z is rump/tail, +Y is height above ground (paws at y + 0).
      const saddle = [0.55, 0.33, 0.16, 1];
      const caramel = [0.73, 0.49, 0.27, 1];
      const white = [0.96, 0.95, 0.91, 1];
      const collar = [0.16, 0.15, 0.15, 1];

      // Deep athletic ribcage, chestnut-caramel saddle & tucked Border Collie loin/hips
      oval(0, 0.355, -0.09, 0.114, 0.124, 0.195, caramel);
      oval(0, 0.405, 0.04, 0.106, 0.096, 0.245, saddle);
      oval(0, 0.375, 0.235, 0.096, 0.100, 0.135, saddle);

      // Signature plush snow-white Border Collie neck ruff, chest bib & dark collar with silver ID tag
      oval(0, 0.365, -0.235, 0.126, 0.130, 0.125, white);
      oval(0, 0.450, -0.285, 0.104, 0.094, 0.100, white);
      oval(0, 0.468, -0.308, 0.096, 0.030, 0.088, collar);
      mb.addJewel(x, y + 0.385, z - 0.375, 0.016, 0.85, [0.83, 0.86, 0.90, 1], 0);

      // Caramel cranium, white forehead blaze, tapered white muzzle & dark wet nose
      oval(0, 0.542, -0.350, 0.085, 0.076, 0.094, caramel);
      oval(0, 0.572, -0.380, 0.030, 0.055, 0.074, white);
      oval(0, 0.512, -0.450, 0.045, 0.040, 0.076, white);
      oval(0, 0.524, -0.520, 0.021, 0.018, 0.020, dark);

      for (const s of [-1, 1]) {
        // Expressive dark eyes & alert semi-pricked caramel Border Collie ears
        oval(s * 0.047, 0.558, -0.410, 0.014, 0.014, 0.014, dark);
        mb.addTri(point(s * 0.038, 0.585, -0.335), point(s * 0.088, 0.570, -0.325), point(s * 0.072, 0.652, -0.358), saddle, 0);
        mb.addTri(point(s * 0.072, 0.652, -0.358), point(s * 0.088, 0.570, -0.325), point(s * 0.082, 0.630, -0.392), caramel, 0);

        // Front legs: snow-white feathered upper foreleg + golden-tan washed pastern + white paw
        rod(point(s * 0.076, 0.305, -0.210), point(s * 0.078, 0.145, -0.220), 0.036, white);
        rod(point(s * 0.078, 0.145, -0.220), point(s * 0.078, 0.024, -0.232), 0.025, caramel);
        oval(s * 0.078, 0.022, -0.242, 0.028, 0.021, 0.040, white);

        // Hind legs: muscular chestnut thigh + angled caramel hock + white sock & paw
        oval(s * 0.082, 0.295, 0.235, 0.044, 0.086, 0.068, saddle);
        rod(point(s * 0.082, 0.235, 0.245), point(s * 0.082, 0.125, 0.285), 0.030, caramel);
        rod(point(s * 0.082, 0.125, 0.285), point(s * 0.082, 0.024, 0.255), 0.023, white);
        oval(s * 0.082, 0.022, 0.242, 0.028, 0.021, 0.040, white);
      }

      // Feathered Border Collie brush tail with snow-white lantern tip (aMatFlag = 21 for GPU tail-wagging)
      mb.addQuad(point(-0.030, 0.385, 0.320), point(0.030, 0.385, 0.320),
        point(0.042, 0.295, 0.530), point(-0.042, 0.295, 0.530), saddle, 21, [0, 1, 0]);
      mb.addQuad(point(0, 0.405, 0.320), point(0, 0.345, 0.325),
        point(0, 0.250, 0.530), point(0, 0.325, 0.530), caramel, 21, [1, 0, 0]);
      mb.addTri(point(-0.040, 0.295, 0.525), point(0.040, 0.295, 0.525), point(0, 0.330, 0.665), white, 21, [0, 1, 0]);
      mb.addTri(point(0, 0.322, 0.525), point(0, 0.252, 0.525), point(0, 0.330, 0.665), white, 21, [1, 0, 0]);
      return y + 0.76;
    }
    if (kind === 'toad') {
      beginBody(y, scale);
      const brown = [0.41, 0.32, 0.18, 1];
      oval(0, 0.12, 0, 0.15, 0.11, 0.18, brown);
      for (const s of [-1, 1]) {
        oval(s * 0.13, 0.06, -0.04, 0.07, 0.06, 0.115, brown);
        oval(s * 0.08, 0.20, 0.09, 0.037, 0.034, 0.04, amber);
        oval(s * 0.08, 0.206, 0.122, 0.021, 0.011, 0.015, dark);
        rod(point(s * 0.10, 0.12, 0.08), point(s * 0.14, 0, 0.17), 0.035, brown);
      }
      return y + 0.32 * scale;
    }
    if (kind === 'bird') {
      const toucan = id.includes('tucano'), wader = /garca|colhereiro/.test(id);
      const feathers = id.includes('garca') ? cream : id.includes('colhereiro') ? [0.98, 0.54, 0.55, 1] :
        id.includes('azulao') ? [0.17, 0.32, 0.55, 1] : id.includes('sabia') ? [0.39, 0.32, 0.25, 1] : dark;
      y += wader ? 0.45 : 1.54;
      beginBody(y, scale);
      oval(0, 0, 0, 0.21, 0.14, 0.12, feathers);
      const neck = wader ? 0.39 : 0.125;
      rod(point(0.11, 0, 0), point(0.15, neck, 0), 0.06, feathers);
      oval(0.15, neck, 0, 0.105, 0.098, 0.094, feathers);
      if (/sabia|pavo|tucano|coleirinho/.test(id)) oval(0.091, -0.036, 0, 0.125, 0.112, 0.114, /sabia|pavo/.test(id) ? [0.85, 0.29, 0.12, 1] : cream);
      rod(point(0.21, neck, 0), point(toucan || wader ? 0.47 : 0.33, neck - 0.025, 0), toucan ? 0.075 : 0.032, toucan ? green : amber);
      for (const s of [-1, 1]) {
        if (!wader) {
          // The flight feathers fold against the body when perched.
          mb.addQuad(point(0.09, 0.04, s * 0.075), point(-0.04, 0.08, s * 0.42),
            point(-0.23, 0.045, s * 0.49), point(-0.16, 0.02, s * 0.07), feathers, 20, [0, 1, 0]);
        }
        oval(0.18, neck + 0.016, 0.083 * s, 0.017, 0.017, 0.017, dark);
        rod(point(0, -0.09, s * 0.045), point(0.02, wader ? -0.45 : -0.2, s * 0.06), 0.014);
        mb.addTri(point(-0.07, 0.06, s * 0.07), point(-0.39, -0.04, s * 0.06), point(-0.16, -0.08, 0), feathers, 0);
      }
      return y + (neck + 0.19) * scale;
    }

    if (kind === 'caterpillar') {
      y += 0.95;
      const fuzzy = /taturana|saturniidae/.test(id), horn = id.includes('esfinge');
      const skin = horn || id.includes('limoeiro') ? dark : id.includes('amarela') ? [0.96, 0.82, 0.14, 1] : [0.62, 0.81, 0.12, 1];
      const spine = i => point((i - 5) * 0.043, 0.054 + 0.045 * Math.sin(i * 0.35), Math.sin(i * 0.52) * 0.033);
      // A folded supporting leaf, with midrib and a curved, segmented larva.
      // The leaf must support the full 19 cm crawl, independently of body size.
      const bladePoint = (i, side) => [x + (i - 5) * 0.032, y + (0.01 - 0.003 * i + side * 0.036) * scale,
        z + side * Math.sin(Math.PI * i / 10) * 0.065];
      for (let i = 0; i < 10; i++) {
        for (const s of [-1, 1]) {
          const rib = bladePoint(i, 0);
          mb.addQuad(rib, bladePoint(i, s), bladePoint(i + 1, s), bladePoint(i + 1, 0),
            s === 1 ? [0.28, 0.48, 0.19, 1] : [0.21, 0.41, 0.13, 1], 0, [0, 1, 0]);
          if (i < 9) mb.addLine([rib[0], rib[1] + 0.002, rib[2]], bladePoint(i + 1, s), green);
        }
      }
      rod(bladePoint(0, 0), bladePoint(10, 0), 0.009, green);
      beginBody(y, scale);
      for (let i = 0; i <= 10; i++) {
        const p = spine(i);
        const r = (0.035 + 0.018 * Math.sin(i * 0.31)) * scale;
        const col = id.includes('limoeiro') && [2, 3, 7, 8].includes(i) ? cream : skin;
        mb.addOrganicOval(...p, 0.039 * scale, r, r, col);
        for (const s of [-1, 1]) {
          if (i % 2 === 0) mb.addJewel(p[0], p[1] + r * 0.27, p[2] + s * r, 0.008 * scale, 1, fuzzy ? amber : cream, 0);
          if (i < 3 || (i >= 5 && i < 9)) rod(p, [p[0] + 0.01 * scale, y + 0.02 * scale, p[2] + s * 0.041 * scale], 0.011, col);
        }
        if (fuzzy) for (let j = 0; j < 8; j++) {
          const angle = j * 0.43 + i * 0.13;
          mb.addLine(p, [p[0] + 0.016 * scale, p[1] + Math.sin(angle) * r * 1.65, p[2] + Math.cos(angle) * r * 1.65], cream);
        }
      }
      if (horn) rod(spine(10), point(0.27, 0.16, -0.04), 0.021, [0.97, 0.27, 0.10, 1]);
      oval(-0.24, 0.05, 0, 0.036, 0.036, 0.037, dark);
      return y + Math.max(0.06, 0.23 * scale);
    }

    y += flying || web ? 1.12 : 0.078 * scale;
    beginBody(y, scale);
    if (kind === 'butterfly' || kind === 'moth') {
      const tile = wingTile(Math.max(0, wingNames.indexOf(id)));
      const span = kind === 'moth' ? 0.31 : 0.27;
      const body = /imperial|citheronia/.test(id) ? amber : /idalus/.test(id) ? cream :
        /cinza-crista/.test(id) ? [0.62, 0.60, 0.57, 1] : dark;
      oval(0, 0, 0, 0.021, 0.023, 0.125, body);
      oval(0, 0.008, -0.104, 0.031, 0.029, 0.03, /idalus/.test(id) ? [0.85, 0.18, 0.18, 1] : body);
      for (const s of [-1, 1]) {
        const tip = point(0.067 * s, 0.065, -0.192);
        rod(point(0, 0.012, -0.104), tip, 0.005);
        mb.addJewel(...tip, 0.006 * scale, 1, dark, 0);
        // The shader pivots only the outer vertices, keeping the hinge on the thorax.
        const corner = (outer, side) => point(s * outer * span, -side * 0.068, side * span * 0.76);
        mb.addNatureQuad(corner(0, 1), corner(1, 1), corner(1, -1), corner(0, -1),
          tile % 8, Math.floor(tile / 8), 8, phase, s * span * scale, true);
      }
      return y + Math.max(0.06, 0.37 * scale);
    }

    if (kind === 'mantis') {
      // Raised prothorax, paired eyes and folded grasping legs. The four
      // walking feet use the same floor clearance as other ground insects.
      const leaf = [0.19, 0.43, 0.09, 1], lime = [0.65, 0.78, 0.25, 1];
      oval(0, 0, 0.095, 0.033, 0.025, 0.145, leaf);
      rod(point(0, 0, -0.01), point(0, 0.095, -0.127), 0.023, green);
      oval(0, 0.095, -0.13, 0.042, 0.027, 0.029, green);
      for (const s of [-1, 1]) {
        oval(s*0.033, 0.105, -0.138, 0.018, 0.018, 0.017, lime);
        oval(s*0.038, 0.115, -0.149, 0.007, 0.007, 0.007, dark);
        rod(point(s*0.012, 0.11, -0.14), point(s*0.065, 0.17, -0.24), 0.004);
        oval(s*0.014, 0.017, 0.097, 0.021, 0.013, 0.14, green);
        const elbow = point(s*0.051, 0.014, -0.117);
        const wrist = point(s*0.072, 0.102, -0.204);
        rod(point(0, 0.066, -0.099), elbow, 0.013, green);
        rod(elbow, wrist, 0.021, green);
        rod(wrist, point(s*0.08, 0.02, -0.156), 0.011, lime);
        for (const leg of [-1, 1]) {
          const knee = point(s*0.105, 0.057, 0.055 + leg*0.096);
          rod(point(0, 0, 0.018 + leg*0.025), knee, 0.012, green);
          rod(knee, point(s*0.17, -0.076, 0.055 + leg*0.14), 0.008, leaf);
        }
      }
      return y + 0.06;
    }

    const spider = kind === 'spider', stick = kind === 'stick';
    const earwig = id.includes('tesourinha'), dobson = id.includes('lacraia-dagua');
    const longhorn = id.includes('serra-pau'), coelosis = id.includes('coelosis');

    const color = /dourad|mamangava/.test(id) ? amber : /prata/.test(id) ? [0.76, 0.79, 0.75, 1] :
      /verde|louva|abracris/.test(id) ? green : /argia/.test(id) ? [0.23, 0.62, 0.89, 1] :
      dobson ? [0.34, 0.31, 0.27, 1] : longhorn ? [0.49, 0.45, 0.39, 1] :
      coelosis ? [0.31, 0.12, 0.09, 1] : earwig ? [0.40, 0.15, 0.08, 1] :
      /manchado|spartocera/.test(id) ? [0.92, 0.32, 0.13, 1] : dark;
    const w = stick || kind === 'damselfly' ? 0.019 : earwig ? 0.036 : 0.071;
    oval(0, 0, 0.05, w, w, stick || kind === 'damselfly' ? 0.21 : earwig ? 0.125 : 0.112, color);
    oval(0, 0.01, -0.075, w * 0.8, w * 0.8, 0.058, earwig ? [0.54, 0.22, 0.10, 1] : dark);
    if (id.includes('rinoceronte') || coelosis) rod(point(0, 0, -0.10), point(0, 0.075, -0.18), 0.024, color);
    for (const s of [-1, 1]) {
      if (coelosis) rod(point(s * 0.032, 0.035, -0.045), point(s * 0.038, 0.072, -0.115), 0.015, color);
      if (dobson) rod(point(s * 0.018, 0.008, -0.12), point(s * 0.006, 0.012, -0.182), 0.008, dark);
      if (earwig) rod(point(s * 0.018, 0.006, 0.155), point(s * 0.005, 0.012, 0.208), 0.009, [0.52, 0.20, 0.09, 1]);
      if (!spider) {
        const antTip = longhorn ? point(s * 0.115, 0.075, 0.145) : point(s * 0.078, 0.07, -0.185);
        rod(point(0, 0.01, -0.11), antTip, longhorn ? 0.007 : 0.005, longhorn ? color : dark);
      }
      if (kind === 'beetle' || kind === 'bug') {
        const elytraCol = earwig ? [0.87, 0.65, 0.18, 1] : color;
        oval(s * (earwig ? 0.019 : 0.036), 0.03, earwig ? -0.005 : 0.05,
          earwig ? 0.020 : 0.036, earwig ? 0.030 : 0.05, earwig ? 0.056 : 0.096, elytraCol);
        if (id.includes('manchado') || longhorn) oval(s * 0.045, 0.078, 0.055, 0.016, 0.008, 0.022, dark);
      }
      for (let leg = 0; leg < (spider ? 4 : 3); leg++) {
        const t = leg - (spider ? 1.5 : 1);
        const high = kind === 'hopper' && leg === 2;
        const knee = point(s * 0.1, high ? 0.14 : 0.047, t * 0.098);
        rod(point(0, 0, t * 0.04), knee, high ? 0.027 : 0.012, earwig ? [0.88, 0.68, 0.20, 1] : color);
        rod(knee, point(s * (spider ? 0.22 : 0.15), -0.072, t * 0.15), 0.01, earwig ? [0.88, 0.68, 0.20, 1] : dark);
      }
      if (flying) for (let i = 0; i < (kind === 'fly' ? 1 : 2); i++) {
        const wingTint = dobson ? [0.54, 0.51, 0.46, 0.82] : [0.68, 0.85, 0.88, 0.78];
        mb.addTri(point(0, 0.028, 0), point(s * 0.23, 0.09, i * 0.12 - 0.04),
          point(s * 0.17, 0.08, i * 0.12 + 0.05), wingTint, 19, [0, 1, 0]);
      }
    }
    return y + Math.max(0.06, 0.24 * scale);
  }

  return { leaves, leafType, createAtlas, addSprays, addBlossom, kindOf, addOrganism, flowerSite, flowerDiameter, addFlower, addFruit, fruitDiameter, fruitHeight, addOrchardFruit };
});
