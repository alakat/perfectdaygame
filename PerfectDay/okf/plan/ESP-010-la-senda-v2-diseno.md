---
id: ESP-010
type: especificacion
title: "La Senda v2: diseño tras la primera partida"
status: vigente
tags: [especificacion, plan, diseno-de-juego, roguelite, ola-3, unjugador, balance]
relations:
  refines: [ESP-008]
  traces_to: [REQ-075]
  depends_on: [DEC-054, DEC-057, DEC-058]
  related: [DEC-082, ESP-009, ESP-011, ESP-012, DEC-027, DEC-028, DEC-038, DEC-045, DEC-055, DEC-056, DEC-059, DEC-060, DEC-061, DEC-063, DEC-064]
---

# ESP-010 — La Senda v2: diseño tras la primera partida

> Revisión del diseño de juego de La Senda ([[ESP-008]]) después de la primera partida de Miki (2026-11-20). Cubre reloj y luz, progresión, desafío y rivales, plazas de despliegue, economía e indicadores de calibración. La interfaz se trata en otro documento; aquí solo se indica qué información necesita ver el jugador. Estado: **vigente, aprobado por Miki el 2026-11-20**. Nada de esto está implementado ni cambia código o datos.
>
> Todos los números marcados como «valor de partida» son hipótesis para el simulador: se dan con el indicador que deben cumplir (§8). Los números marcados como «medido» salen de sendas simuladas con la configuración vigente ([[DEC-064]]).

## 0. Resumen ejecutivo

> Revisado el 2026-11-20 con tres decisiones firmes de Miki: (1) **perder una batalla siempre termina la senda** (la retirada propuesta en la primera redacción queda descartada, §4.7); (2) **modo «muerte permanente», activado por defecto** (§4.8); (3) **el reloj se cuenta en tramos**: 40 por día, 10 por franja, y las UT de cada batalla gastan tramos (§2). La reconciliación con la interfaz ([[ESP-011]]) está en [[ESP-012]] §2.

1. **Reloj por tramos.** Desaparecen los minutos y las horas. El día tiene 40 tramos: 10 de alba, 10 de día, 10 de ocaso y 10 de noche. Marchar, descansar y combatir gastan tramos enteros. Sustituye a [[DEC-055]].
2. **Las UT de la batalla gastan tramos.** Cada 10 UT del reloj de partida (valor de partida, `reloj.utPorTramo`) se gasta un tramo. Una batalla mediana de hoy (23 UT) cuesta 2 tramos; el objetivo v2 es de 3 a 5. Las reliquias de tiempo tienen efectos que se dicen en una frase («el primer tramo de cada batalla es gratis»).
3. **Galones pasa a llamarse Experiencia**, en puntos de 10 en 10, y solo la ganan las unidades que **participan**: desplegadas que atacan, lanzan un hechizo o son atacadas.
4. **Ascender cuesta más.** Hoy las tres unidades ascienden en la batalla 1 y llegan a rango 4 en la batalla 4. Con la curva propuesta el primer ascenso llega en la batalla 3 y una senda ganada reparte 7 ascensos en lugar de 10–13 (medido).
5. **Los rivales dejan de ser dos unidades.** Hoy el rival lleva 2 unidades en el 89 % de las batallas y solo supera en número a la compañía en el 0,5 %. Se propone un catálogo de rivales propio (13 arquetipos, 32 armas y hechizos, 13 apoyos) y encuentros por plantillas con superioridad numérica.
6. **Batallas en asaltos.** Oleadas de refuerzo y fases de jefe se resuelven como batallas encadenadas en la misma parada, sin tocar el núcleo de reglas.
7. **Plazas de despliegue de pago.** Se empieza con 3 plazas; la cuarta, la quinta y la sexta se compran (80, 130 y 200 provisiones, valor de partida). Reclutar es barato; desplegar es caro.
8. **Sin retirada.** Perder una batalla termina la senda, como en v1 ([[DEC-056]] se mantiene en ese punto). El desequilibrio se consigue con número y aguante rival, no con coste parejo: el rival cuesta entre el 55 y el 75 % de lo desplegado (§4.6 y §4.7).
9. **Muerte permanente.** Modo elegible al empezar la senda y activado por defecto: la unidad que cae en combate no vuelve. Sin él se conserva el comportamiento v1 de caídas y cicatrices. Es seña de identidad: se ve en el inicio, en la cabecera, en la crónica y al compartir (§4.8).
10. **Economía con sumideros.** Hoy una senda ganada termina con 240–280 provisiones sin gastar. Las plazas, los reclutas de reposición, el entrenamiento a su precio y las élites más caras absorben ese sobrante.
11. **Indicadores nuevos.** 34 indicadores (§8), medidos en los dos modos (el principal es el de muerte permanente), y tres jugadores automáticos nuevos («ancho», «alto» y «nocturno»).

```mermaid
flowchart LR
  A[Elegir compañía y modo<br/>3 plazas · muerte permanente] --> B[Mapa: elegir parada<br/>coste en tramos]
  B --> C{Parada}
  C -->|Batalla, élite o jefe| D[Ver al rival y su plantilla<br/>elegir a quién despliegas]
  D --> E[Asalto]
  E -->|Quedan asaltos| F[Relevo desde la reserva]
  F --> E
  E -->|Victoria| G[Muertes o caídas, tramos gastados<br/>experiencia de quien participó]
  E -->|Derrota| Z[Fin de la senda]
  G --> H[Botín y ascensos]
  H --> B
  C -->|Mercado o campamento| I[Potenciar una unidad, reponer bajas<br/>o comprar una plaza]
  I --> B
  C -->|Encrucijada| J[Encuentro]
  J --> B
```

## 1. Diagnóstico con datos del simulador

### 1.1 Cómo se ha medido

- Configuración vigente de `packages/content/data/senda.json` ([[DEC-064]]), sin modificar.
- 1 800 sendas: 300 semillas (1 a 300) por cada jugador automático («cauto» y «codicioso») y cada compañía inicial. Son 14 527 batallas.
- Letalidad: 900 sendas de «cauto» (7 809 batallas), leyendo los eventos de dominio de cada batalla.
- Los barridos cambian solo valores de `senda.json` en memoria; lo que exige código nuevo (plazas, participación, arquetipos, muerte permanente) no se ha podido medir y queda como hipótesis.
- Guiones en el directorio temporal de la sesión (`scratchpad/v2/diseno/medir.mts`, `letal.mts`, `an.py`, `an2.py`). El carril S debe incorporar estas métricas al informe del simulador (§8.3).

### 1.2 El rival es pequeño y no crece

| Batalla n.º | Unidades propias | Unidades rivales | Coste desplegado | Coste rival | Rival / propio | Rango medio propio | Rango medio rival | Batallas ganadas |
|---|---|---|---|---|---|---|---|---|
| 1 | 3,00 | 2,03 | 41 | 20 | 0,49 | 1,0 | 1,0 | 89,6 % |
| 2 | 3,00 | 2,03 | 55 | 22 | 0,40 | 2,3 | 1,0 | 84,5 % |
| 3 | 3,01 | 2,05 | 68 | 24 | 0,35 | 3,3 | 1,3 | 89,4 % |
| 4 | 3,06 | 2,01 | 74 | 26 | 0,35 | 4,1 | 1,1 | 94,4 % |
| 6 | 3,10 | 2,03 | 77 | 25 | 0,33 | 4,3 | 1,5 | 96,6 % |
| 9 | 3,24 | 2,07 | 80 | 30 | 0,37 | 4,3 | 1,7 | 97,1 % |
| 12 | 3,36 | 2,60 | 82 | 44 | 0,54 | 4,2 | 2,4 | 79,6 % |
| 14 | 3,09 | 2,95 | 76 | 55 | 0,73 | 4,3 | 2,9 | 55,7 % |

- El rival lleva **exactamente 2 unidades en el 88,9 % de las batallas** y 3 en el 10,9 %. Media: 2,11 frente a 3,12 propias.
- El rival supera en número a la compañía en el **0,5 %** de las batallas y la supera en coste en el 0,1 %.
- El presupuesto rival es `20 + 1 por parada` ([[DEC-063]]): va de 20 a 34 puntos. El coste de la compañía desplegada pasa de 41 a 80 en cuatro batallas.
- La dificultad no es una pendiente, es un escalón: de la batalla 4 a la 10 se gana más del 94 %, y la senda se decide en las tres últimas (jefe final: 50–56 %).

### 1.3 La progresión se agota en el primer acto

| Medida | Valor medido |
|---|---|
| Batalla del primer ascenso (mediana y percentil 10) | 1 y 1 |
| Ascensos acumulados tras las batallas 1, 2, 3 y 4 (media) | 3,6 · 6,7 · 9,2 · 10,0 |
| Ascensos durante el primer acto (4,2 batallas de media) | 10,0 |
| Unidades con 2 o más ascensos en el primer acto | 3,0 de 3 |
| Ascensos de la unidad que más asciende en el primer acto | 4,0 (llega a rango 5) |
| Ascensos por senda ganada | 10,1 («cauto») · 12,2–13,4 («codicioso») |
| Rango medio final en sendas ganadas | 4,3 («cauto») |

Causa: 2 galones por batalla con umbrales 1, 3, 6 y 10. Una victoria ya da el rango 2 y la unidad más valiosa (3 galones) llega al rango 3 en la primera batalla. Es exactamente lo que vio Miki: «en el primer mapa algunos subieron varias veces». Desde la batalla 5 ya no queda nada que ganar: el tope de un héroe por compañía deja a las tres unidades en rangos 4, 4 y 5.

### 1.4 El combate se decide en el primer golpe

| Medida (7 809 batallas) | Valor |
|---|---|
| Duración de una batalla (UT, percentil 10 / mediana / percentil 90) | 12 / 23 / 42 |
| Activaciones por batalla | 9,6 |
| Golpes por batalla | 4,8 |
| Golpes recibidos por cada baja | 1,57 |
| Bajas de un solo golpe | 58,7 % |
| Gana la batalla quien causa la primera baja | 78,6 % |
| La primera baja la causa la compañía | 72,1 % |
| Unidades desplegadas que ni atacan, ni lanzan hechizo, ni son atacadas | 15,0 % |

- Con el catálogo actual un soldado de rango 1 hace unos 300 PV de daño medio a otro que tiene 200. Quien llega antes mata, y quien tiene más cuerpos llega antes.
- El diseño v1 esperaba batallas de 40 a 90 UT ([[ESP-008]] §7.1). Duran la mitad.
- Una de cada siete unidades desplegadas no hace nada y cobra galones igualmente.

### 1.5 La IA, la composición, el terreno y la luz no añaden presión

| Factor | Qué pasa hoy | Dato |
|---|---|---|
| IA rival | Golpea al más débil a su alcance y, si no, se acerca por el camino más corto. No concentra, no espera a agruparse y no protege a nadie; las unidades llegan de una en una según su movimiento | Evaluadores `attackWeakest`, `castSpells`, `approach` ([[DEC-028]], [[DEC-045]]) |
| Composición | Sorteo por presupuesto entre las 8 unidades del catálogo. Con 20–34 puntos caben dos. Las élites «temáticas» tienen el mismo presupuesto que una batalla normal (`multElite` 1) | 2,06 unidades en élites; 2,28 en jefes |
| Terreno | Tres mapas. El terreno solo cambia el coste de movimiento; no hay casillas que den ventaja en combate | Batallas ganadas por mapa: 89,7 % · 91,7 % · 92,0 % |
| Luz | La afinidad suma o resta 1 a un atributo | Batallas ganadas de día, en el crepúsculo y de noche: 89,9 % · 91,8 % · 92,9 %; ventaja de luz 1,3 puntos ([[DEC-064]]) |
| Modificadores | Solo el 20 % de las batallas lleva uno, y dos de los cinco favorecen a la compañía | `generador.probModificador` 0,2 |

### 1.6 La trampa de la calibración v1

Perder una batalla termina la senda. Con unas 11 batallas por senda, ganar el 40 % de las sendas exige ganar más del 92 % de las batallas. Como la compañía la juega la misma IA que el rival, esa cifra solo se alcanza con rivales que cuestan el 40 % de la compañía. La calibración v1 no tenía otra salida que rivales débiles.

Barridos (200 o 300 sendas por jugador automático y compañía). La segunda fila usa la curva de §3; las tres últimas, umbrales de 6, 14, 24 y 36 galones (equivalen a 30, 70, 120 y 180 de experiencia, algo más rápidos que la curva de §3):

| Presupuesto rival | Unidades rivales (batalla 1 → última medida) | Batallas ganadas | Sendas ganadas («cauto» y «codicioso», las tres compañías) |
|---|---|---|---|
| 20 + 1 por parada (vigente), galones vigentes | 2,0 → 2,9 | 91,1 % | 6–49 % |
| 20 + 1 por parada, curva de §3 | 2,0 → 2,9 | 83,9 % | 1–16 % |
| 26 + 3 por parada, 8 candidatos, ascensos frenados | 2,0 → 4,1 | 72,1 % | 0–5,5 % |
| 30 + 4 por parada, élites × 1,25, ascensos frenados | 2,2 → 3,7 | 61,5 % | 0–1 % |
| 34 + 5 por parada, élites × 1,25, ascensos frenados | 2,5 → 4,0 | 49,3 % | 0 % |

Dos conclusiones:

1. **Frenar los ascensos, por sí solo, hunde las victorias** (del 40 % al 14 % con La Guardia): la calibración v1 se apoyaba en la bola de nieve de rangos. La experiencia y los rivales hay que calibrarlos juntos.
2. **Subir el presupuesto no basta y, sin colchón, rompe el modo.** Con rivales de coste parejo los jugadores automáticos ganan una batalla de cada dos y ninguna senda. Para que los combates sean desequilibrados hace falta que el rival aporte número y aguante en lugar de más golpes letales (§4.2) y que su coste se quede por debajo del de la compañía (§4.7). La primera redacción proponía además un colchón ante la derrota (la retirada); Miki lo descartó el 2026-11-20.

Aviso sobre los jugadores automáticos: «cauto» gana el 24,5 % de las sendas ([[DEC-064]]) y a Miki la primera senda le resultó fácil. Una persona juega mejor que la IA que mueve a la compañía en el simulador. Los objetivos de §8 bajan por eso el listón de los jugadores automáticos.

### 1.7 La economía no tiene en qué gastarse

| Medida (sendas ganadas) | «cauto» | «codicioso» |
|---|---|---|
| Provisiones sin gastar al final | 240–278 | 221–268 |
| Compras por senda | 0,01–0,05 | 1,0–2,5 |
| Descansos por senda | 3,1–4,3 | 0,3–0,9 |
| Unidades en la compañía al final | 3,0 | 4,5–5,0 |
| Reliquias al final | 3,1 | 5,0–5,6 |
| Cicatrices | 0,02 | 0,95–1,53 |
| Muertes definitivas | 0 | 0,01 |

El diseño v1 preveía un ingreso de 180–230 provisiones que «no da para todo» ([[ESP-008]] §8.1). El ingreso real se estima en 270–300 (saldo final más lo gastado en descansos) y sobra casi todo.

### 1.8 Cuánto vale una unidad más frente a un rango más

Experimento: La Guardia sin ascensos contra un rival de presupuesto fijo, primera batalla, 400 semillas por caso.

| Compañía desplegada | Coste | Contra 30 puntos (2,2 unidades rivales) | Contra 45 puntos (3,4 unidades rivales) |
|---|---|---|---|
| 3 unidades de rango 1 | 31 | 85 % | 44 % |
| 3 unidades de rango 2 | 37 | 92 % | 59 % |
| 3 unidades de rango 3 | 50 | 96 % | 76 % |
| 4 unidades de rango 1 | 49 | 97 % | 72 % |
| 4 unidades de rango 2 | 59 | 99 % | 82 % |
| 5 unidades de rango 1 | 64 | 99 % | 87 % |

- Con el mismo coste (31 contra 30), tener una unidad más que el rival da un 85 % de victorias: **en este combate manda el número**.
- La cuarta unidad de rango 1 vale lo mismo que subir dos rangos a las otras tres (seis ascensos). Es el dato que fija el precio de una plaza de despliegue (§5).

## 2. Reloj y luz simplificados

### 2.1 Qué hay que conservar y qué sobra

| Se conserva (esencia) | Sobra (lo que lía) |
|---|---|
| Alba, día, ocaso y noche; tres luces | Horas y minutos: «Día 2 · 17:40» |
| La luz de la batalla la decide el momento en que empieza | Tres duraciones de marcha (90, 120 y 150 minutos) que hay que sumar |
| Elegir a qué luz se llega | Batallas que gastan «UT × 3 minutos»: imposible de prever |
| Plazo que impide descansar sin límite | Franjas de longitud irregular (alba de 06:00 a 07:30) |
| Descansos de pago: alto y acampar | Dos formas de contar el día (calendario y de alba a alba) |
| Marchar de noche y acampar al raso son peligrosos | «Más de 24 horas sin acampar», «10 % por hora de retraso empezada» |
| Jugar rápido se premia | |

