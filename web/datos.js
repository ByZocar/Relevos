import { ESTADOS, fechaValida, horaValida, hoy, sumarDias, validarRelevo } from './reglas.js';

const CLAVE = 'onda-viva.bitacora.v1';
const NOMBRES = [
  'Laura Gómez', 'Andrés Pinto', 'Sofía Ríos', 'Mateo Cruz', 'Valentina Silva', 'Nicolás Vega',
  'Camila Torres', 'Samuel Mora', 'Lucía Romero', 'Daniel Arias', 'Isabella León', 'Tomás Acosta',
  'Manuela Ortiz', 'Juanita Rueda', 'Alejandro Pardo', 'Mariana Salas', 'Martín Campo',
  'Elena Castaño', 'Gabriel Sosa', 'Sara Quiroz', 'Julián Luna', 'Paula Solano', 'Emilio Rojas',
  'Ana Beltrán', 'Simón Lara', 'Renata Marín', 'Rafael Prieto', 'Olivia Gil', 'Miguel Franco',
  'Natalia Villa', 'Iván Rubio', 'Julieta Paz', 'Lucas Sierra', 'Eva Becerra'
];
const PARRILLA = [
  ['Despierta Onda', '07:00', '08:00'],
  ['Frecuencia Joven', '08:00', '09:30'],
  ['Ritmo en Vivo', '10:00', '11:30'],
  ['La Hora Indie', '11:30', '12:30'],
  ['Fuera de Cabina', '13:00', '14:00'],
  ['Radar Sonoro', '14:30', '16:00'],
  ['Onda Urbana', '16:00', '17:30'],
  ['Conexión Nocturna', '18:00', '20:00']
];

export function vacio() {
  return { version: 1, demo: false, personas: [], programas: [], relevos: [] };
}

export function ejemplos(fecha = hoy()) {
  const datos = vacio();
  datos.demo = true;
  datos.personas = NOMBRES.map((nombre, i) => ({ id: 'p' + i, nombre, archivado: false }));
  datos.programas = PARRILLA.map(([nombre, inicio, fin], i) => ({ id: 'g' + i, nombre, inicio, fin, archivado: false }));
  const turnos = [
    [0, 0, 0, '', 'Pendiente', 'Cita médica', 'Confirmar cobertura antes de abrir cabina.'],
    [1, 1, 2, '', 'Pendiente', 'Permiso', 'La titular avisó con un día de anticipación.'],
    [0, 2, 3, 'p1', 'Cubierto', 'Permiso', 'Cobertura confirmada por el equipo.'],
    [-1, 3, 4, 'p5', 'Cubierto', 'Otro', ''],
    [-2, 4, 6, '', 'Sin cubrir', 'Calamidad', 'Se emitió música durante la franja.'],
    [-3, 5, 7, 'p8', 'Cubierto', 'Enfermedad', ''],
    [-4, 6, 9, 'p1', 'Cubierto', 'Cita médica', ''],
    [-5, 7, 10, 'p11', 'Cubierto', 'Permiso', ''],
    [-6, 0, 12, 'p13', 'Cubierto', 'Enfermedad', ''],
    [-7, 1, 14, 'p5', 'Cubierto', 'Permiso', ''],
    [-8, 2, 15, 'p16', 'Cubierto', 'Otro', ''],
    [-9, 3, 17, 'p18', 'Cubierto', 'Cita médica', ''],
    [-11, 4, 19, 'p20', 'Cubierto', 'Enfermedad', ''],
    [-14, 5, 21, 'p8', 'Cubierto', 'Permiso', '']
  ];
  for (const [i, [dia, g, p, relevo, estado, motivo, notas]] of turnos.entries()) {
    const programa = datos.programas[g];
    datos.relevos.push({ id: 'r' + i, fecha: sumarDias(fecha, dia),
      programa: programa.id, inicio: programa.inicio, fin: programa.fin,
      titular: 'p' + p, relevo, estado, motivo, notas });
  }
  return datos;
}

export function leer() {
  const texto = localStorage.getItem(CLAVE);
  if (texto !== null) return validarCopia(JSON.parse(texto));
  const datos = ejemplos();
  guardar(datos);
  return datos;
}

export function guardar(datos) {
  localStorage.setItem(CLAVE, JSON.stringify(datos));
}

export function observarCambios(fn) {
  const alCambiar = e => { if (e.key === CLAVE || e.key === null) fn(); };
  window.addEventListener('storage', alCambiar);
  return () => window.removeEventListener('storage', alCambiar);
}

const idValido = valor => typeof valor === 'string' && /^[\w-]{1,90}$/.test(valor);
const nombreValido = valor => typeof valor === 'string' && valor.trim().length > 0 && valor.length <= 70;

function verificarLista(lista, validar, etiqueta) {
  if (!Array.isArray(lista) || lista.some(item => !item || !idValido(item.id) || !validar(item)) ||
    new Set(lista.map(item => item.id)).size !== lista.length) {
    throw new Error('La lista de ' + etiqueta + ' contiene datos inválidos o repetidos.');
  }
}

export function validarCopia(datos) {
  if (!datos || datos.version !== 1 || typeof datos.demo !== 'boolean') {
    throw new Error('Elige una copia JSON descargada desde Onda Viva.');
  }
  const fichaValida = p => nombreValido(p.nombre) && typeof p.archivado === 'boolean';
  verificarLista(datos.personas, fichaValida, 'presentadores');
  verificarLista(datos.programas, p => fichaValida(p) && horaValida(p.inicio) && horaValida(p.fin) && p.inicio < p.fin, 'programas');
  verificarLista(datos.relevos, r => fechaValida(r.fecha) && ESTADOS.includes(r.estado) &&
    idValido(r.programa) && idValido(r.titular) && (r.relevo === '' || idValido(r.relevo)), 'relevos');
  for (const r of datos.relevos) {
    const error = validarRelevo(r, datos);
    if (error) throw new Error('Relevo del ' + r.fecha + ': ' + error);
  }
  return datos;
}
