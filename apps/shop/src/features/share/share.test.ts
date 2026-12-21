import { afterEach, describe, expect, it, vi } from "vitest";
import { absoluteUrl, canShareNatively, copyText, shareLink } from "./share";

const setNavigator = (fields: Partial<Navigator>) => {
  for (const [key, value] of Object.entries(fields))
    Object.defineProperty(navigator, key, { value, configurable: true, writable: true });
};

describe("sharing", () => {
  afterEach(() => setNavigator({ share: undefined, clipboard: undefined } as unknown as Navigator));

  it("copies the link when there is no share sheet", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setNavigator({ share: undefined, clipboard: { writeText } } as unknown as Navigator);
    expect(canShareNatively()).toBe(false);
    expect(await shareLink({ url: "https://shop.test/r/1", title: "Our registry" })).toBe("copied");
    expect(writeText).toHaveBeenCalledWith("https://shop.test/r/1");
  });

  it("uses the share sheet and treats a dismissed sheet as cancelled", async () => {
    const share = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new DOMException("x", "AbortError"));
    setNavigator({ share } as unknown as Navigator);
    expect(await shareLink({ url: "https://shop.test", title: "A" })).toBe("shared");
    expect(await shareLink({ url: "https://shop.test", title: "A" })).toBe("cancelled");
  });

  it("reports failures and builds absolute URLs", async () => {
    setNavigator({
      share: vi.fn().mockRejectedValue(new Error("nope")),
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    } as unknown as Navigator);
    expect(await shareLink({ url: "https://shop.test", title: "A" })).toBe("failed");
    expect(await copyText("x")).toBe(false);
    expect(absoluteUrl("/blog/a", "https://shop.test")).toBe("https://shop.test/blog/a");
  });
});
