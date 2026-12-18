import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

// Drift guard (T-01 step 2): every token in design/DESIGN_TOKENS.json exists in src/styles/tokens.css
// as a CSS variable named exactly like the token, with the same value.

type Token = { value: unknown; type?: string };
const root = process.cwd();
const tokens = JSON.parse(readFileSync(join(root, "design/DESIGN_TOKENS.json"), "utf8")) as Record<string, Record<string, Token>>;
const css = readFileSync(join(root, "src/styles/tokens.css"), "utf8");

function cssVar(name: string): string | undefined {
  const m = css.match(new RegExp(`--${name}:\\s*([^;]+);`));
  return m?.[1].trim();
}

const norm = (v: string) => v.replace(/\s+/g, " ").replace(/,\s*/g, ",").toLowerCase();

describe("tokens.css matches DESIGN_TOKENS.json", () => {
  const groups = ["color", "spacing", "radius", "shadow", "layout", "motion"] as const;
  for (const group of groups) {
    for (const [name, token] of Object.entries(tokens[group])) {
      if (token.type === "rule") continue; // reduced-motion is a rule, implemented as a media query
      test(`${group}.${name}`, () => {
        expect(cssVar(name), `--${name} missing`).toBeDefined();
        expect(norm(cssVar(name)!)).toBe(norm(String(token.value)));
      });
    }
  }

  test("touch target and button heights", () => {
    for (const name of ["touch-target-min", "button-height", "button-height-sm"]) {
      expect(cssVar(name)).toBe(tokens.size[name].value);
    }
  });

  test("font stacks keep the approved fallbacks after the next/font family", () => {
    expect(cssVar("font-display")).toContain(`"Inter Tight", system-ui, sans-serif`);
    expect(cssVar("font-sans")).toContain(`system-ui, -apple-system, "Segoe UI", sans-serif`);
  });

  test("no hex colour appears outside the colour and shadow token definitions", () => {
    const lines = css.split("\n").filter((l) => /#[0-9a-f]{3,8}\b/i.test(l));
    for (const line of lines) expect(line).toMatch(/^\s*--[a-z-]+:/);
  });
});
