---
id: DS-OLA7
type: dataset
title: Ola 7 — calibración de la senda larga (12 etapas por acto) con reglas v2
status: vigente
tags: [senda, calibracion, simulador, exp-ola7, balance]
relations:
  traces_to: [MACRO-SENDA-LARGA, PEND-EXP-CARTUCHO, ESP-010, ESP-013]
  implemented_by: [packages/content/data/senda.json, packages/senda/src/bots/informe.ts, apps/sim/src/senda.ts, apps/sim/src/senda-larga.ts, apps/sim/src/asesino.ts, apps/sim/src/estructura.ts]
  related: [DEC-065, DEC-066, DEC-072, DEC-074, DEC-082, DEC-083, DEC-085, DEC-097, DEC-123, DEC-124, DEC-125, DEC-126, DEC-127]
---

# Ola 7 — calibración de la senda larga

Resultados de la recalibración de La Senda tras pasar los actos de 4 a 12 etapas (MACRO-01), con el conjunto de reglas v2. Dataset de los casos TC-1340..TC-1362.

- **Antes:** senda.json de `perfectday/exp-cartucho` @3e933e1 (actos de 4 etapas). Para los indicadores, la columna v2 de ESP-013 (anexo A, 1 000 sendas); para las cifras por acto y el asesino, medido en esta ola con la misma semilla y política.
- **Después:** senda.json de esta rama.
- **Cómo repetirlo:**
  - Indicadores: `pnpm --filter @perfectday/sim senda 150 1 todas 3 2026-12-12 --modo=permanente` (y `2026-12-11 --modo=ambos` para el clásico); informes en `tests/results/senda-balance/`, fuera de git.
  - Cifras por acto: `pnpm --filter @perfectday/sim senda-larga 100 cauto` (antes: `PD_SENDA_JSON=<senda.json de antes>`).
  - Asesino (P-18): `pnpm --filter @perfectday/sim asesino 40 cauto` (y `PD_CLASE=class.soldier` como referencia).
  - Estructura del generador: `pnpm --filter @perfectday/sim estructura 500`.

## 1. Cambios en senda.json (antes → después)

| Ruta | Antes | Después | Por qué |
|---|---|---|---|
| `actos[].etapas` | 4 | 12 | MACRO-01: tres veces más largo ([[DEC-123]]). |
| `generador.pesos` (batalla / élite / encrucijada / campamento / mercado) | 45 / 12 / 18 / 12 / 13 | 40 / 10 / 35 / 4 / 11 | Encrucijadas más frecuentes ([[DEC-123]], alineado con [[DEC-130]]); el campamento lo pone el límite, no el sorteo. |
| `curaciones` (nuevo) | — | máx. 2 por acto; 1 campamento por camino; cuentan campamento y «Vendas» | Límite de curaciones garantizado por el generador ([[DEC-124]], provisional). |
| `descansos.alto.cura` / `descansos.acampar.cura` | 0,35 / 0,75 | 0,20 / 0,45 | Los descansos al raso siguen, pero curan menos ([[DEC-124]]). |
| `descansos.campamento.cura` (nuevo) | (las del raso) | alto 0,50 / acampar 0,90 | La curación de verdad es la del campamento ([[DEC-124]]). |
| `descansos.acampar.costePorUnidad` | 4 | 3 | Hay el triple de noches: el gasto en descansos se quedaba por encima del 20 % del ingreso. |
| `malosEncuentros.maxPorActo` | 2 | 5 | Tope a la escala del acto; la frecuencia la siguen decidiendo la marcha nocturna y la acampada al raso (probabilidades 0,4 y 0,5 sin cambio, [[DEC-130]]). |
| `rivales.escalado` (nuevo) | — | porActo 0 / 15 / 30; porEtapa 0,8 | Curva por acto en vez de +3,4 por parada ([[DEC-125]]). |
| `reglas.d3` › `rivales.presupuestoBase` (v2) | 32 | 22 | Con el triple de batallas, cada una debe ganarse más a menudo ([[DEC-125]], [[DEC-126]]). |
| `rivales.escaladoPorDia` / `refuerzoDiario.porDia` | 0,05 / 0,10 | 0,017 / 0,033 | Un tercio por día: la senda dura unos 8 días en vez de 3 ([[DEC-125]]). |
| `rivales.jefes.rangoExtra`; `mult` de jefes / jefe final | 0; 1,3 / 1,5 | 1; 1,6 / 1,8 | Los jefes se ganaban el 98 % de las veces (la compañía llega más hecha). |
| `reloj.plazo`; ascensión 1 | 140; −10 | 330; −30 | Plazo a la escala de 39 paradas ([[DEC-125]]). Vigilia (40), marchas (2/3/3) y recargo (6 tramos por unidad, máx. 3) no cambian: son por día o por marcha, no por senda. |
| `reloj.diaPerfecto.batallas` | 2 | 5 | Hay unas 3,8 batallas por día; con 2, casi todos los días eran perfectos. |
| `experiencia.umbrales` (2 / 3 / 4 / 5; v2 en `reglas.d3`) | 45 / 145 / 165 / 175 | 120 / 435 / 495 / 525 | Triple de batallas, misma progresión final ([[DEC-125]]). |
| `economia.batalla` / `elite` | 18 / 28 | 8 / 13 | Triple de batallas y de mercados ([[DEC-125]]). |
| `compania.preciosPlaza` | 100 / 160 / 240 | 240 / 340 / 460 | Indicador 26 (antes, el 93 % compraba alguna plaza). |
| `compania.supervivencia.vitFactor` | 1 | 1,3 | Sin él, 5,3 muertes por senda ganada (objetivo 1–3). Ver «Riesgos». |
| `puntuacion.batalla` / `elite` / `diaPerfecto` | 100 / 200 / 250 | 35 / 70 / 100 | Mismo orden de magnitud de puntos con el triple de batallas y días. |
| `desbloqueos` › noctambulos › `minimo` | 11 | 30 | Indicador 34: con 30 batallas, 11 nocturnas las tenía el 100 %. |
| `ajustesUnidad.unit.assassin.FUE` | −1 | −2 | P-18 ([[DEC-127]]). |

