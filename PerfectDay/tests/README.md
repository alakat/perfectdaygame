# Tests de PerfectDay

## Iteración 0 (análisis y plan): validación del OKF

Los casos TC-001..TC-009 comprueban que la base de conocimiento (`okf/`, `decisions/`, `GLOSARIO.md`) es un grafo válido, que el validador detecta los errores (caminos de error con data sets en `tests/data/`), que los generadores son idempotentes, que el OKF se exporta a HTML, que el plan y las historias de usuario cubren todos los requisitos de la iteración 1 (y cada HU tiene TC de camino feliz y de error) y que el validador detecta plantillas HU incompletas (TC-009, E10).

```bash
# desde la raíz del proyecto (PerfectDay/)
python3 tests/run_tests.py          # ejecuta todos los casos, guarda evidencias y genera el informe
python3 tools/validate_okf.py       # solo valida el grafo del OKF
```

Requisitos: Python 3 con PyYAML, Google Chrome (capturas headless) y el conversor `md2html` (`~/.claude/tools/md_to_html/converter.py`).

## Estructura

| Ruta | Contenido | Git |
|---|---|---|
| `tests/cases/` | Definición de casos `TC-NNN-<slug>.md` (type: test) | sí |
| `tests/data/` | Data sets `DS-NNN-<slug>/` y su descriptor `DS-NNN-<slug>.md` | sí |
| `tests/evidence/<AAAA-MM-DD>/<TC>/` | Evidencias: capturas, logs, JSON del validador, HTML exportados | no |
| `tests/results/` | `report.html` (autocontenido, capturas embebidas) y `results-<fecha>.json` | no |

## F0: código (unitarios, E2E y despliegue)

```bash
pnpm install
pnpm run check      # formato, lint, tipos, unitarios (Vitest), build y E2E (Playwright)
pnpm test           # solo unitarios → tests/results/unit.json
pnpm e2e            # solo E2E → capturas en tests/evidence/<fecha>/<TC>/ y tests/results/e2e.json
python3 tests/run_tests.py   # todo, incluido Docker (TC-022), e informe único report.html
```

`run_tests.py` lanza Vitest y Playwright y agrega sus resultados (DEC-023): TC-020/021 (E2E), TC-022 (Docker Compose; sin Docker en marcha queda **NO EJECUTADO**, nunca PASS) y TC-023 (unitarios). En un test E2E, el título empieza por su TC y las capturas se toman con `evidencia(page, "paso")` de `tests/e2e/evidence.ts`. Requisitos adicionales: Node 24+, pnpm 10 y `pnpm exec playwright install chromium`.

## F1: contenido (packages/content)

```bash
pnpm --filter @perfectday/content migrate   # .properties originales → packages/content/data/{catalog.json,maps/*.tmj}
pnpm test                                   # incluye TC-125..130, TC-137..140 (parte de contenido)
```

La migración valida el catálogo y los mapas antes de escribir (nunca deja un catálogo parcial) y deja el informe de diferencias en `tests/evidence/<fecha>/migracion/informe-migracion.md`. Los tests de contenido guardan sus evidencias (JSON de errores, informe, salida de la CLI) en `tests/evidence/<fecha>/<TC>/`.

## F2: cliente mínimo jugable (apps/client, T2.3)

```bash
pnpm test    # TC-024: LocalConnection, registro de combate, pila visible, resaltados, proyección
pnpm e2e     # TC-164..167 (HU-032/HU-033), TC-025 (partida completa contra la IA), TC-026 (botones)
```

Los E2E juegan en el navegador sin servidor de partida (conexión local con rules-core y la IA). Opciones por query string para que las partidas sean reproducibles y rápidas: `modo=practica|hotseat`, `semilla=N`, `anim=0..1` (0 = sin animaciones), `ia=ms` (pausa de la IA), `rechazar=Attack` (el «servidor» de prueba rechaza la siguiente intención de ese tipo, TC-167), `ejercito=soldier,archer`, `vista=iso`. El botón «Jugada de la IA» y la casilla «IA juega por mí» dejan que la IA proponga las intenciones del jugador.

## F2: sala autoritativa (apps/server, T2.2)

```bash
pnpm exec vitest run --project server        # integración: servidor real en memoria + clientes falsos (@colyseus/sdk)
docker compose up -d --build --wait          # despliegue; después, humo a través de nginx:
pnpm --filter @perfectday/server smoke http://localhost:8080/api 5
docker compose down
```

Los tests de integración (`apps/server/test/`) levantan Fastify + Colyseus en un puerto efímero con ventana de reconexión de 2 s (120 s en producción) y clientes falsos que reconstruyen el estado solo con eventos. Cubren TC-142, TC-143 (parte sala), TC-144, TC-145, TC-147 y la parte servidor de TC-103, TC-105 y TC-122; la partida completa con dos clientes IA, caída y vuelta a mitad es la base de TC-141/TC-146 (evidencia en `TC-146/`). Hasta F3 los jugadores entran con un nombre: TC-141 y TC-146 E2E usarán el proveedor OAuth falso cuando exista. Evidencias: logs de mensajes enviados/recibidos y JSON de resultados en `tests/evidence/<fecha>/<TC>/`.

