---
id: DEC-008
type: decision
title: "Aleatoriedad con semilla solo en el servidor"
status: vigente
tags: [decision, reglas, multijugador, nivel-media]
relations:
  traces_to: [REQ-013, REQ-039]
  related: [DEC-003, DEC-009]
---

# DEC-008 — Aleatoriedad con semilla solo en el servidor

```text
ID:            DEC-008
Fecha:         2026-11-07
Nivel:         media
Título:        Aleatoriedad con semilla solo en el servidor
Decisión:      Un PRNG reproducible con semilla por partida, inyectado en el núcleo
               de reglas y ejecutado solo en el servidor; cada tirada se registra en
               el evento de dominio que la usa.
Razón:         Permite tests deterministas con evidencias, repeticiones, auditoría y
               depuración de partidas. En el original MasterRoll era un singleton
               global y algunas tiradas (¡A por ellos!) se hacían en el cliente.
Trazabilidad:  Especificación: okf/plan/ESP-002
               Requisitos/HU: REQ-013, REQ-039
               Código: (futuro) packages/rules-core/rng
Relacionadas:  [[DEC-003]], [[DEC-009]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```
