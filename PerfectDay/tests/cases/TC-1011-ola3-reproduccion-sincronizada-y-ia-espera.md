---
id: TC-1011
type: test
title: "Reproducción sincronizada y la IA local espera a que la vista termine de animar"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, exp-ola3, reproduccion-sincronizada, a-01, a-02]
relations:
  traces_to: [ESP-011]
  implemented_by: [apps/client/test-v2/ola3-feedback.test.ts, apps/client/src/game/reproduccion.ts, apps/client/src/net/LocalConnection.ts]
  related: [DEC-053]
---

# TC-1011 — Reproducción sincronizada y la IA local espera a que la vista termine de animar

- **Tipo:** camino feliz y alternativo
- **Nivel:** unitario (Vitest, proyecto client-v2)
- **Historia de usuario o requisito:** [[ESP-011]] (interfaz de combate); ola 3 del análisis de feedback (`okf/plan/ANALISIS-feedback-y-dano.md`: D-5, A-01, A-02, A-09).
- **Datos de prueba:** primer golpe de una partida de práctica v2 (semilla 5); conexión local IA contra IA con pausa de 500 ms y reloj virtual.
- **Pasos:** avanzar lo mostrado con el evento del golpe y con el estado del lote; un evento imposible; marcar la vista como ocupada en cada lote y avanzar el reloj; repetir sin vista.
- **Resultado esperado:** antes de mostrar el golpe los PV no cambian; tras su evento sí; al terminar el lote lo mostrado es el estado del lote (y cuenta un lote); un evento imposible no rompe nada; con la vista ocupada la IA no juega (ni a los 5 s); al liberarla juega tras su pausa de siempre (500 ms); si nadie avisa, el tope (8 s) la desbloquea; sin vista el ritmo es el de siempre.
- **Evidencia:** `tests/evidence/<fecha>/TC-1011/` (`reproduccion.json`, `ia-espera-a-la-vista.json`).
