---
id: TC-584
type: test
title: "Marchas, descansos, acampar corto y vigilia en tramos"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-049, ESP-012]
  implemented_by: [packages/senda/test/v2-reloj.test.ts]
  related: [DEC-065]
---

# TC-584 — Marchas, descansos, acampar corto y vigilia en tramos

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-049]]
- **Datos de prueba:** Configuración de prueba de 10 tramos por franja, alto de 3 y acampada mínima de 10; 15 sendas al azar con el senda.json real.
- **Pasos:** Marchar a la primera parada; descansar con alto y acampadas desde el tramo 12; cruzar la vigilia con un alto y terminarla acampando; jugar sendas al azar.
- **Resultado esperado:** La marcha gasta marchStretches y arrivals la anuncia con su rival; el alto gasta 3; acampar llega al inicio del alba o del ocaso; una acampada de menos de 10 tramos cuenta como alto y no reinicia la vigilia; vigiliaIniciada y vigiliaTerminada salen; el reloj nunca retrocede y todo avance es un entero positivo.
- **Evidencia:** `tests/evidence/<fecha>/TC-584/` (descansos.json e invariantes.json)