### 2.2 Alternativas

| | A. Reloj continuo, presentación sin números | B. Pocas casillas por día (8 o 12), cada acción gasta 1 | C. Tramos: 40 por día, las UT gastan tramos | D. Antorchas como recurso |
|---|---|---|---|---|
| Idea | El motor sigue en minutos; la interfaz solo enseña un sol sobre un arco | Alba 1 · día 3 o 5 · ocaso 1 · noche 3 o 5. Marcha, batalla y alto gastan 1 | Cuatro franjas iguales de 10 tramos. Las marchas gastan 2, 3 o 4; la batalla, 1 por cada 10 UT | No hay reloj; de noche solo se anda con antorchas |
| El jugador puede prever la luz de llegada | No: depende de minutos ocultos | Sí, contando | Sí, contando | Sí, la elige |
| Las UT de la batalla mueven el reloj | Sí, pero no se ve | Casi no: 1 fijo, 2 si es larga | Sí, y se ve llenarse el tramo | No |
| Ritmo | El calibrado | Un acto por día (12) o medio (8) | Un acto por día: equivale al calibrado (§2.3) | Sin días: se pierde el plazo |
| Riesgo | No arregla la queja | Jugar rápido casi no cuenta | 40 tramos son muchos para dibujarlos todos: la cabecera enseña las 4 franjas y solo los 10 tramos de la franja actual | Rompe [[DEC-055]] y [[DEC-059]] |

**Decisión de Miki (2026-11-20): alternativa C.** Mantiene la idea original de que el día se divide en fragmentos y de que las UT de combate hacen avanzar el reloj, sin minutos. La unidad se llama **tramo**. La primera redacción de este documento recomendaba la alternativa B con 12 casillas («campanadas»); queda descartada.

### 2.3 El reloj por tramos

> Retirado por DEC-137: el plazo (punto 4), el recargo del plazo (punto 5) y la vigilia (punto 6). Se conserva como historial.

**En una frase:** el día tiene cuatro franjas —alba, día, ocaso y noche— de diez tramos cada una; marchar, descansar y combatir gastan tramos.

```mermaid
flowchart LR
  A[Alba · 10 tramos<br/>crepúsculo] --> D[Día · 10 tramos<br/>luz de día] --> O[Ocaso · 10 tramos<br/>crepúsculo] --> N[Noche · 10 tramos<br/>noche]
  N --> A
```

Un tramo equivale a 36 minutos del reloj v1 (1 440 minutos entre 40). Todos los valores de esta tabla son números de `senda.json` y valores de partida:

| Acción | Tramos | En v1 | Cómo sale |
|---|---|---|---|
| Marchar por un camino (tres duraciones, visibles en el mapa) | 2, 3 o 4 | 90, 120 o 150 minutos | 2,5 · 3,3 · 4,2 tramos, redondeados |
| Librar una batalla | 1 por cada `reloj.utPorTramo` UT completas (10), mínimo 1 | UT × 3 minutos | 10 UT × 3 minutos = 30 minutos, casi un tramo |
| Hacer un alto | 3 | 2 horas | 3,3 tramos |
| Entrenar en un campamento | 3 | 2 horas | Igual que el alto |
| Acampar hasta el alba o hasta el ocaso | Los que falten | Igual | — |
| Opciones de encuentro que hoy cuestan 30 / 60 / 90 o 120 minutos | 1 / 2 / 3 | — | Minutos entre 36, redondeados |

Cuánto cuesta una batalla, con las duraciones medidas en §1.4 (7 809 batallas; percentil 10, mediana y percentil 90 de 12, 23 y 42 UT) y con el objetivo v2 de §8 (mediana de 35 a 50 UT; percentil 90 de 80 como máximo):

| `reloj.utPorTramo` | Hoy: p10 / mediana / p90 | Objetivo v2: mediana / p90 | Tramos de batalla por acto (4,2 batallas, objetivo v2) | Valoración |
|---|---|---|---|---|
| 8 | 1 / 2 / 5 tramos | 4–6 / 10 | 17–25 | Las batallas se comen el día: casi no queda para marchar |
| **10** | **1 / 2 / 4** | **3–5 / 8** | **13–21** | **Valor de partida.** Con 5 marchas (15 tramos) y un alto (3), un acto ocupa de 31 a 39 tramos: un día |
| 12 | 1 / 1 / 3 | 2–4 / 6 | 8–17 | Jugar rápido se nota menos |
| 15 | 1 / 1 / 2 | 2–3 / 5 | 8–13 | El combate casi no mueve el reloj |

Con 10 UT por tramo, la batalla mediana de hoy cuesta 2 tramos (72 minutos de v1, frente a los 69 medidos): el ritmo calibrado se conserva. Se calibra con el indicador 14 (tramos por batalla) y el 30 (días que dura una senda ganada).

Reglas:

1. **Reloj.** `RunState.reloj` cuenta los tramos transcurridos desde el alba del día 1 (vale 0 al empezar). Día = `floor(reloj / 40) + 1`; franja = `floor((reloj mod 40) / 10)` en el orden alba, día, ocaso, noche.
2. **Luz.** La luz de una batalla es la de la franja del tramo en que empieza: alba y ocaso dan crepúsculo. No cambia durante la batalla ([[DEC-059]] se mantiene).
3. **Batalla.** Gasta `max(1, floor(UT / utPorTramo))` tramos, con los ajustes de las reliquias de tiempo (§2.4). En una parada con varios asaltos se suman las UT de todos y se gasta una sola vez. Dentro de la batalla, un medidor enseña las UT acumuladas del tramo en curso («7 de 10 UT») y los tramos ya gastados: es la forma visible de «cada UT cuenta». El premio de rapidez en provisiones se mantiene.
4. **Plazo.** Es un tramo concreto de la senda. Valor de partida: el 130, el final del alba del día 4 (equivale al mediodía del día 4 vigente). Se enseña con una bandera y como «quedan N tramos». Se calibra entre 120, 130 y 140.
5. **Recargo del plazo.** Pasado el plazo, cada batalla trae **una unidad rival de refuerzo por cada 6 tramos de retraso empezados, hasta 3**. Sustituye al «10 % de presupuesto por hora», que a veces no añadía nada.
6. **Vigilia.** Más de 40 tramos seguidos sin acampar (un día entero) ponen a la compañía en vigilia (Agotamiento). Se enseña como una vela que se consume.
7. **Acampar corto.** Acampar menos de 10 tramos (menos de una franja) cuenta como un alto (antes: menos de 6 horas).
8. **Peligros de la noche.** Una marcha que empieza en un tramo de noche tiene un 40 % de mal encuentro; acampar al raso, un 50 %. Sin cambios sobre los valores vigentes ([[DEC-063]], [[DEC-061]]).
9. **Día perfecto.** Se sigue contando de alba a alba. Como el día empieza en el primer tramo del alba, la cabecera y el día perfecto usan ya el mismo día: desaparece la doble cuenta.
10. **Inicio.** La senda empieza en el primer tramo del alba del día 1.

### 2.4 Qué pasa con cada pieza del reloj v1

> Retirado por DEC-137: las filas de plazo, recargo, vigilia y la ascensión 1 antigua. Se conserva como historial.

| Pieza v1 | En v2 |
|---|---|
| `reloj.minutosPorUT` (3) y su barrido 1/2/3/5 | Desaparece. Lo sustituye `reloj.utPorTramo` (valor de partida 10; barrido 8, 10, 12 y 15) |
| Clepsidra (cada UT vale la mitad de minutos) | El primer tramo de cada batalla es gratis (una batalla corta no gasta ninguno) |
| Reloj del coloso (pacto: +1 de ataque y +1 de defensa; cada UT vale el doble) | Misma ventaja; en batalla cada tramo se gasta con 5 UT menos |
| Arena espesa (maldición: cada UT vale un 50 % más) | Cada batalla gasta 1 tramo más |
| Reloj de sol (marchas 30 minutos más cortas) | Cada marcha cuesta 1 tramo menos (mínimo 1) |
| Reloj maldito (marchas 30 minutos más largas) | Cada marcha cuesta 1 tramo más |
| Tambor de marcha forzada (pacto: marchas a la mitad; −5 % de PV por marcha) | Las marchas cuestan la mitad de tramos (redondeando hacia arriba); misma contrapartida |
| Plazo 5040 minutos | Tramo 130 |
| Recargo: 10 % por hora, tope 50 % | 1 unidad de refuerzo cada 6 tramos de retraso, tope 3 |
| Vigilia: 24 horas | 40 tramos |
| Marchas 90/120/150 | 2, 3 y 4 tramos |
| Alto 120 minutos | 3 tramos |
| Puntos: 15 por hora de margen, tope 24 horas | 9 por tramo de margen, tope 40 |
| Ascensión 1: el plazo se adelanta 6 horas | El plazo se adelanta 10 tramos |
| Franjas con minuto de inicio | `reloj.tramosPorFranja` (10) y el orden fijo alba, día, ocaso, noche |

Migración:

- **Datos.** `senda.json` sube a la versión 2. Cambia el bloque `reloj`; los efectos `reloj` de encuentros y los efectos `marcha` y `minutosPorUT` de reliquias pasan a tramos.
- **Motor.** `RunState.reloj` pasa a contar tramos desde el inicio. `battleMinutes` se sustituye por `battleStretches` («tramos de la batalla»). `clock.ts` se simplifica: franja = posición dentro del día.
- **Sendas guardadas.** Una senda guardada con el formato v1 no se convierte ni se archiva: se borra y se avisa con una frase (decisión de Miki del 2026-11-20). El modo es local y está en pruebas.
- **Tests.** Los casos que fijan horas (TC de `clock`, `days`, `rest`, `path`) se reescriben en tramos; los nombres de franja y luz no cambian.

Información que necesita ver el jugador (para el diseño de la interfaz):

| Dónde | Qué |
|---|---|
| Cabecera | Día, las 4 franjas con la actual destacada, los 10 tramos de la franja actual (gastados, actual y por gastar), bandera del plazo y «quedan N tramos», vela de la vigilia y sello del modo de muerte permanente |
| Mapa | En cada camino, sus tramos (2, 3 o 4). En cada parada alcanzable, el icono de la luz con la que se llegaría. Aviso de marcha nocturna con su porcentaje |
| Descansos | Para cada opción: tramos que gasta, franja en la que termina, cura, coste y riesgo |
| Batalla | Luz de la batalla y medidor del tramo: UT acumuladas del tramo en curso y tramos gastados |
| Tras la batalla | UT de la batalla, tramos gastados y franja resultante |

### 2.5 La luz, para que pese

La ventaja de luz medida es de 1,3 puntos. Con el reloj por tramos el jugador ya puede apuntar a una luz; hace falta que merezca la pena.

**Consecuencia de las cuatro franjas iguales: el crepúsculo pasa a ocupar medio día.** En v1 el alba y el ocaso sumaban 3,5 horas (el 15 % del día); ahora suman 20 de 40 tramos. El día y la noche bajan del 44 y el 42 % al 25 % cada uno. Efectos y ajustes:

| Qué cambia | Efecto si no se toca | Ajuste (valor de partida) | Indicador |
|---|---|---|---|
| Unidades diurnas y nocturnas | Tienen su luz solo un cuarto del día y la contraria otro cuarto; la mitad del tiempo no ganan ni pierden | Se acepta: el crepúsculo es el terreno neutral. Su ventaja sube a +2 en su luz y −1 en la contraria (hoy +1 y −1), sin efecto en el crepúsculo | Ventaja de luz (día frente a noche) de 8 a 15 puntos en élites y jefes |
| Unidades crepusculares | Pasarían a tener su luz el 50 % del tiempo sin contrapartida | +1 en el crepúsculo y −1 de día y de noche (hoy no tienen penalización) | Ventaja de luz de las compañías crepusculares de 4 a 8 puntos; diferencia entre compañías iniciales de 12 puntos como máximo |
| Plantillas de encuentro por luz | Las que solo salen de día o solo de noche tienen un cuarto del reloj cada una | Toda luz debe tener al menos 4 plantillas válidas por acto (lo valida `parseSendaConfig`); varias plantillas de día o de noche admiten también el crepúsculo (§4.4) | Ninguna plantilla por encima del 30 % ni por debajo del 3 % de las batallas de su acto |
| Arquetipos por luz | «Solo de noche y en el crepúsculo» serían tres cuartos del día | El acechador sale de noche; en el crepúsculo, solo dentro de la plantilla Cacería | — |
| Botín nocturno y peligros de la noche | La noche dura menos: menos exposición y menos premio | El botín nocturno (+25 % de provisiones) y «de noche se ve peor» siguen siendo solo de la luz noche; los riesgos de marcha y de acampar no cambian | Batallas por luz: crepúsculo 35–55 %, día 25–45 %, noche 10–25 % |

| Cambio | Detalle | Indicador |
|---|---|---|
| Afinidad más marcada | Diurna y nocturna: +2 en su luz y −1 en la contraria. Crepuscular: +1 en el crepúsculo y −1 fuera | Ventaja de luz 8–15 puntos en élites y jefes |
| Rivales propios de cada luz | Las plantillas de encuentro tienen luz (§4.4): de noche salen acechadores y sombras; de día, formaciones con tiradores. Sustituye al «peso doble» | Diferencia de composición visible antes de entrar |
| Apoyos de luz rivales | Dos apoyos del catálogo de rivales solo actúan con una luz (§4.3) | — |
| Botín nocturno | Una batalla ganada de noche da un 25 % más de provisiones | Batallas de noche 10–25 % |
| Medir donde duele | El duelo de luz (día frente a noche) se mide en élites y jefes, no en la primera batalla de cada acto, que tiene efecto techo | — |

## 3. Progresión y experiencia

### 3.1 Renombrado

«Galón» pasa a llamarse **Experiencia** en el glosario, los datos (`galones` → `experiencia`), el código, la interfaz y los documentos. «Galón» queda como sinónimo. El botín «Galón» pasa a llamarse «Experiencia»; el efecto `sinGalones` (Desánimo) pasa a `sinExperiencia`.

### 3.2 Quién gana experiencia: participar

**Una unidad participa en una batalla si estaba desplegada y, en algún asalto, ha atacado (contraataque incluido), ha lanzado un hechizo, o ha sido objetivo de un ataque o de un hechizo rival.**

| Definición considerada | Ventaja | Problema | Decisión |
|---|---|---|---|
| Estar desplegada (v1) | Simple | El 15 % de las desplegadas no hace nada y cobra | Descartada: es lo que señaló Miki |
| Haber actuado o haber sido atacada | Se lee en los eventos de dominio; premia también a quien aguanta golpes | Un portador de apoyo que solo da su aura no cuenta | **Elegida** |
| Haber sobrevivido | Simple | Castiga a la unidad que se sacrifica y empuja a esconder a las débiles | Descartada |
| Repartir según el daño hecho | Preciso | Deja sin experiencia a sanadores y unidades de aguante | Descartada |

- Las unidades que caen y participaron ganan experiencia: caer luchando no se castiga dos veces.
- **Ampliación para apoyos:** una unidad cuyo apoyo ha cubierto a una aliada en un golpe también participa. No está en los eventos de dominio; se calcula en `packages/senda` reconstruyendo las posiciones (el núcleo exporta `aurasAt`). No toca `rules-core`. Si resulta caro, queda para una segunda entrega.
- Moverse o esperar no cuenta.
- El botín «Experiencia» solo puede darse a una unidad que participó en esa batalla.
- La reserva no gana experiencia por la batalla. Fuera de una batalla la experiencia **solo se compra con provisiones**: entrenando en un campamento o en un encuentro de entrenamiento con coste. Ningún encuentro la regala (decisión de Miki del 2026-11-20: solo participantes, salvo entrenamiento de pago; [[ESP-012]] §4.4, regla 5).
- Tras la batalla se enseña quién participó y, a quien no, por qué («no llegó a combatir»).

### 3.3 Fuentes y curva (valores de partida)

| Fuente | Experiencia | v1 (galones) |
|---|---|---|
| Batalla ganada, a cada unidad que participa | 10 | 2 |
| Unidad más valiosa | +5 | +1 |
| Élite ganada, a cada participante | +5 | +1 |
| Jefe vencido, a cada participante | +10 | +1 |
| Botín «Experiencia», a una participante | +10 | +1 |
| Entrenar en un campamento (3 tramos, 8 provisiones) | +10 | +2 por 4 provisiones |
| Encuentro de entrenamiento, de pago: «Entrenamiento al alba» (8 provisiones y un 20 % menos de PV en la siguiente batalla) | +10 | +2 gratis |
| Encuentro de entrenamiento, de pago: «El veterano sin compañía», escuchar sus historias (4 provisiones) | +5 | +1 gratis |

