import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import { ResetPasswordForm } from "./ResetPasswordForm";

afterEach(() => vi.unstubAllGlobals());

function mockFetch(status: number, body?: unknown) {
  const fn = vi.fn(async () => new Response(body === undefined ? null : JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fn);
  return fn;
}

describe("ForgotPasswordForm (S04)", () => {
  test("invalid email shows the screen's message and sends nothing", async () => {
    const fn = mockFetch(202);
    render(<ForgotPasswordForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "hira.khan@gmail" } });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(await screen.findByText("Enter a full email address, like name@gmail.com.")).toBeTruthy();
    expect(fn).not.toHaveBeenCalled();
  });

  test("sent: 'Check your email' without saying whether the account exists; Try again returns", async () => {
    mockFetch(202);
    render(<ForgotPasswordForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "hira.khan@gmail.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeTruthy();
    expect(screen.getByText(/If an account uses hira.khan@gmail.com, a reset link is on its way./)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to log in" }).getAttribute("href")).toBe("/login");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByRole("heading", { name: "Reset your password" })).toBeTruthy();
  });

  test("rate limit → error notice, stays on the form", async () => {
    mockFetch(429, { error: { code: "RULE", message: "Too many reset emails right now. Please try again in a few minutes." } });
    render(<ForgotPasswordForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@b.co" } });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Too many reset emails");
  });
});

describe("ResetPasswordForm (S24)", () => {
  const fill = (a: string, b: string) => {
    fireEvent.change(screen.getByLabelText("New password"), { target: { value: a } });
    fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: b } });
    fireEvent.click(screen.getByRole("button", { name: "Save new password" }));
  };

  test("expired link: error notice with a link to request a new one, no form", () => {
    render(<ResetPasswordForm expired />);
    expect(screen.getByRole("alert").textContent).toContain("This link has expired. Request a new one.");
    expect(screen.getByRole("link", { name: "Request a new link" }).getAttribute("href")).toBe("/forgot-password");
    expect(screen.queryByLabelText("New password")).toBeNull();
  });

  test("validation: too short and mismatch", async () => {
    const fn = mockFetch(204);
    render(<ResetPasswordForm />);
    fill("short", "short");
    const input = screen.getByLabelText("New password");
    await screen.findByText("Use at least 8 characters.", { selector: ".kc-error-text span" });
    expect(input.getAttribute("aria-invalid")).toBe("true");
    fill("longenough1", "different1");
    expect(await screen.findByText("Passwords don't match.")).toBeTruthy();
    expect(fn).not.toHaveBeenCalled();
  });

  test("success: notice and a Log in button", async () => {
    mockFetch(204);
    render(<ResetPasswordForm />);
    fill("longenough1", "longenough1");
    expect((await screen.findByRole("status")).textContent).toContain("Password changed. Log in with your new password.");
    expect(screen.getByRole("link", { name: "Log in" }).getAttribute("href")).toBe("/login");
  });

  test("session gone (401) → expired state", async () => {
    mockFetch(401, { error: { code: "UNAUTHENTICATED", message: "This link has expired. Request a new one." } });
    render(<ResetPasswordForm />);
    fill("longenough1", "longenough1");
    expect((await screen.findByRole("alert")).textContent).toContain("This link has expired.");
  });
});
