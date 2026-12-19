---
id: ESP-011
type: especificacion
title: "La Senda v2: interfaz"
status: vigente
tags: [especificacion, plan, interfaz, ux, roguelite, la-senda, cliente]
relations:
  refines: [ESP-008]
  related: [ESP-010, ESP-012, DEC-039, DEC-042, DEC-048, DEC-084]
---

# ESP-011 — La Senda v2: interfaz

> Propuesta de interfaz de la segunda versión de La Senda, a partir de los comentarios de Miki tras su primera partida (2026-11-20). Refina la sección 11 de [[ESP-008]] y acompaña al rediseño de reglas de [[ESP-010]], con el que se reconcilió el 2026-11-20 ([[ESP-012]] §2): reloj por tramos, Experiencia, plazas a 80, 130 y 200, plantillas y asaltos, sin retirada y con muerte permanente por defecto. Estado: **vigente, aprobado por Miki el 2026-11-20**; nada de esto está implementado. La maqueta navegable (doce pantallas de 1440×900) se entrega aparte en un canvas de diseño; sus fuentes están en la sección 10.

## 1. Qué cambia y por qué

La interfaz de la primera versión es correcta pero casi toda es texto: listas, tablas de siglas y botones. Las capturas de la interfaz actual (sección 10) muestran los seis problemas que Miki señaló:

| Problema observado | Dónde | Respuesta en esta especificación |
|---|---|---|
| La pila de activación es una lista vertical en una columna lateral, lejos del tablero, y un ataque preparado no se distingue de una activación normal | `ActivationStack` en la pantalla de partida | Línea de tiempo horizontal encima del tablero (§5.1) |
| El tablero queda pegado a la izquierda y sin marco | `BoardView` | Tablero centrado con marco (§5.1) |
| El alcance de ataque se pinta con un amarillo al 18 % de opacidad | `Board.ts` (`fill(h.reach, 0xf2d84b, 0.18)`) | Tres capas con color, trama y borde distintos (§5.1, §7) |
| Los atributos son siglas en una tabla; no se explica para qué sirven | `UnitSheetPanel`, `FichaUnidad` | Iconos con ayuda y leyenda (§4, §5.2, §5.9) |
| El ascenso solo enseña dos botones «Fuerza: 1 → 2» | `Ascenso` en `Fases.tsx` | Ascenso con la unidad entera y previsualización (§5.7) |
| El reloj mezcla hora, minutos, franja, horas de plazo y horas sin acampar | `Cabecera`, `ArcoDelDia` | Cabecera por franjas y tramos, sin minutos (§5.3) |
| Las reliquias son una línea de texto en la cabecera | `ReliquiasCabecera` | Inventario de reliquias, pactos y maldiciones (§5.4) |

Además, [[ESP-010]] introduce cinco cosas que la interfaz debe hacer visibles: el tiempo de la senda en tramos (40 por día, 10 por franja), la Experiencia (antes «galones») con ascensos más caros, las plazas de despliegue que se compran con provisiones, los rivales por plantilla de encuentro con asaltos, y el modo de muerte permanente.

## 2. Principios

1. **Primero la imagen, luego el número, luego la frase.** Cada concepto tiene un icono fijo; el número va al lado; la explicación está a un gesto (pasar el ratón, enfocar con el teclado o abrir la leyenda).
2. **Un icono significa lo mismo en todas las pantallas.** El inventario de la sección 4 es cerrado: añadir un concepto exige añadir su icono y su texto de ayuda.
3. **Nunca solo el color.** Bando, alcance y tipo de objeto se distinguen también por forma, trama o borde (§7).
4. **El coste a la vista y antes de decidir** (principio heredado de [[ESP-008]] §11.3): toda opción enseña lo que cuesta en tramos, provisiones o riesgo, y toda mejora enseña qué cambia antes de confirmarla.
5. **La información de detalle vive en popups**, no en pantallas nuevas: la ficha de unidad y el detalle de una reliquia se abren encima de la pantalla en la que esté el jugador y se cierran con Escape.
6. **La interfaz no decide reglas.** Todo número que se muestra sale del núcleo de La Senda o del núcleo de reglas (pronóstico de combate, calculadora de daño esperado); la interfaz no recalcula por su cuenta.

## 3. Lenguaje visual

### 3.1 Paleta

Fondo oscuro para que tablero, sprites e iconos sean lo más luminoso de la pantalla.

| Uso | Color | Notas |
|---|---|---|
| Fondo de pantalla | `#12141c` | |
| Panel / panel elevado | `#1c2030` / `#262b3d` | Borde `#3b4260` de 2 px |
| Texto principal / secundario | `#efe9d9` / `#b4b09f` | Contraste sobre panel: 13,3:1 y 7,4:1 |
| Acento (títulos, selección, provisiones, Experiencia) | `#e8c547` | |
| Tu compañía / rival | `#5b9bf0` / `#ee7a6e` | Además: marco redondeado y base ovalada frente a marco recto y base en rombo |
| Movimiento | `#3fb0ff` | Trama de puntos, borde continuo |
| Alcance de ataque | `#ff9a3d` | Trama rayada, borde discontinuo |
| Objetivo | `#ff4d4d` | Retícula de cuatro esquinas que late |
| Zona de peligro | `#e04aa8` | Se mantiene el magenta de [[DEC-042]] |
| Mejora / empeora | `#6fd486` / `#ee7a6e` | Siempre con signo «+» o «−» |
| Alba / día / ocaso / noche | `#f2a65a` / `#f6d55c` / `#e9825a` / `#8794e8` | Cada franja tiene además su icono |
| Reliquia / pacto / maldición | `#e8c547` / `#b78cf2` / `#ee7a6e` | Además: ficha cuadrada, redonda y en rombo |

El azul de movimiento y el naranja de ataque se eligieron porque siguen separados con deuteranopía y protanopía; la trama y el borde cubren la tritanopía y la escala de grises.

### 3.2 Tipografía

| Uso | Fuente | Licencia |
|---|---|---|
| Títulos, nombres propios y cifras grandes | Pixelify Sans | SIL Open Font License 1.1 (comprobada en el repositorio de Google Fonts, carpeta `ofl/pixelifysans`) |
| Texto, etiquetas y ayudas | Atkinson Hyperlegible | SIL Open Font License 1.1 (carpeta `ofl/atkinsonhyperlegible`); diseñada para baja visión |

Las dos se sirven desde el propio cliente (ficheros `woff2` empaquetados), no desde una red externa, porque La Senda funciona sin servidor. Tamaño mínimo de texto: 12 px; cuerpo a 14 px.

### 3.3 Iconos y sprites: cómo se producen

- **Sin librería externa de iconos.** Todos los iconos son SVG propios dibujados sobre una rejilla de 24×24 con formas macizas. Razón: [[DEC-019]] descartó usar un pack de terceros, y [[DEC-039]] ya fijó que el arte provisional son recetas en datos. No hay, por tanto, licencia de terceros que cumplir para los iconos. (Alternativa descartada: una colección de iconos de juego con licencia de atribución obligaría a mantener créditos y rompería la coherencia con los sprites.)
- **Dónde viven.** La biblioteca de sprites procedural (`apps/client/src/art/library.ts`) se amplía con un tercer tipo de entrada, `ui`, con ids estables `ui.<grupo>.<nombre>` (por ejemplo `ui.attr.atq`, `ui.tiempo.ocaso`, `ui.senda.mercado`). Hace falta añadir a las primitivas actuales (círculo, rectángulo, polígono, línea) una primitiva de trazado para las curvas de algunos iconos; se propone como decisión (DEC-076, [[ESP-012]] §1.3).
- **Sprites de unidad.** Se usan los de la biblioteca de sprites procedural, uno por clase de unidad y con la variante elegida en el editor de unidades. Los arquetipos de rival de [[ESP-010]] §4.2 no tienen arte propio: cada uno declara en datos el sprite de una clase existente (`spriteId`), con la variante que menos se parezca a las unidades de la compañía. Hoy las unidades originales del catálogo no declaran sprite y el tablero las pinta como una ficha con su inicial: esta especificación exige que toda unidad tenga sprite (se asigna la variante 1 de su clase si no declara otra) y que se añada el sprite del druida, que hoy no existe en la biblioteca. El druida no es una clase (es una unidad de la clase del curandero), así que su sprite se elige **por unidad**, no por clase: cómo, en [[ESP-012]] §4.5.
- **Retratos.** El retrato es el mismo sprite dentro de un marco con el color y la forma del bando; no hay arte adicional.
- **Reliquias, pactos y maldiciones.** Cada una tiene un glifo propio dentro de una ficha cuya forma indica su clase. El campo nuevo `iconId` de cada entrada de `senda.json` elige el glifo; si falta, se usa el genérico de su clase.
- **Cuando llegue el pixel art** ([[DEC-019]]), las mismas ids pasarán a apuntar a imágenes sin tocar los datos, igual que prevé [[DEC-039]] para los sprites.
- **En la maqueta** los iconos y sprites están dibujados a mano con SVG en línea, con las mismas primitivas, para que lo que valide Miki sea lo que luego se construye.

## 4. Inventario de iconos

Fuente única para la leyenda (§5.9) y para todos los textos de ayuda. El id es el propuesto para la biblioteca.

