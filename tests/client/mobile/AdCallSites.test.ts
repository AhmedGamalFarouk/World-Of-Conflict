import { GameType } from "@openfront/engine-api/game/GameTypes";
import { EventBus } from "@openfront/shared/EventBus";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../../../src/client/hud/layers/GameRightSidebar";
import type { GameRightSidebar } from "../../../src/client/hud/layers/GameRightSidebar";
import "../../../src/client/hud/layers/WinModal";
import type { WinModal } from "../../../src/client/hud/layers/WinModal";
import {
  adGameFinished,
  showAdAfterGame,
} from "../../../src/client/mobile/Ads";
import { MOBILE_BACK_EVENT } from "../../../src/client/mobile/MobileBack";
import type { GameView } from "../../../src/client/view";

vi.mock("../../../src/client/mobile/Ads", () => ({
  adGameFinished: vi.fn(),
  showAdAfterGame: vi.fn(async () => {}),
  adPrivacyOptionsRequired: () => false,
  showAdPrivacyOptions: vi.fn(),
}));
vi.mock("../../../src/client/InGameModal", () => ({
  showInGameConfirm: vi.fn(async () => true),
  showInGameAlert: vi.fn(),
}));
vi.mock("../../../src/client/Api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../src/client/Api")>()),
  getUserMe: vi.fn(async () => null),
}));
vi.mock("../../../src/client/Cosmetics", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../src/client/Cosmetics")>()),
  fetchCosmetics: vi.fn(async () => null),
  resolveCosmetics: vi.fn(() => []),
}));
// Leaving navigates home; jsdom has no app page to build the link from.
vi.mock("../../../src/client/Utils", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../src/client/Utils")>()),
  homeHref: () => "#home",
}));

type Updatable = HTMLElement & { updateComplete: Promise<unknown> };

describe("ad call sites (mobile)", () => {
  beforeEach(() => {
    vi.stubEnv("MODE", "mobile");
    localStorage.clear();
    window.location.hash = "";
    vi.clearAllMocks();
  });
  afterEach(() => {
    document.querySelector("game-right-sidebar")?.remove();
    document.querySelector("win-modal")?.remove();
    vi.unstubAllEnvs();
  });

  function makeResult() {
    const modal = document.createElement("win-modal") as WinModal;
    Object.assign(modal, {
      game: {
        ticks: () => 600,
        gameID: () => "g",
        myPlayer: () => ({ isAlive: () => false }),
        players: () => [],
        config: () => ({ gameConfig: () => ({}) }),
      },
      eventBus: { emit: vi.fn() },
    });
    return modal;
  }

  it("the result screen loads the ad once the game is counted, and QUIT TO MENU waits for it to close", async () => {
    const modal = makeResult();
    await modal.show();
    expect(adGameFinished).toHaveBeenCalledTimes(1);
    expect(showAdAfterGame).not.toHaveBeenCalled();

    let release = () => {};
    vi.mocked(showAdAfterGame).mockReturnValueOnce(
      new Promise<void>((r) => (release = r)),
    );
    const hide = vi.spyOn(modal, "hide");
    const exit = (
      modal as unknown as { _handleExit(): Promise<void> }
    )._handleExit();
    expect(showAdAfterGame).toHaveBeenCalledWith({ saving: false });
    expect(hide).not.toHaveBeenCalled(); // the result stays up under the ad
    release();
    await exit;
    expect(hide).toHaveBeenCalled();
  });

  async function mountSidebar() {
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
    el.eventBus = new EventBus();
    document.body.appendChild(el);
    el.init();
    return el;
  }

  it("PLAY AGAIN never shows an ad: the player chose the next game", async () => {
    const modal = makeResult();
    await modal.show();
    (modal as unknown as { playAgain(): void }).playAgain();
    await vi.waitFor(() =>
      expect(window.location.hash).toBe("#home#modal=single-player"),
    );
    expect(showAdAfterGame).not.toHaveBeenCalled();
  });

  it("a Back-confirmed exit after the game shows no ad", async () => {
    const el = await mountSidebar();
    (el as unknown as { hasWinner: boolean }).hasWinner = true;
    window.dispatchEvent(new Event(MOBILE_BACK_EVENT));
    await vi.waitFor(() => expect(window.location.hash).toBe("#home"));
    expect(showAdAfterGame).not.toHaveBeenCalled();
  });

  it("EXIT TO HOME shows no ad", async () => {
    const el = await mountSidebar();
    await (el as unknown as { leaveGame(): Promise<void> }).leaveGame();
    expect(window.location.hash).toBe("#home");
    expect(showAdAfterGame).not.toHaveBeenCalled();
  });
});