| Rango | Experiencia acumulada | Batalla en que llega una unidad titular (sin invertir) | v1 (galones) |
|---|---|---|---|
| 2 | 40 | 3 (4 si nunca es la más valiosa) | 1 |
| 3 | 100 | 7–9 | 3 |
| 4 | 170 | 11 o no llega; con entrenamiento o botín, antes | 6 |
| 5 (héroe) | 260 | Solo con inversión dedicada | 10 |

Medido con 300 sendas por jugador automático y compañía, cambiando solo estos valores (rivales vigentes):

| Indicador | v1 medido | Curva propuesta, medido | Objetivo v2 |
|---|---|---|---|
| Batalla del primer ascenso (mediana) | 1 | 3 | 3–4 |
| Ascensos en el primer acto | 10,0 | 2,9 | 2–4 |
| Ascensos por senda ganada | 10,1–13,4 | 7,0–8,3 | 6–9 |
| Rango medio final (sendas ganadas, «cauto») | 4,3 | 3,3–3,5 | 2,8–3,5 |

Con umbrales 30, 80, 150 y 240 el primer ascenso llega en la batalla 2: se descarta.

Qué significa para el jugador: cada unidad titular asciende unas dos veces por senda; el héroe deja de ser automático y pasa a ser una decisión de construcción (entrenar, botín y ser la más valiosa).

Reliquia «Cuerno de guerra»: la unidad más valiosa gana +10 en lugar de +5.

## 4. Desafío: rivales, armas, apoyos y encuentros

### 4.1 Principios

1. **Más cuerpos antes que más daño.** El combate ya es letal (1,57 golpes por baja). Los rivales nuevos aportan número y aguante; el daño alto va siempre con aviso (ataque preparado).
2. **Cada rival castiga algo.** Cada arma, apoyo y arquetipo existe para castigar una costumbre del jugador.
3. **La desigualdad se ve antes de entrar.** La pantalla previa enseña la plantilla, el número de unidades, los asaltos y la luz.
4. **El presupuesto rival no depende de la fuerza del jugador** ([[ESP-008]] §5.3): comprar una plaza no trae más rivales.
5. **Sin tocar `rules-core`.** Todo entra por el catálogo derivado de la batalla ([[DEC-057]]), por los atributos y PV iniciales, por la posición inicial de las unidades rivales y por batallas encadenadas. Lo que no cabe se marca.

Lo que permite el núcleo hoy, comprobado en el código:

| Palanca | Dónde | Uso |
|---|---|---|
| Unidades, armas, hechizos, apoyos y estados nuevos | Esquema del catálogo (`packages/content/src/schema.ts`) | Catálogo de rivales |
| Arma con área, con estado al impactar, con preparación, con funciones de impacto y de daño propias | `WeaponSchema` | Armas rivales |
| Hechizo de daño, de daño en porcentaje de vitalidad, de curación, de estado (al objetivo o al lanzador) y de muerte, con área y probabilidad de fallo | `SpellSchema` | Hechizos rivales |
| Apoyo con suma o multiplicador a un atributo y forma de aura libre; solo actúa en combate y sobre aliados | `SupportSchema`, `aurasAt` | Apoyos rivales |
| Estado con modificadores (también a movimiento e iniciativa) y efecto periódico | `StateDefSchema` | Estados de las armas rivales |
| Atributos y PV iniciales por unidad | `ArmyUnitInput.attrs`, `applyInitialPv` | Arquetipos, modificadores |
| Posición inicial libre de cada unidad (el núcleo no valida la zona de despliegue) | `initMatch` | Emboscadas y pinzas |
| Un perfil de IA por bando | `playBattle`, `LocalConnection` | Carácter de cada plantilla |

Lo que **no** permite sin cambiar `rules-core`, y la alternativa:

| Idea | Por qué no cabe | Alternativa sin tocar el núcleo |
|---|---|---|
| Refuerzos que entran a mitad de batalla | No hay evento de despliegue tardío | Asaltos: batallas encadenadas en la misma parada (§4.5) |
| Jefe que cambia de fase al bajar de vida | No hay disparadores por PV | Segundo asalto con otra variante del jefe |
| Auras que debilitan al enemigo | Los apoyos solo cubren aliados | Armas y hechizos que aplican estados |
| Auras de movimiento o de iniciativa | Los apoyos solo actúan en combate | Estados aplicados por arma o hechizo |
| Casillas con ventaja en combate | El terreno solo tiene coste de movimiento | Atributos iniciales («atrincherados») y posición inicial |
| Robo de vida, invocaciones, escudos que absorben | No hay efecto | Fuera de v2 |

Lo que exige tocar `packages/ai` (no `rules-core`) y se deja como opcional: un evaluador para que la IA use hechizos sobre sí misma y otro para avanzar en grupo. [[DEC-045]] pide que ningún evaluador premie esperar; el segundo debe respetarlo.

### 4.2 Arquetipos de rival

Un **arquetipo de rival** es una unidad del catálogo de rivales de la senda: solo la usan los rivales. Su coste lo calcula la fórmula de point-buy ([[DEC-038]]); los atributos son valores de partida dentro de los límites de balance (máximo 6 por atributo y 20 en total).

| Arquetipo | Papel | Atributos de partida (ATQ/DEF/FUE/RES/INI/VIT/AM/MOV) | Armas y apoyo | Castiga | Coste | Aparece |
|---|---|---|---|---|---|---|
| Morralla | Número | 1/1/1/1/1/1/1/3 | Garrote | Compañías de pocas unidades; no tener áreas | Muy bajo | Siempre |
| Hondero | Número a distancia | 2/1/1/1/1/1/1/3 | Honda, daga | Avanzar despacio | Muy bajo | Siempre |
| Bruto | Aguante y golpe con aviso | 1/1/3/3/1/4/1/2 | Martillo de guerra, garrote | Poco daño; quedarse quieto ante un golpe preparado | Medio | Actos 1–3 |
| Escudero | Muro | 1/4/1/2/1/3/1/2 | Alabarda; apoyo Falange | Atacar de frente; ignorar los apoyos | Medio | Actos 1–3 |
| Tirador | Daño a distancia | 3/1/2/1/2/1/1/3 | Arco largo, daga | Unidades frágiles atrás; acercarse sin cobertura | Medio | Actos 1–3; más de día |
| Hostigador | Control | 2/1/1/1/3/2/1/5 | Látigo, red y tridente | Golpear y huir; arqueros sueltos | Medio | Actos 1–3 |
| Portaestandarte | Apoyo | 1/2/1/2/1/2/1/3 | Garrote; un apoyo ofensivo o defensivo del catálogo de rivales | No priorizar objetivos | Bajo | Actos 1–3 |
| Chamán | Curación y debilitar | 1/1/1/2/1/2/4/3 | Cura mayor, Marchitar | No rematar; depender de una sola unidad fuerte | Medio | Actos 2–3 |
| Hechicero | Daño en área | 1/1/1/1/1/1/5/3 | Rayo encadenado, Lluvia de fuego | Formaciones apretadas alrededor de un aura | Alto | Actos 2–3; más de noche |
| Artillero | Daño en área con aviso | 2/1/1/2/1/2/3/1 | Bombarda, ballesta pesada | Agruparse; no presionar | Alto | Actos 2–3 |
| Acechador | Asesino nocturno | 3/1/3/1/4/1/1/5 | Daga de verdugo, colmillo ponzoñoso | Dejar unidades malheridas o sanadores sin cubrir | Medio | De noche; en el crepúsculo, solo en la plantilla Cacería |
| Verdugo | Élite de choque | 3/2/4/2/2/3/1/3 | Mangual aturdidor, espadón | El héroe solitario; las líneas juntas | Alto | Élites y jefes |
| Campeón | Mini jefe | 3/3/3/2/2/4/1/2 | Espadón, maza rompescudos; apoyo Égida | Dispersarse lejos del objetivo principal | Muy alto | Jefes; acto 3 |

- Las 8 unidades del catálogo base siguen saliendo como rivales: los arquetipos se añaden a la cantera.
- Los arquetipos tienen afinidad de luz en la tabla de afinidades: tirador y escudero diurnos; acechador y hechicero nocturnos; chamán crepuscular; el resto neutros.
- El rango sigue subiendo atributos con los pesos de su clase de unidad: cada arquetipo se asigna a una de las clases existentes.

### 4.3 Catálogo de armas, hechizos y apoyos de los rivales

Fuerza, alcance y duración son valores de partida. Los estados nuevos son entradas `state.senda_*` del catálogo derivado. Todas se calibran con duelos del simulador antes de la prueba de Miki.

**Armas cuerpo a cuerpo**

| Arma | Papel | Efecto | Castiga | Quién la lleva |
|---|---|---|---|---|
| Garrote | Relleno | Fuerza 2, daño simple | — | Morralla, bruto, portaestandarte |
| Maza rompescudos | Abrir defensas | Fuerza 3; al impactar, «Escudo roto»: −2 de defensa durante 30 UT | Lanceros y Muro de escudos | Campeón; variante del soldado rival |
| Martillo de guerra | Golpe con aviso | Fuerza 5, daño alto, 10 UT de preparación | Quedarse quieto; no leer la línea de tiempo | Bruto |
| Hoz mellada | Desgaste | Fuerza 2; «Sangrado»: 5 % de la vitalidad cada 10 UT durante 40 UT | Batallas largas; unidades de mucha vitalidad | Morralla de élite |
| Alabarda | Zona | Fuerza 3, alcance 1–2 en cruz | Cuerpo a cuerpo que entra de frente | Escudero |
| Pica larga | Zona lejana | Fuerza 3, alcance 2–3 en cruz; no golpea adyacente | Arqueros a distancia mínima | Variante del lancero rival |
| Látigo | Fijar | Fuerza 1, alcance 1–2; «Trabado»: −2 de movimiento durante 20 UT | Golpear y huir | Hostigador |
| Red y tridente | Inmovilizar | Fuerza 2; «Enredado»: −3 de movimiento y −1 de iniciativa durante 20 UT | Unidades rápidas; asesinos | Hostigador |
| Espadón | Barrido | Fuerza 4; área en cruz de 1 casilla alrededor del objetivo (con fuego amigo) | Formaciones juntas | Verdugo, campeón |
| Daga de verdugo | Remate | Fuerza 1; crítico desde 0,6 con daño × 3 | Dejar unidades malheridas en el frente | Acechador |
| Colmillo ponzoñoso | Veneno fuerte | Fuerza 2; «Veneno fuerte»: 15 % de la vitalidad cada 10 UT durante 30 UT | No llevar curación | Acechador |
| Mangual aturdidor | Frenar | Fuerza 3; «Aturdido»: −2 de iniciativa durante 20 UT (sus acciones cuestan más UT) | El héroe que lo hace todo | Verdugo |
| Escudo con púas | Contraataque | Solo como contraataque: fuerza 2 | Unidades que golpean dos veces | Escudero de élite |
| Hacha de carnicero | Daño bruto | Fuerza 4, daño alto, 6 UT de preparación | Poca resistencia | Bruto de rango alto |

**Armas a distancia**

| Arma | Papel | Efecto | Castiga | Quién la lleva |
|---|---|---|---|---|
| Honda | Relleno | Fuerza 0, alcance 2–3 | — | Hondero |
| Arco largo | Superar en alcance | Fuerza 1, alcance 3–4 | Arqueros propios; acercarse despacio | Tirador |
| Ballesta pesada | Disparo con aviso | Fuerza 4, alcance 2–4, 8 UT de preparación | Quedarse en la línea de tiro | Artillero, tirador de élite |
| Jabalina | Media distancia | Fuerza 2, alcance 1–3 en cruz, pierde impacto con la distancia | Mantener la distancia justa | Variante del soldado rival |
| Flechas incendiarias | Desgaste | Arco; «En llamas»: 8 % de la vitalidad cada 5 UT durante 15 UT | No curar a tiempo | Tirador (acto 3) |
| Cerbatana | Frenar | Fuerza 0, alcance 2–3; «Somnolencia»: −3 de iniciativa durante 15 UT | La unidad más rápida | Hostigador de élite |
| Bombarda | Área con aviso | Variante del cañón: fuerza 5, área, 18 UT de preparación | Agruparse; no presionar a la artillería | Artillero |
| Arco de sombras | Tiro nocturno | Arco al que no afecta «de noche se ve peor» (excepción en `packages/senda`) | Confiar en la noche para acercarse | Tirador en plantillas de noche |

**Hechizos**

| Hechizo | Papel | Efecto | Castiga | Quién lo lleva |
|---|---|---|---|---|
| Rayo encadenado | Daño en área | Daño mágico con área en cruz de 1; 150 PM | Formaciones juntas | Hechicero |
| Lluvia de fuego | Área grande | Daño de bola de fuego, área de 1 casilla en rombo; 200 PM, 15 UT de lanzamiento | Agruparse alrededor de un apoyo | Hechicero (acto 3), jefes |
| Plomo en las botas | Frenar | «Lastre»: −2 de movimiento y −1 de iniciativa durante 30 UT; alcance 2–3 | Unidades rápidas | Chamán, hechicero |
| Marchitar | Debilitar | «Marchito»: −2 de fuerza y −1 de ataque durante 30 UT | Depender de una unidad | Chamán |
| Ceguera | Anular tiradores | Área en cruz de 1: −2 de ataque durante 20 UT | Arqueros y magos juntos | Chamán de élite |
| Cura mayor | Sostener | Cura con coeficiente 2, alcance 1–2 | No matar primero al sanador | Chamán |
| Cura en corro | Sostener a varios | Cura con coeficiente 1, área en cruz de 1 | Repartir el daño entre muchos | Chamán de élite |
| Drenar magia | Antimagia | Daño mágico fuerte (se defiende con AM): castiga a quien tiene poca | Compañías sin AM | Hechicero |
| Sentencia | Amenaza avisada | Efecto de muerte con un 70 % de fallo, 300 PM (un solo uso por portador), 20 UT de lanzamiento, alcance 2–3. Cuenta como una baja corriente (§6.3): con muerte permanente, mata | Dejar actuar al lanzador durante sus 20 UT | Hechicero de élite (La Hechicera y la plantilla Aquelarre en el acto 3), chamán de élite (La Guardiana en el acto 3), jefes de acto y jefe final. Reglas de aparición debajo |
| Coraza arcana | Aguante | Estado sobre el lanzador: +3 de defensa y +2 de resistencia durante 20 UT | El daño repartido | Jefes. Opcional: necesita un evaluador en `packages/ai` |

**Apoyos**

Un apoyo solo cubre a los aliados dentro de su aura, nunca a su portador, y solo actúa en combate. Matar o desplazar al portador lo anula: cada apoyo es un objetivo.

| Apoyo | Orden | Efecto | Aura | Castiga | Quién lo lleva |
|---|---|---|---|---|---|
| Tambor de guerra | Ofensivo | +1 de ataque y +1 de fuerza | Rombo de radio 2 | Dejar vivir al portaestandarte | Portaestandarte |
| Estandarte de sangre | Ofensivo | +3 de fuerza | Cruz de 1 | Poca resistencia | Portaestandarte de élite |
| Furia de la manada | Ofensivo | Fuerza × 1,5 | Cruz de 1 | Dejar agruparse a la morralla | Portaestandarte en hordas |
| Ojo del halcón | Ofensivo | +3 de ataque | Rombo de radio 1–3 sin las adyacentes | No llegar a la línea de tiro | Portaestandarte tras los tiradores |
| Foco arcano | Ofensivo | +2 de AM | Cruz de 1 | Poca AM propia | Portaestandarte con hechiceros |
| Coro fúnebre | Ofensivo | +1 de fuerza y +1 de AM | Rombo de radio 2 | Batallas largas | Chamán de élite |
| Falange | Defensivo | +3 de defensa | Cruz de 1 | Atacar de frente | Escudero |
| Piel de piedra | Defensivo | +2 de resistencia | Rombo de radio 2 | Daño físico de poca fuerza | Portaestandarte |
| Custodia arcana | Defensivo | +3 de AM (la defensa contra la magia) | Rombo de radio 2 | Compañías de magos (El Círculo) | Portaestandarte de La Hechicera |
| Muro viviente | Defensivo | +1 de defensa y +1 de resistencia | Cuadrado de 1 (8 casillas) | El daño repartido | Bruto de élite |
| Égida | Defensivo | +2 de defensa y +2 de resistencia | Rombo de radio 3 | Ignorar al campeón | Campeón, jefes |
| Guardia del alba / Manto nocturno | Defensivo / ofensivo | De día, +2 de defensa; el resto, nada / De noche, +2 de ataque y +1 de fuerza; el resto, nada | Rombo de radio 2 | Llegar con la luz del rival | Portaestandarte en plantillas con luz |

**Reglas de «Sentencia»** (decisión de Miki del 2026-11-20: no es exclusiva del jefe final). Valores de partida en datos (`rivales.sentencia`):

