---
id: TC-025
type: test
title: "Partida de práctica contra la IA hasta la pantalla de fin con ganador"
status: vigente
tags: [test, f2, e2e, happy-path]
relations:
  traces_to: [HU-031, HU-011, HU-032, HU-033, REQ-040, REQ-011, REQ-070]
---

# TC-025 — Partida de práctica contra la IA hasta la pantalla de fin con ganador

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, Chromium)
- **Data set:** Sin datos externos: semilla fija `semilla=11`, animaciones desactivadas (`anim=0`) y sin pausa de la IA (`ia=0`) por query string; ejércitos espejo por defecto en el mapa `original-10x10`.
- **Pasos:** Abrir la portada (servidor disponible), pulsar «Práctica contra la IA», activar «IA juega por mí» y esperar al final.
- **Resultado esperado:** Pantalla de fin con «¡Victoria!» o «Derrota» según el ganador (bando A o B), última línea del registro «Fin de la partida: gana el bando X» y «Volver al inicio» regresa a la portada; capturas de portada, inicio y fin.
- **Ejecución:** `pnpm e2e` (evidencias en `tests/evidence/<fecha>/TC-025/`).
