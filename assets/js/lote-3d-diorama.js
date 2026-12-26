/**
 * Lote 3D Isometric Diorama & First-Person Walkthrough Engine (/lote)
 *
 * Zero-dependency, 100% offline-capable Vanilla WebGL + Canvas2D HUD engine
 * inspired by isomap.app. Renders the 2,509 m² Paraíso lot in Santa Catarina as:
 *   1. "isometric": Orthographic sculpted 3D tabletop diorama with real-time
 *      Santa Catarina (-27.2° lat) solar shadows, animated pond water, V3
 *      Geodesic Dome (with interior brick mandala), twin joined A-Frames (with
 *      13 solar panels), Bamboo Web Pavilion, hip-roofed Ateliê (with emerald
 *      bottle wall), Casinha, campfire, basalt walkways, the planted trees
 *      by botanical archetype/age, and 155 living biodiversity markers.
 *   2. "walk": First-person perspective ground walkthrough locked to terrain
 *      slope + 1.70m human eye level (WASD / Arrow keys / drag-look / touch pad
 *      / viewpoint teleports), revealing 4-line botanical plaques as you stroll.
 *
 * Compatible with both browser (window.LoteDiorama3D) and Node.js unit testing.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./lote-nature.js'), require('./lote-stone.js'), require('./lote-wildlife.js'));
  } else {
    root.LoteDiorama3D = factory(root.LoteNature, root.LoteStone, root.LoteWildlife);
  }
})(typeof self !== 'undefined' ? self : this, function (nature, stone, wildlife) {
  'use strict';

  // Lot survey polygon in meters (converted from LOTE_GEOMETRY.surveyPolygonPx at 10px = 1m)
  var LOT_POLYGON_METERS = [
    [108.6, 6.0],
    [112.79, 54.8],
    [84.65, 36.58],
    [74.26, 31.02],
    [45.04, 16.44],
    [19.27, 8.14],
    [6.0, 6.0],
    [22.71, 4.02],
    [35.95, 3.69],
    [53.95, 3.25],
    [61.3, 3.46],
    [86.58, 4.35],
    [104.81, 5.51]
  ];

  // Key stone walkway polylines in meters (calibrated 1:1 to Dec-2026 UHD Drone Orthophoto + 3D LiDAR scans!)
  var STONE_WALKWAY_POLYLINES = [
    // 0: Casinha front sidewalk & diagonal to House NW (recalibrated to UHD ortho)
    [[74.9, 13.3], [82.5, 13.6], [83.8, 14.55], [86.0, 15.3], [88.15, 16.1]],
    // 1: West side of twin A-Frames welding seamlessly into the flared SW Terraço stone entrance apron
    [[88.1, 15.6], [87.45, 23.2], [87.58, 29.35]],
    // 2: East corridor along outer side of Left/East Water Drainage System & Espada-de-São-Jorge planter into SE patio edge
    [[96.65, 15.55], [96.6, 18.75], [96.25, 21.8], [96.25, 23.4], [95.65, 24.8], [95.05, 30.15]],
    // 3: Dome West Portal entrance spur
    [[96.6, 18.75], [97.3, 18.75]],
    // 4: UHD-calibrated West lawn cobblestone walkway: Casinha -> brick shrine bend -> smoothly flared SW Terraço entrance!
    [[78.60, 14.00], [79.10, 17.00], [79.55, 20.40], [80.15, 22.90], [81.65, 24.55], [84.20, 26.65], [85.55, 28.05], [86.80, 29.45], [88.10, 29.83]],
    // 5: LiDAR-calibrated East curved path south of Dome -> Y-fork apex (100.35, 26.45) -> East orchard loop -> Pergolado South step!
    [[96.55, 20.60], [96.85, 22.60], [98.20, 24.70], [100.35, 26.45], [103.85, 27.25], [105.45, 26.05], [105.55, 22.80], [105.45, 20.40]],
    // 6: LiDAR-calibrated Lower Y-fork arch: (100.35, 26.45) -> enclosing the emerald triangular lawn island & welding into SE Terraço entrance plaza!
    [[100.35, 26.45], [98.00, 27.10], [96.65, 28.40], [96.25, 29.90]],
    // 7: Diagonal herringbone brick & stone walkway flowing out of the right/West side of North Subsolo Stone Patio to Casinha!
    [[88.15, 16.10], [86.00, 15.30], [83.80, 14.55], [82.50, 13.60]],
    // 8: Curved 1.3m-wide Cobblestone Lakeside Promenade wrapping West, rounded NW corner & North rim of D-shaped Lago de Pedra!
    [[94.45, 14.35], [94.05, 11.20], [94.15, 7.20], [95.15, 5.55], [98.60, 5.45], [102.80, 5.85]]
  ];

  var WALK_PRESETS = [
    { id: 'lake-facade', label: 'Fachada 3 Pisos & Lago', x: 96.2, z: 4.9, yawDeg: 198, pitchDeg: 3, floorLevel: 0 },
    { id: 'inside-subsolo', label: 'Subsolo / Porão', x: 91.2, z: 17.6, yawDeg: 8, pitchDeg: -2, floorLevel: 1 },
    { id: 'inside-office', label: '1º Andar • Home Office', x: 92.2, z: 20.2, yawDeg: -16, pitchDeg: -3, floorLevel: 2 },
    { id: 'music-wall', label: 'Parede de Instrumentos', icon: 'bi-music-note-beamed', x: 91.35, z: 20.92, yawDeg: -89, pitchDeg: -3, floorLevel: 2 },
    { id: 'conference-wall', label: 'Crachás de palestras', icon: 'bi-person-badge', x: 89.15, z: 21.88, yawDeg: -137, pitchDeg: -29, floorLevel: 2 },
    { id: 'kitchen-table', label: 'Mesa, Frutas & Cozinha Rústica', icon: 'bi-cup-hot', x: 92.85, z: 20.65, yawDeg: -128, pitchDeg: -14, floorLevel: 2 },
    { id: 'living-rack', label: 'Rack Rústico & Abajur', icon: 'bi-lamp', x: 91.28, z: 18.18, yawDeg: -22, pitchDeg: -14, floorLevel: 2 },
    { id: 'amazon-arts', label: 'Jamaxi, Machado Viking & Artes', icon: 'bi-compass', x: 90.28, z: 23.62, yawDeg: -82, pitchDeg: -4, floorLevel: 2 },
    { id: 'upstairs-loft', label: '2º Andar • Mezanino & Varanda', x: 91.5, z: 16.3, yawDeg: 12, pitchDeg: -10, floorLevel: 3 },
    { id: 'terrace', label: 'Terraço Casa A-Frame', x: 92.4, z: 34.8, yawDeg: -5, pitchDeg: 4, floorLevel: 0 },
    { id: 'inside-dome', label: 'Dentro do Domo 6m', x: 98.58, z: 19.38, yawDeg: 76, pitchDeg: -16, floorLevel: 0 },
    { id: 'pergolado-bambu', label: 'Pergolado → Bambu & Redes', x: 105.25, z: 21.15, yawDeg: -3, pitchDeg: -2, floorLevel: 0 },
    { id: 'yoga-bambu', label: 'Yoga Stickman · Bambu & Redes', icon: 'bi-person-arms-up', x: 104.95, z: 12.10, yawDeg: -2, pitchDeg: -6, floorLevel: 0 },
    { id: 'pond-bamboo', label: 'Lago & Bambu', x: 96.4, z: 13.8, yawDeg: 45, pitchDeg: -4, floorLevel: 0 },
    { id: 'fire-circle', label: 'Fogueira → Casinha', x: 68.2, z: 14.9, yawDeg: 82, pitchDeg: 1, floorLevel: 0 },
    { id: 'casinha-veranda', label: 'Casinha • Varandas & Fogão', x: 74.25, z: 13.85, yawDeg: 46, pitchDeg: -1, floorLevel: 0 },
    { id: 'casinha-hall', label: 'Entrada da Casinha', x: 72.9, z: 9.94, yawDeg: 100, pitchDeg: -9, floorLevel: 0 },
    { id: 'casinha-mural', label: 'Painel de pássaros', x: 75.78, z: 15.80, yawDeg: 8, pitchDeg: -11, floorLevel: 0 },
    { id: 'casinha-kitchen', label: 'Cozinha e reserva', x: 79.63, z: 9.84, yawDeg: -11, pitchDeg: -10, floorLevel: 0 },
    { id: 'casinha-laundry', label: 'Lavanderia da Casinha', x: 81.84, z: 7.69, yawDeg: -176, pitchDeg: -19, floorLevel: 0 },
    { id: 'atelie-yard', label: 'Entrada do Ateliê', x: 70.65, z: 15.05, yawDeg: -57, pitchDeg: 8, floorLevel: 0 },
    { id: 'inside-atelie', label: 'Dentro do Ateliê', x: 67.35, z: 11.45, yawDeg: -75, pitchDeg: -4, floorLevel: 0 },
    { id: 'atelie-bench', label: 'Bancada do Ateliê', icon: 'bi-tools', x: 64.54, z: 11.06, yawDeg: 28, pitchDeg: -10, floorLevel: 0 },
    { id: 'atelie-drum', label: 'Tambor de Língua · Ateliê', icon: 'bi-music-note-beamed', x: 63.30, z: 9.75, yawDeg: -135, pitchDeg: -18, floorLevel: 0 },
    { id: 'atelie-mandala', label: 'Mandala Mãe & Portal · Ateliê', icon: 'bi-disc', x: 62.62, z: 11.42, yawDeg: 153, pitchDeg: -3, floorLevel: 0 },
    { id: 'atelie-saw', label: 'Serra e ferramentas', icon: 'bi-wrench', x: 65.20, z: 12.84, yawDeg: -120, pitchDeg: -6, floorLevel: 0 },
    { id: 'atelie-sander', label: 'Lixadeira do Ateliê', icon: 'bi-disc', x: 65.47, z: 11.65, yawDeg: -83, pitchDeg: -17, floorLevel: 0 },
    { id: 'atelie-stone', label: 'Muro de pedra do Ateliê', x: 59.35, z: 14.55, yawDeg: 166, pitchDeg: -21, floorLevel: 0 },
    { id: 'stone-fork', label: 'Caminhos de pedra do Domo', x: 102.25, z: 27.0, yawDeg: -74, pitchDeg: -27, floorLevel: 0 },
    { id: 'tile-dome', label: 'Domo de Telhas 5m', x: 70.1, z: 24.7, yawDeg: -62, pitchDeg: -8, floorLevel: 0 },
    { id: 'ac-taipa', label: 'Casinha do AC & Taipa de Pedras', x: 84.35, z: 27.65, yawDeg: 201, pitchDeg: -5, floorLevel: 0 },
    { id: 'garage-wall', label: 'Muro de basalto da garagem', x: 106.85, z: 43.75, yawDeg: -149, pitchDeg: -9, floorLevel: 0 },
    { id: 'stone-car-ramp', label: 'Garagem, Flores & Rampa (+3m)', x: 109.8, z: 43.4, yawDeg: -78, pitchDeg: 3, floorLevel: 0 },
    { id: 'orchard-west', label: 'Pomar & Estrada', x: 75.0, z: 25.5, yawDeg: 62, pitchDeg: 2, floorLevel: 0 }
  ];

  // Exact Estrada Leste centerline polyline in meters (from lote.html line 3408, extended to SE corner)
  var ESTRADA_LESTE_POLYLINE = [
    [4.88, 7.69],
    [18.83, 9.98],
    [44.48, 17.95],
    [73.54, 32.29],
    [84.04, 37.87],
    [93.80, 43.95],
    [112.80, 55.85],
    [118.20, 59.10]
  ];

  /**
   * Exact LiDAR-calibrated geometry & elevation profile of the South-East Mortared Basalt Retaining Wall
   * and the Stone-Paved Car Driveway Ramp (calibrated 1:1 from 1.47M-face front yard scan Untitled_Scan_16_02_19.zip):
   * - Viewed from the front of Casa A-Frame looking South toward Estrada Leste (+Z):
   *   * LEFT (Divisa Jair garage bay, X = 112.1 -> 100.5, Wall_Z = 47.25 -> 44.38):
   *     Deep ~9.5 m flat cobblestone garage courtyard (5.90..6.04 m) in front of the full-height mortared basalt block wall
   *     (starts at 2.95 m height at X = 112.1..111.9, with protruding stone water-meter cubby at X = 104.6 and tap at X = 108.8).
   *   * CENTER-RIGHT RAMP CLIMB (X = 100.5 -> 88.0, Wall_Z = 44.38 -> 41.30):
   *     3.35 m-wide hand-laid irregular stone car ramp climbs smoothly from 6.04 m up to 8.60 m alongside the basalt wall,
   *     tapering the exposed basalt wall from ~2.81 m down to 0.30 m at X = 88.0 (flanked on the North by the Flower Island & 9 Cedro-Português trees!).
   *   * WESTERN STREET FLARE (X = 88.0 -> 84.0, Z = 41.30 -> 37.80):
   *     Continues climbing smoothly from 8.60 m up to 8.95 m to merge flush into the paved Estrada Leste road.
   */
  function computeRetainingWallRampProfile(xm) {
    var x = Number(xm);
    if (!Number.isFinite(x)) x = 102.0;

    // Segment B: Western street flare past the 0.30 m basalt wall tip (X = 88.0 -> 84.0) into Estrada Leste!
    if (x < 88.0) {
      var uCedro = clamp((88.0 - x) / 4.0, 0, 1);
      var extSouthZ = lerp(41.06, 38.45, uCedro);
      var extNorthZ = lerp(37.71, 35.40, uCedro);
      var extY = lerp(8.60, 8.95, smoothstep(0.0, 0.96, uCedro));
      return {
        t: 0,
        uClimb: 1.0 + uCedro * 0.30,
        inWallSpan: false,
        wallZ: extSouthZ + 0.24,
        wallFrontZ: extSouthZ,
        rampNorthZ: extNorthZ,
        wallTopY: Math.round(Math.max(8.90, extY) * 1000) / 1000,
        rampY: Math.round(extY * 1000) / 1000,
        wallHeightM: 0
      };
    }

    // Segment A: Mortared Basalt Retaining Wall from X = 112.1 (Divisa Jair, Z = 47.25) to X = 88.0 (West tip, Z = 41.30)
    var tWall = clamp((x - 88.0) / 24.1, 0, 1); // 1.0 at X=112.1 (Divisa Jair), 0.0 at X=88.0 (0.30 m right tip)
    var wallZ = lerp(41.30, 47.25, tWall);
    var wallFrontZ = wallZ - 0.24;
    var wallTopY = lerp(8.90, 8.85, tWall);

    // Flat 5.90 m Divisa Jair garage bay (X >= 110.8), gentle apron transition (100.5..110.8 -> 5.90..6.04 m),
    // then steady stone car ramp climb (X = 100.5 -> 88.0 -> 6.04..8.60 m, leaving exact 0.300 m wall at X = 88.0!)
    var rampY;
    if (x >= 110.8) {
      rampY = 5.90;
    } else if (x >= 100.5) {
      rampY = lerp(6.04, 5.90, (x - 100.5) / 10.3);
    } else {
      var uRamp = clamp((100.5 - x) / 12.5, 0, 1);
      rampY = lerp(6.04, 8.60, Math.pow(uRamp, 0.94));
    }
    var wallHeightM = Math.round((wallTopY - rampY) * 1000) / 1000;

    // North curb of the ~3.35 m stone car ramp (passes cleanly south of the Expanded Flower Island Z<=39.9 & 9 Cedro-Português screen!)
    var rampNorthZ = (x >= 100.5)
      ? (wallFrontZ - 3.55)
      : (wallFrontZ - 3.35);

    return {
      t: tWall,
      uClimb: 1.0 - tWall,
      inWallSpan: true,
      wallZ: Math.round(wallZ * 1000) / 1000,
      wallFrontZ: Math.round(wallFrontZ * 1000) / 1000,
      rampNorthZ: Math.round(rampNorthZ * 1000) / 1000,
      wallTopY: Math.round(wallTopY * 1000) / 1000,
      rampY: Math.round(rampY * 1000) / 1000,
      wallHeightM: wallHeightM
    };
  }

  /**
   * Evaluate exact walkable stone car ramp elevation (meters) if (xm, zm) lies on the stone ramp
   * (alongside the basalt wall X=112.1->88.0 or continuing into Estrada Leste X=88.0->84.0),
   * or null if outside the ramp footprint.
   */
  function evaluateStoneCarRampSurfaceY(xm, zm) {
    var x = Number(xm) || 0;
    var z = Number(zm) || 0;
    if (x >= 84.0 && x <= 112.15) {
      var prof = computeRetainingWallRampProfile(x);
      if (z >= prof.rampNorthZ - 0.08 && z <= prof.wallFrontZ + 0.32) {
        return prof.rampY;
      }
    }
    // Pedestrian curved staircase ('Caminho da Escada' climbing from front courtyard Z=35.68 up to meet the stone car ramp flush at rampNorthZ!)
    if (z >= 35.65 && z <= 39.75) {
      var zSpanSt = clamp((z - 35.68) / 3.78, 0, 1);
      var xWestSt = (z < 37.35)
        ? lerp(94.50, 94.84, clamp((z - 35.68) / 1.67, 0, 1))
        : lerp(94.84, 94.14, clamp((z - 37.35) / 1.88, 0, 1));
      var xEastSt = (z < 37.30)
        ? lerp(96.05, 96.22, clamp((z - 35.68) / 1.62, 0, 1))
        : lerp(96.22, 95.58, clamp((z - 37.30) / 2.28, 0, 1));
      if (x >= xWestSt - 0.16 && x <= xEastSt + 0.16) {
        var stRampProf = computeRetainingWallRampProfile(clamp(x, 94.12, 95.82));
        var zTopSt = stRampProf.rampNorthZ;
        var stT = clamp((z - 35.68) / Math.max(0.5, zTopSt - 35.68), 0, 1);
        var stQuant = Math.min(1, (Math.floor(stT * 9) + 0.65) / 9);
        var ySmooth = lerp(5.83, stRampProf.rampY, stT * 0.65 + stQuant * 0.35);
        return Math.round(ySmooth * 1000) / 1000;
      }
    }
    return null;
  }

  // Exact House local coordinate transforms (matching hPt in buildParaisoWorldMeshes: origin 91.85, 22.75, yaw 0.085 rad)
  var HOUSE_ORIGIN_X = 91.85;
  var HOUSE_ORIGIN_Z = 22.75;
  var HOUSE_YAW_RAD = 0.085;
  var HOUSE_COS = Math.cos(HOUSE_YAW_RAD);
  var HOUSE_SIN = Math.sin(HOUSE_YAW_RAD);

  // Twin A-frames share both ridge direction and roof pitch (verified to ~1 deg by Dec-21 gravity-locked
  // 103-camera pycolmap SfM!), with generous overhanging eaves (+20..24cm wider sweep matching 4K facade hovers)
  // and the larger North roof parallel and exact +50 cm (+0.50 m) upper to the South roof.
  var HOUSE_ROOF_STEP_M = 0.50;
  var HOUSE_ROOF_PITCH = (5.36 - 1.42) / 3.65;
  var HOUSE_ROOF_PROFILES = {
    south: {
      halfWidth: 3.85,
      wallHalfWidth: 3.22,
      wallTopY: 5.36 - 3.22 * HOUSE_ROOF_PITCH,
      eaveY: 5.36 - 3.85 * HOUSE_ROOF_PITCH,
      ridgeY: 5.36,
      zStart: 0.38,
      zEnd: 7.22
    },
    north: {
      halfWidth: 4.32,
      wallHalfWidth: 3.65,
      wallTopY: 1.42 + HOUSE_ROOF_STEP_M,
      eaveY: (5.36 + HOUSE_ROOF_STEP_M) - 4.32 * HOUSE_ROOF_PITCH,
      ridgeY: 5.36 + HOUSE_ROOF_STEP_M,
      verticalStepM: HOUSE_ROOF_STEP_M,
      zStart: -8.08,
      zEnd: 0.62
    }
  };

  function toHouseLocal(wx, wz) {
    var dx = wx - HOUSE_ORIGIN_X;
    var dz = wz - HOUSE_ORIGIN_Z;
    return {
      lx: dx * HOUSE_COS + dz * HOUSE_SIN,
      lz: -dx * HOUSE_SIN + dz * HOUSE_COS
    };
  }

  function fromHouseLocal(lx, lz) {
    return {
      x: HOUSE_ORIGIN_X + lx * HOUSE_COS - lz * HOUSE_SIN,
      z: HOUSE_ORIGIN_Z + lx * HOUSE_SIN + lz * HOUSE_COS
    };
  }

  var HOUSE_FLOOR_LABELS = {
    0: 'Terreno & Pátios',
    1: 'Subsolo / Porão (2,4 m)',
    2: '1º Andar • Casa & Home Office (5,4 m)',
    3: '2º Andar • Mezanino & Varanda (7,9 m)'
  };

  // Calibrated interior windows, rooms & wall-mounted instruments extracted from 3D LiDAR scan (7.00m x 13.85m x 4.92m)
  var SCANNED_HOUSE_INTERIOR = {
    scanBoundsMeters: { x: [-3.508, 3.494], y: [-0.481, 4.441], z: [-5.698, 8.157] },
    windows: [
      { id: 'north-west-chamfer', wall: 'north', lx: [-2.86, -0.18], ly: [0.34, 2.16] },
      { id: 'north-east-chamfer', wall: 'north', lx: [0.18, 2.86], ly: [0.34, 2.16] },
      { id: 'north-far-west-casement', wall: 'north', lx: [-3.44, -3.02], ly: [1.04, 1.62] },
      { id: 'west-panoramic-sofa', wall: 'west', lz: [-5.68, -4.22], ly: [0.56, 1.78] },
      { id: 'west-clerestory-1', wall: 'west', lz: [-3.18, -2.30], ly: [1.04, 1.48] },
      { id: 'west-clerestory-2', wall: 'west', lz: [-2.25, -1.38], ly: [1.04, 1.48] },
      { id: 'west-clerestory-3', wall: 'west', lz: [-1.33, -0.45], ly: [1.04, 1.48] },
      { id: 'west-clerestory-4', wall: 'west', lz: [-0.41, 0.34], ly: [1.04, 1.48] },
      { id: 'west-setback-eave', wall: 'west-return', lx: [-3.58, -3.26], ly: [1.44, 1.82] },
      { id: 'east-panoramic-lake', wall: 'east', lz: [-5.88, -4.40], ly: [0.62, 1.78] },
      { id: 'east-kitchen-stove', wall: 'east', lz: [-4.22, -3.48], ly: [1.10, 1.48] },
      { id: 'east-kitchen-counter', wall: 'east', lz: [-3.14, -2.06], ly: [1.08, 1.48] },
      { id: 'east-kitchen-sink', wall: 'east', lz: [-1.94, -0.86], ly: [1.08, 1.48] },
      { id: 'south-west-multipane', wall: 'south', lx: [-2.02, -0.54], ly: [0.92, 1.96] },
      { id: 'south-front-sliding-door', wall: 'south', lx: [0.28, 1.66], ly: [0.02, 1.96] },
      { id: 'south-loft-twin', wall: 'south', lx: [-0.54, 0.54], ly: [2.98, 4.08] }
    ],
    wallInstruments: [
      { id: 'oud-bandolim-amber', label: 'Bandolim / Alaúde Acústico Âmbar (82 cm)', kind: 'pear-oud', lz: -2.24, ly: 1.24, lenM: 0.82, widthM: 0.26 },
      { id: 'ukulele-soprano-ash', label: 'Ukulele Soprano Slim Madeira Clara (50 cm)', kind: 'slim-uke', lz: -1.96, ly: 1.46, lenM: 0.50, widthM: 0.12 },
      { id: 'ukulele-bambu-atelie', label: 'Ukulele Monobloco em Bambu do Ateliê (58 cm)', kind: 'bamboo-uke', lz: -1.74, ly: 1.46, lenM: 0.58, widthM: 0.095 },
      { id: 'cavaquinho-folk-lute', label: 'Alaúde Folk / Cavaquinho Braço Longo (56 cm)', kind: 'folk-pear', lz: -1.47, ly: 1.46, lenM: 0.56, widthM: 0.135 },
      { id: 'ocarina-terracotta-flute', label: 'Ocarina / Flauta Globular em Terracota (22 cm)', kind: 'ocarina', lz: -1.23, ly: 1.45, lenM: 0.22, widthM: 0.10 },
      { id: 'ukulele-mahogany-concert', label: 'Ukulele Concert Mogno Clássico (55 cm)', kind: 'figure8-uke', lz: -0.98, ly: 1.45, lenM: 0.55, widthM: 0.20 },
      { id: 'flauta-xamanica-shaker', label: 'Flauta Nativa & Maracá Vertical (36 cm)', kind: 'flute-rattle', lz: -0.72, ly: 1.56, lenM: 0.36, widthM: 0.06 },
      { id: 'handpan-mandala-disc', label: 'Handpan / Disco Mandala Pintado (Ø 39 cm)', kind: 'mandala-disc', lz: 0.08, ly: 1.735, diameterM: 0.39 },
      { id: 'digital-piano-88', label: 'Piano Digital / Teclado em Suporte X (110 cm)', kind: 'keyboard-xstand', lz: -0.62, ly: 0.82, lenM: 1.10 },
      { id: 'atabaque-rawhide-drum', label: 'Tambor Cilíndrico de Tronco & Couro', kind: 'tall-drum', lz: 0.78, ly: 0.72, lenM: 0.78 },
      { id: 'pandeiro-flutes-rack', label: 'Pandeiro Xamânico & Flautas Nativas', kind: 'frame-drum-flutes', lz: 1.28, ly: 0.58, diameterM: 0.28 }
    ],
    interiorPosts: [
      { id: 'post-west-ac', label: 'Poste Oeste (28 cm do AC)', lx: -3.12, lz: -3.30, widthM: 0.22, heightM: 2.42, acGapM: 0.285, insetFromWallM: 0.53 },
      { id: 'post-mid-kitchen', label: 'Poste Cozinha (encostado na bancada)', lx: 2.84, lz: -3.30, widthM: 0.20, heightM: 2.42 },
      { id: 'post-east-embedded', label: 'Poste Leste (embutido na cozinha)', lx: 3.48, lz: -3.30, widthM: 0.20, heightM: 2.42 },
      { id: 'poste-central-mesa', label: 'Poste Central da Ponta da Mesa', lx: 0.06, lz: -2.44, radiusM: 0.095, heightM: 2.42 },
      { id: 'poste-faces-indianas', label: 'Poste Entalhado · Faces Indianas & Frutas', lx: 0.06, lz: -0.06, radiusM: 0.14, heightM: 2.42, motifs: ['indian-faces', 'tropical-fruits'] }
    ],
    interiorFurniture: [
      { id: 'rack-rustico-sala', label: 'Rack Rústico da Sala (prancha viva)', lx: -1.52, lz: -6.42, lengthM: 2.08, depthM: 0.44, heightM: 0.72 },
      { id: 'abajur-pedra-cipo', label: 'Abajur de Pedra & Cipó Espiral', lx: -2.26, lz: -6.42, heightM: 0.72 },
      { id: 'balcao-sala', label: 'Balcão da Sala (4 módulos + ferragens)', lx: -3.24, lz: -1.96, lengthM: 2.42, depthM: 0.48, heightM: 0.86, photo: 'images/lote/interior/balcao-sala.jpg' },
      { id: 'tampao-porao', label: 'Tampão de Madeira do Porão (fechado)', lx: -2.56, lz: -2.94, widthM: 0.84, lengthM: 3.16, closed: true, photo: 'images/lote/interior/tampao-porao.jpg' },
      { id: 'escada-bolachao-porao', label: 'Escada do Porão · Bolachões de Madeira', lx: -2.56, lz: -2.94, treads: 7, photo: 'images/lote/interior/escada-bolachao.jpg' },
      { id: 'escada-tansu-quarto', label: 'Escada Tansu para o Quarto', lx: -1.23, lz: -0.70, steps: 8, photo: 'images/lote/interior/escada-tansu.jpg' },
      { id: 'pia-esculpida', label: 'Pia Esculpida junto ao Poste Central', lx: 0.36, lz: -0.06, heightM: 0.84 },
      { id: 'cadeira-computador', label: 'Cadeira Ergonômica do Computador (1 unidade)', lx: -2.44, lz: -3.34, count: 1 },
      { id: 'cozinha-rustica', label: 'Cozinha Rústica (4 módulos + 5 portas vidro)', lx: 3.26, lz: -1.81, lengthM: 3.10, depthM: 0.68, heightM: 2.38 },
      { id: 'mesa-cozinha', label: 'Mesa Rústica da Cozinha (alinhada ao poste)', lx: 0.06, lz: -1.24, lengthM: 2.30, widthM: 0.86, heightM: 0.84, chairsCount: 6 },
      { id: 'poltrona-madeira', label: 'Poltrona de Madeira Colonial (próxima à pia)', lx: 3.16, lz: 0.34, widthM: 0.68, depthM: 0.66, heightM: 0.81 },
      { id: 'artes-amazonia', label: 'Artes da Amazônia · Jamaxi & Machado Viking', lx: -2.96, lz: 1.18, photo: 'images/lote/interior/cesto-machado-amazonia.jpg' },
      { id: 'cristaleira-despensa', label: 'Cristaleira & Despensa de Madeira', lx: -1.78, lz: 1.88, widthM: 1.18, heightM: 2.34 },
      { id: 'geladeira-inox-french', label: 'Geladeira Inox French-Door', lx: -0.66, lz: 1.92, widthM: 0.86, heightM: 1.88 }
    ],
    referencePhotos: {
      balcaoSala: 'images/lote/interior/balcao-sala.jpg',
      paredeInstrumentos: 'images/lote/interior/parede-instrumentos.jpg',
      cestoMachadoAmazonia: 'images/lote/interior/cesto-machado-amazonia.jpg',
      tampaoPorao: 'images/lote/interior/tampao-porao.jpg',
      escadaBolachao: 'images/lote/interior/escada-bolachao.jpg',
      escadaTansu: 'images/lote/interior/escada-tansu.jpg',
      paredePedrasPorao: 'images/lote/interior/parede-pedras-porao.jpg'
    },
    kitchenTableProps: [
      { id: 'tabua-comida', label: 'Tábua de Madeira com Comida', lx: 0.02, lz: -2.14 },
      { id: 'pote-mel', label: 'Pote de Mel', lx: -0.14, lz: -1.80 },
      { id: 'vidro-azeite', label: 'Vidro de Azeite', lx: 0.18, lz: -1.82 },
      { id: 'vidro-melado', label: 'Vidro de Melado', lx: 0.28, lz: -1.70 },
      { id: 'vidrinho-pimenta', label: 'Vidrinho de Pimenta', lx: -0.02, lz: -1.74 },
      { id: 'vaso-flor-mesa', label: 'Vaso de Flor da Mesa', lx: 0.08, lz: -1.52 },
      { id: 'moranga-mesa', label: 'Moranga (Abóbora Laranja)', lx: -0.10, lz: -1.22 },
      { id: 'boleira-mesa', label: 'Boleira Transparente com Pão', lx: 0.20, lz: -1.12 },
      { id: 'cesta-ovos', label: 'Cesta Trançada com Ovos Caipira', lx: -0.08, lz: -0.88 },
      { id: 'cesta-castanhas', label: 'Cestinha de Castanhas & Temperos', lx: 0.22, lz: -0.84 },
      { id: 'cesta-frutas', label: 'Fruteira Rústica de Madeira', lx: 0.08, lz: -0.50 },
      { id: 'melao-mesa', label: 'Melão Amarelo', lx: -0.06, lz: -0.46 },
      { id: 'abacaxi-1', label: 'Abacaxi Pérola (1)', lx: 0.24, lz: -0.42 },
      { id: 'abacaxi-2', label: 'Abacaxi Pérola (2)', lx: 0.22, lz: -0.60 },
      { id: 'abacate-mesa', label: 'Abacates', lx: -0.02, lz: -0.62 },
      { id: 'manga-mesa', label: 'Manga Rosa/Madura', lx: -0.08, lz: -0.30 },
      { id: 'limao-mesa', label: 'Limões Verdes', lx: 0.10, lz: -0.34 },
      { id: 'bananas-mesa', label: 'Cacho de Bananas', lx: 0.08, lz: -0.68 }
    ]
  };

  // Calibrated Garage Suspended Flowers Wire System & 5-Post Jasmine Car-Shade Trellis
  // aligned along the curved white stone-path boundary (FRONT_COURTYARD_CURVES.eastThroatBorder)
  var GARAGE_SUSPENDED_ARBOR = {
    mainPosts: [
      { id: 'garage-main-post-west', label: 'Poste Mestre Oeste dos Cabos Suspensos', x: 101.79, z: 33.23, heightM: 2.94, radiusM: 0.085 },
      { id: 'garage-main-post-east', label: 'Poste Mestre Leste dos Cabos Suspensos', x: 109.06, z: 37.50, heightM: 2.94, radiusM: 0.085 }
    ],
    jasminePosts: [
      { id: 'jasmine-post-1', x: 103.10, z: 33.93, heightM: 2.16 },
      { id: 'jasmine-post-2', x: 104.40, z: 34.65, heightM: 2.16 },
      { id: 'jasmine-post-3', x: 105.46, z: 35.27, heightM: 2.16 },
      { id: 'jasmine-post-4', x: 106.72, z: 36.02, heightM: 2.16 },
      { id: 'jasmine-post-5', x: 107.95, z: 36.79, heightM: 2.16 }
    ],
    wireCount: 6,
    suspendedFlowerBaskets: 9
  };

  // Calibrated 3D Exterior & Workshop/Cottage Interior Zones from LiDAR / Photogrammetry Scans
  // (lado_casa_18_24_32, fogueira_e_parte_dentro_atelie_17_48_56, casinha_17_48_56, circolozao_17_48_56)
  var SCANNED_EXTERIOR_ZONES = {
    ladoCasa: {
      pondShape: 'd-stadium-stepped-basalt',
      pondBoundsX: [94.8, 102.75],
      pondBoundsZ: [5.8, 14.0],
      eastPeninsulaAlcove: { x: 102.05, z: 11.95, radiusM: 1.02 },
      yForkApex: { x: 100.35, z: 26.45 },
      pergoladoGravelTransitionZ: [15.1, 16.9]
    },
    fogueira: {
      firePitCenter: { x: 70.65, z: 13.85, diameterM: 1.16 },
      meiaLuaRetainingWall: {
        spanMeters: 9.6,
        heightMeters: 1.30,
        seatHeightMeters: 0.56,
        seatDepthMeters: 0.78,
        arcCenterX: 69.85,
        arcCenterZ: 13.65,
        toeRadiusMeters: 4.55,
        courses: 4,
        start: [67.23, 17.37],
        apex: [69.85, 18.20],
        end: [73.87, 15.78],
        westRampEntrance: {
          openBenchEnd: true,
          widthMeters: 2.50,
          clearanceToAtelieM: 2.50,
          rampStartZ: 16.25,
          rampEndZ: 19.15,
          flankedByDualTaipas: true
        }
      },
      circularStoneBench: {
        twoTierSteppedSeat: true,
        earthFilledStoneStairs: true,
        isEarthFilledTaipa: true,
        taipaPlateauGainMeters: 1.30,
        taipaPlateauElevationM: 3.70,
        seatHeightMeters: 0.56,
        seatDepthMeters: 0.78,
        toeDistanceFromFireM: 4.42,
        westAtelieCrestHeightM: 1.42,
        eastCasinhaCrestHeightM: 0.56,
        upperHillsidePeakElevationM: 4.88
      },
      atelieCenterPierDiamonds: 2,
      atelieCenterPierEmblem: 'carved-pentagram-diamond-plus-apex-triangle',
      nePlanterBoulderRings: [
        { x: 72.35, z: 10.55, diameterM: 0.86 },
        { x: 73.55, z: 11.15, diameterM: 0.84 }
      ],
      atelieInterior: {
        gateClearHeightM: 2.80,
        gateBayWidthM: 3.00,
        leftGateWicketDoor: { widthM: 0.74, heightM: 1.92, side: 'center-pier-right' },
        swUpperSeeThroughWindow: { lxSpan: [-0.85, 0.55], lySpan: [2.95, 3.75], upperWallTone: 'slate-blue-plaster' },
        walkInNwAlcove: { lxSpan: [-6.32, -3.74], lzSpan: [-3.62, 0.12], ceilingHeightM: 2.82, slattedPineDoorSlats: 14, stainedGlassWindows: 3 },
        swMasterCarpentryBench: {
          lengthM: 3.50,
          heightM: 0.94,
          tools: ['miter-saw', 'f-clamps-4', 'hand-plane', 'chisels-mallet', 'handsaws', 'yellow-shop-vac', 'air-compressor', 'power-drills-grinders']
        },
        centralTableSawIsland: { lx: -0.35, lz: 0.15, widthM: 1.52, depthM: 0.86, heightM: 0.86 },
        neWoodworkingBench: { vise: true, circularSawBlades: 3 }
      }
    },
    casinha: {
      footprintLayout: 'open-kitchen-west-hall',
      center: { x: 79.35, z: 9.75 },
      yaw: 0.066,
      outerSizeMeters: [8.20, 6.80],
      hallWidth: 1.00,
      verandaBalusters: 11,
      verandaEntry: [-1.76, -0.59],
      burners: 4,
      washer: { x: 2.68, width: 0.64, depth: 0.60, height: 0.94 },
      tanque: { x: 2.02, width: 0.56 },
      // Along each elevation: start, end, sill, head, optional pane columns and rows.
      roomDoor: [0.70, 1.66, 0.04, 2.03],
      highWindow: [0.88, 1.36, 1.48, 1.96, 1, 1],
      kitchenWindow: [0.25, 1.38, 0.90, 1.99, 6, 5],
      deckWindow: [0.46, 1.93, 0.88, 1.98, 8, 5],
      blueRoofFascia: true,
      neHardwoodKitchenDeck: {
        balustradeHeightM: 0.88,
        utilitySinks: 2,
        northColonialWindowPanes: 24,
        openSpaceProps: ['blue-wash-basin', 'washer', 'tanque', 'veranda-balustrade', 'bird-mural']
      },
      westWalkwayShrinePillar: { x: 80.45, z: 22.95, heightM: 0.88 },
      swBrickBottlePavilion: {
        x: 82.85,
        z: 31.85,
        widthM: 2.50,
        depthM: 2.80,
        slabHeightM: 1.86,
        bottleWallHeightM: 1.08,
        isAcGreenRoofHouse: true,
        greenRoofThicknessM: 0.20,
        woodenLouverDoorSlats: 16,
        acCondenserUnit: true
      },
      taipaDePedras: {
        start: [80.30, 33.05],
        end: [85.58, 33.88],
        lengthM: 5.34,
        heightMeters: 1.08,
        courses: 4
      }
    },
    houseSurrounding: {
      acGreenRoofHouse: { x: 82.85, z: 31.85, livingGreenRoof: true, louverSlats: 16, acCondenserInside: true },
      taipaDePedras: { start: [80.30, 33.05], end: [85.58, 33.88], lengthM: 5.34, heightMeters: 1.08 },
      mayaDoghouse: { x: 100.75, z: 32.60, roofTone: 'light-blue-zinc', waterBowl: true },
      northSandstonePatio: { steppedDomeTransition: true }
    },
    circolozao: {
      center: { x: 66.00, z: 22.55 },
      fittedMeanRadiusM: 2.52,
      outerRadiusM: 2.54,
      innerRadiusM: 2.30,
      wallHeightAboveFloorM: 1.86,
      downhillPlinthDropM: 0.82,
      twoToneSplitHeightM: 0.82,
      portholeCount: 5,
      portholeAnglesDeg: [97.0, 151.0, 205.5, 264.0, 320.0],
      entranceCenterDeg: 28.0,
      flaredSScrollPortalDeg: [17.25, 38.75],
      entranceFacesTarget: { id: 'main-house-aframe', x: 90.20, z: 29.80 },
      entranceJambStyle: 'twin-180deg-u-turn-bullnose-scrolls',
      uTurnScrollOuterRadiusM: 2.74,
      uTurnScrollInnerReturnRadiusM: 2.16
    }
  };

  function buildingLocal(building, x, z) {
    var dx = x - building.center.x, dz = z - building.center.z;
    var cos = Math.cos(building.yaw), sin = Math.sin(building.yaw);
    return { x: dx * cos + dz * sin, z: dz * cos - dx * sin };
  }

  function insideCasinha(p) {
    return Math.abs(p.x) <= 4.10 && Math.abs(p.z) <= 3.40;
  }

  // UHD Drone Orthophoto + LiDAR-verified Front Courtyard Cubic Bezier Borders
  // (>= 1.07 m clear inner-border width between West S-Curve & fuller Flower Island, 1:1 with real grass/stone curbs!)
  var westCurveSegs = [
    [[93.39, 31.20], [93.65, 31.80], [94.80, 32.02], [96.25, 32.18]],
    [[96.25, 32.18], [96.95, 32.28], [97.22, 32.68], [96.98, 33.05]],
    [[96.98, 33.05], [96.65, 33.32], [95.50, 33.40], [94.85, 33.90]],
    [[94.85, 33.90], [94.38, 34.35], [94.32, 34.95], [94.50, 35.65]],
    [[94.50, 35.65], [94.68, 36.28], [94.86, 36.82], [94.84, 37.35]],
    [[94.84, 37.35], [94.82, 37.90], [94.42, 38.48], [94.14, 39.23]],
    [[94.14, 39.23], [93.96, 39.65], [93.94, 40.05], [94.00, 40.45]]
  ];
  var islandCurveSegs = [
    [[96.05, 35.72], [95.88, 35.12], [96.20, 34.52], [96.98, 34.40]],
    [[96.98, 34.40], [97.82, 34.28], [98.70, 34.72], [99.32, 35.42]],
    [[99.32, 35.42], [99.98, 36.12], [100.22, 37.05], [100.25, 38.05]],
    [[100.25, 38.05], [100.30, 39.05], [99.65, 39.75], [98.65, 39.95]],
    [[98.65, 39.95], [97.50, 40.12], [96.22, 39.94], [95.58, 39.58]],
    [[95.58, 39.58], [95.78, 38.86], [96.12, 38.02], [96.20, 37.30]],
    [[96.20, 37.30], [96.26, 36.68], [96.20, 36.20], [96.05, 35.72]]
  ];
  var eastCurveSegs = [
    [[96.65, 29.85], [96.88, 30.82], [97.85, 31.38], [100.25, 32.45]],
    [[100.25, 32.45], [103.20, 33.90], [106.10, 35.58], [108.75, 37.30]],
    [[108.75, 37.30], [110.15, 38.18], [111.30, 38.98], [111.85, 39.73]]
  ];
  var FRONT_COURTYARD_CURVES = {
    westSBorder: westCurveSegs,
    islandBorder: islandCurveSegs,
    eastThroatBorder: eastCurveSegs,
    curbHalfWidthM: 0.072
  };

  // Calibrated Bamboo Organ, Horizontal Giant-Bamboo Border Log, Carved River-Stone Sphere & River-Pebble Cairns
  // nestled in the carved right-hand embankment ('talude escavado' on the right/west side of Caminho da Escada, closer to Cedros-Portugueses — IMG_0561.HEIC!)
  var BAMBOO_ORGAN_CARVED_BANK = {
    sideOfFrontDoorStairs: 'right-west-carved-bank',
    stairLandingRampMouthX: [94.14, 95.82],
    horizontalBambooLog: { left: [94.12, 37.12], right: [91.86, 36.82] },
    organPipesSpanX: [92.38, 94.04],
    organPipesSpanZ: [37.18, 37.42],
    organPipeCount: 10,
    stoneSphereOnLog: { x: 92.12, z: 37.14, radiusM: 0.135 },
    riverPebbleCairn: { x: 91.80, z: 37.08, stones: 6 }
  };

  /**
   * Resolve exact walkable floor elevation, eye height & active floor label for any walker state,
   * including all 3 floors of Casa A-Frame, connecting staircases, and all outdoor building doorways/decks.
   */
  function resolveWalkerSurface(wState) {
    var wx = Number(wState && wState.x) || 91.85;
    var wz = Number(wState && wState.z) || 22.75;
    var fl = Number(wState && wState.floorLevel) || 0;
    var hl = toHouseLocal(wx, wz);

    // 2º Andar: Upstairs Mezzanine Loft, Dormers, South Sleeping Loft & Panoramic Lake Glass Balcony (y = 7.94 m)
    if (fl === 3) {
      var yF3 = 7.94;
      // Descending the 95°-rotated Transverse Tansu Staircase (lz in [-1.22, -0.18], lx from +0.18 down to -2.62)
      if (hl.lz >= -1.22 && hl.lz <= -0.18 && hl.lx >= -2.72 && hl.lx <= 0.24) {
        var tDownTansu = clamp((hl.lx - (-2.62)) / 2.80, 0, 1);
        yF3 = lerp(5.42, 7.94, tDownTansu);
      }
      return {
        y: Math.round(yF3 * 1000) / 1000,
        eyeOffset: hl.lz < -6.12 ? 1.66 : 1.54, // comfortable loft headroom under A-Frame pine rafters
        floorLevel: 3,
        floorLabel: HOUSE_FLOOR_LABELS[3]
      };
    }

    // 1º Andar: Main Living (6x6m) + Panoramic Home Office (6x7m) + South Reading Terrace threshold (y = 5.42 m)
    if (fl === 2) {
      var yF2 = 5.42;
      // Climbing UP the 95°-rotated Transverse Tansu Staircase (lz in [-1.22, -0.18], lx from -2.62 -> +0.18)
      if (hl.lz >= -1.22 && hl.lz <= -0.18 && hl.lx >= -2.72 && hl.lx <= 0.24) {
        var tUpTansu = clamp((hl.lx - (-2.62)) / 2.80, 0, 1);
        yF2 = lerp(5.42, 7.94, tUpTansu);
      } else if (hl.lx >= -3.02 && hl.lx <= -2.10 && hl.lz >= -4.60 && hl.lz <= -1.30) {
        // Descending DOWN the West Porão Staircase (50cm parallel to West wall: lx in [-2.98, -2.14], lz from -1.36 -> -4.52!)
        var tDownPorao = clamp((hl.lz - (-4.52)) / 3.16, 0, 1);
        yF2 = lerp(2.44, 5.42, tDownPorao);
      } else if (hl.lz > 6.44) {
        yF2 = 5.44; // South Terracotta Reading Terrace flush with the South Sliding Glass Door
      }
      return {
        y: Math.round(yF2 * 1000) / 1000,
        eyeOffset: 1.66,
        floorLevel: 2,
        floorLabel: HOUSE_FLOOR_LABELS[2]
      };
    }

    // Subsolo / Porão: Lower Lake-Facing 6x7m Floor (y = 2.44 m)
    if (fl === 1) {
      var yF1 = 2.44;
      // Climbing UP the West Porão Staircase (50cm parallel to West wall: lx in [-2.98, -2.14], lz from -4.52 -> -1.36!)
      if (hl.lx >= -3.02 && hl.lx <= -2.10 && hl.lz >= -4.60 && hl.lz <= -1.24) {
        var tUpPorao = clamp((hl.lz - (-4.52)) / 3.16, 0, 1);
        yF1 = lerp(2.44, 5.42, tUpPorao);
      }
      return {
        y: Math.round(yF1 * 1000) / 1000,
        eyeOffset: 1.66,
        floorLevel: 1,
        floorLabel: HOUSE_FLOOR_LABELS[1]
      };
    }

    // Outdoor Terrain + Solid Door Thresholds & Raised Timber Decks (floorLevel = 0)
    var baseY = computeTerrainElevation(wx, wz);

    // 1) South Terracotta Reading Terrace of 6x6m House (flush 5.44 m threshold into South Sliding Door!)
    if (Math.abs(hl.lx) <= 3.32 && hl.lz >= 6.42 && hl.lz <= 8.38) {
      baseY = Math.max(baseY, 5.44);
    }
    // 2) North Sandstone Forecourt Patio outside Subsolo Green French Doors (flush 2.44 m threshold!)
    if (Math.abs(hl.lx) <= 3.52 && hl.lz >= -8.30 && hl.lz <= -6.78) {
      baseY = 2.44;
    }
    // 3) Ø 6,0 m Geodesic Dome West Vestibule & Interior Terracotta-Brick Mandala Floor (2.46 m)
    var dDome = Math.hypot(wx - 100.15, wz - 18.85);
    if (dDome <= 1.92 || (wx >= 96.45 && wx <= 98.45 && wz >= 18.30 && wz <= 19.40)) {
      baseY = 2.46;
    }
    // 4) Pergolado Weathered Wooden Plank Deck (103.3..107.45, 14.7..20.68 -> smooth step up to 2.64 m!)
    if (wx >= 103.28 && wx <= 107.48 && wz >= 14.70 && wz <= 20.72) {
      var stepMix = 1.0 - smoothstep(20.25, 20.72, wz);
      baseY = lerp(Math.max(baseY, 2.44), 2.64, stepMix);
    }
    // 5) Bambu & Redes Rotated Wooden Plank Deck + Hammock-Net Pit + Waterfront Boardwalk + NW Stairs (bCx=105.0, bCz=10.0, bYaw=0.05)
    var bLoc = toBambooLocal(wx, wz);
    if (bLoc.lx >= -3.68 && bLoc.lx <= 2.74 && bLoc.lz >= -4.64 && bLoc.lz <= 4.64) {
      if (bLoc.lx >= -2.52) {
        // Main wooden deck top is 2.40 + 0.28 = 2.68 m
        baseY = 2.68;
        // Embedded Square Hammock-Net Lounge Pit (frame rim top 2.84 m, taut net surface 2.76 m!)
        if (bLoc.lx >= -2.14 && bLoc.lx <= 0.04 && bLoc.lz >= 1.10 && bLoc.lz <= 3.60) {
          var insideNet = (bLoc.lx > -1.96 && bLoc.lx < -0.14 && bLoc.lz > 1.28 && bLoc.lz < 3.42);
          if (insideNet) {
            var nU = (bLoc.lx - (-1.05)) / 0.91;
            var nV = (bLoc.lz - 2.35) / 1.07;
            var netSag = Math.max(0, 1 - (nU * nU * 0.45 + nV * nV * 0.45)) * 0.045;
            baseY = 2.76 - netSag;
          } else {
            baseY = 2.84;
          }
        }
      } else if (bLoc.lz >= -2.02 && bLoc.lz <= 1.62 && bLoc.lx >= -3.40) {
        // Low waterfront boardwalk dock (2.43 m)
        baseY = 2.43;
      } else if (bLoc.lz >= -4.08 && bLoc.lz <= -3.02) {
        // NW sloped wooden stairs descending cleanly from 2.68 m deck down to 2.42 m lakeside path
        var stMix = smoothstep(-3.60, -2.52, bLoc.lx);
        baseY = lerp(2.42, 2.68, stMix);
      }
    }
    // 6) 5,0 m-Tall Ateliê Concrete Workshop Floor, Connected Walk-In NW Alcove & Covered Front Apron (63.75, 10.9, yaw 0.475 -> flat 2.44 m!)
    var shop = buildingLocal(SCANNED_ATELIE, wx, wz);
    if ((shop.x >= -3.72 && shop.x <= 4.88 && Math.abs(shop.z) <= 3.88) ||
        (shop.x >= -6.28 && shop.x < -3.72 && shop.z >= -3.62 && shop.z <= 0.12)) {
      baseY = 2.44;
    }
    // 6b) Casinha Open Hall, Kitchen, Laundry Deck & West Cobblestone Patio (79.35, 9.75, yaw 0.066)
    var cottage = buildingLocal(SCANNED_EXTERIOR_ZONES.casinha, wx, wz);
    if (insideCasinha(cottage)) {
      baseY = cottage.z > 0.35 && cottage.x < 1.65 ? 2.44 : 2.448;
    } else if (cottage.x >= -5.85 && cottage.x < -4.10 && Math.abs(cottage.z) <= 3.85) {
      baseY = 2.44;
    }
    // 6c) Ø 5,04 m Circolozao / Domo de Telhas Interior Floor & 28.0° ESE 180° U-Scroll Portal Threshold (66.00, 22.55 -> 3.35 m!)
    var dTileDome = Math.hypot(wx - 66.00, wz - 22.55);
    var angTileSurf = (Math.atan2(wz - 22.55, wx - 66.00) * 180 / Math.PI + 360) % 360;
    var diffTileSurf = Math.abs(((angTileSurf - 28.0 + 540) % 360) - 180);
    if (dTileDome <= 2.30 || (dTileDome <= 2.92 && diffTileSurf <= 13.0)) {
      baseY = 3.35;
    }
    // 7) Stone-Paved Car Driveway Ramp ('rampa de pedras rente ao muro', 5.90 m -> 8.60 m -> 8.90 m upper street!)
    var rampWalkY = evaluateStoneCarRampSurfaceY(wx, wz);
    if (rampWalkY !== null) {
      baseY = rampWalkY + 0.068;
    }

    return {
      y: Math.round(baseY * 1000) / 1000,
      eyeOffset: 1.70,
      floorLevel: 0,
      floorLabel: HOUSE_FLOOR_LABELS[0]
    };
  }

  // Exact rotated local coordinate helper for Bambu & Redes pavilion (bCx=105.0, bCz=10.0, bYaw=0.05)
  function toBambooLocal(wx, wz) {
    var dx = wx - 105.0, dz = wz - 10.0;
    var c = Math.cos(0.05), s = Math.sin(0.05);
    return { lx: dx * c + dz * s, lz: -dx * s + dz * c };
  }

  function fromBambooLocal(lx, lz) {
    var c = Math.cos(0.05), s = Math.sin(0.05);
    return { x: 105.0 + lx * c - lz * s, z: 10.0 + lx * s + lz * c };
  }

  /**
   * Exact overhead/ceiling height detector for anthropodes (Kid, Maya, Ant, Flyers).
   * Returns { ceilingY, clearanceM, kind } so jumps, flight, and tall poses never clip roofs/beams/boxes.
   */
  function resolveCeilingHeight(wx, wz, floorLevel, floorY) {
    var fl = Number(floorLevel) || 0;
    var fY = Number.isFinite(Number(floorY)) ? Number(floorY) : resolveWalkerSurface({ x: wx, z: wz, floorLevel: fl }).y;
    var bestY = Infinity;
    var bestKind = 'open-sky';
    function take(yVal, kind) {
      if (Number.isFinite(yVal) && yVal > fY + 0.08 && yVal < bestY) {
        bestY = yVal;
        bestKind = kind;
      }
    }

    var hl = toHouseLocal(wx, wz);
    if (fl === 1 && Math.abs(hl.lx) <= 3.50 && hl.lz >= -6.82 && hl.lz <= 0.32) {
      var inPoraoStair = (hl.lx >= -3.02 && hl.lx <= -2.10 && hl.lz >= -4.60 && hl.lz <= -1.30);
      if (!inPoraoStair) take(5.24, 'house-porao-slab');
      else take(7.76, 'house-stairwell');
    } else if (fl === 2 && Math.abs(hl.lx) <= 3.50 && hl.lz >= -6.82 && hl.lz <= 6.50) {
      var inTansuStair = (hl.lz >= -1.25 && hl.lz <= -0.15 && hl.lx >= -2.72 && hl.lx <= 0.25);
      if (hl.lz < 0.38 && !inTansuStair) take(7.76, 'house-loft-slab');
      else {
        var r2H = Math.max(2.15, 4.95 - Math.abs(hl.lx) * 0.72);
        take(5.42 + r2H, 'house-aframe-roof');
      }
    } else if (fl === 3 && Math.abs(hl.lx) <= 3.50 && hl.lz >= -6.82 && hl.lz <= 6.50) {
      var r3H = Math.max(1.35, 3.10 - Math.abs(hl.lx) * 0.56);
      take(7.94 + r3H, 'house-loft-rafters');
    }

    if (fl === 0) {
      // Bambu & Redes woven vault, hanging projector box & catenary suspended hammock
      var bLoc = toBambooLocal(wx, wz);
      if (Math.abs(bLoc.lx) <= 2.58 && Math.abs(bLoc.lz) <= 4.25) {
        var bY = computeTerrainElevation(105.0, 10.0);
        var uN = clamp(bLoc.lx / 2.55, -1, 1);
        take(bY + 3.86 - uN * uN * 0.98 + Math.cos(bLoc.lz * 0.42) * 0.12, 'bamboo-vault');
        if (Math.abs(bLoc.lx) <= 0.26 && Math.abs(bLoc.lz - (-0.75)) <= 0.24) {
          take(bY + 2.525, 'bamboo-projector');
        }
        if (Math.abs(bLoc.lx - 1.35) <= 0.42 && bLoc.lz >= -1.85 && bLoc.lz <= 0.95) {
          var ht = clamp((bLoc.lz - (-1.85)) / 2.80, 0, 1);
          take(bY + 1.48 - Math.sin(ht * Math.PI) * 0.48, 'bamboo-hammock');
        }
      }
      // Ø 6.0 m Geodesic Dome canopy
      var dDm = Math.hypot(wx - 100.15, wz - 18.85);
      if (dDm <= 2.95) {
        var dBase = computeTerrainElevation(100.15, 18.85);
        take(dBase + 0.40 + Math.sqrt(Math.max(0, 3.0 * 3.0 - dDm * dDm)), 'geodesic-dome');
      }
      // Ø 5.04 m Tile Dome canopy
      var dTd = Math.hypot(wx - 66.00, wz - 22.55);
      if (dTd <= 2.45) {
        take(3.35 + Math.sqrt(Math.max(0, 2.52 * 2.52 - dTd * dTd)), 'tile-dome');
      }
      // Ateliê ceiling & NW alcove
      var shop = buildingLocal(SCANNED_ATELIE, wx, wz);
      if (shop.x >= -6.28 && shop.x <= -3.72 && shop.z >= -3.62 && shop.z <= 0.12) {
        take(2.44 + 2.82, 'atelie-alcove');
      } else if (shop.x >= -3.72 && shop.x <= 4.88 && Math.abs(shop.z) <= 3.88) {
        take(2.44 + 3.65, 'atelie-roof');
      }
      // Casinha porch / hall ceiling
      var cot = buildingLocal(SCANNED_EXTERIOR_ZONES.casinha, wx, wz);
      if (insideCasinha(cot)) {
        take(2.44 + 2.58, 'casinha-ceiling');
      }
    }

    return {
      ceilingY: bestY,
      clearanceM: Number.isFinite(bestY) ? Math.max(0, Math.round((bestY - fY) * 1000) / 1000) : Infinity,
      kind: bestKind
    };
  }

  /**
   * 4-way edge/drop-off detector for grounded anthropodes (decks, stairs, balconies, pond bank).
   */
  function detectDropEdge(wx, wz, floorLevel, bodyRadius) {
    var fl = Number(floorLevel) || 0;
    var r = Math.max(0.04, Number(bodyRadius) || 0.22);
    var probe = r + 0.20;
    var curY = resolveWalkerSurface({ x: wx, z: wz, floorLevel: fl }).y;
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    var maxDrop = 0, edgeX = 0, edgeZ = 0;
    for (var i = 0; i < dirs.length; i++) {
      var px = wx + dirs[i][0] * probe;
      var pz = wz + dirs[i][1] * probe;
      var py = resolveWalkerSurface({ x: px, z: pz, floorLevel: fl }).y;
      var drop = curY - py;
      if (drop > maxDrop) {
        maxDrop = drop;
        edgeX = dirs[i][0];
        edgeZ = dirs[i][1];
      }
    }
    return {
      nearEdge: maxDrop > 0.20,
      steepEdge: maxDrop > 0.42,
      dropM: Math.round(Math.max(0, maxDrop) * 1000) / 1000,
      edgeDirX: edgeX,
      edgeDirZ: edgeZ
    };
  }

  /**
   * Shared solid collision + edge-guard resolver for Kid, Maya, and Ant.
   * Slides smoothly along Bambu & Redes bar, projector sheet, chairs, glass table,
   * balustrades, bamboo columns, campfire pit, tree trunks, and actor-to-actor separation.
   */
  function resolveAnthropodeCollisions(nx, nz, prevX, prevZ, fl, opts) {
    var o = opts || {};
    var r = Math.max(0.025, Number(o.radius) || 0.22);
    var x = clamp(Number(nx), 4.0, 116.8);
    var z = clamp(Number(nz), 2.5, 57.6);
    var hitWall = false;
    var hitEdge = false;

    function pushCircle(cx, cz, cr) {
      var dx = x - cx, dz = z - cz;
      var minD = cr + r;
      var d = Math.hypot(dx, dz);
      if (d < minD) {
        if (d < 1e-4) { dx = prevX - cx; dz = prevZ - cz; d = Math.hypot(dx, dz) || 1; }
        x = cx + (dx / d) * minD;
        z = cz + (dz / d) * minD;
        hitWall = true;
      }
    }

    if ((fl || 0) === 0) {
      // Campfire pit
      pushCircle(70.0, 13.55, 0.72);

      // Bambu & Redes solid props & barriers in exact rotated local space
      var bL = toBambooLocal(x, z);
      var bPrev = toBambooLocal(prevX, prevZ);
      var bChanged = false;
      function pushLocalBox(x0, x1, z0, z1) {
        var ex0 = x0 - r, ex1 = x1 + r, ez0 = z0 - r, ez1 = z1 + r;
        if (bL.lx > ex0 && bL.lx < ex1 && bL.lz > ez0 && bL.lz < ez1) {
          var dLeft = bL.lx - ex0, dRight = ex1 - bL.lx;
          var dFront = bL.lz - ez0, dBack = ez1 - bL.lz;
          var m = Math.min(dLeft, dRight, dFront, dBack);
          if (m === dLeft) bL.lx = ex0;
          else if (m === dRight) bL.lx = ex1;
          else if (m === dFront) bL.lz = ez0;
          else bL.lz = ez1;
          bChanged = true; hitWall = true;
        }
      }
      function pushLocalCircle(cx, cz, cr) {
        var dx = bL.lx - cx, dz = bL.lz - cz;
        var minD = cr + r;
        var d = Math.hypot(dx, dz);
        if (d < minD) {
          if (d < 1e-4) { dx = bPrev.lx - cx; dz = bPrev.lz - cz; d = Math.hypot(dx, dz) || 1; }
          bL.lx = cx + (dx / d) * minD;
          bL.lz = cz + (dz / d) * minD;
          bChanged = true; hitWall = true;
        }
      }
      if (Math.abs(bL.lx) < 3.6 && Math.abs(bL.lz) < 5.2) {
        // East wooden bar counter
        pushLocalBox(2.13, 2.57, 0.125, 2.075);
        // Hanging Yoga projector sheet barrier (cloth wall at bLz = -3.85)
        pushLocalBox(-1.32, 1.32, -3.93, -3.77);
        // Two dark woven café chairs & round glass table
        pushLocalCircle(0.35, -3.15, 0.44);
        pushLocalCircle(1.10, -3.10, 0.25);
        pushLocalCircle(-0.38, -3.20, 0.25);
        // West 3-rail balustrades flanking the open waterfront dock
        pushLocalBox(-2.60, -2.44, -3.96, -1.94);
        pushLocalBox(-2.60, -2.44, 1.54, 4.06);
        // 6 bundled bamboo culm columns
        var cols = [[-2.48, -4.15], [2.48, -4.15], [-2.48, 0.0], [2.48, 0.0], [-2.48, 4.15], [2.48, 4.15]];
        for (var ci = 0; ci < cols.length; ci++) pushLocalCircle(cols[ci][0], cols[ci][1], 0.12);
        if (bChanged) {
          var backW = fromBambooLocal(bL.lx, bL.lz);
          x = backW.x; z = backW.z;
        }
      }

      // Planted tree trunks
      if (Array.isArray(o.pickTargets)) {
        var trunkR = o.species === 'ant' ? 0.06 : 0.16;
        for (var ti = 0; ti < o.pickTargets.length; ti++) {
          var ot = o.pickTargets[ti];
          if (!ot || ot.type !== 'plant') continue;
          pushCircle(ot.x, ot.z, trunkR);
        }
      }
    }

    // Soft actor separation (e.g. Player Kid vs autonomous Maya standing side-by-side mirroring yoga)
    if (o.otherActors && Array.isArray(o.otherActors)) {
      for (var oi = 0; oi < o.otherActors.length; oi++) {
        var oa = o.otherActors[oi];
        if (!oa || !Number.isFinite(oa.x) || !Number.isFinite(oa.z)) continue;
        pushCircle(oa.x, oa.z, Number(oa.r) || 0.34);
      }
    }

    // Edge-drop safety clamp (prevents accidental walking/circling straight off elevated deck rims or balconies when not airborne)
    if (!o.allowDrop && !o.canClimb) {
      var prevSurfY = resolveWalkerSurface({ x: prevX, z: prevZ, floorLevel: fl || 0 }).y;
      var nextSurfY = resolveWalkerSurface({ x: x, z: z, floorLevel: fl || 0 }).y;
      var maxDropAllowed = Number.isFinite(o.maxDropM) ? o.maxDropM : 0.44;
      if (prevSurfY - nextSurfY > maxDropAllowed) {
        // Allow sliding along either axis that stays safely on the surface
        var tryX = resolveWalkerSurface({ x: x, z: prevZ, floorLevel: fl || 0 }).y;
        var tryZ = resolveWalkerSurface({ x: prevX, z: z, floorLevel: fl || 0 }).y;
        if (prevSurfY - tryX <= maxDropAllowed) { z = prevZ; }
        else if (prevSurfY - tryZ <= maxDropAllowed) { x = prevX; }
        else { x = prevX; z = prevZ; }
        hitEdge = true;
      }
    }

    return { x: x, z: z, hitWall: hitWall, hitEdge: hitEdge };
  }

  /**
   * Pure multi-story & doorway walker transition engine:
   * - Entering ANY house doorway from outdoors (South Sliding Door -> Floor 2; North/East/West Porão Doors -> Floor 1)
   *   locks smoothly onto that floor slab so the walker NEVER falls through the floor.
   * - Walking onto the West Tansu Bookshelf Stairs climbs/descends smoothly between 1º Andar (5.42 m) and 2º Andar (7.94 m).
   * - Walking onto the East Porão Stairs climbs/descends smoothly between Subsolo (2.44 m) and 1º Andar (5.42 m).
   * - Upper-story walls & glass balcony railings gently prevent accidental 3 m / 5.5 m falls out of windows.
   */
  function stepWalkerState(prevState, rawNextX, rawNextZ) {
    var prevX = Number(prevState && prevState.x) || 91.85;
    var prevZ = Number(prevState && prevState.z) || 22.75;
    var fl = Number(prevState && prevState.floorLevel) || 0;
    var nx = clamp(Number(rawNextX), 4.0, 116.8);
    var nz = clamp(Number(rawNextZ), 2.5, 57.6);
    var prevHL = toHouseLocal(prevX, prevZ);
    var hl = toHouseLocal(nx, nz);
    var prevSurf = resolveWalkerSurface({ x: prevX, z: prevZ, floorLevel: fl });
    var announcedFloor = null;

    if (fl === 0) {
      var inMainSouth = (Math.abs(hl.lx) <= 3.20 && hl.lz >= 0.38 && hl.lz <= 6.46);
      var inMainNorth = (Math.abs(hl.lx) <= 3.60 && hl.lz >= -6.76 && hl.lz < 0.38);
      var inPoraoEnvelope = (Math.abs(hl.lx) <= 3.42 && hl.lz >= -6.82 && hl.lz <= 0.30);

      // A) Walking into 1º Andar (5.42 m) from the South Reading Terrace / South Sliding Glass Door (or upper side paths >= 4.55 m)
      if ((inMainSouth || inMainNorth) && prevSurf.y >= 4.55) {
        fl = 2;
        announcedFloor = HOUSE_FLOOR_LABELS[2];
        hl.lx = clamp(hl.lx, -3.02, 3.02);
      } else if (inPoraoEnvelope && prevSurf.y < 3.65) {
        // B) Walking into Subsolo / Porão (2.44 m) from North Lake Patio, East Dome Corridor, or West Cellar Door!
        var viaNorthDoor = (prevHL.lz <= -6.55 && Math.abs(hl.lx) <= 3.08);
        var viaEastDoor = (prevHL.lx >= 3.15 && hl.lz >= -5.05 && hl.lz <= -1.85);
        var viaWestDoor = (prevHL.lx <= -3.15 && hl.lz >= -2.35 && hl.lz <= -1.10);
        var alreadyInsideLow = (Math.abs(prevHL.lx) <= 3.42 && prevHL.lz >= -6.82 && prevHL.lz <= 0.30);
        if (viaNorthDoor || viaEastDoor || viaWestDoor || alreadyInsideLow) {
          fl = 1;
          announcedFloor = HOUSE_FLOOR_LABELS[1];
        } else {
          // Solid concrete exterior wall beside doors: slide cleanly along outer wall
          if (Math.abs(prevHL.lx) >= 3.35) hl.lx = (prevHL.lx > 0 ? 3.46 : -3.46);
          else if (prevHL.lz <= -6.75) hl.lz = -6.86;
          var slid0 = fromHouseLocal(hl.lx, hl.lz);
          nx = slid0.x; nz = slid0.z;
        }
      } else if (inMainSouth && prevSurf.y < 4.55) {
        // Walking outdoors along mid-slope East/West stone ramps beside the 6x6m masonry foundation plinth: glide along outer wall!
        hl.lx = (prevHL.lx >= 0 ? 3.28 : -3.28);
        var slidPlinth = fromHouseLocal(hl.lx, hl.lz);
        nx = slidPlinth.x; nz = slidPlinth.z;
      }

      // C) Ø 6,0 m Geodesic Dome 40 cm inner/outer stacked-tile bed curb guidance (enter cleanly via West doorway Z=18.30..19.40, OR Explorer can hop over 40cm rim!)
      var dDomeNext = Math.hypot(nx - 100.15, nz - 18.85);
      var dDomePrev = Math.hypot(prevX - 100.15, prevZ - 18.85);
      var inWestDomePortal = (nz >= 18.30 && nz <= 19.40 && nx <= 100.15);
      var isExplorerAirborne = Boolean(prevState && prevState.allowRimHop);
      if (!inWestDomePortal && !isExplorerAirborne && dDomeNext > 1.80 && dDomeNext < 3.12) {
        var pushR = (dDomePrev <= 1.85) ? 1.79 : 3.13;
        var angD = Math.atan2(nz - 18.85, nx - 100.15);
        nx = 100.15 + Math.cos(angD) * pushR;
        nz = 18.85 + Math.sin(angD) * pushR;
      }

      // D) Ø 5,04 m Circolozao (Domo de Telhas) stacked-tile wall guidance (walk straight inside via 28.0° ESE portal!)
      var dTileNext = Math.hypot(nx - 66.00, nz - 22.55);
      var dTilePrev = Math.hypot(prevX - 66.00, prevZ - 22.55);
      var angTile = (Math.atan2(nz - 22.55, nx - 66.00) * 180 / Math.PI + 360) % 360;
      var inTileDomePortal = Math.abs(((angTile - 28.0 + 540) % 360) - 180) <= 12.5;
      if (!inTileDomePortal && dTileNext > 2.18 && dTileNext < 2.70) {
        var pushTileR = (dTilePrev <= 2.24) ? 2.17 : 2.72;
        var angTRad = Math.atan2(nz - 22.55, nx - 66.00);
        nx = 66.00 + Math.cos(angTRad) * pushTileR;
        nz = 22.55 + Math.sin(angTRad) * pushTileR;
      }
    } else if (fl === 1) {
      // Inside Subsolo / Porão (2.44 m): check West-wall-parallel stairs UP (lx in [-3.02, -2.10], reaching lz >= -1.86) OR walk-out through ground doors!
      if (hl.lx >= -3.02 && hl.lx <= -2.10 && hl.lz >= -1.86 && prevHL.lz <= -1.25 && prevHL.lx >= -3.10 && prevHL.lx <= -2.02) {
        fl = 2;
        hl.lz = -1.24;
        announcedFloor = HOUSE_FLOOR_LABELS[2];
      } else if (hl.lz < -6.84 && hl.lx >= -3.05 && hl.lx <= 3.12) {
        fl = 0; // Walked out North Lake French Doors onto Sandstone Patio (2.44 m)
      } else if (hl.lx > 3.44 && hl.lz >= -5.02 && hl.lz <= -1.88) {
        fl = 0; // Walked out East 3-Panel Sliding Door onto Dome Corridor (2.40 m)
      } else if (hl.lx < -3.44 && hl.lz >= -2.28 && hl.lz <= -1.12) {
        fl = 0; // Walked out West Cellar Door onto West Path (2.40 m)
      } else {
        if (!(hl.lz >= -5.02 && hl.lz <= -1.88 && hl.lx > 3.25) && !(hl.lz >= -2.28 && hl.lz <= -1.12 && hl.lx < -3.25)) {
          hl.lx = clamp(hl.lx, -3.26, 3.26);
        }
        if (!(hl.lx >= -3.05 && hl.lx <= 3.12 && hl.lz < -6.68)) {
          hl.lz = clamp(hl.lz, -6.70, 0.18);
        }
      }
      if (fl !== 0) {
        var w1 = fromHouseLocal(hl.lx, hl.lz);
        nx = w1.x; nz = w1.z;
      }
    } else if (fl === 2) {
      // Inside 1º Andar • Casa & Home Office (5.42 m):
      // 1) Climbing UP the 95°-rotated Transverse Tansu Stairs (lz in [-1.22, -0.18], climbing left-to-right reaching lx >= +0.06 -> 2º Andar!)
      if (hl.lz >= -1.22 && hl.lz <= -0.18 && hl.lx >= 0.06 && prevHL.lx <= 0.22 && prevHL.lz >= -1.30 && prevHL.lz <= -0.10) {
        fl = 3;
        hl.lx = 0.34;
        announcedFloor = HOUSE_FLOOR_LABELS[3];
      } else if (hl.lx >= -3.02 && hl.lx <= -2.10 && hl.lz <= -4.22 && prevHL.lz >= -4.60 && prevHL.lx >= -3.10 && prevHL.lx <= -2.02) {
        // 2) Descending DOWN the West Porão Stairs (50cm parallel to West wall: lx in [-2.98, -2.14], reaching bottom at lz <= -4.22 -> Subsolo!)
        fl = 1;
        hl.lz = -4.68;
        announcedFloor = HOUSE_FLOOR_LABELS[1];
      } else if (hl.lz > 8.38 || (hl.lz > 6.50 && Math.abs(hl.lx) > 3.32)) {
        // 3) Walked out through the South Sliding Door across the South Reading Terrace onto outdoor 5.40m paths/lawn!
        fl = 0;
      } else {
        // Keep walker safely inside upper-floor walls (open across South Reading Terrace threshold lz >= 6.42!)
        if (hl.lz < 0.38) {
          hl.lx = clamp(hl.lx, -3.46, 3.46);
          hl.lz = Math.max(-6.62, hl.lz);
        } else if (hl.lz <= 6.46) {
          hl.lx = clamp(hl.lx, -3.04, 3.04);
        } else {
          hl.lx = clamp(hl.lx, -3.28, 3.28);
        }
      }
      if (fl !== 0) {
        var w2 = fromHouseLocal(hl.lx, hl.lz);
        nx = w2.x; nz = w2.z;
      }
    } else if (fl === 3) {
      // Upstairs on 2º Andar • Mezanino, Mansardas & Varanda (7.94 m):
      // 1) Descending DOWN the 95°-rotated Transverse Tansu Stairs (lz in [-1.22, -0.18], moving right-to-left reaching lx <= -2.38 -> 1º Andar!)
      if (hl.lz >= -1.22 && hl.lz <= -0.18 && hl.lx <= -2.38 && prevHL.lx >= -2.65 && prevHL.lz >= -1.30 && prevHL.lz <= -0.10) {
        fl = 2;
        hl.lx = -2.78;
        announcedFloor = HOUSE_FLOOR_LABELS[2];
      } else {
        // Balcony doorway & tempered-glass balcony railing bounds (lz = -7.20 .. -6.15)
        if (hl.lz < -6.12) {
          if (prevHL.lz >= -6.12 && Math.abs(hl.lx) > 1.26) {
            hl.lz = -6.08; // Recessed loft gable wall beside the center sliding balcony door
          } else {
            hl.lx = clamp(hl.lx, -2.76, 2.76);
            hl.lz = Math.max(-7.20, hl.lz); // Tempered-glass balcony railing!
          }
        } else if (hl.lz <= 0.38) {
          // North 6x7m Mezzanine & East/West Dormer Alcoves + Transverse Tansu Stairwell
          var inDormerBay = (hl.lz >= -4.55 && hl.lz <= -2.15);
          var maxLoftX = inDormerBay ? 3.45 : 2.76;
          var minLoftX = (hl.lz >= -1.22 && hl.lz <= -0.18) ? -2.72 : -maxLoftX;
          hl.lx = clamp(hl.lx, minLoftX, maxLoftX);
        } else {
          // South 6x6m Sleeping Loft (accessed via center gable archway |lx| <= 1.25)
          hl.lx = clamp(hl.lx, -1.32, 1.32);
          hl.lz = Math.min(6.05, hl.lz);
        }
      }
      var w3 = fromHouseLocal(hl.lx, hl.lz);
      nx = w3.x; nz = w3.z;
    }

    var nextSurf = resolveWalkerSurface({ x: nx, z: nz, floorLevel: fl });
    return {
      x: nx,
      z: nz,
      floorLevel: fl,
      elevation: nextSurf.y,
      eyeOffset: nextSurf.eyeOffset,
      floorLabel: nextSurf.floorLabel,
      announcedFloor: announcedFloor
    };
  }

  /**
   * Explicitly move the walker to a requested house floor (1 = Subsolo, 2 = 1º Andar, 3 = 2º Andar • Varanda, 0 = Terreno)
   * placing them cleanly inside that floor if they weren't already within its footprint.
   */
  function changeHouseFloor(prevState, targetFloor) {
    var tf = clamp(Math.round(Number(targetFloor) || 0), 0, 3);
    var curX = Number(prevState && prevState.x) || 91.85;
    var curZ = Number(prevState && prevState.z) || 22.75;
    var curYaw = Number(prevState && prevState.yawRad) || 0;
    var curPitch = Number(prevState && prevState.pitchRad) || -0.07;
    var hl = toHouseLocal(curX, curZ);

    if (tf === 1) {
      var inF1 = (Math.abs(hl.lx) <= 3.1 && hl.lz >= -6.5 && hl.lz <= -0.3);
      var p1 = inF1 ? fromHouseLocal(hl.lx, hl.lz) : fromHouseLocal(0.6, -4.4);
      var s1 = resolveWalkerSurface({ x: p1.x, z: p1.z, floorLevel: 1 });
      return { x: p1.x, z: p1.z, floorLevel: 1, elevation: s1.y, eyeOffset: s1.eyeOffset, yawRad: inF1 ? curYaw : 0.14, pitchRad: curPitch, floorLabel: HOUSE_FLOOR_LABELS[1] };
    }
    if (tf === 2) {
      var inF2 = (Math.abs(hl.lx) <= 2.9 && hl.lz >= -6.4 && hl.lz <= 6.2);
      var p2 = inF2 ? fromHouseLocal(hl.lx, hl.lz) : fromHouseLocal(0.4, -2.5);
      var s2 = resolveWalkerSurface({ x: p2.x, z: p2.z, floorLevel: 2 });
      return { x: p2.x, z: p2.z, floorLevel: 2, elevation: s2.y, eyeOffset: s2.eyeOffset, yawRad: inF2 ? curYaw : 0.10, pitchRad: curPitch, floorLabel: HOUSE_FLOOR_LABELS[2] };
    }
    if (tf === 3) {
      var inF3 = (Math.abs(hl.lx) <= 2.2 && hl.lz >= -7.1 && hl.lz <= 5.8);
      var p3 = inF3 ? fromHouseLocal(hl.lx, hl.lz) : fromHouseLocal(0.2, -5.6);
      var s3 = resolveWalkerSurface({ x: p3.x, z: p3.z, floorLevel: 3 });
      return { x: p3.x, z: p3.z, floorLevel: 3, elevation: s3.y, eyeOffset: s3.eyeOffset, yawRad: inF3 ? curYaw : 0.18, pitchRad: -0.14, floorLabel: HOUSE_FLOOR_LABELS[3] };
    }
    // tf === 0 -> step outside onto South Reading Terrace or North Forecourt Patio depending on current Z
    var outPt = (hl.lz >= 0) ? fromHouseLocal(0.9, 7.3) : fromHouseLocal(0.6, -7.6);
    var s0 = resolveWalkerSurface({ x: outPt.x, z: outPt.z, floorLevel: 0 });
    return { x: outPt.x, z: outPt.z, floorLevel: 0, elevation: s0.y, eyeOffset: s0.eyeOffset, yawRad: curYaw, pitchRad: curPitch, floorLabel: HOUSE_FLOOR_LABELS[0] };
  }

  // Official pinned GPS coordinates of the lot in Paraíso, SC (https://maps.app.goo.gl/GUNYKqsjnbVaVw4h8)
  var PARAISO_GEO_PIN = {
    lat: -26.6648331,
    lon: -53.6546946,
    baseAltitudeAslMeters: 439.0,
    mapRotationDeg: 103.4132,
    houseFrontBottomElevationMeters: 5.4,
    domeAndUnderfloorElevationMeters: 2.4,
    garageElevationMeters: 5.9,
    palmeiraAzulTopTriangleElevationMeters: 8.9,
    houseToDomeDropMeters: 3.0
  };

  function smoothstep(edge0, edge1, x) {
    var t = clamp((x - edge0) / ((edge1 - edge0) || 1e-6), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function hashString01(str) {
    var h = 2166136261;
    var s = String(str || '');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 10000) / 10000;
  }

  var BOTANICAL_ARCHETYPES = [
    'citrus-upright',
    'prunus-vase',
    'pome-persimmon-leader',
    'fig-gnarled-palmate',
    'araucaria-candelabra',
    'cupressus-pyramid',
    'bismarckia-fan-palm',
    'feather-palm',
    'musa-banana-clump',
    'zingiber-heliconia-clump',
    'vitis-espalier',
    'liana-climber',
    'myrtaceae-mottled',
    'tropical-broad-evergreen',
    'cashew-sprawling',
    'theobroma-jorquette',
    'pinnate-umbrella-forest',
    'annonaceae-distichous',
    'shrub-berry-bloom',
    'rosette-herb'
  ];

  // Orchard-scale targets, not wild maxima or field measurements. See docs/lote-sun-and-botany.md.
  // Month arrays describe illustrative southern Brazilian flowering and fruiting windows.
  var SPECIES_TRAITS = {
    'eugenia uniflora': {
      leafType: 'pitanga', barkColor: [0.52, 0.45, 0.36, 1],
      habitLabel: 'Copa arredondada, ramificada desde a base', leafMorphology: 'Folhas opostas e brilhantes, com brotação avermelhada',
      adultHeightM: 4, adultCrownRadiusM: 2.3, growthRate: 0.27, clearBole: 0.16, widthExponent: 0.83,
      flowerMonths: [8, 9, 10], fruitMonths: [10, 11, 12]
    },
    'eugenia involucrata': {
      habitLabel: 'Copa alongada sobre tronco liso e descamante', leafMorphology: 'Folhas opostas, alongadas e lustrosas',
      adultHeightM: 7.5, adultCrownRadiusM: 2.65, growthRate: 0.16, clearBole: 0.36,
      firstBearingAge: 4, flowerMonths: [8, 9], fruitMonths: [10, 11]
    },
    'eugenia brasiliensis': {
      habitLabel: 'Copa densa e vertical da Mata Atlântica', adultHeightM: 6.5, adultCrownRadiusM: 2.4,
      growthRate: 0.15, firstBearingAge: 5, foliageColor: [0.10, 0.36, 0.18, 1]
    },
    'eugenia selloi': {
      habitLabel: 'Arbusto baixo e ramificado da restinga', adultHeightM: 2, adultCrownRadiusM: 1.15, leafDensity: 0.7,
      growthRate: 0.32, clearBole: 0.12, widthExponent: 0.8
    },
    'eugenia luschnathiana': {
      habitLabel: 'Copa compacta e arredondada', adultHeightM: 4.5, adultCrownRadiusM: 2, growthRate: 0.18
    },
    'psidium guajava': {
      leafMorphology: 'Folhas opostas, ovais a elípticas, com nervuras laterais bem marcadas'
    },
    'psidium cattleyanum': {
      leafType: 'myrtle',
      habitLabel: 'Copa baixa e densa sobre tronco descamante', adultHeightM: 3.4, adultCrownRadiusM: 1.65,
      growthRate: 0.23, clearBole: 0.21, flowerMonths: [10, 11, 12], fruitMonths: [1, 2, 3, 4]
    },
    'cariniana legalis': {
      leafMorphology: 'Folhas simples e alternas, com perda parcial no inverno',
      winterRetention: 0.58, clearBole: 0.68, growthRate: 0.0848, firstBearingAge: 15,
      fruitColor: [0.45, 0.30, 0.17, 1]
    },
    'cordia americana': {
      habitLabel: 'Copa estreita e ascendente', leafMorphology: 'Folhas simples e alternas, com perda parcial no inverno',
      adultHeightM: 13, adultCrownRadiusM: 2.7, growthRate: 0.13, clearBole: 0.53,
      winterRetention: 0.35, centralLeader: true, firstBearingAge: 7
    },
    'hymenaea courbaril': {
      habitLabel: 'Fuste alto e copa ampla', leafMorphology: 'Folhas com dois folíolos curvos e coriáceos',
      clearBole: 0.54, centralLeader: true, leafletPairs: 1, firstBearingAge: 12,
      foliageColor: [0.12, 0.39, 0.19, 1], fruitColor: [0.43, 0.24, 0.12, 1]
    },
    'inga edulis': {
      habitLabel: 'Copa larga e sombreira de crescimento rápido', leafMorphology: 'Folhas pinadas com pares de folíolos e raque alada',
      adultHeightM: 9, adultCrownRadiusM: 4.3, growthRate: 0.34, widthExponent: 0.8,
      clearBole: 0.29, leafletPairs: 4, fruitMonths: [1, 2, 3], fruitColor: [0.49, 0.65, 0.25, 1]
    },
    'spondias purpurea': {
      habitLabel: 'Copa aberta sobre tronco baixo', adultHeightM: 5.5, adultCrownRadiusM: 2.9,
      clearBole: 0.22, winterRetention: 0, growthRate: 0.25, fruitColor: [0.88, 0.22, 0.09, 1]
    },
    'spondias mombin': { adultHeightM: 12, adultCrownRadiusM: 4, clearBole: 0.46, winterRetention: 0.25 },
    'genipa americana': {
      habitLabel: 'Copa arredondada, parcialmente caduca', leafMorphology: 'Folhas grandes, simples e opostas',
      adultHeightM: 10, adultCrownRadiusM: 3.7, winterRetention: 0.5
    },
    'morus nigra': {
      archetype: 'tropical-broad-evergreen', habitLabel: 'Copa larga de ramos pendentes',
      leafMorphology: 'Folhas simples, serrilhadas e caducas', winterRetention: 0,
      clearBole: 0.23, fruitColor: [0.22, 0.08, 0.20, 1]
    },
    'alibertia edulis': {
      habitLabel: 'Arvoreta de copa arredondada do Cerrado', leafMorphology: 'Folhas simples, opostas e coriáceas',
      adultHeightM: 4, adultCrownRadiusM: 1.8, growthRate: 0.18, firstBearingAge: 4
    },
    'bixa orellana': {
      habitLabel: 'Arbusto alto, ramificado na base', leafMorphology: 'Folhas simples e cordiformes',
      adultHeightM: 3.6, adultCrownRadiusM: 1.9, growthRate: 0.31
    }
  };

  // Representative windows from lote_categorias.csv and dated fruit/flower
  // records in lote.csv. Photos describe a variety, sometimes before this pin.
  var ORCHARD_MONTHS = {
    'citricas': [5, 6, 7, 8, 9, 10],
    'rosaceas-temperadas': [10, 11, 12, 1, 2, 3],
    'viticultura': [12, 1, 2],
    'pequenas-frutas-berries': [10, 11, 12, 1, 2, 3],
    'tropicais-subtropicais': [12, 1, 2, 3, 4, 5],
    'amazonicas-sombreadas': [12, 1, 2, 3, 4, 5]
  };

  function classifyPlantArchitecture(plant) {
    var profile = basePlantArchitecture(plant);
    var species = String(plant && plant.nome_cientifico || '').trim().toLowerCase().split(/\s+/).slice(0, 2).join(' ');
    if (species === 'psidium cattleianum') species = 'psidium cattleyanum';
    if (Object.prototype.hasOwnProperty.call(SPECIES_TRAITS, species)) Object.assign(profile, SPECIES_TRAITS[species]);
    var category = plant && plant.categoria_id;
    if (!profile.fruitMonths && Object.prototype.hasOwnProperty.call(ORCHARD_MONTHS, category)) {
      profile.fruitMonths = ORCHARD_MONTHS[category];
    }
    if (profile.subType === 'sakura') profile.fruitMonths = [];
    if (profile.subType === 'pear') profile.flowerMonths = [9];
    if (plant && plant.id === 'pessego-branco') profile.flowerMonths = [6, 7, 8];
    if (plant && plant.id === 'ameixa-santa-rosa') profile.flowerMonths = [7, 8];
    profile.leafType = nature.leafType(profile);
    return profile;
  }

  function basePlantArchitecture(plant) {
    var p = plant || {};
    var pid = String(p.id || '').toLowerCase();
    var sci = String(p.nome_cientifico || '').trim().toLowerCase().replace(/\s+/g, ' ');
    var fam = String(p.familia || '').toLowerCase();
    var cid = String(p.categoria_id || '').toLowerCase();

    // 1. Ground-level succulent rosettes & low aromatic culinary herbs (never tree trunks!)
    if (pid.indexOf('babosa') !== -1 || sci.indexOf('aloe') !== -1) {
      return {
        archetype: 'rosette-herb', subType: 'aloe', habitLabel: 'Roseta Suculenta Basal',
        leafMorphology: 'Lâminas lanceoladas carnosas dispostas em roseta espiralada',
        mudaHeightM: 0.18, adultHeightM: 0.56, adultCrownRadiusM: 0.48,
        growthRate: 0.55, growthExponent: 1.35, firstBearingAge: 2.5,
        barkColor: [0.30, 0.52, 0.36, 1.0], foliageColor: [0.28, 0.60, 0.44, 1.0],
        flushColor: [0.42, 0.72, 0.54, 1.0], fruitColor: [0.94, 0.58, 0.16, 1.0],
        hasStoneMulchRing: true, cauliflorous: false
      };
    }
    if (pid.indexOf('hortela') !== -1 || pid.indexOf('menta') === 0 || pid.indexOf('cominho') !== -1 ||
        fam.indexOf('lamiaceae') !== -1 || sci.indexOf('nigella') !== -1) {
      return {
        archetype: 'rosette-herb', subType: 'cushion', habitLabel: 'Touceira Herbácea Rasteira',
        leafMorphology: 'Folhas opostas aromáticas serrilhadas em almofada densa',
        mudaHeightM: 0.14, adultHeightM: 0.38, adultCrownRadiusM: 0.46,
        growthRate: 0.75, growthExponent: 1.30, firstBearingAge: 0.8,
        barkColor: [0.24, 0.46, 0.22, 1.0], foliageColor: [0.20, 0.62, 0.28, 1.0],
        flushColor: [0.38, 0.78, 0.36, 1.0], fruitColor: [0.76, 0.64, 0.94, 1.0],
        hasStoneMulchRing: false, cauliflorous: false
      };
    }

    // 2. Araucaria angustifolia — conical whorled juvenile -> towering flat-topped candelabra emergent (~23.5m)!
    if (pid.indexOf('pinheiro-do-parana') !== -1 || sci.indexOf('araucaria') !== -1) {
      return {
        archetype: 'araucaria-candelabra', subType: 'araucaria', habitLabel: 'Conífera Emergente Colunar em Candelabro',
        leafMorphology: 'Acículas coriáceas lanceoladas em verticilos horizontais -> taça terminal alta',
        mudaHeightM: 0.22, adultHeightM: 23.5, adultCrownRadiusM: 4.80,
        growthRate: 0.135, growthExponent: 2.65, firstBearingAge: 9.5,
        barkColor: [0.36, 0.21, 0.15, 1.0], foliageColor: [0.09, 0.40, 0.19, 1.0],
        flushColor: [0.16, 0.54, 0.24, 1.0], fruitColor: [0.44, 0.28, 0.14, 1.0],
        hasStoneMulchRing: false, cauliflorous: false, isTallCanopy: true
      };
    }

    // 2b. Cupressus lusitanica — Cedro-Português / Cedrinho (Dense Conical/Pyramidal Bluish-Emerald Evergreen Cypress Screen!)
    if (pid.indexOf('cedro-portugues') !== -1 || sci.indexOf('cupressus') !== -1 || fam.indexOf('cupressaceae') !== -1) {
      return {
        archetype: 'cupressus-pyramid', subType: 'cupressus', habitLabel: 'Conífera Piramidal Densa Perenifólia (Quebra-Vento & Cortina Visual)',
        leafMorphology: 'Raminhos plumosos com folhas escamiformes imbricadas verde-azuladas aromáticas desde próximo à base',
        mudaHeightM: 0.20, adultHeightM: 15.0, adultCrownRadiusM: 2.35,
        growthRate: 0.108, growthExponent: 1.28, firstBearingAge: 3.8,
        barkColor: [0.42, 0.25, 0.18, 1.0], foliageColor: [0.10, 0.43, 0.25, 1.0],
        flushColor: [0.20, 0.57, 0.35, 1.0], fruitColor: [0.46, 0.38, 0.28, 1.0],
        hasStoneMulchRing: false, cauliflorous: false, isTallCanopy: true
      };
    }

    // 3. Bismarckia nobilis — Tall Silver-Blue Costapalmate Fan Palm (~12.4m at the top of the land!)
    if (pid.indexOf('palmeira-azul') !== -1 || sci.indexOf('bismarckia') !== -1) {
      return {
        archetype: 'bismarckia-fan-palm', subType: 'bismarckia', habitLabel: 'Palmeira Monumental em Leque Azul-Prateada',
        leafMorphology: 'Grandes folhas costapalmadas rígidas em leque ceroso azul-glauco',
        mudaHeightM: 0.22, adultHeightM: 12.4, adultCrownRadiusM: 2.85,
        growthRate: 0.115, growthExponent: 1.26, firstBearingAge: 5.5,
        barkColor: [0.54, 0.52, 0.48, 1.0], foliageColor: [0.44, 0.68, 0.74, 1.0],
        flushColor: [0.58, 0.80, 0.86, 1.0], fruitColor: [0.38, 0.26, 0.18, 1.0],
        hasStoneMulchRing: true, cauliflorous: false, isTallCanopy: true
      };
    }

    // 4. Tall Pinnate Canopy Palms (Pupunha ~15.2m, Juçara ~14.2m, multi-stem Açaí ~13.4m, Coco-Anão ~8.4m)
    if (fam.indexOf('arecaceae') !== -1 || pid.indexOf('palmeira') !== -1 || pid.indexOf('acai') !== -1 ||
        pid.indexOf('pupunha') !== -1 || pid.indexOf('coco-anao') !== -1) {
      var isAcai = pid.indexOf('acai') !== -1 || sci.indexOf('oleracea') !== -1;
      var isCoco = pid.indexOf('coco') !== -1 || sci.indexOf('cocos') !== -1;
      var isPupunha = pid.indexOf('pupunha') !== -1 || sci.indexOf('bactris') !== -1;
      return {
        archetype: 'feather-palm',
        subType: isAcai ? 'acai-clump' : (isCoco ? 'coconut' : (isPupunha ? 'pupunha' : 'jucara')),
        clumping: isAcai || isPupunha,
        habitLabel: isAcai || isPupunha ? 'Touceira Alta Multi-Estipe de Palmeiras Pinadas' : 'Palmeira Pinada de Estipe Alto',
        leafMorphology: 'Folhas pinadas arqueadas com pinas pendentes e palmito apical',
        mudaHeightM: isCoco ? 0.24 : 0.20,
        adultHeightM: isCoco ? 8.4 : (isPupunha ? 15.2 : (isAcai ? 13.4 : 14.2)),
        adultCrownRadiusM: isCoco ? 2.85 : (isPupunha ? 2.45 : 2.30),
        growthRate: isCoco ? 0.145 : (isPupunha ? 0.140 : (isAcai ? 0.130 : 0.125)),
        growthExponent: 1.28,
        firstBearingAge: 4.0,
        barkColor: isCoco ? [0.50, 0.42, 0.32, 1.0] : [0.46, 0.48, 0.42, 1.0],
        foliageColor: isCoco ? [0.26, 0.62, 0.22, 1.0] : [0.16, 0.56, 0.24, 1.0],
        flushColor: isCoco ? [0.68, 0.74, 0.22, 1.0] : [0.28, 0.72, 0.34, 1.0],
        fruitColor: isCoco ? [0.68, 0.72, 0.18, 1.0] : (isPupunha ? [0.94, 0.38, 0.10, 1.0] : [0.20, 0.10, 0.26, 1.0]),
        hasStoneMulchRing: false, cauliflorous: false, isTallCanopy: true
      };
    }

    // 5. Musa × paradisiaca — Herbaceous Banana Clump w/ Suckers & Hanging Bunch
    if (fam.indexOf('musaceae') !== -1 || (pid.indexOf('banana') === 0 && fam !== 'araceae')) {
      var isPrata = pid.indexOf('prata') !== -1;
      return {
        archetype: 'musa-banana-clump', subType: isPrata ? 'prata' : 'maca',
        habitLabel: 'Touceira Herbácea c/ Pseudocaule e Filhotes',
        leafMorphology: 'Grandes lâminas oblongas arqueadas com nervura central e fendas de vento',
        mudaHeightM: 0.28, adultHeightM: isPrata ? 3.95 : 3.45, adultCrownRadiusM: 2.15,
        growthRate: 1.15, growthExponent: 1.55, firstBearingAge: 1.3,
        barkColor: [0.36, 0.54, 0.22, 1.0], foliageColor: [0.24, 0.66, 0.24, 1.0],
        flushColor: [0.44, 0.80, 0.28, 1.0], fruitColor: [0.94, 0.80, 0.16, 1.0],
        hasStoneMulchRing: false, cauliflorous: false
      };
    }

    // 6. Zingiberales & Araceae Rhizomatous Clumps (Heliconia, Sorvetão, Galanga, Cardamomo, Caladium)
    if (fam.indexOf('heliconiaceae') !== -1 || fam.indexOf('zingiberaceae') !== -1 || fam.indexOf('araceae') !== -1) {
      var isGuaimbe = pid === 'banana-de-mico';
      var isCaladium = !isGuaimbe && (fam.indexOf('araceae') !== -1 || pid.indexOf('caladium') !== -1);
      var isSorvetao = pid.indexOf('sorvetao') !== -1;
      return {
        archetype: 'zingiber-heliconia-clump',
        subType: isGuaimbe ? 'guaimbe' : isCaladium ? 'caladium' : (fam.indexOf('heliconiaceae') !== -1 ? 'heliconia' : 'ginger'),
        habitLabel: isGuaimbe ? 'Roseta de sub-bosque' : isCaladium ? 'Touceira Foliar Cordiforme de Sub-Bosque' : 'Touceira Rizomatosa Dística Tropical',
        leafMorphology: isGuaimbe ? 'Folhas grandes com recortes profundos' : isCaladium ? 'Folhas sagitadas/cordiformes rosa-carmim com borda verde' : 'Hastes eretas dísticas com brácteas tropicais vistosas',
        mudaHeightM: isCaladium ? 0.18 : 0.24,
        adultHeightM: isCaladium ? 0.62 : (fam.indexOf('heliconiaceae') !== -1 ? 2.25 : 1.85),
        adultCrownRadiusM: isCaladium ? 0.56 : 1.25,
        growthRate: 0.45, growthExponent: 1.60, firstBearingAge: 1.2,
        barkColor: [0.26, 0.52, 0.22, 1.0],
        foliageColor: isCaladium ? [0.88, 0.38, 0.54, 1.0] : [0.20, 0.62, 0.26, 1.0],
        flushColor: isCaladium ? [0.22, 0.62, 0.28, 1.0] : [0.36, 0.76, 0.30, 1.0],
        fruitColor: isSorvetao ? [0.96, 0.76, 0.14, 1.0] : [0.94, 0.18, 0.16, 1.0],
        hasStoneMulchRing: false, cauliflorous: false
      };
    }

    // 7. Vitis Grapevines on Espalier Wire Trellis
    if (fam.indexOf('vitaceae') !== -1 || cid.indexOf('viticultura') !== -1 || pid.indexOf('uva-') === 0) {
      var isRoseGrape = pid.indexOf('rosada') !== -1;
      var isWhiteGrape = pid.indexOf('branca') !== -1 || pid.indexOf('moscato') !== -1;
      return {
        archetype: 'vitis-espalier', subType: 'grape', habitLabel: 'Videira Conduzida em Espaldeira',
        leafMorphology: 'Folhas palmado-lobadas decíduas dispostas em cortina horizontal sobre arame',
        mudaHeightM: 0.28, adultHeightM: 1.85, adultCrownRadiusM: 1.15,
        growthRate: 0.44, growthExponent: 1.55, firstBearingAge: 1.8,
        barkColor: [0.38, 0.25, 0.16, 1.0], foliageColor: [0.24, 0.58, 0.22, 1.0],
        flushColor: [0.46, 0.74, 0.26, 1.0],
        fruitColor: isRoseGrape ? [0.78, 0.34, 0.52, 1.0] : (isWhiteGrape ? [0.70, 0.82, 0.32, 1.0] : [0.26, 0.14, 0.44, 1.0]),
        hasStoneMulchRing: false, cauliflorous: false
      };
    }

    // 8. Climbing Lianas & Spice Vines (Maracujá, Guaraná, Pimenta-do-Reino, Jasmim-do-Poeta)
    if (fam.indexOf('passifloraceae') !== -1 || fam.indexOf('piperaceae') !== -1 || sci.indexOf('piper nigrum') === 0 ||
        pid.indexOf('guarana') !== -1 || pid.indexOf('jasmim-poeta') !== -1) {
      var isMaracuja = fam.indexOf('passifloraceae') !== -1;
      var isJasmineVine = pid.indexOf('jasmim') !== -1;
      return {
        archetype: 'liana-climber', subType: isMaracuja ? 'passionfruit' : 'spice-vine',
        habitLabel: 'Trepadeira / Liana em Tutor Vivo',
        leafMorphology: isMaracuja ? 'Folhas trilobadas brilhantes com gavinhas espiraladas' : 'Ramos escandentes densos com folhas cordiformes/compostas',
        mudaHeightM: 0.26, adultHeightM: 2.15, adultCrownRadiusM: 0.85,
        growthRate: 0.44, growthExponent: 1.60, firstBearingAge: 1.4,
        barkColor: [0.42, 0.30, 0.20, 1.0], foliageColor: [0.18, 0.56, 0.24, 1.0],
        flushColor: [0.34, 0.72, 0.30, 1.0],
        fruitColor: isMaracuja ? [0.96, 0.78, 0.12, 1.0] : (isJasmineVine ? [0.97, 0.96, 0.94, 1.0] : [0.88, 0.18, 0.18, 1.0]),
        hasStoneMulchRing: false, cauliflorous: false
      };
    }

    // 9. Citrus spp. (14 varieties — low-branching multi-leader ascending scaffold + lime apical flush + stone mulch ring!)
    if (cid === 'citricas' || sci.indexOf('citrus') !== -1) {
      var isLemonGreen = pid.indexOf('taiti') !== -1 || pid.indexOf('galego') !== -1 || pid.indexOf('redondo') !== -1;
      var isSweetLime = pid.indexOf('laranja-lima') !== -1 || pid.indexOf('lima-da-persia') !== -1;
      var isBloodOrange = pid.indexOf('sanguinea') !== -1;
      var isTangerine = pid.indexOf('ponkan') !== -1 || pid.indexOf('bergamota') !== -1 || pid.indexOf('morgote') !== -1 || pid.indexOf('cravo') !== -1;
      var isKinkan = pid.indexOf('kinkan') !== -1;
      var citFruit = isLemonGreen ? [0.32, 0.74, 0.22, 1.0]
        : (isSweetLime ? [0.90, 0.86, 0.22, 1.0]
          : (isBloodOrange ? [0.88, 0.22, 0.14, 1.0]
            : (isTangerine ? [0.98, 0.48, 0.06, 1.0] : [0.98, 0.64, 0.08, 1.0])));
      return {
        archetype: 'citrus-upright', subType: isKinkan ? 'kinkan' : 'citrus',
        habitLabel: 'Copa Cítrica Multi-Líder Ascendente',
        leafMorphology: 'Folhas alternas, elípticas, verde-escuras e coriáceas, com brotos verde-limão',
        mudaHeightM: isKinkan ? 0.28 : 0.34,
        adultHeightM: isKinkan ? 2.65 : (isLemonGreen ? 3.65 : 4.05),
        adultCrownRadiusM: isKinkan ? 1.18 : (isTangerine ? 1.94 : 1.78),
        widthExponent: isTangerine ? 0.87 : 0.98, flowerMonths: [9, 10],
        growthRate: isLemonGreen ? 0.31 : 0.26, growthExponent: 1.38, firstBearingAge: 2.3,
        barkColor: [0.36, 0.26, 0.18, 1.0], foliageColor: [0.14, 0.47, 0.16, 1.0],
        flushColor: [0.56, 0.82, 0.18, 1.0], fruitColor: citFruit,
        hasStoneMulchRing: true, cauliflorous: false
      };
    }

    // 10. Ficus carica — Low gnarled pale-grey multi-trunk & large horizontal palmate leaves
    if (sci.indexOf('ficus carica') !== -1 || pid.indexOf('figo-') === 0) {
      var isPurpleFig = pid.indexOf('roxo') !== -1;
      return {
        archetype: 'fig-gnarled-palmate', subType: 'fig', habitLabel: 'Arvoreta Multi-Tronco Esbranquiçada Esparramada',
        leafMorphology: 'Grandes folhas palmadas 5-lobadas horizontais ásperas',
        mudaHeightM: 0.30, adultHeightM: 3.25, adultCrownRadiusM: 1.98,
        growthRate: 0.30, growthExponent: 1.42, firstBearingAge: 1.8,
        barkColor: [0.60, 0.59, 0.56, 1.0], foliageColor: [0.20, 0.54, 0.19, 1.0],
        flushColor: [0.34, 0.68, 0.24, 1.0],
        fruitColor: isPurpleFig ? [0.38, 0.16, 0.42, 1.0] : [0.58, 0.76, 0.24, 1.0],
        hasStoneMulchRing: true, cauliflorous: false
      };
    }

    // 11. Prunus Stone Fruits & Okinawa Sakura — Open-Center Orchard Goblet/Vase ('Taça Aberta')
    if (sci.indexOf('prunus') !== -1) {
      var isSakura = pid.indexOf('sakura') !== -1 || sci.indexOf('campanulata') !== -1;
      var isPeach = pid.indexOf('pessego') !== -1 || sci.indexOf('persica') !== -1;
      var isYellowPlum = pid.indexOf('gema-de-ouro') !== -1;
      var isDarkPlum = pid.indexOf('black-amber') !== -1 || pid.indexOf('italiana') !== -1;
      var prFruit = isSakura ? [0.94, 0.34, 0.58, 1.0]
        : (isPeach ? (pid.indexOf('branco') !== -1 ? [0.96, 0.72, 0.66, 1.0] : [0.96, 0.62, 0.22, 1.0])
          : (isYellowPlum ? [0.96, 0.80, 0.14, 1.0]
            : (isDarkPlum ? [0.28, 0.12, 0.38, 1.0] : [0.78, 0.14, 0.26, 1.0])));
      return {
        archetype: 'prunus-vase', subType: isSakura ? 'sakura' : (isPeach ? 'peach' : 'plum'),
        habitLabel: 'Copa Conduzida em Taça Aberta (Vaso)',
        leafMorphology: isPeach ? 'Folhas longo-lanceoladas arqueadas pendentes' : 'Folhas elíptico-ovadas serrilhadas caducifólias',
        mudaHeightM: 0.36,
        adultHeightM: isSakura ? 4.8 : (isPeach ? 3.55 : 3.85),
        adultCrownRadiusM: isSakura ? 2.35 : (isPeach ? 2.05 : 1.85),
        growthRate: 0.28, growthExponent: 1.40, firstBearingAge: isSakura ? 1.8 : 2.2,
        barkColor: [0.34, 0.20, 0.16, 1.0],
        foliageColor: isSakura ? [0.88, 0.38, 0.60, 1.0] : (isPeach ? [0.22, 0.58, 0.21, 1.0] : [0.18, 0.52, 0.22, 1.0]),
        flushColor: isSakura ? [0.96, 0.58, 0.74, 1.0] : [0.42, 0.72, 0.26, 1.0],
        fruitColor: prFruit,
        hasStoneMulchRing: true, cauliflorous: false
      };
    }

    // 12. Pome Fruits & Persimmons (Malus, Pyrus, Diospyros kaki) — Central-Leader / Sinuous Tiered Boughs
    if (sci.indexOf('malus') !== -1 || sci.indexOf('pyrus') !== -1 || sci.indexOf('diospyros') !== -1) {
      var isPear = sci.indexOf('pyrus') !== -1;
      var isPersimmon = sci.indexOf('diospyros') !== -1;
      return {
        archetype: 'pome-persimmon-leader',
        subType: isPersimmon ? 'persimmon' : (isPear ? 'pear' : 'apple'),
        habitLabel: isPear ? 'Copa Piramidal-Colunar (Líder Central)' : (isPersimmon ? 'Copa Galhada Sinuosa Caducifólia' : 'Copa em Patamares (Líder Central)'),
        leafMorphology: isPersimmon ? 'Folhas largas ovais coriáceas muito brilhantes' : 'Folhas ovais serrilhadas em esporões frutíferos',
        mudaHeightM: 0.32,
        adultHeightM: isPear ? 4.85 : (isPersimmon ? 4.45 : 3.85),
        adultCrownRadiusM: isPear ? 1.48 : (isPersimmon ? 2.15 : 1.82),
        growthRate: 0.25, growthExponent: 1.40, firstBearingAge: 2.6,
        barkColor: isPersimmon ? [0.24, 0.18, 0.16, 1.0] : [0.38, 0.28, 0.22, 1.0],
        foliageColor: isPersimmon ? [0.16, 0.50, 0.18, 1.0] : [0.20, 0.54, 0.22, 1.0],
        flushColor: isPersimmon ? [0.44, 0.70, 0.22, 1.0] : [0.36, 0.68, 0.28, 1.0],
        fruitColor: isPersimmon ? [0.98, 0.44, 0.08, 1.0] : (isPear ? [0.82, 0.74, 0.24, 1.0] : [0.88, 0.18, 0.22, 1.0]),
        hasStoneMulchRing: true, cauliflorous: false
      };
    }

    // 13. Anacardium occidentale — Dwarf Early Cashew (Low wide sprawling tortuous crown!)
    if (sci.indexOf('anacardium') !== -1 || pid.indexOf('caju-') === 0) {
      return {
        archetype: 'cashew-sprawling', subType: 'cashew', habitLabel: 'Copa Baixa Tortuosa Esparramada',
        leafMorphology: 'Folhas obovadas coriáceas arredondadas nas pontas de ramos decumbentes',
        mudaHeightM: 0.32, adultHeightM: 3.05, adultCrownRadiusM: 2.35,
        growthRate: 0.27, growthExponent: 1.42, firstBearingAge: 2.0,
        barkColor: [0.38, 0.28, 0.22, 1.0], foliageColor: [0.22, 0.52, 0.20, 1.0],
        flushColor: [0.58, 0.52, 0.20, 1.0], fruitColor: [0.96, 0.36, 0.14, 1.0],
        hasStoneMulchRing: true, cauliflorous: false
      };
    }

    // 14. Theobroma (Cacao & Cupuaçu), Pouteria (Abiu) & Myristica (Nutmeg) — Plagiotropic Jorquette Understory!
    if (sci.indexOf('theobroma') !== -1 || sci.indexOf('pouteria') !== -1 || sci.indexOf('myristica') !== -1) {
      var isCacao = sci.indexOf('cacao') !== -1;
      var isCupuacu = sci.indexOf('grandiflorum') !== -1;
      var isCauliPod = isCacao || isCupuacu;
      return {
        archetype: 'theobroma-jorquette', subType: isCauliPod ? 'theobroma' : 'nutmeg-abiu',
        habitLabel: 'Sub-Bosque em Verticilos Plagiotrópicos (Jorquette)',
        leafMorphology: 'Folhas grandes oblongas pendentes (brotações róseo-bronzeadas no cacaueiro)',
        mudaHeightM: 0.33, adultHeightM: isCupuacu ? 5.1 : 4.35, adultCrownRadiusM: 2.05,
        growthRate: 0.22, growthExponent: 1.42, firstBearingAge: 3.4,
        barkColor: [0.32, 0.22, 0.16, 1.0], foliageColor: [0.15, 0.46, 0.18, 1.0],
        flushColor: isCacao ? [0.74, 0.38, 0.28, 1.0] : [0.40, 0.68, 0.24, 1.0],
        fruitColor: isCupuacu ? [0.48, 0.30, 0.16, 1.0] : [0.92, 0.68, 0.12, 1.0],
        hasStoneMulchRing: true, cauliflorous: isCauliPod
      };
    }

    // 15. Annonaceae (Ariticum, Atemoia, Graviola) — Alternate Distichous Weeping Herringbone Limbs
    if (fam.indexOf('annonaceae') !== -1 || sci.indexOf('annona') !== -1) {
      return {
        archetype: 'annonaceae-distichous', subType: 'annona', habitLabel: 'Copa Dística de Ramos Flexuosos',
        leafMorphology: 'Folhas oblongo-elípticas alternas alinhadas em planos dísticos horizontais',
        mudaHeightM: 0.34, adultHeightM: 4.35, adultCrownRadiusM: 1.90,
        growthRate: 0.25, growthExponent: 1.42, firstBearingAge: 2.8,
        barkColor: [0.36, 0.28, 0.20, 1.0], foliageColor: [0.20, 0.54, 0.22, 1.0],
        flushColor: [0.40, 0.72, 0.28, 1.0], fruitColor: [0.36, 0.64, 0.24, 1.0],
        hasStoneMulchRing: true, cauliflorous: false
      };
    }

    // 16. Myrtaceae & Tall Caneleiras (Lauraceae — Caneleiras reaching 8m/6m/4m/2m around Jequitibá up to ~14.5m adult!)
    if (/^(eugenia|plinia|psidium|syzygium) /.test(sci) || fam.indexOf('myrtaceae') !== -1 || sci.indexOf('cinnamomum') !== -1) {
      var isJabu = sci.indexOf('plinia') !== -1 || pid.indexOf('jabuticaba') !== -1;
      var isWhiteJabu = pid.indexOf('jabuticaba-branca') !== -1;
      var isGuava = sci.indexOf('psidium') !== -1;
      var isCanela = sci.indexOf('cinnamomum') !== -1 || pid === 'canela';
      var isClove = pid.indexOf('cravo-da-india') !== -1;
      var isJambolao = pid.indexOf('jambolao') !== -1;
      var isYellowMyrt = pid.indexOf('araca') !== -1 || pid.indexOf('pitangatuba') !== -1 || pid.indexOf('pitomba') !== -1;
      var isDarkMyrt = pid.indexOf('preta') !== -1 || pid.indexOf('grumixama') !== -1 || isJambolao || pid.indexOf('cereja') !== -1;
      var myrtFruit = isWhiteJabu ? [0.40, 0.72, 0.28, 1.0]
        : (isJabu || isDarkMyrt ? [0.18, 0.08, 0.22, 1.0]
          : (isYellowMyrt || isGuava ? [0.94, 0.76, 0.16, 1.0] : [0.88, 0.20, 0.18, 1.0]));
      return {
        archetype: 'myrtaceae-mottled',
        subType: isCanela ? 'caneleira-tall' : (isJabu ? 'jabuticaba' : (isGuava ? 'guava' : (isClove ? 'spice-pyramid' : 'eugenia'))),
        habitLabel: isCanela ? 'Caneleira Alta de Fuste Limpo & Copa Laurácea' : (isJabu ? 'Copa Mirtácea Densa c/ Caulifloria no Tronco' : (isGuava ? 'Tronco Liso Escamoso & Galhada Baixa' : 'Copa Mirtácea/Laurácea de Tronco Liso')),
        leafMorphology: isCanela ? 'Folhas trinervadas coriáceas aromáticas com brotação jovem vermelho-cobre' : 'Folhas opostas pequenas brilhantes com tronco liso manchado',
        mudaHeightM: isCanela ? 0.22 : (isJabu ? 0.18 : 0.20),
        adultHeightM: isCanela ? 14.5 : (isJambolao ? 10.2 : (isClove ? 5.5 : (isJabu ? 4.4 : 3.8))),
        adultCrownRadiusM: isCanela ? 3.15 : (isJambolao ? 3.20 : (isGuava ? 2.10 : (isClove ? 1.85 : 1.95))),
        growthRate: isCanela ? 0.20 : (isJambolao ? 0.145 : (isJabu ? 0.17 : (isGuava ? 0.28 : 0.22))),
        growthExponent: isJambolao ? 1.55 : 1.32,
        firstBearingAge: isJabu ? 4.2 : (isCanela ? 3.8 : 2.3),
        barkColor: isCanela ? [0.44, 0.30, 0.20, 1.0] : [0.68, 0.54, 0.44, 1.0],
        foliageColor: isCanela ? [0.14, 0.48, 0.20, 1.0] : [0.15, 0.50, 0.21, 1.0],
        flushColor: (isCanela || !isGuava) ? [0.74, 0.36, 0.24, 1.0] : [0.42, 0.72, 0.28, 1.0],
        fruitColor: myrtFruit,
        flowerMonths: isJabu ? [9, 10] : null, fruitMonths: isJabu ? [11, 12, 1] : null,
        clearBole: isCanela ? 0.58 : (isJabu ? 0.25 : (isGuava ? 0.22 : 0.36)),
        hasStoneMulchRing: !isCanela, cauliflorous: isJabu, isTallCanopy: isCanela
      };
    }

    // 17. Emergent Giants & Compound-Pinnate Tabular Forest Trees (Jequitibá ~25m, Jatobá ~16.5m, Guajuvira ~10.5m, Cajá ~9.2m, Ingá ~8.2m, Calabura ~5.2m)
    if (sci.indexOf('cariniana') !== -1 || sci.indexOf('hymenaea') !== -1 || sci.indexOf('inga') !== -1 ||
        sci.indexOf('cordia') !== -1 || sci.indexOf('spondias') !== -1 || sci.indexOf('muntingia') !== -1 ||
        sci.indexOf('averrhoa') !== -1 || sci.indexOf('phyllanthus') !== -1) {
      var isJequitiba = sci.indexOf('cariniana') !== -1 || pid.indexOf('jequitiba') !== -1;
      var isJatoba = sci.indexOf('hymenaea') !== -1;
      var isGuajuvira = sci.indexOf('cordia') !== -1;
      var isCaja = sci.indexOf('spondias') !== -1;
      var isInga = sci.indexOf('inga') !== -1;
      var isCalabura = sci.indexOf('muntingia') !== -1;
      var isFlatUmbrella = isCalabura || isInga;
      return {
        archetype: 'pinnate-umbrella-forest',
        subType: isJequitiba ? 'emergent-bole' : (isFlatUmbrella ? 'flat-umbrella' : 'pinnate-tiered'),
        habitLabel: isJequitiba ? 'Emergente da Mata Atlântica (Fuste Retilíneo & Copa Tabular)' : 'Copa Estratificada em Patamares Pinados',
        leafMorphology: 'Folhas compostas pinadas leves dispostas em camadas horizontais filtradoras de luz',
        mudaHeightM: isJequitiba ? 0.50 : 0.32,
        adultHeightM: isJequitiba ? 25.0 : (isJatoba ? 16.5 : (isGuajuvira ? 10.5 : (isCaja ? 9.2 : (isInga ? 8.2 : (isCalabura ? 5.2 : 4.4))))),
        adultCrownRadiusM: isJequitiba ? 5.80 : (isJatoba ? 4.30 : (isGuajuvira ? 3.20 : (isFlatUmbrella ? 3.10 : 2.15))),
        growthRate: isJequitiba ? 0.0858 : (isJatoba ? 0.088 : (isCalabura ? 0.28 : (isInga ? 0.19 : 0.17))),
        growthExponent: isJequitiba ? 1.28 : 1.52,
        firstBearingAge: isCalabura ? 1.6 : (isJequitiba || isJatoba ? 7.5 : 3.5),
        barkColor: isJequitiba ? [0.44, 0.42, 0.40, 1.0] : [0.38, 0.28, 0.20, 1.0],
        foliageColor: [0.18, 0.54, 0.22, 1.0],
        flushColor: [0.44, 0.76, 0.28, 1.0],
        fruitColor: isCalabura ? [0.88, 0.18, 0.20, 1.0] : [0.94, 0.78, 0.14, 1.0],
        hasStoneMulchRing: !isJequitiba, cauliflorous: false
      };
    }

    // 18. Upper-Canopy Dense Broad Evergreen Tropical Domes (Avocado & Jackfruit ~11.5m, Mango ~9.2m, Lychee/Rambutan/Macadamia/Jenipapo ~7.8m)
    if (sci.indexOf('mangifera') !== -1 || sci.indexOf('persea') !== -1 || sci.indexOf('artocarpus') !== -1 ||
        sci.indexOf('litchi') !== -1 || sci.indexOf('nephelium') !== -1 || sci.indexOf('macadamia') !== -1 ||
        sci.indexOf('genipa') !== -1) {
      var isMango = sci.indexOf('mangifera') !== -1;
      var isJaca = sci.indexOf('artocarpus') !== -1;
      var isAbacate = sci.indexOf('persea') !== -1;
      var isRedCluster = sci.indexOf('litchi') !== -1 || sci.indexOf('nephelium') !== -1;
      return {
        archetype: 'tropical-broad-evergreen',
        subType: isJaca ? 'jackfruit' : (isMango ? 'mango' : 'evergreen-dome'),
        habitLabel: isMango ? 'Copa Globosa Densa Perenifólia' : 'Árvore Perenifólia de Copa Frondosa Alta',
        leafMorphology: isMango ? 'Folhas longo-lanceoladas pendentes com fluxos jovens bronze-avermelhados' : 'Folhagem perene coriácea densa em múltiplos sub-domos',
        mudaHeightM: 0.35,
        adultHeightM: (isAbacate || isJaca) ? 11.5 : (isMango ? 9.2 : 7.8),
        adultCrownRadiusM: (isAbacate || isJaca) ? 3.55 : (isMango ? 3.45 : 2.75),
        growthRate: (isAbacate || isJaca) ? 0.125 : (isMango ? 0.145 : 0.155),
        growthExponent: 1.45,
        firstBearingAge: 3.6,
        barkColor: [0.30, 0.22, 0.17, 1.0],
        foliageColor: [0.12, 0.44, 0.17, 1.0],
        flushColor: isMango ? [0.68, 0.36, 0.22, 1.0] : [0.34, 0.66, 0.24, 1.0],
        fruitColor: isRedCluster ? [0.90, 0.18, 0.24, 1.0] : (isMango ? [0.94, 0.54, 0.16, 1.0] : [0.44, 0.62, 0.20, 1.0]),
        hasStoneMulchRing: true, cauliflorous: isJaca
      };
    }

    // 19. Woody Shrubs, Coffee, Camellias & Arching Berry Canes (Coffea, Camellia, Rubus, Vaccinium, Physalis, Morus, Acerola, Urucum, etc.)
    var isCoffee = sci.indexOf('coffea') !== -1;
    var isCamellia = sci.indexOf('camellia') !== -1 || sci.indexOf('osmanthus') !== -1;
    var isWhiteBloom = pid.indexOf('branca') !== -1 || pid.indexOf('jasmim') !== -1 || pid.indexOf('dama-da-noite') !== -1;
    var isBlueberry = sci.indexOf('vaccinium') !== -1;
    var isRaspberry = sci.indexOf('rubus') !== -1;
    var isMulberry = sci.indexOf('morus') !== -1;
    var isJurubeba = sci.indexOf('solanum') !== -1;
    var shFruit = isWhiteBloom ? [0.97, 0.97, 0.94, 1.0]
      : (pid.indexOf('camelia-rosa') !== -1 ? [0.94, 0.40, 0.58, 1.0]
        : (isBlueberry ? [0.22, 0.28, 0.68, 1.0]
          : (isJurubeba ? [0.68, 0.48, 0.88, 1.0]
            : (pid.indexOf('physalis') !== -1 || pid.indexOf('imperador') !== -1 ? [0.96, 0.66, 0.14, 1.0] : [0.88, 0.16, 0.20, 1.0]))));
    return {
      archetype: 'shrub-berry-bloom',
      subType: isCoffee ? 'coffee' : (isCamellia ? 'camellia' : (isRaspberry ? 'cane' : (isMulberry ? 'mulberry' : 'shrub'))),
      habitLabel: isCoffee ? 'Arbusto Cônico em Patamares Plagiotrópicos' : (isRaspberry ? 'Touceira de Hastes Arqueadas' : 'Arbusto Lenhoso Multi-Caule'),
      leafMorphology: isCamellia ? 'Folhas ovais coriáceas verde-escuras brilhantes com floração de inverno' : 'Ramos múltiplos desde a base com folhagem densa e bagas/flores',
      mudaHeightM: isMulberry ? 0.34 : 0.24,
      adultHeightM: isMulberry ? 3.35 : (isCamellia || isCoffee || pid.indexOf('urucum') !== -1 || pid.indexOf('acerola') !== -1 ? 2.25 : 1.45),
      adultCrownRadiusM: isMulberry ? 1.95 : (isRaspberry ? 0.95 : 1.15),
      growthRate: isRaspberry || pid.indexOf('physalis') !== -1 ? 0.48 : 0.34,
      growthExponent: 1.50,
      firstBearingAge: 1.4,
      barkColor: [0.38, 0.27, 0.19, 1.0],
      foliageColor: isCamellia || isCoffee ? [0.11, 0.44, 0.17, 1.0] : [0.20, 0.56, 0.23, 1.0],
      flushColor: [0.42, 0.74, 0.28, 1.0],
      fruitColor: shFruit,
      hasStoneMulchRing: isCamellia || isCoffee || isMulberry,
      cauliflorous: false
    };
  }

  /**
   * Format a plant height in meters as '20cm' (< 1.0 m) or '1,40m' / '8,0m' (>= 1.0 m).
   */
  function formatPlantHeightLabel(heightM) {
    var h = Number(heightM) || 0;
    if (h < 1.0) return Math.round(h * 100) + 'cm';
    var decimals = h < 3.0 ? 2 : 1;
    return h.toFixed(decimals).replace('.', ',') + 'm';
  }

  var PT_MONTH_FRAC = [
    ['jan', 0.04], ['fev', 0.12], ['mar', 0.20], ['abr', 0.29],
    ['mai', 0.37], ['jun', 0.45], ['jul', 0.54], ['ago', 0.62],
    ['set', 0.71], ['out', 0.79], ['nov', 0.87], ['dez', 0.95]
  ];

  function parsePlantingSchedule(plant, pinIndex) {
    var raw = String((plant && plant.plantio) || '').toLowerCase();
    var parts = raw.split(/\s+e\s+/);
    var pIdx = (typeof pinIndex === 'number' && pinIndex >= 0) ? pinIndex : 0;
    var seg = parts[Math.min(pIdx, parts.length - 1)] || raw;
    var plantYr = Number(plant && plant.ano_base) || 2026;
    var yrMatch = seg.match(/(20\d\d)/);
    if (yrMatch) plantYr = Number(yrMatch[1]);
    var monthFrac = 0.50, plantMonth = 7;
    for (var mi = 0; mi < PT_MONTH_FRAC.length; mi++) {
      if (seg.indexOf(PT_MONTH_FRAC[mi][0]) !== -1) {
        plantMonth = mi + 1;
        monthFrac = PT_MONTH_FRAC[mi][1];
        break;
      }
    }
    return { plantYr: plantYr, plantMonth: plantMonth, monthKnown: monthFrac !== 0.50, monthFrac: monthFrac };
  }

  function computeEffectiveGrowthAge(ageYears) {
    return (0.22 * ageYears) + (0.78 * ageYears * ageYears) / (ageYears + 2.60);
  }

  function parsePinMeasuredFloat(rawField, pinIndex) {
    if (rawField === null || rawField === undefined) return null;
    var str = String(rawField).trim();
    if (!str || str === 'null') return null;
    var parts = str.split(';');
    var idx = (typeof pinIndex === 'number' && pinIndex >= 0) ? pinIndex : 0;
    if (idx >= parts.length) return null;
    var seg = parts[idx].trim();
    if (!seg || seg === 'null') return null;
    var val = Number(seg);
    return (Number.isFinite(val) && val > 0) ? val : null;
  }

  /**
   * Compute ontogenetic life-stage metrics from small newly-planted mudas (12-23cm for Nov/Dez 2026,
   * 22-42cm for Jan 2026, 50cm->140cm for Jequitibá-Branco) and 8m/6m/4m/2m Caneleiras around Jequitibá
   * up to a stratified mature canopy (2022 .. 2045) as a function of planting month, year & pinIndex.
   * When drone-measured altura_m and/or copa_d_m exist on the pin, anchors the growth curve directly
   * to those real-world measurements while preserving smooth monotonic growth across 2022..2045.
   */
  function computeTreeOntogeny(plant, growthYear, pinIndex, growthMonth) {
    var arch = classifyPlantArchitecture(plant);
    var pid = String((plant && plant.id) || '').toLowerCase();
    var yr = Number(growthYear) || 2026;
    var sched = parsePlantingSchedule(plant, pinIndex);
    var plantYr = sched.plantYr;
    var monthFrac = sched.monthFrac;

    var measuredH = parsePinMeasuredFloat(plant && plant.altura_m, pinIndex);
    var measuredCopaD = parsePinMeasuredFloat(plant && plant.copa_d_m, pinIndex);
    var refYr = Math.max(plantYr, Number(plant && plant.ano_medicao) || 2026);

    // Compact nursery mudas (12-22cm at planting day; 50cm specifically for Jequitibá-Branco)
    var rawMuda = Number(arch.mudaHeightM) || 0.24;
    var mudaH = (pid === 'jequitiba-branco')
      ? 0.50
      : clamp(rawMuda <= 0.24 ? rawMuda : rawMuda * 0.60, 0.12, 0.24);
    if (measuredH !== null && measuredH <= mudaH) {
      mudaH = measuredH * 0.85;
    }
    var adultH = Math.max(mudaH + 0.10, Number(arch.adultHeightM) || 3.5);
    if (measuredH !== null && measuredH >= adultH * 0.92) {
      adultH = Math.max(adultH, measuredH * 1.12);
    }
    // Map snapshots and measurements refer to December. Move back one
    // twelfth at a time for the catalog, preserving the annual curve exactly.
    var month = clamp(Math.round(Number(growthMonth) || 12), 1, 12);
    var monthsSincePlanting = (yr - plantYr) * 12 + month - sched.plantMonth;
    var isPrePlanting = monthsSincePlanting < 0;
    var ageYears = Math.max(0, yr + 0.97 - (12 - month) / 12 - (plantYr + monthFrac));
    var ageRef = Math.max(0.015, refYr + 0.97 - (plantYr + monthFrac));
    var palm = arch.archetype === 'feather-palm' || arch.archetype === 'bismarckia-fan-palm';
    var araucaria = arch.subType === 'araucaria';
    var emergent = arch.subType === 'emergent-bole';
    var seedKey = pid + '#' + (pinIndex || 0);
    // Persistent differences in vigour, independent of map position, filters and season.
    var vigour = lerp(0.94, 1.06, hashString01(seedKey + '/vigour'));
    var kRate = arch.growthRate * (arch.isTallCanopy || emergent ? 1 : 0.8) * vigour;
    var pExp = arch.growthExponent;

    // Split the same saturating species curve at each observation. After measurement
    // only the remaining potential grows, even if a tall nursery plant arrived recently.
    function progress(age) {
      // A banana mat establishes successive pseudostems much faster than woody scaffolds.
      var t = emergent || araucaria || arch.archetype === 'musa-banana-clump' ? age : computeEffectiveGrowthAge(age);
      return Math.pow(-Math.expm1(-kRate * t), pExp);
    }
    function anchoredSize(start, target, fraction, observed, atObservation) {
      if (observed === null) return lerp(start, target, fraction);
      if (yr === refYr && month === 12) return observed;
      if (yr <= refYr) return lerp(Math.min(start, observed), observed, fraction / Math.max(1e-9, atObservation));
      var remaining = (fraction - atObservation) / Math.max(1e-9, 1 - atObservation);
      return lerp(observed, Math.max(target, observed), clamp(remaining, 0, 1));
    }
    var referenceProgress = progress(ageRef);
    var heightM = isPrePlanting ? 0 : anchoredSize(mudaH, adultH, progress(ageYears), measuredH, referenceProgress);
    var growthFrac = clamp(heightM / adultH, 0, 1);

    // Palms expand fronds before lifting the crown. Tall timber trees invest in
    // the leader first, whereas low spreading orchard trees close gaps earlier.
    var widthExp = arch.widthExponent || (palm ? 0.60 : (emergent || arch.centralLeader ? 1.14 : 0.96));
    var adultR = arch.adultCrownRadiusM;
    var startR = Math.min(0.16, mudaH * (palm ? 0.6 : 0.42));
    function crownProgress(h) {
      return Math.pow(clamp((h - mudaH) / (adultH - mudaH), 0, 1), widthExp);
    }
    var refHeight = measuredH === null ? lerp(mudaH, adultH, referenceProgress) : measuredH;
    var crownRadiusM = isPrePlanting ? 0 : anchoredSize(startR, adultR, crownProgress(heightM),
      measuredCopaD === null ? null : measuredCopaD / 2, crownProgress(refHeight));

    var stage = 'sapling';
    var stageLabel = heightM < 0.22 ? 'Broto recém-nascido' : (heightM < 0.50 ? 'Muda (<50cm)' : 'Muda jovem');
    if (isPrePlanting) {
      stage = 'seedling';
      stageLabel = 'Antes do plantio';
    } else if (growthFrac >= 0.75) {
      stage = 'adult';
      stageLabel = 'Porte adulto';
    } else if (growthFrac >= 0.38) {
      stage = 'sub-adult';
      stageLabel = 'Em formação';
    } else if (ageYears >= 1.65 || growthFrac >= 0.22 || heightM >= 1.15) {
      stage = 'juvenile';
      stageLabel = 'Juvenil';
    }

    var maxTrunkR = (arch.archetype === 'feather-palm')
      ? (arch.subType === 'coconut' ? 0.165 : 0.098)
      : (arch.archetype === 'bismarckia-fan-palm' ? 0.185
        : (arch.subType === 'emergent-bole' ? 0.40
          : (arch.archetype === 'araucaria-candelabra' ? 0.35
            : (arch.subType === 'caneleira-tall' ? 0.26
              : clamp(0.035 + adultH * 0.024, 0.025, 0.28)))));
    var minTrunkR = isPrePlanting ? 0 : (heightM <= 0.16 ? 0.0026 : 0.0055);
    var trunkRadiusM = lerp(minTrunkR, maxTrunkR, Math.pow(growthFrac, palm ? 0.56 : 1.22));

    var maxClearBole = arch.clearBole || (araucaria ? 0.78 : (emergent ? 0.70 : 0.42));
    var selfPrunedRatio = arch.archetype === 'cupressus-pyramid'
      ? lerp(0.10, 0.15, smoothstep(1.0, 9.0, heightM))
      : lerp(0.16, maxClearBole, smoothstep(0.08, 0.65, growthFrac));
    var scaffoldCount = 2 + Math.round(4 * Math.sqrt(growthFrac));
    var fruitingIntensity = (isPrePlanting || ageYears < arch.firstBearingAge)
      ? 0
      : clamp((ageYears - arch.firstBearingAge + 0.6) / 3.5, 0.18, 1.0);
    var hasNurseryStake = !isPrePlanting && ageYears < 1.55 && heightM > 0.15 && heightM < 1.50 &&
      arch.archetype !== 'rosette-herb' &&
      arch.archetype !== 'zingiber-heliconia-clump' &&
      arch.archetype !== 'musa-banana-clump' &&
      arch.archetype !== 'vitis-espalier' &&
      arch.archetype !== 'liana-climber';

    return {
      archetype: arch.archetype,
      subType: arch.subType,
      habitLabel: arch.habitLabel,
      leafMorphology: arch.leafMorphology,
      mudaHeightM: Math.round(mudaH * 100) / 100,
      adultHeightM: Math.round(adultH * 100) / 100,
      ageYears: Math.round(ageYears * 100) / 100,
      ageMonths: Math.max(0, monthsSincePlanting),
      growthFrac: Math.round(growthFrac * 1000) / 1000,
      stage: stage,
      stageLabel: stageLabel,
      heightM: Math.round(heightM * 100) / 100,
      heightLabel: formatPlantHeightLabel(heightM),
      crownRadiusM: Math.round(crownRadiusM * 100) / 100,
      crownDiameterM: Math.round(crownRadiusM * 2 * 100) / 100,
      referenceYear: refYr,
      measuredFromDrone: Boolean(measuredH !== null || measuredCopaD !== null),
      measuredHeightM: measuredH !== null ? Math.round(measuredH * 100) / 100 : null,
      measuredCrownDiameterM: measuredCopaD !== null ? Math.round(measuredCopaD * 100) / 100 : null,
      trunkRadiusM: Math.round(trunkRadiusM * 1000) / 1000,
      selfPrunedRatio: Math.round(selfPrunedRatio * 100) / 100,
      scaffoldCount: scaffoldCount,
      fruitingIntensity: Math.round(fruitingIntensity * 100) / 100,
      hasNurseryStake: hasNurseryStake,
      profile: arch
    };
  }

  /** Illustrative Southern Hemisphere leaf cycle, not a cultivar harvest forecast. */
  function computePlantSeasonState(plant, dateString) {
    return seasonForProfile(classifyPlantArchitecture(plant), dateString);
  }

  function seasonForProfile(arch, dateString) {
    var dormant = ['prunus-vase', 'fig-gnarled-palmate', 'pome-persimmon-leader', 'vitis-espalier'].indexOf(arch.archetype) >= 0;
    var retention = arch.winterRetention == null ? (dormant ? 0 : 1) : arch.winterRetention;
    var match = /^\d{4}-(0[1-9]|1[0-2])-(\d{2})$/.exec(String(dateString || ''));
    var month = match ? Number(match[1]) : 12;
    // Blend from the previous month's foliage into this month's by the 21st.
    var transition = match ? smoothstep(1, 21, Number(match[2])) : 1;
    var previous = (month + 10) % 12;
    var cycle = [1, 1, 1, 0.75, 0.30, 0, 0, 0.18, 0.65, 1, 1, 1];
    var tint = [0, 0, 0, 0.55, 0.75, 0, 0, 0, 0, 0, 0, 0];
    return {
      deciduous: retention === 0,
      leafFraction: lerp(retention, 1, lerp(cycle[previous], cycle[month - 1], transition)),
      autumnTint: (1 - retention) * lerp(tint[previous], tint[month - 1], transition),
      flowers: arch.flowerMonths ? arch.flowerMonths.includes(month)
        : arch.archetype === 'prunus-vase' && (month === 8 || month === 9),
      fruitAllowed: arch.fruitMonths ? arch.fruitMonths.includes(month)
        : retention === 1 || month < 5 || month > 9
    };
  }

  // Give thin foliage an upward-facing normal regardless of the leaf's radial angle.
  function addBotanicalLeafTri(mb, a, b, c, color) {
    var normalY = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    if (normalY < 0) mb.addTri(a, c, b, color, 0);
    else mb.addTri(a, b, c, color, 0);
  }

  // One pair of broad leaflets on jatobá, several along the winged rachis on ingá.
  function addCompoundLeaf(mb, origin, yaw, radius, pairs, color) {
    var length = Math.min(0.55, radius * 0.75);
    var dx = Math.cos(yaw), dz = Math.sin(yaw);
    function point(along, across) {
      return [origin[0] + dx * along - dz * across, origin[1] - along * 0.22, origin[2] + dz * along + dx * across];
    }
    var root = radius - length * 0.45;
    addBotanicalLeafTri(mb, point(root, -length * 0.05), point(root, length * 0.05), point(root + length, 0), color);
    for (var pair = 0; pair < pairs; pair++) {
      var start = root + length * pair / pairs;
      for (var side = -1; side <= 1; side += 2) {
        var span = side * length * 0.42;
        var end = point(start + length * (pairs === 1 ? 0.9 : 0.23), span);
        var middle = point(start + length * 0.28, span * 0.38);
        addBotanicalLeafTri(mb, point(start, 0), middle, end, color);
        addBotanicalLeafTri(mb, point(start, 0), end, point(start, span * 0.63), color);
      }
    }
  }

  // A shallow palmate blade with broad lobes and narrow sinuses; twenty triangles.
  function addLobedLeaf(mb, center, radius, yaw, lobes, color) {
    function point(angle, scale) {
      return [center[0] + Math.cos(angle + yaw) * radius * scale,
        center[1] - radius * scale * 0.12, center[2] + Math.sin(angle + yaw) * radius * scale];
    }
    for (var lobe = 0; lobe < lobes; lobe++) {
      var angle = lobe / lobes * Math.PI * 2;
      var notchLeft = point(angle - Math.PI / lobes, 0.48);
      var shoulderLeft = point(angle - 0.18, 0.92);
      var tip = point(angle, 1);
      var shoulderRight = point(angle + 0.18, 0.92);
      var notchRight = point(angle + Math.PI / lobes, 0.48);
      addBotanicalLeafTri(mb, center, notchLeft, shoulderLeft, color);
      addBotanicalLeafTri(mb, center, shoulderLeft, tip, color);
      addBotanicalLeafTri(mb, center, tip, shoulderRight, color);
      addBotanicalLeafTri(mb, center, shoulderRight, notchRight, color);
    }
  }

  // Index crown volumes once, before applying search filters. Terrain height
  // matters: an understory tree under a high clear bole need not displace its crown.
  function indexPlantCrowns(plants, parsePins, year, month) {
    var rows = new Map();
    var crowns = [];
    plants.forEach(function (plant) {
      var pins = parsePins(plant);
      var trees = pins.map(function (pin, index) {
        var tree = computeTreeOntogeny(plant, year, index, month);
        var x = Number(pin.x), z = Number(pin.y);
        if (!tree.heightM || !Number.isFinite(x) || !Number.isFinite(z)) return null;
        var y = computeTerrainElevation(x, z);
        var base = tree.selfPrunedRatio;
        if (tree.archetype === 'feather-palm' || tree.archetype === 'bismarckia-fan-palm') {
          base = lerp(0.16, 0.76, smoothstep(0.65, 6.5, tree.heightM));
        }
        var crown = { tree: tree, x: x, y: y, z: z, radius: tree.crownRadiusM,
          rotDeg: Number(pin.rotDeg) || 0,
          bottom: y + tree.heightM * base, top: y + tree.heightM, neighbours: [] };
        crowns.push(crown);
        return crown;
      });
      rows.set(plant.id, trees);
    });

    // Sweep from west to east. Stop when the next crown's near edge clears ours.
    crowns.sort(function (a, b) { return (a.x - a.radius) - (b.x - b.radius); });
    for (var i = 0; i < crowns.length; i++) {
      var a = crowns[i];
      for (var j = i + 1; j < crowns.length; j++) {
        var b = crowns[j];
        if (b.x - b.radius >= a.x + a.radius) break;
        var overlap = Math.min(a.top, b.top) - Math.max(a.bottom, b.bottom);
        if (overlap <= 0) continue;
        var distance = Math.hypot(b.x - a.x, b.z - a.z);
        if (!distance || distance >= a.radius + b.radius) continue;
        var angle = Math.atan2(b.z - a.z, b.x - a.x);
        var depth = 1 - distance / (a.radius + b.radius);
        a.neighbours.push({ angle: angle, pressure: depth * overlap / (a.top - a.bottom) });
        b.neighbours.push({ angle: angle + Math.PI, pressure: depth * overlap / (b.top - b.bottom) });
      }
    }
    return rows;
  }

  // Shorten only shoots facing competing foliage. Use the strongest obstruction
  // in each direction so dense rows cannot collapse a whole crown.
  function branchReach(neighbours, angle) {
    var pressure = 0;
    for (var i = 0; i < neighbours.length; i++) {
      var alignment = Math.max(0, Math.cos(neighbours[i].angle - angle));
      pressure = Math.max(pressure, neighbours[i].pressure * alignment * alignment);
    }
    return 1 - 0.52 * pressure;
  }

  /**
   * Render a species-accurate 3D plant/tree mesh according to its researched botanical archetype
   * and young-to-adult ontogenetic age state, returning the top Y coordinate for label placement.
   */
  function renderBotanicalPlant3D(mb, crown, sunDir, seedKey, solarDate) {
    var tx = crown.x, ty = crown.y, tz = crown.z;
    var onto = Object.assign({}, crown.tree);
    var variety = seedKey.split('#')[0];
    var arch = Object.assign({}, onto.profile);
    var season = seasonForProfile(arch, solarDate);
    var flowering = season.flowers && onto.fruitingIntensity > 0;
    if (onto.subType === 'sakura') { arch.foliageColor = [0.22, 0.52, 0.24, 1]; arch.flushColor = [0.40, 0.68, 0.28, 1]; }
    if (!season.fruitAllowed) onto.fruitingIntensity = 0;
    var density = season.leafFraction * (arch.leafDensity || 1);
    var scale = Math.sqrt(density);
    var shootIndex = 0;
    var sprays = ['citrus-upright', 'prunus-vase', 'pome-persimmon-leader', 'myrtaceae-mottled',
      'tropical-broad-evergreen', 'cashew-sprawling', 'theobroma-jorquette', 'pinnate-umbrella-forest',
      'annonaceae-distichous', 'shrub-berry-bloom', 'cupressus-pyramid', 'araucaria-candelabra'].includes(arch.archetype);
    function tint(c) {
      if (!season.autumnTint) return c;
      return [lerp(c[0], 0.70, season.autumnTint), lerp(c[1], 0.39, season.autumnTint),
        lerp(c[2], 0.12, season.autumnTint), c[3]];
    }
    function addSeasonalFoliage(x, y, z, rx, ry, rz, yaw, pitch, color, flush) {
      if (!density) return;
      if (onto.archetype === 'fig-gnarled-palmate') {
        addLobedLeaf(mb, [x, y, z], Math.min(0.34, Math.max(rx, rz) * 0.7) * scale, yaw, 5, tint(color));
        return;
      }
      if (sprays) {
        nature.addSprays(mb, arch.leafType, [x, y, z], [rx * scale, ry * scale, rz * scale],
          yaw, hashString01(seedKey + '/shoot/' + shootIndex++), season.autumnTint, pitch);
        return;
      }
      mb.addLeafCluster(x, y, z, rx * scale, ry * scale, rz * scale, yaw, pitch, tint(color), tint(flush));
    }
    var H = onto.heightM;
    var R = Math.max(0.005, onto.crownRadiusM);
    var trkR = onto.trunkRadiusM;
    var seed = hashString01(seedKey);
    var baseRot = seed * Math.PI * 2;
    var leanX = (seed - 0.5) * 0.12;
    var leanZ = (((seed * 7.3) % 1) - 0.5) * 0.12;
    crown.flowerSlots = [];
    crown.fruitSlots = [];

    var isTinyMuda = H < 0.75;
    mb.addGroundShadowDisc(tx, tz, Math.max(isTinyMuda ? 0.16 : 0.26, R * 0.92), sunDir, crown, density);

    if (arch.hasStoneMulchRing && onto.stage !== 'seedling') {
      var mRingR = isTinyMuda
        ? clamp(trkR * 2.0 + 0.10, 0.11, 0.19)
        : clamp(trkR * 2.4 + 0.14, 0.16, 0.44);
      var pebRad = isTinyMuda ? 0.040 : 0.075;
      for (var ms = 0; ms < 5; ms++) {
        var mA = baseRot + (ms / 5) * Math.PI * 2;
        mb.addJewel(
          tx + Math.cos(mA) * mRingR, ty + pebRad * 0.4, tz + Math.sin(mA) * mRingR,
          pebRad, 0.55, (ms % 2 === 0) ? [0.28, 0.25, 0.24, 1.0] : [0.54, 0.36, 0.22, 1.0], 0
        );
      }
    }

    if (onto.hasNurseryStake) {
      var stakeH = Math.min(1.05, H + 0.10);
      var stOffX = isTinyMuda ? -0.055 : -0.09;
      var stOffZ = isTinyMuda ? 0.045 : 0.07;
      mb.addCylinder(tx + stOffX, ty, tz + stOffZ, 0.010, 0.008, stakeH, 4, [0.64, 0.52, 0.30, 1.0], 0);
      mb.addLine([tx + stOffX, ty + H * 0.56, tz + stOffZ], [tx, ty + H * 0.56, tz], [0.80, 0.68, 0.44, 0.9]);
    }

    // 1. ROSETTE-HERB (Aloe vera succulent spear rosette & Mentha/Cominho low herb cushions)
    if (onto.archetype === 'rosette-herb') {
      if (onto.subType === 'aloe') {
        var nBlades = onto.stage === 'sapling' ? 6 : 10;
        for (var ab = 0; ab < nBlades; ab++) {
          var aAng = baseRot + (ab / nBlades) * Math.PI * 2;
          var tierF = (ab % 2 === 0) ? 1.0 : 0.68;
          var tipX = tx + Math.cos(aAng) * R * tierF;
          var tipZ = tz + Math.sin(aAng) * R * tierF;
          var pX = -Math.sin(aAng) * 0.065;
          var pZ = Math.cos(aAng) * 0.065;
          mb.addTri([tx + pX, ty + 0.02, tz + pZ], [tx - pX, ty + 0.02, tz - pZ], [tipX, ty + H * (0.65 + 0.35 * (1 - tierF * 0.4)), tipZ], arch.foliageColor, 0);
        }
      } else {
        var nPads = onto.stage === 'sapling' ? 3 : 5;
        for (var hp = 0; hp < nPads; hp++) {
          var hA = baseRot + (hp / nPads) * Math.PI * 2;
          var radOff = (hp === 0) ? 0 : R * 0.46;
          addSeasonalFoliage(tx + Math.cos(hA) * radOff, ty + H * 0.48, tz + Math.sin(hA) * radOff, R * 0.56, H * 0.45, R * 0.52, hA, 0, arch.foliageColor, arch.flushColor);
        }
      }
      return ty + H + 0.22;
    }

    // 2. ZINGIBER / HELICONIA / CALADIUM RHIZOMATOUS CLUMPS
    if (onto.archetype === 'zingiber-heliconia-clump') {
      var nStalks = clamp(Math.round(3 + onto.growthFrac * 6), 3, 9);
      for (var zs = 0; zs < nStalks; zs++) {
        var zAng = baseRot + (zs / nStalks) * Math.PI * 2;
        var sSpread = R * (0.35 + (zs % 3) * 0.24);
        var baseX = tx + Math.cos(zAng) * (sSpread * 0.18);
        var baseZ = tz + Math.sin(zAng) * (sSpread * 0.18);
        var midX = tx + Math.cos(zAng) * (sSpread * 0.62);
        var midZ = tz + Math.sin(zAng) * (sSpread * 0.62);
        var endX = tx + Math.cos(zAng) * sSpread;
        var endZ = tz + Math.sin(zAng) * sSpread;
        var wB = (onto.subType === 'caladium' ? 0.18 : 0.22) * (0.55 + onto.growthFrac * 0.45);
        var prpX = -Math.sin(zAng) * wB, prpZ = Math.cos(zAng) * wB;
        if (onto.subType === 'guaimbe') {
          // Arched, deeply divided blades on long petioles.
          var blade = function (t, side) {
            return [midX + (endX - midX) * t + prpX * side,
              ty + H * (0.72 + 0.21 * Math.sin(Math.PI * t) - 0.12 * t - Math.abs(side) * 0.07),
              midZ + (endZ - midZ) * t + prpZ * side];
          };
          mb.addBranch([baseX, ty, baseZ], blade(0, 0), 0.018, 0.009, 4, arch.barkColor);
          for (var lobe = 0; lobe < 6; lobe++) {
            var t0 = lobe / 6, t1 = (lobe + 1) / 6;
            var span = Math.sin((t0 + 0.2) * 2.8) * R;
            for (var side = -1; side <= 1; side += 2) {
              mb.addQuad(blade(t0, 0), blade(t0 + 0.07, side * span), blade(t1, side * span * 0.77),
                blade(t1, 0), side > 0 ? arch.foliageColor : arch.barkColor, 0, [0, 1, 0]);
            }
          }
          continue;
        }
        if (onto.subType !== 'caladium') {
          mb.addBranch([baseX, ty, baseZ], [midX, ty + H * 0.58, midZ], 0.03, 0.018, 4, arch.barkColor);
        }
        mb.addQuad(
          [midX - prpX * 0.5, ty + H * 0.48, midZ - prpZ * 0.5],
          [midX + prpX * 0.5, ty + H * 0.48, midZ + prpZ * 0.5],
          [endX + prpX, ty + H * (onto.subType === 'caladium' ? 0.72 : 0.88), endZ + prpZ],
          [endX - prpX, ty + H * (onto.subType === 'caladium' ? 0.72 : 0.88), endZ - prpZ],
          (onto.subType === 'caladium' && zs % 2 === 1) ? arch.flushColor : arch.foliageColor, 0
        );
      }
      if (onto.fruitingIntensity > 0 && onto.subType !== 'caladium' && onto.subType !== 'guaimbe') {
        // A spike of overlapping bracts on a flowering stalk.
        mb.addBranch([tx, ty, tz], [tx + 0.12, ty + H * 0.72, tz + 0.10], 0.012, 0.006, 4, arch.foliageColor);
        for (var bract = 0; bract < 5; bract++) {
          mb.addOrganicOval(tx + 0.12 + (bract % 2 ? 0.019 : -0.019), ty + H * 0.72 - bract * 0.026,
            tz + 0.10, 0.044, 0.035, 0.032, arch.fruitColor);
        }
      }
      return ty + H + 0.25;
    }

    // 3. MUSA BANANA CLUMP (Pseudostem + Daughter Sucker + Arched Wind-Split Paddle Leaves + Cacho/Coração)
    if (onto.archetype === 'musa-banana-clump') {
      var stemH = H * 0.62;
      mb.addBranch([tx, ty, tz], [tx + leanX * 0.4, ty + stemH, tz + leanZ * 0.4], trkR * 1.45, trkR * 1.05, 6, arch.barkColor);
      if (onto.ageYears >= 1.6) {
        var skX = tx + Math.cos(baseRot) * 0.36, skZ = tz + Math.sin(baseRot) * 0.36;
        mb.addBranch([skX, ty, skZ], [skX, ty + stemH * 0.45, skZ], trkR * 0.75, trkR * 0.5, 5, arch.barkColor);
        addSeasonalFoliage(skX, ty + stemH * 0.58, skZ, R * 0.38, 0.12, 0.18, baseRot, 0.2, arch.flushColor, arch.flushColor);
      }
      var nBananaLeaves = clamp(Math.round(4 + onto.growthFrac * 4), 4, 8);
      var crownTop = [tx + leanX * 0.4, ty + stemH, tz + leanZ * 0.4];
      for (var bl = 0; bl < nBananaLeaves; bl++) {
        var bA = baseRot + (bl / nBananaLeaves) * Math.PI * 2;
        var isNewVertical = (bl === 0);
        var reach = isNewVertical ? R * 0.45 : R * (0.82 + (bl % 2) * 0.18);
        var archY = isNewVertical ? ty + H * 1.02 : ty + H * (0.88 + (bl % 3) * 0.05);
        var tipY = isNewVertical ? ty + H * 0.96 : ty + H * (0.46 + (bl % 2) * 0.12);
        var mX = crownTop[0] + Math.cos(bA) * reach * 0.52, mZ = crownTop[2] + Math.sin(bA) * reach * 0.52;
        var eX = crownTop[0] + Math.cos(bA) * reach, eZ = crownTop[2] + Math.sin(bA) * reach;
        var bW = Math.min(R * 0.32, 0.20 + 0.14 * onto.growthFrac);
        var pxB = -Math.sin(bA) * bW, pzB = Math.cos(bA) * bW;
        var lCol = isNewVertical ? arch.flushColor : arch.foliageColor;
        mb.addQuad(crownTop, [mX + pxB, archY, mZ + pzB], [mX, archY + 0.04, mZ], [mX - pxB, archY, mZ - pzB], lCol, 0);
        mb.addQuad([mX - pxB, archY, mZ - pzB], [mX + pxB, archY, mZ + pzB], [eX + pxB * 0.65, tipY, eZ + pzB * 0.65], [eX - pxB * 0.65, tipY, eZ - pzB * 0.65], lCol, 0);
      }
      var bchX = crownTop[0] + Math.cos(baseRot + 1.1) * 0.34, bchZ = crownTop[2] + Math.sin(baseRot + 1.1) * 0.34;
      crown.fruitSlots.push({ x: bchX, y: ty + stemH * 0.86, z: bchZ, angle: baseRot + 1.1, branchPt: crownTop, arch: arch });
      crown.flowerSlots.push({ x: bchX, y: ty + stemH * 0.56, z: bchZ, angle: baseRot + 1.1, branchPt: crownTop, arch: arch });
      if (onto.fruitingIntensity > 0 && !crown.hasBunch) {
        nature.addOrchardFruit(mb, variety, bchX, ty + stemH * 0.86, bchZ, crownTop, arch);
      }
      return ty + H + 0.25;
    }

    // 4. ARAUCARIA ANGUSTIFOLIA (Young Conical Whorled Pyramid -> Sub-Adult Self-Pruning -> Towering ~18-22m Flat Candelabra Umbrella!)
    if (onto.archetype === 'araucaria-candelabra') {
      // Keep the same whorls as the lower crown recedes. Upper arms open
      // outward and turn up at their tips as the central leader slows.
      var candBlend = smoothstep(0.16, 0.74, onto.growthFrac);
      mb.addBranch([tx, ty, tz], [tx, ty + H * 0.94, tz], trkR * 1.25, trkR * 0.52, 6, arch.barkColor);
      for (var aw = 0; aw < 4; aw++) {
        var wf = aw / 3;
        var wy = ty + H * lerp(onto.selfPrunedRatio, 0.85, wf);
        var tierReach = R * lerp(0.78 - wf * 0.54, 0.72 - wf * 0.21, candBlend);
        for (var aa = 0; aa < 5; aa++) {
          var aAngW = baseRot + aw * 0.58 + aa * Math.PI * 0.4;
          var wRad = tierReach * branchReach(crown.neighbours, aAngW);
          var dxW = Math.cos(aAngW) * wRad, dzW = Math.sin(aAngW) * wRad;
          var elbow = [tx + dxW * 0.66, wy + H * 0.018, tz + dzW * 0.66];
          var tuftY = lerp(wy + H * 0.048, ty + H * (0.918 + wf * 0.045), candBlend);
          var tuft = [tx + dxW, tuftY, tz + dzW];
          mb.addBranch([tx, wy, tz], elbow, trkR * 0.40, trkR * 0.23, 4, arch.barkColor);
          mb.addBranch(elbow, tuft, trkR * 0.23, trkR * 0.10, 3, arch.barkColor);
          var spray = wRad * lerp(0.27, 0.38, candBlend);
          addSeasonalFoliage(tuft[0], tuftY, tuft[2], spray, H * 0.035, spray * 1.2, aAngW, 0, arch.foliageColor, arch.flushColor);
        }
      }
      var tipDepth = H * lerp(0.086, 0.035, candBlend);
      addSeasonalFoliage(tx, ty + H - tipDepth, tz, R * 0.36, tipDepth, R * 0.36, baseRot, 0, arch.foliageColor, arch.flushColor);
      return ty + H + 0.30;
    }

    // 4b. CUPRESSUS LUSITANICA — CEDRO-PORTUGUÊS / CEDRINHO (Dense Layered Feathery Pyramidal Evergreen Privacy Conifer!)
    if (onto.archetype === 'cupressus-pyramid') {
      mb.addBranch([tx, ty, tz], [tx, ty + H * 0.94, tz], trkR * 1.18, Math.max(0.008, trkR * 0.32), 6, arch.barkColor);
      var nCupTiers = H < 0.75 ? 3 : (H < 2.5 ? 5 : 6);
      var baseSkirtFrac = onto.selfPrunedRatio; // ~0.10..0.15 so dense green foliage screens all the way to eye/street level!
      for (var ct = 0; ct < nCupTiers; ct++) {
        var tf0 = ct / nCupTiers;
        var tierMidFrac = lerp(baseSkirtFrac + 0.06, 0.88, tf0);
        var tierY = ty + H * tierMidFrac;
        var taper = 1.0 - tf0 * 0.74;
        var tierR = Math.max(0.06, R * taper);
        var tierH = Math.max(0.05, (H * (1.0 - baseSkirtFrac) / nCupTiers) * 0.84);
        var tierCol = (ct >= nCupTiers - 2) ? arch.flushColor : arch.foliageColor;
        // Central conical cypress tier + 4 feathery lateral bough sprays for natural Cupressus silhouette
        addSeasonalFoliage(tx, tierY, tz, tierR * 0.92, tierH, tierR * 0.92, baseRot + ct * 0.52, 0, arch.foliageColor, tierCol);
        if (H >= 1.2 && ct < nCupTiers - 1) {
          for (var cb = 0; cb < 4; cb++) {
            var cbA = baseRot + ct * 0.45 + (cb / 4) * Math.PI * 2;
            var spX = tx + Math.cos(cbA) * tierR * 0.56;
            var spZ = tz + Math.sin(cbA) * tierR * 0.56;
            addSeasonalFoliage(spX, tierY - tierH * 0.14, spZ, tierR * 0.48, tierH * 0.62, tierR * 0.48, cbA, 0.08, arch.foliageColor, arch.flushColor);
          }
        }
        if (onto.fruitingIntensity > 0 && H >= 2.8 && ct === 2) {
          mb.addOrganicOval(tx + Math.cos(baseRot + ct) * tierR * 0.72, tierY,
            tz + Math.sin(baseRot + ct) * tierR * 0.72, 0.055, 0.069, 0.055, arch.fruitColor);
        }
      }
      // Pointed apical cypress leader spire reaching exact height H
      addSeasonalFoliage(tx, ty + H * 0.91, tz, R * 0.26, H * 0.10, R * 0.26, baseRot, 0.12, arch.foliageColor, arch.flushColor);
      return ty + H + 0.24;
    }

    // 5. BISMARCKIA SILVER-BLUE COSTAPALMATE FAN PALM (Stemless Ground Rosette Muda -> Tall ~12m Columnar Fan Palm!)
    if (onto.archetype === 'bismarckia-fan-palm') {
      var stemFracB = smoothstep(0.9, 9.5, H) * 0.72;
      var trunkHB = H * stemFracB;
      var crownSpanB = H - trunkHB;
      var heartB = [tx, ty + Math.max(H * 0.16, trunkHB), tz];
      if (trunkHB > 0.24) {
        mb.addBranch([tx, ty, tz], heartB, trkR * 1.40, trkR * 1.15, 6, arch.barkColor);
      }
      var nFans = H < 0.75 ? 5 : clamp(Math.round(6 + onto.growthFrac * 5), 6, 11);
      for (var bf = 0; bf < nFans; bf++) {
        var fAngB = baseRot + (bf / nFans) * Math.PI * 2;
        var isUpperFan = (bf % 2 === 0);
        var elevF = isUpperFan ? 0.62 : 0.22;
        var petEnd = [
          heartB[0] + Math.cos(fAngB) * R * 0.48,
          heartB[1] + crownSpanB * elevF * 0.56,
          heartB[2] + Math.sin(fAngB) * R * 0.48
        ];
        mb.addBranch(heartB, petEnd, Math.max(0.008, trkR * 0.24), Math.max(0.005, trkR * 0.15), 4, arch.barkColor);
        var fanRadius = R * 0.60;
        var tilt = isUpperFan ? 0.88 : 0.40;
        function fanPoint(angle, length) {
          var across = Math.sin(angle) * fanRadius * length;
          var outward = Math.cos(angle) * fanRadius * length;
          return [petEnd[0] + Math.cos(fAngB) * outward * Math.cos(tilt) - Math.sin(fAngB) * across,
            petEnd[1] + outward * Math.sin(tilt),
            petEnd[2] + Math.sin(fAngB) * outward * Math.cos(tilt) + Math.cos(fAngB) * across];
        }
        for (var segment = 0; segment < 7; segment++) {
          var start = -1.28 + segment / 7 * 2.56;
          var end = -1.28 + (segment + 1) / 7 * 2.56;
          var rib = fanPoint((start + end) * 0.5, 1.0);
          addBotanicalLeafTri(mb, petEnd, fanPoint(start, 0.84), rib, arch.foliageColor);
          addBotanicalLeafTri(mb, petEnd, rib, fanPoint(end, 0.84), arch.flushColor);
        }
      }
      return ty + H + 0.22;
    }

    // 6. TALL PINNATE FEATHER PALMS (Stemless <50cm Muda Rosette -> Towering 12-15m Slender Stipe w/ Green Palmito Crownshaft!)
    if (onto.archetype === 'feather-palm') {
      var nStemsP = arch.clumping
        ? (H < 1.2 ? 1 : (onto.ageYears < 4.5 ? 2 : 3))
        : 1;
      var maxTopP = ty + H;
      for (var sp = 0; sp < nStemsP; sp++) {
        var sScale = (sp === 0) ? 1.0 : (sp === 1 ? 0.74 : 0.54);
        var sH = H * sScale;
        var sAng = baseRot + sp * 2.15;
        var sOff = (sp === 0) ? 0 : 0.24 * sp;
        var baseP = [tx + Math.cos(sAng) * sOff * 0.45, ty, tz + Math.sin(sAng) * sOff * 0.45];

        // Stemless ground frond rosette when H < 0.85m; slender ringed stipe up to 82% clear height when adult!
        var clearStipeFrac = lerp(0.16, 0.82, smoothstep(0.65, 6.5, sH));
        var crownShaftTopFrac = lerp(0.26, 0.89, smoothstep(0.65, 6.5, sH));
        var curve = (onto.subType === 'coconut' ? 0.42 : (sp === 0 ? 0.14 : 0.34)) * smoothstep(1.2, 8.0, sH);
        var shaftBot = [
          baseP[0] + Math.cos(sAng) * curve,
          ty + sH * clearStipeFrac,
          baseP[2] + Math.sin(sAng) * curve
        ];
        var crownP = [
          shaftBot[0] + Math.cos(sAng) * curve * 0.22,
          ty + sH * crownShaftTopFrac,
          shaftBot[2] + Math.sin(sAng) * curve * 0.22
        ];
        if (sH >= 0.65) {
          var midStipe = [
            lerp(baseP[0], shaftBot[0], 0.5) + Math.cos(sAng) * curve * 0.18,
            lerp(baseP[1], shaftBot[1], 0.5),
            lerp(baseP[2], shaftBot[2], 0.5) + Math.sin(sAng) * curve * 0.18
          ];
          mb.addBranch(baseP, midStipe, trkR * 1.15 * sScale, trkR * 0.92 * sScale, 5, arch.barkColor);
          mb.addBranch(midStipe, shaftBot, trkR * 0.92 * sScale, trkR * 0.78 * sScale, 5, arch.barkColor);
        }
        var shaftCol = (onto.subType === 'jucara' || onto.subType === 'acai-clump') ? [0.18, 0.64, 0.26, 1.0] : arch.barkColor;
        mb.addBranch(sH >= 0.65 ? shaftBot : baseP, crownP, trkR * 0.82 * sScale, trkR * 0.68 * sScale, 5, shaftCol);

        var nFronds = sH < 0.75 ? 4 : (sp === 0 ? 8 : 5);
        var fSpan = R * sScale;
        var archRise = Math.max(0.06, sH - (crownP[1] - ty));
        for (var pf = 0; pf < nFronds; pf++) {
          var pA = sAng + (pf / nFronds) * Math.PI * 2;
          var isSpear = (pf === 0);
          var reachP = isSpear ? fSpan * 0.35 : fSpan;
          var midF = [
            crownP[0] + Math.cos(pA) * reachP * 0.52,
            crownP[1] + (isSpear ? archRise * 1.02 : archRise * 0.88),
            crownP[2] + Math.sin(pA) * reachP * 0.52
          ];
          var tipF = [
            crownP[0] + Math.cos(pA) * reachP,
            crownP[1] + (isSpear ? archRise * 0.95 : -fSpan * 0.18),
            crownP[2] + Math.sin(pA) * reachP
          ];
          var pw = Math.max(0.032, R * 0.095 * sScale);
          var nxF = -Math.sin(pA) * pw, nzF = Math.cos(pA) * pw;
          var fCol = isSpear ? arch.flushColor : arch.foliageColor;
          mb.addTri(crownP, [midF[0] + nxF, midF[1] - pw * 0.25, midF[2] + nzF], midF, fCol, 0);
          mb.addTri(crownP, midF, [midF[0] - nxF, midF[1] - pw * 0.25, midF[2] - nzF], fCol, 0);
          mb.addTri(midF, [midF[0] + nxF, midF[1] - pw * 0.25, midF[2] + nzF], tipF, fCol, 0);
          mb.addTri(midF, tipF, [midF[0] - nxF, midF[1] - pw * 0.25, midF[2] - nzF], fCol, 0);
          if (!isSpear) {
            for (var pair = 1; pair <= 3; pair++) {
              var along = pair / 4;
              var attach = [lerp(crownP[0], tipF[0], along), lerp(crownP[1], tipF[1], along) + Math.sin(along * Math.PI) * archRise * 0.85, lerp(crownP[2], tipF[2], along)];
              var width = fSpan * (0.19 - along * 0.08);
              for (var side = -1; side <= 1; side += 2) {
                var leaflet = [attach[0] - Math.sin(pA) * width * side + Math.cos(pA) * width * 0.3, attach[1] - width * 0.4, attach[2] + Math.cos(pA) * width * side + Math.sin(pA) * width * 0.3];
                addBotanicalLeafTri(mb, attach, leaflet, [attach[0] + Math.cos(pA) * fSpan * 0.08, attach[1], attach[2] + Math.sin(pA) * fSpan * 0.08], fCol);
              }
            }
          }
        }
        if (onto.fruitingIntensity > 0 && sp === 0 && sH > 2.2) {
          if (onto.subType === 'coconut') {
            nature.addOrchardFruit(mb, variety, shaftBot[0] + 0.14, shaftBot[1] - 0.13, shaftBot[2] + 0.10, shaftBot, arch);
          } else {
            var palmRadius = onto.subType === 'pupunha' ? 0.019 : 0.008;
            var palmStalk = [shaftBot[0] + 0.17, shaftBot[1] - 0.04, shaftBot[2] + 0.12];
            mb.addBranch(shaftBot, palmStalk, 0.012, 0.005, 4, arch.barkColor);
            mb.addBranch(palmStalk, [palmStalk[0], palmStalk[1] - palmRadius * 8, palmStalk[2]], 0.005, 0.002, 3, arch.barkColor);
            for (var pf = 0; pf < 8; pf++) {
              mb.addOrganicOval(palmStalk[0] + Math.cos(pf*2.4)*palmRadius, palmStalk[1] - palmRadius*pf,
                palmStalk[2] + Math.sin(pf*2.4)*palmRadius, palmRadius, palmRadius, palmRadius, arch.fruitColor);
            }
          }
        }
        if (ty + sH > maxTopP) maxTopP = ty + sH;
      }
      return maxTopP + 0.22;
    }

    // 7. VITIS ESPALIER TRELLIS & CLIMBING LIANAS (<50cm young muda shoot at base -> climbs & spreads across trellis!)
    if (onto.archetype === 'vitis-espalier' || onto.archetype === 'liana-climber') {
      var trH = onto.archetype === 'vitis-espalier' ? 1.72 : 2.02;
      var postCol = [0.44, 0.30, 0.19, 1.0];
      if (onto.archetype === 'vitis-espalier') {
        mb.addBox(tx - 0.62, ty, tz, 0.075, trH, 0.075, 0, postCol, 0);
        mb.addBox(tx + 0.62, ty, tz, 0.075, trH, 0.075, 0, postCol, 0);
        mb.addLine([tx - 0.62, ty + trH * 0.65, tz], [tx + 0.62, ty + trH * 0.65, tz], [0.74, 0.78, 0.82, 0.85]);
        mb.addLine([tx - 0.62, ty + trH * 0.92, tz], [tx + 0.62, ty + trH * 0.92, tz], [0.74, 0.78, 0.82, 0.85]);
        if (H < 0.95) {
          // Young <50cm grapevine muda tied at the base of the espalier wire!
          mb.addBranch([tx, ty, tz], [tx + 0.02, ty + H * 0.85, tz], Math.max(0.008, trkR * 0.9), 0.006, 4, arch.barkColor);
          addSeasonalFoliage(tx, ty + H * 0.65, tz, R * 0.65, H * 0.22, R * 0.55, baseRot, 0.1, arch.foliageColor, arch.flushColor);
          addSeasonalFoliage(tx + 0.02, ty + H * 0.90, tz, R * 0.50, H * 0.18, R * 0.45, baseRot + 0.8, 0, arch.flushColor, arch.flushColor);
          crown.flowerSlots.push({ x: tx + 0.04, y: ty + H * 0.78, z: tz + 0.04, angle: baseRot, branchPt: [tx, ty + H * 0.75, tz], arch: arch });
          crown.fruitSlots.push({ x: tx - 0.03, y: ty + H * 0.68, z: tz + 0.05, angle: baseRot + 1.6, branchPt: [tx, ty + H * 0.70, tz], arch: arch });
          return ty + H + 0.22;
        }
        var wireY = Math.min(trH * 0.66, H * 0.68);
        var cordonSpan = clamp((H - 0.85) * 1.15, 0.18, 1.18);
        mb.addBranch([tx, ty, tz], [tx + 0.04, ty + wireY, tz], trkR * 0.95, trkR * 0.65, 4, arch.barkColor);
        mb.addBranch([tx, ty + wireY, tz], [tx - cordonSpan * 0.5, ty + wireY + 0.03, tz], trkR * 0.5, 0.015, 4, arch.barkColor);
        mb.addBranch([tx, ty + wireY, tz], [tx + cordonSpan * 0.5, ty + wireY + 0.03, tz], trkR * 0.5, 0.015, 4, arch.barkColor);
        var nVineClusters = clamp(Math.round(2 + onto.growthFrac * 3), 2, 5);
        for (var vc = 0; vc < nVineClusters; vc++) {
          var vxOff = (nVineClusters === 1) ? 0 : lerp(-cordonSpan * 0.48, cordonSpan * 0.48, vc / (nVineClusters - 1));
          addSeasonalFoliage(tx + vxOff, ty + H * 0.86, tz, 0.22 + onto.growthFrac * 0.14, 0.19, 0.20, vc * 0.7, 0, arch.foliageColor, arch.flushColor);
          crown.fruitSlots.push({ x: tx + vxOff, y: ty + wireY - 0.04, z: tz + 0.09, angle: vc * 0.7, branchPt: [tx + vxOff, ty + wireY + 0.02, tz], arch: arch });
          crown.flowerSlots.push({ x: tx + vxOff, y: ty + wireY + 0.12, z: tz + 0.08, angle: vc * 0.7, branchPt: [tx + vxOff, ty + wireY + 0.02, tz], arch: arch });
          if (onto.fruitingIntensity > 0 && vc % 2 === 1) {
            nature.addOrchardFruit(mb, variety, tx + vxOff, ty + wireY - 0.075, tz - 0.05,
              [tx + vxOff, ty + wireY + 0.02, tz], arch);
          }
        }
        return ty + Math.max(H, trH) + 0.24;
      } else {
        var tutorH = H < 0.85 ? Math.min(1.05, H + 0.25) : trH;
        mb.addCylinder(tx, ty, tz, H < 0.85 ? 0.018 : 0.048, H < 0.85 ? 0.014 : 0.038, tutorH, 5, postCol, 0);
        var climbH = H;
        var nWhorlsL = H < 0.75 ? 2 : clamp(Math.round(2 + onto.growthFrac * 4), 2, 6);
        for (var lw = 0; lw < nWhorlsL; lw++) {
          var lf = (lw + 0.5) / nWhorlsL;
          var lAng = baseRot + lw * 1.45;
          var lyC = ty + climbH * lf;
          var cRad = H < 0.75 ? R * 0.65 : (0.20 + onto.growthFrac * 0.18);
          var lxW = tx + Math.cos(lAng) * (H < 0.75 ? 0.05 : 0.15);
          var lzW = tz + Math.sin(lAng) * (H < 0.75 ? 0.05 : 0.15);
          addSeasonalFoliage(lxW, lyC, lzW, cRad, Math.max(0.06, H * 0.12), cRad, lAng, 0.15, arch.foliageColor, arch.flushColor);
          var lSlotR = H < 0.75 ? Math.max(0.06, cRad * 0.9) : Math.max(0.18, cRad * 0.95);
          crown.flowerSlots.push({ x: tx + Math.cos(lAng) * lSlotR, y: lyC + 0.03, z: tz + Math.sin(lAng) * lSlotR, angle: lAng, branchPt: [tx, lyC, tz], arch: arch });
          crown.fruitSlots.push({ x: tx + Math.cos(lAng + 0.8) * lSlotR, y: lyC - 0.03, z: tz + Math.sin(lAng + 0.8) * lSlotR, angle: lAng + 0.8, branchPt: [tx, lyC, tz], arch: arch });
          if (onto.fruitingIntensity > 0 && lw >= 2 && lw % 2 === 0) {
            nature.addOrchardFruit(mb, variety, tx + Math.cos(lAng + 0.8) * lSlotR, lyC - 0.08,
              tz + Math.sin(lAng + 0.8) * lSlotR, [tx, lyC, tz], arch);
          }
        }
        return ty + Math.max(H, tutorH) + 0.22;
      }
    }

    // 8. WOODY SHRUBS, COFFEE, CAMELLIAS & ARCHING BERRY CANES (Multi-stemmed from ground!)
    if (onto.archetype === 'shrub-berry-bloom') {
      if (onto.subType === 'coffee') {
        mb.addBranch([tx, ty, tz], [tx, ty + H * 0.90, tz], trkR * 0.85, 0.015, 4, arch.barkColor);
        var nCoffeeTiers = clamp(Math.round(2 + onto.growthFrac * 3), 2, 5);
        for (var ct = 0; ct < nCoffeeTiers; ct++) {
          var cf = ct / nCoffeeTiers;
          var cyT = ty + H * lerp(0.24, 0.88, cf);
          var crT = R * (1.0 - cf * 0.58);
          addSeasonalFoliage(tx, cyT, tz, crT, 0.13, crT, baseRot + ct * 0.5, 0, arch.foliageColor, arch.flushColor);
          if (onto.fruitingIntensity > 0 && ct < nCoffeeTiers - 1) {
            var coffeeTwig = [tx + Math.cos(baseRot + ct * 1.8) * crT * 0.72, cyT - 0.02, tz + Math.sin(baseRot + ct * 1.8) * crT * 0.72];
            mb.addBranch([tx, cyT, tz], coffeeTwig, 0.008, 0.003, 3, arch.barkColor);
            for (var cherry = 0; cherry < 3; cherry++) {
              mb.addOrganicOval(coffeeTwig[0] + Math.cos(cherry*2.1)*0.007, coffeeTwig[1] - 0.004,
                coffeeTwig[2] + Math.sin(cherry*2.1)*0.007, 0.007, 0.009, 0.007, arch.fruitColor);
            }
          }
        }
        return ty + H + 0.22;
      }
      var nStemsS = clamp(Math.round(3 + onto.growthFrac * 3), 3, 6);
      for (var ss = 0; ss < nStemsS; ss++) {
        var sA = baseRot + (ss / nStemsS) * Math.PI * 2;
        var caneSpread = R * (onto.subType === 'cane' ? 0.78 : 0.56);
        var tipSX = tx + Math.cos(sA) * caneSpread, tipSZ = tz + Math.sin(sA) * caneSpread;
        var tipSY = ty + H * (0.58 + (ss % 2) * 0.22);
        mb.addBranch([tx, ty, tz], [tipSX, tipSY, tipSZ], trkR * 0.55, 0.015, 4, arch.barkColor);
        addSeasonalFoliage(tipSX, tipSY + 0.10, tipSZ, R * 0.46, H * 0.24, R * 0.42, sA, -0.15, arch.foliageColor, arch.flushColor);
        crown.flowerSlots.push({ x: tipSX, y: tipSY + 0.12, z: tipSZ, angle: sA, branchPt: [tipSX, tipSY, tipSZ], arch: arch });
        crown.fruitSlots.push({ x: tipSX * 1.06 - tx * 0.06, y: tipSY + 0.08, z: tipSZ * 1.06 - tz * 0.06, angle: sA, branchPt: [tipSX, tipSY, tipSZ], arch: arch });
        if (onto.fruitingIntensity > 0 && (ss % 2 === 0 || onto.subType === 'camellia')) {
          if (onto.subType === 'camellia') nature.addBlossom(mb, [tipSX, tipSY + 0.14, tipSZ], sA, 0.043, arch);
          else nature.addOrchardFruit(mb, variety, tipSX + Math.cos(sA)*0.034, tipSY - 0.025,
            tipSZ + Math.sin(sA)*0.034, [tipSX, tipSY, tipSZ], arch);
        }
      }
      addSeasonalFoliage(tx, ty + H * 0.76, tz, R * 0.48, H * 0.26, R * 0.48, baseRot, 0, arch.foliageColor, arch.flushColor);
      return ty + H + 0.24;
    }

    // 9. ARCHITECTURAL WOODY ORCHARD & FOREST TREES (11 Specialized Tree Habits!)
    var barkMaterial = arch.archetype === 'myrtaceae-mottled' && onto.subType !== 'caneleira-tall' ? 6 : 5;
    var forkRatio = onto.selfPrunedRatio;
    if (onto.archetype === 'citrus-upright') forkRatio = lerp(0.16, 0.26, onto.growthFrac);
    else if (onto.archetype === 'fig-gnarled-palmate' || onto.archetype === 'cashew-sprawling') forkRatio = 0.20;
    else if (onto.archetype === 'prunus-vase') forkRatio = lerp(0.24, 0.34, onto.growthFrac);

    var forkH = H * forkRatio;
    var trunkLeanScale = (onto.subType === 'emergent-bole') ? 0.18 : 1.0;
    var forkPt = [tx + leanX * forkH * trunkLeanScale, ty + forkH, tz + leanZ * forkH * trunkLeanScale];
    var crook = arch.leafType === 'pitanga' ? trkR * 0.78 : trkR * 0.21;
    var trunkMid = [tx + Math.cos(baseRot) * crook, ty + forkH * 0.44, tz + Math.sin(baseRot) * crook];
    mb.addBranch([tx, ty, tz], trunkMid, trkR * 1.28, trkR, 6, arch.barkColor, barkMaterial);
    mb.addBranch(trunkMid, forkPt, trkR, trkR * 0.83, 6, arch.barkColor, barkMaterial);

    // Flared basal root buttresses ('sapopemas') on tall emergent Jequitibá-Branco & Jatobá forest giants!
    if ((onto.subType === 'emergent-bole' || H >= 9.5) && H >= 5.5) {
      var buttH = Math.min(2.1, H * 0.11);
      var buttSpan = trkR * 2.35;
      for (var bt = 0; bt < 4; bt++) {
        var btA = baseRot + (bt / 4) * Math.PI * 2;
        var btPx = -Math.sin(btA) * trkR * 0.35, btPz = Math.cos(btA) * trkR * 0.35;
        var tipBX = tx + Math.cos(btA) * buttSpan, tipBZ = tz + Math.sin(btA) * buttSpan;
        mb.addTri([tx + btPx, ty + buttH, tz + btPz], [tx - btPx, ty + buttH, tz - btPz], [tipBX, ty, tipBZ], arch.barkColor, 0);
      }
    }

    var blossomColor = onto.archetype !== 'prunus-vase' ? [1, 0.97, 0.83, 1] : [0.98, 0.68, 0.79, 1];
    if (arch.cauliflorous && (flowering || onto.fruitingIntensity > 0)) {
      var nTrunkFruits = Math.ceil((onto.subType === 'jabuticaba' ? 6 : 4) * (flowering ? 1 : onto.fruitingIntensity));
      for (var cfJ = 0; cfJ < nTrunkFruits; cfJ++) {
        var cfFrac = 0.28 + (cfJ / nTrunkFruits) * 0.68;
        var cfAng = baseRot + cfJ * 2.2;
        var fRad = flowering ? 0.009 : onto.subType === 'jackfruit' ? 0.14 : onto.subType === 'theobroma' ? 0.055 : 0.013;
        var fElong = flowering ? 1 : onto.subType === 'jackfruit' ? 1.55 : onto.subType === 'theobroma' ? 1.85 : 1;
        // Follow both sections of the crooked trunk, even for small jabuticabas.
        var lower = cfFrac < 0.44, span = lower ? cfFrac / 0.44 : (cfFrac - 0.44) / 0.56;
        var cxTrunk = lower ? lerp(tx, trunkMid[0], span) : lerp(trunkMid[0], forkPt[0], span);
        var czTrunk = lower ? lerp(tz, trunkMid[2], span) : lerp(trunkMid[2], forkPt[2], span);
        var rSurf = trkR * (lower ? lerp(1.28, 1, span) : lerp(1, 0.83, span)) * 0.94 + fRad * 0.46;
        mb.addOrganicOval(cxTrunk + Math.cos(cfAng)*rSurf, ty + forkH*cfFrac, czTrunk + Math.sin(cfAng)*rSurf,
          fRad, fRad*fElong, fRad, flowering ? blossomColor : arch.fruitColor);
      }
    }

    if (onto.stage === 'seedling' || onto.stage === 'sapling') {
      // Delicate seed-grown sprout (<= 16 cm, ~0.5 cm stem, e.g. Cajá-Mirim emerging from seed!)
      if (H <= 0.16) {
        var tenderCol = [0.34, 0.50, 0.20, 1.0];
        var apexSeedling = [tx + leanX * H * 0.35, ty + H * 0.94, tz + leanZ * H * 0.35];
        mb.addBranch([tx, ty, tz], apexSeedling, 0.0028, 0.0018, 4, tenderCol, 0);
        for (var cot = 0; cot < 2; cot++) {
          var cotA = baseRot + cot * Math.PI + (seed - 0.5) * 0.45;
          var cotY = ty + H * (0.58 + cot * 0.22);
          var cotTip = [tx + Math.cos(cotA) * Math.max(0.028, R * 0.65), cotY + H * 0.10, tz + Math.sin(cotA) * Math.max(0.028, R * 0.65)];
          mb.addBranch([tx, cotY, tz], cotTip, 0.0020, 0.0012, 3, tenderCol, 0);
          addSeasonalFoliage(cotTip[0], cotTip[1], cotTip[2], Math.max(0.028, R * 0.48), Math.max(0.016, H * 0.16), Math.max(0.024, R * 0.42), cotA, 0.18, arch.flushColor, arch.flushColor);
          crown.flowerSlots.push({ x: cotTip[0], y: cotTip[1] + 0.02, z: cotTip[2], angle: cotA, branchPt: cotTip, arch: arch });
          crown.fruitSlots.push({ x: cotTip[0], y: cotTip[1] - 0.01, z: cotTip[2], angle: cotA, branchPt: cotTip, arch: arch });
        }
        return ty + H + 0.14;
      }
      // Varied young sapling (21 cm .. 1.14 m, e.g. Manga Palmer at 50 cm): species- & seed-unique branching so neighbors never look cloned!
      var sapSeed2 = hashString01(seedKey + '/sapling');
      var nSapLimbs = 2 + Math.floor(sapSeed2 * 3); // 2, 3, or 4 asymmetric lateral shoots
      var apexSap = [forkPt[0] + leanX * H * (0.10 + sapSeed2 * 0.12), ty + H * (0.84 + sapSeed2 * 0.08), forkPt[2] + leanZ * H * (0.10 + (1 - sapSeed2) * 0.12)];
      mb.addBranch(forkPt, apexSap, trkR * 0.82, Math.max(0.004, trkR * 0.34), 5, arch.barkColor, barkMaterial);
      for (var spB = 0; spB < nSapLimbs; spB++) {
        var spJit = hashString01(seedKey + '/sp/' + spB);
        var spAng = baseRot + spB * 2.399963 + (spJit - 0.5) * 0.55;
        var spY = ty + H * (0.36 + (spB / Math.max(1, nSapLimbs)) * 0.38 + (spJit - 0.5) * 0.06);
        var spReach = R * (0.62 + spJit * 0.32);
        var spTip = [tx + Math.cos(spAng) * spReach, spY + H * (0.07 + spJit * 0.08), tz + Math.sin(spAng) * spReach];
        mb.addBranch([tx, spY - H * 0.04, tz], spTip, Math.max(0.0045, trkR * 0.45), Math.max(0.003, trkR * 0.24), 4, arch.barkColor, barkMaterial);
        addSeasonalFoliage(spTip[0], spTip[1] + H * 0.03, spTip[2], R * (0.48 + spJit * 0.16), H * 0.15, R * (0.44 + (1 - spJit) * 0.14), spAng, 0.12 + (spJit - 0.5) * 0.2, arch.foliageColor, arch.flushColor);
        crown.flowerSlots.push({ x: spTip[0], y: spTip[1] + 0.03, z: spTip[2], angle: spAng, branchPt: spTip, arch: arch });
        crown.fruitSlots.push({ x: spTip[0], y: spTip[1] - 0.02, z: spTip[2], angle: spAng, branchPt: spTip, arch: arch });
      }
      addSeasonalFoliage(apexSap[0], ty + H * 0.90, apexSap[2], R * 0.54, H * 0.15, R * 0.50, baseRot + sapSeed2, 0, arch.flushColor, arch.flushColor);
      return ty + H + 0.20;
    }

    var nLimbs = onto.scaffoldCount;
    if (onto.archetype === 'myrtaceae-mottled') nLimbs = Math.max(nLimbs, 5);
    if (onto.subType === 'emergent-bole' && H >= 8.0) nLimbs = 6;

    var isOpenCenterVase = (onto.archetype === 'prunus-vase' || onto.archetype === 'fig-gnarled-palmate' || onto.archetype === 'cashew-sprawling');
    var hasCentralLeader = arch.centralLeader || (onto.archetype === 'pome-persimmon-leader' || onto.archetype === 'theobroma-jorquette' || onto.subType === 'emergent-bole' || onto.subType === 'spice-pyramid' || onto.subType === 'caneleira-tall');

    var upperFork = [forkPt[0] + leanX * R, forkPt[1] + (H - forkH) * 0.29, forkPt[2] + leanZ * R];
    if (!hasCentralLeader && !isOpenCenterVase) {
      mb.addBranch(forkPt, upperFork, trkR * 0.71, trkR * 0.37, 5, arch.barkColor, barkMaterial);
    }
    if (hasCentralLeader) {
      mb.addBranch(forkPt, [forkPt[0], ty + H * 0.86, forkPt[2]], trkR * 0.80, trkR * 0.25, 4, arch.barkColor, barkMaterial);
    }

    for (var lb = 0; lb < nLimbs; lb++) {
      // Golden-angle spacing keeps existing boughs in place as new ones grow.
      var variation = hashString01(seedKey + '/limb/' + lb);
      var lAng = baseRot + lb * 2.399963 + (variation - 0.5) * 0.32;
      var spreadFactor = 0.72;
      var limbTopFrac = 0.74 + (lb % 2) * 0.10;
      var clRx = R * 0.52, clRy = H * 0.20, clRz = R * 0.48, clPitch = 0;

      if (onto.archetype === 'citrus-upright') {
        spreadFactor = 0.56 + (lb % 2) * 0.14;
        limbTopFrac = 0.68 + (lb % 3) * 0.09;
        clRx = R * 0.48; clRy = H * 0.24; clRz = R * 0.46; clPitch = 0.12;
      } else if (onto.archetype === 'prunus-vase') {
        spreadFactor = 0.82;
        limbTopFrac = 0.72 + (lb % 2) * 0.08;
        clRx = R * 0.52; clRy = H * (onto.subType === 'peach' ? 0.16 : 0.19); clRz = R * 0.48;
        clPitch = onto.subType === 'peach' ? -0.22 : -0.08;
      } else if (onto.archetype === 'fig-gnarled-palmate' || onto.archetype === 'cashew-sprawling') {
        spreadFactor = 0.86;
        limbTopFrac = 0.64 + (lb % 2) * 0.12;
        clRx = R * 0.56; clRy = H * 0.14; clRz = R * 0.56;
      } else if (onto.archetype === 'pinnate-umbrella-forest' || onto.archetype === 'theobroma-jorquette') {
        spreadFactor = 0.80;
        limbTopFrac = lerp(0.58, 0.90, lb / Math.max(1, nLimbs - 1));
        clRx = R * 0.62; clRy = H * 0.11; clRz = R * 0.58;
      } else if (onto.archetype === 'annonaceae-distichous') {
        spreadFactor = 0.78;
        limbTopFrac = 0.56 + (lb / nLimbs) * 0.30;
        clRx = R * 0.56; clRy = H * 0.12; clRz = R * 0.40; clPitch = -0.25;
      } else if (onto.archetype === 'myrtaceae-mottled') {
        spreadFactor = 0.70;
        limbTopFrac = 0.66 + (lb % 3) * 0.09;
        clRx = R * 0.46; clRy = H * 0.18; clRz = R * 0.46;
      } else if (onto.archetype === 'tropical-broad-evergreen') {
        spreadFactor = 0.74;
        limbTopFrac = 0.68 + (lb % 2) * 0.12;
        clRx = R * 0.58; clRy = H * 0.15; clRz = R * 0.56;
      }

      // Fit the outer leaf surface, rather than the end of the wood, to the crown radius.
      var reachScale = branchReach(crown.neighbours, lAng);
      var radialScale = reachScale * lerp(0.87, 1, variation) / (spreadFactor + clRx / R);
      spreadFactor *= radialScale;
      clRx *= radialScale;
      clRz *= radialScale;
      var tier = lb / Math.max(1, nLimbs - 1);
      if (onto.subType === 'flat-umbrella') limbTopFrac = 0.73 + tier * 0.09;
      if (arch.centralLeader || onto.subType === 'emergent-bole') {
        limbTopFrac = lerp(forkRatio + 0.12, 0.86, tier);
        spreadFactor *= 1 - tier * 0.35;
      }
      limbTopFrac = Math.min(1 - clRy / H * 1.12, limbTopFrac + (variation - 0.5) * 0.075);
      var attachment = isOpenCenterVase ? 0 : tier;
      var limbStart = hasCentralLeader
        ? [forkPt[0], lerp(forkPt[1], ty + H * 0.78, tier * 0.75), forkPt[2]]
        : forkPt.map(function (v, k) { return lerp(v, upperFork[k], attachment); });
      var limbEnd = [
        limbStart[0] + Math.cos(lAng) * R * spreadFactor,
        ty + H * limbTopFrac,
        limbStart[2] + Math.sin(lAng) * R * spreadFactor
      ];
      var bend = lAng + (variation - 0.5) * 1.25;
      var joint = [limbStart[0] + Math.cos(bend) * R * spreadFactor * 0.52,
        lerp(limbStart[1], limbEnd[1], isOpenCenterVase ? 0.42 : 0.37 + 0.26 * variation),
        limbStart[2] + Math.sin(bend) * R * spreadFactor * 0.52];
      var elbow = [lerp(limbStart[0], joint[0], 0.41) - Math.sin(lAng) * trkR * 0.57,
        lerp(limbStart[1], joint[1], 0.56), lerp(limbStart[2], joint[2], 0.41) + Math.cos(lAng) * trkR * 0.57];
      mb.addBranch(limbStart, elbow, trkR * 0.45, trkR * 0.34, 4, arch.barkColor, barkMaterial);
      mb.addBranch(elbow, joint, trkR * 0.34, trkR * 0.26, 4, arch.barkColor, barkMaterial);
      if (H > 1.25 && lb < 4) {
        mb.sites.push({ type: 'branch', x: joint[0], y: joint[1] + trkR * 0.26, z: joint[2] });
      }
      mb.addBranch(joint, limbEnd, trkR * 0.26, trkR * 0.13, 3, arch.barkColor, barkMaterial);
      if (onto.archetype === 'fig-gnarled-palmate') {
        if (season.leafFraction > 0) {
          for (var figLeaf = 0; figLeaf < 3; figLeaf++) {
            var figAngle = lAng + figLeaf * 2.1;
            var figCenter = [limbEnd[0] + Math.cos(figAngle) * clRx * 0.55, limbEnd[1] + clRy * 0.25, limbEnd[2] + Math.sin(figAngle) * clRz * 0.55];
            addLobedLeaf(mb, figCenter, Math.min(0.34, R * 0.23) * scale, figAngle, 5, tint(arch.foliageColor));
          }
        }
      } else {
        addSeasonalFoliage(limbEnd[0], limbEnd[1] + clRy * 0.12, limbEnd[2], clRx, clRy, clRz, lAng, clPitch, arch.foliageColor, arch.flushColor);
        // Lateral shoots remain attached through dormancy. Offset tufts break up the silhouette.
        for (var side = -1; side <= 1; side += 2) {
          var sideAngle = lAng + side * (0.72 + variation * 0.36);
          var lateralSpan = R * 0.39 * branchReach(crown.neighbours, sideAngle);
          var lateral = [joint[0] + Math.cos(sideAngle) * lateralSpan,
            limbEnd[1] + clRy * (side * 0.44 - 0.18),
            joint[2] + Math.sin(sideAngle) * lateralSpan];
          mb.addBranch(joint, lateral, trkR * 0.21, trkR * 0.065, 3, arch.barkColor, barkMaterial);
          addSeasonalFoliage(lateral[0], lateral[1], lateral[2], clRx * 0.68, clRy * 0.70, clRz * 0.72,
            sideAngle, clPitch + side * 0.18, arch.foliageColor, arch.flushColor);
          if (side === (lb % 2 ? 1 : -1)) {
            var flOut = Math.min(0.16, R * 0.18);
            crown.flowerSlots.push({
              x: lateral[0] + Math.cos(sideAngle) * flOut,
              y: lateral[1] + 0.02,
              z: lateral[2] + Math.sin(sideAngle) * flOut,
              angle: sideAngle,
              branchPt: lateral,
              arch: arch
            });
          }
          if (flowering && !arch.cauliflorous && side === (lb % 2 ? 1 : -1)) {
            mb.sites.push({ type: 'flower', x: lateral[0], y: lateral[1], z: lateral[2] });
            nature.addBlossom(mb, lateral, sideAngle, Math.min(arch.leafType === 'pitanga' ? 0.048 : 0.085, R * 0.075), arch);
          }
        }
        if (arch.leafletPairs) {
          addCompoundLeaf(mb, limbEnd, lAng, clRx, arch.leafletPairs, arch.flushColor);
        }
      }
      var fDistSlot = spreadFactor + 0.34 * clRx / R;
      var fxSlot = limbStart[0] + Math.cos(lAng + 0.24) * R * fDistSlot;
      var fzSlot = limbStart[2] + Math.sin(lAng + 0.24) * R * fDistSlot;
      var fySlot = limbEnd[1] - clRy * 0.15;
      crown.fruitSlots.push({ x: fxSlot, y: fySlot, z: fzSlot, angle: lAng + 0.24, branchPt: limbEnd, arch: arch });
      if (!arch.cauliflorous && (lb + 0.5) / nLimbs <= onto.fruitingIntensity) {
        // Leave the outer slot available for the photographed specimen.
        var fxJ = lerp(limbEnd[0], fxSlot, 0.55), fzJ = lerp(limbEnd[2], fzSlot, 0.55);
        if (arch.leafletPairs) {
          var podLength = Math.min(arch.leafletPairs > 1 ? 0.40 : 0.24, H * 0.11);
          mb.addBranch(limbEnd, [fxJ, fySlot, fzJ], 0.005, 0.0025, 3, arch.barkColor);
          mb.addBranch([fxJ, fySlot, fzJ], [fxJ + podLength * 0.18, fySlot - podLength, fzJ], 0.014, 0.009, 4, arch.fruitColor);
        } else nature.addOrchardFruit(mb, variety, fxJ, fySlot - 0.064, fzJ, limbEnd, arch);
      }
    }

    if (!isOpenCenterVase) {
      var topRy = (onto.archetype === 'pinnate-umbrella-forest' || onto.archetype === 'tropical-broad-evergreen') ? H * 0.12 : H * 0.22;
      var topRx = (onto.subType === 'pear' || onto.subType === 'spice-pyramid') ? R * 0.44 : R * 0.60;
      var topCenter = [forkPt[0], ty + H - topRy, forkPt[2]];
      if (!hasCentralLeader) mb.addBranch(upperFork, topCenter, trkR * 0.37, trkR * 0.10, 3, arch.barkColor, barkMaterial);
      addSeasonalFoliage(topCenter[0], topCenter[1], topCenter[2], topRx, topRy, topRx, baseRot, 0, arch.foliageColor, arch.flushColor);
    }

    return ty + H + 0.28;
  }

  /**
   * Lub-dub cardiac pulse factor in [1.0 .. 1.90] strictly capped to a 3.0-second window.
   * After elapsedSec >= 3.0 (or when elapsedSec < 0), settles back to 1.0 so pins never beat forever.
   */
  function computeHeartbeatScale(elapsedSec, reducedMotion) {
    var el = Number(elapsedSec);
    if (!Number.isFinite(el) || el < 0 || el >= 3.0) return 1.0;
    if (reducedMotion) return 1.55;
    var envelope = 1.0 - (el / 3.0) * 0.35;
    var phase = el % 1.0; // 3 crisp 1-second beats across 3.0s
    var raw = 0;
    if (phase < 0.14) raw = (phase / 0.14) * 0.70;
    else if (phase < 0.28) raw = 0.70 - ((phase - 0.14) / 0.14) * 0.44;
    else if (phase < 0.42) raw = 0.26 + ((phase - 0.28) / 0.14) * 0.64;
    else if (phase < 0.74) raw = 0.90 * (1.0 - (phase - 0.42) / 0.32);
    return 1.0 + raw * envelope;
  }

  var WALK_HUD_PROXIMITY_DEFAULTS = {
    nearRadiusM: 2.65,
    expandedRadiusM: 5.0,
    detailRadiusM: 1.0,
    maxItems: 4,
    mobileMaxItems: 3
  };

  var STRUCTURE_PROXIMITY_RADII_M = {
    dome: 2.8,
    'tile-dome-wip': 2.4,
    'main-house': 3.8,
    atelie: 3.7,
    'little-house': 3.5,
    'pergolado-bambu': 2.1,
    'bamboo-structure': 2.8,
    'wip-pond': 3.2,
    'half-moon-campfire': 0.85,
    'deposito-madeira': 3.2,
    'house-drainage': 1.0
  };

  /**
   * Compute true physical ground/body proximity (in meters) from the walker to a 3D target,
   * measuring to tree trunks/plaques, organism bodies, or structure thresholds rather than treetops.
   */
  function computeWalkTargetDistanceM(target, walkX, walkGroundY, walkZ) {
    if (!target) return Infinity;
    var wx = Number(walkX) || 0;
    var wy = Number.isFinite(Number(walkGroundY)) ? Number(walkGroundY) : 2.4;
    var wz = Number(walkZ) || 0;
    var horiz = Math.hypot((Number(target.x) || 0) - wx, (Number(target.z) || 0) - wz);

    if (target.type === 'structure') {
      var fpR = STRUCTURE_PROXIMITY_RADII_M[target.id] || 2.0;
      return Math.max(0.15, horiz - fpR * 0.78);
    }
    if (target.type === 'plant') {
      var baseY = Number.isFinite(Number(target.baseY)) ? Number(target.baseY) : wy;
      return Math.hypot(horiz, (baseY - wy) * 0.65);
    }
    var bodyY = Number.isFinite(Number(target.bodyY))
      ? Number(target.bodyY)
      : (Number.isFinite(Number(target.baseY)) ? Number(target.baseY) : wy);
    var floorSep = Math.max(0, Math.abs(bodyY - wy) - 1.75);
    return Math.hypot(horiz, floorSep);
  }

  /**
   * Adaptive nearby-only HUD selector for Walk 3D:
   * - Recognizes objects within `nearRadiusM` (~2.65m, i.e., 2-3m) by default.
   * - Expands to `expandedRadiusM` (5.0m) ONLY when zero visible objects exist within `nearRadiusM`.
   * - Caps visible items to `maxItems` (most important by proximity + screen center) to avoid visual clutter.
   * - Unlocks picture thumbnail & multi-line details ONLY when within `detailRadiusM` (1.0m).
   */
  function selectWalkProximityHudItems(projectedItems, opts) {
    var o = opts || {};
    var proj = Array.isArray(projectedItems) ? projectedItems : [];
    var nearR = Number(o.nearRadiusM) > 0 ? Number(o.nearRadiusM) : WALK_HUD_PROXIMITY_DEFAULTS.nearRadiusM;
    var expandedR = Number(o.expandedRadiusM) > 0 ? Number(o.expandedRadiusM) : WALK_HUD_PROXIMITY_DEFAULTS.expandedRadiusM;
    var detailR = Number(o.detailRadiusM) > 0 ? Number(o.detailRadiusM) : WALK_HUD_PROXIMITY_DEFAULTS.detailRadiusM;
    var maxItems = Number(o.maxItems) > 0
      ? Number(o.maxItems)
      : (o.touchControls ? WALK_HUD_PROXIMITY_DEFAULTS.mobileMaxItems : WALK_HUD_PROXIMITY_DEFAULTS.maxItems);
    var cssW = Math.max(1, Number(o.cssW) || 960);
    var cssH = Math.max(1, Number(o.cssH) || 560);
    var cx = cssW * 0.5, cy = cssH * 0.5;
    var hasWalkPos = Number.isFinite(Number(o.walkX)) && Number.isFinite(Number(o.walkZ));
    var walkGroundY = Number.isFinite(Number(o.walkGroundY)) ? Number(o.walkGroundY) : 2.4;

    var enriched = [];
    var nearCount = 0;
    for (var i = 0; i < proj.length; i++) {
      var it = proj[i];
      if (!it || !it.target) continue;
      var wDist = Number.isFinite(Number(it.walkDistM))
        ? Number(it.walkDistM)
        : (hasWalkPos ? computeWalkTargetDistanceM(it.target, o.walkX, walkGroundY, o.walkZ) : Number(it.dist3d) || 0);
      // Visibility and radius are hard limits, including selected search
      // results. Prefer a subject near the reticle, especially flowers,
      // fruit and active wildlife. A small lead keeps close ties stable.
      if (wDist > expandedR || it.sx < 0 || it.sy < 0 || it.sx > cssW || it.sy > cssH) continue;
      var point = it.body || { x: it.sx, y: it.sy };
      var aim = Math.hypot((point.x - cx) / cx, (point.y - cy) / cy);
      var isInspected = isSamePickTarget(o.inspectedTarget, it.target);
      var isPinned = Boolean(isInspected || it.target.isSelected);
      var interest = it.target.activity ? 0.4 :
        it.target.grupo_id === 'flores' || it.target.grupo_id === 'frutos' ? 0.25 : 0;
      var intent = isSamePickTarget(o.hoveredTarget, it.target) ? 8 :
        isInspected ? 6 : isPinned ? 0.7 : 0;
      var continuity = isSamePickTarget(o.previousTarget, it.target) ? 0.22 : 0;
      if (wDist <= nearR) nearCount++;
      enriched.push({
        item: it,
        target: it.target,
        sx: it.sx,
        sy: it.sy,
        body: it.body,
        ndcZ: it.ndcZ,
        dist3d: it.dist3d,
        walkDistM: wDist,
        isInspected: isInspected,
        isPinned: isPinned,
        score: wDist + 2.3 * aim - interest - intent - continuity
      });
    }

    var expanded = nearCount === 0;
    var activeRadiusM = expanded ? expandedR : nearR;
    var candidates = [];
    for (var c = 0; c < enriched.length; c++) {
      var cand = enriched[c];
      if (cand.walkDistM <= activeRadiusM) {
        candidates.push(cand);
      }
    }

    candidates.sort(function (a, b) { return a.score - b.score; });
    // Keep the fallback quiet. Show only one suggestion while walking
    // through an otherwise empty view, then offer more when stationary.
    var kept = candidates.slice(0, expanded ? 1 : o.walking ? Math.min(2, maxItems) : maxItems);
    var primaryItem = kept.length > 0 ? kept[0] : null;
    var detailItem = (primaryItem && !o.walking && primaryItem.walkDistM <= detailR)
      ? primaryItem
      : null;

    return {
      items: kept,
      nearCount: nearCount,
      activeRadiusM: activeRadiusM,
      detailRadiusM: detailR,
      expanded: expanded,
      primaryItem: primaryItem,
      detailItem: detailItem
    };
  }

  function isSamePickTarget(a, b) {
    if (!a || !b) return false;
    return a.type === b.type && a.id === b.id && (a.pinIndex || 0) === (b.pinIndex || 0);
  }

  function targetPixelDistance(entry, sx, sy) {
    var d = Math.hypot(entry.sx - sx, entry.sy - sy);
    var body = entry.body;
    return body && body.visible ? Math.min(d, Math.hypot(body.x - sx, body.y - sy)) : d;
  }

  /**
   * Find the closest object on the 3D Diorama or First-Person Walk view for `[E]` details inspection.
   */
  function findClosestDioramaTarget(projectedItems, allTargets, opts) {
    var o = opts || {};
    var proj = Array.isArray(projectedItems) ? projectedItems : [];
    if (o.cameraMode === 'walk') {
      var match = selectWalkProximityHudItems(proj, o).primaryItem;
      return match ? match.target : null;
    }
    if (o.hoveredTarget) return o.hoveredTarget;
    var all = Array.isArray(allTargets) ? allTargets : [];
    var cssW = Math.max(1, Number(o.cssW) || 960);
    var cssH = Math.max(1, Number(o.cssH) || 560);
    var cx = cssW * 0.5;
    var cy = cssH * 0.5;

    // Isometric Diorama mode: closest projected point to pointer (if inside canvas), else closest to screen center / focal target
    var refX = (o.pointerLocal && typeof o.pointerLocal.sx === 'number') ? o.pointerLocal.sx : cx;
    var refY = (o.pointerLocal && typeof o.pointerLocal.sy === 'number') ? o.pointerLocal.sy : cy;
    var bestIso = null;
    var bestIsoDist = Infinity;
    for (var j = 0; j < proj.length; j++) {
      var d2 = targetPixelDistance(proj[j], refX, refY);
      // Remote landmarks are navigational context, not an unsolicited
      // inspection prompt. Still support deliberate pointing on the map.
      if (proj[j].walkDistM > WALK_HUD_PROXIMITY_DEFAULTS.expandedRadiusM &&
          (!o.pointerLocal || d2 > 22)) continue;
      if (d2 < bestIsoDist) {
        bestIsoDist = d2;
        bestIso = proj[j].target;
      }
    }
    if (bestIso) return bestIso;

    var tx = Number(o.isoTargetX) || 88.0;
    var tz = Number(o.isoTargetZ) || 22.0;
    for (var k = 0; k < all.length; k++) {
      var td = Math.hypot(all[k].x - tx, all[k].z - tz);
      if (td < bestIsoDist) {
        bestIsoDist = td;
        bestIso = all[k];
      }
    }
    return bestIso;
  }

  function hexToRgb01(hex, fallback) {
    var s = String(hex || '').trim().replace(/^#/, '');
    if (s.length === 3) {
      s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    }
    if (s.length !== 6) return fallback || [0.1, 0.72, 0.5];
    var num = parseInt(s, 16);
    if (!Number.isFinite(num)) return fallback || [0.1, 0.72, 0.5];
    return [
      ((num >> 16) & 255) / 255,
      ((num >> 8) & 255) / 255,
      (num & 255) / 255
    ];
  }

  /**
   * Ray-casting point-in-polygon check in lot meter coordinates (X, Z)
   */
  function isPointInPolygon(x, z, poly) {
    var pts = poly || LOT_POLYGON_METERS;
    var inside = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i][0], zi = pts[i][1];
      var xj = pts[j][0], zj = pts[j][1];
      var intersect = ((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function distToSegmentSq(px, pz, ax, az, bx, bz) {
    var l2 = (bx - ax) * (bx - ax) + (bz - az) * (bz - az);
    if (l2 === 0) return (px - ax) * (px - ax) + (pz - az) * (pz - az);
    var t = ((px - ax) * (bx - ax) + (pz - az) * (bz - az)) / l2;
    t = clamp(t, 0, 1);
    var qx = ax + t * (bx - ax);
    var qz = az + t * (bz - az);
    return (px - qx) * (px - qx) + (pz - qz) * (pz - qz);
  }

  function minDistanceToWalkways(x, z) {
    var minD2 = 1e9;
    for (var p = 0; p < STONE_WALKWAY_POLYLINES.length; p++) {
      var line = STONE_WALKWAY_POLYLINES[p];
      for (var i = 0; i < line.length - 1; i++) {
        var d2 = distToSegmentSq(x, z, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]);
        if (d2 < minD2) minD2 = d2;
      }
    }
    return Math.sqrt(minD2);
  }

  /**
   * Compute calibrated Paraíso hillside terrain elevation Y (meters) at map (X, Z) meters,
   * anchored to https://maps.app.goo.gl/GUNYKqsjnbVaVw4h8 (-26.6648331, -53.6546946, ~439m ASL,
   * rotated +103.4132 deg so +X points NNW down-valley and -X points SSW uphill):
   * - South-West upper ridge (X=6..65m: Apex -> Depósito -> Ateliê -> Fogueira) slopes down toward NE valley.
   * - Front bottom of the 6x6m A-Frame house (X=91.4m, Z=29.8m) sits on the upper 5.40m terrace.
   * - Directly behind the 6x6m cabin, the hillside drops 3.00m down to 2.40m so the walk-out
   *   underground floor (subsolo) of the 6x7m A-Frame (X=92.1m, Z=17.8m) is level with the
   *   Ø 6.0m Geodesic Dome (X=100.15m, Z=18.85m -> 2.40m, exact 3.00m drop from front of house!).
   * - Stepped basalt pond (X=98.1m, Z=10.1m) sits recessed below the north valley terrace.
   */
  /**
   * Compute calibrated Paraíso terrain elevation Y (meters) at rotated map (X, Z) meters:
   * - Level 1 — Shared Lower Valley Plateau (2.40 m):
   *   Ateliê (63.6, 11.2), Fogueira & Meia-Lua (70.0, 13.55), Casinha (79.7, 9.8),
   *   Porão / Subsolo of 6x7m A-Frame (92.1, 17.8), Ø 6.0m Geodesic Dome (100.15, 18.85),
   *   Bambu & Redes (105.0, 10.0), and Depósito (48.7, 15.0) all sit on the 2.40 m valley terrace
   *   (with Lago de Pedra 98.1, 10.1 recessed ~1.20 m below that terrace).
   * - Level 2 — Front of 6x6m House (5.40 m, exact +3.00 m above Porão & Domo):
   *   Smooth hillside S-curve rising in +Z from 2.40 m up to 5.40 m at (91.4, 29.8),
   *   with the Dome-side East path (X >= 95.8m) slightly steeper than the gentler West paths.
   * - Level 3 — Garage & Access Patio (5.90 m, exact +0.50 m higher than front of house):
   *   Smooth driveway rise across Z = 31.2 -> 35.6 m up to 5.90 m across the Garage (Z = 35.4..44.4 m).
   * - Level 4 — Top of the Land: Palmeira-Azul Upper Triangle (8.90 m .. 9.05 m, +3.00 m above Garage!):
   *   Held up by the 3.00 m basalt block retaining wall ((93.4, 41.0) -> (111.9, 44.8)), peaking at
   *   Palmeira-Azul (107.9, 48.5) at the highest point of the lot.
   */
  /**
   * DJI Mini 5 Pro 4K Multi-Flight SfM Bare-Earth Terrain Topology Residual Grid (2026-12-20):
   * Joint per-clip OPENCV bundle adjustment combining morning (0002, 0004) + evening overcast
   * MasterShot & low close-up flights (0027, 0029, 0030): 104 registered 4K cameras, 33,570 3D points
   * (11,672 bare-earth ground points, median |dY|=0.23m across 12 open-sky surveyed benchmarks).
   * Encodes bare-earth elevation residuals in centimeters on a 4.0m grid (X=0..120m, Z=0..60m),
   * anchor-protected (0 cm) over all LiDAR-surveyed pads/walkways/retaining walls while capturing
   * the true West Apex climb, Depósito/Circolozão hillside, Estrada Leste continuous approach,
   * East orchard hollow, and SW ridge (+3.1m).
   */
  var DRONE_DTM_TOPOLOGY = {
    surveyDate: '2026-12-20',
    source: 'DJI Mini 5 Pro 4K Multi-Flight OPENCV SfM Bare-Earth DTM (2026-12-20, 5 flights / 104 cams, 33,570 3D pts, median |dY|=0.23m)',
    xMin: 0,
    xMax: 120,
    zMin: 0,
    zMax: 60,
    stepM: 4,
    cols: 31,
    rows: 16,
    unitScale: 0.01,
    deltaCm: [
      [   0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0], // Z= 0m
      [   5,   14,   25,   37,   58,   77,   80,   73,   68,   68,   73,   58,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0], // Z= 4m
      [  21,   42,   65,   91,  112,  116,  112,  104,  100,   93,   94,   82,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0], // Z= 8m
      [  58,   89,  125,  147,  148,  142,  135,  133,  127,  113,  104,   95,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0], // Z=12m
      [ 116,  151,  202,  220,  200,  187,  181,  179,  158,  134,  119,  113,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0], // Z=16m
      [ 179,  214,  263,  282,  267,  250,  241,  227,  183,  142,  125,  112,   94,   63,    0,    0,    0,    0,    0,    0,   -2,  -10,    0,    0,    0,    0,    0,    0,    0,    0,    0], // Z=20m
      [ 222,  259,  286,  291,  282,  261,  244,  223,  187,  158,  149,  139,  126,  104,   88,   92,    0,    0,    0,   -8,  -15,  -25,    0,    0,    0,    0,    0,    0,    0,    0,    0], // Z=24m
      [ 227,  274,  293,  291,  292,  280,  255,  225,  189,  169,  166,  179,  183,  158,  130,  121,  107,   69,   25,   11,   -2,  -24,    0,    0,    0,  -51,  -49,  -57,    0,    0,    0], // Z=28m
      [ 214,  272,  299,  302,  305,  303,  292,  270,  237,  207,  184,  192,  208,  206,  199,  186,  143,   92,   55,   49,    0,    0,    0,    0,    0,  -13,   -3,  -39,    0,    0,    0], // Z=32m
      [ 199,  253,  296,  307,  309,  309,  308,  302,  289,  267,  236,  224,  232,  244,  255,  256,  222,  155,   85,   27,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0,    0], // Z=36m
      [ 177,  220,  276,  305,  310,  310,  310,  309,  308,  302,  288,  279,  280,  288,  294,  297,  286,  249,  179,   87,   42,   43,    0,    0,    0,    0,    0,    0,    0,    0,    0], // Z=40m
      [ 144,  190,  256,  302,  310,  310,  310,  310,  310,  309,  308,  306,  306,  307,  309,  309,  308,  300,  275,  238,  214,  174,    0,    0,    0,    0,    0,    0,    0,    0,    0], // Z=44m
      [ 124,  178,  250,  301,  309,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  309,  307,  304,  300,  278,    0,    0,    0,    0,    0,    0,    0,    0,    0], // Z=48m
      [ 110,  166,  239,  294,  309,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  306,    0,    0,    0,    0,    0,    0,    0,    0,    0], // Z=52m
      [  89,  145,  219,  281,  307,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,    0,    0,    0,    0,    0,    0,    0,    0,    0], // Z=56m
      [  72,  128,  203,  269,  304,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,  310,    0,    0,    0,    0,    0,    0,    0,    0,    0]  // Z=60m
    ]
  };

  function sampleDroneDtmResidual(xm, zm) {
    var gx = clamp((xm - DRONE_DTM_TOPOLOGY.xMin) / DRONE_DTM_TOPOLOGY.stepM, 0, DRONE_DTM_TOPOLOGY.cols - 1);
    var gz = clamp((zm - DRONE_DTM_TOPOLOGY.zMin) / DRONE_DTM_TOPOLOGY.stepM, 0, DRONE_DTM_TOPOLOGY.rows - 1);
    var x0 = Math.floor(gx);
    var z0 = Math.floor(gz);
    var x1 = Math.min(DRONE_DTM_TOPOLOGY.cols - 1, x0 + 1);
    var z1 = Math.min(DRONE_DTM_TOPOLOGY.rows - 1, z0 + 1);
    var fx = gx - x0;
    var fz = gz - z0;
    var r0 = DRONE_DTM_TOPOLOGY.deltaCm[z0];
    var r1 = DRONE_DTM_TOPOLOGY.deltaCm[z1];
    var top = r0[x0] + (r0[x1] - r0[x0]) * fx;
    var bot = r1[x0] + (r1[x1] - r1[x0]) * fx;
    return (top + (bot - top) * fz) * DRONE_DTM_TOPOLOGY.unitScale;
  }

  /**
   * Extended Surrounding Valley Topology & River / Reservoir Reconstruction (2026-12-21):
   * Gravity-locked 4-DOF DJI Mini 5 Pro high-altitude 360° SfM (59 cams, 31,073 3D pts,
   * 178/230 ortho inliers, 0.527 m median XY error, 0.66 px reprojection error):
   * - River water level Y_river = -3.80 m (6.20 m below the 2.40 m Paraíso lower valley plateau).
   * - Lush ~32 m riparian Atlantic Forest bank sloping down from Limite Oeste (Z=0) to the
   *   South riverbank (Z ≈ -22..-46 m), opening onto a 120..220 m wide ochre-brown river/reservoir
   *   with the iconic green forested Peninsula jutting out on the NE side (X=82..230, Z=-148..-175).
   * - Rolling green pastures, cornfields, and wooded Atlantic Forest ridges rising South across
   *   Estrada Leste (Z=60..175 m -> Y = +10..+34 m) and neighbor Divisa Jair context (X > 119 m).
   */
  var SURROUNDINGS_TOPOLOGY = {
    surveyDate: '2026-12-21',
    source: 'DJI Mini 5 Pro 4K High-Altitude 360° Gravity-Locked SfM (59 cams, 31,073 3D pts, med_err=0.53m)',
    yRiverM: -3.80,
    domainX: [-110, 230],
    domainZ: [-175, 175],
    coreBounds: { minX: 2, maxX: 119, minZ: 0, maxZ: 60 },
    riverShoreSouthZ: function (xm) {
      // Gently curved Paraíso-side riverbank triangulated from S06 ray-casting
      var x = Number(xm) || 0;
      if (x < -40) return lerp(-18.0, -28.0, clamp((x + 110) / 70, 0, 1));
      if (x < 120) return lerp(-28.0, -35.0, smoothstep(-40, 25, x)) + 2.2 * Math.sin((x - 30) * 0.045);
      return lerp(-34.0, -52.0, smoothstep(120, 230, x));
    },
    riverShoreNorthZ: function (xm) {
      // Opposite bank & iconic green forested Peninsula jutting from NE (X=75..230, Z=-148..-175)
      var x = Number(xm) || 0;
      if (x < 68) return -195.0; // Wide western river basin extends smoothly to outer boundary
      var pen = smoothstep(68, 118, x);
      return lerp(-195.0, -148.0, pen) + 5.0 * Math.sin(x * 0.032);
    },
    computeElevation: function (xm, zm) {
      var x = Number(xm) || 0;
      var z = Number(zm) || 0;
      var yRiver = -3.80;
      var cX = clamp(x, 2, 119);
      var cZ = clamp(z, 0, 60);
      var edgeY = computeTerrainElevation(cX, cZ);
      // Inside core lot slab: return exact high-resolution core terrain elevation
      if (x >= 2 && x <= 119 && z >= 0 && z <= 60) return edgeY;

      var y = edgeY;
      // 1) North of Limite Oeste (Z < 0): sloped riparian Atlantic Forest bank -> River (-3.80m) -> NE Peninsula hills
      if (z < 0) {
        var zSouth = SURROUNDINGS_TOPOLOGY.riverShoreSouthZ(x);
        var zNorth = SURROUNDINGS_TOPOLOGY.riverShoreNorthZ(x);
        if (z >= zSouth) {
          var tBank = smoothstep(0, zSouth, z);
          y = lerp(edgeY, yRiver + 0.15, Math.pow(tBank, 0.85));
        } else if (z >= zNorth) {
          // Recessed riverbed cleanly 1.4m below water surface so water sheet never Z-fights
          var shoreBlend = Math.min(smoothstep(zSouth, zSouth - 8, z), smoothstep(zNorth, zNorth + 10, z));
          y = yRiver - 1.45 * shoreBlend;
        } else {
          // Rising green forested Peninsula & opposite hills across the River!
          var penDist = zNorth - z;
          var penRidge = 14.5 * smoothstep(0, 38, penDist) + 4.0 * Math.sin(x * 0.035 + z * 0.02);
          y = yRiver + 0.3 + penRidge;
        }
        // Blend smoothly at West/East outer flanks when x < 2 or x > 119
        var sideDrop = (x < 2) ? (2 - x) * 0.015 : (x > 119 ? (x - 119) * 0.012 : 0);
        if (z >= zSouth) y += Math.sin(x * 0.04) * Math.min(1.5, sideDrop * 3.0);
        return Math.round(y * 100) / 100;
      }

      // 2) South of the lot (Z > 60): rolling green pastures, cornfields & Atlantic Forest ridges (+10..+34m)
      if (z > 60) {
        var dS = z - 60;
        var baseClimb = dS * 0.195;
        var ridgeUndul = 3.2 * Math.sin(x * 0.022 + 0.6) * smoothstep(0, 55, dS) + 2.4 * Math.cos((x - 40) * 0.035 - dS * 0.018) * smoothstep(15, 90, dS);
        var westValleyDip = -3.8 * smoothstep(10, -70, x) * smoothstep(0, 70, dS);
        y = edgeY + baseClimb + ridgeUndul + westValleyDip;
      }

      // 3) West (X < 2) & East Divisa Jair (X > 119) continuous side hillsides
      if (x < 2) {
        var dW = 2 - x;
        var northSlopeW = smoothstep(0, 28, z);
        y += dW * (0.045 * northSlopeW) + 1.8 * Math.sin(dW * 0.05 + z * 0.03) * smoothstep(0, 45, dW);
      } else if (x > 119) {
        var dE = x - 119;
        // Neighbor Jair flat-ish plateau near driveway (X=119..145) then gentle eastern hills
        var platFlat = smoothstep(26, 75, dE);
        y += dE * 0.028 * platFlat + 2.2 * Math.sin(dE * 0.042 - z * 0.025) * platFlat;
      }
      return Math.round(y * 100) / 100;
    }
  };

  function computeTerrainElevation(xm, zm) {
    var x = Number(xm) || 0;
    var z = Number(zm) || 0;

    // 1. Base Smooth Valley-to-Hillside Profile:
    // Northern/western valley floor (low Z, where Ateliê, Fogueira, Casinha, Porão & Domo live) sits flat at 2.40 m,
    // rising smoothly uphill as Z increases toward the South-East road (+Z).
    var eastSteepness = smoothstep(87.2, 95.8, x);
    var zCurveLow = lerp(15.6, 19.2, eastSteepness);
    var zCurveHigh = lerp(30.6, 29.2, eastSteepness);

    // Rise 1: 2.40 m (Valley Floor / Porão / Domo / Casinha / Fogueira / Ateliê) -> 5.40 m (House Front Terrace)
    var toHouseLevel = smoothstep(zCurveLow, zCurveHigh, z);
    var h = lerp(2.40, 5.40, toHouseLevel);

    // Rise 2: +0.50 m from House Front (5.40 m) up to Garage & Access Patio (5.90 m) across Z = 31.4 .. 35.6 m
    var toGarageLevel = smoothstep(31.4, 35.6, z);
    h += 0.50 * toGarageLevel;

    // Subtle natural organic micro-relief ONLY on open orchard slopes away from flat structure pads
    var padCalm =
      smoothstep(18.5, 22.0, z) * (1.0 - smoothstep(27.5, 29.5, z)) * (1.0 - smoothstep(85.0, 90.0, x)) * 0.08;
    h += padCalm * Math.sin(x * 0.11) * Math.cos(z * 0.12);

    // Soft architectural benchmarks ensuring exact surveyed elevations:
    // A. Front of 6x6m House & South Reading Terrace (91.4, 29.8..31.0) -> exact 5.400 m
    var dFrontHouse = Math.hypot((x - 91.4) / 4.6, (z - 30.1) / 2.2);
    if (dFrontHouse < 1.15) {
      h = lerp(h, 5.40, smoothstep(0, 1, (1.15 - dFrontHouse) / 0.7));
    }

    // B. Excavate only the surveyed 6x7m basement footprint. The former 8.5m-wide,
    // 2m-overlong pad cut into both outdoor paths and created a false cross-slope trench.
    // Its abrupt sides are retained by the actual basement walls, not a lawn ramp.
    var hlElev = toHouseLocal(x, z);
    if (Math.abs(hlElev.lx) <= 3.66 && hlElev.lz >= -8.6 && hlElev.lz <= 0.38) {
      var subMaskZ = smoothstep(-8.6, -7.8, hlElev.lz);
      h = lerp(h, 2.40, subMaskZ);
    }
    var dUnderfloor = Math.hypot((x - 92.1) / 3.8, (z - 16.2) / 3.2);
    if (dUnderfloor < 1.15) {
      h = lerp(h, 2.40, smoothstep(0, 1, (1.15 - dUnderfloor) / 0.65));
    }

    // C. Ø 6,0 m Geodesic Dome Terrace (100.15, 18.85, r=3.0m -> flat 2.400m out to r=3.65m so terrain grid never pokes into brick mandala!),
    //    plus Pergolado (105.3, 17.8) & Bambu & Redes (105.0, 10.0) -> shared exact 2.400 m East valley shelf
    var dDomeMeters = Math.hypot(x - 100.15, z - 18.85);
    if (dDomeMeters < 4.9) {
      var domeFlatMix = 1.0 - smoothstep(3.65, 4.9, dDomeMeters);
      h = lerp(h, 2.40, domeFlatMix);
    }
    if (x >= 101.8 && x <= 109.2 && z >= 4.8 && z <= 23.8) {
      var eastDeckBand = smoothstep(101.8, 103.0, x) * (1.0 - smoothstep(20.8, 23.6, z));
      h = lerp(h, 2.40, eastDeckBand);
    }

    // D. Shared 2.400 m Excavated Valley Court for Depósito (48.7, 15.0), Courtyard (54..62, 11..16.5), Ateliê (63.6, 11.2), Fogueira (70.0, 13.55) & Casinha (79.7, 9.8)
    if (z <= 17.2 && x >= 40.0 && x <= 86.0) {
      var valleyBand = 1.0 - smoothstep(15.8, 17.2, z);
      h = lerp(h, 2.40, valleyBand);
    }
    var dDepPad = Math.hypot((x - 48.7) / 6.8, (z - 14.3) / 5.4);
    if (dDepPad < 1.15) {
      h = lerp(h, 2.40, smoothstep(0, 1, (1.15 - dDepPad) / 0.55));
    }

    // D2. Excavated SW Bioconstruction Cut Bank, Dry-Stone Retaining Step (+0.95 m -> 3.35 m), Circolozão Entrance Forecourt, Diagonal Red-Earth Ramp & Rainwater Swale:
    //     - Behind Depósito & across the Ø 5.0m Old-Roof-Tile Dome front wall (X = 41..62.3m), the ground steps sharply from 2.40m up to 3.35m (+0.95m cut/wall)
    //     - Between X = 62.3..64.0m (left of the main dry-stone wall), a diagonal red-earth ramp grades smoothly from 2.40m up to 3.35m!
    //     - Directly in front of Circolozão's 16.25° house-facing entrance (X = 62.0..66.0, Z = 18.4..23.2) and South toward Estrada Leste (Z <= 28.5),
    //       keep the scanned 3.35..3.52 m level forecourt (circolozao_17_48_56) so no artificial hill blocks the doorway!
    if (x >= 40.0 && x <= 68.4 && z >= 15.6 && z <= 29.5) {
      var eastFadeStart = lerp(63.85, 64.55, smoothstep(18.0, 20.4, z));
      var eastFadeEnd = lerp(65.15, 67.75, smoothstep(18.0, 20.8, z));
      var swEastFade = 1.0 - smoothstep(eastFadeStart, eastFadeEnd, x);
      var swWestFade = smoothstep(40.0, 42.5, x);
      var swSouthFade = 1.0 - smoothstep(26.6, 29.4, z);
      var swWeight = swWestFade * swEastFade * swSouthFade;
      // Ramp corridor between X = 62.3 and 64.0 widens the Z transition into a walkable slope;
      // keep cutToeZ at Z = 17.85 (behind the Z = 16.88 dry-stone wall face!) so the 1.8m terrain grid stays 100% flat at 2.40m in front of all 5 stone courses!
      var inRampBand = smoothstep(61.9, 62.6, x) * (1.0 - smoothstep(63.7, 64.4, x));
      var cutToeZ = (x < 57.2) ? lerp(17.45, 17.75, clamp((x - 42.0) / 15.2, 0, 1)) : 17.85;
      var zLowStep = lerp(cutToeZ - 0.15, 16.25, inRampBand);
      var zHighStep = lerp(cutToeZ + 0.55, 18.95, inRampBand);
      var upperShelfTarget = 3.35 + Math.max(0, z - 22.0) * 0.13;
      var cutProfile = lerp(2.40, upperShelfTarget, smoothstep(zLowStep, zHighStep, z));
      h = lerp(h, cutProfile, swWeight);

      // Shallow rainwater drainage rill along the 2.40m toe of the cut bank & dry-stone retaining wall (Z ~ 16.35m, X = 52.0..62.1m)
      if (x >= 51.8 && x <= 62.2 && Math.abs(z - 16.38) < 0.45) {
        var rillMask = (1.0 - Math.abs(z - 16.38) / 0.45) * smoothstep(51.8, 53.0, x) * (1.0 - smoothstep(61.4, 62.2, x));
        h -= 0.06 * rillMask;
      }
    }

    // D3. Scanned 'Banco Redondo de Pedras' & +1.30 m Earth-Filled 'Taipa' Upper Orchard Plateau
    //     (recalibrated 1:1 on Dec-2026 UHD Drone Orthophoto + banco_redondo_de_pedras LiDAR!):
    //     - Circular stone bench toe at r = 4.55 m around (69.85, 13.65) -> Z = 18.20 m at apex!
    if (x >= 63.2 && x <= 80.2 && z >= 14.2 && z <= 31.5) {
      var dxB = x - 69.85, dzB = z - 13.65;
      var rB = Math.hypot(dxB, dzB);
      var aB = Math.atan2(dzB, -dxB);
      if (rB >= 3.0 && rB <= 19.2 && aB >= 0.05 * Math.PI && aB <= 0.96 * Math.PI) {
        var uB = clamp((aB - 0.320 * Math.PI) / (0.525 * Math.PI), 0, 1);
        // Keep the full 2.50 m open space between the Ateliê white gate (65.37, 16.05) and the bench West end clear of the high bench taipa!
        var westRampEdgeX = lerp(67.20, 66.80, smoothstep(17.5, 19.8, z));
        var westMaskB = smoothstep(0.285 * Math.PI, 0.335 * Math.PI, aB) * smoothstep(westRampEdgeX - 0.45, westRampEdgeX + 0.45, x);
        // Grade the +1.30m taipa plateau smoothly down Eastward to the real West curb of Path 4 (X = 78.60 + 0.14*(z-14.0))
        var path4CurbX = 78.10 + 0.14 * clamp(z - 14.0, 0, 10.0);
        var eastWingLimX = 78.20 + 0.14 * clamp(z - 14.0, 0, 10.0);
        var eastMaskB = (1.0 - smoothstep(0.89 * Math.PI, 0.955 * Math.PI, aB)) * (1.0 - smoothstep(eastWingLimX - 0.35, eastWingLimX + 0.35, x));
        var southEntryMaskB = smoothstep(14.35, 15.25, z) * (1.0 - smoothstep(16.2, 19.2, rB));
        var envB = westMaskB * eastMaskB * southEntryMaskB;

        if (envB > 1e-4) {
          var footYB = 2.40 + 0.03 * smoothstep(3.15, 4.50, rB);
          var seatYB = 2.96 + 0.04 * Math.sin(Math.PI * uB);
          var uWing = clamp((x - 74.56) / 3.29, 0, 1);
          var zWingLine = lerp(16.14, 15.35, uWing);
          var eastWingBlend = smoothstep(74.15, 74.85, x);
          var fullCrestYB = lerp(3.76, 3.72, smoothstep(0.15, 0.72, uB)) + 0.04 * Math.sin(Math.PI * uB);
          var westBenchDrop = 1.0 - smoothstep(0.00, 0.22, uB);
          var eastBenchDrop = smoothstep(0.65, 1.00, uB);
          var benchCrestYB = lerp(fullCrestYB, 2.98, Math.max(westBenchDrop, eastBenchDrop));
          var wingCrestYB = lerp(2.96, 2.86, smoothstep(0.0, 0.68, uWing)) - 0.40 * smoothstep(0.68, 1.00, uWing);
          var taipaCrestYB = lerp(benchCrestYB, wingCrestYB, eastWingBlend);

          var rWingEquiv = 5.33 + (z - zWingLine);
          var rEff = lerp(rB, rWingEquiv, eastWingBlend);

          var stairProfY;
          if (rEff <= 4.57 && eastWingBlend < 0.5) {
            stairProfY = footYB;
            h = lerp(h, stairProfY, envB);
          } else if (rEff <= 5.31) {
            var subSeatY = lerp(footYB, seatYB - 0.05, smoothstep(4.58, 4.75, rEff));
            stairProfY = lerp(subSeatY, footYB, eastWingBlend);
            h = lerp(h, stairProfY, envB);
          } else {
            var taipaRise = smoothstep(5.29, 5.49, rEff);
            var climbRate = lerp(0.145, 0.128, smoothstep(0.35, 1.0, uB));
            var dxClimb = (dxB < 0) ? (dxB * 0.38) : dxB;
            var rClimb = Math.hypot(dxClimb, dzB);
            var uphillDist = Math.max(0, rClimb - 5.49);
            var eastRidgeX = 73.60 + 0.08 * clamp(z - 17.0, 0, 9.0);
            var tEastRamp = clamp((x - eastRidgeX) / Math.max(1.5, path4CurbX - eastRidgeX), 0, 1);
            var eastRampFade = 1.0 - lerp(tEastRamp, tEastRamp * tEastRamp * (3.0 - 2.0 * tEastRamp), 0.30);
            var eastRecovery = (fullCrestYB - taipaCrestYB) * smoothstep(0.20, 2.80, uphillDist) * eastRampFade;
            var upperOrchardClimb = Math.min(1.65, uphillDist * climbRate) + eastRecovery;
            var baseLipY = lerp(Math.min(seatYB - 0.04, taipaCrestYB), footYB, eastWingBlend);
            var fullPlateauY = lerp(baseLipY, taipaCrestYB, taipaRise) + upperOrchardClimb;
            var gentleHillY = lerp(h, Math.max(h, fullPlateauY), eastRampFade);
            var wingLowFillY = lerp(footYB, taipaCrestYB, taipaRise);
            var wingZone = eastWingBlend * (1.0 - smoothstep(16.15, 17.50, z));
            stairProfY = lerp(gentleHillY, Math.max(gentleHillY, wingLowFillY), wingZone);
            h = lerp(h, Math.max(h, stairProfY), envB);
          }
        }
      }
    }

    // D3b. 2.50 m Open West Bench Entrance & Small Rampa between Ateliê SW Corner (65.37, 16.05) and Bench West End (67.00, 18.15):
    if (x >= 64.15 && x <= 68.20 && z >= 13.80 && z <= 20.70) {
      var tWR = clamp((z - 16.25) / 2.95, 0, 1);
      var wrCenterX = lerp(66.20, 65.80, tWR);
      var wrHalfW = lerp(1.48, 1.28, tWR);
      var wrLatMask = 1.0 - smoothstep(wrHalfW * 0.88, wrHalfW + 0.34, Math.abs(x - wrCenterX));
      var wrZMask = smoothstep(13.95, 14.85, z) * (1.0 - smoothstep(19.65, 20.55, z));
      var wrWeight = wrLatMask * wrZMask;
      if (wrWeight > 1e-4) {
        var wrRampY = lerp(2.44, 3.35, smoothstep(16.35, 19.15, z));
        h = lerp(h, wrRampY, wrWeight);
      }
    }

    // Level 3.350 m pad directly under the recalibrated WIP Ø 5,04 m Old-Roof-Tile Dome (66.00, 22.55 -> +0.95 m above 2.40 m courtyard!)
    // plus open 3.35 m entrance forecourt along the 28.0° ESE U-scroll portal
    var dTileDomePad = Math.hypot((x - 66.00) / 3.2, (z - 22.55) / 2.95);
    var fcDx = x - 69.20, fcDz = z - 24.25;
    var fcAlong = fcDx * 0.883 + fcDz * 0.469;
    var fcPerp = -fcDx * 0.469 + fcDz * 0.883;
    var dTileForecourt = Math.hypot(fcAlong / 2.15, fcPerp / 1.75);
    var tilePadMetric = Math.min(dTileDomePad, dTileForecourt);
    if (tilePadMetric < 1.15) {
      h = lerp(h, 3.35, smoothstep(0, 1, (1.15 - tilePadMetric) / 0.50));
    }

    // D4. Scanned Upper Grassy Embankment Retained by the 5.34 m 'Taipa de Pedras' Behind the AC Green-Roof Little House (AC_green_roof_14_23_40!)
    //     Keeps the AC Green-Roof House pad (82.85, 31.85) level while stepping smoothly +0.96 m up behind (80.30, 33.05) -> (85.58, 33.88)!
    if (x >= 79.6 && x <= 86.3 && z >= 30.2 && z <= 36.6) {
      var dAcPad = Math.hypot((x - 82.85) / 1.95, (z - 31.65) / 1.75);
      if (dAcPad < 1.12) {
        h = lerp(h, 5.18, smoothstep(0, 1, (1.12 - dAcPad) / 0.45));
      }
      var uTaipa = clamp((x - 80.30) / 5.28, 0, 1);
      var zTaipaLine = lerp(33.05, 33.88, uTaipa);
      if (z > zTaipaLine - 0.05) {
        var taipaStep = smoothstep(zTaipaLine - 0.02, zTaipaLine + 0.85, z);
        var taipaXMask = smoothstep(79.6, 80.4, x) * (1.0 - smoothstep(85.5, 86.3, x)) * (1.0 - smoothstep(35.6, 36.6, z));
        var taipaUpperY = Math.max(h, 6.24 + Math.max(0, z - zTaipaLine - 0.6) * 0.22);
        h = lerp(h, taipaUpperY, taipaStep * taipaXMask);
      }
    }

    // E. LiDAR-Calibrated Deep Garage Courtyard (5.900 m = +0.50 m above 5.40 m House, extending south to Wall_Z = 41.30..47.25 m!)
    //    PLUS the Stone Car Ramp ('rampa de pedras rente ao muro') climbing from X=100.5 (6.04 m) up to X=88.0 (8.60 m, wall=0.30 m) -> Estrada Leste (8.95 m),
    //    AND the Carved Right-Hand Hillside Shelf ('talude escavado' on the right/west of Caminho da Escada where the Bamboo Organ & 9 Cedros-Portugueses sit — IMG_0561.HEIC!)
    var wallProf = computeRetainingWallRampProfile(x);
    var wallZ = wallProf.wallZ;
    if (x >= 87.8 && x <= 112.5 && z >= 35.0 && z <= wallZ + 0.22) {
      var gPad = smoothstep(34.6, 36.2, z) * smoothstep(87.8, 90.0, x);
      h = lerp(h, 5.90, gPad * 0.98);

      // Carved 2-tier bank on the right (west) side of the curved stairs, recessed stair sub-bed following the exact S-curve of Caminho da Escada,
      // and terraced dry-stone SW rockery mound on Ilha/Escada, normalized cleanly so zero seam spike ever forms!
      if (x >= 88.0 && x <= 99.4 && z >= 35.35 && z <= wallProf.rampNorthZ + 0.40) {
        var xCurvW = (z < 37.35)
          ? lerp(94.68, 95.22, clamp((z - 35.76) / 1.59, 0, 1))
          : lerp(95.22, 94.14, clamp((z - 37.35) / 1.88, 0, 1));
        var xCurvE = (z < 37.48)
          ? lerp(96.26, 96.80, clamp((z - 35.76) / 1.72, 0, 1))
          : lerp(96.80, 95.82, clamp((z - 37.48) / 2.16, 0, 1));

        var eastGarageFade = 1.0 - smoothstep(98.35, 99.45, x);
        var splitW = smoothstep(xCurvW - 0.42, xCurvW - 0.04, x);
        var splitE = smoothstep(xCurvE + 0.04, xCurvE + 0.42, x);
        var westBankMix = 1.0 - splitW;
        var stairChannelMix = splitW * (1.0 - splitE);
        var islandRockMix = splitE * eastGarageFade;

        // 1) Right-of-stairs carved embankment (IMG_0561.HEIC): steep red-earth cut behind lounge chairs -> carved bamboo-organ bench (~6.58 m) -> upper Cedro-Português bank!
        var uWest = clamp((x - 88.0) / 6.3, 0, 1);
        var zCutToe = lerp(35.38, 36.05, uWest);
        var zBenchFront = zCutToe + 0.62;
        var zBenchBack = Math.min(wallProf.rampNorthZ - 0.52, zCutToe + 1.68);
        var yBench = lerp(7.05, 6.56, uWest);
        var yCarvedWest = 5.86;
        if (z > zCutToe) {
          var cutRise = smoothstep(zCutToe, zBenchFront, z);
          var benchSlope = smoothstep(zBenchFront, zBenchBack, z) * 0.14;
          var upperCedroRise = smoothstep(zBenchBack, wallProf.rampNorthZ + 0.18, z);
          var yMid = lerp(5.86, yBench, cutRise) + benchSlope;
          yCarvedWest = lerp(yMid, wallProf.rampY - 0.14, upperCedroRise);
        }

        // 2) Recessed sub-bed directly under Caminho da Escada (stays ~0.24 m below every stone tread so terrain never pokes through steps or cheeks!)
        var uStairBed = smoothstep(36.05, wallProf.rampNorthZ + 0.10, z);
        var yStairBed = lerp(5.76, wallProf.rampY - 0.26, uStairBed);

        // 3) Raised Ilha/Escada SW rockery slope alongside the climbing stairs (keeps Mirra & Jenipapo naturally rooted beside the upper steps!)
        var uIslandRise = smoothstep(36.15, wallProf.rampNorthZ - 0.05, z);
        var yIslandSub = lerp(5.90, Math.min(wallProf.rampY - 0.18, 6.82), uIslandRise);

        var weightSum = westBankMix + stairChannelMix + islandRockMix;
        if (weightSum > 1e-4) {
          var bankTargetY = (yCarvedWest * westBankMix + yStairBed * stairChannelMix + yIslandSub * islandRockMix) / weightSum;
          h = lerp(h, bankTargetY, clamp(weightSum, 0, 1) * smoothstep(35.35, 35.90, z));
        }
      }

      if (x >= 88.0 && z >= wallProf.rampNorthZ + 0.24) {
        var inRampBlend = smoothstep(wallProf.rampNorthZ + 0.24, wallProf.rampNorthZ + 1.05, z);
        h = lerp(h, wallProf.rampY - 0.03, inRampBlend);
      }
    }

    // E2. Embankment climbing alongside the Western Cedro-Português trees & Street Flare into Estrada Leste (X = 66.0 .. 90.5)!
    if (x >= 66.0 && x < 90.5 && z >= 29.0) {
      var roadHillBlend = smoothstep(66.0, 84.5, x);
      var cedroBankBlend = smoothstep(81.5, 84.5, x) * (1.0 - smoothstep(89.2, 90.4, x));
      var zCedroBankStart = lerp(33.2, 36.4, clamp((x - 84.0) / 5.5, 0, 1));
      var zCedroRoadTop = lerp(35.8, 38.8, clamp((x - 84.0) / 5.5, 0, 1));
      var bankRise = smoothstep(zCedroBankStart, zCedroRoadTop, z);
      var zLimiteApprox = 31.0 + Math.max(0, x - 74.2) * 0.56;
      var inRoadSouth = smoothstep(zLimiteApprox - 0.4, zLimiteApprox + 1.4, z);
      var targetWestY = Math.min(8.95, wallProf.rampY);
      var cedroMask = Math.max(bankRise * cedroBankBlend, inRoadSouth * roadHillBlend);
      if (cedroMask > 0.001) {
        h = lerp(h, targetWestY - 0.02, cedroMask);
      }
    }

    // F. Recessed D-Shaped Stepped Basalt Pond basin (94.8..102.7, 5.8..14.1) -> recessed 1.20 m below the 2.40 m valley floor
    //    (keeps X <= 94.6 flat at 2.40 m for the West cobblestone promenade & keeps X >= 103.0 flat at 2.40 m for Bambu & Redes!)
    if (x >= 94.8 && x <= 102.7 && z >= 5.8 && z <= 14.1) {
      var px = Math.min(x - 94.8, 102.7 - x) / 3.4;
      var pz = Math.min(z - 5.8, 14.1 - z) / 4.15;
      var edgeFactor = clamp(Math.min(px, pz) * 2.2, 0, 1);
      var stepped = Math.floor(edgeFactor * 3.2) / 3.0;
      h -= 1.20 * clamp(stepped * 0.7 + edgeFactor * 0.3, 0, 1);
      var wellDistance = Math.hypot(x - 97.45, z - 11.45);
      if (wellDistance < 0.84) {
        var bore = 1 - smoothstep(0.76, 0.84, wellDistance);
        h = lerp(h, Math.min(h, 1.08), bore);
      }
    }

    // G. Upper Palmeira-Azul Triangle & +3.00 m Municipal Street ('a rua fica 3m mais alto' -> 8.85..8.95 m, peaking ~9.05 m at Palmeira-Azul 107.9, 48.5)
    if (z > wallZ + 0.18 && x >= 88.5) {
      var triEastBlend = smoothstep(88.5, 91.5, x);
      var wallStep = smoothstep(wallZ + 0.18, wallZ + 1.30, z);
      var palmDist = Math.hypot((x - 107.9) / 7.5, (z - 48.5) / 6.5);
      var palmCrown = Math.max(0, 1.0 - palmDist) * 0.17;
      var targetUpperY = lerp(8.90, 8.87, clamp((x - 88.0) / 24.1, 0, 1)) + palmCrown;
      h = lerp(h, targetUpperY, wallStep * triEastBlend);
    }

    // H. DJI Mini 5 Pro 2026-12-20 Bare-Earth SfM DTM Residual Topology (anchor-protected on surveyed pads)
    h += sampleDroneDtmResidual(x, z);

    return Math.round(h * 1000) / 1000;
  }

  /**
   * NOAA fractional-year approximation, local civil time UTC−3 in Paraíso.
   * https://gml.noaa.gov/grad/solcalc/solareqns.PDF
   * Geometric altitude/azimuth; sunrise/set use the standard −0.833° horizon.
   * North-up source imagery is rotated by the same angle as lote-manager.js.
   */
  function computeSunState(hourDecimal, dateString) {
    var inputHour = Number(hourDecimal);
    var hr = clamp(Number.isFinite(inputHour) ? inputHour : 15.5, 0, 24);
    var date = /^\d{4}-\d{2}-\d{2}$/.test(String(dateString || ''))
      ? new Date(dateString + 'T12:00:00Z') : new Date('2026-12-21T12:00:00Z');
    if (!Number.isFinite(date.getTime()) || (dateString && date.toISOString().slice(0, 10) !== dateString)) date = new Date('2026-12-21T12:00:00Z');
    var year = date.getUTCFullYear();
    var day = Math.floor((date.getTime() - Date.UTC(year, 0, 1)) / 86400000) + 1;
    var daysInYear = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000;
    var gamma = 2 * Math.PI / daysInYear * (day - 1);
    var eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
      - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
    var decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
      - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma)
      - 0.002697 * Math.cos(3 * gamma) + 0.001480 * Math.sin(3 * gamma);
    var rad = Math.PI / 180;
    var lat = PARAISO_GEO_PIN.lat * rad;
    var offsetMinutes = eqtime + 4 * PARAISO_GEO_PIN.lon - 60 * (-3);
    var ha = (hr * 60 + offsetMinutes) / 4 * rad - Math.PI;
    var east = -Math.cos(decl) * Math.sin(ha);
    var north = Math.cos(lat) * Math.sin(decl) - Math.sin(lat) * Math.cos(decl) * Math.cos(ha);
    var up = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(ha);
    var elevationDeg = Math.asin(clamp(up, -1, 1)) / rad;
    var azimuthDeg = (Math.atan2(east, north) / rad + 360) % 360;
    var rotation = PARAISO_GEO_PIN.mapRotationDeg * rad;
    var dir = [north * Math.sin(rotation) + east * Math.cos(rotation), up,
      -north * Math.cos(rotation) + east * Math.sin(rotation)];
    var noon = (720 - offsetMinutes) / 60;
    var horizonCos = (Math.sin(-0.833 * rad) - Math.sin(lat) * Math.sin(decl)) / (Math.cos(lat) * Math.cos(decl));
    var halfDayHours = Math.acos(clamp(horizonCos, -1, 1)) / rad / 15;
    var nightBlend = 1 - smoothstep(-6, 3, elevationDeg);
    var goldenBlend = Math.exp(-Math.pow((elevationDeg - 3.5) / 8.5, 2));
    var sunsetPeak = Math.exp(-Math.pow((elevationDeg - 0.0) / 3.8, 2));
    var afterglowBlend = Math.exp(-Math.pow((elevationDeg + 3.2) / 3.2, 2));
    var twilightGlow = clamp(Math.max(goldenBlend * 0.85, sunsetPeak, afterglowBlend * 0.92), 0, 1);
    var daylight = smoothstep(-0.833, 3, elevationDeg);
    var deepNight = 1 - smoothstep(-9.5, -2.5, elevationDeg);
    var lerp3 = function (a, b, t) {
      return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    };

    // Sky palette sampled from Paraíso drone sunset photographs (2026-12-23):
    // Golden hour (+3.5°): periwinkle zenith #9481bb, dusty rose mid #c89996, apricot horizon #dba381, gold core #ffd791
    // Sunset peak (0°): plum zenith #8d6593, coral-vermilion mid #f36448, tangerine horizon #fd6a21, molten amber #ff9820
    // Civil afterglow (-3.2°): lavender-plum zenith #634b74, rose-magenta mid #d4798f, coral-pink horizon #e594a2
    var skyZenith = lerp3([0.16, 0.40, 0.68], [0.58, 0.51, 0.73], goldenBlend * 0.88);
    skyZenith = lerp3(skyZenith, [0.52, 0.36, 0.56], sunsetPeak * 0.82);
    skyZenith = lerp3(skyZenith, [0.34, 0.25, 0.44], afterglowBlend * 0.76);
    skyZenith = lerp3(skyZenith, [0.015, 0.025, 0.065], deepNight * (1 - afterglowBlend * 0.55));

    var skyMid = lerp3([0.36, 0.57, 0.80], [0.78, 0.60, 0.59], goldenBlend * 0.90);
    skyMid = lerp3(skyMid, [0.95, 0.39, 0.28], sunsetPeak * 0.86);
    skyMid = lerp3(skyMid, [0.83, 0.47, 0.56], afterglowBlend * 0.84);
    skyMid = lerp3(skyMid, [0.022, 0.036, 0.088], deepNight * (1 - afterglowBlend * 0.42));

    var skyHorizon = lerp3([0.54, 0.74, 0.88], [0.86, 0.64, 0.51], goldenBlend * 0.92);
    skyHorizon = lerp3(skyHorizon, [0.99, 0.42, 0.13], sunsetPeak * 0.90);
    skyHorizon = lerp3(skyHorizon, [0.90, 0.50, 0.52], afterglowBlend * 0.80);
    skyHorizon = lerp3(skyHorizon, [0.032, 0.052, 0.118], deepNight * (1 - afterglowBlend * 0.36));

    var sunGlowColor = lerp3([1.0, 0.88, 0.62], [1.0, 0.84, 0.57], goldenBlend);
    sunGlowColor = lerp3(sunGlowColor, [1.0, 0.60, 0.13], sunsetPeak);
    sunGlowColor = lerp3(sunGlowColor, [0.95, 0.50, 0.54], afterglowBlend * 0.72);

    var skyBg = lerp3(skyZenith, skyMid, twilightGlow * 0.32);
    return {
      hour: hr, date: date.toISOString().slice(0, 10), timezone: -3,
      elevationDeg: elevationDeg, azimuthDeg: azimuthDeg, declinationDeg: decl / rad,
      solarNoonHour: noon, sunriseHour: noon - halfDayHours, sunsetHour: noon + halfDayHours,
      dayLengthHours: halfDayHours * 2,
      isNight: elevationDeg < -0.833, nightBlend: nightBlend, goldenBlend: goldenBlend,
      sunsetPeak: sunsetPeak, afterglowBlend: afterglowBlend, twilightGlow: twilightGlow,
      dir: dir,
      skyBg: skyBg,
      skyZenith: skyZenith,
      skyMid: skyMid,
      skyHorizon: skyHorizon,
      sunGlowColor: sunGlowColor,
      sunColor: [
        daylight,
        daylight * clamp(1 - goldenBlend * 0.26 - sunsetPeak * 0.18, 0.38, 1),
        daylight * clamp(0.91 - goldenBlend * 0.42 - sunsetPeak * 0.28, 0.18, 1)
      ]
    };
  }

  // --- Minimal 4x4 Column-Major Matrix Helpers ---
  function mat4Identity() {
    return new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1
    ]);
  }

  function mat4Multiply(a, b) {
    var out = new Float32Array(16);
    for (var col = 0; col < 4; col++) {
      var b0 = b[col * 4], b1 = b[col * 4 + 1], b2 = b[col * 4 + 2], b3 = b[col * 4 + 3];
      out[col * 4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
      out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
      out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
  }

  function mat4Perspective(fovRad, aspect, near, far) {
    var f = 1.0 / Math.tan(fovRad / 2);
    var nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, (2 * far * near) * nf, 0
    ]);
  }

  function mat4Ortho(left, right, bottom, top, near, far) {
    var lr = 1 / (left - right);
    var bt = 1 / (bottom - top);
    var nf = 1 / (near - far);
    return new Float32Array([
      -2 * lr, 0, 0, 0,
      0, -2 * bt, 0, 0,
      0, 0, 2 * nf, 0,
      (left + right) * lr, (top + bottom) * bt, (far + near) * nf, 1
    ]);
  }

  function mat4LookAt(eye, target, up) {
    var zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    var zLen = Math.hypot(zx, zy, zz) || 1;
    zx /= zLen; zy /= zLen; zz /= zLen;

    var xx = up[1] * zz - up[2] * zy;
    var xy = up[2] * zx - up[0] * zz;
    var xz = up[0] * zy - up[1] * zx;
    var xLen = Math.hypot(xx, xy, xz) || 1;
    xx /= xLen; xy /= xLen; xz /= xLen;

    var yx = zy * xz - zz * xy;
    var yy = zz * xx - zx * xz;
    var yz = zx * xy - zy * xx;

    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1
    ]);
  }

  function mat4Invert(m) {
    var out = new Float32Array(16);
    var m00 = m[0], m01 = m[1], m02 = m[2], m03 = m[3];
    var m10 = m[4], m11 = m[5], m12 = m[6], m13 = m[7];
    var m20 = m[8], m21 = m[9], m22 = m[10], m23 = m[11];
    var m30 = m[12], m31 = m[13], m32 = m[14], m33 = m[15];
    var b00 = m00 * m11 - m01 * m10, b01 = m00 * m12 - m02 * m10;
    var b02 = m00 * m13 - m03 * m10, b03 = m01 * m12 - m02 * m11;
    var b04 = m01 * m13 - m03 * m11, b05 = m02 * m13 - m03 * m12;
    var b06 = m20 * m31 - m21 * m30, b07 = m20 * m32 - m22 * m30;
    var b08 = m20 * m33 - m23 * m30, b09 = m21 * m32 - m22 * m31;
    var b10 = m21 * m33 - m23 * m31, b11 = m22 * m33 - m23 * m32;
    var det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det || Math.abs(det) < 1e-12) return null;
    det = 1.0 / det;
    out[0] = (m11 * b11 - m12 * b10 + m13 * b09) * det;
    out[1] = (m02 * b10 - m01 * b11 - m03 * b09) * det;
    out[2] = (m31 * b05 - m32 * b04 + m33 * b03) * det;
    out[3] = (m22 * b04 - m21 * b05 - m23 * b03) * det;
    out[4] = (m12 * b08 - m10 * b11 - m13 * b07) * det;
    out[5] = (m00 * b11 - m02 * b08 + m03 * b07) * det;
    out[6] = (m32 * b02 - m30 * b05 - m33 * b01) * det;
    out[7] = (m20 * b05 - m22 * b02 + m23 * b01) * det;
    out[8] = (m10 * b10 - m11 * b08 + m13 * b06) * det;
    out[9] = (m01 * b08 - m00 * b10 - m03 * b06) * det;
    out[10] = (m30 * b04 - m31 * b02 + m33 * b00) * det;
    out[11] = (m21 * b02 - m20 * b04 - m23 * b00) * det;
    out[12] = (m11 * b07 - m10 * b09 - m12 * b06) * det;
    out[13] = (m00 * b09 - m01 * b07 + m02 * b06) * det;
    out[14] = (m31 * b01 - m30 * b03 - m32 * b00) * det;
    out[15] = (m20 * b03 - m21 * b01 + m22 * b00) * det;
    return out;
  }

  function unprojectScreenToGround(viewProj, ndcX, ndcY, seedY) {
    var inv = mat4Invert(viewProj);
    if (!inv) return null;
    function unproj(zNdc) {
      var x = inv[0] * ndcX + inv[4] * ndcY + inv[8] * zNdc + inv[12];
      var y = inv[1] * ndcX + inv[5] * ndcY + inv[9] * zNdc + inv[13];
      var z = inv[2] * ndcX + inv[6] * ndcY + inv[10] * zNdc + inv[14];
      var w = inv[3] * ndcX + inv[7] * ndcY + inv[11] * zNdc + inv[15];
      if (!Number.isFinite(w) || Math.abs(w) < 1e-8) return null;
      return [x / w, y / w, z / w];
    }
    var nearPt = unproj(-1);
    var farPt = unproj(1);
    if (!nearPt || !farPt) return null;
    var dx = farPt[0] - nearPt[0], dy = farPt[1] - nearPt[1], dz = farPt[2] - nearPt[2];
    if (Math.abs(dy) < 1e-5) return null;
    var targetY = Number.isFinite(Number(seedY)) ? Number(seedY) : 2.6;
    var t = (targetY - nearPt[1]) / dy;
    if (!Number.isFinite(t) || t < 0) return null;
    var gx = clamp(nearPt[0] + dx * t, 2, 118);
    var gz = clamp(nearPt[2] + dz * t, 0, 58);
    // 5 fixed-point refinements converge cleanly onto sloped Paraíso terrain
    for (var it = 0; it < 5; it++) {
      var terrY = computeTerrainElevation(gx, gz);
      var nt = (terrY - nearPt[1]) / dy;
      if (!Number.isFinite(nt) || nt < 0) break;
      gx = clamp(nearPt[0] + dx * nt, 2, 118);
      gz = clamp(nearPt[2] + dz * nt, 0, 58);
    }
    return {
      x: Math.round(gx * 10) / 10,
      y: computeTerrainElevation(gx, gz),
      z: Math.round(gz * 10) / 10
    };
  }

  function projectWorldToScreen(viewProj, wx, wy, wz, viewportW, viewportH) {
    var x = viewProj[0] * wx + viewProj[4] * wy + viewProj[8]  * wz + viewProj[12];
    var y = viewProj[1] * wx + viewProj[5] * wy + viewProj[9]  * wz + viewProj[13];
    var z = viewProj[2] * wx + viewProj[6] * wy + viewProj[10] * wz + viewProj[14];
    var w = viewProj[3] * wx + viewProj[7] * wy + viewProj[11] * wz + viewProj[15];
    if (w <= 0.001) {
      return { visible: false, x: -9999, y: -9999, ndcZ: 2 };
    }
    var ndcX = x / w;
    var ndcY = y / w;
    var ndcZ = z / w;
    var visible = ndcX >= -1.15 && ndcX <= 1.15 && ndcY >= -1.15 && ndcY <= 1.15 && ndcZ >= -1.05 && ndcZ <= 1.05;
    return {
      visible: visible,
      x: (ndcX * 0.5 + 0.5) * viewportW,
      y: (1.0 - (ndcY * 0.5 + 0.5)) * viewportH,
      ndcZ: ndcZ,
      w: w
    };
  }

  // --- Geometry Builder Buffer (Triangles + Architectural Ink Lines) ---
  function createMeshBuilder() {
    // Fixed-size Float32 pages avoid repeated growth of a multi-million
    // element JS array while the old GPU world is still on screen.
    var pages = [], page, offset = 0;
    var triData = {
      length: 0,
      copyInto: function (buffer, start) {
        for (var i = 0; i < pages.length; i++) {
          var slice = i === pages.length - 1 ? pages[i].subarray(0, offset) : pages[i];
          buffer.set(slice, start);
          start += slice.length;
        }
      }
    };
    var lineData = []; // stride 7: x,y,z, r,g,b,a

    function pushVert(p, n, col, matFlag) {
      if (!page || offset === page.length) {
        page = new Float32Array(11 * 16384);
        pages.push(page);
        offset = 0;
      }
      page[offset++] = p[0]; page[offset++] = p[1]; page[offset++] = p[2];
      page[offset++] = n[0]; page[offset++] = n[1]; page[offset++] = n[2];
      page[offset++] = col[0]; page[offset++] = col[1]; page[offset++] = col[2];
      page[offset++] = col[3] !== undefined ? col[3] : 1;
      page[offset++] = matFlag || 0;
      triData.length += 11;
    }

    function computeNormal(a, b, c) {
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      var vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      var nx = uy * vz - uz * vy;
      var ny = uz * vx - ux * vz;
      var nz = ux * vy - uy * vx;
      var len = Math.hypot(nx, ny, nz) || 1;
      return [nx / len, ny / len, nz / len];
    }

    function addTri(a, b, c, col, matFlag, customNormal, normalB, normalC) {
      var n = customNormal || computeNormal(a, b, c);
      pushVert(a, n, col, matFlag);
      pushVert(b, normalB || n, col, matFlag);
      pushVert(c, normalC || n, col, matFlag);
    }

    function addQuad(a, b, c, d, col, matFlag, customNormal) {
      var n = customNormal || computeNormal(a, b, c);
      addTri(a, b, c, col, matFlag, n);
      addTri(a, c, d, col, matFlag, n);
    }

    // Foliage and wing vertices reuse the color slot for atlas UV and two
    // material parameters. Keep the 11-float world buffer and one draw call.
    function addNatureQuad(a, b, c, d, tileX, tileY, grid, light, detail, wing) {
      var material = wing ? 7 : 4;
      var normal = computeNormal(a, b, c);
      var inset = 1 / 1024;
      var u = tileX / grid + inset, v = tileY / grid + inset;
      var right = (tileX + 1) / grid - inset, bottom = (tileY + 1) / grid - inset;
      var root = wing ? 0 : detail;
      var ca = [u, bottom, light, root], cb = [right, bottom, light, detail];
      var cc = [right, v, light, detail], cd = [u, v, light, root];
      pushVert(a, normal, ca, material); pushVert(b, normal, cb, material); pushVert(c, normal, cc, material);
      pushVert(a, normal, ca, material); pushVert(c, normal, cc, material); pushVert(d, normal, cd, material);
    }

    function addLine(a, b, col) {
      var alpha = col[3] !== undefined ? col[3] : 0.65;
      lineData.push(
        a[0], a[1], a[2], col[0], col[1], col[2], alpha,
        b[0], b[1], b[2], col[0], col[1], col[2], alpha
      );
    }

    function addBox(cx, yBase, cz, sx, sy, sz, rotY, col, matFlag, outlineCol) {
      var hx = sx * 0.5, hz = sz * 0.5;
      var cosR = Math.cos(rotY || 0), sinR = Math.sin(rotY || 0);
      function pt(lx, ly, lz) {
        return [
          cx + lx * cosR - lz * sinR,
          yBase + ly,
          cz + lx * sinR + lz * cosR
        ];
      }
      var b0 = pt(-hx, 0, -hz), b1 = pt(hx, 0, -hz), b2 = pt(hx, 0, hz), b3 = pt(-hx, 0, hz);
      var t0 = pt(-hx, sy, -hz), t1 = pt(hx, sy, -hz), t2 = pt(hx, sy, hz), t3 = pt(-hx, sy, hz);

      addQuad(t0, t3, t2, t1, col, matFlag); // top
      addQuad(b0, b1, t1, t0, col, matFlag); // north
      addQuad(b1, b2, t2, t1, col, matFlag); // east
      addQuad(b2, b3, t3, t2, col, matFlag); // south
      addQuad(b3, b0, t0, t3, col, matFlag); // west

      if (outlineCol) {
        addLine(t0, t1, outlineCol); addLine(t1, t2, outlineCol);
        addLine(t2, t3, outlineCol); addLine(t3, t0, outlineCol);
        addLine(b0, t0, outlineCol); addLine(b1, t1, outlineCol);
        addLine(b2, t2, outlineCol); addLine(b3, t3, outlineCol);
      }
    }

    function addCylinder(cx, yBase, cz, rBot, rTop, height, segs, col, matFlag) {
      var nSeg = segs || 8;
      // Unlit selection discs store their pivot in the unused normal slot.
      var pivot = matFlag === 9 || matFlag === 10 ? [cx, yBase, cz] : null;
      for (var i = 0; i < nSeg; i++) {
        var a0 = (i / nSeg) * Math.PI * 2;
        var a1 = ((i + 1) / nSeg) * Math.PI * 2;
        var c0 = Math.cos(a0), s0 = Math.sin(a0);
        var c1 = Math.cos(a1), s1 = Math.sin(a1);
        var p00 = [cx + c0 * rBot, yBase, cz + s0 * rBot];
        var p10 = [cx + c1 * rBot, yBase, cz + s1 * rBot];
        var p11 = [cx + c1 * rTop, yBase + height, cz + s1 * rTop];
        var p01 = [cx + c0 * rTop, yBase + height, cz + s0 * rTop];
        addQuad(p00, p01, p11, p10, col, matFlag, pivot);
        if (rTop > 0.02) {
          addTri([cx, yBase + height, cz], p01, p11, col, matFlag, pivot || [0, 1, 0]);
        }
      }
    }

    // Smooth ellipsoid with outward normals. Skip the degenerate polar faces.
    // Pass hiRes=true for close-up indoor/specimen fruits (6x12 smooth rings) while keeping orchard canopy copies within the 1,000-triangle per-tree budget.
    function addOrganicOval(cx, cy, cz, rx, ry, rz, col, material, hiRes) {
      var nLat = hiRes ? 6 : 4;
      var nLon = hiRes ? 12 : 6;
      function vertex(t, phi) {
        var dx = Math.sin(t) * Math.cos(phi), dy = Math.cos(t), dz = Math.sin(t) * Math.sin(phi);
        var len = Math.hypot(dx / rx, dy / ry, dz / rz) || 1;
        return [[cx + dx * rx, cy + dy * ry, cz + dz * rz], [dx / rx / len, dy / ry / len, dz / rz / len]];
      }
      function emit(v) { pushVert(v[0], v[1], col, material || 0); }
      var last = [];
      for (var i = 0; i <= nLat; i++) {
        var row = [];
        for (var j = 0; j <= nLon; j++) {
          row.push(vertex(i * Math.PI / nLat, j * 2 * Math.PI / nLon));
          if (!i || !j) continue;
          if (i < nLat) { emit(last[j - 1]); emit(row[j]); emit(row[j - 1]); }
          if (i > 1) { emit(last[j - 1]); emit(last[j]); emit(row[j]); }
        }
        last = row;
      }
    }

    function addLowPolySphere(cx, cy, cz, rx, ry, rz, latSegs, lonSegs, col, matFlag) {
      var nLat = latSegs || 5;
      var nLon = lonSegs || 8;
      for (var i = 0; i < nLat; i++) {
        var th0 = (i / nLat) * Math.PI;
        var th1 = ((i + 1) / nLat) * Math.PI;
        for (var j = 0; j < nLon; j++) {
          var ph0 = (j / nLon) * Math.PI * 2;
          var ph1 = ((j + 1) / nLon) * Math.PI * 2;
          function sp(th, ph) {
            return [
              cx + Math.sin(th) * Math.cos(ph) * rx,
              cy + Math.cos(th) * ry,
              cz + Math.sin(th) * Math.sin(ph) * rz
            ];
          }
          var v00 = sp(th0, ph0), v10 = sp(th1, ph0), v11 = sp(th1, ph1), v01 = sp(th0, ph1);
          addQuad(v00, v01, v11, v10, col, matFlag);
        }
      }
    }

    var deferredShadowTris = [];

    // Flat projected ground shadow disc (matFlag = 3 -> darkened ground shadow, subdivided into 3 terrain-hugging rings & flushed after opaque geometry so stretched low-sun shadows never occlude patios/pavements in the depth buffer!)
    function addGroundShadowDisc(cx, cz, radius, sunDir, crown, density) {
      if (sunDir[1] <= 0.015) return;
      // A cheap canopy footprint: low winter sun stretches the shadow away from the light.
      var horizontal = Math.hypot(sunDir[0], sunDir[2]) || 1;
      var awayX = -sunDir[0] / horizontal, awayZ = -sunDir[2] / horizontal;
      var cast = Math.min(radius * 5, radius * horizontal / Math.max(0.12, sunDir[1]));
      // Project a tree's crown separately from the clear trunk. Limit the
      // twilight stretch on the tabletop, and let winter light through bare wood.
      var offset = 0;
      if (crown) {
        var slope = Math.min(2.5, horizontal / sunDir[1]);
        offset = Math.min(12, (crown.bottom - crown.y) * slope);
        cast = Math.min(12, (crown.top - crown.bottom) * slope);
      }
      var centerX = cx + awayX * (offset + cast * 0.5), centerZ = cz + awayZ * (offset + cast * 0.5);
      var longR = radius + cast * 0.5;
      var center = [centerX, computeTerrainElevation(centerX, centerZ) + 0.035, centerZ];
      var col = [0.02, 0.04, 0.06, crown ? lerp(0.045, 0.24, density) : 0.24];
      var ringFracs = [0.34, 0.68, 1.0];
      function pointAt(angle, rFrac) {
        var along = Math.cos(angle) * longR * rFrac, across = Math.sin(angle) * radius * rFrac;
        var x = centerX + awayX * along - awayZ * across;
        var z = centerZ + awayZ * along + awayX * across;
        return [x, computeTerrainElevation(x, z) + 0.035, z];
      }
      var nSeg = 10;
      for (var i = 0; i < nSeg; i++) {
        var a0 = (i / nSeg) * Math.PI * 2;
        var a1 = ((i + 1) / nSeg) * Math.PI * 2;
        var p0Prev = pointAt(a0, ringFracs[0]);
        var p1Prev = pointAt(a1, ringFracs[0]);
        deferredShadowTris.push([center, p1Prev, p0Prev, col]);
        for (var rf = 1; rf < ringFracs.length; rf++) {
          var p0Next = pointAt(a0, ringFracs[rf]);
          var p1Next = pointAt(a1, ringFracs[rf]);
          deferredShadowTris.push([p0Prev, p1Prev, p1Next, col]);
          deferredShadowTris.push([p0Prev, p1Next, p0Next, col]);
          p0Prev = p0Next;
          p1Prev = p1Next;
        }
      }
    }

    function flushGroundShadows() {
      for (var sIdx = 0; sIdx < deferredShadowTris.length; sIdx++) {
        var st = deferredShadowTris[sIdx];
        addTri(st[0], st[1], st[2], st[3], 3, [0, 1, 0]);
      }
      deferredShadowTris.length = 0;
    }

    // Oriented 3D tapered woody branch/trunk prism between p0=[x0,y0,z0] and p1=[x1,y1,z1]
    function addBranch(p0, p1, r0, r1, sides, col, material) {
      var dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
      var len = Math.hypot(dx, dy, dz);
      if (len < 1e-4) return;
      var dirX = dx / len, dirY = dy / len, dirZ = dz / len;
      var upX = Math.abs(dirY) > 0.92 ? 1 : 0;
      var upY = Math.abs(dirY) > 0.92 ? 0 : 1;
      var ux = upY * dirZ, uy = -upX * dirZ, uz = upX * dirY - upY * dirX;
      var uLen = Math.hypot(ux, uy, uz) || 1;
      ux /= uLen; uy /= uLen; uz /= uLen;
      var vx = dirY * uz - dirZ * uy;
      var vy = dirZ * ux - dirX * uz;
      var vz = dirX * uy - dirY * ux;
      var nS = sides || 5;
      for (var i = 0; i < nS; i++) {
        var a0 = (i / nS) * Math.PI * 2;
        var a1 = ((i + 1) / nS) * Math.PI * 2;
        var c0 = Math.cos(a0), s0 = Math.sin(a0);
        var c1 = Math.cos(a1), s1 = Math.sin(a1);
        var b00 = [p0[0] + (ux * c0 + vx * s0) * r0, p0[1] + (uy * c0 + vy * s0) * r0, p0[2] + (uz * c0 + vz * s0) * r0];
        var b10 = [p0[0] + (ux * c1 + vx * s1) * r0, p0[1] + (uy * c1 + vy * s1) * r0, p0[2] + (uz * c1 + vz * s1) * r0];
        var b11 = [p1[0] + (ux * c1 + vx * s1) * r1, p1[1] + (uy * c1 + vy * s1) * r1, p1[2] + (uz * c1 + vz * s1) * r1];
        var b01 = [p1[0] + (ux * c0 + vx * s0) * r1, p1[1] + (uy * c0 + vy * s0) * r1, p1[2] + (uz * c0 + vz * s0) * r1];
        if (material) {
          var n0 = [ux * c0 + vx * s0, uy * c0 + vy * s0, uz * c0 + vz * s0];
          var n1 = [ux * c1 + vx * s1, uy * c1 + vy * s1, uz * c1 + vz * s1];
          pushVert(b00, n0, col, material); pushVert(b01, n0, col, material); pushVert(b11, n1, col, material);
          pushVert(b00, n0, col, material); pushVert(b11, n1, col, material); pushVert(b10, n1, col, material);
        } else addQuad(b00, b01, b11, b10, col, 0);
      }
    }

    // Sculptural 6-faceted botanical leaf cluster with yaw/pitch orientation & sunlit apical flush color
    function addLeafCluster(cx, cy, cz, rx, ry, rz, yaw, pitch, baseCol, tipCol) {
      var cY = Math.cos(yaw || 0), sY = Math.sin(yaw || 0);
      var cP = Math.cos(pitch || 0), sP = Math.sin(pitch || 0);
      function lPt(lx, ly, lz) {
        var y1 = ly * cP - lz * sP;
        var z1 = ly * sP + lz * cP;
        return [cx + lx * cY - z1 * sY, cy + y1, cz + lx * sY + z1 * cY];
      }
      var top = lPt(0, ry, 0);
      var bot = lPt(0, -ry * 0.78, 0);
      var flush = tipCol || baseCol;
      // New growth occupies only part of an evergreen crown; mango stays predominantly green.
      var topC = [lerp(baseCol[0], flush[0], 0.22), lerp(baseCol[1], flush[1], 0.22), lerp(baseCol[2], flush[2], 0.22), baseCol[3]];
      var shadeC = [baseCol[0] * 0.80, baseCol[1] * 0.82, baseCol[2] * 0.80, baseCol[3] || 1.0];
      var ring = [];
      for (var k = 0; k < 6; k++) {
        var ang = (k / 6) * Math.PI * 2;
        var wob = (k % 2 === 0) ? 1.04 : 0.92;
        ring.push(lPt(Math.cos(ang) * rx * wob, ry * 0.06, Math.sin(ang) * rz * wob));
      }
      for (var m = 0; m < 6; m++) {
        var r0 = ring[m], r1 = ring[(m + 1) % 6];
        addTri(top, r1, r0, topC, 0);
        addTri(bot, r0, r1, shadeC, 0);
      }
    }

    // Ultra-light 8-triangle octahedron jewel for fruits, berries, blossoms, jabuticabas & cacao pods
    function addJewel(cx, cy, cz, r, ryScale, col, matFlag) {
      var ry = r * (ryScale || 1.0);
      var t = [cx, cy + ry, cz], b = [cx, cy - ry, cz];
      var e0 = [cx + r, cy, cz], e1 = [cx, cy, cz + r], e2 = [cx - r, cy, cz], e3 = [cx, cy, cz - r];
      var fl = matFlag || 0;
      addTri(t, e1, e0, col, fl); addTri(t, e2, e1, col, fl);
      addTri(t, e3, e2, col, fl); addTri(t, e0, e3, col, fl);
      addTri(b, e0, e1, col, fl); addTri(b, e1, e2, col, fl);
      addTri(b, e2, e3, col, fl); addTri(b, e3, e0, col, fl);
    }

    function transformRange(startTriFloat, startLineFloat, cx, cz, dx, dy, dz, rotRad) {
      var dX = Number(dx) || 0, dY = Number(dy) || 0, dZ = Number(dz) || 0;
      var rad = Number(rotRad) || 0;
      if (Math.abs(dX) < 1e-5 && Math.abs(dY) < 1e-5 && Math.abs(dZ) < 1e-5 && Math.abs(rad) < 1e-5) return;
      var cosR = Math.cos(rad), sinR = Math.sin(rad);
      var pageSize = 11 * 16384;
      for (var idx = startTriFloat; idx < triData.length; idx += 11) {
        var pIdx = Math.floor(idx / pageSize);
        var loc = idx - pIdx * pageSize;
        var arr = pages[pIdx];
        var rx = arr[loc] - cx, rz = arr[loc + 2] - cz;
        arr[loc] = cx + rx * cosR - rz * sinR + dX;
        arr[loc + 1] += dY;
        arr[loc + 2] = cz + rx * sinR + rz * cosR + dZ;
        var mat = arr[loc + 10];
        if (mat === 9 || mat === 10) {
          var crx = arr[loc + 3] - cx, crz = arr[loc + 5] - cz;
          arr[loc + 3] = cx + crx * cosR - crz * sinR + dX;
          arr[loc + 5] = cz + crx * sinR + crz * cosR + dZ;
        } else {
          var nx = arr[loc + 3], nz = arr[loc + 5];
          arr[loc + 3] = nx * cosR - nz * sinR;
          arr[loc + 5] = nx * sinR + nz * cosR;
        }
      }
      for (var lIdx = startLineFloat; lIdx < lineData.length; lIdx += 7) {
        var lrx = lineData[lIdx] - cx, lrz = lineData[lIdx + 2] - cz;
        lineData[lIdx] = cx + lrx * cosR - lrz * sinR + dX;
        lineData[lIdx + 1] += dY;
        lineData[lIdx + 2] = cz + lrx * sinR + lrz * cosR + dZ;
      }
    }

    return {
      triData: triData,
      lineData: lineData,
      addTri: addTri,
      addNatureQuad: addNatureQuad,
      addQuad: addQuad,
      addLine: addLine,
      addBox: addBox,
      addCylinder: addCylinder,
      addLowPolySphere: addLowPolySphere,
      addOrganicOval: addOrganicOval,
      addGroundShadowDisc: addGroundShadowDisc,
      flushGroundShadows: flushGroundShadows,
      addBranch: addBranch,
      addLeafCluster: addLeafCluster,
      addJewel: addJewel,
      transformRange: transformRange
    };
  }

  // The survey and paving stay fixed when the sun, inventory or selection changes.
  var groundMesh;
  var curbWhite = [0.87, 0.89, 0.91, 1.0];
  var curbSide = [0.68, 0.71, 0.75, 1.0];
  function buildGroundMesh() {
    var mb = createMeshBuilder();

    // 1. Sculpted Tabletop Diorama Terrain Mesh (X: 2..119m, Z: 0..60m at 1.45m grid — includes full +3m SE road & stone car ramp entrance!)
    var minX = 2, maxX = 119, minZ = 0, maxZ = 60, step = 1.45;
    var plinthBottomY = -1.6;

    function minDistToPolyline(px, pz, poly) {
      var bestD2 = 1e9;
      for (var i = 0; i < poly.length - 1; i++) {
        var d2 = distToSegmentSq(px, pz, poly[i][0], poly[i][1], poly[i + 1][0], poly[i + 1][1]);
        if (d2 < bestD2) bestD2 = d2;
      }
      return Math.sqrt(bestD2);
    }

    function surfaceColorAt(x, z, y) {
      var inLot = isPointInPolygon(x, z, LOT_POLYGON_METERS);
      // Recessed pond cobblestone mosaic bed (visible underneath the translucent 3D water sheet!)
      if (x >= 95.1 && x <= 101.1 && z >= 6.1 && z <= 13.9) {
        var cobble = ((Math.floor(x * 2.4) + Math.floor(z * 2.4)) % 3 === 0);
        return {
          col: cobble ? [0.56, 0.39, 0.22, 1.0] : [0.24, 0.27, 0.31, 1.0],
          flag: 0.0
        };
      }
      // East municipal street ('Estrada Leste' — compacted red-clay/gravel dirt road calibrated to Dec-21 4K sweep)
      if (x >= 4 && x <= 118.5 && minDistToPolyline(x, z, ESTRADA_LESTE_POLYLINE) < 1.95) {
        return { col: [0.56, 0.39, 0.25, 1.0], flag: 31 };
      }
      if (inLot) {
        // Active red-earth bioconstruction court, cut-bank & ramp around Depósito & Ø 5m Tile Dome (lote-aereo.jpg & IMG_8864.MOV!)
        // Notice: upper shelf East of X=62.8 & Z>=18.2 transitions to lush green orchard grass where the frost-cloth sapling sits!
        var inUpperLeftGrass = smoothstep(62.2, 63.4, x) * smoothstep(17.9, 18.8, z);
        var redEarthDist = Math.hypot((x - 56.8) / 8.2, (z - 17.2) / 3.6);
        var rampDist = Math.hypot((x - 63.1) / 1.4, (z - 17.4) / 2.0);
        var earthMask = Math.max(1.0 - redEarthDist, (1.0 - rampDist) * 0.95) * (1.0 - inUpperLeftGrass * 0.88);
        if (earthMask > 0.02) {
          var earthMix = smoothstep(0.0, 0.65, earthMask);
          return {
            col: [
              lerp(0.24, 0.47, earthMix),
              lerp(0.47, 0.27, earthMix),
              lerp(0.20, 0.16, earthMix),
              1.0
            ],
            flag: 15
          };
        }
        // Carved red-earth face on the right side of the front-door stairs beneath the Bamboo Organ & Portuguese Cedars (IMG_0561.HEIC!)
        if (x >= 88.2 && x <= 94.35 && z >= 35.35 && z <= 37.05) {
          var zToeCol = lerp(35.38, 36.05, clamp((x - 88.0) / 6.3, 0, 1));
          var cutBand = smoothstep(zToeCol - 0.08, zToeCol + 0.16, z) * (1.0 - smoothstep(zToeCol + 0.48, zToeCol + 0.78, z));
          var xCutFade = smoothstep(88.2, 89.2, x) * (1.0 - smoothstep(93.95, 94.38, x));
          var carvedSoilMix = cutBand * xCutFade * 0.82;
          if (carvedSoilMix > 0.03) {
            return {
              col: [
                lerp(0.24, 0.42, carvedSoilMix),
                lerp(0.47, 0.25, carvedSoilMix),
                lerp(0.20, 0.15, carvedSoilMix),
                1.0
              ],
              flag: 15
            };
          }
        }
        // Living sunlit Paraíso agroforestry lawn (organic multi-scale turf shader, calibrated to Dec-21 4K low-hover grass)
        var lush = clamp((x - 36) / 78, 0, 1) * 0.045;
        var sunlitSlope = smoothstep(14, 36, z) * 0.03;
        return {
          col: [0.25 + sunlitSlope, 0.47 + lush + sunlitSlope * 0.6, 0.19, 1.0],
          flag: 24
        };
      }
      // Surrounding Atlantic Forest & neighbour border context on the diorama slab
      var southPasture = smoothstep(26, 46, z) * (1.0 - smoothstep(98, 114, x));
      return {
        col: [lerp(0.16, 0.30, southPasture), lerp(0.27, 0.40, southPasture), lerp(0.12, 0.17, southPasture), 1.0],
        flag: 33
      };
    }

    var colsX = [];
    for (var gx = minX; gx <= maxX; gx += step) colsX.push(gx);
    if (colsX[colsX.length - 1] < maxX - 0.01) colsX.push(maxX);
    var rowsZ = [];
    for (var gz = minZ; gz <= maxZ; gz += step) rowsZ.push(gz);
    if (rowsZ[rowsZ.length - 1] < maxZ - 0.01) rowsZ.push(maxZ);

    // Refine only where the narrow photo-matched paving or refuge well needs it.
    // A coarse lawn triangle otherwise bridges across the excavation or pokes through paths.
    var terrainCells = [];
    var edgeSplits = new Set();
    function groundKey(x, z) {
      return Math.round(x * 1000) * 100000 + Math.round(z * 1000);
    }
    function addTerrainCell(x0, z0, x1, z1, depth) {
      var y00 = computeTerrainElevation(x0, z0), y10 = computeTerrainElevation(x1, z0);
      var y11 = computeTerrainElevation(x1, z1), y01 = computeTerrainElevation(x0, z1);
      var mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
      var wellNearby = Math.hypot(mx - 97.45, mz - 11.45) < 1.6;
      var pathNearby = mx > 72 && mx < 109 && mz > 4 && mz < 33 && minDistanceToWalkways(mx, mz) < 1.5;
      var carvedStairBankNearby = mx > 87.2 && mx < 99.6 && mz > 35.0 && mz < 40.4;
      var fireBenchStairsNearby = mx > 63.8 && mx < 76.9 && mz > 13.8 && mz < 25.6;
      var acTaipaNearby = mx > 79.6 && mx < 86.4 && mz > 31.8 && mz < 36.4;
      var tileBankNearby = mx > 55 && mx < 66 && mz > 14 && mz < 20;
      // Keep triangles spanning the 3 m terrace rise behind the garage wall.
      // The coarse grid otherwise exposes grassy peaks through the paving.
      var wallNearby = mx > 87 && mx < 113 && mz > 40 &&
        Math.abs(mz - computeRetainingWallRampProfile(mx).wallZ - 0.22) < (x1 - x0) * 0.7;
      if ((depth < 4 && (wellNearby || pathNearby || tileBankNearby)) || (depth < 3 && (carvedStairBankNearby || fireBenchStairsNearby || acTaipaNearby || wallNearby))) {
        var error = Math.max(
          Math.abs(computeTerrainElevation(mx, mz) - (y00 + y11) * 0.5),
          Math.abs(computeTerrainElevation(mx, z0) - (y00 + y10) * 0.5),
          Math.abs(computeTerrainElevation(mx, z1) - (y01 + y11) * 0.5),
          Math.abs(computeTerrainElevation(x0, mz) - (y00 + y01) * 0.5),
          Math.abs(computeTerrainElevation(x1, mz) - (y10 + y11) * 0.5)
        );
        if (wallNearby || error > 0.018 || (tileBankNearby && depth < 2)) {
          edgeSplits.add(groundKey(mx, z0));
          edgeSplits.add(groundKey(mx, z1));
          edgeSplits.add(groundKey(x0, mz));
          edgeSplits.add(groundKey(x1, mz));
          addTerrainCell(x0, z0, mx, mz, depth + 1);
          addTerrainCell(mx, z0, x1, mz, depth + 1);
          addTerrainCell(x0, mz, mx, z1, depth + 1);
          addTerrainCell(mx, mz, x1, z1, depth + 1);
          return;
        }
      }
      terrainCells.push([[x0, y00, z0], [x0, y01, z1], [x1, y11, z1], [x1, y10, z0]]);
    }
    for (var ix = 0; ix < colsX.length - 1; ix++) {
      for (var iz = 0; iz < rowsZ.length - 1; iz++) {
        addTerrainCell(colsX[ix], rowsZ[iz], colsX[ix + 1], rowsZ[iz + 1], 0);
      }
    }

    // When a path cell meets a coarser lawn cell, both must follow the same
    // elevation samples along their shared edge or the sky shows through.
    function appendEdge(a, b, points) {
      var x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2;
      if (!edgeSplits.has(groundKey(x, z))) {
        points.push(a);
        return;
      }
      var middle = [x, computeTerrainElevation(x, z), z];
      appendEdge(a, middle, points);
      appendEdge(middle, b, points);
    }
    terrainCells.forEach(function (cell) {
      var points = [];
      for (var e = 0; e < 4; e++) appendEdge(cell[e], cell[(e + 1) % 4], points);
      var x = (cell[0][0] + cell[2][0]) / 2, z = (cell[0][2] + cell[2][2]) / 2;
      var sc = surfaceColorAt(x, z);
      if (points.length === 4) {
        mb.addQuad(cell[0], cell[1], cell[2], cell[3], sc.col, sc.flag);
      } else {
        var center = [x, computeTerrainElevation(x, z), z];
        for (var j = 0; j < points.length; j++) {
          mb.addTri(center, points[j], points[(j + 1) % points.length], sc.col, sc.flag);
        }
      }
    });

    // Extended Estrada Leste dirt road continuing West & SE outside the core lot (s06_river_and_lot_w & s07_nadir_divisa_jair)
    var EXTENDED_ESTRADA_POLYLINE = [
      [-110.0, 2.0], [-72.0, 3.2], [-34.0, 5.2], [4.88, 7.69],
      [18.83, 9.98], [44.48, 17.95], [73.54, 32.29], [84.04, 37.87],
      [93.80, 43.95], [112.80, 55.85], [118.20, 59.10],
      [144.0, 74.0], [182.0, 92.0], [230.0, 108.0]
    ];

    // 1c. Extended Surrounding Valley Topology, Riparian Forest Bank, Rolling Pastures & Wide Curved River (2026-12-21 SfM!)
    var sDomX = SURROUNDINGS_TOPOLOGY.domainX;
    var sDomZ = SURROUNDINGS_TOPOLOGY.domainZ;
    var yRiver = SURROUNDINGS_TOPOLOGY.yRiverM;
    var sXs = [-110, -90, -70, -50, -32, -16, 2, 16, 32, 48, 64, 80, 96, 112, 119, 136, 156, 178, 204, 230];
    var sZs = [-175, -158, -142, -120, -92, -64, -44, -30, -16, 0, 15, 30, 45, 60, 78, 98, 122, 148, 175];

    function surrColorAt(x, z, y) {
      // Riverbed submerged silt
      if (z < SURROUNDINGS_TOPOLOGY.riverShoreSouthZ(x) && z > SURROUNDINGS_TOPOLOGY.riverShoreNorthZ(x)) {
        return { col: [0.38, 0.29, 0.21, 1.0], flag: 15 };
      }
      // Riparian Atlantic Forest belt along riverbanks & distant Peninsula + wooded mountain ridges (Z > 118)
      if (z < 0 || z > 118 || (x < -12 && z < 26)) {
        return { col: [0.15, 0.26, 0.12, 1.0], flag: 33 };
      }
      // Sunlit green pastures & cornfield slopes across Estrada Leste (s06_hills_pasture!)
      if (z > 48 && x < 145) {
        var cropBand = smoothstep(55, 88, z) * (1.0 - smoothstep(104, 120, z)) * (1.0 - smoothstep(65, 108, x));
        return {
          col: [lerp(0.28, 0.35, cropBand), lerp(0.42, 0.48, cropBand), lerp(0.16, 0.18, cropBand), 1.0],
          flag: 33
        };
      }
      // Neighbor Jair manicured lawn & orchard East of Divisa Jair
      if (x > 119 && z >= 0 && z <= 62) {
        return { col: [0.24, 0.44, 0.19, 1.0], flag: 24 };
      }
      return { col: [0.18, 0.31, 0.14, 1.0], flag: 33 };
    }

    for (var sxi = 0; sxi < sXs.length - 1; sxi++) {
      for (var szi = 0; szi < sZs.length - 1; szi++) {
        var ax = sXs[sxi], bx = sXs[sxi + 1];
        var az = sZs[szi], bz = sZs[szi + 1];
        // Skip the high-resolution core lot rectangle [2..119] x [0..60]
        if (ax >= 2 && bx <= 119 && az >= 0 && bz <= 60) continue;
        var mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
        var y00 = SURROUNDINGS_TOPOLOGY.computeElevation(ax, az);
        var y10 = SURROUNDINGS_TOPOLOGY.computeElevation(bx, az);
        var y11 = SURROUNDINGS_TOPOLOGY.computeElevation(bx, bz);
        var y01 = SURROUNDINGS_TOPOLOGY.computeElevation(ax, bz);
        var scS = surrColorAt(mx, mz, (y00 + y11) * 0.5);
        mb.addQuad([ax, y00, az], [ax, y01, bz], [bx, y11, bz], [bx, y10, az], scS.col, scS.flag);
      }
    }

    // Zero-gap ground-hugging skirt sealing the exact [2..119] x [0..60] fine-grid perimeter to coarse outer cells
    function sealCoreEdge(pts) {
      for (var k = 0; k < pts.length - 1; k++) {
        var a = pts[k], b = pts[k + 1];
        var ya = computeTerrainElevation(a[0], a[1]);
        var yb = computeTerrainElevation(b[0], b[1]);
        var col = surrColorAt((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, ya);
        mb.addQuad([a[0], ya - 1.4, a[1]], [b[0], yb - 1.4, b[1]], [b[0], yb + 0.01, b[1]], [a[0], ya + 0.01, a[1]], col.col, col.flag);
      }
    }
    sealCoreEdge(colsX.map(function (cx) { return [cx, minZ]; }).reverse());
    sealCoreEdge(colsX.map(function (cx) { return [cx, maxZ]; }));
    sealCoreEdge(rowsZ.map(function (cz) { return [minX, cz]; }));
    sealCoreEdge(rowsZ.map(function (cz) { return [maxX, cz]; }).reverse());

    // Smooth extruded red-clay dirt road ribbons for Extended Estrada Leste & Neighbor Jair Driveway (zero stair-stepping!)
    function addDirtRoadRibbon(poly, halfW) {
      var roadCol = [0.56, 0.39, 0.25, 1.0];
      for (var ri = 0; ri < poly.length - 1; ri++) {
        var p0 = poly[ri], p1 = poly[ri + 1];
        var segLen = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
        var steps = Math.max(1, Math.ceil(segLen / 5.0));
        var nxR = -(p1[1] - p0[1]) / segLen * halfW;
        var nzR = (p1[0] - p0[0]) / segLen * halfW;
        for (var rs = 0; rs < steps; rs++) {
          var t0 = rs / steps, t1 = (rs + 1) / steps;
          var x0 = lerp(p0[0], p1[0], t0), z0 = lerp(p0[1], p1[1], t0);
          var x1 = lerp(p0[0], p1[0], t1), z1 = lerp(p0[1], p1[1], t1);
          var xl0 = x0 - nxR, zl0 = z0 - nzR, xr0 = x0 + nxR, zr0 = z0 + nzR;
          var xl1 = x1 - nxR, zl1 = z1 - nzR, xr1 = x1 + nxR, zr1 = z1 + nzR;
          mb.addQuad(
            [xl0, SURROUNDINGS_TOPOLOGY.computeElevation(xl0, zl0) + 0.14, zl0],
            [xr0, SURROUNDINGS_TOPOLOGY.computeElevation(xr0, zr0) + 0.14, zr0],
            [xr1, SURROUNDINGS_TOPOLOGY.computeElevation(xr1, zr1) + 0.14, zr1],
            [xl1, SURROUNDINGS_TOPOLOGY.computeElevation(xl1, zl1) + 0.14, zl1],
            roadCol, 31, [0, 1, 0]
          );
        }
      }
    }
    addDirtRoadRibbon([[-110.0, 2.0], [-72.0, 3.2], [-34.0, 5.2], [4.88, 7.69]], 2.1);
    addDirtRoadRibbon([[118.20, 59.10], [144.0, 74.0], [182.0, 92.0], [230.0, 108.0]], 2.1);
    addDirtRoadRibbon([[133.2, 65.5], [130.5, 42.0], [128.5, 22.0], [127.0, 8.0]], 1.65);

    // Wide Animated Ochre-Brown River / Reservoir Water Sheet at Y_river = -3.80 m (matFlag = 32!)
    var riverCol = [0.60, 0.46, 0.35, 0.96];
    var rSegsX = 34;
    for (var rx = 0; rx < rSegsX; rx++) {
      var xA = lerp(sDomX[0], sDomX[1], rx / rSegsX);
      var xB = lerp(sDomX[0], sDomX[1], (rx + 1) / rSegsX);
      var zSA = SURROUNDINGS_TOPOLOGY.riverShoreSouthZ(xA) + 3.5;
      var zSB = SURROUNDINGS_TOPOLOGY.riverShoreSouthZ(xB) + 3.5;
      var zNA = Math.max(sDomZ[0], SURROUNDINGS_TOPOLOGY.riverShoreNorthZ(xA) - 4.0);
      var zNB = Math.max(sDomZ[0], SURROUNDINGS_TOPOLOGY.riverShoreNorthZ(xB) - 4.0);
      // Subdivide across river width into 3 smooth bands for crisp Fresnel reflection & waves
      for (var rb = 0; rb < 3; rb++) {
        var f0 = rb / 3, f1 = (rb + 1) / 3;
        var za0 = lerp(zNA, zSA, f0), za1 = lerp(zNA, zSA, f1);
        var zb0 = lerp(zNB, zSB, f0), zb1 = lerp(zNB, zSB, f1);
        mb.addQuad([xA, yRiver, za0], [xA, yRiver, za1], [xB, yRiver, zb1], [xB, yRiver, zb0], riverCol, 32, [0, 1, 0]);
      }
    }

    // Outer Valley Diorama Cutaway Rim at [-110..230] x [-175..175] (keeps tabletop aesthetic clean at high zoom!)
    var outerPlinthY = -12.0;
    var skirtSoil = [0.30, 0.20, 0.14, 1.0];
    var skirtRock = [0.14, 0.17, 0.22, 1.0];
    for (var ox = 0; ox < sXs.length - 1; ox++) {
      var oxa = sXs[ox], oxb = sXs[ox + 1];
      var oyaF = SURROUNDINGS_TOPOLOGY.computeElevation(oxa, sDomZ[1]), oybF = SURROUNDINGS_TOPOLOGY.computeElevation(oxb, sDomZ[1]);
      mb.addQuad([oxa, outerPlinthY, sDomZ[1]], [oxb, outerPlinthY, sDomZ[1]], [oxb, oybF, sDomZ[1]], [oxa, oyaF, sDomZ[1]], skirtRock, 0);
      var oyaB = Math.max(yRiver, SURROUNDINGS_TOPOLOGY.computeElevation(oxa, sDomZ[0])), oybB = Math.max(yRiver, SURROUNDINGS_TOPOLOGY.computeElevation(oxb, sDomZ[0]));
      mb.addQuad([oxb, outerPlinthY, sDomZ[0]], [oxa, outerPlinthY, sDomZ[0]], [oxa, oyaB, sDomZ[0]], [oxb, oybB, sDomZ[0]], skirtRock, 0);
    }
    for (var oz = 0; oz < sZs.length - 1; oz++) {
      var oza = sZs[oz], ozb = sZs[oz + 1];
      var oyaR = Math.max(yRiver, SURROUNDINGS_TOPOLOGY.computeElevation(sDomX[1], oza)), oybR = Math.max(yRiver, SURROUNDINGS_TOPOLOGY.computeElevation(sDomX[1], ozb));
      mb.addQuad([sDomX[1], outerPlinthY, ozb], [sDomX[1], outerPlinthY, oza], [sDomX[1], oyaR, oza], [sDomX[1], oybR, ozb], skirtRock, 0);
      var oyaL = Math.max(yRiver, SURROUNDINGS_TOPOLOGY.computeElevation(sDomX[0], oza)), oybL = Math.max(yRiver, SURROUNDINGS_TOPOLOGY.computeElevation(sDomX[0], ozb));
      mb.addQuad([sDomX[0], outerPlinthY, oza], [sDomX[0], outerPlinthY, ozb], [sDomX[0], oybL, ozb], [sDomX[0], oyaL, oza], skirtSoil, 0);
    }

    // Low-Poly Surrounding Landscape Context: Soft Rounded Multi-Puff Riparian Atlantic Forest Belt
    // (incl. flowering Ipê-Amarelo!), Forested Peninsula across the River, South Ridge Forest, and Divisa Jair Neighbor Context!
    var barkDark = [0.27, 0.20, 0.14, 1.0];
    function addRoundedForestTree(tx, ty, tz, rad, h, seed, colDark, colBright) {
      mb.addBranch([tx, ty - 0.3, tz], [tx, ty + h * 0.58, tz], 0.18, 0.09, 4, barkDark);
      var cy = ty + h * 0.68;
      mb.addLowPolySphere(tx, cy, tz, rad, rad * 0.68, rad, 4, 7, colDark, 0);
      mb.addLowPolySphere(tx + rad * 0.42 * Math.cos(seed * 6.2), cy + rad * 0.22, tz + rad * 0.42 * Math.sin(seed * 6.2), rad * 0.72, rad * 0.56, rad * 0.72, 3, 6, colBright, 0);
      mb.addLowPolySphere(tx - rad * 0.38 * Math.sin(seed * 5.1), cy + rad * 0.10, tz + rad * 0.36 * Math.cos(seed * 5.1), rad * 0.66, rad * 0.52, rad * 0.66, 3, 6, colDark, 0);
    }
    // A) Riparian Atlantic Forest belt along South riverbank (X = -80..195, Z = -7..-31)
    for (var rt = 0; rt < 52; rt++) {
      var rSeed = hashString01('riparian-2026-' + rt);
      var rxT = -82 + rt * 5.3 + (rSeed - 0.5) * 3.2;
      var zBank = SURROUNDINGS_TOPOLOGY.riverShoreSouthZ(rxT);
      var rzT = lerp(-5.5, zBank + 3.5, 0.18 + ((rt * 37) % 100) / 120.0);
      var ryT = SURROUNDINGS_TOPOLOGY.computeElevation(rxT, rzT);
      var rRad = 2.4 + rSeed * 2.1;
      var rH = 5.0 + rSeed * 5.5;
      // Iconic golden-flowering Ipê-Amarelo crown directly behind Ateliê/Depósito (visible in s06_river_and_lot_w!)
      var isIpe = (rt === 22 || rt === 23);
      var cDark = isIpe ? [0.76, 0.58, 0.08, 1.0] : [0.13 + rSeed * 0.06, 0.28 + rSeed * 0.11, 0.11, 1.0];
      var cBright = isIpe ? [0.95, 0.78, 0.16, 1.0] : [0.24 + rSeed * 0.09, 0.43 + rSeed * 0.12, 0.16, 1.0];
      addRoundedForestTree(rxT, ryT, rzT, rRad, rH, rSeed, cDark, cBright);
    }
    // B) Green Forested Peninsula & Opposite Riverbank Woods (X = 76..222, Z = -152..-172)
    for (var pt = 0; pt < 24; pt++) {
      var pSeed = hashString01('peninsula-' + pt);
      var pxT = 78 + pt * 6.0 + (pSeed - 0.5) * 3.5;
      var zPN = SURROUNDINGS_TOPOLOGY.riverShoreNorthZ(pxT);
      var pzT = zPN - 4.0 - pSeed * 18.0;
      var pyT = SURROUNDINGS_TOPOLOGY.computeElevation(pxT, pzT);
      var pRad = 3.8 + pSeed * 3.0;
      addRoundedForestTree(pxT, pyT, pzT, pRad, 6.0 + pSeed * 4.5, pSeed,
        [0.12, 0.26 + pSeed * 0.09, 0.11, 1.0], [0.24, 0.41 + pSeed * 0.10, 0.16, 1.0]);
    }
    // C) Distant Wooded Mountain Ridges South of Pastures (Z = 122..170)
    for (var st = 0; st < 28; st++) {
      var sSeed = hashString01('south-ridge-' + st);
      var sxT = -95 + st * 11.5 + (sSeed - 0.5) * 6.0;
      var szT = 122 + sSeed * 46.0;
      var syT = SURROUNDINGS_TOPOLOGY.computeElevation(sxT, szT);
      var sRad = 4.2 + sSeed * 3.4;
      addRoundedForestTree(sxT, syT, szT, sRad, 6.5 + sSeed * 4.5, sSeed,
        [0.13, 0.26 + sSeed * 0.08, 0.12, 1.0], [0.26, 0.42 + sSeed * 0.09, 0.17, 1.0]);
    }
    // D) Divisa Jair Neighbor Context East of X=119 (white-roofed barn/galpão & house visible in s07_nadir_divisa_jair!)
    var nShedX = 126.5, nShedZ = 22.0, nShedY = SURROUNDINGS_TOPOLOGY.computeElevation(nShedX, nShedZ);
    mb.addBox(nShedX, nShedY - 0.2, nShedZ, 5.8, 3.2, 10.5, 0.22, [0.76, 0.74, 0.70, 1.0], 14);
    mb.addQuad([nShedX - 3.3, nShedY + 3.0, nShedZ - 5.5], [nShedX - 3.3, nShedY + 3.0, nShedZ + 5.5],
      [nShedX + 3.3, nShedY + 3.5, nShedZ + 5.5], [nShedX + 3.3, nShedY + 3.5, nShedZ - 5.5], [0.80, 0.83, 0.85, 1.0], 25);
    var nHouseX = 135.5, nHouseZ = 9.0, nHouseY = SURROUNDINGS_TOPOLOGY.computeElevation(nHouseX, nHouseZ);
    mb.addBox(nHouseX, nHouseY - 0.2, nHouseZ, 8.2, 3.4, 7.6, 0.18, [0.78, 0.73, 0.66, 1.0], 14);
    mb.addQuad([nHouseX - 4.5, nHouseY + 3.2, nHouseZ - 4.2], [nHouseX + 4.5, nHouseY + 3.2, nHouseZ - 4.2],
      [nHouseX + 4.5, nHouseY + 4.6, nHouseZ], [nHouseX - 4.5, nHouseY + 4.6, nHouseZ], [0.68, 0.70, 0.72, 1.0], 25);
    mb.addQuad([nHouseX + 4.5, nHouseY + 3.2, nHouseZ + 4.2], [nHouseX - 4.5, nHouseY + 3.2, nHouseZ + 4.2],
      [nHouseX - 4.5, nHouseY + 4.6, nHouseZ], [nHouseX + 4.5, nHouseY + 4.6, nHouseZ], [0.68, 0.70, 0.72, 1.0], 25);

    // Blue & White Survey Boundary Ribbon Posts along the 2,509 m² Triangle Lot
    for (var bp = 0; bp < LOT_POLYGON_METERS.length; bp++) {
      var bp0 = LOT_POLYGON_METERS[bp];
      var bp1 = LOT_POLYGON_METERS[(bp + 1) % LOT_POLYGON_METERS.length];
      var isJair = (bp === 0);
      var bCol = isJair ? [0.95, 0.97, 1.0, 0.85] : [0.25, 0.56, 0.98, 0.85];
      var segSteps = Math.max(2, Math.ceil(Math.hypot(bp1[0] - bp0[0], bp1[1] - bp0[1]) / 3.0));
      for (var bs = 0; bs < segSteps; bs++) {
        var t0 = bs / segSteps, t1 = (bs + 1) / segSteps;
        var lx0 = lerp(bp0[0], bp1[0], t0), lz0 = lerp(bp0[1], bp1[1], t0);
        var lx1 = lerp(bp0[0], bp1[0], t1), lz1 = lerp(bp0[1], bp1[1], t1);
        mb.addLine(
          [lx0, computeTerrainElevation(lx0, lz0) + 0.14, lz0],
          [lx1, computeTerrainElevation(lx1, lz1) + 0.14, lz1],
          bCol
        );
      }
    }

    // 1b. Smooth Chaikin-Curved 3D Basalt & Rust-Flagstone Walkways with Continuous White Concrete Curbs (112 m² network!)
    var flagstoneRust = [0.64, 0.41, 0.25, 1.0];
    var halfPathW = 0.48;
    var curbW = 0.095;

    function smoothWalkwayPolyline(rawPts) {
      if (!rawPts || rawPts.length <= 2) return rawPts;
      var cur = rawPts;
      for (var pass = 0; pass < 2; pass++) {
        var next = [cur[0]];
        for (var i = 0; i < cur.length - 1; i++) {
          var pA = cur[i], pB = cur[i + 1];
          if (Math.hypot(pB[0] - pA[0], pB[1] - pA[1]) < 1.1) {
            if (i < cur.length - 2) next.push(pB);
            continue;
          }
          next.push([pA[0] * 0.75 + pB[0] * 0.25, pA[1] * 0.75 + pB[1] * 0.25]);
          next.push([pA[0] * 0.25 + pB[0] * 0.75, pA[1] * 0.25 + pB[1] * 0.75]);
        }
        next.push(cur[cur.length - 1]);
        cur = next;
      }
      // Subdivide long straight spans to <= 0.35m so the ribbon hugs terrain elevation smoothly
      var dense = [cur[0]];
      for (var s = 0; s < cur.length - 1; s++) {
        var a0 = cur[s], a1 = cur[s + 1];
        var dL = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]);
        var nSub = Math.max(1, Math.ceil(dL / 0.35));
        for (var k = 1; k <= nSub; k++) {
          var t = k / nSub;
          dense.push([lerp(a0[0], a1[0], t), lerp(a0[1], a1[1], t)]);
        }
      }
      return dense;
    }

    var paths = STONE_WALKWAY_POLYLINES.map(smoothWalkwayPolyline);
    var cutEnds = [];
    var pathEnds = [];
    function walkwayHalfWidths(pathIdx, xVal) {
      if (pathIdx !== 4) return { left: halfPathW, right: halfPathW, flared: false };
      var flare = smoothstep(84.40, 87.85, xVal);
      return {
        left: lerp(halfPathW, 0.93, flare),
        right: lerp(halfPathW, 0.84, flare),
        flared: flare > 1e-4
      };
    }
    function signedClearanceToWalkway(px, pz, pathIdx) {
      var polyLine = paths[pathIdx];
      if (!polyLine || polyLine.length < 2) return 1e9;
      if (pathIdx !== 4) return minDistToPolyline(px, pz, polyLine) - halfPathW;
      var best = 1e9;
      for (var s = 0; s < polyLine.length - 1; s++) {
        var ax = polyLine[s][0], az = polyLine[s][1];
        var bx = polyLine[s + 1][0], bz = polyLine[s + 1][1];
        var vx = bx - ax, vz = bz - az;
        var l2 = vx * vx + vz * vz;
        var t = l2 > 1e-8 ? clamp(((px - ax) * vx + (pz - az) * vz) / l2, 0, 1) : 0;
        var qx = ax + t * vx, qz = az + t * vz;
        var dist = Math.hypot(px - qx, pz - qz);
        var lSeg = Math.sqrt(l2) || 1;
        var nxSeg = -vz / lSeg, nzSeg = vx / lSeg;
        var sideDot = (px - qx) * nxSeg + (pz - qz) * nzSeg;
        var hw = walkwayHalfWidths(4, qx);
        var effHw = sideDot >= 0 ? hw.right : hw.left;
        var clr = dist - effHw;
        if (clr < best) best = clr;
      }
      return best;
    }
    function signedClearanceToSwTerraceWest(px, pz) {
      var hl = toHouseLocal(px, pz);
      var dx = Math.max(-3.30 - hl.lx, 0, hl.lx - (-2.20));
      var dz = Math.max(6.43 - hl.lz, 0, hl.lz - 8.29);
      if (dx > 0 || dz > 0) return Math.hypot(dx, dz);
      return -Math.min(hl.lx - (-3.30), -2.20 - hl.lx, hl.lz - 6.43, 8.29 - hl.lz);
    }
    function signedClearanceToSeCourtyardThroat(px, pz) {
      var dx = Math.max(94.35 - px, 0, px - 96.80);
      var dz = Math.max(29.85 - pz, 0, pz - 31.50);
      if (dx > 0 || dz > 0) return Math.hypot(dx, dz);
      return -Math.min(px - 94.35, 96.80 - px, pz - 29.85, 31.50 - pz);
    }
    function curbStrip(a, b, color) {
      mb.addQuad(a[1], b[1], b[2], a[2], color, 14, [0, 1, 0]);
      mb.addQuad(a[0], b[0], b[1], a[1], curbSide, 14);
      mb.addQuad(a[2], b[2], b[3], a[3], curbSide, 14);
    }
    function trimCurbAgainstField(seg, evalFn, ownPathIdx, otherPathIdx) {
      var a = seg.a, b = seg.b;
      var da = evalFn(a[1][0], a[1][2]);
      var db = evalFn(b[1][0], b[1][2]);
      if (da < 0 && db < 0) return null;
      if (da >= 0 && db >= 0) return seg;
      var t = da / (da - db);
      var join = [];
      for (var j = 0; j < 4; j++) {
        join.push([lerp(a[j][0], b[j][0], t), lerp(a[j][1], b[j][1], t), lerp(a[j][2], b[j][2], t)]);
      }
      if (da < 0) a = join;
      else b = join;
      if (otherPathIdx >= 0) {
        cutEnds.push({ section: join, pathIndex: ownPathIdx, other: otherPathIdx });
      }
      mb.addQuad(join[0], join[1], join[2], join[3], curbSide, 14);
      return { a: a, b: b };
    }
    function pathCurb(a, b, pathIndex, color) {
      var seg = { a: a, b: b };
      // Omit the inside edges of junctions, including the Y south of the dome and the flared SW Terraço entrance.
      for (var i = 0; i < paths.length; i++) {
        if (i === pathIndex) continue;
        seg = trimCurbAgainstField(seg, function (x, z) {
          return signedClearanceToWalkway(x, z, i);
        }, pathIndex, i);
        if (!seg) return;
      }
      // Trim West-side walkway curbs flush against the West edge of Casa A-Frame's South Terracotta Reading Patio.
      if (pathIndex === 1 || pathIndex === 4) {
        seg = trimCurbAgainstField(seg, signedClearanceToSwTerraceWest, pathIndex, -1);
        if (!seg) return;
      }
      // Trim East/SE walkway curbs flush where they enter the SE Front Courtyard Plaza (Z >= 29.85).
      if (pathIndex === 2 || pathIndex === 6) {
        seg = trimCurbAgainstField(seg, signedClearanceToSeCourtyardThroat, pathIndex, -1);
        if (!seg) return;
      }
      curbStrip(seg.a, seg.b, color);
    }
    for (var wp = 0; wp < paths.length; wp++) {
      var poly = paths[wp];
      if (!poly || poly.length < 2) continue;

      // Compute continuous mitered cross-section stations along the smoothed curve (zero gaps, zero overlaps!)
      var stations = [];
      for (var si = 0; si < poly.length; si++) {
        var prevP = poly[Math.max(0, si - 1)];
        var currP = poly[si];
        var nextP = poly[Math.min(poly.length - 1, si + 1)];
        var dx1 = currP[0] - prevP[0], dz1 = currP[1] - prevP[1];
        var dx2 = nextP[0] - currP[0], dz2 = nextP[1] - currP[1];
        var l1 = Math.hypot(dx1, dz1), l2 = Math.hypot(dx2, dz2);
        var n1x = l1 > 1e-4 ? -dz1 / l1 : 0, n1z = l1 > 1e-4 ? dx1 / l1 : 0;
        var n2x = l2 > 1e-4 ? -dz2 / l2 : 0, n2z = l2 > 1e-4 ? dx2 / l2 : 0;
        var mx = (l1 > 1e-4 && l2 > 1e-4) ? (n1x + n2x) : (l1 > 1e-4 ? n1x : n2x);
        var mz = (l1 > 1e-4 && l2 > 1e-4) ? (n1z + n2z) : (l1 > 1e-4 ? n1z : n2z);
        var mLen = Math.hypot(mx, mz) || 1;
        mx /= mLen; mz /= mLen;
        var miterScale = 1.0;
        if (l1 > 1e-4 && l2 > 1e-4) {
          var dotM = mx * n2x + mz * n2z;
          miterScale = clamp(1.0 / Math.max(0.55, dotM), 1.0, 1.35);
        }
        var nxM = mx * miterScale, nzM = mz * miterScale;
        var hwSt = walkwayHalfWidths(wp, currP[0]);
        var hwLeft = hwSt.left, hwRight = hwSt.right;
        var yL = computeTerrainElevation(currP[0] - nxM * hwLeft, currP[1] - nzM * hwLeft) + 0.045;
        var yR = computeTerrainElevation(currP[0] + nxM * hwRight, currP[1] + nzM * hwRight) + 0.045;
        // Extrude the exterior down into the hillside so a side view
        // never exposes daylight underneath the concrete cap.
        function curbSection(side, halfWHere, y) {
          var innerX = currP[0] + side * nxM * halfWHere, innerZ = currP[1] + side * nzM * halfWHere;
          var outerX = innerX + side * nxM * curbW, outerZ = innerZ + side * nzM * curbW;
          return [[innerX, y, innerZ], [innerX, y + 0.055, innerZ], [outerX, y + 0.055, outerZ],
            [outerX, Math.min(y - 0.10, computeTerrainElevation(outerX, outerZ) - 0.02), outerZ]];
        }
        var midLx = currP[0] - nxM * hwLeft * 0.5, midLz = currP[1] - nzM * hwLeft * 0.5;
        var midRx = currP[0] + nxM * hwRight * 0.5, midRz = currP[1] + nzM * hwRight * 0.5;
        stations.push({
          center: [currP[0], computeTerrainElevation(currP[0], currP[1]) + 0.045, currP[1]],
          midL: [midLx, computeTerrainElevation(midLx, midLz) + 0.045, midLz],
          midR: [midRx, computeTerrainElevation(midRx, midRz) + 0.045, midRz],
          flared: hwSt.flared,
          spanW: hwLeft + hwRight,
          left: curbSection(-1, hwLeft, yL), right: curbSection(1, hwRight, yR)
        });
      }

      var last = stations[stations.length - 1];
      pathEnds[wp] = [stations[0], last];
      for (var ws = 0; ws < stations.length - 1; ws++) {
        var st0 = stations[ws], st1 = stations[ws + 1];
        // Continuous world-space paving keeps the stones the same size on
        // short curve segments, long straights and overlapping junctions.
        var paving = wp === 7 ? 13 : 12;
        var bedC = wp === 7 ? [0.67, 0.39, 0.26, 1] : wp === 8 ? [0.51, 0.40, 0.32, 1] : flagstoneRust;
        var crbC = wp >= 7 ? [0.64, 0.60, 0.55, 1] : curbWhite;
        // Use the grade across the whole tread. An isolated change at the
        // outside edge on a tight bend should not create a dark half-strip.
        var run = Math.hypot(st1.center[0] - st0.center[0], st1.center[2] - st0.center[2]) || 1;
        var slope = (st1.center[1] - st0.center[1]) / run;
        var avgSpanW = Math.max(0.5, (st0.spanW + st1.spanW) * 0.5);
        var fall = (st0.right[0][1] - st0.left[0][1] + st1.right[0][1] - st1.left[0][1]) / (2 * avgSpanW);
        var nx = (st1.center[0] - st0.center[0]) / run, nz = (st1.center[2] - st0.center[2]) / run;
        var invLen = 1 / Math.hypot(slope, 1, fall);
        var normal = [(-slope * nx + fall * nz) * invLen, invLen, (-slope * nz - fall * nx) * invLen];
        if (st0.flared || st1.flared) {
          mb.addQuad(st0.left[0], st0.midL, st1.midL, st1.left[0], bedC, paving, normal);
          mb.addQuad(st0.midL, st0.center, st1.center, st1.midL, bedC, paving, normal);
          mb.addQuad(st0.center, st0.midR, st1.midR, st1.center, bedC, paving, normal);
          mb.addQuad(st0.midR, st0.right[0], st1.right[0], st1.midR, bedC, paving, normal);
        } else {
          mb.addQuad(st0.left[0], st0.center, st1.center, st1.left[0], bedC, paving, normal);
          mb.addQuad(st0.center, st0.right[0], st1.right[0], st1.center, bedC, paving, normal);
        }
        pathCurb(st0.left, st1.left, wp, crbC);
        pathCurb(st1.right, st0.right, wp, crbC);
      }
    }
    // Smoothing can pull a through-path a few centimetres away from the
    // end of its spur. Bridge just that small gap at the outside curb, plus mutual L-corner miters.
    cutEnds.forEach(function (cut, idxA) {
      var a = cut.section;
      pathEnds[cut.other].forEach(function (end) {
        [end.left, end.right].forEach(function (b) {
          var gap = Math.hypot(a[1][0] - b[1][0], a[1][2] - b[1][2]);
          if (gap <= 0.001 || gap >= 1.5 * curbW) return;
          curbStrip(a, b, curbWhite);
          // Fill the small wedge of exposed soil inside the new joint.
          mb.addTri(a[0], b[0], end.center, flagstoneRust, 12, [0, 1, 0]);
        });
      });
      for (var idxB = idxA + 1; idxB < cutEnds.length; idxB++) {
        var cutB = cutEnds[idxB];
        if (cut.other !== cutB.pathIndex || cutB.other !== cut.pathIndex) continue;
        if (cut.pathIndex >= 7 || cutB.pathIndex >= 7) continue;
        var bSec = cutB.section;
        var innerGap = Math.hypot(a[1][0] - bSec[1][0], a[1][2] - bSec[1][2]);
        if (innerGap > 0.16) continue;
        var midIn = [(a[1][0] + bSec[1][0]) * 0.5, (a[1][1] + bSec[1][1]) * 0.5, (a[1][2] + bSec[1][2]) * 0.5];
        var vAx = a[2][0] - midIn[0], vAz = a[2][2] - midIn[2];
        var vBx = bSec[2][0] - midIn[0], vBz = bSec[2][2] - midIn[2];
        var crossY = vBz * vAx - vBx * vAz;
        var sFirst = crossY >= 0 ? a : bSec;
        var sSecond = crossY >= 0 ? bSec : a;
        mb.addTri(midIn, sFirst[2], sSecond[2], curbWhite, 14, [0, 1, 0]);
        mb.addQuad(sFirst[3], sSecond[3], sSecond[2], sFirst[2], curbSide, 14);
      }
    });
    return { triangles: combineBuffers([], mb.triData), lines: new Float32Array(mb.lineData) };
  }

  function resolveBioAttachment(bio, bx, bz, crownIndex, usedSlotMap) {
    if ((bio.grupo_id !== 'flores' && bio.grupo_id !== 'frutos') || !bio.planta_id || !crownIndex) {
      return { attached: false, x: bx, y: computeTerrainElevation(bx, bz), z: bz };
    }
    var hostPins = crownIndex.get(bio.planta_id);
    if (!hostPins || !hostPins.length) {
      return { attached: false, x: bx, y: computeTerrainElevation(bx, bz), z: bz };
    }
    // Choose the nearest rendered host pin to the photo observation
    var bestCrown = null, bestPinIdx = 0, bestD = Infinity;
    for (var hp = 0; hp < hostPins.length; hp++) {
      var hc = hostPins[hp];
      if (!hc) continue;
      var hd = Math.hypot(hc.x - bx, hc.z - bz);
      if (hd < bestD) { bestD = hd; bestCrown = hc; bestPinIdx = hp; }
    }
    if (!bestCrown) {
      return { attached: false, x: bx, y: computeTerrainElevation(bx, bz), z: bz };
    }
    var isFlower = bio.grupo_id === 'flores';
    var slots = isFlower
      ? (bestCrown.flowerSlots && bestCrown.flowerSlots.length ? bestCrown.flowerSlots : bestCrown.fruitSlots)
      : (bestCrown.fruitSlots && bestCrown.fruitSlots.length ? bestCrown.fruitSlots : bestCrown.flowerSlots);
    var slotKey = bio.planta_id + '#' + bestPinIdx + ':' + bio.grupo_id;
    var used = usedSlotMap[slotKey] || [];
    var chosen = null;
    if (slots && slots.length) {
      var prefAngle = bestD > 0.08 ? Math.atan2(bz - bestCrown.z, bx - bestCrown.x) : (hashString01(bio.id) * Math.PI * 2);
      var bestSlotIdx = -1, bestAngDiff = Infinity;
      for (var si = 0; si < slots.length; si++) {
        if (used.indexOf(si) !== -1) continue;
        var diff = Math.abs(Math.atan2(Math.sin(slots[si].angle - prefAngle), Math.cos(slots[si].angle - prefAngle)));
        if (diff < bestAngDiff) { bestAngDiff = diff; bestSlotIdx = si; }
      }
      if (bestSlotIdx === -1) bestSlotIdx = used.length % slots.length;
      used.push(bestSlotIdx);
      usedSlotMap[slotKey] = used;
      chosen = slots[bestSlotIdx];
    } else {
      var fAng = hashString01(bio.id + '/slot') * Math.PI * 2;
      var fR = Math.max(0.14, bestCrown.tree.crownRadiusM * 0.65);
      chosen = {
        x: bestCrown.x + Math.cos(fAng) * fR,
        y: bestCrown.y + Math.max(0.16, bestCrown.tree.heightM * 0.68),
        z: bestCrown.z + Math.sin(fAng) * fR,
        angle: fAng,
        branchPt: [bestCrown.x, bestCrown.y + bestCrown.tree.heightM * 0.65, bestCrown.z],
        arch: bestCrown.tree.profile
      };
    }
    return {
      attached: true,
      crown: bestCrown,
      plantId: bio.planta_id,
      x: chosen.x,
      y: chosen.y,
      z: chosen.z,
      angle: chosen.angle,
      branchPt: chosen.branchPt,
      arch: chosen.arch
    };
  }

  // The comparison viewer shares the field geometry, pin selection and metre units.
  function buildSpecimenMesh(bio, options) {
    var flower = bio.grupo_id === 'flores';
    var draw = flower ? nature.addFlower : nature.addFruit;
    var mb = createMeshBuilder();
    mb.sites = [];
    var att = { attached: !options.whole && (!flower || !!bio.planta_id), x: 0, y: 0, z: 0, catalog: true };
    if (options.whole && bio.planta_id) {
      var crowns = indexPlantCrowns(options.plants, options.parsePins, options.year);
      var pins = crowns.get(bio.planta_id) || [];
      var sun = computeSunState(12, options.solarDate);
      var bx = Number(bio.mapa_x), bz = Number(bio.mapa_y);
      // Resolve the nearest tree before filling its branch slots.
      var host = resolveBioAttachment(bio, bx, bz, crowns, {}).crown;
      if (host) {
        host.hasBunch = !flower;
        renderBotanicalPlant3D(mb, host, sun.dir, bio.planta_id + '#' + pins.indexOf(host), sun.date);
        att = resolveBioAttachment(bio, bx, bz, crowns, {});
      }
    }
    draw(mb, att.x, att.y, att.z, bio.id, att);
    var vertices = combineBuffers([], mb.triData);
    var center = flower ? nature.flowerSite(bio.id, att.attached) : [0, 0, 0];
    // Fit the full bunch and stem for fruit, keeping small berries legible
    // even when the supporting leaves extend far beyond the photograph.
    var span = flower ? nature.flowerDiameter(bio.id) * 1.72 : 0;
    if (options.whole || !flower) {
      var low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
      for (var i = 0; i < vertices.length; i += 11) {
        for (var j = 0; j < 3; j++) {
          low[j] = Math.min(low[j], vertices[i+j]);
          high[j] = Math.max(high[j], vertices[i+j]);
        }
      }
      center = low.map(function (v, axis) { return (v + high[axis]) / 2; });
      span = Math.max(high[0]-low[0], high[1]-low[1], high[2]-low[2]) * 1.18;
    }
    if (!options.whole && !flower) {
      var diameter = nature.fruitDiameter(bio.id);
      var maxSpan = /uva/.test(bio.id) ? 0.17 : /banana/.test(bio.id) ? 0.58 : diameter * 3.2;
      span = clamp(span, diameter * 1.72, maxSpan);
      if (!/banana/.test(bio.id)) center = [0, Math.min(center[1], diameter * 0.24), 0];
    }
    var yaw = att.crown ? Math.atan2(att.x - att.crown.x, att.z - att.crown.z) : 0;
    return { triangles: vertices, lines: new Float32Array(mb.lineData), center: center, span: span, yaw: yaw };
  }

  function combineBuffers(ground, objects) {
    var buffer = new Float32Array(ground.length + objects.length);
    buffer.set(ground);
    if (objects.copyInto) objects.copyInto(buffer, ground.length);
    else buffer.set(objects, ground.length);
    return buffer;
  }

  // atelie_tools_and_benches, 10 cm elevations. Both walls taper in the scan.
  // Register each independently at the gate, keeping the measured sizes in metres.
  var SCANNED_ATELIE = {
    center: { x: 63.75, z: 10.90 },
    yaw: 0.475,
    rollingBench: { u: 3.70, width: 3.40, depth: 0.88, height: 1.04 },
    sawBench: { u: 1.94, width: 2.80, depth: 0.78, height: 0.86 },
    toolBoard: { u: 2.96, bottom: 1.24, width: 0.89, height: 1.32 },
    clampRail: { u: 4.88, height: 2.16, width: 0.98 },
    miterSaw: { u: 2.92, radius: 0.15 },
    discSander: { top: 1.15, radius: 0.10 }
  };

  function drawAtelieWorkshop(mb, aPt, yaw) {
    var scan = SCANNED_ATELIE;
    var oak = [0.51, 0.31, 0.18, 1], pine = [0.89, 0.68, 0.43, 1], walnut = [0.33, 0.19, 0.13, 1];
    var black = [0.09, 0.11, 0.14, 1], iron = [0.24, 0.29, 0.34, 1], steel = [0.78, 0.81, 0.80, 1];
    var yellow = [1, 0.69, 0.04, 1], red = [0.92, 0.12, 0.09, 1], blue = [0.08, 0.40, 0.73, 1];
    var edge = [0.13, 0.08, 0.05, 0.72];

    // u runs left to right as seen from the aisle. d projects into the room.
    function station(x, z, angle) {
      var cos = Math.cos(angle), sin = Math.sin(angle);
      function pt(u, h, d) {
        return aPt(x + u * cos - d * sin, 0.04 + h, z + u * sin + d * cos);
      }
      function box(u, h, d, w, height, depth, color, outline) {
        var p = pt(u, h, d);
        mb.addBox(p[0], p[1], p[2], w, height, depth, yaw + angle, color, color === oak || color === walnut || color === pine ? 23 : 0, outline);
      }
      // Thin tools against a board only need a front face.
      function strip(u, h, endU, endH, d, width, color) {
        var du = endU - u, dh = endH - h, scale = width / (2 * Math.hypot(du, dh));
        var dx = dh * scale, dy = -du * scale;
        mb.addQuad(pt(u + dx, h + dy, d), pt(endU + dx, endH + dy, d),
          pt(endU - dx, endH - dy, d), pt(u - dx, h - dy, d), color, 0);
      }
      function disc(u, h, d, radius, color) {
        var center = pt(u, h, d);
        for (var i = 0; i < 12; i++) {
          var a = i * Math.PI / 6, b = (i + 1) * Math.PI / 6;
          mb.addTri(center, pt(u + radius * Math.cos(a), h + radius * Math.sin(a), d),
            pt(u + radius * Math.cos(b), h + radius * Math.sin(b), d), color, 0);
        }
      }
      return { pt: pt, box: box, strip: strip, disc: disc };
    }
    var right = station(-2.54, -3.71, 0), left = station(3.70, 3.71, Math.PI);
    var center = station(0.26, 0.40, -Math.PI / 2);
    var bench = scan.rollingBench, sawBench = scan.sawBench;
    function top(wall, bench) {
      wall.box(bench.u, bench.height - 0.06, 0.06 + bench.depth / 2, bench.width, 0.06, bench.depth, oak, edge);
    }
    if (mb.catalog) mb.catalog.begin('benches');
    top(right, bench);
    top(left, sawBench);

    // Two wheeled cupboards flank open shelves under the slab.
    [-1, 1].forEach(function (side) {
      var u = bench.u + side * 1.29;
      right.box(u, 0.13, 0.50, 0.78, bench.height - 0.19, 0.79, walnut, edge);
      [-1, 1].forEach(function (door) {
        right.box(u + door * 0.19, 0.16, 0.91, 0.37, 0.79, 0.03, oak, edge);
        right.box(u + door * 0.05, 0.69, 0.94, 0.022, 0.12, 0.03, steel);
        [0.19, 0.81].forEach(function (d) {
          var p = right.pt(u + door * 0.30, 0, d);
          mb.addCylinder(p[0], p[1], p[2], 0.056, 0.056, 0.13, 5, iron, 0);
        });
      });
      right.box(bench.u, side < 0 ? 0.48 : 0.77, 0.49, 1.80, 0.045, 0.76, oak, edge);
      // The lower frame of the saw table is occluded in the scan.
      [0.14, 0.75].forEach(function (d) {
        left.box(sawBench.u + side * 1.28, 0, d, 0.09, sawBench.height - 0.06, 0.09, walnut, edge);
      });
    });
    left.box(sawBench.u, 0.19, 0.45, 2.56, 0.055, 0.67, oak, edge);
    right.box(4.06, 0.815, 0.58, 0.53, 0.14, 0.37, black, edge);
    right.box(4.06, 0.88, 0.77, 0.13, 0.05, 0.02, yellow);
    for (var i = 0; i < 4; i++) {
      right.box(3.89, bench.height + i * 0.05, 0.67, 1.57 - i * 0.055, 0.05, 0.46 - i * 0.04, pine, edge);
      left.box(1.70, sawBench.height + i * 0.025, 0.54, 1.38 - i * 0.10, 0.025, 0.30, pine, edge);
    }

    if (mb.catalog) mb.catalog.end('benches');
    if (mb.catalog) mb.catalog.begin('fans');
    // Fan cages, radial spokes and swept blades, one above the other on the bench.
    function fan(u, h, d, r, rim) {
      function polar(a, radius, depth) {
        return right.pt(u + radius * Math.cos(a), h + radius * Math.sin(a), depth);
      }
      for (var k = 0; k < 16; k++) {
        var a = k * Math.PI / 8, b = a + Math.PI / 8;
        mb.addQuad(polar(a, r, d - 0.08), polar(b, r, d - 0.08), polar(b, r, d), polar(a, r, d), rim, 0);
        mb.addLine(polar(a, r, d), polar(b, r, d), rim);
        mb.addLine(polar(a, r, d), right.pt(u, h, d + 0.025), rim);
        if (k % 4 === 0) {
          mb.addQuad(right.pt(u, h, d - 0.04), polar(a, r * 0.90, d - 0.04),
            polar(a + 0.64, r * 0.87, d - 0.04), polar(a + 0.8, r * 0.45, d - 0.04), iron, 0);
        }
      }
      right.disc(u, h, d + 0.026, 0.045, rim);
    }
    right.box(3.18, 1.84, 0.065, 0.08, 0.37, 0.09, iron);
    right.box(3.18, 2.12, 0.13, 0.08, 0.11, 0.26, iron);
    fan(3.18, 2.17, 0.34, 0.21, black);
    right.box(2.82, bench.height, 0.58, 0.27, 0.035, 0.24, iron);
    right.box(2.82, bench.height + 0.035, 0.58, 0.065, 0.26, 0.075, iron);
    fan(2.82, 1.38, 0.69, 0.194, steel);

    if (mb.catalog) mb.catalog.end('fans');
    // Closed four-leaf shutters behind the work surfaces.
    function shutters(wall, start, width, bottom, height) {
      wall.box(start + width / 2, bottom, 0.02, width, height, 0.04, [0.48, 0.34, 0.29, 1], edge);
      for (var j = 0; j < 4; j++) {
        var u = start + width * j / 4;
        for (var y = bottom + 0.04; y < bottom + height; y += 0.056) {
          wall.strip(u, y, u + width / 4, y, 0.045, 0.012, walnut);
        }
        wall.box(u, bottom, 0.055, 0.038, height, 0.045, oak, edge);
      }
      wall.box(start + width, bottom, 0.055, 0.038, height, 0.045, oak, edge);
    }
    shutters(right, 3.82, 1.55, 0.84, 1.28);
    shutters(left, 0.52, 1.94, 0.91, 1.26);

    // Tape measure, square and screwdrivers to the left of the shutters.
    right.box(3.22, 1.28, 0.035, 1.0, 0.57, 0.07, walnut, edge);
    right.disc(3.59, 1.66, 0.11, 0.09, yellow);
    right.disc(3.59, 1.66, 0.115, 0.055, black);
    right.strip(3.24, 1.40, 3.24, 1.65, 0.09, 0.027, black);
    right.strip(3.24, 1.40, 3.46, 1.40, 0.09, 0.027, black);
    right.strip(3.24, 1.65, 3.46, 1.40, 0.09, 0.022, black);
    for (i = 0; i < 5; i++) {
      var x = 2.84 + i * 0.068;
      right.strip(x, 1.37, x, 1.70, 0.09, 0.012, steel);
      right.strip(x, 1.57, x, 1.72, 0.10, 0.041, i % 2 ? yellow : black);
    }
    var rail = scan.clampRail;
    right.box(rail.u, rail.height - 0.02, 0.11, rail.width, 0.04, 0.08, walnut);
    for (i = 0; i < 15; i++) {
      var u = rail.u - 0.44 + i * 0.063, h = rail.height;
      var grip = i < 3 ? blue : i < 9 ? black : i < 12 ? red : iron;
      right.strip(u, h + 0.036, u - 0.022, h - (i < 3 ? 0.2 : 0.12), 0.17, 0.031, grip);
      right.strip(u - 0.022, h + 0.018, u + 0.024, h + 0.018, 0.175, 0.029, i < 3 ? yellow : steel);
      right.strip(u - 0.024, h - 0.04, u + 0.024, h - 0.04, 0.175, 0.017, grip);
    }
    // Paints, glues and spray cans in the tall narrow rack beside the gate.
    [5.47, 6.17].forEach(function (u) { right.box(u, 0.58, 0.14, 0.035, 1.66, 0.28, oak); });
    var paints = [blue, red, pine, steel, yellow, iron];
    [0.58, 0.88, 1.17, 1.42, 1.76, 1.96].forEach(function (y, row) {
      right.box(5.82, y, 0.14, 0.68, 0.034, 0.28, pine, edge);
      for (var j = 0; j < 5; j++) {
        var p = right.pt(5.56 + j * 0.13, y + 0.034, 0.18);
        var height = (row === 3 ? 0.19 : 0.095) + (j + row) % 3 * 0.023;
        mb.addCylinder(p[0], p[1], p[2], 0.052, 0.049, height, 5, paints[(row + j) % paints.length], 0);
        right.strip(5.515 + j * 0.13, y + 0.10, 5.605 + j * 0.13, y + 0.10, 0.234, 0.041, steel);
      }
    });

    if (mb.catalog) mb.catalog.begin('tool-board');
    // Black tool board. Open jaws and ring ends distinguish the spanners.
    var board = scan.toolBoard;
    left.box(board.u, board.bottom, 0.045, board.width, board.height, 0.09, black, edge);
    function wrench(u, h, length, horizontal) {
      function stroke(x, y, a, b, w) {
        if (horizontal) left.strip(u + y, h - x, u + b, h - a, 0.112, w, steel);
        else left.strip(u + x, h + y, u + a, h + b, 0.112, w, steel);
      }
      stroke(0, 0, 0, length, 0.013);
      [-1, 1].forEach(function (s) {
        stroke(0, 0, s * 0.016, -0.023, 0.011);
        stroke(0, length, s * 0.013, length + 0.013, 0.009);
        stroke(s * 0.013, length + 0.013, 0, length + 0.026, 0.009);
      });
    }
    for (i = 0; i < 6; i++) wrench(2.56 + i * 0.049, 1.90, 0.16 - i * 0.009, false);
    for (i = 0; i < 4; i++) wrench(2.76, 1.57 + i * 0.065, 0.12 + i * 0.012, true);
    wrench(2.68, 1.53, 0.16, false);
    // Hacksaw with an open frame, hand saw and blue-handled clamp.
    left.strip(2.83, 2.31, 2.94, 1.94, 0.12, 0.019, pine);
    left.strip(2.94, 1.94, 3.02, 1.94, 0.12, 0.019, pine);
    left.strip(3.02, 1.94, 2.93, 2.31, 0.12, 0.008, steel);
    left.strip(2.82, 2.30, 2.93, 2.32, 0.12, 0.024, pine);
    left.strip(2.82, 2.31, 2.90, 2.40, 0.12, 0.035, red);
    left.strip(2.90, 2.40, 2.93, 2.32, 0.12, 0.019, pine);
    mb.addQuad(left.pt(3.045, 2.12, 0.11), left.pt(3.08, 2.12, 0.11),
      left.pt(3.11, 2.42, 0.11), left.pt(3.02, 2.42, 0.11), steel, 0);
    left.strip(3.063, 1.94, 3.063, 2.14, 0.12, 0.032, oak);
    left.strip(3.25, 1.83, 3.25, 2.07, 0.12, 0.014, steel);
    [1.92, 2.07].forEach(function (y) { left.strip(3.25, y, 3.35, y, 0.12, 0.018, steel); });
    left.strip(3.35, 1.79, 3.35, 1.93, 0.12, 0.032, blue);

    if (mb.catalog) mb.catalog.end('tool-board');
    if (mb.catalog) mb.catalog.begin('miter-saw');
    // Miter saw with a rotating base, fence, pivot arm and vertical blade.
    var saw = scan.miterSaw, base = left.pt(saw.u, sawBench.height, 0.57);
    mb.addCylinder(base[0], base[1], base[2], 0.24, 0.22, 0.13, 10, iron, 0);
    left.box(saw.u, 0.96, 0.48, 0.58, 0.035, 0.33, steel, edge);
    left.box(saw.u, 0.995, 0.42, 0.58, 0.06, 0.03, iron);
    left.box(saw.u, 0.94, 0.81, 0.067, 0.045, 0.37, yellow, edge);
    mb.addBranch(left.pt(saw.u, 0.94, 0.35), left.pt(saw.u, 1.30, 0.56), 0.06, 0.045, 5, iron);
    left.box(saw.u + 0.07, 1.23, 0.55, 0.16, 0.14, 0.20, yellow, edge);
    left.box(saw.u, 1.37, 0.67, 0.048, 0.055, 0.31, yellow, edge);
    left.box(saw.u, 1.42, 0.79, 0.05, 0.09, 0.045, black);
    left.box(saw.u, 1.49, 0.69, 0.06, 0.042, 0.25, yellow, edge);
    var blade = station(3.70 - saw.u, 3.71 - 0.67, -Math.PI / 2);
    blade.disc(0, 1.26, 0.01, saw.radius, steel);
    blade.disc(0, 1.26, 0.016, 0.036, black);
    function guard(angle, d) {
      return blade.pt(0.166 * Math.cos(angle), 1.26 + 0.166 * Math.sin(angle), d);
    }
    for (i = 0; i < 8; i++) {
      var a = i * Math.PI / 8, b = a + Math.PI / 8;
      mb.addQuad(guard(a, 0.04), guard(b, 0.04), guard(b, -0.04), guard(a, -0.04), yellow, 0);
      mb.addLine(guard(a, 0.04), guard(b, 0.04), edge);
    }

    if (mb.catalog) mb.catalog.end('miter-saw');
    // Disc sander fixed to the central timber upright, facing the gates.
    var sander = scan.discSander;
    center.box(0, 0, -0.13, 0.26, 4.76, 0.26, walnut, edge);
    if (mb.catalog) mb.catalog.begin('disc-sander');
    center.box(0, sander.top - 0.075, 0.18, 0.56, 0.075, 0.38, oak, edge);
    center.box(0, sander.top, 0.16, 0.40, 0.22, 0.28, iron, edge);
    center.box(-0.08, 1.37, 0.14, 0.22, 0.045, 0.31, yellow);
    center.disc(-0.08, 1.27, 0.31, sander.radius + 0.018, black);
    center.disc(-0.08, 1.27, 0.32, sander.radius, pine);
    center.box(-0.08, 1.22, 0.39, 0.25, 0.022, 0.13, steel, edge);
    center.box(0.12, 1.24, 0.31, 0.034, 0.05, 0.026, red);
    if (mb.catalog) mb.catalog.end('disc-sander');
  }

  // The two scans are in independent frames. Fit the masonry and deck to
  // the existing roof, with the open hall and closed room from the owner.
  function drawCasinha(mb, pt, yaw, windows, glass, glassFlag) {
    var scan = SCANNED_EXTERIOR_ZONES.casinha;
    var earth = [0.73, 0.46, 0.31, 1], clay = [0.82, 0.39, 0.16, 1], sand = [0.82, 0.68, 0.51, 1];
    var wood = [0.48, 0.29, 0.17, 1], dark = [0.28, 0.17, 0.115, 1], oak = [0.63, 0.40, 0.23, 1];
    var cream = [0.94, 0.91, 0.79, 1], iron = [0.10, 0.13, 0.14, 1], green = [0.09, 0.32, 0.18, 1];
    var line = [0.17, 0.11, 0.08, 0.55], blue = [0.09, 0.41, 0.78, 1];

    function box(x, y, z, w, h, d, color, ink) {
      var p = pt(x, y, z);
      var material = color === clay || color === earth ? 21 : color === wood || color === oak ? 22 : 0;
      mb.addBox(p[0], p[1], p[2], w, h, d, yaw, color, material, ink);
    }
    // Each wall runs left to right when seen from outside. Leave real voids
    // between the jambs, with recessed glazing only for the window openings.
    function wall(x, z, dx, dz, width, height, color, openings, texture) {
      function at(u, y, out) { return pt(x + dx * u - dz * out, y, z + dz * u + dx * out); }
      function panel(start, end, y0, y1, face, depth, shade) {
        if (end <= start || y1 <= y0) return;
        var back = face - depth;
        var a = at(start, y0, face), b = at(end, y0, face), c = at(end, y1, face), d = at(start, y1, face);
        var e = at(start, y0, back), f = at(end, y0, back), g = at(end, y1, back), h = at(start, y1, back);
        var mat = shade === cream ? 0 : texture === 'earth' ? 21 : 22;
        mb.addQuad(a, b, c, d, shade, mat);
        mb.addQuad(f, e, h, g, shade, mat);
        mb.addQuad(e, a, d, h, shade, mat);
        mb.addQuad(b, f, g, c, shade, mat);
        mb.addQuad(d, c, g, h, shade, mat);
        mb.addQuad(e, f, b, a, shade, mat);
      }
      function solid(a, b, bottom, top) {
        panel(a, b, bottom, top, 0, 0.12, color);
        if (texture === 'timber') {
          for (var u = a + 0.115; u < b; u += 0.115) mb.addLine(at(u, bottom, 0.005), at(u, top, 0.005), line);
        }
      }
      var start = 0;
      openings.forEach(function (opening) {
        var a = opening[0], b = opening[1], low = opening[2], high = opening[3], cols = opening[4];
        solid(start, a, 0.04, height);
        solid(a, b, 0.04, low);
        solid(a, b, high, height);
        panel(a - 0.04, a, low, high, 0.03, 0.18, cream);
        panel(b, b + 0.04, low, high, 0.03, 0.18, cream);
        panel(a - 0.04, b + 0.04, high, high + 0.04, 0.03, 0.18, cream);
        if (cols) {
          panel(a - 0.04, b + 0.04, low - 0.04, low, 0.06, 0.20, cream);
          for (var j = 1; j < cols; j++) {
            var u = lerp(a, b, j / cols);
            panel(u - 0.012, u + 0.012, low, high, 0, 0.10, cream);
          }
          for (var k = 1; k < opening[5]; k++) {
            var y = lerp(low, high, k / opening[5]);
            panel(a, b, y - 0.01, y + 0.01, 0, 0.10, cream);
          }
          windows.push([at(a, low, -0.05), at(b, low, -0.05), at(b, high, -0.05), at(a, high, -0.05), glass, glassFlag]);
        }
        start = b;
      });
      solid(start, width, 0.04, height);
    }

    // Side entry under the west eave, with a one-metre setback to the door.
    var west = -3.95 + scan.hallWidth;
    wall(-3.95, 3.25, 1, 0, 3.50, 2.16, earth, [], 'earth');
    wall(west, 0.35, 0, 1, 2.78, 2.16, earth, [scan.roomDoor], 'earth');
    // The mapped fig at local (-0.65, 1.60) remains outside the room.
    wall(-1.07, 3.13, 0, -1, 2.78, 2.16, earth, [scan.highWindow], 'earth');
    wall(-1.19, 0.35, -1, 0, 1.64, 2.49, wood, [scan.kitchenWindow], 'timber');
    [west, -1.07].forEach(function (x) {
      mb.addTri(pt(x, 2.16, 0.35), pt(x, 2.16, 3.25), pt(x, 2.50, 0.35), earth, 21);
    });
    // Open door leaf, handle and a small toilet against the far wall.
    box(west + 0.60, 0.06, 1.04, 0.92, 1.95, 0.04, oak, line);
    box(west + 0.95, 0.98, 1.09, 0.10, 0.03, 0.07, iron);
    var porcelain = [0.94, 0.96, 0.95, 1], steel = [0.58, 0.66, 0.69, 1];
    box(-1.65, 0.44, 3.01, 0.40, 0.38, 0.18, porcelain, line);
    box(-1.65, 0.82, 3.01, 0.42, 0.035, 0.20, cream);
    var bowl = pt(-1.65, 0.04, 2.71);
    mb.addCylinder(bowl[0], bowl[1], bowl[2], 0.135, 0.18, 0.33, 9, porcelain, 0);
    mb.addOrganicOval(bowl[0], bowl[1] + 0.34, bowl[2], 0.21, 0.09, 0.29, porcelain, 0);
    mb.addOrganicOval(bowl[0], bowl[1] + 0.413, bowl[2], 0.14, 0.025, 0.20, steel, 0);

    // Slender timber frame across the open gables, without opaque infill.
    [-3.89, -1.62, 3.89].forEach(function (x) {
      box(x, 0.04, -3.16, 0.12, 2.12, 0.12, wood, line);
      if (x > 0) box(x, 0.04, 3.18, 0.12, 2.12, 0.12, wood, line);
      mb.addBranch(pt(x, 2.12, -3.19), pt(x, 2.45, 0.38), 0.07, 0.07, 6, wood);
      mb.addBranch(pt(x, 2.45, 0.38), pt(x, 2.12, 3.20), 0.07, 0.07, 6, wood);
    });
    box(0, 2.36, 0.38, 7.90, 0.135, 0.16, wood, line);
    box(0, 2.04, -3.16, 7.90, 0.12, 0.14, wood, line);
    box(1.69, 2.04, 3.18, 4.40, 0.12, 0.14, wood, line);

    if (mb.catalog) mb.catalog.begin('bird-wall');
    // Ochre relief beside the tap. Three rows of recessed green bottle ends
    // and small painted birds, sampled from the side-walk elevation.
    box(-3.20, 0.04, 3.29, 1.50, 2.04, 0.08, clay, line);
    [9, 4, 3].forEach(function (count, row) {
      for (var i = 0; i < count; i++) {
        var x = -3.20 + (i - (count - 1) / 2) * [0.15, 0.32, 0.40][row], y = 0.82 + row * 0.36;
        var p = pt(x, y, 3.335);
        mb.addLowPolySphere(p[0], p[1], p[2], 0.032, 0.078, 0.018, 3, 5, green, 0);
      }
    });
    function bird(x, y, side, plumage, wing) {
      function p(u, v, depth) { return pt(x + u * side, y + v, 3.34 + depth); }
      var body = p(0, 0, 0), head = p(0.066, 0.054, 0);
      mb.addLowPolySphere(body[0], body[1], body[2], 0.084, 0.047, 0.012, 3, 6, plumage, 0);
      mb.addLowPolySphere(head[0], head[1], head[2], 0.038, 0.038, 0.013, 3, 5, plumage, 0);
      mb.addTri(p(-0.06, 0, 0), p(-0.18, -0.10, 0), p(-0.03, -0.03, 0), wing, 0);
      mb.addTri(p(0.03, 0.02, 0.016), p(-0.10, 0, 0.016), p(-0.03, -0.04, 0.016), wing, 0);
      mb.addTri(p(0.09, 0.06, 0), p(0.09, 0.04, 0), p(0.15, 0.04, 0), iron, 0);
    }
    bird(-3.75, 1.33, 1, blue, iron);
    bird(-3.47, 1.08, 1, [0.74, 0.12, 0.07, 1], iron);
    bird(-3.29, 1.63, 1, green, cream);
    bird(-2.94, 1.62, -1, [0.99, 0.78, 0.08, 1], green);
    bird(-3.05, 1.34, -1, blue, cream);
    bird(-2.71, 1.31, 1, iron, cream);
    box(-3.20, 2.08, 3.32, 1.60, 0.09, 0.16, dark, line);
    // Hanging pots below the top beam and the timber planter by the tap.
    [-3.62, -3.20, -2.78].forEach(function (x) {
      var pot = pt(x, 1.88, 3.43);
      mb.addCylinder(pot[0], pot[1], pot[2], 0.066, 0.106, 0.15, 7, dark, 0);
      mb.addLine(pt(x, 2.03, 3.43), pt(x, 2.10, 3.38), line);
      for (var j = -2; j <= 2; j++) {
        var tip = pt(x + j * 0.069, 2.06 - 0.08 * Math.abs(j), 3.52);
        mb.addTri(pt(x - 0.04, 2.02, 3.5), pt(x + 0.04, 2.04, 3.5), tip, green, 0);
      }
    });
    box(-1.96, 0.04, 3.47, 0.87, 0.61, 0.41, wood, line);
    for (var j = 0; j < 9; j++) {
      var stem = pt(-2.32 + j * 0.09, 0.66, 3.47);
      mb.addLowPolySphere(stem[0], stem[1] + 0.04, stem[2], 0.11, 0.13 + j % 3 * 0.05, 0.14, 3, 5,
        j % 2 ? green : [0.29, 0.48, 0.17, 1], 0);
    }
    box(-1.35, 0.22, 3.30, 0.027, 1.94, 0.03, cream);
    mb.addBranch(pt(-1.35, 1.02, 3.30), pt(-1.20, 1.02, 3.42), 0.019, 0.019, 5, iron);

    if (mb.catalog) mb.catalog.end('bird-wall');
    // The front screen continues past the room to shelter the fig.
    box(-0.75, 0.04, 1.60, 0.61, 0.012, 1.10, dark);
    box(-0.45, 0.04, 1.60, 0.05, 0.12, 1.13, oak);
    // Pale irregular mosaic under the kitchen and narrow boards on the deck.
    var tiles = [[0.72, 0.69, 0.63, 1], [0.64, 0.61, 0.55, 1], [0.75, 0.72, 0.67, 1]];
    stone.partition(19, 12, 142340, false).forEach(function (poly, index) {
      var points = poly.map(function (pair) { return pt(-3.95 + pair[0] * 5.60, 0.048, 0.35 - pair[1] * 3.60); });
      for (var i = 2; i < points.length; i++) mb.addTri(points[0], points[i - 1], points[i], tiles[index % 3], 11);
      for (var j = 0; j < points.length; j++) mb.addLine(points[j], points[(j + 1) % points.length], line);
    });

    for (var k = 0; k < 20; k++) {
      var x = 1.65 + k * 0.115;
      mb.addQuad(pt(x, 0.048, 3.25), pt(x + 0.112, 0.048, 3.25), pt(x + 0.112, 0.048, -3.25),
        pt(x, 0.048, -3.25), k % 3 ? oak : wood, 22);
    }

    // Keep an uninterrupted entry from the east pavement to the laundry deck.
    var gap = scan.verandaEntry;
    function railing(x0, z0, x1, z1, count) {
      var w = x1 - x0 + 0.11, d = z1 - z0 + 0.11;
      box((x0 + x1) / 2, 0.04, (z0 + z1) / 2, w, 0.12, d, sand);
      box((x0 + x1) / 2, 0.88, (z0 + z1) / 2, w, 0.075, d, oak, line);
      for (var i = 0; i < count; i++) {
        var t = i / (count - 1);
        box(lerp(x0, x1, t), 0.16, lerp(z0, z1, t), 0.115, 0.72, 0.115, sand, line);
      }
    }
    railing(1.57, -3.16, 3.86, -3.16, scan.verandaBalusters - 5);
    railing(3.86, -3.04, 3.86, gap[0] - 0.06, 3);
    railing(3.86, gap[1] + 0.06, 3.86, 0.25, 2);
    if (mb.catalog) mb.catalog.begin('kitchen');
    // Stone worktops, four burners and a short return into the room.
    box(0.06, 0.05, -2.76, 2.47, 0.77, 0.57, clay, line);
    box(0.06, 0.82, -2.76, 2.55, 0.065, 0.63, cream, line);
    box(-0.96, 0.05, -2.17, 0.43, 0.77, 0.61, earth, line);
    box(-0.96, 0.82, -2.13, 0.51, 0.065, 0.63, cream, line);
    // Two courses of angled bottles embedded in the low counter wall.
    for (k = 0; k < 8; k++) {
      var bx = 0.22 + k % 4 * 0.27, by = k < 4 ? 0.24 : 0.52;
      mb.addBranch(pt(bx, by, -2.46), pt(bx + 0.07, by + 0.15, -2.46), 0.032, 0.024, 5, green);
    }
    box(-0.39, 0.885, -2.76, 0.56, 0.02, 0.52, iron);
    for (k = 0; k < scan.burners; k++) {
      var p = pt(-0.52 + k % 2 * 0.26, 0.905, k < 2 ? -2.88 : -2.64);
      mb.addCylinder(p[0], p[1], p[2], 0.092, 0.089, 0.018, 8, sand, 0);
      mb.addCylinder(p[0], p[1] + 0.018, p[2], 0.068, 0.068, 0.01, 8, iron, 0);
    }
    box(-2.64, 0.05, -2.66, 1.13, 0.77, 0.84, earth, line);
    box(-2.64, 0.82, -2.66, 1.20, 0.065, 0.90, cream, line);
    box(-2.64, 0.885, -2.66, 0.71, 0.013, 0.51, steel);
    box(-2.64, 0.898, -2.66, 0.65, 0.005, 0.45, [0.25, 0.32, 0.34, 1]);
    mb.addBranch(pt(-2.64, 0.885, -2.99), pt(-2.64, 1.23, -2.99), 0.023, 0.021, 6, steel);
    mb.addBranch(pt(-2.64, 1.23, -2.99), pt(-2.64, 1.21, -2.74), 0.021, 0.021, 6, steel);

    if (mb.catalog) mb.catalog.end('kitchen');
    // Laundry on the timber deck. Viewed from the kitchen the top-loader
    // is on the left, with the tanque and detergent rack on its right.
    wall(3.21, 0.35, -1, 0, 1.56, 2.46, wood, [], 'timber');
    wall(3.95, 3.18, 0, -1, 2.56, 2.16, wood, [scan.deckWindow], 'timber');
    if (mb.catalog) mb.catalog.begin('laundry');
    var washer = scan.washer, lid = 0.048 + washer.height;
    box(washer.x, 0.048, 0, washer.width, washer.height - 0.055, washer.depth, porcelain, line);
    box(washer.x, lid - 0.055, 0, 0.65, 0.055, 0.61, cream, line);
    box(washer.x, lid, -0.046, 0.56, 0.018, 0.42, iron);
    box(washer.x, lid + 0.018, -0.046, 0.49, 0.006, 0.36, [0.21, 0.36, 0.42, 1]);
    box(washer.x, lid, 0.215, 0.62, 0.065, 0.11, steel);
    box(washer.x - 0.11, lid + 0.016, 0.156, 0.13, 0.033, 0.01, iron);
    for (k = 0; k < 3; k++) {
      var knob = pt(washer.x + 0.02 + k * 0.09, lid + 0.065, 0.21);
      mb.addCylinder(knob[0], knob[1], knob[2], 0.03, 0.027, 0.019, 8, k ? porcelain : blue, 0);
    }
    var tub = scan.tanque;
    box(tub.x, 0.05, 0.12, 0.24, 0.57, 0.22, sand);
    box(tub.x, 0.61, 0.01, tub.width, 0.05, 0.58, porcelain);
    box(tub.x, 0.66, 0.09, 0.07, 0.007, 0.07, iron);
    [-1, 1].forEach(function (side) {
      box(tub.x + side * 0.26, 0.66, 0.01, 0.04, 0.23, 0.58, porcelain);
      box(tub.x, 0.66, 0.01 + side * 0.27, 0.49, 0.23, 0.04, porcelain);
    });
    for (k = 0; k < 6; k++) box(tub.x, 0.68 + k * 0.035, -0.08 - k * 0.028, 0.48, 0.037, 0.036, cream);
    mb.addBranch(pt(tub.x, 1.09, 0.35), pt(tub.x, 1.09, 0.08), 0.017, 0.017, 6, steel);
    mb.addBranch(pt(tub.x, 1.09, 0.08), pt(tub.x, 1.00, 0.08), 0.017, 0.017, 6, steel);
    box(tub.x, 1.29, 0.19, 0.64, 0.045, 0.30, oak, line);
    [porcelain, blue, green].forEach(function (col, index) {
      var bottle = pt(1.94 + index * 0.15, 1.335, 0.19);
      mb.addCylinder(bottle[0], bottle[1], bottle[2], 0.067, 0.058, 0.26 - index * 0.03, 7, col, 0);
      mb.addCylinder(bottle[0], bottle[1] + 0.26 - index * 0.03, bottle[2], 0.031, 0.027, 0.044, 6, cream, 0);
    });
    // Wall hook and the blue basin beside the detergent shelf.
    mb.addBranch(pt(1.73, 1.65, 0.35), pt(1.73, 1.65, -0.08), 0.014, 0.014, 5, iron);
    function rim(i, r, z) {
      var angle = Math.PI * i / 6;
      return pt(1.73 + r * Math.cos(angle), 1.45 + r * Math.sin(angle), z);
    }
    for (k = 0; k < 12; k++) {
      mb.addQuad(rim(k, 0.21, -0.08), rim(k + 1, 0.21, -0.08),
        rim(k + 1, 0.15, 0.04), rim(k, 0.15, 0.04), blue, 0);
      mb.addTri(pt(1.73, 1.45, 0.04), rim(k, 0.15, 0.04), rim(k + 1, 0.15, 0.04), blue, 0);
      mb.addLine(rim(k, 0.21, -0.08), rim(k + 1, 0.21, -0.08), steel);
    }
    if (mb.catalog) mb.catalog.end('laundry');
  }

  // Close-range riparian reserve trees just beyond Limite Oeste (seated on the true SfM sloped riverbank!).
  function drawReserve(mb) {
    var bark = [0.29, 0.21, 0.15, 1];
    for (var i = 0; i < 55; i++) {
      var seed = hashString01('reserve-' + i);
      var far = i < 20;
      var x = far ? 49 + i * 3.35 : 57 + (i - 20) * 1.35;
      var z = far ? -15 + seed * 6 : -6 + seed * 6;
      var baseY = SURROUNDINGS_TOPOLOGY.computeElevation(x, z);
      var height = (far ? 10 : 5.6) + 3.2 * Math.sin(i * 7.2) + 2.8 * seed;
      var r = far ? 4.9 : 1.6 + seed;
      var shade = far ? [0.15, 0.34 + seed * 0.13, 0.29, 1] : [0.16 + seed * 0.1, 0.34 + seed * 0.21, 0.18, 1];
      var tip = [x + seed - 0.5, baseY + height, z];
      mb.addBranch([x, baseY - 0.3, z], tip, 0.14, 0.065, 5, bark);
      if (far) mb.addLeafCluster(tip[0], tip[1], z, r, r * 0.84, r, i, seed * 0.31, shade, [0.52, 0.69, 0.27, 1]);
      if (!far) {
        nature.addSprays(mb, i % 2 ? 'myrtle' : 'pinnate', tip, [r * 1.22, r, r * 1.22], i, seed, 0, 0);
        nature.addSprays(mb, 'broad', [x, baseY + 0.55, 1 + seed], [1.32, 1.35, 1.18], i, seed, 0, 0.13);
        var fork = [x + 1.15, baseY + height * 0.57, z - 0.45];
        mb.addBranch([x, baseY + height * 0.27, z], fork, 0.07, 0.035, 4, bark);
        nature.addSprays(mb, 'pitanga', fork, [1.55, 1.72, 1.51], i + seed, seed, 0, 0.08);
      }
    }
  }

  // --- Build Complete 3D Paraíso Diorama World ---
  function getStructureTargets() {
    return [
      { type: 'structure', id: 'dome', label: 'Domo • Estufa (Ø 6m)', x: 100.15, y: computeTerrainElevation(100.15, 18.85) + 3.2, z: 18.85, color: '#4ade80' },
      { type: 'structure', id: 'main-house', label: 'Casa A-Frame (3 Pisos • 13 Painéis)', x: 91.85, y: computeTerrainElevation(91.4, 29.8) + 6.9, z: 22.75, color: '#10b981' },
      { type: 'structure', id: 'atelie', label: 'Ateliê & Dome-Builder (5,0m)', x: 63.75, y: computeTerrainElevation(63.75, 10.9) + 5.25, z: 10.9, color: '#c084fc' },
      { type: 'structure', id: 'tile-dome-wip', label: 'Domo de Telhas Antigas (Ø 5m • WIP)', x: 66.0, y: computeTerrainElevation(66.0, 22.55) + 2.6, z: 22.55, color: '#eab308' },
      { type: 'structure', id: 'pergolado-bambu', label: 'Pergolado & Deck', x: 105.35, y: computeTerrainElevation(105.35, 17.85) + 2.85, z: 17.85, color: '#f59e0b' },
      { type: 'structure', id: 'bamboo-structure', label: 'Bambu & Redes', x: 105.0, y: computeTerrainElevation(105.0, 10.0) + 4.0, z: 10.0, color: '#84cc16' },
      { type: 'structure', id: 'wip-pond', label: 'Lago de Pedra', x: 98.1, y: computeTerrainElevation(98.1, 10.1) + 0.8, z: 10.1, color: '#38bdf8' },
      { type: 'structure', id: 'house-drainage', label: 'Drenagem & Calhas → Lago', x: 95.7, y: computeTerrainElevation(95.7, 16.5) + 0.65, z: 16.5, color: '#38bdf8' },
      { type: 'structure', id: 'little-house', label: 'Casinha', x: 79.35, y: computeTerrainElevation(79.35, 9.75) + 3.9, z: 9.75, color: '#f59e0b' },
      { type: 'structure', id: 'half-moon-campfire', label: 'Fogueira & Meia-Lua', x: 70.65, y: computeTerrainElevation(70.65, 13.85) + 1.4, z: 13.85, color: '#fb923c' },
      { type: 'structure', id: 'deposito-madeira', label: 'Depósito', x: 48.68, y: computeTerrainElevation(48.68, 15.0) + 3.2, z: 15.0, color: '#fb923c' }
    ];
  }

  // Named parts share geometry with their containing structure. Keep these
  // separate from pick targets so browsing them never adds markers to the map.
  function getCatalogParts() {
    var parts = SCANNED_HOUSE_INTERIOR.wallInstruments.map(function (item) {
      return { id: item.id, label: item.label, parent: 'main-house', yaw: 1.28 };
    });
    (SCANNED_HOUSE_INTERIOR.interiorPosts || []).forEach(function (item) {
      parts.push({ id: item.id, label: item.label, parent: 'main-house' });
    });
    (SCANNED_HOUSE_INTERIOR.interiorFurniture || []).forEach(function (item) {
      parts.push({ id: item.id, label: item.label, parent: 'main-house' });
    });
    (SCANNED_HOUSE_INTERIOR.kitchenTableProps || []).forEach(function (item) {
      parts.push({ id: item.id, label: item.label, parent: 'main-house' });
    });
    return parts.concat([
      { id: 'conference-passes', label: 'Credenciais de conferências', parent: 'main-house', yaw: 3.1 },
      { id: 'daybed', label: 'Chaise de vime', parent: 'main-house' },
      { id: 'doghouse', label: 'Casinha da Maya', parent: 'main-house' },
      { id: 'benches', label: 'Bancadas de trabalho', parent: 'atelie' },
      { id: 'fans', label: 'Ventiladores', parent: 'atelie' },
      { id: 'tool-board', label: 'Painel de ferramentas', parent: 'atelie', yaw: 3.3 },
      { id: 'miter-saw', label: 'Serra de esquadria', parent: 'atelie', yaw: 3.6 },
      { id: 'disc-sander', label: 'Lixadeira de disco', parent: 'atelie', yaw: 1.2 },
      { id: 'bird-wall', label: 'Painel de pássaros', parent: 'little-house' },
      { id: 'kitchen', label: 'Cozinha aberta', parent: 'little-house' },
      { id: 'laundry', label: 'Lavanderia · tanque e máquina', parent: 'little-house', yaw: 3.5 },
      { id: 'bamboo-organ', label: 'Órgão de bambu e pedras' },
      { id: 'garage-wall', label: 'Muro de basalto' },
      { id: 'suspended-arbor', label: 'Caramanchão da garagem' }
    ]);
  }

  function fitCatalogMesh(triangles, lines, yaw) {
    if (!triangles.length) return null;
    var low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    function include(buffer, stride) {
      for (var i = 0; i < buffer.length; i += stride) {
        for (var j = 0; j < 3; j++) {
          low[j] = Math.min(low[j], buffer[i+j]);
          high[j] = Math.max(high[j], buffer[i+j]);
        }
      }
    }
    include(triangles, 11);
    include(lines, 7);
    var center = low.map(function (v, axis) { return (v + high[axis]) / 2; });
    // Fit the actual vertices through a full rotation, even at steep pitches.
    var radiusSquared = 0;
    function measure(buffer, stride) {
      for (var i = 0; i < buffer.length; i += stride) {
        var dx = buffer[i]-center[0], dy = buffer[i+1]-center[1], dz = buffer[i+2]-center[2];
        radiusSquared = Math.max(radiusSquared, dx*dx + dy*dy + dz*dz);
      }
    }
    measure(triangles, 11);
    measure(lines, 7);
    var span = Math.sqrt(radiusSquared) * 2.24;
    return { triangles: triangles, lines: lines, center: center, span: span, yaw: yaw || 0 };
  }

  function buildLivingMesh(row, options) {
    if (row.grupo_id === 'flores' || row.grupo_id === 'frutos') return buildSpecimenMesh(row, options);
    var mb = createMeshBuilder(), tri = 0, line = 0;
    mb.sites = [];
    if (row.categoria_id) {
      var index = options.pinIndex || 0;
      var mapped = options.parsePins(row).length;
      // A local origin lets unplaced inventory be inspected without mapping it.
      var crowns = mapped ? indexPlantCrowns(options.plants, options.parsePins, options.year, options.month)
        : indexPlantCrowns([row], function () { return [{ x: 0, y: 0 }]; }, options.year, options.month);
      var crown = (crowns.get(row.id) || [])[index];
      if (!crown) return null;
      var sun = computeSunState(12, options.solarDate);
      renderBotanicalPlant3D(mb, crown, sun.dir, row.id + '#' + index, sun.date);
    } else {
      var kind = nature.kindOf(row);
      if (!kind) return null;
      nature.addOrganism(mb, row, kind, 0, 0, 0, hashString01(row.id), function () {
        tri = mb.triData.length;
        line = mb.lineData.length;
      });
    }
    var mesh = fitCatalogMesh(combineBuffers([], mb.triData).subarray(tri), new Float32Array(mb.lineData.slice(line)), 0.35);
    if (mesh && crown) {
      mesh.root = [crown.x, crown.y, crown.z];
      mesh.growth = crown.tree;
      mesh.season = seasonForProfile(crown.tree.profile, sun.date);
    }
    return mesh;
  }

  // Record ranges only on the first architectural selection in a catalog session.
  // A building may span several ranges (e.g. the solar roof follows the driveway).
  function catalogRanges(mb, glass, film) {
    var starts = new Map(), ranges = new Map();
    function cursor() {
      return { tri: mb.triData.length, line: mb.lineData.length, glass: glass.length, film: film.length };
    }
    return {
      begin: function (id) { starts.set(id, cursor()); },
      end: function (id) {
        if (!starts.has(id)) return;
        if (!ranges.has(id)) ranges.set(id, []);
        ranges.get(id).push([starts.get(id), cursor()]);
        starts.delete(id);
      },
      finish: function () {
        // Append glass after the opaque surfaces, as in the walk renderer.
        ranges.forEach(function (sections) {
          var start = cursor();
          sections.forEach(function (pair) {
            glass.slice(pair[0].glass, pair[1].glass).forEach(function (q) { mb.addQuad.apply(null, q); });
            film.slice(pair[0].film, pair[1].film).forEach(function (t) { mb.addTri.apply(null, t); });
          });
          if (start.tri < mb.triData.length) sections.push([start, cursor()]);
        });
        return catalogReader(ranges, combineBuffers([], mb.triData), new Float32Array(mb.lineData));
      }
    };
  }

  function catalogReader(ranges, triangles, lines) {
    return function (id, yaw) {
      var sections = ranges.get(id);
      if (!sections) return null;
      function collect(buffer, key) {
        if (sections.length === 1) return buffer.subarray(sections[0][0][key], sections[0][1][key]);
        var out = new Float32Array(sections.reduce(function (n, pair) { return n + pair[1][key] - pair[0][key]; }, 0));
        var offset = 0;
        sections.forEach(function (pair) {
          var part = buffer.subarray(pair[0][key], pair[1][key]);
          out.set(part, offset);
          offset += part.length;
        });
        return out;
      }
      return fitCatalogMesh(collect(triangles, 'tri'), collect(lines, 'line'), yaw || 0.75);
    };
  }

  function buildCatalogArchitecture() {
    return buildParaisoWorldMeshes({ catalog: true, sunHour: 12 });
  }

  function buildParaisoWorldMeshes(state) {
    if (!state.catalog && !groundMesh) groundMesh = buildGroundMesh();
    var mb = createMeshBuilder();
    mb.mobile = !!state.mobile;
    mb.sites = [];
    var animals = [], favourites = new Map();
    var sun = computeSunState(state.sunHour, state.solarDate);
    var growthYear = Number(state.growthYear) || 2026;
    var layerState = state.layerState || {};
    var ink = [0.06, 0.09, 0.14, 0.58];

    // Deferred translucent window glass panes & Geodesic Dome film (drawn at the very end so looking OUT from inside Home Office or Dome sees all trees, Pergolado & Lake!)
    var deferredWindowQuads = [];
    var deferredDomeFilmTris = [];
    var groundTriVertOff = state.catalog ? 0 : (groundMesh.triangles.length / 11);
    var groundLineVertOff = state.catalog ? 0 : (groundMesh.lines.length / 7);
    var loftStairTriSpan = null;
    var loftStairLineSpan = null;
    var mandalaWheelSpec = null;
    if (state.catalog) mb.catalog = catalogRanges(mb, deferredWindowQuads, deferredDomeFilmTris);

    // User-applied 3D Move/Rotate transforms for drawn structures ({ [structId]: { dx, dz, rotDeg } })
    var structTransforms = (state && state.structureTransforms && typeof state.structureTransforms === 'object') ? state.structureTransforms : {};
    var activeStructSlice = null;
    function beginStruct(id, cx, cz) {
      endStruct();
      if (mb.catalog) mb.catalog.begin(id);
      activeStructSlice = {
        id: id, cx: cx, cz: cz,
        startTri: mb.triData.length,
        startLine: mb.lineData.length,
        startWin: deferredWindowQuads.length,
        startFilm: deferredDomeFilmTris.length
      };
    }
    function endStruct() {
      if (!activeStructSlice) return;
      var s = activeStructSlice;
      activeStructSlice = null;
      if (mb.catalog) mb.catalog.end(s.id);
      var tf = structTransforms[s.id];
      if (!tf) return;
      var dx = Number(tf.dx) || 0, dz = Number(tf.dz) || 0, rotDeg = Number(tf.rotDeg) || 0;
      if (Math.abs(dx) < 1e-4 && Math.abs(dz) < 1e-4 && Math.abs(rotDeg) < 1e-4) return;
      var rotRad = (rotDeg * Math.PI) / 180;
      var dy = computeTerrainElevation(s.cx + dx, s.cz + dz) - computeTerrainElevation(s.cx, s.cz);
      mb.transformRange(s.startTri, s.startLine, s.cx, s.cz, dx, dy, dz, rotRad);
      var cosR = Math.cos(rotRad), sinR = Math.sin(rotRad);
      function xfPt(pt) {
        var rx = pt[0] - s.cx, rz = pt[2] - s.cz;
        return [s.cx + rx * cosR - rz * sinR + dx, pt[1] + dy, s.cz + rx * sinR + rz * cosR + dz];
      }
      for (var wi = s.startWin; wi < deferredWindowQuads.length; wi++) {
        var dq = deferredWindowQuads[wi];
        dq[0] = xfPt(dq[0]); dq[1] = xfPt(dq[1]); dq[2] = xfPt(dq[2]); dq[3] = xfPt(dq[3]);
      }
      for (var fi = s.startFilm; fi < deferredDomeFilmTris.length; fi++) {
        var dt = deferredDomeFilmTris[fi];
        dt[0] = xfPt(dt[0]); dt[1] = xfPt(dt[1]); dt[2] = xfPt(dt[2]);
      }
    }

    // 2. 3D Paraíso Structures (when Construções layer is active)
    if (layerState.structures !== false) {
      // --- A. Twin Joined A-Frame House: Original 6x6m South Cabin (5.40m) + True 3-Floor 6x7m Lake-Facing North Expansion (shared-pitch roof) ---
      beginStruct('main-house', 91.85, 22.75);
      var hY = computeTerrainElevation(91.4, 29.8); // 5.40m upper terrace level (front bottom of 6x6m cabin)
      var domeFloorY = computeTerrainElevation(100.15, 18.85); // 2.40m lower terrace level (Geodesic Dome & 6x7m Floor 1!)
      var subsoloDrop = Math.max(2.6, hY - domeFloorY); // Exact 3.00m drop from front of house down to Floor 1 / Dome
      var houseYaw = HOUSE_YAW_RAD; // ~4.9 deg alignment with Divisa Jair
      var cosH = Math.cos(houseYaw), sinH = Math.sin(houseYaw);
      function hPt(lx, ly, lz) {
        return [HOUSE_ORIGIN_X + lx * cosH - lz * sinH, hY + ly, HOUSE_ORIGIN_Z + lx * sinH + lz * cosH];
      }
      mb.addGroundShadowDisc(91.5, 27.6, 4.8, sun.dir);
      mb.addGroundShadowDisc(92.2, 18.2, 5.4, sun.dir);

      var concreteGrey = [0.62, 0.61, 0.58, 1.0];
      var whiteFrame = [0.93, 0.95, 0.96, 1.0];
      var silverTrim = [0.79, 0.82, 0.85, 0.96];
      var forestGreenDoor = [0.13, 0.21, 0.16, 1.0];
      var woodDark = [0.45, 0.28, 0.16, 1.0];
      var woodWarm = [0.55, 0.35, 0.20, 1.0];
      var pineSoffit = [0.72, 0.49, 0.26, 1.0];
      var terracottaBrick = [0.58, 0.41, 0.31, 1.0];
      var roofMetal = [0.65, 0.69, 0.72, 1.0];
      var roofNorthWeathered = [0.52, 0.53, 0.51, 1.0];
      var glassDay = [0.18, 0.38, 0.52, 0.96];
      var glassSubDay = [0.10, 0.20, 0.18, 0.96];
      var glassCol = sun.isNight ? [1.0, 0.80, 0.40, 1.0] : glassDay;
      var glassSubCol = sun.isNight ? [0.98, 0.74, 0.34, 1.0] : glassSubDay;
      var glassFlag = sun.isNight ? 2.0 : 0.0;

      // =========================================================================
      // BACK MODULE (6x7m North Expansion Facing the Lake: 3 Distinct Floors!)
      // =========================================================================
      var zN0 = -6.82, zN1 = 0.38;

      // --- FLOOR 1 (y = 2.40m .. 5.22m, ly = -3.00 .. -0.18): Concrete Frame + Dark-Green Multi-Panel Glass Doors + Brick Patio ---
      var hw1 = 3.42, yF1Bot = -subsoloDrop, yF1Top = -0.18;
      var f1L0 = hPt(-hw1, yF1Bot, zN0), f1R0 = hPt(hw1, yF1Bot, zN0);
      var f1L1 = hPt(-hw1, yF1Bot, zN1), f1R1 = hPt(hw1, yF1Bot, zN1);
      var f1Lt0 = hPt(-hw1, yF1Top, zN0), f1Rt0 = hPt(hw1, yF1Top, zN0);
      var f1Lt1 = hPt(-hw1, yF1Top, zN1), f1Rt1 = hPt(hw1, yF1Top, zN1);
      // TRUE double-sided West rustic fieldstone-in-mortar Subsolo wall (matFlag = 30) subdivided around:
      //  1) 4x4 Forest-Green Multi-Pane Grid Window ("janela quadriculada", lz=-5.85..-4.35, ly=yF1Bot+0.88..yF1Bot+1.98)
      //  2) Arched Sunburst Window behind the log-slice stairs ("janela arredondada", lz=-1.96..-1.24, ly=yF1Bot+0.88..yF1Bot+1.98)
      var pWinY0 = yF1Bot + 0.88, pWinY1 = yF1Bot + 1.98, pArchSpring = yF1Bot + 1.62;
      var pGlassCol = sun.isNight ? [0.98, 0.78, 0.36, 0.80] : [0.24, 0.44, 0.36, 0.36];
      function addWestF1Stone(zA, yA, zB, yB) {
        var q0 = hPt(-hw1, yA, zA), q1 = hPt(-hw1, yA, zB), q2 = hPt(-hw1, yB, zB), q3 = hPt(-hw1, yB, zA);
        mb.addQuad(q0, q1, q2, q3, [0.54, 0.47, 0.39, 1.0], 30);
        mb.addQuad(q1, q0, q3, q2, [0.58, 0.51, 0.43, 1.0], 30);
      }
      addWestF1Stone(zN0, yF1Bot, -5.85, yF1Top);
      addWestF1Stone(-5.85, yF1Bot, -4.35, pWinY0);
      addWestF1Stone(-5.85, pWinY1, -4.35, yF1Top);
      addWestF1Stone(-4.35, yF1Bot, -1.96, yF1Top);
      addWestF1Stone(-1.96, yF1Bot, -1.24, pWinY0);
      addWestF1Stone(-1.96, pWinY1, -1.24, yF1Top);
      addWestF1Stone(-1.24, yF1Bot, zN1, yF1Top);
      // 4x4 Forest-Green Multi-Pane Grid Window ("janela quadriculada" — IMG_0773!)
      [-hw1 - 0.02, -hw1 + 0.02].forEach(function (wx) {
        mb.addLine(hPt(wx, pWinY0, -5.85), hPt(wx, pWinY0, -4.35), forestGreenDoor);
        mb.addLine(hPt(wx, pWinY1, -5.85), hPt(wx, pWinY1, -4.35), forestGreenDoor);
        for (var gwC = 0; gwC <= 4; gwC++) {
          var gcz = lerp(-5.85, -4.35, gwC / 4);
          mb.addBranch(hPt(wx, pWinY0, gcz), hPt(wx, pWinY1, gcz), 0.018, 0.018, 4, forestGreenDoor);
        }
        for (var gwR = 1; gwR <= 3; gwR++) {
          var gcy = lerp(pWinY0, pWinY1, gwR / 4);
          mb.addBranch(hPt(wx, gcy, -5.85), hPt(wx, gcy, -4.35), 0.014, 0.014, 4, forestGreenDoor);
        }
      });
      deferredWindowQuads.push([
        hPt(-hw1, pWinY0 + 0.02, -5.83), hPt(-hw1, pWinY0 + 0.02, -4.37),
        hPt(-hw1, pWinY1 - 0.02, -4.37), hPt(-hw1, pWinY1 - 0.02, -5.83),
        pGlassCol, glassFlag
      ]);
      // Reusable Arched Sunburst Window builder (used symmetrically on BOTH West & East sides!)
      function addPoraoArchedWindow(xWall, outSgn) {
        var zA = -1.96, zB = -1.24, zMid = (zA + zB) * 0.5, rArch = (zB - zA) * 0.5;
        var whiteArch = [0.95, 0.96, 0.97, 1.0];
        [xWall - 0.025, xWall + 0.025].forEach(function (wx) {
          // Jambs, sill & transom bar
          mb.addBranch(hPt(wx, pWinY0, zA), hPt(wx, pArchSpring, zA), 0.022, 0.022, 4, whiteArch);
          mb.addBranch(hPt(wx, pWinY0, zB), hPt(wx, pArchSpring, zB), 0.022, 0.022, 4, whiteArch);
          mb.addBranch(hPt(wx, pWinY0, zA), hPt(wx, pWinY0, zB), 0.022, 0.022, 4, whiteArch);
          mb.addBranch(hPt(wx, pArchSpring, zA), hPt(wx, pArchSpring, zB), 0.018, 0.018, 4, whiteArch);
          // Lower 2x2 mullions
          mb.addBranch(hPt(wx, pWinY0, zMid), hPt(wx, pArchSpring, zMid), 0.014, 0.014, 4, whiteArch);
          mb.addBranch(hPt(wx, (pWinY0 + pArchSpring) * 0.5, zA), hPt(wx, (pWinY0 + pArchSpring) * 0.5, zB), 0.014, 0.014, 4, whiteArch);
          // Semicircular arch rim + 5 radial sunburst mullions
          for (var aSeg = 0; aSeg < 8; aSeg++) {
            var a0 = (aSeg / 8) * Math.PI, a1 = ((aSeg + 1) / 8) * Math.PI;
            mb.addBranch(
              hPt(wx, pArchSpring + Math.sin(a0) * rArch, zMid - Math.cos(a0) * rArch),
              hPt(wx, pArchSpring + Math.sin(a1) * rArch, zMid - Math.cos(a1) * rArch),
              0.020, 0.020, 4, whiteArch
            );
          }
          for (var sRay = 1; sRay <= 3; sRay++) {
            var sa = (sRay / 4) * Math.PI;
            mb.addLine(
              hPt(wx, pArchSpring, zMid),
              hPt(wx, pArchSpring + Math.sin(sa) * rArch, zMid - Math.cos(sa) * rArch),
              whiteArch
            );
          }
        });
        // See-through lower & arched upper glass panes
        deferredWindowQuads.push([
          hPt(xWall + outSgn * 0.004, pWinY0 + 0.02, zA + 0.02), hPt(xWall + outSgn * 0.004, pWinY0 + 0.02, zB - 0.02),
          hPt(xWall + outSgn * 0.004, pArchSpring - 0.01, zB - 0.02), hPt(xWall + outSgn * 0.004, pArchSpring - 0.01, zA + 0.02),
          pGlassCol, glassFlag
        ]);
        deferredWindowQuads.push([
          hPt(xWall + outSgn * 0.004, pArchSpring, zA + 0.02), hPt(xWall + outSgn * 0.004, pArchSpring, zB - 0.02),
          hPt(xWall + outSgn * 0.004, pWinY1 - 0.02, zMid + rArch * 0.45), hPt(xWall + outSgn * 0.004, pWinY1 - 0.02, zMid - rArch * 0.45),
          pGlassCol, glassFlag
        ]);
      }
      addPoraoArchedWindow(-hw1, -1);
      for (var wsv = 0; wsv < 8; wsv++) {
        var wzSv = -5.8 + wsv * 0.52;
        var wSvPt = hPt(-hw1 - 0.20, 0, wzSv);
        var wSvGy = computeTerrainElevation(wSvPt[0], wSvPt[2]);
        mb.addCylinder(wSvPt[0], wSvGy, wSvPt[2], 0.09, 0.02, 0.56 + (wsv % 3) * 0.12, 4, [0.16, 0.54, 0.24, 1.0], 0);
      }
      var f1InteriorWall = [0.76, 0.75, 0.72, 1.0];
      // East Dome-corridor masonry wall framed AROUND the 3-panel walk-out sliding glass door (lz = -4.95..-1.95)
      // AND the mirrored Arched Sunburst Window (lz = -1.96..-1.24)!
      function addEastF1Quad(zA, yA, zB, yB) {
        var q0 = hPt(hw1, yA, zB), q1 = hPt(hw1, yA, zA), q2 = hPt(hw1, yB, zA), q3 = hPt(hw1, yB, zB);
        mb.addQuad(q0, q1, q2, q3, concreteGrey, 14);
        mb.addQuad(q1, q0, q3, q2, f1InteriorWall, 14);
      }
      addEastF1Quad(zN0, yF1Bot, -4.95, yF1Top);
      addEastF1Quad(-4.95, yF1Top - 0.35, -1.96, yF1Top);
      addEastF1Quad(-1.96, yF1Bot, -1.24, pWinY0);
      addEastF1Quad(-1.96, pWinY1, -1.24, yF1Top);
      addEastF1Quad(-1.24, yF1Bot, zN1, yF1Top);
      addPoraoArchedWindow(hw1, 1);

      // North lake-facing concrete portal framed AROUND the Twin Dark-Green French Door Bays ([-2.98..-0.20] & [+0.20..+3.10])!
      function addNorthF1Quad(xA, yA, xB, yB) {
        var q0 = hPt(xA, yA, zN0), q1 = hPt(xB, yA, zN0), q2 = hPt(xB, yB, zN0), q3 = hPt(xA, yB, zN0);
        mb.addQuad(q0, q1, q2, q3, concreteGrey, 14);
        mb.addQuad(q1, q0, q3, q2, f1InteriorWall, 14);
      }
      addNorthF1Quad(-hw1, yF1Bot, -2.98, yF1Top);
      addNorthF1Quad(-0.20, yF1Bot, 0.20, yF1Top);
      addNorthF1Quad(3.10, yF1Bot, hw1, yF1Top);
      addNorthF1Quad(-2.98, yF1Top - 0.26, 3.10, yF1Top);

      // South hillside retaining wall + Walkable Porão Concrete/Stone Floor Slab (y = 2.44m) & Ceiling Joists!
      mb.addQuad(f1R1, f1L1, f1Lt1, f1Rt1, [0.30, 0.27, 0.25, 1.0], 0);
      mb.addQuad(f1L1, f1R1, f1Rt1, f1Lt1, [0.46, 0.42, 0.38, 1.0], 0);
      mb.addQuad(
        hPt(-hw1 + 0.04, yF1Bot + 0.04, zN0 + 0.04), hPt(-hw1 + 0.04, yF1Bot + 0.04, zN1 - 0.04),
        hPt(hw1 - 0.04, yF1Bot + 0.04, zN1 - 0.04),  hPt(hw1 - 0.04, yF1Bot + 0.04, zN0 + 0.04),
        [0.54, 0.52, 0.49, 1.0], 0, [0, 1, 0]
      );
      // Subsolo ceiling underside split cleanly around the West Porão Stairwell (50cm parallel to West wall: lx = -2.98..-2.14, lz = -4.52..-1.36)!
      mb.addQuad(
        hPt(-hw1 + 0.04, yF1Top - 0.02, -4.52), hPt(-hw1 + 0.04, yF1Top - 0.02, zN0 + 0.04),
        hPt(hw1 - 0.04, yF1Top - 0.02, zN0 + 0.04), hPt(hw1 - 0.04, yF1Top - 0.02, -4.52),
        [0.44, 0.28, 0.16, 1.0], 0, [0, -1, 0]
      );
      mb.addQuad(
        hPt(-hw1 + 0.04, yF1Top - 0.02, -1.36), hPt(-hw1 + 0.04, yF1Top - 0.02, -4.52),
        hPt(-2.98, yF1Top - 0.02, -4.52), hPt(-2.98, yF1Top - 0.02, -1.36),
        [0.44, 0.28, 0.16, 1.0], 0, [0, -1, 0]
      );
      mb.addQuad(
        hPt(-2.14, yF1Top - 0.02, -1.36), hPt(-2.14, yF1Top - 0.02, -4.52),
        hPt(hw1 - 0.04, yF1Top - 0.02, -4.52), hPt(hw1 - 0.04, yF1Top - 0.02, -1.36),
        [0.44, 0.28, 0.16, 1.0], 0, [0, -1, 0]
      );
      mb.addQuad(
        hPt(-hw1 + 0.04, yF1Top - 0.02, zN1 - 0.04), hPt(-hw1 + 0.04, yF1Top - 0.02, -1.36),
        hPt(hw1 - 0.04, yF1Top - 0.02, -1.36), hPt(hw1 - 0.04, yF1Top - 0.02, zN1 - 0.04),
        [0.44, 0.28, 0.16, 1.0], 0, [0, -1, 0]
      );
      // Interior Rustic Log-Slice Basement Staircase ("bolachões de madeira" — IMG_0770/0771!) with whitewashed stringers & sunburst arched window!
      var stair95Yaw = houseYaw - (95 * Math.PI / 180);
      if (mb.catalog) mb.catalog.begin('escada-bolachao-porao');
      var whiteStringer = [0.84, 0.84, 0.82, 1.0];
      for (var pst = 0; pst < 7; pst++) {
        var ptFrac = pst / 6;
        var pzSt = lerp(-4.26, -1.52, ptFrac);
        var pySt = lerp(yF1Bot + 0.24, -0.14, ptFrac);
        var pStepW = hPt(-2.56, pySt, pzSt);
        var rxSlab = 0.40 - (pst % 2) * 0.018, rzSlab = 0.24 + (pst % 3) * 0.015;
        // Thick live-edge rough-bark wood slice ("bolachão" — 13cm thick slab!)
        mb.addCylinder(pStepW[0], hY + pySt - 0.13, pStepW[2], rxSlab, rxSlab * 0.98, 0.13, 9, [0.46, 0.29, 0.14, 1.0], 0);
        mb.addCylinder(pStepW[0], hY + pySt - 0.005, pStepW[2], rxSlab * 0.92, rxSlab * 0.92, 0.015, 9, [0.38, 0.23, 0.13, 1.0], 0); // Dark oiled top ring
      }
      // Double whitewashed wooden stringer beams flanking the log-slice steps (tucked strictly below the closed hatch at ly=-0.06m!)
      var wStrMat = [0.90, 0.90, 0.88, 1.0];
      mb.addBranch(hPt(-2.96, yF1Bot + 0.06, -4.48), hPt(-2.96, -0.09, -1.40), 0.048, 0.048, 4, wStrMat);
      mb.addBranch(hPt(-2.16, yF1Bot + 0.06, -4.48), hPt(-2.16, -0.09, -1.40), 0.048, 0.048, 4, wStrMat);
      mb.addBranch(hPt(-2.96, yF1Bot + 0.24, -4.48), hPt(-2.96, -0.08, -1.40), 0.032, 0.032, 4, wStrMat);
      mb.addBranch(hPt(-2.16, yF1Bot + 0.24, -4.48), hPt(-2.16, -0.08, -1.40), 0.032, 0.032, 4, wStrMat);
      mb.addQuad(hPt(-hw1 + 0.08, yF1Bot + 0.045, -4.75), hPt(-hw1 + 0.08, yF1Bot + 0.045, -4.10), hPt(-2.05, yF1Bot + 0.045, -4.10), hPt(-2.05, yF1Bot + 0.045, -4.75), [0.76, 0.68, 0.64, 1.0], 0, [0, 1, 0]); // Mosaic tile landing
      if (mb.catalog) mb.catalog.end('escada-bolachao-porao');
      // Rustic Porão Potting / Storage Table along SE interior corner (keeping bottom stair landing wide open!)
      var subBench = hPt(2.55, yF1Bot + 0.04, -0.95);
      mb.addBox(subBench[0], hY + yF1Bot + 0.04, subBench[2], 0.72, 0.78, 1.65, houseYaw, woodWarm, 0, ink);

      // White-plastered West corner column & East timber-clad cantilever return (from paraiso-aframe-panoramic-facade.jpg!)
      mb.addQuad(
        hPt(-hw1, yF1Bot, zN0 - 0.02), hPt(-3.04, yF1Bot, zN0 - 0.02),
        hPt(-3.04, yF1Top, zN0 - 0.02), hPt(-hw1, yF1Top, zN0 - 0.02),
        whiteFrame, 0
      );
      mb.addQuad(
        hPt(3.16, yF1Bot, zN0 - 0.02), hPt(3.64, yF1Bot, zN0 - 0.02),
        hPt(3.64, yF1Top, zN0 - 0.02), hPt(3.16, yF1Top, zN0 - 0.02),
        woodWarm, 0
      );

      // Two Dark Forest-Green 4-Panel Glazed Folding/French Door Bays + Top Transoms Facing the Lake!
      // (Center-east double leaves gb=1, lf=0..1 are folded OPEN so you can walk straight in from the Lake Forecourt Patio!)
      var seeThroughSubGlass = sun.isNight ? [0.98, 0.76, 0.36, 0.82] : [0.16, 0.34, 0.30, 0.42];
      var greenBays = [
        { x0: -2.98, x1: -0.20 }, // West lake-facing door bay
        { x0: 0.20,  x1: 3.10 }   // East lake-facing door bay (left 2 leaves open for walk-in entry!)
      ];
      for (var gb = 0; gb < greenBays.length; gb++) {
        var gBay = greenBays[gb];
        var leafSpan = (gBay.x1 - gBay.x0) / 4;
        // Top transom header bar & outer side jambs
        mb.addBox(hPt((gBay.x0 + gBay.x1) * 0.5, yF1Top - 0.68, zN0 - 0.03)[0], hY + yF1Top - 0.68, hPt((gBay.x0 + gBay.x1) * 0.5, yF1Top - 0.68, zN0 - 0.03)[2], gBay.x1 - gBay.x0, 0.08, 0.07, houseYaw, forestGreenDoor, 0);
        mb.addBox(hPt((gBay.x0 + gBay.x1) * 0.5, yF1Top - 0.32, zN0 - 0.03)[0], hY + yF1Top - 0.32, hPt((gBay.x0 + gBay.x1) * 0.5, yF1Top - 0.32, zN0 - 0.03)[2], gBay.x1 - gBay.x0, 0.08, 0.07, houseYaw, forestGreenDoor, 0);
        for (var lf = 0; lf < 4; lf++) {
          var lxA = gBay.x0 + lf * leafSpan + 0.05;
          var lxB = gBay.x0 + (lf + 1) * leafSpan - 0.05;
          var isWalkOpenLeaf = (gb === 1 && (lf === 0 || lf === 1));
          // Top rectangular transom pane (always glazed above headroom)
          deferredWindowQuads.push([
            hPt(lxA, yF1Top - 0.60, zN0 - 0.04), hPt(lxB, yF1Top - 0.60, zN0 - 0.04),
            hPt(lxB, yF1Top - 0.34, zN0 - 0.04), hPt(lxA, yF1Top - 0.34, zN0 - 0.04),
            seeThroughSubGlass, glassFlag
          ]);
          if (!isWalkOpenLeaf) {
            // Closed door leaf frame + see-through glass
            mb.addLine(hPt(lxA, yF1Bot + 0.05, zN0 - 0.04), hPt(lxA, yF1Top - 0.66, zN0 - 0.04), forestGreenDoor);
            mb.addLine(hPt(lxB, yF1Bot + 0.05, zN0 - 0.04), hPt(lxB, yF1Top - 0.66, zN0 - 0.04), forestGreenDoor);
            deferredWindowQuads.push([
              hPt(lxA, yF1Bot + 0.08, zN0 - 0.04), hPt(lxB, yF1Bot + 0.08, zN0 - 0.04),
              hPt(lxB, yF1Top - 0.68, zN0 - 0.04), hPt(lxA, yF1Top - 0.68, zN0 - 0.04),
              seeThroughSubGlass, glassFlag
            ]);
          }
        }
      }

      // East Side White-Framed 3-Panel Walk-Out Glass Door Facing the Dome Corridor (middle leaf edp=1 slid OPEN for walk-in entry!)
      mb.addLine(hPt(hw1 + 0.03, yF1Bot + 0.05, -4.95), hPt(hw1 + 0.03, yF1Bot + 0.05, -1.95), whiteFrame);
      mb.addLine(hPt(hw1 + 0.03, yF1Top - 0.35, -4.95), hPt(hw1 + 0.03, yF1Top - 0.35, -1.95), whiteFrame);
      mb.addLine(hPt(hw1 + 0.03, yF1Bot + 0.05, -4.95), hPt(hw1 + 0.03, yF1Top - 0.35, -4.95), whiteFrame);
      mb.addLine(hPt(hw1 + 0.03, yF1Bot + 0.05, -1.95), hPt(hw1 + 0.03, yF1Top - 0.35, -1.95), whiteFrame);
      for (var edp = 0; edp < 3; edp++) {
        if (edp === 1) continue; // Middle sliding door leaf is open!
        var ezA = -4.88 + edp * 0.98, ezB = ezA + 0.88;
        mb.addLine(hPt(hw1 + 0.03, yF1Bot + 0.08, ezA), hPt(hw1 + 0.03, yF1Top - 0.38, ezA), whiteFrame);
        mb.addLine(hPt(hw1 + 0.03, yF1Bot + 0.08, ezB), hPt(hw1 + 0.03, yF1Top - 0.38, ezB), whiteFrame);
        deferredWindowQuads.push([
          hPt(hw1 + 0.04, yF1Bot + 0.10, ezA), hPt(hw1 + 0.04, yF1Bot + 0.10, ezB),
          hPt(hw1 + 0.04, yF1Top - 0.40, ezB), hPt(hw1 + 0.04, yF1Top - 0.40, ezA),
          seeThroughSubGlass, glassFlag
        ]);
      }

      // Lake-Front Mortared Sandstone/Brick Forecourt Patio + Rustic Stacked-Stone Retaining Beds + Left-Side Water Drainage System!
      // 1) Grounded mortared irregular sandstone/terracotta forecourt slab right outside the dark-green Floor 1 doors (construcao-casa-aframe-fachada.jpg!)
      var patioSand = [0.64, 0.52, 0.43, 1.0];
      var pfCenter = hPt(-0.04, yF1Bot - 0.16, -7.52);
      mb.addBox(pfCenter[0], pfCenter[1], pfCenter[2], 6.88, 0.20, 1.44, houseYaw, patioSand, 12, [0.50, 0.42, 0.35, 0.75]);
      // Staggered natural sandstone & warm stone flagstone mosaic across the Floor 1 forecourt patio (no zebra stripes!)
      for (var pRow = 0; pRow < 2; pRow++) {
        var pzA = -8.12 + pRow * 0.64, pzB = pzA + 0.56;
        var rowShift = (pRow === 0) ? -0.18 : 0.18;
        for (var pfs = -3; pfs <= 2; pfs++) {
          var pxA = pfs * 1.04 + rowShift + 0.06;
          var pxB = pxA + 0.92;
          var flagTone = ((pfs + pRow) % 3 === 0)
            ? [0.60, 0.46, 0.36, 1.0]
            : (((pfs + pRow) % 2 === 0) ? [0.67, 0.55, 0.45, 1.0] : [0.57, 0.49, 0.43, 1.0]);
          mb.addQuad(
            hPt(pxA, yF1Bot + 0.046, pzA), hPt(pxA, yF1Bot + 0.046, pzB),
            hPt(pxB, yF1Bot + 0.046, pzB), hPt(pxB, yF1Bot + 0.046, pzA),
            flagTone, 12
          );
        }
      }
      // 2) Asymmetric Front Retaining Garden Beds matching construcao-casa-aframe-fachada.jpg:
      //    - Left/East bed (lx = +0.52 .. +3.28) adjacent to the rust-iron drainage grate
      //    - Central recessed two-step stone threshold channel (lx = -0.45 .. +0.48)
      //    - Right/West narrower stone-curbed bed (lx = -2.10 .. -0.48) leaving clear space on the right for the diagonal herringbone brick path!
      var bedConfigs = [
        { lx: -1.28, w: 1.58 }, // Compact Right/West stone-curbed planter (leaves lx = -3.4..-2.1 open for diagonal brick path!)
        { lx: 1.90,  w: 2.52 }  // Wider Left/East brick-and-timber planter next to the rust-iron drainage grate
      ];
      for (var fp = 0; fp < bedConfigs.length; fp++) {
        var bcF = bedConfigs[fp];
        var pCenter = hPt(bcF.lx, yF1Bot - 0.16, -8.72);
        mb.addBox(pCenter[0], pCenter[1], pCenter[2], bcF.w, 0.30, 0.92, houseYaw, [0.46, 0.30, 0.22, 1.0], 0, [0.72, 0.68, 0.64, 0.75]);
        mb.addBox(pCenter[0], pCenter[1] + 0.30, pCenter[2], bcF.w - 0.22, 0.04, 0.68, houseYaw, [0.24, 0.42, 0.20, 1.0], 0);
      }
      // Central recessed two-step stone threshold slab between the two front retaining beds
      var threshPt = hPt(0.02, yF1Bot - 0.12, -8.68);
      mb.addBox(threshPt[0], threshPt[1], threshPt[2], 0.90, 0.16, 0.88, houseYaw, [0.58, 0.56, 0.52, 1.0], 0, ink);

      if (mb.catalog) mb.catalog.begin('house-drainage');
      // 3) LEFT-SIDE WATER DRAINAGE SYSTEM (between East/Left wall of House and Geodesic Dome — uploaded_media_0 left side!):
      //    - 5 tiered semicircular concrete half-pipe cascade troughs (calhas meia-cana escalonadas) + basalt boulder settings
      //    - Concrete open-top drainage channel running forward beside the patio & Dome concrete ring into the Stepped Basalt Lake
      //    - Rust-brown slatted iron/steel drainage grate bridge at the front-left corner of the patio!
      var drainConcrete = [0.68, 0.70, 0.69, 1.0];
      var drainInner = [0.34, 0.38, 0.40, 1.0];
      var drainWater = [0.16, 0.62, 0.76, 0.85];
      for (var dc = 0; dc < 5; dc++) {
        var dzC = 22.2 - dc * 1.42;
        var dxC = 95.74;
        var dyC = computeTerrainElevation(dxC, dzC);
        // Semicircular U-shaped concrete half-pipe cascade trough (left lip, bottom channel, right lip)
        mb.addBox(dxC - 0.25, dyC - 0.02, dzC, 0.12, 0.26, 1.25, 0.05, drainConcrete, 0, ink);
        mb.addBox(dxC + 0.25, dyC - 0.02, dzC, 0.12, 0.26, 1.25, 0.05, drainConcrete, 0, ink);
        mb.addBox(dxC, dyC - 0.04, dzC, 0.42, 0.10, 1.28, 0.05, drainInner, 0);
        // Cascading water ribbon inside each half-pipe trough
        mb.addQuad(
          [dxC - 0.14, dyC + 0.08, dzC - 0.58], [dxC - 0.14, dyC + 0.20, dzC + 0.58],
          [dxC + 0.14, dyC + 0.20, dzC + 0.58], [dxC + 0.14, dyC + 0.08, dzC - 0.58],
          drainWater, 1.0
        );
        // Natural dark basalt boulders cradling the half-pipe drainage cascade on the hillside
        mb.addLowPolySphere(dxC - 0.40, dyC + 0.12, dzC + 0.25, 0.22, 0.15, 0.24, 3, 5, [0.24, 0.24, 0.27, 1.0], 0);
        mb.addLowPolySphere(dxC + 0.40, dyC + 0.10, dzC - 0.20, 0.20, 0.13, 0.22, 3, 5, [0.28, 0.26, 0.25, 1.0], 0);
      }
      // Forward Concrete Open-Top Drainage Trench (Z = 16.0 -> 13.55m, discharging directly into the SW corner of the Stepped Basalt Lake!)
      for (var dtSeg = 0; dtSeg < 4; dtSeg++) {
        var tz0 = 16.0 - dtSeg * 0.62, tz1 = tz0 - 0.62;
        var tzMid = (tz0 + tz1) * 0.5;
        var txCh = 95.68 - dtSeg * 0.05;
        var tyCh = computeTerrainElevation(txCh, tzMid);
        mb.addBox(txCh - 0.28, tyCh - 0.08, tzMid, 0.12, 0.18, 0.64, 0.04, drainConcrete, 0);
        mb.addBox(txCh + 0.28, tyCh - 0.08, tzMid, 0.12, 0.18, 0.64, 0.04, drainConcrete, 0);
        mb.addBox(txCh, tyCh - 0.10, tzMid, 0.46, 0.06, 0.64, 0.04, drainInner, 0);
        mb.addQuad(
          [txCh - 0.18, tyCh + 0.01, tz1], [txCh - 0.18, tyCh + 0.02, tz0],
          [txCh + 0.18, tyCh + 0.02, tz0], [txCh + 0.18, tyCh + 0.01, tz1],
          drainWater, 1.0
        );
      }
      // Rust-Brown Ribbed Iron/Steel Drainage Grate Bridge (X=95.64, Z=14.42 — bottom-left of uploaded_media_0!)
      var grX = 95.64, grZ = 14.42;
      var grY = computeTerrainElevation(grX, grZ) + 0.07;
      mb.addBox(grX, grY, grZ, 0.96, 0.05, 0.94, 0.05, [0.46, 0.22, 0.13, 1.0], 0, [0.28, 0.13, 0.08, 0.95]);
      for (var grBar = -3; grBar <= 3; grBar++) {
        var barZ = grZ + grBar * 0.12;
        mb.addLine([grX - 0.44, grY + 0.055, barZ], [grX + 0.44, grY + 0.055, barZ], [0.76, 0.42, 0.24, 0.95]);
      }

      if (mb.catalog) mb.catalog.end('house-drainage');
      // --- FLOOR 2 (y = 5.22m .. 7.32m, ly = -0.18 .. +1.92): LiDAR-Calibrated Interior, True See-Through Windows & Wall of Instruments! ---
      var northRoof = HOUSE_ROOF_PROFILES.north;
      var southRoof = HOUSE_ROOF_PROFILES.south;
      function yNorthRoofAt(xAbs) { return northRoof.ridgeY - Math.abs(xAbs) * HOUSE_ROOF_PITCH; }
      function ySouthRoofAt(xAbs) { return southRoof.ridgeY - Math.abs(xAbs) * HOUSE_ROOF_PITCH; }
      function xNorthRoofAt(yVal) { return Math.max(0, (northRoof.ridgeY - yVal) / HOUSE_ROOF_PITCH); }

      var hw2 = northRoof.wallHalfWidth, yF2Bot = -0.18;
      // Tuck Floor 2 outer wall tops 9cm strictly below the outer corrugated roof plane (meeting the inner pine soffit with ZERO coplanar Z-fighting!)
      var yF2Top = northRoof.wallTopY - 0.09;
      var zNW = zN0 - 0.04;
      var f2L0 = hPt(-hw2, yF2Bot, zNW), f2R0 = hPt(hw2, yF2Bot, zNW);
      var f2Lt0 = hPt(-hw2, yF2Top, zNW), f2Rt0 = hPt(hw2, yF2Top, zNW);
      var pineInterior = [0.70, 0.47, 0.25, 1.0];
      var seeThroughGlassCol = sun.isNight ? [1.0, 0.82, 0.40, 0.88] : [0.20, 0.44, 0.58, 0.32];

      // Double-sided West & East side walls WITH TRUE CUTOUT OPENINGS matching the 3D LiDAR scan!
      function addDoubleSidedWestWall(zA, yA, zB, yB) {
        mb.addQuad(hPt(-hw2, yA, zA), hPt(-hw2, yA, zB), hPt(-hw2, yB, zB), hPt(-hw2, yB, zA), woodDark, 27);
        mb.addQuad(hPt(-hw2 + 0.02, yA, zB), hPt(-hw2 + 0.02, yA, zA), hPt(-hw2 + 0.02, yB, zA), hPt(-hw2 + 0.02, yB, zB), pineInterior, 23);
      }
      function addDoubleSidedEastWall(zA, yA, zB, yB) {
        mb.addQuad(hPt(hw2, yA, zB), hPt(hw2, yA, zA), hPt(hw2, yB, zA), hPt(hw2, yB, zB), woodDark, 27);
        mb.addQuad(hPt(hw2 - 0.02, yA, zA), hPt(hw2 - 0.02, yA, zB), hPt(hw2 - 0.02, yB, zB), hPt(hw2 - 0.02, yB, zA), pineInterior, 23);
      }
      function addSideWindowFrameAndGlass(xWall, outSgn, zA, yA, zB, yB, addCenterSplit) {
        var xExt = xWall + outSgn * 0.025, xInt = xWall - outSgn * 0.025, xGls = xWall + outSgn * 0.005;
        mb.addLine(hPt(xExt, yA, zA), hPt(xExt, yA, zB), whiteFrame);
        mb.addLine(hPt(xExt, yB, zA), hPt(xExt, yB, zB), whiteFrame);
        mb.addLine(hPt(xExt, yA, zA), hPt(xExt, yB, zA), whiteFrame);
        mb.addLine(hPt(xExt, yA, zB), hPt(xExt, yB, zB), whiteFrame);
        mb.addLine(hPt(xInt, yA, zA), hPt(xInt, yA, zB), whiteFrame);
        mb.addLine(hPt(xInt, yB, zA), hPt(xInt, yB, zB), whiteFrame);
        mb.addLine(hPt(xInt, yA, zA), hPt(xInt, yB, zA), whiteFrame);
        mb.addLine(hPt(xInt, yA, zB), hPt(xInt, yB, zB), whiteFrame);
        if (addCenterSplit) {
          var zMid = (zA + zB) * 0.5;
          mb.addLine(hPt(xExt, yA, zMid), hPt(xExt, yB, zMid), whiteFrame);
          mb.addLine(hPt(xInt, yA, zMid), hPt(xInt, yB, zMid), whiteFrame);
        }
        deferredWindowQuads.push([
          hPt(xGls, yA + 0.02, zA + 0.02), hPt(xGls, yA + 0.02, zB - 0.02),
          hPt(xGls, yB - 0.02, zB - 0.02), hPt(xGls, yB - 0.02, zA + 0.02),
          seeThroughGlassCol, glassFlag
        ]);
      }

      // 1) WEST WALL: Tall Panoramic Sofa Window (lz=-5.68..-4.22, ly=0.56..1.72) + 4 Horizontal Clerestory Ribbon Windows (lz=-3.18..+0.34, ly=1.04..1.48)!
      var hbState = state.houseBlinds || {};
      var blindForest = Math.max(0, Math.min(1, Number(hbState.forest) || 0));
      var blindDome = Math.max(0, Math.min(1, Number(hbState.dome) || 0));
      var blindAtelie = Math.max(0, Math.min(1, Number(hbState.atelie) || 0));
      var blindFabricCol = [0.89, 0.85, 0.77, 0.96];
      var blindBarCol = [0.68, 0.62, 0.54, 1.0];

      addDoubleSidedWestWall(zNW, yF2Bot, -5.68, yF2Top);            // NW art wall post
      addDoubleSidedWestWall(-5.68, yF2Bot, -4.22, 0.56);            // Sill below tall West sofa window
      addDoubleSidedWestWall(-5.68, 1.72, -4.22, yF2Top);            // Lintel above tall West sofa window (9cm strictly below Roof 2!)
      addSideWindowFrameAndGlass(-hw2, -1, -5.68, 0.56, -4.22, 1.72, true);
      if (blindAtelie > 0.02) {
        var bAtTop = 1.70, bAtBot = bAtTop - (1.70 - 0.58) * blindAtelie;
        mb.addQuad(hPt(-hw2 + 0.06, bAtBot, -4.24), hPt(-hw2 + 0.06, bAtBot, -5.66), hPt(-hw2 + 0.06, bAtTop, -5.66), hPt(-hw2 + 0.06, bAtTop, -4.24), blindFabricCol, 0);
        mb.addQuad(hPt(-hw2 + 0.04, bAtBot, -5.66), hPt(-hw2 + 0.04, bAtBot, -4.24), hPt(-hw2 + 0.04, bAtTop, -4.24), hPt(-hw2 + 0.04, bAtTop, -5.66), blindFabricCol, 0);
        mb.addBranch(hPt(-hw2 + 0.065, bAtBot, -5.66), hPt(-hw2 + 0.065, bAtBot, -4.24), 0.018, 0.018, 4, blindBarCol);
      }
      addDoubleSidedWestWall(-4.22, yF2Bot, -3.18, yF2Top);          // Solid pine desk wall bay between Tall Window & Clerestory #1
      addDoubleSidedWestWall(-3.18, yF2Bot, 0.34, 1.04);             // Lower pine wall behind framed landscape painting & 88-key digital piano
      addDoubleSidedWestWall(-3.18, 1.48, 0.34, yF2Top);             // Upper golden-pine INSTRUMENT GALLERY wall (9cm strictly below Roof 2!)
      var westClerestories = [
        [-3.18, -2.30], [-2.25, -1.38], [-1.33, -0.45], [-0.41, 0.34]
      ];
      for (var wcIdx = 0; wcIdx < westClerestories.length; wcIdx++) {
        var wcSpan = westClerestories[wcIdx];
        addSideWindowFrameAndGlass(-hw2, -1, wcSpan[0], 1.04, wcSpan[1], 1.48, false);
        if (wcIdx < westClerestories.length - 1) {
          addDoubleSidedWestWall(wcSpan[1], 1.04, westClerestories[wcIdx + 1][0], 1.48);
        }
      }
      addDoubleSidedWestWall(0.34, yF2Bot, zN1, yF2Top);

      // 2) EAST WALL: Tall Panoramic Lake/Dome Window (lz=-5.88..-4.40, ly=0.62..1.72) + 3 Horizontal Kitchen Windows (ly=1.08..1.48)!
      addDoubleSidedEastWall(zNW, yF2Bot, -5.88, yF2Top);            // NE corner plant-shelf post
      addDoubleSidedEastWall(-5.88, yF2Bot, -4.40, 0.62);            // Sill below tall East panoramic window
      if (blindDome > 0.02) {
        var bDmTop = 1.70, bDmBot = bDmTop - (1.70 - 0.64) * blindDome;
        mb.addQuad(hPt(hw2 - 0.06, bDmBot, -5.86), hPt(hw2 - 0.06, bDmBot, -4.42), hPt(hw2 - 0.06, bDmTop, -4.42), hPt(hw2 - 0.06, bDmTop, -5.86), blindFabricCol, 0);
        mb.addQuad(hPt(hw2 - 0.04, bDmBot, -4.42), hPt(hw2 - 0.04, bDmBot, -5.86), hPt(hw2 - 0.04, bDmTop, -5.86), hPt(hw2 - 0.04, bDmTop, -4.42), blindFabricCol, 0);
        mb.addBranch(hPt(hw2 - 0.065, bDmBot, -5.86), hPt(hw2 - 0.065, bDmBot, -4.42), 0.018, 0.018, 4, blindBarCol);
      }
      addDoubleSidedEastWall(-5.88, 1.72, -4.40, yF2Top);            // Lintel above tall East panoramic window (9cm strictly below Roof 2!)
      addSideWindowFrameAndGlass(hw2, 1, -5.88, 0.62, -4.40, 1.72, true);
      addDoubleSidedEastWall(-4.40, yF2Bot, -4.22, yF2Top);          // Post before stove window
      addDoubleSidedEastWall(-4.22, yF2Bot, -0.86, 1.08);            // Lower pine wall behind stove & kitchen counter
      addDoubleSidedEastWall(-4.22, 1.48, -0.86, yF2Top);            // Upper pine wall behind kitchen spice/dish cabinets
      addSideWindowFrameAndGlass(hw2, 1, -4.22, 1.08, -3.48, 1.48, false); // E1: Stove window
      addDoubleSidedEastWall(-3.48, 1.08, -3.14, 1.48);                    // Timber kitchen post
      addSideWindowFrameAndGlass(hw2, 1, -3.14, 1.08, -2.06, 1.48, false); // E2: Prep counter window
      addDoubleSidedEastWall(-2.06, 1.08, -1.94, 1.48);                    // Center sink mullion
      addSideWindowFrameAndGlass(hw2, 1, -1.94, 1.08, -0.86, 1.48, false); // E3: Sink & dish-rack window
      addDoubleSidedEastWall(-0.86, yF2Bot, zN1, yF2Top);

      // 3) NORTH LAKE-FACING WALL: Twin Chamfered Hexagonal Windows (sill 0.34m, transom 0.98m, top 2.16m) + True Far-West Casement Cutout!
      function addDoubleSidedNorthQuad(xA, yA, xB, yB, extCol) {
        var q0 = hPt(xA, yA, zNW), q1 = hPt(xB, yA, zNW), q2 = hPt(xB, yB, zNW), q3 = hPt(xA, yB, zNW);
        mb.addQuad(q0, q1, q2, q3, extCol, 27);
        mb.addQuad(q1, q0, q3, q2, pineInterior, 23);
      }
      function addDoubleSidedNorthTri(xA, yA, xB, yB, xC, yC, extCol) {
        var aT = hPt(xA, yA, zNW), bT = hPt(xB, yB, zNW), cT = hPt(xC, yC, zNW);
        mb.addTri(aT, bT, cT, extCol, 27);
        mb.addTri(bT, aT, cT, pineInterior, 23);
      }
      addDoubleSidedNorthQuad(-hw2, yF2Bot, hw2, 0.34, woodWarm);    // Bottom spandrel band (LiDAR Y=0.34m)
      addDoubleSidedNorthQuad(-2.86, 2.16, 2.86, 2.42, woodWarm);    // Center lintel band below balcony slab (strictly inside Roof 2!)
      // Far-West post framed AROUND the real vertical casement window (lx=-3.44..-3.02, ly=1.04..1.62) & tapered cleanly under Roof 2!
      addDoubleSidedNorthQuad(-hw2, 0.34, -3.44, yF2Top, woodWarm);
      addDoubleSidedNorthQuad(-3.44, 0.34, -3.02, 1.04, woodWarm);
      addDoubleSidedNorthQuad(-3.44, 1.62, -3.02, yF2Top, woodWarm);
      addDoubleSidedNorthQuad(-3.02, 0.34, -2.86, yF2Top, woodWarm);
      addDoubleSidedNorthTri(-hw2, yF2Top, -2.86, yF2Top, -2.86, 2.42, woodWarm);
      addDoubleSidedNorthQuad(-0.18, 0.34, 0.18, 2.16, woodWarm);    // Center timber post between twin panoramic bays
      addDoubleSidedNorthQuad(2.86, 0.34, hw2, yF2Top, woodWarm);    // Far-East post (with 3-tier plant shelves inside!)
      addDoubleSidedNorthTri(2.86, yF2Top, hw2, yF2Top, 2.86, 2.42, woodWarm);
      // 45-degree triangular timber chamfer gussets (from ly=0.34 up to transom ly=0.98!)
      addDoubleSidedNorthTri(-2.86, 0.34, -2.22, 0.34, -2.86, 0.98, woodWarm);
      addDoubleSidedNorthTri(-0.82, 0.34, -0.18, 0.34, -0.18, 0.98, woodWarm);
      addDoubleSidedNorthTri(0.18, 0.34, 0.82, 0.34, 0.18, 0.98, woodWarm);
      addDoubleSidedNorthTri(2.22, 0.34, 2.86, 0.34, 2.86, 0.98, woodWarm);
      mb.addLine(f2L0, f2R0, ink); mb.addLine(f2Lt0, f2Rt0, ink);

      // Far-West North Casement Window frame + see-through glass
      mb.addLine(hPt(-3.44, 1.04, zNW - 0.02), hPt(-3.02, 1.04, zNW - 0.02), whiteFrame);
      mb.addLine(hPt(-3.44, 1.62, zNW - 0.02), hPt(-3.02, 1.62, zNW - 0.02), whiteFrame);
      mb.addLine(hPt(-3.44, 1.04, zNW - 0.02), hPt(-3.44, 1.62, zNW - 0.02), whiteFrame);
      mb.addLine(hPt(-3.02, 1.04, zNW - 0.02), hPt(-3.02, 1.62, zNW - 0.02), whiteFrame);
      deferredWindowQuads.push([
        hPt(-3.42, 1.06, zNW - 0.01), hPt(-3.04, 1.06, zNW - 0.01),
        hPt(-3.04, 1.60, zNW - 0.01), hPt(-3.42, 1.60, zNW - 0.01),
        seeThroughGlassCol, glassFlag
      ]);

      // Twin Chamfered Hexagonal Panoramic Windows + White Roller-Blind Pelmet Boxes (13_north_lake_wall_clean.jpg!)
      var chamferBays = [
        { x0: -2.86, x1: -0.18 }, // West panoramic bay
        { x0: 0.18,  x1: 2.86 }   // East panoramic bay
      ];
      for (var cb = 0; cb < chamferBays.length; cb++) {
        var cBay = chamferBays[cb];
        var chCut = 0.64;
        var yMidBar = 0.98, yTopWin = 2.16, yBotWin = 0.34;
        var zWin = zNW - 0.02;

        var u00 = hPt(cBay.x0, yMidBar, zWin), u10 = hPt(cBay.x1, yMidBar, zWin);
        var u11 = hPt(cBay.x1, yTopWin, zWin), u01 = hPt(cBay.x0, yTopWin, zWin);
        var t00 = hPt(cBay.x0 + chCut, yBotWin, zWin);
        var t10 = hPt(cBay.x1 - chCut, yBotWin, zWin);
        var t11 = hPt(cBay.x1, yMidBar - 0.02, zWin);
        var t01 = hPt(cBay.x0, yMidBar - 0.02, zWin);
        deferredWindowQuads.push([u00, u10, u11, u01, seeThroughGlassCol, glassFlag]);
        deferredWindowQuads.push([t00, t10, t11, t01, seeThroughGlassCol, glassFlag]);

        // Interior white roller-blind pelmet header box across top of each panoramic bay
        var pelmPos = hPt((cBay.x0 + cBay.x1) * 0.5, 2.16, zNW + 0.07);
        mb.addBox(pelmPos[0], hY + 2.16, pelmPos[2], cBay.x1 - cBay.x0 + 0.06, 0.10, 0.10, houseYaw, whiteFrame, 0);
        if (blindForest > 0.02) {
          var bFrTop = yTopWin - 0.02;
          var bFrBot = bFrTop - (yTopWin - yBotWin - 0.04) * blindForest;
          var bFrZ = zNW + 0.065;
          mb.addQuad(hPt(cBay.x0 + 0.02, bFrBot, bFrZ), hPt(cBay.x1 - 0.02, bFrBot, bFrZ), hPt(cBay.x1 - 0.02, bFrTop, bFrZ), hPt(cBay.x0 + 0.02, bFrTop, bFrZ), blindFabricCol, 0);
          mb.addQuad(hPt(cBay.x1 - 0.02, bFrBot, bFrZ - 0.015), hPt(cBay.x0 + 0.02, bFrBot, bFrZ - 0.015), hPt(cBay.x0 + 0.02, bFrTop, bFrZ - 0.015), hPt(cBay.x1 - 0.02, bFrTop, bFrZ - 0.015), blindFabricCol, 0);
          mb.addBranch(hPt(cBay.x0 + 0.02, bFrBot, bFrZ + 0.01), hPt(cBay.x1 - 0.02, bFrBot, bFrZ + 0.01), 0.020, 0.020, 4, blindBarCol);
          // Subtle horizontal slatted roller blind texture lines
          for (var sLineY = bFrBot + 0.16; sLineY < bFrTop - 0.06; sLineY += 0.18) {
            mb.addLine(hPt(cBay.x0 + 0.03, sLineY, bFrZ + 0.008), hPt(cBay.x1 - 0.03, sLineY, bFrZ + 0.008), [0.74, 0.69, 0.60, 0.55]);
          }
        }

        // Brushed anodized-aluminum 3D perimeter frame trim on Twin Chamfered Hexagonal Panoramic Windows (construcao-casa-aframe-fachada.jpg!)
        var silverAlum = [0.79, 0.81, 0.83, 1.0];
        var fMidX = (cBay.x0 + cBay.x1) * 0.5;
        mb.addBox(hPt(fMidX, yTopWin, zWin - 0.01)[0], hY + yTopWin - 0.03, hPt(fMidX, yTopWin, zWin - 0.01)[2], cBay.x1 - cBay.x0 + 0.06, 0.07, 0.06, houseYaw, silverAlum, 0);
        mb.addBox(hPt(fMidX, yMidBar, zWin - 0.01)[0], hY + yMidBar - 0.025, hPt(fMidX, yMidBar, zWin - 0.01)[2], cBay.x1 - cBay.x0 + 0.06, 0.06, 0.06, houseYaw, silverAlum, 0);
        mb.addBox(hPt(fMidX, yBotWin, zWin - 0.01)[0], hY + yBotWin - 0.02, hPt(fMidX, yBotWin, zWin - 0.01)[2], (cBay.x1 - cBay.x0) - chCut * 2 + 0.06, 0.06, 0.06, houseYaw, silverAlum, 0);
        mb.addBranch(t01, t00, 0.032, 0.032, 4, silverAlum);
        mb.addBranch(t10, t11, 0.032, 0.032, 4, silverAlum);
        mb.addBranch(u00, u01, 0.032, 0.032, 4, silverAlum);
        mb.addBranch(u10, u11, 0.032, 0.032, 4, silverAlum);

        mb.addLine(u01, u11, silverAlum);
        mb.addLine(u01, u00, silverAlum);
        mb.addLine(u11, u10, silverAlum);
        mb.addLine(u00, u10, silverAlum);
        mb.addLine(t01, t00, silverAlum);
        mb.addLine(t00, t10, silverAlum);
        mb.addLine(t10, t11, silverAlum);
        var m1x = lerp(cBay.x0, cBay.x1, 0.333), m2x = lerp(cBay.x0, cBay.x1, 0.667);
        mb.addLine(hPt(m1x, yMidBar, zWin), hPt(m1x, yTopWin, zWin), silverAlum);
        mb.addLine(hPt(m2x, yMidBar, zWin), hPt(m2x, yTopWin, zWin), silverAlum);
        mb.addLine(hPt((cBay.x0 + cBay.x1) * 0.5, yBotWin, zWin), hPt((cBay.x0 + cBay.x1) * 0.5, yMidBar, zWin), silverAlum);
      }

      // Seal ONLY the 43cm exterior step-in return shoulders (|lx| = 3.22..3.65) beveled strictly along Roof 2 slope (9cm below roofMetal)!
      var hwStepIn = southRoof.wallHalfWidth; // 3.22m
      var yStepInTop = yNorthRoofAt(hwStepIn) - 0.09;
      function addWestReturnQuad(xA, yA, xB, yB) {
        mb.addQuad(hPt(xA, yA, zN1), hPt(xB, yA, zN1), hPt(xB, yB, zN1), hPt(xA, yB, zN1), pineInterior, 0);
        mb.addQuad(hPt(xB, yA, zN1 + 0.02), hPt(xA, yA, zN1 + 0.02), hPt(xA, yB, zN1 + 0.02), hPt(xB, yB, zN1 + 0.02), woodDark, 0);
      }
      function addReturnSlopeTri(xA, yA, xB, yB, xC, yC) {
        mb.addTri(hPt(xA, yA, zN1), hPt(xB, yB, zN1), hPt(xC, yC, zN1), pineInterior, 0);
        mb.addTri(hPt(xB, yB, zN1 + 0.02), hPt(xA, yA, zN1 + 0.02), hPt(xC, yC, zN1 + 0.02), woodDark, 0);
      }
      addWestReturnQuad(-hw2, yF2Bot, -3.58, yF2Top);
      addWestReturnQuad(-3.58, yF2Bot, -3.26, 1.42);
      addWestReturnQuad(-3.58, 1.74, -3.26, yF2Top);
      addWestReturnQuad(-3.26, yF2Bot, -hwStepIn, yF2Top);
      addReturnSlopeTri(-hw2, yF2Top, -hwStepIn, yF2Top, -hwStepIn, yStepInTop);
      mb.addLine(hPt(-3.58, 1.42, zN1 - 0.01), hPt(-3.26, 1.42, zN1 - 0.01), whiteFrame);
      mb.addLine(hPt(-3.58, 1.74, zN1 - 0.01), hPt(-3.26, 1.74, zN1 - 0.01), whiteFrame);
      mb.addLine(hPt(-3.58, 1.42, zN1 - 0.01), hPt(-3.58, 1.74, zN1 - 0.01), whiteFrame);
      mb.addLine(hPt(-3.26, 1.42, zN1 - 0.01), hPt(-3.26, 1.74, zN1 - 0.01), whiteFrame);
      deferredWindowQuads.push([
        hPt(-3.56, 1.44, zN1 + 0.01), hPt(-3.28, 1.44, zN1 + 0.01),
        hPt(-3.28, 1.72, zN1 + 0.01), hPt(-3.56, 1.72, zN1 + 0.01),
        seeThroughGlassCol, glassFlag
      ]);
      if (mb.catalog) mb.catalog.begin('conference-passes');
      // Five conference passes below the small return window beside the piano.
      // Slightly tilted cards, doubled woven straps, metal clips and printed stripes.
      var rail = hPt(-3.42, 1.34, zN1 - 0.018);
      mb.addBox(rail[0], rail[1], rail[2], 0.38, 0.027, 0.034, houseYaw, woodWarm, 23);
      var ribbons = [[1, 0.24, 0.24, 1], [0.18, 0.72, 1, 1], [0.16, 0.93, 0.64, 1],
        [1, 0.73, 0.12, 1], [0.81, 0.45, 1, 1]];
      ribbons.forEach(function (color, i) {
        var x = -3.565 + i * 0.073, y = [0.95, 1.03, 0.91, 1.01, 0.94][i];
        var tilt = [-0.08, 0.06, -0.12, 0.09, -0.05][i];
        function card(u, v, depth) {
          return hPt(x + u + tilt * v, y + v - tilt * u, zN1 - 0.059 - depth);
        }
        function print(u, v, w, h, depth, ink) {
          mb.addQuad(card(u, v, depth), card(u, v + h, depth), card(u + w, v + h, depth),
            card(u + w, v, depth), ink, 0);
        }
        [-1, 1].forEach(function (side) {
          var hook = x + side * 0.021;
          mb.addQuad(hPt(hook - 0.007, 1.355, zN1 - 0.036), hPt(hook + 0.007, 1.355, zN1 - 0.036),
            card(0.006, 0.014, 0), card(-0.006, 0.014, 0), color, 0);
        });
        print(-0.008, -0.008, 0.016, 0.027, 0.001, silverTrim);
        print(-0.033, -0.095, 0.066, 0.095, 0, whiteFrame);
        print(-0.033, -0.026, 0.066, 0.026, 0.002, color);
        print(-0.033, -0.095, 0.066, 0.012, 0.002, color);
        print(-0.025, -0.047, 0.047, 0.008, 0.002, woodDark);
        print(-0.025, -0.061, 0.03, 0.005, 0.002, woodDark);
        print(0.011, -0.076, 0.015, 0.015, 0.002, woodDark);
      });
      if (mb.catalog) mb.catalog.end('conference-passes');
      mb.addQuad(hPt(hwStepIn, yF2Bot, zN1), hPt(hw2, yF2Bot, zN1), hPt(hw2, yF2Top, zN1), hPt(hwStepIn, yF2Top, zN1), pineInterior, 0);
      mb.addQuad(hPt(hw2, yF2Bot, zN1 + 0.02), hPt(hwStepIn, yF2Bot, zN1 + 0.02), hPt(hwStepIn, yF2Top, zN1 + 0.02), hPt(hw2, yF2Top, zN1 + 0.02), woodDark, 0);
      addReturnSlopeTri(hwStepIn, yF2Top, hw2, yF2Top, hwStepIn, yStepInTop);

      // =======================================================================
      // WALKABLE 1º ANDAR INTERIOR (Calibrated to 3D LiDAR Scan Polygons!)
      // =======================================================================
      var mainFloorCol = [0.54, 0.36, 0.21, 1.0];
      mb.addQuad(hPt(-3.55, 0.0, zN0 + 0.06), hPt(-3.55, 0.0, -4.52), hPt(3.55, 0.0, -4.52), hPt(3.55, 0.0, zN0 + 0.06), mainFloorCol, 0, [0, 1, 0]);
      mb.addQuad(hPt(-3.55, 0.0, -4.52), hPt(-3.55, 0.0, -1.36), hPt(-2.98, 0.0, -1.36), hPt(-2.98, 0.0, -4.52), mainFloorCol, 0, [0, 1, 0]);
      mb.addQuad(hPt(-2.14, 0.0, -4.52), hPt(-2.14, 0.0, -1.36), hPt(3.55, 0.0, -1.36), hPt(3.55, 0.0, -4.52), mainFloorCol, 0, [0, 1, 0]);
      mb.addQuad(hPt(-3.55, 0.0, -1.36), hPt(-3.55, 0.0, zN1), hPt(3.55, 0.0, zN1), hPt(3.55, 0.0, -1.36), mainFloorCol, 0, [0, 1, 0]);
      // South 6x6m cabin floor clipped strictly inside ±hwStepIn (±3.18m < 3.22m) so zero floor edge protrudes outside the cabin walls!
      mb.addQuad(hPt(-3.18, 0.0, zN1), hPt(-3.18, 0.0, 6.42), hPt(3.18, 0.0, 6.42), hPt(3.18, 0.0, zN1), mainFloorCol, 0, [0, 1, 0]);

      // CLOSED FLUSH HARDWOOD FLOOR HATCH ("tampão do porão" — IMG_0769.jpg!) — replaces non-existent guardrail!
      // The ergonomic computer chair rolls directly on top of this closed multi-plank trapdoor!
      if (mb.catalog) mb.catalog.begin('tampao-porao');
      var hPlanks = 18;
      for (var hpi = 0; hpi < hPlanks; hpi++) {
        var hpz0 = lerp(-4.52, -1.36, hpi / hPlanks);
        var hpz1 = lerp(-4.52, -1.36, (hpi + 1) / hPlanks);
        var hpCol = (hpi % 4 === 0) ? [0.36, 0.24, 0.16, 1.0] : ((hpi % 3 === 0) ? [0.58, 0.38, 0.22, 1.0] : [0.46, 0.31, 0.20, 1.0]);
        mb.addQuad(hPt(-2.98, 0.004, hpz0), hPt(-2.98, 0.004, hpz1 - 0.006), hPt(-2.14, 0.004, hpz1 - 0.006), hPt(-2.14, 0.004, hpz0), hpCol, 0, [0, 1, 0]);
      }
      // Subtle recessed seam perimeter + 2 silver strap hinges on West edge + recessed brass pull ring on East edge!
      mb.addLine(hPt(-2.98, 0.007, -4.52), hPt(-2.98, 0.007, -1.36), [0.16, 0.10, 0.06, 0.9]);
      mb.addLine(hPt(-2.14, 0.007, -4.52), hPt(-2.14, 0.007, -1.36), [0.16, 0.10, 0.06, 0.9]);
      mb.addLine(hPt(-2.98, 0.007, -4.52), hPt(-2.14, 0.007, -4.52), [0.16, 0.10, 0.06, 0.9]);
      mb.addLine(hPt(-2.98, 0.007, -1.36), hPt(-2.14, 0.007, -1.36), [0.16, 0.10, 0.06, 0.9]);
      [-4.12, -1.82].forEach(function (hz) {
        mb.addBox(hPt(-2.92, 0.005, hz)[0], hY + 0.005, hPt(-2.92, 0.005, hz)[2], 0.12, 0.010, 0.075, houseYaw, silverTrim, 0);
      });
      mb.addCylinder(hPt(-2.30, 0.005, -2.92)[0], hY + 0.005, hPt(-2.30, 0.005, -2.92)[2], 0.048, 0.048, 0.012, 8, [0.76, 0.62, 0.28, 1.0], 0);
      if (mb.catalog) mb.catalog.end('tampao-porao');

      // Exposed timber ceiling beams (clipped to 5.76m span strictly inside Roof 2!)
      for (var rbm = -6; rbm <= 0; rbm++) {
        var zBeam = rbm * 1.05;
        mb.addBox(hPt(0, 2.38, zBeam)[0], hY + 2.38, hPt(0, 2.38, zBeam)[2], 5.76, 0.10, 0.14, houseYaw, woodDark, 0);
      }
      // Central structural tie beam across the 6x7m expansion at lz = -3.30 (aligned 28.5cm north of the West AC start!)
      var postBeamMid = hPt(0.18, 2.36, -3.30);
      mb.addBox(postBeamMid[0], hY + 2.36, postBeamMid[2], 6.82, 0.14, 0.16, houseYaw, woodDark, 0, ink);

      // 3 Interior Structural Posts inside the 6x7m expansion (lz = -3.30, 53cm inward from West wall & ~28.5cm from AC front!)
      if (mb.catalog) mb.catalog.begin('post-west-ac');
      var postAcPos = hPt(-3.12, 0.0, -3.30);
      mb.addCylinder(postAcPos[0], hY, postAcPos[2], 0.115, 0.105, 2.42, 8, [0.36, 0.22, 0.12, 1.0], 0);
      mb.addBox(postAcPos[0], hY, postAcPos[2], 0.24, 0.07, 0.24, houseYaw, woodDark, 0, ink);
      if (mb.catalog) mb.catalog.end('post-west-ac');

      if (mb.catalog) mb.catalog.begin('post-mid-kitchen');
      var postMidKPos = hPt(2.84, 0.0, -3.30);
      mb.addCylinder(postMidKPos[0], hY, postMidKPos[2], 0.105, 0.095, 2.42, 8, [0.40, 0.24, 0.13, 1.0], 0);
      mb.addBox(postMidKPos[0], hY, postMidKPos[2], 0.22, 0.07, 0.22, houseYaw, woodDark, 0, ink);
      if (mb.catalog) mb.catalog.end('post-mid-kitchen');

      if (mb.catalog) mb.catalog.begin('post-east-embedded');
      var postEastEmbPos = hPt(3.48, 0.0, -3.30);
      mb.addBox(postEastEmbPos[0], hY, postEastEmbPos[2], 0.20, 2.42, 0.20, houseYaw, [0.35, 0.21, 0.11, 1.0], 0, ink);
      if (mb.catalog) mb.catalog.end('post-east-embedded');

      // Central round timber post standing flush at the North head/end of the kitchen table (lx=+0.06, lz=-2.44)
      if (mb.catalog) mb.catalog.begin('poste-central-mesa');
      var postTableHeadPos = hPt(0.06, 0.0, -2.44);
      mb.addCylinder(postTableHeadPos[0], hY, postTableHeadPos[2], 0.105, 0.095, 2.42, 8, [0.40, 0.24, 0.13, 1.0], 0);
      mb.addBox(postTableHeadPos[0], hY, postTableHeadPos[2], 0.22, 0.07, 0.22, houseYaw, woodDark, 0, ink);
      if (mb.catalog) mb.catalog.end('poste-central-mesa');

      // Large Carved Junction Post near the stairs joining the 6x6m & 6x7m houses (Indian faces + tropical fruit reliefs!)
      if (mb.catalog) mb.catalog.begin('poste-faces-indianas');
      var ctrPillar = hPt(0.06, 0.0, -0.06);
      mb.addCylinder(ctrPillar[0], hY, ctrPillar[2], 0.145, 0.132, 2.42, 10, [0.42, 0.25, 0.13, 1.0], 0);
      mb.addCylinder(ctrPillar[0], hY, ctrPillar[2], 0.175, 0.160, 0.10, 10, woodDark, 0); // Heavy base plinth
      mb.addCylinder(ctrPillar[0], hY + 2.30, ctrPillar[2], 0.165, 0.175, 0.12, 10, woodDark, 0); // Crown collar
      // Sculpted carved Indian Face relief tiers facing North, West & South-East (from mesa_side_ultra scan!)
      var faceAngles = [0.0, Math.PI * 0.55, -Math.PI * 0.55, Math.PI];
      var faceTiersY = [1.14, 1.56, 1.96];
      for (var fti = 0; fti < faceTiersY.length; fti++) {
        var fyT = faceTiersY[fti];
        for (var fai = 0; fai < faceAngles.length; fai++) {
          var fa = faceAngles[fai] + (fti % 2) * 0.35;
          var fxO = 0.06 + Math.sin(fa) * 0.138;
          var fzO = -0.06 + Math.cos(fa) * 0.138;
          var fp = hPt(fxO, fyT, fzO);
          var maskCol = (fti === 0) ? [0.18, 0.32, 0.52, 1.0] : ((fti === 1) ? [0.68, 0.34, 0.18, 1.0] : [0.76, 0.58, 0.22, 1.0]);
          mb.addBox(fp[0], hY + fyT - 0.13, fp[2], 0.11, 0.26, 0.045, houseYaw - fa, maskCol, 0, [0.22, 0.12, 0.06, 0.85]);
          // Carved brow & nose ridge + glowing ochre/cream eyes
          var np = hPt(0.06 + Math.sin(fa) * 0.158, fyT + 0.01, -0.06 + Math.cos(fa) * 0.158);
          mb.addBox(np[0], hY + fyT - 0.03, np[2], 0.025, 0.085, 0.03, houseYaw - fa, [0.84, 0.68, 0.42, 1.0], 0);
          [-0.028, 0.028].forEach(function (eo) {
            var ep = hPt(0.06 + Math.sin(fa) * 0.156 + Math.cos(fa) * eo, fyT + 0.045, -0.06 + Math.cos(fa) * 0.156 - Math.sin(fa) * eo);
            mb.addBox(ep[0], hY + fyT + 0.035, ep[2], 0.022, 0.022, 0.02, houseYaw - fa, [0.95, 0.90, 0.72, 1.0], 0);
          });
        }
      }
      // Carved Tropical Fruit Relief Medallions ringing lower shaft (ly = 0.66..0.90)
      for (var frm = 0; frm < 6; frm++) {
        var fra = (frm / 6) * Math.PI * 2;
        var frP = hPt(0.06 + Math.sin(fra) * 0.145, 0.78, -0.06 + Math.cos(fra) * 0.145);
        var frCol = (frm % 3 === 0) ? [0.88, 0.66, 0.18, 1.0] : ((frm % 3 === 1) ? [0.22, 0.56, 0.24, 1.0] : [0.82, 0.38, 0.18, 1.0]);
        mb.addLowPolySphere(frP[0], hY + 0.78, frP[2], 0.055, 0.075, 0.055, 3, 5, frCol, 0);
      }
      if (mb.catalog) mb.catalog.end('poste-faces-indianas');

      // Carved Stone Pedestal Sink (pia esculpida) nestled right on the East side of the carved center/junction post!
      if (mb.catalog) mb.catalog.begin('pia-esculpida');
      var csP = hPt(0.36, 0.0, -0.06);
      mb.addCylinder(csP[0], hY, csP[2], 0.11, 0.085, 0.72, 7, [0.46, 0.44, 0.40, 1.0], 0); // Sculpted stone pedestal base
      mb.addLowPolySphere(csP[0], hY + 0.78, csP[2], 0.23, 0.10, 0.19, 4, 8, [0.76, 0.72, 0.65, 1.0], 0); // Organic carved stone basin
      mb.addCylinder(csP[0], hY + 0.855, csP[2], 0.17, 0.17, 0.02, 8, [0.20, 0.56, 0.66, 0.85], 0); // Glinting water pool inside basin
      mb.addBranch(hPt(0.24, 0.84, -0.06), hPt(0.24, 1.08, -0.06), 0.015, 0.013, 5, [0.42, 0.30, 0.18, 1.0]); // Dark bronze faucet stem
      mb.addBranch(hPt(0.24, 1.08, -0.06), hPt(0.36, 1.05, -0.06), 0.013, 0.011, 5, [0.42, 0.30, 0.18, 1.0]); // Curved spout
      if (mb.catalog) mb.catalog.end('pia-esculpida');

      // A) NORTH-WEST LIVING NOOK: Cream Sofa PUSHED TIGHT into NW corner, Striped Woven Rug, White Ottoman, Framed Botanical Art + Rustic Live-Edge Rack & Lamp!
      for (var rgS = 0; rgS < 9; rgS++) {
        var rx0 = -2.55 + rgS * 0.26, rx1 = rx0 + 0.24;
        var rugTone = (rgS % 3 === 0) ? [0.62, 0.34, 0.27, 1.0] : ((rgS % 3 === 1) ? [0.32, 0.46, 0.48, 1.0] : [0.76, 0.68, 0.54, 1.0]);
        mb.addQuad(hPt(rx0, 0.012, -6.25), hPt(rx0, 0.012, -3.55), hPt(rx1, 0.012, -3.55), hPt(rx1, 0.012, -6.25), rugTone, 0, [0, 1, 0]);
      }
      var nwSofa = hPt(-3.22, 0.0, -5.88), nwSofaBack = hPt(-3.52, 0.38, -5.88);
      mb.addBox(nwSofa[0], hY, nwSofa[2], 0.78, 0.40, 1.78, houseYaw, [0.91, 0.89, 0.85, 1.0], 0, [0.72, 0.68, 0.62, 0.6]);
      mb.addBox(nwSofaBack[0], hY + 0.38, nwSofaBack[2], 0.20, 0.42, 1.76, houseYaw, [0.94, 0.92, 0.88, 1.0], 0);
      mb.addBox(hPt(-3.22, 0.38, -6.68)[0], hY + 0.38, hPt(-3.22, 0.38, -6.68)[2], 0.78, 0.42, 0.16, houseYaw, [0.94, 0.92, 0.88, 1.0], 0); // North corner bolster arm

      // Living Room Sideboard Counter ("balcão da sala" — mov_f01/f02.jpg!) beneath West Clerestory Windows & Instruments!
      if (mb.catalog) mb.catalog.begin('balcao-sala');
      var bcX = -3.32, bcZ = -2.26, bcLen = 2.08, bcH = 0.86;
      var bcPos = hPt(bcX, 0.0, bcZ);
      mb.addBox(bcPos[0], hY, bcPos[2], 0.48, bcH - 0.05, bcLen, houseYaw, [0.46, 0.27, 0.17, 1.0], 0, ink);
      mb.addBox(bcPos[0], hY + bcH - 0.05, bcPos[2], 0.52, 0.05, bcLen + 0.06, houseYaw, [0.68, 0.48, 0.29, 1.0], 0, ink);
      // Open North cubby: trailing pothos plant, colorful vertical books & woven seagrass basket
      mb.addBox(hPt(bcX + 0.04, 0.38, -3.02)[0], hY + 0.38, hPt(bcX + 0.04, 0.38, -3.02)[2], 0.40, 0.03, 0.46, houseYaw, [0.56, 0.35, 0.20, 1.0], 0);
      mb.addBox(hPt(bcX + 0.04, 0.04, -3.02)[0], hY + 0.04, hPt(bcX + 0.04, 0.04, -3.02)[2], 0.36, 0.24, 0.38, houseYaw, [0.62, 0.48, 0.30, 1.0], 0, ink); // Woven basket
      [[0.18, 0.56, 0.26], [0.84, 0.66, 0.18], [0.22, 0.44, 0.68], [0.76, 0.28, 0.22]].forEach(function (bcC, bIdx) {
        mb.addBox(hPt(bcX + 0.14, 0.41, -2.86 + bIdx * 0.036)[0], hY + 0.41, hPt(bcX + 0.14, 0.41, -2.86 + bIdx * 0.036)[2], 0.16, 0.22, 0.03, houseYaw, [bcC[0], bcC[1], bcC[2], 1.0], 0);
      });
      mb.addLowPolySphere(hPt(bcX + 0.12, 0.48, -3.14)[0], hY + 0.48, hPt(bcX + 0.12, 0.48, -3.14)[2], 0.12, 0.16, 0.12, 3, 5, [0.18, 0.46, 0.20, 1.0], 0); // Trailing pothos
      // Double raised-panel warm pine doors (center-north) + black wrought-iron hinges & ring pulls
      [-2.52, -2.14].forEach(function (dz) {
        mb.addBox(hPt(bcX + 0.245, 0.06, dz)[0], hY + 0.06, hPt(bcX + 0.245, 0.06, dz)[2], 0.025, 0.72, 0.35, houseYaw, [0.76, 0.54, 0.34, 1.0], 0, ink);
        mb.addBox(hPt(bcX + 0.262, 0.62, dz + (dz < -2.3 ? 0.12 : -0.12))[0], hY + 0.62, hPt(bcX + 0.262, 0.62, dz + (dz < -2.3 ? 0.12 : -0.12))[2], 0.018, 0.055, 0.055, houseYaw, [0.12, 0.12, 0.14, 1.0], 0);
      });
      // 4-drawer reddish-cedar stack with black iron ring pulls
      for (var bdr = 0; bdr < 4; bdr++) {
        var bdy = 0.06 + bdr * 0.185;
        mb.addBox(hPt(bcX + 0.245, bdy, -1.78)[0], hY + bdy, hPt(bcX + 0.245, bdy, -1.78)[2], 0.025, 0.16, 0.34, houseYaw, [0.64, 0.38, 0.26, 1.0], 0, ink);
        mb.addBox(hPt(bcX + 0.262, bdy + 0.065, -1.78)[0], hY + bdy + 0.065, hPt(bcX + 0.262, bdy + 0.065, -1.78)[2], 0.018, 0.045, 0.045, houseYaw, [0.12, 0.12, 0.14, 1.0], 0);
      }
      // Single tall raised-panel pine door (South end)
      mb.addBox(hPt(bcX + 0.245, 0.06, -1.42)[0], hY + 0.06, hPt(bcX + 0.245, 0.06, -1.42)[2], 0.025, 0.72, 0.34, houseYaw, [0.76, 0.54, 0.34, 1.0], 0, ink);
      mb.addBox(hPt(bcX + 0.262, 0.62, -1.54)[0], hY + 0.62, hPt(bcX + 0.262, 0.62, -1.54)[2], 0.018, 0.055, 0.055, houseYaw, [0.12, 0.12, 0.14, 1.0], 0);
      // Sideboard top decor (mov_f02.jpg): green bamboo bottle, carved wooden canoe seed bowl, ribbed white ceramic pot, cream candle, large portrait & green pine candle!
      mb.addCylinder(hPt(bcX + 0.02, bcH, -3.08)[0], hY + bcH, hPt(bcX + 0.02, bcH, -3.08)[2], 0.036, 0.028, 0.18, 6, [0.36, 0.66, 0.36, 0.88], 0);
      mb.addBox(hPt(bcX + 0.02, bcH, -2.42)[0], hY + bcH, hPt(bcX + 0.02, bcH, -2.42)[2], 0.16, 0.075, 0.42, houseYaw, [0.56, 0.38, 0.22, 1.0], 0, ink); // Carved boat bowl
      mb.addLowPolySphere(hPt(bcX + 0.02, bcH + 0.08, -2.42)[0], hY + bcH + 0.08, hPt(bcX + 0.02, bcH + 0.08, -2.42)[2], 0.07, 0.045, 0.15, 3, 6, [0.36, 0.24, 0.16, 1.0], 0); // Dried pods
      mb.addCylinder(hPt(bcX + 0.02, bcH, -1.92)[0], hY + bcH, hPt(bcX + 0.02, bcH, -1.92)[2], 0.068, 0.065, 0.14, 7, [0.92, 0.92, 0.90, 1.0], 0); // Ribbed white pot
      mb.addLowPolySphere(hPt(bcX + 0.02, bcH + 0.22, -1.92)[0], hY + bcH + 0.22, hPt(bcX + 0.02, bcH + 0.22, -1.92)[2], 0.12, 0.10, 0.12, 3, 5, [0.24, 0.56, 0.24, 1.0], 0);
      mb.addCylinder(hPt(bcX + 0.04, bcH, -1.72)[0], hY + bcH, hPt(bcX + 0.04, bcH, -1.72)[2], 0.036, 0.036, 0.11, 7, [0.94, 0.92, 0.78, 1.0], 0); // Cream pillar candle
      mb.addBox(hPt(bcX - 0.06, bcH, -1.52)[0], hY + bcH, hPt(bcX - 0.06, bcH, -1.52)[2], 0.03, 0.30, 0.24, houseYaw, [0.84, 0.80, 0.74, 1.0], 0, ink); // Portrait frame
      mb.addCylinder(hPt(bcX + 0.06, bcH, -1.30)[0], hY + bcH, hPt(bcX + 0.06, bcH, -1.30)[2], 0.045, 0.008, 0.12, 7, [0.24, 0.68, 0.32, 1.0], 0); // Green spiral tree candle
      if (mb.catalog) mb.catalog.end('balcao-sala');
      // Framed botanical painting on NW post north of Tall West Window
      mb.addQuad(hPt(-3.61, 1.04, -6.48), hPt(-3.61, 1.04, -5.86), hPt(-3.61, 1.66, -5.86), hPt(-3.61, 1.66, -6.48), [0.16, 0.28, 0.20, 1.0], 0);
      mb.addLine(hPt(-3.605, 1.04, -6.48), hPt(-3.605, 1.04, -5.86), woodDark);
      mb.addLine(hPt(-3.605, 1.66, -6.48), hPt(-3.605, 1.66, -5.86), woodDark);

      // Rustic Live-Edge Living Room Rack (rack_rustico_da_sala_13_16_36) facing the North panoramic window overlooking the reserve!
      if (mb.catalog) mb.catalog.begin('rack-rustico-sala');
      var rackMain = hPt(-1.52, 0.0, -6.42);
      var rackCol = [0.50, 0.30, 0.16, 1.0], rackEdge = [0.34, 0.19, 0.10, 1.0];
      // Lower live-edge shelf (ly=0.07..0.11) + main top slab (ly=0.29..0.35) + raised sculptural root/slab ends
      mb.addBox(rackMain[0], hY + 0.06, rackMain[2], 2.02, 0.045, 0.42, houseYaw, rackEdge, 0, ink);
      mb.addBox(rackMain[0], hY + 0.29, rackMain[2], 2.12, 0.055, 0.44, houseYaw, rackCol, 0, ink);
      mb.addBox(hPt(-2.46, 0.0, -6.42)[0], hY, hPt(-2.46, 0.0, -6.42)[2], 0.22, 0.72, 0.42, houseYaw + 0.05, rackCol, 0, ink); // Sculpted West slab crest
      mb.addBox(hPt(-0.56, 0.0, -6.42)[0], hY, hPt(-0.56, 0.0, -6.42)[2], 0.20, 0.56, 0.40, houseYaw - 0.04, rackCol, 0, ink); // Sculpted East slab crest
      mb.addBox(hPt(-1.52, 0.0, -6.42)[0], hY, hPt(-1.52, 0.0, -6.42)[2], 0.14, 0.29, 0.34, houseYaw, rackEdge, 0); // Center leg support
      // Lower-shelf colorful book stack (zoom_rack.jpg U=+0.12)
      var bookCols = [[0.86, 0.66, 0.18, 1.0], [0.24, 0.46, 0.68, 1.0], [0.76, 0.34, 0.24, 1.0], [0.34, 0.56, 0.38, 1.0]];
      for (var bkI = 0; bkI < bookCols.length; bkI++) {
        var bkP = hPt(-1.36, 0.105 + bkI * 0.036, -6.42);
        mb.addBox(bkP[0], hY + 0.105 + bkI * 0.036, bkP[2], 0.24 - bkI * 0.015, 0.032, 0.18, houseYaw + (bkI % 2 === 0 ? 0.04 : -0.05), bookCols[bkI], 0);
      }
      // Leaning painted face art (green frame, terracotta/red mask face), dried flower glass vase & moss/fern planter
      var faceArtP = hPt(-1.46, 0.345, -6.54);
      mb.addBox(faceArtP[0], hY + 0.345, faceArtP[2], 0.22, 0.26, 0.025, houseYaw, [0.30, 0.44, 0.26, 1.0], 0, ink);
      mb.addBox(hPt(-1.46, 0.42, -6.52)[0], hY + 0.41, hPt(-1.46, 0.42, -6.52)[2], 0.11, 0.13, 0.015, houseYaw, [0.76, 0.26, 0.20, 1.0], 0);
      var rackVaseP = hPt(-1.14, 0.345, -6.44);
      mb.addCylinder(rackVaseP[0], hY + 0.345, rackVaseP[2], 0.048, 0.036, 0.15, 6, [0.74, 0.84, 0.86, 0.88], 0);
      mb.addLowPolySphere(rackVaseP[0], hY + 0.56, rackVaseP[2], 0.09, 0.10, 0.09, 3, 5, [0.68, 0.62, 0.50, 1.0], 0);
      var rackMossP = hPt(-0.88, 0.345, -6.44);
      mb.addCylinder(rackMossP[0], hY + 0.345, rackMossP[2], 0.085, 0.075, 0.10, 6, [0.36, 0.24, 0.16, 1.0], 0);
      mb.addLowPolySphere(rackMossP[0], hY + 0.48, rackMossP[2], 0.11, 0.08, 0.11, 3, 5, [0.30, 0.52, 0.22, 1.0], 0);
      if (mb.catalog) mb.catalog.end('rack-rustico-sala');

      // Stone & Spiral-Vine Table Lamp (abajur_pedra_e_cipo_aspiral_13_16_36) + twine-wrapped white ceramic pot on West rack end!
      if (mb.catalog) mb.catalog.begin('abajur-pedra-cipo');
      var lampBaseP = hPt(-2.20, 0.345, -6.42);
      // Rustic wood-slice slab + dark river stone base
      mb.addCylinder(lampBaseP[0], hY + 0.345, lampBaseP[2], 0.14, 0.13, 0.035, 7, [0.46, 0.30, 0.18, 1.0], 0);
      mb.addLowPolySphere(lampBaseP[0], hY + 0.42, lampBaseP[2], 0.095, 0.065, 0.085, 3, 5, [0.28, 0.29, 0.31, 1.0], 0);
      // Helical twisted vine stem (cipó espiral) climbing from stone base up to lampshade
      var vinePts = 6;
      for (var vs = 0; vs < vinePts; vs++) {
        var vt0 = vs / vinePts, vt1 = (vs + 1) / vinePts;
        var va0 = vt0 * Math.PI * 2.4, va1 = vt1 * Math.PI * 2.4;
        var vr = 0.042 * (1 - vt0 * 0.25);
        mb.addBranch(
          hPt(-2.20 + Math.cos(va0) * vr, 0.44 + vt0 * 0.38, -6.42 + Math.sin(va0) * vr),
          hPt(-2.20 + Math.cos(va1) * vr, 0.44 + vt1 * 0.38, -6.42 + Math.sin(va1) * vr),
          0.014, 0.012, 4, [0.40, 0.28, 0.16, 1.0]
        );
      }
      // Cream tapered cone lampshade (warm emissive glow at night!)
      var shadeCol = sun.isNight ? [1.0, 0.86, 0.56, 1.0] : [0.92, 0.88, 0.78, 1.0];
      mb.addCylinder(lampBaseP[0], hY + 0.78, lampBaseP[2], 0.165, 0.092, 0.22, 8, shadeCol, sun.isNight ? 2.0 : 0);
      // Adjacent white ceramic twine-wrapped pot with lush leaves
      var twinePotP = hPt(-1.90, 0.345, -6.42);
      mb.addCylinder(twinePotP[0], hY + 0.345, twinePotP[2], 0.072, 0.064, 0.16, 7, [0.92, 0.90, 0.86, 1.0], 0);
      mb.addCylinder(twinePotP[0], hY + 0.40, twinePotP[2], 0.075, 0.073, 0.042, 7, [0.72, 0.60, 0.42, 1.0], 0);
      mb.addLowPolySphere(twinePotP[0], hY + 0.55, twinePotP[2], 0.11, 0.08, 0.11, 3, 5, [0.20, 0.48, 0.24, 1.0], 0);
      if (mb.catalog) mb.catalog.end('abajur-pedra-cipo');

      // B) REAL LIDAR-SCANNED HOME OFFICE DESK & SINGLE ERGONOMIC CHAIR (West side clear of West AC post at lz=-3.30!)
      var deskPos = hPt(-2.46, 0.74, -3.82);
      mb.addBox(deskPos[0], hY, deskPos[2], 0.96, 0.73, 0.08, houseYaw + 0.04, [0.22, 0.16, 0.11, 1.0], 0);
      mb.addBox(deskPos[0], hY + 0.73, deskPos[2], 1.12, 0.05, 0.66, houseYaw + 0.04, [0.60, 0.38, 0.19, 1.0], 0, ink);
      var kbLeft = hPt(-2.66, 0.79, -3.68), kbRight = hPt(-2.26, 0.79, -3.69), monPos = hPt(-2.48, 0.80, -3.98);
      mb.addBox(kbLeft[0], hY + 0.785, kbLeft[2], 0.18, 0.02, 0.14, houseYaw - 0.18, [0.10, 0.11, 0.14, 1.0], 0);
      mb.addBox(kbRight[0], hY + 0.785, kbRight[2], 0.18, 0.02, 0.14, houseYaw + 0.22, [0.10, 0.11, 0.14, 1.0], 0);
      mb.addBox(monPos[0], hY + 0.82, monPos[2], 0.56, 0.34, 0.04, houseYaw + 0.04, [0.11, 0.16, 0.24, 1.0], 2.0, silverTrim);
      // SINGLE Ergonomic Mesh Computer Chair (cadeira_computador_13_16_36 — 5-spoke base, armrests, tall mesh back & cream headrest throw!)
      if (mb.catalog) mb.catalog.begin('cadeira-computador');
      var chairBase = hPt(-2.44, 0.0, -3.34), chairSeat = hPt(-2.44, 0.46, -3.34), chairBack = hPt(-2.44, 0.52, -3.14);
      for (var cSp = 0; cSp < 5; cSp++) {
        var cspA = (cSp / 5) * Math.PI * 2;
        mb.addBranch(hPt(-2.44, 0.06, -3.34), hPt(-2.44 + Math.cos(cspA) * 0.27, 0.03, -3.34 + Math.sin(cspA) * 0.27), 0.020, 0.016, 4, [0.18, 0.20, 0.23, 1.0]);
      }
      mb.addCylinder(chairBase[0], hY + 0.06, chairBase[2], 0.032, 0.028, 0.40, 5, [0.22, 0.24, 0.27, 1.0], 0);
      mb.addBox(chairSeat[0], hY + 0.45, chairSeat[2], 0.50, 0.075, 0.48, houseYaw, [0.56, 0.58, 0.60, 1.0], 0, [0.36, 0.38, 0.40, 0.8]);
      // Curved side armrests
      [-0.25, 0.25].forEach(function (armDx) {
        mb.addBranch(hPt(-2.44 + armDx, 0.49, -3.34), hPt(-2.44 + armDx, 0.66, -3.34), 0.018, 0.018, 4, [0.24, 0.26, 0.29, 1.0]);
        mb.addBox(hPt(-2.44 + armDx, 0.66, -3.34)[0], hY + 0.66, hPt(-2.44 + armDx, 0.66, -3.34)[2], 0.065, 0.028, 0.26, houseYaw, [0.88, 0.88, 0.88, 1.0], 0);
      });
      mb.addBox(chairBack[0], hY + 0.52, chairBack[2], 0.46, 0.56, 0.07, houseYaw, [0.64, 0.66, 0.68, 1.0], 0);
      mb.addBox(hPt(-2.44, 0.96, -3.16)[0], hY + 0.96, hPt(-2.44, 0.96, -3.16)[2], 0.38, 0.16, 0.10, houseYaw, [0.86, 0.83, 0.76, 1.0], 0); // Cream throw/lumbar pillow
      if (mb.catalog) mb.catalog.end('cadeira-computador');
      var westAc = hPt(-3.48, 1.56, -2.68);
      mb.addBox(westAc[0], hY + 1.56, westAc[2], 0.21, 0.28, 0.67, houseYaw, [0.95, 0.96, 0.97, 1.0], 0, silverTrim);

      // C) NORTH-EAST LAKE LOUNGE BED, CORNER PLANT SHELVES, SCANNED RUSTIC KITCHEN (cozinha_13_16_36) & LIVE-EDGE DINING TABLE + 6 CHAIRS + SEPARATED PROPS!
      var neBed = hPt(1.32, 0.0, -5.25), nePillow = hPt(1.32, 0.44, -6.02);
      mb.addBox(neBed[0], hY, neBed[2], 0.98, 0.42, 2.05, houseYaw, [0.88, 0.86, 0.83, 1.0], 0, woodWarm);
      mb.addBox(nePillow[0], hY + 0.42, nePillow[2], 0.74, 0.11, 0.38, houseYaw, [0.96, 0.95, 0.93, 1.0], 0);
      for (var psTier = 0; psTier < 3; psTier++) {
        var pySh = 0.78 + psTier * 0.42;
        var shP = hPt(3.26, pySh, -6.42);
        mb.addBox(shP[0], hY + pySh, shP[2], 0.40, 0.04, 0.62, houseYaw, woodWarm, 0);
        mb.addLowPolySphere(shP[0], hY + pySh + 0.15, shP[2], 0.16, 0.14, 0.19, 3, 5, [0.18, 0.54, 0.24, 1.0], 0);
      }

      // Rustic East Kitchen (calibrated to cozinha_13_16_36: 3.10m wide, 4 base bays, 5 upper blue-tinted glass doors, corner warm sconce!)
      var stoveRange = hPt(3.26, 0.0, -3.84);
      mb.addBox(stoveRange[0], hY, stoveRange[2], 0.66, 0.86, 0.68, houseYaw, [0.22, 0.24, 0.27, 1.0], 0, silverTrim);
      if (mb.catalog) mb.catalog.begin('cozinha-rustica');
      var kCab = hPt(3.28, 0.0, -1.81), kTop = hPt(3.26, 0.88, -1.81), kSink = hPt(3.26, 0.90, -1.62);
      var kCedar = [0.46, 0.27, 0.14, 1.0], kCedarHi = [0.58, 0.36, 0.19, 1.0], kIron = [0.12, 0.12, 0.14, 1.0];
      mb.addBox(kCab[0], hY, kCab[2], 0.64, 0.88, 3.10, houseYaw, kCedar, 0, ink);
      // 4 distinct base cabinet bays (tall door, 4 drawers, double sink doors, tall right door) with rustic iron pulls!
      var bayZs = [-3.02, -2.35, -1.58, -0.68], bayWs = [0.64, 0.60, 0.90, 0.72];
      for (var kbIdx = 0; kbIdx < 4; kbIdx++) {
        var bzc = bayZs[kbIdx], bw = bayWs[kbIdx];
        if (kbIdx === 1) {
          for (var drI = 0; drI < 4; drI++) {
            var dry = 0.08 + drI * 0.195;
            mb.addBox(hPt(2.945, dry, bzc)[0], hY + dry, hPt(2.945, dry, bzc)[2], 0.025, 0.165, bw - 0.06, houseYaw, kCedarHi, 0, ink);
            mb.addLine(hPt(2.925, dry + 0.085, bzc - 0.07), hPt(2.925, dry + 0.085, bzc + 0.07), kIron);
          }
        } else if (kbIdx === 2) {
          [-0.22, 0.22].forEach(function (dz) {
            mb.addBox(hPt(2.945, 0.06, bzc + dz)[0], hY + 0.06, hPt(2.945, 0.06, bzc + dz)[2], 0.025, 0.76, 0.40, houseYaw, kCedarHi, 0, ink);
            mb.addBox(hPt(2.925, 0.62, bzc + dz * 0.4)[0], hY + 0.62, hPt(2.925, 0.62, bzc + dz * 0.4)[2], 0.02, 0.08, 0.02, houseYaw, kIron, 0);
          });
        } else {
          mb.addBox(hPt(2.945, 0.06, bzc)[0], hY + 0.06, hPt(2.945, 0.06, bzc)[2], 0.025, 0.76, bw - 0.08, houseYaw, kCedarHi, 0, ink);
          mb.addBox(hPt(2.925, 0.62, bzc + (kbIdx === 0 ? 0.18 : -0.18))[0], hY + 0.62, hPt(2.925, 0.62, bzc + (kbIdx === 0 ? 0.18 : -0.18))[2], 0.02, 0.08, 0.02, houseYaw, kIron, 0);
        }
      }
      // Countertop slab + stainless double sink + gooseneck faucet + corner spice shelf & warm sconce
      mb.addBox(kTop[0], hY + 0.88, kTop[2], 0.68, 0.05, 3.16, houseYaw, [0.62, 0.40, 0.21, 1.0], 0, ink);
      mb.addBox(kSink[0], hY + 0.905, kSink[2], 0.44, 0.03, 0.72, houseYaw, [0.76, 0.80, 0.84, 1.0], 0, silverTrim);
      mb.addBranch(hPt(3.48, 0.93, -1.62), hPt(3.48, 1.18, -1.62), 0.014, 0.012, 4, silverTrim);
      mb.addBranch(hPt(3.48, 1.18, -1.62), hPt(3.32, 1.16, -1.62), 0.012, 0.011, 4, silverTrim);
      // Spice shelf & counter jars (North end lz=-3.12..-2.62)
      mb.addBox(hPt(3.42, 1.24, -2.96)[0], hY + 1.24, hPt(3.42, 1.24, -2.96)[2], 0.22, 0.03, 0.68, houseYaw, kCedarHi, 0);
      [[-3.18, [0.22, 0.46, 0.26, 1.0]], [-3.02, [0.76, 0.50, 0.18, 1.0]], [-2.84, [0.68, 0.28, 0.18, 1.0]]].forEach(function (jr) {
        var jP = hPt(3.38, 1.27, jr[0]);
        mb.addCylinder(jP[0], hY + 1.27, jP[2], 0.035, 0.032, 0.14, 6, jr[1], 0);
      });
      // Dish drying rack & oil bottle on South counter edge
      var dishP = hPt(3.28, 0.93, -0.78);
      mb.addBox(dishP[0], hY + 0.93, dishP[2], 0.34, 0.14, 0.46, houseYaw, [0.74, 0.78, 0.80, 1.0], 0, silverTrim);
      // Upper Display Cabinets with 5 Blue-Tinted Glass Doors (ly=1.62..2.38, lz=-3.32..-0.28)
      var kUpper = hPt(3.38, 1.62, -1.80);
      mb.addBox(kUpper[0], hY + 1.62, kUpper[2], 0.34, 0.76, 3.04, houseYaw, [0.48, 0.29, 0.15, 1.0], 0, ink);
      for (var ugIdx = 0; ugIdx < 5; ugIdx++) {
        var ugz = -3.02 + ugIdx * 0.60;
        mb.addQuad(
          hPt(3.195, 1.72, ugz + 0.21), hPt(3.195, 1.72, ugz - 0.21),
          hPt(3.195, 2.26, ugz - 0.21), hPt(3.195, 2.26, ugz + 0.21),
          [0.24, 0.38, 0.48, 0.82], 0
        );
        mb.addLine(hPt(3.19, 1.99, ugz - 0.21), hPt(3.19, 1.99, ugz + 0.21), kCedar);
        mb.addLine(hPt(3.19, 1.72, ugz), hPt(3.19, 2.26, ugz), kCedar);
      }
      // Warm amber glowing corner sconce on North upper cabinet end (visible in cozinha_sheet!)
      var sconceP = hPt(3.26, 1.68, -3.26);
      mb.addCylinder(sconceP[0], hY + 1.68, sconceP[2], 0.08, 0.06, 0.36, 6, [1.0, 0.84, 0.52, 1.0], 2.0);
      if (mb.catalog) mb.catalog.end('cozinha-rustica');

      // Live-Edge Rustic Hardwood Dining Table (2.30m x 0.86m, H=0.84m) — CENTERED on stair/junction post line (lx=+0.06), terminating at carved post!
      if (mb.catalog) mb.catalog.begin('mesa-cozinha');
      var tbX = 0.06, tbZ = -1.24, tbH = 0.84;
      var dineTbl = hPt(tbX, tbH - 0.06, tbZ);
      mb.addBox(dineTbl[0], hY + tbH - 0.06, dineTbl[2], 0.86, 0.06, 2.30, houseYaw, [0.56, 0.34, 0.17, 1.0], 0, ink);
      var dineLegs = [[tbX - 0.33, tbZ - 0.96], [tbX + 0.33, tbZ - 0.96], [tbX - 0.33, tbZ + 0.96], [tbX + 0.33, tbZ + 0.96]];
      for (var dl = 0; dl < dineLegs.length; dl++) {
        mb.addCylinder(hPt(dineLegs[dl][0], 0.0, dineLegs[dl][1])[0], hY, hPt(dineLegs[dl][0], 0.0, dineLegs[dl][1])[2], 0.068, 0.058, tbH - 0.05, 7, [0.38, 0.23, 0.12, 1.0], 0);
      }
      // 6 Curved Bentwood & Cream-Cushion Kitchen Chairs (cadeira_cozinha_13_16_36 — 3 West facing East, 3 East facing West!)
      var dineChairs = [
        [tbX - 0.56, tbZ - 0.72, 1], [tbX - 0.56, tbZ, 1], [tbX - 0.56, tbZ + 0.72, 1],
        [tbX + 0.56, tbZ - 0.72, -1], [tbX + 0.56, tbZ, -1], [tbX + 0.56, tbZ + 0.72, -1]
      ];
      for (var dch = 0; dch < dineChairs.length; dch++) {
        var cx = dineChairs[dch][0], cz = dineChairs[dch][1], cFace = dineChairs[dch][2];
        var chP = hPt(cx, 0.45, cz);
        // 4 splayed solid wood legs
        [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(function (lg) {
          mb.addBranch(hPt(cx + lg[0] * 1.12, 0.0, cz + lg[1] * 1.12), hPt(cx + lg[0], 0.45, cz + lg[1]), 0.020, 0.017, 4, [0.58, 0.38, 0.20, 1.0]);
        });
        // Cream upholstered cushioned seat pad
        mb.addBox(chP[0], hY + 0.44, chP[2], 0.44, 0.055, 0.44, houseYaw, [0.92, 0.90, 0.85, 1.0], 0, [0.74, 0.70, 0.64, 0.65]);
        // Curved bentwood U-shaped wraparound backrest arch (behind seat facing cFace)
        var backX = cx - cFace * 0.20;
        for (var uSeg = -2; uSeg <= 1; uSeg++) {
          var a0U = (uSeg / 2) * (Math.PI * 0.46), a1U = ((uSeg + 1) / 2) * (Math.PI * 0.46);
          mb.addBranch(
            hPt(cx - cFace * Math.cos(a0U) * 0.21, 0.76, cz + Math.sin(a0U) * 0.22),
            hPt(cx - cFace * Math.cos(a1U) * 0.21, 0.76, cz + Math.sin(a1U) * 0.22),
            0.024, 0.024, 5, [0.68, 0.46, 0.24, 1.0]
          );
        }
        // 2 rear vertical spindles supporting the arched backrest
        [-0.14, 0.14].forEach(function (spZ) {
          mb.addBranch(hPt(backX, 0.47, cz + spZ), hPt(backX, 0.76, cz + spZ), 0.015, 0.014, 4, [0.62, 0.42, 0.22, 1.0]);
        });
      }
      if (mb.catalog) mb.catalog.end('mesa-cozinha');

      // === SEPARATED INDIVIDUAL KITCHEN TABLETOP & FRUIT BASKET OBJECTS (centered on lx=+0.06, lz=-1.24, ly=0.84m!) ===
      var dX = -1.04, dZ = 0.74;
      // 1. Handled Wooden Cutting Board with food (tábua de comida)
      if (mb.catalog) mb.catalog.begin('tabua-comida');
      var bdP = hPt(1.06 + dX, tbH, -2.88 + dZ);
      mb.addBox(bdP[0], hY + tbH, bdP[2], 0.24, 0.022, 0.34, houseYaw + 0.08, [0.66, 0.46, 0.26, 1.0], 0, ink);
      mb.addBox(hPt(1.06 + dX, tbH, -3.09 + dZ)[0], hY + tbH, hPt(1.06 + dX, tbH, -3.09 + dZ)[2], 0.06, 0.022, 0.10, houseYaw + 0.08, [0.58, 0.38, 0.20, 1.0], 0);
      mb.addBox(hPt(1.03 + dX, tbH + 0.022, -2.85 + dZ)[0], hY + tbH + 0.022, hPt(1.03 + dX, tbH + 0.022, -2.85 + dZ)[2], 0.11, 0.045, 0.14, houseYaw + 0.15, [0.84, 0.68, 0.40, 1.0], 0);
      mb.addLowPolySphere(hPt(1.12 + dX, tbH + 0.042, -2.92 + dZ)[0], hY + tbH + 0.042, hPt(1.12 + dX, tbH + 0.042, -2.92 + dZ)[2], 0.042, 0.028, 0.042, 3, 5, [0.24, 0.54, 0.22, 1.0], 0);
      if (mb.catalog) mb.catalog.end('tabua-comida');

      // 2. Honey Jar (pote de mel)
      if (mb.catalog) mb.catalog.begin('pote-mel');
      var honeyP = hPt(0.90 + dX, tbH, -2.54 + dZ);
      mb.addCylinder(honeyP[0], hY + tbH, honeyP[2], 0.046, 0.044, 0.115, 7, [0.86, 0.56, 0.12, 0.94], 0);
      mb.addCylinder(honeyP[0], hY + tbH + 0.115, honeyP[2], 0.040, 0.040, 0.022, 7, [0.28, 0.22, 0.16, 1.0], 0);
      if (mb.catalog) mb.catalog.end('pote-mel');

      // 3. Olive Oil Bottle (vidro de azeite)
      if (mb.catalog) mb.catalog.begin('vidro-azeite');
      var oilP = hPt(1.22 + dX, tbH, -2.56 + dZ);
      mb.addCylinder(oilP[0], hY + tbH, oilP[2], 0.036, 0.034, 0.18, 7, [0.22, 0.36, 0.16, 0.92], 0);
      mb.addCylinder(oilP[0], hY + tbH + 0.18, oilP[2], 0.015, 0.013, 0.075, 6, [0.20, 0.32, 0.14, 0.92], 0);
      mb.addCylinder(oilP[0], hY + tbH + 0.255, oilP[2], 0.015, 0.016, 0.018, 6, [0.78, 0.62, 0.38, 1.0], 0);
      if (mb.catalog) mb.catalog.end('vidro-azeite');

      // 4. Molasses Bottle (vidro de melado)
      if (mb.catalog) mb.catalog.begin('vidro-melado');
      var molP = hPt(1.32 + dX, tbH, -2.44 + dZ);
      mb.addCylinder(molP[0], hY + tbH, molP[2], 0.038, 0.035, 0.155, 7, [0.26, 0.12, 0.06, 0.95], 0);
      mb.addCylinder(molP[0], hY + tbH + 0.155, molP[2], 0.017, 0.015, 0.060, 6, [0.22, 0.10, 0.05, 0.95], 0);
      mb.addCylinder(molP[0], hY + tbH + 0.215, molP[2], 0.018, 0.018, 0.018, 6, [0.88, 0.84, 0.72, 1.0], 0);
      if (mb.catalog) mb.catalog.end('vidro-melado');

      // 5. Chili Pepper Jar (vidrinho de pimenta)
      if (mb.catalog) mb.catalog.begin('vidrinho-pimenta');
      var pepP = hPt(1.02 + dX, tbH, -2.48 + dZ);
      mb.addCylinder(pepP[0], hY + tbH, pepP[2], 0.028, 0.028, 0.088, 6, [0.82, 0.16, 0.12, 0.94], 0);
      mb.addCylinder(pepP[0], hY + tbH + 0.088, pepP[2], 0.029, 0.029, 0.018, 6, [0.92, 0.72, 0.18, 1.0], 0);
      if (mb.catalog) mb.catalog.end('vidrinho-pimenta');

      // 6. Table Flower Vase (flor)
      if (mb.catalog) mb.catalog.begin('vaso-flor-mesa');
      var flVaseP = hPt(1.12 + dX, tbH, -2.26 + dZ);
      mb.addCylinder(flVaseP[0], hY + tbH, flVaseP[2], 0.052, 0.036, 0.145, 7, [0.24, 0.56, 0.34, 0.90], 0);
      for (var fls = 0; fls < 4; fls++) {
        var faM = (fls / 4) * Math.PI * 2 + 0.3;
        mb.addBranch(hPt(1.12 + dX, tbH + 0.12, -2.26 + dZ), hPt(1.12 + dX + Math.cos(faM) * 0.06, tbH + 0.28 + (fls % 2) * 0.04, -2.26 + dZ + Math.sin(faM) * 0.06), 0.008, 0.006, 4, [0.18, 0.48, 0.20, 1.0]);
        var blCol = (fls % 2 === 0) ? [0.96, 0.78, 0.22, 1.0] : [0.94, 0.44, 0.56, 1.0];
        var bTip = hPt(1.12 + dX + Math.cos(faM) * 0.06, tbH + 0.29 + (fls % 2) * 0.04, -2.26 + dZ + Math.sin(faM) * 0.06);
        mb.addLowPolySphere(bTip[0], bTip[1], bTip[2], 0.032, 0.024, 0.032, 3, 5, blCol, 0);
      }
      if (mb.catalog) mb.catalog.end('vaso-flor-mesa');

      // 7. Ribbed Orange Squash (moranga)
      if (mb.catalog) mb.catalog.begin('moranga-mesa');
      var sqP = hPt(0.94 + dX, tbH + 0.075, -1.96 + dZ);
      mb.addOrganicOval(sqP[0], hY + tbH + 0.075, sqP[2], 0.135, 0.080, 0.130, [0.88, 0.42, 0.16, 1.0], 0, true);
      mb.addBranch(hPt(0.94 + dX, tbH + 0.145, -1.96 + dZ), hPt(0.96 + dX, tbH + 0.195, -1.94 + dZ), 0.016, 0.011, 5, [0.30, 0.42, 0.18, 1.0]);
      if (mb.catalog) mb.catalog.end('moranga-mesa');

      // 8. Clear Pastry Box with Golden Cake (boleira)
      if (mb.catalog) mb.catalog.begin('boleira-mesa');
      var cakeP = hPt(1.24 + dX, tbH, -1.86 + dZ);
      mb.addBox(cakeP[0], hY + tbH + 0.008, cakeP[2], 0.16, 0.082, 0.24, houseYaw - 0.14, [0.86, 0.64, 0.30, 1.0], 0);
      mb.addBox(cakeP[0], hY + tbH, cakeP[2], 0.20, 0.125, 0.28, houseYaw - 0.14, [0.88, 0.92, 0.96, 0.32], 0, silverTrim);
      if (mb.catalog) mb.catalog.end('boleira-mesa');

      // 9. Woven Egg Basket with 10 individual brown farm eggs (cesta de ovos)
      if (mb.catalog) mb.catalog.begin('cesta-ovos');
      var eggBP = hPt(0.96 + dX, tbH, -1.62 + dZ);
      mb.addCylinder(eggBP[0], hY + tbH, eggBP[2], 0.125, 0.105, 0.088, 10, [0.58, 0.44, 0.28, 1.0], 0);
      for (var egi = 0; egi < 10; egi++) {
        var egR = (egi < 3) ? 0.028 : 0.068;
        var egA = (egi < 3) ? (egi / 3) * Math.PI * 2 : ((egi - 3) / 7) * Math.PI * 2;
        var egPos = hPt(0.96 + dX + Math.cos(egA) * egR, tbH + (egi < 3 ? 0.085 : 0.068), -1.62 + dZ + Math.sin(egA) * egR);
        mb.addOrganicOval(egPos[0], hY + tbH + (egi < 3 ? 0.085 : 0.068), egPos[2], 0.022, 0.028, 0.022, [0.82, 0.64, 0.48, 1.0], 0, true);
      }
      if (mb.catalog) mb.catalog.end('cesta-ovos');

      // 10. Small Woven Nut/Spice Bowl (cesta de castanhas)
      if (mb.catalog) mb.catalog.begin('cesta-castanhas');
      var nutBP = hPt(1.26 + dX, tbH, -1.58 + dZ);
      mb.addCylinder(nutBP[0], hY + tbH, nutBP[2], 0.095, 0.075, 0.068, 8, [0.52, 0.34, 0.20, 1.0], 0);
      mb.addOrganicOval(nutBP[0], hY + tbH + 0.065, nutBP[2], 0.065, 0.026, 0.065, [0.46, 0.26, 0.16, 1.0], 0, true);
      if (mb.catalog) mb.catalog.end('cesta-castanhas');

      // 11. Wooden Fruit Crate / Tray (fruteira de madeira)
      if (mb.catalog) mb.catalog.begin('cesta-frutas');
      var crP = hPt(1.12 + dX, tbH, -1.24 + dZ);
      mb.addBox(crP[0], hY + tbH, crP[2], 0.50, 0.022, 0.54, houseYaw, [0.52, 0.32, 0.16, 1.0], 0, ink);
      mb.addBox(hPt(1.12 + dX, tbH + 0.022, -1.50 + dZ)[0], hY + tbH + 0.022, hPt(1.12 + dX, tbH + 0.022, -1.50 + dZ)[2], 0.50, 0.062, 0.024, houseYaw, [0.46, 0.28, 0.14, 1.0], 0);
      mb.addBox(hPt(1.12 + dX, tbH + 0.022, -0.98 + dZ)[0], hY + tbH + 0.022, hPt(1.12 + dX, tbH + 0.022, -0.98 + dZ)[2], 0.50, 0.062, 0.024, houseYaw, [0.46, 0.28, 0.14, 1.0], 0);
      mb.addBox(hPt(0.88 + dX, tbH + 0.022, -1.24 + dZ)[0], hY + tbH + 0.022, hPt(0.88 + dX, tbH + 0.022, -1.24 + dZ)[2], 0.024, 0.062, 0.54, houseYaw, [0.46, 0.28, 0.14, 1.0], 0);
      mb.addBox(hPt(1.36 + dX, tbH + 0.022, -1.24 + dZ)[0], hY + tbH + 0.022, hPt(1.36 + dX, tbH + 0.022, -1.24 + dZ)[2], 0.024, 0.062, 0.54, houseYaw, [0.46, 0.28, 0.14, 1.0], 0);
      if (mb.catalog) mb.catalog.end('cesta-frutas');

      // 12. Bright Golden Yellow Melon (melão)
      if (mb.catalog) mb.catalog.begin('melao-mesa');
      var melP = hPt(0.98 + dX, tbH + 0.105, -1.20 + dZ);
      mb.addOrganicOval(melP[0], hY + tbH + 0.105, melP[2], 0.088, 0.082, 0.112, [0.95, 0.78, 0.14, 1.0], 0, true);
      if (mb.catalog) mb.catalog.end('melao-mesa');

      // 13 & 14. Two Spiky-Crowned Pineapples (abacaxis)
      function addPineappleProp(catId, lxP, lzP, scaleH) {
        if (mb.catalog) mb.catalog.begin(catId);
        var pB = hPt(lxP + dX, tbH + 0.022, lzP + dZ);
        mb.addOrganicOval(pB[0], hY + tbH + 0.022 + 0.095 * scaleH, pB[2], 0.065 * scaleH, 0.095 * scaleH, 0.065 * scaleH, [0.76, 0.48, 0.18, 1.0], 0, true);
        for (var pLf = 0; pLf < 8; pLf++) {
          var pla = (pLf / 8) * Math.PI * 2;
          mb.addBranch(
            hPt(lxP + dX, tbH + 0.022 + 0.165 * scaleH, lzP + dZ),
            hPt(lxP + dX + Math.cos(pla) * 0.065, tbH + 0.022 + 0.285 * scaleH, lzP + dZ + Math.sin(pla) * 0.065),
            0.016, 0.004, 4, [0.18, 0.48, 0.28, 1.0]
          );
        }
        if (mb.catalog) mb.catalog.end(catId);
      }
      addPineappleProp('abacaxi-1', 1.28, -1.16, 1.05);
      addPineappleProp('abacaxi-2', 1.26, -1.34, 0.92);

      // 15. Dark Green Pear-Shaped Avocados (abacates)
      if (mb.catalog) mb.catalog.begin('abacate-mesa');
      [[1.02, -1.36], [1.14, -1.30]].forEach(function (av) {
        var avP = hPt(av[0] + dX, tbH + 0.068, av[1] + dZ);
        mb.addOrganicOval(avP[0], hY + tbH + 0.068, avP[2], 0.044, 0.042, 0.058, [0.22, 0.38, 0.18, 1.0], 0, true);
      });
      if (mb.catalog) mb.catalog.end('abacate-mesa');

      // 16. Blushed Red-Gold Mango (manga)
      if (mb.catalog) mb.catalog.begin('manga-mesa');
      var manP = hPt(0.96 + dX, tbH + 0.064, -1.04 + dZ);
      mb.addOrganicOval(manP[0], hY + tbH + 0.064, manP[2], 0.044, 0.040, 0.062, [0.84, 0.40, 0.28, 1.0], 0, true);
      if (mb.catalog) mb.catalog.end('manga-mesa');

      // 17. Bright Green Limes / Lemons (limões)
      if (mb.catalog) mb.catalog.begin('limao-mesa');
      [[1.14, -1.08], [1.08, -1.03], [1.22, -1.06]].forEach(function (lm) {
        var lmP = hPt(lm[0] + dX, tbH + 0.052, lm[1] + dZ);
        mb.addOrganicOval(lmP[0], hY + tbH + 0.052, lmP[2], 0.028, 0.026, 0.032, [0.32, 0.66, 0.18, 1.0], 0, true);
      });
      if (mb.catalog) mb.catalog.end('limao-mesa');

      // 18. Curved Yellow Banana Bunch (bananas)
      if (mb.catalog) mb.catalog.begin('bananas-mesa');
      for (var bnI = 0; bnI < 4; bnI++) {
        var bzOff = -1.42 + dZ + bnI * 0.024;
        mb.addBranch(hPt(1.04 + dX, tbH + 0.058, bzOff), hPt(1.14 + dX, tbH + 0.088, bzOff + 0.02), 0.015, 0.014, 4, [0.92, 0.78, 0.16, 1.0]);
        mb.addBranch(hPt(1.14 + dX, tbH + 0.088, bzOff + 0.02), hPt(1.22 + dX, tbH + 0.056, bzOff), 0.014, 0.011, 4, [0.88, 0.72, 0.14, 1.0]);
      }
      if (mb.catalog) mb.catalog.end('bananas-mesa');

      // Colonial Rustic Wooden Armchair against East Wall beside Kitchen Sink — rotated 180 deg to face outward!
      if (mb.catalog) mb.catalog.begin('poltrona-madeira');
      var paX = 2.96, paZ = 0.28, paYaw = houseYaw + 1.42 + Math.PI;
      var cPa = Math.cos(paYaw), sPa = Math.sin(paYaw);
      function paPt(pxL, pyL, pzL) {
        var bP = hPt(paX, 0, paZ);
        return [bP[0] + pxL * cPa - pzL * sPa, hY + pyL, bP[2] + pxL * sPa + pzL * cPa];
      }
      mb.addBox(paPt(0, 0.36, 0)[0], hY + 0.36, paPt(0, 0.36, 0)[2], 0.56, 0.085, 0.56, paYaw, [0.54, 0.30, 0.22, 1.0], 0, ink); // Terracotta cushion
      mb.addBox(paPt(0, 0.42, 0.24)[0], hY + 0.42, paPt(0, 0.42, 0.24)[2], 0.54, 0.40, 0.09, paYaw, [0.50, 0.26, 0.19, 1.0], 0, ink); // Reclined backrest
      [-0.31, 0.31].forEach(function (axS) {
        mb.addBranch(paPt(axS, 0.0, -0.26), paPt(axS, 0.55, -0.24), 0.028, 0.026, 4, woodDark); // Front leg
        mb.addBranch(paPt(axS, 0.0, 0.30), paPt(axS, 0.52, 0.22), 0.028, 0.026, 4, woodDark);  // Splayed rear leg
        mb.addBox(paPt(axS, 0.53, 0.0)[0], hY + 0.53, paPt(axS, 0.53, 0.0)[2], 0.075, 0.042, 0.62, paYaw, woodWarm, 0, ink); // Wide wooden armrest
      });
      if (mb.catalog) mb.catalog.end('poltrona-madeira');

      // D) WALKABLE SPLIT ALTERNATING-TREAD "TANSU" BOOKSHELF STAIRS (mov_f06.jpg: divided left/right cubby treads + steel tension cables & turnbuckles on BOTH outer sides!)
      var tansuTri0 = groundTriVertOff + (mb.triData.length / 11);
      var tansuLine0 = groundLineVertOff + (mb.lineData.length / 7);
      if (mb.catalog) mb.catalog.begin('escada-tansu-quarto');
      var tCos = Math.cos(stair95Yaw - houseYaw), tSin = Math.sin(stair95Yaw - houseYaw);
      for (var tst = 0; tst < 8; tst++) {
        var tstFrac = tst / 7;
        var stY = tst * 0.315;
        var stX = lerp(-2.52, 0.06, tstFrac);
        var stZ = lerp(-0.82, -0.59, tstFrac);
        var stPos = hPt(stX, stY, stZ);
        // Divided alternating-tread cubbies: half-width left/right columns with center divider panel (matches mov_f06.jpg!)
        var sideSign = (tst % 2 === 0) ? -1 : 1;
        var activeW = 0.43, inactiveW = 0.43;
        var actOffX = sideSign * 0.22 * tCos, actOffZ = sideSign * 0.22 * tSin;
        var inOffX = -sideSign * 0.22 * tCos, inOffZ = -sideSign * 0.22 * tSin;
        var actPos = hPt(stX + actOffX, stY, stZ + actOffZ);
        var inPos = hPt(stX + inOffX, Math.max(0, stY - 0.14), stZ + inOffZ);
        // Active higher walnut tread + warm honey-pine slatted cubby
        mb.addBox(actPos[0], hY + stY, actPos[2], activeW, 0.26, 0.36, stair95Yaw, [0.72, 0.52, 0.30, 1.0], 0, ink);
        mb.addBox(actPos[0], hY + stY + 0.255, actPos[2], activeW + 0.04, 0.06, 0.44, stair95Yaw, [0.42, 0.24, 0.14, 1.0], 0, ink);
        mb.addBox(actPos[0], hY + stY + 0.04, actPos[2], activeW - 0.09, 0.18, 0.38, stair95Yaw, (tst === 4 ? [0.28, 0.38, 0.62, 1.0] : [0.58, 0.38, 0.20, 1.0]), 0);
        // Companion staggered lower shelf cubby on opposite half
        mb.addBox(inPos[0], hY + Math.max(0, stY - 0.14), inPos[2], inactiveW, 0.26, 0.36, stair95Yaw, [0.68, 0.48, 0.28, 1.0], 0, ink);
        mb.addBox(inPos[0], hY + Math.max(0, stY - 0.14) + 0.255, inPos[2], inactiveW + 0.04, 0.055, 0.42, stair95Yaw, [0.46, 0.27, 0.15, 1.0], 0, ink);
        if (tst % 2 === 1) {
          mb.addLowPolySphere(actPos[0], hY + stY + 0.11, actPos[2], 0.045, 0.052, 0.040, 3, 5, (tst === 3 ? [0.84, 0.68, 0.44, 1.0] : [0.68, 0.26, 0.20, 1.0]), 0);
        }
        // Center vertical divider rail separating left/right split halves
        mb.addBox(stPos[0], hY + Math.max(0, stY - 0.06), stPos[2], 0.032, 0.38, 0.38, stair95Yaw, [0.48, 0.29, 0.16, 1.0], 0);
        // Twin steel suspension cables + turnbuckles on BOTH outer sides (±0.44m)!
        [-0.44, 0.44].forEach(function (cSide) {
          var cbPos = hPt(stX + cSide * tCos, stY + 0.31, stZ + cSide * tSin);
          mb.addLine([cbPos[0], hY + stY + 0.26, cbPos[2]], [cbPos[0], hY + 2.52, cbPos[2]], silverTrim);
          mb.addCylinder(cbPos[0], hY + stY + 0.34, cbPos[2], 0.011, 0.011, 0.085, 5, silverTrim, 0);
        });
      }
      if (mb.catalog) mb.catalog.end('escada-tansu-quarto');
      loftStairTriSpan = [tansuTri0, groundTriVertOff + (mb.triData.length / 11)];
      loftStairLineSpan = [tansuLine0, groundLineVertOff + (mb.lineData.length / 7)];

      // E) WALL OF INSTRUMENTS & MUSIC CORNER ON WEST PINE WALL (Calibrated 1:1 to parede_dos_instrumentos_15_08_30.zip 10cm orthographic grid!)
      // Built-in simplified ~20-triangle waisted/pear/bamboo contour builder — crisp iconic silhouettes with <0.15% of raw photogrammetry polygon weight!
      function addLowPolyContourBody(xBack, depthM, yBot, bodyH, zCenter, halfWMax, profilePairs, frontCol, sideCol) {
        var xFront = xBack + depthM;
        var yMid = yBot + bodyH * 0.5;
        var frontCenter = hPt(xFront, yMid, zCenter);
        var ringF = [], ringB = [];
        // Right edge bottom -> top (z < zCenter), then left edge top -> bottom (z > zCenter) for +X inward normal!
        for (var pi = 0; pi < profilePairs.length; pi++) {
          var pyR = yBot + profilePairs[pi][0] * bodyH;
          var pzR = zCenter - profilePairs[pi][1] * halfWMax;
          ringF.push(hPt(xFront, pyR, pzR));
          ringB.push(hPt(xBack, pyR, pzR));
        }
        for (var pj = profilePairs.length - 1; pj >= 0; pj--) {
          if ((pj === profilePairs.length - 1 || pj === 0) && profilePairs[pj][1] < 0.02) continue;
          var pyL = yBot + profilePairs[pj][0] * bodyH;
          var pzL = zCenter + profilePairs[pj][1] * halfWMax;
          ringF.push(hPt(xFront, pyL, pzL));
          ringB.push(hPt(xBack, pyL, pzL));
        }
        var nPts = ringF.length;
        for (var ri = 0; ri < nPts; ri++) {
          var rNext = (ri + 1) % nPts;
          mb.addTri(frontCenter, ringF[ri], ringF[rNext], frontCol, 0);
          mb.addQuad(ringF[rNext], ringF[ri], ringB[ri], ringB[rNext], sideCol, 0);
          mb.addLine(ringF[ri], ringF[rNext], [0.22, 0.13, 0.07, 0.72]);
        }
      }

      var PROFILE_FIGURE8 = [[0.0, 0.30], [0.14, 0.90], [0.30, 1.00], [0.48, 0.64], [0.68, 0.80], [0.88, 0.68], [1.0, 0.24]];
      var PROFILE_PEAR    = [[0.0, 0.28], [0.16, 0.92], [0.36, 1.00], [0.60, 0.78], [0.82, 0.46], [1.0, 0.18]];
      var PROFILE_SLIM    = [[0.0, 0.36], [0.22, 0.96], [0.52, 0.84], [0.80, 0.88], [1.0, 0.34]];
      var PROFILE_BAMBOO  = [[0.0, 0.55], [0.18, 0.98], [0.50, 1.00], [0.82, 0.98], [1.0, 0.50]];

      function addWallHangingLute(lzCenter, lyBottom, totalLen, bodyW, bodyH, depthM, kind, bodyCol, sideCol, neckCol) {
        var xBack = -hw2 + 0.032;
        var xFront = xBack + depthM;
        var neckH = Math.max(0.08, totalLen - bodyH);
        var yHead = lyBottom + totalLen - 0.045;

        // Wall-mounted wooden cradle yoke block at headstock
        var yokeP = hPt(xBack + 0.01, yHead - 0.03, lzCenter);
        mb.addBox(yokeP[0], hY + yHead - 0.03, yokeP[2], 0.042, 0.036, 0.062, houseYaw, woodDark, 0);

        var prof = PROFILE_FIGURE8;
        if (kind === 'pear-oud' || kind === 'folk-pear' || kind === 'ocarina') prof = PROFILE_PEAR;
        else if (kind === 'slim-uke') prof = PROFILE_SLIM;
        else if (kind === 'bamboo-uke') prof = PROFILE_BAMBOO;

        addLowPolyContourBody(xBack, depthM, lyBottom, bodyH, lzCenter, bodyW * 0.5, prof, bodyCol, sideCol);

        if (kind === 'ocarina') {
          // Finger tone holes along terracotta globular vessel flute
          for (var oh = 0; oh < 3; oh++) {
            var hyO = lyBottom + bodyH * (0.34 + oh * 0.16);
            mb.addQuad(
              hPt(xFront + 0.002, hyO - 0.008, lzCenter + 0.008), hPt(xFront + 0.002, hyO - 0.008, lzCenter - 0.008),
              hPt(xFront + 0.002, hyO + 0.008, lzCenter - 0.008), hPt(xFront + 0.002, hyO + 0.008, lzCenter + 0.008),
              [0.14, 0.08, 0.05, 1.0], 0
            );
          }
          return;
        }

        // Soundhole rosette & dark bridge saddle on soundboard
        var shR = Math.min(0.036, bodyW * 0.17);
        var shY = lyBottom + bodyH * 0.60;
        var shCenter = hPt(xFront + 0.002, shY, lzCenter);
        for (var shi = 0; shi < 6; shi++) {
          var sa0 = (shi / 6) * Math.PI * 2, sa1 = ((shi + 1) / 6) * Math.PI * 2;
          mb.addTri(
            shCenter,
            hPt(xFront + 0.002, shY + Math.sin(sa1) * shR, lzCenter + Math.cos(sa1) * shR),
            hPt(xFront + 0.002, shY + Math.sin(sa0) * shR, lzCenter + Math.cos(sa0) * shR),
            [0.11, 0.07, 0.05, 1.0], 0
          );
        }
        var brY = lyBottom + bodyH * 0.27, brHalf = bodyW * 0.22;
        mb.addQuad(
          hPt(xFront + 0.003, brY - 0.009, lzCenter + brHalf), hPt(xFront + 0.003, brY - 0.009, lzCenter - brHalf),
          hPt(xFront + 0.003, brY + 0.009, lzCenter - brHalf), hPt(xFront + 0.003, brY + 0.009, lzCenter + brHalf),
          [0.18, 0.11, 0.07, 1.0], 0
        );

        // Fretted fingerboard neck, slotted/carved peghead & gleaming strings
        var neckW = (kind === 'pear-oud') ? 0.044 : 0.032;
        var nkP = hPt(xBack + depthM * 0.62, lyBottom + bodyH - 0.02, lzCenter);
        var hdP = hPt(xBack + depthM * 0.56, yHead - 0.015, lzCenter);
        mb.addBox(nkP[0], hY + lyBottom + bodyH - 0.02, nkP[2], 0.024, neckH - 0.02, neckW, houseYaw, neckCol, 0);
        mb.addBox(hdP[0], hY + yHead - 0.025, hdP[2], 0.022, 0.082, neckW * 1.42, houseYaw, sideCol, 0, [0.20, 0.12, 0.07, 0.8]);
        mb.addLine(hPt(xFront + 0.004, brY, lzCenter - 0.008), hPt(xBack + depthM * 0.78, yHead + 0.02, lzCenter - 0.006), silverTrim);
        mb.addLine(hPt(xFront + 0.004, brY, lzCenter + 0.008), hPt(xBack + depthM * 0.78, yHead + 0.02, lzCenter + 0.006), silverTrim);
      }

      // Exact Wall Lineup from parede_dos_instrumentos_15_08_30.zip (10cm grid, North-to-South lz = -2.24 -> +0.08, strictly below Roof 2 eave!):
      if (mb.catalog) mb.catalog.begin('oud-bandolim-amber');
      // 1. Full-Size Honey-Amber Pear-Bodied Oud / Mandocello (82cm long, 26cm wide, hanging at ly=1.06..1.88 across mullion 1-2!)
      addWallHangingLute(-2.24, 1.06, 0.82, 0.26, 0.34, 0.072, 'pear-oud',    [0.78, 0.50, 0.20, 1.0], [0.56, 0.33, 0.13, 1.0], [0.22, 0.14, 0.09, 1.0]);
      if (mb.catalog) mb.catalog.end('oud-bandolim-amber');
      if (mb.catalog) mb.catalog.begin('ukulele-soprano-ash');
      // 2. Pale Cream/Ash Slim Solid-Body / Silent Ukulele (50cm long x 12cm wide at ly=1.34..1.84)
      addWallHangingLute(-1.96, 1.34, 0.50, 0.12, 0.19, 0.038, 'slim-uke',    [0.87, 0.81, 0.68, 1.0], [0.68, 0.60, 0.46, 1.0], [0.24, 0.16, 0.10, 1.0]);
      if (mb.catalog) mb.catalog.end('ukulele-soprano-ash');
      if (mb.catalog) mb.catalog.begin('ukulele-bambu-atelie');
      // 3. Slender Monobloc Golden Bamboo Travel Ukulele crafted in the Ateliê (58cm long x 9.5cm wide at ly=1.30..1.88)
      addWallHangingLute(-1.74, 1.30, 0.58, 0.095, 0.17, 0.046, 'bamboo-uke', [0.84, 0.69, 0.36, 1.0], [0.64, 0.49, 0.22, 1.0], [0.20, 0.13, 0.08, 1.0]);
      if (mb.catalog) mb.catalog.end('ukulele-bambu-atelie');
      if (mb.catalog) mb.catalog.begin('cavaquinho-folk-lute');
      // 4. Rustic Long-Necked Folk Lute / Cavaquinho (56cm long, 13.5cm pear soundbox at ly=1.31..1.87)
      addWallHangingLute(-1.47, 1.31, 0.56, 0.135, 0.15, 0.048, 'folk-pear',  [0.79, 0.67, 0.48, 1.0], [0.56, 0.44, 0.28, 1.0], [0.26, 0.17, 0.10, 1.0]);
      if (mb.catalog) mb.catalog.end('cavaquinho-folk-lute');
      if (mb.catalog) mb.catalog.begin('ocarina-terracotta-flute');
      // 5. Carved Terracotta / Cedar Globular Vessel Flute / Ocarina (22cm tall x 10cm wide at ly=1.45..1.67)
      addWallHangingLute(-1.23, 1.45, 0.22, 0.10, 0.22, 0.042, 'ocarina',     [0.64, 0.30, 0.16, 1.0], [0.46, 0.20, 0.10, 1.0], [0.30, 0.16, 0.09, 1.0]);
      if (mb.catalog) mb.catalog.end('ocarina-terracotta-flute');
      if (mb.catalog) mb.catalog.begin('ukulele-mahogany-concert');
      // 6. Classic Warm Reddish-Mahogany Concert Ukulele (55cm long, 20cm figure-8 waisted body at ly=1.32..1.87)
      addWallHangingLute(-0.98, 1.32, 0.55, 0.20, 0.25, 0.056, 'figure8-uke', [0.58, 0.24, 0.13, 1.0], [0.40, 0.15, 0.08, 1.0], [0.19, 0.11, 0.07, 1.0]);
      if (mb.catalog) mb.catalog.end('ukulele-mahogany-concert');
      if (mb.catalog) mb.catalog.begin('flauta-xamanica-shaker');
      // 7. Vertical Dark-Hardwood Native Flute & Shaker on cord (lz=-0.72, ly=1.50..1.86)
      var flRattleP = hPt(-3.595, 1.50, -0.72);
      mb.addCylinder(flRattleP[0], hY + 1.50, flRattleP[2], 0.026, 0.022, 0.13, 6, [0.28, 0.16, 0.09, 1.0], 0);
      mb.addBranch(hPt(-3.598, 1.63, -0.72), hPt(-3.598, 1.86, -0.72), 0.011, 0.009, 4, [0.44, 0.26, 0.14, 1.0]);
      if (mb.catalog) mb.catalog.end('flauta-xamanica-shaker');
      // 8. Colorful Carved Wooden Ceremonial Mask (14cm x 24cm, red/turquoise/gold) + Horizontal Feather Plume above (lz=-0.47, ly=1.56..1.85)!
      addLowPolyContourBody(-hw2 + 0.032, 0.042, 1.56, 0.24, -0.47, 0.072, PROFILE_SLIM, [0.78, 0.20, 0.16, 1.0], [0.42, 0.14, 0.10, 1.0]);
      mb.addQuad(hPt(-3.572, 1.65, -0.42), hPt(-3.572, 1.65, -0.52), hPt(-3.572, 1.73, -0.52), hPt(-3.572, 1.73, -0.42), [0.16, 0.68, 0.72, 1.0], 0);
      mb.addLine(hPt(-3.570, 1.69, -0.51), hPt(-3.570, 1.69, -0.48), [0.96, 0.82, 0.24, 1.0]);
      mb.addLine(hPt(-3.570, 1.69, -0.46), hPt(-3.570, 1.69, -0.43), [0.96, 0.82, 0.24, 1.0]);
      mb.addQuad(hPt(-3.585, 1.82, -0.39), hPt(-3.585, 1.84, -0.55), hPt(-3.585, 1.87, -0.53), hPt(-3.585, 1.85, -0.39), [0.76, 0.66, 0.54, 1.0], 0);
      if (mb.catalog) mb.catalog.begin('handpan-mandala-disc');
      // 9. Hand-Painted Purple/Cyan/Magenta Mandala Disc / Handpan (lz = +0.08, ly = 1.665, Ø 0.39m — 12-segment dome!)
      var hPanSegs = 12, hPanR = 0.195, hPanZ = 0.08, hPanY = 1.665;
      var hPanCenter = hPt(-3.582, hPanY, hPanZ);
      for (var hps = 0; hps < hPanSegs; hps++) {
        var a0P = (hps / hPanSegs) * Math.PI * 2, a1P = ((hps + 1) / hPanSegs) * Math.PI * 2;
        var pRim0 = hPt(-3.612, hPanY + Math.sin(a0P) * hPanR, hPanZ + Math.cos(a0P) * hPanR);
        var pRim1 = hPt(-3.612, hPanY + Math.sin(a1P) * hPanR, hPanZ + Math.cos(a1P) * hPanR);
        var pMid0 = hPt(-3.595, hPanY + Math.sin(a0P) * hPanR * 0.52, hPanZ + Math.cos(a0P) * hPanR * 0.52);
        var pMid1 = hPt(-3.595, hPanY + Math.sin(a1P) * hPanR * 0.52, hPanZ + Math.cos(a1P) * hPanR * 0.52);
        var outerCol = (hps % 2 === 0) ? [0.42, 0.22, 0.66, 1.0] : [0.58, 0.26, 0.72, 1.0];
        var innerCol = (hps % 3 === 0) ? [0.22, 0.72, 0.84, 1.0] : ((hps % 3 === 1) ? [0.86, 0.32, 0.68, 1.0] : [0.52, 0.36, 0.86, 1.0]);
        mb.addQuad(pMid1, pMid0, pRim0, pRim1, outerCol, 0);
        mb.addTri(hPanCenter, pMid1, pMid0, innerCol, 0);
        mb.addLine(pRim0, pRim1, [0.78, 0.62, 0.94, 0.85]);
      }

      if (mb.catalog) mb.catalog.end('handpan-mandala-disc');
      if (mb.catalog) mb.catalog.begin('digital-piano-88');
      // 10) Below the 4 Clerestory Windows: 88-Key Digital Piano on Black X-Stand (lz=-1.17..-0.07, H=0.82m), Floor Planters & Leaning Black-Framed Landscape Painting!
      var pianoCenter = hPt(-3.24, 0.78, -0.62), keybedPos = hPt(-3.13, 0.83, -0.62);
      mb.addBranch(hPt(-3.24, 0.02, -1.00), hPt(-3.24, 0.77, -0.24), 0.024, 0.024, 4, [0.11, 0.12, 0.15, 1.0]); // Crossed X-stand leg 1
      mb.addBranch(hPt(-3.24, 0.02, -0.24), hPt(-3.24, 0.77, -1.00), 0.024, 0.024, 4, [0.11, 0.12, 0.15, 1.0]); // Crossed X-stand leg 2
      mb.addBox(pianoCenter[0], hY + 0.77, pianoCenter[2], 0.32, 0.075, 1.10, houseYaw, [0.26, 0.16, 0.10, 1.0], 0, ink);
      mb.addBox(keybedPos[0], hY + 0.825, keybedPos[2], 0.11, 0.025, 0.96, houseYaw, [0.96, 0.96, 0.95, 1.0], 0); // 88 white ivory keys
      for (var bkOct = -3; bkOct <= 3; bkOct++) {
        var bkP = hPt(-3.16, 0.845, -0.62 + bkOct * 0.122);
        mb.addBox(bkP[0], hY + 0.845, bkP[2], 0.065, 0.018, 0.074, houseYaw, [0.09, 0.09, 0.11, 1.0], 0); // Black sharp/flat clusters
      }
      if (mb.catalog) mb.catalog.end('digital-piano-88');
      // White ceramic SW corner planter (lz=+0.11) & rustic tree-bark stump planter (lz=-1.42) flanking the X-stand!
      var potPlanter1 = hPt(-3.32, 0.0, 0.11), barkPlanter = hPt(-3.36, 0.0, -1.42);
      mb.addCylinder(potPlanter1[0], hY, potPlanter1[2], 0.12, 0.095, 0.24, 6, [0.90, 0.89, 0.86, 1.0], 0);
      mb.addLowPolySphere(potPlanter1[0], hY + 0.35, potPlanter1[2], 0.19, 0.18, 0.19, 3, 5, [0.16, 0.48, 0.22, 1.0], 0);
      mb.addCylinder(barkPlanter[0], hY, barkPlanter[2], 0.14, 0.13, 0.25, 6, [0.42, 0.31, 0.21, 1.0], 0);
      mb.addLowPolySphere(barkPlanter[0], hY + 0.38, barkPlanter[2], 0.16, 0.20, 0.16, 3, 5, [0.22, 0.56, 0.25, 1.0], 0);
      // Large Black-Framed Blue/Gold Mountain-Lake & Wildflowers Painting leaning on the floor (lz=-2.24..-1.56, H=0.01..0.89m in inst_06!)
      mb.addQuad(hPt(-3.55, 0.01, -1.56), hPt(-3.55, 0.01, -2.24), hPt(-3.61, 0.89, -2.24), hPt(-3.61, 0.89, -1.56), [0.10, 0.11, 0.13, 1.0], 0);
      mb.addQuad(hPt(-3.545, 0.44, -1.60), hPt(-3.545, 0.44, -2.20), hPt(-3.602, 0.85, -2.20), hPt(-3.602, 0.85, -1.60), [0.30, 0.40, 0.68, 1.0], 0);
      mb.addQuad(hPt(-3.542, 0.05, -1.60), hPt(-3.542, 0.05, -2.20), hPt(-3.572, 0.44, -2.20), hPt(-3.572, 0.44, -1.60), [0.68, 0.66, 0.28, 1.0], 0);

      // 9) Stepped West Timber Closet/Alcove Wall (lz = +0.40 .. +1.72, lx = -3.02) beveled strictly under South Roof 1!
      var yAlcIn = ySouthRoofAt(2.96) - 0.16, yAlcOut = ySouthRoofAt(3.16) - 0.16;
      mb.addQuad(hPt(-2.96, 0.0, 1.72), hPt(-2.96, 0.0, 0.40), hPt(-2.96, yAlcIn, 0.40), hPt(-2.96, yAlcIn, 1.72), pineInterior, 0);
      mb.addQuad(hPt(-3.16, 0.0, 1.72), hPt(-2.96, 0.0, 1.72), hPt(-2.96, yAlcIn, 1.72), hPt(-3.16, yAlcOut, 1.72), pineInterior, 0);
      mb.addQuad(hPt(-2.96, yAlcIn, 0.40), hPt(-3.16, yAlcOut, 0.40), hPt(-3.16, yAlcOut, 1.72), hPt(-2.96, yAlcIn, 1.72), pineInterior, 0);
      if (mb.catalog) mb.catalog.begin('atabaque-rawhide-drum');
      var atabaquePos = hPt(-2.98, 0.72, 0.78);
      mb.addCylinder(atabaquePos[0], hY + 0.72, atabaquePos[2], 0.13, 0.10, 0.76, 7, [0.42, 0.30, 0.22, 1.0], 0);
      mb.addCylinder(atabaquePos[0], hY + 1.45, atabaquePos[2], 0.135, 0.135, 0.05, 7, [0.88, 0.85, 0.78, 1.0], 0); // Rawhide top drumhead
      for (var drL = 0; drL < 5; drL++) {
        var lzRope0 = 0.68 + drL * 0.045;
        mb.addLine(hPt(-2.85, 0.78, lzRope0), hPt(-2.85, 1.44, lzRope0 + 0.04), [0.90, 0.88, 0.84, 0.85]); // Rope tuning laces
      }
      if (mb.catalog) mb.catalog.end('atabaque-rawhide-drum');
      if (mb.catalog) mb.catalog.begin('pandeiro-flutes-rack');
      // Round woven frame drum / Pandeiro (lz = 1.28, ly = 0.58) & twin vertical wooden flutes (lz = 1.48, ly = 0.90..1.48)
      var pandeiroP = hPt(-3.03, 0.45, 1.28);
      mb.addBox(pandeiroP[0], hY + 0.45, pandeiroP[2], 0.06, 0.26, 0.26, houseYaw, [0.48, 0.31, 0.18, 1.0], 0, [0.28, 0.16, 0.09, 0.9]);
      mb.addBranch(hPt(-3.03, 0.92, 1.44), hPt(-3.03, 1.46, 1.44), 0.016, 0.014, 4, [0.22, 0.14, 0.09, 1.0]);
      mb.addBranch(hPt(-3.03, 0.96, 1.54), hPt(-3.03, 1.42, 1.54), 0.014, 0.013, 4, [0.58, 0.38, 0.19, 1.0]);

      if (mb.catalog) mb.catalog.end('pandeiro-flutes-rack');
      // F) SOUTH-WEST BATHROOM ENCLOSURE, SCANNED GLASS PANTRY HUTCH, STAINLESS FRENCH-DOOR FRIDGE & SCULPTED AMAZON ARTS WALL (amazon_wall_ultra.jpg — ZERO blocky boxes!)
      if (mb.catalog) mb.catalog.begin('artes-amazonia');
      var awX = -2.93;
      // 1. Amazon Backpacking Cargo Basket ("jamaxi" / cesto indígena cargueiro): curved wooden U-frame rails, open diagonal diamond twine lashings & black/cream geometric inner weave!
      var jamZ = 0.68, jamY0 = 0.72, jamY1 = 1.54, jamHW = 0.14;
      [-jamHW, jamHW].forEach(function (dz) {
        mb.addBranch(hPt(awX, jamY0 + 0.08, jamZ + dz), hPt(awX, jamY1, jamZ + dz), 0.014, 0.012, 5, [0.58, 0.40, 0.22, 1.0]);
        mb.addBranch(hPt(awX + 0.15, jamY0 + 0.08, jamZ + dz), hPt(awX + 0.15, jamY1 - 0.03, jamZ + dz), 0.012, 0.010, 5, [0.50, 0.34, 0.18, 1.0]);
        mb.addBranch(hPt(awX, jamY0 + 0.08, jamZ + dz), hPt(awX + 0.15, jamY0 + 0.08, jamZ + dz), 0.012, 0.012, 4, [0.46, 0.30, 0.16, 1.0]);
        mb.addBranch(hPt(awX, jamY1, jamZ + dz), hPt(awX + 0.15, jamY1 - 0.03, jamZ + dz), 0.012, 0.010, 4, [0.46, 0.30, 0.16, 1.0]);
      });
      // Geometric black-and-cream woven back mat inside the jamaxi cradle (double-sided so crisp from every angle!)
      for (var jmS = 0; jmS < 6; jmS++) {
        var jmy0 = jamY0 + 0.10 + jmS * 0.115, jmy1 = jmy0 + 0.105;
        var jmCol = (jmS % 2 === 0) ? [0.16, 0.20, 0.18, 1.0] : [0.80, 0.74, 0.58, 1.0];
        mb.addQuad(hPt(awX + 0.025, jmy0, jamZ - jamHW + 0.015), hPt(awX + 0.025, jmy0, jamZ + jamHW - 0.015), hPt(awX + 0.025, jmy1, jamZ + jamHW - 0.015), hPt(awX + 0.025, jmy1, jamZ - jamHW + 0.015), jmCol, 0);
        mb.addQuad(hPt(awX + 0.025, jmy0, jamZ + jamHW - 0.015), hPt(awX + 0.025, jmy0, jamZ - jamHW + 0.015), hPt(awX + 0.025, jmy1, jamZ - jamHW + 0.015), hPt(awX + 0.025, jmy1, jamZ + jamHW - 0.015), jmCol, 0);
        // Open crisscross diamond twine lashings across front cradle sides
        mb.addLine(hPt(awX + 0.155, jmy0, jamZ - jamHW), hPt(awX + 0.155, jmy1, jamZ + jamHW), [0.68, 0.54, 0.36, 0.92]);
        mb.addLine(hPt(awX + 0.155, jmy0, jamZ + jamHW), hPt(awX + 0.155, jmy1, jamZ - jamHW), [0.68, 0.54, 0.36, 0.92]);
        mb.addLine(hPt(awX + 0.005, jmy0, jamZ + jamHW), hPt(awX + 0.155, jmy1, jamZ + jamHW), [0.64, 0.48, 0.30, 0.9]);
        mb.addLine(hPt(awX + 0.005, jmy1, jamZ + jamHW), hPt(awX + 0.155, jmy0, jamZ + jamHW), [0.64, 0.48, 0.30, 0.9]);
      }

      // 2. Forged Bearded Viking Axe ("machado viking" — curved crescent arch blade, bright honed steel bevel, dark forged socket collar & tapered ash haft!)
      var axeZ = 1.08;
      mb.addBranch(hPt(awX + 0.02, 0.88, axeZ), hPt(awX + 0.02, 1.54, axeZ), 0.017, 0.013, 6, [0.16, 0.13, 0.11, 1.0]); // Tapered charred-ash haft
      mb.addCylinder(hPt(awX + 0.02, 1.50, axeZ)[0], hY + 1.50, hPt(awX + 0.02, 1.50, axeZ)[2], 0.025, 0.023, 0.068, 6, [0.24, 0.26, 0.30, 1.0], 0); // Forged steel eye collar
      // Curved 6-point bearded crescent Viking axe blade (pointing North toward jamaxi, honed gleaming silver edge!)
      var blNeckTop = hPt(awX + 0.028, 1.545, axeZ - 0.01);
      var blNeckBot = hPt(awX + 0.028, 1.495, axeZ - 0.01);
      var blHornTop = hPt(awX + 0.028, 1.585, axeZ - 0.115);
      var blMidEdge = hPt(awX + 0.028, 1.495, axeZ - 0.135);
      var blBeardPt = hPt(awX + 0.028, 1.385, axeZ - 0.105);
      var blBeardIn = hPt(awX + 0.028, 1.455, axeZ - 0.055);
      var axeDark = [0.28, 0.31, 0.35, 1.0], axeBevel = [0.76, 0.80, 0.84, 1.0];
      mb.addTri(blNeckTop, blHornTop, blMidEdge, axeDark, 0);
      mb.addTri(blNeckTop, blMidEdge, blNeckBot, axeDark, 0);
      mb.addTri(blNeckBot, blMidEdge, blBeardIn, axeDark, 0);
      mb.addTri(blMidEdge, blBeardPt, blBeardIn, axeDark, 0);
      // Mirror back face for clean 2-sided forged steel viewing
      mb.addTri(blHornTop, blNeckTop, blMidEdge, axeDark, 0);
      mb.addTri(blMidEdge, blNeckTop, blNeckBot, axeDark, 0);
      mb.addTri(blMidEdge, blNeckBot, blBeardIn, axeDark, 0);
      mb.addTri(blBeardPt, blMidEdge, blBeardIn, axeDark, 0);
      // Gleaming honed crescent cutting edge arc
      mb.addLine(blHornTop, blMidEdge, axeBevel);
      mb.addLine(blMidEdge, blBeardPt, axeBevel);

      // 3. Geometric Round Indigenous Basket / Sieve ("peneira indígena" — double-sided pale coiled rim hoop + red/black/natural chevron weave!)
      var penY = 0.56, penZ = 1.06, penR = 0.125, penC = hPt(awX + 0.048, penY, penZ);
      for (var psi = 0; psi < 10; psi++) {
        var pa0 = (psi / 10) * Math.PI * 2, pa1 = ((psi + 1) / 10) * Math.PI * 2;
        var pp0 = hPt(awX + 0.044, penY + Math.sin(pa0) * penR, penZ + Math.cos(pa0) * penR);
        var pp1 = hPt(awX + 0.044, penY + Math.sin(pa1) * penR, penZ + Math.cos(pa1) * penR);
        var pCol = (psi % 3 === 0) ? [0.68, 0.24, 0.20, 1.0] : ((psi % 3 === 1) ? [0.16, 0.14, 0.13, 1.0] : [0.76, 0.68, 0.52, 1.0]);
        mb.addTri(penC, pp0, pp1, pCol, 0);
        mb.addTri(penC, pp1, pp0, pCol, 0);
        mb.addLine(pp0, pp1, [0.84, 0.78, 0.64, 0.95]);
      }

      // 4. Hanging Indigenous Seed Rattle Strand ("chocalho de sementes" — braided cord + clustered glossy river seeds!)
      mb.addBranch(hPt(awX + 0.02, 0.84, 1.32), hPt(awX + 0.02, 1.56, 1.32), 0.008, 0.008, 4, [0.76, 0.68, 0.52, 1.0]);
      for (var sri = 0; sri < 9; sri++) {
        var srY = 0.88 + sri * 0.064;
        var srOff = (sri % 2 === 0) ? 0.024 : -0.024;
        var srP = hPt(awX + 0.032, srY, 1.32 + srOff);
        mb.addLowPolySphere(srP[0], hY + srY, srP[2], 0.019, 0.028, 0.019, 3, 5, [0.24, 0.14, 0.09, 1.0], 0);
      }
      if (mb.catalog) mb.catalog.end('artes-amazonia');

      if (mb.catalog) mb.catalog.begin('cristaleira-despensa');
      var hutchPos = hPt(-1.78, 0.0, 1.88);
      mb.addBox(hutchPos[0], hY, hutchPos[2], 1.18, 1.82, 0.42, houseYaw, [0.70, 0.54, 0.38, 1.0], 0, woodDark);
      // 2 lower wooden drawers with black rustic pulls
      [-2.08, -1.48].forEach(function (hx) {
        mb.addBox(hPt(hx, 0.08, 1.66)[0], hY + 0.08, hPt(hx, 0.08, 1.66)[2], 0.50, 0.34, 0.025, houseYaw, [0.76, 0.60, 0.44, 1.0], 0, ink);
        mb.addBox(hPt(hx, 0.24, 1.64)[0], hY + 0.24, hPt(hx, 0.24, 1.64)[2], 0.06, 0.05, 0.02, houseYaw, [0.14, 0.14, 0.16, 1.0], 0);
      });
      // 2 tall multi-pane glass doors showing shelf contents
      [-2.08, -1.48].forEach(function (hx) {
        mb.addQuad(hPt(hx - 0.23, 0.48, 1.66), hPt(hx + 0.23, 0.48, 1.66), hPt(hx + 0.23, 1.72, 1.66), hPt(hx - 0.23, 1.72, 1.66), [0.22, 0.34, 0.42, 0.72], 0);
        mb.addLine(hPt(hx - 0.23, 0.92, 1.655), hPt(hx + 0.23, 0.92, 1.655), woodDark);
        mb.addLine(hPt(hx - 0.23, 1.32, 1.655), hPt(hx + 0.23, 1.32, 1.655), woodDark);
        mb.addLine(hPt(hx, 0.48, 1.655), hPt(hx, 1.72, 1.655), woodDark);
      });
      // Upper wood-panel pantry cabinets (beveled cleanly to fit under South Roof 1!)
      mb.addBox(hPt(-1.48, 1.82, 1.88)[0], hY + 1.82, hPt(-1.48, 1.82, 1.88)[2], 0.56, 0.50, 0.42, houseYaw, [0.74, 0.58, 0.42, 1.0], 0, woodDark);
      if (mb.catalog) mb.catalog.end('cristaleira-despensa');

      if (mb.catalog) mb.catalog.begin('geladeira-inox-french');
      var fridgePos = hPt(-0.66, 0.0, 1.92);
      mb.addBox(fridgePos[0], hY, fridgePos[2], 0.86, 1.88, 0.70, houseYaw, [0.74, 0.77, 0.80, 1.0], 0, silverTrim);
      // 4 French-door seam lines + dispenser recess + magnets + upper matching wood bridge cabinet
      mb.addLine(hPt(-0.66, 0.04, 1.56), hPt(-0.66, 1.84, 1.56), [0.32, 0.34, 0.38, 0.9]);
      mb.addLine(hPt(-1.07, 0.82, 1.56), hPt(-0.25, 0.82, 1.56), [0.32, 0.34, 0.38, 0.9]);
      mb.addBox(hPt(-0.88, 1.18, 1.555)[0], hY + 1.18, hPt(-0.88, 1.18, 1.555)[2], 0.22, 0.30, 0.02, houseYaw, [0.16, 0.18, 0.20, 1.0], 0);
      mb.addBox(hPt(-0.66, 1.90, 1.92)[0], hY + 1.90, hPt(-0.66, 1.90, 1.92)[2], 0.86, 0.42, 0.42, houseYaw, [0.74, 0.58, 0.42, 1.0], 0, woodDark);
      if (mb.catalog) mb.catalog.end('geladeira-inox-french');
      // Enclosed Timber Bathroom (lz = 1.95..3.58, lx = -3.18..-0.14) with 5-sided roof-matching beveled South wall & ceiling under South Roof 1!
      var yBathTop = 2.12;
      var xBathKnee = -Math.max(0.4, (southRoof.ridgeY - 0.14 - yBathTop) / HOUSE_ROOF_PITCH); // exact roof-slope knee!
      var yBathWest = ySouthRoofAt(3.18) - 0.14;
      var bathEastN = hPt(-0.16, 0.0, 2.15), bathEastS = hPt(-0.16, 0.0, 3.35);
      mb.addBox(bathEastN[0], hY, bathEastN[2], 0.10, yBathTop, 0.46, houseYaw, pineInterior, 0);
      mb.addBox(bathEastS[0], hY, bathEastS[2], 0.10, yBathTop, 0.48, houseYaw, pineInterior, 0);
      mb.addBox(hPt(-0.16, 1.96, 2.75)[0], hY + 1.96, hPt(-0.16, 1.96, 2.75)[2], 0.10, 0.16, 0.76, houseYaw, [0.54, 0.66, 0.50, 1.0], 0);
      mb.addLine(hPt(-0.10, 0.0, 2.38), hPt(-0.10, 1.96, 2.38), whiteFrame);
      mb.addLine(hPt(-0.10, 0.0, 3.12), hPt(-0.10, 1.96, 3.12), whiteFrame);
      mb.addLine(hPt(-0.10, 1.96, 2.38), hPt(-0.10, 1.96, 3.12), whiteFrame);
      // Double-sided beveled South bathroom partition polygon (matches sloped roof plane cleanly out to West cabin wall lx=-3.18!)
      mb.addQuad(hPt(xBathKnee, 0.0, 3.58), hPt(-0.14, 0.0, 3.58), hPt(-0.14, yBathTop, 3.58), hPt(xBathKnee, yBathTop, 3.58), pineInterior, 0);
      mb.addQuad(hPt(-3.18, 0.0, 3.58), hPt(xBathKnee, 0.0, 3.58), hPt(xBathKnee, yBathTop, 3.58), hPt(-3.18, yBathWest, 3.58), pineInterior, 0);
      mb.addQuad(hPt(-0.14, 0.0, 3.52), hPt(xBathKnee, 0.0, 3.52), hPt(xBathKnee, yBathTop, 3.52), hPt(-0.14, yBathTop, 3.52), pineInterior, 0);
      mb.addQuad(hPt(xBathKnee, 0.0, 3.52), hPt(-3.18, 0.0, 3.52), hPt(-3.18, yBathWest, 3.52), hPt(xBathKnee, yBathTop, 3.52), pineInterior, 0);
      mb.addQuad(hPt(xBathKnee, yBathTop, 1.95), hPt(xBathKnee, yBathTop, 3.58), hPt(-0.14, yBathTop, 3.58), hPt(-0.14, yBathTop, 1.95), pineInterior, 0, [0, 1, 0]);
      // Cozy South-West Lounge Sofa/Daybed backed against the South bathroom wall + Workbench/Bookshelf under the South-West Multi-Pane Window!
      var swCouch = hPt(-1.32, 0.0, 4.18), swBench = hPt(-1.26, 0.72, 6.06);
      mb.addBox(swCouch[0], hY, swCouch[2], 1.88, 0.42, 0.86, houseYaw, [0.90, 0.88, 0.84, 1.0], 0, woodWarm);
      mb.addBox(swBench[0], hY + 0.72, swBench[2], 1.72, 0.05, 0.54, houseYaw, woodWarm, 0, ink);

      // Horizontal lap-siding accent lines & 3 timber knee braces under Floor 3 balcony beam
      for (var sd = 1; sd <= 4; sd++) {
        var ySiding = lerp(yF2Bot, yF2Top, sd / 5);
        mb.addLine(hPt(-hw2, ySiding, zN0 - 0.05), hPt(-2.90, ySiding, zN0 - 0.05), [0.34, 0.20, 0.10, 0.45]);
        mb.addLine(hPt(2.90, ySiding, zN0 - 0.05), hPt(hw2, ySiding, zN0 - 0.05), [0.34, 0.20, 0.10, 0.45]);
      }
      var braceXs = [-3.25, 0.0, 3.25];
      for (var kbx = 0; kbx < braceXs.length; kbx++) {
        mb.addLine(
          hPt(braceXs[kbx], yF2Top - 0.55, zN0 - 0.06),
          hPt(braceXs[kbx], yF2Top + 0.02, zN0 - 0.62),
          pineSoffit
        );
      }

      // --- FLOOR 3: Walkable loft floor, parallel +50 cm upper larger roof, two-roof side dormers & glass balcony ---
      var zRoofN0 = northRoof.zStart, zRoofN1 = northRoof.zEnd;
      var hwRoofN = northRoof.halfWidth, yEaveN = northRoof.eaveY, yApexN = northRoof.ridgeY;
      var hwLoft2 = Math.min(2.94, xNorthRoofAt(2.54) - 0.12);

      // Balcony timber deck beam & WALKABLE Upstairs Loft Hardwood Floor Slab (ly = +2.52, clipped strictly inside Roof 2!)
      mb.addQuad(
        hPt(-hwLoft2, 2.34, -7.38), hPt(hwLoft2, 2.34, -7.38),
        hPt(hwLoft2, 2.54, -7.38),  hPt(-hwLoft2, 2.54, -7.38),
        pineSoffit, 0
      );
      mb.addQuad(
        hPt(-hwLoft2, 2.54, -7.38), hPt(-hwLoft2, 2.54, -6.10),
        hPt(hwLoft2, 2.54, -6.10),  hPt(hwLoft2, 2.54, -7.38),
        woodWarm, 0, [0, 1, 0]
      );
      // Walkable North Mezzanine Loft Floor Slab (split around 95°-rotated Transverse Tansu Stairwell + extending into East/West dormer bays!)
      var loftFloorCol = [0.54, 0.35, 0.20, 1.0];
      function addDoubleSidedLoftSlab(x0, z0, x1, z1) {
        mb.addQuad(hPt(x0, 2.52, z0), hPt(x0, 2.52, z1), hPt(x1, 2.52, z1), hPt(x1, 2.52, z0), loftFloorCol, 0, [0, 1, 0]);
        mb.addQuad(hPt(x0, 2.43, z1), hPt(x0, 2.43, z0), hPt(x1, 2.43, z0), hPt(x1, 2.43, z1), pineSoffit, 0, [0, -1, 0]);
      }
      addDoubleSidedLoftSlab(-hwLoft2, -6.15, hwLoft2, -1.20);
      // Interior dormer floor alcoves seated at ly=2.55m strictly INSIDE the dormer boxes (no 2.43m underside poking out below dyBot=2.54m!)
      mb.addQuad(hPt(-southRoof.halfWidth + 0.04, 2.55, -4.53), hPt(-southRoof.halfWidth + 0.04, 2.55, -2.17), hPt(-hwLoft2, 2.55, -2.17), hPt(-hwLoft2, 2.55, -4.53), loftFloorCol, 0, [0, 1, 0]);
      mb.addQuad(hPt(hwLoft2, 2.55, -4.53), hPt(hwLoft2, 2.55, -2.17), hPt(southRoof.halfWidth - 0.04, 2.55, -2.17), hPt(southRoof.halfWidth - 0.04, 2.55, -4.53), loftFloorCol, 0, [0, 1, 0]);
      addDoubleSidedLoftSlab(0.18, -1.20, hwLoft2, 0.38);
      addDoubleSidedLoftSlab(-hwLoft2, -0.18, 0.18, 0.38);
      // South 6x6m Sleeping-Loft Floor Slab + Cozy Low Hardwood Futon Bed under the South Loft Windows!
      addDoubleSidedLoftSlab(-1.85, 0.38, 1.85, 6.40);
      var bedPos = hPt(0.0, 2.52, 4.85), pillowPos = hPt(0.0, 2.74, 5.45);
      mb.addBox(bedPos[0], hY + 2.52, bedPos[2], 1.65, 0.22, 1.95, houseYaw, [0.92, 0.90, 0.86, 1.0], 0, woodWarm);
      mb.addBox(pillowPos[0], hY + 2.74, pillowPos[2], 1.25, 0.10, 0.42, houseYaw, [0.80, 0.44, 0.26, 1.0], 0);
      // Upstairs Wooden Guardrail framing the 95°-rotated Transverse Tansu Stairwell (open at center-East top landing lx = +0.18!)
      mb.addBranch(hPt(-1.96, 2.52, -1.20), hPt(-1.96, 3.38, -1.20), 0.04, 0.04, 4, woodDark);
      mb.addBranch(hPt(0.16, 2.52, -1.20), hPt(0.16, 3.38, -1.20), 0.04, 0.04, 4, woodDark);
      mb.addBranch(hPt(-1.96, 2.52, -0.18), hPt(-1.96, 3.38, -0.18), 0.04, 0.04, 4, woodDark);
      mb.addBranch(hPt(0.16, 2.52, -0.18), hPt(0.16, 3.38, -0.18), 0.04, 0.04, 4, woodDark);
      mb.addBranch(hPt(-1.96, 3.38, -1.20), hPt(0.16, 3.38, -1.20), 0.035, 0.035, 4, pineSoffit);
      mb.addBranch(hPt(-1.96, 3.38, -0.18), hPt(0.16, 3.38, -0.18), 0.035, 0.035, 4, pineSoffit);

      // Underside soffit of balcony overhang (strictly inside Roof 2!)
      mb.addQuad(
        hPt(-hwLoft2, 2.34, -7.38), hPt(-hwLoft2, 2.34, zN0 - 0.04),
        hPt(hwLoft2, 2.34, zN0 - 0.04), hPt(hwLoft2, 2.34, -7.38),
        pineSoffit, 0, [0, -1, 0]
      );

      // Recessed Floor 3 Wooden Loft Gable Wall (z = -6.15) clipped strictly along Roof 2 inner ceiling slope!
      var yBalcDoorTop = 4.32;
      function addDoubleSidedLoftGableTri(xA, yA, xB, yB, xC, yC) {
        mb.addTri(hPt(xA, yA, -6.15), hPt(xB, yB, -6.15), hPt(xC, yC, -6.15), woodWarm, 0);
        mb.addTri(hPt(xB, yB, -6.13), hPt(xA, yA, -6.13), hPt(xC, yC, -6.13), pineInterior, 0);
      }
      addDoubleSidedLoftGableTri(-hwLoft2, 2.54, -1.28, 2.54, -1.28, yBalcDoorTop);
      addDoubleSidedLoftGableTri(1.28, 2.54, hwLoft2, 2.54, 1.28, yBalcDoorTop);
      addDoubleSidedLoftGableTri(-1.28, yBalcDoorTop, 1.28, yBalcDoorTop, 0.0, yApexN - 0.16);
      // Left balcony sliding leaf (see-through glass) + Right leaf (-0.02..+1.26) slid wide OPEN for walking onto the Glass Balcony!
      mb.addLine(hPt(-1.28, 2.56, -6.17), hPt(1.28, 2.56, -6.17), silverTrim);
      mb.addLine(hPt(-1.28, yBalcDoorTop, -6.17), hPt(1.28, yBalcDoorTop, -6.17), silverTrim);
      mb.addLine(hPt(-1.28, 2.56, -6.17), hPt(-1.28, yBalcDoorTop, -6.17), silverTrim);
      mb.addLine(hPt(1.28, 2.56, -6.17), hPt(1.28, yBalcDoorTop, -6.17), silverTrim);
      mb.addLine(hPt(0.0, 2.56, -6.17), hPt(0.0, yApexN - 0.22, -6.17), pineSoffit);
      deferredWindowQuads.push([
        hPt(-1.24, 2.58, -6.17), hPt(-0.02, 2.58, -6.17),
        hPt(-0.02, yBalcDoorTop - 0.02, -6.17), hPt(-1.24, yBalcDoorTop - 0.02, -6.17),
        seeThroughGlassCol, glassFlag
      ]);
      // Upper triangular apex windows above Floor 3 door
      mb.addTri(hPt(-1.08, yBalcDoorTop + 0.12, -6.18), hPt(-0.08, yBalcDoorTop + 0.12, -6.18), hPt(-0.08, yApexN - 0.32, -6.18), glassCol, glassFlag);
      mb.addTri(hPt(0.08, yBalcDoorTop + 0.12, -6.18),  hPt(1.08, yBalcDoorTop + 0.12, -6.18),  hPt(0.08, yApexN - 0.32, -6.18),  glassCol, glassFlag);

      // Clean 50 cm Parallel Roof-Step Fascia Band between Roof 1 (southRoof) and Roof 2 (northRoof = southRoof + 0.50m) at z = southRoof.zStart (0.38)!
      // Tucked 6cm strictly below each outer roofMetal sheet so zero coplanar Z-fighting ever occurs!
      var zStep = southRoof.zStart + 0.02;
      var hwStepSpan = southRoof.halfWidth - 0.04;
      mb.addQuad(
        hPt(0, southRoof.ridgeY - 0.06, zStep), hPt(-hwStepSpan, ySouthRoofAt(hwStepSpan) - 0.06, zStep),
        hPt(-hwStepSpan, yNorthRoofAt(hwStepSpan) - 0.08, zStep), hPt(0, yApexN - 0.08, zStep),
        woodDark, 0
      );
      mb.addQuad(
        hPt(hwStepSpan, ySouthRoofAt(hwStepSpan) - 0.06, zStep), hPt(0, southRoof.ridgeY - 0.06, zStep),
        hPt(0, yApexN - 0.08, zStep), hPt(hwStepSpan, yNorthRoofAt(hwStepSpan) - 0.08, zStep),
        woodDark, 0
      );
      mb.addQuad(
        hPt(-hwStepSpan, ySouthRoofAt(hwStepSpan) - 0.08, zStep - 0.03), hPt(0, southRoof.ridgeY - 0.08, zStep - 0.03),
        hPt(0, yApexN - 0.12, zStep - 0.03), hPt(-hwStepSpan, yNorthRoofAt(hwStepSpan) - 0.12, zStep - 0.03),
        pineInterior, 0
      );
      mb.addQuad(
        hPt(0, southRoof.ridgeY - 0.08, zStep - 0.03), hPt(hwStepSpan, ySouthRoofAt(hwStepSpan) - 0.08, zStep - 0.03),
        hPt(hwStepSpan, yNorthRoofAt(hwStepSpan) - 0.12, zStep - 0.03), hPt(0, yApexN - 0.12, zStep - 0.03),
        pineInterior, 0
      );

      // Overhanging 6x7m Steep Corrugated A-Frame Roof (weathered fiber-cement/metal sheeting calibrated to s03_house_west_far & s01_north_facade_mid!)
      var rNL0 = hPt(-hwRoofN, yEaveN, zRoofN0), rNR0 = hPt(hwRoofN, yEaveN, zRoofN0);
      var rNL1 = hPt(-hwRoofN, yEaveN, zRoofN1), rNR1 = hPt(hwRoofN, yEaveN, zRoofN1);
      var rNP0 = hPt(0, yApexN, zRoofN0),        rNP1 = hPt(0, yApexN, zRoofN1);
      mb.addQuad(rNL0, rNL1, rNP1, rNP0, roofNorthWeathered, 25); // West outer roof
      mb.addQuad(rNR1, rNR0, rNP0, rNP1, roofNorthWeathered, 25); // East outer roof
      // Warm golden-pine underside soffit & full interior loft ceiling from zRoofN0 to zRoofN1 - 0.03 (12cm strictly below Roof 2!)
      var sNL0 = hPt(-hwRoofN + 0.08, yNorthRoofAt(hwRoofN - 0.08) - 0.12, zRoofN0 + 0.02), sNR0 = hPt(hwRoofN - 0.08, yNorthRoofAt(hwRoofN - 0.08) - 0.12, zRoofN0 + 0.02);
      var sNL1 = hPt(-hwRoofN + 0.08, yNorthRoofAt(hwRoofN - 0.08) - 0.12, zRoofN1 - 0.03), sNR1 = hPt(hwRoofN - 0.08, yNorthRoofAt(hwRoofN - 0.08) - 0.12, zRoofN1 - 0.03);
      var sNP0 = hPt(0, yApexN - 0.12, zRoofN0 + 0.02),                                     sNP1 = hPt(0, yApexN - 0.12, zRoofN1 - 0.03);
      mb.addQuad(sNL1, sNL0, sNP0, sNP1, pineSoffit, 28);
      mb.addQuad(sNR0, sNR1, sNP1, sNP0, pineSoffit, 28);
      mb.addLine(rNP0, rNP1, ink);
      mb.addLine(rNL0, rNP0, pineSoffit); mb.addLine(rNR0, rNP0, pineSoffit);
      mb.addLine(rNL1, rNP1, ink); mb.addLine(rNR1, rNP1, ink);

      // Symmetrical Two-Roof Gabled "Small Houses" (Mansardas / Dormers) on the East & West Sides of the 2nd Floor!
      // Aligned with both roofs: outer wooden gable wall at |lx| = southRoof.halfWidth (3.65m), overhanging twin-slope
      // corrugated gable eaves at |lx| = northRoof.halfWidth (4.08m), and true valley intersections along North Roof!
      var dormerSides = [-1, 1];
      for (var dms = 0; dms < dormerSides.length; dms++) {
        var dsgn = dormerSides[dms];
        var dz0 = -4.55, dz1 = -2.15, dzMid = -3.35;
        var dyBot = 2.54, dyEaveD = 3.66, dyRidgeD = 4.24, dyOverEaveD = 3.55;
        var dxWallAbs = southRoof.halfWidth; // 3.65m: aligned vertically with South Roof eave & Floor 2 outer wall!
        var dxRoofAbs = northRoof.halfWidth; // 4.08m: aligned vertically with North Roof overhanging eave!
        var dxValBot = xNorthRoofAt(dyBot);
        var dxValWall = xNorthRoofAt(dyEaveD);
        var dxValRidge = xNorthRoofAt(dyRidgeD);
        var dxValOverEave = xNorthRoofAt(dyOverEaveD);
        var dzOver0 = dz0 - 0.22, dzOver1 = dz1 + 0.22;

        var xOut = dsgn * dxWallAbs;
        var xRoofOut = dsgn * dxRoofAbs;
        var dcA = hPt(xOut, dyBot, dz0), dcB = hPt(xOut, dyBot, dz1);
        var dcC = hPt(xOut, dyEaveD, dz1), dcD = hPt(xOut, dyEaveD, dz0);
        var dcPeak = hPt(xOut, dyRidgeD - 0.04, dzMid);

        if (dsgn > 0) {
          // East small-house outer wooden wall + upper gable triangle + horizontal underside soffit box
          mb.addQuad(dcA, dcB, dcC, dcD, woodWarm, 27);
          mb.addTri(dcD, dcC, dcPeak, woodWarm, 27);
          mb.addQuad(hPt(dxValBot, dyBot, dz0), hPt(dxWallAbs, dyBot, dz0), hPt(dxWallAbs, dyBot, dz1), hPt(dxValBot, dyBot, dz1), woodDark, 27, [0, -1, 0]);
          // Roof-clipped South & North wooden cheek walls (zero triangles below Roof 2!)
          mb.addQuad(hPt(dxWallAbs, dyBot, dz1), hPt(dxValBot, dyBot, dz1), hPt(dxValWall, dyEaveD, dz1), hPt(dxWallAbs, dyEaveD, dz1), woodDark, 27);
          mb.addQuad(hPt(dxValBot, dyBot, dz0), hPt(dxWallAbs, dyBot, dz0), hPt(dxWallAbs, dyEaveD, dz0), hPt(dxValWall, dyEaveD, dz0), woodDark, 27);
          // TWO PITCHED CORRUGATED ROOFS (South roof slope + North roof slope meeting at horizontal East-West ridge!) + warm pine soffits
          mb.addQuad(
            hPt(dxValRidge, dyRidgeD, dzMid), hPt(dxValOverEave, dyOverEaveD, dzOver1),
            hPt(xRoofOut, dyOverEaveD, dzOver1), hPt(xRoofOut, dyRidgeD, dzMid),
            roofNorthWeathered, 25
          );
          mb.addQuad(
            hPt(xRoofOut, dyRidgeD, dzMid), hPt(xRoofOut, dyOverEaveD, dzOver0),
            hPt(dxValOverEave, dyOverEaveD, dzOver0), hPt(dxValRidge, dyRidgeD, dzMid),
            roofNorthWeathered, 25
          );
          mb.addQuad(
            hPt(xRoofOut - 0.03, dyRidgeD - 0.05, dzMid), hPt(xRoofOut - 0.03, dyOverEaveD - 0.05, dzOver1),
            hPt(dxValOverEave + 0.05, dyOverEaveD - 0.05, dzOver1), hPt(dxValRidge + 0.05, dyRidgeD - 0.05, dzMid),
            pineSoffit, 28
          );
          mb.addQuad(
            hPt(dxValRidge + 0.05, dyRidgeD - 0.05, dzMid), hPt(dxValOverEave + 0.05, dyOverEaveD - 0.05, dzOver0),
            hPt(xRoofOut - 0.03, dyOverEaveD - 0.05, dzOver0), hPt(xRoofOut - 0.03, dyRidgeD - 0.05, dzMid),
            pineSoffit, 28
          );
        } else {
          // West small-house outer wooden wall + upper gable triangle + horizontal underside soffit box
          mb.addQuad(dcB, dcA, dcD, dcC, woodWarm, 27);
          mb.addTri(dcC, dcD, dcPeak, woodWarm, 27);
          mb.addQuad(hPt(-dxWallAbs, dyBot, dz0), hPt(-dxValBot, dyBot, dz0), hPt(-dxValBot, dyBot, dz1), hPt(-dxWallAbs, dyBot, dz1), woodDark, 27, [0, -1, 0]);
          // Roof-clipped South & North wooden cheek walls
          mb.addQuad(hPt(-dxValBot, dyBot, dz1), hPt(-dxWallAbs, dyBot, dz1), hPt(-dxWallAbs, dyEaveD, dz1), hPt(-dxValWall, dyEaveD, dz1), woodDark, 27);
          mb.addQuad(hPt(-dxWallAbs, dyBot, dz0), hPt(-dxValBot, dyBot, dz0), hPt(-dxValWall, dyEaveD, dz0), hPt(-dxWallAbs, dyEaveD, dz0), woodDark, 27);
          // TWO PITCHED CORRUGATED ROOFS (South roof slope + North roof slope meeting at horizontal East-West ridge!) + warm pine soffits
          mb.addQuad(
            hPt(xRoofOut, dyRidgeD, dzMid), hPt(xRoofOut, dyOverEaveD, dzOver1),
            hPt(-dxValOverEave, dyOverEaveD, dzOver1), hPt(-dxValRidge, dyRidgeD, dzMid),
            roofNorthWeathered, 25
          );
          mb.addQuad(
            hPt(-dxValRidge, dyRidgeD, dzMid), hPt(-dxValOverEave, dyOverEaveD, dzOver0),
            hPt(xRoofOut, dyOverEaveD, dzOver0), hPt(xRoofOut, dyRidgeD, dzMid),
            roofNorthWeathered, 25
          );
          mb.addQuad(
            hPt(-dxValRidge - 0.05, dyRidgeD - 0.05, dzMid), hPt(-dxValOverEave - 0.05, dyOverEaveD - 0.05, dzOver1),
            hPt(xRoofOut + 0.03, dyOverEaveD - 0.05, dzOver1), hPt(xRoofOut + 0.03, dyRidgeD - 0.05, dzMid),
            pineSoffit, 28
          );
          mb.addQuad(
            hPt(xRoofOut + 0.03, dyRidgeD - 0.05, dzMid), hPt(xRoofOut + 0.03, dyOverEaveD - 0.05, dzOver0),
            hPt(-dxValOverEave - 0.05, dyOverEaveD - 0.05, dzOver0), hPt(-dxValRidge - 0.05, dyRidgeD - 0.05, dzMid),
            pineSoffit, 28
          );
        }
        mb.addLine(hPt(dsgn * dxValRidge, dyRidgeD, dzMid), hPt(xRoofOut, dyRidgeD, dzMid), ink);
        mb.addLine(hPt(xRoofOut, dyRidgeD, dzMid), hPt(xRoofOut, dyOverEaveD, dzOver1), ink);
        mb.addLine(hPt(xRoofOut, dyRidgeD, dzMid), hPt(xRoofOut, dyOverEaveD, dzOver0), ink);
        mb.addLine(hPt(dsgn * dxValOverEave, dyOverEaveD, dzOver1), hPt(xRoofOut, dyOverEaveD, dzOver1), ink);
        mb.addLine(hPt(dsgn * dxValOverEave, dyOverEaveD, dzOver0), hPt(xRoofOut, dyOverEaveD, dzOver0), ink);

        // Outward gable casement window + square white-framed South cheek casement window right under the corrugated dormer eave!
        var wxOut = xOut + dsgn * 0.025;
        var dw0 = hPt(wxOut, dyBot + 0.56, dzMid - 0.34), dw1 = hPt(wxOut, dyBot + 0.56, dzMid + 0.34);
        var dw2 = hPt(wxOut, dyEaveD + 0.04, dzMid + 0.34), dw3 = hPt(wxOut, dyEaveD + 0.04, dzMid - 0.34);
        if (dsgn > 0) mb.addQuad(dw0, dw1, dw2, dw3, glassCol, glassFlag);
        else mb.addQuad(dw1, dw0, dw3, dw2, glassCol, glassFlag);
        mb.addLine(dw0, dw1, whiteFrame); mb.addLine(dw1, dw2, whiteFrame);
        mb.addLine(dw2, dw3, whiteFrame); mb.addLine(dw3, dw0, whiteFrame);

        var sxA = dsgn * 2.46, sxB = dsgn * 2.98;
        var sw0 = hPt(Math.max(sxA, sxB), dyEaveD - 0.54, dz1 + 0.025);
        var sw1 = hPt(Math.min(sxA, sxB), dyEaveD - 0.54, dz1 + 0.025);
        var sw2 = hPt(Math.min(sxA, sxB), dyEaveD - 0.10, dz1 + 0.025);
        var sw3 = hPt(Math.max(sxA, sxB), dyEaveD - 0.10, dz1 + 0.025);
        mb.addQuad(sw0, sw1, sw2, sw3, glassCol, glassFlag);
        mb.addLine(sw0, sw1, whiteFrame); mb.addLine(sw1, sw2, whiteFrame);
        mb.addLine(sw2, sw3, whiteFrame); mb.addLine(sw3, sw0, whiteFrame);
      }
      // Pitched Corrugated Canopy Awning sheltering the Subsolo East Walk-Out Door below the NE corner (visible on right of uploaded_media_1!)
      mb.addQuad(
        hPt(hw1 + 0.02, -0.08, -5.08), hPt(hw1 + 0.02, -0.08, -1.85),
        hPt(hwRoofN + 0.24, -0.58, -1.85), hPt(hwRoofN + 0.24, -0.58, -5.08),
        roofMetal, 25
      );
      mb.addLine(hPt(hwRoofN + 0.24, -0.58, -5.08), hPt(hwRoofN + 0.24, -0.58, -1.85), ink);

      // =========================================================================
      // FRONT MODULE (Original 6x6m South Cabin on 5.40m Terrace + Reading Patio)
      // =========================================================================
      var zS0 = southRoof.zStart, zS1 = 6.45, zSRoof1 = southRoof.zEnd;
      var hwS = southRoof.wallHalfWidth, hwSRoof = southRoof.halfWidth, yEaveS = southRoof.eaveY, yApexS = southRoof.ridgeY;
      var ySouthWallTop = southRoof.wallTopY - 0.06;

      // Rustic river-stone & basalt masonry foundation plinth under 6x6m South Cabin:
      // extends flush down to -subsoloDrop (-3.00m) and closes the 20cm step-in return (-3.42..-3.22) at zS0=0.38 so zero dark shadow wall appears beside the white arched Porão window!
      var spL0 = hPt(-hwS, -subsoloDrop, zS0), spR0 = hPt(hwS, -subsoloDrop, zS0);
      var spL1 = hPt(-hwS, -0.85, zS1),        spR1 = hPt(hwS, -0.85, zS1);
      var stL0 = hPt(-hwS, 0.0, zS0),          stR0 = hPt(hwS, 0.0, zS0);
      var stL1 = hPt(-hwS, 0.0, zS1),          stR1 = hPt(hwS, 0.0, zS1);
      var southStoneExt = [0.54, 0.47, 0.39, 1.0], southStoneInt = [0.58, 0.51, 0.43, 1.0];
      mb.addQuad(spL0, spL1, stL1, stL0, southStoneExt, 30);
      mb.addQuad(spL1, spL0, stL0, stL1, southStoneInt, 30);
      mb.addQuad(spR1, spR0, stR0, stR1, southStoneExt, 30);
      mb.addQuad(spR0, spR1, stR1, stR0, southStoneInt, 30);
      mb.addQuad(spR1, spL1, stL1, stR1, southStoneExt, 30);
      // 20cm West & East stone step-in returns at zS0 (joining North Subsolo wall hw1=3.42 flush to South foundation hwS=3.22) + upper sill band (-0.18..0.0)
      mb.addQuad(hPt(-hw1, -subsoloDrop, zS0), hPt(-hwS, -subsoloDrop, zS0), hPt(-hwS, 0.0, zS0), hPt(-hw1, 0.0, zS0), southStoneExt, 30);
      mb.addQuad(hPt(hwS, -subsoloDrop, zS0), hPt(hw1, -subsoloDrop, zS0), hPt(hw1, 0.0, zS0), hPt(hwS, 0.0, zS0), southStoneExt, 30);
      mb.addQuad(hPt(-hw1, -0.18, zN0), hPt(-hw1, -0.18, zS0), hPt(-hw1, 0.0, zS0), hPt(-hw1, 0.0, zN0), woodDark, 27);
      mb.addQuad(hPt(hw1, -0.18, zS0), hPt(hw1, -0.18, zN0), hPt(hw1, 0.0, zN0), hPt(hw1, 0.0, zS0), woodDark, 27);

      // Horizontal-plank timber side walls behind Sansevieria planter up to ySouthWallTop (1.82m) + Double-Sided South Hardwood A-Frame Gable Wall!
      mb.addQuad(stL0, stL1, hPt(-hwS, ySouthWallTop, zS1), hPt(-hwS, ySouthWallTop, zS0), woodDark, 27);
      mb.addQuad(hPt(-hwS, ySouthWallTop, zS1), stL1, stL0, hPt(-hwS, ySouthWallTop, zS0), pineInterior, 23);
      mb.addQuad(stR1, stR0, hPt(hwS, ySouthWallTop, zS0),  hPt(hwS, ySouthWallTop, zS1),  woodDark, 27);
      mb.addQuad(stR0, stR1, hPt(hwS, ySouthWallTop, zS1),  hPt(hwS, ySouthWallTop, zS0),  pineInterior, 23);

      var sdX0 = 0.28, sdX1 = 1.66, sdY0 = 0.02, sdY1 = 1.96;
      var wwX0 = -2.02, wwX1 = -0.54, wwY0 = 0.92, wwY1 = 1.96;
      function addDoubleSidedSouthQuad(xA, yA, xB, yB) {
        mb.addQuad(hPt(xB, yA, zS1), hPt(xA, yA, zS1), hPt(xA, yB, zS1), hPt(xB, yB, zS1), woodWarm, 27);
        mb.addQuad(hPt(xA, yA, zS1 - 0.02), hPt(xB, yA, zS1 - 0.02), hPt(xB, yB, zS1 - 0.02), hPt(xA, yB, zS1 - 0.02), pineInterior, 23);
      }
      function addDoubleSidedSouthTri(xA, yA, xB, yB, xC, yC) {
        mb.addTri(hPt(xB, yB, zS1), hPt(xA, yA, zS1), hPt(xC, yC, zS1), woodWarm, 27);
        mb.addTri(hPt(xA, yA, zS1 - 0.02), hPt(xB, yB, zS1 - 0.02), hPt(xC, yC, zS1 - 0.02), pineInterior, 23);
      }
      // Frame South gable wall strictly inside South Roof 1 around BOTH the West 4x3 Colonial Window (-2.02..-0.54, 0.92..1.96) AND East Sliding Door (0.28..1.66, 0..1.96)!
      addDoubleSidedSouthQuad(-hwS, 0.0, wwX0, ySouthWallTop);
      addDoubleSidedSouthQuad(wwX0, 0.0, sdX0, wwY0);               // Sill below West South window (holds outdoor AC condenser below!)
      addDoubleSidedSouthQuad(wwX1, wwY0, sdX0, sdY1);              // Center timber post between West window & Front door
      addDoubleSidedSouthQuad(sdX1, 0.0, hwS, ySouthWallTop);
      addDoubleSidedSouthTri(-hwS, ySouthWallTop, wwX0, ySouthWallTop, wwX0, ySouthRoofAt(wwX0) - 0.08);
      addDoubleSidedSouthTri(sdX1, ySouthWallTop, hwS, ySouthWallTop, sdX1, ySouthRoofAt(sdX1) - 0.08);
      addDoubleSidedSouthQuad(wwX0, sdY1, sdX1, ySouthRoofAt(wwX0) - 0.08);
      addDoubleSidedSouthTri(wwX0, ySouthRoofAt(wwX0) - 0.08, sdX1, ySouthRoofAt(wwX0) - 0.08, sdX1, ySouthRoofAt(sdX1) - 0.08);
      addDoubleSidedSouthTri(wwX0, ySouthRoofAt(wwX0) - 0.08, sdX1, ySouthRoofAt(sdX1) - 0.08, 0.0, yApexS - 0.08);

      // 1) West White-Framed 4x3 Multi-Pane Colonial Window + Exterior White Louvered AC Condenser Box under Sill (11_zoom_front_door_bright.jpg!)
      var zSWExt = zS1 + 0.02, zSWInt = zS1 - 0.03;
      mb.addLine(hPt(wwX0, wwY0, zSWExt), hPt(wwX1, wwY0, zSWExt), whiteFrame);
      mb.addLine(hPt(wwX0, wwY1, zSWExt), hPt(wwX1, wwY1, zSWExt), whiteFrame);
      mb.addLine(hPt(wwX0, wwY0, zSWExt), hPt(wwX0, wwY1, zSWExt), whiteFrame);
      mb.addLine(hPt(wwX1, wwY0, zSWExt), hPt(wwX1, wwY1, zSWExt), whiteFrame);
      mb.addLine(hPt(wwX0, wwY0, zSWInt), hPt(wwX1, wwY0, zSWInt), whiteFrame);
      mb.addLine(hPt(wwX0, wwY1, zSWInt), hPt(wwX1, wwY1, zSWInt), whiteFrame);
      for (var wgC = 1; wgC <= 3; wgC++) {
        var gxW = lerp(wwX0 + 0.04, wwX1 - 0.04, wgC / 4);
        mb.addLine(hPt(gxW, wwY0, zSWExt), hPt(gxW, wwY1, zSWExt), whiteFrame);
        mb.addLine(hPt(gxW, wwY0, zSWInt), hPt(gxW, wwY1, zSWInt), whiteFrame);
      }
      for (var wgR = 1; wgR <= 2; wgR++) {
        var gyW = lerp(wwY0 + 0.04, wwY1 - 0.04, wgR / 3);
        mb.addLine(hPt(wwX0, gyW, zSWExt), hPt(wwX1, gyW, zSWExt), whiteFrame);
      }
      deferredWindowQuads.push([
        hPt(wwX1 - 0.03, wwY0 + 0.03, zS1 + 0.005), hPt(wwX0 + 0.03, wwY0 + 0.03, zS1 + 0.005),
        hPt(wwX0 + 0.03, wwY1 - 0.03, zS1 + 0.005), hPt(wwX1 - 0.03, wwY1 - 0.03, zS1 + 0.005),
        seeThroughGlassCol, glassFlag
      ]);
      // Exterior white louvered AC condenser resting on terrace under West window (lx=-1.32..-0.86, ly=0.08..0.90 in 11_zoom_front_door_bright.jpg!)
      var extCondPos = hPt(-1.09, 0.08, zS1 + 0.17);
      mb.addBox(extCondPos[0], hY + 0.08, extCondPos[2], 0.48, 0.82, 0.30, houseYaw, [0.90, 0.92, 0.94, 1.0], 0, silverTrim);
      for (var acLv = 0; acLv < 6; acLv++) {
        var yLv = 0.16 + acLv * 0.11;
        mb.addLine(hPt(-1.29, yLv, zS1 + 0.325), hPt(-0.89, yLv, zS1 + 0.325), [0.44, 0.48, 0.54, 0.85]);
      }
      var southAc = hPt(-1.24, 1.98, zS1 - 0.12), southClock = hPt(1.46, 2.12, zS1 - 0.04);
      mb.addBox(southAc[0], hY + 1.98, southAc[2], 0.86, 0.26, 0.20, houseYaw, [0.95, 0.96, 0.97, 1.0], 0, silverTrim);
      mb.addBox(southClock[0], hY + 2.12, southClock[2], 0.22, 0.22, 0.04, houseYaw, [0.16, 0.16, 0.18, 1.0], 0, whiteFrame);

      // 2) Front Entry 2-Panel White-Framed Glass Sliding Door (left half 0.28..0.97 OPEN for walking at lx=0.95; right half 0.97..1.66 w/ 3 horizontal panes!)
      var sdMidX = (sdX0 + sdX1) * 0.5; // 0.97m -> keeps lx=0.95 cleanly inside open doorway!
      mb.addLine(hPt(sdX0, sdY0, zS1 + 0.03), hPt(sdX1, sdY0, zS1 + 0.03), whiteFrame);
      mb.addLine(hPt(sdX0, sdY1, zS1 + 0.03), hPt(sdX1, sdY1, zS1 + 0.03), whiteFrame);
      mb.addLine(hPt(sdX0, sdY0, zS1 + 0.03), hPt(sdX0, sdY1, zS1 + 0.03), whiteFrame);
      mb.addLine(hPt(sdX1, sdY0, zS1 + 0.03), hPt(sdX1, sdY1, zS1 + 0.03), whiteFrame);
      mb.addLine(hPt(sdMidX, sdY0, zS1 + 0.04), hPt(sdMidX, sdY1, zS1 + 0.04), whiteFrame);
      // Horizontal white transom muntin bars across the glazed right leaf at ly=0.96m & ly=1.46m + dark pull handle & coir welcome mat!
      mb.addLine(hPt(sdMidX, 0.96, zS1 + 0.04), hPt(sdX1, 0.96, zS1 + 0.04), whiteFrame);
      mb.addLine(hPt(sdMidX, 1.46, zS1 + 0.04), hPt(sdX1, 1.46, zS1 + 0.04), whiteFrame);
      mb.addLine(hPt(sdX1 - 0.08, 0.88, zS1 + 0.05), hPt(sdX1 - 0.08, 1.14, zS1 + 0.05), [0.16, 0.16, 0.18, 1.0]);
      var coirMat = hPt(0.64, 0.082, zS1 + 0.34);
      mb.addBox(coirMat[0], hY + 0.08, coirMat[2], 0.72, 0.024, 0.44, houseYaw, [0.58, 0.40, 0.23, 1.0], 0, woodDark);
      deferredWindowQuads.push([
        hPt(sdX1 - 0.03, sdY0 + 0.04, zS1 + 0.02), hPt(sdMidX + 0.02, sdY0 + 0.04, zS1 + 0.02),
        hPt(sdMidX + 0.02, sdY1 - 0.04, zS1 + 0.02), hPt(sdX1 - 0.03, sdY1 - 0.04, zS1 + 0.02),
        seeThroughGlassCol, glassFlag
      ]);
      // Hinged Silver-Framed Dark-Mesh Screen Door swung open to the left of South Entry (s07_south_door_close — keeps lx=0.95 walk entry wide open!)
      var scrTip = hPt(sdX0 - 0.44, sdY0, zS1 + 0.56);
      var scrHinge = hPt(sdX0, sdY0, zS1 + 0.04);
      var scrHingeTop = hPt(sdX0, sdY1, zS1 + 0.04);
      var scrTipTop = hPt(sdX0 - 0.44, sdY1, zS1 + 0.56);
      var scrMidH = hPt(sdX0, 0.94, zS1 + 0.04), scrMidT = hPt(sdX0 - 0.44, 0.94, zS1 + 0.56);
      mb.addLine(scrHinge, scrTip, silverTrim);
      mb.addLine(scrHingeTop, scrTipTop, silverTrim);
      mb.addLine(scrHinge, scrHingeTop, silverTrim);
      mb.addLine(scrTip, scrTipTop, silverTrim);
      mb.addLine(scrMidH, scrMidT, silverTrim);
      deferredWindowQuads.push([scrHinge, scrTip, scrTipTop, scrHingeTop, [0.14, 0.15, 0.16, 0.42], 0]);
      // Warm Golden Exterior Wall Sconce under the Upper South Loft Window + Hanging Rustic Bell by East Eave (construcao-casa-aframe-solar.jpg!)
      var sconcePos = hPt(-0.18, 2.56, zS1 + 0.08);
      mb.addJewel(sconcePos[0], sconcePos[1], sconcePos[2], 0.075, 1.25, sun.isNight ? [1.0, 0.86, 0.44, 1.0] : [0.96, 0.88, 0.65, 0.95], 2.0);
      var bellAnchor = hPt(2.08, 1.98, zS1 + 0.24), bellTip = hPt(2.08, 1.62, zS1 + 0.24);
      mb.addLine(bellAnchor, bellTip, [0.22, 0.18, 0.15, 0.9]);
      mb.addCylinder(bellTip[0], bellTip[1] - 0.10, bellTip[2], 0.09, 0.03, 0.12, 6, [0.46, 0.34, 0.22, 1.0], 0);

      // 3) Upper South Sleeping-Loft Twin Vertical Windows (visible from both exterior & interior loft, w/ warm interior sconce at ly=2.92!)
      var intLoftSconce = hPt(0.0, 2.92, zS1 - 0.06);
      mb.addJewel(intLoftSconce[0], intLoftSconce[1], intLoftSconce[2], 0.065, 1.15, [1.0, 0.88, 0.52, 1.0], 2.0);
      mb.addQuad(
        hPt(-0.08, 2.98, zS1 + 0.04), hPt(-0.52, 2.98, zS1 + 0.04),
        hPt(-0.52, 4.08, zS1 + 0.04), hPt(-0.08, 4.08, zS1 + 0.04),
        glassCol, glassFlag
      );
      mb.addQuad(
        hPt(-0.52, 2.98, zS1 - 0.04), hPt(-0.08, 2.98, zS1 - 0.04),
        hPt(-0.08, 4.08, zS1 - 0.04), hPt(-0.52, 4.08, zS1 - 0.04),
        seeThroughGlassCol, glassFlag
      );
      mb.addQuad(
        hPt(0.52, 2.98, zS1 + 0.04), hPt(0.08, 2.98, zS1 + 0.04),
        hPt(0.08, 4.08, zS1 + 0.04), hPt(0.52, 4.08, zS1 + 0.04),
        glassCol, glassFlag
      );
      mb.addQuad(
        hPt(0.08, 2.98, zS1 - 0.04), hPt(0.52, 2.98, zS1 - 0.04),
        hPt(0.52, 4.08, zS1 - 0.04), hPt(0.08, 4.08, zS1 - 0.04),
        seeThroughGlassCol, glassFlag
      );

      // Steep Full-to-Ground 6x6m Corrugated Aluzinc A-Frame Roof + Full Warm Pine Interior Ceiling & South Overhang Soffit!
      var rSL0 = hPt(-hwSRoof, yEaveS, zS0),     rSR0 = hPt(hwSRoof, yEaveS, zS0);
      var rSL1 = hPt(-hwSRoof, yEaveS, zSRoof1), rSR1 = hPt(hwSRoof, yEaveS, zSRoof1);
      var rSP0 = hPt(0, yApexS, zS0),            rSP1 = hPt(0, yApexS, zSRoof1);
      mb.addQuad(rSL0, rSL1, rSP1, rSP0, roofMetal, 25);
      mb.addQuad(rSR1, rSR0, rSP0, rSP1, roofMetal, 25);
      // Full-length pine interior ceiling & South overhang soffit (12cm strictly below South Roof 1!)
      mb.addQuad(
        hPt(-hwSRoof + 0.08, ySouthRoofAt(hwSRoof - 0.08) - 0.12, zS0 + 0.02), hPt(-hwSRoof + 0.08, ySouthRoofAt(hwSRoof - 0.08) - 0.12, zSRoof1 - 0.02),
        hPt(0, yApexS - 0.12, zSRoof1 - 0.02),                                 hPt(0, yApexS - 0.12, zS0 + 0.02),
        pineSoffit, 28
      );
      mb.addQuad(
        hPt(hwSRoof - 0.08, ySouthRoofAt(hwSRoof - 0.08) - 0.12, zSRoof1 - 0.02), hPt(hwSRoof - 0.08, ySouthRoofAt(hwSRoof - 0.08) - 0.12, zS0 + 0.02),
        hPt(0, yApexS - 0.12, zS0 + 0.02),                                        hPt(0, yApexS - 0.12, zSRoof1 - 0.02),
        pineSoffit, 28
      );
      mb.addLine(rSP0, rSP1, ink);
      mb.addLine(rSL1, rSP1, ink); mb.addLine(rSR1, rSP1, ink);
      // Exposed Horizontal Timber Purlins under the Overhanging 6x6m South Gable Roof Eaves (14cm strictly below South Roof 1!)
      for (var prl = 1; prl <= 4; prl++) {
        var prT = prl / 5;
        var pxPr = lerp(hwSRoof - 0.14, 0.24, prT);
        var pyPr = ySouthRoofAt(pxPr) - 0.15;
        mb.addBranch(hPt(-pxPr, pyPr, zS1 - 0.05), hPt(-pxPr, pyPr, zSRoof1 - 0.03), 0.035, 0.034, 4, woodWarm);
        mb.addBranch(hPt(pxPr, pyPr, zS1 - 0.05), hPt(pxPr, pyPr, zSRoof1 - 0.03), 0.035, 0.034, 4, woodWarm);
      }
      // L-shaped White PVC Pipe & Wood-Stove Stainless Chimney Flue at the 50 cm step between the 10-Panel & 3-Panel Solar Arrays (uploaded_media_1!)
      mb.addBranch(hPt(1.52, ySouthRoofAt(2.34) + 0.08, 0.72), hPt(2.34, ySouthRoofAt(2.34) + 0.08, 0.72), 0.036, 0.036, 5, [0.88, 0.91, 0.94, 1.0]);
      mb.addBranch(hPt(2.34, ySouthRoofAt(2.34) + 0.08, 0.72), hPt(2.02, yNorthRoofAt(2.02) - 0.04, 0.54), 0.036, 0.036, 5, [0.88, 0.91, 0.94, 1.0]);

      // Shared Cubic Bezier & Mitered Curb / Stone Pavement helpers for Terraço SW/SE Entrance Aprons & Front House Courtyard
      function sampleCubicBezierChain(segs, nSub) {
        var out = [];
        for (var s = 0; s < segs.length; s++) {
          var sg = segs[s];
          var p0 = sg[0], p1 = sg[1], p2 = sg[2], p3 = sg[3];
          var kStart = (s === 0) ? 0 : 1;
          for (var k = kStart; k <= nSub; k++) {
            var t = k / nSub, mt = 1.0 - t;
            var b0 = mt * mt * mt, b1 = 3 * mt * mt * t, b2 = 3 * mt * t * t, b3 = t * t * t;
            out.push([
              b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0],
              b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1]
            ]);
          }
        }
        return out;
      }

      function addSmoothMiteredCurbRibbon(pts, isClosed, halfW, topLift, skirtDrop, topCol, sideCol) {
        var n = pts.length;
        if (n < 2) return;
        var stList = [];
        for (var i = 0; i < n; i++) {
          var pPrev = isClosed ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)];
          var pCurr = pts[i];
          var pNext = isClosed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)];
          var dx1 = pCurr[0] - pPrev[0], dz1 = pCurr[1] - pPrev[1];
          var dx2 = pNext[0] - pCurr[0], dz2 = pNext[1] - pCurr[1];
          var l1 = Math.hypot(dx1, dz1), l2 = Math.hypot(dx2, dz2);
          var n1x = l1 > 1e-4 ? -dz1 / l1 : 0, n1z = l1 > 1e-4 ? dx1 / l1 : 0;
          var n2x = l2 > 1e-4 ? -dz2 / l2 : 0, n2z = l2 > 1e-4 ? dx2 / l2 : 0;
          var mx = (l1 > 1e-4 && l2 > 1e-4) ? (n1x + n2x) : (l1 > 1e-4 ? n1x : n2x);
          var mz = (l1 > 1e-4 && l2 > 1e-4) ? (n1z + n2z) : (l1 > 1e-4 ? n1z : n2z);
          var mL = Math.hypot(mx, mz) || 1;
          mx /= mL; mz /= mL;
          var mScale = 1.0;
          if (l1 > 1e-4 && l2 > 1e-4) {
            mScale = clamp(1.0 / Math.max(0.55, mx * n2x + mz * n2z), 1.0, 1.35);
          }
          var nx = mx * mScale * halfW, nz = mz * mScale * halfW;
          var xl = pCurr[0] - nx, zl = pCurr[1] - nz;
          var xr = pCurr[0] + nx, zr = pCurr[1] + nz;
          var yl = computeTerrainElevation(xl, zl);
          var yr = computeTerrainElevation(xr, zr);
          stList.push({
            tL: [xl, yl + topLift, zl],
            tR: [xr, yr + topLift, zr],
            bL: [xl, yl - skirtDrop, zl],
            bR: [xr, yr - skirtDrop, zr]
          });
        }
        var segCount = isClosed ? n : (n - 1);
        for (var j = 0; j < segCount; j++) {
          var a = stList[j], b = stList[(j + 1) % n];
          mb.addQuad(a.tL, b.tL, b.tR, a.tR, topCol, 0, [0, 1, 0]);
          mb.addQuad(a.bL, b.bL, b.tL, a.tL, sideCol, 0);
          mb.addQuad(b.bR, a.bR, a.tR, b.tR, sideCol, 0);
        }
        if (!isClosed) {
          var s0 = stList[0], sE = stList[n - 1];
          mb.addQuad(s0.bR, s0.bL, s0.tL, s0.tR, sideCol, 0);
          mb.addQuad(sE.bL, sE.bR, sE.tR, sE.tL, sideCol, 0);
        }
      }

      var garagePaveBase = [0.28, 0.31, 0.35, 1.0];
      var garageBlockA = [0.34, 0.37, 0.42, 1.0];
      var garageBlockB = [0.44, 0.35, 0.28, 1.0];
      var paveLift = 0.068;
      function addPaveQuad(ax, az, bx, bz, cx, cz, dx, dz, col) {
        mb.addQuad(
          [ax, computeTerrainElevation(ax, az) + paveLift, az],
          [bx, computeTerrainElevation(bx, bz) + paveLift, bz],
          [cx, computeTerrainElevation(cx, cz) + paveLift, cz],
          [dx, computeTerrainElevation(dx, dz) + paveLift, dz],
          col, 0, [0, 1, 0]
        );
      }

      // South Grounded Terracotta Herringbone Reading Patio (top = hY + 0.080m = 5.480m, proud of 5.468m stone aprons!) + Crushed-Glass Mosaic Border (s07_south_terrace_top!)
      var sPatioCenter = hPt(-0.04, -0.22, 7.36);
      mb.addBox(sPatioCenter[0], sPatioCenter[1], sPatioCenter[2], 6.52, 0.30, 1.86, houseYaw, terracottaBrick, 13, [0.78, 0.72, 0.66, 0.85]);
      mb.addQuad(
        hPt(3.20, 0.084, 8.28), hPt(-3.26, 0.084, 8.28),
        hPt(-3.26, 0.084, 8.10), hPt(3.20, 0.084, 8.10),
        [0.48, 0.62, 0.70, 1.0], 29
      );
      if (mb.catalog) mb.catalog.begin('daybed');
      // 1) Round dark-brown woven rattan daybed lounger with white mattress & two patterned throw pillows (SW corner — construcao-casa-aframe-solar.jpg!)
      var daybedPos = hPt(-2.22, 0.08, 7.34);
      mb.addCylinder(daybedPos[0], daybedPos[1], daybedPos[2], 0.76, 0.82, 0.34, 10, [0.26, 0.15, 0.09, 1.0], 0);
      mb.addCylinder(daybedPos[0], daybedPos[1] + 0.16, daybedPos[2] - 0.18, 0.76, 0.80, 0.36, 10, [0.22, 0.13, 0.08, 1.0], 0);
      mb.addCylinder(daybedPos[0], daybedPos[1] + 0.34, daybedPos[2], 0.68, 0.68, 0.07, 10, [0.95, 0.95, 0.93, 1.0], 0);
      var pilA = hPt(-2.42, 0.48, 6.88), pilB = hPt(-2.02, 0.48, 6.90);
      mb.addBox(pilA[0], pilA[1], pilA[2], 0.28, 0.20, 0.12, houseYaw + 0.22, [0.84, 0.82, 0.78, 1.0], 0, ink);
      mb.addBox(pilB[0], pilB[1], pilB[2], 0.26, 0.19, 0.12, houseYaw - 0.18, [0.72, 0.70, 0.66, 1.0], 0, ink);
      if (mb.catalog) mb.catalog.end('daybed');
      // 2) Three-Legged Hand-Sculpted Live-Edge Wooden High Stool / Side Table right beside the Sliding Glass Door (construcao-casa-aframe-solar.jpg!)
      var stoolTop = hPt(2.04, 0.70, 6.72);
      mb.addBox(stoolTop[0], hY + 0.68, stoolTop[2], 0.56, 0.06, 0.42, houseYaw - 0.18, [0.66, 0.44, 0.24, 1.0], 0, ink);
      mb.addBranch(hPt(1.84, 0.08, 6.84), hPt(1.96, 0.68, 6.74), 0.028, 0.024, 4, woodWarm);
      mb.addBranch(hPt(2.24, 0.08, 6.82), hPt(2.12, 0.68, 6.72), 0.028, 0.024, 4, woodWarm);
      mb.addBranch(hPt(2.04, 0.08, 6.52), hPt(2.04, 0.68, 6.66), 0.028, 0.024, 4, woodWarm);
      mb.addBranch(hPt(1.90, 0.30, 6.80), hPt(2.18, 0.30, 6.78), 0.020, 0.020, 4, woodDark);
      // 3) Outdoor Bistro Table & 2 Dark Woven Wicker Chairs on West half of South Terrace + East Potted Succulent Bench (s02_lounge_south_wall & s07_south_door_close!)
      var wickerDark = [0.27, 0.17, 0.11, 1.0];
      var bistroTbl = hPt(-1.05, 0.08, 7.28);
      mb.addCylinder(bistroTbl[0], bistroTbl[1], bistroTbl[2], 0.04, 0.04, 0.64, 5, [0.22, 0.22, 0.24, 1.0], 0);
      mb.addCylinder(bistroTbl[0], bistroTbl[1] + 0.64, bistroTbl[2], 0.34, 0.34, 0.03, 10, [0.36, 0.24, 0.16, 1.0], 0);
      var bCh1 = hPt(-1.62, 0.08, 7.22), bCh2 = hPt(-0.48, 0.08, 7.36);
      mb.addBox(bCh1[0], bCh1[1] + 0.38, bCh1[2], 0.44, 0.06, 0.44, houseYaw + 0.35, wickerDark, 0, ink);
      mb.addBox(bCh1[0], bCh1[1] + 0.44, bCh1[2] - 0.18, 0.44, 0.40, 0.05, houseYaw + 0.35, wickerDark, 0, ink);
      mb.addBox(bCh2[0], bCh2[1] + 0.38, bCh2[2], 0.44, 0.06, 0.44, houseYaw - 0.45, wickerDark, 0, ink);
      mb.addBox(bCh2[0], bCh2[1] + 0.44, bCh2[2] - 0.18, 0.44, 0.40, 0.05, houseYaw - 0.45, wickerDark, 0, ink);
      // East Terrace concrete step + potted succulent bench (s07_south_door_close bottom right!)
      var succBench = hPt(3.48, -0.02, 7.38);
      mb.addBox(succBench[0], succBench[1], succBench[2], 0.56, 0.34, 1.32, houseYaw, [0.58, 0.56, 0.52, 1.0], 14, ink);
      for (var spP = 0; spP < 4; spP++) {
        var potP = hPt(3.48, 0.32, 6.92 + spP * 0.30);
        mb.addCylinder(potP[0], potP[1], potP[2], 0.08, 0.11, 0.14, 6, [0.62, 0.34, 0.20, 1.0], 0);
        mb.addLowPolySphere(potP[0], potP[1] + 0.18, potP[2], 0.12, 0.09, 0.12, 3, 5, [0.22, 0.52, 0.24, 1.0], 0);
      }
      // 4) Keep ONLY the real round glass-top patio table (gTblX/Z) and real fieldstone (89.65, 35.05);
      //    removed phantom chaise bed, 3 armchairs, blue box, brick hoop w/ yellow wires & gray cylinder (2026-12-23 review!)
      var gTblX = 93.42, gTblZ = 34.42, gTblY = computeTerrainElevation(gTblX, gTblZ);
      mb.addCylinder(gTblX, gTblY, gTblZ, 0.04, 0.04, 0.66, 5, silverTrim, 0);
      mb.addCylinder(gTblX, gTblY + 0.66, gTblZ, 0.44, 0.44, 0.025, 10, [0.76, 0.88, 0.92, 0.62], 0);

      if (mb.catalog) mb.catalog.end('main-house');
      // Real fieldstone boulder on the front lawn (89.65, 35.05)
      mb.addLowPolySphere(89.65, computeTerrainElevation(89.65, 35.05) + 0.12, 35.05, 0.28, 0.18, 0.24, 3, 6, [0.68, 0.48, 0.28, 1.0], 0);

      // SW Small House of the Air Conditioning w/ Living Green Roof ('Casinha do AC com Teto Verde') + 16-Slat Wooden Louver Door
      // + Outdoor AC Condenser Unit + 5.34m 'Taipa de Pedras' Dry-Stone Wall Behind It (X=82.85, Z=31.85 • AC_green_roof_14_23_40!)
      var pavCx = 82.85, pavCz = 31.85, pavYaw = 0.14;
      var pavY = computeTerrainElevation(pavCx, pavCz);
      var pavCos = Math.cos(pavYaw), pavSin = Math.sin(pavYaw);
      function pavPt(lx, ly, lz) {
        return [pavCx + lx * pavCos - lz * pavSin, pavY + ly, pavCz + lx * pavSin + lz * pavCos];
      }
      mb.addGroundShadowDisc(pavCx, pavCz, 2.1, sun.dir);
      mb.addBox(pavCx, pavY - 0.22, pavCz, 2.56, 0.26, 2.84, pavYaw, [0.52, 0.50, 0.47, 1.0], 0, curbSide);
      // 4 Stacked-Brick Corner Columns (1.68m tall) + 45° Diagonal Knee-Braces supporting the Overhanging Cast-Concrete Green-Roof Slab!
      var pavBrickCol = [0.64, 0.41, 0.24, 1.0];
      var pavBottleMortar = [0.80, 0.82, 0.79, 1.0];
      var pavBottleGlow = sun.isNight ? [0.22, 0.94, 0.54, 0.96] : [0.16, 0.62, 0.36, 0.92];
      var pavCorners = [[-1.12, -1.26], [1.12, -1.26], [1.12, 1.26], [-1.12, 1.26]];
      for (var pvc = 0; pvc < 4; pvc++) {
        var pcX = pavCorners[pvc][0], pcZ = pavCorners[pvc][1];
        var colW = pavPt(pcX, 0.02, pcZ);
        var isNWBrickPier = (pvc === 0);
        mb.addBox(colW[0], pavY + 0.02, colW[2], isNWBrickPier ? 0.50 : 0.30, 1.66, isNWBrickPier ? 0.40 : 0.30, pavYaw, pavBrickCol, 0, ink);
        mb.addBranch(pavPt(pcX, 1.22, pcZ), pavPt(pcX * 0.58, 1.68, pcZ), 0.045, 0.042, 4, woodWarm);
        mb.addBranch(pavPt(pcX, 1.22, pcZ), pavPt(pcX, 1.68, pcZ * 0.58), 0.045, 0.042, 4, woodWarm);
      }
      // North & East Honeycomb Green Glass-Bottle Masonry Half-Walls (height 1.08m, leaving a 0.58m open upper ventilation clerestory!)
      var nWallPos = pavPt(0.18, 0.04, -1.24);
      mb.addBox(nWallPos[0], pavY + 0.04, nWallPos[2], 1.72, 1.06, 0.18, pavYaw, pavBottleMortar, 0, ink);
      var eWallPos = pavPt(1.12, 0.04, 0.0);
      mb.addBox(eWallPos[0], pavY + 0.04, eWallPos[2], 0.18, 1.08, 2.18, pavYaw, [0.18, 0.38, 0.24, 1.0], 0, ink);
      for (var bRow = 0; bRow < 4; bRow++) {
        var byR = 0.20 + bRow * 0.23;
        mb.addLine(pavPt(-0.56, byR, -1.34), pavPt(0.92, byR, -1.34), [0.88, 0.92, 0.90, 0.88]);
        for (var bColN = -2; bColN <= 3; bColN++) {
          var bPtN = pavPt(bColN * 0.25, byR, -1.34);
          mb.addJewel(bPtN[0], bPtN[1], bPtN[2], 0.048, 0.85, pavBottleGlow, sun.isNight ? 2.0 : 0.0);
        }
        for (var bColE = -3; bColE <= 3; bColE++) {
          var bPtE = pavPt(1.22, byR, bColE * 0.28 + (bRow % 2) * 0.12);
          mb.addJewel(bPtE[0], bPtE[1], bPtE[2], 0.052, 0.85, pavBottleGlow, sun.isNight ? 2.0 : 0.0);
        }
      }
      // Scanned West/South Ventilation Faces (ac_green_roof_elev_posU2.jpg!):
      // 1) White Perforated Cobogó / Bottle-Grid Half-Wall Bay (South-Left lx = +0.48, lz = +1.24)
      var sPerfWall = pavPt(0.48, 0.04, 1.24);
      mb.addBox(sPerfWall[0], pavY + 0.04, sPerfWall[2], 1.02, 1.06, 0.16, pavYaw, pavBottleMortar, 0, ink);
      for (var pGr = 0; pGr < 3; pGr++) {
        for (var pGc = -1; pGc <= 1; pGc++) {
          var pgPtW = pavPt(0.48 + pGc * 0.26, 0.26 + pGr * 0.28, 1.34);
          mb.addJewel(pgPtW[0], pgPtW[1], pgPtW[2], 0.044, 0.85, pavBottleGlow, 0);
        }
      }
      // 2) 16-Slat Horizontal Wooden Louver Access Door & Airflow Screen (West access bay lx = -1.12, lz = -0.88..+0.72!)
      var louverStileL = pavPt(-1.12, 0.04, -0.88), louverStileR = pavPt(-1.12, 0.04, 0.72);
      mb.addBox(louverStileL[0], pavY + 0.04, louverStileL[2], 0.08, 1.58, 0.08, pavYaw, woodDark, 0);
      mb.addBox(louverStileR[0], pavY + 0.04, louverStileR[2], 0.08, 1.58, 0.08, pavYaw, woodDark, 0);
      for (var lvS = 0; lvS < 16; lvS++) {
        var yLv = 0.12 + lvS * 0.092;
        var lvMid = pavPt(-1.13, yLv, -0.08);
        mb.addBox(lvMid[0], pavY + yLv, lvMid[2], 0.06, 0.045, 1.54, pavYaw, (lvS % 2 === 0) ? [0.72, 0.56, 0.34, 1.0] : [0.62, 0.46, 0.27, 1.0], 0);
      }
      // 3) Split-System Outdoor Air-Conditioning Condenser Unit ('Ar-Condicionado') housed inside on a raised concrete pad!
      var acPad = pavPt(-0.08, 0.04, 0.05);
      mb.addBox(acPad[0], pavY + 0.04, acPad[2], 1.02, 0.12, 0.54, pavYaw, [0.58, 0.58, 0.56, 1.0], 0);
      var acBody = pavPt(-0.08, 0.16, 0.05);
      mb.addBox(acBody[0], pavY + 0.16, acBody[2], 0.88, 0.66, 0.36, pavYaw, [0.89, 0.90, 0.88, 1.0], 0, ink);
      var acFanCenter = pavPt(-0.20, 0.49, -0.14);
      mb.addCylinder(acFanCenter[0], pavY + 0.49 - 0.21, acFanCenter[2], 0.21, 0.21, 0.04, 10, [0.18, 0.20, 0.22, 1.0], 0);
      mb.addBox(pavPt(-0.20, 0.28, -0.14)[0], pavY + 0.28, pavPt(-0.20, 0.28, -0.14)[2], 0.42, 0.42, 0.03, pavYaw, [0.16, 0.18, 0.20, 1.0], 0, silverTrim);
      for (var fbA = 0; fbA < 4; fbA++) {
        var fAngAc = (fbA / 4) * Math.PI;
        mb.addLine(
          pavPt(-0.20 - Math.cos(fAngAc) * 0.18, 0.49 - Math.sin(fAngAc) * 0.18, -0.165),
          pavPt(-0.20 + Math.cos(fAngAc) * 0.18, 0.49 + Math.sin(fAngAc) * 0.18, -0.165),
          silverTrim
        );
      }
      mb.addBox(pavPt(0.40, 0.26, 0.05)[0], pavY + 0.26, pavPt(0.40, 0.26, 0.05)[2], 0.08, 0.24, 0.14, pavYaw, [0.72, 0.56, 0.26, 1.0], 0);
      mb.addBranch(pavPt(0.44, 0.34, 0.05), pavPt(0.68, 0.04, -0.35), 0.032, 0.030, 4, [0.92, 0.92, 0.90, 1.0]);

      // 4) Overhanging Cast-Concrete Roof Slab (y = +1.68..+1.86m) CROWNED BY THE LIVING GREEN ROOF ('Teto Verde', y = +1.86..+2.06m — ac_green_roof_top.jpg!)
      var slabMid = pavPt(0, 1.68, 0);
      mb.addBox(slabMid[0], pavY + 1.68, slabMid[2], 2.86, 0.18, 3.14, pavYaw, [0.68, 0.70, 0.68, 1.0], 0, curbWhite);
      var greenRoofTray = pavPt(0, 1.86, 0);
      mb.addBox(greenRoofTray[0], pavY + 1.86, greenRoofTray[2], 2.74, 0.11, 3.02, pavYaw, [0.28, 0.20, 0.14, 1.0], 0, [0.58, 0.60, 0.57, 1.0]);
      var greenTurfTop = pavPt(0, 1.97, 0);
      mb.addBox(greenTurfTop[0], pavY + 1.96, greenTurfTop[2], 2.68, 0.08, 2.96, pavYaw, [0.24, 0.56, 0.21, 1.0], 0);
      for (var grT = 0; grT < 7; grT++) {
        var grLx = -0.95 + (grT % 3) * 0.95 + ((grT % 2) * 0.14);
        var grLz = -1.05 + Math.floor(grT / 3) * 0.98;
        var grPos = pavPt(grLx, 2.06, grLz);
        mb.addLowPolySphere(grPos[0], pavY + 2.06, grPos[2], 0.48, 0.11, 0.44, 3, 6, (grT % 2 === 0) ? [0.30, 0.64, 0.24, 1.0] : [0.20, 0.50, 0.19, 1.0], 0);
        if (grT % 2 === 0) {
          nature.addSprays(mb, 'myrtle', [grPos[0], pavY + 2.12, grPos[2]], [0.28, 0.15, 0.28], grT * 1.1, grT * 0.17, 0, 0.08);
        }
      }
      // Scanned Upper Stump / Brick Outcrop & Crest Plantings perched on the Embankment above the 5.34m 'Taipa de Pedras' (ac_green_roof_elev_posU2.jpg!)
      var taipaOutcropY = computeTerrainElevation(81.85, 34.05);
      mb.addCylinder(81.85, taipaOutcropY - 0.08, 34.05, 0.36, 0.30, 0.98, 7, [0.46, 0.34, 0.23, 1.0], 0);
      nature.addSprays(mb, 'broad', [81.65, taipaOutcropY + 0.72, 33.95], [0.32, 0.24, 0.30], 0.6, 0.31, 0, 0.12);
      for (var tpSp = 0; tpSp < 4; tpSp++) {
        var tpU = 0.15 + tpSp * 0.24;
        var tpSx = lerp(80.30, 85.58, tpU), tpSz = lerp(33.05, 33.88, tpU) + 0.28;
        nature.addSprays(mb, 'myrtle', [tpSx, computeTerrainElevation(tpSx, tpSz) + 0.16, tpSz], [0.30, 0.20, 0.26], tpSp, tpU, 0, 0.04);
      }

      // Flat-Topped Rustic Brick Garden Shrine / Pillar on the inside of the West Cobblestone Walkway Bend (80.15, 23.55 • casinha_18_23_27.zip!)
      var westShrineY = computeTerrainElevation(80.15, 23.55);
      mb.addBox(80.15, westShrineY - 0.05, 23.55, 0.52, 0.84, 0.48, 0.12, terracottaBrick, 0, ink);
      mb.addBox(80.15, westShrineY + 0.79, 23.55, 0.68, 0.08, 0.62, 0.12, [0.66, 0.48, 0.34, 1.0], 0, curbWhite);

      // 4) REAL FRONT HOUSE COURTYARD, CONTINUOUS WELDED BEZIER CURBS, KIDNEY ISLAND ('Ilha/Escada'), 6 CURVED STEPS & PAVED GARAGEM:
      //    Exact SVG Cubic Bezier evaluation of lote.html lines 3332-3385 with continuous mitered 3D ribbon curbs & grounded side skirts (zero floating boxes or sawtooth borders!)
      // Exact West S-Curve Bezier border welding perpendicular off Terraço South front edge (93.39, 31.20),
      // sweeping around Upper S-Curve Lawn Nose (97.16, 33.48) -> Island West Steps (>= 1.155 m clear inner-border width!) -> Ramp Entrance (94.00, 40.45):
      var westFullBezierPts = sampleCubicBezierChain(FRONT_COURTYARD_CURVES.westSBorder, 8);
      // Prepend open SE Terraço East-edge pavement boundary points (tucked 15cm under the 5.48m Terraço slab so zero green crack appears!)
      // ONLY to westThroatPts (NOT to westFullBezierPts curb so Terraço East/SE opening & East Sansevieria walkway are 100% unobstructed!)
      var seTerraceOpenPts = [
        [94.35, 29.85],
        [94.28, 30.30],
        [94.22, 30.78]
      ];
      var westThroatPts = seTerraceOpenPts.concat(westFullBezierPts);

      // Exact East Throat & Expanded Jasmine-Covered NE Triangle Bezier border welded seamlessly from SE Terraço/Y-fork (96.65, 29.85) directly to NE Garage corner at Divisa Jair (111.85, 39.73)
      var eastUpperThroat = sampleCubicBezierChain(FRONT_COURTYARD_CURVES.eastThroatBorder, 10);
      var eastBoundaryPts = [];
      for (var eu = 0; eu < eastUpperThroat.length; eu++) {
        if (eastUpperThroat[eu][0] <= 100.50 + 1e-4) {
          eastBoundaryPts.push(eastUpperThroat[eu]);
        }
      }
      var lastEastWestPt = eastBoundaryPts[eastBoundaryPts.length - 1] || [100.50, 32.60];
      for (var eb = 1; eb <= 10; eb++) {
        eastBoundaryPts.push([100.50, lerp(lastEastWestPt[1], 40.45, eb / 10)]);
      }

      function evalXAtMonotonicZ(poly, targetZ) {
        if (targetZ <= poly[0][1]) return poly[0][0];
        var last = poly[poly.length - 1];
        if (targetZ >= last[1]) return last[0];
        for (var m = 0; m < poly.length - 1; m++) {
          var zA = poly[m][1], zB = poly[m + 1][1];
          if (targetZ >= zA && targetZ <= zB) {
            var span = (zB - zA) || 1e-6;
            return lerp(poly[m][0], poly[m + 1][0], (targetZ - zA) / span);
          }
        }
        return last[0];
      }

      function evalZAtMonotonicX(poly, targetX) {
        if (targetX <= poly[0][0]) return poly[0][1];
        var last = poly[poly.length - 1];
        if (targetX >= last[0]) return last[1];
        for (var m = 0; m < poly.length - 1; m++) {
          var xA = poly[m][0], xB = poly[m + 1][0];
          if (targetX >= xA && targetX <= xB) {
            var span = (xB - xA) || 1e-6;
            return lerp(poly[m][1], poly[m + 1][1], (targetX - xA) / span);
          }
        }
        return last[1];
      }

      // a) Same-Z Horizontal-Aligned Bezier Courtyard & SE Terraço Plaza Stone Pavement:
      //    Full-width courtyard plaza north of the stairs/island (Z <= 35.80), then continuing cleanly along the East Throat (X >= 99.55) into the 5.90 m Garage
      //    so flat ground pavement never undercuts the climbing front-door stairs ('Caminho da Escada')!
      var garageStone = [0.43, 0.39, 0.36, 1];
      var nRowsThroat = westThroatPts.length - 1;
      var nColsThroat = 10;
      for (var trR = 0; trR < nRowsThroat; trR++) {
        var w0 = westThroatPts[trR], w1 = westThroatPts[trR + 1];
        var e0 = [evalXAtMonotonicZ(eastBoundaryPts, w0[1]), w0[1]];
        var e1 = [evalXAtMonotonicZ(eastBoundaryPts, w1[1]), w1[1]];
        var rowLeft0 = (w0[1] >= 35.76) ? Math.max(w0[0], 99.55) : w0[0];
        var rowLeft1 = (w1[1] >= 35.82) ? Math.max(w1[0], 99.55) : w1[0];
        if (rowLeft0 >= e0[0] - 0.05 && rowLeft1 >= e1[0] - 0.05) continue;
        var rowCols = (w0[1] >= 35.76) ? 4 : nColsThroat;
        for (var trC = 0; trC < rowCols; trC++) {
          var u0T = trC / rowCols, u1T = (trC + 1) / rowCols;
          var p00x = lerp(rowLeft0, e0[0], u0T), p00z = w0[1];
          var p10x = lerp(rowLeft1, e1[0], u0T), p10z = w1[1];
          var p11x = lerp(rowLeft1, e1[0], u1T), p11z = w1[1];
          var p01x = lerp(rowLeft0, e0[0], u1T), p01z = w0[1];
          mb.addQuad(
            [p00x, computeTerrainElevation(p00x, p00z) + paveLift, p00z],
            [p10x, computeTerrainElevation(p10x, p10z) + paveLift, p10z],
            [p11x, computeTerrainElevation(p11x, p11z) + paveLift, p11z],
            [p01x, computeTerrainElevation(p01x, p01z) + paveLift, p01z],
            garageStone, 18, [0, 1, 0]
          );
        }
      }

      // b1) Deep ~9.5 m Cobblestone Garage Courtyard + Seamless Expanded Jasmine-Covered NE Triangle Apron
      //     (from outer east diagonal curb (100.50, 32.60) -> (111.85, 39.73) down across the jasmine trellis line to the South ramp)
      function evalGarageNorthZ(gxVal) {
        return lerp(37.20, 39.73, clamp((gxVal - 101.60) / 10.25, 0, 1));
      }
      // A single metre-scaled texture continues across the front courtyard, NE triangle, garage bay, and ramp seams.
      var garCols = 18;
      var triRows = 6;
      for (var gc = 0; gc < garCols; gc++) {
        var sX0 = lerp(100.50, 111.85, gc / garCols), sX1 = lerp(100.50, 111.85, (gc + 1) / garCols);
        var zGarN0 = evalGarageNorthZ(sX0), zGarN1 = evalGarageNorthZ(sX1);
        var zTriN0 = Math.min(zGarN0, evalZAtMonotonicX(eastUpperThroat, sX0));
        var zTriN1 = Math.min(zGarN1, evalZAtMonotonicX(eastUpperThroat, sX1));
        for (var tr = 0; tr < triRows; tr++) {
          var v0 = tr / triRows, v1 = (tr + 1) / triRows;
          var za0 = lerp(zTriN0, zGarN0, v0), zb0 = lerp(zTriN0, zGarN0, v1);
          var za1 = lerp(zTriN1, zGarN1, v0), zb1 = lerp(zTriN1, zGarN1, v1);
          var ya0 = computeTerrainElevation(sX0, za0) + paveLift;
          var yb0 = (tr === triRows - 1) ? (5.90 + paveLift) : (computeTerrainElevation(sX0, zb0) + paveLift);
          var yb1 = (tr === triRows - 1) ? (5.90 + paveLift) : (computeTerrainElevation(sX1, zb1) + paveLift);
          var ya1 = computeTerrainElevation(sX1, za1) + paveLift;
          mb.addQuad(
            [sX0, ya0, za0],
            [sX0, yb0, zb0],
            [sX1, yb1, zb1],
            [sX1, ya1, za1],
            garageStone, 18, [0, 1, 0]
          );
        }
        var g0 = computeRetainingWallRampProfile(sX0), g1 = computeRetainingWallRampProfile(sX1);
        mb.addQuad(
          [sX0, 5.90 + paveLift, zGarN0],
          [sX0, g0.rampY + paveLift, g0.rampNorthZ],
          [sX1, g1.rampY + paveLift, g1.rampNorthZ],
          [sX1, 5.90 + paveLift, zGarN1],
          garageStone, 18, [0, 1, 0]
        );
      }

      // b2) NATURAL STONE CAR DRIVEWAY RAMP (Calibrated 1:1 to 16_true_locked_canonical_with_svg.jpg & 13_basalt_wall_and_ramp_from_house.jpg):
      //     Starts flat at the 5.90 m Divisa Jair garage bay (X=112.10, Wall_Z=47.25, wall=2.95 m),
      //     begins climbing smoothly at X=100.50 alongside the basalt wall up to X=88.00 (8.60 m, wall=0.30 m),
      //     and flares smoothly across X=88.00 -> 84.00 (8.60 -> 8.95 m) flush into Estrada Leste!
      var stoneJointInk = [0.16, 0.18, 0.21, 0.62];
      var rampCols = 58;
      var rampNorthCurbEastPts = [];
      var rampNorthCurbWestPts = [];
      var rampSouthToePts = [];
      var cheekStoneCol = [0.36, 0.30, 0.26, 1.0];
      var cheekMortarLine = [0.76, 0.73, 0.69, 0.62];
      var stairTopWestX = 94.14, stairTopEastX = 95.82;

      // Sample from X = 112.10 (LEFT from house, 5.90 m) -> X = 84.00 (RIGHT flare into Estrada Leste, 8.95 m),
      // leaving an open flush landing mouth at X = 94.14..95.82 where the front-door stairs meet the stone ramp!
      for (var rc = 0; rc <= rampCols; rc++) {
        var rxC = lerp(112.10, 84.00, rc / rampCols);
        var rpC = computeRetainingWallRampProfile(rxC);
        rampSouthToePts.push([rxC, rpC.wallFrontZ, rpC.rampY + paveLift]);
        if (rxC <= 101.2 && rxC >= stairTopEastX) {
          rampNorthCurbEastPts.push([rxC, rpC.rampNorthZ, rpC.rampY + paveLift]);
        }
        if (rxC <= stairTopWestX) {
          rampNorthCurbWestPts.push([rxC, rpC.rampNorthZ, rpC.rampY + paveLift]);
        }
      }
      var rpStairE = computeRetainingWallRampProfile(stairTopEastX);
      rampNorthCurbEastPts.push([stairTopEastX, rpStairE.rampNorthZ, rpStairE.rampY + paveLift]);
      var rpStairW = computeRetainingWallRampProfile(stairTopWestX);
      rampNorthCurbWestPts.unshift([stairTopWestX, rpStairW.rampNorthZ, rpStairW.rampY + paveLift]);

      for (var rcQ = 0; rcQ < rampCols; rcQ++) {
        var rxA = lerp(112.10, 84.00, rcQ / rampCols);
        var rxB = lerp(112.10, 84.00, (rcQ + 1) / rampCols);
        var rx0 = rxB, rx1 = rxA;
        var rp0 = computeRetainingWallRampProfile(rx0);
        var rp1 = computeRetainingWallRampProfile(rx1);
        var ry0 = rp0.rampY + paveLift;
        var ry1 = rp1.rampY + paveLift;
        var rSlopeVec = [-(ry1 - ry0), rx1 - rx0, 0];
        var rSlopeLen = Math.hypot(rSlopeVec[0], rSlopeVec[1]) || 1;
        var rNorm = [rSlopeVec[0] / rSlopeLen, rSlopeVec[1] / rSlopeLen, 0];

        mb.addQuad([rx0, ry0, rp0.rampNorthZ], [rx0, ry0, rp0.wallFrontZ],
          [rx1, ry1, rp1.wallFrontZ], [rx1, ry1, rp1.rampNorthZ], garageStone, 18, rNorm);

        // Grounded dry-stone north cheek wall supporting the rising stone ramp above the courtyard & carved Cedro shoulder
        // Stops cleanly at the flat garage edge (X = 100.50) so nothing sticks out into the garage pavers!
        if (rx0 < 100.50) {
          var inStairMouth = (rx1 > stairTopWestX + 0.04 && rx0 < stairTopEastX - 0.04);
          var northGround0 = inStairMouth
            ? (ry0 - 0.24)
            : Math.min(ry0 - 0.14, computeTerrainElevation(rx0, rp0.rampNorthZ - 0.35) - 0.14);
          var northGround1 = inStairMouth
            ? (ry1 - 0.24)
            : Math.min(ry1 - 0.14, computeTerrainElevation(rx1, rp1.rampNorthZ - 0.35) - 0.14);
          mb.addQuad(
            [rx1, northGround1, rp1.rampNorthZ],
            [rx0, northGround0, rp0.rampNorthZ],
            [rx0, ry0 + (inStairMouth ? 0.0 : 0.06), rp0.rampNorthZ],
            [rx1, ry1 + (inStairMouth ? 0.0 : 0.06), rp1.rampNorthZ],
            cheekStoneCol, 0
          );
          if (!inStairMouth) {
            mb.addLine([rx0, ry0 + 0.02, rp0.rampNorthZ - 0.01], [rx1, ry1 + 0.02, rp1.rampNorthZ - 0.01], cheekMortarLine);
          }
        }
        // South outer masonry edge along the western street flare section (X < 88.0, where the 0.30 m wall has ended!)
        if (rx0 < 88.0) {
          var southGround0 = Math.min(ry0 - 0.18, computeTerrainElevation(rx0, rp0.wallFrontZ + 0.4) - 0.15);
          var southGround1 = Math.min(ry1 - 0.18, computeTerrainElevation(rx1, rp1.wallFrontZ + 0.4) - 0.15);
          mb.addQuad(
            [rx0, southGround0, rp0.wallFrontZ],
            [rx1, southGround1, rp1.wallFrontZ],
            [rx1, ry1 + 0.06, rp1.wallFrontZ],
            [rx0, ry0 + 0.06, rp0.wallFrontZ],
            cheekStoneCol, 0
          );
        }
      }

      // Helper for 3D explicit-Y curb ribbons ([x, z, baseY]) along elevated ramp edges
      function addExplicitYCurbRibbon(pts3, halfW, riseH, skirtH, topCol, sideCol) {
        if (pts3.length < 2) return;
        var stC = [];
        for (var ic = 0; ic < pts3.length; ic++) {
          var pP = pts3[Math.max(0, ic - 1)], pC = pts3[ic], pN = pts3[Math.min(pts3.length - 1, ic + 1)];
          var dxA = pC[0] - pP[0], dzA = pC[1] - pP[1];
          var dxB = pN[0] - pC[0], dzB = pN[1] - pC[1];
          var lA = Math.hypot(dxA, dzA), lB = Math.hypot(dxB, dzB);
          var txC = (lA > 1e-5 ? dxA / lA : 0) + (lB > 1e-5 ? dxB / lB : 0);
          var tzC = (lA > 1e-5 ? dzA / lA : 0) + (lB > 1e-5 ? dzB / lB : 0);
          var tlC = Math.hypot(txC, tzC) || 1;
          txC /= tlC; tzC /= tlC;
          var nxC = -tzC * halfW, nzC = txC * halfW;
          var yTopC = pC[2] + riseH, yBotC = pC[2] - skirtH;
          stC.push({
            tL: [pC[0] - nxC, yTopC, pC[1] - nzC],
            tR: [pC[0] + nxC, yTopC, pC[1] + nzC],
            bL: [pC[0] - nxC, yBotC, pC[1] - nzC],
            bR: [pC[0] + nxC, yBotC, pC[1] + nzC]
          });
        }
        for (var jc = 0; jc < stC.length - 1; jc++) {
          var c0 = stC[jc], c1 = stC[jc + 1];
          mb.addQuad(c0.tL, c1.tL, c1.tR, c0.tR, topCol, 0, [0, 1, 0]);
          mb.addQuad(c0.bL, c1.bL, c1.tL, c0.tL, sideCol, 0);
          mb.addQuad(c1.bR, c0.bR, c0.tR, c1.tR, sideCol, 0);
        }
      }

      // c) Continuous Welded White Concrete Curb Ribbons along West S-Curve, Expanded East Diagonal Border -> Divisa Jair, AND Rising Stone Ramp!
      var eastFullCurbPts = eastUpperThroat.slice();
      for (var egClose = 1; egClose <= 6; egClose++) {
        eastFullCurbPts.push([lerp(111.85, 112.10, egClose / 6), lerp(39.73, 47.00, egClose / 6)]);
      }
      // West S-Curve courtyard curb runs continuously down to meet the Stone Car Ramp curb at (94.14, 39.23) dividing grass from stone & stairs!
      var westCourtyardCurbPts = [];
      for (var wcp = 0; wcp < westFullBezierPts.length; wcp++) {
        if (westFullBezierPts[wcp][1] <= 39.25) {
          westCourtyardCurbPts.push(westFullBezierPts[wcp]);
        }
      }
      westCourtyardCurbPts.push([evalXAtMonotonicZ(westFullBezierPts, 39.23), 39.23]);
      addSmoothMiteredCurbRibbon(westCourtyardCurbPts, false, 0.068, 0.108, 0.10, curbWhite, curbSide);
      addSmoothMiteredCurbRibbon(eastFullCurbPts, false, 0.065, 0.105, 0.12, curbWhite, curbSide);

      // Replace the straight white ramp-north continuation across the garage with rustic dry-stone taipa (matching Image 1!)
      stone.addRampNorthTaipa(mb, computeRetainingWallRampProfile, computeTerrainElevation, stairTopEastX, 100.50);
      addExplicitYCurbRibbon(rampNorthCurbWestPts, 0.072, 0.085, 0.08, curbWhite, curbSide);
      addExplicitYCurbRibbon(rampSouthToePts, 0.058, 0.055, 0.06, curbWhite, curbSide);

      if (mb.catalog) mb.catalog.begin('bamboo-organ');
      // c2) Bamboo Organ Planters, Horizontal Giant-Bamboo Border Log, Carved River-Stone Sphere on Cedar Stump & Stacked River-Pebble Cairns
      //     Nestled in the CARVED RIGHT-HAND EMBANKMENT ('talude escavado' on the right/west side of Caminho da Escada, X = 94.08 -> 91.84, Z = 36.85 -> 38.25),
      //     closer to the 9 Portuguese Cedars (cedro-portugues-2021) — calibrated 1:1 from IMG_0561.HEIC, atelie-orgao-bambu-cairns-rio.jpg & construcao-muro-pedra-orgao-bambu.jpg!
      var organBambooGold = [0.77, 0.57, 0.30, 1.0];
      var organBambooWarm = [0.71, 0.51, 0.26, 1.0];
      var organNodeRing = [0.58, 0.40, 0.19, 1.0];
      var weatheredLogBamboo = [0.76, 0.72, 0.58, 1.0];
      var organLeafGreen = [0.17, 0.50, 0.22, 1.0];
      var organPansyCols = [
        [0.54, 0.22, 0.70, 1.0],
        [0.96, 0.80, 0.14, 1.0],
        [0.93, 0.93, 0.96, 1.0],
        [0.86, 0.24, 0.38, 1.0]
      ];
      // Horizontal ~2.25 m giant-bamboo retaining log lying flat along the front lip of the carved grass bench (IMG_0561.HEIC & construcao-muro-pedra-orgao-bambu.jpg!)
      var weatheredLogCol = [0.85, 0.78, 0.58, 1.0];
      var weatheredNodeCol = [0.64, 0.55, 0.37, 1.0];
      var hLogSegs = 5;
      for (var hSg = 0; hSg < hLogSegs; hSg++) {
        var uH0 = hSg / hLogSegs, uH1 = (hSg + 1) / hLogSegs;
        var hx0 = lerp(94.12, 91.86, uH0), hz0 = lerp(37.12, 36.82, uH0);
        var hx1 = lerp(94.12, 91.86, uH1), hz1 = lerp(37.12, 36.82, uH1);
        var hy0 = computeTerrainElevation(hx0, hz0) + 0.072;
        var hy1 = computeTerrainElevation(hx1, hz1) + 0.072;
        mb.addBranch([hx0, hy0, hz0], [hx1, hy1, hz1], 0.068, 0.068, 8, weatheredLogCol);
        if (hSg > 0) {
          mb.addBranch([hx0 + 0.014, hy0, hz0 + 0.002], [hx0 - 0.014, hy0, hz0 - 0.002], 0.075, 0.075, 8, weatheredNodeCol);
        }
      }

      // Low dry-stone ledge & smooth rounded grey/tan river cobbles cradling the base of the bamboo organ pipes
      for (var rCob = 0; rCob < 15; rCob++) {
        var uCob = rCob / 14;
        var cobX = lerp(94.06, 91.78, uCob) + ((rCob % 2 === 0) ? 0.03 : -0.03);
        var cobZ = lerp(37.28, 36.96, uCob) + ((rCob % 3 === 0) ? -0.04 : 0.03);
        var cobY = computeTerrainElevation(cobX, cobZ) + 0.035;
        var cobCol = (rCob % 2 === 0) ? [0.54, 0.53, 0.50, 1.0] : [0.64, 0.62, 0.58, 1.0];
        mb.addLowPolySphere(cobX, cobY, cobZ, 0.085, 0.042, 0.072, 3, 6, cobCol, 0);
      }

      // 10 Stepped Vertical Giant-Bamboo Culms ascending from LEFT (stair side, X=94.04) to RIGHT (toward Portuguese Cedars, X=92.38):
      // [outer rosemary culm 0.46m, then 8 ascending organ pipes 0.20 -> 0.96m, then right flank pipe 0.34m next to stone sphere!]
      var organHeights = [0.46, 0.20, 0.25, 0.31, 0.37, 0.44, 0.54, 0.68, 0.96, 0.34];
      for (var ob = 0; ob < organHeights.length; ob++) {
        var uOb = ob / (organHeights.length - 1);
        var obX = lerp(94.04, 92.38, uOb);
        var obZ = lerp(37.42, 37.18, uOb);
        var obBaseY = computeTerrainElevation(obX, obZ) - 0.02;
        var obH = organHeights[ob];
        var obR = (ob === 8) ? 0.098 : ((ob >= 6 || ob === 0) ? 0.088 : 0.078);
        var culmCol = (ob % 2 === 0) ? organBambooGold : organBambooWarm;
        mb.addCylinder(obX, obBaseY, obZ, obR, obR * 0.96, obH, 8, culmCol, 0);
        // Authentic raised bamboo culm node rings every ~0.27 m
        for (var nRingY = 0.24; nRingY < obH - 0.05; nRingY += 0.27) {
          mb.addCylinder(obX, obBaseY + nRingY, obZ, obR + 0.007, obR + 0.007, 0.020, 8, organNodeRing, 0);
        }
        // Carved tribal mask relief lines on the tall front-right bamboo culm (visible in IMG_0561.HEIC!)
        if (ob === 8) {
          var maskZ = obZ - obR - 0.004;
          mb.addLine([obX - 0.036, obBaseY + 0.34, maskZ], [obX - 0.012, obBaseY + 0.34, maskZ], ink);
          mb.addLine([obX + 0.012, obBaseY + 0.34, maskZ], [obX + 0.036, obBaseY + 0.34, maskZ], ink);
          mb.addLine([obX, obBaseY + 0.34, maskZ], [obX, obBaseY + 0.23, maskZ], ink);
          mb.addLine([obX - 0.026, obBaseY + 0.18, maskZ], [obX + 0.026, obBaseY + 0.18, maskZ], ink);
        }
        // Dark soil rim + low-poly green foliage cushion + delicate pansy/viola blossoms (no oversized floating gems!)
        mb.addCylinder(obX, obBaseY + obH - 0.01, obZ, obR * 0.84, obR * 0.84, 0.016, 7, [0.22, 0.15, 0.10, 1.0], 0);
        mb.addLowPolySphere(obX, obBaseY + obH + 0.032, obZ, obR * 0.92, 0.042, obR * 0.92, 3, 6, organLeafGreen, 0);
        var pCol = organPansyCols[ob % organPansyCols.length];
        mb.addLowPolySphere(obX - 0.022, obBaseY + obH + 0.062, obZ - 0.015, 0.032, 0.024, 0.032, 3, 5, pCol, 0);
        mb.addLowPolySphere(obX + 0.024, obBaseY + obH + 0.058, obZ + 0.014, 0.028, 0.022, 0.028, 3, 5, organPansyCols[(ob + 1) % organPansyCols.length], 0);
      }

      // Carved Round Grey River-Stone Sphere resting on Vertical Cedar Log Pedestal immediately right of the organ (closer to Cedros-Portugueses!)
      var sphX = 92.12, sphZ = 37.14;
      var sphBaseY = computeTerrainElevation(sphX, sphZ) - 0.02;
      mb.addCylinder(sphX, sphBaseY, sphZ, 0.128, 0.122, 0.26, 8, [0.65, 0.45, 0.25, 1.0], 0);
      mb.addLowPolySphere(sphX, sphBaseY + 0.375, sphZ, 0.135, 0.132, 0.135, 5, 9, [0.56, 0.55, 0.52, 1.0], 0);

      // Balanced 6-Pebble River Cairn Totem right of the stone sphere (X=91.80, Z=37.08) + Mini 3-Pebble Front Cairn (X=93.04, Z=37.14)
      var cairnX = 91.80, cairnZ = 37.08;
      var cairnBaseY = computeTerrainElevation(cairnX, cairnZ) + 0.01;
      mb.addLowPolySphere(cairnX, cairnBaseY + 0.03, cairnZ, 0.18, 0.052, 0.14, 4, 7, [0.50, 0.49, 0.47, 1.0], 0);
      for (var crn = 0; crn < 6; crn++) {
        var crR = lerp(0.125, 0.048, crn / 5);
        var crTone = (crn % 2 === 0) ? [0.54, 0.53, 0.50, 1.0] : [0.64, 0.62, 0.58, 1.0];
        mb.addLowPolySphere(cairnX, cairnBaseY + 0.085 + crn * 0.058, cairnZ, crR, 0.032, crR * 0.88, 4, 7, crTone, 0);
      }
      var miniCairnY = computeTerrainElevation(93.04, 37.14) + 0.02;
      for (var mcr = 0; mcr < 3; mcr++) {
        var mcrR = lerp(0.085, 0.042, mcr / 2);
        mb.addLowPolySphere(93.04, miniCairnY + mcr * 0.046, 37.14, mcrR, 0.026, mcrR * 0.86, 3, 6, [0.58, 0.57, 0.54, 1.0], 0);
      }

      if (mb.catalog) mb.catalog.end('bamboo-organ');
      // Natural Sandstone & Basalt Boulders set BEHIND the Bamboo Organ & Stone Sphere on the upper carved bank (ZERO overlap with bamboo pipes!)
      var organBankBoulders = [
        [93.82, 38.06, 0.34, 0.22, 0.25],
        [93.05, 37.96, 0.38, 0.25, 0.26],
        [92.22, 37.84, 0.44, 0.28, 0.28],
        [91.42, 37.68, 0.36, 0.23, 0.25]
      ];
      for (var obB = 0; obB < organBankBoulders.length; obB++) {
        var bd = organBankBoulders[obB];
        var bdY = computeTerrainElevation(bd[0], bd[1]) + bd[3] * 0.45;
        mb.addLowPolySphere(bd[0], bdY, bd[1], bd[2], bd[3], bd[4], 4, 6, (obB % 2 === 0) ? [0.58, 0.41, 0.23, 1.0] : [0.48, 0.34, 0.20, 1.0], 0);
      }

      // d) UHD Drone + LiDAR-Calibrated Fuller Organic Flower & Rockery Island ('Ilha/Escada')
      var kidneyBezierChain = sampleCubicBezierChain(FRONT_COURTYARD_CURVES.islandBorder, 6);
      kidneyBezierChain.pop();
      var islCx = 97.90, islCz = 37.10;
      var islCy = computeTerrainElevation(islCx, islCz) + 0.24;
      for (var ki = 0; ki < kidneyBezierChain.length; ki++) {
        var k0 = kidneyBezierChain[ki];
        var k1 = kidneyBezierChain[(ki + 1) % kidneyBezierChain.length];
        var km0 = [lerp(islCx, k0[0], 0.52), lerp(islCz, k0[1], 0.52)];
        var km1 = [lerp(islCx, k1[0], 0.52), lerp(islCz, k1[1], 0.52)];
        var yK0 = computeTerrainElevation(k0[0], k0[1]) + 0.185;
        var yK1 = computeTerrainElevation(k1[0], k1[1]) + 0.185;
        var yKm0 = computeTerrainElevation(km0[0], km0[1]) + 0.22;
        var yKm1 = computeTerrainElevation(km1[0], km1[1]) + 0.22;
        mb.addTri([islCx, islCy, islCz], [km1[0], yKm1, km1[1]], [km0[0], yKm0, km0[1]], [0.24, 0.49, 0.21, 1.0], 24, [0, 1, 0]);
        mb.addQuad([km0[0], yKm0, km0[1]], [km1[0], yKm1, km1[1]], [k1[0], yK1, k1[1]], [k0[0], yK0, k0[1]], [0.22, 0.45, 0.20, 1.0], 24, [0, 1, 0]);
      }
      // Natural grass/soil edge skirt around the Jenipapo island (no white border — garage area has no path borders!)
      var islandEdgeCol = [0.22, 0.34, 0.16, 1.0];
      for (var ks = 0; ks < kidneyBezierChain.length; ks++) {
        var sk0 = kidneyBezierChain[ks];
        var sk1 = kidneyBezierChain[(ks + 1) % kidneyBezierChain.length];
        var syTop0 = computeTerrainElevation(sk0[0], sk0[1]) + 0.185;
        var syTop1 = computeTerrainElevation(sk1[0], sk1[1]) + 0.185;
        var syBot0 = computeTerrainElevation(sk0[0], sk0[1]) - 0.04;
        var syBot1 = computeTerrainElevation(sk1[0], sk1[1]) - 0.04;
        mb.addQuad(
          [sk0[0], syBot0, sk0[1]],
          [sk1[0], syBot1, sk1[1]],
          [sk1[0], syTop1, sk1[1]],
          [sk0[0], syTop0, sk0[1]],
          islandEdgeCol, 0
        );
      }
      // Sculpted interior rockery boulders & ornamental bromeliad/flower cushions inside the Expanded Island (15_island_and_cedros_from_garage.jpg!)
      var islAccents = [
        [96.95, 35.15, 0.34, [0.88, 0.24, 0.34, 1.0]],
        [98.55, 35.75, 0.36, [0.96, 0.76, 0.16, 1.0]],
        [99.15, 37.35, 0.38, [0.22, 0.62, 0.30, 1.0]],
        [97.35, 38.65, 0.34, [0.68, 0.28, 0.76, 1.0]]
      ];
      for (var ia = 0; ia < islAccents.length; ia++) {
        var acc = islAccents[ia];
        var ayAcc = computeTerrainElevation(acc[0], acc[1]) + 0.24;
        mb.addLowPolySphere(acc[0], ayAcc + 0.10, acc[1], acc[2], 0.22, acc[2], 3, 6, [0.14, 0.48, 0.22, 1.0], 0);
        mb.addJewel(acc[0], ayAcc + 0.32, acc[1], 0.085, 0.9, acc[3], 0);
      }

      // e) 9 Curved Split-Sandstone Steps ('Caminho da Escada') climbing smoothly from the Front Courtyard (5.84 m at Z=35.76)
      //    ALL THE WAY UP to meet the Rising Stone Car Ramp FLUSH at rampNorthZ (7.43 m at X=94.14, Z=39.225 .. 7.09 m at X=95.82, Z=39.640),
      //    flanked by dry-stacked red-ochre sandstone cheeks matching IMG_0561.HEIC!
      var stairEastRail = [
        [96.07, 35.76],
        [96.17, 36.18],
        [96.21, 36.61],
        [96.22, 37.03],
        [96.17, 37.46],
        [96.07, 37.88],
        [95.96, 38.31],
        [95.81, 38.73],
        [95.66, 39.16],
        [stairTopEastX, rpStairE.rampNorthZ]
      ];
      var stairCount = stairEastRail.length - 1; // 9 treads
      var stairWestRail = [];
      for (var swi = 0; swi <= stairCount; swi++) {
        if (swi === stairCount) {
          stairWestRail.push([stairTopWestX, rpStairW.rampNorthZ]);
        } else {
          var zwS = lerp(35.76, rpStairW.rampNorthZ, swi / stairCount);
          stairWestRail.push([evalXAtMonotonicZ(westFullBezierPts, zwS), zwS]);
        }
      }
      var stairTreadPalette = [
        [0.54, 0.39, 0.29, 1.0],
        [0.48, 0.36, 0.28, 1.0],
        [0.57, 0.42, 0.31, 1.0],
        [0.45, 0.38, 0.35, 1.0]
      ];
      var stairRiserStone = [0.43, 0.28, 0.19, 1.0];
      var stairCheekA = [0.53, 0.34, 0.21, 1.0];
      var stairCheekB = [0.46, 0.29, 0.18, 1.0];
      var yStairStartW = computeTerrainElevation(stairWestRail[0][0], 35.62) + paveLift;
      var yStairStartE = computeTerrainElevation(stairEastRail[0][0], 35.62) + paveLift;
      var yStairEndW = rpStairW.rampY + paveLift;
      var yStairEndE = rpStairE.rampY + paveLift;

      for (var ist = 0; ist < stairCount; ist++) {
        var uSt0 = ist / stairCount, uSt1 = (ist + 1) / stairCount;
        var wF = stairWestRail[ist], wB = stairWestRail[ist + 1];
        var eF = stairEastRail[ist], eB = stairEastRail[ist + 1];
        var yPrevW = (ist === 0) ? (yStairStartW - 0.04) : lerp(yStairStartW, yStairEndW, uSt0);
        var yPrevE = (ist === 0) ? (yStairStartE - 0.04) : lerp(yStairStartE, yStairEndE, uSt0);
        var yTopW = lerp(yStairStartW, yStairEndW, uSt1);
        var yTopE = lerp(yStairStartE, yStairEndE, uSt1);

        // Grounded sandstone step riser
        mb.addQuad(
          [wF[0], yPrevW - 0.04, wF[1]],
          [eF[0], yPrevE - 0.04, eF[1]],
          [eF[0], yTopE, eF[1]],
          [wF[0], yTopW, wF[1]],
          stairRiserStone, 0
        );
        mb.addLine([wF[0], yTopW + 0.004, wF[1]], [eF[0], yTopE + 0.004, eF[1]], cheekMortarLine);

        // Two split-sandstone tread slabs across each curved step
        var mFx = (wF[0] + eF[0]) * 0.5, mFz = (wF[1] + eF[1]) * 0.5, mFy = (yTopW + yTopE) * 0.5;
        var mBx = (wB[0] + eB[0]) * 0.5, mBz = (wB[1] + eB[1]) * 0.5, mBy = (yTopW + yTopE) * 0.5;
        var treadColL = stairTreadPalette[ist % stairTreadPalette.length];
        var treadColR = stairTreadPalette[(ist + 2) % stairTreadPalette.length];
        mb.addQuad([wF[0], yTopW, wF[1]], [mFx, mFy, mFz], [mBx, mBy, mBz], [wB[0], yTopW, wB[1]], treadColL, 0, [0, 1, 0]);
        mb.addQuad([mFx, mFy, mFz], [eF[0], yTopE, eF[1]], [eB[0], yTopE, eB[1]], [mBx, mBy, mBz], treadColR, 0, [0, 1, 0]);
        mb.addLine([mFx, mFy + 0.004, mFz], [mBx, mBy + 0.004, mBz], stoneJointInk);

        // Dry-stacked red-ochre sandstone cheek blocks flanking both Right (West) and Left (East / Ilha) edges of the stairs (IMG_0561.HEIC!)
        var chkCol = (ist % 2 === 0) ? stairCheekA : stairCheekB;
        var wOutF = [wF[0] - 0.24, wF[1] - 0.03], wOutB = [wB[0] - 0.24, wB[1] - 0.03];
        var yGroundW = Math.min(yPrevW - 0.16, computeTerrainElevation(wOutF[0], wOutF[1]) - 0.14);
        var yCheekTopW = yTopW + 0.08 + (ist % 2) * 0.025;
        mb.addQuad([wF[0], yCheekTopW, wF[1]], [wB[0], yCheekTopW, wB[1]], [wOutB[0], yCheekTopW, wOutB[1]], [wOutF[0], yCheekTopW, wOutF[1]], chkCol, 0, [0, 1, 0]);
        mb.addQuad([wF[0], yGroundW, wF[1]], [wB[0], yGroundW, wB[1]], [wB[0], yCheekTopW, wB[1]], [wF[0], yCheekTopW, wF[1]], stairRiserStone, 0);
        mb.addQuad([wOutB[0], yGroundW, wOutB[1]], [wOutF[0], yGroundW, wOutF[1]], [wOutF[0], yCheekTopW, wOutF[1]], [wOutB[0], yCheekTopW, wOutB[1]], chkCol, 0);
        mb.addQuad([wOutF[0], yGroundW, wOutF[1]], [wF[0], yGroundW, wF[1]], [wF[0], yCheekTopW, wF[1]], [wOutF[0], yCheekTopW, wOutF[1]], stairRiserStone, 0);

        var eOutF = [eF[0] + 0.24, eF[1] + 0.02], eOutB = [eB[0] + 0.24, eB[1] + 0.02];
        var yGroundE = Math.min(yPrevE - 0.16, computeTerrainElevation(eOutF[0], eOutF[1]) - 0.12);
        var yCheekTopE = yTopE + 0.10 + ((ist + 1) % 2) * 0.03;
        mb.addQuad([eOutF[0], yCheekTopE, eOutF[1]], [eOutB[0], yCheekTopE, eOutB[1]], [eB[0], yCheekTopE, eB[1]], [eF[0], yCheekTopE, eF[1]], chkCol, 0, [0, 1, 0]);
        mb.addQuad([eB[0], yGroundE, eB[1]], [eF[0], yGroundE, eF[1]], [eF[0], yCheekTopE, eF[1]], [eB[0], yCheekTopE, eB[1]], stairRiserStone, 0);
        mb.addQuad([eOutF[0], yGroundE, eOutF[1]], [eOutB[0], yGroundE, eOutB[1]], [eOutB[0], yCheekTopE, eOutB[1]], [eOutF[0], yCheekTopE, eOutF[1]], chkCol, 0);
        mb.addQuad([eF[0], yGroundE, eF[1]], [eOutF[0], yGroundE, eOutF[1]], [eOutF[0], yCheekTopE, eOutF[1]], [eF[0], yCheekTopE, eF[1]], stairRiserStone, 0);
      }

      if (mb.catalog) mb.catalog.begin('doghouse');
      // Maya's Scanned Cedar Doghouse w/ Light-Blue Pitched Zinc Roof, Dark Arched Doorway & White Ceramic Water Bowl
      // Positioned 1.20m from garage-main-post-west (101.79, 33.23) behind the heliconias (z=30.1..30.5), aligned with front facade!
      var dogCx = 100.75, dogCz = 32.60, dogYaw = 0.08;
      var dogY = computeTerrainElevation(dogCx, dogCz);
      mb.addBox(dogCx, dogY - 0.08, dogCz, 0.92, 0.74, 1.12, dogYaw, [0.74, 0.45, 0.19, 1.0], 0, ink);
      var dogDoorX = dogCx - Math.sin(dogYaw) * 0.57, dogDoorZ = dogCz + Math.cos(dogYaw) * 0.57;
      mb.addBox(dogDoorX, dogY + 0.04, dogDoorZ, 0.36, 0.48, 0.05, dogYaw, [0.15, 0.11, 0.09, 1.0], 0);
      addAlignedPitchedRoof(dogCx, dogY + 0.66, dogCz, 1.10, 1.28, 0.32, dogYaw, [0.46, 0.68, 0.78, 1.0]);
      var bowlX = dogCx - Math.sin(dogYaw) * 0.88 - Math.cos(dogYaw) * 0.34;
      var bowlZ = dogCz + Math.cos(dogYaw) * 0.88 - Math.sin(dogYaw) * 0.34;
      var bowlY = computeTerrainElevation(bowlX, bowlZ);
      mb.addCylinder(bowlX, bowlY, bowlZ, 0.13, 0.15, 0.09, 8, [0.93, 0.94, 0.92, 1.0], 0);
      mb.addCylinder(bowlX, bowlY + 0.075, bowlZ, 0.11, 0.11, 0.02, 8, [0.24, 0.62, 0.82, 0.88], 0);
      if (mb.catalog) mb.catalog.end('doghouse');
      // Weathered Timber Garden Storage Chest beside West Ramp (86.4, 26.8)
      var westChestY = computeTerrainElevation(86.4, 26.8);
      mb.addBox(86.4, westChestY - 0.06, 26.8, 0.92, 0.54, 0.56, 0.08, [0.58, 0.40, 0.23, 1.0], 0, woodDark);

      // House Surroundings (house_surrounding_14_23_40): Stepped NE Sandstone Garden Transition Steps between North Subsolo Patio & Geodesic Dome + East Drain Stone Bridge!
      for (var npSt = 0; npSt < 3; npSt++) {
        var nsPt = hPt(3.55 + npSt * 0.52, 0, -6.95 + npSt * 0.22);
        var nsGy = computeTerrainElevation(nsPt[0], nsPt[2]);
        mb.addBox(nsPt[0], nsGy - 0.06, nsPt[2], 0.50, 0.16, 1.05, houseYaw + 0.12, [0.64, 0.56, 0.46, 1.0], 0, curbWhite);
      }
      var patioFernPt = hPt(-2.85, 0, -7.25);
      var pfGy = computeTerrainElevation(patioFernPt[0], patioFernPt[2]);
      mb.addCylinder(patioFernPt[0], pfGy, patioFernPt[2], 0.16, 0.21, 0.28, 7, [0.68, 0.36, 0.20, 1.0], 0);
      nature.addSprays(mb, 'broad', [patioFernPt[0], pfGy + 0.36, patioFernPt[2]], [0.28, 0.22, 0.28], 0.4, 0.22, 0, 0.10);
      var eastBridgePt = hPt(3.48, 0, 0.32);
      mb.addBox(eastBridgePt[0], computeTerrainElevation(eastBridgePt[0], eastBridgePt[2]) - 0.04, eastBridgePt[2], 0.62, 0.14, 0.84, houseYaw, [0.58, 0.54, 0.49, 1.0], 0, curbWhite);

      // T-Crossbar Concrete Utility Poles along the South-East Municipal Road (Video u0 t=0,7 & Video u1 t=4!)
      var roadPoles = [[73.8, 30.8], [101.6, 45.2]];
      for (var rpl = 0; rpl < roadPoles.length; rpl++) {
        var rpxP = roadPoles[rpl][0], rpzP = roadPoles[rpl][1];
        var rpyP = computeTerrainElevation(rpxP, rpzP);
        mb.addCylinder(rpxP, rpyP - 0.2, rpzP, 0.13, 0.09, 6.2, 6, [0.62, 0.63, 0.61, 1.0], 0);
        mb.addBox(rpxP, rpyP + 5.75, rpzP, 1.45, 0.10, 0.10, 0.42, [0.54, 0.56, 0.55, 1.0], 0);
      }

      // Sansevieria (Espada-de-São-Jorge) Raised Mortared-Stone Planter Bed along the East wall of the 6x6m Cabin (IMG_6704.MOV t=0.0..3.0s & uploaded_media_0!)
      for (var svSeg = 0; svSeg < 6; svSeg++) {
        var svZMid = 1.05 + svSeg * 0.90;
        var svBoxPos = hPt(3.46, 0, svZMid);
        var svBoxGy = computeTerrainElevation(svBoxPos[0], svBoxPos[2]);
        mb.addBox(svBoxPos[0], svBoxGy - 0.14, svBoxPos[2], 0.44, 0.42, 0.94, houseYaw, [0.46, 0.42, 0.39, 1.0], 0, curbWhite);
        mb.addBox(svBoxPos[0], svBoxGy + 0.25, svBoxPos[2], 0.32, 0.05, 0.86, houseYaw, [0.22, 0.15, 0.10, 1.0], 0);
      }
      for (var sv = 0; sv < 22; sv++) {
        var svLocalZ = 0.78 + sv * 0.25;
        var svWorld = hPt(3.45 + ((sv % 3) - 1) * 0.08, 0, svLocalZ);
        var svGroundY = computeTerrainElevation(svWorld[0], svWorld[2]) + 0.28;
        var bladeCol = (sv % 2 === 0) ? [0.16, 0.50, 0.22, 1.0] : [0.26, 0.60, 0.25, 1.0];
        mb.addCylinder(svWorld[0], svGroundY, svWorld[2], 0.085, 0.015, 0.56 + (sv % 4) * 0.11, 4, bladeCol, 0);
      }
      // SE Corner Outdoor Standpipe Faucet & Glass Demijohn (removed phantom blue rainwater barrel per 2026-12-23 review!)
      var tapPos = hPt(3.26, 0.0, 5.85), bottlePos = hPt(3.38, 0.0, 6.26);
      var tapGy = computeTerrainElevation(tapPos[0], tapPos[2]);
      mb.addCylinder(tapPos[0], tapGy, tapPos[2], 0.025, 0.025, 0.62, 5, [0.22, 0.24, 0.28, 1.0], 0);
      mb.addLowPolySphere(bottlePos[0], tapGy + 0.22, bottlePos[2], 0.16, 0.22, 0.16, 4, 7, [0.76, 0.88, 0.92, 0.68], 0);
      mb.addCylinder(bottlePos[0], tapGy + 0.40, bottlePos[2], 0.045, 0.04, 0.12, 6, [0.80, 0.90, 0.94, 0.75], 0);

      if (mb.catalog) mb.catalog.begin('main-house');
      // Stainless Steel Wood-Stove Chimney Flue emerging between the 10-panel & 3-panel arrays + Ridge-Peak Starlink Dish on Second Roof!
      var flueBaseY = ySouthRoofAt(1.84);
      var fluePt = hPt(1.84, flueBaseY, 0.84);
      mb.addCylinder(fluePt[0], fluePt[1], fluePt[2], 0.072, 0.072, 1.38, 7, [0.76, 0.80, 0.84, 1.0], 0);
      mb.addCylinder(fluePt[0], fluePt[1] + 1.38, fluePt[2], 0.12, 0.04, 0.06, 7, [0.68, 0.72, 0.76, 1.0], 0);
      var starlinkBase = hPt(0, yApexN, zRoofN1 - 0.14);
      mb.addCylinder(starlinkBase[0], starlinkBase[1], starlinkBase[2], 0.035, 0.035, 0.54, 5, [0.75, 0.78, 0.82, 1.0], 0);
      mb.addQuad(
        hPt(-0.22, yApexN + 0.50, zRoofN1 - 0.30), hPt(0.22, yApexN + 0.50, zRoofN1 - 0.30),
        hPt(0.22, yApexN + 0.66, zRoofN1 + 0.02),  hPt(-0.22, yApexN + 0.66, zRoofN1 + 0.02),
        whiteFrame, 0
      );

      // 13 Monocrystalline Solar Panels on East Roof Slopes (2x5 = 10 on 6x6m South Roof + 3 tucked cleanly below East Small-House Dormer on 6x7m North Roof!)
      var solarBlue = [0.10, 0.15, 0.26, 1.0];
      var solarFrame = [0.80, 0.86, 0.94, 0.86];
      for (var spR = 0; spR < 2; spR++) {
        var tLow = 0.08 + spR * 0.44, tHigh = tLow + 0.40;
        for (var spC = 0; spC < 5; spC++) {
          var zA = 0.98 + spC * 1.12, zB = zA + 1.02;
          var p00 = hPt(lerp(hwSRoof, 0, tLow) + 0.04,  lerp(yEaveS, yApexS, tLow) + 0.05,  zA);
          var p10 = hPt(lerp(hwSRoof, 0, tLow) + 0.04,  lerp(yEaveS, yApexS, tLow) + 0.05,  zB);
          var p11 = hPt(lerp(hwSRoof, 0, tHigh) + 0.04, lerp(yEaveS, yApexS, tHigh) + 0.05, zB);
          var p01 = hPt(lerp(hwSRoof, 0, tHigh) + 0.04, lerp(yEaveS, yApexS, tHigh) + 0.05, zA);
          mb.addQuad(p00, p10, p11, p01, solarBlue, 26);
          mb.addLine(p00, p10, solarFrame); mb.addLine(p10, p11, solarFrame);
          mb.addLine(p11, p01, solarFrame); mb.addLine(p01, p00, solarFrame);
        }
      }
      for (var spN = 0; spN < 3; spN++) {
        var znA = -4.25 + spN * 1.12, znB = znA + 1.00;
        var q00 = hPt(lerp(hwRoofN, 0, 0.04) + 0.04, lerp(yEaveN, yApexN, 0.04) + 0.05, znA);
        var q10 = hPt(lerp(hwRoofN, 0, 0.04) + 0.04, lerp(yEaveN, yApexN, 0.04) + 0.05, znB);
        var q11 = hPt(lerp(hwRoofN, 0, 0.25) + 0.04, lerp(yEaveN, yApexN, 0.25) + 0.05, znB);
        var q01 = hPt(lerp(hwRoofN, 0, 0.25) + 0.04, lerp(yEaveN, yApexN, 0.25) + 0.05, znA);
        mb.addQuad(q00, q10, q11, q01, solarBlue, 26);
        mb.addLine(q00, q10, solarFrame); mb.addLine(q10, q11, solarFrame);
        mb.addLine(q11, q01, solarFrame); mb.addLine(q01, q00, solarFrame);
      }

      // Translucent 3rd-Floor Tempered Glass Balcony Railing (fitted strictly inside Roof 2 slopes!)
      var railGlassCol = [0.64, 0.84, 0.94, 0.48];
      var zRail = -7.30;
      var xRailRect = Math.min(2.04, xNorthRoofAt(3.52) - 0.12);
      mb.addQuad(
        hPt(-xRailRect, 2.55, zRail), hPt(xRailRect, 2.55, zRail),
        hPt(xRailRect, 3.52, zRail),  hPt(-xRailRect, 3.52, zRail),
        railGlassCol, 0
      );
      // Triangular side corner glass panes fitting neatly into the A-Frame roof slopes
      mb.addTri(hPt(-hwLoft2, 2.55, zRail), hPt(-xRailRect - 0.02, 2.55, zRail), hPt(-xRailRect - 0.02, 3.50, zRail), railGlassCol, 0);
      mb.addTri(hPt(xRailRect + 0.02, 2.55, zRail),  hPt(hwLoft2, 2.55, zRail),  hPt(xRailRect + 0.02, 3.50, zRail),  railGlassCol, 0);
      mb.addLine(hPt(-xRailRect, 3.53, zRail - 0.01), hPt(xRailRect, 3.53, zRail - 0.01), whiteFrame);
      mb.addLine(hPt(-hwLoft2, 2.56, zRail - 0.01), hPt(hwLoft2, 2.56, zRail - 0.01), whiteFrame);
      for (var rp = -2; rp <= 2; rp++) {
        var rpx = rp * (xRailRect * 0.5);
        mb.addLine(hPt(rpx, 2.55, zRail - 0.01), hPt(rpx, 3.53, zRail - 0.01), whiteFrame);
      }
      // Lush Green Balcony Planter Trough ('Jardineira') along Floor 3 Glass Balcony Railing (s01_north_facade_near!)
      var balcBoxPos = hPt(0.0, 2.55, zRail + 0.12);
      mb.addBox(balcBoxPos[0], hY + 2.55, balcBoxPos[2], xRailRect * 1.88, 0.24, 0.22, houseYaw, [0.42, 0.27, 0.16, 1.0], 27, ink);
      for (var bpI = -4; bpI <= 4; bpI++) {
        var bpPt = hPt(bpI * 0.40, 2.86, zRail + 0.11);
        mb.addLowPolySphere(bpPt[0], bpPt[1], bpPt[2], 0.24, 0.16, 0.20, 3, 5, (bpI % 2 === 0) ? [0.22, 0.54, 0.21, 1.0] : [0.32, 0.62, 0.24, 1.0], 0);
      }

      if (mb.catalog) mb.catalog.end('main-house');
      // The photograph puts the brick pillar on the grass beside the fork.
      var pilY = computeTerrainElevation(100.42, 25.25);
      mb.addBox(100.42, pilY - 0.11, 25.25, 0.46, 0.93, 0.46, 0.12, terracottaBrick, 0, ink);
      mb.addCylinder(100.42, pilY + 0.82, 25.25, 0.38, 0.06, 0.22, 4, [0.72, 0.36, 0.18, 1.0], 0);
      // (Removed phantom vertical bamboo-organ-pipe planter row beside Maya per 2026-12-23 review)

      // --- B. Ø 6,0 m Geodesic Dome Greenhouse (cx=100.15, cz=18.85, r=3.0m) ---
      beginStruct('dome', 100.15, 18.85);
      //     Calibrated from IMG_6420.MOV (4K inside Dome) & uploaded_media_1:
      //     1) 40 cm (0.40 m) outer circular base wall built of horizontally stacked roof tiles
      //     2) 40 cm (0.40 m) internal elevated circular plant bed retained by an inner curved stacked-tile wall + wide terracotta mortar coping
      //     3) 7 concentric rings of radially laid terracotta bricks forming the mandala floor + central Capim-Limão tussock
      //     4) V3 wooden geodesic frame + raised pentagonal apex ventilation cupola + propped-open upper vent window
      var dCx = 100.15, dCz = 18.85, dR = 3.0;
      var dY = computeTerrainElevation(dCx, dCz);
      var domeStemH = 0.40; // Exact 40 cm stacked-tile base & internal elevated plant bed!
      mb.addGroundShadowDisc(dCx, dCz, 3.3, sun.dir);

      var domeSegCount = 28;
      var tileSlateCol = [0.58, 0.60, 0.59, 1.0];
      var tileTerraCol = [0.68, 0.41, 0.25, 1.0];
      var tileMortarCore = [0.46, 0.41, 0.37, 1.0];
      var innerCopingTerra = [0.80, 0.55, 0.37, 1.0];
      var bedSoilRich = [0.23, 0.15, 0.10, 1.0];

      // Helper: Seamless curved annular masonry band between angles a0 -> a1 (inner face, outer face & top cap with exact outward normals!)
      function addCurvedRingArc(rIn, rOut, y0, y1, a0, a1, col) {
        var c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        var cm = Math.cos((a0 + a1) * 0.5), sm = Math.sin((a0 + a1) * 0.5);
        var ib0 = [dCx + c0 * rIn, y0, dCz + s0 * rIn], ib1 = [dCx + c1 * rIn, y0, dCz + s1 * rIn];
        var it0 = [dCx + c0 * rIn, y1, dCz + s0 * rIn], it1 = [dCx + c1 * rIn, y1, dCz + s1 * rIn];
        var ob0 = [dCx + c0 * rOut, y0, dCz + s0 * rOut], ob1 = [dCx + c1 * rOut, y0, dCz + s1 * rOut];
        var ot0 = [dCx + c0 * rOut, y1, dCz + s0 * rOut], ot1 = [dCx + c1 * rOut, y1, dCz + s1 * rOut];
        // Outer cylindrical face (normal points radially outward +cm, +sm)
        mb.addQuad(ob0, ob1, ot1, ot0, col, 0, [cm, 0.08, sm]);
        // Inner cylindrical face (normal points radially inward toward center -cm, -sm)
        mb.addQuad(ib1, ib0, it0, it1, col, 0, [-cm, 0.08, -sm]);
        // Top horizontal annular face (normal points straight up +Y)
        mb.addQuad(it0, it1, ot1, ot0, col, 0, [0, 1, 0]);
      }

      // 1) Outer 40 cm (0.40 m) Circular Base Made of Horizontally Stacked Roof Tiles (interrupted at West portal segs 13 & 14)
      for (var dSeg = 0; dSeg < domeSegCount; dSeg++) {
        if (dSeg === 13 || dSeg === 14) continue; // West doorway opening (~0.90m clear)
        var oa0 = (dSeg / domeSegCount) * Math.PI * 2;
        var oa1 = ((dSeg + 1) / domeSegCount) * Math.PI * 2;
        addCurvedRingArc(dR - 0.16, dR + 0.02, dY - 0.04, dY + domeStemH, oa0, oa1, tileMortarCore);
        // 5 continuous horizontal protruding courses of stacked old roof tiles along the 40 cm outer base!
        for (var tc = 0; tc < 5; tc++) {
          var tcy = dY + 0.03 + tc * 0.072;
          var tCol = ((tc + dSeg) % 2 === 0) ? tileSlateCol : tileTerraCol;
          addCurvedRingArc(dR - 0.18, dR + 0.045, tcy, tcy + 0.036, oa0, oa1, tCol);
        }
        // Smooth mortared sill cap where the V3 wooden geodesic base struts bolt down
        addCurvedRingArc(dR - 0.19, dR + 0.05, dY + domeStemH - 0.025, dY + domeStemH + 0.008, oa0, oa1, [0.74, 0.71, 0.67, 1.0]);
      }

      // 2) Internal 40 cm (0.40 m) Elevated Circular Plant Space with Authentic 360° Trencadís Mosaic Wall
      //    (Extracted from dji_fly_20261222_194754_0039 first 12s full interior rotation!)
      var rInnerWall = 1.86;
      var rSoilIn = 1.94, rSoilOut = 2.85;
      var mosaicWhite = [0.98, 0.98, 0.96, 1.0];
      var mosaicWhiteWarm = [0.92, 0.92, 0.89, 1.0];
      var mosaicGrout = [0.56, 0.54, 0.50, 1.0];
      var copingPalette = {
        black: [0.14, 0.15, 0.18, 1.0],
        sky: [0.42, 0.72, 0.88, 1.0],
        white: [0.93, 0.93, 0.91, 1.0],
        grey: [0.68, 0.70, 0.72, 1.0],
        red: [0.80, 0.22, 0.22, 1.0]
      };
      // Authentic color-blocked top coping sequence CCW around the 28-seg ring (door gap at segs 13 & 14)
      // Calibrated directly to dji_fly_20261222_194754_0039 frames 01..12 (0° = East Pergolado, 180° = West door)
      var copingBandBySeg = [
        'sky', 'grey', 'black', 'white', 'red', 'red', 'black', 'black', 'grey', 'grey', 'sky', 'white', 'white',
        'white', 'white',
        'white', 'white', 'black', 'sky', 'white', 'black', 'red', 'red', 'white', 'black', 'black', 'black', 'sky'
      ];
      for (var iSeg = 0; iSeg < domeSegCount; iSeg++) {
        if (iSeg === 13 || iSeg === 14) continue; // Walk-in doorway gap from West vestibule onto the brick mandala!
        var ia0 = (iSeg / domeSegCount) * Math.PI * 2;
        var ia1 = ((iSeg + 1) / domeSegCount) * Math.PI * 2;
        var imAng = (ia0 + ia1) * 0.5;

        // White broken-tile (trencadís) curved 40 cm inner retaining wall facing the brick mandala
        addCurvedRingArc(rInnerWall - 0.06, rInnerWall + 0.08, dY + 0.02, dY + domeStemH - 0.015, ia0, ia1, mosaicWhite);
        // Subtle staggered trencadís tile facet relief courses so it reads as hand-laid mosaic even at 2.8 cm Ant scale
        for (var mtc = 0; mtc < 4; mtc++) {
          var mtcy = dY + 0.055 + mtc * 0.082;
          var mtCol = ((mtc + iSeg) % 2 === 0) ? mosaicWhite : mosaicWhiteWarm;
          var shardMid = ia0 + (ia1 - ia0) * (mtc % 2 === 0 ? 0.5 : 0.42);
          addCurvedRingArc(rInnerWall - 0.066, rInnerWall - 0.055, mtcy, mtcy + 0.066, ia0 + 0.012, shardMid - 0.01, mtCol);
          addCurvedRingArc(rInnerWall - 0.066, rInnerWall - 0.055, mtcy, mtcy + 0.066, shardMid + 0.01, ia1 - 0.012, mosaicWhiteWarm);
        }
        // Thin mortar grout shadow border separating white vertical wall from colorful top mosaic coping
        addCurvedRingArc(rInnerWall - 0.088, rInnerWall + 0.088, dY + domeStemH - 0.024, dY + domeStemH - 0.010, ia0, ia1, mosaicGrout);
        // Authentic color-blocked scalloped top coping rim (black / sky blue / white / grey / crimson red)
        var cColor = copingPalette[copingBandBySeg[iSeg]] || mosaicWhite;
        addCurvedRingArc(rInnerWall - 0.098, rInnerWall + 0.10, dY + domeStemH - 0.010, dY + domeStemH + 0.018, ia0, ia1, cColor);
        mb.addLine(
          [dCx + Math.cos(ia0) * (rInnerWall - 0.098), dY + domeStemH + 0.020, dCz + Math.sin(ia0) * (rInnerWall - 0.098)],
          [dCx + Math.cos(ia1) * (rInnerWall - 0.098), dY + domeStemH + 0.020, dCz + Math.sin(ia1) * (rInnerWall - 0.098)],
          mosaicGrout
        );

        // Continuous elevated dark-compost soil bed surface at y = +0.38 m between inner & outer 40 cm tile walls!
        var sIn0 = [dCx + Math.cos(ia0) * rSoilIn, dY + domeStemH - 0.02, dCz + Math.sin(ia0) * rSoilIn];
        var sIn1 = [dCx + Math.cos(ia1) * rSoilIn, dY + domeStemH - 0.02, dCz + Math.sin(ia1) * rSoilIn];
        var sOut1 = [dCx + Math.cos(ia1) * rSoilOut, dY + domeStemH - 0.02, dCz + Math.sin(ia1) * rSoilOut];
        var sOut0 = [dCx + Math.cos(ia0) * rSoilOut, dY + domeStemH - 0.02, dCz + Math.sin(ia0) * rSoilOut];
        mb.addQuad(sIn0, sIn1, sOut1, sOut0, bedSoilRich, 0, [0, 1, 0]);

        // Black drip-irrigation ring hoses curving along the elevated soil bed (IMG_6420.MOV #6..#18!)
        var h1A = [dCx + Math.cos(ia0) * 2.16, dY + domeStemH - 0.005, dCz + Math.sin(ia0) * 2.16];
        var h1B = [dCx + Math.cos(ia1) * 2.16, dY + domeStemH - 0.005, dCz + Math.sin(ia1) * 2.16];
        var h2A = [dCx + Math.cos(ia0) * 2.58, dY + domeStemH - 0.005, dCz + Math.sin(ia0) * 2.58];
        var h2B = [dCx + Math.cos(ia1) * 2.58, dY + domeStemH - 0.005, dCz + Math.sin(ia1) * 2.58];
        mb.addLine(h1A, h1B, [0.09, 0.10, 0.12, 0.92]);
        mb.addLine(h2A, h2B, [0.09, 0.10, 0.12, 0.92]);

        // Lush Multi-Species Greenhouse Crops on the 40 cm Elevated Bed (Broccoli, Lettuce, Kale/Couve & Chives — IMG_6420.MOV!):
        var bedSoilY = dY + domeStemH - 0.01;
        var cropInX = dCx + Math.cos(imAng) * 2.18, cropInZ = dCz + Math.sin(imAng) * 2.18;
        var cropOutX = dCx + Math.cos(imAng + 0.06) * 2.60, cropOutZ = dCz + Math.sin(imAng + 0.06) * 2.60;
        if (iSeg === 12 || iSeg === 15) {
          // Tall Collard / Kale (Couve-Manteiga) flanking the West doorway (IMG_6420.MOV #2, #3!)
          mb.addBranch([cropInX, bedSoilY, cropInZ], [cropInX, bedSoilY + 0.34, cropInZ], 0.03, 0.02, 4, [0.34, 0.56, 0.24, 1.0]);
          for (var kl = 0; kl < 5; kl++) {
            var kla = imAng + kl * 1.25;
            mb.addLeafCluster(cropInX + Math.cos(kla) * 0.15, bedSoilY + 0.28 + (kl % 2) * 0.07, cropInZ + Math.sin(kla) * 0.15, 0.18, 0.06, 0.12, kla, 0.25, [0.18, 0.54, 0.22, 1.0], [0.32, 0.68, 0.26, 1.0]);
          }
        } else if (iSeg % 3 === 0) {
          // Blue-Green Broccoli (Brócolis) with broad glaucous leaves & sunlit domed floret crown (IMG_6420.MOV #6..#24!)
          for (var bl = 0; bl < 4; bl++) {
            var bla = imAng + bl * 1.57 + 0.3;
            mb.addLeafCluster(cropInX + Math.cos(bla) * 0.15, bedSoilY + 0.12, cropInZ + Math.sin(bla) * 0.15, 0.16, 0.05, 0.11, bla, 0.28, [0.18, 0.46, 0.35, 1.0], [0.28, 0.58, 0.44, 1.0]);
          }
          mb.addLeafCluster(cropInX, bedSoilY + 0.20, cropInZ, 0.14, 0.09, 0.14, imAng, 0, [0.16, 0.42, 0.31, 1.0], [0.26, 0.56, 0.41, 1.0]);
        } else {
          // Crisp bright-green & bronze Lettuce / Herb rosettes along the inner rim (IMG_6420.MOV #3, #4!)
          var letBase = (iSeg % 5 === 0) ? [0.36, 0.24, 0.18, 1.0] : [0.26, 0.62, 0.22, 1.0];
          var letTip = (iSeg % 5 === 0) ? [0.52, 0.34, 0.24, 1.0] : [0.46, 0.78, 0.28, 1.0];
          mb.addLeafCluster(cropInX, bedSoilY + 0.11, cropInZ, 0.18, 0.09, 0.18, imAng, 0.1, letBase, letTip);
        }
        // Outer ring upright Chives / Scallions / Trellised Greens (IMG_6420.MOV #6..#17!)
        for (var chv = -1; chv <= 1; chv++) {
          var chx = cropOutX + Math.cos(imAng + chv * 0.7) * 0.08;
          var chz = cropOutZ + Math.sin(imAng + chv * 0.7) * 0.08;
          mb.addBranch([chx, bedSoilY, chz], [chx + Math.cos(imAng + chv) * 0.07, bedSoilY + 0.35 + (iSeg % 2) * 0.08, chz + Math.sin(imAng + chv) * 0.07], 0.016, 0.006, 3, [0.20, 0.58, 0.23, 1.0]);
        }
        if (iSeg % 4 === 1) {
          mb.addLine([cropOutX, bedSoilY + 0.1, cropOutZ], [dCx + Math.cos(imAng) * 2.45, dY + domeStemH + 1.65, dCz + Math.sin(imAng) * 2.45], [0.82, 0.78, 0.68, 0.55]);
        }
      }
      // Two White Trencadís Mosaic End-Return Cheek Walls closing the 40 cm elevated plant ring cleanly on both sides of the West doorway
      var doorAngles = [(13 / domeSegCount) * Math.PI * 2, (15 / domeSegCount) * Math.PI * 2];
      for (var dwSide = 0; dwSide < 2; dwSide++) {
        var dAng = doorAngles[dwSide];
        var retR = (rInnerWall + rSoilOut) * 0.5;
        mb.addBox(
          dCx + Math.cos(dAng) * retR, dY + 0.02, dCz + Math.sin(dAng) * retR,
          rSoilOut - rInnerWall + 0.08, domeStemH - 0.028, 0.14,
          dAng, mosaicWhite, 0
        );
        mb.addBox(
          dCx + Math.cos(dAng) * retR, dY + domeStemH - 0.010, dCz + Math.sin(dAng) * retR,
          rSoilOut - rInnerWall + 0.10, 0.026, 0.16,
          dAng, copingPalette.white, 0
        );
      }

      // Authentic 360° Broken-Tile (Trencadís) Mosaic Relief Motifs on the inner white retaining wall (r = rInnerWall - 0.072)
      // Mapped from dji_fly_20261222_194754_0039 frames 01..12 (East 0° -> North 270° -> West Door 180° -> South 90° -> East)
      (function buildDomeMosaicMotifs() {
        var mRBase = rInnerWall - 0.074;
        var mYCenter = dY + 0.195;
        var mCol = {
          red: [0.80, 0.20, 0.16, 1.0],
          orange: [0.90, 0.36, 0.14, 1.0],
          gold: [0.88, 0.72, 0.22, 1.0],
          green: [0.22, 0.42, 0.20, 1.0],
          greenLt: [0.34, 0.56, 0.26, 1.0],
          sky: [0.38, 0.68, 0.86, 1.0],
          black: [0.13, 0.14, 0.16, 1.0],
          russet: [0.52, 0.20, 0.16, 1.0],
          white: [0.96, 0.96, 0.94, 1.0]
        };
        function addMosaicTile(centerDeg, uM, vM, wM, hM, col, layerOff) {
          var rad = mRBase - (layerOff || 0);
          var a0 = (centerDeg * Math.PI / 180) + (uM - wM * 0.5) / rad;
          var a1 = (centerDeg * Math.PI / 180) + (uM + wM * 0.5) / rad;
          var am = (a0 + a1) * 0.5;
          var y0 = mYCenter + vM - hM * 0.5;
          var y1 = mYCenter + vM + hM * 0.5;
          var p0 = [dCx + Math.cos(a0) * rad, y0, dCz + Math.sin(a0) * rad];
          var p1 = [dCx + Math.cos(a1) * rad, y0, dCz + Math.sin(a1) * rad];
          var p2 = [dCx + Math.cos(a1) * rad, y1, dCz + Math.sin(a1) * rad];
          var p3 = [dCx + Math.cos(a0) * rad, y1, dCz + Math.sin(a0) * rad];
          mb.addQuad(p0, p1, p2, p3, col, 0, [-Math.cos(am), 0.06, -Math.sin(am)]);
        }
        function addMosaicDot(centerDeg, uM, vM, rM, col, layerOff) {
          addMosaicTile(centerDeg, uM, vM, rM * 1.9, rM * 1.9, col, layerOff);
        }

        // --- EAST (facing Pergolado deck, frame_01..03) ---
        // Green-and-red rooster (~332°)
        addMosaicTile(332, 0.00, 0.00, 0.14, 0.08, mCol.green, 0);
        addMosaicTile(332, -0.06, 0.04, 0.07, 0.06, mCol.greenLt, 0.002);
        addMosaicTile(332, -0.07, 0.09, 0.04, 0.05, mCol.red, 0.003); // comb
        addMosaicTile(332, 0.08, 0.06, 0.07, 0.09, mCol.red, 0.002);  // plume tail
        addMosaicTile(332, 0.01, 0.01, 0.05, 0.04, mCol.red, 0.003);  // wing spot
        addMosaicTile(332, -0.02, -0.07, 0.02, 0.07, mCol.black, 0);
        addMosaicTile(332, 0.03, -0.07, 0.02, 0.07, mCol.black, 0);

        // Red blooming flower (~350°)
        addMosaicDot(350, 0.00, 0.02, 0.055, mCol.red, 0);
        addMosaicTile(350, -0.05, 0.04, 0.04, 0.05, mCol.orange, 0.002);
        addMosaicTile(350, 0.05, 0.03, 0.04, 0.05, mCol.red, 0.002);
        addMosaicTile(350, 0.00, 0.02, 0.035, 0.035, mCol.gold, 0.004);
        addMosaicTile(350, 0.00, -0.06, 0.022, 0.07, mCol.green, 0);

        // Black origami bird / boat (~2°)
        addMosaicTile(2, 0.00, 0.01, 0.14, 0.04, mCol.black, 0);
        addMosaicTile(2, -0.04, 0.04, 0.05, 0.04, mCol.black, 0.001);
        addMosaicTile(2, 0.04, 0.04, 0.05, 0.04, mCol.black, 0.001);

        // Sky-blue gecko / leaping figure (~16°)
        addMosaicTile(16, -0.04, 0.02, 0.12, 0.04, mCol.sky, 0);
        addMosaicTile(16, -0.10, 0.04, 0.05, 0.05, mCol.sky, 0.002); // head
        addMosaicTile(16, 0.06, 0.04, 0.11, 0.035, mCol.sky, 0.001); // curved tail
        addMosaicTile(16, 0.09, -0.02, 0.04, 0.05, mCol.sky, 0.001);
        addMosaicTile(16, -0.06, -0.04, 0.03, 0.06, mCol.sky, 0);
        addMosaicTile(16, 0.02, -0.04, 0.03, 0.06, mCol.sky, 0);

        // Coiling green serpent (~34°)
        for (var sp = 0; sp < 8; sp++) {
          var sU = -0.14 + sp * 0.040;
          var sV = Math.sin(sp * 1.15) * 0.055;
          addMosaicTile(34, sU, sV, 0.052, 0.038, (sp % 2 === 0 ? mCol.green : mCol.greenLt), 0.001);
        }
        addMosaicTile(34, -0.17, 0.02, 0.04, 0.035, mCol.green, 0.003); // serpent head
        addMosaicTile(34, -0.19, 0.02, 0.02, 0.015, mCol.orange, 0.004); // tongue

        // --- NE -> NORTH (frame_04..08, real green kale bed above) ---
        // Golden flower / sun (~304°)
        addMosaicDot(304, 0.00, 0.01, 0.06, mCol.gold, 0);
        addMosaicTile(304, 0.00, 0.01, 0.04, 0.04, mCol.orange, 0.003);
        addMosaicTile(304, -0.06, 0.02, 0.04, 0.04, mCol.gold, 0.002);
        addMosaicTile(304, 0.06, 0.02, 0.04, 0.04, mCol.gold, 0.002);

        // Curling green vine sprig (~284°)
        for (var vn = 0; vn < 6; vn++) {
          addMosaicTile(284, -0.09 + vn * 0.036, Math.cos(vn * 1.0) * 0.045, 0.044, 0.028, mCol.green, 0);
        }

        // Blue-and-green little chicken with orange legs (~264°)
        addMosaicTile(264, 0.00, 0.01, 0.13, 0.075, mCol.sky, 0);
        addMosaicTile(264, -0.06, 0.06, 0.06, 0.06, mCol.black, 0.002); // head
        addMosaicTile(264, -0.09, 0.06, 0.03, 0.02, mCol.orange, 0.004); // beak
        addMosaicTile(264, 0.07, 0.05, 0.06, 0.05, mCol.green, 0.002);  // tail
        addMosaicTile(264, -0.02, -0.06, 0.025, 0.065, mCol.orange, 0.001); // leg L
        addMosaicTile(264, 0.03, -0.06, 0.025, 0.065, mCol.orange, 0.001);  // leg R

        // Red-and-black bird / rooster (~236°)
        addMosaicTile(236, 0.00, 0.00, 0.13, 0.075, mCol.russet, 0);
        addMosaicTile(236, -0.06, 0.04, 0.06, 0.06, mCol.orange, 0.002);
        addMosaicTile(236, 0.06, 0.03, 0.07, 0.06, mCol.black, 0.002);
        addMosaicTile(236, -0.02, -0.07, 0.022, 0.06, mCol.black, 0);
        addMosaicTile(236, 0.03, -0.07, 0.022, 0.06, mCol.black, 0);

        // Red blooming flower on curving dark vine (~210°, right of West door)
        for (var fv = 0; fv < 7; fv++) {
          addMosaicTile(210, -0.14 + fv * 0.045, Math.sin(fv * 0.85) * 0.05, 0.045, 0.024, mCol.black, 0);
        }
        addMosaicDot(210, -0.02, 0.03, 0.06, mCol.red, 0.002);
        addMosaicTile(210, -0.02, 0.03, 0.032, 0.032, mCol.gold, 0.004);

        // --- SW -> SOUTH (frame_10..12, purple cabbages on bed above) ---
        // Black 4-point star (~152°, left of West door)
        addMosaicTile(152, 0.00, 0.00, 0.11, 0.04, mCol.black, 0);
        addMosaicTile(152, 0.00, 0.00, 0.04, 0.11, mCol.black, 0.001);

        // Bright orange-red butterfly centerpiece (~136°)
        addMosaicTile(136, -0.07, 0.03, 0.10, 0.085, mCol.orange, 0);
        addMosaicTile(136, 0.07, 0.03, 0.10, 0.085, mCol.orange, 0);
        addMosaicTile(136, -0.055, -0.04, 0.075, 0.06, mCol.red, 0.001);
        addMosaicTile(136, 0.055, -0.04, 0.075, 0.06, mCol.red, 0.001);
        addMosaicTile(136, 0.00, 0.00, 0.032, 0.125, mCol.black, 0.004); // body

        // Black butterfly / bat (~116°)
        addMosaicTile(116, -0.065, 0.02, 0.09, 0.055, mCol.black, 0);
        addMosaicTile(116, 0.065, 0.02, 0.09, 0.055, mCol.black, 0);
        addMosaicTile(116, 0.00, 0.00, 0.035, 0.075, mCol.black, 0.002);

        // Green saguaro cactus (~94°)
        addMosaicTile(94, 0.00, 0.00, 0.065, 0.21, mCol.green, 0);
        addMosaicTile(94, -0.06, 0.02, 0.06, 0.035, mCol.greenLt, 0.001);
        addMosaicTile(94, -0.08, 0.06, 0.035, 0.07, mCol.greenLt, 0.002);
        addMosaicTile(94, 0.06, -0.01, 0.06, 0.035, mCol.green, 0.001);
        addMosaicTile(94, 0.08, 0.04, 0.035, 0.075, mCol.green, 0.002);

        // Little russet cat silhouette (~74°)
        addMosaicTile(74, 0.00, -0.035, 0.065, 0.10, mCol.russet, 0);
        addMosaicTile(74, 0.00, 0.045, 0.055, 0.055, mCol.russet, 0.002); // head
        addMosaicTile(74, -0.022, 0.082, 0.022, 0.028, mCol.russet, 0.002); // ear L
        addMosaicTile(74, 0.022, 0.082, 0.022, 0.028, mCol.russet, 0.002);  // ear R
        addMosaicTile(74, -0.048, -0.05, 0.04, 0.022, mCol.russet, 0.001);  // tail

        // Red-and-white spotted toadstool mushroom (cogumelo, ~54°)
        addMosaicTile(54, 0.00, -0.065, 0.068, 0.10, mCol.black, 0); // stem outline
        addMosaicTile(54, 0.00, -0.065, 0.038, 0.085, mCol.white, 0.002);
        addMosaicTile(54, 0.00, 0.035, 0.19, 0.075, mCol.red, 0.001); // wide cap
        addMosaicTile(54, 0.00, 0.085, 0.13, 0.048, mCol.red, 0.001);
        addMosaicDot(54, -0.055, 0.045, 0.016, mCol.white, 0.004);
        addMosaicDot(54, 0.015, 0.075, 0.017, mCol.white, 0.004);
        addMosaicDot(54, 0.058, 0.032, 0.015, mCol.white, 0.004);
        addMosaicDot(54, -0.012, 0.022, 0.014, mCol.white, 0.004);
      })();

      // Three real purple cabbages (repolho-roxo) on the South raised bed above cactus & cat (frame_11..12)
      var cabbageAnglesDeg = [74, 92, 108];
      for (var cbi = 0; cbi < cabbageAnglesDeg.length; cbi++) {
        var cbAng = cabbageAnglesDeg[cbi] * Math.PI / 180;
        var cbX = dCx + Math.cos(cbAng) * 2.24, cbZ = dCz + Math.sin(cbAng) * 2.24;
        var cbY = dY + domeStemH + 0.055;
        mb.addLeafCluster(cbX, cbY, cbZ, 0.14, 0.10, 0.14, cbAng, 0.08, [0.34, 0.24, 0.44, 1.0], [0.56, 0.44, 0.66, 1.0]);
        mb.addLeafCluster(cbX, cbY + 0.04, cbZ, 0.09, 0.07, 0.09, cbAng + 0.8, 0.0, [0.46, 0.34, 0.56, 1.0], [0.70, 0.60, 0.78, 1.0]);
      }

      // Bright green garden hose curving cleanly over the South cheek end and across the brick mandala (frame_09..10)
      var hosePts = [
        [dCx - 2.18, dY + 0.432, dCz + 0.42],
        [dCx - 1.88, dY + 0.428, dCz + 0.38],
        [dCx - 1.66, dY + 0.082, dCz + 0.34],
        [dCx - 1.32, dY + 0.082, dCz + 0.50],
        [dCx - 0.90, dY + 0.082, dCz + 0.56],
        [dCx - 0.45, dY + 0.082, dCz + 0.42]
      ];
      var hoseCol = [0.16, 0.78, 0.30, 1.0];
      for (var hp = 0; hp < hosePts.length - 1; hp++) {
        var hpA = hosePts[hp], hpB = hosePts[hp + 1];
        var hDx = hpB[0] - hpA[0], hDz = hpB[2] - hpA[2];
        var hLen = Math.hypot(hDx, hDz) || 1;
        var hPx = (-hDz / hLen) * 0.020, hPz = (hDx / hLen) * 0.020;
        var hTop = 0.026;
        // Top sunlit face (+Y)
        mb.addQuad(
          [hpA[0] - hPx, hpA[1] + hTop, hpA[2] - hPz],
          [hpA[0] + hPx, hpA[1] + hTop, hpA[2] + hPz],
          [hpB[0] + hPx, hpB[1] + hTop, hpB[2] + hPz],
          [hpB[0] - hPx, hpB[1] + hTop, hpB[2] - hPz],
          hoseCol, 0, [0, 1, 0]
        );
        // Both side faces so the hose reads rounded and solid from Ant eye level
        mb.addQuad(
          [hpA[0] + hPx, hpA[1], hpA[2] + hPz],
          [hpB[0] + hPx, hpB[1], hpB[2] + hPz],
          [hpB[0] + hPx, hpB[1] + hTop, hpB[2] + hPz],
          [hpA[0] + hPx, hpA[1] + hTop, hpA[2] + hPz],
          [0.10, 0.56, 0.20, 1.0], 0, [hPx, 0.2, hPz]
        );
        mb.addQuad(
          [hpB[0] - hPx, hpB[1], hpB[2] - hPz],
          [hpA[0] - hPx, hpA[1], hpA[2] - hPz],
          [hpA[0] - hPx, hpA[1] + hTop, hpA[2] - hPz],
          [hpB[0] - hPx, hpB[1] + hTop, hpB[2] - hPz],
          [0.10, 0.56, 0.20, 1.0], 0, [-hPx, 0.2, -hPz]
        );
      }
      // Small Tied-Bamboo Lattice Side Trellis inside the South-East elevated plant bed
      for (var btr = 0; btr < 4; btr++) {
        var trA = 0.52 + btr * 0.14;
        var trX = dCx + Math.cos(trA) * 2.02, trZ = dCz + Math.sin(trA) * 2.02;
        mb.addLine([trX, dY + domeStemH, trZ], [trX, dY + domeStemH + 0.95, trZ], [0.76, 0.62, 0.30, 0.92]);
      }

      // 3) Internal Concentric Terracotta-Brick Mandala Floor (7 radial brick rings + dark sand mortar + central Capim-Limão tussock!)
      var yMortarBed = dY + 0.042;
      var yBk = dY + 0.056;
      for (var mDisc = 0; mDisc < domeSegCount; mDisc++) {
        var md0 = (mDisc / domeSegCount) * Math.PI * 2;
        var md1 = ((mDisc + 1) / domeSegCount) * Math.PI * 2;
        mb.addTri(
          [dCx, yMortarBed, dCz],
          [dCx + Math.cos(md1) * (rInnerWall - 0.04), yMortarBed, dCz + Math.sin(md1) * (rInnerWall - 0.04)],
          [dCx + Math.cos(md0) * (rInnerWall - 0.04), yMortarBed, dCz + Math.sin(md0) * (rInnerWall - 0.04)],
          [0.24, 0.16, 0.12, 1.0], 0, [0, 1, 0]
        );
      }
      // West doorway terracotta-brick threshold connecting the screen vestibule to the mandala rings
      mb.addBox(dCx - 2.38, dY + 0.030, dCz, 1.15, 0.028, 0.76, 0, [0.68, 0.36, 0.20, 1.0], 0);
      var brickRingCount = 7;
      var rMandalaIn = 0.45, rMandalaOut = 1.77;
      var ringStep = (rMandalaOut - rMandalaIn) / brickRingCount;
      for (var br = 0; br < brickRingCount; br++) {
        var rB0 = rMandalaIn + br * ringStep + 0.014;
        var rB1 = rMandalaIn + (br + 1) * ringStep - 0.014;
        var nBricks = 14 + br * 4;
        var halfGapAng = 0.012 / ((rB0 + rB1) * 0.5);
        for (var bi = 0; bi < nBricks; bi++) {
          var ba0 = (bi / nBricks) * Math.PI * 2 + (br % 2) * (Math.PI / nBricks) + halfGapAng;
          var ba1 = ((bi + 1) / nBricks) * Math.PI * 2 + (br % 2) * (Math.PI / nBricks) - halfGapAng;
          var bkTone = ((bi + br) % 3 === 0)
            ? [0.76, 0.43, 0.24, 1.0]
            : (((bi + br) % 2 === 0) ? [0.70, 0.37, 0.20, 1.0] : [0.64, 0.33, 0.18, 1.0]);
          // CCW winding from above (+Y): inner-a0 -> outer-a0 -> outer-a1 -> inner-a1
          mb.addQuad(
            [dCx + Math.cos(ba0) * rB0, yBk, dCz + Math.sin(ba0) * rB0],
            [dCx + Math.cos(ba0) * rB1, yBk, dCz + Math.sin(ba0) * rB1],
            [dCx + Math.cos(ba1) * rB1, yBk, dCz + Math.sin(ba1) * rB1],
            [dCx + Math.cos(ba1) * rB0, yBk, dCz + Math.sin(ba1) * rB0],
            bkTone, 0, [0, 1, 0]
          );
        }
      }
      // Central Herb Pocket (r = 0.43 m) + Fountain-Arching Capim-Limão (Lemongrass) Clump (uploaded_media_1 center!)
      addCurvedRingArc(0.36, 0.44, yMortarBed, yBk + 0.035, 0, Math.PI, [0.58, 0.34, 0.20, 1.0]);
      addCurvedRingArc(0.36, 0.44, yMortarBed, yBk + 0.035, Math.PI, Math.PI * 2, [0.58, 0.34, 0.20, 1.0]);
      for (var lg = 0; lg < 16; lg++) {
        var lga = (lg / 16) * Math.PI * 2;
        var lgTier = (lg % 3);
        var lgR0 = 0.05 + lgTier * 0.05;
        var lgMidR = 0.22 + lgTier * 0.09;
        var lgTipR = 0.42 + lgTier * 0.13;
        var lgMidH = 0.64 + (2 - lgTier) * 0.16;
        var lgTipH = 0.40 + (2 - lgTier) * 0.22;
        var lgCol = (lg % 2 === 0) ? [0.28, 0.62, 0.22, 1.0] : [0.38, 0.70, 0.26, 1.0];
        var pLg0 = [dCx + Math.cos(lga) * lgR0, yBk + 0.03, dCz + Math.sin(lga) * lgR0];
        var pLg1 = [dCx + Math.cos(lga) * lgMidR, dY + lgMidH, dCz + Math.sin(lga) * lgMidR];
        var pLg2 = [dCx + Math.cos(lga + 0.12) * lgTipR, dY + lgTipH, dCz + Math.sin(lga + 0.12) * lgTipR];
        mb.addBranch(pLg0, pLg1, 0.022, 0.014, 3, lgCol);
        mb.addBranch(pLg1, pLg2, 0.014, 0.004, 3, [0.44, 0.74, 0.28, 1.0]);
      }

      // West Timber-Framed Screen Portal Vestibule of the Dome (aligned to West doorway at X=97.15, Z=18.85)
      var vestFrameCol = [0.68, 0.46, 0.24, 1.0];
      var vestScreenCol = [0.76, 0.88, 0.80, 0.28];
      mb.addBranch([96.55, dY, 18.25], [96.55, dY + 2.15, 18.25], 0.042, 0.042, 5, vestFrameCol);
      mb.addBranch([96.55, dY, 19.45], [96.55, dY + 2.15, 19.45], 0.042, 0.042, 5, vestFrameCol);
      mb.addBranch([96.55, dY + 2.15, 18.25], [97.45, dY + 2.15, 18.25], 0.040, 0.040, 5, vestFrameCol);
      mb.addBranch([96.55, dY + 2.15, 19.45], [97.45, dY + 2.15, 19.45], 0.040, 0.040, 5, vestFrameCol);
      mb.addBranch([96.55, dY + 2.15, 18.25], [96.55, dY + 2.15, 19.45], 0.042, 0.042, 5, vestFrameCol);
      deferredDomeFilmTris.push([[96.55, dY + 2.15, 18.25], [96.55, dY + 2.15, 19.45], [97.42, dY + 2.15, 19.45], vestScreenCol, sun.isNight ? 2.0 : 0]);
      deferredDomeFilmTris.push([[96.55, dY + 2.15, 18.25], [97.42, dY + 2.15, 19.45], [97.42, dY + 2.15, 18.25], vestScreenCol, sun.isNight ? 2.0 : 0]);

      // 4) Authentic 3V Kruschke Icosahedron Geodesic Wooden Strut Frame (ported 1:1 from /js/dome-simulator.js!)
      //    Replaces the old spiraling lat/lon sectors with true geodesic pentagon & hexagon triangles + raised pentagonal apex cupola!
      var domeFilmCol = sun.isNight ? [0.88, 0.82, 0.52, 0.34] : [0.82, 0.94, 0.88, 0.22];
      var domeFilmFlag = sun.isNight ? 2.0 : 0.0;
      var strutWoodCol = [0.68, 0.45, 0.22, 1.0];
      var strutWoodLight = [0.78, 0.55, 0.29, 1.0];
      var hubWoodCol = [0.54, 0.34, 0.17, 1.0];
      var strutR = 0.033;
      (function buildKruschke3VDome() {
        var phiG = (1 + Math.sqrt(5)) * 0.5;
        var tG = 1 / Math.hypot(1, phiG);
        var rawIco = [
          [-tG, phiG * tG, 0], [tG, phiG * tG, 0], [-tG, -phiG * tG, 0], [tG, -phiG * tG, 0],
          [0, -tG, phiG * tG], [0, tG, phiG * tG], [0, -tG, -phiG * tG], [0, tG, -phiG * tG],
          [phiG * tG, 0, -tG], [phiG * tG, 0, tG], [-phiG * tG, 0, -tG], [-phiG * tG, 0, tG]
        ];
        // Rotate around Z so vertex 0 sits at zenith (0, 1, 0) and v10/v11 midpoint faces straight West (-X)
        var cZ = phiG * tG, sZ = -tG;
        var baseVerts = rawIco.map(function (v) {
          return [v[0] * cZ - v[1] * sZ, v[0] * sZ + v[1] * cZ, v[2]];
        });
        var baseFaces = [
          [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
          [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
          [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
          [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
        ];
        var freq = 3;
        var vMap = new Map();
        function vKey(p) {
          return Math.round(p[0] * 100000) + ',' + Math.round(p[1] * 100000) + ',' + Math.round(p[2] * 100000);
        }
        function normUnit(p) {
          var l = Math.hypot(p[0], p[1], p[2]) || 1;
          return [p[0] / l, p[1] / l, p[2] / l];
        }
        function getVert(p, isPPT) {
          var k = vKey(p);
          var hit = vMap.get(k);
          if (!hit) {
            hit = { id: vMap.size, v: [p[0], p[1], p[2]], isPPT: Boolean(isPPT), adj: new Set() };
            vMap.set(k, hit);
          } else if (isPPT) {
            hit.isPPT = true;
          }
          return hit;
        }
        baseVerts.forEach(function (bv) { getVert(bv, true); });

        var subTris = [];
        baseFaces.forEach(function (f) {
          var a = baseVerts[f[0]], b = baseVerts[f[1]], c = baseVerts[f[2]];
          var grid = [];
          for (var c1 = 0; c1 <= freq; c1++) {
            grid[c1] = [];
            for (var c2 = 0; c2 <= freq - c1; c2++) {
              var c3 = freq - c1 - c2;
              var u = normUnit([
                (a[0] * c1 + b[0] * c2 + c[0] * c3) / freq,
                (a[1] * c1 + b[1] * c2 + c[1] * c3) / freq,
                (a[2] * c1 + b[2] * c2 + c[2] * c3) / freq
              ]);
              grid[c1][c2] = getVert(u, false);
            }
          }
          for (var i1 = 0; i1 < freq; i1++) {
            for (var i2 = 0; i2 < freq - i1; i2++) {
              var t0 = grid[i1][i2], t1 = grid[i1 + 1][i2], t2 = grid[i1][i2 + 1];
              subTris.push([t0, t1, t2]);
              if (i1 + i2 < freq - 1) {
                var t3 = grid[i1 + 1][i2 + 1];
                subTris.push([t1, t3, t2]);
              }
            }
          }
        });

        subTris.forEach(function (tr) {
          for (var ei = 0; ei < 3; ei++) {
            var nA = tr[ei], nB = tr[(ei + 1) % 3];
            nA.adj.add(nB);
            nB.adj.add(nA);
          }
        });

        // Kruschke flat-base magic ratio for 3V icosahedron (exact constant from js/dome-simulator.js!)
        var MAGIC_FIX_RATIO = 0.9442890204731844;
        vMap.forEach(function (node) {
          if (node.isPPT) return;
          var pptNeighbor = null;
          node.adj.forEach(function (nb) { if (!pptNeighbor && nb.isPPT) pptNeighbor = nb; });
          if (pptNeighbor) {
            var E = pptNeighbor.v, S = node.v;
            node.v = normUnit([
              E[0] * (1 - MAGIC_FIX_RATIO) + S[0] * MAGIC_FIX_RATIO,
              E[1] * (1 - MAGIC_FIX_RATIO) + S[1] * MAGIC_FIX_RATIO,
              E[2] * (1 - MAGIC_FIX_RATIO) + S[2] * MAGIC_FIX_RATIO
            ]);
          }
        });

        // Keep 3V 5/8 dome above flat Kruschke base plane (minY >= -0.25)
        var domeTris = subTris.filter(function (tr) {
          return Math.min(tr[0].v[1], tr[1].v[1], tr[2].v[1]) >= -0.25;
        });
        var minY = Infinity, maxY = -Infinity;
        var baseRadSum = 0, baseRadN = 0;
        domeTris.forEach(function (tr) {
          tr.forEach(function (n) {
            if (n.v[1] < minY) minY = n.v[1];
            if (n.v[1] > maxY) maxY = n.v[1];
          });
        });
        var usedNodes = new Set();
        domeTris.forEach(function (tr) {
          tr.forEach(function (n) {
            usedNodes.add(n);
            if (n.v[1] < minY + 0.04) {
              baseRadSum += Math.hypot(n.v[0], n.v[2]);
              baseRadN++;
            }
          });
        });
        var baseUnitR = baseRadN > 0 ? (baseRadSum / baseRadN) : 0.98;
        var xzScale = dR / baseUnitR;
        var ySpan = Math.max(0.1, maxY - minY);
        var domeClearH = dR * 0.96;
        usedNodes.forEach(function (n) {
          n.world = [
            dCx + n.v[0] * xzScale,
            dY + domeStemH + ((n.v[1] - minY) / ySpan) * domeClearH,
            dCz + n.v[2] * xzScale
          ];
        });

        var zenithNode = null;
        usedNodes.forEach(function (n) {
          if (!zenithNode || n.world[1] > zenithNode.world[1]) zenithNode = n;
        });

        var drawnEdges = new Set();
        var drawnNodes = new Set();
        var cupolaCollarNodes = [];
        var ventIdx = 0;

        function emitEdge(nA, nB, rad, col) {
          var k = nA.id < nB.id ? (nA.id + ':' + nB.id) : (nB.id + ':' + nA.id);
          if (drawnEdges.has(k)) return;
          drawnEdges.add(k);
          mb.addBranch(nA.world, nB.world, rad, rad, 4, col);
        }

        domeTris.forEach(function (tr) {
          var p0 = tr[0].world, p1 = tr[1].world, p2 = tr[2].world;
          var cxT = (p0[0] + p1[0] + p2[0]) / 3;
          var cyT = (p0[1] + p1[1] + p2[1]) / 3;
          var czT = (p0[2] + p1[2] + p2[2]) / 3;
          // Open the top 5 zenith triangles underneath the raised pentagonal apex ventilation cupola
          if (zenithNode && (tr[0] === zenithNode || tr[1] === zenithNode || tr[2] === zenithNode)) {
            var cA = tr[0] === zenithNode ? tr[1] : tr[0];
            var cB = tr[2] === zenithNode ? tr[1] : tr[2];
            emitEdge(cA, cB, strutR, strutWoodLight);
            if (cupolaCollarNodes.indexOf(cA) < 0) cupolaCollarNodes.push(cA);
            if (cupolaCollarNodes.indexOf(cB) < 0) cupolaCollarNodes.push(cB);
            drawnNodes.add(cA); drawnNodes.add(cB);
            return;
          }
          // West vestibule doorway cutout (facing X = 97.15, Z = 18.85, height <= 1.80m above stem wall)
          if (cxT < dCx - 2.15 && Math.abs(czT - dCz) < 0.72 && cyT < dY + domeStemH + 1.48) {
            return;
          }
          var isBaseEdge01 = Math.abs(p0[1] - (dY + domeStemH)) < 0.05 && Math.abs(p1[1] - (dY + domeStemH)) < 0.05;
          var isBaseEdge12 = Math.abs(p1[1] - (dY + domeStemH)) < 0.05 && Math.abs(p2[1] - (dY + domeStemH)) < 0.05;
          var isBaseEdge20 = Math.abs(p2[1] - (dY + domeStemH)) < 0.05 && Math.abs(p0[1] - (dY + domeStemH)) < 0.05;
          emitEdge(tr[0], tr[1], isBaseEdge01 ? 0.046 : strutR, isBaseEdge01 ? hubWoodCol : strutWoodCol);
          emitEdge(tr[1], tr[2], isBaseEdge12 ? 0.046 : strutR, isBaseEdge12 ? hubWoodCol : strutWoodLight);
          emitEdge(tr[2], tr[0], isBaseEdge20 ? 0.046 : strutR, isBaseEdge20 ? hubWoodCol : strutWoodCol);
          drawnNodes.add(tr[0]); drawnNodes.add(tr[1]); drawnNodes.add(tr[2]);

          // Prop open 2 upper ventilation triangles on NE & SE shoulders (matching real greenhouse vents!)
          var isUpperShoulder = cyT > dY + domeStemH + domeClearH * 0.58 && cyT < dY + domeStemH + domeClearH * 0.78 && cxT > dCx + 0.4;
          if (isUpperShoulder && ventIdx < 2 && Math.abs(czT - dCz) > 0.85) {
            ventIdx++;
            var lowNode = p0[1] <= p1[1] && p0[1] <= p2[1] ? p0 : (p1[1] <= p2[1] ? p1 : p2);
            var hiA = lowNode === p0 ? p1 : p0;
            var hiB = lowNode === p2 ? p1 : p2;
            var ventTip = [lowNode[0] + (lowNode[0] - dCx) * 0.13, lowNode[1] + 0.20, lowNode[2] + (lowNode[2] - dCz) * 0.13];
            deferredDomeFilmTris.push([hiA, ventTip, hiB, domeFilmCol, domeFilmFlag]);
            mb.addBranch(hiA, ventTip, 0.026, 0.024, 4, strutWoodLight);
            mb.addBranch(hiB, ventTip, 0.026, 0.024, 4, strutWoodLight);
            mb.addBranch(lowNode, ventTip, 0.016, 0.016, 4, [0.84, 0.65, 0.36, 1.0]);
          } else {
            deferredDomeFilmTris.push([p0, p1, p2, domeFilmCol, domeFilmFlag]);
          }
        });

        drawnNodes.forEach(function (n) {
          var hR = n.isPPT ? 0.060 : 0.052;
          mb.addLowPolySphere(n.world[0], n.world[1], n.world[2], hR, hR * 0.88, hR, 2, 5, hubWoodCol, 0);
        });

        // Raised Pentagonal Geodesic Apex Ventilation Cupola (domo-geodesico-exterior.jpg top cap!)
        cupolaCollarNodes.sort(function (a, b) {
          return Math.atan2(a.world[2] - dCz, a.world[0] - dCx) - Math.atan2(b.world[2] - dCz, b.world[0] - dCx);
        });
        var cupolaLift = 0.18;
        var cupolaApex = [dCx, dY + domeStemH + domeClearH + cupolaLift + 0.08, dCz];
        for (var cp = 0; cp < cupolaCollarNodes.length; cp++) {
          var baseP0 = cupolaCollarNodes[cp].world;
          var baseP1 = cupolaCollarNodes[(cp + 1) % cupolaCollarNodes.length].world;
          var liftP0 = [baseP0[0] + (baseP0[0] - dCx) * 0.08, baseP0[1] + cupolaLift, baseP0[2] + (baseP0[2] - dCz) * 0.08];
          var liftP1 = [baseP1[0] + (baseP1[0] - dCx) * 0.08, baseP1[1] + cupolaLift, baseP1[2] + (baseP1[2] - dCz) * 0.08];
          mb.addBranch(baseP0, liftP0, 0.030, 0.026, 4, strutWoodCol);
          mb.addBranch(liftP0, liftP1, 0.030, 0.030, 4, strutWoodLight);
          mb.addBranch(liftP0, cupolaApex, 0.028, 0.024, 4, strutWoodLight);
          mb.addLowPolySphere(liftP0[0], liftP0[1], liftP0[2], 0.046, 0.042, 0.046, 2, 5, hubWoodCol, 0);
          deferredDomeFilmTris.push([liftP0, liftP1, cupolaApex, domeFilmCol, domeFilmFlag]);
        }
        mb.addLowPolySphere(cupolaApex[0], cupolaApex[1], cupolaApex[2], 0.078, 0.050, 0.078, 2, 5, hubWoodCol, 0);
      })();

      // --- C. LiDAR-Calibrated D-Shaped / Stadium-Curved 3-Tier Stepped Basalt Lake + Ø 2.0m East Stone Peninsula Alcove + NW Water Spout! ---
      beginStruct('wip-pond', 98.1, 10.1);
      //     Calibrated 1:1 from lado_casa_18_24_32.zip (verified_zoom_a_lado.jpg: X=94.8..102.7, Z=5.8..14.0):
      var pondRimY = computeTerrainElevation(94.6, 10.1);
      var basaltStone = [0.22, 0.25, 0.30, 1.0];
      var basaltShelf = [0.36, 0.34, 0.31, 1.0];
      // Helper: stadium / D-shaped lake contour (straight East boardwalk wall at xEast, smoothly rounded North/West/South arc!)
      function evalPondDContour(uParam, insetM) {
        // uParam in [0..1] runs CCW around the West/North/South D-arc from NE corner (xEast, zNorth) -> West arc -> SE corner (xEast, zSouth)
        var xEast = 102.65 - insetM * 0.45;
        var xWest = 94.95 + insetM;
        var zNorth = 5.95 + insetM;
        var zSouth = 13.95 - insetM;
        var zMid = (zNorth + zSouth) * 0.5;
        var rZ = Math.max(0.8, (zSouth - zNorth) * 0.5);
        var xArcCenter = Math.min(xEast - 0.4, xWest + rZ * 0.72);
        if (uParam < 0.18) {
          var tN = uParam / 0.18;
          return [lerp(xEast, xArcCenter, tN), zNorth];
        }
        if (uParam > 0.82) {
          var tS = (uParam - 0.82) / 0.18;
          return [lerp(xArcCenter, xEast, tS), zSouth];
        }
        var ang = -Math.PI * 0.5 - ((uParam - 0.18) / 0.64) * Math.PI; // -90° (North) -> -180° (West) -> -270° (South)
        var rxArc = Math.max(0.6, xArcCenter - xWest);
        return [xArcCenter + Math.cos(ang) * rxArc, zMid + Math.sin(ang) * rZ];
      }

      var nPondArcSegs = 20;
      for (var ptier = 0; ptier < 3; ptier++) {
        var inOuter = ptier * 0.56;
        var inInner = (ptier + 1) * 0.56;
        var yTopT = pondRimY - 0.06 - ptier * 0.32;
        var yBotT = yTopT - 0.34;
        var tierCol = (ptier % 2 === 0) ? basaltStone : basaltShelf;
        var riserCol = (ptier % 2 === 0) ? [0.27, 0.23, 0.22, 1.0] : [0.20, 0.22, 0.26, 1.0];
        for (var pasI = 0; pasI < nPondArcSegs; pasI++) {
          var u0P = pasI / nPondArcSegs, u1P = (pasI + 1) / nPondArcSegs;
          var o0 = evalPondDContour(u0P, inOuter), o1 = evalPondDContour(u1P, inOuter);
          var i0 = evalPondDContour(u0P, inInner), i1 = evalPondDContour(u1P, inInner);
          // Horizontal stepped basalt terrace tread
          mb.addQuad([o0[0], yTopT, o0[1]], [o1[0], yTopT, o1[1]], [i1[0], yTopT, i1[1]], [i0[0], yTopT, i0[1]], tierCol, 0, [0, 1, 0]);
          // Vertical mortared basalt riser stepping down into basin
          mb.addQuad([i0[0], yBotT, i0[1]], [i0[0], yTopT, i0[1]], [i1[0], yTopT, i1[1]], [i1[0], yBotT, i1[1]], riserCol, 0);
          mb.addLine([i0[0], yTopT + 0.005, i0[1]], [i1[0], yTopT + 0.005, i1[1]], [0.68, 0.65, 0.60, 0.45]);
        }
        // Straight East lakeside basalt wall below Bambu & Redes boardwalk
        var eN0 = evalPondDContour(0, inOuter), eS0 = evalPondDContour(1, inOuter);
        var eN1 = evalPondDContour(0, inInner), eS1 = evalPondDContour(1, inInner);
        mb.addQuad([eS0[0], yTopT, eS0[1]], [eN0[0], yTopT, eN0[1]], [eN1[0], yTopT, eN1[1]], [eS1[0], yTopT, eS1[1]], tierCol, 0, [0, 1, 0]);
        mb.addQuad([eS1[0], yBotT, eS1[1]], [eS1[0], yTopT, eS1[1]], [eN1[0], yTopT, eN1[1]], [eN1[0], yBotT, eN1[1]], riserCol, 0);
      }
      // Cut-basalt rim coping stones along the curved D-perimeter + South mortared retaining curb below Dome
      for (var pCop = 0; pCop < 18; pCop++) {
        var cpP = evalPondDContour((pCop + 0.5) / 18, -0.08);
        var cpNext = evalPondDContour(Math.min(1, (pCop + 1.0) / 18), -0.08);
        var cpYaw = Math.atan2(cpNext[1] - cpP[1], cpNext[0] - cpP[0]);
        var cpCol = (pCop % 2 === 0) ? [0.27, 0.21, 0.19, 1.0] : [0.34, 0.28, 0.25, 1.0];
        mb.addBox(cpP[0], pondRimY - 0.10, cpP[1], 0.52, 0.18, 0.38, -cpYaw, cpCol, 0, ink);
      }
      for (var pBlkX = 0; pBlkX < 11; pBlkX++) {
        var xBlk = 95.35 + pBlkX * 0.62;
        mb.addBox(xBlk, pondRimY - 0.10, 14.18, 0.56, 0.36, 0.44, 0.03, [0.42, 0.37, 0.32, 1.0], 0, curbWhite);
      }
      // Sculpted Ø 2.0m Semicircular Mortared Basalt Peninsula Planter Alcove on the East side of the Lake (102.05, 11.95 — verified_zoom_a_lado.jpg!)
      var penCx = 102.05, penCz = 11.95, penR = 1.02;
      for (var penS = 0; penS < 9; penS++) {
        var penA = Math.PI * 0.52 + (penS / 8) * Math.PI * 0.96;
        mb.addBox(
          penCx + Math.cos(penA) * penR, pondRimY - 0.48, penCz + Math.sin(penA) * penR,
          0.38, 0.56, 0.40, -penA, (penS % 2 === 0) ? [0.28, 0.22, 0.20, 1.0] : [0.36, 0.30, 0.26, 1.0], 0, curbWhite
        );
      }
      mb.addCylinder(penCx - 0.28, pondRimY - 0.12, penCz, 0.68, 0.72, 0.18, 9, [0.24, 0.18, 0.13, 1.0], 0);
      mb.addLeafCluster(penCx - 0.34, pondRimY + 0.16, penCz, 0.38, 0.22, 0.36, 0.4, 0, [0.18, 0.52, 0.24, 1.0], [0.34, 0.68, 0.28, 1.0]);

      // NW Water Inlet Pipe & Glistening Arcing Water Stream Pouring into the Lake
      mb.addBranch([94.45, pondRimY + 0.12, 7.25], [95.32, pondRimY + 0.08, 7.35], 0.024, 0.022, 4, [0.36, 0.28, 0.22, 1.0]);
      mb.addBranch([95.32, pondRimY + 0.08, 7.35], [95.55, pondRimY - 0.20, 7.38], 0.022, 0.036, 4, [0.78, 0.94, 0.98, 0.88]);
      // Hanging Spherical Black Rattan Egg-Chair between Dome Terrace and Bamboo Deck
      mb.addLine([102.35, pondRimY + 1.85, 14.65], [102.35, pondRimY + 1.05, 14.65], [0.18, 0.18, 0.20, 0.9]);
      mb.addLowPolySphere(102.35, pondRimY + 0.78, 14.65, 0.36, 0.42, 0.34, 4, 7, [0.16, 0.17, 0.20, 0.92], 0);
      // Deep Circular Basalt Stone Thermal-Refuge Well inside the Basin
      var wellCx = 97.45, wellCz = 11.45;
      for (var wsSeg = 0; wsSeg < 12; wsSeg++) {
        var wa = (wsSeg / 12) * Math.PI * 2;
        mb.addBox(
          wellCx + Math.cos(wa) * 0.95,
          pondRimY - 1.25,
          wellCz + Math.sin(wa) * 0.95,
          0.46, 0.88, 0.32, -wa, [0.18, 0.20, 0.24, 1.0], 0, ink
        );
      }
      mb.addCylinder(wellCx, pondRimY - 1.28, wellCz, 0.80, 0.80, 0.08, 12, [0.05, 0.24, 0.30, 1.0], 0);
      // Translucent D-Shaped Rippling Water Sheet across the Pond Basin (drawn AFTER stepped shelves so underwater basalt tiers shine through!)
      var yWater = pondRimY - 0.24;
      var waterTranslucent = [0.10, 0.50, 0.58, 0.62];
      var waterCenter = [99.4, yWater, 9.95];
      for (var wArc = 0; wArc < nPondArcSegs; wArc++) {
        var wp0 = evalPondDContour(wArc / nPondArcSegs, 0.42);
        var wp1 = evalPondDContour((wArc + 1) / nPondArcSegs, 0.42);
        mb.addTri(waterCenter, [wp0[0], yWater, wp0[1]], [wp1[0], yWater, wp1[1]], waterTranslucent, 1.0, [0, 1, 0]);
      }
      var weN = evalPondDContour(0, 0.42), weS = evalPondDContour(1, 0.42);
      mb.addTri(waterCenter, [weS[0], yWater, weS[1]], [weN[0], yWater, weN[1]], waterTranslucent, 1.0, [0, 1, 0]);

      // --- D1. Pergolado de Madeira & Deck Behind the Dome (105.35, 17.85 • 4.2m x 5.1m, IMG_6704.MOV #12..#15 & IMG_6420.MOV #1, #20!) ---
      beginStruct('pergolado-bambu', 105.35, 17.85);
      var pgCx = 105.35, pgCz = 17.85, pgYaw = 0.05;
      var pgY = computeTerrainElevation(pgCx, pgCz);
      var pgCos = Math.cos(pgYaw), pgSin = Math.sin(pgYaw);
      function pgPt(lx, ly, lz) {
        return [pgCx + lx * pgCos - lz * pgSin, pgY + ly, pgCz + lx * pgSin + lz * pgCos];
      }
      mb.addGroundShadowDisc(pgCx, pgCz, 3.0, sun.dir);
      var deckWeathered = [0.56, 0.46, 0.37, 1.0];
      var pergolaBeamCol = [0.46, 0.35, 0.25, 1.0];
      // Grounded weathered timber plank deck + South step meeting the East curved stone path (105.2, 20.5) + North bridge into Bambu & Redes!
      mb.addBox(pgCx, pgY - 0.14, pgCz, 4.10, 0.38, 5.15, pgYaw, [0.51, 0.46, 0.40, 1.0], 28, ink);
      var pgStepPos = pgPt(-0.1, -0.06, 2.75);
      mb.addBox(pgStepPos[0], pgY - 0.08, pgStepPos[2], 1.85, 0.20, 0.42, pgYaw, [0.47, 0.41, 0.35, 1.0], 28, ink);
      // Scanned Crushed-Basalt Dark Gravel Transition Courtyard + Straight Terracotta-Brick South Threshold Curb into Bambu & Redes (verified_zoom_a_lado.jpg!)
      var pgBridgePos = pgPt(-0.05, -0.10, -2.25);
      mb.addBox(pgBridgePos[0], pgY + 0.02, pgBridgePos[2], 4.25, 0.16, 1.55, pgYaw, [0.30, 0.31, 0.34, 1.0], 17);
      var brickCurbPos = pgPt(0.05, 0.12, -3.02);
      mb.addBox(brickCurbPos[0], pgY + 0.14, brickCurbPos[2], 4.65, 0.14, 0.22, pgYaw + 0.05, [0.74, 0.39, 0.22, 1.0], 0, ink);
      for (var gBld = -2; gBld <= 2; gBld++) {
        var gbPt = pgPt(gBld * 0.78, 0.22, -1.48);
        mb.addLowPolySphere(gbPt[0], pgY + 0.24, gbPt[2], 0.22, 0.14, 0.18, 3, 5, (gBld % 2 === 0) ? [0.66, 0.48, 0.26, 1.0] : [0.46, 0.42, 0.38, 1.0], 0);
      }
      // Deck plank joint lines
      for (var dpl = -9; dpl <= 9; dpl++) {
        var pzPl = dpl * 0.26;
        mb.addLine(pgPt(-2.02, 0.246, pzPl), pgPt(2.02, 0.246, pzPl), [0.30, 0.24, 0.19, 0.55]);
      }
      // 6 sturdy square wooden Pergolado posts (3x2 bay grid) + longitudinal side beams
      var pgPostZ = [-2.30, 0.0, 2.30];
      var pgPostX = [-1.88, 1.88];
      for (var pxi = 0; pxi < pgPostX.length; pxi++) {
        for (var pzi = 0; pzi < pgPostZ.length; pzi++) {
          var postW = pgPt(pgPostX[pxi], 0.24, pgPostZ[pzi]);
          mb.addBox(postW[0], pgY + 0.24, postW[2], 0.15, 2.24, 0.15, pgYaw, pergolaBeamCol, 0, ink);
        }
        var beamMid = pgPt(pgPostX[pxi], 2.48, 0.0);
        mb.addBox(beamMid[0], pgY + 2.46, beamMid[2], 0.14, 0.16, 5.35, pgYaw, pergolaBeamCol, 0, ink);
      }
      // 6 Overhanging Horizontal Wooden Cross-Rafters + Festoon Globe String-Light Bulbs (IMG_6704.MOV #13, #14, #15!)
      var bulbCol = sun.isNight ? [1.0, 0.88, 0.52, 1.0] : [0.98, 0.94, 0.82, 0.96];
      for (var pgr = 0; pgr < 6; pgr++) {
        var rzPg = -2.35 + (pgr / 5) * 4.70;
        var rafMid = pgPt(0, 2.62, rzPg);
        mb.addBox(rafMid[0], pgY + 2.62, rafMid[2], 4.56, 0.13, 0.10, pgYaw, [0.52, 0.40, 0.28, 1.0], 0, ink);
        if (pgr < 5) {
          var rzNext = -2.35 + ((pgr + 1) / 5) * 4.70;
          for (var blb = -1; blb <= 1; blb++) {
            var bxL = blb * 1.10;
            var sagPt = pgPt(bxL, 2.44, (rzPg + rzNext) * 0.5);
            mb.addLine(pgPt(bxL, 2.60, rzPg), sagPt, [0.15, 0.15, 0.18, 0.75]);
            mb.addLine(sagPt, pgPt(bxL, 2.60, rzNext), [0.15, 0.15, 0.18, 0.75]);
            mb.addJewel(sagPt[0], sagPt[1] - 0.04, sagPt[2], 0.048, 1.25, bulbCol, 2.0);
          }
        }
      }
      // Gently Arched Wooden Portal Beam on the West / Dome-Facing Bay (clearly visible from inside Dome in uploaded_media_1!)
      var archSegs = 8;
      for (var pas = 0; pas < archSegs; pas++) {
        var at0 = (pas / archSegs) * 2 - 1, at1 = ((pas + 1) / archSegs) * 2 - 1;
        var az0 = at0 * 1.95, az1 = at1 * 1.95;
        var ay0 = 2.52 + (1 - at0 * at0) * 0.34;
        var ay1 = 2.52 + (1 - at1 * at1) * 0.34;
        mb.addBranch(pgPt(-1.88, ay0, az0), pgPt(-1.88, ay1, az1), 0.065, 0.065, 4, [0.58, 0.44, 0.30, 1.0]);
      }
      // Ornamental Spoked Iron Wagon Wheel + Hanging Fern Pot on the SE Pergolado Post (IMG_6704.MOV #12, #13 & IMG_6420.MOV #20!)
      var wheelC = pgPt(1.52, 1.08, 2.34);
      var wheelRimCol = [0.20, 0.18, 0.17, 0.96];
      for (var wsp = 0; wsp < 12; wsp++) {
        var wAng0 = (wsp / 12) * Math.PI * 2, wAng1 = ((wsp + 1) / 12) * Math.PI * 2;
        var wp0 = pgPt(1.52 + Math.cos(wAng0) * 0.44, 1.08 + Math.sin(wAng0) * 0.44, 2.34);
        var wp1 = pgPt(1.52 + Math.cos(wAng1) * 0.44, 1.08 + Math.sin(wAng1) * 0.44, 2.34);
        mb.addBranch(wp0, wp1, 0.022, 0.022, 4, wheelRimCol);
        if (wsp % 2 === 0) mb.addLine(wheelC, wp0, wheelRimCol);
      }
      var fernPos = pgPt(1.62, 1.62, 2.26);
      mb.addLine(pgPt(1.62, 2.46, 2.26), fernPos, [0.20, 0.20, 0.22, 0.8]);
      mb.addLeafCluster(fernPos[0], fernPos[1], fernPos[2], 0.24, 0.18, 0.24, 0.3, 0, [0.16, 0.48, 0.20, 1.0], [0.30, 0.64, 0.24, 1.0]);
      // Hanging Dark-Woven Wicker Egg-Chair Swing ('Cadeira Ovo Suspensa') with open hoop & seat cushion (s04_pergolado_egg!)
      var eggTop = pgPt(-1.12, 2.60, -1.16);
      mb.addLine(eggTop, pgPt(-1.12, 1.78, -1.16), [0.22, 0.22, 0.24, 0.92]);
      var eggBack = pgPt(-1.12, 1.24, -1.36);
      var eggSeat = pgPt(-1.12, 0.94, -1.14);
      mb.addLowPolySphere(eggBack[0], eggBack[1], eggBack[2], 0.44, 0.56, 0.18, 4, 7, [0.24, 0.16, 0.11, 1.0], 0);
      mb.addCylinder(eggSeat[0], eggSeat[1], eggSeat[2], 0.38, 0.32, 0.14, 8, [0.26, 0.17, 0.11, 1.0], 0);
      mb.addCylinder(eggSeat[0], eggSeat[1] + 0.14, eggSeat[2], 0.34, 0.34, 0.08, 8, [0.85, 0.81, 0.73, 1.0], 0);
      // Open wicker hoop rib arcs framing the egg chair opening
      for (var eh = 0; eh < 10; eh++) {
        var ea0 = (eh / 10) * Math.PI * 2, ea1 = ((eh + 1) / 10) * Math.PI * 2;
        mb.addBranch(
          pgPt(-1.12 + Math.cos(ea0) * 0.44, 1.28 + Math.sin(ea0) * 0.52, -1.04),
          pgPt(-1.12 + Math.cos(ea1) * 0.44, 1.28 + Math.sin(ea1) * 0.52, -1.04),
          0.024, 0.024, 4, [0.28, 0.19, 0.12, 1.0]
        );
      }
      var pgStool = pgPt(1.38, 0.24, -1.26);
      mb.addCylinder(pgStool[0], pgStool[1], pgStool[2], 0.13, 0.11, 0.42, 6, [0.44, 0.28, 0.16, 1.0], 0);
      mb.addCylinder(pgStool[0], pgStool[1] + 0.42, pgStool[2], 0.28, 0.28, 0.06, 7, [0.58, 0.38, 0.22, 1.0], 0);
      // 3-tier curved natural dry-stone garden steps climbing East behind Pergolado (s04_pergolado_egg!)
      for (var estS = 0; estS < 3; estS++) {
        var esX = 108.15 + estS * 0.48, esZ = 18.85;
        var esY = computeTerrainElevation(esX, esZ);
        mb.addBox(esX, esY - 0.04, esZ, 0.44, 0.20, 1.55 - estS * 0.12, 0.06, [0.52, 0.43, 0.35, 1.0], 12, ink);
      }

      // --- D2. Estrutura de Bambu & Redes (105.0, 10.0 • 4,5m x 8,6m Woven Diagrid Vault + Deck Hammock-Net Lounge Pit, IMG_6704.MOV #13..#24!) ---
      beginStruct('bamboo-structure', 105.0, 10.0);
      var bCx = 105.0, bCz = 10.0, bYaw = 0.05;
      var bY = computeTerrainElevation(bCx, bCz);
      var bCos = Math.cos(bYaw), bSin = Math.sin(bYaw);
      function bmPt(lx, ly, lz) {
        return [bCx + lx * bCos - lz * bSin, bY + ly, bCz + lx * bSin + lz * bCos];
      }
      mb.addGroundShadowDisc(bCx, bCz, 4.4, sun.dir);
      // Grounded wooden plank deck platform connected to Pergolado, strictly inside X=102.1..107.9!
      mb.addBox(bCx, bY - 0.24, bCz, 5.4, 0.52, 9.2, bYaw, [0.50, 0.45, 0.39, 1.0], 28, ink);
      // Embedded Square Hammock-Net Lounge Pit in the SW Bay of the Deck (rede horizontal esticada em quadro de madeira — IMG_6704.MOV #13..#17!)
      var netPitPos = bmPt(-1.05, 0.28, 2.35);
      mb.addBox(netPitPos[0], bY + 0.05, netPitPos[2], 1.96, 0.22, 2.24, bYaw, [0.14, 0.12, 0.11, 1.0], 0); // recessed dark shadow pit
      // Raised timber surround curbs framing the taut horizontal net
      var frameH = 0.18, frameCol = [0.54, 0.40, 0.27, 1.0];
      mb.addBox(bmPt(-1.05, 0, 1.20)[0], bY + 0.26, bmPt(-1.05, 0, 1.20)[2], 2.16, frameH, 0.18, bYaw, frameCol, 0, ink);
      mb.addBox(bmPt(-1.05, 0, 3.50)[0], bY + 0.26, bmPt(-1.05, 0, 3.50)[2], 2.16, frameH, 0.18, bYaw, frameCol, 0, ink);
      mb.addBox(bmPt(-2.04, 0, 2.35)[0], bY + 0.26, bmPt(-2.04, 0, 2.35)[2], 0.18, frameH, 2.14, bYaw, frameCol, 0, ink);
      mb.addBox(bmPt(-0.06, 0, 2.35)[0], bY + 0.26, bmPt(-0.06, 0, 2.35)[2], 0.18, frameH, 2.14, bYaw, frameCol, 0, ink);
      var netMeshCol = [0.88, 0.83, 0.72, 0.52];
      var netRopeCol = [0.92, 0.88, 0.78, 0.88];
      mb.addQuad(bmPt(-1.94, 0.36, 1.30), bmPt(-1.94, 0.36, 3.40), bmPt(-0.16, 0.36, 3.40), bmPt(-0.16, 0.36, 1.30), netMeshCol, 0, [0, 1, 0]);
      for (var nr = 0; nr <= 6; nr++) {
        var nt = nr / 6;
        mb.addLine(bmPt(lerp(-1.94, -0.16, nt), 0.37, 1.30), bmPt(lerp(-1.94, -0.16, nt), 0.37, 3.40), netRopeCol);
        mb.addLine(bmPt(-1.94, 0.37, lerp(1.30, 3.40, nt)), bmPt(-0.16, 0.37, lerp(1.30, 3.40, nt)), netRopeCol);
      }
      // Second Suspended Catenary Woven Hammock (rede suspensa) slung between NE & Central Bamboo Columns!
      for (var hm = 0; hm < 6; hm++) {
        var ht0 = hm / 6, ht1 = (hm + 1) / 6;
        var hy0 = 1.48 - Math.sin(ht0 * Math.PI) * 0.48;
        var hy1 = 1.48 - Math.sin(ht1 * Math.PI) * 0.48;
        var hw0 = 0.08 + Math.sin(ht0 * Math.PI) * 0.34;
        var hw1 = 0.08 + Math.sin(ht1 * Math.PI) * 0.34;
        var hz0 = lerp(-1.85, 0.95, ht0), hz1 = lerp(-1.85, 0.95, ht1);
        mb.addQuad(bmPt(1.35 - hw0, hy0, hz0), bmPt(1.35 - hw1, hy1, hz1), bmPt(1.35 + hw1, hy1, hz1), bmPt(1.35 + hw0, hy0, hz0), [0.86, 0.80, 0.66, 0.85], 0, [0, 1, 0]);
      }
      // Split-Level Waterfront Boardwalk Dock + Twin 3-Rail Horizontal Dark-Timber Balustrades + NW Sloped Stair w/ Handrail (uploaded_media_2!)
      var dockLow = bmPt(-2.92, -0.04, -0.20);
      mb.addBox(dockLow[0], bY - 0.06, dockLow[2], 0.92, 0.14, 3.65, bYaw, [0.24, 0.18, 0.14, 1.0], 0, ink);
      var stepRiser = bmPt(-2.48, 0.12, -0.20);
      mb.addBox(stepRiser[0], bY + 0.06, stepRiser[2], 0.14, 0.26, 3.55, bYaw, [0.34, 0.22, 0.15, 1.0], 0);
      // North (-3.9..-1.95) & South (+1.55..+3.95) 3-rail horizontal rustic dark-wood balustrades flanking the open lake dock!
      var railSpans = [[-3.95, -1.95], [1.55, 4.05]];
      for (var rsB = 0; rsB < railSpans.length; rsB++) {
        var rz0B = railSpans[rsB][0], rz1B = railSpans[rsB][1];
        var postA = bmPt(-2.52, 0.28, rz0B), postB = bmPt(-2.52, 0.28, rz1B);
        mb.addBox(postA[0], bY + 0.28, postA[2], 0.11, 0.96, 0.11, bYaw, [0.26, 0.19, 0.14, 1.0], 0);
        mb.addBox(postB[0], bY + 0.28, postB[2], 0.11, 0.96, 0.11, bYaw, [0.26, 0.19, 0.14, 1.0], 0);
        for (var hBar = 0; hBar < 3; hBar++) {
          var ryBar = 0.56 + hBar * 0.28;
          mb.addBranch(bmPt(-2.52, ryBar, rz0B), bmPt(-2.52, ryBar, rz1B), 0.042, 0.042, 4, [0.30, 0.21, 0.15, 1.0]);
        }
      }
      // NW sloped wooden stairs & diagonal timber handrail descending onto the lakeside stone path (uploaded_media_2 left of pavilion!)
      for (var bst = 0; bst < 4; bst++) {
        var stW = bmPt(-2.76 - bst * 0.24, 0.02 + (3 - bst) * 0.07, -3.55);
        mb.addBox(stW[0], bY + (3 - bst) * 0.07 - 0.04, stW[2], 0.26, 0.09, 1.05, bYaw, [0.32, 0.23, 0.16, 1.0], 0, ink);
      }
      mb.addBranch(bmPt(-2.52, 1.15, -4.02), bmPt(-3.55, 0.42, -4.02), 0.040, 0.038, 4, [0.32, 0.22, 0.15, 1.0]);
      mb.addBranch(bmPt(-2.52, 1.15, -3.05), bmPt(-3.55, 0.42, -3.05), 0.040, 0.038, 4, [0.32, 0.22, 0.15, 1.0]);
      // East Wooden Bar Shelf (#18..#20) + North Round Glass Café Table & Two Dark Woven Chairs (#19, #20)!
      var barW = bmPt(2.35, 0.28, 1.1);
      mb.addBox(barW[0], bY + 0.28, barW[2], 0.44, 0.82, 1.95, bYaw, [0.52, 0.38, 0.24, 1.0], 0, ink);
      var tblW = bmPt(0.35, 0.28, -3.15), ch1W = bmPt(1.10, 0.28, -3.10), ch2W = bmPt(-0.38, 0.28, -3.20);
      mb.addCylinder(tblW[0], bY + 0.28, tblW[2], 0.05, 0.05, 0.70, 5, [0.75, 0.78, 0.82, 1.0], 0);
      mb.addCylinder(tblW[0], bY + 0.98, tblW[2], 0.48, 0.48, 0.03, 10, [0.74, 0.88, 0.92, 0.62], 0);
      mb.addBox(ch1W[0], bY + 0.28, ch1W[2], 0.48, 0.56, 0.48, bYaw - 0.3, [0.20, 0.21, 0.24, 1.0], 0);
      mb.addBox(ch2W[0], bY + 0.28, ch2W[2], 0.48, 0.56, 0.48, bYaw + 0.3, [0.20, 0.21, 0.24, 1.0], 0);

      // OPEN-AIR WOVEN BAMBOO ARCHES & RIPA LATTICE NET PAVILION (~600 ripas & ~280 arcs — uploaded_media_2_1797360406868.jpg!):
      // Zero solid roof tarp quads so the blue sky shines right through the woven bamboo ripas, crowned by projecting diagonal ripa tips!
      var culmGold = sun.isNight ? [0.92, 0.76, 0.42, 1.0] : [0.72, 0.58, 0.30, 1.0];
      var ripaWarm = sun.isNight ? [0.96, 0.80, 0.46, 0.96] : [0.64, 0.51, 0.26, 0.96];
      var ripaDark = sun.isNight ? [0.78, 0.64, 0.36, 0.92] : [0.45, 0.36, 0.19, 0.94];
      var bColPositions = [[-2.48, -4.15], [2.48, -4.15], [-2.48, 0.0], [2.48, 0.0], [-2.48, 4.15], [2.48, 4.15]];
      for (var bc = 0; bc < bColPositions.length; bc++) {
        var cxB = bColPositions[bc][0], czB = bColPositions[bc][1];
        var sgnX = cxB < 0 ? -1 : 1;
        var baseCulm = bmPt(cxB, 0.28, czB);
        // Sturdy bundled bamboo culm columns flaring into curved vault springings
        mb.addBranch(baseCulm, bmPt(cxB, 2.88, czB), 0.092, 0.075, 5, culmGold);
        mb.addBranch(bmPt(cxB - sgnX * 0.10, 0.28, czB), bmPt(cxB - sgnX * 0.48, 2.96, czB), 0.068, 0.050, 4, ripaWarm);
        mb.addBranch(baseCulm, bmPt(cxB - sgnX * 0.38, 2.92, czB + (czB <= 0 ? 0.68 : -0.68)), 0.060, 0.042, 4, culmGold);
      }

      // 1) Lateral Semicircular Bamboo Arches along the West (Lake-facing), North & South bays (uploaded_media_2 left & right side arches!)
      var sideArchBays = [
        { x: -2.48, z0: -4.15, z1: -1.85, yBase: 0.95, yPeak: 2.90 },
        { x: -2.48, z0: 1.75,  z1: 4.15,  yBase: 0.95, yPeak: 2.90 },
        { x: -2.48, z0: -2.05, z1: 1.95,  yBase: 2.05, yPeak: 3.48 }
      ];
      for (var sab = 0; sab < sideArchBays.length; sab++) {
        var sbA = sideArchBays[sab];
        for (var sSeg = 0; sSeg < 8; sSeg++) {
          var st0A = (sSeg / 8) * 2 - 1, st1A = ((sSeg + 1) / 8) * 2 - 1;
          var sz0A = lerp(sbA.z0, sbA.z1, sSeg / 8), sz1A = lerp(sbA.z0, sbA.z1, (sSeg + 1) / 8);
          var sy0A = lerp(sbA.yPeak, sbA.yBase, st0A * st0A), sy1A = lerp(sbA.yPeak, sbA.yBase, st1A * st1A);
          mb.addBranch(bmPt(sbA.x, sy0A, sz0A), bmPt(sbA.x, sy1A, sz1A), 0.042, 0.042, 4, culmGold);
        }
      }

      // 2) Iconic Central East "Tree-of-Life" Fan of 11 Slender Bamboo Ripas fanning into Twin Circular Arches (reflected in the Lake in uploaded_media_2!)
      var fanOrigin = bmPt(2.42, 0.42, -0.10);
      for (var tf = -5; tf <= 5; tf++) {
        var spreadZ = tf * 0.42;
        var midFan = bmPt(2.38, 1.85 + (1 - Math.abs(tf) / 6) * 0.32, -0.10 + spreadZ * 0.46);
        var topFan = bmPt(2.26, 2.95 + Math.cos(tf * 0.35) * 0.24, -0.10 + spreadZ);
        mb.addBranch(fanOrigin, midFan, 0.022, 0.018, 3, ripaDark);
        mb.addBranch(midFan, topFan, 0.018, 0.014, 3, ripaWarm);
      }
      for (var tca = 0; tca < 2; tca++) {
        var cZCenter = (tca === 0) ? -2.10 : 1.95;
        for (var csA = 0; csA < 8; csA++) {
          var ca0 = (csA / 8) * Math.PI, ca1 = ((csA + 1) / 8) * Math.PI;
          var pCa0 = bmPt(2.36, 1.35 + Math.sin(ca0) * 1.62, cZCenter - Math.cos(ca0) * 1.95);
          var pCa1 = bmPt(2.36, 1.35 + Math.sin(ca1) * 1.62, cZCenter - Math.cos(ca1) * 1.95);
          mb.addBranch(pCa0, pCa1, 0.034, 0.034, 4, culmGold);
        }
      }

      // 2b) Outdoor Yoga Stickman & Breathing Projector Sheet, Overhead Projector & 3 Mats inside Bambu & Redes!
      // Sheet stays clean & luminous so the LIVE /js/yoga-poses.js (all 69 poses) & /js/breathe-configs.js orb project directly onto it!
      if (mb.catalog) mb.catalog.begin('yoga-bambu-stage');
      var ySheetZ = -3.85;
      mb.addBranch(bmPt(-1.42, 2.62, ySheetZ), bmPt(1.42, 2.62, ySheetZ), 0.036, 0.036, 4, culmGold);
      mb.addLine(bmPt(-1.28, 2.62, ySheetZ), bmPt(-1.28, 3.05, ySheetZ), ripaDark);
      mb.addLine(bmPt(1.28, 2.62, ySheetZ), bmPt(1.28, 3.05, ySheetZ), ripaDark);
      var tw = clamp(Number(sun.twilightGlow) || 0, 0, 1);
      var nb = clamp(Number(sun.nightBlend) || 0, 0, 1);
      var sp = clamp(Number(sun.sunsetPeak) || 0, 0, 1);
      var ag = clamp(Number(sun.afterglowBlend) || 0, 0, 1);
      var sHor = sun.skyHorizon || [0.86, 0.60, 0.46];
      var sMid = sun.skyMid || [0.78, 0.52, 0.48];
      // Circadian fabric palette: soft warm unbleached linen by day -> warm dusky sunset coral-rose-amber at golden hour/sunset -> deep indigo at night (zero harsh white!)
      var dayCloth = [0.83, 0.79, 0.72];
      var sunsetCloth = [
        clamp(0.19 + sHor[0] * 0.27 + sMid[0] * 0.15 - ag * 0.05, 0.18, 0.56),
        clamp(0.10 + sHor[1] * 0.22 + sMid[1] * 0.14 - sp * 0.02, 0.10, 0.39),
        clamp(0.13 + sHor[2] * 0.21 + sMid[2] * 0.19 + ag * 0.04, 0.13, 0.42)
      ];
      var nightCloth = [0.06, 0.10, 0.18];
      var sunsetWeight = clamp(tw * 1.12, 0, 1);
      var deepNightWeight = clamp((nb - tw * 0.68) / 0.55, 0, 1);
      var shR = lerp(lerp(dayCloth[0], sunsetCloth[0], sunsetWeight), nightCloth[0], deepNightWeight);
      var shG = lerp(lerp(dayCloth[1], sunsetCloth[1], sunsetWeight), nightCloth[1], deepNightWeight);
      var shB = lerp(lerp(dayCloth[2], sunsetCloth[2], sunsetWeight), nightCloth[2], deepNightWeight);
      var sheetMatCol = [shR, shG, shB, 0.94];
      var sheetBackCol = [shR * 0.85, shG * 0.83, shB * 0.83, 0.94];
      var sunsetTrimMix = sunsetWeight * (1 - deepNightWeight);
      var sheetTrimCol = [
        lerp(0.12, 0.94, sunsetTrimMix),
        lerp(0.58, 0.55, sunsetTrimMix),
        lerp(0.52, 0.34, sunsetTrimMix),
        0.82
      ];
      var sheetBeamCol = [
        0.98,
        lerp(0.88, 0.62, sunsetWeight),
        lerp(0.68, 0.38, sunsetWeight),
        lerp(0.20, 0.28, clamp(sunsetWeight + deepNightWeight, 0, 1))
      ];
      mb.addQuad(bmPt(-1.26, 0.86, ySheetZ), bmPt(1.26, 0.86, ySheetZ), bmPt(1.26, 2.56, ySheetZ), bmPt(-1.26, 2.56, ySheetZ), sheetMatCol, 2.0);
      mb.addQuad(bmPt(1.26, 0.86, ySheetZ - 0.02), bmPt(-1.26, 0.86, ySheetZ - 0.02), bmPt(-1.26, 2.56, ySheetZ - 0.02), bmPt(1.26, 2.56, ySheetZ - 0.02), sheetBackCol, 0);
      mb.addLine(bmPt(-1.26, 0.86, ySheetZ + 0.01), bmPt(1.26, 0.86, ySheetZ + 0.01), sheetTrimCol);
      mb.addLine(bmPt(-1.26, 2.56, ySheetZ + 0.01), bmPt(1.26, 2.56, ySheetZ + 0.01), sheetTrimCol);
      // Overhead compact projector hanging from central bamboo vault arch + soft beam lines
      mb.addLine(bmPt(0.0, 2.68, -0.75), bmPt(0.0, 3.65, -0.75), [0.22, 0.24, 0.28, 0.9]);
      mb.addBox(bmPt(0.0, 2.58, -0.75)[0], bY + 2.58, bmPt(0.0, 2.58, -0.75)[2], 0.26, 0.11, 0.22, bYaw, [0.18, 0.20, 0.24, 1.0], 0);
      mb.addLine(bmPt(0.0, 2.62, -0.86), bmPt(-1.26, 2.56, ySheetZ), sheetBeamCol);
      mb.addLine(bmPt(0.0, 2.62, -0.86), bmPt(1.26, 2.56, ySheetZ), sheetBeamCol);
      // 3 colorful Yoga Mats laid cleanly on the bamboo deck facing the hanging sheet!
      var matDefs = [
        { x: -1.05, col: [0.08, 0.58, 0.56, 1.0] },
        { x: 0.0, col: [0.90, 0.62, 0.16, 1.0] },
        { x: 1.05, col: [0.84, 0.36, 0.30, 1.0] }
      ];
      matDefs.forEach(function (md) {
        var mp = bmPt(md.x, 0.295, -1.55);
        mb.addBox(mp[0], bY + 0.295, mp[2], 0.62, 0.018, 1.72, bYaw, md.col, 0, [0.12, 0.16, 0.18, 0.45]);
      });
      if (mb.catalog) mb.catalog.end('yoga-bambu-stage');

      // 3) Real Paraíso Bamboo Vault: Fanning Tree-Arch Ribs + Star-Net (Hexagonal Kagome Web) Interlacing + Night Blue LED Rim Strip (bamboo-structure-night-view.jpeg!)
      function vaultHeightAt(uNorm, zCoord) {
        return 3.86 - (uNorm * uNorm) * 0.98 + Math.cos(zCoord * 0.42) * 0.12;
      }
      var nVaultZ = 8, nVaultU = 10;
      var ledCol = sun.isNight ? [0.42, 0.58, 1.0, 0.95] : [0.78, 0.84, 0.92, 0.25];
      for (var vz = 0; vz <= nVaultZ; vz++) {
        var zV0 = lerp(-4.25, 4.25, vz / nVaultZ);
        var isPortalArch = (vz === 0 || vz === 4 || vz === nVaultZ);
        for (var vu = 0; vu < nVaultU; vu++) {
          var uA = (vu / nVaultU) * 2 - 1, uB = ((vu + 1) / nVaultU) * 2 - 1;
          var xVA = uA * 2.68, xVB = uB * 2.68;
          var pVA = bmPt(xVA, vaultHeightAt(uA, zV0), zV0);
          var pVB = bmPt(xVB, vaultHeightAt(uB, zV0), zV0);
          // Transverse bamboo arch ribs (stouter on portals, slender ripa bundles in between!)
          mb.addBranch(pVA, pVB, isPortalArch ? 0.044 : 0.022, isPortalArch ? 0.044 : 0.022, 4, isPortalArch ? culmGold : ripaWarm);
          if (isPortalArch) {
            mb.addLine(bmPt(xVA, vaultHeightAt(uA, zV0) - 0.04, zV0), bmPt(xVB, vaultHeightAt(uB, zV0) - 0.04, zV0), ledCol);
          }

          if (vz < nVaultZ) {
            var zV1 = lerp(-4.25, 4.25, (vz + 1) / nVaultZ);
            var uMid = (uA + uB) * 0.5, zMid = (zV0 + zV1) * 0.5;
            var xMid = uMid * 2.68;
            var hMid = vaultHeightAt(uMid, zMid);
            var pCenter = bmPt(xMid, hMid + 0.015, zMid);
            var pNA = bmPt(xVA, vaultHeightAt(uA, zV1), zV1);
            var pNB = bmPt(xVB, vaultHeightAt(uB, zV1), zV1);
            var pMidZ0 = bmPt(xMid, vaultHeightAt(uMid, zV0), zV0);
            var pMidZ1 = bmPt(xMid, vaultHeightAt(uMid, zV1), zV1);
            var pMidX0 = bmPt(xVA, vaultHeightAt(uA, zMid), zMid);
            var pMidX1 = bmPt(xVB, vaultHeightAt(uB, zMid), zMid);
            // Reciprocal 6-pointed star-net kagome cell weaving (instead of plain X marks!)
            var starA = bmPt(lerp(xVA, xMid, 0.45), lerp(vaultHeightAt(uA, zV0), hMid, 0.45), lerp(zV0, zMid, 0.45));
            var starB = bmPt(lerp(xVB, xMid, 0.45), lerp(vaultHeightAt(uB, zV0), hMid, 0.45), lerp(zV0, zMid, 0.45));
            var starC = bmPt(lerp(xVB, xMid, 0.45), lerp(vaultHeightAt(uB, zV1), hMid, 0.45), lerp(zV1, zMid, 0.45));
            var starD = bmPt(lerp(xVA, xMid, 0.45), lerp(vaultHeightAt(uA, zV1), hMid, 0.45), lerp(zV1, zMid, 0.45));
            // Inner diamond-star ring
            mb.addLine(pMidZ0, pMidX1, ripaWarm);
            mb.addLine(pMidX1, pMidZ1, ripaDark);
            mb.addLine(pMidZ1, pMidX0, ripaWarm);
            mb.addLine(pMidX0, pMidZ0, ripaDark);
            // Radiating star spokes meeting at a woven reciprocal inner ring
            mb.addLine(starA, pMidZ0, culmGold);
            mb.addLine(starB, pMidX1, culmGold);
            mb.addLine(starC, pMidZ1, culmGold);
            mb.addLine(starD, pMidX0, culmGold);
            mb.addLine(starA, pCenter, ripaWarm);
            mb.addLine(starB, pCenter, ripaWarm);
            mb.addLine(starC, pCenter, ripaWarm);
            mb.addLine(starD, pCenter, ripaWarm);
            if (vu === 0 || vu === nVaultU - 1) {
              mb.addBranch(pVA, pNA, 0.024, 0.024, 3, ripaDark);
              mb.addLine(bmPt(xVA, vaultHeightAt(uA, zV0) - 0.04, zV0), bmPt(xVA, vaultHeightAt(uA, zV1) - 0.04, zV1), ledCol);
            }
          }
        }
      }
      // Signature radiating fan-tree ribs rising gracefully from both side columns (visible in bamboo-structure-night-view.jpeg!)
      [-2.48, 2.48].forEach(function (fanX) {
        var fanBase = bmPt(fanX, 1.35, 0.0);
        for (var fi = -4; fi <= 4; fi++) {
          var fz = fi * 0.65;
          var fu = (fanX / 2.68) * 0.72;
          var fTop = bmPt(fu * 2.68, vaultHeightAt(fu, fz), fz);
          mb.addBranch(fanBase, fTop, 0.020, 0.014, 3, culmGold);
        }
      });
      // 4) Sculptural Crown of Raw Projecting Diagonal Bamboo Ripa Tips jutting 35-65cm above the arch rim against the sky (uploaded_media_2!)
      for (var rtIdx = 0; rtIdx < 22; rtIdx++) {
        var uTip = -0.82 + (rtIdx / 21) * 1.64;
        var zTip = (rtIdx % 3 === 0) ? -4.18 : ((rtIdx % 3 === 1) ? -2.85 + (rtIdx % 5) * 1.35 : 4.10 - (rtIdx % 4) * 1.6);
        var baseTipY = vaultHeightAt(uTip, zTip);
        var tiltX = ((rtIdx % 2 === 0) ? 0.24 : -0.24) + uTip * 0.14;
        var tiltZ = ((rtIdx % 3 === 0) ? -0.18 : 0.16);
        var tipLen = 0.42 + (rtIdx % 3) * 0.11;
        mb.addBranch(
          bmPt(uTip * 2.62, baseTipY - 0.08, zTip),
          bmPt(uTip * 2.62 + tiltX, baseTipY + tipLen, zTip + tiltZ),
          0.015, 0.009, 3, (rtIdx % 2 === 0) ? ripaDark : ripaWarm
        );
      }

      // Helper for grounded, properly yaw-aligned gabled/hipped roofs (never pokes unrotated corners into neighbor areas!)
      function addAlignedPitchedRoof(cx, yEave, cz, sx, sz, ridgeH, rotY, roofCol) {
        var hx = sx * 0.5, hz = sz * 0.5;
        var cR = Math.cos(rotY), sR = Math.sin(rotY);
        function rPt(lx, ly, lz) {
          return [cx + lx * cR - lz * sR, yEave + ly, cz + lx * sR + lz * cR];
        }
        var e00 = rPt(-hx, 0, -hz), e10 = rPt(hx, 0, -hz), e11 = rPt(hx, 0, hz), e01 = rPt(-hx, 0, hz);
        var p0 = rPt(-hx * 0.45, ridgeH, 0), p1 = rPt(hx * 0.45, ridgeH, 0);
        mb.addQuad(e00, e10, p1, p0, roofCol, 25); // North slope
        mb.addQuad(e11, e01, p0, p1, roofCol, 25); // South slope
        mb.addTri(e10, e11, p1, roofCol, 25);      // East hip
        mb.addTri(e01, e00, p0, roofCol, 25);      // West hip
        mb.addLine(p0, p1, ink);
        mb.addLine(e00, p0, ink); mb.addLine(e01, p0, ink);
        mb.addLine(e10, p1, ink); mb.addLine(e11, p1, ink);
      }

      // --- E. Ateliê (63.75, 10.9 • 5.00m Tall Bioconstructed Hall + Walk-In NW Stained-Glass Alcove + Chevron Facade + TWO MIRRORED WHITE GATES!) ---
      beginStruct('atelie', 63.75, 10.9);
      //     Calibrated 1:1 from 10cm-grid LiDAR scan fogueira_e_parte_dentro_atelie_17_48_56 + workshop photos:
      //     - Total ridge height = exact 5.00 m above the 2.40 m workshop concrete slab (peak y = 7.40 m)
      //     - SE Entrance Facade (lx = +3.80): 3 horizontal-plank hardwood piers (2.80 m clear gate height!), Center Pier carved 5-pointed wooden
      //       star-in-diamond + A-triangle crest relief, herringbone/chevron ("espinha-de-peixe") upper frieze, & TWO MIRRORED WHITE GATES
      //       (Left bay closed w/ right-hand pedestrian wicket door next to center pier; Right bay swung open horizontally overhead at y = 2.74 m!)
      //     - SW Side Wall: 2.15 m stacked-roof-tile masonry base + plastered slate-blue upper wall w/ TRUE SEE-THROUGH rectangular window cutout!
      //     - Walk-In Connected Interior ("parte_dentro_atelie" + "atelie_tools_and_benches"): main concrete hall opens seamlessly on the NE back side
      //       into the 1-story NW stained-glass & lutherie alcove (14-slat golden-pine door, glass-block & white-mullion windows, red tool cabinet,
      //       pine worktable), alongside the scanned rolling workbench, saw bench, miter saw, tool board, central disc sander, suspended wooden
      //       geodesic dome, bamboo bar w/ 3 stump stools, honeycomb glass-bottle wall & emerald bottle clerestory!
      var aCx = SCANNED_ATELIE.center.x, aCz = SCANNED_ATELIE.center.z, aYaw = SCANNED_ATELIE.yaw;
      var aY = computeTerrainElevation(aCx, aCz);
      var aCos = Math.cos(aYaw), aSin = Math.sin(aYaw);
      function aPt(lx, ly, lz) {
        return [aCx + lx * aCos - lz * aSin, aY + ly, aCz + lx * aSin + lz * aCos];
      }
      mb.addGroundShadowDisc(aCx, aCz, 5.6, sun.dir);

      var atConcreteFloor = [0.58, 0.56, 0.54, 1.0];
      var atTileWall = [0.56, 0.53, 0.50, 1.0];
      var atTileStripe = [0.69, 0.65, 0.60, 1.0];
      var atSlateUpper = [0.46, 0.53, 0.63, 1.0];
      var atWoodPier = [0.56, 0.39, 0.24, 1.0];
      var atWoodChevronA = [0.58, 0.40, 0.23, 1.0];
      var atWoodChevronB = [0.45, 0.29, 0.16, 1.0];
      var gateWhite = [0.94, 0.95, 0.93, 1.0];

      // 1) Continuous Smooth Concrete Workshop Floor, Connected Walk-In NW Alcove Slab & Covered Front Apron
      var flCenter = aPt(0.50, -0.14, 0.0);
      mb.addBox(flCenter[0], aY - 0.14, flCenter[2], 8.70, 0.18, 7.90, aYaw, atConcreteFloor, 0);
      var nwAlcoveFl = aPt(-5.05, -0.14, -1.78);
      mb.addBox(nwAlcoveFl[0], aY - 0.14, nwAlcoveFl[2], 2.75, 0.18, 3.88, aYaw, atConcreteFloor, 0);

      // 2) SW Side Wall (lz = +3.84, facing Circolozao — calibrated from atelie_sw_wall_ext_10cm.jpg):
      //    2.15 m Stacked-Roof-Tile Base + Twin Shutters + Plastered Slate-Blue Upper Wall (2.15..3.88 m) w/ TRUE SEE-THROUGH Window Cutout!
      var swWallMid = aPt(0, 0, 3.84);
      mb.addBox(swWallMid[0], aY, swWallMid[2], 7.62, 2.15, 0.20, aYaw, atTileWall, 0, ink);
      for (var swC = 0; swC < 7; swC++) {
        mb.addBox(swWallMid[0], aY + 0.16 + swC * 0.28, swWallMid[2], 7.68, 0.05, 0.25, aYaw, atTileStripe, 0);
      }
      // Subdivided plastered slate-blue upper wall around true see-through cutout lx in [-0.85, +0.55], ly in [2.95, 3.75]
      var swUpBandBot = aPt(0.0, 2.15, 3.84), swUpBandTop = aPt(0.0, 3.75, 3.84);
      var swUpLeft = aPt(-2.33, 2.95, 3.84), swUpRight = aPt(2.18, 2.95, 3.84);
      mb.addBox(swUpBandBot[0], aY + 2.15, swUpBandBot[2], 7.64, 0.80, 0.18, aYaw, atSlateUpper, 0, ink);
      mb.addBox(swUpBandTop[0], aY + 3.75, swUpBandTop[2], 7.64, 0.14, 0.18, aYaw, atSlateUpper, 0, ink);
      mb.addBox(swUpLeft[0],  aY + 2.95, swUpLeft[2],  2.96, 0.80, 0.18, aYaw, atSlateUpper, 0);
      mb.addBox(swUpRight[0], aY + 2.95, swUpRight[2], 3.26, 0.80, 0.18, aYaw, atSlateUpper, 0);
      mb.addLine(aPt(-0.85, 2.95, 3.94), aPt(0.55, 2.95, 3.94), whiteFrame);
      mb.addLine(aPt(-0.85, 3.75, 3.94), aPt(0.55, 3.75, 3.94), whiteFrame);
      mb.addLine(aPt(-0.85, 2.95, 3.94), aPt(-0.85, 3.75, 3.94), whiteFrame);
      mb.addLine(aPt(0.55, 2.95, 3.94),  aPt(0.55, 3.75, 3.94),  whiteFrame);
      deferredWindowQuads.push([
        aPt(-0.83, 2.97, 3.84), aPt(0.53, 2.97, 3.84),
        aPt(0.53, 3.73, 3.84),  aPt(-0.83, 3.73, 3.84),
        seeThroughGlassCol, glassFlag
      ]);
      var swShutterA = aPt(-2.05, 0.45, 3.96), swShutterB = aPt(0.55, 0.45, 3.96), driftLog = aPt(-0.5, 0.14, 4.32);
      mb.addBox(swShutterA[0], aY + 0.44, swShutterA[2], 1.48, 1.32, 0.09, aYaw, [0.68, 0.52, 0.50, 1.0], 0, woodWarm);
      mb.addBox(swShutterB[0], aY + 0.44, swShutterB[2], 1.56, 1.32, 0.09, aYaw, [0.68, 0.52, 0.50, 1.0], 0, woodWarm);
      // Glowing 3D Mother Mandala ("Mandala Mãe" — sculpted multi-ring 3D sacred lotus wheel!) hung in the open SW interior wall bay (lx=-0.85, ly=1.56, lz=3.68, r=0.88m)
      // Stationary outer carved wooden bezel + live-rotating 60-FPS 3D sacred lotus wheel (`uOrigin.w == 7.0`) spinnable with [R] even outside Game Mode!
      var mpCx = -0.85, mpCy = 1.56, mpCz = 3.68, mpR = 0.88, mpSegs = 24;
      var mpWoodCol = [0.46, 0.28, 0.14, 1.0];
      var mpGoldGlow = [0.99, 0.82, 0.30, 1.0];
      var mpTealGlow = [0.18, 0.86, 0.78, 1.0];
      var mpRubyGlow = [0.92, 0.32, 0.48, 1.0];
      var mpVioletGlow = [0.66, 0.38, 0.94, 1.0];
      var mpDeepCore = [0.11, 0.14, 0.26, 1.0];
      var mpCenter = aPt(mpCx, mpCy, mpCz - 0.035);
      var mpHubApex = aPt(mpCx, mpCy, mpCz - 0.072);
      // 1) Stationary carved hardwood outer wall bezel with golden inlays
      for (var mpb = 0; mpb < mpSegs; mpb++) {
        var ba0 = (mpb / mpSegs) * Math.PI * 2;
        var ba1 = ((mpb + 1) / mpSegs) * Math.PI * 2;
        var bIn0 = aPt(mpCx + Math.cos(ba0) * mpR * 0.94, mpCy + Math.sin(ba0) * mpR * 0.94, mpCz - 0.030);
        var bIn1 = aPt(mpCx + Math.cos(ba1) * mpR * 0.94, mpCy + Math.sin(ba1) * mpR * 0.94, mpCz - 0.030);
        var bOut0 = aPt(mpCx + Math.cos(ba0) * (mpR + 0.09), mpCy + Math.sin(ba0) * (mpR + 0.09), mpCz - 0.064);
        var bOut1 = aPt(mpCx + Math.cos(ba1) * (mpR + 0.09), mpCy + Math.sin(ba1) * (mpR + 0.09), mpCz - 0.064);
        mb.addQuad(bIn0, bIn1, bOut1, bOut0, mpb % 2 === 0 ? mpWoodCol : mpGoldGlow, mpb % 2 === 0 ? 0 : 2.0);
        mb.addQuad(bIn1, bIn0, bOut0, bOut1, mpb % 2 === 0 ? mpWoodCol : mpGoldGlow, mpb % 2 === 0 ? 0 : 2.0);
      }
      // 2) Live-Rotating Sculpted 3D Inner Sacred-Geometry Mandala Wheel (recorded in mandalaWheelSpec!)
      var mwTri0 = groundTriVertOff + (mb.triData.length / 11);
      for (var mps = 0; mps < mpSegs; mps++) {
        var ma0 = (mps / mpSegs) * Math.PI * 2;
        var ma1 = ((mps + 1) / mpSegs) * Math.PI * 2;
        var maMid = (ma0 + ma1) * 0.5;
        var pJewel0 = aPt(mpCx + Math.cos(ma0) * mpR * 0.13, mpCy + Math.sin(ma0) * mpR * 0.13, mpCz - 0.056);
        var pJewel1 = aPt(mpCx + Math.cos(ma1) * mpR * 0.13, mpCy + Math.sin(ma1) * mpR * 0.13, mpCz - 0.056);
        var pCore0 = aPt(mpCx + Math.cos(ma0) * mpR * 0.28, mpCy + Math.sin(ma0) * mpR * 0.28, mpCz - 0.048);
        var pCore1 = aPt(mpCx + Math.cos(ma1) * mpR * 0.28, mpCy + Math.sin(ma1) * mpR * 0.28, mpCz - 0.048);
        var pStarTip = aPt(mpCx + Math.cos(maMid) * mpR * 0.44, mpCy + Math.sin(maMid) * mpR * 0.44, mpCz - 0.060);
        var pMid0 = aPt(mpCx + Math.cos(ma0) * mpR * 0.58, mpCy + Math.sin(ma0) * mpR * 0.58, mpCz - 0.042);
        var pMid1 = aPt(mpCx + Math.cos(ma1) * mpR * 0.58, mpCy + Math.sin(ma1) * mpR * 0.58, mpCz - 0.042);
        var pTip = aPt(mpCx + Math.cos(maMid) * mpR * 0.91, mpCy + Math.sin(maMid) * mpR * 0.91, mpCz - 0.054);
        var pIn0 = aPt(mpCx + Math.cos(ma0) * mpR * 0.935, mpCy + Math.sin(ma0) * mpR * 0.935, mpCz - 0.033);
        var pIn1 = aPt(mpCx + Math.cos(ma1) * mpR * 0.935, mpCy + Math.sin(ma1) * mpR * 0.935, mpCz - 0.033);
        // Deep indigo backing disc
        mb.addTri(mpCenter, pIn1, pIn0, mpDeepCore, 0);
        mb.addTri(mpCenter, pIn0, pIn1, mpDeepCore, 0);
        // Raised central 3D gem cone + 12-star sunburst core
        mb.addTri(mpHubApex, pJewel1, pJewel0, (mps % 2 === 0) ? mpGoldGlow : [1.0, 0.96, 0.80, 1.0], 2.0);
        mb.addTri(mpHubApex, pJewel0, pJewel1, (mps % 2 === 0) ? mpGoldGlow : [1.0, 0.96, 0.80, 1.0], 2.0);
        mb.addQuad(pJewel0, pJewel1, pCore1, pCore0, (mps % 2 === 0) ? mpRubyGlow : mpVioletGlow, 2.0);
        mb.addQuad(pJewel1, pJewel0, pCore0, pCore1, (mps % 2 === 0) ? mpRubyGlow : mpVioletGlow, 2.0);
        // Sculpted middle Sri-Yantra star points + color-alternating filigree ring
        mb.addQuad(pCore0, pCore1, pMid1, pMid0, (mps % 3 === 0) ? mpTealGlow : ((mps % 3 === 1) ? mpRubyGlow : mpVioletGlow), 2.0);
        mb.addQuad(pCore1, pCore0, pMid0, pMid1, (mps % 3 === 0) ? mpTealGlow : ((mps % 3 === 1) ? mpRubyGlow : mpVioletGlow), 2.0);
        mb.addTri(pCore0, pCore1, pStarTip, mpGoldGlow, 2.0);
        mb.addTri(pCore1, pCore0, pStarTip, mpGoldGlow, 2.0);
        // Outer 24 sculpted pointed lotus petals
        var outerPetalCol = (mps % 4 === 0) ? mpGoldGlow : ((mps % 4 === 1) ? mpTealGlow : ((mps % 4 === 2) ? mpRubyGlow : mpVioletGlow));
        mb.addTri(pMid0, pMid1, pTip, outerPetalCol, 2.0);
        mb.addTri(pMid1, pMid0, pTip, outerPetalCol, 2.0);
      }
      mandalaWheelSpec = {
        start: mwTri0,
        end: groundTriVertOff + (mb.triData.length / 11),
        x: mpCenter[0],
        y: mpCenter[1],
        z: mpCenter[2],
        nx: Math.sin(aYaw),
        nz: -Math.cos(aYaw),
        r: mpR + 0.25
      };
      mb.addBranch(aPt(-1.9, 0.16, 4.35), aPt(1.2, 0.22, 4.25), 0.15, 0.11, 5, [0.60, 0.52, 0.44, 1.0]);
      mb.addBranch(driftLog, [driftLog[0], aY + 0.90, driftLog[2]], 0.11, 0.06, 4, [0.60, 0.52, 0.44, 1.0]);

      // 3) NE Side Wall (lz = -3.84, facing Limite Oeste Banana Grove — atelie_interior_ne_10cm.jpg):
      //    2.15 m Stacked-Roof-Tile Base + Casement Window + GIANT Full-Span Upper Panoramic Window (y = 2.20..3.76 m)!
      var neWallMid = aPt(0, 0, -3.84);
      mb.addBox(neWallMid[0], aY, neWallMid[2], 7.62, 2.15, 0.20, aYaw, atTileWall, 0, ink);
      for (var neC = 0; neC < 7; neC++) {
        mb.addBox(neWallMid[0], aY + 0.16 + neC * 0.28, neWallMid[2], 7.68, 0.05, 0.25, aYaw, atTileStripe, 0);
      }
      var neLowWin = aPt(1.25, 0.52, -3.84);
      mb.addBox(neLowWin[0], aY + 0.48, neLowWin[2], 2.35, 1.32, 0.24, aYaw, [0.46, 0.35, 0.30, 1.0], 0, woodWarm);
      var nePostBack = aPt(-3.65, 2.15, -3.84), nePostFront = aPt(3.65, 2.15, -3.84), neTopBeam = aPt(0, 3.72, -3.84);
      mb.addBox(nePostBack[0], aY + 2.15, nePostBack[2], 0.32, 1.70, 0.18, aYaw, atWoodPier, 0);
      mb.addBox(nePostFront[0], aY + 2.15, nePostFront[2], 0.32, 1.70, 0.18, aYaw, atWoodPier, 0);
      mb.addBox(neTopBeam[0], aY + 3.70, neTopBeam[2], 7.62, 0.16, 0.18, aYaw, woodDark, 0);
      deferredDomeFilmTris.push([aPt(-3.45, 2.18, -3.84), aPt(3.45, 2.18, -3.84), aPt(3.45, 3.70, -3.84), [0.58, 0.80, 0.72, 0.34], glassFlag]);
      deferredDomeFilmTris.push([aPt(-3.45, 2.18, -3.84), aPt(3.45, 3.70, -3.84), aPt(-3.45, 3.70, -3.84), [0.58, 0.80, 0.72, 0.34], glassFlag]);

      // 4) NW Back Partition (lx = -3.74) & WALK-IN CONNECTED NW STAINED-GLASS / LUTHERIE ALCOVE (lx = -6.32..-3.74, lz = -3.65..+0.12!):
      //    - Left/SW Half (lz = +0.12..+3.90): Solid masonry/bottle back wall w/ Honeycomb Glass-Bottle Wall + Emerald Bottle Clerestory + Bamboo Bar!
      //    - Right/NE Half (lz = -3.65..+0.12): WIDE OPEN 2.80 m PORTAL straight into the NW Inner Workshop Room (atelie_interior_nw_10cm.jpg)!
      var nwSwHalf = aPt(-3.74, 0, 2.00);
      mb.addBox(nwSwHalf[0], aY, nwSwHalf[2], 0.20, 2.82, 3.78, aYaw, [0.40, 0.32, 0.24, 1.0], 0, ink);
      var nwUpperHeader = aPt(-3.74, 2.82, 0.0);
      mb.addBox(nwUpperHeader[0], aY + 2.82, nwUpperHeader[2], 0.20, 1.06, 7.82, aYaw, [0.42, 0.31, 0.21, 1.0], 0, ink);
      mb.addTri(aPt(-3.63, 3.86, -3.90), aPt(-3.63, 3.86, 3.90), aPt(-3.63, 4.96, 0.0), [0.42, 0.30, 0.20, 1.0], 0);
      mb.addTri(aPt(-3.84, 3.86, 3.90), aPt(-3.84, 3.86, -3.90), aPt(-3.84, 4.96, 0.0), [0.42, 0.30, 0.20, 1.0], 0);

      var bottleGlow = sun.isNight ? [0.22, 0.96, 0.56, 0.98] : [0.18, 0.76, 0.44, 0.95];
      var amberBottleGlow = sun.isNight ? [0.98, 0.82, 0.26, 0.98] : [0.88, 0.72, 0.22, 0.94];
      var bottleWallPos = aPt(-3.60, 0.15, 1.45);
      mb.addBox(bottleWallPos[0], aY + 0.15, bottleWallPos[2], 0.12, 1.85, 2.15, aYaw, [0.76, 0.84, 0.78, 1.0], 2.0);
      var greenRowPos = aPt(-3.58, 2.16, 1.85);
      mb.addBox(greenRowPos[0], aY + 2.16, greenRowPos[2], 0.12, 0.42, 2.55, aYaw, bottleGlow, 2.0);
      // Bamboo Bar Counter + 3 Sculpted Tree-Stump Stools
      var barCounter = aPt(-2.45, 0, 1.75);
      mb.addBox(barCounter[0], aY + 0.04, barCounter[2], 0.68, 0.98, 2.20, aYaw, [0.30, 0.46, 0.24, 1.0], 0, woodWarm);
      for (var ast = -1; ast <= 1; ast++) {
        var stP = aPt(-1.75, 0, 1.75 + ast * 0.68);
        mb.addCylinder(stP[0], aY + 0.04, stP[2], 0.13, 0.16, 0.56, 6, [0.68, 0.58, 0.44, 1.0], 0);
      }
      // Walk-In NW Inner Alcove Enclosure (lx = -6.32..-3.74, lz = -3.65..+0.15, ceiling 2.82 m — scanned in atelie_interior_nw_10cm & ne_10cm!):
      var nwFarBack = aPt(-6.34, 0, -1.75);
      mb.addBox(nwFarBack[0], aY, nwFarBack[2], 0.18, 2.82, 3.84, aYaw, [0.68, 0.64, 0.58, 1.0], 0, ink);
      var nwAlcoveSwWall = aPt(-5.04, 0, 0.14);
      mb.addBox(nwAlcoveSwWall[0], aY, nwAlcoveSwWall[2], 2.62, 2.82, 0.16, aYaw, [0.62, 0.58, 0.52, 1.0], 0, ink);
      // 14-Slat Horizontal-Ribbed Golden-Pine Door / Lutherie Panel directly visible at back of open right bay (lx=-6.23, lz=-1.55, 0.92m x 2.08m!)
      var pineSlattedDoor = aPt(-6.22, 0.04, -1.52);
      mb.addBox(pineSlattedDoor[0], aY + 0.04, pineSlattedDoor[2], 0.08, 2.08, 0.94, aYaw, [0.76, 0.58, 0.34, 1.0], 0, woodDark);
      for (var psl = 0; psl < 14; psl++) {
        var ySlat = 0.12 + psl * 0.142;
        mb.addLine(aPt(-6.17, ySlat, -1.96), aPt(-6.17, ySlat, -1.08), [0.36, 0.23, 0.12, 0.85]);
      }
      // NE Alcove Wall (lz = -3.62) subdivided around 3 Scanned Luminous Windows (Green/Amber Glass-Block Mosaic + Two 6-Pane Casements, ly=1.12..1.96m!)
      var neAlcLow = aPt(-5.04, 0, -3.62), neAlcTop = aPt(-5.04, 1.96, -3.62);
      mb.addBox(neAlcLow[0], aY, neAlcLow[2], 2.62, 1.12, 0.16, aYaw, atTileWall, 0, ink);
      mb.addBox(neAlcTop[0], aY + 1.96, neAlcTop[2], 2.62, 0.86, 0.16, aYaw, [0.66, 0.63, 0.58, 1.0], 0, ink);
      var alcPillarsX = [-6.25, -5.58, -4.82, -3.92];
      for (var apx = 0; apx < alcPillarsX.length; apx++) {
        var apPos = aPt(alcPillarsX[apx], 1.12, -3.62);
        mb.addBox(apPos[0], aY + 1.12, apPos[2], 0.20, 0.84, 0.16, aYaw, [0.66, 0.63, 0.58, 1.0], 0);
      }
      // Bay 1 (lx = -6.12..-5.68): 3x3 Glowing Green & Amber Stained/Bottle Glass-Block Grid!
      for (var gbR2 = 0; gbR2 < 3; gbR2++) {
        for (var gbC2 = 0; gbC2 < 3; gbC2++) {
          var gxBlk = -6.06 + gbC2 * 0.16, gyBlk = 1.24 + gbR2 * 0.25;
          var blkPos = aPt(gxBlk, gyBlk, -3.60);
          var blkCol = ((gbR2 + gbC2) % 2 === 0) ? bottleGlow : amberBottleGlow;
          mb.addBox(blkPos[0], aY + gyBlk, blkPos[2], 0.12, 0.20, 0.08, aYaw, blkCol, 2.0);
        }
      }
      // Bays 2 & 3 (lx = -5.46..-4.94 & -4.70..-4.04): True See-Through White-Mullion Casement Windows!
      var alcWins = [[-5.46, -4.94], [-4.70, -4.04]];
      for (var awi = 0; awi < alcWins.length; awi++) {
        var aw0 = alcWins[awi][0], aw1 = alcWins[awi][1], awMid = (aw0 + aw1) * 0.5;
        mb.addLine(aPt(aw0, 1.14, -3.53), aPt(aw1, 1.14, -3.53), whiteFrame);
        mb.addLine(aPt(aw0, 1.94, -3.53), aPt(aw1, 1.94, -3.53), whiteFrame);
        mb.addLine(aPt(awMid, 1.14, -3.53), aPt(awMid, 1.94, -3.53), whiteFrame);
        mb.addLine(aPt(aw0, 1.54, -3.53), aPt(aw1, 1.54, -3.53), whiteFrame);
        deferredWindowQuads.push([
          aPt(aw0, 1.15, -3.62), aPt(aw1, 1.15, -3.62),
          aPt(aw1, 1.93, -3.62), aPt(aw0, 1.93, -3.62),
          seeThroughGlassCol, glassFlag
        ]);
      }
      // Bright Red Tool Cabinet (lx = -5.55, lz = -3.25) & Auxiliary Pine Lutherie Table (lx = -4.55, lz = -3.18 — atelie_interior_ne_10cm.jpg!)
      var redCab = aPt(-5.55, 0.04, -3.26);
      mb.addBox(redCab[0], aY + 0.04, redCab[2], 0.48, 1.12, 0.44, aYaw, [0.78, 0.18, 0.16, 1.0], 0, ink);
      var auxTable = aPt(-4.58, 0.74, -3.18);
      mb.addBox(auxTable[0], aY + 0.74, auxTable[2], 1.10, 0.07, 0.58, aYaw, woodWarm, 0, woodDark);
      mb.addBox(aPt(-5.02, 0.02, -3.18)[0], aY + 0.02, aPt(-5.02, 0.02, -3.18)[2], 0.08, 0.72, 0.50, aYaw, woodDark, 0);
      mb.addBox(aPt(-4.12, 0.02, -3.18)[0], aY + 0.02, aPt(-4.12, 0.02, -3.18)[2], 0.08, 0.72, 0.50, aYaw, woodDark, 0);
      // Sloped NW Alcove Roof & Soffit (lx = -6.55..-3.74, lz = -3.85..+0.30, y = 2.82..3.26 m) + SW Rear Storage Wing (lx = -5.45..-3.74, lz = +0.25..+3.10)
      mb.addQuad(aPt(-6.55, 2.82, -3.85), aPt(-3.72, 3.24, -3.85), aPt(-3.72, 3.24, 0.30), aPt(-6.55, 2.82, 0.30), [0.33, 0.35, 0.37, 1.0], 0);
      mb.addQuad(aPt(-3.72, 3.18, -3.82), aPt(-6.50, 2.78, -3.82), aPt(-6.50, 2.78, 0.26), aPt(-3.72, 3.18, 0.26), [0.58, 0.43, 0.27, 1.0], 0);
      var swRearLean = aPt(-4.62, 0, 1.72);
      mb.addBox(swRearLean[0], aY, swRearLean[2], 1.76, 2.24, 2.88, aYaw, atTileWall, 0, ink);
      var emeraldWall = sun.isNight ? [0.18, 0.92, 0.55, 0.95] : [0.14, 0.68, 0.45, 0.92];
      mb.addBox(swRearLean[0], aY + 2.24, swRearLean[2], 1.72, 0.42, 2.82, aYaw, emeraldWall, sun.isNight ? 2.0 : 0.0, ink);
      mb.addQuad(aPt(-5.65, 2.68, 0.25), aPt(-3.72, 3.05, 0.25), aPt(-3.72, 3.05, 3.25), aPt(-5.65, 2.68, 3.25), [0.33, 0.35, 0.37, 1.0], 0);

      // Warm Linen / Sunset-Tinted Projection Screen hung high on the back truss above the NW alcove portal + 10cm-scanned Ateliê workstations!
      var projScreen = aPt(-3.52, 2.86, -1.55);
      var atTw = clamp(Number(sun.twilightGlow) || 0, 0, 1);
      var atDeepN = clamp(((Number(sun.nightBlend) || 0) - atTw * 0.65) / 0.55, 0, 1);
      var atProjCol = [
        lerp(lerp(0.84, 0.66, atTw), 0.16, atDeepN),
        lerp(lerp(0.80, 0.43, atTw), 0.20, atDeepN),
        lerp(lerp(0.74, 0.38, atTw), 0.28, atDeepN),
        1.0
      ];
      mb.addBox(projScreen[0], aY + 2.86, projScreen[2], 0.08, 1.18, 2.65, aYaw, atProjCol, 0, ink);
      drawAtelieWorkshop(mb, aPt, aYaw);

      // Sculpted Ateliê Wooden Slit Drum (Tambor de Língua — 4 tonal wooden tongues!) right on the workshop side bench
      if (mb.catalog) mb.catalog.begin('tambor-lingua-atelie');
      var sdPos = aPt(-1.95, 0.78, -2.55);
      var sdStand = aPt(-1.95, 0.02, -2.55);
      mb.addBox(sdStand[0], aY + 0.02, sdStand[2], 0.92, 0.72, 0.46, aYaw, [0.36, 0.24, 0.14, 1.0], 0, ink);
      mb.addBox(sdPos[0], aY + 0.76, sdPos[2], 0.78, 0.18, 0.34, aYaw, [0.58, 0.37, 0.20, 1.0], 0, ink);
      var sdTongueCols = [
        [0.86, 0.48, 0.20, 1.0],
        [0.92, 0.68, 0.22, 1.0],
        [0.34, 0.74, 0.56, 1.0],
        [0.32, 0.60, 0.86, 1.0]
      ];
      for (var sdt = 0; sdt < 4; sdt++) {
        var dtX = -0.255 + sdt * 0.17;
        var dtLen = 0.23 - sdt * 0.025;
        var tp = aPt(-1.95 + dtX, 0.945, -2.55);
        mb.addBox(tp[0], aY + 0.945, tp[2], 0.13, 0.028, dtLen, aYaw, sdTongueCols[sdt], 2.0, ink);
      }
      if (mb.catalog) mb.catalog.end('tambor-lingua-atelie');

      // Yellow Shop-Vac & Air Compressor in the open back-SW corner behind the saw bench
      var shopVacPos = aPt(-1.78, 0.04, 3.38);
      mb.addCylinder(shopVacPos[0], aY + 0.04, shopVacPos[2], 0.19, 0.18, 0.34, 8, [0.94, 0.76, 0.10, 1.0], 0);
      mb.addCylinder(shopVacPos[0], aY + 0.38, shopVacPos[2], 0.19, 0.15, 0.10, 8, [0.15, 0.16, 0.18, 1.0], 0);
      mb.addBranch(aPt(-2.22, 0.16, 3.38), aPt(-1.98, 0.16, 3.38), 0.13, 0.13, 6, [0.74, 0.77, 0.80, 1.0]);

      // Scanned Upright Sculptural Raw Live-Edge Hardwood Slabs leaning inside the Open Right Pier (atelie_se_facade_10cm.jpg)
      mb.addBranch(aPt(3.38, 0.02, -3.05), aPt(3.48, 1.72, -2.92), 0.15, 0.12, 4, [0.68, 0.43, 0.25, 1.0]);
      mb.addBranch(aPt(3.18, 0.02, -3.22), aPt(3.26, 1.48, -3.12), 0.12, 0.09, 4, [0.52, 0.33, 0.19, 1.0]);
      // Suspended Wooden Geodesic Polyhedron Chandelier ("Domo Geodésico Suspenso") hanging from the 5.0m ceiling rafters!
      var chandelierC = aPt(0.35, 3.36, -0.95);
      mb.addLine(aPt(0.35, 4.75, -0.95), chandelierC, [0.76, 0.58, 0.34, 0.9]);
      for (var gch = 0; gch < 6; gch++) {
        var ga0 = (gch / 6) * Math.PI * 2, ga1 = ((gch + 1) / 6) * Math.PI * 2;
        var gp0 = [chandelierC[0] + Math.cos(ga0) * 0.62, chandelierC[1], chandelierC[2] + Math.sin(ga0) * 0.62];
        var gp1 = [chandelierC[0] + Math.cos(ga1) * 0.62, chandelierC[1], chandelierC[2] + Math.sin(ga1) * 0.62];
        var gpTop = [chandelierC[0] + Math.cos(ga0) * 0.38, chandelierC[1] + 0.42, chandelierC[2] + Math.sin(ga0) * 0.38];
        var gpBot = [chandelierC[0] + Math.cos(ga0) * 0.38, chandelierC[1] - 0.38, chandelierC[2] + Math.sin(ga0) * 0.38];
        mb.addBranch(gp0, gp1, 0.025, 0.025, 4, [0.74, 0.54, 0.30, 1.0]);
        mb.addBranch(gp0, gpTop, 0.022, 0.022, 4, [0.74, 0.54, 0.30, 1.0]);
        mb.addBranch(gp0, gpBot, 0.022, 0.022, 4, [0.74, 0.54, 0.30, 1.0]);
      }

      // 5) MAIN SE ENTRANCE FACADE (lx = +3.80, calibrated to 10cm ruler in atelie_se_facade_10cm.jpg!):
      //    - 3 Horizontal-Plank Hardwood Piers (2.80 m tall clear gate bays: Left lz=+3.35..+3.92, Center lz=-0.30..+0.30, Right lz=-3.92..-3.35)
      var pierConfigs = [
        { zMid: 3.64,  zSpan: 0.56 }, // Left pier (SW)
        { zMid: 0.00,  zSpan: 0.60 }, // Center pier between the two mirrored 3.00 m gates
        { zMid: -3.64, zSpan: 0.56 }  // Right pier (NE)
      ];
      for (var api = 0; api < pierConfigs.length; api++) {
        var pc = pierConfigs[api];
        var pMid = aPt(3.78, 0, pc.zMid);
        mb.addBox(pMid[0], aY, pMid[2], 0.24, 2.80, pc.zSpan, aYaw, atWoodPier, 0, ink);
        for (var plk = 1; plk <= 13; plk++) {
          var pyPlk = plk * 0.21;
          mb.addLine(aPt(3.91, pyPlk, pc.zMid - pc.zSpan * 0.48), aPt(3.91, pyPlk, pc.zMid + pc.zSpan * 0.48), [0.28, 0.18, 0.10, 0.72]);
        }
      }
      // Scanned Center Pier Carved Wooden Emblem (atelie_se_facade_10cm.jpg Y = 1.68..2.74 m!):
      //   1) Outer Carved Wooden Diamond / Lozenge Frame (ly = 1.68..2.30 m, width 0.56 m) enclosing a 5-Pointed Wooden Star (Pentagram)!
      //   2) Stacked Upper Carved A-Frame / Triangle Crest (ly = 2.30..2.74 m) directly crowning the diamond apex!
      var embColBright = [0.76, 0.55, 0.30, 1.0], embColWarm = [0.62, 0.41, 0.21, 1.0];
      var dCy = 1.99, dRx = 0.28, dRy = 0.31;
      mb.addBranch(aPt(3.92, dCy + dRy, 0.0), aPt(3.92, dCy, dRx),  0.022, 0.022, 3, embColBright);
      mb.addBranch(aPt(3.92, dCy, dRx),       aPt(3.92, dCy - dRy, 0.0), 0.022, 0.022, 3, embColWarm);
      mb.addBranch(aPt(3.92, dCy - dRy, 0.0), aPt(3.92, dCy, -dRx), 0.022, 0.022, 3, embColWarm);
      mb.addBranch(aPt(3.92, dCy, -dRx),      aPt(3.92, dCy + dRy, 0.0), 0.022, 0.022, 3, embColBright);
      // 5-pointed star (pentagram) wooden relief slats inside the Center Pier diamond!
      var starOrder = [0, 2, 4, 1, 3, 0];
      for (var stK = 0; stK < 5; stK++) {
        var saA = -Math.PI * 0.5 + (starOrder[stK] / 5) * Math.PI * 2;
        var saB = -Math.PI * 0.5 + (starOrder[stK + 1] / 5) * Math.PI * 2;
        mb.addBranch(
          aPt(3.93, dCy - Math.sin(saA) * 0.26, Math.cos(saA) * 0.25),
          aPt(3.93, dCy - Math.sin(saB) * 0.26, Math.cos(saB) * 0.25),
          0.017, 0.017, 3, embColBright
        );
      }
      // Crowning A-Triangle wooden crest above the diamond (ly = 2.30..2.74 m)
      mb.addBranch(aPt(3.92, 2.30, -0.24), aPt(3.92, 2.74, 0.0),  0.022, 0.020, 3, embColBright);
      mb.addBranch(aPt(3.92, 2.74, 0.0),   aPt(3.92, 2.30, 0.24), 0.022, 0.020, 3, embColBright);
      mb.addBranch(aPt(3.92, 2.34, -0.22), aPt(3.92, 2.34, 0.22), 0.018, 0.018, 3, embColWarm);

      // SW Workshop Rainwater Blue Barrel tucked neatly beside the Ateliê SW gutter corner (clear of the small ramp!)
      var atBarrelPos = aPt(3.35, 0.0, 4.16);
      mb.addCylinder(atBarrelPos[0], aY, atBarrelPos[2], 0.23, 0.24, 0.66, 8, [0.10, 0.44, 0.84, 1.0], 0);
      // Continuous Horizontal Hardwood Lintel Beam above the Twin 2.80 m Gates (y = 2.78..2.94 m)
      var lintelMid = aPt(3.78, 2.78, 0);
      mb.addBox(lintelMid[0], aY + 2.78, lintelMid[2], 0.24, 0.16, 7.84, aYaw, atWoodPier, 0, ink);

      //    - ICONIC CHEVRON / HERRINGBONE ("ESPINHA-DE-PEIXE") UPPER HARDWOOD FRIEZE & GABLE (y = 2.94 .. 3.94 m -> 5.00 m Ridge!)
      var friezeMid = aPt(3.76, 2.94, 0);
      mb.addBox(friezeMid[0], aY + 2.94, friezeMid[2], 0.18, 1.00, 7.82, aYaw, atWoodChevronA, 0, ink);
      mb.addTri(aPt(3.86, 3.94, 3.90), aPt(3.86, 3.94, -3.90), aPt(3.86, 4.94, 0.0), atWoodChevronB, 0);
      mb.addTri(aPt(3.66, 3.94, -3.90), aPt(3.66, 3.94, 3.90), aPt(3.66, 4.94, 0.0), atWoodChevronB, 0);
      var chevCols = [-2.92, -0.97, 0.97, 2.92];
      for (var chc = 0; chc < chevCols.length; chc++) {
        var czMid = chevCols[chc];
        for (var chvL = 0; chvL < 4; chvL++) {
          var yBaseV = 2.98 + chvL * 0.22;
          var yPeakV = Math.min(3.92, yBaseV + 0.42);
          var chevColLine = (chvL % 2 === 0) ? [0.30, 0.18, 0.09, 0.88] : [0.72, 0.52, 0.30, 0.85];
          mb.addBranch(aPt(3.88, yBaseV, czMid - 0.94), aPt(3.88, yPeakV, czMid), 0.022, 0.022, 3, chevColLine);
          mb.addBranch(aPt(3.88, yPeakV, czMid), aPt(3.88, yBaseV, czMid + 0.94), 0.022, 0.022, 3, chevColLine);
        }
      }
      var kneeZs = [-3.62, -1.15, 1.15, 3.62];
      for (var kn = 0; kn < kneeZs.length; kn++) {
        mb.addBranch(aPt(3.86, 2.84, kneeZs[kn]), aPt(4.92, 3.98, kneeZs[kn]), 0.055, 0.050, 4, woodWarm);
      }
      var porchBulbCol = sun.isNight ? [1.0, 0.88, 0.50, 1.0] : [0.98, 0.95, 0.85, 0.95];
      mb.addJewel(aPt(4.35, 3.74, -1.65)[0], aY + 3.74, aPt(4.35, 3.74, -1.65)[2], 0.055, 1.3, porchBulbCol, 2.0);
      mb.addJewel(aPt(4.35, 3.74, 1.65)[0], aY + 3.74, aPt(4.35, 3.74, 1.65)[2], 0.055, 1.3, porchBulbCol, 2.0);

      // 6) TWO MIRRORED WHITE VERTICAL-BAR BASCULATING GATES (each 3.02 m wide x 2.78 m tall — atelie_interior_nw_10cm.jpg!):
      //    - GATE A (Left/SW Bay, lz = +0.32 .. +3.35, recessed slightly at lx = +3.62): CLOSED white vertical-bar gate w/ 1.92 m mid-rail & wicket door next to Center Pier!
      var gLz0 = 0.32, gLz1 = 3.35, gH = 2.76, gRecX = 3.64;
      mb.addBranch(aPt(gRecX, 0.04, gLz0), aPt(gRecX, 0.04, gLz1), 0.032, 0.032, 4, gateWhite);
      mb.addBranch(aPt(gRecX, gH, gLz0),   aPt(gRecX, gH, gLz1),   0.036, 0.036, 4, gateWhite);
      mb.addBranch(aPt(gRecX, 1.92, gLz0), aPt(gRecX, 1.92, gLz1), 0.030, 0.030, 4, gateWhite);
      mb.addBranch(aPt(gRecX, 0.02, gLz0), aPt(gRecX, gH, gLz0),   0.036, 0.036, 4, gateWhite);
      mb.addBranch(aPt(gRecX, 0.02, gLz1), aPt(gRecX, gH, gLz1),   0.036, 0.036, 4, gateWhite);
      // Inner pedestrian wicket door stiles & latch (lz = +0.32 .. +1.06, y = 0.04 .. 1.92 m, right next to Center Pier!)
      mb.addBranch(aPt(gRecX + 0.01, 0.04, 1.06), aPt(gRecX + 0.01, 1.92, 1.06), 0.028, 0.028, 4, gateWhite);
      mb.addBox(aPt(gRecX + 0.03, 0.98, 1.00)[0], aY + 0.96, aPt(gRecX + 0.03, 0.98, 1.00)[2], 0.06, 0.14, 0.08, aYaw, gateWhite, 0);
      for (var gbL = 1; gbL < 18; gbL++) {
        var bzL = lerp(gLz0, gLz1, gbL / 18);
        mb.addBranch(aPt(gRecX, 0.04, bzL), aPt(gRecX, gH, bzL), 0.017, 0.017, 4, gateWhite);
      }

      //    - GATE B (Right/NE Bay, lz = -3.35 .. -0.32): MIRRORED TWIN GATE SWUNG OPEN HORIZONTALLY OVERHEAD at y = 2.72 m!
      var gRz0 = -3.35, gRz1 = -0.32;
      mb.addBranch(aPt(3.80, 0.02, gRz0), aPt(3.80, gH, gRz0), 0.036, 0.036, 4, gateWhite);
      mb.addBranch(aPt(3.80, 0.02, gRz1), aPt(3.80, gH, gRz1), 0.036, 0.036, 4, gateWhite);
      var openInX = 2.38, openOutX = 5.02, openMidX = (openInX + openOutX) * 0.5, openY = 2.72;
      mb.addBranch(aPt(openInX, openY, gRz0),  aPt(openInX, openY, gRz1),  0.034, 0.034, 4, gateWhite);
      mb.addBranch(aPt(openOutX, openY, gRz0), aPt(openOutX, openY, gRz1), 0.036, 0.036, 4, gateWhite);
      mb.addBranch(aPt(openMidX, openY, gRz0), aPt(openMidX, openY, gRz1), 0.030, 0.030, 4, gateWhite);
      mb.addBranch(aPt(openInX, openY, gRz0),  aPt(openOutX, openY, gRz0), 0.036, 0.036, 4, gateWhite);
      mb.addBranch(aPt(openInX, openY, gRz1),  aPt(openOutX, openY, gRz1), 0.036, 0.036, 4, gateWhite);
      mb.addBranch(aPt(openMidX, openY, -1.06), aPt(openOutX, openY, -1.06), 0.028, 0.028, 4, gateWhite);
      for (var gbR = 1; gbR < 18; gbR++) {
        var bzR = lerp(gRz0, gRz1, gbR / 18);
        mb.addBranch(aPt(openInX, openY, bzR), aPt(openOutX, openY, bzR), 0.017, 0.017, 4, gateWhite);
      }

      // 7) 5.00 m High Corrugated Fiber-Cement Gabled Roof + Warm Exposed Pine Rafter Underside Soffit!
      var rAtTop = [0.44, 0.45, 0.44, 1.0];
      var rAtSoffit = [0.58, 0.43, 0.27, 1.0];
      var rLx0 = -4.25, rLx1 = 5.18, rLz = 4.42, yAtEave = 3.88, yAtRidge = 5.00;
      mb.addQuad(aPt(rLx0, yAtEave, -rLz), aPt(rLx1, yAtEave, -rLz), aPt(rLx1, yAtRidge, 0), aPt(rLx0, yAtRidge, 0), rAtTop, 25);
      mb.addQuad(aPt(rLx1, yAtEave - 0.04, -rLz), aPt(rLx0, yAtEave - 0.04, -rLz), aPt(rLx0, yAtRidge - 0.05, 0), aPt(rLx1, yAtRidge - 0.05, 0), rAtSoffit, 28);
      mb.addQuad(aPt(rLx1, yAtEave, rLz), aPt(rLx0, yAtEave, rLz), aPt(rLx0, yAtRidge, 0), aPt(rLx1, yAtRidge, 0), rAtTop, 25);
      mb.addQuad(aPt(rLx0, yAtEave - 0.04, rLz), aPt(rLx1, yAtEave - 0.04, rLz), aPt(rLx1, yAtRidge - 0.05, 0), aPt(rLx0, yAtRidge - 0.05, 0), rAtSoffit, 28);
      mb.addLine(aPt(rLx0, yAtRidge + 0.01, 0), aPt(rLx1, yAtRidge + 0.01, 0), ink);
      for (var pur = -3; pur <= 3; pur++) {
        if (pur === 0) continue;
        var pzPur = (pur / 3) * (rLz - 0.35);
        var pyPur = lerp(yAtRidge - 0.08, yAtEave - 0.06, Math.abs(pur) / 3);
        mb.addBranch(aPt(3.80, pyPur, pzPur), aPt(rLx1 - 0.05, pyPur, pzPur), 0.04, 0.04, 4, woodWarm);
      }

      // --- E2. Circolozao • WIP Ø 5,04 m Old-Roof-Tile Dome + 5 TRUE SEE-THROUGH V-Keystone Sunburst Portholes + 28° ESE 180° U-Turn Bullnose Portal (66.00, 22.55!) ---
      beginStruct('tile-dome-wip', 66.0, 22.55);
      //     Recalibrated 1:1 from Dec-2026 UHD Drone Orthophoto + circolozao_17_48_56 10cm-ruler orthographic elevations:
      var tdCx = 66.0, tdCz = 22.55, tdR = 2.54, tdInnerR = 2.30, tdH = 1.86;
      var tdY = computeTerrainElevation(tdCx, tdCz); // 3.35 m terrace (+0.95 m above 2.40 m courtyard!)
      mb.addGroundShadowDisc(tdCx, tdCz, 2.98, sun.dir);
      mb.addCylinder(tdCx, tdY - 0.05, tdCz, tdInnerR + 0.04, tdInnerR + 0.04, 0.08, 32, [0.46, 0.27, 0.18, 1.0], 0);

      var tileMortarLight = [0.78, 0.76, 0.72, 1.0];
      var tileMortarShade = [0.67, 0.66, 0.62, 1.0];
      var tileLipClay = [0.72, 0.39, 0.22, 1.0];
      var tileLipBright = [0.79, 0.46, 0.27, 1.0];
      var tileWallClay = [0.60, 0.32, 0.19, 1.0];
      var tileInnerClay = [0.53, 0.30, 0.19, 1.0];

      // 72 sectors of 5° offset from +18.0° so sectors 0..3 span 18.0°..38.0° (exact 20° portal centered on 28.0° ESE!)
      var tdSegs = 72;
      var tdEntranceCenterDeg = 28.0;
      var tdBaseDeg = tdEntranceCenterDeg - 10.0; // 18.0° -> sectors 0..3 are the 20° clear walk-in portal!
      var tdPortholeAnglesDeg = [97.0, 151.0, 205.5, 264.0, 320.0];

      function isAngleInPortholeHole(midDeg) {
        for (var p = 0; p < tdPortholeAnglesDeg.length; p++) {
          var diff = Math.abs(((midDeg - tdPortholeAnglesDeg[p] + 540) % 360) - 180);
          if (diff < 5.1) return true;
        }
        return false;
      }

      function computeCrestHeightAtDeg(deg) {
        // Subtle hand-laid WIP crest profile from 05_centered_unrolled_exterior.png: gently peaks over sunburst arches & dips ~7 cm between bays
        var minDist = 180;
        for (var p = 0; p < tdPortholeAnglesDeg.length; p++) {
          var df = Math.abs(((deg - tdPortholeAnglesDeg[p] + 540) % 360) - 180);
          if (df < minDist) minDist = df;
        }
        var archLift = Math.max(0, 1 - minDist / 24) * 0.05;
        return tdH - 0.03 + archLift;
      }

      for (var tds = 0; tds < tdSegs; tds++) {
        var deg0 = tdBaseDeg + tds * 5.0;
        var deg1 = deg0 + 5.0;
        var midDeg = ((deg0 + deg1) * 0.5 + 360) % 360;
        if (Math.abs(((midDeg - tdEntranceCenterDeg + 540) % 360) - 180) < 10.5) continue;

        var ta0 = (deg0 * Math.PI) / 180;
        var ta1 = (deg1 * Math.PI) / 180;
        var cA0 = Math.cos(ta0), sA0 = Math.sin(ta0);
        var cA1 = Math.cos(ta1), sA1 = Math.sin(ta1);
        var isPorthole = isAngleInPortholeHole(midDeg);
        var segTopH = computeCrestHeightAtDeg(midDeg);
        var rTopOut = tdR - 0.05, rTopIn = tdInnerR - 0.03;
        var baseBotOff = -0.82;

        function addWallBand(yBotOff, yTopOff) {
          var f0 = clamp(Math.max(0, yBotOff) / tdH, 0, 1), f1 = clamp(Math.max(0, yTopOff) / tdH, 0, 1);
          var ro0 = lerp(tdR + 0.04, rTopOut, clamp((yBotOff + 0.82) / (tdH + 0.82), 0, 1));
          var ro1 = lerp(tdR + 0.04, rTopOut, clamp((yTopOff + 0.82) / (tdH + 0.82), 0, 1));
          var ri0 = lerp(tdInnerR, rTopIn, f0), ri1 = lerp(tdInnerR, rTopIn, f1);
          var yMidBand = (yBotOff + yTopOff) * 0.5;
          var coreOuterCol = (yMidBand < 0.82) ? tileMortarLight : tileWallClay;
          var coreInnerCol = (yMidBand < 0.82) ? tileMortarShade : tileInnerClay;
          // Outward-pointing normal (+cos A, 0, +sin A) requires winding (B1 -> B0 -> T0 -> T1)
          mb.addQuad(
            [tdCx + cA1 * ro0, tdY + yBotOff, tdCz + sA1 * ro0],
            [tdCx + cA0 * ro0, tdY + yBotOff, tdCz + sA0 * ro0],
            [tdCx + cA0 * ro1, tdY + yTopOff, tdCz + sA0 * ro1],
            [tdCx + cA1 * ro1, tdY + yTopOff, tdCz + sA1 * ro1],
            coreOuterCol, 0
          );
          if (yTopOff > 0.0) {
            var iy0 = Math.max(-0.04, yBotOff);
            // Inward-pointing normal (-cos A, 0, -sin A) requires winding (B0 -> B1 -> T1 -> T0)
            mb.addQuad(
              [tdCx + cA0 * ri0, tdY + iy0, tdCz + sA0 * ri0],
              [tdCx + cA1 * ri0, tdY + iy0, tdCz + sA1 * ri0],
              [tdCx + cA1 * ri1, tdY + yTopOff, tdCz + sA1 * ri1],
              [tdCx + cA0 * ri1, tdY + yTopOff, tdCz + sA0 * ri1],
              coreInnerCol, 0
            );
          }
          var nCourses = Math.max(1, Math.round((yTopOff - yBotOff) / 0.088));
          for (var cr = 0; cr < nCourses; cr++) {
            var yc = yBotOff + (cr + 0.5) * ((yTopOff - yBotOff) / nCourses);
            var rc = lerp(tdR + 0.04, rTopOut, clamp((yc + 0.82) / (tdH + 0.82), 0, 1)) + ((cr % 2 === 0) ? 0.024 : 0.012);
            var ledgeCol = (yc < 0.82)
              ? ((cr % 3 === 0) ? [0.72, 0.58, 0.48, 1.0] : ((cr % 2 === 0) ? tileMortarLight : tileMortarShade))
              : (((cr + tds) % 3 === 0) ? tileLipBright : ((cr % 2 === 0) ? tileLipClay : [0.64, 0.34, 0.19, 1.0]));
            mb.addQuad(
              [tdCx + cA1 * rc, tdY + yc - 0.016, tdCz + sA1 * rc],
              [tdCx + cA0 * rc, tdY + yc - 0.016, tdCz + sA0 * rc],
              [tdCx + cA0 * rc, tdY + yc + 0.016, tdCz + sA0 * rc],
              [tdCx + cA1 * rc, tdY + yc + 0.016, tdCz + sA1 * rc],
              ledgeCol, 0
            );
          }
        }

        if (isPorthole) {
          // Two-tone lime/terracotta split at y = 0.82 m + TRUE SEE-THROUGH Porthole Aperture at y = 1.02..1.46 m (center = 1.24 m)!
          addWallBand(baseBotOff, 0.82);
          addWallBand(0.82, 1.02);
          addWallBand(1.46, segTopH);
        } else {
          addWallBand(baseBotOff, 0.82);
          addWallBand(0.82, segTopH);
        }

        // Upward-pointing top coping rim (normal = (0, +1, 0) via ri0 -> ri1 -> ro1 -> ro0 so sunlight illuminates the terracotta tile crest!)
        var fTop = clamp(segTopH / tdH, 0, 1);
        var roT = lerp(tdR, rTopOut, fTop) + 0.015, riT = lerp(tdInnerR, rTopIn, fTop);
        var topCapCol = (tds % 2 === 0) ? tileLipBright : tileLipClay;
        mb.addQuad(
          [tdCx + cA0 * riT, tdY + segTopH, tdCz + sA0 * riT],
          [tdCx + cA1 * riT, tdY + segTopH, tdCz + sA1 * riT],
          [tdCx + cA1 * roT, tdY + segTopH, tdCz + sA1 * roT],
          [tdCx + cA0 * roT, tdY + segTopH, tdCz + sA0 * roT],
          topCapCol, 0
        );
      }

      // Scanned Symmetrical Twin 180° Hairpin U-Turn Bullnose Entrance Jambs (07_entrance_scrolls_topdown_10cm.png & 08_entrance_front_elev_10cm.png!)
      // Oriented along 16.25° directly towards the Main House front door (91.86, 29.22):
      var entRad = (tdEntranceCenterDeg * Math.PI) / 180;
      var entNx = Math.cos(entRad), entNz = Math.sin(entRad); // outward along 16.25° towards Main House door
      var entUx = -entNz, entUz = entNx;                      // lateral tangent (+u = +theta left side, -u = -theta right side)

      function entLocalToWorld(outD, latU, yAbs) {
        return [
          tdCx + entNx * outD + entUx * latU,
          yAbs,
          tdCz + entNz * outD + entUz * latU
        ];
      }

      // Compacted red-earth threshold walk-in pad right through the twin U-turn bullnose pilasters
      mb.addQuad(
        entLocalToWorld(2.10, -0.58, tdY + 0.008),
        entLocalToWorld(2.10,  0.58, tdY + 0.008),
        entLocalToWorld(2.86,  0.64, tdY + 0.004),
        entLocalToWorld(2.86, -0.64, tdY + 0.004),
        [0.48, 0.28, 0.18, 1.0], 0
      );

      // Build each 180° U-turn bullnose scroll pilaster (sSign = -1 at 5.5° right jamb, sSign = +1 at 27.0° left jamb)
      var scrollSpineTemplate = [
        [2.37, 0.72, 1.86],
        [2.54, 0.67, 1.90],
        [2.67, 0.60, 1.93],
        [2.71, 0.52, 1.94],
        [2.62, 0.46, 1.93],
        [2.42, 0.45, 1.91],
        [2.16, 0.45, 1.89]
      ];
      var scrollHalfThick = 0.085;
      for (var sj = 0; sj < 2; sj++) {
        var sSign = (sj === 0) ? -1 : 1;
        var spWorld = [];
        for (var spI = 0; spI < scrollSpineTemplate.length; spI++) {
          var st = scrollSpineTemplate[spI];
          var wPt = entLocalToWorld(st[0], sSign * st[1], 0);
          spWorld.push({ x: wPt[0], z: wPt[2], topH: st[2] });
        }
        for (var segI = 0; segI < spWorld.length - 1; segI++) {
          var pA = spWorld[segI], pB = spWorld[segI + 1];
          var sdx = pB.x - pA.x, sdz = pB.z - pA.z;
          var sLen = Math.hypot(sdx, sdz) || 1;
          // Right-hand horizontal normal (+snx, +snz)
          var snx = -sdz / sLen, snz = sdx / sLen;
          var yBotS = tdY - 0.14;
          var ySplitS = tdY + 0.82;
          var yTopA = tdY + pA.topH, yTopB = tdY + pB.topH;

          var arX = pA.x + snx * scrollHalfThick, arZ = pA.z + snz * scrollHalfThick;
          var brX = pB.x + snx * scrollHalfThick, brZ = pB.z + snz * scrollHalfThick;
          var alX = pA.x - snx * scrollHalfThick, alZ = pA.z - snz * scrollHalfThick;
          var blX = pB.x - snx * scrollHalfThick, blZ = pB.z - snz * scrollHalfThick;

          // Lower lime-washed mortar half & upper stacked terracotta half (both right & left faces cleanly lit!)
          mb.addQuad([arX, yBotS, arZ],   [brX, yBotS, brZ],   [brX, ySplitS, brZ], [arX, ySplitS, arZ], tileMortarLight, 0);
          mb.addQuad([arX, ySplitS, arZ], [brX, ySplitS, brZ], [brX, yTopB, brZ],   [arX, yTopA, arZ],   tileWallClay, 0);
          mb.addQuad([blX, yBotS, blZ],   [alX, yBotS, alZ],   [alX, ySplitS, alZ], [blX, ySplitS, blZ], tileMortarLight, 0);
          mb.addQuad([blX, ySplitS, blZ], [alX, ySplitS, alZ], [alX, yTopA, alZ],   [blX, yTopB, blZ],   tileWallClay, 0);

          // Projecting horizontal stacked-tile lip courses wrapping all around the curved 180° bullnose scroll column
          for (var sc = 1; sc <= 16; sc++) {
            var yCourse = tdY + sc * 0.115;
            if (yCourse >= Math.min(yTopA, yTopB) - 0.03) break;
            var lipCol = (sc * 0.115 < 0.82)
              ? ((sc % 2 === 0) ? tileMortarLight : tileMortarShade)
              : ((sc % 2 === 0) ? tileLipBright : tileLipClay);
            var lipT = scrollHalfThick + 0.015;
            mb.addQuad(
              [pA.x + snx * lipT, yCourse - 0.016, pA.z + snz * lipT],
              [pB.x + snx * lipT, yCourse - 0.016, pB.z + snz * lipT],
              [pB.x + snx * lipT, yCourse + 0.016, pB.z + snz * lipT],
              [pA.x + snx * lipT, yCourse + 0.016, pA.z + snz * lipT],
              lipCol, 0
            );
            mb.addQuad(
              [pB.x - snx * lipT, yCourse - 0.016, pB.z - snz * lipT],
              [pA.x - snx * lipT, yCourse - 0.016, pA.z - snz * lipT],
              [pA.x - snx * lipT, yCourse + 0.016, pA.z - snz * lipT],
              [pB.x - snx * lipT, yCourse + 0.016, pB.z - snz * lipT],
              lipCol, 0
            );
          }

          // Upward-facing (+Y normal!) terracotta coping cap along the U-turn curve
          mb.addQuad(
            [arX, yTopA, arZ],
            [brX, yTopB, brZ],
            [blX, yTopB, blZ],
            [alX, yTopA, alZ],
            (segI % 2 === 0) ? tileLipBright : tileLipClay, 0
          );

          // Cap the inner return end cleanly inside the dome throat
          if (segI === spWorld.length - 2) {
            mb.addQuad(
              [brX, yBotS, brZ], [blX, yBotS, blZ],
              [blX, yTopB, blZ], [brX, yTopB, brZ],
              tileLipClay, 0
            );
          }
        }
      }

      // All 5 True Hollow 3D Concrete Pipe Porthole Sleeves (H = 1.24 m, Ø 0.34 m clear, Ø 0.46 m collar)
      // + Wide 1.36 m V-Keystone Radial Terracotta Sunburst Fan Arches (09_porthole_87deg_10cm.png!)
      for (var ph = 0; ph < tdPortholeAnglesDeg.length; ph++) {
        var pAng = (tdPortholeAnglesDeg[ph] * Math.PI) / 180;
        var pNx = Math.cos(pAng), pNz = Math.sin(pAng);
        var pTx = -pNz, pTz = pNx;
        var pOutR = tdR - 0.01, pInR = tdInnerR - 0.03;
        var pCenterY = tdY + 1.24;
        var phSegs = 12, rInP = 0.17, rOutP = 0.24;
        var concretePipe = [0.80, 0.81, 0.78, 1.0];
        var pipeInner = [0.58, 0.60, 0.57, 1.0];
        for (var ps = 0; ps < phSegs; ps++) {
          var aP0 = (ps / phSegs) * Math.PI * 2, aP1 = ((ps + 1) / phSegs) * Math.PI * 2;
          var c0P = Math.cos(aP0), s0P = Math.sin(aP0);
          var c1P = Math.cos(aP1), s1P = Math.sin(aP1);
          var oIn0  = [tdCx + pNx * (pOutR + 0.045) + pTx * c0P * rInP,  pCenterY + s0P * rInP,  tdCz + pNz * (pOutR + 0.045) + pTz * c0P * rInP];
          var oIn1  = [tdCx + pNx * (pOutR + 0.045) + pTx * c1P * rInP,  pCenterY + s1P * rInP,  tdCz + pNz * (pOutR + 0.045) + pTz * c1P * rInP];
          var oOut1 = [tdCx + pNx * (pOutR + 0.045) + pTx * c1P * rOutP, pCenterY + s1P * rOutP, tdCz + pNz * (pOutR + 0.045) + pTz * c1P * rOutP];
          var oOut0 = [tdCx + pNx * (pOutR + 0.045) + pTx * c0P * rOutP, pCenterY + s0P * rOutP, tdCz + pNz * (pOutR + 0.045) + pTz * c0P * rOutP];
          var iIn0  = [tdCx + pNx * pInR + pTx * c0P * rInP, pCenterY + s0P * rInP, tdCz + pNz * pInR + pTz * c0P * rInP];
          var iIn1  = [tdCx + pNx * pInR + pTx * c1P * rInP, pCenterY + s1P * rInP, tdCz + pNz * pInR + pTz * c1P * rInP];
          // Outward concrete collar face (+pNx, 0, +pNz): wind oIn0 -> oIn1 -> oOut1 -> oOut0
          mb.addQuad(oIn0, oIn1, oOut1, oOut0, concretePipe, 0);
          // Inner concrete barrel tunnel (pointing toward bore center): wind iIn0 -> oIn0 -> oIn1 -> iIn1
          mb.addQuad(iIn0, oIn0, oIn1, iIn1, pipeInner, 0);
          // Inner concrete ring face inside dome (-pNx, 0, -pNz)
          var iOut0 = [tdCx + pNx * pInR + pTx * c0P * rOutP, pCenterY + s0P * rOutP, tdCz + pNz * pInR + pTz * c0P * rOutP];
          var iOut1 = [tdCx + pNx * pInR + pTx * c1P * rOutP, pCenterY + s1P * rOutP, tdCz + pNz * pInR + pTz * c1P * rOutP];
          mb.addQuad(iIn1, iIn0, iOut0, iOut1, concretePipe, 0);
          // Spandrel corner fill between circular collar and rectangular wall aperture on BOTH outer & inner wall faces (crisp round portholes inside & out!)
          var crnX = (c0P + c1P >= 0 ? 0.225 : -0.225), crnY = (s0P + s1P >= 0 ? 0.225 : -0.225);
          var spOut = [tdCx + pNx * (pOutR + 0.02) + pTx * crnX, pCenterY + crnY, tdCz + pNz * (pOutR + 0.02) + pTz * crnX];
          mb.addTri(oOut0, oOut1, spOut, tileMortarLight, 0);
          var spIn = [tdCx + pNx * (pInR + 0.005) + pTx * crnX, pCenterY + crnY, tdCz + pNz * (pInR + 0.005) + pTz * crnX];
          mb.addTri(iOut1, iOut0, spIn, (pCenterY + crnY < tdY + 0.82) ? tileMortarShade : tileInnerClay, 0);
        }

        // Pale lime-mortar radial arch bedding halo + 18-Tile Wide V-Keystone Terracotta Sunburst Fan (r = 0.25..0.68 m, reaching wall crest!)
        var fanSegs = 10;
        for (var fs = 0; fs < fanSegs; fs++) {
          var fa0 = -Math.PI * 0.07 + (fs / fanSegs) * Math.PI * 1.14;
          var fa1 = -Math.PI * 0.07 + ((fs + 1) / fanSegs) * Math.PI * 1.14;
          var cF0 = Math.cos(fa0), sF0 = Math.sin(fa0);
          var cF1 = Math.cos(fa1), sF1 = Math.sin(fa1);
          var rM0 = 0.245, rM1 = Math.min(0.66, (sF0 > 0.25 ? (tdH - 1.25) / Math.max(sF0, sF1) : 0.66));
          var rBend0 = tdR + 0.024;
          var mIn0  = [tdCx + pNx * rBend0 + pTx * cF0 * rM0, pCenterY + sF0 * rM0, tdCz + pNz * rBend0 + pTz * cF0 * rM0];
          var mIn1  = [tdCx + pNx * rBend0 + pTx * cF1 * rM0, pCenterY + sF1 * rM0, tdCz + pNz * rBend0 + pTz * cF1 * rM0];
          var mOut1 = [tdCx + pNx * rBend0 + pTx * cF1 * rM1, pCenterY + sF1 * rM1, tdCz + pNz * rBend0 + pTz * cF1 * rM1];
          var mOut0 = [tdCx + pNx * rBend0 + pTx * cF0 * rM1, pCenterY + sF0 * rM1, tdCz + pNz * rBend0 + pTz * cF0 * rM1];
          mb.addQuad(mIn0, mIn1, mOut1, mOut0, tileMortarLight, 0);
        }
        // 9 Left + 9 Right radial terracotta roof-tile ribs meeting in the scanned 12-o'clock V-chevron mortar keystone!
        for (var side = -1; side <= 1; side += 2) {
          for (var rf = 0; rf < 9; rf++) {
            // Leave a subtle V-chevron mortar keystone at 90° (top center) just like 09_porthole_87deg_10cm.png!
            var degFromHoriz = -8 + (rf / 8) * 90; // -8° up to 82° on each side, leaving a 16° V-keystone at 90°!
            var fAng = (side < 0)
              ? Math.PI - (degFromHoriz * Math.PI) / 180
              : (degFromHoriz * Math.PI) / 180;
            var fcR = Math.cos(fAng), fsR = Math.sin(fAng);
            var maxCrestLen = (fsR > 0.14) ? ((tdH - 1.24 - 0.015) / fsR) : 0.70;
            var ribLen = Math.min(0.70, Math.max(0.46, maxCrestLen));
            var curveDrop0 = (fcR * 0.255) * (fcR * 0.255) / (2 * tdR);
            var curveDrop1 = (fcR * ribLen) * (fcR * ribLen) / (2 * tdR);
            var ribStart = [
              tdCx + pNx * (tdR + 0.045 - curveDrop0) + pTx * fcR * 0.255,
              pCenterY + fsR * 0.255,
              tdCz + pNz * (tdR + 0.045 - curveDrop0) + pTz * fcR * 0.255
            ];
            var ribEnd = [
              tdCx + pNx * (tdR + 0.038 - curveDrop1) + pTx * fcR * ribLen,
              pCenterY + fsR * ribLen,
              tdCz + pNz * (tdR + 0.038 - curveDrop1) + pTz * fcR * ribLen
            ];
            var ribCol = (rf % 2 === 0) ? tileLipBright : tileLipClay;
            mb.addBranch(ribStart, ribEnd, 0.025, 0.021, 4, ribCol);
          }
        }
      }

      if (mb.catalog) mb.catalog.end('tile-dome-wip');
      // 1) Solid Red-Earth Excavated Cut-Bank Face behind Depósito & behind the Main Dry-Stone Retaining Wall
      for (var cb = 0; cb < 10; cb++) {
        var cbx0 = lerp(44.0, 57.6, cb / 10), cbx1 = lerp(44.0, 57.6, (cb + 1) / 10);
        var cbz0 = lerp(17.15, 17.35, cb / 10), cbz1 = lerp(17.15, 17.35, (cb + 1) / 10);
        mb.addQuad(
          [cbx0, 2.35, cbz0 - 0.15], [cbx1, 2.35, cbz1 - 0.15],
          [cbx1, 3.34, cbz1 + 0.45], [cbx0, 3.34, cbz0 + 0.45],
          [0.44, 0.22, 0.15, 1.0], 0
        );
      }
      // Solid 3.35m earthen terrace shelf backing the main dry-stone retaining wall from Z = 16.92 back to Z = 18.25 (zero dark gaps & full 5 stone courses exposed!)
      mb.addBox(59.90, 2.34, 17.61, 4.70, 0.975, 1.26, 0.01, [0.43, 0.24, 0.15, 1.0], 15);
      // Exposed red-earth cut cheek on the left end of the dry-stone wall where the red-earth ramp cuts up (uploaded_media middle-left!)
      mb.addBox(62.34, 2.36, 17.38, 0.34, 0.84, 0.88, 0.12, [0.48, 0.24, 0.16, 1.0], 0);

      // Ochre wall below the tile dome, dual-taipa West ramp entrance, two-tier Banco Redondo de Pedras & Taipa de Pedras behind AC Green-Roof House.
      stone.addWalls(mb, computeTerrainElevation, SCANNED_EXTERIOR_ZONES.fogueira.meiaLuaRetainingWall, SCANNED_EXTERIOR_ZONES.casinha.taipaDePedras);
      for (var pWing = 1; pWing < 7; pWing += 2) {
        var pwFrac = pWing / 6;
        var pwX = lerp(65.10, 64.80, pwFrac) - 0.18, pwZ = lerp(16.35, 19.15, pwFrac);
        nature.addSprays(mb, 'myrtle', [pwX, computeTerrainElevation(pwX, pwZ) + 0.14, pwZ],
          [0.22, 0.16, 0.22], pWing, pwFrac, 0, 0.1);
      }
      // Walkable 2.50 m Small West Rampa compacted earth/gravel tread between the Ateliê-side taipa and the open West bench taipa!
      for (var wrS = 0; wrS < 10; wrS++) {
        var wrT0 = wrS / 10, wrT1 = (wrS + 1) / 10;
        var wrZ0 = lerp(16.15, 19.25, wrT0), wrZ1 = lerp(16.15, 19.25, wrT1);
        var wrL0 = lerp(67.56, 67.08, wrT0), wrL1 = lerp(67.56, 67.08, wrT1);
        var wrR0 = lerp(65.16, 64.86, wrT0), wrR1 = lerp(65.16, 64.86, wrT1);
        var wrCol = (wrS % 2 === 0) ? [0.51, 0.36, 0.24, 1.0] : [0.47, 0.33, 0.22, 1.0];
        for (var wrC = 0; wrC < 4; wrC++) {
          var wrU0 = wrC / 4, wrU1 = (wrC + 1) / 4;
          var x00 = lerp(wrR0, wrL0, wrU0), x01 = lerp(wrR0, wrL0, wrU1);
          var x10 = lerp(wrR1, wrL1, wrU0), x11 = lerp(wrR1, wrL1, wrU1);
          mb.addQuad(
            [x00, computeTerrainElevation(x00, wrZ0) + 0.032, wrZ0],
            [x01, computeTerrainElevation(x01, wrZ0) + 0.032, wrZ0],
            [x11, computeTerrainElevation(x11, wrZ1) + 0.032, wrZ1],
            [x10, computeTerrainElevation(x10, wrZ1) + 0.032, wrZ1],
            wrCol, 15, [0, 1, 0]
          );
        }
      }
      // Loose chips along the red-earth toe leave the ramp and rill clear.
      for (var chip = 0; chip < 50; chip++) {
        var chipX = 57.4 + 4.76 * hashString01('stone/' + chip + '/x');
        var chipZ = 16.49 + 0.24 * hashString01('stone/' + chip + '/z');
        var chipR = 0.014 + 0.068 * Math.pow(hashString01('stone/' + chip + '/size'), 3);
        mb.addOrganicOval(chipX, computeTerrainElevation(chipX, chipZ), chipZ, chipR, chipR * 0.69, chipR * 0.81,
          chip % 3 ? [0.52, 0.32, 0.19, 1] : [0.71, 0.48, 0.28, 1], 11);
      }

      // 4) Shallow Glistening Rainwater Drainage Rill + Bamboo-Staked Cream Frost-Protection Cloth Sapling Tent (63.45, 19.35)
      mb.addQuad(
        [53.2, 2.365, 16.22], [53.2, 2.365, 16.54],
        [61.6, 2.365, 16.56], [61.6, 2.365, 16.24],
        [0.54, 0.36, 0.22, 0.78], 1.0
      );

      // 5) Optional Paradise Explorer Tabletop Diorama Challenge: 4-Stage Geodesic Roof Coverage on Old-Tile Dome 5m!
      var tdRoofStage = Math.max(0, Math.min(4, Math.floor(Number(state.tileDomeRoofStage) || 0)));
      if (tdRoofStage > 0) {
        var gSides = 10;
        var gTimber = [0.76, 0.54, 0.28, 1.0];
        var gTimberHi = [0.90, 0.68, 0.36, 1.0];
        var gHub = [0.94, 0.78, 0.34, 1.0];
        var gFilm = sun.isNight ? [1.0, 0.84, 0.44, 0.44] : [0.76, 0.93, 0.96, 0.32];
        var gFilmFlag = sun.isNight ? 2.0 : 1.0;

        var r0 = tdR - 0.12; // 2.42 m collar ring
        var y0 = tdY + tdH - 0.04;
        var r1 = 1.72;
        var y1 = tdY + tdH + 0.96;
        var r2 = 0.78;
        var y2 = tdY + tdH + 1.66;
        var yApex = tdY + tdH + 1.98;

        function ringPt(rad, yy, idx, offsetRad) {
          var a = (idx / gSides) * Math.PI * 2 + (offsetRad || 0);
          return [tdCx + Math.cos(a) * rad, yy, tdCz + Math.sin(a) * rad];
        }

        // Stage 1: Base Cedar Collar Ring + Brass Nodes
        for (var gs0 = 0; gs0 < gSides; gs0++) {
          var pA = ringPt(r0, y0, gs0, 0);
          var pB = ringPt(r0, y0, gs0 + 1, 0);
          mb.addBranch(pA, pB, 0.075, 0.075, 6, gTimber);
          mb.addLowPolySphere(pA[0], pA[1], pA[2], 0.095, 0.075, 0.095, 2, 5, gHub, 0);
        }

        // Stage 2: Lower Geodesic Strut Triangles
        if (tdRoofStage >= 2) {
          var halfStep = Math.PI / gSides;
          for (var gs1 = 0; gs1 < gSides; gs1++) {
            var b0 = ringPt(r0, y0, gs1, 0);
            var b1 = ringPt(r0, y0, gs1 + 1, 0);
            var m0 = ringPt(r1, y1, gs1, halfStep);
            var m1 = ringPt(r1, y1, gs1 + 1, halfStep);
            mb.addBranch(b0, m0, 0.052, 0.048, 5, gTimberHi);
            mb.addBranch(b1, m0, 0.052, 0.048, 5, gTimberHi);
            mb.addBranch(m0, m1, 0.052, 0.052, 5, gTimber);
            mb.addLowPolySphere(m0[0], m0[1], m0[2], 0.08, 0.065, 0.08, 2, 5, gHub, 0);
          }
        }

        // Stage 3: Upper Geodesic Crown
        if (tdRoofStage >= 3) {
          var halfStep2 = Math.PI / gSides;
          var apex = [tdCx, yApex, tdCz];
          for (var gs2 = 0; gs2 < gSides; gs2++) {
            var mm0 = ringPt(r1, y1, gs2, halfStep2);
            var mm1 = ringPt(r1, y1, gs2 + 1, halfStep2);
            var u0 = ringPt(r2, y2, gs2, 0);
            var u1 = ringPt(r2, y2, gs2 + 1, 0);
            mb.addBranch(mm0, u1, 0.046, 0.042, 5, gTimberHi);
            mb.addBranch(mm1, u1, 0.046, 0.042, 5, gTimberHi);
            mb.addBranch(u0, u1, 0.046, 0.046, 5, gTimber);
            mb.addBranch(u0, apex, 0.040, 0.036, 5, gTimberHi);
            mb.addLowPolySphere(u0[0], u0[1], u0[2], 0.068, 0.056, 0.068, 2, 5, gHub, 0);
          }
          mb.addLowPolySphere(apex[0], apex[1], apex[2], 0.12, 0.09, 0.12, 2, 6, gHub, sun.isNight ? 2.0 : 0);
        }

        // Stage 4: Translucent Greenhouse Film & Glowing Night Skylight Cap
        if (tdRoofStage >= 4) {
          var hS = Math.PI / gSides;
          var apexTop = [tdCx, yApex, tdCz];
          for (var gf = 0; gf < gSides; gf++) {
            var lb0 = ringPt(r0, y0, gf, 0);
            var lb1 = ringPt(r0, y0, gf + 1, 0);
            var lm0 = ringPt(r1, y1, gf, hS);
            var lm1 = ringPt(r1, y1, gf + 1, hS);
            var lu0 = ringPt(r2, y2, gf, 0);
            var lu1 = ringPt(r2, y2, gf + 1, 0);
            deferredDomeFilmTris.push([lb0, lb1, lm0, gFilm, gFilmFlag]);
            deferredDomeFilmTris.push([lb1, lm1, lm0, gFilm, gFilmFlag]);
            deferredDomeFilmTris.push([lm0, lm1, lu1, gFilm, gFilmFlag]);
            deferredDomeFilmTris.push([lm0, lu1, lu0, gFilm, gFilmFlag]);
            deferredDomeFilmTris.push([lu0, lu1, apexTop, gFilm, gFilmFlag]);
          }
        }
      }
      var frostX = 63.35, frostZ = 18.85;
      var frostY = computeTerrainElevation(frostX, frostZ);
      for (var fsP = 0; fsP < 4; fsP++) {
        var fsA = (fsP / 4) * Math.PI * 2 + 0.4;
        mb.addBranch(
          [frostX + Math.cos(fsA) * 0.30, frostY, frostZ + Math.sin(fsA) * 0.30],
          [frostX + Math.cos(fsA) * 0.24, frostY + 0.96, frostZ + Math.sin(fsA) * 0.24],
          0.018, 0.015, 4, [0.78, 0.72, 0.54, 1.0]
        );
      }
      mb.addCylinder(frostX, frostY + 0.42, frostZ, 0.28, 0.32, 0.54, 5, [0.93, 0.90, 0.78, 0.95], 0);
      mb.addCylinder(frostX + 0.08, frostY + 0.02, frostZ - 0.06, 0.16, 0.11, 0.38, 5, [0.91, 0.88, 0.76, 0.95], 0);

      // --- F. Casinha (79.35, 9.75 • side walk and open kitchen scans) ---
      beginStruct('little-house', 79.35, 9.75);
      var cottage = SCANNED_EXTERIOR_ZONES.casinha;
      var cCx = cottage.center.x, cCz = cottage.center.z, cYaw = cottage.yaw;
      var cY = computeTerrainElevation(cCx, cCz);
      var cCos = Math.cos(cYaw), cSin = Math.sin(cYaw);
      function casPt(lx, ly, lz) {
        return [cCx + lx * cCos - lz * cSin, cY + ly, cCz + lx * cSin + lz * cCos];
      }
      mb.addGroundShadowDisc(cCx, cCz, 4.5, sun.dir);
      mb.addBox(cCx, cY - 0.20, cCz, cottage.outerSizeMeters[0], 0.24, cottage.outerSizeMeters[1], cYaw, [0.54, 0.53, 0.50, 1.0], 0, curbSide);
      drawCasinha(mb, casPt, cYaw, deferredWindowQuads, seeThroughGlassCol, glassFlag);

      // The scanned veranda eave clears the doorway and counter.
      var casRoofMain = [0.46, 0.42, 0.38, 1.0];
      var casRoofGold = [0.68, 0.50, 0.24, 1.0];
      var casRoofSoffit = [0.56, 0.42, 0.28, 1.0];
      var royalBlueFascia = [0.22, 0.43, 0.76, 1.0];
      var rX0 = -4.38, rXM = 1.65, rX1 = 4.38;
      var rZN = -3.62, rZR = 0.38, rZS = 3.68;
      var yRN = 2.12, yRR = 2.50, yRS = 2.11;
      // South Roof Slope (full width rX0..rX1, ridge rZR -> South eave rZS)
      mb.addQuad(casPt(rX1, yRS, rZS), casPt(rX0, yRS, rZS), casPt(rX0, yRR, rZR), casPt(rX1, yRR, rZR), [0.58, 0.59, 0.57, 1.0], 25);
      mb.addQuad(casPt(rX0, yRS - 0.04, rZS), casPt(rX1, yRS - 0.04, rZS), casPt(rX1, yRR - 0.04, rZR), casPt(rX0, yRR - 0.04, rZR), casRoofSoffit, 28);
      // North-West Main Roof Slope (rX0..rXM, North eave rZN -> ridge rZR) + soffit
      mb.addQuad(casPt(rX0, yRN, rZN), casPt(rXM, yRN, rZN), casPt(rXM, yRR, rZR), casPt(rX0, yRR, rZR), [0.58, 0.59, 0.57, 1.0], 25);
      mb.addQuad(casPt(rXM, yRN - 0.04, rZN), casPt(rX0, yRN - 0.04, rZN), casPt(rX0, yRR - 0.04, rZR), casPt(rXM, yRR - 0.04, rZR), casRoofSoffit, 28);
      // Golden-Tan North-East Corner Hip Veranda Roof (rXM..rX1,lz=rZN..rZR — iconic bright golden hip in verified_zoom_c_casinha.jpg!)
      var hipPeak = casPt(rXM + 0.55, yRR, rZR);
      mb.addTri(casPt(rXM, yRN, rZN), casPt(rX1, yRN, rZN), hipPeak, casRoofGold, 25);
      mb.addTri(casPt(rX1, yRN, rZN), casPt(rX1, yRR, rZR), hipPeak, casRoofGold, 25);
      mb.addTri(casPt(rXM, yRN, rZN), hipPeak, casPt(rXM, yRR, rZR), casRoofGold, 25);
      mb.addLine(casPt(rX0, yRR + 0.01, rZR), casPt(rX1, yRR + 0.01, rZR), ink);
      // Iconic Royal-Blue Painted Eave & Gable Fascia Trim around Casinha's South, West & North Roof Perimeter!
      mb.addBox(casPt((rX0 + rX1) * 0.5, yRS - 0.14, rZS)[0], cY + yRS - 0.14, casPt((rX0 + rX1) * 0.5, yRS - 0.14, rZS)[2], rX1 - rX0, 0.16, 0.08, cYaw, royalBlueFascia, 0);
      mb.addBranch(casPt(rX0, yRS - 0.06, rZS), casPt(rX0, yRR - 0.04, rZR), 0.075, 0.075, 4, royalBlueFascia);
      mb.addBranch(casPt(rX0, yRR - 0.04, rZR), casPt(rX0, yRN - 0.06, rZN), 0.075, 0.075, 4, royalBlueFascia);
      mb.addBox(casPt((rX0 + rXM) * 0.5, yRN - 0.12, rZN)[0], cY + yRN - 0.12, casPt((rX0 + rXM) * 0.5, yRN - 0.12, rZN)[2], rXM - rX0, 0.14, 0.08, cYaw, royalBlueFascia, 0);

      if (mb.catalog) mb.catalog.end('little-house');
      // SW Circular Stone Herb Planter Ring (Ø 1.30m at 75.75, 14.75) + Low Ochre Fieldstone Rockery Border East of Casinha's Walkway!
      var herbRingY = computeTerrainElevation(75.75, 14.75);
      mb.addCylinder(75.75, herbRingY - 0.05, 14.75, 0.64, 0.66, 0.24, 10, [0.46, 0.44, 0.42, 1.0], 0);
      mb.addLeafCluster(75.75, herbRingY + 0.24, 14.75, 0.46, 0.18, 0.46, 0.2, 0, [0.18, 0.54, 0.26, 1.0], [0.34, 0.70, 0.30, 1.0]);
      for (var rk = 5; rk < 12; rk++) {
        var rkX = 74.8 + rk * 0.78;
        var rkZ = 14.55 + rk * 0.06;
        var rkY = computeTerrainElevation(rkX, rkZ);
        mb.addLowPolySphere(rkX, rkY + 0.16, rkZ, 0.34, 0.20, 0.26, 3, 5, (rk % 2 === 0) ? [0.72, 0.50, 0.25, 1.0] : [0.58, 0.39, 0.21, 1.0], 0);
      }

      // --- G. Área do Fogo, Concentric Banco Redondo de Pedras & Earth-Filled Stone Stair Terraces (70.65, 13.85 • UHD Drone + LiDAR!) ---
      beginStruct('half-moon-campfire', 70.65, 13.85);
      var fCx = 70.65, fCz = 13.85;
      var fY = computeTerrainElevation(fCx, fCz);
      var bArcCx = 69.85, bArcCz = 13.65;
      var amphSegs = 20;
      for (var amS = 0; amS < amphSegs; amS++) {
        var amA0 = (0.315 + (amS / amphSegs) * 0.545) * Math.PI;
        var amA1 = (0.315 + ((amS + 1) / amphSegs) * 0.545) * Math.PI;
        // Crushed-basalt & lawn amphitheater floor extending flush to the r = 4.55m circular stone bench toe!
        var pAm0 = [bArcCx - Math.cos(amA0) * 4.50, 2.435, bArcCz + Math.sin(amA0) * 4.50];
        var pAm1 = [bArcCx - Math.cos(amA1) * 4.50, 2.435, bArcCz + Math.sin(amA1) * 4.50];
        mb.addTri(
          [fCx - 0.25, fY + 0.025, fCz + 0.15],
          pAm1,
          pAm0,
          (amS % 2 === 0) ? [0.25, 0.27, 0.30, 1.0] : [0.22, 0.25, 0.28, 1.0], 0, [0, 1, 0]
        );
      }

      // Seamless Curved Grassy Earth-Fill Shoulder Aprons immediately behind the +1.30m (3.70m) Taipa Stone Crest
      // & East Taipa Wing (guarantees zero sub-grid gap between the curved stone crest and the 1.8m terrain mesh!)
      var turfFillCol = [0.17, 0.45, 0.22, 1.0];
      var taipaShoulderSegs = 28;
      for (var ts = 0; ts < taipaShoulderSegs; ts++) {
        var ta0 = (0.320 + (ts / taipaShoulderSegs) * 0.525) * Math.PI;
        var ta1 = (0.320 + ((ts + 1) / taipaShoulderSegs) * 0.525) * Math.PI;
        var ix0 = bArcCx - Math.cos(ta0) * 5.36, iz0 = bArcCz + Math.sin(ta0) * 5.36;
        var ix1 = bArcCx - Math.cos(ta1) * 5.36, iz1 = bArcCz + Math.sin(ta1) * 5.36;
        var ox0 = bArcCx - Math.cos(ta0) * 6.90, oz0 = bArcCz + Math.sin(ta0) * 6.90;
        var ox1 = bArcCx - Math.cos(ta1) * 6.90, oz1 = bArcCz + Math.sin(ta1) * 6.90;
        var iy0 = computeTerrainElevation(ix0, iz0) + 0.008;
        var iy1 = computeTerrainElevation(ix1, iz1) + 0.008;
        var oy0 = computeTerrainElevation(ox0, oz0) + 0.004;
        var oy1 = computeTerrainElevation(ox1, oz1) + 0.004;
        mb.addQuad([ix0, iy0, iz0], [ox0, oy0, oz0], [ox1, oy1, oz1], [ix1, iy1, iz1], turfFillCol, 0, [0, 1, 0]);
      }
      for (var ewS = 0; ewS < 10; ewS++) {
        var uW0 = ewS / 10, uW1 = (ewS + 1) / 10;
        var wx0 = lerp(74.99, 77.30, uW0), wx1 = lerp(74.99, 77.30, uW1);
        var wzF0 = lerp(15.19, 15.05, uW0), wzF1 = lerp(15.19, 15.05, uW1);
        var wzB = 16.85;
        mb.addQuad(
          [wx0, computeTerrainElevation(wx0, wzF0 + 0.18) - 0.01, wzF0 + 0.04],
          [wx0, computeTerrainElevation(wx0, wzB) + 0.004, wzB],
          [wx1, computeTerrainElevation(wx1, wzB) + 0.004, wzB],
          [wx1, computeTerrainElevation(wx1, wzF1 + 0.18) - 0.01, wzF1 + 0.04],
          turfFillCol, 0, [0, 1, 0]
        );
      }

      // Helper: sculpted outward-normal fieldstone boulder so sunlit top & side faces NEVER shade black!
      function addFieldStone(cx, cy, cz, rx, ry, rz, yaw, col, jitter) {
        var nSeg = 7;
        var cY = Math.cos(yaw || 0), sY = Math.sin(yaw || 0);
        function xform(lx, ly, lz) {
          return [cx + lx * cY - lz * sY, cy + ly, cz + lx * sY + lz * cY];
        }
        var j = jitter || 0.08;
        var topRing = [], midRing = [], botRing = [];
        for (var si = 0; si < nSeg; si++) {
          var a = (si / nSeg) * Math.PI * 2;
          var rMod = 1 + Math.sin(a * 3 + (yaw || 0) * 2.1) * j;
          var rTop = 0.64 * rMod;
          var rMid = 1.00 * rMod;
          var rBot = 0.90 * rMod;
          topRing.push(xform(Math.cos(a) * rx * rTop, ry * (0.94 + Math.cos(a * 2) * 0.06), Math.sin(a) * rz * rTop));
          midRing.push(xform(Math.cos(a) * rx * rMid, ry * 0.36, Math.sin(a) * rz * rMid));
          botRing.push(xform(Math.cos(a) * rx * rBot, -ry * 0.55, Math.sin(a) * rz * rBot));
        }
        var topC = xform(0, ry * 1.08, 0);
        for (var sk = 0; sk < nSeg; sk++) {
          var sn = (sk + 1) % nSeg;
          // CCW winding viewed from OUTSIDE guarantees outward-facing normals!
          mb.addTri(topC, topRing[sn], topRing[sk], col, 11);
          mb.addQuad(topRing[sk], topRing[sn], midRing[sn], midRing[sk], col, 11);
          mb.addQuad(midRing[sk], midRing[sn], botRing[sn], botRing[sk], [col[0] * 0.80, col[1] * 0.80, col[2] * 0.80, 1.0], 11);
        }
      }

      // Full closed Ø 1.16m double-course ring of warm ochre & basalt fieldstones (zero black gaps!) + white wood-ash bed + crossed logs & glowing campfire!
      var firePalette = [
        [0.72, 0.50, 0.28, 1.0],
        [0.54, 0.45, 0.38, 1.0],
        [0.64, 0.42, 0.24, 1.0],
        [0.46, 0.43, 0.40, 1.0]
      ];
      // Lower interlocking course: 16 boulders closing 100% of the perimeter
      for (var fSt = 0; fSt < 16; fSt++) {
        var fStA = (fSt / 16) * Math.PI * 2;
        var fR = 0.57 + ((fSt % 3) - 1) * 0.015;
        addFieldStone(
          fCx + Math.cos(fStA) * fR, fY + 0.08, fCz + Math.sin(fStA) * fR,
          0.175 + (fSt % 2) * 0.025, 0.145 + (fSt % 3) * 0.018, 0.165,
          fStA + 0.3, firePalette[fSt % firePalette.length], 0.10
        );
      }
      // Upper staggered coping stones for a rich, solid stacked fire-pit rim
      for (var fCp = 0; fCp < 10; fCp++) {
        var fCpA = ((fCp + 0.5) / 10) * Math.PI * 2;
        var fCR = 0.585 + ((fCp % 2) ? 0.018 : -0.012);
        addFieldStone(
          fCx + Math.cos(fCpA) * fCR, fY + 0.205, fCz + Math.sin(fCpA) * fCR,
          0.195 + (fCp % 3) * 0.015, 0.095 + (fCp % 2) * 0.022, 0.155,
          fCpA + 0.15, firePalette[(fCp + 1) % firePalette.length], 0.09
        );
      }
      mb.addCylinder(fCx, fY + 0.03, fCz, 0.46, 0.46, 0.11, 14, [0.78, 0.76, 0.73, 1.0], 0); // white wood-ash core!
      mb.addBox(fCx, fY + 0.16, fCz, 0.68, 0.10, 0.12, 0.45, woodDark, 0);
      mb.addBox(fCx, fY + 0.18, fCz, 0.68, 0.10, 0.12, -0.55, woodWarm, 0);
      mb.addLowPolySphere(fCx, fY + 0.52, fCz, 0.31, 0.44, 0.31, 4, 6, [1.0, 0.48, 0.10, 0.96], 8);

      // Low herbaceous tufts tucked along the +1.30m taipa stone crest
      for (var mlI = 1; mlI < 14; mlI += 3) {
        var uCr = mlI / 14;
        var mlAng = (0.36 + uCr * 0.42) * Math.PI;
        var mlR = 5.48;
        var mlX = bArcCx - Math.cos(mlAng) * mlR;
        var mlZ = bArcCz + Math.sin(mlAng) * mlR;
        var topWallY = computeTerrainElevation(mlX, mlZ) + 0.12;
        nature.addSprays(mb, 'myrtle', [mlX, topWallY, mlZ], [0.36, 0.24, 0.32], mlAng, uCr, 0, -0.06);
      }
      // Scanned Twin Small Boulder Herb/Sapling Rings & Rustic Stacked Timber/Bamboo Rack on the NE Edge between Fogueira & Casinha West Patio!
      var neRings = SCANNED_EXTERIOR_ZONES.fogueira.nePlanterBoulderRings;
      for (var nrI = 0; nrI < neRings.length; nrI++) {
        var nr = neRings[nrI];
        var nrY = computeTerrainElevation(nr.x, nr.z);
        for (var nrs = 0; nrs < 10; nrs++) {
          var nra = (nrs / 10) * Math.PI * 2;
          addFieldStone(
            nr.x + Math.cos(nra) * (nr.diameterM * 0.5), nrY + 0.08, nr.z + Math.sin(nra) * (nr.diameterM * 0.5),
            0.145, 0.115, 0.135, nra + nrI,
            firePalette[(nrs + nrI) % firePalette.length], 0.09
          );
        }
        mb.addLeafCluster(nr.x, nrY + 0.22, nr.z, 0.26, 0.18, 0.26, nrI * 0.9, 0, [0.22, 0.58, 0.24, 1.0], [0.40, 0.76, 0.28, 1.0]);
      }
      var woodStackY = computeTerrainElevation(72.75, 9.75);
      mb.addBox(72.75, woodStackY + 0.04, 9.75, 1.45, 0.38, 0.52, -0.45, [0.58, 0.44, 0.28, 1.0], 0, woodDark);
      var cartBenchY = computeTerrainElevation(72.6, 12.0);
      mb.addBox(72.6, cartBenchY + 0.36, 12.0, 1.30, 0.10, 0.48, 0.22, woodWarm, 0, ink);
      mb.addCylinder(72.0, cartBenchY + 0.02, 11.88, 0.32, 0.32, 0.08, 10, woodDark, 0);
      mb.addCylinder(73.2, cartBenchY + 0.02, 12.12, 0.32, 0.32, 0.08, 10, woodDark, 0);

      // --- H. Depósito (48.68, 15.0 • Video u1 t=0,1: Open-Sided Timber-Post Shed w/ Silver-White Tarpaulin Roof, Stacked Lumber & Wagon Wheels!) ---
      beginStruct('deposito-madeira', 48.68, 15.0);
      var dpCx = 48.68, dpCz = 15.0, dpYaw = 0.34;
      var dpY = computeTerrainElevation(dpCx, dpCz);
      mb.addGroundShadowDisc(dpCx, dpCz, 5.0, sun.dir);
      var dpCos = Math.cos(dpYaw), dpSin = Math.sin(dpYaw);
      function dpPt(lx, ly, lz) {
        return [dpCx + lx * dpCos - lz * dpSin, dpY + ly, dpCz + lx * dpSin + lz * dpCos];
      }
      // Open-sided 8 grounded timber posts + rear timber cribbing & stacked Dome-Builder lumber piles underneath!
      for (var dppRow = 0; dppRow < 2; dppRow++) {
        var pzL = (dppRow === 0) ? -4.8 : 2.3;
        var topPostH = (dppRow === 0) ? 2.65 : 3.05;
        for (var dpp = 0; dpp < 4; dpp++) {
          var pxL = -4.1 + (dpp / 3) * 8.2;
          var pW = dpPt(pxL, 0, pzL);
          var pGy = computeTerrainElevation(pW[0], pW[2]);
          mb.addCylinder(pW[0], pGy - 0.15, pW[2], 0.11, 0.09, (dpY + topPostH) - (pGy - 0.15), 6, [0.58, 0.44, 0.30, 1.0], 0);
        }
      }
      var lum1 = dpPt(-1.4, 0, -0.5), lum2 = dpPt(1.8, 0, -0.8);
      mb.addBox(lum1[0], dpY - 0.05, lum1[2], 3.2, 1.15, 2.4, dpYaw, woodWarm, 0, ink);
      mb.addBox(lum2[0], dpY - 0.05, lum2[2], 2.6, 0.95, 2.2, dpYaw + 0.08, [0.64, 0.48, 0.32, 1.0], 0, ink);
      // Sloped Silver-White Tarpaulin / Sheet Canopy Roof + Golden Bedrock Slab + Antique Two-Wheeled Wooden Ox-Cart (IMG_8864.MOV t=0.0..2.0s!)
      mb.addQuad(dpPt(-4.6, 2.65, -5.2), dpPt(-4.6, 3.08, 2.7), dpPt(4.6, 3.08, 2.7), dpPt(4.6, 2.65, -5.2), [0.80, 0.83, 0.84, 1.0], 25);
      mb.addLine(dpPt(-4.6, 2.66, -5.2), dpPt(4.6, 2.66, -5.2), ink);
      var cartX = 52.8, cartZ = 15.85, cartY = computeTerrainElevation(cartX, cartZ);
      mb.addBox(cartX - 0.1, cartY - 0.02, cartZ + 0.15, 0.95, 0.14, 0.78, 0.25, [0.76, 0.56, 0.28, 1.0], 0); // flat golden bedrock slab!
      mb.addLowPolySphere(cartX + 0.32, cartY + 0.40, cartZ - 0.15, 0.40, 0.40, 0.08, 4, 8, [0.24, 0.18, 0.14, 1.0], 0);
      mb.addLowPolySphere(cartX + 0.74, cartY + 0.34, cartZ - 0.30, 0.34, 0.34, 0.08, 4, 8, [0.34, 0.24, 0.16, 1.0], 0);
      mb.addBranch([cartX + 0.52, cartY + 0.36, cartZ - 0.22], [cartX - 0.85, cartY + 1.35, cartZ + 0.35], 0.04, 0.03, 4, [0.58, 0.50, 0.42, 1.0]); // angled ox-cart tongue!

      if (mb.catalog) mb.catalog.end('deposito-madeira');
      if (mb.catalog) mb.catalog.begin('garage-wall');
      // I. Cut basalt above the rising drive. The backing supplies the recessed
      // mortar between stones, including partial courses along the ramp.
      var wallSegs = 32;
      var basaltBackCol = [0.30, 0.24, 0.20, 1.0];
      var basaltCapCol = [0.64, 0.62, 0.59, 1.0];
      var mortarJointCol = [0.72, 0.67, 0.59, 1.0];
      var wallHalfThick = 0.24;
      // Normal perpendicular to (88.0, 41.30 -> 112.1, 47.25): dx=24.1, dz=5.95, len=24.824
      var wNx = -5.95 / 24.824, wNz = 24.1 / 24.824; // points South (+Z) into the upper terrace!

      stone.addGarageWall(mb, computeRetainingWallRampProfile, wallHalfThick);
      for (var rw = 0; rw < wallSegs; rw++) {
        var wt0 = rw / wallSegs, wt1 = (rw + 1) / wallSegs;
        var wx0 = lerp(88.0, 112.1, wt0), wz0 = lerp(41.30, 47.25, wt0);
        var wx1 = lerp(88.0, 112.1, wt1), wz1 = lerp(41.30, 47.25, wt1);
        var wp0 = computeRetainingWallRampProfile(wx0);
        var wp1 = computeRetainingWallRampProfile(wx1);
        var yBot0 = wp0.rampY - 0.18, yBot1 = wp1.rampY - 0.18;
        var yTop0 = wp0.wallTopY, yTop1 = wp1.wallTopY;

        var fn0 = [wx0 - wNx * wallHalfThick, yBot0, wz0 - wNz * wallHalfThick];
        var fn1 = [wx1 - wNx * wallHalfThick, yBot1, wz1 - wNz * wallHalfThick];
        var fnt0 = [wx0 - wNx * wallHalfThick, yTop0, wz0 - wNz * wallHalfThick];
        var fnt1 = [wx1 - wNx * wallHalfThick, yTop1, wz1 - wNz * wallHalfThick];
        var bk0 = [wx0 + wNx * wallHalfThick, yBot0, wz0 + wNz * wallHalfThick];
        var bk1 = [wx1 + wNx * wallHalfThick, yBot1, wz1 + wNz * wallHalfThick];
        var bkt0 = [wx0 + wNx * wallHalfThick, yTop0, wz0 + wNz * wallHalfThick];
        var bkt1 = [wx1 + wNx * wallHalfThick, yTop1, wz1 + wNz * wallHalfThick];

        mb.addQuad(fn1, fn0, fnt0, fnt1, mortarJointCol, 17);
        mb.addQuad(bk0, bk1, bkt1, bkt0, basaltBackCol, 16);
        mb.addQuad(fnt0, bkt0, bkt1, fnt1, basaltCapCol, 17, [0, 1, 0]);
        if (rw === 0) mb.addQuad(fn0, bk0, bkt0, fnt0, basaltBackCol, 16);
        if (rw === wallSegs - 1) mb.addQuad(bk1, fn1, fnt1, bkt1, basaltBackCol, 16);

        // Flush grassy upper-terrace shoulder directly behind the wall coping so the 8.85..8.90 m lawn meets the wall top seamlessly
        var shA0 = [wx0 + wNx * wallHalfThick, yTop0 - 0.03, wz0 + wNz * wallHalfThick];
        var shA1 = [wx1 + wNx * wallHalfThick, yTop1 - 0.03, wz1 + wNz * wallHalfThick];
        var shB0 = [wx0 + wNx * 1.45, computeTerrainElevation(wx0 + wNx * 1.45, wz0 + wNz * 1.45), wz0 + wNz * 1.45];
        var shB1 = [wx1 + wNx * 1.45, computeTerrainElevation(wx1 + wNx * 1.45, wz1 + wNz * 1.45), wz1 + wNz * 1.45];
        mb.addQuad(shA0, shB0, shB1, shA1, [0.20, 0.53, 0.27, 1.0], 0, [0, 1, 0]);
      }

      if (mb.catalog) mb.catalog.end('garage-wall');
      // Scanned Protruding Mortared Stone Utility / Water-Meter Box against the Garage Basalt Wall (X=104.6, 13_basalt_wall_and_ramp_from_house.jpg!)
      var cubProf = computeRetainingWallRampProfile(104.6);
      var cubYaw = Math.atan2(5.95, 24.1);
      var cubCx = 104.6 - wNx * 0.52, cubCz = cubProf.wallZ - wNz * 0.52;
      mb.addBox(cubCx, cubProf.rampY, cubCz, 0.96, 1.14, 0.62, cubYaw, [0.48, 0.39, 0.32, 1.0], 16);
      mb.addBox(cubCx, cubProf.rampY + 1.14, cubCz, 1.04, 0.07, 0.68, cubYaw, basaltCapCol, 17);
      mb.addBox(cubCx - wNx * 0.14, cubProf.rampY + 0.18, cubCz - wNz * 0.14, 0.42, 0.72, 0.38, cubYaw, [0.16, 0.14, 0.13, 1.0], 0);
      // Blue Garden Water Tap Standpipe on East Garage Wall (X=108.8 in 13_basalt_wall_and_ramp_from_house.jpg!)
      var tapWProf = computeRetainingWallRampProfile(108.8);
      var wTapX = 108.8 - wNx * 0.36, wTapZ = tapWProf.wallZ - wNz * 0.36;
      mb.addCylinder(wTapX, tapWProf.rampY, wTapZ, 0.028, 0.026, 0.58, 5, [0.18, 0.54, 0.78, 1.0], 0);

      // Rustic Wooden Fence Posts & Twin Wire Guard along the Upper Wall Crest (construcao-muro-pedra-orgao-bambu.jpg!)
      var prevFenceTop = null, prevFenceMid = null;
      for (var fp = 0; fp <= 9; fp++) {
        var ftP = 0.14 + (fp / 9) * 0.86; // stops cleanly before the 0.30 m right-hand car entrance!
        var fxP = lerp(88.0, 112.1, ftP), fzP = lerp(41.30, 47.25, ftP);
        var fyP = computeRetainingWallRampProfile(fxP).wallTopY;
        mb.addCylinder(fxP, fyP - 0.05, fzP, 0.045, 0.040, 0.72, 5, [0.52, 0.40, 0.26, 1.0], 0);
        var curTop = [fxP, fyP + 0.60, fzP], curMid = [fxP, fyP + 0.34, fzP];
        if (prevFenceTop) {
          mb.addLine(prevFenceTop, curTop, [0.76, 0.78, 0.80, 0.55]);
          mb.addLine(prevFenceMid, curMid, [0.76, 0.78, 0.80, 0.50]);
        }
        prevFenceTop = curTop;
        prevFenceMid = curMid;
      }

      // =======================================================================
      if (mb.catalog) mb.catalog.begin('suspended-arbor');
      // GARAGE SUSPENDED FLOWERS WIRE SYSTEM (2 MAIN POSTS <-> BASALT STONE WALL)
      // & 5 SMALL JASMINE POSTS PROVIDING CAR SHADE (gar_01b & gar_04 LiDAR scan!)
      // =======================================================================
      var mainPostTimberCol = [0.40, 0.27, 0.17, 1.0];
      var smallPostTimberCol = [0.48, 0.33, 0.20, 1.0];
      var steelWireCol = [0.80, 0.84, 0.88, 0.86];
      var mpW = GARAGE_SUSPENDED_ARBOR.mainPosts[0];
      var mpE = GARAGE_SUSPENDED_ARBOR.mainPosts[1];
      var mpWBaseY = Math.max(5.90, computeTerrainElevation(mpW.x, mpW.z));
      var mpEBaseY = Math.max(5.90, computeTerrainElevation(mpE.x, mpE.z));
      var mpWTopY = mpWBaseY + mpW.heightM;
      var mpETopY = mpEBaseY + mpE.heightM;

      // 1) Two Tall Main Wire-Coordinating Posts (Ø ~17cm eucalyptus/hardwood trunks w/ concrete plinth & steel cable collar rings!)
      for (var mpi = 0; mpi < GARAGE_SUSPENDED_ARBOR.mainPosts.length; mpi++) {
        var mp = GARAGE_SUSPENDED_ARBOR.mainPosts[mpi];
        var mpBy = (mpi === 0) ? mpWBaseY : mpEBaseY;
        mb.addCylinder(mp.x, mpBy - 0.08, mp.z, 0.125, 0.115, 0.22, 6, concreteGrey, 0);
        mb.addCylinder(mp.x, mpBy + 0.10, mp.z, mp.radiusM, mp.radiusM * 0.88, mp.heightM - 0.10, 7, mainPostTimberCol, 0);
        mb.addCylinder(mp.x, mpBy + mp.heightM - 0.14, mp.z, mp.radiusM * 1.08, mp.radiusM * 1.08, 0.07, 7, silverTrim, 0);
      }

      // Master North Spine Steel Cable connecting the tops of the 2 Tall Main Posts (with gentle 5cm catenary dip)
      var spineAnchorY0 = mpWTopY - 0.08, spineAnchorY1 = mpETopY - 0.08;
      var spineSegs = 6;
      for (var spS = 0; spS < spineSegs; spS++) {
        var st0 = spS / spineSegs, st1 = (spS + 1) / spineSegs;
        var sag0 = 4.0 * st0 * (1.0 - st0) * 0.055;
        var sag1 = 4.0 * st1 * (1.0 - st1) * 0.055;
        mb.addLine(
          [lerp(mpW.x, mpE.x, st0), lerp(spineAnchorY0, spineAnchorY1, st0) - sag0, lerp(mpW.z, mpE.z, st0)],
          [lerp(mpW.x, mpE.x, st1), lerp(spineAnchorY0, spineAnchorY1, st1) - sag1, lerp(mpW.z, mpE.z, st1)],
          steelWireCol
        );
      }

      // 2) 5 Small Posts on the North-East ("other") Side of the Car Holding Fragrant Climbing Jasmines & Car-Shade Canopy!
      var jPosts = GARAGE_SUSPENDED_ARBOR.jasminePosts;
      var jasmineLeafDark = [0.13, 0.44, 0.20, 1.0];
      var jasmineLeafLush = [0.20, 0.56, 0.26, 1.0];
      var jasmineWhiteStar = [0.97, 0.97, 0.95, 1.0];
      var jasminePinkBud = [0.95, 0.72, 0.80, 1.0];
      for (var jpi = 0; jpi < jPosts.length; jpi++) {
        var jp = jPosts[jpi];
        var jpBy = Math.max(5.90, computeTerrainElevation(jp.x, jp.z));
        var jpTopY = jpBy + jp.heightM;
        mb.addCylinder(jp.x, jpBy - 0.06, jp.z, 0.054, 0.048, jp.heightM + 0.06, 6, smallPostTimberCol, 0);
        // Twining woody jasmine vine stem & lush climbing foliage column around each of the 5 small posts
        mb.addBranch([jp.x + 0.06, jpBy + 0.05, jp.z + 0.04], [jp.x - 0.05, jpBy + jp.heightM * 0.55, jp.z + 0.06], 0.022, 0.018, 4, [0.36, 0.26, 0.16, 1.0]);
        mb.addLowPolySphere(jp.x, jpBy + jp.heightM * 0.62, jp.z + 0.06, 0.26, 0.42, 0.24, 3, 5, jasmineLeafDark, 0);
        mb.addLowPolySphere(jp.x - 0.08, jpTopY - 0.05, jp.z + 0.18, 0.44, 0.22, 0.42, 3, 6, jasmineLeafLush, 0);
        mb.addJewel(jp.x - 0.04, jpTopY + 0.12, jp.z + 0.22, 0.072, 0.7, jasmineWhiteStar, 0);

        // Horizontal trellis rails & wires linking the 5 small jasmine posts + tie-up wires to the overhead system
        if (jpi < jPosts.length - 1) {
          var jpNext = jPosts[jpi + 1];
          var jnBy = Math.max(5.90, computeTerrainElevation(jpNext.x, jpNext.z));
          mb.addBranch([jp.x, jpBy + jp.heightM - 0.06, jp.z], [jpNext.x, jnBy + jpNext.heightM - 0.06, jpNext.z], 0.026, 0.026, 4, smallPostTimberCol);
          mb.addLine([jp.x, jpBy + 1.45, jp.z], [jpNext.x, jnBy + 1.45, jpNext.z], steelWireCol);

          // Cantilevered Jasmine Car-Shade Canopy projecting perpendicularly inward from the curved white curb boundary into the garage bay
          var midJx = (jp.x + jpNext.x) * 0.5, midJz = (jp.z + jpNext.z) * 0.5;
          var shadeY = (jpTopY + jnBy + jpNext.heightM) * 0.5 + 0.10;
          var segDx = jpNext.x - jp.x, segDz = jpNext.z - jp.z;
          var segLen = Math.hypot(segDx, segDz) || 1;
          var garInNx = -segDz / segLen, garInNz = segDx / segLen;
          var carShadeX1 = midJx + garInNx * 0.80, carShadeZ1 = midJz + garInNz * 0.80;
          var carShadeX2 = midJx + garInNx * 1.55, carShadeZ2 = midJz + garInNz * 1.55;
          mb.addLine([midJx, shadeY - 0.08, midJz], [carShadeX2, shadeY + 0.12, carShadeZ2], steelWireCol);
          mb.addLowPolySphere(carShadeX1, shadeY + 0.04, carShadeZ1, 0.62, 0.17, 0.56, 3, 6, jasmineLeafLush, 0);
          mb.addLowPolySphere(carShadeX2, shadeY + 0.12, carShadeZ2, 0.56, 0.15, 0.52, 3, 6, jasmineLeafDark, 0);
          mb.addJewel(carShadeX1 + 0.12, shadeY + 0.18, carShadeZ1 + 0.08, 0.075, 0.65, jasmineWhiteStar, 0);
          mb.addJewel(carShadeX2 - 0.08, shadeY + 0.22, carShadeZ2 - 0.06, 0.068, 0.65, (jpi % 2 === 0) ? jasminePinkBud : jasmineWhiteStar, 0);
        }
      }
      // Collinear tie-back trellis wires connecting the two ends of the 5 small jasmine posts into the 2 Tall Main Posts!
      var jFirstBy = Math.max(5.90, computeTerrainElevation(jPosts[0].x, jPosts[0].z));
      var jLast = jPosts[jPosts.length - 1];
      var jLastBy = Math.max(5.90, computeTerrainElevation(jLast.x, jLast.z));
      mb.addLine([mpW.x, mpWBaseY + 2.10, mpW.z], [jPosts[0].x, jFirstBy + jPosts[0].heightM - 0.06, jPosts[0].z], steelWireCol);
      mb.addLine([mpW.x, mpWBaseY + 1.45, mpW.z], [jPosts[0].x, jFirstBy + 1.45, jPosts[0].z], steelWireCol);
      mb.addLine([jLast.x, jLastBy + jLast.heightM - 0.06, jLast.z], [mpE.x, mpEBaseY + 2.10, mpE.z], steelWireCol);
      mb.addLine([jLast.x, jLastBy + 1.45, jLast.z], [mpE.x, mpEBaseY + 1.45, mpE.z], steelWireCol);

      // 3) 6 Overhead Tensioned Wires Spanning Between the Stone Basalt Wall and the 2 Main Posts / Spine Cable + 9 Suspended Flower Baskets!
      var hangingFlowerPalette = [
        [0.92, 0.24, 0.58, 1.0], // Vibrant magenta trailing petunia
        [0.96, 0.42, 0.30, 1.0], // Coral-red hanging begonia/geranium
        [0.98, 0.78, 0.16, 1.0], // Golden-yellow hanging bidens
        [0.64, 0.30, 0.88, 1.0], // Violet-purple trailing verbena
        [0.96, 0.94, 0.96, 1.0]  // Cascading white jasmine/alyssum
      ];
      var potTerracottaCol = [0.68, 0.36, 0.20, 1.0];
      var wireCount = GARAGE_SUSPENDED_ARBOR.wireCount;
      var potCounter = 0;
      for (var wi = 0; wi < wireCount; wi++) {
        var wt = wi / (wireCount - 1);
        // North anchor along the Master Spine Cable between the 2 Tall Main Posts
        var nAx = lerp(mpW.x, mpE.x, wt);
        var nAz = lerp(mpW.z, mpE.z, wt);
        var nAy = lerp(spineAnchorY0, spineAnchorY1, wt) - 4.0 * wt * (1.0 - wt) * 0.055;

        // South anchor pinned via short steel eye-pin bracket onto the Stone Basalt Retaining Wall coping!
        var sAx = lerp(101.55, 108.75, wt);
        var sWallProf = computeRetainingWallRampProfile(sAx);
        var sAz = sWallProf.wallZ - 0.16;
        var sAy = sWallProf.wallTopY + 0.14;
        mb.addLine([sAx, sWallProf.wallTopY, sAz], [sAx, sAy, sAz], silverTrim);

        // Draw 6-segment catenary wire across the garage sky (~2.85m clearance above the 5.90m cobblestones!)
        var cSegs = 6;
        for (var cs = 0; cs < cSegs; cs++) {
          var ct0 = cs / cSegs, ct1 = (cs + 1) / cSegs;
          var cSag0 = 4.0 * ct0 * (1.0 - ct0) * 0.14;
          var cSag1 = 4.0 * ct1 * (1.0 - ct1) * 0.14;
          mb.addLine(
            [lerp(nAx, sAx, ct0), lerp(nAy, sAy, ct0) - cSag0, lerp(nAz, sAz, ct0)],
            [lerp(nAx, sAx, ct1), lerp(nAy, sAy, ct1) - cSag1, lerp(nAz, sAz, ct1)],
            steelWireCol
          );
        }

        // Suspend hanging flower baskets along the overhead wires (matching gar_01b mid-air detections!)
        var potPositionsOnWire = (wi % 2 === 1 && wi < wireCount - 1) ? [0.36, 0.68] : [0.52];
        for (var pwi = 0; pwi < potPositionsOnWire.length; pwi++) {
          if (potCounter >= GARAGE_SUSPENDED_ARBOR.suspendedFlowerBaskets) break;
          var ptU = potPositionsOnWire[pwi];
          var pxPot = lerp(nAx, sAx, ptU);
          var pzPot = lerp(nAz, sAz, ptU);
          var pyWire = lerp(nAy, sAy, ptU) - 4.0 * ptU * (1.0 - ptU) * 0.14;
          var pyRim = pyWire - 0.30;
          var flCol = hangingFlowerPalette[potCounter % hangingFlowerPalette.length];

          // 3-wire hanger bridle + terracotta/coco hanging basket + trailing green cascade & vibrant blossoms!
          mb.addLine([pxPot, pyWire, pzPot], [pxPot - 0.10, pyRim, pzPot - 0.08], silverTrim);
          mb.addLine([pxPot, pyWire, pzPot], [pxPot + 0.10, pyRim, pzPot - 0.08], silverTrim);
          mb.addLine([pxPot, pyWire, pzPot], [pxPot, pyRim, pzPot + 0.11], silverTrim);
          mb.addCylinder(pxPot, pyRim - 0.14, pzPot, 0.08, 0.135, 0.15, 6, potTerracottaCol, 0);
          mb.addLowPolySphere(pxPot, pyRim - 0.03, pzPot, 0.21, 0.14, 0.21, 3, 6, [0.18, 0.54, 0.24, 1.0], 0);
          mb.addLowPolySphere(pxPot, pyRim - 0.20, pzPot, 0.14, 0.18, 0.14, 3, 5, [0.15, 0.46, 0.21, 1.0], 0);
          mb.addJewel(pxPot - 0.11, pyRim + 0.04, pzPot + 0.08, 0.072, 0.85, flCol, 0);
          mb.addJewel(pxPot + 0.10, pyRim - 0.02, pzPot - 0.09, 0.068, 0.85, flCol, 0);
          mb.addJewel(pxPot, pyRim - 0.26, pzPot + 0.04, 0.062, 1.1, flCol, 0);
          potCounter++;
        }
      }
      if (mb.catalog) mb.catalog.end('suspended-arbor');
      endStruct();
    }

    if (mb.catalog) return mb.catalog.finish();

    // 3. Planted Orchard & Agroforestry Trees (when Pomar layer is active)
    var staticEnd = groundMesh.triangles.length + mb.triData.length;
    var pickTargets = [];

    if (layerState.structures !== false) {
      var baseStructureTargets = getStructureTargets();
      for (var bst = 0; bst < baseStructureTargets.length; bst++) {
        var stItem = baseStructureTargets[bst];
        stItem.origX = stItem.x;
        stItem.origZ = stItem.z;
        var stTf = structTransforms[stItem.id];
        if (stTf) {
          var sDx = Number(stTf.dx) || 0, sDz = Number(stTf.dz) || 0;
          var sDy = computeTerrainElevation(stItem.origX + sDx, stItem.origZ + sDz) - computeTerrainElevation(stItem.origX, stItem.origZ);
          stItem.x = stItem.origX + sDx;
          stItem.y += sDy;
          stItem.z = stItem.origZ + sDz;
          stItem.rotDeg = Number(stTf.rotDeg) || 0;
        } else {
          stItem.rotDeg = 0;
        }
        pickTargets.push(stItem);
      }
    }

    var lm = state.loteManager || null;
    var visiblePlants = Array.isArray(state.visiblePlants)
      ? state.visiblePlants
      : (Array.isArray(state.plants) ? state.plants : []);
    var visibleBio = Array.isArray(state.visibleBiodiversity)
      ? state.visibleBiodiversity
      : (Array.isArray(state.biodiversity) ? state.biodiversity : []);
    var parsePinsFn = state.parsePlantPins || (lm && lm.parsePlantPins) || null;
    var formatLinesFn = state.formatPlaqueLines || (lm && lm.formatPlaqueLines) || null;
    var getGroupMetaFn = state.getGroupMeta || (lm && lm.getBiodiversityGroupMeta) || null;

    var selectedPlantMap = {};
    if (state.selectedPlantId) selectedPlantMap[state.selectedPlantId] = true;
    if (Array.isArray(state.selectedPlantIds)) {
      for (var spi = 0; spi < state.selectedPlantIds.length; spi++) {
        selectedPlantMap[state.selectedPlantIds[spi]] = true;
      }
    }
    var selectedBioMap = {};
    if (Array.isArray(state.selectedBioIds)) {
      for (var sbi = 0; sbi < state.selectedBioIds.length; sbi++) {
        selectedBioMap[state.selectedBioIds[sbi]] = true;
      }
    }

    var crownIndex = null;
    if (layerState.plants !== false && visiblePlants.length > 0 && parsePinsFn) {
      var inventory = Array.isArray(state.plants) && state.plants.length ? state.plants : visiblePlants;
      crownIndex = indexPlantCrowns(inventory, parsePinsFn, growthYear);
      for (var pi = 0; pi < visiblePlants.length; pi++) {
        var plant = visiblePlants[pi];
        var pins = crownIndex.get(plant.id) || [];
        var catMeta = (state.categoryMap && state.categoryMap[plant.categoria_id]) || { cor_hex: '#10b981' };

        for (var pk = 0; pk < pins.length; pk++) {
          var crown = pins[pk];
          if (!crown) continue;
          var plantOntogeny = crown.tree;
          var tx = crown.x, ty = crown.y, tz = crown.z;
          var pid = String(plant.id || '');
          var isSelected = Boolean(selectedPlantMap[pid]);
          var isHoveredExt = state.hoveredPlantId === pid;
          var isBumping = isSelected || isHoveredExt || Boolean(state.fewPlantBump);
          var pTriStart = mb.triData.length, pLineStart = mb.lineData.length;
          // A banana plant has one fruiting stem. Use the detailed observation
          // in place of its seasonal bunch while the fruit layer is visible.
          if (plantOntogeny.archetype === 'musa-banana-clump') {
            crown.hasBunch = visibleBio.some(function (b) { return b.grupo_id === 'frutos' && b.planta_id === pid; });
          }
          var topY = renderBotanicalPlant3D(mb, crown, sun.dir, pid + '#' + pk, sun.date);
          var pRotDeg = Number(crown.rotDeg) || 0;
          if (Math.abs(pRotDeg) > 1e-4) {
            var pRotRad = (pRotDeg * Math.PI) / 180;
            mb.transformRange(pTriStart, pLineStart, tx, tz, 0, 0, 0, pRotRad);
            var pCosR = Math.cos(pRotRad), pSinR = Math.sin(pRotRad);
            var rotSlotList = function (list) {
              if (!Array.isArray(list)) return;
              for (var rsl = 0; rsl < list.length; rsl++) {
                var sl = list[rsl];
                var sdx = sl.x - tx, sdz = sl.z - tz;
                sl.x = tx + sdx * pCosR - sdz * pSinR;
                sl.z = tz + sdx * pSinR + sdz * pCosR;
                sl.angle = (Number(sl.angle) || 0) + pRotRad;
                if (sl.branchPt) {
                  var bdx = sl.branchPt[0] - tx, bdz = sl.branchPt[2] - tz;
                  sl.branchPt = [tx + bdx * pCosR - bdz * pSinR, sl.branchPt[1], tz + bdx * pSinR + bdz * pCosR];
                }
              }
            };
            rotSlotList(crown.flowerSlots);
            rotSlotList(crown.fruitSlots);
          }

          if (isBumping) {
            var ringR = isHoveredExt ? 1.15 : 0.95;
            mb.addCylinder(tx, ty + 0.04, tz, ringR, ringR, 0.09, 12, isHoveredExt ? [1.0, 0.90, 0.25, 0.92] : [0.98, 0.78, 0.18, 0.85], isSelected || isHoveredExt ? 9 : 10);
          }

          var suffix = pins.length > 1 ? ' #' + (pk + 1) : '';
          var pLines = formatLinesFn
            ? formatLinesFn(plant)
            : { line1: plant.nome_popular, line2: plant.nome_cientifico, line3: plant.placa_linha_3 || '', line4: 'Plantio: ' + (plant.plantio || '') };
          pickTargets.push({
            type: 'plant',
            id: plant.id,
            pinIndex: pk,
            pinCount: pins.length,
            plant: plant,
            ontogeny: plantOntogeny,
            lines: pLines,
            label: plant.nome_popular + suffix,
            isSelected: isSelected,
            isHoveredExt: isHoveredExt,
            isBumping: isBumping,
            x: tx,
            y: topY,
            baseY: ty,
            z: tz,
            rotDeg: pRotDeg,
            color: catMeta.cor_hex || '#10b981'
          });
        }
      }
    }

    // 4. Living 3D Biodiversity, Fauna, Fungi & Woodwork Markers
    function wildlifeFloor(x, z) {
      if (x >= 75.05 && x <= 77.25 && z >= 8.35 && z <= 13.05) {
        return Math.max(2.44, computeTerrainElevation(x, z));
      }
      if (layerState.structures === false) return computeTerrainElevation(x, z);
      return resolveWalkerSurface({ x: x, z: z, floorLevel: wildlifeLevel(x, z) }).y;
    }
    // Pre-resolve flower & fruit attachments onto correspondent host plant branches BEFORE assigning animal routes
    var bioAttachments = new Map();
    var usedSlotMap = {};
    // Resolve all destinations before assigning routes, regardless of CSV order.
    for (var biPre = 0; biPre < visibleBio.length; biPre++) {
      var preBio = visibleBio[biPre];
      if (!preBio.mapa_x || !preBio.mapa_y) continue;
      var pxPre = Number(preBio.mapa_x), pzPre = Number(preBio.mapa_y);
      if (!Number.isFinite(pxPre) || !Number.isFinite(pzPre)) continue;
      if (preBio.grupo_id === 'flores' || preBio.grupo_id === 'frutos') {
        var attPre = resolveBioAttachment(preBio, pxPre, pzPre, crownIndex, usedSlotMap);
        bioAttachments.set(preBio.id, attPre);
        if (preBio.grupo_id === 'flores') {
          var offset = nature.flowerSite(preBio.id, attPre.attached);
          var radians = (Number(preBio.rotacao_deg) || 0) * Math.PI / 180;
          attPre.site = { type: 'flower', y: attPre.y + offset[1],
            x: attPre.x + offset[0]*Math.cos(radians) - offset[2]*Math.sin(radians),
            z: attPre.z + offset[0]*Math.sin(radians) + offset[2]*Math.cos(radians) };
          mb.sites.push(attPre.site);
        }
      }
    }
    if (visibleBio.length > 0) {
      for (var bi = 0; bi < visibleBio.length; bi++) {
        var bio = visibleBio[bi];
        var bx = Number(bio.mapa_x), bz = Number(bio.mapa_y);
        if (!Number.isFinite(bx) || !Number.isFinite(bz) || bio.mapa_x === '' || bio.mapa_y === '') continue;
        var by = computeTerrainElevation(bx, bz);
        var gMeta = getGroupMetaFn ? getGroupMetaFn(bio.grupo_id) : { color: '#f59e0b', shortLabel: bio.grupo_id };
        var gRgb = hexToRgb01(gMeta.color, [0.96, 0.62, 0.04]);

        var markerY;
        var rx = bx, ry = by, rz = bz;
        var att = bioAttachments.get(bio.id) || null;
        if (att && att.attached) {
          rx = att.x; ry = att.y; rz = att.z;
        }

        var organismKind = nature.kindOf(bio);
        var mode = wildlife.movement(organismKind, bio.id);
        var bioRotDeg = Number(bio.rotacao_deg) || 0;
        var bTriStart = mb.triData.length, bLineStart = mb.lineData.length;
        if (bio.grupo_id === 'flores') {
          markerY = nature.addFlower(mb, rx, ry, rz, bio.id, att);
        } else if (bio.grupo_id === 'frutos') {
          markerY = nature.addFruit(mb, rx, ry, rz, bio.id, att);
        } else if (organismKind) {
          if (mode === 'walk' || mode === 'hop' || mode === 'dog') by = wildlifeFloor(bx, bz);
          if (mode === 'swim' && layerState.structures !== false) by = yWater - 0.036;
          var body = null;
          markerY = nature.addOrganism(mb, bio, organismKind, bx, by, bz, hashString01(bio.id), function (pivotY, scale) {
            // Keep supporting leaves, webs and observation rings stationary.
            body = { y: pivotY, scale: scale, tri: (groundMesh.triangles.length + mb.triData.length) / 11,
              line: (groundMesh.lines.length + mb.lineData.length) / 7 };
          });
          if (mode && body) {
            var animal = wildlife.plan(organismKind, bio.id, bx, body.y, bz, hashString01(bio.id), mb.sites, wildlifeFloor, favourites, body.scale);
            animal.target = pickTargets.length;
            animal.labelOffset = markerY - body.y;
            animal.tri = body.tri;
            animal.triEnd = (groundMesh.triangles.length + mb.triData.length) / 11;
            animal.line = body.line;
            animal.lineEnd = (groundMesh.lines.length + mb.lineData.length) / 7;
            animals.push(animal);
          }
        } else {
          // Compact glowing floating diamond/gemstone photo beacon (kept sleek so close-up Dome/Ateliê walk interiors stay unobstructed)
          mb.addLowPolySphere(bx, by + 0.68, bz, 0.12, 0.16, 0.12, 2, 4, gRgb, 2.0);
          markerY = by + 0.92;
        }
        if (Math.abs(bioRotDeg) > 1e-4 && !mode) {
          mb.transformRange(bTriStart, bLineStart, rx, rz, 0, 0, 0, (bioRotDeg * Math.PI) / 180);
        }

        var isBioSelected = Boolean(selectedBioMap[bio.id]);
        var isBioHoveredExt = state.hoveredBioId === bio.id;
        var isBioBumping = isBioSelected || isBioHoveredExt || Boolean(state.fewBioBump);
        if (isBioBumping) {
          var bRingR = isBioHoveredExt ? 0.95 : 0.75;
          var ringBaseY = (att && att.attached && att.crown) ? att.crown.y : by;
          // A filled selection disc would cover the feet of walkers and
          // spiders. Keep the saved location as a thin ground outline.
          if (mode && (isBioSelected || isBioHoveredExt)) {
            var previousPoint = null;
            for (var step = 0; step <= 24; step++) {
              var angle = step * Math.PI / 12;
              var gx = rx + Math.cos(angle) * bRingR, gz = rz + Math.sin(angle) * bRingR;
              var point = [gx, wildlifeFloor(gx, gz) + 0.025, gz];
              if (previousPoint) mb.addLine(previousPoint, point, [gRgb[0], gRgb[1], gRgb[2], 0.74]);
              previousPoint = point;
            }
          } else if (!mode) {
            mb.addCylinder(rx, ringBaseY + 0.04, rz, bRingR, bRingR, 0.08, 10, [gRgb[0], gRgb[1], gRgb[2], 0.88], isBioSelected || isBioHoveredExt ? 9 : 10);
          }
        }

        pickTargets.push({
          type: 'bio',
          organismKind: organismKind,
          attachedPlantId: (att && att.attached) ? att.plantId : null,
          id: bio.id,
          bio: bio,
          grupo_id: bio.grupo_id,
          label: bio.nome_popular,
          isSelected: isBioSelected,
          isHoveredExt: isBioHoveredExt,
          isBumping: isBioBumping,
          x: att && att.site ? att.site.x : rx,
          y: markerY,
          bodyY: att ? (att.site ? att.site.y : att.attached ? ry : by + nature.fruitHeight(bio.id)) : undefined,
          baseY: (att && att.attached && att.crown) ? att.crown.y : by,
          z: att && att.site ? att.site.z : rz,
          approach: att && att.attached ? Math.atan2(rz - att.crown.z, rx - att.crown.x) : undefined,
          rotDeg: bioRotDeg,
          color: gMeta.color || '#f59e0b'
        });
      }
    }

    var reserveStart = (groundMesh.triangles.length + mb.triData.length) / 11;
    if (layerState.structures !== false) drawReserve(mb);
    var reserveEnd = (groundMesh.triangles.length + mb.triData.length) / 11;

    // 4b. Paradise Explorer companions (3D ants, soil earthworms, giant kale umbrella canopy & kid-planted seeds)
    if (state.companionCritters) {
      var domeBedY = computeTerrainElevation(101.4, 17.5);
      // Giant purple-stem kale umbrella canopy + ripe 3D strawberries right on the Dome raised bed (2.8 cm ant world!)
      var domeBedBaseY = computeTerrainElevation(100.15, 18.85) + 0.39;
      var kaleSpots = [
        { x: 101.28, z: 17.42, s: 1.05, y: computeTerrainElevation(101.28, 17.42) },
        { x: 101.56, z: 17.64, s: 0.92, y: computeTerrainElevation(101.56, 17.64) },
        { x: 100.92, z: 17.58, s: 0.85, y: computeTerrainElevation(100.92, 17.58) },
        // Elevated Dome bed kale forest umbrella right on the 0.40 m raised compost ring!
        { x: 102.28, z: 18.18, s: 1.25, y: domeBedBaseY },
        { x: 102.05, z: 17.62, s: 1.15, y: domeBedBaseY },
        { x: 102.42, z: 18.85, s: 1.20, y: domeBedBaseY }
      ];
      kaleSpots.forEach(function (ks, kIdx) {
        var ky = ks.y;
        var stemH = 0.28 * ks.s;
        mb.addCylinder(ks.x, ky, ks.z, 0.024 * ks.s, 0.017 * ks.s, stemH, 6, [0.46, 0.19, 0.44, 1.0], 0);
        for (var lf = 0; lf < 6; lf++) {
          var ang = (lf / 6) * Math.PI * 2 + kIdx * 0.5;
          var lx = ks.x + Math.cos(ang) * 0.15 * ks.s;
          var lz = ks.z + Math.sin(ang) * 0.15 * ks.s;
          mb.addLeafCluster(lx, ky + stemH + 0.05 * ks.s, lz, 0.16 * ks.s, 0.055 * ks.s, 0.12 * ks.s, ang, -0.22, [0.15, 0.56, 0.26, 1.0], [0.30, 0.76, 0.34, 1.0]);
          mb.addBox(ks.x + Math.cos(ang) * 0.08 * ks.s, ky + stemH * 0.90, ks.z + Math.sin(ang) * 0.08 * ks.s, 0.14 * ks.s, 0.013 * ks.s, 0.017 * ks.s, -ang, [0.54, 0.22, 0.48, 1.0], 0);
        }
      });

      // Juicy ripe 3D strawberries nestled directly under the kale umbrella for ants & caterpillars!
      var berrySpots = [
        { x: 102.20, z: 18.32, y: domeBedBaseY },
        { x: 101.96, z: 17.78, y: domeBedBaseY },
        { x: 102.45, z: 18.62, y: domeBedBaseY },
        { x: 101.32, z: 17.56, y: computeTerrainElevation(101.32, 17.56) }
      ];
      berrySpots.forEach(function (bs) {
        mb.addLowPolySphere(bs.x, bs.y + 0.042, bs.z, 0.042, 0.050, 0.042, 3, 6, [0.92, 0.14, 0.20, 1.0], 0);
        mb.addLowPolySphere(bs.x + 0.018, bs.y + 0.052, bs.z + 0.022, 0.008, 0.008, 0.008, 2, 4, [0.98, 0.88, 0.24, 1.0], 0);
        mb.addLowPolySphere(bs.x - 0.020, bs.y + 0.048, bs.z + 0.018, 0.008, 0.008, 0.008, 2, 4, [0.98, 0.88, 0.24, 1.0], 0);
        mb.addLowPolySphere(bs.x, bs.y + 0.088, bs.z, 0.032, 0.012, 0.032, 2, 5, [0.18, 0.62, 0.22, 1.0], 0);
      });

      // Giant glistening dew drops perched on purple-stem kale canopies & purple cabbages (macro ant world!)
      var dewDrops = [
        { x: 102.18, y: domeBedBaseY + 0.42, z: 18.14, r: 0.028 },
        { x: 102.38, y: domeBedBaseY + 0.44, z: 18.24, r: 0.024 },
        { x: 101.96, y: domeBedBaseY + 0.40, z: 17.64, r: 0.026 },
        { x: 102.14, y: domeBedBaseY + 0.41, z: 17.54, r: 0.021 },
        { x: 102.38, y: domeBedBaseY + 0.42, z: 18.92, r: 0.026 },
        { x: 102.52, y: domeBedBaseY + 0.40, z: 18.78, r: 0.022 },
        // Dew jewels perched on the 3 South purple cabbages
        { x: 100.77, y: domeBedBaseY + 0.145, z: 21.00, r: 0.026 },
        { x: 100.07, y: domeBedBaseY + 0.150, z: 21.09, r: 0.028 },
        { x: 99.46, y: domeBedBaseY + 0.142, z: 20.98, r: 0.024 }
      ];
      dewDrops.forEach(function (dd) {
        mb.addLowPolySphere(dd.x, dd.y, dd.z, dd.r, dd.r * 0.86, dd.r, 3, 6, [0.48, 0.88, 0.99, 0.90], 0);
        mb.addLowPolySphere(dd.x - dd.r * 0.28, dd.y + dd.r * 0.36, dd.z - dd.r * 0.28, dd.r * 0.34, dd.r * 0.26, dd.r * 0.34, 2, 4, [0.97, 0.99, 1.0, 1.0], 0);
      });

      // Golden pheromone scent trail guiding ants from the brick mandala up the mosaic wall to the ripe strawberry!
      var domeBaseY = computeTerrainElevation(100.15, 18.85);
      var trailPts = [
        [98.60, domeBaseY + 0.072, 19.06],
        [99.02, domeBaseY + 0.072, 19.02],
        [99.45, domeBaseY + 0.072, 18.92],
        [99.88, domeBaseY + 0.072, 18.78],
        [100.34, domeBaseY + 0.072, 18.66],
        [100.78, domeBaseY + 0.072, 18.56],
        [101.20, domeBaseY + 0.072, 18.48],
        [101.58, domeBaseY + 0.072, 18.42],
        [101.86, domeBaseY + 0.095, 18.36], // base of white mosaic wall
        [101.87, domeBaseY + 0.205, 18.35], // climbing up the mosaic!
        [101.87, domeBaseY + 0.315, 18.35],
        [101.90, domeBaseY + 0.422, 18.34], // over the colorful coping rim!
        [102.04, domeBedBaseY + 0.025, 18.33],
        [102.14, domeBedBaseY + 0.025, 18.32]
      ];
      trailPts.forEach(function (tp, tIdx) {
        var tr = (tIdx >= 8 && tIdx <= 11) ? 0.017 : 0.015;
        mb.addLowPolySphere(tp[0], tp[1], tp[2], tr, tr * 0.72, tr, 2, 5, [0.99, 0.82, 0.26, 1.0], 0);
      });

      // Subtle golden treasure-hunt pearl markers directly beneath the 5 Mosaic Hunt motifs
      var huntAnglesDeg = [136, 54, 94, 34, 74];
      huntAnglesDeg.forEach(function (hDeg) {
        var hRad = (hDeg * Math.PI) / 180;
        var hR = 1.775;
        mb.addLowPolySphere(
          100.15 + Math.cos(hRad) * hR,
          domeBaseY + 0.090,
          18.85 + Math.sin(hRad) * hR,
          0.026, 0.018, 0.026, 2, 6, [0.98, 0.82, 0.22, 1.0], 0
        );
      });

      // Articulated companion ants (6 legs + 2 antennae + segmented body, forward = -Z) scurrying along the kale/strawberry soil loop
      var antCount = 6;
      for (var ai = 0; ai < antCount; ai++) {
        var aPhase = (ai / antCount) * Math.PI * 2;
        var ax = 101.25 + Math.cos(aPhase) * 0.42;
        var az = 17.52 + Math.sin(aPhase) * 0.32;
        var ay = computeTerrainElevation(ax, az) + 0.012;
        var aTri0 = (groundMesh.triangles.length + mb.triData.length) / 11;
        var aLine0 = (groundMesh.lines.length + mb.lineData.length) / 7;
        var antCol = ai % 2 === 0 ? [0.42, 0.16, 0.07, 1.0] : [0.56, 0.23, 0.09, 1.0];
        var antAccent = [0.76, 0.36, 0.12, 1.0];
        // Segmented ant body oriented forward = -Z (gaster +Z, petiole, thorax, head -Z)
        mb.addLowPolySphere(ax, ay + 0.002, az + 0.021, 0.012, 0.010, 0.015, 2, 5, antCol, 0);
        mb.addLowPolySphere(ax, ay + 0.001, az + 0.008, 0.005, 0.005, 0.005, 2, 4, antAccent, 0);
        mb.addLowPolySphere(ax, ay + 0.001, az - 0.001, 0.008, 0.007, 0.010, 2, 5, antCol, 0);
        mb.addLowPolySphere(ax, ay + 0.004, az - 0.017, 0.009, 0.008, 0.009, 2, 5, antCol, 0);
        // 6 jointed legs & 2 curved antennae (lines + tiny joints so hexapod yoga & dance read clearly!)
        for (var aSide = -1; aSide <= 1; aSide += 2) {
          var zPairs = [-0.008, 0.0, 0.008];
          for (var lp = 0; lp < 3; lp++) {
            var pz0 = zPairs[lp];
            var pzTip = lp === 0 ? -0.018 : (lp === 2 ? 0.018 : 0.001);
            var kneePt = [ax + aSide * 0.015, ay + 0.006, az + pz0];
            var footPt = [ax + aSide * 0.024, ay - 0.009, az + pzTip];
            mb.addCylinder(kneePt[0], kneePt[1] - 0.002, kneePt[2], 0.0022, 0.0020, 0.004, 4, antAccent, 0);
            mb.addLine([ax + aSide * 0.006, ay, az + pz0], kneePt, antAccent);
            mb.addLine(kneePt, footPt, antCol);
          }
          // Curved feeler antenna on head (-Z)
          var antBase = [ax + aSide * 0.004, ay + 0.008, az - 0.022];
          var antElbow = [ax + aSide * 0.011, ay + 0.016, az - 0.032];
          var antTip = [ax + aSide * 0.015, ay + 0.013, az - 0.042];
          mb.addLine(antBase, antElbow, antAccent);
          mb.addLine(antElbow, antTip, antAccent);
        }
        var antObj = wildlife.plan('beetle', 'companion-ant-' + ai, ax, ay, az, (ai + 1) * 0.17, [], wildlifeFloor, [], 1.0);
        if (antObj) {
          antObj.mode = 'ant';
          antObj.kind = 'ant';
          antObj.legs = [0, 1, 2, 3].map(function (seg) {
            var p0 = aPhase + seg * (Math.PI / 2);
            var p1 = p0 + Math.PI / 2;
            var fx = 101.25 + Math.cos(p0) * 0.42, fz = 17.52 + Math.sin(p0) * 0.32;
            var tx = 101.25 + Math.cos(p1) * 0.42, tz = 17.52 + Math.sin(p1) * 0.32;
            var fy = computeTerrainElevation(fx, fz) + 0.012;
            var ty = computeTerrainElevation(tx, tz) + 0.012;
            return {
              from: { x: fx, y: fy, z: fz, type: '' },
              to: { x: tx, y: ty, z: tz, type: '' },
              start: seg * 2.2,
              travel: 1.9,
              pause: 0.3,
              heading: Math.atan2(tx - fx, -(tz - fz)),
              heights: [fy, (fy + ty) * 0.5, ty],
              fast: false,
              bend: 0
            };
          });
          antObj.duration = 8.8;
          antObj.elapsed = (ai * 1.45) % 8.8;
          antObj.leg = Math.floor(antObj.elapsed / 2.2) % 4;
          antObj.target = pickTargets.length;
          antObj.labelOffset = 0.08;
          antObj.tri = aTri0;
          antObj.triEnd = (groundMesh.triangles.length + mb.triData.length) / 11;
          antObj.line = aLine0;
          antObj.lineEnd = (groundMesh.lines.length + mb.lineData.length) / 7;
          animals.push(antObj);
          pickTargets.push({
            type: 'bio',
            id: 'companion-ant-' + ai,
            label: 'Formiga da Horta / Garden Ant',
            x: ax, y: ay + 0.08, bodyY: ay, z: az,
            color: '#f59e0b'
          });
        }
      }

      // Vertical wall-climbing ants marching up the purple-stem kale stalk!
      for (var ca = 0; ca < 3; ca++) {
        var cStemX = 101.28, cStemZ = 17.44;
        var cBaseY = computeTerrainElevation(cStemX, cStemZ);
        var cTri0 = (groundMesh.triangles.length + mb.triData.length) / 11;
        var cLine0 = (groundMesh.lines.length + mb.lineData.length) / 7;
        var cCol = [0.22, 0.09, 0.05, 1.0];
        mb.addLowPolySphere(cStemX, cBaseY + 0.06, cStemZ + 0.015, 0.011, 0.014, 0.010, 2, 4, cCol, 0);
        mb.addLowPolySphere(cStemX, cBaseY + 0.08, cStemZ, 0.008, 0.010, 0.008, 2, 4, cCol, 0);
        mb.addLowPolySphere(cStemX, cBaseY + 0.098, cStemZ - 0.006, 0.009, 0.009, 0.009, 2, 4, cCol, 0);
        for (var cSide = -1; cSide <= 1; cSide += 2) {
          mb.addLine([cStemX + cSide * 0.005, cBaseY + 0.08, cStemZ], [cStemX + cSide * 0.018, cBaseY + 0.085, cStemZ - 0.006], cCol);
          mb.addLine([cStemX + cSide * 0.004, cBaseY + 0.104, cStemZ - 0.009], [cStemX + cSide * 0.012, cBaseY + 0.118, cStemZ - 0.018], cCol);
        }
        var climbAnt = wildlife.plan('beetle', 'climbing-ant-' + ca, cStemX, cBaseY + 0.08, cStemZ, (ca + 5) * 0.19, [], wildlifeFloor, [], 1.0);
        if (climbAnt) {
          climbAnt.mode = 'ant';
          climbAnt.kind = 'ant';
          climbAnt.legs = [
            {
              from: { x: cStemX, y: cBaseY + 0.02, z: cStemZ, type: '' },
              to: { x: cStemX, y: cBaseY + 0.28, z: cStemZ, type: '' },
              start: 0, travel: 2.8, pause: 0.2, heading: 0,
              heights: [cBaseY + 0.02, cBaseY + 0.15, cBaseY + 0.28], fast: false, bend: 0
            },
            {
              from: { x: cStemX, y: cBaseY + 0.28, z: cStemZ, type: '' },
              to: { x: cStemX, y: cBaseY + 0.02, z: cStemZ, type: '' },
              start: 3.0, travel: 2.6, pause: 0.2, heading: Math.PI,
              heights: [cBaseY + 0.28, cBaseY + 0.15, cBaseY + 0.02], fast: false, bend: 0
            }
          ];
          climbAnt.duration = 5.8;
          climbAnt.elapsed = (ca * 1.9) % 5.8;
          climbAnt.leg = climbAnt.elapsed < 3.0 ? 0 : 1;
          climbAnt.target = pickTargets.length;
          climbAnt.labelOffset = 0.07;
          climbAnt.tri = cTri0;
          climbAnt.triEnd = (groundMesh.triangles.length + mb.triData.length) / 11;
          climbAnt.line = cLine0;
          climbAnt.lineEnd = (groundMesh.lines.length + mb.lineData.length) / 7;
          animals.push(climbAnt);
          pickTargets.push({
            type: 'bio',
            id: 'climbing-ant-' + ca,
            label: 'Formiga Escaladora / Climbing Ant',
            x: cStemX, y: cBaseY + 0.16, bodyY: cBaseY + 0.08, z: cStemZ,
            color: '#fbbf24'
          });
        }
      }

      // Gentle pinkish earthworms wriggling near the moist strawberry & kale soil
      for (var wi = 0; wi < 3; wi++) {
        var wx = 100.95 + wi * 0.32;
        var wz = 17.38 + (wi % 2) * 0.24;
        var wy = computeTerrainElevation(wx, wz) + 0.011;
        var wCol = [0.84, 0.46, 0.44, 1.0];
        var wTri0 = (groundMesh.triangles.length + mb.triData.length) / 11;
        var wLine0 = (groundMesh.lines.length + mb.lineData.length) / 7;
        for (var ws = 0; ws < 5; ws++) {
          mb.addLowPolySphere(wx + Math.sin(ws * 0.9) * 0.016, wy, wz + (ws - 2) * 0.022, 0.010, 0.008, 0.014, 2, 4, wCol, 0);
        }
        var wormObj = wildlife.plan('caterpillar', 'companion-worm-' + wi, wx, wy, wz, (wi + 3) * 0.21, [], wildlifeFloor, [], 1.0);
        if (wormObj) {
          wormObj.legs = [0, 1].map(function (seg) {
            var dirS = seg === 0 ? 1 : -1;
            var fx = wx, fz = wz - dirS * 0.14;
            var tx = wx + dirS * 0.04, tz = wz + dirS * 0.14;
            return {
              from: { x: fx, y: wy, z: fz, type: '' },
              to: { x: tx, y: wy, z: tz, type: '' },
              start: seg * 4.5,
              travel: 3.8,
              pause: 0.7,
              heading: Math.atan2(tx - fx, tz - fz),
              heights: [wy, wy],
              fast: false,
              bend: 0.04
            };
          });
          wormObj.duration = 9.0;
          wormObj.elapsed = wi * 2.1;
          wormObj.leg = Math.floor(wormObj.elapsed / 4.5) % 2;
          wormObj.target = pickTargets.length;
          wormObj.labelOffset = 0.08;
          wormObj.tri = wTri0;
          wormObj.triEnd = (groundMesh.triangles.length + mb.triData.length) / 11;
          wormObj.line = wLine0;
          wormObj.lineEnd = (groundMesh.lines.length + mb.lineData.length) / 7;
          animals.push(wormObj);
          pickTargets.push({
            type: 'bio',
            id: 'companion-worm-' + wi,
            label: 'Minhoca Amiga / Garden Worm',
            x: wx, y: wy + 0.08, bodyY: wy, z: wz,
            color: '#fb7185'
          });
        }
      }
      void domeBedY;
    }

    // Playable Unisex 7-Year-Old Humanoid Explorer ("Explorador Mirim", ~0.94m tall)
    // High-density smooth-normal anatomical lofting (24-28 segments, multi-ring joints, layered 3D hair locks, subsurface wrap lighting mat=-1.0).
    function buildExplorerOutfitActor(outfitId) {
      var eTri0 = groundTriVertOff + (mb.triData.length / 11);
      var eLine0 = groundLineVertOff + (mb.lineData.length / 7);
      var skin = [0.96, 0.81, 0.71, 1.0];
      var skinShade = [0.90, 0.73, 0.63, 1.0];
      var cheek = [0.95, 0.69, 0.64, 1.0];
      var hairDark = [0.29, 0.20, 0.14, 1.0];
      var hair = [0.40, 0.28, 0.19, 1.0];
      var hairLight = [0.53, 0.39, 0.26, 1.0];
      var eyeDark = [0.10, 0.11, 0.14, 1.0];
      var eyeIris = [0.38, 0.48, 0.39, 1.0];
      var eyeWhite = [0.98, 0.98, 0.99, 1.0];
      var lipCol = [0.84, 0.45, 0.46, 1.0];
      var cream = [0.96, 0.93, 0.87, 1.0];

      function rot3(vx, vy, vz, yaw, pitch, roll) {
        var x = vx, y = vy, z = vz;
        if (roll) {
          var cR = Math.cos(roll), sR = Math.sin(roll);
          var xr = x * cR - y * sR;
          y = x * sR + y * cR;
          x = xr;
        }
        if (pitch) {
          var cP = Math.cos(pitch), sP = Math.sin(pitch);
          var yp = y * cP - z * sP;
          z = y * sP + z * cP;
          y = yp;
        }
        if (yaw) {
          var cY = Math.cos(yaw), sY = Math.sin(yaw);
          var xy = x * cY - z * sY;
          z = x * sY + z * cY;
          x = xy;
        }
        return [x, y, z];
      }

      var curBoneFlag = -1.0; // Exact rigid skeletal bone ID encoded in aMatFlag (restored to -1.0 / 2.0 in VERT_SRC!)
      // High-density smooth-shaded orientable ellipsoid (default 16x26 = 832 smooth triangles, mat=-1.0 subsurface wrap)
      function smoothEllipsoid(cx, cy, cz, rx, ry, rz, col, nLat, nLon, yaw, pitch, roll, mat) {
        var lat = nLat || 14;
        var lon = nLon || 24;
        var mFlag = mat !== undefined ? mat : curBoneFlag;
        var last = null;
        for (var i = 0; i <= lat; i++) {
          var th = (i / lat) * Math.PI;
          var sT = Math.sin(th), cT = Math.cos(th);
          var row = [];
          for (var j = 0; j <= lon; j++) {
            var ph = (j / lon) * Math.PI * 2;
            var dx = sT * Math.cos(ph), dy = cT, dz = sT * Math.sin(ph);
            var lp = rot3(dx * rx, dy * ry, dz * rz, yaw, pitch, roll);
            var gx = dx / Math.max(1e-4, rx), gy = dy / Math.max(1e-4, ry), gz = dz / Math.max(1e-4, rz);
            var gl = Math.hypot(gx, gy, gz) || 1;
            var ln = rot3(gx / gl, gy / gl, gz / gl, yaw, pitch, roll);
            row.push({ p: [cx + lp[0], cy + lp[1], cz + lp[2]], n: ln });
            if (i > 0 && j > 0) {
              var a = last[j - 1], b = row[j], c = row[j - 1], d = last[j];
              if (i < lat) mb.addTri(a.p, b.p, c.p, col, mFlag, a.n, b.n, c.n);
              if (i > 1) mb.addTri(a.p, d.p, b.p, col, mFlag, a.n, d.n, b.n);
            }
          }
          last = row;
        }
      }

      // Continuous multi-ring curved 3D anatomical loft with parallel-transported elliptical cross-sections,
      // rounded hemispherical end-caps, and exact analytical smooth per-vertex normals!
      function smoothTube(rawRings, nSeg, capStart, capEnd, mat) {
        if (!rawRings || rawRings.length < 2) return;
        var segs = nSeg || 22;
        var mFlag = mat !== undefined ? mat : curBoneFlag;
        var rings = [];
        function tangentAt(arr, idx) {
          var a = arr[Math.max(0, idx - 1)];
          var b = arr[Math.min(arr.length - 1, idx + 1)];
          var tx = b.x - a.x, ty = b.y - a.y, tz = b.z - a.z;
          var tl = Math.hypot(tx, ty, tz);
          return tl > 1e-5 ? [tx / tl, ty / tl, tz / tl] : [0, 1, 0];
        }
        if (capStart) {
          var r0 = rawRings[0], t0 = tangentAt(rawRings, 0);
          var cLen0 = Math.min(r0.rx, r0.rz) * 0.52;
          rings.push({ x: r0.x - t0[0] * cLen0, y: r0.y - t0[1] * cLen0, z: r0.z - t0[2] * cLen0, rx: r0.rx * 0.16, rz: r0.rz * 0.16, col: r0.col, mat: r0.mat });
          rings.push({ x: r0.x - t0[0] * cLen0 * 0.55, y: r0.y - t0[1] * cLen0 * 0.55, z: r0.z - t0[2] * cLen0 * 0.55, rx: r0.rx * 0.74, rz: r0.rz * 0.74, col: r0.col, mat: r0.mat });
        }
        for (var k = 0; k < rawRings.length; k++) rings.push(rawRings[k]);
        if (capEnd) {
          var rE = rawRings[rawRings.length - 1], tE = tangentAt(rawRings, rawRings.length - 1);
          var cLenE = Math.min(rE.rx, rE.rz) * 0.52;
          rings.push({ x: rE.x + tE[0] * cLenE * 0.55, y: rE.y + tE[1] * cLenE * 0.55, z: rE.z + tE[2] * cLenE * 0.55, rx: rE.rx * 0.74, rz: rE.rz * 0.74, col: rE.col, mat: rE.mat });
          rings.push({ x: rE.x + tE[0] * cLenE, y: rE.y + tE[1] * cLenE, z: rE.z + tE[2] * cLenE, rx: rE.rx * 0.16, rz: rE.rz * 0.16, col: rE.col, mat: rE.mat });
        }

        var M = rings.length;
        var frames = [];
        var prevU = null;
        for (var i = 0; i < M; i++) {
          var T = tangentAt(rings, i);
          var ux, uy, uz;
          if (!prevU) {
            // Anchor U along Left-Right (+X) whenever spine isn't purely lateral so rx=width, rz=depth/thickness
            var ref = Math.abs(T[0]) < 0.90 ? [1, 0, 0] : [0, 0, 1];
            var dRef = ref[0] * T[0] + ref[1] * T[1] + ref[2] * T[2];
            ux = ref[0] - T[0] * dRef;
            uy = ref[1] - T[1] * dRef;
            uz = ref[2] - T[2] * dRef;
          } else {
            var dPrev = prevU[0] * T[0] + prevU[1] * T[1] + prevU[2] * T[2];
            ux = prevU[0] - T[0] * dPrev;
            uy = prevU[1] - T[1] * dPrev;
            uz = prevU[2] - T[2] * dPrev;
          }
          var uL = Math.hypot(ux, uy, uz) || 1;
          var U = [ux / uL, uy / uL, uz / uL];
          // V = normalize(T x U) guarantees right-handed basis (U x V = +T, V x T = +U)
          var vx = T[1] * U[2] - T[2] * U[1];
          var vy = T[2] * U[0] - T[0] * U[2];
          var vz = T[0] * U[1] - T[1] * U[0];
          var vL = Math.hypot(vx, vy, vz) || 1;
          var V = [vx / vL, vy / vL, vz / vL];
          prevU = U;
          frames.push({ T: T, U: U, V: V });
        }

        var grid = [];
        for (var ri = 0; ri < M; ri++) {
          var rg = rings[ri], fr = frames[ri];
          var pts = [];
          for (var j = 0; j <= segs; j++) {
            var ang = (j / segs) * Math.PI * 2;
            var ca = Math.cos(ang), sa = Math.sin(ang);
            var px = rg.x + fr.U[0] * (ca * rg.rx) + fr.V[0] * (sa * rg.rz);
            var py = rg.y + fr.U[1] * (ca * rg.rx) + fr.V[1] * (sa * rg.rz);
            var pz = rg.z + fr.U[2] * (ca * rg.rx) + fr.V[2] * (sa * rg.rz);
            var dTx = fr.U[0] * (-sa * rg.rx) + fr.V[0] * (ca * rg.rz);
            var dTy = fr.U[1] * (-sa * rg.rx) + fr.V[1] * (ca * rg.rz);
            var dTz = fr.U[2] * (-sa * rg.rx) + fr.V[2] * (ca * rg.rz);
            pts.push({ p: [px, py, pz], dTheta: [dTx, dTy, dTz], n: [0, 1, 0] });
          }
          grid.push(pts);
        }

        for (var ni = 0; ni < M; ni++) {
          for (var nj = 0; nj <= segs; nj++) {
            var pPrev = grid[Math.max(0, ni - 1)][nj].p;
            var pNext = grid[Math.min(M - 1, ni + 1)][nj].p;
            var dSx = pNext[0] - pPrev[0], dSy = pNext[1] - pPrev[1], dSz = pNext[2] - pPrev[2];
            var dt = grid[ni][nj].dTheta;
            var nx = dt[1] * dSz - dt[2] * dSy;
            var ny = dt[2] * dSx - dt[0] * dSz;
            var nz = dt[0] * dSy - dt[1] * dSx;
            var nl = Math.hypot(nx, ny, nz) || 1;
            grid[ni][nj].n = [nx / nl, ny / nl, nz / nl];
          }
        }

        for (var qi = 0; qi < M - 1; qi++) {
          var cRing = rings[qi + 1].col || rings[qi].col;
          var qFlag = rings[qi + 1].mat !== undefined ? rings[qi + 1].mat : (rings[qi].mat !== undefined ? rings[qi].mat : mFlag);
          for (var qj = 0; qj < segs; qj++) {
            var v00 = grid[qi][qj], v10 = grid[qi][qj + 1];
            var v11 = grid[qi + 1][qj + 1], v01 = grid[qi + 1][qj];
            mb.addTri(v00.p, v10.p, v11.p, cRing, qFlag, v00.n, v10.n, v11.n);
            mb.addTri(v00.p, v11.p, v01.p, cRing, qFlag, v00.n, v11.n, v01.n);
          }
        }

        if (capStart) {
          var f0 = frames[0], rg0 = rings[0];
          var cf0 = rg0.mat !== undefined ? rg0.mat : mFlag;
          var nStart = [-f0.T[0], -f0.T[1], -f0.T[2]];
          var pC0 = [rg0.x, rg0.y, rg0.z];
          for (var cs = 0; cs < segs; cs++) {
            mb.addTri(pC0, grid[0][cs + 1].p, grid[0][cs].p, rg0.col, cf0, nStart, grid[0][cs + 1].n, grid[0][cs].n);
          }
        }
        if (capEnd) {
          var fE = frames[M - 1], rgE = rings[M - 1];
          var cfE = rgE.mat !== undefined ? rgE.mat : mFlag;
          var nEnd = [fE.T[0], fE.T[1], fE.T[2]];
          var pCE = [rgE.x, rgE.y, rgE.z];
          for (var ce = 0; ce < segs; ce++) {
            mb.addTri(pCE, grid[M - 1][ce].p, grid[M - 1][ce + 1].p, rgE.col, cfE, nEnd, grid[M - 1][ce].n, grid[M - 1][ce + 1].n);
          }
        }
      }

      var topCol, trimCol, sleeveCol, pantsCol, shoeCol, soleCol, sockCol;
      var isShortSleeves = false;
      var isShorts = false;
      var hasDrapedBearHood = false;
      var hasCrochetedBear = false;

      if (outfitId === 'scout') {
        topCol = [0.77, 0.67, 0.49, 1.0];
        trimCol = [0.58, 0.47, 0.30, 1.0];
        sleeveCol = [0.75, 0.65, 0.47, 1.0];
        pantsCol = [0.35, 0.43, 0.27, 1.0];
        shoeCol = [0.45, 0.30, 0.18, 1.0];
        soleCol = [0.25, 0.19, 0.14, 1.0];
        sockCol = [0.93, 0.89, 0.78, 1.0];
        isShorts = true;
        isShortSleeves = true;
      } else if (outfitId === 'crochet-bear') {
        topCol = [0.83, 0.21, 0.25, 1.0];
        trimCol = [0.70, 0.15, 0.20, 1.0];
        sleeveCol = topCol;
        pantsCol = [0.19, 0.31, 0.50, 1.0];
        shoeCol = [0.16, 0.45, 0.56, 1.0];
        soleCol = [0.94, 0.94, 0.91, 1.0];
        sockCol = [0.93, 0.94, 0.96, 1.0];
        isShortSleeves = true;
        isShorts = true;
        hasCrochetedBear = true;
      } else if (outfitId === 'red-jacket') {
        topCol = [0.80, 0.16, 0.20, 1.0];
        trimCol = [0.64, 0.12, 0.15, 1.0];
        sleeveCol = topCol;
        pantsCol = [0.17, 0.18, 0.22, 1.0];
        shoeCol = [0.20, 0.21, 0.26, 1.0];
        soleCol = [0.74, 0.18, 0.20, 1.0];
        sockCol = skin;
        isShorts = true;
      } else if (outfitId === 'builder') {
        topCol = [0.18, 0.20, 0.24, 1.0];
        trimCol = [0.26, 0.28, 0.33, 1.0];
        sleeveCol = topCol;
        pantsCol = [0.24, 0.31, 0.44, 1.0];
        shoeCol = [0.38, 0.24, 0.15, 1.0];
        soleCol = [0.58, 0.39, 0.21, 1.0];
        sockCol = pantsCol;
      } else if (outfitId === 'helmet-stripes') {
        topCol = [0.19, 0.38, 0.76, 1.0];
        trimCol = [0.96, 0.96, 0.98, 1.0];
        sleeveCol = topCol;
        pantsCol = [0.26, 0.34, 0.46, 1.0];
        shoeCol = [0.16, 0.17, 0.21, 1.0];
        soleCol = [0.92, 0.90, 0.85, 1.0];
        sockCol = [0.93, 0.94, 0.96, 1.0];
        isShortSleeves = true;
        isShorts = true;
      } else if (outfitId === 'stargazer') {
        topCol = [0.19, 0.25, 0.50, 1.0];
        trimCol = [0.96, 0.76, 0.24, 1.0];
        sleeveCol = [0.21, 0.28, 0.54, 1.0];
        pantsCol = [0.17, 0.22, 0.36, 1.0];
        shoeCol = [0.84, 0.39, 0.24, 1.0];
        soleCol = cream;
        sockCol = pantsCol;
      } else {
        // Signature 'bear-jacket': heather-grey zip hoodie w/ draped bear-ear hood on back (exposing sculpted chestnut hair!), lime teddy & royal-blue joggers
        topCol = [0.53, 0.55, 0.59, 1.0];
        trimCol = [0.43, 0.45, 0.49, 1.0];
        sleeveCol = [0.54, 0.56, 0.60, 1.0];
        pantsCol = [0.22, 0.39, 0.69, 1.0];
        shoeCol = [0.19, 0.23, 0.31, 1.0];
        soleCol = [0.94, 0.94, 0.91, 1.0];
        sockCol = [0.93, 0.95, 0.97, 1.0];
        hasDrapedBearHood = true;
      }

      // 1. Multi-Ring Sculpted Sneakers / Trail Boots & Anatomically Curved Child Legs (exact bone IDs: L thigh -17/shin -18, R thigh -19/shin -20!)
      for (var side = -1; side <= 1; side += 2) {
        var lx = side * 0.055;
        var thighBone = side < 0 ? -17.0 : -19.0;
        var shinBone = side < 0 ? -18.0 : -20.0;
        curBoneFlag = shinBone;
        // Cushioned rubber outsole + colored sneaker vamp (clearly visible on top!) + low subtle rubber toe bumper
        smoothTube([
          { x: lx, y: 0.009, z: 0.036, rx: 0.034, rz: 0.009, col: soleCol },
          { x: lx, y: 0.009, z: -0.004, rx: 0.036, rz: 0.009, col: soleCol },
          { x: lx, y: 0.009, z: -0.048, rx: 0.038, rz: 0.009, col: soleCol },
          { x: lx, y: 0.011, z: -0.082, rx: 0.033, rz: 0.010, col: soleCol }
        ], 20, true, true);
        smoothTube([
          { x: lx, y: 0.033, z: 0.030, rx: 0.031, rz: 0.021, col: shoeCol },
          { x: lx, y: 0.037, z: -0.006, rx: 0.034, rz: 0.024, col: shoeCol },
          { x: lx, y: 0.030, z: -0.046, rx: 0.035, rz: 0.019, col: shoeCol },
          { x: lx, y: 0.022, z: -0.076, rx: 0.030, rz: 0.014, col: shoeCol }
        ], 20, true, true);
        // Subtle front rubber toe-bumper trim + tongue & 2 neat laces
        smoothEllipsoid(lx, 0.015, -0.078, 0.029, 0.008, 0.015, soleCol, 8, 16);
        smoothEllipsoid(lx, 0.048, 0.002, 0.029, 0.011, 0.031, shoeCol, 8, 16);
        smoothEllipsoid(lx, 0.041, -0.032, 0.018, 0.004, 0.005, soleCol, 6, 12);
        smoothEllipsoid(lx, 0.036, -0.047, 0.017, 0.004, 0.005, soleCol, 6, 12);

        if (outfitId === 'builder') {
          // Smooth calf-high muddy farm boots + rolled cuff + tapered denim jeans
          smoothTube([
            { x: lx, y: 0.048, z: 0.002, rx: 0.034, rz: 0.035, col: shoeCol },
            { x: lx, y: 0.108, z: 0.004, rx: 0.037, rz: 0.038, col: shoeCol },
            { x: lx, y: 0.168, z: 0.002, rx: 0.040, rz: 0.041, col: shoeCol },
            { x: lx, y: 0.178, z: 0.001, rx: 0.042, rz: 0.042, col: trimCol }
          ], 20, false, false);
          smoothTube([
            { x: lx, y: 0.176, z: 0.001, rx: 0.039, rz: 0.040, col: pantsCol, mat: shinBone },
            { x: lx, y: 0.212, z: -0.006, rx: 0.040, rz: 0.041, col: pantsCol, mat: thighBone },
            { x: lx * 0.96, y: 0.278, z: -0.002, rx: 0.044, rz: 0.045, col: pantsCol, mat: thighBone },
            { x: lx * 0.88, y: 0.348, z: 0.004, rx: 0.049, rz: 0.049, col: pantsCol, mat: thighBone }
          ], 20, false, true);
        } else if (isShorts) {
          var hasCrewSocks = (outfitId === 'scout' || outfitId === 'crochet-bear' || outfitId === 'helmet-stripes');
          // Anatomically contoured ankle -> gastrocnemius calf -> rounded child knee!
          smoothTube([
            { x: lx, y: 0.048, z: 0.002, rx: 0.026, rz: 0.028, col: hasCrewSocks ? sockCol : skin, mat: shinBone },
            { x: lx, y: 0.088, z: 0.003, rx: 0.028, rz: 0.030, col: hasCrewSocks ? sockCol : skin, mat: shinBone },
            { x: lx, y: 0.102, z: 0.004, rx: 0.029, rz: 0.031, col: skin, mat: shinBone },
            { x: lx, y: 0.144, z: 0.007, rx: 0.033, rz: 0.036, col: skin, mat: shinBone },
            { x: lx, y: 0.194, z: -0.007, rx: 0.032, rz: 0.034, col: skin, mat: thighBone },
            { x: lx * 0.98, y: 0.228, z: -0.005, rx: 0.034, rz: 0.035, col: skin, mat: thighBone }
          ], 20, false, true);
          if (hasCrewSocks) {
            smoothEllipsoid(lx, 0.098, 0.003, 0.031, 0.009, 0.032, sockCol, 8, 16, 0, 0, 0, shinBone);
          }
          // Relaxed-fit tailored shorts leg w/ soft hem fold
          curBoneFlag = thighBone;
          smoothTube([
            { x: lx * 0.98, y: 0.218, z: -0.004, rx: 0.044, rz: 0.045, col: pantsCol },
            { x: lx * 0.97, y: 0.232, z: -0.003, rx: 0.045, rz: 0.046, col: pantsCol },
            { x: lx * 0.94, y: 0.286, z: 0.000, rx: 0.047, rz: 0.048, col: pantsCol },
            { x: lx * 0.88, y: 0.350, z: 0.005, rx: 0.051, rz: 0.051, col: pantsCol }
          ], 20, false, true);
        } else {
          // Smooth tapered joggers/trousers w/ ribbed ankle cuff & subtle knee articulation
          smoothTube([
            { x: lx, y: 0.052, z: 0.002, rx: 0.031, rz: 0.032, col: trimCol, mat: shinBone },
            { x: lx, y: 0.072, z: 0.002, rx: 0.035, rz: 0.036, col: pantsCol, mat: shinBone },
            { x: lx, y: 0.138, z: 0.005, rx: 0.039, rz: 0.041, col: pantsCol, mat: shinBone },
            { x: lx, y: 0.196, z: -0.006, rx: 0.039, rz: 0.040, col: pantsCol, mat: thighBone },
            { x: lx * 0.95, y: 0.274, z: -0.002, rx: 0.044, rz: 0.045, col: pantsCol, mat: thighBone },
            { x: lx * 0.88, y: 0.350, z: 0.005, rx: 0.050, rz: 0.050, col: pantsCol, mat: thighBone }
          ], 20, false, true);
        }
      }

      // 2. Continuous Sculpted Pelvis (bone 0 = -1.0), Waist, Ribcage, Sloping Child Shoulders & Collar (bone 1 = -11.0!)
      curBoneFlag = -1.0;
      smoothTube([
        { x: 0, y: 0.308, z: 0.007, rx: 0.088, rz: 0.064, col: pantsCol },
        { x: 0, y: 0.336, z: 0.008, rx: 0.101, rz: 0.075, col: pantsCol },
        { x: 0, y: 0.362, z: 0.005, rx: 0.103, rz: 0.076, col: pantsCol }
      ], 24, true, true);

      curBoneFlag = -11.0;
      smoothTube([
        { x: 0, y: 0.358, z: 0.004, rx: 0.106, rz: 0.078, col: trimCol },
        { x: 0, y: 0.376, z: 0.003, rx: 0.108, rz: 0.079, col: topCol },
        { x: 0, y: 0.418, z: 0.002, rx: 0.100, rz: 0.073, col: topCol },
        { x: 0, y: 0.474, z: 0.000, rx: 0.106, rz: 0.077, col: topCol },
        { x: 0, y: 0.526, z: 0.000, rx: 0.112, rz: 0.076, col: topCol },
        { x: 0, y: 0.562, z: 0.001, rx: 0.104, rz: 0.070, col: topCol },
        { x: 0, y: 0.588, z: 0.002, rx: 0.068, rz: 0.056, col: trimCol },
        { x: 0, y: 0.600, z: 0.002, rx: 0.050, rz: 0.046, col: trimCol }
      ], 26, false, true);

      // Outfit torso details (100% smooth curves — zero sharp boxes!)
      if (outfitId === 'bear-jacket') {
        // Front center zipper track + sky-blue pull tab + warm inner tee V-neck
        smoothTube([
          { x: 0, y: 0.362, z: -0.079, rx: 0.005, rz: 0.004, col: [0.15, 0.16, 0.19, 1.0] },
          { x: 0, y: 0.505, z: -0.077, rx: 0.005, rz: 0.004, col: [0.15, 0.16, 0.19, 1.0] }
        ], 10, true, true);
        smoothEllipsoid(0, 0.488, -0.084, 0.009, 0.012, 0.006, [0.68, 0.82, 0.95, 1.0], 8, 12);
        smoothEllipsoid(0, 0.548, -0.056, 0.048, 0.046, 0.028, [0.36, 0.43, 0.50, 1.0], 10, 16);
        // Adorable high-poly LIME-GREEN plush teddy bear peeking out of the half-zipped hoodie chest!
        var limeBear = [0.58, 0.79, 0.25, 1.0];
        var limeDark = [0.45, 0.65, 0.18, 1.0];
        smoothEllipsoid(0.0, 0.542, -0.092, 0.038, 0.036, 0.030, limeBear, 12, 18);
        smoothEllipsoid(-0.028, 0.572, -0.088, 0.014, 0.014, 0.011, limeDark, 10, 14);
        smoothEllipsoid(0.028, 0.572, -0.088, 0.014, 0.014, 0.011, limeDark, 10, 14);
        smoothEllipsoid(0.0, 0.533, -0.118, 0.016, 0.013, 0.011, [0.83, 0.91, 0.48, 1.0], 10, 14);
        smoothEllipsoid(0.0, 0.538, -0.127, 0.005, 0.004, 0.004, eyeDark, 8, 10);
        smoothEllipsoid(-0.014, 0.550, -0.118, 0.005, 0.005, 0.004, eyeDark, 8, 10);
        smoothEllipsoid(0.014, 0.550, -0.118, 0.005, 0.005, 0.004, eyeDark, 8, 10);
        // Soft curved kangaroo pockets
        smoothEllipsoid(-0.060, 0.412, -0.070, 0.026, 0.030, 0.012, trimCol, 10, 14, 0, 0, 0.25);
        smoothEllipsoid(0.060, 0.412, -0.070, 0.026, 0.030, 0.012, trimCol, 10, 14, 0, 0, -0.25);
      } else if (outfitId === 'scout') {
        var scarfCol = [0.89, 0.36, 0.20, 1.0];
        var gold = [0.95, 0.78, 0.22, 1.0];
        smoothEllipsoid(0, 0.584, -0.004, 0.078, 0.020, 0.072, scarfCol, 10, 18);
        smoothTube([
          { x: 0, y: 0.576, z: -0.068, rx: 0.044, rz: 0.012, col: scarfCol },
          { x: 0, y: 0.535, z: -0.082, rx: 0.022, rz: 0.010, col: scarfCol },
          { x: 0, y: 0.490, z: -0.088, rx: 0.007, rz: 0.006, col: scarfCol }
        ], 14, false, true);
        smoothEllipsoid(0, 0.552, -0.082, 0.015, 0.013, 0.012, gold, 10, 14);
        smoothEllipsoid(-0.052, 0.498, -0.076, 0.017, 0.017, 0.007, gold, 10, 14);
        // Ergonomic rounded canvas daypack + rolled sleeping mat + shoulder straps
        smoothTube([
          { x: 0, y: 0.396, z: 0.104, rx: 0.088, rz: 0.044, col: [0.54, 0.41, 0.24, 1.0] },
          { x: 0, y: 0.468, z: 0.110, rx: 0.094, rz: 0.050, col: [0.56, 0.43, 0.25, 1.0] },
          { x: 0, y: 0.536, z: 0.102, rx: 0.080, rz: 0.042, col: [0.52, 0.39, 0.23, 1.0] }
        ], 20, true, true);
        smoothTube([
          { x: -0.098, y: 0.558, z: 0.112, rx: 0.028, rz: 0.028, col: [0.88, 0.68, 0.22, 1.0] },
          { x: 0.0, y: 0.560, z: 0.114, rx: 0.030, rz: 0.030, col: [0.88, 0.68, 0.22, 1.0] },
          { x: 0.098, y: 0.558, z: 0.112, rx: 0.028, rz: 0.028, col: [0.88, 0.68, 0.22, 1.0] }
        ], 16, true, true);
      } else if (outfitId === 'crochet-bear') {
        smoothEllipsoid(0, 0.478, -0.074, 0.058, 0.034, 0.012, [0.16, 0.60, 0.62, 1.0], 10, 16);
        smoothEllipsoid(0, 0.482, 0.074, 0.048, 0.026, 0.010, [0.16, 0.60, 0.62, 1.0], 10, 16);
      } else if (outfitId === 'red-jacket') {
        smoothEllipsoid(0, 0.474, -0.062, 0.052, 0.100, 0.024, [0.96, 0.96, 0.98, 1.0], 12, 18);
        for (var rjx = -0.030; rjx <= 0.031; rjx += 0.030) {
          smoothTube([
            { x: rjx, y: 0.376, z: -0.081, rx: 0.008, rz: 0.005, col: [0.17, 0.36, 0.74, 1.0] },
            { x: rjx, y: 0.566, z: -0.077, rx: 0.008, rz: 0.005, col: [0.17, 0.36, 0.74, 1.0] }
          ], 10, true, true);
        }
      } else if (outfitId === 'helmet-stripes') {
        for (var stx = -0.056; stx <= 0.057; stx += 0.056) {
          var stZ = Math.sqrt(Math.max(0.01, 0.077 * 0.077 - stx * stx * 0.48));
          smoothTube([
            { x: stx, y: 0.376, z: -stZ, rx: 0.012, rz: 0.006, col: [0.96, 0.96, 0.98, 1.0] },
            { x: stx, y: 0.566, z: -stZ * 0.94, rx: 0.011, rz: 0.006, col: [0.96, 0.96, 0.98, 1.0] }
          ], 10, true, true);
          smoothTube([
            { x: stx, y: 0.376, z: stZ, rx: 0.012, rz: 0.006, col: [0.96, 0.96, 0.98, 1.0] },
            { x: stx, y: 0.566, z: stZ * 0.94, rx: 0.011, rz: 0.006, col: [0.96, 0.96, 0.98, 1.0] }
          ], 10, true, true);
        }
      } else if (outfitId === 'stargazer') {
        var amber = [0.95, 0.68, 0.20, 1.0];
        var glowStar = [1.0, 0.92, 0.45, 1.0];
        smoothEllipsoid(0, 0.588, 0.0, 0.084, 0.024, 0.076, amber, 12, 20);
        smoothTube([
          { x: -0.056, y: 0.576, z: 0.072, rx: 0.020, rz: 0.012, col: amber },
          { x: -0.064, y: 0.450, z: 0.084, rx: 0.022, rz: 0.010, col: amber }
        ], 12, true, true);
        smoothEllipsoid(0.0, 0.494, -0.079, 0.030, 0.030, 0.010, glowStar, 10, 16, 0, 0, 0, -111.0);
        smoothEllipsoid(0.0, 0.474, 0.079, 0.032, 0.032, 0.010, glowStar, 10, 16, 0, 0, 0, -111.0);
      }

      // 3. Articulated Curved Child Arms, Forearms, Rounded Palms & Thumbs (EXACT bone IDs: L -13/-14, R -15/-16 — zero tearing!)
      for (var armS = -1; armS <= 1; armS += 2) {
        var upperArmBone = armS < 0 ? -13.0 : -15.0;
        var foreArmBone = armS < 0 ? -14.0 : -16.0;
        var wrZ = hasCrochetedBear ? -0.074 : -0.020;
        var wrX = hasCrochetedBear ? armS * 0.124 : armS * 0.142;
        if (isShortSleeves) {
          curBoneFlag = upperArmBone;
          smoothTube([
            { x: armS * 0.084, y: 0.556, z: 0.002, rx: 0.036, rz: 0.036, col: sleeveCol },
            { x: armS * 0.114, y: 0.530, z: 0.003, rx: 0.035, rz: 0.035, col: sleeveCol },
            { x: armS * 0.128, y: 0.494, z: 0.004, rx: 0.033, rz: 0.033, col: sleeveCol }
          ], 20, true, false);
          smoothTube([
            { x: armS * 0.127, y: 0.498, z: 0.004, rx: 0.025, rz: 0.025, col: skin, mat: upperArmBone },
            { x: armS * 0.136, y: 0.450, z: 0.005, rx: 0.024, rz: 0.024, col: skin, mat: foreArmBone },
            { x: armS * 0.140, y: 0.404, z: (wrZ * 0.45), rx: 0.022, rz: 0.022, col: skin, mat: foreArmBone },
            { x: wrX, y: 0.362, z: wrZ, rx: 0.018, rz: 0.019, col: skin, mat: foreArmBone }
          ], 20, false, true);
        } else {
          smoothTube([
            { x: armS * 0.084, y: 0.556, z: 0.002, rx: 0.037, rz: 0.037, col: sleeveCol, mat: upperArmBone },
            { x: armS * 0.116, y: 0.520, z: 0.004, rx: 0.035, rz: 0.035, col: sleeveCol, mat: upperArmBone },
            { x: armS * 0.133, y: 0.460, z: 0.006, rx: 0.032, rz: 0.033, col: sleeveCol, mat: foreArmBone },
            { x: armS * 0.140, y: 0.406, z: (wrZ * 0.45), rx: 0.029, rz: 0.030, col: sleeveCol, mat: foreArmBone },
            { x: wrX, y: 0.372, z: wrZ * 0.88, rx: 0.026, rz: 0.027, col: sleeveCol, mat: foreArmBone },
            { x: wrX, y: 0.358, z: wrZ, rx: 0.024, rz: 0.025, col: trimCol, mat: foreArmBone }
          ], 20, true, true);
        }
        // Cohesive sculpted child hand: smooth palm curving into soft curled fingers + distinct thumb (zero spiky prongs!)
        curBoneFlag = foreArmBone;
        var hx = wrX + armS * 0.001, hy = 0.340, hz = wrZ - 0.005;
        smoothTube([
          { x: hx, y: hy + 0.014, z: hz + 0.002, rx: 0.015, rz: 0.017, col: skin },
          { x: hx + armS * 0.002, y: hy - 0.002, z: hz, rx: 0.016, rz: 0.019, col: skin },
          { x: hx, y: hy - 0.016, z: hz - 0.003, rx: 0.013, rz: 0.016, col: skin },
          { x: hx - armS * 0.004, y: hy - 0.025, z: hz - 0.006, rx: 0.009, rz: 0.012, col: skin }
        ], 16, true, true);
        smoothEllipsoid(hx - armS * 0.012, hy + 0.001, hz - 0.014, 0.0065, 0.011, 0.007, skin, 10, 14, 0, -0.35, armS * 0.42);
      }

      // Cozy handheld props bound cleanly to their holding hand bone (zero floating props!)
      if (outfitId === 'stargazer') {
        curBoneFlag = -14.0;
        smoothTube([
          { x: -0.160, y: 0.346, z: -0.030, rx: 0.005, rz: 0.005, col: [0.22, 0.24, 0.30, 1.0] },
          { x: -0.194, y: 0.346, z: -0.036, rx: 0.005, rz: 0.005, col: [0.22, 0.24, 0.30, 1.0] }
        ], 8, true, true);
        smoothEllipsoid(-0.198, 0.302, -0.038, 0.028, 0.036, 0.028, [1.0, 0.90, 0.44, 1.0], 12, 18, 0, 0, 0, -114.0);
        smoothEllipsoid(-0.198, 0.340, -0.038, 0.032, 0.009, 0.032, [0.22, 0.24, 0.30, 1.0], 8, 16);
        smoothEllipsoid(-0.198, 0.264, -0.038, 0.032, 0.009, 0.032, [0.22, 0.24, 0.30, 1.0], 8, 16);
      } else if (outfitId === 'builder') {
        curBoneFlag = -14.0;
        // Smooth rounded-edge craft timber block carried under left arm
        smoothTube([
          { x: -0.184, y: 0.324, z: -0.112, rx: 0.030, rz: 0.017, col: [0.78, 0.58, 0.35, 1.0] },
          { x: -0.184, y: 0.324, z: -0.056, rx: 0.031, rz: 0.018, col: [0.78, 0.58, 0.35, 1.0] },
          { x: -0.184, y: 0.324, z: 0.004, rx: 0.030, rz: 0.017, col: [0.78, 0.58, 0.35, 1.0] }
        ], 14, true, true);
      } else if (hasCrochetedBear) {
        curBoneFlag = -11.0;
        var cbX = 0.008, cbZ = -0.106;
        var cbFur = [0.77, 0.50, 0.17, 1.0];
        var cbScarf = [0.96, 0.45, 0.14, 1.0];
        smoothEllipsoid(cbX, 0.432, cbZ, 0.044, 0.054, 0.038, cbFur, 14, 20);
        smoothEllipsoid(cbX, 0.480, cbZ, 0.042, 0.014, 0.038, cbScarf, 10, 16);
        smoothEllipsoid(cbX, 0.526, cbZ, 0.038, 0.037, 0.034, cbFur, 14, 20);
        smoothEllipsoid(cbX - 0.030, 0.558, cbZ, 0.014, 0.014, 0.011, cbFur, 10, 14);
        smoothEllipsoid(cbX + 0.030, 0.558, cbZ, 0.014, 0.014, 0.011, cbFur, 10, 14);
        smoothEllipsoid(cbX - 0.014, 0.532, cbZ - 0.032, 0.005, 0.005, 0.004, eyeDark, 8, 10);
        smoothEllipsoid(cbX + 0.014, 0.532, cbZ - 0.032, 0.005, 0.005, 0.004, eyeDark, 8, 10);
        smoothEllipsoid(cbX, 0.520, cbZ - 0.034, 0.006, 0.005, 0.004, eyeDark, 8, 10);
      } else if (outfitId === 'helmet-stripes') {
        curBoneFlag = -16.0;
        smoothTube([
          { x: 0.166, y: 0.022, z: -0.040, rx: 0.010, rz: 0.010, col: [0.80, 0.82, 0.85, 1.0] },
          { x: 0.166, y: 0.420, z: -0.036, rx: 0.011, rz: 0.011, col: [0.80, 0.82, 0.85, 1.0] },
          { x: 0.166, y: 0.640, z: -0.032, rx: 0.016, rz: 0.016, col: [0.16, 0.17, 0.20, 1.0] }
        ], 14, true, true);
        smoothEllipsoid(0.156, 0.022, -0.044, 0.024, 0.017, 0.038, [0.75, 0.64, 0.48, 1.0], 10, 16);
      }

      // 4. Sculpted Slender Child Neck & Single Seamless Organic Head (bone 2 = -12.0!)
      curBoneFlag = -12.0;
      smoothTube([
        { x: 0, y: 0.586, z: 0.004, rx: 0.038, rz: 0.037, col: skinShade },
        { x: 0, y: 0.624, z: 0.002, rx: 0.033, rz: 0.033, col: skin },
        { x: 0, y: 0.664, z: -0.002, rx: 0.035, rz: 0.035, col: skin },
        { x: 0, y: 0.688, z: -0.004, rx: 0.046, rz: 0.046, col: skin }
      ], 22, false, true);

      // One continuous velvety-smooth 32-segment facial & cranial loft: delicate chin -> soft child cheeks -> temples -> forehead -> cranium!
      smoothTube([
        { x: 0, y: 0.666, z: -0.010, rx: 0.036, rz: 0.040, col: skin },
        { x: 0, y: 0.682, z: -0.016, rx: 0.058, rz: 0.068, col: skin },
        { x: 0, y: 0.706, z: -0.012, rx: 0.081, rz: 0.090, col: skin },
        { x: 0, y: 0.732, z: -0.006, rx: 0.094, rz: 0.100, col: skin },
        { x: 0, y: 0.758, z: -0.002, rx: 0.097, rz: 0.103, col: skin },
        { x: 0, y: 0.784, z: 0.001, rx: 0.098, rz: 0.105, col: skin },
        { x: 0, y: 0.812, z: 0.004, rx: 0.095, rz: 0.102, col: skin },
        { x: 0, y: 0.838, z: 0.006, rx: 0.084, rz: 0.091, col: skin },
        { x: 0, y: 0.862, z: 0.008, rx: 0.062, rz: 0.067, col: skin },
        { x: 0, y: 0.876, z: 0.009, rx: 0.036, rz: 0.039, col: skin }
      ], 32, true, true);

      // Sculpted C-cupped child ears with warm inner ear concha
      for (var fs = -1; fs <= 1; fs += 2) {
        smoothEllipsoid(fs * 0.098, 0.760, -0.002, 0.014, 0.025, 0.017, skin, 12, 16, -fs * 0.22, 0.08, -fs * 0.10);
        smoothEllipsoid(fs * 0.101, 0.759, -0.005, 0.007, 0.014, 0.009, skinShade, 8, 12, -fs * 0.22, 0.08, 0);
      }

      // Expressive layered child eyes (sclera + hazel-olive iris + pupil + catchlight + curved upper lash + arched brows)
      for (var es = -1; es <= 1; es += 2) {
        var ex = es * 0.037;
        smoothEllipsoid(ex, 0.770, -0.093, 0.018, 0.016, 0.011, eyeWhite, 12, 18, es * 0.16, 0, 0);
        smoothEllipsoid(ex, 0.770, -0.100, 0.0118, 0.0128, 0.006, eyeIris, 10, 16, es * 0.16, 0, 0);
        smoothEllipsoid(ex, 0.771, -0.104, 0.0065, 0.0075, 0.0045, eyeDark, 8, 14, es * 0.16, 0, 0);
        smoothEllipsoid(ex + 0.004, 0.776, -0.107, 0.0030, 0.0030, 0.0028, eyeWhite, 6, 10, 0, 0, 0, -112.0);
        smoothTube([
          { x: ex - es * 0.014, y: 0.778, z: -0.096, rx: 0.0020, rz: 0.0020, col: hairDark },
          { x: ex, y: 0.784, z: -0.101, rx: 0.0024, rz: 0.0024, col: hairDark },
          { x: ex + es * 0.015, y: 0.777, z: -0.094, rx: 0.0020, rz: 0.0020, col: hairDark }
        ], 8, true, true);
        smoothTube([
          { x: es * 0.020, y: 0.799, z: -0.096, rx: 0.0034, rz: 0.0028, col: hair },
          { x: es * 0.039, y: 0.804, z: -0.094, rx: 0.0036, rz: 0.0028, col: hair },
          { x: es * 0.056, y: 0.798, z: -0.086, rx: 0.0028, rz: 0.0024, col: hairLight }
        ], 8, true, true);
        // Subtle rosy cheek blush flush with the smooth cheek curve
        smoothEllipsoid(es * 0.052, 0.736, -0.081, 0.016, 0.009, 0.006, cheek, 8, 14, es * 0.36, 0, 0);
      }

      // Soft sculpted child nose bridge & upturned button nose
      smoothTube([
        { x: 0, y: 0.766, z: -0.097, rx: 0.0055, rz: 0.0055, col: skin },
        { x: 0, y: 0.743, z: -0.108, rx: 0.010, rz: 0.009, col: skin }
      ], 12, true, true);
      smoothEllipsoid(0, 0.741, -0.109, 0.011, 0.0095, 0.011, [0.95, 0.76, 0.67, 1.0], 10, 16);

      // Warm curved happy child smile
      smoothTube([
        { x: -0.022, y: 0.713, z: -0.092, rx: 0.0032, rz: 0.0032, col: lipCol },
        { x: -0.011, y: 0.707, z: -0.098, rx: 0.0044, rz: 0.0038, col: lipCol },
        { x: 0.0, y: 0.705, z: -0.100, rx: 0.0048, rz: 0.0040, col: lipCol },
        { x: 0.011, y: 0.707, z: -0.098, rx: 0.0044, rz: 0.0038, col: lipCol },
        { x: 0.022, y: 0.713, z: -0.092, rx: 0.0032, rz: 0.0032, col: lipCol }
      ], 10, true, true);
      smoothEllipsoid(0, 0.708, -0.101, 0.012, 0.0034, 0.0032, eyeWhite, 6, 12);

      // 5. Cohesive Plush Chestnut Haircut (seamless 32-segment tapered nape-to-crown shell + soft forehead bangs & sideburns — zero vertical stripes!)
      smoothTube([
        { x: 0, y: 0.692, z: 0.052, rx: 0.064, rz: 0.044, col: hairDark },
        { x: 0, y: 0.722, z: 0.042, rx: 0.088, rz: 0.066, col: hair },
        { x: 0, y: 0.760, z: 0.028, rx: 0.102, rz: 0.088, col: hair },
        { x: 0, y: 0.802, z: 0.014, rx: 0.106, rz: 0.104, col: hair },
        { x: 0, y: 0.840, z: 0.008, rx: 0.098, rz: 0.100, col: hair },
        { x: 0, y: 0.872, z: 0.006, rx: 0.074, rz: 0.078, col: hairLight },
        { x: 0, y: 0.892, z: 0.006, rx: 0.042, rz: 0.045, col: hairLight }
      ], 32, true, true);
      // Soft temple & sideburn locks framing the ears naturally
      for (var ts = -1; ts <= 1; ts += 2) {
        smoothTube([
          { x: ts * 0.082, y: 0.838, z: -0.028, rx: 0.018, rz: 0.024, col: hair },
          { x: ts * 0.096, y: 0.798, z: -0.030, rx: 0.014, rz: 0.022, col: hair },
          { x: ts * 0.093, y: 0.762, z: -0.026, rx: 0.008, rz: 0.013, col: hairDark }
        ], 12, true, true);
      }
      // Smooth wide side-parted bangs hugging the forehead contour softly (no spiky gaps!)
      smoothEllipsoid(-0.024, 0.838, -0.068, 0.056, 0.028, 0.034, hair, 14, 22, 0.18, 0.35, -0.16);
      smoothEllipsoid(0.038, 0.836, -0.066, 0.048, 0.026, 0.032, hairLight, 14, 22, -0.20, 0.35, 0.18);
      smoothEllipsoid(-0.064, 0.822, -0.052, 0.028, 0.024, 0.028, hair, 12, 18, 0.35, 0.25, -0.22);

      // 6. Clean Tailored Outfit Collar, Soft Back-Draped Hoodie Pouch (bone 1 = torso!) & Headgear (bone 2 = head!)
      if (hasDrapedBearHood) {
        curBoneFlag = -11.0;
        // Single smooth soft hoodie collar ring + seamless teardrop hood pouch resting against the upper back!
        smoothEllipsoid(0, 0.588, 0.008, 0.068, 0.019, 0.064, topCol, 12, 24, 0, -0.14, 0);
        smoothTube([
          { x: 0, y: 0.590, z: 0.046, rx: 0.064, rz: 0.026, col: topCol },
          { x: 0, y: 0.562, z: 0.074, rx: 0.072, rz: 0.032, col: topCol },
          { x: 0, y: 0.526, z: 0.084, rx: 0.056, rz: 0.026, col: topCol },
          { x: 0, y: 0.496, z: 0.078, rx: 0.030, rz: 0.016, col: trimCol }
        ], 22, true, true);
        // Subtle dark plaid lining visible inside the top hollow of the back hood + tiny flat-folded bear ears on the back pouch
        smoothEllipsoid(0, 0.588, 0.052, 0.052, 0.014, 0.022, [0.22, 0.24, 0.28, 1.0], 10, 18, 0, -0.25, 0);
        for (var be = -1; be <= 1; be += 2) {
          smoothEllipsoid(be * 0.054, 0.568, 0.094, 0.015, 0.015, 0.008, trimCol, 10, 14, be * 0.2, 0.25, 0);
        }
      } else if (outfitId === 'scout') {
        curBoneFlag = -12.0;
        // Smooth lofted wide-brim ranger hat + terracotta band + emerald feather
        smoothTube([
          { x: 0, y: 0.852, z: 0.006, rx: 0.206, rz: 0.212, col: [0.64, 0.52, 0.34, 1.0] },
          { x: 0, y: 0.864, z: 0.006, rx: 0.172, rz: 0.178, col: [0.66, 0.54, 0.35, 1.0] },
          { x: 0, y: 0.868, z: 0.006, rx: 0.120, rz: 0.124, col: [0.89, 0.36, 0.20, 1.0] },
          { x: 0, y: 0.890, z: 0.006, rx: 0.116, rz: 0.120, col: [0.89, 0.36, 0.20, 1.0] },
          { x: 0, y: 0.894, z: 0.008, rx: 0.112, rz: 0.116, col: [0.62, 0.50, 0.32, 1.0] },
          { x: 0, y: 0.946, z: 0.010, rx: 0.082, rz: 0.088, col: [0.64, 0.52, 0.34, 1.0] }
        ], 26, true, true);
        smoothEllipsoid(0.112, 0.916, 0.018, 0.010, 0.036, 0.020, [0.24, 0.68, 0.34, 1.0], 10, 14, 0, 0.2, -0.25);
      } else if (outfitId === 'helmet-stripes') {
        // Sleek rounded skate/bike dome perched naturally above ears & nape hair + soft chinstrap
        smoothEllipsoid(0, 0.844, 0.006, 0.122, 0.088, 0.126, [0.16, 0.17, 0.21, 1.0], 18, 28, 0, -0.08, 0);
        for (var hs = -1; hs <= 1; hs += 2) {
          smoothTube([
            { x: hs * 0.094, y: 0.784, z: -0.022, rx: 0.0045, rz: 0.0045, col: [0.12, 0.12, 0.15, 1.0] },
            { x: hs * 0.038, y: 0.674, z: -0.056, rx: 0.0045, rz: 0.0045, col: [0.12, 0.12, 0.15, 1.0] }
          ], 8, true, true);
        }
      } else if (outfitId === 'stargazer') {
        // Soft ribbed cream knit beanie + warm amber pom-pom (letting bangs & nape hair peek underneath!)
        smoothTube([
          { x: 0, y: 0.818, z: 0.010, rx: 0.116, rz: 0.120, col: [0.89, 0.83, 0.70, 1.0] },
          { x: 0, y: 0.848, z: 0.012, rx: 0.118, rz: 0.122, col: [0.89, 0.83, 0.70, 1.0] },
          { x: 0, y: 0.854, z: 0.014, rx: 0.112, rz: 0.116, col: cream },
          { x: 0, y: 0.916, z: 0.024, rx: 0.088, rz: 0.092, col: cream },
          { x: 0, y: 0.952, z: 0.032, rx: 0.036, rz: 0.036, col: cream }
        ], 26, false, true);
        smoothEllipsoid(0, 0.972, 0.036, 0.032, 0.032, 0.032, [0.95, 0.68, 0.20, 1.0], 14, 20);
      }

      var eActor = {
        id: 'explorer-avatar-' + outfitId,
        kind: 'explorer',
        mode: 'explorer',
        outfit: outfitId,
        home: { x: 0, y: 0, z: 0 },
        x: 64.0,
        y: 0,
        z: 14.0,
        yaw: 0,
        effort: 0,
        seed: 0,
        pollen: false,
        scale: 1.0,
        sleeping: false,
        hidden: true,
        hideForOptics: false,
        activity: 'explorando o sítio!',
        visits: 0,
        target: pickTargets.length,
        labelOffset: 1.12,
        tri: eTri0,
        triEnd: groundTriVertOff + (mb.triData.length / 11),
        line: eLine0,
        lineEnd: groundLineVertOff + (mb.lineData.length / 7)
      };
      animals.push(eActor);
      pickTargets.push({
        type: 'avatar',
        id: eActor.id,
        label: 'Explorador Mirim',
        x: 64.0, y: 1.12, bodyY: 0, z: 14.0,
        color: '#38bdf8'
      });
    }

    if (state.companionCritters) {
      var EXPLORER_OUTFIT_IDS = ['bear-jacket', 'scout', 'crochet-bear', 'red-jacket', 'builder', 'helmet-stripes', 'stargazer'];
      for (var eo = 0; eo < EXPLORER_OUTFIT_IDS.length; eo++) {
        buildExplorerOutfitActor(EXPLORER_OUTFIT_IDS[eo]);
      }
    }

    // Kid-planted custom seeds that grow dynamically with state.growthYear (2020 -> 2035)
    var customSeeds = Array.isArray(state.customSeeds) ? state.customSeeds : [];
    var curYear = Number(state.growthYear) || 2026;
    for (var si = 0; si < customSeeds.length; si++) {
      var sd = customSeeds[si];
      if (!sd || !Number.isFinite(Number(sd.x)) || !Number.isFinite(Number(sd.z))) continue;
      var sx = Number(sd.x), sz = Number(sd.z);
      var sy = computeTerrainElevation(sx, sz);
      var age = curYear - (Number(sd.plantedYear) || 2026);
      // Soil mound + tiny planting marker
      mb.addLowPolySphere(sx, sy + 0.02, sz, 0.24, 0.09, 0.24, 2, 6, [0.34, 0.22, 0.14, 1.0], 0);
      mb.addBox(sx + 0.18, sy, sz + 0.14, 0.03, 0.28, 0.015, 0.2, [0.92, 0.80, 0.52, 1.0], 0);
      if (age >= 0) {
        var g = Math.min(1.0, (age + 0.45) / 6.0);
        if (sd.kind === 'sunflower') {
          var sfH = 0.28 + g * 1.45;
          mb.addCylinder(sx, sy, sz, 0.03 + g * 0.02, 0.02, sfH, 5, [0.22, 0.58, 0.20, 1.0], 0);
          mb.addLowPolySphere(sx, sy + sfH, sz, 0.12 + g * 0.18, 0.06 + g * 0.06, 0.12 + g * 0.18, 2, 6, [0.98, 0.82, 0.14, 1.0], 2.0);
          mb.addLowPolySphere(sx, sy + sfH + 0.02, sz, 0.06 + g * 0.08, 0.04, 0.06 + g * 0.08, 2, 5, [0.32, 0.18, 0.09, 1.0], 0);
        } else if (sd.kind === 'strawberry') {
          var sbS = 0.18 + g * 0.34;
          mb.addLeafCluster(sx, sy + 0.06, sz, sbS, sbS * 0.65, sbS, 0.4, 0.0, [0.16, 0.56, 0.24, 1.0], [0.26, 0.72, 0.32, 1.0]);
          if (age >= 1) {
            mb.addLowPolySphere(sx + sbS * 0.45, sy + 0.09, sz + sbS * 0.25, 0.045, 0.055, 0.045, 2, 5, [0.94, 0.16, 0.24, 1.0], 0);
            mb.addLowPolySphere(sx - sbS * 0.35, sy + 0.08, sz - sbS * 0.3, 0.042, 0.052, 0.042, 2, 5, [0.94, 0.16, 0.24, 1.0], 0);
          }
        } else if (sd.kind === 'kale') {
          var klS = 0.20 + g * 0.46;
          mb.addCylinder(sx, sy, sz, 0.025, 0.018, klS * 0.55, 5, [0.48, 0.20, 0.44, 1.0], 0);
          mb.addLeafCluster(sx, sy + klS * 0.55, sz, klS * 0.68, klS * 0.36, klS * 0.68, si * 0.7, 0.0, [0.15, 0.56, 0.28, 1.0], [0.30, 0.76, 0.36, 1.0]);
        } else if (sd.kind === 'araucaria') {
          var arH = 0.45 + g * 4.4;
          mb.addCylinder(sx, sy, sz, 0.05 + g * 0.11, 0.03 + g * 0.05, arH, 6, [0.36, 0.24, 0.16, 1.0], 0);
          var arR = 0.30 + g * 1.45;
          mb.addLeafCluster(sx, sy + arH, sz, arR, 0.18 + g * 0.28, arR, 0.2, 0.0, [0.12, 0.40, 0.22, 1.0], [0.20, 0.56, 0.28, 1.0]);
        } else {
          // Orange / citrus tree
          var orH = 0.38 + g * 2.25;
          var orR = 0.24 + g * 0.95;
          mb.addCylinder(sx, sy, sz, 0.04 + g * 0.07, 0.025 + g * 0.04, orH * 0.68, 6, [0.40, 0.28, 0.18, 1.0], 0);
          mb.addLeafCluster(sx, sy + orH * 0.78, sz, orR, orR * 0.72, orR, si * 0.9, 0.0, [0.16, 0.50, 0.20, 1.0], [0.28, 0.68, 0.26, 1.0]);
          if (age >= 2) {
            mb.addLowPolySphere(sx + orR * 0.55, sy + orH * 0.72, sz, 0.08, 0.08, 0.08, 2, 5, [0.98, 0.54, 0.08, 1.0], 0);
            mb.addLowPolySphere(sx - orR * 0.48, sy + orH * 0.85, sz + orR * 0.32, 0.075, 0.075, 0.075, 2, 5, [0.98, 0.54, 0.08, 1.0], 0);
          }
        }
      }
      pickTargets.push({
        type: 'bio',
        id: 'kid-seed-' + sd.id,
        label: sd.label || 'Minha Muda',
        x: sx, y: sy + 0.55, bodyY: sy + 0.3, z: sz,
        color: '#34d399'
      });
    }

    // 5. Flush deferred terrain-hugging ground shadows (AFTER all opaque patios, pavements & curbs!), then see-through window glass & Dome film!
    mb.flushGroundShadows();
    for (var dwq = 0; dwq < deferredWindowQuads.length; dwq++) {
      var dq = deferredWindowQuads[dwq];
      mb.addQuad(dq[0], dq[1], dq[2], dq[3], dq[4], dq[5]);
    }
    for (var dft = 0; dft < deferredDomeFilmTris.length; dft++) {
      var dt = deferredDomeFilmTris[dft];
      mb.addTri(dt[0], dt[1], dt[2], dt[3], dt[4]);
    }

    var triangles = combineBuffers(groundMesh.triangles, mb.triData);
    // Measure each moving mesh without its web, leaf or selection ring.
    for (var actor of animals) {
      var span = 0;
      for (var axis = 0; axis < 3; axis++) {
        var low = Infinity, high = -Infinity;
        for (var v = actor.tri * 11 + axis; v < actor.triEnd * 11; v += 11) {
          low = Math.min(low, triangles[v]);
          high = Math.max(high, triangles[v]);
        }
        span = Math.max(span, high - low);
      }
      pickTargets[actor.target].span = span;
    }
    var blockers = buildSightBlockers(triangles, staticEnd);
    return {
      blockers: blockers,
      sightGroups: buildSightGroups(blockers),
      animals: animals,
      batches: state.cull ? buildBatches(triangles, animals, reserveStart, reserveEnd, loftStairTriSpan, mandalaWheelSpec) : null,
      loftStairsLine: loftStairLineSpan,
      triangles: triangles,
      triVertexCount: (groundMesh.triangles.length + mb.triData.length) / 11,
      lines: combineBuffers(groundMesh.lines, mb.lineData),
      lineVertexCount: (groundMesh.lines.length + mb.lineData.length) / 7,
      pickTargets: pickTargets,
      sun: sun
    };
  }

  function wildlifeLevel(x, z) {
    var local = toHouseLocal(x, z);
    return Math.abs(local.lx) <= 3.38 && local.lz >= -6.78 && local.lz <= 0.34 ? 1 : 0;
  }

  // Keep only substantial opaque surfaces from the terrain and buildings.
  // The viewer releases the full vertex buffers after uploading to WebGL.
  function buildSightBlockers(data, end) {
    var faces = [];
    for (var i = 0; i < end; i += 33) {
      var material = data[i + 10];
      if (data[i + 9] < 0.9 || (material > 0 && material < 5) || (material > 6 && material < 11)) continue;
      var x = data[i], y = data[i+1], z = data[i+2];
      var ax = data[i+11]-x, ay = data[i+12]-y, az = data[i+13]-z;
      var bx = data[i+22]-x, by = data[i+23]-y, bz = data[i+24]-z;
      // Squared cross product, excluding faces smaller than 100 cm².
      if ((ay*bz-az*by)**2 + (az*bx-ax*bz)**2 + (ax*by-ay*bx)**2 < 0.0004) continue;
      faces.push(x, y, z, ax, ay, az, bx, by, bz);
    }
    return new Float32Array(faces);
  }

  // Terrain, walls and furniture are emitted in spatially coherent runs.
  // Bound each run once on the worker so the HUD skips whole rooms per ray.
  var SIGHT_GROUP = 24 * 9;
  function buildSightGroups(faces) {
    var groups = new Float32Array(Math.ceil(faces.length / SIGHT_GROUP) * 6);
    for (var start = 0, g = 0; start < faces.length; start += SIGHT_GROUP, g += 6) {
      var end = Math.min(faces.length, start + SIGHT_GROUP);
      for (var axis = 0; axis < 3; axis++) {
        var low = Infinity, high = -Infinity;
        for (var i = start + axis; i < end; i += 9) {
          var a = faces[i], b = a + faces[i+3], c = a + faces[i+6];
          low = Math.min(low, a, b, c);
          high = Math.max(high, a, b, c);
        }
        groups[g+axis] = low - 0.001;
        groups[g+axis+3] = high + 0.001;
      }
    }
    return groups;
  }

  function clearSight(faces, eye, x, y, z, groups) {
    var dx = x-eye[0], dy = y-eye[1], dz = z-eye[2];
    if (!groups) return clearSegment(faces, eye, dx, dy, dz, 0, faces.length);
    var x0 = Math.min(x, eye[0]), y0 = Math.min(y, eye[1]), z0 = Math.min(z, eye[2]);
    var x1 = Math.max(x, eye[0]), y1 = Math.max(y, eye[1]), z1 = Math.max(z, eye[2]);
    for (var g = 0, start = 0; g < groups.length; g += 6, start += SIGHT_GROUP) {
      if (x1 < groups[g] || x0 > groups[g+3] || z1 < groups[g+2] || z0 > groups[g+5] ||
          y1 < groups[g+1] || y0 > groups[g+4]) continue;
      if (!clearSegment(faces, eye, dx, dy, dz, start, Math.min(start + SIGHT_GROUP, faces.length))) return false;
    }
    return true;
  }

  // Double-sided Möller–Trumbore segment test. A wall still blocks a
  // marker when the walker stands closer than the camera clipping plane.
  function clearSegment(faces, eye, dx, dy, dz, start, end) {
    for (var i = start; i < end; i += 9) {
      var ax = faces[i+3], ay = faces[i+4], az = faces[i+5];
      var bx = faces[i+6], by = faces[i+7], bz = faces[i+8];
      var px = dy*bz-dz*by, py = dz*bx-dx*bz, pz = dx*by-dy*bx;
      var det = ax*px + ay*py + az*pz;
      if (Math.abs(det) < 1e-8) continue;
      var sx = eye[0]-faces[i], sy = eye[1]-faces[i+1], sz = eye[2]-faces[i+2];
      var u = (sx*px + sy*py + sz*pz) / det;
      if (u < 0 || u > 1) continue;
      var qx = sy*az-sz*ay, qy = sz*ax-sx*az, qz = sx*ay-sy*ax;
      var v = (dx*qx + dy*qy + dz*qz) / det;
      if (v < 0 || u+v > 1) continue;
      var fraction = (bx*qx + by*qy + bz*qz) / det;
      if (fraction > 0.0001 && fraction < 0.9999) return false;
    }
    return true;
  }

  function onScreen(point, width, height) {
    return point && point.visible && point.ndcZ >= -1 && point.ndcZ <= 1 &&
      point.x >= 0 && point.x <= width && point.y >= 0 && point.y <= height;
  }

  function visibleInsect(faces, eye, t, body, width, height, seeking, groups) {
    if (!onScreen(body, width, height) || insectPixels(t, body, height) < (seeking ? 2 : 8)) return false;
    return Math.hypot(t.x-eye[0], t.bodyY-eye[1], t.z-eye[2]) <= WALK_HUD_PROXIMITY_DEFAULTS.expandedRadiusM &&
      clearSight(faces, eye, t.x, t.bodyY, t.z, groups);
  }

  // The old marker floats above the model. Project and ray-test the
  // actual specimen so a name cannot peek over an opaque wall on its own.
  function sightHeight(t) {
    if (t.bodyY !== undefined) return t.bodyY + (t.organismKind === 'dog' ? 0.42 : 0);
    if (t.type === 'plant') {
      var height = t.ontogeny ? t.ontogeny.heightM : t.y - t.baseY;
      return t.baseY + Math.min(1.45, height * 0.72);
    }
    if (t.type === 'structure') return t.y;
    if (t.grupo_id === 'flores' || t.grupo_id === 'frutos') return t.y - 0.06;
    if (t.organismKind) return (t.y + t.baseY) / 2;
    return t.baseY + 0.68;
  }

  function projectWalkTarget(mesh, t, eye, groundY, viewProj, width, height, seeking) {
    var limit = WALK_HUD_PROXIMITY_DEFAULTS.expandedRadiusM;
    var walkDist = computeWalkTargetDistanceM(t, eye[0], groundY, eye[2]);
    if (walkDist > limit) return null;
    var y = sightHeight(t);
    var distance = Math.hypot(t.x - eye[0], y - eye[1], t.z - eye[2]);
    if (t.type !== 'structure' && distance > limit) return null;
    var body = projectWorldToScreen(viewProj, t.x, y, t.z, width, height);
    if (!onScreen(body, width, height)) return null;
    var radius = 0;
    if (t.grupo_id === 'insetos') {
      if (!visibleInsect(mesh.blockers, eye, t, body, width, height, seeking, mesh.sightGroups)) return null;
      radius = insectPixels(t, body, height) / 2;
    } else if (!clearSight(mesh.blockers, eye, t.x, y, t.z, mesh.sightGroups)) return null;

    return {
      target: t, body: body, sx: body.x, sy: body.y - radius - 12,
      ndcZ: body.ndcZ, dist3d: distance, walkDistM: walkDist
    };
  }

  var WALK_TAN = Math.tan(29 * Math.PI / 180);
  function insectPixels(t, body, height) {
    return t.span * height / (2 * WALK_TAN * body.w);
  }

  function insectZoom(span, distance, aspect) {
    // Fill a little over a third of the short side, leaving room for legs and wings.
    return clamp(Math.round(0.36 * Math.min(1, aspect) * distance * 2 * WALK_TAN / span), 2, 48);
  }

  // Preserve draw order for glass, shadows and leaf cutouts. Bound contiguous
  // chunks once on the worker, then merge adjacent visible chunks per frame.
  function buildBatches(data, animals, reserveStart, reserveEnd, loftStairTriSpan, mandalaWheelSpec) {
    var result = [], start = 0;
    function staticUntil(end, extraProps) {
      while (start < end) {
        var stop = Math.min(end, start + 384);
        var x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
        var pad = 0.08;
        for (var i = start * 11; i < stop * 11; i += 11) {
          x0 = Math.min(x0, data[i]); x1 = Math.max(x1, data[i]);
          y0 = Math.min(y0, data[i + 1]); y1 = Math.max(y1, data[i + 1]);
          z0 = Math.min(z0, data[i + 2]); z1 = Math.max(z1, data[i + 2]);
          if (data[i + 10] === 9 || data[i + 10] === 10) pad = 1;
        }
        var bObj = { start: start, end: stop, x: (x0+x1)/2, y: (y0+y1)/2, z: (z0+z1)/2,
          r: Math.hypot(x1-x0,y1-y0,z1-z0)/2 + pad };
        if (extraProps) Object.assign(bObj, extraProps);
        result.push(bObj);
        start = stop;
      }
    }
    var specialStatic = [];
    if (loftStairTriSpan && loftStairTriSpan[1] > loftStairTriSpan[0]) {
      specialStatic.push({ start: loftStairTriSpan[0], end: loftStairTriSpan[1], props: { loftStairs: true } });
    }
    if (mandalaWheelSpec && mandalaWheelSpec.end > mandalaWheelSpec.start) {
      specialStatic.push({ start: mandalaWheelSpec.start, end: mandalaWheelSpec.end, single: true, wheel: mandalaWheelSpec });
    }
    specialStatic.sort(function (a, b) { return a.start - b.start; });
    var spIdx = 0;
    function flushStaticWithSpecials(limitEnd) {
      while (spIdx < specialStatic.length && specialStatic[spIdx].end <= limitEnd) {
        var sp = specialStatic[spIdx++];
        if (sp.start > start) staticUntil(sp.start);
        if (sp.single && sp.wheel) {
          result.push({
            start: sp.start, end: sp.end,
            x: sp.wheel.x, y: sp.wheel.y, z: sp.wheel.z,
            r: sp.wheel.r || 1.2,
            mandalaWheel: sp.wheel
          });
          start = sp.end;
        } else {
          staticUntil(sp.end, sp.props);
        }
      }
      if (start < limitEnd) staticUntil(limitEnd);
    }
    for (var a of animals) {
      flushStaticWithSpecials(a.tri);
      result.push({ start: a.tri, end: a.triEnd, animal: a, r: (a.mode === 'dog' || a.mode === 'explorer') ? 1.15 : 0.8 });
      start = a.triEnd;
    }
    if (reserveEnd > reserveStart) {
      flushStaticWithSpecials(reserveStart);
      var first = result.length;
      staticUntil(reserveEnd);
      for (var j = first; j < result.length; j++) result[j].walkOnly = true;
    }
    flushStaticWithSpecials(data.length / 11);
    return result;
  }

  // --- WebGL Shaders ---
  // The same rigid transform moves triangle and line details (e.g. hairs).
  var POSE_SHADER = [
    'uniform vec4 uOrigin;', // xyz pivot, w body type or zero for static geometry
    'uniform vec4 uPose;',   // xyz destination, w yaw
    'uniform vec4 uAction;', // exertion, gait phase, pollen, model scale
    'uniform vec4 uJump;',   // x=jumpY, y=jumpVy, z=airBlend(0..1), w=squash(-1 crouch .. +1 stretch)
    'uniform vec4 uTopo;',   // x=slopePitch(rad), y=slopeRoll(rad), z=stepKneeLift(0..1), w=onPath(0..1)
    'uniform vec4 uMotion;', // x=actionCode, y=blend(0..1), z=phase(rad), w=energy(0..1)
    'uniform vec4 uYogaA;',  // x=bodyPitch, y=bodyRoll, z=pelvisY, w=ubPitch
    'uniform vec4 uYogaB;',  // x=headPitch, y=laRot, z=leRot, w=raRot
    'uniform vec4 uYogaC;',  // x=reRot, y=llRot, z=lkRot, w=rlRot
    'uniform vec4 uYogaD;',  // x=rkRot, y=yogaBlend(0..1), z=hipsYaw, w=tailBoost
    'vec2 rot2D(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }',
    'vec2 rotYZ(vec2 yz, vec2 piv, float a) { vec2 d = yz - piv; float c = cos(a), s = sin(a); return piv + vec2(d.x * c + d.y * s, -d.x * s + d.y * c); }',
    'vec3 orient(vec3 p) {',
    '  if (uOrigin.w == 3.0) p.yz = vec2(-p.z, -p.y);',
    '  float c = cos(uPose.w), s = sin(uPose.w);',
    '  p.xz = mat2(c,s,-s,c)*p.xz;',
    '  return p;',
    '}',
    'vec3 moveBodyBone(vec3 pos, float boneId) {',
    '  if (uOrigin.w == 7.0) {',
    '    vec3 rel = pos - uOrigin.xyz;',
    '    vec3 nW = normalize(vec3(uJump.x, 0.0, uJump.z));',
    '    vec3 rW = vec3(-nW.z, 0.0, nW.x);',
    '    float u = dot(rel, rW), v = rel.y, w = dot(rel, nW);',
    '    float cA = cos(uPose.w), sA = sin(uPose.w);',
    '    return uOrigin.xyz + rW * (u * cA - v * sA) + vec3(0.0, u * sA + v * cA, 0.0) + nW * w;',
    '  }',
    '  vec3 p = (pos - uOrigin.xyz) / uAction.w;',
    '  if (uOrigin.w == 2.0) {',
    '    float phase = p.x * 115.0 + uAction.y * 1.85;',
    '    float arch = max(0.0, sin(phase));',
    '    float sway = sin(p.x * 72.0 + uAction.y * 0.95);',
    '    p.z *= mix(1.0, 0.24, clamp(uAction.x, 0.0, 1.0));',
    '    p.z += 0.0045 * uAction.x * sway;',
    '    p.x -= 0.0085 * cos(phase) * uAction.x;',
    '    p.y += 0.0185 * arch * arch * uAction.x;',
    '  } else if (uOrigin.w == 3.0 || uOrigin.w == 4.0) {',
    '    float stride = uAction.x*sin(uAction.y + 23.0*p.z)*sign(p.x)*smoothstep(0.06,0.17,abs(p.x));',
    '    p.zy += vec2(0.025*stride,0.021*max(0.0,stride));',
    '  } else if (uOrigin.w == 5.0) {',
    '    // === Maya (Border Collie) Quadruped Gait + Explicit Behaviors + Anthropode Yoga/Dance ===',
    '    float mb = clamp(uMotion.y, 0.0, 1.0);',
    '    float yb = clamp(uYogaD.y, 0.0, 1.0);',
    '    float mAct = uMotion.x;',
    '    float mPh = uMotion.z;',
    '    float gaitK = max(0.0, 1.0 - max(mb * 0.92, yb * 0.96));',
    '    float legMask = 1.0 - smoothstep(0.06, 0.30, p.y);',
    '    float frontMask = smoothstep(-0.02, -0.26, p.z);',
    '    float hindMask = smoothstep(0.02, 0.26, p.z);',
    '    float headMask = smoothstep(0.41, 0.56, p.y) * smoothstep(-0.20, -0.40, p.z);',
    '    float diag = sign(p.x) * (p.z < 0.0 ? -1.0 : 1.0);',
    '    float gait = uAction.x * gaitK * sin(uAction.y + diag * 1.5708);',
    '    p.z -= 0.095 * gait * legMask;',
    '    p.y += 0.048 * max(0.0, gait) * legMask + 0.014 * uAction.x * gaitK * abs(sin(uAction.y));',
    '    p.y += 0.010 * uAction.x * gaitK * sin(uAction.y * 2.0) * headMask;',
    '    if (mb > 0.001) {',
    '      if (mAct > 0.5 && mAct < 1.5) {',
    '        // 1: Roll happily on back (legs tucked & paddling upward toward sky!)',
    '        float rAng = sin(mPh * 1.45) * 2.38 * mb;',
    '        p.y += 0.06 * mb;',
    '        p.xy = rot2D(p.xy - vec2(0.0, 0.28), rAng) + vec2(0.0, 0.28);',
    '        p.z -= 0.03 * sin(mPh * 7.5 + diag * 1.5) * legMask * mb;',
    '        p.y += 0.035 * abs(sin(mPh * 5.0)) * legMask * mb;',
    '        p.y = max(0.025, p.y);',
    '      } else if (mAct > 1.5 && mAct < 2.5) {',
    '        // 2: Bark (playful double-woof chest pump, head snap, ear perk & front hop!)',
    '        float bPulse = pow(max(0.0, sin(mPh * 3.1)), 2.2) * (0.65 + 0.35 * step(0.0, sin(mPh * 1.55)));',
    '        float bowDip = -0.04 * (1.0 - bPulse) * frontMask * mb;',
    '        p.y += bowDip + 0.048 * bPulse * frontMask * mb;',
    '        p.yz = rotYZ(p.yz, vec2(0.44, -0.25), -0.34 * bPulse * headMask * mb);',
    '        // Subtle jaw bounce on muzzle (-Z < -0.40)',
    '        float muzzleMask = smoothstep(-0.40, -0.49, p.z) * (1.0 - smoothstep(0.51, 0.56, p.y));',
    '        p.y -= 0.022 * bPulse * muzzleMask * mb;',
    '        p.y += 0.028 * bPulse * (1.0 - smoothstep(0.08, 0.25, p.y)) * frontMask * mb;',
    '      } else if (mAct > 2.5 && mAct < 3.5) {',
    '        // 3: Tail Swing / Happy Border Collie Butt Wiggle!',
    '        float wSw = sin(mPh * 4.4);',
    '        p.x += wSw * 0.072 * smoothstep(-0.08, 0.32, p.z) * mb;',
    '        p.x -= wSw * 0.028 * headMask * mb;',
    '        p.y += 0.026 * abs(wSw) * hindMask * mb;',
    '        p.y += 0.018 * max(0.0, sin(mPh * 8.8 + diag * 1.5708)) * legMask * mb;',
    '      } else if (mAct > 3.5 && mAct < 4.5) {',
    '        // 4: Circle around herself (playful C-curve spine + prancing zoomie paws!)',
    '        float cBend = (p.z * p.z) * 0.45 * mb;',
    '        p.x += cBend;',
    '        p.x += 0.05 * headMask * mb;',
    '        float zGait = sin(mPh * 9.5 + diag * 1.5708);',
    '        p.z -= 0.068 * zGait * legMask * mb;',
    '        p.y += 0.044 * max(0.0, zGait) * legMask * mb + 0.022 * abs(sin(mPh * 9.5)) * mb;',
    '      } else if (mAct > 4.5 && mAct < 5.5) {',
    '        // 5: Scratch ear (tilt body, dip ear down, raise RIGHT hind leg rigidly & rapid thump!)',
    '        float rHind = step(0.02, p.x) * step(0.14, p.z) * step(p.y, 0.36);',
    '        float mHeadBin = step(0.42, p.y) * step(p.z, -0.24);',
    '        p.xy = rot2D(p.xy - vec2(0.0, 0.30), -0.22 * mb) + vec2(0.0, 0.30);',
    '        p.yz = rotYZ(p.yz, vec2(0.42, -0.24), 0.36 * mHeadBin * mb);',
    '        p.x += 0.055 * mHeadBin * mb;',
    '        if (rHind > 0.5) {',
    '          float thump = sin(mPh * 16.0) * 0.048;',
    '          vec2 sLimb = rotYZ(p.yz, vec2(0.30, 0.24), (-1.45 + thump * 6.0) * mb);',
    '          p.yz = sLimb + vec2(-0.02 + thump * 0.4, -0.10) * mb;',
    '        }',
    '      } else if (mAct > 5.5 && mAct < 6.5) {',
    '        // 6: Sniff ground (nose dips to grass & sweeps side to side)',
    '        p.y -= 0.22 * frontMask * mb;',
    '        p.x += sin(mPh * 2.6) * 0.055 * frontMask * mb;',
    '        p.y = max(0.015, p.y);',
    '      } else if (mAct > 6.5 && mAct < 7.5) {',
    '        // 7: Cozy rest down on grass with slow breathing',
    '        p.y -= 0.16 * mb * smoothstep(0.08, 0.34, p.y);',
    '        p.y += 0.010 * sin(mPh * 1.4) * smoothstep(0.24, 0.46, p.y) * mb;',
    '        p.y -= 0.09 * headMask * mb;',
    '      } else if (mAct > 7.5 && mAct < 8.5) {',
    '        // 8: Downward dog play-bow stretch',
    '        p.y -= 0.16 * frontMask * mb;',
    '        p.y += 0.06 * hindMask * mb;',
    '        p.z -= 0.13 * frontMask * legMask * mb;',
    '        p.y = max(0.015, p.y);',
    '      } else if (mAct > 8.5 && mAct < 9.5) {',
    '        // 9: Upward dog proud chest stretch',
    '        p.yz = rotYZ(p.yz, vec2(0.32, 0.02), -0.34 * frontMask * mb);',
    '        p.z += 0.12 * hindMask * mb;',
    '        p.y -= 0.08 * hindMask * mb;',
    '        p.y = max(0.015, p.y);',
    '      }',
    '    }',
    '    if (yb > 0.001) {',
    '      float dogLeg = step(p.y, 0.32);',
    '      float fLegL = step(p.x, 0.0) * step(p.z, -0.14) * dogLeg;',
    '      float fLegR = step(0.0, p.x) * step(p.z, -0.14) * dogLeg;',
    '      float hLegL = step(p.x, 0.0) * step(0.14, p.z) * dogLeg;',
    '      float hLegR = step(0.0, p.x) * step(0.14, p.z) * dogLeg;',
    '      float dHeadBin = step(0.42, p.y) * step(p.z, -0.24);',
    '      p.yz = rotYZ(p.yz, vec2(0.305, -0.210), uYogaB.y * fLegL * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.305, -0.210), uYogaB.w * fLegR * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.295, 0.235), uYogaC.y * hLegL * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.295, 0.235), uYogaC.w * hLegR * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.440, -0.260), uYogaB.x * dHeadBin * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.360, 0.040), uYogaA.w * frontMask * yb);',
    '      p.xz = rot2D(p.xz, uYogaD.z * smoothstep(-0.15, 0.28, p.z) * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.300, 0.000), uYogaA.x * yb);',
    '      p.xy = rot2D(p.xy - vec2(0.0, 0.260), uYogaA.y * yb) + vec2(0.0, 0.260);',
    '      p.y += uYogaA.z * yb;',
    '    }',
    '  } else if (uOrigin.w == 6.0) {',
    '    float air = clamp(uJump.z, 0.0, 1.0);',
    '    float vy = uJump.y;',
    '    float sq = clamp(uJump.w, -1.0, 1.0);',
    '    float mb = clamp(uMotion.y, 0.0, 1.0) * (1.0 - air);',
    '    float yb = clamp(uYogaD.y, 0.0, 1.0) * (1.0 - air);',
    '    float mAct = uMotion.x;',
    '    float mPh = uMotion.z;',
    '    float poseLock = max(mb, yb);',
    '    float walkAmt = uAction.x * (1.0 - air * 0.85) * (1.0 - poseLock * 0.92);',
    '    float sideSign = p.x < 0.0 ? -1.0 : 1.0;',
    '    // Gentle idle breathing + subtle torso sway',
    '    float breath = (1.0 - uAction.x) * (1.0 - air) * (1.0 - poseLock * 0.6) * sin(uAction.y * 0.24) * 0.005;',
    '    float upper = smoothstep(0.30, 0.42, p.y);',
    '    p.y += breath * upper;',
    '    // Natural humanoid walk cycle with real knee bend, terrain awareness & elbow swing',
    '    float slopeP = clamp(uTopo.x, -0.55, 0.55);',
    '    float slopeR = clamp(uTopo.y, -0.40, 0.40);',
    '    float stepLift = clamp(uTopo.z, 0.0, 1.0);',
    '    float offPath = 1.0 - clamp(uTopo.w, 0.0, 1.0);',
    '    float climbBoost = max(0.0, slopeP) * 1.4 + offPath * 0.28 + stepLift * 1.35;',
    '    float legHip = 1.0 - smoothstep(0.18, 0.35, p.y);',
    '    float shinMask = 1.0 - smoothstep(0.05, 0.20, p.y);',
    '    float ph = sin(uAction.y) * sideSign;',
    '    float lift = max(0.0, ph);',
    '    float liftScale = 1.0 + climbBoost * 0.55;',
    '    p.z -= 0.088 * walkAmt * ph * legHip;',
    '    p.z += (0.044 * walkAmt * lift + 0.058 * stepLift * (lift + 0.25)) * shinMask;',
    '    p.y += (0.038 * walkAmt * lift * liftScale + 0.082 * stepLift * max(0.15, lift)) * legHip;',
    '    // Distinct knee-up articulation when climbing curbs, stairs & raised edges',
    '    if (stepLift > 0.01 && legHip > 0.001) {',
    '      float leadStep = sideSign * sign(sin(uAction.y) + 0.001) >= 0.0 ? 1.0 : 0.22;',
    '      float stAng = stepLift * 0.62 * leadStep * legHip;',
    '      float stHp = p.y - 0.34;',
    '      float stC = cos(stAng), stS = sin(stAng);',
    '      p.yz = vec2(0.34 + stHp * stC - p.z * stS, stHp * stS + p.z * stC);',
    '    }',
    '    // Free arms swinging naturally in opposition with subtle elbow curl & slope balance',
    '    float armMask = smoothstep(0.098, 0.138, abs(p.x)) * (1.0 - smoothstep(0.55, 0.61, p.y));',
    '    float forearmMask = armMask * (1.0 - smoothstep(0.38, 0.48, p.y));',
    '    float armSw = sin(uAction.y) * (-sideSign);',
    '    p.z -= (0.082 + max(0.0, slopeP) * 0.06) * walkAmt * armSw * armMask;',
    '    p.y += 0.024 * walkAmt * max(0.0, armSw) * forearmMask;',
    '    // Arms widen slightly for balance when descending steep slopes or stepping onto curbs',
    '    float balanceFlare = (max(0.0, -slopeP) * 0.38 + stepLift * 0.24 + abs(slopeR) * 0.32) * (1.0 - air) * (1.0 - poseLock);',
    '    if (balanceFlare > 0.005 && armMask > 0.001) {',
    '      vec2 bSh = vec2(sideSign * 0.104, 0.558);',
    '      vec2 bRel = p.xy - bSh;',
    '      float bAng = sideSign * balanceFlare * armMask;',
    '      float bC = cos(bAng), bS = sin(bAng);',
    '      p.xy = bSh + vec2(bRel.x * bC - bRel.y * bS, bRel.x * bS + bRel.y * bC);',
    '    }',
    '    // Subtle contralateral hip/shoulder counter-rotation while walking',
    '    float twist = 0.095 * walkAmt * sin(uAction.y) * smoothstep(0.32, 0.60, p.y);',
    '    float tc = cos(twist), ts = sin(twist);',
    '    p.xz = mat2(tc, ts, -ts, tc) * p.xz;',
    '    // Terrain slope torso lean (lean forward going uphill, lean back slightly going downhill)',
    '    p.z -= (slopeP * 0.22 + stepLift * 0.045) * upper * (1.0 - poseLock);',
    '    p.x += slopeR * 0.08 * upper * (1.0 - poseLock);',
    '    // Joyful walk bounce',
    '    p.y += 0.022 * walkAmt * abs(sin(uAction.y)) * smoothstep(0.24, 0.36, p.y);',
    '    // === Kid Idle Repertoire (10..16, EXACT rigid boneId hierarchy — zero sleeve shear or wings!) ===',
    '    float bTorso = (boneId > 0.5 && boneId < 1.5) ? 1.0 : 0.0;',
    '    float bHead  = (boneId > 1.5 && boneId < 2.5) ? 1.0 : 0.0;',
    '    float bUpArmL = (boneId > 2.5 && boneId < 3.5) ? 1.0 : 0.0;',
    '    float bForeL  = (boneId > 3.5 && boneId < 4.5) ? 1.0 : 0.0;',
    '    float bUpArmR = (boneId > 4.5 && boneId < 5.5) ? 1.0 : 0.0;',
    '    float bForeR  = (boneId > 5.5 && boneId < 6.5) ? 1.0 : 0.0;',
    '    float bThighL = (boneId > 6.5 && boneId < 7.5) ? 1.0 : 0.0;',
    '    float bShinL  = (boneId > 7.5 && boneId < 8.5) ? 1.0 : 0.0;',
    '    float bThighR = (boneId > 8.5 && boneId < 9.5) ? 1.0 : 0.0;',
    '    float bShinR  = (boneId > 9.5 && boneId < 10.5) ? 1.0 : 0.0;',
    '    float bArmL = bUpArmL + bForeL;',
    '    float bArmR = bUpArmR + bForeR;',
    '    float bArmAny = bArmL + bArmR;',
    '    float bUpper = bTorso + bHead + bArmAny;',
    '    float bLegL = bThighL + bShinL;',
    '    float bLegR = bThighR + bShinR;',
    '    if (mb > 0.001) {',
    '      if (mAct > 9.5 && mAct < 10.5) {',
    '        // 10: Look around curiously',
    '        p.xz = rot2D(p.xz, sin(mPh * 1.4) * 0.58 * bHead * mb);',
    '        p.xz = rot2D(p.xz, sin(mPh * 1.4 - 0.3) * 0.18 * bUpper * mb);',
    '      } else if (mAct > 10.5 && mAct < 11.5) {',
    '        // 11: Friendly overhead wave with right arm (rigid elbow first, then rigid shoulder!)',
    '        vec2 rElb = vec2(0.132, 0.460);',
    '        p.xy = rElb + rot2D(p.xy - rElb, sin(mPh * 6.0) * 0.42 * bForeR * mb);',
    '        vec2 rSh = vec2(0.104, 0.558);',
    '        p.xy = rSh + rot2D(p.xy - rSh, (2.42 + sin(mPh * 6.0) * 0.24) * bArmR * mb);',
    '        p.xy = rot2D(p.xy - vec2(0.0, 0.64), sin(mPh * 2.5) * 0.14 * bHead * mb) + vec2(0.0, 0.64);',
    '      } else if (mAct > 11.5 && mAct < 12.5) {',
    '        // 12: Playful toe bounce',
    '        float bnc = abs(sin(mPh * 3.8));',
    '        p.y += 0.048 * bnc * mb;',
    '        p.z -= 0.032 * (1.0 - bnc) * (bLegL + bLegR) * mb;',
    '        p.yz = rotYZ(p.yz, vec2(0.558, 0.0), (0.35 + 0.3 * bnc) * bArmAny * mb);',
    '      } else if (mAct > 12.5 && mAct < 13.5) {',
    '        // 13: Big sky stretch!',
    '        float sway = sin(mPh * 1.4) * 0.14 * mb;',
    '        p.yz = rotYZ(p.yz, vec2(0.558, 0.0), 2.88 * bArmAny * mb);',
    '        p.xy = rot2D(p.xy - vec2(0.0, 0.35), sway * bUpper) + vec2(0.0, 0.35);',
    '        p.yz = rotYZ(p.yz, vec2(0.60, 0.0), -0.26 * bHead * mb);',
    '        p.y += 0.025 * (0.5 + 0.5 * sin(mPh * 1.4)) * mb;',
    '      } else if (mAct > 13.5 && mAct < 14.5) {',
    '        // 14: Kick imaginary pebble playfully',
    '        float kAng = sin(mPh * 3.2) * 0.56 * mb;',
    '        p.yz = rotYZ(p.yz, vec2(0.34, 0.0), (-max(0.0, kAng) * 1.25 + max(0.0, -kAng) * 0.45) * bLegR);',
    '        p.yz = rotYZ(p.yz, vec2(0.60, 0.0), 0.32 * bHead * mb);',
    '        p.xy = rot2D(p.xy - vec2(0.0, 0.558), (bArmR - bArmL) * 0.32 * mb) + vec2(0.0, 0.558);',
    '      } else if (mAct > 14.5 && mAct < 15.5) {',
    '        // 15: Happy airplane twirl!',
    '        vec2 shP = vec2((bArmR - bArmL) * 0.104, 0.558);',
    '        p.xy = shP + rot2D(p.xy - shP, (bArmR - bArmL) * 1.38 * mb);',
    '        p.xz = rot2D(p.xz, mPh * 2.8 * mb);',
    '        p.y += 0.032 * abs(sin(mPh * 5.6)) * mb;',
    '      } else if (mAct > 15.5 && mAct < 16.5) {',
    '        // 16: Restless arm swings & shoulder twist',
    '        float swA = sin(mPh * 3.4);',
    '        p.yz = rotYZ(p.yz, vec2(0.558, 0.0), swA * (bArmR - bArmL) * 0.72 * mb);',
    '        p.xz = rot2D(p.xz, swA * 0.22 * bUpper * mb);',
    '        p.y += 0.015 * abs(swA) * mb;',
    '      }',
    '    }',
    '    // === Unified Anthropode Yoga & Dance Retarget (100% rigid boneId hierarchy for ALL 76 poses!) ===',
    '    if (yb > 0.001) {',
    '      // 1) Distal knees & elbows first (rigid bones: zero tearing!)',
    '      p.yz = rotYZ(p.yz, vec2(0.195, 0.0), uYogaC.z * bShinL * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.195, 0.0), uYogaD.x * bShinR * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.460, 0.0), uYogaB.z * bForeL * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.460, 0.0), uYogaC.x * bForeR * yb);',
    '      // 2) Proximal hips & shoulders (moves thigh+shin and upperArm+foreArm+hand+prop rigidly!)',
    '      p.yz = rotYZ(p.yz, vec2(0.340, 0.0), uYogaC.y * bLegL * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.340, 0.0), uYogaC.w * bLegR * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.558, 0.0), uYogaB.y * bArmL * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.558, 0.0), uYogaB.w * bArmR * yb);',
    '      // 3) Head & FULL upper body hierarchy (torso + head + BOTH arms + hands + props move together!)',
    '      p.yz = rotYZ(p.yz, vec2(0.600, 0.0), uYogaB.x * bHead * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.360, 0.0), uYogaA.w * bUpper * yb);',
    '      // 4) Waist twist, whole-body pitch/roll & exact contact grounding shift',
    '      p.xz = rot2D(p.xz, uYogaD.z * bUpper * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.340, 0.0), uYogaA.x * yb);',
    '      p.xy = rot2D(p.xy - vec2(0.0, 0.340), uYogaA.y * yb) + vec2(0.0, 0.340);',
    '      p.y += uYogaA.z * yb;',
    '    }',
    '    // === 5-Phase Real Humanoid Jump (Rigid Joint Rotations: Zero Limb Distortion!) ===',
    '    float launch = air * smoothstep(0.2, 2.8, vy);',
    '    float apex = air * (1.0 - smoothstep(0.0, 2.6, abs(vy)));',
    '    float fall = air * smoothstep(0.2, 2.8, -vy);',
    '    float crouch = max(0.0, -sq);',
    '    float stretch = max(0.0, sq);',
    '    // 1) Volume-preserving squash & stretch around center of mass',
    '    float yScale = 1.0 - 0.14 * crouch + 0.08 * stretch + 0.03 * launch;',
    '    float xzScale = 1.0 / sqrt(max(0.78, yScale));',
    '    p.y *= yScale;',
    '    p.xz *= xzScale;',
    '    // 2) Anticipation & elastic landing knee bend + gentle forward torso lean',
    '    float kneeBendZ = crouch * (smoothstep(0.04, 0.21, p.y) - smoothstep(0.21, 0.35, p.y));',
    '    p.z -= 0.082 * kneeBendZ;',
    '    p.z -= 0.062 * crouch * smoothstep(0.34, 0.88, p.y);',
    '    // 3) Mid-air rigid hip/knee articulation (preserves shin/thigh length cleanly!)',
    '    float legLead = sideSign > 0.0 ? 1.0 : 0.45;',
    '    float thighAng = (launch * 0.46 + apex * 0.62 - fall * 0.16) * legLead;',
    '    if (legHip > 0.001 && abs(thighAng) > 0.001) {',
    '      float hp = p.y - 0.33;',
    '      float ca = cos(thighAng * legHip), sa = sin(thighAng * legHip);',
    '      p.yz = vec2(0.33 + hp * ca - p.z * sa, hp * sa + p.z * ca);',
    '    }',
    '    float kneeAng = (launch * 0.52 + apex * 0.85 + fall * 0.18) * legLead;',
    '    if (shinMask > 0.001 && abs(kneeAng) > 0.001) {',
    '      float kp = p.y - 0.195;',
    '      float kc = cos(-kneeAng * shinMask), ks = sin(-kneeAng * shinMask);',
    '      p.yz = vec2(0.195 + kp * kc - p.z * ks, kp * ks + p.z * kc);',
    '    }',
    '    // 4) Rigid shoulder rotation so arms NEVER flatten or shrink in mid-air!',
    '    if (armMask > 0.001 && poseLock < 0.1) {',
    '      vec2 sh = vec2(sideSign * 0.104, 0.558);',
    '      vec2 rXY = p.xy - sh;',
    '      float flareAng = sideSign * (crouch * 0.28 + launch * 0.72 + apex * 1.12 + fall * 0.96) * armMask;',
    '      float fc = cos(flareAng), fs = sin(flareAng);',
    '      p.xy = sh + vec2(rXY.x * fc - rXY.y * fs, rXY.x * fs + rXY.y * fc);',
    '      vec2 rYZ = vec2(p.y - sh.y, p.z);',
    '      float pitchAng = (crouch * -0.45 + launch * 0.65 + apex * 0.25 - fall * 0.18) * armMask;',
    '      float pc = cos(pitchAng), ps = sin(pitchAng);',
    '      p.yz = vec2(sh.y + rYZ.x * pc - rYZ.y * ps, rYZ.x * ps + rYZ.y * pc);',
    '    }',
    '    // Subtle joyful forward pitch on launch & tuck',
    '    float airLean = (launch * 0.048 + apex * 0.032 - fall * 0.022);',
    '    p.z -= airLean * smoothstep(0.32, 0.88, p.y);',
    '  } else if (uOrigin.w == 8.0) {',
    '    // === Ant (Hexapod) Tripod Gait + Idles (18..22) + Anthropode Yoga/Dance Mirror ===',
    '    float mb = clamp(uMotion.y, 0.0, 1.0);',
    '    float yb = clamp(uYogaD.y, 0.0, 1.0);',
    '    float mAct = uMotion.x;',
    '    float mPh = uMotion.z;',
    '    float gaitK = max(0.0, 1.0 - max(mb * 0.9, yb * 0.95));',
    '    float aLeg = smoothstep(0.006, 0.015, abs(p.x));',
    '    float aFront = smoothstep(-0.004, -0.018, p.z);',
    '    float aHind = smoothstep(0.004, 0.018, p.z);',
    '    float tripod = sign(p.x) * (p.z < -0.004 ? 1.0 : (p.z > 0.004 ? 1.0 : -1.0));',
    '    float scurry = uAction.x * gaitK * sin(uAction.y * 1.9 + tripod * 1.5708);',
    '    p.z -= 0.009 * scurry * aLeg;',
    '    p.y += 0.005 * max(0.0, scurry) * aLeg;',
    '    if (mb > 0.001) {',
    '      if (mAct > 17.5 && mAct < 18.5) {',
    '        // 18: Antenna & head scan',
    '        p.x += sin(mPh * 4.5) * 0.009 * aFront * mb;',
    '        p.y += abs(cos(mPh * 3.0)) * 0.005 * aFront * mb;',
    '      } else if (mAct > 18.5 && mAct < 19.5) {',
    '        // 19: Rear up on hind legs & wave front pair!',
    '        p.yz = rotYZ(p.yz, vec2(0.0, 0.008), -0.68 * aFront * mb);',
    '        p.x += sin(mPh * 6.5) * 0.006 * aFront * aLeg * mb;',
    '      } else if (mAct > 19.5 && mAct < 20.5) {',
    '        // 20: Gaster bob',
    '        p.y += sin(mPh * 4.0) * 0.010 * aHind * mb;',
    '      } else if (mAct > 20.5 && mAct < 21.5) {',
    '        // 21: Groom front legs & antennae',
    '        p.y -= 0.004 * aFront * mb;',
    '        p.x *= mix(1.0, 0.65, aFront * aLeg * mb * (0.5 + 0.5 * sin(mPh * 8.0)));',
    '      } else if (mAct > 21.5 && mAct < 22.5) {',
    '        // 22: Tiny joyful ant hop!',
    '        p.y += abs(sin(mPh * 5.0)) * 0.022 * mb;',
    '      }',
    '    }',
    '    if (yb > 0.001) {',
    '      float aBinLeg = step(0.007, abs(p.x));',
    '      float aBinFront = step(p.z, -0.005);',
    '      float aBinHind = step(0.005, p.z);',
    '      float aFL = aBinFront * aBinLeg * step(p.x, 0.0);',
    '      float aFR = aBinFront * aBinLeg * step(0.0, p.x);',
    '      float aHL = aBinHind * aBinLeg * step(p.x, 0.0);',
    '      float aHR = aBinHind * aBinLeg * step(0.0, p.x);',
    '      p.yz = rotYZ(p.yz, vec2(0.0, -0.008), uYogaB.y * aFL * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.0, -0.008), uYogaB.w * aFR * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.0, 0.008), uYogaC.y * aHL * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.0, 0.008), uYogaC.w * aHR * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.0, -0.009), uYogaB.x * aBinFront * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.0, 0.0), uYogaA.w * aBinFront * yb);',
    '      p.xz = rot2D(p.xz, uYogaD.z * yb);',
    '      p.yz = rotYZ(p.yz, vec2(0.0, 0.0), uYogaA.x * yb);',
    '      p.xy = rot2D(p.xy, uYogaA.y * yb);',
    '      p.y += uYogaA.z * yb;',
    '    }',
    '  }',
    '  return uPose.xyz + orient(p) * uAction.w;',
    '}',
    'vec3 moveBody(vec3 pos) { return moveBodyBone(pos, 0.0); }'
  ].join('\n');
  var VERT_SRC = [
    'precision highp float;',
    'attribute vec3 aPos;',
    'attribute vec3 aNormal;',
    'attribute vec4 aColor;',
    'attribute float aMatFlag;',
    POSE_SHADER,
    'uniform float uHeartbeat;',
    'uniform mat4 uViewProj;',
    'uniform float uTime;',
    'varying vec3 vNormal;',
    'varying vec4 vColor;',
    'varying float vMatFlag;',
    'varying highp vec3 vWorldPos;',
    'void main() {',
    '  vec3 pos = aPos;',
    '  if (aMatFlag > 0.5 && aMatFlag < 1.5) {',
    '    pos.y += sin(pos.x * 2.2 + uTime * 2.6) * 0.035 + cos(pos.z * 2.5 - uTime * 2.1) * 0.03;',
    '  }',
    '  vNormal = aNormal;',
    '  if (aMatFlag == 7.0) {',
    '    float angle = mix(1.05,0.50,uAction.x) + (0.08 + 0.58*uAction.x)*sin(uAction.y);',
    '    pos.x += aColor.a * (cos(angle) - 1.0);',
    '    pos.y += abs(aColor.a) * sin(angle);',
    '    vNormal = normalize(vec3(-abs(aNormal.y)*sin(angle), aNormal.y*cos(angle), aNormal.z*cos(angle)));',
    '  }',
    '  if (aMatFlag == 8.0) pos.y += 0.055 * sin(6.5 * uTime + 4.0 * aPos.x);',
    '  vColor = aColor;',
    '  vMatFlag = aMatFlag;',
    '  float boneId = 0.0;',
    '  if (aMatFlag <= -10.5 && aMatFlag >= -20.5) {',
    '    boneId = floor(-aMatFlag - 9.5);',
    '    vMatFlag = -1.0;',
    '  } else if (aMatFlag <= -100.5 && aMatFlag >= -120.5) {',
    '    boneId = floor(-aMatFlag - 109.5);',
    '    vMatFlag = 2.0;',
    '  }',
    '  if (uOrigin.w > 0.0) {',
    '    if (aMatFlag == 20.0) {',
    '      float span = pos.z-uOrigin.z;',
    '      pos.y += abs(span)*(-0.33 + uAction.x*(0.43 + 0.67*sin(uAction.y)));',
    '      pos.z -= span*0.72*(1.0-uAction.x);',
    '      vMatFlag = 0.0;',
    '    } else if (aMatFlag == 19.0) {',
    '      pos.y += abs(pos.x-uOrigin.x)*uAction.x*0.48*sin(uAction.y);',
    '      vMatFlag = 0.0;',
    '    } else if (aMatFlag == 21.0) {',
    '      float tailDist = max(0.0, pos.z - uOrigin.z - 0.30);',
    '      float tBoost = clamp(uYogaD.w, 0.0, 1.5);',
    '      float isWag = (uMotion.x > 2.5 && uMotion.x < 3.5) ? clamp(uMotion.y, 0.0, 1.0) : 0.0;',
    '      float isHappy = (uMotion.x > 1.5 && uMotion.x < 4.5) ? clamp(uMotion.y, 0.0, 1.0) : 0.0;',
    '      float wagRate = 1.0 + isWag * 2.2 + isHappy * 0.8 + tBoost * 0.9;',
    '      float wagAmp = 0.08 + 0.24 * uAction.x + isWag * 0.56 + isHappy * 0.26 + tBoost * 0.32;',
    '      float wagPh = (uMotion.y > 0.01 ? uMotion.z : uAction.y) * (0.65 * wagRate);',
    '      pos.x += tailDist * wagAmp * sin(wagPh * 3.8);',
    '      pos.y += tailDist * (0.10 * uAction.x + (isWag + tBoost * 0.5) * 0.28 + 0.16 * abs(cos(wagPh * 3.8)) * (isWag + tBoost * 0.4));',
    '      vMatFlag = 0.0;',
    '    } else if (aMatFlag == 0.0 && uAction.z > 0.5 && pos.y < uOrigin.y && abs(pos.z-uOrigin.z)<0.05) {',
    '      vColor.rgb = mix(vColor.rgb,vec3(1.0,0.69,0.09),0.78);',
    '    }',
    '    pos = moveBodyBone(pos, boneId);',
    '    // Rotate Explorer bone normals cleanly in yoga poses so sunlight matches inverted/bent poses!',
    '    if (uOrigin.w == 6.0 && uYogaD.y > 0.001) {',
    '      float ybN = clamp(uYogaD.y, 0.0, 1.0);',
    '      vec3 n = vNormal;',
    '      if (boneId > 7.5 && boneId < 8.5) n.yz = rotYZ(n.yz, vec2(0.0), uYogaC.z * ybN);',
    '      else if (boneId > 9.5 && boneId < 10.5) n.yz = rotYZ(n.yz, vec2(0.0), uYogaD.x * ybN);',
    '      else if (boneId > 3.5 && boneId < 4.5) n.yz = rotYZ(n.yz, vec2(0.0), uYogaB.z * ybN);',
    '      else if (boneId > 5.5 && boneId < 6.5) n.yz = rotYZ(n.yz, vec2(0.0), uYogaC.x * ybN);',
    '      if (boneId > 6.5 && boneId < 8.5) n.yz = rotYZ(n.yz, vec2(0.0), uYogaC.y * ybN);',
    '      else if (boneId > 8.5 && boneId < 10.5) n.yz = rotYZ(n.yz, vec2(0.0), uYogaC.w * ybN);',
    '      else if (boneId > 2.5 && boneId < 4.5) n.yz = rotYZ(n.yz, vec2(0.0), uYogaB.y * ybN);',
    '      else if (boneId > 4.5 && boneId < 6.5) n.yz = rotYZ(n.yz, vec2(0.0), uYogaB.w * ybN);',
    '      if (boneId > 1.5 && boneId < 2.5) n.yz = rotYZ(n.yz, vec2(0.0), uYogaB.x * ybN);',
    '      if (boneId > 0.5 && boneId < 6.5) { n.yz = rotYZ(n.yz, vec2(0.0), uYogaA.w * ybN); n.xz = rot2D(n.xz, uYogaD.z * ybN); }',
    '      n.yz = rotYZ(n.yz, vec2(0.0), uYogaA.x * ybN);',
    '      n.xy = rot2D(n.xy, uYogaA.y * ybN);',
    '      vNormal = n;',
    '    }',
    '    vNormal = orient(vNormal);',
    '  }',
    '  if (aMatFlag == 9.0 || aMatFlag == 10.0) {',
    '    float scale = aMatFlag == 10.0 && uHeartbeat <= 1.001 ? 0.0 : uHeartbeat;',
    '    pos.xz = aNormal.xz + (pos.xz - aNormal.xz) * scale;',
    '    vMatFlag = 2.0;',
    '  }',
    '  vWorldPos = pos;',
    '  gl_Position = uViewProj * vec4(pos, 1.0);',
    '}'
  ].join('\n');

  var FRAG_SRC = [
    'precision highp float;',
    'varying vec3 vNormal;',
    'varying vec4 vColor;',
    'varying float vMatFlag;',
    'varying highp vec3 vWorldPos;',
    'uniform vec3 uSunDir;',
    'uniform vec3 uSunColor;',
    'uniform sampler2D uNature;',
    'uniform sampler2D uStone;',
    'uniform vec3 uEye;',
    'uniform vec4 uInspect;',
    'uniform vec4 uCutaway;',
    'uniform vec4 uCutawayShape;',
    'uniform vec3 uSkyBg;',
    'uniform vec3 uSkyMid;',
    'uniform vec3 uSkyHorizon;',
    'uniform vec3 uSunGlow;',
    'uniform float uTwilightGlow;',
    'uniform float uNightBlend;',
    'uniform float uTime;',
    'void main() {',
    '  if (uCutaway.w > 0.5 && vWorldPos.y > uCutaway.z) {',
    '    vec2 dCut = vWorldPos.xz - uCutaway.xy;',
    '    if (uCutaway.w > 1.5) {',
    '      if (length(dCut) < uCutawayShape.z) discard;',
    '    } else {',
    '      vec2 pLoc = mat2(uCutawayShape.x, -uCutawayShape.y, uCutawayShape.y, uCutawayShape.x) * dCut;',
    '      if (abs(pLoc.x) < uCutawayShape.z && abs(pLoc.y) < uCutawayShape.w) discard;',
    '    }',
    '  }',
    '  if (abs(vMatFlag - 4.0) < 0.5 || abs(vMatFlag - 7.0) < 0.5) {',
    // Briefly part foliage on the sight line when inspecting an animal.
    '    if (uInspect.w > 0.0 && vMatFlag < 4.5) {',
    '      vec3 ray = uInspect.xyz - uEye;',
    '      float t = clamp(dot(vWorldPos-uEye,ray)/max(dot(ray,ray),0.01),0.0,1.0);',
    '      if (distance(vWorldPos, uEye + ray*t) < uInspect.w) discard;',
    '    }',
    '    vec4 texel = texture2D(uNature, vColor.rg);',
    '    float facing = abs(dot(vNormal, normalize(uEye - vWorldPos)));',
    '    float cutoff = vMatFlag < 4.5 ? 0.34 + 0.70 * (1.0 - smoothstep(0.13, 0.41, facing)) : 0.45;',
    '    if (texel.a < cutoff) discard;',
    '    vec3 diffuse = texel.rgb / max(0.31, texel.a);',
    '    float exposure = abs(dot(vNormal, uSunDir));',
    '    float light = 1.0;',
    '    if (vMatFlag < 4.5) {',
    '      diffuse = mix(diffuse, vec3(0.76, 0.38, 0.075) * (0.5 + diffuse.g), vColor.a);',
    '      light = vColor.b;',
    '    }',
    '    vec3 daySky = mix(vec3(0.66,0.71,0.74), uSkyMid * 0.90 + vec3(0.12,0.04,0.03), uTwilightGlow * 0.44);',
    '    vec3 sky = mix(daySky, vec3(0.12,0.17,0.29), uNightBlend * (1.0 - uTwilightGlow * 0.45));',
    '    gl_FragColor = vec4(diffuse * light * (sky + (0.16 + exposure * 0.57) * uSunColor), 1.0);',
    '    return;',
    '  }',
    '  if (vMatFlag > 4.5 && vMatFlag < 6.5) {',
    '    highp vec3 p = vWorldPos;',
    '    highp float grain = sin(176.0*p.x + 81.0*p.z + 4.0*sin(p.y*7.0 + p.x*11.0));',
    '    highp float fleck = sin(28.0*p.x + 14.0*p.y) + sin(26.0*p.z - 23.0*p.y + grain*0.42);',
    '    float tone = vMatFlag > 5.5 ? 0.80 + 0.32*smoothstep(-0.25,0.05,fleck) : 0.93 + 0.13*grain;',
    '    float lit = max(dot(normalize(vNormal), uSunDir), 0.0);',
    '    gl_FragColor = vec4(vColor.rgb * tone * (0.58 - 0.44*uNightBlend + lit*uSunColor*0.72), 1.0);',
    '    return;',
    '  }',
    // Stone materials share one mipmapped texture. Noise coordinates include
    // height so the grain runs across upright faces as well as horizontal ones.
    '  if (vMatFlag > 10.5) {',
    '    vec3 n = normalize(vNormal);',
    '    vec2 uv = vWorldPos.xz + vWorldPos.y * vec2(0.28, -0.92);',
    '    vec2 crossUV = vWorldPos.xy + vWorldPos.z * vec2(-0.35, 0.76);',
    // The meter housing has returns almost parallel to the default
    // projection. Project those faces side-on to keep the aggregate round.
    '    if (vMatFlag > 15.5 && vMatFlag < 17.5 && abs(n.x) > 0.94) {',
    '      uv = vWorldPos.zy;',
    '      crossUV = vWorldPos.yz;',
    '    }',
    '    float mottling = texture2D(uStone, uv / 71.0).a - 0.5;',
    '    float grit = texture2D(uStone, crossUV / 8.0).a - 0.5;',
    '    float detail = texture2D(uStone, uv / 2.3).a - 0.5;',
    '    float grain = 0.22*mottling + 0.32*grit + 0.34*detail;',
    '    vec3 rock = vColor.rgb;',
    // Extended real-world procedural materials (24..33) calibrated to Dec-21 4K low-hover frames
    // using the single mipmapped uStone noise/Voronoi texture (zero external image loads!).
    '    if (vMatFlag > 23.5) {',
    '      if (vMatFlag < 24.5) {',
    // 24: Living sunlit Paraíso lawn & orchard turf (multi-scale chlorophyll patches + micro-blade grain)
    '        float macroG = texture2D(uStone, vWorldPos.xz / 44.0).a - 0.5;',
    '        float tuftG = texture2D(uStone, vWorldPos.xz / 7.5).a - 0.5;',
    '        float bladeG = texture2D(uStone, vWorldPos.xz / 1.35 + vec2(mottling, grit) * 0.04).a - 0.5;',
    '        vec3 lushTone = mix(rock * vec3(0.84, 0.94, 0.80), rock * vec3(1.22, 1.15, 0.86), clamp(0.5 + macroG * 1.15 + tuftG * 0.55, 0.0, 1.0));',
    '        rock = mix(lushTone, vec3(0.32, 0.25, 0.16), smoothstep(0.30, 0.48, -tuftG - macroG * 0.5) * 0.22);',
    '        grain = 0.24 * tuftG + 0.30 * bladeG + 0.14 * detail;',
    '      } else if (vMatFlag < 25.5) {',
    // 25: Corrugated galvanized metal / weathered fiber-cement roof (14cm sinusoidal ribs + rainwater streaks)
    '        vec2 rTan = normalize(vec2(-n.z, n.x) + vec2(0.0001, 0.0));',
    '        float uRib = dot(vWorldPos.xz, rTan);',
    '        float rib = sin(uRib * 44.0);',
    '        float streak = texture2D(uStone, vec2(uRib * 0.42, vWorldPos.y * 0.08)).a - 0.5;',
    '        float weathered = 1.0 - smoothstep(0.01, 0.05, vColor.b - vColor.r);',
    '        float spec = pow(max(dot(reflect(-uSunDir, n), normalize(uEye - vWorldPos)), 0.0), 14.0) * mix(0.24, 0.07, weathered);',
    '        vec3 patina = mix(rock, rock * vec3(1.04, 0.99, 0.90), weathered * clamp(0.5 + streak * 1.4, 0.0, 1.0));',
    '        rock = patina * (1.0 + 0.11 * rib + 0.20 * streak) + vec3(spec) * (0.6 + 0.4 * rib) * (1.0 - uNightBlend);',
    '        grain = 0.22 * detail + 0.16 * grit;',
    '      } else if (vMatFlag < 26.5) {',
    // 26: Monocrystalline photovoltaic solar panel cells (6x12 silver busbar grid + grazing sky glint)
    '        vec2 pH = mat2(0.9964, 0.0849, -0.0849, 0.9964) * (vWorldPos.xz - vec2(91.85, 22.75));',
    '        float cellU = abs(fract(pH.y * 5.8) - 0.5);',
    '        float cellV = abs(fract(vWorldPos.y * 6.4) - 0.5);',
    '        float bus = max(smoothstep(0.455, 0.495, cellU), smoothstep(0.465, 0.495, cellV));',
    '        float fres = pow(1.0 - max(dot(n, normalize(uEye - vWorldPos)), 0.0), 2.6);',
    '        rock = mix(rock, vec3(0.74, 0.80, 0.88), bus * 0.58) + mix(vec3(0.16, 0.24, 0.34), vec3(0.03, 0.05, 0.10), uNightBlend) * fres;',
    '        grain = 0.08 * grit;',
    '      } else if (vMatFlag < 27.5) {',
    // 27: Horizontal stained timber lap-siding (~18cm boards + warm honey/imbuia plank variation + horizontal grain)
    '        float uWall = dot(vWorldPos.xz, normalize(vec2(-n.z, n.x) + vec2(0.0001, 0.0)));',
    '        float course = vWorldPos.y * 5.65;',
    '        float bId = floor(course);',
    '        float seam = 1.0 - smoothstep(0.0, 0.10, fract(course));',
    '        float bTone = texture2D(uStone, vec2(bId * 0.137, uWall * 0.025)).a - 0.5;',
    '        float woodF = texture2D(uStone, vec2(uWall / 14.0, vWorldPos.y * 3.8 + mottling * 0.04)).a - 0.5;',
    '        vec3 boardTint = mix(rock * vec3(0.86, 0.80, 0.74), rock * vec3(1.18, 1.12, 1.02), clamp(0.5 + bTone * 1.45, 0.0, 1.0));',
    '        rock = boardTint * (1.0 - 0.33 * seam);',
    '        grain = 0.23 * woodF + 0.12 * detail;',
    '      } else if (vMatFlag < 28.5) {',
    // 28: Weathered wooden plank decking & soffit boards (~16cm parallel planks)
    '        vec2 dP = vWorldPos.xz;',
    '        float pCoord = dP.y * 6.1;',
    '        float pId = floor(pCoord);',
    '        float pGap = 1.0 - smoothstep(0.0, 0.09, fract(pCoord));',
    '        float pVar = texture2D(uStone, vec2(pId * 0.19, dP.x * 0.05)).a - 0.5;',
    '        float pGrain = texture2D(uStone, vec2(dP.x / 9.0, dP.y * 2.8)).a - 0.5;',
    '        rock = rock * (1.0 + 0.17 * pVar - 0.36 * pGap);',
    '        grain = 0.24 * pGrain + 0.15 * detail;',
    '      } else if (vMatFlag < 29.5) {',
    // 29: Sparkling crushed-glass mosaic curb border (South Terrace front rim!)
    '        vec2 mCell = floor(vWorldPos.xz * 26.0);',
    '        float h1 = fract(sin(dot(mCell, vec2(12.9898, 78.233))) * 43758.5453);',
    '        float h2 = fract(sin(dot(mCell, vec2(39.346, 11.135))) * 24634.6345);',
    '        vec3 chip = h1 < 0.25 ? vec3(0.14, 0.58, 0.78) : (h1 < 0.50 ? vec3(0.86, 0.89, 0.92) : (h1 < 0.75 ? vec3(0.24, 0.66, 0.52) : vec3(0.76, 0.56, 0.24)));',
    '        rock = mix(vec3(0.46, 0.44, 0.42), chip, smoothstep(0.22, 0.55, h2));',
    '        grain = 0.25 * detail;',
    '      } else if (vMatFlag < 30.5) {',
    // 30: Photo-calibrated charcoal-basalt + warm iron-ochre + umber river-stone in pale cement mortar (parede-pedras-porao.jpg!)
    '        vec2 wUV = vec2(dot(vWorldPos.xz, normalize(vec2(-n.z, n.x) + vec2(0.0001, 0.0))), vWorldPos.y);',
    '        vec3 pat = texture2D(uStone, (wUV + vec2(mottling, grit) * 0.014) * 0.38).rgb;',
    '        float stoneMask = smoothstep(0.352, 0.425, pat.g);',
    '        vec3 basaltDark = vec3(0.21, 0.22, 0.23);',
    '        vec3 ironOchre = vec3(0.73, 0.49, 0.23);',
    '        vec3 umberStone = rock * vec3(1.00, 0.88, 0.75);',
    '        vec3 stoneCol = mix(mix(basaltDark, umberStone, smoothstep(0.49, 0.60, pat.g)), ironOchre, smoothstep(0.18, 0.46, pat.r));',
    '        stoneCol *= 0.84 + 0.34 * clamp((pat.g - 0.42) * 3.6, 0.0, 1.0);',
    '        rock = mix(vec3(0.76, 0.74, 0.70), stoneCol, stoneMask);',
    '        grain = 0.30 * grit + 0.26 * detail;',
    '      } else if (vMatFlag < 31.5) {',
    // 31: Compacted red-clay & gravel dirt road (Estrada Leste!)
    '        float dust = texture2D(uStone, vWorldPos.xz / 24.0).a - 0.5;',
    '        float grav = texture2D(uStone, vWorldPos.xz / 1.4).a - 0.5;',
    '        rock = mix(rock * 0.86, rock * vec3(1.18, 1.12, 1.02), clamp(0.5 + dust * 1.1, 0.0, 1.0));',
    '        grain = 0.28 * grit + 0.34 * grav;',
    '      } else if (vMatFlag < 32.5) {',
    // 32: Flowing ochre-brown River / Reservoir water with animated capillary ripples & sunset sky Fresnel
    '        vec3 vDir = normalize(uEye - vWorldPos);',
    '        float w1 = sin(vWorldPos.x * 0.42 + vWorldPos.z * 0.18 + uTime * 1.15);',
    '        float w2 = sin(vWorldPos.x * 0.95 - vWorldPos.z * 0.68 - uTime * 0.85);',
    '        float rip = texture2D(uStone, vWorldPos.xz / 28.0 + vec2(uTime * 0.006, 0.0)).a - 0.5;',
    '        float fres = pow(1.0 - max(dot(n, vDir), 0.0), 2.5);',
    '        vec3 reflDir = reflect(-vDir, n);',
    '        vec2 rh = normalize(reflDir.xz + vec2(0.0001, 0.0));',
    '        vec2 sh = normalize(uSunDir.xz + vec2(0.0001, 0.0));',
    '        float reflSun = pow(clamp(dot(rh, sh) * 0.5 + 0.5, 0.0, 1.0), 2.2);',
    '        vec3 baseSkyRefl = mix(vec3(0.68, 0.74, 0.80), vec3(0.10, 0.14, 0.24), uNightBlend);',
    '        vec3 sunsetRefl = mix(mix(uSkyBg, uSkyMid, 0.65), mix(uSkyHorizon, uSunGlow, 0.35), reflSun * 0.78 + 0.18 * (0.5 + 0.5 * w1));',
    '        vec3 skyRefl = mix(baseSkyRefl, sunsetRefl * (0.94 + 0.10 * w2), uTwilightGlow * 0.88);',
    '        float reflGlint = pow(max(0.0, dot(rh, sh)), 18.0) * (0.28 + 0.22 * w1) * uTwilightGlow;',
    '        rock = mix(rock * (1.0 + 0.05 * w1 + 0.03 * w2 + 0.12 * rip), skyRefl, clamp(fres * 0.62 + 0.12 + uTwilightGlow * 0.18, 0.0, 0.86)) + uSunGlow * reflGlint;',
    '        grain = 0.06 * rip;',
    '      } else {',
    // 33: Surrounding Atlantic Forest canopy & rolling hillside pastures
    '        float hillsM = texture2D(uStone, vWorldPos.xz / 72.0).a - 0.5;',
    '        float crownN = texture2D(uStone, vWorldPos.xz / 11.5).a - 0.5;',
    '        float leafN = texture2D(uStone, vWorldPos.xz / 3.2).a - 0.5;',
    '        if (vColor.g < 0.31) {',
    '          rock = mix(rock * 0.55, rock * vec3(1.42, 1.38, 0.98), clamp(0.5 + crownN * 1.25 + hillsM * 0.6, 0.0, 1.0));',
    '          grain = 0.32 * leafN + 0.22 * crownN;',
    '        } else {',
    '          float contourRow = sin((vWorldPos.x * 0.35 + vWorldPos.z * 0.92) * 1.4) * 0.014;',
    '          rock = rock * (1.0 + 0.24 * hillsM + contourRow);',
    '          grain = 0.24 * leafN + 0.16 * crownN;',
    '        }',
    '      }',
    '    } else if (vMatFlag > 20.5) {',
    '      vec2 p = vec2(dot(vWorldPos.xz, vec2(-n.z,n.x)), vWorldPos.y);',
    '      if (abs(n.y) > 0.8) p = vWorldPos.xz;',
    '      if (vMatFlag < 21.5) {',
    '        float lift = 9.8 * p.y + mottling * 0.13 + grit * 0.045;',
    '        float tone = texture2D(uStone, vec2(p.x/196.0,floor(lift)/1024.0)).a - 0.5;',
    '        rock += vec3(0.22,0.19,0.16)*tone - 0.065*(1.0-smoothstep(0.0,0.09,fract(lift)));',
    '        grain *= 0.66;',
    '      } else {',
    '        if (vMatFlag > 22.5) p = p.yx;',
    '        float rings = texture2D(uStone, vec2(p.x/4.0 + mottling*0.006, p.y/89.0)).a;',
    '        grain = grain*0.25 + 0.28*(rings-0.5);',
    '      }',
    '    } else if (vMatFlag > 11.5 && vMatFlag < 13.5) {',
    '      vec2 ground = vWorldPos.xz + vec2(mottling,grit)*0.009;',
    '      vec2 tile = vMatFlag < 12.5 ? ground : mat2(0.71,0.71,-0.71,0.71)*ground;',
    '      vec3 pattern = texture2D(uStone, tile*0.25).rgb;',
    '      if (vMatFlag < 12.5) {',
    '        float jointMoss = smoothstep(0.45, 0.26, pattern.g) * smoothstep(-0.08, 0.25, mottling);',
    '        vec3 jointCol = mix(vec3(0.44, 0.41, 0.37), vec3(0.26, 0.37, 0.20), jointMoss * 0.55);',
    '        rock = mix(jointCol, rock, pattern.r) * pattern.g * 1.54;',
    '      } else {',
    '        rock = rock * pattern.b * 1.29;',
    '      }',
    '    } else if (vMatFlag > 17.5) {',
    // Square drive setts follow the wall tangent in both the bay and the ramp.
    '      vec2 p = mat2(0.9709,-0.2397,0.2397,0.9709)*(vWorldPos.xz-vec2(88.0,41.30));',
    '      vec2 grid = (p + vec2(mottling,grit)*0.012) / 0.29;',
    '      grid.x += 0.5 * mod(floor(grid.y),2.0);',
    '      vec2 dist = abs(fract(grid)-0.5);',
    '      float edge = 0.5 - max(max(dist.x,dist.y),0.53*(dist.x+dist.y));',
    '      float tint = fract(sin(dot(floor(grid),vec2(12.13,37.19)))*4371.0);',
    '      vec3 sett = mix(vec3(0.31,0.30,0.30),rock,tint) + vec3(0.09,0.04,0.0)*tint*tint;',
    '      float joint = 1.0 - smoothstep(0.008,0.047,edge);',
    '      rock = mix(sett,vec3(0.21,0.18,0.16),mix(0.10,joint,smoothstep(0.065,0.23,gl_FragCoord.w)));',
    '    } else if (vMatFlag > 15.5) {',
    // Broad iron staining, fine pits and broken pale mineral deposits. Use
    // world coordinates so all layers remain stationary as the sun moves.
    '      float stain = texture2D(uStone, uv / 160.0).a - 0.5;',
    '      float chips = texture2D(uStone, crossUV / 22.0).a - 0.5;',
    '      float wear = 0.52*mottling + 0.38*chips + 0.26*grit + 0.24*detail;',
    '      if (vMatFlag < 16.5) {',
    '        rock += vec3(0.19,0.09,0.04)*stain;',
    // The rough cut edges catch patches of pale mortar.
    '        float alignment = abs(dot(n,vec3(0.2397,0.0,-0.9709)));',
    '        float bevel = alignment * (1.0 - alignment);',
    '        rock = mix(rock, vec3(0.83,0.79,0.72), 0.74*smoothstep(0.24,0.42,wear + 0.40*bevel));',
    '      } else {',
    '        rock -= vec3(0.22,0.23,0.24)*smoothstep(0.04,0.39,stain-wear);',
    '      }',
    '      grain = 0.78*grain + 0.15*chips + 0.17*detail;',
    '    } else if (vMatFlag > 14.5) {',
    '      grain += 0.19*(texture2D(uStone, uv / 17.0).a - 0.5);',
    '    } else if (vMatFlag > 13.5) {',
    '      rock = mix(rock, vec3(0.46,0.41,0.34), 0.45 - 0.12*mottling);',
    '      grain *= 0.55;',
    '    } else {',
    '      float vein = texture2D(uStone, crossUV / 23.0).a + grain;',
    '      rock += vec3(0.14,0.125,0.10) * smoothstep(0.80,1.15,vein);',
    '    }',
    '    float sky = (0.69 + 0.15*n.y) * (1.0 - 0.79*uNightBlend);',
    '    vec3 light = vec3(sky) + max(dot(n,uSunDir),0.0) * 0.51*uSunColor;',
    '    vec3 shaded = rock * (1.0 + grain) * light;',
    // Subtle Santa Catarina valley aerial perspective mist for distant River & mountain ridges (>130m)
    '    float camDist = distance(uEye, vWorldPos);',
    '    float mist = smoothstep(135.0, 360.0, camDist) * 0.42;',
    '    vec3 mistCol = mix(uSkyBg * 1.08 + vec3(0.05, 0.07, 0.09), uSkyHorizon * 0.88, uTwilightGlow * 0.72);',
    '    mistCol = mix(mistCol, uSkyBg, uNightBlend * (1.0 - uTwilightGlow * 0.65));',
    '    gl_FragColor = vec4(mix(shaded, mistCol, mist), vColor.a);',
    '    return;',
    '  }',
    '  if (vMatFlag > 2.5) {',
    '    gl_FragColor = vColor;',
    '    return;',
    '  }',
    '  if (vMatFlag > 1.5 && vMatFlag < 2.5) {',
    '    vec3 glow = vColor.rgb * (1.05 + 0.25 * uNightBlend);',
    '    gl_FragColor = vec4(glow, vColor.a);',
    '    return;',
    '  }',
    '  vec3 n = normalize(vNormal);',
    '  float ndl = max(dot(n, normalize(uSunDir)), 0.0);',
    '  // Smooth organic character subsurface & soft fabric wrap-lighting (vMatFlag < -0.5) vs crisp 3-tone architectural shading',
    '  float stepped;',
    '  float hemi;',
    '  vec3 rimAdd = vec3(0.0);',
    '  if (vMatFlag < -0.5) {',
    '    float wrapDiff = clamp((dot(n, normalize(uSunDir)) + 0.42) / 1.42, 0.0, 1.0);',
    '    stepped = smoothstep(0.0, 1.0, wrapDiff) * 0.68;',
    '    hemi = 0.58 + 0.15 * clamp(n.y, -0.42, 1.0);',
    '    float rim = pow(1.0 - max(dot(n, normalize(uEye - vWorldPos)), 0.0), 2.5);',
    '    rimAdd = mix(vec3(0.09, 0.11, 0.14), uSkyHorizon * 0.22, uTwilightGlow * 0.78) * rim * (1.0 - uNightBlend * 0.65);',
    '  } else {',
    '    stepped = smoothstep(0.05, 0.25, ndl) * 0.45 + smoothstep(0.45, 0.75, ndl) * 0.40;',
    '    hemi = 0.42 + 0.20 * clamp(n.y, -1.0, 1.0);',
    '  }',
    '  vec3 baseCol = vColor.rgb;',
    '  if (vMatFlag > 0.5 && vMatFlag < 1.5) {',
    '    float shimmer = 0.08 * sin(vWorldPos.x * 4.0 + vWorldPos.z * 3.5 + uTime * 3.2);',
    '    vec3 pondTint = mix(vec3(0.5, 1.0, 1.1), uSkyHorizon * 1.35, uTwilightGlow * 0.68);',
    '    baseCol = mix(baseCol, baseCol * 0.65 + uSkyMid * 0.42, uTwilightGlow * 0.34) + pondTint * shimmer;',
    '  }',
    '  vec3 dayHemi = mix(vec3(0.88, 0.93, 1.0), mix(uSkyMid, uSkyHorizon, 0.35), uTwilightGlow * 0.42);',
    '  vec3 lit = baseCol * (hemi * mix(dayHemi, vec3(0.32, 0.38, 0.58), uNightBlend * (1.0 - uTwilightGlow * 0.42)) + stepped * uSunColor) + rimAdd;',
    '  gl_FragColor = vec4(lit, vColor.a);',
    '}'
  ].join('\n');

  var LINE_VERT_SRC = [
    'precision highp float;',
    POSE_SHADER,
    'attribute vec3 aPos;',
    'attribute vec4 aColor;',
    'uniform mat4 uViewProj;',
    'varying vec4 vColor;',
    'varying highp vec3 vWorldPos;',
    'void main() {',
    '  vColor = aColor;',
    '  vec3 wp = uOrigin.w > 0.0 ? moveBody(aPos) : aPos;',
    '  vWorldPos = wp;',
    '  gl_Position = uViewProj * vec4(wp, 1.0);',
    '}'
  ].join('\n');

  var LINE_FRAG_SRC = [
    'precision highp float;',
    'varying vec4 vColor;',
    'varying highp vec3 vWorldPos;',
    'uniform vec4 uCutaway;',
    'uniform vec4 uCutawayShape;',
    'void main() {',
    '  if (uCutaway.w > 0.5 && vWorldPos.y > uCutaway.z) {',
    '    vec2 dCut = vWorldPos.xz - uCutaway.xy;',
    '    if (uCutaway.w > 1.5) {',
    '      if (length(dCut) < uCutawayShape.z) discard;',
    '    } else {',
    '      vec2 pLoc = mat2(uCutawayShape.x, -uCutawayShape.y, uCutawayShape.y, uCutawayShape.x) * dCut;',
    '      if (abs(pLoc.x) < uCutawayShape.z && abs(pLoc.y) < uCutawayShape.w) discard;',
    '    }',
    '  }',
    '  gl_FragColor = vColor;',
    '}'
  ].join('\n');

  function compileShader(gl, type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      var err = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error('WebGL shader error: ' + err);
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    var prog = gl.createProgram();
    gl.attachShader(prog, compileShader(gl, gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(prog, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error('WebGL link error: ' + gl.getProgramInfoLog(prog));
    }
    return prog;
  }

  /**
   * Mount interactive 3D Isometric Diorama + First-Person Walkthrough onto a stage container
   */
  // Two triangles paint the distant world-space sky; moon phase & winter constellations are fixed to the celestial sphere.
  var SKY_VERT_SRC = 'attribute vec2 aSkyPosition; varying vec2 vSky; void main(){ vSky=aSkyPosition; gl_Position=vec4(aSkyPosition,1.0,1.0); }';
  var SKY_FRAG_SRC = [
    'precision highp float;',
    'varying vec2 vSky;',
    'uniform vec3 uForward, uRight, uUp, uSunDir, uMoonDir, uSkyBg, uSkyMid, uSkyHorizon, uSunGlow;',
    'uniform float uAspect, uFovTan, uDaylight, uTwilightGlow, uAfterglow, uMoonPhase, uShowStars, uTime;',
    'float starHash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453123); }',
    'void main(){',
    ' vec3 ray=normalize(uForward + uFovTan*(vSky.x*uAspect*uRight + vSky.y*uUp));',
    ' float elev=clamp(ray.y,0.0,1.0);',
    ' vec3 horizRay=normalize(vec3(ray.x,0.0,ray.z)+vec3(0.0001,0.0,0.0));',
    ' vec3 horizSun=normalize(vec3(uSunDir.x,0.0,uSunDir.z)+vec3(0.0001,0.0,0.0));',
    ' float sunAz=clamp(dot(horizRay,horizSun)*0.5+0.5,0.0,1.0);',
    ' float midBand=smoothstep(0.0,0.18,elev)*(1.0-smoothstep(0.24,0.62,elev));',
    ' float horizonBand=pow(1.0-elev,2.8);',
    ' vec3 grad=mix(uSkyBg,uSkyMid,midBand*(0.55+0.40*uTwilightGlow));',
    ' vec3 color=mix(grad,uSkyHorizon,horizonBand*(0.62+0.34*uTwilightGlow));',
    ' float warmFan=pow(sunAz,2.2)*pow(1.0-elev,1.55);',
    ' color=mix(color,mix(uSkyHorizon,uSunGlow,0.42),warmFan*uTwilightGlow*0.62);',
    ' float antiGlow=pow(1.0-sunAz,1.8)*(1.0-smoothstep(0.0,0.45,elev));',
    ' color=mix(color,uSkyMid*vec3(0.86,0.78,1.08),antiGlow*uAfterglow*0.26);',
    ' float starVis=uShowStars*smoothstep(0.02,0.22,ray.y);',
    ' if(starVis>0.02){',
    '  vec2 stUv=vec2(atan(ray.z,ray.x)*42.0, asin(clamp(ray.y,-1.0,1.0))*82.0);',
    '  vec2 stId=floor(stUv); vec2 stF=fract(stUv)-0.5;',
    '  float h=starHash(stId);',
    '  if(h>0.945){',
    '   float tw=0.68+0.32*sin(uTime*2.1+h*41.0);',
    '   float d=length(stF-(vec2(fract(h*13.7),fract(h*29.3))-0.5)*0.55);',
    '   float pt=smoothstep(0.22,0.02,d)*tw;',
    '   vec3 sCol=mix(vec3(0.78,0.86,1.0),vec3(1.0,0.94,0.80),fract(h*7.3));',
    '   color+=sCol*pt*starVis*(0.55+0.95*fract(h*19.1));',
    '  }',
    ' }',
    ' if(ray.y>0.012){',
    '  vec2 cUv=ray.xz/(ray.y+0.16);',
    '  vec2 drift=vec2(uTime*0.008,-uTime*0.004);',
    '  float w1=sin(cUv.x*1.35+cUv.y*2.4+drift.x)*0.5+0.5;',
    '  float w2=sin(cUv.x*3.1-cUv.y*5.2+drift.y+w1*1.4)*0.5+0.5;',
    '  float w3=sin(cUv.x*0.75-cUv.y*9.5+w2*1.1+drift.x*0.5)*0.5+0.5;',
    '  float streaks=smoothstep(0.46,0.88,w1*0.42+w2*0.33+w3*0.25);',
    '  float cloudMask=streaks*smoothstep(0.012,0.11,ray.y)*(1.0-smoothstep(0.48,0.92,ray.y));',
    '  vec3 litCloud=mix(uSkyMid*1.08,mix(uSkyHorizon,uSunGlow,0.38)*1.06,pow(sunAz,1.4));',
    '  vec3 cloudCol=mix(vec3(0.95,0.96,0.99),litCloud,clamp(uTwilightGlow*1.15,0.0,1.0));',
    '  float cloudAlpha=cloudMask*mix(0.18*uDaylight,0.68,uTwilightGlow);',
    '  color=mix(color,cloudCol,cloudAlpha);',
    ' }',
    ' float facing=dot(ray,uSunDir);',
    ' float disc=smoothstep(0.99970,0.99986,facing);',
    ' float glow=pow(max(0.0,facing),160.0)*0.34;',
    ' float afterFan=pow(max(0.0,dot(ray,normalize(vec3(uSunDir.x,max(uSunDir.y,-0.02),uSunDir.z)))),14.0)*0.24;',
    ' float above=smoothstep(-0.0145,0.006,uSunDir.y);',
    ' color+=uSunGlow*(disc*1.65+glow)*above;',
    ' color+=mix(uSkyHorizon,uSunGlow,0.45)*afterFan*uTwilightGlow*(1.0-elev*0.65);',
    ' float mAbove=smoothstep(-0.02,0.04,uMoonDir.y);',
    ' float mCos=dot(ray,uMoonDir);',
    ' float mVis=max(uShowStars,smoothstep(0.0,0.3,1.0-uDaylight)*0.55)*mAbove;',
    ' if(mVis>0.01 && mCos>0.990){',
    '  vec3 mRight=normalize(cross(vec3(0.0,1.0,0.0),uMoonDir));',
    '  vec3 mUp=cross(uMoonDir,mRight);',
    '  vec2 mp=vec2(dot(ray,mRight),dot(ray,mUp))/0.030;',
    '  float r2=dot(mp,mp);',
    '  float mHalo=pow(max(0.0,mCos),90.0)*0.28*mVis;',
    '  color+=vec3(0.76,0.84,1.0)*mHalo;',
    '  if(r2<1.0){',
    '   float nz=sqrt(max(0.0,1.0-r2));',
    '   vec3 mn=vec3(mp.x,mp.y,nz);',
    '   float pAng=uMoonPhase*6.2831853;',
    '   vec3 sunSide=normalize(vec3(sin(pAng),0.12,-cos(pAng)));',
    '   float litM=smoothstep(-0.06,0.14,dot(mn,sunSide));',
    '   float maria=0.88+0.12*sin(mp.x*6.5+mp.y*3.2)*cos(mp.y*5.4-mp.x*2.1);',
    '   vec3 moonLit=vec3(0.96,0.95,0.88)*maria;',
    '   vec3 moonDark=vec3(0.09,0.12,0.20)*maria;',
    '   float edge=smoothstep(1.0,0.88,r2);',
    '   color=mix(color,mix(moonDark,moonLit,litM),edge*clamp(mVis*1.2,0.0,1.0));',
    '  }',
    ' }',
    ' gl_FragColor=vec4(clamp(color,0.0,1.0),1.0);',
    '}'
  ].join('\n');

  function createDioramaViewer(options) {
    var glCanvas = options.glCanvas;
    var hudCanvas = options.hudCanvas;
    var onSelectPlant = options.onSelectPlant || function () {};
    var onSelectBio = options.onSelectBio || function () {};
    var onSelectStructure = options.onSelectStructure || function () {};
    var onInspectTarget = options.onInspectTarget || null;
    var onHoverTarget = options.onHoverTarget || function () {};
    var onProximityDetail = options.onProximityDetail || function () {};
    var onSceneMotion = options.onSceneMotion || function () {};
    var onStatusAnnounce = options.onStatusAnnounce || function () {};
    var onFloorChange = options.onFloorChange || function () {};
    var onTransformPreview = options.onTransformPreview || function () {};
    var onTransformCommit = options.onTransformCommit || function () {};
    var onMoveModeChange = options.onMoveModeChange || function () {};
    var optLm = options.loteManager || null;
    var formatPlaqueLines = options.formatPlaqueLines || (optLm && optLm.formatPlaqueLines) || function (p) {
      return { line1: p.nome_popular, line2: p.nome_cientifico, line3: p.placa_linha_3 || '', line4: 'Plantio: ' + p.plantio };
    };

    var touchControls = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    var mobile = touchControls || window.innerWidth < 768;
    var glOptions = { antialias: !mobile, alpha: false };
    var gl = glCanvas.getContext('webgl', glOptions) || glCanvas.getContext('experimental-webgl', glOptions);
    var ctx2d = hudCanvas.getContext('2d');

    function locations(program, names) {
      var result = {};
      names.split(' ').forEach(function (name) {
        result[name] = name[0] === 'a' ? gl.getAttribLocation(program, name) : gl.getUniformLocation(program, name);
      });
      return result;
    }
    var triLoc, lineLoc;
    var triProg = null, lineProg = null, triBuf = null, lineBuf = null;
    var skyProg = null, skyBuf = null, skyUniforms = {}, skyPosition;
    var contextLost = false;
    function createResources() {
      skyProg = createProgram(gl, SKY_VERT_SRC, SKY_FRAG_SRC);
      skyBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
      skyPosition = gl.getAttribLocation(skyProg, 'aSkyPosition');
      ['uForward', 'uRight', 'uUp', 'uSunDir', 'uMoonDir', 'uSkyBg', 'uSkyMid', 'uSkyHorizon', 'uSunGlow', 'uAspect', 'uFovTan', 'uDaylight', 'uTwilightGlow', 'uAfterglow', 'uMoonPhase', 'uShowStars', 'uTime'].forEach(function (name) {
        skyUniforms[name] = gl.getUniformLocation(skyProg, name);
      });
      triProg = createProgram(gl, VERT_SRC, FRAG_SRC);
      // Cutout foliage uses mipmaps for the overview and writes depth only
      // where a blade or wing exists. Premultiplication prevents dark fringes.
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nature.createAtlas(mobile));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      var anisotropy = gl.getExtension('EXT_texture_filter_anisotropic');
      if (anisotropy && !mobile) gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(4, gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1024, 1024, 0, gl.RGBA, gl.UNSIGNED_BYTE, stone.pavingTexture(1024));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.useProgram(triProg);
      gl.uniform1i(gl.getUniformLocation(triProg, 'uStone'), 1);
      gl.activeTexture(gl.TEXTURE0);
      lineProg = createProgram(gl, LINE_VERT_SRC, LINE_FRAG_SRC);
      triLoc = locations(triProg, 'aPos aNormal aColor aMatFlag uViewProj uEye uInspect uCutaway uCutawayShape uSunDir uSunColor uSkyBg uSkyMid uSkyHorizon uSunGlow uTwilightGlow uNightBlend uTime uHeartbeat uOrigin uPose uAction uJump uTopo uMotion uYogaA uYogaB uYogaC uYogaD');
      lineLoc = locations(lineProg, 'aPos aColor uViewProj uCutaway uCutawayShape uOrigin uPose uAction uJump uTopo uMotion uYogaA uYogaB uYogaC uYogaD');
      triBuf = gl.createBuffer();
      lineBuf = gl.createBuffer();
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }

    if (gl) createResources();
    glCanvas.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      contextLost = true;
      resetInput();
      onStatusAnnounce('Renderização 3D interrompida. Aguardando o dispositivo.');
    });
    glCanvas.addEventListener('webglcontextrestored', function () {
      createResources();
      contextLost = false;
      if (meshCache) meshCache.batches = null;
      meshDirty = true;
      sceneChanged = true;
      lastFrameMs = lastDrawMs = 0;
      onStatusAnnounce('Renderização 3D retomada.');
    });

    var cameraMode = 'isometric'; // 'isometric' | 'walk'
    var isoState = {
      targetX: 88.0,
      targetZ: 22.0,
      yawRad: -0.72,      // Classic 45-deg SW->NE isometric diorama view facing the A-Frame, Dome & Pond!
      pitchRad: 0.615,    // True isometric 35.264 deg elevation angle
      orthoHalfH: 26.0    // Zoom level in meters (smaller = closer)
    };

    var walkState = {
      x: WALK_PRESETS[0].x,
      z: WALK_PRESETS[0].z,
      eyeOffset: 1.70,
      floorLevel: 0,
      yawRad: (WALK_PRESETS[0].yawDeg * Math.PI) / 180,
      pitchRad: (WALK_PRESETS[0].pitchDeg * Math.PI) / 180
    };

    // Optional organism-perspective override for Paradise Explorer shapeshifting
    var creatureProfile = null;
    var creatureEyeY = null;
    var creatureWalkPhase = 0;
    var creatureJumpY = 0;
    var creatureJumpVy = 0;
    var explorerJumpAnim = { airBlend: 0, windupSec: 0, windupVy: 0, landPulse: 0, stretchPulse: 0, hopCooldown: 0 };
    var explorerTopo = {
      surface: 'grass', // 'path' | 'deck' | 'stairs' | 'grass' | 'slope'
      onPath: 0,
      slopePitch: 0,
      slopeRoll: 0,
      stepKneeLift: 0,
      lastStepDelta: 0,
      ceilingY: Infinity,
      clearanceM: Infinity,
      ceilingKind: 'open-sky',
      ceilingBlocked: false,
      nearEdge: false,
      steepEdge: false,
      dropM: 0
    };

    function isNearStoneWalkway(wx, wz, padM) {
      var thrSq = padM * padM;
      for (var pi = 0; pi < STONE_WALKWAY_POLYLINES.length; pi++) {
        var poly = STONE_WALKWAY_POLYLINES[pi];
        for (var si = 0; si < poly.length - 1; si++) {
          if (distToSegmentSq(wx, wz, poly[si][0], poly[si][1], poly[si + 1][0], poly[si + 1][1]) <= thrSq) {
            return true;
          }
        }
      }
      return false;
    }

    function classifyTopologySurface(wx, wz, fl, slopeAbs) {
      if (fl > 0) return { kind: 'deck', onPath: 1 };
      if (evaluateStoneCarRampSurfaceY(wx, wz) !== null) return { kind: 'stairs', onPath: 1 };
      if (isNearStoneWalkway(wx, wz, 0.78)) return { kind: 'path', onPath: 1 };
      if ((wx >= 101.6 && wx <= 107.85 && wz >= 5.3 && wz <= 20.75) ||
          Math.hypot(wx - 100.15, wz - 18.85) <= 1.92 ||
          Math.hypot(wx - 66.00, wz - 22.55) <= 2.30) {
        return { kind: 'deck', onPath: 1 };
      }
      var shopT = buildingLocal(SCANNED_ATELIE, wx, wz);
      if ((shopT.x >= -3.72 && shopT.x <= 4.88 && Math.abs(shopT.z) <= 3.88) ||
          (shopT.x >= -6.28 && shopT.x < -3.72 && shopT.z >= -3.62 && shopT.z <= 0.12)) {
        return { kind: 'deck', onPath: 1 };
      }
      var cotT = buildingLocal(SCANNED_EXTERIOR_ZONES.casinha, wx, wz);
      if (insideCasinha(cotT) || (cotT.x >= -5.85 && cotT.x < -4.10 && Math.abs(cotT.z) <= 3.85)) {
        return { kind: 'deck', onPath: 1 };
      }
      if (slopeAbs > 0.14) return { kind: 'slope', onPath: 0 };
      return { kind: 'grass', onPath: 0 };
    }

    function updateExplorerTopology(dtSec) {
      if (!creatureProfile || creatureProfile.id !== 'explorer') {
        explorerTopo.stepKneeLift = 0;
        explorerTopo.slopePitch = 0;
        explorerTopo.slopeRoll = 0;
        return;
      }
      var wx = walkState.x, wz = walkState.z, yaw = walkState.yawRad;
      var fx = Math.sin(yaw), fz = -Math.cos(yaw);
      var rx = Math.cos(yaw), rz = Math.sin(yaw);
      var fl = walkState.floorLevel || 0;
      var yFwd = resolveWalkerFloorY(wx + fx * 0.34, wz + fz * 0.34);
      var yBack = resolveWalkerFloorY(wx - fx * 0.34, wz - fz * 0.34);
      var yRight = resolveWalkerFloorY(wx + rx * 0.26, wz + rz * 0.26);
      var yLeft = resolveWalkerFloorY(wx - rx * 0.26, wz - rz * 0.26);
      var targetPitch = clamp(Math.atan2(yFwd - yBack, 0.68), -0.52, 0.52);
      var targetRoll = clamp(Math.atan2(yRight - yLeft, 0.52), -0.36, 0.36);
      var blend = Math.min(1, dtSec * 8.5);
      explorerTopo.slopePitch += (targetPitch - explorerTopo.slopePitch) * blend;
      explorerTopo.slopeRoll += (targetRoll - explorerTopo.slopeRoll) * blend;
      explorerTopo.stepKneeLift = Math.max(0, explorerTopo.stepKneeLift - dtSec * 2.8);
      if (explorerJumpAnim.hopCooldown > 0) explorerJumpAnim.hopCooldown = Math.max(0, explorerJumpAnim.hopCooldown - dtSec);
      var surfInfo = classifyTopologySurface(wx, wz, fl, Math.max(Math.abs(targetPitch), Math.abs(targetRoll)));
      explorerTopo.surface = surfInfo.kind;
      explorerTopo.onPath = surfInfo.onPath;
      var fHere = resolveWalkerFloorY(wx, wz);
      var cHere = resolveCeilingHeight(wx, wz, fl, fHere);
      var eHere = detectDropEdge(wx, wz, fl, 0.22);
      explorerTopo.ceilingY = cHere.ceilingY;
      explorerTopo.clearanceM = cHere.clearanceM;
      explorerTopo.ceilingKind = cHere.kind;
      explorerTopo.nearEdge = eHere.nearEdge;
      explorerTopo.steepEdge = eHere.steepEdge;
      explorerTopo.dropM = eHere.dropM;
    }
    var creatureClimbY = 0;
    var creatureIsClimbing = false;
    var creatureVertInput = 0; // +1 hold Space/Up (fly high), -1 hold Shift/Down (descend)
    // Playful "Ride on Maya's Head" escort state (hitch a ride to discover insects, flowers & landmarks!)
    var mayaRide = {
      active: false,
      startX: 76.15,
      startZ: 10.65,
      destX: 84.5,
      destZ: 25.0,
      progress: 0,
      durationSec: 5.5,
      lookOffsetRad: 0,
      headingRad: 0,
      arrived: false
    };
    var mayaSummon = { active: false, arrived: false, headNodSec: 0 };
    var mayaIdleModes = ['downdog', 'sniff', 'wag', 'roll', 'bark', 'circle', 'scratch', 'updog', 'rest'];
    var mayaIdleIdx = 0;
    var mayaIdleTimer = 0;
    var mayaLastActivity = '';
    var motionState = {
      maya: { actionId: 'downdog', overrideId: '', overrideSec: 0, blend: 0, phase: 0, circleAnchorX: null, circleAnchorZ: null, circleBaseYaw: 0, circleAngle: 0, barkEventCount: 0, barkPulseTimer: 0 },
      kid: { actionId: 'look-around', overrideId: '', overrideSec: 0, idleIdx: 0, idleTimer: 0, blend: 0, phase: 0 },
      ant: { actionId: 'antenna-scan', overrideId: '', overrideSec: 0, idleIdx: 0, idleTimer: 0, blend: 0, phase: 0 },
      mirror: { active: false, species: 'all', poseObj: null, allPoses: null, blend: 0, frames: { explorer: null, dog: null, ant: null } },
      dance: { active: false, id: '', timeSec: 0, blend: 0 }
    };
    function getMotionLib() {
      return (typeof window !== 'undefined' && window.LoteMotion) ? window.LoteMotion : null;
    }
    function zeroYogaFrame(sp) {
      return {
        species: sp || 'explorer',
        bodyPitch: 0, bodyRoll: 0, pelvisY: 0, ubPitch: 0, headPitch: 0,
        laRot: 0, leRot: 0, raRot: 0, reRot: 0, llRot: 0, lkRot: 0, rlRot: 0, rkRot: 0,
        hipsYaw: 0, tailBoost: 0, spinYaw: 0, circleOffsetX: 0, circleOffsetZ: 0, bounceY: 0
      };
    }
    function refreshMirrorFrames() {
      var mLib = getMotionLib();
      if (!motionState.mirror.poseObj || !mLib) {
        motionState.mirror.frames.explorer = null;
        motionState.mirror.frames.dog = null;
        motionState.mirror.frames.ant = null;
        return;
      }
      var pObj = motionState.mirror.poseObj;
      var allP = motionState.mirror.allPoses;
      motionState.mirror.frames.explorer = mLib.retargetYogaToAnthropode(pObj, 'explorer', allP);
      motionState.mirror.frames.dog = mLib.retargetYogaToAnthropode(pObj, 'dog', allP);
      motionState.mirror.frames.ant = mLib.retargetYogaToAnthropode(pObj, 'ant', allP);
    }
    function isSpeciesMirrored(sp) {
      var ms = motionState.mirror.species || 'all';
      return ms === 'all' || ms === sp || (ms === 'maya' && sp === 'dog');
    }
    var thirdPersonMode = false;
    var explorerOutfit = 'bear-jacket';
    var playerBodyYaw = null;
    var droneCamY = null;
    var walkGroundYSmoothed = null;
    var showConstellations = false;
    var opticalZoom = 1.0;
    var opticsTargetLockId = '';
    var suppressedHudTargetId = '';
    var perchRestActive = false;
    var cutawayFloorMode = 'auto'; // 'auto' | 'roof' | 'loft' | 'main' | 'porao'
    var arenaConfinement = null;   // { x, z, radiusM, elevatedTop3d } when locked inside Mandala 3D Arena!
    var wallMandala3dAngle = 0;
    var wallMandala3dVel = 0.14;
    var wallMandala3dOverride = null;

    function computeActiveCutaway() {
      var off = { cut: [HOUSE_ORIGIN_X, HOUSE_ORIGIN_Z, 99.0, 0.0], shape: [1.0, 0.0, 0.0, 0.0], kind: 'none', hideLoftStairs: false };
      if (cameraMode !== 'isometric' || cutawayFloorMode === 'roof') return off;
      var tx = isoState.targetX, tz = isoState.targetZ;
      var effHalfH = isoState.orthoHalfH / Math.max(1.0, opticalZoom);
      var forced = cutawayFloorMode !== 'auto';

      // Candidate covered structures in Diorama mode: Casa A-Frame, Ateliê, Casinha, Domo 6m, and Domo das Telhas Antigas 5m!
      var hLoc = toHouseLocal(tx, tz);
      var dHouse = (Math.abs(hLoc.lx) < 10.5 && hLoc.lz > -12.5 && hLoc.lz < 11.5)
        ? Math.hypot(Math.max(0, Math.abs(hLoc.lx) - 3.5), Math.max(0, Math.abs(hLoc.lz) - 6.8))
        : Infinity;
      var dAtelie = Math.hypot(tx - 63.30, tz - 10.90);
      var dCasinha = Math.hypot(tx - 79.35, tz - 9.75);
      var dDome6 = Math.hypot(tx - 100.15, tz - 18.85);
      var dTileDome = Math.hypot(tx - 66.00, tz - 22.55);

      var bestKind = 'none', bestScore = Infinity;
      if (dHouse < 8.5 && (forced || effHalfH < 15.5) && dHouse < bestScore) { bestKind = 'house'; bestScore = dHouse; }
      if (dAtelie < 9.5 && (forced || effHalfH < 14.8) && (dAtelie - 1.0) < bestScore) { bestKind = 'atelie'; bestScore = dAtelie - 1.0; }
      if (dCasinha < 8.2 && (forced || effHalfH < 13.8) && (dCasinha - 0.8) < bestScore) { bestKind = 'casinha'; bestScore = dCasinha - 0.8; }
      if (dDome6 < 6.8 && (forced || effHalfH < 12.8) && (dDome6 - 0.6) < bestScore) { bestKind = 'dome6'; bestScore = dDome6 - 0.6; }
      if (dTileDome < 6.2 && (forced || effHalfH < 12.2) && (dTileDome - 0.6) < bestScore) { bestKind = 'tiledome'; bestScore = dTileDome - 0.6; }

      // If user explicitly clicked 2º / 1º / Porão while looking elsewhere, default to Casa A-Frame cutaway
      if (bestKind === 'none' && forced) bestKind = 'house';
      if (bestKind === 'none') return off;

      if (bestKind === 'house') {
        var hCutY = 9.35;
        if (cutawayFloorMode === 'porao') hCutY = 4.85;
        else if (cutawayFloorMode === 'main') hCutY = 7.10;
        else if (cutawayFloorMode === 'loft') hCutY = 9.35;
        else {
          hCutY = effHalfH >= 11.5 ? 9.35 : (effHalfH >= 6.2 ? 7.10 : 4.85);
        }
        var hCenter = fromHouseLocal(0, -0.40);
        return {
          cut: [hCenter.x, hCenter.z, hCutY, 1.0],
          shape: [HOUSE_COS, HOUSE_SIN, 4.60, 7.95],
          kind: 'house',
          // Remove 1st->2nd floor Tansu staircase & its 16 steel cables whenever 2nd floor is cut away!
          hideLoftStairs: hCutY < 8.0
        };
      }
      if (bestKind === 'atelie') {
        var aYaw = 0.475, aCos = Math.cos(aYaw), aSin = Math.sin(aYaw);
        var aY = computeTerrainElevation(63.75, 10.90);
        // Center shifted by lx = -0.70m to cover main workshop + NW stained-glass lutherie alcove!
        return {
          cut: [63.75 - 0.70 * aCos, 10.90 - 0.70 * aSin, aY + 2.58, 1.0],
          shape: [aCos, aSin, 6.05, 4.60],
          kind: 'atelie',
          hideLoftStairs: false
        };
      }
      if (bestKind === 'casinha') {
        var cZone = SCANNED_EXTERIOR_ZONES.casinha;
        var cYaw = cZone.yaw;
        var cY = computeTerrainElevation(cZone.center.x, cZone.center.z);
        return {
          cut: [cZone.center.x, cZone.center.z, cY + 1.96, 1.0],
          shape: [Math.cos(cYaw), Math.sin(cYaw), 4.55, 3.85],
          kind: 'casinha',
          hideLoftStairs: false
        };
      }
      if (bestKind === 'dome6') {
        var dmY = computeTerrainElevation(100.15, 18.85);
        return {
          cut: [100.15, 18.85, dmY + 1.48, 2.0],
          shape: [1.0, 0.0, 3.35, 3.35],
          kind: 'dome6',
          hideLoftStairs: false
        };
      }
      var tdY = computeTerrainElevation(66.00, 22.55);
      return {
        cut: [66.00, 22.55, tdY + 1.42, 2.0],
        shape: [1.0, 0.0, 2.95, 2.95],
        kind: 'tiledome',
        hideLoftStairs: false
      };
    }

    function computeMoonState(sun, dateStr) {
      var d = /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || '')) ? new Date(dateStr + 'T00:00:00Z') : new Date('2026-12-23T00:00:00Z');
      if (!Number.isFinite(d.getTime())) d = new Date('2026-12-23T00:00:00Z');
      var refNewMoonMs = Date.UTC(2000, 0, 6, 18, 14, 0);
      var synodicDays = 29.53058867;
      var ageDays = ((d.getTime() + ((sun && sun.hour) || 21) * 3600000) - refNewMoonMs) / 86400000;
      var phase = ((ageDays / synodicDays) % 1 + 1) % 1;
      var sd = (sun && sun.dir) || [0, -0.5, 0.86];
      var offsetAz = (phase - 0.5) * Math.PI * 1.4;
      var cA = Math.cos(offsetAz), sA = Math.sin(offsetAz);
      var mx = -(sd[0] * cA - sd[2] * sA);
      var mz = -(sd[0] * sA + sd[2] * cA);
      var my = Math.max(-0.8, Math.min(0.95, -sd[1] * 0.88 + 0.14));
      var mLen = Math.hypot(mx, my, mz) || 1;
      return {
        phase: phase,
        dir: [mx / mLen, my / mLen, mz / mLen],
        label: phase < 0.06 || phase > 0.94 ? 'Lua Nova'
          : phase < 0.22 ? 'Lua Crescente'
          : phase < 0.30 ? 'Quarto Crescente'
          : phase < 0.45 ? 'Gibosa Crescente'
          : phase < 0.55 ? 'Lua Cheia'
          : phase < 0.72 ? 'Gibosa Minguante'
          : phase < 0.80 ? 'Quarto Minguante'
          : 'Lua Minguante'
      };
    }

    var CONSTELLATIONS = [
      {
        id: 'crux', en: 'Southern Cross (Crux)', pt: 'Cruzeiro do Sul',
        tip: { en: 'Points straight to the South Celestial Pole — our Southern compass for centuries!', pt: 'Aponta direto para o Polo Sul Celeste — nossa bússola do hemisfério sul há séculos!' },
        stars: [[-0.22, 0.62, 0.75], [-0.24, 0.48, 0.84], [-0.30, 0.56, 0.77], [-0.15, 0.57, 0.80]],
        edges: [[0, 1], [2, 3]]
      },
      {
        id: 'orion', en: 'Orion (Three Marys)', pt: 'Órion (Três Marias)',
        tip: { en: 'The three glowing belt stars line up straight across the night sky!', pt: 'As três estrelas alinhadas do cinturão brilham bem alto no céu!' },
        stars: [[0.56, 0.58, 0.59], [0.66, 0.55, 0.51], [0.59, 0.49, 0.64], [0.62, 0.48, 0.62], [0.65, 0.47, 0.60], [0.57, 0.37, 0.73], [0.69, 0.36, 0.62]],
        edges: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 1], [5, 6]]
      },
      {
        id: 'scorpius', en: 'Scorpius', pt: 'Escorpião',
        tip: { en: 'Giant curved winter constellation with bright red star Antares at its heart!', pt: 'Constelação gigante do inverno com a estrela vermelha Antares bem no coração!' },
        stars: [[-0.64, 0.46, -0.61], [-0.57, 0.52, -0.64], [-0.50, 0.50, -0.71], [-0.46, 0.42, -0.78], [-0.52, 0.34, -0.78], [-0.62, 0.31, -0.72], [-0.68, 0.36, -0.64]],
        edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]]
      },
      {
        id: 'canis-major', en: 'Canis Major (Sirius)', pt: 'Cão Maior (Sirius)',
        tip: { en: 'Home to Sirius, the brightest star in Earth’s entire night sky!', pt: 'Lar de Sirius, a estrela mais brilhante de todo o céu noturno da Terra!' },
        stars: [[0.24, 0.60, 0.76], [0.16, 0.50, 0.85], [0.29, 0.44, 0.85], [0.35, 0.52, 0.78]],
        edges: [[0, 1], [0, 3], [3, 2], [1, 2]]
      }
    ];

    var worldConfig = {
      sunHour: 15.5,
      solarDate: '2026-12-21',
      growthYear: 2026,
      layerState: {},
      mobile: mobile, cull: true,
      loteManager: optLm,
      visiblePlants: null,
      visibleBiodiversity: null,
      plants: [],
      biodiversity: [],
      categoryMap: {},
      parsePlantPins: (optLm && optLm.parsePlantPins) || null,
      formatPlaqueLines: formatPlaqueLines,
      getGroupMeta: (optLm && optLm.getBiodiversityGroupMeta) || null,
      selectedPlantId: '',
      reducedMotion: false,
      timeSec: 0,
      heartbeatStartSec: -99,
      houseBlinds: { forest: 0, dome: 0, atelie: 0 },
      heartbeatToken: 0
    };

    var meshCache = null;
    var meshDirty = true;
    var projectedItems = [];
    var recognizedHudItems = [];
    var hoveredTarget = null;
    var closestTarget = null;
    var pointerLocal = null;
    var isRunning = false;
    var rafId = 0;
    var lastFrameMs = 0;
    var pressedKeys = {};
    var virtualMove = { forward: 0, strafe: 0, turn: 0 };
    var lastViewProj = null;
    var lastViewportCss = { w: 960, h: 560 };
    var moveMode = {
      active: false,
      phase: 'idle', // 'idle' | 'pick' | 'editing'
      target: null,
      previewTimer: 0
    };

    function normDeg(d) {
      var n = Math.round(Number(d) || 0) % 360;
      return n < 0 ? n + 360 : n;
    }

    function buildMovePayload(isFinal) {
      var mt = moveMode.target;
      if (!mt) return null;
      var rx = Math.round(mt.x * 10) / 10;
      var rz = Math.round(mt.z * 10) / 10;
      var rot = normDeg(mt.rotDeg);
      return {
        type: mt.type,
        id: mt.id,
        pinIndex: mt.pinIndex || 0,
        label: mt.label,
        x: rx,
        z: rz,
        dx: mt.type === 'structure' ? Math.round((rx - mt.baseX) * 100) / 100 : Math.round((rx - mt.origX) * 100) / 100,
        dz: mt.type === 'structure' ? Math.round((rz - mt.baseZ) * 100) / 100 : Math.round((rz - mt.origZ) * 100) / 100,
        rotDeg: rot,
        origX: mt.origX,
        origZ: mt.origZ,
        origRotDeg: mt.origRotDeg,
        isFinal: Boolean(isFinal)
      };
    }

    function emitMoveModeState() {
      sceneChanged = true;
      onMoveModeChange({
        active: moveMode.active,
        phase: moveMode.phase,
        target: buildMovePayload(false)
      });
    }

    function scheduleTransformPreview(immediate) {
      var payload = buildMovePayload(false);
      if (!payload) return;
      sceneChanged = true;
      if (moveMode.previewTimer) {
        clearTimeout(moveMode.previewTimer);
        moveMode.previewTimer = 0;
      }
      if (immediate) {
        onTransformPreview(payload);
      } else {
        moveMode.previewTimer = setTimeout(function () {
          moveMode.previewTimer = 0;
          var p = buildMovePayload(false);
          if (p) onTransformPreview(p);
        }, 85);
      }
    }

    function grabMoveTarget(tg) {
      if (!tg || !tg.type || !tg.id) return false;
      if (tg.type === 'structure' && tg.id === 'house-drainage') return false;
      var baseX = tg.type === 'structure' && Number.isFinite(Number(tg.origX)) ? Number(tg.origX) : Number(tg.x);
      var baseZ = tg.type === 'structure' && Number.isFinite(Number(tg.origZ)) ? Number(tg.origZ) : Number(tg.z);
      var curX = Number(tg.x), curZ = Number(tg.z);
      var curRot = normDeg(tg.rotDeg || 0);
      moveMode.active = true;
      moveMode.phase = 'editing';
      moveMode.target = {
        type: tg.type,
        id: tg.id,
        pinIndex: tg.pinIndex || 0,
        label: tg.label || tg.id,
        baseX: baseX,
        baseZ: baseZ,
        origX: curX,
        origZ: curZ,
        origRotDeg: curRot,
        x: curX,
        z: curZ,
        rotDeg: curRot
      };
      hudCanvas.style.cursor = 'crosshair';
      onStatusAnnounce('Movendo ' + moveMode.target.label + ' — clique/arraste ou use setas/WASD p/ mover, Q/E p/ girar, Enter/M p/ confirmar, Esc p/ cancelar');
      emitMoveModeState();
      return true;
    }

    function enterMoveMode(explicitTarget) {
      if (typeof document !== 'undefined' && document.body && document.body.classList.contains('is-game-mode')) return false;
      var pick = explicitTarget || hoveredTarget || closestTarget;
      closeLens();
      if (pick && grabMoveTarget(pick)) return true;
      moveMode.active = true;
      moveMode.phase = 'pick';
      moveMode.target = null;
      hudCanvas.style.cursor = 'crosshair';
      onStatusAnnounce('Modo Mover [M]: clique em qualquer árvore, flor, fruto ou construção 3D para mover ou girar (Esc p/ sair)');
      emitMoveModeState();
      return true;
    }

    function nudgeMoveTarget(dx, dz) {
      if (!moveMode.active || moveMode.phase !== 'editing' || !moveMode.target) return false;
      moveMode.target.x = clamp(Math.round((moveMode.target.x + dx) * 100) / 100, 2, 118);
      moveMode.target.z = clamp(Math.round((moveMode.target.z + dz) * 100) / 100, 0, 58);
      emitMoveModeState();
      scheduleTransformPreview(true);
      return true;
    }

    function rotateMoveTarget(deltaDeg) {
      if (!moveMode.active || moveMode.phase !== 'editing' || !moveMode.target) return false;
      moveMode.target.rotDeg = normDeg(moveMode.target.rotDeg + deltaDeg);
      emitMoveModeState();
      scheduleTransformPreview(true);
      return true;
    }

    function setMoveTargetRotation(absDeg) {
      if (!moveMode.active || moveMode.phase !== 'editing' || !moveMode.target) return false;
      moveMode.target.rotDeg = normDeg(absDeg);
      emitMoveModeState();
      scheduleTransformPreview(false);
      return true;
    }

    function resetMoveTarget() {
      if (!moveMode.active || moveMode.phase !== 'editing' || !moveMode.target) return false;
      if (moveMode.target.type === 'structure') {
        moveMode.target.x = moveMode.target.baseX;
        moveMode.target.z = moveMode.target.baseZ;
      }
      moveMode.target.rotDeg = 0;
      emitMoveModeState();
      scheduleTransformPreview(true);
      onStatusAnnounce('Rotação/posição resetada para ' + moveMode.target.label);
      return true;
    }

    function commitMoveMode() {
      if (!moveMode.active) return false;
      if (moveMode.previewTimer) { clearTimeout(moveMode.previewTimer); moveMode.previewTimer = 0; }
      var payload = buildMovePayload(true);
      moveMode.active = false;
      moveMode.phase = 'idle';
      moveMode.target = null;
      hudCanvas.style.cursor = cameraMode === 'walk' ? 'grab' : 'move';
      if (payload) {
        onTransformCommit(payload);
        onStatusAnnounce(payload.label + ' salvo em X ' + payload.x.toFixed(1) + 'm, Y ' + payload.z.toFixed(1) + 'm (' + payload.rotDeg + '°)');
      }
      emitMoveModeState();
      return Boolean(payload);
    }

    function cancelMoveMode() {
      if (!moveMode.active) return false;
      if (moveMode.previewTimer) { clearTimeout(moveMode.previewTimer); moveMode.previewTimer = 0; }
      var mt = moveMode.target;
      moveMode.active = false;
      moveMode.phase = 'idle';
      moveMode.target = null;
      hudCanvas.style.cursor = cameraMode === 'walk' ? 'grab' : 'move';
      if (mt) {
        onTransformPreview({
          type: mt.type,
          id: mt.id,
          pinIndex: mt.pinIndex || 0,
          label: mt.label,
          x: mt.origX,
          z: mt.origZ,
          dx: mt.type === 'structure' ? Math.round((mt.origX - mt.baseX) * 100) / 100 : 0,
          dz: mt.type === 'structure' ? Math.round((mt.origZ - mt.baseZ) * 100) / 100 : 0,
          rotDeg: mt.origRotDeg,
          isRevert: true
        });
        onStatusAnnounce('Movimento cancelado — ' + mt.label + ' restaurado');
      } else {
        onStatusAnnounce('Modo Mover encerrado');
      }
      emitMoveModeState();
      return true;
    }

    function raycastClientToGround(clientX, clientY, seedY) {
      if (!lastViewProj) return null;
      var rect = hudCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      var ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      var ndcY = 1 - ((clientY - rect.top) / rect.height) * 2;
      return unprojectScreenToGround(lastViewProj, ndcX, ndcY, seedY);
    }

    var resolution = mobile ? 1.2 : 2;
    var slowFrames = 0, fastFrames = 0, lastResizeMs = 0;
    var animationTime = 0, lastDrawMs = 0, sceneChanged = true;
    var lastCamera = null, lastPointer = null, lastBeat = 1, lastHover = null;
    function resizeCanvases() {
      var rect = glCanvas.parentElement ? glCanvas.parentElement.getBoundingClientRect() : { width: 960, height: 560 };
      var w = Math.max(320, Math.round(rect.width || 960));
      var h = Math.max(320, Math.round(rect.height || 560));
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      // Keep text and hit testing crisp even when the 3D pass is scaled down.
      var overview = mobile && cameraMode === 'isometric';
      var scale = Math.min(dpr, overview ? Math.min(1, resolution) : resolution, Math.sqrt((mobile ? 520000 : 3000000) / (w * h)));
      if (glCanvas.width !== Math.round(w * scale) || glCanvas.height !== Math.round(h * scale)) {
        glCanvas.width = Math.round(w * scale);
        glCanvas.height = Math.round(h * scale);
        sceneChanged = true;
      }
      if (hudCanvas.width !== Math.round(w * dpr) || hudCanvas.height !== Math.round(h * dpr)) {
        hudCanvas.width = Math.round(w * dpr);
        hudCanvas.height = Math.round(h * dpr);
        sceneChanged = true;
      }
      return { cssW: w, cssH: h, dpr: dpr };
    }

    function adaptResolution(ms, now) {
      if (!mobile || now - lastResizeMs < 1500 || ms > 250) return;
      slowFrames = ms > 44 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      fastFrames = ms < 37 ? fastFrames + 1 : 0;
      if (slowFrames >= 5 || fastFrames >= 105) {
        resolution = clamp(resolution + (slowFrames >= 5 ? -0.2 : 0.1), 0.8, 1.2);
        lastResizeMs = now;
        slowFrames = fastFrames = 0;
      }
    }

    var worker = null, workerFailed = false, building = false;
    var inspectedId = '', inspectUntil = 0, inspection = null;
    var focusedSpecimen = null;
    function isSpecimen(t) {
      return t && (t.grupo_id === 'flores' || t.grupo_id === 'frutos');
    }
    var sessionSeed = Math.random();
    // The lens changes the projection only. Walking resumes at the same
    // position and heading, and all other wildlife keeps its own clock.
    var seeking = false, lens = null;
    function notifyLens() {
      sceneChanged = true;
      hoveredTarget = null;
      onHoverTarget(null, null);
      onProximityDetail(null, null);
      if (options.onLoupeChange) options.onLoupeChange(seeking || !!lens,
        lens ? lens.target.label : '', lens ? lens.zoom : 1);
    }

    function closeLens() {
      if (!seeking && !lens) return;
      seeking = false;
      lens = null;
      inspectedId = '';
      inspection = closestTarget = null;
      notifyLens();
    }

    function lockLens(item) {
      seeking = false;
      inspectedId = '';
      lens = { target: item.target, time: animationTime,
        zoom: insectZoom(item.target.span, item.dist3d, hudCanvas.clientWidth / hudCanvas.clientHeight) };
      closestTarget = item.target;
      notifyLens();
    }

    function toggleLoupe() {
      if (cameraMode !== 'walk' || moveMode.active) return;
      if (lens || seeking) return closeLens();
      var item = projectedItems.find(function (p) {
        return p.target === closestTarget && p.target.grupo_id === 'insetos';
      });
      if (item) return lockLens(item);
      seeking = true;
      notifyLens();
    }

    function zoomLoupe(direction) {
      if (!lens) return;
      lens.zoom = clamp(Math.round(lens.zoom * (direction > 0 ? 1.25 : 0.8)), 2, 48);
      notifyLens();
    }

    // A photo pin can be several metres from its rendered branch. Stand on
    // the outward side of that branch, trying both sides of any intervening wall.
    function frameSpecimen(mesh, target) {
      var direction = target.approach === undefined ? Math.PI / 2 : target.approach;
      var y = sightHeight(target);
      for (var i = 0; i < 12; i++) {
        var angle = direction + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 6;
        var x = target.x + Math.cos(angle) * 0.9, z = target.z + Math.sin(angle) * 0.9;
        if (x < 4 || x > 116.8 || z < 2.5 || z > 57.6) continue;
        var surface = resolveWalkerSurface({ x: x, z: z, floorLevel: 0 });
        var eye = [x, surface.y + surface.eyeOffset, z];
        if (!clearSight(mesh.blockers, eye, target.x, y, target.z, mesh.sightGroups)) continue;
        walkState.x = x;
        walkState.z = z;
        walkState.floorLevel = 0;
        walkState.eyeOffset = surface.eyeOffset;
        walkState.yawRad = Math.atan2(target.x - x, z - target.z);
        walkState.pitchRad = Math.atan2(y - eye[1], 0.9);
        return;
      }
    }

    function acceptWorld(mesh) {
      // Preserve a route through selection, lighting and filter refreshes
      // when all its destinations still exist at the same positions.
      var previous = new Map();
      if (meshCache) {
        for (var old of meshCache.animals) previous.set(meshCache.pickTargets[old.target].id, old);
      }
      for (var a of mesh.animals) {
        if (a.mode === 'explorer') continue;
        var id = mesh.pickTargets[a.target].id;
        var prior = previous.get(id);
        if (prior && prior.duration === a.duration && prior.legs.length === a.legs.length) {
          a.leg = prior.leg;
          a.cycle = prior.cycle;
          a.visits = prior.visits;
          a.deposited = prior.deposited;
          a.elapsed = prior.elapsed;
          var source = prior.legs.findIndex(function (l) { return l.from === prior.pollen; });
          if (source >= 0) a.pollen = a.legs[source].from;
        } else if (!worldConfig.reducedMotion && id !== inspectedId) {
          wildlife.advance(a, (sessionSeed + a.seed) % 1 * a.duration);
        }
        // A shared observation link may open before the first mesh arrives.
        // Aim using the actual body height, including the ramp or pond level.
        if (id === inspectedId && animationTime < inspectUntil && cameraMode === 'walk') {
          wildlife.advance(a, 0);
          walkState.yawRad = Math.atan2(a.x - walkState.x, walkState.z - a.z);
          walkState.pitchRad = Math.atan2((a.y + (a.mode === 'dog' ? 0.42 : 0)) - resolveWalkerFloorY(walkState.x, walkState.z) - walkState.eyeOffset,
            Math.hypot(a.x - walkState.x, a.z - walkState.z));
        }
      }
      if (lens) {
        // A filter or new route can remove the subject from this sightline.
        var next = mesh.animals.find(function (a) { return mesh.pickTargets[a.target].id === lens.target.id; });
        if (next) wildlife.advance(next, 0);
        if (!next || Math.hypot(next.x - lens.target.x, next.y - lens.target.bodyY, next.z - lens.target.z) > 0.001 ||
            !clearSight(mesh.blockers, [walkState.x, resolveWalkerFloorY(walkState.x, walkState.z) + walkState.eyeOffset, walkState.z],
              next.x, next.y, next.z, mesh.sightGroups)) {
          closeLens();
        } else {
          lens.target = mesh.pickTargets[next.target];
          lens.target.x = next.x;
          lens.target.bodyY = next.y;
          lens.target.z = next.z;
        }
      }
      focusedSpecimen = inspectedId && cameraMode === 'walk' && mesh.pickTargets.find(function (t) {
        return t.id === inspectedId && isSpecimen(t);
      });
      if (focusedSpecimen) frameSpecimen(mesh, focusedSpecimen);
      meshCache = mesh;
      hoveredTarget = null;
      sceneChanged = true;
      if (gl) {
        gl.bindBuffer(gl.ARRAY_BUFFER, triBuf);
        gl.bufferData(gl.ARRAY_BUFFER, mesh.triangles, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
        gl.bufferData(gl.ARRAY_BUFFER, mesh.lines, gl.STATIC_DRAW);
      }
      mesh.triangles = mesh.lines = null;
    }

    function failWorker() {
      if (worker) worker.terminate();
      worker = null;
      workerFailed = meshDirty = true;
      building = false;
    }

    function requestWorld() {
      if (!meshDirty || building) return;
      meshDirty = false;
      // Keep at most one job outstanding. If sliders move during a build,
      // discard that reply and request only the most recent state.
      if (!workerFailed && window.Worker && optLm === window.LoteManager) {
        try {
          if (!worker) {
            worker = new Worker('/lote/mesh-worker.js?v=81');
            worker.onmessage = function (e) {
              building = false;
              if (!meshDirty && !contextLost) acceptWorld(e.data);
            };
            worker.onerror = worker.onmessageerror = failWorker;
          }
          var config = Object.assign({}, worldConfig);
          delete config.loteManager;
          delete config.parsePlantPins;
          delete config.formatPlaqueLines;
          delete config.getGroupMeta;
          worker.postMessage(config);
          building = true;
          return;
        } catch (_) { failWorker(); }
      }
      meshDirty = false;
      acceptWorld(buildParaisoWorldMeshes(worldConfig));
    }

    function isAnimalActiveAtHour(a, hour) {
      if (!a || a.mode === 'dog' || a.mode === 'web') return true;
      var hr = ((Number(hour) || 12) % 24 + 24) % 24;
      var nocturnal = a.kind === 'moth' || a.kind === 'toad';
      if (nocturnal) return hr >= 17.5 || hr < 6.5;
      var diurnal = a.kind === 'butterfly' || a.kind === 'bee' || a.kind === 'bird' || a.kind === 'damselfly' || a.kind === 'caterpillar';
      if (diurnal) return hr >= 5.8 && hr < 19.8;
      return true;
    }

    function matchesPlayerCreature(a, cid) {
      if (!a || !cid) return false;
      if (cid === 'explorer') return a.mode === 'explorer' && a.outfit === explorerOutfit;
      if (cid === 'maya') return a.mode === 'dog';
      if (cid === 'ant') {
        var tg = meshCache && meshCache.pickTargets && meshCache.pickTargets[a.target];
        return a.mode === 'ant' && (!tg || String(tg.id || '').indexOf('companion-ant') === 0);
      }
      if (cid === 'butterfly') return a.kind === 'butterfly';
      if (cid === 'bee') return a.kind === 'bee';
      if (cid === 'toucan') return a.kind === 'bird';
      if (cid === 'caterpillar') return a.mode === 'crawl';
      if (cid === 'toad') return a.kind === 'toad';
      return false;
    }

    var PLAYER_YAW_OFFSET = { caterpillar: Math.PI / 2, toad: Math.PI };

    function updateAnimals(dt) {
      inspection = focusedSpecimen && focusedSpecimen.id === inspectedId ? focusedSpecimen : null;
      var curHour = (meshCache && meshCache.sun && Number.isFinite(meshCache.sun.hour)) ? meshCache.sun.hour : worldConfig.sunHour;
      var activeCid = (thirdPersonMode && cameraMode === 'walk' && creatureProfile && !mayaRide.active) ? creatureProfile.id : null;
      var claimedPlayerMesh = false;
      for (var a of meshCache.animals) {
        if (!Number.isFinite(a.baseScale)) a.baseScale = a.scale || 1.0;
        var isPlayerAvatar = activeCid && !claimedPlayerMesh && matchesPlayerCreature(a, activeCid);
        a.isPlayerAvatar = Boolean(isPlayerAvatar);
        if (!isPlayerAvatar) {
          a.scale = a.baseScale;
        }
        if (a.mode === 'explorer') {
          a.hidden = !isPlayerAvatar;
          a.sleeping = false;
        } else {
          a.hidden = false;
          a.sleeping = isPlayerAvatar ? false : !isAnimalActiveAtHour(a, curHour);
        }
        var target = meshCache.pickTargets[a.target];
        var examining = lens ? target === lens.target : target.id === inspectedId && animationTime < inspectUntil;
        if (examining) inspection = target;
        if (a.mode === 'explorer' && !isPlayerAvatar) {
          a.hideForOptics = false;
          continue;
        }
        if (isPlayerAvatar) {
          claimedPlayerMesh = true;
          var mScale = clamp(Number(creatureProfile && creatureProfile.modelScale) || 1.0, 0.5, 16.0);
          a.scale = a.baseScale * mScale;
          var pGround = walkGroundYSmoothed !== null ? walkGroundYSmoothed : resolveWalkerFloorY(walkState.x, walkState.z);
          var pEyeOff = Math.max(0.02, Number(creatureProfile.eyeHeightM) || 0.25);
          a.x = walkState.x;
          a.z = walkState.z;
          a.y = pGround + creatureClimbY + creatureJumpY + (a.mode === 'bird' || a.mode === 'pollinator' ? (perchRestActive ? 0.04 : pEyeOff * 0.45) : 0);
          // Only turn player creature body when actively moving — dragging the mouse orbits around Maya freely!
          if (playerBodyYaw === null) {
            playerBodyYaw = walkState.yawRad;
          } else if (walking) {
            var pDiff = walkState.yawRad - playerBodyYaw;
            while (pDiff > Math.PI) pDiff -= Math.PI * 2;
            while (pDiff < -Math.PI) pDiff += Math.PI * 2;
            playerBodyYaw += pDiff * Math.min(1, dt * 8.5);
          }
          a.yaw = playerBodyYaw + (PLAYER_YAW_OFFSET[activeCid] || 0);
          a.effort = perchRestActive ? 0.06 : (walking ? (activeCid === 'caterpillar' ? 1.15 : (activeCid === 'toad' ? 1.0 : 0.72)) : (activeCid === 'butterfly' || activeCid === 'bee' || activeCid === 'toucan' ? 0.45 : 0.0));
          if (activeCid === 'caterpillar') {
            // Add lively caterpillar inching crawl wave even at slow speed!
            a.y += walking ? Math.abs(Math.sin(animationTime * 7.5)) * 0.012 : 0.008;
          } else if (activeCid === 'toad' && walking && creatureJumpY <= 0.01) {
            // Real synchronized 3D Toad hop arc when walking under steady drone camera!
            a.y += Math.abs(Math.sin(creatureWalkPhase * 7.5)) * 0.14;
          } else if (activeCid === 'butterfly' && !perchRestActive) {
            // Keep butterfly centered cleanly in upper-middle third of 3rd-person view!
            a.y += 0.28 + Math.sin(animationTime * 4.2) * 0.06;
          }
          // Hide player's own mesh when looking straight through binoculars in 1st-person Maya mode
          a.hideForOptics = Boolean(activeCid === 'maya' && !thirdPersonMode && opticalZoom > 1.05);
        } else if (a.mode === 'dog' && mayaSummon.active && !mayaRide.active) {
          var dxM = walkState.x - a.x, dzM = walkState.z - a.z;
          var dM = Math.hypot(dxM, dzM);
          var wantYaw = Math.atan2(dxM, -dzM);
          var diffYaw = wantYaw - (a.yaw || 0);
          while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
          while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
          a.yaw = (a.yaw || 0) + diffYaw * Math.min(1, dt * 8.0);
          if (mayaSummon.headNodSec > 0) mayaSummon.headNodSec = Math.max(0, mayaSummon.headNodSec - dt);
          if (dM > 1.85) {
            var stepM = Math.min(dM - 1.75, 4.8 * dt);
            var rawMx = a.x + (dxM / Math.max(0.001, dM)) * stepM;
            var rawMz = a.z + (dzM / Math.max(0.001, dM)) * stepM;
            var mCol = resolveAnthropodeCollisions(rawMx, rawMz, a.x, a.z, walkState.floorLevel || 0, {
              radius: 0.24,
              species: 'dog',
              pickTargets: meshCache ? meshCache.pickTargets : null,
              otherActors: [{ x: walkState.x, z: walkState.z, r: 0.36 }],
              allowDrop: true
            });
            a.x = mCol.x;
            a.z = mCol.z;
            a.y = resolveWalkerFloorY(a.x, a.z);
            a.effort = 1.0;
            a.activity = 'correndo até você!';
            mayaSummon.arrived = false;
          } else {
            a.y = resolveWalkerFloorY(a.x, a.z);
            a.effort = mayaSummon.headNodSec > 0 ? 0.55 : 0.18;
            a.activity = 'chegou e está abanando o rabo!';
            if (!mayaSummon.arrived) {
              mayaSummon.arrived = true;
              mayaSummon.headNodSec = 1.8;
            }
          }
          mayaLastActivity = a.activity;
        } else {
          var holdMayaOverride = a.mode === 'dog' && Boolean(motionState.maya.overrideId);
          wildlife.advance(a, (examining || a.sleeping || holdMayaOverride || motionState.dance.active || (motionState.mirror.active && isSpeciesMirrored('dog'))) ? 0 : dt);
          if (a.sleeping) {
            a.effort = 0;
            a.activity = 'em repouso';
          }
        }

        // === Unified Anthropode Motion, Idle Repertoire, Mirror Yoga & Dance ===
        var mLib = getMotionLib();
        var rm = Boolean(worldConfig.reducedMotion);
        var fadeRate = rm ? 1.0 : Math.min(1, dt * 4.5);
        a.motionCode = 0;
        a.motionBlend = 0;
        a.motionPhase = 0;
        a.yogaFrame = null;
        a.yogaBlend = 0;
        a.tailBoost = 0;

        if (a.mode === 'dog') {
          var mSt = motionState.maya;
          if (!rm && dt > 0) mSt.phase += dt;
          if (mSt.overrideSec > 0 && !rm) {
            mSt.overrideSec = Math.max(0, mSt.overrideSec - dt);
            if (mSt.overrideSec === 0) {
              mSt.overrideId = '';
              mSt.circleAnchorX = null;
              mSt.circleAnchorZ = null;
            }
          }
          var mDance = motionState.dance.active && !mayaRide.active;
          var mMirror = !mDance && motionState.mirror.active && isSpeciesMirrored('dog') && Boolean(motionState.mirror.frames.dog) && !mayaRide.active;
          var mIsIdle = !mDance && !mMirror && !mayaRide.active && (Boolean(mSt.overrideId) || (a.effort < 0.14 && !(mayaSummon.active && !mayaSummon.arrived)));
          var activeMayaAct = '';
          if (mSt.overrideId) {
            activeMayaAct = mSt.overrideId;
          } else if (mIsIdle) {
            if (!rm) {
              mayaIdleTimer += dt;
              if (mayaIdleTimer > 5.8) {
                mayaIdleTimer = 0;
                mayaIdleIdx = (mayaIdleIdx + 1) % mayaIdleModes.length;
              }
            }
            activeMayaAct = mayaIdleModes[mayaIdleIdx] || 'downdog';
          }
          if (activeMayaAct && !mDance && !mMirror) {
            mSt.actionId = activeMayaAct;
            mSt.blend += (1.0 - mSt.blend) * fadeRate;
            if (activeMayaAct === 'circle' && !rm) {
              if (mSt.circleAnchorX === null) {
                mSt.circleAnchorX = a.x;
                mSt.circleAnchorZ = a.z;
                mSt.circleBaseYaw = a.yaw || 0;
                mSt.circleAngle = 0;
              }
              mSt.circleAngle += dt * 5.2;
              var cR = isPlayerAvatar ? 0.28 : 0.44;
              var nextCx = mSt.circleAnchorX + Math.cos(mSt.circleAngle) * cR;
              var nextCz = mSt.circleAnchorZ + Math.sin(mSt.circleAngle) * cR;
              var cCol = resolveAnthropodeCollisions(nextCx, nextCz, a.x, a.z, walkState.floorLevel || 0, {
                radius: 0.24,
                species: 'dog',
                pickTargets: meshCache ? meshCache.pickTargets : null,
                otherActors: isPlayerAvatar ? [] : [{ x: walkState.x, z: walkState.z, r: 0.36 }],
                maxDropM: 0.38
              });
              a.x = cCol.x;
              a.z = cCol.z;
              a.y = isPlayerAvatar && walkGroundYSmoothed !== null ? walkGroundYSmoothed : resolveWalkerFloorY(a.x, a.z);
              a.yaw = -mSt.circleAngle + Math.PI * 0.5;
              if (!isPlayerAvatar) a.effort = 0.85;
            } else {
              mSt.circleAnchorX = null;
              mSt.circleAnchorZ = null;
            }
            if (activeMayaAct === 'wag') a.tailBoost = 1.15;
            else if (activeMayaAct === 'bark') a.tailBoost = 0.72;
            else if (activeMayaAct === 'circle') a.tailBoost = 0.95;
            a.motionCode = mLib ? mLib.getActionCode(activeMayaAct) : (
              activeMayaAct === 'roll' ? 1 : activeMayaAct === 'bark' ? 2 : activeMayaAct === 'wag' ? 3 :
              activeMayaAct === 'circle' ? 4 : activeMayaAct === 'scratch' ? 5 : activeMayaAct === 'sniff' ? 6 :
              activeMayaAct === 'rest' ? 7 : activeMayaAct === 'downdog' ? 8 : activeMayaAct === 'updog' ? 9 : 0
            );
            a.motionBlend = mSt.blend;
            a.motionPhase = mSt.phase;
            var mMeta = mLib && mLib.getActionMeta(activeMayaAct);
            a.activity = mMeta ? mMeta.activity.pt : (
              activeMayaAct === 'downdog' ? 'alongando (cachorro p/ baixo)' :
              activeMayaAct === 'updog' ? 'alongando (cachorro p/ cima)' :
              activeMayaAct === 'sniff' ? 'farejando bichinhos no chão' :
              activeMayaAct === 'roll' ? 'rolando alegre na grama!' :
              activeMayaAct === 'bark' ? 'latindo feliz: Au! Au!' :
              activeMayaAct === 'wag' ? 'abanando o rabo com vontade!' :
              activeMayaAct === 'circle' ? 'dando voltas em si mesma!' :
              activeMayaAct === 'scratch' ? 'se coçando contente!' :
              'descansando atenta'
            );
            mayaLastActivity = a.activity;
            if (!rm) sceneChanged = true;
          } else {
            mSt.circleAnchorX = null;
            mSt.circleAnchorZ = null;
            mSt.blend = rm ? 0 : Math.max(0, mSt.blend - dt * 5.0);
            if (mSt.blend > 0.01 && !mDance && !mMirror) {
              a.motionCode = mLib ? mLib.getActionCode(mSt.actionId) : 0;
              a.motionBlend = mSt.blend;
              a.motionPhase = mSt.phase;
            }
          }
          if (mDance && mLib) {
            var dDog = mLib.sampleDanceFrame(motionState.dance.id, motionState.dance.timeSec, 'dog', motionState.mirror.poseObj, motionState.mirror.allPoses);
            a.yogaFrame = dDog;
            a.yogaBlend = motionState.dance.blend;
            a.tailBoost = dDog.tailBoost || 1.0;
            a.y += dDog.bounceY || 0;
            if (dDog.spinYaw) a.yaw = (a.yaw || 0) + dDog.spinYaw;
            if (dDog.circleOffsetX || dDog.circleOffsetZ) {
              a.x += dDog.circleOffsetX;
              a.z += dDog.circleOffsetZ;
            }
            var dMeta = mLib.getDanceMeta(motionState.dance.id);
            a.activity = 'dançando ' + (dMeta ? dMeta.label.pt : 'no ritmo') + '!';
            mayaLastActivity = a.activity;
            if (!rm) sceneChanged = true;
          } else if (mMirror) {
            a.yogaFrame = motionState.mirror.frames.dog;
            a.yogaBlend = motionState.mirror.blend;
            a.tailBoost = Math.max(a.tailBoost, (a.yogaFrame.tailBoost || 0) * a.yogaBlend);
            a.activity = 'espelhando ' + ((motionState.mirror.poseObj && motionState.mirror.poseObj.name) || 'yoga') + '!';
            mayaLastActivity = a.activity;
          }
        } else if (a.mode === 'explorer' && isPlayerAvatar) {
          var kSt = motionState.kid;
          if (!rm && dt > 0) kSt.phase += dt;
          if (kSt.overrideSec > 0 && !rm) {
            kSt.overrideSec = Math.max(0, kSt.overrideSec - dt);
            if (kSt.overrideSec === 0) kSt.overrideId = '';
          }
          var kAir = creatureJumpY > 0.04;
          var kDance = motionState.dance.active && !walking && !kAir;
          var kMirror = !kDance && motionState.mirror.active && isSpeciesMirrored('explorer') && Boolean(motionState.mirror.frames.explorer) && !walking && !kAir;
          var kIdleOk = !kDance && !kMirror && !walking && !kAir;
          if (kIdleOk) {
            if (kSt.overrideId) {
              kSt.actionId = kSt.overrideId;
            } else if (!rm && mLib) {
              kSt.idleTimer += dt;
              if (kSt.idleTimer > 5.4) {
                kSt.idleTimer = 0;
                kSt.idleIdx = (kSt.idleIdx + 1) % mLib.KID_IDLE_CYCLE.length;
              }
              kSt.actionId = mLib.KID_IDLE_CYCLE[kSt.idleIdx];
            }
            kSt.blend += (1.0 - kSt.blend) * fadeRate;
            a.motionCode = mLib ? mLib.getActionCode(kSt.actionId) : 10;
            a.motionBlend = kSt.blend;
            a.motionPhase = kSt.phase;
            if (!rm) sceneChanged = true;
          } else {
            kSt.blend = rm ? 0 : Math.max(0, kSt.blend - dt * 7.5);
            if (kSt.blend > 0.01 && !kDance && !kMirror) {
              a.motionCode = mLib ? mLib.getActionCode(kSt.actionId) : 0;
              a.motionBlend = kSt.blend;
              a.motionPhase = kSt.phase;
            }
          }
          if (kDance && mLib) {
            var dKid = mLib.sampleDanceFrame(motionState.dance.id, motionState.dance.timeSec, 'explorer', motionState.mirror.poseObj, motionState.mirror.allPoses);
            a.yogaFrame = dKid;
            a.yogaBlend = motionState.dance.blend;
            a.y += dKid.bounceY || 0;
            if (dKid.spinYaw) a.yaw = (a.yaw || 0) + dKid.spinYaw;
            if (!rm) sceneChanged = true;
          } else if (kMirror) {
            a.yogaFrame = motionState.mirror.frames.explorer;
            a.yogaBlend = motionState.mirror.blend;
          }
        } else if (a.mode === 'ant') {
          var aSt = motionState.ant;
          var aDance = motionState.dance.active && !mayaRide.active;
          var aMirror = !aDance && motionState.mirror.active && isSpeciesMirrored('ant') && Boolean(motionState.mirror.frames.ant);
          var isHeroAnt = Boolean(isPlayerAvatar) || (String(target.id || '').indexOf('companion-ant') === 0);
          if (isHeroAnt) {
            if (!aDance && !aMirror && (Boolean(aSt.overrideId) || a.effort < 0.14)) {
              a.motionCode = mLib ? mLib.getActionCode(aSt.overrideId || aSt.actionId) : 18;
              a.motionBlend = aSt.blend;
              a.motionPhase = aSt.phase + (a.seed || 0) * 6.28;
              if (!rm) sceneChanged = true;
            }
            if (aDance && mLib) {
              var dAnt = mLib.sampleDanceFrame(motionState.dance.id, motionState.dance.timeSec, 'ant', motionState.mirror.poseObj, motionState.mirror.allPoses);
              a.yogaFrame = dAnt;
              a.yogaBlend = motionState.dance.blend;
              a.y += dAnt.bounceY || 0;
              if (dAnt.spinYaw) a.yaw = (a.yaw || 0) + dAnt.spinYaw;
              if (!rm) sceneChanged = true;
            } else if (aMirror) {
              a.yogaFrame = motionState.mirror.frames.ant;
              a.yogaBlend = motionState.mirror.blend;
            }
          }
        }
        // Move the real sculpted 3D Border Collie Maya along the active ride spline!
        if (a.mode === 'dog' && mayaRide.active) {
          var rTm = clamp(mayaRide.progress, 0, 1);
          var rSm = rTm * rTm * (3 - 2 * rTm);
          a.x = mayaRide.startX + (mayaRide.destX - mayaRide.startX) * rSm;
          a.z = mayaRide.startZ + (mayaRide.destZ - mayaRide.startZ) * rSm;
          a.y = computeTerrainElevation(a.x, a.z);
          a.yaw = mayaRide.headingRad + (mayaRide.arrived ? 0 : mayaRide.lookOffsetRad * 0.15);
          a.effort = mayaRide.arrived ? 0.0 : 0.78;
          a.hideForOptics = Boolean(!thirdPersonMode && opticalZoom > 1.05);
        } else if (!isPlayerAvatar) {
          a.hideForOptics = false;
        }
        target.bodyY = a.y;
        target.x = a.x;
        target.y = a.y + a.labelOffset;
        target.z = a.z;
        target.activity = a.activity;
        target.pollinations = a.visits;
      }
      // Advance global ant idle & dance/mirror crossfades once per frame
      var mLibTick = getMotionLib();
      var rmTick = Boolean(worldConfig.reducedMotion);
      if (motionState.ant.overrideSec > 0 && !rmTick) {
        motionState.ant.overrideSec = Math.max(0, motionState.ant.overrideSec - dt);
        if (motionState.ant.overrideSec === 0) motionState.ant.overrideId = '';
      }
      if (!rmTick && dt > 0) {
        motionState.ant.phase += dt;
        motionState.ant.idleTimer += dt;
        if (mLibTick && motionState.ant.idleTimer > 5.0) {
          motionState.ant.idleTimer = 0;
          motionState.ant.idleIdx = (motionState.ant.idleIdx + 1) % mLibTick.ANT_IDLE_CYCLE.length;
          motionState.ant.actionId = mLibTick.ANT_IDLE_CYCLE[motionState.ant.idleIdx];
        }
        motionState.ant.blend += (1.0 - motionState.ant.blend) * Math.min(1, dt * 4.0);
      }
      if (motionState.dance.active) {
        if (!rmTick && dt > 0) motionState.dance.timeSec += dt;
        motionState.dance.blend = rmTick ? 1.0 : Math.min(1.0, motionState.dance.blend + dt * 4.5);
      } else {
        motionState.dance.blend = rmTick ? 0.0 : Math.max(0.0, motionState.dance.blend - dt * 5.0);
      }
      if (motionState.mirror.active) {
        motionState.mirror.blend = rmTick ? 1.0 : Math.min(1.0, motionState.mirror.blend + dt * 4.2);
      } else {
        motionState.mirror.blend = rmTick ? 0.0 : Math.max(0.0, motionState.mirror.blend - dt * 5.0);
      }

      // Smooth Binoculars Bird/Fauna Target-Lock tracking: gently keeps locked fauna centered as you approach slowly!
      if (opticsTargetLockId && opticalZoom > 1.05 && meshCache && Array.isArray(meshCache.pickTargets)) {
        var lockTg = null;
        for (var lti = 0; lti < meshCache.pickTargets.length; lti++) {
          var candTg = meshCache.pickTargets[lti];
          if (candTg && candTg.id === opticsTargetLockId) { lockTg = candTg; break; }
        }
        if (lockTg && Number.isFinite(lockTg.x) && Number.isFinite(lockTg.z)) {
          if (cameraMode === 'walk') {
            var lDx = lockTg.x - walkState.x;
            var lDz = lockTg.z - walkState.z;
            var lHoriz = Math.hypot(lDx, lDz);
            if (lHoriz > 0.25) {
              var wantLockYaw = Math.atan2(lDx, -lDz);
              var dLockYaw = wantLockYaw - walkState.yawRad;
              while (dLockYaw > Math.PI) dLockYaw -= Math.PI * 2;
              while (dLockYaw < -Math.PI) dLockYaw += Math.PI * 2;
              var curGround = walkGroundYSmoothed !== null ? walkGroundYSmoothed : resolveWalkerFloorY(walkState.x, walkState.z);
              var curEyeH = curGround + (creatureEyeY || walkState.eyeOffset || 1.65) + creatureClimbY + creatureJumpY;
              var lockY = Number.isFinite(lockTg.bodyY) ? (lockTg.bodyY + 0.08) : (lockTg.y || curEyeH);
              var wantLockPitch = clamp(Math.atan2(lockY - curEyeH, lHoriz), -1.35, 1.35);
              var blendLock = Math.min(1, Math.max(0.08, dt * 6.5));
              walkState.yawRad += dLockYaw * blendLock;
              walkState.pitchRad += (wantLockPitch - walkState.pitchRad) * blendLock;
              sceneChanged = true;
            }
          } else if (cameraMode === 'isometric') {
            var bIso = Math.min(1, Math.max(0.08, dt * 5.0));
            isoState.targetX += (lockTg.x - isoState.targetX) * bIso;
            isoState.targetZ += (lockTg.z - isoState.targetZ) * bIso;
            sceneChanged = true;
          }
        }
      }
    }

    function pose(loc, a) {
      if (!a) {
        gl.uniform4f(loc.uOrigin, 0, 0, 0, 0);
        if (loc.uJump) gl.uniform4f(loc.uJump, 0, 0, 0, 0);
        if (loc.uTopo) gl.uniform4f(loc.uTopo, 0, 0, 0, 1);
        if (loc.uMotion) gl.uniform4f(loc.uMotion, 0, 0, 0, 0);
        if (loc.uYogaA) gl.uniform4f(loc.uYogaA, 0, 0, 0, 0);
        if (loc.uYogaB) gl.uniform4f(loc.uYogaB, 0, 0, 0, 0);
        if (loc.uYogaC) gl.uniform4f(loc.uYogaC, 0, 0, 0, 0);
        if (loc.uYogaD) gl.uniform4f(loc.uYogaD, 0, 0, 0, 0);
        return;
      }
      var type = a.mode === 'explorer' ? 6 : a.mode === 'dog' ? 5 : a.mode === 'ant' ? 8 : a.mode === 'crawl' ? 2 : a.mode === 'web' ? 3 : a.mode === 'walk' ? 4 : 1;
      var rate = a.mode === 'explorer' ? 9.5 : a.mode === 'bird' ? 16 : a.mode === 'dog' ? 13 : a.mode === 'ant' ? 14 : a.mode === 'crawl' ? 7.5 : a.kind === 'bee' ? 31 : 11;
      gl.uniform4f(loc.uOrigin, a.home.x, a.home.y, a.home.z, type);
      gl.uniform4f(loc.uPose, a.x, a.y, a.z, a.yaw);
      var clock = lens && meshCache.pickTargets[a.target] === lens.target ? lens.time : animationTime;
      gl.uniform4f(loc.uAction, a.effort, clock * rate + a.seed * 6.28, a.pollen ? 1 : 0, a.scale);
      if (loc.uMotion) {
        gl.uniform4f(loc.uMotion, Number(a.motionCode) || 0, Number(a.motionBlend) || 0, Number(a.motionPhase) || 0, 1.0);
      }
      var yf = a.yogaFrame;
      var yb = (yf && Number(a.yogaBlend)) || 0;
      if (loc.uYogaA) {
        gl.uniform4f(loc.uYogaA, yf ? yf.bodyPitch : 0, yf ? yf.bodyRoll : 0, yf ? yf.pelvisY : 0, yf ? yf.ubPitch : 0);
      }
      if (loc.uYogaB) {
        gl.uniform4f(loc.uYogaB, yf ? yf.headPitch : 0, yf ? yf.laRot : 0, yf ? yf.leRot : 0, yf ? yf.raRot : 0);
      }
      if (loc.uYogaC) {
        gl.uniform4f(loc.uYogaC, yf ? yf.reRot : 0, yf ? yf.llRot : 0, yf ? yf.lkRot : 0, yf ? yf.rlRot : 0);
      }
      if (loc.uYogaD) {
        gl.uniform4f(loc.uYogaD, yf ? yf.rkRot : 0, yb, yf ? yf.hipsYaw : 0, Number(a.tailBoost) || (yf ? yf.tailBoost : 0));
      }
      if (loc.uJump) {
        if (a.mode === 'explorer') {
          var sqNow = 0;
          if (explorerJumpAnim.windupSec > 0) {
            sqNow = -0.82 * Math.sin((1.0 - explorerJumpAnim.windupSec / 0.085) * Math.PI * 0.5);
          } else if (explorerJumpAnim.landPulse > 0.01) {
            sqNow = -0.92 * explorerJumpAnim.landPulse;
          } else if (explorerJumpAnim.stretchPulse > 0.01) {
            sqNow = 0.72 * explorerJumpAnim.stretchPulse;
          }
          gl.uniform4f(loc.uJump, creatureJumpY, creatureJumpVy, explorerJumpAnim.airBlend, sqNow);
        } else {
          gl.uniform4f(loc.uJump, 0, 0, 0, 0);
        }
      }
      if (loc.uTopo) {
        if (a.mode === 'explorer') {
          gl.uniform4f(loc.uTopo, explorerTopo.slopePitch, explorerTopo.slopeRoll, explorerTopo.stepKneeLift, explorerTopo.onPath);
        } else {
          gl.uniform4f(loc.uTopo, 0, 0, 0, 1);
        }
      }
    }

    var planes = new Float32Array(24);
    function setPlanes(m) {
      for (var i = 0; i < 6; i++) {
        var axis = i >> 1, sign = i % 2 ? -1 : 1;
        var j = i * 4;
        for (var k = 0; k < 4; k++) planes[j+k] = m[4*k+3] + sign * m[4*k+axis];
        var scale = 1 / Math.hypot(planes[j], planes[j+1], planes[j+2]);
        for (var p = 0; p < 4; p++) planes[j+p] *= scale;
      }
    }

    function inView(point, radius) {
      for (var j = 0; j < 24; j += 4) {
        if (planes[j]*point.x + planes[j+1]*point.y + planes[j+2]*point.z + planes[j+3] < -radius) return false;
      }
      return true;
    }

    function setThirdPersonMode(on) {
      thirdPersonMode = Boolean(on);
      sceneChanged = true;
      return thirdPersonMode;
    }

    function drawTriangles(matrix, hideLoftStairs) {
      setPlanes(matrix);
      pose(triLoc, null);
      var start = 0, end = 0;
      for (var batch of meshCache.batches) {
        if (batch.walkOnly && cameraMode !== 'walk') continue;
        if (batch.loftStairs && hideLoftStairs) continue;
        var mw = batch.mandalaWheel;
        if (mw) {
          if (!inView(batch, batch.r)) continue;
          if (end > start) gl.drawArrays(gl.TRIANGLES, start, end - start);
          var mAng = wallMandala3dOverride !== null ? wallMandala3dOverride : wallMandala3dAngle;
          gl.uniform4f(triLoc.uOrigin, mw.x, mw.y, mw.z, 7.0);
          gl.uniform4f(triLoc.uPose, 0, 0, 0, mAng);
          gl.uniform4f(triLoc.uAction, 0, 0, 0, 1.0);
          if (triLoc.uJump) gl.uniform4f(triLoc.uJump, mw.nx, 0, mw.nz, 0);
          gl.drawArrays(gl.TRIANGLES, batch.start, batch.end - batch.start);
          pose(triLoc, null);
          start = batch.end;
          end = batch.end;
          continue;
        }
        var actor = batch.animal;
        // Keep resting/sleeping organisms (e.g. daytime moths & toads) visible in place instead of vanishing beneath their labels!
        if (actor && (actor.hidden || actor.hideForOptics)) {
          if (end > start) gl.drawArrays(gl.TRIANGLES, start, end - start);
          start = batch.end;
          end = batch.end;
          continue;
        }
        if (!inView(actor || batch, batch.r)) continue;
        if (!actor && end === batch.start) {
          end = batch.end;
          continue;
        }
        if (end > start) gl.drawArrays(gl.TRIANGLES, start, end - start);
        start = batch.start;
        end = batch.end;
        if (actor) {
          pose(triLoc, actor);
          gl.drawArrays(gl.TRIANGLES, start, end - start);
          pose(triLoc, null);
          start = end;
        }
      }
      if (end > start) gl.drawArrays(gl.TRIANGLES, start, end - start);
    }

    function drawLines(hideLoftStairs) {
      pose(lineLoc, null);
      var skipL = hideLoftStairs && meshCache.loftStairsLine && meshCache.loftStairsLine[1] > meshCache.loftStairsLine[0]
        ? meshCache.loftStairsLine
        : null;
      function emitStaticLineSeg(seg0, seg1) {
        if (seg1 <= seg0) return;
        if (!skipL || seg1 <= skipL[0] || seg0 >= skipL[1]) {
          gl.drawArrays(gl.LINES, seg0, seg1 - seg0);
          return;
        }
        if (skipL[0] > seg0) gl.drawArrays(gl.LINES, seg0, skipL[0] - seg0);
        if (seg1 > skipL[1]) gl.drawArrays(gl.LINES, skipL[1], seg1 - skipL[1]);
      }
      var start = 0;
      for (var a of meshCache.animals) {
        if (a.line === a.lineEnd) continue;
        if (a.line > start) emitStaticLineSeg(start, a.line);
        if (!a.hidden && !a.hideForOptics) {
          pose(lineLoc, a);
          gl.drawArrays(gl.LINES, a.line, a.lineEnd - a.line);
          pose(lineLoc, null);
        }
        start = a.lineEnd;
      }
      if (start < meshCache.lineVertexCount) emitStaticLineSeg(start, meshCache.lineVertexCount);
    }

    function computeDomeBedSupportY(wx, wz) {
      // Smooth raised 40 cm circular garden bed ramp inside the Ø 6.0 m Geodesic Dome (100.15, 18.85)
      // Ramps linearly 0.0 -> 0.40 m across r = 1.44 -> 1.84 m so Ants walk right onto the kale & strawberries!
      var dx = wx - 100.15, dz = wz - 18.85;
      var dist = Math.hypot(dx, dz);
      if (dist < 1.44 || dist > 2.96) return 0;
      var ang = Math.atan2(dz, dx);
      if (ang < 0) ang += Math.PI * 2;
      var seg = (ang / (Math.PI * 2)) * 28;
      if (seg >= 12.8 && seg <= 15.2) return 0;
      if (dist < 1.84) return clamp((dist - 1.44) / 0.40, 0, 1) * 0.40;
      return 0.40;
    }

    function computeMicroSurfaceLiftY(wx, wz, fl) {
      if (creatureProfile && creatureProfile.canFly) return 0;
      var lift = 0;
      // 1) Bambu & Redes 3 Yoga Mats in exact rotated local space (mats sit +0.033 m above 2.68 m deck!)
      var bM = toBambooLocal(wx, wz);
      var bLx = bM.lx, bLz = bM.lz;
      if (Math.abs(bLz - (-1.55)) < 0.92) {
        var matCenters = [-1.05, 0.0, 1.05];
        for (var mi = 0; mi < 3; mi++) {
          var mdx = Math.abs(bLx - matCenters[mi]);
          var mdz = Math.abs(bLz - (-1.55));
          if (mdx < 0.35 && mdz < 0.90) {
            var edgeRamp = Math.min(clamp((0.35 - mdx) / 0.05, 0, 1), clamp((0.90 - mdz) / 0.05, 0, 1));
            lift = Math.max(lift, 0.033 * edgeRamp);
          }
        }
      }
      // 2) Bambu & Redes Horizontal Hammock Wooden Rim Frame (lx in [-2.13, 0.03], lz in [1.11, 3.59])
      if (bLx > -2.18 && bLx < 0.08 && bLz > 1.06 && bLz < 3.64) {
        var onRim = (Math.abs(bLx - (-2.04)) < 0.13 || Math.abs(bLx - (-0.06)) < 0.13 || Math.abs(bLz - 1.20) < 0.13 || Math.abs(bLz - 3.50) < 0.13);
        if (onRim) lift = Math.max(lift, 0.065);
      }
      // 3) Casa A-Frame 1st Floor NW Living Room Woven Rug (hl.lx in [-3.50, -0.85], hl.lz in [-6.28, -3.52] -> +0.015 m)
      if ((fl || 0) === 2) {
        var hlM = toHouseLocal(wx, wz);
        if (hlM.lx > -3.54 && hlM.lx < -0.82 && hlM.lz > -6.30 && hlM.lz < -3.50) {
          var rugRamp = Math.min(
            clamp((hlM.lx - (-3.54)) / 0.05, 0, 1),
            clamp((-0.82 - hlM.lx) / 0.05, 0, 1),
            clamp((hlM.lz - (-6.30)) / 0.05, 0, 1),
            clamp((-3.50 - hlM.lz) / 0.05, 0, 1)
          );
          lift = Math.max(lift, 0.015 * rugRamp);
        }
      }
      // 4) Geodesic Dome Terracotta-Brick Mandala Rings (+0.018 m above mortar bed)
      var dDm = Math.hypot(wx - 100.15, wz - 18.85);
      if (dDm <= 1.79) lift = Math.max(lift, 0.018);
      return lift;
    }

    function resolveWalkerFloorY(wx, wz) {
      var surf = resolveWalkerSurface({ x: wx, z: wz, floorLevel: walkState.floorLevel });
      walkState.eyeOffset = surf.eyeOffset;
      return surf.y + computeMicroSurfaceLiftY(wx, wz, walkState.floorLevel);
    }

    function applyWalkerMove(rawNextX, rawNextZ) {
      inspectedId = '';
      if (lens) closeLens();
      var clampedX = rawNextX, clampedZ = rawNextZ;
      if (arenaConfinement && Number.isFinite(arenaConfinement.x) && Number.isFinite(arenaConfinement.z)) {
        var cdx = clampedX - arenaConfinement.x;
        var cdz = clampedZ - arenaConfinement.z;
        var cDist = Math.hypot(cdx, cdz);
        var maxR = Math.max(0.8, Number(arenaConfinement.radiusM) || 2.85);
        if (cDist > maxR) {
          clampedX = arenaConfinement.x + (cdx / cDist) * maxR;
          clampedZ = arenaConfinement.z + (cdz / cDist) * maxR;
        }
      }
      var prevFl = walkState.floorLevel || 0;
      var moveState = Object.assign({}, walkState, { allowRimHop: Boolean(creatureProfile && creatureProfile.id === 'explorer' && creatureJumpY > 0.20) });
      var stepped = stepWalkerState(moveState, clampedX, clampedZ);
      var tx = stepped.x, tz = stepped.z;
      var actCid = (creatureProfile && creatureProfile.id) || 'ghost';
      var isFlyer = Boolean(creatureProfile && creatureProfile.canFly);
      if (!isFlyer) {
        var others = [];
        if (actCid !== 'maya' && meshCache && Array.isArray(meshCache.animals)) {
          for (var aiSep = 0; aiSep < meshCache.animals.length; aiSep++) {
            var dogA = meshCache.animals[aiSep];
            if (dogA && dogA.mode === 'dog' && !dogA.hidden && !mayaRide.active) {
              others.push({ x: dogA.x, z: dogA.z, r: 0.34 });
              break;
            }
          }
        }
        var colRes = resolveAnthropodeCollisions(tx, tz, walkState.x, walkState.z, stepped.floorLevel, {
          radius: actCid === 'ant' || actCid === 'caterpillar' ? 0.03 : (actCid === 'maya' ? 0.24 : 0.22),
          species: actCid,
          pickTargets: meshCache ? meshCache.pickTargets : null,
          otherActors: others,
          allowDrop: creatureJumpY > 0.05 || arenaConfinement !== null,
          canClimb: Boolean(creatureProfile && creatureProfile.canClimb),
          maxDropM: actCid === 'maya' ? 0.50 : 0.44
        });
        tx = colRes.x;
        tz = colRes.z;
        explorerTopo.nearEdge = explorerTopo.nearEdge || colRes.hitEdge;
      }
      walkState.x = tx;
      walkState.z = tz;
      walkState.floorLevel = stepped.floorLevel;
      walkState.eyeOffset = stepped.eyeOffset;
      if (stepped.floorLevel !== prevFl) {
        onFloorChange(stepped.floorLevel, stepped.floorLabel);
        if (stepped.announcedFloor) {
          onStatusAnnounce('Entrou em: ' + stepped.announcedFloor);
        }
      }
    }

    function computeViewProj(aspect) {
      if (cameraMode === 'walk') {
        if (mayaRide.active) {
          var rideT = clamp(mayaRide.progress, 0, 1);
          var rideSmooth = rideT * rideT * (3 - 2 * rideT);
          var rX = mayaRide.startX + (mayaRide.destX - mayaRide.startX) * rideSmooth;
          var rZ = mayaRide.startZ + (mayaRide.destZ - mayaRide.startZ) * rideSmooth;
          var rY = computeTerrainElevation(rX, rZ);
          var trotBob = (!worldConfig.reducedMotion && !mayaRide.arrived)
            ? Math.abs(Math.sin(animationTime * 11.5)) * 0.055
            : 0;
          var rYaw = mayaRide.headingRad + mayaRide.lookOffsetRad;
          var rPitch = clamp(walkState.pitchRad, -0.95, 1.10);
          var rCosP = Math.cos(rPitch);
          if (thirdPersonMode) {
            // 3rd-person composite shot: see Maya trotting WITH your butterfly/ant perched on her head!
            var tpFwdX = Math.sin(rYaw), tpFwdZ = -Math.cos(rYaw);
            var tpSideX = Math.cos(rYaw), tpSideZ = Math.sin(rYaw);
            var rEye3 = [
              rX - tpFwdX * 1.95 + tpSideX * 0.68,
              rY + 1.24 + trotBob * 0.5,
              rZ - tpFwdZ * 1.95 + tpSideZ * 0.68
            ];
            var rTarget3 = [rX + tpFwdX * 0.35, rY + 0.54 + trotBob, rZ + tpFwdZ * 0.35];
            var rProj3 = mat4Perspective(2 * Math.atan(WALK_TAN / Math.max(0.96, opticalZoom)), aspect, 0.10, 560.0);
            var rView3 = mat4LookAt(rEye3, rTarget3, [0, 1, 0]);
            return { viewProj: mat4Multiply(rProj3, rView3), eye: rEye3, target: rTarget3, fovTan: WALK_TAN / Math.max(0.96, opticalZoom), isPersp: true };
          }
          // 1st-person ride cleanly above & ahead of Maya's head/snout (extra forward clearance for binoculars!)
          var rideBinoc = opticalZoom > 1.05;
          var rideFwd = rideBinoc ? 0.88 : 0.42;
          var rideUp = rideBinoc ? 0.94 : 0.78;
          var rEye = [rX + Math.sin(rYaw) * rideFwd, rY + rideUp + trotBob, rZ - Math.cos(rYaw) * rideFwd];
          var rTarget = [
            rEye[0] + Math.sin(rYaw) * rCosP,
            rEye[1] + Math.sin(rPitch),
            rEye[2] - Math.cos(rYaw) * rCosP
          ];
          var rProj = mat4Perspective(2 * Math.atan(WALK_TAN / Math.max(0.96, opticalZoom)), aspect, 0.12, 560.0);
          var rView = mat4LookAt(rEye, rTarget, [0, 1, 0]);
          return { viewProj: mat4Multiply(rProj, rView), eye: rEye, target: rTarget, fovTan: WALK_TAN / Math.max(0.96, opticalZoom), isPersp: true };
        }
        var rawGroundY = resolveWalkerFloorY(walkState.x, walkState.z);
        if (walkGroundYSmoothed === null || Math.abs(rawGroundY - walkGroundYSmoothed) > 6.0) {
          walkGroundYSmoothed = rawGroundY;
        } else if (Math.abs(rawGroundY - walkGroundYSmoothed) > 0.004) {
          // Track UP steps/curbs tightly (0.58) so feet never sink inside curbs; smooth downward drops (0.28)!
          var stepBlend = rawGroundY > walkGroundYSmoothed ? 0.58 : 0.28;
          walkGroundYSmoothed += (rawGroundY - walkGroundYSmoothed) * stepBlend;
          sceneChanged = true;
        } else {
          walkGroundYSmoothed = rawGroundY;
        }
        var groundY = walkGroundYSmoothed;
        var activeEyeOffset = walkState.eyeOffset;
        var fovZoom = 1;
        var nearPlane = 0.25;
        if (creatureProfile) {
          var targetEye = Math.max(0.018, Number(creatureProfile.eyeHeightM) || walkState.eyeOffset);
          if (creatureEyeY === null) creatureEyeY = targetEye;
          else if (Math.abs(targetEye - creatureEyeY) > 0.002) {
            creatureEyeY += (targetEye - creatureEyeY) * 0.14;
            sceneChanged = true;
          } else {
            creatureEyeY = targetEye;
          }
          var bob = 0;
          if (!worldConfig.reducedMotion) {
            var bobAmp = Number(creatureProfile.bobAmp) || 0;
            var bobFreq = Number(creatureProfile.bobFreq) || 6.0;
            if (creatureProfile.hoverFloat) {
              bob = Math.sin(animationTime * bobFreq) * bobAmp;
              sceneChanged = true;
            } else if (walking) {
              bob = Math.abs(Math.sin(creatureWalkPhase * bobFreq)) * bobAmp;
            }
          }
          var bedFloor = creatureProfile.canClimb ? computeDomeBedSupportY(walkState.x, walkState.z) : 0;
          if (bedFloor > 0 && creatureClimbY < bedFloor) creatureClimbY = bedFloor;
          // In 3rd-person drone chase mode, keep the camera horizon steady while the creature visibly hops & crawls!
          var camBob = thirdPersonMode ? 0 : bob;
          var camJump = (thirdPersonMode && creatureProfile && !creatureProfile.canFly) ? (creatureJumpY * 0.18) : creatureJumpY;
          activeEyeOffset = Math.max(0.015, creatureEyeY + creatureClimbY + camJump + camBob);
          fovZoom = Number(creatureProfile.fovZoom) || 1;
          nearPlane = Math.max(0.012, Math.min(0.25, Number(creatureProfile.near) || 0.25));
        }
        var eye = [walkState.x, groundY + activeEyeOffset, walkState.z];
        var cosP = Math.cos(walkState.pitchRad);
        var dir = [
          Math.sin(walkState.yawRad) * cosP,
          Math.sin(walkState.pitchRad),
          -Math.cos(walkState.yawRad) * cosP
        ];
        // Clear Maya's head/snout when zoomed into binoculars in 1st-person
        if (!thirdPersonMode && creatureProfile && creatureProfile.id === 'maya' && opticalZoom > 1.05) {
          eye = [eye[0] + Math.sin(walkState.yawRad) * 0.68, eye[1] + 0.20, eye[2] - Math.cos(walkState.yawRad) * 0.68];
        }
        var target = [eye[0] + dir[0], eye[1] + dir[1], eye[2] + dir[2]];
        if (thirdPersonMode && arenaConfinement && arenaConfinement.elevatedTop3d && !lens) {
          // Elevated 3rd-Person Top-Down 3D Arena View: frames the ENTIRE 3D Mandala turntable + hopping 3D Sapo Cururu!
          var arCenterY = computeTerrainElevation(arenaConfinement.x, arenaConfinement.z) + 0.12;
          target = [arenaConfinement.x, arCenterY, arenaConfinement.z];
          var arPitch = clamp(walkState.pitchRad, -1.25, -0.38);
          var arDist = 5.45;
          var arHoriz = Math.cos(arPitch) * arDist;
          var arUp = -Math.sin(arPitch) * arDist;
          var arEyeX = arenaConfinement.x - Math.sin(walkState.yawRad) * arHoriz;
          var arEyeZ = arenaConfinement.z + Math.cos(walkState.yawRad) * arHoriz;
          var arGround = computeTerrainElevation(arEyeX, arEyeZ);
          eye = [arEyeX, Math.max(arGround + 1.2, arCenterY + arUp), arEyeZ];
          nearPlane = 0.08;
        } else if (thirdPersonMode && !lens && opticalZoom <= 1.05) {
          var cid = (creatureProfile && creatureProfile.id) || 'ghost';
          var chaseBack = cid === 'ant' ? 0.34
            : cid === 'caterpillar' ? 0.40
            : cid === 'toad' ? 0.92
            : cid === 'bee' ? 0.95
            : cid === 'butterfly' ? 1.35
            : cid === 'maya' ? 2.15
            : cid === 'explorer' ? 2.35
            : cid === 'toucan' ? 2.95
            : 2.35;
          var chaseUp = cid === 'ant' ? 0.14
            : cid === 'caterpillar' ? 0.18
            : cid === 'toad' ? 0.46
            : cid === 'bee' ? 0.34
            : cid === 'butterfly' ? 0.16
            : cid === 'maya' ? 0.78
            : cid === 'explorer' ? 0.56
            : cid === 'toucan' ? 0.92
            : 0.75;
          var minClearance = cid === 'ant' ? 0.08
            : cid === 'caterpillar' ? 0.10
            : cid === 'toad' ? 0.24
            : 0.32;
          var scaleChase = Math.pow(clamp(Number(creatureProfile && creatureProfile.modelScale) || 1.0, 0.6, 16.0), 0.52);
          chaseBack *= scaleChase;
          chaseUp *= scaleChase;
          // Smooth drone altitude anchor so Toad hops cleanly inside frame without bouncing the horizon!
          var wantDroneBaseY = groundY + (cid === 'butterfly' ? 0.26 : 0) + (creatureProfile && creatureProfile.canFly ? creatureJumpY : creatureClimbY + creatureJumpY * 0.16);
          if (droneCamY === null || Math.abs(wantDroneBaseY - droneCamY) > 6.0) droneCamY = wantDroneBaseY;
          else droneCamY += (wantDroneBaseY - droneCamY) * (cid === 'toad' ? 0.14 : 0.28);
          var tBaseY = (cid === 'toad') ? (droneCamY + 0.08) : (eye[1] + (cid === 'butterfly' ? 0.26 : 0));
          // Lift/lower gaze target freely so flyers (Butterfly, Bee, Toucan, Spirit) can look straight down (~-80°) and straight up (~+80°)!
          var isFlyerCam = Boolean(creatureProfile && creatureProfile.canFly);
          var pitchNow = clamp(walkState.pitchRad, isFlyerCam ? -1.42 : -1.15, 1.42);
          var sinP = Math.sin(pitchNow);
          var lookVert = isFlyerCam
            ? sinP * (chaseBack * 1.45 + 0.55)
            : (sinP > 0 ? sinP * (chaseBack * 1.15 + 0.25) : sinP * 0.55);
          target = [eye[0], tBaseY + lookVert, eye[2]];
          var eyeX = target[0] - Math.sin(walkState.yawRad) * chaseBack;
          var eyeZ = target[2] + Math.cos(walkState.yawRad) * chaseBack;
          var camGroundY = Math.max(resolveWalkerFloorY(eyeX, eyeZ), computeTerrainElevation(eyeX, eyeZ));
          var rawEyeY = (cid === 'toad' ? droneCamY : tBaseY) + chaseUp - sinP * chaseBack * (isFlyerCam ? 0.72 : 0.38);
          // Strict underground-prevention clamp sampled directly BELOW the camera position (never below the terrain slope!)
          var safeEyeY = Math.max(camGroundY + minClearance, rawEyeY);
          eye = [eyeX, safeEyeY, eyeZ];
          nearPlane = Math.max(0.025, Math.min(nearPlane, cid === 'ant' || cid === 'caterpillar' ? 0.025 : 0.08));
        }
        if (lens) {
          target = [lens.target.x, lens.target.bodyY, lens.target.z];
          // Looking vertically down needs a nonzero horizontal camera axis.
          if (target[0] === eye[0] && target[2] === eye[2]) target[2] -= 0.00001;
        }
        var activeZoom = lens ? lens.zoom : (fovZoom * opticalZoom);
        var activeFovTan = WALK_TAN / Math.max(0.5, activeZoom);
        var projP = mat4Perspective(2 * Math.atan(activeFovTan), aspect, nearPlane, 560.0);
        var viewP = mat4LookAt(eye, target, [0, 1, 0]);
        return { viewProj: mat4Multiply(projP, viewP), eye: eye, target: target, fovTan: activeFovTan, isPersp: true };
      }

      // Orthographic Isometric Diorama Camera (isomap.app style)
      var dist = 95.0;
      var tY = computeTerrainElevation(isoState.targetX, isoState.targetZ);
      var cosEl = Math.cos(isoState.pitchRad);
      var eyeIso = [
        isoState.targetX - Math.sin(isoState.yawRad) * cosEl * dist,
        tY + Math.sin(isoState.pitchRad) * dist,
        isoState.targetZ + Math.cos(isoState.yawRad) * cosEl * dist
      ];
      var halfH = isoState.orthoHalfH / Math.max(1.0, opticalZoom);
      var halfW = halfH * aspect;
      var projO = mat4Ortho(-halfW, halfW, -halfH, halfH, -380.0, 520.0);
      var isoTarget = [isoState.targetX, tY + 1.0, isoState.targetZ];
      var viewO = mat4LookAt(eyeIso, isoTarget, [0, 1, 0]);
      return { viewProj: mat4Multiply(projO, viewO), eye: eyeIso, target: isoTarget, fovTan: WALK_TAN, isPersp: false };
    }

    var walking = false;
    function updateCameraMovement(dtSec) {
      if (cameraMode === 'isometric') {
        var isoFwd = (pressedKeys.KeyW || pressedKeys.ArrowUp ? 1 : 0) - (pressedKeys.KeyS || pressedKeys.ArrowDown ? 1 : 0) + virtualMove.forward;
        var isoStr = (pressedKeys.KeyD || pressedKeys.ArrowRight ? 1 : 0) - (pressedKeys.KeyA || pressedKeys.ArrowLeft ? 1 : 0) + virtualMove.strafe;
        // Also advance jump physics even when stationary in Diorama mode (no WASD pressed)!
        if (virtualMove.turn !== 0) {
          isoState.yawRad += virtualMove.turn * 1.45 * dtSec;
          hoveredTarget = null;
          sceneChanged = true;
          onSceneMotion();
        }
        if (creatureJumpY > 0 || creatureJumpVy !== 0) {
          var isoGravIdle = (creatureProfile && Number(creatureProfile.gravity)) || 11.5;
          creatureJumpVy -= isoGravIdle * dtSec;
          creatureJumpY += creatureJumpVy * dtSec;
          if (creatureJumpY <= 0) {
            creatureJumpY = 0;
            creatureJumpVy = 0;
          }
          sceneChanged = true;
        }
        if (isoFwd === 0 && isoStr === 0) return;
        hoveredTarget = null;
        sceneChanged = true;
        onSceneMotion();
        var isoMag = Math.max(1, Math.hypot(isoFwd, isoStr));
        isoFwd /= isoMag;
        isoStr /= isoMag;
        var isoSpeed = isoState.orthoHalfH * ((pressedKeys.ShiftLeft || pressedKeys.ShiftRight) ? 2.35 : 1.38);
        var cosIso = Math.cos(isoState.yawRad), sinIso = Math.sin(isoState.yawRad);
        var dIsoX = (sinIso * isoFwd + cosIso * isoStr) * isoSpeed * dtSec;
        var dIsoZ = (-cosIso * isoFwd + sinIso * isoStr) * isoSpeed * dtSec;
        isoState.targetX = clamp(isoState.targetX + dIsoX, 2, 118);
        isoState.targetZ = clamp(isoState.targetZ + dIsoZ, 0, 58);
        // Also advance jump physics cleanly in Diorama/isometric mode (e.g. Mandala 3D Arena!)
        if (creatureJumpY > 0 || creatureJumpVy !== 0) {
          var isoGrav = (creatureProfile && Number(creatureProfile.gravity)) || 11.5;
          creatureJumpVy -= isoGrav * dtSec;
          creatureJumpY += creatureJumpVy * dtSec;
          if (creatureJumpY <= 0) {
            creatureJumpY = 0;
            creatureJumpVy = 0;
          }
          sceneChanged = true;
        }
        return;
      }

      if (cameraMode !== 'walk') return;
      if (mayaRide.active) {
        var peekTurn = (pressedKeys.ArrowRight ? 1 : 0) - (pressedKeys.ArrowLeft ? 1 : 0) + virtualMove.turn;
        if (peekTurn !== 0) {
          mayaRide.lookOffsetRad = clamp(mayaRide.lookOffsetRad + peekTurn * 1.4 * dtSec, -1.2, 1.2);
          sceneChanged = true;
        }
        if (!mayaRide.arrived) {
          mayaRide.progress = Math.min(1, mayaRide.progress + dtSec / Math.max(1.5, mayaRide.durationSec));
          var rt = mayaRide.progress * mayaRide.progress * (3 - 2 * mayaRide.progress);
          walkState.x = mayaRide.startX + (mayaRide.destX - mayaRide.startX) * rt;
          walkState.z = mayaRide.startZ + (mayaRide.destZ - mayaRide.startZ) * rt;
          walkState.yawRad = mayaRide.headingRad + mayaRide.lookOffsetRad;
          sceneChanged = true;
          if (mayaRide.progress >= 1) {
            mayaRide.arrived = true;
          }
        }
        return;
      }
      var fwd = (pressedKeys.KeyW || pressedKeys.ArrowUp ? 1 : 0) - (pressedKeys.KeyS || pressedKeys.ArrowDown ? 1 : 0) + virtualMove.forward;
      var str = (pressedKeys.KeyD ? 1 : 0) - (pressedKeys.KeyA ? 1 : 0) + virtualMove.strafe;
      var turn = (pressedKeys.ArrowRight ? 1 : 0) - (pressedKeys.ArrowLeft ? 1 : 0) + virtualMove.turn;
      var moving = !!(turn || fwd || str);
      if (walking !== moving) sceneChanged = true;
      if (moving && (!walking || hoveredTarget)) {
        hoveredTarget = null;
        onSceneMotion();
      }
      if (moving) {
        if (lens) closeLens();
        inspectedId = '';
      }
      walking = moving;
      var turnRate = (creatureProfile && Number(creatureProfile.turnSpeed)) || 1.65;
      walkState.yawRad += turn * turnRate * dtSec;
      if (moving && creatureProfile) {
        creatureWalkPhase += dtSec;
        sceneChanged = true;
      }

      // Flight / Jump / Descend physics for Paradise Explorer creatures
      var holdingSpace = Boolean(pressedKeys.Space || creatureVertInput > 0);
      var holdingShift = Boolean(pressedKeys.ShiftLeft || pressedKeys.ShiftRight || creatureVertInput < 0);
      if (perchRestActive && (moving || holdingSpace || holdingShift)) {
        perchRestActive = false;
      }
      // Update fluid 5-phase humanoid jump animation state (windup crouch -> takeoff stretch -> apex tuck -> landing squash)
      if (explorerJumpAnim.windupSec > 0) {
        explorerJumpAnim.windupSec = Math.max(0, explorerJumpAnim.windupSec - dtSec);
        sceneChanged = true;
        if (explorerJumpAnim.windupSec <= 0 && explorerJumpAnim.windupVy > 0) {
          creatureJumpVy = explorerJumpAnim.windupVy;
          explorerJumpAnim.windupVy = 0;
          explorerJumpAnim.stretchPulse = 1.0;
        }
      }
      if (explorerJumpAnim.stretchPulse > 0) {
        explorerJumpAnim.stretchPulse = Math.max(0, explorerJumpAnim.stretchPulse - dtSec * 3.8);
        sceneChanged = true;
      }
      if (explorerJumpAnim.landPulse > 0) {
        explorerJumpAnim.landPulse = Math.max(0, explorerJumpAnim.landPulse - dtSec * 3.4);
        sceneChanged = true;
      }
      var targetAir = (creatureJumpY > 0.02 || creatureJumpVy > 0.25) ? 1.0 : 0.0;
      explorerJumpAnim.airBlend += (targetAir - explorerJumpAnim.airBlend) * Math.min(1, dtSec * 14.0);
      if (Math.abs(targetAir - explorerJumpAnim.airBlend) > 0.01) sceneChanged = true;
      updateExplorerTopology(dtSec);

      if (creatureProfile && creatureProfile.canFly) {
        // Creative flight: Space rises high smoothly, Shift descends smoothly, releasing hovers serenely!
        if (holdingSpace && !holdingShift) {
          creatureJumpY = Math.min(14.0, creatureJumpY + 4.2 * dtSec);
          creatureJumpVy = 0;
          sceneChanged = true;
        } else if (holdingShift && !holdingSpace) {
          // Allow Toucan, Butterfly, Bee & Spirit to descend smoothly all the way down to terrain level even near/under house floor height!
          var terrainHere = computeTerrainElevation(walkState.x, walkState.z);
          var minFlyOffset = (walkState.floorLevel === 0) ? Math.min(0, terrainHere - resolveWalkerFloorY(walkState.x, walkState.z)) : -4.5;
          creatureJumpY = Math.max(minFlyOffset, creatureJumpY - 4.4 * dtSec);
          if (creatureJumpY < -0.25 && walkState.floorLevel > 0) {
            walkState.floorLevel = Math.max(0, walkState.floorLevel - 1);
            creatureJumpY = 0;
          }
          creatureJumpVy = 0;
          sceneChanged = true;
        } else if (creatureJumpVy !== 0) {
          creatureJumpY = Math.max(0, Math.min(14.0, creatureJumpY + creatureJumpVy * dtSec));
          creatureJumpVy *= Math.pow(0.05, dtSec);
          if (Math.abs(creatureJumpVy) < 0.05) creatureJumpVy = 0;
          sceneChanged = true;
        }
      } else if (creatureProfile && (creatureJumpY > 0 || creatureJumpVy !== 0)) {
        var grav = Number(creatureProfile.gravity) || 11.5;
        creatureJumpVy -= grav * dtSec;
        creatureJumpY += creatureJumpVy * dtSec;
        if (creatureJumpY <= 0) {
          var hitImpact = Math.min(1.0, Math.abs(creatureJumpVy) / 5.5);
          creatureJumpY = 0;
          creatureJumpVy = 0;
          if (creatureProfile.id === 'explorer' && hitImpact > 0.15) {
            explorerJumpAnim.landPulse = Math.max(0.55, hitImpact);
            explorerJumpAnim.stretchPulse = 0;
          }
        }
        sceneChanged = true;
      }

      // Overhead ceiling collision clamp for ALL anthropodes (jumps & creative flight!)
      var ceilGroundY = resolveWalkerFloorY(walkState.x, walkState.z);
      var ceilInfo = resolveCeilingHeight(walkState.x, walkState.z, walkState.floorLevel || 0, ceilGroundY);
      var cCid = (creatureProfile && creatureProfile.id) || 'ghost';
      var mScCeil = clamp(Number(creatureProfile && creatureProfile.modelScale) || 1.0, 0.5, 16.0);
      var actorH = (cCid === 'explorer' ? 0.94 : (cCid === 'maya' ? 0.65 : (cCid === 'ant' ? 0.05 : Math.max(0.20, Number(creatureEyeY) || 1.65)))) * mScCeil;
      var maxHeadJump = Number.isFinite(ceilInfo.ceilingY) ? Math.max(0, ceilInfo.ceilingY - ceilGroundY - actorH - 0.06) : Infinity;
      explorerTopo.ceilingY = ceilInfo.ceilingY;
      explorerTopo.clearanceM = ceilInfo.clearanceM;
      explorerTopo.ceilingKind = ceilInfo.kind;
      explorerTopo.ceilingBlocked = false;
      if (Number.isFinite(maxHeadJump) && creatureJumpY > maxHeadJump) {
        creatureJumpY = maxHeadJump;
        if (creatureJumpVy > 0) creatureJumpVy = 0;
        explorerTopo.ceilingBlocked = true;
        sceneChanged = true;
      }

      // Climbing insect wall-scaling (Ant & Caterpillar): NEVER levitate in mid-air when looking up!
      // Only climb physically when standing on/against a solid wall or the raised Dome garden bed rim.
      var bedSupport = (creatureProfile && creatureProfile.canClimb) ? computeDomeBedSupportY(walkState.x, walkState.z) : 0;
      var dDomeWall = Math.hypot(walkState.x - 100.15, walkState.z - 18.85);
      var nearDomeRim = (Math.abs(dDomeWall - 1.78) < 0.24 || Math.abs(dDomeWall - 2.94) < 0.24);
      var groundFloor = bedSupport;
      if (creatureProfile && creatureProfile.canClimb) {
        if (bedSupport > 0 && creatureClimbY < bedSupport) {
          creatureClimbY = Math.min(bedSupport, creatureClimbY + 2.4 * dtSec);
          creatureIsClimbing = true;
          sceneChanged = true;
        }
        if (holdingShift && creatureClimbY > groundFloor) {
          creatureClimbY = Math.max(groundFloor, creatureClimbY - 1.8 * dtSec);
          creatureIsClimbing = creatureClimbY > groundFloor + 0.03;
          sceneChanged = true;
        } else if (nearDomeRim && fwd > 0 && walkState.pitchRad > 0.28) {
          creatureClimbY = Math.min(1.65, creatureClimbY + ((Number(creatureProfile.speed) || 0.4) * 2.1 + 0.35) * dtSec);
          creatureIsClimbing = creatureClimbY > groundFloor + 0.03;
          sceneChanged = true;
        } else if (!nearDomeRim && creatureClimbY > groundFloor) {
          creatureClimbY = Math.max(groundFloor, creatureClimbY - 2.4 * dtSec);
          creatureIsClimbing = creatureClimbY > groundFloor + 0.03;
          sceneChanged = true;
        }
      } else if (creatureClimbY > 0) {
        creatureClimbY = Math.max(0, creatureClimbY - 4.5 * dtSec);
        creatureIsClimbing = false;
        sceneChanged = true;
      }

      if (!fwd && !str) return;
      var magnitude = Math.max(1, Math.hypot(fwd, str));
      fwd /= magnitude;
      str /= magnitude;
      var isSprint = Boolean(holdingShift && !(creatureProfile && (creatureProfile.canFly || creatureProfile.canClimb)));
      var baseSpeed = (creatureProfile && Number(creatureProfile.speed)) || 5.8;
      var sprintSpeed = (creatureProfile && Number(creatureProfile.sprintSpeed)) || (baseSpeed * 1.9);
      var speed = isSprint ? sprintSpeed : baseSpeed;
      if (creatureProfile && creatureProfile.id === 'explorer') {
        if (explorerTopo.onPath) speed *= 1.08;
        else if (explorerTopo.slopePitch > 0.14) speed *= 0.84;
      }
      var sinY = Math.sin(walkState.yawRad), cosY = Math.cos(walkState.yawRad);
      var prevWx = walkState.x, prevWz = walkState.z;
      var dx = (sinY * fwd + cosY * str) * speed * dtSec;
      var dz = (-cosY * fwd + sinY * str) * speed * dtSec;

      if (creatureProfile && creatureProfile.id === 'explorer' && (walkState.floorLevel || 0) === 0 && creatureJumpY <= 0.04) {
        var curSurfY = resolveWalkerFloorY(prevWx, prevWz);
        var nextSurfY = resolveWalkerFloorY(prevWx + dx, prevWz + dz);
        var stepDelta = nextSurfY - curSurfY;
        explorerTopo.lastStepDelta = stepDelta;
        if (stepDelta > 0.44 && Math.hypot(dx, dz) > 1e-4) {
          var tryX = resolveWalkerFloorY(prevWx + dx, prevWz) - curSurfY;
          var tryZ = resolveWalkerFloorY(prevWx, prevWz + dz) - curSurfY;
          if (tryX <= 0.44) dz = 0;
          else if (tryZ <= 0.44) dx = 0;
          else { dx = 0; dz = 0; }
        } else if (stepDelta > 0.22 && stepDelta <= 0.44 && explorerJumpAnim.hopCooldown <= 0 && explorerJumpAnim.windupSec <= 0) {
          creatureJumpVy = Math.max(2.9, Math.min(3.8, 2.3 + stepDelta * 3.2));
          explorerJumpAnim.stretchPulse = 0.85;
          explorerJumpAnim.hopCooldown = 0.48;
          explorerTopo.stepKneeLift = Math.max(explorerTopo.stepKneeLift, 0.95);
          sceneChanged = true;
        } else if (stepDelta > 0.045) {
          explorerTopo.stepKneeLift = Math.max(explorerTopo.stepKneeLift, clamp(stepDelta / 0.18, 0.45, 1.0));
          sceneChanged = true;
        }
      }
      applyWalkerMove(walkState.x + dx, walkState.z + dz);

      if (creatureProfile && creatureProfile.canClimb && Math.hypot(dx, dz) > 1e-4) {
        var movedDist = Math.hypot(walkState.x - prevWx, walkState.z - prevWz);
        var blockedByWall = movedDist < Math.hypot(dx, dz) * 0.35;
        var nextBed = computeDomeBedSupportY(walkState.x, walkState.z);
        if (blockedByWall && fwd > 0) {
          creatureClimbY = Math.min(3.6, creatureClimbY + (speed * 2.2 + 0.38) * dtSec);
          creatureIsClimbing = true;
          sceneChanged = true;
        } else if (!blockedByWall && creatureClimbY > nextBed && !nearDomeRim && creatureJumpY === 0) {
          creatureClimbY = Math.max(nextBed, creatureClimbY - 2.6 * dtSec);
          creatureIsClimbing = creatureClimbY > nextBed + 0.03;
          sceneChanged = true;
        }
      }
    }

    // Project a native link over the lanyards. Keep it out of the tab order
    // when viewed through the return wall, from other floors or in map mode.
    var talksLink = options.talksLink;
    var passes = { type: 'link', id: 'conference-wall', label: 'Palestras' };
    function positionPasses(viewProj, eye, width, height) {
      if (!talksLink) return false;
      var local = toHouseLocal(eye[0], eye[2]);
      var visible = cameraMode === 'walk' && walkState.floorLevel === 2 && !inspection && !seeking &&
        worldConfig.layerState.structures !== false && local.lz < 0.30 &&
        Math.hypot(local.lx + 3.42, local.lz - 0.32) < 3.9;
      if (visible) {
        var base = computeTerrainElevation(91.4, 29.8);
        var left = width, right = 0, top = height, bottom = 0;
        // The return is oblique from the piano. Use all four projected corners.
        for (var i = 0; i < 4; i++) {
          var pos = fromHouseLocal(i < 2 ? -3.61 : -3.23, 0.32);
          var corner = projectWorldToScreen(viewProj, pos.x, base + (i % 2 ? 1.37 : 0.80), pos.z, width, height);
          if (!corner.w) { talksLink.hidden = true; return false; }
          left = Math.min(left, corner.x);
          right = Math.max(right, corner.x);
          top = Math.min(top, corner.y);
          bottom = Math.max(bottom, corner.y);
        }
        var cx = (left + right) / 2;
        var center = fromHouseLocal(-3.42, 0.32);
        visible = cx > 0 && cx < width && top > 35 && top < height - 16 &&
          clearSight(meshCache.blockers, eye, center.x, base + 1.1, center.z, meshCache.sightGroups);
        if (visible) {
          talksLink.style.transform = 'translate(' + Math.round(cx) + 'px,' + Math.round(top) + 'px) translateX(-50%)';
          talksLink.style.width = clamp(right - left, 44, width * 0.7) + 'px';
          talksLink.style.height = clamp(bottom - top, 44, height * 0.65) + 'px';
        }
      }
      if (talksLink.hidden === visible) talksLink.hidden = !visible;
      return visible;
    }

    function renderHudOverlay(viewProj, eye, cssW, cssH, dpr) {
      lastViewProj = viewProj;
      lastViewportCss.w = cssW;
      lastViewportCss.h = cssH;
      if (!ctx2d || !meshCache) return;
      ctx2d.save();
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx2d.clearRect(0, 0, cssW, cssH);

      projectedItems = [];
      recognizedHudItems = [];
      if (lens) {
        closestTarget = lens.target;
        onProximityDetail(null, null);
        if (talksLink) talksLink.hidden = true;
        var radius = Math.min(cssW, cssH) * 0.36;
        ctx2d.beginPath();
        ctx2d.rect(0, 0, cssW, cssH);
        ctx2d.arc(cssW/2, cssH/2, radius, 0, 2*Math.PI);
        ctx2d.fillStyle = 'rgba(4, 15, 28, 0.62)';
        ctx2d.fill('evenodd');
        ctx2d.beginPath();
        ctx2d.arc(cssW/2, cssH/2, radius, 0, 2*Math.PI);
        ctx2d.strokeStyle = '#99f6df';
        ctx2d.lineWidth = 2;
        ctx2d.stroke();
        ctx2d.restore();
        return;
      }
      var targets = meshCache.pickTargets;
      var candidate = null, aimRadius = Math.min(cssW, cssH) * 0.12;
      var inWalk = cameraMode === 'walk';
      var walkGroundY = inWalk ? resolveWalkerFloorY(walkState.x, walkState.z) : 0;
      // Tabletop rays are parallel. Only query nearby focus items and
      // visible landmarks, plus explicit selections on this overview.
      var isoDY = inWalk ? 0 : eye[1] - computeTerrainElevation(isoState.targetX, isoState.targetZ) - 1;
      for (var i = 0; i < targets.length; i++) {
        var t = targets[i];
        if (t.type === 'avatar') continue;
        if (inWalk) {
          if (seeking && t.grupo_id !== 'insetos') continue;
          var entry = projectWalkTarget(meshCache, t, eye, walkGroundY, viewProj, cssW, cssH, seeking);
          if (!entry) continue;
          if (seeking) {
            var offset = Math.hypot(entry.body.x - cssW / 2, entry.body.y - cssH / 2);
            if (offset <= aimRadius) {
              candidate = entry;
              aimRadius = offset;
            }
            if (insectPixels(t, entry.body, cssH) < 8) continue;
          }
          // Do not offer hidden targets under the mobile controls, including
          // to the keyboard and tap handlers that share this visible set.
          if (touchControls && (entry.sy < 120 ||
              (entry.sx < 190 && entry.sy > cssH - 190) ||
              (entry.sx > cssW * 0.55 && entry.sy > cssH - 150))) continue;
          projectedItems.push(entry);
          continue;
        }

        var walkDistM = Math.hypot(t.x - isoState.targetX, t.z - isoState.targetZ);
        var pointerOnly = walkDistM > WALK_HUD_PROXIMITY_DEFAULTS.expandedRadiusM &&
          t.type !== 'structure' && !t.isSelected && !t.isHoveredExt && !t.isBumping && t !== inspection && !moveMode.active;
        if (pointerOnly && !pointerLocal) continue;
        if (!moveMode.active && t.grupo_id === 'insetos' && t.span * cssH / (2 * isoState.orthoHalfH) < 4) continue;
        var isoY = sightHeight(t);
        var body = projectWorldToScreen(viewProj, t.x, isoY, t.z, cssW, cssH);
        if (!onScreen(body, cssW, cssH)) continue;
        var pr = projectWorldToScreen(viewProj, t.x, t.y, t.z, cssW, cssH);
        if (!onScreen(pr, cssW, cssH)) continue;
        var isoEntry = {
          target: t, sx: pr.x, sy: pr.y, body: body, ndcZ: pr.ndcZ,
          dist3d: Math.hypot(t.x - eye[0], isoY - eye[1], t.z - eye[2]), walkDistM: walkDistM
        };
        if (pointerOnly && targetPixelDistance(isoEntry, pointerLocal.sx, pointerLocal.sy) > 22) continue;
        var isoEye = [t.x + eye[0] - isoState.targetX, isoY + isoDY, t.z + eye[2] - isoState.targetZ];
        if (!clearSight(meshCache.blockers, isoEye, t.x, isoY, t.z, meshCache.sightGroups)) continue;
        projectedItems.push(isoEntry);
      }

      if (candidate && !walking && !dragInfo && !lastPinchDist) {
        lockLens(candidate);
        ctx2d.restore();
        return;
      }

      // Sort nearest first for clean label collision avoidance
      projectedItems.sort(function (a, b) { return a.walkDistM - b.walkDistM; });

      if (hoveredTarget && !projectedItems.some(function (p) {
        return p.target === hoveredTarget && pointerLocal && targetPixelDistance(p, pointerLocal.sx, pointerLocal.sy) <= 26;
      })) {
        hoveredTarget = null;
        onHoverTarget(null, null);
      }
      var inspecting = inspection && projectedItems.some(function (p) { return p.target === inspection; });
      var passesVisible = positionPasses(viewProj, eye, cssW, cssH);
      var occupiedBoxes = [];
      if (inWalk) {
        // Keep the compact labels clear of the walk pad and action buttons.
        occupiedBoxes.push({ x: 0, y: cssH - 175, w: 166, h: 175 },
          { x: cssW - 130, y: cssH - 130, w: 130, h: 130 });
      }

      function canPlaceBox(x0, y0, w, h) {
        for (var k = 0; k < occupiedBoxes.length; k++) {
          var b = occupiedBoxes[k];
          if (x0 < b.x + b.w && x0 + w > b.x && y0 < b.y + b.h && y0 + h > b.y) return false;
        }
        occupiedBoxes.push({ x: x0, y: y0, w: w, h: h });
        return true;
      }

      ctx2d.textBaseline = 'middle';

      var hudBeatElapsed = (worldConfig.timeSec || 0) - (typeof worldConfig.heartbeatStartSec === 'number' ? worldConfig.heartbeatStartSec : -99);
      var hudBeat = computeHeartbeatScale(hudBeatElapsed, worldConfig.reducedMotion);
      var isHudPulseActive = hudBeat > 1.001;
      var closestDistM = null;
      var activeDetailScreenBox = null;
      var activeDetailEntry = null;

      if (cameraMode === 'walk') {
        // Hide floating thumbnail/label over whichever animal is currently piloted in 3rd-person!
        var playerTargetObj = null;
        if (thirdPersonMode && meshCache && Array.isArray(meshCache.animals)) {
          for (var pai = 0; pai < meshCache.animals.length; pai++) {
            if (meshCache.animals[pai] && meshCache.animals[pai].isPlayerAvatar) {
              playerTargetObj = meshCache.pickTargets[meshCache.animals[pai].target];
              break;
            }
          }
        }
        var walkPool = (playerTargetObj || suppressedHudTargetId)
          ? projectedItems.filter(function (it) {
            if (!it || !it.target) return false;
            if (playerTargetObj && it.target === playerTargetObj) return false;
            if (suppressedHudTargetId && it.target.id === suppressedHudTargetId) return false;
            return true;
          })
          : projectedItems;
        var walkSelection = selectWalkProximityHudItems(walkPool, {
          walkX: walkState.x,
          walkGroundY: walkGroundY,
          walkZ: walkState.z,
          cssW: cssW,
          cssH: cssH,
          touchControls: touchControls,
          previousTarget: closestTarget,
          hoveredTarget: hoveredTarget,
          walking: walking || (dragInfo && dragInfo.moved) || lastPinchDist > 0,
          inspectedTarget: inspecting ? inspection : null
        });
        closestTarget = walkSelection.primaryItem ? walkSelection.primaryItem.target : null;
        if (passesVisible) closestTarget = passes;
        activeDetailEntry = walkSelection.detailItem;

        var primary = walkSelection.primaryItem;
        for (var wpIdx = 0; wpIdx < walkSelection.items.length; wpIdx++) {
          var wEntry = walkSelection.items[wpIdx];
          // Avoid stacking the host-tree marker on top of its fruit or bloom.
          if (wpIdx && Math.hypot(wEntry.sx-primary.sx, wEntry.sy-primary.sy) < 40) continue;
          var wTg = wEntry.target;
          var wIsHov = Boolean(isSamePickTarget(hoveredTarget, wTg) || wTg.isHoveredExt);
          var wIsClosest = isSamePickTarget(closestTarget, wTg);
          if (wIsClosest) closestDistM = wEntry.walkDistM;
          var wIsDetail = Boolean(activeDetailEntry && isSamePickTarget(activeDetailEntry.target, wTg));
          recognizedHudItems.push(wEntry);
          var wIsBump = Boolean((wIsHov || wTg.isBumping) && isHudPulseActive);

          if (wIsDetail || wIsHov || wIsClosest) {
            var wPulseR = wIsDetail ? 8.0 : (wIsHov ? 7.0 : 5.8);
            ctx2d.beginPath();
            ctx2d.arc(wEntry.sx, wEntry.sy, wIsBump ? wPulseR * hudBeat : wPulseR, 0, Math.PI * 2);
            ctx2d.fillStyle = wIsDetail ? 'rgba(253, 224, 71, 0.28)' : 'rgba(56, 189, 248, 0.20)';
            ctx2d.fill();
            ctx2d.lineWidth = wIsDetail ? 2.2 : 1.6;
            ctx2d.strokeStyle = wIsDetail ? '#fde047' : '#38bdf8';
            ctx2d.stroke();
          }

          // Subtle hotspot dot only for the <= 4 recognized nearby items
          ctx2d.beginPath();
          ctx2d.arc(wEntry.sx, wEntry.sy, wIsDetail ? 5.2 : (wIsClosest ? 4.3 : 3.4), 0, Math.PI * 2);
          ctx2d.fillStyle = wTg.color || '#38bdf8';
          ctx2d.fill();
          ctx2d.lineWidth = (wIsDetail || wIsClosest) ? 2.1 : 1.2;
          ctx2d.strokeStyle = wIsDetail ? '#fde047' : '#ffffff';
          ctx2d.stroke();

          // Full detail card ONLY when really close (<= 1.0m radius!)
          if (wIsDetail) {
            var topInsetW = cssW < 760 ? 154 : cssW < 1100 ? 108 : 74;
            if (wTg.bio && wTg.bio.thumb_url) {
              // The photo card already supplies the name, stage and action.
              var cardX = clamp(wEntry.sx, 150, cssW - 150);
              var cardY = Math.max(topInsetW + 90, wEntry.sy - 20);
              activeDetailScreenBox = { x: cardX, y: cardY, bottomY: cardY };
              canPlaceBox(cardX - 142, cardY - 122, 284, 122);
            } else if (wTg.type === 'plant') {
              var plqW = wTg.lines || formatPlaqueLines(wTg.plant);
              var pwW = 244, phW = 70;
              var px0W = clamp(wEntry.sx - pwW * 0.5, 10, cssW - pwW - 10);
              var py0W = clamp(wEntry.sy - phW - 12, topInsetW, cssH - phW - 44);
              canPlaceBox(px0W - 4, py0W - 4, pwW + 8, phW + 8);
              activeDetailScreenBox = { x: px0W + pwW * 0.5, y: py0W, bottomY: py0W + phW };

              ctx2d.fillStyle = 'rgba(10, 15, 25, 0.93)';
              ctx2d.strokeStyle = '#fbbf24';
              ctx2d.lineWidth = 2.0;
              ctx2d.beginPath();
              ctx2d.roundRect(px0W, py0W, pwW, phW, 8);
              ctx2d.fill();
              ctx2d.stroke();

              ctx2d.fillStyle = '#ffffff';
              ctx2d.font = '700 11px system-ui, -apple-system, sans-serif';
              var pinTagW = (wTg.pinCount > 1 && typeof wTg.pinIndex === 'number') ? (' #' + (wTg.pinIndex + 1)) : '';
              ctx2d.fillText('[E] ' + String(plqW.line1 || '').slice(0, 23) + pinTagW, px0W + 9, py0W + 14);
              ctx2d.fillStyle = '#7dd3fc';
              ctx2d.font = 'italic 10px system-ui, -apple-system, sans-serif';
              ctx2d.fillText(String(plqW.line2 || '').slice(0, 35), px0W + 9, py0W + 29);
              ctx2d.fillStyle = '#cbd5e1';
              ctx2d.font = '9.5px system-ui, -apple-system, sans-serif';
              ctx2d.fillText(String(plqW.line3 || '').slice(0, 37), px0W + 9, py0W + 44);
              ctx2d.fillStyle = '#fde68a';
              ctx2d.font = '600 9.5px JetBrains Mono, monospace';
              var hTagW = (wTg.ontogeny && wTg.ontogeny.heightLabel) ? (' • h ' + wTg.ontogeny.heightLabel) : '';
              ctx2d.fillText(plqW.line4 + hTagW + ' • ' + wEntry.walkDistM.toFixed(2) + 'm', px0W + 9, py0W + 58);
            } else {
              var sub1 = wTg.bio ? (wTg.bio.nome_cientifico || wTg.bio.estagio_qualificacao || '') : 'Construção & Bioconstrução';
              var sub2 = wTg.bio
                ? (wTg.activity && !worldConfig.reducedMotion ? wTg.activity + ' • ' : '') + (wTg.bio.estagio_qualificacao || wTg.bio.local_lote || '')
                : ('Raio próximo • ' + wEntry.walkDistM.toFixed(2) + 'm');
              var bwW = 242, bhW = 56;
              var bx0W = clamp(wEntry.sx - bwW * 0.5, 10, cssW - bwW - 10);
              var by0W = clamp(wEntry.sy - bhW - 12, topInsetW, cssH - bhW - 44);
              canPlaceBox(bx0W - 4, by0W - 4, bwW + 8, bhW + 8);
              activeDetailScreenBox = { x: bx0W + bwW * 0.5, y: by0W, bottomY: by0W + bhW };

              ctx2d.fillStyle = 'rgba(10, 15, 25, 0.93)';
              ctx2d.strokeStyle = '#fbbf24';
              ctx2d.lineWidth = 2.0;
              ctx2d.beginPath();
              ctx2d.roundRect(bx0W, by0W, bwW, bhW, 8);
              ctx2d.fill();
              ctx2d.stroke();

              ctx2d.fillStyle = '#ffffff';
              ctx2d.font = '700 11px system-ui, -apple-system, sans-serif';
              ctx2d.fillText('[E] ' + String(wTg.label || '').slice(0, 28), bx0W + 9, by0W + 14);
              ctx2d.fillStyle = '#7dd3fc';
              ctx2d.font = 'italic 10px system-ui, -apple-system, sans-serif';
              ctx2d.fillText(String(sub1).slice(0, 35), bx0W + 9, by0W + 29);
              ctx2d.fillStyle = '#fde68a';
              ctx2d.font = '600 9.5px JetBrains Mono, monospace';
              ctx2d.fillText(String(sub2).slice(0, 28) + ' • ' + wEntry.walkDistM.toFixed(2) + 'm', bx0W + 9, by0W + 44);
            }
            continue;
          }

          // Between 1.0m and 2.65m (or 5.0m fallback): compact single-line name pill ONLY (no giant plaque, no photo!)
          ctx2d.font = wIsClosest ? '700 10.5px system-ui, -apple-system, sans-serif' : '600 10px system-ui, -apple-system, sans-serif';
          var pillTxt = (wIsClosest && !touchControls ? '[E] ' : '') + wTg.label + ' · ' + wEntry.walkDistM.toFixed(1) + 'm';
          var pillW = Math.min(cssW - 14, ctx2d.measureText(pillTxt).width + 14);
          var pillH = 20;
          var pillY = clamp(wEntry.sy - pillH - 7, touchControls ? 126 : 56, cssH - pillH - 48);
          var minLeftX = (pillY > cssH - 199) ? 170 : 6;
          var maxRightX = cssW - pillW - (pillY > cssH - 154 ? 134 : 6);
          if (maxRightX < minLeftX) continue;
          var pillX = clamp(wEntry.sx - pillW * 0.5, minLeftX, Math.max(minLeftX, maxRightX));
          if (!canPlaceBox(pillX - 2, pillY - 2, pillW + 4, pillH + 4)) continue;

          ctx2d.fillStyle = wIsClosest ? 'rgba(15, 23, 42, 0.92)' : 'rgba(9, 13, 22, 0.78)';
          ctx2d.strokeStyle = wIsHov ? '#fbbf24' : (wIsClosest ? '#38bdf8' : (wTg.color || '#38bdf8'));
          ctx2d.lineWidth = wIsClosest ? 1.6 : 1.0;
          ctx2d.beginPath();
          ctx2d.roundRect(pillX, pillY, pillW, pillH, 999);
          ctx2d.fill();
          ctx2d.stroke();
          ctx2d.fillStyle = wIsClosest ? '#fef08a' : '#f1f5f9';
          ctx2d.fillText(pillTxt, pillX + 7, pillY + pillH * 0.5 + 0.5, pillW - 14);
        }

        // Notify lote.html to reveal the real photo thumbnail ONLY when an item is inside <= 1.0m close-inspection radius!
        if (activeDetailEntry && activeDetailScreenBox) {
          var hudRect = hudCanvas.getBoundingClientRect();
          onProximityDetail(activeDetailEntry.target, {
            clientX: hudRect.left + activeDetailScreenBox.x,
            clientY: hudRect.top + activeDetailScreenBox.y,
            bottomClientY: hudRect.top + activeDetailScreenBox.bottomY,
            distM: activeDetailEntry.walkDistM,
            withinDetailRadius: true
          });
        } else {
          onProximityDetail(null, null);
        }
      } else {
        onProximityDetail(null, null);
        // Isometric Diorama 3D: keep tabletop clean by showing only nearby focus items (2.8m -> 5.0m fallback, max 5),
        // structure landmarks, and explicitly hovered/selected/bumping items instead of 260 background dots!
        closestTarget = inspecting ? inspection : findClosestDioramaTarget(projectedItems, [], {
          hoveredTarget: hoveredTarget,
          cameraMode: cameraMode,
          pointerLocal: pointerLocal,
          walkX: walkState.x,
          walkZ: walkState.z,
          isoTargetX: isoState.targetX,
          isoTargetZ: isoState.targetZ,
          cssW: cssW,
          cssH: cssH
        });

        var isoFocusSelection = selectWalkProximityHudItems(projectedItems, {
          nearRadiusM: 2.8,
          expandedRadiusM: 5.0,
          detailRadiusM: 1.0,
          maxItems: 5,
          cssW: cssW,
          cssH: cssH,
          touchControls: touchControls,
          inspectedTarget: inspecting ? inspection : null
        });
        var isoNearSet = isoFocusSelection.items;

        for (var p = 0; p < projectedItems.length; p++) {
          var item = projectedItems[p];
          var tg = item.target;
          var isCanvasHov = isSamePickTarget(hoveredTarget, tg);
          var isClosest = isSamePickTarget(closestTarget, tg);
          if (isClosest) closestDistM = item.walkDistM;
          if (inspecting && !isClosest) continue;
          var isHov = Boolean(isCanvasHov || tg.isHoveredExt);
          var isNearIso = isoNearSet.some(function (n) { return isSamePickTarget(n.target, tg); });
          var showIsoMarker = moveMode.active || isHov || isClosest || tg.isSelected || tg.isBumping || tg.type === 'structure' || isNearIso;
          if (!showIsoMarker) continue;
          recognizedHudItems.push(item);

          var isBump = Boolean((isHov || tg.isBumping) && isHudPulseActive);
          if (isBump || isHov || isClosest) {
            var basePulseR = isHov ? 7.5 : (isClosest ? 6.8 : 6.0);
            var pulseRad = isBump ? basePulseR * hudBeat : basePulseR;
            ctx2d.beginPath();
            ctx2d.arc(item.sx, item.sy, pulseRad, 0, Math.PI * 2);
            ctx2d.fillStyle = isHov ? 'rgba(253, 224, 71, 0.28)' : (isClosest ? 'rgba(56, 189, 248, 0.22)' : 'rgba(52, 211, 153, 0.24)');
            ctx2d.fill();
            ctx2d.lineWidth = (isHov || isClosest) ? 2.2 : 1.6;
            ctx2d.strokeStyle = isHov ? '#fde047' : (isClosest ? '#38bdf8' : (tg.color || '#34d399'));
            ctx2d.stroke();
          }

          var baseDotR = tg.type === 'structure' ? 4.5 : (isHov ? 5.6 : ((tg.isSelected || isClosest) ? 5.0 : 3.3));
          var dotR = isBump && tg.type !== 'structure' ? baseDotR * (0.72 + 0.28 * hudBeat) : baseDotR;
          ctx2d.beginPath();
          ctx2d.arc(item.sx, item.sy, dotR, 0, Math.PI * 2);
          ctx2d.fillStyle = tg.color || '#38bdf8';
          ctx2d.fill();
          ctx2d.lineWidth = (isHov || tg.isSelected || isClosest) ? 2.4 : 1.2;
          ctx2d.strokeStyle = (isHov || tg.isSelected) ? '#fde047' : (isClosest ? '#7dd3fc' : '#ffffff');
          ctx2d.stroke();

          var showPill = isHov || isClosest || tg.isSelected || tg.isBumping || tg.type === 'structure' ||
            (isoState.orthoHalfH <= 18 && isNearIso);
          if (!showPill) continue;

          ctx2d.font = (tg.type === 'structure' || isClosest) ? '700 11px system-ui, -apple-system, sans-serif' : '600 10px system-ui, -apple-system, sans-serif';
          var txt = (isClosest && !touchControls ? '[E] ' : '') + tg.label;
          if (isClosest && tg.activity && !worldConfig.reducedMotion) txt += ' · ' + tg.activity;
          if (touchControls && !isClosest && !isHov && !tg.isSelected && occupiedBoxes.length >= 5) continue;
          var tw = Math.min(cssW - 12, ctx2d.measureText(txt).width + 14);
          var th = 20;
          var lx = clamp(item.sx - tw * 0.5, 6, cssW - tw - 6);
          var ly = Math.max(touchControls ? 126 : 6, item.sy - th - 7);
          if (!isHov && !isClosest && !canPlaceBox(lx - 2, ly - 2, tw + 4, th + 4)) continue;

          ctx2d.fillStyle = (isHov || isClosest) ? 'rgba(15, 23, 42, 0.96)' : 'rgba(9, 13, 22, 0.82)';
          ctx2d.strokeStyle = isHov ? '#fbbf24' : (isClosest ? '#38bdf8' : (tg.color || '#38bdf8'));
          ctx2d.lineWidth = (isHov || isClosest) ? 1.9 : 1.1;
          ctx2d.beginPath();
          ctx2d.roundRect(lx, ly, tw, th, 999);
          ctx2d.fill();
          ctx2d.stroke();

          ctx2d.fillStyle = isClosest ? '#fef08a' : '#f8fafc';
          ctx2d.fillText(txt, lx + 7, ly + th * 0.5 + 0.5, tw - 14);
        }
      }

      // Hovering explored-area beacon ring in Isometric Diorama 3D (remembers the exact spot explored across Satellite 2D / Walk 3D / Search!)
      if (cameraMode === 'isometric' && worldConfig.exploredPoint && worldConfig.exploredPoint.active) {
        var epX = Number(worldConfig.exploredPoint.x);
        var epZ = Number(worldConfig.exploredPoint.z !== undefined ? worldConfig.exploredPoint.z : worldConfig.exploredPoint.y);
        if (Number.isFinite(epX) && Number.isFinite(epZ)) {
          var epY = computeTerrainElevation(epX, epZ) + 0.14;
          var epProj = projectWorldToScreen(viewProj, epX, epY, epZ, cssW, cssH);
          if (epProj && epProj.visible) {
            var pulsePhase = worldConfig.reducedMotion ? 0.5 : (0.5 + 0.5 * Math.sin((worldConfig.timeSec || 0) * 3.4));
            var outerR = 22 + pulsePhase * 5;
            ctx2d.save();
            ctx2d.strokeStyle = 'rgba(56, 189, 248, 0.85)';
            ctx2d.lineWidth = 1.8;
            ctx2d.setLineDash([5, 4]);
            ctx2d.beginPath();
            ctx2d.arc(epProj.x, epProj.y, outerR, 0, Math.PI * 2);
            ctx2d.stroke();
            ctx2d.setLineDash([]);
            ctx2d.fillStyle = 'rgba(56, 189, 248, 0.14)';
            ctx2d.beginPath();
            ctx2d.arc(epProj.x, epProj.y, 13, 0, Math.PI * 2);
            ctx2d.fill();
            ctx2d.restore();
          }
        }
      }

      // Live 3D Move/Rotate Gizmo Reticle & Compass Orientation Arrow when [M] Move Mode is active
      if (moveMode.active && moveMode.phase === 'editing' && moveMode.target) {
        var mt = moveMode.target;
        var mtGroundY = computeTerrainElevation(mt.x, mt.z) + 0.08;
        var origGroundY = computeTerrainElevation(mt.origX, mt.origZ) + 0.08;
        var pOrig = projectWorldToScreen(viewProj, mt.origX, origGroundY, mt.origZ, cssW, cssH);
        var pNow = projectWorldToScreen(viewProj, mt.x, mtGroundY, mt.z, cssW, cssH);
        if (pOrig && pOrig.visible && pNow && pNow.visible && Math.hypot(mt.x - mt.origX, mt.z - mt.origZ) > 0.05) {
          ctx2d.save();
          ctx2d.strokeStyle = 'rgba(251, 191, 36, 0.85)';
          ctx2d.lineWidth = 2.0;
          ctx2d.setLineDash([6, 4]);
          ctx2d.beginPath();
          ctx2d.moveTo(pOrig.x, pOrig.y);
          ctx2d.lineTo(pNow.x, pNow.y);
          ctx2d.stroke();
          ctx2d.setLineDash([]);
          ctx2d.fillStyle = 'rgba(251, 191, 36, 0.65)';
          ctx2d.beginPath();
          ctx2d.arc(pOrig.x, pOrig.y, 4.5, 0, Math.PI * 2);
          ctx2d.fill();
          ctx2d.restore();
        }
        // Projected 3D ground ring + orientation arrow on terrain surface
        var gizmoR = mt.type === 'structure' ? 2.4 : 0.95;
        ctx2d.save();
        ctx2d.strokeStyle = '#fbbf24';
        ctx2d.lineWidth = 2.4;
        ctx2d.beginPath();
        var startedRing = false;
        for (var gs = 0; gs <= 24; gs++) {
          var ga = (gs / 24) * Math.PI * 2;
          var gx = mt.x + Math.cos(ga) * gizmoR;
          var gz = mt.z + Math.sin(ga) * gizmoR;
          var gp = projectWorldToScreen(viewProj, gx, computeTerrainElevation(gx, gz) + 0.08, gz, cssW, cssH);
          if (gp && gp.visible) {
            if (!startedRing) { ctx2d.moveTo(gp.x, gp.y); startedRing = true; }
            else ctx2d.lineTo(gp.x, gp.y);
          }
        }
        if (startedRing) ctx2d.stroke();
        // Orientation compass arrow pointing in rotDeg direction
        var arrowRad = (mt.rotDeg * Math.PI) / 180;
        var arrowLen = gizmoR * 1.45;
        var ax = mt.x + Math.sin(arrowRad) * arrowLen;
        var az = mt.z - Math.cos(arrowRad) * arrowLen;
        var pTip = projectWorldToScreen(viewProj, ax, computeTerrainElevation(ax, az) + 0.14, az, cssW, cssH);
        if (pNow && pNow.visible && pTip && pTip.visible) {
          ctx2d.strokeStyle = '#34d399';
          ctx2d.lineWidth = 3.0;
          ctx2d.beginPath();
          ctx2d.moveTo(pNow.x, pNow.y);
          ctx2d.lineTo(pTip.x, pTip.y);
          ctx2d.stroke();
          ctx2d.fillStyle = '#34d399';
          ctx2d.beginPath();
          ctx2d.arc(pTip.x, pTip.y, 5.0, 0, Math.PI * 2);
          ctx2d.fill();
        }
        if (pNow && pNow.visible && pNow.y < cssH - 125) {
          var gLabel = '✥ ' + mt.label + ' • X ' + mt.x.toFixed(1) + 'm, Y ' + mt.z.toFixed(1) + 'm • ' + mt.rotDeg + '°';
          ctx2d.font = '700 11.5px JetBrains Mono, monospace';
          var gw = Math.min(cssW - 20, ctx2d.measureText(gLabel).width + 18);
          var gxBox = clamp(pNow.x - gw * 0.5, 10, cssW - gw - 10);
          var gyBox = Math.max(58, pNow.y - 44);
          ctx2d.fillStyle = 'rgba(15, 23, 42, 0.94)';
          ctx2d.strokeStyle = '#fbbf24';
          ctx2d.lineWidth = 1.8;
          ctx2d.beginPath();
          ctx2d.roundRect(gxBox, gyBox, gw, 24, 999);
          ctx2d.fill();
          ctx2d.stroke();
          ctx2d.fillStyle = '#fef08a';
          ctx2d.fillText(gLabel, gxBox + 9, gyBox + 12.5, gw - 18);
        }
        ctx2d.restore();
      }

      // Bottom-center subtle [E] / [M] closest-object action bar on 3D HUD (omit [M] Mover/Girar in Game Mode!)
      var inGameBody = typeof document !== 'undefined' && document.body && document.body.classList.contains('is-game-mode');
      if (!moveMode.active && closestTarget && closestTarget !== passes && !touchControls) {
        var promptText = (inGameBody ? '[E] Ver detalhes: ' : '[E] Ver detalhes • [M] Mover/Girar: ') + closestTarget.label +
          (cameraMode === 'walk' && closestDistM !== null ? ' (' + closestDistM.toFixed(1) + 'm)' : '');
        ctx2d.font = '700 11.5px system-ui, -apple-system, sans-serif';
        var pwBar = Math.min(cssW - 24, ctx2d.measureText(promptText).width + 24);
        var phBar = 26;
        var pxBar = (cssW - pwBar) * 0.5;
        var pyBar = cssH - phBar - 12;
        if (pxBar > 365 || (cameraMode !== 'walk' && cssW < 760)) {
          ctx2d.fillStyle = 'rgba(9, 14, 24, 0.88)';
          ctx2d.strokeStyle = 'rgba(56, 189, 248, 0.65)';
          ctx2d.lineWidth = 1.4;
          ctx2d.beginPath();
          ctx2d.roundRect(pxBar, pyBar, pwBar, phBar, 999);
          ctx2d.fill();
          ctx2d.stroke();
          ctx2d.fillStyle = '#fde68a';
          ctx2d.fillText(promptText, pxBar + 12, pyBar + phBar * 0.5 + 0.5);
        }
      }

      // Subtle center crosshair + position telemetry in Walk mode
      if (cameraMode === 'walk') {
        var cx = cssW * 0.5, cy = cssH * 0.5;
        ctx2d.strokeStyle = 'rgba(248, 250, 252, 0.45)';
        ctx2d.lineWidth = 1.2;
        ctx2d.beginPath();
        if (seeking) {
          ctx2d.strokeStyle = '#99f6df';
          ctx2d.lineWidth = 2;
        }
        ctx2d.arc(cx, cy, seeking ? Math.min(cssW, cssH) * 0.12 : 5, 0, Math.PI * 2);
        ctx2d.stroke();
      }

      ctx2d.restore();
    }

    function drawSky(sun, aspect, cam) {
      if (!skyProg || !cam) return;
      var fx = cam.target[0] - cam.eye[0];
      var fy = cam.target[1] - cam.eye[1];
      var fz = cam.target[2] - cam.eye[2];
      var fLen = Math.hypot(fx, fy, fz) || 1;
      fx /= fLen; fy /= fLen; fz /= fLen;
      var rx = -fz, ry = 0, rz = fx;
      var rLen = Math.hypot(rx, rz) || 1;
      rx /= rLen; rz /= rLen;
      var ux = ry * fz - rz * fy;
      var uy = rz * fx - rx * fz;
      var uz = rx * fy - ry * fx;
      var moon = computeMoonState(sun, worldConfig.solarDate);
      var showStars = clamp((sun.nightBlend || 0) * 1.15 - (sun.twilightGlow || 0) * 0.45, 0, 1);

      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.useProgram(skyProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
      gl.enableVertexAttribArray(skyPosition);
      gl.vertexAttribPointer(skyPosition, 2, gl.FLOAT, false, 0, 0);
      gl.uniform3fv(skyUniforms.uForward, [fx, fy, fz]);
      gl.uniform3fv(skyUniforms.uRight, [rx, ry, rz]);
      gl.uniform3fv(skyUniforms.uUp, [ux, uy, uz]);
      gl.uniform3fv(skyUniforms.uSunDir, sun.dir);
      gl.uniform3fv(skyUniforms.uMoonDir, moon.dir);
      gl.uniform3fv(skyUniforms.uSkyBg, sun.skyZenith || sun.skyBg);
      gl.uniform3fv(skyUniforms.uSkyMid, sun.skyMid || sun.skyBg);
      gl.uniform3fv(skyUniforms.uSkyHorizon, sun.skyHorizon || sun.skyBg);
      gl.uniform3fv(skyUniforms.uSunGlow, sun.sunGlowColor || [1.0, 0.70, 0.26]);
      gl.uniform1f(skyUniforms.uAspect, aspect);
      gl.uniform1f(skyUniforms.uFovTan, cam.fovTan || WALK_TAN);
      gl.uniform1f(skyUniforms.uDaylight, 1 - sun.nightBlend);
      gl.uniform1f(skyUniforms.uTwilightGlow, sun.twilightGlow || 0);
      gl.uniform1f(skyUniforms.uAfterglow, sun.afterglowBlend || 0);
      gl.uniform1f(skyUniforms.uMoonPhase, moon.phase);
      gl.uniform1f(skyUniforms.uShowStars, showStars);
      gl.uniform1f(skyUniforms.uTime, animationTime);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.depthMask(true);
      gl.enable(gl.DEPTH_TEST);
    }

    function drawConstellationsOverlay(cam, sun, cssW, cssH) {
      if (!showConstellations || !ctx2d || !cam || cameraMode !== 'walk') return;
      var nightVis = clamp((sun.nightBlend || 0) * 1.2 - (sun.twilightGlow || 0) * 0.5, 0, 1);
      if (nightVis < 0.15) return;
      var fx = cam.target[0] - cam.eye[0], fy = cam.target[1] - cam.eye[1], fz = cam.target[2] - cam.eye[2];
      var fLen = Math.hypot(fx, fy, fz) || 1;
      fx /= fLen; fy /= fLen; fz /= fLen;
      var rx = -fz, rz = fx;
      var rLen = Math.hypot(rx, rz) || 1;
      rx /= rLen; rz /= rLen;
      var ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
      var aspect = cssW / Math.max(1, cssH);
      var fovTan = cam.fovTan || WALK_TAN;
      function projectCelestial(dir) {
        var vz = dir[0] * fx + dir[1] * fy + dir[2] * fz;
        if (vz <= 0.12) return null;
        var vx = dir[0] * rx + dir[2] * rz;
        var vy = dir[0] * ux + dir[1] * uy + dir[2] * uz;
        var nx = vx / (vz * fovTan * aspect);
        var ny = vy / (vz * fovTan);
        return { x: (nx * 0.5 + 0.5) * cssW, y: (0.5 - ny * 0.5) * cssH };
      }
      ctx2d.save();
      ctx2d.globalAlpha = Math.min(0.92, nightVis);
      CONSTELLATIONS.forEach(function (con) {
        var pts = con.stars.map(projectCelestial);
        ctx2d.strokeStyle = 'rgba(147, 197, 253, 0.56)';
        ctx2d.lineWidth = 1.5;
        ctx2d.beginPath();
        var visible = 0;
        con.edges.forEach(function (e) {
          var a = pts[e[0]], b = pts[e[1]];
          if (a && b) {
            ctx2d.moveTo(a.x, a.y);
            ctx2d.lineTo(b.x, b.y);
            visible += 1;
          }
        });
        ctx2d.stroke();
        if (!visible) return;
        var cx = 0, cy = 0, nVis = 0;
        pts.forEach(function (p) {
          if (!p) return;
          ctx2d.fillStyle = '#fef9c3';
          ctx2d.beginPath();
          ctx2d.arc(p.x, p.y, 3.0, 0, Math.PI * 2);
          ctx2d.fill();
          cx += p.x; cy += p.y; nVis += 1;
        });
        if (nVis > 0) {
          var lx = cx / nVis, ly = cy / nVis - 14;
          if (lx > 40 && lx < cssW - 40 && ly > 40 && ly < cssH - 40) {
            ctx2d.font = '600 12px system-ui, sans-serif';
            ctx2d.textAlign = 'center';
            ctx2d.fillStyle = 'rgba(224, 242, 254, 0.94)';
            ctx2d.fillText('✨ ' + con.pt, lx, ly);
          }
        }
      });
      ctx2d.restore();
    }

    function drawFrame(nowMs) {
      if (!isRunning) return;
      rafId = window.requestAnimationFrame(drawFrame);
      if (document.hidden || contextLost || (mobile && nowMs - lastFrameMs < 31)) return;
      var elapsed = lastFrameMs ? nowMs - lastFrameMs : 16;
      lastFrameMs = nowMs;
      worldConfig.timeSec = nowMs / 1000;
      var dtSec = Math.min(0.1, elapsed / 1000);
      updateCameraMovement(dtSec);
      requestWorld();
      if (!meshCache || !meshCache.batches) return;
      var dims = resizeCanvases();
      var cam = computeViewProj(dims.cssW / dims.cssH);
      var sun = meshCache.sun;
      var beat = computeHeartbeatScale(worldConfig.timeSec - worldConfig.heartbeatStartSec, worldConfig.reducedMotion);
      var changed = sceneChanged || lastPointer !== pointerLocal || lastHover !== hoveredTarget || lastBeat !== beat ||
        !lastCamera || cam.viewProj.some(function (v, i) { return v !== lastCamera[i]; });
      if (!changed && (worldConfig.reducedMotion || (mobile && nowMs - lastDrawMs < 62))) return;
      if (!sceneChanged) adaptResolution(elapsed, nowMs);
      var motionDt = worldConfig.reducedMotion || !lastDrawMs ? 0 : Math.min(0.15, (nowMs - lastDrawMs) / 1000);
      lastDrawMs = nowMs;
      animationTime += motionDt;
      if (!worldConfig.reducedMotion) {
        wallMandala3dVel = Math.max(0.12, wallMandala3dVel - motionDt * 0.92);
        wallMandala3dAngle = (wallMandala3dAngle + wallMandala3dVel * motionDt) % (Math.PI * 2);
        if (wallMandala3dVel > 0.16) sceneChanged = true;
      }
      updateAnimals(motionDt);
      sceneChanged = false;
      lastPointer = pointerLocal;
      lastHover = hoveredTarget;
      lastBeat = beat;
      lastCamera = cam.viewProj;

      if (gl && triProg && lineProg) {
        gl.viewport(0, 0, glCanvas.width, glCanvas.height);
        gl.clearColor(sun.skyBg[0], sun.skyBg[1], sun.skyBg[2], 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        drawSky(sun, dims.cssW / dims.cssH, cam);

        // 1. Draw solid & translucent triangles
        gl.useProgram(triProg);
        gl.bindBuffer(gl.ARRAY_BUFFER, triBuf);
        var stride = 11 * 4;
        var locPos = triLoc.aPos;
        var locNorm = triLoc.aNormal;
        var locCol = triLoc.aColor;
        var locFlag = triLoc.aMatFlag;

        gl.enableVertexAttribArray(locPos);
        gl.vertexAttribPointer(locPos, 3, gl.FLOAT, false, stride, 0);
        gl.enableVertexAttribArray(locNorm);
        gl.vertexAttribPointer(locNorm, 3, gl.FLOAT, false, stride, 12);
        gl.enableVertexAttribArray(locCol);
        gl.vertexAttribPointer(locCol, 4, gl.FLOAT, false, stride, 24);
        gl.enableVertexAttribArray(locFlag);
        gl.vertexAttribPointer(locFlag, 1, gl.FLOAT, false, stride, 40);

        gl.uniformMatrix4fv(triLoc.uViewProj, false, cam.viewProj);
        gl.uniform3fv(triLoc.uEye, cam.eye);
        var cutawayState = computeActiveCutaway();
        var cutawayVec = cutawayState.cut;
        var cutawayShape = cutawayState.shape;
        if (inspection && cameraMode === 'walk') {
          gl.uniform4f(triLoc.uInspect, inspection.x, inspection.bodyY, inspection.z, 0.38);
        } else gl.uniform4f(triLoc.uInspect, 0, 0, 0, 0);
        gl.uniform4f(triLoc.uCutaway, cutawayVec[0], cutawayVec[1], cutawayVec[2], cutawayVec[3]);
        if (triLoc.uCutawayShape) gl.uniform4f(triLoc.uCutawayShape, cutawayShape[0], cutawayShape[1], cutawayShape[2], cutawayShape[3]);
        gl.uniform3fv(triLoc.uSunDir, sun.dir);
        gl.uniform3fv(triLoc.uSunColor, sun.sunColor);
        gl.uniform3fv(triLoc.uSkyBg, sun.skyBg);
        gl.uniform3fv(triLoc.uSkyMid, sun.skyMid || sun.skyBg);
        gl.uniform3fv(triLoc.uSkyHorizon, sun.skyHorizon || sun.skyBg);
        gl.uniform3fv(triLoc.uSunGlow, sun.sunGlowColor || [1.0, 0.70, 0.26]);
        gl.uniform1f(triLoc.uTwilightGlow, sun.twilightGlow || 0);
        gl.uniform1f(triLoc.uNightBlend, sun.nightBlend);
        gl.uniform1f(triLoc.uTime, animationTime);
        // The overview's filled selection discs can bury a seedling at eye level.
        gl.uniform1f(triLoc.uHeartbeat, cameraMode === 'walk' ? 0 : beat);
        drawTriangles(cam.viewProj, cutawayState.hideLoftStairs);

        // 2. Draw crisp architectural ink outlines
        if (meshCache.lineVertexCount > 0) {
          gl.useProgram(lineProg);
          gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
          var lStride = 7 * 4;
          var lPos = lineLoc.aPos;
          var lCol = lineLoc.aColor;
          gl.enableVertexAttribArray(lPos);
          gl.vertexAttribPointer(lPos, 3, gl.FLOAT, false, lStride, 0);
          gl.enableVertexAttribArray(lCol);
          gl.vertexAttribPointer(lCol, 4, gl.FLOAT, false, lStride, 12);
          gl.uniformMatrix4fv(lineLoc.uViewProj, false, cam.viewProj);
          gl.uniform4f(lineLoc.uCutaway, cutawayVec[0], cutawayVec[1], cutawayVec[2], cutawayVec[3]);
          if (lineLoc.uCutawayShape) gl.uniform4f(lineLoc.uCutawayShape, cutawayShape[0], cutawayShape[1], cutawayShape[2], cutawayShape[3]);
          drawLines(cutawayState.hideLoftStairs);
        }
      }

      renderHudOverlay(cam.viewProj, cam.eye, dims.cssW, dims.cssH, dims.dpr);
      drawConstellationsOverlay(cam, sun, dims.cssW, dims.cssH);
    }

    // --- Pointer Pan / Orbit / Look & Picking on hudCanvas ---
    var dragInfo = null;
    function pickProjectedItemAtClientPoint(clientX, clientY) {
      var rect = hudCanvas.getBoundingClientRect();
      var sx = clientX - rect.left;
      var sy = clientY - rect.top;
      var pool = recognizedHudItems;
      var best = null, bestDist = 22;
      for (var i = 0; i < pool.length; i++) {
        var entry = pool[i];
        var d = targetPixelDistance(entry, sx, sy);
        if (d < bestDist) {
          bestDist = d;
          best = entry;
        }
      }
      if (!best) return null;
      var wDistHit = Number.isFinite(Number(best.walkDistM)) ? Number(best.walkDistM) : (Number(best.dist3d) || 0);
      return {
        target: best.target,
        sx: best.sx,
        sy: best.sy,
        distM: wDistHit,
        withinDetailRadius: wDistHit <= WALK_HUD_PROXIMITY_DEFAULTS.detailRadiusM,
        clientX: rect.left + best.sx,
        clientY: rect.top + best.sy
      };
    }

    function pickAtClientPoint(clientX, clientY) {
      var hit = pickProjectedItemAtClientPoint(clientX, clientY);
      return hit ? hit.target : null;
    }

    function triggerInspectTarget(target) {
      var tg = target || closestTarget;
      if (!tg) return null;
      if (tg === passes) {
        talksLink.click();
      } else if (onInspectTarget) {
        onInspectTarget(tg);
      } else if (tg.type === 'plant') {
        onSelectPlant(tg.id, tg.pinIndex);
      } else if (tg.type === 'bio') {
        onSelectBio(tg.id);
      } else if (tg.type === 'structure') {
        onSelectStructure(tg.id);
      }
      return tg;
    }

    var activeTouches = {};
    var lastPinchDist = 0;

    function getActiveTouchPairDistance() {
      var keys = Object.keys(activeTouches);
      if (keys.length < 2) return 0;
      var p0 = activeTouches[keys[0]];
      var p1 = activeTouches[keys[1]];
      return Math.hypot(p1.x - p0.x, p1.y - p0.y);
    }

    hudCanvas.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') {
        activeTouches[e.pointerId] = { x: e.clientX, y: e.clientY };
        if (Object.keys(activeTouches).length >= 2) {
          dragInfo = null;
          lastPinchDist = getActiveTouchPairDistance();
          hoveredTarget = null;
          onHoverTarget(null, null);
          onSceneMotion();
          try { hudCanvas.setPointerCapture(e.pointerId); } catch (_err) {}
          return;
        }
      }
      var moveGroundDrag = Boolean(moveMode.active && moveMode.phase === 'editing' && moveMode.target && e.button === 0 && !e.shiftKey);
      dragInfo = {
        pointerId: e.pointerId,
        pressedTarget: pickAtClientPoint(e.clientX, e.clientY),
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        button: e.button,
        shiftKey: e.shiftKey,
        moveGroundDrag: moveGroundDrag,
        moved: false
      };
      if (moveGroundDrag) {
        var seedY0 = computeTerrainElevation(moveMode.target.x, moveMode.target.z);
        var hitPt0 = raycastClientToGround(e.clientX, e.clientY, seedY0);
        if (hitPt0) {
          moveMode.target.x = hitPt0.x;
          moveMode.target.z = hitPt0.z;
          emitMoveModeState();
          scheduleTransformPreview(false);
        }
      }
      try { hudCanvas.setPointerCapture(e.pointerId); } catch (_err2) {}
    });

    hudCanvas.addEventListener('pointermove', function (e) {
      var rect = hudCanvas.getBoundingClientRect();
      pointerLocal = { sx: e.clientX - rect.left, sy: e.clientY - rect.top };
      if (e.pointerType === 'touch' && activeTouches[e.pointerId]) {
        activeTouches[e.pointerId].x = e.clientX;
        activeTouches[e.pointerId].y = e.clientY;
        if (Object.keys(activeTouches).length >= 2) {
          dragInfo = null;
          var curPinchDist = getActiveTouchPairDistance();
          if (lastPinchDist > 12 && curPinchDist > 12) {
            if (cameraMode === 'isometric') {
              // Dampened 2-finger pinch zoom (exponent 0.52 prevents overshooting across the lot)
              var pinchFactor = Math.pow(lastPinchDist / curPinchDist, 0.52);
              isoState.orthoHalfH = clamp(isoState.orthoHalfH * pinchFactor, 3.2, 48.0);
            } else {
              var pinchStep = clamp((curPinchDist - lastPinchDist) * 0.028, -0.65, 0.65);
              var sinYP = Math.sin(walkState.yawRad), cosYP = Math.cos(walkState.yawRad);
              applyWalkerMove(walkState.x + sinYP * pinchStep, walkState.z - cosYP * pinchStep);
            }
          }
          lastPinchDist = curPinchDist;
          return;
        }
      }
      if (!dragInfo || dragInfo.pointerId !== e.pointerId) {
        var hit = pickProjectedItemAtClientPoint(e.clientX, e.clientY);
        var nextHov = hit ? hit.target : null;
        if (nextHov && !isSamePickTarget(hoveredTarget, nextHov)) {
          worldConfig.heartbeatStartSec = worldConfig.timeSec || (typeof performance !== 'undefined' ? performance.now() / 1000 : 0);
        }
        hoveredTarget = nextHov;
        hudCanvas.style.cursor = moveMode.active ? 'crosshair' : (hoveredTarget ? 'pointer' : (cameraMode === 'walk' ? 'grab' : 'move'));
        onHoverTarget(hoveredTarget, hit);
        return;
      }
      if (dragInfo.moveGroundDrag && moveMode.active && moveMode.phase === 'editing' && moveMode.target) {
        var seedYDrag = computeTerrainElevation(moveMode.target.x, moveMode.target.z);
        var hitDrag = raycastClientToGround(e.clientX, e.clientY, seedYDrag);
        if (hitDrag) {
          moveMode.target.x = hitDrag.x;
          moveMode.target.z = hitDrag.z;
          dragInfo.moved = true;
          emitMoveModeState();
          scheduleTransformPreview(false);
        }
        return;
      }
      if (hoveredTarget) {
        hoveredTarget = null;
        onHoverTarget(null, null);
      }
      var dx = e.clientX - dragInfo.lastX;
      var dy = e.clientY - dragInfo.lastY;
      dragInfo.lastX = e.clientX;
      dragInfo.lastY = e.clientY;
      if (Math.hypot(e.clientX - dragInfo.startX, e.clientY - dragInfo.startY) > 4) {
        if (!dragInfo.moved) {
          if (lens) closeLens();
          inspectedId = '';
          onSceneMotion();
        }
        dragInfo.moved = true;
      }

      if (cameraMode === 'walk') {
        walkState.yawRad += dx * 0.0045;
        walkState.pitchRad = clamp(walkState.pitchRad - dy * 0.0038, -1.48, 1.48);
      } else if (e.shiftKey || dragInfo.button === 2) {
        // Orbit isometric angle
        isoState.yawRad -= dx * 0.0065;
        isoState.pitchRad = clamp(isoState.pitchRad + dy * 0.0045, 0.25, 1.28);
      } else {
        // Pan across the isometric tabletop along camera right & forward ground vectors
        var metersPerPx = (isoState.orthoHalfH * 2) / Math.max(320, hudCanvas.clientHeight || 560);
        var cosY = Math.cos(isoState.yawRad), sinY = Math.sin(isoState.yawRad);
        var panRightX = cosY, panRightZ = sinY;
        var panFwdX = sinY, panFwdZ = -cosY;
        var elevComp = 1.0 / Math.max(0.35, Math.sin(isoState.pitchRad));
        isoState.targetX = clamp(isoState.targetX - dx * metersPerPx * panRightX + dy * metersPerPx * panFwdX * elevComp, 2, 118);
        isoState.targetZ = clamp(isoState.targetZ - dx * metersPerPx * panRightZ + dy * metersPerPx * panFwdZ * elevComp, 0, 58);
      }
      sceneChanged = true;
    });

    function clearTouchPointer(pointerId) {
      if (activeTouches[pointerId]) {
        delete activeTouches[pointerId];
        if (Object.keys(activeTouches).length < 2) {
          lastPinchDist = 0;
        }
      }
    }

    var free3dAudioCtx = null;
    function playFree3dTone(freqHz, durSec, type) {
      try {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!free3dAudioCtx) free3dAudioCtx = new Ctx();
        if (free3dAudioCtx.state === 'suspended') free3dAudioCtx.resume();
        var now = free3dAudioCtx.currentTime;
        var osc = free3dAudioCtx.createOscillator();
        var gain = free3dAudioCtx.createGain();
        osc.type = type || 'triangle';
        osc.frequency.setValueAtTime(freqHz, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.16, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + (durSec || 0.38));
        osc.connect(gain);
        gain.connect(free3dAudioCtx.destination);
        osc.start(now);
        osc.stop(now + (durSec || 0.38) + 0.02);
      } catch (_e) {}
    }

    function tryAtelieInteractiveClick(clientX, clientY) {
      if (!lastViewProj || !hudCanvas || moveMode.active) return false;
      var rect = hudCanvas.getBoundingClientRect();
      var sx = clientX - rect.left, sy = clientY - rect.top;
      var w = rect.width || 1280, h = rect.height || 720;
      var aCx = 63.75, aCz = 10.90, aYaw = 0.475;
      var aCos = Math.cos(aYaw), aSin = Math.sin(aYaw);
      var aY = computeTerrainElevation(aCx, aCz);
      function aWorld(lx, ly, lz) {
        return [aCx + lx * aCos - lz * aSin, aY + ly, aCz + lx * aSin + lz * aCos];
      }
      // 1) 4 colored Ateliê Slit Drum tongues (orange, yellow, green, blue) — clickable in BOTH standard 3D & Game Mode!
      var drumCenter = aWorld(-1.95, 0.945, -2.55);
      var drumDist = cameraMode === 'walk' ? Math.hypot(walkState.x - drumCenter[0], walkState.z - drumCenter[2]) : 0;
      if ((cameraMode === 'walk' && drumDist <= 6.2) || (cameraMode === 'isometric' && isoState.orthoHalfH <= 22)) {
        var bestTongue = -1, bestD = 32;
        for (var sdt = 0; sdt < 4; sdt++) {
          var tp = aWorld(-1.95 + (-0.255 + sdt * 0.17), 0.955, -2.55);
          var prT = projectWorldToScreen(lastViewProj, tp[0], tp[1], tp[2], w, h);
          if (prT && prT.visible) {
            var dPx = Math.hypot(prT.x - sx, prT.y - sy);
            if (dPx < bestD) { bestD = dPx; bestTongue = sdt; }
          }
        }
        if (bestTongue >= 0) {
          var drumFreqs = [293.66, 349.23, 440.0, 523.25];
          playFree3dTone(drumFreqs[bestTongue], 0.42, 'sine');
          if (typeof window !== 'undefined' && window.dispatchEvent) {
            window.dispatchEvent(new CustomEvent('paraiso:atelier-drum-hit', { detail: { tongueIndex: bestTongue } }));
          }
          return true;
        }
      }
      // 2) Glowing Mother Mandala on Ateliê SW wall — clickable in BOTH standard 3D & Game Mode!
      var mCenter = aWorld(-0.85, 1.56, 3.64);
      var mRim = aWorld(-0.85 + 0.88, 1.56, 3.64);
      var mDist = cameraMode === 'walk' ? Math.hypot(walkState.x - mCenter[0], walkState.z - mCenter[2]) : 0;
      if ((cameraMode === 'walk' && mDist <= 7.5) || (cameraMode === 'isometric' && isoState.orthoHalfH <= 22)) {
        var prC = projectWorldToScreen(lastViewProj, mCenter[0], mCenter[1], mCenter[2], w, h);
        var prR = projectWorldToScreen(lastViewProj, mRim[0], mRim[1], mRim[2], w, h);
        if (prC && prC.visible && prR && prR.visible) {
          var radPx = Math.max(24, Math.hypot(prR.x - prC.x, prR.y - prC.y) * 1.08);
          if (Math.hypot(prC.x - sx, prC.y - sy) <= radPx) {
            playFree3dTone(392.0, 0.32, 'triangle');
            if (typeof window !== 'undefined' && window.dispatchEvent) {
              wallMandala3dOverride = null;
              wallMandala3dVel = Math.min(9.0, Math.max(wallMandala3dVel + 3.4, 4.8));
              sceneChanged = true;
              window.dispatchEvent(new CustomEvent('paraiso:atelier-mandala-touch'));
            }
            return true;
          }
        }
      }
      return false;
    }

    hudCanvas.addEventListener('pointerup', function (e) {
      clearTouchPointer(e.pointerId);
      if (!dragInfo || dragInfo.pointerId !== e.pointerId) return;
      var wasMoved = dragInfo.moved;
      var pressedTarget = dragInfo.pressedTarget;
      var wasMoveGroundDrag = Boolean(dragInfo.moveGroundDrag);
      dragInfo = null;
      if (seeking || wasMoved) sceneChanged = true;
      if (wasMoveGroundDrag) {
        scheduleTransformPreview(true);
        return;
      }
      if (!wasMoved) {
        if (tryAtelieInteractiveClick(e.clientX, e.clientY)) return;
        var picked = pressedTarget || pickAtClientPoint(e.clientX, e.clientY);
        if (picked && !recognizedHudItems.some(function (p) { return p.target === picked; })) return;
        if (moveMode.active && moveMode.phase === 'pick') {
          if (picked) grabMoveTarget(picked);
          return;
        }
        if (picked && seeking) {
          var hit = projectedItems.find(function (p) { return p.target === picked; });
          if (hit && picked.grupo_id === 'insetos') lockLens(hit);
        } else if (picked) {
          if (picked.type === 'plant') onSelectPlant(picked.id, picked.pinIndex);
          else if (picked.type === 'bio') onSelectBio(picked.id);
          else if (picked.type === 'structure') onSelectStructure(picked.id);
        }
      }
    });

    hudCanvas.addEventListener('pointercancel', function (e) {
      clearTouchPointer(e.pointerId);
      if (dragInfo && dragInfo.pointerId === e.pointerId) {
        dragInfo = null;
        sceneChanged = true;
      }
    });

    hudCanvas.addEventListener('pointerleave', function () {
      pointerLocal = null;
      if (!dragInfo) {
        hoveredTarget = null;
        onHoverTarget(null, null);
      }
    });

    hudCanvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    hudCanvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      // Normalize trackpad/mouse wheel delta across pixel/line/page modes and dampen high-frequency touch/trackpad streams
      var rawDy = e.deltaMode === 1 ? e.deltaY * 16 : (e.deltaMode === 2 ? e.deltaY * 100 : e.deltaY);
      var clampedDy = clamp(rawDy, -50, 50);
      if (Math.abs(clampedDy) < 0.05) return;
      if (lens) return zoomLoupe(-clampedDy);
      if (moveMode.active && moveMode.phase === 'editing' && moveMode.target && e.altKey) {
        rotateMoveTarget(clampedDy > 0 ? 5 : -5);
        return;
      }
      hoveredTarget = null;
      onHoverTarget(null, null);
      onSceneMotion();
      if (arenaConfinement) {
        // Lock mouse wheel so player doesn't accidentally zoom/scroll outside the active Mandala Arena!
        return;
      }
      if (cameraMode === 'isometric') {
        var zoomRate = e.ctrlKey ? 0.0032 : 0.0014;
        isoState.orthoHalfH = clamp(isoState.orthoHalfH * Math.exp(clampedDy * zoomRate), 3.2, 48.0);
      } else {
        var sinY = Math.sin(walkState.yawRad), cosY = Math.cos(walkState.yawRad);
        var stepM = -clampedDy * (e.ctrlKey ? 0.020 : 0.011);
        applyWalkerMove(walkState.x + sinY * stepM, walkState.z - cosY * stepM);
      }
    }, { passive: false });

    window.addEventListener('keydown', function (e) {
      if (!isRunning) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (typeof document !== 'undefined' && document.querySelector && document.querySelector('dialog[open]')) return;

      if (cameraMode === 'walk' && e.code === 'KeyL') {
        e.preventDefault();
        if (!e.repeat) toggleLoupe();
        return;
      }
      if (lens && ['+', '=', '-'].includes(e.key)) {
        e.preventDefault();
        zoomLoupe(e.key === '-' ? -1 : 1);
        return;
      }
      // [M] shortcut: Move & Rotate any tree, flower, fruit, organism, or drawn 3D structure! (Disabled in Game Mode)
      if (e.code === 'KeyM') {
        if (typeof document !== 'undefined' && document.body && document.body.classList.contains('is-game-mode')) return;
        e.preventDefault();
        if (!moveMode.active) {
          enterMoveMode();
        } else if (moveMode.phase === 'editing') {
          commitMoveMode();
        } else {
          cancelMoveMode();
        }
        return;
      }

      if (moveMode.active) {
        if (e.code === 'Escape') {
          e.preventDefault();
          cancelMoveMode();
          return;
        }
        if (moveMode.phase === 'editing' && moveMode.target) {
          if (e.code === 'Enter') {
            e.preventDefault();
            commitMoveMode();
            return;
          }
          if (e.code === 'KeyQ' || e.code === 'BracketLeft') {
            e.preventDefault();
            rotateMoveTarget(e.shiftKey ? -5 : -15);
            return;
          }
          if (e.code === 'KeyE' || e.code === 'KeyR' || e.code === 'BracketRight') {
            e.preventDefault();
            rotateMoveTarget(e.shiftKey ? 5 : 15);
            return;
          }
          var stepM = e.shiftKey ? 0.05 : 0.25;
          var camYaw = cameraMode === 'walk' ? walkState.yawRad : isoState.yawRad;
          var fwdX = Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
          var rightX = Math.cos(camYaw), rightZ = Math.sin(camYaw);
          if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); nudgeMoveTarget(fwdX * stepM, fwdZ * stepM); return; }
          if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); nudgeMoveTarget(-fwdX * stepM, -fwdZ * stepM); return; }
          if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); nudgeMoveTarget(rightX * stepM, rightZ * stepM); return; }
          if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); nudgeMoveTarget(-rightX * stepM, -rightZ * stepM); return; }
        }
      }

      if (e.code === 'KeyR' && !moveMode.active && !(typeof document !== 'undefined' && document.body && document.body.classList.contains('is-game-mode'))) {
        // Spin the 3D Sculpted Ateliê Mother Mandala directly with [R] even outside Game Mode!
        var aCxR = 63.75, aCzR = 10.90, aYawR = 0.475;
        var aCosR = Math.cos(aYawR), aSinR = Math.sin(aYawR);
        var mWx = aCxR + (-0.85) * aCosR - 3.68 * aSinR;
        var mWz = aCzR + (-0.85) * aSinR + 3.68 * aCosR;
        var dMandala = cameraMode === 'walk'
          ? Math.hypot(walkState.x - mWx, walkState.z - mWz)
          : Math.hypot(isoState.targetX - mWx, isoState.targetZ - mWz);
        if (dMandala <= 6.2) {
          e.preventDefault();
          wallMandala3dOverride = null;
          wallMandala3dVel = Math.min(9.5, Math.max(wallMandala3dVel + 3.4, 4.8));
          sceneChanged = true;
          if (typeof window !== 'undefined' && window.dispatchEvent) {
            window.dispatchEvent(new CustomEvent('paraiso:atelier-mandala-touch'));
          }
          return;
        }
      }

      if (e.code === 'KeyE') {
        e.preventDefault();
        triggerInspectTarget(closestTarget);
        return;
      }

      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].indexOf(e.code) !== -1) {
        pressedKeys[e.code] = true;
        if (e.code.indexOf('Arrow') === 0) e.preventDefault();
        return;
      }

      if (cameraMode === 'walk') {
        if (e.code === 'PageUp' || e.code === 'BracketRight') {
          e.preventDefault();
          closeLens();
          var nextUp = walkState.floorLevel === 0 ? 2 : Math.min(3, walkState.floorLevel + 1);
          var jumpedUp = changeHouseFloor(walkState, nextUp);
          walkState.x = jumpedUp.x; walkState.z = jumpedUp.z; walkState.floorLevel = jumpedUp.floorLevel;
          walkState.eyeOffset = jumpedUp.eyeOffset; walkState.yawRad = jumpedUp.yawRad; walkState.pitchRad = jumpedUp.pitchRad;
          onFloorChange(walkState.floorLevel, jumpedUp.floorLabel);
          onStatusAnnounce('Subiu para: ' + jumpedUp.floorLabel);
        } else if (e.code === 'PageDown' || e.code === 'BracketLeft') {
          e.preventDefault();
          closeLens();
          var nextDn = walkState.floorLevel <= 1 ? 0 : (walkState.floorLevel - 1);
          var jumpedDn = changeHouseFloor(walkState, nextDn);
          walkState.x = jumpedDn.x; walkState.z = jumpedDn.z; walkState.floorLevel = jumpedDn.floorLevel;
          walkState.eyeOffset = jumpedDn.eyeOffset; walkState.yawRad = jumpedDn.yawRad; walkState.pitchRad = jumpedDn.pitchRad;
          onFloorChange(walkState.floorLevel, jumpedDn.floorLabel);
          onStatusAnnounce('Desceu para: ' + jumpedDn.floorLabel);
        }
      } else if (cameraMode === 'isometric') {
        if (e.code === 'KeyQ') isoState.yawRad -= Math.PI / 8;
        else if (e.code === 'KeyR') isoState.yawRad += Math.PI / 8;
      }
    });

    function resetInput() {
      pressedKeys = {};
      virtualMove.forward = virtualMove.strafe = virtualMove.turn = 0;
      activeTouches = {};
      dragInfo = null;
      lastPinchDist = 0;
    }
    window.addEventListener('blur', resetInput);
    document.addEventListener('visibilitychange', function () { if (document.hidden) resetInput(); });

    window.addEventListener('keyup', function (e) {
      delete pressedKeys[e.code];
    });

    return {
      start: function () {
        if (isRunning) return;
        isRunning = true;
        sceneChanged = true;
        lastFrameMs = lastDrawMs = 0;
        rafId = window.requestAnimationFrame(drawFrame);
      },
      stop: function () {
        closeLens();
        isRunning = false;
        pressedKeys = {};
        virtualMove.forward = 0;
        virtualMove.strafe = 0;
        virtualMove.turn = 0;
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      isRunning: function () {
        return isRunning;
      },
      setMode: function (mode) {
        closeLens();
        inspectedId = '';
        cameraMode = mode === 'walk' ? 'walk' : 'isometric';
        resetInput();
        onStatusAnnounce(
          cameraMode === 'walk'
            ? 'Modo Caminhar em 1ª Pessoa ativado — use W A S D, setas ou os botões na tela para caminhar pelo terreno'
            : 'Modo Diorama 3D Isométrico ativado — arraste para mover, Shift+arraste ou girar 45° para rotacionar'
        );
      },
      getMode: function () {
        return cameraMode;
      },
      rotateIsometricBy: function (deltaRad) {
        isoState.yawRad += deltaRad;
      },
      zoomIsometricBy: function (factor) {
        isoState.orthoHalfH = clamp(isoState.orthoHalfH * factor, 3.2, 48.0);
        sceneChanged = true;
      },
      setCutawayFloor: function (mode) {
        var allowed = ['auto', 'roof', 'loft', 'main', 'porao'];
        cutawayFloorMode = allowed.indexOf(mode) >= 0 ? mode : 'auto';
        if (cameraMode === 'isometric' && (cutawayFloorMode === 'loft' || cutawayFloorMode === 'main' || cutawayFloorMode === 'porao')) {
          var hDist = Math.hypot(isoState.targetX - HOUSE_ORIGIN_X, isoState.targetZ - HOUSE_ORIGIN_Z);
          if (hDist > 9.5) {
            isoState.targetX = HOUSE_ORIGIN_X;
            isoState.targetZ = HOUSE_ORIGIN_Z;
          }
          var wantZoom = cutawayFloorMode === 'porao' ? 5.6 : (cutawayFloorMode === 'main' ? 8.8 : 12.6);
          if (isoState.orthoHalfH > wantZoom + 2.5) isoState.orthoHalfH = wantZoom;
        }
        sceneChanged = true;
        return cutawayFloorMode;
      },
      getCutawayFloor: function () {
        return cutawayFloorMode;
      },
      getIsometricZoomHalfH: function () {
        return isoState.orthoHalfH;
      },
      getIsometricFocus: function () {
        return {
          x: Math.round(isoState.targetX * 10) / 10,
          z: Math.round(isoState.targetZ * 10) / 10,
          orthoHalfH: isoState.orthoHalfH,
          zoomHalfH: isoState.orthoHalfH,
          yawRad: isoState.yawRad
        };
      },
      resetIsometric: function () {
        isoState.targetX = 88.5;
        isoState.targetZ = 21.0;
        isoState.yawRad = -0.62;
        isoState.pitchRad = 0.62;
        isoState.orthoHalfH = 22.5;
      },
      lookAtSun: function () {
        if (cameraMode !== 'walk') return false;
        resetInput();
        closeLens();
        var sun = computeSunState(worldConfig.sunHour, worldConfig.solarDate);
        walkState.yawRad = Math.atan2(sun.dir[0], -sun.dir[2]);
        walkState.pitchRad = clamp(Math.asin(sun.dir[1]), -1.48, 1.48);
        return !sun.isNight;
      },
      getWalkPosition: function () {
        var surf = resolveWalkerSurface(walkState);
        return {
          x: walkState.x,
          z: walkState.z,
          yawRad: walkState.yawRad,
          pitchRad: walkState.pitchRad,
          floorLevel: walkState.floorLevel || 0,
          floorLabel: surf.floorLabel,
          elevation: surf.y
        };
      },
      setHouseFloor: function (targetFloor) {
        closeLens();
        cameraMode = 'walk';
        var jumped = changeHouseFloor(walkState, targetFloor);
        walkState.x = jumped.x;
        walkState.z = jumped.z;
        walkState.floorLevel = jumped.floorLevel;
        walkState.eyeOffset = jumped.eyeOffset;
        walkState.yawRad = jumped.yawRad;
        walkState.pitchRad = jumped.pitchRad;
        onFloorChange(walkState.floorLevel, jumped.floorLabel);
        onStatusAnnounce('Andar ativo: ' + jumped.floorLabel);
        return jumped;
      },
      focusWorldPoint: function (xm, zm, zoomHalfH, fourthArg) {
        if (lens) closeLens();
        var isRawObs = Boolean(fourthArg && (fourthArg.grupo_id !== undefined || fourthArg.foto_url !== undefined));
        var opts = (!isRawObs && fourthArg && typeof fourthArg === 'object') ? fourthArg : {};
        var observation = isRawObs ? fourthArg : (opts.observation || null);
        var nx = clamp(Number(xm) || 88, 6, 116.5);
        var nz = clamp(Number(zm) || 22, 3, 57.5);
        inspectedId = observation && observation.id || '';
        inspectUntil = animationTime + 2;
        sceneChanged = true;
        var live = inspectedId && meshCache && meshCache.pickTargets.find(function (t) {
          return t.type === 'bio' && t.id === inspectedId && t.bodyY !== undefined;
        });
        if (live) { nx = live.x; nz = live.z; }
        isoState.targetX = nx;
        isoState.targetZ = nz;
        if (zoomHalfH) {
          isoState.orthoHalfH = clamp(zoomHalfH, 3.2, 48);
        } else if (opts.syncBothModes) {
          isoState.orthoHalfH = Math.min(isoState.orthoHalfH, 10.2);
        }
        if (cameraMode === 'walk' || opts.syncBothModes) {
          var prevFl = walkState.floorLevel || 0;
          if (opts.walkPose && Number.isFinite(Number(opts.walkPose.x)) && Number.isFinite(Number(opts.walkPose.z))) {
            inspectedId = '';
            walkState.x = clamp(Number(opts.walkPose.x), 4, 116.8);
            walkState.z = clamp(Number(opts.walkPose.z), 2.5, 57.6);
            walkState.floorLevel = Number(opts.walkPose.floorLevel) || 0;
            walkState.yawRad = Number.isFinite(Number(opts.walkPose.yawRad))
              ? Number(opts.walkPose.yawRad)
              : Math.atan2(nx - walkState.x, -(nz - walkState.z));
            walkState.pitchRad = Number.isFinite(Number(opts.walkPose.pitchRad)) ? Number(opts.walkPose.pitchRad) : -0.05;
          } else {
            // Frame the rendered observation, or stand back facing trees and structures.
            var kind = observation && nature && nature.kindOf && nature.kindOf(observation);
            walkState.floorLevel = kind && worldConfig.layerState.structures !== false ? wildlifeLevel(nx, nz) : 0;
            if (kind) {
              var offset = kind === 'dog' ? 1.42 : 0.98;
              walkState.x = clamp(nx - offset, 4, 116.8);
              walkState.z = clamp(nz + offset, 2.5, 57.6);
            } else {
              var standDist = Math.max(1.6, Number(opts.standDistanceM) || 2.8);
              walkState.x = clamp(nx - standDist * 0.68, 4, 116.8);
              walkState.z = clamp(nz + standDist * 0.74, 2.5, 57.6);
            }
            var surfW = resolveWalkerSurface(walkState);
            walkState.eyeOffset = surfW.eyeOffset;
            walkState.yawRad = Math.atan2(nx - walkState.x, -(nz - walkState.z));
            if (kind) {
              var ground = resolveWalkerFloorY(walkState.x, walkState.z);
              var height = kind === 'bird' ? 1.52 : kind === 'dog' ? 0.46 : kind === 'toad' || kind === 'shelf' || kind === 'mushroom' ? 0.2 : 1.10;
              var aimY = live ? (kind === 'dog' ? live.bodyY + 0.42 : live.bodyY) : computeTerrainElevation(nx, nz) + height;
              walkState.pitchRad = Math.atan2(aimY - ground - walkState.eyeOffset,
                Math.hypot(nx - walkState.x, nz - walkState.z));
            } else {
              walkState.pitchRad = -0.06;
              if (isSpecimen(live)) {
                focusedSpecimen = live;
                frameSpecimen(meshCache, live);
              }
            }
          }
          var surfF = resolveWalkerSurface(walkState);
          walkState.eyeOffset = surfF.eyeOffset;
          if (cameraMode === 'walk' && prevFl !== walkState.floorLevel) {
            onFloorChange(walkState.floorLevel, surfF.floorLabel);
          }
        }
      },
      teleportWalkPreset: function (presetId) {
        closeLens();
        inspectedId = '';
        var pr = WALK_PRESETS.find(function (p) { return p.id === presetId; }) || WALK_PRESETS[0];
        cameraMode = 'walk';
        walkState.x = pr.x;
        walkState.z = pr.z;
        walkState.floorLevel = pr.floorLevel || 0;
        var surf = resolveWalkerSurface(walkState);
        walkState.eyeOffset = surf.eyeOffset;
        walkState.yawRad = (pr.yawDeg * Math.PI) / 180;
        walkState.pitchRad = (pr.pitchDeg * Math.PI) / 180;
        onFloorChange(walkState.floorLevel, surf.floorLabel);
        onStatusAnnounce('Caminhando a partir de: ' + pr.label);
      },
      setVirtualMove: function (fwd, str, trn) {
        virtualMove.forward = fwd || 0;
        virtualMove.strafe = str || 0;
        virtualMove.turn = trn || 0;
      },
      setCreatureProfile: function (profile) {
        if (!profile) {
          creatureProfile = null;
          creatureEyeY = null;
          creatureJumpY = 0;
          creatureJumpVy = 0;
          creatureClimbY = 0;
          creatureIsClimbing = false;
          creatureVertInput = 0;
          walkState.eyeOffset = 1.70;
          walkGroundYSmoothed = null;
          mayaRide.active = false;
          mayaRide.arrived = false;
        } else {
          var nextEye = Math.max(0.018, Number(profile.eyeHeightM) || walkState.eyeOffset);
          creatureEyeY = nextEye;
          creatureJumpY = 0;
          creatureJumpVy = 0;
          creatureVertInput = 0;
          mayaRide.active = false;
          mayaRide.arrived = false;
          if (profile.canClimb) {
            creatureClimbY = computeDomeBedSupportY(walkState.x, walkState.z);
            creatureIsClimbing = false;
            walkState.pitchRad = clamp(walkState.pitchRad, -0.35, 0.12);
          } else {
            creatureClimbY = 0;
            creatureIsClimbing = false;
          }
          walkGroundYSmoothed = null;
          if (profile.outfit) {
            explorerOutfit = String(profile.outfit);
          }
          if ((profile.id === 'explorer' || profile.id === 'ant') && !worldConfig.companionCritters) {
            worldConfig.companionCritters = true;
            meshDirty = true;
          }
          creatureProfile = Object.assign({}, profile);
        }
        sceneChanged = true;
      },
      setExplorerOutfit: function (outfitId) {
        var valid = {
          'bear-jacket': true,
          scout: true,
          'crochet-bear': true,
          'red-jacket': true,
          builder: true,
          'helmet-stripes': true,
          stargazer: true
        };
        explorerOutfit = valid[outfitId] ? outfitId : 'bear-jacket';
        if (creatureProfile && creatureProfile.id === 'explorer') {
          creatureProfile.outfit = explorerOutfit;
        }
        sceneChanged = true;
        return explorerOutfit;
      },
      getExplorerOutfit: function () { return explorerOutfit; },
      getExplorerTopology: function () { return Object.assign({}, explorerTopo); },
      getSpatialState: function () {
        var fY = resolveWalkerFloorY(walkState.x, walkState.z);
        var ce = resolveCeilingHeight(walkState.x, walkState.z, walkState.floorLevel || 0, fY);
        var ed = detectDropEdge(walkState.x, walkState.z, walkState.floorLevel || 0, (creatureProfile && creatureProfile.id === 'ant') ? 0.03 : 0.22);
        return {
          x: walkState.x, z: walkState.z, floorLevel: walkState.floorLevel || 0,
          floorY: fY, ceilingY: ce.ceilingY, clearanceM: ce.clearanceM, ceilingKind: ce.kind,
          ceilingBlocked: Boolean(explorerTopo.ceilingBlocked),
          nearEdge: ed.nearEdge, steepEdge: ed.steepEdge, dropM: ed.dropM
        };
      },
      setVerticalInput: function (dir) {
        creatureVertInput = dir > 0 ? 1 : (dir < 0 ? -1 : 0);
        if (creatureVertInput !== 0) sceneChanged = true;
      },
      setShowConstellations: function (on) {
        showConstellations = Boolean(on);
        sceneChanged = true;
        return showConstellations;
      },
      setOpticalZoom: function (z) {
        opticalZoom = clamp(Number(z) || 1.0, 1.0, 6.0);
        if (opticalZoom <= 1.05) opticsTargetLockId = '';
        sceneChanged = true;
        return opticalZoom;
      },
      toggleOpticsTargetLock: function () {
        if (opticsTargetLockId) {
          opticsTargetLockId = '';
          sceneChanged = true;
          return { locked: false, id: '', label: '' };
        }
        if (!meshCache || !Array.isArray(meshCache.animals)) return { locked: false, id: '', label: '' };
        var w = (hudCanvas && hudCanvas.clientWidth) || 1280;
        var h = (hudCanvas && hudCanvas.clientHeight) || 720;
        var best = null, bestScore = Infinity;
        for (var ai = 0; ai < meshCache.animals.length; ai++) {
          var an = meshCache.animals[ai];
          if (!an || an.hidden || an.isPlayerAvatar || an.mode === 'explorer') continue;
          var tg = meshCache.pickTargets[an.target];
          if (!tg || !tg.id) continue;
          var dist3d = cameraMode === 'walk'
            ? Math.hypot(an.x - walkState.x, an.z - walkState.z)
            : Math.hypot(an.x - isoState.targetX, an.z - isoState.targetZ);
          if (dist3d > 65) continue;
          var pr = lastViewProj ? projectWorldToScreen(lastViewProj, an.x, an.y + 0.12, an.z, w, h) : null;
          var screenBias = (pr && pr.w > 0 && pr.x >= -80 && pr.x <= w + 80 && pr.y >= -80 && pr.y <= h + 80)
            ? (Math.hypot(pr.x - w * 0.5, pr.y - h * 0.5) / Math.max(1, w * 0.5))
            : 2.8;
          // Strongly prefer birds near screen center when bird-watching through binoculars!
          var kindFactor = an.kind === 'bird' ? 0.55 : 1.0;
          var score = (screenBias * 16 + dist3d * 0.35) * kindFactor;
          if (score < bestScore) {
            bestScore = score;
            best = tg;
          }
        }
        if (!best && closestTarget && closestTarget.type === 'bio') {
          best = closestTarget;
        }
        if (!best) return { locked: false, id: '', label: '' };
        opticsTargetLockId = best.id;
        sceneChanged = true;
        return { locked: true, id: best.id, label: best.label || best.id };
      },
      clearOpticsTargetLock: function () {
        opticsTargetLockId = '';
        sceneChanged = true;
      },
      getOpticsTargetLock: function () {
        if (!opticsTargetLockId || !meshCache || !Array.isArray(meshCache.pickTargets)) {
          return { locked: false, id: '', label: '' };
        }
        var found = meshCache.pickTargets.find(function (t) { return t && t.id === opticsTargetLockId; });
        return found ? { locked: true, id: found.id, label: found.label || found.id } : { locked: false, id: '', label: '' };
      },
      setSuppressedHudTargetId: function (targetId) {
        suppressedHudTargetId = String(targetId || '');
        sceneChanged = true;
      },
      perchAt: function (wx, liftAboveGroundM, wz) {
        if (Number.isFinite(Number(wx)) && Number.isFinite(Number(wz))) {
          walkState.x = clamp(Number(wx), 4, 116.8);
          walkState.z = clamp(Number(wz), 2.5, 57.6);
        }
        walkGroundYSmoothed = null;
        creatureJumpY = clamp(Number(liftAboveGroundM) || 0.4, 0.02, 12.0);
        creatureJumpVy = 0;
        creatureVertInput = 0;
        perchRestActive = true;
        thirdPersonMode = true;
        sceneChanged = true;
        return true;
      },
      isPerched: function () {
        return Boolean(perchRestActive);
      },
      getSkyInfo: function () {
        var sun = (meshCache && meshCache.sun) || computeSunState(worldConfig.sunHour, worldConfig.solarDate);
        var moon = computeMoonState(sun, worldConfig.solarDate);
        return {
          sunHour: sun.hour,
          elevationDeg: sun.elevationDeg,
          moonPhase: moon.phase,
          moonLabel: moon.label,
          showConstellations: showConstellations,
          constellations: CONSTELLATIONS.map(function (c) { return { id: c.id, en: c.en, pt: c.pt, tip: c.tip }; })
        };
      },
      captureSnapshotDataUrl: function (maxW, maxH) {
        try {
          if (!glCanvas || !gl || !triProg) return '';
          var dims = resizeCanvases();
          var cam = computeViewProj(dims.cssW / dims.cssH);
          var sun = (meshCache && meshCache.sun) || computeSunState(worldConfig.sunHour, worldConfig.solarDate);
          gl.viewport(0, 0, glCanvas.width, glCanvas.height);
          gl.clearColor(sun.skyBg[0], sun.skyBg[1], sun.skyBg[2], 1.0);
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          drawSky(sun, dims.cssW / dims.cssH, cam);
          gl.useProgram(triProg);
          gl.bindBuffer(gl.ARRAY_BUFFER, triBuf);
          var st = 11 * 4;
          gl.enableVertexAttribArray(triLoc.aPos);
          gl.vertexAttribPointer(triLoc.aPos, 3, gl.FLOAT, false, st, 0);
          gl.enableVertexAttribArray(triLoc.aNormal);
          gl.vertexAttribPointer(triLoc.aNormal, 3, gl.FLOAT, false, st, 3 * 4);
          gl.enableVertexAttribArray(triLoc.aColor);
          gl.vertexAttribPointer(triLoc.aColor, 4, gl.FLOAT, false, st, 6 * 4);
          gl.enableVertexAttribArray(triLoc.aMatFlag);
          gl.vertexAttribPointer(triLoc.aMatFlag, 1, gl.FLOAT, false, st, 10 * 4);
          gl.uniformMatrix4fv(triLoc.uViewProj, false, cam.viewProj);
          gl.uniform3fv(triLoc.uEye, cam.eye);
          gl.uniform3fv(triLoc.uSunDir, sun.dir);
          gl.uniform3fv(triLoc.uSunColor, sun.sunColor);
          gl.uniform1f(triLoc.uNightBlend, sun.nightBlend);
          drawTriangles(cam.viewProj);
          var tw = Math.min(360, Number(maxW) || 320);
          var th = Math.min(240, Number(maxH) || 200);
          var off = document.createElement('canvas');
          off.width = tw; off.height = th;
          var octx = off.getContext('2d');
          octx.drawImage(glCanvas, 0, 0, tw, th);
          return off.toDataURL('image/jpeg', 0.65);
        } catch (_) {
          return '';
        }
      },
      jump: function () {
        if (cameraMode !== 'walk' && cameraMode !== 'isometric') return false;
        var prof = creatureProfile;
        if (prof && prof.canJump === false) return false;
        var vy = (prof && Number(prof.jumpVelocity)) || 4.8;
        if (prof && prof.canFly) {
          creatureJumpVy = Math.min(4.2, Math.max(2.6, vy));
          sceneChanged = true;
          return true;
        }
        if (creatureJumpY <= 0.04 || creatureIsClimbing) {
          if (prof && prof.id === 'explorer' && !creatureIsClimbing && explorerJumpAnim.windupSec <= 0) {
            // Brief anticipation crouch (~85ms) before springing skyward for organic humanoid jump!
            explorerJumpAnim.windupSec = 0.085;
            explorerJumpAnim.windupVy = vy;
            explorerJumpAnim.landPulse = 0;
            sceneChanged = true;
            return true;
          }
          creatureJumpVy = vy;
          if (creatureIsClimbing) {
            creatureClimbY = Math.max(0, creatureClimbY - 0.05);
            creatureIsClimbing = false;
          }
          sceneChanged = true;
          return true;
        }
        return false;
      },
      getVerticalState: function () {
        return { jumpY: creatureJumpY, climbY: creatureClimbY, isClimbing: creatureIsClimbing };
      },
      getMayaWorldPose: function () {
        if (meshCache && Array.isArray(meshCache.animals)) {
          for (var mi = 0; mi < meshCache.animals.length; mi++) {
            var ma = meshCache.animals[mi];
            if (ma && ma.mode === 'dog') {
              return {
                found: true,
                x: ma.x,
                y: ma.y,
                z: ma.z,
                yawRad: ma.yaw || 0,
                headX: ma.x + Math.sin(ma.yaw || 0) * 0.22,
                headY: ma.y + 0.56,
                headZ: ma.z - Math.cos(ma.yaw || 0) * 0.22,
                activity: mayaLastActivity || ma.activity || '',
                summonActive: mayaSummon.active,
                arrived: mayaSummon.arrived,
                distM: Math.round(Math.hypot(walkState.x - ma.x, walkState.z - ma.z))
              };
            }
          }
        }
        return { found: false, x: 76.15, y: computeTerrainElevation(76.15, 10.65), z: 10.65, yawRad: 0, headX: 76.15, headY: computeTerrainElevation(76.15, 10.65) + 0.56, headZ: 10.65, activity: '', summonActive: false, arrived: false, distM: 0 };
      },
      summonMaya: function () {
        mayaSummon.active = true;
        mayaSummon.arrived = false;
        mayaSummon.headNodSec = 1.6;
        sceneChanged = true;
        return true;
      },
      getStoneWalkways: function () {
        return STONE_WALKWAY_POLYLINES.slice();
      },
      setThirdPersonMode: setThirdPersonMode,
      getThirdPersonMode: function () { return thirdPersonMode; },
      startMayaRide: function (destX, destZ) {
        var mp = null;
        if (meshCache && Array.isArray(meshCache.animals)) {
          for (var mi = 0; mi < meshCache.animals.length; mi++) {
            if (meshCache.animals[mi] && meshCache.animals[mi].mode === 'dog') {
              mp = meshCache.animals[mi];
              break;
            }
          }
        }
        var sx = mp ? mp.x : walkState.x;
        var sz = mp ? mp.z : walkState.z;
        var tx = clamp(Number(destX) || 84.5, 4, 116.8);
        var tz = clamp(Number(destZ) || 25.0, 2.5, 57.6);
        var dist = Math.hypot(tx - sx, tz - sz);
        // Stop Maya right beside the destination so the player lands facing it cleanly
        var standDist = Math.min(1.6, dist * 0.25);
        var stopX = dist > 0.4 ? tx - ((tx - sx) / dist) * standDist : tx;
        var stopZ = dist > 0.4 ? tz - ((tz - sz) / dist) * standDist : tz;
        mayaRide.active = true;
        mayaRide.startX = sx;
        mayaRide.startZ = sz;
        mayaRide.destX = stopX;
        mayaRide.destZ = stopZ;
        mayaRide.progress = 0;
        mayaRide.durationSec = clamp(dist / 5.2, 2.6, 6.2);
        mayaRide.lookOffsetRad = 0;
        mayaRide.headingRad = Math.atan2(tx - sx, -(tz - sz));
        mayaRide.arrived = false;
        cameraMode = 'walk';
        walkState.floorLevel = 0;
        walkState.x = sx;
        walkState.z = sz;
        walkState.yawRad = mayaRide.headingRad;
        walkState.pitchRad = -0.06;
        creatureJumpY = 0;
        creatureJumpVy = 0;
        creatureClimbY = 0;
        creatureIsClimbing = false;
        sceneChanged = true;
        return { active: true, durationSec: mayaRide.durationSec };
      },
      stopMayaRide: function () {
        if (!mayaRide.active) return false;
        mayaRide.active = false;
        mayaRide.arrived = false;
        walkState.yawRad = mayaRide.headingRad + mayaRide.lookOffsetRad;
        sceneChanged = true;
        return true;
      },
      getMayaRideState: function () {
        return {
          active: mayaRide.active,
          progress: mayaRide.progress,
          arrived: mayaRide.arrived,
          destX: mayaRide.destX,
          destZ: mayaRide.destZ
        };
      },
      triggerMayaAction: function (actionId, durationSec) {
        var id = String(actionId || '');
        if (!id || id === 'stop' || id === 'auto') {
          motionState.maya.overrideId = '';
          motionState.maya.overrideSec = 0;
          motionState.maya.circleAnchorX = null;
          motionState.maya.circleAnchorZ = null;
          sceneChanged = true;
          return true;
        }
        motionState.dance.active = false;
        motionState.mirror.active = false;
        if (worldConfig.reducedMotion) motionState.mirror.blend = 0;
        motionState.maya.overrideId = id;
        motionState.maya.actionId = id;
        motionState.maya.overrideSec = clamp(Number(durationSec) || 4.5, 1.0, 20.0);
        motionState.maya.phase = 0;
        motionState.maya.blend = worldConfig.reducedMotion ? 1.0 : Math.max(0.25, motionState.maya.blend);
        if (id === 'circle') {
          motionState.maya.circleAnchorX = null;
          motionState.maya.circleAnchorZ = null;
        }
        if (id === 'bark') motionState.maya.barkEventCount += 1;
        sceneChanged = true;
        return true;
      },
      triggerKidAction: function (actionId, durationSec) {
        var id = String(actionId || '');
        if (!id || id === 'stop' || id === 'auto') {
          motionState.kid.overrideId = '';
          motionState.kid.overrideSec = 0;
          sceneChanged = true;
          return true;
        }
        motionState.dance.active = false;
        motionState.mirror.active = false;
        if (worldConfig.reducedMotion) motionState.mirror.blend = 0;
        motionState.kid.overrideId = id;
        motionState.kid.actionId = id;
        motionState.kid.overrideSec = clamp(Number(durationSec) || 4.5, 1.0, 20.0);
        motionState.kid.phase = 0;
        motionState.kid.blend = worldConfig.reducedMotion ? 1.0 : Math.max(0.25, motionState.kid.blend);
        sceneChanged = true;
        return true;
      },
      triggerAntAction: function (actionId, durationSec) {
        var id = String(actionId || '');
        if (!id || id === 'stop' || id === 'auto') {
          motionState.ant.overrideId = '';
          motionState.ant.overrideSec = 0;
          sceneChanged = true;
          return true;
        }
        motionState.dance.active = false;
        motionState.mirror.active = false;
        if (worldConfig.reducedMotion) motionState.mirror.blend = 0;
        motionState.ant.overrideId = id;
        motionState.ant.actionId = id;
        motionState.ant.overrideSec = clamp(Number(durationSec) || 4.5, 1.0, 20.0);
        motionState.ant.phase = 0;
        motionState.ant.blend = worldConfig.reducedMotion ? 1.0 : Math.max(0.25, motionState.ant.blend);
        sceneChanged = true;
        return true;
      },
      setMirrorYogaPose: function (poseObj, opts) {
        var o = opts || {};
        if (o.active === false || !poseObj) {
          motionState.mirror.active = false;
          motionState.mirror.poseObj = null;
          if (worldConfig.reducedMotion) motionState.mirror.blend = 0;
          refreshMirrorFrames();
          sceneChanged = true;
          return false;
        }
        motionState.mirror.active = true;
        motionState.mirror.species = o.species || 'all';
        motionState.mirror.poseObj = poseObj;
        if (Array.isArray(o.allPoses)) motionState.mirror.allPoses = o.allPoses;
        refreshMirrorFrames();
        motionState.mirror.blend = worldConfig.reducedMotion ? 1.0 : Math.max(0.2, motionState.mirror.blend);
        if (!worldConfig.companionCritters && isSpeciesMirrored('ant')) {
          worldConfig.companionCritters = true;
          meshDirty = true;
        }
        sceneChanged = true;
        return true;
      },
      setDanceMode: function (danceId, active) {
        var on = active !== undefined ? Boolean(active) : Boolean(danceId);
        if (!on || !danceId) {
          motionState.dance.active = false;
          motionState.dance.id = '';
          if (worldConfig.reducedMotion) motionState.dance.blend = 0;
          sceneChanged = true;
          return false;
        }
        motionState.maya.overrideId = '';
        motionState.kid.overrideId = '';
        motionState.ant.overrideId = '';
        motionState.dance.active = true;
        motionState.dance.id = String(danceId);
        motionState.dance.timeSec = 0;
        motionState.dance.blend = worldConfig.reducedMotion ? 1.0 : Math.max(0.25, motionState.dance.blend);
        if (!worldConfig.companionCritters) {
          worldConfig.companionCritters = true;
          meshDirty = true;
        }
        sceneChanged = true;
        return true;
      },
      getMotionState: function () {
        return {
          mayaAction: motionState.maya.overrideId || motionState.maya.actionId,
          mayaOverride: motionState.maya.overrideId,
          mayaBarkCount: motionState.maya.barkEventCount,
          kidAction: motionState.kid.overrideId || motionState.kid.actionId,
          antAction: motionState.ant.overrideId || motionState.ant.actionId,
          mirrorActive: motionState.mirror.active,
          mirrorSpecies: motionState.mirror.species,
          mirrorPoseId: motionState.mirror.poseObj ? motionState.mirror.poseObj.id : '',
          danceActive: motionState.dance.active,
          danceId: motionState.dance.id
        };
      },
      getCreatureProfile: function () {
        return creatureProfile ? Object.assign({}, creatureProfile) : null;
      },
      updateWorldState: function (partial) {
        var next = partial || {};
        if (next.triggerHeartbeat || (next.heartbeatToken && next.heartbeatToken !== worldConfig.heartbeatToken)) {
          worldConfig.heartbeatStartSec = worldConfig.timeSec || (typeof performance !== 'undefined' ? performance.now() / 1000 : 0);
        }
        Object.assign(worldConfig, next);
        if (!next.heartbeatToken && next.heartbeatToken === 0) {
          worldConfig.heartbeatStartSec = -99;
        }
        sceneChanged = true;
        if (Object.keys(next).some(function (k) {
          return !['reducedMotion', 'heartbeatToken', 'triggerHeartbeat', 'exploredPoint'].includes(k);
        })) meshDirty = true;
      },
      toggleLoupe: toggleLoupe,
      zoomLoupe: zoomLoupe,
      getClosestTarget: function () {
        return closestTarget;
      },
      enterMoveMode: enterMoveMode,
      nudgeMoveTarget: nudgeMoveTarget,
      rotateMoveTarget: rotateMoveTarget,
      setMoveTargetRotation: setMoveTargetRotation,
      resetMoveTarget: resetMoveTarget,
      commitMoveMode: commitMoveMode,
      cancelMoveMode: cancelMoveMode,
      getMoveModeState: function () {
        return { active: moveMode.active, phase: moveMode.phase, target: buildMovePayload(false) };
      },
      inspectClosestTarget: function () {
        return triggerInspectTarget(closestTarget);
      },
      getProjectedItems: function () {
        return projectedItems.slice();
      },
      projectWorldPoint: function (wx, wy, wz, cssW, cssH) {
        if (!lastViewProj) return null;
        var w = cssW || (hudCanvas ? hudCanvas.clientWidth : 1280) || 1280;
        var h = cssH || (hudCanvas ? hudCanvas.clientHeight : 720) || 720;
        var pr = projectWorldToScreen(lastViewProj, wx, wy, wz, w, h);
        return pr && pr.w > 0 ? { x: pr.x, y: pr.y, w: pr.w } : null;
      },
      getYogaSheetScreenRect: function (cssW, cssH) {
        if (!lastViewProj || cameraMode !== 'walk') return null;
        var w = cssW || (hudCanvas ? hudCanvas.clientWidth : 1280) || 1280;
        var h = cssH || (hudCanvas ? hudCanvas.clientHeight : 720) || 720;
        var bCx = 105.0, bCz = 10.0, bYaw = 0.05;
        var bY = computeTerrainElevation(bCx, bCz);
        var bCos = Math.cos(bYaw), bSin = Math.sin(bYaw);
        function sheetW(lx, ly, lz) {
          return [bCx + lx * bCos - lz * bSin, bY + ly, bCz + lx * bSin + lz * bCos];
        }
        var dSheet = Math.hypot(walkState.x - bCx, walkState.z - (bCz - 1.5));
        if (dSheet > 9.5) return null;
        var tl = sheetW(-1.24, 2.54, -3.82);
        var tr = sheetW(1.24, 2.54, -3.82);
        var br = sheetW(1.24, 0.88, -3.82);
        var bl = sheetW(-1.24, 0.88, -3.82);
        var pTL = projectWorldToScreen(lastViewProj, tl[0], tl[1], tl[2], w, h);
        var pTR = projectWorldToScreen(lastViewProj, tr[0], tr[1], tr[2], w, h);
        var pBR = projectWorldToScreen(lastViewProj, br[0], br[1], br[2], w, h);
        var pBL = projectWorldToScreen(lastViewProj, bl[0], bl[1], bl[2], w, h);
        if (!pTL || !pTR || !pBR || !pBL || pTL.w <= 0 || pTR.w <= 0 || pBR.w <= 0 || pBL.w <= 0) return null;
        var minX = Math.min(pTL.x, pTR.x, pBR.x, pBL.x);
        var maxX = Math.max(pTL.x, pTR.x, pBR.x, pBL.x);
        var minY = Math.min(pTL.y, pTR.y, pBR.y, pBL.y);
        var maxY = Math.max(pTL.y, pTR.y, pBR.y, pBL.y);
        var boxW = maxX - minX, boxH = maxY - minY;
        if (boxW < 40 || boxH < 40 || maxX < 0 || minX > w || maxY < 0 || minY > h) return null;
        var sSun = (meshCache && meshCache.sun) || null;
        return {
          x: minX, y: minY, width: boxW, height: boxH,
          distM: dSheet,
          isNight: Boolean(sSun && sSun.isNight),
          twilightGlow: Number((sSun && sSun.twilightGlow) || 0),
          goldenBlend: Number((sSun && sSun.goldenBlend) || 0),
          sunsetPeak: Number((sSun && sSun.sunsetPeak) || 0),
          afterglowBlend: Number((sSun && sSun.afterglowBlend) || 0),
          nightBlend: Number((sSun && sSun.nightBlend) || 0),
          corners: [pTL, pTR, pBR, pBL]
        };
      },
      getAtelieDrumWorldPos: function () {
        var aCx = 63.75, aCz = 10.9, aYaw = 0.475;
        var aCos = Math.cos(aYaw), aSin = Math.sin(aYaw);
        var lx = -1.95, lz = -2.55;
        var wx = aCx + lx * aCos - lz * aSin;
        var wz = aCz + lx * aSin + lz * aCos;
        return { x: wx, y: computeTerrainElevation(wx, wz) + 0.94, z: wz, distM: Math.hypot(walkState.x - wx, walkState.z - wz) };
      },
      setArenaConfinement: function (cfg) {
        if (cfg && Number.isFinite(Number(cfg.x)) && Number.isFinite(Number(cfg.z))) {
          arenaConfinement = {
            x: Number(cfg.x),
            z: Number(cfg.z),
            radiusM: Math.max(0.8, Number(cfg.radiusM) || 2.85),
            elevatedTop3d: Boolean(cfg.elevatedTop3d)
          };
        } else {
          arenaConfinement = null;
        }
        sceneChanged = true;
        return arenaConfinement;
      },
      setWalkCameraAngles: function (yawRad, pitchRad) {
        if (Number.isFinite(Number(yawRad))) walkState.yawRad = Number(yawRad);
        if (Number.isFinite(Number(pitchRad))) walkState.pitchRad = clamp(Number(pitchRad), -1.42, 1.42);
        sceneChanged = true;
      },
      spinWallMandala: function () {
        wallMandala3dOverride = null;
        wallMandala3dVel = Math.min(9.5, Math.max(wallMandala3dVel + 3.4, 4.8));
        sceneChanged = true;
        return wallMandala3dVel;
      },
      setWallMandalaAngle: function (rad) {
        if (rad === null || rad === undefined) {
          wallMandala3dOverride = null;
        } else if (Number.isFinite(Number(rad))) {
          wallMandala3dOverride = Number(rad);
          sceneChanged = true;
        }
      },
      getAtelieMandalaPortalWorldPos: function () {
        var aCx = 63.75, aCz = 10.90, aYaw = 0.475;
        var aCos = Math.cos(aYaw), aSin = Math.sin(aYaw);
        var lx = -0.85, ly = 1.56, lz = 3.68;
        var wx = aCx + lx * aCos - lz * aSin;
        var wz = aCz + lx * aSin + lz * aCos;
        var floorY = computeTerrainElevation(aCx, aCz);
        var wy = floorY + ly;
        // Inward room normal points along local -lz: (+sin(aYaw), -cos(aYaw))
        var nX = aSin, nZ = -aCos;
        var rX = aCos, rZ = aSin;
        var toPortalX = wx - walkState.x;
        var toPortalZ = wz - walkState.z;
        var distHoriz = Math.hypot(toPortalX, toPortalZ) || 0.001;
        var fwdX = Math.sin(walkState.yawRad), fwdZ = -Math.cos(walkState.yawRad);
        var lookDot = (toPortalX / distHoriz) * fwdX + (toPortalZ / distHoriz) * fwdZ;
        return {
          x: wx, y: wy, z: wz, floorY: floorY,
          normalX: nX, normalZ: nZ,
          rightX: rX, rightZ: rZ,
          radiusM: 0.88,
          distM: distHoriz,
          lookDot: lookDot,
          isNight: Boolean(meshCache && meshCache.sun && meshCache.sun.isNight),
          standX: wx + nX * 2.85,
          standZ: wz + nZ * 2.85,
          standYawRad: Math.atan2(wx - (wx + nX * 2.85), -(wz - (wz + nZ * 2.85)))
        };
      },
      renderOnce: function () {
        sceneChanged = true;
        if (!isRunning && meshCache) {
          var dims = resizeCanvases();
          var cam = computeViewProj(dims.cssW / dims.cssH);
          renderHudOverlay(cam.viewProj, cam.eye, dims.cssW, dims.cssH, dims.dpr);
          drawConstellationsOverlay(cam, meshCache.sun, dims.cssW, dims.cssH);
        }
      }
    };
  }

  return {
    LOT_POLYGON_METERS: LOT_POLYGON_METERS,
    WALK_PRESETS: WALK_PRESETS,
    buildBatches: buildBatches,
    HOUSE_FLOOR_LABELS: HOUSE_FLOOR_LABELS,
    HOUSE_ROOF_PROFILES: HOUSE_ROOF_PROFILES,
    SCANNED_HOUSE_INTERIOR: SCANNED_HOUSE_INTERIOR,
    SCANNED_ATELIE: SCANNED_ATELIE,
    GARAGE_SUSPENDED_ARBOR: GARAGE_SUSPENDED_ARBOR,
    SCANNED_EXTERIOR_ZONES: SCANNED_EXTERIOR_ZONES,
    FRONT_COURTYARD_CURVES: FRONT_COURTYARD_CURVES,
    BAMBOO_ORGAN_CARVED_BANK: BAMBOO_ORGAN_CARVED_BANK,
    PARAISO_GEO_PIN: PARAISO_GEO_PIN,
    BOTANICAL_ARCHETYPES: BOTANICAL_ARCHETYPES,
    toHouseLocal: toHouseLocal,
    fromHouseLocal: fromHouseLocal,
    toBambooLocal: toBambooLocal,
    fromBambooLocal: fromBambooLocal,
    resolveWalkerSurface: resolveWalkerSurface,
    resolveCeilingHeight: resolveCeilingHeight,
    detectDropEdge: detectDropEdge,
    resolveAnthropodeCollisions: resolveAnthropodeCollisions,
    stepWalkerState: stepWalkerState,
    changeHouseFloor: changeHouseFloor,
    classifyPlantArchitecture: classifyPlantArchitecture,
    indexPlantCrowns: indexPlantCrowns,
    branchReach: branchReach,
    parsePlantingSchedule: parsePlantingSchedule,
    computeTreeOntogeny: computeTreeOntogeny,
    computePlantSeasonState: computePlantSeasonState,
    formatPlantHeightLabel: formatPlantHeightLabel,
    isPointInPolygon: isPointInPolygon,
    minDistanceToWalkways: minDistanceToWalkways,
    computeRetainingWallRampProfile: computeRetainingWallRampProfile,
    evaluateStoneCarRampSurfaceY: evaluateStoneCarRampSurfaceY,
    DRONE_DTM_TOPOLOGY: DRONE_DTM_TOPOLOGY,
    SURROUNDINGS_TOPOLOGY: SURROUNDINGS_TOPOLOGY,
    sampleDroneDtmResidual: sampleDroneDtmResidual,
    computeTerrainElevation: computeTerrainElevation,
    computeHeartbeatScale: computeHeartbeatScale,
    insectZoom: insectZoom,
    visibleInsect: visibleInsect,
    clearSight: clearSight,
    projectWalkTarget: projectWalkTarget,
    WALK_HUD_PROXIMITY_DEFAULTS: WALK_HUD_PROXIMITY_DEFAULTS,
    computeWalkTargetDistanceM: computeWalkTargetDistanceM,
    selectWalkProximityHudItems: selectWalkProximityHudItems,
    findClosestDioramaTarget: findClosestDioramaTarget,
    computeSunState: computeSunState,
    mat4Identity: mat4Identity,
    mat4Perspective: mat4Perspective,
    mat4Ortho: mat4Ortho,
    mat4LookAt: mat4LookAt,
    mat4Multiply: mat4Multiply,
    mat4Invert: mat4Invert,
    unprojectScreenToGround: unprojectScreenToGround,
    projectWorldToScreen: projectWorldToScreen,
    getStructureTargets: getStructureTargets,
    getCatalogParts: getCatalogParts,
    buildCatalogArchitecture: buildCatalogArchitecture,
    buildLivingMesh: buildLivingMesh,
    buildSpecimenMesh: buildSpecimenMesh,
    createProgram: createProgram,
    buildParaisoWorldMeshes: buildParaisoWorldMeshes,
    createDioramaViewer: createDioramaViewer
  };
});
