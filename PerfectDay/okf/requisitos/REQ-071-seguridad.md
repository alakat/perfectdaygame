---
id: REQ-071
type: requisito
title: "Seguridad"
status: borrador
tags: [requisito, nfr, prioridad-must, iteracion-1]
relations:
  depends_on: [REQ-035]
  related: [ANA-011, DEC-004]
---

# REQ-071 — Seguridad

```text
ID:           REQ-071
Título:       Seguridad
Descripción:  Toda entrada externa (mensajes, unidades, mapas) se valida por
              esquema; no se deserializan objetos arbitrarios; las credenciales se
              guardan con hash.
Criterios:    - Prohibida la deserialización de clases arbitrarias.
              - Límites de tamaño y frecuencia de mensajes.
              - Sin contraseñas propias (OAuth, DEC-017); tokens con caducidad;
                secretos OAuth fuera del repositorio.
Dependencias: REQ-035
```

- **Prioridad (MoSCoW):** Must · **Iteración de desarrollo:** 1
- **Área:** No funcionales
- **En el juego original:** XStream 1.3 sobre datos del rival (RCE); contraseña de Gmail por CLI.
- **Relacionado:** [[ANA-011]], [[DEC-004]]
