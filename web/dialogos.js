import { ESTADOS, MOTIVOS, hoy, sugerencias, fechaValida, horaValida } from './reglas.js';
import { boton, h, horas, icono, opciones, opcionesTexto } from './vistas.js';

export function tituloDialogo(titulo, subtitulo = '') {
  return `<div class="dialog-heading"><div><h2 id="dialog-title">${titulo}</h2>${subtitulo ? '<p>' + subtitulo + '</p>' : ''}</div>
    ${boton('','cerrar','cerrar','icon-btn','aria-label="Cerrar"')}</div>`;
}

export function formularioRelevo(r, datos) {
  const edita = Boolean(r.id);
  const faltaCatalogo = !edita && (!datos.personas.some(p => !p.archivado) || !datos.programas.some(p => !p.archivado));
  if (faltaCatalogo) return `${tituloDialogo('Nuevo relevo')}<div class="dialog-message"><p>Agrega un programa y un presentador en Equipo antes de registrar la primera ausencia.</p>${boton('Ir a Equipo','ir-equipo','flecha','primary')}</div>`;
  return `${tituloDialogo(edita ? 'Editar relevo' : 'Nuevo relevo', 'Registra la ausencia y confirma quién toma el micrófono.')}
  <form id="form-relevo" data-id="${h(r.id)}">
    <div class="form-grid">
      <label>Fecha <span aria-hidden="true">*</span><input name="fecha" type="date" required min="1900-01-01" max="2199-12-31" value="${h(r.fecha || hoy())}"></label>
      <label>Programa <span aria-hidden="true">*</span><select name="programa" required>${opciones(datos.programas,r.programa,'Selecciona un programa')}</select></label>
      <label>Hora de inicio <span aria-hidden="true">*</span><input name="inicio" type="time" required value="${h(r.inicio)}"></label>
      <label>Hora de fin <span aria-hidden="true">*</span><input name="fin" type="time" required value="${h(r.fin)}"></label>
      <label>Titular que se ausenta <span aria-hidden="true">*</span><select name="titular" required>${opciones(datos.personas,r.titular,'Selecciona al titular')}</select></label>
      <label>Motivo <span aria-hidden="true">*</span><select name="motivo" required>${opcionesTexto(MOTIVOS,r.motivo,'Selecciona un motivo')}</select></label>
      <label>Estado <span aria-hidden="true">*</span><select name="estado" required>${opcionesTexto(ESTADOS,r.estado || 'Pendiente')}</select></label>
      <label>Presentador de relevo<select name="relevo" ${r.estado !== 'Cubierto' ? 'disabled' : 'required'}>${opciones(datos.personas,r.relevo,'Selecciona quién cubre')}</select></label>
    </div>
    <details class="recommend" id="recomendaciones"><summary>${icono('chispa')} Sugerir presentador</summary><div id="sugerencias"></div></details>
    <label class="notes-label">Observaciones <span class="optional">(opcional)</span><textarea name="notas" rows="2" maxlength="400" placeholder="Ej. Confirmó por teléfono a las 6:30.">${h(r.notas)}</textarea></label>
    <p class="form-error" role="alert" id="error-relevo" hidden></p>
    <div class="dialog-actions">${edita ? boton('Eliminar','borrar-relevo','borrar','danger ghost',`data-id="${h(r.id)}"`) : ''}
      ${boton('Cancelar','cerrar','','secondary')}<button class="btn primary" type="submit">${icono('check')} Guardar relevo</button></div>
  </form>`;
}

export function listaSugerencias(r, datos) {
  if (!fechaValida(r.fecha) || !horaValida(r.inicio) || !horaValida(r.fin) || r.fin <= r.inicio || !r.titular) {
    return '<p>Completa fecha, horario y titular para ver quién puede cubrir.</p>';
  }
  const candidatos = sugerencias(r, datos).slice(0, 3);
  if (!candidatos.length) return '<p>El equipo activo tiene un choque de horario o ya llegó al límite semanal.</p>';
  return `<p>Priorizamos menor carga semanal y menor saldo de equidad. Confirma la disponibilidad antes de guardar.</p>
    <ul>${candidatos.map(p => `<li><span><strong>${h(p.nombre)}</strong><small>${p.semana}/3 esta semana · ${horas(p.minutos)} este mes · saldo ${p.saldo > 0 ? '+' : ''}${p.saldo}</small></span>
      ${boton('Elegir','elegir','','soft',`data-id="${h(p.id)}" aria-label="Elegir a ${h(p.nombre)}"`)}</li>`).join('')}</ul>`;
}

export function formularioCatalogo(tipo, item = {}, usado = false) {
  const persona = tipo === 'personas';
  const texto = persona ? 'presentador' : 'programa';
  return `${tituloDialogo((item.id ? 'Editar ' : 'Agregar ') + texto, persona ? '' : 'La franja se propone automáticamente al registrar un relevo.')}
  <form id="form-catalogo" data-id="${h(item.id)}"><label>Nombre <span aria-hidden="true">*</span><input name="nombre" required maxlength="70" value="${h(item.nombre)}" autofocus></label>
    ${persona ? '' : `<div class="form-grid"><label>Hora de inicio<input type="time" name="inicio" required value="${h(item.inicio)}"></label><label>Hora de fin<input type="time" name="fin" required value="${h(item.fin)}"></label></div>`}
    <p class="form-error" role="alert" id="error-catalogo" hidden></p>
    <div class="dialog-actions">${item.id ? boton(item.archivado ? 'Reactivar' : usado ? 'Archivar' : 'Eliminar', 'retirar-catalogo', item.archivado || usado ? 'caja' : 'borrar', 'danger ghost', `data-id="${h(item.id)}"`) : ''}
    ${boton('Cancelar','cerrar','','secondary')}<button class="btn primary" type="submit">${icono('check')} Guardar</button></div>
  </form>`;
}
