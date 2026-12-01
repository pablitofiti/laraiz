/* ============================================================
   TRAMO 3.0 · módulos nuevos (se carga antes que app.js)
   - Notas como páginas Markdown (sueltas y dentro de cada cuadro)
   - Enlaces [[Título]] y retroenlaces
   - Buscador global (Ctrl+K)
   - Mapa de nodos y cronograma dentro del Árbol
   - Tareas repetidas
   Datos nuevos en raiz.json:
     paginas:   [{ id, titulo, texto, espacio, creado, tocado }]
     nodo.pagina: texto Markdown del cuadro
     repetidas: [{ id, titulo, espacio, tipo, dias, diaMes, franja, hasta }]
   ============================================================ */
const q = (s) => document.querySelector(s);
let arbolModo = "tablero", notaSel = null, notaModo = "ver", notaFiltro = "", fichaPagEdit = null;
let mapaPasos = false, mapaNotas = true;

/* ---------- Markdown mínimo ---------- */
function norm(t){ return String(t||"").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,""); }
function mdInline(s){
  s = esc(s);
  s = s.replace(/`([^`]+)`/g, (m,a) => "<code>" + a + "</code>");
  s = s.replace(/\[\[([^\]\n]{1,120})\]\]/g, (m,a) => { const t = a.replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"'); const r = resolverEnlace(t); return `<a class="wl ${r ? '' : 'roto'}" data-wl="${esc(t)}" title="${r ? 'Abrir' : 'No existe todavía: clic para crear la nota'}">${a}</a>`; });
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (m,a,b) => `<a href="${b}" target="_blank" rel="noopener">${a}</a>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>");
  return s;
}
function mdHtml(txt){
  const L = String(txt||"").replace(/\r/g,"").split("\n"); let h = "", lista = null, codigo = false, par = [];
  const cierraPar = () => { if(par.length){ h += "<p>" + par.map(mdInline).join("<br>") + "</p>"; par = []; } };
  const cierraLista = () => { if(lista){ h += "</" + lista + ">"; lista = null; } };
  for(const l of L){
    if(l.trim().startsWith("```")){ cierraPar(); cierraLista(); h += codigo ? "</pre>" : "<pre>"; codigo = !codigo; continue; }
    if(codigo){ h += esc(l) + "\n"; continue; }
    let m;
    if((m = l.match(/^(#{1,3})\s+(.*)$/))){ cierraPar(); cierraLista(); const n = m[1].length + 2; h += `<h${n}>${mdInline(m[2])}</h${n}>`; }
    else if((m = l.match(/^\s*[-*]\s+\[( |x|X)\]\s+(.*)$/))){ cierraPar(); if(lista !== "ul"){ cierraLista(); h += "<ul>"; lista = "ul"; } h += `<li class="chk ${m[1] === " " ? "" : "ok"}"><span>${m[1] === " " ? "☐" : "☑"}</span> ${mdInline(m[2])}</li>`; }
    else if((m = l.match(/^\s*[-*]\s+(.*)$/))){ cierraPar(); if(lista !== "ul"){ cierraLista(); h += "<ul>"; lista = "ul"; } h += "<li>" + mdInline(m[1]) + "</li>"; }
    else if((m = l.match(/^\s*\d+[.)]\s+(.*)$/))){ cierraPar(); if(lista !== "ol"){ cierraLista(); h += "<ol>"; lista = "ol"; } h += "<li>" + mdInline(m[1]) + "</li>"; }
    else if((m = l.match(/^>\s?(.*)$/))){ cierraPar(); cierraLista(); h += "<blockquote>" + mdInline(m[1]) + "</blockquote>"; }
    else if(/^\s*(---|\*\*\*)\s*$/.test(l)){ cierraPar(); cierraLista(); h += "<hr>"; }
    else if(!l.trim()){ cierraPar(); cierraLista(); }
    else { cierraLista(); par.push(l); }
  }
  if(codigo) h += "</pre>"; cierraPar(); cierraLista();
  return h;
}

/* ---------- páginas y enlaces ---------- */
const pagina = (id) => (datos.paginas||[]).find(p => p.id === id);
function nuevaPagina(titulo, texto, esp){ const p = { id: uid("n"), titulo: titulo || "Sin título", texto: texto || "", espacio: esp || null, creado: hoy(), tocado: ahora() }; datos.paginas.push(p); return p; }
function resolverEnlace(t){
  const k = norm(t); if(!k) return null;
  const p = (datos.paginas||[]).find(x => norm(x.titulo) === k); if(p) return { tipo:"nota", id:p.id, clave:"nota:" + p.id };
  const n = datos.nodos.find(x => x.tipo !== "contexto" && norm(x.titulo) === k && vivo(x)); if(n) return { tipo:"nodo", id:n.id, clave:n.id };
  const e = (datos.espacios||[]).find(x => norm(x.nombre) === k); if(e) return { tipo:"nodo", id:e.id, clave:e.id };
  return null;
}
function enlacesDe(txt){ const out = []; String(txt||"").replace(/\[\[([^\]\n]{1,120})\]\]/g, (m,a) => { out.push(a.trim()); return m; }); return out; }
function textoDeNodo(n){ return [n.pagina || "", ...(n.notas||[]).map(x => x.texto)].join("\n"); }
function origenes(){
  const out = [];
  for(const n of datos.nodos){ if(!vivo(n)) continue; const t = textoDeNodo(n); if(t.includes("[[")) out.push({ clave:n.id, tipo:"nodo", id:n.id, titulo:n.titulo, texto:t }); }
  for(const p of (datos.paginas||[])) if((p.texto||"").includes("[[")) out.push({ clave:"nota:" + p.id, tipo:"nota", id:p.id, titulo:p.titulo, texto:p.texto });
  return out;
}
function retroenlaces(clave){ return origenes().filter(o => o.clave !== clave && enlacesDe(o.texto).some(t => { const r = resolverEnlace(t); return r && r.clave === clave; })); }
function retroHtml(clave){ const r = retroenlaces(clave); return r.length ? `<div class="retro"><div class="etq">Enlazado desde</div>${r.map(o => `<a class="wl" data-abre="${esc(o.clave)}">${esc(o.titulo)}</a>`).join("")}</div>` : ""; }
function abrirClave(clave){ if(String(clave).startsWith("nota:")){ cerrarPanel(); abrirNota(clave.slice(5)); } else { const n = nodo(clave); if(!n) return; if(n.tipo === "objetivo"){ cerrarPanel(); espacioSel = n.id; ir("arbol"); } else abrir(clave); } }
function abrirEnlace(t){
  const r = resolverEnlace(t);
  if(r){ abrirClave(r.clave); return; }
  if(!confirm("«" + t + "» no existe todavía. ¿Crear una nota con ese título?")) return;
  const p = nuevaPagina(t, "", null); guardar(); cerrarPanel(); abrirNota(p.id, "editar");
}
document.addEventListener("click", (e) => {
  const a = e.target.closest("a.wl"); if(!a) return; e.preventDefault(); e.stopPropagation();
  if(a.dataset.abre) abrirClave(a.dataset.abre); else abrirEnlace(a.dataset.wl);
});

/* ---------- página dentro de la ficha de un cuadro ---------- */
function paginaFichaHtml(n){
  const edit = fichaPagEdit === n.id;
  let h = `<div><div class="cabPasos"><h4>Página</h4><span>${edit ? '<a class="lnk" data-pag="ver">Ver</a>' : (n.pagina ? '<a class="lnk" data-pag="editar">Editar</a>' : '')}</span></div>`;
  if(edit) h += `<textarea class="pagEdit" id="pagTxt" placeholder="Escribe en Markdown: # título, - lista, **negrita**, [[Otro cuadro o nota]]…">${esc(n.pagina||"")}</textarea><div class="aviso">Se guarda sola. Enlaza con [[Título]] a cualquier cuadro, raíz o nota.</div>`;
  else if(n.pagina) h += `<div class="md" style="margin-top:8px">${mdHtml(n.pagina)}</div>`;
  else h += `<button class="btn sec" data-pag="editar" style="margin-top:8px">+ Escribir página</button>`;
  return h + retroHtml(n.id) + `</div>`;
}
function instalarPaginaFicha(n, c){
  c.querySelectorAll("[data-pag]").forEach(b => b.onclick = () => { fichaPagEdit = b.dataset.pag === "editar" ? n.id : null; renderPanel(); if(fichaPagEdit){ const t = q("#pagTxt"); if(t) t.focus(); } });
  const t = c.querySelector("#pagTxt"); if(t) t.oninput = () => { if(t.value.trim()) n.pagina = t.value; else delete n.pagina; n.tocado = hoy(); guardar(); };
}

/* ---------- vista Notas ---------- */
function abrirNota(id, modo){ notaSel = id; notaModo = modo || "ver"; ir("notas"); }
function renderNotas(){
  const el = q("#notas"); const f = norm(notaFiltro);
  const ps = (datos.paginas||[]).slice().sort((a,b) => (b.tocado||"").localeCompare(a.tocado||"")).filter(p => (!f || norm(p.titulo + " " + p.texto).includes(f)) && (!notaEtq || (p.etq||[]).includes(notaEtq)));
  const deNodos = datos.nodos.filter(n => n.pagina && vivo(n) && (!f || norm(n.titulo + " " + n.pagina).includes(f)));
  if(notaSel && !pagina(notaSel)) notaSel = null;
  if(!notaSel && ps.length && window.innerWidth > 720) notaSel = ps[0].id;
  const p = notaSel ? pagina(notaSel) : null;
  let izq = `<div class="acciones"><input id="notaBuscar" placeholder="Filtrar notas…" value="${esc(notaFiltro)}" style="flex:1" /><button class="btn act" id="bNuevaNota">+ Nota</button></div>${filtroEtqHtml(usadasEn(datos.paginas||[]), notaEtq, "data-fnota")}<div class="lista" style="margin-top:10px">`;
  izq += ps.map(x => `<div class="notaIt ${x.id === notaSel ? 'on' : ''}" data-nota="${x.id}"><b>${esc(x.titulo)}</b><small>${esc((x.texto||"").replace(/[#*\[\]`>-]/g,"").slice(0,70))}</small>${tgHtml(x, "nota:" + x.id, false)}</div>`).join("") || `<div class="aviso">${f ? "Nada con ese texto." : "Aún no hay notas. Crea la primera: apuntes de un curso, el acta de una reunión, una idea larga."}</div>`;
  if(deNodos.length) izq += `<div class="etq" style="margin:14px 0 4px">Páginas de cuadros</div>` + deNodos.map(n => `<div class="notaIt" data-abrenodo="${n.id}"><b>${esc(n.titulo)}</b><small>${esc(ruta(n.padre).join(" › "))}</small></div>`).join("");
  izq += `</div>`;
  let der;
  if(!p) der = `<div class="aviso" style="padding:40px 0;text-align:center">Elige una nota o crea una nueva.<br>Dentro de cualquier texto, [[Título]] enlaza con otra nota o con un cuadro del árbol.</div>`;
  else {
    der = `<div class="acciones"><button class="btn sec soloMovil" id="bNotaVolver">←</button><input id="notaTit" value="${esc(p.titulo)}" style="flex:1;font-size:18px;font-weight:600" /><span class="seg"><button data-nm="ver" class="${notaModo==='ver'?'on':''}">Ver</button><button data-nm="editar" class="${notaModo==='editar'?'on':''}">Editar</button></span><button class="btn rojo" id="bNotaDel" title="Eliminar nota">✕</button></div>`;
    der += `<div>${tgHtml(p, "nota:" + p.id, true)}</div>`;
    der += notaModo === "editar"
      ? `<textarea class="pagEdit grande" id="notaTxt" placeholder="Escribe en Markdown: # título, - lista, - [ ] casilla, **negrita**, [[Enlace a un cuadro o a otra nota]]…">${esc(p.texto||"")}</textarea><div class="aviso">Se guarda sola.</div>`
      : `<div class="md hoja">${p.texto ? mdHtml(p.texto) : '<span class="aviso">Nota vacía. Pulsa Editar para escribir.</span>'}</div>`;
    der += retroHtml("nota:" + p.id);
  }
  el.innerHTML = `<div class="notasGrid ${p ? 'conNota' : ''}"><div class="notasIzq">${izq}</div><div class="notasDer tarjeta">${der}</div></div>`;
  const nb = q("#notaBuscar"); nb.oninput = () => { notaFiltro = nb.value; const pos = nb.selectionStart; renderNotas(); const n2 = q("#notaBuscar"); n2.focus(); n2.setSelectionRange(pos, pos); };
  q("#bNuevaNota").onclick = () => { const t = prompt("Título de la nota"); if(!t || !t.trim()) return; const n = nuevaPagina(t.trim(), "", null); guardar(); notaSel = n.id; notaModo = "editar"; renderNotas(); const x = q("#notaTxt"); if(x) x.focus(); };
  el.querySelectorAll("[data-nota]").forEach(x => x.onclick = () => { notaSel = x.dataset.nota; notaModo = "ver"; renderNotas(); });
  el.querySelectorAll("[data-abrenodo]").forEach(x => x.onclick = () => abrir(x.dataset.abrenodo));
  if(p){
    q("#notaTit").onchange = () => { const v = q("#notaTit").value.trim(); if(v){ p.titulo = v; p.tocado = ahora(); guardar(); renderNotas(); } };
    el.querySelectorAll("[data-nm]").forEach(b => b.onclick = () => { notaModo = b.dataset.nm; renderNotas(); if(notaModo === "editar") q("#notaTxt").focus(); });
    const t = q("#notaTxt"); if(t) t.oninput = () => { p.texto = t.value; p.tocado = ahora(); guardar(); };
    q("#bNotaDel").onclick = () => { if(!confirm("¿Eliminar la nota «" + p.titulo + "»?")) return; const snap = foto(); datos.paginas = datos.paginas.filter(x => x.id !== p.id); notaSel = null; guardar(); renderNotas(); toast("Nota eliminada", snap); };
    q("#bNotaVolver").onclick = () => { notaSel = null; renderNotas(); };
  }
}

/* ---------- buscador global ---------- */
let busSel = 0, busRes = [];
function abrirBuscador(){ const b = q("#buscador"); b.classList.add("open"); const i = q("#busTxt"); i.value = ""; busRes = []; busSel = 0; q("#busRes").innerHTML = `<div class="aviso" style="padding:14px">Busca en cuadros, pasos, notas, tareas, bandeja y citas.</div>`; setTimeout(() => i.focus(), 30); }
function cerrarBuscador(){ q("#buscador").classList.remove("open"); }
function buscar(txt){
  const f = norm(txt); if(f.length < 2) return [];
  const ft = f.replace(/^#/, ""); const out = []; const coincide = (s) => norm(s).includes(f); const conEtq = (o) => (o.etq||[]).some(t => norm(t).includes(ft)); const etqTxt = (o) => (o.etq||[]).length ? " · #" + o.etq.join(" #") : "";
  const trozo = (s) => { const i = norm(s).indexOf(f); if(i < 0) return ""; return (i > 30 ? "…" : "") + String(s).slice(Math.max(0, i - 30), i + 60).replace(/\n/g, " "); };
  for(const n of datos.nodos){ if(n.tipo === "contexto") continue; const enT = coincide(n.titulo), tx = textoDeNodo(n); if(enT || coincide(tx) || coincide(n.hecho_cuando||"") || conEtq(n)){ const e = espacioDe(n.id); out.push({ k: n.tipo === "objetivo" ? "espacio" : n.tipo, t:n.titulo, s: enT ? [e && e.nombre, ...ruta(n.padre)].filter(Boolean).join(" › ") + (archivadoEf(n) ? " · archivado" : "") : trozo(tx), c: colorNodo(n.id), abre: () => abrirClave(n.id), peso: enT ? 0 : 2 }); } }
  for(const p of (datos.paginas||[])){ const enT = coincide(p.titulo); if(enT || coincide(p.texto) || conEtq(p)) out.push({ k:"nota", t:p.titulo, s: (enT || !coincide(p.texto) ? "nota" : trozo(p.texto)) + etqTxt(p), c:"var(--grisBloque)", abre: () => abrirNota(p.id), peso: enT ? 0 : 2 }); }
  for(const t of datos.tareas) if(coincide(t.titulo) || conEtq(t)) out.push({ k:"tarea", t:t.titulo, s: (t.hecho ? "hecha" : "tarea suelta") + etqTxt(t), c: colorEsp(t.espacio), abre: () => abrirTarea(t.id), peso:1 });
  for(const b of datos.bandeja) if(coincide(b.texto) || conEtq(b)) out.push({ k:"bandeja", t:b.texto, s: b.estado + etqTxt(b), c:"var(--ocre)", abre: () => abrirBandeja(b.id), peso:1 });
  for(const ev of datos.eventos) if(coincide(ev.texto)) out.push({ k:"cita", t:ev.texto, s: fechaCorta(ev.fecha) + (ev.hora ? " " + ev.hora : ""), c:"var(--azul)", abre: () => { calMes = ev.fecha.slice(0,7); ir("calendario"); abrirDia(ev.fecha); }, peso:1 });
  return out.sort((a,b) => a.peso - b.peso).slice(0, 40);
}
function pintarBusqueda(){
  const r = q("#busRes"); const txt = q("#busTxt").value;
  r.innerHTML = busRes.length ? busRes.map((x,i) => `<div class="busIt ${i === busSel ? 'on' : ''}" data-i="${i}"><i style="background:${x.c}"></i><div><b>${esc(x.t)}</b><small>${esc(x.s||"")}</small></div><span>${x.k}</span></div>`).join("") : `<div class="aviso" style="padding:14px">${norm(txt).length < 2 ? "Escribe al menos dos letras." : "Nada con ese texto."}</div>`;
  r.querySelectorAll("[data-i]").forEach(d => d.onclick = () => { const x = busRes[+d.dataset.i]; cerrarBuscador(); x.abre(); });
  const on = r.querySelector(".busIt.on"); if(on) on.scrollIntoView({ block:"nearest" });
}
q("#busTxt").addEventListener("input", () => { busRes = buscar(q("#busTxt").value); busSel = 0; pintarBusqueda(); });
q("#busTxt").addEventListener("keydown", (e) => {
  if(e.key === "ArrowDown"){ e.preventDefault(); busSel = Math.min(busRes.length - 1, busSel + 1); pintarBusqueda(); }
  else if(e.key === "ArrowUp"){ e.preventDefault(); busSel = Math.max(0, busSel - 1); pintarBusqueda(); }
  else if(e.key === "Enter"){ const x = busRes[busSel]; if(x){ cerrarBuscador(); x.abre(); } }
  else if(e.key === "Escape"){ e.stopPropagation(); cerrarBuscador(); }
});
q("#buscador").addEventListener("click", (e) => { if(e.target === q("#buscador")) cerrarBuscador(); });
document.querySelectorAll("[data-buscar]").forEach(b => b.addEventListener("click", (e) => { e.preventDefault(); abrirBuscador(); }));
document.addEventListener("keydown", (e) => {
  if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k"){ e.preventDefault(); abrirBuscador(); }
  else if(e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||"")){ e.preventDefault(); abrirBuscador(); }
});

/* ---------- Árbol: tablero / cronograma / mapa ---------- */
function modoArbolRender(){
  const m = q("#modoArbol");
  m.innerHTML = `<span class="seg"><button data-am="tablero" class="${arbolModo==='tablero'?'on':''}">Tablero</button><button data-am="crono" class="${arbolModo==='crono'?'on':''}">Cronograma</button><button data-am="mapa" class="${arbolModo==='mapa'?'on':''}">Mapa</button></span>`;
  m.querySelectorAll("[data-am]").forEach(b => b.onclick = () => { arbolModo = b.dataset.am; renderArbol(); });
  const tab = arbolModo === "tablero"; q("#vArbol .objetivo").style.display = tab ? "" : "none"; q("#pestanas").style.display = tab ? "" : "none";
  if(tab) return false;
  const el = q("#arbol"); if(arbolModo === "crono") renderCrono(el); else renderMapa(el);
  return true;
}
function diasEntre(a, b){ return Math.round((aFecha(b) - aFecha(a)) / 86400000); }
function renderCrono(el){
  const h0 = hoy(); const filas = []; let sin = 0;
  for(const r of raices()){ const fs = [];
    for(const c of hijosVivos(r.id)){ let ini = c.inicio || c.activado || c.creado || null, fin = c.plazo || null;
      if(!c.plazo && !c.inicio){ sin++; continue; }
      if(!fin) fin = sumar(ini, 7); if(!ini || ini > fin) ini = sumar(fin, -7);
      fs.push({ c, ini, fin, sinPlazo: !c.plazo }); }
    if(fs.length) filas.push({ r, fs }); }
  if(!filas.length){ el.innerHTML = `<div class="aviso" style="padding:30px 0">Ningún cuadro de este espacio tiene fechas. Abre un cuadro y ponle plazo o inicio para verlo aquí.</div>`; return; }
  const todos = filas.flatMap(x => x.fs); let min = todos.reduce((m,x) => x.ini < m ? x.ini : m, h0), max = todos.reduce((m,x) => x.fin > m ? x.fin : m, h0);
  min = sumar(min, -3); max = sumar(max, 7); const dias = diasEntre(min, max) + 1; const ancho = Math.max(320, (el.clientWidth || 1200) - 250); const px = Math.max(3, Math.min(22, ancho / dias)); const W = Math.round(dias * px);
  let cab = ""; let d = min; while(d <= max){ const dd = aFecha(d); const finMes = fechaStr(new Date(dd.getFullYear(), dd.getMonth() + 1, 0)); const hasta = finMes < max ? finMes : max; const w = (diasEntre(d, hasta) + 1) * px; cab += `<div class="mesC" style="width:${w}px">${w > 46 ? MESES[dd.getMonth()].slice(0,3) + " " + String(dd.getFullYear()).slice(2) : ""}</div>`; d = sumar(hasta, 1); }
  const xHoy = diasEntre(min, h0) * px + px / 2; const ce = colorEsp(espacioSel);
  let h = `<div class="crono"><div class="cronoIn" style="width:${W + 240}px"><div class="cFila cCab"><div class="cNom"></div><div class="cPista" style="width:${W}px">${cab}</div></div>`;
  for(const g of filas){
    h += `<div class="cFila grupo"><div class="cNom"><b>${esc(g.r.titulo)}</b></div><div class="cPista" style="width:${W}px"><i class="hoyL" style="left:${xHoy}px"></i></div></div>`;
    for(const x of g.fs){ const c = x.c; const venc = c.estado !== "hecho" && c.plazo && c.plazo < h0; const col = c.estado === "hecho" ? "var(--verde)" : venc ? "var(--rojo)" : colorNodo(c.id);
      const l = diasEntre(min, x.ini) * px, w = Math.max(px, (diasEntre(x.ini, x.fin) + 1) * px);
      h += `<div class="cFila" data-id="${c.id}"><div class="cNom" title="${esc(c.titulo)}">${esc(c.titulo)}</div><div class="cPista" style="width:${W}px"><i class="hoyL" style="left:${xHoy}px"></i><div class="barra ${c.estado} ${x.sinPlazo ? 'sinPlazo' : ''}" style="left:${l}px;width:${w}px;--b:${col}" title="${esc(c.titulo)} · ${fechaCorta(x.ini)} → ${x.sinPlazo ? 'sin plazo' : fechaCorta(x.fin)}"><span>${fechaCorta(x.fin)}</span></div></div></div>`; }
  }
  h += `</div></div><div class="resumenSem"><span><i style="background:${ce}"></i>en curso</span><span><i style="background:var(--verde)"></i>hecho</span><span><i style="background:var(--rojo)"></i>vencido</span><span>línea vertical: hoy</span>${sin ? `<span style="margin-left:auto">${sin} cuadro${sin === 1 ? '' : 's'} sin fechas no aparece${sin === 1 ? '' : 'n'}</span>` : ''}</div>`;
  el.innerHTML = h;
  el.querySelectorAll(".cFila[data-id]").forEach(f => f.onclick = () => abrir(f.dataset.id));
  const sc = el.querySelector(".crono"); sc.scrollLeft = Math.max(0, xHoy - 200);
}
function renderMapa(el){
  const N = [], E = [], idx = {};
  const add = (o) => { idx[o.id] = N.length; N.push(o); };
  const es = espacios(); es.forEach((e,i) => { const a = 2 * Math.PI * i / Math.max(1, es.length); add({ id:e.id, t:e.nombre, k:"esp", c:e.color, r:15, x: es.length > 1 ? Math.cos(a) * 320 : 0, y: es.length > 1 ? Math.sin(a) * 320 : 0 }); });
  const tipos = mapaPasos ? ["raiz","cuadro","paso"] : ["raiz","cuadro"];
  for(const t of tipos) for(const n of datos.nodos){ if(n.tipo !== t || !vivo(n) || idx[n.padre] == null) continue; const p = N[idx[n.padre]]; const k = N.length; const a = k * 2.399963; const d = t === "raiz" ? 190 : t === "cuadro" ? 105 : 40;
    add({ id:n.id, t:n.titulo, k:t, c: colorNodo(n.id), r: t === "raiz" ? 10 : t === "cuadro" ? 6 : 3.5, x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, est:n.estado }); E.push({ a: idx[n.padre], b: k, k:"arbol", L: d }); }
  if(mapaNotas) (datos.paginas||[]).forEach((p,i) => { const a = i * 2.399963; add({ id:"nota:" + p.id, t:p.titulo, k:"nota", c:"#8a877f", r:6, x: Math.cos(a) * 420, y: Math.sin(a) * 420 }); });
  let nLinks = 0; for(const o of origenes()){ if(idx[o.clave] == null) continue; for(const t of enlacesDe(o.texto)){ const r = resolverEnlace(t); if(r && idx[r.clave] != null && r.clave !== o.clave){ E.push({ a: idx[o.clave], b: idx[r.clave], k:"link", L:120 }); nLinks++; } } }
  // simulación de fuerzas (determinista, corta)
  for(let it = 0; it < 220; it++){ const al = 1 - it / 220;
    for(let i = 0; i < N.length; i++){ const a = N[i]; a.fx = -a.x * 0.004; a.fy = -a.y * 0.004; }
    for(let i = 0; i < N.length; i++) for(let j = i + 1; j < N.length; j++){ const a = N[i], b = N[j]; let dx = a.x - b.x, dy = a.y - b.y; let d2 = dx*dx + dy*dy; if(d2 < 1){ dx = 1; dy = 0.5; d2 = 1.25; } if(d2 > 250000) continue; const f = 2600 / d2; const d = Math.sqrt(d2); dx /= d; dy /= d; a.fx += dx * f; a.fy += dy * f; b.fx -= dx * f; b.fy -= dy * f; }
    for(const e of E){ const a = N[e.a], b = N[e.b]; const dx = b.x - a.x, dy = b.y - a.y; const d = Math.sqrt(dx*dx + dy*dy) || 1; const f = (d - e.L) * (e.k === "link" ? 0.02 : 0.06); a.fx += dx / d * f; a.fy += dy / d * f; b.fx -= dx / d * f; b.fy -= dy / d * f; }
    for(const a of N){ a.x += Math.max(-12, Math.min(12, a.fx)) * al * 4; a.y += Math.max(-12, Math.min(12, a.fy)) * al * 4; } }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for(const a of N){ x0 = Math.min(x0, a.x); y0 = Math.min(y0, a.y); x1 = Math.max(x1, a.x); y1 = Math.max(y1, a.y); }
  const vb = { x: x0 - 90, y: y0 - 60, w: (x1 - x0) + 180, h: (y1 - y0) + 120 };
  const corto = (t, n) => t.length > n ? t.slice(0, n - 1) + "…" : t;
  let s = `<div class="mapaBar"><label><input type="checkbox" id="mPasos" ${mapaPasos ? 'checked' : ''}/> Pasos</label><label><input type="checkbox" id="mNotas" ${mapaNotas ? 'checked' : ''}/> Notas</label><span class="aviso">${N.length} nodos · ${nLinks} enlaces [[ ]] · arrastra para mover, rueda para acercar, clic para abrir</span></div>`;
  s += `<svg class="mapa" id="mapaSvg" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" role="img" aria-label="Mapa de nodos">`;
  s += E.map((e,i) => `<line data-e="${i}" class="${e.k}" x1="${N[e.a].x}" y1="${N[e.a].y}" x2="${N[e.b].x}" y2="${N[e.b].y}"/>`).join("");
  s += N.map((a,i) => `<g class="nd ${a.k} ${a.est||''}" data-n="${i}" transform="translate(${a.x},${a.y})"><circle r="${a.r}" style="--c:${a.c}"/>${a.k !== "paso" ? `<text y="${a.r + (a.k === 'esp' ? 15 : 11)}">${esc(corto(a.t, a.k === "cuadro" ? 22 : 34))}</text>` : ''}<title>${esc(a.t)}</title></g>`).join("");
  s += `</svg>`; el.innerHTML = s;
  q("#mPasos").onchange = () => { mapaPasos = q("#mPasos").checked; renderMapa(el); }; q("#mNotas").onchange = () => { mapaNotas = q("#mNotas").checked; renderMapa(el); };
  const svg = q("#mapaSvg"); const pone = () => svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  const aSvg = (ev) => { const r = svg.getBoundingClientRect(); const esc2 = Math.max(vb.w / r.width, vb.h / r.height); const ox = (r.width * esc2 - vb.w) / 2, oy = (r.height * esc2 - vb.h) / 2; return { x: vb.x - ox + (ev.clientX - r.left) * esc2, y: vb.y - oy + (ev.clientY - r.top) * esc2, k: esc2 }; };
  svg.addEventListener("wheel", (ev) => { ev.preventDefault(); const p = aSvg(ev); const f = ev.deltaY > 0 ? 1.15 : 0.87; vb.x = p.x - (p.x - vb.x) * f; vb.y = p.y - (p.y - vb.y) * f; vb.w *= f; vb.h *= f; pone(); }, { passive:false });
  let drag = null;
  svg.addEventListener("pointerdown", (ev) => { const g = ev.target.closest("g.nd"); const p = aSvg(ev); drag = { g, i: g ? +g.dataset.n : -1, px: ev.clientX, py: ev.clientY, sx: p.x, sy: p.y, vx: vb.x, vy: vb.y, movido: false }; svg.setPointerCapture(ev.pointerId); });
  svg.addEventListener("pointermove", (ev) => { if(!drag) return; if(Math.abs(ev.clientX - drag.px) + Math.abs(ev.clientY - drag.py) > 4) drag.movido = true; if(!drag.movido) return;
    const p = aSvg(ev);
    if(drag.g){ const a = N[drag.i]; a.x = p.x; a.y = p.y; drag.g.setAttribute("transform", `translate(${a.x},${a.y})`); E.forEach((e,k) => { if(e.a !== drag.i && e.b !== drag.i) return; const l = svg.querySelector(`line[data-e="${k}"]`); l.setAttribute("x1", N[e.a].x); l.setAttribute("y1", N[e.a].y); l.setAttribute("x2", N[e.b].x); l.setAttribute("y2", N[e.b].y); }); }
    else { vb.x = drag.vx - (ev.clientX - drag.px) * p.k; vb.y = drag.vy - (ev.clientY - drag.py) * p.k; pone(); } });
  svg.addEventListener("pointerup", () => { const d = drag; drag = null; if(d && d.g && !d.movido) abrirClave(N[d.i].id); });
}

