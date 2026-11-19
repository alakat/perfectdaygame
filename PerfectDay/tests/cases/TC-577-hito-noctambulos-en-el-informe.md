---
id: TC-577
type: test
title: "El informe cuenta las sendas ganadas sin batallas de día"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009]
  implemented_by: [packages/senda/test/bots-informe-r3.test.ts]
---

# TC-577 — El informe cuenta las sendas ganadas sin batallas de día

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6, BRIEF-S §7 R3)
- **Datos de prueba:** crónicas resumidas de «codicioso» y «cauto» con El Círculo y «Los Noctámbulos»: victorias solo de noche y crepúsculo, victorias con alguna batalla de día y una derrota sin batallas de día, en las ascensiones 0 y 1.
- **Pasos:** aplicar `ganadaSinDia` a cada resumen y construir el informe de R3 y su Markdown.
- **Resultado esperado:** solo cuentan las victorias sin ninguna batalla de día (una derrota sin día no cuenta); cada grupo lleva su número y su % sobre las sendas jugadas; el apartado 12 lo resume por política y ascensión con el reparto por compañía.
- **Evidencia:** `tests/evidence/<fecha>/TC-577/hito-noctambulos.md`.
