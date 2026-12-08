import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { transformWithOxc } from "vite";
import { normalizePublicCloudEnv, withPublicCloudFallback } from "../../build-config/public-env";

describe("Public Cloud environment build reads", () => {
  it("normalizes the generated URL and public key reads to the platform define keys", () => {
    expect(
      normalizePublicCloudEnv(
        "import.meta.env['VITE_SUPABASE_URL'] || import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY']",
      ),
    ).toBe("import.meta.env.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY");
  });

  it("leaves private runtime variables and other environment reads unchanged", () => {
    const source =
      "process.env['SUPABASE_PUBLISHABLE_KEY']; process.env['PLAID_SECRET']; import.meta.env['VITE_OTHER'];";
    expect(normalizePublicCloudEnv(source)).toBe(source);
  });

  it("reproduces the production define failure and resolves it without runtime credentials", async () => {
    const source =
      "export const config = [import.meta.env['VITE_SUPABASE_URL'], import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY']];";
    const options = {
      define: {
        "import.meta.env.VITE_SUPABASE_URL": JSON.stringify("https://example.invalid"),
        "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify("public-test-marker"),
        "import.meta.env": "{}",
      },
    };
    const before = await transformWithOxc(source, "fixture.ts", options);
    expect(before.code).not.toContain("public-test-marker");
    const after = await transformWithOxc(normalizePublicCloudEnv(source), "fixture.ts", options);
    expect(after.code).toContain("https://example.invalid");
    expect(after.code).toContain("public-test-marker");
    expect(after.code).not.toContain("VITE_SUPABASE");
  });

  it("provides both public values to the generated browser client without environment defines", async () => {
    const client = readFileSync("src/integrations/supabase/client.ts", "utf8");
    const source = withPublicCloudFallback(client, true);
    const { code } = await transformWithOxc(source, "client.ts", {
      define: { "import.meta.env": "{}" },
    });
    expect(code).toContain("typeof process");
    expect(code).toContain("|| publicCloudConfig.url");
    expect(code).toContain("|| publicCloudConfig.publishableKey");
  });

  it("supplies the public fallback to the generated server middleware without changing claim validation", () => {
    const middleware = readFileSync("src/integrations/supabase/auth-middleware.ts", "utf8");
    const source = withPublicCloudFallback(middleware, false);
    expect(source).toContain("process.env['SUPABASE_URL'] || publicCloudConfig.url");
    expect(source).toContain(
      "process.env['SUPABASE_PUBLISHABLE_KEY'] || publicCloudConfig.publishableKey",
    );
    expect(
      source
        .replace("import publicCloudConfig from './public-config.json';\n", "")
        .replace(" || publicCloudConfig.url", "")
        .replace(" || publicCloudConfig.publishableKey", ""),
    ).toBe(middleware);
  });

  it("versions exactly the HTTPS URL and a publishable key", () => {
    const config = JSON.parse(readFileSync("src/integrations/supabase/public-config.json", "utf8"));
    expect(Object.keys(config).sort()).toEqual(["publishableKey", "url"]);
    // Assert booleans so a failing test cannot display any key values.
    expect(/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.publishableKey)).toBe(true);
    const url = new URL(config.url);
    expect(
      url.protocol === "https:" &&
        !url.username &&
        !url.password &&
        url.pathname === "/" &&
        !url.search &&
        !url.hash,
    ).toBe(true);
  });
});
