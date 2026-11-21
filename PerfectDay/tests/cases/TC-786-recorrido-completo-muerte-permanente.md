---
id: TC-786
type: test
title: "Recorrido completo con muerte permanente: inicio, mapa, previa, relevo, botín, ascenso, mercado, campamento, jefe, fin y crónica"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, HU-053, ESP-012]
  implemented_by: [tests/e2e/v2-senda-recorrido.spec.ts]
  related: [DEC-067, DEC-068, DEC-079]
---

# TC-786 — Recorrido completo con muerte permanente: inicio, mapa, previa, relevo, botín, ascenso, mercado, campamento, jefe, fin y crónica

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historias de usuario:** [[HU-052]], [[HU-053]]
- **Datos de prueba:** guardados encadenados construidos con el núcleo en muerte permanente (`muertePermanente: true`): senda nueva desde el inicio con la semilla 20261119 y La Guardia; `anteAsaltos` (jefe del acto 1 con dos asaltos); `enRelevo(anteAsaltos, "u1")`; `enBotinDe("elite")`; `enAscenso()`; `enParada("mercado")`; `enParada("campamento")`; `jefeFinalGanado` (registro de batalla ya ganado contra el jefe del último acto). Crónica con todos los desbloqueos.
- **Pasos:** elegir el modo en el selector y la compañía; seleccionar una parada en el mapa; marchar al jefe con asaltos (previa); relevo; elegir una carta del botín; confirmar un ascenso; comprar en el mercado y salir; descansar en el campamento; retomar la batalla del jefe final y continuar; pulsar «Otra senda».
- **Resultado esperado:** cada pantalla aparece con el sello del modo del recorrido; la senda se crea en ese modo; la caída del relevo está bloqueada («Muerta» o «Caída»); el fin es una victoria con el sello y la puntuación; la crónica anota la senda con su sello.
- **Evidencia:** `tests/evidence/<fecha>/TC-786/`: `NN-inicio.png`, `NN-mapa.png`, `NN-previa.png`, `NN-relevo.png`, `NN-botin.png`, `NN-ascenso.png`, `NN-mercado.png`, `NN-campamento.png`, `NN-jefe-final.png`, `NN-fin.png`, `NN-cronica.png`.
