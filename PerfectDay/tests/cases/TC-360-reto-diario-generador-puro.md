---
id: TC-360
type: test
title: "El generador del reto diario es puro, determinista y da ejércitos válidos y distintos"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-1, reto-diario]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola1-reto.test.ts]
  related: [DEC-043, DEC-045]
---

# TC-360 — Generador puro del reto diario

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest, cliente)
- **Especificación:** [[ESP-007]] (Ola 1, carril B)
- **Datos de prueba:** catálogo base y los 3 mapas empaquetados; 120 días consecutivos desde el 2026-11-18; 10 partidas IA contra IA.
- **Pasos:** generar el reto de cada día dos veces (con los mapas en otro orden); validar los ejércitos con las reglas del reto; simular 10 retos; construir las opciones de conexión de `?modo=reto&dia=2026-11-20&semilla=5`.
- **Resultado esperado:** mismo día, mismo reto; mapa entre los disponibles; los dos ejércitos válidos para el presupuesto de 80 y de composición distinta; número de reto 1..120; salen todos los mapas y todos los perfiles de IA; las partidas terminan (2026-11-18 gana A, 2026-11-19 gana B); la semilla de la partida es 20261120 aunque la URL pida otra y el rival usa los evaluadores del rival del día.
- **Evidencia:** `tests/evidence/<fecha>/TC-360/` (JSON con los 120 retos y las 10 partidas).
