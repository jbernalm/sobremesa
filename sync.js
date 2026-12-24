'use strict';
/* Sobremesa · sincronización en los dos sentidos con la hoja de Google */
const Sync = (() => {
  let enMarcha = null, repetir = false, reloj = 0, error = '';
  let avisa = () => {}, llegaron = () => {};
  const L = DB.local;
  const lista = () => !!(L.url && L.clave);

  const a64 = (blob) => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => mal(r.error); r.readAsDataURL(blob); });
  function de64(s, tipo) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: tipo || 'image/jpeg' }); }

  async function llamar(datos) {
    let r;
    try { r = await fetch(L.url, { method: 'POST', body: JSON.stringify({ ...datos, clave: L.clave }), redirect: 'follow' }); } catch (e) { throw new Error(navigator.onLine ? 'No se pudo llegar a la hoja. Revisa la URL' : 'Sin conexión'); }
    let j; try { j = await r.json(); } catch (e) { throw new Error('La respuesta no es del script. Revisa la URL y que el acceso sea «Cualquier usuario»'); }
    if (!j || !j.ok) throw new Error(j && j.error ? String(j.error).slice(0, 200) : 'El script ha dado un error');
    return j;
  }

  // Un script anterior a la versión 3 no guarda audios y los perdería: esperan en el móvil
  const conAudio = () => (L.script || 0) >= 3;
  const audiosEsperan = () => lista() && !!L.script && !conAudio() && DB.pendientes().some((r) => r.col === 'audio');
  const enviables = () => DB.pendientes().filter((r) => r.col !== 'audio' || conAudio());
  async function bajarAudio(r) {
    if (!lista() || !conAudio()) return null;
    const j = await llamar({ accion: 'bajarAudio', id: r.d.f }); if (!j.datos) return null;
    await DB.ponerAudio(de64(j.datos, r.d.mime), r.d.f, {}, true); return DB.foto(r.d.f);
  }

  async function pasada() {
    // 1. fotos nuevas, antes que los datos que las usan
    const usadas = DB.fotosUsadas();
    for (const id of await DB.idsFotos()) {
      if (!usadas.has(id)) continue;
      const f = await DB.foto(id);
      if (f && !f.subida) { await llamar({ accion: 'subirFoto', id, datos: await a64(f.blob) }); await DB.fotoSubida(id); }
    }
    if (conAudio()) for (const r of DB.todos('audio')) {
      const f = r.pend ? await DB.foto(r.d.f) : null;
      if (f && !f.subida) { await llamar({ accion: 'subirAudio', id: r.d.f, mime: r.d.mime, datos: await a64(f.blob) }); await DB.fotoSubida(r.d.f); }
    }
    const sabia = conAudio();
    // 2. cambios de aquí y de allí
    let hay = false;
    for (;;) {
      const lote = enviables().slice(0, 40);
      const envio = lote.map((r) => ({ id: r.id, col: r.col, creado: r.creado, d: r.d, t: r.t }));
      const j = await llamar({ accion: 'sync', desde: L.seq, hoja: L.hoja, cambios: envio });
      if (L.hoja && j.hoja !== L.hoja) { L.hoja = j.hoja; L.seq = 0; DB.guardarLocal(); await DB.reenviarTodo(); return pasada(); }
      L.hoja = j.hoja; L.script = Number(j.script) || 1;
      for (const r of lote) await DB.enviado(r.id, r.mod);
      for (const x of Array.isArray(j.cambios) ? j.cambios : []) if (await DB.mezclar(x)) hay = true;
      L.seq = Number(j.seq) || 0; L.ultimo = Date.now(); DB.guardarLocal();
      if (lote.length < 40) break;
    }
    if (hay) llegaron();
    if (!sabia && conAudio() && DB.pendientes().some((r) => r.col === 'audio')) repetir = true; // el script ya sabe de audios: otra vuelta
    // 3. fotos que faltan en este móvil
    const tengo = new Set(await DB.idsFotos()); let nuevas = 0;
    for (const id of DB.fotosUsadas()) {
      if (tengo.has(id)) continue;
      const j = await llamar({ accion: 'bajarFoto', id });
      if (j.datos) { await DB.ponerFoto(de64(j.datos), id, true); if (++nuevas % 4 === 0) llegaron(); }
    }
    if (nuevas) llegaron();
    if (conAudio()) for (const r of DB.todos('audio')) if (!tengo.has(r.d.f)) await bajarAudio(r);
  }

  function ya() {
    if (!lista()) return Promise.resolve(false);
    if (enMarcha) { repetir = true; return enMarcha; }
    clearTimeout(reloj);
    enMarcha = (async () => {
      try { do { repetir = false; avisa(); await pasada(); } while (repetir); error = ''; return true; } catch (e) { error = e.message; return false; } finally { enMarcha = null; avisa(); }
    })();
    avisa();
    return enMarcha;
  }
  const luego = () => { avisa(); if (!lista()) return; clearTimeout(reloj); reloj = setTimeout(ya, 4000); };
  return { bajarAudio, audiosEsperan, ya, luego, lista, llamar, a64, de64, get error() { return error; }, get activa() { return !!enMarcha; }, set avisa(f) { avisa = f; }, set llegaron(f) { llegaron = f; } };
})();
