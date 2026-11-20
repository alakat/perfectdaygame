---
id: HU-045
type: hu
title: "Administrar el reloj de la senda"
status: borrador
tags: [hu, unjugador, hito-S, iteracion-2]
relations:
  traces_to: [REQ-075]
  depends_on: [HU-042, HU-049]
  related: [HU-048, ESP-008, ESP-009, ESP-010]
---

# HU-045 — Administrar el reloj de la senda

```text
ID:           HU-045
Título:       Administrar el reloj de la senda
Actor:        Jugador
Acción:       consulta el día, la franja y el tramo y decide cuándo marchar, cuándo
              descansar y con qué luz llegar a cada batalla
Beneficio:    que el tiempo sea un recurso también entre batallas y que la senda
              dure varios días con sus noches
Descripción:  La cabecera muestra el día, las franjas, los tramos de la franja
              actual y los que quedan hasta el plazo. Marchar, combatir y descansar
              gastan tramos. Descansar cuesta provisiones. Pasado el plazo los
              rivales llevan refuerzos; más de 40 tramos sin acampar ponen a la
              compañía en vigilia.
Escenario:    Ana llega en el tercer tramo del ocaso del día 1 ante una élite con su
              compañía diurna y decide acampar hasta el alba pagando 9 provisiones.
Happy Path:   Cada opción muestra antes de elegirla su coste en provisiones, los
              tramos que gasta, la franja en la que termina y su riesgo; al elegirla
              el reloj avanza exactamente eso.
Errores:      Sin provisiones suficientes se puede descansar pero no cura, y se
              avisa. Acampar menos de 10 tramos cuenta como un alto y se avisa
              antes.
Criterios:    - El reloj avanza un número entero de tramos en cada acción.
              - Acampar termina la vigilia; un alto no.
              - Pasado el plazo, la pantalla previa a la batalla muestra los
                refuerzos rivales.
              - La vela de la vigilia muestra los tramos sin acampar.
Dependencias: Mandatory: HU-042, HU-049
              Weak: HU-048
```

- **Hito:** S — La Senda (fase R1 a R3 de [[ESP-009]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-075]]
- **Casos de test:** TC-440..TC-579, escritos por los carriles de [[ESP-009]] §7
- **Relacionado:** [[HU-048]], [[ESP-008]], [[ESP-009]], [[ESP-010]]
