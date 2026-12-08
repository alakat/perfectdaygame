---
id: TC-968
type: test
title: "Frase del desglose con sus casos límite, textos del bocadillo y daño del arma en el menú"
status: vigente
tags: [test, happy-path, camino-alternativo, caso-limite, nivel-unitario, exp-ola1, combate, d-8]
relations:
  traces_to: [ESP-011, ESP-007]
  implemented_by: [apps/client/test/exp-ola1-combate.test.ts, apps/client/src/game/prevision.ts, apps/client/src/ui/combate/acciones.ts]
  related: [DEC-095, DEC-079, DEC-048]
---

# TC-968 — Frase del desglose con sus casos límite, textos del bocadillo y daño del arma en el menú

- **Tipo:** camino feliz, alternativos y casos límite
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-007]]; mejora D-8 de la ola 1 de feedback al jugador.
- **Datos de prueba:** desgloses fabricados (arma, atributos, ventaja, apoyo, estado, ajuste de rango, suelo) y previsiones del catálogo real.
- **Pasos:** generar `fraseDesglose` con tres causas, con una cuarta de menos peso y con una de más peso; desde el lado del defensor; con la defensa por delante; con el daño mínimo; sin desglose; con hechizos sin fórmula de golpe (cura, porcentaje, muerte, solo estado) y con un ajuste de La Senda; generar los textos de importe y de resultado; pedir `danoDeAccion` con y sin objetivo señalado, lejos del rival, con un aliado señalado, con una cura y con datos inválidos.
- **Resultado esperado:** la frase es «Espada 3 + tu Fuerza 2 − su Resistencia 2; tu Ataque supera a su Defensa (+30 %); apoyo de Elvira (+20 %)»: la base y, como mucho, tres causas, las de mayor peso; los textos son «Quita entre A y B PV (lo normal: C–D)», «Lo deja en X–Y PV», «Lo derriba» y «Puede derribarlo (N %)»; el acierto solo sale si el hechizo puede fallar; el arma da su daño (físico, mágico o cura) contra la unidad señalada o de referencia y ya no dice «fuerza N»; `prevision.ts` no contiene fórmulas ni resuelve el motor.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-968/`.