## F3: cliente (apps/client, T3.4) y mapas (T3.6)

```bash
pnpm test    # TC-027 (api, conexiones de lobby/preparación, servidor falso, ejército, despliegue, ficha, barra, registro) y TC-139 (3 mapas + simulador en los nuevos)
pnpm e2e     # f3-cliente.spec.ts (TC-148, 150..153, 155, 156, 158, 159) y f3-partida.spec.ts (TC-168..171, 174, 175)
```

Los E2E de F3 del carril cliente no necesitan el servidor de F3: usan el **servidor falso** en memoria con `?falso=1` (cuentas con proveedor de pruebas, lobby con salas de Carla y Dani, rival simulado Bruno que acepta, compone, despliega y se declara listo; la partida se juega con la conexión local). Opciones: `retardo=ms` (reacción del rival), `rival=nadie|rechaza`, `plazo=s` (tiempo límite por fase), `enPartida=1` (la cuenta ya está en otra partida), además de `semilla`, `ia`, `anim` y `vista`. Los mismos casos contra el servidor real (dos navegadores con el proveedor OAuth falso) se hacen al integrar el carril S. Si el servidor no expone `/auth/providers` (servidor de F2), la portada ofrece la entrada antigua con nombre (TC-141/TC-146).

## F4: creación de unidades, carril S (servidor y reglas)

```bash
pnpm test                                      # TC-119/120 (castUt), TC-133..136, TC-302..312, TC-314, TC-315
pnpm --filter @perfectday/sim calibrate 10 60  # calibración del point-buy → tests/results/pointbuy-calibration.json (TC-136, TC-312)
```

- Unitarios: `packages/content/src/pointBuy.test.ts` (point-buy, filtro de nombres, referencias, límites de balance), `packages/rules-core/test/spells-victory.test.ts` (castUt), `packages/ai/test/duel.test.ts` (duelo asimétrico e IA con hechizos).
- Integración: `apps/server/test/units.test.ts` (API de unidades, catálogo vigente, instantánea, repetición por hash, 403/401/413, unidad manipulada, bot) y `apps/server/test/prep-snapshot.test.ts` (PrepSession con instantánea y revalidación al empezar). Evidencias: `http.log` con cada petición y respuesta, logs de clientes falsos y JSON en `tests/evidence/<fecha>/<TC>/`.
- Data sets: [[DS-006]] y [[DS-007]] en `tests/data/f4/`.

## F4: editor de unidades (apps/client, carril C)

```bash
pnpm test    # TC-320..328: formulario desde el esquema Zod, catálogo en línea con recarga por hash, borradores, rejilla 9×9, calculadora de daño, biblioteca de sprites, ficha y servidor falso
pnpm e2e -g "F4 editor"   # f4-editor.spec.ts: TC-131, TC-132, TC-329..335 con el servidor falso
```

El servidor falso (`?falso=1`) implementa la API de unidades en memoria (publicar, versiones, mis unidades, catálogo vigente con autoría), arranca con una unidad publicada por Carla, aplica un filtro de textos de servidor («idiota», «tonto», «basura») y fija la instantánea de catálogo en cada preparación; el rival simulado usa la última unidad publicada. `validacion=esquema` hace que `POST /units/validate` solo compruebe el esquema, para probar el 422 al publicar. Datos: [[DS-006]] y [[DS-320]]. Para probarlo tú: `pnpm dev`, abre `http://localhost:5173/?falso=1`, entra con el proveedor de pruebas y pulsa «Editor de unidades».

## F4: integración (H4 contra el servidor real)

```bash
pnpm e2e -g "TC-34"   # f4-online.spec.ts: TC-340 (crear, publicar y jugar con dos cuentas), TC-341 (inválida), TC-342 (API manipulada y no autor)
```

Dos navegadores con el proveedor de identidad falso contra el servidor real que levanta Playwright (cuentas Elena, Fede y Gael, distintas de las de `f3-online.spec.ts` para poder correr en paralelo). La base de datos de E2E (`tests/results/e2e.sqlite`) persiste entre ejecuciones, así que cada unidad lleva un sufijo único por ejecución. TC-342 llama a la API con `page.request` (cookie de sesión del navegador) y guarda `http.json` con cada petición y respuesta junto a las capturas. Datos: [[DS-340]] y [[DS-006]].

## Probarlo tú (vertical slice, H2)

Opción A, en desarrollo (recarga en caliente):

