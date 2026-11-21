---
id: TC-498
type: test
title: "Élites y jefes"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-043, ESP-009]
  implemented_by: [packages/senda/test/rivals.test.ts]
---

# TC-498 — Élites y jefes

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-043]]
- **Datos de prueba:** senda.json real sin malos encuentros ni modificadores sorteados; semillas 1 a 12.
- **Pasos:** entrar en una élite, en los jefes de La Marca y El Paso y en el jefe final; vencer a un jefe.
- **Resultado esperado:** la élite sale de una plantilla de élite y usa solo su cantera, su nombre, su perfil y su presupuesto (con el `mult` de la plantilla); el jefe de cada acto sale de una plantilla de jefe de la familia que toca según el orden barajado con la subsemilla «jefes», y los de La Marca y El Paso son de familias distintas, con rango ampliado; el jefe final sale de su plantilla y lleva su núcleo; tras un jefe la compañía recupera recompensaJefe.cura.
- **Evidencia:** `tests/evidence/<fecha>/TC-498/elites.json`, `tests/evidence/<fecha>/TC-498/jefes.json`.
