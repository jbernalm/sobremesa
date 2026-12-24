'use strict';
/* Sobremesa · navegación, acciones y arranque */
const $ = (s) => document.querySelector(s);
const L = DB.local;
const E = {
  version: 'v4', ruta: { p: 'recetas' }, ed: null, conTengo: false, conRefs: false, modal: null, quieto: false, recargar: false, tarde: false,
  recetas: { q: '', tipo: '', ing: [], val: [], temp: false, orden: 'nuevas' }, vinos: { q: '', tipo: '', orden: 'nuevas' }, referencias: { q: '', tipo: '', orden: 'nuevas' }, destino: 'general', mes: new Date().getMonth(),
};
const TABS = [['recetas', 'cooking-pot', 'Recetas'], ['vinos', 'wine', 'Vinos'], ['referencias', 'bookmark-simple', 'Referencias'], ['ajustes', 'gear-six', 'Ajustes']];
const esTab = (p) => TABS.some((t) => t[0] === p);
const act = () => DB.uno(E.ruta.id);
const com = (r) => L.raciones[r.id] || r.d.comensales;
const compraDe = (id) => (L.compra[id] = L.compra[id] || { tengo: [], extras: [] });

/* ---------- pintar ---------- */
function pintar(y) {
  const { p } = E.ruta, r = act(), main = $('#main');
  let titulo = '', html = '', pie = '', acciones = '';
  if (['receta', 'compra', 'enviar', 'vino', 'referencia'].includes(p) && !r) { titulo = 'No está'; html = '<div class="vacio"><h2>Ya no existe</h2><p>Se ha borrado, quizá desde el otro móvil.</p></div>'; }
  else if (p === 'recetas') { titulo = 'Recetas'; html = V.recetas(E.recetas); } else if (p === 'vinos') { titulo = 'Vinos'; html = V.vinos(E.vinos); } else if (p === 'referencias') { titulo = 'Referencias'; html = V.referencias(E.referencias); } else if (p === 'ajustes') { titulo = 'Ajustes'; html = V.ajustes(); } else if (p === 'temporada') { titulo = 'De temporada'; html = V.calendario(E.mes); } else if (p === 'ayuda') { titulo = 'Ayuda'; html = V.ayuda(); }
  else if (p === 'receta') { html = V.receta(r, com(r), L.quien); acciones = `<button class="b-ico" data-a="editar" aria-label="Editar">${ico('pencil-simple')}</button>`; }
  else if (p === 'referencia') { html = V.referencia(r); acciones = `<button class="b-ico" data-a="editar" aria-label="Editar">${ico('pencil-simple')}</button>`; }
  else if (p === 'vino') { html = V.vino(r, L.quien); acciones = `<button class="b-ico" data-a="editar" aria-label="Editar">${ico('pencil-simple')}</button>`; }
  else if (p === 'compra') { titulo = 'Lista de la compra'; html = V.compra(r, com(r), compraDe(r.id)); pie = V.pieEnviar(false); }
  else if (p === 'enviar') { titulo = 'Enviar receta'; html = V.enviar(r, com(r)); pie = V.pieEnviar(!!r.d.foto && !!navigator.canShare); }
  else if (p === 'editor') {
    const c = E.ed.col; titulo = E.ed.id ? 'Editar' : { receta: 'Receta nueva', vino: 'Vino nuevo', referencia: 'Referencia nueva' }[c];
    html = { receta: V.edReceta, vino: V.edVino, referencia: V.edRef }[c](E.ed.d, !E.ed.id);
    pie = `<div class="pie">${V.btn('atras', '', 'Cancelar', 'sec')}${V.btn('guardar', 'check', 'Guardar', 'pri')}</div>`;
  }
  if (E[p] && esTab(p)) pie = `<button class="fab" data-a="nuevo" aria-label="${{ recetas: 'Receta nueva', vinos: 'Vino nuevo', referencias: 'Referencia nueva' }[p]}">${ico('plus')}</button>`;
  $('#barra').innerHTML = `${esTab(p) ? '' : `<button class="b-ico" data-a="atras" aria-label="Atrás">${ico('caret-left')}</button>`}<h1>${titulo}</h1>${acciones}${p === 'editor' ? '' : '<button class="nube" data-a="nube"></button>'}`;
  main.innerHTML = html; $('#pie').innerHTML = pie;
  $('#nav').innerHTML = TABS.map(([k, i, t]) => `<button data-a="tab" data-x="${k}" class="${k === p ? 'activo' : ''}"${k === p ? ' aria-current="page"' : ''}>${ico(i)}<span>${t}</span></button>`).join('');
  document.body.className = `p-${p}${esTab(p) ? '' : ' sin-nav'}`;
  nube(); fotos(main); despierta(); tempos(); const cm = $('#meses .activo'); if (cm) $('#meses').scrollLeft = cm.offsetLeft - 60;
  document.querySelectorAll('textarea').forEach(alto);
  scrollTo(0, y || 0);
}
function repintar() { // sin perder el comentario que se esté escribiendo
  const c = $('#coment'), t = c && c.value, foco = c && document.activeElement === c;
  pintar(scrollY);
  const n = $('#coment'); if (n && t) { n.value = t; alto(n); if (foco) n.focus({ preventScroll: true }); }
}
const trozo = (s, html) => { const n = $(s); if (n) { n.innerHTML = html; fotos(n); n.querySelectorAll('textarea').forEach(alto); } };
function fotos(raiz) {
  raiz.querySelectorAll('img[data-foto]').forEach(async (i) => {
    const u = await DB.url(i.dataset.foto, !!i.dataset.mini).catch(() => null);
    if (i.dataset.enc) encuadre(i, i.dataset.enc.split(' ').map(Number));
    if (u) { i.onload = () => i.classList.add('lista'); i.src = u; } else i.classList.add('falta');
  });
}
function alto(t) { if (t.tagName !== 'TEXTAREA') return; t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; }
function nube() {
  const b = $('.nube'); if (!b) return;
  const n = DB.pendientes().length, on = Sync.lista();
  b.className = `nube b-ico${!on ? ' apagada' : Sync.error ? ' mal' : ''}${Sync.activa ? ' girando' : ''}`;
  b.innerHTML = ico(!on || Sync.error ? 'cloud-slash' : Sync.activa ? 'arrows-clockwise' : n ? 'cloud-arrow-up' : 'cloud-check') + (on && n ? `<i>${n}</i>` : '');
  b.setAttribute('aria-label', !on ? 'Sin conectar con el otro móvil' : n ? `${n} cambios sin enviar. Sincronizar` : 'Todo sincronizado');
}
/* ---------- temporizadores ---------- */
function tempos(solo) {
  const c = $('#tempos'), l = L.tempos;
  if (!solo || c.children.length !== l.length) c.innerHTML = l.map((t) => `<div class="tp" data-r="${t.rid}" data-p="${t.pid}"><button class="tp-n" data-a="tpVer" data-x="${t.rid}">${ico(Tempo.acabado(t) ? 'bell-ringing' : 'timer')}<span><b></b><small>Paso ${t.n} · ${M.esc(t.nombre)}</small></span></button><button class="b-ico" data-a="tpPausa" data-x="${t.rid}|${t.pid}"></button><button class="btn txt" data-a="tpMas" data-x="${t.rid}|${t.pid}" aria-label="Un minuto más">+1</button><button class="b-ico" data-a="tpQuitar" data-x="${t.rid}|${t.pid}" aria-label="Quitar temporizador">${ico('x')}</button></div>`).join('');
  l.forEach((t, i) => {
    const f = c.children[i], fin = Tempo.acabado(t), est = fin ? 'fin' : t.fin ? 'va' : 'para';
    f.querySelector('b').textContent = fin ? Tempo.hace(t) : Tempo.reloj(Tempo.resta(t));
    if (f.dataset.e !== est) { f.dataset.e = est; const b = f.querySelector('[data-a=tpPausa]'); b.hidden = fin; b.innerHTML = ico(t.fin ? 'pause' : 'play'); b.setAttribute('aria-label', t.fin ? 'Pausar' : 'Seguir'); f.querySelector('.tp-n .ico').outerHTML = ico(fin ? 'bell-ringing' : 'timer'); }
  });
  flota();
  document.querySelectorAll('[data-tp]').forEach((b) => { const [r, p] = b.dataset.tp.split('|'), t = Tempo.uno(r, p); b.classList.toggle('va', !!t); if (t) b.querySelector('span').textContent = Tempo.acabado(t) ? '¡Tiempo!' : Tempo.reloj(Tempo.resta(t)) + (t.fin ? '' : ' · en pausa'); else { const s = ((act() || { d: {} }).d.pasos || []).find((x) => x.id === p); if (s && s.m) b.querySelector('span').textContent = M.tiempo(s.m); } });
}
let relojAviso;
function aviso(t, ms) { const a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(relojAviso); relojAviso = setTimeout(() => a.classList.remove('ver'), ms || Math.max(3200, t.length * 60)); }

