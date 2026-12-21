// Index local inventory records, then render a sample per category and the selected model.
(function () {
  'use strict';
  const localImage = path => /^\/images\/lote\/[\w/-]+\.(jpe?g|webp|png)$/i.test(path);
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  function catalogIndex(options, D, Lote, nature) {
    const { plants, transforms = {} } = options.scene();
    const records = options.records();
    const byId = new Map(records.map(r => [r.id, r]));
    const byPlant = new Map();
    const models = new Map();
    const groups = new Map();
    const items = [];
    function group(id, label) {
      groups.set(id, { id, label, count: 0 });
    }
    function add(item) {
      const category = groups.get(item.group);
      category.count++;
      item.hasModel = !!(item.living || item.model);
      item.category = category.label;
      item.search = normalize([item.title, item.id, item.row.nome_cientifico, item.row.familia,
        item.category, item.place].join(' '));
      items.push(item);
    }
    group('structures', 'Estruturas');
    group('objects', 'Objetos e instrumentos');
    const structures = D.getStructureTargets();
    const parts = D.getCatalogParts();
    const photos = { ...options.structurePhotos,
      'tool-board': ['atelie-painel-serras-ferramentas'],
      'bamboo-organ': ['atelie-orgao-bambu-cairns-rio'],
      'garage-wall': ['construcao-muro-pedra-orgao-bambu'],
      'ukulele-bambu-atelie': ['atelie-ukulele-bambu-artesanal']
    };
    for (const model of structures.concat(parts)) {
      const parent = structures.find(s => s.id === model.parent);
      const ids = photos[model.id] || [];
      // Prefer the building's primary photo when two structures share a view.
      for (const id of ids) if (!models.has(id) || (id === ids[0] && photos[models.get(id).id][0] !== id)) models.set(id, model);
      const photo = ids.map(id => byId.get(id)).find(Boolean);
      const target = parent || model;
      const transform = transforms[target.id] || {};
      const point = target.type === 'structure' && {
        x: target.x + (+transform.dx || 0), y: target.z + (+transform.dz || 0)
      };
      add({ group: model.type === 'structure' ? 'structures' : 'objects',
        kind: 'structure', id: model.id, row: {}, title: model.label, model, photo,
        point, target, place: parent && parent.label });
    }
    for (const g of Lote.BIODIVERSITY_GROUPS) group(g.id, g.label);
    for (const row of records) {
      if (!groups.has(row.grupo_id)) group(row.grupo_id, row.grupo_id);
      const detail = ['flores', 'frutos'].includes(row.grupo_id);
      const host = plants.find(p => p.id === row.planta_id);
      // An animal can be recorded on a host tree. Show the animal itself
      // and reserve the tree's reference photo for a botanical observation.
      const living = detail || nature.kindOf(row) ? row : host;
      if (host && (detail || living === host) && !byPlant.has(host.id)) byPlant.set(host.id, row);
      const model = models.get(row.id) ||
        (row.grupo_id === 'construcoes' && row.id.startsWith('atelie-') && structures.find(s => s.id === 'atelie'));
      add({ group: row.grupo_id, kind: 'bio', id: row.id, row, title: row.nome_popular,
        photo: row, model, detail, host, living,
        point: Lote.parsePlantPins(row)[0] || (host && Lote.parsePlantPins(host)[0]),
        place: [host && host.nome_popular, row.local_lote].filter(Boolean).join(' · ') });
    }
    for (const row of plants) {
      const id = 'plant-' + row.categoria_id;
      if (!groups.has(id)) group(id, options.categories[row.categoria_id]?.nome_categoria || row.categoria_id);
      const pins = Lote.parsePlantPins(row);
      for (const point of pins.length ? pins : [null]) {
        const pinIndex = point ? point.index : 0;
        const title = row.nome_popular + (pins.length > 1 ? ' #' + (pinIndex + 1) : '');
        add({ group: id, kind: 'plant', id: row.id, row, title, living: row, point, pinIndex,
          photo: byPlant.get(row.id), place: row.secao_lote });
      }
    }
    return { items, groups };
  }

  // Count calendar months independently of the browser's timezone.
  function plantTimeline(item, whole, scene, D, Lote) {
    const plant = whole && item.detail ? item.host : item.living;
    if (!plant?.categoria_id || item.model) return null;
    let pinIndex = item.pinIndex ?? 0;
    if (item.pinIndex == null && item.point) {
      let nearest = Infinity;
      for (const pin of Lote.parsePlantPins(plant)) {
        const distance = Math.hypot(pin.x - item.point.x, pin.y - item.point.y);
        if (distance < nearest) {
          nearest = distance;
          pinIndex = pin.index;
        }
      }
    }
    const { plantYr, plantMonth, monthKnown } = D.parsePlantingSchedule(plant, pinIndex);
    const start = plantYr * 12 + plantMonth - 1, end = 2045 * 12 + 11;
    if (start > end) return null;
    const month = Number(scene.solarDate?.slice(5, 7)) || 12;
    const value = Math.min(end, Math.max(start, (Number(scene.year) || 2026) * 12 + month - 1));
    return { plant, pinIndex, start, end, value, monthKnown };
  }

  function plantSample(timeline, value, scene, D, Lote) {
    const year = Math.floor(value / 12), month = value % 12 + 1;
    const solarDate = year + '-' + String(month).padStart(2, '0') + '-21';
    return D.buildLivingMesh(timeline.plant, {
      ...scene, year, month, solarDate, parsePins: Lote.parsePlantPins, pinIndex: timeline.pinIndex
    });
  }

  // Project a vertical segment through the trunk using the model's own camera.
  // The fitted bounds also include stakes, foliage and stones around the root.
  function heightScale(root, heightM, matrix, width, height, D) {
    const [x, y, z] = root;
    const zero = D.projectWorldToScreen(matrix, x, y, z, width, height).y;
    const tip = D.projectWorldToScreen(matrix, x, y + heightM, z, width, height).y;
    const pixels = (zero - tip) / heightM;
    if (!(pixels > 0) || zero < 0 || tip > height) return null;
    // Use 1, 2 or 5 times a power of ten, keeping labels at least 26px apart.
    const unit = 10 ** Math.floor(Math.log10(26 / pixels));
    const step = [1, 2, 5, 10].find(n => n * unit * pixels >= 26) * unit;
    const spacing = step * pixels;
    const marker = Math.max(14, Math.min(height - 14, tip, zero - 23));
    const ticks = [];
    // A seedling may be shown in a fixed frame spanning tens of metres.
    const cm = heightM < 1 && step < 1;
    for (let i = Math.max(0, Math.ceil((zero - height + 8) / spacing)); i * spacing <= zero - 8; i++) {
      const top = zero - i * spacing;
      if (Math.abs(top - marker) < 21) continue;
      const value = i * step * (cm ? 100 : 1);
      const label = Number(value.toFixed(3)).toString().replace('.', ',');
      ticks.push({ top, label: i && heightM < 1 && !cm ? label + ' m' : label });
    }
    return { zero, tip, marker, spacing, ticks };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { catalogIndex, plantTimeline, plantSample, heightScale };
    return;
  }
  const D = window.LoteDiorama3D;
  const Lote = window.LoteManager;
  const dialog = document.getElementById('lote-catalog');
  const get = key => dialog.querySelector('#lc-' + key);
  const canvas = get('canvas'), scale = get('scale'), status = get('status');
  const ruler = get('ruler'), ticks = get('ticks'), tip = get('tip');
  const photo = get('photo'), list = get('list'), group = get('group'), search = get('search');
  const whole = get('whole'), visit = get('visit'), reset = get('reset'), spin = get('spin');
  const growth = get('growth'), slider = get('time'), play = get('play'), fixed = get('fixed'), survey = get('survey');
  const seasons = growth.querySelectorAll('[data-month]');
  const model = get('model'), caption = get('caption'), reference = get('reference');
  const date = get('month'), age = get('age'), height = get('height'), diameter = get('diameter');
  let timeline, timer;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let renderer, architecture, current, options, index, yaw, pitch, zoom, drag, selected, categoryId;
  let initialYaw = 0, ready = false, spinning = false, frame, previous;
  const isWhole = () => whole.getAttribute('aria-pressed') === 'true';

  let lastRuler;
  function drawRuler(axis, width, height, label) {
    if (!axis) {
      if (!ruler.hidden) ruler.hidden = true;
      if (scale.hidden) scale.hidden = false;
      return;
    }
    const { zero, tip: top, marker, spacing } = axis;
    // Most spin frames only move the projected root by a fraction of a pixel.
    if (!ruler.hidden && lastRuler && lastRuler.width === width && lastRuler.height === height &&
        lastRuler.label === label && Math.abs(lastRuler.zero - zero) < .25 &&
        Math.abs(lastRuler.top - top) < .25 && Math.abs(lastRuler.spacing - spacing) < .01) return;
    lastRuler = { width, height, label, zero, top, spacing };
    if (ruler.hidden) ruler.hidden = false;
    if (!scale.hidden) scale.hidden = true;
    const inset = Math.max(width < 260 ? 10 : 20, (width - height * 1.6) / 2);
    ruler.style.right = inset + 'px';
    ruler.style.setProperty('--guide', (width / 2 - inset) + 'px');
    ruler.style.setProperty('--base', zero + 'px');
    ruler.style.setProperty('--top', top + 'px');
    ruler.style.setProperty('--minor', spacing / 5 + 'px');
    tip.style.top = marker + 'px';
    const text = (top < 0 ? '↑ ' : '') + label;
    if (tip.textContent !== text) tip.textContent = text;
    while (ticks.childElementCount > axis.ticks.length) ticks.lastChild.remove();
    axis.ticks.forEach(({ top, label }, i) => {
      const tick = ticks.children[i] || ticks.appendChild(document.createElement('span'));
      tick.style.top = top + 'px';
      if (tick.textContent !== label) tick.textContent = label;
    });
  }

  function makeRenderer() {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
    if (!gl) return null;
    const program = D.createProgram(gl, `
      attribute vec3 position, normal;
      attribute vec4 color;
      attribute float material;
      uniform mat4 matrix;
      varying vec3 n;
      varying vec4 c;
      varying float m;
      void main(){
        n=normal; c=color; m=material;
        gl_Position=matrix*vec4(position,1.);
      }`, `
      precision mediump float;
      varying vec3 n;
      varying vec4 c;
      varying float m;
      uniform sampler2D leaves;
      void main(){
        vec3 pigment=c.rgb;
        float alpha=c.a;
        if(abs(m-4.)<.5 || abs(m-7.)<.5){
          alpha=1.;
          vec4 tex=texture2D(leaves,c.rg);
          if(tex.a<.34) discard;
          pigment=tex.rgb/tex.a*(m<4.5 ? c.b : 1.);
        }
        vec3 light=normalize(vec3(-.48,.86,.62));
        float key=dot(normalize(n),light);
        gl_FragColor=vec4(pigment*(.82+.38*key)*alpha,alpha);
      }`);
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const matrix = gl.getUniformLocation(program, 'matrix');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    let offset = 0;
    for (const [name, size] of [['position',3],['normal',3],['color',4],['material',1]]) {
      const index = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, size, gl.FLOAT, false, 44, offset);
      offset += size * 4;
    }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, window.LoteNature.createAtlas(true));
    gl.generateMipmap(gl.TEXTURE_2D);
    let center, span, count, lines, lastScale, root, plantHeight, heightLabel, viewProjection;
    function project(width, height, angle, tilt, factor) {
      const metres = span / factor / Math.min(width, height);
      const x = metres * width / 2, y = metres * height / 2;
      const direction = [Math.sin(angle)*Math.cos(tilt), Math.sin(tilt), Math.cos(angle)*Math.cos(tilt)];
      const eye = center.map((v,i) => v + direction[i]*span*3);
      const view = D.mat4LookAt(eye, center, [0,1,0]);
      const projection = D.mat4Ortho(-x,x,-y,y,.001,span*6);
      viewProjection = D.mat4Multiply(projection, view);
      gl.uniformMatrix4fv(matrix, false, viewProjection);
      gl.drawArrays(gl.TRIANGLES, 0, count);
      if (lines) gl.drawArrays(gl.LINES, count, lines);
      return metres;
    }
    return {
      // Draw one sheet in the shared WebGL context before uploading the
      // selected model. Static cutouts require no extra animation loops.
      miniatures(samples) {
        const w = 144, h = 108, columns = 6;
        canvas.width = w * columns;
        canvas.height = h * Math.ceil(samples.length / columns);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        samples.forEach(({ mesh, tilt }, i) => {
          this.upload(mesh);
          const x = i % columns * w, y = Math.floor(i / columns) * h;
          gl.viewport(x, canvas.height - y - h, w, h);
          gl.enable(gl.SCISSOR_TEST);
          gl.scissor(x, canvas.height - y - h, w, h);
          project(w, h, mesh.yaw, tilt, 1.12);
        });
        gl.disable(gl.SCISSOR_TEST);
        samples.forEach(({ icon }, i) => {
          icon.width = w;
          icon.height = h;
          icon.getContext('2d').drawImage(canvas, i % columns * w, Math.floor(i / columns) * h, w, h, 0, 0, w, h);
        });
      },
      upload(mesh) {
        initialYaw = mesh.yaw;
        root = mesh.root;
        if (root) {
          plantHeight = mesh.growth.heightM;
          heightLabel = mesh.heightLabel;
        }
        center = mesh.center;
        span = mesh.span;
        count = mesh.triangles.length / 11;
        // Expand the scene's unlit line vertices to the same layout once per selection.
        lines = (mesh.lines?.length || 0) / 7;
        const data = lines ? new Float32Array((count + lines) * 11) : mesh.triangles;
        if (lines) {
          data.set(mesh.triangles);
          for (let i = 0; i < lines; i++) {
            const offset = (count + i) * 11;
            data.set(mesh.lines.subarray(i*7, i*7+3), offset);
            data[offset+4] = 1;
            data.set(mesh.lines.subarray(i*7+3, i*7+7), offset+6);
          }
        }
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      },
      draw() {
        const width = canvas.clientWidth, height = canvas.clientHeight;
        if (!width || !height || !count) return;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        if (canvas.width !== Math.round(width * ratio)) canvas.width = Math.round(width * ratio);
        if (canvas.height !== Math.round(height * ratio)) canvas.height = Math.round(height * ratio);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const metres = project(width, height, yaw, pitch, zoom);
        const axis = root && Math.abs(Math.cos(pitch)) > .12 &&
          heightScale(root, plantHeight, viewProjection, width, height, D);
        drawRuler(axis, width, height, heightLabel);
        if (axis) return;
        if (lastScale === metres) return;
        lastScale = metres;
        const maxMm = Math.min(width*.42, 104) * metres * 1000;
        const unit = 10 ** Math.floor(Math.log10(maxMm));
        const mm = [5,2,1].find(n => n*unit <= maxMm) * unit;
        scale.style.width = mm / (metres * 1000) + 'px';
        scale.textContent = mm >= 1000 ? mm/1000+' m' : mm >= 10 ? mm/10+' cm' : mm+' mm';
      }
    };
  }

  function draw() {
    if (dialog.open && ready) renderer.draw();
  }
  function announce() {
    if (!current) return;
    status.textContent = [current.title, ready && (isWhole() ? 'Planta inteira' : 'Modelo 3D'),
      ready && reset.textContent, ready && (spinning ? 'Rotação automática' : 'Rotação pausada'),
      ready && timeline && slider.getAttribute('aria-valuetext'),
      ready && timeline && (timer ? 'Crescimento em curso' : 'Crescimento pausado'),
      ready && timeline && (timeline.fixed ? 'Escala fixa' : 'Escala automática'),
      !ready && get('error').textContent].filter(Boolean).join(' · ');
  }
  function tick(now) {
    if (now - previous >= 32) {
      yaw += Math.min(100, now - previous) * 2 * Math.PI / 45000;
      previous = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function syncSpin() {
    cancelAnimationFrame(frame);
    spin.setAttribute('aria-pressed', String(spinning));
    spin.textContent = spinning ? 'Pausar' : 'Girar';
    spin.setAttribute('aria-label', spinning ? 'Pausar rotação automática' : 'Girar automaticamente');
    if (spinning && ready && dialog.open && !document.hidden) {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function setSpin(enabled) {
    spinning = enabled;
    syncSpin();
    announce();
  }
  function setZoom(value) {
    zoom = Math.max(.25, Math.min(8, value));
    reset.textContent = Number(zoom.toFixed(2)).toLocaleString('pt-BR') + '×';
    draw();
    announce();
  }
  function home() {
    yaw = initialYaw;
    pitch = current.kind === 'plant' || isWhole() ? .25 :
      current.group === 'flores' || current.group === 'insetos' ? .86 : .41;
    setZoom(1);
  }
  function meshFor(item, fullPlant = false) {
    if (item.model) {
      if (!architecture) architecture = D.buildCatalogArchitecture();
      return architecture(item.model.id, item.model.yaw);
    }
    if (!item.living) return null;
    return D.buildLivingMesh(item.living, {
      ...options.scene(), whole: fullPlant, parsePins: Lote.parsePlantPins, pinIndex: item.pinIndex
    });
  }
  const months = 'Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez'.split(' ');
  const monthLabel = value => months[value % 12] + ' ' + Math.floor(value / 12);
  const metres = n => n.toFixed(2).replace('.', ',') + ' m';
  function ageLabel(total) {
    const years = Math.floor(total / 12), rest = total % 12;
    return [years && years + (years === 1 ? ' ano' : ' anos'),
      rest && rest + (rest === 1 ? ' mês' : ' meses')].filter(Boolean).join(' e ') || 'Plantio';
  }

  function growthMesh() {
    const { value, end } = timeline;
    const scene = options.scene();
    const mesh = plantSample(timeline, value, scene, D, Lote);
    if (!mesh) return null;
    // Use a single mature frame so a seedling never fills the viewport just
    // because its bounding box is small. Retain no extra vertex buffers.
    if (timeline.fixed || timeline.started) {
      if (!timeline.frame) {
        const { center, span } = value === end ? mesh : plantSample(timeline, end, scene, D, Lote);
        timeline.frame = { center, span };
      }
      if (timeline.fixed) Object.assign(mesh, timeline.frame);
      else {
        // Pull back more slowly than the plant grows. Even the youngest
        // specimen gets at least a third of its fitted size on small screens.
        const ratio = Math.sqrt(timeline.frame.span / mesh.span);
        mesh.span *= Math.max(1, Math.min(3, ratio));
      }
    }
    const { growth: tree, season } = mesh;
    const measured = value === tree.referenceYear * 12 + 11;
    const seasonIndex = Math.floor(((value + 1) % 12) / 3);
    seasons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === seasonIndex)));
    model.dataset.season = seasonIndex;
    const phase = season.flowers && tree.fruitingIntensity ? 'Floração' :
      !season.leafFraction ? 'Sem folhas' : season.autumnTint ? 'Folhas de outono' : '';
    caption.textContent = [seasons[seasonIndex].textContent, phase].filter(Boolean).join(' · ');
    date.textContent = monthLabel(value);
    age.textContent = ageLabel(tree.ageMonths) + ' · ' + tree.stageLabel;
    const estimate = measured && tree.measuredHeightM !== null ? '' : '≈ ';
    height.textContent = estimate + metres(tree.heightM);
    mesh.heightLabel = estimate + (tree.heightM < 1 ? Math.round(tree.heightM * 100) + ' cm' : metres(tree.heightM));
    diameter.textContent = (measured && tree.measuredCrownDiameterM !== null ? '' : '≈ ') + metres(tree.crownDiameterM);
    slider.value = value;
    slider.setAttribute('aria-valuetext', [date.textContent, caption.textContent, age.textContent,
      'altura ' + height.textContent, 'diâmetro da copa ' + diameter.textContent].join(' · '));
    fixed.setAttribute('aria-pressed', String(!!timeline.fixed));
    return mesh;
  }

  function stopGrowth() {
    clearInterval(timer);
    timer = null;
    play.setAttribute('aria-pressed', 'false');
    play.textContent = timeline && timeline.value === timeline.end ? '↺ Rever' :
      timeline?.started && timeline.value !== timeline.start ? '▶ Retomar' : '▶ Crescer';
  }
  function seek(value, playing = false) {
    timeline.started = true;
    timeline.value = value;
    if (!playing || value >= timeline.end) stopGrowth();
    renderer.upload(growthMesh());
    draw();
    if (!timer) announce();
  }
  play.addEventListener('click', () => {
    if (timer) {
      stopGrowth();
      announce();
      return;
    }
    if (!timeline.started || timeline.value === timeline.end) seek(timeline.start);
    play.textContent = 'Ⅱ Pausar';
    play.setAttribute('aria-pressed', 'true');
    timer = setInterval(() => seek(timeline.value + 1, true), 240);
    announce();
  });
  slider.addEventListener('input', () => seek(slider.valueAsNumber));
  survey.addEventListener('click', () => seek(timeline.survey));
  get('start').addEventListener('click', () => seek(timeline.start));
  get('end').addEventListener('click', () => seek(timeline.end));
  for (const button of seasons) {
    button.addEventListener('click', () => {
      const value = timeline.value - timeline.value % 12 + Number(button.dataset.month) - 1;
      seek(value < timeline.start ? value + 12 : value);
    });
  }
  fixed.addEventListener('click', () => {
    timeline.fixed = !timeline.fixed;
    renderer.upload(growthMesh());
    draw();
    announce();
  });

  function updateMesh() {
    timeline = plantTimeline(current, isWhole(), options.scene(), D, Lote);
    stopGrowth();
    delete model.dataset.season;
    if (timeline) {
      slider.min = timeline.start;
      slider.max = timeline.end;
      for (const button of seasons) {
        button.disabled = timeline.end - 12 + Number(button.dataset.month) < timeline.start;
      }
    }
    const mesh = timeline ? growthMesh() : meshFor(current, isWhole());
    if (mesh && !renderer) renderer = makeRenderer();
    ready = !!(renderer && mesh);
    get('model').hidden = !ready && !get('original').hidden;
    get('error').hidden = ready;
    get('error').textContent = mesh ? 'WebGL indisponível' : current.living ?
      'Planta ainda não disponível no ano selecionado' : 'Registro fotográfico · sem modelo 3D';
    ruler.hidden = true;
    canvas.hidden = scale.hidden = get('controls').hidden = !ready;
    get('caption').hidden = !ready;
    growth.hidden = !ready || !timeline;
    if (!growth.hidden) {
      const tree = mesh.growth;
      const records = [tree.measuredHeightM !== null && 'altura ' + metres(tree.measuredHeightM),
        tree.measuredCrownDiameterM !== null && 'Ø da copa ' + metres(tree.measuredCrownDiameterM)].filter(Boolean);
      timeline.survey = tree.referenceYear * 12 + 11;
      survey.hidden = !records.length || timeline.survey > timeline.end;
      survey.textContent = 'Ver medição';
      reference.textContent = ['Plantio em ' + monthLabel(timeline.start) + (timeline.monthKnown ? '' : ' (mês estimado)'),
        records.length && 'Medição de ' + tree.referenceYear, ...records, '≈ estimativa'].filter(Boolean).join(' · ');
    }
    if (!timeline) caption.textContent = isWhole() ? 'Planta inteira' :
      current.kind === 'bio' && current.model ? current.model.label : 'Modelo 3D';
    get('message').hidden = !get('model').hidden;
    get('message').textContent = get('error').textContent;
    if (ready) {
      renderer.upload(mesh);
      home();
    } else announce();
    syncSpin();
  }
  function rotate(dx,dy) {
    if (spinning) setSpin(false);
    yaw += dx;
    pitch = Math.max(-1.55, Math.min(1.55, pitch+dy));
    draw();
  }
  canvas.addEventListener('pointerdown', e => {
    if (drag) return;
    canvas.setPointerCapture(e.pointerId);
    drag = e;
    if (spinning) setSpin(false);
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag || drag.pointerId !== e.pointerId) return;
    rotate((drag.clientX-e.clientX)*.015, (e.clientY-drag.clientY)*.015);
    drag = e;
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.addEventListener('keydown', e => {
    const steps = { ArrowLeft:[.2,0], ArrowRight:[-.2,0], ArrowUp:[0,.2], ArrowDown:[0,-.2] };
    if (!steps[e.key]) return;
    e.preventDefault();
    rotate(...steps[e.key]);
  });
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    stopGrowth();
    growth.hidden = true;
    renderer = null;
    ruler.hidden = true;
    ready = false;
    syncSpin();
  });
  canvas.addEventListener('webglcontextrestored', () => { if (dialog.open && current) updateMesh(); });
  new ResizeObserver(draw).observe(canvas);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopGrowth();
    syncSpin();
  });
  motion.addEventListener('change', () => {
    if (motion.matches) {
      stopGrowth();
      setSpin(false);
    }
  });
  spin.addEventListener('click', () => setSpin(!spinning));
  get('in').addEventListener('click', () => setZoom(zoom * 1.5));
  get('out').addEventListener('click', () => setZoom(zoom / 1.5));
  reset.addEventListener('click', home);
  whole.addEventListener('click', () => {
    whole.setAttribute('aria-pressed', String(!isWhole()));
    whole.textContent = isWhole() ? 'Ver detalhe' : 'Planta inteira';
    updateMesh();
  });
  get('close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    stopGrowth();
    timeline = null;
    cancelAnimationFrame(frame);
    architecture = index = current = selected = drag = options = null;
    ready = false;
    list.replaceChildren();
    group.replaceChildren();
  });
  visit.addEventListener('click', () => {
    const { kind, row, point, id, title, target, pinIndex } = current;
    dialog.close();
    options.visit({ kind, raw: row, id: target?.id || id, title: target?.label || title,
      pinIndex, hasCoords: true, x: point.x, y: point.y });
  });
  photo.addEventListener('error', () => {
    photo.hidden = true;
    get('missing').hidden = false;
  });

  function select(item, button) {
    current = item;
    if (selected) {
      selected.removeAttribute('aria-current');
      selected.tabIndex = -1;
    }
    selected = button;
    button.setAttribute('aria-current', 'true');
    button.tabIndex = 0;
    button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const { row, photo: reference } = item;
    const plant = item.kind === 'plant';
    whole.hidden = !item.detail;
    whole.textContent = 'Planta inteira';
    whole.setAttribute('aria-pressed', 'false');
    get('name').textContent = item.title;
    get('species').textContent = [row.nome_cientifico, row.familia].filter(Boolean).join(' · ') || item.category;
    get('stage').textContent = plant ? item.category :
      row.estagio_qualificacao || item.place || '';
    get('notes').textContent = plant ? row.origem || '' :
      row.papel_ecologico || '';
    get('location').textContent = item.kind === 'structure' ? reference?.nome_popular || '' : item.place;
    const hasPhoto = localImage(reference?.foto_url);
    get('original').hidden = !hasPhoto;
    get('missing').hidden = true;
    photo.hidden = !hasPhoto;
    if (hasPhoto) {
      get('date').hidden = !reference.data_registro;
      get('date').textContent = (reference.data_registro || '').split('-').reverse().join('/');
      photo.alt = reference.nome_popular;
      photo.src = reference.foto_url;
    } else photo.removeAttribute('src');
    visit.hidden = !item.point;
    visit.textContent = item.target && item.target.id !== item.id ? 'Ver estrutura ↗' : 'Ver no lote ↗';
    updateMesh();
  }
  function showItems(id) {
    const term = normalize(search.value);
    const matches = index.items.filter(item => {
      const included = categoryId === 'all' || item.group === categoryId ||
        (categoryId === 'models' && item.hasModel) || (categoryId === 'photos' && !item.hasModel);
      return included && item.search.includes(term);
    });
    const target = matches.find(item => item.id === id) || matches[0];
    list.replaceChildren();
    get('main').hidden = !target;
    get('empty').hidden = !!target;
    if (!target) {
      stopGrowth();
      timeline = null;
      ready = false;
      current = null;
      syncSpin();
      status.textContent = get('empty').textContent;
      return;
    }
    let active;
    const results = document.createDocumentFragment();
    for (const item of matches) {
      const button = document.createElement('button');
      button.type = 'button';
      button.tabIndex = -1;
      if (localImage(item.photo?.thumb_url)) {
        const image = document.createElement('img');
        image.alt = '';
        image.loading = 'lazy';
        image.src = item.photo.thumb_url;
        button.append(image);
      } else {
        const symbol = document.createElement('span');
        symbol.className = 'lc-symbol';
        symbol.setAttribute('aria-hidden', 'true');
        symbol.textContent = item.kind === 'plant' ? item.title.slice(0,2).toUpperCase() : '3D';
        button.append(symbol);
      }
      const label = document.createElement('span');
      label.textContent = item.title;
      const category = document.createElement('small');
      category.textContent = !item.hasModel ? 'Somente foto' : item.category;
      label.append(category);
      button.append(label);
      button.addEventListener('click', () => select(item,button));
      results.appendChild(button);
      if (item === target) active = button;
    }
    list.appendChild(results);
    select(target, active);
  }
  function moveFocus(e) {
    const selected = e.target, container = e.currentTarget;
    if (selected.parentElement !== container) return;
    const next = { ArrowUp: selected.previousElementSibling, ArrowLeft: selected.previousElementSibling,
      ArrowDown: selected.nextElementSibling, ArrowRight: selected.nextElementSibling,
      Home: container.firstElementChild, End: container.lastElementChild }[e.key];
    if (!next || !next.focus) return;
    e.preventDefault();
    next.focus();
    next.click();
  }
  list.addEventListener('keydown', moveFocus);
  group.addEventListener('keydown', moveFocus);
  search.addEventListener('input', () => showItems());

  // Compact names for the rail. Each specimen is resolved against the live
  // inventory so an imported replacement still gets a representative icon.
  const samples = {
    all: ['Tudo', 'dome'],
    flores: ['Flores', 'girassol-aframe'],
    frutos: ['Frutos', 'fruto-tangerina-ponkan'],
    structures: ['Estruturas', 'main-house'],
    objects: ['Objetos', 'digital-piano-88'],
    insetos: ['Insetos', 'mariposa-imperial'],
    fauna: ['Fauna', 'fauna-tucano-bico-verde'],
    fungos: ['Fungos', 'fungo-chapeu-estriado'],
    hortalicas: ['Horta', 'horta-babosa-aloe'],
    marcenaria: ['Marcenaria', 'atelie-ukulele-bambu-artesanal'],
    construcoes: ['Construções', 'atelie-fachada-espinha-peixe'],
    'plant-citricas': ['Cítricas', 'tangerina-ponkan'],
    'plant-rosaceas-temperadas': ['Temperadas', 'pessego-branco'],
    'plant-madeireiras-palmeiras-nozes': ['Matrizes', 'palmeira-azul'],
    'plant-viticultura': ['Videiras', 'uva-1-isabel'],
    'plant-tropicais-subtropicais': ['Tropicais', 'manga-2022'],
    'plant-nativas-mata-atlantica-cerrado': ['Nativas', 'jabuticaba-preta'],
    'plant-especiarias-estimulantes': ['Especiarias', 'cardamomo'],
    'plant-amazonicas-sombreadas': ['Amazônicas', 'cacau'],
    'plant-pequenas-frutas-berries': ['Berries', 'framboesa-autumn-bliss'],
    'plant-bananeiras-musaceas': ['Bananeiras', 'banana-maca'],
    models: ['Com 3D', 'miter-saw'],
    photos: ['Só fotos', 'horta-beterraba-domo']
  };
  function chooseGroup(button, id) {
    categoryId = button.dataset.group;
    for (const control of group.children) {
      control.tabIndex = control === button ? 0 : -1;
      control.setAttribute('aria-pressed', String(control === button));
    }
    search.value = '';
    showItems(id || samples[categoryId]?.[1]);
    button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    status.textContent = button.title + ' · ' + status.textContent;
    updateArrows();
  }
  const prev = get('prev'), next = get('next');
  function updateArrows() {
    prev.disabled = group.scrollLeft <= 1;
    next.disabled = group.scrollLeft + group.clientWidth >= group.scrollWidth - 1;
  }
  for (const arrow of [prev, next]) {
    arrow.addEventListener('click', () => group.scrollBy({
      left: (arrow === prev ? -1 : 1) * Math.max(90, group.clientWidth - 85),
      behavior: motion.matches ? 'instant' : 'smooth'
    }));
  }
  group.addEventListener('scroll', updateArrows, { passive: true });
  new ResizeObserver(updateArrows).observe(group);

  function buildRail(id) {
    const count3d = index.items.filter(item => item.hasModel).length;
    const filters = [
      { id: 'all', label: 'Todas as categorias', count: index.items.length },
      ...index.groups.values(),
      { id: 'models', label: 'Com modelo 3D', count: count3d },
      { id: 'photos', label: 'Somente foto', count: index.items.length - count3d }
    ];
    const order = Object.keys(samples);
    filters.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    const initial = index.items.find(r => r.id === id)?.group || 'all';
    const sheet = [];
    let active;
    group.replaceChildren();
    if (!renderer) renderer = makeRenderer();
    for (const category of filters) {
      if (!category.count) continue;
      const [label, sample] = samples[category.id] || [category.label];
      const item = index.items.find(entry => entry.id === sample) ||
        index.items.find(entry => entry.group === category.id && entry.hasModel) ||
        index.items.find(entry => entry.group === category.id);
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.group = category.id;
      button.title = category.label + ' · ' + category.count;
      button.setAttribute('aria-label', category.label === label ? button.title : label + ' · ' + button.title);
      const mesh = renderer && item && meshFor(item);
      const icon = document.createElement(mesh ? 'canvas' : 'img');
      icon.setAttribute('aria-hidden', 'true');
      if (mesh) {
        const tilt = ['flores','insetos'].includes(item.group) ? .9 : .36;
        sheet.push({ mesh, icon, tilt });
      } else {
        icon.alt = '';
        if (localImage(item?.photo?.thumb_url)) icon.src = item.photo.thumb_url;
      }
      const count = document.createElement('span');
      count.textContent = category.count;
      button.append(icon, label, count);
      button.addEventListener('click', () => chooseGroup(button));
      group.append(button);
      if (category.id === initial) active = button;
    }
    if (sheet.length) renderer.miniatures(sheet);
    chooseGroup(active, id);
  }

  window.LoteCatalog = {
    open(config, id) {
      options = config;
      index = catalogIndex(options, D, Lote, window.LoteNature);
      spinning = !motion.matches && !options.scene().paused;
      dialog.showModal();
      buildRail(id);
    }
  };
})();
