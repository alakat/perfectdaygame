---
id: PEND-EXP-CARTUCHO
type: doc
title: Pendientes de arreglar en la prueba del Cartucho isométrico
status: vigente
tags: [pendientes, cartucho, interfaz]
relations:
  related: [DEC-086, DEC-092]
---

# Pendientes de arreglar en la prueba del Cartucho isométrico

Anotaciones de Miki para arreglar en la rama `perfectday/exp-cartucho`. Cada entrada se marca como hecha con su commit.

| # | Fecha | Pantalla | Qué pasa | Qué pide Miki | Estado |
|---|---|---|---|---|---|
| P-01 | 2026-12-08 | Despliegue | El menú contextual de la unidad tapa celdas del tablero; es incómodo. | Que salga desde la posición más baja y a la derecha de la unidad y se despliegue hacia abajo, para que no tape nada. | hecho (commit ad15820); falta la prueba de Miki |
| P-02 | 2026-12-08 | Combate (tablero) | La unidad activa no se distingue de las demás en el tablero. | Una marca que resalte la unidad activa. | hecho (commit ad15820); falta la prueba de Miki |
| P-03 | 2026-12-08 | La Senda (cambio de día) | El cambio de día no se nota, y es importante. | Al cambiar de día, mensaje «Nuevo día, los enemigos son más poderosos». Con cada día, los enemigos se refuerzan: de momento, +10 % de vida. La regla va aparte (configurable en `senda.json`) para poder cambiarla u optimizarla después. Será DEC-095. | hecho en la ola 1-2 (DEC-097: +10 % de vida por día, sumado al +5 % de presupuesto de DEC-072; mensaje TC-953); falta la prueba de Miki |
| P-04 | 2026-12-08 | Toda acción que dé experiencia | Al elegir la mini objetivo no se sabe cuánta experiencia tendrá ni si subirá de rango. | Siempre que una acción dé experiencia, al seleccionar la mini objetivo se ve su experiencia final (acumulada + ganada, sobre el umbral) y si subiría de rango. Los valores los calcula el núcleo (DEC-079). | hecho en la ola 1 con el alcance de las notas (campamento y encuentros, TC-963); falta la prueba de Miki |
| P-05 | 2026-12-08 | Ficha de la unidad (La Senda) | La nota «Al defenderse: un Soldado de rango 1 le acierta un 100 % de las veces con Espada y le quita 378 PV por golpe» no se entiende: no queda claro quién es ese Soldado ni de qué mini se habla. | Redactarla con claridad. | hecho (commit 557e8c4); falta la prueba de Miki |
| P-06 | 2026-12-08 | Toda la interfaz | La fuente de los números es algo confusa. | Buscar una fuente más legible para las cifras. | sustituida por P-16 (2026-12-09): sin comparativa, fuente estándar ya |
| P-07 | 2026-12-08 | Cabecera de La Senda (barra superior) | Los recursos de la barra superior no se explican. | Al pasar el ratón sobre cada recurso (oro, provisiones, reloj, compañía…), un popup con su explicación: qué es, para qué sirve y cómo se gana o se gasta. En táctil, al tocarlo. | hecho (commit 557e8c4); falta la prueba de Miki |
| P-08 | 2026-12-08 | Combate (tablero) | Encima de las unidades salen etiquetas «A1», «B2», etc., que solo distraen. | Quitarlas. Antes hay que comprobar si la línea de tiempo o el registro usan esos códigos para identificar a las unidades; si es así, cambiarlos allí por el nombre o el sprite (DEC-087). | hecho (commit ad15820); falta la prueba de Miki |
| P-09 | 2026-12-08 | Combate (tablero y ventana de unidad) | Estados como «marchito» (tras recibir Marchitar) no se ven en ningún sitio. | Cada estado activo tiene un icono visible sobre la mini o junto a ella, y en la ventana de la unidad. Al pasar el ratón o tocarlo, un popup explica qué le pasa exactamente: efecto, valor y duración restante. Ya hay iconos de estados aprobados (`hoja-estados`); revisar que cubren todos los estados del núcleo. | hecho con P-17 (commit 604975a, DEC-103); falta la prueba de Miki |
| P-10 | 2026-12-08 | Mapa de La Senda (marchar de noche) | De noche, la confirmación de marchar sale debajo del mapa; en pantallas pequeñas como la de Miki no se ve y parece un fallo. | Mostrarla como widget emergente junto al botón de marchar. | hecho (commit 557e8c4); falta la prueba de Miki |
| P-11 | 2026-12-08 | Combate (ataques cargados) | No hay feedback de si un ataque cargado ha impactado o ha fallado: falla en silencio y le vuelve a tocar a la unidad que lo cargó. | Animación específica del ataque cargado en tres momentos: mientras carga (la unidad se ve «cargando», con su objetivo o zona marcados), al resolverse con impacto y al resolverse con fallo (con el motivo si lo hay: objetivo fuera de la zona, muerto, etc.). También debe quedar en el registro. | hecho en la ola 1 (cargando, impacto y fallo con motivo, TC-977); falta la prueba de Miki |
| P-12 | 2026-12-08 | Fin de senda («Compartir») | Hoy «Compartir» copia un texto (`shareText` del núcleo, `ui/senda/Fases.tsx`). | Que sea una web: un enlace que lleve a una representación visual de la senda jugada. Paso a paso (combate, mercado, acampada…): contra quién luchaste y cómo acabó, quién subió de rango y qué decisiones tomaste (qué compraste, qué premio aceptaste, etc.). | hecho en la ola 4 (commit 2c7b6fe, DEC-111): enlace `/cronica#…` sin servidor; falta la prueba de Miki |
| P-13 | 2026-12-08 | Nueva senda (inicio de La Senda y elección de compañía) | Sigue pareciendo una web más que un videojuego. | Rediseñar la vista de nueva senda con aspecto de videojuego, con el mismo flujo que la pantalla de título: mockups generados con el pipeline de assets, elección de Miki e implementación. | hecho en la ola 4 con el mockup D (commits ea411cf y 1fea160, DEC-110); falta la prueba de Miki |
| P-14 | 2026-12-09 | Combate (línea de tiempo de UT) | La barra de unidades de tiempo es pequeña y confusa: se nota que hay información pero no se aprecia. | Rediseñarla para que se lea de un vistazo. Urgente: se cuela antes de la ola 4 como **ola 3.1**. | hecho en la ola 3.1: cola de turnos (commit 1ce57b4, DEC-102); falta la prueba de Miki |
| P-15 | 2026-12-09 | Combate (intención enemiga, DEC-098) | La marca de intención va sobre la unidad que recibe el golpe: es muy confusa y parece un estado. | Que la intención esté en la unidad enemiga que va a actuar, no en la que la recibe. | hecho en la ola 3 (commit 9866343, DEC-098); falta la prueba de Miki |
| P-16 | 2026-12-09 | Toda la interfaz | La fuente pixel sigue igual, se ve muy mal y todo se entiende confuso. | Poner una fuente estándar en toda la interfaz hasta fases más finales del desarrollo (la fuente con estilo se decidirá entonces). Sustituye a la comparativa de P-06. | hecho en la ola 3.1: Atkinson Hyperlegible con el conmutador `--pd-fuente-ui` (commit cbb1c13, DEC-101); validado por Miki el 2026-12-10: «ahora el juego es legible, lo dejamos así por ahora» |
| P-17 | 2026-12-09 | Ficha de la unidad y combate | Jugando, los estados que tienen las minis no salen en la ficha ni en ningún otro sitio, ni se explica qué hacen. | Que se vean los estados de cada mini y qué hacen. Reabre P-09: el código existe (`ui/combate/EstadosUnidad.tsx`, commit ad15820) y sus tests pasaban con datos preparados, pero en partida real no aparecen. Hay que reproducirlo jugando, encontrar la causa y cubrirlo con un E2E de partida real. | hecho en la ola 3.1 (commit 604975a, DEC-103): la ventana de la unidad se salía de la pantalla a 1280×720; falta la prueba de Miki |
| P-18 | 2026-12-10 | Combate (balance del asesino) | Respondiendo a la pregunta de las olas 1 y 2: los asesinos están muy desequilibrados, sus ataques siempre matan. | Reequilibrar al asesino (propio y rival) con las reglas v2 para que no derribe de un golpe casi siempre. Revisar con el simulador cuántos golpes de asesino son letales y ajustar en `senda.json`/catálogo (DEC-085, DEC-096). | hecho en la ola 7 (DEC-127, rama perfectday/exp-ola7): FUE del asesino −2 en La Senda; golpes letales del asesino propio 43,6 % → 29,8 % y del rival 3,4 % → 0,1 %; pendiente de que Miki lo valide jugando |

