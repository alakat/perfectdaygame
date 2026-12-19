---
id: ESP-015
type: especificacion
title: "Motor de eventos, senda sin plazo ni vigilia y nueva generación de la senda: análisis y diseño"
status: borrador
tags: [senda, eventos, encrucijada, encuentro, motor, generador, reloj, analisis]
relations:
  refines: [ESP-014, MACRO-SENDA-LARGA]
  traces_to: [ESP-010, ESP-012]
  depends_on: [DEC-137, DEC-138, DEC-139, DEC-140, DEC-141]
  related: [DEC-130, DEC-132, DEC-133, DEC-134, DEC-135, DEC-136, DEC-065, DEC-123, DEC-124, DEC-125, DEC-061]
  implemented_by: [packages/senda/src, packages/content/src/senda.ts, packages/content/data/senda.json, okf/plan/senda/eventos]
---
# ESP-015 — Motor de eventos, senda sin plazo ni vigilia y nueva generación de la senda

Estado: **borrador con las decisiones de Miki del 2026-12-19 incorporadas (§8)**. Nada de lo que describe está programado.
Lo marcado «Propuesta» es mío y se puede corregir; lo marcado «Miki» viene de su petición del
2026-12-19 o de su validación en la web «Eventos de La Senda».

## 1. Qué se pide y qué hay hoy

Petición de Miki (2026-12-19):

1. Un motor nuevo de encrucijadas y encuentros que permita implementar todo lo aprobado.
2. Quitar del juego el plazo y la vigilia (DEC-137).
3. Rediseñar la generación de la senda: el reto de los combates sube con el avance, los campamentos y
   los «caminos» son raros, se aprovechan más las encrucijadas y se reinventan la noche y el día y los
   encuentros.

Situación del código (2026-12-19):

- El motor de eventos en uso es el antiguo: 12 encrucijadas y 7 encuentros en
  `packages/content/data/senda.json`, 14 efectos, una tirada binaria (`azar`) con la probabilidad a la
  vista, y validaciones que prohíben lo que piden DEC-132 a DEC-136 (un encuentro exige 2 opciones y
  no admite cicatriz, reliquia ni tirada). Las 56 fichas nuevas solo existen como diseño.
- El plazo y la vigilia no hacen perder la senda: el plazo añade rivales y quita puntos; la vigilia
  pone Agotamiento a toda la compañía. Tocan motor, cabecera, mapa, puntuación, bots y unos 45 casos
  de test.
- El mapa lo genera `buildStops` (`packages/senda/src/map.ts`): 3 actos de 12 etapas, 2 o 3 paradas
  por etapa, tipos por pesos (batalla 40, élite 10, encrucijada 35, campamento 4, mercado 11) y un
  campamento obligatorio en cada camino. La encrucijada se sortea sin mirar acto, frecuencia ni
  repeticiones. Los encuentros solo saltan al marchar de noche (0,4) o al descansar al raso (0,5).
- La dificultad dentro de un acto es casi plana: el presupuesto rival sube 0,8 por etapa frente a 15
  por acto. Lo que más la sube es el paso de los días (1,7 % de presupuesto y 3,3 % de vida por día).

## 2. Resultado de la validación de Miki

Leído de la base de datos de la web el 2026-12-19: 56 fichas.

| Estado | Fichas |
|---|---|
| Aprobadas | 54 (30 encrucijadas de origen menos 0, 22 encuentros, y 2 encrucijadas nuevas de Miki) |
| A cambiar | `cepos_para_lobos`: solo la imagen (el cepo debe verse armado y sin saltar) |
| Descartada | `procesion_de_los_desenterrados` |

Quedan 55 fichas vivas: 32 encrucijadas y 23 encuentros.

### 2.1 Cambios de Miki que piden mecánicas nuevas

| Ficha | Cambio | Mecánica que necesita el motor |
|---|---|---|
| `el_favor_de_dunna` | La tercera opción pasa a «Creer en leyenda de herreros»: abre una cadena | **Cadena de eventos**: una opción deja una marca en la partida |
| `nuevo_mxu8t7ak` «Una mina abandonada» | Encrucijada nueva. Su tercera opción solo sale con la marca de Dunna y da la reliquia «Metal especial» | **Opción condicionada** y **reliquia de encargo** (no hace nada salvo entregarse) |
| `nuevo_mxu97e2f` «La artesanía de Dunna» | Encrucijada nueva. Sale seguro si se tiene el Metal especial y nunca si no | **Aparición forzada por condición**; **arma legendaria** (el daño se tira dos veces y vale el mejor) y **armadura legendaria** (el daño recibido se tira dos veces y vale el menor) |
| `la_bendicion_de_ysolde` | La Hermana Ysolde se une 2 batallas (tercera opción, y sustituto si no hay cicatriz o maldición que quitar) | **Unidad invitada** temporal |
| `lobos` | Tercer resultado (15 %): se gana la unidad especial «Lobo mítico». El tono pasa a gris | **Reclutar unidad especial** |
| `el_patio_de_brisa` | Tercer resultado: una unidad al azar recibe la experiencia que le falta para subir de nivel | **Subir de nivel** |
| `sacos_rajados` | Peor resultado (5 %): se pierden todas las provisiones | `provisiones` con cantidad «todas» |
| `fiebres_del_pantano` | Peor resultado: tres unidades con Fiebre y −10 % de la vida actual | `herir` sobre la vida actual |
| `ladrones` | «Perseguirlos» ya no tira: la siguiente batalla lleva emboscada, como coste | Modificador de batalla como coste |
| `tablas_del_molinero` | El peor resultado cuesta 5 tramos en vez de alargar el acto | Ninguna nueva (desaparece `ruta alargar`) |
| `la_recua_de_piedralba` | Se quita la opción de ruta; quedan 2. Texto nuevo: ya no viene de un combate | Ninguna nueva |