| Grupo | Concepto | Id | Icono | Texto de ayuda |
|---|---|---|---|---|
| Atributos | Ataque (ATQ) | `ui.attr.atq` | Espada en diagonal | Puntería: sube la probabilidad de acertar tus golpes contra la Defensa del rival. |
| Atributos | Defensa (DEF) | `ui.attr.def` | Escudo | Esquiva y parada: baja la probabilidad de que te acierten. |
| Atributos | Fuerza (FUE) | `ui.attr.fue` | Mazo | Daño de tus armas: cada punto suma daño a cada golpe que acierta. |
| Atributos | Resistencia (RES) | `ui.attr.res` | Peto de armadura | Aguante: resta daño de cada golpe que recibes. |
| Atributos | Iniciativa (INI) | `ui.attr.ini` | Rayo | Rapidez: actúas antes al empezar y tus acciones cuestan menos UT. |
| Atributos | Vitalidad (VIT) | `ui.attr.vit` | Corazón con cruz | Vida máxima: cada punto son 100 PV. |
| Atributos | Afinidad mágica (AM) | `ui.attr.am` | Estrella de cuatro puntas | Magia: cada punto son 100 PM y más potencia de hechizos. |
| Atributos | Movimiento (MOV) | `ui.attr.mov` | Bota | Casillas que recorres por cada acción de mover. |
| Unidad y recursos | PV | `ui.recurso.pv` | Corazón | Puntos de vida actuales; a 0 la unidad cae. |
| Unidad y recursos | PM | `ui.recurso.pm` | Gota | Puntos de magia para lanzar hechizos. |
| Unidad y recursos | Experiencia | `ui.recurso.exp` | Doble galón hacia arriba | Se gana participando en batallas ganadas; al llenar la barra, la unidad asciende. |
| Unidad y recursos | Rango | `ui.recurso.rango` | Estrella | Veteranía de la unidad, de 1 a 5 (héroe). |
| Unidad y recursos | Provisiones | `ui.recurso.prov` | Saco | El único recurso: se gana en batallas y se gasta en mercado, descansos y plazas. |
| Unidad y recursos | Plaza de despliegue | `ui.recurso.plaza` | Estandarte | Cuántas unidades puedes llevar a una batalla; se compran. |
| Unidad y recursos | Compañía | `ui.recurso.compania` | Dos figuras | Tus unidades en esta senda: desplegadas y reserva. |
| Unidad y recursos | Malherida | `ui.recurso.herida` | Corazón partido | Menos de la mitad de sus PV. Sin muerte permanente, si cae así se lleva una cicatriz. |
| Unidad y recursos | Cicatriz | `ui.recurso.cicatriz` | Tajo con puntos de sutura | −1 permanente a un atributo; la tercera es la muerte. |
| Unidad y recursos | Aflicción | `ui.recurso.afliccion` | Vendas en aspa | Penalización temporal; dura unas batallas o se quita en mercado o campamento. |
| Unidad y recursos | Muerte permanente | `ui.recurso.muerte` | Lápida | Quien cae en combate no vuelve. Se elige al empezar la senda; viene activada. |
| Tiempo y luz | Alba | `ui.tiempo.alba` | Medio sol con flecha arriba | Primera franja del día: 10 tramos con luz de crepúsculo. |
| Tiempo y luz | Día | `ui.tiempo.dia` | Sol | 10 tramos con luz de día; favorece a las unidades diurnas. |
| Tiempo y luz | Ocaso | `ui.tiempo.ocaso` | Medio sol con flecha abajo | 10 tramos de crepúsculo antes de la noche. |
| Tiempo y luz | Noche | `ui.tiempo.noche` | Luna y estrella | 10 tramos; favorece a las nocturnas; marchar tiene riesgo y las armas largas pierden alcance. |
| Tiempo y luz | Afinidad neutra | `ui.tiempo.neutra` | Círculo medio lleno | La luz no cambia sus atributos. |
| Tiempo y luz | Tramo | `ui.tiempo.tramo` | Barra partida en tres | Unidad del reloj de la senda: 10 por franja, 40 por día. Marchar, descansar y combatir los gastan. |
| Tiempo y luz | Plazo | `ui.tiempo.plazo` | Bandera | La bandera marca el tramo límite: después, los rivales traen refuerzos. |
| Tiempo y luz | Vela de la vigilia | `ui.tiempo.vigilia` | Vela encendida | Tramos sin acampar; a los 40 la compañía sufre Agotamiento. |
| Tiempo y luz | Descanso | `ui.tiempo.descanso` | Hoguera | Gasta tramos y provisiones para curar a la compañía. |
| Tiempo y luz | Unidad de tiempo (UT) | `ui.tiempo.ut` | Reloj de arena | Lo que cuesta cada acción en batalla. Cada 10 UT de batalla gastan un tramo. |
| Tiempo y luz | Preparación | `ui.tiempo.carga` | Flecha circular | Un ataque preparado empieza ahora y golpea más tarde. |
| Tiempo y luz | Impacto | `ui.tiempo.impacto` | Estallido | El momento en que golpea un ataque preparado. |
| Combate | Mover | `ui.combate.mov` | Bota | Acción de mover; el alcance se ve azul con puntos. |
| Combate | Alcance | `ui.combate.alcance` | Retícula | Casillas a las que llega un arma; naranja rayado. |
| Combate | Espada | `ui.combate.espada` | Espada vertical | Arma cuerpo a cuerpo de golpe inmediato. |
| Combate | Lanza | `ui.combate.lanza` | Lanza | Arma que alcanza una casilla más lejos. |
| Combate | Arco | `ui.combate.arco` | Arco con flecha | Arma a distancia. |
| Combate | Hacha | `ui.combate.hacha` | Hacha | Arma con preparación y mucho daño. |
| Combate | Daga | `ui.combate.daga` | Daga | Arma rápida; algunas envenenan o paralizan. |
| Combate | Hechizo | `ui.combate.hechizo` | Bastón con orbe | Gasta PM; puede fallar. |
| Combate | Apoyo | `ui.combate.apoyo` | Anillos concéntricos | Aura que mejora a los aliados cercanos. |
| Combate | Zona de peligro | `ui.combate.peligro` | Rombo con exclamación | Casillas donde el rival puede alcanzarte en su próxima activación. |
| Combate | Esperar | `ui.combate.esperar` | Dos barras | Pasa un poco de tiempo sin actuar. |
| Combate | ¡A por ellos! | `ui.combate.cargar` | Doble flecha | Tirada para moverte más; si falla, pierdes tiempo. |
| Combate | Terminar | `ui.combate.terminar` | Marca de visto | Acaba la activación. |
| La senda | Batalla | `ui.senda.batalla` | Espadas cruzadas | Parada de combate normal. |
| La senda | Élite | `ui.senda.elite` | Yelmo con cuernos | Combate duro con reliquia de premio. |
| La senda | Jefe del acto | `ui.senda.jefe` | Corona | Última parada de cada acto. |
| La senda | Campamento | `ui.senda.campamento` | Tienda | Descanso barato y seguro; entrenar. |
| La senda | Mercado | `ui.senda.mercado` | Tenderete | Reclutas, reliquias, enseñanzas, cuidados y plazas. |
| La senda | Encrucijada | `ui.senda.encrucijada` | Poste con dos flechas | Una decisión con consecuencias. |
| La senda | Mal encuentro | `ui.senda.malencuentro` | Triángulo con exclamación | Riesgo de marchar de noche o acampar al raso. |
| La senda | Botín | `ui.senda.cofre` | Cofre | Recompensa a elegir entre tres. |
| La senda | Reliquia | `ui.senda.reliquia` | Gema (ficha cuadrada) | Objeto de la compañía: solo ayuda. |
| La senda | Pacto | `ui.senda.pacto` | Pergamino con sello (ficha redonda) | Ventaja fuerte con contrapartida; no se puede quitar. |
| La senda | Maldición | `ui.senda.maldicion` | Calavera (ficha en rombo) | Reliquia maldita; se quita en el mercado o venciendo a un jefe. |
| La senda | Enseñanza | `ui.senda.ensenanza` | Libro abierto | Una unidad aprende un arma, hechizo o apoyo. |
| La senda | Recluta | `ui.senda.recluta` | Figura con signo más | Unidad nueva para la compañía. |
| La senda | Curar | `ui.senda.curar` | Cruz | Recupera PV. |
| La senda | Asalto | `ui.senda.asalto` | Dos fichas apiladas | Cada batalla encadenada de una parada: los PV y las bajas se arrastran. |

Las aflicciones, cicatrices, modificadores de batalla y estados alterados concretos (Fiebre, Cojera, Barro, Parálisis…) usan el icono genérico de su grupo más su nombre; pueden recibir glifo propio más adelante sin cambiar esta especificación.

## 5. Pantallas

En todas: la cabecera de la senda arriba (§5.3), salvo en combate, que lleva su versión compacta. Las medidas son las de la maqueta (1440×900); por debajo de 1200 px de ancho los paneles laterales pasan debajo del tablero.

### 5.1 Combate

