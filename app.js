'use strict';
// Woody Library · Spider-Man
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const LOTE = 360;
let CAT, MARCA = {tengo: {}}, USA_POR = {}, SERIE = {}, ESP = {}, PROPIO_POR_USA = {}, COLEC = {};
const st = {vista: 'usa', formato: 'usa', grupo: 'principal', estado: 'todos', serie: 'linea', vol: 'v1', colec: '', editorial: '', q: '', orden: 'fecha', sentido: 'asc', nivel: '', dorden: 'dif', limite: LOTE};
try { Object.assign(st, JSON.parse(localStorage.getItem('woodySpider') || '{}'), {q: '', limite: LOTE}); } catch (e) {}
const recordar = () => { try { localStorage.setItem('woodySpider', JSON.stringify({vista: st.vista, formato: st.formato, grupo: st.grupo, estado: st.estado, serie: st.serie, vol: st.vol, colec: st.colec, editorial: st.editorial, orden: st.orden, sentido: st.sentido, nivel: st.nivel, dorden: st.dorden})); } catch (e) {} };

const tengo = c => !!MARCA.tengo[c];
// precios de segunda mano de lo que te falta (Wallapop, todocoleccion, Vinted, Milanuncios), del día de la búsqueda
let PRECIO = {};
const precioDe = c => (PRECIO.items || {})[c];
const eur = p => (Math.round(p * 100) / 100).toLocaleString('es-ES', {minimumFractionDigits: p % 1 ? 2 : 0, maximumFractionDigits: 2}) + ' €';
// dificultad de encontrarlo de segunda mano, según la búsqueda de precios (de más difícil a más fácil).
// «Caro» es caro para su editorial: el más barato cuesta el doble de lo normal en ella, y al menos 10 €.
const NIVELES = [['nada', 'No aparece en ningún sitio'], ['lote', 'Solo dentro de lotes'], ['uno', 'Un solo anuncio'], ['caro', 'Caro para su editorial'], ['facil', 'Fácil de encontrar']];
let MEDIANA = {};
function calcMedianas() {
  const por = {}, todos = [];
  for (const [c, x] of Object.entries(PRECIO.items || {})) if (x.s && x.s.length && ESP[c]) { (por[ESP[c].ed] = por[ESP[c].ed] || []).push(x.s[0].p); todos.push(x.s[0].p); }
  const med = l => l.sort((a, b) => a - b)[l.length >> 1] || 0;
  const general = med(todos); MEDIANA = {};
  for (const [ed, l] of Object.entries(por)) MEDIANA[ed] = l.length >= 5 ? med(l) : general;
}
const caro = c => { const x = precioDe(c); return !!(x && x.s && x.s.length && ESP[c]) && x.s[0].p >= Math.max(10, 2 * (MEDIANA[ESP[c].ed] || 0)); };
function nivel(c) {
  const x = precioDe(c); if (!x || tengo(c)) return '';
  if (!(x.s && x.s.length)) return x.l && x.l.length ? 'lote' : 'nada';
  return x.s.length === 1 ? 'uno' : caro(c) ? 'caro' : 'facil';
}
const precioMin = c => { const x = precioDe(c) || {}; return x.s && x.s.length ? x.s[0].p : x.l && x.l.length ? x.l[0].p : null; };
function tagPrecio(c) {
  const x = precioDe(c); if (!x || tengo(c)) return '';
  const n = nivel(c), k = caro(c) ? ' n-caro' : ' n-' + n;
  if (x.s && x.s.length) return `<span class="tag pr${k}" title="El más barato suelto (${esc(PRECIO.fecha || '')})${n === 'uno' ? ' · solo hay un anuncio' : ''}${caro(c) ? ' · caro para su editorial' : ''}">${n === 'uno' ? '1 anuncio · ' : 'desde '}${eur(x.s[0].p)}</span>`;
  if (x.l && x.l.length) return `<span class="tag pr n-lote" title="Solo aparece dentro de un lote">en lote</span>`;
  return '<span class="tag nada" title="No aparece en Wallapop, todocoleccion, Vinted ni Milanuncios">no está en ningún sitio</span>';
}
function bloquePrecio(e) {
  const x = precioDe(e.c); let h = '';
  const ser = (PRECIO.series || {})[e.colec];
  if (x && !tengo(e.c)) {
    const fila = a => `<li><b>${eur(a.p)}</b> · ${esc(a.w)} · <a href="${esc(a.u)}" target="_blank" rel="noopener">${esc(a.t)}</a>${a.d ? ' <small class="duda">(el anuncio no dice el volumen: compruébalo)</small>' : ''}</li>`;
    h += `<h3 class="md-rel-title">A la venta <small>(búsqueda del ${esc(PRECIO.fecha || '')}, sin gastos de envío)</small></h3>`;
    if (x.s && x.s.length) h += `<ul class="precios">${x.s.map(fila).join('')}</ul>`;
    else if (!(x.l && x.l.length)) h += '<p class="aviso nada">No está en ningún sitio: no aparece en Wallapop, todocoleccion, Vinted ni Milanuncios.</p>';
    if (x.l && x.l.length) h += `<p class="fine">${x.s && x.s.length ? 'También' : 'Solo'} sale dentro de ${x.l.length === 1 ? 'un lote' : 'estos lotes'}:</p><ul class="precios">${x.l.map(fila).join('')}</ul>`;
  }
  if (ser) h += `<p class="aviso">Colección completa a la venta por <b>${eur(ser.p)}</b> en ${esc(ser.w)}: <a href="${esc(ser.u)}" target="_blank" rel="noopener">${esc(ser.t)}</a>${ser.nota ? ' · ' + esc(ser.nota) : ''}</p>`;
  return h;
}
// en qué paquete (caja) guardas cada cómic
const paquete = c => (MARCA.paquete || {})[c] || '';
const tagPaquete = c => paquete(c) ? `<span class="tag p" title="Lo guardas en el paquete ${esc(paquete(c))}">📦 ${esc(paquete(c))}</span>` : '';
// del compendio: números USA que tienes en alguna edición española, y notas «a revisar»
const historia = k => !!(MARCA.historia || {})[k];
const notaRevisar = k => (MARCA.revisar || {})[k] || '';
// números USA que vienen dentro de algún cómic español tuyo (aunque no sea su primera edición)
let EN_TOMO = new Map();
function recalcTomos() {
  EN_TOMO = new Map();
  for (const e of Object.values(ESP)) if (tengo(e.c)) for (const k of e.todo || e.usa) if (!EN_TOMO.has(k)) EN_TOMO.set(k, e.c);
}
const enTomo = k => EN_TOMO.has(k) || historia(k);
const cubiertoU = u => tengo(u.esp) || enTomo(u.k);
// dónde lo tienes: el nombre del tomo tuyo que lo trae, o «compendio» si solo consta allí
const dondeLoTienes = k => EN_TOMO.has(k) ? ESP[EN_TOMO.get(k)].n : '';
const loTienesEn = k => dondeLoTienes(k) ? 'lo tienes en ' + dondeLoTienes(k) : 'lo tienes (según tu compendio)';
// cómic español que no tienes, pero cuyos números USA ya tienes todos en otra edición
// (no cuenta en Vértice vol.1 y vol.2, que quieres completar enteros)
const otraEd = e => !tengo(e.c) && !['v1', 'v2'].includes(e.vertice) && e.usa.length > 0 && e.usa.every(enTomo);
// un cómic español es tuyo solo si lo tienes tú; si su contenido lo tienes en otro tomo se avisa con una etiqueta,
// pero sigue saliendo en «Me falta» (para completar colecciones como Vértice, Bruguera o Forum)
const cubiertoE = e => tengo(e.c);
// en las listas solo van las primeras ediciones españolas de lo que salió en América, los Vértice, tus tomos,
// las colecciones que quieres completas (Bruguera y Spiderman Vol.1 de Forum) y lo que ya tienes.
// Las reediciones (Classic, Biblioteca Marvel, coleccionables…) solo salen si las tienes.
const COMPLETAS = new Set(['Spiderman - Bruguera', 'Spiderman Vol.1 - Forum']);
const enLista = e => e.usa.length > 0 || !!e.vertice || !!e.propio || COMPLETAS.has(e.colec) || tengo(e.c);
const revisarE = e => e.usa.map(notaRevisar).filter(Boolean);
// versión móvil (sin servidor): marcas guardadas en el teléfono y portadas directas de Universo Marvel
const MOVIL = !!window.WOODY_MOVIL;
const ALT_IMG = {};
const imgU = u => MOVIL ? u.img_url || u.img_alt || '' : `/portadas/usa/${u.f}.jpg`;
const imgE = e => MOVIL ? e.img_url || '' : `/portadas/esp/${e.f}.jpg`;
const fechaClave = e => (e.ano || 9999) * 100 + (e.mes || 0);
// la web a veces nombra igual colección de dos formas («Spiderman nº 11» / «Spiderman Vol.1 nº 12»): se agrupa por el código de la ficha
const claveCol = e => e.propio ? 'propio-' + e.propio : e.vertice ? 'vertice-' + e.vertice : e.c.replace(/\d+$/, '') + '|' + ((e.col.match(/vol\.?\s*(\d+)/i) || [0, '1'])[1]) + '|' + norm(e.ed);
// colecciones que se listan enteras: Vértice vol.1-3 y Spiderman de John Romita (Forum y Panini)
const NOMBRE_COMP = {v1: 'Spiderman Vol.1 · Vértice', v2: 'Spiderman Vol.2 · Vértice', v3: 'Spiderman Vol.3 · Vértice'};
const nombreComp = v => NOMBRE_COMP[v] || v;
const nombreCol = e => e.propio === 'jr' ? 'Spiderman de John Romita (tus tomos)' : e.vertice ? 'Spiderman ' + e.vertice.replace('v', 'Vol.') : e.col;
// rama principal: colecciones españolas cuyo contenido es sobre todo Amazing Spider-Man
const RAMA = {};
const rama = e => RAMA[claveCol(e)] ?? 1;
function calcularRama() {
  const asm = new Set(CAT.series.filter(s => /^Amazing Spider-Man (Vol\.?\s*\d|vol\.\d)/i.test(s.titulo)).map(s => s.id));
  const cuenta = {};
  for (const u of CAT.usa) { const k = claveCol(ESP[u.esp]); cuenta[k] = cuenta[k] || [0, 0]; cuenta[k][1]++; if (asm.has(u.serie)) cuenta[k][0]++; }
  // rama principal: los Vértice y las colecciones que publicaron de verdad Amazing (al menos 12 números y una quinta parte)
  for (const [k, [a, n]] of Object.entries(cuenta)) RAMA[k] = a >= 12 && a >= n * .2 ? 0 : 1;
  for (const e of Object.values(ESP)) if (e.vertice || e.propio) RAMA[claveCol(e)] = 0;
  // fecha para ordenar: si la ficha solo da el año, se toma la del número anterior de la misma colección
  const cols = {};
  for (const e of Object.values(ESP)) (cols[claveCol(e)] = cols[claveCol(e)] || []).push(e);
  for (const l of Object.values(cols)) {
    l.sort((a, b) => (parseFloat(a.num) || 0) - (parseFloat(b.num) || 0));
    let prev = null;
    for (const e of l) {
      e.fo = !e.ano ? 999999 : e.mes ? e.ano * 100 + e.mes : (prev && Math.floor(prev / 100) === e.ano ? prev + .01 : e.ano * 100 + .5);
      prev = e.fo;
    }
  }
}
const fechaOrden = e => e.fo ?? fechaClave(e);

