---
id: TC-506
type: test
title: "Mapa ramificado: todo el acto, dos llegadas distintas y avanzar por un camino"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-042, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-paradas.spec.ts]
  related: [DEC-054]
---

# TC-506 — Mapa ramificado: todo el acto, dos llegadas distintas y avanzar por un camino

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-042]]
- **Datos de prueba:** senda al inicio (primera semilla con dos paradas elegibles de llegada distinta) y la misma senda tras la primera parada (fase mapa, `visitadas` con la parada de la etapa 1). Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar; comprobar nodos, tipos y caminos del acto; comprobar la llegada de cada elegible; inyectar la senda tras la primera parada; elegir uno de sus caminos pulsando su nodo del SVG; pasar a 390×844.
- **Resultado esperado:** se ven todas las paradas del acto 1 con su tipo y cada camino con sus tramos de marcha; cada elegible enseña su reloj, franja y luz de arrivals() y al menos dos difieren; se avanza por un camino pulsando el nodo elegible del SVG (visitadas y reloj del guardado son los de la llegada) y en 390×844 no hay desplazamiento horizontal.
- **Evidencia:** `tests/evidence/<fecha>/TC-506/`: `01-acto-entero-con-dos-llegadas.png`, `02-caminos-desde-la-primera-parada.png`, `03-parada-alcanzada-por-el-camino.png`.
