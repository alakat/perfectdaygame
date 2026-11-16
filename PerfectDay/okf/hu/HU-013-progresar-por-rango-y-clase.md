---
id: HU-013
type: hu
title: "Progresar por rango según la clase de unidad"
status: borrador
tags: [hu, reglas, hito-H1, iteracion-1]
relations:
  traces_to: [REQ-014, REQ-021]
  depends_on: [HU-003, HU-014]
  related: [HU-016, DEC-018, DEC-005, ESP-004]
---

# HU-013 — Progresar por rango según la clase de unidad

```text
ID:           HU-013
Título:       Progresar por rango según la clase de unidad
Actor:        Jugador
Acción:       recluta una unidad de rango alto y recibe sus puntos de atributo
              repartidos según su clase de unidad
Beneficio:    tener veteranos más fuertes cuya progresión refleje su arquetipo
Descripción:  Las clases de unidad se definen en el catálogo de contenido con
              nombre, descripción y pesos de progresión. Al crear una unidad con un
              rango, recibe puntos extra (3/5/7/9/13/17) repartidos según los pesos
              de su clase con el generador con semilla del servidor; el resultado es
              visible antes de confirmar el ejército. Crear clases nuevas desde el
              editor de unidades llega en H4.
Escenario:    Al componer su ejército el jugador elige un capitán arquero y ve sus
              atributos finales antes de confirmar.
Happy Path:   El servidor reparte los puntos del rango según los pesos de la clase
              de unidad y devuelve los atributos resultantes de forma reproducible
              con la semilla.
Errores:      Una clase cuyos pesos no suman 1 se rechaza al cargar el catálogo; el
              reparto nunca se hace en el cliente.
Criterios:    - Puntos por rango y pesos por clase son datos; la suma de pesos se
                valida (= 1).
              - Las 6 clases originales y la clase sanador existen como datos (mago
                corregido, asesino con tabla propia).
              - El reparto se hace en el servidor y es visible antes de confirmar el
                ejército.
              - Una clase nueva en datos se usa en una unidad sin desplegar código.
Dependencias: Mandatory: HU-003, HU-014
              Weak: HU-016
```

- **Hito:** H1 — Simulación determinista (fase F1 de [[ESP-003]])
- **Épica:** Núcleo de reglas
- **Requisitos:** [[REQ-014]], [[REQ-021]]
- **Casos de test:** [[TC-125]] (camino feliz, unitario) · [[TC-126]] (camino de error, unitario)
- **Relacionado:** [[HU-016]], [[DEC-018]], [[DEC-005]], [[ESP-004]]
