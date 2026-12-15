/**
 * Lote Botanical & Agroforestry Manager (/lote)
 *
 * Zero-backend, offline-capable inventory, category organizer, proportional
 * horizontal lot map (rotated +103.4132 deg so Limite Oeste is parallel to top
 * horizontal, calibrated to the 6m Geodesic Dome = 60px -> 10px/m), smart angular
 * label de-overlapping, and 4-line botanical plaque generator.
 * Compatible with both browser (window.LoteManager) and Node.js testing.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.LoteManager = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var STORAGE_KEY_PLANTS = 'ideiame_lote_plantas_v6';
  var STORAGE_KEY_BIODIVERSITY = 'ideiame_lote_biodiversidade_v1';

  var PLANT_CSV_COLUMNS = [
    'id', 'nome_popular', 'nota_variedade', 'nome_cientifico', 'familia',
    'origem', 'plantio', 'ano_base', 'secao_lote', 'quantidade',
    'categoria_id', 'placa_linha_3', 'status_cultivar', 'mapa_x', 'mapa_y'
  ];

  var BIODIVERSITY_CSV_COLUMNS = [
    'id', 'photo_ref', 'grupo_id', 'nome_popular', 'nome_cientifico', 'familia',
    'data_registro', 'estagio_qualificacao', 'papel_ecologico', 'planta_id',
    'local_lote', 'foto_url', 'thumb_url', 'mapa_x', 'mapa_y'
  ];

  var UNIFIED_LOTE_CSV_COLUMNS = [
    'tipo_registro', 'id', 'grupo_id', 'categoria_id',
    'nome_popular', 'nota_variedade', 'nome_cientifico', 'familia',
    'origem', 'plantio', 'ano_base', 'secao_lote', 'quantidade',
    'placa_linha_3', 'status_cultivar',
    'photo_ref', 'data_registro', 'estagio_qualificacao', 'papel_ecologico',
    'planta_id', 'local_lote', 'foto_url', 'thumb_url',
    'mapa_x', 'mapa_y'
  ];

  var ROTATION_DEG = 103.4132;
  var ROTATION_RAD = (ROTATION_DEG * Math.PI) / 180;
  var PIVOT_S_PX = { x: 283, y: 1178 };
  var ORIGIN_ROTATED_PX = { x: 60, y: 60 };

  /**
   * Transform unrotated image pixel (x, y) into rotated horizontal map pixel (rx, ry)
   * where Limite Oeste runs horizontally along the top (y = 60).
   */
  function rotateImagePx(x, y) {
    var dx = Number(x) - PIVOT_S_PX.x;
    var dy = Number(y) - PIVOT_S_PX.y;
    var cosA = Math.cos(ROTATION_RAD);
    var sinA = Math.sin(ROTATION_RAD);
    var rx = ORIGIN_ROTATED_PX.x + (dx * cosA - dy * sinA);
    var ry = ORIGIN_ROTATED_PX.y + (dx * sinA + dy * cosA);
    return {
      x: Math.round(rx * 10) / 10,
      y: Math.round(ry * 10) / 10
    };
  }

  /**
   * Calibrated proportions of the Home Land Triangle in the rotated horizontal view
   * (Limite Oeste parallel to the top horizontal, Divisa Jair on the right).
   * Reference: Geodesic Dome has 6.0m diameter = 60px -> 10.0 px = 1.0 m.
   */
  var LOTE_GEOMETRY = {
    scalePxPerMeter: 10.0,
    rotationDeg: ROTATION_DEG,
    viewBox: { minX: -30, minY: -30, width: 1280, height: 680 },
    domeReference: {
      cx: 1001.5,
      cy: 188.5,
      r: 29.8,
      diameterMeters: 6.0,
      areaSqMeters: 28.3
    },
    triangleVerticesPx: [
      { id: 'S', label: 'Vértice Oeste (Encontro das Linhas Azuis)', x: 60, y: 60 },
      { id: 'NW', label: 'Vértice Superior Direito (Divisa Jair / Limite Oeste)', x: 1086, y: 60 },
      { id: 'NE', label: 'Vértice Inferior Direito (Divisa Jair / Estrada)', x: 1127.9, y: 548 }
    ],
    surveyPolygonPx: [
      [1086, 60],
      [1127.9, 548],
      [846.5, 365.8],
      [742.6, 310.2],
      [450.4, 164.4],
      [192.7, 81.4],
      [60, 60],
      [227.1, 40.2],
      [359.5, 36.9],
      [539.5, 32.5],
      [613, 34.6],
      [865.8, 43.5],
      [1048.1, 55.1]
    ],
    boundaryMetrics: {
      divisaJairMeters: 49.1,
      northBlackLineMeters: 49.1,
      westBlueLineMeters: 102.6,
      eastBlueLineMeters: 117.4,
      perimeterMeters: 269.1,
      areaSqMeters: 2509
    },
    structures: [
      {
        id: 'dome',
        name: 'Domo • Estufa (Ref. Ø 6m)',
        shortName: 'Domo (Estufa 6m)',
        type: 'circle',
        cx: 1001.5,
        cy: 188.5,
        r: 29.8,
        labelX: 1001.5,
        labelY: 154.5,
        dimensionsMeters: 'Ø 6,0 m',
        areaSqMeters: 28.3,
        description: 'Estufa Geodésica (Greenhouse) de Ø 6,0 m c/ portal oeste — referência oficial de escala do mapa (60 px = 6,0 m)',
        color: '#22c55e'
      },
      {
        id: 'wip-pond',
        name: 'Lago / Tanque (WIP Pond)',
        shortName: 'Lago (WIP)',
        type: 'polygon',
        points: '952.0,58.0 1014.0,62.0 1010.0,142.0 948.0,138.0',
        labelX: 981.0,
        labelY: 101.0,
        dimensionsMeters: '5,4 m × 6,8 m',
        areaSqMeters: 36.7,
        description: 'Lago / Tanque em construção (WIP Pond) entre o Limite Oeste, a Casa A-Frame, o Domo e a Estrutura de Bambu',
        color: '#38bdf8'
      },
      {
        id: 'bamboo-structure',
        name: 'Estrutura de Bambu & Redes (Bamboo Web)',
        shortName: 'Bambu & Redes',
        type: 'polygon',
        points: '1018.0,50.0 1084.0,54.0 1082.0,150.0 1015.0,146.0',
        labelX: 1050.0,
        labelY: 100.0,
        dimensionsMeters: '4,5 m × 8,6 m',
        areaSqMeters: 38.7,
        url: '/bamboo-web-structure-project',
        description: 'Estrutura de Bambu & Redes (~600 ripas de 9m e ~280 arcos construídos c/ Edegar) • Clique p/ abrir o artigo do projeto',
        color: '#84cc16'
      },
      {
        id: 'main-house',
        name: 'Casa (2 A-Frames Unidos: 6×6m + 7×6m)',
        shortName: 'Casa',
        type: 'polygon',
        points: '882.5,154.0 965.5,161.5 959.0,239.5 953.5,239.0 948.5,301.0 877.5,294.5 881.5,232.5 876.0,232.0',
        aFrame7x6Points: '882.5,154.0 965.5,161.5 959.0,239.5 876.0,232.0',
        aFrame6x6Points: '881.5,232.5 953.5,239.0 948.5,301.0 877.5,294.5',
        ridgeLine: '924.0,157.8 913.0,297.8',
        solarPoints: '917.8,250.2 950.2,253.0 946.2,300.2 913.8,297.4',
        solarUpperPoints: '945.2,204.0 961.0,205.4 958.4,238.4 942.6,237.0',
        labelX: 918.5,
        labelY: 227.5,
        dimensionsMeters: '13,0 m × 6,0–7,0 m (6×6m c/ 10 Painéis + 7×6m c/ 3 Painéis)',
        areaSqMeters: 84.0,
        url: '/home-office',
        description: '2 A-Frames alinhados pela cumeeira central: 6×6m frontal c/ matriz 2×5 de 10 painéis solares + extensão 7×6m c/ 2 mansardas e 3 painéis solares • Clique p/ abrir fotos e detalhes em /home-office',
        color: '#10b981'
      },
      {
        id: 'stone-paths',
        name: 'Caminhos de Pedra & Pátios (Casa, Garagem, Casinha e Domo)',
        shortName: 'Caminhos de Pedra',
        type: 'path',
        labelX: 960.0,
        labelY: 300.0,
        dimensionsMeters: 'Caminho Reto e Curvo da Casinha, Bifurcação em Y do Domo e Acesso à Garagem',
        areaSqMeters: 112.0,
        description: 'Caminhos de pedra basalto c/ meio-fio branco calibrados na ortofoto: ligação reta e curva c/ a Casinha, corredor e bifurcação em Y ao sul do Domo, e integração c/ a Garagem',
        color: '#d97706'
      },
      {
        id: 'stone-island-stairs',
        name: 'Ilha de Pedras & Escada (Transição Casa / Domo / Garagem)',
        shortName: 'Ilha & Escada',
        type: 'polygon',
        points: '938,332 976,335 974,355 936,351',
        labelX: 954.0,
        labelY: 345.0,
        dimensionsMeters: '3,8 m × 2,2 m (c/ Escada de Pedra)',
        areaSqMeters: 8.4,
        description: 'Ilha de Pedras e degraus integrados na confluência entre o terraço frontal da Casa, o caminho em Y do Domo e a entrada da Garagem',
        color: '#f59e0b'
      },
      {
        id: 'garage',
        name: 'Garagem & Pátio de Acesso (até a Divisa Jair)',
        shortName: 'Garagem',
        type: 'polygon',
        points: '938,352 978,356 1114,388 1119,448 972,418 934,410',
        labelX: 1024.0,
        labelY: 398.0,
        dimensionsMeters: '~18,5 m × 5,8 m (até a Divisa Jair)',
        areaSqMeters: 96.0,
        description: 'Garagem e pátio de manobra/acesso perfeitamente alinhados à ortofoto e ao muro de contenção inferior até a Divisa Jair',
        color: '#38bdf8'
      },
      {
        id: 'wall-slice-triangle',
        name: 'Muro de Contenção em Pedra & Talude Sul (Canteiro da Estrada)',
        shortName: 'Muro & Talude Sul',
        type: 'polygon',
        points: '934,410 972,418 1119,448 1127.9,548 936,428',
        labelX: 1030.0,
        labelY: 465.0,
        dimensionsMeters: 'Muro ~18,8 m • Fatia Triangular c/ Frutíferas entre a Garagem e a Estrada',
        areaSqMeters: 85.0,
        description: 'Muro de contenção em blocos de pedra na borda sul da Garagem e talude triangular arborizado até o vértice da Estrada Municipal',
        color: '#84cc16'
      },
      {
        id: 'casinha',
        name: 'Casinha',
        shortName: 'Casinha',
        type: 'polygon',
        points: '841.5,67.5 836.5,131.5 753.0,126.0 757.5,62.0',
        labelX: 797.0,
        labelY: 98.0,
        dimensionsMeters: '6,4 m × 7,9 m',
        areaSqMeters: 50.6,
        description: 'Casinha conectada pelo caminho reto diagonal ao canto norte da Casa 7×6m, pelo caminho curvo oeste ao terraço 6×6m e à Área do Fogo',
        color: '#f59e0b'
      },
      {
        id: 'patio-circle',
        name: 'Área do Fogo & Fogueira (Meia-Lua)',
        shortName: 'Área do Fogo',
        type: 'path',
        cx: 699.5,
        cy: 135.5,
        r: 24,
        labelX: 700.0,
        labelY: 135.5,
        dimensionsMeters: 'Meia-lua ~8,2 m × 4,1 m (Fogueira Ø 1,1 m)',
        areaSqMeters: 26.5,
        description: 'Área do Fogo em meia-lua com mureta curva de pedra entre a Casinha e o Ateliê, com a Fogueira circular e cadeiras ao centro',
        color: '#f97316'
      },
      {
        id: 'atelie',
        name: 'Ateliê • Marcenaria, Luteria & Dome-Builder',
        shortName: 'Ateliê',
        type: 'polygon',
        points: '622.0,55.0 692.0,91.0 653.0,163.0 585.0,127.0 598.0,104.0 563.0,73.0 568.0,61.0',
        labelX: 636.0,
        labelY: 112.0,
        dimensionsMeters: '8,6 m × 8,2 m (+ Ala Noroeste)',
        areaSqMeters: 70.5,
        url: '/dome-builder/',
        description: 'Oficina de Marcenaria, Luteria em Bambu, Parede de Garrafas, Mosaicos e Laboratório Físico do Geodesic Dome-Builder • Clique p/ abrir a vitrine do Ateliê',
        color: '#a855f7'
      },
      {
        id: 'deposito-madeira',
        name: 'Depósito',
        shortName: 'Depósito',
        type: 'polygon',
        points: '538.5,139.5 520.0,189.5 435.0,159.5 453.5,110.5',
        overhangPoints: '547.5,108.5 538.5,139.5 453.5,110.5 462.5,80.0',
        labelX: 486.8,
        labelY: 150.0,
        dimensionsMeters: '6,0 m × 10,2 m (+2,9 m aba)',
        areaSqMeters: 61.2,
        color: '#f97316'
      }
    ]
  };

  function pxToMeters(px) {
    return Math.round((Number(px) / LOTE_GEOMETRY.scalePxPerMeter) * 10) / 10;
  }

  function metersToPx(m) {
    return Math.round(Number(m) * LOTE_GEOMETRY.scalePxPerMeter * 10) / 10;
  }

  /**
   * Detect if a coordinate pair (mx, my) in meters was saved in the unrotated portrait system
   */
  function isUnrotatedPortraitCoord(mx, my) {
    var nx = Number(mx);
    var ny = Number(my);
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) return false;
    // In the unrotated 56m x 121m portrait map, all x were <= 52m and either lay below the road line
    // or in the upper portrait strip (x <= 46, y <= 20) where the horizontal triangle is narrower.
    var roadY = 6.0 + 0.457 * (nx - 6.0);
    if (nx <= 52 && ny > roadY + 1.5) return true;
    return false;
  }

  /**
   * Convert a legacy portrait-mode meter coordinate (from v3/v4/v5 storage) into the rotated horizontal system
   */
  function rotateLegacyPointMeters(mx, my) {
    var oldPxX = metersToPx(mx);
    var oldPxY = metersToPx(my);
    var rotated = rotateImagePx(oldPxX, oldPxY);
    return {
      mapa_x: String(pxToMeters(rotated.x)),
      mapa_y: String(pxToMeters(rotated.y))
    };
  }

  /**
   * Parse all map pins for a plant. Supports single "88.5" or multi-pin "88.5;90.1" coordinates.
   * Returns Array<{ index: number, x: number, y: number }>
   */
  function parsePlantPins(p) {
    if (!p || p.mapa_x === null || p.mapa_x === undefined || p.mapa_y === null || p.mapa_y === undefined) {
      return [];
    }
    var sx = String(p.mapa_x).trim();
    var sy = String(p.mapa_y).trim();
    if (!sx || !sy || sx === 'null' || sy === 'null') return [];

    var xParts = sx.split(';');
    var yParts = sy.split(';');
    var count = Math.min(xParts.length, yParts.length);
    var pins = [];
    for (var i = 0; i < count; i++) {
      var nx = Number(xParts[i].trim());
      var ny = Number(yParts[i].trim());
      if (Number.isFinite(nx) && Number.isFinite(ny)) {
        pins.push({
          index: pins.length,
          x: Math.round(nx * 10) / 10,
          y: Math.round(ny * 10) / 10
        });
      }
    }
    return pins;
  }

  /**
   * Save an array of {x, y} pins back into plant.mapa_x and plant.mapa_y (semicolon-separated)
   * and automatically update plant.quantidade when more pins are added.
   */
  function setPlantPins(p, pinsArray, updateQuantityOnChange) {
    if (!p) return;
    var valid = Array.isArray(pinsArray) ? pinsArray : [];
    if (valid.length === 0) {
      p.mapa_x = '';
      p.mapa_y = '';
      return;
    }
    p.mapa_x = valid.map(function (pt) { return String(Math.round(Number(pt.x) * 10) / 10); }).join(';');
    p.mapa_y = valid.map(function (pt) { return String(Math.round(Number(pt.y) * 10) / 10); }).join(';');

    var currentQty = parseNumericQuantity(p.quantidade);
    if (valid.length > currentQty) {
      p.quantidade = String(valid.length);
    } else if (updateQuantityOnChange && currentQty > 1 && valid.length >= 1) {
      p.quantidade = String(valid.length);
    }
  }

  /**
   * Handle dropping a plant pin or palette item into the drag-panel Trash zone.
   * - If pinIndex is a valid index, removes that specific pin from the plant.
   * - Else if the plant has pins on the map, removes its last added pin.
   * - Else (0 pins on the map), removes the plant entry itself from plantsArray.
   */
  function removePlantOrPinInTrash(plantsArray, plantId, pinIndex) {
    if (!Array.isArray(plantsArray) || !plantId) {
      return { removed: false };
    }
    var idx = -1;
    for (var i = 0; i < plantsArray.length; i++) {
      if (plantsArray[i] && plantsArray[i].id === plantId) {
        idx = i;
        break;
      }
    }
    if (idx === -1) return { removed: false };

    var plant = plantsArray[idx];
    var pins = parsePlantPins(plant);
    if (typeof pinIndex === 'number' && pinIndex >= 0 && pinIndex < pins.length) {
      pins.splice(pinIndex, 1);
      setPlantPins(plant, pins, true);
      return { removed: true, action: 'pin', plant: plant, remainingPins: pins.length };
    }
    if (pins.length > 0) {
      pins.pop();
      setPlantPins(plant, pins, true);
      return { removed: true, action: 'pin', plant: plant, remainingPins: pins.length };
    }
    plantsArray.splice(idx, 1);
    return { removed: true, action: 'plant', plant: plant, remainingPins: 0 };
  }

  /**
   * Check whether a plant record has at least one valid numeric map coordinate
   */
  function hasValidCoords(p) {
    return parsePlantPins(p).length > 0;
  }

  /**
   * Convert a pin's meter coordinates (mx, my) to normalized [0..1] fractions inside LOTE_GEOMETRY.viewBox
   */
  function pinMetersToViewBoxFraction(mx, my) {
    var cx = metersToPx(mx);
    var cy = metersToPx(my);
    var vb = LOTE_GEOMETRY.viewBox;
    return {
      cx: cx,
      cy: cy,
      ratioX: (cx - vb.minX) / vb.width,
      ratioY: (cy - vb.minY) / vb.height
    };
  }

  /**
   * Compute an SVG transform string that normalizes a lot element label (single or multi-line)
   * by inverse zoom scale around its anchor pivot (px, py), preserving optional base rotation.
   */
  function computeElementLabelTransform(px, py, zoomScale, rotateDeg) {
    var x = Number(px) || 0;
    var y = Number(py) || 0;
    var z = Math.max(0.35, Number(zoomScale) || 1);
    var rot = Number(rotateDeg) || 0;
    if (Math.abs(z - 1) < 0.001) {
      return rot !== 0 ? 'rotate(' + rot + ', ' + x + ', ' + y + ')' : '';
    }
    var invZ = Math.round((1 / z) * 1000) / 1000;
    var rotPart = rot !== 0 ? ' rotate(' + rot + ')' : '';
    return 'translate(' + x + ', ' + y + ')' + rotPart + ' scale(' + invZ + ') translate(' + (-x) + ', ' + (-y) + ')';
  }

  /**
   * Smart angular label placement & rotation solver for close pins.
   * Prevents overlapping labels by rotating and fanning labels around crowded pins.
   * Supports zoomScale so offsets and collision thresholds stay constant in screen space.
   */
  function computePinLabelPlacements(items, zoomScale) {
    if (!Array.isArray(items) || items.length === 0) return {};
    var z = Math.max(0.35, Number(zoomScale) || 1);
    var invZ = 1 / z;

    var CANDIDATES = [
      { dirDeg: 0, rotDeg: 0, anchor: 'start', dist: 8.5 },
      { dirDeg: -32, rotDeg: -32, anchor: 'start', dist: 9.5 },
      { dirDeg: 32, rotDeg: 32, anchor: 'start', dist: 9.5 },
      { dirDeg: 180, rotDeg: 0, anchor: 'end', dist: 8.5 },
      { dirDeg: -58, rotDeg: -58, anchor: 'start', dist: 10 },
      { dirDeg: 58, rotDeg: 58, anchor: 'start', dist: 10 },
      { dirDeg: -148, rotDeg: 32, anchor: 'end', dist: 9.5 },
      { dirDeg: 148, rotDeg: -32, anchor: 'end', dist: 9.5 },
      { dirDeg: -82, rotDeg: -82, anchor: 'start', dist: 10 },
      { dirDeg: 82, rotDeg: 82, anchor: 'start', dist: 10 }
    ];

    var sorted = items.slice().sort(function (a, b) {
      if (Math.abs(a.cy - b.cy) > 2 * invZ) return a.cy - b.cy;
      return a.cx - b.cx;
    });

    var hasCloseNeighbor = {};
    for (var i = 0; i < sorted.length; i++) {
      for (var j = i + 1; j < sorted.length; j++) {
        var dx = sorted[i].cx - sorted[j].cx;
        var dy = sorted[i].cy - sorted[j].cy;
        if (Math.hypot(dx, dy) < 36 * invZ) {
          hasCloseNeighbor[sorted[i].id] = true;
          hasCloseNeighbor[sorted[j].id] = true;
        }
      }
    }

    function buildLabelSamples(item, cand) {
      var rad = (cand.dirDeg * Math.PI) / 180;
      var localLx = Math.cos(rad) * cand.dist;
      var localLy = Math.sin(rad) * cand.dist;
      var lx = item.cx + localLx * invZ;
      var ly = item.cy + localLy * invZ;
      var textLen = Math.max(30, Math.min(115, ((item.text || '').length) * 4.6)) * invZ;
      var textRad = (cand.rotDeg * Math.PI) / 180;
      var sign = cand.anchor === 'end' ? -1 : 1;
      var ux = Math.cos(textRad) * sign;
      var uy = Math.sin(textRad) * sign;

      var samples = [];
      var fractions = [0.1, 0.38, 0.68, 0.96];
      for (var f = 0; f < fractions.length; f++) {
        var d = textLen * fractions[f];
        samples.push({
          x: lx + ux * d,
          y: ly + uy * d
        });
      }
      return {
        localLx: localLx,
        localLy: localLy,
        localLineX2: Math.cos(rad) * (cand.dist - 2),
        localLineY2: Math.sin(rad) * (cand.dist - 2),
        lx: lx,
        ly: ly,
        lineX2: item.cx + Math.cos(rad) * (cand.dist - 2) * invZ,
        lineY2: item.cy + Math.sin(rad) * (cand.dist - 2) * invZ,
        samples: samples
      };
    }

    var placedSamples = [];
    var placements = {};

    for (var idx = 0; idx < sorted.length; idx++) {
      var item = sorted[idx];
      var crowded = Boolean(hasCloseNeighbor[item.id]);

      var order = crowded
        ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]
        : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

      var bestCand = CANDIDATES[order[0]];
      var bestGeom = buildLabelSamples(item, bestCand);
      var bestPenalty = Infinity;

      for (var c = 0; c < order.length; c++) {
        var cand = CANDIDATES[order[c]];
        var geom = buildLabelSamples(item, cand);
        var penalty = c * 1.5;

        for (var p = 0; p < sorted.length; p++) {
          if (sorted[p].id === item.id) continue;
          for (var s = 0; s < geom.samples.length; s++) {
            var distPin = Math.hypot(geom.samples[s].x - sorted[p].cx, geom.samples[s].y - sorted[p].cy);
            if (distPin < 11 * invZ) {
              penalty += (11 * invZ - distPin) * 25 * z;
            }
          }
        }

        for (var pl = 0; pl < placedSamples.length; pl++) {
          var otherSamples = placedSamples[pl];
          for (var s1 = 0; s1 < geom.samples.length; s1++) {
            for (var s2 = 0; s2 < otherSamples.length; s2++) {
              var dxL = Math.abs(geom.samples[s1].x - otherSamples[s2].x);
              var dyL = Math.abs(geom.samples[s1].y - otherSamples[s2].y);
              if (dxL < 18 * invZ && dyL < 10 * invZ) {
                penalty += (18 * invZ - dxL) * (10 * invZ - dyL) * 4 * z * z;
              }
            }
          }
        }

        for (var sb = 0; sb < geom.samples.length; sb++) {
          if (geom.samples[sb].x < 10 || geom.samples[sb].x > 1180 || geom.samples[sb].y < 10 || geom.samples[sb].y > 590) {
            penalty += 150;
          }
        }

        if (penalty < bestPenalty) {
          bestPenalty = penalty;
          bestCand = cand;
          bestGeom = geom;
          if (penalty < 2) break;
        }
      }

      placedSamples.push(bestGeom.samples);
      placements[item.id] = {
        angleDeg: bestCand.rotDeg,
        anchor: bestCand.anchor,
        localLabelX: Math.round(bestGeom.localLx * 10) / 10,
        localLabelY: Math.round(bestGeom.localLy * 10) / 10,
        localLineX2: Math.round(bestGeom.localLineX2 * 10) / 10,
        localLineY2: Math.round(bestGeom.localLineY2 * 10) / 10,
        labelX: Math.round(bestGeom.lx * 10) / 10,
        labelY: Math.round(bestGeom.ly * 10) / 10,
        lineX2: Math.round(bestGeom.lineX2 * 10) / 10,
        lineY2: Math.round(bestGeom.lineY2 * 10) / 10,
        isRotated: bestCand.rotDeg !== 0 || bestCand.anchor === 'end'
      };
    }

    return placements;
  }

  /**
   * Parse RFC-4180 compatible CSV string into array of objects
   */
  function parseCSV(csvText) {
    if (!csvText || typeof csvText !== 'string') return [];
    var lines = [];
    var currentRow = [];
    var currentField = '';
    var inQuotes = false;

    for (var i = 0; i < csvText.length; i++) {
      var ch = csvText[i];
      var nextCh = csvText[i + 1];

      if (inQuotes) {
        if (ch === '"' && nextCh === '"') {
          currentField += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          currentField += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          currentRow.push(currentField);
          currentField = '';
        } else if (ch === '\r' && nextCh === '\n') {
          currentRow.push(currentField);
          lines.push(currentRow);
          currentRow = [];
          currentField = '';
          i++;
        } else if (ch === '\n' || ch === '\r') {
          currentRow.push(currentField);
          lines.push(currentRow);
          currentRow = [];
          currentField = '';
        } else {
          currentField += ch;
        }
      }
    }

    if (currentField.length > 0 || currentRow.length > 0) {
      currentRow.push(currentField);
      lines.push(currentRow);
    }

    if (lines.length < 2) return [];
    var headers = lines[0].map(function (h) { return h.trim(); });
    var result = [];

    for (var r = 1; r < lines.length; r++) {
      var row = lines[r];
      if (row.length === 1 && row[0].trim() === '') continue;
      var obj = {};
      for (var c = 0; c < headers.length; c++) {
        obj[headers[c]] = row[c] !== undefined ? row[c].trim() : '';
      }
      result.push(obj);
    }
    return result;
  }

  /**
   * Serialize array of objects into CSV string
   */
  function toCSV(rows, columns) {
    if (!Array.isArray(rows) || rows.length === 0) return '';
    var headers = columns || Object.keys(rows[0]);
    var escapeCell = function (val) {
      var str = val === null || val === undefined ? '' : String(val);
      if (str.indexOf(',') !== -1 || str.indexOf('"') !== -1 || str.indexOf('\n') !== -1) {
        return '"' + str.replace(/"/g, '""') + '"';
      }
      return str;
    };

    var out = [headers.join(',')];
    for (var i = 0; i < rows.length; i++) {
      var line = [];
      for (var j = 0; j < headers.length; j++) {
        line.push(escapeCell(rows[i][headers[j]]));
      }
      out.push(line.join(','));
    }
    return out.join('\n') + '\n';
  }

  /**
   * Parse numeric quantity from strings like "1", "3", "1+", "Sementes"
   */
  function parseNumericQuantity(qtdStr) {
    if (!qtdStr) return 1;
    var str = String(qtdStr).trim();
    var match = str.match(/^(\d+)/);
    return match ? parseInt(match[1], 10) : 0;
  }

  /**
   * Convert planting date string ("Set/2022", "Jan/2026", "Nov/2026") to sortable numeric YYYYMM
   */
  function plantingSortValue(plantioStr) {
    if (!plantioStr) return 0;
    var months = {
      jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6,
      jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12
    };
    var clean = String(plantioStr).toLowerCase().trim();
    var m = clean.match(/([a-z]{3})\/(\d{4})/);
    if (!m) return 0;
    var mon = months[m[1]] || 0;
    var yr = parseInt(m[2], 10) || 0;
    return yr * 100 + mon;
  }

  /**
   * Format the 4-line identification plaque according to the standard:
   * Line 1: NOME POPULAR (uppercase)
   * Line 2: Nome Científico • Família
   * Line 3: Origem / Destaque (placa_linha_3 or origem)
   * Line 4: Plantio: <Mês/Ano>
   */
  function formatPlaqueLines(plant) {
    if (!plant) {
      return { line1: '', line2: '', line3: '', line4: '', scientific: '', family: '' };
    }
    var popular = (plant.nome_popular || '').trim();
    var scientific = (plant.nome_cientifico || '').trim();
    var family = (plant.familia || '').trim();
    var line3 = (plant.placa_linha_3 || plant.origem || '').trim();
    var plantio = (plant.plantio || '').trim();

    return {
      line1: popular.toUpperCase(),
      scientific: scientific,
      family: family,
      line2: scientific + ' • ' + family,
      line3: line3,
      line4: 'Plantio: ' + plantio
    };
  }

  /**
   * Compute statistics across all plants and categories
   */
  function computeLoteStats(plants, categories) {
    var list = Array.isArray(plants) ? plants : [];
    var cats = Array.isArray(categories) ? categories : [];

    var totalVarieties = list.length;
    var totalIndividuals = 0;
    var seedLots = 0;
    var familiesSet = {};
    var byCategory = {};
    var byYear = { '2022': 0, '2026': 0, outros: 0 };
    var pendingConfirmCount = 0;
    var pinnedCount = 0;

    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var n = parseNumericQuantity(p.quantidade);
      if (n > 0) {
        totalIndividuals += n;
      } else {
        seedLots += 1;
      }

      if (p.familia) {
        familiesSet[p.familia.trim()] = (familiesSet[p.familia.trim()] || 0) + 1;
      }

      var catId = p.categoria_id || 'sem-categoria';
      if (!byCategory[catId]) {
        byCategory[catId] = { varieties: 0, individuals: 0 };
      }
      byCategory[catId].varieties += 1;
      byCategory[catId].individuals += (n > 0 ? n : 1);

      var yr = String(p.ano_base || '').trim();
      if (yr === '2022') byYear['2022'] += 1;
      else if (yr === '2026') byYear['2026'] += 1;
      else byYear.outros += 1;

      if (p.status_cultivar && p.status_cultivar.indexOf('Sugestão') !== -1) {
        pendingConfirmCount += 1;
      }

      var pins = parsePlantPins(p);
      if (pins.length > 0) {
        pinnedCount += 1;
      }
    }

    return {
      totalVarieties: totalVarieties,
      totalIndividuals: totalIndividuals,
      seedLots: seedLots,
      totalFamilies: Object.keys(familiesSet).length,
      totalCategories: cats.length,
      familiesBreakdown: familiesSet,
      byCategory: byCategory,
      byYear: byYear,
      pendingConfirmCount: pendingConfirmCount,
      pinnedCount: pinnedCount
    };
  }

  /**
   * Filter plants with SQL-like predicate logic
   */
  function filterPlants(plants, filters) {
    if (!Array.isArray(plants)) return [];
    if (!filters) return plants.slice();

    var q = (filters.query || '').toLowerCase().trim();
    var cat = filters.categoria_id || 'all';
    var plantio = filters.plantio || 'all';
    var familia = filters.familia || 'all';
    var secao = filters.secao_lote || 'all';
    var status = filters.status_cultivar || 'all';
    var pinned = filters.pinned || 'all';

    return plants.filter(function (p) {
      if (cat !== 'all' && p.categoria_id !== cat) return false;
      if (familia !== 'all' && p.familia !== familia) return false;
      if (secao !== 'all' && p.secao_lote !== secao) return false;

      if (pinned !== 'all') {
        var isPinned = hasValidCoords(p);
        if (pinned === 'pinned' && !isPinned) return false;
        if (pinned === 'unpinned' && isPinned) return false;
      }

      if (plantio !== 'all') {
        if (plantio === '2022' || plantio === '2026') {
          if (String(p.ano_base) !== plantio) return false;
        } else if ((p.plantio || '').indexOf(plantio) === -1) {
          return false;
        }
      }

      if (status !== 'all') {
        if (status === 'pendente' && (p.status_cultivar || '').indexOf('Sugestão') === -1) return false;
        if (status === 'confirmado' && (p.status_cultivar || '').indexOf('Sugestão') !== -1) return false;
      }

      if (q) {
        var haystack = [
          p.nome_popular,
          p.nota_variedade,
          p.nome_cientifico,
          p.familia,
          p.origem,
          p.placa_linha_3,
          p.plantio,
          p.secao_lote
        ].join(' ').toLowerCase();
        if (haystack.indexOf(q) === -1) return false;
      }

      return true;
    });
  }

  /**
   * 5 Biodiversity Kingdom/Group Layers scavenged from Paraíso field photography
   */
  var BIODIVERSITY_GROUPS = [
    {
      id: 'fauna',
      label: 'Aves, Anfíbios & Fauna Silvestre',
      shortLabel: 'Aves & Fauna',
      icon: 'bi-feather',
      color: '#14b8a6',
      badgeGlyph: '🦜'
    },
    {
      id: 'insetos',
      label: 'Insetos & Artrópodes',
      shortLabel: 'Insetos',
      icon: 'bi-bug-fill',
      color: '#f43f5e',
      badgeGlyph: '🦋'
    },
    {
      id: 'flores',
      label: 'Flores & Inflorescências',
      shortLabel: 'Flores',
      icon: 'bi-flower1',
      color: '#ec4899',
      badgeGlyph: '🌸'
    },
    {
      id: 'frutos',
      label: 'Frutos & Colheitas do Lote',
      shortLabel: 'Frutos',
      icon: 'bi-apple',
      color: '#f59e0b',
      badgeGlyph: '🍊'
    },
    {
      id: 'hortalicas',
      label: 'Hortaliças, Verduras & Ervas',
      shortLabel: 'Hortaliças',
      icon: 'bi-basket2-fill',
      color: '#22c55e',
      badgeGlyph: '🥬'
    },
    {
      id: 'fungos',
      label: 'Fungos & Cogumelos',
      shortLabel: 'Fungos',
      icon: 'bi-moisture',
      color: '#a855f7',
      badgeGlyph: '🍄'
    },
    {
      id: 'construcoes',
      label: 'Construções & Bioconstrução',
      shortLabel: 'Construções',
      icon: 'bi-house-gear-fill',
      color: '#38bdf8',
      badgeGlyph: '🛖'
    },
    {
      id: 'marcenaria',
      label: 'Ateliê, Marcenaria & Dome-Builder',
      shortLabel: 'Marcenaria',
      icon: 'bi-hammer',
      color: '#c084fc',
      badgeGlyph: '🪵'
    }
  ];

  var DEFAULT_LAYER_STATE = {
    satellite: true,
    grid: true,
    structures: true,
    plants: true,
    fauna: true,
    insetos: true,
    flores: true,
    frutos: true,
    hortalicas: true,
    fungos: true,
    construcoes: true,
    marcenaria: true
  };

  function getBiodiversityGroupMeta(grupoId) {
    for (var i = 0; i < BIODIVERSITY_GROUPS.length; i++) {
      if (BIODIVERSITY_GROUPS[i].id === grupoId) {
        return BIODIVERSITY_GROUPS[i];
      }
    }
    return {
      id: grupoId || 'outros',
      label: grupoId || 'Biodiversidade',
      shortLabel: grupoId || 'Bio',
      icon: 'bi-camera-fill',
      color: '#38bdf8',
      badgeGlyph: '📷'
    };
  }

  /**
   * Compute summary metrics across the Paraíso biodiversity catalog
   */
  function computeBiodiversityStats(bioItems) {
    var list = Array.isArray(bioItems) ? bioItems : [];
    var byGroup = {
      fauna: 0,
      insetos: 0,
      flores: 0,
      frutos: 0,
      hortalicas: 0,
      fungos: 0,
      construcoes: 0,
      marcenaria: 0
    };
    var families = {};
    var correlatedCount = 0;
    var correlatedFruitsCount = 0;
    var mappedOnLotCount = 0;

    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item) continue;
      var gid = (item.grupo_id || '').trim();
      byGroup[gid] = (byGroup[gid] || 0) + 1;

      if (item.familia) {
        var fam = item.familia.trim();
        families[fam] = (families[fam] || 0) + 1;
      }
      if (item.planta_id && String(item.planta_id).trim() !== '') {
        correlatedCount += 1;
        if (gid === 'frutos') {
          correlatedFruitsCount += 1;
        }
      }
      if (hasValidCoords(item)) {
        mappedOnLotCount += 1;
      }
    }

    return {
      totalRecords: list.length,
      byGroup: byGroup,
      totalFamilies: Object.keys(families).length,
      correlatedCount: correlatedCount,
      correlatedFruitsCount: correlatedFruitsCount,
      mappedOnLotCount: mappedOnLotCount
    };
  }

  /**
   * Build bidirectional correlation maps between Biodiversity photos and Planted Orchard Varieties
   */
  function correlateBiodiversityWithPlants(bioItems, plants) {
    var bioList = Array.isArray(bioItems) ? bioItems : [];
    var plantList = Array.isArray(plants) ? plants : [];

    var plantsById = {};
    for (var p = 0; p < plantList.length; p++) {
      if (plantList[p] && plantList[p].id) {
        plantsById[plantList[p].id] = plantList[p];
      }
    }

    var byBioId = {};
    var byPlantId = {};

    for (var i = 0; i < bioList.length; i++) {
      var b = bioList[i];
      if (!b || !b.id) continue;
      var pid = (b.planta_id || '').trim();
      if (!pid || !plantsById[pid]) continue;

      var matchedPlant = plantsById[pid];
      var pins = parsePlantPins(matchedPlant);
      var primaryPin = pins.length > 0 ? pins[0] : null;
      var distCasa = primaryPin
        ? Math.round(Math.hypot(Number(primaryPin.x) - 92.3, Number(primaryPin.y) - 22.8) * 10) / 10
        : null;

      byBioId[b.id] = {
        plant: matchedPlant,
        plantPins: pins,
        primaryPin: primaryPin,
        isPlantedOnMap: pins.length > 0,
        distanceFromHouseMeters: distCasa
      };

      if (!byPlantId[pid]) {
        byPlantId[pid] = [];
      }
      byPlantId[pid].push(b);
    }

    // Prioritize fruit photos first when previewing a planted fruit tree
    var groupRank = { frutos: 0, flores: 1, fauna: 2, hortalicas: 3, insetos: 4, fungos: 5, construcoes: 6, marcenaria: 7 };
    var plantIds = Object.keys(byPlantId);
    for (var k = 0; k < plantIds.length; k++) {
      byPlantId[plantIds[k]].sort(function (a, b) {
        var ra = groupRank[a.grupo_id] !== undefined ? groupRank[a.grupo_id] : 9;
        var rb = groupRank[b.grupo_id] !== undefined ? groupRank[b.grupo_id] : 9;
        if (ra !== rb) return ra - rb;
        return String(b.data_registro || '').localeCompare(String(a.data_registro || ''));
      });
    }

    return {
      byBioId: byBioId,
      byPlantId: byPlantId
    };
  }

  /**
   * Filter biodiversity catalog items using multi-layer visibility + search/group/correlation predicates
   */
  function filterBiodiversity(bioItems, filters) {
    if (!Array.isArray(bioItems)) return [];
    if (!filters) return bioItems.slice();

    var q = (filters.query || '').toLowerCase().trim();
    var grupo = filters.grupo_id || 'all';
    var plantaId = filters.planta_id || 'all';
    var correlatedOnly = Boolean(filters.correlatedOnly);
    var layerState = filters.layerState || null;

    return bioItems.filter(function (item) {
      if (!item) return false;
      var gid = (item.grupo_id || '').trim();

      if (layerState && Object.prototype.hasOwnProperty.call(layerState, gid)) {
        if (!layerState[gid]) return false;
      }

      if (grupo !== 'all' && gid !== grupo) return false;
      if (plantaId !== 'all' && (item.planta_id || '').trim() !== plantaId) return false;
      if (correlatedOnly && !(item.planta_id && String(item.planta_id).trim() !== '')) return false;

      if (q) {
        var haystack = [
          item.nome_popular,
          item.nome_cientifico,
          item.familia,
          item.estagio_qualificacao,
          item.papel_ecologico,
          item.local_lote,
          item.data_registro,
          item.planta_id,
          gid
        ].join(' ').toLowerCase();
        if (haystack.indexOf(q) === -1) return false;
      }

      return true;
    });
  }

  /**
   * Set or update map coordinates (in meters) on a biodiversity catalog record
   */
  function setBiodiversityPin(bioItem, xMeters, yMeters) {
    if (!bioItem) return;
    var nx = Number(xMeters);
    var ny = Number(yMeters);
    if (xMeters === '' || yMeters === '' || xMeters === null || yMeters === null || !Number.isFinite(nx) || !Number.isFinite(ny)) {
      bioItem.mapa_x = '';
      bioItem.mapa_y = '';
      return;
    }
    bioItem.mapa_x = String(Math.round(nx * 10) / 10);
    bioItem.mapa_y = String(Math.round(ny * 10) / 10);
  }

  /**
   * Remove map pin coordinates from a biodiversity item (unpinning it without deleting the catalog record)
   */
  function unpinBiodiversityItem(bioItemsArray, bioId) {
    if (!Array.isArray(bioItemsArray) || !bioId) {
      return { unpinned: false };
    }
    for (var i = 0; i < bioItemsArray.length; i++) {
      if (bioItemsArray[i] && bioItemsArray[i].id === bioId) {
        bioItemsArray[i].mapa_x = '';
        bioItemsArray[i].mapa_y = '';
        return { unpinned: true, item: bioItemsArray[i] };
      }
    }
    return { unpinned: false };
  }

  /**
   * Merge official static CSV biodiversity records with user localStorage coordinate/classification edits
   */
  function mergeBiodiversityWithSaved(defaultBioArray, savedBioArray) {
    var defaults = Array.isArray(defaultBioArray) ? defaultBioArray : [];
    var saved = Array.isArray(savedBioArray) ? savedBioArray : [];
    if (saved.length === 0) {
      return defaults.map(function (b) { return Object.assign({}, b); });
    }

    var savedById = {};
    for (var s = 0; s < saved.length; s++) {
      if (saved[s] && saved[s].id) {
        savedById[saved[s].id] = saved[s];
      }
    }

    var defaultIds = {};
    var mergedList = defaults.map(function (defItem) {
      defaultIds[defItem.id] = true;
      var custom = savedById[defItem.id];
      if (!custom) return Object.assign({}, defItem);
      var merged = Object.assign({}, defItem);
      // Preserve user-edited position and editable metadata fields
      var editableKeys = [
        'mapa_x', 'mapa_y', 'nome_popular', 'nome_cientifico', 'familia',
        'grupo_id', 'estagio_qualificacao', 'papel_ecologico', 'planta_id', 'local_lote'
      ];
      for (var k = 0; k < editableKeys.length; k++) {
        var key = editableKeys[k];
        if (custom[key] !== undefined) {
          merged[key] = custom[key];
        }
      }
      return merged;
    });

    for (var sIdx = 0; sIdx < saved.length; sIdx++) {
      var extra = saved[sIdx];
      if (extra && extra.id && !defaultIds[extra.id]) {
        mergedList.push(Object.assign({}, extra));
      }
    }

    return mergedList;
  }

  /**
   * Split unified _data/lote.csv records (or legacy plant-only / bio-only CSV rows)
   * into clean { plants, biodiversity } arrays.
   */
  function splitUnifiedLoteRecords(records) {
    var list = Array.isArray(records) ? records : [];
    var plantsOut = [];
    var bioOut = [];

    for (var i = 0; i < list.length; i++) {
      var raw = list[i];
      if (!raw || !raw.id) continue;
      var tipo = String(raw.tipo_registro || '').trim().toLowerCase();
      var isBio =
        tipo === 'biodiversidade' ||
        tipo === 'foto' ||
        (!tipo && Boolean((raw.grupo_id && String(raw.grupo_id).trim()) || (raw.foto_url && String(raw.foto_url).trim())));

      if (isBio) {
        var bObj = {};
        for (var b = 0; b < BIODIVERSITY_CSV_COLUMNS.length; b++) {
          var bCol = BIODIVERSITY_CSV_COLUMNS[b];
          bObj[bCol] = raw[bCol] !== undefined && raw[bCol] !== null ? String(raw[bCol]) : '';
        }
        bioOut.push(bObj);
      } else {
        var pObj = {};
        for (var p = 0; p < PLANT_CSV_COLUMNS.length; p++) {
          var pCol = PLANT_CSV_COLUMNS[p];
          pObj[pCol] = raw[pCol] !== undefined && raw[pCol] !== null ? String(raw[pCol]) : '';
        }
        plantsOut.push(pObj);
      }
    }

    return {
      plants: plantsOut,
      biodiversity: bioOut
    };
  }

  /**
   * Combine live plants and biodiversity records into unified _data/lote.csv row objects
   */
  function combineUnifiedLoteRecords(plants, biodiversity) {
    var pList = Array.isArray(plants) ? plants : [];
    var bList = Array.isArray(biodiversity) ? biodiversity : [];
    var out = [];

    for (var i = 0; i < pList.length; i++) {
      if (!pList[i] || !pList[i].id) continue;
      var pRow = {};
      for (var c = 0; c < UNIFIED_LOTE_CSV_COLUMNS.length; c++) {
        var col = UNIFIED_LOTE_CSV_COLUMNS[c];
        pRow[col] = pList[i][col] !== undefined && pList[i][col] !== null ? String(pList[i][col]) : '';
      }
      pRow.tipo_registro = 'planta';
      pRow.grupo_id = '';
      out.push(pRow);
    }

    for (var j = 0; j < bList.length; j++) {
      if (!bList[j] || !bList[j].id) continue;
      var bRow = {};
      for (var k = 0; k < UNIFIED_LOTE_CSV_COLUMNS.length; k++) {
        var colB = UNIFIED_LOTE_CSV_COLUMNS[k];
        bRow[colB] = bList[j][colB] !== undefined && bList[j][colB] !== null ? String(bList[j][colB]) : '';
      }
      bRow.tipo_registro = 'biodiversidade';
      bRow.categoria_id = '';
      out.push(bRow);
    }

    return out;
  }

  /**
   * Serialize both plants and biodiversity/constructions/Ateliê records into a single _data/lote.csv string
   */
  function toUnifiedLoteCSV(plants, biodiversity) {
    var combined = combineUnifiedLoteRecords(plants, biodiversity);
    return toCSV(combined, UNIFIED_LOTE_CSV_COLUMNS);
  }

  var FEW_RESULTS_BUMP_THRESHOLD = 12;

  /**
   * Returns true when a filtered result set is narrow enough (1..12 items and smaller than total)
   * that map pins should automatically enlarge & pulse ("heartbeat" effect) for instant spatial scanning.
   */
  function shouldTriggerFewResultsBump(visibleCount, totalCount) {
    var vis = Number(visibleCount) || 0;
    var tot = Number(totalCount) || 0;
    return vis >= 1 && vis <= FEW_RESULTS_BUMP_THRESHOLD && (tot === 0 || vis < tot);
  }

  function sanitizeSlugList(rawCsv) {
    if (!rawCsv) return [];
    var parts = String(rawCsv).split(',');
    var seen = {};
    var clean = [];
    for (var i = 0; i < parts.length; i++) {
      var slug = parts[i].trim();
      if (slug && /^[a-z0-9_-]+$/i.test(slug) && !seen[slug]) {
        seen[slug] = true;
        clean.push(slug);
      }
    }
    return clean;
  }

  /**
   * Parse shareable map selection, filters & base-view state from URL query string (?plants=a,b&bio=c&view=diorama&q=...)
   */
  function parseShareStateFromSearch(searchString) {
    var raw = String(searchString || '').replace(/^\?/, '');
    var params = new URLSearchParams(raw);
    var viewParam = (params.get('view') || '').trim().toLowerCase();
    var view = (viewParam === 'diorama' || viewParam === 'walk') ? viewParam : 'satellite';
    return {
      plantIds: sanitizeSlugList(params.get('plants') || params.get('sel') || ''),
      bioIds: sanitizeSlugList(params.get('bio') || ''),
      view: view,
      query: (params.get('q') || '').trim(),
      categoria_id: (params.get('cat') || 'all').trim() || 'all',
      bioQuery: (params.get('bq') || '').trim(),
      bioGroup: (params.get('bgroup') || 'all').trim() || 'all'
    };
  }

  /**
   * Serialize current map selection, filters & base-view state into a compact URL query string (or '' when empty/default)
   */
  function serializeShareStateToSearch(state) {
    var st = state || {};
    var params = new URLSearchParams();
    var pIds = Array.isArray(st.plantIds) ? sanitizeSlugList(st.plantIds.join(',')) : [];
    var bIds = Array.isArray(st.bioIds) ? sanitizeSlugList(st.bioIds.join(',')) : [];

    if (pIds.length > 0) params.set('plants', pIds.join(','));
    if (bIds.length > 0) params.set('bio', bIds.join(','));
    if (st.view === 'diorama' || st.view === 'walk') params.set('view', st.view);
    if (st.query && String(st.query).trim()) params.set('q', String(st.query).trim());
    if (st.categoria_id && st.categoria_id !== 'all') params.set('cat', String(st.categoria_id));
    if (st.bioQuery && String(st.bioQuery).trim()) params.set('bq', String(st.bioQuery).trim());
    if (st.bioGroup && st.bioGroup !== 'all') params.set('bgroup', String(st.bioGroup));

    var str = params.toString();
    // Keep commas human-readable in shared URLs (?plants=bergamota-mimosa,lichia-bengal)
    return str ? ('?' + str.replace(/%2C/gi, ',')) : '';
  }

  return {
    STORAGE_KEY_PLANTS: STORAGE_KEY_PLANTS,
    STORAGE_KEY_BIODIVERSITY: STORAGE_KEY_BIODIVERSITY,
    PLANT_CSV_COLUMNS: PLANT_CSV_COLUMNS,
    BIODIVERSITY_CSV_COLUMNS: BIODIVERSITY_CSV_COLUMNS,
    UNIFIED_LOTE_CSV_COLUMNS: UNIFIED_LOTE_CSV_COLUMNS,
    FEW_RESULTS_BUMP_THRESHOLD: FEW_RESULTS_BUMP_THRESHOLD,
    shouldTriggerFewResultsBump: shouldTriggerFewResultsBump,
    parseShareStateFromSearch: parseShareStateFromSearch,
    serializeShareStateToSearch: serializeShareStateToSearch,
    splitUnifiedLoteRecords: splitUnifiedLoteRecords,
    combineUnifiedLoteRecords: combineUnifiedLoteRecords,
    toUnifiedLoteCSV: toUnifiedLoteCSV,
    LOTE_GEOMETRY: LOTE_GEOMETRY,
    BIODIVERSITY_GROUPS: BIODIVERSITY_GROUPS,
    DEFAULT_LAYER_STATE: DEFAULT_LAYER_STATE,
    getBiodiversityGroupMeta: getBiodiversityGroupMeta,
    computeBiodiversityStats: computeBiodiversityStats,
    correlateBiodiversityWithPlants: correlateBiodiversityWithPlants,
    filterBiodiversity: filterBiodiversity,
    setBiodiversityPin: setBiodiversityPin,
    unpinBiodiversityItem: unpinBiodiversityItem,
    mergeBiodiversityWithSaved: mergeBiodiversityWithSaved,
    rotateImagePx: rotateImagePx,
    isUnrotatedPortraitCoord: isUnrotatedPortraitCoord,
    rotateLegacyPointMeters: rotateLegacyPointMeters,
    pxToMeters: pxToMeters,
    metersToPx: metersToPx,
    parsePlantPins: parsePlantPins,
    setPlantPins: setPlantPins,
    removePlantOrPinInTrash: removePlantOrPinInTrash,
    hasValidCoords: hasValidCoords,
    pinMetersToViewBoxFraction: pinMetersToViewBoxFraction,
    computeElementLabelTransform: computeElementLabelTransform,
    computePinLabelPlacements: computePinLabelPlacements,
    parseCSV: parseCSV,
    toCSV: toCSV,
    parseNumericQuantity: parseNumericQuantity,
    plantingSortValue: plantingSortValue,
    formatPlaqueLines: formatPlaqueLines,
    computeLoteStats: computeLoteStats,
    filterPlants: filterPlants
  };
});