## 2. Cifras por acto (jugador «cauto», 100 sendas por compañía inicial, actos completos)

Antes (actos de 4 etapas):

| Acto | Actos completos | Paradas | Combates | Encrucijadas | Malos encuentros | Curaciones (definición vigente) | Curaciones (amplia: campamento, Vendas, descansos al raso) | Presupuesto rival última batalla | Presupuesto rival jefe |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 241 | 5,00 | 3,33 | 0,10 | 0,12 | 0,00 | 0,67 | 41,56 | 59,11 |
| 2 | 137 | 5,00 | 3,32 | 0,12 | 0,90 | 0,00 | 2,23 | 60,57 | 86,51 |
| 3 | 38 | 5,00 | 3,29 | 0,11 | 0,74 | 0,00 | 1,97 | 83,53 | 133,68 |

Sendas ganadas: rango medio final de las vivas 2,70; días 3,09.

Después (actos de 12 etapas):

| Acto | Actos completos | Paradas | Combates | Encrucijadas | Malos encuentros | Curaciones (definición vigente) | Curaciones (amplia: campamento, Vendas, descansos al raso) | Presupuesto rival última batalla | Presupuesto rival jefe |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 246 | 13,00 | 9,91 | 0,80 | 1,15 | 0,23 | 2,74 | 31,56 | 51,43 |
| 2 | 139 | 13,00 | 9,75 | 0,86 | 1,54 | 0,51 | 4,65 | 48,68 | 80,40 |
| 3 | 28 | 13,00 | 9,57 | 1,07 | 1,21 | 0,61 | 4,93 | 67,14 | 124,00 |

Sendas ganadas: rango medio final de las vivas 2,38; días 7,55.


Lectura:

- **Combates por acto:** de 3,3 a 9,8 (jefe incluido). **Encrucijadas por acto:** de 0,1 a 0,8–1,1; por parada, del 2,9 % al 9 % según el generador (`pnpm --filter @perfectday/sim estructura 500`: 1,08 encrucijadas por camino y acto). Los **encuentros** (castigo de la noche) pasan de 0,1–0,9 a 1,2–1,5 por acto porque hay más noches; su probabilidad no cambia ([[DEC-130]]).
- **Curaciones que cuentan** (campamento y «Vendas»): como mucho 2 por acto, garantizado (TC-1340..TC-1343); «cauto» usa 0,2–0,6 por acto porque muchas veces sigue de largo en el campamento. Con la **definición amplia** (también los descansos al raso) salen 2,7–4,9 por acto: si Miki quiere que el límite incluya los descansos, basta con añadir `"descanso"` a `curaciones.cuentan`.
- **Presupuesto rival** al final de cada acto (última batalla / jefe): 31,6 / 51,4 → 48,7 / 80,4 → 67,1 / 124 (antes, 41,6 / 59,1 → 60,6 / 86,5 → 83,5 / 133,7). El final no se dispara: el jefe final queda un 7 % por debajo del de antes.

