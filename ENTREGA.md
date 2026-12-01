# Reto Relevos al aire · Diseño y presentación

## De los testimonios a la interfaz

| Evidencia pública | Decisión de diseño |
| --- | --- |
| Coordinadores de turnos describen el trabajo de cruzar rutas y horarios y la utilidad de ofrecer únicamente a compañeros elegibles. | **Buscar relevo** excluye el titular, choques y personas con tres coberturas. Muestra la carga detrás de cada sugerencia. [Conversación en r/managers](https://www.reddit.com/r/managers/comments/1myp0ga/tips_for_keeping_complex_shift_schedules_organized/) |
| Personal de restaurantes describe chats difíciles de seguir y equipos donde el coordinador tiene la última palabra sobre los cambios. | Inicio agrupa las ausencias pendientes de hoy y mañana. La coordinadora confirma antes de asignar. El pase de turno viaja por el canal que ya usa el equipo. [Conversación en r/Serverlife](https://www.reddit.com/r/Serverlife/comments/1qau5mp/restaurant_workers_what_apps_does_your_job_use/) |
| Una persona explica que, tras aceptar un turno, necesita poder comprobar cuándo quedó y planear el día. | La bitácora guarda la hora exacta y el estado explícito. El mensaje para compartir incluye la franja y quién tomó el micrófono. [Testimonio en r/Serverlife](https://www.reddit.com/r/Serverlife/comments/1v02zql/how_should_i_go_about_this/) |
| La emisora comunitaria KSQD usa un listado de reemplazos y un calendario de sustituciones. | La parrilla y el equipo pueden editarse desde la interfaz. La recomendación parte de presentadores activos del catálogo. [Manual de KSQD](https://ksqd.org/ksqd-programmer-handbook/) |
| W3C documenta el tamaño de los objetivos táctiles y la reducción del movimiento en la interfaz. | Controles principales de 44 px, enfoque visible y transiciones prescindibles cuando la persona prefiere movimiento reducido. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) |

La investigación usa testimonios públicos de personas que gestionan o cubren turnos y documentos de emisoras. Las pruebas reproducibles simulan a la coordinadora en navegadores aislados. Queda sin medir el desempeño de coordinadoras reales con este prototipo.

## Cobertura de las bases

| Nivel | Funciones |
| --- | --- |
| 1 | Formulario, reglas de fecha/personas/horario, límite de tres por semana, orden del más reciente al más antiguo, sugerencias, borrado con confirmación, persistencia, contadores, demo reiniciable y diseño adaptable |
| 2 | Búsqueda y filtros, resumen mensual, alertas de hoy y mañana, edición de catálogos y exportación CSV de los resultados visibles |
| 3 | Choques de cobertura, respaldo JSON recuperable, saldo de equidad, reporte imprimible y gráficas |
| Aportes propios | Pase de turno, prioridad explicable, instalación móvil y operación sin conexión después de la primera visita |

## Pauta de video de máximo cinco minutos

| Tiempo | Qué mostrar y explicar |
| --- | --- |
| 0:00–0:25 | Preséntate. Muestra el Inicio y explica quién usa la bitácora. Baja un poco para que se vea cómo reacciona la cabina al desplazamiento. |
| 0:25–1:10 | Abre el pendiente de hoy. Elige una sugerencia y confirma. Señala cómo desaparece de la alerta y dónde aparece como cubierto. |
| 1:10–1:55 | Registra otro relevo. Muestra cómo se proponen las horas del programa. Provoca una hora final incorrecta y corrígela. Busca el registro por nombre, exporta y recarga. |
| 1:55–2:35 | Abre Reportes. Explica horas, saldo y el PDF. Muestra el respaldo y el pase de turno en el celular. |
| 2:35–3:45 | Abre `reglas.js` y explica `validarRelevo`, `cargaSemanal` e `impedimento`. En `datos.js`, muestra dónde se lee y guarda el JSON. |
| 3:45–4:30 | Explica la decisión difícil: quitar un presentador de futuras asignaciones y seguir mostrando su trabajo anterior. Muestra el archivado y el historial. Cierra con la dirección pública. |

Si concursan en pareja, ambos deben aparecer y explicar. Usa los nombres y programas ficticios del demo. La demostración grabada, si se adjunta, sirve como material para una presentación con la voz de los autores.

## Créditos de la interfaz

La fotografía de cabina se generó con ImageGen y se optimizó como `web/assets/cabina.webp`. Manrope y Space Grotesk se incluyen con sus licencias OFL. La edición Angular usa GSAP y ScrollTrigger.

> Create a single photographic hero background for an editorial community youth radio broadcast control dashboard. Landscape aspect ratio 3:2. Deep nearly black midnight indigo studio, subtle violet ambient haze. A beautiful real black studio broadcast dynamic microphone with slatted metal grille and black articulated suspension arm, large prominent three-quarter close-up on the right 55% of the image, microphone pointing diagonally toward bottom left. Sophisticated fine lilac rim light on the black microphone and a little saturated violet behind it, dark negative space on the left dissolving to deep near-black. Acoustic studio wall with subtle details and gentle film grain. Visually dramatic refined radio production photography with highly realistic texture, premium music editorial, human-free. No text, no letters, no symbols, no logos, no UI, no borders, no waveform. Make silhouette readable, not too dark.
