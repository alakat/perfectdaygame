---
id: TC-410
type: test
title: "Tutorial: lección 3 «La línea de tiempo» jugada sobre el motor"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-2, tutorial]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola2-aprender.test.ts]
  related: [DEC-052]
---

# TC-410 — Tutorial: lección 3 «La línea de tiempo» jugada sobre el motor

- **Tipo:** happy path (con alternativo: esperar en el paso 2 no lo cumple)
- **Nivel:** unitario (Vitest, LocalConnection con la IA en planificador manual)
- **Especificación:** [[ESP-007]] (Ola 2, O2-1, carril G)
- **Datos de prueba:** lección 3 (semilla 303): Soldado A en [3,2] (INI 2) contra Goliath B en [7,2] (INI 1), atributos fijos.
- **Pasos:** esperar; al recuperar el turno, esperar otra vez (no debe avanzar); mover una casilla y terminar; dejar jugar al rival.
- **Resultado esperado:** el paso 1 se cumple al esperar (≤ 4 UT); esperar en el paso 2 no avanza; mover y terminar (≥ 8 UT) lo cumple; el Goliath se activa a continuación (paso 3) y el jugador recupera el mando (paso 4): lección completa.
- **Evidencia:** `tests/evidence/<fecha>/TC-410/leccion-3-activaciones.json`.
