import { remote } from "./cloud.ts";
import { save } from "./save.ts";
import type { State } from "./engine.ts";
// Cloud sync for the open slot. The game page owns the live state, so it passes in what sync needs.
export interface SyncHost {
  slot(): number;
  state(): State;
  setState(next: State): void;
  busy(): boolean;
  broken(): boolean;
  lock<T>(name: string, work: () => T | Promise<T>): Promise<T>;
  flash(message: string): void;
  problem(error: unknown): string;
  remember(): void;
  render(): void;
}
export function createSync(host: SyncHost) {
  let chain = Promise.resolve();
  function queueCloud() {
    const id = host.slot(),
      code = localStorage.getItem("sync-code-" + id);
    if (!code) return;
    const snapshot = structuredClone(host.state());
    localStorage.setItem("cloud-dirty-" + id, JSON.stringify(snapshot));
    chain = chain
      .then(() => host.lock("cloud-" + id, async () => {
        if (localStorage.getItem("sync-code-" + id) !== code ||
            localStorage.getItem("cloud-dirty-" + id) !== JSON.stringify(snapshot)) return;
        const k = "sync-rev-" + id;
        const result = await remote(code, id, snapshot, Number(localStorage.getItem(k)) || 0);
        localStorage.setItem(k, String(result!.revision));
        if (localStorage.getItem("cloud-dirty-" + id) === JSON.stringify(snapshot))
          localStorage.removeItem("cloud-dirty-" + id);
      }))
      .catch((e) => host.flash(host.problem(e)));
  }
  async function pullCloud() {
    const id = host.slot(),
      code = localStorage.getItem("sync-code-" + id);
    if (!code || host.busy() || host.broken()) return;
    await chain;
    const result = await remote(code, id);
    if (
      host.slot() === id &&
      result &&
      result.revision === Number(localStorage.getItem("sync-rev-" + id)) &&
      localStorage.getItem("cloud-dirty-" + id)
    ) {
      queueCloud();
      return;
    }
    if (
      host.slot() === id &&
      !host.busy() &&
      result &&
      result.revision > Number(localStorage.getItem("sync-rev-" + id) || 0)
    ) {
      if (localStorage.getItem("cloud-dirty-" + id))
        return host.flash("Cloud changes available. Open Save slots to resolve.");
      host.setState(result.state);
      save(id, result.state);
      host.remember();
      localStorage.setItem("sync-rev-" + id, String(result.revision));
      host.render();
      host.flash("Adventure restored from cloud.");
    }
  }
  return { queueCloud, pullCloud, settled: () => chain };
}
