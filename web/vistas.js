import { ESTADOS, hoy, nombre, ordenReciente, resumen, sumarDias, tendencias } from './reglas.js';

const iconos = {
  onda: '<path d="M3 10v4m4-7v10m5-14v18m5-14v10m4-7v4"/>',
  inicio: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  bitacora: '<path d="M5 4h14a1 1 0 0 1 1 1v15H6a3 3 0 0 1 0-6h14M6 4a3 3 0 0 0-3 3v10M8 8h8m-8 3h5"/>',
  equipo: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M16 3.2a4 4 0 0 1 0 7.6"/><circle cx="9" cy="7" r="4"/>',
  reportes: '<path d="M3 3v18h18M8 16v-4m5 4V8m5 8V5"/>',
  ajustes: '<path d="m10 3-.7 2.2-2 .9-2.1-.9L3 7.4l.9 2.1-.9 2v2.9l2.2.7.9 2-.9 2.1L7.4 21l2.1-.9 2 .9h2.9l.7-2.2 2-.9 2.1.9 1.8-2.2-.9-2.1.9-2v-2.9l-2.2-.7-.9-2 .9-2.1L16.6 3l-2.1.9-2-.9z"/><circle cx="12" cy="12" r="3"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  flecha: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  salir: '<path d="M7 17 17 7M7 7h10v10"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  alerta: '<path d="m10.3 4.3-8 14A1.7 1.7 0 0 0 3.8 21h16.4a1.7 1.7 0 0 0 1.5-2.7l-8-14a2 2 0 0 0-3.4 0ZM12 9v4m0 4h.01"/>',
  mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8"/>',
  buscar: '<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>',
  filtro: '<path d="M4 7h16M7 12h10m-7 5h4"/><circle cx="8" cy="7" r="2" fill="currentColor" stroke="none"/><circle cx="14" cy="12" r="2" fill="currentColor" stroke="none"/>',
  editar: '<path d="m15 5 4 4M4 20l4-.9L20 7a2.8 2.8 0 0 0-4-4L4 15z"/>',
  borrar: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13m-8 3v7m4-7v7"/>',
  cerrar: '<path d="m6 6 12 12M18 6 6 18"/>',
  descarga: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  subida: '<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',
  compartir: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/>',
  imprime: '<path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zm12-2h.01"/>',
  caja: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v12h14V8m-9 4h4"/>',
  chispa: '<path d="m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2L12 2z"/>'
};
export const icono = (tipo, clase = '') => `<svg class="ico ${clase}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconos[tipo] || ''}</svg>`;
export const h = valor => String(valor ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const paginas = { inicio: 'Inicio', bitacora: 'Bitácora', equipo: 'Equipo', reportes: 'Reportes', ajustes: 'Ajustes' };
const etiquetaEstado = { Pendiente: 'pendiente', Cubierto: 'cubierto', 'Sin cubrir': 'sin-cubrir' };

export const boton = (texto, accion, ico, clase = 'secondary', extra = '') =>
  `<button type="button" class="btn ${clase}" data-action="${accion}" ${extra}>${ico ? icono(ico) : ''}${texto}</button>`;
export const enlace = (texto, vista, ico = 'flecha', clase = 'link', extra = '') =>
  `<a class="btn ${clase}" href="#${vista}" ${extra}>${texto}${icono(ico)}</a>`;
export const estado = valor => `<span class="pill ${etiquetaEstado[valor]}"><i></i>${valor}</span>`;
export const fechaCorta = fecha => new Intl.DateTimeFormat('es-CO', {day:'numeric', month:'short', timeZone:'UTC'}).format(new Date(fecha + 'T00:00:00Z'));
export const fechaLarga = fecha => new Intl.DateTimeFormat('es-CO', {weekday:'long', day:'numeric', month:'long', timeZone:'UTC'}).format(new Date(fecha + 'T00:00:00Z'));
export const mesLargo = mes => new Intl.DateTimeFormat('es-CO', {month:'long', year:'numeric', timeZone:'UTC'}).format(new Date(mes + '-01T00:00:00Z'));
export const horas = m => m % 60 === 0 ? `${m / 60} h` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
export const opciones = (items, sel = '', vacio = '', incluirArchivados = false) =>
  (vacio ? `<option value="">${vacio}</option>` : '') + items.filter(p => incluirArchivados || !p.archivado || p.id === sel)
    .map(p => `<option value="${h(p.id)}" ${p.id === sel ? 'selected' : ''}>${h(p.nombre)}${p.archivado ? ' (archivado)' : ''}</option>`).join('');
export const opcionesTexto = (items, sel, vacio = '') => opciones(items.map(nombre => ({ id:nombre, nombre })), sel, vacio);
const avatar = (persona, i = 0) => `<span class="avatar tono-${i % 4}" aria-hidden="true">${h(persona.split(' ').slice(0, 2).map(p => p[0]).join('').toUpperCase())}</span>`;

export function shell() {
  return `<a class="skip" href="#contenido">Saltar al contenido</a>
  <aside class="sidebar">
    <a class="brand" href="#inicio"><span class="brand-mark">${icono('onda')}</span><span><strong>onda<span>viva</span></strong><small>RADIO DIGITAL</small></span></a>
    <div class="rail-label">ESPACIO DE TRABAJO</div>
    <nav aria-label="Navegación principal">${Object.entries(paginas).map(([id, texto]) => `<a class="nav-link" href="#${id}" data-nav="${id}">${icono(id)}<span>${texto}</span></a>`).join('')}</nav>
    <div class="rail-foot">
      <div class="sample" id="demo-indicator" hidden><i></i> Datos de ejemplo</div>
      <div class="operator"><span class="operator-icon">${icono('mic')}</span><span><strong>Coordinación</strong><small>Cabina Onda Viva</small></span></div>
    </div>
  </aside>
  <div class="workspace">
    <header class="topbar"><div class="crumb"><strong class="mobile-brand">${icono('onda')} Onda Viva</strong><span class="desktop-crumb">Cabina</span><span class="slash">/</span><strong id="vista-actual">Inicio</strong></div><span class="today">${icono('calendario')} <span id="fecha-actual"></span></span><button class="btn primary top-new" type="button" data-action="nuevo">${icono('mas')} <span>Nuevo relevo</span></button></header>
    <main class="content" id="contenido" tabindex="-1"><div id="vista"></div></main>
    <footer class="foot"> <span>${icono('onda')} Onda Viva</span><span>Bitácora de relevos · Web Challenge 2026</span></footer>
  </div>
  <dialog id="editor" aria-labelledby="dialog-title"></dialog>
  <dialog id="confirmar" aria-labelledby="confirm-title"></dialog>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <input id="archivo" type="file" accept=".json,application/json" hidden>
  <div id="imprimible" class="print-only"></div>`;
}

export function encabezado(titulo, texto, acciones = '') {
  return `<div class="page-heading"><div><h1>${titulo}</h1><p>${texto}</p></div><div class="page-actions">${acciones}</div></div>`;
}

function vacioVista(titulo, texto, accion = '') {
  return `<div class="empty"><span class="empty-icon">${icono('onda')}</span><strong>${titulo}</strong><p>${texto}</p>${accion}</div>`;
}

export function metricas(r) {
  const cards = [
    ['bitacora', 'Relevos registrados', r.total, 'lavanda'],
    ['check', 'Relevos cubiertos', r.cubiertos, 'menta'],
    ['alerta', 'Por resolver', r.pendientes, 'ambar'],
    ['reloj', 'Horas cubiertas', horas(r.totalMinutos), 'azul']
  ];
  return `<div class="metrics">${cards.map(([ico, label, value, color]) => `<article class="metric"><span class="metric-icon ${color}">${icono(ico)}</span><span class="metric-label">${label}</span><strong>${value}</strong></article>`).join('')}</div>`;
}

export function alertas(datos, fecha) {
  return datos.relevos.filter(r => r.estado === 'Pendiente' && (r.fecha === fecha || r.fecha === sumarDias(fecha, 1)))
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.inicio.localeCompare(b.inicio));
}

