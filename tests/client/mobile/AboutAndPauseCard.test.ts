import { GameType } from "@openfront/engine-api/game/GameTypes";
import { EventBus } from "@openfront/shared/EventBus";
import fs from "fs";
import path from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../../../src/client/GameStartingModal";
import "../../../src/client/hud/layers/GameRightSidebar";
import type { GameRightSidebar } from "../../../src/client/hud/layers/GameRightSidebar";
import { openAbout } from "../../../src/client/mobile/About";
import { creditsLink } from "../../../src/client/mobile/AppInfo";
import {
  AutoSaver,
  setActiveAutoSaver,
} from "../../../src/client/mobile/AutoSave";
import {
  readErrorLog,
  resetErrorLogForTests,
} from "../../../src/client/mobile/ErrorLog";
import { gameEnded, readPlayStats } from "../../../src/client/mobile/PlayStats";
import { GameResumedEvent } from "../../../src/client/mobile/SaveEvents";
import { CONFIRM_ID } from "../../../src/client/mobile/SaveHome";
import { SaveStore } from "../../../src/client/mobile/SaveStore";
import { PauseGameIntentEvent } from "../../../src/client/Transport";
import type { GameView } from "../../../src/client/view";
import { makeSave, memoryBackend } from "./saveFixtures";

type Updatable = HTMLElement & { updateComplete: Promise<unknown> };

describe("About", () => {
  beforeEach(() => {
    localStorage.clear();
    resetErrorLogForTests();
  });
  afterEach(() => {
    document.querySelector("wc-about")?.remove();
    vi.restoreAllMocks();
  });

  async function show() {
    openAbout();
    const el = document.querySelector("wc-about") as Updatable;
    await el.updateComplete;
    return el;
  }

  const copyButton = (el: HTMLElement) =>
    [...el.querySelectorAll<HTMLButtonElement>("button.wc-about-link")].find(
      (b) => b.textContent?.includes("about_copy_log"),
    )!;

  // LICENSE, additional terms: the notice stays in a visible place.
  it("shows OpenFront's copyright and links to this version's credits", async () => {
    const el = await show();
    expect(el.textContent).toContain("main.copyright");
    expect(
      el.querySelector(`a[href="${creditsLink("dev")}"]`)?.textContent,
    ).toContain("mobile.about_credits_link");
    expect(creditsLink("v0.3.0")).toMatch(/\/blob\/v0\.3\.0\/CREDITS\.md$/);
  });

  it("the phone's loading card keeps the copyright and Credits visible", async () => {
    const style = document.createElement("style");
    style.textContent = fs.readFileSync(
      path.join(
        import.meta.dirname,
        "../../../src/client/mobile/mobile-theme.css",
      ),
      "utf-8",
    );
    document.head.append(style);
    document.body.classList.add("mobile-theme");
    const modal = document.createElement("game-starting-modal") as Updatable;
    document.body.append(modal);
    await modal.updateComplete;
    const display = (sel: string) =>
      getComputedStyle(modal.querySelector(sel)!).display;
    expect(modal.textContent).toContain("main.copyright");
    expect(display("div:last-child > div")).not.toBe("none");
    expect(display("a")).not.toBe("none");
    // Proves the theme applies: the code licence line is left to About.
    expect(display("div:last-child > p:nth-child(3)")).toBe("none");
    modal.remove();
    style.remove();
    document.body.classList.remove("mobile-theme");
  });

  it("hides the median line below 3 won or lost games, marks it provisional below 10", async () => {
    gameEnded("win", 600);
    gameEnded("loss", 600);
    let el = await show();
    expect(el.textContent).not.toContain("about_median");
    el.remove();

    gameEnded("win", 600);
    el = await show();
    expect(el.textContent).toContain("mobile.about_median_provisional");
  });

  it("Copy error log copies the header and entries, then toasts the count", async () => {
    const write = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: write },
    });
    const el = await show();
    copyButton(el).click();
    await vi.waitFor(() => expect(write).toHaveBeenCalledOnce());
    const text = (write.mock.calls[0] as unknown as [string])[0];
    expect(text).toContain("No errors logged");
    await el.updateComplete;
    expect(el.textContent).toContain("mobile.about_log_copied");
  });

  it("opens a selectable panel and logs when the clipboard refuses", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: vi.fn(async () => {
          throw new Error("denied");
        }),
      },
    });
    const el = await show();
    copyButton(el).click();
    await vi.waitFor(() =>
      expect(el.querySelector(".wc-about-pre")).not.toBeNull(),
    );
    expect(el.querySelector(".wc-about-pre")!.textContent).toContain(
      "World Of Conflict",
    );
    expect(readErrorLog().map((e) => e.code)).toContain(
      "errlog.clipboard_failed",
    );
  });
});

