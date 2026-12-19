---
id: TC-734
type: test
title: "Compra que ya no alcanza, puesto vacío y descanso largo sin confirmación"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-049, HU-069, ESP-012]
  implemented_by: [tests/e2e/v2-senda-mercado.spec.ts]
  related: [DEC-065, DEC-069, DEC-079, DEC-137]
---

# TC-734 — Compra que ya no alcanza, puesto vacío y descanso largo sin confirmación

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-049]], [[HU-069]]
- **Datos de prueba:** mercado con provisiones = precio de dos artículos sin destinatario − 1 y sin enseñanzas a la venta; senda en el mapa un tramo antes del plazo (`enMapaA(deadline − 1)`).
- **Pasos:** meter los dos artículos y pagar; en la otra senda, pulsar el descanso que pasa del plazo, cancelar y confirmar.
- **Resultado esperado:** el puesto de enseñanzas dice «Hoy no hay»; la cesta avisa «faltan 1 provisiones»; al pagar se compra el primero y la compra se detiene diciéndolo, con el segundo aún en la cesta; el descanso que vence el plazo avisa en rojo con los refuerzos de `deadlineReinforcements` y pide confirmación: «No» no cambia nada y «Descansar igualmente» lo aplica.
- **Evidencia:** `tests/evidence/<fecha>/TC-734/`: `NN-cesta-que-no-alcanza.png`, `NN-compra-detenida.png`, `NN-descanso-que-vence-el-plazo.png`, `NN-confirmar-descanso.png`, `NN-descanso-hecho.png`.
- **Cambio (DEC-137):** el descanso largo ya no avisa de que vence el plazo ni pide «¿Descansar aunque venza el plazo?»: se aplica al pulsarlo.
