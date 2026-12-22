'use strict';
/* Sobremesa · leer una receta de otra web. El script de Google descarga la página y aquí se busca la receta
   en los datos schema.org/Recipe (JSON-LD o microdatos). DOMParser no ejecuta nada de lo que trae la página */
const Importar = (() => {
  const doc = (h) => new DOMParser().parseFromString(h, 'text/html');
  const lista = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]);
  function limpio(v) { // texto sin HTML, con sus saltos de línea
    if (v == null || typeof v === 'object') return '';
    let s = String(v);
    if (/[<&]/.test(s)) s = doc(s.replace(/<\s*(br|\/p|\/li|\/div|\/h\d)[^>]*>/gi, '\n')).body.textContent;
    return s.replace(/\*\*|__/g, '').replace(/[\u00a0\t ]+/g, ' ').replace(/ *\n\s*/g, '\n').trim();
  }
  const esTipo = (o, t) => lista(o['@type']).some((x) => typeof x === 'string' && x.replace(/^https?:\/\/schema\.org\//, '') === t);
  function buscar(o, n = 0) {
    if (!o || typeof o !== 'object' || n > 8) return null;
    if (!Array.isArray(o) && esTipo(o, 'Recipe') && (o.recipeIngredient || o.ingredients || o.recipeInstructions)) return o;
    for (const x of Object.values(o)) { const r = buscar(x, n + 1); if (r) return r; }
    return null;
  }
  function deJson(d) {
    for (const s of d.querySelectorAll('script[type*="ld+json"]')) {
      const t = s.textContent.replace(/^\s*(?:<!--|\/\/<!\[CDATA\[|\/\*<!\[CDATA\[\*\/)|(?:-->|\/\/\]\]>|\/\*\]\]>\*\/)\s*$/g, '');
      let j = null;
      try { j = JSON.parse(t); } catch (e) { try { j = JSON.parse(t.replace(/[\u0000-\u001f]+/g, ' ').replace(/,\s*([}\]])/g, '$1')); } catch (e2) { continue; } }
      const r = buscar(j); if (r) return r;
    }
    return null;
  }
  function deMicro(d) {
    const raiz = d.querySelector('[itemtype*="schema.org/Recipe"]'); if (!raiz) return null;
    const val = (n) => n.getAttribute('content') || n.getAttribute('datetime') || (n.tagName === 'IMG' ? n.getAttribute('data-src') || n.getAttribute('src') : n.tagName === 'A' || n.tagName === 'LINK' ? n.getAttribute('href') : limpio(n.innerHTML));
    const todos = (p) => [...raiz.querySelectorAll(`[itemprop~="${p}"]`)].map(val).filter(Boolean);
    const r = { name: todos('name')[0], image: todos('image'), recipeYield: todos('recipeYield')[0], totalTime: todos('totalTime')[0], prepTime: todos('prepTime')[0], cookTime: todos('cookTime')[0], recipeCategory: todos('recipeCategory'), recipeIngredient: todos('recipeIngredient').concat(todos('ingredients')), recipeInstructions: todos('recipeInstructions') };
    return r.recipeIngredient.length || r.recipeInstructions.length ? r : null;
  }
  function minutos(v) {
    const m = String(v || '').match(/^P(?:(\d+)D)?(?:T(?:(\d+(?:[.,]\d+)?)H)?(?:(\d+(?:[.,]\d+)?)M)?(?:\d+(?:[.,]\d+)?S)?)?$/i);
    if (!m) return 0;
    const n = (x) => Number(String(x || 0).replace(',', '.'));
    return Math.round(n(m[1]) * 1440 + n(m[2]) * 60 + n(m[3]));
  }
  function pasos(v) {
    const out = [];
    const mete = (t) => limpio(t).split('\n').map((s) => s.replace(/^(?:paso\s*)?\d+\s*[.)\-:º]+\s*/i, '').trim()).filter((s) => s && !/^(?:paso\s*\d*|preparaci[oó]n|elaboraci[oó]n|instrucciones):?$/i.test(s)).forEach((s) => out.push(s));
    const va = (x, n) => {
      if (x == null || n > 5) return;
      if (typeof x === 'string') { mete(x); return; }
      if (Array.isArray(x)) { x.forEach((y) => va(y, n + 1)); return; }
      if (typeof x !== 'object') return;
      if (x['@list'] || x.itemListElement) {
        const antes = out.length, sec = esTipo(x, 'HowToSection') ? limpio(x.name) : '';
        va(x['@list'] || x.itemListElement, n + 1);
        if (sec && out.length > antes && lista(v).length > 1) out[antes] = `${sec}: ${out[antes]}`;
        return;
      }
      if (x.item && typeof x.item === 'object') { va(x.item, n + 1); return; }
      const t = limpio(x.text), nom = limpio(x.name);
      mete(t || nom);
    };
    va(v, 0);
    // Todo en un solo párrafo con números: «1. … 2. …»
    if (out.length === 1 && /(?:^|\s)2[.)]\s+\S/.test(out[0])) return out[0].split(/\s+(?=\d{1,2}[.)]\s+\S)/).map((s) => s.replace(/^\d{1,2}[.)]\s+/, '').trim()).filter(Boolean);
    return out;
  }
  function imagen(v, base) {
    for (const x of lista(v)) {
      const u = typeof x === 'string' ? x : x && typeof x === 'object' ? (typeof x.url === 'string' ? x.url : typeof x.contentUrl === 'string' ? x.contentUrl : Array.isArray(x) ? '' : '') : '';
      if (!u) continue;
      try { const a = new URL(u, base); if (/^https?:$/.test(a.protocol)) return a.href; } catch (e) { /* otra */ }
    }
    return '';
  }
  // Categorías de la web → tipos de plato de la app
  const PISTAS = [['postre|dulce|tarta|bizcocho|galleta|dessert', 'Postres'], ['ensalada|salad', 'Ensaladas'], ['sopa|crema|caldo|gazpacho|soup', 'Sopas y cremas'], ['arroz|paella|risotto|rice', 'Arroces'], ['pasta|espagueti|macarron|lasana', 'Pasta'], ['legumbre|lenteja|garbanzo|alubia|potaje', 'Legumbres'],
    ['pescado|marisco|fish|seafood', 'Pescados'], ['carne|pollo|cerdo|ternera|cordero|meat|chicken', 'Carnes'], ['huevo|tortilla', 'Huevos'], ['verdura|hortaliza|vegetable', 'Verduras'], ['pan|masa|pizza|empanada|bread', 'Panes y masas'], ['salsa|sauce', 'Salsas'], ['bebida|coctel|batido|drink', 'Bebidas'], ['aperitivo|entrante|tapa|appetizer|starter', 'Entrantes']];
  function tipo(nombre, cats, tipos) {
    const ini = M.plano(nombre).split(/\s+/).slice(0, 2).join(' '); // «Tortilla de…», «Arroz con…»
    return pista(ini, tipos) || deCategoria(cats, tipos);
  }
  const pista = (t, tipos) => { const p = PISTAS.find(([re, n]) => new RegExp(`(^|[^a-z])(?:${re})s?([^a-z]|$)`).test(t) && tipos.includes(n)); return p ? p[1] : ''; };
  function deCategoria(textos, tipos) {
    const t = M.plano(textos.join(' , ')), igual = tipos.find((x) => new RegExp(`(^|[^a-z])${M.plano(x).replace(/[^a-z0-9 ]/g, '.')}([^a-z]|$)`).test(t));
    return igual || pista(t, tipos);
  }
  function leer(html, url, tipos) {
    const d = doc(html), r = deJson(d) || deMicro(d), meta = (p) => { const m = d.querySelector(`meta[property="${p}"],meta[name="${p}"]`); return m ? m.getAttribute('content') || '' : ''; };
    const nombre = ((r && limpio(r.name)) || limpio(meta('og:title')) || limpio(d.title)).replace(/^receta\s+(?:(?:f[aá]cil|casera|tradicional)\s+)?(?:de|del|para)\s+/i, '').replace(/^./, (c) => c.toUpperCase()), foto = (r && imagen(r.image, url)) || imagen(meta('og:image'), url);
    if (!r) return { ok: false, nombre: nombre.slice(0, 120), foto };
    const y = lista(r.recipeYield).map(limpio).map((s) => (s.match(/\d+/) || [])[0]).find(Boolean), com = Number(y);
    return {
      ok: true, nombre: nombre.replace(/\n/g, ' ').slice(0, 120), foto, comensales: com >= 1 && com <= 99 ? com : 0,
      tiempo: Math.min(9999, minutos(r.totalTime) || minutos(r.prepTime) + minutos(r.cookTime)),
      ingredientes: lista(r.recipeIngredient || r.ingredients).flatMap((x) => limpio(typeof x === 'object' && x ? x.name : x).split('\n')).map((s) => s.trim().replace(/^(\d+(?:[.,]\d+)?)\s*count\b\s*/i, '$1 ')).filter(Boolean).join('\n').slice(0, 8000),
      pasos: pasos(r.recipeInstructions).map((s) => s.slice(0, 3000)).slice(0, 60),
      tipo: tipo(nombre, [...lista(r.recipeCategory).map(limpio), nombre, ...lista(r.keywords).map(limpio)], tipos),
    };
  }
  return { leer };
})();
