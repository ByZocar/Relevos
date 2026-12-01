// Las fechas se comparan en hora colombiana; el lunes abre cada semana.
export const ESTADOS = ['Pendiente', 'Cubierto', 'Sin cubrir'];
export const MOTIVOS = ['Enfermedad', 'Cita médica', 'Permiso', 'Calamidad', 'Otro'];
export const LIMITE = 3;

export function hoy() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' }).format(new Date());
}

export function sumarDias(fecha, dias) {
  const instante = new Date(fecha + 'T00:00:00Z');
  instante.setUTCDate(instante.getUTCDate() + dias);
  return instante.toISOString().slice(0, 10);
}

export function lunes(fecha) {
  const dia = new Date(fecha + 'T00:00:00Z').getUTCDay();
  return sumarDias(fecha, -((dia + 6) % 7));
}

export function fechaValida(fecha) {
  return typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha) &&
    fecha >= '1900-01-01' && fecha <= '2199-12-31' &&
    Number.isFinite(Date.parse(fecha)) && sumarDias(fecha, 0) === fecha;
}

export function minutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

export function duracion(relevo) {
  return minutos(relevo.fin) - minutos(relevo.inicio);
}

export const horaValida = hora => typeof hora === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(hora);
export const nombre = (lista, id) => lista.find(item => item.id === id)?.nombre || '—';
export const nuevoId = () => globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);
export const ordenReciente = (a, b) => b.fecha.localeCompare(a.fecha) || b.inicio.localeCompare(a.inicio);
export const textoBusqueda = valor => valor.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

export function cargaSemanal(relevo, persona, relevos) {
  const semana = lunes(relevo.fecha);
  return relevos.filter(otro => otro.id !== relevo.id && otro.estado === 'Cubierto' &&
    otro.relevo === persona && lunes(otro.fecha) === semana).length;
}

function cruza(a, b) {
  return a.fecha === b.fecha && a.inicio < b.fin && b.inicio < a.fin;
}

export function impedimento(turno, id, datos) {
  if (turno.titular === id) return 'El titular y quien cubre deben ser personas distintas.';
  if (cargaSemanal(turno, id, datos.relevos) >= LIMITE) return 'Esta persona ya tiene 3 relevos en esa semana (lunes a domingo).';
  const otros = datos.relevos.filter(otro => otro.id !== turno.id && cruza(otro, turno));
  const ocupado = otros.find(otro => otro.estado === 'Cubierto' && otro.relevo === id);
  if (ocupado) return 'Choque de horario con ' + nombre(datos.programas, ocupado.programa) + ' (' + ocupado.inicio + '–' + ocupado.fin + ').';
  const ausente = otros.find(otro => otro.titular === id);
  if (ausente) return 'Esta persona figura como ausente en ' + nombre(datos.programas, ausente.programa) + ' en ese horario.';
  return '';
}

export function validarRelevo(r, datos) {
  if (!fechaValida(r.fecha)) return 'Elige una fecha válida.';
  if (!datos.programas.some(p => p.id === r.programa)) return 'Elige un programa.';
  if (!datos.personas.some(p => p.id === r.titular)) return 'Elige al titular que se ausenta.';
  if (!ESTADOS.includes(r.estado)) return 'Elige un estado.';
  if (!horaValida(r.inicio) || !horaValida(r.fin)) return 'Completa las horas de inicio y fin.';
  if (r.fin <= r.inicio) return 'La hora de fin debe ser posterior a la de inicio.';
  if (!MOTIVOS.includes(r.motivo)) return 'Elige un motivo.';
  if (typeof r.notas !== 'string' || r.notas.length > 400) return 'Escribe hasta 400 caracteres en observaciones.';
  if (datos.relevos.some(otro => otro.id !== r.id && otro.programa === r.programa && cruza(otro, r))) {
    return 'Ya hay un registro de este programa en ese horario. Edita el registro existente.';
  }
  const enCobertura = datos.relevos.find(otro => otro.id !== r.id && otro.relevo === r.titular &&
    otro.estado === 'Cubierto' && cruza(otro, r));
  if (enCobertura) return 'El titular figura cubriendo ' + nombre(datos.programas, enCobertura.programa) + ' en este horario.';
  if (r.estado !== 'Cubierto') return r.relevo ? 'El estado debe ser Cubierto para asignar a una persona.' : '';
  if (!datos.personas.some(p => p.id === r.relevo)) return 'Elige quién cubre el programa.';
  return impedimento(r, r.relevo, datos);
}

