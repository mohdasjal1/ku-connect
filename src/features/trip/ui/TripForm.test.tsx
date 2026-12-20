import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { AreaCombobox } from "./AreaCombobox";
import { DirectionSwitch } from "./DirectionSwitch";

// T-12: S14 form pieces. Area search with suggestions and keyboard use; direction switch (radiogroup).
afterEach(() => vi.unstubAllGlobals());

const AREAS = [
  { id: "a1", name: "Gulshan-e-Iqbal" },
  { id: "a2", name: "Gulistan-e-Jauhar" },
];

function stubAreas() {
  const fn = vi.fn(async (url: string) => {
    const q = new URL(url, "http://x").searchParams.get("q")?.toLowerCase() ?? "";
    return new Response(JSON.stringify({ items: AREAS.filter((a) => a.name.toLowerCase().includes(q) || (q === "johar" && a.id === "a2")) }), { status: 200 });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

const box = (props: Partial<Parameters<typeof AreaCombobox>[0]> = {}) => (
  <AreaCombobox value="" onText={() => {}} onPick={() => {}} onUnrecognized={() => {}} onDropPin={() => {}} pinMode={false} {...props} />
);

describe("AreaCombobox", () => {
  test("labelled field with the S14 placeholder and 'Drop a pin'", () => {
    stubAreas();
    render(box());
    const input = screen.getByRole("combobox", { name: "From" });
    expect(input.getAttribute("placeholder")).toBe("Type an area, like Gulshan Block 13");
    expect(screen.getByRole("button", { name: "Drop a pin" })).toBeTruthy();
  });

  test("typing shows matching areas (aliases searched by the server); click picks one", async () => {
    const fetch = stubAreas();
    const onPick = vi.fn();
    const { rerender } = render(box({ onPick }));
    rerender(box({ onPick, value: "johar" }));
    const option = await screen.findByRole("option", { name: "Gulistan-e-Jauhar" });
    expect(fetch.mock.calls[0][0]).toBe("/api/trip/areas?q=johar");
    fireEvent.click(option);
    expect(onPick).toHaveBeenCalledWith({ id: "a2", name: "Gulistan-e-Jauhar" });
  });

  test("arrow keys move through suggestions; Enter picks", async () => {
    stubAreas();
    const onPick = vi.fn();
    render(box({ onPick, value: "gul" }));
    const input = screen.getByRole("combobox", { name: "From" });
    await screen.findByRole("option", { name: "Gulistan-e-Jauhar" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input.getAttribute("aria-activedescendant")).toBe(screen.getByRole("option", { name: "Gulistan-e-Jauhar" }).id);
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onPick).toHaveBeenCalledWith({ id: "a2", name: "Gulistan-e-Jauhar" });
  });

  test("Enter on text no area matches: not recognized (Q-06f)", async () => {
    stubAreas();
    const onUnrecognized = vi.fn();
    render(box({ onUnrecognized, value: "Korangi" }));
    const input = screen.getByRole("combobox", { name: "From" });
    await waitFor(() => expect(input.getAttribute("aria-expanded")).toBe("false"));
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onUnrecognized).toHaveBeenCalledWith("Korangi");
  });

  test("Drop a pin: turns pin mode on, shows it is on", () => {
    stubAreas();
    const onDropPin = vi.fn();
    const { rerender } = render(box({ onDropPin }));
    fireEvent.click(screen.getByRole("button", { name: "Drop a pin" }));
    expect(onDropPin).toHaveBeenCalled();
    rerender(box({ onDropPin, pinMode: true }));
    expect(screen.getByRole("button", { name: "Drop a pin" }).getAttribute("aria-pressed")).toBe("true");
  });
});

describe("DirectionSwitch", () => {
  test("Home to KU / KU to home; arrow keys change it", () => {
    const onChange = vi.fn();
    render(<DirectionSwitch value="to_ku" onChange={onChange} />);
    const group = screen.getByRole("radiogroup", { name: "Direction" });
    expect(group).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Home to KU" }).getAttribute("aria-checked")).toBe("true");
    fireEvent.keyDown(screen.getByRole("radio", { name: "Home to KU" }), { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith("to_home");
    fireEvent.click(screen.getByRole("radio", { name: "KU to home" }));
    expect(onChange).toHaveBeenLastCalledWith("to_home");
  });
});
