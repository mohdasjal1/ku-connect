"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { StateBlock } from "@/components/shell/StateBlock";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { plainDepartment } from "@/features/people/ui/BatchHeader";
import { useSession } from "@/features/shell/session";
import { api } from "@/lib/api-client";
import { POST_BODY_MAX, TITLE_MAX } from "../schemas";
import type { PostWithReplies, WallScope } from "../types";
import { addTag, TagInput } from "./TagInput";
import { useDepartmentName } from "./useDepartmentName";

// S09 New post (FR-020, AC5) and its edit variant (Q-06e: "Edit post", wall locked, "Save changes").
// Limits from BR-016 / BR-022 (shared with the API's schemas); the server's answer is final.
// After posting, the author lands on the new post (INTERACTION_GUIDELINES: no optimistic post).

type Choice = { scope: WallScope; scopeId: string | null; title: string; line: string };
type Errors = Partial<Record<"wall" | "title" | "body" | "tags" | "form", string>>;
type Draft = { title: string; body: string; tags: string[]; tagDraft: string; isQuestion: boolean };

const EMPTY: Draft = { title: "", body: "", tags: [], tagDraft: "", isQuestion: false };
const n = (v: number) => v.toLocaleString("en-US");

export type PostFormProps = { mode: "new"; initialWall?: WallScope | null } | { mode: "edit"; postId: string };

export function PostForm(props: PostFormProps) {
  const { session } = useSession();
  const me = session.me;

  if (me && me.role !== "STUDENT")
    return (
      <StateBlock
        icon="walls"
        title="Only students post on the walls"
        line="The admin account reads the walls but doesn't post."
        actions={
          <Link href="/walls" className="kc-btn kc-btn-primary">
            Open walls
          </Link>
        }
      />
    );
  return props.mode === "new" ? <NewPost initialWall={props.initialWall ?? null} /> : <EditPost postId={props.postId} />;
}

function NewPost({ initialWall }: { initialWall: WallScope | null }) {
  const { session } = useSession();
  const me = session.me;
  const deptName = useDepartmentName(me?.department?.id) ?? me?.department?.shortName ?? "My department";
  const choices: Choice[] = [];
  if (me?.batch) choices.push({ scope: "batch", scopeId: me.batch.id, title: "My batch", line: `${me.batch.label} only` });
  if (me?.department) choices.push({ scope: "department", scopeId: me.department.id, title: deptName, line: "Your department only" });
  choices.push({ scope: "general", scopeId: null, title: "General", line: "Every KU student" });
  const [scope, setScope] = useState<WallScope>(initialWall ?? "batch");
  const chosen = choices.find((c) => c.scope === scope) ?? choices[0];
  return <PostFields heading="New post" choices={choices} chosen={chosen} onChoose={setScope} initial={EMPTY} waiting={!me} />;
}

