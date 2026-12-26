/* ============================================================================
   app.js  ·  La calesita de Yanet
   Reloj, localStorage, saludos, torta, taller y tarjetas.
   Los dibujos salen de ponis.js.
   ========================================================================== */
{
  /* ---------- lo único que hay que tocar para otra persona ---------- */
  const DATOS = { nombre: 'Yanet', dia: 27, mes: 12, anio: 2009 };

  const P = window.Ponis, { TAU, lim, mez, tramo, curva, PALETAS, PONIS, ORDEN } = P;
  const $ = id => document.getElementById(id);
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  Object.assign(P.conf, { sombras: 'plana', guardar: true, textura: 0 });
  /* para lo que se dibuja una sola vez: sombras suaves y grano de papel */
  const fino = fn => { const antes = { ...P.conf }; Object.assign(P.conf, { sombras: true, guardar: false, textura: 0.5 }); try { fn(); } finally { const s = P.conf.sombra; Object.assign(P.conf, antes, { sombra: s }); } };

  /* ==========================================================================
     Memoria: todo vive en localStorage, en este navegador
     ========================================================================== */
  const CLAVE = 'calesita-yanet:v1';
  const M = Object.assign({ paleta: 'auto', sonido: true, visitas: 0, deseos: {} }, (() => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { return {}; } })());
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(M)); } catch { /* sin memoria: la página funciona igual */ } };

  /* ==========================================================================
     Fechas
     ========================================================================== */
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DIA = 864e5, dos = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
  const larga = (d, anio) => `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}${anio ? ` de ${d.getFullYear()}` : ''}`;
  function cuenta(d) {
    const y = d.getFullYear(), hoy = new Date(y, d.getMonth(), d.getDate()), este = new Date(y, DATOS.mes - 1, DATOS.dia), es = +hoy === +este;
    const prox = hoy < este ? este : new Date(y + 1, DATOS.mes - 1, DATOS.dia), ant = new Date(prox.getFullYear() - 1, DATOS.mes - 1, DATOS.dia);
    return { es, hoy, prox, ant, edad: es ? y - DATOS.anio : prox.getFullYear() - DATOS.anio, falta: prox - d, dias: Math.round((prox - hoy) / DIA), pasaron: Math.round((hoy - ant) / DIA) };
  }
  /* El regalo se abre siempre en modo cumple: hasta que pase el 27/12/2026 la página vive en ese día.
     Desde el 28 cuenta normal hacia el próximo. */
  const REGALO = new Date(2026, DATOS.mes - 1, DATOS.dia);
  const adelanto = () => { const d = new Date(), hoy = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return hoy < REGALO ? Math.round((REGALO - hoy) / DIA) * DIA : 0; };
  /* para espiar otros días: ...#cumple muestra el próximo cumple y ...#despues el día siguiente */
  let corrido = 0, vista = '';
  function espiar() {
    vista = { '#cumple': 'cumple', '#despues': 'despues' }[location.hash] || ''; corrido = 0;
    if (vista) { const c = cuenta(new Date(Date.now() + adelanto())); if (!c.es) corrido = c.dias * DIA; else if (vista === 'cumple') vista = ''; if (vista === 'despues') corrido += DIA; }
    $('vista').hidden = !vista; $('vista').textContent = vista ? (vista === 'cumple' ? `Vista previa: así se ve el ${DATOS.dia}` : 'Vista previa: el día después') : '';
  }
  const ahora = () => new Date(Date.now() + adelanto() + corrido);
  espiar();
  let C = cuenta(ahora());

  /* ==========================================================================
     Paletas
     ========================================================================== */
  let pal = PALETAS.medianoche;
  const luzDe = c => { const v = P.rgb(c).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const contraste = (a, b) => { const x = luzDe(a), y = luzDe(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const paletaDeAhora = () => { if (C.es) return 'algodon'; const h = ahora().getHours(); return h >= 6 && h < 11 ? 'pileta' : h >= 11 && h < 17 ? 'merienda' : h >= 17 && h < 21 ? 'atardecer' : 'medianoche'; };
  const alCambiar = [];
  function pintar(id) {
    pal = PALETAS[id]; P.conf.sombra = pal.sombra; const s = document.documentElement.style;
    pal.capas.forEach((c, i) => { s.setProperty(`--c${i}`, c); s.setProperty(`--t${i}`, contraste(c, pal.papel) >= contraste(c, pal.tinta) ? pal.papel : pal.tinta); });
    for (const k of ['papel', 'tinta', 'oro', 'acento']) s.setProperty(`--${k}`, pal[k]);
    document.querySelector('meta[name=theme-color]').content = pal.capas[0];
    alCambiar.forEach(f => f());
  }
  function elegirPaleta(que, boton) {
    M.paleta = que; guardar(); const id = que === 'auto' ? paletaDeAhora() : que;
    const cambiar = () => { pintar(id); };
    if (boton && document.startViewTransition && !quieto) {
      const r = boton.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      document.startViewTransition(cambiar).ready.then(() => document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${Math.hypot(innerWidth, innerHeight)}px at ${x}px ${y}px)`] }, { duration: 700, easing: 'cubic-bezier(.5,0,.3,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    } else cambiar();
  }

  /* ==========================================================================
     Sonido: cajita de música sintetizada
     ========================================================================== */
  let ac, salida;
  function audio() {
    if (!M.sonido) return null;
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); salida = ac.createGain(); salida.gain.value = 0.42; salida.connect(ac.createDynamicsCompressor()).connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  const hz = n => 440 * 2 ** (({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[n[0]] + (n[1] === 'b' ? -1 : 0) + 12 * (+n.slice(-1) + 1) - 69) / 12);
  function nota(n, t = 0, v = 0.5, d = 1.3) {
    const a = audio(); if (!a) return; const t0 = a.currentTime + 0.02 + t, f = hz(n);
    for (const [m, g, q] of [[1, 1, d], [2.004, 0.25, d * 0.5], [6.27, 0.13, 0.07]]) {
      const o = a.createOscillator(), e = a.createGain(); o.frequency.value = f * m; e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(v * g, t0 + 0.004); e.gain.exponentialRampToValueAtTime(0.0001, t0 + q); o.connect(e).connect(salida); o.start(t0); o.stop(t0 + q + 0.05); musica.push(o);
    }
  }
  const musica = [];
  const callar = () => { musica.splice(0).forEach(o => { try { o.stop(); } catch { /* ya terminó */ } }); };
  function soplido(d, v) {
    const a = audio(); if (!a) return; const n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * d, a.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
    const f = a.createBiquadFilter(), e = a.createGain(), t = a.currentTime; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.6; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + 0.1); e.gain.linearRampToValueAtTime(0, t + d); n.buffer = b; n.connect(f).connect(e).connect(salida); n.start();
  }
  /* frase: "nota:pulsos"; el acompañamiento va en tres tiempos */
  function tocar(frase, bajos, pulso = 0.36) {
    callar(); let t = 0; frase.split(' ').forEach(x => { const [n, d] = x.split(':'); if (n !== '-') { nota(n, t * pulso, 0.5, 1.5); } t += +d; });
    bajos.split(' ').forEach((x, i) => { const [b, y, z] = x.split(','), c = (i * 3 + (tocar.desde || 0)) * pulso; nota(b, c, 0.3, 0.9); nota(y, c + pulso, 0.15, 0.5); nota(z, c + pulso, 0.15, 0.5); nota(y, c + pulso * 2, 0.15, 0.5); nota(z, c + pulso * 2, 0.15, 0.5); });
    tocar.desde = 0;
  }
  const vals = () => tocar('A5:1 C6:1 A5:1 G5:1 Bb5:1 G5:1 F5:.5 A5:.5 C6:1 F6:1 D6:2 Bb5:1 C6:1 A5:1 F5:1 G5:1 E5:1 C5:1 F5:3', 'F3,A4,C5 C3,G4,Bb4 F3,A4,C5 Bb2,D4,F4 C3,A4,C5 C3,G4,Bb4 F3,A4,C5');
  /* melodía tradicional de cumpleaños (1893, dominio público) */
  const cumple = () => { tocar.desde = 1; tocar('C5:.75 C5:.25 D5:1 C5:1 F5:1 E5:2 C5:.75 C5:.25 D5:1 C5:1 G5:1 F5:2 C5:.75 C5:.25 C6:1 A5:1 F5:1 E5:1 D5:1 Bb5:.75 Bb5:.25 A5:1 F5:1 G5:1 F5:3', 'F3,A4,C5 C3,G4,Bb4 C3,G4,Bb4 F3,A4,C5 F3,A4,C5 Bb2,D4,F4 C3,G4,Bb4 F3,A4,C5', 0.42); };

  /* ==========================================================================
     Lienzos: se dibujan sólo cuando están a la vista
     ========================================================================== */
  const escenas = [];
  const mira = new IntersectionObserver(es => es.forEach(e => { const s = escenas.find(q => q.c === e.target); if (s) { s.ver = e.isIntersecting; s.sucio = true; } }), { rootMargin: '80px' });
  const mide = new ResizeObserver(es => es.forEach(e => { const s = escenas.find(q => q.c === e.target); if (s) medir(s); }));
  let nitidez = Math.min(2, devicePixelRatio || 1);
  function medir(s) { const r = s.c.getBoundingClientRect(); s.w = s.c.clientWidth || r.width; s.h = s.c.clientHeight || r.height; s.z = nitidez; s.c.width = Math.round(s.w * s.z); s.c.height = Math.round(s.h * s.z); s.sucio = true; if (s.alMedir) s.alMedir(); }
  function lienzo(id, dibujar, alMedir) { const c = $(id), s = { c, x: c.getContext('2d'), dibujar, alMedir, ver: false, sucio: true, w: 0, h: 0, z: 1 }; escenas.push(s); medir(s); mira.observe(c); mide.observe(c); return s; }
  let ultimo = 0, gasto = 6, par = 0;
  function ciclo(ms) {
    requestAnimationFrame(ciclo);
    if (document.hidden) return;
    if (gasto > 13 && (par ^= 1)) return;                         // equipo lento: 30 cuadros por segundo
    const t = ms / 1000, dt = lim(t - ultimo, 0, 0.05), a = performance.now(); ultimo = t; let algo = 0;
    for (const s of escenas) if (s.ver && s.w && (s.sucio || !quieto)) { s.sucio = false; s.x.setTransform(s.z, 0, 0, s.z, 0, 0); s.x.clearRect(0, 0, s.w, s.h); s.dibujar(s.x, s.w, s.h, quieto ? 2 : t, dt); algo = 1; }
    if (algo) { gasto = gasto * 0.95 + (performance.now() - a) * 0.05; if (gasto > 24 && nitidez > 1.25) { nitidez = 1.25; gasto = 12; escenas.forEach(medir); } }
  }

  /* papelitos por encima de todo */
  let fiesta = null;
  const COLORES = ['#ee5563', '#35aea6', '#ffbf47', '#fffaf0', '#8b409b', '#6cc4e8'];
  const cp = $('papelitos'), xp = cp.getContext('2d');
  function papelitos(x, y, n = 120) {
    if (quieto) return; const nuevo = !fiesta; cp.width = innerWidth; cp.height = innerHeight; const k = lim(innerWidth / 700, 0.55, 1);
    fiesta = { t0: performance.now(), k, a: [P.hacerPapelitos(n, Math.random() * 999 + 1, COLORES, { x, y, a0: -2.9, a1: -0.24, v0: 500, v1: 2300 }), P.hacerPapelitos(60, Math.random() * 999 + 1, COLORES, { x: innerWidth / 2, y: -40, dx: innerWidth * 1.2, a0: 1.2, a1: 1.9, v0: 40, v1: 240, demora: 2.2 })] };
    if (nuevo) requestAnimationFrame(function paso() { if (!fiesta) return; const T = (performance.now() - fiesta.t0) / 1000; xp.clearRect(0, 0, cp.width, cp.height); if (T > 5.5) { fiesta = null; return; } xp.globalAlpha = lim((5.5 - T) / 1.2); fiesta.a.forEach(q => P.papelitos(xp, q, T, fiesta.k)); requestAnimationFrame(paso); });
  }

  /* ==========================================================================
     Inicio: túnel de papel y calesita
     ========================================================================== */
  const capas = $('capas'), hojas = [];
  function dibujarCapas() {
    const ini = $('inicio'), R = ini.getBoundingClientRect(), e = document.querySelector('.escena').getBoundingClientRect(); if (!R.width) return;
    const W = R.width * 1.1, H = R.height * 1.08, z = Math.min(R.width > 900 ? 1.25 : 2, devicePixelRatio || 1), ancho = R.width >= 900;
    const cx = (e.left - R.left + e.width / 2 + R.width * 0.05) / W, cy = (e.top - R.top + e.height * (ancho ? 0.46 : 0.5) + R.height * 0.04) / H, piso = e.bottom - R.top + R.height * 0.04 - (ancho ? 104 : 74);
    if (!hojas.length) for (let i = 0; i < 7; i++) { const c = document.createElement('canvas'); c.className = 'capa'; capas.append(c); hojas.push(c); }
    fino(() => hojas.forEach((c, n) => {
      c.width = W * z; c.height = H * z; const x = c.getContext('2d'); x.scale(z, z); P.conf.sombra = pal.sombra;
      if (n === 0) { x.fillStyle = pal.capas[5]; x.fillRect(0, 0, W, H); x.fillStyle = pal.rayo; x.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, b = (i + 0.5) / 22 * TAU, r = W + H; x.moveTo(W * cx, H * cy); x.lineTo(W * cx + Math.cos(a) * r, H * cy + Math.sin(a) * r); x.lineTo(W * cx + Math.cos(b) * r, H * cy + Math.sin(b) * r); } x.fill(); return; }
      if (n < 6) { const i = 5 - n; P.capa(x, W, H, i, pal.capas[i], { sombra: pal.sombra, cx, cy, fase: 0.6, k: [1.1, 1.0, 0.9, 0.8, 0.7], rx: (e.width * (ancho ? 0.62 : 0.56)) / (W * 0.53), ry: (e.height * (ancho ? 0.64 : 0.68)) / (H * 0.52) }); return; }
      /* lomas, arbolitos y nubes */
      const k = lim(e.width / 760, 0.5, 1.05), ox = W * cx;
      P.nube(x, ox - 285 * k, H * cy - e.height * 0.24, 0.95 * k, '#fffaf0', pal.capas[3]); P.nube(x, ox + 300 * k, H * cy - e.height * 0.33, 0.75 * k, '#fffaf0', pal.capas[3]);
      const f = P.loma(x, W, H, piso, 13 * k, W * 0.9, 140, pal.loma[0]);
      for (const [d, s] of [[-345, 1.25], [352, 1.4]]) P.arbol(x, ox + d * k, f(ox + d * k) + 6, s * k, pal.loma[2], pal.capas[4], pal.oro);
      P.loma(x, W, H, piso + 62 * k, 12 * k, W * 0.8, 520, ancho ? pal.capas[0] : pal.loma[1]);
    }));
  }
  /* parallax con el dedo, el mouse y el scroll */
  let mx = 0, my = 0;
  const mover = () => hojas.forEach((c, n) => { const d = n === 6 ? 2 : n; c.style.transform = `translate3d(${(mx * d * 2.6).toFixed(1)}px,${(my * d * 1.8 + Math.min(scrollY, 900) * (6 - d) * 0.016).toFixed(1)}px,0)`; });
  if (!quieto) { addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; if (scrollY < innerHeight) mover(); }, { passive: true }); addEventListener('scroll', () => { if (scrollY < innerHeight * 1.2) mover(); }, { passive: true }); }

  let giro = 0.55, vel = 0.42, base = 0.42, desde = null, sitios = [], medida = {};
  const saltos = {}, dibujos = [];
  const miPoni = () => especie(M.poni);
  const pandilla = () => [...ORDEN.map(k => PONIS[k]), ...(M.poni?.arriba ? [miPoni()] : [])];
  let elenco = [];
  /* cada poni se guarda como figurita; se redibuja uno por cuadro y así corre fluido en el celular */
  const CAJA = [-200, -415, 400, 445];
  function figurita(i, S, pose, z, ya) {
    let d = dibujos[i]; if (!d) d = dibujos[i] = { c: document.createElement('canvas') };
    if (d.z !== z) { d.z = z; d.c.width = CAJA[2] * z; d.c.height = CAJA[3] * z; ya = 1; }
    if (ya || d.S !== S || d.espejo !== pose.espejo || d.feliz !== pose.feliz) { d.S = S; d.espejo = pose.espejo; d.feliz = pose.feliz; const x = d.c.getContext('2d'); x.setTransform(z, 0, 0, z, 0, 0); x.clearRect(0, 0, CAJA[2], CAJA[3]); x.translate(-CAJA[0], -CAJA[1]); P.dibujarPoni(x, S, pose); }
    return d.c;
  }
  let turno = 0;
  const calesita = lienzo('calesita', (x, w, h, t, dt) => {
    P.conf.sombra = pal.sombra;
    const k = Math.min(w / 735, h / 900), ox = w / 2, oy = h - (w > 640 ? 128 : 112) * k - (innerWidth < 900 ? 26 : 30), n = elenco.length; medida = { k, ox, oy };
    if (!arrastra) { vel += (base - vel) * Math.min(1, dt * 0.9); giro += vel * dt; }
    const T = desde === null ? -1 : (performance.now() - desde) / 1000, sube = desde === null ? 0 : quieto ? 1 : lim(T / 1.0), cae = i => 0.75 + i * 0.24; turno = (turno + 1) % n;
    x.save(); x.translate(ox, oy); x.scale(k, k);
    if (desde !== null) sitios = P.calesita(x, { t, giro, pal, ponis: elenco, sube, luces: T > 2 || quieto ? 1 : 0, cartel: DATOS.nombre.toUpperCase(), cartelK: quieto ? 1 : curva.resorte(tramo(T, 0.7, 1.5)), letras: quieto ? 1 : tramo(T, 1.1, 1.9),
      entra: i => (quieto || T > cae(i) - 0.28 ? 1 : 0),
      mueve: i => { const q = quieto ? 1 : tramo(T, cae(i) - 0.28, cae(i)), s = saltos[i] ? (performance.now() - saltos[i]) / 700 : 1; return q < 1 ? (1 - q * q) * 600 + 0.01 : s < 1 ? Math.sin(Math.PI * s) * 74 + 0.01 : 0; },
      pose: i => (saltos[i] && performance.now() - saltos[i] < 1500 ? { feliz: 1, boca: 'abierta', abre: 0.8 } : C.es ? { feliz: 1, boca: 'abierta', abre: 0.7 } : null),
      dibuja: (g, q, pose) => g.drawImage(figurita(q.i, q.P, pose, Math.min(2.2, Math.max(0.5, Math.ceil(k * 1.06 * calesita.z * 8) / 8)), turno === q.i), ...CAJA) });
    x.restore();
  }, () => { clearTimeout(medir.t); medir.t = setTimeout(() => { dibujarCapas(); mover(); }, 60); });
  const armarElenco = () => { elenco = pandilla(); dibujos.forEach(d => { d.S = null; }); };
  alCambiar.push(() => { dibujarCapas(); mover(); escenas.forEach(s => { s.sucio = true; }); });

  /* tocar un poni: salta, suena y dice algo */
  const DICHOS = {
    yapa: ['¡Hola Yanet!', 'Llegué, llegué.', '¡Otra vuelta!', 'Jaja, cosquillas no.'],
    alfajor: ['¿Querés torta?', 'Me mareé un poco.', '¡Hola!', 'Agarrate fuerte.'],
    nube: ['¡Mirá cómo vuelo!', 'Qué lindo está esto.', '¡Hola Yanet!', 'Más alto, más alto.'],
    estela: ['Es un bonete, no un cuerno.', '¡Hola!', 'Prendé las luces.', '¡Más rápido!'],
    trino: ['¡Dame cuerda!', 'Laaa, la la.', '¿Bailamos?', '¡Hola Yanet!'],
    mio: ['¡Me hizo Yanet!', '¿Te gusta mi peinado?', '¡Otra vuelta!', '¡Hola!'],
  };
  const NOTAS = ['F5', 'A5', 'C6', 'D6', 'F6', 'A6'];
  let arrastra = null, movio = 0;
  $('calesita').addEventListener('pointerdown', e => { arrastra = { x: e.clientX, g: giro, t: performance.now(), px: e.clientX }; movio = 0; $('calesita').setPointerCapture(e.pointerId); });
  $('calesita').addEventListener('pointermove', e => { if (!arrastra) return; const d = e.clientX - arrastra.x, n = performance.now(); movio = Math.max(movio, Math.abs(d)); giro = arrastra.g + d / (230 * (medida.k || 1)); const v = (e.clientX - arrastra.px) / (230 * (medida.k || 1)) / Math.max(0.008, (n - arrastra.t) / 1000); vel = mez(vel, lim(v, -7, 7), 0.4); arrastra.px = e.clientX; arrastra.t = n; calesita.sucio = true; });
  const soltar = e => { if (!arrastra) return; arrastra = null; if (movio < 8 && e.type === 'pointerup') tocarPoni(e); else if (Math.abs(vel) > 3) nota('F6', 0, 0.3); };
  $('calesita').addEventListener('pointerup', soltar); $('calesita').addEventListener('pointercancel', soltar);
  function tocarPoni(e) {
    const r = $('calesita').getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top, { k, ox, oy } = medida; let mejor = null;
    for (const q of sitios) { const px = ox + q.x * k, py = oy + (q.y - 34 * q.e - 165 * q.e) * k, d = Math.hypot(X - px, (Y - py) * 0.8); if (d < 125 * q.e * k && (!mejor || q.z > mejor.q.z)) mejor = { q, px, py }; }
    if (!mejor) return; const { q, px, py } = mejor, l = C.es ? ['¡Feliz cumple!', ...(DICHOS[q.P.id] || DICHOS.mio)] : DICHOS[q.P.id] || DICHOS.mio, g = $('globo');
    saltos[q.i] = performance.now(); nota(NOTAS[q.i % 6], 0, 0.55); nota(NOTAS[(q.i + 2) % 6], 0.11, 0.4); calesita.sucio = true;
    g.textContent = l[Math.floor(Math.random() * l.length)]; g.style.left = `${lim(px, 112, r.width - 112)}px`; g.style.top = `${Math.max(64, py - 150 * q.e * k)}px`; g.classList.add('ver'); clearTimeout(tocarPoni.t); tocarPoni.t = setTimeout(() => g.classList.remove('ver'), 2400);
  }
  $('girar').addEventListener('click', () => { if (C.es && !M.deseos[ahora().getFullYear()]) { $('torta').scrollIntoView(); return; } vel = 4.2; vals(); });

  /* ==========================================================================
     Reloj
     ========================================================================== */
  function cifra(el, v) {
    const a = el.firstElementChild; if (a.textContent === v) return;
    if (!quieto && !document.hidden && scrollY < innerHeight) { const h = a.cloneNode(true); h.className = 'cae'; el.append(h); setTimeout(() => h.remove(), 540); }
    a.textContent = v;
  }
  let diaVisto = '';
  function titulos() {
    const h = ahora().getHours(), n = DATOS.nombre;
    $('saludo').textContent = `${h >= 5 && h < 13 ? 'Buen día' : h >= 13 && h < 20 ? 'Buenas tardes' : 'Buenas noches'}, ${n}`;
    $('titular').textContent = C.es ? `¡Feliz cumple, ${n}!` : `Tu próximo cumpleaños será ${C.dias === 1 ? 'mañana' : `el ${larga(C.prox, C.prox.getFullYear() !== ahora().getFullYear())}`}`;
    $('dato').textContent = C.es ? `Hoy cumplís ${C.edad}. Tu próximo cumpleaños será el ${larga(C.prox, true)}.` : C.dias === 1 ? `El ${larga(C.prox)} vas a cumplir ${C.edad}.` : `Vas a cumplir ${C.edad}.`;
    $('girar').textContent = C.es && !M.deseos[ahora().getFullYear()] ? 'Soplar las velas' : 'Dar una vuelta';
$('camino-texto').textContent = C.es ? 'Hoy Yapa llegó a la torta.' : C.dias === 1 ? 'Falta un día para la torta.' : `Faltan ${C.dias} días para la próxima torta.`;
  }
  function tic() {
    C = cuenta(ahora()); const s = Math.max(0, Math.floor(C.falta / 1000));
    [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((v, i) => cifra($(`r${i}`), dos(v)));
    const d = iso(ahora()) + ahora().getHours();
    if (d !== diaVisto) {
      const nuevo = diaVisto && diaVisto.slice(0, 10) !== d.slice(0, 10); diaVisto = d; titulos();
      if (M.paleta === 'auto' && PALETAS[paletaDeAhora()] !== pal) pintar(paletaDeAhora());
      if (nuevo) { saludar(); prepararTorta(); if (C.es) festejar(); }
      /* el próximo cumpleaños también queda guardado */
      if (!vista) { M.persona = DATOS; M.proximo = { fecha: iso(C.prox), edad: C.prox.getFullYear() - DATOS.anio }; guardar(); }
    }
  }
  const festejar = () => { cumple(); papelitos(innerWidth / 2, innerHeight * 0.55, 150); setTimeout(() => papelitos(innerWidth / 2, innerHeight * 0.4, 130), 1900); };

  /* ==========================================================================
     Camino: el año dibujado
     ========================================================================== */
  lienzo('pista', (x, w, h, t) => {
    P.conf.sombra = pal.sombra; const f = lim(C.es ? 1 : C.pasaron / (C.pasaron + C.dias)), x0 = w * 0.045, k = h / 360, tx = w - 128 * k, x1 = tx - 116 * k, Y = X => h * 0.63 + Math.sin(X / w * 8.4 + 0.5) * h * 0.05;
    P.loma(x, w, h, h * 0.42, h * 0.05, w * 0.6, 60, pal.capas[4]); for (let i = 0; i < (w < 600 ? 3 : 6); i++) { const X = w * (w < 600 ? [0.16, 0.47, 0.68] : [0.08, 0.22, 0.4, 0.53, 0.66, 0.8])[i]; P.arbol(x, X, h * 0.48, k * (0.8 + (i % 2) * 0.25), pal.loma[1], pal.capas[4], pal.oro, t); }
    const p = new Path2D(); p.moveTo(-20, h + 20); for (let X = -20; X <= w + 20; X += 12) p.lineTo(X, Y(X)); p.lineTo(w + 20, h + 20); p.closePath(); P.papel(x, p, pal.capas[2], { borde: 2.5 });
    const linea = (a, b, c, g) => { x.beginPath(); for (let X = a; X <= b; X += 6) { X === a ? x.moveTo(X, Y(X) + 14 * k) : x.lineTo(X, Y(X) + 14 * k); } x.strokeStyle = c; x.lineWidth = g; x.lineCap = 'round'; x.stroke(); };
    linea(x0, x1, P.alfa(pal.capas[0], 0.5), 9 * k); if (f > 0.01) linea(x0, Math.max(x0 + 6, mez(x0, x1, f)), pal.oro, 9 * k);
    x.font = `700 ${Math.max(13, 18 * k)}px Asap, system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const t2 = contraste(pal.capas[2], pal.papel) > contraste(pal.capas[2], pal.tinta) ? pal.papel : pal.tinta;
    for (let m = 0; m < 12; m++) { const d = new Date(C.ant.getFullYear() + 1, m, 1), u = (d - C.ant) / (C.prox - C.ant), X = mez(x0, x1, u); x.fillStyle = u <= f ? '#fffaf0' : P.alfa(pal.capas[0], 0.6); x.beginPath(); x.arc(X, Y(X) + 14 * k, 5.5 * k, 0, TAU); x.fill(); x.fillStyle = t2; x.fillText('EFMAMJJASOND'[m], X, Y(X) + 45 * k); }
    x.save(); x.translate(tx, Y(tx) + 22 * k); x.scale(k * 0.58, k * 0.58); P.torta(x, { t, pal, edad: C.edad, fuego: C.es ? 1 : 0 }); x.restore();
    const X = mez(x0 + 30 * k, x1 - 28 * k, f); x.save(); x.translate(X, Y(X) + 16 * k); x.scale(k * 0.92, k * 0.92); P.dibujarPoni(x, PONIS.yapa, C.es ? P.poses.salto((t * 0.9) % 1, 40, t) : quieto ? P.poses.quieto(t) : { ...P.poses.galope(t * 1.25, t), alto: -8 }); x.restore();
  });

  /* ==========================================================================
     El saludo de cada día: 40 saludos y algunas fechas especiales
     ========================================================================== */
  const SALUDOS = {
    yapa: ['Hola Yanet. Llegué tarde, pero llegué.', '¿Cómo va tu día?', 'Pasaba a saludarte, nada más.', 'Hoy arranqué con sueño. ¿Vos?', 'Si hoy no salió, mañana probás de nuevo.', 'Acordate de descansar un rato.', 'Dale que falta menos.', 'Hoy vine corriendo. Necesito agua.'],
    alfajor: ['Hice torta de más. Te guardé una porción.', 'Hoy se me quemó todo. Nos reímos igual.', 'Que tengas un lindo día.', 'Hoy cocino yo, vos poné la música.', 'Se me cayó la harina. Parece que nevó.', 'Paso a paso, como las recetas.', 'Buen día para compartir algo rico.', 'Hola Yanet. ¿Dulce o salado?'],
    nube: ['Mirá el cielo un ratito.', 'Hoy dormí hasta tarde. Lo recomiendo.', 'Tranquila, una cosa a la vez.', 'Si necesitás un rato para vos, tomátelo.', 'Volé bajito para saludarte.', 'Espero que hoy te rías mucho.', 'Un poco de aire y seguimos.', 'Acá todo tranquilo. ¿Y vos?'],
    estela: ['Hola Yanet. Te dejo la luz prendida.', 'Vos podés con esto.', 'Hoy te va a salir bien.', 'Sos más fuerte de lo que pensás.', 'Si ves una estrella, pedí algo.', 'No te apures, vas bien.', 'Contale a alguien algo lindo que te haya pasado.', 'Hoy pasé tan rápido que casi no me ves.'],
    trino: ['Hola Yanet. ¿Qué estás escuchando?', 'Poné esa canción que te gusta.', 'Hoy me levanté cantando. Perdón, vecinos.', 'Bailá un rato, nadie mira.', 'Subí el volumen.', 'Tengo una canción pegada. No te digo cuál.', 'Un rato de silencio también está bien.', 'Ya me sé tu feliz cumple de memoria.'],
  };
  const FECHAS = { '12-26': ['yapa', 'Mañana es tu cumple. Ya puse la alarma.'], '12-27': ['yapa', `¡Feliz cumple, ${DATOS.nombre}! Hoy llegué primera.`], '12-28': ['alfajor', '¿Quedó torta?'], '12-24': ['estela', `Feliz Nochebuena, ${DATOS.nombre}.`], '12-25': ['nube', `Feliz Navidad, ${DATOS.nombre}.`], '12-31': ['trino', 'Último día del año. Que lo cierres lindo.'], '01-01': ['yapa', `Feliz año nuevo, ${DATOS.nombre}.`], '07-20': ['alfajor', 'Feliz día del amigo.'], '09-21': ['nube', 'Feliz primavera.'] };
  let quien = 'yapa', hopea = 0;
  function mostrar([id, txt]) { quien = id; $('frase').textContent = txt; $('firma').textContent = PONIS[id].nombre; hopea = performance.now(); escenas.forEach(s => { if (s.c.id === 'saluda') s.sucio = true; }); }
  function saludar() {
    const d = ahora(), n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DIA), id = ORDEN[n % 5];
    mostrar(FECHAS[`${dos(d.getMonth() + 1)}-${dos(d.getDate())}`] || [id, SALUDOS[id][Math.floor(n / 5) % 8]]);
  }
  $('otro').addEventListener('click', () => { const l = ORDEN.filter(k => k !== quien), id = l[Math.floor(Math.random() * l.length)]; mostrar([id, SALUDOS[id][Math.floor(Math.random() * 8)]]); nota(NOTAS[ORDEN.indexOf(id)], 0, 0.5); nota(NOTAS[ORDEN.indexOf(id) + 1], 0.12, 0.4); });
  lienzo('saluda', (x, w, h, t) => {
    P.conf.sombra = pal.sombra; const S = PONIS[quien], k = Math.min(w / 380, h / 420) * (quien === 'yapa' ? 1.42 : 1), u = (performance.now() - hopea) / 800, X = w / 2 - 14 * k, Y = h - 26;
    x.fillStyle = P.alfa(pal.capas[1], 0.25); x.beginPath(); x.ellipse(X, Y + 2, 96 * k, 13 * k, 0, 0, TAU); x.fill();
    x.save(); x.translate(X, Y); x.scale(k, k); P.dibujarPoni(x, S, u < 1 && !quieto ? P.poses.salto(u, 46, t) : { ...P.poses.quieto(t, 1), boca: 'abierta', abre: 0.45 + 0.2 * Math.sin(t * 5), miraX: 0.6 }); x.restore();
  });

  /* ==========================================================================
     Video: vertical en el celular, horizontal en pantallas anchas
     ========================================================================== */
  const peli = $('peli'), forma = () => (matchMedia('(max-width:699px)').matches ? 'vertical' : 'horizontal');
  peli.poster = `poster-${forma()}.jpg`;
  $('play').addEventListener('click', () => { callar(); if (!peli.src) peli.src = `video-${forma()}.mp4`; peli.controls = true; $('play').hidden = true; $('play').style.display = 'none'; peli.play().catch(() => {}); });
  peli.addEventListener('ended', () => { $('play').hidden = false; $('play').style.display = ''; peli.controls = false; papelitos(innerWidth / 2, innerHeight * 0.5, 80); });
  $('irvideo').addEventListener('click', e => { e.preventDefault(); $('video').scrollIntoView(); });

  /* ==========================================================================
     Torta: mantener apretado para soplar; el deseo se guarda hasta el año que viene
     ========================================================================== */
  let velas = [], apagadas = [], aire = 0, sopla = false, practica = false, logrado = false;
  const prender = () => { velas = [...String(C.edad)].map(() => 1); apagadas = []; aire = 0; logrado = false; };
  function prepararTorta() {
    const y = ahora().getFullYear(), yaPidio = M.deseos[y] && C.es, D = $('deseo'), ult = Object.keys(M.deseos).sort().pop(); D.hidden = true; D.replaceChildren(); practica = false; velas = [...String(C.edad)].map(() => 0); apagadas = []; aire = 0; logrado = false;
    const S = $('soplar').lastElementChild;
    if (C.es && !yaPidio) { prender(); $('torta-titulo').textContent = 'Pedí un deseo'; $('torta-texto').textContent = 'Apretá el botón y soplá.'; S.textContent = 'Mantené apretado para soplar'; }
    else { $('torta-titulo').textContent = yaPidio ? '¡Feliz cumple!' : `Las velas se prenden el ${DATOS.dia}`; $('torta-texto').textContent = yaPidio ? 'Tu deseo ya está guardado.' : 'Igual podés practicar.'; S.textContent = yaPidio ? 'Volver a prenderlas' : 'Prender las velas'; if (ult) capsula(ult); }
    escenas.forEach(s => { s.sucio = true; });
  }
  const crear = (et, txt, cl) => { const e = document.createElement(et); if (txt) e.textContent = txt; if (cl) e.className = cl; return e; };
  function capsula(y) {
    const D = $('deseo'), abre = new Date(+y + 1, DATOS.mes - 1, DATOS.dia); D.hidden = false;
    D.replaceChildren(crear('h3', 'Tu deseo está guardado'), crear('p', `Se abre el ${larga(abre, true)}.`), crear('p', 'Queda sólo en este navegador. Si borrás los datos, se pierde.', 'nota'));
  }
  function pedir() {
    const y = ahora().getFullYear(), D = $('deseo'), previo = M.deseos[y - 1]; D.hidden = false; D.replaceChildren();
    if (previo) D.append(crear('h3', `En ${y - 1} deseaste`), crear('blockquote', previo), crear('p', ' '));
    const l = crear('label', 'Escribí tu deseo'), ta = crear('textarea'), b = crear('button', 'Guardar mi deseo', 'boton'); l.style.cssText = 'font:800 25px/1.1 var(--titulo)'; l.htmlFor = ta.id = 'deseo-texto'; ta.rows = 3; ta.maxLength = 160; ta.value = M.borrador || ''; ta.addEventListener('input', () => { M.borrador = ta.value; guardar(); });
    b.type = 'button'; b.addEventListener('click', () => { const v = ta.value.trim(); if (!v) { ta.focus(); return; } if (!vista) { M.deseos[y] = v; delete M.borrador; guardar(); } nota('F6'); nota('A6', 0.12); nota('C6', 0.24); $('torta-titulo').textContent = 'Deseo guardado'; $('torta-texto').textContent = vista ? 'En la vista previa no se guarda nada.' : 'No se lo cuentes a nadie.'; $('soplar').lastElementChild.textContent = 'Volver a prenderlas'; practica = true; capsula(y); titulos(); });
    D.append(l, ta, b, crear('p', 'Se vuelve a abrir en tu próximo cumpleaños.', 'nota'));
  }
  const boton = $('soplar'), prendidas = () => velas.some(v => v > 0);
  const empieza = e => { if (e.type === 'keydown' && (e.repeat || !(e.key === ' ' || e.key === 'Enter'))) return; if (e.type === 'keydown') e.preventDefault(); audio(); if (!prendidas()) { practica = true; prender(); boton.lastElementChild.textContent = 'Mantené apretado para soplar'; nota('C6'); nota('F6', 0.1); escenas.forEach(s => { s.sucio = true; }); return; } sopla = true; soplido(1.5, 0.5); };
  const para = () => { sopla = false; };
  boton.addEventListener('pointerdown', empieza); boton.addEventListener('keydown', empieza); for (const n of ['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur']) boton.addEventListener(n, para); boton.addEventListener('contextmenu', e => e.preventDefault());
  if (quieto) setInterval(() => { if (sopla) avanzar(0.1); }, 100);
  function avanzar(dt) {
    if (!prendidas()) { aire = Math.max(0, aire - dt * 3); } else aire = lim(aire + (sopla ? dt / 1.25 : -dt / 0.8));
    velas.forEach((v, i) => { if (v && aire > (i + 1) / velas.length * 0.96 - 0.02) { velas[i] = 0; apagadas[i] = performance.now(); nota(i % 2 ? 'A5' : 'F5', 0, 0.4); } });
    boton.firstElementChild.style.transform = `scaleX(${prendidas() ? aire : 0})`;
    if (!logrado && apagadas.length && !prendidas()) { logrado = true; sopla = false; const r = $('pastel').getBoundingClientRect(); papelitos(innerWidth / 2, lim(r.top + r.height * 0.4, 100, innerHeight), 150); if (C.es && !practica) { cumple(); boton.lastElementChild.textContent = '¡Bien soplado!'; $('torta-titulo').textContent = `¡Feliz cumple, ${DATOS.nombre}!`; $('torta-texto').textContent = 'Ahora escribilo y guardalo.'; pedir(); } else { nota('C6', 0.1); nota('F6', 0.24); nota('A6', 0.38); boton.lastElementChild.textContent = 'Prender otra vez'; if (!C.es) $('torta-texto').textContent = `¡Bien! El ${DATOS.dia} va en serio.`; } escenas.forEach(s => { s.sucio = true; }); }
  }
  let marcaAire = 0;
  lienzo('pastel', (x, w, h, t) => {
    const real = performance.now(); if (!quieto) avanzar(Math.min(0.4, (real - marcaAire) / 1000)); marcaAire = real; P.conf.sombra = pal.sombra; const k = Math.min(w / 1010, h / 960), ox = w / 2, oy = h - 150 * k, L = velas.reduce((a, b) => a + b, 0) / velas.length, F = logrado ? (performance.now() - Math.max(...apagadas.filter(Boolean))) / 1000 : 9;
    x.save(); x.translate(ox, oy); x.scale(k, k);
    if (L) { const R = 350, g = x.createRadialGradient(0, -440, 20, 0, -440, R); g.addColorStop(0, `rgba(255,214,130,${0.62 * L})`); g.addColorStop(0.5, `rgba(255,205,120,${0.22 * L})`); g.addColorStop(1, 'rgba(255,200,110,0)'); x.fillStyle = g; x.fillRect(-R, -440 - R, R * 2, R * 2); }
    const brinca = i => { const u = ((F - i * 0.13) % 1.2) / 1; return F < 4.8 && u > 0 && u < 1 && !quieto ? P.poses.salto(u, 70, t, i) : null; };
    const gente = [['estela', -285, -170, 1.36, 1], ['nube', 290, -170, 1.36, -1], ['alfajor', -400, 20, 1.5, 1], ['trino', 405, 20, 1.5, -1]];
    { const g = x.createRadialGradient(0, 0, 60, 0, 0, 620); g.addColorStop(0, P.alfa(pal.capas[2], 0.9)); g.addColorStop(1, P.alfa(pal.capas[0], 0)); x.save(); x.translate(0, 70); x.scale(1, 0.24); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 620, 0, TAU); x.fill(); x.restore(); }
    gente.forEach(([id, X, Y, z, d], i) => { x.fillStyle = `rgba(${pal.sombra},.3)`; x.beginPath(); x.ellipse(X, Y + 3, 92 * z, 14 * z, 0, 0, TAU); x.fill(); const q = P.poses.quieto(t, i); x.save(); x.translate(X, Y); x.scale(z * d, z); P.dibujarPoni(x, PONIS[id], { ...(brinca(i) || { ...q, miraX: 0.7, ojo: L && aire > 0.1 ? 1.2 : q.ojo, boca: aire > 0.1 ? 'o' : L ? 'abierta' : 'sonrisa', abre: 0.5 }), espejo: d < 0 ? 1 : 0 }); x.restore(); });
    x.save(); x.translate(0, 60); x.scale(1.9, 1.9); const pts = P.torta(x, { t, pal, edad: C.edad, fuego: velas.map(v => v * (1 - aire * 0.45 + (sopla ? Math.random() * 0.25 - 0.12 : 0))) }); apagadas.forEach((a, i) => { if (a && pts[i]) P.humo(x, pts[i][0], pts[i][1], (performance.now() - a) / 1000); }); x.restore();
    x.save(); x.translate(-255, 128); x.scale(1.75, 1.75); P.dibujarPoni(x, PONIS.yapa, brinca(4) || { ...P.poses.quieto(t, 5), miraX: 1, cabeza: -0.1, boca: aire > 0.1 ? 'o' : 'abierta', abre: 0.55, colaAlta: 0.3 }); x.restore();
    x.restore();
  });

  /* ==========================================================================
     Taller: un poni propio
     ========================================================================== */
  const CUERPOS = { Manteca: '#ffcd57', Durazno: '#ff9d7a', Chicle: '#f58fae', Lavanda: '#c9a2e8', Jacarandá: '#8fa9ee', Cielo: '#a9dcf0', Menta: '#7fd3bd', Pistacho: '#a7d883', Galletita: '#e6b277', Leche: '#fdeedd' };
  const CRINES = { Frutilla: '#ec4f56', Mandarina: '#ff8a3c', Miel: '#ffbe3d', Hoja: '#3f9f6b', Laguna: '#35aea6', Tinta: '#3b5bb5', Uva: '#8b409b', Remolacha: '#c23a78', Cacao: '#6e3b2c', Crema: '#ffffff' };
  const PEINADOS = { rulitos: 'Rulitos', galleta: 'Rodetes', nube: 'Esponjoso', cometa: 'Largo', hojas: 'Cresta' };
  const ACCESORIOS = { nada: 'Nada', mono: 'Moño', bonete: 'Bonete', abanico: 'Alas', llave: 'Cuerda', pirotin: 'Volado' };
  M.poni = Object.assign({ nombre: 'Papelito', cuerpo: '#c9a2e8', crin: '#ff8a3c', peinado: 'hojas', accesorio: 'mono', arriba: false }, M.poni);
  const lejos = (a, b) => { const x = P.rgb(a), y = P.rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  function especie(p) {
    const manta = ['#e4513f', '#35aea6', '#f2708f', '#7b3f98', '#ffb52e'].map(c => [Math.min(lejos(c, p.cuerpo), lejos(c, p.crin) * 1.3), c]).sort((a, b) => b[0] - a[0])[0][1], blanca = p.crin === '#ffffff';
    return { id: 'mio', letra: (p.nombre.trim()[0] || '?').toUpperCase(), nombre: p.nombre, cuerpo: p.cuerpo, hocico: P.tono(p.cuerpo, 0.72), crin: p.crin, crin2: blanca ? P.mezcla(p.cuerpo, '#ffffff', 0.15) : P.tono(p.crin, 0.62), casco: blanca ? manta : p.crin, manta, mejilla: '#ff8578', peinado: p.peinado, accesorio: p.accesorio, acento: { mono: '#ff7f86', bonete: '#f2566d', llave: '#ffc34d', pirotin: '#fff4e0' }[p.accesorio] || '#ffffff', esc: 1, cabeza: 1.02, patas: 1, largo: 0.98, gordo: 1.02, pestanas: 1 };
  }
  function fichas(cont, nombre, ops, valor, alElegir, color) {
    $(cont).replaceChildren(...ops.flatMap(([v, txt], i) => { const r = crear('input'), l = crear('label', color ? '' : txt); r.type = 'radio'; r.name = nombre; r.value = v; r.id = `${cont}-${i}`; r.checked = v === valor; l.htmlFor = r.id; if (color) { l.className = 'color'; l.style.setProperty('--v', v); r.setAttribute('aria-label', txt); l.title = txt; } r.addEventListener('change', () => alElegir(v)); return [r, l]; }));
  }
  let toque = 0;
  function cambiarPoni(k, v) { M.poni[k] = v; guardar(); toque = performance.now(); nota(NOTAS[Math.floor(Math.random() * 6)], 0, 0.35, 0.7); alTaller(); }
  function alTaller() { $('subir').textContent = M.poni.arriba ? 'Bajarlo de la calesita' : 'Subirlo a la calesita'; armarElenco(); if (lleva === 'mio') dibujarCarta(); escenas.forEach(s => { s.sucio = true; }); }
  function armarTaller() {
    const p = M.poni; $('p-nombre').value = p.nombre; const pares = o => Object.entries(o).map(([n, c]) => [c, n]);
    fichas('f-cuerpo', 'cuerpo', pares(CUERPOS), p.cuerpo, v => cambiarPoni('cuerpo', v), 1); fichas('f-crin', 'crin', pares(CRINES), p.crin, v => cambiarPoni('crin', v), 1);
    fichas('f-peinado', 'peinado', Object.entries(PEINADOS), p.peinado, v => cambiarPoni('peinado', v)); fichas('f-accesorio', 'accesorio', Object.entries(ACCESORIOS), p.accesorio, v => cambiarPoni('accesorio', v));
  }
  $('p-nombre').addEventListener('input', e => { M.poni.nombre = e.target.value; guardar(); alTaller(); opcionesCarta(); });
  $('azar').addEventListener('click', () => { const el = o => o[Math.floor(Math.random() * o.length)]; Object.assign(M.poni, { cuerpo: el(Object.values(CUERPOS)), crin: el(Object.values(CRINES)), peinado: el(Object.keys(PEINADOS)), accesorio: el(Object.keys(ACCESORIOS)) }); armarTaller(); cambiarPoni('arriba', M.poni.arriba); });
  $('subir').addEventListener('click', () => { M.poni.arriba = !M.poni.arriba; guardar(); alTaller(); if (M.poni.arriba) { papelitos(innerWidth / 2, innerHeight * 0.6, 70); $('inicio').scrollIntoView(); saltos[5] = performance.now() + 700; vel = 2.6; vals(); } });
  lienzo('modelo', (x, w, h, t) => {
    P.conf.sombra = pal.sombra; const p = new Path2D(); if (p.roundRect) p.roundRect(0, 0, w, h, 24); else p.rect(0, 0, w, h); x.save(); x.clip(p); x.fillStyle = pal.capas[4]; x.fillRect(0, 0, w, h);
    x.fillStyle = P.mezcla(pal.capas[4], pal.capas[3], 0.4); x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + t * 0.1, b = a + TAU / 32, r = w + h; x.moveTo(w / 2, h * 0.5); x.lineTo(w / 2 + Math.cos(a) * r, h * 0.5 + Math.sin(a) * r); x.lineTo(w / 2 + Math.cos(b) * r, h * 0.5 + Math.sin(b) * r); } x.fill();
    P.loma(x, w, h, h * 0.84, 7, w * 1.1, 60, pal.capas[2]); const k = Math.min(w / 390, h / 425), u = (performance.now() - toque) / 700; x.translate(w / 2 - 12 * k, h * 0.9); x.scale(k, k); P.dibujarPoni(x, miPoni(), u < 1 && !quieto ? P.poses.salto(u, 34, t) : P.poses.quieto(t, 2)); x.restore();
  });

  /* ==========================================================================
     Tarjetas para mandar
     ========================================================================== */
  let lleva = 'yapa'; const IDEAS = ['¡Gracias por saludarme!', 'Te espero a merendar', '¡Feliz cumple!'];
  M.tarjeta = Object.assign({ texto: IDEAS[0], firma: DATOS.nombre }, M.tarjeta);
  function opcionesCarta() { fichas('f-lleva', 'lleva', [...ORDEN.map(k => [k, PONIS[k].nombre]), ['mio', M.poni.nombre.trim() || 'Tu poni']], lleva, v => { lleva = v; dibujarCarta(); nota(NOTAS[Math.max(0, ORDEN.indexOf(v))], 0, 0.4); }); }
  function renglones(x, txt, ancho) { const r = []; let l = ''; for (const p of txt.split(/\s+/)) { const n = l ? `${l} ${p}` : p; if (x.measureText(n).width > ancho && l) { r.push(l); l = p; } else l = n; } if (l) r.push(l); return r; }
  function dibujarCarta() {
    const c = $('carta'), x = c.getContext('2d'), W = 1080, H = 1350, txt = M.tarjeta.texto.trim() || ' ';
    fino(() => {
      P.conf.sombra = pal.sombra; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = pal.capas[5]; x.fillRect(0, 0, W, H); x.fillStyle = pal.rayo; x.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, b = a + TAU / 40; x.moveTo(W / 2, H * 0.55); x.lineTo(W / 2 + Math.cos(a) * 2000, H * 0.55 + Math.sin(a) * 2000); x.lineTo(W / 2 + Math.cos(b) * 2000, H * 0.55 + Math.sin(b) * 2000); } x.fill();
      for (let i = 4; i >= 0; i--) P.capa(x, W, H, i, pal.capas[i], { sombra: pal.sombra, cy: 0.5, fase: 1.2, k: [1.1, 1.02, 0.94, 0.86, 0.78] });
      P.loma(x, W, H, 1150, 18, 1300, 200, pal.loma[1]); P.nube(x, 180, 760, 1.2, '#fffaf0', pal.capas[3]); P.nube(x, 910, 690, 1, '#fffaf0', pal.capas[3]);
      const S = lleva === 'mio' ? miPoni() : PONIS[lleva]; x.save(); x.translate(500, 1185); { const z = lleva === 'yapa' ? 2.5 : 1.95; x.scale(z, z); } P.dibujarPoni(x, S, { ...P.poses.quieto(1.2, 1), boca: 'abierta', abre: 0.7, alas: 0.8, colaAlta: 0.4, miraX: 0.4 }); x.restore();
      let tam = 150, r; do { tam -= 6; x.font = `900 ${tam}px "Sansita Swashed", Georgia, serif`; r = renglones(x, txt, 880); } while (tam > 54 && (r.length * tam * 1.08 > 420 || r.some(l => x.measureText(l).width > 900)));
      const y0 = 300 - (r.length - 1) * tam * 0.54; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      for (const paso of [0, 1, 2]) r.forEach((l, i) => { const y = y0 + i * tam * 1.08; x.save(); if (paso < 2) { if (!paso) { x.shadowColor = `rgba(${pal.sombra},.5)`; x.shadowBlur = 18; x.shadowOffsetY = 9; } x.strokeStyle = pal.capas[0]; x.lineWidth = tam * 0.19; x.strokeText(l, W / 2, y); } else { x.fillStyle = '#fffaf0'; x.fillText(l, W / 2, y); } x.restore(); });
      if (M.tarjeta.firma.trim()) { x.font = '800 66px "Sansita Swashed", Georgia, serif'; x.lineWidth = 13; x.strokeStyle = pal.capas[0]; x.strokeText(M.tarjeta.firma.trim(), W / 2, 1275); x.fillStyle = '#fffaf0'; x.fillText(M.tarjeta.firma.trim(), W / 2, 1275); }
    });
  }
  let espera; const pronto = () => { clearTimeout(espera); espera = setTimeout(dibujarCarta, 180); guardar(); };
  $('t-texto').value = M.tarjeta.texto; $('t-firma').value = M.tarjeta.firma;
  $('t-texto').addEventListener('input', e => { M.tarjeta.texto = e.target.value; pronto(); }); $('t-firma').addEventListener('input', e => { M.tarjeta.firma = e.target.value; pronto(); });
  $('ideas').replaceChildren(...IDEAS.map(t => { const b = crear('button', t); b.type = 'button'; b.style.cssText = 'min-height:44px;border:0;border-radius:12px;background:#fffaf0;color:#3b1230;padding:0 15px;font-weight:600;box-shadow:0 3px 0 rgba(40,8,45,.18)'; b.addEventListener('click', () => { M.tarjeta.texto = $('t-texto').value = t; pronto(); }); return b; }));
  alCambiar.push(() => { if (dibujarCarta.lista) dibujarCarta(); });
  /* bajar: dentro de Claude lo permite la página; en un hosting propio, el navegador */
  let baja = null; if (window.claude?.use) window.claude.use('downloads').then(d => { baja = d && ((b, n) => d.save({ filename: n, data: b })); }).catch(() => {}); else baja = (b, n) => { const a = crear('a'); a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  $('preparar').addEventListener('click', () => { dibujarCarta(); $('carta').toBlob(b => { const i = $('lista-img'); if (i.src) URL.revokeObjectURL(i.src); i.src = URL.createObjectURL(b); $('bajar').hidden = !baja; $('bajar').onclick = () => Promise.resolve(baja(b, 'tarjeta.png')).catch(() => {}); $('lista').showModal(); nota('C6'); nota('F6', 0.1); nota('A6', 0.2); }, 'image/png'); });
  $('cerrar').addEventListener('click', () => $('lista').close()); $('lista').addEventListener('click', e => { if (e.target === $('lista')) $('lista').close(); });

  /* ==========================================================================
     Rollos de papel: las paletas
     ========================================================================== */
  function armarRollos() {
    const ops = [['auto', { nombre: 'Automática', dice: 'Según la hora', capas: ['#592a80', '#c92f4b', '#ff8576', '#ffc857', '#43bdb8', '#2f3d8f'], papel: '#fffaf0', tinta: '#3b1230' }], ...Object.entries(PALETAS)];
    $('rollos').replaceChildren(...ops.map(([id, p]) => {
      const b = crear('button'), c = crear('canvas'); b.type = 'button'; b.dataset.p = id; b.style.background = p.papel; b.style.color = p.tinta; c.width = c.height = 192; const x = c.getContext('2d'); x.translate(96, 96); x.lineCap = 'round'; const v = 5.5, n = 330; x.fillStyle = p.capas[0]; x.beginPath(); x.arc(0, 0, 92, 0, TAU); x.fill();
      for (let i = 0; i < n; i++) { const u = i / n, a = u * v * TAU, a2 = (i + 1.6) / n * v * TAU, r = 5 + 82 * u, r2 = 5 + 82 * (i + 1.6) / n, q = u * 5, j = Math.min(4, Math.floor(q)); x.strokeStyle = P.mezcla(p.capas[5 - j], p.capas[4 - j], q - j); x.lineWidth = 12.5; x.beginPath(); x.moveTo(Math.cos(a) * r, Math.sin(a) * r); x.lineTo(Math.cos(a2) * r2, Math.sin(a2) * r2); x.stroke(); }
      b.append(c, crear('b', p.nombre), crear('small', p.dice)); b.addEventListener('click', () => { elegirPaleta(id, b); nota(NOTAS[Object.keys(PALETAS).indexOf(id) + 1] || 'F5'); marcar(); }); return b;
    }));
  }
  const marcar = () => { document.querySelectorAll('#rollos button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === M.paleta)); $('paleta-texto').textContent = M.paleta === 'auto' ? 'Ahora cambian solos según la hora.' : `Elegiste ${pal.nombre}.`; };
  alCambiar.push(() => marcar());

  /* ==========================================================================
     Tapa, sonido y barra
     ========================================================================== */
  const verSonido = () => { const b = $('sonido'); b.setAttribute('aria-pressed', M.sonido); b.querySelector('.on').style.display = M.sonido ? '' : 'none'; b.querySelector('.off').style.display = M.sonido ? 'none' : ''; };
  $('sonido').addEventListener('click', () => { M.sonido = !M.sonido; guardar(); verSonido(); if (M.sonido) nota('F5'); else callar(); });
  function dibujarTapa() {
    const W = innerWidth, H = innerHeight, z = Math.min(2, devicePixelRatio || 1), o = document.createElement('canvas'); o.width = W * z; o.height = H * z; const x = o.getContext('2d'); x.scale(z, z); const e = Math.min(W / 420, H / 700, 1.7);
    fino(() => {
      P.conf.sombra = pal.sombra; x.fillStyle = pal.capas[2]; x.fillRect(0, 0, W, H); P.capa(x, W, H, 2, pal.capas[1], { sombra: pal.sombra, cy: 0.47, k: [1, 1, 0.92], fase: 2 }); P.capa(x, W, H, 0, pal.capas[0], { sombra: pal.sombra, cy: 0.47, k: [1.1], fase: 0.4 });
      const r = P.azar(8); for (let i = 0; i < 14; i++) P.estrella(x, W * (0.05 + 0.9 * (i + 0.7 * r()) / 14), H * (0.04 + 0.21 * r()), (8 + 14 * r()) * e, r() - 0.5, r() > 0.5 ? pal.oro : pal.papel, { hilo: -20 });
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = pal.papel; x.shadowColor = `rgba(${pal.sombra},.6)`; x.shadowBlur = 12 * z; x.shadowOffsetY = 6 * z; x.font = `800 ${52 * e}px "Sansita Swashed", Georgia, serif`; x.fillText('Para', W / 2, H * 0.36); x.font = `900 ${104 * e}px "Sansita Swashed", Georgia, serif`; x.fillStyle = pal.oro; x.fillText(DATOS.nombre, W / 2, H * 0.49); x.shadowColor = 'transparent';
      for (const [id, X, Y, d, k] of [['yapa', -104, 0.955, 1, 0.92], ['trino', 112, 0.97, -1, 0.8]]) { x.save(); x.translate(W / 2 + X * e, H * Y); x.scale(k * d * e, k * e); P.dibujarPoni(x, PONIS[id], { ...P.poses.quieto(1.2, d), boca: 'abierta', abre: 0.7, miraX: 0.5, miraY: -0.8, cabeza: -0.08, espejo: d < 0 ? 1 : 0 }); x.restore(); }
      P.nube(x, W / 2 - 145 * e, H * 0.9, 1.35 * e, pal.papel, pal.capas[3]); P.nube(x, W / 2 + 150 * e, H * 0.92, 1.5 * e, pal.papel, pal.capas[3]); P.nube(x, W / 2, H * 0.96, 1.9 * e, '#fffaf0', pal.capas[3]);
    });
    document.querySelectorAll('#tapa canvas').forEach((c, i) => { const a = Math.ceil(W / 2 * z); c.width = a; c.height = H * z; c.getContext('2d').drawImage(o, i ? W * z - a : 0, 0, a, H * z, 0, 0, a, H * z); });
  }
  function sacarTapa() { const T = $('tapa'); if (!T) return; if (quieto) T.remove(); else { T.classList.add('abierta'); setTimeout(() => T.remove(), 1300); } }
  /* la carta se escribe letra por letra, con el lápiz siguiendo la mano */
  const hojaCarta = $('papelito'), letras = [];
  hojaCarta.querySelectorAll('p').forEach(p => {
    const txt = p.textContent; p.setAttribute('aria-label', txt); p.replaceChildren(...txt.split(' ').flatMap((w, i) => { const s = crear('span', '', 'pal'); s.setAttribute('aria-hidden', 'true'); (w.match(/✍️|./gu) || []).forEach(l => { const e = crear('i', l); s.append(e); letras.push(e); }); return i ? [' ', s] : [s]; }));
  });
  let escribe = 0, terminada = false;
  function terminarCarta() { clearTimeout(escribe); terminada = true; letras.forEach(e => e.classList.add('ya')); $('lapiz').style.opacity = 0; $('lectura')?.classList.add('lista'); }
  function escribir(i = 0) {
    if (terminada) return; if (i >= letras.length) { escribe = setTimeout(terminarCarta, 350); return; }
    const e = letras[i], c = e.textContent; e.classList.add('ya'); const y = e.offsetTop + e.offsetHeight * 0.72 + Math.sin(i * 1.9) * 3; $('lapiz').style.transform = `translate(${e.offsetLeft + e.offsetWidth}px,${y}px)`;
    if (i % 5 === 0) nota(['F5', 'A5', 'C6', 'A5', 'D6', 'C6', 'Bb5', 'G5'][(i / 5) % 8], 0, 0.13, 1.1);
    escribe = setTimeout(() => escribir(i + 1), c === '.' ? 480 : c === ',' ? 260 : c === '✍️' ? 210 : 40 + Math.random() * 26);
  }
  hojaCarta.addEventListener('click', () => { if ($('lectura') && !terminada) terminarCarta(); });
  function guardarCarta() { const L = $('lectura'); $('guardada').append(hojaCarta); terminarCarta(); if (L) L.remove(); }
  function leer() { audio(); sacarTapa(); M.abierta = Date.now(); guardar(); if (quieto) terminarCarta(); else escribe = setTimeout(escribir, 1100); }
  function abrir(rapido) {
    desde = performance.now() + (rapido ? 0 : 250); calesita.sucio = true;
    if (rapido) { $('tapa')?.remove(); guardarCarta(); return; }
    const L = $('lectura'); L.classList.add('chau'); setTimeout(guardarCarta, quieto ? 0 : 620);
    ['F5', 'A5', 'C6', 'F6'].forEach((n, i) => nota(n, i * 0.1, 0.4)); elenco.forEach((_, i) => nota(NOTAS[i % 6], 1.0 + i * 0.24, 0.45)); if (C.es) setTimeout(festejar, 2500);
  }
  $('abrir').addEventListener('click', leer); $('regalo').addEventListener('click', () => abrir(false));
  const links = [...document.querySelectorAll('#dock a')];
  const marca = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => { if (a.getAttribute('href') === `#${e.target.id}`) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }), { rootMargin: '-45% 0px -50%' });
  ['inicio', 'hoy', 'video', 'torta', 'taller'].forEach(i => marca.observe($(i)));
  links.forEach(a => a.addEventListener('click', e => { e.preventDefault(); document.querySelector(a.getAttribute('href')).scrollIntoView(); }));
  addEventListener('hashchange', () => { espiar(); diaVisto = ''; tic(); saludar(); prepararTorta(); if (M.paleta === 'auto') pintar(paletaDeAhora()); if (vista === 'cumple') festejar(); });

  /* ---------- arranque ---------- */
  armarElenco(); armarRollos(); armarTaller(); opcionesCarta(); alTaller(); verSonido();
  pintar(M.paleta === 'auto' || !PALETAS[M.paleta] ? paletaDeAhora() : M.paleta);
  tic(); saludar(); prepararTorta(); setInterval(tic, 250); requestAnimationFrame(ciclo);
  if (!vista && M.ultima !== iso(new Date())) { M.visitas++; M.ultima = iso(new Date()); guardar(); }
  dibujarTapa();
  if (M.abierta && Date.now() - M.abierta < 20 * 6e4 && !vista) abrir(true);
  addEventListener('resize', () => { if ($('tapa') && !$('tapa').classList.contains('abierta')) dibujarTapa(); });
  /* cuando llegan las tipografías se redibuja lo que lleva letras */
  Promise.all(['900 40px "Sansita Swashed"', '800 40px "Sansita Swashed"', '400 40px "Chango"'].map(f => document.fonts.load(f, 'Yanet 17'))).catch(() => {}).then(() => { if ($('tapa') && !$('tapa').classList.contains('abierta')) dibujarTapa(); armarElenco(); dibujarCarta.lista = 1; dibujarCarta(); escenas.forEach(s => { s.sucio = true; }); });
}