Notas:

- P-02: ya existe un anillo dorado en la activa (DEC-077, `board/Board.ts`, `ANILLO_ACTIVA`). Con los assets (DEC-091), el aro de veteranía y la base de bando probablemente lo tapan o lo confunden. Hay que revisarlo y buscar una marca que destaque: por ejemplo, un indicador sobre la cabeza o un anillo animado.
- P-04: según DEC-066, en batalla la experiencia no la da cada acción. Se reparte al acabar: 10 por participar, más las bonificaciones de MVP, élite y jefe. Fuera de batalla solo se compra (entrenar en el campamento, opciones de encuentro con coste). Alcance propuesto:
  - Campamento y encuentros: al elegir la mini se ve «acumulada + ganada → total/umbral» y si asciende.
  - Batalla: en el pronóstico del objetivo, si esa acción hace que la mini participe por primera vez, se ve la experiencia prevista al final de la batalla y el ascenso.
- P-05: el texto sale de `apps/client/src/ui/senda/Compania.tsx`, línea 619 aprox. (`senda-ficha-ser-acertada`). Es una referencia de aguante: cómo golpearía a ESTA mini un rival tipo (`rivalTipo`, aquí un Soldado rival de rango 1 con Espada). Redacción propuesta:
  - Título «Aguante ante un rival tipo».
  - Texto: «Un Soldado enemigo de rango 1 con Espada acertaría a esta unidad el 100 % de las veces y le quitaría 378 de sus N PV por golpe (unos K golpes para derribarla)».
  - Revisar también si 378 PV y el 100 % son correctos: parecen altos y podrían esconder un fallo de escala o de unidades.