## 3. P-18: golpes de asesino (jugador «cauto», 40 sendas por compañía inicial)

«Derriba de un golpe» = el daño del golpe es mayor o igual que los PV máximos del objetivo; «letal» = deja al objetivo a 0 PV. Medido sobre golpes reales de sendas jugadas (`apps/sim/src/asesino.ts`).

| Atacante | Golpes (antes → después) | Derriban de un golpe | Ídem, solo golpes sin crítico | Letales |
|---|---|---|---|---|
| Asesino propio | 866 → 1369 | 43,6 % → 29,8 % | 50,1 % → 36,2 % | 57,9 % → 46,5 % |
| Asesinos rivales (todos) | 530 → 1419 | 3,4 % → 0,1 % | 3,7 % → 0,0 % | 8,1 % → 3,2 % |
| Asesino propio contra objetivos de 30 PV o menos | 203 → 256 | 83,3 % → 75,4 % | 83,8 % → 77,9 % | 83,7 % → 79,7 % |
| Asesino propio contra objetivos de más de 30 PV | 663 → 1113 | 31,5 % → 19,3 % | 36,9 % → 22,5 % | 49,9 % → 38,8 % |
| Asesinos rivales contra objetivos de más de 30 PV | 519 → 1419 | 2,5 % → 0,1 % | 2,4 % → 0,0 % | 7,3 % → 3,2 % |
| Asesino del catálogo como rival | 88 → 180 | 20,5 % → 1,1 % | 19,7 % → 0,0 % | 36,4 % → 17,2 % |
| Acechador (rival) | 227 → 660 | 0,0 % → 0,0 % | 0,0 % → 0,0 % | 1,8 % → 1,1 % |
| Hostigador (rival) | 215 → 579 | 0,0 % → 0,0 % | 0,0 % → 0,0 % | 3,3 % → 1,4 % |

Referencia (después), soldado propio: todos los golpes: derriba de un golpe 32,6 %, sin crítico 31,1 %, letales 59,0 %; objetivo de más de 30 PV: derriba de un golpe 26,4 %, sin crítico 24,6 %, letales 55,1 %.

Lectura: con un punto menos de FUE en La Senda ([[DEC-127]]), los asesinos rivales ya solo derriban de un golpe con crítico (0 % sin crítico contra objetivos de más de 30 PV; el asesino del catálogo como rival baja del 20,5 % al 1,1 %). El asesino propio baja del 43,6 % al 29,8 % y, contra objetivos de más de 30 PV sin crítico, del 36,9 % al 22,5 %: queda como el soldado (24,6 %). Lo que sigue derribando de un golpe son sobre todo los rivales de 30 PV (VIT 1 con v2: morralla, tiradores, acechadores), que cualquier unidad derriba de un golpe; y los asesinos ya ascendidos. Objetivo de P-18 cumplido para el rival y a medias para el propio: ver opciones en el apartado 5.


## 4. Indicadores de ESP-010 con reglas v2

Objetivo (ola 7): el de ESP-010 y DEC-082/083; los marcados «reescalado» son los de [[DEC-126]] (pendiente de Miki), que multiplican por la longitud los que dependen de ella. «Antes» da el objetivo de antes y el valor v2 de ESP-013 (actos de 4 etapas, 1 000 sendas). Después: 150 sendas por política y compañía, ronda 3.

### Modo de muerte permanente (ejecución 2026-12-12)

