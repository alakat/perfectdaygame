---
id: TC-422
type: test
title: "La idea que enseña cada puzle es necesaria"
status: vigente
tags: [test, error-path, nivel-unitario, ola-2, puzles]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola2-puzles.test.ts]
  related: [DEC-050]
---

# TC-422 — La idea que enseña cada puzle es necesaria

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest, motor real)
- **Especificación:** [[ESP-007]] (Ola 2, O2-6, carril H)
- **Datos de prueba:** los puzles empaquetados y, por cada uno, la variante sin su idea (`alcance`, `distancia` y `contraataque`: prohibido atacar a distancia; `concentrar`: uno de los dos Arqueros no puede atacar, comprobado con cada uno).
- **Pasos:** resolver cada puzle sin su idea; resolverlo sin «¡A por ellos!».
- **Resultado esperado:** sin la idea no hay solución dentro del límite (búsqueda completa, sin cortar); sin «¡A por ellos!» sí la hay, así que la solución no depende de gastar tiradas con la carga. Todo puzle tiene su comprobación.
- **Evidencia:** `tests/evidence/<fecha>/TC-422/` (ideas-necesarias.json).
