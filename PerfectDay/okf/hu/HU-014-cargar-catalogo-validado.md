---
id: HU-014
type: hu
title: "Cargar un catálogo de contenido validado"
status: borrador
tags: [hu, contenido, hito-H1, iteracion-1]
relations:
  traces_to: [REQ-020]
  related: [DEC-005, ESP-004]
---

# HU-014 — Cargar un catálogo de contenido validado

```text
ID:           HU-014
Título:       Cargar un catálogo de contenido validado
Actor:        Desarrollador
Acción:       añade o modifica contenido (unidades, armas, estados, terrenos...) en
              el catálogo de contenido y lo carga
Beneficio:    ampliar el juego sin tocar código y detectar errores de datos al
              instante
Descripción:  Todo el contenido se define en un catálogo de contenido versionado,
              validado por el esquema de contenido y con referencias cruzadas
              resueltas. Las definiciones solo usan primitivas parametrizables por
              clave. El catálogo tiene versión y hash, y la partida registra con
              cuál se jugó.
Escenario:    Se añade una unidad nueva que reutiliza primitivas existentes y se
              arranca el servidor.
Happy Path:   El catálogo se valida, se calcula su hash y la unidad nueva está
              disponible sin recompilar.
Errores:      Un error de esquema o una referencia rota produce un mensaje con
              fichero, ruta y causa y el arranque se detiene de forma controlada
              (nunca un cierre silencioso).
Criterios:    - Ninguna definición referencia clases de código.
              - Errores con fichero, ruta y causa.
              - Versión y hash del catálogo registrados en la partida.
              - Unidad nueva con primitivas existentes sin tocar código.
Dependencias: Mandatory: —
              Weak: —
```

- **Hito:** H1 — Simulación determinista (fase F1 de [[ESP-003]])
- **Épica:** Contenido y creación de unidades
- **Requisitos:** [[REQ-020]]
- **Casos de test:** [[TC-127]] (camino feliz, unitario) · [[TC-128]] (camino de error, unitario)
- **Relacionado:** [[DEC-005]], [[ESP-004]]
