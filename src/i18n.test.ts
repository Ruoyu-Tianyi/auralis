import { afterEach, expect, it, vi } from "vitest";
import english from "./en.json";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  history.replaceState(null, "", "/");
  vi.resetModules();
});

it("defaults to Chinese and ignores unsupported language codes", async () => {
  history.replaceState(null, "", "/?lang=fr");
  const { language, t } = await import("./i18n");
  expect(language).toBe("zh-CN");
  expect(t("播放 {0}", "C4")).toBe("播放 C4");
});

it("uses a saved preference without rewriting custom score titles", async () => {
  localStorage.setItem("auralis-language", "en");
  const { t } = await import("./i18n");
  expect(t("{0} · 副本", "旋律 {0}")).toBe("旋律 {0} · Copy");
});

it("lets a direct link override the saved language for one visit", async () => {
  localStorage.setItem("auralis-language", "zh-CN");
  history.replaceState(null, "", "/?lang=en#songs");
  const { builtinScores } = await import("./score");
  expect(builtinScores[1]).toMatchObject({ id: "ode", title: "Ode to Joy" });
  const { helpContent } = await import("./support");
  expect(helpContent).toContain("USER_GUIDE.en.md");
  expect(localStorage.getItem("auralis-language")).toBe("zh-CN");
});

it("works with storage disabled", async () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  expect((await import("./i18n")).language).toBe("zh-CN");
});

it("keeps all interpolation slots in English messages", () => {
  const slots = (text: string) => (text.match(/\{\d+\}/g) ?? []).sort();
  for (const [key, value] of Object.entries(english)) {
    expect(value.trim(), key).toBeTruthy();
    expect(value, key).not.toMatch(/\p{Script=Han}/u);
    expect(slots(value), key).toEqual(slots(key));
  }
});
