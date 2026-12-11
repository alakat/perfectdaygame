---
id: DEC-095
type: decision
title: "La previsión de golpes la calcula el núcleo, para cualquier unidad y casilla"
status: vigente
tags: [decision, combate, prevision, nucleo, interfaz, nivel-alta]
relations:
  traces_to: [ESP-011]
  implemented_by: [packages/rules-core/src/preview.ts, packages/rules-core/src/threats.ts, packages/senda/src/fuentes.ts, apps/client/src/game/forecast.ts]
  supersedes: [DEC-048]
  related: [DEC-079, DEC-096]
---

# DEC-095 — La previsión de golpes la calcula el núcleo, para cualquier unidad y casilla

```text
ID:            DEC-095
Fecha:         2026-12-08
Nivel:         alta
Título:        La previsión de golpes la calcula el núcleo, para cualquier unidad y casilla
Decisión:      El núcleo expone previewStrike: para cualquier unidad, acción, objetivo y
               casilla (también hipotética) devuelve daño mínimo, típico (p10–p90,
               mediana y esperado) y máximo, letalidad, PV restantes, contraataque, UT de
               impacto si es preparado, estados que aplica, causa del crítico y un
               desglose con el origen de cada modificador (La Senda añade luz, reliquias,
               aflicciones y enseñanzas con strikeSources). Se calcula ejecutando el
               motor real sobre un estado hipotético, sin duplicar la fórmula.
               threatsAt dice qué rivales alcanzan una casilla y cuándo actúan.
               El pronóstico del cliente pasa a ser un adaptador de previewStrike.
Razón:         Miki (2026-12-08): «es muy opaco predecir el daño de enemigos y amigos».
               El pronóstico del cliente solo servía para la unidad activa con arma y
               objetivo elegidos. Calcularlo en el núcleo cumple DEC-079 y es la base de
               la barra de vida con previsión, el desglose y la intención enemiga.
               Propuesta D-4 de okf/plan/ANALISIS-feedback-y-dano.md, aprobada por Miki.
Trazabilidad:  Especificación: ESP-011; okf/plan/ANALISIS-feedback-y-dano.md
               Casos: TC-940..949, TC-1000..1003
               Código: packages/rules-core/src/preview.ts, threats.ts, formulas.ts
               (explainStrike, critReasons), attrs.ts (attrLayers); packages/senda/src/
               fuentes.ts; apps/client/src/game/forecast.ts (rama perfectday/exp-ola2)
Sustituye a:   DEC-048 en parte (el pronóstico deja de calcularse en el cliente)
Relacionadas:  [[DEC-048]], [[DEC-079]], [[DEC-096]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