| Regla | Valor de partida |
|---|---|
| Portadores por batalla | 1 como máximo; 2 en el jefe final (suma de todos los asaltos) |
| Dónde puede salir | Élites y jefes desde el acto 2; batallas normales solo en el acto 3 y solo en la plantilla Aquelarre |
| Frecuencia | 25 % de las élites y jefes de acto que la admiten; 15 % de los Aquelarres del acto 3; siempre en el jefe final |
| Aviso | La pantalla previa a la batalla nombra a la unidad que la lleva («lleva Sentencia: puede matar de un golpe; tarda 20 UT en lanzarla»), y en combate se ve como un ataque preparado en la línea de tiempo |
| Indicador (§8, vigilado sin número propio) | Batallas con algún portador: 15 % como máximo. Muertes por Sentencia: 10 % de las muertes como máximo. Batallas perdidas en las que Sentencia causó la primera baja: 5 % de las derrotas como máximo |

Si el indicador se pasa, se baja primero la frecuencia y después se sube el fallo; si no rinde (menos del 1 % de las muertes), se retira de las batallas normales.

Total: 14 armas cuerpo a cuerpo, 8 a distancia, 10 hechizos, 13 apoyos y 13 arquetipos. Las piezas que funcionen pasan a ser enseñanzas de rival para la compañía (§4.9).

### 4.4 Plantillas de encuentro

Una **plantilla de encuentro** sustituye al sorteo libre por presupuesto. Define un núcleo obligatorio, una cantera para rellenar hasta el presupuesto, un perfil de IA, un despliegue rival, los asaltos y las luces en las que puede salir. Vive en datos. El sorteo de plantilla usa una subsemilla por parada ([[DEC-058]]).

| Plantilla | Núcleo y relleno | Ventaja rival | Perfil de IA | Luz | Actos |
|---|---|---|---|---|---|
| Patrulla | 1 escudero, 1 tirador; relleno de morralla | Ligera superioridad numérica | Equilibrada | Cualquiera | 1–2 |
| Horda | 1 portaestandarte (Furia de la manada); relleno solo de morralla y honderos | Número: de 2 a 1 | Agresiva | Cualquiera | 1–3 |
| Línea de tiro | 2 escuderos, 2 tiradores (Ojo del halcón); relleno de honderos | Alcance; mapa largo (colinas) | Cazadora | Día, crepúsculo | 1–3 |
| Muro y martillo | 2 escuderos (Falange), 1 bruto, 1 chamán | Aguante y curación | Prudente | Día, crepúsculo | 2–3 |
| Cacería | 2 acechadores, 1 hostigador; relleno de acechadores | Despliegue en los flancos, cerca de la compañía; iniciativa | Cazadora | Noche, crepúsculo | 1–3 |
| Batería | 1 artillero, 2 escuderos; relleno de morralla | Área con aviso: hay que llegar antes del disparo | Equilibrada | Día, crepúsculo | 2–3 |
| Aquelarre | 2 hechiceros, 1 portaestandarte (Foco arcano), 1 bruto | Daño en área | Hechicera | Noche, crepúsculo | 2–3 |
| Pinza | Dos grupos; relleno libre | Despliegue rival en dos bordes | Agresiva | Cualquiera | 1–3 |
| Atrincherados | Escuderos y tiradores con +2 de defensa y −1 de movimiento | Posición: no vienen, hay que ir | Prudente | Día | 2–3 |
| Retaguardia | Asalto 1: patrulla. Asalto 2: horda de refuerzo | Oleadas | Equilibrada | Cualquiera | 2–3 |
| Columna | Tres asaltos pequeños seguidos (un tercio del presupuesto cada uno; es la única plantilla con tres asaltos) | Desgaste: los PV se arrastran | Agresiva | Cualquiera | 3 |

Con las cuatro franjas iguales (§2.5), toda luz debe tener al menos 4 plantillas válidas en cada acto ([[ESP-012]] §4.1 lo valida al cargar los datos); por eso Línea de tiro, Batería y Aquelarre admiten también el crepúsculo y **Pinza sale desde el acto 1**. Recuento por acto (día, crepúsculo y noche): acto 1, 4, 5 y 4; acto 2, 8, 9 y 6; acto 3, 8, 9 y 6. En el acto 1 Pinza es pequeña (el presupuesto y el máximo de 5 unidades del acto la limitan) y su despliegue en dos bordes se anuncia en la pantalla previa.

Élites (el presupuesto de élite vuelve a ser mayor: × 1,2, valor de partida). Las cuatro primeras salen en todos los actos y con cualquier luz; El Sereno, solo de noche; La Alborada, solo de día:

| Élite | Composición | Ventaja | Enseña a |
|---|---|---|---|
| La Furia (agresiva) | 1 verdugo, 2 brutos, portaestandarte con Tambor de guerra, morralla | Choque | Aguantar el primer golpe y matar al tambor |
| La Guardiana (prudente) | 3 escuderos con Falange, 2 chamanes, portaestandarte con Piel de piedra | Aguante | Romper formaciones y cortar la curación |
| La Cazadora (cazadora) | 3 tiradores con arco largo, 2 hostigadores, portaestandarte con Ojo del halcón | Alcance y control | Cerrar distancias protegiendo a los sanadores |
| La Hechicera (hechicera) | 2 hechiceros, portaestandarte con Custodia arcana, 2 brutos | Área y antimagia | Dispersarse y gastarle los PM |
| El Sereno (cazadora), solo de noche | 3 acechadores, tirador con arco de sombras, Manto nocturno | Noche | No llegar de noche con una compañía diurna |
| La Alborada (prudente), solo de día | Escuderos y tiradores con Guardia del alba | Día | Atacarla al ocaso o de noche |

Las élites como plantilla de encuentro (tipo `elite`, un asalto, despliegue en su zona, presupuesto × 1,2, peso 1). La tabla anterior describe su carácter; esta es la que va a datos. El núcleo es lo mínimo que hace reconocible a la élite y cabe en el máximo de 5 unidades del acto 1; el resto de su composición sale de la cantera según el presupuesto:

| Id | Núcleo | Cantera | Actos | Luces |
|---|---|---|---|---|
| `elite_furia` | 1 verdugo (rango máximo del acto), 1 portaestandarte con Tambor de guerra | Bruto, morralla | 1–3 | Todas |
| `elite_guardiana` | 2 escuderos, 1 portaestandarte con Piel de piedra | Escudero, chamán | 1–3 | Todas |
| `elite_cazadora` | 2 tiradores, 1 portaestandarte con Ojo del halcón | Tirador, hostigador | 1–3 | Todas |
| `elite_hechicera` | 2 hechiceros, 1 portaestandarte con Custodia arcana | Bruto | 1–3 | Todas |
| `elite_sereno` | 2 acechadores, 1 tirador con arco de sombras, 1 portaestandarte con Manto nocturno | Acechador | 1–3 | Noche |
| `elite_alborada` | 2 escuderos, 1 tirador, 1 portaestandarte con Guardia del alba | Escudero, tirador | 1–3 | Día |

«Portaestandarte con X» y «tirador con arco de sombras» son entradas propias del catálogo de rivales, una por apoyo o arma (`unit.rival_portaestandarte_<apoyo>`, `unit.rival_tirador_sombras`): mismos atributos y clase que su arquetipo; solo cambia la pieza. En el núcleo, salvo que se diga otro rango, las unidades salen al rango mínimo del acto. El núcleo entra siempre; el límite de unidades por clase solo frena el relleno ([[ESP-012]] §4.4, reglas 9 y 18).

Jefes de acto, siempre en dos asaltos. Cada uno deriva de una de las **cuatro élites de cualquier luz** (su **familia**: `furia`, `guardiana`, `cazadora` o `hechicera`); El Sereno y La Alborada solo salen como élites, así que siempre hay jefe sea cual sea la luz de llegada. Son ocho plantillas de tipo `jefe` (cuatro familias por dos actos), todas válidas con cualquier luz, con el perfil de IA de su élite, presupuesto × 1,3, peso 1 y un rango más de tope (`jefes.rangoExtra`). El segundo asalto arrastra a las supervivientes del primero y no tiene relleno: es **la figura**.

| Id | Acto | Asalto 1 | Asalto 2: la figura |
|---|---|---|---|
| `jefe1_furia` | 1 | «Vanguardia» (65 % del presupuesto). Núcleo: 1 bruto, 1 portaestandarte con Tambor de guerra. Cantera: bruto, morralla | «El Verdugo» (35 %). Núcleo: 1 verdugo al rango máximo |
| `jefe1_guardiana` | 1 | «Vanguardia» (65 %). Núcleo: 2 escuderos, 1 portaestandarte con Piel de piedra. Cantera: escudero, chamán | «La Campeona» (35 %). Núcleo: 1 campeón al rango máximo (lleva Égida) |
| `jefe1_cazadora` | 1 | «Vanguardia» (65 %). Núcleo: 2 tiradores, 1 portaestandarte con Ojo del halcón. Cantera: tirador, hostigador | «El Verdugo» (35 %). Núcleo: 1 verdugo al rango máximo |
| `jefe1_hechicera` | 1 | «Vanguardia» (65 %). Núcleo: 1 hechicero, 1 portaestandarte con Custodia arcana. Cantera: hechicero, bruto | «La Campeona» (35 %). Núcleo: 1 campeón al rango máximo (lleva Égida) |
| `jefe2_furia` | 2 | «Horda» (50 %). Núcleo: 1 portaestandarte con Furia de la manada. Cantera: morralla, hondero | «La figura» (50 %). Núcleo: 1 campeón y 2 brutos de escolta, los tres al rango máximo |
| `jefe2_guardiana` | 2 | «Línea de tiro» (50 %). Núcleo: 2 escuderos, 2 tiradores, 1 portaestandarte con Ojo del halcón. Cantera: hondero | «La figura» (50 %). Núcleo: 1 campeón y 2 escuderos de escolta, al rango máximo |
| `jefe2_cazadora` | 2 | «Línea de tiro» (50 %). El mismo núcleo y cantera que `jefe2_guardiana` | «La figura» (50 %). Núcleo: 1 campeón y 2 tiradores de escolta, al rango máximo |
| `jefe2_hechicera` | 2 | «Horda» (50 %). El mismo núcleo y cantera que `jefe2_furia` | «La figura» (50 %). Núcleo: 1 campeón y 2 hechiceros de escolta, al rango máximo |

- **La figura.** En el acto 1 es el verdugo (La Furia y La Cazadora, las dos ofensivas) o el campeón (La Guardiana y La Hechicera, que no tienen verdugo). En el acto 2 es siempre el campeón, que es quien lleva Égida, con dos escoltas del arquetipo propio de su familia.
- **Otra élite en el acto 2.** Las familias se barajan una vez por senda con su subsemilla propia; el jefe del acto 1 es de la primera y el del acto 2, de la segunda. No hace falta recordar nada: sale de la semilla, no depende de la luz y es lo que ya hace la versión 1 con sus élites ([[ESP-012]] §4.4, regla 18).
- Todos los asaltos de estas tablas despliegan en su zona. Los porcentajes, los pesos y los multiplicadores son valores de partida que calibra el simulador; la composición (núcleo y cantera) no la cambia el calibrado.

El jefe final, una sola plantilla (`jefe_final`, tipo `jefeFinal`, acto 3, cualquier luz, perfil equilibrada, presupuesto × 1,5):

| Asalto | Núcleo | Cantera | Notas |
|---|---|---|---|
| 1. «Vanguardia» (50 %) | 2 escuderos, 2 tiradores, 1 artillero | Escudero, tirador, morralla | — |
| 2. «La Estratega» (50 %) | La Estratega: 1 campeón de rango 5 (el único héroe; lleva Égida); 3 portaestandartes (Tambor de guerra, Piel de piedra y Custodia arcana); la **guardia**: 2 verdugos de rango 3 | Sin relleno | Arrastra a las supervivientes. Lleva «Sentencia» (§4.3) |
| 3. «Última guardia» (35 % añadido), **solo con la ascensión 5** | 1 campeón de rango 3, que también es guardia | Verdugo, bruto | Asalto extra: arrastra a las supervivientes; su presupuesto se suma al de la parada |

La guardia son las unidades marcadas como tales en el núcleo del jefe final (los dos verdugos y el campeón del tercer asalto). La ascensión 5 les sube un rango (de 3 a 4) y activa el tercer asalto.

### 4.5 Asaltos: oleadas y fases sin tocar el núcleo

Un **asalto** es cada una de las batallas encadenadas de una misma parada. Entre asaltos:

- No hay descanso, botín ni curación. Los PV, los PM gastados y las caídas se arrastran.
- Las unidades rivales que sobreviven a un asalto pasan al siguiente con sus PV (PV iniciales por unidad, que la senda ya controla).
- El jugador vuelve a desplegar: puede **relevar** unidades desde la reserva dentro de sus plazas. Las caídas no vuelven hasta que termina la parada (con muerte permanente no vuelven nunca, §4.8). Así la reserva sirve de algo (§5.4).
- Las UT de los asaltos se suman y gastan tramos una sola vez, al terminar la parada (§2.3).
- Experiencia y provisiones se dan una sola vez, al terminar la parada. Participar en cualquier asalto cuenta.
- Perder un asalto es perder la batalla, y perder la batalla termina la senda (§4.7).
- Una parada tiene como mucho 2 asaltos. Hay dos excepciones con 3: la plantilla «Columna» (tres asaltos pequeños que se reparten un solo presupuesto) y el jefe final con la ascensión 5 (su tercer asalto es un **asalto extra**: está en datos, solo se juega con esa ascensión y trae presupuesto añadido; §4.4).
- La pantalla previa enseña cuántos asaltos hay y qué trae cada uno. Los refuerzos no son sorpresa.

Implementación prevista: `pendiente` en fase de batalla lleva el número de asalto; `battleSetup` genera cada asalto con su subsemilla. `rules-core` no cambia.

### 4.6 Presupuesto, número y escalado

Valores de partida, a calibrar con los indicadores de §8. Están pensados para una senda **sin retirada** (§4.7) y con muerte permanente (§4.8): son más bajos que los de la primera redacción (24 + 3 por parada, élite × 1,3, jefe × 1,5).

| Parámetro | v1 vigente | v2, valor de partida |
|---|---|---|
| Presupuesto base y por parada | 20 + 1 | 22 + 2 |
| Escalado por día | — | + 5 % por cada alba pasada desde el día 2 |
| Élite | × 1 | × 1,2 |
| Jefe de acto | × 0,85 | × 1,3, repartido en dos asaltos |
| Jefe final | Núcleo fijo de 57 puntos | Núcleo fijo en dos asaltos; presupuesto × 1,5 |
| Unidades rivales mínimas por acto | 2 | 3 · 3 · 4 |
| Unidades rivales máximas por acto | 6 | 5 · 6 · 7 |
| Rango máximo rival por acto | 2 · 3 · 4 | 2 · 3 · 4 (sin cambios) |
| Candidatos por sorteo | 3 | 1 por plantilla: el núcleo ya da el carácter |
| Batallas con modificador | 20 % | 30 %; se quita «Enemigo exhausto» del sorteo (queda para encuentros) |

- El escalado por día da un segundo motivo para no descansar de más, antes del plazo, y se entiende: «cada día que pasa, la Marca reúne más gente».
- La morralla y el hondero convierten presupuesto en número sin sumar golpes letales: si cuestan 5 o 6 puntos, 24 puntos ya son 4 unidades.

Ascensiones. Siguen siendo ajustes numéricos sobre la configuración (ruta, operación y valor), como en la versión 1: para que «una unidad más», «un tercer asalto» y «un rango más» se puedan escribir así, la configuración tiene números dedicados que valen 0 (o 1, el rango mínimo) sin ascensión ([[ESP-012]] §4.1 y §4.4, regla 18). Todas tienen efecto discreto, salvo la 4, que es un porcentaje sobre precios:

| Ascensión | v1 | v2 | Ajustes en datos (ruta · operación · valor) |
|---|---|---|---|
| 1 | Plazo −6 horas | Plazo −10 tramos | `reloj.plazo` · sumar · −10 |
| 2 | Élites +15 % | Élites y jefes llevan una unidad más (los jefes de acto y el jefe final, en su primer asalto) | `rivales.unidadesExtra.elite.0`, `.1` y `.2` · sumar · 1; `rivales.unidadesExtra.jefe.0`, `.1` y `.2` · sumar · 1 |
| 3 | Las caídas vuelven con el 10 % | Sin muerte permanente: igual. Con muerte permanente: los campamentos no ofrecen recluta | `caidas.pvRetorno` · fijar · 0,1; `modos.muertePermanente.reclutaEnCampamento` · fijar · 0 |
| 4 | Mercado y descansos +25 % | Mercado, descansos y plazas +25 % | `mercado.multPrecio`, `descansos.multPrecio` y `compania.multPrecioPlaza` · multiplicar · 1,25 |
| 5 | Jefe final +20 % (sin efecto medido) | El jefe final sube un rango a su guardia y gana un tercer asalto | `rivales.jefeFinal.rangoGuardiaExtra` · fijar · 1; `rivales.jefeFinal.asaltosExtra` · fijar · 1 |
| 6 (nueva) | — | Las batallas del acto 3 llevan una unidad rival más | `rivales.unidadesExtra.batalla.2` · sumar · 1 |
| 7 (nueva) | — | Los rivales empiezan con un rango más en el acto 1 (su rango mínimo pasa de 1 a 2) | `rivales.rangoMin.0` · sumar · 1 |

