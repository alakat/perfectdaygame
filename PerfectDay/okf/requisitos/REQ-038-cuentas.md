---
id: REQ-038
type: requisito
title: "Cuentas"
status: borrador
tags: [requisito, multijugador, prioridad-must, iteracion-1]
relations:
  related: [ANA-008, DEC-017]
---

# REQ-038 — Cuentas

```text
ID:           REQ-038
Título:       Cuentas
Descripción:  Los jugadores se identifican desde el MVP mediante OAuth (Google y
              Discord); el juego no gestiona contraseñas propias ni de terceros.
Criterios:    - Inicio de sesión con Google y con Discord; sesión con token con
                caducidad; alias visible elegido por el jugador.
              - Sin modo invitado en el MVP.
              - Proveedor de identidad de pruebas habilitado solo en el entorno de
                test (E2E de dos jugadores sin cuentas reales).
              - Las unidades creadas quedan ligadas a la cuenta del autor.
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Multijugador
- **En el juego original:** Login con la contraseña de Gmail pasada por línea de comandos.
- **Relacionado:** [[ANA-008]], [[DEC-017]]
