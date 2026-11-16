---
id: HU-024
type: hu
title: "Iniciar sesión con OAuth"
status: borrador
tags: [hu, multijugador, hito-H3, iteracion-1]
relations:
  traces_to: [REQ-038]
  related: [DEC-017]
---

# HU-024 — Iniciar sesión con OAuth

```text
ID:           HU-024
Título:       Iniciar sesión con OAuth
Actor:        Jugador
Acción:       inicia sesión con Google o Discord y elige su alias visible
Beneficio:    jugar online con una identidad persistente sin crear contraseñas
Descripción:  La identificación usa un proveedor OAuth (Google y Discord); el juego
              no gestiona contraseñas. La sesión usa un token con caducidad. No hay
              modo invitado. En el entorno de test existe un proveedor OAuth falso
              para los E2E de dos jugadores. Las unidades creadas quedan ligadas a
              la cuenta del autor.
Escenario:    Un jugador nuevo entra con Discord, elige alias y llega al lobby.
Happy Path:   Tras el login el jugador tiene sesión válida, alias visible y acceso
              al lobby.
Errores:      Un token caducado o manipulado se rechaza y devuelve al login; el
              proveedor OAuth falso no existe fuera del entorno de test; sin sesión
              no se accede al lobby.
Criterios:    - Login con Google y con Discord; token con caducidad; alias elegido
                por el jugador.
              - Sin modo invitado.
              - Proveedor OAuth falso solo en test.
              - Unidades ligadas a la cuenta del autor.
Dependencias: Mandatory: —
              Weak: —
```

- **Hito:** H3 — Alfa jugable (fase F3 de [[ESP-003]])
- **Épica:** Multijugador
- **Requisitos:** [[REQ-038]]
- **Casos de test:** [[TC-148]] (camino feliz, e2e) · [[TC-149]] (camino de error, integracion)
- **Relacionado:** [[DEC-017]]