La unidad de más se sortea de la cantera del primer asalto y no gasta presupuesto ni cuenta para el máximo de unidades, como los refuerzos del plazo.

### 4.7 Sin retirada: cómo se sostiene el desequilibrio

**Decisión de Miki (2026-11-20): perder una batalla siempre termina la senda.** La retirada que proponía la primera redacción de este documento (perder una batalla normal con castigo y seguir, dos veces por senda) queda **descartada**; [[DEC-056]] y [[REQ-075]] se mantienen en ese punto. Lo que sigue es cómo se consiguen combates desequilibrados sin ese colchón.

La cuenta de §1.6 sigue valiendo: con unas 11 batallas por senda, una senda ganada exige ganarlas todas. El reparto objetivo para que los jugadores automáticos ganen entre el 15 y el 30 % de las sendas:

| Tipo de batalla | Número por senda | Objetivo de victorias («cauto») | Producto |
|---|---|---|---|
| Batallas normales | 7 | 90–96 % (valor medio 93 %) | 0,60 |
| Élite | 1 | 80–90 % (85 %) | 0,85 |
| Jefes de acto | 2 | 75–88 % (80 %) | 0,64 |
| Jefe final | 1 | 45–65 % (55 %) | 0,55 |
| **Senda** | 11 | | **0,18** |

Cómo se llega a esas cifras con rivales más numerosos:

1. **Superioridad en número, no en coste.** El rival cuesta entre el 55 y el 75 % de lo que despliega la compañía (hoy el 40 %) y la supera en número en el 35–55 % de las batallas (hoy el 0,5 %). La morralla y el hondero dan cuerpos baratos.
2. **Menos golpes letales.** Los arquetipos de número pegan poco; el daño alto va siempre con aviso (ataque preparado). El objetivo de 2,2 golpes por baja o más (hoy 1,57) es lo que hace que superar en número no sea una moneda al aire.
3. **La dificultad sube como una pendiente.** Las batallas del primer acto enseñan las plantillas con poco riesgo; la senda se decide en élites y jefes, que el jugador ve venir en el mapa y para los que se prepara (plazas, reclutas, luz).
4. **Preparar es la respuesta al desequilibrio.** Antes de entrar se ven la plantilla, las unidades y los asaltos; comprar una plaza, reclutar un relevo o llegar con otra luz cambian la batalla.
5. **Asaltos acotados.** Una parada tiene como mucho 2 asaltos (3 solo en la plantilla «Columna» y en el jefe final con la ascensión 5), y el presupuesto se reparte entre ellos: los asaltos alargan y desgastan, no multiplican el rival.

Si los indicadores 1, 5 y 6 no se pueden cumplir a la vez que el 10 y el 11 (número de rivales y superioridad numérica), manda el 1 (sendas ganadas): se baja primero el presupuesto de las batallas normales y se informa a Miki con los datos ([[ESP-012]] §8).

### 4.8 Muerte permanente

**Decisión de Miki (2026-11-20).** La senda tiene dos modos, que se eligen al empezarla y no se pueden cambiar después:

| | Muerte permanente (por defecto) | Sin muerte permanente (modo clásico) |
|---|---|---|
| Unidad que cae en una batalla ganada | **Muere**: sale de la compañía, pasa a la lista de muertas y recibe su epitafio en la crónica | Cae: vuelve con el 25 % de sus PV; si entró malherida (menos del 50 %), recibe una cicatriz; la tercera cicatriz es la muerte ([[DEC-056]]) |
| Batalla perdida | Termina la senda | Termina la senda |
| Cicatrices | Solo las que ponen los encuentros | Por caer malherida y por encuentros |
| Experiencia de quien cae | No aplica: ha muerto | La recibe si participó (§3.2) |
| Puntuación | × 1,5 (`modos.muertePermanente.multPuntuacion`, valor de partida) | × 1 |
| Dónde se ve | Inicio (selector activado), cabecera (sello), pantalla previa a la batalla, tras la batalla (muertes con epitafio), fin, crónica y texto para compartir | En los mismos sitios, como «sin muerte permanente» |

Cómo interactúa con el resto del diseño:

| Pieza | Interacción | Regla o ajuste (valor de partida) |
|---|---|---|
| Plazas de despliegue | La plaza es de la compañía: si muere quien la ocupaba, la plaza sigue y la ocupa otra unidad. Una plaza sin unidad que la ocupe no sirve de nada | Ninguno: es lo que da valor a la reserva. La pantalla de despliegue enseña las plazas vacías |
| Reserva | Deja de ser un sobrante: es la reposición. Desplegar a una unidad es arriesgarla | Refuerza la decisión «potenciar o añadir»: reclutar barato y tener relevo frente a subir a tres titulares |
| Reclutar en el mercado | Es la vía normal de reposición | El mercado ofrece al menos 2 reclutas; el precio sigue siendo el coste en puntos ([[DEC-038]]) |
| Campamento | Hay uno seguro antes de cada jefe | Con muerte permanente ofrece además 1 recluta de rango igual al acto (`modos.muertePermanente.reclutaEnCampamento`) |
| Asaltos | La unidad que cae en un asalto ha muerto: no vuelve en el siguiente ni después | El relevo entre asaltos se hace con quien quede vivo |
| Experiencia e inversión | Entrenar o enseñar a una unidad es apostar por ella: si muere se pierde lo invertido | Las enseñanzas y la experiencia no se heredan. Es el riesgo del camino «alto» |
| Reliquias de caídas | «Vuelven con más PV» no hace nada con muerte permanente | Cada reliquia puede declarar el modo en el que existe (`soloModo`); las de caídas solo salen en el modo clásico. Reliquia nueva solo para muerte permanente, «Último aliento» (botín de élite o jefe): la primera unidad que caería en cada batalla ganada sobrevive con 1 PV |
| Curación | Entrar herido ya no arriesga una cicatriz, sino la vida | Los descansos y las vendas no cambian de valor de partida; se recalibran con el indicador 29 |
| Compañía sin unidades | Solo puede pasar perdiendo una batalla, que ya termina la senda | Ninguno |
| Fin de la senda | La crónica enseña el modo, las muertes y sus epitafios; el texto para compartir empieza por el modo | El sello del modo forma parte de la firma de la senda en la crónica |
| Desbloqueos y ascensiones | Se consiguen en los dos modos | Decidido por Miki: cuentan igual en los dos modos; la crónica marca el modo de cada senda |

Jugadores automáticos (§5.6): todas las políticas juegan los dos modos. Con muerte permanente, «cauto» no despliega a una unidad por debajo del 50 % de sus PV si tiene en la reserva otra más sana, y recluta cuando tiene menos unidades vivas que plazas. Los indicadores de §8 se miden en los dos modos; **el principal es el de muerte permanente**.

Decisión nueva que se propone registrar: DEC-080 (§9). Sustituye parcialmente a [[DEC-056]]: su regla de caídas y cicatrices pasa a ser la del modo clásico.

### 4.9 Enseñanzas de rival

**Decisión de Miki (2026-11-20): las armas, hechizos y apoyos de los rivales que funcionen pasan a ser enseñanzas que la compañía puede aprender ya en v2.** Entra en la última ronda, después de calibrar los rivales ([[ESP-012]] §7.3).

Una **enseñanza de rival** es una pieza del catálogo de rivales marcada como enseñable en datos (`rivales.ensenables`). Se aprende como cualquier enseñanza ([[DEC-057]]): ocupa un hueco de acción (o sustituye al apoyo) y entra en la batalla por el catálogo derivado.

| Qué | Regla (valor de partida) |
|---|---|
| Piezas candidatas | Armas: maza rompescudos, alabarda, látigo, red y tridente, jabalina y arco largo. Hechizos: Marchitar, Plomo en las botas y Cura mayor. Apoyos: Tambor de guerra, Falange y Piel de piedra |
| Piezas excluidas | «Sentencia», las de área con fuego amigo (espadón, bombarda, lluvia de fuego), las de luz (arco de sombras, Guardia del alba, Manto nocturno) y las multiplicativas (Furia de la manada) |
| Qué decide la lista final | El carril S, tras calibrar los rivales: entra la pieza cuyo rendimiento en duelos quede entre el de la enseñanza base más floja y el de la más fuerte de su tipo; la que quede por encima se excluye o se encarece |
| Trofeo | Al vencer a una élite o a un jefe, la recompensa añade una opción «Trofeo»: una enseñanza de rival sorteada entre las enseñables que llevaba alguna unidad vencida en esa parada. Si ninguna llevaba una, no hay trofeo |
| Botín | La opción «Enseñanza» del botín de una batalla tiene un 50 % de ser una enseñable que llevara el rival recién vencido, si alguna la llevaba |
| Mercado | Desde el acto 2, una de las ofertas de enseñanza es de rival, sorteada entre las que la compañía ya ha visto (las llevaba un rival vencido en esta senda); cuesta lo que una enseñanza de su tipo más un recargo de 10 provisiones |
| Qué ve el jugador | La carta dice quién la llevaba («Lo llevaba: Escudero de La Guardiana») y enseña sus números como cualquier enseñanza |
| Indicador | Ninguna enseñanza de rival se elige en más del 35 % de las ocasiones en que se ofrece ni en menos del 5 %; las sendas con alguna enseñanza de rival no ganan más de 8 puntos por encima de las que no la tienen |

## 5. Plazas de despliegue y economía

### 5.1 La regla

Una **plaza de despliegue** es el derecho a desplegar una unidad más en cada batalla. La compañía empieza con 3 plazas y puede tener hasta 6 unidades. Las plazas son de la compañía, no de una unidad.

| Elemento | Valor de partida | Nota |
|---|---|---|
| Plazas iniciales | 3 | Todas las compañías, también La Vieja Guardia (2 unidades: una plaza libre) |
| Cuarta plaza | 80 provisiones | Permanente para la senda |
| Quinta plaza | 130 | Permanente |
| Sexta plaza | 200 | Permanente; tope |
| Dónde se compra | Mercado y campamento | Siempre disponible, no es una oferta sorteada |
| Reclutar | Su coste en puntos (sin cambios, [[DEC-038]]) | Barato a propósito: una unidad sin plaza va a la reserva |
| Tamaño máximo de la compañía | 6 (sin cambios) | |

Por qué permanente y no por batalla: una compra permanente es una decisión de construcción que se recuerda («en el acto 2 compré la cuarta plaza»); un alquiler por batalla se convierte en un impuesto antes de cada jefe. La unidad temporal de una sola batalla (el «mercenario» de la primera redacción) queda fuera de v2 por decisión de Miki (§11).

Por qué esos precios: una unidad más vale lo que seis ascensos (§1.8). Entrenando, un ascenso cuesta entre 32 y 72 provisiones según el rango. La cuarta plaza a 80, más la unidad que la ocupa (10–20), sigue siendo la mejor compra por punto de fuerza, pero no se puede pagar hasta la batalla 4, 5 o 6 y consume un tercio del ingreso de la senda. La quinta consume la mitad.

### 5.2 La decisión que crea

| Camino | Qué compra con unas 230 provisiones disponibles | Qué gana | Qué arriesga |
|---|---|---|---|
| **Ancho** | Cuarta y quinta plaza (210) y dos reclutas baratos | Número: aguanta la superioridad rival, rota heridos | Unidades de rango bajo, sin reliquias ni enseñanzas; más gasto en cada descanso |
| **Alto** | 2 reliquias (65), 3 enseñanzas (65), 6 entrenamientos (48) y curas | Tres unidades muy fuertes, con apoyos y héroe | Pocas plazas contra hordas; una caída pesa un tercio de la compañía |
| **Mixto** | Cuarta plaza (80), 1 recluta, 1 reliquia, 2 enseñanzas, entrenamientos | Equilibrio | Llega tarde a las dos cosas |

Lo que hace que no haya un camino dominante:

- Plantillas distintas castigan cosas distintas: la horda castiga al «alto»; el aquelarre, la batería y el espadón castigan al «ancho» (áreas).
- Cada unidad más encarece los descansos (se pagan por unidad).
- La experiencia solo la gana quien participa: seis unidades no suben seis veces más rápido.
- El presupuesto rival no mira las plazas del jugador.

### 5.3 Otras formas de ganar o perder plazas

| Pieza | Clase | Efecto |
|---|---|---|
| Cuerno de llamada | Reliquia (botín de élite o jefe) | +1 plaza solo en las batallas contra jefes |
| Leva forzosa | Pacto | +1 plaza permanente; la compañía gana un 30 % menos de provisiones por batalla |
| Filas rotas | Maldición | −1 plaza (mínimo 2) mientras dure |
| Ascensión 4 | Ascensión | Las plazas cuestan un 25 % más |

Ninguna reliquia corriente da una plaza permanente: es la compra cara del modo.

### 5.4 Para qué sirve la reserva

Con 3 plazas y hasta 6 unidades, la reserva deja de ser un sobrante:

- **Reposición.** Con muerte permanente (§4.8), la reserva es quien ocupa la plaza de la unidad que muere.
- **Rotación.** En el modo clásico, una caída vuelve con el 25 % de sus PV y está malherida: desplegarla otra vez arriesga una cicatriz. La reserva cubre su plaza mientras se cura.
- **Relevo entre asaltos** (§4.5).
- **Luz.** Tener una diurna y una nocturna para la misma plaza permite adaptar el despliegue a la luz.
- **Aflicciones.** Las aflicciones se pasan con batallas ganadas por la compañía, se despliegue o no la unidad.

### 5.5 Economía completa (valores de partida)

| Ingreso | v1 vigente | v2 |
|---|---|---|
| Batalla / élite / jefe | 14 / 22 / 32 | Sin cambios |
| Rapidez | +1 por cada 10 UT bajo 60, tope +4 | La referencia sube a 80 UT (batallas más largas) |
| Botín «Provisiones» | +10 | Sin cambios |
| Batalla de noche | — | +25 % |
| Día perfecto | +5 | Sin cambios |

| Gasto | v1 vigente | v2 |
|---|---|---|
| Plazas cuarta / quinta / sexta | — | 80 / 130 / 200 |
| Reclutar | Coste en puntos | Sin cambios |
| Reliquia | 25–40 | Sin cambios |
| Enseñanza de arma / hechizo / apoyo | 15 / 20 / 30 | Sin cambios |
| Entrenar | 4 por 2 galones (más que un rango entero al principio) | 8 por 10 de experiencia |
| Curar a una unidad | 8 | Sin cambios |
| Quitar aflicción / maldición / cicatriz | 8 / 20 / 25 | Sin cambios |
| Alto / acampar, por unidad | 2 / 3 | Sin cambios |

Objetivo: ingreso de 260–320 provisiones por senda ganada, gasto en descansos del 10–20 % y menos de 40 provisiones sin gastar al final.

### 5.6 Jugadores automáticos

| Política | Cambios |
|---|---|
| «cauto» | Compra en mercado y campamento (hoy no compra nada). Compra una plaza si después le quedan provisiones para dos acampadas y tiene, o puede pagar, una unidad para ocuparla. Despliega las más sanas hasta llenar las plazas; despliega una malherida solo si la plaza quedaría vacía |
| «codicioso» | Plaza primero; luego recluta, reliquia y enseñanza |
| «ancho» (nueva) | Todo a plazas y reclutas; nunca entrena ni compra enseñanzas |
| «alto» (nueva) | Nunca compra plazas; entrena, enseña y compra reliquias para sus tres primeras unidades |
| «nocturno» (nueva) | Como «cauto», pero elige ruta y descansos para luchar de noche o en el crepúsculo. Mide el hito de Los Noctámbulos |
| Todas | Eligen a quién desplegar con el valor de luz y, entre asaltos, relevan a las caídas. Juegan los dos modos (§4.8): con muerte permanente reclutan cuando tienen menos unidades vivas que plazas |

`legalActions` gana «comprar plaza» y «relevar». El despliegue ya usa un representante canónico por conjunto de unidades; con menos plazas que unidades la lista sigue siendo finita (41 conjuntos como máximo con 6 unidades y 3 plazas).

## 6. Revisión del bucle y problemas abiertos de v1

### 6.1 Estrategias dominantes detectadas

