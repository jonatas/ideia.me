// Index metadata up front. Generate geometry only when a record is selected.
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
    function group(id, label, section) {
      groups.set(id, { id, label, section, count: 0 });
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
    group('structures', 'Estruturas', 'Lote');
    group('objects', 'Objetos e instrumentos', 'Lote');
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
    for (const g of Lote.BIODIVERSITY_GROUPS) group(g.id, g.label, 'Biodiversidade');
    for (const row of records) {
      if (!groups.has(row.grupo_id)) group(row.grupo_id, row.grupo_id, 'Biodiversidade');
      const detail = ['flores', 'frutos'].includes(row.grupo_id);
      const host = plants.find(p => p.id === row.planta_id);
      if (host && !byPlant.has(host.id)) byPlant.set(host.id, row);
      const model = models.get(row.id) ||
        (row.grupo_id === 'construcoes' && row.id.startsWith('atelie-') && structures.find(s => s.id === 'atelie'));
      add({ group: row.grupo_id, kind: 'bio', id: row.id, row, title: row.nome_popular,
        photo: row, model, detail, host, living: detail || nature.kindOf(row) || host,
        point: Lote.parsePlantPins(row)[0] || (host && Lote.parsePlantPins(host)[0]),
        place: [host && host.nome_popular, row.local_lote].filter(Boolean).join(' · ') });
    }
    for (const row of plants) {
      const id = 'plant-' + row.categoria_id;
      if (!groups.has(id)) group(id, options.categories[row.categoria_id]?.nome_categoria || row.categoria_id, 'Plantas');
      const pins = Lote.parsePlantPins(row);
      for (const point of pins.length ? pins : [null]) {
        const pinIndex = point ? point.index : 0;
        const title = row.nome_popular + (pins.length > 1 ? ' #' + (pinIndex + 1) : '');
        add({ group: id, kind: 'plant', id: row.id, row, title, living: true, point, pinIndex,
          photo: byPlant.get(row.id), place: row.secao_lote });
      }
    }
    return { items, groups };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { catalogIndex };
    return;
  }
  const D = window.LoteDiorama3D;
  const Lote = window.LoteManager;
  const dialog = document.getElementById('lote-catalog');
  const get = key => dialog.querySelector('#lc-' + key);
  const canvas = get('canvas'), scale = get('scale'), status = get('status');
  const photo = get('photo'), list = get('list'), group = get('group'), search = get('search');
  const whole = get('whole'), visit = get('visit'), reset = get('reset'), spin = get('spin');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let renderer, architecture, current, options, index, yaw, pitch, zoom, drag, selected;
  let initialYaw = 0, ready = false, spinning = false, frame, previous;
  const isWhole = () => whole.getAttribute('aria-pressed') === 'true';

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
    let center, span, count, lines, lastScale;
    return {
      upload(mesh) {
        initialYaw = mesh.yaw;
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
        const metres = span / zoom / Math.min(width, height);
        const x = metres * width / 2, y = metres * height / 2;
        const direction = [Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), Math.cos(yaw)*Math.cos(pitch)];
        const eye = center.map((v,i) => v + direction[i]*span*3);
        const view = D.mat4LookAt(eye, center, [0,1,0]);
        const projection = D.mat4Ortho(-x,x,-y,y,.001,span*6);
        gl.uniformMatrix4fv(matrix, false, D.mat4Multiply(projection, view));
        gl.drawArrays(gl.TRIANGLES, 0, count);
        if (lines) gl.drawArrays(gl.LINES, count, lines);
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
  function meshFor(item) {
    if (item.model) {
      if (!architecture) architecture = D.buildCatalogArchitecture();
      return architecture(item.model.id, item.model.yaw);
    }
    if (!item.living) return null;
    const row = item.kind === 'bio' && !item.detail && item.host ? item.host : item.row;
    return D.buildLivingMesh(row, {
      ...options.scene(), whole: isWhole(), parsePins: Lote.parsePlantPins, pinIndex: item.pinIndex
    });
  }
  function updateMesh() {
    const mesh = meshFor(current);
    if (mesh && !renderer) renderer = makeRenderer();
    ready = !!(renderer && mesh);
    get('model').hidden = !ready && !get('original').hidden;
    get('error').hidden = ready;
    get('error').textContent = mesh ? 'WebGL indisponível' : current.living ?
      'Planta ainda não disponível no ano selecionado' : 'Registro fotográfico · sem modelo 3D';
    canvas.hidden = scale.hidden = get('controls').hidden = !ready;
    get('caption').hidden = !ready;
    get('caption').textContent = isWhole() ? 'Planta inteira' :
      current.kind === 'bio' && current.model ? current.model.label : 'Modelo 3D';
    get('message').hidden = !get('model').hidden;
    get('message').textContent = get('error').textContent;
    if (ready) {
      renderer.upload(mesh);
      canvas.setAttribute('aria-label', current.title + ' · ' + get('caption').textContent);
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
    renderer = null;
    ready = false;
    syncSpin();
  });
  canvas.addEventListener('webglcontextrestored', () => { if (dialog.open && current) updateMesh(); });
  new ResizeObserver(draw).observe(canvas);
  document.addEventListener('visibilitychange', syncSpin);
  motion.addEventListener('change', () => { if (motion.matches) setSpin(false); });
  spin.addEventListener('click', () => setSpin(!spinning));
  get('in').addEventListener('click', () => setZoom(zoom * 1.5));
  get('out').addEventListener('click', () => setZoom(zoom / 1.5));
  reset.addEventListener('click', home);
  whole.addEventListener('click', () => {
    whole.setAttribute('aria-pressed', String(!isWhole()));
    updateMesh();
  });
  get('close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    cancelAnimationFrame(frame);
    architecture = index = current = selected = drag = options = null;
    ready = false;
    list.replaceChildren();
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
    whole.textContent = item.host ? 'Planta · ' + options.scene().year : 'Planta inteira';
    whole.setAttribute('aria-pressed', 'false');
    get('name').textContent = item.title;
    get('species').textContent = [row.nome_cientifico, row.familia].filter(Boolean).join(' · ') || item.category;
    get('stage').textContent = plant ? [item.category, options.scene().year].join(' · ') :
      row.estagio_qualificacao || item.place || '';
    get('notes').textContent = plant ? [row.plantio && 'Plantio em ' + row.plantio, row.origem].filter(Boolean).join(' · ') :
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
      const included = group.value === 'all' || item.group === group.value ||
        (group.value === 'models' && item.hasModel) || (group.value === 'photos' && !item.hasModel);
      return included && item.search.includes(term);
    });
    const target = matches.find(item => item.id === id) || matches[0];
    list.replaceChildren();
    get('main').hidden = !target;
    get('empty').hidden = !!target;
    if (!target) {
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
  list.addEventListener('keydown', e => {
    if (!selected) return;
    const next = { ArrowUp: selected.previousElementSibling, ArrowLeft: selected.previousElementSibling,
      ArrowDown: selected.nextElementSibling, ArrowRight: selected.nextElementSibling,
      Home: list.firstElementChild, End: list.lastElementChild }[e.key];
    if (!next || !next.focus) return;
    e.preventDefault();
    next.focus();
    next.click();
  });
  group.addEventListener('change', () => { search.value = ''; showItems(); });
  search.addEventListener('input', () => showItems());
  window.LoteCatalog = {
    open(config, id) {
      options = config;
      index = catalogIndex(options, D, Lote, window.LoteNature);
      const count3d = index.items.filter(item => item.hasModel).length;
      group.replaceChildren(
        new Option('Todas as categorias (' + index.items.length + ')', 'all'),
        new Option('Com modelo 3D (' + count3d + ')', 'models'),
        new Option('Somente foto (' + (index.items.length - count3d) + ')', 'photos')
      );
      const sections = new Map();
      for (const category of index.groups.values()) {
        if (!category.count) continue;
        if (!sections.has(category.section)) {
          const section = document.createElement('optgroup');
          section.label = category.section;
          sections.set(category.section, section);
          group.append(section);
        }
        sections.get(category.section).append(new Option(category.label + ' (' + category.count + ')', category.id));
      }
      group.value = index.items.find(r => r.id === id)?.group || 'all';
      search.value = '';
      spinning = !motion.matches && !options.scene().paused;
      dialog.showModal();
      showItems(id);
    }
  };
})();
