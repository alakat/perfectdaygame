---
id: HU-045
type: hu
title: "Administrar el reloj de la senda"
status: borrador
tags: [hu, unjugador, hito-S, iteracion-2]
relations:
  traces_to: [REQ-075]
  depends_on: [HU-043]
  related: [HU-034, ESP-008, ESP-009]
---

# HU-045 — Administrar el reloj de la senda

```text
ID:           HU-045
Título:       Administrar el reloj de la senda
Actor:        Jugador
Acción:       consulta el día y la hora y decide cuándo marchar, cuándo descansar y
              a qué hora llegar a cada batalla
Beneficio:    que el tiempo sea un recurso también entre batallas y que la senda
              dure varios días con sus noches
Descripción:  La cabecera muestra el día, la hora, la franja y las horas que quedan
              hasta el plazo. Marchar, combatir y descansar mueven el reloj.
              Descansar cuesta provisiones. Pasado el plazo los rivales cuestan más;
              más de 24 horas sin acampar ponen a la compañía en vigilia.
Escenario:    Son las 19:10 del día 1 y la siguiente parada de Ana es una élite a
              120 minutos: con su compañía diurna de 3 unidades decide acampar hasta
              el alba, antes de marchar, pagando 6 provisiones.
Happy Path:   Cada opción muestra antes de elegirla su coste en provisiones, la hora
              de llegada y la luz resultante; al elegirla el reloj se actualiza.
Errores:      Sin provisiones el descanso se permite avisando de que no cura. Pasado
              el plazo, la pantalla previa a la batalla avisa del recargo rival.
Criterios:    - La senda empieza el día 1 a las 06:00 y el plazo es la medianoche
                que cierra el día 3.
              - El reloj avanza la duración de cada marcha, las UT finales de cada
                batalla y cada descanso.
              - Un alto cuesta 1 provisión por unidad y acampar 2; en una parada de
                campamento, la mitad.
              - Pasado el plazo el presupuesto rival sube un 10 % por hora empezada,
                hasta el 50 %.
              - Con más de 24 horas sin acampar, todas las unidades sufren
                Agotamiento hasta acampar.
Dependencias: Mandatory: HU-043
              Weak: HU-034
```

- **Hito:** S — La Senda (fase R1 a R3 de [[ESP-009]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-075]]
- **Casos de test:** TC-440..TC-579, escritos por los carriles de [[ESP-009]] §7
- **Relacionado:** [[HU-034]], [[ESP-008]], [[ESP-009]]
