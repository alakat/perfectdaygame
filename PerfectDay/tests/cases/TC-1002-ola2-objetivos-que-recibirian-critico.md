---
id: TC-1002
type: test
title: "Al elegir un arma se sabe qué objetivos recibirían crítico"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, exp-ola2, reglas-v2, combate, d-2]
relations:
  traces_to: [ESP-013, ESP-011]
  implemented_by: [apps/client/test-v2/ola2-interfaz-combate.test.ts, apps/client/src/game/prevision.ts, apps/client/src/ui/MatchScreen.tsx]
  related: [DEC-095, DEC-096, DEC-079]
---

# TC-1002 — Al elegir un arma se sabe qué objetivos recibirían crítico

- **Tipo:** camino feliz, alternativo
- **Nivel:** unitario (Vitest, proyecto client-v2)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2) y [[ESP-011]] (interfaz); adaptación a v2 de la interfaz de combate de la ola 1 (D-2, D-6, D-8).
- **Datos de prueba:** cliente con PD_REGLAS=v2: un soldado con dos rivales al alcance, uno envenenado; un goliath con el hacha preparada.
- **Pasos:** llamar a `objetivosCriticos` con las casillas objetivo del arma.
- **Resultado esperado:** sin condición no marca a nadie; con un rival envenenado marca solo a ese, con causa «estado» y su texto; un arma preparada marca a todos sus objetivos con causa «preparado». En pantalla lo comprueban TC-975, TC-978 y TC-1004.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-1002/`.
