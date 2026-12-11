---
id: TC-1012
type: test
title: "Zona de peligro con daño en el núcleo: quién llega, cuándo y cuánto"
status: vigente
tags: [test, happy-path, nivel-unitario, exp-ola3, zona-de-peligro, a-09]
relations:
  traces_to: [ESP-011]
  implemented_by: [packages/rules-core/test/amenazas-dano.test.ts, packages/rules-core/src/threats.ts]
  related: [DEC-095, DEC-096]
---

# TC-1012 — Zona de peligro con daño en el núcleo: quién llega, cuándo y cuánto

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest, proyecto rules-core)
- **Historia de usuario o requisito:** [[ESP-011]] (interfaz de combate); ola 3 del análisis de feedback (`okf/plan/ANALISIS-feedback-y-dano.md`: D-5, A-01, A-02, A-09).
- **Datos de prueba:** mapa original con soldado A1 en (5,5) y arquero A2 en (4,5) contra soldado B1 en (5,4) y arquero B2 en (5,7); catálogo v2 y v1.
- **Pasos:** pedir `threatsWithDamage` sobre la casilla de A1, sobre una casilla libre con A1 como defensor hipotético y con v1.
- **Resultado esperado:** mismas amenazas y orden que `threatsAt`; cada una con el golpe de `previewStrike` desde su casilla sobre A1 (con v2, una sola cifra mayor que cero); el defensor hipotético recibe el daño sin que el estado cambie; con v1, banda.
- **Evidencia:** `tests/evidence/<fecha>/TC-1012/` (`amenazas-con-dano.json`, `defensor-hipotetico.json`).