### 2.2 Datos que no cuadran y hay que cerrar con Miki

En la web Miki edita el texto, pero la lista de efectos de la ficha no cambia. Manda el texto; antes
de programar hay que rehacer los efectos de estas fichas:

1. `el_patio_de_brisa`: las probabilidades suman 55 (45, 0 y 10). Propuesta: 60, 30 y 10.
2. `el_favor_de_dunna`: la segunda opción dice «Tier B» y el efecto da Tier C. La regla aprobada dice
   que un regalo sin coste es de Tier C. La primera opción dice «Arma perfecta», que no es un término
   definido.
3. `sacos_rajados`: el texto dice 10, 15 y todas; los efectos, 5, 8 y 10.
4. `fiebres_del_pantano`: el resultado se llama «Se pega» y su texto narrativo habla de dos; el campo
   de pérdida dice tres.
5. `ladrones`: una pérdida segura sin tirada. DEC-135 la admite solo si se enseña como coste antes de
   elegir; así se trata aquí.
6. `la_calavera_que_mira`, `manos_frias_en_la_carga`, `lobos`: probabilidades cambiadas (60/40, 85/15,
   30/55/15). Se toman tal cual.
7. Faltan por definir: los atributos del Lobo mítico y de la Hermana Ysolde como unidades, si el
   invitado ocupa plaza de despliegue, y si los objetos legendarios son reliquias de la compañía o
   equipo de una unidad concreta.

## 3. Quitar el plazo y la vigilia (DEC-137)

### 3.1 Qué se borra

| Zona | Elementos |
|---|---|
| Datos | `reloj.plazo`, `reloj.recargo`, `reloj.vigilia`; `tramoDeMargen` y `tramosDeMargenMax` de la puntuación; el ajuste de la ascensión 1 |
| Motor | `deadline`, `deadlineReinforcements`, `awakeStretches`, `inVigil` (`clock.ts`); sucesos `plazoVencido`, `vigiliaIniciada`, `vigiliaTerminada`; `ultimaAcampada`; refuerzos del plazo en `rival.ts`; la aflicción implícita en `attrs.ts`; previsión de vigilia en `prevision.ts` |
| Interfaz | Bandera del plazo, vela y aviso de vigilia de la cabecera; avisos de marcha y de descanso; ficha de vigilia de la compañía; «Plazo cumplido» y margen en el cierre; entradas de reglas y ayuda; iconos `ui.tiempo.plazo` y `ui.tiempo.vigilia` |
| Bots e informes | Política de plazo y vigilia; columnas del informe |
| Tests | Unos 45 casos que los citan: se retiran o se reescriben |
| Documentos | DEC-065 y DEC-125 (parte), DEC-112, glosario (Plazo, Vigilia, Recargo del plazo, Senda perfecta), ESP-008, ESP-010, ESP-011, ESP-012, ESP-014 §2 |

### 3.2 Qué arrastra y cómo se resuelve

| Arrastre | Propuesta |
|---|---|
| **44 efectos de tiempo en 19 fichas aprobadas**, más las dos encrucijadas nuevas de Miki | El tiempo deja de medirse contra un límite y pasa a medirse contra la luz: gastar tramos acerca la noche (§5). Las cifras de las fichas no cambian |
| Agotamiento | Queda como aflicción corriente (−1 INI, 2 batallas). La usan 5 fichas. Entra en los sorteos «al azar» |
| Senda perfecta | Deja de exigir «antes del plazo» |
| Ascensión 1 | Se queda sin efecto. Propuesta: «las noches duran una franja más» |
| Reliquias de reloj (`reloj_de_sol`, `clepsidra`, `tambor_de_marcha_forzada`, `reloj_del_coloso`, `reloj_maldito`, `arena_espesa`) | Se revisan una a una: las que mueven tramos siguen valiendo con el reloj de luz; las que tocan plazo o vigilia se rediseñan |
| Acampar terminaba la vigilia | El campamento vale por curar, entrenar y comprar plaza. No necesita más razón |
| Subida de dificultad por día (presupuesto y vida por día) | **Se conserva** (Miki, DEC-139): cada día los rivales son más fuertes. Es lo que da precio a esperar al alba |

