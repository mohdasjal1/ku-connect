import "server-only";
import { ApiError } from "@/server/errors";
import { REPORT_TARGET_TYPES, type ReportTargetType } from "./schemas";

/** `/api/admin/reports/{targetType}/…`: anything but post or reply is an unknown route (404). */
export function targetTypeOr404(value: string): ReportTargetType {
  if (!(REPORT_TARGET_TYPES as readonly string[]).includes(value)) throw new ApiError(404, "NOT_FOUND", "Not found.");
  return value as ReportTargetType;
}

export type ReportTargetParams = { params: Promise<{ targetType: string; targetId: string }> };
