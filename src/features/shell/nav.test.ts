import { describe, expect, test } from "vitest";
import { activeTab, pageTitle, PRIMARY_NAV, SOON_FEATURES, soonFeature } from "./nav";

describe("navigation config", () => {
  test("five primary tabs in the approved order", () => {
    expect(PRIMARY_NAV.map((i) => i.label)).toEqual(["Home", "My batch", "Walls", "Trip", "More"]);
  });
  test("six coming-soon modules (AC25), four of them in the sidebar", () => {
    expect(SOON_FEATURES.map((f) => f.title)).toEqual([
      "Events",
      "Marketplace",
      "Lost and found",
      "Student deals",
      "GPA calculator",
      "Mentorship",
    ]);
    expect(SOON_FEATURES.filter((f) => f.inSidebar)).toHaveLength(4);
    expect(soonFeature("marketplace")?.title).toBe("Marketplace");
    expect(soonFeature("nope")).toBeUndefined();
  });
});

describe("activeTab", () => {
  test("primary pages and their children", () => {
    expect(activeTab("/home")).toBe("/home");
    expect(activeTab("/batch/members")).toBe("/batch");
    expect(activeTab("/posts/123")).toBe("/walls");
  });
  test("pages reached from More highlight More", () => {
    expect(activeTab("/soon/events")).toBe("/more");
    expect(activeTab("/profile")).toBe("/more");
    expect(activeTab("/discover")).toBe("/more");
  });
  test("Messages is a header icon, not a tab", () => {
    expect(activeTab("/messages")).toBeNull();
    expect(activeTab("/homework")).toBeNull();
  });
});

describe("pageTitle", () => {
  test("breadcrumbs from the approved screens", () => {
    expect(pageTitle("/more")).toBe("More");
    expect(pageTitle("/soon/marketplace")).toBe("More / Marketplace");
    expect(pageTitle("/messages/abc")).toBe("Messages");
    expect(pageTitle("/profile")).toBe("Profile");
    expect(pageTitle("/x")).toBe("");
  });
  test("walls pages (T-06): new and edit post, post detail under Walls", () => {
    expect(pageTitle("/walls/department/d1")).toBe("Walls");
    expect(pageTitle("/posts/new")).toBe("Walls / New post");
    expect(pageTitle("/posts/p1/edit")).toBe("Walls / Edit post");
    expect(pageTitle("/posts/p1")).toBe("Walls");
  });
});
