---
id: TC-403
type: test
title: "Enciclopedia: enlaces cruzados entre unidad, arma y apoyo"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-2, enciclopedia]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-aprender.spec.ts]
  related: [DEC-051]
---

# TC-403 — Enciclopedia: enlaces cruzados entre unidad, arma y apoyo

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, `?modo=enciclopedia&falso=1`)
- **Especificación:** [[ESP-007]] (Ola 2, carril F)
- **Datos de prueba:** Lancero (lanza, daga, apoyo Muro de escudos).
- **Pasos:** en el Lancero pulsar el enlace a la Lanza; en la Lanza pulsar «La usan: Lancero»; en el Lancero pulsar su apoyo.
- **Resultado esperado:** cada enlace cambia de sección y destaca la entrada de destino: Lanza (con su rejilla), de vuelta el Lancero, y Muro de escudos, que enlaza al Lancero como unidad que lo da.
- **Evidencia:** `tests/evidence/<fecha>/TC-403/` (capturas).
