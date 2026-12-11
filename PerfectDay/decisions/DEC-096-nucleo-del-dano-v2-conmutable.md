---
id: DEC-096
type: decision
title: "Núcleo del daño v2: sin azar, crítico condicional, vida de dos cifras y fórmula única, como conjunto de reglas conmutable"
status: vigente
tags: [decision, combate, reglas, balance, nucleo, nivel-alta]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/content/data/reglas.json, packages/rules-core/src/formulas.ts, packages/content/src/reglas.ts, packages/senda/src/catalog.ts]
  supersedes: [DEC-006, DEC-007, DEC-018, DEC-027, DEC-074, DEC-083, DEC-085]
  related: [DEC-048, DEC-095, DEC-097]
---

# DEC-096 — Núcleo del daño v2: sin azar, crítico condicional, vida de dos cifras y fórmula única, como conjunto de reglas conmutable

```text
ID:            DEC-096
Fecha:         2026-12-08
Nivel:         alta
Título:        Núcleo del daño v2: sin azar, crítico condicional, vida de dos cifras y fórmula única, como conjunto de reglas conmutable
Decisión:      Para todos los modos (La Senda, en línea, puzles, reto diario, práctica):
               1. Daño sin tiradas: redondeo(max(0,34; coef·FUE + fuerza − RES) ×
                  max(0,1; 1 + 0,1·(ATQ − DEF)) × crítico × 15). PV máx = VIT × 30.
               2. Un solo crítico ×1,5, sin azar ni roce: si el golpe es el impacto de un
                  ataque preparado, si el objetivo tiene un estado perjudicial o si el
                  atacante recibe un apoyo ofensivo. No se acumulan; se informa la causa.
               3. Los rivales usan la misma fórmula (se retiran impacto base 0,4, mínimo
                  0,5 y la VIT mínima de la compañía). El hacha pierde el doble
                  coeficiente. En La Senda: arquero y asesino +1 VIT y +1 FUE, druida
                  +1 VIT; rivales con VIT × 0,4 y RES − 1.
               4. Conjunto de reglas conmutable: v1 (las originales) se conserva íntegro
                  y se vuelve a ella con "activo": "v1" en packages/content/data/
                  reglas.json o con PD_REGLAS=v1 / VITE_PD_REGLAS=v1. Cada pieza (d1,
                  d2, d3, p03) se apaga por separado; solo el paquete está calibrado.
                  Una senda guardada con otro conjunto no se carga: aviso, sin corromper.
               5. Calibración: presupuesto base 35 → 32, umbral del rango 2 40 → 45.
                  Desviaciones aceptadas por Miki (2026-12-08): indicadores 19, 22 y 30
                  del modo clásico. El 34 (hito de Los Noctámbulos, 26,4 %) sigue fuera:
                  ningún mínimo entero lo mete en rango (11 → 26,4 %; 12 → 3,2 %). El 27
                  (anchos frente a altos, 11,3) se decide tras la prueba de Miki.
Razón:         Miki (2026-12-08) eligió el paquete completo (D-1, D-2, D-3) para todos
               los modos y exigió poder deshacer cualquier cambio de mecánicas. Con v1
               el daño iba de 75 a 900 PV contra 200 de vida: el combate lo decidía el
               azar y los rivales usaban una fórmula oculta. Descartado: rango sin azar
               (D-9, rechazado por Miki).
Trazabilidad:  Especificación: okf/plan/ESP-013-nucleo-del-dano-v2.md (anexo A)
               Casos: TC-980..999, TC-1000..1005; calibración en
               tests/evidence/2026-12-08/TC-998/calibracion.md
               Código: packages/content/data/reglas.json, catalog.json, senda.json,
               puzzles.v2.json; packages/rules-core; packages/senda; apps/server;
               apps/sim; apps/client (rama perfectday/exp-ola2)
Sustituye a:   DEC-006 (dos tiradas), DEC-007 (valores del hacha), DEC-018 (escala ×100,
               crítico y roce), DEC-027 (PV = VIT × escala), DEC-074 (valores de
               calibración), DEC-083 punto 1 (VIT mínima) y DEC-085 (FUE −1 del
               asesino), todas en parte y solo con v2: siguen vigentes para v1
Relacionadas:  [[DEC-048]], [[DEC-095]], [[DEC-097]], [[DEC-072]]
Estado:        vigente (v2 activo) en la rama experimental; pendiente de que Miki la valide jugando
```
