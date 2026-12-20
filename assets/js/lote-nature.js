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
    pitanga: { cm: 4.5, width: 0.48, paired: true, shades: ['#284423','#466631','#729342','#a2b855'], flush: '#b15b38' },
    citrus:  { cm: 8, width: 0.50, shades: ['#33401c','#526234','#71844a','#9bb067'], flush: '#abbd55' },
    mango:   { cm: 17, width: 0.22, shades: ['#254229','#43652c','#608040','#86a154'], flush: '#b56642' },
    myrtle:  { cm: 6, width: 0.44, paired: true, shades: ['#273f25','#385b32','#608043','#95ae64'], flush: '#ae6445' },
    guava:   { cm: 11, width: 0.52, paired: true, shades: ['#435d2e','#647c40','#8ea455','#a6ba64'], flush: '#c1bb56' },
    peach:   { cm: 10, width: 0.26, shades: ['#38552b','#547736','#739844','#9bb557'], flush: '#bcbd6a' },
    pinnate: { cm: 9, width: 0.42, paired: true, shades: ['#324c20','#466628','#718e3b','#9db854'], flush: '#c8b252' },
    broad:   { cm: 12, width: 0.51, shades: ['#26432b','#3b5b30','#62833e','#91a955'], flush: '#b4b968' },
    araucaria: { cm: 6, width: 0.17, paired: true, shades: ['#173f30','#285637','#48743d','#749747'], flush: '#9cbc57' },
    cypress: { cm: 4, width: 0.24, paired: true, shades: ['#163c30','#265238','#396d48','#577e51'], flush: '#8eb573' }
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
      const copper = rand() < 0.19;
      for (let i = 0; i <= nodes; i++) {
        const t = i / nodes;
        const size = length * (0.8 + rand() * 0.34) * (1 - 0.26 * t);
        for (const side of [-1, 1]) {
          if (!spec.paired && side !== (i % 2 ? 1 : -1)) continue;
          const color = copper && i === nodes ? spec.flush : spec.shades[Math.min(3, Math.floor(rand() * 2.8 + t * 1.2))];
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
    'mariposa-leopardo-hypercompe': ['#fffcdf','#d7d4bd','#403d37','#efedd9']
  };
  const wingNames = Object.keys(wings);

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
      ctx.save();
      ctx.translate((i % 8) * 256, 1024 + Math.floor(i / 8) * 256);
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
    if (/^donzelinha/.test(id)) return 'damselfly';
    if (/^mamangava/.test(id)) return 'bee';
    if (/^mosca/.test(id)) return 'fly';
    if (/^bicho-pau/.test(id)) return 'stick';
    if (/^louva/.test(id)) return 'mantis';
    if (/^(gafanhoto|esperanca)/.test(id)) return 'hopper';
    if (/^percevejo/.test(id)) return 'bug';
    return /^besouro/.test(id) ? 'beetle' : null;
  }

  function drawPetalRing(mb, cx, cy, cz, r, petals, color, centerColor, tiltAngle, yaw) {
    const cYaw = Math.cos(yaw || 0), sYaw = Math.sin(yaw || 0);
    const cTilt = Math.cos(tiltAngle || 0), sTilt = Math.sin(tiltAngle || 0);
    const pt = (u, v, w) => {
      // Tilt around local X, then rotate around Y by yaw
      const ry = v * cTilt - w * sTilt;
      const rz = v * sTilt + w * cTilt;
      return [cx + u * cYaw - rz * sYaw, cy + ry, cz + u * sYaw + rz * cYaw];
    };
    const halfSpread = Math.PI / Math.max(4, petals) * 0.62;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const c1 = Math.cos(a + halfSpread), s1 = Math.sin(a + halfSpread);
      const c2 = Math.cos(a - halfSpread), s2 = Math.sin(a - halfSpread);
      const midR = r * 0.62, cup = r * 0.18;
      mb.addQuad(
        pt(ca * r * 0.10, 0, sa * r * 0.10),
        pt(c1 * midR, cup * 0.6, s1 * midR),
        pt(ca * r, cup, sa * r),
        pt(c2 * midR, cup * 0.6, s2 * midR),
        color, 0, [0, 1, 0]
      );
    }
    if (centerColor) {
      const ctr = pt(0, r * 0.12, 0);
      mb.addOrganicOval(ctr[0], ctr[1], ctr[2], r * 0.28, r * 0.18, r * 0.28, centerColor);
    }
  }

  function addFlower(mb, x, y, z, id, attach) {
    const fid = String(id || '');
    const stemGreen = [0.24, 0.50, 0.16, 1];
    const leafGreen = [0.20, 0.48, 0.15, 1];
    const white = [0.97, 0.96, 0.90, 1];
    const pink = [0.97, 0.68, 0.78, 1];
    const lilac = [0.68, 0.52, 0.88, 1];
    const scarlet = [0.89, 0.20, 0.16, 1];
    const magenta = [0.88, 0.16, 0.48, 1];
    const golden = [0.97, 0.74, 0.10, 1];
    const brownDisc = [0.26, 0.15, 0.08, 1];
    const yaw = (attach && Number.isFinite(attach.angle)) ? attach.angle : 0;

    // 1. Attached directly to a real branch / canopy / vine / shrub of a host plant
    if (attach && attach.attached) {
      if (attach.branchPt && Math.hypot(attach.branchPt[0] - x, attach.branchPt[1] - y, attach.branchPt[2] - z) < 0.45) {
        mb.addBranch(attach.branchPt, [x, y, z], 0.005, 0.003, 3, stemGreen);
      }
      if (/maracuja/.test(fid)) {
        // Passiflora edulis (~8 cm Ø): 5 cream sepals/petals + violet corona + central pistil
        drawPetalRing(mb, x, y, z, 0.042, 5, white, null, 0.45, yaw);
        drawPetalRing(mb, x, y + 0.006, z, 0.028, 8, [0.46, 0.20, 0.72, 1], [0.76, 0.84, 0.22, 1], 0.45, yaw + 0.3);
        return y + 0.055;
      }
      if (/pessegueiro/.test(fid)) {
        // Prunus persica (~3.5 cm Ø): delicate 3-blossom rosy-pink spray along the twig
        for (let k = 0; k < 3; k++) {
          const ox = Math.cos(yaw + k * 2.1) * 0.028, oz = Math.sin(yaw + k * 2.1) * 0.028, oy = (k - 1) * 0.016;
          drawPetalRing(mb, x + ox, y + oy, z + oz, 0.019, 5, pink, amber, 0.55, yaw + k);
        }
        return y + 0.048;
      }
      if (/jurubeba/.test(fid)) {
        // Solanum paniculatum (~2.6 cm Ø): lilac 5-point star cluster with yellow anther cones
        for (let k = 0; k < 3; k++) {
          const ox = Math.cos(yaw + k * 2.1) * 0.022, oz = Math.sin(yaw + k * 2.1) * 0.022, oy = k * 0.014;
          drawPetalRing(mb, x + ox, y + oy, z + oz, 0.014, 5, lilac, golden, 0.45, yaw + k);
        }
        return y + 0.046;
      }
      if (/jasmim/.test(fid)) {
        // Jasminum polyanthum (~2.4 cm Ø): starry white cluster with rosy buds
        for (let k = 0; k < 4; k++) {
          const ox = Math.cos(yaw + k * 1.57) * 0.022, oz = Math.sin(yaw + k * 1.57) * 0.022, oy = (k % 2) * 0.016;
          drawPetalRing(mb, x + ox, y + oy, z + oz, 0.013, 5, k === 3 ? pink : white, golden, 0.50, yaw + k * 0.7);
        }
        return y + 0.045;
      }
      // Pyrus / Prunus white orchard blossom corymb (flor-pereira, florada-ameixeira, cacho-floral-ameixeira: ~3 cm Ø each)
      for (let k = 0; k < 4; k++) {
        const a = yaw + k * 1.57;
        const ox = Math.cos(a) * 0.026, oz = Math.sin(a) * 0.026, oy = (k % 2) * 0.018 - 0.008;
        mb.addBranch([x, y - 0.015, z], [x + ox, y + oy, z + oz], 0.0025, 0.0018, 3, stemGreen);
        drawPetalRing(mb, x + ox, y + oy, z + oz, 0.017, 5, white, amber, 0.48, a);
      }
      return y + 0.052;
    }

    // 2. Standalone botanical flower species (true-to-life plant height & proportional bloom diameter)
    if (/girassol/.test(fid)) {
      mb.addBranch([x, y, z], [x, y + 1.28, z], 0.016, 0.010, 5, stemGreen);
      for (let l = 0; l < 4; l++) {
        const a = l * 1.7 + 0.3, ly = y + 0.38 + l * 0.20;
        mb.addTri([x, ly, z], [x + Math.cos(a + 0.35) * 0.13, ly + 0.05, z + Math.sin(a + 0.35) * 0.13],
          [x + Math.cos(a) * 0.20, ly - 0.02, z + Math.sin(a) * 0.20], leafGreen, 0, [0, 1, 0]);
      }
      drawPetalRing(mb, x, y + 1.29, z + 0.02, 0.095, 10, golden, brownDisc, 0.75, 0.4);
      return y + 1.38;
    }
    if (/mamoeiro/.test(fid)) {
      const h = 1.82;
      mb.addBranch([x, y, z], [x, y + h, z], 0.055, 0.036, 6, [0.48, 0.50, 0.34, 1]);
      for (let f = 0; f < 6; f++) {
        const a = (f / 6) * Math.PI * 2;
        const tip = [x + Math.cos(a) * 0.52, y + h + 0.12, z + Math.sin(a) * 0.52];
        mb.addBranch([x, y + h - 0.06, z], tip, 0.012, 0.006, 3, stemGreen);
        mb.addOrganicOval(tip[0], tip[1], tip[2], 0.16, 0.04, 0.14, leafGreen);
      }
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1;
        drawPetalRing(mb, x + Math.cos(a) * 0.06, y + h - 0.18 + k * 0.04, z + Math.sin(a) * 0.06, 0.020, 5, cream, golden, 0.85, a);
      }
      return y + h - 0.08;
    }
    if (/romazeira/.test(fid)) {
      for (let s = 0; s < 4; s++) {
        const a = s * 1.57 + 0.4;
        const tip = [x + Math.cos(a) * 0.36, y + 1.05 + (s % 2) * 0.18, z + Math.sin(a) * 0.36];
        mb.addBranch([x, y, z], tip, 0.018, 0.007, 4, [0.38, 0.28, 0.18, 1]);
        mb.addOrganicOval(tip[0], tip[1] - 0.06, tip[2], 0.18, 0.14, 0.18, leafGreen);
        if (s < 3) drawPetalRing(mb, tip[0] + Math.cos(a) * 0.06, tip[1] + 0.03, tip[2] + Math.sin(a) * 0.06, 0.022, 6, scarlet, golden, 0.55, a);
      }
      return y + 1.24;
    }
    if (/bromelia/.test(fid)) {
      for (let b = 0; b < 7; b++) {
        const a = (b / 7) * Math.PI * 2;
        mb.addTri([x, y + 0.03, z], [x + Math.cos(a + 0.25) * 0.12, y + 0.15, z + Math.sin(a + 0.25) * 0.12],
          [x + Math.cos(a) * 0.24, y + 0.10, z + Math.sin(a) * 0.24], [0.24, 0.46, 0.18, 1], 0, [0, 1, 0]);
      }
      mb.addBranch([x, y + 0.05, z], [x, y + 0.28, z], 0.012, 0.008, 4, scarlet);
      mb.addOrganicOval(x, y + 0.28, z, 0.042, 0.065, 0.042, [0.92, 0.24, 0.34, 1]);
      return y + 0.36;
    }
    if (/gladiolo/.test(fid)) {
      for (let l = 0; l < 4; l++) {
        const a = l * 1.55;
        mb.addTri([x, y, z], [x + Math.cos(a + 0.2) * 0.05, y + 0.25, z + Math.sin(a + 0.2) * 0.05],
          [x + Math.cos(a) * 0.09, y + 0.48, z + Math.sin(a) * 0.09], leafGreen, 0, [0, 1, 0]);
      }
      mb.addBranch([x, y, z], [x, y + 0.80, z], 0.009, 0.005, 4, stemGreen);
      for (let f = 0; f < 5; f++) {
        const fy = y + 0.48 + f * 0.075, side = (f % 2 === 0 ? 1 : -1) * 0.025;
        drawPetalRing(mb, x + side, fy, z, 0.028, 5, golden, amber, 0.9, f * 0.5);
      }
      return y + 0.86;
    }
    if (/acucena|amarilis/.test(fid)) {
      for (let l = 0; l < 4; l++) {
        const a = l * 1.57;
        mb.addTri([x, y, z], [x + Math.cos(a + 0.22) * 0.08, y + 0.14, z + Math.sin(a + 0.22) * 0.08],
          [x + Math.cos(a) * 0.20, y + 0.18, z + Math.sin(a) * 0.20], leafGreen, 0, [0, 1, 0]);
      }
      mb.addBranch([x, y, z], [x, y + 0.44, z], 0.010, 0.008, 4, stemGreen);
      drawPetalRing(mb, x + 0.03, y + 0.45, z, 0.058, 6, scarlet, golden, 0.85, 0.3);
      drawPetalRing(mb, x - 0.03, y + 0.44, z, 0.054, 6, scarlet, golden, 0.85, 3.4);
      return y + 0.52;
    }
    if (/lirio|hemerocalis/.test(fid)) {
      for (let l = 0; l < 6; l++) {
        const a = l * 1.05;
        mb.addTri([x, y, z], [x + Math.cos(a + 0.18) * 0.09, y + 0.18, z + Math.sin(a + 0.18) * 0.09],
          [x + Math.cos(a) * 0.22, y + 0.12, z + Math.sin(a) * 0.22], leafGreen, 0, [0, 1, 0]);
      }
      for (let k = 0; k < 2; k++) {
        const ox = (k === 0 ? 0.05 : -0.05), oz = (k === 0 ? 0.03 : -0.04);
        mb.addBranch([x, y, z], [x + ox, y + 0.48 + k * 0.05, z + oz], 0.007, 0.005, 4, stemGreen);
        drawPetalRing(mb, x + ox, y + 0.49 + k * 0.05, z + oz, 0.048, 6, golden, amber, 0.45, k * 2.2);
      }
      return y + 0.58;
    }
    if (/moreia/.test(fid)) {
      for (let l = 0; l < 5; l++) {
        const a = l * 1.25;
        mb.addTri([x, y, z], [x + Math.cos(a + 0.15) * 0.07, y + 0.22, z + Math.sin(a + 0.15) * 0.07],
          [x + Math.cos(a) * 0.18, y + 0.26, z + Math.sin(a) * 0.18], leafGreen, 0, [0, 1, 0]);
      }
      for (let k = 0; k < 2; k++) {
        const ox = (k ? -0.05 : 0.05);
        mb.addBranch([x, y, z], [x + ox, y + 0.45, z], 0.005, 0.004, 3, stemGreen);
        drawPetalRing(mb, x + ox, y + 0.46, z, 0.028, 6, cream, [0.46, 0.12, 0.16, 1], 0.25, k * 2.1);
      }
      return y + 0.52;
    }
    if (/mirra|coleus/.test(fid)) {
      const isMirra = /mirra/.test(fid);
      const bh = isMirra ? 0.62 : 0.34;
      const bushCol = isMirra ? [0.34, 0.56, 0.30, 1] : [0.44, 0.14, 0.24, 1];
      const spikeCol = isMirra ? [0.84, 0.78, 0.94, 1] : [0.68, 0.62, 0.90, 1];
      mb.addOrganicOval(x, y + bh * 0.45, z, bh * 0.46, bh * 0.42, bh * 0.46, bushCol);
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1, r = bh * 0.22;
        const bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r;
        mb.addBranch([bx, y + bh * 0.65, bz], [bx, y + bh + 0.11, bz], 0.011, 0.004, 4, spikeCol);
      }
      return y + bh + 0.14;
    }
    // Compact bedding & succulent blooms (cravina, amor-perfeito, onze-horas, flor-estrela-orbea)
    const isOrbea = /orbea|estrela/.test(fid);
    const isPansy = /amor-perfeito/.test(fid);
    const isPortulaca = /onze-horas/.test(fid);
    const bushH = isOrbea || isPortulaca ? 0.09 : isPansy ? 0.14 : 0.20;
    const bloomR = isOrbea ? 0.028 : isPansy ? 0.019 : isPortulaca ? 0.017 : 0.020;
    const petalCol = isOrbea ? [0.92, 0.80, 0.46, 1] : isPansy ? [0.46, 0.22, 0.72, 1] : magenta;
    const centerCol = isOrbea ? [0.46, 0.12, 0.14, 1] : golden;
    mb.addOrganicOval(x, y + bushH * 0.45, z, 0.13, bushH * 0.48, 0.13, leafGreen);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.09, r = 0.055;
      const bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r;
      mb.addBranch([x, y + bushH * 0.4, z], [bx, y + bushH + 0.02, bz], 0.004, 0.003, 3, stemGreen);
      drawPetalRing(mb, bx, y + bushH + 0.025, bz, bloomR, 5, petalCol, centerCol, 0.28, a);
    }
    return y + bushH + 0.06;
  }

  function addFruit(mb, x, y, z, id, attach) {
    const fid = String(id || '');
    const stemCol = [0.32, 0.24, 0.14, 1];
    const leafGreen = [0.20, 0.48, 0.15, 1];

    // 1. Standalone fruit species without an orchard inventory host (romã, mamão, morango)
    if (!attach || !attach.attached) {
      if (/mamao/.test(fid)) {
        const h = 1.90;
        mb.addBranch([x, y, z], [x, y + h, z], 0.060, 0.040, 6, [0.48, 0.50, 0.34, 1]);
        for (let f = 0; f < 6; f++) {
          const a = (f / 6) * Math.PI * 2;
          const tip = [x + Math.cos(a) * 0.55, y + h + 0.12, z + Math.sin(a) * 0.55];
          mb.addBranch([x, y + h - 0.06, z], tip, 0.013, 0.006, 3, leafGreen);
          mb.addOrganicOval(tip[0], tip[1], tip[2], 0.17, 0.04, 0.15, leafGreen);
        }
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          const col = p % 2 === 0 ? [0.48, 0.66, 0.16, 1] : [0.84, 0.64, 0.14, 1];
          mb.addOrganicOval(x + Math.cos(a) * 0.09, y + h - 0.26 - (p % 2) * 0.08, z + Math.sin(a) * 0.09, 0.052, 0.082, 0.052, col);
        }
        return y + h - 0.18;
      }
      if (/morango/.test(fid)) {
        mb.addOrganicOval(x, y + 0.065, z, 0.15, 0.065, 0.15, leafGreen);
        for (let m = 0; m < 4; m++) {
          const a = m * 1.57 + 0.4;
          const mx = x + Math.cos(a) * 0.085, mz = z + Math.sin(a) * 0.085;
          mb.addOrganicOval(mx, y + 0.05, mz, 0.015, 0.019, 0.015, [0.88, 0.12, 0.16, 1]);
          mb.addOrganicOval(mx, y + 0.066, mz, 0.013, 0.005, 0.013, leafGreen);
        }
        return y + 0.14;
      }
      if (/roma/.test(fid)) {
        for (let s = 0; s < 3; s++) {
          const a = s * 2.1 + 0.2;
          const tip = [x + Math.cos(a) * 0.30, y + 0.96 + (s % 2) * 0.14, z + Math.sin(a) * 0.30];
          mb.addBranch([x, y, z], tip, 0.017, 0.007, 4, stemCol);
          mb.addOrganicOval(tip[0], tip[1], tip[2], 0.17, 0.13, 0.17, leafGreen);
          if (s < 2) {
            mb.addOrganicOval(tip[0] + Math.cos(a) * 0.08, tip[1] - 0.04, tip[2] + Math.sin(a) * 0.08, 0.042, 0.042, 0.042, [0.78, 0.14, 0.16, 1]);
          }
        }
        return y + 1.12;
      }
    }

    // 2. Attached fruit directly on host plant's branch / cordon / pseudostem
    const pedicelTop = (attach && attach.branchPt && Math.hypot(attach.branchPt[0] - x, attach.branchPt[1] - y, attach.branchPt[2] - z) < 0.42)
      ? attach.branchPt
      : [x, y + 0.045, z];
    mb.addBranch(pedicelTop, [x, y + 0.022, z], 0.004, 0.0025, 3, stemCol);

    if (/pera/.test(fid)) {
      // Pyriform pear (~9 cm tall x 6.5 cm wide): tapering neck + plump belly
      const pearCol = [0.74, 0.78, 0.26, 1];
      mb.addOrganicOval(x, y + 0.016, z, 0.020, 0.024, 0.020, pearCol);
      mb.addOrganicOval(x, y - 0.018, z, 0.033, 0.034, 0.033, pearCol);
      return y + 0.05;
    }
    if (/abacate/.test(fid)) {
      const avCol = [0.18, 0.42, 0.14, 1];
      mb.addOrganicOval(x, y + 0.018, z, 0.024, 0.028, 0.024, avCol);
      mb.addOrganicOval(x, y - 0.024, z, 0.040, 0.042, 0.040, avCol);
      return y + 0.06;
    }
    if (/carambola/.test(fid)) {
      // 5-ribbed golden starfruit (~10 cm tall x 7 cm wide)
      const starCol = [0.94, 0.78, 0.14, 1];
      for (let r = 0; r < 5; r++) {
        const a = (r / 5) * Math.PI * 2;
        mb.addOrganicOval(x + Math.cos(a) * 0.016, y - 0.012, z + Math.sin(a) * 0.016, 0.018, 0.048, 0.018, starCol);
      }
      return y + 0.055;
    }
    if (/banana/.test(fid)) {
      // Hanging banana bunch (~32 cm long) + purple bell heart
      const banCol = [0.78, 0.80, 0.18, 1];
      mb.addBranch(pedicelTop, [x, y - 0.28, z], 0.018, 0.012, 4, [0.30, 0.42, 0.14, 1]);
      for (let tier = 0; tier < 3; tier++) {
        const ty = y - 0.04 - tier * 0.085;
        for (let b = 0; b < 5; b++) {
          const a = (b / 5) * Math.PI * 2 + tier * 0.4;
          mb.addOrganicOval(x + Math.cos(a) * 0.065, ty, z + Math.sin(a) * 0.065, 0.022, 0.042, 0.022, banCol);
        }
      }
      mb.addOrganicOval(x, y - 0.34, z, 0.036, 0.068, 0.036, [0.46, 0.10, 0.20, 1]);
      return y + 0.06;
    }
    if (/uva/.test(fid)) {
      // Pendant conical grape cluster (~13 cm long)
      const grapeCol = [0.68, 0.28, 0.44, 1];
      for (let row = 0; row < 4; row++) {
        const cnt = Math.max(1, 4 - row), rad = 0.028 * (1 - row * 0.24), gy = y - row * 0.026;
        for (let g = 0; g < cnt; g++) {
          const a = (g / cnt) * Math.PI * 2 + row * 0.8;
          mb.addOrganicOval(x + Math.cos(a) * rad, gy, z + Math.sin(a) * rad, 0.011, 0.012, 0.011, grapeCol);
        }
      }
      return y + 0.045;
    }
    if (/inga/.test(fid)) {
      // Long hanging twisted Ingá-Cipó pod (~38 cm)
      mb.addBranch([x, y, z], [x + 0.04, y - 0.19, z + 0.02], 0.016, 0.014, 5, [0.42, 0.56, 0.18, 1]);
      mb.addBranch([x + 0.04, y - 0.19, z + 0.02], [x + 0.01, y - 0.38, z - 0.02], 0.014, 0.010, 5, [0.46, 0.58, 0.20, 1]);
      return y + 0.05;
    }
    if (/amora/.test(fid)) {
      for (let b = 0; b < 3; b++) {
        const a = b * 2.1;
        mb.addOrganicOval(x + Math.cos(a) * 0.018, y - b * 0.010, z + Math.sin(a) * 0.018, 0.010, 0.020, 0.010,
          b === 2 ? [0.62, 0.10, 0.18, 1] : [0.15, 0.06, 0.18, 1]);
      }
      return y + 0.04;
    }
    if (/kinkan/.test(fid)) {
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1;
        mb.addOrganicOval(x + Math.cos(a) * 0.020, y - k * 0.008, z + Math.sin(a) * 0.020, 0.013, 0.019, 0.013, [0.96, 0.52, 0.06, 1]);
      }
      return y + 0.04;
    }
    if (/limao/.test(fid)) {
      for (let k = 0; k < 2; k++) {
        mb.addOrganicOval(x + (k ? 0.024 : -0.010), y - k * 0.016, z + (k ? 0.012 : 0), 0.023, 0.027, 0.023, [0.44, 0.72, 0.16, 1]);
      }
      return y + 0.045;
    }
    if (/ameixa/.test(fid)) {
      for (let k = 0; k < 2; k++) {
        mb.addOrganicOval(x + (k ? 0.026 : -0.012), y - k * 0.014, z + (k ? 0.014 : 0), 0.024, 0.027, 0.024, [0.66, 0.12, 0.24, 1]);
      }
      return y + 0.045;
    }
    if (/pessego/.test(fid)) {
      for (let k = 0; k < 2; k++) {
        mb.addOrganicOval(x + (k ? 0.034 : -0.016), y - k * 0.016, z + (k ? 0.016 : 0), 0.034, 0.035, 0.034, [0.95, 0.62, 0.42, 1]);
      }
      return y + 0.05;
    }
    if (/bergamota|tangerina/.test(fid)) {
      // Oblate tangerine (~7.4 cm wide x 6.0 cm tall)
      mb.addOrganicOval(x, y - 0.008, z, 0.037, 0.030, 0.037, [0.96, 0.44, 0.06, 1]);
      mb.addOrganicOval(x, y + 0.020, z, 0.008, 0.004, 0.008, leafGreen);
      return y + 0.048;
    }
    // Citrus sinensis oranges (bahia, valencia, laranja-lima, laranja-sanguinea) & generic orchard fruit (~7.8 cm Ø)
    const orangeCol = /sanguinea/.test(fid) ? [0.84, 0.24, 0.10, 1]
      : /laranja-lima/.test(fid) ? [0.92, 0.77, 0.18, 1]
      : [0.95, 0.53, 0.08, 1];
    mb.addOrganicOval(x, y - 0.010, z, 0.039, 0.040, 0.039, orangeCol);
    mb.addOrganicOval(x, y + 0.028, z, 0.009, 0.004, 0.009, leafGreen);
    if (/colheita/.test(fid)) {
      mb.addOrganicOval(x + 0.052, y - 0.026, z + 0.026, 0.036, 0.037, 0.036, orangeCol);
    }
    return y + 0.052;
  }

  // Illustrative game sizes, with a small allowance for visibility. The source
  // meshes have different nominal spans (e.g. 54 cm butterfly, 62 cm moth).
  const bodyScale = {
    mushroom: 0.32, shelf: 0.65, toad: 0.36, caterpillar: 0.13,
    stick: 0.34, mantis: 0.21, hopper: 0.16, bug: 0.07, beetle: 0.11,
    bee: 0.11, fly: 0.06, damselfly: 0.15
  };
  function organismScale(kind, id) {
    if (kind === 'butterfly') return (/pixixica/.test(id) ? 4 : /azul-relampago/.test(id) ? 12 : 8) / 54;
    if (kind === 'moth') return (/imperial|citheronia|rothschildia/.test(id) ? 14 : 6) / 62;
    if (kind === 'bird') return /garca|colhereiro/.test(id) ? 1 : /tucano|pavo/.test(id) ? 0.68 : /sabia/.test(id) ? 0.36 : 0.25;
    if (kind === 'spider') return id.includes('caranguejeira') ? 0.35 : 0.11;
    if (kind === 'beetle' && /rinoceronte|chifre/.test(id)) return 0.18;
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
      const index = Math.max(0, wingNames.indexOf(id));
      const span = kind === 'moth' ? 0.31 : 0.27;
      const body = /imperial|citheronia/.test(id) ? amber : dark;
      oval(0, 0, 0, 0.021, 0.023, 0.125, body);
      oval(0, 0.008, -0.104, 0.031, 0.029, 0.03, body);
      for (const s of [-1, 1]) {
        const tip = point(0.067 * s, 0.065, -0.192);
        rod(point(0, 0.012, -0.104), tip, 0.005);
        mb.addJewel(...tip, 0.006 * scale, 1, dark, 0);
        // The shader pivots only the outer vertices, keeping the hinge on the thorax.
        const corner = (outer, side) => point(s * outer * span, -side * 0.068, side * span * 0.76);
        mb.addNatureQuad(corner(0, 1), corner(1, 1), corner(1, -1), corner(0, -1),
          index % 8, 4 + Math.floor(index / 8), 8, phase, s * span * scale, true);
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

    const color = /dourad|mamangava/.test(id) ? amber : /prata/.test(id) ? [0.76, 0.79, 0.75, 1] :
      /verde|louva|abracris/.test(id) ? green : /argia/.test(id) ? [0.23, 0.62, 0.89, 1] :
      /manchado|spartocera/.test(id) ? [0.92, 0.32, 0.13, 1] : dark;
    const w = stick || kind === 'damselfly' ? 0.019 : 0.071;
    oval(0, 0, 0.05, w, w, stick || kind === 'damselfly' ? 0.21 : 0.112, color);
    oval(0, 0.01, -0.075, w * 0.8, w * 0.8, 0.058, dark);
    if (id.includes('rinoceronte')) rod(point(0, 0, -0.10), point(0, 0.08, -0.19), 0.026);
    for (const s of [-1, 1]) {
      if (!spider) rod(point(0, 0, -0.11), point(s * 0.078, 0.07, -0.19), 0.005);
      if (kind === 'beetle' || kind === 'bug') {
        oval(s * 0.036, 0.03, 0.05, 0.036, 0.05, 0.096, color);
        if (id.includes('manchado')) oval(s * 0.045, 0.078, 0.055, 0.016, 0.008, 0.022, dark);
      }
      for (let leg = 0; leg < (spider ? 4 : 3); leg++) {
        const t = leg - (spider ? 1.5 : 1);
        const high = kind === 'hopper' && leg === 2;
        const knee = point(s * 0.1, high ? 0.14 : 0.047, t * 0.098);
        rod(point(0, 0, t * 0.04), knee, high ? 0.027 : 0.012, color);
        rod(knee, point(s * (spider ? 0.22 : 0.15), -0.072, t * 0.15), 0.01);
      }
      if (flying) for (let i = 0; i < (kind === 'fly' ? 1 : 2); i++) {
        mb.addTri(point(0, 0.028, 0), point(s * 0.23, 0.09, i * 0.12 - 0.04),
          point(s * 0.17, 0.08, i * 0.12 + 0.05), [0.68, 0.85, 0.88, 0.78], 19, [0, 1, 0]);
      }
    }
    return y + Math.max(0.06, 0.24 * scale);
  }

  return { leaves, leafType, createAtlas, addSprays, addBlossom, kindOf, addOrganism, addFlower, addFruit };
});
