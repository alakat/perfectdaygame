---
id: REQ-011
type: requisito
title: "Muerte y condiciones de victoria"
status: borrador
tags: [requisito, reglas, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-001]
  related: [ANA-002, ANA-008]
---

# REQ-011 — Muerte y condiciones de victoria

```text
ID:           REQ-011
Título:       Muerte y condiciones de victoria
Descripción:  La partida termina cuando se cumple su condición de victoria; la de
              serie es la aniquilación (gana el último bando con unidades). Las
              condiciones son extensibles por datos.
Criterios:    - Aniquilación implementada y comprobada tras cada suceso.
              - Al terminar, el servidor emite PartidaTerminada con ganador y motivo
                a TODOS los clientes.
              - El esquema admite nuevas condiciones (p. ej. sobrevivir N UT, matar
                al líder) sin cambiar el protocolo.
Dependencias: REQ-001
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Núcleo de reglas
- **En el juego original:** Solo SEARCH_AND_DESTROY; el cliente multijugador nunca se enteraba del final.
- **Relacionado:** [[ANA-002]], [[ANA-008]]
