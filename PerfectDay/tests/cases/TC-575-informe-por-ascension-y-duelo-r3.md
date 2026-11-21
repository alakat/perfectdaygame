---
id: TC-575
type: test
title: "Informe por ascensión y duelo de luz con enseñanzas y alcance nocturno"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009, ESP-012]
  implemented_by: [packages/senda/test/bots-informe-r3.test.ts]
---

# TC-575 — Informe por ascensión y duelo de luz con enseñanzas y alcance nocturno

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6, BRIEF-S §7 R3)
- **Datos de prueba:** resúmenes fabricados de «cauto» con La Guardia en las ascensiones 0 y 3 y con «Los Errantes» en la 0, con enseñanzas y una batalla atascada; La Guardia de la semilla 2 con «Hoja del alba» en u1, en su primera batalla.
- **Pasos:** construir el informe de R3 y su Markdown; calcular `lucesDe`, los `battleSetup` de día y de noche y `dueloDeLuz` de esa batalla.
- **Resultado esperado:** el informe tiene un grupo por política, compañía y ascensión, con las enseñanzas por senda; la tabla final se mide en la ascensión 0 con las compañías iniciales y las batallas atascadas (dato vigilado) con todas las sendas; el Markdown lleva la columna de ascensión y el apartado 14 con la diferencia frente a la ascensión 0. En el duelo, la enseñanza de luz entra en el valor de la luz y en el catálogo de la batalla con números distintos de día y de noche, las armas largas pierden alcance de noche, y el resultado del duelo es el de jugar esos catálogos.
- **Evidencia:** `tests/evidence/<fecha>/TC-575/informe-por-ascension.md` y `duelo-con-ensenanzas.json`.