| Estrategia | Evidencia | Ajuste |
|---|---|---|
| No gastar | «cauto» gana el 40 % con La Guardia sin comprar nada y acaba con 278 provisiones | Plazas, entrenamiento a su precio, élites más caras; indicador de provisiones sin gastar |
| Entrenar en el campamento | 4 provisiones por 2 galones: un rango entero al principio | 8 provisiones por 10 de experiencia (un cuarto del primer ascenso) |
| Ir siempre a por la élite | Mismo presupuesto que una batalla y premio de 2 reliquias y pacto | Élite × 1,2 con plantilla propia; se mantiene la regla de no ofrecerla en la primera etapa |
| Bola de nieve de rangos | Rango 4 en la batalla 4 | Curva de §3 |
| Ancho siempre | Una unidad más vale seis ascensos | Precio de plazas, áreas rivales, descansos por unidad; indicador ancho frente a alto |
| Esconder a la débil para que cobre | 15 % de desplegadas sin participar | Experiencia solo a quien participa |
| Curarse antes de rematar | El sanador cura a 8 UT por lanzamiento | Cada 10 UT gastan un tramo; la rapidez sigue pagando |
| Descansar siempre | Sobran provisiones y plazo | Escalado por día y provisiones más justas |
| Evitar la noche siempre | La noche solo trae riesgo | Botín nocturno, plantillas nocturnas con premio, unidades nocturnas +2 |
| Desplegar solo sanas | 0 muertes | Pocas plazas: la malherida entra o la plaza queda vacía; las caídas vuelven con el 25 % |

### 6.2 Mapa, botín, mercado, descansos y encuentros

| Pieza | Problema | Ajuste |
|---|---|---|
| Mapa | Un mercado no está garantizado y las plazas se compran en él | Las plazas también se venden en el campamento (hay uno seguro antes de cada jefe). Regla nueva del generador: todo camino de un acto pasa por un mercado o un campamento antes de la cuarta etapa |
| Mapa | El jugador elige ruta sin saber qué rival le espera | Cada parada de combate enseña su plantilla y su número de unidades y asaltos |
| Botín | «Galón» a cualquier unidad | «Experiencia», solo a una participante |
| Botín | «Vendas» (40 % a todas, gratis) compite con el alto (35 %, de pago y con tramos) | Vendas baja al 30 % (valor de partida) |
| Recompensa de élite y jefe | Siempre 2 reliquias y 1 pacto | Sin cambios; el Cuerno de llamada entra en la lista |
| Mercado | Las ofertas de reclutas no tienen en cuenta la luz | Al menos una oferta de afinidad distinta a la mayoritaria de la compañía |
| Descansos | Curan mucho (35 % y 75 %) porque los rivales eran pocos | Se mantienen como valor de partida; se recalibran con los rivales nuevos |
| Caídas | Vuelven con el 40 % y la malherida es bajo el 30 %: la caída no deja malherida | Modo clásico: vuelven con el 25 % y malherida bajo el 50 % (los valores del diseño v1, [[DEC-056]]). Con muerte permanente no hay caídas: hay muertes (§4.8) |
| Encuentros | Los que dan galones no distinguen y los regalan | Dan experiencia a la unidad elegida y **se pagan en provisiones**: son entrenamiento, no premio de batalla (§3.3). Una opción de encuentro con experiencia y sin coste no es válida en los datos |
| Malos encuentros | Sin cambios de regla | «Niebla cerrada» y «Lobos» pasan sus minutos a tramos (minutos entre 36, redondeados) |
| Aflicciones | «Desánimo» bloquea galones | Bloquea experiencia |
| Modificadores | «Refuerzos» añade la unidad más barata del catálogo | Añade morralla del catálogo de rivales |
| Día perfecto | 1 batalla ganada y ninguna caída | 2 batallas y como mucho 1 caída (valor de partida), porque habrá más caídas |
| Puntuación | No contempla el modo ni las plazas | × 1,5 con muerte permanente; +50 por plaza sin comprar al vencer (premia al «alto») |

### 6.3 Regla aclarada: muerte y efectos de muerte

El hechizo «Sentencia» y cualquier efecto de muerte del núcleo eliminan a la unidad de la batalla. En la senda eso es una baja como cualquier otra: una caída con las reglas de siempre en el modo clásico y una muerte con muerte permanente (§4.8). No hay una tercera regla para los efectos de muerte.

### 6.4 Problemas abiertos de la calibración v1 ([[DEC-064]])

| Problema | Causa | Propuesta | Cómo se comprueba |
|---|---|---|---|
| Los Cazadores 6,7 % frente a La Guardia 40,1 % | Sus tres unidades tienen vitalidad 1: 300 PV entre las tres frente a 600 de La Guardia, en un combate donde el 59 % de las bajas son de un golpe. Pierden en la batalla 3 (mediana) | (a) Lancero en lugar de druida (medido en v1: 28,5 %); (b) el druida pasa a la reserva como cuarta unidad, con 3 plazas; (c) los rivales nuevos pegan menos de golpe | Diferencia entre compañías iniciales de 12 puntos como máximo |
| Ventaja de luz 1,3 puntos | Afinidad de ±1 y medición en la primera batalla de cada acto, que se gana el 95 % con cualquier luz | Afinidad +2/−1, plantillas y apoyos por luz, botín nocturno; medir en élites y jefes | 8–15 puntos en élites y jefes |
| 0 muertes | «cauto» nunca despliega malheridas; las caídas vuelven con el 40 % y la malherida es bajo el 30 % | Modo clásico: caídas al 25 %, malherida bajo el 50 % y plazas escasas. Con muerte permanente toda caída es una muerte | Clásico: 0,3–1,0 muertes por senda ganada. Muerte permanente: 1–3 |
| La ascensión 5 no hace nada | El × 1,2 del jefe final nunca compra una unidad | Efectos discretos en todas las ascensiones (§4.6) | Cada ascensión baja las victorias de 2 a 8 puntos |
| Los Noctámbulos, inalcanzable (0 de 6 000) | «Sin luchar ninguna batalla de día» choca con marchas de día y con el primer acto, que empieza al alba | Hito nuevo: «vencer al jefe final habiendo ganado 6 batallas o más de noche o en el crepúsculo» | La política «nocturno» lo logra en el 5–20 % de sus sendas ganadas |
| «cauto» 24,5 % (objetivo 25–40 %) | Límite del indicador | El objetivo baja a 15–30 %: una persona juega mejor que la IA | §8 |
| Días perfectos 0,79 (objetivo 0,8–1,5) | Límite del indicador | Regla nueva del día perfecto y objetivo 0,5–1,2 | §8 |

## 7. Requisitos e historias de usuario

Siguiente identificador libre al escribir este documento: REQ-076 y HU-049 (los últimos dados de alta son REQ-075 y HU-048). El documento de interfaz v2 (ESP-011) usa REQ-090 y HU-060 en adelante y DEC-075 a DEC-079: no hay solape con este (REQ-076 a REQ-082, HU-049 a HU-053, DEC-065 a DEC-074 y DEC-080). REQ-081 y HU-053 describían la retirada en la primera redacción; tras descartarla, pasan a describir la muerte permanente. Los da de alta la sesión principal en los generadores (`tools/gen_requisitos.py`, `tools/gen_hu.py`), no este documento.

### 7.1 Requisitos nuevos

```text
ID:           REQ-076
Título:       Reloj de la senda por tramos
Descripción:  El reloj de la senda cuenta tramos en lugar de horas y minutos. Cada día tiene
              cuatro franjas (alba, día, ocaso y noche) con el mismo número de tramos, y cada
              marcha, batalla, alto o entrenamiento gasta un número entero de ellos.
Criterios:    - Los tramos por franja están en datos (valor de partida: 10; 40 por día).
              - Ninguna pantalla ni dato de la senda muestra ni usa horas o minutos.
              - La luz de una batalla es la de la franja del tramo en que empieza.
              - Una batalla gasta 1 tramo por cada reloj.utPorTramo UT completas, con un mínimo
                en datos (valor de partida: 10 UT y 1 tramo).
              - En una parada con varios asaltos las UT se suman y los tramos se gastan una vez.
              - El plazo, la vigilia y el recargo del plazo se expresan en tramos.
              - Pasado el plazo, cada batalla suma 1 unidad rival por cada 6 tramos de retraso
                empezados, con un tope en datos.
              - Antes de elegir una parada o un descanso se ve la franja en la que terminará.
              - Las reliquias de tiempo quitan o añaden tramos enteros o cambian reloj.utPorTramo.
Dependencias: REQ-075
```

```text
ID:           REQ-077
Título:       Experiencia por participación y curva de ascensos
Descripción:  Las unidades de la compañía acumulan experiencia (antes, galones) y ascienden
              al alcanzar umbrales definidos en datos. La experiencia de una batalla ganada
              solo la reciben las unidades que han participado en ella.
Criterios:    - El término «galón» no aparece en la interfaz ni en los datos; se usa «experiencia».
              - Participa la unidad desplegada que ataca, lanza un hechizo o es objetivo de un
                ataque o hechizo rival en algún asalto de la batalla.
              - Una unidad desplegada que no participa y una unidad de la reserva no reciben
                experiencia por la batalla.
              - El botín «Experiencia» solo se puede asignar a una unidad que participó.
              - Una unidad que cae habiendo participado recibe la experiencia.
              - Tras la batalla se muestra qué unidades participaron y cuánta experiencia recibe cada una.
              - Fuentes, cantidades y umbrales están en datos.
              - Con los valores de partida, la batalla mediana del primer ascenso es la 3 o la 4.
Dependencias: REQ-075
```

```text
ID:           REQ-078
Título:       Catálogo de rivales de la senda
Descripción:  La senda dispone de unidades, armas, hechizos, apoyos y estados que solo usan
              los rivales. Se definen en datos y entran en cada batalla por el catálogo
              derivado, sin cambios en el núcleo de reglas ni en el catálogo del juego.
Criterios:    - Hay al menos 12 arquetipos de rival, 20 armas, 8 hechizos y 10 apoyos de rival.
              - Cada entrada cumple el esquema del catálogo y los límites de balance.
              - El catálogo derivado con rivales pasa la misma validación que el de enseñanzas.
              - El coste de cada arquetipo lo calcula la fórmula de point-buy.
              - Cada arquetipo tiene afinidad de luz en la tabla de afinidades.
              - El jugador puede consultar la ficha de cualquier unidad rival antes de la batalla.
              - Las piezas del catálogo de rivales marcadas como enseñables se pueden aprender
                como trofeo de élite o jefe, en el botín y en el mercado.
              - packages/rules-core no cambia.
Dependencias: REQ-075, REQ-052
```

```text
ID:           REQ-079
Título:       Encuentros por plantilla, asaltos y escalado
Descripción:  El ejército rival de cada parada de combate se genera a partir de una plantilla
              de encuentro con núcleo, relleno, perfil de IA, despliegue rival, luces válidas
              y uno o varios asaltos. El presupuesto y el número de unidades rivales crecen
              con la parada, con el día y con la ascensión.
Criterios:    - Las plantillas están en datos y se sortean con una subsemilla por parada.
              - Hay un mínimo y un máximo de unidades rivales por acto, en datos.
              - Una plantilla solo sale con las luces que declara.
              - Una parada puede tener varios asaltos; entre asaltos se arrastran PV y caídas
                de ambos bandos y el jugador puede relevar unidades desde la reserva.
              - Experiencia, provisiones y botín se resuelven una vez, al terminar la parada.
              - El despliegue rival puede colocar unidades fuera de su zona de despliegue.
              - Antes de entrar se ven la plantilla, el número de unidades rivales y los asaltos.
              - El presupuesto rival no depende de la compañía del jugador.
              - Cada ascensión cambia al menos una cantidad entera (unidades, rangos, asaltos,
                tramos o plazas).
Dependencias: REQ-075, REQ-078
```

```text
ID:           REQ-080
Título:       Plazas de despliegue de pago
Descripción:  El número de unidades que la compañía puede desplegar en una batalla es su
              número de plazas de despliegue. Se empieza con un número fijo y las demás se
              compran con provisiones a un precio creciente.
Criterios:    - Plazas iniciales, tope y precio de cada plaza están en datos (partida: 3, 6 y 80/130/200).
              - Una plaza comprada vale para el resto de la senda.
              - Las plazas se compran en mercados y campamentos y siempre están disponibles.
              - No se pueden desplegar más unidades que plazas.
              - Reclutar con las plazas llenas manda la unidad a la reserva.
              - Pactos, reliquias y maldiciones pueden sumar o restar plazas; nunca quedan menos de 2.
              - Los jugadores automáticos compran plazas y el informe del simulador las mide.
Dependencias: REQ-075
```

```text
ID:           REQ-081
Título:       Modo de muerte permanente
Descripción:  Al empezar una senda el jugador elige si juega con muerte permanente, que viene
              activada. Con ella, la unidad que cae en combate muere y no vuelve en esa senda;
              sin ella se aplican las caídas y cicatrices. Perder una batalla termina la senda
              en los dos modos.
Criterios:    - El modo se elige al crear la senda, viene activado y no cambia durante la senda.
              - Con muerte permanente, una unidad cuyos PV llegan a 0 en una batalla ganada sale
                de la compañía y queda registrada como muerta, con su parada.
              - Sin muerte permanente, la unidad que cae vuelve con una fracción de sus PV y, si
                entró malherida, recibe una cicatriz; la tercera es la muerte.
              - En los dos modos, perder una batalla (o un asalto) termina la senda.
              - La plaza de despliegue de una unidad muerta se conserva.
              - Con muerte permanente el campamento ofrece un recluta y el mercado al menos dos.
              - El modo se ve en el inicio, la cabecera, la pantalla previa a la batalla, el fin
                de la senda, la crónica y el texto para compartir.
              - El modo se guarda con la senda y multiplica la puntuación por un valor en datos.
              - El simulador mide los indicadores en los dos modos.
Dependencias: REQ-075
```

```text
ID:           REQ-082
Título:       Indicadores de calibración v2 de La Senda
Descripción:  El simulador de La Senda mide los indicadores de ESP-010 §8 y su informe dice
              cuáles cumplen. Incluye los jugadores automáticos «ancho», «alto» y «nocturno».
Criterios:    - El informe incluye todos los indicadores de ESP-010 §8 con objetivo, valor y resultado.
              - Mide por batalla: unidades de cada bando, coste, UT, golpes por baja, bajas
                de un golpe, primera baja y participación.
              - Mide por senda: ascensos, batalla del primer ascenso, plazas compradas,
                muertes y provisiones sin gastar.
              - Dos ejecuciones con los mismos argumentos producen el mismo informe.
              - El duelo de luz se mide en élites y jefes.
              - El informe se genera para el modo de muerte permanente y para el modo sin ella.
Dependencias: REQ-075, REQ-072
```

### 7.2 Requisito modificado

```text
ID:           REQ-075
Título:       La Senda (modo roguelite)
Descripción:  El juego ofrece un modo de un jugador en el que una compañía persistente
              recorre una senda de paradas generada con una semilla, encadenando batallas
              contra la IA durante varios días y noches, con heridas, experiencia, botín,
              reloj de la senda por tramos, luz, provisiones, plazas de despliegue,
              penalizaciones, muerte permanente opcional y derrota definitiva.
Criterios:    - Misma semilla, misma compañía y mismas decisiones producen la misma senda.
              - Las unidades conservan atributos, heridas, experiencia, cicatrices y aflicciones entre batallas.
              - El reloj de la senda recorre varios días; la luz de cada batalla ajusta atributos por afinidad.
              - Las provisiones son el único recurso: pagan el mercado, los descansos y las plazas de despliegue.
              - La senda termina al perder una batalla.
              - El jugador elige al empezar si juega con muerte permanente, que viene activada.
              - La senda se guarda sola y se puede continuar tras cerrar el navegador.
              - Todo el contenido (compañías, reliquias, afinidades, penalizaciones, encuentros, rivales, plantillas, números) está en datos.
Dependencias: REQ-040, REQ-041
```

### 7.3 Historias de usuario nuevas

```text
ID:           HU-049
Título:       Planificar el día por tramos
Actor:        Jugador
Acción:       consulta las franjas del día y los tramos de la franja actual y elige marchas,
              batallas y descansos sabiendo cuántos tramos gasta cada uno y con qué luz llegará
Beneficio:    entender el paso del tiempo de un vistazo y poder elegir la luz de cada batalla
Descripción:  La cabecera muestra el día, sus cuatro franjas (alba, día, ocaso y noche) con la
              actual destacada y los diez tramos de la franja actual, la bandera del plazo y la
              vela de la vigilia. Cada camino y cada descanso muestran los tramos que gastan y
              la franja en la que terminan. En batalla, un medidor enseña cómo las UT llenan el
              tramo en curso. No aparecen horas ni minutos en ninguna pantalla.
Escenario:    Ana está en el octavo tramo del ocaso con una compañía nocturna y quiere llegar
              a la siguiente batalla de noche.
Happy Path:   Ana ve que el camino corto gasta 2 tramos y la dejaría en el último tramo del
              ocaso, y que el largo gasta 4 y llega en el segundo tramo de la noche; elige el
              largo y llega con la luz que marcaba el mapa antes de salir.
Errores:      Si una batalla se alarga, el medidor del tramo lo enseña mientras ocurre y la
              pantalla posterior dice las UT, los tramos gastados y la franja resultante. Si
              la marcha empieza de noche, se avisa del riesgo de mal encuentro y se pide
              confirmar. Una senda guardada con el reloj antiguo no se abre: se borra y se avisa.
Criterios:    - Ninguna pantalla de la senda muestra horas ni minutos.
              - Cada camino muestra sus tramos y cada parada alcanzable la luz de llegada.
              - La luz de llegada que anuncia el mapa coincide con la de la batalla.
              - El medidor de la batalla indica las UT acumuladas del tramo y los tramos gastados.
              - La cabecera muestra los tramos que quedan hasta el plazo y los que lleva sin acampar.
Dependencias: Mandatory: HU-042
              Weak: HU-047
```

