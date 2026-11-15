---
id: REQ-041
type: requisito
title: "IA heurística"
status: borrador
tags: [requisito, unjugador, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-040]
  related: [ANA-009]
---

# REQ-041 — IA heurística

```text
ID:           REQ-041
Título:       IA heurística
Descripción:  IA básica: si hay enemigo a alcance ataca al de menor vida restante;
              si no, se acerca al enemigo más cercano; usa su mejor acción
              disponible.
Criterios:    - Reproduce como mínimo la heurística original (SimpleBrain).
              - Considera arma primaria y secundaria y hechizos.
              - Arquitectura por funciones de valoración ampliable (utility AI) sin
                cambiar el protocolo.
Dependencias: REQ-040
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** Un jugador e IA
- **En el juego original:** SimpleBrain: siempre arma primaria; no atacaba si la primaria era un hechizo; bloqueaba el bucle 1,5 s.
- **Relacionado:** [[ANA-009]]
