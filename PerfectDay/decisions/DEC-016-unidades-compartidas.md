---
id: DEC-016
type: decision
title: "Unidades de jugador compartidas libremente"
status: vigente
tags: [decision, contenido, unidades, nivel-alta]
relations:
  traces_to: [REQ-022, REQ-023, REQ-024]
  related: [DEC-005, DEC-012]
---

# DEC-016 — Unidades de jugador compartidas libremente

```text
ID:            DEC-016
Fecha:         2026-11-07
Nivel:         alta
Título:        Unidades de jugador compartidas libremente
Decisión:      Toda unidad creada en el editor que supere la validación del servidor
               se publica en un catálogo compartido y cualquier jugador puede usarla
               en sus ejércitos. Mitigaciones obligatorias: coste mínimo point-buy
               calculado por el servidor, validación de esquema y límites de balance,
               autoría visible, versionado inmutable (editar crea versión nueva) y
               filtro básico de nombres y descripciones.
Razón:         Decisión de Miki (2026-11-07) frente a privadas, publicables con
               revisión o pactadas por sala. Maximiza el valor del editor desde el
               MVP. Riesgo asumido: unidades desequilibradas si la fórmula point-buy
               es débil; se mitiga calibrándola con simulaciones (T4.2) y, en
               iteración 2, con balance por simulación masiva (OPP-010).
Trazabilidad:  Especificación: okf/plan/ESP-004
               Requisitos/HU: REQ-022, REQ-023, REQ-024
               Código: (futuro) apps/server/units, packages/content
Relacionadas:  [[DEC-005]], [[DEC-012]]
Estado:        vigente (decidida o confirmada por Miki el 2026-11-07)
```
