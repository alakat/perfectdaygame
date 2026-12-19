---
id: TC-719
type: test
title: "Avisos del rival: Sentencia con la unidad que la lleva y despliegue fuera de zona"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [tests/e2e/v2-senda-previa.spec.ts]
  related: [DEC-079, DEC-137]
---

# TC-719 — Avisos del rival: Sentencia con la unidad que la lleva y despliegue fuera de zona

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-052]]
- **Datos de prueba:** `conSentencia(marchar(nueva()))`: la primera unidad rival marcada con Sentencia y el aviso en su sitio (la Sentencia solo sale desde el acto 2); `marchar(plazoVencido(nueva()))` para los refuerzos.
- **Pasos:** continuar en la pantalla previa y leer los avisos; sustituir el guardado por el del plazo vencido y continuar.
- **Resultado esperado:** los avisos son los de `rival.avisos`; el de Sentencia nombra el arquetipo que la lleva y esa unidad lleva su insignia; con el plazo vencido sale el aviso «refuerzos» con su número y el de `refuerzosPlazo`.
- **Evidencia:** `tests/evidence/<fecha>/TC-719/`: `NN-aviso-de-sentencia.png`, `NN-aviso-de-refuerzos.png`.
- **Cambio (DEC-137):** se retiró la parte de refuerzos por el plazo vencido; se comprueba que no sale el aviso de recargo.
