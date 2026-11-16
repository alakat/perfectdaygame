---
id: DEC-027
type: decision
title: "Reglas de resolución fijadas en el núcleo"
status: borrador
tags: [decision, reglas, nivel-media]
relations:
  traces_to: [REQ-001, REQ-002, REQ-004, REQ-007, REQ-008, REQ-009, REQ-010, REQ-012]
  related: [DEC-006, DEC-009, DEC-018, DEC-015]
---

# DEC-027 — Reglas de resolución fijadas en el núcleo

```text
ID:            DEC-027
Fecha:         2026-11-16
Nivel:         media
Título:        Reglas de resolución fijadas en el núcleo
Decisión:      Desempate de la pila por (UT, prioridad, secuencia); el fin de estado
               tiene prioridad tras su tick; el despliegue intercala bandos.
               Reaplicar un estado a la misma víctima sustituye la instancia
               (refresca, no acumula). Cerrar sin actuar cuesta como esperar; atacar
               o lanzar hechizo cierra la activación; un movimiento normal por
               activación. Ataque preparado: golpe en inicio + tiempo de activación +
               preparación, coste combate + preparación sin iniciativa sobre la
               preparación, objetivo unidad enemiga, se purga si muere el atacante.
               «¡A por ellos!»: cada éxito da un paso gratuito adyacente; el fallo
               cuesta el tiempo ya acumulado + coste(22, INI); máximo de intentos por
               activación. Apoyos solo en combate y hechizos; estados siempre. Las
               áreas golpean a cualquier unidad salvo al atacante (fuego amigo).
               Redondeo al entero más cercano, mitades hacia arriba; PV máx = VIT ×
               escala al desplegar. PM insuficientes rechaza la intención (HU-010) en
               vez de aplicar el fallo (original). Los hechizos se resuelven al
               instante.
Razón:         Huecos o ambigüedades del análisis que el núcleo necesitaba cerrar
               para ser determinista. Tomadas por el carril B en F1: PENDIENTE de
               revisión de Miki, sobre todo el fuego amigo en áreas, apoyos solo en
               combate y PM insuficientes.
Trazabilidad:  Especificación: okf/juego/ANA-002, ANA-004, ANA-005
               Requisitos/HU: REQ-001, REQ-002, REQ-004, REQ-007, REQ-008, REQ-009, REQ-010, REQ-012
               Código: packages/rules-core/src/
Relacionadas:  [[DEC-006]], [[DEC-009]], [[DEC-018]], [[DEC-015]]
Estado:        propuesta (pendiente de aprobación de Miki; pasa a vigente al aprobarse)
```
