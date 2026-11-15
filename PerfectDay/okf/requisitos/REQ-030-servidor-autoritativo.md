---
id: REQ-030
type: requisito
title: "Servidor autoritativo"
status: borrador
tags: [requisito, multijugador, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-035]
  related: [ANA-007, DEC-003]
---

# REQ-030 — Servidor autoritativo

```text
ID:           REQ-030
Título:       Servidor autoritativo
Descripción:  Un servidor dedicado ejecuta el núcleo de reglas y custodia el estado
              de cada partida; los clientes solo envían intenciones y reciben
              eventos de dominio y proyecciones de estado.
Criterios:    - Toda intención se valida en el servidor: turno, propiedad de la
                unidad, alcance, coste y estado.
              - Una intención inválida se rechaza con código de error y no altera el
                estado.
              - Cada sala procesa sus intenciones de forma secuencial y atómica (sin
                condiciones de carrera).
              - Un cliente modificado no puede alterar resultados (test con cliente
                falso).
Dependencias: REQ-035
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Multijugador
- **En el juego original:** P2P sobre Google Talk con el jugador anfitrión como 'servidor' y confianza en el cliente.
- **Relacionado:** [[ANA-007]], [[DEC-003]]
