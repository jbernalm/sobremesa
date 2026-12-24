'use strict';
/* Sobremesa · audios de recetas y referencias: grabar, añadir, escuchar y compartir */
const Audios = (() => {
  const MAX = 15 * 60, KBPS = 40000, MAX_MB = 12;
  const EXT = { 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/m4a': 'm4a', 'audio/aac': 'aac', 'audio/webm': 'weba', 'audio/ogg': 'ogg', 'audio/opus': 'ogg', 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/flac': 'flac', 'audio/3gpp': '3gp', 'audio/amr': 'amr' };
  const base = (m) => String(m || '').split(';')[0].trim().toLowerCase();
  const ext = (m) => EXT[base(m)] || 'audio';
  const reloj = (s) => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const puede = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);

  /* ---------- reproductor: uno para toda la app; sigue sonando al cambiar de pantalla ---------- */
  const el = new Audio(); el.preload = 'auto';
  const P = { id: null, reg: null, dur: 0, vel: 1, moviendo: false };
  let url = '', carga = 0;
  // Las grabaciones de Chrome no llevan la duración: se busca el final para que se pueda avanzar
  function preparar(a, src) {
    return new Promise((ok, mal) => {
      const quita = () => { a.onloadedmetadata = a.ondurationchange = a.onerror = null; clearTimeout(t); };
      const t = setTimeout(() => { quita(); ok(); }, 8000);
      const listo = () => { quita(); if (a.currentTime) a.currentTime = 0; ok(); };
      a.onerror = () => { quita(); mal(new Error('Este móvil no puede reproducir ese formato')); };
      a.onloadedmetadata = () => { if (Number.isFinite(a.duration)) listo(); else { a.ondurationchange = () => { if (Number.isFinite(a.duration)) listo(); }; a.currentTime = 1e7; } };
      a.src = src; a.load();
    });
  }
  async function tocar(reg) {
    if (P.id === reg.id) { if (el.paused) el.play().catch(fallo); else el.pause(); return; }
    cerrar();
    const n = ++carga;
    let f = await DB.foto(reg.d.f);
    if (!f) { aviso('Descargando el audio…'); f = await Sync.bajarAudio(reg).catch(() => null); }
    if (n !== carga) return;
    if (!f) { aviso('Este audio aún no está en este móvil. Hace falta conexión'); return; }
    url = URL.createObjectURL(f.blob); P.id = reg.id; P.reg = reg; P.dur = reg.d.dur;
    pintar();
    try {
      await preparar(el, url); if (n !== carga) return;
      if (Number.isFinite(el.duration) && el.duration > 0) P.dur = el.duration;
      el.playbackRate = P.vel; await el.play();
    } catch (e) { if (n === carga) { cerrar(); fallo(e); } return; }
    if ('mediaSession' in navigator) {
      const q = DB.uno(reg.d.de);
      navigator.mediaSession.metadata = new MediaMetadata({ title: reg.d.nombre, artist: q ? q.d.nombre : 'Sobremesa', artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }] });
      for (const [k, v] of [['play', () => el.play()], ['pause', () => el.pause()], ['seekbackward', () => salto(-10)], ['seekforward', () => salto(10)]]) try { navigator.mediaSession.setActionHandler(k, v); } catch (e) { /* no la tiene */ }
    }
  }
  const fallo = (e) => { if (e && e.name !== 'AbortError') aviso(e.name === 'NotSupportedError' || !e.message ? 'Este móvil no puede reproducir ese formato' : e.message); };
  function salto(s) { el.currentTime = Math.min(P.dur || 1e6, Math.max(0, el.currentTime + s)); mueve(); }
  function velocidad() { P.vel = { 1: 1.5, 1.5: 2, 2: 1 }[P.vel]; el.playbackRate = P.vel; pintar(); }
  function cerrar() { carga++; el.pause(); el.removeAttribute('src'); if (url) URL.revokeObjectURL(url); url = ''; P.id = P.reg = null; if ('mediaSession' in navigator) navigator.mediaSession.metadata = null; pintar(); }
  function pintar() {
    const c = $('#sonando');
    c.innerHTML = P.id ? `<div class="son"><div class="son-a"><button class="b-ico" data-a="auSaltar" data-x="-10" aria-label="Atrás 10 segundos"><span class="diez-s">−10</span></button><button class="son-play" data-a="auTocar" data-x="${P.id}" aria-label="${el.paused ? 'Seguir' : 'Pausar'}">${ico(el.paused ? 'play' : 'pause')}</button><button class="b-ico" data-a="auSaltar" data-x="10" aria-label="Adelante 10 segundos"><span class="diez-s">+10</span></button><button class="son-n" data-a="auVer" data-x="${P.reg.d.de}"><b>${M.esc(P.reg.d.nombre)}</b><small></small></button><button class="btn txt" data-a="auVel" aria-label="Velocidad">${String(P.vel).replace('.', ',')}×</button><button class="b-ico" data-a="auCerrar" aria-label="Cerrar">${ico('x')}</button></div><input type="range" id="son-r" min="0" max="1000" value="0" aria-label="Posición"></div>` : '';
    document.querySelectorAll('[data-aud]').forEach((b) => { const va = b.dataset.aud === P.id; b.classList.toggle('va', va); b.innerHTML = ico(va && !el.paused ? 'pause' : 'play'); });
    mueve(); flota();
  }
  function mueve() {
    if (!P.id) return;
    const s = $('.son-n small'), r = $('#son-r'); if (!s) return;
    s.textContent = `${reloj(el.currentTime)} de ${reloj(P.dur)}`;
    if (!P.moviendo && P.dur) r.value = Math.round(el.currentTime / P.dur * 1000);
  }
  for (const t of ['play', 'pause']) el.addEventListener(t, () => { if (P.id) pintar(); });
  el.addEventListener('ended', () => { el.currentTime = 0; pintar(); });
  el.addEventListener('timeupdate', mueve);
  document.addEventListener('input', (ev) => { if (ev.target.id === 'son-r') { P.moviendo = true; $('.son-n small').textContent = `${reloj(ev.target.value / 1000 * P.dur)} de ${reloj(P.dur)}`; } });
  document.addEventListener('change', (ev) => { if (ev.target.id === 'son-r') { P.moviendo = false; el.currentTime = ev.target.value / 1000 * P.dur; mueve(); } });

  /* ---------- grabar ---------- */
  let G = null, pidiendo = false; // grabación en marcha
  const alDia = () => { if (E.recargar && !E.ed) location.reload(); }; // versión nueva que esperaba a que acabara
  function formato() {
    // Primero AAC, que se oye en todas partes; si el navegador no sabe, el suyo
    return ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4'].find((t) => MediaRecorder.isTypeSupported(t)) || '';
  }
  const llevado = () => (G ? G.antes + (G.desde ? (Date.now() - G.desde) / 1000 : 0) : 0);
  async function grabar(de) {
    if (G || pidiendo || E.modal) return;
    if (!puede()) { aviso('Este navegador no deja grabar. Usa «Añadir archivo»'); return; }
    if (P.id) el.pause();
    let flujo; pidiendo = true;
    try { flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } }); } catch (e) {
      aviso(e.name === 'NotAllowedError' ? 'No hay permiso para el micrófono. En Chrome: candado de la dirección → Permisos → Micrófono. En la app instalada: mantén pulsado el icono → Información' : e.name === 'NotFoundError' ? 'No se encuentra ningún micrófono' : 'No se ha podido usar el micrófono. Puede que lo tenga otra app', 7000); return;
    } finally { pidiendo = false; }
    const tipo = formato(), g = { de, trozos: [], antes: 0, desde: 0, guardado: 0 }; let rec;
    try { rec = new MediaRecorder(flujo, { ...(tipo ? { mimeType: tipo } : {}), audioBitsPerSecond: KBPS }); } catch (e) { flujo.getTracks().forEach((t) => t.stop()); aviso('Este navegador no deja grabar'); return; }
    g.rec = rec; G = g;
    const fin = new Promise((ok) => { rec.onstop = ok; });
    const parar = () => { if (rec.state !== 'inactive') { g.antes = llevado(); g.desde = 0; rec.stop(); } };
    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size) g.trozos.push(ev.data);
      if (rec.state !== 'inactive' && llevado() - g.guardado >= 5) { g.guardado = llevado(); DB.ponerAudio(new Blob(g.trozos, { type: rec.mimeType }), 'grabando', { de, dur: Math.round(g.guardado) }).catch(() => {}); } // por si la app se cierra de golpe
    };
    // Una llamada u otra app puede quitar el micrófono: se queda lo grabado
    flujo.getAudioTracks()[0].addEventListener('ended', () => { if (G === g && rec.state !== 'inactive') { g.corte = true; parar(); if (E.modal) E.modal.con('ok'); } });
    rec.onerror = () => { g.corte = true; parar(); if (E.modal) E.modal.con('ok'); };
    rec.start(1000); g.desde = Date.now(); despierta();
    const modal = abrirModal(`<div class="grab"><span class="grab-punto"></span><b id="gr-t">0:00</b><small id="gr-s">Grabando</small><div class="ops dos-b"><button class="btn sec" data-a="grPausa" id="gr-p">${ico('pause')}<span>Pausar</span></button><button class="btn pri" data-a="modal" data-x="ok">${ico('stop')}<span>Parar</span></button></div><p class="nota-pie">No apagues la pantalla ni cambies de app. Máximo, 15 minutos.</p></div>`);
    const tic = setInterval(() => {
      const s = llevado(), t = $('#gr-t'); if (t) t.textContent = reloj(s);
      if (s >= MAX && rec.state !== 'inactive') { parar(); aviso('Se ha llegado a los 15 minutos'); if (E.modal) E.modal.con('ok'); } else if (s >= MAX - 60 && rec.state === 'recording' && $('#gr-s')) $('#gr-s').textContent = `Queda ${reloj(MAX - s)}`;
    }, 250);
    await modal; clearInterval(tic); parar(); await fin;
    flujo.getTracks().forEach((t) => t.stop()); G = null; despierta();
    const blob = new Blob(g.trozos, { type: rec.mimeType || tipo || 'audio/webm' });
    if (g.antes < 1 || !blob.size) { await DB.quitarFoto('grabando'); aviso('La grabación es demasiado corta'); alDia(); return; }
    await DB.ponerAudio(blob, 'grabando', { de, dur: Math.round(g.antes) });
    await revisar({ blob, mime: blob.type, dur: g.antes, de, nombre: `Audio del ${M.fecha(Date.now())}`, corte: g.corte });
    await DB.quitarFoto('grabando'); alDia();
  }
  function pausar() {
    if (!G) return; const r = G.rec;
    if (r.state === 'recording') { r.pause(); G.antes = llevado(); G.desde = 0; } else if (r.state === 'paused') { r.resume(); G.desde = Date.now(); }
    const p = r.state === 'paused'; $('#gr-p').innerHTML = `${ico(p ? 'microphone' : 'pause')}<span>${p ? 'Seguir' : 'Pausar'}</span>`; $('#gr-s').textContent = p ? 'En pausa' : 'Grabando'; $('.grab').classList.toggle('en-pausa', p);
  }

  /* ---------- escuchar y poner nombre antes de guardar ---------- */
  let R = null;
  async function revisar(x) {
    const u = URL.createObjectURL(x.blob), a = new Audio(); let nombre = x.nombre, sale = false;
    const lista = preparar(a, u).catch(() => {});
    R = { a, lista };
    try {
      while (!sale) {
        const modal = abrirModal(`<h2>${x.archivo ? 'Añadir audio' : 'Guardar audio'}</h2>${x.corte ? '<p>La grabación se ha cortado. Esto es lo que se ha podido guardar.</p>' : ''}<div class="revisa"><button class="son-play" data-a="auPrueba" aria-label="Escuchar">${ico('play')}</button><span id="rv-t">${reloj(x.dur)}</span></div><label class="campo"><span>Nombre</span><input id="au-nombre" maxlength="120" value="${M.esc(nombre)}" autocomplete="off"></label><div class="ops dos-b"><button class="btn sec" data-a="modal" data-x="no">Descartar</button><button class="btn pri" data-a="modal" data-x="ok">Guardar</button></div>`);
        const cambia = () => { const b = $('[data-a=auPrueba]'), t = $('#rv-t'); if (!b) return; b.innerHTML = ico(a.paused ? 'play' : 'pause'); t.textContent = a.currentTime > 0 ? `${reloj(a.currentTime)} de ${reloj(x.dur)}` : reloj(x.dur); };
        a.onplay = a.onpause = a.ontimeupdate = cambia;
        const r = await modal; a.pause(); nombre = $('#au-nombre').value.trim() || x.nombre; await lista;
        if (r === 'ok') { await guardar({ ...x, nombre }); sale = true; } else sale = x.archivo || await confirmar('¿Descartar el audio?', 'No se podrá recuperar.', 'Descartar');
      }
    } finally { a.pause(); a.onplay = a.onpause = a.ontimeupdate = null; URL.revokeObjectURL(u); R = null; }
  }
  async function guardar(x) {
    const f = await DB.ponerAudio(x.blob, null, {});
    await DB.cambiar(M.nuevoId(), 'audio', { de: x.de, nombre: x.nombre, autor: DB.local.quien || 1, f, dur: Math.max(1, Math.round(x.dur)), mime: base(x.mime) });
    aviso('Audio guardado'); repintar();
  }
  const probar = async () => { const x = R; if (!x) return; await x.lista; if (R !== x) return; if (x.a.paused) x.a.play().catch(fallo); else x.a.pause(); };

  async function archivo(f, de) {
    if (!f) return;
    const e = (f.name.match(/\.(\w+)$/) || [])[1], porExt = { opus: 'audio/ogg', ogg: 'audio/ogg', oga: 'audio/ogg', m4a: 'audio/mp4', mp3: 'audio/mpeg', aac: 'audio/aac', weba: 'audio/webm', webm: 'audio/webm', wav: 'audio/wav', flac: 'audio/flac', '3gp': 'audio/3gpp', amr: 'audio/amr' }[String(e).toLowerCase()];
    const mime = porExt || base(f.type);
    if (!/^audio\/[\w.+-]+$/.test(mime)) { aviso('Ese archivo no es un audio'); return; }
    if (f.size > MAX_MB * 1048576) { aviso(`Es demasiado grande: el máximo son ${MAX_MB} MB`); return; }
    const blob = new Blob([await f.arrayBuffer()], { type: mime }), a = new Audio(), u = URL.createObjectURL(blob);
    try { await preparar(a, u); } catch (e2) { aviso(e2.message); return; } finally { URL.revokeObjectURL(u); }
    const dur = Number.isFinite(a.duration) ? a.duration : 0;
    if (!dur) { aviso('No se ha podido leer ese audio'); return; }
    if (P.id) el.pause();
    const nombre = f.name.replace(/\.\w+$/, '');
    await revisar({ blob, mime, dur, de, archivo: true, nombre: /^(ptt|aud|whatsapp|audio)[-_ ]/i.test(nombre) ? `Audio del ${M.fecha(Date.now())}` : nombre.slice(0, 120) });
    alDia();
  }
  // Si la app se cerró mientras se grababa
  async function rescatar() {
    const f = await DB.foto('grabando'); if (!f || !f.blob) return;
    if (DB.uno(f.de) && f.dur >= 1) { const q = DB.uno(f.de); await revisar({ blob: f.blob, mime: f.blob.type, dur: f.dur, de: f.de, nombre: `${q.d.nombre} (${M.fecha(Date.now())})`.slice(0, 120), corte: true }); }
    await DB.quitarFoto('grabando');
  }

  /* ---------- compartir y menú de cada audio ---------- */
  async function compartir(reg) {
    const f = await DB.foto(reg.d.f) || await Sync.bajarAudio(reg).catch(() => null); if (!f) { aviso('Este audio aún no está en este móvil'); return; }
    const file = new File([f.blob], `${reg.d.nombre.replace(/[^\p{L}\p{N}._ -]+/gu, ' ').trim() || 'audio'}.${ext(reg.d.mime)}`, { type: base(reg.d.mime) });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); aviso('Se ha descargado el audio');
  }
  async function menu(reg) {
    const r = await abrirModal(`<h2>${M.esc(reg.d.nombre)}</h2><p>${reloj(reg.d.dur)} · ${M.fecha(reg.creado)}</p><div class="ops"><button class="btn sec" data-a="modal" data-x="comp">${ico('share-network')}<span>Compartir</span></button><button class="btn sec" data-a="modal" data-x="nom">${ico('pencil-simple')}<span>Cambiar el nombre</span></button><button class="btn txt" data-a="modal" data-x="borra">${ico('trash')}<span>Borrar audio</span></button></div>`);
    if (r === 'comp') await compartir(reg);
    if (r === 'nom') {
      const k = await abrirModal(`<h2>Nombre del audio</h2><label class="campo"><span class="oculto">Nombre</span><input id="au-nombre" maxlength="120" value="${M.esc(reg.d.nombre)}" autocomplete="off"></label><div class="ops dos-b"><button class="btn sec" data-a="modal" data-x="">Cancelar</button><button class="btn pri" data-a="modal" data-x="ok">Guardar</button></div>`);
      const n = $('#au-nombre').value.trim(); if (k === 'ok' && n) { await DB.cambiar(reg.id, 'audio', { nombre: n }); repintar(); }
    }
    if (r === 'borra' && await confirmar('¿Borrar el audio?', 'Se borra en los dos móviles.', 'Borrar')) { if (P.id === reg.id) cerrar(); await DB.cambiar(reg.id, 'audio', { borrado: true }); repintar(); }
  }
  const de = (id) => DB.todos('audio').filter((a) => a.d.de === id).sort((a, b) => a.creado - b.creado);
  return { P, el, MAX, reloj, ext, puede, tocar, salto, velocidad, cerrar, grabar, pausar, probar, archivo, rescatar, menu, de, get grabando() { return !!(G || R); }, get grab() { return G; } };
})();
/* Barra de abajo: audio que suena y temporizadores */
function flota() { const f = $('#flota'), hay = $('#sonando').childElementCount + $('#tempos').childElementCount > 0; f.hidden = !hay; document.documentElement.style.setProperty('--tempos', `${hay ? f.offsetHeight : 0}px`); }
