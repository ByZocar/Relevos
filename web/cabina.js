import { ejemplos, guardar, leer, observarCambios, vacio, validarCopia } from './datos.js';
import { fechaValida, filtrar, horaValida, hoy, nombre, nuevoId, textoBusqueda, validarRelevo } from './reglas.js';
import { ajustes, bitacora, boton, equipo, fechaLarga, h, inicio, listaEquipo, paginas, reportes, shell, tablaRelevos, textoPase } from './vistas.js';
import { formularioCatalogo, formularioRelevo, listaSugerencias, tituloDialogo } from './dialogos.js';

const campos = form => Object.fromEntries(new FormData(form));
const animacion = 'onda-render';

export class Cabina extends HTMLElement {
  datos = vacio();
  vista = 'inicio';
  filtros = {};
  pestana = 'personas';
  consulta = '';
  fecha = hoy();
  mes = this.fecha.slice(0, 7);
  avisoInstalacion = null;
  confirmacion = null;

  connectedCallback() {
    this.innerHTML = shell();
    this.editor = this.querySelector('#editor');
    this.confirmar = this.querySelector('#confirmar');
    this.salida = this.querySelector('#vista');
    this.eventos = new AbortController();
    const conectar = (objetivo, evento, fn) => objetivo.addEventListener(evento, fn, { signal: this.eventos.signal });
    conectar(this, 'click', e => this.clic(e));
    conectar(this, 'submit', e => this.enviar(e));
    conectar(this, 'input', e => this.entrada(e));
    conectar(this, 'change', e => this.cambio(e));
    conectar(window, 'hashchange', () => this.navegar(true));
    conectar(window, 'beforeinstallprompt', e => {
      e.preventDefault();
      this.avisoInstalacion = e;
      if (this.vista === 'ajustes') this.pintar();
    });
    conectar(window, 'appinstalled', () => {
      this.avisoInstalacion = null;
      if (this.vista === 'ajustes') this.pintar();
    });
    this.dejarDeObservar = observarCambios(() => {
      this.editor.close();
      this.confirmar.close();
      this.cargar();
      this.pintar();
      this.notificar('La bitácora se actualizó desde otra pestaña.');
    });
    this.reloj = setInterval(() => {
      const fecha = hoy();
      if (fecha !== this.fecha) {
        this.fecha = fecha;
        this.pintar();
      }
    }, 60_000);
    this.cargar();
    this.navegar();
  }

  disconnectedCallback() {
    this.eventos.abort();
    this.dejarDeObservar();
    clearInterval(this.reloj);
    clearTimeout(this.avisarTiempo);
  }

  cargar() {
    try {
      this.datos = leer();
    } catch (error) {
      this.notificar('No pudimos leer la bitácora guardada. Puedes restaurar una copia en Ajustes.');
    }
  }

  navegar(enfocar = false) {
    const hash = location.hash.slice(1);
    if (hash === 'contenido') return;
    this.vista = Object.hasOwn(paginas, hash) ? hash : 'inicio';
    this.editor.close();
    this.confirmar.close();
    this.pintar(true);
    if (enfocar) {
      window.scrollTo(0, 0);
      this.querySelector('main').focus({ preventScroll: true });
    }
  }

