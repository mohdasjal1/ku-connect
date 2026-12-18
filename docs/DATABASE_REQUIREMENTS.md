# Database requirements

## Status

- **Approved:** the entity list in spec §15 (tables and key fields) and the policy rules in spec §6.
- **Proposed (Recommendation):** the Prisma schema sketch below: field types, enums, indexes, constraints and extra fields needed to implement approved rules. **No database or schema exists yet.** The backend owner confirms it in task T-02 and records changes in [`DECISIONS.md`](DECISIONS.md).
- Extra fields not in spec §15 are marked `// + added` with the rule that needs them.
- **As built (T-02, 2026-12-18):** the real schema is [`../prisma/schema.prisma`](../prisma/schema.prisma) with SQL in [`../prisma/migrations/`](../prisma/migrations/). Differences from the sketch below are listed in [`DECISIONS.md`](DECISIONS.md) D-204/D-205. When they differ, the repository is current behaviour.

## Entities per feature

| Feature | Entities (spec §15) |
|---|---|
| People | User, VoucherUpload |
| Structure | Faculty, Department, Program, Batch |
| Walls | Post, Reply, Vote |
| Messaging | Conversation, Message, Block, RequestLog |
| Safety | Report, ModerationAction |
| Trip | Stop, Route, RouteStop, Walk, Area, SavedHome |
| Content | GuidePage |

## Proposed Prisma schema (sketch, not final)

```prisma
enum Role { STUDENT ADMIN }
enum WallScope { BATCH DEPARTMENT GENERAL }
enum ConversationStatus { REQUESTED ACCEPTED DECLINED }
enum StopType { POINT_STOP BUS_STOP CHINGCHI_POINT KU_GATE DEPARTMENT }
enum Mode { POINT BUS CHINGCHI }
enum ReportStatus { OPEN REMOVED DISMISSED }            // + added: reports queue Open/Resolved (S21)

model User {
  id            String   @id @db.Uuid               // = Supabase Auth user id
  name          String
  email         String   @unique                    // never serialized to other students (AC16)
  role          Role     @default(STUDENT)
  batchId       String?  @db.Uuid                   // null only for the admin account (Assumption, Q-17)
  departmentId  String?  @db.Uuid                   // + added: denormalized for wall access checks
  points        Int      @default(0)
  banned        Boolean  @default(false)
  batchChanged  Boolean  @default(false)
  deletedAt     DateTime?                           // + added: delete account keeps content as "Removed user" (BR-023)
  createdAt     DateTime @default(now())            // + added: admin "Joined" column (S20)
}

model VoucherUpload { id String @id @default(uuid()) @db.Uuid; userId String @unique @db.Uuid; filePath String; mimeType String; sizeBytes Int; createdAt DateTime @default(now()) }

model Faculty    { id String @id @default(uuid()) @db.Uuid; name String @unique }
model Department { id String @id @default(uuid()) @db.Uuid; facultyId String @db.Uuid; name String; shortName String }   // shortName + added (e.g. "UBIT", "Mass Comm")
model Program    { id String @id @default(uuid()) @db.Uuid; departmentId String @db.Uuid; name String; code String }       // code e.g. "BSCS"
model Batch      { id String @id @default(uuid()) @db.Uuid; programId String @db.Uuid; intakeYear Int
                   @@unique([programId, intakeYear]) }                                                             // label = code + " " + intakeYear

model Post {
  id String @id @default(uuid()) @db.Uuid
  scope WallScope; scopeId String? @db.Uuid          // batchId | departmentId | null
  authorId String @db.Uuid
  title String @db.VarChar(150); body String @db.VarChar(2000)
  tags String[]                                       // max 3, validated in API
  isQuestion Boolean @default(false)
  acceptedReplyId String? @db.Uuid
  removedAt DateTime?                                 // + added: admin "Remove content" (AC23)
  createdAt DateTime @default(now()); updatedAt DateTime @updatedAt
  @@index([scope, scopeId, createdAt])
}
model Reply { id String @id @default(uuid()) @db.Uuid; postId String @db.Uuid; parentReplyId String? @db.Uuid; authorId String @db.Uuid
              body String @db.VarChar(1000); removedAt DateTime?; createdAt DateTime @default(now()); updatedAt DateTime @updatedAt
              @@index([postId]) }                     // depth ≤ 2 enforced in API; onDelete Cascade from Post (BR-013)
model Vote  { id String @id @default(uuid()) @db.Uuid; userId String @db.Uuid; postId String? @db.Uuid; replyId String? @db.Uuid
              @@unique([userId, postId]) @@unique([userId, replyId]) }   // exactly one of postId/replyId (CHECK constraint)

model Conversation {
  id String @id @default(uuid()) @db.Uuid
  userAId String @db.Uuid; userBId String @db.Uuid  // store ordered pair (A < B) so one row per pair
  requesterId String @db.Uuid
  status ConversationStatus
  declinedAt DateTime?
  createdAt DateTime @default(now()); updatedAt DateTime @updatedAt
  @@unique([userAId, userBId])
}
model Message { id String @id @default(uuid()) @db.Uuid; conversationId String @db.Uuid; senderId String @db.Uuid
                body String @db.VarChar(1000); sentAt DateTime @default(now()); @@index([conversationId, sentAt]) }
model Block { blockerId String @db.Uuid; blockedId String @db.Uuid; createdAt DateTime @default(now()); @@id([blockerId, blockedId]) }
model RequestLog { id String @id @default(uuid()) @db.Uuid; userId String @db.Uuid; createdAt DateTime @default(now()); @@index([userId, createdAt]) }

model Report { id String @id @default(uuid()) @db.Uuid; reporterId String @db.Uuid; postId String? @db.Uuid; replyId String? @db.Uuid
               status ReportStatus @default(OPEN); createdAt DateTime @default(now())
               @@unique([reporterId, postId]) @@unique([reporterId, replyId]) }   // once per item (BR-014); no reason field (Q-01)
model ModerationAction { id String @id @default(uuid()) @db.Uuid; adminId String @db.Uuid; action String; targetType String; targetId String; createdAt DateTime @default(now()) }

model Stop  { id String @id @default(uuid()) @db.Uuid; name String; lat Float; lng Float; type StopType; departmentId String? @db.Uuid }
model Route { id String @id @default(uuid()) @db.Uuid; number String; mode Mode; operator String?; source String; lastChecked DateTime; fare String?   // fare text e.g. "to be confirmed"
              pickupWindow String? }                 // + added: point pickup window (F7)
model RouteStop { routeId String @db.Uuid; stopId String @db.Uuid; order Int; minutesFromPrevious Int; @@id([routeId, order]) }
model Walk  { fromStopId String @db.Uuid; toStopId String @db.Uuid; minutes Int; source String; lastChecked DateTime; @@id([fromStopId, toStopId]) }  // source/lastChecked + added (BR-017)
model Area  { id String @id @default(uuid()) @db.Uuid; name String; aliases String[]; centreLat Float; centreLng Float; radiusM Int }                 // radiusM + added: "covered" test
model SavedHome { userId String @id @db.Uuid; lat Float; lng Float; label String?; departmentId String? @db.Uuid; updatedAt DateTime @updatedAt }   // private (BR-018)

model GuidePage { id String @id @default(uuid()) @db.Uuid; slug String @unique; title String; body String; order Int
                  section String?; summary String?; lastChecked DateTime? }   // section/summary/lastChecked: design S22, Pending Q-15
```