## 4. Nueva generación de la senda ([[DEC-138]])

Miki (2026-12-19): hoy las rutas se parecen demasiado y elegir importa poco; apenas se puede pasar de
una ruta a otra; se usan poco las encrucijadas; mercado y campamento deben ser raros; y la compañía
debe recorrer entre 20 y 30 nodos por acto. Referencia: la elección de camino de Slay the Spire.

### 4.1 Forma del mapa

- Tres actos. Cada acto tiene entre 20 y 30 **pisos** y después su jefe. La compañía juega un nodo
  por piso: de 20 a 30 nodos por acto, de 60 a 90 por senda (hoy 36).
- Propuesta: el número de pisos se sortea por semilla y crece con el acto: La Marca 20 a 23, El Paso
  23 a 26 y La Ciudadela 26 a 30.
- Rejilla de 5 columnas. Se trazan 5 caminos desde el piso 1 hasta el último: cada uno empieza en
  una columna al azar (los dos primeros, en columnas distintas) y en cada piso sigue recto o pasa a
  la columna vecina, sin que dos tramos se crucen en aspa. Solo existen los nodos que pisa algún
  camino. Donde dos caminos coinciden en un nodo, el jugador puede cambiar de ruta.
- Todo el acto se ve desde el principio con el tipo de cada nodo. El jugador planea su ruta.

### 4.2 Tipos de nodo y reglas de colocación

Reparto pedido por Miki: 60 % combates, 25 % encrucijadas y 15 % entre campamentos y mercados.

| Tipo | Peso |
|---|---|
| Batalla | 50 |
| Élite | 10 |
| Encrucijada | 25 |
| Mercado | 8 |
| Campamento | 7 |

Reglas, tomadas de Slay the Spire y adaptadas:

1. El piso 1 es todo batallas.
2. Sin élites ni campamentos antes del piso 6.
3. El último piso es todo campamentos: se llega al jefe descansado.
4. Sin campamento en el penúltimo piso.
5. Nunca dos nodos seguidos de campamento, mercado o élite a lo largo de un tramo.
6. Los nodos a los que se llega desde un mismo nodo son de tipos distintos.
7. Como mucho tres nodos seguidos sin combate.

Propuesta para que las rutas no se parezcan: cada columna del acto recibe por sorteo un **carácter**
que multiplica por 1,5 el peso de un tipo (guerra: batalla y élite; caminos: encrucijada; retaguardia:
mercado y campamento). Así el lado izquierdo y el derecho del mapa ofrecen partidas distintas.

### 4.3 Dificultad creciente ([[DEC-139]])

Miki: el reto sube con el avance; la noche es más dura que el día; cada día es más duro que el
anterior.

```text
presupuesto = (base + porCombate × (n − 1)) × (1 + porDia × dias) × (1,15 si es de noche)
élite = presupuesto × 1,3      jefe = presupuesto × 1,6
```

- `n` es el ordinal de combate en la senda. Con 36 a 54 combates por senda, `porCombate` es mucho
  menor que el paso actual. Los rangos y el número de unidades rivales suben por tramos de `n`.
- `porDia` y el refuerzo diario de vida se conservan y se recalibran.
- Todos los valores se ajustan con el simulador (`apps/sim`) antes de darlos por buenos.

Hay que recalibrar por la nueva longitud: experiencia y niveles (el doble de combates), provisiones
(botín y precios), curación (DEC-124 limitaba a 2 las curaciones por acto) y tope de encuentros por
acto (de 5 a 8).

### 4.4 Selección de encrucijadas

- Unas 5 a 7 por acto y 15 a 22 por senda: las 32 fichas bastan sin repetir.
- Baraja por acto: se toman las que admiten el acto, se ordenan por sorteo ponderado con la
  frecuencia (común 4, normal 3, infrecuente 2, rara 1) y se reparten sin repetir en toda la senda.
- El evento de un nodo de encrucijada se decide al entrar, no al generar el mapa: así valen las
  condiciones de aparición (§6.5) y las cadenas. Una ficha que no cumple las suyas cede el sitio a
  la siguiente de la baraja.
- Un evento de cadena con su condición cumplida ocupa el siguiente nodo de encrucijada que pise el
  jugador.
- Tono: como mucho dos negativas seguidas.

### 4.5 Efectos de ruta sobre este mapa

| Efecto | Qué hace |
|---|---|
| `ruta cambiarParada` | Cambia el tipo de los nodos del piso siguiente a los que se puede llegar |
| `ruta acortar` | Salta un piso: desde el nodo actual se pasa a los nodos de dos pisos más arriba |
| `ruta revelar` | Como el mapa ya se ve, enseña el contenido de los próximos 3 pisos: qué evento hay en cada encrucijada y qué rival y modificador en cada combate |

