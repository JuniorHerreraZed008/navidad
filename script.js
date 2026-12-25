'use strict';

const $ = id => document.getElementById(id);
const cArbol = $('arbol'), cNieve = $('nieve');
const ctx = cArbol.getContext('2d'), ctxN = cNieve.getContext('2d');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TEXTO = 'FELIZ·NAVIDAD·PAZ·AMOR·ESPERANZA·FAMILIA·ALEGRÍA·UNIÓN·FE·';
const azar = (a, b) => a + Math.random() * (b - a);
const letra = () => TEXTO[Math.floor(Math.random() * TEXTO.length)];

let W, H, letras = [], lluvia = [], copos = [], suelo = [], estrella, tam, inicio;

/* ---------- Preparación ---------- */
function ajustar(c, x) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  c.width = W * dpr;
  c.height = H * dpr;
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function construir() {
  W = innerWidth;
  H = innerHeight;
  ajustar(cArbol, ctx);
  ajustar(cNieve, ctxN);

  const arriba = $('cabecera').getBoundingClientRect().bottom + 45;
  const abajo = $('pie').getBoundingClientRect().top - 8;
  const alto = Math.max(abajo - arriba, 140);
  tam = Math.max(8, Math.min(16, alto / 34));
  const fila = tam * 1.1, col = tam * 0.72;
  const filas = Math.floor(alto / fila) - 3;
  const anchoMax = Math.min(W * 0.92, alto * 0.95);

  letras = [];
  let i = 0;
  const agregar = (x, y, f, tronco) => {
    const adorno = !tronco && Math.random() < 0.07;
    letras.push({
      x, y, adorno,
      ch: TEXTO[i++ % TEXTO.length],
      color: tronco ? '#c98a4b' : adorno
        ? ['#ff4d6d', '#ffd66b', '#5bc8ff'][i % 3]
        : `hsl(${azar(125, 150)},75%,${azar(45, 65)}%)`,
      espera: (filas + 3 - f) * 0.4 + azar(0, 1.5),
      vel: azar(90, 150)
    });
  };

  for (let f = 0; f < filas; f++) {
    // Tres pisos de ramas, cada uno más ancho que el anterior
    const p = f / filas, piso = (p * 3) % 1;
    const ancho = anchoMax * Math.min(1, p * 0.75 + piso * 0.28 + 0.03);
    const n = Math.max(1, Math.round(ancho / col));
    for (let k = 0; k < n; k++) agregar(W / 2 + (k - (n - 1) / 2) * col, arriba + f * fila, f, false);
  }
  for (let f = filas; f < filas + 3; f++)
    for (let k = -2; k <= 2; k++) agregar(W / 2 + k * col, arriba + f * fila, f, true);

  estrella = { x: W / 2, y: arriba - 16, r: Math.min(24, tam * 1.8) };
  lluvia = Array.from({ length: Math.floor(W / 28) }, (_, k) => ({ x: k * 28 + 10, y: azar(-H, H), v: azar(50, 130) }));
  copos = Array.from({ length: quieto ? 60 : Math.min(260, Math.floor(W / 4)) }, () => nuevoCopo(true));
  suelo = new Array(Math.ceil(W / 4) + 1).fill(0);
  inicio = performance.now() - (quieto ? 60000 : 0);
}

