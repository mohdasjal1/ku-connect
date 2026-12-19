// Walls API response shapes (API_CONTRACTS §2, confirmed in T-05). Shared by the server and the browser:
// type-only, so it never pulls server code into a client bundle. Authors are PublicUser + points only (BR-003).

export type WallScope = "batch" | "department" | "general";

export type WallAuthor = {
  /** null for a removed (banned or deleted) user, shown as "Removed user". */
  id: string | null;
  name: string;
  department: { id: string; shortName: string } | null;
  batch: { id: string; label: string } | null;
  points: number;
};

export type PostSummary = {
  id: string;
  title: string;
  bodyPreview: string;
  tags: string[];
  isQuestion: boolean;
  answered: boolean;
  author: WallAuthor;
  voteCount: number;
  viewerVoted: boolean;
  isOwn: boolean;
  replyCount: number;
  createdAt: string;
  reportedByViewer: boolean;
};

export type PostWall = { scope: WallScope; id: string | null; name: string };

export type Post = Omit<PostSummary, "bodyPreview"> & {
  body: string;
  wall: PostWall;
  acceptedReplyId: string | null;
  updatedAt: string;
};

export type Reply = {
  id: string;
  body: string;
  author: WallAuthor;
  voteCount: number;
  viewerVoted: boolean;
  isOwn: boolean;
  isAccepted: boolean;
  reportedByViewer: boolean;
  parentReplyId: string | null;
  children: Reply[];
  createdAt: string;
};

export type PostWithReplies = Post & { replies: Reply[] };

export type WallListResponse = {
  wall: {
    scope: string;
    id: string | null;
    name: string;
    memberCount: number | null;
    department: { id: string; name: string; shortName: string } | null;
    program: { name: string } | null;
  };
  items: PostSummary[];
  nextCursor: string | null;
};