## 5. Noche, día y encuentros

### 5.1 El reloj de luz

- Se conserva el reloj actual: 40 tramos por día en cuatro franjas de 10 (día, ocaso, noche, alba).
  Así no hay que reescribir las cifras de las fichas.
- La cabecera enseña solo un dial de sol y luna, y el número de día. Sin plazo ni vela.
- Marchar entre nodos cuesta 3 tramos fijos. Una batalla cuesta lo que cuesta hoy.
- El tiempo ya no se «pierde»: se **mueve**. Lo que importa es con qué luz se llega al siguiente
  combate.

### 5.2 Qué cambia con la luz (propuesta)

| | De día | De noche |
|---|---|---|
| Combate | Rivales normales | Rivales de noche (muertos y bestias), presupuesto +15 %, afinidades y alcances como hoy |
| Botín | Normal | +25 % (como hoy) |
| Encuentros | No saltan | Pueden saltar en cada marcha y en cada noche al raso |
| Encrucijadas | Todas las que no piden noche | Algunas solo de noche o con una opción más (campo `luz` de la ficha) |
| Ocaso y alba | Un aviso: «cae la noche» o «clarea». Reglas de día |

Idea central: **de día mandan los vivos; de noche, los muertos**. La noche es más dura y paga mejor.

### 5.3 Cómo decide el jugador la luz

| Palanca | Efecto |
|---|---|
| Opciones de evento que cuestan tramos | Acercan la noche. Ese es ahora su precio |
| **Hacer noche al raso** (en el mapa, entre paradas) | Avanza el reloj hasta el alba, cura poco, cuesta provisiones y tira un encuentro de acampada |
| Campamento (uno por acto) | Avanza hasta el alba, cura mucho, sin encuentro |
| Reliquias (farol, brasero, reloj de sol, capa de medianoche) | Mueven el reloj, quitan el riesgo o suavizan la noche |

Sin plazo, lo que impide esperar siempre al alba es que cada noche al raso cuesta provisiones,
arriesga un encuentro (casi siempre negativo) y trae un día nuevo, con rivales más fuertes.

### 5.4 Disparo de los encuentros

- Sale un encuentro de **marcha** al recorrer un tramo de mapa de noche, y uno de **acampada** al
  hacer noche al raso. El campo `cuando` de las fichas ya lo distingue.
- Probabilidad con memoria en lugar de fija: empieza en el 30 %, sube 20 puntos cada ocasión sin
  encuentro y vuelve al 30 % cuando salta uno. Evita tanto las rachas de tres seguidos como las
  noches vacías.
- Tope: 8 por acto (hoy 5, con actos de 12 etapas). Baraja por acto y por momento, ponderada por frecuencia, sin repetir
  en la senda.
- Un encuentro sin opciones se enseña ya resuelto en un recuadro sobre el mapa (DEC-130); uno con
  opciones, en el mismo recuadro con la elección.
- Objetivo de ritmo: 4 a 6 encuentros por acto, 12 a 18 por senda, sobre 23 fichas, sin repetir.

## 6. Motor de eventos

### 6.1 Datos

- Fuente de diseño: `okf/plan/senda/eventos/*.json` (fichas completas, con arte y descripción).
- `tools/eventos.py exportar` genera `packages/content/data/eventos.json` con lo que usa el juego:
  `id, tipo, nombre, texto, tono, actos, frecuencia, cuando, luz, condiciones, sujeto, tirada,
  opciones`. El arte se enlaza por id (`ev-<id>`).
- En `senda.json` se retiran `encuentros` y `malosEncuentros`. Las claves nuevas son `encrucijadas` y
  `encuentros`, con lo que se cierra el renombrado pendiente de DEC-130.
- Catálogos que hay que ampliar: 3 aflicciones (Dedos helados, Magulladura, Frío de cripta);
  bendiciones (brío, temple, ojo de noche, aliento de Irsa, inspirada); reliquias con Tier (diseñadas en §9);
  unidades Lobo mítico y Hermana Ysolde; rival Alfa Ceniciento.

### 6.2 Esquema

```ts
type Evento = {
  id: string; tipo: "encrucijada" | "encuentro"; tono: "negativo" | "gris" | "positivo";
  actos: Acto[]; frecuencia: "comun" | "normal" | "infrecuente" | "rara";
  cuando?: ("marcha" | "acampada")[];        // solo encuentros
  luz?: "dia" | "noche";                     // si falta, cualquiera
  condiciones?: Condicion[];                 // de aparición
  sujeto?: { a: "azar" | "elegida"; filtro?: Filtro };   // unidad protagonista del evento
  tirada?: Tirada;                           // encuentro sin opciones
  opciones: Opcion[];                        // encrucijada: 2 o 3; encuentro: 0, 2 o 3
};
type Opcion = {
  id: string; texto: string; condiciones?: Condicion[];
  coste: Efecto[];        // se enseña antes de elegir y se cobra siempre
  efectos: Efecto[];      // ganancia segura (DEC-135: nunca una pérdida)
  tirada?: Tirada;
};
type Tirada = {
  resultados: { id: string; prob: number; texto: string; efectos: Efecto[] }[];  // de mejor a peor; suman 100
  mods: { tipo: "mini" | "habilidad" | "reliquia"; ref: string; bono: number }[];
};
```