/* ---------- navegación con el «atrás» del móvil ---------- */
function ir(p, id) { history.replaceState({ ...E.ruta, y: scrollY }, ''); E.ruta = { p, id }; history.pushState(E.ruta, ''); pintar(); }
function sustituir(p, id) { E.ruta = { p, id }; history.replaceState(E.ruta, ''); pintar(); }
const atras = () => history.back();
const sucio = () => E.ed && JSON.stringify(E.ed.d) !== E.ed.orig;
addEventListener('popstate', async (ev) => {
  if (E.modal) { const m = E.modal; E.modal = null; $('#modal').hidden = true; document.body.classList.remove('con-modal'); m.cerrar(); return; }
  if (E.ruta.p === 'editor' && sucio()) {
    history.pushState(E.ruta, '');
    const r = await dialogo('¿Guardar los cambios?', 'Has cambiado cosas y no están guardadas.', [['si', 'Guardar', 'pri'], ['no', 'Descartar', 'sec'], ['', 'Seguir editando', 'txt']]);
    if (r === 'si') guardar(); else if (r === 'no') { cerrarEditor(); atras(); }
    return;
  }
  if (E.ruta.p === 'editor') cerrarEditor();
  const s = ev.state || { p: 'recetas' };
  E.ruta = { p: s.p, id: s.id };
  if (s.p === 'editor' && !E.ed) E.ruta = { p: 'recetas' };
  pintar(s.y);
});
function cerrarEditor() { E.ed = null; DB.borrador.borrar(); if (E.recargar) location.reload(); }

