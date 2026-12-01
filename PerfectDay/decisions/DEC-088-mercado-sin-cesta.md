---
id: DEC-088
type: decision
title: "Mercado sin cesta: cada compra se aplica al momento y no se deshace"
status: vigente
tags: [decision, interfaz, roguelite, nivel-media]
relations:
  traces_to: [ESP-011]
  related: [DEC-086, DEC-060]
---

# DEC-088 — Mercado sin cesta: cada compra se aplica al momento y no se deshace

```text
ID:            DEC-088
Fecha:         2026-12-01
Nivel:         media
Título:        Mercado sin cesta: cada compra se aplica al momento y no se deshace
Decisión:      Desaparece la cesta del mercado de ESP-011 §5.8. Pulsar «Comprar» en un
               artículo cobra sus provisiones y lo entrega en ese instante; no hay
               «deshacer». Antes de comprar, el artículo enseña su precio y las
               provisiones que quedarían; si no alcanzan, el botón está apagado con el
               motivo. Sustituye a la regla de la cesta (provisiones − total = resto,
               pagar al final) de ESP-011 §5.8 y al término «Cesta del mercado».
Razón:         Miki (2026-12-01), al revisar el mercado de la dirección «Cartucho
               isométrico»: «no habrá cesta de la compra: si compras se obtiene y no hay
               deshacer». Cada compra es una decisión con consecuencias, como el resto
               del roguelite.
Trazabilidad:  Especificación: ESP-011 §5.8 (se actualizará)
               Código: apps/client/src/ui/senda/Paradas.tsx (mercado), en la prueba de
               la rama perfectday/exp-cartucho
Relacionadas:  [[DEC-086]], [[DEC-060]]
Estado:        vigente (decisión de Miki del 2026-12-01)
```