Reglas de esquema: encrucijada con 2 o 3 opciones; encuentro con tirada propia o con opciones que
tiran; una opción sin tirada no lleva efectos de pérdida salvo `combate` (DEC-135); 2 o 3 resultados
que suman 100.

### 6.3 Resolución de una tirada

1. Se suma el `bono` de los modificadores que cumple la compañía. Los de tipo mini y habilidad
   cuentan sobre la unidad elegida cuando la opción tiene una; si no, sobre cualquiera. Tope: ±30.
2. Se tira de 1 a 100 con la subsemilla `("evento", lugar, eventoId, opcionId)` y se resta el bono:
   un bono positivo empuja hacia los resultados de arriba, que son los mejores.
3. Vale el primer resultado cuya probabilidad acumulada alcanza el valor.
4. Las probabilidades no se enseñan (DEC-132). Antes de elegir se enseñan los modificadores que la
   compañía cumple, con su signo y sin la cifra. **Propuesta, a confirmar.**

### 6.4 Efectos

Cada efecto es un módulo con cuatro funciones: `validar` (esquema), `disponible` (si se puede pagar o
aplicar), `aplicar` (cambia la partida y emite sucesos) y `describir` (texto para la interfaz).
Sustituye al `switch` único de `effects.ts`.

Objetivo de un efecto (`a`): `azar`, `elegida`, `otra_elegida`, `todas`, `sujeto` (la unidad del
evento) y `misma` (la que recibió el efecto anterior del mismo resultado). Dos «al azar» en un mismo
resultado recaen en unidades distintas.

| Familia | Efecto | Estado | Fichas |
|---|---|---|---|
| Compañía | `provisiones {cantidad \| "todas"}` | Existe; falta «todas» | 29 |
| Compañía | `reloj {tramos}`, `marchaSiguiente {factor}` | Existen; pasan al reloj de luz | 19, 3 |
| Compañía | `plaza {delta, batallas}` (0 batallas es fija; mínimo 2 y máximo 6) | Nuevo | 6 |
| Unidad | `herir {fraccion, base: "max" \| "actual"}`, `curar` (suelo de 1 PV) | Existen; falta `base` | 26, 4 |
| Unidad | `afliccion {poner \| quitar \| quitar todas}` (tope de 2 por unidad) | Existe; falta «todas» | 25 |
| Unidad | `bendicion {id, batallas}` | Nuevo | 8 |
| Unidad | `cicatriz {poner \| quitar, signo, attr}` (con sustitución si la unidad ya tiene 2) | Existe sin signo ni atributo | 12 |
| Unidad | `experiencia {cantidad}`, `nivel` (sube un nivel) | Existe; `nivel` es nuevo | 8, 1 |
| Unidad | `ensenanza {dar \| quitar, batallas?, entre?}` | Existe dar; faltan quitar, temporal y elegir entre | 5 |
| Unidad | `ascender` (sube un rango) | Nuevo | 2 |
| Plantilla | `reclutar {unidad, vidaInicial?, afliccion?}`, incluidas unidades especiales | Existe; faltan los añadidos | 2 |
| Plantilla | `invitado {unidad, batallas}` | Nuevo | 1 |
| Plantilla | `ausentar {paradas, trasBatallas?}` (la unidad vuelve sola) | Nuevo | 5 |
| Plantilla | `expulsar` (nunca deja menos de 2 unidades) | Nuevo | 2 |
| Objetos | `reliquia {dar \| quitar, tier, clase, elegirEntre?, a}`; Tier relativo «igual» y «superior» | Existe dar por id; lo demás es nuevo | 12 |
| Objetos | `maldicion {poner \| quitar, entre?, batallas?}` | Existe; faltan elegir entre y temporal | 7 |
| Objetos | `legendario {arma \| armadura}` | Nuevo; toca el núcleo del daño (ESP-013) | 1 |
| Batalla | `modificadorSiguiente {id, batallas?}` | Existe; falta la duración | 9 |
| Batalla | `combate {rival, dificultad, inicio, premio}` | Nuevo | 1 |
| Mapa | `ruta {cambiarParada \| acortar \| revelar}` | Nuevo | 6 |
| Cadena | `marca {id}` (pone una marca en la partida) | Nuevo | 1 |

Se retiran `azar` (lo sustituye la tirada), `descansoSinCura` y `pacto` (pasa a ser una clase de
reliquia).

### 6.5 Condiciones

