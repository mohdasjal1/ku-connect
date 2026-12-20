"use client";

import { useId, type KeyboardEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { normalizeTag, TAG_MAX_LENGTH, TAGS_MAX } from "../schemas";

// S09 tags: chips + "Add a tag" (BR-022: up to 3). Enter or comma adds; Backspace on an empty box
// removes the last chip. Tags are stored as the server normalises them ("#ID-Card" → "id-card").

/** Adds draft to tags if it is a new, valid tag. Returns the new list, or an error message. */
export function addTag(tags: string[], draft: string): { tags: string[]; error: string | null } {
  const tag = normalizeTag(draft);
  if (!tag || tags.includes(tag)) return { tags, error: null };
  if (tag.length > TAG_MAX_LENGTH) return { tags, error: "Keep each tag to 30 characters or fewer." };
  if (tags.length >= TAGS_MAX) return { tags, error: "Use up to 3 tags." };
  return { tags: [...tags, tag], error: null };
}

export function TagInput({
  tags,
  draft,
  error,
  onChange,
}: {
  tags: string[];
  draft: string;
  error: string | null;
  onChange: (next: { tags: string[]; draft: string; error: string | null }) => void;
}) {
  const id = useId();
  const full = tags.length >= TAGS_MAX;

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const r = addTag(tags, draft);
      onChange({ tags: r.tags, draft: r.error ? draft : "", error: r.error });
    } else if (e.key === "Backspace" && !draft && tags.length) {
      onChange({ tags: tags.slice(0, -1), draft: "", error: null });
    }
  };

  return (
    <div className={error ? "kc-field is-error" : "kc-field"}>
      <label htmlFor={id} className="kc-form-label">
        Tags <span className="kc-meta">(up to 3)</span>
      </label>
      <div className="kc-tag-box">
        {tags.map((t) => (
          <span key={t} className="kc-tag-chip">
            {t}
            <button type="button" aria-label={`Remove tag ${t}`} onClick={() => onChange({ tags: tags.filter((x) => x !== t), draft, error: null })}>
              <Icon name="x" size={16} />
            </button>
          </span>
        ))}
        {!full && (
          <input
            id={id}
            value={draft}
            placeholder="Add a tag"
            onChange={(e) => onChange({ tags, draft: e.target.value, error: null })}
            onKeyDown={onKey}
            maxLength={TAG_MAX_LENGTH + 5}
            aria-describedby={`${id}-help`}
            aria-invalid={error ? true : undefined}
            autoComplete="off"
          />
        )}
      </div>
      <span id={`${id}-help`} className={error ? "kc-error-text" : "kc-help"}>
        {error ?? (full ? "That's 3 tags. Remove one to add another." : "Press Enter to add a tag.")}
      </span>
    </div>
  );
}
