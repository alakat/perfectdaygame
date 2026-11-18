---
id: TC-397
type: test
title: "Id de puzle desconocido en la URL: aviso y lista"
status: vigente
tags: [test, error, nivel-e2e, ola-2, puzles]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-puzles.spec.ts]
  related: [DEC-050]
---

# TC-397 — Id de puzle desconocido en la URL: aviso y lista

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Especificación:** [[ESP-007]] (Ola 2, O2-6, carril E)
- **Datos de prueba:** `?modo=puzle&id=no-existe` y `?modo=puzle`.
- **Pasos:** abrir cada dirección.
- **Resultado esperado:** con un id desconocido se muestra la lista de puzles con un aviso que nombra el id y no se abre ninguna partida; sin id se muestra la lista sin aviso.
- **Evidencia:** `tests/evidence/<fecha>/TC-397/` (capturas).
