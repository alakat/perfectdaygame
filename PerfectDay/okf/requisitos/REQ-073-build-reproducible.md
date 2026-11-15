---
id: REQ-073
type: requisito
title: "Build reproducible"
status: borrador
tags: [requisito, nfr, prioridad-must, iteracion-1]
relations:
  related: [DEC-002]
---

# REQ-073 — Build reproducible

```text
ID:           REQ-073
Título:       Build reproducible
Descripción:  Monorepo con un único build reproducible, dependencias fijadas, UTF-8
              y CI que ejecuta lint, tests y build en cada push.
Criterios:    - Un comando instala y arranca el entorno de desarrollo completo.
              - Sin rutas absolutas ni dependencias del directorio de trabajo.
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** No funcionales
- **En el juego original:** Maven multi-módulo roto, repos Codehaus caídos, encoding windows-1256, run_perfectday.sh con rutas de otra máquina.
- **Relacionado:** [[DEC-002]]
