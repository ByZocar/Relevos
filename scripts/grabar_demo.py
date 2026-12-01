"""Graba una demostración con el navegador aislado y narración de Windows."""
import base64
import functools
from http.server import ThreadingHTTPServer
import json
from pathlib import Path
import subprocess
import threading
import time
import wave

import imageio_ffmpeg
from playwright.sync_api import expect, sync_playwright

from verificar_navegador import EDGE, ROOT, ServidorSilencioso, dialogo, ir

FRASES = [
    "Bienvenidos a Onda Viva. La coordinación puede ver de un vistazo cuántos programas tienen cobertura y cuáles necesitan ayuda hoy o mañana. La cabina responde al desplazamiento de la página.",
    "Abramos el pendiente de hoy. La bitácora sugiere presentadores activos según su carga semanal y saldo del mes. Antes de guardar, la coordinadora confirma con la persona. El pendiente pasa a cubierto.",
    "En la bitácora podemos buscar por programa o persona y acotar por estado o fecha. La exportación genera un archivo para abrir en una hoja de cálculo.",
    "El reporte mensual reúne las horas, los programas que faltan y el saldo de equidad. También se puede imprimir o guardar en PDF. En Ajustes puedes descargar una copia para otro computador.",
    "En reglas punto jota ese, impedimento verifica el límite semanal y los cruces de horario. En datos punto jota ese, guardar y leer mantienen la bitácora en este navegador.",
    "La decisión de diseño fue conservar el historial cuando alguien sale del equipo. Al archivar a un presentador, su trabajo anterior permanece en los reportes. Desde el celular, el pase de turno permite compartir las franjas sin incluir los motivos de las ausencias.",
]


def voces(carpeta):
    (carpeta / "frases.json").write_text(json.dumps(FRASES, ensure_ascii=True), encoding="ascii")
    comando = r"""
Add-Type -AssemblyName System.Speech
$locutora = New-Object System.Speech.Synthesis.SpeechSynthesizer
$locutora.SelectVoice('Microsoft Helena Desktop')
$locutora.Rate = 1
$frases = Get-Content -Raw -LiteralPath 'frases.json' | ConvertFrom-Json
for ($i = 0; $i -lt $frases.Length; $i++) {
  $audio = Join-Path (Get-Location).Path ('voz-' + $i + '.wav')
  $locutora.SetOutputToWaveFile($audio)
  $locutora.Speak($frases[$i])
}
$locutora.Dispose()
"""
    subprocess.run(["powershell.exe", "-NoProfile", "-Command", comando], cwd=carpeta, check=True)
    pistas = []
    for i in range(len(FRASES)):
        with wave.open(str(carpeta / f"voz-{i}.wav"), "rb") as audio:
            pistas.append((audio.getparams(), audio.readframes(audio.getnframes())))
    return pistas


def poner_codigo(page):
    reglas = (ROOT / "web/reglas.js").read_text(encoding="utf-8").split("export function impedimento", 1)[1].split("export function validarRelevo", 1)[0]
    datos = (ROOT / "web/datos.js").read_text(encoding="utf-8").split("export function leer", 1)[1].split("export function observarCambios", 1)[0]
    page.evaluate("""([reglas, datos]) => {
      document.querySelector('onda-app').hidden = true;
      const panel = document.createElement('main');
      panel.id = 'codigo-demo';
      panel.style.cssText = 'min-height:100vh;background:#211b39;color:white;padding:55px 45px';
      const titulo = document.createElement('h1');
      titulo.textContent = 'Cómo funciona la bitácora';
      titulo.style.cssText = 'font-size:48px;margin-bottom:28px';
      panel.append(titulo);
      for (const [archivo, texto] of [['web/reglas.js', reglas], ['web/datos.js', datos]]) {
        const nombre = document.createElement('h2');
        nombre.textContent = archivo;
        nombre.style.color = '#dafe84';
        const pre = document.createElement('pre');
        pre.textContent = texto.trim();
        pre.style.cssText = 'background:#151023;padding:16px;border-radius:12px;font:14px/1.55 monospace;white-space:pre-wrap';
        panel.append(nombre, pre);
      }
      document.body.append(panel);
    }""", ["export function impedimento" + reglas, "export function leer" + datos])


def poner_cierre(page, movil):
    captura = base64.b64encode(movil.read_bytes()).decode("ascii")
    page.evaluate("""captura => {
      const panel = document.querySelector('#codigo-demo');
      panel.style.display = 'grid';
      panel.style.gridTemplateColumns = '1fr 305px';
      panel.style.alignItems = 'center';
      panel.style.gap = '35px';
      panel.replaceChildren();
      const texto = document.createElement('div');
      const titulo = document.createElement('h1');
      titulo.textContent = 'Cada relevo cuenta.';
      titulo.style.cssText = 'font-size:65px;color:#dafe84';
      const subtitulo = document.createElement('p');
      subtitulo.textContent = 'Onda Viva · Relevos al aire';
      subtitulo.style.cssText = 'font-size:24px;margin-top:18px';
      texto.append(titulo, subtitulo);
      const img = document.createElement('img');
      img.src = 'data:image/png;base64,' + captura;
      img.alt = 'Onda Viva desde el celular';
      img.style.cssText = 'width:100%;max-height:670px;object-fit:contain;border-radius:18px';
      panel.append(texto, img);
    }""", captura)