export function resumen(relevos, personas) {
  const equipo = personas.map(p => ({ ...p, cubiertos: 0, relevado: 0, minutos: 0, saldo: 0 }));
  const porId = new Map(equipo.map(p => [p.id, p]));
  let cubiertos = 0;
  let pendientes = 0;
  let sinCubrir = 0;
  let totalMinutos = 0;
  for (const r of relevos) {
    if (r.estado === 'Pendiente') pendientes++;
    if (r.estado === 'Sin cubrir') sinCubrir++;
    if (r.estado !== 'Cubierto') continue;
    cubiertos++;
    const tiempo = duracion(r);
    totalMinutos += tiempo;
    const quienCubre = porId.get(r.relevo);
    const titular = porId.get(r.titular);
    quienCubre.cubiertos++;
    quienCubre.minutos += tiempo;
    titular.relevado++;
  }
  for (const p of equipo) p.saldo = p.cubiertos - p.relevado;
  return { total: relevos.length, cubiertos, pendientes, sinCubrir, totalMinutos, equipo };
}

export function sugerencias(r, datos) {
  if (!fechaValida(r.fecha) || !horaValida(r.inicio) || !horaValida(r.fin) || r.fin <= r.inicio || !r.titular) return [];
  const mes = r.fecha.slice(0, 7);
  const otrosDelMes = datos.relevos.filter(otro => otro.id !== r.id && otro.fecha.startsWith(mes));
  return resumen(otrosDelMes, datos.personas).equipo
    .filter(p => !p.archivado && !impedimento(r, p.id, datos))
    .map(p => ({ ...p, semana: cargaSemanal(r, p.id, datos.relevos) }))
    .sort((a, b) => a.semana - b.semana || a.saldo - b.saldo || a.minutos - b.minutos ||
      a.nombre.localeCompare(b.nombre, 'es'));
}

export function filtrar(relevos, filtros, datos) {
  const consulta = textoBusqueda(filtros.q || '');
  return relevos.filter(r => {
    const texto = [nombre(datos.programas, r.programa), nombre(datos.personas, r.titular),
      nombre(datos.personas, r.relevo), r.motivo, r.notas, r.fecha].join(' ');
    return (!consulta || textoBusqueda(texto).includes(consulta)) &&
      (!filtros.persona || [r.titular, r.relevo].includes(filtros.persona)) &&
      (!filtros.programa || r.programa === filtros.programa) &&
      (!filtros.estado || r.estado === filtros.estado) &&
      (!filtros.desde || r.fecha >= filtros.desde) && (!filtros.hasta || r.fecha <= filtros.hasta);
  }).sort(ordenReciente);
}

export function tendencias(relevos, mes) {
  const inicio = mes + '-01';
  const siguienteMes = sumarDias(inicio, 32).slice(0, 7) + '-01';
  const ultimo = sumarDias(siguienteMes, -1);
  const semanas = [];
  for (let fecha = lunes(inicio); fecha <= ultimo; fecha = sumarDias(fecha, 7)) {
    const fin = sumarDias(fecha, 6);
    const cubiertos = relevos.filter(r => r.estado === 'Cubierto' && r.fecha >= fecha && r.fecha <= fin).length;
    semanas.push({ desde: fecha < inicio ? inicio : fecha, hasta: fin > ultimo ? ultimo : fin, cubiertos });
  }
  return semanas;
}
