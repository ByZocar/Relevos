"""Empaqueta los archivos de la entrega y comprueba que se puedan leer."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
ENTREGA = DIST / "entrega"
NATIVO = DIST / "nativo"
ARCHIVO = ENTREGA / "Onda-Viva-entrega.zip"
VIDEO = ENTREGA / "Onda-Viva-Demo.mp4"

LEEME = """ONDA VIVA · RELEVOS AL AIRE

Edición Angular:
https://relevos-al-aire.vercel.app/

Edición HTML, CSS y JavaScript:
https://relevos-al-aire.vercel.app/concurso/

sitio-nativo/ contiene los archivos listos para servir en un alojamiento estático.
codigo/ contiene el código, la guía de uso, las pruebas y el guion de presentación.
Onda-Viva-Demo.mp4 muestra el flujo con narración sintética y subtítulos en español.
Para el envío oficial, los participantes deben explicar el trabajo con sus propias voces.

Puedes probar el sitio estático con Python desde la carpeta extraída:
  python -m http.server 8080 --directory sitio-nativo
Después abre http://localhost:8080.
"""


def agregar_carpeta(archivo, ruta, destino):
    for entrada in sorted(ruta.rglob("*")):
        if entrada.is_file() and "__pycache__" not in entrada.parts:
            archivo.write(entrada, Path(destino) / entrada.relative_to(ruta))


def main():
    assert (NATIVO / "index.html").is_file()
    assert VIDEO.stat().st_size > 50_000
    with ZipFile(ARCHIVO, "w", ZIP_DEFLATED, compresslevel=6) as archivo:
        archivo.writestr("LEEME.txt", LEEME)
        archivo.write(VIDEO, VIDEO.name)
        agregar_carpeta(archivo, NATIVO, "sitio-nativo")
        for carpeta in ("web", "angular", "scripts"):
            agregar_carpeta(archivo, ROOT / carpeta, "codigo/" + carpeta)
        for descriptor in (".gitignore", ".vercelignore", "package.json", "package-lock.json", "angular.json",
                            "tsconfig.json", "vercel.json", "README.md", "ENTREGA.md"):
            archivo.write(ROOT / descriptor, Path("codigo") / descriptor)
    with ZipFile(ARCHIVO) as archivo:
        assert archivo.testzip() is None
        assert {"LEEME.txt", VIDEO.name, "sitio-nativo/index.html", "codigo/web/reglas.js", "codigo/ENTREGA.md"}.issubset(archivo.namelist())
        print(f"{ARCHIVO.name}: {len(archivo.namelist())} archivos verificados.")


if __name__ == "__main__":
    main()
