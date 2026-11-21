---
id: TC-544
type: test
title: "De noche se ve peor y recortes del catálogo derivado"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-047, ESP-009]
  implemented_by: [packages/senda/test/light-teach.test.ts]
  related: [DEC-057, DEC-059]
---

# TC-544 — De noche se ve peor y recortes del catálogo derivado

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-047]]
- **Datos de prueba:** senda.json real de un acto; batallas sin enseñanzas de día, en el crepúsculo y de noche; «Arco del ocaso» y «Daga de sombra» reales; configuraciones de prueba con `alcanceNoche` extremo y enseñanzas de luz con ajustes desmedidos.
- **Pasos:** preparar las batallas y leer su catálogo; construir `runCatalog` con las configuraciones extremas y validarlo.
- **Resultado esperado:** de noche toda arma con `reach.max >= alcanceNoche.desde` (el arco entre ellas) pierde alcance en el catálogo de la batalla, que es el de los dos bandos, también sin enseñanzas; de día y en el crepúsculo se usa el catálogo base con los rivales (`rivalCatalog`) sin copiarlo; los hechizos no cambian; `reach.max` no baja de `reach.min`; fuerza, PM, `coef` y `add` se recortan a los límites del esquema y el derivado sigue validando.
- **Evidencia:** `tests/evidence/<fecha>/TC-544/noche-y-recortes.json`.
