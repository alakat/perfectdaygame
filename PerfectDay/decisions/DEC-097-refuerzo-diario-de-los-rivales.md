---
id: DEC-097
type: decision
title: "Refuerzo diario de los rivales: +10 % de vida por día, regla aparte y configurable"
status: vigente
tags: [decision, senda, balance, reloj, nivel-media]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/content/data/senda.json, packages/senda/src/refuerzo.ts, apps/client/src/game/senda/parte.ts]
  related: [DEC-065, DEC-072, DEC-096]
---

# DEC-097 — Refuerzo diario de los rivales: +10 % de vida por día, regla aparte y configurable

```text
ID:            DEC-097
Fecha:         2026-12-08
Nivel:         media
Título:        Refuerzo diario de los rivales: +10 % de vida por día, regla aparte y configurable
Decisión:      En La Senda, cada día del reloj refuerza a los rivales con +10 % de vida,
               lineal (día 1 sin cambio, día 2 +10 %, día 3 +20 %), sumado al +5 % de
               presupuesto por día de DEC-072. Parámetros propios en senda.json
               (rivales.refuerzoDiario: porDia, forma, aplicaA, en, max) y código
               aislado. Se apaga con porDia = 0 o con la pieza p03 del conjunto de
               reglas. El día cuenta al empezar la batalla. Al amanecer, el parte dice
               «Nuevo día, los enemigos son más poderosos» con el refuerzo real.
Razón:         Miki (2026-12-08): el cambio de día no se notaba y es importante; pidió el
               mensaje, un refuerzo inicial del 10 % de vida y la regla aparte «para
               poder cambiarla u optimizarla después». Eligió sumarlo al +5 % de
               presupuesto y crecimiento lineal.
Trazabilidad:  Especificación: okf/plan/ESP-013-nucleo-del-dano-v2.md
               Pendiente: P-03 de okf/plan/PENDIENTES-exp-cartucho.md
               Casos: TC-980..999 (refuerzo), TC-953 (mensaje)
               Código: packages/content/data/senda.json, packages/senda,
               apps/client/src/game/senda/parte.ts (rama perfectday/exp-ola2)
Relacionadas:  [[DEC-065]], [[DEC-072]], [[DEC-096]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
