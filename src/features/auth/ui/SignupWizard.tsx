"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent, type ReactNode } from "react";
import { BatchStamp } from "@/components/ui/BatchStamp";
import { Button, ButtonLink } from "@/components/ui/Button";
import { SelectField, TextField } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { Stepper } from "@/components/ui/Stepper";
import { api } from "@/lib/api-client";
import { fieldErrors, signupSchema } from "../schemas";
import { checkVoucher, MAX_VOUCHER_BYTES } from "../voucher";
import { xhrSubmitSignup, type SubmitSignup } from "./signup-upload";

export type { SubmitSignup } from "./signup-upload";

// S03 Sign up in 3 steps (FR-002…FR-004, AC1, AC2, Q-20). Each Continue validates its own step in the
// browser for quick feedback; "Create account" sends everything in ONE request and the server decides.
// States: 1 · Account · 1 · Email taken · 2 · Program · 3 · Voucher · 3 · Uploading · 3 · File too big · Success.

type Program = { id: string; name: string; code: string };
type Department = { id: string; name: string; shortName: string; programs: Program[] };
type Faculty = { id: string; name: string; departments: Department[] };
type Structure = { faculties: Faculty[]; intakeYears: number[] };

const STEPS = ["Your account", "Your program", "Fee voucher"];
const STEP_OF: Record<string, number> = { name: 0, email: 0, password: 0, facultyId: 1, departmentId: 1, programId: 1, intakeYear: 1, voucher: 2 };
const accountSchema = signupSchema.pick({ name: true, email: true, password: true });
const programSchema = signupSchema.pick({ facultyId: true, departmentId: true, programId: true, intakeYear: true });

const formatSize = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

async function readHead(file: File): Promise<Uint8Array> {
  const part = file.slice(0, 16);
  if (typeof part.arrayBuffer === "function") return new Uint8Array(await part.arrayBuffer());
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(part);
  });
}

