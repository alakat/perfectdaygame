---
id: DEC-001
type: decision
title: "Reimplementar desde cero"
status: vigente
tags: [decision, estrategia, nivel-alta]
relations:
  traces_to: [REQ-025]
  related: [DEC-002, DEC-007]
---

# DEC-001 — Reimplementar desde cero

```text
ID:            DEC-001
Fecha:         2026-11-07
Nivel:         alta
Título:        Reimplementar desde cero
Decisión:      No se porta el código Java: se reescribe el juego desde cero. El
               código y los datos originales son la especificación de referencia de
               las reglas (documentada en okf/juego).
Razón:         El original no compila tal cual (repos Maven caídos, Java 1.6,
               dependencias de 2007), su multijugador depende de Google Talk
               (extinto) y su arquitectura (ThreadGroups como service locator,
               XStream) no sirve para un servidor autoritativo. Lo valioso son las
               reglas y el contenido, no el código. Descartado: modernizar el Java
               (Java 21 + LibGDX/JavaFX), porque mantiene la deuda y no aporta web ni
               reglas compartidas.
Trazabilidad:  Especificación: okf/juego/ANA-000, ANA-011
               Requisitos/HU: REQ-025
               Código: -
Relacionadas:  [[DEC-002]], [[DEC-007]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```
