import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import Page from "./page";

afterEach(cleanup);

// T-00 smoke test: the root page renders. The real landing page (S01) arrives in T-04.
test("root page shows the app name", () => {
  render(<Page />);
  expect(screen.getByRole("heading", { level: 1, name: "KU Connect" })).toBeDefined();
});
