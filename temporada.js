'use strict';
/* Sobremesa · productos de temporada. Doce cifras por producto, de enero a diciembre: 2 en temporada, 1 a medias, 0 fuera.
   Cataluña: calendario de Opcions (2023), zona de referencia el Bages, el que enlaza Canal Salut (Generalitat). El 1 es producto guardado en cámaras.
   España: calendarios de frutas y hortalizas del Ministerio de Agricultura. El 1 es «menor nivel de comercialización».
   Pescado: calendario del Ministerio a partir de FEDEPESCA (toda España). Datos orientativos. */
const Temporada = (() => {
  const T = '222222222222';
  // [nombre, grupo, Cataluña, España, otras formas de escribirlo]
  const LISTA = [
    ['Aguacate', 'fruta', '', '222210000122'], ['Albaricoque', 'fruta', '000222220000', '000122221000'], ['Breva', 'fruta', '', '000002200000'],
    ['Caqui', 'fruta', '', '100000001222'], ['Cereza', 'fruta', '000022200000', '000122210000'], ['Chirimoya', 'fruta', '', '100000001222'],
    ['Ciruela', 'fruta', '000222222000', '000012221000'], ['Frambuesa', 'fruta', '', '222200000222'], ['Fresa', 'fruta', '022222200000', '222220000000', 'fresón'],
    ['Granada', 'fruta', '', '000000001220'], ['Higo', 'fruta', '000002222220', '000001222100'], ['Kiwi', 'fruta', '111111000022', '222100001222'],
    ['Limón', 'fruta', '', '222221000122'], ['Mandarina', 'fruta', '221100002222', '222210001222'], ['Mango', 'fruta', '', '000000122220'],
    ['Manzana', 'fruta', '111111122221', '222100002222'], ['Melocotón', 'fruta', '000002222200', '000122222100'], ['Melón', 'fruta', '000002222200', '000012221000'],
    ['Membrillo', 'fruta', '', '000000122100'], ['Naranja', 'fruta', '222222110222', '222221000122'], ['Nectarina', 'fruta', '000002222000', '000122222100'],
    ['Níspero', 'fruta', '000222000000', '001221000000'], ['Paraguaya', 'fruta', '', '000012220000', 'paraguayo'], ['Pera', 'fruta', '111112222211', '222101222222'],
    ['Plátano', 'fruta', '', T], ['Pomelo', 'fruta', '', '222210000012'], ['Sandía', 'fruta', '000002220000', '000012221000'], ['Uva', 'fruta', '200000002222', '000000012222'],
    ['Acelga', 'verdura', '222220000222', '222221122222'], ['Ajo', 'verdura', '222211111222', T], ['Ajo tierno', 'verdura', '222220000022', '', 'ajete'],
    ['Alcachofa', 'verdura', '222220000022', '222221000112'], ['Apio', 'verdura', '222200000222', '222100000022'], ['Berenjena', 'verdura', '000022222200', T],
    ['Boniato', 'verdura', '000000002200', '', 'moniato', 'batata'], ['Brócoli', 'verdura', '200000000022', '222222001222', 'brécol'], ['Calabacín', 'verdura', '000022222200', T],
    ['Calabaza', 'verdura', '110000002211', '222111112222'], ['Cardo', 'verdura', '', '210000000112'], ['Cebolla', 'verdura', '111111222111', T],
    ['Chirivía', 'verdura', '222220000000', ''], ['Col', 'verdura', '222222000222', '222111112222', 'repollo'], ['Col de Bruselas', 'verdura', '220000000222', ''],
    ['Col lombarda', 'verdura', '', '221000000222', 'lombarda'], ['Coliflor', 'verdura', '220000000022', '222211002222'], ['Endibia', 'verdura', '222200000002', '100000002221', 'endivia'],
    ['Escarola', 'verdura', '200000000022', '222211000222'], ['Espárrago', 'verdura', '222222000000', '002222002000'], ['Espinaca', 'verdura', '222220000022', '222222001222'],
    ['Guisante', 'verdura', '002220000000', '111122100000'], ['Haba', 'verdura', '002220000000', '222221000010'], ['Judía verde', 'verdura', '000022222220', '000000122211'],
    ['Lechuga', 'verdura', T, T], ['Maíz', 'verdura', '000002222000', '', 'mazorca'], ['Nabo', 'verdura', '211000000222', '111111111222'],
    ['Patata', 'verdura', '111122112211', ''], ['Pepino', 'verdura', '000002222200', T], ['Perejil', 'verdura', T, ''], ['Pimiento', 'verdura', '000022222200', T],
    ['Puerro', 'verdura', '222000000222', T], ['Rábano', 'verdura', T, T], ['Remolacha', 'verdura', T, '000000122211'], ['Tomate', 'verdura', '000022222220', T], ['Zanahoria', 'verdura', T, T],
    ['Abadejo', 'pescado', '', '000022222000'], ['Almeja', 'pescado', '', '222000002222'], ['Breca', 'pescado', '', '222200000022'], ['Buey de mar', 'pescado', '', '222000002222'],
    ['Caballa', 'pescado', '', '022222222220', 'verdel'], ['Calamar', 'pescado', '', '200002222222'], ['Chopa', 'pescado', '', '000222222220'], ['Corvina', 'pescado', '', '220000222222'],
    ['Dentón', 'pescado', '', '200022222222'], ['Jurel', 'pescado', '', '022222222200', 'chicharro'], ['Lubina', 'pescado', '', '222000000222'], ['Mejillón', 'pescado', '', T],
    ['Merluza', 'pescado', '', '002222222200'], ['Palometa', 'pescado', '', '222222000222'], ['Pulpo', 'pescado', '', '200022222222'], ['Rodaballo', 'pescado', '', T],
    ['Sardina', 'pescado', '', '022222200000'], ['Sepia', 'pescado', '', '000022222220'], ['Trucha', 'pescado', '', T], ['Vieira', 'pescado', '', '220000000222'],
  ];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const PROD = LISTA.map(([n, grupo, cat, esp, ...otros]) => ({ n, grupo, cat, esp, claves: [n, ...otros].map((x) => M.palabras(x)) }));
  // Elaborados y conservas: no se miran
  const NO = /\b(frit[oa]s?|sec[oa]s?|en polvo|polvo|conservas?|congelad[oa]s?|triturad[oa]s?|concentrad[oa]s?|enlatad[oa]s?|en lata|de lata|de bote|en vinagre|vinagre|aceite|harina|almidon|caldo|salsa|mermelada|sirope|licor|vino|mosto|pasas?|piquillos?|choricer[oa]s?|molid[oa]s?|granulad[oa]s?|encurtid[oa]s?|ketchup|pasta de|crema de|sal de|ahumad[oa]s?|confitad[oa]s?|tiern[oa]s?|fumet|en aceite|al natural|semillas?|pipas)\b/;
  const ENVASE = new Set(['lata', 'bote', 'tarro', 'sobre']);

  function producto(i) { // ingrediente → producto del calendario, o null
    if (i.grupo || (i.u && ENVASE.has(i.u[0]))) return null;
    const txt = M.plano(i.n).split(/[(]/)[0], w = M.palabras(txt);
    let mejor = null;
    for (const p of PROD) for (const c of p.claves) {
      const pos = w.indexOf(c[0]);
      if (pos < 0 || !c.every((x) => w.includes(x))) continue;
      if (!mejor || c.length > mejor.l || (c.length === mejor.l && pos < mejor.pos)) mejor = { p, pos, l: c.length };
    }
    if (!mejor || (NO.test(txt) && mejor.p.n !== 'Ajo tierno')) return null;
    return mejor.p;
  }
  const meses = (p, zona) => p[zona] || p[zona === 'cat' ? 'esp' : 'cat'];
  const prestado = (p, zona) => !p[zona];
  const nivel = (p, mes, zona) => Number(meses(p, zona)[mes]);

  function deReceta(texto, mes, zona) {
    const vistos = new Map();
    for (const i of M.ingredientes(texto)) { const p = producto(i); if (p) vistos.set(p.n, p); }
    const l = [...vistos.values()].map((p) => ({ n: p.n, v: nivel(p, mes, zona) }));
    if (!l.length) return null;
    // mejores meses: los que tienen menos productos fuera y, a igualdad, más en plena temporada
    const nota = MESES.map((x, m) => { const v = [...vistos.values()].map((p) => nivel(p, m, zona)); return v.filter((y) => !y).length * -100 + v.filter((y) => y === 2).length; });
    const max = Math.max(...nota), mejores = nota.map((x, m) => (x === max ? m : -1)).filter((m) => m >= 0);
    return { lista: l, fuera: l.filter((x) => !x.v), encaja: l.every((x) => x.v), plena: l.filter((x) => x.v === 2).length, mejores, siempreFalla: max < -50 };
  }
  function rango(ms) { // [5,6,7] → «junio a agosto»; da la vuelta al año
    if (ms.length === 12) return 'todo el año';
    const s = new Set(ms), t = [];
    for (const m of ms) { if (s.has((m + 11) % 12)) continue; let f = m; while (s.has((f + 1) % 12)) f = (f + 1) % 12; t.push(m === f ? MESES[m] : (m + 1) % 12 === f ? `${MESES[m]} y ${MESES[f]}` : `${MESES[m]} a ${MESES[f]}`); }
    return t.join(', ');
  }
  const deMes = (mes, zona, grupo) => PROD.filter((p) => p.grupo === grupo && nivel(p, mes, zona)).sort((a, b) => nivel(b, mes, zona) - nivel(a, mes, zona) || a.n.localeCompare(b.n, 'es'));
  return { MESES, PROD, producto, meses, prestado, nivel, deReceta, rango, deMes };
})();
if (typeof module !== 'undefined') module.exports = Temporada;
