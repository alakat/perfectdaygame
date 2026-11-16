---
id: HU-019
type: hu
title: "Definir terrenos en datos"
status: borrador
tags: [hu, mapas, hito-H1, iteracion-1]
relations:
  traces_to: [REQ-050]
  depends_on: [HU-014]
  related: [DEC-010, DEC-014]
---

# HU-019 — Definir terrenos en datos

```text
ID:           HU-019
Título:       Definir terrenos en datos
Actor:        Desarrollador
Acción:       define tipos de terreno con coste de paso, transitabilidad y etiquetas
              en el catálogo de contenido
Beneficio:    añadir variedad táctica de terreno sin tocar código
Descripción:  Los terrenos se definen en datos con coste de paso, transitable y
              etiquetas, sin línea de visión. De serie existen hierba (1), árbol (1)
              y roca (3). Todo el sistema usa la rejilla lógica con x hacia la
              derecha e y hacia abajo.
Escenario:    Se añade un terreno 'pantano' con coste 2 y se usa en un mapa de
              prueba.
Happy Path:   El núcleo de reglas usa el coste del nuevo terreno al calcular
              movimiento sin cambios de código.
Errores:      Un terreno con coste negativo o sin campo transitable se rechaza al
              validar el catálogo; una casilla no transitable nunca es alcanzable.
Criterios:    - Terrenos de serie hierba (1), árbol (1), roca (3).
              - Añadir un terreno no requiere código.
              - Un único sistema de coordenadas documentado.
Dependencias: Mandatory: HU-014
              Weak: —
```

- **Hito:** H1 — Simulación determinista (fase F1 de [[ESP-003]])
- **Épica:** Campo de batalla y mapas
- **Requisitos:** [[REQ-050]]
- **Casos de test:** [[TC-137]] (camino feliz, unitario) · [[TC-138]] (camino de error, unitario)
- **Relacionado:** [[DEC-010]], [[DEC-014]]