function EditPost({ postId }: { postId: string }) {
  type EditState = { status: "loading" } | { status: "removed" } | { status: "not-own" } | { status: "error" } | { status: "ready"; post: PostWithReplies };
  const [state, setState] = useState<EditState>({ status: "loading" });

  useEffect(() => {
    let alive = true;
    void api<PostWithReplies>(`/api/posts/${postId}`).then((r) => {
      if (!alive) return;
      if (r.ok) setState(r.data.isOwn ? { status: "ready", post: r.data } : { status: "not-own" });
      else setState({ status: r.status === 404 ? "removed" : r.status === 403 ? "not-own" : "error" });
    });
    return () => {
      alive = false;
    };
  }, [postId]);

  if (state.status === "loading") return <div className="kc-page" aria-busy="true" aria-label="Loading post" />;
  if (state.status === "removed")
    return <StateBlock icon="walls" title="This post was removed" line="The author deleted it, or the admin removed it." actions={<Link href="/walls" className="kc-btn">Back to the wall</Link>} />;
  if (state.status === "not-own")
    return <StateBlock icon="lock" title="You can only edit your own posts" line="You can reply to this post, or report it if something is wrong." actions={<Link href={`/posts/${postId}`} className="kc-btn kc-btn-primary">Open the post</Link>} />;
  if (state.status === "error")
    return (
      <div className="kc-page">
        <Notice tone="error" title="We couldn't load this post.">
          Check your connection and try again.
        </Notice>
      </div>
    );

  const post = state.post;
  const w = post.wall;
  const choice: Choice =
    w.scope === "batch"
      ? { scope: "batch", scopeId: w.id, title: "My batch", line: `${w.name} only` }
      : w.scope === "department"
        ? { scope: "department", scopeId: w.id, title: plainDepartment(w.name), line: "Your department only" }
        : { scope: "general", scopeId: null, title: "General", line: "Every KU student" };
  const initial: Draft = { title: post.title, body: post.body, tags: post.tags, tagDraft: "", isQuestion: post.isQuestion };
  return <PostFields heading="Edit post" choices={[choice]} chosen={choice} locked initial={initial} postId={post.id} />;
}

