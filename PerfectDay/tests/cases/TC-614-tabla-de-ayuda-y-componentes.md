---
id: TC-614
type: test
title: "Tabla única de ayuda completa y componentes base"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-063, ESP-012]
  implemented_by: [apps/client/test/arte.test.ts]
  related: [DEC-078]
---

# TC-614 — Tabla única de ayuda completa y componentes base

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest, render a cadena)
- **Historia de usuario o requisito:** [[HU-063]] (carril A, ESP-012 §7.1, tarea A1-05)
- **Datos de prueba:** lista de ids de ESP-011 §4 escrita en el test; textos literales de muestra de ESP-011 §4; catálogo base (druida).
- **Pasos:** leer `AYUDA`, `IDS_AYUDA`, `GRUPOS_LEYENDA` e `ICONO_*`; pintar a cadena `Icono`, `Ayuda`, `Retrato` y `Popup`.
- **Resultado esperado:** toda entrada `ui.*` tiene nombre y texto (literal de ESP-011 §4), los cinco grupos de la leyenda cubren el inventario, `ICONO_ATRIBUTO` cubre los ocho atributos y todo id de las tablas existe; `Icono` con etiqueta lleva `data-testid="icono-<id>"` y `aria-label`, sin etiqueta es decorativo; `Ayuda` es enfocable y empieza cerrada; `Retrato` del druida con `unitId` pinta `sprite.druid.1` en el marco rival; `Popup` cerrado no pinta nada y abierto es un diálogo modal con aspa.
- **Evidencia:** `tests/evidence/<fecha>/TC-614/`: `ayuda.json`, `componentes.html`.
