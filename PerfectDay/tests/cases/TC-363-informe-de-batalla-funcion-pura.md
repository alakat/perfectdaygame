---
id: TC-363
type: test
title: "El informe de batalla calcula daño, bajas, curación, fallos y unidad más valiosa"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-1, informe-de-batalla]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola1-reto.test.ts]
  related: [DEC-044]
---

# TC-363 — Informe de batalla (función pura)

- **Tipo:** camino feliz y alternativo
- **Nivel:** unitario (Vitest, cliente)
- **Especificación:** [[ESP-007]] (Ola 1, carril B)
- **Datos de prueba:** registro sintético de 10 eventos (golpe, contraataque, golpe sin daño, hechizo fallado, curación, hechizo de daño, estado con tick, dos muertes) y 4 partidas reales simuladas del reto diario.
- **Pasos:** calcular el informe del registro sintético, del registro vacío y de cada partida real.
- **Resultado esperado:** cada unidad tiene el daño infligido y recibido, las bajas, la curación y los fallos esperados; el daño del estado se atribuye a quien golpeó antes; la unidad más valiosa es la de mayor valor (daño + curación + 100 por baja); sin eventos no hay unidad más valiosa; en partidas reales el daño infligido no supera el recibido y el bando ganador tiene unidad más valiosa propia.
- **Evidencia:** `tests/evidence/<fecha>/TC-363/` (JSON con los informes).