| N.º | Indicador | Objetivo (ola 7) | Antes: objetivo; v2 con actos de 4 etapas (ESP-013) | Después (ola 7) | ¿Cumple? |
|---|---|---|---|---|---|
| 1 | Sendas ganadas por «cauto» (media de las compañías) | 7,5–15 % | 7,5–15 %; 10,6 % | 9,3 % | cumple |
| 2 | Sendas ganadas por «codicioso» (media de las compañías) | 7,5–17,5 % | 7,5–17,5 %; 9,3 % | 21,3 % | no cumple |
| 3 | Sendas ganadas por «aleatorio» (media de las compañías) | Menos del 1 % | Menos del 1 %; 0 % | 0 % | cumple |
| 4 | Diferencia de sendas ganadas entre compañías iniciales («cauto») | 12 puntos como máximo | 12 puntos como máximo; 3,2 puntos | 11,4 puntos | cumple |
| 5 | Batallas normales ganadas | 95–98 % (reescalado, DEC-126) | 90–96 %; 88,4 % | 95,7 % | cumple |
| 6 | Élites ganadas / jefes de acto ganados / jefe final ganado | 90–97 % / 75–88 % / 45–65 % (reescalado, DEC-126) | 80–90 % / 75–88 % / 45–65 %; 85,5 % / 85,4 % / 47,4 % | 91,1 % / 94,7 % / 70 % | no cumple |
| 7 | Parada mediana de la derrota | Entre la 21 y la 34 (reescalado, DEC-126) | Entre la 8 y la 13; 9 | 22 | cumple |
| 8 | Muertes por senda ganada | 1–3 | 1–3; 2,64 | 2,45 | cumple |
| 9 | Sendas ganadas sin ninguna muerte (% de las ganadas) | 10–30 % | 10–30 %; 8,8 % | 11,9 % | cumple |
| 10 | Unidades rivales por batalla, actos 1 / 2 / 3 | 3–4 / 4–5 / 5–6 | 3–4 / 4–5 / 5–6; 2,69 / 3,7 / 4,04 | 2,28 / 3,32 / 3,61 | no cumple |
| 11 | Batallas con superioridad numérica rival | 35–55 % | 35–55 %; 53,4 % | 32 % | no cumple |
| 12 | Coste rival entre coste desplegado | 0,55–0,75 | 0,55–0,75; 1,08 | 0,92 | no cumple |
| 13 | Duración de la batalla en UT (mediana; percentil 90) | 35–50; 80 como máximo | 35–50; 80 como máximo; 55; 122 | 43; 96 | no cumple |
| 14 | Tramos gastados por batalla ganada (mediana; percentil 90) | 3–5; 8 como máximo | 3–5; 8 como máximo; 3; 7 | 2; 6 | no cumple |
| 15 | Golpes por baja | 2,2 o más | 2,2 o más; 2,82 | 2,86 | cumple |
| 16 | Bajas de un solo golpe | 35 % como máximo | 35 % como máximo; 32,4 % | 30,3 % | cumple |
| 17 | Gana quien causa la primera baja | 65 % como máximo | 65 % como máximo; 87,2 % | 94,1 % | no cumple |
| 18 | Bajas propias por batalla ganada (muertes, o caídas en el modo clásico) | 0,04–0,12 (reescalado, DEC-126) | 0,1–0,3; 0,33 | 0,14 | no cumple |
| 19 | Cicatrices por senda ganada | No aplica (solo por encuentros) | No aplica (solo por encuentros); 0,02 | 0,29 | sin objetivo |
| 20 | Unidades reclutadas por senda ganada | 1,5–3,5 | 1,5–3,5; 2,05 | 2,1 | cumple |
| 21 | Batalla del primer ascenso (mediana, sendas que pasan el primer acto) | 3–4 | 3–4; 3 | 7 | no cumple |
| 22 | Ascensos en el primer acto (sendas que lo pasan) | 1,4–2,8 | 1,4–2,8; 1,53 | 1,51 | cumple |
| 23 | Ascensos por senda ganada | 4,2–6,3 | 4,2–6,3; 4,7 | 4,5 | cumple |
| 24 | Rango medio final de las unidades titulares; sendas ganadas con héroe | 1,96–2,45; 7–21 % | 1,96–2,45; 7–21 %; 2,67; 31,9 % | 2,41; 19 % | cumple |
| 25 | Unidades desplegadas que no participan (informativo) | 10 % como máximo | 10 % como máximo; 4,2 % | 5,4 % | cumple |
| 26 | Sendas ganadas con al menos 1 plaza comprada; con las 3 | 40–70 %; menos del 15 % | 40–70 %; menos del 15 %; 92,7 %; 0 % | 59,5 %; 0 % | cumple |
| 27 | Diferencia de sendas ganadas entre «ancho» y «alto» | 10 puntos como máximo | 10 puntos como máximo; 11,3 puntos | 7,6 puntos | cumple |
| 28 | Provisiones sin gastar al final de una senda ganada | Menos de 40 | Menos de 40; 143,09 | 183,64 | no cumple |
| 29 | Provisiones gastadas en descansos (% del ingreso) | 10–20 % | 10–20 %; 11,2 % | 18,4 % | cumple |
| 30 | Días que dura una senda ganada; ganadas antes del plazo | 6,5–9 días; 50–80 % (reescalado, DEC-126) | 2,5–3,5 días; 50–80 %; 2,96 días; 76,3 % | 7,85 días; 61,9 % | cumple |
| 31 | Batallas por luz: crepúsculo / día / noche | 35–55 % / 25–45 % / 10–25 % | 35–55 % / 25–45 % / 10–25 %; 64,4 % / 26,9 % / 8,7 % | 62,4 % / 24,1 % / 13,5 % | no cumple |
| 32 | Ventaja de luz en élites y jefes (duelo de luz); ventaja de las compañías crepusculares | 8–15 puntos; 4–8 puntos | 8–15 puntos; 4–8 puntos; 8 puntos; 4,5 puntos | 7,1 puntos; 3,8 puntos | no cumple |
| 33 | Efecto de cada ascensión sobre las sendas ganadas (de la 1 a la 7, frente a la anterior) | De −2 a −8 puntos cada una | De −2 a −8 puntos cada una; 1,3 / -4,7 / -3,1 / -1,3 / -1,6 / -0,1 / -0,3 puntos | -1,5 / -3,3 / -1,2 / -0,6 / -1,1 / -0,5 / 0 puntos | no cumple |
| 34 | Hito de Los Noctámbulos con «nocturno» (% de sus sendas ganadas) | 5–20 % | 5–20 %; 26,4 % | 40 % | no cumple |
| 35 | Golpes por baja propia (mediana); bajas propias de un solo golpe | 2 o más; 35 % como máximo | 2 o más; 35 % como máximo; 3; 20,9 % | 3; 16,1 % | cumple |

