import { describe, expect, it } from "vitest";
import {
  createScriptedRunner,
  restoreScriptedRunner,
  scriptedGameStart,
  stepScripted,
} from "../../util/ScriptedGame";

// The host trusts what the bytes held, not the tick stored beside them.
describe("a restored runner reports what its snapshot held", () => {
  it("gives the restored tick and the snapshot's game id", async () => {
    const start = scriptedGameStart();
    const original = await createScriptedRunner("world", start);
    expect(original.restored).toBeUndefined();
    for (let i = 0; i < 25; i++) stepScripted(original);

    const bytes = original.snapshot();
    const restored = await restoreScriptedRunner("world", start, bytes);
    expect(restored.restored).toEqual({ tick: 25, gameID: start.gameID });
    expect(restored.game.ticks()).toBe(25);
  });
});
