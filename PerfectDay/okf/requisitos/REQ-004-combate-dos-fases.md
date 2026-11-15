---
id: REQ-004
type: requisito
title: "Combate en dos fases"
status: borrador
tags: [requisito, reglas, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-005, REQ-013]
  related: [ANA-004, DEC-007, DEC-018]
---

# REQ-004 — Combate en dos fases

```text
ID:           REQ-004
Título:       Combate en dos fases
Descripción:  El ataque se resuelve con una función de impacto (multiplicador por
              ATQ−DEF y tirada) y una función de daño (FUE + fuerza del arma − RES,
              mínimo 1, por el multiplicador, con crítico y roce), parametrizadas
              por datos.
Criterios:    - Impacto simple: max(0.1, 1 + 0.1·(ATQ−DEF) + (r1−0.5)).
              - Daño simple: max(1, FUE + fuerzaArma − RES) · impacto; r2 ≥ 0.9
                crítico ×2, r2 ≤ 0.1 roce ×0.5; la variante 'alta' usa 2·FUE, ×4 y
                ×0.1.
              - Umbrales y multiplicadores de crítico/roce, coeficiente de FUE y
                atributos ofensivo/defensivo son parámetros de datos, no constantes
                de código.
              - Una unidad muere cuando su daño acumulado ≥ VIT.
              - Daño y VIT son enteros en escala ×100 (VIT 2 = 200 PV); cada daño se
                redondea a entero al aplicarse; la interfaz muestra 121, nunca 1,21
                (DEC-018).
              - El resultado informa explícitamente de crítico y roce.
              - Las tiradas usadas quedan registradas en el evento AtaqueResuelto.
              - Tests golden reproducen las fórmulas con tiradas fijadas.
Dependencias: REQ-005, REQ-013
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Núcleo de reglas
- **En el juego original:** Funcionaba. La escala de daño era double y la UI lo mostraba ×100; el crítico nunca se informaba.
- **Relacionado:** [[ANA-004]], [[DEC-007]], [[DEC-018]]
