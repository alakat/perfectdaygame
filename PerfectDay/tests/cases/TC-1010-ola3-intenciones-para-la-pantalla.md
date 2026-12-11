---
id: TC-1010
type: test
title: "Intenciones para la pantalla: una cifra con v2, frase completa, objetivos amenazados; ocultas sin IA y con la ayuda apagada"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, exp-ola3, intencion-enemiga, d-5, rollback]
relations:
  traces_to: [ESP-011]
  implemented_by: [apps/client/test-v2/ola3-feedback.test.ts, apps/client/src/game/intenciones.ts, apps/client/src/net/LocalConnection.ts, apps/client/src/net/DraftConnection.ts, packages/content/src/reglas.ts, packages/content/data/reglas.json]
  related: [DEC-079, DEC-095, DEC-096]
---

# TC-1010 — Intenciones para la pantalla: una cifra con v2, frase completa, objetivos amenazados; ocultas sin IA y con la ayuda apagada

- **Tipo:** camino feliz y alternativo
- **Nivel:** unitario (Vitest, proyecto client-v2)
- **Historia de usuario o requisito:** [[ESP-011]] (interfaz de combate); ola 3 del análisis de feedback (`okf/plan/ANALISIS-feedback-y-dano.md`: D-5, A-01, A-02, A-09).
- **Datos de prueba:** partida v2 avanzada hasta que algún rival tiene un golpe previsto; conexiones locales de práctica (`?modo=practica`) y de hot-seat; `reglas.json` con `ayudas.intencionRival: false` y `PD_INTENCION=0`.
- **Pasos:** componer `intencionesVista` y `objetivosAmenazados`; preguntar `iaDe` a las conexiones; leer `ayudasActivas`.
- **Resultado esperado:** la cifra es un solo número y la frase dice «golpeará a <objetivo> … −N PV»; cada objetivo amenazado lleva a todos los rivales que irán a por él y su casilla; sin IA no hay intenciones; la práctica dice que B es IA y A no (y la conexión con borrador lo reenvía); en hot-seat ninguno; la ayuda está encendida por defecto y se apaga con el fichero o con la variable de entorno.
- **Evidencia:** `tests/evidence/<fecha>/TC-1010/intenciones-vista.json`.
