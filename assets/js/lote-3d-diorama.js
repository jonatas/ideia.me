/**
 * Lote 3D Isometric Diorama & First-Person Walkthrough Engine (/lote)
 *
 * Zero-dependency, 100% offline-capable Vanilla WebGL + Canvas2D HUD engine
 * inspired by isomap.app. Renders the 2,509 m² Paraíso lot in Santa Catarina as:
 *   1. "isometric": Orthographic sculpted 3D tabletop diorama with real-time
 *      Santa Catarina (-27.2° lat) solar shadows, animated pond water, V3
 *      Geodesic Dome (with interior brick mandala), twin joined A-Frames (with
 *      13 solar panels), Bamboo Web Pavilion, hip-roofed Ateliê (with emerald
 *      bottle wall), Casinha, campfire, basalt walkways, all 142 planted trees
 *      by botanical archetype/age, and 155 living biodiversity markers.
 *   2. "walk": First-person perspective ground walkthrough locked to terrain
 *      slope + 1.70m human eye level (WASD / Arrow keys / drag-look / touch pad
 *      / viewpoint teleports), revealing 4-line botanical plaques as you stroll.
 *
 * Compatible with both browser (window.LoteDiorama3D) and Node.js unit testing.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.LoteDiorama3D = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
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

  // Key stone walkway polylines in meters (matching lote.html SVG paths without the removed inner stub)
  var STONE_WALKWAY_POLYLINES = [
    // Casinha front sidewalk & diagonal to House NW
    [[73.6, 12.9], [83.7, 13.5], [88.35, 15.9]],
    // West side of twin A-Frames + South terrace
    [[88.1, 15.6], [87.45, 23.2], [87.55, 30.1], [95.7, 30.75]],
    // East corridor between twin A-Frames and Geodesic Dome + Dome West Portal spur
    [[96.4, 16.15], [96.15, 19.8], [95.65, 24.2], [95.3, 30.75]],
    [[96.15, 18.75], [97.3, 18.75]],
    // Curved west lawn walkway: Casinha -> SW House terrace
    [[78.4, 13.3], [78.45, 17.2], [79.0, 20.6], [79.5, 23.2], [81.0, 25.1], [86.0, 28.95], [87.8, 30.15]],
    // Real left curved path south of Dome + eastern plum-orchard arm
    [[96.2, 19.8], [96.8, 22.4], [98.4, 25.1], [101.1, 26.8], [103.8, 27.15], [105.2, 26.0], [105.2, 20.5]],
    // Lower arch from (101.1, 26.8) into patio/stairs/garage
    [[101.1, 26.8], [98.2, 27.3], [96.2, 29.1], [96.0, 31.4], [95.5, 35.5], [94.5, 39.2], [96.0, 41.2], [111.5, 43.2]],
    // North walk-out subsolo brick patio connector to East Dome corridor & Stepped Basalt Lake
    [[96.4, 16.15], [95.1, 14.9], [92.4, 14.8], [93.8, 12.8], [95.3, 11.4]]
  ];

  var WALK_PRESETS = [
    { id: 'lake-facade', label: 'Fachada 3 Pisos & Lago', x: 94.6, z: 10.8, yawDeg: 196, pitchDeg: 17 },
    { id: 'terrace', label: 'Terraço Casa A-Frame', x: 95.8, z: 26.8, yawDeg: -38, pitchDeg: -6 },
    { id: 'inside-dome', label: 'Dentro do Domo 6m', x: 99.6, z: 18.9, yawDeg: 18, pitchDeg: 8 },
    { id: 'pond-bamboo', label: 'Lago & Bambu', x: 96.4, z: 13.8, yawDeg: 45, pitchDeg: -4 },
    { id: 'atelie-yard', label: 'Entrada do Ateliê', x: 67.8, z: 14.8, yawDeg: -135, pitchDeg: 2 },
    { id: 'fire-circle', label: 'Fogueira & Casinha', x: 71.2, z: 15.8, yawDeg: -45, pitchDeg: 0 },
    { id: 'orchard-west', label: 'Pomar & Estrada', x: 75.0, z: 25.5, yawDeg: 62, pitchDeg: 2 }
  ];

  // Official pinned GPS coordinates of the lot in Paraíso, SC (https://maps.app.goo.gl/GUNYKqsjnbVaVw4h8)
  var PARAISO_GEO_PIN = {
    lat: -26.6648331,
    lon: -53.6546946,
    baseAltitudeAslMeters: 439.0,
    mapRotationDeg: 103.4132,
    houseFrontBottomElevationMeters: 5.4,
    domeAndUnderfloorElevationMeters: 2.4,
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

  function isSamePickTarget(a, b) {
    if (!a || !b) return false;
    return a.type === b.type && a.id === b.id && (a.pinIndex || 0) === (b.pinIndex || 0);
  }

  /**
   * Find the closest object on the 3D Diorama or First-Person Walk view for `[E]` details inspection.
   */
  function findClosestDioramaTarget(projectedItems, allTargets, opts) {
    var o = opts || {};
    if (o.hoveredTarget) return o.hoveredTarget;

    var proj = Array.isArray(projectedItems) ? projectedItems : [];
    var all = Array.isArray(allTargets) ? allTargets : [];
    var cssW = Math.max(1, Number(o.cssW) || 960);
    var cssH = Math.max(1, Number(o.cssH) || 560);
    var cx = cssW * 0.5;
    var cy = cssH * 0.5;

    if (o.cameraMode === 'walk') {
      // Closest visible object in front of walker (slightly favoring center of view)
      var bestWalk = null;
      var bestWalkScore = Infinity;
      for (var i = 0; i < proj.length; i++) {
        var it = proj[i];
        var centerPenalty = (Math.hypot(it.sx - cx, it.sy - cy) / Math.max(cssW, cssH)) * 3.5;
        var score = it.dist3d + centerPenalty;
        if (score < bestWalkScore) {
          bestWalkScore = score;
          bestWalk = it.target;
        }
      }
      if (bestWalk) return bestWalk;

      // Fallback to closest 2D ground distance if looking at sky/ground with nothing projected
      var wx = Number(o.walkX) || 96.2;
      var wz = Number(o.walkZ) || 26.8;
      var bestGround = null, bestGDist = Infinity;
      for (var g = 0; g < all.length; g++) {
        var gd = Math.hypot(all[g].x - wx, all[g].z - wz);
        if (gd < bestGDist) {
          bestGDist = gd;
          bestGround = all[g];
        }
      }
      return bestGround;
    }

    // Isometric Diorama mode: closest projected point to pointer (if inside canvas), else closest to screen center / focal target
    var refX = (o.pointerLocal && typeof o.pointerLocal.sx === 'number') ? o.pointerLocal.sx : cx;
    var refY = (o.pointerLocal && typeof o.pointerLocal.sy === 'number') ? o.pointerLocal.sy : cy;
    var bestIso = null;
    var bestIsoDist = Infinity;
    for (var j = 0; j < proj.length; j++) {
      var d2 = Math.hypot(proj[j].sx - refX, proj[j].sy - refY);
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
  function computeTerrainElevation(xm, zm) {
    var x = Number(xm) || 0;
    var z = Number(zm) || 0;

    // 1. Regional Copernicus GLO-30 hillside slope rotated +103.41deg (~10% SSW-to-NNE grade):
    // High SSW ridge at low X (~10.0m at SW apex X=6m, ~7.0m at Depósito X=48.7m), sloping down toward +X (NNW valley),
    // while the Eastern road flank (+Z) sits higher than the Northern pond/dome valley pocket (-Z).
    var ridgeSlope = 10.85 - 0.074 * clamp(x, 0, 86) - 0.024 * Math.max(0, x - 86);
    var crossSlope = (z - 20.0) * (0.045 + 0.048 * smoothstep(68.0, 96.0, x));
    var undulation = 0.14 * Math.sin(x * 0.08) * Math.cos(z * 0.10);
    var h = ridgeSlope + crossSlope + undulation;

    // 2. Sculpted 3.00m Hillside Cut between Upper 6x6m House Front/Patio (5.40m) and Lower 6x7m Subsolo + Dome Terrace (2.40m)
    // Contour line runs right behind the 6x6m cabin (around Z=23.2m at X=92m, angling slightly east toward Z=25.0m at X=103m)
    var compoundMask = 1.0 - smoothstep(14.0, 26.0, Math.hypot((x - 96.5) / 1.15, (z - 23.5) / 1.25) - 4.0);
    if (compoundMask > 0.001) {
      var cutContourZ = 22.9 + 0.14 * (x - 91.8);
      var upperBlend = smoothstep(cutContourZ - 2.3, cutContourZ + 2.5, z);
      // Slight gentle valley tilt north of Z=14m toward the pond rim (~2.05m) while keeping Z=16..20.5m flat at 2.40m!
      var northPondDip = (1.0 - smoothstep(10.5, 15.8, z)) * 0.32;
      var targetCompoundY = lerp(2.40 - northPondDip, 5.40, upperBlend);
      h = lerp(h, targetCompoundY, compoundMask * 0.94);
    }

    // Exact surveyed benchmark pins so architectural pads sit 100% level without tilt:
    // A. Upper 6x6m House Front Bottom Pad (center ~91.4, 28.0, front at 91.4, 29.8) -> 5.400m
    var dFrontHouse = Math.hypot((x - 91.4) / 5.4, (z - 28.2) / 3.8);
    if (dFrontHouse < 1.25) {
      h = lerp(h, 5.40, smoothstep(0, 1, (1.25 - dFrontHouse) / 0.55));
    }

    // B. Lower 6x7m Walk-Out Underground Studio (Subsolo) Pad (~92.1, 18.0) -> 2.400m
    var dUnderfloor = Math.hypot((x - 92.1) / 4.8, (z - 17.8) / 3.2);
    if (dUnderfloor < 1.2) {
      h = lerp(h, 2.40, smoothstep(0, 1, (1.2 - dUnderfloor) / 0.5));
    }

    // C. Ø 6,0 m Geodesic Dome Terrace (cx=100.15, cz=18.85) -> 2.400m (exact 3.00m below 5.40m front of house!)
    var dDomePad = Math.hypot((x - 100.15) / 4.8, (z - 18.85) / 4.4);
    if (dDomePad < 1.25) {
      h = lerp(h, 2.40, smoothstep(0, 1, (1.25 - dDomePad) / 0.55));
    }

    // D. Ateliê pad (~63.6, 11.2) -> ~5.85m
    var dAtelie = Math.hypot((x - 63.6) / 6.6, (z - 11.2) / 6.0);
    if (dAtelie < 1.25) {
      h = lerp(h, 5.85, clamp(1.25 - dAtelie, 0, 1) * 0.85);
    }

    // E. Casinha pad (~79.7, 9.8) -> ~4.25m
    var dCasinha = Math.hypot((x - 79.7) / 6.0, (z - 9.8) / 5.0);
    if (dCasinha < 1.25) {
      h = lerp(h, 4.25, clamp(1.25 - dCasinha, 0, 1) * 0.85);
    }

    // F. Bamboo Web Pavilion terrace (~104.9, 10.0) -> ~2.05m
    var dBamboo = Math.hypot((x - 104.9) / 4.8, (z - 10.0) / 5.4);
    if (dBamboo < 1.25) {
      h = lerp(h, 2.05, clamp(1.25 - dBamboo, 0, 1) * 0.85);
    }

    // G. Upper Garage & Driveway Patio north of Basalt Retaining Wall (X=94..111, Z=34..41) -> ~5.25m
    if (x >= 93.0 && x <= 112.0 && z >= 33.0 && z <= 41.2) {
      var gMask = smoothstep(32.5, 35.0, z) * (1.0 - smoothstep(39.8, 41.5, z)) * smoothstep(92.5, 95.0, x);
      h = lerp(h, 5.25 - (x - 95.0) * 0.012, gMask * 0.82);
    }

    // H. Recessed Stepped Basalt Pond basin (94.8..101.4, 5.8..14.2)
    if (x >= 94.8 && x <= 101.4 && z >= 5.8 && z <= 14.2) {
      var px = Math.min(x - 94.8, 101.4 - x) / 3.3;
      var pz = Math.min(z - 5.8, 14.2 - z) / 4.2;
      var edgeFactor = clamp(Math.min(px, pz) * 2.2, 0, 1);
      var stepped = Math.floor(edgeFactor * 3.2) / 3.0;
      h -= 1.20 * clamp(stepped * 0.7 + edgeFactor * 0.3, 0, 1);
    }

    // I. Basalt Retaining Wall drop along south garage border: line from (93.4, 41.0) to (111.9, 44.8)
    if (x > 91.5 && z > 37.5) {
      var wallZ = 41.0 + ((x - 93.4) / 18.5) * 3.8;
      if (z > wallZ) {
        var dropT = clamp((z - wallZ) / 2.2, 0, 1);
        h -= 1.55 * dropT;
      }
    }

    return Math.round(h * 1000) / 1000;
  }

  /**
   * Compute solar direction vector [x, y, z] & atmosphere colors for Paraíso, SC
   * (-26.6648° S, -53.6547° W, map rotated +103.41°: True East = +Z, True North = +X, True West = -Z)
   * given decimal hour (6.0 .. 22.0).
   */
  function computeSunState(hourDecimal) {
    var hr = clamp(Number(hourDecimal) || 15.5, 5.5, 22.5);
    var dayFrac = (hr - 6.25) / 12.25;
    var isNight = hr < 6.1 || hr > 18.7;
    var elevRad = Math.sin(clamp(dayFrac, -0.25, 1.25) * Math.PI) * 1.12;
    if (isNight) {
      elevRad = -0.35;
    }
    // Sun sweeps from True East (+Z, morning) -> True North (+X, Southern Hemisphere noon!) -> True West (-Z, sunset)
    var azimRad = lerp(0.18, Math.PI - 0.18, clamp(dayFrac, 0, 1));
    var cosE = Math.cos(Math.max(0.14, Math.abs(elevRad)));
    var sx = Math.sin(azimRad) * cosE * 0.85 + 0.18;
    var sy = isNight ? 0.55 : Math.max(0.18, Math.sin(elevRad));
    var sz = Math.cos(azimRad) * cosE;
    var len = Math.hypot(sx, sy, sz) || 1;

    var nightBlend = clamp((hr - 17.8) / 1.4, 0, 1);
    if (hr < 7.0) {
      nightBlend = Math.max(nightBlend, clamp((7.0 - hr) / 1.1, 0, 1));
    }
    var goldenBlend = Math.exp(-Math.pow((hr - 17.4) / 1.1, 2)) + Math.exp(-Math.pow((hr - 6.8) / 0.9, 2));
    goldenBlend = clamp(goldenBlend, 0, 1);

    var skyBg = [
      lerp(lerp(0.07, 0.16, goldenBlend), 0.03, nightBlend),
      lerp(lerp(0.11, 0.11, goldenBlend), 0.04, nightBlend),
      lerp(lerp(0.18, 0.16, goldenBlend), 0.08, nightBlend)
    ];
    var sunColor = [
      lerp(lerp(1.0, 1.05, goldenBlend), 0.34, nightBlend),
      lerp(lerp(0.97, 0.76, goldenBlend), 0.42, nightBlend),
      lerp(lerp(0.90, 0.52, goldenBlend), 0.66, nightBlend)
    ];

    return {
      hour: hr,
      isNight: nightBlend > 0.55,
      nightBlend: nightBlend,
      goldenBlend: goldenBlend,
      dir: [sx / len, sy / len, sz / len],
      skyBg: skyBg,
      sunColor: sunColor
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
    var triData = []; // stride 11: x,y,z, nx,ny,nz, r,g,b,a, matFlag
    var lineData = []; // stride 7: x,y,z, r,g,b,a

    function pushVert(p, n, col, matFlag) {
      triData.push(
        p[0], p[1], p[2],
        n[0], n[1], n[2],
        col[0], col[1], col[2], col[3] !== undefined ? col[3] : 1.0,
        matFlag || 0.0
      );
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

    function addTri(a, b, c, col, matFlag, customNormal) {
      var n = customNormal || computeNormal(a, b, c);
      pushVert(a, n, col, matFlag);
      pushVert(b, n, col, matFlag);
      pushVert(c, n, col, matFlag);
    }

    function addQuad(a, b, c, d, col, matFlag, customNormal) {
      var n = customNormal || computeNormal(a, b, c);
      addTri(a, b, c, col, matFlag, n);
      addTri(a, c, d, col, matFlag, n);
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
      for (var i = 0; i < nSeg; i++) {
        var a0 = (i / nSeg) * Math.PI * 2;
        var a1 = ((i + 1) / nSeg) * Math.PI * 2;
        var c0 = Math.cos(a0), s0 = Math.sin(a0);
        var c1 = Math.cos(a1), s1 = Math.sin(a1);
        var p00 = [cx + c0 * rBot, yBase, cz + s0 * rBot];
        var p10 = [cx + c1 * rBot, yBase, cz + s1 * rBot];
        var p11 = [cx + c1 * rTop, yBase + height, cz + s1 * rTop];
        var p01 = [cx + c0 * rTop, yBase + height, cz + s0 * rTop];
        addQuad(p00, p01, p11, p10, col, matFlag);
        if (rTop > 0.02) {
          addTri([cx, yBase + height, cz], p01, p11, col, matFlag, [0, 1, 0]);
        }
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
          addQuad(v00, v10, v11, v01, col, matFlag);
        }
      }
    }

    // Flat projected ground shadow disc (matFlag = 3 -> darkened ground shadow)
    function addGroundShadowDisc(cx, cz, radius, sunDir) {
      var y0 = computeTerrainElevation(cx, cz) + 0.035;
      var offX = -sunDir[0] * radius * 0.65;
      var offZ = -sunDir[2] * radius * 0.65;
      var segs = 10;
      var center = [cx + offX, y0, cz + offZ];
      var col = [0.02, 0.04, 0.06, 0.28];
      for (var i = 0; i < segs; i++) {
        var a0 = (i / segs) * Math.PI * 2;
        var a1 = ((i + 1) / segs) * Math.PI * 2;
        var p0 = [center[0] + Math.cos(a0) * radius * 1.15, computeTerrainElevation(center[0] + Math.cos(a0) * radius, center[2] + Math.sin(a0) * radius) + 0.035, center[2] + Math.sin(a0) * radius * 0.95];
        var p1 = [center[0] + Math.cos(a1) * radius * 1.15, computeTerrainElevation(center[0] + Math.cos(a1) * radius, center[2] + Math.sin(a1) * radius) + 0.035, center[2] + Math.sin(a1) * radius * 0.95];
        addTri(center, p1, p0, col, 3.0, [0, 1, 0]);
      }
    }

    return {
      triData: triData,
      lineData: lineData,
      addTri: addTri,
      addQuad: addQuad,
      addLine: addLine,
      addBox: addBox,
      addCylinder: addCylinder,
      addLowPolySphere: addLowPolySphere,
      addGroundShadowDisc: addGroundShadowDisc
    };
  }

  // --- Build Complete 3D Paraíso Diorama World ---
  function buildParaisoWorldMeshes(state) {
    var mb = createMeshBuilder();
    var sun = computeSunState(state.sunHour);
    var growthYear = Number(state.growthYear) || 2026;
    var layerState = state.layerState || {};
    var ink = [0.06, 0.09, 0.14, 0.58];

    // 1. Sculpted Tabletop Diorama Terrain Mesh (X: 2..118m, Z: 0..58m at 1.5m grid)
    var minX = 2, maxX = 118, minZ = 0, maxZ = 58, step = 1.45;
    var plinthBottomY = -1.6;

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
      // Garage patio polygon
      if (x >= 93.8 && x <= 111.6 && z >= 35.4 && z <= 43.8 && z <= 41.0 + ((x - 93.4) / 18.5) * 3.8) {
        return { col: [0.25, 0.30, 0.35, 1.0], flag: 0.0 };
      }
      // East country road (Limite Leste diagonal)
      var roadCenterZ = 6.8 + ((x - 6.0) / 106.8) * 48.8;
      if (Math.abs(z - (roadCenterZ + 1.4)) < 1.65 && x >= 4 && x <= 115) {
        return { col: [0.53, 0.33, 0.20, 1.0], flag: 0.0 };
      }
      if (inLot) {
        // Rich agroforestry grass & subtle 10m grid tint
        var checker = ((Math.floor(x / 10) + Math.floor(z / 10)) % 2 === 0) ? 0.018 : -0.012;
        var lush = clamp((x - 40) / 75, 0, 1) * 0.04;
        return {
          col: [0.16 + checker, 0.43 + lush + checker, 0.21 + checker * 0.5, 1.0],
          flag: 0.0
        };
      }
      // Surrounding Atlantic Forest & neighbour border context on the diorama slab
      return { col: [0.10, 0.24, 0.14, 1.0], flag: 0.0 };
    }

    var colsX = [];
    for (var gx = minX; gx <= maxX; gx += step) colsX.push(gx);
    var rowsZ = [];
    for (var gz = minZ; gz <= maxZ; gz += step) rowsZ.push(gz);

    for (var ix = 0; ix < colsX.length - 1; ix++) {
      var x0 = colsX[ix], x1 = colsX[ix + 1];
      for (var iz = 0; iz < rowsZ.length - 1; iz++) {
        var z0 = rowsZ[iz], z1 = rowsZ[iz + 1];
        var y00 = computeTerrainElevation(x0, z0);
        var y10 = computeTerrainElevation(x1, z0);
        var y11 = computeTerrainElevation(x1, z1);
        var y01 = computeTerrainElevation(x0, z1);
        var sc = surfaceColorAt((x0 + x1) * 0.5, (z0 + z1) * 0.5, (y00 + y11) * 0.5);
        mb.addQuad([x0, y00, z0], [x0, y01, z1], [x1, y11, z1], [x1, y10, z0], sc.col, sc.flag);
      }
    }

    // Diorama Cutaway Tabletop Skirt Sides (isomap.app miniature slab border following hillside contour!)
    var skirtSoil = [0.32, 0.20, 0.14, 1.0];
    var skirtRock = [0.15, 0.18, 0.24, 1.0];
    for (var sx = 0; sx < colsX.length - 1; sx++) {
      var xa = colsX[sx], xb = colsX[sx + 1];
      // South/Front cutaway face (z = maxZ)
      var yaF = computeTerrainElevation(xa, maxZ), ybF = computeTerrainElevation(xb, maxZ);
      var saF = Math.max(plinthBottomY + 0.4, yaF - 0.85), sbF = Math.max(plinthBottomY + 0.4, ybF - 0.85);
      mb.addQuad([xa, saF, maxZ], [xb, sbF, maxZ], [xb, ybF, maxZ], [xa, yaF, maxZ], skirtSoil, 0);
      mb.addQuad([xa, plinthBottomY, maxZ], [xb, plinthBottomY, maxZ], [xb, sbF, maxZ], [xa, saF, maxZ], skirtRock, 0);
      // North/Back cutaway face (z = minZ)
      var yaB = computeTerrainElevation(xa, minZ), ybB = computeTerrainElevation(xb, minZ);
      var saB = Math.max(plinthBottomY + 0.4, yaB - 0.85), sbB = Math.max(plinthBottomY + 0.4, ybB - 0.85);
      mb.addQuad([xb, sbB, minZ], [xa, saB, minZ], [xa, yaB, minZ], [xb, ybB, minZ], skirtSoil, 0);
      mb.addQuad([xb, plinthBottomY, minZ], [xa, plinthBottomY, minZ], [xa, saB, minZ], [xb, sbB, minZ], skirtRock, 0);
    }
    for (var sz = 0; sz < rowsZ.length - 1; sz++) {
      var za = rowsZ[sz], zb = rowsZ[sz + 1];
      // East/Right cutaway face (x = maxX)
      var yaR = computeTerrainElevation(maxX, za), ybR = computeTerrainElevation(maxX, zb);
      var saR = Math.max(plinthBottomY + 0.4, yaR - 0.85), sbR = Math.max(plinthBottomY + 0.4, ybR - 0.85);
      mb.addQuad([maxX, sbR, zb], [maxX, saR, za], [maxX, yaR, za], [maxX, ybR, zb], skirtSoil, 0);
      mb.addQuad([maxX, plinthBottomY, zb], [maxX, plinthBottomY, za], [maxX, saR, za], [maxX, sbR, zb], skirtRock, 0);
      // West/Left cutaway face (x = minX)
      var yaL = computeTerrainElevation(minX, za), ybL = computeTerrainElevation(minX, zb);
      var saL = Math.max(plinthBottomY + 0.4, yaL - 0.85), sbL = Math.max(plinthBottomY + 0.4, ybL - 0.85);
      mb.addQuad([minX, saL, za], [minX, sbL, zb], [minX, ybL, zb], [minX, yaL, za], skirtSoil, 0);
      mb.addQuad([minX, plinthBottomY, za], [minX, plinthBottomY, zb], [minX, sbL, zb], [minX, saL, za], skirtRock, 0);
    }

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
    var pathBedCol = [0.23, 0.24, 0.28, 1.0];
    var flagstoneRust = [0.54, 0.34, 0.22, 1.0];
    var flagstoneSlate = [0.33, 0.35, 0.40, 1.0];
    var curbWhite = [0.87, 0.89, 0.91, 1.0];
    var curbSide = [0.68, 0.71, 0.75, 1.0];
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
      // Subdivide long straight spans to <= 0.95m so the ribbon hugs terrain elevation smoothly
      var dense = [cur[0]];
      for (var s = 0; s < cur.length - 1; s++) {
        var a0 = cur[s], a1 = cur[s + 1];
        var dL = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]);
        var nSub = Math.max(1, Math.ceil(dL / 0.95));
        for (var k = 1; k <= nSub; k++) {
          var t = k / nSub;
          dense.push([lerp(a0[0], a1[0], t), lerp(a0[1], a1[1], t)]);
        }
      }
      return dense;
    }

    for (var wp = 0; wp < STONE_WALKWAY_POLYLINES.length; wp++) {
      var poly = smoothWalkwayPolyline(STONE_WALKWAY_POLYLINES[wp]);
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
        var yL = computeTerrainElevation(currP[0] - nxM * halfPathW, currP[1] - nzM * halfPathW) + 0.045;
        var yR = computeTerrainElevation(currP[0] + nxM * halfPathW, currP[1] + nzM * halfPathW) + 0.045;
        stations.push({
          cx: currP[0], cz: currP[1], nx: nxM, nz: nzM,
          pL:  [currP[0] - nxM * halfPathW, yL, currP[1] - nzM * halfPathW],
          pR:  [currP[0] + nxM * halfPathW, yR, currP[1] + nzM * halfPathW],
          cLi: [currP[0] - nxM * halfPathW, yL + 0.055, currP[1] - nzM * halfPathW],
          cLo: [currP[0] - nxM * (halfPathW + curbW), yL + 0.055, currP[1] - nzM * (halfPathW + curbW)],
          cRi: [currP[0] + nxM * halfPathW, yR + 0.055, currP[1] + nzM * halfPathW],
          cRo: [currP[0] + nxM * (halfPathW + curbW), yR + 0.055, currP[1] + nzM * (halfPathW + curbW)]
        });
      }

      for (var ws = 0; ws < stations.length - 1; ws++) {
        var st0 = stations[ws], st1 = stations[ws + 1];
        mb.addQuad(st0.pL, st1.pL, st1.pR, st0.pR, pathBedCol, 0);
        mb.addQuad(st0.cLo, st1.cLo, st1.cLi, st0.cLi, curbWhite, 0);
        mb.addQuad(st0.pL, st0.cLi, st1.cLi, st1.pL, curbSide, 0);
        mb.addQuad(st0.cRi, st1.cRi, st1.cRo, st0.cRo, curbWhite, 0);
        mb.addQuad(st1.pR, st1.cRi, st0.cRi, st0.pR, curbSide, 0);

        // Inlaid rust-ochre & slate irregular flagstone mosaic along the curved basalt bed
        var sLen = Math.hypot(st1.cx - st0.cx, st1.cz - st0.cz);
        if (sLen > 0.22) {
          var txP = (st1.cx - st0.cx) / sLen, tzP = (st1.cz - st0.cz) / sLen;
          var stoneShift = ((ws + wp) % 2 === 0) ? -0.13 : 0.13;
          var stCol = ((ws + wp) % 3 === 0) ? flagstoneSlate : flagstoneRust;
          var smx = (st0.cx + st1.cx) * 0.5 + st0.nx * stoneShift;
          var smz = (st0.cz + st1.cz) * 0.5 + st0.nz * stoneShift;
          var smy = (st0.pL[1] + st0.pR[1] + st1.pL[1] + st1.pR[1]) * 0.25 + 0.008;
          var fw = 0.26, fl = Math.min(0.34, sLen * 0.38);
          mb.addQuad(
            [smx - st0.nx * fw - txP * fl, smy, smz - st0.nz * fw - tzP * fl],
            [smx - st0.nx * fw + txP * fl, smy, smz - st0.nz * fw + tzP * fl],
            [smx + st0.nx * fw + txP * fl, smy, smz + st0.nz * fw + tzP * fl],
            [smx + st0.nx * fw - txP * fl, smy, smz + st0.nz * fw - tzP * fl],
            stCol, 0
          );
        }
      }
    }

    // 2. 3D Paraíso Structures (when Construções layer is active)
    if (layerState.structures !== false) {
      // --- A. Twin Joined A-Frame House: Original 6x6m South Cabin (5.40m) + True 3-Floor 6x7m Lake-Facing North Expansion (2.40m..11.75m) ---
      var hY = computeTerrainElevation(91.4, 29.8); // 5.40m upper terrace level (front bottom of 6x6m cabin)
      var domeFloorY = computeTerrainElevation(100.15, 18.85); // 2.40m lower terrace level (Geodesic Dome & 6x7m Floor 1!)
      var subsoloDrop = Math.max(2.6, hY - domeFloorY); // Exact 3.00m drop from front of house down to Floor 1 / Dome
      var houseYaw = 0.085; // ~4.9 deg alignment with Divisa Jair
      var cosH = Math.cos(houseYaw), sinH = Math.sin(houseYaw);
      function hPt(lx, ly, lz) {
        return [91.85 + lx * cosH - lz * sinH, hY + ly, 22.75 + lx * sinH + lz * cosH];
      }
      mb.addGroundShadowDisc(91.5, 27.6, 4.8, sun.dir);
      mb.addGroundShadowDisc(92.2, 18.2, 5.4, sun.dir);

      var concreteGrey = [0.56, 0.57, 0.55, 1.0];
      var whiteFrame = [0.92, 0.94, 0.96, 1.0];
      var silverTrim = [0.80, 0.84, 0.88, 0.95];
      var forestGreenDoor = [0.12, 0.24, 0.17, 1.0];
      var woodDark = [0.40, 0.24, 0.13, 1.0];
      var woodWarm = [0.55, 0.34, 0.18, 1.0];
      var pineSoffit = [0.68, 0.44, 0.22, 1.0];
      var terracottaBrick = [0.62, 0.34, 0.22, 1.0];
      var roofMetal = [0.60, 0.64, 0.69, 1.0];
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
      mb.addQuad(f1L0, f1L1, f1Lt1, f1Lt0, concreteGrey, 0); // West masonry wall
      mb.addQuad(f1R1, f1R0, f1Rt0, f1Rt1, concreteGrey, 0); // East Dome-corridor masonry wall
      mb.addQuad(f1L0, f1R0, f1Rt0, f1Lt0, concreteGrey, 0); // North lake-facing concrete portal frame
      mb.addQuad(f1R1, f1L1, f1Lt1, f1Rt1, [0.30, 0.27, 0.25, 1.0], 0); // South hillside retaining wall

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
      var greenBays = [
        { x0: -2.98, x1: -0.20 }, // West lake-facing door bay
        { x0: 0.20,  x1: 3.10 }   // East lake-facing door bay
      ];
      for (var gb = 0; gb < greenBays.length; gb++) {
        var gBay = greenBays[gb];
        // Outer forest-green timber frame
        mb.addQuad(
          hPt(gBay.x0, yF1Bot + 0.03, zN0 - 0.03), hPt(gBay.x1, yF1Bot + 0.03, zN0 - 0.03),
          hPt(gBay.x1, yF1Top - 0.26, zN0 - 0.03), hPt(gBay.x0, yF1Top - 0.26, zN0 - 0.03),
          forestGreenDoor, 0
        );
        // 4 tall glass door leaves + 4 rectangular top transom lights per bay
        var leafSpan = (gBay.x1 - gBay.x0) / 4;
        for (var lf = 0; lf < 4; lf++) {
          var lxA = gBay.x0 + lf * leafSpan + 0.07;
          var lxB = gBay.x0 + (lf + 1) * leafSpan - 0.07;
          // Main door glass leaf
          mb.addQuad(
            hPt(lxA, yF1Bot + 0.12, zN0 - 0.05), hPt(lxB, yF1Bot + 0.12, zN0 - 0.05),
            hPt(lxB, yF1Top - 0.72, zN0 - 0.05), hPt(lxA, yF1Top - 0.72, zN0 - 0.05),
            glassSubCol, glassFlag
          );
          // Top rectangular transom pane
          mb.addQuad(
            hPt(lxA, yF1Top - 0.62, zN0 - 0.05), hPt(lxB, yF1Top - 0.62, zN0 - 0.05),
            hPt(lxB, yF1Top - 0.34, zN0 - 0.05), hPt(lxA, yF1Top - 0.34, zN0 - 0.05),
            glassSubCol, glassFlag
          );
        }
      }

      // East Side White-Framed 3-Panel Walk-Out Glass Door Facing the Dome Corridor (paraiso-east-solar-array-walkways.jpg!)
      mb.addQuad(
        hPt(hw1 + 0.02, yF1Bot + 0.05, -4.95), hPt(hw1 + 0.02, yF1Bot + 0.05, -1.95),
        hPt(hw1 + 0.02, yF1Top - 0.35, -1.95), hPt(hw1 + 0.02, yF1Top - 0.35, -4.95),
        whiteFrame, 0
      );
      for (var edp = 0; edp < 3; edp++) {
        var ezA = -4.85 + edp * 0.96, ezB = ezA + 0.84;
        mb.addQuad(
          hPt(hw1 + 0.04, yF1Bot + 0.14, ezA), hPt(hw1 + 0.04, yF1Bot + 0.14, ezB),
          hPt(hw1 + 0.04, yF1Top - 0.45, ezB), hPt(hw1 + 0.04, yF1Top - 0.45, ezA),
          glassSubCol, glassFlag
        );
      }

      // Lake-Front Terracotta Brick Patio + Twin Raised Brick Garden Planters & Central Steps (in front of Floor 1!)
      mb.addQuad(
        hPt(-3.80, yF1Bot + 0.03, -8.50), hPt(-3.80, yF1Bot + 0.03, zN0),
        hPt(3.80, yF1Bot + 0.03, zN0),    hPt(3.80, yF1Bot + 0.03, -8.50),
        terracottaBrick, 0
      );
      var frontPlanterSides = [-2.05, 2.05];
      for (var fp = 0; fp < frontPlanterSides.length; fp++) {
        var pCenter = hPt(frontPlanterSides[fp], yF1Bot - 0.12, -9.05);
        mb.addBox(pCenter[0], pCenter[1], pCenter[2], 2.75, 0.38, 1.05, houseYaw, terracottaBrick, 0, ink);
        mb.addBox(pCenter[0], pCenter[1] + 0.38, pCenter[2], 2.45, 0.06, 0.78, houseYaw, [0.20, 0.46, 0.22, 1.0], 0);
      }
      // Central 2 stone steps descending from the Floor 1 patio toward the Lake
      var stepN1 = hPt(0, yF1Bot - 0.14, -8.85), stepN2 = hPt(0, yF1Bot - 0.28, -9.35);
      mb.addBox(stepN1[0], stepN1[1], stepN1[2], 1.15, 0.18, 0.48, houseYaw, concreteGrey, 0, ink);
      mb.addBox(stepN2[0], stepN2[1], stepN2[2], 1.15, 0.18, 0.48, houseYaw, concreteGrey, 0, ink);

      // --- FLOOR 2 (y = 5.22m .. 7.82m, ly = -0.18 .. +2.42): Cantilevered Hardwood Home Office + Twin Chamfered Hexagonal Windows! ---
      var hw2 = 3.66, yF2Bot = -0.18, yF2Top = 2.42;
      var f2L0 = hPt(-hw2, yF2Bot, zN0 - 0.04), f2R0 = hPt(hw2, yF2Bot, zN0 - 0.04);
      var f2L1 = hPt(-hw2, yF2Bot, zN1),        f2R1 = hPt(hw2, yF2Bot, zN1);
      var f2Lt0 = hPt(-hw2, yF2Top, zN0 - 0.04), f2Rt0 = hPt(hw2, yF2Top, zN0 - 0.04);
      var f2Lt1 = hPt(-hw2, yF2Top, zN1),        f2Rt1 = hPt(hw2, yF2Top, zN1);
      mb.addQuad(f2L0, f2L1, f2Lt1, f2Lt0, woodDark, 0); // West Floor 2 hardwood wall
      mb.addQuad(f2R1, f2R0, f2Rt0, f2Rt1, woodDark, 0); // East Floor 2 hardwood wall
      mb.addQuad(f2L0, f2R0, f2Rt0, f2Lt0, woodWarm, 0); // North Lake-facing Floor 2 hardwood facade
      mb.addLine(f2L0, f2R0, ink); mb.addLine(f2Lt0, f2Rt0, ink);

      // Horizontal lap-siding accent lines & 3 timber knee braces under Floor 3 balcony beam
      for (var sd = 1; sd <= 4; sd++) {
        var ySiding = lerp(yF2Bot, yF2Top, sd / 5);
        mb.addLine(hPt(-hw2, ySiding, zN0 - 0.05), hPt(hw2, ySiding, zN0 - 0.05), [0.34, 0.20, 0.10, 0.45]);
      }
      var braceXs = [-3.25, 0.0, 3.25];
      for (var kbx = 0; kbx < braceXs.length; kbx++) {
        mb.addLine(
          hPt(braceXs[kbx], yF2Top - 0.55, zN0 - 0.06),
          hPt(braceXs[kbx], yF2Top + 0.02, zN0 - 0.62),
          pineSoffit
        );
      }

      // ICONIC TWIN CHAMFERED HEXAGONAL VALLEY WINDOWS on Floor 2 North Lake Facade!
      var chamferBays = [
        { x0: -2.92, x1: -0.22 }, // West chamfered bay
        { x0: 0.22,  x1: 2.92 }   // East chamfered bay (ErgoDox standing desk corner!)
      ];
      for (var cb = 0; cb < chamferBays.length; cb++) {
        var cBay = chamferBays[cb];
        var chCut = 0.62;
        var yMidBar = 0.74, yTopWin = 2.12, yBotWin = 0.08;
        var zWin = zN0 - 0.07;

        // Upper rectangular 3-pane sliding glass
        var u00 = hPt(cBay.x0, yMidBar, zWin), u10 = hPt(cBay.x1, yMidBar, zWin);
        var u11 = hPt(cBay.x1, yTopWin, zWin), u01 = hPt(cBay.x0, yTopWin, zWin);
        mb.addQuad(u00, u10, u11, u01, glassCol, glassFlag);

        // Lower 45-deg chamfered trapezoidal glass pane!
        var t00 = hPt(cBay.x0 + chCut, yBotWin, zWin);
        var t10 = hPt(cBay.x1 - chCut, yBotWin, zWin);
        var t11 = hPt(cBay.x1, yMidBar - 0.03, zWin);
        var t01 = hPt(cBay.x0, yMidBar - 0.03, zWin);
        mb.addQuad(t00, t10, t11, t01, glassCol, glassFlag);

        // Crisp silver/white aluminum window perimeter & 3-pane vertical sliding sash mullions
        mb.addLine(u01, u11, silverTrim);
        mb.addLine(u01, u00, silverTrim);
        mb.addLine(u11, u10, silverTrim);
        mb.addLine(u00, u10, silverTrim);
        mb.addLine(t01, t00, silverTrim);
        mb.addLine(t00, t10, silverTrim);
        mb.addLine(t10, t11, silverTrim);
        var m1x = lerp(cBay.x0, cBay.x1, 0.333), m2x = lerp(cBay.x0, cBay.x1, 0.667);
        mb.addLine(hPt(m1x, yMidBar, zWin - 0.01), hPt(m1x, yTopWin, zWin - 0.01), silverTrim);
        mb.addLine(hPt(m2x, yMidBar, zWin - 0.01), hPt(m2x, yTopWin, zWin - 0.01), silverTrim);
        mb.addLine(hPt((cBay.x0 + cBay.x1) * 0.5, yBotWin, zWin - 0.01), hPt((cBay.x0 + cBay.x1) * 0.5, yMidBar, zWin - 0.01), silverTrim);
      }

      // Small White-Framed Square Window on Far-West Edge of Floor 2 North Facade (paraiso-aframe-panoramic-facade.jpg!)
      mb.addQuad(
        hPt(-3.52, 0.74, zN0 - 0.06), hPt(-3.08, 0.74, zN0 - 0.06),
        hPt(-3.08, 1.22, zN0 - 0.06), hPt(-3.52, 1.22, zN0 - 0.06),
        whiteFrame, 0
      );
      mb.addQuad(
        hPt(-3.45, 0.81, zN0 - 0.08), hPt(-3.15, 0.81, zN0 - 0.08),
        hPt(-3.15, 1.15, zN0 - 0.08), hPt(-3.45, 1.15, zN0 - 0.08),
        glassCol, glassFlag
      );

      // Four Horizontal White-Framed East Clerestory Windows + North-East Tall Window on Floor 2!
      for (var cw = 0; cw < 4; cw++) {
        var cz0 = -4.45 + cw * 1.02, cz1 = cz0 + 0.86;
        mb.addQuad(
          hPt(hw2 + 0.02, 1.16, cz0), hPt(hw2 + 0.02, 1.16, cz1),
          hPt(hw2 + 0.02, 1.60, cz1), hPt(hw2 + 0.02, 1.60, cz0),
          whiteFrame, 0
        );
        mb.addQuad(
          hPt(hw2 + 0.04, 1.22, cz0 + 0.06), hPt(hw2 + 0.04, 1.22, cz1 - 0.06),
          hPt(hw2 + 0.04, 1.54, cz1 - 0.06), hPt(hw2 + 0.04, 1.54, cz0 + 0.06),
          glassCol, glassFlag
        );
      }
      // Tall East Corner Glazed Window near North Balcony
      mb.addQuad(
        hPt(hw2 + 0.02, 0.08, -6.30), hPt(hw2 + 0.02, 0.08, -5.30),
        hPt(hw2 + 0.02, 2.02, -5.30), hPt(hw2 + 0.02, 2.02, -6.30),
        whiteFrame, 0
      );
      mb.addQuad(
        hPt(hw2 + 0.04, 0.16, -6.22), hPt(hw2 + 0.04, 0.16, -5.38),
        hPt(hw2 + 0.04, 1.94, -5.38), hPt(hw2 + 0.04, 1.94, -6.22),
        glassCol, glassFlag
      );
      // West Floor 2 Orchard Window
      mb.addQuad(
        hPt(-hw2 - 0.02, 0.92, -1.35), hPt(-hw2 - 0.02, 0.92, -4.45),
        hPt(-hw2 - 0.02, 1.68, -4.45), hPt(-hw2 - 0.02, 1.68, -1.35),
        whiteFrame, 0
      );
      mb.addQuad(
        hPt(-hw2 - 0.04, 0.99, -1.45), hPt(-hw2 - 0.04, 0.99, -4.35),
        hPt(-hw2 - 0.04, 1.61, -4.35), hPt(-hw2 - 0.04, 1.61, -1.45),
        glassCol, glassFlag
      );

      // --- FLOOR 3 (y = 7.82m .. 11.75m, ly = +2.42 .. +6.35): Recessed Loft + Overhanging Pine-Soffit Roof + Dormers + Glass Balcony! ---
      var zRoofN0 = -7.95, zRoofN1 = 0.42;
      var hwRoofN = 4.48, yEaveN = 1.94, yApexN = 6.38;

      // Balcony timber deck beam & floor projecting forward from z = -6.15 out to z = -7.38
      mb.addQuad(
        hPt(-3.65, 2.34, -7.38), hPt(3.65, 2.34, -7.38),
        hPt(3.65, 2.54, -7.38),  hPt(-3.65, 2.54, -7.38),
        pineSoffit, 0
      );
      mb.addQuad(
        hPt(-3.55, 2.54, -7.38), hPt(-3.55, 2.54, -6.10),
        hPt(3.55, 2.54, -6.10),  hPt(3.55, 2.54, -7.38),
        woodWarm, 0
      );
      // Underside soffit of balcony overhang
      mb.addQuad(
        hPt(-3.65, 2.34, -7.38), hPt(-3.65, 2.34, zN0 - 0.04),
        hPt(3.65, 2.34, zN0 - 0.04), hPt(3.65, 2.34, -7.38),
        pineSoffit, 0, [0, -1, 0]
      );

      // Recessed Floor 3 Wooden Loft Gable Wall (z = -6.15) + Glazed Balcony Doors & Triangular Apex Lights!
      mb.addTri(hPt(-3.45, 2.54, -6.15), hPt(3.45, 2.54, -6.15), hPt(0, yApexN - 0.18, -6.15), woodWarm, 0);
      // Sliding glass balcony door on Floor 3
      mb.addQuad(
        hPt(-1.28, 2.56, -6.18), hPt(1.28, 2.56, -6.18),
        hPt(1.28, 4.42, -6.18),  hPt(-1.28, 4.42, -6.18),
        glassCol, glassFlag
      );
      mb.addLine(hPt(-1.28, 2.56, -6.19), hPt(1.28, 2.56, -6.19), silverTrim);
      mb.addLine(hPt(-1.28, 4.42, -6.19), hPt(1.28, 4.42, -6.19), silverTrim);
      mb.addLine(hPt(0, 2.56, -6.19), hPt(0, 5.75, -6.19), pineSoffit);
      // Upper triangular apex windows above Floor 3 door
      mb.addTri(hPt(-1.12, 4.54, -6.18), hPt(-0.08, 4.54, -6.18), hPt(-0.08, 5.65, -6.18), glassCol, glassFlag);
      mb.addTri(hPt(0.08, 4.54, -6.18),  hPt(1.12, 4.54, -6.18),  hPt(0.08, 5.65, -6.18),  glassCol, glassFlag);

      // South Gable of 6x7m Expansion + Glowing Triangular Clerestory Step above the 6x6m Roof!
      mb.addTri(hPt(hw2, 2.42, zN1), hPt(-hw2, 2.42, zN1), hPt(0, yApexN - 0.12, zN1), woodWarm, 0);
      mb.addTri(hPt(1.05, 5.15, zN1 + 0.03), hPt(-1.05, 5.15, zN1 + 0.03), hPt(0, yApexN - 0.25, zN1 + 0.03), glassCol, glassFlag);

      // Overhanging 6x7m Steep Corrugated A-Frame Roof + Warm Golden-Pine Underside Soffit!
      var rNL0 = hPt(-hwRoofN, yEaveN, zRoofN0), rNR0 = hPt(hwRoofN, yEaveN, zRoofN0);
      var rNL1 = hPt(-hwRoofN, yEaveN, zRoofN1), rNR1 = hPt(hwRoofN, yEaveN, zRoofN1);
      var rNP0 = hPt(0, yApexN, zRoofN0),        rNP1 = hPt(0, yApexN, zRoofN1);
      mb.addQuad(rNL0, rNL1, rNP1, rNP0, roofMetal, 0); // West outer roof
      mb.addQuad(rNR1, rNR0, rNP0, rNP1, roofMetal, 0); // East outer roof
      // Warm golden-pine underside soffit visible under the deep 1.8m front hood!
      var sNL0 = hPt(-hwRoofN + 0.08, yEaveN - 0.08, zRoofN0), sNR0 = hPt(hwRoofN - 0.08, yEaveN - 0.08, zRoofN0);
      var sNL1 = hPt(-hwRoofN + 0.08, yEaveN - 0.08, -6.10),   sNR1 = hPt(hwRoofN - 0.08, yEaveN - 0.08, -6.10);
      var sNP0 = hPt(0, yApexN - 0.12, zRoofN0),               sNP1 = hPt(0, yApexN - 0.12, -6.10);
      mb.addQuad(sNL1, sNL0, sNP0, sNP1, pineSoffit, 0);
      mb.addQuad(sNR0, sNR1, sNP1, sNP0, pineSoffit, 0);
      mb.addLine(rNP0, rNP1, ink);
      mb.addLine(rNL0, rNP0, pineSoffit); mb.addLine(rNR0, rNP0, pineSoffit);
      mb.addLine(rNL1, rNP1, ink); mb.addLine(rNR1, rNP1, ink);

      // Symmetrical Gabled East & West Roof Dormers (Mansardas) with Pitched Corrugated Roofs & Casement Windows!
      var dormerSides = [-1, 1];
      for (var dms = 0; dms < dormerSides.length; dms++) {
        var dsgn = dormerSides[dms];
        var dz0 = -4.25, dz1 = -1.75;
        var dxIn = dsgn * 1.15, dxOut = dsgn * 3.15;
        var dyBot = 3.10, dyTop = 4.52;
        var dcA = hPt(dxOut, dyBot, dz0), dcB = hPt(dxOut, dyBot, dz1);
        var dcC = hPt(dxOut, dyTop, dz1), dcD = hPt(dxOut, dyTop, dz0);
        if (dsgn > 0) {
          mb.addQuad(dcA, dcB, dcC, dcD, woodWarm, 0); // East dormer face
          mb.addQuad(hPt(dxOut, dyBot, dz1), hPt(dxIn, dyBot, dz1), hPt(dxIn, dyTop, dz1), hPt(dxOut, dyTop, dz1), woodDark, 0); // South cheek
          mb.addQuad(hPt(dxIn, dyBot, dz0), hPt(dxOut, dyBot, dz0), hPt(dxOut, dyTop, dz0), hPt(dxIn, dyTop, dz0), woodDark, 0); // North cheek
          // Pitched corrugated dormer roof overhang
          mb.addQuad(
            hPt(dxIn - 0.1, dyTop + 0.34, dz0 - 0.18), hPt(dxIn - 0.1, dyTop + 0.34, dz1 + 0.18),
            hPt(dxOut + 0.28, dyTop - 0.04, dz1 + 0.18), hPt(dxOut + 0.28, dyTop - 0.04, dz0 - 0.18),
            roofMetal, 0
          );
        } else {
          mb.addQuad(dcB, dcA, dcD, dcC, woodWarm, 0); // West dormer face
          mb.addQuad(hPt(dxIn, dyBot, dz1), hPt(dxOut, dyBot, dz1), hPt(dxOut, dyTop, dz1), hPt(dxIn, dyTop, dz1), woodDark, 0);
          mb.addQuad(hPt(dxOut, dyBot, dz0), hPt(dxIn, dyBot, dz0), hPt(dxIn, dyTop, dz0), hPt(dxOut, dyTop, dz0), woodDark, 0);
          mb.addQuad(
            hPt(dxOut - 0.28, dyTop - 0.04, dz0 - 0.18), hPt(dxOut - 0.28, dyTop - 0.04, dz1 + 0.18),
            hPt(dxIn + 0.1, dyTop + 0.34, dz1 + 0.18), hPt(dxIn + 0.1, dyTop + 0.34, dz0 - 0.18),
            roofMetal, 0
          );
        }
        // Outward dormer window + small white-framed South cheek casement window (visible in paraiso-east-solar-array-walkways.jpg!)
        var wxOut = dxOut + dsgn * 0.03;
        var dw0 = hPt(wxOut, dyBot + 0.45, dz0 + 0.55), dw1 = hPt(wxOut, dyBot + 0.45, dz1 - 0.55);
        var dw2 = hPt(wxOut, dyTop - 0.25, dz1 - 0.55), dw3 = hPt(wxOut, dyTop - 0.25, dz0 + 0.55);
        if (dsgn > 0) mb.addQuad(dw0, dw1, dw2, dw3, glassCol, glassFlag);
        else mb.addQuad(dw1, dw0, dw3, dw2, glassCol, glassFlag);
        mb.addLine(dw0, dw1, whiteFrame); mb.addLine(dw1, dw2, whiteFrame);
        mb.addLine(dw2, dw3, whiteFrame); mb.addLine(dw3, dw0, whiteFrame);

        var sxA = dsgn * 2.15, sxB = dsgn * 2.72;
        var sw0 = hPt(Math.max(sxA, sxB), dyBot + 0.72, dz1 + 0.03);
        var sw1 = hPt(Math.min(sxA, sxB), dyBot + 0.72, dz1 + 0.03);
        var sw2 = hPt(Math.min(sxA, sxB), dyBot + 1.14, dz1 + 0.03);
        var sw3 = hPt(Math.max(sxA, sxB), dyBot + 1.14, dz1 + 0.03);
        mb.addQuad(sw0, sw1, sw2, sw3, glassCol, glassFlag);
        mb.addLine(sw0, sw1, whiteFrame); mb.addLine(sw1, sw2, whiteFrame);
        mb.addLine(sw2, sw3, whiteFrame); mb.addLine(sw3, sw0, whiteFrame);
      }

      // =========================================================================
      // FRONT MODULE (Original 6x6m South Cabin on 5.40m Terrace + Reading Patio)
      // =========================================================================
      var zS0 = 0.38, zS1 = 6.45, zSRoof1 = 7.08;
      var hwS = 3.22, hwSRoof = 3.56, yEaveS = 0.28, yApexS = 5.22;

      // Shallow basalt plinth under 6x6m cabin
      var spL0 = hPt(-hwS, -0.55, zS0), spR0 = hPt(hwS, -0.55, zS0);
      var spL1 = hPt(-hwS, -0.55, zS1), spR1 = hPt(hwS, -0.55, zS1);
      var stL0 = hPt(-hwS, 0.0, zS0),   stR0 = hPt(hwS, 0.0, zS0);
      var stL1 = hPt(-hwS, 0.0, zS1),   stR1 = hPt(hwS, 0.0, zS1);
      mb.addQuad(spL0, spL1, stL1, stL0, [0.30, 0.27, 0.25, 1.0], 0);
      mb.addQuad(spR1, spR0, stR0, stR1, [0.30, 0.27, 0.25, 1.0], 0);
      mb.addQuad(spR1, spL1, stL1, stR1, [0.30, 0.27, 0.25, 1.0], 0);

      // Low side timber walls + South stained hardwood A-Frame Gable Wall
      mb.addQuad(stL0, stL1, hPt(-hwS, 0.72, zS1), hPt(-hwS, 0.72, zS0), woodDark, 0);
      mb.addQuad(stR1, stR0, hPt(hwS, 0.72, zS0),  hPt(hwS, 0.72, zS1),  woodDark, 0);
      mb.addQuad(stR1, stL1, hPt(-hwS, 0.55, zS1), hPt(hwS, 0.55, zS1),  woodWarm, 0);
      mb.addTri(hPt(hwS, 0.55, zS1), hPt(-hwS, 0.55, zS1), hPt(0, yApexS - 0.08, zS1), woodWarm, 0);

      // South Front Facade Doors & Windows (paraiso-golden-sunset-terrace.jpg & paraiso-east-solar-array-walkways.jpg!):
      // 1) West White-Framed 4x3 Multi-Pane Casement Window
      var wwX0 = -2.18, wwX1 = -0.68, wwY0 = 0.88, wwY1 = 1.90;
      mb.addQuad(
        hPt(wwX1, wwY0, zS1 + 0.03), hPt(wwX0, wwY0, zS1 + 0.03),
        hPt(wwX0, wwY1, zS1 + 0.03), hPt(wwX1, wwY1, zS1 + 0.03),
        whiteFrame, 0
      );
      mb.addQuad(
        hPt(wwX1 - 0.07, wwY0 + 0.07, zS1 + 0.05), hPt(wwX0 + 0.07, wwY0 + 0.07, zS1 + 0.05),
        hPt(wwX0 + 0.07, wwY1 - 0.07, zS1 + 0.05), hPt(wwX1 - 0.07, wwY1 - 0.07, zS1 + 0.05),
        glassCol, glassFlag
      );
      for (var wgC = 1; wgC <= 3; wgC++) {
        var gxW = lerp(wwX0 + 0.07, wwX1 - 0.07, wgC / 4);
        mb.addLine(hPt(gxW, wwY0 + 0.07, zS1 + 0.06), hPt(gxW, wwY1 - 0.07, zS1 + 0.06), whiteFrame);
      }
      for (var wgR = 1; wgR <= 2; wgR++) {
        var gyW = lerp(wwY0 + 0.07, wwY1 - 0.07, wgR / 3);
        mb.addLine(hPt(wwX0 + 0.07, gyW, zS1 + 0.06), hPt(wwX1 - 0.07, gyW, zS1 + 0.06), whiteFrame);
      }

      // 2) East 2-Panel White-Framed Sliding Glass Entry Door
      var sdX0 = 0.16, sdX1 = 1.78, sdY0 = 0.02, sdY1 = 2.16;
      mb.addQuad(
        hPt(sdX1, sdY0, zS1 + 0.03), hPt(sdX0, sdY0, zS1 + 0.03),
        hPt(sdX0, sdY1, zS1 + 0.03), hPt(sdX1, sdY1, zS1 + 0.03),
        whiteFrame, 0
      );
      mb.addQuad(
        hPt(sdX1 - 0.07, sdY0 + 0.06, zS1 + 0.05), hPt(sdX0 + 0.07, sdY0 + 0.06, zS1 + 0.05),
        hPt(sdX0 + 0.07, sdY1 - 0.07, zS1 + 0.05), hPt(sdX1 - 0.07, sdY1 - 0.07, zS1 + 0.05),
        glassCol, glassFlag
      );
      var sdMidX = (sdX0 + sdX1) * 0.5, sdMidY = (sdY0 + sdY1) * 0.5;
      mb.addLine(hPt(sdMidX, sdY0 + 0.06, zS1 + 0.06), hPt(sdMidX, sdY1 - 0.07, zS1 + 0.06), whiteFrame);
      mb.addLine(hPt(sdX0 + 0.07, sdMidY, zS1 + 0.06), hPt(sdX1 - 0.07, sdMidY, zS1 + 0.06), silverTrim);

      // 3) Upper South Sleeping-Loft Twin Vertical Windows
      mb.addQuad(
        hPt(-0.08, 2.95, zS1 + 0.04), hPt(-0.52, 2.95, zS1 + 0.04),
        hPt(-0.52, 4.15, zS1 + 0.04), hPt(-0.08, 4.15, zS1 + 0.04),
        glassCol, glassFlag
      );
      mb.addQuad(
        hPt(0.52, 2.95, zS1 + 0.04), hPt(0.08, 2.95, zS1 + 0.04),
        hPt(0.08, 4.15, zS1 + 0.04), hPt(0.52, 4.15, zS1 + 0.04),
        glassCol, glassFlag
      );

      // Steep Full-to-Ground 6x6m Corrugated A-Frame Roof + Overhanging South Soffit
      var rSL0 = hPt(-hwSRoof, yEaveS, zS0),     rSR0 = hPt(hwSRoof, yEaveS, zS0);
      var rSL1 = hPt(-hwSRoof, yEaveS, zSRoof1), rSR1 = hPt(hwSRoof, yEaveS, zSRoof1);
      var rSP0 = hPt(0, yApexS, zS0),            rSP1 = hPt(0, yApexS, zSRoof1);
      mb.addQuad(rSL0, rSL1, rSP1, rSP0, roofMetal, 0);
      mb.addQuad(rSR1, rSR0, rSP0, rSP1, roofMetal, 0);
      // South overhang pine soffit
      mb.addQuad(
        hPt(-hwSRoof + 0.08, yEaveS - 0.06, zS1), hPt(-hwSRoof + 0.08, yEaveS - 0.06, zSRoof1),
        hPt(0, yApexS - 0.10, zSRoof1),           hPt(0, yApexS - 0.10, zS1),
        pineSoffit, 0
      );
      mb.addQuad(
        hPt(hwSRoof - 0.08, yEaveS - 0.06, zSRoof1), hPt(hwSRoof - 0.08, yEaveS - 0.06, zS1),
        hPt(0, yApexS - 0.10, zS1),                  hPt(0, yApexS - 0.10, zSRoof1),
        pineSoffit, 0
      );
      mb.addLine(rSP0, rSP1, ink);
      mb.addLine(rSL1, rSP1, ink); mb.addLine(rSR1, rSP1, ink);

      // South Terracotta Reading Terrace + Blue Mosaic Curb + Round Woven Daybed Lounger!
      mb.addQuad(
        hPt(-3.35, 0.03, zS1),  hPt(-3.35, 0.03, 9.05),
        hPt(3.25, 0.03, 9.05),  hPt(3.25, 0.03, zS1),
        terracottaBrick, 0
      );
      mb.addQuad(
        hPt(3.25, 0.04, 9.15), hPt(-3.35, 0.04, 9.15),
        hPt(-3.35, 0.04, 8.95), hPt(3.25, 0.04, 8.95),
        [0.34, 0.56, 0.68, 1.0], 0
      );
      var daybedPos = hPt(-2.25, 0.04, 7.85);
      mb.addCylinder(daybedPos[0], daybedPos[1], daybedPos[2], 0.82, 0.88, 0.36, 10, [0.30, 0.18, 0.11, 1.0], 0);
      mb.addCylinder(daybedPos[0], daybedPos[1] + 0.37, daybedPos[2], 0.72, 0.72, 0.07, 10, [0.94, 0.94, 0.92, 1.0], 0);

      // Sansevieria (Espada-de-São-Jorge) Raised Stone Planter along the East Eave of 6x6m Cabin!
      var sansevBase = hPt(3.52, -0.18, 3.4);
      mb.addBox(sansevBase[0], sansevBase[1], sansevBase[2], 0.55, 0.28, 5.4, houseYaw, concreteGrey, 0, ink);
      for (var sv = 0; sv < 9; sv++) {
        var svPt = hPt(3.52 + ((sv % 2) * 0.12 - 0.06), 0.10, 1.1 + sv * 0.58);
        mb.addCylinder(svPt[0], svPt[1], svPt[2], 0.11, 0.02, 0.65 + (sv % 3) * 0.14, 4, [0.18, 0.56, 0.24, 1.0], 0);
      }

      // Stainless Steel Wood-Stove Chimney Flue + Ridge-Peak Starlink Dish!
      var fluePt = hPt(2.05, 2.35, 0.52);
      mb.addCylinder(fluePt[0], fluePt[1], fluePt[2], 0.08, 0.08, 2.15, 7, [0.78, 0.82, 0.86, 1.0], 0);
      var starlinkBase = hPt(0, yApexS, 6.25);
      mb.addCylinder(starlinkBase[0], starlinkBase[1], starlinkBase[2], 0.04, 0.04, 0.62, 5, [0.75, 0.78, 0.82, 1.0], 0);
      mb.addQuad(
        hPt(-0.24, yApexS + 0.58, 6.08), hPt(0.24, yApexS + 0.58, 6.08),
        hPt(0.24, yApexS + 0.74, 6.42),  hPt(-0.24, yApexS + 0.74, 6.42),
        whiteFrame, 0
      );

      // 13 Monocrystalline Solar Panels on East Roof Slopes (2x5 = 10 on 6x6m + 3 below East Dormer on 6x7m)
      var solarBlue = [0.06, 0.16, 0.36, 1.0];
      var solarFrame = [0.76, 0.86, 0.96, 0.82];
      for (var spR = 0; spR < 2; spR++) {
        var tLow = 0.14 + spR * 0.39, tHigh = tLow + 0.35;
        for (var spC = 0; spC < 5; spC++) {
          var zA = 0.68 + spC * 1.14, zB = zA + 1.03;
          var p00 = hPt(lerp(hwSRoof, 0, tLow) + 0.05,  lerp(yEaveS, yApexS, tLow) + 0.06,  zA);
          var p10 = hPt(lerp(hwSRoof, 0, tLow) + 0.05,  lerp(yEaveS, yApexS, tLow) + 0.06,  zB);
          var p11 = hPt(lerp(hwSRoof, 0, tHigh) + 0.05, lerp(yEaveS, yApexS, tHigh) + 0.06, zB);
          var p01 = hPt(lerp(hwSRoof, 0, tHigh) + 0.05, lerp(yEaveS, yApexS, tHigh) + 0.06, zA);
          mb.addQuad(p00, p10, p11, p01, solarBlue, 0);
          mb.addLine(p00, p10, solarFrame); mb.addLine(p10, p11, solarFrame);
          mb.addLine(p11, p01, solarFrame); mb.addLine(p01, p00, solarFrame);
        }
      }
      for (var spN = 0; spN < 3; spN++) {
        var znA = -4.25 + spN * 1.12, znB = znA + 1.00;
        var q00 = hPt(lerp(hwRoofN, 0, 0.07) + 0.05, lerp(yEaveN, yApexN, 0.07) + 0.06, znA);
        var q10 = hPt(lerp(hwRoofN, 0, 0.07) + 0.05, lerp(yEaveN, yApexN, 0.07) + 0.06, znB);
        var q11 = hPt(lerp(hwRoofN, 0, 0.36) + 0.05, lerp(yEaveN, yApexN, 0.36) + 0.06, znB);
        var q01 = hPt(lerp(hwRoofN, 0, 0.36) + 0.05, lerp(yEaveN, yApexN, 0.36) + 0.06, znA);
        mb.addQuad(q00, q10, q11, q01, solarBlue, 0);
        mb.addLine(q00, q10, solarFrame); mb.addLine(q10, q11, solarFrame);
        mb.addLine(q11, q01, solarFrame); mb.addLine(q01, q00, solarFrame);
      }

      // Translucent 3rd-Floor Tempered Glass Balcony Railing (drawn AFTER opaque Floor 3 loft wall behind it!)
      var railGlassCol = [0.64, 0.84, 0.94, 0.48];
      var zRail = -7.30;
      mb.addQuad(
        hPt(-2.42, 2.55, zRail), hPt(2.42, 2.55, zRail),
        hPt(2.42, 3.52, zRail),  hPt(-2.42, 3.52, zRail),
        railGlassCol, 0
      );
      // Triangular side corner glass panes fitting neatly into the A-Frame roof slopes
      mb.addTri(hPt(-3.45, 2.55, zRail), hPt(-2.46, 2.55, zRail), hPt(-2.46, 3.50, zRail), railGlassCol, 0);
      mb.addTri(hPt(2.46, 2.55, zRail),  hPt(3.45, 2.55, zRail),  hPt(2.46, 3.50, zRail),  railGlassCol, 0);
      mb.addLine(hPt(-2.44, 3.53, zRail - 0.01), hPt(2.44, 3.53, zRail - 0.01), whiteFrame);
      mb.addLine(hPt(-2.44, 2.56, zRail - 0.01), hPt(2.44, 2.56, zRail - 0.01), whiteFrame);
      for (var rp = -2; rp <= 2; rp++) {
        var rpx = rp * 1.21;
        mb.addLine(hPt(rpx, 2.55, zRail - 0.01), hPt(rpx, 3.53, zRail - 0.01), whiteFrame);
      }

      // Stepped Stone Garden Staircase along the 3.0m East Corridor Slope + Red-Brick Garden Pillar + Organ-Pipe Bamboo Planters!
      for (var stp = 0; stp < 9; stp++) {
        var stFrac = stp / 8;
        var stZ = lerp(24.9, 19.6, stFrac);
        var stX = lerp(95.75, 96.15, stFrac);
        var stY = computeTerrainElevation(stX, stZ);
        mb.addBox(stX, stY - 0.14, stZ, 1.18, 0.22, 0.56, 0.06, [0.34, 0.30, 0.28, 1.0], 0, curbWhite);
      }
      // Little Red-Brick Garden Pillar with Pitched Terracotta Cap in the Y-Walkway Fork (98.0, 24.0)
      var pilY = computeTerrainElevation(98.0, 24.0);
      mb.addBox(98.0, pilY, 24.0, 0.46, 0.82, 0.46, 0.12, terracottaBrick, 0, ink);
      mb.addCylinder(98.0, pilY + 0.82, 24.0, 0.38, 0.06, 0.22, 4, [0.72, 0.36, 0.18, 1.0], 0);
      // Stepped Giant Golden-Bamboo Organ-Pipe Planters (paraiso-2025-aug-bamboo-organ-planters.jpg!)
      for (var bop = 0; bop < 7; bop++) {
        var bxOp = 94.8 + bop * 0.26;
        var bzOp = 25.4 - bop * 0.12;
        var byOp = computeTerrainElevation(bxOp, bzOp);
        var bHeight = 0.28 + bop * 0.11;
        mb.addCylinder(bxOp, byOp, bzOp, 0.10, 0.10, bHeight, 7, [0.80, 0.60, 0.24, 1.0], 0);
        mb.addLowPolySphere(bxOp, byOp + bHeight + 0.05, bzOp, 0.11, 0.07, 0.11, 3, 5, [0.22, 0.64, 0.28, 1.0], 0);
      }

      // --- B. Ø 6,0 m Geodesic Dome Greenhouse (cx=100.15, cz=18.85, r=3.0m) + Interior Brick Mandala ---
      var dCx = 100.15, dCz = 18.85, dR = 3.0;
      var dY = computeTerrainElevation(dCx, dCz);
      mb.addGroundShadowDisc(dCx, dCz, 3.3, sun.dir);

      // Interior Concentric Terracotta Brick Mandala & Raised Circular Mosaic Vegetable Ring!
      mb.addCylinder(dCx, dY + 0.02, dCz, 2.75, 2.75, 0.08, 16, [0.64, 0.32, 0.20, 1.0], 0);
      mb.addCylinder(dCx, dY + 0.08, dCz, 0.62, 0.62, 0.35, 10, [0.22, 0.58, 0.28, 1.0], 0);
      for (var mbSeg = 0; mbSeg < 14; mbSeg++) {
        if (mbSeg === 7) continue; // West portal walkway gap!
        var ma0 = (mbSeg / 14) * Math.PI * 2;
        var ma1 = ((mbSeg + 0.82) / 14) * Math.PI * 2;
        var bedX = dCx + Math.cos((ma0 + ma1) * 0.5) * 2.25;
        var bedZ = dCz + Math.sin((ma0 + ma1) * 0.5) * 2.25;
        mb.addBox(bedX, dY + 0.06, bedZ, 0.72, 0.44, 0.85, -(ma0 + ma1) * 0.5, [0.85, 0.88, 0.92, 1.0], 0);
        mb.addLowPolySphere(bedX, dY + 0.62, bedZ, 0.42, 0.32, 0.42, 3, 5, [0.16, 0.62, 0.26, 1.0], 0);
      }

      // West Portal Vestibule of the Dome
      mb.addBox(97.1, dY, 18.75, 0.9, 1.95, 1.15, 0, [0.76, 0.88, 0.80, 0.55], sun.isNight ? 2.0 : 0, [0.55, 0.38, 0.20, 0.85]);

      // Geodesic Triangulated Dome Shell + Wooden V3 Strut Wireframe
      var domeRings = 5, domeSectors = 14;
      var domeFilmCol = sun.isNight ? [0.88, 0.82, 0.52, 0.46] : [0.78, 0.93, 0.84, 0.42];
      var domeFilmFlag = sun.isNight ? 2.0 : 0.0;
      var strutWoodCol = [0.62, 0.42, 0.22, 0.92];
      for (var dr = 0; dr < domeRings; dr++) {
        var phi0 = (dr / domeRings) * (Math.PI * 0.52);
        var phi1 = ((dr + 1) / domeRings) * (Math.PI * 0.52);
        for (var ds = 0; ds < domeSectors; ds++) {
          var thA0 = ((ds + (dr % 2) * 0.5) / domeSectors) * Math.PI * 2;
          var thA1 = ((ds + 1 + (dr % 2) * 0.5) / domeSectors) * Math.PI * 2;
          var thB0 = ((ds + ((dr + 1) % 2) * 0.5) / domeSectors) * Math.PI * 2;
          var thB1 = ((ds + 1 + ((dr + 1) % 2) * 0.5) / domeSectors) * Math.PI * 2;

          function dPt(phi, th) {
            return [
              dCx + Math.sin(phi) * Math.cos(th) * dR,
              dY + Math.cos(phi) * dR * 1.02,
              dCz + Math.sin(phi) * Math.sin(th) * dR
            ];
          }
          var vA0 = dPt(phi0, thA0), vA1 = dPt(phi0, thA1);
          var vB0 = dPt(phi1, thB0), vB1 = dPt(phi1, thB1);
          if (dr > 0) {
            mb.addTri(vA0, vB0, vA1, domeFilmCol, domeFilmFlag);
          }
          mb.addTri(vA1, vB0, vB1, domeFilmCol, domeFilmFlag);
          mb.addLine(vB0, vB1, strutWoodCol);
          mb.addLine(vA1, vB0, strutWoodCol);
          mb.addLine(vA1, vB1, strutWoodCol);
        }
      }

      // --- C. 3-Tier Concentric Stepped Basalt & Cobblestone Lake + Deep Circular Stone Refuge Well (98.1, 10.1 • 5,4x6,8m) ---
      var pondCx = 98.1, pondCz = 10.1;
      var pondRimY = computeTerrainElevation(94.6, 10.1);
      var basaltStone = [0.22, 0.25, 0.30, 1.0];
      var basaltShelf = [0.34, 0.32, 0.30, 1.0];
      for (var ptier = 0; ptier < 3; ptier++) {
        var rxT = 3.05 - ptier * 0.46;
        var rzT = 4.05 - ptier * 0.50;
        var yTier = pondRimY - 0.14 - ptier * 0.30;
        var tierCol = (ptier % 2 === 0) ? basaltStone : basaltShelf;
        mb.addBox(pondCx, yTier - 0.28, pondCz - rzT, rxT * 2 + 0.36, 0.34, 0.38, 0.04, tierCol, 0, ink);
        mb.addBox(pondCx, yTier - 0.28, pondCz + rzT, rxT * 2 + 0.36, 0.34, 0.38, 0.04, tierCol, 0, ink);
        mb.addBox(pondCx - rxT, yTier - 0.28, pondCz, 0.38, 0.34, rzT * 2 - 0.2, 0.04, tierCol, 0, ink);
        mb.addBox(pondCx + rxT, yTier - 0.28, pondCz, 0.38, 0.34, rzT * 2 - 0.2, 0.04, tierCol, 0, ink);
      }
      // Deep Circular Basalt Stone Thermal-Refuge Well on the SW corner of the Pond (paraiso-2025-feb-terraced-stone-pond.jpg!)
      var wellCx = 96.35, wellCz = 12.35;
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
      // Translucent Rippling Water Sheet across the Pond Basin (drawn AFTER stepped shelves & cobblestone floor so underwater tiers remain visible!)
      var wGridX = 5, wGridZ = 6;
      var yWater = pondRimY - 0.22;
      var waterTranslucent = [0.10, 0.50, 0.58, 0.62];
      for (var wxI = 0; wxI < wGridX; wxI++) {
        var wxA = lerp(95.3, 100.9, wxI / wGridX), wxB = lerp(95.3, 100.9, (wxI + 1) / wGridX);
        for (var wzI = 0; wzI < wGridZ; wzI++) {
          var wzA = lerp(6.3, 13.9, wzI / wGridZ), wzB = lerp(6.3, 13.9, (wzI + 1) / wGridZ);
          mb.addQuad([wxA, yWater, wzA], [wxA, yWater, wzB], [wxB, yWater, wzB], [wxB, yWater, wzA], waterTranslucent, 1.0);
        }
      }

      // --- D. Bamboo Web Pavilion (105.0, 10.0 • 4,5m x 8,6m arched canopy) ---
      var bCx = 104.9, bCz = 10.0;
      var bY = computeTerrainElevation(bCx, bCz);
      mb.addGroundShadowDisc(bCx, bCz, 4.6, sun.dir);
      // Wooden deck platform
      mb.addBox(bCx, bY, bCz, 5.8, 0.32, 8.8, 0.05, [0.46, 0.32, 0.20, 1.0], 0, ink);
      var bambooCol = sun.isNight ? [0.95, 0.78, 0.42, 1.0] : [0.76, 0.62, 0.30, 1.0];
      var bambooCanopy = sun.isNight ? [0.38, 0.54, 0.92, 0.65] : [0.68, 0.58, 0.28, 0.78];
      var bambooFlag = sun.isNight ? 2.0 : 0.0;
      // 4 Bamboo corner culm clusters + central tree-column of arches!
      var bCorners = [[-2.6, -4.0], [2.6, -4.0], [2.6, 4.0], [-2.6, 4.0], [0, 0]];
      for (var bc = 0; bc < bCorners.length; bc++) {
        mb.addCylinder(bCx + bCorners[bc][0], bY + 0.32, bCz + bCorners[bc][1], 0.16, 0.12, 3.4, 6, [0.72, 0.58, 0.26, 1.0], 0);
      }
      // Woven Bamboo Web Arched Roof
      for (var ba = -4; ba <= 4; ba++) {
        var zOff = ba * 1.0;
        var archPts = [];
        for (var asg = 0; asg <= 8; asg++) {
          var u = (asg / 8) * 2 - 1; // -1..1
          var archH = 3.85 - u * u * 0.95 + Math.cos(ba * 0.5) * 0.18;
          archPts.push([bCx + u * 3.1, bY + archH, bCz + zOff]);
        }
        for (var k = 0; k < archPts.length - 1; k++) {
          mb.addLine(archPts[k], archPts[k + 1], bambooCol);
          if (ba < 4) {
            var nextZ = (ba + 1) * 1.0;
            var u0 = (k / 8) * 2 - 1, u1 = ((k + 1) / 8) * 2 - 1;
            var h0N = 3.85 - u0 * u0 * 0.95 + Math.cos((ba + 1) * 0.5) * 0.18;
            var h1N = 3.85 - u1 * u1 * 0.95 + Math.cos((ba + 1) * 0.5) * 0.18;
            mb.addQuad(
              archPts[k],
              [bCx + u0 * 3.1, bY + h0N, bCz + nextZ],
              [bCx + u1 * 3.1, bY + h1N, bCz + nextZ],
              archPts[k + 1],
              bambooCanopy, bambooFlag
            );
          }
        }
      }

      // --- E. Ateliê (63.6, 11.2 • 8,6m x 8,2m + NW Wing, Chevron Wood + Emerald Glass-Bottle Wall!) ---
      var aCx = 63.6, aCz = 11.2, aYaw = 0.47; // aligned with Limite Leste/Oeste angle!
      var aY = computeTerrainElevation(aCx, aCz);
      mb.addGroundShadowDisc(aCx, aCz, 5.4, sun.dir);
      mb.addBox(aCx, aY, aCz, 8.2, 3.2, 7.8, aYaw, [0.48, 0.31, 0.18, 1.0], 0, ink);
      // NW Wing with Glowing Emerald Recycled Glass-Bottle Wall!
      var emeraldWall = sun.isNight ? [0.18, 0.92, 0.55, 0.95] : [0.14, 0.68, 0.45, 0.92];
      mb.addBox(aCx - 4.4, aY, aCz - 2.4, 3.4, 2.8, 3.0, aYaw, emeraldWall, sun.isNight ? 2.0 : 0.0, ink);
      // Hipped Roof of Ateliê + White Slatted Overhead Gate
      mb.addCylinder(aCx, aY + 3.2, aCz, 6.1, 0.3, 2.0, 4, [0.54, 0.36, 0.24, 1.0], 0);
      mb.addBox(aCx + 2.4, aY + 2.55, aCz + 3.2, 3.6, 0.12, 2.2, aYaw, [0.92, 0.95, 0.98, 0.95], 0, ink);

      // --- F. Casinha (79.7, 9.8 • 6,4m x 7,9m) ---
      var cCx = 79.7, cCz = 9.8;
      var cY = computeTerrainElevation(cCx, cCz);
      mb.addGroundShadowDisc(cCx, cCz, 4.4, sun.dir);
      mb.addBox(cCx, cY, cCz, 8.2, 2.7, 6.4, 0.07, [0.52, 0.35, 0.21, 1.0], 0, ink);
      mb.addCylinder(cCx, cY + 2.7, cCz, 5.4, 0.4, 1.45, 4, [0.62, 0.42, 0.24, 1.0], 0);

      // --- G. Área do Fogo (Half-Moon Stone Bench + Campfire at 70.0, 13.55) ---
      var fCx = 70.0, fCz = 13.55;
      var fY = computeTerrainElevation(fCx, fCz);
      mb.addCylinder(fCx, fY, fCz, 1.05, 0.95, 0.32, 10, [0.34, 0.24, 0.20, 1.0], 0);
      // Glowing campfire core
      var firePulse = 0.88 + 0.12 * Math.sin((state.timeSec || 0) * 6.5);
      mb.addLowPolySphere(fCx, fY + 0.45, fCz, 0.48 * firePulse, 0.62 * firePulse, 0.48 * firePulse, 4, 6, [1.0, 0.46, 0.10, 0.95], 2.0);
      // Curved stone bench arc south of firepit
      for (var fb = 0; fb < 7; fb++) {
        var fa = 0.25 + (fb / 6) * 2.4;
        mb.addBox(fCx + Math.cos(fa) * 3.1, fY, fCz + Math.sin(fa) * 2.6, 1.05, 0.48, 0.55, -fa, [0.42, 0.32, 0.26, 1.0], 0);
      }

      // --- H. Depósito (48.7, 15.0 • 6,0m x 10,2m) ---
      var dpCx = 48.7, dpCz = 15.0, dpYaw = 0.35;
      var dpY = computeTerrainElevation(dpCx, dpCz);
      mb.addGroundShadowDisc(dpCx, dpCz, 5.2, sun.dir);
      mb.addBox(dpCx, dpY, dpCz, 9.2, 2.8, 5.4, dpYaw, [0.44, 0.28, 0.17, 1.0], 0, ink);
      mb.addBox(dpCx + 0.3, dpY + 2.8, dpCz - 0.8, 9.8, 0.22, 7.6, dpYaw, [0.55, 0.38, 0.24, 1.0], 0, ink);

      // --- I. Basalt Retaining Wall along South Garage Border (93.4, 41.0 -> 111.9, 44.8) ---
      for (var rw = 0; rw < 12; rw++) {
        var rt = (rw + 0.5) / 12;
        var wx = lerp(93.4, 111.9, rt);
        var wz = lerp(41.0, 44.8, rt);
        var wy = computeTerrainElevation(wx, wz - 0.8);
        mb.addBox(wx, wy - 1.35, wz, 1.65, 1.55, 0.55, 0.20, [0.36, 0.26, 0.20, 1.0], 0, ink);
      }
    }

    // 3. All 142 Planted Orchard & Agroforestry Trees (when Pomar layer is active)
    var pickTargets = [];

    if (layerState.structures !== false) {
      pickTargets.push(
        { type: 'structure', id: 'dome', label: 'Domo • Estufa (Ø 6m)', x: 100.15, y: computeTerrainElevation(100.15, 18.85) + 3.2, z: 18.85, color: '#4ade80' },
        { type: 'structure', id: 'main-house', label: 'Casa A-Frame (3 Pisos • 13 Painéis)', x: 91.85, y: computeTerrainElevation(91.4, 29.8) + 6.9, z: 22.75, color: '#10b981' },
        { type: 'structure', id: 'atelie', label: 'Ateliê & Dome-Builder', x: 63.6, y: computeTerrainElevation(63.6, 11.2) + 4.8, z: 11.2, color: '#c084fc' },
        { type: 'structure', id: 'bamboo-structure', label: 'Bambu & Redes', x: 104.9, y: computeTerrainElevation(104.9, 10.0) + 4.0, z: 10.0, color: '#84cc16' },
        { type: 'structure', id: 'wip-pond', label: 'Lago de Pedra', x: 98.1, y: computeTerrainElevation(98.1, 10.1) + 0.8, z: 10.1, color: '#38bdf8' },
        { type: 'structure', id: 'little-house', label: 'Casinha', x: 79.7, y: computeTerrainElevation(79.7, 9.8) + 3.9, z: 9.8, color: '#f59e0b' },
        { type: 'structure', id: 'half-moon-campfire', label: 'Fogueira & Meia-Lua', x: 70.0, y: computeTerrainElevation(70.0, 13.55) + 1.4, z: 13.55, color: '#fb923c' },
        { type: 'structure', id: 'deposito-madeira', label: 'Depósito', x: 48.7, y: computeTerrainElevation(48.7, 15.0) + 3.2, z: 15.0, color: '#fb923c' }
      );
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
    var beatElapsed = (typeof state.heartbeatElapsedSec === 'number')
      ? state.heartbeatElapsedSec
      : ((state.timeSec || 0) - (typeof state.heartbeatStartSec === 'number' ? state.heartbeatStartSec : -99));
    var beat3d = computeHeartbeatScale(beatElapsed, state.reducedMotion);
    var beat3dActive = beat3d > 1.001;

    if (layerState.plants !== false && visiblePlants.length > 0) {
      for (var pi = 0; pi < visiblePlants.length; pi++) {
        var plant = visiblePlants[pi];
        var pins = parsePinsFn ? parsePinsFn(plant) : [];
        var catMeta = (state.categoryMap && state.categoryMap[plant.categoria_id]) || { cor_hex: '#10b981' };
        var catRgb = hexToRgb01(catMeta.cor_hex, [0.15, 0.68, 0.36]);

        // Growth scale factor based on planting year vs growthYear slider (2022..2032)
        var plantYr = Number(plant.ano_base) || 2026;
        var ageYears = Math.max(0.45, growthYear - plantYr + 1.2);
        var maturity = clamp(0.48 + Math.sqrt(ageYears) * 0.28, 0.45, 1.42);

        for (var pk = 0; pk < pins.length; pk++) {
          var tx = Number(pins[pk].x), tz = Number(pins[pk].y);
          if (!Number.isFinite(tx) || !Number.isFinite(tz)) continue;
          var ty = computeTerrainElevation(tx, tz);
          var cid = String(plant.categoria_id || '');
          var pid = String(plant.id || '');
          var isSelected = Boolean(selectedPlantMap[pid]);
          var isHoveredExt = state.hoveredPlantId === pid;
          var isBumping = isSelected || isHoveredExt || Boolean(state.fewPlantBump);
          var topY = ty + 2.4 * maturity;

          mb.addGroundShadowDisc(tx, tz, 1.05 * maturity, sun.dir);

          if (cid.indexOf('bananeiras') !== -1 || pid.indexOf('banana') !== -1 || pid.indexOf('heliconia') !== -1) {
            // Tropical Banana / Heliconia Arching Leaf Rosette
            var bH = 2.1 * maturity;
            mb.addCylinder(tx, ty, tz, 0.16 * maturity, 0.11 * maturity, bH * 0.65, 6, [0.36, 0.52, 0.22, 1.0], 0);
            for (var bl = 0; bl < 6; bl++) {
              var baAng = (bl / 6) * Math.PI * 2 + (pi % 3) * 0.3;
              var lx1B = tx + Math.cos(baAng) * 1.45 * maturity;
              var lz1B = tz + Math.sin(baAng) * 1.45 * maturity;
              var lxMid = tx + Math.cos(baAng) * 0.78 * maturity;
              var lzMid = tz + Math.sin(baAng) * 0.78 * maturity;
              var perpX = -Math.sin(baAng) * 0.24 * maturity;
              var perpZ = Math.cos(baAng) * 0.24 * maturity;
              mb.addQuad(
                [tx, ty + bH * 0.62, tz],
                [lxMid + perpX, ty + bH * 0.96, lzMid + perpZ],
                [lx1B, ty + bH * 0.55, lz1B],
                [lxMid - perpX, ty + bH * 0.92, lzMid - perpZ],
                [0.24, 0.68, 0.24, 1.0], 0
              );
            }
            topY = ty + bH * 1.05;
          } else if (pid.indexOf('araucaria') !== -1) {
            // Iconic Southern Brazilian Araucaria angustifolia Candelabrum!
            var arH = 4.2 * maturity;
            mb.addCylinder(tx, ty, tz, 0.22 * maturity, 0.14 * maturity, arH, 7, [0.38, 0.24, 0.16, 1.0], 0);
            mb.addLowPolySphere(tx, ty + arH, tz, 1.85 * maturity, 0.42 * maturity, 1.85 * maturity, 3, 8, [0.10, 0.44, 0.22, 1.0], 0);
            topY = ty + arH + 0.5;
          } else if (cid.indexOf('palmeiras') !== -1 || pid.indexOf('palmeira') !== -1 || pid.indexOf('coco') !== -1 || pid.indexOf('pupunha') !== -1 || pid.indexOf('acai') !== -1) {
            // Pinnate / Bismarckia Silver-Blue or Tropical Palm Crown
            var plmH = 3.1 * maturity;
            var isBluePalm = pid.indexOf('azul') !== -1 || pid.indexOf('bismarckia') !== -1;
            var frondCol = isBluePalm ? [0.42, 0.66, 0.72, 1.0] : [0.18, 0.60, 0.26, 1.0];
            mb.addCylinder(tx, ty, tz, 0.18 * maturity, 0.12 * maturity, plmH * 0.75, 6, [0.46, 0.38, 0.28, 1.0], 0);
            for (var pf = 0; pf < 7; pf++) {
              var pAng = (pf / 7) * Math.PI * 2;
              var fxEnd = tx + Math.cos(pAng) * 1.55 * maturity;
              var fzEnd = tz + Math.sin(pAng) * 1.55 * maturity;
              mb.addTri(
                [tx, ty + plmH * 0.76, tz],
                [tx + Math.cos(pAng + 0.22) * 0.9 * maturity, ty + plmH * 0.98, tz + Math.sin(pAng + 0.22) * 0.9 * maturity],
                [fxEnd, ty + plmH * 0.54, fzEnd],
                frondCol, 0
              );
            }
            topY = ty + plmH;
          } else if (cid.indexOf('viticultura') !== -1 || pid.indexOf('uva-') === 0 || pid.indexOf('maracuja') !== -1) {
            // Wooden Espalier / Grapevine Trellis with Purple Fruit Accent
            var trH = 1.65;
            mb.addBox(tx - 0.55, ty, tz, 0.10, trH, 0.10, 0, [0.45, 0.30, 0.18, 1.0], 0);
            mb.addBox(tx + 0.55, ty, tz, 0.10, trH, 0.10, 0, [0.45, 0.30, 0.18, 1.0], 0);
            mb.addBox(tx, ty + trH * 0.75, tz, 1.35, 0.55, 0.38, 0, [0.22, 0.58, 0.25, 1.0], 0);
            mb.addLowPolySphere(tx, ty + trH * 0.62, tz + 0.18, 0.16, 0.22, 0.16, 3, 5, [0.52, 0.22, 0.68, 1.0], 0);
            topY = ty + trH + 0.35;
          } else if (cid.indexOf('especiarias') !== -1 || cid.indexOf('medicinais') !== -1 || pid.indexOf('hortela') !== -1 || pid.indexOf('babosa') !== -1 || pid.indexOf('morango') !== -1) {
            // Compact Understory Herb / Spice Mound
            var shR = 0.65 * maturity;
            mb.addLowPolySphere(tx, ty + shR * 0.65, tz, shR, shR * 0.75, shR, 4, 6, [0.20, 0.62, 0.34, 1.0], 0);
            topY = ty + shR * 1.45;
          } else {
            // Standard Orchard Fruit Tree (Citrus, Stone Fruit, Native Myrtaceae, Tropicals)
            var trkH = 1.15 * maturity;
            var crnR = 1.08 * maturity;
            mb.addCylinder(tx, ty, tz, 0.15 * maturity, 0.10 * maturity, trkH, 6, [0.40, 0.26, 0.16, 1.0], 0);
            var foliageCol = [
              lerp(0.14, catRgb[0], 0.25),
              lerp(0.54, catRgb[1], 0.28),
              lerp(0.22, catRgb[2], 0.20),
              1.0
            ];
            if (pid.indexOf('sakura') !== -1) {
              foliageCol = [0.92, 0.56, 0.72, 1.0]; // Cherry blossom crown!
            }
            mb.addLowPolySphere(tx, ty + trkH + crnR * 0.62, tz, crnR, crnR * 0.88, crnR, 4, 7, foliageCol, 0);

            // Fruit / blossom jewels on mature citrus & stone-fruit crowns
            if (cid === 'citricas' || cid.indexOf('caroco') !== -1) {
              var fruitCol = cid === 'citricas' ? [0.98, 0.62, 0.08, 1.0] : [0.92, 0.26, 0.38, 1.0];
              for (var fj = 0; fj < 3; fj++) {
                var fAng = fj * 2.1 + pi;
                mb.addLowPolySphere(
                  tx + Math.cos(fAng) * crnR * 0.78,
                  ty + trkH + crnR * 0.55,
                  tz + Math.sin(fAng) * crnR * 0.78,
                  0.13, 0.13, 0.13, 3, 4, fruitCol, 0
                );
              }
            }
            topY = ty + trkH + crnR * 1.55;
          }

          // Physical 3D 4-Line Botanical Plaque Stake at the base of every planted tree!
          mb.addBox(tx + 0.38, ty, tz + 0.32, 0.05, 0.42, 0.05, 0, [0.55, 0.40, 0.24, 1.0], 0);
          mb.addBox(tx + 0.38, ty + 0.38, tz + 0.32, 0.34, 0.22, 0.04, 0.25, isSelected ? [0.98, 0.78, 0.18, 1.0] : [0.12, 0.16, 0.22, 1.0], isSelected ? 2.0 : 0.0);

          if (isSelected || isHoveredExt || (isBumping && beat3dActive)) {
            var ringR = (isHoveredExt ? 1.15 : 0.95) * (beat3dActive ? beat3d : 1.0);
            mb.addCylinder(tx, ty + 0.04, tz, ringR, ringR, 0.09, 12, isHoveredExt ? [1.0, 0.90, 0.25, 0.92] : [0.98, 0.78, 0.18, 0.85], 2.0);
          }

          var suffix = pins.length > 1 ? ' #' + (pk + 1) : '';
          var pLines = formatLinesFn
            ? formatLinesFn(plant)
            : { line1: plant.nome_popular, line2: plant.nome_cientifico, line3: plant.placa_linha_3 || '', line4: 'Plantio: ' + (plant.plantio || '') };
          pickTargets.push({
            type: 'plant',
            id: plant.id,
            pinIndex: pk,
            plant: plant,
            lines: pLines,
            label: plant.nome_popular + suffix,
            isSelected: isSelected,
            isHoveredExt: isHoveredExt,
            isBumping: isBumping,
            x: tx,
            y: topY,
            baseY: ty,
            z: tz,
            color: catMeta.cor_hex || '#10b981'
          });
        }
      }
    }

    // 4. Living 3D Biodiversity, Fauna, Fungi & Woodwork Markers
    if (visibleBio.length > 0) {
      var tAnim = state.reducedMotion ? 0 : (state.timeSec || 0);
      for (var bi = 0; bi < visibleBio.length; bi++) {
        var bio = visibleBio[bi];
        var bx = Number(bio.mapa_x), bz = Number(bio.mapa_y);
        if (!Number.isFinite(bx) || !Number.isFinite(bz) || bio.mapa_x === '' || bio.mapa_y === '') continue;
        var by = computeTerrainElevation(bx, bz);
        var gMeta = getGroupMetaFn ? getGroupMetaFn(bio.grupo_id) : { color: '#f59e0b', shortLabel: bio.grupo_id };
        var gRgb = hexToRgb01(gMeta.color, [0.96, 0.62, 0.04]);

        var bob = Math.sin(tAnim * 2.4 + bi * 0.7) * 0.14;
        var markerY = by + 0.85 + bob;

        if (bio.grupo_id === 'insetos') {
          // Gently fluttering 3D butterfly/arthropod wings
          var flap = Math.sin(tAnim * 7.5 + bi * 1.3) * 0.22;
          var iy = by + 1.05 + bob;
          mb.addTri([bx, iy, bz], [bx - 0.28, iy + 0.16 + flap, bz - 0.12], [bx - 0.22, iy + 0.04 + flap, bz + 0.16], gRgb, 2.0);
          mb.addTri([bx, iy, bz], [bx + 0.28, iy + 0.16 + flap, bz - 0.12], [bx + 0.22, iy + 0.04 + flap, bz + 0.16], gRgb, 2.0);
          markerY = iy + 0.25;
        } else if (bio.grupo_id === 'fauna') {
          // Perched / gliding wild bird silhouette
          var fy = by + 1.55 + bob * 1.2;
          mb.addLowPolySphere(bx, fy, bz, 0.24, 0.16, 0.16, 3, 5, gRgb, 2.0);
          markerY = fy + 0.28;
        } else if (bio.grupo_id === 'fungos') {
          // Mushroom cap on forest floor (glows softly at night like Phallus indusiatus!)
          mb.addCylinder(bx, by, bz, 0.06, 0.05, 0.26, 5, [0.92, 0.90, 0.84, 1.0], 0);
          mb.addLowPolySphere(bx, by + 0.28, bz, 0.22, 0.14, 0.22, 3, 6, gRgb, sun.isNight ? 2.0 : 0.0);
          markerY = by + 0.55;
        } else {
          // Glowing floating diamond/gemstone beacon
          mb.addLowPolySphere(bx, by + 0.75 + bob * 0.5, bz, 0.20, 0.26, 0.20, 2, 4, gRgb, 2.0);
          markerY = by + 1.05;
        }

        var isBioSelected = Boolean(selectedBioMap[bio.id]);
        var isBioHoveredExt = state.hoveredBioId === bio.id;
        var isBioBumping = isBioSelected || isBioHoveredExt || Boolean(state.fewBioBump);
        if (isBioSelected || isBioHoveredExt || (isBioBumping && beat3dActive)) {
          var bRingR = (isBioHoveredExt ? 0.95 : 0.75) * (beat3dActive ? beat3d : 1.0);
          mb.addCylinder(bx, by + 0.04, bz, bRingR, bRingR, 0.08, 10, [gRgb[0], gRgb[1], gRgb[2], 0.88], 2.0);
        }

        pickTargets.push({
          type: 'bio',
          id: bio.id,
          bio: bio,
          grupo_id: bio.grupo_id,
          label: bio.nome_popular,
          isSelected: isBioSelected,
          isHoveredExt: isBioHoveredExt,
          isBumping: isBioBumping,
          x: bx,
          y: markerY,
          baseY: by,
          z: bz,
          color: gMeta.color || '#f59e0b'
        });
      }
    }

    return {
      triangles: new Float32Array(mb.triData),
      triVertexCount: mb.triData.length / 11,
      lines: new Float32Array(mb.lineData),
      lineVertexCount: mb.lineData.length / 7,
      pickTargets: pickTargets,
      sun: sun
    };
  }

  // --- WebGL Shaders ---
  var VERT_SRC = [
    'precision mediump float;',
    'attribute vec3 aPos;',
    'attribute vec3 aNormal;',
    'attribute vec4 aColor;',
    'attribute float aMatFlag;',
    'uniform mat4 uViewProj;',
    'uniform float uTime;',
    'varying vec3 vNormal;',
    'varying vec4 vColor;',
    'varying float vMatFlag;',
    'varying vec3 vWorldPos;',
    'void main() {',
    '  vec3 pos = aPos;',
    '  if (aMatFlag > 0.5 && aMatFlag < 1.5) {',
    '    pos.y += sin(pos.x * 2.2 + uTime * 2.6) * 0.035 + cos(pos.z * 2.5 - uTime * 2.1) * 0.03;',
    '  }',
    '  vNormal = aNormal;',
    '  vColor = aColor;',
    '  vMatFlag = aMatFlag;',
    '  vWorldPos = pos;',
    '  gl_Position = uViewProj * vec4(pos, 1.0);',
    '}'
  ].join('\n');

  var FRAG_SRC = [
    'precision mediump float;',
    'varying vec3 vNormal;',
    'varying vec4 vColor;',
    'varying float vMatFlag;',
    'varying vec3 vWorldPos;',
    'uniform vec3 uSunDir;',
    'uniform vec3 uSunColor;',
    'uniform vec3 uSkyBg;',
    'uniform float uNightBlend;',
    'uniform float uTime;',
    'void main() {',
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
    '  // Stylized isomap.app crisp 3-tone architectural shading + soft hemisphere fill',
    '  float stepped = smoothstep(0.05, 0.25, ndl) * 0.45 + smoothstep(0.45, 0.75, ndl) * 0.40;',
    '  float hemi = 0.42 + 0.20 * clamp(n.y, -1.0, 1.0);',
    '  vec3 baseCol = vColor.rgb;',
    '  if (vMatFlag > 0.5 && vMatFlag < 1.5) {',
    '    float shimmer = 0.08 * sin(vWorldPos.x * 4.0 + vWorldPos.z * 3.5 + uTime * 3.2);',
    '    baseCol += vec3(shimmer * 0.5, shimmer, shimmer * 1.1);',
    '  }',
    '  vec3 lit = baseCol * (hemi * mix(vec3(0.88, 0.93, 1.0), vec3(0.32, 0.38, 0.58), uNightBlend) + stepped * uSunColor);',
    '  gl_FragColor = vec4(lit, vColor.a);',
    '}'
  ].join('\n');

  var LINE_VERT_SRC = [
    'precision mediump float;',
    'attribute vec3 aPos;',
    'attribute vec4 aColor;',
    'uniform mat4 uViewProj;',
    'varying vec4 vColor;',
    'void main() {',
    '  vColor = aColor;',
    '  gl_Position = uViewProj * vec4(aPos, 1.0);',
    '}'
  ].join('\n');

  var LINE_FRAG_SRC = [
    'precision mediump float;',
    'varying vec4 vColor;',
    'void main() {',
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
  function createDioramaViewer(options) {
    var glCanvas = options.glCanvas;
    var hudCanvas = options.hudCanvas;
    var onSelectPlant = options.onSelectPlant || function () {};
    var onSelectBio = options.onSelectBio || function () {};
    var onSelectStructure = options.onSelectStructure || function () {};
    var onInspectTarget = options.onInspectTarget || null;
    var onHoverTarget = options.onHoverTarget || function () {};
    var onStatusAnnounce = options.onStatusAnnounce || function () {};
    var optLm = options.loteManager || null;
    var formatPlaqueLines = options.formatPlaqueLines || (optLm && optLm.formatPlaqueLines) || function (p) {
      return { line1: p.nome_popular, line2: p.nome_cientifico, line3: p.placa_linha_3 || '', line4: 'Plantio: ' + p.plantio };
    };

    var gl = glCanvas.getContext('webgl', { antialias: true, alpha: false }) ||
             glCanvas.getContext('experimental-webgl', { antialias: true, alpha: false });
    var ctx2d = hudCanvas.getContext('2d');

    var triProg = null, lineProg = null, triBuf = null, lineBuf = null;
    if (gl) {
      triProg = createProgram(gl, VERT_SRC, FRAG_SRC);
      lineProg = createProgram(gl, LINE_VERT_SRC, LINE_FRAG_SRC);
      triBuf = gl.createBuffer();
      lineBuf = gl.createBuffer();
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }

    var cameraMode = 'isometric'; // 'isometric' | 'walk'
    var isoState = {
      targetX: 88.0,
      targetZ: 22.0,
      yawRad: -0.72,      // Classic 45-deg SW->NE isometric diorama view facing the A-Frame, Dome & Pond!
      pitchRad: 0.615,    // True isometric 35.264 deg elevation angle
      orthoHalfH: 26.0    // Zoom level in meters (smaller = closer)
    };

    var walkState = {
      x: 96.2,
      z: 26.8,
      eyeOffset: 1.70,
      yawRad: (-38 * Math.PI) / 180,
      pitchRad: (-3 * Math.PI) / 180
    };

    var worldConfig = {
      sunHour: 15.5,
      growthYear: 2026,
      layerState: {},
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
      heartbeatToken: 0
    };

    var meshCache = null;
    var meshDirty = true;
    var projectedItems = [];
    var hoveredTarget = null;
    var closestTarget = null;
    var pointerLocal = null;
    var isRunning = false;
    var rafId = 0;
    var lastFrameMs = 0;
    var pressedKeys = {};
    var virtualMove = { forward: 0, strafe: 0, turn: 0 };

    function resizeCanvases() {
      var rect = glCanvas.parentElement ? glCanvas.parentElement.getBoundingClientRect() : { width: 960, height: 560 };
      var w = Math.max(320, Math.round(rect.width || 960));
      var h = Math.max(320, Math.round(rect.height || 560));
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (glCanvas.width !== Math.round(w * dpr) || glCanvas.height !== Math.round(h * dpr)) {
        glCanvas.width = Math.round(w * dpr);
        glCanvas.height = Math.round(h * dpr);
        hudCanvas.width = Math.round(w * dpr);
        hudCanvas.height = Math.round(h * dpr);
      }
      return { cssW: w, cssH: h, dpr: dpr };
    }

    function uploadWorldBuffers() {
      meshCache = buildParaisoWorldMeshes(worldConfig);
      meshDirty = false;
      if (!gl) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, triBuf);
      gl.bufferData(gl.ARRAY_BUFFER, meshCache.triangles, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
      gl.bufferData(gl.ARRAY_BUFFER, meshCache.lines, gl.DYNAMIC_DRAW);
    }

    function computeViewProj(aspect) {
      if (cameraMode === 'walk') {
        var groundY = computeTerrainElevation(walkState.x, walkState.z);
        var eye = [walkState.x, groundY + walkState.eyeOffset, walkState.z];
        var cosP = Math.cos(walkState.pitchRad);
        var dir = [
          Math.sin(walkState.yawRad) * cosP,
          Math.sin(walkState.pitchRad),
          -Math.cos(walkState.yawRad) * cosP
        ];
        var target = [eye[0] + dir[0], eye[1] + dir[1], eye[2] + dir[2]];
        var projP = mat4Perspective((58 * Math.PI) / 180, aspect, 0.25, 220.0);
        var viewP = mat4LookAt(eye, target, [0, 1, 0]);
        return { viewProj: mat4Multiply(projP, viewP), eye: eye };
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
      var halfH = isoState.orthoHalfH;
      var halfW = halfH * aspect;
      var projO = mat4Ortho(-halfW, halfW, -halfH, halfH, -160.0, 260.0);
      var viewO = mat4LookAt(eyeIso, [isoState.targetX, tY + 1.0, isoState.targetZ], [0, 1, 0]);
      return { viewProj: mat4Multiply(projO, viewO), eye: eyeIso };
    }

    function updateWalkMovement(dtSec) {
      if (cameraMode !== 'walk') return;
      var fwd = (pressedKeys.KeyW || pressedKeys.ArrowUp ? 1 : 0) - (pressedKeys.KeyS || pressedKeys.ArrowDown ? 1 : 0) + virtualMove.forward;
      var str = (pressedKeys.KeyD ? 1 : 0) - (pressedKeys.KeyA ? 1 : 0) + virtualMove.strafe;
      var turn = (pressedKeys.ArrowRight ? 1 : 0) - (pressedKeys.ArrowLeft ? 1 : 0) + virtualMove.turn;
      if (turn !== 0) {
        walkState.yawRad += turn * 1.65 * dtSec;
      }
      if (fwd === 0 && str === 0) return;
      var speed = (pressedKeys.ShiftLeft || pressedKeys.ShiftRight) ? 11.0 : 5.8;
      var sinY = Math.sin(walkState.yawRad), cosY = Math.cos(walkState.yawRad);
      var dx = (sinY * fwd + cosY * str) * speed * dtSec;
      var dz = (-cosY * fwd + sinY * str) * speed * dtSec;
      walkState.x = clamp(walkState.x + dx, 4.0, 115.0);
      walkState.z = clamp(walkState.z + dz, 2.5, 55.0);
    }

    function renderHudOverlay(viewProj, eye, cssW, cssH, dpr) {
      if (!ctx2d || !meshCache) return;
      ctx2d.save();
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx2d.clearRect(0, 0, cssW, cssH);

      projectedItems = [];
      var targets = meshCache.pickTargets;
      for (var i = 0; i < targets.length; i++) {
        var t = targets[i];
        var pr = projectWorldToScreen(viewProj, t.x, t.y, t.z, cssW, cssH);
        if (!pr.visible) continue;
        var dist3d = Math.hypot(t.x - eye[0], t.y - eye[1], t.z - eye[2]);
        projectedItems.push({
          target: t,
          sx: pr.x,
          sy: pr.y,
          ndcZ: pr.ndcZ,
          dist3d: dist3d
        });
      }

      // Sort nearest first for clean label collision avoidance
      projectedItems.sort(function (a, b) { return a.dist3d - b.dist3d; });

      closestTarget = findClosestDioramaTarget(projectedItems, targets, {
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

      var occupiedBoxes = [];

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

      for (var p = 0; p < projectedItems.length; p++) {
        var item = projectedItems[p];
        var tg = item.target;
        var isCanvasHov = isSamePickTarget(hoveredTarget, tg);
        var isClosest = isSamePickTarget(closestTarget, tg);
        if (isClosest) closestDistM = item.dist3d;
        var isHov = Boolean(isCanvasHov || tg.isHoveredExt);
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

        // In Walk mode, skip distant (>18m) background plant/bio HUD dots behind buildings unless selected/hovered/closest
        if (cameraMode === 'walk' && tg.type !== 'structure' && item.dist3d > 18 && !isHov && !isClosest && !tg.isSelected && !tg.isBumping) {
          continue;
        }

        // Interactive hotspot dot
        var baseDotR = tg.type === 'structure' ? 4.5 : (isHov ? 5.6 : ((tg.isSelected || isClosest) ? 5.0 : 3.3));
        var dotR = isBump && tg.type !== 'structure' ? baseDotR * (0.72 + 0.28 * hudBeat) : baseDotR;
        ctx2d.beginPath();
        ctx2d.arc(item.sx, item.sy, dotR, 0, Math.PI * 2);
        ctx2d.fillStyle = tg.color || '#38bdf8';
        ctx2d.fill();
        ctx2d.lineWidth = (isHov || tg.isSelected || isClosest) ? 2.4 : 1.2;
        ctx2d.strokeStyle = (isHov || tg.isSelected) ? '#fde047' : (isClosest ? '#7dd3fc' : '#ffffff');
        ctx2d.stroke();

        // In First-Person Walk mode: render realistic 4-line botanical plaque card when within 8.5m of a tree!
        if (cameraMode === 'walk' && tg.type === 'plant' && item.dist3d <= 8.5) {
          var plq = formatPlaqueLines(tg.plant);
          var pw = 224, ph = 68;
          var px0 = clamp(item.sx - pw * 0.5, 8, cssW - pw - 8);
          var py0 = clamp(item.sy - ph - 10, 8, cssH - ph - 8);
          if (isHov || isClosest || canPlaceBox(px0 - 4, py0 - 4, pw + 8, ph + 8)) {
            ctx2d.fillStyle = 'rgba(10, 15, 25, 0.90)';
            ctx2d.strokeStyle = (isHov || isClosest) ? '#fbbf24' : (tg.color || '#10b981');
            ctx2d.lineWidth = (isHov || isClosest) ? 2 : 1.3;
            ctx2d.beginPath();
            ctx2d.roundRect(px0, py0, pw, ph, 8);
            ctx2d.fill();
            ctx2d.stroke();

            ctx2d.fillStyle = '#ffffff';
            ctx2d.font = '700 11px system-ui, -apple-system, sans-serif';
            var pHead = (isClosest ? '[E] ' : '') + String(plq.line1 || '').slice(0, 25);
            ctx2d.fillText(pHead, px0 + 9, py0 + 14);
            ctx2d.fillStyle = '#7dd3fc';
            ctx2d.font = 'italic 10px system-ui, -apple-system, sans-serif';
            ctx2d.fillText(String(plq.line2 || '').slice(0, 34), px0 + 9, py0 + 29);
            ctx2d.fillStyle = '#cbd5e1';
            ctx2d.font = '9.5px system-ui, -apple-system, sans-serif';
            ctx2d.fillText(String(plq.line3 || '').slice(0, 36), px0 + 9, py0 + 44);
            ctx2d.fillStyle = '#fde68a';
            ctx2d.font = '600 9.5px JetBrains Mono, monospace';
            ctx2d.fillText(plq.line4 + ' • ' + item.dist3d.toFixed(1) + 'm', px0 + 9, py0 + 58);
          }
          continue;
        }

        // Standard crisp pill label (structures always shown; trees/bio shown when zoomed in, nearby, hovered, closest, selected, or few results!)
        var showPill =
          isHov ||
          isClosest ||
          tg.isSelected ||
          tg.isBumping ||
          tg.type === 'structure' ||
          (cameraMode === 'isometric' && isoState.orthoHalfH <= 18 && tg.type === 'plant') ||
          (cameraMode === 'isometric' && isoState.orthoHalfH <= 12 && tg.type === 'bio') ||
          (cameraMode === 'walk' && item.dist3d <= 18);

        if (!showPill) continue;

        ctx2d.font = (tg.type === 'structure' || isClosest) ? '700 11px system-ui, -apple-system, sans-serif' : '600 10px system-ui, -apple-system, sans-serif';
        var txt = (isClosest ? '[E] ' : '') + tg.label;
        var tw = ctx2d.measureText(txt).width + 14;
        var th = 20;
        var lx = item.sx - tw * 0.5;
        var ly = item.sy - th - 7;
        if (!isHov && !isClosest && !canPlaceBox(lx - 2, ly - 2, tw + 4, th + 4)) continue;

        ctx2d.fillStyle = (isHov || isClosest) ? 'rgba(15, 23, 42, 0.96)' : 'rgba(9, 13, 22, 0.82)';
        ctx2d.strokeStyle = isHov ? '#fbbf24' : (isClosest ? '#38bdf8' : (tg.color || '#38bdf8'));
        ctx2d.lineWidth = (isHov || isClosest) ? 1.9 : 1.1;
        ctx2d.beginPath();
        ctx2d.roundRect(lx, ly, tw, th, 999);
        ctx2d.fill();
        ctx2d.stroke();

        ctx2d.fillStyle = isClosest ? '#fef08a' : '#f8fafc';
        ctx2d.fillText(txt, lx + 7, ly + th * 0.5 + 0.5);
      }

      // Bottom-center subtle [E] closest-object action bar on 3D HUD
      if (closestTarget) {
        var promptText = '[E] Ver detalhes: ' + closestTarget.label +
          (cameraMode === 'walk' && closestDistM !== null ? ' (' + closestDistM.toFixed(1) + 'm)' : '');
        ctx2d.font = '700 11.5px system-ui, -apple-system, sans-serif';
        var pwBar = Math.min(cssW - 24, ctx2d.measureText(promptText).width + 24);
        var phBar = 26;
        var pxBar = (cssW - pwBar) * 0.5;
        var pyBar = cssH - phBar - 12;
        if (pxBar > 365 || cssW < 760) {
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
        ctx2d.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx2d.stroke();
      }

      ctx2d.restore();
    }

    function drawFrame(nowMs) {
      if (!isRunning) return;
      var dtSec = lastFrameMs ? Math.min(0.08, (nowMs - lastFrameMs) / 1000) : 0.016;
      lastFrameMs = nowMs;
      worldConfig.timeSec = nowMs / 1000;

      updateWalkMovement(dtSec);

      // Rebuild meshes when dirty (or every ~120ms if animated insects/fire are active and not reduced-motion)
      if (meshDirty || (!worldConfig.reducedMotion && (!drawFrame._lastAnimRebuild || nowMs - drawFrame._lastAnimRebuild > 110))) {
        uploadWorldBuffers();
        drawFrame._lastAnimRebuild = nowMs;
      }

      var dims = resizeCanvases();
      var cam = computeViewProj(dims.cssW / dims.cssH);
      var sun = meshCache.sun;

      if (gl && triProg && lineProg) {
        gl.viewport(0, 0, glCanvas.width, glCanvas.height);
        gl.clearColor(sun.skyBg[0], sun.skyBg[1], sun.skyBg[2], 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        // 1. Draw solid & translucent triangles
        gl.useProgram(triProg);
        gl.bindBuffer(gl.ARRAY_BUFFER, triBuf);
        var stride = 11 * 4;
        var locPos = gl.getAttribLocation(triProg, 'aPos');
        var locNorm = gl.getAttribLocation(triProg, 'aNormal');
        var locCol = gl.getAttribLocation(triProg, 'aColor');
        var locFlag = gl.getAttribLocation(triProg, 'aMatFlag');

        gl.enableVertexAttribArray(locPos);
        gl.vertexAttribPointer(locPos, 3, gl.FLOAT, false, stride, 0);
        gl.enableVertexAttribArray(locNorm);
        gl.vertexAttribPointer(locNorm, 3, gl.FLOAT, false, stride, 12);
        gl.enableVertexAttribArray(locCol);
        gl.vertexAttribPointer(locCol, 4, gl.FLOAT, false, stride, 24);
        gl.enableVertexAttribArray(locFlag);
        gl.vertexAttribPointer(locFlag, 1, gl.FLOAT, false, stride, 40);

        gl.uniformMatrix4fv(gl.getUniformLocation(triProg, 'uViewProj'), false, cam.viewProj);
        gl.uniform3fv(gl.getUniformLocation(triProg, 'uSunDir'), sun.dir);
        gl.uniform3fv(gl.getUniformLocation(triProg, 'uSunColor'), sun.sunColor);
        gl.uniform3fv(gl.getUniformLocation(triProg, 'uSkyBg'), sun.skyBg);
        gl.uniform1f(gl.getUniformLocation(triProg, 'uNightBlend'), sun.nightBlend);
        gl.uniform1f(gl.getUniformLocation(triProg, 'uTime'), worldConfig.timeSec);

        gl.drawArrays(gl.TRIANGLES, 0, meshCache.triVertexCount);

        // 2. Draw crisp architectural ink outlines
        if (meshCache.lineVertexCount > 0) {
          gl.useProgram(lineProg);
          gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
          var lStride = 7 * 4;
          var lPos = gl.getAttribLocation(lineProg, 'aPos');
          var lCol = gl.getAttribLocation(lineProg, 'aColor');
          gl.enableVertexAttribArray(lPos);
          gl.vertexAttribPointer(lPos, 3, gl.FLOAT, false, lStride, 0);
          gl.enableVertexAttribArray(lCol);
          gl.vertexAttribPointer(lCol, 4, gl.FLOAT, false, lStride, 12);
          gl.uniformMatrix4fv(gl.getUniformLocation(lineProg, 'uViewProj'), false, cam.viewProj);
          gl.drawArrays(gl.LINES, 0, meshCache.lineVertexCount);
        }
      }

      renderHudOverlay(cam.viewProj, cam.eye, dims.cssW, dims.cssH, dims.dpr);
      rafId = window.requestAnimationFrame(drawFrame);
    }

    // --- Pointer Pan / Orbit / Look & Picking on hudCanvas ---
    var dragInfo = null;
    function pickProjectedItemAtClientPoint(clientX, clientY) {
      var rect = hudCanvas.getBoundingClientRect();
      var sx = clientX - rect.left;
      var sy = clientY - rect.top;
      var best = null, bestDist = 22;
      for (var i = 0; i < projectedItems.length; i++) {
        var d = Math.hypot(projectedItems[i].sx - sx, projectedItems[i].sy - sy);
        if (d < bestDist) {
          bestDist = d;
          best = projectedItems[i];
        }
      }
      return best ? {
        target: best.target,
        sx: best.sx,
        sy: best.sy,
        clientX: rect.left + best.sx,
        clientY: rect.top + best.sy
      } : null;
    }

    function pickAtClientPoint(clientX, clientY) {
      var hit = pickProjectedItemAtClientPoint(clientX, clientY);
      return hit ? hit.target : null;
    }

    function triggerInspectTarget(target) {
      var tg = target || closestTarget;
      if (!tg) return null;
      if (onInspectTarget) {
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
          onHoverTarget(null, null);
          try { hudCanvas.setPointerCapture(e.pointerId); } catch (_err) {}
          return;
        }
      }
      dragInfo = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        button: e.button,
        shiftKey: e.shiftKey,
        moved: false
      };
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
              isoState.orthoHalfH = clamp(isoState.orthoHalfH * pinchFactor, 6.0, 48.0);
            } else {
              var pinchStep = clamp((curPinchDist - lastPinchDist) * 0.028, -0.65, 0.65);
              var sinYP = Math.sin(walkState.yawRad), cosYP = Math.cos(walkState.yawRad);
              walkState.x = clamp(walkState.x + sinYP * pinchStep, 4, 115);
              walkState.z = clamp(walkState.z - cosYP * pinchStep, 2.5, 55);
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
        hudCanvas.style.cursor = hoveredTarget ? 'pointer' : (cameraMode === 'walk' ? 'grab' : 'move');
        onHoverTarget(hoveredTarget, hit);
        return;
      }
      onHoverTarget(null, null);
      var dx = e.clientX - dragInfo.lastX;
      var dy = e.clientY - dragInfo.lastY;
      dragInfo.lastX = e.clientX;
      dragInfo.lastY = e.clientY;
      if (Math.hypot(e.clientX - dragInfo.startX, e.clientY - dragInfo.startY) > 4) {
        dragInfo.moved = true;
      }

      if (cameraMode === 'walk') {
        walkState.yawRad += dx * 0.0045;
        walkState.pitchRad = clamp(walkState.pitchRad - dy * 0.0038, -1.05, 1.05);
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
        isoState.targetX = clamp(isoState.targetX - dx * metersPerPx * panRightX + dy * metersPerPx * panFwdX * elevComp, 6, 114);
        isoState.targetZ = clamp(isoState.targetZ - dx * metersPerPx * panRightZ + dy * metersPerPx * panFwdZ * elevComp, 3, 55);
      }
    });

    function clearTouchPointer(pointerId) {
      if (activeTouches[pointerId]) {
        delete activeTouches[pointerId];
        if (Object.keys(activeTouches).length < 2) {
          lastPinchDist = 0;
        }
      }
    }

    hudCanvas.addEventListener('pointerup', function (e) {
      clearTouchPointer(e.pointerId);
      if (!dragInfo || dragInfo.pointerId !== e.pointerId) return;
      var wasMoved = dragInfo.moved;
      dragInfo = null;
      if (!wasMoved) {
        var picked = pickAtClientPoint(e.clientX, e.clientY);
        if (picked) {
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
      if (cameraMode === 'isometric') {
        var zoomRate = e.ctrlKey ? 0.0032 : 0.0014;
        isoState.orthoHalfH = clamp(isoState.orthoHalfH * Math.exp(clampedDy * zoomRate), 6.0, 48.0);
      } else {
        var sinY = Math.sin(walkState.yawRad), cosY = Math.cos(walkState.yawRad);
        var stepM = -clampedDy * (e.ctrlKey ? 0.020 : 0.011);
        walkState.x = clamp(walkState.x + sinY * stepM, 4, 115);
        walkState.z = clamp(walkState.z - cosY * stepM, 2.5, 55);
      }
    }, { passive: false });

    window.addEventListener('keydown', function (e) {
      if (!isRunning) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (typeof document !== 'undefined' && document.querySelector && document.querySelector('dialog[open]')) return;

      if (e.code === 'KeyE') {
        e.preventDefault();
        triggerInspectTarget(closestTarget);
        return;
      }

      if (cameraMode === 'walk') {
        if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].indexOf(e.code) !== -1) {
          pressedKeys[e.code] = true;
          if (e.code.indexOf('Arrow') === 0) e.preventDefault();
        }
      } else if (cameraMode === 'isometric') {
        if (e.code === 'KeyQ') isoState.yawRad -= Math.PI / 8;
        else if (e.code === 'KeyR') isoState.yawRad += Math.PI / 8;
      }
    });

    window.addEventListener('keyup', function (e) {
      delete pressedKeys[e.code];
    });

    return {
      start: function () {
        if (isRunning) return;
        isRunning = true;
        meshDirty = true;
        lastFrameMs = 0;
        rafId = window.requestAnimationFrame(drawFrame);
      },
      stop: function () {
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
        cameraMode = mode === 'walk' ? 'walk' : 'isometric';
        pressedKeys = {};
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
        isoState.orthoHalfH = clamp(isoState.orthoHalfH * factor, 6.0, 48.0);
      },
      getIsometricZoomHalfH: function () {
        return isoState.orthoHalfH;
      },
      resetIsometric: function () {
        isoState.targetX = 88.5;
        isoState.targetZ = 21.0;
        isoState.yawRad = -0.62;
        isoState.pitchRad = 0.62;
        isoState.orthoHalfH = 22.5;
      },
      getWalkPosition: function () {
        return {
          x: walkState.x,
          z: walkState.z,
          elevation: computeTerrainElevation(walkState.x, walkState.z)
        };
      },
      focusWorldPoint: function (xm, zm, zoomHalfH) {
        var nx = clamp(Number(xm) || 88, 6, 114);
        var nz = clamp(Number(zm) || 22, 3, 55);
        if (cameraMode === 'walk') {
          walkState.x = clamp(nx - 2.5, 4, 115);
          walkState.z = clamp(nz + 2.5, 2.5, 55);
          walkState.yawRad = Math.atan2(nx - walkState.x, -(nz - walkState.z));
        } else {
          isoState.targetX = nx;
          isoState.targetZ = nz;
          if (zoomHalfH) isoState.orthoHalfH = clamp(zoomHalfH, 6, 48);
        }
      },
      teleportWalkPreset: function (presetId) {
        var pr = WALK_PRESETS.find(function (p) { return p.id === presetId; }) || WALK_PRESETS[0];
        cameraMode = 'walk';
        walkState.x = pr.x;
        walkState.z = pr.z;
        walkState.yawRad = (pr.yawDeg * Math.PI) / 180;
        walkState.pitchRad = (pr.pitchDeg * Math.PI) / 180;
        onStatusAnnounce('Caminhando a partir de: ' + pr.label);
      },
      setVirtualMove: function (fwd, str, trn) {
        virtualMove.forward = fwd || 0;
        virtualMove.strafe = str || 0;
        virtualMove.turn = trn || 0;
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
        meshDirty = true;
      },
      getClosestTarget: function () {
        return closestTarget;
      },
      inspectClosestTarget: function () {
        return triggerInspectTarget(closestTarget);
      },
      getProjectedItems: function () {
        return projectedItems.slice();
      },
      renderOnce: function () {
        uploadWorldBuffers();
        var dims = resizeCanvases();
        var cam = computeViewProj(dims.cssW / dims.cssH);
        renderHudOverlay(cam.viewProj, cam.eye, dims.cssW, dims.cssH, dims.dpr);
      }
    };
  }

  return {
    LOT_POLYGON_METERS: LOT_POLYGON_METERS,
    WALK_PRESETS: WALK_PRESETS,
    PARAISO_GEO_PIN: PARAISO_GEO_PIN,
    isPointInPolygon: isPointInPolygon,
    minDistanceToWalkways: minDistanceToWalkways,
    computeTerrainElevation: computeTerrainElevation,
    computeHeartbeatScale: computeHeartbeatScale,
    findClosestDioramaTarget: findClosestDioramaTarget,
    computeSunState: computeSunState,
    mat4Identity: mat4Identity,
    mat4Perspective: mat4Perspective,
    mat4Ortho: mat4Ortho,
    mat4LookAt: mat4LookAt,
    mat4Multiply: mat4Multiply,
    projectWorldToScreen: projectWorldToScreen,
    buildParaisoWorldMeshes: buildParaisoWorldMeshes,
    createDioramaViewer: createDioramaViewer
  };
});
