---
id: DEC-012
type: decision
title: "Alcance de la iteración 1 de desarrollo (MVP)"
status: vigente
tags: [decision, estrategia, alcance, nivel-alta]
relations:
  traces_to: [REQ-030, REQ-022, REQ-040, REQ-012]
  related: [DEC-002, DEC-005, DEC-010, DEC-020]
---

# DEC-012 — Alcance de la iteración 1 de desarrollo (MVP)

```text
ID:            DEC-012
Fecha:         2026-11-07
Nivel:         alta
Título:        Alcance de la iteración 1 de desarrollo (MVP)
Decisión:      La iteración 1 entrega: multijugador 1v1 online completo (cuentas
               OAuth, lobby, salas, chat, preparación, ejércitos validados,
               despliegue, reconexión), partida contra IA heurística, núcleo de
               reglas completo (incluidos hechizos como Should), catálogo migrado,
               editor de unidades con validación y coste, 3 mapas Tiled, registro de
               eventos y arte pixel art generado con IA (DEC-019). Incluye también
               «¡A por ellos!» (regla central del juego). Quedan para la iteración 2:
               misiones con contenido, generador procedural, enciclopedia, visor de
               repeticiones avanzado, ranking. Se construye primero un vertical slice
               (1v1 con 2 unidades fijas, reconexión y repetición determinista) y
               después el resto.
Razón:         Multijugador y creación de unidades son obligatorios por petición de
               Miki. El vertical slice reduce el riesgo de sobrealcance en un
               proyecto hobby de baja prioridad (recomendación coincidente de la
               segunda opinión). Ajuste de Miki al aprobarla (2026-11-15): «¡A por
               ellos!» entra en el MVP porque es una regla central del juego, no un
               añadido.
Trazabilidad:  Especificación: okf/plan/ESP-003
               Requisitos/HU: REQ-030, REQ-022, REQ-040, REQ-012
               Código: -
Relacionadas:  [[DEC-002]], [[DEC-005]], [[DEC-010]], [[DEC-020]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```
