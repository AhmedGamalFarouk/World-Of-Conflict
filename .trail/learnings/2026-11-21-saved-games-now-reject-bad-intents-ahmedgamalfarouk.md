---
title: "Saved games now reject bad intents on load, so test saves need real-looking client ids"
author: AhmedGamalFarouk
date: 2026-11-21
branch: main
cost: { minutes: 9, tokens: 150043 }
id: l-facdb111
scope: repo
status: active
src: agent
touches:
  - src/client/mobile/SaveStore.ts
  - tests/client/mobile/SaveStore.test.ts
---

## Decided
Every intent in a save read back from storage is checked against the engine's stamped-intent schema, and the save is treated as damaged if one fails. Sanity limits: at most 24 game hours of turns, turn numbers strictly increasing, at most 1000 intents in a turn. These limits only reject garbage. They do not cap game length (the owner ruled a length cap out).

## Tried and ruled out
- A test intent with `paused` missing as the "malformed" case: the schema fills a default, so it parses. A malformed intent needs a wrongly typed field instead.

## Watch out
- Client ids in test intents must be 8–10 letters or digits. The old fixtures' "c1" now makes the save damaged.
- The save store runs one operation at a time. A write that never finishes blocks every read after it, so a test of a hung write must look at the memory slot directly, not read through the store.

In the code: src/client/mobile/SaveStore.ts validTurns / parseSave; tests/client/mobile/SaveStore.test.ts, AutoSave.test.ts (clientID "client01"; mem.slot.value for the hung-write case).