/* ---------- tareas repetidas ---------- */
const TIPOS_REP = { diaria:"cada día", laborables:"de lunes a viernes", semanal:"cada semana", mensual:"cada mes" };
function coincideRep(r, f){ if(r.tipo === "diaria") return true; if(r.tipo === "laborables") return dow(f) < 5; if(r.tipo === "semanal") return (r.dias||[]).includes(dow(f)); if(r.tipo === "mensual") return aFecha(f).getDate() === +r.diaMes; return false; }
function textoRep(r){ if(r.tipo === "semanal") return "cada " + (r.dias||[]).map(d => DIAS[d]).join(", "); if(r.tipo === "mensual") return "el día " + r.diaMes + " de cada mes"; return TIPOS_REP[r.tipo] || r.tipo; }
function generarRepetidas(){
  let cambio = false; const h = hoy(), fin = sumar(h, 13);
  for(const r of (datos.repetidas||[])){ let f = r.hasta && r.hasta >= h ? sumar(r.hasta, 1) : h;
    while(f <= fin){ if(coincideRep(r, f)){ const t = nuevaTarea(r.titulo, espacio(r.espacio) ? r.espacio : espacios()[0].id); t.rep = r.id; agendar(f, "tarea:" + t.id, r.franja || "sinhora"); cambio = true; } f = sumar(f, 1); }
    if(r.hasta !== fin){ r.hasta = fin; cambio = true; } }
  return cambio;
}
function nuevaRepetida(o){ const r = { id: uid("r"), titulo: o.titulo, espacio: espacio(o.espacio) ? o.espacio : espacioSel, tipo: TIPOS_REP[o.tipo] ? o.tipo : "semanal", franja: ["manana","tarde","sinhora"].includes(o.franja) ? o.franja : "sinhora", creado: hoy() };
  if(r.tipo === "semanal") r.dias = (o.dias && o.dias.length ? o.dias : [0]).map(Number).filter(d => d >= 0 && d <= 6); if(r.tipo === "mensual") r.diaMes = Math.max(1, Math.min(31, +o.diaMes || 1));
  datos.repetidas.push(r); generarRepetidas(); return r; }
