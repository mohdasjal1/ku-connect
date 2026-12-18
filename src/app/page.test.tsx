import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import Page from "./page";

afterEach(cleanup);

// S01 Landing (T-04): heading, the two calls to action and the not-official note.
test("landing page: headline, Find my batch and Plan my trip", () => {
  render(<Page />);
  expect(screen.getByRole("heading", { level: 1, name: "Meet your batch before day one." })).toBeDefined();
  expect(screen.getByRole("link", { name: "Find my batch" }).getAttribute("href")).toBe("/signup");
  expect(screen.getByRole("link", { name: "Plan my trip to KU" }).getAttribute("href")).toBe("/trip");
  expect(screen.getByRole("link", { name: "Read the fresher guide" }).getAttribute("href")).toBe("/guide");
  expect(screen.getByText("A student project, not an official University of Karachi service.")).toBeDefined();
});
