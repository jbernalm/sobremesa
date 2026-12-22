'use strict';
/* Sobremesa · temporizadores de los pasos. Se guarda la hora a la que acaban, así que siguen contando aunque se cierre la app */
const Tempo = (() => {
  const L = DB.local;
  let audio = null, sonando = 0, alPintar = () => {}, alCambiar = () => {}, avisados = new Set();
  const uno = (rid, pid) => L.tempos.find((t) => t.rid === rid && t.pid === pid);
  const resta = (t) => (t.fin ? t.fin - Date.now() : t.resta);
  const acabado = (t) => !!t.fin && resta(t) <= 0;
  const enMarcha = () => L.tempos.some((t) => t.fin);
  function reloj(ms) { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; }
  function hace(t) { const m = Math.floor(-resta(t) / 60000); return m < 1 ? '¡Tiempo!' : m < 60 ? `Acabó hace ${m} min` : `Acabó hace ${Math.floor(m / 60)} h`; }

  /* El sonido hay que prepararlo con un toque: el navegador no deja sonar sin él */
  function preparar() {
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume().catch(() => {}); } catch (e) { /* sin sonido */ }
  }
  function pitido() {
    if (!audio) preparar();
    if (audio && audio.state === 'running') {
      [880, 1175, 880, 1175].forEach((f, i) => {
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.18;
        o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.6, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.17);
      });
      Tempo.pitidos++;
    }
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }
  function guardar() { DB.guardarLocal(); alCambiar(); alPintar(); }
  function empezar(rid, pid, n, nombre, min) { preparar(); L.tempos = L.tempos.filter((t) => !(t.rid === rid && t.pid === pid)); L.tempos.push({ rid, pid, n, nombre, fin: Date.now() + min * 60000, resta: 0 }); guardar(); }
  function pausa(rid, pid) { const t = uno(rid, pid); if (!t || acabado(t)) return; preparar(); if (t.fin) { t.resta = resta(t); t.fin = 0; } else t.fin = Date.now() + t.resta; guardar(); }
  function mas(rid, pid) { const t = uno(rid, pid); if (!t) return; preparar(); if (acabado(t)) { t.fin = Date.now() + 60000; avisados.delete(rid + pid); } else if (t.fin) t.fin += 60000; else t.resta += 60000; guardar(); }
  function quitar(rid, pid) { L.tempos = L.tempos.filter((t) => !(t.rid === rid && t.pid === pid)); avisados.delete(rid + pid); guardar(); }
  function tic() {
    if (!L.tempos.length) return;
    const fin = L.tempos.filter(acabado);
    if (fin.some((t) => !avisados.has(t.rid + t.pid))) { fin.forEach((t) => avisados.add(t.rid + t.pid)); sonando = Date.now() + 60000; alCambiar(); }
    if (fin.length && Date.now() < sonando && Date.now() - (tic.ultimo || 0) > 1400) { tic.ultimo = Date.now(); pitido(); }
    alPintar(true);
  }
  function arrancar() { setInterval(tic, 500); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tic(); }); document.addEventListener('pointerdown', () => { if (L.tempos.length) preparar(); }, { passive: true }); }
  return { uno, resta, acabado, enMarcha, reloj, hace, empezar, pausa, mas, quitar, arrancar, pitidos: 0, set alPintar(f) { alPintar = f; }, set alCambiar(f) { alCambiar = f; } };
})();
