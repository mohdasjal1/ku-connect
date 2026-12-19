"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LogOutButton } from "@/components/shell/LogOutButton";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { SelectField, TextField } from "@/components/ui/Field";
import { initials } from "@/components/ui/Identity";
import { Notice } from "@/components/ui/Notice";
import { Toast } from "@/components/ui/Toast";
import { plainDepartment, shortDate } from "@/features/admin/ui/format";
import { hardNavigate } from "@/features/auth/ui/navigate";
import { useSession } from "@/features/shell/session";
import { api } from "@/lib/api-client";
import type { SelfProfile, Structure } from "../types";
import { BlockedSection, SavedHomeSection } from "./ProfileLists";

// S17 Profile and settings (FR-034): name, one program change (BR-002), points, saved home,
// blocked people, log out, delete account (BR-023). The API enforces every rule; checks here are help.

const LOCKED = "You've used your one change. Contact the admin if something is wrong.";

export function Profile() {
  const { updateMe } = useSession();
  const [state, setState] = useState<{ status: "loading" } | { status: "error" } | { status: "ready"; me: SelfProfile }>({ status: "loading" });
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  const load = useCallback(async () => {
    setState({ status: "loading" });
    const r = await api<SelfProfile>("/api/me");
    setState(r.ok ? { status: "ready", me: r.data } : { status: "error" });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount
    void load();
  }, [load]);

  const changed = useCallback(
    (me: SelfProfile, message?: string) => {
      setState({ status: "ready", me });
      updateMe(me);
      if (message) setToast(message);
    },
    [updateMe],
  );

  if (state.status === "error") {
    return (
      <div className="kc-page kc-profile">
        <h1 className="kc-sr-only">Profile and settings</h1>
        <Notice tone="error" title="Your profile didn't load.">
          <button type="button" className="kc-link kc-link-button" onClick={() => void load()}>
            Try again
          </button>
        </Notice>
      </div>
    );
  }
  if (state.status === "loading") {
    return (
      <div className="kc-page kc-profile" aria-busy="true">
        <h1 className="kc-sr-only">Profile and settings</h1>
        <div className="kc-card kc-prof-head" aria-hidden="true">
          <span className="kc-prof-avatar" />
          <div className="kc-prof-row-text">
            <span className="kc-skel kc-prof-skel-short" />
            <span className="kc-skel kc-prof-skel-long" />
          </div>
        </div>
      </div>
    );
  }

  const me = state.me;
  return (
    <div className="kc-page kc-profile">
      <header className="kc-card kc-prof-head">
        <span className="kc-prof-avatar" aria-hidden="true">
          {initials(me.name)}
        </span>
        <div className="kc-prof-who">
          <h1 className="kc-prof-name">{me.name}</h1>
          <p className="kc-prof-meta">{[me.departmentName && plainDepartment(me.departmentName), me.batch?.label, `joined ${shortDate(me.createdAt)}`].filter(Boolean).join(" · ")}</p>
        </div>
        <p className="kc-prof-points">
          <b>{me.points}</b>
          <span>points</span>
        </p>
      </header>

      <AccountSection me={me} onSaved={(m) => changed(m, "Name saved")} onToast={setToast} />
      <ProgramSection me={me} onChanged={changed} />
      <SavedHomeSection onToast={setToast} />
      <BlockedSection onToast={setToast} />

      <section className="kc-card kc-prof-foot" aria-label="Session and account">
        <LogOutButton />
        <DeleteAccount />
      </section>

      <Toast message={toast} onDone={clearToast} />
    </div>
  );
}