Cumplen 19 de 34 con objetivo.

| Dato vigilado | Objetivo | Medido | ¿Cumple? |
|---|---|---|---|
| Paradas recorridas por senda ganada («cauto») | — | 39 | — |
| Batallas por senda ganada («cauto») | — | 29,43 | — |
| UT de batalla totales por senda ganada («cauto») | — | 1540,5 | — |
| Batallas atascadas (todas las políticas) | Menos del 1 % | 0 % | cumple |
| Malos encuentros por senda («cauto») | — | 2,49 | — |
| Combates por acto en las sendas ganadas («cauto») | — | 9,81 | — |
| Encrucijadas por acto en las sendas ganadas («cauto») | — | 0,87 | — |
| Malos encuentros por acto en las sendas ganadas («cauto») | — | 1,14 | — |
| Curaciones que cuentan por acto en las sendas ganadas («cauto») | 2 como máximo | 0,38 | cumple |
| Días perfectos por senda ganada («cauto») | 1,3–3,1 | 2,6 | cumple |
| Reparto de plantillas de encuentro por acto y tipo (máx.; mín.) | Ninguna por encima del 30 % ni por debajo del 3 % | máx. elite_furia (acto 2) 29,1 % · mín. elite_sereno (acto 2) 1,1 % | no cumple |
| Batallas con alguna portadora de «Sentencia» | 15 % como máximo | 1,7 % | cumple |
| Muertes por «Sentencia» (% de las muertes) | 10 % como máximo | 1,5 % | cumple |
| Batallas perdidas en las que «Sentencia» causó la primera baja (% de las derrotas) | 5 % como máximo | 0 % | cumple |
| Enseñanzas de rival: elegidas sobre ofrecidas, por pieza (máx.; mín.) | Ninguna por encima del 35 % ni por debajo del 5 % | máx. support.rival_tambor_de_guerra 77 % (261 de 339) · mín. spell.rival_marchitar 39,2 % (29 de 74) | no cumple |
| Ventaja de las sendas con alguna enseñanza de rival (puntos de sendas ganadas) | 8 puntos como máximo | 10,4 puntos (con: 10,4 %; sin: 0 %) | no cumple |
| Opción de botín más y menos elegida por «codicioso» | Ninguna por encima del 45 % ni por debajo del 8 % | máx. provisiones 54,3 % · mín. vendas 3,1 % | no cumple |

Sendas con error: 0. Batallas atascadas: 0.

### Modo clásico (ejecución 2026-12-11; ver apartado 5)

