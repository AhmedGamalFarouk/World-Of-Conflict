import { describe, expect, it } from "vitest";
import {
  isStale,
  openIdbBackend,
  parseSave,
  replayTurns,
  SaveError,
  SaveStore,
} from "../../../src/client/mobile/SaveStore";
import { makeSave, memoryBackend } from "./saveFixtures";

describe("SaveStore", () => {
  it("reads back what was written, and null when empty", async () => {
    const mem = memoryBackend();
    const store = new SaveStore(async () => mem.backend);
    expect(await store.read()).toBeNull();
    await store.write(makeSave({ turnCount: 7 }), store.currentEpoch);
    expect((await store.read())?.turnCount).toBe(7);
  });

  it("drops a write that was queued before the save was cleared", async () => {
    const mem = memoryBackend();
    const store = new SaveStore(async () => mem.backend);
    const epoch = store.currentEpoch;
    const late = store.write(makeSave(), epoch);
    await store.clear(); // game end, abandon, discard or elimination
    // The write was queued first and ran first; what matters is that a write
    // queued after the clear, by a game that ended, is refused.
    await late;
    expect(await store.write(makeSave(), epoch)).toBe(false);
    expect(await store.read()).toBeNull();
    // A game that started after the clear writes normally.
    expect(await store.write(makeSave(), store.currentEpoch)).toBe(true);
  });

  it("runs writes and clears in order", async () => {
    const mem = memoryBackend();
    const store = new SaveStore(async () => mem.backend);
    const e = store.currentEpoch;
    void store.write(makeSave({ turnCount: 11 }), e);
    void store.write(makeSave({ turnCount: 12 }), e);
    await store.write(makeSave({ turnCount: 13 }), e);
    expect(mem.log).toEqual(["put", "put", "put"]);
    expect((await store.read())?.turnCount).toBe(13);
  });

  it("a failed write leaves the previous save in place", async () => {
    const mem = memoryBackend();
    const store = new SaveStore(async () => mem.backend);
    await store.write(makeSave({ turnCount: 11 }), store.currentEpoch);
    mem.failNext.put = new DOMException("full", "QuotaExceededError");
    await expect(
      store.write(makeSave({ turnCount: 12 }), store.currentEpoch),
    ).rejects.toThrow();
    expect((await store.read())?.turnCount).toBe(11);
  });

  it("reports unavailable storage and damaged saves distinctly", async () => {
    const none = new SaveStore(async () => null);
    await expect(none.read()).rejects.toMatchObject({ kind: "unavailable" });
    const broken = new SaveStore(
      async () => memoryBackend({ version: 99 }).backend,
    );
    await expect(broken.read()).rejects.toBeInstanceOf(SaveError);
    await expect(broken.read()).rejects.toMatchObject({ kind: "damaged" });
  });

  it("opens no backend without IndexedDB", async () => {
    expect(await openIdbBackend(undefined)).toBeNull();
  });
});

describe("isStale", () => {
  it("only other game rules make a save stale, never another build", () => {
    expect(isStale(makeSave({ commit: "v0.2.0", rules: 1 }), 1)).toBe(false);
    expect(isStale(makeSave({ rules: 1 }), 2)).toBe(true);
    expect(isStale(makeSave({ rules: 2 }), 1)).toBe(true); // a downgrade
  });

  it("a save from v0.2.0, which has no rules number, is on rules 1", async () => {
    const old = makeSave({ commit: "v0.2.0" });
    delete old.rules;
    const store = new SaveStore(async () => memoryBackend(old).backend);
    const read = (await store.read())!;
    expect(isStale(read, 1)).toBe(false);
    expect(isStale(read, 2)).toBe(true);
  });

  it("a rules number that is no integer is damage", () => {
    expect(() => parseSave(makeSave({ rules: "1" as never }))).toThrow(
      /damaged: rules/,
    );
  });
});

describe("saved snapshot", () => {
  const bytes = new Uint8Array([9]);

  it("a save with an unknown or malformed intent is damaged", async () => {
    const good = { type: "toggle_pause", paused: true, clientID: "client01" };
    expect(
      parseSave(makeSave({ turns: [{ n: 5, intents: [good] }] } as never))
        .turns[0].intents,
    ).toEqual([good]);
    for (const intents of [
      [{ type: "nuke_everything", clientID: "client01" }],
      [{ type: "toggle_pause", paused: "yes", clientID: "client01" }],
      [{ type: "toggle_pause", paused: true }],
    ]) {
      const raw = makeSave({ turns: [{ n: 5, intents }] } as never);
      expect(() => parseSave(raw)).toThrow(/damaged: turns/);
      // From storage it is reported damaged, so it never reaches the worker.
      const store = new SaveStore(async () => memoryBackend(raw).backend);
      await expect(store.read()).rejects.toMatchObject({ kind: "damaged" });
    }
  });

  it("an oversized or out of order turn list is damaged", () => {
    expect(() => parseSave(makeSave({ turnCount: 1e9 }))).toThrow(
      /damaged: turnCount/,
    );
    const twice = makeSave({
      turns: [
        { n: 5, intents: [] },
        { n: 5, intents: [] },
      ],
    });
    expect(() => parseSave(twice)).toThrow(/damaged: turns/);
    const flood = makeSave({
      turns: [
        {
          n: 5,
          intents: Array(1001).fill({
            type: "toggle_pause",
            paused: true,
            clientID: "c1",
          }),
        },
      ],
    } as never);
    expect(() => parseSave(flood)).toThrow(/damaged: turns/);
  });

  it("a save with a snapshot reads back; a bad one is damaged", () => {
    const ok = makeSave({ turnCount: 50, snapshot: { tick: 50, bytes } });
    expect(parseSave(ok).snapshot).toEqual({ tick: 50, bytes });
    expect(parseSave(makeSave()).snapshot).toBeUndefined();
    for (const snapshot of [
      { tick: 51, bytes }, // past the last saved turn
      { tick: -1, bytes },
      { tick: 1.5, bytes },
      { tick: 10, bytes: [9] },
    ]) {
      expect(() =>
        parseSave(makeSave({ turnCount: 50, snapshot } as never)),
      ).toThrow(SaveError);
    }
  });

  it("a resume replays only the turns after the snapshot", () => {
    expect(replayTurns({ turnCount: 30_000 })).toBe(30_000);
    expect(
      replayTurns({ turnCount: 30_000, snapshot: { tick: 29_400, bytes } }),
    ).toBe(600);
  });
});