Valen para la aparición de un evento y para cada opción:
`marca`, `tieneReliquia {id \| tier \| clase}`, `unidadesMin`, `tieneCicatrizNegativa`,
`tieneMaldicion`, `tieneAfliccion`, `provisionesMin`, `plazaLibre`, `luz`, `acto`.

- Un evento que no cumple las suyas no sale.
- Una opción que no las cumple se enseña apagada con el motivo, salvo que lleve `oculta`, como la del
  Metal de Dunna, que entonces no aparece.
- Si no queda ninguna opción que se pueda elegir, se añade «Seguir el camino», como hoy.
- `aparicion: "forzada"` hace que el evento ocupe la siguiente encrucijada cuando cumple sus
  condiciones (cadena de Dunna).

### 6.6 Estado de la partida que se añade

`eventosVistos`, `marcas`, `plazasTemporales[]`, `ausentes[]`, `invitados[]`, `bendiciones` por
unidad, duración de maldiciones y modificadores, `cambiosDeRuta[]` y el contador de probabilidad de
encuentro. El guardado cambia de versión (`perfectday.senda.run.v3`); las sendas guardadas no se
migran.

### 6.7 Interfaz

- Encrucijada: lámina, texto y cartas de opción con coste, ganancia segura y un aviso de «tirada»
  con los modificadores que aplican. Tras elegir: nombre y texto del resultado y lo que se gana y se
  pierde.
- Encuentro: recuadro sobre el mapa con la viñeta; resuelto o con dos o tres botones.
- La interfaz no calcula reglas: pinta lo que devuelve `describir` (DEC-079).

### 6.8 Pruebas

- Un caso por efecto, con su camino bueno y sus topes (plaza mínima, 1 PV, dos cicatrices, compañía
  llena, sin reliquias del Tier).
- Un caso de recorrido: las 55 fichas, cada opción, cada resultado forzado, sin error y con el parte
  esperado.
- Tirada: reparto estadístico por semilla, efecto del bono y de su tope.
- Cadena de Dunna de principio a fin.
- Generador: partitura, reglas de orden, sin repeticiones, condiciones de aparición.
- Simulador: tasa de victoria y encuentros por acto dentro del objetivo.
- E2E con capturas: una encrucijada con tirada, un encuentro resuelto, uno con elección, la cadena y
  una noche al raso.

## 7. Enfoques considerados

| | Enfoque | A favor | En contra |
|---|---|---|---|
| A | Ampliar `effects.ts` y `map.ts` actuales | Menos código nuevo | El `switch` y las validaciones actuales contradicen DEC-132 a DEC-136; habría que desmontarlos igual |
| **B** | **Motor nuevo por módulos de efecto y generador por partitura; se retira el antiguo** | Cada efecto se prueba solo; las fichas se exportan sin traducción; el generador garantiza ritmo y dificultad | Invalida guardados y muchos tests de la senda |
| C | Motor nuevo sobre el mapa actual, y el generador más adelante | Entrega antes | Los efectos de ruta y el disparo de encuentros se programarían dos veces |

Recomendado: **B**, en este orden.

| Fase | Contenido | Depende de |
|---|---|---|
| 0 | Cerrar el diseño: rehacer los efectos de las fichas editadas, regenerar la imagen de los cepos e ilustrar las dos encrucijadas nuevas | Miki |
| 1 | Quitar plazo y vigilia. Es sobre todo borrar | — |
| 1b | Catálogo de reliquias (§9): campo `tier`, las 27 piezas nuevas, los efectos de reliquia nuevos, los ajustes a las existentes y sus iconos | 1 |
| 2 | Núcleo del motor: esquema, exportación, tirada, objetivos, condiciones y los efectos que ya existen. Con eso funcionan unas 30 fichas | 1 |
| 3 | Efectos nuevos por familias: compañía y unidad; plantilla; objetos; batalla y mapa; cadena | 2 |
| 4 | Generador de mapa por pisos y caminos (§4), reloj de luz, noche al raso y disparo de encuentros | 2 |
| 5 | Interfaz, simulador y calibrado | 3 y 4 |

## 8. Decisiones tomadas por Miki (2026-12-19)

| Asunto | Decisión | Registro |
|---|---|---|
| Tiempo sin plazo | Los tramos mueven la luz; las cifras de las fichas no cambian | DEC-139 |
| Dificultad | Noche más dura que día; cada día más duro que el anterior; y sube con el avance | DEC-139 |
| Mapa | De 20 a 30 nodos recorridos por acto, rutas que se cruzan como en Slay the Spire, 60 % combates, 25 % encrucijadas y 15 % campamentos y mercados | DEC-138 |
| Encrucijadas | Bastan las 32, sin repetir | DEC-138 |
| Orden de trabajo | Se programa ya; lo pendiente de jugar de La Senda v2 y las olas 5 a 7 queda sustituido por la senda nueva | DEC-140 |
| `el_patio_de_brisa` | 60 % gana 15 de experiencia, 30 % gana 10, 10 % sube de nivel | DEC-140 |
| `el_favor_de_dunna` | La pared de encargos da Tier C. El patio da la enseñanza de arma que ya había (hacha, espada o lanza); «Arma perfecta» es solo texto (esto último es lectura mía: no había recomendación) | DEC-140 |
| Hermana Ysolde invitada | Curandera de rango 2 durante 2 batallas; ocupa plaza; no gana experiencia; si cae, se retira | DEC-140 |
| Lobo mítico | Unidad especial permanente de rango 1, nocturna, rápida y de cuerpo a cuerpo, con defensa baja; cuenta para el tope de 6; con la compañía llena, el resultado pasa a «Tantean y se van» | DEC-140 |
| Reliquias | Las 27 piezas de §9 | DEC-141 |

