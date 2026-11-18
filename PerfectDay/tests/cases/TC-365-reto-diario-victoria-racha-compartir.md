---
id: TC-365
type: test
title: "Reto diario desde la portada: victoria, puntuación, racha y texto copiado"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-1, reto-diario]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola1-reto.spec.ts]
  related: [DEC-043, DEC-044]
---

# TC-365 — Reto diario: victoria, racha y compartir

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, partida local)
- **Especificación:** [[ESP-007]] (Ola 1, carril B)
- **Datos de prueba:** reto n.º 1 (`?dia=2026-11-18`), que gana el jugador con «IA juega por mí»; navegador sin datos guardados.
- **Pasos:** abrir la portada; pulsar «Jugar el reto diario»; activar «IA juega por mí» hasta el fin; pulsar «Copiar»; volver al inicio.
- **Resultado esperado:** la portada muestra el reto pendiente y racha 0; la partida es del modo reto con semilla 20261118 y muestra el rival del día; al terminar hay victoria, puntuación de 1150 o más, mejor marca igual, racha 1, informe de batalla y el texto «PerfectDay — Reto #1 · Victoria en N UT · a/b en pie · racha 1», que queda en el portapapeles; localStorage guarda la marca; la portada pasa a «Superado» con su marca y racha 1.
- **Evidencia:** `tests/evidence/<fecha>/TC-365/` (capturas).