function PostFields({
  heading,
  choices,
  chosen,
  onChoose,
  locked = false,
  initial,
  postId,
  waiting = false,
}: {
  heading: string;
  choices: Choice[];
  chosen: Choice;
  onChoose?: (scope: WallScope) => void;
  locked?: boolean;
  initial: Draft;
  /** Set when editing. */
  postId?: string;
  /** The session hasn't said which walls are yours yet: never post to a fallback wall. */
  waiting?: boolean;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const id = useId();
  const titleRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const editing = postId !== undefined;
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || waiting) return;
    const added = draft.tagDraft.trim() ? addTag(draft.tags, draft.tagDraft) : { tags: draft.tags, error: null };
    const title = draft.title.trim();
    const body = draft.body.trim();
    const found: Errors = {};
    if (!title) found.title = "Add a title. Every post needs one.";
    if (!body) found.body = "Add some details.";
    if (added.error) found.tags = added.error;
    setErrors(found);
    if (found.title) return titleRef.current?.focus();
    if (found.body) return bodyRef.current?.focus();
    if (found.tags) return;
    set({ tags: added.tags, tagDraft: "" });

    const patch = editing ? changed(initial, { title, body, tags: added.tags, isQuestion: draft.isQuestion }) : null;
    if (patch && Object.keys(patch).length === 0) return router.push(`/posts/${postId}`);
    setBusy(true);
    const r = patch
      ? await api(`/api/posts/${postId}`, { method: "PATCH", json: patch })
      : await api<{ id: string }>("/api/posts", {
          method: "POST",
          json: { scope: chosen.scope, scopeId: chosen.scopeId, title, body, tags: added.tags, isQuestion: draft.isQuestion },
        });
    if (r.ok) return router.push(`/posts/${editing ? postId : (r.data as { id: string }).id}`);
    setBusy(false);
    const f = r.error.fields ?? {};
    const next: Errors = { title: f.title, body: f.body, tags: f.tags, wall: f.scope ?? f.scopeId };
    if (!Object.values(next).some(Boolean)) next.form = r.error.message;
    setErrors(next);
    if (next.title) titleRef.current?.focus();
    else if (next.body) bodyRef.current?.focus();
  };

  const err = (k: keyof Errors) => errors[k];
  return (
    <div className="kc-page kc-post-form-page">
      <button type="button" className="kc-cancel-link" onClick={() => router.back()}>
        <Icon name="x" size={20} />
        Cancel
      </button>
      <h1 className="kc-page-h1">{heading}</h1>
      <form className="kc-card kc-post-form" onSubmit={(e) => void submit(e)} noValidate>
        {err("form") && (
          <Notice tone="error" title="Your post didn't go through.">
            {err("form")}
          </Notice>
        )}
        <fieldset aria-describedby={err("wall") ? `${id}-wall` : undefined}>
          <legend>Post on</legend>
          <div className="kc-wall-choices">
            {choices.map((c) => (
              <label key={c.scope} className="kc-wall-choice">
                <input
                  type="radio"
                  name={`${id}-wall`}
                  value={c.scope}
                  checked={c.scope === chosen.scope}
                  disabled={locked}
                  onChange={() => onChoose?.(c.scope)}
                />
                <span>
                  <b>{c.title}</b>
                  <span>{c.line}</span>
                </span>
              </label>
            ))}
          </div>
          {err("wall") && (
            <p id={`${id}-wall`} className="kc-error-text">
              {err("wall")}
            </p>
          )}
        </fieldset>

        <div className={err("title") ? "kc-field is-error" : "kc-field"}>
          <label htmlFor={`${id}-title`}>Title</label>
          <input
            ref={titleRef}
            id={`${id}-title`}
            className="kc-input"
            value={draft.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="Ask or say something in one line"
            maxLength={TITLE_MAX}
            aria-invalid={err("title") ? true : undefined}
            aria-describedby={`${id}-title-help`}
          />
          <div className="kc-count-line">
            {err("title") && (
              <span id={`${id}-title-help`} className="kc-error-text">
                {err("title")}
              </span>
            )}
            <span className="kc-help" {...(err("title") ? {} : { id: `${id}-title-help` })}>
              {n(draft.title.length)} / {n(TITLE_MAX)}
            </span>
          </div>
        </div>

        <div className={err("body") ? "kc-field is-error" : "kc-field"}>
          <label htmlFor={`${id}-body`}>Details</label>
          <textarea
            ref={bodyRef}
            id={`${id}-body`}
            className="kc-input"
            rows={6}
            value={draft.body}
            onChange={(e) => set({ body: e.target.value })}
            maxLength={POST_BODY_MAX}
            aria-invalid={err("body") ? true : undefined}
            aria-describedby={`${id}-body-help`}
          />
          <div className="kc-count-line">
            {err("body") && (
              <span id={`${id}-body-help`} className="kc-error-text">
                {err("body")}
              </span>
            )}
            <span className="kc-help" {...(err("body") ? {} : { id: `${id}-body-help` })}>
              {n(draft.body.length)} / {n(POST_BODY_MAX)}
            </span>
          </div>
        </div>

        <TagInput
          tags={draft.tags}
          draft={draft.tagDraft}
          error={err("tags") ?? null}
          onChange={(t) => {
            set({ tags: t.tags, tagDraft: t.draft });
            setErrors((e) => ({ ...e, tags: t.error ?? undefined }));
          }}
        />

        <label className="kc-question-toggle">
          <input type="checkbox" role="switch" className="kc-switch" checked={draft.isQuestion} onChange={(e) => set({ isQuestion: e.target.checked })} />
          <span>
            <b>This is a question</b>
            <span>You can accept the best reply. Its author gets 10 points.</span>
          </span>
        </label>

        <div className="kc-form-actions">
          <button type="button" className="kc-btn" onClick={() => router.back()}>
            Cancel
          </button>
          <button type="submit" className="kc-btn kc-btn-primary" disabled={busy || waiting}>
            {busy ? (editing ? "Saving…" : "Posting…") : editing ? "Save changes" : `Post to ${chosen.title}`}
          </button>
        </div>
      </form>
    </div>
  );
}

/** PATCH only what the author changed (API_CONTRACTS §2: all fields optional). */
function changed(before: Draft, after: { title: string; body: string; tags: string[]; isQuestion: boolean }) {
  const out: Partial<typeof after> = {};
  if (after.title !== before.title) out.title = after.title;
  if (after.body !== before.body) out.body = after.body;
  if (after.tags.join("\n") !== before.tags.join("\n")) out.tags = after.tags;
  if (after.isQuestion !== before.isQuestion) out.isQuestion = after.isQuestion;
  return out;
}
