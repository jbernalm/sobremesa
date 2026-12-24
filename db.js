'use strict';
/* Sobremesa · almacén (IndexedDB sobremesa-datos), ajustes de este móvil (localStorage sobremesa-*) y fotos */
const DB = (() => {
  const NOMBRE = 'sobremesa-datos';
  const PRE = 'sobremesa-';
  let bd = null;
  const mapa = new Map();   // id → registro
  const urls = new Map();   // id:mini → objectURL
  let alCambiar = () => {};

  const pide = (r) => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
  function tx(tienda, modo, fn) {
    return new Promise((ok, mal) => {
      const t = bd.transaction(tienda, modo); const r = fn(t.objectStore(tienda));
      t.oncomplete = () => ok(r && 'result' in r ? r.result : undefined); t.onerror = t.onabort = () => mal(t.error);
    });
  }
  async function abrir() {
    const r = indexedDB.open(NOMBRE, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('registros', { keyPath: 'id' }); r.result.createObjectStore('fotos', { keyPath: 'id' }); };
    bd = await pide(r);
    for (const x of await tx('registros', 'readonly', (s) => s.getAll())) { const l = M.limpiar(x); if (l) mapa.set(l.id, l); }
  }

  /* ---------- registros ---------- */
  const guardar = (r) => { mapa.set(r.id, r); return tx('registros', 'readwrite', (s) => s.put(r)); };
  const todos = (col) => [...mapa.values()].filter((r) => r.col === col && !r.d.borrado);
  const uno = (id) => { const r = mapa.get(id); return r && !r.d.borrado ? r : null; };
  const pendientes = () => [...mapa.values()].filter((r) => r.pend);
  // Cambia solo los campos que son distintos; cada uno lleva su hora
  async function cambiar(id, col, campos) {
    const antes = mapa.get(id);
    const r = antes ? structuredClone(antes) : { id, col, creado: Date.now(), d: {}, t: {}, pend: false, mod: 0 };
    let hay = !antes;
    for (const [k, v] of Object.entries(campos)) {
      if (antes && JSON.stringify(antes.d[k]) === JSON.stringify(v)) continue;
      r.d[k] = v; r.t[k] = Math.max(Date.now(), (r.t[k] || 0) + 1); hay = true;
    }
    if (!hay) return antes;
    r.mod = Math.max(Date.now(), r.mod + 1); r.pend = true;
    const l = M.limpiar(r);
    if (JSON.stringify(l).length > 44000) throw new Error('Es demasiado larga para guardarla. Acorta algún texto');
    await guardar(l); alCambiar();
    return l;
  }
  // Mezcla lo que llega: en cada campo gana el cambio más reciente
  async function mezclar(x) {
    const n = M.limpiar(x); if (!n) return false;
    const r = mapa.get(n.id);
    if (!r) { n.pend = false; await guardar(n); return true; }
    if (r.col !== n.col) return false;
    const m = structuredClone(r); let hay = false;
    for (const k of Object.keys(n.d)) if ((n.t[k] || 0) > (m.t[k] || 0) || !(k in m.d) || (!r.pend && n.t[k] === m.t[k])) { if (JSON.stringify(m.d[k]) !== JSON.stringify(n.d[k])) hay = true; m.d[k] = n.d[k]; m.t[k] = n.t[k] || 0; }
    if (n.creado && (!m.creado || n.creado < m.creado)) m.creado = n.creado;
    await guardar(m);
    return hay;
  }
  async function enviado(id, mod) { const r = mapa.get(id); if (r && r.mod === mod) await guardar({ ...r, pend: false }); }
  async function reenviarTodo() {
    for (const r of [...mapa.values()]) await guardar({ ...r, pend: true });
    for (const f of await tx('fotos', 'readonly', (s) => s.getAll())) if (f.subida) await tx('fotos', 'readwrite', (s) => s.put({ ...f, subida: false }));
  }

  /* ---------- ajustes compartidos ---------- */
  const AJ = 'ajustes';
  function ajustes() { const r = mapa.get(AJ); const d = r ? r.d : {}; return { p1: d.p1 || '', p2: d.p2 || '', tipos: d.tipos && d.tipos.length ? d.tipos : M.TIPOS, valores: d.valores || M.VALORES }; }

  /* ---------- lo propio de este móvil ---------- */
  const DEF = { tema: 'auto', quien: 0, despierta: true, url: '', clave: '', hoja: '', seq: 0, ultimo: 0, script: 0, raciones: {}, hechos: {}, compra: {}, zona: 'cat', tempos: [], formato: 4 };
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const listaTxt = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').map((x) => x.slice(0, 200)).slice(0, 200) : []);
  function leerLocal() {
    let j = {}; try { j = obj(JSON.parse(localStorage.getItem(PRE + 'local'))); } catch (e) { /* valores por defecto */ }
    const o = { ...DEF, raciones: {}, hechos: {}, compra: {}, tempos: [] };
    if (['cat', 'esp'].includes(j.zona)) o.zona = j.zona;
    if (['auto', 'claro', 'oscuro'].includes(j.tema)) o.tema = j.tema;
    if ([1, 2].includes(j.quien)) o.quien = j.quien;
    if (typeof j.despierta === 'boolean') o.despierta = j.despierta;
    if (typeof j.url === 'string' && urlValida(j.url)) o.url = j.url;
    for (const k of ['clave', 'hoja']) if (typeof j[k] === 'string') o[k] = j[k].slice(0, 200);
    for (const k of ['seq', 'ultimo', 'script']) if (Number.isFinite(j[k]) && j[k] >= 0) o[k] = j[k];
    for (const [k, v] of Object.entries(obj(j.raciones))) if (M.ID.test(k) && Number.isInteger(v) && v > 0 && v < 100) o.raciones[k] = v;
    for (const [k, v] of Object.entries(obj(j.hechos))) if (M.ID.test(k)) o.hechos[k] = listaTxt(v);
    for (const [k, v] of Object.entries(obj(j.compra))) if (M.ID.test(k)) o.compra[k] = { tengo: listaTxt(obj(v).tengo), extras: listaTxt(obj(v).extras) };
    for (const t of Array.isArray(j.tempos) ? j.tempos.slice(0, 20) : []) if (t && M.ID.test(t.rid) && M.ID.test(t.pid) && Number.isFinite(t.fin) && Number.isFinite(t.resta) && Number.isInteger(t.n)) o.tempos.push({ rid: t.rid, pid: t.pid, n: t.n, nombre: String(t.nombre || '').slice(0, 120), fin: t.fin, resta: t.resta });
    if (j.formato !== 4) o.seq = 0; // al cambiar de formato se vuelve a pedir todo: la versión anterior no guardaba los campos nuevos
    return o;
  }
  const urlValida = (u) => /^https:\/\/script\.google\.com\/[\w\-./]+\/exec$/.test(u);
  const local = leerLocal();
  const guardarLocal = () => { try { localStorage.setItem(PRE + 'local', JSON.stringify(local)); } catch (e) { /* sin espacio */ } };
  const borrador = {
    leer() { try { const b = JSON.parse(localStorage.getItem(PRE + 'borrador')); if (!b || !['receta', 'vino', 'referencia'].includes(b.col)) return null; const l = M.limpiar({ id: b.id || 'x', col: b.col, d: b.d }); return l ? { col: b.col, id: b.id && M.ID.test(b.id) ? b.id : null, d: l.d } : null; } catch (e) { return null; } },
    guardar(b) { try { localStorage.setItem(PRE + 'borrador', JSON.stringify(b)); } catch (e) { /* sin espacio */ } },
    borrar() { localStorage.removeItem(PRE + 'borrador'); },
  };

  /* ---------- fotos: { id, blob, mini, subida } ---------- */
  async function reducir(origen, lado, calidad) {
    const img = await createImageBitmap(origen, { imageOrientation: 'from-image' });
    const k = Math.min(1, lado / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    img.close();
    return new Promise((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo leer la foto'))), 'image/jpeg', calidad));
  }
  async function ponerFoto(blob, id, subida) {
    const grande = subida ? blob : await reducir(blob, 1280, 0.82);
    const f = { id: id || M.nuevoId(), blob: grande, mini: await reducir(grande, 480, 0.8), subida: !!subida };
    await tx('fotos', 'readwrite', (s) => s.put(f));
    return f.id;
  }
  const foto = (id) => tx('fotos', 'readonly', (s) => s.get(id));
  const idsFotos = () => tx('fotos', 'readonly', (s) => s.getAllKeys());
  async function fotoSubida(id) { const f = await foto(id); if (f) await tx('fotos', 'readwrite', (s) => s.put({ ...f, subida: true })); }
  async function url(id, mini) {
    const k = id + (mini ? ':m' : '');
    if (urls.has(k)) return urls.get(k);
    const f = await foto(id); if (!f) return null;
    if (!urls.has(k)) urls.set(k, URL.createObjectURL(mini ? f.mini : f.blob));
    return urls.get(k);
  }
  /* Los audios van en el mismo almacén: { id, blob, audio: true, subida } */
  async function ponerAudio(blob, id, mas, subida) { const f = { id: id || M.nuevoId(), blob, audio: true, subida: !!subida, ...mas }; await tx('fotos', 'readwrite', (s) => s.put(f)); return f.id; }
  const quitarFoto = (id) => tx('fotos', 'readwrite', (s) => s.delete(id));
  function fotosUsadas() {
    const s = new Set();
    for (const r of mapa.values()) { if (r.d.borrado) continue; if (r.d.foto) s.add(r.d.foto); (r.d.pasos || []).forEach((p) => p.f && s.add(p.f)); }
    return s;
  }
  async function limpiarFotos() { // las que ya no usa nadie
    const usadas = new Set([...fotosUsadas(), ...todos('audio').map((r) => r.d.f), 'grabando']);
    for (const id of await idsFotos()) if (!usadas.has(id)) await tx('fotos', 'readwrite', (s) => s.delete(id));
  }

  async function borrarTodo() {
    bd.close();
    await new Promise((ok) => { const r = indexedDB.deleteDatabase(NOMBRE); r.onsuccess = r.onerror = r.onblocked = ok; });
    Object.keys(localStorage).filter((k) => k.startsWith(PRE)).forEach((k) => localStorage.removeItem(k));
  }
  return { abrir, todos, uno, pendientes, cambiar, mezclar, enviado, reenviarTodo, ajustes, AJ, local, guardarLocal, urlValida, borrador, ponerFoto, foto, idsFotos, fotoSubida, url, fotosUsadas, limpiarFotos, ponerAudio, quitarFoto, borrarTodo, crudos: () => [...mapa.values()], set alCambiar(f) { alCambiar = f; } };
})();
