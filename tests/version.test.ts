import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  APP_RELEASE_DATE,
  APP_VERSION,
  APP_VERSION_LABEL,
} from "@/lib/version";

const pkg = JSON.parse(readFileSync("package.json", "utf8")) as {
  version: string;
};
const changelog = readFileSync("CHANGELOG.md", "utf8");

describe("versionado de la app", () => {
  it("usa package.json como fuente única de la versión", () => {
    expect(APP_VERSION).toBe(pkg.version);
    expect(APP_VERSION_LABEL).toBe(`v${pkg.version}`);
  });

  it("sigue el formato SemVer", () => {
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("tiene una entrada en el changelog para la versión vigente", () => {
    expect(changelog).toContain(`## [${pkg.version}] - ${APP_RELEASE_DATE}`);
  });
});
