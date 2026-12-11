---
id: TC-1342
type: test
title: "Curaciones por acto: «Vendas» y el campamento cuentan y el límite se reserva"
status: vigente
tags: [test, happy-path, exp-ola7, senda-larga]
relations:
  traces_to: [MACRO-SENDA-LARGA, DEC-124]
  implemented_by: [packages/senda/src/curaciones.ts, packages/senda/src/stops.ts, packages/senda/src/run.ts]
  depends_on: [DS-OLA7]
---

# TC-1342 — Curaciones por acto: «Vendas» y el campamento cuentan y el límite se reserva

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Requisito:** [[MACRO-SENDA-LARGA]] (actos tres veces más largos, con menos curación y más encuentros); decisiones [[DEC-124]].
- **Datos de prueba:** senda.json real; botín reducido a «Vendas» (peso 1, una opción) para el primer caso; semillas 1 a 40 para el campamento. Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`).
- **Pasos:** Llegar al primer botín y comprobar la reserva; elegir «Vendas». Llegar a un campamento, descansar y comprobar el contador y la cura de `descansos.campamento.cura`.
- **Resultado esperado:** Con cupo, «Vendas» se ofrece y cuenta una curación; con las usadas más la reserva de campamentos en el máximo, ya no se ofrece. Descansar en un campamento suma una curación y cura lo configurado.
- **Evidencia:** `tests/evidence/<fecha>/TC-1342/`.
