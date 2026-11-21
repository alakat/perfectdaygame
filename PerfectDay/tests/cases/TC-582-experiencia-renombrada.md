---
id: TC-582
type: test
title: "Renombrado de galones a experiencia"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-050, ESP-012]
  implemented_by: [packages/senda/test/v2-experiencia.test.ts]
  related: [DEC-066]
---

# TC-582 — Renombrado de galones a experiencia

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-050]]
- **Datos de prueba:** senda.json real; ficheros de packages/senda/src (sin bots/), packages/content/src/senda.ts y senda.json.
- **Pasos:** Buscar «galón» en esos ficheros; leer la configuración, una unidad nueva, el botín, las aflicciones y la crónica de una batalla ganada; ascender con un umbral de prueba de 1.
- **Resultado esperado:** Ningún fichero contiene «galón»; no hay clave galones; RunUnit.experiencia empieza en 0; el botín «Experiencia» da experiencia; existe una aflicción sinExperiencia; la crónica trae experienciaGanada; la experiencia no se reinicia al ascender.
- **Evidencia:** `tests/evidence/<fecha>/TC-582/` (sin-galones.json)
