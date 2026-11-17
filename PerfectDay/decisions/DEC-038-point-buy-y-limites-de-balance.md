---
id: DEC-038
type: decision
title: "Point-buy y límites de balance en datos, calibrados con duelos IA"
status: borrador
tags: [decision, contenido, balance, unidades, f4, nivel-media]
relations:
  traces_to: [ESP-006, ESP-004, REQ-024, REQ-023, REQ-010, HU-018, HU-010]
  implemented_by:
    [
      packages/content/src/pointBuy.ts,
      packages/content/src/schema.ts,
      packages/content/data/catalog.json,
      packages/content/scripts/migrate/migrate.ts,
      packages/rules-core/src/decide.ts,
      packages/ai/src/duel.ts,
      packages/ai/src/index.ts,
      apps/sim/src/calibrate.ts,
    ]
  related: [DEC-016, DEC-026, DEC-028, DEC-036, DEC-037]
---

# DEC-038 — Point-buy y límites de balance en datos, calibrados con duelos IA

```text
ID:            DEC-038
Fecha:         2026-11-17
Nivel:         media
Título:        Point-buy y límites de balance en datos, calibrados con duelos IA
Decisión:      Fórmula única (packages/content/src/pointBuy.ts) que usan servidor y
               editor: costeMínimo = max(1, round(base + Σ attrWeights·attr +
               Σ valor(acción distinta) + valor(contraataque si no es una acción) +
               valor(apoyo))). Valor de arma = base + strength·fuerza +
               reachCell·(casillas de alcance − 1) + areaCell·casillas de área +
               hit·E[impacto] + damage·E[daño] + preparationUt·UT + onHitState; con
               E[impacto] = E[max(min, base + attrCoef·2 + luck·(r − 0.5))] y
               E[daño] = E[multiplicador crítico/roce]·(sourceCoef + min/2), para que
               ninguna primitiva salga gratis. Valor de hechizo = (base +
               Q·(effect[tipo] + effectPower·potencia) + pm·PM + reachCell·(alcance −
               1) + areaCell·área + castUt·UT) · (1 − failChance·coef), Q = E[impacto]
               ·E[daño] si es de daño. Valor de apoyo = base + influenceCell·casillas
               + Σ(modifierAdd·add + modifierMult·(mult − 1)). Cada acción y apoyo con
               suelo 0; las acciones repetidas cuentan una vez; desglose entero por
               mayor resto (suma exactamente el total). Coeficientes en
               rules.pointBuy: atributos ATQ 1.05, DEF 0.3, FUE 0.6, RES 0.4, INI
               0.25, VIT 0.8, AM 0.3, MOV 0.3; arma base −2.4, fuerza 0.3, alcance
               0.4, área 0.3, impacto 2, daño 0.35, preparación −0.05, estado 1.4;
               hechizo efecto daño 1.1 / cura 2 / estado 1.5 / daño plano 2 / % VIT 2
               / muerte 3, potencia 0.5, PM −0.015, alcance 0.9, área 0.3, UT −0.05,
               fallo 1; apoyo base 0.1, casilla 0.05, add 0.2, mult 1. Límites en
               rules.balance: atributo ≤ 6, suma ≤ 20, fuerza ≤ 6, acciones ≤ 4,
               nombre ≤ 40, descripción ≤ 500, área ≤ 24 casillas, alcance ≤ 40.
               Contenido de F4 (T4.4): castUt por hechizo (castCost en rules-core, por
               defecto rules.costs.cast); el mago lanza spell.magic_missile (antes
               dos dagas); hechizo de estado de ejemplo spell.paralyze (castUt 10).
               La IA prefiere un hechizo de daño a un arma y se acerca hasta su
               alcance; uno de estado solo si no hay a quién golpear. Calibración:
               duel() asimétrico (cada semilla en los dos bandos) y apps/sim
               calibrate → tests/results/pointbuy-calibration.json.
Razón:         Criterio de ESP-004/ESP-006: las 8 originales a ±15 % de su coste
               (resultado: −13,3 % a +13,3 %) y baseCost < mínimo ⇒ error. Los costes
               originales son inconsistentes entre sí (el soldado y el lancero ganan
               ~85 % de duelos a igual presupuesto, el druida ~20 %), así que ninguna
               fórmula a ±15 % los iguala; con los mínimos la dispersión de victorias
               medias baja de 0,216 a 0,182 (20 partidas por pareja). Coeficientes
               obtenidos por programación lineal con cotas mínimas (ningún atributo
               gratis) y redondeados. Riesgos asumidos: apoyos baratos (0,7 por un
               +2), contraataque gratis si es una de las acciones (forma del
               contrato), fuerza lineal (0,3/punto) aunque el daño base
               max(min, FUE·coef + fuerza − RES) crece mucho a fuerza baja: un arco
               de fuerza 2 de un arquero ATQ 3 hace de media 2·1,1·1,05·100 = 231 PV a
               un soldado (VIT 2 = 200 PV), cifra correcta de la calculadora del
               editor (desequilibrio de contenido, no de cálculo), y tres originales (asesino, curandero, lancero) con mínimo
               por encima de su coste histórico (no se validan, DEC-036). Se
               recalibrará con balance por simulación masiva (OPP-010, iteración 2).
               Alternativas descartadas: sumar cada valor redondeado (los atributos
               bajos saldrían gratis); hechizo de daño del mago con PM o fuerza
               cambiados (contradice los valores canónicos de DEC-007).
Trazabilidad:  Especificación: okf/plan/ESP-006 §2, §3.1, §4 (T4.2, T4.4); ESP-004 §4.4
               Requisitos/HU: REQ-024, REQ-023, REQ-010, HU-018, HU-010
               Código: packages/content/src/pointBuy.ts, packages/content/data/catalog.json
               (vía scripts/migrate/migrate.ts), packages/rules-core/src/decide.ts,
               packages/ai/src/{duel,index}.ts, apps/sim/src/calibrate.ts
               Tests: TC-119, TC-120, TC-135, TC-136, TC-308, TC-312, TC-315
Relacionadas:  [[DEC-016]], [[DEC-026]], [[DEC-028]], [[DEC-036]], [[DEC-037]]
Estado:        propuesta (pendiente de revisión de Miki)
```
