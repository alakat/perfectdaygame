---
id: TC-775
type: test
title: "Enseñanzas de rival: vistas, trofeo y botín"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-068, REQ-078, ESP-012]
  implemented_by: [packages/senda/test/v2-r3-ensenanzas-rival.test.ts]
  related: [DEC-057]
---

# TC-775 — Enseñanzas de rival: vistas, trofeo y botín

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-068]]
- **Datos de prueba:** senda.json con `rivales.ensenables`; rivales de prueba con escudero, hostigador y chamán; configuraciones con `ensenanzaDeRival.probBotin` 1 y 0; semillas 1 a 200 hasta la primera cuyo primer rival lleva una enseñable.
- **Pasos:** `rivalTeachings` de un rival; ganar una parada; `lootOffer` de élite, jefe y batalla con candidatas; elegir el trofeo en la fase de botín.
- **Resultado esperado:** las candidatas son las enseñables del rival, sin repetir y con su portador; al ganar, pasan a `ensenanzasVistas`; élite y jefe ofrecen la opción `trofeo` con «Lo llevaba: <unidad>», determinista, y se aprende con origen `trofeo`; con probBotin 1 la enseñanza del botín es de rival y con 0 nunca.
- **Evidencia:** `tests/evidence/<fecha>/TC-775/` (candidatas.json, vistas.json, trofeo.json, botin.json)
