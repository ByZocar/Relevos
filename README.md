# Onda Viva · Relevos al aire

La bitácora de una radio juvenil. Permite registrar una ausencia, buscar quién puede cubrirla y cerrar el mes desde el mismo dispositivo. La demostración incluye 34 presentadores ficticios y una parrilla de ocho programas.

[Probar la edición Angular](https://relevos-al-aire.vercel.app/) · [Probar la edición nativa del concurso](https://relevos-al-aire.vercel.app/concurso/)

## Probar el flujo

1. En **Inicio**, abre **Buscar relevo** para el pendiente de hoy.
2. Elige una sugerencia y verifica el estado **Cubierto**. Confirma con **Guardar relevo**.
3. En **Bitácora**, busca el programa y exporta el resultado en CSV. En **Reportes**, consulta las horas, las franjas sin relevo y el saldo de equidad. **Imprimir / PDF** abre la función de impresión del navegador.
4. En **Ajustes**, descarga un JSON para trasladar la bitácora. **Borrar todos los datos** pide confirmación. Empieza agregando presentadores y programas en **Equipo**.

## Edición del concurso

La carpeta `web/` contiene el código en HTML, CSS y JavaScript que usan ambas ediciones. En la edición del concurso puedes servirla con cualquier servidor estático sin instalar paquetes ni ejecutar una compilación. Los módulos necesitan HTTP o HTTPS.

```sh
python -m http.server 8080 --directory web
```

Abre `http://localhost:8080`. Para generar una versión estática que también funcione fuera de línea, ejecuta `node scripts/nativo.mjs` y sirve `dist/nativo/`. El generador usa únicamente módulos integrados de Node. Los archivos de `dist/nativo/` se pueden publicar directamente en un alojamiento estático.

Las bases requieren consulta y acuerdo previo de la organización para usar herramientas adicionales. Usa la edición nativa si presentarás la aplicación sin ese acuerdo. El PDF dice «tres cosas» en un envío, enumera explícitamente el video y deja vacío el canal de entrega. Consulta a la organización para confirmar los otros dos elementos y el canal.

## Edición Angular con GSAP

```sh
npm ci
npm start
```

Abre `http://localhost:4200`. `npm run build` crea la publicación de Vercel en `dist/onda-viva/browser/`, incluida la edición nativa en `/concurso/`. La edición Angular añade la secuencia de entrada de la cabina, capas que reaccionan al desplazamiento, el medidor de progreso y el estado de conexión. Ambos modos respetan la preferencia de movimiento reducido. Las dos ediciones en Vercel comparten la bitácora en el mismo navegador. Usa **Copia de seguridad** para pasarla a otro navegador o a otro computador.

## Leer el código

| Archivo | Qué contiene |
| --- | --- |
| `web/reglas.js` | Validaciones, calendario semanal, choques, sugerencias y cálculos |
| `web/datos.js` | Datos ficticios, persistencia y validación de copias |
| `web/cabina.js` | Acciones de los formularios, navegación, exportación y restauración |
| `web/vistas.js` y `web/dialogos.js` | Vistas, gráficas y formularios |
| `web/styles.css` | Identidad visual, impresión y adaptación al celular |
| `angular/main.ts` | Componente Angular, estado de conexión y orquestación de animaciones |
| `scripts/offline.mjs` | Generación del caché de instalación para ambas ediciones |

La semana empieza el lunes y la fecha operativa corresponde a Bogotá. Solo **Cubierto** cuenta para el límite, las horas y los saldos. Dos franjas pueden tocarse en el extremo. Si se cruzan, el registro comprueba coberturas y ausencias que figuran en la bitácora. Las sugerencias muestran carga semanal y saldo mensual. La disponibilidad fuera de la bitácora se confirma con la persona.

Los programas proponen sus horarios al registrar un relevo, y cada registro conserva sus propias horas. El historial conserva las referencias a nombres archivados. El pase de turno incluye el estado, el programa, las horas y la cobertura acordada. Los motivos y observaciones quedan en la bitácora.

## Verificación

`npm test` ejecuta siete pruebas de reglas. Con Playwright para Python instalado, `python scripts/verificar_navegador.py` prueba los dos sitios compilados. [Lee las decisiones de UX y la pauta para grabar.](ENTREGA.md)