> **Disposición vigente desde el 2026-11-21 ([[DEC-084]], ajustes de Miki tras jugar v2).** De arriba abajo: la cabecera del modo (en La Senda, la de la senda en una línea y la compacta de la batalla) y la barra de turno; la **línea de tiempo a todo el ancho de la ventana** y más baja (fichas de 26 px, carriles de 30 px, eje de 14 px; «más tarde» en dos columnas); debajo, tres columnas de igual lateral: **panel de unidad** | **botonera** (acciones y coste en UT, compacta) **encima del tablero** | pronóstico y leyenda del tablero; y el **registro de combate bajo el tablero, a todo el ancho**. La pantalla de combate no está limitada a 1 280 px. El tablero se dibuja con casillas de 72 px y la CSS lo escala a todo el hueco que dejan su columna y la ventana (el alto que ocupan la línea de tiempo y la botonera se mide y se reserva), con la proporción del mapa. **Al empezar la partida la vista se desplaza** para que la línea de tiempo, la botonera y el tablero queden visibles y centrados (si no caben, se centra el tablero). Por debajo de 1 200 px los paneles laterales pasan bajo el tablero. Lo que dicen los apartados siguientes sobre posición («panel derecho … registro», «barra de acciones bajo el tablero», «línea de tiempo con el ancho del tablero») queda sustituido por este párrafo; el resto sigue vigente.
>
> - **Registro de combate**: cada línea lleva el icono de su suceso en una pastilla del color de su categoría (golpe naranja, curación verde, muerte roja con fondo, movimiento azul, preparación dorada, hechizo y estado violeta, turno gris, fin dorado y en la tipografía de títulos), un filete del color del bando de quien la protagoniza, los nombres de las unidades en negrita y en el color de su bando (el propio, azul; el otro, rojo) y los PV en negrita; el detalle de tiradas, en letra menor. El texto de cada línea no cambia.
> - **Apoyos**: toda unidad cubierta ahora por un apoyo de un aliado lleva en el tablero una insignia verde con el icono de apoyo y, en el panel de unidad, el recuadro «Con apoyo: …» (qué apoyo, de quién, qué da y si es al atacar o al defender). En cada golpe, las unidades que apoyan (ofensivas, hacia el atacante; defensivas, hacia el defensor) laten con un halo y una línea hasta la apoyada (verde el ofensivo, turquesa el defensivo). Todo sale de `aurasAt` del núcleo ([[DEC-079]]).

**Qué muestra**

- **Cabecera compacta**: las cuatro franjas con la actual iluminada y los 10 tramos de la franja actual, día y franja, plantilla del rival con su número de unidades y, si hay más de uno, el asalto en curso («asalto 1 de 2»), resumen del efecto de la luz, **medidor del tramo** (las UT de la batalla llenan una barra de 0 a `reloj.utPorTramo`; al llenarse se gasta un tramo y el contador «gastados» sube), sello del modo de muerte permanente, provisiones, reliquias (botón) y leyenda.
- **Línea de tiempo**, justo encima del tablero y con su mismo ancho:
  - Eje horizontal en **UT relativas a «ahora»**: de «+0» a 30 UT más adelante, con marcas cada UT y cifras cada 5 («+5», «+10»…). Los tooltips y los textos de la línea de tiempo dicen «dentro de N UT (+N)»; el registro de combate sigue en UT de la partida.
  - Dos carriles: arriba las unidades de la compañía, abajo las rivales. Cada activación pendiente es el retrato de la unidad en su UT, con un número que es el **orden de actuación** (1 = quien actúa ahora).
  - **Ataque preparado**: una banda rayada naranja pegada al eje, desde la UT en que empezó la preparación (icono de preparación) hasta la UT del impacto (estallido rojo). El retrato del atacante se coloca en la UT del impacto con el retrato pequeño del objetivo superpuesto. Si la preparación empezó antes de «ahora», la banda nace en el borde izquierdo.
  - **Varias unidades en la misma UT se ven todas, una al lado de otra**, sin apilarse ni esconderse tras un contador, en su orden de actuación, y un **corchete hueco** (un marco sin relleno) las rodea y baja hasta su marca del eje para decir que es el mismo momento. El grupo se coloca con su primera ficha en la UT y se extiende hacia la derecha; las fichas posteriores que pisaría se desplazan lo justo y conservan una línea fina hasta su marca.
  - Se integra con la línea de tiempo predictiva de [[DEC-048]]: al pasar por una acción aparece un retrato fantasma (borde discontinuo) donde quedaría la siguiente activación de la unidad activa y, si el arma tiene preparación, la banda fantasma hasta su impacto.
- **Tablero** centrado en la columna central, con marco: borde oscuro, filete del color de la luz de la batalla y esquinas doradas. La luz tiñe el marco, no las casillas, para no restar contraste a las capas de alcance.
- **Capas de alcance** (una visible cada vez según la acción elegida, más la zona de peligro opcional):

  | Capa | Color | Trama | Borde |
  |---|---|---|---|
  | Movimiento | Azul `#3fb0ff` al 42 % | Puntos blancos | Continuo de 3,5 px sobre línea oscura de 6 px |
  | Alcance de ataque | Naranja `#ff9a3d` al 36 % | Rayas a 45° | Discontinuo |
  | Objetivo válido | Rojo `#ff4d4d` | Retícula de esquinas que late | — |
  | Zona de peligro | Magenta `#e04aa8` | Rayas | Continuo fino |

- **Unidades**: sprite de su clase, base ovalada azul (compañía) o en rombo roja (rival), barra de PV debajo, anillo dorado en la unidad activa e insignia de preparación sobre quien tiene un ataque preparado en curso.
- **Panel izquierdo, unidad activa**: retrato, nombre, clase y rango, barra de Experiencia, barras de PV y PM, los ocho atributos con icono, valor efectivo y diferencia respecto a la base, armas y apoyo con daño y coste en UT, y estado (afinidad de luz, apoyos recibidos, aflicciones, maldiciones que le afectan).
- **Panel derecho**: pronóstico de combate contra el objetivo marcado (acierto, daño, PV restantes), leyenda del tablero y registro de combate con icono por línea.
- **Barra de acciones** bajo el tablero: un botón por acción con icono, nombre, coste en UT y una línea de detalle («2 casillas», «inmediato», «preparación 8 UT»); barra de coste en UT de la activación; conmutadores de zona de peligro, deshacer e «IA juega por mí».

**Interacciones**

| Gesto | Resultado |
|---|---|
| Pasar por un retrato de la línea de tiempo | Tooltip: quién, dentro de cuántas UT, con quién comparte momento si es el caso, y en un ataque preparado cuándo empezó, a quién golpea y qué lo anula; se resalta la unidad en el tablero |
| Pasar por una acción | Fantasma en la línea de tiempo (línea de tiempo predictiva) |
| Pulsar «Mover» / un arma | Cambia la capa de alcance visible |
| Pulsar una unidad del tablero | Resumen emergente junto a la unidad: retrato, PV, seis atributos, estado; enlace «Ficha completa» (§5.2) |
| Pasar por un atributo del panel | Para qué sirve y desglose del valor |
| Pulsar las reliquias de la cabecera | Lista emergente de lo que lleva la compañía; enlace al inventario (§5.4) |

**Estados vacío y error**

- Sin objetivo marcado: el panel de pronóstico dice «Elige un arma y un objetivo para ver el pronóstico».
- Acción no disponible (sin PM, sin objetivo en alcance): botón apagado con el motivo debajo, nunca oculto.
- Más de 30 UT por delante: una marca «más tarde» al final del eje agrupa los retratos con su UT relativa.
- Si la partida no carga, se mantiene el aviso actual de `BatallaSenda` con «Reintentar» y «Volver al mapa».

### 5.2 Ficha de unidad (popup)

**Qué muestra**, en tres columnas:

1. **Identidad**: retrato grande, nombre, clase, rango con estrellas, barra de Experiencia con lo que falta para el siguiente rango, PV, PM, afinidad de luz como cuatro casillas (una por franja) con su efecto y la franja actual marcada, huecos de cicatrices (2) y aflicciones (2), historial.
2. **Atributos**: una fila por atributo con icono, nombre, sigla y base, las fichas de cada modificador (reliquia, luz, pacto, maldición, aflicción, apoyo) con su icono y signo, y el valor efectivo en grande, verde o rojo si difiere de la base.
3. **Acciones**: una tarjeta por arma o hechizo con icono, daño, acierto contra el rival tipo (siempre un soldado de rango 1: una única unidad fija, definida en datos, que da el núcleo: [[ESP-012]] §4.4, regla 16; la ficha lo dice: «contra un Soldado de rango 1»), coste en UT, etiqueta «preparada» con sus UT de preparación y mini rejilla con el alcance; huecos libres hasta el máximo de acciones; el apoyo con su zona de influencia **y la explicación de su efecto real: qué da (sus modificadores), a quién (los aliados de su zona, nunca a quien lo lleva) y cuándo (al atacar desde esa zona si es ofensivo; al ser atacados en ella si es defensivo)** ([[DEC-084]]; la misma frase sale en el panel de unidad, en la ficha completa y al ofrecer un apoyo como enseñanza); lo que le pasa al defenderse del rival tipo, rotulado «Al defenderse», para que no se lea como explicación del apoyo; y lo que le afecta de la compañía.

**Interacciones**: pasar o enfocar un atributo abre «para qué sirve» y «de dónde sale»; pasar por un arma explica su cálculo; flechas para pasar a la unidad anterior o siguiente de la compañía; Escape o el aspa cierran. En combate la ficha de una unidad rival enseña lo mismo salvo Experiencia e historial.

**Vacío y error**: sin enseñanzas, sin cicatrices o sin aflicciones se dibujan los huecos vacíos con su texto («Hueco libre: admite una enseñanza»). Si la unidad ya no existe (murió), la ficha se cierra y se avisa en la cabecera.

### 5.3 Cabecera de la senda

> Retirado por DEC-137: la bandera del plazo y la vela de la vigilia de la cabecera. Se conserva como historial.

