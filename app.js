'use strict';
// Solo código: ningún dato de la operación debe escribirse en este archivo.
const $=i=>document.getElementById(i),E=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ARCH=['focos','operativa_bi','novedades_jt','inventario_liquidos','temas','contratos','historia'],K='agenda-refineria';
let D={},C=null;
const hoy=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const fe=s=>s?s.split('-').reverse().join('-'):'sin fecha',num=(v,d)=>v==null?'–':v.toLocaleString('es-CL',{useGrouping:'always',minimumFractionDigits:d??0,maximumFractionDigits:d??2});
const dias=s=>Math.round((Date.parse(hoy())-Date.parse(s))/864e5);
const leerSesion=()=>{for(const s of [sessionStorage,localStorage])try{const v=JSON.parse(s.getItem(K));if(v)return v}catch{}return null};
const borrar=()=>{for(const s of [sessionStorage,localStorage])try{s.removeItem(K)}catch{}};
async function bajar(n){const r=await fetch(`https://api.github.com/repos/${C.repo}/contents/datos/${n}.json`,{headers:{Authorization:'Bearer '+C.token,Accept:'application/vnd.github.raw+json'},cache:'no-store'});
 if(!r.ok)throw Error(r.status==401?'El token no es válido o venció.':r.status==404?`No se encontró datos/${n}.json. Revisa el repositorio y los permisos del token.`:`GitHub respondió ${r.status}. Intenta de nuevo.`);return r.json()}