function borrarRepetida(id){ const h = hoy(); const quitar = datos.tareas.filter(t => t.rep === id && !t.hecho && (agendadoEn("tarea:" + t.id, h) || "") >= h); for(const t of quitar) for(const g of Object.keys(datos.agenda)) quitarDeDia(g, "tarea:" + t.id); const ids = new Set(quitar.map(t => t.id)); datos.tareas = datos.tareas.filter(t => !ids.has(t.id)); datos.repetidas = datos.repetidas.filter(r => r.id !== id); }
function renderRepetidasAjustes(){
  const el = q("#ajRepetidas"); if(!el || !datos) return; const rs = datos.repetidas || [];
  let h = rs.map(r => `<div class="espRow"><i style="width:10px;height:10px;border-radius:5px;background:${colorEsp(r.espacio)};flex:0 0 auto"></i><div style="flex:1;min-width:0"><b>${esc(r.titulo)}</b><div class="aviso">${esc(textoRep(r))} · ${FRANJA[r.franja]}</div></div><button class="btn rojo" data-delrep="${r.id}" title="Quitar">✕</button></div>`).join("") || `<div class="aviso">Ninguna todavía. Ejemplos: «Revisar facturas» cada lunes, «Revisión semanal» los viernes por la tarde.</div>`;
  h += `<div class="repForm"><input id="repTit" placeholder="Qué se repite…" /><select id="repTipo"><option value="semanal">Cada semana</option><option value="diaria">Cada día</option><option value="laborables">Lunes a viernes</option><option value="mensual">Cada mes</option></select><span id="repDias" class="repDias">${DCORTO.map((d,i) => `<label><input type="checkbox" value="${i}" ${i === 0 ? 'checked' : ''}/>${d}</label>`).join("")}</span><input id="repDiaMes" type="number" min="1" max="31" value="1" style="width:70px;display:none" title="Día del mes" /><select id="repFranja"><option value="sinhora">Sin hora</option><option value="manana">Mañana</option><option value="tarde">Tarde</option></select><select id="repEsp">${espacios().map(e => `<option value="${e.id}">${esc(e.nombre)}</option>`).join("")}</select><button class="btn act" id="bRepAdd">Añadir</button></div>`;
  el.innerHTML = h;
  const tipo = q("#repTipo"); tipo.onchange = () => { q("#repDias").style.display = tipo.value === "semanal" ? "" : "none"; q("#repDiaMes").style.display = tipo.value === "mensual" ? "" : "none"; };
  q("#bRepAdd").onclick = () => { const t = q("#repTit").value.trim(); if(!t){ toast("Escribe qué se repite"); return; } const dias = [...el.querySelectorAll("#repDias input:checked")].map(x => +x.value); if(tipo.value === "semanal" && !dias.length){ toast("Marca al menos un día"); return; }
    const snap = foto(); nuevaRepetida({ titulo:t, tipo:tipo.value, dias, diaMes:q("#repDiaMes").value, franja:q("#repFranja").value, espacio:q("#repEsp").value }); guardar(); render(); toast("Repetida creada: ya está en tus pizarras", snap); };
  el.querySelectorAll("[data-delrep]").forEach(b => b.onclick = () => { const snap = foto(); borrarRepetida(b.dataset.delrep); guardar(); render(); toast("Repetida quitada", snap); });
}

