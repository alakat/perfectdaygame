---
id: TC-928
type: test
title: "Lógica de colocación del menú contextual del despliegue"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, exp-cartucho, pendientes]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/test/exp-cartucho-pendientes.test.ts, apps/client/src/ui/senda/menuDespliegue.ts]
  related: [DEC-086]
---

# TC-928 — Lógica de colocación del menú contextual del despliegue

- **Tipo:** camino feliz y alternativos
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]]; pendientes P-01 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** Casillas en pantalla (vértices izquierdo, derecho e inferior) junto al centro, al borde derecho, al borde inferior y fuera del área; áreas visibles de 1200×700, 800×550 desplazada y 100×100.
- **Pasos:** Llamar a `colocarMenuDespliegue` con cada caso.
- **Resultado esperado:** Por defecto el menú arranca a 6 px a la derecha y por debajo del vértice inferior de la casilla; sin sitio a la derecha va a la izquierda; sin sitio abajo sube lo justo (`subido`); nunca se sale del área, y con un área menor que el menú se pega a su esquina.
- **Evidencia:** `tests/evidence/<fecha>/TC-928/*.json` y salida de Vitest en `tests/results/unit.json`.