/* ---------- diálogos: cada uno es un paso del historial ---------- */
function abrirModal(html, clase) {
  return new Promise((ok) => {
    let valor = '', hecho = false;
    const m = $('#modal'); m.innerHTML = `<div class="caja ${clase || ''}" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; document.body.classList.add('con-modal');
    E.modal = { cerrar: () => ok(valor), con: (v) => { if (hecho) return; hecho = true; valor = v; history.back(); } };
    history.pushState({ ...E.ruta, modal: 1 }, ''); fotos(m);
  });
}
const dialogo = (t, x, ops) => abrirModal(`<h2>${M.esc(t)}</h2><p>${M.esc(x)}</p><div class="ops">${ops.map(([k, n, c]) => `<button class="btn ${c}" data-a="modal" data-x="${k}">${n}</button>`).join('')}</div>`);
const confirmar = async (t, x, si) => (await dialogo(t, x, [['si', si, 'pri'], ['', 'Cancelar', 'sec']])) === 'si';

/* ---------- pantalla encendida ---------- */
let bloqueoPantalla = null;
async function despierta() {
  const quiere = ((L.despierta && E.ruta.p === 'receta') || Tempo.enMarcha() || Audios.grabando) && document.visibilityState === 'visible';
  try {
    if (quiere && !bloqueoPantalla && navigator.wakeLock) { bloqueoPantalla = await navigator.wakeLock.request('screen'); bloqueoPantalla.addEventListener('release', () => { bloqueoPantalla = null; }); } else if (!quiere && bloqueoPantalla) { await bloqueoPantalla.release(); bloqueoPantalla = null; }
  } catch (e) { bloqueoPantalla = null; }
}
function tema() {
  const o = L.tema === 'oscuro' || (L.tema === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.tema = o ? 'oscuro' : 'claro';
  $('meta[name=theme-color]').content = o ? '#121714' : '#ebdcc8';
}

/* ---------- editor ---------- */
function abrirEditor(col, id, d) {
  const base = col === 'receta' ? { nombre: '', tipo: '', comensales: 4, tiempo: 0, ingredientes: '', pasos: [], valores: [], refs: '', foto: '', enc: [50, 50, 1] } : col === 'referencia' ? { nombre: '', tipo: 'Receta', url: '', notas: '', foto: '', enc: [50, 50, 1] } : { nombre: '', bodega: '', tipo: '', do: '', anada: '', precio: null, lugar: '', notas: '', refs: '', foto: '', enc: [50, 50, 1] };
  const r = id && DB.uno(id), ini = { ...base };
  if (r) for (const k of Object.keys(base)) if (r.d[k] !== undefined) ini[k] = structuredClone(r.d[k]);
  if (col === 'receta' && !ini.pasos.length) ini.pasos = [{ id: M.nuevoId(), x: '', f: '' }];
  E.ed = { col, id: r ? id : null, d: { ...ini, ...(d || {}) }, orig: JSON.stringify(ini) };
  if (d) for (const k of Object.keys(E.ed.d)) if (!(k in base)) delete E.ed.d[k];
  ir('editor');
}
let relojB;
function apuntar() { clearTimeout(relojB); relojB = setTimeout(() => { if (sucio()) DB.borrador.guardar({ col: E.ed.col, id: E.ed.id, d: E.ed.d }); }, 300); }
async function guardar() {
  const { col, id, d } = E.ed;
  d.nombre = d.nombre.trim();
  if (!d.nombre) { aviso('Ponle un nombre'); const i = $('[data-c=nombre]'); if (i) i.focus(); return; }
  const campos = { ...d };
  if (col === 'referencia') { d.url = d.url.trim(); if (d.url && !M.referencias(d.url).some((x) => x.url)) { aviso('El enlace tiene que empezar por https://'); return; } campos.url = d.url; }
  if (col === 'receta') campos.pasos = d.pasos.map((p) => ({ ...p, x: p.x.trim() })).filter((p) => p.x || p.f);
  const nid = id || M.nuevoId();
  try { await DB.cambiar(nid, col, campos); } catch (e) { aviso(e.message); return; }
  clearTimeout(relojB); if (id) delete L.raciones[id]; DB.guardarLocal();
  cerrarEditor(); aviso('Guardado');
  if (id) atras(); else sustituir(col, nid);
}
async function ponerFoto(archivo, sinAjustar) {
  if (!archivo || !E.ed) return;
  aviso('Preparando la foto…');
  try {
    const f = await DB.ponerFoto(archivo);
    if (!E.ed) return;
    if (E.destino === 'general') { E.ed.d.foto = f; E.ed.d.enc = [50, 50, 1]; } else if (E.ed.d.pasos[E.destino]) { E.ed.d.pasos[E.destino].f = f; delete E.ed.d.pasos[E.destino].e; }
    pintarFotos(); apuntar(); $('#aviso').classList.remove('ver');
  } catch (e) { aviso('No se ha podido leer la foto'); return; }
  if (!sinAjustar) ajustar(E.destino);
}
/* Mover con un dedo y ampliar con dos (o con la barra). Se guarda la posición, no se recorta */
async function ajustar(x) {
  const d = E.ed.d, gen = x === 'general', id = gen ? d.foto : d.pasos[x] && d.pasos[x].f; if (!id || E.modal) return;
  let [px, py, z] = (gen ? d.enc : d.pasos[x].e) || [50, 50, 1];
  const fin = abrirModal(`<h2>Ajusta la foto</h2><p>Muévela con el dedo y amplíala con dos.</p><div class="marco ${!gen ? 'paso' : E.ed.col === 'vino' ? 'cuadrado' : ''}" id="marco"><img data-foto="${M.esc(id)}" alt="" draggable="false"></div><label class="zoom">${ico('minus')}<span class="oculto">Ampliar</span><input type="range" id="zoom" min="1" max="4" step="0.01">${ico('plus')}</label><div class="ops dos-b"><button class="btn sec" data-a="modal" data-x="centro">Centrar</button><button class="btn pri" data-a="modal" data-x="ok">Listo</button></div>`);
  const m = $('#marco'), img = m.querySelector('img'), barra = $('#zoom'), dedos = new Map();
  const pon = () => { encuadre(img, [px, py, z]); barra.value = z; };
  const caja = () => { const W = m.clientWidth, H = m.clientHeight, s = Math.max(W / (img.naturalWidth || W), H / (img.naturalHeight || H)) * z; return { W, H, dw: (img.naturalWidth || W) * s, dh: (img.naturalHeight || H) * s }; };
  const lim = (v) => Math.min(100, Math.max(0, v));
  const mueve = (dx, dy) => { const c = caja(); if (c.dw - c.W > 0.5) px = lim(px - dx / (c.dw - c.W) * 100); if (c.dh - c.H > 0.5) py = lim(py - dy / (c.dh - c.H) * 100); };
  const amplia = (nz, fx, fy) => { const a = caja(), u = (fx + px / 100 * (a.dw - a.W)) / a.dw, v = (fy + py / 100 * (a.dh - a.H)) / a.dh; z = Math.min(4, Math.max(1, nz)); const c = caja(); if (c.dw - c.W > 0.5) px = lim((u * c.dw - fx) / (c.dw - c.W) * 100); if (c.dh - c.H > 0.5) py = lim((v * c.dh - fy) / (c.dh - c.H) * 100); };
  const medio = () => { const [p, q] = [...dedos.values()], r = m.getBoundingClientRect(); return { x: (p.x + q.x) / 2 - r.left, y: (p.y + q.y) / 2 - r.top, d: Math.hypot(p.x - q.x, p.y - q.y) }; };
  m.addEventListener('pointerdown', (ev) => { ev.preventDefault(); try { m.setPointerCapture(ev.pointerId); } catch (e) { /* da igual */ } dedos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); });
  m.addEventListener('pointermove', (ev) => {
    const p = dedos.get(ev.pointerId); if (!p) return;
    if (dedos.size === 2) { const a = medio(); dedos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); const b = medio(); mueve(b.x - a.x, b.y - a.y); if (a.d > 0) amplia(z * b.d / a.d, b.x, b.y); } else if (dedos.size === 1) { mueve(ev.clientX - p.x, ev.clientY - p.y); dedos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); }
    pon();
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) m.addEventListener(t, (ev) => dedos.delete(ev.pointerId));
  m.addEventListener('wheel', (ev) => { ev.preventDefault(); const r = m.getBoundingClientRect(); amplia(z * (ev.deltaY < 0 ? 1.1 : 1 / 1.1), ev.clientX - r.left, ev.clientY - r.top); pon(); }, { passive: false });
  barra.addEventListener('input', () => { amplia(Number(barra.value), m.clientWidth / 2, m.clientHeight / 2); pon(); });
  pon();
  const r = await fin; if (!r || !E.ed) return;
  const v = r === 'centro' ? [50, 50, 1] : [px, py, z].map((n) => Math.round(n * 100) / 100);
  if (gen) d.enc = v; else if (d.pasos[x]) d.pasos[x].e = v;
  E.destino = x; pintarFotos(); apuntar();
}
function encuadre(img, [x, y, z]) { img.style.objectPosition = img.style.transformOrigin = `${x}% ${y}%`; img.style.transform = z > 1 ? `scale(${z})` : ''; }
/* Pegar: primero el portapapeles; si el navegador no deja, una zona donde mantener pulsado */
async function pegar() {
  let items = null;
  try { items = navigator.clipboard && navigator.clipboard.read ? await navigator.clipboard.read() : null; } catch (e) { items = null; }
  if (items) {
    for (const i of items) { const t = i.types.find((x) => x.startsWith('image/')); if (t) { ponerFoto(await i.getType(t)); return; } }
    for (const t of ['text/plain', 'text/html']) for (const i of items) if (i.types.includes(t)) { const u = urlDe(await (await i.getType(t)).text(), t); if (u) { desdeEnlace(u); return; } }
  }
  await abrirModal(`<h2>Pega aquí la imagen</h2><p>Mantén pulsado en el recuadro y elige «Pegar». Vale una imagen copiada o su enlace.</p><div id="zona" class="zona-pegar" contenteditable="true" role="textbox" aria-label="Zona para pegar"></div><div class="ops"><button class="btn sec" data-a="modal" data-x="">Cancelar</button></div>`);
}
function urlDe(t, tipo) {
  if (tipo === 'text/html') { const i = new DOMParser().parseFromString(t, 'text/html').querySelector('img'); t = i ? i.getAttribute('src') || '' : ''; }
  t = t.trim(); return /^(https?:\/\/\S+|data:image\/[\w+.-]+[;,]\S+)$/i.test(t) ? t : '';
}
async function bajarImagen(u) {
  try {
    const r = await fetch(u.replace(/^http:/i, 'https:'), { credentials: 'omit', referrerPolicy: 'no-referrer' });
    const b = r.ok ? await r.blob() : null;
    if (b && /^image\//.test(b.type) && b.size < 25e6) return b;
  } catch (e) { /* la web no deja: se prueba con el script */ }
  if (!Sync.lista() || !/^https?:/i.test(u)) return null;
  try { const j = await Sync.llamar({ accion: 'leerFoto', url: u }); return j.datos ? Sync.de64(j.datos) : null; } catch (e) { return null; }
}
async function desdeEnlace(u) {
  aviso('Descargando la imagen…');
  const b = await bajarImagen(u);
  if (b) ponerFoto(b); else aviso('Esa web no deja leer la imagen por su enlace. Mantén pulsada la imagen, elige «Copiar imagen» y pégala aquí');
}

/* ---------- traer una receta de una web ---------- */
async function traer(u) {
  const x = M.referencias(u || '').find((i) => i.url);
  if (!x) { aviso('Pega un enlace que empiece por https://'); return; }
  if (!Sync.lista()) { aviso('Para traer recetas hay que conectar antes la app con la hoja, en Ajustes'); return; }
  const ed = E.ed, d = ed.d;
  if ((d.ingredientes.trim() || d.pasos.some((p) => p.x.trim())) && !await confirmar('¿Traer la receta?', 'Se cambiarán los ingredientes y los pasos que has escrito.', 'Traer')) return;
  if (DB.todos('receta').some((r) => M.referencias(r.d.refs).some((y) => y.url === x.url)) && !await confirmar('Ya tenéis esta receta', 'Hay una guardada con el mismo enlace. ¿La traigo otra vez?', 'Traer')) return;
  if (!M.referencias(d.refs).some((y) => y.url === x.url)) { d.refs = [d.refs.trim(), x.url].filter(Boolean).join('\n'); pintar(); apuntar(); } // el enlace se guarda aunque la web no responda
  document.body.classList.add('trayendo'); aviso('Leyendo la receta…', 60000);
  try {
    const j = await Sync.llamar({ accion: 'leerWeb', url: x.url }), r = Importar.leer(String(j.html || ''), String(j.url || x.url), DB.ajustes().tipos);
    if (E.ed !== ed) return;
    if (r.nombre && (!d.nombre.trim() || r.ok)) d.nombre = r.nombre;
    if (r.ok) {
      if (r.ingredientes) d.ingredientes = r.ingredientes;
      if (r.pasos.length) d.pasos = r.pasos.map((t) => ({ id: M.nuevoId(), x: t, f: '' }));
      if (r.comensales) d.comensales = r.comensales;
      if (r.tiempo) d.tiempo = r.tiempo;
      if (r.tipo) d.tipo = r.tipo;
    }
    E.destino = 'general'; pintar(); apuntar();
    if (r.foto) { const b = await bajarImagen(r.foto); if (b && E.ed === ed) await ponerFoto(b, true); }
    if (E.ed === ed) aviso(!r.ok ? 'Esa web no publica la receta de forma que se pueda leer. He guardado el enlace: copia y pega el texto' : r.ingredientes && r.pasos.length ? 'Receta traída. Revísala antes de guardar' : `Ha llegado a medias: faltan ${r.ingredientes ? 'los pasos' : 'los ingredientes'}`, 6000);
  } catch (e) {
    aviso(/Acci[oó]n desconocida/.test(e.message) ? 'Falta poner el Codigo.gs nuevo en la hoja (versión 2)' : /permi|authoriz|autoriza/i.test(e.message) ? 'El script no tiene permiso para leer webs. Ejecuta «preparar» en Apps Script y acepta' : e.message, 6000);
  } finally { document.body.classList.remove('trayendo'); }
}
function alPegar(ev) {
  if (!E.ed) return;
  const D = ev.clipboardData, zona = ev.target.closest && ev.target.closest('#zona');
  const f = D && [...D.files].find((x) => x.type.startsWith('image/'));
  if (!f && !zona) return; // texto normal en un campo
  ev.preventDefault();
  const u = f ? '' : urlDe(D.getData('text/plain'), 'text/plain') || urlDe(D.getData('text/html'), 'text/html');
  if (!zona) { const p = ev.target.dataset && ev.target.dataset.paso; E.destino = p ? Number(p) : 'general'; }
  if (!f && !u) { aviso('Eso no es una imagen ni su enlace'); return; }
  const sigue = () => (f ? ponerFoto(f) : desdeEnlace(u));
  if (zona && E.modal) { E.modal.con(''); setTimeout(sigue, 50); } else sigue();
}
document.addEventListener('paste', alPegar);
function pintarFotos() { const d = E.ed.d; if (E.destino === 'general') trozo('#ed-foto', V.ponFoto(d.foto, 'general', { receta: 'Foto del plato', vino: 'Foto de la botella', referencia: 'Foto (la página de un libro, por ejemplo)' }[E.ed.col], d.enc, E.ed.col)); else trozo('#ed-pasos', V.edPasos(d)); }

/* ---------- compartir ---------- */
const texto = () => $('#mensaje').value;
async function copiar(t) { try { await navigator.clipboard.writeText(t); aviso('Copiado'); } catch (e) { const m = $('#mensaje'); m.select(); document.execCommand('copy'); aviso('Copiado'); } }

const lista = (q) => ({ recetas: V.resultados, vinos: V.resVinos, referencias: V.resRefs }[q](E[q]));

/* ---------- elegir ingredientes ---------- */
function listaCat(q) {
  const l = M.catalogo(DB.todos('receta')).filter((c) => !q || M.plano(c.n).includes(M.plano(q)));
  return l.map((c) => `<button class="chip${E.recetas.ing.includes(c.k) ? ' activo' : ''}" data-a="marcarIng" data-x="${M.esc(c.k)}" aria-pressed="${E.recetas.ing.includes(c.k)}">${M.esc(c.n)} <small>${c.v}</small></button>`).join('') || '<p class="nota-pie">No hay ningún ingrediente así.</p>';
}

const listaVal = () => { const us = [...new Set(DB.todos('receta').flatMap((r) => r.d.valores || []))]; return M.grupos(DB.ajustes().valores, us).map((g) => `<div class="campo"><span>${M.esc(g.n)}</span><div class="chips envuelve">${g.ops.map((o) => { const k = `${g.n}: ${o}`; return V.chip('marcarVal', k, `${M.esc(o)} <small>${DB.todos('receta').filter((r) => (r.d.valores || []).includes(k)).length}</small>`, E.recetas.val.includes(k)); }).join('')}</div></div>`).join(''); };

/* ---------- acciones ---------- */
const A = {
  tab(x) { if (x === E.ruta.p) { scrollTo(0, 0); return; } if (x === 'recetas') atras(); else if (E.ruta.p === 'recetas') ir(x); else sustituir(x); },
  atras, ir: (x) => ir(x, E.ruta.id), receta: (x) => ir('receta', x), vino: (x) => ir('vino', x), referencia: (x) => ir('referencia', x),
  modal: (x) => E.modal && E.modal.con(x),
  tipo(x) { E[E.ruta.p].tipo = x; const s = $('.chips').scrollLeft; repintar(); $('.chips').scrollLeft = s; },
  quitarFiltros() { Object.assign(E[E.ruta.p], { q: '', tipo: '' }, E.ruta.p === 'recetas' ? { ing: [], val: [], temp: false } : {}); pintar(); },
  quitarIng(x) { E.recetas.ing = E.recetas.ing.filter((k) => k !== x); repintar(); },
  async elegirIng() { await abrirModal(`<h2>Recetas con…</h2><div class="buscador">${ico('magnifying-glass')}<input type="search" id="q-ing" placeholder="Buscar ingrediente" autocomplete="off" aria-label="Buscar ingrediente"></div><div class="chips envuelve" id="cat">${listaCat('')}</div><div class="ops"><button class="btn pri" data-a="modal" data-x="ok">Ver recetas</button></div>`, 'hoja'); repintar(); },
  marcarIng(x) { const i = E.recetas.ing; E.recetas.ing = i.includes(x) ? i.filter((k) => k !== x) : [...i, x]; $('#cat').innerHTML = listaCat($('#q-ing').value); },
  deTemporada() { E.recetas.temp = !E.recetas.temp; repintar(); },
  quitarVal(x) { E.recetas.val = E.recetas.val.filter((v) => v !== x); repintar(); },
  async elegirVal() { await abrirModal(`<h2>Valores</h2><div id="vals">${listaVal()}</div><div class="ops"><button class="btn pri" data-a="modal" data-x="ok">Ver recetas</button></div>`, 'hoja'); repintar(); },
  marcarVal(x) { const v = E.recetas.val; E.recetas.val = v.includes(x) ? v.filter((k) => k !== x) : [...v, x]; $('#vals').innerHTML = listaVal(); },
  edVal(x) { const d = E.ed.d, g = x.split(': ')[0], def = M.grupos(DB.ajustes().valores, d.valores).find((y) => y.n === g); d.valores = d.valores.includes(x) ? d.valores.filter((v) => v !== x) : [...d.valores.filter((v) => def.varias || !v.startsWith(`${g}: `)), x]; trozo('#ed-val', V.edVal(d)); apuntar(); },
  zona(x) { L.zona = x; DB.guardarLocal(); repintar(); },
  mes(x) { E.mes = Number(x); repintar(); },
  recetasCon(x) { Object.assign(E.recetas, { q: x, tipo: '', ing: [], val: [], temp: false }); ir('recetas'); },
  tempo(x) { const r = act(), n = r.d.pasos.findIndex((p) => p.id === x), t = Tempo.uno(r.id, x); if (!t) Tempo.empezar(r.id, x, n + 1, r.d.nombre, r.d.pasos[n].m); else if (Tempo.acabado(t)) Tempo.quitar(r.id, x); else Tempo.pausa(r.id, x); },
  tpPausa: (x) => Tempo.pausa(...x.split('|')), tpMas: (x) => Tempo.mas(...x.split('|')), tpQuitar: (x) => Tempo.quitar(...x.split('|')),
  tpVer(x) { if (E.ruta.p === 'editor' || (E.ruta.p === 'receta' && E.ruta.id === x) || !DB.uno(x)) return; ir('receta', x); },
  auTocar(x) { const a = DB.uno(x); if (a) return Audios.tocar(a); return null; }, auSaltar: (x) => Audios.salto(Number(x)), auVel: () => Audios.velocidad(), auCerrar: () => Audios.cerrar(),
  auVer(x) { const q = DB.uno(x); if (!q || E.ruta.p === 'editor' || E.ruta.id === x) return; ir(q.col, x); },
  auGrabar: () => Audios.grabar(E.ruta.id), auArchivo: () => $('#f-audio').click(), auMenu(x) { const a = DB.uno(x); return a && Audios.menu(a); }, auPrueba: () => Audios.probar(), grPausa: () => Audios.pausar(),
  pegar(x) { E.destino = x === 'general' ? x : Number(x); return pegar(); },
  nuevo: () => abrirEditor({ vinos: 'vino', referencias: 'referencia' }[E.ruta.p] || 'receta'),
  editar: () => abrirEditor(E.ruta.p, E.ruta.id),
  seguirBorrador() { const b = DB.borrador.leer(); if (b) abrirEditor(b.col, b.id, b.d); },
  async tirarBorrador() { if (await confirmar('¿Descartar lo que tenías a medias?', 'No se puede recuperar.', 'Descartar')) { DB.borrador.borrar(); repintar(); } },
  comensales(x) { const r = act(), n = Math.min(99, Math.max(1, com(r) + Number(x))); L.raciones[r.id] = n; if (n === r.d.comensales) delete L.raciones[r.id]; DB.guardarLocal(); repintar(); },
  comOriginal() { delete L.raciones[E.ruta.id]; DB.guardarLocal(); repintar(); },
  paso(x) { const id = E.ruta.id, h = L.hechos[id] || []; L.hechos[id] = h.includes(x) ? h.filter((k) => k !== x) : [...h, x]; DB.guardarLocal(); if (navigator.vibrate) navigator.vibrate(15); repintar(); },
  ceroPasos() { delete L.hechos[E.ruta.id]; DB.guardarLocal(); repintar(); },
  async puntuar(x) { const r = act(), k = 'x' + L.quien, n = Number(x); await DB.cambiar(r.id, r.col, { [k]: M.punt(r.d, L.quien) === n ? 0 : n }); repintar(); },
  async comentar() { const t = $('#coment').value.trim(); if (!t) return; if (!L.quien) { aviso('Antes di quién eres en Ajustes'); return; } await DB.cambiar(M.nuevoId(), 'comentario', { de: E.ruta.id, autor: L.quien, x: t }); $('#coment').value = ''; repintar(); },
  async borrarComent(x) { if (await confirmar('¿Borrar el comentario?', 'Se borra en los dos móviles.', 'Borrar')) { await DB.cambiar(x, 'comentario', { borrado: true }); repintar(); } },
  verFoto: (x) => abrirModal(`<button class="ver-foto" data-a="modal" data-x="" aria-label="Cerrar"><img data-foto="${M.esc(x)}" alt=""></button>`, 'grande'),
  tengo(x) { const c = compraDe(E.ruta.id); c.tengo = c.tengo.includes(x) ? c.tengo.filter((k) => k !== x) : [...c.tengo, x]; DB.guardarLocal(); repintar(); },
  masExtra() { const i = $('#extra'), t = i.value.trim(); if (!t) return; compraDe(E.ruta.id).extras.push(t); DB.guardarLocal(); repintar(); $('#extra').focus(); },
  quitarExtra(x) { compraDe(E.ruta.id).extras.splice(Number(x), 1); DB.guardarLocal(); repintar(); },
  conTengo() { E.conTengo = !E.conTengo; repintar(); },
  conRefs() { E.conRefs = !E.conRefs; repintar(); },
  whatsapp() { open(`https://wa.me/?text=${encodeURIComponent(texto())}`, '_blank', 'noopener'); },
  copiar: () => copiar(texto()),
  async conFoto() {
    const r = act(), f = await DB.foto(r.d.foto); if (!f) { aviso('La foto aún no está en este móvil'); return; }
    const file = new File([f.blob], 'receta.jpg', { type: 'image/jpeg' }), d = { files: [file], text: texto() };
    if (!navigator.canShare(d)) { aviso('Este móvil no deja compartir la foto'); return; }
    try { await navigator.share(d); } catch (e) { if (e.name !== 'AbortError') aviso('No se ha podido compartir'); }
  },
  guardar,
  edCom(x) { const d = E.ed.d; d.comensales = Math.min(99, Math.max(1, d.comensales + Number(x))); trozo('#ed-com', V.contador(d.comensales, 'edCom', d.comensales === 1 ? 'comensal' : 'comensales')); apuntar(); },
  edTipoVino(x) { E.ed.d.tipo = E.ed.d.tipo === x ? '' : x; trozo('#ed-tipo', V.chipsVino(E.ed.d)); apuntar(); },
  edTipoRef(x) { E.ed.d.tipo = x; trozo('#ed-tipo', V.chipsRef(E.ed.d)); apuntar(); },
  aReceta() { const d = act().d; abrirEditor('receta', null, { nombre: d.nombre, refs: d.url ? `${d.nombre}: ${d.url}` : d.nombre }); if (d.url && Sync.lista()) traer(d.url); },
  traer: () => traer($('#url-rec').value), ajustar: (x) => ajustar(x === 'general' ? x : Number(x)),
  masPaso() { E.ed.d.pasos.push({ id: M.nuevoId(), x: '', f: '' }); trozo('#ed-pasos', V.edPasos(E.ed.d)); $('#ed-pasos .ed-paso:last-child textarea').focus(); },
  quitarPaso(x) { E.ed.d.pasos.splice(Number(x), 1); trozo('#ed-pasos', V.edPasos(E.ed.d)); apuntar(); },
  subirPaso(x) { const p = E.ed.d.pasos, n = Number(x); [p[n - 1], p[n]] = [p[n], p[n - 1]]; trozo('#ed-pasos', V.edPasos(E.ed.d)); apuntar(); },
  camara(x) { E.destino = x === 'general' ? x : Number(x); $('#f-camara').click(); },
  galeria(x) { E.destino = x === 'general' ? x : Number(x); $('#f-galeria').click(); },
  quitarFoto(x) { E.destino = x === 'general' ? x : Number(x); if (x === 'general') { E.ed.d.foto = ''; E.ed.d.enc = [50, 50, 1]; } else { E.ed.d.pasos[E.destino].f = ''; delete E.ed.d.pasos[E.destino].e; } pintarFotos(); apuntar(); },
  async borrar() {
    const { id, col } = E.ed;
    if (!await confirmar({ receta: '¿Borrar la receta?', vino: '¿Borrar el vino?', referencia: '¿Borrar la referencia?' }[col], 'Se borra en los dos móviles, con sus fotos y audios.', 'Borrar')) return;
    for (const a of Audios.de(id)) { if (Audios.P.id === a.id) Audios.cerrar(); await DB.cambiar(a.id, 'audio', { borrado: true }); }
    await DB.cambiar(id, col, { borrado: true });
    for (const k of ['raciones', 'hechos', 'compra']) delete L[k][id];
    DB.guardarLocal(); cerrarEditor(); E.ruta = { p: 'nada' }; history.go(-2); aviso('Borrado');
  },
  tema(x) { L.tema = x; DB.guardarLocal(); tema(); repintar(); },
  soy(x) { L.quien = Number(x); DB.guardarLocal(); trozo('#aj-quien', V.quien()); },
  despierta() { L.despierta = !L.despierta; DB.guardarLocal(); repintar(); },
  async sincronizar() {
    if (!Sync.lista()) { aviso(L.url ? 'Falta la clave' : 'Falta la URL del script'); return; }
    const ok = await Sync.ya(); if (E.ruta.p === 'ajustes') repintar(); aviso(ok ? 'Los dos móviles están al día' : Sync.error);
  },
  nube() { if (Sync.lista()) A.sincronizar(); else if (E.ruta.p !== 'ajustes') { if (esTab(E.ruta.p) && E.ruta.p !== 'recetas') sustituir('ajustes'); else ir('ajustes'); } else aviso('Pon abajo la URL y la clave'); },
  async exportar() {
    const fs = []; for (const id of DB.fotosUsadas()) { const f = await DB.foto(id); if (f) fs.push({ id, datos: await Sync.a64(f.blob) }); }
    const au = []; for (const a of DB.todos('audio')) { const f = await DB.foto(a.d.f); if (f) au.push({ id: a.d.f, mime: a.d.mime, datos: await Sync.a64(f.blob) }); }
    const j = JSON.stringify({ app: 'sobremesa', v: 1, registros: DB.crudos().filter((r) => !r.d.borrado).map(({ id, col, creado, d, t }) => ({ id, col, creado, d, t })), fotos: fs, audios: au });
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([j], { type: 'application/json' })); a.download = `sobremesa-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  },
  importar: () => $('#f-copia').click(),
  async borrarTodo() {
    const n = DB.pendientes().length;
    if (!await confirmar('¿Borrar los datos de este móvil?', Sync.lista() ? `La hoja y el otro móvil no se tocan.${n ? ` Hay ${n} cambios sin enviar que se perderán.` : ''}` : 'No está conectado con la hoja: se perderá todo.', 'Borrar')) return;
    E.fuera = true; await DB.borrarTodo(); location.reload();
  },
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a]');
  if (b && A[b.dataset.a]) { Promise.resolve(A[b.dataset.a](b.dataset.x)).catch((e) => aviso(e.message)); return; }
  if (ev.target.id === 'modal' && E.modal) E.modal.con('');
});
document.addEventListener('input', (ev) => {
  const t = ev.target, D = t.dataset; alto(t);
  if (D.q) { E[D.q].q = t.value; trozo('#res', lista(D.q)); return; }
  if (t.id === 'q-ing') { $('#cat').innerHTML = listaCat(t.value); return; }
  if (D.l) { const v = t.value.trim(); if (D.l === 'url' && v && !DB.urlValida(v)) return; L[D.l] = v; DB.guardarLocal(); return; }
  if (!E.ed) return;
  if (D.min) { const m = Math.min(1440, parseInt(t.value, 10) || 0), p = E.ed.d.pasos[Number(D.min)]; if (m) p.m = m; else delete p.m; } else if (D.paso) {
    const n = Number(D.paso), l = t.value.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    if (ev.inputType === 'insertFromPaste' && l.length > 1) { // pasos pegados de golpe
      const limpios = l.map((s) => s.replace(/^(?:paso\s*)?\d+\s*[.)\-:º]+\s*/i, '')).filter((s) => s && !/^(preparaci[oó]n|elaboraci[oó]n|pasos):?$/i.test(s));
      E.ed.d.pasos.splice(n, 1, ...limpios.map((x, i) => ({ id: i ? M.nuevoId() : E.ed.d.pasos[n].id, x, f: i ? '' : E.ed.d.pasos[n].f, ...(!i && E.ed.d.pasos[n].e ? { e: E.ed.d.pasos[n].e } : {}), ...(!i && E.ed.d.pasos[n].m ? { m: E.ed.d.pasos[n].m } : {}) })));
      trozo('#ed-pasos', V.edPasos(E.ed.d));
    } else E.ed.d.pasos[n].x = t.value;
  } else if (D.c) {
    E.ed.d[D.c] = D.c === 'tiempo' ? Math.min(9999, parseInt(t.value, 10) || 0) : D.c === 'precio' ? (/^\d+([.,]\d{1,2})?$/.test(t.value.trim()) ? Number(t.value.trim().replace(',', '.')) : null) : t.value;
    if (D.c === 'ingredientes') trozo('#previa', V.vistaIng(E.ed.d));
  } else return;
  apuntar();
});
document.addEventListener('change', async (ev) => {
  const t = ev.target, D = t.dataset;
  if (t.id === 'f-camara' || t.id === 'f-galeria') { const f = t.files[0]; t.value = ''; ponerFoto(f); return; }
  if (t.id === 'f-audio') { const f = t.files[0]; t.value = ''; if (f) Audios.archivo(f, E.ruta.id).catch((e) => aviso(e.message)); return; }
  if (t.id === 'f-copia') { const f = t.files[0]; t.value = ''; if (f) importarCopia(f); return; }
  if (D.orden) { E[D.orden].orden = t.value; trozo('#res', lista(D.orden)); return; }
  if (D.l === 'url' && t.value.trim() && !DB.urlValida(t.value.trim())) { aviso('La URL tiene que ser de script.google.com y acabar en /exec'); return; }
  if (D.l && Sync.lista()) { Sync.ya(); return; }
  if (D.aj) {
    const v = D.aj === 'valores' ? t.value.split('\n').map((s) => s.trim()).filter((s) => /^[^:]+:\s*\S/.test(s)) : D.aj === 'tipos' ? [...new Set(t.value.split('\n').map((s) => s.trim()).filter(Boolean))] : t.value.trim();
    await DB.cambiar(DB.AJ, 'ajustes', { [D.aj]: v }); trozo('#aj-quien', V.quien());
  }
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.id === 'extra') { ev.preventDefault(); A.masExtra(); } if (ev.key === 'Escape' && E.modal) E.modal.con(''); });
document.addEventListener('focusout', () => { if (E.tarde) setTimeout(llegaron, 200); });

async function importarCopia(f) {
  try {
    const j = JSON.parse(await f.text());
    if (j.app !== 'sobremesa' || !Array.isArray(j.registros)) throw new Error('Este archivo no es una copia de Sobremesa');
    if (!await confirmar('¿Abrir la copia?', `Trae ${j.registros.length} elementos. Se juntan con lo que ya hay; si algo está repetido, queda lo más reciente.`, 'Abrir')) return;
    const hay = new Set(await DB.idsFotos());
    for (const x of Array.isArray(j.fotos) ? j.fotos : []) if (x && M.ID.test(x.id) && !hay.has(x.id) && typeof x.datos === 'string') await DB.ponerFoto(Sync.de64(x.datos), x.id);
    for (const x of Array.isArray(j.audios) ? j.audios : []) if (x && M.ID.test(x.id) && x.id !== 'grabando' && !hay.has(x.id) && typeof x.datos === 'string' && /^audio\/[\w.+-]+$/.test(x.mime)) await DB.ponerAudio(Sync.de64(x.datos, x.mime), x.id, {});
    for (const x of j.registros) await DB.mezclar(x);
    await DB.reenviarTodo(); Sync.luego(); repintar(); aviso('Copia abierta');
  } catch (e) { aviso(e instanceof SyntaxError ? 'El archivo está dañado' : e.message); }
}

/* ---------- cambios que llegan del otro móvil ---------- */
function llegaron() {
  const f = document.activeElement, escribiendo = f && /INPUT|TEXTAREA|SELECT/.test(f.tagName);
  const aMedias = ($('#coment') && $('#coment').value) || ['editor', 'compra', 'enviar'].includes(E.ruta.p);
  if (E.modal || escribiendo || aMedias) { E.tarde = !aMedias; return; }
  E.tarde = false; repintar();
}

/* ---------- arranque ---------- */
async function alCompartir(compartido) {
    const [titulo, txt, enl] = compartido, x = M.referencias(enl + '\n' + txt).find((i) => i.url), resto = x ? txt.replace(/(?:https?:\/\/|www\.)\S+/gi, '').trim() : txt;
    if (x && Sync.lista() && (await dialogo('¿Qué hago con este enlace?', titulo || x.url, [['rec', 'Crear una receta', 'pri'], ['', 'Guardarlo en Referencias', 'sec']])) === 'rec') { abrirEditor('receta', null, {}); traer(x.url); } else { ir('referencias'); abrirEditor('referencia', null, { nombre: (titulo || resto.split('\n')[0] || (x ? x.t : '')).slice(0, 160), url: x ? x.url : '', notas: titulo || resto.includes('\n') ? resto : '' }); }
}
async function arrancar() {
  tema(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', tema);
  try { await DB.abrir(); } catch (e) { $('#main').innerHTML = '<div class="vacio"><h2>No se han podido abrir los datos</h2><p>Cierra la app y vuelve a abrirla. Si estás en una ventana privada, usa una normal.</p></div>'; return; }
  if (!DB.borrador.leer()) DB.limpiarFotos().catch(() => {});
  DB.alCambiar = Sync.luego; Sync.avisa = nube; Sync.llegaron = llegaron;
  // algo compartido desde otra app (Android): se abre como referencia nueva
  const q = new URLSearchParams(location.search), compartido = ['titulo', 'texto', 'enlace'].map((k) => (q.get(k) || '').trim());
  history.replaceState(E.ruta, '', location.pathname); pintar();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  Tempo.alPintar = tempos; Tempo.alCambiar = despierta; Tempo.arrancar(); tempos();
  DB.guardarLocal(); Sync.ya();
  addEventListener('online', () => Sync.ya());
  setInterval(() => { if (document.visibilityState === 'visible') Sync.ya(); }, 120000);
  if (compartido.some(Boolean)) alCompartir(compartido); else Audios.rescatar().catch(() => {});
  document.addEventListener('visibilitychange', () => {
    if (E.fuera) return;
    if (document.visibilityState === 'visible') { despierta(); Sync.ya(); } else { if (sucio()) DB.borrador.guardar({ col: E.ed.col, id: E.ed.id, d: E.ed.d }); if (DB.pendientes().length) Sync.ya(); }
  });
}
if ('serviceWorker' in navigator) {
  const habia = !!navigator.serviceWorker.controller; let recargando = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!habia || recargando) return;
    if (E.ed || Audios.grabando) { E.recargar = true; return; } // no se pierde lo que se está escribiendo
    recargando = true; location.reload();
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => {});
}
arrancar();
