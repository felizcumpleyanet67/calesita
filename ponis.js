/* ============================================================================
   ponis.js  ·  La pandilla de Yanet
   Motor de dibujo compartido por la landing y por el video de Remotion.
   Todo es código sobre <canvas>: papel recortado, rulos de papel enrollado,
   una calesita, una torta y cuatro paletas. No usa ninguna imagen.

   Uso rápido:
     Ponis.dibujarPoni(ctx, Ponis.PONIS.yapa, Ponis.poses.quieto(t));
     Ponis.calesita(ctx, { giro, t, pal: Ponis.PALETAS.merienda });
   ========================================================================== */
(function (raiz) {
  'use strict';

  /* ---------- números y curvas ---------- */
  const TAU = Math.PI * 2;
  const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mez = (a, b, t) => a + (b - a) * t;
  const tramo = (t, a, b) => lim((t - a) / (b - a));
  const curva = {
    sale: t => 1 - Math.pow(1 - t, 3),
    entra: t => t * t * t,
    doble: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    suave: t => t * t * (3 - 2 * t),
    pasa: (t, s = 1.9) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
    resorte: t => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -8 * t) * Math.sin((t * 7 - 0.75) * TAU / 3) + 1),
  };
  /* azar con semilla: el video sale igual en cada render */
  function azar(semilla) {
    let s = (semilla * 2654435761) >>> 0 || 1;
    return () => {
      s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  /* ---------- color ---------- */
  const memo = new Map();
  function rgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  }
  function hex(r, g, b) {
    return '#' + ((1 << 24) + (Math.round(r) << 16) + (Math.round(g) << 8) + Math.round(b)).toString(16).slice(1);
  }
  function mezcla(a, b, t) {
    const k = a + b + t.toFixed(3);
    let v = memo.get(k);
    if (!v) {
      const x = rgb(a), y = rgb(b);
      v = hex(mez(x[0], y[0], t), mez(x[1], y[1], t), mez(x[2], y[2], t));
      if (memo.size > 6000) memo.clear();
      memo.set(k, v);
    }
    return v;
  }
  /* aclara hacia crema, oscurece hacia ciruela: nunca a gris */
  const tono = (c, k) => (k >= 0 ? mezcla(c, '#fffaf0', k) : mezcla(c, '#3b1140', -k));
  const alfa = (c, a) => { const x = rgb(c); return `rgba(${x[0]},${x[1]},${x[2]},${a})`; };

  /* ---------- paletas ----------
     capas: del papel del borde (oscuro) al del centro (claro) */
  const PALETAS = {
    merienda: {
      id: 'merienda', nombre: 'Merienda', dice: 'Durazno y frutilla',
      capas: ['#c92f4b', '#ee5563', '#ff8576', '#ffae8c', '#ffd3a8', '#fff0d6'],
      tinta: '#5b1632', papel: '#fff7ea', carpa: ['#e8435a', '#fff4e2'], oro: '#ffbf47',
      piso: '#ffd9a6', canto: '#e8435a', loma: ['#ff9c7e', '#f7737a', '#d9486a'], acento: '#1f9c97', sombra: '110,20,50',
    },
    pileta: {
      id: 'pileta', nombre: 'Pileta', dice: 'Menta y celeste',
      capas: ['#0a6577', '#15909b', '#43bdb8', '#86dcc8', '#c2f0da', '#f3fff1'],
      tinta: '#083f4d', papel: '#f7fff6', carpa: ['#ff7262', '#fffbee'], oro: '#ffc94d',
      piso: '#ffe7b5', canto: '#ff7262', loma: ['#7fd8bd', '#3fb8a9', '#1a8f92'], acento: '#f0506a', sombra: '4,60,80',
    },
    atardecer: {
      id: 'atardecer', nombre: 'Atardecer', dice: 'Damasco y ciruela',
      capas: ['#451a55', '#842b68', '#c8446b', '#f3705f', '#ffa671', '#ffdf9f'],
      tinta: '#451a55', papel: '#fff3df', carpa: ['#7b2a74', '#ffe9c4'], oro: '#ffc857',
      piso: '#ffcf93', canto: '#7b2a74', loma: ['#f47a63', '#bf4570', '#7a2b69'], acento: '#2aa6a1', sombra: '60,10,70',
    },
    medianoche: {
      id: 'medianoche', nombre: 'Medianoche', dice: 'Azul tinta y dorado',
      capas: ['#0f1440', '#1c2566', '#2f3d8f', '#4c5cb5', '#7f8bd6', '#ffe6a3'],
      tinta: '#141a4d', papel: '#fdf4dc', carpa: ['#ef6a7d', '#fdf0d3'], oro: '#ffcb57',
      piso: '#f7d9a1', canto: '#ef6a7d', loma: ['#4b5bb6', '#2c3a8c', '#19215f'], acento: '#ef6a7d', sombra: '6,8,45',
    },
  };

  PALETAS.algodon = {
    id: 'algodon', nombre: 'Algodón', dice: 'Rosa y lila',
    capas: ['#592a80', '#8b409b', '#c664b5', '#ef94c5', '#ffc5da', '#fff1f3'],
    tinta: '#4a1f6b', papel: '#fff5f7', carpa: ['#ee4f86', '#fff3ee'], oro: '#ffc65c',
    piso: '#ffdccf', canto: '#8b409b', loma: ['#f3a5cf', '#cf6dbe', '#8b409b'], acento: '#23a39e', sombra: '70,20,95',
  };
  Object.entries({ pileta: '#d9f7e6', merienda: '#ffe0b8', algodon: '#ffdce7', medianoche: '#ffd986', atardecer: '#ffcd84' }).forEach(([k, v]) => { PALETAS[k].rayo = v; });
  /* cada paleta tiene su poni */
  Object.entries({ pileta: 'yapa', merienda: 'alfajor', algodon: 'nube', medianoche: 'estela', atardecer: 'trino' }).forEach(([k, v]) => { PALETAS[k].poni = v; });

  /* ---------- la pandilla ----------
     Personajes originales. Las iniciales forman Y-A-N-E-T. */
  const PONIS = {
    yapa: {
      id: 'yapa', letra: 'Y', nombre: 'Yapa', oficio: 'llega tarde, pero llega',
      cuerpo: '#ffcd57', hocico: '#fff1cb', crin: '#ec4f56', crin2: '#ffb0a3', casco: '#ec4f56',
      manta: '#35aea6', mejilla: '#ff8f6b', peinado: 'rulitos', accesorio: 'mono', acento: '#ff7f86',
      esc: 0.74, cabeza: 1.16, patas: 0.86, largo: 0.86, gordo: 1.0,
    },
    alfajor: {
      id: 'alfajor', letra: 'A', nombre: 'Alfajor', oficio: 'hace las tortas',
      cuerpo: '#e6b277', hocico: '#fae7c8', crin: '#6e3b2c', crin2: '#f3d3a5', casco: '#6e3b2c',
      manta: '#e4513f', mejilla: '#e98766', peinado: 'galleta', accesorio: 'pirotin', acento: '#fff4e0',
      esc: 1.0, cabeza: 1.0, patas: 0.88, largo: 1.06, gordo: 1.18,
    },
    nube: {
      id: 'nube', letra: 'N', nombre: 'Nube', oficio: 'vuela bajito',
      cuerpo: '#a9dcf0', hocico: '#eefafe', crin: '#ffffff', crin2: '#8cc7e2', casco: '#f58fae',
      manta: '#f2708f', mejilla: '#f7a3bb', peinado: 'nube', accesorio: 'abanico', acento: '#ffffff',
      esc: 0.98, cabeza: 1.0, patas: 1.0, largo: 0.98, gordo: 1.0, pestanas: 1,
    },
    estela: {
      id: 'estela', letra: 'E', nombre: 'Estela', oficio: 'trae la luz',
      cuerpo: '#3f97a3', hocico: '#d6f0ea', crin: '#ffbe3d', crin2: '#fff0bd', casco: '#ffbe3d',
      manta: '#f7ecd0', mejilla: '#ff8d7a', peinado: 'cometa', accesorio: 'bonete', acento: '#f2566d',
      esc: 1.08, cabeza: 0.94, patas: 1.14, largo: 1.0, gordo: 0.94, pestanas: 1,
    },
    trino: {
      id: 'trino', letra: 'T', nombre: 'Trino', oficio: 'pone la música',
      cuerpo: '#a7d883', hocico: '#f0fadb', crin: '#c23a78', crin2: '#ffa9cb', casco: '#7b2a67',
      manta: '#ffc34d', mejilla: '#f29a7c', peinado: 'hojas', accesorio: 'llave', acento: '#ffc34d',
      esc: 0.94, cabeza: 1.03, patas: 0.98, largo: 0.96, gordo: 1.04,
    },
  };
  const ORDEN = ['yapa', 'alfajor', 'nube', 'estela', 'trino'];

  /* ---------- papel ---------- */
  const conf = {
    sombras: true,     // true: sombra suave · 'plana': sombra corrida, liviana para animar en vivo · false: nada
    guardar: false,    // reutiliza los rulos ya dibujados (para animar en vivo)
    textura: 0,        // 0 a 1: grano del papel
    fuente: '"Sansita Swashed", Georgia, serif',
    letra: '"Chango", "Sansita Swashed", Georgia, serif',
    sombra: '70,20,60',
  };
  let grano = null;
  function patron(ctx) {
    if (!grano) {
      const n = 256, c = document.createElement('canvas');
      c.width = c.height = n;
      const g = c.getContext('2d'), im = g.createImageData(n, n), r = azar(33);
      for (let i = 0; i < n * n; i++) {
        const v = r(), o = r() < 0.5;
        im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = o ? 60 : 255;
        im.data[i * 4 + 3] = v * v * 58;
      }
      g.putImageData(im, 0, 0);
      /* fibras */
      for (let i = 0; i < 260; i++) {
        const x = r() * n, y = r() * n, a = r() * TAU, l = 5 + r() * 16;
        g.strokeStyle = r() < 0.55 ? 'rgba(255,255,255,.22)' : 'rgba(70,20,60,.12)';
        g.lineWidth = 0.7;
        for (const [dx, dy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) {
          g.beginPath(); g.moveTo(x + dx, y + dy);
          g.quadraticCurveTo(x + dx + Math.cos(a) * l * 0.5 + r() * 3, y + dy + Math.sin(a) * l * 0.5, x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l);
          g.stroke();
        }
      }
      grano = c;
    }
    return ctx.createPattern(grano, 'repeat');
  }
  const escala = ctx => { const m = ctx.getTransform(); return Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1; };
  /* la luz siempre viene de arriba a la izquierda, aunque la pieza gire o se espeje */
  function luz(ctx) {
    const m = ctx.getTransform(), det = m.a * m.d - m.b * m.c || 1e-6, e = Math.sqrt(Math.abs(det));
    const lx = -0.62 * e, ly = -0.78 * e;
    return [(m.d * lx - m.c * ly) / det, (-m.b * lx + m.a * ly) / det];
  }
  function ponerSombra(ctx, k) {
    if (conf.sombras !== true || k <= 0) return;
    const e = escala(ctx);
    ctx.shadowColor = `rgba(${conf.sombra},${0.34 * Math.min(1, k)})`;
    ctx.shadowBlur = 8 * e * k;
    ctx.shadowOffsetX = 2.4 * e * k;
    ctx.shadowOffsetY = 4.6 * e * k;
  }
  /* un recorte: sombra, color, canto iluminado y canto en sombra */
  function papel(ctx, p, color, o = {}) {
    const s = o.sombra === undefined ? 1 : o.sombra, b = o.borde === undefined ? 2 : o.borde;
    if (conf.sombras === 'plana' && s > 0) {
      const [lx, ly] = luz(ctx), d = 3 * Math.min(1.2, s);
      ctx.save(); ctx.translate(-lx * d, -ly * d * 1.15); ctx.fillStyle = `rgba(${conf.sombra},.2)`; ctx.fill(p, o.regla || 'nonzero'); ctx.restore();
    }
    ctx.save();
    ponerSombra(ctx, s);
    ctx.fillStyle = color;
    ctx.fill(p, o.regla || 'nonzero');
    ctx.restore();
    if (conf.textura && o.textura !== 0) {
      ctx.save(); ctx.globalAlpha *= conf.textura * (o.textura || 1); ctx.fillStyle = patron(ctx); ctx.fill(p, o.regla || 'nonzero'); ctx.restore();
    }
    if (b > 0) {
      const [lx, ly] = luz(ctx);
      ctx.save();
      ctx.clip(p, o.regla || 'nonzero');
      ctx.lineWidth = b * 2; ctx.lineJoin = 'round';
      ctx.strokeStyle = o.osc || alfa(tono(color.startsWith('#') ? color : '#888888', -0.5), 0.34);
      ctx.translate(lx * b * 0.9, ly * b * 0.9); ctx.stroke(p);
      ctx.translate(-lx * b * 1.7, -ly * b * 1.7);
      ctx.strokeStyle = o.luz || 'rgba(255,252,240,.5)';
      ctx.stroke(p);
      ctx.restore();
    }
  }
  const circulo = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; };
  const elipse = (x, y, rx, ry, a = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, TAU); return p; };
  const trazo = d => new Path2D(d);

  /* rulo: tira de papel enrollada */
  const guardados = new Map();
  function rulo(ctx, x, y, r, giro, c1, c2, o = {}) {
    const v = o.vueltas || 2.7, dir = o.dir || 1;
    if (conf.guardar && !o.crudo) {
      const z = Math.max(0.5, Math.ceil(escala(ctx) * 4) / 4), q = Math.max(1, Math.round(r * 2) / 2), k = q + c1 + c2 + v + dir + z + conf.sombras;
      let s = guardados.get(k);
      if (!s) {
        const R = q + 5, c = document.createElement('canvas'); c.width = c.height = Math.ceil(R * 2 * z);
        const g = c.getContext('2d'); g.scale(z, z); rulo(g, R, R, q, 0, c1, c2, { ...o, crudo: 1 });
        if (guardados.size > 500) guardados.clear();
        s = { c, R }; guardados.set(k, s);
      }
      ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.drawImage(s.c, -s.R, -s.R, s.R * 2, s.R * 2); ctx.restore();
      return;
    }
    ctx.save();
    ctx.translate(x, y); ctx.rotate(giro);
    papel(ctx, circulo(0, 0, r), c1, { sombra: o.sombra === undefined ? 0.8 : o.sombra, borde: Math.max(1, r * 0.08) });
    ctx.beginPath();
    const n = Math.round(v * Math.max(18, Math.min(64, r * escala(ctx) * 0.55)));
    for (let i = 0; i <= n; i++) {
      const k = i / n, a = k * v * TAU * dir, q = r * 0.86 * Math.pow(k, 0.86);
      i ? ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q) : ctx.moveTo(0, 0);
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = c2; ctx.lineWidth = r * 0.115; ctx.stroke();
    ctx.restore();
  }
  /* hoja: rulo apretado en punta */
  function hoja(ctx, x, y, largo, ancho, giro, c1, c2, o = {}) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(giro);
    const f = k => {
      const l = largo * k, w = ancho * k, d = (largo - l) * 0.42, p = new Path2D();
      p.moveTo(d, 0); p.bezierCurveTo(d + l * 0.18, -w, d + l * 0.72, -w * 0.92, d + l, 0); p.bezierCurveTo(d + l * 0.72, w * 0.92, d + l * 0.18, w, d, 0); p.closePath();
      return p;
    };
    papel(ctx, f(1), c1, { sombra: o.sombra === undefined ? 0.8 : o.sombra, borde: 1.6 });
    ctx.strokeStyle = c2; ctx.lineWidth = ancho * 0.13; ctx.lineJoin = 'round';
    ctx.stroke(f(0.7)); ctx.stroke(f(0.38));
    ctx.restore();
  }
  /* cinta: varias tiras de papel de canto, siguiendo una línea */
  function cinta(ctx, pts, w0, w1, c1, c2, o = {}) {
    const n = 38, P = [];
    const m = pts.length - 1;
    for (let i = 0; i <= n; i++) {
      const u = i / n * m, k = Math.min(m - 1, Math.floor(u)), t = u - k;
      const a = pts[Math.max(0, k - 1)], b = pts[k], c = pts[k + 1], d = pts[Math.min(m, k + 2)];
      const f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      P.push([f(0), f(1)]);
    }
    const N = P.map((p, i) => {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      return [-dy / l, dx / l];
    });
    const w = i => mez(w0, w1, Math.pow(i / n, 0.8)) / 2;
    const p = new Path2D();
    P.forEach((q, i) => (i ? p.lineTo(q[0] + N[i][0] * w(i), q[1] + N[i][1] * w(i)) : p.moveTo(q[0] + N[i][0] * w(i), q[1] + N[i][1] * w(i))));
    for (let i = n; i >= 0; i--) p.lineTo(P[i][0] - N[i][0] * w(i), P[i][1] - N[i][1] * w(i));
    p.closePath();
    papel(ctx, p, c1, { sombra: o.sombra === undefined ? 0.8 : o.sombra, borde: 1.6 });
    ctx.save(); ctx.clip(p);
    ctx.strokeStyle = c2; ctx.lineCap = 'round';
    for (const k of [-0.38, 0.32]) {
      ctx.beginPath();
      P.forEach((q, i) => { const s = w(i) * 2 * k; i ? ctx.lineTo(q[0] + N[i][0] * s, q[1] + N[i][1] * s) : ctx.moveTo(q[0] + N[i][0] * s, q[1] + N[i][1] * s); });
      ctx.lineWidth = Math.max(1.4, w0 * 0.1); ctx.stroke();
    }
    ctx.restore();
    return P[n];
  }

  /* ---------- piezas del poni ---------- */
  const CABEZA = trazo('M-59,0 C-61,-37 -36,-59 0,-59 C33,-59 55,-42 61,-15 C64,-3 80,1 85,18 C90,39 73,55 47,55 C37,55 30,52 18,52 C-30,53 -57,35 -59,0 Z');
  const HOCICO = trazo('M13,24 C13,4 35,-9 57,-6 C78,-4 91,13 87,32 C83,50 63,57 43,56 C24,55 13,42 13,24 Z');
  const OREJA = trazo('M-15,8 C-21,-18 -13,-37 0,-45 C14,-38 22,-18 16,8 Z');
  const OREJA2 = trazo('M-7,4 C-10,-13 -7,-26 0,-32 C8,-26 11,-13 8,4 Z');
  const CASCO = trazo('M-14,-15 C-8,-17 8,-17 14,-15 C16,-9 19,-4 18,0 C10,2 -10,2 -18,0 C-19,-4 -16,-9 -14,-15 Z');

  const POSE = {
    t: 0, x: 0, y: 0, rot: 0, sx: 1, sy: 1, alto: 0, cuerpo: 0,
    cabeza: 0, cabX: 0, cabY: 0,
    pies: [[0, 0], [0, 0], [0, 0], [0, 0]], // corrimiento de cada pie: atrás-lejos, atrás-cerca, adelante-lejos, adelante-cerca
    ojo: 1, feliz: 0, miraX: 0, miraY: 0, boca: 'sonrisa', abre: 0, ceja: 0,
    viento: 0, alas: 0.55, oreja: 0, llave: 0, colaAlta: 0, letra: 1, manta: 1,
  };

  function pata(ctx, hx, hy, fx, fy, L, dobla, w, color, casco) {
    let dx = fx - hx, dy = fy - 13 - hy, d = Math.hypot(dx, dy);
    const tope = L * 2 - 0.4;
    if (d > tope) { dx *= tope / d; dy *= tope / d; d = tope; }
    const a = Math.atan2(dy, dx) + dobla * Math.acos(lim(d / (2 * L), -1, 1));
    const kx = hx + Math.cos(a) * L, ky = hy + Math.sin(a) * L, ex = hx + dx, ey = hy + dy;
    const cx = kx + 0.34 * (kx - (hx + ex) / 2), cy = ky + 0.34 * (ky - (hy + ey) / 2);
    const [lx, ly] = luz(ctx);
    const linea = () => { ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(cx, cy, ex, ey); };
    ctx.save();
    ctx.lineCap = 'round';
    ctx.save(); ponerSombra(ctx, 0.7); linea(); ctx.strokeStyle = tono(color, -0.2); ctx.lineWidth = w; ctx.stroke(); ctx.restore();
    linea(); ctx.strokeStyle = tono(color, 0.28); ctx.lineWidth = w - 1.5; ctx.save(); ctx.translate(lx * 0.8, ly * 0.8); ctx.stroke(); ctx.restore();
    linea(); ctx.strokeStyle = color; ctx.lineWidth = w - 4.4; ctx.stroke();
    if (conf.textura) { ctx.save(); ctx.globalAlpha *= conf.textura; linea(); ctx.strokeStyle = patron(ctx); ctx.lineWidth = w - 1; ctx.stroke(); ctx.restore(); }
    ctx.translate(ex, ey + 1);
    ctx.rotate(lim((Math.atan2(ey - cy, ex - cx) - Math.PI / 2) * 0.85, -1.5, 1.5));
    ctx.translate(0, 12); ctx.scale(w / 29, 1);
    papel(ctx, CASCO, casco, { sombra: 0.6, borde: 1.6 });
    ctx.restore();
  }

  /* crin y cola: cada peinado tiene su propia forma de papel */
  function crinAtras(ctx, P, q) {
    const v = q.viento, s = i => Math.sin(q.t * 3.1 - i * 0.8) * (0.05 + 0.05 * v);
    const c1 = P.crin, c2 = P.crin2;
    const L = (x, y, r, i, dir) => rulo(ctx, x - v * (6 + i * 7), y - v * (4 + i * 9) + Math.sin(q.t * 3.1 - i * 0.8) * (1.5 + 3 * v), r, s(i) * 3 + i, c1, c2, { dir });
    if (P.peinado === 'rulitos') { L(-60, 8, 14, 2, -1); L(-57, -20, 18, 1, 1); }
    if (P.peinado === 'galleta') { L(-50, 44, 17, 3, 1); L(-65, 18, 22, 2, -1); L(-61, -20, 26, 1, 1); }
    if (P.peinado === 'nube') { L(-54, 40, 18, 3, 1); L(-70, 12, 23, 2, -1); L(-66, -24, 26, 1, 1); L(-42, -52, 23, 0, -1); }
    if (P.peinado === 'cometa') {
      const o = k => Math.sin(q.t * 3 - k) * (5 + 8 * v);
      const f = (x0, y0, dx, dy, w, k, r) => {
        const bx = mez(dx, dx * 0.72 - 62, v), by = mez(dy, dy * 0.42 - 34, v);
        const e = cinta(ctx, [[x0, y0], [x0 + bx * 0.45, y0 + by * 0.12 + o(k) * 0.3], [x0 + bx * 0.92, y0 + by * 0.5 + o(k + 0.7) * 0.7], [x0 + bx, y0 + by + o(k + 1.4)]], w, w * 0.5, c1, c2);
        rulo(ctx, e[0] + r * 0.45, e[1] + r * 0.1, r, k + o(k) * 0.03, c1, c2, { dir: -1 });
      };
      f(-53, 8, -58, 74, 28, 3.0, 12); f(-51, -8, -74, 62, 30, 2.4, 13); f(-45, -26, -88, 47, 31, 1.7, 14); f(-32, -42, -98, 29, 31, 1.0, 14); f(-10, -56, -102, 11, 28, 0.2, 13);
    }
    if (P.peinado === 'hojas') {
      const a = [[-57, 4, 3.2, 38], [-54, -20, 3.55, 50], [-38, -42, 3.95, 57], [-15, -53, 4.36, 56]];
      a.forEach((h, i) => hoja(ctx, h[0], h[1], h[3], 14, h[2] + s(i) * 2.4 - v * 0.12, i % 2 ? tono(c1, 0.14) : c1, c2));
    }
  }
  function crinAdelante(ctx, P, q) {
    const v = q.viento, c1 = P.crin, c2 = P.crin2, s = i => Math.sin(q.t * 3.1 - i) * (1.2 + 2 * v);
    if (P.peinado === 'rulitos') { rulo(ctx, 20 + s(2), -57, 14, 0.4 + s(1) * 0.06, c1, c2, { dir: -1 }); rulo(ctx, -6 + s(1), -60, 19, 2 + s(0) * 0.06, c1, c2); }
    if (P.peinado === 'galleta') { rulo(ctx, -30 + s(3), -50, 19, 0.3, c1, c2); rulo(ctx, 27 + s(2), -51, 16, 1 + s(1) * 0.05, c1, c2, { dir: -1 }); rulo(ctx, 0 + s(1), -53, 24, 2.6 + s(0) * 0.05, c1, c2); }
    if (P.peinado === 'nube') { rulo(ctx, 34 + s(3), -52, 17, 0.6, c1, c2, { dir: -1 }); rulo(ctx, -22 + s(1), -62, 23, 2.4, c1, c2, { dir: -1 }); rulo(ctx, 9 + s(2), -62, 25, 1.2, c1, c2); }
    if (P.peinado === 'cometa') {
      const e = cinta(ctx, [[6, -58], [-16, -48], [-34, -26 + s(1)], [-37, -2 + s(2) * 1.4]], 25, 12, c1, c2);
      rulo(ctx, e[0] + 5, e[1] + 5, 12, 1 + s(1) * 0.08, c1, c2, { dir: -1 });
    }
    if (P.peinado === 'hojas') {
      hoja(ctx, 6, -50, 44, 13, -0.62 + s(1) * 0.02, c1, c2);
      hoja(ctx, 0, -52, 52, 15, -1.24 + s(2) * 0.02, tono(c1, 0.14), c2);
      hoja(ctx, 4, -52, 40, 13, 2.35 + s(3) * 0.03, c1, c2);
    }
  }
  function cola(ctx, P, q, x, y) {
    const v = q.viento, c1 = P.crin, c2 = P.crin2, w = i => Math.sin(q.t * 3.4 - i * 0.75) * (4 + 7 * v), up = q.colaAlta;
    /* línea base: cuelga en reposo, flota al galopar */
    const B = i => [x - 14 - i * mez(9, 23, v) - Math.sin(i * 0.9) * 8 + w(i) * 0.5, y + i * mez(23, 1.5, v) + w(i) * v * 0.8 - up * (26 + i * 12)];
    if (P.peinado === 'cometa') {
      const pts = [[x + 10, y], B(1), B(2.4), B(4)];
      const e2 = cinta(ctx, pts.map((p, i) => [p[0] - i * 5, p[1] + i * 5]), 22, 11, c1, c2);
      rulo(ctx, e2[0] + 7, e2[1] + 2, 15, 0.4, c1, c2, { dir: -1 });
      const e = cinta(ctx, pts.map((p, i) => [p[0] + i * 7, p[1] - i * 3]), 24, 12, c1, c2);
      rulo(ctx, e[0] + 8, e[1] + 1, 17, 1.4, c1, c2, { dir: -1 });
      return;
    }
    if (P.peinado === 'hojas') {
      const a0 = mez(1.95, 3.0, v) + up * 0.7;
      [-0.62, 0.62, -0.3, 0.32, 0].forEach((d, i) => hoja(ctx, x + 6, y, 74 - Math.abs(d) * 22, 15, a0 + d + w(i) * 0.012, i % 2 ? tono(c1, 0.14) : c1, c2));
      return;
    }
    const R = { rulitos: [15, 17, 14], galleta: [19, 23, 20], nube: [18, 25, 27, 20] }[P.peinado] || [17, 20, 17];
    for (let i = R.length - 1; i >= 0; i--) { const p = B(i * 1.12); rulo(ctx, p[0] + 13 - R[0] * 0.35, p[1], R[i], i * 1.7 + w(i) * 0.04, c1, c2, { dir: i % 2 ? -1 : 1 }); }
  }

  function abanico(ctx, x, y, abre, giro, r, c1, c2) {
    const n = 8, a0 = giro - abre * 1.05, a1 = giro + abre * 1.05;
    for (let i = 0; i < n; i++) {
      const a = mez(a0, a1, i / n), b = mez(a0, a1, (i + 1) / n), m = (a + b) / 2, k = 0.86 + 0.14 * Math.sin((i + 0.5) / n * Math.PI);
      const p = new Path2D();
      p.moveTo(x, y); p.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); p.lineTo(x + Math.cos(m) * r * k * 1.07, y + Math.sin(m) * r * k * 1.07); p.lineTo(x + Math.cos(b) * r * k, y + Math.sin(b) * r * k); p.closePath();
      papel(ctx, p, i % 2 ? c1 : c2, { sombra: i === n - 1 ? 0.8 : 0.35, borde: 1.1 });
    }
  }
  function mono(ctx, x, y, k, giro, c, c2) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(k, k);
    papel(ctx, trazo('M-2,2 C-14,16 -20,30 -26,42 L-10,38 L-4,48 C2,30 4,14 2,2 Z'), tono(c, -0.12), { borde: 1.5 });
    papel(ctx, trazo('M2,2 C14,16 22,28 30,38 L13,38 L8,50 C0,32 -2,14 -2,2 Z'), tono(c, -0.12), { borde: 1.5 });
    papel(ctx, trazo('M0,0 C-16,-26 -46,-30 -50,-12 C-54,8 -40,24 0,2 Z'), c, { borde: 1.8 });
    papel(ctx, trazo('M0,0 C16,-26 46,-30 50,-12 C54,8 40,24 0,2 Z'), c, { borde: 1.8 });
    ctx.fillStyle = c2;
    for (const [px, py] of [[-34, -8], [-22, 2], [34, -8], [22, 2], [-40, 4], [40, 4]]) { ctx.beginPath(); ctx.arc(px, py, 3.2, 0, TAU); ctx.fill(); }
    papel(ctx, elipse(0, 0, 11, 12), tono(c, 0.18), { borde: 1.5 });
    ctx.restore();
  }
  function bonete(ctx, x, y, k, giro, c, c2, oro) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(k, k);
    const p = trazo('M-19,4 C-10,9 10,9 19,4 L2,-64 C1,-67 -1,-67 -2,-64 Z');
    papel(ctx, p, c, { borde: 1.6 });
    ctx.save(); ctx.clip(p); ctx.strokeStyle = c2; ctx.lineWidth = 7;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-26, -2 - i * 17); ctx.lineTo(26, -16 - i * 17); ctx.stroke(); }
    ctx.restore();
    rulo(ctx, 0, -68, 8, 0, oro, '#fff6d8', { vueltas: 2, sombra: 0.5 });
    ctx.restore();
  }
  function llaveCuerda(ctx, x, y, giro, c) {
    ctx.save(); ctx.translate(x, y);
    const v = trazo('M-5,6 L-5,-34 L5,-34 L5,6 Z');
    papel(ctx, v, tono(c, -0.22), { borde: 1.3 });
    ctx.translate(0, -40); const k = Math.cos(giro); ctx.scale(Math.sign(k || 1) * Math.max(0.16, Math.abs(k)), 1);
    const barra = new Path2D(); barra.rect(-14, -9, 28, 12); papel(ctx, barra, c, { borde: 1.4 });
    for (const m of [-1, 1]) {
      papel(ctx, circulo(23 * m, -3, 19), c, { borde: 1.8 });
      ctx.fillStyle = tono(c, -0.42); ctx.beginPath(); ctx.arc(23 * m, -3, 8, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function pirotin(ctx, x, y, rx, ry, giro, c, c2) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(giro);
    const n = 18, pt = (a, k) => [Math.cos(a) * rx * k, Math.sin(a) * ry * k];
    const todo = new Path2D();
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, b = (i + 1) / n * TAU, [x0, y0] = pt(a, 0.93), [x1, y1] = pt((a + b) / 2, 1.1), [x2, y2] = pt(b, 0.93);
      i ? todo.quadraticCurveTo(x1, y1, x2, y2) : (todo.moveTo(x0, y0), todo.quadraticCurveTo(x1, y1, x2, y2));
    }
    todo.closePath();
    papel(ctx, todo, c, { borde: 1.8 });
    ctx.save(); ctx.clip(todo); ctx.fillStyle = c2;
    for (let i = 0; i < n; i += 2) { const a = i / n * TAU, b = (i + 1) / n * TAU, p = pt(a, 1.3), r = pt(b, 1.3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p[0], p[1]); ctx.lineTo(r[0], r[1]); ctx.fill(); }
    ctx.restore(); ctx.restore();
  }

  function cara(ctx, P, q) {
    const tinta = '#2c1636', mx = q.miraX * 5, my = q.miraY * 4;
    /* mejillas */
    ctx.fillStyle = alfa(P.mejilla, 0.62);
    ctx.beginPath(); ctx.ellipse(-17 + mx * 0.5, 23, 13, 9, 0, 0, TAU); ctx.fill();
    /* hocico */
    papel(ctx, HOCICO, P.hocico, { sombra: 0.45, borde: 1.6 });
    ctx.fillStyle = alfa(tono(P.cuerpo, -0.55), 0.75);
    ctx.beginPath(); ctx.ellipse(46 + mx * 0.6, 12 + my * 0.4, 3.3, 4.6, 0.35, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(68 + mx * 0.6, 10 + my * 0.4, 3, 4.3, -0.3, 0, TAU); ctx.fill();
    /* boca */
    const bx = 53 + mx * 0.6, by = 31 + my * 0.3;
    ctx.strokeStyle = tinta; ctx.lineCap = 'round'; ctx.lineWidth = 3.4;
    if (q.boca === 'abierta' || q.abre > 0.05) {
      const k = q.boca === 'abierta' ? Math.max(0.35, q.abre) : q.abre;
      const b = new Path2D(); b.moveTo(bx - 14, by - 2); b.quadraticCurveTo(bx, by + 3, bx + 14, by - 3); b.bezierCurveTo(bx + 13, by + 21 * k, bx - 12, by + 22 * k, bx - 14, by - 2); b.closePath();
      ctx.fillStyle = '#7c1f3d'; ctx.fill(b);
      ctx.save(); ctx.clip(b); ctx.fillStyle = '#ff7f86'; ctx.beginPath(); ctx.ellipse(bx, by + 17 * k, 9, 8 * k, 0, 0, TAU); ctx.fill(); ctx.restore();
      ctx.lineWidth = 2.6; ctx.stroke(b);
    } else if (q.boca === 'o') {
      ctx.fillStyle = '#7c1f3d'; ctx.beginPath(); ctx.ellipse(bx, by + 4, 5.5, 7, 0, 0, TAU); ctx.fill(); ctx.lineWidth = 2.4; ctx.stroke();
    } else if (q.boca === 'recta') {
      ctx.beginPath(); ctx.moveTo(bx - 9, by + 3); ctx.lineTo(bx + 9, by + 2); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(bx - 13, by); ctx.quadraticCurveTo(bx, by + 13, bx + 13, by - 1); ctx.stroke();
    }
    /* ojos */
    for (const [ex, ey, k, lado] of [[4, -8, 1.06, -1], [46, -16, 0.86, 1]]) {
      ctx.save(); ctx.translate(ex + mx, ey + my); ctx.scale(k, k);
      const a = lim(q.ojo, 0, 1.25);
      if (q.feliz > 0.5) {
        ctx.beginPath(); ctx.moveTo(-10, 4); ctx.quadraticCurveTo(0, -13, 10, 4); ctx.lineWidth = 4.8; ctx.strokeStyle = tinta; ctx.stroke();
      } else if (a < 0.14) {
        ctx.beginPath(); ctx.moveTo(-10, 0); ctx.quadraticCurveTo(0, 8, 10, 0); ctx.lineWidth = 4.4; ctx.strokeStyle = tinta; ctx.stroke();
        if (lado < 0) { ctx.lineWidth = 2.8; ctx.beginPath(); ctx.moveTo(-9, 2); ctx.lineTo(-15, 6); ctx.stroke(); }
      } else {
        ctx.scale(1, a);
        ctx.fillStyle = tinta; ctx.beginPath(); ctx.ellipse(0, 0, 10.2, 14, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = alfa(P.crin === '#ffffff' ? P.crin2 : P.crin, 0.75); ctx.beginPath(); ctx.ellipse(0, 6, 6.6, 5.6, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-3.2, -5.4, 4, 4.8, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(4, 4.6, 1.9, 0, TAU); ctx.fill();
        if (P.pestanas) {
          ctx.strokeStyle = tinta; ctx.lineWidth = 2.8; const m = lado < 0 ? -1 : 1;
          for (const [x0, y0, x1, y1] of [[8.4, -7, 14.5, -11], [5.4, -11.5, 9.5, -17.5]]) { ctx.beginPath(); ctx.moveTo(x0 * m, y0); ctx.lineTo(x1 * m, y1); ctx.stroke(); }
        }
      }
      ctx.restore();
      if (q.ceja) {
        ctx.save(); ctx.translate(ex + mx, ey + my - 23 - q.ceja * 3); ctx.rotate(lado * 0.16 * q.ceja); ctx.beginPath(); ctx.moveTo(-8, 2); ctx.quadraticCurveTo(0, -4, 8, 2); ctx.lineWidth = 3.4; ctx.strokeStyle = tono(P.crin === '#ffffff' ? P.crin2 : P.crin, -0.25); ctx.stroke(); ctx.restore();
      }
    }
  }

  function dibujarPoni(ctx, P, pose) {
    const q = Object.assign({}, POSE, pose), g = P.gordo, l = P.largo;
    const cad = -80 * P.patas, a = 68 * l, b = 43 * g, cy = cad - 24 * g, L = (-cad - 5 - 13) / 2 * 1.003, kp = L / 34;
    const lejos = tono(P.cuerpo, -0.2), anchoP = 29 * Math.sqrt(g);
    ctx.save();
    ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.scale(q.sx * P.esc, q.sy * P.esc);

    /* las caderas siguen al cuerpo; los pies quedan en el piso */
    const co = Math.cos(q.cuerpo), se = Math.sin(q.cuerpo);
    const dePie = (x, y) => [x * co - (y - cy) * se, cy + q.alto + x * se + (y - cy) * co];
    const cad4 = [[-35 * l, cad + 4], [-47 * l, cad + 5], [44 * l, cad + 4], [32 * l, cad + 5]];
    const patita = i => {
      const [hx, hy] = dePie(cad4[i][0], cad4[i][1]);
      pata(ctx, hx, hy, cad4[i][0] + q.pies[i][0] * kp, q.pies[i][1] * kp, L, i > 1 ? -1 : 1, i % 2 ? anchoP : anchoP - 2, i % 2 ? P.cuerpo : lejos, i % 2 ? P.casco : tono(P.casco, -0.18));
    };
    patita(0); patita(2);

    /* cuello, por detrás del cuerpo */
    const hx = 54 * l + q.cabX, hy = -b - 48 + q.cabY;
    ctx.save();
    ctx.translate(0, cy + q.alto); ctx.rotate(q.cuerpo * 0.55);
    const cu = trazo(`M${8 * l},${-b * 0.5} C${14 * l},${-b - 6} ${hx - 38},${hy + 30} ${hx - 34},${hy + 4} L${hx + 24},${hy + 12} C${hx + 22},${hy + 44} ${66 * l},${-b * 0.8} ${64 * l},${b * 0.1} Z`);
    papel(ctx, cu, P.cuerpo, { sombra: 0.6, borde: 2.2 });
    ctx.restore();

    /* cuerpo */
    ctx.save();
    ctx.translate(0, cy + q.alto); ctx.rotate(q.cuerpo);
    cola(ctx, P, q, -a + 2, -b * 0.35);
    if (P.accesorio === 'abanico') abanico(ctx, 18, -b * 0.8, 0.3 + q.alas * 0.45, -1.95 - (1 - q.alas) * 0.5, 112, '#f7a9bf', '#ffdbe5');
    const C = trazo(`M${-a},4 C${-a - 3},${-b * 0.92} ${-a * 0.5},${-b * 1.02} ${-8},${-b * 0.92} C${a * 0.3},${-b * 0.84} ${a * 0.72},${-b * 1.14} ${a},${-b * 0.34} C${a + 9},${b * 0.42} ${a * 0.56},${b} 6,${b * 0.98} C${-a * 0.62},${b * 1.03} ${-a},${b * 0.72} ${-a},4 Z`);
    papel(ctx, C, P.cuerpo, { borde: 2.4 });
    if (P.accesorio === 'llave') llaveCuerda(ctx, -57 * l, -b * 0.72, q.llave, P.acento);
    /* manta con su letra */
    if (q.manta) {
      const M = trazo(`M${-46},${-b * 1.01} C${-28},${-b * 0.95} ${-10},${-b * 0.9} ${8},${-b * 0.9} L${14},${b * 0.28} q-7,11 -14.5,1 q-8,11 -15.5,1 q-8,11 -16.5,1 q-8,10 -16.5,0 Z`);
      papel(ctx, M, P.manta, { sombra: 0.7, borde: 1.8 });
      if (q.letra) {
        ctx.save(); ctx.translate(-18, -b * 0.34); ctx.scale(q.sx < 0 || q.espejo ? -1 : 1, 1);
        ctx.font = `400 ${40}px ${conf.letra}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const cl = P.manta === '#f7ecd0' ? '#f2566d' : '#fffaf0';
        ctx.save(); ponerSombra(ctx, 0.35); ctx.fillStyle = cl; ctx.fillText(P.letra || '', 0, 3); ctx.restore();
        ctx.restore();
      }
    }
    if (P.accesorio === 'abanico') abanico(ctx, 10, -b * 0.96, 0.3 + q.alas * 0.5, -2.3 - (1 - q.alas) * 0.5, 126, '#ffffff', '#ffc4d4');
    ctx.restore();

    patita(1); patita(3);
    /* broches dorados: es un títere de papel */
    for (const i of [1, 3]) {
      const [hx, hy] = dePie(cad4[i][0], cad4[i][1]);
      papel(ctx, circulo(hx, hy, 4.4), '#ffce62', { sombra: 0.4, borde: 1.1 });
    }

    /* cabeza */
    ctx.save();
    ctx.translate(0, cy + q.alto); ctx.rotate(q.cuerpo * 0.55);
    if (P.accesorio === 'pirotin') pirotin(ctx, 47 * l + q.cabX * 0.4, -b * 0.74 + q.cabY * 0.3, 50, 24, -0.12, P.acento, '#ffcdb4');
    ctx.translate(hx, hy); ctx.rotate(q.cabeza); ctx.scale(P.cabeza, P.cabeza);
    crinAtras(ctx, P, q);
    for (const [ex, ey, ga, k] of [[33, -45, 0.3 - q.oreja * 0.12, 0.92], [-35, -42, -0.34 + q.oreja * 0.16, 1]]) {
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(ga + Math.sin(q.t * 2.3 + ex) * 0.025); ctx.scale(k, k);
      papel(ctx, OREJA, k < 1 ? tono(P.cuerpo, -0.08) : P.cuerpo, { sombra: 0.6, borde: 1.8 });
      ctx.fillStyle = alfa(P.mejilla, 0.7); ctx.fill(OREJA2); ctx.restore();
    }
    papel(ctx, CABEZA, P.cuerpo, { sombra: 0.8, borde: 2.4 });
    cara(ctx, P, q);
    crinAdelante(ctx, P, q);
    if (P.accesorio === 'bonete') bonete(ctx, 17, -53, 1, 0.24, P.acento, '#fff3dc', P.crin);
    if (P.accesorio === 'mono') mono(ctx, -33, -53, 0.82, -0.36 + Math.sin(q.t * 3) * 0.03, P.acento, '#fff3dc');
    ctx.restore();
    ctx.restore();
  }

  /* ---------- actuación ---------- */
  const parpadeo = (t, k = 0) => { const c = (t + k * 1.37) % 3.4; return c < 0.16 ? Math.abs(c - 0.08) / 0.08 : 1; };
  /* recorrido de un pie en un ciclo: apoya y empuja, después vuela hacia adelante */
  function pie(f, paso, alto) {
    f = ((f % 1) + 1) % 1;
    if (f < 0.46) return [mez(paso, -paso, f / 0.46), 0];
    const u = (f - 0.46) / 0.54;
    return [mez(-paso, paso, curva.suave(u)), -alto * Math.sin(Math.PI * Math.pow(u, 0.85))];
  }
  const poses = {
    quieto: (t, k = 0) => ({
      t: t + k, alto: -0.9 + Math.sin(t * 2.4 + k) * 1.1, cabY: Math.sin(t * 2.4 + k - 0.6) * 2.4, cabeza: Math.sin(t * 1.2 + k) * 0.035,
      ojo: parpadeo(t, k), miraX: Math.sin(t * 0.7 + k * 2) * 0.5, oreja: Math.sin(t * 1.7 + k) * 0.4, alas: 0.45 + 0.1 * Math.sin(t * 2.4 + k), llave: t * 1.4,
    }),
    /* galope de tres tiempos: va justo con el vals */
    galope: (f, t, k = 0) => {
      const s = Math.sin((f - 0.12) * TAU);
      return {
        t: t * 1.5 + k, alto: -13 - 12 * s, cuerpo: -0.1 * Math.sin((f + 0.14) * TAU), cabeza: 0.09 * Math.sin((f + 0.38) * TAU) - 0.03, cabY: 5 * Math.sin((f + 0.45) * TAU), cabX: 4,
        pies: [pie(f + 0.02, 38, 24), pie(f + 0.14, 38, 25), pie(f + 0.52, 38, 25), pie(f + 0.66, 38, 27)],
        ojo: parpadeo(t, k), viento: 1, oreja: -0.8, alas: 0.5 + 0.5 * Math.sin(f * TAU), llave: t * 5, colaAlta: 0.25, boca: 'abierta', abre: 0.55,
      };
    },
    /* salto: u va de 0 a 1; h es la altura */
    salto: (u, h, t, k = 0) => {
      const aire = Math.sin(Math.PI * lim((u - 0.18) / 0.64)), ag = u < 0.18 ? Math.sin(u / 0.18 * Math.PI) : u > 0.82 ? Math.sin((u - 0.82) / 0.18 * Math.PI) : 0;
      return {
        t: t + k, y: -h * aire, alto: ag * 15, sy: 1 - ag * 0.07 + aire * 0.03, sx: 1 + ag * 0.05, cuerpo: -0.12 * Math.cos(Math.PI * lim((u - 0.18) / 0.64)) * (aire > 0 ? 1 : 0), cabY: ag * 6 - aire * 5,
        pies: [[-12 * aire, -16 * aire], [-20 * aire, -13 * aire], [18 * aire, -26 * aire], [12 * aire, -32 * aire]],
        feliz: aire > 0.15 ? 1 : 0, boca: 'abierta', abre: 0.5 + aire * 0.5, alas: 0.4 + aire * 0.6, viento: aire * 0.35, oreja: -aire * 0.5, colaAlta: aire * 0.6, llave: t * 6,
      };
    },
    /* en la calesita: congelado al trote, subiendo y bajando con el caño */
    calesita: (t, k = 0) => {
      const s = Math.sin(t * 2.6 + k * 2.1);
      return {
        t: t + k, cuerpo: -0.07 + s * 0.03, cabeza: -0.02 - s * 0.04, viento: 0.42, oreja: -0.3,
        pies: [[-15, -13], [-24, -7], [21, -25], [13, -36]], ojo: parpadeo(t, k), feliz: Math.sin(t * 0.9 + k * 1.9) > 0.72 ? 1 : 0, boca: s > 0.2 ? 'abierta' : 'sonrisa', abre: s > 0.2 ? 0.55 : 0, alas: 0.55 + 0.35 * s, llave: t * 3, colaAlta: 0.2,
      };
    },
    dormido: (t, k = 0) => ({ t: t * 0.4 + k, ojo: 0, alto: 0, cabY: Math.sin(t * 1.5) * 2, cabeza: 0.1 + Math.sin(t * 1.5) * 0.02, boca: 'recta', oreja: 0.8, llave: 0 }),
  };

  /* ==========================================================================
     Escenografía
     ========================================================================== */

  /* un marco de papel con un agujero ondulado; varios apilados hacen el "túnel" */
  function marco(W, H, i, o = {}) {
    const m = 900, p = new Path2D(), f = o.fase || 0;
    p.rect(-m, -m, W + 2 * m, H + 2 * m);
    const cx = W * (o.cx === undefined ? 0.5 : o.cx), cy = H * (o.cy === undefined ? 0.5 : o.cy);
    const k = (o.k || [1.0, 0.89, 0.785, 0.685, 0.59, 0.5])[i], rx = W * 0.53 * k * (o.rx || 1), ry = H * 0.52 * k * (o.ry || 1);
    const n = 160, ex = 2.5;
    for (let j = 0; j <= n; j++) {
      const a = j / n * TAU, c = Math.cos(a), s = Math.sin(a);
      const w = 1 + 0.034 * Math.sin(3 * a + i * 1.9 + f) + 0.026 * Math.sin(5 * a - i * 2.7 + f * 0.7) + 0.016 * Math.sin(9 * a + i * 4.1 - f);
      const x = cx + Math.sign(c) * Math.pow(Math.abs(c), 2 / ex) * rx * w, y = cy + Math.sign(s) * Math.pow(Math.abs(s), 2 / ex) * ry * w;
      j ? p.lineTo(x, y) : p.moveTo(x, y);
    }
    p.closePath();
    return p;
  }
  /* dibuja un solo marco (para cachearlo o moverlo aparte) */
  function capa(ctx, W, H, i, color, o = {}) {
    const p = marco(W, H, i, o), e = Math.min(W, H) / 1080;
    ctx.save();
    ctx.shadowColor = `rgba(${o.sombra || conf.sombra},.42)`; const z = escala(ctx);
    ctx.shadowBlur = 46 * e * z; ctx.shadowOffsetX = 6 * e * z; ctx.shadowOffsetY = 16 * e * z;
    ctx.fillStyle = color; ctx.fill(p, 'evenodd');
    ctx.restore();
    if (conf.textura) { ctx.save(); ctx.globalAlpha *= conf.textura * 0.8; ctx.fillStyle = patron(ctx); ctx.fill(p, 'evenodd'); ctx.restore(); }
    ctx.save(); ctx.clip(p, 'evenodd'); ctx.lineWidth = 5 * e; ctx.strokeStyle = alfa(tono(color, 0.5), 0.55); ctx.translate(0, 0); ctx.stroke(p); ctx.restore();
  }

  function nube(ctx, x, y, k, c1, c2, t = 0) {
    ctx.save(); ctx.translate(x + Math.sin(t * 0.5 + x) * 6, y); ctx.scale(k, k);
    const base = trazo('M-92,20 C-100,2 -84,-8 -66,-6 L70,-6 C92,-8 102,6 94,20 C90,28 -88,28 -92,20 Z');
    papel(ctx, base, c1, { borde: 2 });
    [[-58, 2, 27, 1], [54, 4, 25, -1], [-18, -18, 36, -1], [24, -14, 31, 1]].forEach((r, i) => rulo(ctx, r[0], r[1], r[2], i * 1.3 + Math.sin(t * 0.8 + i) * 0.12, c1, c2, { dir: r[3], sombra: 0.7 }));
    ctx.restore();
  }
  function estrellaP(r, punta = 0.46) {
    const p = new Path2D();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, q = i % 2 ? r * punta : r; i ? p.lineTo(Math.cos(a) * q, Math.sin(a) * q) : p.moveTo(0, -r); }
    p.closePath(); return p;
  }
  function estrella(ctx, x, y, r, giro, c, o = {}) {
    ctx.save();
    if (o.hilo !== undefined) { ctx.strokeStyle = alfa(tono(c, 0.3), 0.5); ctx.lineWidth = Math.max(1, r * 0.05); ctx.beginPath(); ctx.moveTo(x, o.hilo); ctx.lineTo(x, y - r * 0.8); ctx.stroke(); }
    ctx.translate(x, y); ctx.rotate(giro); if (o.sx) ctx.scale(o.sx, 1);
    papel(ctx, estrellaP(r), c, { borde: r * 0.09, sombra: o.sombra === undefined ? 1 : o.sombra });
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = r * 0.05;
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86); ctx.stroke(); }
    ctx.restore();
  }
  /* loma de papel que se repite: x se corre para el parallax */
  function loma(ctx, W, H, y, amp, largo, corre, color, o = {}) {
    const p = new Path2D(), paso = 24, m = o.mas || 60, f = x => y + Math.sin((x + corre) / largo * TAU) * amp + Math.sin((x + corre) / largo * TAU * 2.3 + 1.7) * amp * 0.34;
    p.moveTo(-m, H + m); p.lineTo(-m, f(-m));
    for (let x = -m + paso; x <= W + m; x += paso) p.lineTo(x, f(x));
    p.lineTo(W + m, H + m); p.closePath();
    ctx.save();
    if (conf.sombras) { const z = escala(ctx); ctx.shadowColor = `rgba(${o.sombra || conf.sombra},.34)`; ctx.shadowBlur = 26 * z; ctx.shadowOffsetY = -5 * z; ctx.shadowOffsetX = 3 * z; }
    ctx.fillStyle = color; ctx.fill(p); ctx.restore();
    if (conf.textura) { ctx.save(); ctx.globalAlpha *= conf.textura * 0.8; ctx.translate(-corre, 0); ctx.fillStyle = patron(ctx); ctx.translate(corre, 0); ctx.fill(p); ctx.restore(); }
    ctx.save(); ctx.clip(p); ctx.lineWidth = 7; ctx.strokeStyle = alfa(tono(color, 0.5), 0.6); ctx.stroke(p); ctx.restore();
    return f;
  }
  function arbol(ctx, x, y, k, c1, c2, tronco, t = 0) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(Math.sin(t * 1.3 + x) * 0.02);
    papel(ctx, trazo('M-6,6 L-4,-70 L4,-70 L6,6 Z'), tronco, { borde: 1.4 });
    rulo(ctx, -22, -78, 24, 1, c1, c2, { dir: -1 }); rulo(ctx, 22, -76, 22, 2, c1, c2); rulo(ctx, 0, -106, 32, 0.4, tono(c1, 0.12), c2);
    ctx.restore();
  }
  /* guirnalda con letras */
  function banderines(ctx, x0, y0, x1, y1, cae, txt, cols, o = {}) {
    const n = txt.length, Q = u => [mez(x0, x1, u), mez(y0, y1, u) + cae * 4 * u * (1 - u)], ab = o.abre === undefined ? 1 : o.abre;
    ctx.save(); ctx.strokeStyle = o.hilo || '#fff4e2'; ctx.lineWidth = o.grosor || 4; ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const u = i / 40 * ab, p = Q(u); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke();
    const w = o.ancho || Math.hypot(x1 - x0, y1 - y0) / n * 0.86, h = w * 1.18;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n; if (u > ab) break;
      const p = Q(u), q = Q(u + 0.01), a = Math.atan2(q[1] - p[1], q[0] - p[0]), e = curva.resorte(lim((ab - u) * 5));
      if (txt[i] === ' ') continue;
      ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(a + Math.sin((o.t || 0) * 2.2 + i * 0.9) * 0.06 + (1 - e) * 0.7); ctx.scale(1, Math.max(0.02, e));
      papel(ctx, trazo(`M${-w / 2},-3 L${w / 2},-3 L${w * 0.45},${h * 0.72} L0,${h} L${-w * 0.45},${h * 0.72} Z`), cols[i % cols.length], { borde: w * 0.03 });
      ctx.font = `400 ${w * 0.62}px ${conf.letra}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.save(); ponerSombra(ctx, 0.5); ctx.fillStyle = '#fffaf0'; ctx.fillText(txt[i], 0, h * 0.42); ctx.restore();
      ctx.restore();
    }
    ctx.restore();
  }

  /* papelitos: posición exacta para cualquier instante, sin simulación paso a paso */
  function hacerPapelitos(n, semilla, cols, o = {}) {
    const r = azar(semilla), A = [];
    for (let i = 0; i < n; i++) {
      const a = mez(o.a0 === undefined ? -Math.PI * 0.92 : o.a0, o.a1 === undefined ? -Math.PI * 0.08 : o.a1, r()), v = mez(o.v0 || 700, o.v1 || 2300, Math.pow(r(), 0.7));
      A.push({ x: (o.x || 0) + (r() - 0.5) * (o.dx || 30), y: (o.y || 0) + (r() - 0.5) * (o.dy || 10), vx: Math.cos(a) * v, vy: Math.sin(a) * v, k: mez(1.5, 2.7, r()), g: mez(150, 330, r()), w: mez(12, 25, r()), h: mez(8, 16, r()), g0: r() * TAU, gv: mez(-6, 6, r()), f0: r() * TAU, fv: mez(5, 13, r()), c: cols[Math.floor(r() * cols.length)], q: r() < 0.24 ? 1 : 0, s: r() * TAU, d: r() * (o.demora || 0) });
    }
    return A;
  }
  function papelitos(ctx, A, T, k = 1) {
    ctx.save();
    for (const p of A) {
      const t = T - p.d; if (t <= 0) continue;
      const e = (1 - Math.exp(-p.k * t)) / p.k, x = p.x + (p.vx * e + Math.sin(t * 2.2 + p.s) * 24 * lim(t)) * k, y = p.y + (p.vy * e + p.g * (t - e)) * k;
      const f = Math.cos(p.f0 + p.fv * t);
      ctx.save(); ctx.translate(x, y); ctx.rotate(p.g0 + p.gv * t); ctx.scale(k, k * (Math.abs(f) < 0.12 ? 0.12 : f));
      ctx.fillStyle = f > 0 ? p.c : tono(p.c, -0.18);
      if (p.q) { ctx.beginPath(); ctx.arc(0, 0, p.h * 0.72, 0, TAU); ctx.fill(); } else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    ctx.restore();
  }

  /* llama de papel: k 0 apagada, 1 prendida */
  function llama(ctx, x, y, r, t, k) {
    if (k <= 0.01) return;
    const m = 1 + Math.sin(t * 13) * 0.05 + Math.sin(t * 21 + 1) * 0.04, s = Math.sin(t * 9) * 0.07;
    ctx.save(); ctx.translate(x, y);
    const g = ctx.createRadialGradient(0, -r * 0.9, 0, 0, -r * 0.9, r * 4.6); g.addColorStop(0, `rgba(255,214,120,${0.5 * k})`); g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -r * 0.9, r * 4.6, 0, TAU); ctx.fill();
    ctx.rotate(s); ctx.scale(k, k * m);
    papel(ctx, trazo(`M0,${-r * 2.5} C${r * 0.3},${-r * 1.6} ${r * 0.98},${-r * 1.1} ${r * 0.86},${-r * 0.36} C${r * 0.74},${r * 0.3} ${-r * 0.74},${r * 0.3} ${-r * 0.86},${-r * 0.36} C${-r * 0.98},${-r * 1.1} ${-r * 0.3},${-r * 1.6} 0,${-r * 2.5} Z`), '#ff8a3c', { sombra: 0.2, borde: r * 0.1 });
    ctx.fillStyle = '#ffd257'; ctx.beginPath(); ctx.moveTo(0, -r * 1.65); ctx.bezierCurveTo(r * 0.6, -r * 0.85, r * 0.6, r * 0.1, 0, r * 0.12); ctx.bezierCurveTo(-r * 0.6, r * 0.1, -r * 0.6, -r * 0.85, 0, -r * 1.65); ctx.fill();
    ctx.fillStyle = '#fff6d6'; ctx.beginPath(); ctx.ellipse(0, -r * 0.34, r * 0.26, r * 0.4, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function humo(ctx, x, y, T, k = 1) {
    if (T <= 0 || T > 1.6) return;
    ctx.save(); ctx.globalAlpha = 0.5 * (1 - T / 1.6); ctx.strokeStyle = '#fff6e6'; ctx.lineWidth = 5 * k; ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i <= 20; i++) { const u = i / 20, yy = y - u * 90 * T * k, xx = x + Math.sin(u * 5 + T * 5) * 12 * u * k; i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
    ctx.stroke(); ctx.restore();
  }
  /* vela con forma de número; devuelve dónde va la llama */
  function vela(ctx, d, x, y, tam, c, k, t) {
    ctx.save(); ctx.translate(x, y); ctx.font = `400 ${tam}px ${conf.letra}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = tam * 0.045; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -tam * 0.7); ctx.lineTo(0, -tam * 0.88); ctx.stroke();
    ctx.save(); ponerSombra(ctx, 0.9); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = tam * 0.17; ctx.strokeText(d, 0, 0); ctx.restore();
    ctx.fillStyle = c; ctx.fillText(d, 0, 0);
    ctx.restore();
    llama(ctx, x, y - tam * 0.92, tam * 0.13, t, k);
    return [x, y - tam * 0.92];
  }

  /* torta de tres pisos; origen: centro del plato */
  function torta(ctx, o) {
    const pal = o.pal || PALETAS.merienda, t = o.t || 0, n = String(o.edad === undefined ? 17 : o.edad), sube = o.sube === undefined ? 1 : o.sube;
    const F = i => (Array.isArray(o.fuego) ? (o.fuego[i] === undefined ? 0 : o.fuego[i]) : o.fuego === undefined ? 1 : o.fuego);
    /* blonda */
    ctx.save();
    const bl = new Path2D(), N = 26;
    for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, m = (a + b) / 2, P2 = (q, k) => [Math.cos(q) * 196 * k, Math.sin(q) * 44 * k]; const p0 = P2(a, 0.94), p1 = P2(m, 1.12), p2 = P2(b, 0.94); if (!i) bl.moveTo(p0[0], p0[1]); bl.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]); }
    bl.closePath(); papel(ctx, bl, '#fffaf0', { borde: 2 }); 
    ctx.fillStyle = alfa(pal.capas[2], 0.4); for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * 184, Math.sin(a) * 41, 3.4, 0, TAU); ctx.fill(); }
    const pisos = [
      { rx: 150, ry: 33, h: 84, c: o.c1 || '#ffd9c0', ic: '#fffaf0', r: '#ee5563' },
      { rx: 112, ry: 25, h: 70, c: o.c2 || '#8fd9cb', ic: '#fffaf0', r: '#ffbf47' },
      { rx: 76, ry: 17, h: 60, c: o.c3 || '#ff9aa4', ic: '#fffaf0', r: '#35aea6' },
    ];
    let y = -4;
    pisos.forEach((p, i) => {
      const e = curva.resorte(tramo(sube, i * 0.24, i * 0.24 + 0.5)); if (e <= 0.01) return;
      const h = p.h * e, rx = p.rx * (0.7 + 0.3 * e), ry = p.ry * (0.7 + 0.3 * e);
      const lado = new Path2D(); lado.moveTo(-rx, y - h); lado.lineTo(-rx, y); lado.ellipse(0, y, rx, ry, 0, Math.PI, 0, true); lado.lineTo(rx, y - h); lado.ellipse(0, y - h, rx, ry, 0, 0, Math.PI, false); lado.closePath();
      papel(ctx, lado, p.c, { borde: 2.2 });
      ctx.save(); ctx.clip(lado);
      const som = ctx.createLinearGradient(-rx, 0, rx, 0); som.addColorStop(0, 'rgba(255,255,255,.28)'); som.addColorStop(0.35, 'rgba(255,255,255,0)'); som.addColorStop(1, 'rgba(120,30,70,.24)'); ctx.fillStyle = som; ctx.fillRect(-rx, y - h - ry, rx * 2, h + ry * 2);
      ctx.fillStyle = alfa('#fffaf0', 0.8);
      if (i === 0) for (let j = -5; j <= 5; j++) { const a = j / 5.5 * Math.PI / 2, X = Math.sin(a) * rx, Y = y - h * 0.36 + Math.cos(a) * ry; ctx.beginPath(); ctx.ellipse(X, Y, 5 * Math.cos(a) + 1.2, 6, 0, 0, TAU); ctx.fill(); }
      if (i === 1) for (let j = -6; j <= 6; j++) { const a = j / 6.5 * Math.PI / 2, X = Math.sin(a) * rx, Y = y + Math.cos(a) * ry; ctx.fillRect(X - 3 * Math.cos(a), Y - h, 6 * Math.cos(a) + 0.6, h); }
      ctx.restore();
      /* glaseado que chorrea */
      const g = new Path2D(), m = 9; g.ellipse(0, y - h, rx, ry, 0, Math.PI, 0, false);
      for (let j = 0; j < m; j++) { const a = j / m * Math.PI, b = (j + 1) / m * Math.PI, xa = Math.cos(a) * rx, xb = Math.cos(b) * rx, yb = y - h + Math.sin(b) * ry, la = (j % 2 ? 15 : 25) * e, xm = (xa + xb) / 2, ym = y - h + Math.sin((a + b) / 2) * ry; g.bezierCurveTo(xa, y - h + Math.sin(a) * ry + la, xm + (xa - xb) * 0.22, ym + la * 1.4, xm, ym + la * 1.36); g.bezierCurveTo(xm - (xa - xb) * 0.22, ym + la * 1.4, xb, yb + la, xb, yb + (j === m - 1 ? 0 : 5)); }
      g.closePath(); papel(ctx, g, p.ic, { sombra: 0.6, borde: 1.8 });
      ctx.fillStyle = alfa(p.c, 0.35); ctx.beginPath(); ctx.ellipse(0, y - h, rx * 0.86, ry * 0.78, 0, 0, TAU); ctx.fill();
      /* rositas de papel al pie */
      const nr = 7; for (let j = 0; j < nr; j++) { const a = (j + 0.5) / nr * Math.PI, X = Math.cos(a) * rx, Y = y + Math.sin(a) * ry; rulo(ctx, X, Y, (i ? 9 : 11) * e, j, p.r, '#fff0dc', { vueltas: 1.9, sombra: 0.5 }); }
      y -= h;
    });
    const pts = [], ev = curva.resorte(tramo(sube, 0.66, 1)), pv = o.velas === undefined ? 1 : o.velas;
    if (ev > 0.01 && pv > 0.01) {
      const tam = 74 * ev, sep = n.length > 1 ? 58 : 0;
      for (let i = 0; i < n.length; i++) pts.push(vela(ctx, n[i], (i - (n.length - 1) / 2) * sep, y + 6 - (Array.isArray(o.cae) ? o.cae[i] || 0 : 0), tam, i % 2 ? '#35aea6' : '#ee5563', F(i), t + i));
    }
    ctx.restore();
    return pts;
  }

  /* ---------- la calesita ----------
     origen: centro del piso. giro en radianes; una vuelta es un año. */
  function calesita(ctx, o) {
    const pal = o.pal || PALETAS.merienda, t = o.t || 0, th = o.giro || 0, sube = o.sube === undefined ? 1 : o.sube, luces = o.luces === undefined ? 1 : o.luces;
    const [A, B] = pal.carpa, oro = pal.oro, alto = 440;
    const e1 = curva.resorte(tramo(sube, 0, 0.45)), e2 = curva.pasa(tramo(sube, 0.18, 0.55)), e3 = curva.resorte(tramo(sube, 0.42, 1));
    const RX = 300, RY = 60, techoY = -alto * lim(e2, 0, 1.05), CR = 326 * Math.max(0.12, e3), CRY = 56 * Math.max(0.12, e3), punta = techoY - 206 * (0.45 + 0.55 * e3);
    const lista = o.ponis || ORDEN.map(k => PONIS[k]), n = lista.length, sitios = [];
    ctx.save();

    /* piso */
    const base = new Path2D(), R1 = RX * e1, R1y = RY * e1, bh = 46 * lim(e1);
    base.moveTo(-R1, 0); base.lineTo(-R1 * 1.03, bh); base.ellipse(0, bh, R1 * 1.03, R1y * 1.03, 0, Math.PI, 0, true); base.lineTo(R1, 0); base.closePath();
    papel(ctx, base, pal.canto, { borde: 2.6 });
    ctx.save(); ctx.clip(base);
    const M = 20; for (let i = 0; i < M; i++) { const a = th + i / M * TAU, c = Math.cos(a); if (c < 0.02) continue; const X = Math.sin(a) * R1, Y = c * R1y + bh * 0.52; ctx.fillStyle = i % 2 ? B : oro; ctx.beginPath(); ctx.moveTo(X, Y - 13); ctx.lineTo(X + 13 * c + 1, Y); ctx.lineTo(X, Y + 13); ctx.lineTo(X - 13 * c - 1, Y); ctx.fill(); }
    const so = ctx.createLinearGradient(-R1, 0, R1, 0); so.addColorStop(0, 'rgba(255,255,255,.22)'); so.addColorStop(0.4, 'rgba(255,255,255,0)'); so.addColorStop(1, `rgba(${conf.sombra},.3)`); ctx.fillStyle = so; ctx.fillRect(-R1 * 1.1, -R1y, R1 * 2.2, bh + R1y * 2.4);
    ctx.restore();
    papel(ctx, elipse(0, 0, R1, R1y), pal.piso, { borde: 2.4 });
    ctx.strokeStyle = alfa(tono(pal.piso, -0.4), 0.3); ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) { const a = th + i / 16 * TAU; ctx.beginPath(); ctx.moveTo(Math.sin(a) * R1 * 0.2, Math.cos(a) * R1y * 0.2); ctx.lineTo(Math.sin(a) * R1 * 0.97, Math.cos(a) * R1y * 0.97); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(0, 0, R1 * 0.93, R1y * 0.93, 0, 0, TAU); ctx.stroke();

    /* ponis en órbita */
    for (let i = 0; i < n; i++) {
      const a = th - i / n * TAU, s = Math.sin(a), c = Math.cos(a), ent = o.entra ? o.entra(i) : 1;
      const boing = Math.sin(t * 2.6 + i * 2.1) * 20;
      sitios.push({ i, P: lista[i], x: s * 212, z: c, y: c * 40, e: mez(0.72, 1.06, (c + 1) / 2), dir: (c >= 0 ? 1 : -1) * Math.max(0.42, Math.pow(Math.abs(c), 0.5)), boing, ent });
    }
    sitios.sort((a, b) => a.z - b.z);
    const cano = q => {
      const y0 = techoY + q.z * CRY * 0.62, y1 = q.y, w = 7.5 * q.e, p = new Path2D(); p.rect(q.x - w / 2, y0, w, Math.max(0, y1 - y0));
      papel(ctx, p, q.z < 0 ? tono(oro, -0.2) : oro, { sombra: 0.5, borde: 1.4 });
      ctx.save(); ctx.clip(p); ctx.strokeStyle = alfa('#fffaf0', 0.55); ctx.lineWidth = 2.4; for (let y = y0 - 10; y < y1 + 10; y += 15) { ctx.beginPath(); ctx.moveTo(q.x - w, y + 6); ctx.lineTo(q.x + w, y - 2); ctx.stroke(); } ctx.restore();
    };
    const montar = q => {
      cano(q);
      if (q.ent <= 0.01) return;
      ctx.save();
      /* sombra en el piso */
      ctx.fillStyle = `rgba(${conf.sombra},.17)`; ctx.beginPath(); ctx.ellipse(q.x, q.y + 3, 64 * q.e, 11 * q.e, 0, 0, TAU); ctx.fill();
      const mv = o.mueve ? o.mueve(q.i) : 0; ctx.translate(q.x, q.y - 34 * q.e - q.boing * q.e * (mv ? 0 : 1) - (1 - q.ent) * 120 - mv); ctx.scale(q.e * q.dir * q.ent, q.e * q.ent);
      if (q.z < -0.1 && o.lejos !== false) ctx.globalAlpha = 1;
      const pose = Object.assign(poses.calesita(t, q.i), o.pose ? o.pose(q.i, q) : null);
      if (q.dir < 0) pose.espejo = 1;
      if (o.dibuja) o.dibuja(ctx, q, pose); else dibujarPoni(ctx, q.P, pose);
      ctx.restore();
    };
    const col = () => {
      const w = 60 * lim(e2 + 0.2), p = new Path2D(); p.moveTo(-w, 0); p.lineTo(-w, techoY + 20); p.lineTo(w, techoY + 20); p.lineTo(w, 0); p.ellipse(0, 0, w, 13, 0, 0, Math.PI); p.closePath();
      papel(ctx, p, B, { borde: 2 });
      ctx.save(); ctx.clip(p);
      const K = 10; for (let i = 0; i < K; i++) { const a = th * 1 + i / K * TAU, b = th + (i + 1) / K * TAU; if (Math.cos((a + b) / 2) < -0.05) continue; const x0 = Math.sin(a) * w, x1 = Math.sin(b) * w; ctx.fillStyle = i % 2 ? alfa(A, 0.9) : alfa(oro, 0.75); ctx.fillRect(Math.min(x0, x1), techoY, Math.abs(x1 - x0) + 0.5, -techoY + 20);
        const m = (a + b) / 2, X = Math.sin(m) * w, cw = Math.cos(m) * 11; ctx.fillStyle = B; for (let y = -46; y > techoY + 50; y -= 62) { ctx.beginPath(); ctx.moveTo(X, y - 20); ctx.lineTo(X + cw, y); ctx.lineTo(X, y + 20); ctx.lineTo(X - cw, y); ctx.fill(); } }
      const g = ctx.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(${conf.sombra},.36)`); ctx.fillStyle = g; ctx.fillRect(-w, techoY, w * 2, -techoY + 20);
      ctx.restore();
    };
    /* techo por dentro */
    papel(ctx, elipse(0, techoY + 6, CR * 0.98, CRY), tono(A, -0.42), { sombra: 0.4, borde: 0 });
    if (o.brillo !== 0 && luces > 0) { const g = ctx.createRadialGradient(0, -alto * 0.45, 20, 0, -alto * 0.45, 330); g.addColorStop(0, `rgba(255,236,170,${0.5 * luces})`); g.addColorStop(1, 'rgba(255,220,140,0)'); ctx.fillStyle = g; ctx.fillRect(-340, -alto - 20, 680, alto + 60); }
    sitios.filter(q => q.z < 0).forEach(montar); if (e2 > 0.02) col(); sitios.filter(q => q.z >= 0).forEach(montar);

    /* carpa a gajos: gira con todo lo demás */
    const G = 14, gajos = [];
    for (let i = 0; i < G; i++) { const a = th + i / G * TAU, b = th + (i + 1) / G * TAU, m = (a + b) / 2; gajos.push({ i, a, b, m, z: Math.cos(m) }); }
    gajos.sort((p, q) => p.z - q.z);
    const borde = a => [Math.sin(a) * CR, techoY + Math.cos(a) * CRY];
    for (const g of gajos) {
      if (g.z < -0.35) continue;
      const p = new Path2D(), P0 = borde(g.a), P1 = borde(g.b); p.moveTo(0, punta); p.quadraticCurveTo(P0[0] * 0.36, mez(punta, P0[1], 0.62), P0[0], P0[1]);
      for (let j = 1; j <= 6; j++) { const q = borde(mez(g.a, g.b, j / 6)); p.lineTo(q[0], q[1]); } p.quadraticCurveTo(P1[0] * 0.36, mez(punta, P1[1], 0.62), 0, punta); p.closePath();
      const c = g.i % 2 ? A : B, l = Math.sin(g.m - (-0.7)); papel(ctx, p, l > 0.25 ? tono(c, -0.16 * (l - 0.25)) : c, { sombra: 0.25, borde: 1.8 });
    }
    /* volado con puntas y borlas */
    for (const g of gajos) {
      if (g.z < 0.03) continue;
      const P0 = borde(g.a), P1 = borde(g.b), Pm = borde(g.m), h = 52 * lim(e3), p = new Path2D(); p.moveTo(P0[0], P0[1]); for (let j = 1; j <= 6; j++) { const q = borde(mez(g.a, g.b, j / 6)); p.lineTo(q[0], q[1]); } p.bezierCurveTo(P1[0], P1[1] + h * 0.9, Pm[0] + (P1[0] - P0[0]) * 0.18, Pm[1] + h, Pm[0], Pm[1] + h * 1.02); p.bezierCurveTo(Pm[0] - (P1[0] - P0[0]) * 0.18, Pm[1] + h, P0[0], P0[1] + h * 0.9, P0[0], P0[1]); p.closePath();
      const c = g.i % 2 ? B : A; papel(ctx, p, c, { sombra: 0.8, borde: 1.8 }); papel(ctx, circulo(Pm[0], Pm[1] + h * 1.06, 6.4 * lim(e3)), oro, { sombra: 0.4, borde: 1.2 });
    }
    /* foquitos */
    for (let i = 0; i < G * 2; i++) {
      const a = th + i / (G * 2) * TAU, c = Math.cos(a); if (c < -0.02) continue; const q = borde(a), on = luces * (0.55 + 0.45 * Math.sin(t * 7 + i * Math.PI));
      if (on > 0.3) { const g = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], 22); g.addColorStop(0, `rgba(255,232,150,${0.65 * on})`); g.addColorStop(1, 'rgba(255,220,130,0)'); ctx.fillStyle = g; ctx.fillRect(q[0] - 22, q[1] - 22, 44, 44); }
      papel(ctx, circulo(q[0], q[1], 6.4), luces > 0 ? mezcla(tono(oro, -0.2), '#fffbe0', lim(on)) : tono(oro, -0.3), { sombra: 0.35, borde: 1.1 });
    }
    /* punta: banderín */
    if (e3 > 0.1) {
      ctx.save(); ctx.translate(0, punta + 4); ctx.strokeStyle = tono(oro, -0.15); ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -62 * lim(e3)); ctx.stroke();
      const fl = Math.sin(t * 3.4) * 7; papel(ctx, trazo(`M2,-62 C24,${-70 + fl} 42,${-50 - fl} 66,${-58 + fl} L56,${-44 + fl * 0.6} L68,${-32 + fl} C44,${-26 - fl} 24,${-42 + fl} 2,-34 Z`), pal.acento === A ? oro : pal.acento, { borde: 1.6 });
      rulo(ctx, 0, 2, 14, t * 0.4, oro, '#fff6d8', { vueltas: 2.1 }); ctx.restore();
    }
    /* cartel */
    if (o.cartel) {
      const w = 392, h = 92, y = techoY - 34, l = o.cartel, es = o.cartelK === undefined ? 1 : o.cartelK; if (es > 0.01) {
        ctx.save(); ctx.translate(0, y); ctx.scale(es, es);
        const p = trazo(`M${-w / 2},${-h / 2 + 10} Q0,${-h / 2 - 26} ${w / 2},${-h / 2 + 10} L${w / 2 + 14},${h / 2} Q0,${h / 2 - 32} ${-w / 2 - 14},${h / 2} Z`); papel(ctx, p, pal.capas[0], { borde: 3, sombra: 1.4 });
        ctx.save(); ctx.clip(p); ctx.strokeStyle = oro; ctx.lineWidth = 9; ctx.stroke(p); ctx.restore();
        ctx.font = `400 58px ${conf.letra}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (let i = 0; i < l.length; i++) { const u = (i - (l.length - 1) / 2), on = o.letras === undefined ? 1 : lim(o.letras * l.length - i); ctx.save(); ctx.translate(u * 68, -13 + u * u * 3.4); ctx.rotate(u * 0.05); const z = 0.4 + 0.6 * curva.resorte(on); ctx.scale(z, z); ctx.globalAlpha = lim(on * 3); ponerSombra(ctx, 0.7); ctx.fillStyle = '#fffaf0'; ctx.fillText(l[i], 0, 0); ctx.restore(); }
        ctx.restore();
      }
    }
    ctx.restore();
    return sitios;
  }

  raiz.Ponis = {
    TAU, lim, mez, tramo, curva, azar, mezcla, tono, alfa, rgb,
    PALETAS, PONIS, ORDEN, conf, papel, circulo, elipse, trazo, rulo, hoja, cinta, abanico, mono, bonete, luz, escala, ponerSombra,
    dibujarPoni, poses, parpadeo, pie,
    marco, capa, nube, estrella, loma, arbol, banderines, hacerPapelitos, papelitos, llama, humo, vela, torta, calesita,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
