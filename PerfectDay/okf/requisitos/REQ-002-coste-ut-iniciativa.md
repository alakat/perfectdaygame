---
id: REQ-002
type: requisito
title: "Coste en UT e iniciativa"
status: borrador
tags: [requisito, reglas, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-001]
  related: [ANA-002, DEC-006]
---

# REQ-002 — Coste en UT e iniciativa

```text
ID:           REQ-002
Título:       Coste en UT e iniciativa
Descripción:  Cada acción consume UT y la siguiente activación de la unidad se
              programa en tiempo actual + coste del turno. La iniciativa abarata el
              coste según la fórmula original; los costes base son datos.
Criterios:    - Costes base configurables por datos; por defecto mover 10, combatir
                12, esperar 5, conjurar 8.
              - coste(base, INI) = trunc(base/2 + max(0, base/2 − (INI<2 ? 0 :
                floor(INI)))): mover con INI 1 = 10, INI 3 = 7, INI ≥ 5 = 5.
              - La UT es un valor inmutable: ninguna operación modifica el tiempo
                actual compartido.
              - El coste total del turno lo calcula el servidor; el valor declarado
                por un cliente se ignora.
Dependencias: REQ-001
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Núcleo de reglas
- **En el juego original:** Funcionaba; el servidor confiaba en el coste enviado por el cliente.
- **Relacionado:** [[ANA-002]], [[DEC-006]]
