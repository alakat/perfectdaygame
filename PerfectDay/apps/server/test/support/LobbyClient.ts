// Cliente falso de la sala "lobby" (T3.2): registra estados, chat y rechazos para las evidencias.
import { Client, type Room } from "@colyseus/sdk";
import { PROTOCOL_VERSION, type ChatMessage, type LobbyState } from "@perfectday/protocol";

export class LobbyClient {
  room!: Room;
  readonly states: LobbyState[] = [];
  readonly chats: ChatMessage[] = [];
  readonly rejected: { seq: number | null; code: string; message: string }[] = [];
  readonly trace: string[] = [];
  private seq = 0;
  private waiters: { pred: () => boolean; resolve: () => void }[] = [];

  constructor(
    readonly name: string,
    readonly url: string,
    readonly token: string,
  ) {}

  log(line: string) {
    this.trace.push(`[${new Date().toISOString()}] ${this.name}[lobby] ${line}`);
  }

  async join(): Promise<this> {
    this.room = await new Client(this.url).joinOrCreate("lobby", { token: this.token });
    this.room.onMessage("lobby", (s: LobbyState) => {
      this.log(`← lobby ${JSON.stringify(s)}`);
      this.states.push(s);
      this.notify();
    });
    this.room.onMessage("chat", (m: ChatMessage) => {
      this.log(`← chat ${JSON.stringify(m)}`);
      this.chats.push(m);
      this.notify();
    });
    this.room.onMessage("rejected", (r: { seq: number | null; code: string; message: string }) => {
      this.log(`← rejected ${JSON.stringify(r)}`);
      this.rejected.push(r);
      this.notify();
    });
    return this;
  }

  get state(): LobbyState | undefined {
    return this.states.at(-1);
  }

  chat(text: string) {
    const env = {
      v: PROTOCOL_VERSION,
      matchId: "lobby",
      seq: ++this.seq,
      type: "chat",
      payload: { text },
    };
    this.log(`→ chat ${JSON.stringify(env).slice(0, 200)}`);
    this.room.send("chat", env);
  }

  private notify() {
    this.waiters = this.waiters.filter((w) => {
      if (!w.pred()) return true;
      w.resolve();
      return false;
    });
  }

  waitFor(pred: () => boolean, what: string, timeoutMs = 5000): Promise<void> {
    if (pred()) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const t = setTimeout(
        () => reject(new Error(`${this.name}: timeout esperando ${what}`)),
        timeoutMs,
      );
      this.waiters.push({
        pred,
        resolve: () => {
          clearTimeout(t);
          resolve();
        },
      });
    });
  }
}
