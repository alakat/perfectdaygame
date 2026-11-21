---
id: DEC-074
type: decision
title: "La Senda: indicadores de calibración v2"
status: borrador
tags: [decision, roguelite, balance, nivel-media]
relations:
  traces_to: [ESP-010, ESP-012, REQ-082]
  implemented_by: [packages/content/data/senda.json, packages/senda/src/bots, apps/sim/src/senda.ts]
  related: [DEC-064, DEC-082]
---

# DEC-074 — La Senda: indicadores de calibración v2

```text
ID:            DEC-074
Fecha:         2026-11-20
Nivel:         media
Título:        La Senda: indicadores de calibración v2
Decisión:      Los 34 indicadores de ESP-010 §8 sustituyen a los 14 de ESP-008 §14;
               el objetivo de «cauto» baja a 15–30 %; políticas «ancho», «alto» y
               «nocturno»; se miden en los dos modos y el principal es el de muerte
               permanente. Se registra como propuesta: sustituye a DEC-064 al cerrar
               la calibración de la ronda 3, y hasta entonces DEC-064 sigue vigente.
Razón:         Los indicadores v1 no medían número de rivales, letalidad, ascensos ni
               plazas, y una persona juega mejor que «cauto».
Trazabilidad:  Especificación: ESP-010 §8; ESP-012 §9
               Requisitos/HU: REQ-082
               Código: packages/content/data/senda.json, packages/senda/src/bots,
               apps/sim/src/senda.ts
Relacionadas:  [[DEC-064]]
Estado:        propuesta (pasa a vigente al cerrar la calibración de la ronda 3)
```

## Objetivos de calibración (ESP-010 §8.1)

> En el modo de muerte permanente rigen los objetivos rebajados de [[DEC-082]] (2026-11-21) para los indicadores 1, 2, 3, 22, 23, 24 y 30.

Copia de los objetivos de [[ESP-010]] §8.1 en el momento de registrar la decisión. Se miden en la ascensión 0 con las compañías iniciales, 1 000 sendas por jugador automático y compañía. El objetivo se exige en el modo de muerte permanente; la última columna da el del modo clásico cuando difiere. Al cerrar la ronda 3 se completan con los números finales del carril S.

| N.º | Indicador | Objetivo v2 (muerte permanente) | Modo clásico, si difiere |
|---|---|---|---|
| 1 | Sendas ganadas por «cauto» (media de las compañías) | 15–30 % | 20–35 % |
| 2 | Sendas ganadas por «codicioso» | 15–35 % | 20–40 % |
| 3 | Sendas ganadas por «aleatorio» | Menos del 2 % | |
| 4 | Diferencia entre compañías iniciales («cauto») | 12 puntos como máximo | |
| 5 | Batallas normales ganadas («cauto») | 90–96 % | |
| 6 | Élites ganadas / jefes de acto ganados / jefe final ganado | 80–90 % / 75–88 % / 45–65 % | |
| 7 | Parada mediana de la derrota («cauto») | Entre la 8 y la 13 | |
| 8 | Muertes por senda ganada | 1–3 | 0,3–1,0 |
| 9 | Sendas ganadas sin ninguna muerte | 10–30 % de las ganadas | 50–80 % |
| 10 | Unidades rivales por batalla, actos 1 / 2 / 3 | 3–4 / 4–5 / 5–6 | |
| 11 | Batallas con superioridad numérica rival | 35–55 % | |
| 12 | Coste rival entre coste desplegado | 0,55–0,75 | |
| 13 | Duración de la batalla en UT (mediana; percentil 90) | 35–50; 80 como máximo | |
| 14 | Tramos gastados por batalla (mediana; percentil 90) | 3–5; 8 como máximo | |
| 15 | Golpes por baja | 2,2 o más | |
| 16 | Bajas de un solo golpe | 35 % como máximo | |
| 17 | Gana quien causa la primera baja | 65 % como máximo | |
| 18 | Bajas propias por batalla ganada (muertes, o caídas en el modo clásico) | 0,1–0,3 | 0,6–1,2 |
| 19 | Cicatrices por senda ganada | No aplica (solo por encuentros) | 1–3 |
| 20 | Unidades reclutadas por senda ganada | 1,5–3,5 | 0,5–2 |
| 21 | Batalla del primer ascenso (mediana) | 3–4 | |
| 22 | Ascensos en el primer acto | 2–4 | |
| 23 | Ascensos por senda ganada | 6–9 | |
| 24 | Rango medio final de las unidades titulares; sendas ganadas con héroe | 2,8–3,5; 10–30 % | |
| 25 | Unidades desplegadas que no participan (informativo) | 10 % como máximo | |
| 26 | Sendas ganadas con al menos 1 plaza comprada; con las 3 | 40–70 %; menos del 15 % | |
| 27 | Diferencia de sendas ganadas entre «ancho» y «alto» | 10 puntos como máximo | |
| 28 | Provisiones sin gastar al final de una senda ganada | Menos de 40 | |
| 29 | Provisiones gastadas en descansos | 10–20 % del ingreso | |
| 30 | Días que dura una senda ganada; ganadas antes del plazo | 2,5–3,5; 50–70 % | |
| 31 | Batallas por luz: crepúsculo / día / noche | 35–55 % / 25–45 % / 10–25 % | |
| 32 | Ventaja de luz en élites y jefes (duelo de luz, día frente a noche); ventaja de las compañías crepusculares | 8–15 puntos; 4–8 puntos | |
| 33 | Efecto de cada ascensión sobre las sendas ganadas | De −2 a −8 puntos cada una | |
| 34 | Hito de Los Noctámbulos con «nocturno» | 5–20 % de sus sendas ganadas | |

Se mantienen sin cambio de objetivo: malos encuentros por senda (1–3), opción de botín más y menos elegida por «codicioso» (ninguna por encima del 45 % ni por debajo del 8 %) y batallas atascadas (menos del 1 %). Se vigila además «Sentencia» con los tres topes de §4.3. Días perfectos por senda ganada pasa a 0,5–1,2. Ninguna plantilla de encuentro debe superar el 30 % de las batallas de su acto ni quedar por debajo del 3 %.