| N.º | Indicador | Objetivo (ola 7) | Antes: objetivo; v2 con actos de 4 etapas (ESP-013) | Después (ola 7) | ¿Cumple? |
|---|---|---|---|---|---|
| 1 | Sendas ganadas por «cauto» (media de las compañías) | 20–35 % | 20–35 %; 23,6 % | 21,4 % | cumple |
| 2 | Sendas ganadas por «codicioso» (media de las compañías) | 20–40 % | 20–40 %; 17,5 % | 32,9 % | cumple |
| 3 | Sendas ganadas por «aleatorio» (media de las compañías) | Menos del 2 % | Menos del 2 %; 0 % | 0 % | cumple |
| 4 | Diferencia de sendas ganadas entre compañías iniciales («cauto») | 12 puntos como máximo | 12 puntos como máximo; 7,1 puntos | 10 puntos | cumple |
| 5 | Batallas normales ganadas | 95–98 % (reescalado, DEC-126) | 90–96 %; 92,4 % | 97,1 % | cumple |
| 6 | Élites ganadas / jefes de acto ganados / jefe final ganado | 90–97 % / 75–88 % / 45–65 % (reescalado, DEC-126) | 80–90 % / 75–88 % / 45–65 %; 85,7 % / 91,6 % / 58,5 % | 96 % / 94,9 % / 66,2 % | no cumple |
| 7 | Parada mediana de la derrota | Entre la 21 y la 34 (reescalado, DEC-126) | Entre la 8 y la 13; 11 | 29 | cumple |
| 8 | Muertes por senda ganada | 0,3–1,0 | 0,3–1,0; 0,01 | 0,05 | no cumple |
| 9 | Sendas ganadas sin ninguna muerte (% de las ganadas) | 50–80 % | 50–80 %; 98,7 % | 94,8 % | no cumple |
| 10 | Unidades rivales por batalla, actos 1 / 2 / 3 | 3–4 / 4–5 / 5–6 | 3–4 / 4–5 / 5–6; 2,68 / 3,67 / 3,96 | 2,26 / 3,31 / 3,72 | no cumple |
| 11 | Batallas con superioridad numérica rival | 35–55 % | 35–55 %; 50,8 % | 30,9 % | no cumple |
| 12 | Coste rival entre coste desplegado | 0,55–0,75 | 0,55–0,75; 0,95 | 0,85 | no cumple |
| 13 | Duración de la batalla en UT (mediana; percentil 90) | 35–50; 80 como máximo | 35–50; 80 como máximo; 56; 120 | 44; 98 | no cumple |
| 14 | Tramos gastados por batalla ganada (mediana; percentil 90) | 3–5; 8 como máximo | 3–5; 8 como máximo; 3; 7 | 2; 6 | no cumple |
| 15 | Golpes por baja | 2,2 o más | 2,2 o más; 2,75 | 2,92 | cumple |
| 16 | Bajas de un solo golpe | 35 % como máximo | 35 % como máximo; 32,6 % | 28,7 % | cumple |
| 17 | Gana quien causa la primera baja | 65 % como máximo | 65 % como máximo; 89,2 % | 94,6 % | no cumple |
| 18 | Bajas propias por batalla ganada (muertes, o caídas en el modo clásico) | 0,2–0,45 (reescalado, DEC-126) | 0,6–1,2; 0,4 | 0,2 | cumple |
| 19 | Cicatrices por senda ganada | 1–3 | 1–3; 0,99 | 1,67 | cumple |
| 20 | Unidades reclutadas por senda ganada | 0,5–2 | 0,5–2; 0,55 | 0,7 | cumple |
| 21 | Batalla del primer ascenso (mediana, sendas que pasan el primer acto) | 3–4 | 3–4; 3 | 7 | no cumple |
| 22 | Ascensos en el primer acto (sendas que lo pasan) | 2–4 | 2–4; 1,96 | 1,69 | no cumple |
| 23 | Ascensos por senda ganada | 6–9 | 6–9; 5,5 | 4,6 | no cumple |
| 24 | Rango medio final de las unidades titulares; sendas ganadas con héroe | 2,8–3,5; 10–30 % | 2,8–3,5; 10–30 %; 2,53; 46,6 % | 2,27; 19,8 % | no cumple |
| 25 | Unidades desplegadas que no participan (informativo) | 10 % como máximo | 10 % como máximo; 4 % | 5,5 % | cumple |
| 26 | Sendas ganadas con al menos 1 plaza comprada; con las 3 | 40–70 %; menos del 15 % | 40–70 %; menos del 15 %; 84,6 %; 0 % | 44,8 %; 0 % | cumple |
| 27 | Diferencia de sendas ganadas entre «ancho» y «alto» | 10 puntos como máximo | 10 puntos como máximo; 20,5 puntos | 14,4 puntos | no cumple |
| 28 | Provisiones sin gastar al final de una senda ganada | Menos de 40 | Menos de 40; 164,09 | 199,54 | no cumple |
| 29 | Provisiones gastadas en descansos (% del ingreso) | 10–20 % | 10–20 %; 15,1 % | 23,8 % | no cumple |
| 30 | Días que dura una senda ganada; ganadas antes del plazo | 6,5–9 días; 50–70 % (reescalado, DEC-126) | 2,5–3,5 días; 50–70 %; 3,06 días; 71 % | 8,33 días; 53,1 % | cumple |
| 31 | Batallas por luz: crepúsculo / día / noche | 35–55 % / 25–45 % / 10–25 % | 35–55 % / 25–45 % / 10–25 %; 63,2 % / 24,6 % / 12,2 % | 61,6 % / 23,1 % / 15,3 % | no cumple |
| 32 | Ventaja de luz en élites y jefes (duelo de luz); ventaja de las compañías crepusculares | 8–15 puntos; 4–8 puntos | 8–15 puntos; 4–8 puntos; 7,1 puntos; 1,7 puntos | 5,7 puntos; 6,6 puntos | no cumple |
| 33 | Efecto de cada ascensión sobre las sendas ganadas (de la 1 a la 7, frente a la anterior) | De −2 a −8 puntos cada una | De −2 a −8 puntos cada una; 2,4 / -8,8 / -1,8 / -3,7 / -5,9 / -1,6 / -0,2 puntos | -2,5 / -6,4 / -3,1 / -1 / -4 / -1,7 / 0 puntos | no cumple |
| 34 | Hito de Los Noctámbulos con «nocturno» (% de sus sendas ganadas) | 5–20 % | 5–20 %; 35,1 % | 27,8 % | no cumple |
| 35 | Golpes por baja propia (mediana); bajas propias de un solo golpe | 2 o más; 35 % como máximo | 2 o más; 35 % como máximo; 3; 23,8 % | 3; 18,9 % | cumple |

