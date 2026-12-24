'use strict';
/* Sobremesa · ingredientes, cantidades, saneado de datos, búsqueda y textos para compartir */
const M = (() => {
  const TIPOS = ['Entrantes', 'Ensaladas', 'Sopas y cremas', 'Verduras', 'Legumbres', 'Arroces', 'Pasta', 'Huevos', 'Carnes', 'Pescados', 'Panes y masas', 'Salsas', 'Postres', 'Bebidas', 'Otros'];
  const VINOS = ['Tinto', 'Blanco', 'Rosado', 'Espumoso', 'Generoso', 'Dulce'];
  const REFS = [['Receta', 'Recetas', 'cooking-pot'], ['Truco', 'Trucos', 'lightbulb'], ['Web', 'Webs y canales', 'globe'], ['Libro', 'Libros', 'book-open']];
  const VALORES = ['Momento (varias): Desayuno, Comida, Merienda, Cena', 'Picante: Suave, Medio, Fuerte', 'Dificultad: Fácil, Media, Difícil', 'Dieta (varias): Vegetariana, Vegana, Sin gluten, Sin lactosa'];
  const ICONO_TIPO = { entrantes: 'bowl-food', ensaladas: 'leaf', 'sopas y cremas': 'bowl-steam', verduras: 'carrot', legumbres: 'cooking-pot', arroces: 'grains', pasta: 'fork-knife', huevos: 'egg', carnes: 'cow', pescados: 'fish', 'panes y masas': 'bread', salsas: 'pepper', postres: 'cake', bebidas: 'coffee' };

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const nuevoId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => (b % 36).toString(36)).join('') + Date.now().toString(36);
  const iconoTipo = (t) => ICONO_TIPO[plano(t)] || 'cooking-pot';

  /* ---------- saneado: todo lo que llega de la hoja, de una copia o del almacén ---------- */
  const ID = /^[\w-]{1,40}$/;
  const txt = (n) => (v) => (typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, n) : '');
  const ent = (min, max, def) => (v) => (Number.isInteger(v) && v >= min && v <= max ? v : def);
  const foto = (v) => (typeof v === 'string' && ID.test(v) ? v : '');
  const nota = ent(0, 5, 0), nota10 = ent(0, 10, 0); // n1 y n2: estrellas de la v1 y la v2; x1 y x2: del 1 al 10
  // Encuadre de una foto: [x %, y %, ampliación]
  const enc = (v) => (Array.isArray(v) && v.length === 3 && v.every(Number.isFinite) ? [Math.min(100, Math.max(0, v[0])), Math.min(100, Math.max(0, v[1])), Math.min(5, Math.max(1, v[2]))].map((x) => Math.round(x * 100) / 100) : [50, 50, 1]);
  const ESQ = {
    receta: { nombre: txt(120), tipo: txt(40), comensales: ent(1, 99, 4), tiempo: ent(0, 9999, 0), ingredientes: txt(8000), refs: txt(4000), foto, n1: nota, n2: nota, x1: nota10, x2: nota10, enc,
      pasos: (v) => (Array.isArray(v) ? v : []).slice(0, 60).filter((p) => p && typeof p === 'object')
        .map((p) => ({ id: ID.test(p.id) ? p.id : nuevoId(), x: txt(3000)(p.x), f: foto(p.f), ...(ent(1, 1440, 0)(p.m) ? { m: p.m } : {}), ...(p.f && Array.isArray(p.e) ? { e: enc(p.e) } : {}) })),
      valores: (v) => (Array.isArray(v) ? v : []).filter((x) => typeof x === 'string' && /^[^:]+: ./.test(x)).map((x) => x.slice(0, 90)).slice(0, 40) },
    vino: { nombre: txt(120), bodega: txt(120), tipo: txt(40), do: txt(80), anada: txt(10), lugar: txt(120), notas: txt(3000), refs: txt(4000), foto, n1: nota, n2: nota, x1: nota10, x2: nota10, enc,
      precio: (v) => (typeof v === 'number' && isFinite(v) && v >= 0 && v < 100000 ? Math.round(v * 100) / 100 : null) },
    referencia: { nombre: txt(160), tipo: (v) => (REFS.some((r) => r[0] === v) ? v : 'Receta'), url: txt(1000), notas: txt(3000), foto, enc },
    audio: { de: foto, nombre: txt(120), autor: ent(1, 2, 1), f: foto, dur: ent(1, 86400, 1), mime: (v) => (typeof v === 'string' && /^audio\/[\w.+-]{1,40}$/.test(v) ? v : 'audio/webm') },
    comentario: { de: foto, autor: ent(1, 2, 1), x: txt(2000) },
    ajustes: { p1: txt(30), p2: txt(30),
      tipos: (v) => (Array.isArray(v) ? v.map(txt(40)).map((s) => s.trim()).filter(Boolean).slice(0, 40) : TIPOS.slice()),
      valores: (v) => (Array.isArray(v) ? v.map(txt(300)).map((s) => s.trim()).filter(Boolean).slice(0, 20) : VALORES.slice()) },
  };
  function limpiar(r) {
    if (!r || typeof r !== 'object' || !Object.hasOwn(ESQ, r.col) || typeof r.id !== 'string' || !ID.test(r.id) || !r.d || typeof r.d !== 'object') return null;
    const out = { id: r.id, col: r.col, creado: Number.isFinite(r.creado) ? r.creado : 0, d: {}, t: {}, pend: !!r.pend, mod: Number(r.mod) || 0 };
    const t = r.t && typeof r.t === 'object' ? r.t : {};
    for (const k of Object.keys(ESQ[r.col])) {
      if (!Object.hasOwn(r.d, k)) continue;
      out.d[k] = ESQ[r.col][k](r.d[k]);
      out.t[k] = Number.isFinite(t[k]) ? t[k] : 0;
    }
    if (r.d.borrado === true) { out.d.borrado = true; out.t.borrado = Number(t.borrado) || 0; }
    return out;
  }

  /* ---------- ingredientes: texto → cantidad, unidad y nombre ---------- */
  const UNI = {}; // variante → [singular, plural, clase]
  const uni = (sing, plur, clase, ...otras) => { [sing, plur, ...otras].forEach((v) => { UNI[plano(v)] = [sing, plur, clase]; }); };
  uni('g', 'g', 'peso', 'gr', 'grs', 'gramo', 'gramos'); uni('mg', 'mg', 'peso'); uni('kg', 'kg', 'kilo', 'kilo', 'kilos', 'kgs');
  uni('ml', 'ml', 'peso', 'mililitro', 'mililitros'); uni('cl', 'cl', 'peso'); uni('dl', 'dl', 'kilo'); uni('l', 'l', 'litro', 'litro', 'litros');
  uni('cda.', 'cdas.', 'n', 'cda', 'cdas', 'cucharada', 'cucharadas', 'cuchara', 'cucharas'); uni('cdita.', 'cditas.', 'n', 'cdita', 'cditas', 'cdta', 'cdtas', 'cucharadita', 'cucharaditas', 'cucharita', 'cucharitas');
  uni('unidad', 'unidades', 'n', 'ud', 'uds', 'u'); uni('oz', 'oz', 'n', 'ounce', 'ounces'); uni('lb', 'lb', 'n', 'pound', 'pounds', 'lbs');
  [['cup', 'taza', 'tazas'], ['cups', 'taza', 'tazas'], ['tbsp', 'cda.', 'cdas.'], ['tablespoon', 'cda.', 'cdas.'], ['tablespoons', 'cda.', 'cdas.'], ['tsp', 'cdita.', 'cditas.'], ['teaspoon', 'cdita.', 'cditas.'], ['teaspoons', 'cdita.', 'cditas.']].forEach(([v, s, p]) => { UNI[v] = [s, p, 'n']; });
  [['taza', 'tazas'], ['vaso', 'vasos'], ['copa', 'copas'], ['diente', 'dientes'], ['lata', 'latas'], ['bote', 'botes'], ['tarro', 'tarros'], ['rebanada', 'rebanadas'], ['loncha', 'lonchas'], ['rodaja', 'rodajas'],
    ['hoja', 'hojas'], ['rama', 'ramas'], ['ramita', 'ramitas'], ['sobre', 'sobres'], ['paquete', 'paquetes'], ['trozo', 'trozos'], ['manojo', 'manojos'], ['filete', 'filetes'], ['lámina', 'láminas']].forEach(([a, b]) => uni(a, b, 'n'));
  [['pizca', 'pizcas'], ['puñado', 'puñados'], ['chorro', 'chorros'], ['chorrito', 'chorritos']].forEach(([a, b]) => uni(a, b, 'entero'));
  const FR = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
  const NUM = '(?:\\d+\\s+(?:y\\s+)?\\d+\\/\\d+|\\d+\\/\\d+|\\d+\\s*[½¼¾⅓⅔]|[½¼¾⅓⅔]|\\d+(?:[.,]\\d+)?)';
  const RE_DEL = new RegExp(`^(${NUM})(?:\\s*(?:-|–|a|o)\\s*(${NUM}))?\\s*(.*)$`, 'i');
  const RE_FIN = new RegExp(`^(.*\\D)[\\s:,(]+(${NUM})\\s*([a-zñáéíóú]+)\\.?\\)?$`, 'i');

  function numero(s) {
    s = s.trim().replace(/\s+y\s+/, ' ');
    const m = s.match(/^(\d+)?\s*([½¼¾⅓⅔])$/);
    if (m) return Number(m[1] || 0) + FR[m[2]];
    const f = s.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
    if (f) return Number(f[3]) ? Number(f[1] || 0) + Number(f[2]) / Number(f[3]) : 0;
    if (/^\d{1,3}\.\d{3}$/.test(s)) return Number(s.replace('.', '')); // 1.500 g
    return Number(s.replace(',', '.'));
  }
  const sinDe = (s) => s.replace(/^(?:de\s+|d['’]\s*)/i, '').trim();

  function linea(cruda) {
    let s = cruda.trim().replace(/^(?:[-•*▢☐·–]\s*)+/, '').trim();
    if (!s) return null;
    if (/:$/.test(s)) return { grupo: s.slice(0, -1).trim() };
    const orig = s;
    const base = { clave: plano(orig).slice(0, 120), c: null, c2: null, u: null, n: orig };
    s = s.replace(/^medi[oa]\s+/i, '½ ').replace(/^una?\s+(?!poco|par\b)/i, '1 ').replace(/^un par de\s+/i, '2 ');
    let m = s.match(RE_DEL);
    if (m) {
      const c = numero(m[1]), c2 = m[2] ? numero(m[2]) : null;
      let resto = m[3].trim(), u = null;
      const p = resto.match(/^([a-zñáéíóú]+)\.?(?:\s+(.*))?$/i);
      if (p && UNI[plano(p[1])] && p[2]) { u = UNI[plano(p[1])]; resto = sinDe(p[2]); }
      if (c > 0 && resto && !/^[%ºª°]/.test(resto)) return { ...base, c, c2: c2 > c ? c2 : null, u, n: sinDe(resto) };
      return base;
    }
    m = s.match(RE_FIN);
    if (m && UNI[plano(m[3])]) return { ...base, c: numero(m[2]), u: UNI[plano(m[3])], n: m[1].replace(/[\s:,(]+$/, '') };
    return base;
  }
  const ingredientes = (texto) => String(texto || '').split(/\r?\n/).map(linea).filter(Boolean);

  /* singular y plural sencillos, para «1 huevo» → «2 huevos» */
  const plural1 = (w) => (/[sx]$/i.test(w) ? w : /z$/i.test(w) ? w.slice(0, -1) + 'ces' : /[aeiouáéó]$/i.test(w) ? w + 's'
    : w.replace(/([áéíóú])([nl])$/i, (x, v, c) => 'aeiou'['áéíóú'.indexOf(v)] + c) + 'es');
  const singular1 = (w) => {
    if (/ces$/i.test(w)) return w.slice(0, -3) + 'z';
    const m = w.match(/^(.+)([aeiou])nes$/i);
    if (m) return m[1].length < 2 ? m[1] + m[2] + 'n' : m[1] + 'áéíóú'['aeiou'.indexOf(m[2])] + 'n';
    if (/(?:[aeiou]l|dad|[aeiou]r)es$/i.test(w)) return w.slice(0, -2);
    return /[aeiou]s$/i.test(w) ? w.slice(0, -1) : w;
  };
  function concordar(n, antes, ahora) {
    const eraPl = antes > 1, esPl = ahora > 1;
    if (eraPl === esPl) return n;
    const m = n.match(/^([^\s,(]+)(?:(\s+)(grandes?|median[oa]s?|pequeñ[oa]s?|madur[oa]s?|roj[oa]s?|verdes?|fresc[oa]s?|enter[oa]s?|cocid[oa]s?|picad[oa]s?|sec[oa]s?|dulces?))?(.*)$/i);
    if (!m) return n;
    const f = (w) => (esPl ? plural1(w) : /^(grande|verde|dulce)s$/i.test(w) ? w.slice(0, -1) : singular1(w));
    return f(m[1]) + (m[3] ? m[2] + f(m[3]) : '') + m[4];
  }

  const coma = (x, dec) => String(Number(x.toFixed(dec))).replace('.', ',');
  function fraccion(x) {
    const q = Math.max(0.25, Math.round(x * 4) / 4);
    if (x >= 10) return [String(Math.round(x)), Math.round(x)];
    const e = Math.floor(q), r = q - e;
    return [(e || '') + ({ 0: '', 0.25: '¼', 0.5: '½', 0.75: '¾' }[r]), q];
  }
  function valor(x, clase) { // [texto, número, unidad que sustituye]
    if (clase === 'peso') {
      if (x >= 100) x = Math.round(x / 5) * 5; else if (x >= 10) x = Math.round(x); else x = Math.max(0.1, Math.round(x * 10) / 10);
      return [coma(x, 1), x];
    }
    if (clase === 'kilo' || clase === 'litro') return [coma(Math.max(0.01, x), 2), x];
    if (clase === 'entero') { const e = Math.max(1, Math.round(x)); return [String(e), e]; }
    return fraccion(x);
  }
  // Cantidad y nombre de un ingrediente con el factor aplicado
  function escalar(i, f) {
    if (i.c == null) return { cant: '', n: i.n };
    let c = i.c * f, c2 = i.c2 ? i.c2 * f : null, u = i.u;
    if (f !== 1 && u) {
      if (u[0] === 'g' && c >= 1000) { c /= 1000; if (c2) c2 /= 1000; u = UNI.kg; } else if (u[0] === 'ml' && c >= 1000) { c /= 1000; if (c2) c2 /= 1000; u = UNI.l; } else if (u[0] === 'kg' && c < 1) { c *= 1000; if (c2) c2 *= 1000; u = UNI.g; } else if (u[0] === 'l' && c < 1) { c *= 1000; if (c2) c2 *= 1000; u = UNI.ml; }
    }
    const clase = u ? u[2] : 'n';
    const tercio = f === 1 && clase === 'n' && Math.abs(c * 3 - Math.round(c * 3)) < 0.01 && !Number.isInteger(c) && c < 1;
    const a = tercio ? [c < 0.5 ? '⅓' : '⅔', c] : f === 1 && (clase === 'peso' || clase === 'kilo' || clase === 'litro') ? [coma(c, 3), c] : valor(c, clase);
    const b = c2 ? valor(c2, clase) : null;
    const total = b ? b[1] : a[1];
    const num = a[0] + (b && b[0] !== a[0] ? '-' + b[0] : '');
    return { cant: num + (u ? ' ' + (total > 1 ? u[1] : u[0]) : ''), n: u ? i.n : concordar(i.n, i.c2 || i.c, total), de: !!u };
  }
  const enTexto = (i, f) => { const e = escalar(i, f); return e.cant ? `${e.cant} ${e.de ? 'de ' : ''}${e.n}` : e.n; };

  /* ---------- referencias: una por línea, con enlace o sin él ---------- */
  function referencias(texto) {
    return String(texto || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean).map((s) => {
      const m = s.match(/(?:https?:\/\/|www\.)[^\s<>"«»]+/i);
      if (!m) return { t: s };
      const cruda = m[0].replace(/[.,;:!?]+$/, '').replace(/\)$/, (p) => (m[0].includes('(') ? p : ''));
      let u; try { u = new URL(/^www\./i.test(cruda) ? 'https://' + cruda : cruda); } catch (e) { return { t: s }; }
      if (u.protocol !== 'https:' && u.protocol !== 'http:') return { t: s };
      const web = u.hostname.replace(/^www\./, ''), t = s.replace(cruda, ' ').replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').replace(/^[\s:;.·,–-]+|[\s:;.·,–-]+$/g, '');
      return { t: t || web, url: u.href, web: t ? web : '' };
    });
  }

  /* ---------- valores opcionales: «Momento (varias): Desayuno, Cena» ---------- */
  function grupos(lineas, usados) {
    const g = lineas.map((l) => { const m = l.match(/^([^:]+):\s*(.+)$/); if (!m) return null; const varias = /\(varias?\)/i.test(m[1]); return { n: m[1].replace(/\(.*?\)/g, '').trim().slice(0, 40), varias, ops: [...new Set(m[2].split(',').map((x) => x.trim().slice(0, 40)).filter(Boolean))] }; }).filter((x) => x && x.n);
    for (const u of usados || []) { const [n, ...r] = u.split(': '), v = r.join(': '); let x = g.find((y) => y.n === n); if (!x) g.push(x = { n, varias: true, ops: [] }); if (!x.ops.includes(v)) x.ops.push(v); }
    return g;
  }
  // Dentro de un grupo basta con uno; entre grupos, todos
  function cumple(tiene, pide) {
    const g = {}; for (const p of pide) (g[p.split(': ')[0]] = g[p.split(': ')[0]] || []).push(p);
    return Object.values(g).every((l) => l.some((p) => (tiene || []).includes(p)));
  }

  /* ---------- buscar ---------- */
  const raiz = (w) => plano(singular1(plano(w)));
  const palabras = (s) => plano(s).split(/[^a-z0-9ñ]+/).filter((w) => w.length > 1).map(raiz);
  // Nombre corto para la lista de ingredientes: sin lo que va tras una coma o paréntesis
  const corto = (n) => n.split(/[,(]| al gusto| para | en (?:rodajas|dados|tiras|juliana)| (?:picad|pelad|cortad|rallad|troce|cocid)/i)[0].trim();
  function catalogo(recetas) {
    const m = new Map();
    for (const r of recetas) {
      const vistos = new Set();
      for (const i of ingredientes(r.d.ingredientes)) {
        if (i.grupo) continue;
        const c = corto(i.n), k = palabras(c).join(' ');
        if (!k || vistos.has(k)) continue;
        vistos.add(k);
        const e = m.get(k) || { k, n: c.charAt(0).toUpperCase() + c.slice(1), v: 0 };
        e.v++; m.set(k, e);
      }
    }
    return [...m.values()].sort((a, b) => a.n.localeCompare(b.n, 'es'));
  }
  function tieneIngrediente(r, k) {
    const ps = k.split(' ');
    return ingredientes(r.d.ingredientes).some((i) => { if (i.grupo) return false; const w = palabras(i.n); return ps.every((p) => w.includes(p)); });
  }
  const contiene = (textos, q) => { const t = plano(textos.join(' ')); return plano(q).split(/\s+/).filter(Boolean).every((p) => t.includes(p) || t.includes(raiz(p))); };

  const punt = (d, n) => (d['x' + n] !== undefined ? d['x' + n] : (d['n' + n] || 0) * 2);
  const media = (d) => { const v = [punt(d, 1), punt(d, 2)].filter((n) => n > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
  const mediaTxt = (d) => coma(media(d), 1);
  const euros = (n) => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
  const fecha = (ms) => new Date(ms).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const tiempo = (min) => (min < 60 ? `${min}\u00a0min` : `${Math.floor(min / 60)}\u00a0h${min % 60 ? ` ${min % 60}\u00a0min` : ''}`);
  const personas = (n) => `${n} ${n === 1 ? 'comensal' : 'comensales'}`;

  /* ---------- textos para WhatsApp ---------- */
  function textoCompra(r, com, tengo, extras, conTengo) {
    const f = com / r.d.comensales, ing = ingredientes(r.d.ingredientes).filter((i) => !i.grupo);
    const falta = ing.filter((i) => !tengo.has(i.clave)).map((i) => '▢ ' + enTexto(i, f)).concat(extras.map((x) => '▢ ' + x));
    const hay = ing.filter((i) => tengo.has(i.clave)).map((i) => '✓ ' + enTexto(i, f));
    let t = `🛒 *Lista de la compra*\n${r.d.nombre} · ${personas(com)}\n\n`;
    t += falta.length ? `*Falta:*\n${falta.join('\n')}` : 'No falta nada 🎉';
    if (conTengo && hay.length) t += `\n\n*Ya tenemos:*\n${hay.join('\n')}`;
    return t;
  }
  function textoReceta(r, com, conRefs) {
    const f = com / r.d.comensales, d = r.d;
    let t = `🍽️ *${d.nombre}*\n${personas(com)}${d.tiempo ? ' · ' + tiempo(d.tiempo) : ''}\n\n*Ingredientes*\n`;
    t += ingredientes(d.ingredientes).map((i) => (i.grupo ? `\n_${i.grupo}_` : '• ' + enTexto(i, f))).join('\n');
    const pasos = (d.pasos || []).filter((p) => p.x.trim());
    if (pasos.length) t += '\n\n*Preparación*\n' + pasos.map((p, n) => `${n + 1}. ${p.x.trim()}`).join('\n');
    const refs = conRefs ? referencias(d.refs) : [];
    if (refs.length) t += '\n\n*Referencias*\n' + refs.map((x) => '• ' + (x.url ? (x.web ? `${x.t}: ` : '') + x.url : x.t)).join('\n');
    return t + '\n\n¡Buen provecho!';
  }

  return { palabras, VALORES, grupos, cumple, TIPOS, VINOS, REFS, esc, plano, nuevoId, iconoTipo, limpiar, ID, ingredientes, referencias, escalar, enTexto, catalogo, tieneIngrediente, contiene, punt, media, mediaTxt, euros, fecha, tiempo, personas, textoCompra, textoReceta };
})();
if (typeof module !== 'undefined') module.exports = M;