/* ---------- Claude: operaciones y contexto nuevos ---------- */
function contextoNotas(){ return (datos.paginas||[]).map(p => ({ id:p.id, titulo:p.titulo, texto:(p.texto||"").slice(0, 800), etq:p.etq })); }
function describirExtra(o){
  if(o.op === "crear_nota") return "Crear nota «" + o.titulo + "»";
  if(o.op === "escribir_pagina"){ const n = nodo(o.id) || pagina(o.id); return "Escribir la página de «" + (n ? n.titulo : o.id) + "»"; }
  if(o.op === "paralelo"){ const n = nodo(o.id); return (o.valor === false ? "Poner en cadena " : "Poner en paralelo ") + "«" + (n ? n.titulo : o.id) + "»"; }
  if(o.op === "etiquetar"){ const x = objEtq(o.ref); return "Etiquetar «" + (x ? (x.titulo || x.texto) : o.ref) + "» · #" + (o.etiquetas||[]).join(" #"); }
  if(o.op === "repetir") return "Tarea repetida «" + o.titulo + "» · " + textoRep({ tipo:o.frecuencia, dias:(o.dias||[]).map(d => d - 1), diaMes:o.dia_mes });
  return null;
}
function aplicarExtra(o, res, nuevos){
  if(o.op === "crear_nota"){ if(!o.titulo) return false; const p = nuevaPagina(o.titulo, o.texto || "", espacio(res(o.espacio)) ? res(o.espacio) : null); nuevos["nuevo:" + o.titulo] = "nota:" + p.id; return true; }
  if(o.op === "escribir_pagina"){ const id = res(o.id); const n = nodo(id); if(n){ n.pagina = o.texto || ""; n.tocado = hoy(); return true; } const p = pagina(String(id).replace(/^nota:/, "")); if(p){ p.texto = o.texto || ""; p.tocado = ahora(); return true; } return false; }
  if(o.op === "paralelo"){ const id = res(o.id); if(!nodo(id)) return false; ponerParalelo(id, o.valor !== false); return true; }
  if(o.op === "etiquetar"){ const ref = res(o.ref); if(!objEtq(ref)) return false; for(const t of (o.etiquetas||[])) ponerEtq(ref, t, true); return true; }
  if(o.op === "repetir"){ if(!o.titulo) return false; nuevaRepetida({ titulo:o.titulo, tipo:o.frecuencia, dias:(o.dias||[]).map(d => d - 1), diaMes:o.dia_mes, franja:o.franja, espacio:res(o.espacio) }); return true; }
  return false;
}
const SYSTEM_EXTRA = `

NOVEDADES 3.0 (la app ahora se llama Tramo):
- notas: páginas sueltas en Markdown {id, titulo, texto}. Cada nodo puede tener además "pagina" (Markdown). Dentro de cualquier texto, [[Título]] enlaza con una nota, un cuadro, una raíz o un espacio con ese título exacto; úsalo para conectar ideas.
- repetidas: reglas que crean solas una tarea en la pizarra {id, titulo, tipo, dias, franja}.
Operaciones nuevas:
- {"op":"crear_nota","titulo":"...","texto":"<Markdown, puede llevar [[enlaces]]>"}
- {"op":"escribir_pagina","id":"<id de nodo o de nota>","texto":"<Markdown completo, sustituye al anterior>"}
- {"op":"repetir","titulo":"...","frecuencia":"diaria|laborables|semanal|mensual","dias":[1-7 con 1=lunes, solo semanal],"dia_mes":1-31,"franja":"manana|tarde|sinhora","espacio":"<id>"}
- {"op":"paralelo","id":"<id de raíz, cuadro o paso con subpasos>","valor":true}  (se aplica a toda la rama que cuelga del nodo; los nodos con "paralelo":true no bloquean a sus hijos: varios cuadros o pasos pueden estar activos a la vez. Úsalo en raíces que son proyectos que avanzan por varios frentes; deja en cadena lo que tiene orden, como un curso.)
- {"op":"etiquetar","ref":"<id de nodo | tarea:<id> | band:<id> | nota:<id>>","etiquetas":["facturas","urgente"]}  (añade etiquetas; cualquier elemento puede llevar "etq": [...]. En "capturar" y "tarea" puedes escribir #etiqueta dentro del texto y se convierte sola.)
- Cada raíz puede tener "color" propio (#rrggbb) con {"op":"editar","id":"<raíz>","campos":{"color":"#5b80d0"}}; sin color hereda el del espacio.
Cuando Pablo te pase apuntes, un temario o un acta, guarda el contenido como nota o como página del cuadro correspondiente, bien estructurado y enlazado, además de crear los cuadros y pasos que toquen.`;

/* ============================================================
   3.1 · Etiquetas (bandeja, notas, tareas y cuadros)
   datos.etiquetas: [{ nombre, color }] · cada elemento lleva etq: ["nombre"]
   ============================================================ */