- P-06: el Cartucho usa «Pixelify Sans» (`--c-fuente`, en `apps/client/src/ui/tokens.css`) casi en todo, también en las cifras, y «Atkinson Hyperlegible» para el texto largo. Opciones:
  - Una fuente pixel con dígitos más claros y tabulares para PV, UT, daño y porcentajes, por ejemplo «Silkscreen», «VT323» o «Press Start 2P», que es muy legible pero ancha.
  - Atkinson Hyperlegible con `font-variant-numeric: tabular-nums` solo en las cifras.
  - Preparar un mockup comparativo para que Miki elija.
- P-12: puntos de diseño por decidir.
  - De dónde salen los datos: el núcleo ya emite eventos de la senda (`RunEvent`) y existe la «Crónica» del fin de senda; la web sería esa crónica ampliada y visual.
  - Cómo viaja la senda en el enlace: codificada en la propia URL (semilla más decisiones, sin servidor, porque la senda es determinista) o guardada en el servidor con un identificador corto.
  - Quién puede verla: pública para cualquiera con el enlace, sin cuenta.
  - Relación con el análisis: comparte la pieza «parte generado de eventos» de `ANALISIS-feedback-y-dano.md`.
- P-01 afecta solo al menú contextual del **despliegue**. El menú de acciones del **combate** ya va fijo a la izquierda (DEC-092).
