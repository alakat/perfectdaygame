---
id: TC-728
type: test
title: "Tras ganar, la Experiencia y el botín están en una sola pantalla; el informe va en un desplegable"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-050, HU-068, ESP-012]
  implemented_by: [tests/e2e/v2-senda-botin.spec.ts]
  related: [DEC-066, DEC-079]
---

# TC-728 — Tras ganar, la Experiencia y el botín están en una sola pantalla; el informe va en un desplegable

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-050]], [[HU-068]]
- **Datos de prueba:** `batallaTerminada(ganada y sin caídas)`: senda en batalla con su registro ya terminado (jugado con `playBattle`), que el cliente retoma y resuelve.
- **Pasos:** pulsar «Continuar» en el fin de la partida; leer la Experiencia y el botín; desplegar el informe; recargar y continuar; elegir una carta y continuar.
- **Resultado esperado:** la Experiencia (arriba) y el botín (abajo) están en la misma pantalla, sin «Continuar» propio de «Tras la batalla»; cada tarjeta de Experiencia cumple «lo que tenía + lo ganado = lo que tiene» y su barra vale la Experiencia guardada; el informe está plegado y se despliega; tras recargar, la Experiencia sale de la crónica de la senda y el informe detallado ya no está; al elegir una carta, la senda sale del botín.
- **Evidencia:** `tests/evidence/<fecha>/TC-728/`: `NN-batalla-terminada.png`, `NN-botin-y-experiencia.png`, `NN-informe-desplegado.png`, `NN-botin-tras-recargar.png`, `NN-despues-del-botin.png`.
