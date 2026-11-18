---
id: TC-406
type: test
title: "Tutorial: lección 1 desde la portada con guía que avanza sola"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-2, tutorial]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-aprender.spec.ts]
  related: [DEC-052]
---

# TC-406 — Tutorial: lección 1 desde la portada con guía que avanza sola

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, partida local)
- **Especificación:** [[ESP-007]] (Ola 2, carril F)
- **Datos de prueba:** lección 1 «Mover y atacar» (semilla 101; Soldado en (3,2), Goliath en (7,2)); navegador sin datos guardados.
- **Pasos:** abrir la portada; pulsar «Tutorial jugable» y la lección 1; mover a (6,2); atacar al Goliath con la espada; pulsar «Salir del tutorial».
- **Resultado esperado:** el menú lista las dos lecciones sin completar; la partida es del modo tutorial con semilla 101 y el panel de guía en el paso 1 de 3; al mover pasa al paso 2; al atacar se completa la lección, ofrece la lección 2 y guarda `{version: 1, completadas: [1]}` en localStorage; al salir, el menú marca la lección 1 como completada.
- **Evidencia:** `tests/evidence/<fecha>/TC-406/` (capturas).
