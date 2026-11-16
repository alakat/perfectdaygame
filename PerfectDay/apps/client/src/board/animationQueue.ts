/**
 * Cola de animaciones (ESP-002 §7, idea del motor original ANA-010): las animaciones de los eventos
 * se reproducen en serie y la cola avisa cuando queda ociosa (AnimationsIdle). Sin Phaser: testeable.
 */
export type AnimationTask = () => Promise<void> | void;

export class AnimationQueue {
  private readonly tasks: AnimationTask[] = [];
  private running = false;
  private readonly idleListeners = new Set<(idle: boolean) => void>();

  get idle(): boolean {
    return !this.running && this.tasks.length === 0;
  }

  onIdleChange(fn: (idle: boolean) => void): () => void {
    this.idleListeners.add(fn);
    return () => this.idleListeners.delete(fn);
  }

  push(...tasks: AnimationTask[]): void {
    if (tasks.length === 0) return;
    const wasIdle = this.idle;
    this.tasks.push(...tasks);
    if (wasIdle) this.notify(false);
    if (!this.running) void this.run();
  }

  clear(): void {
    this.tasks.length = 0;
  }

  private async run(): Promise<void> {
    this.running = true;
    for (let t = this.tasks.shift(); t; t = this.tasks.shift()) {
      try {
        await t();
      } catch (e) {
        console.error("animación fallida", e); // una animación rota no bloquea la partida
      }
    }
    this.running = false;
    this.notify(true);
  }

  private notify(idle: boolean): void {
    for (const fn of [...this.idleListeners]) fn(idle);
  }
}
