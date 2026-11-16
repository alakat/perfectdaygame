---
id: HU-039
type: hu
title: "Protegerse de entradas maliciosas"
status: borrador
tags: [hu, plataforma, hito-H5, iteracion-1]
relations:
  traces_to: [REQ-071]
  depends_on: [HU-021, HU-024, HU-017]
  related: [DEC-004, DEC-017]
---

# HU-039 — Protegerse de entradas maliciosas

```text
ID:           HU-039
Título:       Protegerse de entradas maliciosas
Actor:        Jugador
Acción:       juega sabiendo que el servidor valida toda entrada externa y protege
              sus credenciales
Beneficio:    no sufrir trampas, caídas ni robos de cuenta provocados por otros
              jugadores
Descripción:  Toda entrada externa (mensajes, unidades, mapas) se valida por
              esquema; no se deserializan objetos arbitrarios; hay límites de tamaño
              y frecuencia de mensajes; no hay contraseñas propias (OAuth), los
              tokens caducan y los secretos OAuth están fuera del repositorio.
Escenario:    Un cliente malicioso inunda la sala y envía cargas sobredimensionadas.
Happy Path:   Los mensajes legítimos se procesan con normalidad mientras los
              abusivos se rechazan.
Errores:      Mensajes por encima del límite de tamaño o frecuencia se rechazan (y
              el cliente se desconecta si persiste); ningún secreto aparece en el
              repositorio.
Criterios:    - Sin deserialización de clases arbitrarias.
              - Límites de tamaño y frecuencia de mensajes.
              - Tokens con caducidad; secretos OAuth fuera del repositorio.
Dependencias: Mandatory: HU-021, HU-024, HU-017
              Weak: —
```

- **Hito:** H5 — Iteración cerrada (fase F5 de [[ESP-003]])
- **Épica:** Plataforma y calidad
- **Requisitos:** [[REQ-071]]
- **Casos de test:** [[TC-178]] (camino feliz, integracion) · [[TC-179]] (camino de error, integracion)
- **Relacionado:** [[DEC-004]], [[DEC-017]]
