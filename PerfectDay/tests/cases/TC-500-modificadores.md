---
id: TC-500
type: test
title: "Modificadores de batalla"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-043, ESP-009]
  implemented_by: [packages/senda/test/rivals.test.ts]
---

# TC-500 — Modificadores de batalla

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-043]]
- **Datos de prueba:** senda.json real con el modificador fijado en el estado (modificadorSiguiente) y con probModificador 1.
- **Pasos:** entrar en batallas con cada modificador; preparar la batalla.
- **Resultado esperado:** los modificadores tienen ids distintos y los hay de los tres tipos probados; cada kind de EfectoModificador actúa: atributo en su bando y sumado a la afinidad, Barro sin bajar de 1, pvInicial en su bando, refuerzo con la unidad del recargo (morralla) a su rango al final del primer asalto y con el aviso «refuerzos»; con probModificador 1 las batallas lo llevan y los jefes no.
- **Evidencia:** `tests/evidence/<fecha>/TC-500/modificadores.json`.
