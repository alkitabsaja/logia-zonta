import { getAppVersionLabel } from "./appVersion";

declare function describe(name: string, run: () => void): void;
declare function it(name: string, run: () => void): void;
declare const expect: (actual: unknown) => { toBe(expected: unknown): void };

describe("getAppVersionLabel", () => {
  it("uses the installed app version when available", () => {
    expect(getAppVersionLabel("2.4.0", "2.3.0")).toBe("2.4.0");
  });

  it("falls back to the configured version in web preview", () => {
    expect(getAppVersionLabel(null, "2.3.0")).toBe("2.3.0");
  });

  it("shows a safe fallback when no version is configured", () => {
    expect(getAppVersionLabel(undefined, null)).toBe("Unknown");
  });
});
