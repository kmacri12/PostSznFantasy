import { afterEach, describe, expect, it, vi } from "vitest";
import { clearShellCaches, isChunkLoadError } from "./chunkError";

afterEach(() => vi.unstubAllGlobals());

describe("clearShellCaches", () => {
  it("deletes every app-shell cache but leaves the rest alone", async () => {
    const names = ["ps-shell-v1", "ps-shell-v2", "ps-data-v1", "other"];
    const deleted: string[] = [];
    vi.stubGlobal("caches", {
      keys: async () => names,
      delete: async (name: string) => deleted.push(name),
    });
    await clearShellCaches();
    expect(deleted.sort()).toEqual(["ps-shell-v1", "ps-shell-v2"]);
  });

  it("does nothing where the Cache API is missing or fails", async () => {
    vi.stubGlobal("caches", undefined);
    await expect(clearShellCaches()).resolves.toBeUndefined();
    vi.stubGlobal("caches", {
      keys: async () => {
        throw new Error("blocked");
      },
    });
    await expect(clearShellCaches()).resolves.toBeUndefined();
  });
});

describe("isChunkLoadError", () => {
  it("recognises each browser's failed page file, including HTML served in its place", () => {
    const messages = [
      "Failed to fetch dynamically imported module: https://x/assets/a.js",
      "error loading dynamically imported module: https://x/assets/a.js",
      "Importing a module script failed.",
      "'text/html' is not a valid JavaScript MIME type for module script 'https://x/assets/SignInPage-Dw0YDD0l.js'.",
    ];
    for (const message of messages) expect(isChunkLoadError(new TypeError(message))).toBe(true);
  });

  it("leaves other errors to the generic screen", () => {
    expect(isChunkLoadError(new TypeError("Cannot read properties of undefined"))).toBe(false);
    expect(isChunkLoadError("not an error")).toBe(false);
  });
});
