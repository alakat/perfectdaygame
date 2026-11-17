---
id: DEC-040
type: decision
title: "Formularios del editor generados por introspección del esquema Zod"
status: borrador
tags: [decision, cliente, editor, esquema, nivel-media]
relations:
  traces_to: [ESP-004, ESP-006, REQ-022, HU-016]
  implemented_by: [apps/client/src/editor/schemaForm.ts, apps/client/src/ui/editor/SchemaFields.tsx, apps/client/src/ui/editor/UnitEditor.tsx]
  related: [DEC-004, DEC-005, DEC-016]
---

# DEC-040 — Formularios del editor generados desde el esquema Zod

```text
ID:            DEC-040
Fecha:         2026-11-17
Nivel:         media
Título:        Formularios del editor generados por introspección del esquema Zod
Decisión:      El editor de unidades no escribe a mano sus campos: describeSchema
               recorre los esquemas Zod del paquete de unidad (UnitDraftSchema,
               WeaponDraftSchema, SpellDraftSchema, SupportDraftSchema de
               packages/content) y produce una descripción por campo (tipo, ruta
               con la forma de FieldError.path, entero o no, mínimo/máximo,
               longitudes, opciones de enumerado, opcional/nulable, listas con
               mín./máx. y uniones discriminadas). Un renderizador genérico la
               pinta; solo los campos que referencian el catálogo (clase,
               acciones, contraataque, apoyo, estado al impactar, sprite e icono)
               llevan un selector propio por ruta. Los errores por campo salen del
               mismo UnitBundleSchema (mensajes de Zod traducidos al español) y se
               mezclan por ruta con los FieldError del servidor (validate y 422 al
               publicar). El coste mínimo en vivo usa validateUnitBundle y
               costBreakdown de packages/content, nunca una copia de la fórmula.
Razón:         HU-016 exige formulario generado del esquema con mensajes por campo.
               Una sola fuente de verdad: un campo o límite nuevo en el esquema
               aparece en el editor sin tocar la interfaz y los límites del
               formulario no divergen de los que valida el servidor. La
               introspección usa la API de Zod 4 (def.type, minValue/maxValue,
               checks) encapsulada en schemaForm.ts. Descartado: pasar por JSON
               Schema (z.toJSONSchema) o un generador de formularios externo
               (dependencia nueva y peor control de rutas y mensajes).
Trazabilidad:  Especificación: okf/plan/ESP-004 §5, ESP-006 §4 (carril C)
               Requisitos/HU: REQ-022, HU-016, HU-017
               Código: apps/client/src/editor/schemaForm.ts,
               apps/client/src/ui/editor/SchemaFields.tsx,
               apps/client/src/ui/editor/UnitEditor.tsx
               Tests: TC-320, TC-132, TC-332, TC-333
Relacionadas:  [[DEC-004]], [[DEC-005]], [[DEC-016]], DEC-038 (carril S)
Estado:        propuesta (pendiente de revisión de Miki)
```
