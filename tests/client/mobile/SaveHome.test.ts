import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeSave, memoryBackend } from "./saveFixtures";

const holder = vi.hoisted(() => ({ backend: null as unknown }));

vi.mock("../../../src/client/mobile/SaveStore", async (importOriginal) => {
  const m =
    await importOriginal<
      typeof import("../../../src/client/mobile/SaveStore")
    >();
  return {
    ...m,
    saveStore: new m.SaveStore(async () => holder.backend as never),
  };
});

import {
  readErrorLog,
  resetErrorLogForTests,
} from "../../../src/client/mobile/ErrorLog";
import { onBackButton } from "../../../src/client/mobile/MobileBack";
import { readPlayStats } from "../../../src/client/mobile/PlayStats";
import {
  allowNewGame,
  CONFIRM_ID,
  confirmGone,
  continueSavedGame,
  discardSavedGame,
  dismissNotice,
  homeSave,
  isContinuing,
  loadHomeSave,
  resetHomeSaveForTests,
} from "../../../src/client/mobile/SaveHome";
import { RULES_VERSION, saveStore } from "../../../src/client/mobile/SaveStore";

let mem: ReturnType<typeof memoryBackend>;

beforeEach(() => {
  localStorage.clear();
  resetErrorLogForTests();
  resetHomeSaveForTests();
  mem = memoryBackend();
  holder.backend = mem.backend;
  saveStore.resetBackendForTests();
});
afterEach(() => document.getElementById(CONFIRM_ID)?.remove());

describe("loadHomeSave", () => {
  it("shows nothing without a save", async () => {
    await loadHomeSave();
    expect(homeSave()).toEqual({ kind: "none" });
  });

  it("summarises a good save: map, elapsed game time, when it was saved", async () => {
    mem.slot.value = makeSave({ turnCount: 1830, savedAt: 123 });
    await loadHomeSave();
    expect(homeSave()).toMatchObject({
      kind: "save",
      seconds: 183,
      savedAt: 123,
    });
  });

  it("keeps a save another build wrote on the same rules", async () => {
    mem.slot.value = makeSave({ commit: "v0.2.0" });
    await loadHomeSave();
    expect(homeSave().kind).toBe("save");
    expect(mem.slot.value).toBeDefined();
  });

  it("discards a save from other rules, with a notice, a stat and a log entry", async () => {
    mem.slot.value = makeSave({ rules: RULES_VERSION + 1, turnCount: 600 });
    await loadHomeSave();
    expect(homeSave()).toEqual({ kind: "notice", key: "save.stale" });
    expect(mem.slot.value).toBeUndefined();
    expect(readPlayStats()?.games).toEqual([
      { seconds: 60, reason: "abandoned" },
    ]);
    expect(readErrorLog().map((e) => e.code)).toEqual(["save.stale"]);
    dismissNotice();
    expect(homeSave()).toEqual({ kind: "none" });
  });

  it("discards a damaged save the same way", async () => {
    mem.slot.value = { version: 1, junk: true };
    await loadHomeSave();
    expect(homeSave()).toEqual({ kind: "notice", key: "save.damaged" });
    expect(mem.slot.value).toBeUndefined();
    expect(readErrorLog().map((e) => e.code)).toEqual(["save.damaged"]);
  });

  it("without storage there is no CONTINUE, logged once", async () => {
    holder.backend = null;
    await loadHomeSave();
    await loadHomeSave();
    expect(homeSave()).toEqual({ kind: "none" });
    expect(
      readErrorLog().filter((e) => e.code === "save.storage_unavailable"),
    ).toHaveLength(1);
  });
});

// allowNewGame waits for the boot read first, so the dialog is a tick away.
async function askNewGame(): Promise<{ answer: Promise<boolean> }> {
  const answer = allowNewGame();
  await vi.waitFor(() =>
    expect(document.getElementById(CONFIRM_ID)).not.toBeNull(),
  );
  return { answer };
}

describe("starting a new game while a save exists", () => {
  beforeEach(async () => {
    mem.slot.value = makeSave({ turnCount: 600 });
    await loadHomeSave();
  });

  it("KEEP leaves the save alone", async () => {
    const { answer } = await askNewGame();
    document.querySelector<HTMLElement>(".wc-keep")!.click();
    expect(await answer).toBe(false);
    expect(homeSave().kind).toBe("save");
    expect(mem.slot.value).toBeDefined();
  });

  it("Android back is KEEP", async () => {
    const { answer } = await askNewGame();
    await onBackButton(() => {});
    expect(await answer).toBe(false);
    expect(document.getElementById(CONFIRM_ID)).toBeNull();
  });

  it("DISCARD clears the save and records an abandoned game", async () => {
    const { answer } = await askNewGame();
    document.querySelector<HTMLElement>(".wc-destroy")!.click();
    expect(await answer).toBe(true);
    expect(homeSave()).toEqual({ kind: "none" });
    expect(mem.slot.value).toBeUndefined();
    expect(readPlayStats()?.games).toEqual([
      { seconds: 60, reason: "abandoned" },
    ]);
  });

  it("with no save it does not ask", async () => {
    await discardSavedGame();
    expect(await allowNewGame()).toBe(true);
    expect(document.getElementById(CONFIRM_ID)).toBeNull();
  });
});