export function inicio(datos, fecha) {
  const mes = fecha.slice(0,7);
  const r = resumen(datos.relevos.filter(x => x.fecha.startsWith(mes)), datos.personas);
  const urgentes = alertas(datos, fecha);
  return `<section class="hero" aria-labelledby="inicio-titulo"><div class="hero-art" aria-hidden="true"><div class="hero-photo"></div><div class="hero-grid"></div></div>
    <div class="hero-inner"><span class="hero-label"><i></i> CABINA DIGITAL</span><h1 id="inicio-titulo">El aire no<br>se detiene<span>.</span></h1><p>Organiza los relevos y mantén cada programa al aire.</p>
    <div class="hero-actions">${boton('Registrar relevo', 'nuevo', 'mas', 'lime')}${enlace('Ver bitácora', 'bitacora', 'flecha', 'hero-link')}</div></div>
    <div class="hero-meter" aria-hidden="true">${[9,15,26,18,34,48,30,22,42,66,46,27,36,21,13,19,8].map(a => `<i style="--alto:${a}px"></i>`).join('')}</div>
    <span class="hero-caption" aria-hidden="true">ONDA VIVA <b>✳</b> ESTUDIO 01</span>
  </section>
  <section class="overview"><div class="section-heading"><div><h2>La cabina en números</h2><p>Resumen de ${mesLargo(mes)}</p></div>${enlace('Ver reportes', 'reportes')}</div>${metricas(r)}</section>
  <section class="priority" aria-labelledby="urgentes-titulo"><div class="priority-head"><div class="priority-title"><span class="metric-icon ambar">${icono('alerta')}</span><div><h2 id="urgentes-titulo">Relevos por resolver</h2><p>Pendientes de hoy y mañana</p></div></div><span class="pill ${urgentes.length ? 'pendiente' : 'cubierto'}">${urgentes.length} ${urgentes.length === 1 ? 'pendiente' : 'pendientes'}</span></div>
   ${urgentes.length ? `<ul class="priority-list">${urgentes.map(u => `<li><span class="priority-day"><strong>${u.fecha === fecha ? 'Hoy' : 'Mañana'}</strong><small>${u.inicio}–${u.fin}</small></span><span class="priority-program"><strong>${h(nombre(datos.programas,u.programa))}</strong><small>${h(nombre(datos.personas,u.titular))} se ausenta</small></span>${boton('Buscar relevo', 'resolver', 'flecha', 'soft', `data-id="${h(u.id)}" aria-label="Buscar relevo para ${h(nombre(datos.programas,u.programa))}"`)}</li>`).join('')}</ul>` :
     vacioVista('La cabina está al día', 'No hay relevos pendientes para hoy ni mañana.')}
  </section>
  <section class="overview"><div class="section-heading"><div><h2>Últimos movimientos</h2><p>Los registros más recientes de la bitácora</p></div>${enlace('Ver todos', 'bitacora')}</div>
    ${tablaRelevos([...datos.relevos].sort(ordenReciente).slice(0, 5), datos)}
  </section>
  <section class="handoff"><span class="handoff-icon">${icono('compartir')}</span><div><h2>Pase de turno</h2><p>Comparte quién cubre y qué falta resolver en las próximas franjas.</p></div>${boton('Preparar pase', 'pase', 'flecha', 'secondary')}</section>`;
}

