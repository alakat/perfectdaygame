---
id: TC-400
type: test
title: "Enciclopedia: índice autogenerado del catálogo, enlaces cruzados y búsqueda"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-2, enciclopedia]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola2-aprender.test.ts]
  related: [DEC-051]
---

# TC-400 — Enciclopedia: índice autogenerado del catálogo, enlaces cruzados y búsqueda

- **Tipo:** camino feliz y alternativos (búsqueda vacía y sin resultados)
- **Nivel:** unitario (Vitest, funciones puras)
- **Especificación:** [[ESP-007]] (Ola 2, carril F)
- **Datos de prueba:** catálogo embebido (packages/content/data/catalog.json) y una variante con una unidad de la comunidad añadida (autor Carla, versión 3).
- **Pasos:** construir el índice; comprobar cobertura, orden, enlaces en los dos sentidos y formas; buscar «canon», «DAGA», vacío y un nombre inexistente; construir el índice de la variante.
- **Resultado esperado:** una entrada por definición del catálogo, sin claves repetidas y ordenadas por nombre; todo enlace apunta a una entrada existente; la daga lista exactamente las unidades que la usan; «canon» encuentra el Cañón; la búsqueda inexistente devuelve lista vacía; la unidad añadida aparece como de la comunidad con autor y versión y su arma la enlaza; `?modo=enciclopedia` no es una partida.
- **Evidencia:** `tests/evidence/<fecha>/TC-400/` (JSON del índice).
