---
id: HU-015
type: hu
title: "Migrar el contenido original"
status: borrador
tags: [hu, contenido, hito-H1, iteracion-1]
relations:
  traces_to: [REQ-025]
  depends_on: [HU-014]
  related: [DEC-007, ESP-004]
---

# HU-015 — Migrar el contenido original

```text
ID:           HU-015
Título:       Migrar el contenido original
Actor:        Desarrollador
Acción:       ejecuta el script de migración del contenido original al nuevo
              catálogo de contenido
Beneficio:    conservar las 8 unidades y demás contenido del juego original con los
              valores correctos
Descripción:  Un script reproducible convierte los .properties originales (8
              unidades, 8 armas, 2 hechizos, 3 apoyos, 2 estados alterados, 3
              alcances, 3 terrenos, 3 misiones) al formato del catálogo con los
              valores de la ruta data-driven, corrige Curandero y Cañón y genera un
              informe de diferencias.
Escenario:    Se lanza la migración sobre PerfectDay_MinisDatabase y se carga el
              resultado.
Happy Path:   El catálogo resultante pasa el esquema de contenido, las unidades
              rotas quedan corregidas y marcadas y el informe lista las diferencias
              con los valores hardcodeados descartados.
Errores:      Si falta o está corrupto un .properties de origen, la migración falla
              con un mensaje que identifica el fichero y no escribe un catálogo
              parcial.
Criterios:    - Script versionado y con test.
              - Curandero y Cañón corregidos y marcados.
              - Informe de migración con diferencias.
              - Dos ejecuciones producen un catálogo idéntico.
Dependencias: Mandatory: HU-014
              Weak: —
```

- **Hito:** H1 — Simulación determinista (fase F1 de [[ESP-003]])
- **Épica:** Contenido y creación de unidades
- **Requisitos:** [[REQ-025]]
- **Casos de test:** [[TC-129]] (camino feliz, unitario) · [[TC-130]] (camino de error, unitario)
- **Relacionado:** [[DEC-007]], [[ESP-004]]
