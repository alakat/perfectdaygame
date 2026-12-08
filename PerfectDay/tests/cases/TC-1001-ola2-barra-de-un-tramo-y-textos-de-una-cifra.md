---
id: TC-1001
type: test
title: "Con daño sin tiradas la barra de vida enseña un solo tramo y los textos una sola cifra"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, exp-ola2, reglas-v2, combate, d-6, d-8]
relations:
  traces_to: [ESP-013, ESP-011]
  implemented_by: [apps/client/test-v2/ola2-interfaz-combate.test.ts, apps/client/src/game/prevision.ts]
  related: [DEC-095, DEC-096, DEC-079]
---

# TC-1001 — Con daño sin tiradas la barra de vida enseña un solo tramo y los textos una sola cifra

- **Tipo:** camino feliz, alternativo
- **Nivel:** unitario (Vitest, proyecto client-v2)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2) y [[ESP-011]] (interfaz); adaptación a v2 de la interfaz de combate de la ola 1 (D-2, D-6, D-8).
- **Datos de prueba:** cliente con PD_REGLAS=v2: lancero contra soldado (no derriba), asesino contra soldado (derriba) y mago con «Proyectil mágico» (puede fallar).
- **Pasos:** pedir la previsión y componer `tramosBarra`, `barrasPrevistas`, `textoImporte`, `textoResultado` y `cifraPrincipal`.
- **Resultado esperado:** PV máximos de la escala de PV (60 para VIT 2); un tramo sólido igual al daño y ninguno rayado; «Quita N PV» y «Lo deja en X PV» o «Lo derriba», sin «entre», «lo normal» ni «Puede derribarlo». Alternativo: el hechizo que puede fallar mantiene el tramo rayado (el daño es fijo, pero el golpe no es seguro). La versión con bandas de las reglas originales la cubren TC-967 y TC-968.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-1001/`.
