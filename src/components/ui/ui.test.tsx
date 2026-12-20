import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { BatchStamp } from "./BatchStamp";
import { Button, ButtonLink } from "./Button";
import { SelectField, TextField } from "./Field";
import { Identity, initials } from "./Identity";
import { Notice } from "./Notice";
import { PublicShell } from "./PublicShell";
import { Stepper } from "./Stepper";

describe("Button", () => {
  test("primary by default is outlined unless variant given; renders a real button", () => {
    render(<Button variant="primary">Log in</Button>);
    const b = screen.getByRole("button", { name: "Log in" });
    expect(b.className).toContain("kc-btn kc-btn-primary");
    expect(b).toHaveProperty("type", "button");
  });

  test("loading: disabled, busy, shows the loading label and keeps the width class", () => {
    render(
      <Button variant="primary" block loading loadingLabel="Logging in…" type="submit">
        Log in
      </Button>,
    );
    const b = screen.getByRole("button", { name: "Logging in…" });
    expect(b).toHaveProperty("disabled", true);
    expect(b.getAttribute("aria-busy")).toBe("true");
    expect(b.className).toContain("kc-btn-block");
  });

  test("danger and sm variants map to kc- classes", () => {
    render(
      <Button variant="danger" size="sm">
        Ban
      </Button>,
    );
    expect(screen.getByRole("button").className).toBe("kc-btn kc-btn-danger kc-btn-sm");
  });

  test("ButtonLink is a link styled as a button", () => {
    render(
      <ButtonLink href="/batch" variant="primary">
        Go to my batch
      </ButtonLink>,
    );
    const a = screen.getByRole("link", { name: "Go to my batch" });
    expect(a.getAttribute("href")).toBe("/batch");
    expect(a.className).toContain("kc-btn-primary");
  });
});

describe("TextField", () => {
  test("label above input, help linked with aria-describedby", () => {
    render(<TextField label="Email" name="email" type="email" help="We never show your email to other students." />);
    const input = screen.getByLabelText("Email");
    expect(input.getAttribute("type")).toBe("email");
    const describedBy = input.getAttribute("aria-describedby")!;
    expect(document.getElementById(describedBy)?.textContent).toBe("We never show your email to other students.");
    expect(input.getAttribute("aria-invalid")).toBe(null);
  });

  test("error replaces help, marks the field invalid and is announced", () => {
    render(<TextField label="Email" name="email" help="Help" error="An account already uses this email." />);
    const input = screen.getByLabelText("Email");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.closest(".kc-field")?.className).toContain("is-error");
    const describedBy = input.getAttribute("aria-describedby")!;
    expect(document.getElementById(describedBy)?.textContent).toContain("An account already uses this email.");
    expect(screen.queryByText("Help")).toBeNull();
  });

  test("password field: the eye shows and hides the text, keeps the value, and is a labelled toggle", () => {
    render(<TextField label="Password" name="password" type="password" defaultValue="secret-123" />);
    const input = screen.getByLabelText("Password") as HTMLInputElement;
    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(input.type).toBe("password");
    fireEvent.click(toggle);
    expect(input.type).toBe("text");
    expect(input.value).toBe("secret-123");
    expect(screen.getByRole("button", { name: "Hide password" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(input.type).toBe("password");
  });

  test("other fields have no eye", () => {
    render(<TextField label="Email" name="email" type="email" />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  test("labelAction renders next to the label (e.g. Forgot password?)", () => {
    render(<TextField label="Password" name="password" type="password" labelAction={<a href="/forgot-password">Forgot password?</a>} />);
    expect(screen.getByRole("link", { name: "Forgot password?" })).toBeTruthy();
    expect(screen.getByLabelText("Password").getAttribute("type")).toBe("password");
  });
});

describe("SelectField", () => {
  test("native select with a placeholder option and error state", () => {
    render(
      <SelectField
        label="Faculty"
        name="facultyId"
        placeholder="Choose your faculty"
        options={[{ value: "f1", label: "Faculty of Science" }]}
        error="Choose your faculty."
      />,
    );
    const select = screen.getByLabelText("Faculty") as HTMLSelectElement;
    expect(select.tagName).toBe("SELECT");
    expect(select.options).toHaveLength(2);
    expect(select.getAttribute("aria-invalid")).toBe("true");
  });
});

describe("Notice", () => {
  test("error notice is an alert with a bold title", () => {
    render(<Notice tone="error" title="This account has been suspended." />);
    const n = screen.getByRole("alert");
    expect(n.className).toContain("kc-notice kc-notice-error");
    expect(n.textContent).toContain("This account has been suspended.");
  });

  test("ok and info notices are polite status messages", () => {
    render(<Notice tone="ok" title="Password changed." />);
    expect(screen.getByRole("status").className).toContain("kc-notice-ok");
  });
});

describe("Identity", () => {
  test.each([
    ["Hira Khan", "HK"],
    ["Admin", "AD"],
    ["Muhammad Ali Raza", "MR"],
    ["  sana  ", "SA"],
  ])("initials(%s) = %s", (name, expected) => {
    expect(initials(name)).toBe(expected);
  });

  test("shows name and the sub line only (BR-003)", () => {
    render(<Identity name="Hira Khan" sub="UBIT · BSCS 2027" />);
    expect(screen.getByText("Hira Khan").className).toBe("kc-id-name");
    expect(screen.getByText("UBIT · BSCS 2027").className).toBe("kc-id-sub");
    expect(screen.getByText("HK").getAttribute("aria-hidden")).toBe("true");
  });
});

describe("BatchStamp", () => {
  test("renders the kc-stamp with its text", () => {
    render(<BatchStamp>2027</BatchStamp>);
    expect(screen.getByText("2027").className).toContain("kc-stamp");
  });
});

describe("Stepper", () => {
  test("marks done steps, the current step (aria-current) and names its position", () => {
    render(<Stepper steps={["Your account", "Your program", "Fee voucher"]} current={1} />);
    const items = screen.getAllByRole("listitem");
    expect(items[0].className).toContain("is-done");
    expect(items[0].textContent).toContain("done");
    expect(items[1].getAttribute("aria-current")).toBe("step");
    expect(items[2].getAttribute("aria-current")).toBe(null);
    expect(screen.getByRole("list", { name: "Signup steps" })).toBeTruthy();
  });
});

describe("PublicShell", () => {
  test("header with wordmark link and one action, main landmark, disclaimer footer", () => {
    render(
      <PublicShell action={<a href="/signup">Sign up</a>} actionLead="New here?">
        <p>content</p>
      </PublicShell>,
    );
    expect(screen.getByRole("link", { name: "KUConnect" }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("banner").textContent).toContain("New here?");
    expect(screen.getByRole("main").textContent).toBe("content");
    expect(screen.getByRole("contentinfo").textContent).toBe("A student project, not an official University of Karachi service.");
  });
});
