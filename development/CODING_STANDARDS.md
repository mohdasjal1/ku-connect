# Coding standards

> **Recommendation** unless it restates an approved rule. Once the repo exists, its lint/format config is the enforcement; this file explains intent.

## TypeScript

- `strict: true`. No `any` (use `unknown` + narrowing). No non-null `!` except in tests.
- Types for API payloads shared between route handlers and clients (one module).
- Prefer pure functions for business rules (`src/server/rules/*`), unit-tested without a database.

## React / Next.js

- App Router. Server components by default; `"use client"` only where interaction needs it.
- One component per file; PascalCase file and export names; colocate component tests.
- Components get data through props or typed hooks; no `fetch` scattered in leaf components.
- Accessibility first: semantic elements (`button`, `nav`, `main`, `label`), never clickable `div`s.
- No inline styles; Tailwind classes mapped to tokens or `kc-` classes. No raw hex values outside the token file.

## API route handlers

Fixed order in every handler:
1. Resolve session (`requireStudent` / `requireAdmin`); reject banned users.
2. Parse and validate input with the shared schema (limits from BR-016).
3. Authorise against the resource (wall membership, conversation participant, author).
4. Apply business rule functions.
5. Write with Prisma (transaction when more than one row changes, e.g. points).
6. Serialize with `toPublicUser` and friends; return the documented shape and error codes.

Never return Prisma objects directly. Never log request bodies containing passwords or message text.

## Security

- **Secrets:** only in environment variables; service-role key and DB URLs server-only (no `NEXT_PUBLIC_`). `.env*` ignored by git except `.env.example`.
- **RLS:** deny all browser writes; only the Message select policy (AC17). Any new table gets RLS enabled in the same migration.
- **Privacy:** other users only through `toPublicUser` (BR-003). Home location only to its owner (BR-018). Voucher only to admin through a short-lived signed URL.
- **Input:** validate every field server-side; render user text as text (React escapes). Guide Markdown rendered without raw HTML.
- **Auth:** check role on the server for every admin route (AC24). Page guards are convenience.
- **Uploads:** check MIME type and size server-side (not just the extension); store under a random path (`vouchers/{userId}/{uuid}.{ext}`).
- **Errors:** generic messages to clients; details only in server logs without personal data.
- **Dependencies:** only approved packages; run `npm audit` before demo.

## Naming

| Thing | Convention | Example |
|---|---|---|
| Files (components) | PascalCase | `PostCard.tsx` |
| Files (other) | kebab-case or camelCase per repo default | `walls-rules.ts` |
| Routes | kebab-case | `/forgot-password` |
| DB models | PascalCase singular (Prisma) | `Conversation` |
| Env vars | UPPER_SNAKE | `DEMO_LOGIN_ENABLED` |
| Tests | `*.test.ts(x)`, e2e `*.spec.ts` | `walls-rules.test.ts` |
| Task references | Include task ID in branch and PR title | `feat/T-05-walls-api` |

## Comments and docs

Explain *why*, not *what*. Reference rule IDs in code where a rule is enforced: `// BR-012: question with accepted answer cannot be deleted`.

## Performance

Paginate lists (20 per page). Select only needed columns. Index by the access patterns in DATABASE_REQUIREMENTS. Cache the trip graph per server instance. Images: none except voucher (admin only).
