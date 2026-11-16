---
id: HU-006
type: hu
title: "Contraatacar automáticamente"
status: borrador
tags: [hu, reglas, hito-H1, iteracion-1]
relations:
  traces_to: [REQ-006]
  depends_on: [HU-005]
  related: [ANA-004]
---

# HU-006 — Contraatacar automáticamente

```text
ID:           HU-006
Título:       Contraatacar automáticamente
Actor:        Jugador
Acción:       ve cómo su unidad atacada responde con su arma de contraataque si
              alcanza al atacante
Beneficio:    que atacar tenga riesgo y el posicionamiento importe
Descripción:  Tras recibir un ataque, si el defensor sigue vivo y su arma de
              contraataque alcanza al atacante, contraataca una vez con sus propias
              tiradas. Un contraataque nunca provoca otro.
Escenario:    Un soldado atacado cuerpo a cuerpo responde; el mismo soldado atacado
              por un arquero a distancia 3 no responde.
Happy Path:   Tras AtaqueResuelto se emite un evento propio de contraataque con sus
              tiradas, calculado con las mismas funciones de impacto y daño.
Errores:      Si el defensor muere o su arma no alcanza al atacante, no hay
              contraataque; nunca se encadena un segundo contraataque.
Criterios:    - El contraataque valida el alcance de su propia arma (una daga no
                responde a un arco).
              - No hay contraataques encadenados.
              - El contraataque es un evento propio con sus tiradas.
Dependencias: Mandatory: HU-005
              Weak: —
```

- **Hito:** H1 — Simulación determinista (fase F1 de [[ESP-003]])
- **Épica:** Núcleo de reglas
- **Requisitos:** [[REQ-006]]
- **Casos de test:** [[TC-111]] (camino feliz, unitario) · [[TC-112]] (camino de error, unitario)
- **Relacionado:** [[ANA-004]]
