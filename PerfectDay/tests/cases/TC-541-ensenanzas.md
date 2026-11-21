---
id: TC-541
type: test
title: "Enseñanzas en encuentros, botín y mercado"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [packages/senda/test/teach.test.ts]
  related: [DEC-057]
---

# TC-541 — Enseñanzas en encuentros, botín y mercado

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** senda.json real de un acto; encuentros de prueba con enseñanzas de arma, hechizo, apoyo y «azar»; botín con solo la entrada de enseñanza; mercado con muchas ofertas de enseñanza; todos los encuentros reales.
- **Pasos:** elegir las opciones con la unidad elegida; enseñar un apoyo a una unidad que ya tenía otro y las acciones al máximo; leer `Pendiente` de una encrucijada y de un botín con ids «azar»; comprar una enseñanza en el mercado; resolver todos los encuentros reales por todas sus opciones disponibles.
- **Resultado esperado:** la unidad aprende lo enseñado (evento `ensenanzaAprendida` con `origen`) y su variante del catálogo derivado lo lleva y valida; el apoyo nuevo sustituye al anterior sin gastar acción; los «azar» se ven resueltos y son los que se aprenden; el precio de cada enseñanza es el de su tipo más `recargoLuz` en las de luz, por `multPrecio` y hacia arriba; los encuentros tienen ids únicos y se resuelven sin error, «La ofrenda del túmulo» incluida.
- **Evidencia:** `tests/evidence/<fecha>/TC-541/ensenanzas.json` y `encuentros-reales.json`.
