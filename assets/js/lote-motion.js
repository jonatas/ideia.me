/* Unified Anthropode Motion, Mirror Yoga & Dance Engine for /lote/
 * Pure, zero-dependency kinematics mapping all 76 poses from /js/yoga-poses.js
 * plus Maya dog behaviors, Kid idle animations, Ant hexapod motions, and dances
 * onto a shared GPU-ready joint vector (uMotion, uYogaA..D).
 * Compatible with both browser (window.LoteMotion) and Node.js testing.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.LoteMotion = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DEG = Math.PI / 180;
  var TAU = Math.PI * 2;

  function clamp(v, lo, hi) {
    var n = Number(v);
    if (!Number.isFinite(n)) return lo;
    return n < lo ? lo : (n > hi ? hi : n);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // Numeric IDs match POSE_SHADER in assets/js/lote-3d-diorama.js.
  var MAYA_ACTIONS = [
    { id: 'roll',       code: 1,  emoji: '🔄', duration: 4.8, label: { en: 'Side Lean',   pt: 'Alongar Lado' }, activity: { en: 'stretching gently to the side',    pt: 'alongando de lado com calma' } },
    { id: 'bark',       code: 2,  emoji: '🔊', duration: 3.6, label: { en: 'Bark',        pt: 'Latir' },        activity: { en: 'barking softly: Woof!',            pt: 'latindo alegre: Au!' } },
    { id: 'wag',        code: 3,  emoji: '💨', duration: 4.6, label: { en: 'Tail Swing',  pt: 'Rabo' },         activity: { en: 'wagging her tail gently',          pt: 'abanando o rabo com calma' } },
    { id: 'circle',     code: 4,  emoji: '🌀', duration: 5.2, label: { en: 'Circle',      pt: 'Volta' },        activity: { en: 'walking a calm small loop',        pt: 'dando uma voltinha calma' } },
    { id: 'scratch',    code: 5,  emoji: '🦵', duration: 4.4, label: { en: 'Scratch',     pt: 'Coçar' },        activity: { en: 'scratching her ear gently',        pt: 'se coçando devagar' } },
    { id: 'sniff',      code: 6,  emoji: '👃', duration: 6.0, label: { en: 'Sniff',       pt: 'Farejar' },      activity: { en: 'sniffing tiny bugs on the grass',  pt: 'farejando bichinhos no chão' } },
    { id: 'rest',       code: 7,  emoji: '😌', duration: 7.5, label: { en: 'Rest',        pt: 'Descansar' },    activity: { en: 'resting calmly on the slope',      pt: 'descansando atenta no relevo' } },
    { id: 'downdog',    code: 8,  emoji: '🧘', duration: 7.0, label: { en: 'Adho Mukha',  pt: 'Adho Mukha' },   activity: { en: 'practicing Adho Mukha (Down Dog)', pt: 'fazendo Adho Mukha (Cão Baixo)' } },
    { id: 'updog',      code: 9,  emoji: '☀️', duration: 6.5, label: { en: 'Up Dog',      pt: 'Cão Cima' },     activity: { en: 'stretching upward (Up Dog)',       pt: 'fazendo Urdhva Mukha (Cão Cima)' } },
    { id: 'chaturanga', code: 23, emoji: '💪', duration: 6.5, label: { en: 'Chaturanga',  pt: 'Chaturanga' },   activity: { en: 'holding a steady Chaturanga',      pt: 'fazendo Chaturanga firme no relevo' } }
  ];

  // Calm, grounded quadruped yoga & rest rotation (no frantic spinning or upside-down flips!)
  var MAYA_IDLE_CYCLE = ['downdog', 'chaturanga', 'updog', 'sniff', 'rest'];

  var KID_IDLE_ACTIONS = [
    { id: 'look-around', code: 10, emoji: '👀', duration: 5.2, label: { en: 'Look Around', pt: 'Olhar' },       activity: { en: 'looking around curiously',     pt: 'olhando ao redor curioso' } },
    { id: 'wave',        code: 11, emoji: '👋', duration: 4.0, label: { en: 'Wave',        pt: 'Acenar' },      activity: { en: 'waving hello to friends!',     pt: 'acenando olá aos amigos!' } },
    { id: 'toe-bounce',  code: 12, emoji: '🤸', duration: 4.6, label: { en: 'Bounce',      pt: 'Saltinho' },    activity: { en: 'bouncing playfully on toes',   pt: 'pulando leve nas pontas dos pés' } },
    { id: 'stretch',     code: 13, emoji: '🙌', duration: 4.8, label: { en: 'Stretch',     pt: 'Espreguiçar' }, activity: { en: 'reaching up to stretch!',      pt: 'espreguiçando até o céu!' } },
    { id: 'kick-pebble', code: 14, emoji: '👟', duration: 4.4, label: { en: 'Kick Pebble', pt: 'Chutinho' },    activity: { en: 'kicking an imaginary pebble',  pt: 'chutando uma pedrinha imaginária' } },
    { id: 'spin-peek',   code: 15, emoji: '🌀', duration: 3.8, label: { en: 'Twirl',       pt: 'Girinho' },     activity: { en: 'twirling happily!',            pt: 'dando um girinho feliz!' } },
    { id: 'arm-swing',   code: 16, emoji: '💫', duration: 4.6, label: { en: 'Arm Swing',   pt: 'Balanço' },     activity: { en: 'swinging arms playfully',      pt: 'balançando os braços alegre' } },
    { id: 'sit-stairs',  code: 17, emoji: '🪜', duration: 999, label: { en: 'Sit on Steps', pt: 'Sentar na Escada' }, activity: { en: 'sitting on the steps in front of the house', pt: 'sentado na escada em frente à casa' } }
  ];

  // Calm, minimal idle rotation (manual triggers still have access to all KID_IDLE_ACTIONS!)
  var KID_IDLE_CYCLE = ['look-around', 'stretch', 'wave'];

  var ANT_IDLE_ACTIONS = [
    { id: 'antenna-scan', code: 18, emoji: '📡', duration: 4.4, label: { en: 'Feelers',    pt: 'Antenas' },    activity: { en: 'scanning scents with antennae', pt: 'farejando com as antenas' } },
    { id: 'rear-wave',    code: 19, emoji: '🙌', duration: 4.0, label: { en: 'Rear Wave',  pt: 'Aceno' },      activity: { en: 'rearing up to wave front legs', pt: 'erguendo as patinhas da frente' } },
    { id: 'gaster-bob',   code: 20, emoji: '🎵', duration: 4.2, label: { en: 'Gaster Bob', pt: 'Balanço' },    activity: { en: 'bobbing gaster to the breeze',  pt: 'balançando o abdômen na brisa' } },
    { id: 'groom-legs',   code: 21, emoji: '✨', duration: 4.5, label: { en: 'Groom',      pt: 'Limpar' },     activity: { en: 'grooming tidy front legs',      pt: 'limpando as patinhas da frente' } },
    { id: 'tiny-hop',     code: 22, emoji: '⚡', duration: 3.6, label: { en: 'Tiny Hop',   pt: 'Pulinho' },    activity: { en: 'doing a tiny joyful bounce',    pt: 'dando um pulinho feliz' } }
  ];

  var ANT_IDLE_CYCLE = ['antenna-scan', 'gaster-bob', 'rear-wave', 'groom-legs', 'tiny-hop'];

  var DANCE_MODES = [
    { id: 'flow',   code: 30, emoji: '🌊', bpm: 96,  unlockAt: 0, label: { en: 'Yoga Flow', pt: 'Fluxo Yoga' },   desc: { en: 'Smooth rhythmic pose transitions',  pt: 'Transições fluidas de yoga no ritmo' } },
    { id: 'bounce', code: 31, emoji: '💃', bpm: 122, unlockAt: 0, label: { en: 'Bounce',    pt: 'Saltinho' },     desc: { en: 'Joyful Brazilian hip & paw bounce', pt: 'Balanço alegre de quadril e patas' } },
    { id: 'mirror', code: 34, emoji: '🪞', bpm: 100, unlockAt: 0, label: { en: 'Mirror',    pt: 'Espelho' },      desc: { en: 'Kid, Maya & Ant mirror your pose!', pt: 'Criança, Maya e Formiga te espelham!' } },
    { id: 'wave',   code: 32, emoji: '〰', bpm: 108, unlockAt: 3, label: { en: 'Body Wave', pt: 'Onda' },         desc: { en: 'Travelling spine, arm & tail wave', pt: 'Onda viajando do corpo à cauda' } },
    { id: 'twirl',  code: 33, emoji: '🌀', bpm: 128, unlockAt: 5, label: { en: 'Twirl',     pt: 'Festa Giro' },   desc: { en: 'Spinning party twirls & jumps!',    pt: 'Giros alegres e pulos em festa!' } }
  ];

  var FLOW_POSE_SEQUENCE = [
    {
      id: 'tadasana',
      vars: { '--fig-rot': 0, '--fig-x': 0, '--fig-y': 0, '--ub-rot': 0, '--head-rot': 0, '--la-rot': 0, '--le-rot': 0, '--ra-rot': 0, '--re-rot': 0, '--ll-rot': 0, '--lk-rot': 0, '--rl-rot': 0, '--rk-rot': 0 }
    },
    {
      id: 'urdhva-hastasana',
      vars: { '--fig-rot': 0, '--fig-x': 0, '--fig-y': 0, '--ub-rot': 0, '--head-rot': -20, '--la-rot': 180, '--le-rot': 0, '--ra-rot': 180, '--re-rot': 0, '--ll-rot': 0, '--lk-rot': 0, '--rl-rot': 0, '--rk-rot': 0 }
    },
    {
      id: 'utkatasana',
      vars: { '--fig-rot': 0, '--fig-x': 0, '--fig-y': 32, '--ub-rot': 45, '--head-rot': -20, '--la-rot': 135, '--le-rot': 0, '--ra-rot': 135, '--re-rot': 0, '--ll-rot': -45, '--lk-rot': 45, '--rl-rot': -45, '--rk-rot': 45 }
    },
    {
      id: 'vrksasana',
      vars: { '--fig-rot': 0, '--fig-x': 0, '--fig-y': 0, '--ub-rot': 0, '--head-rot': 0, '--la-rot': -135, '--le-rot': -90, '--ra-rot': 135, '--re-rot': 90, '--ll-rot': 0, '--lk-rot': 0, '--rl-rot': 60, '--rk-rot': -120 }
    },
    {
      id: 'adho-mukha-svanasana',
      vars: { '--fig-rot': 0, '--fig-x': 0, '--fig-y': 38.6, '--ub-rot': 126, '--head-rot': 0, '--la-rot': 180, '--le-rot': 0, '--ra-rot': 180, '--re-rot': 0, '--ll-rot': 36, '--lk-rot': 0, '--rl-rot': 36, '--rk-rot': 0 }
    },
    {
      id: 'urdhva-mukha-svanasana',
      vars: { '--fig-rot': 0, '--fig-x': -50, '--fig-y': 140, '--ub-rot': 23, '--head-rot': -20, '--la-rot': -23, '--le-rot': 0, '--ra-rot': -23, '--re-rot': 0, '--ll-rot': 80, '--lk-rot': 0, '--rl-rot': 80, '--rk-rot': 0 }
    }
  ];

  var ACTION_BY_ID = {};
  MAYA_ACTIONS.concat(KID_IDLE_ACTIONS, ANT_IDLE_ACTIONS).forEach(function (a) {
    ACTION_BY_ID[a.id] = a;
  });

  var DANCE_BY_ID = {};
  DANCE_MODES.forEach(function (d) { DANCE_BY_ID[d.id] = d; });

  function getActionMeta(id) {
    return ACTION_BY_ID[id] || null;
  }

  function getDanceMeta(id) {
    return DANCE_BY_ID[id] || null;
  }

  function getActionCode(id) {
    var m = ACTION_BY_ID[id];
    return m ? m.code : 0;
  }

  function normalizeAngleDeg(deg) {
    var n = Number(deg);
    if (!Number.isFinite(n)) return 0;
    while (n > 180) n -= 360;
    while (n < -180) n += 360;
    return n;
  }

  // Resolves inheritance chains across all 76 poses in /js/yoga-poses.js
  function resolveYogaPoseVars(poseObj, allPoses, seen) {
    var defaults = {
      '--fig-rot': 0, '--fig-x': 0, '--fig-y': 0,
      '--ub-rot': 0, '--head-rot': 0,
      '--la-rot': 0, '--le-rot': 0,
      '--ra-rot': 0, '--re-rot': 0,
      '--ll-rot': 0, '--lk-rot': 0,
      '--rl-rot': 0, '--rk-rot': 0,
      '--torso-cx': 100
    };
    if (!poseObj) return defaults;
    var map = seen || {};
    var out = Object.assign({}, defaults);
    if (poseObj.inherit && !map[poseObj.inherit] && Array.isArray(allPoses)) {
      map[poseObj.inherit] = true;
      var parent = allPoses.find(function (p) { return p && p.id === poseObj.inherit; });
      if (parent) Object.assign(out, resolveYogaPoseVars(parent, allPoses, map));
    }
    if (poseObj.vars && typeof poseObj.vars === 'object') {
      Object.keys(poseObj.vars).forEach(function (k) {
        var val = Number(poseObj.vars[k]);
        if (Number.isFinite(val)) out[k] = val;
      });
    }
    return out;
  }

  // Helper: rotates a 2D (y, z) vector around the origin by angle theta in radians
  // Matches POSE_SHADER: +theta tilts UP (0,1) toward forward (-Z) and DOWN (0,-1) backward (+Z).
  function rotYZ(y, z, theta) {
    var c = Math.cos(theta);
    var s = Math.sin(theta);
    return [y * c + z * s, -y * s + z * c];
  }

  function makeZeroYogaFrame(species) {
    return {
      species: species || 'explorer',
      bodyPitch: 0,
      bodyRoll: 0,
      pelvisY: 0,
      ubPitch: 0,
      headPitch: 0,
      laRot: 0,
      leRot: 0,
      raRot: 0,
      reRot: 0,
      llRot: 0,
      lkRot: 0,
      rlRot: 0,
      rkRot: 0,
      hipsYaw: 0,
      tailBoost: 0,
      spinYaw: 0,
      circleOffsetX: 0,
      circleOffsetZ: 0,
      bounceY: 0
    };
  }

  // Maps any /js/yoga-poses.js pose (76 poses) onto the unified Anthropode 3D rig
  // for 'explorer' (biped kid), 'dog' (quadruped Maya), or 'ant' (hexapod ant).
  function retargetYogaToAnthropode(poseObj, species, allPoses) {
    var sp = species === 'dog' || species === 'maya' ? 'dog' : (species === 'ant' ? 'ant' : 'explorer');
    var v = resolveYogaPoseVars(poseObj, allPoses);
    var figRot = normalizeAngleDeg(v['--fig-rot']) * DEG;
    var figYpx = clamp(v['--fig-y'], -80, 220);
    var ubRot = normalizeAngleDeg(v['--ub-rot']) * DEG;
    var headRot = normalizeAngleDeg(v['--head-rot']) * DEG;
    var laRot = normalizeAngleDeg(v['--la-rot']) * DEG;
    var leRot = normalizeAngleDeg(v['--le-rot']) * DEG;
    var raRot = normalizeAngleDeg(v['--ra-rot']) * DEG;
    var reRot = normalizeAngleDeg(v['--re-rot']) * DEG;
    var llRot = normalizeAngleDeg(v['--ll-rot']) * DEG;
    var lkRot = normalizeAngleDeg(v['--lk-rot']) * DEG;
    var rlRot = normalizeAngleDeg(v['--rl-rot']) * DEG;
    var rkRot = normalizeAngleDeg(v['--rk-rot']) * DEG;
    var archBias = clamp((Number(v['--torso-cx']) - 100) / 80, -1, 1);

    // Derive universal Anthropode intent scalars from the 2D stickman pose
    var armLiftL = Math.max(0, -Math.cos(laRot)); // 0 down, +1 overhead
    var armLiftR = Math.max(0, -Math.cos(raRot));
    var armLiftAvg = (armLiftL + armLiftR) * 0.5;
    var isSupine = Math.abs(figRot) > 1.15;
    var isLow = figYpx > 105;
    var isForwardBow = ubRot > 1.1 && ubRot < 2.6;
    var isBackbend = ubRot < -0.55 || archBias > 0.35;
    var oneLegLift = Math.abs(Math.sin(llRot) - Math.sin(rlRot)) + Math.abs(Math.sin(lkRot) - Math.sin(rkRot)) * 0.5;

    if (sp === 'explorer') {
      // Exact Explorer proportions & contact radii matching buildExplorerOutfitActor:
      // hip y=0.34, knee y=0.195 (thigh 0.145, shin 0.195), waist y=0.36, shoulder y=0.558 (torso 0.198),
      // elbow y=0.460 (upperArm 0.098, forearm+hand 0.145), head center y=0.77 (radius 0.105).
      var hipY = 0.34;
      var lKnee = rotYZ(-0.145, 0, llRot);
      var lFootRel = rotYZ(-0.195, 0, llRot + lkRot);
      var rKnee = rotYZ(-0.145, 0, rlRot);
      var rFootRel = rotYZ(-0.195, 0, rlRot + rkRot);
      var shPt = rotYZ(0.198, 0, ubRot);
      var headCenter = rotYZ(0.410, 0, ubRot + headRot * 0.45);
      var lElb = rotYZ(-0.098, 0, ubRot + laRot);
      var lHand = rotYZ(-0.145, 0, ubRot + laRot + leRot);
      var rElb = rotYZ(-0.098, 0, ubRot + raRot);
      var rHand = rotYZ(-0.145, 0, ubRot + raRot + reRot);

      // Include realistic body-part contact radii so hands/head/hips sit flush on the mat without floating or sinking!
      var contacts = [
        { y: 0, z: 0, r: 0.068 },                                                     // pelvis/hips
        { y: lKnee[0], z: lKnee[1], r: 0.036 },                                       // left knee
        { y: lKnee[0] + lFootRel[0], z: lKnee[1] + lFootRel[1], r: 0.012 },           // left shoe sole
        { y: rKnee[0], z: rKnee[1], r: 0.036 },                                       // right knee
        { y: rKnee[0] + rFootRel[0], z: rKnee[1] + rFootRel[1], r: 0.012 },           // right shoe sole
        { y: shPt[0], z: shPt[1], r: 0.065 },                                         // chest/shoulders
        { y: headCenter[0], z: headCenter[1], r: 0.105 },                             // cranium/hair
        { y: shPt[0] + lElb[0], z: shPt[1] + lElb[1], r: 0.024 },                     // left elbow
        { y: shPt[0] + lElb[0] + lHand[0], z: shPt[1] + lElb[1] + lHand[1], r: 0.022 }, // left palm
        { y: shPt[0] + rElb[0], z: shPt[1] + rElb[1], r: 0.024 },                     // right elbow
        { y: shPt[0] + rElb[0] + rHand[0], z: shPt[1] + rElb[1] + rHand[1], r: 0.022 }  // right palm
      ];
      var minY = Infinity;
      for (var i = 0; i < contacts.length; i++) {
        var rp = rotYZ(contacts[i].y, contacts[i].z, figRot);
        var lowPt = rp[0] - contacts[i].r;
        if (lowPt < minY) minY = lowPt;
      }
      // Ground lowest body contact flush with floor/mat y = 0.004m!
      // Clamp Explorer pitch/head/pelvis safely because 2D stickman supine/inverted poses lack front/back face orientation.
      var safeBodyPitch = clamp(figRot, -0.85, 0.85);
      var safeHeadPitch = clamp(headRot, -0.65, 0.65);
      var groundShift = clamp((0.004 - (hipY + minY)), -0.18, 0.35);
      return {
        species: 'explorer',
        bodyPitch: safeBodyPitch,
        bodyRoll: clamp(oneLegLift > 0.9 ? (llRot - rlRot) * 0.08 : 0, -0.25, 0.25),
        pelvisY: groundShift,
        ubPitch: clamp(ubRot, -0.95, 1.15),
        headPitch: safeHeadPitch,
        laRot: clamp(laRot, -Math.PI, Math.PI),
        leRot: clamp(leRot, -2.5, 2.5),
        raRot: clamp(raRot, -Math.PI, Math.PI),
        reRot: clamp(reRot, -2.5, 2.5),
        llRot: clamp(llRot, -2.6, 2.6),
        lkRot: clamp(lkRot, -2.75, 2.75),
        rlRot: clamp(rlRot, -2.6, 2.6),
        rkRot: clamp(rkRot, -2.75, 2.75),
        hipsYaw: 0,
        tailBoost: 0,
        spinYaw: 0,
        circleOffsetX: 0,
        circleOffsetZ: 0,
        bounceY: 0
      };
    }

    if (sp === 'dog') {
      // Maya (quadruped Border Collie) biologically expressive yoga mirroring!
      // Standing tall / arms up -> playful upright sit/rear reaching front paws skyward
      // Downward dog / forward fold -> deep play-bow (chest low, rump lifted high)
      // Upward dog / cobra / backbend -> proud chest lift & hind stretch
      // Savasana / child's pose -> cozy melted belly rest
      var dPitch = 0;
      var dPelvisY = 0;
      var dUb = 0;
      var dHead = clamp(headRot * 0.75, -0.85, 0.85);
      var dLA = 0, dLE = 0, dRA = 0, dRE = 0;
      var dLL = 0, dLK = 0, dRL = 0, dRK = 0;
      var dTail = 0.35;

      if (isSupine) {
        // Savasana / Plow / Shoulderstand -> cozy side-roll nap or paws-up stretch
        dPitch = 0;
        dPelvisY = -0.17;
        dLA = -1.15; dRA = -1.15; dLL = 1.05; dRL = 1.05;
        dHead = 0.25;
        dTail = 0.12;
        return {
          species: 'dog', bodyPitch: dPitch, bodyRoll: 1.15 * Math.sign(figRot || 1),
          pelvisY: -0.06, ubPitch: 0, headPitch: dHead,
          laRot: dLA, leRot: 0.4, raRot: dRA, reRot: 0.4,
          llRot: dLL, lkRot: -0.5, rlRot: dRL, rkRot: -0.5,
          hipsYaw: 0, tailBoost: dTail, spinYaw: 0, circleOffsetX: 0, circleOffsetZ: 0, bounceY: 0
        };
      }

      if (isForwardBow) {
        // Downward-facing dog / Forward Fold -> classic canine play-bow!
        dPitch = 0.36;
        dUb = 0.22;
        dPelvisY = -0.02;
        dHead = -0.28;
        dLA = -0.58; dRA = -0.58;
        dLL = 0.24; dRL = 0.24;
        dTail = 0.85;
      } else if (isBackbend && isLow) {
        // Upward-facing dog / Cobra / Bow -> proud lifted chest & curved back!
        dPitch = -0.26;
        dUb = -0.34;
        dPelvisY = -0.09;
        dHead = -0.52;
        dLA = 0.20; dRA = 0.20;
        dLL = 0.95; dRL = 0.95;
        dTail = 0.55;
      } else if (isLow) {
        // Child's pose / seated fold / boat -> comfy low Sphinx crouch
        dPitch = 0.08;
        dPelvisY = -0.15;
        dHead = 0.22;
        dLA = -0.92; dRA = -0.92;
        dLL = 0.78; dRL = 0.78;
        dTail = 0.30;
      } else if (armLiftAvg > 0.55) {
        // Upward Salute / Warrior / Tree -> joyful Border Collie rear-up / paw-reach!
        dPitch = -0.52 - 0.16 * armLiftAvg;
        dPelvisY = 0.08;
        dHead = -0.32;
        dLA = -0.95 * clamp(armLiftL, 0.2, 1);
        dRA = -0.95 * clamp(armLiftR, 0.2, 1);
        dLL = 0.45 + 0.30 * Math.max(0, Math.sin(llRot));
        dRL = 0.45 + 0.30 * Math.max(0, Math.sin(rlRot));
        dTail = 1.0;
      } else {
        // Standing balances, twists & transitions -> alert mirroring stance!
        dPitch = clamp(ubRot * 0.34, -0.48, 0.48);
        dPelvisY = clamp(-Math.abs(ubRot) * 0.03, -0.10, 0.06);
        dLA = clamp(laRot * 0.35, -1.0, 0.9);
        dRA = clamp(raRot * 0.35, -1.0, 0.9);
        dLL = clamp(llRot * 0.35, -0.8, 0.9);
        dRL = clamp(rlRot * 0.35, -0.8, 0.9);
        dTail = 0.48 + oneLegLift * 0.25;
      }

      // Single-leg pose nuance (Tree / One-Legged Dog): lift one paw playfully!
      if (oneLegLift > 0.85 && !isSupine) {
        if (Math.abs(rlRot) > Math.abs(llRot)) dRA = Math.min(dRA, -0.85);
        else dLA = Math.min(dLA, -0.85);
      }

      return {
        species: 'dog',
        bodyPitch: clamp(dPitch, -0.85, 0.65),
        bodyRoll: clamp(oneLegLift > 0.9 ? 0.12 : 0, -0.4, 0.4),
        pelvisY: clamp(dPelvisY, -0.20, 0.18),
        ubPitch: clamp(dUb, -0.65, 0.65),
        headPitch: clamp(dHead, -0.75, 0.65),
        laRot: clamp(dLA, -1.35, 1.0),
        leRot: clamp(dLE + leRot * 0.2, -1.1, 1.1),
        raRot: clamp(dRA, -1.35, 1.0),
        reRot: clamp(dRE + reRot * 0.2, -1.1, 1.1),
        llRot: clamp(dLL, -1.1, 1.2),
        lkRot: clamp(dLK, -1.1, 1.1),
        rlRot: clamp(dRL, -1.1, 1.2),
        rkRot: clamp(dRK, -1.1, 1.1),
        hipsYaw: clamp((laRot - raRot) * 0.08, -0.28, 0.28),
        tailBoost: clamp(dTail, 0, 1.2),
        spinYaw: 0,
        circleOffsetX: 0,
        circleOffsetZ: 0,
        bounceY: 0
      };
    }

    // Ant (hexapod): rears up onto hind pair & gaster on tall poses, lifts gaster in downdog!
    var aPitch = 0, aUb = 0, aPelvisY = 0;
    var aLA = 0, aRA = 0, aLL = 0, aRL = 0;
    var aHead = clamp(headRot * 0.6, -0.7, 0.7);
    var aTail = 0.25;
    if (isSupine) {
      return {
        species: 'ant', bodyPitch: 0, bodyRoll: 1.55, pelvisY: 0.004,
        ubPitch: 0, headPitch: 0.15, laRot: -0.9, leRot: 0, raRot: -0.9, reRot: 0,
        llRot: 0.6, lkRot: 0, rlRot: 0.6, rkRot: 0,
        hipsYaw: 0, tailBoost: 0.15, spinYaw: 0, circleOffsetX: 0, circleOffsetZ: 0, bounceY: 0
      };
    }
    if (isForwardBow) {
      aPitch = 0.42; aUb = 0.25; aPelvisY = 0.006; aHead = -0.3;
      aLA = -0.5; aRA = -0.5; aLL = 0.25; aRL = 0.25; aTail = 0.85;
    } else if (isBackbend && isLow) {
      aPitch = -0.24; aUb = -0.42; aPelvisY = 0.002; aHead = -0.5;
      aLA = 0.2; aRA = 0.2; aLL = 0.5; aRL = 0.5; aTail = 0.55;
    } else if (armLiftAvg > 0.55) {
      aPitch = -0.58; aUb = -0.28; aPelvisY = 0.012; aHead = -0.35;
      aLA = -1.15 * armLiftL; aRA = -1.15 * armLiftR;
      aLL = 0.35; aRL = 0.35; aTail = 1.0;
    } else if (isLow) {
      aPitch = 0.06; aPelvisY = -0.004; aLA = -0.6; aRA = -0.6; aTail = 0.2;
    } else {
      aPitch = clamp(ubRot * 0.38, -0.55, 0.55);
      aLA = clamp(laRot * 0.45, -1.2, 0.9);
      aRA = clamp(raRot * 0.45, -1.2, 0.9);
      aLL = clamp(llRot * 0.35, -0.8, 0.8);
      aRL = clamp(rlRot * 0.35, -0.8, 0.8);
      aTail = 0.4 + oneLegLift * 0.25;
    }
    return {
      species: 'ant',
      bodyPitch: clamp(aPitch, -0.85, 0.75),
      bodyRoll: clamp(oneLegLift > 0.9 ? 0.18 : 0, -0.4, 0.4),
      pelvisY: clamp(aPelvisY, -0.01, 0.03),
      ubPitch: clamp(aUb, -0.65, 0.65),
      headPitch: aHead,
      laRot: clamp(aLA, -1.35, 1.0), leRot: 0,
      raRot: clamp(aRA, -1.35, 1.0), reRot: 0,
      llRot: clamp(aLL, -1.0, 1.0), lkRot: 0,
      rlRot: clamp(aRL, -1.0, 1.0), rkRot: 0,
      hipsYaw: clamp((laRot - raRot) * 0.12, -0.35, 0.35),
      tailBoost: clamp(aTail, 0, 1.2),
      spinYaw: 0,
      circleOffsetX: 0,
      circleOffsetZ: 0,
      bounceY: 0
    };
  }

  function lerpYogaFrames(a, b, t) {
    var u = clamp(t, 0, 1);
    u = u * u * (3 - 2 * u);
    var out = makeZeroYogaFrame(b.species);
    [
      'bodyPitch', 'bodyRoll', 'pelvisY', 'ubPitch', 'headPitch',
      'laRot', 'leRot', 'raRot', 'reRot', 'llRot', 'lkRot', 'rlRot', 'rkRot',
      'hipsYaw', 'tailBoost', 'spinYaw', 'circleOffsetX', 'circleOffsetZ', 'bounceY'
    ].forEach(function (k) {
      out[k] = lerp(Number(a[k]) || 0, Number(b[k]) || 0, u);
    });
    return out;
  }

  // Evaluates a synchronized dance groove on any species ('explorer', 'dog', 'ant').
  function sampleDanceFrame(danceId, timeSec, species, mirrorPoseObj, allPoses) {
    var sp = species === 'dog' || species === 'maya' ? 'dog' : (species === 'ant' ? 'ant' : 'explorer');
    var meta = DANCE_BY_ID[danceId] || DANCE_BY_ID.bounce;
    var t = Number(timeSec) || 0;
    var bps = meta.bpm / 60;
    var beat = t * bps * TAU;
    var halfBeat = beat * 0.5;
    var f = makeZeroYogaFrame(sp);
    var bounceAmp = sp === 'explorer' ? 0.055 : (sp === 'dog' ? 0.042 : 0.008);

    if (danceId === 'mirror') {
      var base = mirrorPoseObj
        ? retargetYogaToAnthropode(mirrorPoseObj, sp, allPoses)
        : retargetYogaToAnthropode(FLOW_POSE_SEQUENCE[1], sp, allPoses);
      base.hipsYaw += Math.sin(halfBeat) * 0.08;
      base.tailBoost = Math.max(base.tailBoost, 0.72);
      base.bounceY = Math.max(0, Math.sin(beat)) * bounceAmp * 0.35;
      return base;
    }

    if (danceId === 'flow') {
      var seq = FLOW_POSE_SEQUENCE;
      var stepLen = 2.6;
      var raw = (t / stepLen) % seq.length;
      if (raw < 0) raw += seq.length;
      var idx = Math.floor(raw);
      var nextIdx = (idx + 1) % seq.length;
      var frac = raw - idx;
      var blendT = frac < 0.55 ? 0 : (frac - 0.55) / 0.45;
      var fa = retargetYogaToAnthropode(seq[idx], sp, allPoses);
      var fb = retargetYogaToAnthropode(seq[nextIdx], sp, allPoses);
      var mixed = lerpYogaFrames(fa, fb, blendT);
      mixed.tailBoost = Math.max(mixed.tailBoost, 0.65);
      mixed.bounceY = Math.sin(halfBeat) * bounceAmp * 0.25;
      return mixed;
    }

    if (danceId === 'wave') {
      var w1 = Math.sin(halfBeat);
      var w2 = Math.sin(halfBeat - 0.7);
      var w3 = Math.sin(halfBeat - 1.4);
      var w4 = Math.sin(halfBeat - 2.0);
      f.hipsYaw = w1 * 0.26;
      f.bodyRoll = w1 * 0.14;
      f.ubPitch = w2 * (sp === 'explorer' ? 0.28 : 0.22);
      f.headPitch = w3 * 0.26;
      f.laRot = sp === 'explorer' ? (1.55 + w3 * 0.95) : (-0.35 + w3 * 0.55);
      f.leRot = w4 * 0.75;
      f.raRot = sp === 'explorer' ? (1.55 + w4 * 0.95) : (-0.35 + w4 * 0.55);
      f.reRot = w3 * 0.75;
      f.llRot = w1 * 0.22;
      f.rlRot = -w1 * 0.22;
      f.lkRot = Math.max(0, -w1) * 0.35;
      f.rkRot = Math.max(0, w1) * 0.35;
      f.bounceY = Math.abs(Math.sin(halfBeat)) * bounceAmp * 0.45;
      f.tailBoost = 1.05;
      return f;
    }

    if (danceId === 'twirl') {
      var spinAngle = (t * 2.35) % TAU;
      var bob = Math.abs(Math.sin(beat));
      f.spinYaw = spinAngle;
      f.circleOffsetX = Math.cos(spinAngle * 0.5) * (sp === 'dog' ? 0.24 : (sp === 'explorer' ? 0.14 : 0.025));
      f.circleOffsetZ = Math.sin(spinAngle * 0.5) * (sp === 'dog' ? 0.24 : (sp === 'explorer' ? 0.14 : 0.025));
      f.bodyPitch = sp === 'dog' ? (-0.28 - 0.12 * bob) : (0.10 * Math.sin(halfBeat));
      f.bodyRoll = 0.18 * Math.sin(halfBeat);
      f.ubPitch = -0.14 * bob;
      f.headPitch = -0.22;
      f.laRot = sp === 'explorer' ? (1.95 + 0.35 * Math.sin(beat)) : (-0.75 - 0.3 * bob);
      f.raRot = sp === 'explorer' ? (1.95 - 0.35 * Math.sin(beat)) : (-0.75 - 0.3 * bob);
      f.leRot = -0.25; f.reRot = -0.25;
      f.llRot = 0.32 * Math.sin(beat);
      f.rlRot = -0.32 * Math.sin(beat);
      f.lkRot = Math.max(0, Math.sin(beat)) * 0.48;
      f.rkRot = Math.max(0, -Math.sin(beat)) * 0.48;
      f.bounceY = bob * bounceAmp * 1.45;
      f.tailBoost = 1.25;
      return f;
    }

    // Default: 'bounce' (joyful Samba/Saltinho groove!)
    var bPulse = Math.abs(Math.sin(beat));
    var bSide = Math.sin(halfBeat);
    f.pelvisY = sp === 'explorer' ? (-0.055 * (1 - bPulse)) : (sp === 'dog' ? (-0.045 * (1 - bPulse)) : (-0.004 * (1 - bPulse)));
    f.bounceY = bPulse * bounceAmp * 0.95;
    f.hipsYaw = bSide * 0.24;
    f.bodyRoll = bSide * 0.10;
    f.ubPitch = 0.12 * (1 - bPulse);
    f.headPitch = -0.16 * Math.sin(beat);
    f.laRot = sp === 'explorer' ? (1.25 + 0.85 * Math.sin(halfBeat)) : (-0.55 + 0.45 * Math.sin(halfBeat));
    f.raRot = sp === 'explorer' ? (1.25 - 0.85 * Math.sin(halfBeat)) : (-0.55 - 0.45 * Math.sin(halfBeat));
    f.leRot = -0.55 + 0.35 * Math.cos(beat);
    f.reRot = -0.55 - 0.35 * Math.cos(beat);
    f.llRot = 0.28 * bSide;
    f.rlRot = -0.28 * bSide;
    f.lkRot = Math.max(0, bSide) * 0.42;
    f.rkRot = Math.max(0, -bSide) * 0.42;
    f.tailBoost = 1.15;
    return f;
  }

  // Computes unlocked dance level & next milestone from persisted game state.
  function computeMotionMastery(state) {
    var m = (state && state.motionMastery) || {};
    var tricks = Array.isArray(m.tricksDone) ? m.tricksDone : [];
    var poses = Array.isArray(m.posesDone) ? m.posesDone : [];
    var dances = Array.isArray(m.dancesDone) ? m.dancesDone : [];
    var points = tricks.length + poses.length;
    var unlocked = DANCE_MODES.filter(function (d) { return Boolean(m.allUnlocked) || points >= d.unlockAt; }).map(function (d) { return d.id; });
    var nextDance = DANCE_MODES.find(function (d) { return !m.allUnlocked && points < d.unlockAt; }) || null;
    return {
      tricksCount: tricks.length,
      posesCount: poses.length,
      dancesCount: dances.length,
      points: points,
      level: points >= 8 ? 3 : (points >= 5 ? 2 : (points >= 3 ? 1 : 0)),
      unlockedDances: unlocked,
      allUnlocked: Boolean(m.allUnlocked) || unlocked.length === DANCE_MODES.length,
      nextUnlock: nextDance ? { id: nextDance.id, remaining: nextDance.unlockAt - points, label: nextDance.label } : null
    };
  }

  return {
    MAYA_ACTIONS: MAYA_ACTIONS,
    MAYA_IDLE_CYCLE: MAYA_IDLE_CYCLE,
    KID_IDLE_ACTIONS: KID_IDLE_ACTIONS,
    KID_IDLE_CYCLE: KID_IDLE_CYCLE,
    ANT_IDLE_ACTIONS: ANT_IDLE_ACTIONS,
    ANT_IDLE_CYCLE: ANT_IDLE_CYCLE,
    DANCE_MODES: DANCE_MODES,
    FLOW_POSE_SEQUENCE: FLOW_POSE_SEQUENCE,
    getActionMeta: getActionMeta,
    getDanceMeta: getDanceMeta,
    getActionCode: getActionCode,
    resolveYogaPoseVars: resolveYogaPoseVars,
    retargetYogaToAnthropode: retargetYogaToAnthropode,
    lerpYogaFrames: lerpYogaFrames,
    sampleDanceFrame: sampleDanceFrame,
    computeMotionMastery: computeMotionMastery
  };
});
