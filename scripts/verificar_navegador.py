"""Prueba los flujos principales con Microsoft Edge y una bitácora ficticia aislada."""
import argparse
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
EDGE = Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")


class ServidorSilencioso(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def ir(page, vista):
    page.get_by_role("navigation", name="Navegación principal").get_by_role("link", name=vista, exact=True).click()


def dialogo(page, title):
    return page.get_by_role("dialog", name=title)


def crear_cobertura(page, fecha, programa="g0", titular="p0", relevo="p1", inicio=None, fin=None):
    page.get_by_role("button", name="Nuevo relevo", exact=True).click()
    d = dialogo(page, "Nuevo relevo")
    d.locator("[name=fecha]").fill(fecha)
    d.get_by_label("Programa").select_option(programa)
    if inicio:
        d.get_by_label("Hora de inicio").fill(inicio)
    if fin:
        d.get_by_label("Hora de fin").fill(fin)
    d.get_by_label("Titular que se ausenta").select_option(titular)
    d.get_by_label("Motivo").select_option("Permiso")
    d.get_by_label("Estado").select_option("Cubierto")
    d.get_by_label("Presentador de relevo").select_option(relevo)
    d.get_by_role("button", name="Guardar relevo").click()
    return d


def confirmar(page, titulo, boton):
    dialogo(page, titulo).get_by_role("button", name=boton, exact=True).click()


def esperar_offline(page):
    esperado = "new URL('./sw.js', location.href).href"
    page.wait_for_function(f"async () => (await navigator.serviceWorker.getRegistration())?.active?.scriptURL === {esperado}")
    controlado = f"navigator.serviceWorker.controller?.scriptURL === {esperado}"
    if not page.evaluate(controlado):
        page.reload()
    page.wait_for_function(controlado)


def flujo(page, context, url, screenshots, edicion):
    errores = []
    page.on("pageerror", lambda err: errores.append(str(err)))
    assert page.goto(url).ok
    expect(page.get_by_role("heading", name="El aire no se detiene.")).to_be_visible()
    expect(page.locator(".priority-list li")).to_have_count(2)
    page.evaluate("document.fonts.ready")
    if screenshots:
        page.screenshot(path=screenshots / f"inicio-{edicion}.png", animations="disabled")
    if edicion == "angular":
        expect(page.locator(".scroll-progress")).to_have_css("transform", "matrix(0, 0, 0, 1, 0, 0)")
        page.evaluate("scrollTo(0, 380)")
        page.wait_for_function("getComputedStyle(document.querySelector('.scroll-progress')).transform !== 'matrix(0, 0, 0, 1, 0, 0)'")
        page.evaluate("scrollTo(0, 0)")

    # Resolver la ausencia urgente y validar que desaparece de la alerta.
    page.get_by_role("button", name="Buscar relevo para Despierta Onda").click()
    d = dialogo(page, "Editar relevo")
    expect(d.locator("details")).to_have_attribute("open", "")
    d.get_by_role("button", name="Elegir a", exact=False).first.click()
    expect(d.get_by_label("Estado")).to_have_value("Cubierto")
    d.get_by_role("button", name="Guardar relevo").click()
    expect(page.locator(".priority-list li")).to_have_count(1)
    page.reload()
    expect(page.locator(".priority-list li")).to_have_count(1)

    # Abrir por teclado, cerrar con Escape y recuperar el foco.
    nuevo = page.get_by_role("button", name="Nuevo relevo", exact=True)
    nuevo.focus()
    page.keyboard.press("Enter")
    expect(dialogo(page, "Nuevo relevo")).to_be_visible()
    page.keyboard.press("Escape")
    expect(nuevo).to_be_focused()

    ir(page, "Bitácora")
    d = crear_cobertura(page, "2030-01-07", fin="06:59")
    expect(d.get_by_role("alert")).to_contain_text("posterior")
    d.get_by_label("Hora de fin").fill("08:00")
    d.get_by_label("Presentador de relevo").select_option("p0")
    d.get_by_role("button", name="Guardar relevo").click()
    expect(d.get_by_role("alert")).to_contain_text("distintas")
    d.get_by_label("Presentador de relevo").select_option("p1")
    d.get_by_role("button", name="Guardar relevo").click()
    expect(d).to_be_hidden()
    d = crear_cobertura(page, "2030-01-07", "g1", "p2", "p1", "07:55", "09:00")
    expect(d.get_by_role("alert")).to_contain_text("Choque de horario")
    d.get_by_role("button", name="Cancelar").click()
    for fecha in ["2030-01-08", "2030-01-09"]:
        expect(crear_cobertura(page, fecha)).to_be_hidden()
    d = crear_cobertura(page, "2030-01-10")
    expect(d.get_by_role("alert")).to_contain_text("3 relevos")
    d.get_by_role("button", name="Cancelar").click()

    page.get_by_role("searchbox", name="Buscar").fill("gomez")
    page.locator("#filtros").get_by_label("Desde").fill("2030-01-07")
    page.locator("#filtros").get_by_label("Estado").select_option("Cubierto")
    expect(page.locator("#resultados")).to_have_text("3 registros")
    expect(page.locator(".relevos tbody tr").first).to_contain_text("9 de ene")
    with page.expect_download() as info:
        page.get_by_role("button", name="Exportar CSV").click()
    texto = Path(info.value.path()).read_text(encoding="utf-8-sig")
    assert '"Fecha";"Programa"' in texto and texto.count("Andrés Pinto") == 3

    # Eliminar tiene confirmación y cancelar conserva el registro.
    page.locator(".relevos tbody tr").first.get_by_role("button").click()
    dialogo(page, "Editar relevo").get_by_role("button", name="Eliminar", exact=True).click()
    confirmar(page, "¿Eliminar este relevo?", "Cancelar")
    expect(dialogo(page, "Editar relevo")).to_be_visible()
    dialogo(page, "Editar relevo").get_by_role("button", name="Eliminar", exact=True).click()
    confirmar(page, "¿Eliminar este relevo?", "Eliminar relevo")
    expect(page.locator("#resultados")).to_have_text("2 registros")

    ir(page, "Equipo")
    expect(page.locator(".team-item")).to_have_count(34)
    page.get_by_role("button", name="Agregar presentador").click()
    d = dialogo(page, "Agregar presentador")
    d.get_by_label("Nombre").fill("Andrea Prueba")
    d.get_by_role("button", name="Guardar").click()
    expect(page.locator(".team-item")).to_have_count(35)
    page.get_by_role("button", name="Editar Andrea Prueba").click()
    d = dialogo(page, "Editar presentador")
    d.get_by_label("Nombre").fill("Andrea Aula")
    d.get_by_role("button", name="Guardar").click()
    page.get_by_role("button", name="Editar Andrea Aula").click()
    dialogo(page, "Editar presentador").get_by_role("button", name="Eliminar").click()
    confirmar(page, "¿Eliminar Andrea Aula?", "Eliminar")
    expect(page.locator(".team-item")).to_have_count(34)
    page.get_by_role("button", name="Programas", exact=True).click()
    page.get_by_role("button", name="Agregar programa").click()
    d = dialogo(page, "Agregar programa")
    d.get_by_label("Nombre").fill("Taller de Sonido")
    d.get_by_label("Hora de inicio").fill("20:00")
    d.get_by_label("Hora de fin").fill("21:00")
    d.get_by_role("button", name="Guardar").click()
    expect(page.get_by_role("button", name="Editar Taller de Sonido")).to_be_visible()
    page.get_by_role("button", name="Editar Despierta Onda").click()
    dialogo(page, "Editar programa").get_by_role("button", name="Archivar").click()
    confirmar(page, "¿Archivar Despierta Onda?", "Archivar")
    expect(page.get_by_text("Archivado · visible en el historial")).to_be_visible()

    ir(page, "Reportes")
    page.locator("#reporte-mes").fill("2030-01")
    expect(page.get_by_role("heading", name="Saldo de equidad")).to_be_visible()
    expect(page.get_by_text("2 h", exact=True).first).to_be_visible()
    page.evaluate("window.print = () => { window.reporteImpreso = true; }")
    page.get_by_role("button", name="Imprimir / PDF").click()
    assert page.evaluate("window.reporteImpreso")
    page.emulate_media(media="print")
    expect(page.locator("#imprimible")).to_be_visible()
    assert page.pdf().startswith(b"%PDF")
    page.emulate_media(media="screen")

    ir(page, "Ajustes")
    with page.expect_download() as info:
        page.get_by_role("button", name="Descargar copia").click()
    copia = Path(info.value.path()).read_bytes()
    page.get_by_role("button", name="Borrar todos los datos").click()
    confirmar(page, "¿Borrar todos los datos?", "Borrar todo")
    page.locator("#archivo").set_input_files({"name": "invalida.json", "mimeType": "application/json", "buffer": b"{}"})
    expect(page.locator("#toast")).to_contain_text("Onda Viva")
    page.locator("#archivo").set_input_files({"name": "copia.json", "mimeType": "application/json", "buffer": copia})
    confirmar(page, "¿Restaurar esta copia?", "Restaurar")
    expect(page.locator("#toast")).to_contain_text("Copia restaurada")

    # Tras la primera carga, el service worker conserva la interfaz y el guardado local.
    esperar_offline(page)
    context.set_offline(True)
    page.reload()
    expect(page.get_by_role("heading", name="Ajustes")).to_be_visible()
    if edicion == "angular":
        expect(page.locator(".offline-banner")).to_be_visible()
    ir(page, "Inicio")
    page.get_by_role("button", name="Preparar pase").click()
    texto = page.locator("#texto-pase").input_value()
    assert "Onda Viva · Pase de turno" in texto and "Cita médica" not in texto
    page.keyboard.press("Escape")
    ir(page, "Equipo")
    page.get_by_role("button", name="Presentadores", exact=True).click()
    expect(page.locator(".team-item")).to_have_count(34)
    context.set_offline(False)
    assert not errores, errores
    print(f"{edicion.capitalize()}: registro, edición, choques, límite, CSV, PDF, catálogos, JSON y modo offline verificados.")


def movil(browser, url, screenshots):
    context = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                                  reduced_motion="reduce", device_scale_factor=1)
    page = context.new_page()
    assert page.goto(url).ok
    expect(page.get_by_role("heading", name="El aire no se detiene.")).to_be_visible()
    page.evaluate("document.fonts.ready")
    if screenshots:
        page.screenshot(path=screenshots / "movil.png", animations="disabled")
    page.set_viewport_size({"width": 320, "height": 720})
    for vista in ["Inicio", "Bitácora", "Equipo", "Reportes", "Ajustes"]:
        ir(page, vista)
        actual = page.evaluate("({ w: document.documentElement.scrollWidth, v: innerWidth })")
        assert actual["w"] <= actual["v"], (vista, actual)
    page.get_by_role("button", name="Nuevo relevo").click()
    expect(dialogo(page, "Nuevo relevo")).to_be_visible()
    expect(page.locator("dialog[open]")).to_have_css("max-height", "calc(100% - 24px)")
    page.get_by_role("button", name="Cancelar").click()
    expect(dialogo(page, "Nuevo relevo")).to_be_hidden()
    print("Móvil: 320 px, navegación táctil, diálogo y movimiento reducido verificados.")
    context.close()