Quedan como propuesta mía, sin confirmar: la ascensión 1 nueva (§3.2), enseñar los modificadores de
la tirada sin cifra (§6.3), la probabilidad de encuentro con memoria (§5.4), el carácter de las
columnas y los pisos por acto (§4), y el resto de datos de §2.2 (se toma el texto de Miki).

## 9. Reliquias necesarias

Hoy hay 32 piezas, todas de Tier B: 19 reliquias, 5 pactos y 8 maldiciones. Las fichas piden además
reliquias de Tier C (4 eventos las dan y 2 las quitan), maldiciones de Tier C (2 eventos), reliquias
de Tier A (2 eventos), una de Tier S, una reliquia de encargo y dos piezas legendarias. Se diseñan 27
piezas nuevas; el catálogo queda en 59.

Escala de poder: una pieza de Tier B da +1 a un atributo de parte de la compañía o una ventaja
económica clara. Tier C vale la mitad (condición estrecha o cifra pequeña). Tier A afecta a toda la
compañía o cambia una regla. Tier S cambia una regla de forma que ninguna otra pieza iguala.

«Nuevo» en la columna de motor indica un efecto de reliquia que hoy no existe.

### 9.1 Reliquias de Tier C (9)

Las dan `carromato_de_pell`, `pell_a_medianoche`, `el_favor_de_dunna` y `leva_del_baron`; las quitan
`el_pago_del_carcelero` y `manos_frias_en_la_carga`.

| Id | Nombre | Efecto | Motor |
|---|---|---|---|
| `hebilla_de_laton` | Hebilla de latón | +1 de defensa a tus unidades de rango 1 | `atributo` |
| `silbato_de_trampero` | Silbato de trampero | +1 de iniciativa a arqueros y asesinos | `atributo` |
| `saquito_de_sal` | Saquito de sal de Irsa | En las batallas de noche, +1 de resistencia a todas tus unidades | `atributo` con luz |
| `odre_remendado` | Odre remendado | Tras cada batalla ganada, la compañía recupera un 5 % de sus PV | `curaTrasBatalla` |
| `zurron_de_buhonero` | Zurrón de buhonero | +2 provisiones por batalla ganada | `provisionesPorBatalla` |
| `yesca_seca` | Yesca seca | Hacer noche al raso cura un 25 % más | `curaDescanso` |
| `candil_de_sebo` | Candil de sebo | La probabilidad de encuentro baja 10 puntos | Nuevo: `riesgoEncuentro` |
| `dados_de_hueso` | Dados de hueso | +5 a todas las tiradas de evento | Nuevo: `bonoTirada` |
| `sello_del_baron` | Sello de cera del barón | Los mercados cobran un 10 % menos. Es la pieza fija de `leva_del_baron` | Nuevo: `precioMercado` |

### 9.2 Maldiciones de Tier C (4)

Las dan los peores resultados de `carromato_de_pell` y `pell_a_medianoche`.

| Id | Nombre | Efecto | Motor |
|---|---|---|---|
| `moneda_falsa` | Moneda falsa | −1 provisión por batalla ganada | `provisionesPorBatalla` |
| `frio_en_los_huesos` | Frío en los huesos | En las batallas de noche, −1 de resistencia a todas tus unidades | `atributo` con luz |
| `sombra_pegajosa` | Sombra pegajosa | −5 a todas las tiradas de evento | `bonoTirada` |
| `cascabel_roto` | Cascabel roto | La probabilidad de encuentro sube 10 puntos | `riesgoEncuentro` |

### 9.3 Pactos de Tier B (2 nuevos)

`el_altar_de_la_grieta` deja elegir entre dos pactos y `la_curiosidad_de_maese_orlen` puede dar uno.
Con solo 5 en el catálogo, y dos de ellos ligados al reloj, se añaden dos.

| Id | Nombre | Efecto | Motor |
|---|---|---|---|
| `diente_de_huargo` | Diente de huargo | +1 de ataque y −1 de defensa a todas tus unidades | `atributo` |
| `vasija_sellada` | Vasija sellada | +1 de AM a todas tus unidades; al empezar cada batalla de noche, una unidad tuya al azar queda Deslumbrada | `atributo` y nuevo: `afliccionAlEmpezar` |