const PALETA_ETQ = ["#5b80d0","#eb9a62","#5aa882","#d9695a","#a77bd8","#3fb0c9","#e3b655","#8a877f","#d16ba5","#7c9a3e"];
let bandejaEtq = null, notaEtq = null;
function limpiaEtq(t){ return String(t||"").trim().replace(/^#/, "").toLowerCase().replace(/\s+/g, "-").replace(/[^\p{L}\p{N}_-]/gu, "").slice(0, 24); }
function etiqueta(nombre){ return (datos.etiquetas||[]).find(e => e.nombre === nombre); }
function asegurarEtq(nombre){ nombre = limpiaEtq(nombre); if(!nombre) return null; if(!etiqueta(nombre)) datos.etiquetas.push({ nombre, color: PALETA_ETQ[datos.etiquetas.length % PALETA_ETQ.length] }); return nombre; }
function colorEtq(nombre){ const e = etiqueta(nombre); return e ? e.color : "#8a877f"; }
function sacarEtq(texto){ const etq = []; const limpio = String(texto||"").replace(/(^|\s)#([\p{L}\p{N}_-]{2,24})/gu, (m, a, b) => { const n = asegurarEtq(b); if(n && !etq.includes(n)) etq.push(n); return a; }).replace(/\s{2,}/g, " ").trim(); return { texto: limpio || String(texto||"").trim(), etq }; }
function objEtq(clave){ clave = String(clave); if(clave.startsWith("band:")) return itemBandeja(clave.slice(5)); if(clave.startsWith("tarea:")) return tarea(clave.slice(6)); if(clave.startsWith("nota:")) return pagina(clave.slice(5)); return nodo(clave); }
function ponerEtq(clave, nombre, on){ const o = objEtq(clave); nombre = asegurarEtq(nombre); if(!o || !nombre) return; const s = new Set(o.etq || []); if(on === undefined ? !s.has(nombre) : on) s.add(nombre); else s.delete(nombre); if(s.size) o.etq = [...s]; else delete o.etq; }
function tgHtml(o, clave, editable){ const e = (o && o.etq) || []; if(!e.length && !editable) return ""; return `<span class="tgs">${e.map(n => `<span class="tg" style="--e:${colorEtq(n)}">${esc(n)}</span>`).join("")}${editable ? `<button class="tgMas" data-etq="${esc(clave)}" title="Etiquetas">${e.length ? "+" : "+ etiqueta"}</button>` : ""}</span>`; }
function filtroEtqHtml(usadas, activa, attr){ if(!usadas.length) return ""; return `<div class="tgFiltro"><span class="etq">Etiquetas</span>${usadas.map(n => `<span class="tg ${activa === n ? 'on' : ''} ${activa && activa !== n ? 'off' : ''}" ${attr}="${esc(n)}" style="--e:${colorEtq(n)};cursor:pointer">${esc(n)}</span>`).join("")}${activa ? `<a class="lnk" ${attr}="">quitar filtro</a>` : ""}</div>`; }
const usadasEn = (arr) => [...new Set(arr.flatMap(x => x.etq || []))].sort();
function etqActivas(){ const s = new Set(); const mete = (o) => (o.etq||[]).forEach(t => s.add(t));
  datos.bandeja.filter(b => b.estado !== "archivado").forEach(mete); datos.tareas.filter(t => !t.hecho).forEach(mete); datos.nodos.filter(n => n.estado !== "hecho" && vivo(n)).forEach(mete); (datos.paginas||[]).forEach(mete); return s; }
function menuEtq(ancla, clave){
  document.querySelectorAll(".menuEtq").forEach(m => m.remove());
  const m = document.createElement("div"); m.className = "menuRaiz menuEtq"; document.body.appendChild(m);
  const r = ancla.getBoundingClientRect(); m.style.position = "fixed"; m.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 240)) + "px"; m.style.top = Math.min(r.bottom + 4, window.innerHeight - 320) + "px"; m.style.zIndex = 80;
  let escrito = "";
  const pinta = () => { const o = objEtq(clave); if(!o){ m.remove(); return; } const mias = o.etq || []; const act = etqActivas(); const f = limpiaEtq(escrito);
    // solo se sugieren las etiquetas en uso; las antiguas reaparecen si escribes su nombre
    const lista = datos.etiquetas.filter(e => mias.includes(e.nombre) || (f ? e.nombre.includes(f) : act.has(e.nombre)));
    m.innerHTML = `<input class="tgIn" placeholder="Nueva etiqueta y Enter…" />` + (lista.length ? lista.map(e => `<button data-t="${esc(e.nombre)}"><span class="tg" style="--e:${e.color}">${esc(e.nombre)}</span><span style="margin-left:auto">${mias.includes(e.nombre) ? "✓" : ""}</span></button>`).join("") : `<div class="aviso" style="padding:6px 10px">${f ? "Enter para crear «" + esc(f) + "»" : "Ninguna en uso. Escribe una y pulsa Enter."}</div>`);
    const inp = m.querySelector(".tgIn"); inp.value = escrito; inp.focus(); inp.setSelectionRange(escrito.length, escrito.length); inp.oninput = () => { escrito = inp.value; pinta(); };
    inp.onkeydown = (e) => { e.stopPropagation(); if(e.key === "Enter"){ const n = limpiaEtq(inp.value); if(!n) return; ponerEtq(clave, n, true); escrito = ""; guardar(); render(); pinta(); } if(e.key === "Escape") m.remove(); };
    m.querySelectorAll("[data-t]").forEach(b => b.onclick = (e) => { e.stopPropagation(); ponerEtq(clave, b.dataset.t); guardar(); render(); pinta(); }); };
  m.onclick = (e) => e.stopPropagation(); pinta();
  setTimeout(() => document.addEventListener("click", function fuera(e){ if(m.contains(e.target)) return; m.remove(); document.removeEventListener("click", fuera, true); }, true), 0);
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-etq]"); if(!b) return; e.preventDefault(); e.stopPropagation(); menuEtq(b, b.dataset.etq); }, true);
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-fband]"); if(a){ e.preventDefault(); e.stopPropagation(); bandejaEtq = a.dataset.fband || null; render(); return; }
  const n = e.target.closest("[data-fnota]"); if(n){ e.preventDefault(); e.stopPropagation(); notaEtq = n.dataset.fnota || null; renderNotas(); }
}, true);
function todosConEtq(){ return [...datos.bandeja, ...datos.tareas, ...datos.nodos, ...(datos.paginas||[])]; }
function renderEtiquetasAjustes(){
  const el = q("#ajEtiquetas"); if(!el || !datos) return;
  const act = etqActivas(); const sinUso = datos.etiquetas.filter(e => !act.has(e.nombre));
  el.innerHTML = (sinUso.length ? `<div class="acciones"><span class="aviso" style="flex:1">${sinUso.length} sin uso activo: no se sugieren al etiquetar.</span><button class="btn sec" id="bEtqLimpia">Eliminar las que no se usan</button></div>` : "") + (datos.etiquetas.length ? datos.etiquetas.map((e,i) => `<div class="espRow"><input type="color" value="${e.color}" data-ecol="${i}" title="Color" /><input type="text" value="${esc(e.nombre)}" data-enom="${i}" /><span class="aviso">${todosConEtq().filter(x => (x.etq||[]).includes(e.nombre)).length} usos</span><button class="btn rojo" data-edel="${i}" title="Eliminar etiqueta">✕</button></div>`).join("") : `<div class="aviso">Todavía no hay etiquetas. Créalas escribiendo #facturas al capturar algo, o con el botón «+ etiqueta» de cualquier entrada, nota, tarea o cuadro.</div>`);
  const bl = q("#bEtqLimpia"); if(bl) bl.onclick = () => { const snap = foto(); const fuera = new Set(sinUso.map(e => e.nombre)); for(const o of todosConEtq()) if(o.etq){ o.etq = o.etq.filter(t => !fuera.has(t)); if(!o.etq.length) delete o.etq; } datos.etiquetas = datos.etiquetas.filter(e => !fuera.has(e.nombre)); guardar(); render(); toast(fuera.size + " etiquetas eliminadas", snap); };
  el.querySelectorAll("[data-ecol]").forEach(x => x.onchange = () => { datos.etiquetas[+x.dataset.ecol].color = x.value; guardar(); render(); });
  el.querySelectorAll("[data-enom]").forEach(x => x.onchange = () => { const e = datos.etiquetas[+x.dataset.enom]; const n = limpiaEtq(x.value); if(!n || n === e.nombre || etiqueta(n)){ render(); return; } for(const o of todosConEtq()) if(o.etq) o.etq = o.etq.map(t => t === e.nombre ? n : t); e.nombre = n; guardar(); render(); });
  el.querySelectorAll("[data-edel]").forEach(x => x.onclick = () => { const e = datos.etiquetas[+x.dataset.edel]; const snap = foto(); for(const o of todosConEtq()) if(o.etq){ o.etq = o.etq.filter(t => t !== e.nombre); if(!o.etq.length) delete o.etq; } datos.etiquetas.splice(+x.dataset.edel, 1); if(bandejaEtq === e.nombre) bandejaEtq = null; if(notaEtq === e.nombre) notaEtq = null; guardar(); render(); toast("Etiqueta eliminada", snap); });
}


/* ---------- 3.2 · fechas límite y agenda ---------- */
function modoAgenda(){ let m = null; try{ m = localStorage.getItem("raiz.agmodo"); }catch(e){} if(m === "dia" || m === "semana" || m === "mes") return m; return window.matchMedia && matchMedia("(max-width:720px)").matches ? "dia" : "semana"; }
function parsePlazo(v){
  v = String(v||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); if(!v) return null; const h = hoy();
  if(v === "hoy") return h; if(v === "manana") return sumar(h, 1); if(v === "pasado") return sumar(h, 2);
  const ds = ["lunes","martes","miercoles","jueves","viernes","sabado","domingo"]; const k = ds.findIndex(d => d === v || (v.length >= 2 && d.startsWith(v)));
  if(k >= 0){ const n = (k - dow(h) + 7) % 7; return sumar(h, n); }
  let m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); if(m) return validaF(+m[1], +m[2], +m[3]);
  m = v.match(/^(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?$/);
  if(m){ let y = m[3] ? +m[3] : aFecha(h).getFullYear(); if(y < 100) y += 2000; let f = validaF(y, +m[2], +m[1]); if(f && !m[3] && f < h) f = validaF(y + 1, +m[2], +m[1]); return f; }
  m = v.match(/^(\d{1,2})$/);
  if(m){ const d = aFecha(h); let f = validaF(d.getFullYear(), d.getMonth() + 1, +m[1]); if(!f || f < h){ const d2 = new Date(d.getFullYear(), d.getMonth() + 1, 1); f = validaF(d2.getFullYear(), d2.getMonth() + 1, +m[1]); } return f; }
  return null;
}
function validaF(y, m, d){ const x = new Date(y, m - 1, d, 12); return (x.getFullYear() === y && x.getMonth() === m - 1 && x.getDate() === d) ? fechaStr(x) : null; }
/* «entregar planos >sábado» → título limpio + plazo */
function sacarPlazo(texto){ let plazo = null; const limpio = String(texto||"").replace(/(^|\s)>\s?([\p{L}\d\/.-]{1,12})(?=\s|$)/u, (mm, a, b) => { const f = parsePlazo(b); if(!f) return mm; plazo = f; return a; }).replace(/\s{2,}/g, " ").trim(); return { texto: limpio, plazo }; }
/* tareas pendientes de dentro de una matriz y cuántas siguen sin día */
function sinPlanificar(n){ const hojas = descendientes(n.id).filter(x => vivo(x) && x.estado !== "hecho" && !hijosVivos(x.id).some(h => h.estado !== "hecho")); const h = hoy(); return { tot: hojas.length, sin: hojas.filter(x => !agendadoEn(x.id, h)).length }; }
/* un límite solo avisa si queda algo sin colocar: una matriz, si le faltan tareas por planificar; una tarea, si no está puesta en ningún día */
let _clCache = null;
function conLimite(){
  if(_clCache) return _clCache; const out = []; const h = hoy();
  for(const n of datos.nodos){ if(!((n.tipo === "paso" || n.tipo === "cuadro") && n.plazo && n.estado !== "hecho" && vivo(n))) continue;
    const sp = sinPlanificar(n); if(sp.tot){ if(!sp.sin) continue; out.push({ ref: n.id, plazo: n.plazo, ini: n.inicio || "", sin: sp.sin }); } else { if(agendadoEn(n.id, h)) continue; out.push({ ref: n.id, plazo: n.plazo, ini: n.inicio || "" }); } }
  for(const t of datos.tareas) if(t.plazo && !t.hecho && !agendadoEn("tarea:" + t.id, h)) out.push({ ref: "tarea:" + t.id, plazo: t.plazo, ini: "" });
  out.sort((a,b) => a.plazo.localeCompare(b.plazo) || a.ref.localeCompare(b.ref)); _clCache = out; setTimeout(() => { _clCache = null; }, 0); return out;
}
function sinDe(ref){ const x = conLimite().find(y => y.ref === ref); return x && x.sin ? x.sin : 0; }
/* qué límites se avisan el día g: cada día de la semana previa al límite (o desde su «inicio»); vencidos, hoy */
function limitesDe(g){
  const h = hoy(); if(g < h) return [];
  return conLimite().filter(x => { if(!visibleRef(x.ref, g)) return false; if(x.plazo < h) return g === h; return g <= x.plazo && g >= (x.ini || sumar(x.plazo, -6)); }).map(x => x.ref);
}
/* el límite que manda sobre una tarea: el suyo o el de la matriz más cercana */
function limiteHeredado(ref){ let n = nodo(ref); if(!n || n.plazo) return null; n = n.padre ? nodo(n.padre) : null; while(n && (n.tipo === "paso" || n.tipo === "cuadro")){ if(n.plazo) return n.estado === "hecho" ? null : n.plazo; n = n.padre ? nodo(n.padre) : null; } return null; }
function limHeredTxt(ref, f){ const p = limiteHeredado(ref); if(!p) return ""; return ` · <span class="${f && f > p ? 'rojo' : ''}" title="Límite de la tarea matriz">límite ${DCORTO[dow(p)]} ${aFecha(p).getDate()}</span>`; }
function textoLimite(p){ const n = Math.round((aFecha(p) - aFecha(hoy())) / 864e5); if(n < 0) return "venció hace " + (-n) + (n === -1 ? " día" : " días"); if(n === 0) return "vence hoy"; if(n === 1) return "vence mañana"; return (n < 7 ? DIAS[dow(p)] : fechaCorta(p)) + " · quedan " + n + " días"; }
function nombreLimite(ref){ const i = refInfo(ref); const n = nodo(ref); return (n && n.tipo === "paso" && i.proy ? i.proy + " › " : "") + i.titulo; }
function tiraLimite(ref){ const i = refInfo(ref); if(!i) return ""; const venc = i.plazo < hoy(); const sin = sinDe(ref);
  return `<div class="pos tira lim ${venc ? 'venc' : ''}" draggable="true" data-ref="${esc(ref)}" data-desde="pool" style="--c:${i.c || colorEsp(i.esp)}" title="${esc((i.rutaTxt ? i.rutaTxt + " › " : "") + i.titulo)} · ${textoLimite(i.plazo)}${sin ? " · " + sin + " sin planificar" : ""}"><span class="ln">${venc ? '⚠ ' : ''}${esc(nombreLimite(ref))}</span><small>${venc ? 'vencida' : (i.plazo === hoy() ? 'hoy' : '→ ' + DCORTO[dow(i.plazo)] + ' ' + aFecha(i.plazo).getDate())}${sin ? ' · ' + sin + ' sin plan.' : ''}</small></div>`; }