**Qué muestra**: título; **reloj por franjas y tramos**: las cuatro franjas del día (alba, día, ocaso, noche) con su icono, la actual iluminada y con borde claro y las pasadas apagadas; a su lado, los **10 tramos de la franja actual**: los gastados apagados, el actual con borde claro y los que quedan en el color de la franja; etiqueta «Día N · franja · tramo K de 10»; **bandera del plazo** con el texto «Plazo: quedan N tramos»; **vela de la vigilia** con los tramos sin acampar («16 de 40», con aviso cuando falten 5 o menos); provisiones; plazas de despliegue (compradas/máximo); **sello del modo** («Muerte permanente» o «Sin muerte permanente»); fichas de reliquias, pactos y maldiciones; botón de leyenda.

**Disposición compacta ([[DEC-084]])**: la cabecera es una sola línea fina: reloj por franjas y tramos compacto con «Día N · franja · tramo K» y el icono de la luz; plazo, vela de la vigilia, provisiones y plazas como icono y cifra; sello del modo pequeño; la semilla, como botón de copiar; la compañía, una ficha por unidad con su nombre, una barra de PV y el botón de su ficha; las reliquias, solo su glifo; inventario, leyenda y «Abandonar». El texto completo de cada dato («Plazo: quedan N tramos», «Sin acampar: N de 40», la clase, el rango y los PV de cada unidad, el nombre y el efecto de cada reliquia) va en su tooltip y, oculto a la vista, para el lector de pantalla. «Sin reliquias» se sigue viendo.

**Sin minutos ni horas**: ninguna pantalla enseña horas. Las marchas, los descansos y las batallas se expresan en tramos. No se dibujan los 40 tramos del día a la vez: solo los de la franja actual.

**Interacciones**: al previsualizar una marcha o un descanso, el tramo de llegada se marca con borde dorado discontinuo si cae en la franja actual; si cae en otra franja o en otro día, se marca la franja y la cabecera escribe «Acabarías en Día N · franja · tramo K»; pasar por una franja dice su luz y a qué unidades de la compañía favorece o perjudica; pulsar las reliquias abre el inventario.

**Vacío y error**: sin reliquias, la zona dice «Sin reliquias»; plazo vencido: la bandera se muestra caída, el texto pasa a «Plazo vencido: los rivales traen N refuerzos» en rojo; almacenamiento no disponible: se mantiene el aviso actual.

### 5.4 Reliquias, pactos y maldiciones

**Qué muestra**: tres estantes con todas las que existen en la senda, en tres estados: las que **lleva la compañía**, iluminadas y con borde continuo; las **descubiertas** que no lleva, apagadas, con su nombre y su efecto; y las **sin descubrir**, de las que solo se ve la silueta de su clase con un candado, sin nombre ni efecto. Una reliquia, pacto o maldición queda descubierta **para siempre** en cuanto el jugador la ve en cualquier senda (se le ofrece en un botín, un mercado, una recompensa o un encuentro, o la recibe); las descubiertas se guardan en la crónica. A la derecha, el detalle de la seleccionada: ficha grande, clase, efecto, a qué unidades de la compañía afecta ahora mismo (retratos), y cómo llega y cómo se quita; de una sin descubrir, solo su clase y cómo se descubren.

**Interacciones**: pulsar una ficha la selecciona; el mismo detalle se usa como popup al pulsar una reliquia en el botín, el mercado o la cabecera.

**Vacío y error**: sin ninguna descubierta, el detalle explica cómo se consiguen y se descubren. Un id desconocido en un guardado antiguo se muestra con el glifo genérico y su id.

### 5.5 Mapa de la senda

**Qué muestra** ([[DEC-084]]: el grafo ocupa todo el ancho, con el alto justo para las filas que usa el acto, y el panel de la parada seleccionada pasa debajo): el acto como grafo de paradas con un icono grande por tipo; la parada actual con el retrato de la compañía y «Estás aquí»; las elegibles resaltadas y latiendo; los caminos con una pastilla de marcas (una por tramo de marcha: 2, 3 o 4). A la derecha, la parada seleccionada: tipo, tramos de marcha, **día y franja de llegada**, en una parada de combate la **plantilla de encuentro del rival, su número de unidades y sus asaltos**, efecto de esa luz en cada unidad de la compañía, riesgo de mal encuentro y qué ofrece la parada. Abajo, la compañía: una tarjeta por unidad con retrato, PV, Experiencia y estado (desplegada, reserva, aflicción), las plazas de despliegue y los accesos a «Descansar» y «Plazas y despliegue».

**Interacciones**: pulsar una parada elegible la selecciona y marca su tramo o su franja de llegada en la cabecera; «Marchar» confirma; pulsar una tarjeta de unidad abre su ficha; pasar por una parada no elegible explica por qué.

**Vacío y error**: sin paradas elegibles (estado imposible en una senda bien formada) se ofrece «Abandonar la senda». La lista textual de etapas de la versión actual desaparece: su información pasa al panel de detalle.

### 5.6 Plazas de despliegue y despliegue

**Qué muestra**

- **Rival**: nombre de la plantilla de encuentro, perfil de IA y, **por cada asalto**, una fila con su nombre, su número de unidades y un retrato por unidad con su arquetipo; aviso si supera en número a las plazas; refuerzos por plazo vencido si los hay; y la luz de la batalla con sus efectos.
- **Lo que está en juego**: un aviso fijo: «Si pierdes, la senda termina» y, con muerte permanente, «quien caiga no vuelve». Una unidad herida que entra lo indica en su tarjeta.
- **Mini tablero** con la zona de despliegue propia (azul con puntos) y la rival (roja rayada, o las casillas reales si la plantilla despliega fuera de su zona) y las unidades del asalto en curso.
- **Plazas**: una fila de estandartes, hasta 6. Los comprados, llenos; el siguiente, con candado y precio (80, 130 o 200); los posteriores, apagados con su precio. Una plaza comprada sin unidad que la ocupe se dibuja vacía.
- **Compañía**: una tarjeta por unidad; pulsarla la mete o la saca de la batalla. Dentro: «En batalla · ganará Experiencia» (si participa). Fuera: «Reserva · no gana Experiencia».
- **«¿Potenciar o añadir?»**: las provisiones actuales y, lado a lado, lo que cuesta la siguiente plaza o un recluta y lo que se podría comprar con esas mismas provisiones (reliquia, enseñanza, cura, entrenamiento). Es informativo: recuerda la decisión que se toma en el mercado y en el campamento.

**Dónde se compran las plazas**: en el mercado y en el campamento ([[ESP-010]] §5.1, confirmado por Miki), no en esta pantalla. El estandarte con candado abre un cuadro con el precio, las provisiones antes → después y dónde se compra. Miki confirmó el 2026-11-20 que no se venden antes de la batalla.

**Entre asaltos**: al ganar un asalto que no es el último se vuelve a esta pantalla en modo **relevo**: las unidades que cayeron en la parada aparecen bloqueadas (muertas, con muerte permanente; «caída: no vuelve hasta terminar la parada», sin ella), las demás conservan sus PV y se pueden cambiar por unidades de la reserva dentro de las plazas. El rival enseña las unidades del siguiente asalto, con los PV de las supervivientes del anterior.

**Interacciones**: pulsar el estandarte con candado abre el cuadro de precio. «Despliegue automático» coloca a las elegidas. «Desplegar y empezar la batalla» pasa al combate.

**Vacío y error**: intentar meter una unidad sin plazas libres muestra «No quedan plazas libres: saca a otra unidad. La siguiente plaza se compra en un mercado o un campamento»; con ninguna unidad elegida, el botón de empezar está apagado con el motivo; con menos unidades vivas que plazas, las plazas sobrantes se ven vacías y se puede empezar; todas las plazas compradas: la fila dice «Máximo de plazas».

### 5.7 Ascenso

**Qué muestra**, en tres columnas:

1. **La unidad entera**: retrato, clase, afinidad de luz, rango actual → nuevo, PV, PM, los ocho atributos con su valor, armas, apoyo y lo que lleva encima.
2. **La elección**: «Punto N de M», una tarjeta grande por atributo ofrecido con icono, valor antes → después y para qué sirve.
3. **Qué cambia**: al pasar o enfocar una opción, la lista de todo lo que depende de ese atributo con su antes → después: cada arma (daño), cada hechizo (potencia, usos), PV o PM, casillas de movimiento, coste en UT y orden inicial, probabilidad de acierto o de ser acertada contra el rival tipo (siempre un soldado de rango 1, el mismo para el antes y el después; [[ESP-012]] §4.4, regla 16); y debajo, lo que no cambia. Si el atributo no cambia ninguna acción de la unidad (por ejemplo Afinidad mágica en una unidad sin hechizos) se dice expresamente.

Al mismo tiempo, la fila de ese atributo en la columna 1 se resalta y enseña el valor nuevo.

**Interacciones**: pasar o enfocar previsualiza; pulsar selecciona; «Confirmar: +1 <atributo>» aplica. Nada se aplica sin confirmar.

**Vacío y error**: si un atributo ya está en su máximo no se ofrece (regla del núcleo); si solo queda una opción válida se muestra una tarjeta y se explica por qué.

### 5.8 Botín, Experiencia, mercado y descanso

> Retirado por DEC-137: el aviso de plazo al descansar. Se conserva como historial.

