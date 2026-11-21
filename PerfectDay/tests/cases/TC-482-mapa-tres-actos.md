---
id: TC-482
type: test
title: "Mapa ramificado de tres actos con marchas"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda]
relations:
  traces_to: [HU-042, ESP-009, ESP-012]
  implemented_by: [packages/senda/test/map.test.ts]
---

# TC-482 — Mapa ramificado de tres actos con marchas

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario:** [[HU-042]]
- **Datos de prueba:** senda.json real; semillas 1 a 1 000 (La Guardia); una senda al azar (semilla 21) ganando las batallas con un resultado fabricado, con días cortos de prueba (2 tramos por franja, marchaMin 1).
- **Pasos:** generar el mapa de cada semilla y comprobar estructura y reglas; recorrer una senda al azar hasta el final.
- **Resultado esperado:** las cinco reglas de ESP-008 §5.2 se cumplen en las 1 000 semillas (la élite cuenta como batalla), entre 2 y 3 paradas por etapa, caminos a 1 o 2 paradas contiguas, toda parada alcanzable y con camino al jefe, toda marcha (en tramos) entre reloj.marchas; la senda recorre los tres actos, entra en cada acto por la etapa 1 tras el jefe anterior, hay botín tras el jefe y el reloj pasa del día 1 (clockParts coherente con el día de 8 tramos).
- **Evidencia:** `tests/evidence/<fecha>/TC-482/tipos-1000-semillas.json`, `tests/evidence/<fecha>/TC-482/mapa-semilla-1.json`, `tests/evidence/<fecha>/TC-482/recorrido-tres-actos.json`.
