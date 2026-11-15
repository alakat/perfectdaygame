---
id: DEC-017
type: decision
title: "Identidad con OAuth desde el MVP"
status: vigente
tags: [decision, multijugador, seguridad, nivel-media]
relations:
  traces_to: [REQ-038, REQ-071]
  related: [DEC-003, DEC-016]
---

# DEC-017 — Identidad con OAuth desde el MVP

```text
ID:            DEC-017
Fecha:         2026-11-07
Nivel:         media
Título:        Identidad con OAuth desde el MVP
Decisión:      Los jugadores inician sesión con Google o Discord desde la iteración
               1. No hay contraseñas propias ni modo invitado. En el entorno de test
               existe un proveedor de identidad falso para los E2E de dos jugadores;
               nunca se habilita en producción.
Razón:         Decisión de Miki (2026-11-07) frente a alias + contraseña con
               invitados. Evita custodiar contraseñas y liga las unidades compartidas
               a una identidad estable. Coste: configurar proveedores, dominio y
               secretos (+1 jornada en T3.1).
Trazabilidad:  Especificación: okf/plan/ESP-003
               Requisitos/HU: REQ-038, REQ-071
               Código: (futuro) apps/server/auth
Relacionadas:  [[DEC-003]], [[DEC-016]]
Estado:        vigente (decidida o confirmada por Miki el 2026-11-07)
```