**Botín y Experiencia**: tras la batalla, una tarjeta por unidad con su barra de Experiencia: lo que tenía en dorado y lo ganado ahora resaltado, con el desglose («+10 batalla · +5 más valiosa»). Las unidades que no participaron salen apagadas con el motivo («Desplegada: no llegó a combatir», «Reserva: no participó»). La pantalla dice además las UT de la batalla y los tramos que ha gastado. Con muerte permanente, cada unidad que ha caído se muestra como **muerta**, con su retrato en gris y su epitafio (nombre, rango, parada y batallas libradas), antes de las tarjetas de Experiencia; sin ella, como caída con los PV con los que vuelve y la cicatriz si la recibe. La que alcanza el umbral se enmarca y ofrece «Elegir ascenso». Debajo, el botín: tres cartas grandes con icono; al pasar por una, «Qué pasaría» detalla el efecto exacto sobre la compañía (PV antes → después por unidad, quién puede aprender una enseñanza, provisiones antes → después). Pulsar elige; «Continuar» solo aparece con una carta elegida.

**Mercado**: es una parada distinta del descanso y **no tiene panel de descanso** (decisión de Miki). Puestos por categoría (reclutas, reliquias, enseñanzas, intendencia, cuidados), cada artículo con su imagen (retrato, ficha de reliquia o icono), a quién afecta y precio. Pulsar mete o saca de la cesta; la cesta enseña provisiones − total = resto y avisa si no alcanza. Los artículos sin destinatario se muestran apagados con el motivo. La intendencia vende la siguiente plaza de despliegue (también en el campamento) y enlaza con la comparación de §5.6. Con muerte permanente, los reclutas van los primeros y el campamento ofrece uno.

**Descanso**: cada opción enseña cuántos tramos consume (una marca por tramo), hasta qué día y franja, cuánto cura, su precio y su riesgo; al pasar por ella, la cabecera marca el tramo o la franja en la que acabaría y un texto dice cuántos tramos de plazo quedarían. Una acampada de menos de 10 tramos avisa de que cuenta como un alto. El descanso se ofrece donde lo permiten las reglas: en el mapa (al raso) y en la parada de campamento.

**Vacío y error**: mercado sin existencias en una categoría: «Hoy no hay»; cesta vacía: sin botón de pago; descanso que haría vencer el plazo: aviso en rojo antes de confirmar.

### 5.9 Leyenda de iconos

Pantalla (o popup a pantalla completa) con el inventario de la sección 4 agrupado: atributos, unidad y recursos, tiempo y luz, combate, la senda; y la fila de sprites por clase con la diferencia entre compañía y rival. Se abre con el botón «?» de cualquier cabecera o con la tecla H, y se cierra con Escape. Reutiliza los textos de ayuda de los tooltips: una sola fuente.

### 5.10 Inicio, fin y crónica: el modo de muerte permanente

- **Elección de compañía**: debajo de las compañías, un selector «Muerte permanente» con el icono de la lápida, **activado por defecto**, y una frase bajo él que cambia con su estado: «Quien cae en combate no vuelve. La puntuación vale × 1,5» o «Las unidades caen y vuelven heridas; pueden quedar con cicatrices». El botón de empezar repite el modo («Empezar con muerte permanente»). Las compañías se eligen viendo los sprites de sus unidades y su afinidad de luz.
- **Continuar**: la tarjeta de la senda guardada enseña el sello del modo. El modo no se puede cambiar con la senda empezada.
- **Fin de la senda**: el sello del modo junto al resultado; la lista de muertas con retrato y epitafio; la puntuación desglosada con el multiplicador del modo.
- **Crónica**: cada entrada de la tabla de puntuaciones y cada epitafio llevan el sello del modo; los epitafios usan retratos.
- **Compartir**: el texto para compartir empieza por el modo («La Senda · muerte permanente · …»).

### 5.11 Pantallas que cambian solo de piel

Inicio (salvo lo dicho en §5.10), encrucijada y mal encuentro conservan su estructura y adoptan la paleta, la tipografía, los retratos y los iconos: las opciones de encrucijada y mal encuentro llevan el icono de lo que cuestan o dan (los costes de tiempo, en tramos).

## 6. De la interfaz actual a la nueva

| Pantalla actual | Componente | Qué le pasa |
|---|---|---|
| Cabecera | `ui/senda/Cabecera.tsx` (`Cabecera`, `ArcoDelDia`) | `ArcoDelDia` se sustituye por el reloj por franjas y tramos; desaparecen hora y minutos; se añaden plazas de despliegue, sello del modo y fichas de reliquias; la tira de unidades pasa al mapa |
| Reliquias en la cabecera | `ui/senda/Compania.tsx` (`ReliquiasCabecera`, `DetallePacto`) | Pasa a fichas con icono y al inventario nuevo (`Reliquias.tsx`, nuevo) |
| Ficha de unidad | `ui/senda/Compania.tsx` (`FichaUnidad`) | Se rehace como popup de tres columnas; se reutiliza en combate en lugar de `UnitSheetPanel` |
| Mapa | `ui/senda/Mapa.tsx` (`Mapa`, `TIPO_ICONO`) | Nodos con iconos de la biblioteca, caminos en tramos, panel de detalle (con plantilla y asaltos en paradas de combate); se elimina la lista de etapas; se añade la tira de compañía |
| Descansar | `ui/senda/Mapa.tsx` (`Descansar`, `TarjetaDescanso`) | Tarjetas con tramos y previsualización en la cabecera |
| Antes de la batalla | `ui/senda/Batalla.tsx` (`Despliegue`) | Se rehace: rival por asaltos con retratos, plazas, compañía, «potenciar o añadir»; se reutiliza como pantalla de relevo entre asaltos |
| Batalla | `ui/senda/Batalla.tsx` (`BatallaSenda`), `ui/MatchScreen.tsx`, `ui/BoardView.tsx`, `board/Board.ts`, `ui/ActivationStack.tsx`, `ui/ActionPanel.tsx`, `ui/CostBar.tsx`, `ui/ForecastPanel.tsx`, `ui/UnitSheetPanel.tsx`, `ui/CombatLog.tsx` | Nueva disposición en tres columnas; `ActivationStack` se sustituye por la línea de tiempo horizontal (`Timeline.tsx`, nuevo); `Board.ts` cambia las capas de alcance y pinta sprites siempre; marco del tablero en `BoardView` |
| Tras la batalla y botín | `ui/senda/Batalla.tsx` (`TrasBatalla`), `ui/senda/Fases.tsx` (`Botin`) | Se funden en una pantalla: Experiencia arriba, botín abajo; el informe de batalla queda en un desplegable |
| Ascenso | `ui/senda/Fases.tsx` (`Ascenso`) | Se rehace en tres columnas con previsualización |
| Mercado y campamento | `ui/senda/Paradas.tsx` (`Mercado`, `Campamento`, `Opciones`) | Mercado: puestos por categoría con imagen y cesta, sin descanso. Campamento: descansos, entrenar, plaza y recluta |
| Enseñanzas | `ui/senda/Ensenanzas.tsx` | Se integra en botín y mercado con retratos; sin cambio de lógica |
| Encrucijada, mal encuentro | `ui/senda/Paradas.tsx` (`Encrucijada`, `MalEncuentro`) | Solo piel e iconos |
| Inicio, elección de compañía | `ui/senda/Inicio.tsx` | Piel, sprites e iconos; selector de muerte permanente (§5.10) |
| Fin y crónica | `ui/senda/Fases.tsx` (`FinSenda`), `ui/senda/Cronica.tsx` | Piel, retratos e iconos; sello del modo y muertes con epitafio (§5.10) |
| Textos y formatos | `game/senda/format.ts` | `formatHora`, `formatReloj`, `formatDuracion` y `formatEquivalencia` se sustituyen por formatos en tramos (`formatTramos`, `formatMomento`); `LUZ_ICONO` deja de usar caracteres y apunta a la biblioteca |
| Efectos por unidad | `game/senda/efectos.ts`, `game/senda/ensenanzas.ts` | Se amplían para dar el desglose por atributo y la previsualización del ascenso |
| Estilos | `ui/senda.css` | Se rehace con las variables de la paleta |
| Arte | `art/library.ts`, `art/ArtSvg.tsx`, `board/artPhaser.ts` | Entradas `ui.*`, primitiva de trazado, sprites del druida (por unidad) |

La pantalla de partida es compartida con las partidas normales, en línea y los puzles. La nueva disposición y la línea de tiempo se aplican a todas (DEC-077, confirmada por Miki el 2026-11-20: todas las partidas, normales y en línea); lo específico de La Senda (cabecera compacta, luz en el marco) sigue llegando por el contenedor `BatallaSenda`.

## 7. Accesibilidad

- **Daltonismo**: bando, capas de alcance y clase de reliquia se codifican dos veces (color y forma o trama, §3.1). Las mejoras y penalizaciones llevan siempre signo. Se añade un caso de test que comprueba el tablero en escala de grises.
- **Contraste**: texto normal 4,5:1 como mínimo y texto grande e iconos informativos 3:1 sobre su fondo; los pares de la paleta de §3.1 lo cumplen. Las capas de alcance llevan un borde oscuro bajo el borde de color para separarse de cualquier terreno.
- **Teclado**: todo lo que se puede pulsar es un botón o enlace real y recibe foco visible (borde dorado de 3 px). Los tooltips se abren también con el foco. Los popups atrapan el foco y se cierran con Escape. Atajos: H leyenda, F ficha de la unidad activa, P zona de peligro, Z deshacer, Intro terminar, 1–6 acciones; Tabulador recorre la línea de tiempo en orden de actuación.
- **Lectores de pantalla**: iconos decorativos ocultos; botones solo-icono con etiqueta; la línea de tiempo expone una lista ordenada («Orden 4: Goliat rival, ataque preparado, impacta en UT 14 sobre Elvira»); los avisos de error usan una región de alerta.
- **Movimiento**: los latidos (objetivo, parada elegible, Experiencia ganada) se desactivan con la preferencia de movimiento reducido y con `anim=0`.
- **Tamaño**: zonas pulsables de 40×40 px como mínimo; ningún dato solo en tooltip que no esté también en la ficha o en la leyenda.

