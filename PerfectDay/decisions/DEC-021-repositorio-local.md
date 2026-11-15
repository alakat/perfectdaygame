---
id: DEC-021
type: decision
title: "El proyecto vive en el repositorio local GIT"
status: vigente
tags: [decision, documentacion, repositorio, nivel-media]
relations:
  traces_to: [REQ-073]
  related: [DEC-013]
---

# DEC-021 — El proyecto vive en el repositorio local GIT

```text
ID:            DEC-021
Fecha:         2026-11-15
Nivel:         media
Título:        El proyecto vive en el repositorio local GIT
Decisión:      PerfectDay vive como carpeta PerfectDay/ dentro del repositorio local
               /Users/miki/Desarrollo/GIT (no se crea repositorio propio por ahora).
               El traslado de los módulos Java a PerfectDay/ y el OKF se registran
               con un commit local en una rama propia, sin push.
Razón:         Decisión de Miki (2026-11-15). Regulariza el estado git (los módulos
               Java aparecían como borrados en sus rutas antiguas). Si el proyecto
               crece o se publica, podrá extraerse a un repositorio propio con su
               historial (git subtree split).
Trazabilidad:  Especificación: okf/acciones/ACC-001
               Requisitos/HU: REQ-073
               Código: .gitignore, PerfectDay/
Relacionadas:  [[DEC-013]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```
