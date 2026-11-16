import { describe, expect, it } from "vitest";
import { RULES_CORE_VERSION } from "./index";

describe("rules-core", () => {
  it("expone una versión semver", () => {
    expect(RULES_CORE_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
