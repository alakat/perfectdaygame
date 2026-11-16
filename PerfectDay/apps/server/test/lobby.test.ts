// T3.2 (HU-025, HU-029, REQ-031, REQ-037): lobby en tiempo real, salas pública/privada por código, una partida
// activa por jugador y chat de lobby/partida. TC-150 y TC-158 (parte servidor), TC-151 y TC-159.
import { Client } from "@colyseus/sdk";
import { chooseIntent } from "@perfectday/ai";
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from "vitest";
import { evidence } from "./support/evidence";
import { FakePlayer, sleep } from "./support/FakePlayer";
import { LobbyClient } from "./support/LobbyClient";
import { playThroughPrep } from "./support/prep";
import { startTestServer, type TestServer } from "./support/server";

let ts: TestServer;
beforeAll(async () => {
  ts = await startTestServer();
});
afterAll(async () => {
  await ts.gs.close();
});

const player = (name: string) => new FakePlayer(name, ts.url, ts.gs.content.catalog).login();
const lobbyOf = async (p: FakePlayer) => new LobbyClient(p.name, ts.url, p.token).join();
const errorOf = async (p: Promise<unknown>): Promise<string> => {
  try {
    await p;
    return "";
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
};
const save = (tc: string, ...who: { name: string; trace: string[] }[]) =>
  onTestFinished(() => {
    for (const w of who)
      evidence(tc, `${w.name}${w instanceof LobbyClient ? "-lobby" : ""}.log`, w.trace.join("\n"));
    evidence(tc, "server.log", ts.serverLog.join("\n"));
  });

describe("T3.2 lobby y salas", () => {
  it("TC-150 [servidor] la sala privada no se lista y se entra por código; la pública aparece y desaparece en tiempo real", async () => {
    const ana = await player("ana150");
    const bruno = await player("bruno150");
    const dani = await player("dani150");
    const erik = await player("erik150");
    const carla = await lobbyOf(await player("carla150"));
    save("TC-150", ana, bruno, dani, erik, carla);

    await ana.create({ visibility: "privada" });
    await ana.waitPhase("LOBBY");
    await carla.waitFor(
      () => !!carla.state?.online.some((o) => o.alias === "ana150" && o.inMatch),
      "Ana en partida",
    );
    const listaConPrivada = carla.state;
    await dani.create({ visibility: "publica", budget: 120 });
    await carla.waitFor(
      () => !!carla.state?.rooms.some((r) => r.roomId === dani.room.roomId),
      "sala pública listada",
    );
    const listaConPublica = carla.state;
    // Bruno entra con el código (= id de sala) de la privada de Ana.
    await bruno.joinById(ana.prep?.code ?? "");
    await Promise.all([ana.waitPhase("INVITADO"), bruno.waitPhase("INVITADO")]);
    // Erik entra en la pública desde la lista: deja de aparecer.
    await erik.joinById(dani.room.roomId);
    await erik.waitPhase("INVITADO");
    await carla.waitFor(
      () => !carla.state?.rooms.some((r) => r.roomId === dani.room.roomId),
      "pública retirada",
    );

    evidence("TC-150", "resultado.json", {
      codigoPrivada: ana.prep?.code,
      listaConPrivada,
      listaConPublica,
      listaFinal: carla.state,
      prepBruno: bruno.prep,
      prepAna: ana.prep,
    });
    expect(listaConPrivada?.rooms.some((r) => r.roomId === ana.room.roomId)).toBe(false);
    expect(listaConPublica?.rooms.find((r) => r.roomId === dani.room.roomId)).toEqual({
      roomId: dani.room.roomId,
      host: "dani150",
      players: 1,
      phase: "LOBBY",
      budget: 120,
    });
    expect(bruno.prep).toMatchObject({
      phase: "INVITADO",
      visibility: "privada",
      code: ana.room.roomId,
      me: { side: "B", isHost: false, accepted: false },
      rival: { alias: "ana150", isAi: false, connected: true, accepted: true },
    });
    expect(ana.prep?.rival?.alias).toBe("bruno150");
    expect(erik.prep?.rules.budget).toBe(120);
    for (const p of [ana, bruno, dani, erik]) await p.room.leave();
    await carla.room.leave();
  });

  it("TC-151 unirse con código inexistente, a una sala llena o estando ya en una partida activa se rechaza sin cambiar ninguna sala", async () => {
    const ana = await player("ana151");
    const bruno = await player("bruno151");
    const carla = await player("carla151");
    save("TC-151", ana, bruno, carla);
    await ana.create({ visibility: "publica" });
    await bruno.joinById(ana.room.roomId);
    await bruno.waitPhase("INVITADO");
    const before = { ana: ana.prep, bruno: bruno.prep };
    const dani = await player("dani151");
    await dani.create({ visibility: "publica" });
    await dani.waitPhase("LOBBY");

    const errors = {
      brunoCreaOtra: await errorOf(
        new Client(ts.url).create("match", { token: bruno.token, visibility: "publica" }),
      ),
      brunoSeUneAOtra: await errorOf(
        new Client(ts.url).joinById(dani.room.roomId, { token: bruno.token }),
      ),
      codigoInexistente: await errorOf(new Client(ts.url).joinById("ZZZZ", { token: carla.token })),
      salaLlena: await errorOf(
        new Client(ts.url).joinById(ana.room.roomId, { token: carla.token }),
      ),
    };
    await sleep(100);
    const after = { ana: ana.prep, bruno: bruno.prep, dani: dani.prep };
    evidence("TC-151", "resultado.json", { errores: errors, antes: before, despues: after });
    expect(errors.brunoCreaOtra).toBe("YA_EN_PARTIDA");
    expect(errors.brunoSeUneAOtra).toBe("YA_EN_PARTIDA");
    expect(errors.codigoInexistente).toMatch(/not found|no encontrada|ZZZZ/i);
    expect(errors.salaLlena).not.toBe("");
    expect(after.ana).toEqual(before.ana);
    expect(after.bruno).toEqual(before.bruno);
    expect(after.dani?.rival).toBeNull();
    expect(ts.gs.hub.activeRoomOf(carla.userId)).toBeUndefined();
    // Al cancelar, Bruno queda libre y ya puede crear otra partida.
    bruno.cancel();
    await bruno.waitFor(() => !!bruno.prep?.cancelled, "cancelación");
    await sleep(50);
    const again = await errorOf(bruno.create({ visibility: "publica" }));
    expect(again).toBe("");
    for (const p of [bruno, dani]) await p.room.leave().catch(() => undefined);
  });
});

describe("T3.2 chat", () => {
  it("TC-158 [servidor] el chat de partida llega solo a sus jugadores y el de lobby a todo el lobby", async () => {
    const ana = await player("ana158");
    const bruno = await player("bruno158");
    const carla = await lobbyOf(await player("carla158"));
    const anaLobby = await lobbyOf(ana);
    save("TC-158", ana, bruno, carla, anaLobby);
    await playThroughPrep(ana, bruno, ts.gs.content.map, { seed: 158 });
    ana.chat("buena jugada");
    anaLobby.chat("hola a todos");
    await bruno.waitFor(() => bruno.chats.length >= 1, "chat de partida");
    await carla.waitFor(() => carla.chats.length >= 1, "chat de lobby");
    await sleep(150);
    evidence("TC-158", "resultado.json", {
      chatRecibidoPorBruno: bruno.chats,
      chatRecibidoPorAna: ana.chats,
      chatRecibidoPorCarlaEnLobby: carla.chats,
      lobbyVistoPorCarla: carla.state,
    });
    expect(bruno.chats).toEqual([
      { channel: "partida", from: "ana158", text: "buena jugada", at: expect.any(String) },
    ]);
    expect(ana.chats.map((c) => c.text)).toEqual(["buena jugada"]);
    expect(carla.chats.map((c) => [c.channel, c.from, c.text])).toEqual([
      ["lobby", "ana158", "hola a todos"],
    ]);
    expect(carla.state?.online).toContainEqual({ alias: "ana158", inMatch: true });
    expect(bruno.chats.some((c) => c.channel === "lobby")).toBe(false);
    for (const p of [ana, bruno]) await p.room.leave();
    await carla.room.leave();
    await anaLobby.room.leave();
  });

  it("TC-159 el chat rechaza mensajes de más de 200 caracteres y ráfagas (5 por 10 s) y la sala sigue procesando intenciones", async () => {
    const ana = await player("ana159");
    const bruno = await player("bruno159");
    const lobby = await lobbyOf(ana);
    save("TC-159", ana, bruno, lobby);
    await playThroughPrep(ana, bruno, ts.gs.content.map, { seed: 159 });
    await ana.waitFor(() => ana.state?.status === "playing", "partida en juego");
    // Lobby: largo + ráfaga de 6.
    lobby.chat("x".repeat(201));
    for (let i = 1; i <= 6; i++) lobby.chat(`lobby ${i}`);
    // Partida: largo + ráfaga de 6.
    const longSeq = ana.chat("y".repeat(201));
    const burst = Array.from({ length: 6 }, (_, i) => ana.chat(`partida ${i + 1}`));
    await lobby.waitFor(() => lobby.rejected.length >= 2, "rechazos del lobby");
    await ana.waitFor(() => ana.rejected.length >= 2, "rechazos de la partida");
    await bruno.waitFor(() => bruno.chats.length >= 5, "cinco mensajes de partida");
    // La sala sigue procesando: el jugador activo envía una intención válida.
    const session = ts.gs.sessions.get(ana.matchId);
    const st = session?.state;
    const activeSide = st?.active ? st.units[st.active.unitId]?.side : undefined;
    const act = activeSide === ana.side ? ana : bruno;
    const seq = act.sendIntent(chooseIntent(st as NonNullable<typeof st>, ts.gs.content.catalog));
    await act.waitFor(() => act.accepted.some((a) => a.seq === seq), "intención aceptada");
    evidence("TC-159", "resultado.json", {
      limites: { longitud: 200, frecuencia: "5 mensajes / 10 s" },
      rechazosLobby: lobby.rejected,
      chatLobbyDifundido: lobby.chats.map((c) => c.text),
      rechazosPartida: ana.rejected,
      chatPartidaRecibidoPorBruno: bruno.chats.map((c) => c.text),
      intencionTrasLosRechazos: act.accepted.find((a) => a.seq === seq),
    });
    expect(lobby.rejected.map((r) => r.code)).toEqual(["ESQUEMA", "CHAT_DEMASIADO_RAPIDO"]);
    // (al entrar se recibe el historial reciente del lobby; aquí cuentan los de esta ráfaga)
    expect(lobby.chats.map((c) => c.text).filter((t) => t.startsWith("lobby "))).toEqual([
      "lobby 1",
      "lobby 2",
      "lobby 3",
      "lobby 4",
      "lobby 5",
    ]);
    expect(ana.rejected.find((r) => r.seq === longSeq)?.code).toBe("ESQUEMA");
    expect(ana.rejected.find((r) => r.seq === burst[5])?.code).toBe("CHAT_DEMASIADO_RAPIDO");
    expect(bruno.chats.map((c) => c.text)).toEqual([
      "partida 1",
      "partida 2",
      "partida 3",
      "partida 4",
      "partida 5",
    ]);
    expect(act.room.connection.isOpen).toBe(true);
    for (const p of [ana, bruno]) await p.room.leave();
    await lobby.room.leave();
  });
});