## 8. Requisitos e historias de usuario

Numeración desde REQ-090 y HU-060 para no chocar con [[ESP-010]]. La fuente de verdad de requisitos e HU son los generadores (`tools/gen_requisitos.py`, `tools/gen_hu.py`); al aprobar esta especificación se trasladan allí. Las HU existentes que cambian: HU-042 (el mapa expresa el tiempo en tramos), HU-043 (pantalla de combate y despliegue por plazas), HU-044 (ascenso con previsualización, Experiencia) y HU-046 (reloj sin minutos); su redacción nueva depende de [[ESP-010]] y aquí solo se añaden las historias de interfaz.

### 8.1 Requisitos

```
ID:           REQ-090
Título:       Iconos con ayuda y leyenda
Descripción:  El cliente debe representar cada atributo, recurso, estado, franja,
              acción y tipo de parada de La Senda con un icono único de la
              biblioteca de arte, con un texto de ayuda accesible y una leyenda
              que los reúne.
Criterios:    - Cada concepto del inventario de ESP-011 §4 tiene un id ui.* en la
                biblioteca y se pinta con el mismo icono en todas las pantallas
              - Pasar el ratón o enfocar un icono con valor muestra su nombre y
                para qué sirve
              - La leyenda se abre con el botón «?» y con la tecla H desde
                cualquier pantalla de La Senda y se cierra con Escape
              - Ningún icono de la interfaz es un carácter de texto ni un emoji
              - Toda unidad que aparece en La Senda se pinta con sprite
Dependencias: REQ-075
```

```
ID:           REQ-091
Título:       Línea de tiempo de combate horizontal
Descripción:  La pantalla de partida debe mostrar las activaciones pendientes en
              una línea de tiempo horizontal situada encima del tablero, con el
              orden de actuación y los ataques preparados diferenciados.
Criterios:    - La línea de tiempo está encima del tablero, alineada con él y con
                su mismo ancho
              - Cada activación pendiente es el retrato de su unidad en su UT, con
                su número de orden; compañía y rival van en carriles distintos
              - Un ataque preparado se dibuja como una banda desde el inicio de la
                preparación hasta la UT del impacto, con el objetivo indicado
              - Al pasar por una acción se muestra dónde quedaría la siguiente
                activación de la unidad activa y, si procede, la banda hasta el
                impacto
              - El orden mostrado coincide con el de la pila de activación del
                núcleo en todos los estados de las partidas de prueba
Dependencias: REQ-075
```

```
ID:           REQ-092
Título:       Tablero centrado, con marco y alcance diferenciado
Descripción:  El tablero de combate debe mostrarse centrado y enmarcado, y las
              capas de movimiento, alcance de ataque, objetivo y zona de peligro
              deben distinguirse por color, trama y borde.
Criterios:    - El tablero queda centrado horizontalmente en la pantalla de partida
                a 1440 px y a 1200 px de ancho
              - El tablero tiene un marco visible cuyo filete indica la luz de la
                batalla
              - Movimiento y alcance de ataque usan colores, tramas y bordes
                distintos, y siguen distinguiéndose en una captura en escala de
                grises
              - La capa de alcance tiene una opacidad de relleno de al menos el
                35 % y un borde con contraste de 3:1 sobre cualquier terreno
              - La leyenda del tablero está a la vista durante la partida
Dependencias: REQ-075
```

```
ID:           REQ-093
Título:       Ficha de unidad en popup
Descripción:  El cliente debe ofrecer, desde cualquier pantalla de La Senda en la
              que aparezca una unidad, un popup con toda su información.
Criterios:    - Pulsar una unidad en el mapa, el despliegue, el botín, el ascenso o
                el tablero abre su ficha sin cambiar de pantalla
              - La ficha muestra PV, PM, rango, Experiencia y lo que falta para el
                siguiente rango, los ocho atributos con base, modificadores y valor
                efectivo, armas, hechizos y apoyo con daño, alcance, coste en UT y
                preparación, afinidad de luz por franja, cicatrices, aflicciones e
                historial
              - Cada modificador de un atributo indica su origen
              - La ficha se cierra con Escape y devuelve el foco al elemento que la
                abrió
Dependencias: REQ-090
```

```
ID:           REQ-094
Título:       Ascenso con previsualización
Descripción:  La pantalla de ascenso debe mostrar la unidad completa y, para cada
              atributo ofrecido, qué cambia en lo que depende de él antes de
              confirmar.
Criterios:    - La pantalla muestra todos los atributos, armas, hechizos y apoyo de
                la unidad que asciende
              - Al pasar el ratón o enfocar una opción se listan, con su valor
                antes y después, las armas, hechizos y valores derivados que
                cambian, y lo que no cambia
              - Los valores previsualizados coinciden con los que da el núcleo tras
                aplicar el ascenso
              - Si la opción no cambia ninguna acción de la unidad, se indica
              - El punto solo se aplica al confirmar
Dependencias: REQ-093
```

```
ID:           REQ-095
Título:       Cabecera de la senda por franjas y tramos
Descripción:  La cabecera de La Senda debe mostrar el tiempo como días, franjas y
              tramos, el plazo, la vigilia, las provisiones, las plazas de
              despliegue, el modo de muerte permanente y las reliquias de forma
              gráfica y sin horas ni minutos.
Criterios:    - Ninguna pantalla de La Senda muestra horas ni minutos
              - La cabecera muestra las cuatro franjas del día con icono, la actual
                destacada, y los tramos de la franja actual distinguiendo gastados,
                actual y por gastar
              - La cabecera muestra los tramos que quedan hasta el plazo y los
                tramos sin acampar
              - Al previsualizar una marcha o un descanso se marca el tramo o la
                franja de llegada
              - La cabecera muestra provisiones, plazas de despliegue, el modo de
                muerte permanente y las reliquias, pactos y maldiciones que lleva
                la compañía
              - Con el plazo vencido la cabecera lo indica con texto e icono
              - En batalla, un medidor muestra las UT acumuladas del tramo en curso
                y los tramos gastados
Dependencias: REQ-090
```

```
ID:           REQ-096
Título:       Inventario de reliquias, pactos y maldiciones
Descripción:  El cliente debe permitir consultar en cualquier momento qué
              reliquias, pactos y maldiciones existen, cuáles lleva la compañía y
              qué hace cada una.
Criterios:    - El inventario se abre desde la cabecera en cualquier pantalla de La
                Senda, también en combate
              - Muestra todas las entradas de senda.json agrupadas por clase y
                distingue las que lleva la compañía, las descubiertas y las sin
                descubrir
              - De una entrada sin descubrir solo se muestra la silueta de su clase
              - Una entrada vista en cualquier senda queda descubierta para siempre
              - El detalle de una entrada muestra su efecto, a qué unidades de la
                compañía afecta en ese momento y cómo se obtiene o se quita
              - La clase se distingue por la forma de la ficha además del color
Dependencias: REQ-090
```

```
ID:           REQ-097
Título:       Plazas de despliegue: compra y despliegue
Descripción:  El cliente debe mostrar las plazas de despliegue, permitir comprarlas
              donde las reglas lo permitan (mercado y campamento) y hacer visible
              el coste de oportunidad frente a potenciar unidades.
Criterios:    - La pantalla de despliegue muestra las plazas compradas, la
                siguiente con su precio y las unidades que entran y las que quedan
                en reserva
              - No se pueden elegir más unidades que plazas; el intento muestra un
                aviso con las dos salidas (sacar otra o comprar una plaza en un
                mercado o un campamento)
              - La pantalla previa muestra la plantilla del rival, las unidades de
                cada asalto, que perder termina la senda y el modo de muerte
                permanente
              - Entre asaltos se pueden relevar unidades; las caídas en la parada
                aparecen bloqueadas
              - La compra, en mercado y campamento, pide confirmación mostrando las
                provisiones antes y después, y no se ofrece si no alcanzan
              - Junto al precio de la plaza se muestra lo que se podría comprar con
                las mismas provisiones
              - Las unidades en reserva indican que no ganarán Experiencia
Dependencias: REQ-095
```

```
ID:           REQ-098
Título:       Botín, Experiencia, mercado y descanso visuales
Descripción:  Las pantallas de botín, mercado y descanso deben presentar cada
              opción con imagen, coste y efecto concreto sobre la compañía antes de
              elegir.
Criterios:    - Tras la batalla se muestra la Experiencia de cada unidad con lo
                ganado diferenciado, y las que no participaron se marcan como tales
              - Cada opción de botín muestra, al pasar o enfocar, su efecto exacto
                por unidad
              - Cada artículo del mercado muestra imagen, destinatario y precio; los
                no aplicables aparecen apagados con el motivo
              - La cesta del mercado muestra el total y el resto, y no permite
                pagar más de lo que hay
              - Cada descanso muestra los tramos que consume, lo que cura, su
                precio y su riesgo, y marca en la cabecera el tramo o la franja en
                que acaba
              - Tras la batalla se muestran las UT, los tramos gastados y, con
                muerte permanente, las unidades muertas con su epitafio
Dependencias: REQ-095, REQ-096
```