def grabar(url, carpeta, pistas):
    tiempos = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=str(EDGE) if EDGE.exists() else None)
        context = browser.new_context(
            viewport={"width": 1280, "height": 800}, device_scale_factor=1,
            record_video_dir=str(carpeta), record_video_size={"width": 1280, "height": 800},
        )
        page = context.new_page()
        origen = time.monotonic()

        def narrar():
            i = len(tiempos)
            tiempos.append(time.monotonic() - origen)
            params, _ = pistas[i]
            return params.nframes / params.framerate

        def esperar(segundos):
            page.wait_for_timeout(round(segundos * 1000))

        page.goto(url)
        expect(page.get_by_role("heading", name="El aire no se detiene.")).to_be_visible()
        page.evaluate("document.fonts.ready")
        duracion = narrar()
        esperar(duracion * .43)
        page.evaluate("scrollTo({top:350, behavior:'smooth'})")
        esperar(duracion * .58)

        page.get_by_role("button", name="Buscar relevo para Despierta Onda").click()
        duracion = narrar()
        esperar(duracion * .5)
        d = dialogo(page, "Editar relevo")
        d.get_by_role("button", name="Elegir a", exact=False).first.click()
        esperar(duracion * .19)
        d.get_by_role("button", name="Guardar relevo").click()
        esperar(duracion * .32)

        ir(page, "Bitácora")
        duracion = narrar()
        esperar(duracion * .21)
        page.get_by_role("searchbox", name="Buscar").press_sequentially("Despierta", delay=95)
        esperar(duracion * .13)
        page.locator("#filtros").get_by_label("Estado").select_option("Cubierto")
        esperar(duracion * .62)

        ir(page, "Reportes")
        duracion = narrar()
        esperar(duracion * .46)
        page.evaluate("scrollTo({top:320, behavior:'smooth'})")
        esperar(duracion * .26)
        ir(page, "Ajustes")
        esperar(duracion * .29)

        poner_codigo(page)
        esperar(.4)
        esperar(narrar() + .25)

        poner_cierre(page, ROOT / "dist/verificacion/movil.png")
        esperar(.35)
        esperar(narrar() + 1.3)

        video = page.video
        context.close()
        ruta = video.path()
        browser.close()
    return ruta, tiempos


def subtitulo(segundos):
    ms = round(segundos * 1000)
    horas, ms = divmod(ms, 3600000)
    minutos, ms = divmod(ms, 60000)
    segundos, ms = divmod(ms, 1000)
    return f"{horas:02d}:{minutos:02d}:{segundos:02d},{ms:03d}"


def exportar(video, pistas, tiempos, carpeta, entrega):
    audio = carpeta / "narracion.wav"
    srt = carpeta / "subtitulos.srt"
    lineas = []
    with wave.open(str(audio), "wb") as pista:
        params = pistas[0][0]
        pista.setparams(params)
        posicion = 0
        for i, ((voz, contenido), tiempo) in enumerate(zip(pistas, tiempos, strict=True)):
            inicio = max(posicion, round(tiempo * params.framerate))
            pista.writeframes(b"\x00" * (inicio - posicion) * params.sampwidth * params.nchannels)
            pista.writeframes(contenido)
            posicion = inicio + voz.nframes
            lineas.append(f"{i + 1}\n{subtitulo(tiempo)} --> {subtitulo(tiempo + voz.nframes / voz.framerate)}\n{FRASES[i]}\n")
        pista.writeframes(b"\x00" * round(1.25 * params.framerate) * params.sampwidth * params.nchannels)
    srt.write_text("\n".join(lineas), encoding="utf-8")
    subprocess.run([
        imageio_ffmpeg.get_ffmpeg_exe(), "-hide_banner", "-loglevel", "error", "-y",
        "-i", str(video), "-i", str(audio), "-i", str(srt), "-map", "0:v", "-map", "1:a", "-map", "2:s",
        "-c:v", "libx264", "-preset", "fast", "-crf", "22", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "96k", "-c:s", "mov_text", "-metadata:s:s:0", "language=spa",
        "-movflags", "+faststart", "-shortest", str(entrega / "Onda-Viva-Demo.mp4"),
    ], check=True)


def main():
    carpeta = ROOT / "dist/verificacion/grabacion"
    entrega = ROOT / "dist/entrega"
    carpeta.mkdir(parents=True, exist_ok=True)
    entrega.mkdir(parents=True, exist_ok=True)
    pistas = voces(carpeta)
    handler = functools.partial(ServidorSilencioso, directory=ROOT / "dist/onda-viva/browser")
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as servidor:
        threading.Thread(target=servidor.serve_forever, daemon=True).start()
        try:
            ruta, tiempos = grabar(f"http://127.0.0.1:{servidor.server_port}/", carpeta, pistas)
        finally:
            servidor.shutdown()
    exportar(ruta, pistas, tiempos, carpeta, entrega)


if __name__ == "__main__":
    main()
