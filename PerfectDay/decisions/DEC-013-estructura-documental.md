---
id: DEC-013
type: decision
title: "Estructura documental del proyecto"
status: vigente
tags: [decision, documentacion, nivel-media]
relations:
  traces_to: [REQ-072]
---

# DEC-013 — Estructura documental del proyecto

```text
ID:            DEC-013
Fecha:         2026-11-07
Nivel:         media
Título:        Estructura documental del proyecto
Decisión:      La documentación vive en un OKF en okf/ (juego = análisis, requisitos,
               plan, acciones), con decisiones en decisions/, glosario en GLOSARIO.md
               y tests en tests/. Requisitos y decisiones de la iteración 1 se
               generan desde tools/gen_requisitos.py y tools/gen_decisiones.py;
               tools/validate_okf.py valida frontmatter y que todas las relaciones
               resuelvan.
Razón:         Un único grafo parseable (aristas tipadas en frontmatter) sirve a la
               vez para lectura humana (md2html), para cargar contexto en sesiones
               futuras y para comprobar automáticamente que no hay enlaces rotos.
Trazabilidad:  Especificación: okf/INDEX.md
               Requisitos/HU: REQ-072
               Código: tools/gen_requisitos.py, tools/gen_decisiones.py, tools/validate_okf.py
Estado:        vigente (aprobada por Miki el 2026-11-15)
```
