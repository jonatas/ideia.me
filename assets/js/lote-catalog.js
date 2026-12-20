// Single, on-demand WebGL preview. No animation loop or requests for remote media.
(function () {
  'use strict';
  const D = window.LoteDiorama3D;
  const Lote = window.LoteManager;
  const dialog = document.getElementById('lote-catalog');
  const get = key => dialog.querySelector('#lc-' + key);
  const canvas = get('canvas'), scale = get('scale'), status = get('status');
  const photo = get('photo'), list = get('list'), groups = dialog.querySelectorAll('[data-group]');
  const whole = get('whole'), visit = get('visit'), reset = get('reset');
  let renderer, current, options, yaw, pitch, zoom, drag, initialYaw = 0;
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
        if(abs(m-4.)<.5 || abs(m-7.)<.5){
          vec4 tex=texture2D(leaves,c.rg);
          if(tex.a<.34) discard;
          pigment=tex.rgb/tex.a*(m<4.5 ? c.b : 1.);
        }
        vec3 light=normalize(vec3(-.48,.86,.62));
        float key=dot(normalize(n),light);
        gl_FragColor=vec4(pigment*(.76+.39*key),1.);
      }`);
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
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
    let center, span, count;
    return {
      upload(mesh) {
        initialYaw = mesh.yaw;
        center = mesh.center;
        span = mesh.span;
        count = mesh.triangles.length / 11;
        gl.bufferData(gl.ARRAY_BUFFER, mesh.triangles, gl.STATIC_DRAW);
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
        const maxMm = Math.min(width*.42, 104) * metres * 1000;
        const unit = 10 ** Math.floor(Math.log10(maxMm));
        const mm = Math.round([5,2,1].find(n => n*unit <= maxMm) * unit);
        scale.style.width = mm / (metres * 1000) + 'px';
        scale.textContent = mm >= 1000 ? mm/1000+' m' : mm >= 10 ? mm/10+' cm' : mm+' mm';
      }
    };
  }

  function draw() {
    if (dialog.open && renderer) renderer.draw();
  }
  function announce() {
    status.textContent = [current.nome_popular, isWhole() ? 'Planta inteira' : 'Detalhe', reset.textContent].join(' · ');
  }
  function setZoom(value) {
    zoom = Math.max(.25, Math.min(8, value));
    reset.textContent = Number(zoom.toFixed(2)).toLocaleString('pt-BR') + '×';
    draw();
    announce();
  }
  function home() {
    yaw = initialYaw;
    pitch = isWhole() ? .25 : current.grupo_id === 'flores' ? .86 : .41;
    setZoom(1);
  }
  function updateMesh() {
    if (!renderer) renderer = makeRenderer();
    get('error').hidden = !!renderer;
    if (renderer) renderer.upload(D.buildSpecimenMesh(current, {
      ...options.scene(), whole: isWhole(), parsePins: Lote.parsePlantPins
    }));
    canvas.setAttribute('aria-label', current.nome_popular + (isWhole() ? ', planta inteira' : ', detalhe em 3D'));
    home();
  }
  function rotate(dx,dy) {
    yaw += dx;
    pitch = Math.max(-1.55, Math.min(1.55, pitch+dy));
    draw();
  }
  canvas.addEventListener('pointerdown', e => {
    if (drag) return;
    canvas.setPointerCapture(e.pointerId);
    drag = e;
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
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); renderer = null; });
  canvas.addEventListener('webglcontextrestored', () => { if (dialog.open) updateMesh(); });
  new ResizeObserver(draw).observe(canvas);
  get('in').addEventListener('click', () => setZoom(zoom * 1.5));
  get('out').addEventListener('click', () => setZoom(zoom / 1.5));
  reset.addEventListener('click', home);
  whole.addEventListener('click', () => {
    whole.setAttribute('aria-pressed', String(!isWhole()));
    updateMesh();
  });
  get('close').addEventListener('click', () => dialog.close());
  visit.addEventListener('click', () => {
    dialog.close();
    options.visit(current);
  });
  photo.addEventListener('error', () => {
    photo.hidden = true;
    get('missing').hidden = false;
  });

  const localImage = path => /^\/images\/lote\/[\w/-]+\.(jpe?g|webp|png)$/i.test(path);
  function select(row, button) {
    current = row;
    for (const item of list.children) item.setAttribute('aria-current', String(item === button));
    button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const host = options.scene().plants.find(p => p.id === row.planta_id);
    whole.textContent = host ? 'Planta · ' + options.scene().year : 'Planta inteira';
    get('name').textContent = row.nome_popular;
    get('species').textContent = [row.nome_cientifico,row.familia].filter(Boolean).join(' · ');
    get('stage').textContent = row.estagio_qualificacao;
    get('notes').textContent = row.papel_ecologico;
    get('location').textContent = [host && host.nome_popular,row.local_lote].filter(Boolean).join(' · ');
    get('date').textContent = (row.data_registro || '').split('-').reverse().join('/');
    photo.alt = row.nome_popular + ' no lote';
    photo.hidden = !localImage(row.foto_url);
    get('missing').hidden = !photo.hidden;
    if (!photo.hidden) photo.src = row.foto_url;
    visit.hidden = !Lote.hasValidCoords(row);
    whole.setAttribute('aria-pressed', 'false');
    updateMesh();
  }
  function showGroup(group, id) {
    list.replaceChildren();
    const rows = options.records();
    let target;
    for (const tab of groups) {
      tab.setAttribute('aria-pressed', String(tab.dataset.group === group));
      tab.querySelector('span').textContent = rows.filter(r => r.grupo_id === tab.dataset.group).length;
    }
    for (const row of rows.filter(r => r.grupo_id === group)) {
      const button = document.createElement('button');
      button.type = 'button';
      const image = document.createElement('img');
      image.alt = '';
      image.loading = 'lazy';
      if (localImage(row.thumb_url)) image.src = row.thumb_url;
      button.append(image, row.nome_popular);
      button.addEventListener('click', () => select(row,button));
      list.appendChild(button);
      if (!target || row.id === id) target = { row, button };
    }
    if (target) select(target.row, target.button);
  }
  for (const tab of groups) tab.addEventListener('click', () => showGroup(tab.dataset.group));
  window.LoteCatalog = {
    open(config, id) {
      options = config;
      const row = options.records().find(r => r.id === id);
      dialog.showModal();
      showGroup(row && row.grupo_id === 'frutos' ? 'frutos' : 'flores', id);
    }
  };
})();