```bash
cd PerfectDay
pnpm install
pnpm dev            # servidor en :2567 y cliente en http://localhost:5173
```

Opción B, como en producción (Docker Desktop en marcha):

```bash
cd PerfectDay
docker compose up -d --build --wait     # http://localhost:8080
docker compose down                     # al terminar
```

Partida en línea: abre la URL en dos ventanas (una de ellas en incógnito o en otro navegador, para que cada una tenga su sesión). En la primera escribe un nombre y pulsa **Crear partida**; copia el código que aparece. En la segunda escribe otro nombre, pega el código y pulsa **Unirse**. Para probar la reconexión, recarga o cierra una de las dos durante la partida y vuelve antes de 120 s: la otra verá el aviso de desconexión. «IA juega por mí» deja que la IA juegue tu bando.

También en la portada: **Práctica contra la IA** y **Hot-seat** (dos jugadores en el mismo navegador), sin servidor.

## Probarlo tú (F3: cuentas, lobby y preparación)

Sin credenciales reales, con el proveedor de identidad de pruebas (nunca en producción):

```bash
cd PerfectDay
PD_AUTH_FAKE=1 pnpm dev       # http://localhost:5173
# o, como en producción:  docker compose -f compose.yaml -f compose.dev.yaml up -d --build   → http://localhost:8080
```

Abre dos ventanas (una en incógnito). En cada una: «Proveedor de pruebas» con un nombre → alias → «Entrar al lobby». En la primera crea una partida privada y copia el código; en la segunda pégalo y únete. Acepta la invitación, compón el ejército (presupuesto 100), el anfitrión elige mapa, despliega (a mano o automático), pulsa «Listo» en ambas y juega. También puedes crear una partida «contra la IA».

Credenciales reales (Google y Discord): copia `.env.example` a `.env` (en la raíz) y sigue sus comentarios; `pnpm dev` lo carga al arrancar (con `pnpm dev`, `PD_PUBLIC_URL=http://localhost:5173`; con Docker, `http://localhost:8080`). Si no hay ningún proveedor configurado, la portada lo avisa (TC-300). Google: console.cloud.google.com → APIs y servicios → pantalla de consentimiento (externa, ámbitos `openid` y `profile`) → Credenciales → ID de cliente OAuth (aplicación web) con URI de redirección `<PD_PUBLIC_URL>/api/auth/google/callback`. Discord: discord.com/developers/applications → New Application → OAuth2 → Client ID y Reset Secret, redirección `<PD_PUBLIC_URL>/api/auth/discord/callback`. Genera `PD_SESSION_SECRET` con `openssl rand -base64 48`.

## Probarlo tú (F4: editor de unidades)

Con el servidor real y el proveedor de identidad de pruebas:

```bash
cd PerfectDay
PD_AUTH_FAKE=1 pnpm dev       # servidor en :2567 y cliente en http://localhost:5173
```

1. Abre `http://localhost:5173` en dos ventanas (una en incógnito, para tener dos sesiones). En la primera, «Proveedor de pruebas» con el nombre **Elena** y confirma el alias; en la segunda, **Fede**.
2. **Crear la unidad (ventana de Elena):** pulsa «Editor de unidades» → en «Crear» elige la clase *Soldado* → «Unidad nueva». Ponle nombre (p. ej. «Falangista»).
3. **Arma nueva:** «+ Arma nueva», nombre «Sarisa», alcance forma `cross`, mínimo 1, máximo 2. Mira la rejilla 9×9 y la calculadora de daño. En «Acciones», elige «Sarisa (nueva)» como acción 1. Elige un sprite.
4. **Coste mínimo:** el panel «Coste mínimo» muestra el desglose y el mínimo que calcula el servidor. Si el coste base declarado es menor, pulsa «Ajustar al mínimo». Cuando «Validación» diga «El servidor acepta la unidad», pulsa **Publicar unidad** (debe decir «versión 1»).
5. **Usarla desde la otra cuenta:** Elena vuelve («Volver a mis unidades» → «Volver») y entra al lobby, crea una partida privada y copia el código. Fede entra al lobby, pega el código y se une, acepta. En la creación de ejército, Fede ve la unidad de Elena con «Elena · v1»: la añade con un arquero y envía el ejército; Elena compone el suyo. Elena elige mapa, los dos despliegan («Despliegue automático»), «Listo», y jugad (o marcad «IA juega por mí»). La unidad de Fede aparece en el tablero con el sprite elegido.
6. **Probar una inválida:** en el editor de Elena, unidad nueva de arquero con ATQ 8 (el formulario admite 0–10, pero el límite de balance es 6) y coste base 1: aparecen junto a cada campo «ATQ 8 supera el máximo 6» y «el coste declarado (1) es inferior al coste mínimo», y «Publicar» queda deshabilitado. Con ATQ 15 el error sale ya en el formulario (esquema), sin preguntar al servidor.
7. **Historial y volver al lobby:** abre el editor desde el lobby: tanto «Mis unidades» como «Editar unidad» tienen «Volver al lobby» (en «Editar unidad» pide confirmación, porque el borrador sin publicar se pierde). En el lobby, «Historial de publicaciones» muestra quién publicó cada unidad y sus armas, hechizos y apoyos nuevos, con una descripción breve (armas y hechizos tienen ahora campo «Descripción»). «Actualizar» lo recarga.
8. **Versiones:** en «Mis unidades», «Editar» la unidad publicada, cambia algo y «Publicar versión nueva» (versión 2); «Versiones» muestra el historial. Fede no puede publicar versiones de la unidad de Elena (lo comprueba TC-342 contra la API: 403).

