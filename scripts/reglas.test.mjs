import assert from 'node:assert/strict';
import test from 'node:test';
import { ejemplos, validarCopia } from '../web/datos.js';
import { fechaValida, filtrar, lunes, resumen, sugerencias, tendencias, validarRelevo } from '../web/reglas.js';

const base = () => ({ ...ejemplos('2026-11-26'), relevos: [] });
const turno = (id, campos = {}) => ({
  id, fecha: '2026-12-07', programa: 'g0', inicio: '07:00', fin: '08:00',
  titular: 'p0', relevo: 'p1', estado: 'Cubierto', motivo: 'Permiso', notas: '', ...campos
});

test('34 presentadores y respaldo válido en cualquier día de la semana', () => {
  for (let dia = 1; dia <= 31; dia++) {
    const d = ejemplos('2026-12-' + String(dia).padStart(2, '0'));
    assert.equal(d.personas.length, 34);
    assert.deepEqual(validarCopia(JSON.parse(JSON.stringify(d))), d);
  }
});

test('fecha, programa, titular, estado y horas son válidos', () => {
  const datos = base();
  assert.equal(validarRelevo(turno('a'), datos), '');
  for (const campo of ['fecha', 'programa', 'titular', 'estado', 'fin']) {
    assert.notEqual(validarRelevo(turno('a', { [campo]: '' }), datos), '');
  }
  assert.match(validarRelevo(turno('a', { relevo: 'p0' }), datos), /distintas/);
  assert.match(validarRelevo(turno('a', { fin: '06:59' }), datos), /posterior/);
  assert.equal(fechaValida('2027-02-29'), false);
  assert.equal(fechaValida('2028-02-29'), true);
  assert.equal(lunes('2027-01-03'), '2026-12-28');
});

test('límite de tres coberturas, edición que no se cuenta a sí misma y reinicio el lunes', () => {
  const datos = base();
  datos.relevos = [7, 8, 9].map(d => turno('r' + d, { fecha: '2026-12-0' + d }));
  assert.match(validarRelevo(turno('nuevo', { fecha: '2026-12-13' }), datos), /3 relevos/);
  assert.equal(validarRelevo(turno('r7'), datos), '');
  assert.equal(validarRelevo(turno('nuevo', { fecha: '2026-12-14' }), datos), '');
  assert.equal(validarRelevo(turno('pendiente', { fecha: '2026-12-14', relevo: '', estado: 'Pendiente' }), datos), '');
});

test('choques entre coberturas y ausencias; se permiten horas contiguas', () => {
  const datos = base();
  datos.relevos = [turno('a')];
  assert.match(validarRelevo(turno('b', { programa: 'g1', inicio: '07:59', fin: '09:00' }), datos), /Choque/);
  assert.equal(validarRelevo(turno('b', { programa: 'g1', inicio: '08:00', fin: '09:00' }), datos), '');
  assert.match(validarRelevo(turno('b', { programa: 'g1', titular: 'p2', relevo: 'p0' }), datos), /ausente/);
  assert.match(validarRelevo(turno('b', { programa: 'g1', titular: 'p1', relevo: 'p2' }), datos), /figura cubriendo/);
  assert.match(validarRelevo(turno('b'), datos), /registro de este programa/);
});

test('sugerencias dejan fuera a titulares, ocupados y archivados', () => {
  const datos = base();
  datos.relevos = [turno('a')];
  datos.personas[3].archivado = true;
  const candidatos = sugerencias(turno('b', { programa: 'g1', titular: 'p2', relevo: '', estado: 'Pendiente' }), datos);
  assert.ok(candidatos.length > 0);
  assert.equal(candidatos.some(p => ['p0','p1','p2','p3'].includes(p.id)), false);
});

test('horas, cobertura, saldo, filtro combinado y semanas parciales', () => {
  const datos = base();
  datos.relevos = [turno('a'), turno('b', { fecha: '2026-12-09', relevo: '', estado: 'Pendiente' })];
  const r = resumen(datos.relevos, datos.personas);
  assert.equal(r.total, 2);
  assert.equal(r.totalMinutos, 60);
  assert.equal(r.pendientes, 1);
  assert.equal(r.equipo.find(p => p.id === 'p0').saldo, -1);
  assert.equal(r.equipo.find(p => p.id === 'p1').saldo, 1);
  assert.deepEqual(filtrar(datos.relevos, { q:'gomez', programa:'g0', estado:'Pendiente', desde:'2026-12-08' }, datos).map(r => r.id), ['b']);
  assert.equal(tendencias(datos.relevos, '2026-12').find(s => s.desde === '2026-12-07').cubiertos, 1);
});

test('copias inválidas nunca pasan al guardado', () => {
  const datos = base();
  datos.relevos = [turno('a', { relevo: 'fuera-del-catalogo' })];
  assert.throws(() => validarCopia(datos), /quién cubre/);
  datos.relevos = [turno('a'), turno('a')];
  assert.throws(() => validarCopia(datos), /inválidos o repetidos/);
});