### 9.4 Reliquias de Tier A (6 y la de encargo)

Las dan `la_camara_de_las_tres_palancas` (prueba o trueque) y el mejor resultado de
`la_curiosidad_de_maese_orlen`.

| Id | Nombre | Efecto | Motor |
|---|---|---|---|
| `yelmo_del_vigia` | Yelmo del vigía | +1 de defensa a todas tus unidades | `atributo` |
| `hoja_de_torrenegra` | Hoja de Torrenegra | +1 de ataque a tus unidades de rango 2 o más | `atributo` |
| `lampara_de_santa_irsa` | Lámpara de Santa Irsa | Ninguna unidad tuya pierde su atributo de luz, de día ni de noche | `sinPenaDeLuz` (ambas afinidades) |
| `relicario_de_sal` | Relicario de sal | Tras cada batalla ganada, la compañía recupera un 10 % de sus PV y se quita una aflicción a una unidad al azar | `curaTrasBatalla` y nuevo: `quitaAfliccionTrasBatalla` |
| `llave_del_carcelero` | Llave del carcelero | Una vez por acto, cuando una tirada de evento da el peor resultado, se repite y vale la segunda | Nuevo: `repetirTirada` |
| `arca_de_la_capataz` | Arca de la capataz | +6 provisiones por batalla ganada y los mercados cobran un 15 % menos | `provisionesPorBatalla` y `precioMercado` |
| `metal_especial` | Metal especial | Ninguno. Solo sirve para entregárselo a Dunna. No entra en sorteos, no se puede vender ni perder | Marca `encargo` en la pieza |

### 9.5 Reliquias de Tier S (3)

Solo se ganan venciendo al Alfa Ceniciento: como mucho una por senda.

| Id | Nombre | Efecto | Motor |
|---|---|---|---|
| `catalejo_del_ultimo_vigia` | Catalejo del último vigía | Antes de cada batalla eliges si se libra de día o de noche | Nuevo: `elegirLuz` |
| `corona_del_vigia` | Corona del vigía | +1 plaza de despliegue en todas las batallas y +1 de iniciativa a todas tus unidades | `plazas` y `atributo` |
| `sudario_de_santa_irsa` | Sudario de Santa Irsa | Tus unidades no reciben cicatrices negativas | Nuevo: `sinCicatrices` |

### 9.6 Piezas legendarias (2)

Las forja `nuevo_mxu97e2f` «La artesanía de Dunna». Clase nueva `legendaria`: la pieza es de una
unidad, no de la compañía; se pierde si la unidad deja la compañía y no entra en sorteos ni trueques.

| Id | Nombre | Efecto | Motor |
|---|---|---|---|
| `arma_de_dunna` | Arma de Dunna | La unidad que la lleva tira el daño dos veces y vale el mayor | Nuevo en el núcleo del daño (ESP-013): `ventajaDano` |
| `armadura_de_dunna` | Armadura de Dunna | El daño que recibe la unidad que la lleva se tira dos veces y vale el menor | Nuevo en el núcleo del daño: `ventajaDefensa` |

### 9.7 Cambios en las piezas que ya existen

| Pieza | Cambio | Motivo |
|---|---|---|
| Las 32 | Campo `tier: "B"` | DEC-133 |
| `brasero` | «Hacer noche al raso tiene la mitad de probabilidad de encuentro» en lugar de quitarla del todo | Con un campamento por acto, anular el riesgo al raso anula los encuentros de acampada |
| `reloj_de_sol`, `reloj_maldito` | Marchar cuesta 1 tramo menos o 1 más (de los 3 fijos) | Siguen valiendo con el reloj de luz |
| `clepsidra`, `arena_espesa`, `tambor_de_marcha_forzada`, `reloj_del_coloso` | Sin cambio de regla; su texto deja de hablar de plazo | Mueven tramos: ahora mueven la luz |
| `olla_de_campana`, `raciones_podridas` | Se aplican a hacer noche al raso y al campamento | El alto y la acampada corta desaparecen |

### 9.8 Lo que añade al plan

- Efectos de reliquia nuevos: `riesgoEncuentro`, `bonoTirada`, `precioMercado`, `afliccionAlEmpezar`,
  `quitaAfliccionTrasBatalla`, `repetirTirada`, `elegirLuz`, `sinCicatrices`, `ventajaDano` y
  `ventajaDefensa`. Los dos últimos tocan el núcleo del daño; el resto, el paquete de la senda.
- Sorteo por Tier y clase, con «igual» y «superior» respecto a una pieza entregada, y sin repetir
  piezas que la compañía ya tiene. Si no queda ninguna del Tier pedido, se da una del Tier inferior.
- 27 iconos nuevos por la cadena de assets (`okf/arte/assets`).
- Un caso de test por pieza nueva y uno por efecto nuevo.