## Probarlo tú (Ola 1 del roadmap, rama experimental)

Solo en la rama `perfectday/fable-creatividad` ([[ESP-007]]). Casos TC-350..TC-379 (`tests/e2e/ola1-*.spec.ts`, `apps/client/test/ola1-*.test.ts`, `apps/server/test/ranking.test.ts`, `packages/ai/test/profiles.test.ts`). Para lanzar los E2E sin parar un `pnpm dev` que ya ocupe 5173/2567: `PD_E2E_CLIENT_PORT=5180 PD_E2E_SERVER_PORT=2570 pnpm e2e`.

1. **Tablero con vida** (práctica, sin servidor): `http://localhost:5173/?modo=practica`. Pulsa «P» o el botón «Zona de peligro»; ataca y mira los números flotantes, el destello y la sacudida en crítico; el botón de sonido silencia los efectos sintetizados.
2. **Reto diario**: en la portada, «Reto diario». Juega (o marca «IA juega por mí»), mira la puntuación, la racha y «Copiar» el resultado; vuelve a la portada y verás el estado de hoy. Otro día: `?modo=reto&dia=2026-11-19`.
3. **Informe de batalla**: al terminar cualquier partida, la tabla por unidad y la unidad más valiosa de cada bando.
4. **Rivales con personalidad**: `?modo=practica&rival=cazadora` (también `agresiva`, `prudente`, `hechicera`).
5. **Clasificación y unidades más usadas** (con `PD_AUTH_FAKE=1 pnpm dev`, dos ventanas): juega una partida en línea entre dos cuentas con una unidad publicada; al volver al lobby verás la variación de puntos, la «Clasificación» y «Unidades más usadas».

## Probarlo tú (Ola 2 del roadmap, rama experimental)

Solo en la rama `perfectday/fable-creatividad` ([[ESP-007]]). Casos TC-380..TC-438 (`tests/e2e/ola2-*.spec.ts`, `apps/client/test/ola2-*.test.ts`). Todo es local: basta el cliente.

1. **Pronóstico de combate y línea de tiempo predictiva**: en una partida (`?modo=practica`), elige un arma y pasa el ratón por un enemigo al alcance: el panel «Pronóstico» da acierto, daño esperado, PV restantes y contraataque, y la pila de activación muestra en una fila fantasma cuándo volverás a actuar.
2. **Puzles tácticos**: portada → «Puzles tácticos» (cuatro puzles con dificultad en estrellas y «Puzle siguiente»). Resuélvelo, falla a propósito para ver «No era por ahí», y prueba «Ver solución».
3. **Enciclopedia**: portada → «Enciclopedia». Busca por nombre y salta de una unidad a su arma y de vuelta; con servidor incluye las unidades de la comunidad.
4. **Tutorial jugable**: portada → «Tutorial jugable»: cinco lecciones (mover y atacar, el tiempo es la moneda, la línea de tiempo, apoyos, hechizos) con la casilla objetivo resaltada en el tablero; al acabar la quinta, «Tutorial completado».
5. **Deshacer el movimiento**: en práctica, mueve una unidad: queda «en borrador» (ves los alcances de sus armas desde el destino); «Deshacer» la devuelve. Se confirma al elegir la siguiente acción. Se desactiva con el conmutador «Deshacer movimiento».
6. **Puzles con acción prohibida**: en «concentrar», «¡A por ellos!» se rechaza con su motivo.

## Probarlo tú (La Senda v2)

La Senda v2 ([[ESP-010]] diseño, [[ESP-011]] interfaz, plan en [[ESP-012]]) cambia el reloj (tramos), la experiencia (solo la gana quien participa), los rivales (plantillas de encuentro y asaltos), la derrota (perder termina la senda; muerte permanente por defecto), las plazas de despliegue y toda la interfaz. Casos TC-580..TC-829 (`packages/senda/test/v2-*.test.ts`, `apps/client/test/senda.test.ts`, `tests/e2e/v2-senda-*.spec.ts` y los `ola3-senda-*` adaptados); evidencias en `tests/evidence/<fecha>/<TC>/` e informe en `tests/results/report.html`.