function zonaLimites(g){ const ls = limitesDe(g); return ls.length ? `<div class="limZona"><div class="lz">⚑ Límites</div>${ls.map(tiraLimite).join("")}</div>` : ""; }
/* sin sugerencias del navegador en los campos de escritura */
document.addEventListener("focusin", (e) => { const t = e.target; if(t && t.matches && t.matches("input:not([type=date]):not([type=password]):not([type=checkbox]):not([type=color]):not([type=file]), textarea") && t.getAttribute("autocomplete") !== "off") t.setAttribute("autocomplete", "off"); }, true);


/* ---------- 3.3 · clip «Agendar»: solo lo marcado sale en Por hacer ---------- */
document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-clip]"); if(!b) return; e.preventDefault(); e.stopPropagation();
  const n = nodo(b.dataset.clip); if(!n) return; const snap = foto(); if(n.pin) delete n.pin; else n.pin = true;
  document.querySelectorAll(".menuPos").forEach(m => m.remove());
  guardar(); render(); toast(n.pin ? "📎 En Por hacer: " + n.titulo : "Quitada de Por hacer", snap); }, true);


/* ---------- 3.4 · el día como horario ---------- */
const HOR = { h0: 7, h1: 22, px: 1.2, paso: 10 };
function horaDe(f, ref){ const d = datos.agenda && datos.agenda[f]; return (d && d.horas && d.horas[ref]) || null; }
function fmtMin(m){ return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0"); }
function rangoTxt(q){ return fmtMin(q.ini) + "–" + fmtMin(q.ini + q.dur); }
function durTxt(d){ const h = Math.floor(d / 60), m = d % 60; return h ? (h + " h" + (m ? " " + m : "")) : (m + " min"); }
function ponerHora(f, ref, ini, dur){
  ini = Math.max(0, Math.min(23 * 60 + 50, Math.round(ini))); dur = Math.max(5, Math.min(24 * 60 - ini, Math.round(dur)));
  if(dondeEsta(ref, f) !== "hecho" && !agendar(f, ref, ini < 14 * 60 ? "manana" : "tarde")) return false;
  const d = diaEsc(f); d.horas = d.horas || {}; d.horas[ref] = { ini, dur }; return true;
}
/* «9-10:20» · «9:00 1h20» · «16:30 45» · «9» */
function parseHoraTxt(v){
  v = String(v || "").trim().toLowerCase().replace(/,/g, ".").replace(/\s+/g, " "); if(!v) return null;
  const hm = (a, b) => { const h = +a, m = b ? +b : 0; return (h > 23 || m > 59) ? null : h * 60 + m; };
  let m = v.match(/^(\d{1,2})(?:[:.h](\d{2}))?\s*(?:-|–|a|hasta)\s*(\d{1,2})(?:[:.h](\d{2}))?$/);
  if(m){ const a = hm(m[1], m[2]), b = hm(m[3], m[4]); if(a === null || b === null || b <= a) return null; return { ini: a, dur: b - a }; }
  m = v.match(/^(\d{1,2})(?:[:.](\d{2}))?(?: (.+))?$/); if(!m) return null;
  const a = hm(m[1], m[2]); if(a === null) return null; let dur = 60; const r = (m[3] || "").trim();
  if(r){ let x = r.match(/^(\d+(?:\.\d+)?)\s*h(?:oras?)?\s*(?:y\s*)?(\d{1,2})?\s*(?:m|min)?$/); if(x) dur = Math.round(parseFloat(x[1]) * 60) + (x[2] ? +x[2] : 0); else { x = r.match(/^(\d{1,3})\s*(?:m|min|minutos)?$/); if(!x) return null; dur = +x[1]; } }
  if(dur < 5) return null; return { ini: a, dur };
}
function horarioHtml(f, evs){
  const d = diaLeer(f); const base = HOR.h0 * 60, fin = HOR.h1 * 60; const Y = (m) => Math.round((m - base) * HOR.px);
  const its = [];
  for(const k of ["manana","tarde","sinhora","hecho"]) for(const r of (d[k] || [])){ const q = horaDe(f, r); if(!q || !visibleRef(r, f)) continue; its.push({ r, k, ini: q.ini, dur: q.dur }); }
  const sinHoraEv = evs.filter(e => !e.hora);
  for(const e of evs.filter(e => e.hora)){ const [a, b] = e.hora.split(":"); its.push({ ev: e, ini: (+a) * 60 + (+b || 0), dur: e.dur || 60 }); }
  for(const b of bloquesDe(f)) its.push({ blo: b, ini: b.ini, dur: b.dur });
  its.sort((a, b) => a.ini - b.ini || b.dur - a.dur);
  // carriles para lo que se solapa
  let grupo = [], finG = -1; const cerrar = () => { const carr = []; for(const x of grupo){ let c = carr.findIndex(t => t <= x.ini); if(c < 0){ c = carr.length; carr.push(0); } carr[c] = x.ini + Math.max(x.dur, 25); x.c = c; } for(const x of grupo) x.n = carr.length; grupo = []; };
  for(const x of its){ if(grupo.length && x.ini >= finG){ cerrar(); finG = -1; } grupo.push(x); finG = Math.max(finG, x.ini + Math.max(x.dur, 25)); } cerrar();
  const plan = its.filter(x => x.r && x.k !== "hecho").reduce((a, x) => a + x.dur, 0); const planAct = its.filter(x => x.blo).reduce((a, x) => a + x.dur, 0);
  let g = "";
  for(let hh = HOR.h0; hh <= HOR.h1; hh++) g += `<div class="hLin" style="top:${Y(hh * 60)}px"><span>${hh}:00</span></div>` + (hh < HOR.h1 ? `<div class="hLin med" style="top:${Y(hh * 60 + 30)}px"></div>` : "");
  for(const x of its){
    const top = Y(Math.max(base, x.ini)), alto = Math.max(22, Math.round(x.dur * HOR.px) - 2); const izq = 100 * x.c / x.n, an = 100 / x.n; const corto = alto < 46;
    const pos = `top:${top}px;height:${alto}px;left:calc(54px + (100% - 62px) * ${(izq / 100).toFixed(4)});width:calc((100% - 62px) * ${(an / 100).toFixed(4)} - 4px)`;
    if(x.ev){ g += `<div class="blk ev ${corto ? 'corto' : ''}" data-evento="${x.ev.fecha}" data-evid="${x.ev.id}" style="${pos}" title="${esc(x.ev.texto)} · ${rangoTxt(x)}"><div class="bh">${rangoTxt(x)}</div><div class="bt">${esc(x.ev.texto)}</div></div>`; continue; }
    if(x.blo){ const a = actividad(x.blo.act) || { nombre: "Actividad", color: "#8a877f" }; g += `<div class="blk act ${corto ? 'corto' : ''}" data-blo="${x.blo.id}" data-ini="${x.ini}" data-dur="${x.dur}" style="${pos};--c:${a.color}" title="${esc(a.nombre)} · ${rangoTxt(x)} · ${durTxt(x.dur)}"><div class="bh">${rangoTxt(x)} <span>· ${durTxt(x.dur)}</span></div><div class="bt">${esc(a.nombre)}</div><i class="rz" title="Estira para dar más o menos tiempo"></i></div>`; continue; }
    const i = refInfo(x.r); if(!i) continue;
    g += `<div class="pos blk ${x.k === 'hecho' ? 'hecho' : ''} ${corto ? 'corto' : ''}" draggable="true" data-ref="${esc(x.r)}" data-desde="${f}|${x.k}" data-ini="${x.ini}" data-dur="${x.dur}" style="${pos};--c:${i.c || colorEsp(i.esp)}" title="${esc(i.titulo)} · ${rangoTxt(x)} · ${durTxt(x.dur)}"><button class="chk ${x.k === 'hecho' ? 'on' : ''}" data-hchk="${esc(x.r)}" data-f="${f}" title="${x.k === 'hecho' ? 'Desmarcar' : 'Marcar hecha'}" aria-label="Hecha">✓</button><div class="bh">${rangoTxt(x)} <span>· ${durTxt(x.dur)}</span></div><div class="bt">${i.importante ? '★ ' : ''}${esc(i.titulo)}</div>${corto ? '' : `<div class="bm">${esc(i.proy || i.meta || "")}${limHeredTxt(x.r, f)}</div>`}${x.k === 'hecho' ? '' : '<i class="rz" title="Estira para dar más o menos tiempo"></i>'}</div>`;
  }
  if(f === hoy()){ const n = new Date(); const m = n.getHours() * 60 + n.getMinutes(); if(m >= base && m <= fin) g += `<div class="hAhora" style="top:${Y(m)}px"></div>`; }
  return `<div class="colAg horario"><div class="cabCol"><b>Horario</b><span>${plan || planAct ? [plan ? durTxt(plan) + " de tareas" : "", planAct ? durTxt(planAct) + " de actividades" : ""].filter(Boolean).join(" · ") : "arrastra aquí una tarea"}</span></div>${sinHoraEv.map(evt).join("")}<div class="hBot"><button class="suelta" data-suelta="${f}|sinhora">+ tarea suelta</button><button class="suelta" id="bMasAct">+ actividad</button><button class="suelta" id="bMasCita">+ cita</button><span>o doble toque en una hora</span></div><div class="hGrid" id="hGrid" data-f="${f}" style="height:${Y(fin) + 14}px">${g}<div class="hGuia" id="hGuia"></div></div></div>`;
}
let hAgarre = 0;
function instalarHorario(el, f){
  const grid = el.querySelector("#hGrid"); if(!grid) return; const guia = grid.querySelector("#hGuia"); const base = HOR.h0 * 60;
  const minDe = (clientY, off) => { const r = grid.getBoundingClientRect(); const m = base + (clientY - r.top - off) / HOR.px; return Math.max(base, Math.min(HOR.h1 * 60 - HOR.paso, Math.round(m / HOR.paso) * HOR.paso)); };
  el.querySelectorAll(".pos[data-ref]").forEach(p => p.addEventListener("dragstart", (e) => { hAgarre = p.classList.contains("blk") ? (e.clientY - p.getBoundingClientRect().top) : 12; }));
  grid.addEventListener("dragover", (e) => { e.preventDefault(); e.stopPropagation(); const m = minDe(e.clientY, hAgarre); guia.style.display = "block"; guia.style.top = Math.round((m - base) * HOR.px) + "px"; guia.textContent = fmtMin(m); });
  grid.addEventListener("dragleave", (e) => { if(!grid.contains(e.relatedTarget)) guia.style.display = "none"; });
  grid.addEventListener("drop", (e) => { e.preventDefault(); e.stopPropagation(); guia.style.display = "none"; const ref = e.dataTransfer.getData("text/plain"); if(!ref || !refInfo(ref)) return;
    const m = minDe(e.clientY, hAgarre); const q = horaDe(f, ref); const snap = foto(); if(!ponerHora(f, ref, m, q ? q.dur : 60)) return; guardar(); render(); toast(rangoTxt(horaDe(f, ref)), snap); });
  grid.querySelectorAll(".blk .rz").forEach(z => { const b = z.parentElement;
    z.addEventListener("click", (e) => e.stopPropagation());
    z.addEventListener("pointerdown", (e) => { if(e.pointerType !== "mouse") return; e.preventDefault(); e.stopPropagation(); b.draggable = false; z.setPointerCapture(e.pointerId); const ini = +b.dataset.ini; let dur = +b.dataset.dur; const y0 = e.clientY, d0 = dur;
      const mover = (ev) => { dur = Math.max(HOR.paso, Math.round((d0 + (ev.clientY - y0) / HOR.px) / HOR.paso) * HOR.paso); b.style.height = Math.max(22, Math.round(dur * HOR.px) - 2) + "px"; const bh = b.querySelector(".bh"); if(bh) bh.innerHTML = rangoTxt({ ini, dur }) + " <span>· " + durTxt(dur) + "</span>"; };
      const soltar = () => { z.removeEventListener("pointermove", mover); z.removeEventListener("pointerup", soltar); z.removeEventListener("pointercancel", soltar); b.draggable = true; if(dur === d0) return; const snap = foto(); if(b.dataset.blo){ const q = bloque(b.dataset.blo); if(q) q.dur = dur; } else ponerHora(f, b.dataset.ref, ini, dur); guardar(); render(); toast(durTxt(dur), snap); };
      z.addEventListener("pointermove", mover); z.addEventListener("pointerup", soltar); z.addEventListener("pointercancel", soltar); });
  });
  // actividades: mover con el ratón o el dedo; un toque abre su menú
  grid.querySelectorAll(".blk.act").forEach(b => { b.addEventListener("pointerdown", (e) => { b.dataset.tactil = e.pointerType !== "mouse" ? "1" : ""; if(e.pointerType !== "mouse") return; if(e.target.classList.contains("rz")) return; e.preventDefault(); b.setPointerCapture(e.pointerId); const q = bloque(b.dataset.blo); if(!q) return; const y0 = e.clientY, i0 = q.ini; let ini = i0, movido = false;
      const mover = (ev) => { if(Math.abs(ev.clientY - y0) > 4) movido = true; if(!movido) return; ini = Math.max(base, Math.min(HOR.h1 * 60 - HOR.paso, Math.round((i0 + (ev.clientY - y0) / HOR.px) / HOR.paso) * HOR.paso)); b.style.top = Math.round((ini - base) * HOR.px) + "px"; const bh = b.querySelector(".bh"); if(bh) bh.innerHTML = rangoTxt({ ini, dur: q.dur }) + " <span>· " + durTxt(q.dur) + "</span>"; };
      const soltar = () => { b.removeEventListener("pointermove", mover); b.removeEventListener("pointerup", soltar); b.removeEventListener("pointercancel", soltar); if(!movido){ menuBloque(q, b); return; } if(ini === i0) return; const snap = foto(); q.ini = ini; guardar(); render(); toast(rangoTxt(q), snap); };
      b.addEventListener("pointermove", mover); b.addEventListener("pointerup", soltar); b.addEventListener("pointercancel", soltar); });
    b.addEventListener("click", (e) => { e.stopPropagation(); if(b.dataset.tactil){ const q = bloque(b.dataset.blo); if(q) menuBloque(q, b); } }); });
  // arrastrar sobre un hueco vacío crea una actividad
  grid.addEventListener("pointerdown", (e) => { const tg = e.target; if(!(tg === grid || tg.classList.contains("hLin") || (tg.parentElement && tg.parentElement.classList.contains("hLin")))) return; if(e.button || e.pointerType !== "mouse") return; e.preventDefault(); grid.setPointerCapture(e.pointerId);
    const m0 = minDe(e.clientY, 0); let m1 = m0 + HOR.paso; const sel = document.createElement("div"); sel.className = "hSel"; grid.appendChild(sel);
    const pinta = () => { const a = Math.min(m0, m1), z = Math.max(m0, m1); sel.style.top = Math.round((a - base) * HOR.px) + "px"; sel.style.height = Math.max(4, Math.round((z - a) * HOR.px)) + "px"; sel.textContent = fmtMin(a) + "–" + fmtMin(z); };
    const mover = (ev) => { m1 = minDe(ev.clientY, 0); if(m1 === m0) m1 = m0 + HOR.paso; pinta(); }; pinta();
    const soltar = () => { grid.removeEventListener("pointermove", mover); grid.removeEventListener("pointerup", soltar); grid.removeEventListener("pointercancel", soltar); const a = Math.min(m0, m1), z = Math.max(m0, m1); if(z - a < 20){ sel.remove(); return; }
      elegirActividad(sel, (act) => { const snap = foto(); nuevoBloque(f, act.id, a, z - a); guardar(); render(); toast(act.nombre + " · " + fmtMin(a) + "–" + fmtMin(z), snap); }, () => sel.remove()); };
    grid.addEventListener("pointermove", mover); grid.addEventListener("pointerup", soltar); grid.addEventListener("pointercancel", soltar); });
  const vacio = (tg) => tg === grid || tg.classList.contains("hLin") || (tg.parentElement && tg.parentElement.classList.contains("hLin"));
  const aqui = (clientY) => { document.querySelectorAll(".hSel").forEach(x => x.remove()); const r = grid.getBoundingClientRect(); const m = Math.max(base, Math.min(HOR.h1 * 60 - 30, Math.floor((base + (clientY - r.top) / HOR.px) / 30) * 30));
    const sel = document.createElement("div"); sel.className = "hSel"; sel.style.top = Math.round((m - base) * HOR.px) + "px"; sel.style.height = Math.round(60 * HOR.px) + "px"; sel.textContent = fmtMin(m); grid.appendChild(sel);
    elegirActividad(sel, (act) => { sel.remove(); pedirHora(act.nombre, { ini: m, dur: 60 }, (ph) => { const snap = foto(); nuevoBloque(f, act.id, ph.ini, ph.dur); guardar(); render(); toast(act.nombre + " · " + rangoTxt(ph), snap); }); }, () => sel.remove(),
      (que) => { sel.remove(); if(que === "cita"){ nuevaCita(f, m); return; } const tt = (prompt("Tarea suelta") || "").trim(); if(!tt) return; pedirHora(tt, { ini: m, dur: 60 }, (ph) => { const snap = foto(); const esp = espacios().find(x => !ocultos.has(x.id)) || espacios()[0]; const ta = nuevaTarea(tt, esp.id); ponerHora(f, "tarea:" + ta.id, ph.ini, ph.dur); guardar(); render(); toast(ta.titulo + " · " + rangoTxt(ph), snap); }); }); };
  grid.addEventListener("dblclick", (e) => { if(!vacio(e.target)) return; e.preventDefault(); aqui(e.clientY); });
  let toque = null; grid.addEventListener("pointerup", (e) => { if(e.pointerType === "mouse" || !vacio(e.target)) { toque = null; return; } const n = { t: Date.now(), x: e.clientX, y: e.clientY }; if(toque && n.t - toque.t < 380 && Math.abs(n.x - toque.x) < 28 && Math.abs(n.y - toque.y) < 28){ toque = null; aqui(e.clientY); } else toque = n; });
  const bc = el.querySelector("#bMasCita"); if(bc) bc.onclick = (e) => { e.stopPropagation(); nuevaCita(f, horaSugerida(f)); };
  const ba = el.querySelector("#bMasAct"); if(ba) ba.onclick = (e) => { e.stopPropagation(); elegirActividad(ba, (act) => { pedirHora(act.nombre, { ini: horaSugerida(f), dur: 60 }, (ph) => { const snap = foto(); nuevoBloque(f, act.id, ph.ini, ph.dur); guardar(); render(); toast(act.nombre + " · " + rangoTxt(ph), snap); }); }); };
}

/* ---------- 3.5 · actividades: ocupan una hora con su color, no son tareas ---------- */
const COL_ACT = ["#e3b655","#eb9a62","#d9695a","#d16ba5","#a77bd8","#5b80d0","#3fb0c9","#5aa882","#7c9a3e","#8a877f"];
function actividades(){ return datos.actividades || (datos.actividades = []); }
function actividad(id){ return actividades().find(a => a.id === id); }
function bloques(){ return datos.bloques || (datos.bloques = []); }
function bloque(id){ return bloques().find(b => b.id === id); }
function bloquesDe(f){ return bloques().filter(b => b.fecha === f).sort((a, b) => a.ini - b.ini); }
function nuevoBloque(f, act, ini, dur){ const b = { id: uid("k"), fecha: f, act, ini, dur }; bloques().push(b); return b; }
function menuFlot(ancla, html){ document.querySelectorAll(".menuPos").forEach(m => m.remove()); const m = document.createElement("div"); m.className = "menuPos"; m.innerHTML = html; document.body.appendChild(m);
  const r = ancla.getBoundingClientRect(); m.style.left = Math.max(8, Math.min(r.left + window.scrollX + 60, window.scrollX + window.innerWidth - m.offsetWidth - 8)) + "px"; m.style.top = Math.min(r.bottom + window.scrollY + 4, window.scrollY + window.innerHeight - m.offsetHeight - 8) + "px"; m.onclick = (e) => e.stopPropagation(); m.onpointerdown = (e) => e.stopPropagation(); return m; }
function paletaHtml(sel){ return `<div class="sw">${COL_ACT.map(c => `<button data-col="${c}" class="${c === sel ? 'on' : ''}" style="background:${c}" title="${c}"></button>`).join("")}</div>`; }
function elegirActividad(ancla, alElegir, alCancelar, alTarea){
  let hecho = false; const fin = () => { if(!hecho && alCancelar) alCancelar(); };
  const m = menuFlot(ancla, (alTarea ? `<div class="t">¿Qué pones aquí?</div><button data-act="_tarea">+ Tarea suelta…</button><button data-act="_cita">+ Cita…</button><div class="t">Actividad</div>` : `<div class="t">¿Qué actividad?</div>`) + actividades().map(a => `<button data-act="${a.id}"><i class="pto" style="background:${a.color}"></i>${esc(a.nombre)}</button>`).join("") + `<button data-act="_nueva">+ Nueva actividad…</button>`);
  m.querySelectorAll("[data-act]").forEach(b => b.onclick = () => {
    if(b.dataset.act === "_tarea"){ hecho = true; m.remove(); alTarea(); return; }
    if(b.dataset.act === "_cita"){ hecho = true; m.remove(); alTarea("cita"); return; }
    if(b.dataset.act !== "_nueva"){ hecho = true; m.remove(); alElegir(actividad(b.dataset.act)); return; }
    const nombre = (prompt("Nombre de la actividad (correr, gimnasio, comer…)") || "").trim(); if(!nombre){ m.remove(); fin(); return; }
    m.classList.add("menuColor"); m.innerHTML = `<div class="t" style="padding:2px 2px 8px">Color para «${esc(nombre)}»</div>` + paletaHtml(null);
    m.querySelectorAll("[data-col]").forEach(c => c.onclick = () => { const a = { id: uid("a"), nombre, color: c.dataset.col }; actividades().push(a); hecho = true; m.remove(); alElegir(a); }); });
  setTimeout(() => document.addEventListener("click", () => { if(document.body.contains(m)){ m.remove(); } fin(); }, { once: true }), 0);
}
function menuBloque(q, ancla){
  const a = actividad(q.act) || { nombre: "Actividad", color: "#8a877f" };
  const m = menuFlot(ancla, `<div class="t">${esc(a.nombre)} · ${rangoTxt(q)}</div><button data-o="hora">Cambiar hora…</button><button data-o="color">Cambiar color…</button><button data-o="nombre">Cambiar nombre…</button><button data-o="del" style="color:var(--rojo)">Quitar del horario</button>`);
  m.querySelectorAll("[data-o]").forEach(b => b.onclick = () => { const o = b.dataset.o; const snap = foto();
    if(o === "hora"){ m.remove(); pedirHora(a.nombre, { ini: q.ini, dur: q.dur }, (ph) => { q.ini = ph.ini; q.dur = ph.dur; guardar(); render(); toast(rangoTxt(q), snap); }); }
    if(o === "nombre"){ m.remove(); const v = (prompt("Nombre de la actividad (cambia en todos los días)", a.nombre) || "").trim(); if(!v || !actividad(q.act)) return; actividad(q.act).nombre = v; guardar(); render(); }
    if(o === "del"){ m.remove(); datos.bloques = bloques().filter(x => x.id !== q.id); guardar(); render(); toast("Actividad quitada", snap); }
    if(o === "color"){ m.classList.add("menuColor"); m.innerHTML = `<div class="t" style="padding:2px 2px 8px">Color de «${esc(a.nombre)}» (cambia en todos los días)</div>` + paletaHtml(a.color); m.querySelectorAll("[data-col]").forEach(c => c.onclick = () => { m.remove(); if(actividad(q.act)) actividad(q.act).color = c.dataset.col; guardar(); render(); }); } });
  setTimeout(() => document.addEventListener("click", () => m.remove(), { once: true }), 0);
}
function tiraActividad(b){ const a = actividad(b.act) || { nombre: "Actividad", color: "#8a877f" }; return `<div class="tira act" style="--c:${a.color}" title="${esc(a.nombre)} · ${rangoTxt(b)}"><b>${fmtMin(b.ini)}</b> ${esc(a.nombre)}</div>`; }


/* ---------- 3.5.1 · ruleta de hora y duración (sin teclear) ---------- */
function horaSugerida(f){ let fin = 0; const d = diaLeer(f); for(const q of Object.values(d.horas || {})) fin = Math.max(fin, q.ini + q.dur); for(const b of bloquesDe(f)) fin = Math.max(fin, b.ini + b.dur); if(!fin) return 9 * 60; return Math.min(21 * 60, Math.ceil(fin / 5) * 5); }
function pedirHora(titulo, inicial, alGuardar){
  document.querySelectorAll(".rulVelo").forEach(x => x.remove()); document.querySelectorAll(".menuPos").forEach(x => x.remove());
  const AL = 40; const r5 = (n) => Math.round(n / 5) * 5; let ini = Math.min(23 * 60 + 55, r5(inicial.ini)), dur = Math.max(5, Math.min(12 * 60 + 55, r5(inicial.dur)));
  const rueda = (id, vals, sel, fmt) => `<div class="rueda" data-r="${id}"><div class="rPad"></div>${vals.map(v => `<div class="rIt ${v === sel ? 'on' : ''}" data-v="${v}">${fmt(v)}</div>`).join("")}<div class="rPad"></div></div>`;
  const horas = [...Array(24).keys()], mins = [...Array(12).keys()].map(x => x * 5), dh = [...Array(13).keys()]; const dd = (n) => String(n).padStart(2, "0");
  const v = document.createElement("div"); v.className = "rulVelo";
  v.innerHTML = `<div class="rulCard" role="dialog" aria-label="Hora y duración"><div class="rulTit">${esc(titulo || "")}</div>
    <div class="rulFila"><div class="rulGrupo"><label>Empieza</label><div class="rulRuedas">${rueda("h", horas, Math.floor(ini / 60), String)}<b>:</b>${rueda("m", mins, ini % 60, dd)}<i class="rulMarca"></i></div></div>
    <div class="rulGrupo"><label>Dura</label><div class="rulRuedas">${rueda("dh", dh, Math.floor(dur / 60), String)}<b>h</b>${rueda("dm", mins, dur % 60, dd)}<b>min</b><i class="rulMarca"></i></div></div></div>
    <div class="rulRes" id="rulRes"></div>
    <div class="rulRap">${[30, 45, 60, 90, 120].map(x => `<button data-dur="${x}">${durTxt(x)}</button>`).join("")}</div>
    <div class="rulBot"><button class="btn sec" data-x="no">Cancelar</button><button class="btn act" data-x="si">Guardar</button></div></div>`;
  document.body.appendChild(v);
  const R = {}; v.querySelectorAll(".rueda").forEach(r => R[r.dataset.r] = r);
  const valor = (r) => { const its = r.querySelectorAll(".rIt"); const k = Math.max(0, Math.min(its.length - 1, Math.round(r.scrollTop / AL))); return { k, v: +its[k].dataset.v, its }; };
  const poner = (r, val, suave) => { const its = [...r.querySelectorAll(".rIt")]; const k = Math.max(0, its.findIndex(x => +x.dataset.v === val)); r.scrollTo({ top: k * AL, behavior: suave ? "smooth" : "auto" }); };
  const leer = () => { ini = valor(R.h).v * 60 + valor(R.m).v; dur = valor(R.dh).v * 60 + valor(R.dm).v; for(const r of Object.values(R)){ const x = valor(r); x.its.forEach((e, n) => e.classList.toggle("on", n === x.k)); }
    const res = v.querySelector("#rulRes"); const ok = dur >= 5 && ini + dur <= 24 * 60; res.textContent = dur < 5 ? "Dale al menos 5 minutos" : ini + dur > 24 * 60 ? "Se pasa de medianoche" : fmtMin(ini) + " – " + fmtMin(ini + dur) + "  ·  " + durTxt(dur); res.classList.toggle("mal", !ok); v.querySelector('[data-x="si"]').disabled = !ok; };
  for(const r of Object.values(R)){ let tm = null; r.addEventListener("scroll", () => { clearTimeout(tm); tm = setTimeout(leer, 60); }); r.addEventListener("click", (e) => { const it = e.target.closest(".rIt"); if(it) poner(r, +it.dataset.v, true); }); }
  poner(R.h, Math.floor(ini / 60)); poner(R.m, ini % 60); poner(R.dh, Math.floor(dur / 60)); poner(R.dm, dur % 60); leer();
  v.querySelectorAll("[data-dur]").forEach(b => b.onclick = () => { const x = +b.dataset.dur; poner(R.dh, Math.floor(x / 60), true); poner(R.dm, x % 60, true); });
  const cerrar = () => v.remove();
  v.addEventListener("click", (e) => { if(e.target === v) cerrar(); });
  v.querySelector('[data-x="no"]').onclick = cerrar;
  v.querySelector('[data-x="si"]').onclick = () => { leer(); if(dur < 5 || ini + dur > 24 * 60) return; cerrar(); alGuardar({ ini, dur }); };
}


/* ---------- 3.5.2 · sin columna «Hecho»: casilla en la propia tarea; lo pendiente se arrastra solo ---------- */
document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-hchk]"); if(!b) return; e.preventDefault(); e.stopPropagation();
  const ref = b.dataset.hchk, f = b.dataset.f; const snap = foto(); const era = dondeEsta(ref, f) === "hecho";
  if(era){ const q = horaDe(f, ref); if(!agendar(f, ref, q ? (q.ini < 14 * 60 ? "manana" : "tarde") : "sinhora")) return; }
  else { autoCerrado = null; if(!agendar(f, ref, "hecho")) return; }
  const i = refInfo(ref); guardar(); render(); toast(era ? "Desmarcada" : "Hecha: " + (i ? i.titulo : ""), snap); autoCerrado = null; }, true);
