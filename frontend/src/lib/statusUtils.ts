/**
 * Centralized issue status grouping for consistent counts across dashboards and reports.
 * Backend statuses: pending, assigned, verified, pending_approval, in-progress, under_review, resolved, rejected, escalated
 */

export const STATUS_PENDING = ["pending", "assigned", "verified", "pending_approval"];
export const STATUS_IN_PROGRESS = ["in-progress", "under_review", "escalated"];
export const STATUS_RESOLVED = ["resolved"];
export const STATUS_REJECTED = ["rejected"];

export function countByStatusGroup(issues: { status?: string }[]): {
  pending: number;
  inProgress: number;
  resolved: number;
  rejected: number;
  total: number;
} {
  const pending = issues.filter((i) => STATUS_PENDING.includes((i.status || "").toLowerCase())).length;
  const inProgress = issues.filter((i) => STATUS_IN_PROGRESS.includes((i.status || "").toLowerCase())).length;
  const resolved = issues.filter((i) => STATUS_RESOLVED.includes((i.status || "").toLowerCase())).length;
  const rejected = issues.filter((i) => STATUS_REJECTED.includes((i.status || "").toLowerCase())).length;
  return {
    pending,
    inProgress,
    resolved,
    rejected,
    total: issues.length,
  };
}

export function isPending(status: string): boolean {
  return STATUS_PENDING.includes((status || "").toLowerCase());
}
export function isInProgress(status: string): boolean {
  return STATUS_IN_PROGRESS.includes((status || "").toLowerCase());
}
export function isResolved(status: string): boolean {
  return STATUS_RESOLVED.includes((status || "").toLowerCase());
}
export function isRejected(status: string): boolean {
  return STATUS_REJECTED.includes((status || "").toLowerCase());
}
