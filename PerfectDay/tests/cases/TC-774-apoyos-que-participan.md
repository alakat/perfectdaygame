---
id: TC-774
type: test
title: "Apoyos que participan"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-050, ESP-012]
  implemented_by: [packages/senda/test/v2-r3-apoyos.test.ts]
  related: [DEC-066]
---

# TC-774 — Apoyos que participan

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-050]]
- **Datos de prueba:** compañía «guardia» (el lancero lleva Escudos, apoyo defensivo en cruz) desplegada con casillas elegidas, semilla 11; configuraciones con `experiencia.participaApoyo` a `true` y a `false`; 20 batallas jugadas para medir el coste.
- **Pasos:** eventos de la partida inicial más un ataque o un hechizo de daño del rival sobre el soldado; variantes con la portadora lejos, muerta, atacada ella misma o con el soldado movido fuera del aura antes del golpe.
- **Resultado esperado:** con el indicador activo, el lancero que solo da aura participa cuando cubría al soldado atacado; con el indicador en `false`, o si su aura no lo cubría en ese momento, no; el coste añadido es menor de 5 ms por batalla.
- **Evidencia:** `tests/evidence/<fecha>/TC-774/` (portadora-participa.json, coste.json)
