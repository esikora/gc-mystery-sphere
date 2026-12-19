/* Gib Dir die Kugel – Analyse-Seite. Benötigt three.js r128 + OrbitControls (vendor/). */
(function () {
  'use strict';

  // ---------- Daten ----------
  const COL = { weiss: '#ffffff', dgrau: '#323232', dgruen: '#145524', gelbgruen: '#b4fc14', rot: '#f30000', orange: '#f5a900', blau: '#4b4aef' };
  const NAME = { weiss: 'weiß', dgrau: 'dunkelgrau', dgruen: 'dunkelgrün', gelbgruen: 'gelbgrün', rot: 'rot', orange: 'orange', blau: 'blau' };
  const DIGIT = { weiss: 9, dgrau: 0, dgruen: 5, gelbgruen: 4, rot: 2, orange: 3, blau: 6 }; // Widerstandsfarbcode
  const LIGHT_TEXT = { weiss: 1, gelbgruen: 1, orange: 1 };
  const SPHERES = {
    alt: {
      A: ['dgruen', 'dgrau', 'blau', 'weiss'], B: ['rot', 'orange', 'dgrau', 'weiss'], C: ['gelbgruen', 'weiss', 'blau', 'orange'],
      D: ['dgruen', 'dgrau', 'weiss', 'rot'], E: ['rot', 'weiss', 'blau', 'weiss'], F: ['weiss', 'blau', 'weiss', 'blau']
    },
    neu: {
      A: ['rot', 'weiss', 'orange', 'weiss'], B: ['weiss', 'blau', 'weiss', 'rot'], C: ['dgrau', 'dgruen', 'blau', 'weiss'],
      D: ['rot', 'orange', 'weiss', 'blau'], E: ['gelbgruen', 'weiss', 'blau', 'weiss'], F: ['dgrau', 'dgruen', 'weiss', 'rot']
    }
  };
  // GIF-Bildnummer (1-basiert) des ersten Sequenzbildes; GIF hat 20 Bilder
  const FRAMES = {
    alt: { first: 3, total: 20, extra: { 1: 'Einblendung', 2: 'Einblendung', 18: 'Ausblendung', 19: 'Ausblendung', 20: 'schwarz' } },
    neu: { first: 4, total: 20, extra: { 1: 'schwarz', 2: 'Einblendung', 3: 'Einblendung', 19: 'Ausblendung', 20: 'Ausblendung' } }
  };
  const G = 'ABCDEF';
  const WALK = 'ABCDEFEDCBCDEDC';
  const N = WALK.length;
  // Richtung des Schritts s -> s+1: L = rechter Nachbar kommt nach vorne
  const MOVE = Array.from({ length: N - 1 }, (_, s) => (((G.indexOf(WALK[s + 1]) - G.indexOf(WALK[s])) + 6) % 6 === 1 ? 'L' : 'R'));
  const RUNS = []; // {from,to,dir}
  MOVE.forEach((d, s) => { if (!RUNS.length || RUNS[RUNS.length - 1].dir !== d) RUNS.push({ from: s, to: s + 1, dir: d }); else RUNS[RUNS.length - 1].to = s + 1; });
  const STARTS = new Set(RUNS.map(r => r.from));
  const STOPS = new Set(RUNS.map(r => r.to));

  // ---------- Zustand ----------
  const st = {
    kugel: 'neu', step: 0, playing: null,
    vis: Object.fromEntries(Object.keys(COL).map(c => [c, true])),
    lat: 33, opacity: 1, lit: true, grey: false, lines: true, letters: true, bands: false, axis: true, ortho: false, digits: false,
    az: 0, el: 90, speed: 0.25, dir: 1, spinning: false, angle: 0
  };
  const $ = id => document.getElementById(id);

  // ---------- 3D ----------
  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0xffffff, 0.45));
  const sun = new THREE.DirectionalLight(0xffffff, 0.75); sun.position.set(-2, 3, 4); scene.add(sun);
  const ball = new THREE.Group(); scene.add(ball);      // Sequenz-Drehung um senkrechte Achse
  const spin = new THREE.Group(); ball.add(spin);       // Animation um frei wählbare Achse
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 2.9, 10), new THREE.MeshBasicMaterial({ color: 0xffe04a }));
  ball.add(rod);
  let ballTarget = 0;

  function axisV() {
    const a = st.az * Math.PI / 180 + Math.PI / 2, e = st.el * Math.PI / 180;
    return new THREE.Vector3(-Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).normalize();
  }
  function shade(hex) {
    const c = new THREE.Color(hex);
    if (!st.grey) return c;
    const l = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b; return new THREE.Color(l, l, l);
  }
  function labelSprite(text, size, fg) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const x = cv.getContext('2d');
    x.font = 'bold 84px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 12; x.strokeStyle = '#000'; x.strokeText(text, 64, 70); x.fillStyle = fg; x.fillText(text, 64, 70);
    const tex = new THREE.CanvasTexture(cv);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: true, depthWrite: false, transparent: true }));
    sp.scale.set(size, size, 1); sp.renderOrder = 10; return sp;
  }
  function onSphere(phi, latDeg, r) {
    const t = latDeg * Math.PI / 180;
    return new THREE.Vector3(-Math.cos(phi) * Math.cos(t) * r, Math.sin(t) * r, Math.sin(phi) * Math.cos(t) * r);
  }
  function lineMat() { return new THREE.LineBasicMaterial({ color: 0x000000 }); }

  function build() {
    while (spin.children.length) {
      const o = spin.children.pop();
      if (o.geometry) o.geometry.dispose();
      if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    }
    const S = SPHERES[st.kugel];
    const th = [0, 90 - st.lat, 90, 90 + st.lat, 180].map(d => d * Math.PI / 180);
    const transp = st.opacity < 1;
    G.split('').forEach((g, k) => {
      const phi0 = Math.PI / 2 + (k - 0.5) * Math.PI / 3;
      S[g].forEach((c, b) => {
        const geo = new THREE.SphereGeometry(1, 24, 20, phi0, Math.PI / 3, th[b], th[b + 1] - th[b]);
        const p = { color: shade(COL[c]), side: THREE.DoubleSide, transparent: transp, opacity: st.opacity, depthWrite: !transp };
        const m = new THREE.Mesh(geo, st.lit ? new THREE.MeshLambertMaterial(p) : new THREE.MeshBasicMaterial(p));
        m.visible = st.vis[c]; spin.add(m);
      });
      if (st.lines) {
        const pts = []; for (let i = 0; i <= 48; i++) pts.push(onSphere(phi0, 90 - 180 * i / 48, 1.003));
        spin.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat()));
      }
      const mid = phi0 + Math.PI / 6;
      if (st.letters) { const sp = labelSprite(g, 0.24, '#ffffff'); sp.position.copy(onSphere(mid, 0, 1.06)); spin.add(sp); }
      if (st.bands) {
        const centers = [(90 + (90 - st.lat)) / 2 + 0 * 0, st.lat / 2, -st.lat / 2, -(90 + st.lat) / 2];
        centers[0] = (90 + st.lat) / 2;
        centers.forEach((la, b) => { const sp = labelSprite(String(b + 1), 0.13, '#ffe04a'); sp.position.copy(onSphere(mid - 0.32, la, 1.04)); spin.add(sp); });
      }
    });
    if (st.lines) {
      [st.lat, 0, -st.lat].forEach(d => {
        const pts = []; for (let i = 0; i <= 96; i++) pts.push(onSphere(2 * Math.PI * i / 96, d, 1.003));
        spin.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat()));
      });
    }
    rod.visible = st.axis;
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axisV());
    spin.quaternion.setFromAxisAngle(axisV(), st.angle);
  }

  // Ansichten
  const DEG = Math.PI / 180;
  function dirFor(view) {
    const m = { front: [0, 10], top: [0, 89.9], bottom: [0, -89.9], left: [-90, 10], right: [90, 10], back: [180, 10], oblique: [-30, 45] }[view];
    const az = m[0] * DEG, el = m[1] * DEG;
    return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  }
  const views = [];
  function makeView(el, opts) {
    const r = new THREE.WebGLRenderer({ antialias: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.setClearColor(0x26282c);
    el.appendChild(r.domElement);
    const pc = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    const oc = new THREE.OrthographicCamera(-1.3, 1.3, 1.3, -1.3, 0.1, 100);
    const v = { el, r, pc, oc, cam: pc, dist: opts.dist, controls: null, fixed: opts.fixed };
    if (opts.up) { pc.up.copy(opts.up); oc.up.copy(opts.up); }
    pc.position.copy(dirFor(opts.view).multiplyScalar(opts.dist)); pc.lookAt(0, 0, 0);
    oc.position.copy(pc.position); oc.lookAt(0, 0, 0);
    if (!opts.fixed) { v.controls = new THREE.OrbitControls(pc, r.domElement); v.controls.addEventListener('change', syncZoom); }
    new ResizeObserver(() => sizeView(v)).observe(el);
    sizeView(v); views.push(v); return v;
  }
  function sizeView(v) {
    const w = v.el.clientWidth || 300, h = v.el.clientHeight || 300;
    v.r.setSize(w, h, false);
    v.pc.aspect = w / h; v.pc.updateProjectionMatrix();
    const s = 1.3 * (v.cam === v.oc ? v.pc.position.length() / 4.8 : 1);
    v.oc.left = -s * w / h; v.oc.right = s * w / h; v.oc.top = s; v.oc.bottom = -s; v.oc.updateProjectionMatrix();
  }
  const main = makeView($('vMain'), { view: 'front', dist: 4.8 });
  makeView($('vFront'), { view: 'front', dist: 4.9, fixed: true });
  makeView($('vTop'), { view: 'top', dist: 4.9, fixed: true, up: new THREE.Vector3(0, 0, -1) });
  makeView($('vBottom'), { view: 'bottom', dist: 4.9, fixed: true, up: new THREE.Vector3(0, 0, -1) });

  function setMainView(view) {
    const d = main.pc.position.length();
    main.pc.up.set(0, 1, 0);
    main.pc.position.copy(dirFor(view).multiplyScalar(d));
    main.controls.target.set(0, 0, 0); main.controls.update();
    applyOrtho();
  }
  function syncZoom() {
    $('zoom').value = main.pc.position.length().toFixed(2);
    if (main.cam === main.oc) applyOrtho();
  }
  function applyOrtho() {
    main.oc.position.copy(main.pc.position); main.oc.quaternion.copy(main.pc.quaternion); main.oc.up.copy(main.pc.up);
    sizeView(main);
  }

  // ---------- UI: Sequenz ----------
  function frameNo(s) { return FRAMES[st.kugel].first + s; }
  function frameSrc(k, f) { return 'frames/' + k + '-' + String(f).padStart(2, '0') + '.webp'; }
  function runOf(s) { return RUNS.findIndex(r => s >= r.from && s < r.to); }

  function chips() {
    $('chips').innerHTML = WALK.split('').map((g, s) => {
      const cls = ['chip', STARTS.has(s) ? 'start' : '', STOPS.has(s) ? 'stop' : ''].join(' ');
      const t = 'Bild ' + (s + 1) + ': ' + g + (s < N - 1 ? ', danach ' + MOVE[s] : ', Ende');
      return '<li><button class="' + cls + '" data-s="' + s + '" title="' + t + '"><b>' + (s + 1) + '</b><span>' + g + '</span></button></li>';
    }).join('');
    $('chips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(+b.dataset.s); });
  }

  function go(s) {
    st.step = Math.max(0, Math.min(N - 1, s));
    const g = G.indexOf(WALK[st.step]);
    let t = -g * Math.PI / 3;
    t += 2 * Math.PI * Math.round((ball.rotation.y - t) / (2 * Math.PI));
    ballTarget = t;
    render();
  }

  function render() {
    const s = st.step, k = st.kugel, g = WALK[s];
    document.querySelectorAll('#chips button').forEach(b => b.classList.toggle('on', +b.dataset.s === s));
    const r = runOf(s), next = s < N - 1 ? MOVE[s] : null;
    let info = 'Bild <b>' + (s + 1) + '/15</b> · vorne <b>' + g + '</b>';
    if (STARTS.has(s) && STOPS.has(s)) info += ' · Stopp und Richtungswechsel';
    else if (STARTS.has(s)) info += ' · Start';
    else if (STOPS.has(s)) info += ' · Stopp (Ende)';
    if (next) info += ' · nächster Schritt <b>' + next + '</b>';
    if (r >= 0) info += ' · Abschnitt ' + (r + 1) + ' (' + (RUNS[r].to - RUNS[r].from) + '×' + RUNS[r].dir + ')';
    $('seqInfo').innerHTML = info;
    const f = frameNo(s);
    $('still').src = frameSrc(k, f);
    $('stillCap').textContent = 'GIF-Bild ' + f + ' = Sequenz ' + (s + 1) + ', Ansicht ' + g;
    matrix(); sheetMark(); hud();
  }

  function hud() {
    $('hud').innerHTML = 'Kugel <b>' + st.kugel + '</b> · Sequenz ' + (st.step + 1) + ' · vorne <b>' + WALK[st.step] + '</b> (' +
      SPHERES[st.kugel][WALK[st.step]].map(c => NAME[c]).join(', ') + ')' + (st.spinning ? ' · rotiert' : '');
  }

  // ---------- Matrix ----------
  function matrix() {
    const S = SPHERES[st.kugel], fi = G.indexOf(WALK[st.step]);
    const near = new Set([(fi + 5) % 6, (fi + 1) % 6]);
    let h = '<thead><tr><th></th>' + G.split('').map((g, i) => '<th class="' + (i === fi ? 'front' : '') + '">' + g + '</th>').join('') + '</tr></thead><tbody>';
    for (let b = 0; b < 4; b++) {
      h += '<tr><th>Band ' + (b + 1) + '</th>' + G.split('').map((g, i) => {
        const c = S[g][b];
        const cls = i === fi ? 'front' : near.has(i) ? 'near' : '';
        const txt = st.digits ? '<b style="font-size:17px">' + DIGIT[c] + '</b><br>' + NAME[c] : NAME[c];
        return '<td class="' + cls + '" style="background:' + COL[c] + ';color:' + (LIGHT_TEXT[c] ? '#111' : '#fff') + '">' + txt + '</td>';
      }).join('') + '</tr>';
    }
    $('matrix').innerHTML = h + '</tbody>';
    placeFrame();
  }
  // Ein Rahmen über Band 1–4 der vorderen Spalte
  function placeFrame() {
    const fi = G.indexOf(WALK[st.step]), rows = $('matrix').tBodies[0].rows;
    const first = rows[0].cells[fi + 1], lastC = rows[rows.length - 1].cells[fi + 1];
    const box = $('matrix').parentElement.getBoundingClientRect(), a = first.getBoundingClientRect(), b = lastC.getBoundingClientRect();
    const pad = 2, f = $('mFrame').style;
    f.left = (a.left - box.left - pad) + 'px'; f.top = (a.top - box.top - pad) + 'px';
    f.width = (a.width + 2 * pad) + 'px'; f.height = (b.bottom - a.top + 2 * pad) + 'px';
  }
  new ResizeObserver(() => placeFrame()).observe($('matrix'));

  // ---------- Kontaktabzug ----------
  function sheet() {
    const k = st.kugel, F = FRAMES[k];
    let h = '';
    for (let f = 1; f <= F.total; f++) {
      const s = f - F.first, isSeq = s >= 0 && s < N;
      const cls = ['th', isSeq ? 'seq' : 'fade', isSeq && STARTS.has(s) ? 'start' : '', isSeq && STOPS.has(s) ? 'stop' : ''].join(' ');
      const cap = isSeq ? '<b>' + (s + 1) + ' · ' + WALK[s] + '</b> <small>GIF-Bild ' + f + (s < N - 1 ? ' · danach ' + MOVE[s] : ' · Ende') + '</small>'
        : '<small>GIF-Bild ' + f + ' · ' + (F.extra[f] || '') + '</small>';
      h += '<figure class="' + cls + '"' + (isSeq ? ' data-s="' + s + '" tabindex="0" role="button" aria-label="Zu Sequenzbild ' + (s + 1) + '"' : '') +
        '><img loading="lazy" src="' + frameSrc(k, f) + '" alt="GIF-Bild ' + f + '" width="600" height="451"><figcaption>' + cap + '</figcaption></figure>';
    }
    $('sheet').innerHTML = h;
    sheetMark();
  }
  function sheetMark() {
    document.querySelectorAll('#sheet .th').forEach(el => el.classList.toggle('cur', el.dataset.s !== undefined && +el.dataset.s === st.step));
  }
  $('sheet').addEventListener('click', e => { const el = e.target.closest('.th.seq'); if (el) go(+el.dataset.s); });
  $('sheet').addEventListener('keydown', e => { const el = e.target.closest('.th.seq'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(+el.dataset.s); } });

  // ---------- Original-GIF: einmal abspielen auf Klick ----------
  const GIF_MS = 17500; // Summe der Bilddauern (beide GIFs)
  const gif = { timer: null, t0: 0, raf: 0 };
  function gifPoster() { return frameSrc(st.kugel, FRAMES[st.kugel].first); }
  function gifStop() {
    clearTimeout(gif.timer); cancelAnimationFrame(gif.raf); gif.timer = null;
    $('gif').onload = null;
    $('gif').src = gifPoster();
    $('gifIcon').textContent = '▶'; $('gifBtn').setAttribute('aria-label', 'Original-GIF abspielen');
    $('gifBox').classList.remove('playing'); $('gifBox').classList.add('idle');
    $('gifProg').style.width = '0';
    $('gifCap').textContent = 'Original-GIF · klicken zum Abspielen (einmal, 17,5 s)';
  }
  function gifPlay() {
    // neue URL startet die Animation garantiert von vorn; die Datei hat keinen Schleifen-Block
    $('gif').src = 'img/kugel-' + st.kugel + '-einmal.gif?t=' + Date.now();
    $('gifIcon').textContent = '■'; $('gifBtn').setAttribute('aria-label', 'Original-GIF stoppen');
    $('gifBox').classList.add('playing'); $('gifBox').classList.remove('idle');
    $('gifCap').textContent = 'Original-GIF läuft · klicken zum Stoppen';
    gif.t0 = performance.now();
    const tick = () => { const p = Math.min(1, (performance.now() - gif.t0) / GIF_MS); $('gifProg').style.width = (p * 100) + '%'; if (p < 1) gif.raf = requestAnimationFrame(tick); };
    $('gif').onload = () => { gif.t0 = performance.now(); clearTimeout(gif.timer); gif.timer = setTimeout(gifStop, GIF_MS + 300); };
    gif.raf = requestAnimationFrame(tick);
    gif.timer = setTimeout(gifStop, GIF_MS + 2000);
  }
  function gifToggle() { if (gif.timer) gifStop(); else gifPlay(); }
  $('gifBox').addEventListener('click', e => { if (e.target.closest('#gifBtn')) return; gifToggle(); });
  $('gifBtn').addEventListener('click', gifToggle);

  // ---------- Bedienung ----------
  function setKugel(k) {
    st.kugel = k;
    $('kNeu').classList.toggle('on', k === 'neu'); $('kNeu').setAttribute('aria-pressed', k === 'neu');
    $('kAlt').classList.toggle('on', k === 'alt'); $('kAlt').setAttribute('aria-pressed', k === 'alt');
    gifStop();
    build(); sheet(); render();
  }
  $('kNeu').onclick = () => setKugel('neu');
  $('kAlt').onclick = () => setKugel('alt');

  function stopPlay() { clearInterval(st.playing); st.playing = null; $('sPlay').textContent = '⏵ Abspielen'; $('sPlay').classList.remove('on'); }
  $('sFirst').onclick = () => { stopPlay(); go(0); };
  $('sPrev').onclick = () => { stopPlay(); go(st.step - 1); };
  $('sNext').onclick = () => { stopPlay(); go(st.step + 1); };
  $('sPlay').onclick = () => {
    if (st.playing) { stopPlay(); return; }
    if (st.step >= N - 1) go(0);
    $('sPlay').textContent = '⏸ Pause'; $('sPlay').classList.add('on');
    st.playing = setInterval(() => { if (st.step >= N - 1) { stopPlay(); return; } go(st.step + 1); }, 1000);
  };
  document.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight') { stopPlay(); go(st.step + 1); }
    else if (e.key === 'ArrowLeft') { stopPlay(); go(st.step - 1); }
    else if (e.key === 'Home') { stopPlay(); go(0); }
  });

  // Farben
  $('colToggles').innerHTML = Object.keys(COL).map(c => '<button class="on" data-c="' + c + '"><span class="sw" style="background:' + COL[c] + '"></span>' + NAME[c] + '</button>').join('');
  $('colToggles').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const c = b.dataset.c; st.vis[c] = !st.vis[c]; b.classList.toggle('on', st.vis[c]); build(); });

  // Darstellung
  const opt = { oLit: 'lit', oGrey: 'grey', oLines: 'lines', oLetters: 'letters', oBands: 'bands', oAxis: 'axis' };
  Object.keys(opt).forEach(id => $(id).addEventListener('change', e => { st[opt[id]] = e.target.checked; build(); }));
  $('oOrtho').addEventListener('change', e => { main.cam = e.target.checked ? main.oc : main.pc; applyOrtho(); });
  $('oOpacity').addEventListener('input', e => { st.opacity = +e.target.value; build(); });
  $('oLat').addEventListener('input', e => { st.lat = +e.target.value; $('oLatV').textContent = st.lat + '°'; build(); });
  $('mDigits').addEventListener('change', e => { st.digits = e.target.checked; matrix(); });
  document.querySelectorAll('#presets [data-view]').forEach(b => b.onclick = () => setMainView(b.dataset.view));
  $('zoom').addEventListener('input', e => { main.pc.position.setLength(+e.target.value); main.controls.update(); applyOrtho(); });

  // Animation
  function setAxis(az, el) {
    st.az = az; st.el = el;
    $('axAz').value = az; $('axEl').value = el; $('axAzV').textContent = az + '°'; $('axElV').textContent = el + '°';
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axisV());
    spin.quaternion.setFromAxisAngle(axisV(), st.angle);
  }
  document.querySelectorAll('#axisPresets [data-ax]').forEach(b => b.onclick = () => { const [a, e] = b.dataset.ax.split(',').map(Number); setAxis(a, e); });
  $('axAz').addEventListener('input', e => setAxis(+e.target.value, st.el));
  $('axEl').addEventListener('input', e => setAxis(st.az, +e.target.value));
  $('spSpeed').addEventListener('input', e => { st.speed = +e.target.value; $('spSpeedV').textContent = st.speed.toFixed(2) + ' U/s'; });
  function setDir(d) { st.dir = d; $('spLeft').classList.toggle('on', d < 0); $('spRight').classList.toggle('on', d > 0); }
  $('spLeft').onclick = () => setDir(-1);
  $('spRight').onclick = () => setDir(1);
  $('spRun').onclick = () => { st.spinning = !st.spinning; $('spRun').textContent = st.spinning ? 'Stopp' : 'Start'; $('spRun').classList.toggle('on', st.spinning); hud(); };
  $('spReset').onclick = () => { st.spinning = false; st.angle = 0; $('spRun').textContent = 'Start'; $('spRun').classList.remove('on'); spin.quaternion.identity(); hud(); };

  // ---------- Schleife ----------
  let last = performance.now();
  function loop(t) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (t - last) / 1000); last = t;
    const d = ballTarget - ball.rotation.y;
    ball.rotation.y += Math.abs(d) < 0.002 ? d : d * Math.min(1, dt * 9);
    if (st.spinning && st.speed > 0) {
      st.angle = (st.angle + st.dir * st.speed * 2 * Math.PI * dt) % (2 * Math.PI);
      spin.quaternion.setFromAxisAngle(axisV(), st.angle);
    }
    if (main.controls) main.controls.update();
    if (main.cam === main.oc) { main.oc.position.copy(main.pc.position); main.oc.quaternion.copy(main.pc.quaternion); }
    views.forEach(v => v.r.render(scene, v.cam));
  }

  chips(); build(); sheet(); gifStop(); go(0); ball.rotation.y = ballTarget;
  requestAnimationFrame(loop);
})();