```
ID:           REQ-099
Título:       Accesibilidad de la interfaz de La Senda
Descripción:  La interfaz de La Senda debe poder usarse con teclado, con
              daltonismo y con lector de pantalla.
Criterios:    - Toda acción disponible con ratón lo está con teclado, con foco
                visible
              - Ninguna información se transmite solo por color
              - El texto cumple un contraste de 4,5:1 y los iconos informativos de
                3:1
              - Los popups atrapan el foco y se cierran con Escape
              - Las animaciones de latido se desactivan con movimiento reducido
Dependencias: REQ-090, REQ-091, REQ-092
```

### 8.2 Historias de usuario

```
ID:           HU-060
Título:       Leer la línea de tiempo del combate
Actor:        Jugador
Acción:       Consulta encima del tablero quién actúa, en qué orden y cuándo
              impacta cada ataque preparado
Beneficio:    Decidir su activación sabiendo qué pasará antes y después
Descripción:  Durante una batalla el jugador ve una línea de tiempo horizontal
              encima del tablero con los retratos de las unidades en la UT de su
              próxima activación, numerados por orden, y los ataques preparados
              como bandas que acaban en su impacto.
Escenario:    Batalla de La Senda con varias unidades por bando y un rival que
              prepara un ataque contra una unidad de la compañía.
Happy Path:   El jugador mira la línea de tiempo, ve que el impacto rival llega
              después de dos activaciones suyas, pasa por el retrato para saber a
              quién golpea y qué lo anula, y mueve a la unidad amenazada fuera del
              alcance.
Errores:      Si hay más activaciones de las que caben, las lejanas se agrupan en
              «más tarde» con su UT; si dos unidades coinciden en la misma UT se
              muestran una al lado de otra dentro de un corchete que las agrupa.
Criterios:    - La línea de tiempo está encima del tablero y es horizontal
              - El orden numerado coincide con el orden real de actuación
              - El eje se rotula en UT relativas a «ahora»
              - Las unidades que coinciden en una UT se ven todas, sin apilarse, y
                agrupadas por un corchete
              - Un ataque preparado se distingue de una activación normal sin leer
                texto
              - El tooltip de un ataque preparado dice inicio, impacto, objetivo y
                condiciones de anulación
              - Pasar por una acción enseña dónde quedaría la unidad activa
Dependencias: Mandatory: HU-043
              Weak: HU-063
```

```
ID:           HU-061
Título:       Ver el alcance en el tablero
Actor:        Jugador
Acción:       Distingue de un vistazo adónde puede mover, adónde alcanza su arma y
              a quién puede golpear
Beneficio:    No equivocarse de casilla ni de objetivo
Descripción:  El tablero, centrado y con marco, pinta el movimiento, el alcance de
              ataque y los objetivos con color, trama y borde distintos, con una
              leyenda a la vista.
Escenario:    Turno del jugador con una unidad que puede mover y atacar.
Happy Path:   El jugador pulsa «Mover» y ve la zona azul con puntos; pulsa su arma
              y ve la zona naranja rayada y la retícula sobre el rival alcanzable;
              ataca.
Errores:      Sin casillas alcanzables o sin objetivos, la acción aparece apagada
              con el motivo; con la zona de peligro activa, las capas se superponen
              sin taparse.
Criterios:    - Movimiento y ataque se distinguen también en escala de grises
              - Los objetivos válidos llevan retícula
              - El tablero está centrado y enmarcado
              - La leyenda del tablero es visible sin abrir nada
Dependencias: Mandatory: HU-043
```

```
ID:           HU-062
Título:       Consultar la ficha de una unidad
Actor:        Jugador
Acción:       Abre un popup con toda la información de una unidad propia o rival
Beneficio:    Entender qué puede hacer y por qué tiene esos números
Descripción:  Desde cualquier pantalla en la que aparezca una unidad, el jugador
              abre su ficha: vida, magia, rango, Experiencia, atributos con su
              desglose, armas, hechizos, apoyo, afinidad de luz, cicatrices,
              aflicciones e historial.
Escenario:    El jugador duda de a quién desplegar o a quién atacar.
Happy Path:   Pulsa el retrato, lee la ficha, pasa por el Ataque para ver que una
              reliquia y la luz le suman y un pacto le resta, cierra con Escape y
              sigue donde estaba.
Errores:      Si la unidad ha muerto la ficha no se abre y se avisa; una unidad
              rival no enseña Experiencia ni historial.
Criterios:    - La ficha se abre sin perder la pantalla en curso
              - Cada atributo muestra base, modificadores con origen y valor
                efectivo
              - Cada arma muestra daño, alcance, coste en UT y preparación
              - Se puede pasar a la unidad siguiente sin cerrar
Dependencias: Mandatory: HU-063
              Weak: HU-066
```

```
ID:           HU-063
Título:       Saber para qué sirve cada atributo e icono
Actor:        Jugador
Acción:       Consulta el significado de cualquier icono de la interfaz
Beneficio:    Aprender el juego sin salir de la partida
Descripción:  Cada icono muestra su nombre y su utilidad al pasar el ratón o
              enfocarlo, y una leyenda reúne todos los iconos por grupos.
Escenario:    Un jugador nuevo no sabe en qué se diferencian Ataque y Fuerza.
Happy Path:   Pasa por el icono de Fuerza y lee que suma daño a cada golpe; pulsa
              «?» y repasa en la leyenda el resto de atributos.
Errores:      Si un concepto no tiene icono propio se muestra el genérico de su
              grupo con su nombre.
Criterios:    - Los ocho atributos tienen icono, nombre completo y explicación
              - La leyenda se abre con «?» y con H, y se cierra con Escape
              - El texto del tooltip y el de la leyenda son el mismo
Dependencias: Mandatory: HU-041
```

```
ID:           HU-064
Título:       Ascender viendo qué cambia
Actor:        Jugador
Acción:       Elige el atributo que sube viendo antes el efecto en las armas y
              hechizos de la unidad
Beneficio:    Especializar a la unidad con criterio
Descripción:  La pantalla de ascenso enseña la unidad completa, las opciones del
              punto y, al pasar por cada una, el antes y el después de todo lo que
              depende de ese atributo.
Escenario:    Una unidad alcanza la Experiencia necesaria tras una batalla.
Happy Path:   El jugador pasa por Fuerza y ve «Espada: daño 200–300 → 300–400»;
              pasa por Afinidad mágica y ve que no cambia ninguna de sus acciones;
              elige Fuerza y confirma.
Errores:      Si solo hay una opción válida se explica; si se cierra el juego sin
              confirmar, el ascenso sigue pendiente al volver.
Criterios:    - Se ven todos los atributos, armas, hechizos y apoyo de la unidad
              - Cada opción lista lo que cambia y lo que no, con antes y después
              - Los valores coinciden con los reales tras confirmar
              - Nada se aplica sin confirmar
Dependencias: Mandatory: HU-044, HU-062
```

```
ID:           HU-065
Título:       Leer el tiempo de la senda en la cabecera
Actor:        Jugador
Acción:       Consulta en la cabecera el día, la franja, el tramo, el plazo, las
              provisiones y las plazas de despliegue
Beneficio:    Planear marchas y descansos sin hacer cuentas de horas
Descripción:  La cabecera dibuja las cuatro franjas del día y los diez tramos de la
              franja actual, marca el tramo en curso y el plazo, y enseña la vela
              de la vigilia, provisiones, plazas, el modo y las reliquias.
Escenario:    El jugador está en el mapa y duda entre dos caminos.
Happy Path:   Selecciona una parada, ve en la cabecera que llegaría en el último
              tramo del ocaso del día 2 y que quedarían 61 tramos de plazo, y marcha.
Errores:      Con el plazo vencido la cabecera lo dice y explica los refuerzos; sin
              reliquias la zona lo indica.
Criterios:    - No aparecen horas ni minutos
              - La franja y el tramo actuales y el plazo se identifican sin leer
                texto
              - El tramo o la franja de llegada se marca al previsualizar
              - Los tramos gastados de la franja actual se distinguen de los que
                quedan
Dependencias: Mandatory: HU-046
              Weak: HU-047
```

```
ID:           HU-066
Título:       Consultar reliquias, pactos y maldiciones
Actor:        Jugador
Acción:       Abre el inventario para ver qué lleva la compañía y qué más existe
Beneficio:    Saber qué le está afectando y qué buscar
Descripción:  Un inventario con tres estantes muestra todas las reliquias, pactos y
              maldiciones, destaca las de la compañía y detalla cada una.
Escenario:    El jugador no recuerda por qué una unidad tiene un punto menos de
              Iniciativa.
Happy Path:   Pulsa las reliquias de la cabecera, ve la maldición iluminada, la
              pulsa y lee su efecto, a quién afecta y cómo quitarla.
Errores:      Sin ninguna, el inventario explica cómo se consiguen.
Criterios:    - Se abre desde la cabecera, también en combate
              - Distingue las que se llevan, las descubiertas y las sin descubrir
              - El detalle dice efecto, afectados y cómo se quita
Dependencias: Mandatory: HU-065
              Weak: HU-048
```

