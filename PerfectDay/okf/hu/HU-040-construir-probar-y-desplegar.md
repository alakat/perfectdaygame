---
id: HU-040
type: hu
title: "Construir, probar y desplegar de forma reproducible"
status: borrador
tags: [hu, plataforma, hito-H5, iteracion-1]
relations:
  traces_to: [REQ-072, REQ-073, REQ-074]
  related: [DEC-002, DEC-021, ESP-001]
---

# HU-040 — Construir, probar y desplegar de forma reproducible

```text
ID:           HU-040
Título:       Construir, probar y desplegar de forma reproducible
Actor:        Desarrollador
Acción:       instala, construye, prueba y despliega el juego con comandos únicos y
              obtiene el informe de tests con evidencias
Beneficio:    retomar el proyecto en cualquier momento y saber con evidencias qué
              funciona
Descripción:  El monorepo tiene un build reproducible con dependencias fijadas,
              UTF-8 y CI que ejecuta lint, tests y build en cada push. Cada historia
              de usuario tiene casos de test de camino feliz y de error con
              evidencias en tests/evidence y un informe HTML. El servidor, el
              cliente estático y la base de datos se despliegan con Docker Compose
              con healthcheck en un host pequeño.
Escenario:    En una máquina limpia se clona el repositorio, se instala con un
              comando, se ejecutan los tests y se levanta el despliegue con docker
              compose up.
Happy Path:   Instalación y build sin rutas absolutas; CI en verde; informe
              tests/results/report.html con evidencias por caso; healthcheck del
              servidor en verde.
Errores:      Un test fallido marca el caso como FAIL en el informe sin abortar el
              resto; si el servidor no arranca, el healthcheck falla y docker
              compose lo marca unhealthy.
Criterios:    - Un comando instala y arranca el entorno de desarrollo completo.
              - CI ejecuta lint, tests y build en cada push.
              - Cada HU tiene TC de camino feliz y de error con evidencias e informe
                HTML.
              - docker compose up levanta servidor, cliente y base de datos con
                healthcheck verificable.
Dependencias: Mandatory: —
              Weak: —
```

- **Hito:** H5 — Iteración cerrada (fase F5 de [[ESP-003]])
- **Épica:** Plataforma y calidad
- **Requisitos:** [[REQ-072]], [[REQ-073]], [[REQ-074]]
- **Casos de test:** [[TC-180]] (camino feliz, integracion) · [[TC-181]] (camino feliz, e2e) · [[TC-182]] (camino de error, integracion)
- **Relacionado:** [[DEC-002]], [[DEC-021]], [[ESP-001]]
