---
id: DEC-089
type: decision
title: "Producción de los assets gráficos con ChatGPT: inventario puntuado y pipeline de solicitud, validación y corrección"
status: vigente
tags: [decision, arte, assets, interfaz, nivel-alta]
relations:
  traces_to: [ESP-011]
  implemented_by: [okf/arte/assets/tools/pipeline.py, okf/arte/assets/inventario]
  refines: [DEC-086, DEC-087]
  supersedes: [DEC-039]
  related: [DEC-090]
---

# DEC-089 — Producción de los assets gráficos con ChatGPT: inventario puntuado y pipeline de solicitud, validación y corrección

```text
ID:            DEC-089
Fecha:         2026-12-02
Nivel:         alta
Título:        Producción de los assets gráficos con ChatGPT: inventario puntuado y
               pipeline de solicitud, validación y corrección
Decisión:      El arte procedural (DEC-039) se sustituye por assets de pixel art
               generados con ChatGPT a través de Codex CLI (sesión de ChatGPT, nunca
               clave de API). (1) Todo asset nace en el inventario
               okf/arte/assets/inventario/*.json con su descripción (prompt) y su
               checklist; las descripciones pasan un ciclo de scoring con rúbrica de
               seis dimensiones, mejora y segunda evaluación antes de generar.
               (2) Cada asset sigue el pipeline solicitud → recorte por croma magenta y
               reducción → comprobaciones técnicas por programa → validación visual de
               ChatGPT contra el checklist → corrección (hasta 3 intentos); lo que no
               pasa queda «a revisar». (3) De cada mini solo se genera el bando rojo
               (tela de bando carmesí); el bando azul se deriva por programa girando el
               tono, así ambos bandos son idénticos salvo el color. Bando A (compañía)
               azul, bando B (rival) rojo. (4) Un sprite ancla (el Soldado) fija escala
               y estilo de todas las minis. (5) Los suelos son texturas cuadradas que el
               programa proyecta al rombo isométrico; el cortado infinito son tiras
               opacas; los iconos se generan en hojas de 4×4 que se cortan por programa.
               (6) Si se agotan los créditos, el pipeline espera y reanuda solo.
Razón:         Miki (2026-12-02) pide inventariar todos los assets, puntuar y mejorar
               sus descripciones y generarlos con ChatGPT sin esperar su validación,
               con atención a las minis por modelo y bando. Derivar el azul por programa
               evita pagar dos generaciones por mini y garantiza que los dos bandos
               coincidan. Descartado: generar cada bando por separado (inconsistente y
               el doble de créditos) y un icono por imagen (unas 270 generaciones).
Trazabilidad:  Especificación: ESP-011 (se actualizará al integrar los assets)
               Código: okf/arte/assets/tools/pipeline.py; okf/arte/assets/inventario/;
               okf/arte/assets/scoring/ (puntuaciones v1 y v2 y notas de cambios)
Sustituye a:   DEC-039 (cuando los assets se integren en el cliente; hasta entonces el
               arte procedural sigue en uso)
Relacionadas:  [[DEC-086]], [[DEC-087]], [[DEC-090]]
Estado:        vigente (generación en curso; integración en el cliente pendiente de la
               revisión de Miki)
```