  pintar(navegacion = false) {
    this.querySelector('#vista-actual').textContent = paginas[this.vista];
    this.querySelector('#fecha-actual').textContent = fechaLarga(this.fecha);
    this.querySelector('#demo-indicator').hidden = !this.datos.demo;
    for (const a of this.querySelectorAll('[data-nav]')) {
      if (a.dataset.nav === this.vista) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    switch (this.vista) {
      case 'inicio': this.salida.innerHTML = inicio(this.datos, this.fecha); break;
      case 'bitacora':
        this.salida.innerHTML = bitacora(this.filtros, this.datos);
        this.pintarRelevos();
        break;
      case 'equipo':
        this.salida.innerHTML = equipo(this.datos, this.pestana, this.consulta);
        this.pintarEquipo();
        break;
      case 'reportes': this.salida.innerHTML = reportes(this.datos, this.mes); break;
      case 'ajustes': this.salida.innerHTML = ajustes(this.datos, this.avisoInstalacion); break;
    }
    this.dispatchEvent(new CustomEvent(animacion, { bubbles: true, detail: { vista: this.vista, navegacion } }));
  }

  pintarRelevos() {
    const lista = filtrar(this.datos.relevos, this.filtros, this.datos);
    const filtrado = Object.values(this.filtros).some(Boolean);
    const invertido = this.filtros.desde && this.filtros.hasta && this.filtros.desde > this.filtros.hasta;
    this.querySelector('#resultados').textContent = invertido ? 'La fecha final debe ser igual o posterior a la inicial.' :
      lista.length + (lista.length === 1 ? ' registro' : ' registros');
    this.querySelector('#lista-relevos').innerHTML = tablaRelevos(lista, this.datos, filtrado);
  }

  pintarEquipo() {
    const lista = this.datos[this.pestana].filter(p => textoBusqueda(p.nombre).includes(textoBusqueda(this.consulta)))
      .sort((a,b) => Number(a.archivado) - Number(b.archivado) || a.nombre.localeCompare(b.nombre, 'es'));
    this.querySelector('#lista-equipo').innerHTML = listaEquipo(lista, this.datos, this.pestana, this.consulta);
  }

  guardarCambio(datos, mensaje) {
    try {
      guardar(datos);
      this.datos = datos;
    } catch (error) {
      this.notificar('No pudimos guardar. Revisa el almacenamiento del navegador.');
      return false;
    }
    const accion = this.ultimoBoton?.dataset.action;
    const id = this.ultimoBoton?.dataset.id;
    this.editor.close();
    this.pintar();
    if (accion) {
      const equivalente = [...this.querySelectorAll('[data-action]')].find(b => b.dataset.action === accion && b.dataset.id === id);
      (equivalente || this.querySelector('main')).focus({ preventScroll: true });
    }
    this.notificar(mensaje);
    return true;
  }

  notificar(texto) {
    const toast = this.querySelector('#toast');
    clearTimeout(this.avisarTiempo);
    toast.textContent = texto;
    toast.classList.add('visible');
    this.avisarTiempo = setTimeout(() => {
      toast.classList.remove('visible');
      toast.textContent = '';
    }, 5300);
  }

  editarRelevo(r = {}, resolver = false) {
    this.abrir(formularioRelevo(r, this.datos));
    const form = this.editor.querySelector('#form-relevo');
    if (form) {
      this.actualizarSugerencias(form);
      if (resolver) {
        form.querySelector('details').open = true;
        form.querySelector('summary').focus();
      }
    }
  }

  actualizarSugerencias(form) {
    form.querySelector('#sugerencias').innerHTML = listaSugerencias({ ...campos(form), id: form.dataset.id }, this.datos);
  }

  abrir(html) {
    this.ultimoBoton = document.activeElement;
    this.editor.innerHTML = html;
    this.editor.showModal();
  }

  pedirConfirmacion(titulo, descripcion, texto, confirmar) {
    this.confirmacion = confirmar;
    this.confirmar.innerHTML = `<div class="dialog-heading"><div><h2 id="confirm-title">${titulo}</h2><p>${descripcion}</p></div></div>
      <div class="dialog-actions">${boton('Cancelar','no-confirmar','','secondary','autofocus')}${boton(texto,'si-confirmar','','danger')}</div>`;
    this.confirmar.showModal();
  }

  clic(e) {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    const { action, id } = b.dataset;
    switch (action) {
      case 'nuevo': this.editarRelevo(); break;
      case 'editar':
      case 'resolver': {
        const r = this.datos.relevos.find(r => r.id === id);
        if (r) this.editarRelevo(r, action === 'resolver');
        break;
      }
      case 'cerrar': this.editor.close(); break;
      case 'ir-equipo': this.editor.close(); location.hash = 'equipo'; break;
      case 'elegir': {
        const form = this.editor.querySelector('#form-relevo');
        form.elements.estado.value = 'Cubierto';
        this.ajustarEstado(form);
        form.elements.relevo.value = id;
        form.querySelector('details').open = false;
        form.elements.relevo.focus();
        break;
      }
      case 'no-confirmar': this.confirmar.close(); break;
      case 'si-confirmar': this.confirmar.close(); this.confirmacion?.(); break;
      case 'borrar-relevo':
        this.pedirConfirmacion('¿Eliminar este relevo?', 'Se quitará de la bitácora y de los reportes.', 'Eliminar relevo',
          () => this.guardarCambio({ ...this.datos, relevos: this.datos.relevos.filter(r => r.id !== id) }, 'Relevo eliminado.'));
        break;
      case 'limpiar': this.filtros = {}; this.pintar(); this.querySelector('[name=q]')?.focus(); break;
      case 'csv': this.exportarCsv(); break;
      case 'tab':
        this.pestana = id;
        this.consulta = '';
        this.pintar();
        this.querySelector('.segmented [aria-pressed=true]').focus();
        break;
      case 'agregar-catalogo': this.abrir(formularioCatalogo(this.pestana)); break;
      case 'editar-catalogo': {
        const item = this.datos[this.pestana].find(p => p.id === id);
        if (item) this.abrir(formularioCatalogo(this.pestana, item, this.enUso(id)));
        break;
      }
      case 'retirar-catalogo': this.retirarCatalogo(id); break;
      case 'imprimir':
        this.querySelector('#imprimible').innerHTML = reportes(this.datos, this.mes, true);
        window.print();
        break;
      case 'backup':
        descargar('onda-viva-copia-' + this.fecha + '.json', JSON.stringify(this.datos, null, 2), 'application/json');
        this.notificar('Copia de seguridad descargada.');
        break;
      case 'importar': this.querySelector('#archivo').click(); break;
      case 'reiniciar':
        this.pedirConfirmacion('¿Borrar todos los datos?', 'Se eliminarán los relevos, presentadores y programas de este navegador.', 'Borrar todo',
          () => this.guardarCambio(vacio(), 'Bitácora vacía. Agrega tu equipo y programas para empezar.'));
        break;
      case 'ejemplos':
        this.pedirConfirmacion('¿Cargar la demostración?', 'Los datos de ejemplo reemplazarán la bitácora actual.', 'Cargar ejemplos',
          () => this.guardarCambio(ejemplos(), 'Demostración cargada.'));
        break;
      case 'pase': this.abrirPase(); break;
      case 'copiar': void this.copiarPase(); break;
      case 'compartir': void this.compartirPase(); break;
      case 'instalar': void this.avisoInstalacion?.prompt(); break;
    }
  }

  enviar(e) {
    const form = e.target;
    e.preventDefault();
    if (form.id === 'form-relevo') this.guardarRelevo(form);
    if (form.id === 'form-catalogo') this.guardarCatalogo(form);
  }

  entrada(e) {
    const campo = e.target;
    if (campo.form?.id === 'filtros') {
      this.filtros = campos(campo.form);
      this.pintarRelevos();
    }
    if (campo.id === 'buscar-equipo') {
      this.consulta = campo.value;
      this.pintarEquipo();
    }
  }

  cambio(e) {
    const campo = e.target;
    const form = campo.form;
    if (campo.id === 'archivo') void this.importar(campo);
    if (campo.id === 'reporte-mes' && fechaValida(campo.value + '-01')) {
      this.mes = campo.value;
      this.pintar();
      this.querySelector('#reporte-mes').focus();
    }
    if (form?.id !== 'form-relevo') return;
    this.error('#error-relevo', '');
    if (campo.name === 'programa') {
      const p = this.datos.programas.find(p => p.id === campo.value);
      if (p) {
        form.elements.inicio.value = p.inicio;
        form.elements.fin.value = p.fin;
      }
    }
    if (campo.name === 'estado') this.ajustarEstado(form);
    if (['fecha','programa','inicio','fin','titular'].includes(campo.name)) this.actualizarSugerencias(form);
  }

  ajustarEstado(form) {
    const cubierto = form.elements.estado.value === 'Cubierto';
    const select = form.elements.relevo;
    select.disabled = !cubierto;
    select.required = cubierto;
    if (!cubierto) select.value = '';
  }

  error(selector, mensaje) {
    const p = this.editor.querySelector(selector);
    p.textContent = mensaje;
    p.hidden = !mensaje;
    if (mensaje) p.scrollIntoView({ block: 'nearest' });
  }

  guardarRelevo(form) {
    const id = form.dataset.id;
    const r = { relevo: '', ...campos(form), id: id || nuevoId() };
    const error = validarRelevo(r, this.datos);
    if (error) return this.error('#error-relevo', error);
    const relevos = id ? this.datos.relevos.map(x => x.id === id ? r : x) : [...this.datos.relevos, r];
    this.guardarCambio({ ...this.datos, relevos }, id ? 'Relevo actualizado.' : 'Relevo registrado.');
  }

  enUso(id) {
    return this.datos.relevos.some(r => this.pestana === 'personas' ? [r.titular,r.relevo].includes(id) : r.programa === id);
  }

  guardarCatalogo(form) {
    const id = form.dataset.id;
    const lista = this.datos[this.pestana];
    const item = campos(form);
    item.nombre = item.nombre.trim();
    if (!item.nombre) return this.error('#error-catalogo','Escribe un nombre.');
    if (lista.some(p => p.id !== id && textoBusqueda(p.nombre) === textoBusqueda(item.nombre))) {
      return this.error('#error-catalogo','Ya existe un registro con ese nombre.');
    }
    if (this.pestana === 'programas' && (!horaValida(item.inicio) || !horaValida(item.fin) || item.fin <= item.inicio)) {
      return this.error('#error-catalogo','La hora de fin debe ser posterior a la de inicio.');
    }
    item.id = id || nuevoId();
    item.archivado = lista.find(p => p.id === id)?.archivado || false;
    const catalogo = id ? lista.map(p => p.id === id ? item : p) : [...lista, item];
    this.guardarCambio({ ...this.datos, [this.pestana]: catalogo }, id ? 'Cambios guardados.' : 'Registro agregado.');
  }

  retirarCatalogo(id) {
    const lista = this.datos[this.pestana];
    const item = lista.find(p => p.id === id);
    const usado = this.enUso(id);
    if (item.archivado) {
      this.guardarCambio({ ...this.datos, [this.pestana]: lista.map(p => p.id === id ? { ...p, archivado: false } : p) }, 'Registro reactivado.');
      return;
    }
    const verbo = usado ? 'Archivar' : 'Eliminar';
    const descripcion = usado ? 'Se conservará en los relevos anteriores y dejará de aparecer al crear uno nuevo.' : 'Se quitará del catálogo.';
    this.pedirConfirmacion('¿' + verbo + ' ' + h(item.nombre) + '?', descripcion, verbo, () => {
      const catalogo = usado ? lista.map(p => p.id === id ? { ...p, archivado: true } : p) : lista.filter(p => p.id !== id);
      this.guardarCambio({ ...this.datos, [this.pestana]: catalogo }, usado ? 'Registro archivado.' : 'Registro eliminado.');
    });
  }

  exportarCsv() {
    const r = filtrar(this.datos.relevos, this.filtros, this.datos);
    if (!r.length) return this.notificar('No hay registros para exportar con estos filtros.');
    const filas = [['Fecha','Programa','Inicio','Fin','Titular','Relevo','Motivo','Estado','Observaciones'],
      ...r.map(x => [x.fecha,nombre(this.datos.programas,x.programa),x.inicio,x.fin,nombre(this.datos.personas,x.titular),
        x.relevo ? nombre(this.datos.personas,x.relevo) : '',x.motivo,x.estado,x.notas])];
    descargar('onda-viva-relevos-' + this.fecha + '.csv', '\uFEFF' + filas.map(f => f.map(celdaCsv).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
    this.notificar('CSV descargado.');
  }

  async importar(input) {
    const archivo = input.files[0];
    input.value = '';
    if (!archivo) return;
    try {
      const datos = validarCopia(JSON.parse(await archivo.text()));
      const detalle = `La copia contiene ${datos.relevos.length} relevos, ${datos.personas.length} presentadores y ${datos.programas.length} programas. Reemplazará tus datos actuales.`;
      this.pedirConfirmacion('¿Restaurar esta copia?', detalle, 'Restaurar', () => this.guardarCambio(datos, 'Copia restaurada.'));
    } catch (error) {
      this.notificar(error instanceof SyntaxError ? 'El archivo no contiene una copia JSON válida.' : error.message);
    }
  }

  abrirPase() {
    this.abrir(`${tituloDialogo('Pase de turno', 'Comparte la programación de hoy y mañana con tu equipo.')}
      <label>Mensaje<textarea id="texto-pase" rows="8" readonly>${h(textoPase(this.datos,this.fecha))}</textarea></label>
      <div class="dialog-actions">${boton('Copiar texto','copiar','','secondary')}${navigator.share ? boton('Compartir','compartir','compartir','primary') : ''}</div>`);
  }

  async copiarPase() {
    const campo = this.editor.querySelector('#texto-pase');
    try {
      await navigator.clipboard.writeText(campo.value);
      this.editor.close();
      this.notificar('Pase de turno copiado.');
    } catch {
      campo.focus();
      campo.select();
      if (document.execCommand('copy')) {
        this.editor.close();
        this.notificar('Pase de turno copiado.');
      }
    }
  }

  async compartirPase() {
    const text = this.editor.querySelector('#texto-pase').value;
    try {
      await navigator.share({ title:'Onda Viva · Pase de turno', text });
      this.editor.close();
    } catch (error) {
      if (error.name !== 'AbortError') await this.copiarPase();
    }
  }
}

function celdaCsv(valor) {
  const seguro = /^[\s\u200B]*[=+\-@\t\r\n]/.test(valor) ? "'" + valor : valor;
  return '"' + seguro.replaceAll('"', '""') + '"';
}

function descargar(nombre, contenido, tipo) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

customElements.define('onda-cabina', Cabina);

export function activarOffline() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // La edición servida sin compilar sigue disponible en línea.
    });
  }
}
