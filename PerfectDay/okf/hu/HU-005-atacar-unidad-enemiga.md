---
id: HU-005
type: hu
title: "Atacar a una unidad enemiga"
status: borrador
tags: [hu, reglas, hito-H1, iteracion-1]
relations:
  traces_to: [REQ-004, REQ-005]
  depends_on: [HU-001, HU-003, HU-014]
  related: [DEC-007, DEC-014, DEC-018, ESP-004]
---

# HU-005 — Atacar a una unidad enemiga

```text
ID:           HU-005
Título:       Atacar a una unidad enemiga
Actor:        Jugador
Acción:       ataca con un arma de su unidad a un enemigo dentro del alcance
Beneficio:    dañar y eliminar al ejército rival
Descripción:  El ataque se resuelve en dos fases (función de impacto y función de
              daño) parametrizadas por datos, con crítico y roce. Los alcances y
              áreas de efecto son formas parametrizables (cruz, rombo Manhattan con
              exclusiones, cuadrado) sin línea de visión. El daño se maneja como
              entero en escala ×100.
Escenario:    La unidad activa elige arma y objetivo dentro del alcance; el servidor
              tira y emite AtaqueResuelto con tiradas, impacto, daño y crítico/roce.
Happy Path:   Impacto = max(0.1, 1 + 0.1·(ATQ−DEF) + (r1−0.5)); daño = max(1, FUE +
              fuerzaArma − RES) · impacto con crítico ×2 (r2 ≥ 0.9) y roce ×0.5 (r2
              ≤ 0.1); el daño se redondea a entero y se acumula.
Errores:      Un objetivo fuera de alcance, aliado o inexistente provoca un rechazo
              con código de error sin consumir UT. La validación de alcance y el
              listado de casillas alcanzables nunca divergen (bug de la lanza
              corregido).
Criterios:    - Tests golden reproducen impacto y daño con tiradas fijadas,
                incluidas las variantes 'alta'.
              - Cuerpo a cuerpo (4 ortogonales), lanza (cruz radio 2) y arco
                (Manhattan 2–3 sin (1,1), 16 casillas) reproducidos con primitivas.
              - El evento AtaqueResuelto informa explícitamente de crítico y roce y
                contiene las tiradas.
              - Daño y VIT enteros en escala ×100 (VIT 2 = 200 PV).
Dependencias: Mandatory: HU-001, HU-003, HU-014
              Weak: —
```

- **Hito:** H1 — Simulación determinista (fase F1 de [[ESP-003]])
- **Épica:** Núcleo de reglas
- **Requisitos:** [[REQ-004]], [[REQ-005]]
- **Casos de test:** [[TC-108]] (camino feliz, unitario) · [[TC-109]] (camino feliz, unitario) · [[TC-110]] (camino de error, unitario)
- **Relacionado:** [[DEC-007]], [[DEC-014]], [[DEC-018]], [[ESP-004]]
