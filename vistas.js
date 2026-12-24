'use strict';
/* Sobremesa · lo que se pinta en cada pantalla (devuelven HTML; los textos siempre con M.esc) */
const V = (() => {
  const e = M.esc;
  const btn = (a, icono, texto, clase, x) => `<button class="btn ${clase || ''}" data-a="${a}"${x != null ? ` data-x="${e(x)}"` : ''}>${icono ? ico(icono) : ''}${texto ? `<span>${texto}</span>` : ''}</button>`;
  const mediaCorta = (d) => (M.media(d) ? `<span class="media">${ico('star-llena')}${M.mediaTxt(d)}</span>` : '');
  const fotoH = (id, mini, alt, en) => `<img data-foto="${e(id)}"${en ? ` data-enc="${en.join(' ')}"` : ''}${mini ? ' data-mini="1"' : ''} alt="${e(alt || '')}">`;
  const persona = (n) => { const a = DB.ajustes(); return a['p' + n] || `Persona ${n}`; };
  const chip = (a, x, texto, activo) => `<button class="chip${activo ? ' activo' : ''}" data-a="${a}" data-x="${e(x)}" aria-pressed="${!!activo}">${texto}</button>`;
  const vacio = (icono, t, p, extra) => `<div class="vacio">${ico(icono)}<h2>${t}</h2><p>${p}</p>${extra || ''}</div>`;
  const interruptor = (a, on, t, sub) => `<button class="fila-int" role="switch" aria-checked="${!!on}" data-a="${a}"><span><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span><i class="int"></i></button>`;
  const orden = (v, vino) => `<label class="orden"><span class="oculto">Ordenar</span><select data-orden="${vino ? 'vinos' : 'recetas'}">${[['nuevas', vino ? 'Últimos' : 'Últimas'], ['nota', vino ? 'Mejor puntuados' : 'Mejor puntuadas'], ['nombre', 'Nombre']].map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${t}</option>`).join('')}</select>${ico('caret-down')}</label>`;
  function ordenar(l, por) {
    const n = (a, b) => a.d.nombre.localeCompare(b.d.nombre, 'es');
    return l.sort(por === 'nombre' ? n : por === 'nota' ? (a, b) => M.media(b.d) - M.media(a.d) || n(a, b) : (a, b) => b.creado - a.creado);
  }

  /* ---------- recetas ---------- */
  const mesHoy = () => new Date().getMonth();
  const temporada = (r) => Temporada.deReceta(r.d.ingredientes, mesHoy(), DB.local.zona);
  const encaja = (r) => { const t = temporada(r); return !!t && t.encaja; };
  function filtrar(F) {
    return ordenar(DB.todos('receta').filter((r) => (!F.tipo || r.d.tipo === F.tipo) && F.ing.every((k) => M.tieneIngrediente(r, k)) && M.cumple(r.d.valores, F.val) && (!F.temp || encaja(r))
      && (!F.q || M.contiene([r.d.nombre, r.d.tipo, r.d.ingredientes, r.d.refs, ...(r.d.valores || [])], F.q))), F.orden);
  }
  function resultados(F) {
    const todas = DB.todos('receta'), l = filtrar(F);
    if (!todas.length) return vacio('cooking-pot', 'Aún no hay recetas', 'Pulsa + y pega los ingredientes de golpe, uno por línea.', Sync.lista() ? '' : btn('ir', 'users', 'Conectar los dos móviles', 'sec', 'ajustes'));
    if (!l.length) return vacio('magnifying-glass', 'Ninguna receta encaja', 'Prueba a quitar algún filtro.', btn('quitarFiltros', 'x', 'Quitar filtros', 'sec'));
    return `<div class="linea-orden"><span>${l.length} ${l.length === 1 ? 'receta' : 'recetas'}</span>${orden(F.orden)}</div><div class="rejilla">${l.map(tarjeta).join('')}</div>`;
  }
  const tarjeta = (r) => `<button class="receta" data-a="receta" data-x="${r.id}">
    <span class="rec-foto">${r.d.foto ? fotoH(r.d.foto, true, '', r.d.enc) : ico(M.iconoTipo(r.d.tipo))}</span>
    <span class="rec-txt"><b>${e(r.d.nombre)}</b><span class="rec-pie"><span>${e(r.d.tipo)}${r.d.tiempo ? ` · ${M.tiempo(r.d.tiempo)}` : ''}</span>${mediaCorta(r.d)}</span></span></button>`;
  function recetas(F) {
    const usados = new Set(DB.todos('receta').map((r) => r.d.tipo).filter(Boolean));
    const tipos = DB.ajustes().tipos.filter((t) => usados.has(t)).concat([...usados].filter((t) => !DB.ajustes().tipos.includes(t)));
    const cat = F.ing.length ? M.catalogo(DB.todos('receta')) : [];
    const borr = DB.borrador.leer();
    return `${borr ? `<div class="tarjeta novedad"><p>Tienes ${{ receta: 'una receta', vino: 'un vino', referencia: 'una referencia' }[borr.col]} a medias${borr.d.nombre ? `: <b>${e(borr.d.nombre)}</b>` : ''}.</p><div class="fila-btn">${btn('seguirBorrador', 'pencil-simple', 'Seguir', 'sec')}${btn('tirarBorrador', 'trash', 'Descartar', 'txt')}</div></div>` : ''}
    <div class="buscador">${ico('magnifying-glass')}<input id="q" type="search" placeholder="Buscar receta o ingrediente" value="${e(F.q)}" data-q="recetas" aria-label="Buscar" autocomplete="off" enterkeyhint="search"></div>
    ${DB.todos('receta').length ? `<div class="chips">${chip('deTemporada', '', `${ico('leaf')}De temporada`, F.temp)}${chip('elegirVal', '', `${ico('sliders-horizontal')}Valores${F.val.length ? ` (${F.val.length})` : ''}`, F.val.length)}${chip('elegirIng', '', `${ico('carrot')}Ingredientes${F.ing.length ? ` (${F.ing.length})` : ''}`, F.ing.length)}${tipos.length ? chip('tipo', '', 'Todo', !F.tipo) + tipos.map((t) => chip('tipo', t, e(t), F.tipo === t)).join('') : ''}</div>` : ''}
    ${F.ing.length ? `<div class="quitables"><span>Con:</span>${F.ing.map((k) => { const c = cat.find((x) => x.k === k); return `<button data-a="quitarIng" data-x="${e(k)}">${e(c ? c.n : k)}${ico('x')}</button>`; }).join('')}</div>` : ''}
    ${F.val.length ? `<div class="quitables">${F.val.map((v) => `<button data-a="quitarVal" data-x="${e(v)}">${e(v)}${ico('x')}</button>`).join('')}</div>` : ''}
    <div id="res">${resultados(F)}</div>`;
  }

  function refs(texto) {
    const l = M.referencias(texto); if (!l.length) return '';
    return `<section class="tarjeta" id="refs"><div class="tit"><h2>Referencias</h2></div><ul class="refs">${l.map((x) => (x.url
      ? `<li><a href="${e(x.url)}" target="_blank" rel="noopener noreferrer">${ico('link')}<span><b>${e(x.t)}</b>${x.web ? `<small>${e(x.web)}</small>` : ''}</span>${ico('arrow-square-out')}</a></li>`
      : `<li><div>${ico('book-open')}<span>${e(x.t)}</span></div></li>`)).join('')}</ul></section>`;
  }
  const edRefs = (d, ej) => `<label class="campo"><span>Referencias, una por línea</span><textarea data-c="refs" rows="3" maxlength="4000" placeholder="${ej}">${e(d.refs)}</textarea><small>Enlaces, libros, revistas, personas… Puedes poner un nombre delante del enlace.</small></label>`;

  function audios(r) {
    const l = Audios.de(r.id);
    return `<section class="tarjeta" id="audios"><div class="tit"><h2>Audios</h2></div>
      ${l.length ? `<ul class="audios">${l.map((a) => { const va = Audios.P.id === a.id; return `<li><button class="son-play${va ? ' va' : ''}" data-a="auTocar" data-x="${a.id}" data-aud="${a.id}" aria-label="Escuchar">${ico(va && !Audios.el.paused ? 'pause' : 'play')}</button><span class="au-t"><b>${e(a.d.nombre)}</b><small>${Audios.reloj(a.d.dur)} · ${e(persona(a.d.autor))} · ${M.fecha(a.creado)}</small></span><button class="b-ico" data-a="auMenu" data-x="${a.id}" aria-label="Opciones">${ico('dots-three-vertical')}</button></li>`; }).join('')}</ul>` : '<p class="nota-pie">Graba un truco o a alguien explicando la receta.</p>'}
      ${Sync.audiosEsperan() ? '<p class="error">Los audios se quedan en este móvil hasta que pongas en la hoja el Codigo.gs nuevo (versión 3).</p>' : ''}
      <div class="fila-btn">${btn('auGrabar', 'microphone', 'Grabar', 'sec')}${btn('auArchivo', 'file-audio', 'Añadir archivo', 'sec')}</div></section>`;
  }

  /* ---------- una receta ---------- */
  function listaIng(r, com) {
    const f = com / r.d.comensales;
    return M.ingredientes(r.d.ingredientes).map((i) => { if (i.grupo) return `<li class="grupo">${e(i.grupo)}</li>`; const x = M.escalar(i, f); return `<li><b>${e(x.cant)}</b><span>${e(x.n)}</span></li>`; }).join('');
  }
  const contador = (n, a, t) => `<div class="contador"><button data-a="${a}" data-x="-1" aria-label="Menos">${ico('minus')}</button><span><b>${n}</b> ${t}</span><button data-a="${a}" data-x="1" aria-label="Más">${ico('plus')}</button></div>`;
  function notas(r, yo) {
    const val = (n) => { const v = M.punt(r.d, n); return v ? `<b class="nota-v">${v}</b>` : '<small>Sin puntuar</small>'; };
    const fila = (n) => `<div class="nota-fila"><span>${e(persona(n))}${n === yo ? ' <small>(tú)</small>' : ''}</span>${val(n)}</div>${n === yo
      ? `<div class="diez" role="group" aria-label="Tu nota, del 1 al 10">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => `<button data-a="puntuar" data-x="${i}" aria-pressed="${M.punt(r.d, n) === i}">${i}</button>`).join('')}</div>` : ''}`;
    return `<section class="tarjeta" id="notas"><div class="tit"><h2>Puntuación</h2>${mediaCorta(r.d)}</div>${yo ? fila(yo) + fila(3 - yo) : fila(1) + fila(2) + `<button class="btn txt" data-a="ir" data-x="ajustes">Di quién eres para puntuar</button>`}</section>`;
  }
  function pasos(r) {
    const h = new Set(DB.local.hechos[r.id] || []), ps = r.d.pasos || [], hechos = ps.filter((p) => h.has(p.id)).length;
    const sig = ps.findIndex((p) => !h.has(p.id));
    return `<div class="tit"><h2>Preparación</h2>${hechos ? btn('ceroPasos', 'arrow-counter-clockwise', 'De cero', 'txt peque') : ''}</div>
      <div class="avance"><progress max="${ps.length}" value="${hechos}"></progress><span>${hechos} de ${ps.length}</span></div>
      <ol class="pasos">${ps.map((p, n) => { const ok = h.has(p.id); return `<li class="paso${ok ? ' hecho' : n === sig && hechos ? ' sig' : ''}">
        <button class="check" role="checkbox" aria-checked="${ok}" aria-label="Paso ${n + 1}" data-a="paso" data-x="${p.id}">${ok ? ico('check') : n + 1}</button>
        <div><p>${e(p.x)}</p>${p.f ? `<button class="foto-paso" data-a="verFoto" data-x="${p.f}" aria-label="Ampliar foto">${fotoH(p.f, false, `Foto del paso ${n + 1}`, p.e)}</button>` : ''}${p.m ? `<button class="tempo" data-a="tempo" data-x="${p.id}" data-tp="${r.id}|${p.id}">${ico('timer')}<span>${M.tiempo(p.m)}</span></button>` : ''}</div></li>`; }).join('')}</ol>`;
  }
  const pill = (v, g) => { const [n, ...x] = v.split(': '), d = g.find((y) => y.n === n), t = x.join(': '); return `<span class="pill">${/^picante/i.test(n) ? ico('pepper') : ''}${e(d && d.varias ? t : `${n}: ${t.toLowerCase()}`)}</span>`; };
  function pills(d) { const g = M.grupos(DB.ajustes().valores, d.valores); return (d.valores || []).length ? `<p class="pills">${g.flatMap((x) => x.ops.map((o) => `${x.n}: ${o}`)).filter((v) => d.valores.includes(v)).map((v) => pill(v, g)).join('')}</p>` : ''; }
  const nombreZona = () => (DB.local.zona === 'cat' ? 'Cataluña' : 'España');
  function deTemporada(r) {
    const t = temporada(r); if (!t) return '';
    const mes = Temporada.MESES[mesHoy()], sub = DB.local.zona === 'cat' ? 'de cámara' : 'poca oferta';
    return `<section class="tarjeta temporada" id="temporada"><div class="tit"><span class="cuadro">${ico('leaf')}</span><h2>${t.encaja ? `Encaja en ${mes}` : `${t.fuera.length === 1 ? '1 producto' : `${t.fuera.length} productos`} fuera de temporada`}</h2></div>
      <p class="prods">${t.lista.sort((a, b) => b.v - a.v).map((x) => `<span class="n${x.v}">${ico(x.v === 2 ? 'check' : x.v ? 'minus' : 'x')}${e(x.n)}${x.v === 1 ? ` <small>${sub}</small>` : ''}</span>`).join('')}</p>
      <p class="nota-pie">${t.mejores.length === 12 ? 'Vale para todo el año.' : `${t.siempreFalla ? 'Nunca coincide todo; lo más cerca' : t.mejores.length === 1 ? 'Mejor mes' : 'Mejores meses'}: ${Temporada.rango(t.mejores)}.`} Orientativo, ${nombreZona()}. <button class="enlace" data-a="ir" data-x="temporada">Ver calendario</button></p></section>`;
  }
  function calendario(mes) {
    const Z = DB.local.zona, act = mesHoy(), rec = DB.todos('receta');
    const usa = (p) => rec.filter((r) => M.ingredientes(r.d.ingredientes).some((i) => Temporada.producto(i) === p)).length;
    const fila = (p) => { const m = Temporada.meses(p, Z), n = usa(p); return `<li><button data-a="recetasCon" data-x="${e(p.n)}"${n ? '' : ' disabled'}><span class="cal-n"><b>${e(p.n)}${Temporada.prestado(p, Z) && p.grupo !== 'pescado' ? '*' : ''}</b>${Temporada.nivel(p, mes, Z) === 1 ? `<small>${Z === 'cat' && !Temporada.prestado(p, Z) ? 'de cámara' : 'poca oferta'}</small>` : ''}${n ? `<small class="con">${n} ${n === 1 ? 'receta' : 'recetas'}</small>` : ''}</span><span class="doce" role="img" aria-label="${e(Temporada.rango([...m].map((c, i) => (c === '2' ? i : -1)).filter((i) => i >= 0)) || 'sin plena temporada')}">${[...m].map((c, i) => `<i class="m${c}${i === mes ? ' sel' : ''}"></i>`).join('')}</span></button></li>`; };
    const otra = Z === 'cat' ? 'España' : 'Cataluña';
    return `<div class="chips envuelve zona">${[['cat', 'Cataluña'], ['esp', 'España']].map(([k, t]) => chip('zona', k, t, Z === k)).join('')}</div>
      <div class="chips" id="meses">${Temporada.MESES.map((t, i) => chip('mes', i, t.charAt(0).toUpperCase() + t.slice(1), i === mes)).join('')}</div>
      <p class="leyenda"><span><i class="m2"></i>Temporada</span><span><i class="m1"></i>${Z === 'cat' ? 'De cámara' : 'Poca oferta'}</span><span><i class="m0"></i>Fuera</span></p>
      ${[['fruta', 'Fruta'], ['verdura', 'Verdura'], ['pescado', 'Pescado y marisco']].map(([g, t]) => { const l = Temporada.deMes(mes, Z, g); return `<section class="bloque"><div class="tit"><h2>${t}</h2><small>de enero a diciembre</small></div>${l.length ? `<ul class="cal">${l.map(fila).join('')}</ul>` : '<p class="nada">Nada este mes.</p>'}</section>`; }).join('')}
      <div class="tarjeta largo"><p class="nota-pie"><b>Es orientativo:</b> las fechas cambian con la zona, el año y el calendario que se mire.${Z === 'esp' ? ' El de España mide lo que se vende, invernaderos incluidos: por eso tomate o calabacín salen todo el año.' : ' Zona de referencia: el Bages; en la costa se adelanta.'}</p>
      <p class="nota-pie">* No está en el de ${nombreZona()}: dato del de ${otra}.</p>
      <p class="nota-pie">Fuentes: calendario de <a href="https://opcions.org/wp-content/uploads/2023/01/CalendariDeTeporada_Opcions2023.pdf" target="_blank" rel="noopener noreferrer">Opcions</a>, enlazado por Canal Salut (Cataluña), y calendarios del <a href="https://www.mapa.gob.es/es/alimentacion/temas/fruta-verdura-temporada" target="_blank" rel="noopener noreferrer">Ministerio de Agricultura</a> (España; el pescado, a partir de FEDEPESCA).</p></div>`;
  }
  function comentarios(r) {
    const l = DB.todos('comentario').filter((c) => c.d.de === r.id).sort((a, b) => a.creado - b.creado);
    return `<div class="tit"><h2>Comentarios</h2></div>${l.map((c) => `<div class="coment"><div><b>${e(persona(c.d.autor))}</b> <small>${M.fecha(c.creado)}</small><p>${e(c.d.x)}</p></div><button class="b-ico" data-a="borrarComent" data-x="${c.id}" aria-label="Borrar comentario">${ico('trash')}</button></div>`).join('')}
      <div class="nuevo-coment"><textarea id="coment" rows="1" maxlength="2000" placeholder="La próxima vez, menos sal…" aria-label="Escribir un comentario"></textarea><button class="b-ico lleno" data-a="comentar" aria-label="Guardar comentario">${ico('paper-plane-tilt')}</button></div>`;
  }
  function receta(r, com, yo) {
    const d = r.d;
    return `${d.foto ? `<button class="portada" data-a="verFoto" data-x="${d.foto}" aria-label="Ampliar foto">${fotoH(d.foto, false, d.nombre, d.enc)}</button>` : ''}
    <div class="cabeza"><h1>${e(d.nombre)}</h1><p class="datos">${d.tipo ? `<span>${ico(M.iconoTipo(d.tipo))}${e(d.tipo)}</span>` : ''}${d.tiempo ? `<span>${ico('clock')}${M.tiempo(d.tiempo)}</span>` : ''}${mediaCorta(d)}</p>${pills(d)}</div>
    <section class="tarjeta"><div class="tit"><h2>Ingredientes</h2></div>${contador(com, 'comensales', com === 1 ? 'comensal' : 'comensales')}
      ${com !== d.comensales ? `<p class="nota-pie">La receta original es para ${d.comensales}. <button class="enlace" data-a="comOriginal">Volver</button></p>` : ''}
      <ul class="ings">${listaIng(r, com) || '<li><span>Sin ingredientes</span></li>'}</ul>
      <div class="fila-btn apila">${btn('ir', 'shopping-cart', 'Lista de la compra', 'pri', 'compra')}${btn('ir', 'share-network', 'Enviar receta', 'sec', 'enviar')}</div></section>
    ${deTemporada(r)}
    ${(d.pasos || []).length ? `<section class="bloque">${pasos(r)}</section>` : ''}
    ${refs(d.refs)}
    ${audios(r)}
    ${notas(r, yo)}
    <section class="bloque">${comentarios(r)}</section>`;
  }

  /* ---------- compartir ---------- */
  function compra(r, com, st) {
    const f = com / r.d.comensales, ing = M.ingredientes(r.d.ingredientes).filter((i) => !i.grupo), tengo = new Set(st.tengo);
    const fila = (i) => { const x = M.escalar(i, f), ok = tengo.has(i.clave); return `<li><button class="fila-compra${ok ? ' tengo' : ''}" role="switch" aria-checked="${ok}" data-a="tengo" data-x="${e(i.clave)}"><span class="caja">${ok ? ico('check') : ''}</span><span class="fc-n">${e(x.n)}</span><b>${e(x.cant)}</b><em>${ok ? 'Tengo' : 'Falta'}</em></button></li>`; };
    return `<p class="intro">Toca lo que ya tenéis en casa. Se enviará solo lo que falta.</p>
    ${contador(com, 'comensales', com === 1 ? 'comensal' : 'comensales')}
    <ul class="lista-compra">${ing.map(fila).join('')}${st.extras.map((x, n) => `<li class="extra"><span class="caja"></span><span class="fc-n">${e(x)}</span><button class="b-ico" data-a="quitarExtra" data-x="${n}" aria-label="Quitar">${ico('x')}</button></li>`).join('')}</ul>
    <div class="nuevo-coment"><input id="extra" maxlength="120" placeholder="Añadir algo más (pan, vino…)" aria-label="Añadir algo más"><button class="b-ico lleno" data-a="masExtra" aria-label="Añadir">${ico('plus')}</button></div>
    ${interruptor('conTengo', E.conTengo, 'Incluir también lo que tenemos')}
    ${mensaje(M.textoCompra(r, com, tengo, st.extras, E.conTengo))}`;
  }
  const mensaje = (t) => `<label class="campo"><span>Mensaje (puedes retocarlo)</span><textarea id="mensaje" class="msj" rows="10">${e(t)}</textarea></label>`;
  function enviar(r, com) {
    return `<p class="intro">Un resumen con ingredientes y pasos. Sin vuestros comentarios ni puntuaciones.</p>
    ${contador(com, 'comensales', com === 1 ? 'comensal' : 'comensales')}
    ${M.referencias(r.d.refs).length ? interruptor('conRefs', E.conRefs, 'Incluir las referencias') : ''}
    ${mensaje(M.textoReceta(r, com, E.conRefs))}`;
  }
  const pieEnviar = (foto) => `<div class="pie">${btn('copiar', 'copy', 'Copiar', 'sec')}${foto ? btn('conFoto', 'image', 'Con foto', 'sec') : ''}${btn('whatsapp', 'whatsapp-logo', 'WhatsApp', 'pri')}</div>`;

  /* ---------- vinos ---------- */
  function resVinos(F) {
    const todos = DB.todos('vino');
    const l = ordenar(todos.filter((r) => (!F.tipo || r.d.tipo === F.tipo) && (!F.q || M.contiene([r.d.nombre, r.d.bodega, r.d.tipo, r.d.do, r.d.anada, r.d.lugar, r.d.notas, r.d.refs], F.q))), F.orden);
    if (!todos.length) return vacio('wine', 'Aún no hay vinos', 'Haz una foto a la etiqueta del próximo que os guste y pulsa +.');
    if (!l.length) return vacio('magnifying-glass', 'Ningún vino encaja', 'Prueba a quitar algún filtro.', btn('quitarFiltros', 'x', 'Quitar filtros', 'sec'));
    return `<div class="linea-orden"><span>${l.length} ${l.length === 1 ? 'vino' : 'vinos'}</span>${orden(F.orden, true)}</div><div class="vinos">${l.map((r) => `<button class="vino" data-a="vino" data-x="${r.id}"><span class="vino-foto">${r.d.foto ? fotoH(r.d.foto, true, '', r.d.enc) : ico('wine')}</span><span class="vino-txt"><b>${e(r.d.nombre)}</b><small>${e([r.d.bodega, r.d.anada].filter(Boolean).join(' · '))}</small><small>${e([r.d.tipo, r.d.do].filter(Boolean).join(' · '))}</small><span class="vino-pie">${mediaCorta(r.d)}${r.d.precio != null ? `<span>${M.euros(r.d.precio)}</span>` : ''}</span></span></button>`).join('')}</div>`;
  }
  function vinos(F) {
    const usados = M.VINOS.filter((t) => DB.todos('vino').some((r) => r.d.tipo === t));
    return `<div class="buscador">${ico('magnifying-glass')}<input id="q" type="search" placeholder="Buscar vino, bodega o zona" value="${e(F.q)}" data-q="vinos" aria-label="Buscar" autocomplete="off"></div>
    ${usados.length ? `<div class="chips">${chip('tipo', '', 'Todos', !F.tipo)}${usados.map((t) => chip('tipo', t, t, F.tipo === t)).join('')}</div>` : ''}<div id="res">${resVinos(F)}</div>`;
  }
  function vino(r, yo) {
    const d = r.d, dato = (t, v) => (v ? `<div><dt>${t}</dt><dd>${e(v)}</dd></div>` : '');
    return `${d.foto ? `<button class="portada alta" data-a="verFoto" data-x="${d.foto}" aria-label="Ampliar foto">${fotoH(d.foto, false, d.nombre, d.enc)}</button>` : ''}
    <div class="cabeza"><h1>${e(d.nombre)}</h1><p class="datos">${d.tipo ? `<span>${ico('wine')}${e(d.tipo)}</span>` : ''}${mediaCorta(d)}</p></div>
    <section class="tarjeta"><dl>${dato('Bodega', d.bodega)}${dato('Denominación', d.do)}${dato('Añada', d.anada)}${dato('Precio', d.precio != null ? M.euros(d.precio) : '')}${dato('Dónde', d.lugar)}${dato('Apuntado', M.fecha(r.creado))}</dl></section>
    ${d.notas ? `<section class="tarjeta"><div class="tit"><h2>Notas</h2></div><p class="largo">${e(d.notas)}</p></section>` : ''}${refs(d.refs)}${notas(r, yo)}`;
  }

  /* ---------- referencias generales: recetas por probar, trucos, webs y libros ---------- */
  const uno = (k) => (k === 'Web' ? 'Web o canal' : k);
  const enlace = (r) => M.referencias(r.d.url).find((x) => x.url);
  const iconoRef = (t) => (M.REFS.find((x) => x[0] === t) || M.REFS[0])[2];
  function resRefs(F) {
    const todas = DB.todos('referencia');
    const l = todas.filter((r) => (!F.tipo || r.d.tipo === F.tipo) && (!F.q || M.contiene([r.d.nombre, r.d.tipo, r.d.url, r.d.notas], F.q)))
      .sort(F.orden === 'nombre' ? (a, b) => a.d.nombre.localeCompare(b.d.nombre, 'es') : (a, b) => b.creado - a.creado);
    const enRec = F.tipo ? [] : [...DB.todos('receta'), ...DB.todos('vino')].sort((a, b) => a.d.nombre.localeCompare(b.d.nombre, 'es'))
      .flatMap((r) => M.referencias(r.d.refs).filter((x) => !F.q || M.contiene([x.t, x.url || '', r.d.nombre], F.q)).map((x) => ({ x, r })));
    const q = F.q.trim(), fuera = q ? `<section class="tarjeta fuera"><div class="tit"><h2>Buscar «${e(q)}» en Internet</h2></div><div class="fila-btn">${[['google-logo', 'Google', 'https://www.google.com/search?q='], ['youtube-logo', 'YouTube', 'https://www.youtube.com/results?search_query=']].map(([i, t, u]) => `<a class="btn sec" href="${u}${encodeURIComponent(`${q} ${F.tipo === 'Truco' ? 'truco de cocina' : 'receta'}`)}" target="_blank" rel="noopener noreferrer">${ico(i)}<span>${t}</span></a>`).join('')}</div></section>` : '';
    if (!todas.length && !enRec.length && !q) return vacio('bookmark-simple', 'Aún no hay referencias', 'Guarda aquí recetas que queráis probar, trucos, webs y libros de cocina.');
    return `${l.length ? `<div class="linea-orden"><span>${l.length} ${l.length === 1 ? 'referencia' : 'referencias'}</span><label class="orden"><span class="oculto">Ordenar</span><select data-orden="referencias"><option value="nuevas">Últimas</option><option value="nombre"${F.orden === 'nombre' ? ' selected' : ''}>Nombre</option></select>${ico('caret-down')}</label></div>
      <div class="lista-refs">${l.map((r) => { const x = enlace(r); return `<div class="ref"><button data-a="referencia" data-x="${r.id}"><span class="cuadro">${ico(iconoRef(r.d.tipo))}</span><span class="ref-txt"><b>${e(r.d.nombre)}</b>${x ? `<small>${e(x.web || x.t)}</small>` : ''}${r.d.notas ? `<small class="una">${e(r.d.notas)}</small>` : ''}</span></button>${x ? `<a class="b-ico" href="${e(x.url)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir enlace">${ico('arrow-square-out')}</a>` : ''}</div>`; }).join('')}</div>` : `<p class="nada">${q || F.tipo ? 'No hay ninguna guardada así.' : 'Todavía no habéis guardado ninguna suelta.'}</p>`}
      ${enRec.length ? `<section class="bloque"><div class="tit"><h2>En vuestras recetas y vinos</h2></div><div class="lista-refs">${enRec.map(({ x, r }) => `<div class="ref"><button data-a="${r.col}" data-x="${r.id}"><span class="cuadro">${ico(x.url ? 'link' : 'book-open')}</span><span class="ref-txt"><b>${e(x.t)}</b><small>${e(r.d.nombre)}</small></span></button>${x.url ? `<a class="b-ico" href="${e(x.url)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir enlace">${ico('arrow-square-out')}</a>` : ''}</div>`).join('')}</div></section>` : ''}${fuera}`;
  }
  const referencias = (F) => `<div class="buscador">${ico('magnifying-glass')}<input id="q" type="search" placeholder="Buscar recetas, trucos, libros…" value="${e(F.q)}" data-q="referencias" aria-label="Buscar" autocomplete="off" enterkeyhint="search"></div>
    <button class="ir-cal" data-a="ir" data-x="temporada"><span class="cuadro">${ico('calendar-dots')}</span><span><b>De temporada en ${Temporada.MESES[mesHoy()]}</b><small class="una">${e(['fruta', 'verdura'].flatMap((g) => Temporada.deMes(mesHoy(), DB.local.zona, g).filter((p) => Temporada.nivel(p, mesHoy(), DB.local.zona) === 2 && Temporada.meses(p, DB.local.zona) !== '222222222222').slice(0, 5)).map((p) => p.n).join(', '))}…</small></span>${ico('caret-right')}</button>
    <div class="chips">${chip('tipo', '', 'Todo', !F.tipo)}${M.REFS.map(([k, t]) => chip('tipo', k, t, F.tipo === k)).join('')}</div><div id="res">${resRefs(F)}</div>`;
  function referencia(r) {
    const d = r.d, x = enlace(r);
    return `<div class="cabeza"><h1>${e(d.nombre)}</h1><p class="datos"><span>${ico(iconoRef(d.tipo))}${uno(d.tipo)}</span><span>${M.fecha(r.creado)}</span></p></div>
    ${d.foto ? `<button class="portada" data-a="verFoto" data-x="${d.foto}" aria-label="Ampliar foto">${fotoH(d.foto, false, d.nombre, d.enc)}</button>` : ''}
    ${d.notas ? `<section class="tarjeta sep"><div class="tit"><h2>Notas</h2></div><p class="largo">${e(d.notas)}</p></section>` : ''}
    <div class="fila-btn apila">${x ? `<a class="btn pri" href="${e(x.url)}" target="_blank" rel="noopener noreferrer">${ico('arrow-square-out')}<span>Abrir ${e(x.web || x.t)}</span></a>` : ''}${d.tipo === 'Receta' ? btn('aReceta', 'cooking-pot', 'Crear receta a partir de esta', 'sec') : ''}</div><div class="sep">${audios(r)}</div>`;
  }

  /* ---------- editores ---------- */
  const campo = (t, k, v, extra) => `<label class="campo"><span>${t}</span><input data-c="${k}" value="${e(v)}" ${extra || ''}></label>`;
  const sel = (t, k, v, ops) => `<label class="campo"><span>${t}</span><span class="sel"><select data-c="${k}"><option value="">Elegir</option>${(v && !ops.includes(v) ? [v, ...ops] : ops).map((o) => `<option${o === v ? ' selected' : ''}>${e(o)}</option>`).join('')}</select>${ico('caret-down')}</span></label>`;
  const ponFoto = (id, x, t, en, col) => `<div class="pon-foto">${id ? `<button class="pf-img ${col === 'vino' ? 'cuadrada' : ''}" data-a="ajustar" data-x="${x}" aria-label="Mover y ampliar la foto">${fotoH(id, false, '', en)}<span class="pf-aj">${ico('arrows-out-cardinal')}Ajustar</span></button>` : `<span class="pf-vacia">${ico('image')}<span>${t}</span></span>`}<div class="fila-btn">${btn('camara', 'camera', 'Cámara', 'sec', x)}${btn('galeria', 'image', 'Galería', 'sec', x)}${btn('pegar', 'clipboard-text', 'Pegar', 'sec', x)}${id ? `<button class="b-ico" data-a="quitarFoto" data-x="${x}" aria-label="Quitar foto">${ico('trash')}</button>` : ''}</div></div>`;
  const vistaIng = (d) => { const l = M.ingredientes(d.ingredientes); return l.length ? `<ul class="ings">${listaIng({ d }, d.comensales)}</ul>` : ''; };
  const edPasos = (d) => d.pasos.map((p, n) => `<div class="ed-paso"><div class="ep-cab"><b>Paso ${n + 1}</b>${n ? `<button class="b-ico" data-a="subirPaso" data-x="${n}" aria-label="Subir paso">${ico('caret-up')}</button>` : ''}${p.f ? '' : `<button class="b-ico" data-a="camara" data-x="${n}" aria-label="Hacer foto">${ico('camera')}</button><button class="b-ico" data-a="galeria" data-x="${n}" aria-label="Elegir foto">${ico('image')}</button><button class="b-ico" data-a="pegar" data-x="${n}" aria-label="Pegar foto">${ico('clipboard-text')}</button>`}<button class="b-ico" data-a="quitarPaso" data-x="${n}" aria-label="Quitar paso">${ico('trash')}</button></div>
      <textarea data-paso="${n}" rows="2" maxlength="3000" placeholder="${n ? 'Qué se hace después' : 'Escribe el paso o pega todos, uno por línea'}">${e(p.x)}</textarea>${p.f ? `<div class="ep-foto"><span class="ep-img">${fotoH(p.f, true, '', p.e)}</span><button class="btn txt" data-a="ajustar" data-x="${n}">${ico('arrows-out-cardinal')}<span>Ajustar</span></button><button class="btn txt" data-a="quitarFoto" data-x="${n}">${ico('trash')}<span>Quitar</span></button></div>` : ''}<label class="ep-min">${ico('timer')}<span>Temporizador</span><input data-min="${n}" inputmode="numeric" maxlength="4" value="${p.m || ''}" placeholder="–"><span>min</span></label></div>`).join('');
  const edVal = (d) => M.grupos(DB.ajustes().valores, d.valores).map((g) => `<div class="campo"><span>${e(g.n)}</span><div class="chips envuelve">${g.ops.map((o) => chip('edVal', `${g.n}: ${o}`, e(o), d.valores.includes(`${g.n}: ${o}`))).join('')}</div></div>`).join('');
  function edReceta(d, nueva) {
    return `<div class="form">${nueva ? `<div class="tarjeta traer"><label class="campo"><span>${ico('globe')}Traerla de una web</span><input id="url-rec" type="url" inputmode="url" placeholder="https://…" autocomplete="off"></label><button class="btn sec" data-a="traer">${ico('download-simple')}<span>Traer</span></button></div>` : ''}${campo('Nombre', 'nombre', d.nombre, 'maxlength="120" placeholder="Tortilla de patatas" autocomplete="off"')}
    <div id="ed-foto">${ponFoto(d.foto, 'general', 'Foto del plato', d.enc, 'receta')}</div>
    <div class="dos">${sel('Tipo de plato', 'tipo', d.tipo, DB.ajustes().tipos)}${campo('Tiempo (min)', 'tiempo', d.tiempo || '', 'inputmode="numeric" maxlength="4"')}</div>
    <details class="tarjeta edval"${d.valores.length ? ' open' : ''}><summary>${ico('sliders-horizontal')}<span>Valores <small>opcional</small></span>${ico('caret-down')}</summary><div id="ed-val">${edVal(d)}</div></details>
    <div class="campo"><span>Cantidades para</span><div id="ed-com">${contador(d.comensales, 'edCom', d.comensales === 1 ? 'comensal' : 'comensales')}</div></div>
    <label class="campo"><span>Ingredientes, uno por línea</span><textarea data-c="ingredientes" rows="6" maxlength="8000" placeholder="600 g de patatas&#10;6 huevos&#10;1/2 cebolla&#10;Sal al gusto">${e(d.ingredientes)}</textarea><small>Una línea acabada en dos puntos hace de título: «Para la salsa:»</small></label>
    <div class="tarjeta previa"><h3>Así lo entiende la app</h3><div id="previa">${vistaIng(d) || '<p class="nota-pie">Cantidad, unidad e ingrediente saldrán separados aquí.</p>'}</div></div>
    <div class="campo"><span>Pasos</span><div id="ed-pasos">${edPasos(d)}</div>${btn('masPaso', 'plus', 'Añadir paso', 'sec')}</div>
    ${edRefs(d, 'Vídeo: https://…&#10;Libro de cocina de la abuela, pág. 45')}
    ${nueva ? '' : btn('borrar', 'trash', 'Borrar receta', 'txt')}</div>`;
  }
  function edVino(d, nuevo) {
    return `<div class="form"><div id="ed-foto">${ponFoto(d.foto, 'general', 'Foto de la botella', d.enc, 'vino')}</div>
    ${campo('Nombre', 'nombre', d.nombre, 'maxlength="120" autocomplete="off"')}
    <div class="campo"><span>Tipo</span><div class="chips envuelve" id="ed-tipo">${chipsVino(d)}</div></div>
    <div class="dos">${campo('Bodega', 'bodega', d.bodega, 'maxlength="120"')}${campo('Añada', 'anada', d.anada, 'maxlength="10" inputmode="numeric"')}</div>
    <div class="dos">${campo('Denominación', 'do', d.do, 'maxlength="80" placeholder="Rioja"')}${campo('Precio (€)', 'precio', d.precio != null ? String(d.precio).replace('.', ',') : '', 'inputmode="decimal" maxlength="9"')}</div>
    ${campo('Dónde lo probasteis o comprasteis', 'lugar', d.lugar, 'maxlength="120"')}
    <label class="campo"><span>Notas</span><textarea data-c="notas" rows="3" maxlength="3000" placeholder="A qué sabía, con qué lo tomasteis…">${e(d.notas)}</textarea></label>
    ${edRefs(d, 'Web de la bodega: https://…&#10;Nos lo recomendó Ana')}
    ${nuevo ? '' : btn('borrar', 'trash', 'Borrar vino', 'txt')}</div>`;
  }
  function edRef(d, nueva) {
    return `<div class="form">${campo('Nombre', 'nombre', d.nombre, 'maxlength="160" placeholder="Cómo pelar ajos rápido" autocomplete="off"')}
    <div class="campo"><span>Qué es</span><div class="chips envuelve" id="ed-tipo">${chipsRef(d)}</div></div>
    ${campo('Enlace (si lo tiene)', 'url', d.url, 'maxlength="1000" inputmode="url" placeholder="https://…" autocomplete="off"')}
    <label class="campo"><span>Notas</span><textarea data-c="notas" rows="4" maxlength="3000" placeholder="El truco, la página del libro, quién os lo contó…">${e(d.notas)}</textarea></label>
    <div id="ed-foto">${ponFoto(d.foto, 'general', 'Foto (la página de un libro, por ejemplo)', d.enc, 'referencia')}</div>
    ${nueva ? '' : btn('borrar', 'trash', 'Borrar referencia', 'txt')}</div>`;
  }
  const chipsRef = (d) => M.REFS.map(([k, t, i]) => chip('edTipoRef', k, `${ico(i)}${uno(k)}`, d.tipo === k)).join('');
  const chipsVino = (d) => M.VINOS.map((t) => chip('edTipoVino', t, t, d.tipo === t)).join('');

  /* ---------- ajustes ---------- */
  function ajustes() {
    const a = DB.ajustes(), L = DB.local;
    const grupo = (icono, t, c) => `<section class="tarjeta"><div class="tit"><span class="cuadro">${ico(icono)}</span><h2>${t}</h2></div>${c}</section>`;
    return grupo('users', 'Nosotros', `<div class="dos">${[1, 2].map((n) => `<label class="campo"><span>Persona ${n}</span><input data-aj="p${n}" maxlength="30" value="${e(a['p' + n])}" placeholder="Nombre" autocomplete="off"></label>`).join('')}</div>
        <div class="campo"><span>En este móvil soy</span><div class="chips envuelve" id="aj-quien">${quien()}</div></div>`)
      + grupo('device-mobile', 'Compartir entre los dos móviles', `<p class="nota-pie">${Sync.lista() ? (L.ultimo ? `Última vez: ${M.fecha(L.ultimo)}, ${new Date(L.ultimo).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}` : 'Todavía no se ha sincronizado') : 'Hace falta una hoja de Google con su script. En la ayuda están los pasos.'}</p>
        <label class="campo"><span>URL del script</span><input data-l="url" type="url" value="${e(L.url)}" placeholder="https://script.google.com/…/exec" autocomplete="off"></label>
        <label class="campo"><span>Clave</span><input data-l="clave" type="password" value="${e(L.clave)}" autocomplete="off"></label>
        <p id="aj-error" class="error"${Sync.error ? '' : ' hidden'}>${e(Sync.error)}</p>
        ${btn('sincronizar', 'arrows-clockwise', 'Probar y sincronizar', 'sec ancho')}`)
      + grupo('sun', 'Aspecto y cocina', `<div class="campo"><span>Tema</span><div class="chips envuelve">${[['auto', 'Automático'], ['claro', 'Claro'], ['oscuro', 'Oscuro']].map(([k, t]) => chip('tema', k, t, L.tema === k)).join('')}</div></div>${interruptor('despierta', L.despierta, 'Pantalla encendida', 'Mientras hay una receta abierta')}`)
      + grupo('tag', 'Tipos de plato', `<label class="campo"><span>Uno por línea</span><textarea data-aj="tipos" rows="5">${e(a.tipos.join('\n'))}</textarea></label>`)
      + grupo('sliders-horizontal', 'Valores de las recetas', `<label class="campo"><span>Un grupo por línea, con sus opciones</span><textarea data-aj="valores" rows="4">${e(a.valores.join('\n'))}</textarea><small>Con «(varias)» se puede marcar más de una. Si quitas una opción, las recetas que la tengan la conservan.</small></label>`)
      + grupo('leaf', 'Productos de temporada', `<div class="campo"><span>Calendario</span><div class="chips envuelve">${[['cat', 'Cataluña'], ['esp', 'España']].map(([k, t]) => chip('zona', k, t, L.zona === k)).join('')}</div></div>${btn('ir', 'calendar-dots', 'Ver calendario', 'sec ancho', 'temporada')}`)
      + grupo('note', 'Datos', `<p class="nota-pie">${DB.todos('receta').length} recetas, ${DB.todos('vino').length} vinos y ${DB.todos('referencia').length} referencias en este móvil.</p><div class="fila-btn">${btn('exportar', 'export', 'Guardar copia', 'sec')}${btn('importar', 'download-simple', 'Abrir copia', 'sec')}</div>${btn('borrarTodo', 'trash', 'Borrar los datos de este móvil', 'txt')}`)
      + `<div class="fila-btn">${btn('ir', 'question', 'Ayuda', 'sec', 'ayuda')}</div><p class="version">Sobremesa ${E.version}</p>`;
  }
  const quien = () => [1, 2].map((n) => chip('soy', n, e(persona(n)), DB.local.quien === n)).join('');

  const ayuda = () => `<div class="tarjeta largo"><h2>Recetas</h2>
    <p>Pulsa <b>+</b>. Solo hace falta el nombre. Los <b>ingredientes</b> van uno por línea, escritos o pegados: «200 g de harina», «1/2 cebolla», «2-3 dientes de ajo», «sal al gusto». Los pasos se pueden pegar todos juntos en el primero.</p>
    <p>En <b>Referencias</b> apunta de dónde sale: un enlace, un libro, una persona. Los enlaces se abren al tocarlos.</p></div>
    <div class="tarjeta largo"><h2>Referencias</h2><p>Recetas que queréis probar, trucos, webs y libros. El buscador mira también las referencias de cada receta y, si no está, puedes seguir en Google o YouTube. En Android, con la app instalada, usa <b>Compartir → Sobremesa</b> en cualquier web para guardarla.</p>
    <p>Al cambiar los <b>comensales</b>, se recalculan las cantidades. Los tiempos de cocción no cambian: vigílalos si haces mucho más o mucho menos.</p>
    <p>Marca cada <b>paso</b> al terminarlo. Las marcas y la lista de la compra son de cada móvil; recetas, vinos, notas y comentarios son de los dos.</p></div>
    <div class="tarjeta largo"><h2>Traer una receta de una web</h2><p>En una receta nueva, pega el enlace y pulsa <b>Traer</b>. Se rellenan nombre, foto, comensales, tiempo, ingredientes y pasos: <b>revísalos antes de guardar</b>. Hace falta estar conectado con la hoja y tener la versión 2 de <code>Codigo.gs</code>.</p><p>No funciona con todas: algunas webs no publican la receta de forma que se pueda leer, son de pago o lo bloquean. Tampoco con vídeos de Instagram, TikTok o YouTube.</p></div>
    <div class="tarjeta largo"><h2>Fotos y temporizadores</h2><p>Al poner una foto, <b>muévela con el dedo y amplíala con dos</b>. No se recorta: con «Ajustar» puedes cambiarla cuando quieras y, al tocarla en la receta, se ve entera.</p><p><b>Pegar</b>: copia una imagen en cualquier web (mantenla pulsada → Copiar imagen) y pégala. También vale el enlace de la imagen, si la web lo permite.</p><p>Pon minutos a un <b>paso</b> y tócalo al cocinar. Puede haber varios a la vez y se ven en toda la app. Mientras corre alguno, la pantalla no se apaga. Si la apagas o cambias de app, el tiempo sigue, pero la alarma puede no sonar hasta que vuelvas: para algo que no pueda fallar, usa el reloj del móvil. Suena con el volumen de multimedia.</p></div>
    <div class="tarjeta largo"><h2>Valores y temporada</h2><p>Los <b>valores</b> (momento, picante, dieta…) son opcionales y sirven para filtrar. Se cambian en Ajustes.</p><p>La <b>temporada</b> mira solo fruta, verdura y pescado frescos; conservas y congelados no cuentan. Es orientativa.</p></div>
    <div class="tarjeta largo"><h2>Audios</h2><p>En cada receta y en cada referencia guardada puedes <b>grabar</b> hasta 15 minutos o <b>añadir un archivo</b>, como una nota de voz de WhatsApp que hayas guardado en el móvil. Se comparten entre los dos móviles y se oyen sin conexión.</p><p>Al grabar, no apagues la pantalla ni cambies de app: la grabación puede cortarse. Lo grabado hasta ese momento se conserva.</p></div>
    <div class="tarjeta largo"><h2>Compartir por WhatsApp</h2><p><b>Lista de la compra</b>: toca lo que ya tenéis y envía lo que falta. <b>Enviar receta</b>: un resumen para amigos. En los dos puedes retocar el mensaje antes de enviarlo.</p></div>
    <div class="tarjeta largo"><h2>Conectar los dos móviles</h2><ol>
    <li>En el ordenador, con vuestra cuenta de Google compartida, crea una <b>hoja nueva</b> llamada «Sobremesa».</li>
    <li><b>Extensiones → Apps Script</b>. Borra lo que haya y pega <code>Codigo.gs</code>.</li>
    <li>En <code>CLAVE</code> escribe una frase inventada de 20 caracteres o más, distinta de la de otras apps. Guarda.</li>
    <li>Elige la función <code>preparar</code>, pulsa <b>Ejecutar</b> y acepta los permisos.</li>
    <li><b>Implementar → Nueva implementación → Aplicación web</b>. Ejecutar como: <b>Yo</b>. Acceso: <b>Cualquier usuario</b>.</li>
    <li>Copia la URL que acaba en <code>/exec</code> y ponla en Ajustes, con la clave, en los dos móviles.</li>
    <li>En cada móvil, elige quién eres.</li></ol>
    <p>Los cambios salen a los pocos segundos y llegan al otro móvil al abrir la app o cada 2 minutos. Sin internet, se guardan y se envían después. La hoja es para mirar: lo que escribas en ella no llega a la app.</p></div>
    <div class="tarjeta largo"><h2>Instalarla</h2><p><b>Android</b>: en Chrome, ⋮ → Instalar aplicación. <b>iPhone</b>: en Safari, Compartir → Añadir a pantalla de inicio.</p></div>`;

  return { calendario, edVal, temporada, encaja, recetas, resultados, receta, compra, enviar, pieEnviar, referencias, resRefs, referencia, edRef, chipsRef, vinos, resVinos, vino, edReceta, edVino, edPasos, vistaIng, ponFoto, contador, chipsVino, ajustes, quien, ayuda, notas, btn, chip, persona };
})();
