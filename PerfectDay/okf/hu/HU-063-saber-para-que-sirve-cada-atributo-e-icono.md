---
id: HU-063
type: hu
title: "Saber para qué sirve cada atributo e icono"
status: borrador
tags: [hu, unjugador, hito-S2, iteracion-2]
relations:
  traces_to: [REQ-090]
  depends_on: [HU-041]
  related: [ESP-011, ESP-012]
---

# HU-063 — Saber para qué sirve cada atributo e icono

```text
ID:           HU-063
Título:       Saber para qué sirve cada atributo e icono
Actor:        Jugador
Acción:       Consulta el significado de cualquier icono de la interfaz
Beneficio:    Aprender el juego sin salir de la partida
Descripción:  Cada icono muestra su nombre y su utilidad al pasar el ratón o
              enfocarlo, y una leyenda reúne todos los iconos por grupos.
Escenario:    Un jugador nuevo no sabe en qué se diferencian Ataque y Fuerza.
Happy Path:   Pasa por el icono de Fuerza y lee que suma daño a cada golpe; pulsa
              «?» y repasa en la leyenda el resto de atributos.
Errores:      Si un concepto no tiene icono propio se muestra el genérico de su
              grupo con su nombre.
Criterios:    - Los ocho atributos tienen icono, nombre completo y explicación
              - La leyenda se abre con «?» y con H, y se cierra con Escape
              - El texto del tooltip y el de la leyenda son el mismo
Dependencias: Mandatory: HU-041
              Weak: —
```

- **Hito:** S2 — La Senda v2 (fase R1 a R3 de [[ESP-012]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-090]]
- **Casos de test:** TC-580..TC-829, escritos por los carriles de [[ESP-012]] §6.5
- **Relacionado:** [[ESP-011]], [[ESP-012]]
