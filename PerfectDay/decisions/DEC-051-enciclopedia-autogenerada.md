---
id: DEC-051
type: decision
title: "Enciclopedia autogenerada desde el catálogo vigente"
status: vigente
tags: [decision, cliente, enciclopedia, catalogo, nivel-media]
relations:
  traces_to: [ESP-007, REQ-026]
  implemented_by: [apps/client/src/game/encyclopedia.ts, apps/client/src/game/learn.ts, apps/client/src/ui/Enciclopedia.tsx, apps/client/src/ui/App.tsx]
  related: [DEC-005, DEC-016, DEC-036, DEC-039, DEC-043, DEC-052]
---

# DEC-051 — Enciclopedia autogenerada desde el catálogo vigente

```text
ID:            DEC-051
Fecha:         2026-11-18
Nivel:         media
Título:        Enciclopedia autogenerada desde el catálogo vigente
Decisión:      (1) La enciclopedia es una pantalla del cliente accesible desde la portada
               (botón «Enciclopedia») y por URL (?modo=enciclopedia), sin sesión. No es una
               partida: ?modo=enciclopedia no crea opciones de partida.
               (2) Se genera al 100 % desde el catálogo resuelto con una función pura
               (buildEncyclopedia): una entrada por cada unidad, arma, hechizo, apoyo,
               estado y terreno, con sus datos, textos derivados de los datos (formas de
               alcance, efectos, modificadores) y enlaces cruzados calculados (unidad ->
               acciones, contraataque y apoyo; arma o hechizo -> unidades que lo usan y
               estado que aplica; apoyo -> unidades que lo dan; estado -> armas y hechizos
               que lo aplican). No hay ningún texto escrito a mano por entrada: la única
               prosa es la descripción que ya trae la unidad en el catálogo.
               (3) Fuente: si el servidor (real o falso) ofrece catálogo vigente (DEC-036,
               GET /catalog sin sesión), se usa ese, que incluye las unidades de la
               comunidad; si no hay servidor o falla, el catálogo embebido. La pantalla
               dice cuál usa (data-origen vigente | embebido).
               (4) Una unidad es «de la comunidad» si tiene authorId o un authorAlias que
               no es «PerfectDay»; se muestra con su autor y su versión (DEC-016).
               (5) Búsqueda solo por nombre, sin distinguir mayúsculas ni acentos, sobre
               todas las secciones; si la pestaña elegida no tiene resultados se enseña la
               primera que sí. Las rejillas de alcance y área reutilizan la rejilla 9×9 del
               editor (ShapeGridView) y los sprites, la biblioteca procedural (DEC-039);
               una unidad sin sprite usa la variante 1 de su clase.
Razón:         REQ-026 pide enciclopedia del catálogo y O2-5 la da «casi gratis» si sale de
               los datos (DEC-005): al publicar un jugador una unidad, su entrada y los
               enlaces de sus armas aparecen sin tocar código ni documentación.
               Descartado: textos de ayuda escritos por unidad (se desfasan del catálogo y
               no cubren las unidades de la comunidad); exigir sesión (la enciclopedia es
               material de aprendizaje, debe verse antes de registrarse); búsqueda en todo
               el texto (ruidosa con tan pocas entradas; se puede ampliar después);
               mostrar el desglose point-buy (ya está en el editor; aquí solo el coste).
Trazabilidad:  Especificación: okf/plan/ESP-007 (Ola 2, O2-5)
               Requisitos/HU: REQ-026
               Código: apps/client/src/game/encyclopedia.ts, apps/client/src/game/learn.ts,
               apps/client/src/ui/Enciclopedia.tsx, App.tsx, ola2-aprender.css
               Tests: TC-400, TC-401, TC-402, TC-403, TC-404
Relacionadas:  [[DEC-005]], [[DEC-016]], [[DEC-036]], [[DEC-039]], [[DEC-043]], [[DEC-052]]
Estado:        vigente (incorporada al integrar la rama experimental, 2026-11-18)
```