Cumplen 15 de 35 con objetivo.

| Dato vigilado | Objetivo | Medido | ¿Cumple? |
|---|---|---|---|
| Paradas recorridas por senda ganada («cauto») | — | 39 | — |
| Batallas por senda ganada («cauto») | — | 29,45 | — |
| UT de batalla totales por senda ganada («cauto») | — | 1620,38 | — |
| Batallas atascadas (todas las políticas) | Menos del 1 % | 0 % | cumple |
| Malos encuentros por senda («cauto») | 12–18 | 6,11 | no cumple |
| Combates por acto en las sendas ganadas («cauto») | — | 9,82 | — |
| Encrucijadas por acto en las sendas ganadas («cauto») | — | 0,92 | — |
| Malos encuentros por acto en las sendas ganadas («cauto») | — | 2,56 | — |
| Curaciones que cuentan por acto en las sendas ganadas («cauto») | 2 como máximo | 0,49 | cumple |
| Días perfectos por senda ganada («cauto») | 1,3–3,1 | 2,14 | cumple |
| Reparto de plantillas de encuentro por acto y tipo (máx.; mín.) | Ninguna por encima del 30 % ni por debajo del 3 % | máx. elite_hechicera (acto 1) 28,8 % · mín. atrincherados (acto 2) 1,4 % | no cumple |
| Batallas con alguna portadora de «Sentencia» | 15 % como máximo | 2,5 % | cumple |
| Muertes por «Sentencia» (% de las muertes) | 10 % como máximo | 97,2 % | no cumple |
| Batallas perdidas en las que «Sentencia» causó la primera baja (% de las derrotas) | 5 % como máximo | 0 % | cumple |
| Enseñanzas de rival: elegidas sobre ofrecidas, por pieza (máx.; mín.) | Ninguna por encima del 35 % ni por debajo del 5 % | máx. support.rival_falange 75,7 % (948 de 1252) · mín. spell.rival_marchitar 38,3 % (41 de 107) | no cumple |
| Ventaja de las sendas con alguna enseñanza de rival (puntos de sendas ganadas) | 8 puntos como máximo | 22,6 puntos (con: 22,6 %; sin: 0 %) | no cumple |
| Opción de botín más y menos elegida por «codicioso» | Ninguna por encima del 45 % ni por debajo del 8 % | máx. provisiones 51,3 % · mín. vendas 3,6 % | no cumple |

