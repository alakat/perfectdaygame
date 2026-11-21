---
id: TC-781
type: test
title: "Botones con nombre, iconos decorativos ocultos y avisos de error en una región de alerta"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-099, ESP-012]
  implemented_by: [tests/e2e/v2-senda-accesibilidad.spec.ts]
  related: [DEC-078, DEC-079]
---

# TC-781 — Botones con nombre, iconos decorativos ocultos y avisos de error en una región de alerta

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Requisito:** [[REQ-099]]
- **Datos de prueba:** `nueva()`, `victoriaSegura()` (despliegue), `enParada("mercado")` con las provisiones justo por debajo de un artículo y un guardado inválido (`{basura`).
- **Pasos:** En el mapa, el despliegue y el mercado, recorrer todos los botones de la senda y los iconos de interfaz; en el despliegue, pulsar una casilla de la zona rival; en el mercado, meter en la cesta un artículo que no alcanza; recargar con el guardado inválido.
- **Resultado esperado:** Ningún botón queda sin nombre accesible (texto, `aria-label` o `aria-labelledby`); todo icono sin etiqueta tiene `aria-hidden`; el botón «?» de la leyenda lleva etiqueta; las casillas de la zona propia son botones con `tabindex` y etiqueta «Casilla x,y»; la casilla rechazada, la cesta que no alcanza y el guardado inválido se avisan con `role="alert"`.
- **Evidencia:** `tests/evidence/<fecha>/TC-781/`: `NN-mapa-etiquetas.png`, `NN-despliegue-alerta.png`, `NN-mercado-alerta.png`, `NN-guardado-invalido-alerta.png`.