const tabla=(cab,filas)=>`<table><thead><tr>${cab.map(c=>`<th>${E(c)}</th>`).join('')}</tr></thead><tbody>${filas.map(f=>`<tr>${f.map((c,i)=>{const o=c&&typeof c=='object'?c:{t:c};return `<td data-l="${E(cab[i])}"${o.hot?' class="hot"':''}>${o.b?`<button type="button" class="lk" data-tk="${E(o.b)}">${E(o.t)}</button>`:E(o.t===''||o.t==null?'–':o.t)}${o.s?`<small>${E(o.s)}</small>`:''}</td>`}).join('')}</tr>`).join('')}</tbody></table>`;
const lista=a=>a?.length?`<ul>${a.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:'<p class="sub">Sin registros.</p>';
const barras=a=>{const m=Math.max(1,...a.map(x=>x.v));return a.map(x=>`<div class="barra${x.v==m?' max':''}"><span>${E(x.n)}</span><progress max="${m}" value="${x.v}"></progress><strong>${num(x.v)}${x.u?' '+E(x.u):''}</strong></div>`).join('')};
const fuente=x=>`<p class="sub">Fuente: ${E(x.fuente?.asunto||'sin registro')}${x.fuente?.recibido?`, recibido el ${E(x.fuente.recibido)}`:''}</p>`;
// Se espera el dato de ayer o de hoy; más antiguo se avisa.
const aviso=(f,n)=>!f?`<p class="viejo">${n}: todavía no se ha cargado ningún informe.</p>`:dias(f)>1?`<p class="viejo">${n}: los datos son del ${fe(f)}, hace ${dias(f)} días.</p>`:'';
const EST={cumple:'Cumple',atencion:'Atención',bajo:'Bajo programa',sin_programa:'Sin programa'};
function tendencia(){const h=(D.historia.dias||[]).filter(x=>x.catodos_real!=null).slice(-30);if(h.length<2)return `<p class="sub">La tendencia aparecerá cuando haya al menos dos días cargados.</p>`;
 const v=h.flatMap(x=>[x.catodos_real,x.catodos_programa]).filter(x=>x!=null),mx=Math.max(...v)*1.1,X=i=>40+i/(h.length-1)*740,Y=n=>150-n/mx*130,p=k=>h.map((x,i)=>x[k]==null?'':`${X(i)},${Y(x[k])}`).filter(Boolean).join(' ');
 return `<svg viewBox="0 0 800 180" role="img" aria-label="Cátodos diarios frente al programa"><polyline class="m" points="${p('catodos_programa')}"/><polyline class="l" points="${p('catodos_real')}"/><text x="40" y="172">${fe(h[0].fecha)}</text><text x="780" y="172" text-anchor="end">${fe(h.at(-1).fecha)}</text></svg><p class="sub">Línea continua: cátodos reales del día. Línea segmentada: programa. Une solo los días cargados.</p>`}
// Tendencia de líquidos: últimos 10 informes. Un día sin informe corta la línea; no se interpola.
const TOT='Total estanques',ult=()=>(D.inventario_liquidos.historial||[]).slice(-10);
function puntos(n){const I=D.inventario_liquidos.items||[];return ult().map(h=>{const w=h.valores||{},a=n==TOT?I.map(i=>w[i.nombre]):[w[n]];return {f:h.fecha,v:a.some(x=>x==null)?null:a.reduce((s,x)=>s+x,0)}}).filter(x=>x.v!=null)}
function verTendencia(n){const I=D.inventario_liquidos.items||[],it=I.find(i=>i.nombre==n),P=puntos(n),cap=n==TOT?(I.every(i=>i.capacidad)?I.reduce((s,i)=>s+i.capacidad,0):null):it?.capacidad,u=(it||I[0])?.unidad||'';if(P.length<2)return;
 const dia=s=>Date.parse(s)/864e5,a=dia(P[0].f),z=dia(P.at(-1).f),vs=P.map(p=>p.v),lo=Math.min(0,...vs),hi=Math.max(cap||0,...vs)*1.12||1,X=f=>50+(dia(f)-a)/(z-a)*710,Y=v=>250-(v-lo)/(hi-lo)*220,c=s=>fe(s).slice(0,5),
 mn=P.reduce((x,p)=>p.v<x.v?p:x),mx=P.reduce((x,p)=>p.v>x.v?p:x),faltan=[];for(let d=a+1;d<z;d++){const s=new Date(d*864e5).toISOString().slice(0,10);if(!P.some(p=>p.f==s))faltan.push(c(s))}
 const linea=P.map((p,i)=>`${i&&dia(p.f)-dia(P[i-1].f)==1?'L':'M'}${X(p.f)} ${Y(p.v)}`).join('');
 $('tend').innerHTML=`<div class="cab"><h2 id="tend-t">${E(n)}: últimos ${P.length} informes</h2><button type="button" data-cerrar>Cerrar</button></div>
 <div class="ops">${[...I.map(i=>i.nombre),TOT].map(x=>`<button type="button" data-tk="${E(x)}" aria-pressed="${x==n}">${E(x)}</button>`).join('')}</div>
 <p>Último: <strong>${num(P.at(-1).v,1)} ${E(u)}</strong> el ${c(P.at(-1).f)}${cap?`, ${num(P.at(-1).v/cap*100,0)}% de ${num(cap)} ${E(u)}`:''}. Mínimo: ${num(mn.v,1)} el ${c(mn.f)}. Máximo: ${num(mx.v,1)} el ${c(mx.f)}.</p>
 <div class="graf"><svg viewBox="0 0 800 290" role="img" aria-label="Volumen de ${E(n)} en los últimos ${P.length} informes"><line class="eje" x1="30" x2="780" y1="${Y(0)}" y2="${Y(0)}"/><text x="24" y="${Y(0)+4}" text-anchor="end">0</text>${cap?`<line class="m" x1="30" x2="780" y1="${Y(cap)}" y2="${Y(cap)}"/><text x="24" y="${Y(cap)+4}" text-anchor="end">${num(cap)}</text>`:''}<path class="l" d="${linea}"/>${P.map(p=>`<circle cx="${X(p.f)}" cy="${Y(p.v)}" r="5"/><text class="val" x="${X(p.f)}" y="${Y(p.v)-11}" text-anchor="middle">${num(p.v,1)}</text><text x="${X(p.f)}" y="282" text-anchor="middle">${c(p.f)}</text>`).join('')}</svg></div>
 <p class="sub">Volumen en ${E(u)}.${cap?' Línea segmentada: capacidad.':''}${faltan.length?` Sin informe: ${faltan.join(' y ')}.`:''}</p>
 ${tabla(['Fecha','Volumen','Nivel','Cambio desde el informe anterior'],P.map((p,i)=>{const d=i?p.v-P[i-1].v:null;return [fe(p.f),`${num(p.v,1)} ${u}`,cap?`${num(p.v/cap*100,0)}%`:'',d==null?'':`${d>0?'+':''}${num(d,1)} ${u}`]}).reverse())}`;
 if(!$('tend').open)$('tend').showModal();const g=$('tend').querySelector('.graf');g.scrollLeft=g.scrollWidth;$('tend').querySelector('[aria-pressed=true]').focus({preventScroll:true})}
function inicio(){const o=D.operativa_bi,j=D.novedades_jt,l=D.inventario_liquidos,I=o.indicadores||[],c=I.find(i=>i.id=='catodos')?.dia,d=c&&c.programa?(c.real/c.programa-1)*100:null;
 const T=D.temas.temas||[],hit=(D.contratos.hitos||[]).filter(h=>h.fecha>=hoy()).slice(0,4);
 return `<h1>${d==null?'Resumen del día':`Cátodos del ${fe(o.fecha_datos).slice(0,5)}: ${num(Math.abs(d),0)}% ${d<0?'bajo':'sobre'} el programa`}</h1>
 ${aviso(o.fecha_datos,'Operativa BI')}${aviso(j.fecha_turno,'Novedades JT')}${aviso(l.fecha_datos,'Inventario de líquidos')}
 <div class="kp">${I.filter(i=>i.destacado).map(i=>`<div>${E(i.nombre)}, día<b class="${i.dia.estado=='bajo'?'hot':''}">${num(i.dia.real)} ${E(i.unidad)}</b><span class="sub">Programa ${num(i.dia.programa)} ${E(i.unidad)}</span></div>`).join('')}</div>
 <div class="dos"><section><h2>Último turno</h2><p class="sub">Turno ${E(j.turno||'–')} del ${fe(j.fecha_turno)}, grupo ${E(j.grupo||'–')}. JT ${E(j.jefe_turno||'–')}</p>${barras((j.cortocircuitos||[]).map(x=>({n:x.circuito,v:x.cantidad})))}<p class="sub">Cortocircuitos por circuito. Total: ${num((j.cortocircuitos||[]).reduce((a,x)=>a+x.cantidad,0))}</p></section>
 <section><h2>Inventario de líquidos</h2><p class="sub">Datos al ${fe(l.fecha_datos)}</p>${l.items?.length?tabla(['Punto','Volumen','Situación'],l.items.map(x=>[puntos(x.nombre).length>1?{t:x.nombre,b:x.nombre}:x.nombre,`${num(x.valor)} ${x.unidad}`,{t:x.minimo!=null&&x.valor<x.minimo?'Bajo el mínimo':x.maximo!=null&&x.valor>x.maximo?'Sobre el máximo':x.minimo!=null||x.maximo!=null?'En rango':x.capacidad?`${num(x.valor/x.capacidad*100,0)}% de la capacidad`:'Sin límites informados',hot:(x.minimo!=null&&x.valor<x.minimo)||(x.maximo!=null&&x.valor>x.maximo)}])):'<p>Pendiente de la primera carga.</p>'}${ult().length>1?`<p class="sub">Haz clic en un estanque para ver su tendencia de los últimos ${ult().length} informes.</p>`:''}${fuente(l)}</section>
 <section><h2>Novedades</h2>${lista(j.novedades)}</section><section><h2>Queda para el turno siguiente</h2>${lista(j.pendientes)}</section>
 <section><h2>Equipos fuera de servicio: ${(j.equipos_fuera||[]).length}</h2>${lista(j.equipos_fuera)}${fuente(j)}</section><section><h2>Próximos hitos</h2>${hit.length?tabla(['Fecha','Hito'],hit.map(h=>[{t:fe(h.fecha),hot:h.fecha==hoy()},h.actividad])):'<p class="sub">Sin hitos próximos.</p>'}</section></div>
 <section><h2>Resultados frente al programa</h2><p class="sub">Real / programa. Datos del ${fe(o.fecha_datos)}</p>${tabla(['Indicador','Día','Mes','Año'],I.map(i=>[`${i.nombre} (${i.unidad})`,...['dia','mes','anio'].map(k=>({t:`${num(i[k].real)} / ${num(i[k].programa)}`,s:EST[i[k].estado],hot:i[k].estado=='bajo'}))]))}${fuente(o)}</section>
 <section><h2>Tendencia de cátodos</h2>${tendencia()}</section>
 <section><h2>${T.length} temas abiertos</h2>${barras((D.focos.focos||[]).map(f=>({n:f.nombre,v:T.filter(t=>t.foco==f.id).length})).filter(x=>x.v))}<p class="sub">Leídos el ${fe(D.temas.actualizado)}</p></section>
 ${[...(o.observaciones||[]),...(j.observaciones||[]),...(l.observaciones||[])].length?`<section><h2>Por validar</h2>${lista([...(o.observaciones||[]),...(j.observaciones||[]),...(l.observaciones||[])])}</section>`:''}`}
function foco(f){const T=(D.temas.temas||[]).filter(t=>t.foco==f.id),m=T.filter(t=>t.mio),q=D.contratos,cont=f.id=='contratos';
 const tb=a=>tabla(['Código','Actividad','Contacto','Estado'],a.map(t=>[t.codigo||'Tarea',t.actividad,t.contacto,{t:t.estado,s:t.desde?'desde '+t.desde:'',hot:t.prioritario}]));
 return `<h1>${E(f.nombre)}</h1><p>${E(f.descripcion||'')}</p>${f.enlace&&/^https:\/\//.test(f.enlace)?`<p><a class="hot" href="${E(f.enlace)}" rel="noopener noreferrer" target="_blank">${E(f.enlace_texto||'Abrir')}</a></p>`:''}
 ${cont?`<section><h2>${E(q.titulo)}</h2>${lista(q.resumen)}${tabla(['Fecha','Actividad','Situación'],(q.hitos||[]).map(h=>[fe(h.fecha),h.actividad,{t:h.fecha<hoy()?'Fecha cumplida':h.fecha==hoy()?'Hoy':'Programado',hot:h.fecha==hoy()}]))}${fuente(q)}</section>`:''}
 ${m.length?`<section><h2>Depende de mí: ${m.length}</h2>${tb(m)}</section>`:''}${T.length>m.length?`<section><h2>Esperando a terceros: ${T.length-m.length}</h2>${tb(T.filter(t=>!t.mio))}</section>`:''}${!T.length&&!cont&&!f.enlace?'<p class="sub">Sin temas abiertos.</p>':''}`}
function pintar(){if($('tend').open)$('tend').close();const F=D.focos.focos||[],h=location.hash.slice(1),f=F.find(x=>x.id==h);
 $('tabs').innerHTML=[{id:'inicio',nombre:'Inicio'},...F].map(x=>`<a href="#${E(x.id)}"${x.id==(f?f.id:'inicio')?' aria-current="page"':''}>${E(x.nombre)}</a>`).join('');$('vista').innerHTML=f?foco(f):inicio();scrollTo(0,0)}
async function cargar(){$('estado').textContent='Cargando…';const r=await Promise.all(ARCH.map(bajar));D=Object.fromEntries(ARCH.map((n,i)=>[n,r[i]]));$('acceso').hidden=true;$('salir').hidden=$('recargar').hidden=false;pintar();$('estado').textContent='Vista cargada a las '+new Date().toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'})}
const pedir=m=>{$('acceso').hidden=false;$('error').textContent=m||'';$('estado').textContent='';if(C)$('repo').value=C.repo};
$('acceso').onsubmit=async e=>{e.preventDefault();C={repo:$('repo').value.trim(),token:$('token').value.trim()};try{await cargar();borrar();($('recordar').checked?localStorage:sessionStorage).setItem(K,JSON.stringify(C));$('token').value=''}catch(x){pedir(x.message)}};
$('recargar').onclick=()=>cargar().catch(x=>{$('estado').textContent=x.message});
$('salir').onclick=()=>{borrar();location.hash='';location.reload()};
$('vista').onclick=e=>{const b=e.target.closest('tr')?.querySelector('[data-tk]');if(b)verTendencia(b.dataset.tk)};
$('tend').onclick=e=>{const b=e.target.closest('[data-tk]');if(b)verTendencia(b.dataset.tk);else if(e.target==$('tend')||e.target.closest('[data-cerrar]'))$('tend').close()};
addEventListener('hashchange',()=>D.focos&&pintar());
C=leerSesion();C?cargar().catch(x=>pedir(x.message)):pedir();
