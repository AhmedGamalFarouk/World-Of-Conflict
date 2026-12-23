import { afterEach, describe, expect, it, vi } from "vitest";
import "../../src/client/LangSelector";

const select = (lang: string) =>
  window.dispatchEvent(
    new CustomEvent("language-selected", { detail: { lang } }),
  );

describe("page direction follows the language", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
  });

  it("Arabic sets dir=rtl on <html>; English sets it back to ltr", async () => {
    // The language files come from the asset folder; an empty one will do.
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    document.body.appendChild(document.createElement("lang-selector"));
    const root = document.documentElement;
    await vi.waitFor(() => expect(root.dir).toBe("ltr"));

    select("ar");
    await vi.waitFor(() => expect(root.dir).toBe("rtl"));
    expect(root.lang).toBe("ar");

    select("en");
    await vi.waitFor(() => expect(root.dir).toBe("ltr"));
    expect(root.lang).toBe("en");
  });
});