function vieneTxt(g){ const n = Math.round((aFecha(hoy()) - aFecha(g)) / 864e5); return n === 1 ? "de ayer" : "del " + DCORTO[dow(g)] + " " + aFecha(g).getDate(); }
/* lo que quedó sin hacer en días pasados pasa a hoy, sin hora, para reasignarlo */
function arrastrarPendientes(){
  const h = hoy(); let n = 0;
  for(let k = 30; k >= 1; k--){ const g = sumar(h, -k); if(!datos.agenda[g]) continue;
    for(const x of pendientesDia(g)){
      if(x.ref.startsWith("tarea:")){ const t = tarea(x.ref.slice(6)); if(t && t.rep) continue; }
      const d = datos.agenda[g]; d.movido = d.movido || {};
      if(dondeEsta(x.ref, h)){ d.movido[x.ref] = h; n++; continue; }
      if(!agendar(h, x.ref, "sinhora")) continue; const dh = diaEsc(h); dh.arrastre = dh.arrastre || {}; dh.arrastre[x.ref] = g; n++; } }
  if(n) guardar();
  return n;
}


/* ---------- 3.5.5 · sin pestaña Calendario: las citas se crean y se editan en la Agenda ---------- */
function hhmm(m){ return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
function nuevaCita(f, ini){ const tx = (prompt("Cita (reunión, visita de obra, médico…)") || "").trim(); if(!tx) return;
  pedirHora(tx, { ini, dur: 60 }, (ph) => { const snap = foto(); datos.eventos.push({ id: uid("ev"), fecha: f, texto: tx, hora: hhmm(ph.ini), dur: ph.dur }); guardar(); render(); toast("Cita · " + rangoTxt(ph), snap); }); }
function menuCita(ev, ancla){
  const q = ev.hora ? { ini: (+ev.hora.split(":")[0]) * 60 + (+ev.hora.split(":")[1] || 0), dur: ev.dur || 60 } : null;
  const m = menuFlot(ancla, `<div class="t">Cita · ${esc(ev.texto).slice(0, 40)}${q ? " · " + rangoTxt(q) : ""}</div><button data-o="hora">${q ? "Cambiar hora…" : "Poner hora…"}</button><button data-o="nombre">Cambiar nombre…</button><button data-o="del" style="color:var(--rojo)">Borrar la cita</button>`);
  m.querySelectorAll("[data-o]").forEach(b => b.onclick = () => { const o = b.dataset.o; m.remove(); const snap = foto();
    if(o === "hora") pedirHora(ev.texto, q || { ini: horaSugerida(ev.fecha), dur: 60 }, (ph) => { ev.hora = hhmm(ph.ini); ev.dur = ph.dur; guardar(); render(); toast(rangoTxt(ph), snap); });
    if(o === "nombre"){ const v = (prompt("Nombre de la cita", ev.texto) || "").trim(); if(!v) return; ev.texto = v; guardar(); render(); }
    if(o === "del"){ datos.eventos = datos.eventos.filter(x => x.id !== ev.id); guardar(); render(); toast("Cita borrada", snap); } });
  setTimeout(() => document.addEventListener("click", () => m.remove(), { once: true }), 0);
}


/* ---------- 3.5.6 · tira de la semana en el Día: L M X J V S D con su número ---------- */
function tiraSemana(f){ const l = lunesDe(f), h = hoy(); const L = ["L","M","X","J","V","S","D"]; const enSem = h >= l && h <= sumar(l, 6);
  return `<div class="semTira"><button class="fl" data-sem="-1" title="Semana anterior" aria-label="Semana anterior">‹</button>` + L.map((x, k) => { const g = sumar(l, k); const p = planDe(g); const pend = p.filter(y => y.franja !== "hecho").length;
    return `<button class="d ${g === f ? 'sel' : ''} ${g === h ? 'hoy' : ''} ${k >= 5 ? 'finde' : ''}" data-irdia="${g}" title="${mayus(fechaLarga(g))}"><small>${x}</small><b>${aFecha(g).getDate()}</b><i class="${pend ? 'on' : (p.length ? 'ok' : '')}"></i></button>`; }).join("") +
    `<button class="fl" data-sem="1" title="Semana siguiente" aria-label="Semana siguiente">›</button>${enSem && f === h ? "" : `<button class="hoyB" data-sem="0">Hoy</button>`}</div>`; }
