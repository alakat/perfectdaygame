---
id: REQ-072
type: requisito
title: "Calidad y evidencias"
status: borrador
tags: [requisito, nfr, prioridad-must, iteracion-1]
relations:
  related: [DEC-009]
---

# REQ-072 — Calidad y evidencias

```text
ID:           REQ-072
Título:       Calidad y evidencias
Descripción:  Cada historia de usuario tiene casos de test de happy path y de error
              con data sets y evidencias de ejecución (capturas Playwright, logs) en
              tests/evidence y un informe HTML.
Criterios:    - Tests unitarios del núcleo de reglas con cobertura de todas las
                fórmulas.
              - Tests de determinismo (semilla + intenciones → mismos eventos).
              - Tests de protocolo con cliente falso (intenciones inválidas,
                mensajes duplicados, desorden, desconexión).
              - E2E de dos jugadores con capturas.
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** No funcionales
- **En el juego original:** Tests casi inexistentes (JUnit 3, sin aserciones).
- **Relacionado:** [[DEC-009]]