/* ---------- Árbol estilo Matrix ---------- */
function dibujarArbol(t, dt) {
  ctx.clearRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${tam}px Consolas, "Courier New", monospace`;

  // Lluvia de código de fondo
  ctx.fillStyle = '#22d66b';
  for (const g of lluvia) {
    g.y += g.v * dt;
    if (g.y > H + 100) g.y = azar(-200, 0);
    for (let k = 0; k < 6; k++) {
      ctx.globalAlpha = 0.18 - k * 0.028;
      ctx.fillText(TEXTO[(k + Math.floor(g.y / 40) + TEXTO.length) % TEXTO.length] || '·', g.x, g.y - k * tam);
    }
  }

  let listo = true;
  for (const l of letras) {
    const e = t - l.espera;
    const y = -20 + e * l.vel;
    if (e < 0 || y < l.y) {
      listo = false;
      if (e < 0) continue;
      for (let k = 0; k < 5; k++) {
        ctx.globalAlpha = 1 - k * 0.2;
        ctx.fillStyle = k ? '#19b857' : '#e5ffe9';
        ctx.fillText(k ? letra() : l.ch, l.x, y - k * tam);
      }
      continue;
    }
    ctx.globalAlpha = l.adorno ? 0.7 + 0.3 * Math.sin(t * 4 + l.x) : 1;
    ctx.fillStyle = l.color;
    ctx.shadowColor = l.color;
    ctx.shadowBlur = l.adorno ? 12 : 0;
    ctx.fillText(l.adorno ? '●' : l.ch, l.x, l.y);
    ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = 1;
  if (listo) dibujarEstrella(t);
}

function dibujarEstrella(t) {
  const { x, y, r } = estrella;
  const pulso = 1 + Math.sin(t * 3) * 0.08;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulso, pulso);
  ctx.shadowColor = '#ffcc33';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#ffe17a';
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = k * Math.PI / 5 - Math.PI / 2, d = k % 2 ? r * 0.45 : r;
    ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/* ---------- Nieve que se acumula ---------- */
function nuevoCopo(inicial) {
  return { x: azar(0, W), y: inicial ? azar(-H, H * 0.6) : -5, r: azar(1.2, 2.8), v: azar(25, 65), f: azar(0, 6.28) };
}

function dibujarNieve(t, dt) {
  ctxN.clearRect(0, 0, W, H);
  ctxN.fillStyle = '#f2f8ff';
  const tope = Math.min(70, H * 0.09);

  for (let k = 0; k < copos.length; k++) {
    const c = copos[k];
    c.y += c.v * dt;
    c.x += Math.sin(t + c.f) * 12 * dt;
    const i = Math.max(0, Math.min(suelo.length - 1, Math.round(c.x / 4)));
    if (c.y >= H - suelo[i]) {
      for (let d = -3; d <= 3; d++) {
        const j = i + d;
        if (j >= 0 && j < suelo.length && suelo[j] < tope) suelo[j] += c.r * (4 - Math.abs(d)) * 0.09;
      }
      copos[k] = nuevoCopo(false);
      continue;
    }
    ctxN.beginPath();
    ctxN.arc(c.x, c.y, c.r, 0, 6.28);
    ctxN.fill();
  }

  // Suaviza los montículos y dibuja la capa acumulada
  ctxN.beginPath();
  ctxN.moveTo(0, H);
  for (let i = 0; i < suelo.length; i++) {
    const izq = suelo[i - 1] ?? suelo[i], der = suelo[i + 1] ?? suelo[i];
    suelo[i] += ((izq + der) / 2 - suelo[i]) * 0.08;
    ctxN.lineTo(i * 4, H - suelo[i]);
  }
  ctxN.lineTo(W, H);
  ctxN.fill();
}

/* ---------- Renos ---------- */
const RENO = `<svg viewBox="0 0 120 90">
  <g stroke="#8a5a32" stroke-width="6" stroke-linecap="round">
    <path class="pata" d="M32 52l-6 26"/><path class="pata b" d="M43 54l2 26"/>
    <path class="pata" d="M65 54l-2 26"/><path class="pata b" d="M75 50l9 25"/>
  </g>
  <g fill="#a8703f">
    <ellipse cx="54" cy="48" rx="30" ry="15"/><path d="M70 44L84 22l12 8-14 24z"/>
    <ellipse cx="96" cy="27" rx="15" ry="10"/><path d="M25 42l-10-8 12 1z"/>
  </g>
  <path d="M90 19L84 3m3 8l-10-4M96 18l6-15m-3 8l11-4" stroke="#e6c99a" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M74 36l15 10" stroke="#e8364f" stroke-width="5"/>
  <circle cx="98" cy="24" r="2" fill="#111"/><circle class="nariz" cx="111" cy="29" r="4"/>
</svg>`;

[[18, 16, 0, 110], [27, 19, -7, 75], [12, 24, -15, 60]].forEach(([top, dur, retraso, ancho]) => {
  const d = document.createElement('div');
  d.className = 'reno';
  d.style.cssText = `top:${top}%;width:${ancho}px;animation-duration:${dur}s;animation-delay:${retraso}s`;
  d.innerHTML = RENO;
  $('renos').appendChild(d);
});

/* ---------- Papá Noel en su trineo ---------- */
const santa = document.createElement('div');
santa.id = 'santa';
santa.setAttribute('aria-hidden', 'true');
const renoChico = RENO.replace('<svg viewBox="0 0 120 90">', '<svg x="102" y="6" width="96" height="66" viewBox="0 0 120 90">');
santa.innerHTML = `<svg viewBox="0 0 200 72">
  <path d="M82 42Q115 52 180 30" stroke="#ffd66b" stroke-width="2" fill="none"/>
  <ellipse cx="22" cy="28" rx="17" ry="18" fill="#7a4a22"/>
  <circle cx="54" cy="35" r="17" fill="#d9213b"/>
  <rect x="38" y="41" width="32" height="5" fill="#111"/>
  <circle cx="57" cy="19" r="10" fill="#f4c7a1"/>
  <path d="M47 21q10 24 22 0q-11 7-22 0z" fill="#fff"/>
  <path d="M47 14Q56-6 37 6L48 14z" fill="#d9213b"/>
  <rect x="46" y="11" width="22" height="5" rx="2" fill="#fff"/>
  <circle cx="37" cy="7" r="4" fill="#fff"/>
  <circle cx="61" cy="18" r="1.5" fill="#111"/>
  <path d="M8 35h24q10 14 30 4l22-6q4 27-22 28H28Q8 59 8 35z" fill="#b3152d" stroke="#ffd66b" stroke-width="3"/>
  <path d="M24 60v9m38-9v9M6 69h76q14 0 12-13" stroke="#ffd66b" stroke-width="3" fill="none" stroke-linecap="round"/>
  ${renoChico}
</svg>`;
document.body.appendChild(santa);

let vuelo;
function volarSanta() {
  const meta = $('parqueo').getBoundingClientRect();
  const w = innerWidth, h = innerHeight;
  const pos = (x, y, lado = 1) => `translate(${x}px, ${y}px) scaleX(${lado})`;
  if (vuelo) vuelo.cancel();
  santa.classList.remove('parqueado');
  vuelo = santa.animate([
    { transform: pos(-220, h * 0.3), offset: 0 },
    { transform: pos(w * 0.4, h * 0.18), offset: 0.2 },
    { transform: pos(w + 20, h * 0.25), offset: 0.38 },
    { transform: pos(w + 20, h * 0.4, -1), offset: 0.39 },
    { transform: pos(-220, h * 0.45, -1), offset: 0.64 },
    { transform: pos(-220, h * 0.4), offset: 0.65 },
    { transform: pos(meta.left, meta.top - 60), offset: 0.88 },
    { transform: pos(meta.left, meta.top), offset: 1 }
  ], { duration: quieto ? 1 : 15000, delay: quieto ? 0 : 3000, fill: 'both', easing: 'ease-in-out' });
  vuelo.onfinish = () => santa.classList.add('parqueado');
}

/* ---------- Música ---------- */
const musica = $('musica'), btnPlay = $('btnPlay');
musica.volume = 0.7;

function volumen(cambio) {
  musica.volume = Math.min(1, Math.max(0, Math.round((musica.volume + cambio) * 10) / 10));
  $('volumen').textContent = Math.round(musica.volume * 100) + '%';
}
btnPlay.onclick = () => {
  if (musica.paused) musica.play().catch(() => { btnPlay.textContent = 'Falta musica.mp3'; });
  else musica.pause();
};
musica.onplay = () => { btnPlay.textContent = '⏸ Pausar'; };
musica.onpause = () => { btnPlay.textContent = '▶ Música'; };
$('btnMenos').onclick = () => volumen(-0.1);
$('btnMas').onclick = () => volumen(0.1);

/* ---------- Frases ---------- */
const FRASES = [
  'Que la paz llene tu hogar',
  'Que nunca falte amor en tu mesa',
  'Gracias por ser parte de este año',
  'Felices fiestas y un próspero 2027'
];
let n = 0;
setInterval(() => {
  const el = $('frase');
  el.classList.add('oculta');
  setTimeout(() => { el.textContent = FRASES[++n % FRASES.length]; el.classList.remove('oculta'); }, 800);
}, 5000);

/* ---------- Bucle principal ---------- */
let antes = performance.now();
function animar(ahora) {
  const dt = Math.min((ahora - antes) / 1000, 0.05);
  antes = ahora;
  const t = (ahora - inicio) / 1000;
  dibujarArbol(t, quieto ? 0 : dt);
  dibujarNieve(t, quieto ? 0 : dt);
  requestAnimationFrame(animar);
}

let espera;
addEventListener('resize', () => {
  clearTimeout(espera);
  espera = setTimeout(() => { construir(); volarSanta(); }, 200);
});

construir();
volarSanta();
requestAnimationFrame(animar);