function AccountSection({ me, onSaved, onToast }: { me: SelfProfile; onSaved: (me: SelfProfile) => void; onToast: (m: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(me.name);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const wasEditing = useRef(false);

  useEffect(() => {
    // Focus returns to "Edit" when the edit card closes.
    if (wasEditing.current && !editing) document.getElementById("kc-prof-edit-name")?.focus();
    wasEditing.current = editing;
  }, [editing]);

  const save = async () => {
    setBusy(true);
    setError(null);
    const r = await api<SelfProfile>("/api/me", { method: "PATCH", json: { name } });
    setBusy(false);
    if (!r.ok) return setError(r.error.fields?.name ?? r.error.message);
    setEditing(false);
    onSaved(r.data);
  };

  const resetPassword = async () => {
    setResetBusy(true);
    setResetError(null);
    const r = await api("/api/auth/forgot-password", { method: "POST", json: { email: me.email } });
    setResetBusy(false);
    if (!r.ok) return setResetError(r.error.message);
    onToast(`Reset link sent to ${me.email}`);
  };

  if (editing) {
    return (
      <form
        className="kc-card kc-prof-section kc-prof-editing"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} error={error} maxLength={80} autoComplete="name" autoFocus required />
        <div className="kc-form-actions">
          <Button
            onClick={() => {
              setEditing(false);
              setError(null);
            }}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={busy} loadingLabel="Saving…">
            Save name
          </Button>
        </div>
      </form>
    );
  }

  return (
    <section className="kc-card kc-prof-section" aria-labelledby="kc-prof-account">
      <h2 id="kc-prof-account" className="kc-h2">
        Account
      </h2>
      <div className="kc-prof-row">
        <div className="kc-prof-row-text">
          <span className="kc-prof-label">Name</span>
          <span className="kc-prof-value">{me.name}</span>
        </div>
        <div className="kc-prof-actions">
          <Button
            id="kc-prof-edit-name"
            aria-label="Edit name"
            onClick={() => {
              setName(me.name);
              setEditing(true);
            }}
          >
            Edit
          </Button>
        </div>
      </div>
      <div className="kc-prof-row">
        <div className="kc-prof-row-text">
          <span className="kc-prof-label">Email (only you see this)</span>
          <span className="kc-prof-value kc-prof-email">{me.email}</span>
        </div>
      </div>
      <div className="kc-prof-row">
        <div className="kc-prof-row-text">
          <span className="kc-prof-label">Password</span>
          <span className="kc-prof-value">Change it with a link sent to your email.</span>
        </div>
        <div className="kc-prof-actions">
          <Button aria-label="Change password" loading={resetBusy} loadingLabel="Sending…" onClick={() => void resetPassword()}>
            Change
          </Button>
        </div>
      </div>
      {resetError && <Notice tone="error" title={resetError} />}
    </section>
  );
}

type Choice = { departmentId: string; programId: string; intakeYear: string };
const EMPTY: Choice = { departmentId: "", programId: "", intakeYear: "" };

function ProgramSection({ me, onChanged }: { me: SelfProfile; onChanged: (me: SelfProfile, message?: string) => void }) {
  const [picking, setPicking] = useState(false);
  const [structure, setStructure] = useState<Structure | null | "error">(null);
  const [choice, setChoice] = useState<Choice>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Choice, string>>>({});
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const loadStructure = useCallback(async () => {
    setStructure(null);
    const r = await api<Structure>("/api/structure");
    setStructure(r.ok ? r.data : "error");
  }, []);

  const departments = structure && structure !== "error" ? structure.faculties.flatMap((f) => f.departments).sort((a, b) => a.name.localeCompare(b.name)) : [];
  const department = departments.find((d) => d.id === choice.departmentId);
  const program = department?.programs.find((p) => p.id === choice.programId);

  const open = () => {
    setPicking(true);
    setChoice(EMPTY);
    setErrors({});
    if (!structure || structure === "error") void loadStructure();
  };

  const proceed = () => {
    const next: typeof errors = {};
    if (!choice.departmentId) next.departmentId = "Choose your department.";
    if (!choice.programId) next.programId = "Choose your program.";
    if (!choice.intakeYear) next.intakeYear = "Choose your intake year.";
    if (!next.programId && choice.programId === me.program?.id && Number(choice.intakeYear) === me.intakeYear) next.programId = "That's already your program.";
    setErrors(next);
    if (Object.keys(next).length === 0) {
      setDialogError(null);
      setConfirming(true);
    }
  };

  const submit = async () => {
    setBusy(true);
    setDialogError(null);
    const r = await api<SelfProfile>("/api/me/program-change", {
      method: "POST",
      json: { departmentId: choice.departmentId, programId: choice.programId, intakeYear: Number(choice.intakeYear) },
    });
    setBusy(false);
    if (r.ok) {
      setConfirming(false);
      setPicking(false);
      return onChanged(r.data, "Program changed");
    }
    if (r.error.code === "PROGRAM_LOCKED") {
      setConfirming(false);
      setPicking(false);
      return onChanged({ ...me, batchChanged: true });
    }
    setDialogError(r.error.message);
  };

  const target = department && program ? `${plainDepartment(department.name)} · ${program.code} ${choice.intakeYear}` : "";

  return (
    <section className={picking ? "kc-card kc-prof-section kc-prof-editing" : "kc-card kc-prof-section"} aria-labelledby="kc-prof-program">
      <h2 id="kc-prof-program" className="kc-h2">
        Your program
      </h2>
      <p className="kc-prof-lead">{me.batchChanged ? LOCKED : "You can change your department, program or intake one time. Your old posts stay on their walls."}</p>

      {picking ? (
        <form
          className="kc-prof-picker"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            proceed();
          }}
        >
          {structure === "error" ? (
            <Notice tone="error" title="The program list didn't load.">
              <button type="button" className="kc-link kc-link-button" onClick={() => void loadStructure()}>
                Try again
              </button>
            </Notice>
          ) : !structure ? (
            <p className="kc-meta" role="status">
              Loading programs…
            </p>
          ) : (
            <>
              <SelectField
                label="Department"
                value={choice.departmentId}
                placeholder="Choose a department"
                options={departments.map((d) => ({ value: d.id, label: d.name }))}
                error={errors.departmentId}
                onChange={(e) => setChoice({ ...choice, departmentId: e.target.value, programId: "" })}
              />
              <SelectField
                label="Program"
                value={choice.programId}
                placeholder={department ? "Choose a program" : "Choose a department first"}
                options={(department?.programs ?? []).map((p) => ({ value: p.id, label: p.name }))}
                error={errors.programId}
                onChange={(e) => setChoice({ ...choice, programId: e.target.value })}
              />
              <SelectField
                label="Intake year"
                value={choice.intakeYear}
                placeholder="Choose a year"
                options={structure.intakeYears.map((y) => ({ value: String(y), label: String(y) }))}
                error={errors.intakeYear}
                onChange={(e) => setChoice({ ...choice, intakeYear: e.target.value })}
              />
            </>
          )}
          <div className="kc-form-actions">
            <Button onClick={() => setPicking(false)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={!structure || structure === "error"}>
              Continue
            </Button>
          </div>
        </form>
      ) : (
        <>
          <div className="kc-prof-row">
            <div className="kc-prof-row-text">
              <span className="kc-prof-label">Department</span>
              <span className="kc-prof-value">{me.departmentName ?? "—"}</span>
            </div>
          </div>
          <div className="kc-prof-row">
            <div className="kc-prof-row-text">
              <span className="kc-prof-label">Program and intake</span>
              <span className="kc-prof-value">{me.program ? `${me.program.name} · ${me.intakeYear}` : "—"}</span>
            </div>
            <div className="kc-prof-actions">
              {me.batchChanged ? <span className="kc-prof-locked">Already changed</span> : <Button onClick={open}>Change once</Button>}
            </div>
          </div>
        </>
      )}

      <Dialog
        open={confirming}
        onClose={() => !busy && setConfirming(false)}
        title="Change your program?"
        actions={
          <>
            <Button onClick={() => setConfirming(false)} disabled={busy}>
              Cancel
            </Button>
            <Button variant="primary" loading={busy} loadingLabel="Changing…" onClick={() => void submit()}>
              Change program
            </Button>
          </>
        }
      >
        <p className="kc-prof-dialog-lead">
          You&apos;re moving to <b>{target}</b>. You can only do this once.
        </p>
        <p className="kc-meta">You&apos;ll join the new batch and department walls. Your old posts stay where they are.</p>
        {dialogError && <Notice tone="error" title={dialogError} />}
      </Dialog>
    </section>
  );
}

function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    setBusy(true);
    setError(null);
    const r = await api("/api/me", { method: "DELETE", json: { confirm: true } });
    if (r.ok) return hardNavigate("/login");
    setBusy(false);
    setError(r.error.message);
  };

  return (
    <>
      <Button
        variant="ghost"
        className="kc-btn-text-danger"
        onClick={() => {
          setTyped("");
          setError(null);
          setOpen(true);
        }}
      >
        Delete account
      </Button>
      <Dialog
        open={open}
        onClose={() => !busy && setOpen(false)}
        title="Delete your account?"
        actions={
          <>
            <Button onClick={() => setOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button className="kc-btn-solid-danger" disabled={typed !== "DELETE"} loading={busy} loadingLabel="Deleting…" onClick={() => void remove()}>
              Delete account
            </Button>
          </>
        }
      >
        <p className="kc-prof-dialog-lead">You&apos;ll be logged out and can&apos;t log back in. Your saved home is deleted and your chats are closed.</p>
        <p className="kc-meta">Your posts and replies stay on the walls, shown as &quot;Removed user&quot;.</p>
        <TextField label="Type DELETE to confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} />
        {error && <Notice tone="error" title={error} />}
      </Dialog>
    </>
  );
}
