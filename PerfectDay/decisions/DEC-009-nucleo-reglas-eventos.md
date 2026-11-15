---
id: DEC-009
type: decision
title: "Núcleo de reglas puro y eventos de dominio"
status: vigente
tags: [decision, arquitectura, nivel-alta]
relations:
  traces_to: [REQ-001, REQ-039, REQ-072]
  related: [DEC-002, DEC-006, DEC-008]
---

# DEC-009 — Núcleo de reglas puro y eventos de dominio

```text
ID:            DEC-009
Fecha:         2026-11-07
Nivel:         alta
Título:        Núcleo de reglas puro y eventos de dominio
Decisión:      El núcleo de reglas es una función pura (estado, intención, rng) →
               eventos de dominio, más un reductor (estado, evento) → estado,
               compartidos por servidor, cliente, IA y tests. El servidor persiste
               intenciones aceptadas, eventos, semilla y versión de catálogo; el
               estado sincronizado por Colyseus es solo una proyección para los
               clientes, nunca la fuente de la repetición.
Razón:         Separar comando → eventos → estado da repetición, reconexión por
               instantánea + eventos, tests de determinismo y simulaciones masivas de
               balance sin interfaz. Advertencia recogida de la segunda opinión: el
               Schema de Colyseus transmite parches del estado actual y no es un
               historial válido.
Trazabilidad:  Especificación: okf/plan/ESP-002
               Requisitos/HU: REQ-001, REQ-039, REQ-072
               Código: (futuro) packages/rules-core
Relacionadas:  [[DEC-002]], [[DEC-006]], [[DEC-008]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```
