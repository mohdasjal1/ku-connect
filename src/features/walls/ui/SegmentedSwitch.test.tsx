import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { Menu } from "./Menu";
import { SegmentedSwitch } from "./SegmentedSwitch";

const SORT = [
  { value: "newest", label: "Newest" },
  { value: "top", label: "Most upvoted" },
] as const;

describe("SegmentedSwitch", () => {
  test("is a radio group with the current option checked", () => {
    render(<SegmentedSwitch label="Sort posts" options={SORT} value="newest" onChange={() => {}} />);
    expect(screen.getByRole("radiogroup", { name: "Sort posts" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Newest" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: "Most upvoted" }).getAttribute("tabindex")).toBe("-1");
  });

  test("click and arrow keys change the value", () => {
    const onChange = vi.fn();
    render(<SegmentedSwitch label="Sort posts" options={SORT} value="newest" onChange={onChange} />);
    fireEvent.click(screen.getByRole("radio", { name: "Most upvoted" }));
    expect(onChange).toHaveBeenLastCalledWith("top");
    fireEvent.keyDown(screen.getByRole("radio", { name: "Newest" }), { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("top");
    fireEvent.keyDown(screen.getByRole("radio", { name: "Newest" }), { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith("top"); // wraps
  });
});

describe("Menu (overflow ⋯)", () => {
  test("opens, runs an item, closes", () => {
    const onEdit = vi.fn();
    render(<Menu label="Post options" items={[{ label: "Edit post", onSelect: onEdit }]} />);
    const trigger = screen.getByRole("button", { name: "Post options" });
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(screen.queryByRole("menu")).toBeNull();
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit post" }));
    expect(onEdit).toHaveBeenCalled();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  test("a disabled item shows its reason and does nothing", () => {
    const onDelete = vi.fn();
    render(<Menu label="Post options" items={[{ label: "Delete", onSelect: onDelete, disabled: true, reason: "Has accepted answer" }]} />);
    fireEvent.click(screen.getByRole("button", { name: "Post options" }));
    const item = screen.getByRole("menuitem", { name: /Delete/ });
    expect(item.getAttribute("aria-disabled")).toBe("true");
    expect(item.textContent).toContain("Has accepted answer");
    fireEvent.click(item);
    expect(onDelete).not.toHaveBeenCalled();
  });

  test("Escape closes and returns focus to the trigger", () => {
    render(<Menu label="Post options" items={[{ label: "Report", onSelect: () => {} }]} />);
    const trigger = screen.getByRole("button", { name: "Post options" });
    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});
