import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const lang = (code: string) =>
  JSON.parse(
    fs.readFileSync(
      path.join(import.meta.dirname, `../resources/lang/${code}.json`),
      "utf-8",
    ),
  );

function flat(o: Record<string, unknown>, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  for (const [k, v] of Object.entries(o)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object") {
      for (const e of flat(v as Record<string, unknown>, key)) out.set(...e);
    } else out.set(key, String(v));
  }
  return out;
}

const placeholders = (s: string) =>
  [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

// ar.json is hand-edited for the phone (CLAUDE.md): a key it shares with
// en.json must take the same {placeholders}, or the screen shows them raw.
// Full key parity is not required.
describe("ar.json placeholders", () => {
  it("match en.json for every shared key", () => {
    const en = flat(lang("en"));
    const mismatched = [...flat(lang("ar"))]
      .filter(([k]) => en.has(k))
      .filter(
        ([k, v]) => placeholders(v).join() !== placeholders(en.get(k)!).join(),
      )
      .map(([k]) => k);
    expect(mismatched).toEqual([]);
  });
});