// Vértice vol.1 va aparte, como extra: cada número americano cuenta con la siguiente edición española que lo trae
// (normalmente Vértice vol.3, la que tienes). El vol.1 sigue en la lista, pero en su propio bloque.
function separarVerticeV1() {
  const orden = {}; CAT.usa.forEach((u, i) => orden[u.k] = i);
  const contiene = {};
  for (const e of Object.values(ESP)) for (const k of e.todo || []) (contiene[k] = contiene[k] || []).push(e);
  for (const u of CAT.usa) {
    const e = ESP[u.esp];
    if (e.vertice !== 'v1') continue;
    const alt = (contiene[u.k] || []).filter(x => x.vertice !== 'v1').sort((a, b) => fechaOrden(a) - fechaOrden(b))[0];
    if (!alt) continue;
    u.espV1 = u.esp; u.esp = alt.c;
    e.usa = e.usa.filter(k => k !== u.k); e.extra = true;
    if (!alt.usa.includes(u.k)) { alt.usa.push(u.k); alt.usa.sort((a, b) => orden[a] - orden[b]); }
  }
}

// Línea de Amazing Spider-Man en orden de publicación americano (con la numeración «legacy» intercalada)
// y un bloque aparte con todos sus Annuals.
let BLOQUES_ASM = null;
function bloquesASM() {
  if (BLOQUES_ASM) return BLOQUES_ASM;
  const n = u => parseFloat(u.num) || 0;
  const de = id => CAT.usa.filter(u => u.serie === id);
  const v1 = conScarlet('as1', de('as1'));
  const tramo = (titulo, usa) => ({titulo, usa});
  const linea = [
    tramo('Amazing Fantasy #15 (1962) y #16–18 (1995-1996)', de('af15')),
    tramo('Amazing Spider-Man Vol.1 #1–441 (1963-1998) · con The Amazing Scarlet Spider #1–2', v1.filter(u => u.serie !== 'as1' || n(u) < 500)),
    tramo('Amazing Spider-Man Vol.2 #1–58 (1999-2003)', de('as2001')),
    tramo('Amazing Spider-Man Vol.1 #500–700 (2003-2013)', v1.filter(u => n(u) >= 500 && n(u) < 789)),
    tramo('Superior Spider-Man Vol.1 (2013-2014)', de('supsp1001')),
    tramo('Amazing Spider-Man Vol.3 (2014-2015)', de('as3001')),
    tramo('Amazing Spider-Man Vol.4 (2015-2017)', de('as4001')),
    tramo('Amazing Spider-Man Vol.1 #789–801 (2017-2018)', v1.filter(u => n(u) >= 789)),
    tramo('Amazing Spider-Man Vol.5 (2018-2022)', de('as5001')),
    tramo('Amazing Spider-Man Vol.6 (2022-2024)', de('as6001')),
    tramo('Amazing Spider-Man Vol.7 (2025-)', de('as7001')),
  ];
  const annuals = CAT.series.filter(x => /^asa/.test(x.id)).sort((a, b) => (a.ano || 0) - (b.ano || 0))
    .map(x => tramo(x.titulo.replace(/, The\b/, ''), de(x.id)));
  BLOQUES_ASM = [
    {titulo: 'Rama principal · Amazing Spider-Man, en el orden de los números americanos', tramos: linea},
    {titulo: 'Amazing Spider-Man · Annuals', tramos: annuals},
  ];
  return BLOQUES_ASM;
}
const titUSA = u => u.t.replace(/^The /, '');

function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 3200); }

const CLAVE_MARCAS = 'woodySpiderMarcas';
function guardarLocal() { try { localStorage.setItem(CLAVE_MARCAS, JSON.stringify(MARCA)); } catch (e) { toast('No se pudo guardar en el móvil'); } }
async function apiMovil(ruta, cuerpo) {
  if (ruta === '/api/catalogo') { const r = await fetch('catalogo.json'); return r.json(); }
  if (ruta === '/api/precios') { const r = await fetch('precios.json').catch(() => null); return r && r.ok ? r.json() : {}; }
  if (ruta === '/api/marcas') {
    let m = null; try { m = JSON.parse(localStorage.getItem(CLAVE_MARCAS) || 'null'); } catch (e) {}
    // las marcas que vienen con la app (las del ordenador cuando se publicó)
    const r = await fetch('marcas.json').catch(() => null);
    const pub = r && r.ok ? await r.json().catch(() => null) : null;
    if (pub && (!m || !Object.keys(m.tengo || {}).length || (pub._publicado || '') > (m._publicado || ''))) {
      // se cogen las marcas nuevas y encima se vuelven a poner los cambios hechos en este móvil
      const cambios = (m && m._cambios) || {};
      // versión anterior de la app (no apuntaba los cambios): se conservan los cómics que marcaste en el móvil
      if (m && m._editado && !m._cambios) for (const [c, v] of Object.entries(m.tengo || {})) if (/^\d{4}-\d\d-\d\d$/.test(v) && !pub.tengo[c]) cambios[c] = v;
      const nuevo = JSON.parse(JSON.stringify(pub));
      for (const [c, v] of Object.entries(cambios)) { if (v) nuevo.tengo[c] = v; else delete nuevo.tengo[c]; }
      if (Object.keys(cambios).length) nuevo._cambios = cambios;
      m = nuevo; MARCA = m; guardarLocal();
      if (pub._publicado) setTimeout(() => toast('Marcas actualizadas con las del ordenador' + (Object.keys(cambios).length ? ` (y ${Object.keys(cambios).length} cambios tuyos del móvil)` : '')), 1200);
    }
    if (!m) m = {tengo: {}, historia: {}, revisar: {}, whakoom: {}};
    if (!Object.keys(m.tengo || {}).length) setTimeout(() => toast('Aún no hay marcas en este móvil: ⓘ › «Cargar copia» con la copia del ordenador'), 1200);
    return m;
  }
  if (ruta === '/api/tengo') {
    const v = cuerpo.v ? new Date().toISOString().slice(0, 10) : null;
    if (v) MARCA.tengo[cuerpo.c] = v; else delete MARCA.tengo[cuerpo.c];
    (MARCA._cambios = MARCA._cambios || {})[cuerpo.c] = v; guardarLocal(); return {ok: true};
  }
  if (ruta === '/api/marcas/cargar') { MARCA = cuerpo; delete MARCA._cambios; guardarLocal(); return {ok: true}; }
  if (ruta === '/api/whakoom') {
    const antes = {...MARCA.tengo}, r = await whakoomJS(cuerpo.archivo);
    MARCA._cambios = MARCA._cambios || {};
    for (const c of Object.keys(MARCA.tengo)) if (!antes[c]) MARCA._cambios[c] = MARCA.tengo[c];
    guardarLocal(); return r;
  }
  throw new Error('No disponible en el móvil');
}
async function api(ruta, cuerpo) {
  if (MOVIL) return apiMovil(ruta, cuerpo);
  const r = await fetch(ruta, cuerpo ? {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(cuerpo)} : {});
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || 'Error');
  return d;
}

async function iniciar() {
  [CAT, MARCA, PRECIO] = await Promise.all([api('/api/catalogo'), api('/api/marcas'), api('/api/precios').catch(() => ({}))]);
  ESP = CAT.esp; PRECIO = PRECIO || {};
  for (const u of CAT.usa) if (u.img_url && u.img_alt) ALT_IMG[u.img_url] = u.img_alt;
  for (const s of CAT.series) SERIE[s.id] = s;
  for (const id of Object.keys(SCARLET)) if (SERIE[id]) SERIE[id].familia = false;
  for (const x of CAT.colecciones || []) COLEC[x.t] = x;
  for (const u of CAT.usa) USA_POR[u.k] = u;
  if (!CAT.vertice[st.vol]) st.vol = 'v1';
  if (!['fecha', 'coleccion', 'titulo'].includes(st.orden)) st.orden = 'fecha';
  calcularRama();
  separarVerticeV1();
  recalcTomos(); calcMedianas();
  categorias();
  if (st.serie !== '*' && !CATP[st.serie]) st.serie = 'linea';
  if (window.WOODY_VERSION) { const f = [...document.querySelectorAll('#infoPanel .fine')].pop(); if (f) f.append(' Versión del ' + window.WOODY_VERSION + '.'); }
  for (const e of Object.values(ESP)) if (e.propio) for (const k of e.todo) (PROPIO_POR_USA[k] = PROPIO_POR_USA[k] || []).push(e.c);
  enlazar();
  pintar();
}

