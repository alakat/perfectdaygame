---
id: REQ-074
type: requisito
title: "Despliegue en contenedores"
status: borrador
tags: [requisito, nfr, prioridad-should, iteracion-1]
relations:
  depends_on: [REQ-073]
  related: [DEC-002]
---

# REQ-074 — Despliegue en contenedores

```text
ID:           REQ-074
Título:       Despliegue en contenedores
Descripción:  El servidor y el cliente se despliegan con Docker Compose con
              healthcheck; un único host pequeño basta para el MVP.
Criterios:    - docker compose up levanta servidor, cliente estático y base de
                datos.
              - Healthcheck del servidor verificable.
Dependencias: REQ-073
```

- **Prioridad (MoSCoW):** Should · **Iteración de desarrollo:** 1
- **Área:** No funcionales
- **En el juego original:** No existía despliegue.
- **Relacionado:** [[DEC-002]]