export function tablaRelevos(items, datos, filtrado = false) {
  if (!items.length) return vacioVista(filtrado ? 'No hay coincidencias' : 'Aún no hay relevos',
    filtrado ? 'Ajusta los filtros para encontrar un registro.' : 'Registra una ausencia para empezar la bitácora.',
    filtrado ? boton('Limpiar filtros', 'limpiar', '', 'secondary') : boton('Registrar relevo', 'nuevo', 'mas', 'primary'));
  return `<div class="table-card"><table class="relevos"><thead><tr><th scope="col">Fecha y hora</th><th scope="col">Programa</th><th scope="col">Titular → Relevo</th><th scope="col">Estado</th><th scope="col" class="align-right">Acción</th></tr></thead><tbody>
    ${items.map(r => {
      const programa = h(nombre(datos.programas, r.programa));
      return `<tr><td data-label="Fecha y hora"><strong>${fechaCorta(r.fecha)}</strong><small>${r.inicio}–${r.fin}</small></td>
      <td data-label="Programa"><strong>${programa}</strong><small>${h(r.motivo)}</small></td>
      <td data-label="Titular → Relevo"><strong>${h(nombre(datos.personas, r.titular))}</strong><small>${r.relevo ? '↳ ' + h(nombre(datos.personas, r.relevo)) : 'Sin relevo asignado'}</small></td>
      <td data-label="Estado">${estado(r.estado)}</td>
      <td class="align-right">${boton('Editar', 'editar', 'editar', 'table-edit', `data-id="${h(r.id)}" aria-label="Editar relevo de ${programa}, ${fechaCorta(r.fecha)}"`)}</td></tr>`;
    }).join('')}</tbody></table></div>`;
}

