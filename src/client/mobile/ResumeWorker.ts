import type { RestoredSnapshot } from "@openfront/engine-api/worker/WorkerMessages";
import { activeAutoSaver } from "./AutoSave";
import { appendError } from "./ErrorLog";
import type { SavedGame } from "./SaveStore";

interface StartableWorker {
  initialize(): Promise<RestoredSnapshot | undefined>;
  cleanup(): void;
}

/**
 * Starts the game's worker, from the saved game's snapshot when it has one.
 * A snapshot that won't restore, or holds another tick or game than the save
 * says, is dropped and every saved turn replays instead. `restoredTick` is
 * the turn the worker's state is at: 0 replays from the start.
 */
export async function startResumableWorker<W extends StartableWorker>(
  make: (snapshot?: Uint8Array) => W,
  gameID: string,
  resume?: SavedGame,
): Promise<{ worker: W; restoredTick: number }> {
  const snapshot = resume?.snapshot;
  if (resume && snapshot) {
    const worker = make(snapshot.bytes);
    try {
      const restored = await worker.initialize();
      const mismatch =
        restored === undefined ||
        restored.tick !== snapshot.tick ||
        (restored.gameID !== null && restored.gameID !== gameID);
      if (!mismatch) return { worker, restoredTick: snapshot.tick };
      worker.cleanup();
      appendError({
        code: "save.snapshot_mismatch",
        message: `saved tick ${snapshot.tick} game ${gameID}, restored ${JSON.stringify(restored ?? null)}`,
      });
    } catch (e) {
      appendError({
        code: "save.snapshot_restore_failed",
        message: e instanceof Error ? e.message : String(e),
      });
    }
    // Later saves must not carry it on: a saver not started yet reads the
    // resume, one already running drops its copy.
    delete resume.snapshot;
    activeAutoSaver()?.dropSnapshot(snapshot);
  }
  const worker = make();
  await worker.initialize();
  return { worker, restoredTick: 0 };
}