Sendas con error: 0. Batallas atascadas: 2.

## 5. Lo que no cumple y opciones para Miki

Muerte permanente: cumplen 19 de 34 (con actos de 4 etapas, ESP-013: 20 de 35). Clásico: 15 de 35 (antes, 14). Siguen fuera de rango, con valores parecidos a los de antes, las desviaciones que Miki ya aceptó en DEC-074 (10, 11, 12, 13, 17, 28, 31 y 33). Las que importan para esta ola:

| N.º | Valor | Por qué | Opciones |
|---|---|---|---|
| 2 | «codicioso» gana el 21,3 % (máx. 17,5 %) mientras «cauto» gana el 9,3 % | En una senda tres veces más larga pesan más las élites, el botín y el mercado, que «codicioso» aprovecha y «cauto» evita. | (a) Aceptar: premia jugar con ambición. (b) Élites del primer acto más caras (`mult` 1,2 → 1,35). (c) Menos provisiones por élite (13 → 10). |
| 6 | Jefes de acto 94,7 % (75–88 %); jefe final 70 % (45–65 %) | La compañía llega al jefe tras el campamento de la última etapa (regla 2 del generador) y más hecha. | (a) Subir otra vez el `mult` de los jefes (1,6 → 1,8; final 1,8 → 2,0). (b) Sacar el campamento obligatorio de la última etapa (regla 2). |
| 18 | 0,14 bajas por batalla ganada (objetivo reescalado 0,04–0,12) | Por senda se cumple (8: 2,45 muertes por senda ganada). | Aceptar o volver al objetivo por senda (el 8) y dejar el 18 como informativo. |
| 21 | Primer ascenso en la batalla 7 (3–4) | Umbral del rango 2 en 120 para que el 22–24 cumplan con el triple de batallas. | (a) Reescalar el 21 a 7–10 (hoy, la mitad del acto 1). (b) Umbral 2 a 60: primer ascenso antes, pero sube el 24. |
| 34 | Hito de Los Noctámbulos: 40 % (5–20 %) | Muestra pequeña (20 sendas ganadas por «nocturno»); en la ejecución anterior con 150 sendas salió 12,5 %. | Subir el mínimo de 30 a 31 o medir con 1 000 sendas. |
| 32 | 7,1 y 3,8 puntos (8–15; 4–8) | Por poco; con 4 etapas, 8 y 4,5. | Medir con más sendas antes de tocar la luz. |

Clásico (medido en la ejecución de 2026-12-11, con la probabilidad de encuentro al marchar de noche y al acampar al raso en 0,9; después se volvió a 0,4 y 0,5 por [[DEC-130]]; las cifras del clásico pueden bajar algo de dificultad): no cumplen 8 y 9 (casi no hay muertes en clásico), 22–24 (progresión del clásico, más lenta que su objetivo), 27 (14,4 puntos entre «ancho» y «alto») y 29 (23,8 % del ingreso en descansos).

Encuentros: MACRO-01 pedía 4–6 por acto. Con [[DEC-130]] (los encuentros son el castigo de la noche) no se fuerzan: siguen saliendo solo al marchar de noche o acampar al raso, con su probabilidad de antes (0,4 y 0,5) y un tope de 5 por acto. «Cauto» tiene 1,1 por acto (antes, 0,5). Lo que se hace mucho más frecuente es la encrucijada.

## 6. Riesgos

- **Supervivencia de la compañía en v2** (`vitFactor` 1,3): DEC-096 quitó «la muleta» de la VIT mínima en v2; esto vuelve a dar PV extra a la compañía (no a los rivales), por el factor de DEC-083 y no por la VIT mínima. Sin él, 5,3 muertes por senda ganada. Alternativa sin factor: bajar más el presupuesto rival (más batallas fáciles, menos unidades rivales: empeora 10–12).
- **Calibración con jugadores automáticos:** «cauto» casi no descansa en el campamento (0,4 curaciones por acto); una persona usará más el campamento.
- **Muestras:** 150 sendas por grupo en vez de 1 000 (cada senda larga cuesta el triple); los indicadores de pocas sendas ganadas (6, 32, 34) tienen ruido.