Es local: basta el cliente. Se arranca en puertos propios, **nunca** en 5173 ni 2567 (son los de tu `pnpm dev`):

```bash
cd /Users/miki/Desarrollo/GIT/.claude/worktrees/senda-base/PerfectDay
pnpm install
PD_SERVER_URL=http://localhost:2587 pnpm --filter @perfectday/client exec vite --port 5187 --strictPort
# → http://localhost:5187/?modo=senda
```

Para ver la pantalla de combate nueva también en una partida en línea (DEC-077), arranca además el servidor en otra terminal, con los valores de prueba de los E2E:

```bash
cd /Users/miki/Desarrollo/GIT/.claude/worktrees/senda-base/PerfectDay
PD_AUTH_FAKE=1 PORT=2587 PD_PUBLIC_URL=http://localhost:5187 PD_DB_FILE=../../tests/results/prueba-v2.sqlite PD_SESSION_SECRET=e2e-secreto-solo-para-tests-0123456789 pnpm --filter @perfectday/server start
```

Al terminar, para los dos procesos: el cierre de cada ronda necesita 5187 y 2587 libres.

El guardado (`perfectday.senda.run.v2`), la crónica y el tutorial viven en el `localStorage` de `http://localhost:5187`. Una senda guardada por la versión 1 (`…run.v1`) se descarta al abrir La Senda con el aviso «Había una senda guardada de una versión anterior y se ha descartado». Para empezar de cero: herramientas del navegador → Aplicación → Local Storage → borra las claves `perfectday.senda.*`. Direcciones útiles: `?modo=senda&semilla=<n>` (senda concreta), `&anim=0` (sin animaciones: también apaga los latidos) e `&ia=0` (la IA rival sin pausa). Las semillas recomendadas son las de los datos de esta ronda: si el carril S recalibra `senda.json`, el rival de una parada puede cambiar, pero lo que se describe en cada paso se sigue viendo en la primera parada del tipo indicado.

Semilla recomendada para casi todo: **20261119** (la de los E2E), con La Guardia.

