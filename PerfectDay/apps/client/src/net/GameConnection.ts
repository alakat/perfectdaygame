/**
 * Transporte de partida visto desde la interfaz (ESP-002 §3, §7). La UI solo conoce esta interfaz:
 * LocalConnection (rules-core en el navegador, modo práctica u hot-seat) y la futura conexión remota
 * con el servidor autoritativo (T2.2, DEC-003) la implementan sin cambiar la vista.
 */
import type { Catalog, Side } from "@perfectday/content";
import type { Evaluator } from "@perfectday/ai";
import type { DomainEvent, Intent, MatchState } from "@perfectday/rules-core";

/** Resultado de enviar una intención: aceptada o rechazada con motivo (código del núcleo o del transporte). */
export type IntentResult =
  { readonly ok: true } | { readonly ok: false; readonly reason: string; readonly message: string };

/** Lo que la conexión notifica a la vista. */
export type ConnectionUpdate =
  /** Estado completo sin animación: sincronización inicial o reconexión. */
  | {
      readonly kind: "snapshot";
      readonly state: MatchState;
      /** DEC-053: se deshace un movimiento en borrador (el registro conserva lo anterior). */
      readonly undo?: boolean;
    }
  /** Eventos de dominio aceptados (de cualquier jugador o de la IA) y estado resultante. */
  | {
      readonly kind: "events";
      readonly events: readonly DomainEvent[];
      readonly state: MatchState;
      /** DEC-053: eventos de un movimiento en borrador (proyectados, aún no enviados). */
      readonly draft?: boolean;
      /** DEC-053: eventos del Move confirmado que ya se mostraron como borrador y se han omitido. */
      readonly shown?: number;
    }
  /** Intención propia rechazada: el estado no cambia. */
  | {
      readonly kind: "rejected";
      readonly intent: Intent;
      readonly reason: string;
      readonly message: string;
    };

export type ConnectionListener = (update: ConnectionUpdate) => void;

export interface GameConnection {
  /** Catálogo con el que se juega la partida (mismo hash que el del servidor). */
  readonly catalog: Catalog;
  /** Bandos que este cliente puede mandar (uno en práctica o en red; los dos en hot-seat). */
  readonly controlledSides: readonly Side[];
  /** Estado actual (proyección del registro de eventos). */
  getState(): MatchState;
  /** Se suscribe a las actualizaciones; devuelve la función para darse de baja. */
  subscribe(listener: ConnectionListener): () => void;
  /** Envía una intención; el veredicto lo da quien tiene la autoridad (núcleo local o servidor). */
  send(intent: Intent): Promise<IntentResult>;
  /**
   * Eventos ya aplicados desde el último estado completo (para reconstruir el registro de combate al
   * entrar o volver a una partida en curso). Opcional: la conexión local no lo necesita.
   */
  history?(): readonly DomainEvent[];
  /**
   * Registro completo de eventos de la partida, si la conexión lo conserva (la local sí). Lo usa el
   * informe de batalla (DEC-044); sin él se recurre a history().
   */
  eventLog?(): readonly DomainEvent[];
  /**
   * A-01 (DEC-099, propuesta): la vista avisa de que está animando (true) o de que ha terminado (false); la conexión
   * local hace esperar a la IA. Opcional: el servidor no espera al cliente.
   */
  setVistaOcupada?(ocupada: boolean): void;
  /**
   * D-5 (DEC-098, propuesta): evaluadores de la IA que juega ese bando, para enseñar su intención; null o ausente si
   * lo juega una persona o no se conoce (partida en línea).
   */
  iaDe?(side: Side): readonly Evaluator[] | null;
  /** Libera recursos (temporizadores de la IA, socket…). */
  close(): void;
}
