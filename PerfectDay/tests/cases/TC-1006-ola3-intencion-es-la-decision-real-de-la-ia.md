---
id: TC-1006
type: test
title: "La intención enemiga es la decisión real de la IA, con el daño previsto por el núcleo"
status: vigente
tags: [test, happy-path, nivel-unitario, exp-ola3, intencion-enemiga, d-5]
relations:
  traces_to: [ESP-011]
  implemented_by: [packages/ai/test/intencion.test.ts, packages/ai/src/intencion.ts, packages/ai/src/index.ts]
  related: [DEC-045, DEC-095, DEC-096]
---

# TC-1006 — La intención enemiga es la decisión real de la IA, con el daño previsto por el núcleo

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest, proyecto ai)
- **Historia de usuario o requisito:** [[ESP-011]] (interfaz de combate); ola 3 del análisis de feedback (`okf/plan/ANALISIS-feedback-y-dano.md`: D-5, A-01, A-02, A-09).
- **Datos de prueba:** catálogo empaquetado con el conjunto v2 (`withRuleset`) y con v1 (catálogo migrado); mapa `original-10x10`; ejércitos espejo (soldado, arquero, mago, goliath, curandero); semillas 3, 5 y 8; los cinco perfiles de IA (DEC-045).
- **Pasos:** jugar partidas IA contra IA; cada vez que una unidad de B va a empezar su activación sin ningún suceso entre medias, calcular `planIntent` con la unidad aún pendiente y compararlo con lo que hace de verdad en esa activación (mover, arma u hechizo y objetivo); `planIntents` sobre un estado con golpes previstos.
- **Resultado esperado:** en todas las comparaciones (≈ 45 por perfil y conjunto) la intención coincide con la decisión real; el daño real cae dentro de la previsión y, con v2, es exactamente la cifra prevista (mínimo = máximo); `planIntents` solo devuelve unidades del bando con IA y en el orden de la pila de activación.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y `tests/evidence/<fecha>/TC-1006/` (`resumen.json`, `intenciones-v2.json`, `intenciones-v1.json`, `planes-v2.json`).