// ------------------------------------------------------------ filtros
// grupos: Spider-Man (Peter Parker), familia arácnida y apariciones de Spider-Man en otras series (del compendio)
const grupoDe = s => s.aparicion ? 'apariciones' : s.familia ? 'familia' : 'principal';
const GRUPOS = [['principal', 'Spider-Man (Peter Parker)'], ['familia', 'Familia arácnida'], ['apariciones', 'Apariciones en otras series']];
function enGrupo(u) { return st.grupo === 'todo' || st.grupo === grupoDe(SERIE[u.serie]); }
function pasaEstado(ok) { return st.estado === 'todos' || (st.estado === 'tengo') === ok; }

// El desplegable no lista las 688 series: las agrupa en unas pocas categorías.
//  · la línea principal (Amazing Fantasy, Amazing Spider-Man vol.1 a 7 y Superior), todo bajo un solo título
//  · las series largas, juntando sus volúmenes (Spectacular con Peter Parker Spectacular, etc.)
//  · todos los Annuals y especiales · las sagas y series cortas, cada una con su título · los números únicos
const LARGA = 30;
// La etapa «Scarlet Spider» (finales de 1995): durante unos meses cada título cambió de nombre y luego volvió.
// Son parte de la colección principal: cada serie va dentro de su título, justo detrás del número tras el que salió.
const SCARLET = {
  ass1: ['as1', '408'],               // The Amazing Scarlet Spider #1-2, entre Amazing Spider-Man #408 y #409
  specscarspider11: ['ppssp1134', '229'], // The Spectacular Scarlet Spider #1-2, entre Spectacular #229 y #230
  scarspi11: ['spm1001', '63'],         // Scarlet Spider #1-2, entre Spider-Man #63 y #64
  wss01: ['wspm1001', ''],              // Web of Scarlet Spider #1-4, al final de Web of Spider-Man
  scarspiultd11: ['spunltd101', '10'],  // Scarlet Spider Unlimited, entre Spider-Man Unlimited #10 y #11
};
// mete los números de la etapa Scarlet dentro de la lista de su título
function conScarlet(host, lista) {
  for (const [id, [h, tras]] of Object.entries(SCARLET)) {
    if (h !== host) continue;
    const extra = CAT.usa.filter(u => u.serie === id); if (!extra.length) continue;
    let i = tras ? lista.findIndex(u => u.serie === host && u.num === tras) : -1;
    if (tras && i < 0) continue;
    lista = i < 0 ? [...lista, ...extra] : [...lista.slice(0, i + 1), ...extra, ...lista.slice(i + 1)];
  }
  return lista;
}
const ALIAS_SERIE = {
  'Peter Parker Spectacular Spider-Man': 'Spectacular Spider-Man', 'Peter Parker: The Spectacular Spider-Man': 'Spectacular Spider-Man',
  'Peter Parker: Spider-Man': 'Spider-Man', 'Ultimate Comics: Spider-Man': 'Ultimate Spider-Man',
};
function baseTitulo(t) {
  t = t.replace(/\s*\((19|20)\d\d[^)]*\)/g, '').replace(/,\s*The\b/, '').replace(/\s+vol\.?\s*\d+/i, '').replace(/^The\s+/, '').trim();
  return ALIAS_SERIE[t] || t;
}
const esAnual = t => /annual|special|especial|giant[- ]size/i.test(t) || (/(^|\s)('\d\d|(19|20)\d\d)$/.test(t) && !/2099/.test(t));
let CATS = null;
const CATP = {};
function categorias() {
  if (CATS) return CATS;
  const deS = {};
  for (const u of CAT.usa) (deS[u.serie] = deS[u.serie] || []).push(u);
  for (const [, [h]] of Object.entries(SCARLET)) if (deS[h] && h !== 'as1') deS[h] = conScarlet(h, deS[h]);
  const linea = bloquesASM()[0].tramos.filter(t => t.usa.length);
  const enLinea = new Set(linea.flatMap(t => t.usa.map(u => u.serie)));
  const limpio = t => t.replace(/, The\b/, '');
  // año de la serie; si la ficha no lo da, el de su primera edición española
  const anoDe = x => x.ano || Math.floor(Math.min(...deS[x.id].map(u => fechaOrden(ESP[u.esp]))) / 100);
  CATS = [{id: 'linea', g: 'principal', titulo: 'Amazing Spider-Man · línea principal (vol.1 a 7 y Superior)', secs: linea.map(t => ({titulo: t.titulo, usa: t.usa, corto: true}))}];
  for (const [g] of GRUPOS) {
    const porBase = new Map();
    for (const x of CAT.series) {
      if (grupoDe(x) !== g || enLinea.has(x.id) || !deS[x.id] || SCARLET[x.id]) continue;
      const k = baseTitulo(x.titulo);
      if (!porBase.has(k)) porBase.set(k, []);
      porBase.get(k).push(x);
    }
    const largas = [], anuales = [], sueltosA = [], sagas = [], unicos = [];
    for (const [k, ss] of porBase) {
      ss.sort((x, y) => anoDe(x) - anoDe(y));
      const usa = ss.flatMap(x => deS[x.id]), ano = anoDe(ss[0]);
      if (esAnual(k)) { if (usa.length >= 3) anuales.push({titulo: k, usa, ano, corto: ss.length === 1}); else sueltosA.push({ano, usa}); }
      else if (usa.length >= LARGA) largas.push({id: 'L:' + g + ':' + k, g, titulo: k, n: usa.length, secs: ss.map(x => ({titulo: limpio(x.titulo), usa: deS[x.id], corto: true}))});
      else if (usa.length === 1) unicos.push({ano, usa});
      else sagas.push({titulo: k, usa, ano, corto: ss.length === 1});
    }
    const porAno = (x, y) => x.ano - y.ano || 0;
    largas.sort((x, y) => y.n - x.n);
    CATS.push(...largas);
    sueltosA.sort(porAno); anuales.sort(porAno);
    if (sueltosA.length) anuales.push({titulo: 'Otros Annuals y especiales sueltos', usa: sueltosA.flatMap(x => x.usa)});
    if (anuales.length) CATS.push({id: 'A:' + g, g, titulo: 'Annuals y especiales', secs: anuales});
    if (sagas.length) CATS.push({id: 'S:' + g, g, titulo: 'Sagas y series cortas', secs: sagas.sort(porAno), sagas: true});
    if (unicos.length) CATS.push({id: 'U:' + g, g, titulo: 'Números únicos', secs: [{titulo: 'Números únicos', usa: unicos.sort(porAno).flatMap(x => x.usa)}]});
  }
  for (const c of CATS) { CATP[c.id] = c; c.usa = c.secs.flatMap(x => x.usa); }
  return CATS;
}

function chips() {
  const g = [...GRUPOS, ['todo', 'Todo']];
  $('#grupos').innerHTML = ['usa', 'esp'].includes(st.vista) ? g.map(([k, t]) => `<button class="chip${st.grupo === k ? ' on' : ''}" data-grupo="${k}">${t}</button>`).join('') : '';
  const e = [['todos', 'Todos'], ['falta', 'Me falta'], ['tengo', 'Lo tengo']];
  $('#estados').innerHTML = st.vista === 'dificil' ? '' : e.map(([k, t]) => `<button class="chip${st.estado === k ? ' on' : ''}" data-estado="${k}">${t}</button>`).join('');
}

const edColec = x => (ESP[x.c[0]] || {}).ed || 'Otras';
const primeraCol = l => Math.min(...l.flatMap(x => x.c.map(c => ESP[c] ? fechaOrden(ESP[c]) : 999999)));
function selector() {
  const sel = $('#serie');
  if (st.colec && !COLEC[st.colec]) st.colec = '';
  $('#orden').hidden = st.vista !== 'esp' || !!st.colec;
  // selector de colección española (Lista España): ver una colección entera y lo que te falta
  // editorial española: Vértice, Bruguera, Forum, Panini…; las colecciones de cada una, de la más antigua a la última
  const se = $('#editorial');
  se.hidden = !['esp', 'dificil'].includes(st.vista);
  $('#nivel').hidden = $('#dorden').hidden = st.vista !== 'dificil';
  $('#dorden').value = st.dorden;
  if (!se.hidden) {
    const eds = {};
    for (const x of CAT.colecciones) { const ed = edColec(x); (eds[ed] = eds[ed] || []).push(x); }
    if (st.editorial && !eds[st.editorial]) st.editorial = '';
    const orden = Object.keys(eds).sort((a, b) => primeraCol(eds[a]) - primeraCol(eds[b]));
    se.innerHTML = '<option value="">Todas las editoriales</option>' + orden.map(ed => `<option value="${esc(ed)}">${esc(ed)} · ${eds[ed].length} ${eds[ed].length === 1 ? 'colección' : 'colecciones'}</option>`).join('');
    se.value = st.editorial;
  }
  const sc = $('#coleccion');
  sc.hidden = st.vista !== 'esp';
  if (st.colec && st.editorial && edColec(COLEC[st.colec]) !== st.editorial) st.colec = '';
  if (!sc.hidden) {
    const lista = CAT.colecciones.filter(x => !st.editorial || edColec(x) === st.editorial);
    if (st.editorial) lista.sort((a, b) => primeraCol([a]) - primeraCol([b]));
    sc.innerHTML = `<option value="">${st.editorial ? 'Todas las colecciones de ' + esc(st.editorial) : 'Todas las colecciones españolas'}</option>` + lista.map(x => {
      const a = x.c.filter(tengo).length;
      return `<option value="${esc(x.t)}">${esc(x.t)} · ${a}/${x.c.length}${a === x.c.length ? ' ✓' : ''}</option>`;
    }).join('');
    sc.value = st.colec;
  }
  $('#orden').value = st.orden;
  $('#sentido').textContent = st.sentido === 'desc' ? '↓ Más nuevo primero' : '↑ Más antiguo primero';
  if (st.vista === 'usa') {
    const grupos = GRUPOS.filter(([k]) => st.grupo === 'todo' || st.grupo === k);
    const op = c => { const a = c.usa.filter(cubiertoU).length, n = c.usa.length; return `<option value="${esc(c.id)}">${esc(c.titulo)} · ${a}/${n}${a === n ? ' ✓' : ''}</option>`; };
    let h = '<option value="*">Todo por fecha · como fue saliendo en España</option>';
    for (const [k, t] of grupos) {
      const cs = categorias().filter(c => c.g === k).map(op).join('');
      h += grupos.length > 1 ? `<optgroup label="${t}">${cs}</optgroup>` : cs;
    }
    sel.innerHTML = h;
    if (st.serie !== '*' && !grupos.some(([k]) => CATP[st.serie] && CATP[st.serie].g === k)) st.serie = '*';
    sel.value = st.serie; sel.hidden = false;
  } else if (st.vista === 'vertice') {
    sel.innerHTML = Object.keys(CAT.vertice).map(v => { const l = CAT.vertice[v]; const a = l.filter(tengo).length; return `<option value="${v}">${nombreComp(v)} · ${a}/${l.length}</option>`; }).join('');
    sel.value = st.vol; sel.hidden = false;
  } else sel.hidden = true;
}

// ------------------------------------------------------------ tarjetas
const clDif = c => nivel(c) ? ' d-' + nivel(c) : '';
function tarjetaUSA(u, corto) {
  const e = ESP[u.esp], t = tengo(u.esp), h = !t && enTomo(u.k), rv = notaRevisar(u.k);
  const tags = tagPaquete(tengo(u.esp) ? u.esp : EN_TOMO.get(u.k) || '') + (h ? `<span class="tag o" title="${esc(loTienesEn(u.k))}">${esc(loTienesEn(u.k))}</span>` : '') + (rv ? `<span class="tag r" title="${esc(rv)}">a revisar</span>` : '') + (cubiertoU(u) ? '' : tagPrecio(u.esp));
  return `<div class="card ${t ? 'tengo' : h ? 'tengo otra' : 'falta'}${cubiertoU(u) ? '' : clDif(u.esp)}" data-usa="${esc(u.k)}"><div class="cover">
    <img class="us" loading="lazy" src="${imgU(u)}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'ph',textContent:${esc(JSON.stringify(titUSA(u)))}}))">
    <div class="mini-es" title="${esc(e.n)}"><img loading="lazy" src="${imgE(e)}" alt=""></div>
    <button class="marca${t ? ' on' : h ? ' on otra' : ''}" data-tengo="${esc(u.esp)}" title="${t ? 'Lo tengo' : h ? 'Lo tienes en otra edición (pulsa para marcar este cómic español)' : 'Marcar como que lo tengo'}">✓</button></div>
    <h3 title="${esc(u.t)}">${esc(corto ? '#' + u.num : titUSA(u))}</h3>
    <p class="es">${tags}→ <b>${esc(e.n)}</b></p><p class="meta">${esc(e.ed)}${e.fecha ? ' · ' + esc(e.fecha) : ''}</p></div>`;
}

function etiquetas(e) {
  let h = '';
  if (e.vertice) h += `<span class="tag v">Vértice ${e.vertice.replace('v', 'vol.')}${e.extra ? ' · extra' : ''}</span>`;
  if (e.propio === 'jr') h += '<span class="tag v">John Romita · tuyo</span>';
  h += tagPaquete(e.c);
  if ((MARCA.retapado || {})[e.c]) h += `<span class="tag p" title="${esc(MARCA.retapado[e.c])}">retapado</span>`;
  if ((MARCA.compra || {})[e.c] && tengo(e.c)) h += `<span class="tag c" title="${esc(MARCA.compra[e.c])}">🛒 compra</span>`;
  if (e.grupos.includes('familia') && !e.grupos.includes('principal')) h += '<span class="tag f">familia</span>';
  if (e.grupos.includes('apariciones') && !e.grupos.includes('principal') && !e.grupos.includes('familia')) h += '<span class="tag a">aparición</span>';
  if (e.grupos.includes('espanol')) h += '<span class="tag e">hecho en España</span>';
  return h;
}

// una sola fila de portadas USA, en pequeño, en la parte de abajo de la portada española
const TIRA_MAX = 5;
// las que ya habían salido antes en España van atenuadas
function tira(us, e) {
  if (!us.length) return '';
  const caben = us.length > TIRA_MAX ? TIRA_MAX - 1 : us.length;
  const re = u => e && u.esp !== e.c ? ' class="re"' : '';
  return `<div class="tira">${us.slice(0, caben).map(u => `<img loading="lazy"${re(u)} src="${imgU(u)}" alt="" title="${esc(titUSA(u))}${re(u) ? ' (ya publicado antes)' : ''}" onerror="this.style.visibility='hidden'">`).join('')}` +
    (us.length > caben ? `<span class="tira-mas" title="${esc(us.slice(caben).map(titUSA).join(', '))}">+${us.length - caben}</span>` : '') + '</div>';
}

const todoUS = e => (e.todo && e.todo.length ? e.todo : e.usa).map(k => USA_POR[k]).filter(Boolean);
const corto = u => titUSA(u).replace(/ Vol\.\d+/, '');
// colección a la que pertenece un cómic (para agrupar) y lo que te falta de ella: «5, 19–34, 36–38…»
// pestañas de colección que tienes abiertas (siguen abiertas al marcar un cómic o volver a pintar)
const ABIERTAS = new Set();
document.addEventListener('toggle', ev => { const d = ev.target; if (d.classList && d.classList.contains('plegable')) d.open ? ABIERTAS.add(d.dataset.col) : ABIERTAS.delete(d.dataset.col); }, true);
const claveFalta = e => e.vertice ? 'vertice-' + e.vertice : e.propio ? 'propio-' + e.propio : e.colec || claveCol(e);
const nombreFalta = e => e.vertice ? NOMBRE_COMP[e.vertice] || nombreCol(e) : e.propio ? nombreCol(e) : e.colec ? e.colec.replace(/ - [^-]*$/, '') : nombreCol(e);
function faltasDe(l) {
  const falta = l.filter(e => !cubiertoE(e));
  const nums = [...new Set(falta.filter(e => /^\d+$/.test(e.num || '')).map(e => +e.num))].sort((a, b) => a - b);
  const r = []; for (let i = 0; i < nums.length; i++) { let j = i; while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++; r.push(i === j ? nums[i] : j === i + 1 ? nums[i] + ', ' + nums[j] : nums[i] + '–' + nums[j]); i = j; }
  const otros = falta.filter(e => !/^\d+$/.test(e.num || '')).map(e => e.num ? 'nº ' + e.num : e.n);
  return {n: falta.length, txt: [r.join(', '), ...otros].filter(Boolean).join(', ')};
}

function tarjetaESP(e) {
  const t = tengo(e.c), o = otraEd(e), rv = revisarE(e);
  const us = e.usa.map(k => USA_POR[k]);
  const re = todoUS(e).filter(u => u.esp !== e.c);
  const lista = l => l.slice(0, 4).map(corto).join(', ') + (l.length > 4 ? ` y ${l.length - 4} más` : '');
  const resumen = us.length ? 'Trae: ' + lista(us) + (re.length ? ` · reedita ${re.length}` : '')
    : re.length ? 'Reedita: ' + lista(re) : (e.nota || 'Sin correspondencia USA');
  return `<div class="card ${t ? 'tengo' : o ? 'tengo otra' : 'falta'}${clDif(e.c)}" data-esp="${esc(e.c)}"><div class="cover">
    <img class="us" loading="lazy" src="${imgE(e)}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'ph',textContent:${esc(JSON.stringify(e.n))}}))">
    ${tira(todoUS(e), e)}
    <button class="marca${t ? ' on' : o ? ' on otra' : ''}" data-tengo="${esc(e.c)}" title="${t ? 'Lo tengo' : o ? 'Lo que trae ya lo tienes en otro tomo (pulsa para marcar este cómic)' : 'Marcar como que lo tengo'}">✓</button></div>
    <h3 title="${esc(e.n)}">${esc(e.n)}</h3><p class="es">${etiquetas(e)}${o ? `<span class="tag o" title="${esc(e.usa.map(loTienesEn).join(' · '))}">ya ${esc(loTienesEn(e.usa[0]))}${e.usa.length > 1 ? '…' : ''}</span>` : ''}${rv.length ? `<span class="tag r" title="${esc(rv.join(' '))}">a revisar</span>` : ''}${tagPrecio(e.c)}${esc(resumen)}</p><p class="meta">${esc(e.ed)}${e.fecha ? ' · ' + esc(e.fecha) : ''}</p></div>`;
}

// ------------------------------------------------------------ vistas
function buscaUSA(u) { const e = ESP[u.esp]; return norm(u.t + ' ' + e.n + ' ' + e.ed).includes(norm(st.q)); }
function buscaESP(e) { return norm(e.n + ' ' + e.ed + ' ' + e.usa.map(k => USA_POR[k].t).join(' ')).includes(norm(st.q)); }

function pintar() {
  document.body.dataset.vista = st.vista;
  document.querySelectorAll('.views .nav').forEach(b => b.classList.toggle('active', b.dataset.view === st.vista));
  chips(); selector(); recordar();
  document.querySelectorAll('#formato [data-formato]').forEach(b => b.classList.toggle('on', b.dataset.formato === st.formato));
  // «Todo por fecha»: los cómics españoles tal como fueron saliendo, de Vértice vol.1 a hoy
  const todoFecha = st.vista === 'usa' && st.serie === '*' && !st.q;
  $('#formato').hidden = st.vista !== 'usa' || todoFecha;
  const grid = $('#grid'), barra = $('#barra');
  let html = '', total = 0, hechos = 0, mostrados = 0, base = [];
  if (st.vista === 'usa' && !todoFecha) {
    const cat = CATP[st.serie] || CATP.linea;
    const f = u => fechaOrden(ESP[u.esp]);
    const sg = st.sentido === 'desc' ? -1 : 1;
    base = st.q ? CAT.usa.filter(u => enGrupo(u) && buscaUSA(u)) : cat.usa;
    const esps = [...new Set(base.map(u => u.esp))].map(c => ESP[c]);
    const extrasV1 = [...new Set(base.filter(u => u.espV1).map(u => u.espV1))].map(c => ESP[c]);
    if (st.q || (st.estado !== 'todos' && !cat.sagas)) {
      // búsqueda, «Me falta» o «Lo tengo»: lista seguida por la fecha en que salieron en España
      grid.className = 'grid';
      if (st.formato === 'esp') {
        const ks = new Set(base.map(u => u.k));
        // todos los comics espanoles que traen estos numeros, tambien las reediciones (Bruguera, Forum...)
        const todos = Object.values(ESP).filter(e => enLista(e) && (e.todo || []).some(k => ks.has(k))).sort((a, b) => sg * (fechaOrden(a) - fechaOrden(b)) || nombreCol(a).localeCompare(nombreCol(b)) || (parseFloat(a.num) || 0) - (parseFloat(b.num) || 0));
        const vis = todos.filter(e => pasaEstado(tengo(e.c)));
        total = todos.length; hechos = todos.filter(e => tengo(e.c)).length;
        const parte = vis.slice(0, st.limite); mostrados = parte.length;
        html = parte.map(e => tarjetaESP(e)).join('');
        $('#contador').textContent = `Tienes ${hechos} de ${total} cómics españoles · te faltan ${total - hechos} · por fecha de salida en España`;
        $('#mas').hidden = vis.length <= st.limite;
      } else {
        const orden = base.map((u, i) => [u, i]).sort((a, b) => sg * (f(a[0]) - f(b[0]) || a[1] - b[1])).map(x => x[0]);
        const vis = orden.filter(u => pasaEstado(cubiertoU(u)));
        total = base.length; hechos = base.filter(cubiertoU).length;
        const parte = vis.slice(0, st.limite); mostrados = parte.length;
        html = parte.map(u => tarjetaUSA(u)).join('');
        $('#contador').textContent = `${hechos} de ${total} números USA cubiertos · te faltan ${total - hechos} · por fecha de salida en España`;
        $('#mas').hidden = vis.length <= st.limite;
      }
    } else {
      // por apartados, cada uno con su título: tramos de la línea principal, volúmenes de una serie o cada saga
      grid.className = 'grouped';
      let secs = cat.secs;
      if (st.estado !== 'todos') secs = secs.map(x => ({...x, usa: x.usa.slice().sort((a, b) => f(a) - f(b))})).sort((a, b) => Math.min(...a.usa.map(f)) - Math.min(...b.usa.map(f)));
      if (sg < 0) secs = secs.slice().reverse().map(x => ({...x, usa: x.usa.slice().reverse()}));
      let visibles = 0;
      const apartado = (titulo, sub, tarjetas) => `<section class="grupo-col"><h2>${esc(titulo)} <small>${sub}</small></h2><div class="grid">${tarjetas}</div></section>`;
      for (const x of secs) {
        let items, sub, pinta;
        if (st.formato === 'esp') {
          // los cómics españoles que traen estos números, repitiendo el cómic si vuelve a hacer falta más adelante
          const un = [...new Set(x.usa.map(u => u.esp))].map(c => ESP[c]);
          items = x.usa.map(u => u.esp).filter((c, i, l) => c !== l[i - 1]).map(c => ESP[c]).filter(e => pasaEstado(tengo(e.c)));
          sub = `${un.length} ${un.length === 1 ? 'cómic español' : 'cómics españoles'} · tienes ${un.filter(cubiertoE).length}`;
          pinta = e => tarjetaESP(e);
        } else {
          items = x.usa.filter(u => pasaEstado(cubiertoU(u)));
          sub = `tienes ${x.usa.filter(cubiertoU).length} de ${x.usa.length}`;
          pinta = u => tarjetaUSA(u, x.corto);
        }
        visibles += items.length;
        if (!items.length || mostrados >= st.limite) continue;
        const parte = items.slice(0, st.limite - mostrados); mostrados += parte.length;
        html += apartado(x.titulo, sub, parte.map(pinta).join(''));
      }
      if (st.formato === 'esp') {
        // Vértice vol.1, aparte: extra para conseguir (lo que trae lo tienes en otra edición)
        const extras = extrasV1.filter(e => pasaEstado(tengo(e.c)));
        visibles += extras.length;
        if (extras.length && mostrados < st.limite) {
          const parte = extras.slice(0, st.limite - mostrados); mostrados += parte.length;
          html += apartado('Extra · Spiderman Vol.1 de Vértice', `tienes ${extrasV1.filter(e => tengo(e.c)).length} de ${extrasV1.length}`, parte.map(e => tarjetaESP(e)).join(''));
        }
        total = esps.length; hechos = esps.filter(cubiertoE).length;
        $('#contador').textContent = `${hechos} de ${total} cómics españoles · cubren ${base.length} números USA` + (extrasV1.length ? ` · aparte, ${extrasV1.length} de Vértice vol.1 como extra` : '');
      } else {
        total = base.length; hechos = base.filter(cubiertoU).length;
        $('#contador').textContent = `${hechos} de ${total} números USA cubiertos · ${esps.length} cómics españoles`;
      }
      $('#mas').hidden = visibles <= st.limite;
    }
  } else if (st.vista === 'esp' && st.colec && COLEC[st.colec]) {
    // una colección española entera, en su orden
    const x = COLEC[st.colec];
    base = x.c.map(c => ESP[c]).filter(e => !st.q || buscaESP(e));
    if (st.sentido === 'desc') base.reverse();
    total = base.length; hechos = base.filter(e => tengo(e.c)).length;
    grid.className = 'grid';
    const vis = base.filter(e => pasaEstado(tengo(e.c)));
    const parte = vis.slice(0, st.limite); mostrados = parte.length;
    html = parte.map(tarjetaESP).join('');
    $('#contador').textContent = `${x.t}: tienes ${hechos} de ${total} · te faltan ${total - hechos}` + (x.completa ? '' : ' (solo los números con Spider-Man)');
    $('#mas').hidden = vis.length <= st.limite;
  } else if (st.vista === 'esp' || todoFecha) {
    // todos los comics espanoles del catalogo, tambien las reediciones (Bruguera, Forum...) que no estrenan ningun numero
    const delGrupo = e => [...e.usa, ...(e.todo || [])].some(k => USA_POR[k] && enGrupo(USA_POR[k]));
    base = Object.values(ESP).filter(e => enLista(e) && (todoFecha || !st.editorial || e.ed === st.editorial) && (delGrupo(e) || ((e.vertice || e.propio || e.grupos.includes('coleccion')) && ['principal', 'todo'].includes(st.grupo))) && (!st.q || buscaESP(e)));
    total = base.length; hechos = base.filter(cubiertoE).length;
    const nOtra = base.filter(otraEd).length;
    const vis = base.filter(e => pasaEstado(cubiertoE(e)));
    const s = st.sentido === 'desc' ? -1 : 1;
    const num = e => parseFloat(e.num) || 0;
    grid.className = 'grouped';
    if (st.orden === 'fecha' || todoFecha) {
      // por fecha: todo mezclado como salía al quiosco; en el mismo mes, primero la rama principal
      const lista = vis.slice().sort((a, b) => s * (fechaOrden(a) - fechaOrden(b)) || rama(a) - rama(b) || nombreCol(a).localeCompare(nombreCol(b)) || num(a) - num(b));
      // por colección, y las colecciones por la fecha en que empezaron; en cada una, lo que te falta y luego sus portadas
      const cols = new Map();
      for (const e of base) { const k = claveFalta(e); if (!cols.has(k)) cols.set(k, {todos: [], vis: []}); cols.get(k).todos.push(e); }
      for (const e of lista) cols.get(claveFalta(e)).vis.push(e);
      const orden = [...cols.values()].filter(x => x.vis.length).map(x => ({...x, ini: Math.min(...x.todos.map(fechaOrden))})).sort((a, b) => s * (a.ini - b.ini));
      // cada colección es una pestaña plegable: cerrada solo se ve el nombre; abierta, lo que falta y las portadas
      for (const x of orden) {
        const vs = x.vis.slice().sort((a, b) => (num(a) || 1e6) - (num(b) || 1e6) || fechaOrden(a) - fechaOrden(b));
        mostrados += vs.length;
        const r = faltasDe(x.todos), k = claveFalta(x.todos[0]), ser = r.n && (PRECIO.series || {})[x.todos[0].colec];
        html += `<details class="plegable" data-col="${esc(k)}"${ABIERTAS.has(k) ? ' open' : ''}><summary><b>${esc(nombreFalta(x.todos[0]))}</b> <small>${esc(x.todos[0].ed)} · tienes ${x.todos.length - r.n} de ${x.todos.length}${r.n ? ` · te ${r.n === 1 ? 'falta 1' : 'faltan ' + r.n}` : ' · completa'}${ser ? ` · <span class="tag n-serie">entera por ${eur(ser.p)}</span>` : ''}</small></summary>` +
          (r.n ? `<p class="faltan">Te ${r.n === 1 ? 'falta' : 'faltan'}: ${esc(r.txt)}</p>` : '') +
          (ser ? `<p class="fine">Colección entera a la venta por <b>${eur(ser.p)}</b> en ${esc(ser.w)}: <a href="${esc(ser.u)}" target="_blank" rel="noopener">${esc(ser.t)}</a>${ser.nota ? ' · ' + esc(ser.nota) : ''}</p>` : '') + `<div class="grid">${vs.map(e => tarjetaESP(e)).join('')}</div></details>`;
      }
    } else {
      // por colección: primero la línea de Amazing Spider-Man siguiendo la numeración americana, luego sus Annuals,
      // y después el resto de cómics agrupados por colección española (sin repetir los ya puestos)
      const visto = new Set();
      if (st.orden === 'coleccion' && ['principal', 'todo'].includes(st.grupo)) {
        const enVis = new Set(vis.map(e => e.c));
        const bloques = bloquesASM();
        for (const b of bloques) {
          const tramos = s < 0 ? b.tramos.slice().reverse() : b.tramos;
          let cab = false;
          for (const t of tramos) {
            const us = s < 0 ? t.usa.slice().reverse() : t.usa;
            // cada número americano con su cómic español, aunque ese cómic ya haya salido en otro tramo
            // (solo no se repite cuando dos números seguidos van en el mismo cómic)
            const base0 = [], enTramo = new Set();
            let prev = null;
            for (const u of us) {
              if (enVis.has(u.esp) && u.esp !== prev) { base0.push(ESP[u.esp]); enTramo.add(u.esp); }
              prev = u.esp; visto.add(u.esp);
              // tus tomos de John Romita, junto al primer número americano que traen
              for (const c of PROPIO_POR_USA[u.k] || []) if (!enTramo.has(c) && enVis.has(c)) { visto.add(c); enTramo.add(c); base0.push(ESP[c]); }
            }
            const lista = base0, unicos = [...enTramo].map(c => ESP[c]);
            if (!lista.length || mostrados >= st.limite) continue;
            if (!cab) { html += `<p class="tramo">${esc(b.titulo)}</p>`; cab = true; }
            const parte = lista.slice(0, st.limite - mostrados); mostrados += parte.length;
            html += `<section class="grupo-col"><h2>${esc(t.titulo)} <small>${unicos.length} ${unicos.length === 1 ? 'cómic español' : 'cómics españoles'} · tienes ${unicos.filter(cubiertoE).length}</small></h2><div class="grid">${parte.map(e => tarjetaESP(e)).join('')}</div></section>`;
          }
          // aunque el límite corte la página, lo de este bloque no se repite abajo
          for (const t of b.tramos) for (const u of t.usa) visto.add(u.esp);
        }
        // Vértice vol.1, aparte: extra para conseguir
        const extras = vis.filter(e => e.extra && !visto.has(e.c)).sort((a, b) => s * ((parseFloat(a.num) || 0) - (parseFloat(b.num) || 0)));
        if (extras.length && mostrados < st.limite) {
          const parte = extras.slice(0, st.limite - mostrados); mostrados += parte.length;
          html += `<p class="tramo">Extra · Spiderman Vol.1 de Vértice</p><section class="grupo-col"><h2>Spiderman Vol.1 · Vértice <small>lo que trae lo tienes en otra edición (sobre todo Vértice vol.3) · tienes ${extras.filter(e => tengo(e.c)).length} de ${extras.length}</small></h2><div class="grid">${parte.map(e => tarjetaESP(e)).join('')}</div></section>`;
        }
        for (const e of extras) visto.add(e.c);
        if (mostrados < st.limite) html += '<p class="tramo">Otras colecciones</p>';
      }
      const cols = new Map();
      for (const e of vis.filter(e => !visto.has(e.c))) { const k = claveCol(e); if (!cols.has(k)) cols.set(k, []); cols.get(k).push(e); }
      const lista = [...cols.values()].map(l => l.sort((a, b) => s * (num(a) - num(b) || fechaOrden(a) - fechaOrden(b))));
      const primera = l => Math.min(...l.map(fechaOrden));
      lista.sort(st.orden === 'titulo'
        ? (a, b) => s * nombreCol(a[0]).localeCompare(nombreCol(b[0]))
        : (a, b) => s * (primera(a) - primera(b)));
      for (const l of lista) {
        if (mostrados >= st.limite) break;
        const parte = l.slice(0, st.limite - mostrados); mostrados += parte.length;
        const todos = base.filter(e => claveCol(e) === claveCol(l[0]) && !visto.has(e.c));
        const fs = todos.map(fechaOrden), ini = todos[fs.indexOf(Math.min(...fs))], fin = todos[fs.indexOf(Math.max(...fs))];
        html += `<section class="grupo-col"><h2>${esc(nombreCol(l[0]))} <small>${esc(l[0].ed)} · ${esc(ini.fecha)}${ini !== fin ? ' – ' + esc(fin.fecha) : ''} · tienes ${todos.filter(cubiertoE).length} de ${todos.length}</small></h2><div class="grid">${parte.map(e => tarjetaESP(e)).join('')}</div></section>`;
      }
    }
    $('#contador').textContent = `${total} cómics españoles · tienes ${hechos} · te faltan ${total - hechos}${nOtra ? ` (de esos, ${nOtra} los tienes en otra edición)` : ''}`;
    $('#mas').hidden = st.orden === 'fecha' || todoFecha || vis.length <= st.limite;
  } else if (st.vista === 'dificil') {
    // lo que te falta, de más difícil a más fácil de encontrar de segunda mano
    base = Object.values(ESP).filter(e => enLista(e) && !tengo(e.c) && nivel(e.c) && (!st.editorial || e.ed === st.editorial) && (!st.q || buscaESP(e)));
    const es = (e, k) => k === 'caro' ? caro(e.c) : nivel(e.c) === k;
    $('#nivel').innerHTML = `<option value="">Todas las dificultades · ${base.length}</option>` + NIVELES.map(([k, t]) => `<option value="${k}">${t} · ${base.filter(e => es(e, k)).length}</option>`).join('');
    if (st.nivel && !NIVELES.some(([k]) => k === st.nivel)) st.nivel = '';
    $('#nivel').value = st.nivel;
    const vis = base.filter(e => !st.nivel || es(e, st.nivel));
    const s = st.sentido === 'desc' ? -1 : 1;
    const porFecha = (a, b) => s * (fechaOrden(a) - fechaOrden(b)) || nombreCol(a).localeCompare(nombreCol(b)) || (parseFloat(a.num) || 0) - (parseFloat(b.num) || 0);
    // por precio: sin precio (no aparece) al final
    const porPrecio = sg => (a, b) => { const p = precioMin(a.c), q = precioMin(b.c); return p === null || q === null ? (p === null) - (q === null) : sg * (p - q) || porFecha(a, b); };
    grid.className = 'grouped';
    total = 0;   // sin barra de progreso: aquí todo te falta
    let leyenda = `<p class="dif-ley">Color del borde: ${NIVELES.map(([k, t]) => `<b class="n-${k}">${t.toLowerCase()}</b>`).join(' · ')}. «Caro» es caro para su editorial: el más barato cuesta el doble de lo normal en ella y al menos 10 €. Búsqueda del ${esc(PRECIO.fecha || '')} en ${(PRECIO.webs || []).length} webs de segunda mano; lo que aún no se ha buscado no sale aquí.</p>`;
    const bloque = (t, l) => { if (!l.length || mostrados >= st.limite) return ''; const p = l.slice(0, st.limite - mostrados); mostrados += p.length; return `<section class="grupo-col"><h2>${esc(t)} <small>${l.length} ${l.length === 1 ? 'cómic' : 'cómics'}</small></h2><div class="grid">${p.map(tarjetaESP).join('')}</div></section>`; };
    if (st.dorden === 'dif') {
      for (const [k, t] of NIVELES) leyenda += bloque(t, vis.filter(e => nivel(e.c) === k).sort(k === 'nada' ? porFecha : porPrecio(-1)));
    } else {
      const l = vis.slice().sort(st.dorden === 'caro' ? porPrecio(-1) : st.dorden === 'barato' ? porPrecio(1) : porFecha);
      leyenda += bloque(st.dorden === 'caro' ? 'Del más caro al más barato' : st.dorden === 'barato' ? 'Del más barato al más caro' : 'Por fecha de salida en España', l);
    }
    html = leyenda;
    $('#contador').textContent = `${vis.length} cómics que te faltan` + (st.editorial ? ' de ' + st.editorial : '') + ` · precios del ${PRECIO.fecha || ''}`;
    $('#mas').hidden = vis.length <= st.limite;
  } else if (st.vista === 'vertice') {
    base = (CAT.vertice[st.vol] || []).map(c => ESP[c]).filter(e => !st.q || buscaESP(e));
    if (st.sentido === 'desc') base.reverse();
    total = base.length; hechos = base.filter(e => tengo(e.c)).length;
    grid.className = 'grid';
    html = base.filter(e => pasaEstado(tengo(e.c))).map(tarjetaESP).join('');
    $('#contador').textContent = `${nombreComp(st.vol)}: tienes ${hechos} de ${total}`;
    $('#mas').hidden = true;
  } else {
    base = Object.values(ESP).filter(e => e.grupos.includes('espanol'));
    total = base.length; hechos = base.filter(e => tengo(e.c)).length;
    grid.className = 'grouped';
    html = `<p class="aviso">Historietas de Spider-Man hechas en España, sin equivalente americano. Ediciones Recreativas (ERSA) publicó en 1981-1982 tres libros de historieta de producción española, sin autores acreditados; un cuarto, «El escorpión», se anunció pero no llegó a salir (Tebeosfera).</p><div class="grid">${base.filter(e => pasaEstado(tengo(e.c))).map(tarjetaESP).join('')}</div>` + librosOtros();
    $('#contador').textContent = `Tienes ${hechos} de ${total}`;
    $('#mas').hidden = true;
  }
  barra.hidden = !total;
  barra.firstElementChild.style.width = (total ? 100 * hechos / total : 0) + '%';
  grid.innerHTML = html || '<p class="empty">Nada que mostrar con estos filtros.</p>';
  const nEsp = Object.values(ESP).filter(e => enLista(e) && !cubiertoE(e)).length;
  $('#espCount').textContent = nEsp || '';
  resumen();
}

function resumen() {
  const usaP = CAT.usa.filter(u => grupoDe(SERIE[u.serie]) === 'principal');
  const espP = new Set(usaP.map(u => u.esp));
  const t = Object.keys(MARCA.tengo).length;
  $('#summary').innerHTML = `<b>${CAT.usa.length}</b> números USA en <b>${CAT.series.length}</b> series. Para tener el primer número español de cada uno de Peter Parker hacen falta <b>${espP.size}</b> cómics; con la familia arácnida y las apariciones en otras series, <b>${new Set(CAT.usa.map(u => u.esp)).size}</b>. Marcados como tuyos: <b>${t}</b>.` + (MARCA.historia ? ` Números USA que tienes en alguna edición (compendio): <b>${Object.keys(MARCA.historia).length}</b>.` : '') + (MARCA.whakoom_fecha ? `<br><small>Última importación de Whakoom: ${esc(MARCA.whakoom_fecha)}</small>` : '');
}

// ------------------------------------------------------------ ficha
function fichaESP(c, desdeUsa) {
  const e = ESP[c], t = tengo(c);
  const u = desdeUsa ? USA_POR[desdeUsa] : null;
  const us = e.usa.map(k => USA_POR[k]);
  let h = `<div class="ficha"><div class="par">` +
    (u ? `<figure><img src="${imgU(u)}" data-zoom alt=""><figcaption>USA · ${esc(titUSA(u))}</figcaption></figure>` : '') +
    `<figure><img src="${imgE(e)}" data-zoom alt=""><figcaption>España · ${us.length ? 'primera edición' : 'reedición'}</figcaption></figure>` +
    (!u && todoUS(e)[0] ? `<figure><img src="${imgU(todoUS(e)[0])}" data-zoom alt=""><figcaption>USA · ${esc(titUSA(todoUS(e)[0]))}</figcaption></figure>` : '') +
    `</div><h2>${esc(e.n)}</h2><p class="sub">${etiquetas(e)}${esc(e.ed)}${e.fecha ? ' · ' + esc(e.fecha) : ''}</p>`;
  if (e.nota) h += `<p class="aviso">${esc(e.nota)}</p>`;
  if (paquete(e.c)) h += `<p class="aviso">📦 Lo guardas en el paquete ${esc(paquete(e.c))}.</p>`;
  if ((MARCA.compra || {})[e.c] && t) h += `<p class="aviso">🛒 ${esc(MARCA.compra[e.c])}. Cuenta como que lo tienes.</p>`;
  if (u && u.espV1) h += `<p class="aviso">Primera edición en España: ${esc(ESP[u.espV1].n)} (Vértice), que va aparte como extra. Aquí cuenta ${esc(e.n)}.</p>`;
  if (u && !t && enTomo(u.k)) h += `<p class="aviso">Este número americano ya ${esc(loTienesEn(u.k))}.</p>`;
  else if (!u && otraEd(e)) h += `<p class="aviso">Este cómic no lo tienes, pero todo lo que publica por primera vez ya lo tienes en otros tomos: ${esc([...new Set(e.usa.map(k => dondeLoTienes(k) || 'tu compendio'))].join(' · '))}.</p>`;
  for (const x of (u ? [u.k] : e.usa)) if (notaRevisar(x)) h += `<p class="aviso">A revisar · ${esc(titUSA(USA_POR[x]))}: ${esc(notaRevisar(x))}</p>`;
  h += `<div class="acciones"><button class="primary${t ? ' on' : ''}" data-tengo="${esc(c)}">${t ? '✓ Lo tengo' : 'Marcar: lo tengo'}</button><a href="${esc(e.ficha)}" target="_blank" rel="noopener"><button>Ficha española ↗</button></a>` +
    (u && u.ficha ? `<a href="${esc(u.ficha)}" target="_blank" rel="noopener"><button>Ficha USA ↗</button></a>` : '') + '</div>';
  h += bloquePrecio(e);
  if (MARCA.whakoom && MARCA.whakoom[c]) h += `<p class="fine">En Whakoom: ${esc(MARCA.whakoom[c])}</p>`;
  if (u && u.resto.length) h += `<p class="aviso">Este número americano trae más historias, y alguna salió antes en otro sitio: ${u.resto.map(x => esc(ESP[x] ? ESP[x].n : x)).join(', ')}. Aquí cuenta la historia principal.</p>`;
  if (us.length) h += `<h3 class="md-rel-title">Es la primera edición española de ${us.length === 1 ? 'este número' : `estos ${us.length} números`} USA</h3><div class="lista-usa">` +
    us.map(x => `<button data-zoomsrc="${imgU(x)}"><img loading="lazy" src="${imgU(x)}" alt="">${esc(titUSA(x))}</button>`).join('') + '</div>';
  const re = todoUS(e).filter(x => x.esp !== c);
  if (re.length) h += `<h3 class="md-rel-title">${us.length ? 'También trae' : 'Trae'} ${re.length === 1 ? 'este número USA, que ya había salido' : `estos ${re.length} números USA, que ya habían salido`} antes en España</h3><div class="lista-usa">` +
    re.map(x => `<button data-zoomsrc="${imgU(x)}"><img loading="lazy" class="re" src="${imgU(x)}" alt="">${esc(titUSA(x))}<small class="antes">1ª vez: ${esc(ESP[x.esp].n)} (${esc(ESP[x.esp].ed)}${ESP[x.esp].fecha ? ', ' + esc(ESP[x.esp].fecha) : ''})</small></button>`).join('') + '</div>';
  $('#detailContent').innerHTML = h + '</div>';
  if (!$('#detail').open) $('#detail').showModal();
}

async function marcar(c) {
  const v = !tengo(c);
  try {
    await api('/api/tengo', {c, v});
    if (v) MARCA.tengo[c] = new Date().toISOString().slice(0, 10); else delete MARCA.tengo[c];
    recalcTomos();
    const y = window.scrollY; pintar(); window.scrollTo(0, y);
    if ($('#detail').open) fichaESP(c, $('#detail').dataset.usa || null);
  } catch (e) { toast(e.message); }
}

// libros y otras cosas tuyas sobre Spider-Man que no son cómics (no salen en Universo Marvel)
function librosOtros() {
  const l = MARCA.otros || [];
  if (!l.length) return '';
  return `<h2 class="sec-otros">Libros sobre Spider-Man · ${l.length}</h2><div class="otros">` + l.map(x =>
    `<div class="otro"><b>${esc(x.t)}</b><span>${esc([x.autor, x.ed].filter(Boolean).join(' · '))}</span>${x.nota ? `<small>${esc(x.nota)}</small>` : ''}${tagPaquete('otro:' + x.id)}</div>`).join('') + '</div>';
}

// ------------------------------------------------------------ eventos
function enlazar() {
  document.querySelector('.views').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (!b) return; st.vista = b.dataset.view; st.limite = LOTE; pintar(); window.scrollTo(0, 0); });
  $('#grupos').addEventListener('click', e => { const b = e.target.closest('[data-grupo]'); if (!b) return; st.grupo = b.dataset.grupo; st.limite = LOTE; pintar(); });
  $('#estados').addEventListener('click', e => { const b = e.target.closest('[data-estado]'); if (!b) return; st.estado = b.dataset.estado; st.limite = LOTE; pintar(); });
  $('#serie').addEventListener('change', e => { if (st.vista === 'vertice') st.vol = e.target.value; else st.serie = e.target.value; st.limite = LOTE; pintar(); window.scrollTo(0, 0); });
  $('#orden').addEventListener('change', e => { st.orden = e.target.value; st.limite = LOTE; pintar(); });
  $('#nivel').addEventListener('change', e => { st.nivel = e.target.value; st.limite = LOTE; pintar(); window.scrollTo(0, 0); });
  $('#dorden').addEventListener('change', e => { st.dorden = e.target.value; st.limite = LOTE; pintar(); window.scrollTo(0, 0); });
  $('#editorial').addEventListener('change', e => { st.editorial = e.target.value; st.colec = ''; st.limite = LOTE; pintar(); window.scrollTo(0, 0); });
  $('#coleccion').addEventListener('change', e => { st.colec = e.target.value; st.limite = LOTE; pintar(); window.scrollTo(0, 0); });
  $('#sentido').addEventListener('click', () => { st.sentido = st.sentido === 'desc' ? 'asc' : 'desc'; st.limite = LOTE; pintar(); });
  $('#formato').addEventListener('click', e => { const b = e.target.closest('[data-formato]'); if (!b) return; st.formato = b.dataset.formato; st.limite = LOTE; pintar(); });
  let tq; $('#search').addEventListener('input', e => { clearTimeout(tq); tq = setTimeout(() => { st.q = e.target.value.trim(); st.limite = LOTE; pintar(); }, 200); });
  $('#mas').addEventListener('click', () => { st.limite += LOTE; const y = window.scrollY; pintar(); window.scrollTo(0, y); });
  $('#grid').addEventListener('click', e => {
    const m = e.target.closest('[data-tengo]'); if (m) { e.stopPropagation(); return marcar(m.dataset.tengo); }
    const cu = e.target.closest('[data-usa]'); if (cu) { const u = USA_POR[cu.dataset.usa]; $('#detail').dataset.usa = u.k; return fichaESP(u.esp, u.k); }
    const ce = e.target.closest('[data-esp]'); if (ce) { $('#detail').dataset.usa = ''; return fichaESP(ce.dataset.esp); }
  });
  $('#detailContent').addEventListener('click', e => {
    const m = e.target.closest('[data-tengo]'); if (m) return marcar(m.dataset.tengo);
    const z = e.target.closest('[data-zoom],[data-zoomsrc]'); if (z) { $('#zoom img').src = z.dataset.zoomsrc || z.src; $('#zoom').hidden = false; }
  });
  $('#zoom').addEventListener('click', () => $('#zoom').hidden = true);
  $('#closeDetail').addEventListener('click', () => $('#detail').close());
  $('#detail').addEventListener('click', e => { if (e.target === $('#detail')) $('#detail').close(); });
  $('#infoBtn').addEventListener('click', () => { const p = $('#infoPanel'); p.hidden = !p.hidden; $('#infoBtn').setAttribute('aria-expanded', String(!p.hidden)); });
  $('#wkFile').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    $('#wkRes').textContent = 'Leyendo el Excel…';
    try {
      const b64 = MOVIL ? '' : await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(f); });
      const r = await api('/api/whakoom', MOVIL ? {archivo: f} : {xlsx: b64});
      MARCA = await api('/api/marcas'); recalcTomos();
      $('#wkRes').innerHTML = `${r.spider} cómics arácnidos en tu comicteca; reconocidos ${r.casados} (${r.nuevos} nuevos marcados).` +
        (r.sin_casar.length ? `<details><summary>${r.sin_casar.length} sin reconocer (reediciones u otras ediciones que no hacen falta, o nombres distintos)</summary>${r.sin_casar.map(esc).join('<br>')}</details>` : '');
      pintar();
    } catch (err) { $('#wkRes').textContent = err.message; }
    e.target.value = '';
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#zoom').hidden = true; });
  // portada que no carga: se prueba la de Marvel Fandom
  document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && ALT_IMG[i.src] && !i.dataset.alt) { i.dataset.alt = 1; i.src = ALT_IMG[i.src]; } }, true);
  // copia de tus marcas: para pasarlas del ordenador al móvil o al revés
  $('#expMarcas').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(MARCA)], {type: 'application/json'}));
    a.download = 'marcas-spider-' + new Date().toISOString().slice(0, 10) + '.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
  $('#impMarcas').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const m = JSON.parse(await f.text());
      if (!m || typeof m.tengo !== 'object') throw new Error('Ese archivo no es una copia de tus marcas');
      if (!confirm(`¿Cargar esta copia (${Object.keys(m.tengo).length} cómics marcados)? Sustituye las marcas de ${MOVIL ? 'este móvil' : 'este ordenador'}.`)) return;
      await api('/api/marcas/cargar', m);
      MARCA = MOVIL ? m : await api('/api/marcas'); recalcTomos(); pintar(); toast('Marcas cargadas');
    } catch (err) { toast(err.message); }
    e.target.value = '';
  });
}

