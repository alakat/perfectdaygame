---
id: TC-943
type: test
title: "Previsión de hechizos: daño con fórmula, daño plano, % de VIT, cura, estados y efecto de fallo"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, ola-1, prevision, dano]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [packages/rules-core/test/preview.test.ts, packages/rules-core/src/preview.ts]
  related: [DEC-095, DEC-048, DEC-079]
---

# TC-943 — Previsión de hechizos: daño con fórmula, daño plano, % de VIT, cura, estados y efecto de fallo

- **Tipo:** camino feliz y alternativos
- **Nivel:** unitario (Vitest, función pura)
- **Historia de usuario o requisito:** [[ESP-007]], [[HU-033]]; propuesta D-4 (previsión de golpes en el núcleo, DEC-095).
- **Datos de prueba:** hechicero de prueba (AM 4) con Proyectil Mágico (fallo 0,1), Descarga (plano 0,5 × AM, fallo 0,2 con 10 % de VIT sobre sí), Sangría (25 % de VIT, sin fallo) y Bola de fuego de área; druida con Cura sobre un aliado con 60 PV de daño; mago de prueba con Rayo de área y Pacto (estado o muerte del lanzador); asesino con daga envenenadora.
- **Pasos:** pedir `previewStrike` de cada hechizo y leer objetivo, otros, fallo y desglose.
- **Resultado esperado:** Proyectil: `fallo.probabilidad` 0,1, `objetivo.probabilidad` 0,9, 150..450, sin contraataque, desglose «golpe» con AM y crítico 0. Descarga: 200 PV fijos con probabilidad 0,8 y, al fallar, 20 PV al lanzador (desglose «porcentajeVit»). Sangría: 100 PV, quedan 300. Cura: `cura` true, 60 PV (limitada al daño sufrido), nunca letal. [alternativo] El área alcanza a la unidad vecina y el efecto de fallo recae en el lanzador; el Pacto aplica «Paralizado» con probabilidad 0,5 o mata al lanzador (letal seguro); el arma con estado lo anuncia.
- **Evidencia:** salida de Vitest en `tests/results/unit.json`.
