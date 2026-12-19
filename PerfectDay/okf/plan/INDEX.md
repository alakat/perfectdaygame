---
id: PLAN-INDEX
type: indice
title: Índice del plan de desarrollo
status: vigente
tags: [indice, plan]
relations:
  refines: [OKF-INDEX]
---

# Plan de desarrollo

1. [ESP-001 — Pila tecnológica](ESP-001-pila-tecnologica.md): comparativa de 4 opciones y recomendación (TypeScript + Colyseus + Phaser 4 + React).
   1. [ESP-002 — Arquitectura objetivo y protocolo multijugador](ESP-002-arquitectura-objetivo.md): monorepo, núcleo de reglas, flujo de intenciones, protocolo, preparación, reconexión, IA.
      1. [ESP-004 — Esquema de contenido y editor de unidades](ESP-004-esquema-contenido-y-editor.md): primitivas parametrizables, ejemplo de unidad nueva, validación, editor, migración.
   2. [ESP-005 — Spike de servidor autoritativo (Colyseus frente a Nakama)](ESP-005-spike-servidor.md): prototipos con rules-core en el servidor, reconexión y determinismo medidos; recomienda confirmar Colyseus (T2.0).
   3. [ESP-006 — Plan de F4: creación de unidades](ESP-006-plan-f4-creacion-unidades.md): contrato entre carriles (catálogo dinámico, API de unidades, point-buy), carriles S y C, casos de test de H4.
   4. [ESP-007 — Roadmap de evolución](ESP-007-roadmap-de-evolucion.md) ([versión visual](ESP-007-roadmap-de-evolucion.html)): tesis, pilares, cinco olas con las Olas 1 y 2 hechas (nacidas en la rama experimental `perfectday/fable-creatividad` e integradas en la principal el 2026-11-18).
      1. [ESP-008 — La Senda: diseño del modo roguelite](ESP-008-la-senda-diseno.md) ([presentación](ESP-008-la-senda-diseno.html)): análisis, pilares, bucle de juego, compañía, reloj de la senda y luz, economía, dinámicas e historias de usuario de la mejora O3-1. Borrador pendiente de revisión.
         1. [ESP-009 — La Senda: plan de implementación](ESP-009-la-senda-plan-de-implementacion.md): arquitectura, contrato, tres rondas, carriles, simulador y pruebas. Encargos para los agentes en [senda/](senda/INDEX.md).
         2. [ESP-010 — La Senda v2: diseño tras la primera partida](ESP-010-la-senda-v2-diseno.md): diagnóstico con datos del simulador, reloj por tramos, experiencia por participación, catálogo de rivales y encuentros desequilibrados, sin retirada, muerte permanente por defecto, plazas de despliegue de pago, enseñanzas de rival, economía e indicadores de calibración v2. Vigente (aprobado por Miki el 2026-11-20).
         3. [ESP-011 — La Senda v2: interfaz](ESP-011-la-senda-v2-interfaz.md): lenguaje visual, inventario de iconos, pantallas (combate, ficha, cabecera por franjas y tramos, mapa, plazas, ascenso, botín, mercado), accesibilidad e historias de usuario de interfaz. Vigente (aprobado por Miki el 2026-11-20).
            1. [ESP-012 — La Senda v2: plan de implementación](ESP-012-la-senda-v2-plan-de-implementacion.md): reconciliación de ESP-010 y ESP-011, decisiones pendientes de Miki, contrato v2, fase 0, tres rondas y cinco carriles, política de tests, calibración y cierre. Encargos para los agentes en [senda-v2/](senda-v2/INDEX.md). Vigente (aprobado por Miki el 2026-11-20, con DEC-065 a DEC-081 salvo la DEC-070, rechazada).
         4. [ESP-013 — Núcleo del daño v2](ESP-013-nucleo-del-dano-v2.md): daño determinista (D-1), crítico condicional sin roce (D-2), reescala con una sola fórmula (D-3) y refuerzo diario de los rivales (P-03), como conjunto de reglas conmutable con rollback a v1; guardados, calibración y sus resultados. Borrador (aprobado el paquete por Miki el 2026-12-08; DEC-096 y DEC-097 por registrar).
         5. [ESP-014 — Eventos de La Senda: recursos, tiradas, costes y ficha de diseño](ESP-014-eventos-de-la-senda-diseno.md): reglas de diseño de las 30 encrucijadas y los 15 encuentros (DEC-132..134), con el trasfondo de [LORE-001](../lore/LORE-001-trasfondo-de-la-senda.md); fichas en `senda/eventos/`
         6. [ESP-015 — Motor de eventos, senda sin plazo ni vigilia y nueva generación de la senda](ESP-015-motor-de-eventos-y-senda-sin-plazo.md): análisis y diseño en borrador (DEC-137): resultado de la validación de las 56 fichas, retirada del plazo y la vigilia, generador por partitura, reloj de luz y motor de eventos por módulos de efecto
         7. [PLAN-015A — Plan de implementación 015a](PLAN-015a-senda-sin-plazo-y-reliquias.md): fichas cerradas, senda sin plazo ni vigilia y catálogo de reliquias (fases 0, 1 y 1b de ESP-015)
   3. [ESP-003 — Plan de trabajo](ESP-003-plan-de-trabajo.md): fases F0-F5, hitos H1-H5, tareas, carril de arte, forma de trabajo con agentes y decisiones de Miki (§4).
