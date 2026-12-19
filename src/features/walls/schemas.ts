import { z } from "zod";

// Shared request schemas for the walls API (T-05). Limits: BR-016 (title 150, post 2,000, reply 1,000),
// BR-022 (up to 3 tags). Body required (Q-12 default). The API is the authority; forms (T-06) reuse these.

export const WALL_SCOPES = ["batch", "department", "general"] as const;
export type WallScopeParam = (typeof WALL_SCOPES)[number];

export const TITLE_MAX = 150;
export const POST_BODY_MAX = 2000;
export const REPLY_BODY_MAX = 1000;
export const TAGS_MAX = 3;
export const TAG_MAX_LENGTH = 30;

/** "#First-Week " → "first-week". Tags are stored and searched in this form. */
export function normalizeTag(raw: string): string {
  return raw.trim().replace(/^#+/, "").trim().toLowerCase();
}

/** Prisma's `contains` puts the text into ILIKE as-is: escape the wildcards so search is literal (AC9). */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (c) => "\\" + c);
}

const title = z
  .string({ message: "Add a title. Every post needs one." })
  .trim()
  .min(1, { message: "Add a title. Every post needs one." })
  .max(TITLE_MAX, { message: "Use 150 characters or fewer." });

const postBody = z
  .string({ message: "Add some details." })
  .trim()
  .min(1, { message: "Add some details." })
  .max(POST_BODY_MAX, { message: "Use 2,000 characters or fewer." });

const tag = z
  .string()
  .transform(normalizeTag)
  .pipe(
    z
      .string()
      .min(1, { message: "Tags can't be empty." })
      .max(TAG_MAX_LENGTH, { message: "Keep each tag to 30 characters or fewer." }),
  );

const tags = z
  .array(tag, { message: "Tags must be a list." })
  .max(10, { message: "Use up to 3 tags." }) // raw cap before de-duplication
  .transform((list) => [...new Set(list)])
  .pipe(z.array(z.string()).max(TAGS_MAX, { message: "Use up to 3 tags." }));

const isQuestion = z.boolean({ message: "Choose whether this is a question." });

export const createPostSchema = z
  .object({
    scope: z.enum(WALL_SCOPES, { message: "Choose a wall." }),
    scopeId: z.uuid({ message: "Choose a wall." }).nullish(),
    title,
    body: postBody,
    tags: tags.default([]),
    isQuestion: isQuestion.default(false),
  })
  .superRefine((v, ctx) => {
    const needsId = v.scope !== "general";
    if (needsId && !v.scopeId) ctx.addIssue({ code: "custom", path: ["scopeId"], message: "Choose a wall." });
    if (!needsId && v.scopeId) ctx.addIssue({ code: "custom", path: ["scopeId"], message: "The general wall has no id." });
  });
export type CreatePostInput = z.infer<typeof createPostSchema>;

export const updatePostSchema = z
  .object({ title: title.optional(), body: postBody.optional(), tags: tags.optional(), isQuestion: isQuestion.optional() })
  .refine((v) => Object.values(v).some((x) => x !== undefined), { message: "Nothing to change." });
export type UpdatePostInput = z.infer<typeof updatePostSchema>;

export const replySchema = z.object({
  body: z
    .string({ message: "Write a reply." })
    .trim()
    .min(1, { message: "Write a reply." })
    .max(REPLY_BODY_MAX, { message: "Use 1,000 characters or fewer." }),
  parentReplyId: z.uuid({ message: "Reply not found." }).nullish(),
});
export type ReplyInput = z.infer<typeof replySchema>;

const target = z.object({
  targetType: z.enum(["post", "reply"], { message: "Choose a post or a reply." }),
  targetId: z.uuid({ message: "Choose a post or a reply." }),
});
export const voteSchema = target;
export const reportSchema = target;
export type TargetInput = z.infer<typeof target>;

export const acceptSchema = z.object({ replyId: z.uuid({ message: "Choose a reply to accept." }) });

export const listQuerySchema = z.object({
  sort: z.enum(["newest", "top"], { message: "Sort by newest or top." }).default("newest"),
  q: z
    .string()
    .trim()
    .max(100, { message: "Search with 100 characters or fewer." })
    .optional()
    .transform((v) => (v ? v : undefined)),
  tag: z
    .string()
    .optional()
    .transform((v) => (v === undefined ? undefined : normalizeTag(v) || undefined)),
  cursor: z.string().max(500).optional(),
  limit: z.coerce
    .number({ message: "limit must be a number." })
    .int({ message: "limit must be a whole number." })
    .min(1, { message: "limit must be between 1 and 50." })
    .max(50, { message: "limit must be between 1 and 50." })
    .default(20),
});
export type ListQuery = z.infer<typeof listQuerySchema>;
