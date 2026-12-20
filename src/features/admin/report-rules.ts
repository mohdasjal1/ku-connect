// T-16 reports queue rules (S21, FR-036, D-225). Pure: grouping report rows per target, and excerpts.

export type ReportRow = {
  status: "OPEN" | "REMOVED" | "DISMISSED";
  postId: string | null;
  replyId: string | null;
  createdAt: Date;
};

export type ReportTab = "open" | "resolved";
export type ReportItemStatus = "open" | "removed" | "dismissed";

export type ReportGroup = {
  targetType: "post" | "reply";
  targetId: string;
  count: number;
  lastReportedAt: Date;
  status: ReportItemStatus;
};

export const EXCERPT_MAX = 280;

type Acc = { targetType: "post" | "reply"; targetId: string; open: number; all: number; removed: boolean; openLast: Date | null; last: Date };

/**
 * One group per reported post or reply.
 * Open: targets with an OPEN report; count = OPEN reports; most reports first, then the latest report.
 * Resolved: targets with reports but none OPEN; count = all reports; "removed" if any report was closed by
 * a removal, else "dismissed"; latest report first.
 */
export function groupReports(rows: ReportRow[], tab: ReportTab): ReportGroup[] {
  const byTarget = new Map<string, Acc>();
  for (const row of rows) {
    const targetType = row.postId ? "post" : row.replyId ? "reply" : null;
    if (!targetType) continue;
    const targetId = (row.postId ?? row.replyId) as string;
    const key = `${targetType}:${targetId}`;
    const acc = byTarget.get(key) ?? { targetType, targetId, open: 0, all: 0, removed: false, openLast: null, last: row.createdAt };
    acc.all += 1;
    if (row.createdAt > acc.last) acc.last = row.createdAt;
    if (row.status === "OPEN") {
      acc.open += 1;
      if (!acc.openLast || row.createdAt > acc.openLast) acc.openLast = row.createdAt;
    }
    if (row.status === "REMOVED") acc.removed = true;
    byTarget.set(key, acc);
  }

  const groups = [...byTarget.values()];
  if (tab === "open") {
    return groups
      .filter((g) => g.open > 0)
      .map((g) => ({ targetType: g.targetType, targetId: g.targetId, count: g.open, lastReportedAt: g.openLast as Date, status: "open" as const }))
      .sort((a, b) => b.count - a.count || b.lastReportedAt.getTime() - a.lastReportedAt.getTime() || a.targetId.localeCompare(b.targetId));
  }
  return groups
    .filter((g) => g.open === 0)
    .map((g) => ({
      targetType: g.targetType,
      targetId: g.targetId,
      count: g.all,
      lastReportedAt: g.last,
      status: g.removed ? ("removed" as const) : ("dismissed" as const),
    }))
    .sort((a, b) => b.lastReportedAt.getTime() - a.lastReportedAt.getTime() || a.targetId.localeCompare(b.targetId));
}

/** Post: "Title: body…"; reply: its body. Whitespace collapsed, at most EXCERPT_MAX characters. */
export function excerptOf(content: { title?: string; body: string }): string {
  const text = (content.title ? `${content.title}: ${content.body}` : content.body).replace(/\s+/g, " ").trim();
  return text.length <= EXCERPT_MAX ? text : `${text.slice(0, EXCERPT_MAX - 1).trimEnd()}…`;
}