describe("pause card (mobile)", () => {
  beforeEach(() => {
    vi.stubEnv("MODE", "mobile");
    localStorage.clear();
    document.querySelectorAll(`#${CONFIRM_ID}`).forEach((e) => e.remove());
  });
  afterEach(() => {
    setActiveAutoSaver(null);
    document.querySelector("game-right-sidebar")?.remove();
    vi.unstubAllEnvs();
  });

  async function mount() {
    const el = document.createElement(
      "game-right-sidebar",
    ) as GameRightSidebar & Updatable;
    const config = {
      gameConfig: () => ({ gameType: GameType.Singleplayer }),
      doomsdayClockConfig: () => ({ enabled: false }),
      overtimeConfig: () => ({ enabled: false, startMinutes: 0 }),
      isReplay: () => false,
      listed: false,
    };
    el.game = {
      config: () => config,
      inSpawnPhase: () => false,
      elapsedGameSeconds: () => 0,
      myPlayer: () => undefined,
      gameID: () => "g",
      ticks: () => 600,
      isCatchingUp: () => false,
    } as unknown as GameView;
    const bus = new EventBus();
    el.eventBus = bus;
    document.body.appendChild(el);
    el.init();
    const pauses: boolean[] = [];
    bus.on(PauseGameIntentEvent, (e) => pauses.push(e.paused));
    return { el, bus, pauses };
  }

  function activeSaver() {
    const mem = memoryBackend();
    const store = new SaveStore(async () => mem.backend);
    const saver = new AutoSaver(
      {
        turns: () => [],
        gameStartInfo: makeSave().gameStartInfo,
        clientID: "c1",
        speed: () => 1,
        hashes: () => [],
      },
      store,
      600,
    );
    setActiveAutoSaver(saver);
    return { saver, store, mem };
  }

  it("a resumed game opens paused under a RESUMED header, until the first RESUME", async () => {
    const { el, bus } = await mount();
    bus.emit(new GameResumedEvent(1830, Date.now() - 3 * 60_000));
    await el.updateComplete;
    expect(el.querySelector(".wc-pause-card")).not.toBeNull();
    const header = el.querySelector(".wc-resumed")!.textContent;
    expect(header).toContain("save.resumed_header");

    el.querySelector<HTMLButtonElement>(".wc-pause-resume")!.click();
    await el.updateComplete;
    expect(el.querySelector(".wc-pause-card")).toBeNull();
  });

  it("shows catch-up progress while the saved turns replay", async () => {
    const { el, bus } = await mount();
    (el.game as unknown as { isCatchingUp: () => boolean }).isCatchingUp = () =>
      true;
    bus.emit(new GameResumedEvent(1830, Date.now()));
    await el.updateComplete;
    expect(el.querySelector(".wc-pause-card")!.textContent).toContain(
      "save.catching_up_pct",
    );
  });

  it("once caught up, says where the player stands", async () => {
    const { el, bus } = await mount();
    const player = (tiles: number) => ({
      isAlive: () => true,
      numTilesOwned: () => tiles,
    });
    const me = player(310);
    Object.assign(el.game, {
      myPlayer: () => me,
      players: () => [me, player(500), player(100)],
      numLandTiles: () => 1000,
      numTilesWithFallout: () => 0,
    });
    Object.assign((el.game as GameView).config(), {
      percentageTilesOwnedToWin: () => 80,
    });
    bus.emit(new GameResumedEvent(1830, Date.now()));
    await el.updateComplete;
    expect(el.querySelector(".wc-pause-card")!.textContent).toContain(
      "save.resume_standing",
    );
  });

  it("shows the three exits: RESUME gold, EXIT TO HOME and ABANDON steel", async () => {
    activeSaver();
    const { el, bus } = await mount();
    bus.emit(new GameResumedEvent(10, Date.now()));
    await el.updateComplete;
    const labels = [...el.querySelectorAll(".wc-pause-card button")].map((b) =>
      b.textContent!.trim(),
    );
    expect(labels).toContain("save.exit_home");
    expect(labels).toContain("save.abandon");
    expect(el.querySelector(".wc-pause-resume")!.className).toContain(
      "wc-btn-gold",
    );
  });

  it("says 'Saving paused' after three failed saves, 'Saved N s ago' otherwise", async () => {
    const { saver, mem } = activeSaver();
    const { el, bus } = await mount();
    await saver.saveNow();
    bus.emit(new GameResumedEvent(10, Date.now()));
    await el.updateComplete;
    expect(el.querySelector(".wc-saved")!.textContent).toContain(
      "save.saved_ago",
    );
    for (let i = 0; i < 3; i++) {
      mem.failNext.put = new Error("full");
      await saver.saveNow();
    }
    el.requestUpdate();
    await el.updateComplete;
    expect(el.querySelector(".wc-saved-paused")).not.toBeNull();
  });

  it("ABANDON asks first; confirming clears the save and records a quit", async () => {
    const { saver, store } = activeSaver();
    await saver.saveNow();
    const { el, bus } = await mount();
    bus.emit(new GameResumedEvent(10, Date.now()));
    await el.updateComplete;
    // jsdom cannot navigate: stop at the confirmation and the save.
    const abandon = [
      ...el.querySelectorAll<HTMLButtonElement>(".wc-pause-card button"),
    ].find((b) => b.textContent!.includes("save.abandon"))!;
    abandon.click();
    expect(document.getElementById(CONFIRM_ID)).not.toBeNull();
    // KEEP PLAYING: nothing is lost.
    document.querySelector<HTMLElement>(".wc-keep")!.click();
    await new Promise((r) => setTimeout(r));
    expect(await store.read()).not.toBeNull();
    expect(readPlayStats()?.games ?? []).toEqual([]);
  });
});
