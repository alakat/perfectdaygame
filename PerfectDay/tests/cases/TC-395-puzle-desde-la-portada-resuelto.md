---
id: TC-395
type: test
title: "Puzle desde la portada: lista, resolverlo y «Resuelto en 1»"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-2, puzles]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-puzles.spec.ts]
  related: [DEC-050]
---

# TC-395 — Puzle desde la portada: lista, resolverlo y «Resuelto en 1»

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, partida local)
- **Especificación:** [[ESP-007]] (Ola 2, O2-6, carril E)
- **Datos de prueba:** puzle `alcance`; navegador sin datos guardados.
- **Pasos:** abrir la portada; pulsar «Puzles tácticos»; jugar el primer puzle; dar los pasos de la IA hasta resolverlo; volver a la lista.
- **Resultado esperado:** la lista muestra los puzles pendientes; la partida muestra el enunciado y las activaciones restantes; al cumplir el objetivo aparece «Resuelto en 1»; localStorage guarda la marca y la lista pasa a «Resuelto en 1».
- **Evidencia:** `tests/evidence/<fecha>/TC-395/` (capturas).