1. **Reloj por tramos y medidor del tramo** (semilla 20261119). La cabecera enseña las cuatro franjas (alba, día, ocaso, noche) con la actual iluminada y los 10 tramos de la franja actual: gastados apagados, el actual con borde claro y los que quedan en el color de la franja; al lado, «Día 1 · Alba · tramo K de 10», el plazo («quedan N tramos»), la vela de la vigilia, las provisiones, las plazas y el sello del modo. Ninguna pantalla enseña horas. En el mapa, pulsa una parada elegible: el panel de detalle da los tramos de marcha, el día y la franja de llegada y su luz, y la cabecera marca el tramo de llegada con borde dorado discontinuo (o «Acabarías en …» si cae en otra franja). «Marchar» confirma. En la batalla, la cabecera compacta lleva el **medidor del tramo**: marca «IA juega por mí» y mira cómo la barra se llena con las UT y el contador de tramos gastados sube; el marco del tablero toma el color de la luz.
2. **Muerte permanente y modo clásico.** «Senda nueva» → bajo las compañías, el selector «Muerte permanente» viene activado y su frase dice «Quien cae en combate no vuelve. La puntuación vale × …»; desactívalo y la frase pasa a «Las unidades caen y vuelven heridas…». El sello del modo sale en la cabecera, en «Continuar», en el fin, en la crónica y en el texto de compartir. Con muerte permanente, una unidad que cae aparece como **muerta** con su epitafio tras la batalla; en el modo clásico, como caída con los PV con los que vuelve. Perder una batalla termina la senda en los dos modos. El modo no se puede cambiar con la senda empezada.
3. **Experiencia y participación** (semilla 20261119, primera batalla). En la pantalla de despliegue, cada tarjeta dice «En batalla · ganará Experiencia si participa» o «Reserva · no gana Experiencia». Tras ganar, la parte de arriba enseña la Experiencia de cada unidad (lo que tenía y lo ganado, con el desglose «+10 batalla · +5 más valiosa…»); las que no participaron salen apagadas con el motivo («Desplegada: no llegó a combatir», «Reserva: no participó»). La carta de botín «Experiencia» solo se puede dar a quien participó. Fuera de la batalla la experiencia solo se compra: «Entrenar» en un campamento.
4. **Plazas de despliegue.** La compañía empieza con 3 plazas («Plazas: 3/6» en la cabecera). Con **Los Cazadores** (cuatro unidades) el druida queda en la reserva al desplegar: la fila de estandartes enseña las plazas compradas, la siguiente con candado y precio (pulsarla abre el cuadro informativo: aquí no se compra) y «¿Potenciar o añadir?» compara la plaza con un recluta tipo y con lo que se podría comprar con las mismas provisiones. La plaza se compra en un **mercado** (puesto «Intendencia», a la cesta y «Pagar») o en un **campamento**; al comprarla sube el contador y el máximo de la batalla siguiente.
5. **Plantillas de encuentro y asaltos** (semilla 20261119). En el mapa, el panel de una parada de combate da la plantilla del rival, su número de unidades por asalto y sus avisos; en esta semilla las dos primeras paradas despliegan fuera de su zona y la pantalla previa enseña en el mini tablero las **casillas reales** del rival (en rojo, con su número). El jefe del primer acto tiene dos asaltos: al ganar el primero no hay «Tras la batalla»; se vuelve a la misma pantalla en modo **relevo** («Asalto 1 ganado»), con las caídas bloqueadas y el asalto 2 resaltado. Recargar a mitad del segundo asalto lo retoma («asalto 2 de 2» en la cabecera).
6. **Sentencia.** Aparece en algunas élites desde el acto 2 (y en batallas de ciertas plantillas desde el acto 3), con una probabilidad: la pantalla previa avisa «Lleva Sentencia» con la unidad que la lleva y, en combate, una insignia de peligro marca a esa unidad. Para verlo sin jugar dos actos, ejecuta `PD_E2E_CLIENT_PORT=5191 PD_E2E_SERVER_PORT=2591 pnpm e2e tests/e2e/v2-senda-combate.spec.ts` y mira las capturas de TC-742 en `tests/evidence/<fecha>/TC-742/`.
7. **Ficha de unidad y leyenda.** En el mapa, pulsa una tarjeta de la tira de la compañía: la ficha se abre en un popup de tres columnas (identidad con afinidad por franja y huecos vacíos; atributos con su base, las fichas de cada ajuste y el efectivo en verde o rojo; acciones con daño y acierto «contra un Soldado de rango 1», coste en UT y mini rejilla de alcance); las flechas pasan a la unidad anterior o siguiente y Escape la cierra. En combate, pulsa una unidad (propia o rival) → «Ficha completa», o pulsa **F** para la unidad activa. La tecla **H** (o el botón «?» de la cabecera) abre una sola leyenda de iconos en cualquier pantalla; si se abre sobre la ficha, Escape cierra primero la leyenda y después la ficha. Todo se puede hacer con el teclado (Tabulador, Intro y Espacio; en el despliegue manual, las casillas de tu zona también).
8. **Ascenso con previsualización.** Cuando una unidad alcanza el umbral de su rango siguiente (tras una victoria o un entrenamiento), la pantalla de ascenso enseña la unidad entera, una tarjeta por atributo ofrecido y, al pasar o enfocar una, «Qué cambia»: atributos, PV, PM y, para cada arma o hechizo, daño y acierto antes → después contra el Soldado de rango 1; si el atributo no cambia ninguna acción, lo dice. Nada se aplica hasta pulsar «Confirmar». Para llegar rápido: elige la carta de botín «Experiencia» o entrena en un campamento.
9. **Enseñanzas de rival.** Al vencer a una **élite** o a un **jefe**, la recompensa añade la carta **«Trofeo»** con una enseñanza que llevaba alguna unidad vencida: «Lo llevaba: <unidad>» y sus números; solo la pueden aprender las unidades con hueco de acción (un apoyo sustituye al que tenga). La carta «Enseñanza» de un botín normal puede ser también de rival. Desde el acto 2, el mercado ofrece una enseñanza de rival entre las ya vistas, marcada «Enseñanza de rival». La ficha la nombra «(arma de rival)» con sus números por luz. Las capturas de TC-788 lo enseñan sin jugar.
10. **Fin y crónica.** Al vencer al jefe final, al perder o al abandonar («Abandonar» en la cabecera): el sello del modo junto al resultado, las muertas con retrato y epitafio, la puntuación desglosada con el multiplicador del modo, los desbloqueos y el texto de compartir («La Senda · muerte permanente · …»). «Otra senda» vuelve al inicio, donde la crónica guarda las mejores puntuaciones y los epitafios con su sello y los desbloqueos (Los Errantes al terminar el primer acto; La Vieja Guardia y la ascensión 1 al vencer al jefe final; Los Noctámbulos, venciendo con el mínimo de batallas de noche o en el crepúsculo que dice su requisito).
11. **Recorrido completo sin jugar.** `PD_E2E_CLIENT_PORT=5191 PD_E2E_SERVER_PORT=2591 pnpm e2e tests/e2e/v2-senda-recorrido.spec.ts` encadena inicio, mapa, previa, relevo, botín, ascenso, mercado, campamento, jefe final, fin y crónica en los dos modos (TC-786 y TC-787) y deja una captura por pantalla.

## Ola 1 de feedback del combate (rama experimental)

Previsión sobre la barra de vida (D-6), bocadillo sencillo y arma descrita por su daño (D-8), estados visibles al aplicarse y perderse (A-08) y animación del ataque preparado (P-11): TC-967..TC-979.