Chingchi hops: modelled as `Route` with `mode = CHINGCHI` and two `RouteStop`s (Recommendation).

## Row Level Security (Approved rule, proposed SQL)

1. Enable RLS on every table. No INSERT/UPDATE/DELETE policies for `anon` or `authenticated` → all browser writes denied (AC17).
2. No SELECT policies except:
   ```sql
   create policy "participants read accepted messages" on public.messages for select to authenticated
   using (exists (select 1 from public.conversations c where c.id = messages.conversation_id
           and c.status = 'ACCEPTED' and auth.uid() in (c.user_a_id, c.user_b_id)));
   ```
3. Server code uses Prisma with the database connection string (bypasses RLS) and the Supabase service-role key for Storage and Auth admin. Both are **server-only** environment variables.
4. Storage bucket `vouchers`: private; no public policies; server issues signed URLs to the admin only.
5. Enable Realtime publication for the `messages` table only.

**Naming (Recommendation, Q-31):** every Prisma model maps to a plural snake_case table and every field to a snake_case column (`model Message { conversationId String @map("conversation_id") … @@map("messages") }`). The sketch above omits the `@map` lines for brevity. RLS SQL, Realtime filters and API_CONTRACTS use the snake_case names (`messages.conversation_id`, `sender_id`, `sent_at`). The `ACCEPTED`-only condition in the policy is a Recommendation; AC17 only requires "own conversations".

## Seed data requirements

| Data | Source | Status |
|---|---|---|
| Faculties, departments, programs, batches | Team | **Pending** (spec open item: which are seeded) |
| Demo accounts: Hira Khan (UBIT BSCS 2027), Bilal Ahmed (Pharmacy PharmD 2024), Sana Qureshi (Mass Comm BS 2027), Usman Raza (BBA 2025), Admin | Approved login design S02 | Names Approved (fictional); emails use `@example.com`; passwords from env at seed time, never committed |
| Demo wall posts, replies, conversations | Team | Recommendation: reuse prototype copy (fictional) |
| Point routes (9 morning routes, June 2025 list, via NIPA to Silver Jubilee Gate) | Team document "Karachi University Point Bus Guide" | Approved source; data entry Pending (T-10) |
| Public bus routes (W-11, D-7 …) | DAR Lab Karachi bus network dataset (CC BY 4.0, Oct 2024) | Pending verification (spec open item) |
| Chingchi hops, walking times gate → department | Team survey | Pending (T-10) |
| Areas (2 or 3) | Trip owner | Pending |
| Guide pages | Team-written | Pending (T-17) |

DAR Lab data is CC BY 4.0: attribution is required in the UI (leg source line) and in the repo NOTICE/README.

## Migrations

Use `prisma migrate dev` locally and `prisma migrate deploy` in CI/Vercel build. Never edit an applied migration; add a new one. RLS SQL lives in a migration (Recommendation) so it is versioned.
