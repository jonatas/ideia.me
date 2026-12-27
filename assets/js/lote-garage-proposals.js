/* Paraíso 2027 Garage Arch Renewal Proposals & Construction Events.
 * Pure, dependency-free, UMD-compatible module shared by lote.html,
 * lote-3d-diorama.js, lote-game.js, and Node.js unit tests.
 *
 * Calibrated against the 3 real inspiration photos provided by the owner +
 * the owner's Ateliê Dome-Builder Quad Dome geodesic concept:
 *   A (box-arch-tunnel):     Smooth curved box-section arches + tubular pass-through purlins + festoon lights
 *   B (fan-rib-arches):      White tubular portal arches + radial fanning timber slats ("palm-rib" canopy)
 *   C (crisscross-arches):   Diagonal intersecting X-vault arches (Brisbane Grand Arbour style)
 *   D (quad-dome-geodesic):  4-leg freestanding Quad Dome (threaded-end pipes, open angled ramp & house arches, NO ramp cover)
 *
 * NOTE: All structural capacities, member sizes, and foundation details are
 * preliminary conceptual estimates derived from calibrated LiDAR garage bay
 * dimensions (X=101.55..109.06, ~80.6 m² overhead). Always engage a licensed
 * structural engineer (CREA-SC) for soil SPT, wall thickness check, wind load
 * (NBR 6123), and ART-signed execution drawings prior to construction.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LoteGarageProposals = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DEFAULT_PROPOSAL_ID = 'box-arch-tunnel';
  var EVENT_YEAR = 2027;

  var GARAGE_GEOMETRY = {
    archCount: 4,
    bayCount: 3,
    northStart: { x: 101.79, z: 33.23 },
    northEnd: { x: 109.06, z: 37.50 },
    southWallStartX: 101.55,
    southWallEndX: 108.75,
    spanWestM: 11.42,
    spanMidM: 10.18,
    spanEastM: 8.93,
    northWidthM: 8.43,
    southWidthM: 7.41,
    areaM2: 80.6,
    clearHeightM: 2.95,
    eavesElevationM: 8.90,
    wallElevationMinM: 5.93,
    wallElevationMaxM: 6.03,
    wallCrestElevationM: 8.86
  };

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  /**
   * Computes horizontal catenary pull (kgf) exerted on anchor posts/wall
   * when carrying a distributed load via tensioned cables: H = (W * L) / (8 * f).
   */
  function computeCableThrustKgf(totalLoadKg, spanM, sagM) {
    var load = Math.max(0, Number(totalLoadKg) || 0);
    var span = Math.max(0.5, Number(spanM) || GARAGE_GEOMETRY.spanMidM);
    var sag = Math.max(0.05, Number(sagM) || 0.25);
    return Math.round((load * span) / (8 * sag));
  }

  /**
   * Computes horizontal outward thrust (kgf) of a 3-hinged/segmental parabolic arch
   * if NOT restrained by a horizontal tie-rod (tirante): H = (W * L) / (8 * rise).
   */
  function computeArchUnrestrainedThrustKgf(totalLoadKg, spanM, riseM) {
    var load = Math.max(0, Number(totalLoadKg) || 0);
    var span = Math.max(0.5, Number(spanM) || GARAGE_GEOMETRY.spanMidM);
    var rise = Math.max(0.25, Number(riseM) || 1.35);
    return Math.round((load * span) / (8 * rise));
  }

  /**
   * Parabolic arch 3D point interpolation along parameter u in [0, 1].
   */
  function computeArchCurvePoint(u, startPt, endPt, apexRiseM) {
    var t = Math.max(0, Math.min(1, Number(u) || 0));
    var rise = Math.max(0, Number(apexRiseM) || 1.35);
    var archLift = 4 * t * (1 - t) * rise;
    return [
      lerp(startPt[0], endPt[0], t),
      lerp(startPt[1], endPt[1], t) + archLift,
      lerp(startPt[2], endPt[2], t)
    ];
  }

  /**
   * Estimates total hanging load on the garage trellis for a given year (2023..2035),
   * combining woody vine + wet foliage mass (rain saturation adds ~40%) and
   * watered hanging flower baskets.
   */
  function computeJasmineLoadByYear(year) {
    var yr = Math.round(Number(year) || 2026);
    if (yr < 2023) {
      return {
        year: yr,
        basketCount: 0,
        vineDryKg: 0,
        vineWetKg: 0,
        basketsKg: 0,
        windEquivalentKg: 0,
        totalDryKg: 0,
        totalWetKg: 0,
        designPeakKg: 0
      };
    }
    var age = Math.min(14, yr - 2023);
    var vineDryKg = Math.round(28 + 390 / (1 + Math.exp(-0.58 * (age - 3.6))));
    var vineWetKg = Math.round(vineDryKg * 1.40);
    var basketCount = yr <= 2024 ? 6 : (yr <= 2026 ? 9 : Math.min(16, 10 + Math.floor((age - 3) * 0.8)));
    var basketsKg = Math.round(basketCount * 14);
    var windEquivalentKg = Math.round(35 + Math.min(145, age * 14));
    var totalDryKg = vineDryKg + Math.round(basketCount * 10);
    var totalWetKg = vineWetKg + basketsKg;
    var designPeakKg = totalWetKg + windEquivalentKg;

    return {
      year: yr,
      basketCount: basketCount,
      vineDryKg: vineDryKg,
      vineWetKg: vineWetKg,
      basketsKg: basketsKg,
      windEquivalentKg: windEquivalentKg,
      totalDryKg: totalDryKg,
      totalWetKg: totalWetKg,
      designPeakKg: designPeakKg
    };
  }

  var EXISTING_SYSTEM = {
    id: 'legacy-wood-cables',
    periodLabel: '2023–2026',
    name: {
      pt: 'Sistema Atual — Postes de Madeira + Cabos de Aço',
      en: 'Current System — Timber Posts + Steel Cables'
    },
    shortName: { pt: 'Atual (2023–2026)', en: 'Current (2023–2026)' },
    safeLoadMinKg: 180,
    safeLoadMaxKg: 250,
    safeLoadAvgKg: 215,
    safeLoadPerM2Kg: 2.7,
    lifespanYears: { min: 4, max: 6, label: '4–6 anos (em fadiga)' },
    cableSagM: 0.14,
    cableThrustAt360Kgf: computeCableThrustKgf(360, GARAGE_GEOMETRY.spanMidM, 0.14),
    diagnosis: {
      pt: 'Com vão médio de 10,2 m (até 11,4 m no lado oeste), cabos quase esticados (flecha de ~14 cm) multiplicam o peso em mais de 9× como puxão horizontal! Em 2026, ~360–390 kg de jasmim úmido + vasos geram > 3.200 kgf de tração acumulada nos apoios, somado ao apodrecimento/fissura da madeira exposta sobre o muro.',
      en: 'Across an average 10.2 m span (up to 11.4 m on the west bay), shallow cables (~14 cm sag) amplify vertical weight by >9× into horizontal pull! By 2026, ~360–390 kg of wet jasmine + baskets generates >3,200 kgf cumulative pull on posts, compounded by moisture splitting the timber atop the wall.'
    }
  };

  var GARAGE_PROPOSALS = [
    {
      id: 'box-arch-tunnel',
      code: 'A',
      accentHex: '#38bdf8',
      recommended: true,
      referenceUrl: 'https://i.pinimg.com/736x/73/73/37/737337864a50045be82667cacbab19f1.jpg',
      referenceLabel: 'Ref. 1 · Túnel de arcos lisos c/ tubos & luzes',
      name: {
        pt: 'Túnel de Arcos em Perfil Caixa + Tubos & Varal de Luzes',
        en: 'Smooth Box-Section Arch Tunnel + Pipe Purlins & Festoon Lights'
      },
      shortName: { pt: 'A · Túnel Caixa', en: 'A · Box Tunnel' },
      shortLabel: 'Túnel',
      tagline: {
        pt: 'Inspiração 1: arcos largos e lisos em aço cinza-sálvia/branco com tubos passantes, varal de luzes quentes e jasmim subindo pelas laterais.',
        en: 'Inspiration 1: sleek curved sage-white box-section steel arches with round pass-through purlins, warm festoon bulbs, and full side greenery.'
      },
      archRiseM: 1.52,
      safeLoadMinKg: 1600,
      safeLoadMaxKg: 2100,
      safeLoadAvgKg: 1850,
      safeLoadPerM2Kg: 23.0,
      perArchSafeKg: 462,
      maxHangingBaskets: 20,
      selfWeightKg: 580,
      lifespanYears: { min: 35, max: 50, label: '35–50 anos' },
      costTier: '$$',
      costEstimateBrl: 'R$ 18.000 – R$ 27.000 (conceitual SC)',
      buildDays: '6–8 dias montagem + 14 dias cura viga cinta',
      maintenanceLevel: { pt: 'Baixa (retoque de pintura a cada 10 anos)', en: 'Low (paint touch-up every 10 yrs)' },
      wallInterface: {
        pt: 'Viga cinta contínua em concreto armado (20×25 cm) chumbada no topo do muro de basalto + sapatas metálicas parafusadas; tirante discreto Ø 16 mm (ou pórtico engastado) elimina o empuxo lateral no muro!',
        en: 'Continuous 20×25 cm RC collar beam anchored atop the basalt wall crest + bolted baseplates; discreet Ø 16 mm tie-rod (or fixed moment base) cancels outward thrust on the stone wall!'
      },
      unrestrainedThrustAt800Kgf: computeArchUnrestrainedThrustKgf(800, GARAGE_GEOMETRY.spanMidM, 1.52),
      fixesLegacyProblem: {
        pt: 'Troca cabos tensos e postes de madeira por 4 arcos rígidos em perfil caixa calandrado (300×120 mm, chapa dobrada/soldada ou tubo retangular). Os tubos redondos passantes travam os arcos contra flambagem lateral e criam um túnel verde perfeito para o jasmim e luzes noturnas.',
        en: 'Replaces tense cables and cracking wood posts with 4 rigid curved box-section steel arches (300×120 mm). Round pipe purlins lock the arches laterally while supporting climbing jasmine and warm festoon lighting.'
      },
      loadPath: {
        pt: 'Jasmim, vasos e varal de luzes → 7 tubos redondos passantes (Ø 48 mm) → 4 arcos em perfil caixa cinza-sálvia (compressão + flexão) → Tirante Ø 16 mm → Chapa base + chumbadores químicos → Norte: 4 sapatas no nível da garagem; Sul: viga cinta no muro de basalto.',
        en: 'Jasmine, baskets & lights → 7 pass-through round pipes (Ø 48 mm) → 4 sage-white box arches → Ø 16 mm tie-rod → Baseplates & chemical anchors → North: 4 isolated footings; South: RC collar beam atop basalt wall.'
      },
      materials: [
        { item: '4 arcos em perfil caixa calandrado (seção 120×300 mm, chapa 4,8 mm / RHS)', qty: '4 conj. (~580 kg)', spec: 'Aço A36/A572 galvanizado a fogo + pintura PU cinza-sálvia/branco' },
        { item: '7 tubos redondos longitudinais passantes (espelhando a Ref. 1)', qty: '~56 m lineares', spec: 'Tubo aço galvanizado Ø 48 mm × 2,65 mm c/ anéis/flanges vedados' },
        { item: 'Tirantes horizontais c/ esticador (anula abertura lateral)', qty: '4 unid. (~40 m)', spec: 'Barra redonda lisa SAE 1020 Ø 16 mm ou cabo inox 12 mm' },
        { item: 'Varal de luzes externas IP65 (fiação embutida nos arcos!)', qty: '4 linhas (~30 m)', spec: 'Lâmpadas LED bulbo âmbar 2200K, cabo emborrachado 12V/220V DR' },
        { item: 'Viga cinta sobre o muro de basalto + 4 sapatas norte', qty: '~0,65 m³ concreto', spec: 'fck ≥ 25 MPa, 20×25 cm, arranques epóxi c/ 60 cm + chumbadores M16' },
        { item: 'Telinha guia lateral/superior p/ trepadeira', qty: '~80 m²', spec: 'Cabo inox Ø 3 mm frouxo entre tubos (zero pré-tensão agressiva)' }
      ],
      steps: [
        { step: 1, title: 'Medição Real & Desvio do Hidrômetro', detail: 'Conferir espessura do muro de basalto, drenos existentes e locar os 4 eixos evitando a caixa do hidrômetro (X=104,6) e a torneira azul (X=108,8).' },
        { step: 2, title: 'Fundações Norte + Viga Cinta no Muro', detail: 'Executar 4 estacas/sapatas norte (base elevada +10 cm acima do piso) e concretar a viga cinta 20×25 cm com arranques em resina epóxi no topo do muro de basalto (cura 14–21 dias).' },
        { step: 3, title: 'Fabricação & Galvanização dos Arcos Caixa', detail: 'Calandrar os 4 arcos (vãos 8,93 / 9,76 / 10,59 / 11,42 m) em 2 meias-luas flangeadas no topo, já com furos/colares soldadas para passagem dos 7 tubos redondos.' },
        { step: 4, title: 'Içamento, Tubos Passantes & Tirantes', detail: 'Erguer os arcos, parafusar bases, passar imediatamente os 7 tubos Ø 48 mm (travamento imediato!) e tensionar levemente os tirantes Ø 16 mm para zerar empuxo lateral.' },
        { step: 5, title: 'Varal de Luzes IP65 & Condução do Jasmim', detail: 'Passar circuito protegido por DR nos arcos para os 4 varais de lâmpadas âmbar e conduzir os ramos de jasmim pelas laterais curvas até fechar o túnel verde.' }
      ],
      maintenance: [
        { period: 'Anual', task: 'Poda leve nas laterais e checagem da vedação IP65 dos bocais e do DR do varal de luzes.' },
        { period: 'A cada 3–5 anos', task: 'Inspecionar anéis de passagem dos tubos, porcas dos tirantes e drenagem das chapas base.' },
        { period: 'A cada 10 anos', task: 'Lavagem suave e retoque pontual de primer epóxi + esmalte PU cinza-sálvia.' }
      ],
      pros: [
        'Fiel à Ref. 1: visual arquitetônico limpo, moderno, leve e atemporal — ainda mais bonito à noite c/ o varal de luzes.',
        'Excelente folga estrutural (~1,85 t seguras; apenas 53% de uso no pico de 2035!).',
        'Fácil limpeza e drenagem: perfis fechados sem cantos onde folhas acumulam umidade.'
      ],
      cons: [
        'Requer calandragem de perfil caixa em serralheria industrial (mais especializado que tubo fino).',
        'Os furos dos tubos passantes precisam ser bem vedados para não acumular água interna.'
      ],
      refStandards: ['ABNT NBR 8800 (Aço)', 'ABNT NBR 6118 (Viga cinta)', 'ABNT NBR 5410 (Iluminação externa)']
    },
    {
      id: 'fan-rib-arches',
      code: 'B',
      accentHex: '#f59e0b',
      recommended: false,
      referenceUrl: 'https://i.pinimg.com/736x/cf/3f/82/cf3f824d340718606a558aeee9567230.jpg',
      referenceLabel: 'Ref. 2 · Arcos brancos + leque radial de ripas',
      name: {
        pt: 'Arcos Tubulares Brancos + Leque Radial de Ripas (Palm-Rib)',
        en: 'White Tubular Arches + Radial Timber Fan Canopy'
      },
      shortName: { pt: 'B · Leque Radial', en: 'B · Radial Fan' },
      shortLabel: 'Leque',
      tagline: {
        pt: 'Inspiração 2: arcos tubulares brancos esbeltos com pilares revestidos de verde e leques radiais de ripas escuras criando sombra em formato de palmeira.',
        en: 'Inspiration 2: slender white tubular steel arches springing from vine-wrapped collars with dramatic dark-timber radial fan louvers.'
      },
      archRiseM: 1.38,
      safeLoadMinKg: 1050,
      safeLoadMaxKg: 1350,
      safeLoadAvgKg: 1200,
      safeLoadPerM2Kg: 14.9,
      perArchSafeKg: 300,
      maxHangingBaskets: 14,
      selfWeightKg: 680,
      lifespanYears: { min: 22, max: 32, label: '22–32 anos' },
      costTier: '$$',
      costEstimateBrl: 'R$ 17.000 – R$ 26.000 (ripas madeira / alumínio)',
      buildDays: '10–14 dias (gabarito do leque no Ateliê + montagem)',
      maintenanceLevel: { pt: 'Média (stain UV nas ripas a cada 2–3 anos)', en: 'Medium (UV stain every 2–3 yrs)' },
      wallInterface: {
        pt: 'Coxins / viga cinta nivelada sobre o muro de basalto recebendo os colares metálicos brancos das colunas (madeira dos leques fica 3 m acima da pedra — zero apodrecimento por umidade do muro!).',
        en: 'Concrete pads / collar beam atop the basalt wall carrying white steel saddles — timber fan slats sit 3 m aloft, completely isolated from ground and wall moisture!'
      },
      unrestrainedThrustAt800Kgf: computeArchUnrestrainedThrustKgf(800, GARAGE_GEOMETRY.spanMidM, 1.38),
      fixesLegacyProblem: {
        pt: 'Une aço branco tubular (zero madeira apodrecendo nos pés!) com o toque quente das ripas de madeira no alto — que podem até ser usinadas no Ateliê. Substitui cabos tensos por arcos rígidos + leques radiais que já sombreiam o carro mesmo antes do jasmim fechar.',
        en: 'Pairs white steel arches (no rotting wood bases!) with warm overhead timber fan louvers — craftable right in the Ateliê. Provides instant architectural dappled shade even while jasmine grows.'
      },
      loadPath: {
        pt: 'Jasmim e vasos → Leques radiais de ripas (madeira tratada 4×14 cm ou alumínio ripado) → Suporte em estrela/cone no topo de cada pilar + arcos tubulares brancos (Ø 114 mm) → Tirante inox Ø 10 mm → Colares metálicos elevados → Pilares norte + cinta sobre o muro.',
        en: 'Vines & pots → Radial fan slats (4×14 cm treated timber or aluminum) → Star bracket hub atop each pier + white Ø 114 mm tubular arches → Ø 10 mm stainless tie-wire → Steel base collars → North piers + wall collar beam.'
      },
      materials: [
        { item: '4 arcos tubulares brancos calandrados (aço Ø 114 mm × 4,0 mm)', qty: '4 conj. (~320 kg)', spec: 'Galvanizado a fogo + pintura eletrostática branca acetinada' },
        { item: '8 conjuntos de leque radial (11 ripas/lado = 88 ripas!)', qty: '~240 m lineares', spec: 'Garapeira/itaúba/eucalipto 4×14 cm (ou alumínio efeito madeira leve!)' },
        { item: '8 colares cilíndricos de base c/ chapa de apoio (Ref. 2)', qty: '8 unid.', spec: 'Tubo/chapa aço verde-escuro/grafite isolando as trepadeiras do eixo' },
        { item: 'Tirantes discretos em cabo de aço inox AISI 316', qty: '4 conj. (~40 m)', spec: 'Ø 10 mm c/ esticador forjado e sapatilha' },
        { item: 'Stain penetrante UV / selador de topo nas ripas', qty: '20 L', spec: 'Se optar por alumínio ripado, elimina esta etapa e dobra a vida útil!' },
        { item: '4 estacas/sapatas norte + viga cinta no muro de basalto', qty: '~0,60 m³ concreto', spec: 'fck ≥ 25 MPa + atenção extra ao arrancamento por vento (NBR 6123)' }
      ],
      steps: [
        { step: 1, title: 'Cálculo de Vento nas Ripas (Atenção Extra!)', detail: 'Como as 88 ripas formam uma “vela” parcial acima do carro, o engenheiro deve verificar o esforço de arrancamento por vento (NBR 6123) nas sapatas e parafusos de topo.' },
        { step: 2, title: 'Sapatas Norte + Cinta no Muro de Basalto', detail: 'Executar 4 sapatas norte profundas e viga cinta no topo do muro; posicionar chumbadores com gabarito exato evitando o hidrômetro (X=104,6).' },
        { step: 3, title: 'Colares & Arcos Tubulares Brancos', detail: 'Instalar os 8 pilares tubulares com colar envolvente na base, erguer os 4 arcos brancos calandrados e fixar imediatamente os tirantes inox Ø 10 mm.' },
        { step: 4, title: 'Gabarito & Fixação dos Leques Radiais no Ateliê', detail: 'Cortar e furar as ripas em ângulo radial uniforme no Ateliê (3 camadas de stain antes de subir!), parafusar em leque no eixo de cada pilar e travar na face do arco branco.' },
        { step: 5, title: 'Guiar o Jasmim nos Colares e Bordas', detail: 'Conduzir trepadeiras ao redor dos colares verticais (efeito pilar vivo da Ref. 2!) e fazer poda anual para não somar peso excessivo junto com o peso próprio dos leques.' }
      ],
      maintenance: [
        { period: 'Anual', task: 'Poda de alívio do jasmim sobre as ripas para manter a carga leve (~82% de uso no pico de 2035 sem poda!) e limpeza de folhas.' },
        { period: 'A cada 2–3 anos', task: 'Reaplicação de stain UV nas ripas de madeira (dispensável se usar alumínio amadeirado!).' },
        { period: 'A cada 5 anos', task: 'Conferir aperto dos parafusos passantes dos leques radiais e tensão dos tirantes inox.' }
      ],
      pros: [
        'Fiel à Ref. 2: visual escultórico único com jogo de luz e sombra em leque radial desde o dia 1!',
        'Nenhuma madeira encosta em solo ou muro úmido — elimina a falha dos postes de 2023–2026.',
        'Excelente projeto de fabricação híbrida com o Ateliê (serralheria nos arcos + marcenaria nos leques).'
      ],
      cons: [
        'Peso próprio dos leques + maior área de vento reduzem a folga livre (~1,2 t úteis; pede poda anual em 2035).',
        'Madeira no alto exige manutenção de stain a cada 2–3 anos (alternativa: alumínio ripado).'
      ],
      refStandards: ['ABNT NBR 8800 (Arcos aço)', 'ABNT NBR 7190 (Ripas madeira)', 'ABNT NBR 6123 (Vento crítico)']
    },
    {
      id: 'crisscross-arches',
      code: 'C',
      accentHex: '#e879f9',
      recommended: false,
      referenceUrl: 'https://mx.pinterest.com/pin/791015122056654914/',
      referenceLabel: 'Ref. 3 · Arcos ogivais entrelaçados em X (estilo Brisbane)',
      name: {
        pt: 'Arcos Ogivais Entrelaçados em X (Estilo Grand Arbour)',
        en: 'Intersecting Diagonal Vault Arches (Brisbane Grand Arbour Style)'
      },
      shortName: { pt: 'C · Ogiva em X', en: 'C · Crisscross X' },
      shortLabel: 'Ogiva X',
      tagline: {
        pt: 'Inspiração 3: costelas largas e curvas em pares diagonais que se cruzam formando uma abóbada em X super rígida — perfeita para jasmim e primavera/bougainvillea.',
        en: 'Inspiration 3: wide curved flat ribs springing diagonally in opposing pairs to form a self-bracing X-vault ideal for jasmine and bougainvillea.'
      },
      archRiseM: 1.72,
      safeLoadMinKg: 2900,
      safeLoadMaxKg: 4100,
      safeLoadAvgKg: 3500,
      safeLoadPerM2Kg: 43.4,
      perArchSafeKg: 875,
      maxHangingBaskets: 30,
      selfWeightKg: 1850,
      lifespanYears: { min: 55, max: 80, label: '55–80+ anos' },
      costTier: '$$$',
      costEstimateBrl: 'R$ 34.000 – R$ 55.000 (conceitual SC)',
      buildDays: '18–28 dias (fundações independentes + montagem c/ munck)',
      maintenanceLevel: { pt: 'Mínima (inspeção visual a cada 5 anos)', en: 'Minimal (visual check every 5 yrs)' },
      wallInterface: {
        pt: 'Pilares sul descem em fundações INDEPENDENTES atrás/junto da face interna do muro de basalto! Assim o muro antigo NÃO absorve o peso monumental nem o empuxo das abóbadas em X.',
        en: 'South piers bear on INDEPENDENT footings directly behind the basalt retaining wall so the existing stone wall does NOT carry the heavy vault dead load or diagonal thrust.'
      },
      unrestrainedThrustAt800Kgf: computeArchUnrestrainedThrustKgf(800, GARAGE_GEOMETRY.spanMidM, 1.72),
      fixesLegacyProblem: {
        pt: 'Elimina cabos de alta tensão para sempre através de casca espacial triangulada em X! Cada costela curva trava lateralmente a costela oposta no cruzamento central, multiplicando a rigidez contra peso e vento e criando suporte eterno para trepadeiras lenhosas pesadas (jasmim + bougainvillea).',
        en: 'Eliminates high-tension cables forever via a triangulated X-vault! Each diagonal curved rib locks into its opposing partner at the crown, multiplying buckling resistance for heavy woody climbers like jasmine and bougainvillea.'
      },
      loadPath: {
        pt: 'Jasmim, bougainvillea e vasos → Pinos/barras inox entre os nós em X → Costelas diagonais largas curvadas (aço pesado 140×360 mm ou concreto pré-moldado) → Cruzamento travado em diafragma → 4 pilares norte + 4 pilares sul independentes → Sapatas/estacas profundas no solo.',
        en: 'Jasmine, bougainvillea & pots → Stainless pins across X-cells → Wide diagonal curved ribs (heavy steel 140×360 mm or precast concrete) → Locked crossing apex → 4 north + 4 independent south piers → Deep isolated footings.'
      },
      materials: [
        { item: '8 costelas curvas diagonais (4 pares em X, seção 140×360 mm)', qty: '8 arcos (~1.850 kg aço ou ~6 m³ conc.)', spec: 'Aço estrutural galvanizado grafite/chumbo OU concreto pré-moldado fck ≥ 30 MPa' },
        { item: 'Nós de cruzamento aparafusados/flangeados (apex & X-joints)', qty: '6 conj. principais', spec: 'Chapas de emenda 12,5 mm + parafusos estruturais ASTM A325 inox/galv.' },
        { item: '8 sapatas/estacas independentes (4 norte + 4 sul atrás do muro)', qty: '8 fundações', spec: 'Fundação profunda independente p/ não carregar o muro de pedra existente' },
        { item: 'Barras/hastes inox transversais (guia da trepadeira nas abóbadas)', qty: '~90 m', spec: 'Tubos/barras inox Ø 12 mm sem pré-tensão agressiva' },
        { item: 'Revestimento protetor de altíssima durabilidade', qty: 'Sistema completo', spec: 'Galvanização a fogo duplex + PU grafite acetinado (ou concreto aparente hidrofugado)' },
        { item: 'Mudas consorciadas p/ efeito da Ref. 3 (jasmim + primavera)', qty: 'Opcional 2–4 mudas', spec: 'Bougainvillea magenta contrastando c/ o branco perfumado do jasmim!' }
      ],
      steps: [
        { step: 1, title: 'Sondagem, Cálculo Espacial 3D & ART', detail: 'Como a geometria em X é assimétrica (trapézio 11,42 → 8,93 m), exige modelagem 3D em elementos finitos (SAP2000/TQS) por engenheiro (CREA-SC) + sondagem do solo.' },
        { step: 2, title: '8 Fundações Independentes (Preservando o Muro)', detail: 'Executar 4 estacas/sapatas norte na borda do calçamento e 4 estacas sul atrás do muro de basalto (cota ~8,85 m), desviando do hidrômetro (X=104,6) e torneira (X=108,8).' },
        { step: 3, title: 'Calandragem / Pré-Moldagem das 8 Costelas', detail: 'Cada par forma um X contínuo com encaixe de meia-esquadria reforçado ou chapa de nó central — gabarito exato numerado em fábrica (1 a 8).' },
        { step: 4, title: 'Montagem Cruzada com Caminhão Munck', detail: 'Içar aos pares com travamento provisório até fechar os 3 diamantes centrais; parafusar os nós A325 com torque controlado (a rigidez em X fecha imediatamente!).' },
        { step: 5, title: 'Barras Inox & Cultivo Misto (Jasmim + Primavera)', detail: 'Instalar guias inox nos vãos losangulares e conduzir os ramos lenhosos do jasmim junto com bougainvillea magenta para reproduzir o túnel florido da Ref. 3.' }
      ],
      maintenance: [
        { period: 'A cada 2 anos', task: 'Poda estética para liberar o desenho escultural dos arcos em X e manter iluminação diurna.' },
        { period: 'A cada 5 anos', task: 'Inspeção visual dos parafusos nos cruzamentos X, drenagem das bases e hidrofugante/pintura.' },
        { period: 'Longo prazo (20+ anos)', task: 'Estrutura praticamente perpétua — aceita até cobertura translúcida modular no futuro.' }
      ],
      pros: [
        'Fiel à Ref. 3 (Grand Arbour): impacto arquitetônico extraordinário e o mais icônico do lote!',
        'Altíssima rigidez espacial e capacidade (~3,5 t seguras — mais de 16× o sistema atual!).',
        'Suporta facilmente plantas lenhosas muito pesadas (jasmim adulto + primavera + maracujá) por décadas.'
      ],
      cons: [
        'Investimento inicial e complexidade geométrica maiores (corte/calandragem de 8 arcos distintos no trapézio).',
        'Exige fundações independentes atrás do muro de basalto e caminhão munck na montagem.'
      ],
      refStandards: ['ABNT NBR 8800 (Aço 3D)', 'ABNT NBR 6118 (Concreto)', 'ABNT NBR 6122 (Fundações)']
    },
    {
      id: 'quad-dome-geodesic',
      code: 'D',
      accentHex: '#34d399',
      recommended: false,
      referenceUrl: 'https://i.pinimg.com/1200x/aa/56/01/aa56012ab4835ee59f43de45f513b993.jpg',
      referenceLabel: 'Ref. 4 · Quad Dome rotacionado em colunas na altura do muro',
      name: {
        pt: 'Quad Dome 4 Pés Suspenso (Rotacionado · Colunas na Altura do Muro · Tubos Rosqueáveis)',
        en: 'Suspended 4-Leg Quad Dome (Rotated · Wall-Height Concrete Columns · Threaded-End Pipes)'
      },
      shortName: { pt: 'D · Quad Dome', en: 'D · Quad Dome' },
      shortLabel: 'Quad Dome',
      tagline: {
        pt: 'Inspiração 4 rotacionada (-29°): um pé nasce na ilha ao lado das escadas e toda a casca (7,55×7,55 m) fica suspensa em 4 colunas de cimento niveladas na altura do muro (~8,88 m), abrindo arcos livres pro lado da casa e para descer de carro!',
        en: 'Inspiration 4 rotated (-29°): one corner column rises from the island beside the stairs and all 4 feet sit leveled at retaining wall height (~8.88 m) on concrete columns, framing wide open arches toward the house and down the car ramp!'
      },
      rotatedLayout: {
        centerX: 102.55,
        centerZ: 39.49,
        halfSideM: 3.775,
        sideM: 7.55,
        yawDeg: -29.0,
        wallLevelY: 8.88,
        feet: [
          { id: 'island-stairs', labelPt: 'Ilha ao lado das escadas', x: 97.42, z: 38.02 },
          { id: 'north-curb', labelPt: 'Borda norte do jardim/pátio', x: 104.02, z: 34.36 },
          { id: 'east-garage', labelPt: 'Lateral leste da garagem', x: 107.68, z: 40.96 },
          { id: 'wall-crest', labelPt: 'Pilar na cota do muro de basalto', x: 101.08, z: 44.62 }
        ]
      },
      archRiseM: 1.65,
      safeLoadMinKg: 1950,
      safeLoadMaxKg: 2450,
      safeLoadAvgKg: 2200,
      safeLoadPerM2Kg: 38.1,
      perArchSafeKg: 550,
      maxHangingBaskets: 16,
      selfWeightKg: 540,
      lifespanYears: { min: 40, max: 60, label: '40–60 anos' },
      costTier: '$$',
      costEstimateBrl: 'R$ 19.000 – R$ 29.000 (conceitual SC c/ colunas)',
      buildDays: '6–8 dias (4 colunas de concreto + montagem sem solda!)',
      maintenanceLevel: { pt: 'Baixa (colunas de concreto + revisão das roscas)', en: 'Low (concrete columns + thread check)' },
      wallInterface: {
        pt: 'Nivelado na cota do muro (~8,88 m) sobre 4 colunas independentes de concreto armado (uma na ilha ao lado das escadas, uma na borda norte, uma na lateral leste e um pilar próprio rente/atrás da crista do muro) — ZERO empuxo destrutivo sobre o muro de basalto!',
        en: 'Leveled horizontally at retaining wall crest height (~8.88 m) on 4 independent reinforced concrete columns (one on the island beside the stairs, north curb, east margin, and an independent pier at the wall crest) — ZERO destructive thrust on the basalt wall!'
      },
      unrestrainedThrustAt800Kgf: computeArchUnrestrainedThrustKgf(800, 7.55, 2.82),
      fixesLegacyProblem: {
        pt: 'Elimina postes de madeira fissurados e cabos esticados! Ao rotacionar o Quad Dome em -29° e suspendê-lo em colunas de cimento niveladas na altura do muro (~8,88 m) com apoio na ilha ao lado das escadas, um arco abre direto para a fachada da casa e o arco adjacente cavalga livre sobre a rampa para descer de carro sem nenhuma coluna no caminho.',
        en: 'Eliminates cracked wood posts and tensioned cables! Rotating the Quad Dome -29° onto wall-height concrete columns (~8.88 m) anchored on the island beside the stairs aims one soaring arch toward the house and straddles the car ramp cleanly with zero columns in the driveway.'
      },
      loadPath: {
        pt: 'Jasmim/membrana translúcida → Barras tubulares Schedule 40 c/ pontas rosqueáveis → Contraporcas + nós estrela → 4 arcos-portais abertos → Pernas em V c/ gussets curvos → 4 sapatas piramidais → 4 colunas cilíndricas de cimento niveladas na cota do muro (8,88 m) + sapatas profundas.',
        en: 'Jasmine/translucent skin → Schedule 40 threaded-end pipes → Locknuts + star hubs → 4 open arch portals → V-leg struts w/ curved gussets → 4 pyramid steel shoes → 4 concrete columns leveled at wall height (8.88 m) + footings.'
      },
      materials: [
        { item: '4 colunas cilíndricas de cimento armado Ø 36 cm + capitéis nivelados a 8,88 m', qty: '4 pilares + sapatas', spec: 'Concreto C30 + aço CA-50 nivelando o pé da ilha ao lado das escadas, pátio norte, leste e cota do muro' },
        { item: 'Tubos c/ pontas rosqueáveis (espinha do Quad Dome 7,55×7,55 m)', qty: '~52 barras (~410 kg)', spec: 'Aço galv. DIN 2440 / Schedule 40 Ø 1.1/2" (48,3×3,68 mm) ou madeira+aço híbrido' },
        { item: 'Luvas rosqueáveis, niples espessados & contraporcas sextavadas', qty: '~104 conj. (2/barra)', spec: 'Aço galv. a fogo / inox AISI 304 + trava-rosca e graxa anticorrosiva' },
        { item: '4 sapatas piramidais de canto + chumbadores químicos nos capitéis', qty: '4 pés (~95 kg)', spec: 'Chapa estrutural 8 mm galvanizada parafusada no topo nivelado (8,88 m) das colunas de cimento' },
        { item: '4 chapas de gusset curvas + 21 nós estrela pré-soldados', qty: '4 gussets + 21 hubs', spec: 'Montagem aérea 100% rosqueável sem solda em obra (visual icônico da Ref. 4!)' },
        { item: 'Membrana / policarbonato leitoso translúcido + 8 spots LED quentes', qty: '~57 m² (opc.)', spec: 'Policarbonato fosco UV ou abertura p/ jasmim + iluminação indireta nos 4 arcos' }
      ],
      steps: [
        { step: 1, title: 'Locação Rotacionada (-29°) c/ Pé na Ilha ao Lado das Escadas', detail: 'Locar o pé oeste na ilha ao lado da escada (X≈97,4; Z≈38,0), alinhando o arco NO pro lado da casa e o arco SO cavalgando livre sobre a rampa de descida dos carros.' },
        { step: 2, title: '4 Colunas de Cimento Niveladas na Altura do Muro (8,88 m)', detail: 'Concretar as sapatas e subir as colunas cilíndricas Ø 36 cm (ilha, borda norte, lateral leste e pilar independente junto à crista do muro) nivelando todos os 4 capitéis exatamente a 8,88 m.' },
        { step: 3, title: 'Corte & Rosqueamento no Ateliê (Dome-Builder)', detail: 'Cortar ~52 barras tubulares, executar pontas rosqueáveis Schedule 40 / niples forjados com contraporcas e proteção anticorrosiva.' },
        { step: 4, title: 'Içamento das 4 Sapatas Piramidais, Pernas em V & Anel Octogonal', detail: 'Chumbar as 4 sapatas piramidais no topo das colunas (8,88 m), montar os pares em V com gussets curvos e fechar o anel octogonal e ápice (11,70 m) ajustando com contraporcas.' },
        { step: 5, title: 'Cobertura Translúcida, Iluminação & Jasmim nas Colunas', detail: 'Instalar os painéis translúcidos e 8 spots LED quentes nos ombros dos arcos, conduzindo o jasmim pelas colunas de cimento da ilha e do jardim norte.' }
      ],
      maintenance: [
        { period: 'Anual', task: 'Limpeza da cobertura translúcida e poda guiada do jasmim que sobe pelas colunas da ilha e da borda norte.' },
        { period: 'A cada 3–5 anos', task: 'Inspeção das contraporcas rosqueáveis, chumbadores no topo das 4 colunas de cimento (8,88 m) e retoque anticorrosivo.' },
        { period: 'A cada 12 anos', task: 'Substituição pontual de vedações UV da cobertura translúcida e hidrofugante nas colunas de concreto aparente.' }
      ],
      pros: [
        'Geometria rotacionada ideal: pé apoiado na ilha ao lado das escadas e todos os 4 pés nivelados em colunas de cimento na exata altura do muro (~8,88 m)!',
        'Aberturas amplas tanto pro lado da casa (arco NO) quanto para descer de carro pela rampa (arco SO livre de pilares, > 4,7 m de vão livre)!',
        'Zero sobrecarga no muro de basalto antigo e ~52 barras rosqueáveis pré-fabricáveis no Ateliê.'
      ],
      cons: [
        'Exige concretagem e nivelamento topográfico das colunas de cimento até a cota 8,88 m + andaime na montagem da cúpula.',
        'Dimensionar armadura das colunas esbeltas (~2,4 a 3,1 m) para vento/sucção na casca suspensa (NBR 6118 / NBR 6123).'
      ],
      refStandards: ['ABNT NBR 6118 (Colunas concreto)', 'ABNT NBR 8800 (Casca aço)', 'ABNT NBR 6122 / 6123 (Fundações e Vento)']
    }
  ];

  var CONSTRUCTION_EVENTS = [
    {
      id: 'garage-arches-2027',
      year: EVENT_YEAR,
      effectiveFromYear: EVENT_YEAR,
      category: 'obra',
      status: 'proposta',
      emoji: '🏗️',
      focusPoint: { x: 102.55, z: 39.49, standDistanceM: 7.2, walkPose: { x: 98.4, z: 33.8, floorLevel: 0, pitchRad: 0.14 } },
      title: {
        pt: 'Nova Garagem em Arcos (Proposta 2027)',
        en: 'Garage Arch Renewal (2027 Proposal)'
      },
      shortTitle: {
        pt: 'Obra Garagem em Arcos',
        en: 'Garage Arches Work'
      },
      summary: {
        pt: 'Substituição dos postes de madeira fissurados e cabos tensos por 3 propostas em arco inspiradas diretamente nas referências enviadas.',
        en: 'Replaces cracked timber posts and high-tension cables with 3 arch proposals modeled directly from the owner’s reference links.'
      },
      problem: {
        pt: 'Os postes de madeira apoiados no muro começaram a estourar após 4–5 anos com o peso do jasmim maduro e demais flores + tração severa dos cabos de aço no vão de ~10,2 m.',
        en: 'Timber posts on the wall started cracking after 4–5 years under mature jasmine weight and severe cable tension across the ~10.2 m span.'
      },
      inspirationsNote: {
        pt: '4 propostas completas no 3D: (A) Túnel em perfil caixa c/ tubos e luzes; (B) Arcos tubulares brancos c/ leque radial; (C) Ogivas entrelaçadas em X; (D) Quad Dome 4 pés (bloco quadrado principal c/ tubos rosqueáveis, rampa descoberta e portais angulados para a rampa e a casa).',
        en: '4 full 3D proposals: (A) Box-section tunnel with pipes & festoon lights; (B) White tubular arches with radial fan slats; (C) Intersecting X-vault arches; (D) 4-leg Quad Dome (squared block with threaded-end pipes, uncovered ramp, angled ramp & house entrances).'
      },
      disclaimer: {
        pt: 'Aviso de engenharia: cargas, quantitativos e prazos são estimativas preliminares educativas. Antes de construir, realize vistoria do muro de basalto, sondagem de solo e projeto estrutural assinado por engenheiro (ART/CREA-SC).',
        en: 'Engineering notice: loads, quantities, and timelines are preliminary educational estimates. Obtain a basalt wall inspection, soil check, and licensed structural engineering sign-off before construction.'
      },
      proposals: GARAGE_PROPOSALS
    }
  ];

  function getProposalById(id) {
    for (var i = 0; i < GARAGE_PROPOSALS.length; i++) {
      if (GARAGE_PROPOSALS[i].id === id) return GARAGE_PROPOSALS[i];
    }
    return GARAGE_PROPOSALS[0];
  }

  function isEventActive(eventOrId, growthYear) {
    var yr = Number(growthYear);
    if (!Number.isFinite(yr)) yr = 2026;
    var ev = typeof eventOrId === 'string'
      ? CONSTRUCTION_EVENTS.find(function (item) { return item.id === eventOrId; })
      : eventOrId;
    if (!ev) return false;
    return yr >= ev.effectiveFromYear;
  }

  function getEventsForYear(growthYear) {
    return CONSTRUCTION_EVENTS.filter(function (ev) {
      return isEventActive(ev, growthYear);
    });
  }

  function getLoadComparisonForYear(year) {
    var load = computeJasmineLoadByYear(year);
    var rows = [
      {
        id: EXISTING_SYSTEM.id,
        label: EXISTING_SYSTEM.shortName.pt,
        safeAvgKg: EXISTING_SYSTEM.safeLoadAvgKg,
        utilizationPct: load.totalWetKg > 0 ? Math.round((load.totalWetKg / EXISTING_SYSTEM.safeLoadAvgKg) * 100) : 0,
        status: load.totalWetKg > EXISTING_SYSTEM.safeLoadMaxKg ? 'overload'
          : (load.totalWetKg > EXISTING_SYSTEM.safeLoadMinKg ? 'warning' : 'ok')
      }
    ];
    for (var i = 0; i < GARAGE_PROPOSALS.length; i++) {
      var p = GARAGE_PROPOSALS[i];
      rows.push({
        id: p.id,
        code: p.code,
        label: p.shortName.pt,
        safeAvgKg: p.safeLoadAvgKg,
        utilizationPct: load.designPeakKg > 0 ? Math.round((load.designPeakKg / p.safeLoadAvgKg) * 100) : 0,
        status: load.designPeakKg > p.safeLoadMaxKg ? 'overload'
          : (load.designPeakKg > p.safeLoadMinKg ? 'warning' : 'ok')
      });
    }
    return { load: load, rows: rows };
  }

  return {
    DEFAULT_PROPOSAL_ID: DEFAULT_PROPOSAL_ID,
    EVENT_YEAR: EVENT_YEAR,
    GARAGE_GEOMETRY: GARAGE_GEOMETRY,
    EXISTING_SYSTEM: EXISTING_SYSTEM,
    GARAGE_PROPOSALS: GARAGE_PROPOSALS,
    CONSTRUCTION_EVENTS: CONSTRUCTION_EVENTS,
    computeCableThrustKgf: computeCableThrustKgf,
    computeArchUnrestrainedThrustKgf: computeArchUnrestrainedThrustKgf,
    computeArchCurvePoint: computeArchCurvePoint,
    computeJasmineLoadByYear: computeJasmineLoadByYear,
    getProposalById: getProposalById,
    isEventActive: isEventActive,
    getEventsForYear: getEventsForYear,
    getLoadComparisonForYear: getLoadComparisonForYear
  };
});