def convivencia(browser, angular, nativo):
    context = browser.new_context()
    page = context.new_page()
    assert page.goto(angular).ok
    expect(page.locator('onda-app')).to_be_visible()
    esperar_offline(page)
    assert page.goto(nativo).ok
    expect(page.locator('body.native')).to_be_visible()
    esperar_offline(page)
    nueva = context.new_page()
    assert nueva.goto(angular).ok
    esperar_offline(nueva)
    context.set_offline(True)
    nueva.reload()
    expect(nueva.locator('onda-app')).to_be_visible()
    page.reload()
    expect(page.locator('body.native')).to_be_visible()
    context.close()
    print('Vercel: ediciones Angular y nativa verificadas con cachés independientes.')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screenshots", type=Path)
    parser.add_argument("--url")
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    handler = functools.partial(ServidorSilencioso, directory=ROOT / "dist")
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as servidor, sync_playwright() as playwright:
        threading.Thread(target=servidor.serve_forever, daemon=True).start()
        base = "http://127.0.0.1:" + str(servidor.server_port)
        browser = playwright.chromium.launch(executable_path=str(EDGE) if EDGE.exists() else None)
        ediciones = ([("angular", args.url), ("nativo", args.url.rstrip('/') + '/concurso/')] if args.url else [
            ("angular", base + "/onda-viva/browser/"), ("nativo", base + "/nativo/")])
        try:
            for edicion, url in ediciones:
                context = browser.new_context(viewport={"width": 1440, "height": 960}, accept_downloads=True)
                flujo(context.new_page(), context, url, args.screenshots, edicion)
                context.close()
            movil(browser, ediciones[0][1], args.screenshots)
            if args.url:
                convivencia(browser, ediciones[0][1], ediciones[1][1])
        finally:
            browser.close()
            servidor.shutdown()


if __name__ == "__main__":
    main()