export function SignupWizard({ submit = xhrSubmitSignup }: { submit?: SubmitSignup }) {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({ name: "", email: "", password: "", facultyId: "", departmentId: "", programId: "", intakeYear: "" });
  const [errors, setErrors] = useState<Record<string, ReactNode>>({});
  const [structure, setStructure] = useState<{ state: "loading" | "error" } | { state: "ready"; data: Structure }>({ state: "loading" });
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [upload, setUpload] = useState<{ percent: number; cancel: () => void } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState<{ firstName: string } | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const firstRender = useRef(true);
  const attemptRef = useRef(0);

  const loadStructure = useCallback(async () => {
    const r = await api<Structure>("/api/structure");
    setStructure(r.ok ? { state: "ready", data: r.data } : { state: "error" });
  }, []);

  useEffect(() => {
    // Fetch the program list as soon as the page opens, so step 2 is ready when the student gets there.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadStructure();
  }, [loadStructure]);

  useEffect(() => {
    // Move focus to the new step's heading so keyboard and screen-reader users know where they are.
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step, done]);

  const set = (key: keyof typeof values) => (value: string) =>
    setValues((v) => {
      const next = { ...v, [key]: value };
      if (key === "facultyId") Object.assign(next, { departmentId: "", programId: "" });
      if (key === "departmentId") Object.assign(next, { programId: "" });
      return next;
    });

  const data = structure.state === "ready" ? structure.data : null;
  const faculty = data?.faculties.find((f) => f.id === values.facultyId);
  const department = faculty?.departments.find((d) => d.id === values.departmentId);
  const program = department?.programs.find((p) => p.id === values.programId);

  function continueFromAccount(e: FormEvent) {
    e.preventDefault();
    const r = accountSchema.safeParse(values);
    if (!r.success) return setErrors(fieldErrors(r.error));
    setErrors({});
    setStep(1);
  }

  function continueFromProgram(e: FormEvent) {
    e.preventDefault();
    const r = programSchema.safeParse(values);
    if (!r.success) return setErrors(fieldErrors(r.error));
    setErrors({});
    setStep(2);
  }

  async function pickFile(f: File | undefined) {
    setProblem(null);
    if (!f) return;
    setFile(f);
    const check = checkVoucher(await readHead(f), f.size);
    if (check.ok) setFileError(null);
    else
      setFileError(
        check.code === "VOUCHER_SIZE"
          ? "This file is over 5 MB. Use a JPG, PNG or PDF under 5 MB."
          : "That file type isn't supported. Use a JPG, PNG or PDF.",
      );
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragOver(false);
    void pickFile(e.dataTransfer.files[0]);
  }

  async function createAccount(e: FormEvent) {
    e.preventDefault();
    setProblem(null);
    if (!file) return setFileError("Upload a JPG, PNG or PDF of your fee voucher.");
    if (fileError) return;

    const form = new FormData();
    for (const [k, v] of Object.entries(values)) form.set(k, v);
    form.set("voucher", file, file.name);

    const attempt = ++attemptRef.current;
    const { promise, cancel } = submit(form, (percent) => setUpload((u) => (u ? { ...u, percent } : u)));
    setUpload({
      percent: 0,
      cancel: () => {
        attemptRef.current++; // any late reply from this upload is ignored
        cancel();
        setUpload(null);
      },
    });
    const r = await promise;
    if (attempt !== attemptRef.current) return;
    setUpload(null);

    if (r.ok) {
      setDone({ firstName: (r.data.user.name || values.name).trim().split(/\s+/)[0] });
      return;
    }
    if (r.error.code === "ABORTED") return;
    if (r.error.code === "EMAIL_TAKEN") {
      setErrors({
        email: (
          <>
            An account already uses this email.{" "}
            <Link href="/login" className="kc-link-danger">
              Log in instead?
            </Link>
          </>
        ),
      });
      return setStep(0);
    }
    if (r.error.code === "VOUCHER_TYPE" || r.error.code === "VOUCHER_SIZE") return setFileError(r.error.message);
    if (r.error.fields && Object.keys(r.error.fields).length) {
      setErrors(r.error.fields);
      return setStep(Math.min(...Object.keys(r.error.fields).map((k) => STEP_OF[k] ?? 2)));
    }
    setProblem(r.error.message);
  }

  if (done) {
    return (
      <div className="kc-success">
        <div className="kc-success-icon">
          <Icon name="check" size={36} strokeWidth={2.5} />
        </div>
        <h1 ref={headingRef} tabIndex={-1}>
          You&apos;re in, {done.firstName}.
        </h1>
        <p className="kc-lede" style={{ margin: "0 auto var(--space-5)", maxWidth: "30em", fontSize: 17, lineHeight: "26px" }}>
          Welcome to your batch. Say salaam on the wall, or find someone from your area.
        </p>
        <div className="kc-card kc-success-card">
          <BatchStamp>{values.intakeYear}</BatchStamp>
          <div>
            <div className="kc-display" style={{ fontWeight: 800, fontSize: 20 }}>
              {department?.shortName} · {program?.code}
            </div>
            <div className="kc-meta">Your batch</div>
          </div>
        </div>
        <div style={{ marginTop: 28, display: "flex", gap: "var(--space-3)", justifyContent: "center", flexWrap: "wrap" }}>
          <ButtonLink href="/batch" variant="primary">
            Go to my batch
          </ButtonLink>
          <ButtonLink href="/trip">Plan my trip to KU</ButtonLink>
        </div>
      </div>
    );
  }

  const stepHead = (n: number, title: string, lede?: string) => (
    <>
      <div className="kc-step-label">Step {n} of 3</div>
      <h2 ref={headingRef} tabIndex={-1} className="kc-h2" style={{ margin: "var(--space-1) 0 " + (lede ? "var(--space-1)" : "var(--space-5)") }}>
        {title}
      </h2>
      {lede && <p className="kc-lede">{lede}</p>}
    </>
  );

  return (
    <div className="kc-signup">
      <aside className="kc-signup-rail">
        <h1 className="kc-h1" style={{ marginBottom: 6 }}>
          Join your batch
        </h1>
        <p className="kc-lede" style={{ marginBottom: "var(--space-5)" }}>
          Three short steps. You land in your batch straight away.
        </p>
        <Stepper steps={STEPS} current={step} />
      </aside>

      <section className="kc-signup-body">
        {step === 0 && (
          <form className="kc-auth-card" onSubmit={continueFromAccount} noValidate>
            {stepHead(1, "Your account")}
            <div className="kc-form">
              <TextField
                label="Full name"
                name="name"
                autoComplete="name"
                value={values.name}
                onChange={(e) => set("name")(e.target.value)}
                help="Shown to other students with your department and batch. Nothing else."
                error={errors.name}
              />
              <TextField
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={values.email}
                onChange={(e) => set("email")(e.target.value)}
                help="We never show your email to other students."
                error={errors.email}
              />
              <TextField
                label="Password"
                name="password"
                type="password"
                autoComplete="new-password"
                value={values.password}
                onChange={(e) => set("password")(e.target.value)}
                help="At least 8 characters."
                error={errors.password}
              />
            </div>
            <div className="kc-actions">
              <span />
              <Button type="submit" variant="primary">
                Continue
              </Button>
            </div>
          </form>
        )}

        {step === 1 && (
          <form className="kc-auth-card" onSubmit={continueFromProgram} noValidate>
            {stepHead(2, "Your program", "This puts you in your batch. You can change it once later.")}
            {structure.state === "loading" && (
              <div role="status" aria-label="Loading programs" className="kc-grid-2">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} style={{ display: "grid", gap: "var(--space-2)" }} aria-hidden="true">
                    <span className="kc-skel" style={{ width: "40%" }} />
                    <span className="kc-skel" style={{ height: 44 }} />
                  </div>
                ))}
              </div>
            )}
            {structure.state === "error" && (
              <Notice tone="error" title="The program list didn't load.">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setStructure({ state: "loading" });
                    void loadStructure();
                  }}
                >
                  Try again
                </Button>
              </Notice>
            )}
            {data && (
              <>
                <div className="kc-grid-2">
                  <SelectField
                    label="Faculty"
                    name="facultyId"
                    placeholder="Choose faculty"
                    value={values.facultyId}
                    onChange={(e) => set("facultyId")(e.target.value)}
                    options={data.faculties.map((f) => ({ value: f.id, label: f.name }))}
                    error={errors.facultyId}
                  />
                  <SelectField
                    label="Department"
                    name="departmentId"
                    placeholder={faculty ? "Choose department" : "Choose a faculty first"}
                    value={values.departmentId}
                    onChange={(e) => set("departmentId")(e.target.value)}
                    options={(faculty?.departments ?? []).map((d) => ({ value: d.id, label: d.name }))}
                    disabled={!faculty}
                    error={errors.departmentId}
                  />
                  <SelectField
                    label="Program"
                    name="programId"
                    placeholder={department ? "Choose program" : "Choose a department first"}
                    value={values.programId}
                    onChange={(e) => set("programId")(e.target.value)}
                    options={(department?.programs ?? []).map((p) => ({ value: p.id, label: p.name }))}
                    disabled={!department}
                    error={errors.programId}
                  />
                  <SelectField
                    label="Intake year"
                    name="intakeYear"
                    placeholder="Choose year"
                    value={values.intakeYear}
                    onChange={(e) => set("intakeYear")(e.target.value)}
                    options={data.intakeYears.map((y) => ({ value: String(y), label: String(y) }))}
                    error={errors.intakeYear}
                  />
                </div>
                {department && program && values.intakeYear && (
                  <div className="kc-batch-note" role="status">
                    <BatchStamp>{values.intakeYear}</BatchStamp>
                    <div>
                      <b>
                        {department.shortName} · {program.code} {values.intakeYear}
                      </b>
                      <div className="kc-meta">This is the batch you will join.</div>
                    </div>
                  </div>
                )}
              </>
            )}
            <div className="kc-actions">
              <Button onClick={() => setStep(0)}>Back</Button>
              <Button type="submit" variant="primary" disabled={!data}>
                Continue
              </Button>
            </div>
          </form>
        )}

        {step === 2 && (
          <form className="kc-auth-card" onSubmit={createAccount} noValidate>
            {stepHead(3, "Your fee voucher", "Upload a photo of your paid KU admission fee voucher. Only the KU Connect admin can see it.")}

            {problem && (
              <div style={{ marginBottom: "var(--space-4)" }}>
                <Notice tone="error" title={problem} />
              </div>
            )}

            {upload && file ? (
              <div className="kc-file" aria-live="polite">
                <Icon name="file" size={24} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b style={{ overflowWrap: "anywhere" }}>{file.name}</b>
                  <div className="kc-meta">
                    {formatSize(file.size)} · uploading {upload.percent}%
                  </div>
                  <div
                    className="kc-track"
                    role="progressbar"
                    aria-label="Voucher upload"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={upload.percent}
                  >
                    <i style={{ width: `${upload.percent}%` }} />
                  </div>
                </div>
                <Button variant="ghost" size="sm" aria-label="Cancel upload" onClick={() => upload.cancel()} className="kc-link-danger">
                  Cancel
                </Button>
              </div>
            ) : (
              <label
                className={`kc-drop${dragOver ? " is-over" : ""}${fileError ? " is-error" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  name="voucher"
                  className="kc-sr-only"
                  accept="image/jpeg,image/png,application/pdf"
                  aria-describedby="voucher-help"
                  aria-invalid={fileError ? true : undefined}
                  onChange={(e) => void pickFile(e.target.files?.[0])}
                />
                {file ? (
                  <span style={{ display: "grid", justifyItems: "center", gap: "var(--space-3)" }}>
                    <span className={fileError ? "kc-file is-error" : "kc-file"} style={{ width: "100%" }}>
                      <Icon name="file" size={24} />
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <b style={{ display: "block", overflowWrap: "anywhere" }}>{file.name}</b>
                        <span className="kc-meta">{formatSize(file.size)}</span>
                      </span>
                    </span>
                    {fileError && (
                      <span className="kc-error-text" role="alert" style={{ justifyContent: "center" }}>
                        <span>{fileError}</span>
                      </span>
                    )}
                    <span className="kc-btn" aria-hidden="true">
                      Choose another file
                    </span>
                  </span>
                ) : (
                  <span className="kc-drop-prompt" style={{ display: "block", color: "var(--green)" }}>
                    <Icon name="upload" size={32} />
                    <span style={{ display: "block", fontWeight: 600, marginTop: "var(--space-2)", color: "var(--ink)" }}>
                      Drag your voucher here, or <span className="kc-link" style={{ textDecoration: "underline" }}>choose a file</span>
                    </span>
                  </span>
                )}
                <span id="voucher-help" className={file ? "kc-sr-only" : "kc-help"} style={{ display: file ? undefined : "block", marginTop: "var(--space-2)" }}>
                  JPG, PNG or PDF, up to {MAX_VOUCHER_BYTES / (1024 * 1024)} MB. A clear phone photo is fine.
                </span>
                {fileError && !file && (
                  <span className="kc-error-text" role="alert" style={{ justifyContent: "center", marginTop: "var(--space-2)" }}>
                    <span>{fileError}</span>
                  </span>
                )}
              </label>
            )}

            <p className="kc-meta" style={{ margin: "var(--space-4) 0 0" }}>
              The voucher isn&apos;t checked yet. It&apos;s kept for verification later. Uploading someone else&apos;s voucher breaks the community rules.
            </p>
            <div className="kc-actions">
              <Button onClick={() => setStep(1)} disabled={!!upload}>
                Back
              </Button>
              <Button type="submit" variant="primary" loading={!!upload} loadingLabel="Creating account…">
                Create account
              </Button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
