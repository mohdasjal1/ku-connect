import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { ApiResult } from "@/lib/api-client";
import { SignupWizard, type SubmitSignup } from "./SignupWizard";

afterEach(() => vi.unstubAllGlobals());

const structure = {
  faculties: [
    {
      id: "0b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b81",
      name: "Faculty of Science",
      departments: [
        { id: "0b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b82", name: "Computer Science (UBIT)", shortName: "UBIT", programs: [{ id: "0b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b83", name: "BS Computer Science", code: "BSCS" }] },
      ],
    },
  ],
  intakeYears: [2027, 2026],
};

function mockStructure(...replies: { status: number; body?: unknown }[]) {
  const fn = vi.fn(async () => {
    const r = replies.shift() ?? { status: 200, body: structure };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

const PDF = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0, 0, 0, 0])], "voucher.pdf", { type: "application/pdf" });

async function step1(name = "Ayesha Siddiqui", email = "ayesha@example.com", password = "longenough") {
  await screen.findByLabelText("Full name");
  fireEvent.change(screen.getByLabelText("Full name"), { target: { value: name } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
}

async function step2() {
  await screen.findByLabelText("Faculty");
  fireEvent.change(screen.getByLabelText("Faculty"), { target: { value: "0b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b81" } });
  fireEvent.change(screen.getByLabelText("Department"), { target: { value: "0b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b82" } });
  fireEvent.change(screen.getByLabelText("Program"), { target: { value: "0b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b83" } });
  fireEvent.change(screen.getByLabelText("Intake year"), { target: { value: "2027" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
}

async function chooseFile(file: File) {
  const input = await screen.findByLabelText(/choose a file/i);
  await act(async () => {
    fireEvent.change(input, { target: { files: [file] } });
  });
}

const okSubmit: SubmitSignup = () => ({
  promise: Promise.resolve({ ok: true as const, status: 201, data: { user: { name: "Ayesha Siddiqui" } } }),
  cancel: () => {},
});

describe("SignupWizard (S03)", () => {
  test("step 1 validates on Continue and uses the screen's help text", async () => {
    mockStructure();
    render(<SignupWizard submit={okSubmit} />);
    expect(await screen.findByText("Shown to other students with your department and batch. Nothing else.")).toBeTruthy();
    expect(screen.getByText("We never show your email to other students.")).toBeTruthy();
    await step1("", "bad", "short");
    expect(await screen.findByText("Enter your full name.")).toBeTruthy();
    expect(screen.getByText("Enter a full email address, like name@gmail.com.")).toBeTruthy();
    expect(screen.getByText("Use at least 8 characters.")).toBeTruthy();
    expect(screen.getByText("Step 1 of 3")).toBeTruthy();
  });

  test("step 2 cascades faculty → department → program and shows the batch preview", async () => {
    mockStructure();
    render(<SignupWizard submit={okSubmit} />);
    await step1();
    expect(await screen.findByText("Step 2 of 3")).toBeTruthy();
    expect(screen.getByLabelText("Department")).toHaveProperty("disabled", true);
    fireEvent.change(screen.getByLabelText("Faculty"), { target: { value: "0b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b81" } });
    fireEvent.change(screen.getByLabelText("Department"), { target: { value: "0b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b82" } });
    fireEvent.change(screen.getByLabelText("Program"), { target: { value: "0b6f5c1e-8a3d-4f7e-9c2b-1d4e5f6a7b83" } });
    fireEvent.change(screen.getByLabelText("Intake year"), { target: { value: "2027" } });
    expect(screen.getByText("UBIT · BSCS 2027")).toBeTruthy();
  });

  test("step 2 requires every choice; Back keeps step 1 data", async () => {
    mockStructure();
    render(<SignupWizard submit={okSubmit} />);
    await step1();
    await screen.findByText("Step 2 of 3");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText("Choose your faculty.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect((await screen.findByLabelText("Full name")) as HTMLInputElement).toHaveProperty("value", "Ayesha Siddiqui");
  });

  test("structure failure on step 2 shows an error with Try again", async () => {
    mockStructure({ status: 500 }, { status: 200, body: structure });
    render(<SignupWizard submit={okSubmit} />);
    await step1();
    expect((await screen.findByRole("alert")).textContent).toContain("The program list didn't load.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByLabelText("Faculty")).toBeTruthy();
  });

  test("step 3: a file over 5 MB shows 'File too big' and blocks Create account", async () => {
    mockStructure();
    const submit = vi.fn(okSubmit);
    render(<SignupWizard submit={submit} />);
    await step1();
    await step2();
    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "IMG_voucher.heic");
    await chooseFile(big);
    expect((await screen.findByRole("alert")).textContent).toContain("This file is over 5 MB.");
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(submit).not.toHaveBeenCalled();
  });

  test("step 3: wrong type is rejected by content", async () => {
    mockStructure();
    render(<SignupWizard submit={okSubmit} />);
    await step1();
    await step2();
    await chooseFile(new File([new Uint8Array([0x4d, 0x5a, 0, 0, 0, 0, 0, 0])], "voucher.pdf"));
    expect((await screen.findByRole("alert")).textContent).toContain("Use a JPG, PNG or PDF.");
  });

  test("create account: sends one multipart request, shows progress, then the success screen", async () => {
    mockStructure();
    let progress!: (p: number) => void;
    let finish!: (r: ApiResult<{ user: { name: string } }>) => void;
    let sent: FormData | undefined;
    const submit: SubmitSignup = (form, onProgress) => {
      sent = form;
      progress = onProgress;
      return { promise: new Promise((r) => (finish = r)), cancel: vi.fn() };
    };
    render(<SignupWizard submit={submit} />);
    await step1();
    await step2();
    await chooseFile(PDF);
    expect(screen.getByText("voucher.pdf")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    act(() => progress(62));
    expect(await screen.findByText(/uploading 62%/)).toBeTruthy();
    expect(sent?.get("email")).toBe("ayesha@example.com");
    expect(sent?.get("intakeYear")).toBe("2027");
    expect((sent?.get("voucher") as File).name).toBe("voucher.pdf");
    await act(async () => finish({ ok: true, status: 201, data: { user: { name: "Ayesha Siddiqui" } } }));
    expect(await screen.findByRole("heading", { level: 1, name: "You're in, Ayesha." })).toBeTruthy();
    expect(screen.getByText("UBIT · BSCS")).toBeTruthy();
    expect(screen.getByText("2027").className).toContain("kc-stamp");
    expect(screen.getByRole("link", { name: "Go to my batch" }).getAttribute("href")).toBe("/batch");
  });

  test("email already used → back to step 1 with the screen's message (AC2)", async () => {
    mockStructure();
    const submit: SubmitSignup = () => ({
      promise: Promise.resolve({
        ok: false,
        status: 409,
        error: { code: "EMAIL_TAKEN", message: "x", fields: { email: "An account already uses this email. Log in instead?" } },
      }),
      cancel: vi.fn(),
    });
    render(<SignupWizard submit={submit} />);
    await step1();
    await step2();
    await chooseFile(PDF);
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("Step 1 of 3")).toBeTruthy();
    expect(screen.getByText(/An account already uses this email./)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Log in instead?" }).getAttribute("href")).toBe("/login");
  });

  test("server or network failure keeps everything and offers to try again", async () => {
    mockStructure();
    const submit = vi.fn<SubmitSignup>(() => ({
      promise: Promise.resolve({ ok: false, status: 0, error: { code: "NETWORK", message: "We couldn't reach KU Connect." } }),
      cancel: vi.fn(),
    }));
    render(<SignupWizard submit={submit} />);
    await step1();
    await step2();
    await chooseFile(PDF);
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect((await screen.findByRole("alert")).textContent).toContain("We couldn't reach KU Connect.");
    expect(screen.getByText("voucher.pdf")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(2));
  });

  test("Cancel during upload stops the request and returns to the voucher step", async () => {
    mockStructure();
    const cancel = vi.fn();
    const submit: SubmitSignup = () => ({ promise: new Promise(() => {}), cancel });
    render(<SignupWizard submit={submit} />);
    await step1();
    await step2();
    await chooseFile(PDF);
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    fireEvent.click(await screen.findByRole("button", { name: "Cancel upload" }));
    expect(cancel).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Create account" })).toHaveProperty("disabled", false);
  });
});