// ------------------------------------------------------------ Whakoom en el móvil (lo mismo que hace el programa del ordenador)
async function leerXlsx(archivo) {
  const buf = new Uint8Array(await archivo.arrayBuffer()), dv = new DataView(buf.buffer);
  let fin = buf.length - 22; while (fin >= 0 && dv.getUint32(fin, true) !== 0x06054b50) fin--;
  if (fin < 0) throw new Error('El archivo no es un Excel (.xlsx)');
  const n = dv.getUint16(fin + 10, true); let p = dv.getUint32(fin + 16, true); const ficheros = {};
  for (let i = 0; i < n; i++) {
    const met = dv.getUint16(p + 10, true), tam = dv.getUint32(p + 20, true), ln = dv.getUint16(p + 28, true), le = dv.getUint16(p + 30, true), lc = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const nombre = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + ln));
    ficheros[nombre] = {met, tam, off}; p += 46 + ln + le + lc;
  }
  const leer = async nombre => {
    const f = ficheros[nombre]; if (!f) return null;
    const ini = f.off + 30 + dv.getUint16(f.off + 26, true) + dv.getUint16(f.off + 28, true), datos = buf.subarray(ini, ini + f.tam);
    if (f.met === 0) return new TextDecoder().decode(datos);
    return new Response(new Blob([datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
  const xml = t => new DOMParser().parseFromString(t, 'application/xml');
  const ss = [], sst = await leer('xl/sharedStrings.xml');
  if (sst) for (const si of xml(sst).getElementsByTagName('si')) ss.push([...si.getElementsByTagName('t')].map(t => t.textContent).join(''));
  const hoja = ficheros['xl/worksheets/sheet1.xml'] ? 'xl/worksheets/sheet1.xml' : Object.keys(ficheros).filter(k => k.startsWith('xl/worksheets/sheet')).sort()[0];
  const filas = [];
  for (const row of xml(await leer(hoja)).getElementsByTagName('row')) {
    const f = {};
    for (const c of row.getElementsByTagName('c')) {
      const col = (c.getAttribute('r') || '').replace(/\d+/g, ''), v = c.getElementsByTagName('v')[0], t = c.getAttribute('t');
      f[col] = (t === 's' && v ? ss[+v.textContent] : t === 'inlineStr' ? [...c.getElementsByTagName('t')].map(x => x.textContent).join('') : v ? v.textContent : '').trim();
    }
    filas.push(f);
  }
  if (!filas.length) return [];
  const cab = filas[0];
  return filas.slice(1).filter(f => Object.values(f).some(Boolean)).map(f => Object.fromEntries(Object.entries(f).filter(([k]) => k in cab).map(([k, v]) => [cab[k], v])));
}
// parecido entre dos textos, como SequenceMatcher.ratio() de Python
function parecido(a, b) {
  const bloques = (a0, a1, b0, b1) => {
    let mi = a0, mj = b0, mk = 0, prev = {};
    for (let i = a0; i < a1; i++) { const cur = {}; for (let j = b0; j < b1; j++) if (a[i] === b[j]) { const k = (prev[j - 1] || 0) + 1; cur[j] = k; if (k > mk) { mi = i - k + 1; mj = j - k + 1; mk = k; } } prev = cur; }
    return mk ? mk + (a0 < mi && b0 < mj ? bloques(a0, mi, b0, mj) : 0) + (mi + mk < a1 && mj + mk < b1 ? bloques(mi + mk, a1, mj + mk, b1) : 0) : 0;
  };
  return a.length + b.length ? 2 * bloques(0, a.length, 0, b.length) / (a.length + b.length) : 1;
}
const normW = s => norm(s).replace(/[^a-z0-9ñ]+/g, ' ').trim();
const volDe = t => (String(t).match(/vol\W*(\d+)/i) || [0, '1'])[1];
const sinVol = t => normW(String(t).replace(/\(.*?\)/g, ' ').replace(/vol\W*\d+/gi, ' ').replace(/Spider[- ]Man/g, 'Spiderman'));
function numNorm(n) { n = String(n ?? '').trim(); const x = parseFloat(n.replace(',', '.')); return /^-?[\d.,]+$/.test(n) && !isNaN(x) ? String(x) : normW(n); }
let INDICE_W = null;
function casarW(serie, numero, editorial) {
  if (!INDICE_W) { INDICE_W = {}; for (const e of Object.values(ESP)) (INDICE_W[numNorm(e.num)] = INDICE_W[numNorm(e.num)] || []).push(e); }
  const cands = INDICE_W[numNorm(numero)] || []; if (!cands.length) return null;
  let ed = normW(editorial).replace('ediciones ', '').replace('comics ', ''); if (ed.includes('planeta')) ed += ' forum';
  const partes = [serie, ...serie.split(/\s+\/\s+/).filter(x => x !== serie)];
  let mejor = null, puntos = 0;
  for (const parte of partes) {
    const base = sinVol(parte), vol = volDe(parte);
    for (const e of cands) {
      const pa = parecido(base, sinVol(e.col)); if (pa < .8) continue;
      let p = pa + (volDe(e.col) === vol ? .08 : 0); const ee = normW(e.ed || '');
      if (ee && ed && (ed.includes(ee.split(' ')[0]) || ee.includes(ed.split(' ')[0]))) p += .12;
      if (p > puntos) { mejor = e; puntos = p; }
    }
  }
  return mejor && puntos >= .9 ? mejor.c : null;
}
async function whakoomJS(archivo) {
  const filas = await leerXlsx(archivo);
  if (!filas.length || !('Series' in filas[0])) throw new Error('Este Excel no parece la comicteca de Whakoom (falta la columna Series)');
  const hoy = new Date().toISOString().slice(0, 10), r = {filas: filas.length, spider: 0, casados: 0, nuevos: 0, sin_casar: []};
  MARCA.whakoom = MARCA.whakoom || {};
  for (const f of filas) {
    const serie = f.Series || '', num = f.Number || '', ed = f.Publisher || '';
    if (!/spider|ara[ñn]a|venom|parker|team-up|carnage/i.test(serie + ' ' + (f.Title || ''))) continue;
    r.spider++;
    const c = casarW(serie, num, ed);
    if (!c) { r.sin_casar.push(`${serie} ${num}`.trim() + (ed ? ` (${ed})` : '')); continue; }
    r.casados++;
    if (!MARCA.tengo[c]) { MARCA.tengo[c] = 'whakoom ' + hoy; r.nuevos++; }
    MARCA.whakoom[c] = `${serie} ${num}`.trim();
  }
  MARCA.whakoom_fecha = hoy;
  return r;
}

iniciar().catch(e => { $('#grid').innerHTML = `<p class="empty">No se pudo cargar el catálogo: ${esc(e.message)}</p>`; });
