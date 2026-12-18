import { z } from "zod";

// Request bodies and query strings of the messaging API (API_CONTRACTS §4). Copy matches S12/S13.

const body = z
  .string({ error: "Write a message." })
  .trim()
  .min(1, "Write a message.")
  .max(1000, "Keep it under 1,000 characters.");

export const createRequestSchema = z.object({
  toUserId: z.uuid({ error: "Choose who to message." }),
  body,
});

export const sendMessageSchema = z.object({
  body,
  // The browser's id for its optimistic bubble; echoed back, never stored.
  clientId: z.string().max(64).optional(),
});

export const blockSchema = z.object({ userId: z.uuid({ error: "Choose who to block." }) });

export const inboxQuerySchema = z.object({
  tab: z.enum(["chats", "requests"]).default("chats"),
  cursor: z.string().max(32).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const messagesQuerySchema = z.object({
  before: z.iso.datetime().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(30),
});

export const idSchema = z.uuid();