describe("a new game before the boot read finishes", () => {
  it("waits for the read, then asks about the save it finds", async () => {
    mem.slot.value = makeSave({ turnCount: 600 });
    void loadHomeSave();
    const answer = allowNewGame();
    await vi.waitFor(() =>
      expect(document.querySelector(".wc-keep")).not.toBeNull(),
    );
    document.querySelector<HTMLElement>(".wc-keep")!.click();
    expect(await answer).toBe(false);
    expect(mem.slot.value).toBeDefined();
  });
});

describe("continuing a long game", () => {
  async function tapContinue() {
    mem.slot.value = makeSave({ turnCount: 30000 });
    await loadHomeSave();
    const joined = vi.fn();
    document.addEventListener("join-lobby", joined);
    const done = continueSavedGame();
    await vi.waitFor(() =>
      expect(document.getElementById(CONFIRM_ID)).not.toBeNull(),
    );
    return {
      done,
      joined,
      stop: () => document.removeEventListener("join-lobby", joined),
    };
  }

  it("asks first; NOT NOW keeps the save and the card", async () => {
    const t = await tapContinue();
    document.querySelector<HTMLElement>(".wc-keep")!.click();
    await t.done;
    t.stop();
    expect(t.joined).not.toHaveBeenCalled();
    expect(isContinuing()).toBe(false);
    expect(homeSave().kind).toBe("save");
    expect(await saveStore.read()).not.toBeNull();
  });

  it("CONTINUE ANYWAY joins as usual", async () => {
    const t = await tapContinue();
    document.querySelector<HTMLElement>(".wc-destroy")!.click();
    await t.done;
    t.stop();
    expect(t.joined).toHaveBeenCalledOnce();
  });

  it("a short game goes straight in", async () => {
    mem.slot.value = makeSave({ turnCount: 600 });
    await loadHomeSave();
    const joined = vi.fn();
    document.addEventListener("join-lobby", joined);
    await continueSavedGame();
    document.removeEventListener("join-lobby", joined);
    expect(joined).toHaveBeenCalledOnce();
  });
});

describe("continueSavedGame failing", () => {
  it("logs save.restore_failed and gives the card back", async () => {
    mem.slot.value = makeSave();
    await loadHomeSave();
    const read = vi
      .spyOn(saveStore, "read")
      .mockRejectedValueOnce(new Error("io"));
    await continueSavedGame();
    expect(readErrorLog().map((e) => e.code)).toContain("save.restore_failed");
    expect(isContinuing()).toBe(false);
    read.mockRestore();
  });
});

describe("confirmGone", () => {
  it("KEEP is the gold face, the destructive button is steel", () => {
    void confirmGone({ title: "t", body: "b", keep: "Keep", destroy: "Go" });
    expect(document.querySelector(".wc-keep")!.className).toContain(
      "wc-btn-gold",
    );
    expect(document.querySelector(".wc-destroy")!.className).toContain(
      "wc-btn-steel",
    );
  });
});

describe("continueSavedGame", () => {
  it("joins like a solo game, carrying the save, and the loading screen comes up first", async () => {
    const save = makeSave({ speed: 0.5 });
    mem.slot.value = save;
    await loadHomeSave();
    const show = vi.fn();
    const overlay = document.createElement(
      "game-starting-modal",
    ) as HTMLElement & {
      show: () => void;
    };
    overlay.show = show;
    document.body.append(overlay);
    const joined = new Promise<CustomEvent>((resolve) =>
      document.addEventListener(
        "join-lobby",
        (e) => resolve(e as CustomEvent),
        {
          once: true,
        },
      ),
    );

    await continueSavedGame();
    const event = await joined;
    overlay.remove();

    expect(show).toHaveBeenCalledOnce();
    expect(event.detail).toMatchObject({
      source: "singleplayer",
      gameID: save.gameStartInfo.gameID,
      speed: 0.5,
    });
    expect(event.detail.resume.turnCount).toBe(save.turnCount);
    // The title screen is on its way out: no second tap starts a second resume.
    expect(isContinuing()).toBe(true);
    // CONTINUE does not consume the save.
    expect(await saveStore.read()).not.toBeNull();
  });
});
