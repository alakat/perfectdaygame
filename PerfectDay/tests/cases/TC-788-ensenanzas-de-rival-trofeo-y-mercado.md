---
id: TC-788
type: test
title: "La élite deja un trofeo con quién lo llevaba; aprenderlo lo pone en la ficha y el mercado marca la oferta de rival"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-068, ESP-012]
  implemented_by: [tests/e2e/v2-senda-ensenanzas-rival.spec.ts]
  related: [DEC-057, DEC-079]
---

# TC-788 — La élite deja un trofeo con quién lo llevaba; aprenderlo lo pone en la ficha y el mercado marca la oferta de rival

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-068]]
- **Datos de prueba:** `enBotinConTrofeo()`: élite vencida con el rival reducido a una unidad que lleva una enseñanza de rival (`rivales.ensenables`); después, `enMercadoDeRival([id])`: mercado del acto `rivales.ensenanzaDeRival.actoMercado` con esa enseñanza en `ensenanzasVistas`.
- **Pasos:** continuar la senda en la recompensa de élite; comprobar la carta «Trofeo»; elegirla con una unidad válida y continuar; abrir la ficha de esa unidad desde la tira de la compañía; sustituir el guardado por el mercado.
- **Resultado esperado:** la carta «Trofeo» va la última, dice «Lo llevaba: …» (la `descripcion` de la opción), nombra la pieza como «(arma de rival)» o equivalente y enseña sus números (`numerosEnsenanza`, resueltos con `rivalCatalog`); tras elegirla, la unidad la ha aprendido y la ficha la nombra con sus números por luz; en el mercado la oferta de rival lleva la marca «Enseñanza de rival».
- **Evidencia:** `tests/evidence/<fecha>/TC-788/`: `NN-trofeo-en-la-recompensa.png`, `NN-trofeo-elegido.png`, `NN-ficha-con-la-ensenanza-de-rival.png`, `NN-oferta-de-rival-en-el-mercado.png`.