```bash
pnpm exec vitest run apps/client/test/exp-ola1-combate.test.ts    # TC-967..TC-969 (lógica)
# TC-970..TC-979 en el navegador, a 1280×720 y con puertos propios para no chocar con un `pnpm dev`:
PD_E2E_CLIENT_PORT=5192 PD_E2E_SERVER_PORT=2592 \
  pnpm exec playwright test -c tests/e2e/playwright.config.ts tests/e2e/exp-ola1-combate.spec.ts
```

Las escenas (posiciones, PV, estados, orden de activación y ataques preparados) se fabrican con el núcleo en `tests/e2e/combate-fixtures.ts` y se inyectan como una batalla de La Senda guardada. Capturas en `tests/evidence/<fecha>/EXP-OLA1/<TC>/` y copia en `okf/arte/exp-arte/o1c-<TC>-*.png` (`PD_CAPTURAS` cambia esa carpeta). Ganchos de E2E del tablero: `__pdBarras()` (PV, tono y color de cada barra), `__pdRotulos()` (rótulos mostrados) y `__pdCargas()` (ataques preparados en curso).

### La interfaz de combate con las reglas v2 (ola 2)

Con el conjunto de reglas v2 activo ([[ESP-013]]; daño sin tiradas y crítico condicional) la misma interfaz enseña una sola cifra («Quita N PV», «Lo deja en X PV» o «Lo derriba»), un solo tramo en la barra de vida y la causa del crítico («Crítico: el objetivo está Envenenado», «Crítico: te apoya <nombre>», «Crítico: ataque preparado») en la frase del bocadillo, en una marca sobre cada objetivo al elegir el arma y en el número flotante del golpe: TC-1000..TC-1005.

```bash
pnpm exec vitest run --project client-v2      # TC-1000..TC-1003 (lógica, PD_REGLAS=v2)
# TC-970..TC-979 y TC-1004..TC-1005 en el navegador con el conjunto activo:
PD_E2E_CLIENT_PORT=5192 PD_E2E_SERVER_PORT=2592 \
  pnpm exec playwright test -c tests/e2e/playwright.config.ts \
  tests/e2e/exp-ola1-combate.spec.ts tests/e2e/ola2-interfaz-combate.spec.ts
# Rollback: los mismos specs con las reglas originales (comprueban las bandas; TC-1004 se omite)
PD_REGLAS=v1 VITE_PD_REGLAS=v1 PD_E2E_CLIENT_PORT=5192 PD_E2E_SERVER_PORT=2592 \
  pnpm exec playwright test -c tests/e2e/playwright.config.ts \
  tests/e2e/exp-ola1-combate.spec.ts tests/e2e/ola2-interfaz-combate.spec.ts
```

`exp-ola1-combate.spec.ts` vale para los dos conjuntos: lee el activo y comprueba la variante que toca. Con v2 las capturas se copian con el prefijo `o2-` (evidencias en `EXP-OLA1/` y `EXP-OLA2/`); con v1, `o1c-` y `o2v1-` (evidencias en `EXP-OLA1-v1/` y `EXP-OLA2-v1/`). Gancho nuevo: `__pdGolpes()` devuelve, además, la segunda línea del número flotante (`sub`) y las causas del crítico. Los casos pasan de TC-999: los títulos admiten tres o cuatro cifras.

### Ola 3 de feedback del combate: intención enemiga, parte del turno rival, reproducción sincronizada y zona de peligro

D-5 (cada rival de la IA enseña qué hará en su próximo turno: objetivo y daño, en la línea de tiempo y con una marca sobre la unidad amenazada; nunca contra personas), A-01 (la IA espera a que el tablero termine cada acción y, al volver tu turno, un parte compacto y descartable resume el turno rival), A-02 (paneles, barras, línea de tiempo y registro avanzan con la animación) y A-09 (la zona de peligro sale de «Ajustes» a un botón a la vista, con la tecla P, y al señalar una casilla dice quién llega, cuándo y cuánto): TC-1006..TC-1019.

```bash
pnpm exec vitest run --project ai packages/ai/test/intencion.test.ts                  # TC-1006, TC-1007
pnpm exec vitest run --project rules-core packages/rules-core/test/amenazas-dano.test.ts  # TC-1012, TC-1013
pnpm exec vitest run --project client-v2 apps/client/test-v2/ola3-feedback.test.ts    # TC-1008..TC-1011
# TC-1014..TC-1019 en el navegador con el conjunto activo (y, para el rollback, con PD_REGLAS=v1 VITE_PD_REGLAS=v1):
PD_E2E_CLIENT_PORT=5193 PD_E2E_SERVER_PORT=2593 \
  pnpm exec playwright test -c tests/e2e/playwright.config.ts tests/e2e/ola3-feedback-combate.spec.ts
```

