---
id: TC-726
type: test
title: "Una opción que no cambia ninguna acción lo dice expresamente y enseña lo que no cambia"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-064, ESP-012]
  implemented_by: [tests/e2e/v2-senda-ascenso.spec.ts]
  related: [DEC-079]
---

# TC-726 — Una opción que no cambia ninguna acción lo dice expresamente y enseña lo que no cambia

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-064]]
- **Datos de prueba:** `enAscenso()`; la primera opción que no cambia ningún número de arma ni hechizo según `cambiosAscenso` (o la Vitalidad ofrecida, si ninguna lo cumple).
- **Pasos:** enfocar esa opción con el teclado.
- **Resultado esperado:** «qué cambia» es de ese atributo y dice «No cambia ninguna de sus acciones.»; lo que no cambia incluye los números de sus armas.
- **Evidencia:** `tests/evidence/<fecha>/TC-726/`: `NN-no-cambia-ninguna-accion.png`.
