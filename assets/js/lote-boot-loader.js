/* ============================================================================
 * LoteBootLoader — Parallel Boot Orchestrator & Animated Motion-Guide Scene
 * Zero-dependency, 100% offline-ready, XSS-safe (DOM APIs only, no innerHTML).
 * ============================================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.LoteBootLoader = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SEEN_INTRO_STORAGE_KEY = 'lote_seen_intro_v1';
  var SVG_NS = 'http://www.w3.org/2000/svg';

  var BOOT_STAGES = [
    { id: 'data', weight: 15, label: { pt: 'Dados', en: 'Data' }, detail: { pt: 'Carregando inventário do lote e espécies...', en: 'Loading lot inventory and species...' } },
    { id: 'scripts', weight: 25, label: { pt: 'Módulos', en: 'Modules' }, detail: { pt: 'Baixando física, áudio e catálogo em paralelo...', en: 'Loading physics, audio, and catalog in parallel...' } },
    { id: 'webgl', weight: 20, label: { pt: 'WebGL', en: 'WebGL' }, detail: { pt: 'Inicializando shaders, câmera e iluminação solar...', en: 'Initializing shaders, camera, and sunlight...' } },
    { id: 'world', weight: 35, label: { pt: 'Mundo 3D', en: '3D World' }, detail: { pt: 'Construindo terreno e malha 3D no Web Worker...', en: 'Building terrain and 3D mesh in Web Worker...' } },
    { id: 'ready', weight: 5, label: { pt: 'Pronto', en: 'Ready' }, detail: { pt: 'Paraíso pronto para explorar!', en: 'Paradise is ready to explore!' } }
  ];

  var MOTION_LESSONS = [
    {
      id: 'walk-run',
      badge: { pt: '1 · Movimento', en: '1 · Movement' },
      title: { pt: 'Andar suave e correr com W+W', en: 'Smooth walking & W+W sprint' },
      desc: {
        pt: 'Use WASD ou Setas para caminhar em degraus e rampas. Dê um toque duplo em W (segurando o segundo) para correr!',
        en: 'Use WASD or Arrows to walk across steps and ramps. Double-tap W (holding the second press) to sprint!'
      },
      keys: ['WASD / ↑↓←→', 'W + W'],
      tip: {
        pt: 'No celular, use o D-pad à esquerda e arraste a cena para olhar em volta.',
        en: 'On touch screens, use the left D-pad and drag the scene to look around.'
      }
    },
    {
      id: 'jump-cape',
      badge: { pt: '2 · Pulo & Voo', en: '2 · Jump & Glide' },
      title: { pt: 'Pular e abrir a Capinha Planadora', en: 'Jump & deploy the Hover Cape' },
      desc: {
        pt: 'Pressione Espaço para saltar de pedras, muros ou bordas. Aperte Espaço de novo no ar para abrir a Capinha Planadora!',
        en: 'Press Space to jump off stones, walls, or ledges. Tap Space again mid-air to unfurl the Hover Cape!'
      },
      keys: { pt: ['Espaço', 'Espaço ×2'], en: ['Space', 'Space ×2'] },
      tip: {
        pt: 'A energia recarrega assim que seus pés tocam o chão novamente — ótimo na Barragem!',
        en: 'Glide energy recharges on landing — ideal for sweeping over the Dam!'
      }
    },
    {
      id: 'interact-hatch',
      badge: { pt: '3 · Interações', en: '3 · Interactions' },
      title: { pt: 'Botões 3D, tampão do porão e Maya', en: '3D triggers, basement hatch & Maya' },
      desc: {
        pt: 'Chegue perto de placas, instrumentos ou do tampão do porão e aperte [E] (ou clique direto no botão amarelo 3D!).',
        en: 'Walk near plaques, instruments, or the basement hatch and press [E] (or click the yellow 3D button directly!).'
      },
      keys: { pt: ['E', 'F Maya', 'H Lanterna'], en: ['E', 'F Maya', 'H Headlamp'] },
      tip: {
        pt: 'Na área do lote, [F] chama a Maya. Na Barragem e no Salto, o HUD fica limpo.',
        en: 'Inside the lot, [F] calls Maya. Out at the Dam and Salto, the HUD stays clean.'
      }
    },
    {
      id: 'camera-diorama',
      badge: { pt: '4 · Câmeras & Mapa Total', en: '4 · Views & Full Map' },
      title: { pt: 'Alterne 3ª Pessoa, 1ª Pessoa e Diorama', en: 'Switch 3rd-Person, 1st-Person & Diorama' },
      desc: {
        pt: 'Arraste para girar a câmera. No modo Diorama você vê o Mapa Total (Lote → Barragem → Salto) e pode andar nele!',
        en: 'Drag to look around. In Diorama mode you can view the Full Map (Lot → Dam → Salto) and walk right across it!'
      },
      keys: { pt: ['Arrastar', 'Diorama', 'Mapa Total'], en: ['Drag', 'Diorama', 'Full Map'] },
      tip: {
        pt: 'Use o microfone lateral para gravar voz + screenshot e baixar tudo em 1 JSON.',
        en: 'Use the side mic button to capture voice + screenshot and export all in 1 JSON.'
      }
    },
    {
      id: 'water-salto',
      badge: { pt: '5 · Água & Salto', en: '5 · Water & Salto' },
      title: { pt: 'Pedras seguras, Marmitas e setas guias', en: 'Safe stones, Marmitas & guide arrows' },
      desc: {
        pt: 'No Salto do Rio das Flores, salte nas pedras secas e desvie dos caldeirões escuros. Se errar, setas amarelas mostram a rota!',
        en: 'At Salto do Rio das Flores, hop dry stones and avoid deep potholes. After misses, yellow arrows mark the route!'
      },
      keys: { pt: ['W + Espaço', 'Esc Sair', '? Ajuda'], en: ['W + Space', 'Esc Exit', '? Help'] },
      tip: {
        pt: 'Se ficar preso por 5 s em um canto, o jogo reposiciona você com câmera livre.',
        en: 'If stuck in a corner for 5s, you are gently moved back into clear view.'
      }
    }
  ];

  function createBootState() {
    var stages = {};
    for (var i = 0; i < BOOT_STAGES.length; i++) {
      stages[BOOT_STAGES[i].id] = { status: 'pending', ms: 0, note: '' };
    }
    return {
      stages: stages,
      startedAt: Date.now(),
      readyAt: 0,
      failed: false
    };
  }

  function markBootStage(bootState, stageId, status, meta) {
    if (!bootState || !bootState.stages || !bootState.stages[stageId]) return bootState;
    var entry = bootState.stages[stageId];
    entry.status = (status === 'active' || status === 'done' || status === 'error') ? status : 'pending';
    if (meta && typeof meta.ms === 'number' && Number.isFinite(meta.ms)) {
      entry.ms = Math.max(0, Math.round(meta.ms));
    } else if (entry.status === 'done' && !entry.ms) {
      entry.ms = Math.max(0, Date.now() - bootState.startedAt);
    }
    if (meta && typeof meta.note === 'string') entry.note = meta.note;
    if (entry.status === 'error') bootState.failed = true;
    if (stageId === 'ready' && entry.status === 'done' && !bootState.readyAt) {
      bootState.readyAt = Date.now();
    }
    return bootState;
  }

  function computeBootProgress(bootState) {
    if (!bootState || !bootState.stages) return 0;
    var total = 0;
    var done = 0;
    for (var i = 0; i < BOOT_STAGES.length; i++) {
      var def = BOOT_STAGES[i];
      total += def.weight;
      var st = bootState.stages[def.id];
      if (!st) continue;
      if (st.status === 'done') done += def.weight;
      else if (st.status === 'active') done += def.weight * 0.45;
    }
    if (!total) return 0;
    return Math.min(100, Math.max(0, Math.round((done / total) * 100)));
  }

  function shouldShowBootOnLoad(searchStr) {
    var qs = new URLSearchParams(searchStr || '');
    if (qs.get('nointro') === '1' || qs.get('noboot') === '1') return false;
    if (qs.get('intro') === '1') return true;
    var view = qs.get('view') || '';
    return view === 'walk' || view === 'diorama' || view === 'game' || qs.get('game') === '1';
  }

  function runParallelTasks(tasks, opts) {
    var list = Array.isArray(tasks) ? tasks : [];
    var timeoutMs = (opts && Number.isFinite(Number(opts.timeoutMs))) ? Math.max(50, Number(opts.timeoutMs)) : 5000;
    var onTaskDone = (opts && typeof opts.onTaskDone === 'function') ? opts.onTaskDone : function () {};

    return Promise.allSettled(list.map(function (task) {
      var t0 = Date.now();
      var timer = null;
      var runner;
      try {
        runner = Promise.resolve(task && typeof task.run === 'function' ? task.run() : null);
      } catch (err) {
        runner = Promise.reject(err);
      }
      var timed = new Promise(function (resolve, reject) {
        timer = setTimeout(function () {
          reject(new Error('timeout:' + (task && task.id ? task.id : 'task')));
        }, timeoutMs);
      });
      return Promise.race([runner, timed]).then(function (val) {
        if (timer) clearTimeout(timer);
        var info = { id: task && task.id || '', ok: true, value: val, ms: Date.now() - t0 };
        onTaskDone(info);
        return info;
      }, function (err) {
        if (timer) clearTimeout(timer);
        var info = { id: task && task.id || '', ok: false, error: String(err && err.message || err), ms: Date.now() - t0 };
        onTaskDone(info);
        return Promise.reject(info);
      });
    }));
  }

  function createEl(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined) return;
        if (k === 'className') node.className = v;
        else node.setAttribute(k, String(v));
      });
    }
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function svgEl(tag, attrs) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        node.setAttribute(k, String(attrs[k]));
      });
    }
    return node;
  }

  function buildLessonSvg(lessonId) {
    var svg = svgEl('svg', { viewBox: '0 0 240 150', 'aria-hidden': 'true', focusable: 'false' });
    // Shared ground horizon
    svg.appendChild(svgEl('rect', { x: 0, y: 112, width: 240, height: 38, fill: '#0d2f2b' }));
    svg.appendChild(svgEl('line', { x1: 0, y1: 112, x2: 240, y2: 112, stroke: '#34d399', 'stroke-width': 2, 'stroke-opacity': 0.55 }));

    if (lessonId === 'walk-run') {
      // Speed lines
      [38, 56, 76].forEach(function (y, i) {
        svg.appendChild(svgEl('line', {
          x1: 60 + i * 8, y1: y, x2: 96 + i * 8, y2: y,
          stroke: '#38bdf8', 'stroke-width': 2.5, 'stroke-linecap': 'round', class: 'lb-anim-speedline'
        }));
      });
      // Explorer figure
      var g = svgEl('g', { transform: 'translate(128, 34)' });
      g.appendChild(svgEl('circle', { cx: 12, cy: 14, r: 12, fill: '#f5cfa4' }));
      g.appendChild(svgEl('path', { d: 'M0,13 Q12,-4 24,13 Z', fill: '#334155' }));
      g.appendChild(svgEl('rect', { x: 4, y: 27, width: 16, height: 26, rx: 7, fill: '#38bdf8' }));
      g.appendChild(svgEl('line', { x1: 8, y1: 52, x2: 2, y2: 78, stroke: '#e2e8f0', 'stroke-width': 5, 'stroke-linecap': 'round', class: 'lb-anim-stride' }));
      g.appendChild(svgEl('line', { x1: 16, y1: 52, x2: 22, y2: 78, stroke: '#93c5fd', 'stroke-width': 5, 'stroke-linecap': 'round', class: 'lb-anim-stride-alt' }));
      svg.appendChild(g);
      return svg;
    }

    if (lessonId === 'jump-cape') {
      // Canyon rim + arc trajectory
      svg.appendChild(svgEl('rect', { x: 0, y: 92, width: 64, height: 58, fill: '#334155' }));
      svg.appendChild(svgEl('rect', { x: 176, y: 102, width: 64, height: 48, fill: '#1e293b' }));
      svg.appendChild(svgEl('path', {
        d: 'M46,90 Q112,18 192,98', fill: 'none', stroke: '#fde047',
        'stroke-width': 2.5, 'stroke-dasharray': '5 5', 'stroke-opacity': 0.75
      }));
      var flyer = svgEl('g', { class: 'lb-anim-glide' });
      // Hover cape
      flyer.appendChild(svgEl('path', { d: 'M6,2 L-22,12 L-16,26 L8,16 Z', fill: '#f59e0b', stroke: '#fef08a', 'stroke-width': 1.5, class: 'lb-anim-cape' }));
      flyer.appendChild(svgEl('circle', { cx: 14, cy: 0, r: 9, fill: '#f5cfa4' }));
      flyer.appendChild(svgEl('rect', { x: 6, y: 9, width: 16, height: 14, rx: 5, fill: '#10b981' }));
      svg.appendChild(flyer);
      return svg;
    }

    if (lessonId === 'interact-hatch') {
      // Side cabinet + hinged basement hatch opening + yellow button
      svg.appendChild(svgEl('rect', { x: 26, y: 58, width: 42, height: 54, rx: 3, fill: '#7c4a2d', stroke: '#a16207', 'stroke-width': 1.5 }));
      svg.appendChild(svgEl('rect', { x: 76, y: 112, width: 92, height: 32, fill: '#020617' }));
      var hatch = svgEl('g', { class: 'lb-anim-hatch' });
      hatch.appendChild(svgEl('rect', { x: 76, y: 105, width: 88, height: 9, rx: 2, fill: '#92400e', stroke: '#fde68a', 'stroke-width': 1 }));
      hatch.appendChild(svgEl('circle', { cx: 148, cy: 104, r: 7, fill: '#facc15', stroke: '#fef9c3', 'stroke-width': 1.5 }));
      svg.appendChild(hatch);
      // Glowing [E] badge
      var eBadge = svgEl('g', { class: 'lb-anim-pulse' });
      eBadge.appendChild(svgEl('rect', { x: 166, y: 38, width: 38, height: 30, rx: 8, fill: '#065f46', stroke: '#6ee7b7', 'stroke-width': 2 }));
      var eTxt = svgEl('text', { x: 185, y: 58, 'text-anchor': 'middle', fill: '#ecfdf5', 'font-size': 15, 'font-weight': 800 });
      eTxt.textContent = 'E';
      eBadge.appendChild(eTxt);
      svg.appendChild(eBadge);
      return svg;
    }

    if (lessonId === 'camera-diorama') {
      // Isometric floating lot slab with A-frame + Dome + river strip
      var iso = svgEl('g', { class: 'lb-anim-orbit' });
      iso.appendChild(svgEl('polygon', { points: '-76,12 0,-22 76,12 0,46', fill: '#0f766e', stroke: '#5eead4', 'stroke-width': 2 }));
      iso.appendChild(svgEl('polygon', { points: '-42,2 0,-18 28,-4 -12,18', fill: '#0284c7', 'fill-opacity': 0.8 }));
      iso.appendChild(svgEl('polygon', { points: '-4,-6 14,-34 32,-6', fill: '#b45309', stroke: '#fde68a', 'stroke-width': 1.5 }));
      iso.appendChild(svgEl('circle', { cx: 42, cy: 8, r: 12, fill: '#10b981', stroke: '#a7f3d0', 'stroke-width': 1.5 }));
      svg.appendChild(iso);
      return svg;
    }

    // water-salto: stones across water + pothole danger ring + yellow arrow
    svg.appendChild(svgEl('rect', { x: 0, y: 98, width: 240, height: 52, fill: '#0e7490' }));
    [54, 108, 162, 206].forEach(function (sx) {
      svg.appendChild(svgEl('ellipse', { cx: sx, cy: 102, rx: 18, ry: 8, fill: '#64748b', stroke: '#cbd5e1', 'stroke-width': 1.2 }));
    });
    svg.appendChild(svgEl('ellipse', { cx: 81, cy: 124, rx: 13, ry: 6, fill: '#020617', stroke: '#fb923c', 'stroke-width': 2, 'stroke-dasharray': '4 3' }));
    svg.appendChild(svgEl('polygon', { points: '100,48 118,48 118,40 134,54 118,68 118,60 100,60', fill: '#facc15', class: 'lb-anim-pulse' }));
    var hopper = svgEl('g', { class: 'lb-anim-hop' });
    hopper.appendChild(svgEl('circle', { cx: 84, cy: 78, r: 9, fill: '#f5cfa4' }));
    hopper.appendChild(svgEl('rect', { x: 77, y: 87, width: 14, height: 14, rx: 5, fill: '#38bdf8' }));
    svg.appendChild(hopper);
    return svg;
  }

  function detectLang() {
    try {
      var saved = localStorage.getItem('paraiso_game_lang_v1');
      if (saved === 'en' || saved === 'pt') return saved;
    } catch (_) {}
    var nav = (typeof navigator !== 'undefined' && navigator.language) ? navigator.language.toLowerCase() : 'pt';
    return nav.startsWith('en') ? 'en' : 'pt';
  }

  function readSeenIntro() {
    try { return localStorage.getItem(SEEN_INTRO_STORAGE_KEY) === '1'; } catch (_) { return false; }
  }

  function writeSeenIntro() {
    try { localStorage.setItem(SEEN_INTRO_STORAGE_KEY, '1'); } catch (_) {}
  }

  function mount(opts) {
    var o = opts || {};
    var overlay = (typeof document !== 'undefined') ? (o.overlayEl || document.getElementById('lote-boot-overlay')) : null;
    if (!overlay) return null;

    var lang = o.lang === 'en' ? 'en' : (o.lang === 'pt' ? 'pt' : detectLang());
    var bootState = createBootState();
    var slideIndex = 0;
    var keepOpen = false;
    var userInteracted = false;
    var visible = false;
    var guideOnlyMode = false;
    var dismissed = false;
    var autoSlideTimer = null;
    var autoDismissTimer = null;
    var watchdogTimer = null;
    var lastFocusedBeforeOpen = null;
    var onEnter = typeof o.onEnter === 'function' ? o.onEnter : function () {};

    var forceIntro = false;
    var suppressIntro = false;
    try {
      var initQs = new URLSearchParams(window.location.search);
      forceIntro = initQs.get('intro') === '1';
      suppressIntro = initQs.get('nointro') === '1' || initQs.get('noboot') === '1';
    } catch (_) {}

    function clearTimers() {
      if (autoSlideTimer) { clearInterval(autoSlideTimer); autoSlideTimer = null; }
      if (autoDismissTimer) { clearTimeout(autoDismissTimer); autoDismissTimer = null; }
      if (watchdogTimer) { clearTimeout(watchdogTimer); watchdogTimer = null; }
    }

    function t(obj) {
      return (obj && (obj[lang] || obj.pt || obj.en)) || '';
    }

    // Build accessible DOM strictly with createElement / textContent (zero innerHTML)
    overlay.textContent = '';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'lote-boot-title-el');

    var card = createEl('div', { className: 'lote-boot-card' });

    // Header
    var hdr = createEl('div', { className: 'lote-boot-header' });
    var brand = createEl('div', { className: 'lote-boot-brand' });
    brand.appendChild(createEl('span', { className: 'lote-boot-logo', 'aria-hidden': 'true' }, '🌿'));
    var titleWrap = createEl('div');
    var titleEl = createEl('h2', { id: 'lote-boot-title-el', className: 'lote-boot-title' });
    var subtitleEl = createEl('p', { className: 'lote-boot-subtitle' });
    titleWrap.appendChild(titleEl);
    titleWrap.appendChild(subtitleEl);
    brand.appendChild(titleWrap);
    var langBtn = createEl('button', { type: 'button', className: 'lote-boot-lang-btn' });
    hdr.appendChild(brand);
    hdr.appendChild(langBtn);
    card.appendChild(hdr);

    // Lesson stage
    var lessonBox = createEl('div', { className: 'lote-boot-lesson' });
    var visualEl = createEl('div', { className: 'lote-boot-visual' });
    var copyEl = createEl('div', { className: 'lote-boot-copy' });
    var badgeEl = createEl('span', { className: 'lote-boot-badge' });
    var lessonTitleEl = createEl('h3', { className: 'lote-boot-lesson-title' });
    var lessonDescEl = createEl('p', { className: 'lote-boot-lesson-desc' });
    var keysEl = createEl('div', { className: 'lote-boot-keys' });
    var tipEl = createEl('p', { className: 'lote-boot-lesson-tip' });
    copyEl.appendChild(badgeEl);
    copyEl.appendChild(lessonTitleEl);
    copyEl.appendChild(lessonDescEl);
    copyEl.appendChild(keysEl);
    copyEl.appendChild(tipEl);
    lessonBox.appendChild(visualEl);
    lessonBox.appendChild(copyEl);
    card.appendChild(lessonBox);

    // Carousel navigation
    var nav = createEl('div', { className: 'lote-boot-nav' });
    var prevBtn = createEl('button', { type: 'button', className: 'lote-boot-nav-btn', 'aria-label': 'Anterior' }, '‹');
    var dotsWrap = createEl('div', { className: 'lote-boot-dots', role: 'tablist' });
    var dotBtns = MOTION_LESSONS.map(function (lesson, idx) {
      var dot = createEl('button', {
        type: 'button',
        className: 'lote-boot-dot',
        role: 'tab',
        'aria-selected': idx === 0 ? 'true' : 'false',
        'aria-label': t(lesson.title)
      });
      dot.addEventListener('click', function () {
        userInteracted = true;
        if (autoDismissTimer) { clearTimeout(autoDismissTimer); autoDismissTimer = null; }
        stopAutoSlide();
        slideIndex = idx;
        renderLesson();
      });
      dotsWrap.appendChild(dot);
      return dot;
    });
    var nextBtn = createEl('button', { type: 'button', className: 'lote-boot-nav-btn', 'aria-label': 'Próximo' }, '›');
    nav.appendChild(prevBtn);
    nav.appendChild(dotsWrap);
    nav.appendChild(nextBtn);
    card.appendChild(nav);

    // Status + native <progress> bar (no fallback text inside <progress>)
    var statusBox = createEl('div', { className: 'lote-boot-status-box' });
    var statusRow = createEl('div', { className: 'lote-boot-status-row' });
    var statusText = createEl('span', { className: 'lote-boot-status-text', role: 'status', 'aria-live': 'polite' });
    var pctEl = createEl('span', { className: 'lote-boot-pct' }, '0%');
    statusRow.appendChild(statusText);
    statusRow.appendChild(pctEl);
    var progressEl = createEl('progress', { className: 'lote-boot-progress', max: '100', 'aria-label': 'Progresso de carregamento' });
    var stagesWrap = createEl('div', { className: 'lote-boot-stages' });
    var stagePillMap = {};
    BOOT_STAGES.forEach(function (def) {
      var pill = createEl('span', { className: 'lote-boot-stage-pill', 'data-status': 'pending' });
      stagesWrap.appendChild(pill);
      stagePillMap[def.id] = pill;
    });
    statusBox.appendChild(statusRow);
    statusBox.appendChild(progressEl);
    statusBox.appendChild(stagesWrap);
    card.appendChild(statusBox);

    // Footer actions
    var footer = createEl('div', { className: 'lote-boot-footer' });
    var keepBtn = createEl('button', { type: 'button', className: 'lote-boot-keep-btn', 'aria-pressed': 'false' });
    var enterBtn = createEl('button', { type: 'button', className: 'lote-boot-enter-btn' });
    enterBtn.disabled = true;
    footer.appendChild(keepBtn);
    footer.appendChild(enterBtn);
    card.appendChild(footer);

    overlay.appendChild(card);

    function renderStaticText() {
      titleEl.textContent = lang === 'pt' ? 'Paraíso 3D · Guia Rápido' : 'Paradise 3D · Quick Guide';
      var ready = bootState.stages.ready.status === 'done' || guideOnlyMode;
      subtitleEl.textContent = guideOnlyMode
        ? (lang === 'pt' ? 'Revise os movimentos quando quiser.' : 'Review controls & motion anytime.')
        : (ready
          ? (lang === 'pt' ? 'Tudo pronto — explore no seu ritmo!' : 'All set — explore at your own pace!')
          : (lang === 'pt' ? 'Carregando módulos e malha 3D em paralelo...' : 'Loading modules & 3D mesh in parallel...'));
      langBtn.textContent = lang === 'pt' ? 'EN' : 'PT';
      langBtn.setAttribute('aria-label', lang === 'pt' ? 'Switch to English' : 'Mudar para Português');
      prevBtn.setAttribute('aria-label', lang === 'pt' ? 'Dica anterior' : 'Previous tip');
      nextBtn.setAttribute('aria-label', lang === 'pt' ? 'Próxima dica' : 'Next tip');
      progressEl.setAttribute('aria-label', lang === 'pt' ? 'Progresso de carregamento do mundo 3D' : '3D world loading progress');
      keepBtn.textContent = keepOpen
        ? (lang === 'pt' ? '✓ Guia fixado (ler com calma)' : '✓ Guide pinned (read freely)')
        : (lang === 'pt' ? 'Manter guia aberto' : 'Keep guide open');
      keepBtn.hidden = guideOnlyMode;
      keepBtn.setAttribute('aria-pressed', keepOpen ? 'true' : 'false');
      var readyBtn = bootState.stages.ready.status === 'done' || guideOnlyMode;
      enterBtn.textContent = guideOnlyMode
        ? (lang === 'pt' ? 'Voltar ao Paraíso' : 'Back to Paradise')
        : (readyBtn
          ? (lang === 'pt' ? 'Entrar no Paraíso ↵' : 'Enter Paradise ↵')
          : (lang === 'pt' ? 'Preparando...' : 'Preparing...'));
    }

    function renderLesson() {
      var lesson = MOTION_LESSONS[slideIndex];
      visualEl.textContent = '';
      visualEl.appendChild(buildLessonSvg(lesson.id));
      badgeEl.textContent = t(lesson.badge);
      lessonTitleEl.textContent = t(lesson.title);
      lessonDescEl.textContent = t(lesson.desc);
      keysEl.textContent = '';
      var lessonKeys = Array.isArray(lesson.keys) ? lesson.keys : t(lesson.keys);
      (Array.isArray(lessonKeys) ? lessonKeys : []).forEach(function (k) {
        keysEl.appendChild(createEl('span', { className: 'lote-boot-kbd' }, k));
      });
      tipEl.textContent = t(lesson.tip);
      dotBtns.forEach(function (dot, idx) {
        dot.setAttribute('aria-selected', idx === slideIndex ? 'true' : 'false');
        dot.setAttribute('aria-label', t(MOTION_LESSONS[idx].title));
      });
    }

    function renderProgress() {
      var pct = computeBootProgress(bootState);
      if (pct <= 0 && !bootState.failed) progressEl.removeAttribute('value');
      else progressEl.setAttribute('value', String(pct));
      pctEl.textContent = pct + '%';

      var activeDef = BOOT_STAGES[BOOT_STAGES.length - 1];
      for (var i = 0; i < BOOT_STAGES.length; i++) {
        var def = BOOT_STAGES[i];
        var st = bootState.stages[def.id];
        var pill = stagePillMap[def.id];
        pill.setAttribute('data-status', st.status);
        var icon = st.status === 'done' ? '✓ ' : (st.status === 'active' ? '● ' : (st.status === 'error' ? '! ' : '○ '));
        pill.textContent = icon + t(def.label) + (st.status === 'done' && st.ms > 0 ? (' ' + st.ms + 'ms') : '');
        if (st.status === 'active' || st.status === 'error') activeDef = def;
      }
      if (bootState.stages.ready.status === 'done') {
        statusText.textContent = t(BOOT_STAGES[BOOT_STAGES.length - 1].detail);
        enterBtn.disabled = false;
      } else if (bootState.failed) {
        statusText.textContent = lang === 'pt'
          ? 'Um recurso demorou ou falhou — você pode entrar mesmo assim.'
          : 'A resource stalled or failed — you can still continue.';
        enterBtn.disabled = false;
        enterBtn.textContent = lang === 'pt' ? 'Continuar mesmo assim' : 'Continue anyway';
      } else {
        statusText.textContent = t(activeDef.detail);
      }
      renderStaticText();
    }

    function stopAutoSlide() {
      if (autoSlideTimer) { clearInterval(autoSlideTimer); autoSlideTimer = null; }
    }

    function startAutoSlide() {
      stopAutoSlide();
      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;
      autoSlideTimer = setInterval(function () {
        if (!visible || userInteracted) return;
        slideIndex = (slideIndex + 1) % MOTION_LESSONS.length;
        renderLesson();
      }, 3800);
    }

    function hideOverlay(rememberSeen) {
      if (!visible) return;
      visible = false;
      dismissed = true;
      clearTimers();
      if (rememberSeen) writeSeenIntro();
      overlay.classList.add('is-leaving');
      setTimeout(function () {
        overlay.hidden = true;
        overlay.classList.remove('is-leaving');
        if (lastFocusedBeforeOpen && typeof lastFocusedBeforeOpen.focus === 'function') {
          try { lastFocusedBeforeOpen.focus({ preventScroll: true }); } catch (_) {}
        }
        onEnter();
      }, 320);
    }

    function scheduleAutoEnterIfReturning() {
      if (guideOnlyMode || dismissed || keepOpen || userInteracted || forceIntro) return;
      if (!readSeenIntro()) return;
      if (autoDismissTimer) clearTimeout(autoDismissTimer);
      autoDismissTimer = setTimeout(function () {
        if (visible && !keepOpen && !userInteracted && bootState.stages.ready.status === 'done') {
          hideOverlay(true);
        }
      }, 420);
    }

    function showOverlay(isGuideOnly) {
      guideOnlyMode = Boolean(isGuideOnly);
      lastFocusedBeforeOpen = document.activeElement;
      dismissed = false;
      visible = true;
      overlay.classList.remove('is-leaving');
      overlay.hidden = false;
      statusBox.hidden = guideOnlyMode;
      renderStaticText();
      renderLesson();
      renderProgress();
      startAutoSlide();
      if (!guideOnlyMode && !watchdogTimer) {
        watchdogTimer = setTimeout(function () {
          if (visible && bootState.stages.ready.status !== 'done') {
            markBootStage(bootState, 'ready', 'done', { note: 'watchdog' });
            bootState.failed = true;
            renderProgress();
          }
        }, 14000);
      }
    }

    prevBtn.addEventListener('click', function () {
      userInteracted = true;
      stopAutoSlide();
      if (autoDismissTimer) { clearTimeout(autoDismissTimer); autoDismissTimer = null; }
      slideIndex = (slideIndex - 1 + MOTION_LESSONS.length) % MOTION_LESSONS.length;
      renderLesson();
    });
    nextBtn.addEventListener('click', function () {
      userInteracted = true;
      stopAutoSlide();
      if (autoDismissTimer) { clearTimeout(autoDismissTimer); autoDismissTimer = null; }
      slideIndex = (slideIndex + 1) % MOTION_LESSONS.length;
      renderLesson();
    });
    langBtn.addEventListener('click', function () {
      lang = lang === 'pt' ? 'en' : 'pt';
      renderLesson();
      renderProgress();
    });
    keepBtn.addEventListener('click', function () {
      keepOpen = !keepOpen;
      userInteracted = true;
      if (autoDismissTimer) { clearTimeout(autoDismissTimer); autoDismissTimer = null; }
      renderStaticText();
    });
    enterBtn.addEventListener('click', function () {
      if (enterBtn.disabled) return;
      hideOverlay(true);
    });
    overlay.addEventListener('keydown', function (ev) {
      if (!visible) return;
      if (ev.key === 'ArrowRight') { ev.preventDefault(); nextBtn.click(); }
      else if (ev.key === 'ArrowLeft') { ev.preventDefault(); prevBtn.click(); }
      else if (ev.key === 'Enter' && !enterBtn.disabled) { ev.preventDefault(); hideOverlay(true); }
      else if (ev.key === 'Escape' && !enterBtn.disabled) { ev.preventDefault(); hideOverlay(true); }
    });
    card.addEventListener('pointerenter', function () { stopAutoSlide(); });
    card.addEventListener('focusin', function () {
      if (autoDismissTimer) { clearTimeout(autoDismissTimer); autoDismissTimer = null; }
    });

    if (shouldShowBootOnLoad(typeof window !== 'undefined' ? window.location.search : '')) {
      showOverlay(false);
    }

    return {
      getState: function () { return bootState; },
      getProgress: function () { return computeBootProgress(bootState); },
      isVisible: function () { return visible; },
      markStage: function (stageId, status, meta) {
        markBootStage(bootState, stageId, status, meta);
        renderProgress();
        if (stageId === 'world' && status === 'done' && bootState.stages.ready.status !== 'done') {
          markBootStage(bootState, 'ready', 'done');
          renderProgress();
          scheduleAutoEnterIfReturning();
        } else if (stageId === 'ready' && status === 'done') {
          scheduleAutoEnterIfReturning();
        }
      },
      showIfLoading: function () {
        if (suppressIntro) return;
        if (bootState.stages.ready.status !== 'done' && !visible) showOverlay(false);
      },
      openGuide: function () {
        userInteracted = true;
        showOverlay(true);
      },
      dismiss: function () {
        hideOverlay(true);
      },
      runParallelTasks: runParallelTasks
    };
  }

  return {
    BOOT_STAGES: BOOT_STAGES,
    MOTION_LESSONS: MOTION_LESSONS,
    SEEN_INTRO_STORAGE_KEY: SEEN_INTRO_STORAGE_KEY,
    createBootState: createBootState,
    markBootStage: markBootStage,
    computeBootProgress: computeBootProgress,
    shouldShowBootOnLoad: shouldShowBootOnLoad,
    runParallelTasks: runParallelTasks,
    mount: mount
  };
}));