Capturas en `tests/evidence/<fecha>/EXP-OLA3/<TC>/` (con v1, `EXP-OLA3-v1/`) y copia en `okf/arte/exp-arte/o3-<TC>-*.png` (con v1, `o3v1-`). Ganchos nuevos: `__pdReproduccion()` (lotes, UT y PV de lo mostrado frente a lo ya recibido) y los `data-testid` `tl-intencion`, `cc-intencion`, `parte-rival`, `peligro-casilla` y `peligro-fila`. La intención se apaga sin tocar las reglas con `"ayudas": { "intencionRival": false }` en `packages/content/data/reglas.json` o con `PD_INTENCION=0` / `VITE_PD_INTENCION=0`.

### Ola 6: hallazgos de combate (A-05, A-11..A-16)

Recompensa de la batalla a la vista (A-05), terrenos explicados (A-12), Esperar frente a Terminar y «¡A por ellos!» con probabilidad y premio (A-13), textos sin jerga (A-14), participación marcada (A-15), aviso de muerte en el despliegue del modo clásico (A-16) y tutorial con el vocabulario nuevo y las lecciones 6 a 8 (A-11): TC-1400..TC-1405 (unitarios) y TC-1410..TC-1416 (E2E).

```bash
pnpm exec vitest run --project senda packages/senda/test/ola6-hallazgos.test.ts           # TC-1400, TC-1401, TC-1403
pnpm exec vitest run --project rules-core packages/rules-core/test/ola6-acciones.test.ts  # TC-1402
pnpm exec vitest run --project client apps/client/test/ola6-hallazgos.test.ts            # TC-1404, TC-1405
PD_E2E_CLIENT_PORT=5192 PD_E2E_SERVER_PORT=2592 PD_CAPTURAS=<checkout>/okf/arte/exp-arte \
  pnpm exec playwright test -c tests/e2e/playwright.config.ts tests/e2e/ola6-hallazgos.spec.ts
```

Capturas en `tests/evidence/<fecha>/OLA6/<TC>/` (con v1, `OLA6-v1/`) y copia en `okf/arte/exp-arte/o6-<TC>-*.png` (con v1, `o6v1-`). Ganchos nuevos: `senda-recompensa-prevista`, `senda-batalla-recompensa`, `casilla-terreno`, `capa-terreno`, `peligro-terreno`, `accion-cuando-<acción>`, `tl-participa`, `capa-participa`, `senda-riesgo-muerte-<key>`, `senda-aviso-riesgo-muerte`, `senda-aviso-muerte-<key>` y `data-destino` en las líneas de movimiento del registro.

### PLAN-015a: La Senda sin plazo ni vigilia (DEC-137)

Esquema, datos, motor y bots sin plazo, recargo ni vigilia: TC-1417..TC-1422 (unitarios e integración). Interfaz sin plazo ni vigilia: TC-1423 (E2E, cabecera) y TC-1424 (unitario, reglas, ayuda y enciclopedia); la senda se guarda en `perfectday.senda.run.v3` y una guardada en `…run.v2` se descarta con aviso. TC-449, TC-692, TC-935 y TC-954 quedan obsoletos.

```bash
pnpm exec vitest run packages/content/src/senda.test.ts             # TC-1417
pnpm exec vitest run packages/senda/test/afflictions.test.ts        # TC-1418
pnpm exec vitest run packages/senda/test/sin-plazo.test.ts          # TC-1419, TC-1420, TC-1421
pnpm exec vitest run packages/senda/test/bots-sin-plazo.test.ts     # TC-1422
pnpm exec vitest run apps/client/test/senda-sin-plazo.test.ts      # TC-1424
pnpm e2e -g "TC-1423"                                               # TC-1423 (captura de la cabecera)
```

Evidencias en `tests/evidence/<fecha>/<TC>/`.

## Iteración 1 (desarrollo)

Los casos **TC-100..TC-299** son las definiciones de test de las historias de usuario (`okf/hu/`), generadas por `tools/gen_hu.py` (fuente de verdad: no editarlos a mano). Tienen `status: borrador` y el tag `pendiente-implementacion`: `run_tests.py` solo ejecuta los casos registrados en su lista `CASES` (hoy TC-001..TC-009 y TC-020..TC-023) y el informe lista el resto como "pendiente de implementación". Cada TC indica su nivel (unitario, integración, E2E), su hito y que su evidencia irá a `tests/evidence/<fecha>/<TC>/`; al implementarse se registra en `CASES` (o en el lanzador de Vitest/Playwright) y pasa a `vigente`.

Se añadirán: Vitest (núcleo de reglas, determinismo, protocolo con cliente falso) y Playwright (E2E de dos jugadores con capturas), con el mismo esquema de evidencias e informe (ver [[REQ-072]] en el OKF).