export function bitacora(filtros, datos) {
  return `${encabezado('Bitácora de relevos', 'Consulta, filtra y actualiza los relevos de la emisora.', boton('Exportar CSV', 'csv', 'descarga'))}
  <section class="filters" aria-label="Filtros de la bitácora"><form id="filtros">
    <label class="search-field"><span>Buscar</span><span class="input-icon">${icono('buscar')}<input type="search" name="q" placeholder="Programa, persona o motivo" value="${h(filtros.q)}"></span></label>
    <label>Presentador<select name="persona">${opciones(datos.personas, filtros.persona, 'Todos', true)}</select></label>
    <label>Programa<select name="programa">${opciones(datos.programas, filtros.programa, 'Todos', true)}</select></label>
    <label>Estado<select name="estado">${opcionesTexto(ESTADOS, filtros.estado, 'Todos')}</select></label>
    <label>Desde<input type="date" name="desde" value="${h(filtros.desde)}"></label>
    <label>Hasta<input type="date" name="hasta" value="${h(filtros.hasta)}"></label>
  </form></section><section aria-label="Resultados"><div class="result-head"><p id="resultados" role="status"></p>${boton('Limpiar filtros', 'limpiar', '', 'link')}</div><div id="lista-relevos"></div></section>`;
}

export function equipo(datos, pestana, consulta) {
  const texto = pestana === 'personas' ? 'presentador' : 'programa';
  return `${encabezado('Equipo y parrilla', 'Administra los presentadores y las franjas de Onda Viva.', boton('Agregar ' + texto, 'agregar-catalogo', 'mas', 'primary'))}
  <div class="team-toolbar"><div class="segmented" role="group" aria-label="Tipo de catálogo">
    ${[['personas','Presentadores'],['programas','Programas']].map(([id,label]) => boton(label,'tab','',pestana === id ? 'selected' : '',`data-id="${id}" aria-pressed="${pestana === id}"`)).join('')}
  </div><label class="input-icon">${icono('buscar')}<input type="search" id="buscar-equipo" aria-label="Buscar ${texto}" placeholder="Buscar ${texto}" value="${h(consulta)}"></label></div>
  <div id="lista-equipo"></div>`;
}

export function listaEquipo(items, datos, pestana, consulta) {
  if (!items.length) return vacioVista(consulta ? 'No hay coincidencias' : 'No hay registros', consulta ? 'Prueba con otro nombre.' : 'Agrega el primer registro para empezar.');
  const esPersona = pestana === 'personas';
  const stats = new Map(resumen(datos.relevos, datos.personas).equipo.map(p => [p.id,p]));
  return `<div class="team-list">${items.map((p,i) => `<article class="team-item">${esPersona ? avatar(p.nombre,i) : `<span class="avatar tono-1">${icono('mic')}</span>`}
    <div class="team-name"><strong>${h(p.nombre)}</strong><small>${p.archivado ? 'Archivado · visible en el historial' : esPersona ? 'Presentador' : p.inicio + '–' + p.fin}</small></div>
    ${esPersona ? `<span class="team-stat"><b>${stats.get(p.id).cubiertos}</b> cubiertos</span><span class="team-stat"><b>${stats.get(p.id).relevado}</b> recibidos</span>` : ''}
    ${boton('Editar','editar-catalogo','editar','table-edit',`data-id="${h(p.id)}" aria-label="Editar ${h(p.nombre)}"`)}</article>`).join('')}</div>`;
}

