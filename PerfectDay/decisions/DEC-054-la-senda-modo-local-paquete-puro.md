---
id: DEC-054
type: decision
title: "La Senda: modo local determinista en un paquete puro"
status: borrador
tags: [decision, roguelite, arquitectura, unjugador, nivel-alta]
relations:
  traces_to: [ESP-008, ESP-009, REQ-040, REQ-041]
  related: [DEC-003, DEC-005, DEC-008, DEC-043, DEC-055, DEC-056, DEC-057, DEC-058]
---

# DEC-054 — La Senda: modo local determinista en un paquete puro

```text
ID:            DEC-054
Fecha:         2026-11-18
Nivel:         alta
Título:        La Senda: modo local determinista en un paquete puro
Decisión:      La Senda (O3-1 del roadmap) se implementa como modo local de un jugador,
               sin servidor y sin cambios en el núcleo de reglas ni en el protocolo. Su
               lógica vive en un paquete nuevo y puro, packages/senda (crear senda,
               acciones legales, aplicar acción, preparar y resolver batalla, puntuar,
               serializar), y todo su contenido y sus números en
               packages/content/data/senda.json, validado con un esquema Zod. El
               cliente solo pinta y guarda; el simulador usa el mismo paquete.
Razón:         Es el patrón que ya funcionó en el reto diario (DEC-043): cero
               infraestructura y validación posterior en servidor por reproducción,
               posible porque el núcleo es determinista (DEC-008). Un paquete aparte, y
               no código del cliente, permite que el simulador juegue miles de sendas
               para calibrar. Descartado: meterlo en el servidor desde el principio
               (coste alto antes de saber si el modo engancha) y escribirlo dentro de
               apps/client (el simulador no podría usarlo).
Trazabilidad:  Especificación: ESP-008, ESP-009 §2 y §3
               Requisitos/HU: REQ-040, REQ-041
               Código: packages/senda (previsto), packages/content/src/senda.ts (previsto), packages/content/data/senda.json (previsto)
Relacionadas:  [[DEC-003]], [[DEC-005]], [[DEC-008]], [[DEC-043]], [[DEC-055]], [[DEC-056]], [[DEC-057]], [[DEC-058]]
Estado:        propuesta (pendiente de revisión de Miki)
```
