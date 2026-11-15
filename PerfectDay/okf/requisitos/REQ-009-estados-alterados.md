---
id: REQ-009
type: requisito
title: "Estados alterados"
status: borrador
tags: [requisito, reglas, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-001]
  related: [ANA-005, DEC-007]
---

# REQ-009 — Estados alterados

```text
ID:           REQ-009
Título:       Estados alterados
Descripción:  Los estados se definen en datos como composición de modificadores,
              efecto periódico opcional (cada N UT) y duración; se instancian por
              aplicación desde una plantilla.
Criterios:    - Parálisis por defecto: MOV −3 durante 20 UT; veneno: 10 % de VIT
                cada 10 UT durante 30 UT.
              - Cada aplicación crea una instancia propia (no compartida entre
                víctimas) y su duración no crece sin límite.
              - Los atributos modificados tienen suelo en 0.
              - Tras cada tick que cause daño se comprueban muertes y fin de
                partida.
              - Los estados se replican a todos los clientes mediante eventos.
Dependencias: REQ-001
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Núcleo de reglas
- **En el juego original:** Funcionaban en un jugador; instancia compartida entre víctimas, noZeroLess sin efecto, no se replicaban en multijugador.
- **Relacionado:** [[ANA-005]], [[DEC-007]]
