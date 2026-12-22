'use strict';
/* Sobremesa · navegación, acciones y arranque */
const $ = (s) => document.querySelector(s);
const L = DB.local;
const E = {
  version: 'v1', ruta: { p: 'recetas' }, ed: null, conTengo: false, conRefs: false, modal: null, quieto: false, recargar: false, tarde: false,
  recetas: { q: '', tipo: '', ing: [], orden: 'nuevas' }, vinos: { q: '', tipo: '', orden: 'nuevas' }, referencias: { q: '', tipo: '', orden: 'nuevas' }, destino: 'general',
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
  else if (p === 'recetas') { titulo = 'Recetas'; html = V.recetas(E.recetas); } else if (p === 'vinos') { titulo = 'Vinos'; html = V.vinos(E.vinos); } else if (p === 'referencias') { titulo = 'Referencias'; html = V.referencias(E.referencias); } else if (p === 'ajustes') { titulo = 'Ajustes'; html = V.ajustes(); } else if (p === 'ayuda') { titulo = 'Ayuda'; html = V.ayuda(); }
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
  nube(); fotos(main); despierta();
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
let relojAviso;
function aviso(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(relojAviso); relojAviso = setTimeout(() => a.classList.remove('ver'), 3200); }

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
  const quiere = L.despierta && E.ruta.p === 'receta' && document.visibilityState === 'visible';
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
  const base = col === 'receta' ? { nombre: '', tipo: '', comensales: 4, tiempo: 0, ingredientes: '', pasos: [], refs: '', foto: '' } : col === 'referencia' ? { nombre: '', tipo: 'Receta', url: '', notas: '', foto: '' } : { nombre: '', bodega: '', tipo: '', do: '', anada: '', precio: null, lugar: '', notas: '', refs: '', foto: '' };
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
async function ponerFoto(archivo) {
  if (!archivo || !E.ed) return;
  aviso('Preparando la foto…');
  try {
    const f = await DB.ponerFoto(archivo);
    if (E.destino === 'general') { E.ed.d.foto = f; } else if (E.ed.d.pasos[E.destino]) E.ed.d.pasos[E.destino].f = f;
    pintarFotos(); apuntar(); $('#aviso').classList.remove('ver');
  } catch (e) { aviso('No se ha podido leer la foto'); }
}
function pintarFotos() { const d = E.ed.d; if (E.destino === 'general') trozo('#ed-foto', V.ponFoto(d.foto, 'general', { receta: 'Foto del plato', vino: 'Foto de la botella', referencia: 'Foto (la página de un libro, por ejemplo)' }[E.ed.col])); else trozo('#ed-pasos', V.edPasos(d)); }

/* ---------- compartir ---------- */
const texto = () => $('#mensaje').value;
async function copiar(t) { try { await navigator.clipboard.writeText(t); aviso('Copiado'); } catch (e) { const m = $('#mensaje'); m.select(); document.execCommand('copy'); aviso('Copiado'); } }

const lista = (q) => ({ recetas: V.resultados, vinos: V.resVinos, referencias: V.resRefs }[q](E[q]));

/* ---------- elegir ingredientes ---------- */
function listaCat(q) {
  const l = M.catalogo(DB.todos('receta')).filter((c) => !q || M.plano(c.n).includes(M.plano(q)));
  return l.map((c) => `<button class="chip${E.recetas.ing.includes(c.k) ? ' activo' : ''}" data-a="marcarIng" data-x="${M.esc(c.k)}" aria-pressed="${E.recetas.ing.includes(c.k)}">${M.esc(c.n)} <small>${c.v}</small></button>`).join('') || '<p class="nota-pie">No hay ningún ingrediente así.</p>';
}

/* ---------- acciones ---------- */
const A = {
  tab(x) { if (x === E.ruta.p) { scrollTo(0, 0); return; } if (x === 'recetas') atras(); else if (E.ruta.p === 'recetas') ir(x); else sustituir(x); },
  atras, ir: (x) => ir(x, E.ruta.id), receta: (x) => ir('receta', x), vino: (x) => ir('vino', x), referencia: (x) => ir('referencia', x),
  modal: (x) => E.modal && E.modal.con(x),
  tipo(x) { E[E.ruta.p].tipo = x; const s = $('.chips').scrollLeft; repintar(); $('.chips').scrollLeft = s; },
  quitarFiltros() { Object.assign(E[E.ruta.p], { q: '', tipo: '' }, E.ruta.p === 'recetas' ? { ing: [] } : {}); pintar(); },
  quitarIng(x) { E.recetas.ing = E.recetas.ing.filter((k) => k !== x); repintar(); },
  async elegirIng() { await abrirModal(`<h2>Recetas con…</h2><div class="buscador">${ico('magnifying-glass')}<input type="search" id="q-ing" placeholder="Buscar ingrediente" autocomplete="off" aria-label="Buscar ingrediente"></div><div class="chips envuelve" id="cat">${listaCat('')}</div><div class="ops"><button class="btn pri" data-a="modal" data-x="ok">Ver recetas</button></div>`, 'hoja'); repintar(); },
  marcarIng(x) { const i = E.recetas.ing; E.recetas.ing = i.includes(x) ? i.filter((k) => k !== x) : [...i, x]; $('#cat').innerHTML = listaCat($('#q-ing').value); },
  nuevo: () => abrirEditor({ vinos: 'vino', referencias: 'referencia' }[E.ruta.p] || 'receta'),
  editar: () => abrirEditor(E.ruta.p, E.ruta.id),
  seguirBorrador() { const b = DB.borrador.leer(); if (b) abrirEditor(b.col, b.id, b.d); },
  async tirarBorrador() { if (await confirmar('¿Descartar lo que tenías a medias?', 'No se puede recuperar.', 'Descartar')) { DB.borrador.borrar(); repintar(); } },
  comensales(x) { const r = act(), n = Math.min(99, Math.max(1, com(r) + Number(x))); L.raciones[r.id] = n; if (n === r.d.comensales) delete L.raciones[r.id]; DB.guardarLocal(); repintar(); },
  comOriginal() { delete L.raciones[E.ruta.id]; DB.guardarLocal(); repintar(); },
  paso(x) { const id = E.ruta.id, h = L.hechos[id] || []; L.hechos[id] = h.includes(x) ? h.filter((k) => k !== x) : [...h, x]; DB.guardarLocal(); if (navigator.vibrate) navigator.vibrate(15); repintar(); },
  ceroPasos() { delete L.hechos[E.ruta.id]; DB.guardarLocal(); repintar(); },
  async puntuar(x) { const r = act(), k = 'n' + L.quien, n = Number(x); await DB.cambiar(r.id, r.col, { [k]: r.d[k] === n ? 0 : n }); repintar(); },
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
  aReceta() { const d = act().d; abrirEditor('receta', null, { nombre: d.nombre, refs: d.url ? `${d.nombre}: ${d.url}` : d.nombre }); },
  masPaso() { E.ed.d.pasos.push({ id: M.nuevoId(), x: '', f: '' }); trozo('#ed-pasos', V.edPasos(E.ed.d)); $('#ed-pasos .ed-paso:last-child textarea').focus(); },
  quitarPaso(x) { E.ed.d.pasos.splice(Number(x), 1); trozo('#ed-pasos', V.edPasos(E.ed.d)); apuntar(); },
  subirPaso(x) { const p = E.ed.d.pasos, n = Number(x); [p[n - 1], p[n]] = [p[n], p[n - 1]]; trozo('#ed-pasos', V.edPasos(E.ed.d)); apuntar(); },
  camara(x) { E.destino = x === 'general' ? x : Number(x); $('#f-camara').click(); },
  galeria(x) { E.destino = x === 'general' ? x : Number(x); $('#f-galeria').click(); },
  quitarFoto(x) { E.destino = x === 'general' ? x : Number(x); if (x === 'general') E.ed.d.foto = ''; else E.ed.d.pasos[E.destino].f = ''; pintarFotos(); apuntar(); },
  async borrar() {
    const { id, col } = E.ed;
    if (!await confirmar({ receta: '¿Borrar la receta?', vino: '¿Borrar el vino?', referencia: '¿Borrar la referencia?' }[col], 'Se borra en los dos móviles, con sus fotos.', 'Borrar')) return;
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
    const j = JSON.stringify({ app: 'sobremesa', v: 1, registros: DB.crudos().filter((r) => !r.d.borrado).map(({ id, col, creado, d, t }) => ({ id, col, creado, d, t })), fotos: fs });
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
  if (D.paso) {
    const n = Number(D.paso), l = t.value.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    if (ev.inputType === 'insertFromPaste' && l.length > 1) { // pasos pegados de golpe
      const limpios = l.map((s) => s.replace(/^(?:paso\s*)?\d+\s*[.)\-:º]+\s*/i, '')).filter((s) => s && !/^(preparaci[oó]n|elaboraci[oó]n|pasos):?$/i.test(s));
      E.ed.d.pasos.splice(n, 1, ...limpios.map((x, i) => ({ id: i ? M.nuevoId() : E.ed.d.pasos[n].id, x, f: i ? '' : E.ed.d.pasos[n].f })));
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
  if (t.id === 'f-copia') { const f = t.files[0]; t.value = ''; if (f) importarCopia(f); return; }
  if (D.orden) { E[D.orden].orden = t.value; trozo('#res', lista(D.orden)); return; }
  if (D.l === 'url' && t.value.trim() && !DB.urlValida(t.value.trim())) { aviso('La URL tiene que ser de script.google.com y acabar en /exec'); return; }
  if (D.l && Sync.lista()) { Sync.ya(); return; }
  if (D.aj) {
    const v = D.aj === 'tipos' ? [...new Set(t.value.split('\n').map((s) => s.trim()).filter(Boolean))] : t.value.trim();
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
async function arrancar() {
  tema(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', tema);
  try { await DB.abrir(); } catch (e) { $('#main').innerHTML = '<div class="vacio"><h2>No se han podido abrir los datos</h2><p>Cierra la app y vuelve a abrirla. Si estás en una ventana privada, usa una normal.</p></div>'; return; }
  if (!DB.borrador.leer()) DB.limpiarFotos().catch(() => {});
  DB.alCambiar = Sync.luego; Sync.avisa = nube; Sync.llegaron = llegaron;
  // algo compartido desde otra app (Android): se abre como referencia nueva
  const q = new URLSearchParams(location.search), compartido = ['titulo', 'texto', 'enlace'].map((k) => (q.get(k) || '').trim());
  history.replaceState(E.ruta, '', location.pathname); pintar();
  if (compartido.some(Boolean)) {
    const [titulo, txt, enl] = compartido, x = M.referencias(enl + '\n' + txt).find((i) => i.url), resto = x ? txt.replace(/(?:https?:\/\/|www\.)\S+/gi, '').trim() : txt;
    ir('referencias'); abrirEditor('referencia', null, { nombre: (titulo || resto.split('\n')[0] || (x ? x.t : '')).slice(0, 160), url: x ? x.url : '', notas: titulo || resto.includes('\n') ? resto : '' });
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  Sync.ya();
  addEventListener('online', () => Sync.ya());
  setInterval(() => { if (document.visibilityState === 'visible') Sync.ya(); }, 120000);
  document.addEventListener('visibilitychange', () => {
    if (E.fuera) return;
    if (document.visibilityState === 'visible') { despierta(); Sync.ya(); } else { if (sucio()) DB.borrador.guardar({ col: E.ed.col, id: E.ed.id, d: E.ed.d }); if (DB.pendientes().length) Sync.ya(); }
  });
}
if ('serviceWorker' in navigator) {
  const habia = !!navigator.serviceWorker.controller; let recargando = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!habia || recargando) return;
    if (E.ed) { E.recargar = true; return; } // no se pierde lo que se está escribiendo
    recargando = true; location.reload();
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => {});
}
arrancar();
