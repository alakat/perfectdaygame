---
id: TC-1000
type: test
title: "El pronóstico dice por qué el golpe es crítico"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, exp-ola2, reglas-v2, combate, d-2, d-8]
relations:
  traces_to: [ESP-013, ESP-011]
  implemented_by: [apps/client/test-v2/ola2-interfaz-combate.test.ts, apps/client/src/game/prevision.ts, apps/client/src/ui/ForecastPanel.tsx, packages/rules-core/src/critico.ts, packages/rules-core/src/preview.ts]
  related: [DEC-095, DEC-096, DEC-079]
---

# TC-1000 — El pronóstico dice por qué el golpe es crítico

- **Tipo:** camino feliz, alternativo
- **Nivel:** unitario (Vitest, proyecto client-v2)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2) y [[ESP-011]] (interfaz); adaptación a v2 de la interfaz de combate de la ola 1 (D-2, D-6, D-8).
- **Datos de prueba:** cliente con PD_REGLAS=v2 y catálogo empaquetado: duelos de unidades base (soldado contra soldado, sin condición y con el objetivo envenenado; arquera con un soldado aliado al lado; goliath con el hacha preparada).
- **Pasos:** pedir `previewStrike` y componer `textoCritico`, `fraseDesglose` y `detalleDesglose`.
- **Resultado esperado:** sin condición la frase no nombra el crítico; con ella empieza por «Crítico: el objetivo está Envenenado», «Crítico: te apoya <nombre>» o «Crítico: ataque preparado», con tres causas como mucho y sin repetir el apoyo; un estado con nombre de sustantivo se dice con «sufre»; el detalle opcional da «Crítico: ×1,5» sin probabilidad y «Resultado: N PV». Las causas y sus nombres salen de `criticoMotivos` del núcleo.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-1000/`.
