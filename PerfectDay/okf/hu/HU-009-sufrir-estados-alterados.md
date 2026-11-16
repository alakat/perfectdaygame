---
id: HU-009
type: hu
title: "Aplicar y sufrir estados alterados"
status: borrador
tags: [hu, reglas, hito-H1, iteracion-1]
relations:
  traces_to: [REQ-009]
  depends_on: [HU-001, HU-014]
  related: [DEC-007]
---

# HU-009 — Aplicar y sufrir estados alterados

```text
ID:           HU-009
Título:       Aplicar y sufrir estados alterados
Actor:        Jugador
Acción:       aplica estados alterados (parálisis, veneno) a enemigos y ve su efecto
              en el tiempo
Beneficio:    desgastar y controlar al rival más allá del daño directo
Descripción:  Los estados alterados se definen en datos como composición de
              modificadores, efecto periódico opcional y duración, y se instancian
              por aplicación. Sus ticks y su fin son sucesos de la pila de
              activación y se replican a todos los clientes mediante eventos.
Escenario:    Un arma envenenada aplica veneno; cada 10 UT la víctima pierde el 10 %
              de su VIT hasta que el estado expira a las 30 UT.
Happy Path:   StateApplied crea una instancia propia; cada tick emite StateTicked
              con su daño y tras él se comprueban muertes y fin de partida; al
              expirar, StateCleared.
Errores:      Los atributos modificados no bajan de 0; la duración no crece sin
              límite al reaplicar; una víctima no comparte instancia con otra.
Criterios:    - Parálisis por defecto MOV −3 durante 20 UT; veneno 10 % de VIT cada
                10 UT durante 30 UT.
              - Cada aplicación crea una instancia propia.
              - Suelo en 0 para atributos modificados.
              - Tras cada tick con daño se comprueban muertes y fin de partida.
Dependencias: Mandatory: HU-001, HU-014
              Weak: —
```

- **Hito:** H1 — Simulación determinista (fase F1 de [[ESP-003]])
- **Épica:** Núcleo de reglas
- **Requisitos:** [[REQ-009]]
- **Casos de test:** [[TC-117]] (camino feliz, unitario) · [[TC-118]] (camino de error, unitario)
- **Relacionado:** [[DEC-007]]
