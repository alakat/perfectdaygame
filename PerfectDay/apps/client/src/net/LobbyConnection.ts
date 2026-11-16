/**
 * Transporte de F3 visto desde la interfaz (ESP-003 T3.4), contra el contrato de
 * packages/protocol/src/lobby.ts. Como GameConnection (DEC-030), la UI solo conoce estas interfaces:
 * la implementación Colyseus (ColyseusLobby.ts) y la falsa en memoria (fake/FakeOnline.ts) las cumplen.
 */
import type {
  ChatMessage,
  LobbyState,
  MatchRoomConfig,
  PrepPayloads,
  PrepState,
} from "@perfectday/protocol";
import type { AccountApi } from "./api";
import type { GameConnection } from "./GameConnection";

/** Rechazo de la sala (códigos de F3_ERRORS, ARMY_ERRORS, PROTOCOL_ERRORS o del núcleo). */
export interface RoomRejection {
  readonly code: string;
  readonly message: string;
  /** seq del sobre rechazado (null si el servidor no pudo leerlo). */
  readonly seq: number | null;
  /** Tipo del mensaje rechazado si es nuestro (accept, submitArmy…). */
  readonly type: PrepMessageType | "chat" | null;
}

// ── Lobby ──────────────────────────────────────────────────────────────────────────────────────

export type LobbyUpdate =
  | { readonly kind: "lobby"; readonly state: LobbyState }
  | { readonly kind: "chat"; readonly message: ChatMessage }
  | { readonly kind: "rejected"; readonly rejection: RoomRejection }
  | { readonly kind: "connection"; readonly connected: boolean };

export interface LobbyConnection {
  /** Último LobbyState recibido (null hasta el primero). */
  getState(): LobbyState | null;
  /** Mensajes de chat del lobby recibidos desde que se entró. */
  getChat(): readonly ChatMessage[];
  subscribe(listener: (u: LobbyUpdate) => void): () => void;
  /** Chat de lobby (LobbyPayloads.chat); un texto fuera de esquema se rechaza sin enviarse. */
  sendChat(text: string): void;
  /** Crea una partida `match` con la configuración (pública/privada/contra la IA, presupuesto). */
  createMatch(config: MatchRoomConfig): Promise<PrepConnection>;
  /** Entra en una partida por código (= id de sala) o desde la lista. Lanza JoinError. */
  joinMatch(code: string): Promise<PrepConnection>;
  close(): void;
}

/** Error al crear/entrar en una sala, con código (YA_EN_PARTIDA, CODIGO_INVALIDO, NO_AUTENTICADO…). */
export class JoinError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "JoinError";
  }
}

// ── Preparación y partida ──────────────────────────────────────────────────────────────────────

export type PrepMessageType = keyof typeof PrepPayloads;
export type PrepPayload<K extends PrepMessageType> = ReturnType<(typeof PrepPayloads)[K]["parse"]>;

export type PrepUpdate =
  | { readonly kind: "prep"; readonly state: PrepState }
  | { readonly kind: "chat"; readonly message: ChatMessage }
  | { readonly kind: "rejected"; readonly rejection: RoomRejection }
  /** La partida ha empezado: getGame() ya devuelve la conexión de partida con estado. */
  | { readonly kind: "game" }
  | { readonly kind: "connection"; readonly connected: boolean };

export interface PrepConnection {
  /** Código de invitación (= id de sala). */
  readonly code: string;
  /** Último PrepState recibido (null hasta el primero). */
  getState(): PrepState | null;
  /** Chat de partida recibido. */
  getChat(): readonly ChatMessage[];
  subscribe(listener: (u: PrepUpdate) => void): () => void;
  /**
   * Envía un PrepPayload en un sobre DEC-004 (seq creciente compartido con las intenciones).
   * Se valida antes con su esquema: si no lo cumple no se envía y se notifica un rechazo ESQUEMA.
   * Devuelve el seq usado (o null si no se envió).
   */
  send<K extends PrepMessageType>(type: K, payload: PrepPayload<K>): number | null;
  /**
   * Conexión de partida (flujo de F2) sobre la MISMA sala, disponible cuando la fase llega a
   * EN_PARTIDA y hay estado (aviso `game`); null antes.
   */
  getGame(): GameConnection | null;
  /** Sale de la sala (cancelar preparación, volver al lobby tras terminar). */
  leave(): void;
}

/** Punto de entrada al juego en línea: cuentas + lobby. */
export interface OnlineBackend {
  readonly api: AccountApi;
  /** Entra en la sala de lobby (con token de juego). */
  openLobby(): Promise<LobbyConnection>;
  /** Vuelve a la partida en curso tras recargar (token de reconexión guardado), o null si no hay. */
  resume(): Promise<PrepConnection | null>;
}
