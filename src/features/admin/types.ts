// T-15 admin user shapes (API_CONTRACTS §7). Admin only: these carry the email (never home location).

export type AdminUserStatus = "active" | "banned";

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  department: { id: string; name: string; shortName: string } | null;
  batch: { id: string; label: string } | null;
  createdAt: string;
  status: AdminUserStatus;
  /** Open reports against this user's posts and replies. */
  reportCount: number;
};

export type AdminUsersResponse = { items: AdminUserRow[]; total: number; nextCursor: string | null };

export type AdminUserDetail = AdminUserRow & {
  reports: { posts: number; replies: number };
  /** When the latest ban was recorded (ModerationAction), if banned. */
  bannedAt: string | null;
  /** Signed URL valid for 60 s (FR-004), or null when there is no voucher. `url` is null if signing failed. */
  voucher: { url: string | null; mimeType: string } | null;
};

export type AdminUserDetailResponse = { user: AdminUserDetail };