```
ID:           HU-067
Título:       Comprar plazas y desplegar
Actor:        Jugador
Acción:       Decide cuáles de sus unidades entran en la batalla según sus plazas,
              viendo qué rival le espera y lo que costaría una plaza más
Beneficio:    Elegir entre potenciar a las que tiene o añadir otra al combate
Descripción:  La pantalla previa a la batalla enseña el rival por asaltos, las
              plazas compradas y la siguiente con su precio, la compañía con quién
              entra y quién queda en reserva, y lo que se podría comprar en lugar
              de la plaza. Las plazas se compran en el mercado y en el campamento.
Escenario:    Batalla contra un rival más numeroso que las plazas disponibles.
Happy Path:   En el mercado, el jugador compara la plaza con una enseñanza y una
              cura y compra la plaza. Antes de la batalla ve que el rival trae dos
              asaltos de cuatro y seis unidades, mete a su cuarta unidad y empieza.
              Tras el primer asalto releva a la unidad caída con una de la reserva.
Errores:      Sin provisiones suficientes la compra no se ofrece y se dice cuánto
              falta; al intentar meter una unidad de más se avisa y se dice dónde
              se compra una plaza; una unidad caída en la parada no se puede relevar.
Criterios:    - Se ve el precio de la siguiente plaza y las provisiones antes y
                después
              - No se pueden desplegar más unidades que plazas
              - Las unidades en reserva indican que no ganarán Experiencia
              - Se muestra el coste de oportunidad de la plaza
Dependencias: Mandatory: HU-043, HU-065
              Weak: HU-062
```

```
ID:           HU-068
Título:       Ver la Experiencia ganada y elegir el botín
Actor:        Jugador
Acción:       Revisa qué unidades han ganado Experiencia y elige una recompensa
              viendo su efecto
Beneficio:    Entender el progreso de cada unidad y elegir el botín con datos
Descripción:  Tras la batalla, una pantalla enseña la Experiencia ganada por
              unidad y las tres opciones de botín con su efecto exacto.
Escenario:    Victoria con dos unidades en reserva.
Happy Path:   El jugador ve las barras de las tres unidades que participaron,
              que una asciende y que las de la reserva no han ganado; pasa por las
              tres cartas, elige y continúa al ascenso.
Errores:      Sin carta elegida no se puede continuar.
Criterios:    - La Experiencia ganada se distingue de la que ya tenía
              - Las unidades que no participaron se marcan
              - Cada carta enseña su efecto por unidad antes de elegir
Dependencias: Mandatory: HU-044
              Weak: HU-064
```

```
ID:           HU-069
Título:       Comprar y descansar con el coste a la vista
Actor:        Jugador
Acción:       Compra en el mercado y elige descanso viendo precio, destinatario y
              tramos consumidos
Beneficio:    Gastar provisiones y tiempo sin sorpresas
Descripción:  El mercado agrupa los artículos por categoría con imagen y precio y
              lleva una cesta; el descanso enseña tramos, cura, precio y riesgo y
              marca en la cabecera cuándo acabaría.
Escenario:    La compañía llega herida a un mercado con pocas provisiones.
Happy Path:   El jugador mete una cura y una enseñanza en la cesta, ve el resto,
              paga; pasa por «Acampar hasta el alba», ve la franja marcada y los
              tramos de plazo que quedarían, y descansa.
Errores:      Si la cesta supera las provisiones no se puede pagar y se dice
              cuánto sobra; un descanso que vence el plazo lo avisa antes.
Criterios:    - Cada artículo muestra imagen, destinatario y precio
              - La cesta muestra total y resto
              - Cada descanso muestra tramos, cura, precio y riesgo
              - La cabecera marca el tramo o la franja de fin del descanso
Dependencias: Mandatory: HU-065
              Weak: HU-066, HU-067
```

## 9. Datos reconciliados con ESP-010

La primera redacción de esta especificación usó valores provisionales en la maqueta. El 2026-11-20 se reconciliaron con [[ESP-010]] y con las decisiones de Miki ([[ESP-012]] §2); la maqueta ya usa estos:

| Dato en la maqueta | Valor provisional | Valor reconciliado | Fuente |
|---|---|---|---|
| Reloj | 4 franjas por día, una casilla cada una | 4 franjas de 10 tramos (40 por día); la cabecera enseña las 4 franjas y los 10 tramos de la actual | ESP-010 §2.3 |
| Plazo | Fin del día 4 | Tramo 130: fin del alba del día 4 | ESP-010 §2.3 |
| Vigilia | «Franjas sin acampar» | Vela de 40 tramos | ESP-010 §2.3 |
| Coste de una marcha | 1 o 2 franjas | 2, 3 o 4 tramos | ESP-010 §2.3 |
| Coste de una batalla | 1 franja | 1 tramo por cada 10 UT (mínimo 1); medidor del tramo en combate | ESP-010 §2.3 |
| Descansos | 1, 3 y 4 franjas; curan 35 %, 75 %, 100 % | Alto 3 tramos (35 %); acampar hasta el alba o el ocaso, los que falten (75 %); menos de 10 cuenta como un alto | ESP-010 §2.3 |
| Experiencia por batalla y umbrales | +2, +1 a la más valiosa; 4 y 9 | +10, +5 a la más valiosa; 40, 100, 170 y 260 | ESP-010 §3.3 |
| Plazas iniciales, máximas y precio | 3, 5; 30 y 45 provisiones | 3, 6; 80, 130 y 200 | ESP-010 §5.1 |
| Dónde se compran las plazas | Mercado, campamento y pantalla de despliegue | Mercado y campamento | ESP-010 §5.1 |
| Rival | «Patrulla reforzada», 7 unidades | Plantilla de encuentro con asaltos (en la maqueta, «Retaguardia»: 4 y 6 unidades) | ESP-010 §4.4 y §4.5 |
| Afinidad de luz | +1 en su luz | +2 en su luz, −1 en la contraria, nada en el crepúsculo | ESP-010 §2.5 |
| Derrota | No se contemplaba | Perder termina la senda; modo de muerte permanente, activado por defecto, con sello en la cabecera | ESP-010 §4.7 y §4.8 |
| Botín «Vendas» y «Provisiones» | 40 %; 18 | 30 %; 10 | ESP-010 §5.5 y §6.2 |
| Daños de armas | Ilustrativos | Ilustrativos: salen de la calculadora de daño esperado y del catálogo | — |

Lo que la interfaz necesita que el núcleo exponga está fijado como contrato en [[ESP-012]] §4: la llegada de una marcha y el final de un descanso en tramos (`arrivals`, `restOptions`); el desglose de cada atributo efectivo por origen (`attrBreakdown`); la previsualización de un ascenso sin aplicarlo (`previewAscension`); el precio de la siguiente plaza y si puede comprarse en la fase actual (`slotOffer`); qué unidades participaron en una batalla (evento `experienciaGanada` y `participantes`); la plantilla, los asaltos y las unidades del rival (`RivalPendiente`); los tramos de una batalla (`battleStretches`); y el modo de la senda (`RunState.muertePermanente`). El inicio, el impacto y el objetivo de cada ataque preparado en curso salen del estado de la partida del núcleo de reglas, no de La Senda.

Vocabulario: esta especificación usa «ataque preparado» (término del glosario) para lo que Miki llamó «ataque cargado», y «preparación» para su fase previa; «carga» sigue reservado como sinónimo de «¡A por ellos!». Usa «Experiencia» en lugar de «galones», «tramo» para la unidad del reloj de la senda y «plaza de despliegue» para cada unidad que se puede llevar a una batalla.

## 10. Maqueta y capturas

- Maqueta en canvas de diseño, reconciliada el 2026-11-20: doce pantallas (Inicio de senda, Relevo entre asaltos, Combate, Ficha de unidad, Leyenda de iconos, Mapa de la senda, Reliquias, Plazas y despliegue, Botín y Experiencia, Ascenso, Mercado, y Descanso al raso y en el campamento) con notas de decisión y preguntas junto a cada una.
- Capturas de la interfaz actual tomadas el 2026-11-20 con la semilla 20261119: inicio, elección de compañía, mapa, ficha, descanso, despliegue, combate, fin de partida, tras la batalla, botín, ascenso, mercado, campamento, encrucijada y crónica.

Ni la maqueta ni las capturas se versionan: son material de revisión.

## 11. Preguntas para Miki

Respondidas el 2026-11-20:

| N.º | Pregunta | Respuesta de Miki |
|---|---|---|
| 1 | ¿La línea de tiempo en UT absolutas o relativas a «ahora»? | **Relativas** (+0, +3, +8…) |
| 2 | ¿«Ataque preparado» o «ataque cargado»? | **«Ataque preparado»** |
| 3 | ¿Las reliquias que aún no tienes enseñan su efecto? | **Solo la silueta** hasta descubrirlas; una vez vista en cualquier senda queda revelada para siempre |
| 4 | ¿Se pueden comprar plazas justo antes de la batalla? | **No**: solo en mercados y campamentos |
| 5 | ¿La nueva pantalla de combate se aplica a todas las partidas? | **Sí**, normales y en línea (DEC-077) |
| 6 | ¿Iconos y sprites por código o pixel art? | **SVG propio ahora**; pixel art en una entrega posterior |
| 7 | ¿El ascenso compara contra el rival tipo o contra el próximo rival? | **Rival tipo** |
| 9 | ¿Qué pasa con varias unidades en la misma UT de la línea de tiempo? | **Se ven todas, una al lado de otra**, agrupadas por un corchete hueco |
| 8 | ¿El panel de descanso también dentro del mercado? | **No**: mercado y descanso son paradas distintas |
