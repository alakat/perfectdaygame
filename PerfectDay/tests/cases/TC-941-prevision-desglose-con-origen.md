---
id: TC-941
type: test
title: "El desglose de la previsión reconstruye el bruto y el impacto, con el origen de cada sumando"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, ola-1, prevision, dano]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [packages/rules-core/test/preview.test.ts, packages/rules-core/src/preview.ts, packages/rules-core/src/formulas.ts, packages/rules-core/src/attrs.ts]
  related: [DEC-095, DEC-048, DEC-079]
---

# TC-941 — El desglose de la previsión reconstruye el bruto y el impacto, con el origen de cada sumando

- **Tipo:** camino feliz y alternativos
- **Nivel:** unitario (Vitest, función pura)
- **Historia de usuario o requisito:** [[ESP-007]], [[HU-033]]; propuesta D-4 (previsión de golpes en el núcleo, DEC-095).
- **Datos de prueba:** 12 escenas al azar (semillas 20..31) y tres escenas fijas: soldado con apoyo ofensivo, estado, reliquia y enseñanza de prueba contra soldado con apoyo defensivo; daga contra RES 6 (daño en el mínimo); bomba de área con caída por distancia.
- **Pasos:** pedir `previewStrike` y sumar los sumandos de cada parte; resolver la misma intención con las tiradas centrales (0,5) y leer `baseDamage`, `hitMod` y `damage` del evento.
- **Resultado esperado:** la suma de los sumandos «bruto» es el `baseDamage` del motor y la de «impacto» su `hitMod`; `central` es el daño del motor y `redondeo(bruto × impacto × escala)`; `ventaja` da la diferencia ATQ − DEF y su efecto; cada apoyo lleva el id del apoyo y la unidad que lo da; cada estado y cada ajuste externo (`fuentes`), su nombre, causa y origen; el arma lleva su procedencia. [alternativo] Con el daño en el mínimo aparece el sumando «Daño mínimo» y la suma sigue cuadrando; con caída por distancia aparece «distancia» en bruto e impacto solo en la unidad alejada; con multiplicadores y suelo en 0, las partes de `explainAttr` suman el atributo efectivo.
- **Evidencia:** `tests/evidence/<fecha>/TC-941/` (JSON) y salida de Vitest en `tests/results/unit.json`.
