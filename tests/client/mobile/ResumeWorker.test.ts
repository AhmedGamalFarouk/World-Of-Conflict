import type { GameRunner } from "@openfront/engine/GameRunner";
import { beforeEach, describe, expect, it } from "vitest";
import {
  AutoSaver,
  setActiveAutoSaver,
} from "../../../src/client/mobile/AutoSave";
import {
  readErrorLog,
  resetErrorLogForTests,
} from "../../../src/client/mobile/ErrorLog";
import { startResumableWorker } from "../../../src/client/mobile/ResumeWorker";
import { SaveStore } from "../../../src/client/mobile/SaveStore";
import {
  createScriptedRunner,
  restoreScriptedRunner,
  scriptedGameStart,
  stepScripted,
} from "../../util/ScriptedGame";
import { makeSave, memoryBackend } from "./saveFixtures";

// Stands in for WorkerClient: runs the real engine in-process.
class InProcessWorker {
  runner: GameRunner | null = null;
  cleanedUp = false;
  constructor(readonly snapshot?: Uint8Array) {}
  async initialize() {
    const start = scriptedGameStart();
    this.runner = this.snapshot
      ? await restoreScriptedRunner("world", start, this.snapshot)
      : await createScriptedRunner("world", start);
    return this.runner.restored;
  }
  cleanup() {
    this.cleanedUp = true;
  }
}

let bytes: Uint8Array;
beforeEach(async () => {
  localStorage.clear();
  resetErrorLogForTests();
  setActiveAutoSaver(null);
  const original = await createScriptedRunner("world", scriptedGameStart());
  for (let i = 0; i < 25; i++) stepScripted(original);
  bytes = original.snapshot();
});

async function resumeWith(snapshotTick: number) {
  const resume = makeSave({ snapshot: { tick: snapshotTick, bytes } });
  const snapshot = resume.snapshot!;
  const store = new SaveStore(async () => memoryBackend().backend);
  // Already running, as when LocalServer's saver starts first.
  const saver = new AutoSaver(
    {
      turns: () =>
        Array.from({ length: 50 }, (_, i) => ({ turnNumber: i, intents: [] })),
      gameStartInfo: resume.gameStartInfo,
      clientID: "c1",
      speed: () => 1,
      hashes: () => [],
      resumedFrom: snapshot,
    },
    store,
  );
  setActiveAutoSaver(saver);
  const made: InProcessWorker[] = [];
  const result = await startResumableWorker(
    (s) => {
      const w = new InProcessWorker(s);
      made.push(w);
      return w;
    },
    resume.gameStartInfo.gameID,
    resume,
  );
  await saver.saveNow();
  return { resume, result, made, saved: await store.read() };
}

describe("resuming from a snapshot", () => {
  it("restores when the bytes hold the saved tick", async () => {
    const { result, made, saved } = await resumeWith(25);
    expect(result.restoredTick).toBe(25);
    expect(made).toHaveLength(1);
    expect(saved?.snapshot?.tick).toBe(25);
  });

  it("replays every turn when the bytes hold another tick", async () => {
    const { resume, result, made, saved } = await resumeWith(40);
    expect(result.restoredTick).toBe(0);
    expect(made).toHaveLength(2);
    expect(made[0].cleanedUp).toBe(true);
    expect(result.worker).toBe(made[1]);
    expect(made[1].snapshot).toBeUndefined();
    expect(made[1].runner?.game.ticks()).toBe(0);
    expect(readErrorLog().map((e) => e.code)).toContain(
      "save.snapshot_mismatch",
    );
    // Neither the running saver nor one started later carries it on.
    expect(saved).not.toBeNull();
    expect(saved?.snapshot).toBeUndefined();
    expect(resume.snapshot).toBeUndefined();
  });
});
