---
id: DEC-075
type: decision
title: "La Senda v2: lenguaje visual"
status: vigente
tags: [decision, interfaz, arte, nivel-media]
relations:
  traces_to: [ESP-011, REQ-090, REQ-099, HU-063]
  implemented_by: [apps/client/src/ui/tokens.css, apps/client/public/fonts, apps/client/src/ui/base, apps/client/src/game/ayuda.ts]
  related: [DEC-039]
---

# DEC-075 — La Senda v2: lenguaje visual

```text
ID:            DEC-075
Fecha:         2026-11-20
Nivel:         media
Título:        La Senda v2: lenguaje visual
Decisión:      Paleta, tipografías (Pixelify Sans y Atkinson Hyperlegible,
               empaquetadas en el cliente) e inventario cerrado de iconos de ESP-011
               §3 y §4. Todo concepto nuevo exige icono y texto de ayuda. Amplía
               DEC-039.
Razón:         Miki pidió una interfaz mucho más visual, con iconos para todo. Un
               inventario cerrado evita que cada pantalla invente los suyos.
Trazabilidad:  Especificación: ESP-011 §3 y §4
               Requisitos/HU: REQ-090, REQ-099, HU-063
               Código: apps/client/src/ui/tokens.css, apps/client/public/fonts,
               apps/client/src/ui/base, apps/client/src/game/ayuda.ts
Relacionadas:  [[DEC-039]]
Estado:        vigente (aprobada por Miki el 2026-11-20)
```