```text
ID:           HU-050
Título:       Ganar experiencia participando
Actor:        Jugador
Acción:       gana una batalla y ve qué unidades reciben experiencia por haber participado
Beneficio:    que la experiencia premie a quien combate y que ascender sea un logro
Descripción:  Al ganar una batalla, cada unidad desplegada que ha atacado, lanzado un hechizo
              o recibido un ataque gana experiencia; la más valiosa gana un extra. Las que
              no participaron y las de la reserva no ganan nada. Al alcanzar el umbral de
              su rango, la unidad asciende.
Escenario:    Ana despliega soldado, lancero y curandero. El curandero no llega a actuar ni
              recibe golpes.
Happy Path:   El soldado (el más valioso) recibe 15 de experiencia y el lancero 10; el
              curandero recibe 0 con la nota «no llegó a combatir». En la tercera batalla
              el soldado alcanza 40 y asciende a rango 2.
Errores:      Si ninguna unidad alcanza un umbral no hay pantalla de ascenso. El botín
              «Experiencia» no deja elegir una unidad que no participó y explica por qué.
              Una unidad con Desánimo no gana experiencia y lo indica.
Criterios:    - Una unidad desplegada sin atacar, lanzar hechizo ni ser atacada recibe 0.
              - Una unidad de la reserva recibe 0.
              - Una unidad que cae habiendo participado recibe su experiencia.
              - La barra de experiencia muestra el valor actual y el umbral del siguiente rango.
              - La palabra «galón» no aparece en la interfaz.
Dependencias: Mandatory: HU-043
              Weak: HU-044
```

```text
ID:           HU-051
Título:       Comprar una plaza de despliegue
Actor:        Jugador
Acción:       compra una plaza de despliegue en un mercado o en un campamento y la ocupa
              con una unidad de su reserva
Beneficio:    decidir entre potenciar las unidades que tiene o llevar una más al combate
Descripción:  La compañía empieza con 3 plazas. El mercado y el campamento ofrecen siempre la
              siguiente plaza a su precio, junto a las mejoras de unidad. Una plaza comprada
              vale para toda la senda.
Escenario:    Ana llega al mercado del segundo acto con 95 provisiones, 3 plazas y 4 unidades.
Happy Path:   Ana compra la cuarta plaza por 80; el contador pasa a 4 plazas y en la batalla
              siguiente puede desplegar a sus 4 unidades.
Errores:      Sin provisiones suficientes la compra se rechaza y muestra cuánto falta. Con
              6 plazas no se ofrece ninguna más.
              Intentar desplegar más unidades que plazas se impide y explica el motivo.
Criterios:    - El precio de la siguiente plaza se ve siempre en mercado y campamento.
              - Tras la compra, el máximo de despliegue de la siguiente batalla sube en 1.
              - La plaza se conserva al guardar y continuar.
              - La plaza se conserva si muere la unidad que la ocupaba.
              - La pantalla de despliegue muestra plazas ocupadas y totales.
Dependencias: Mandatory: HU-044
              Weak: HU-043
```

```text
ID:           HU-052
Título:       Afrontar un encuentro desequilibrado
Actor:        Jugador
Acción:       consulta la plantilla del rival, sus unidades y sus asaltos antes de entrar, y
              libra una batalla en la que el rival le supera en número o en posición
Beneficio:    que cada batalla sea un problema distinto que se prepara, no un trámite
Descripción:  La pantalla previa muestra el nombre de la plantilla, las unidades rivales con
              su ficha, sus armas y apoyos, dónde despliegan, cuántos asaltos hay y la luz.
              Entre asaltos el jugador puede relevar unidades desde la reserva.
Escenario:    Ana se enfrenta a una «Retaguardia»: una patrulla de 4 y, después, una horda de 6.
Happy Path:   Ana vence el primer asalto con una caída, releva a la caída con una unidad de
              la reserva, vence el segundo y recibe experiencia, provisiones y botín una
              sola vez.
Errores:      Si pierde cualquier asalto, la senda termina. Si no tiene unidades en pie para
              un asalto, cuenta como derrota. Si
              cierra el navegador entre asaltos, al volver continúa en el mismo asalto.
Criterios:    - Antes de entrar se ven el número de unidades rivales y el de asaltos.
              - Se puede abrir la ficha de cada unidad rival, con sus armas y su apoyo.
              - Los PV y las caídas de ambos bandos se arrastran entre asaltos.
              - Las unidades caídas no se pueden volver a desplegar en la misma parada.
              - El botín se ofrece una vez, al terminar el último asalto.
Dependencias: Mandatory: HU-043
              Weak: HU-047, HU-051
```

```text
ID:           HU-053
Título:       Jugar con muerte permanente
Actor:        Jugador
Acción:       empieza una senda con la muerte permanente activada (o la desactiva) y afronta
              cada batalla sabiendo que la unidad que cae no vuelve
Beneficio:    que cada despliegue sea una decisión con peso y que perder a una unidad cuente
Descripción:  Al elegir compañía, el jugador ve el selector «Muerte permanente», activado. Con
              él, la unidad que cae en una batalla ganada muere: sale de la compañía y queda
              en la crónica con su epitafio; su plaza de despliegue se conserva y la ocupa otra
              unidad. Sin él, las unidades caen y vuelven con heridas y cicatrices. Perder una
              batalla termina la senda en los dos modos.
Escenario:    Ana juega con muerte permanente, tiene 3 plazas y 4 unidades, y pierde a su
              lancero al ganar una batalla contra una horda.
Happy Path:   Tras la batalla se muestra «Fermín ha muerto» con su epitafio; la compañía pasa
              a 3 unidades, las 3 plazas siguen ahí y en la siguiente batalla Ana despliega a
              la unidad que tenía en la reserva. En el campamento recluta un relevo.
Errores:      Si Ana pierde la batalla, la senda termina con su crónica. Si tiene menos
              unidades vivas que plazas, la pantalla de despliegue enseña las plazas vacías y
              deja empezar. Sin muerte permanente, el lancero habría vuelto con el 25 % de sus
              PV. El modo no se puede cambiar con la senda empezada.
Criterios:    - El selector de muerte permanente está en el inicio de la senda y viene activado.
              - Con muerte permanente, la unidad que cae en una batalla ganada deja la compañía.
              - La plaza de la unidad muerta se conserva.
              - El modo se ve en la cabecera, antes de cada batalla, en el fin, en la crónica y
                en el texto para compartir.
              - Perder una batalla termina la senda en los dos modos.
Dependencias: Mandatory: HU-041, HU-043
              Weak: HU-046, HU-051
```

### 7.4 Historias de usuario modificadas

```text
ID:           HU-043
Título:       Combatir con la compañía
Actor:        Jugador
Acción:       despliega tantas unidades como plazas de despliegue tiene y libra la batalla
              de la parada
Beneficio:    que cada batalla cuente para la siguiente
Descripción:  La batalla usa el núcleo de reglas sin cambios. Las unidades entran con sus
              atributos, heridas y ajustes de luz; al ganar se aplican muertes (o caídas y
              cicatrices sin muerte permanente), experiencia a quien participó, tramos
              gastados y provisiones; al perder termina la senda.
Escenario:    Ana juega con muerte permanente, despliega 3 unidades en sus 3 plazas, gana en
              38 UT y pierde a su lancero.
Happy Path:   El lancero muere y deja la compañía, las que participaron ganan experiencia, el
              reloj avanza 3 tramos y se ofrece el botín.
Errores:      Si la compañía pierde, se muestra el fin de la senda con su crónica. Si se
              cierra el navegador a mitad de batalla, al volver se retoma en el mismo punto.
              Sin muerte permanente, el lancero vuelve con el 25 % de sus PV y, si entró
              malherido, con una cicatriz.
Criterios:    - Los PV iniciales de cada unidad son los que tenía al acabar la batalla anterior.
              - No se pueden desplegar más unidades que plazas de despliegue.
              - Con muerte permanente, la unidad que cae deja la compañía.
              - Sin muerte permanente, una unidad que cae habiendo empezado malherida recibe una
                cicatriz, y con 2 cicatrices muere.
              - Una batalla de 38 UT con reloj.utPorTramo 10 gasta 3 tramos.
Dependencias: Mandatory: HU-042, HU-031
              Weak: HU-028
```

```text
ID:           HU-044
Título:       Hacer crecer la compañía
Actor:        Jugador
Acción:       elige botín, asciende unidades, recluta, compra plazas de despliegue,
              reliquias y enseñanzas, y acepta o rechaza pactos
Beneficio:    construir una compañía propia a lo largo de la senda
Descripción:  Tras cada batalla se elige 1 de 3 botines. Al alcanzar la experiencia de un
              rango, el jugador reparte los puntos eligiendo entre 2 atributos por punto.
              En el mercado gasta provisiones en reclutas, plazas, reliquias, enseñanzas
              y curas.
Escenario:    Ana asciende a su soldado a rango 2 y le enseña el apoyo «Muro de escudos».
Happy Path:   Los cambios se aplican a la unidad y se ven en su ficha y en la batalla
              siguiente.
Errores:      No se puede comprar sin provisiones suficientes, reclutar con la compañía
              llena ni enseñar una quinta acción; cada caso explica el motivo.
Criterios:    - Cada punto de ascenso ofrece 2 atributos distintos según la clase de unidad.
              - La pantalla de ascenso muestra la unidad completa y cómo cambia cada arma,
                hechizo y apoyo con el atributo que se elija.
              - Una enseñanza se usa en la batalla siguiente.
              - El precio de reclutar es el coste en puntos de la unidad.
              - La interfaz dice «experiencia», no «galones».
Dependencias: Mandatory: HU-043
              Weak: HU-018
```

```text
ID:           HU-045
Título:       Administrar el reloj de la senda
Actor:        Jugador
Acción:       consulta el día, la franja y el tramo y decide cuándo marchar, cuándo descansar
              y con qué luz llegar a cada batalla
Beneficio:    que el tiempo sea un recurso también entre batallas y que la senda dure
              varios días con sus noches
Descripción:  La cabecera muestra el día, las franjas, los tramos de la franja actual y los
              que quedan hasta el plazo. Marchar, combatir y descansar gastan tramos.
              Descansar cuesta provisiones. Pasado el plazo los rivales llevan refuerzos; más
              de 40 tramos sin acampar ponen a la compañía en vigilia.
Escenario:    Ana llega en el tercer tramo del ocaso del día 1 ante una élite con su compañía
              diurna y decide acampar hasta el alba pagando 9 provisiones.
Happy Path:   Cada opción muestra antes de elegirla su coste en provisiones, los tramos que
              gasta, la franja en la que termina y su riesgo; al elegirla el reloj avanza
              exactamente eso.
Errores:      Sin provisiones suficientes se puede descansar pero no cura, y se avisa.
              Acampar menos de 10 tramos cuenta como un alto y se avisa antes.
Criterios:    - El reloj avanza un número entero de tramos en cada acción.
              - Acampar termina la vigilia; un alto no.
              - Pasado el plazo, la pantalla previa a la batalla muestra los refuerzos rivales.
              - La vela de la vigilia muestra los tramos sin acampar.
Dependencias: Mandatory: HU-042, HU-049
              Weak: HU-048
```

HU-047 («Jugar con la luz») no cambia de texto: la luz sigue fijándose al empezar la batalla. Cambian sus valores (§2.5) y gana una dependencia débil con HU-049.

## 8. Indicadores objetivo v2

### 8.1 Tabla

Se miden en la ascensión 0 con las compañías iniciales, 1 000 sendas por jugador automático y compañía, salvo que se indique. «Hoy» es el valor medido con la configuración vigente (§1 y [[DEC-064]]), que corresponde al modo sin muerte permanente. **El objetivo se exige en el modo de muerte permanente** (el modo por defecto); la última columna da el objetivo del modo clásico cuando es distinto. El informe del simulador da los 34 indicadores en los dos modos.

| N.º | Indicador | Hoy | Objetivo v2 (muerte permanente) | Modo clásico, si difiere |
|---|---|---|---|---|
| 1 | Sendas ganadas por «cauto» (media de las compañías) | 24,5 % | 15–30 % | 20–35 % |
| 2 | Sendas ganadas por «codicioso» | 30 % | 15–35 % | 20–40 % |
| 3 | Sendas ganadas por «aleatorio» | 0,1 % | Menos del 2 % | |
| 4 | Diferencia entre compañías iniciales («cauto») | 33,4 puntos | 12 puntos como máximo | |
| 5 | Batallas normales ganadas («cauto») | 92,8 % | 90–96 % | |
| 6 | Élites ganadas / jefes de acto ganados / jefe final ganado | 91,6 % / 85 % (todos los jefes) / 50–56 % | 80–90 % / 75–88 % / 45–65 % | |
| 7 | Parada mediana de la derrota («cauto») | 8 | Entre la 8 y la 13 | |
| 8 | Muertes por senda ganada | 0 | 1–3 | 0,3–1,0 |
| 9 | Sendas ganadas sin ninguna muerte | Casi todas | 10–30 % de las ganadas | 50–80 % |
| 10 | Unidades rivales por batalla, actos 1 / 2 / 3 | 2,0 / 2,0 / 2,5 | 3–4 / 4–5 / 5–6 | |
| 11 | Batallas con superioridad numérica rival | 0,5 % | 35–55 % | |
| 12 | Coste rival entre coste desplegado | 0,40 | 0,55–0,75 | |
| 13 | Duración de la batalla en UT (mediana; percentil 90) | 23; 42 | 35–50; 80 como máximo | |
| 14 | Tramos gastados por batalla (mediana; percentil 90) | 2; 4 (calculado con 10 UT por tramo) | 3–5; 8 como máximo | |
| 15 | Golpes por baja | 1,57 | 2,2 o más | |
| 16 | Bajas de un solo golpe | 58,7 % | 35 % como máximo | |
| 17 | Gana quien causa la primera baja | 78,6 % | 65 % como máximo | |
| 18 | Bajas propias por batalla ganada (muertes, o caídas en el modo clásico) | 0,82 | 0,1–0,3 | 0,6–1,2 |
| 19 | Cicatrices por senda ganada | 0,02–1,5 | No aplica (solo por encuentros) | 1–3 |
| 20 | Unidades reclutadas por senda ganada | 0–2 | 1,5–3,5 | 0,5–2 |
| 21 | Batalla del primer ascenso (mediana) | 1 | 3–4 | |
| 22 | Ascensos en el primer acto | 10,0 | 2–4 | |
| 23 | Ascensos por senda ganada | 10–13 | 6–9 | |
| 24 | Rango medio final de las unidades titulares; sendas ganadas con héroe | 4,3; casi todas | 2,8–3,5; 10–30 % | |
| 25 | Unidades desplegadas que no participan (informativo) | 15 % | 10 % como máximo | |
| 26 | Sendas ganadas con al menos 1 plaza comprada; con las 3 | — | 40–70 %; menos del 15 % | |
| 27 | Diferencia de sendas ganadas entre «ancho» y «alto» | — | 10 puntos como máximo | |
| 28 | Provisiones sin gastar al final de una senda ganada | 240–278 | Menos de 40 | |
| 29 | Provisiones gastadas en descansos | 14,9 % | 10–20 % del ingreso | |
| 30 | Días que dura una senda ganada; ganadas antes del plazo | 3,3; 61,6 % | 2,5–3,5; 50–70 % | |
| 31 | Batallas por luz: crepúsculo / día / noche | 38,9 % de noche o en el crepúsculo (con el crepúsculo al 15 % del día) | 35–55 % / 25–45 % / 10–25 % | |
| 32 | Ventaja de luz en élites y jefes (duelo de luz, día frente a noche); ventaja de las compañías crepusculares | 1,3 puntos (medida en otras batallas) | 8–15 puntos; 4–8 puntos | |
| 33 | Efecto de cada ascensión sobre las sendas ganadas | 0 a −3,7 puntos; la 5, ninguno | De −2 a −8 puntos cada una | |
| 34 | Hito de Los Noctámbulos con «nocturno» | 0 % | 5–20 % de sus sendas ganadas | |

