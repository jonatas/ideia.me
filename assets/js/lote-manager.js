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
  var STORAGE_KEY_STRUCTURES_CAL = 'ideiame_lote_structures_cal_v1';
  var STORAGE_KEY_STRUCTURES_3D = 'ideiame_lote_structures_3d_v1';

  /**
   * Canonical 3D AR & LiDAR master landmarks shared with Paraíso AR (iPhone Pro)
   * and paraiso-server on ideia.me Wi-Fi (`10 px = 1.0 m`, `+103.4132°` rotated frame).
   */
  var MASTER_AR_ANCHORS = [
    { id: 'dome-west-portal', name: 'Domo Geodésico Ø 6m — Portal Oeste', zone: 'nucleo-domo-casa', mapaX: 97.17, mapaY: 18.85, elevM: 2.40 },
    { id: 'dome-center-mandala', name: 'Domo Geodésico Ø 6m — Centro da Mandala', zone: 'nucleo-domo-casa', mapaX: 100.15, mapaY: 18.85, elevM: 2.40 },
    { id: 'aframe-south-door', name: 'Casa A-Frame — Porta de Correr Sul (1º Andar)', zone: 'nucleo-domo-casa', mapaX: 91.40, mapaY: 29.80, elevM: 5.40 },
    { id: 'atelie-east-gate', name: 'Ateliê — Canto Leste do Portão Basculante', zone: 'oeste-atelie', mapaX: 69.20, mapaY: 9.10, elevM: 2.44 },
    { id: 'tile-dome-center', name: 'Domo de Telhas Antigas Ø 5m — Centro', zone: 'oeste-atelie', mapaX: 59.90, mapaY: 19.90, elevM: 3.35 },
    { id: 'bamboo-deck-peninsula', name: 'Bambu & Redes — Península do Lago de Pedra', zone: 'lago-bambu', mapaX: 102.50, mapaY: 10.00, elevM: 2.42 }
  ];

  var PLANT_CSV_COLUMNS = [
    'id', 'nome_popular', 'nota_variedade', 'nome_cientifico', 'familia',
    'origem', 'plantio', 'ano_base', 'secao_lote', 'quantidade',
    'categoria_id', 'placa_linha_3', 'status_cultivar', 'mapa_x', 'mapa_y',
    'copa_d_m', 'altura_m', 'rotacao_deg'
  ];

  var BIODIVERSITY_CSV_COLUMNS = [
    'id', 'photo_ref', 'grupo_id', 'nome_popular', 'nome_cientifico', 'familia',
    'data_registro', 'estagio_qualificacao', 'papel_ecologico', 'planta_id',
    'local_lote', 'foto_url', 'thumb_url', 'mapa_x', 'mapa_y', 'rotacao_deg'
  ];

  var UNIFIED_LOTE_CSV_COLUMNS = [
    'tipo_registro', 'id', 'grupo_id', 'categoria_id',
    'nome_popular', 'nota_variedade', 'nome_cientifico', 'familia',
    'origem', 'plantio', 'ano_base', 'secao_lote', 'quantidade',
    'placa_linha_3', 'status_cultivar',
    'photo_ref', 'data_registro', 'estagio_qualificacao', 'papel_ecologico',
    'planta_id', 'local_lote', 'foto_url', 'thumb_url',
    'mapa_x', 'mapa_y', 'copa_d_m', 'altura_m', 'rotacao_deg'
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
        dimensionsMeters: 'Ø 6,0 m (Base 40 cm em Telhas + Canteiro Interno Elevado 40 cm)',
        areaSqMeters: 28.3,
        description: 'Estufa Geodésica V3 de Ø 6,0 m c/ base circular de 40 cm em telhas empilhadas, canteiro anelar interno elevado de 40 cm em telhas, piso em mandala concêntrica de tijolos c/ capim-limão central e lanternim pentagonal elevado',
        color: '#22c55e'
      },
      {
        id: 'wip-pond',
        name: 'Lago de Pedra Escalonado em D & Península Leste',
        shortName: 'Lago de Pedra',
        type: 'polygon',
        points: '958.5,62.5 1025.5,61.5 1025.5,137.5 958.5,136.5',
        labelX: 988.0,
        labelY: 100.0,
        dimensionsMeters: '7,8 m × 8,0 m (3 Patamares em D + Península Ø 2,0 m)',
        areaSqMeters: 50.3,
        description: 'Lago de pedra basalto escalonado em formato D calibrado via LiDAR 3D: passeio perimetral curvo de pedra (1,3 m), 3 patamares concêntricos de basalto (-1,25 m) e península semicircular esculpida (Ø 2,0 m) junto ao deck de Bambu & Redes',
        color: '#38bdf8'
      },
      {
        id: 'bamboo-structure',
        name: 'Estrutura de Bambu & Redes (Bamboo Web)',
        shortName: 'Bambu & Redes',
        type: 'polygon',
        points: '1027.0,52.0 1085.0,55.5 1083.0,151.0 1025.0,147.5',
        labelX: 1055.0,
        labelY: 96.0,
        dimensionsMeters: '5,8 m × 9,5 m',
        areaSqMeters: 55.1,
        url: '/bamboo-web-structure-project',
        description: 'Estrutura de Bambu & Redes (~600 ripas de 9m, ~280 arcos construídos c/ Edegar, guia sul de tijolo terracota, quadro de rede horizontal embutido no deck e vista p/ o Lago de Pedra) • Clique p/ abrir o artigo do projeto',
        color: '#84cc16'
      },
      {
        id: 'pergolado-bambu',
        name: 'Pergolado de Madeira, Deck & Pátio de Brita (Conexão Domo ↔ Bambu)',
        shortName: 'Pergolado',
        type: 'polygon',
        points: '1034.0,163.0 1075.0,166.0 1072.5,204.5 1031.5,201.5',
        labelX: 1053.0,
        labelY: 183.5,
        dimensionsMeters: '4,1 m × 3,9 m (+1,6 m pátio de brita)',
        areaSqMeters: 22.5,
        description: 'Pergolado de madeira e deck de tábua corrida atrás do Domo 6m, conectado por pátio de brita escura de basalto e guia de tijolo terracota a Bambu & Redes, com arco voltado ao Domo, varal de luzes e roda de ferro antiga',
        color: '#f59e0b'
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
        description: '2 A-Frames alinhados pela cumeeira central: 6×6m frontal c/ matriz 2×5 de 10 painéis solares + extensão 7×6m c/ 2 mansardas e 3 painéis solares, cercados pela Casinha do AC c/ Teto Verde (2,5×2,8m, porta ripada e garrafas) + Taipa de Pedras (5,34m) a sudoeste e Casinha da Maya a leste • Clique p/ abrir fotos e detalhes em /home-office',
        color: '#10b981'
      },
      {
        id: 'stone-paths',
        name: 'Caminhos de Pedra & Pátios (Casa, Subsolo, Garagem, Casinha e Domo)',
        shortName: 'Caminhos de Pedra',
        type: 'path',
        labelX: 960.0,
        labelY: 300.0,
        dimensionsMeters: 'Pátio de Pedra do Subsolo, Caminho Tijolo/Pedra da Casinha, Corredor do Domo e Acesso à Garagem',
        areaSqMeters: 118.0,
        description: 'Caminhos de pedra basalto e tijolo c/ meio-fio calibrados na ortofoto: pátio frontal do subsolo 3 pisos, passeio em espinha-de-peixe p/ a Casinha, corredor leste do Domo e integração c/ a Garagem',
        color: '#d97706'
      },
      {
        id: 'house-drainage',
        name: 'Sistema de Drenagem Pluvial Lateral & Grelha → Lago',
        shortName: 'Drenagem → Lago',
        type: 'polygon',
        points: '954.0,137.0 962.0,137.5 960.5,230.0 953.5,229.5',
        labelX: 958.0,
        labelY: 165.0,
        dimensionsMeters: '~9,3 m (5 Calhas Meia-Cana Escalonadas + Canaleta de Concreto + Grelha Metálica → Lago)',
        areaSqMeters: 7.4,
        description: 'Sistema de drenagem pluvial entre a lateral esquerda/leste da Casa 3 pisos e o Domo: calhas meia-cana escalonadas em concreto c/ pedras de contenção, canaleta e grelha metálica desaguando no Lago de Pedra',
        color: '#38bdf8'
      },
      {
        id: 'stone-island-stairs',
        name: 'Ilha de Flores, Pedras & Escada (Transição Casa / Domo / Garagem)',
        shortName: 'Ilha & Escada',
        type: 'polygon',
        points: '966.2,351.6 990.5,355.8 1002.5,380.5 986.5,399.5 958.8,394.2 968.2,375.0 964.0,361.2',
        labelX: 979.0,
        labelY: 372.0,
        dimensionsMeters: '5,0 m × 5,6 m (Ilha Orgânica c/ Escada, Órgão de Bambu & Cedros)',
        areaSqMeters: 21.8,
        description: 'Ilha orgânica elevada com meio-fio branco, rochas de arenito, órgão de bambu, cairns de rio, degraus curvos de basalto e cortina viva de Cedros-Portugueses calibrados via escaneamento 3D LiDAR',
        color: '#f59e0b'
      },
      {
        id: 'garage',
        name: 'Garagem, Baia Leste & Rampa de Pedras (até a Divisa Jair)',
        shortName: 'Garagem',
        type: 'polygon',
        points: '942,404 1002,380 1016,372 1118.5,397.3 1121,472.5 945,429 880,413',
        labelX: 1058.0,
        labelY: 420.0,
        dimensionsMeters: '~12,0 m × 9,5 m + 2 Postes de Flores Suspensas, 5 Postes de Jasmim & Rampa 3,35 m',
        areaSqMeters: 138.5,
        description: 'Pátio amplo de garagem até a Divisa Jair c/ sistema aéreo de flores suspensas (2 postes principais coordenando cabos até o muro de pedra basalto), 5 postes menores sustentando jasmins p/ sombra do carro e rampa de pedras até a Estrada Leste (+3,0 m)',
        color: '#38bdf8'
      },
      {
        id: 'wall-slice-triangle',
        name: 'Muro de Contenção em Basalto, Nicho Hidrômetro & Talude Sul (+3,0 m)',
        shortName: 'Muro & Talude Sul',
        type: 'polygon',
        points: '945,429 1121,472.5 1127.9,548',
        labelX: 1034.0,
        labelY: 482.0,
        dimensionsMeters: 'Muro 24,8 m (2,95 m → 0,30 m) • Fatia Triangular Superior (+3,0 m)',
        areaSqMeters: 68.5,
        description: 'Muro de contenção em blocos de basalto rejuntados (2,95 m na Divisa Jair afunilando até 0,30 m na entrada da rua), com caixa de pedra de utilidades/hidrômetro e talude superior da Palmeira-Azul',
        color: '#84cc16'
      },
      {
        id: 'casinha',
        name: 'Casinha (Cozinha aberta e varanda)',
        shortName: 'Casinha',
        type: 'polygon',
        points: '834.5,65.5 831.0,131.5 752.5,126.5 756.5,61.0',
        labelX: 793.5,
        labelY: 98.0,
        dimensionsMeters: '6,8 m × 8,2 m (Quarto, cozinha e varanda)',
        areaSqMeters: 55.4,
        description: 'Casinha de taipa com painel de pássaros à esquerda. O hall aberto de 1 m leva ao quarto com banheiro. A cozinha se abre para a reserva e a varanda com balaustrada. A lavanderia tem tanque e máquina de lavar.',
        color: '#f59e0b'
      },
      {
        id: 'patio-circle',
        name: 'Área do Fogo & Anfiteatro Meia-Lua em Pedra Seca',
        shortName: 'Área do Fogo',
        type: 'path',
        cx: 711.5,
        cy: 135.5,
        r: 28,
        labelX: 711.5,
        labelY: 135.5,
        dimensionsMeters: 'Meia-lua ~9,6 m • Banco Redondo r=4,50 m + 3 Patamares em Escada Aterrada (Fogueira Ø 1,16 m)',
        areaSqMeters: 34.8,
        description: 'Anfiteatro da Fogueira calibrado via LiDAR 3D entre o Ateliê e a Casinha: anel de pedras naturais (Ø 1,16 m) c/ leito de cinzas sobre brita de basalto, dois anéis de pedras p/ mudas a nordeste, Banco Redondo de Pedras integrado próximo à fogueira (r=4,50 m, assento de lajes de 78 cm a 0,56 m) e 3 patamares curvos aterrados em escadaria de pedra seca integrando sem degrau traseiro o pátio de 2,40 m ao terreno superior de 5,40 m',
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
        dimensionsMeters: '8,6 m × 8,2 m • Pé-direito 5,0 m (2 Portões 2,80 m + Alcova NW)',
        areaSqMeters: 70.5,
        url: '/dome-builder/',
        description: 'Oficina bioconstruída de 5,0 m de altura c/ fachada em espinha-de-peixe, emblema entalhado de estrela pentagrama em losango no pilar central e 2 portões brancos basculantes espelhados (2,80 m), bancada mestra sudoeste (3,5 m) c/ serra meia-esquadria, grampos F, formões, aspirador, compressor e furadeiras, ilha central de serra de mesa, bancada nordeste c/ morsa e discos, alcova noroeste integrada c/ vitral verde/âmbar, parede de garrafas e Laboratório Dome-Builder • Clique p/ abrir vitrine',
        color: '#a855f7'
      },
      {
        id: 'tile-dome-wip',
        name: 'Domo Circular de Telhas Antigas (Ø 5,02 m • 5 Óculos & Portal p/ Casa)',
        shortName: 'Domo de Telhas (5m)',
        type: 'circle',
        cx: 599.0,
        cy: 199.0,
        r: 25.0,
        labelX: 599.0,
        labelY: 199.0,
        dimensionsMeters: 'Ø 5,02 m (5 Óculos em Leque + Portal em U voltado p/ Porta da Casa)',
        areaSqMeters: 19.8,
        description: 'Domo circular em construção (Circolozão WIP sem cobertura, Ø 5,02 m) calibrado em 360° via LiDAR: base caiada clara e topo em telhas terracota empilhadas, 5 óculos circulares vazados c/ arcos radiais em leque e chave em V, e portal leste (3,5° • 3h) voltado diretamente p/ a Casa A-Frame c/ duas ombreiras simétricas dobradas em U (180°) sobre patamar +0,95 m',
        color: '#eab308'
      },
      {
        id: 'deposito-madeira',
        name: 'Depósito Coberto & Apoio de Bioconstrução',
        shortName: 'Depósito',
        type: 'polygon',
        points: '538.5,139.5 520.0,189.5 435.0,159.5 453.5,110.5',
        overhangPoints: '547.5,108.5 538.5,139.5 453.5,110.5 462.5,80.0',
        labelX: 486.8,
        labelY: 150.0,
        dimensionsMeters: '6,0 m × 10,2 m (+2,9 m aba)',
        areaSqMeters: 61.2,
        description: 'Abrigo aberto de pilares roliços de madeira e cobertura clara p/ estocagem de pranchas, telhas recicladas, rodas de carroça e materiais de bioconstrução',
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

  function parsePositiveMetricPart(rawPart) {
    if (rawPart === null || rawPart === undefined) return null;
    var s = String(rawPart).trim();
    if (!s || s === 'null') return null;
    var n = Number(s);
    if (!Number.isFinite(n) || n <= 0) return null;
    return Math.round(n * 100) / 100;
  }

  /**
   * Parse all map pins for a plant. Supports single "88.5" or multi-pin "88.5;90.1" coordinates,
   * plus optional drone-measured canopy diameter (copa_d_m) and tree height (altura_m) per pin.
   * Returns Array<{ index: number, x: number, y: number, copaD: number|null, alturaM: number|null }>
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
    var copaParts = (p.copa_d_m !== null && p.copa_d_m !== undefined && String(p.copa_d_m).trim() !== '')
      ? String(p.copa_d_m).split(';')
      : [];
    var altParts = (p.altura_m !== null && p.altura_m !== undefined && String(p.altura_m).trim() !== '')
      ? String(p.altura_m).split(';')
      : [];
    var rotParts = (p.rotacao_deg !== null && p.rotacao_deg !== undefined && String(p.rotacao_deg).trim() !== '')
      ? String(p.rotacao_deg).split(';')
      : [];
    var count = Math.min(xParts.length, yParts.length);
    var pins = [];
    for (var i = 0; i < count; i++) {
      var nx = Number(xParts[i].trim());
      var ny = Number(yParts[i].trim());
      if (Number.isFinite(nx) && Number.isFinite(ny)) {
        var inlineCopa = ptHasOwnMetric(p, copaParts, i);
        var inlineAlt = ptHasOwnMetric(p, altParts, i);
        var rawRot = (i < rotParts.length && rotParts[i].trim() !== '') ? Number(rotParts[i].trim()) : 0;
        pins.push({
          index: pins.length,
          x: Math.round(nx * 10) / 10,
          y: Math.round(ny * 10) / 10,
          copaD: inlineCopa,
          alturaM: inlineAlt,
          rotDeg: Number.isFinite(rawRot) ? normalizeRotationDeg(rawRot) : 0
        });
      }
    }
    return pins;
  }

  function normalizeRotationDeg(deg) {
    var n = Number(deg);
    if (!Number.isFinite(n)) return 0;
    var r = Math.round(n) % 360;
    return r < 0 ? r + 360 : r;
  }

  function serializeOptionalPinRotations(validPins) {
    var hasAny = false;
    var formatted = validPins.map(function (pt) {
      var deg = normalizeRotationDeg(pt && pt.rotDeg);
      if (deg !== 0) hasAny = true;
      return String(deg);
    });
    return hasAny ? formatted.join(';') : '';
  }

  function ptHasOwnMetric(_p, partsArr, idx) {
    if (!Array.isArray(partsArr) || idx >= partsArr.length) return null;
    return parsePositiveMetricPart(partsArr[idx]);
  }

  function serializeOptionalPinMetrics(validPins, propName) {
    var hasAny = false;
    var formatted = validPins.map(function (pt) {
      var val = parsePositiveMetricPart(pt && pt[propName]);
      if (val !== null) {
        hasAny = true;
        return String(val);
      }
      return '';
    });
    return hasAny ? formatted.join(';') : '';
  }

  /**
   * Save an array of {x, y, copaD?, alturaM?} pins back into plant.mapa_x, plant.mapa_y,
   * plant.copa_d_m, and plant.altura_m (semicolon-separated) and automatically update
   * plant.quantidade when more pins are added.
   */
  function setPlantPins(p, pinsArray, updateQuantityOnChange) {
    if (!p) return;
    var valid = Array.isArray(pinsArray) ? pinsArray : [];
    if (valid.length === 0) {
      p.mapa_x = '';
      p.mapa_y = '';
      p.copa_d_m = '';
      p.altura_m = '';
      p.rotacao_deg = '';
      return;
    }
    p.mapa_x = valid.map(function (pt) { return String(Math.round(Number(pt.x) * 10) / 10); }).join(';');
    p.mapa_y = valid.map(function (pt) { return String(Math.round(Number(pt.y) * 10) / 10); }).join(';');
    p.copa_d_m = serializeOptionalPinMetrics(valid, 'copaD');
    p.altura_m = serializeOptionalPinMetrics(valid, 'alturaM');
    p.rotacao_deg = serializeOptionalPinRotations(valid);

    var currentQty = parseNumericQuantity(p.quantidade);
    if (valid.length > currentQty) {
      p.quantidade = String(valid.length);
    } else if (updateQuantityOnChange && currentQty > 1 && valid.length >= 1) {
      p.quantidade = String(valid.length);
    }
  }

  /**
   * Set or clear drone-measured canopy diameter (copa_d_m) and/or height (altura_m) for a specific pin index.
   * Pass undefined for either metric to keep its existing value; pass null or '' or <=0 to clear it.
   */
  function setPlantPinCanopyMetrics(plant, pinIndex, copaDiameterMeters, heightMeters) {
    if (!plant) return null;
    var pins = parsePlantPins(plant);
    var idx = (typeof pinIndex === 'number' && pinIndex >= 0 && pinIndex < pins.length) ? pinIndex : 0;
    if (!pins[idx]) return null;
    if (copaDiameterMeters !== undefined) {
      pins[idx].copaD = parsePositiveMetricPart(copaDiameterMeters);
    }
    if (heightMeters !== undefined) {
      pins[idx].alturaM = parsePositiveMetricPart(heightMeters);
    }
    setPlantPins(plant, pins, false);
    return pins[idx];
  }

  function setPlantPinTransform(plant, pinIndex, xMeters, yMeters, rotDeg) {
    if (!plant) return null;
    var pins = parsePlantPins(plant);
    var idx = (typeof pinIndex === 'number' && pinIndex >= 0 && pinIndex < pins.length) ? pinIndex : 0;
    if (!pins[idx]) {
      if (Number.isFinite(Number(xMeters)) && Number.isFinite(Number(yMeters))) {
        pins.push({
          index: pins.length,
          x: Math.round(Number(xMeters) * 10) / 10,
          y: Math.round(Number(yMeters) * 10) / 10,
          copaD: null,
          alturaM: null,
          rotDeg: normalizeRotationDeg(rotDeg)
        });
        idx = pins.length - 1;
      } else {
        return null;
      }
    } else {
      if (Number.isFinite(Number(xMeters))) pins[idx].x = Math.round(Number(xMeters) * 10) / 10;
      if (Number.isFinite(Number(yMeters))) pins[idx].y = Math.round(Number(yMeters) * 10) / 10;
      if (rotDeg !== undefined && rotDeg !== null && Number.isFinite(Number(rotDeg))) {
        pins[idx].rotDeg = normalizeRotationDeg(rotDeg);
      }
    }
    setPlantPins(plant, pins, false);
    return pins[idx];
  }

  function setBiodiversityPinTransform(items, bioId, xMeters, yMeters, rotDeg) {
    var list = Array.isArray(items) ? items : [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === bioId) {
        if (Number.isFinite(Number(xMeters))) list[i].mapa_x = String(Math.round(Number(xMeters) * 10) / 10);
        if (Number.isFinite(Number(yMeters))) list[i].mapa_y = String(Math.round(Number(yMeters) * 10) / 10);
        if (rotDeg !== undefined && rotDeg !== null && Number.isFinite(Number(rotDeg))) {
          var norm = normalizeRotationDeg(rotDeg);
          list[i].rotacao_deg = norm ? String(norm) : '';
        }
        return list[i];
      }
    }
    return null;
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
   * Inverse of pinMetersToViewBoxFraction: convert normalized 2D SVG scroll-center fractions (0..1)
   * back into lot coordinates in meters (x, y) so 2D Satellite pan/zoom areas carry over to 3D Diorama & Walk.
   */
  function viewBoxFractionToPinMeters(ratioX, ratioY) {
    var vb = LOTE_GEOMETRY.viewBox;
    var rx = Math.max(0, Math.min(1, Number(ratioX) || 0));
    var ry = Math.max(0, Math.min(1, Number(ratioY) || 0));
    var cx = vb.minX + rx * vb.width;
    var cy = vb.minY + ry * vb.height;
    return {
      x: pxToMeters(cx),
      y: pxToMeters(cy),
      cx: Math.round(cx * 10) / 10,
      cy: Math.round(cy * 10) / 10
    };
  }

  /**
   * Extract a normalized explored-location focus target from any unified search item (plant, bio, or structure).
   */
  function resolveSearchItemFocusTarget(item, plantsList) {
    if (!item) {
      return { active: false, hasCoords: false };
    }
    var nx = Number(item.x);
    var ny = Number(item.y);
    if (!item.hasCoords || !Number.isFinite(nx) || !Number.isFinite(ny)) {
      if (item.kind === 'bio' && item.raw && item.raw.planta_id && Array.isArray(plantsList)) {
        for (var i = 0; i < plantsList.length; i++) {
          if (plantsList[i] && plantsList[i].id === item.raw.planta_id) {
            var cPins = parsePlantPins(plantsList[i]);
            if (cPins.length > 0) {
              return {
                active: true,
                hasCoords: true,
                x: Math.round(Number(cPins[0].x) * 10) / 10,
                y: Math.round(Number(cPins[0].y) * 10) / 10,
                kind: 'bio',
                id: item.id || '',
                label: item.title || item.id || '',
                pinIndex: 0
              };
            }
          }
        }
      }
      return { active: false, hasCoords: false };
    }
    return {
      active: true,
      hasCoords: true,
      x: Math.round(nx * 10) / 10,
      y: Math.round(ny * 10) / 10,
      kind: item.kind || 'area',
      id: item.id || '',
      label: item.title || item.id || '',
      pinIndex: 0
    };
  }

  /**
   * Compute closer-zoom & hover-halo camera parameters when alternating between Satellite 2D, Diorama 3D, and Walk 3D
   * so switching modes always remembers and frames the location currently being explored.
   */
  function computeModeSwitchFocusPlan(arg1, arg2, currentState) {
    var firstIsMode = typeof arg1 === 'string';
    var targetMode = firstIsMode ? arg1 : arg2;
    var exploredFocus = firstIsMode ? arg2 : arg1;
    var mode = (targetMode === 'diorama' || targetMode === 'walk') ? targetMode : 'satellite';
    if (!exploredFocus || !exploredFocus.active || !Number.isFinite(Number(exploredFocus.x)) || !Number.isFinite(Number(exploredFocus.y))) {
      return { shouldFocus: false, mode: mode };
    }
    var st = currentState || {};
    var fx = Math.round(Number(exploredFocus.x) * 10) / 10;
    var fy = Math.round(Number(exploredFocus.y) * 10) / 10;
    if (mode === 'satellite') {
      var minCloseZoom = st.isMobile ? 2.6 : 2.55;
      var curZ = Number(st.currentSatelliteZoom || st.currentZoomScale) || 1;
      var satZ = Math.round(Math.max(curZ, minCloseZoom) * 100) / 100;
      return {
        shouldFocus: true,
        mode: 'satellite',
        x: fx,
        y: fy,
        satelliteZoom: satZ,
        zoomScale: satZ,
        showHoverHalo: true,
        label: exploredFocus.label || ''
      };
    }
    if (mode === 'diorama') {
      var curHalfH = Number(st.currentIsoHalfH);
      var targetHalfH = (Number.isFinite(curHalfH) && curHalfH > 0) ? Math.min(curHalfH, 10.2) : 9.8;
      var halfH = Math.round(Math.max(6.5, targetHalfH) * 100) / 100;
      return {
        shouldFocus: true,
        mode: 'diorama',
        x: fx,
        y: fy,
        dioramaHalfH: halfH,
        orthoHalfH: halfH,
        showHoverHalo: true,
        label: exploredFocus.label || ''
      };
    }
    return {
      shouldFocus: true,
      mode: 'walk',
      x: fx,
      y: fy,
      standDistanceM: 2.8,
      showHoverHalo: true,
      label: exploredFocus.label || ''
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
   * Canonical AR plaque URI (`paraiso://plaque/<plantId>/<pinIndex>`) and deterministic
   * 6×6 binary fiducial matrix (`paraiso-tag-v1`), shared bit-for-bit with ParaisoCore (Swift).
   */
  function formatPlaqueARUri(plantId, pinIndex) {
    var cleanId = String(plantId || '').trim();
    var idx = Math.max(0, parseInt(pinIndex, 10) || 0);
    return 'paraiso://plaque/' + cleanId + '/' + idx;
  }

  function parsePlaqueARUri(uri) {
    var s = String(uri || '');
    var prefix = 'paraiso://plaque/';
    if (s.indexOf(prefix) !== 0) return null;
    var parts = s.slice(prefix.length).split('/');
    if (!parts[0]) return null;
    var pin = parts.length >= 2 ? (parseInt(parts[1], 10) || 0) : 0;
    return { plantId: parts[0], pinIndex: Math.max(0, pin) };
  }

  function computePlaqueFiducialMatrix(plantId, pinIndex) {
    var str = String(plantId || '');
    var bytes = [];
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code < 0x80) {
        bytes.push(code);
      } else if (code < 0x800) {
        bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
      } else {
        bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
      }
    }
    var hash = 2166136261 >>> 0;
    for (var b = 0; b < bytes.length; b++) {
      hash = (hash ^ bytes[b]) >>> 0;
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    var id20 = (hash & 0xFFFFF) >>> 0;
    var pin4 = Math.max(0, Math.min(15, parseInt(pinIndex, 10) || 0)) & 0xF;
    var checksum8 = (((hash >>> 20) ^ ((pin4 * 31) >>> 0)) & 0xFF) >>> 0;
    var code32 = (((id20 << 12) | (pin4 << 8) | checksum8) >>> 0);

    var grid = [];
    for (var r = 0; r < 6; r++) {
      var row = [];
      for (var c = 0; c < 6; c++) {
        var shift = 35 - (r * 6 + c);
        row.push(shift >= 32 ? false : (((code32 >>> shift) & 1) === 1));
      }
      grid.push(row);
    }
    grid[0][0] = true;
    grid[0][5] = true;
    grid[5][0] = true;
    grid[5][5] = false;
    return grid;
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

  // Shared search and 3D layer filters must agree for queries like "limao".
  function searchText(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  /**
   * Filter plants with SQL-like predicate logic
   */
  function filterPlants(plants, filters) {
    if (!Array.isArray(plants)) return [];
    if (!filters) return plants.slice();

    var q = searchText(filters.query);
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
        ].join(' ');
        if (!searchText(haystack).includes(q)) return false;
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
    canopies: false,
    fauna: true,
    insetos: true,
    flores: true,
    frutos: true,
    hortalicas: true,
    fungos: true,
    construcoes: false,
    marcenaria: false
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

    var q = searchText(filters.query);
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
        ].join(' ');
        if (!searchText(haystack).includes(q)) return false;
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
        'mapa_x', 'mapa_y', 'rotacao_deg', 'nome_popular', 'nome_cientifico', 'familia',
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
   * Unified search across Plants, Biodiversity/Photos, and Lot Structures/Ateliê for the single map search widget.
   * Returns an ordered array of normalized result descriptors:
   *   { kind: 'plant' | 'bio' | 'structure', id, title, subtitle, coordsLabel, x, y, thumbUrl, icon, color, raw }
   */
  function searchUnifiedLoteItems(plants, bioItems, structures, options) {
    var opts = options || {};
    var q = searchText(opts.query);
    var scope = String(opts.scope || 'all').trim(); // 'all' | 'plants' | 'structures' | 'correlated' | 'cat:<id>' | 'bio:<id>'
    var categoryId = opts.categoria_id || 'all';
    var bioGroup = opts.grupo_id || 'all';
    var correlatedOnly = Boolean(opts.correlatedOnly);
    var layerState = opts.layerState || null;
    var categoryMap = opts.categoryMap || {};

    if (scope.indexOf('cat:') === 0) {
      categoryId = scope.slice(4);
    } else if (scope.indexOf('bio:') === 0) {
      bioGroup = scope.slice(4);
    } else if (scope === 'correlated') {
      correlatedOnly = true;
    }

    var includePlants = (
      scope === 'all' ||
      scope === 'plants' ||
      scope.indexOf('cat:') === 0
    ) && bioGroup === 'all' && !correlatedOnly;

    var includeBio = (
      scope === 'all' ||
      scope === 'bio' ||
      scope === 'correlated' ||
      scope.indexOf('bio:') === 0
    ) && categoryId === 'all';

    var includeStructures = (
      scope === 'all' ||
      scope === 'structures'
    ) && categoryId === 'all' && bioGroup === 'all' && !correlatedOnly;

    var results = [];

    if (includeStructures) {
      var structList = Array.isArray(structures) ? structures : (LOTE_GEOMETRY.structures || []);
      for (var s = 0; s < structList.length; s++) {
        var st = structList[s];
        if (!st || !st.id) continue;
        if (q) {
          var sHay = [
            st.name,
            st.shortName,
            st.description,
            st.dimensionsMeters,
            st.id
          ].join(' ');
          if (!searchText(sHay).includes(q)) continue;
        }
        var sx = pxToMeters(st.labelX !== undefined ? st.labelX : (st.cx || 0));
        var sy = pxToMeters(st.labelY !== undefined ? st.labelY : (st.cy || 0));
        results.push({
          kind: 'structure',
          id: st.id,
          title: st.name || st.shortName || st.id,
          subtitle: 'Construção • ' + (st.dimensionsMeters || ('~' + (st.areaSqMeters || '') + ' m²')),
          coordsLabel: sx + ',' + sy + 'm',
          x: sx,
          y: sy,
          hasCoords: true,
          thumbUrl: '',
          icon: st.id === 'atelie' ? 'bi-hammer' : 'bi-house-gear-fill',
          color: st.color || '#38bdf8',
          raw: st
        });
      }
    }

    if (includePlants) {
      var matchedPlants = filterPlants(plants, {
        query: q,
        categoria_id: categoryId,
        plantio: opts.plantio || 'all',
        pinned: opts.pinned || 'all'
      });
      for (var i = 0; i < matchedPlants.length; i++) {
        var p = matchedPlants[i];
        var pins = parsePlantPins(p);
        var catObj = categoryMap[p.categoria_id] || {};
        results.push({
          kind: 'plant',
          id: p.id,
          title: p.nome_popular + (p.nota_variedade ? ' (' + p.nota_variedade + ')' : ''),
          subtitle: (p.nome_cientifico || '') + (p.plantio ? ' • ' + p.plantio : ''),
          coordsLabel: pins.length > 0
            ? (pins[0].x + ',' + pins[0].y + 'm' + (pins.length > 1 ? '×' + pins.length : ''))
            : 's/ pino',
          x: pins.length > 0 ? pins[0].x : null,
          y: pins.length > 0 ? pins[0].y : null,
          pinCount: pins.length,
          hasCoords: pins.length > 0,
          thumbUrl: '',
          icon: catObj.icone || 'bi-tree-fill',
          color: catObj.cor_hex || '#10b981',
          raw: p
        });
      }
    }

    if (includeBio) {
      // When the user explicitly types a search query or picks a specific bio group, search all matching bio records
      // even if an opt-in photo layer (like construcoes/marcenaria) is currently toggled off on the canvas!
      var effectiveLayerState = (q || bioGroup !== 'all' || correlatedOnly) ? null : layerState;
      var matchedBio = filterBiodiversity(bioItems, {
        query: q,
        grupo_id: bioGroup,
        correlatedOnly: correlatedOnly,
        layerState: effectiveLayerState
      });
      for (var b = 0; b < matchedBio.length; b++) {
        var bio = matchedBio[b];
        var gMeta = getBiodiversityGroupMeta(bio.grupo_id);
        var hasBioPin = hasValidCoords(bio);
        results.push({
          kind: 'bio',
          id: bio.id,
          title: bio.nome_popular || bio.id,
          subtitle: gMeta.shortLabel + ' • ' + (bio.estagio_qualificacao || bio.nome_cientifico || ''),
          coordsLabel: hasBioPin ? (bio.mapa_x + ',' + bio.mapa_y + 'm') : (bio.local_lote || ''),
          x: hasBioPin ? Number(bio.mapa_x) : null,
          y: hasBioPin ? Number(bio.mapa_y) : null,
          hasCoords: hasBioPin,
          thumbUrl: bio.thumb_url || '',
          icon: gMeta.icon || 'bi-camera-fill',
          color: gMeta.color || '#f59e0b',
          grupo_id: bio.grupo_id,
          raw: bio
        });
      }
    }

    return results;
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

  var DEFAULT_BASE_SNAPSHOT = {
    id: '2026-base',
    date: '2026-09-01',
    label: 'Foto Aérea Base (Pré-Drone)',
    shortLabel: 'Base Pré-Drone',
    src: '/images/lote-aereo.jpg?v=3',
    gsdCm: 5.0,
    source: 'Satélite / Aéreo Histórico',
    notes: 'Ortofoto base calibrada pelo Domo Ø 6,0m (10px/m, 2560×1360px)'
  };

  /**
   * Normalize aerial snapshot definitions from _data/lote_snapshots.json, guaranteeing
   * at least the baseline orthophoto and sorting chronologically (oldest -> newest).
   */
  function normalizeSnapshotsList(rawList) {
    var list = Array.isArray(rawList) ? rawList : [];
    var out = [];
    var seen = {};
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item || !item.id || !item.src) continue;
      var cleanId = String(item.id).trim();
      if (!cleanId || seen[cleanId]) continue;
      seen[cleanId] = true;
      out.push({
        id: cleanId,
        date: String(item.date || '').trim() || '2026-09-01',
        label: String(item.label || cleanId).trim(),
        shortLabel: String(item.shortLabel || item.label || cleanId).trim(),
        src: String(item.src).trim(),
        gsdCm: Number(item.gsdCm || item.gsd_cm) > 0 ? Math.round(Number(item.gsdCm || item.gsd_cm) * 100) / 100 : 5.0,
        source: String(item.source || 'DJI Mini 5 Pro • OpenDroneMap').trim(),
        notes: String(item.notes || '').trim()
      });
    }
    if (out.length === 0) {
      out.push(Object.assign({}, DEFAULT_BASE_SNAPSHOT));
    }
    out.sort(function (a, b) {
      return String(a.date).localeCompare(String(b.date));
    });
    return out;
  }

  /**
   * Compute SVG clip-rect geometry inside viewBox (-30, -30, 1280, 680) for the Before/After aerial split curtain.
   */
  function computeSnapshotCompareGeometry(splitPercent) {
    var num = Number(splitPercent);
    var pct = Number.isFinite(num) ? Math.max(0, Math.min(100, num)) : 50;
    var vb = LOTE_GEOMETRY.viewBox;
    var clipWidth = Math.round((vb.width * (pct / 100)) * 10) / 10;
    var dividerX = Math.round((vb.minX + clipWidth) * 10) / 10;
    return {
      percent: Math.round(pct * 10) / 10,
      x: vb.minX,
      y: vb.minY,
      width: clipWidth,
      height: vb.height,
      dividerX: dividerX
    };
  }

  /**
   * Parse an SVG polygon/polyline points string ("952.0,58.0 1014.0,62.0 ...") into [{x, y}, ...]
   */
  function parseSvgPointsString(pointsStr) {
    if (!pointsStr) return [];
    var tokens = String(pointsStr).trim().split(/\s+/);
    var pts = [];
    for (var i = 0; i < tokens.length; i++) {
      var pair = tokens[i].split(',');
      if (pair.length >= 2) {
        var x = Number(pair[0]);
        var y = Number(pair[1]);
        if (Number.isFinite(x) && Number.isFinite(y)) {
          pts.push({
            x: Math.round(x * 10) / 10,
            y: Math.round(y * 10) / 10
          });
        }
      }
    }
    return pts;
  }

  /**
   * Serialize [{x, y}, ...] back into a canonical SVG points attribute string ("952.0,58.0 ...")
   */
  function serializeSvgPointsList(pointsList) {
    if (!Array.isArray(pointsList) || pointsList.length === 0) return '';
    return pointsList.map(function (pt) {
      var rx = Math.round((Number(pt.x) || 0) * 10) / 10;
      var ry = Math.round((Number(pt.y) || 0) * 10) / 10;
      return rx.toFixed(1) + ',' + ry.toFixed(1);
    }).join(' ');
  }

  /**
   * Compute real-world meter metrics (area m², perimeter m, bounding width × length m, centroid m)
   * for any structure definition (circle or polygon) in LOTE_GEOMETRY.structures (10 px = 1.0 m).
   */
  function computeStructureMetricsMeters(structGeom) {
    if (!structGeom) return null;
    var scale = LOTE_GEOMETRY.scalePxPerMeter || 10.0;
    if (structGeom.type === 'circle' || (Number.isFinite(Number(structGeom.r)) && !structGeom.points)) {
      var rMeters = (Number(structGeom.r) || 0) / scale;
      var dMeters = Math.round(rMeters * 2 * 100) / 100;
      return {
        type: 'circle',
        diameterM: dMeters,
        widthM: dMeters,
        lengthM: dMeters,
        perimeterM: Math.round(2 * Math.PI * rMeters * 100) / 100,
        areaSqMeters: Math.round(Math.PI * rMeters * rMeters * 10) / 10,
        centerM: {
          x: pxToMeters(structGeom.cx || 0),
          y: pxToMeters(structGeom.cy || 0)
        }
      };
    }

    var pts = Array.isArray(structGeom.vertices)
      ? structGeom.vertices
      : parseSvgPointsString(structGeom.points || '');
    if (pts.length < 3) return null;

    var minX = Infinity;
    var maxX = -Infinity;
    var minY = Infinity;
    var maxY = -Infinity;
    var sumX = 0;
    var sumY = 0;
    var shoelace2 = 0;
    var perimPx = 0;

    for (var i = 0; i < pts.length; i++) {
      var cur = pts[i];
      var nxt = pts[(i + 1) % pts.length];
      if (cur.x < minX) minX = cur.x;
      if (cur.x > maxX) maxX = cur.x;
      if (cur.y < minY) minY = cur.y;
      if (cur.y > maxY) maxY = cur.y;
      sumX += cur.x;
      sumY += cur.y;
      shoelace2 += (cur.x * nxt.y) - (nxt.x * cur.y);
      perimPx += Math.hypot(nxt.x - cur.x, nxt.y - cur.y);
    }

    var areaPx2 = Math.abs(shoelace2) * 0.5;
    var areaM2 = areaPx2 / (scale * scale);
    return {
      type: 'polygon',
      vertexCount: pts.length,
      widthM: Math.round(((maxX - minX) / scale) * 100) / 100,
      lengthM: Math.round(((maxY - minY) / scale) * 100) / 100,
      perimeterM: Math.round((perimPx / scale) * 100) / 100,
      areaSqMeters: Math.round(areaM2 * 10) / 10,
      centerM: {
        x: pxToMeters(sumX / pts.length),
        y: pxToMeters(sumY / pts.length)
      }
    };
  }

  function growthYearOrDefault(value) {
    var year = Number(value);
    return Number.isInteger(year) && year >= 2020 && year <= 2045 ? year : 2026;
  }

  /**
   * Parse shareable map selection, filters, snapshot & base-view state from URL query string
   */
  function parseShareStateFromSearch(searchString) {
    var raw = String(searchString || '').replace(/^\?/, '');
    var params = new URLSearchParams(raw);
    var viewParam = (params.get('view') || '').trim().toLowerCase();
    var view = (viewParam === 'diorama' || viewParam === 'walk') ? viewParam : 'satellite';
    var snapList = sanitizeSlugList(params.get('snap') || '');
    var cmpList = sanitizeSlugList(params.get('cmp') || '');
    var rawSplit = params.get('split');
    var splitPct = (rawSplit !== null && rawSplit !== '' && Number.isFinite(Number(rawSplit)))
      ? Math.max(0, Math.min(100, Number(rawSplit)))
      : 50;
    return {
      plantIds: sanitizeSlugList(params.get('plants') || params.get('sel') || ''),
      bioIds: sanitizeSlugList(params.get('bio') || ''),
      growthYear: growthYearOrDefault(params.get('year')),
      view: view,
      query: (params.get('q') || '').trim(),
      categoria_id: (params.get('cat') || 'all').trim() || 'all',
      bioQuery: (params.get('bq') || '').trim(),
      bioGroup: (params.get('bgroup') || 'all').trim() || 'all',
      snapshotId: snapList[0] || '',
      compareSnapshotId: cmpList[0] || '',
      splitPercent: splitPct,
      canopies: params.get('canopies') === '1'
    };
  }

  /**
   * Serialize current map selection, filters, snapshot & base-view state into a compact URL query string (or '' when empty/default)
   */
  function serializeShareStateToSearch(state) {
    var st = state || {};
    var params = new URLSearchParams();
    var pIds = Array.isArray(st.plantIds) ? sanitizeSlugList(st.plantIds.join(',')) : [];
    var bIds = Array.isArray(st.bioIds) ? sanitizeSlugList(st.bioIds.join(',')) : [];

    if (pIds.length > 0) params.set('plants', pIds.join(','));
    if (bIds.length > 0) params.set('bio', bIds.join(','));
    if (st.view === 'diorama' || st.view === 'walk') params.set('view', st.view);
    var year = growthYearOrDefault(st.growthYear);
    if (year !== 2026) params.set('year', String(year));
    if (st.query && String(st.query).trim()) params.set('q', String(st.query).trim());
    if (st.categoria_id && st.categoria_id !== 'all') params.set('cat', String(st.categoria_id));
    if (st.bioQuery && String(st.bioQuery).trim()) params.set('bq', String(st.bioQuery).trim());
    if (st.bioGroup && st.bioGroup !== 'all') params.set('bgroup', String(st.bioGroup));
    if (st.canopies) params.set('canopies', '1');
    var snapSlug = sanitizeSlugList(st.snapshotId || '')[0] || '';
    var cmpSlug = sanitizeSlugList(st.compareSnapshotId || '')[0] || '';
    if (snapSlug && snapSlug !== DEFAULT_BASE_SNAPSHOT.id) params.set('snap', snapSlug);
    if (cmpSlug) {
      params.set('cmp', cmpSlug);
      var sp = Number(st.splitPercent);
      if (Number.isFinite(sp) && Math.round(sp) !== 50) {
        params.set('split', String(Math.max(0, Math.min(100, Math.round(sp)))));
      }
    }

    var str = params.toString();
    // Keep commas human-readable in shared URLs (?plants=bergamota-mimosa,lichia-bengal)
    return str ? ('?' + str.replace(/%2C/gi, ',')) : '';
  }

  return {
    STORAGE_KEY_PLANTS: STORAGE_KEY_PLANTS,
    STORAGE_KEY_BIODIVERSITY: STORAGE_KEY_BIODIVERSITY,
    STORAGE_KEY_STRUCTURES_CAL: STORAGE_KEY_STRUCTURES_CAL,
    STORAGE_KEY_STRUCTURES_3D: STORAGE_KEY_STRUCTURES_3D,
    normalizeRotationDeg: normalizeRotationDeg,
    setPlantPinTransform: setPlantPinTransform,
    setBiodiversityPinTransform: setBiodiversityPinTransform,
    DEFAULT_BASE_SNAPSHOT: DEFAULT_BASE_SNAPSHOT,
    PLANT_CSV_COLUMNS: PLANT_CSV_COLUMNS,
    BIODIVERSITY_CSV_COLUMNS: BIODIVERSITY_CSV_COLUMNS,
    UNIFIED_LOTE_CSV_COLUMNS: UNIFIED_LOTE_CSV_COLUMNS,
    FEW_RESULTS_BUMP_THRESHOLD: FEW_RESULTS_BUMP_THRESHOLD,
    shouldTriggerFewResultsBump: shouldTriggerFewResultsBump,
    normalizeSnapshotsList: normalizeSnapshotsList,
    computeSnapshotCompareGeometry: computeSnapshotCompareGeometry,
    parseSvgPointsString: parseSvgPointsString,
    serializeSvgPointsList: serializeSvgPointsList,
    computeStructureMetricsMeters: computeStructureMetricsMeters,
    parseShareStateFromSearch: parseShareStateFromSearch,
    serializeShareStateToSearch: serializeShareStateToSearch,
    splitUnifiedLoteRecords: splitUnifiedLoteRecords,
    combineUnifiedLoteRecords: combineUnifiedLoteRecords,
    searchUnifiedLoteItems: searchUnifiedLoteItems,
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
    setPlantPinCanopyMetrics: setPlantPinCanopyMetrics,
    removePlantOrPinInTrash: removePlantOrPinInTrash,
    hasValidCoords: hasValidCoords,
    pinMetersToViewBoxFraction: pinMetersToViewBoxFraction,
    viewBoxFractionToPinMeters: viewBoxFractionToPinMeters,
    resolveSearchItemFocusTarget: resolveSearchItemFocusTarget,
    computeModeSwitchFocusPlan: computeModeSwitchFocusPlan,
    computeElementLabelTransform: computeElementLabelTransform,
    computePinLabelPlacements: computePinLabelPlacements,
    parseCSV: parseCSV,
    toCSV: toCSV,
    parseNumericQuantity: parseNumericQuantity,
    plantingSortValue: plantingSortValue,
    formatPlaqueLines: formatPlaqueLines,
    MASTER_AR_ANCHORS: MASTER_AR_ANCHORS,
    formatPlaqueARUri: formatPlaqueARUri,
    parsePlaqueARUri: parsePlaqueARUri,
    computePlaqueFiducialMatrix: computePlaqueFiducialMatrix,
    computeLoteStats: computeLoteStats,
    filterPlants: filterPlants
  };
});