export function reportes(datos, mes, vistaImpresion = false) {
  const relevos = datos.relevos.filter(r => r.fecha.startsWith(mes)).sort(ordenReciente);
  const r = resumen(relevos, datos.personas);
  const semanas = tendencias(relevos, mes);
  const pico = Math.max(1, ...semanas.map(s => s.cubiertos));
  const porHoras = [...r.equipo].filter(p => p.minutos > 0).sort((a,b) => b.minutos - a.minutos);
  const orden = [...r.equipo].sort((a,b) => b.saldo - a.saldo || a.nombre.localeCompare(b.nombre,'es'));
  const abiertos = relevos.filter(x => x.estado !== 'Cubierto');
  return `${vistaImpresion ? `<h1>Onda Viva · Reporte de relevos</h1><p>${mesLargo(mes)} · ${r.sinCubrir} sin cubrir</p>` :
    encabezado('Reporte mensual', 'Cobertura, horas al aire y equilibrio del equipo.',
      `<label>Mes<input type="month" id="reporte-mes" min="1900-01" max="2199-12" value="${h(mes)}"></label>${boton('Imprimir / PDF','imprimir','imprime') }`)}
  ${metricas(r)}
  <div class="report-grid">
    <section class="report-card"><h2>Cobertura por semana</h2><p>Relevos cubiertos durante ${mesLargo(mes)}</p><ul class="chart-week">
      ${semanas.map(s => `<li><strong>${s.cubiertos}</strong><div class="bar-track"><div class="bar-fill" style="--bar:${100*s.cubiertos/pico}%"></div></div><small>${Number(s.desde.slice(8))}–${Number(s.hasta.slice(8))}</small></li>`).join('')}
    </ul></section>
    <section class="report-card"><h2>Más horas al aire</h2><p>Presentadores con mayor tiempo de cobertura</p>${porHoras.length ? `<ol class="chart-hours">${porHoras.slice(0,5).map(p => `<li><span>${h(p.nombre)}</span><b>${horas(p.minutos)}</b><div class="hour-track"><i style="--bar:${100*p.minutos/porHoras[0].minutos}%"></i></div></li>`).join('')}</ol>` : '<p>Este mes todavía no tiene coberturas.</p>'}</section>
  </div>
  <section class="overview"><div class="section-heading"><div><h2>Programas sin relevo</h2><p>${r.pendientes} pendientes · ${r.sinCubrir} sin cubrir</p></div></div>
    ${abiertos.length ? `<ul class="report-open">${abiertos.map(x => `<li><strong>${h(nombre(datos.programas,x.programa))}</strong><span>${fechaCorta(x.fecha)} · ${x.inicio}–${x.fin}</span>${estado(x.estado)}</li>`).join('')}</ul>` : '<p>No hay programas sin relevo en este mes.</p>'}</section>
  <section class="overview"><div class="section-heading"><div><h2>Saldo de equidad</h2><p>Relevos cubiertos menos relevos recibidos durante el mes</p></div></div>
    ${orden.length ? `<div class="table-card"><table class="equity"><thead><tr><th scope="col">Presentador</th><th scope="col">Cubiertos</th><th scope="col">Recibidos</th><th scope="col">Horas</th><th scope="col">Saldo</th></tr></thead><tbody>
    ${orden.map(p => `<tr><th scope="row">${h(p.nombre)}</th><td>${p.cubiertos}</td><td>${p.relevado}</td><td>${horas(p.minutos)}</td><td><span class="balance ${p.saldo > 0 ? 'positive' : p.saldo < 0 ? 'negative' : ''}">${p.saldo > 0 ? '+' : ''}${p.saldo}</span></td></tr>`).join('')}
    </tbody></table></div>` : '<p>Agrega presentadores para ver el saldo.</p>'}</section>`;
}

export function ajustes(datos, puedeInstalar) {
  return `${encabezado('Ajustes', 'Protege tu bitácora y llévala a otro dispositivo.')}
  <div class="settings">
  <section class="settings-card"><span class="metric-icon lavanda">${icono('caja')}</span><div><h2>Copia de seguridad</h2><p>Los relevos, presentadores y programas se guardan en este navegador. Descarga una copia JSON para trasladarlos.</p><div class="settings-actions">${boton('Descargar copia','backup','descarga','primary')}${boton('Restaurar copia','importar','subida')}</div></div></section>
  <section class="settings-card"><span class="metric-icon menta">${icono('onda')}</span><div><h2>Onda Viva en el celular</h2><p>Después de la primera visita puedes trabajar sin conexión en este dispositivo. Para añadir un acceso directo, usa la opción de instalar o agregar a inicio en el menú del navegador.</p>${puedeInstalar ? boton('Instalar Onda Viva','instalar','descarga','secondary') : ''}</div></section>
  <section class="settings-card"><span class="metric-icon ambar">${icono('borrar')}</span><div><h2>Empezar de cero</h2><p>Borra relevos, presentadores y programas de este navegador. Puedes volver a cargar la demostración en cualquier momento.</p><div class="settings-actions">${boton(datos.demo ? 'Borrar todos los datos' : 'Vaciar bitácora','reiniciar','borrar','danger')}${boton('Cargar ejemplos','ejemplos','onda')}</div></div></section>
  </div>`;
}

export function textoPase(datos, fecha = hoy()) {
  const manana = sumarDias(fecha, 1);
  const relevos = datos.relevos.filter(r => r.fecha === fecha || r.fecha === manana).sort((a,b) => -ordenReciente(a,b));
  return ['Onda Viva · Pase de turno', ...[fecha, manana].flatMap((dia, i) => {
    const delDia = relevos.filter(r => r.fecha === dia);
    return ['', `${i ? 'Mañana' : 'Hoy'} · ${fechaLarga(dia)}`, ...(delDia.length ? delDia.map(r =>
      `• ${r.inicio}–${r.fin} · ${nombre(datos.programas,r.programa)} · ${r.estado}${r.relevo ? ': ' + nombre(datos.personas,r.relevo) : ''}`)
      : ['Sin relevos registrados.'])];
  })].join('\n');
}
