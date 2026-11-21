---
id: TC-731
type: test
title: "La cesta del mercado: meter y sacar artículos, provisiones − total = resto, y pagar en orden"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-069, ESP-012]
  implemented_by: [tests/e2e/v2-senda-mercado.spec.ts]
  related: [DEC-069, DEC-079]
---

# TC-731 — La cesta del mercado: meter y sacar artículos, provisiones − total = resto, y pagar en orden

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-069]]
- **Datos de prueba:** `enParada("mercado")` con provisiones iguales a la suma de los precios de todos los artículos (muerte permanente); el resultado esperado se calcula con `applyAction`.
- **Pasos:** abrir el mercado; meter una reliquia y un recluta en la cesta; sacar la reliquia y volver a meterla; pagar.
- **Resultado esperado:** los reclutas son el primer puesto y no hay panel de descanso; con la cesta vacía no hay botón de pago; la cesta enseña cantidad, total y «provisiones − total = resto»; meter y sacar no compra nada; al pagar se aplican las dos compras en orden, quedan vendidas y las provisiones y la compañía son las de `applyAction`.
- **Evidencia:** `tests/evidence/<fecha>/TC-731/`: `NN-mercado-con-la-cesta-vacia.png`, `NN-dos-en-la-cesta.png`, `NN-cesta-pagada.png`.