Se mantienen sin cambio de objetivo: malos encuentros por senda (1–3), opción de botín más y menos elegida por «codicioso» (ninguna por encima del 45 % ni por debajo del 8 %) y batallas atascadas (menos del 1 %). Se vigila además «Sentencia» con los tres topes de §4.3. Días perfectos por senda ganada pasa a 0,5–1,2. Ninguna plantilla de encuentro debe superar el 30 % de las batallas de su acto ni quedar por debajo del 3 %.

Respecto a la primera redacción cambian los indicadores 1, 2, 5, 6, 8, 9, 10, 11, 12, 14, 18, 19, 20, 31 y 32: no hay retirada, los rivales cuestan menos y las cuatro franjas duran lo mismo.

**Objetivos rebajados en muerte permanente ([[DEC-082]], decisión de Miki del 2026-11-21).** Tras el cierre de R1, los objetivos de la tabla anterior para el modo de muerte permanente quedan así; el modo clásico conserva los suyos y el resto de indicadores no cambia:

| N.º | Indicador | Objetivo en muerte permanente (DEC-082) | Modo clásico (sin cambios) |
|---|---|---|---|
| 1 | Sendas ganadas por «cauto» | 7,5–15 % | 20–35 % |
| 2 | Sendas ganadas por «codicioso» | 7,5–17,5 % | 20–40 % |
| 3 | Sendas ganadas por «aleatorio» | Menos del 1 % | Menos del 2 % |
| 22 | Ascensos en el primer acto | 1,4–2,8 | 2–4 |
| 23 | Ascensos por senda ganada | 4,2–6,3 | 6–9 |
| 24 | Rango medio final de las titulares; sendas ganadas con héroe | 1,96–2,45; 7–21 % | 2,8–3,5; 10–30 % |
| 30 | Días que dura una senda ganada; ganadas antes del plazo | 2,5–3,5; 50–80 % | 2,5–3,5; 50–70 % |

**Indicador 35 ([[DEC-083]], 2026-11-21), en los dos modos:** golpes por baja propia (mediana) 2 o más; bajas propias de un solo golpe, 35 % como máximo (v1: 59 %).

### 8.2 Orden de calibración

```mermaid
flowchart LR
  A[1. Experiencia<br/>21 a 24] --> B[2. Catálogo de rivales<br/>duelos: 15 a 17]
  B --> C[3. Presupuesto y plantillas<br/>5, 6, 10 a 13]
  C --> D[4. Muerte permanente, caídas y reposición<br/>7 a 9, 18 a 20]
  D --> E[5. Plazas y economía<br/>26 a 29]
  E --> F[6. Reloj por tramos y luz<br/>14, 30 a 32]
  F --> G[7. Compañías y ascensiones<br/>1 a 4, 33, 34]
```

Cada paso fija sus números antes de abrir el siguiente; si un paso posterior saca de rango un indicador anterior, se vuelve a él. Los valores de partida de este documento son el punto de inicio de cada barrido.

### 8.3 Lo que debe añadir el simulador

- Por batalla: unidades y coste de cada bando, plantilla, asaltos, UT, tramos gastados, golpes por baja, bajas de un golpe, bando de la primera baja y participación por unidad.
- Por senda: ascensos con su batalla, plazas compradas y tramo de compra, unidades reclutadas, muertes con su parada, provisiones ingresadas, gastadas por concepto y sobrantes.
- Duelo de luz en élites y jefes, y como cociente de derrotas además de puntos de victorias.
- Las políticas «ancho», «alto» y «nocturno».
- El modo (muerte permanente o clásico) como argumento, y el informe en los dos.
- Una opción para sobrescribir valores de `senda.json` desde la línea de órdenes, para barridos sin editar el fichero.

## 9. Decisiones propuestas

No se registran aquí: las registra la sesión principal en `decisions/` si Miki las aprueba.

| ID | Título | Decisión | Razón | Sustituye o modifica |
|---|---|---|---|---|
| DEC-065 | La Senda: reloj por tramos | El reloj cuenta tramos: 40 por día, 10 por franja (alba, día, ocaso y noche). Las marchas gastan 2, 3 o 4; el alto, 3; una batalla, 1 por cada `reloj.utPorTramo` UT (10). Plazo, vigilia y recargo en tramos; el recargo pasa a ser unidades de refuerzo. Las reliquias de tiempo quitan o añaden tramos enteros o cambian `utPorTramo` | Miki encontró lioso el reloj de minutos y decidió el 2026-11-20 el modelo de tramos, que conserva que las UT de combate muevan el reloj. Un tramo equivale a 36 minutos del reloj calibrado y conserva el ritmo de un acto por día | Sustituye a DEC-055 |
| DEC-066 | La Senda: experiencia por participación | «Galón» pasa a «Experiencia». Solo la gana la unidad desplegada que ataca, lanza un hechizo o es atacada. Valores: 10 por batalla, +5 la más valiosa, +5 élite, +10 jefe; umbrales 40, 100, 170 y 260 | Petición directa de Miki. Medido: hoy 10 ascensos en el primer acto y un 15 % de desplegadas sin participar; con la curva, primer ascenso en la batalla 3 | Modifica ESP-008 §6.4 y los valores de DEC-064 |
| DEC-067 | La Senda: catálogo de rivales en el catálogo derivado | Los rivales tienen unidades, armas, hechizos, apoyos y estados propios, definidos en `senda.json` y añadidos al catálogo derivado de cada batalla. El catálogo del juego y `rules-core` no cambian | Miki pidió multitud de variantes para los rivales. El catálogo derivado ya existe y se valida | Amplía DEC-057 |
| DEC-068 | La Senda: plantillas de encuentro, despliegue rival y asaltos | El rival sale de una plantilla (núcleo, relleno, perfil de IA, despliegue, luces, asaltos). Oleadas y fases de jefe son batallas encadenadas en la misma parada, con PV y caídas arrastrados y relevo desde la reserva | Da superioridad numérica, variedad y jefes con fases sin tocar el núcleo | Modifica ESP-008 §5.3; amplía DEC-059 (rivales por luz) |
| DEC-069 | La Senda: plazas de despliegue de pago | El despliegue máximo es el número de plazas: 3 al empezar, hasta 6, a 80, 130 y 200 provisiones, permanentes, en mercados y campamentos (confirmado por Miki el 2026-11-20). Sin unidades temporales | Petición directa de Miki. Medido: una unidad más vale seis ascensos; debe ser la compra cara | Modifica `compania.despliegueMax`; coherente con DEC-060 |
| DEC-070 | La Senda: retirada | **Rechazada por Miki el 2026-11-20; no se registra.** Proponía que perder una batalla normal fuera una retirada con castigo | — | Nada: [[DEC-056]] y [[REQ-075]] se mantienen en ese punto |
| DEC-071 | La Senda: luz v2 | Las cuatro franjas duran lo mismo y el crepúsculo ocupa medio día. Afinidad diurna y nocturna +2/−1, sin efecto en el crepúsculo; crepuscular +1 en el crepúsculo y −1 fuera; plantillas y apoyos rivales por luz en lugar del peso doble; botín nocturno +25 %; el duelo de luz se mide en élites y jefes | Ventaja de luz medida: 1,3 puntos | Modifica valores de DEC-059; su regla no cambia |
| DEC-072 | La Senda: escalado por día y ascensiones discretas | Presupuesto rival 22 + 2 por parada, +5 % por día; mínimo y máximo de unidades por acto; élites × 1,2 y jefes × 1,3 en dos asaltos; siete ascensiones con efectos enteros. Valores para una senda sin retirada | El rival vigente tiene 2 unidades el 89 % de las veces y la ascensión 5 no hace nada | Modifica valores de DEC-064 |
| DEC-073 | La Senda: economía v2 y compañías | Entrenar 8 provisiones por 10 de experiencia; en el modo clásico, caídas al 25 % y malherida bajo el 50 %; vendas al 30 %; Los Cazadores con lancero y druida en la reserva; hito nuevo de Los Noctámbulos | Sobran 240–278 provisiones; 0 muertes; Cazadores 6,7 % | Modifica valores de DEC-064 |
| DEC-074 | La Senda: indicadores de calibración v2 | Los 34 indicadores de ESP-010 §8 sustituyen a los 14 de ESP-008 §14; el objetivo de «cauto» baja a 15–30 %; políticas «ancho», «alto» y «nocturno»; se miden en los dos modos y el principal es el de muerte permanente | Los indicadores v1 no medían número de rivales, letalidad, ascensos ni plazas, y una persona juega mejor que «cauto» | Se registra como propuesta (`status: borrador`); sustituye a DEC-064 al cerrar la calibración de la ronda 3, y hasta entonces DEC-064 sigue vigente |
| DEC-080 | La Senda: muerte permanente por defecto | La senda tiene dos modos, elegibles al empezarla: con muerte permanente (por defecto), la unidad que cae en una batalla ganada muere y deja la compañía; sin ella se aplican las caídas, cicatrices y muerte de DEC-056. Perder una batalla termina la senda en los dos. El modo se guarda con la senda, multiplica la puntuación (× 1,5) y se ve en el inicio, la cabecera, la crónica y el texto para compartir. Con muerte permanente el campamento ofrece un recluta | Decisión de Miki del 2026-11-20: la muerte permanente es seña de identidad del juego. Da valor a la reserva, a los reclutas y a las plazas | Sustituye parcialmente a DEC-056 (su regla de caídas pasa a ser la del modo clásico); modifica REQ-075 |

### 9.1 Contradicciones con decisiones vigentes

| Decisión vigente | Qué contradice | Por qué conviene |
|---|---|---|
| [[DEC-055]] (reloj en minutos y conversión configurable, pedida por Miki el 2026-11-19) | DEC-065 elimina minutos y la conversión como número libre | Miki la encontró liosa al jugar. La idea de que la duración de la batalla mueva el reloj y sea materia de reliquias se conserva en `utPorTramo` |
| [[DEC-056]] (caídas, cicatrices y muerte; «perder una batalla termina la senda») | DEC-080 hace de su regla de caídas el modo clásico y añade la muerte permanente como modo por defecto. «Perder una batalla termina la senda» no cambia | Decisión de Miki (§4.8) |
| [[DEC-064]] (valores vigentes) | DEC-066, 071, 072 y 073 cambian números | Los datos de §1 |
| [[DEC-057]] (catálogo derivado para enseñanzas) | DEC-067 lo usa también para rivales | Ampliación, no contradicción; mismo mecanismo y misma validación |
| [[DEC-059]] (peso doble nocturno) | DEC-068 y DEC-071 lo sustituyen por plantillas por luz | El peso doble no se nota: ventaja de luz 1,3 puntos |
| [[DEC-045]] (ningún evaluador premia esperar o moverse) | Solo si se añaden los evaluadores opcionales de §4.1 | Son opcionales y quedan fuera de la primera entrega |
| [[ESP-008]] §5.3 («el presupuesto no depende de la fuerza del jugador») | Ninguna: se mantiene | Si dependiera, comprar plazas no serviría |
| [[DEC-060]] (provisiones como único recurso) | Ninguna | — |

## 10. Riesgos y preguntas abiertas

### 10.1 Riesgos

| Riesgo | Efecto | Mitigación |
|---|---|---|
| Hay que recalibrar todo a la vez (experiencia, rivales, plazas, muerte permanente, reloj) | Los indicadores se mueven juntos | Orden de calibración de §8.2 |
| Los jugadores automáticos no representan a una persona | Se calibra demasiado fácil o demasiado difícil | Objetivo de «cauto» más bajo; prueba de Miki tras cada bloque; anotar su resultado junto al de «cauto» en la misma semilla |
| El catálogo de rivales es grande | Coste de autoría y de balance | Entregarlo en dos tandas: primero morralla, hondero, bruto, escudero, tirador, portaestandarte y chamán con sus armas; después el resto |
| La IA no sabe usar algunas piezas (hechizos sobre sí misma, ataques preparados contra objetivos que se mueven) | Rivales que no rinden lo que cuestan | Medir cada pieza en duelos antes de usarla en plantillas; retirar la que no rinda |
| Batallas más largas y asaltos alargan la senda | Supera los 50–70 minutos de sesión | Indicador 13; si hace falta, 4 paradas por acto en lugar de 5 (3 etapas en lugar de 4, más el jefe) |
| Más unidades rivales en mapas pequeños | Atascos en el mapa de 10 × 10 | Las plantillas declaran mapas válidos; indicador de batallas atascadas |
| Cuarenta tramos son muchos para verlos a la vez | La cabecera se llena de marcas | La cabecera enseña las 4 franjas y solo los 10 tramos de la franja actual ([[ESP-011]] §5.3); el número de tramos por franja está en datos |
| Sin retirada y con muerte permanente, la senda se hunde por una mala batalla | Sendas ganadas por debajo del objetivo; frustración | Rival al 55–75 % del coste desplegado, pendiente de dificultad (§4.7), reposición en mercado y campamento (§4.8), modo clásico disponible; indicadores 1, 5, 6, 8 y 9 |
| El crepúsculo ocupa medio día | Las compañías crepusculares dominan; las de día y de noche pierden identidad | Afinidades y plantillas de §2.5; indicadores 4, 31 y 32 |
| Sendas guardadas incompatibles | Se pierde la senda en curso | Se borra con un aviso breve (decisión de Miki); el modo está en pruebas |

### 10.2 Preguntas para Miki

Respondidas el 2026-11-20:

| N.º | Pregunta | Respuesta de Miki |
|---|---|---|
| 1 | ¿Perder una batalla normal es una retirada y no el fin? | **No.** Perder una batalla siempre termina la senda (§4.7). Además: modo de muerte permanente, activado por defecto (§4.8) |
| 2 | ¿Cuántas casillas tiene el día? | **40 tramos, 10 por franja**, y las UT de la batalla gastan tramos (§2.3) |
| 3 | ¿Cómo se llama la unidad del reloj? | **Tramo.** Deja de ser sinónimo de «marcha» en el glosario |
| 4 | ¿Qué experiencia se corta? | **La recomendación:** fuera la de las desplegadas que no participan y la del botín a cualquiera; el entrenamiento de pago se mantiene |
| 6 | ¿Empezar con 3 plazas y precios 80, 130 y 200? | **Sí**, permanentes, en mercado y campamento |
| 7 | ¿Mercenario de una batalla? | **No por ahora.** Nada de unidades temporales en v2 (§11) |
| 8 | ¿Los jefes en dos asaltos y algunas batallas con oleadas? | **Sí**, las dos cosas |
| 9 | ¿Puede el rival desplegar fuera de su zona (pinzas, cacerías)? | **Sí**, siempre anunciado en la pantalla previa |
| 11 | ¿Los Cazadores con lancero y el druida en la reserva? | **Sí**, desde la primera batalla |
| 12 | ¿Cuánto debe durar una senda? | **60–80 minutos**, con 5 paradas por acto (las 4 etapas de cada acto y su jefe: lo que ya tienen los datos, `actos[].etapas: 4`) |
| 13 | ¿Las armas y apoyos rivales pasan a enseñanzas del jugador? | **Sí, ya en v2** (§4.9) |
| 14 | ¿Qué pasa con las sendas guardadas con el reloj antiguo? | **Se borran sin más**, con un aviso breve; no se archivan en la crónica |
| 15 | ¿Los desbloqueos y las ascensiones se consiguen también sin muerte permanente? | **Sí**: el modo clásico cuenta igual |
| 10 | ¿«Sentencia» en el jefe final? | No le parece determinante: **pueden llevarla también otras unidades rivales**, con tope por batalla, aviso previo e indicador (§4.3) |

Siguen abiertas, con la opción por defecto que adopta el plan ([[ESP-012]] §3):

| N.º | Pregunta | Recomendación |
|---|---|---|
| 5 | Sin muerte permanente, ¿una unidad que cae habiendo luchado gana experiencia? | Sí |

## 11. Ideas aparcadas

Fuera del alcance de v2 por decisión de Miki (2026-11-20). No están en el plan ([[ESP-012]]) ni en los requisitos.

| Idea | Qué era | Por qué se aparca | Qué haría falta para retomarla |
|---|---|---|---|
| Mercenario (unidad temporal) | Unidad que se contrata por 25 provisiones en un mercado o un campamento para una sola batalla, con su propia plaza de despliegue; no gana experiencia y se va después. También como opción del encuentro «El veterano sin compañía» | Miki no quiere unidades temporales por ahora | Una acción «contratar», una unidad marcada como temporal en la compañía, y decidir cómo convive con la muerte permanente (arriesgar una unidad que no es tuya) |
| Retirada | Perder una batalla normal con castigo y seguir la senda, dos veces como máximo | Rechazada: perder una batalla siempre termina la senda | No se retoma salvo nueva decisión de Miki |
| Reloj de 12 casillas («campanadas») | Una casilla por acción, con batalla larga | Sustituido por los tramos, donde las UT mueven el reloj | — |
| Evaluadores de IA para hechizos sobre sí misma y para avanzar en grupo | Opcionales de §4.1 | Tocan `packages/ai` y [[DEC-045]] | Medir antes si los rivales rinden lo que cuestan sin ellos |
