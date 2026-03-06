import { Check, Circle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

// Backend status -> display status mapping
export const backendToDisplayStatus: Record<string, string> = {
  pending: "reported",
  assigned: "verified",
  verified: "verified",
  "pending_approval": "budget_decision",
  "in-progress": "progress",
  resolved: "resolved",
  rejected: "rejected",
  escalated: "progress",
};

export type DisplayStatus = "reported" | "verified" | "budget_decision" | "progress" | "resolved" | "rejected";

interface StatusTrackerProps {
  currentStatus: DisplayStatus | string;
  budget?: "low" | "medium" | "high";
  approvalStatus?: string;
  /** Internal - only shown to admin/authority. Citizens see citizenUpdateMessage instead. */
  rejectionReason?: string;
  /** User-facing message from department (e.g. "This issue will take time to resolve.") */
  citizenUpdateMessage?: string;
  /** Expected resolution date - shown to citizen */
  expectedResolutionDate?: string | null;
  resolutionTimelineMessage?: string;
  /** When true, hide internal details (rejected, rejection reason) and show citizen-facing content only */
  isCitizenView?: boolean;
}

const statuses: { key: DisplayStatus; label: string; description: string }[] = [
  { key: "reported", label: "Reported", description: "Issue submitted" },
  { key: "verified", label: "Verified", description: "Confirmed by authority" },
  { key: "budget_decision", label: "Budget Decision", description: "Admin approval (if high budget)" },
  { key: "progress", label: "In Progress", description: "Work underway" },
  { key: "resolved", label: "Resolved", description: "Issue fixed" },
];

const statusOrder: DisplayStatus[] = ["reported", "verified", "budget_decision", "progress", "resolved"];

export function StatusTracker({
  currentStatus,
  budget,
  approvalStatus,
  rejectionReason,
  citizenUpdateMessage,
  expectedResolutionDate,
  resolutionTimelineMessage,
  isCitizenView = false,
}: StatusTrackerProps) {
  const displayStatus = (backendToDisplayStatus[currentStatus] || currentStatus) as DisplayStatus;
  const isRejected = displayStatus === "rejected" || currentStatus === "rejected";

  // For citizens: never show "Rejected" or internal rejection reason. Show department's message or generic.
  if (isRejected) {
    if (isCitizenView) {
      const message = citizenUpdateMessage || "We're reviewing your issue. You'll receive an update soon.";
      const dateStr = expectedResolutionDate
        ? new Date(expectedResolutionDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
        : null;
      return (
        <div className="w-full">
          <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20 px-4 py-3 space-y-2">
            <p className="text-sm font-medium text-foreground">Under Review</p>
            <p className="text-sm text-muted-foreground">{message}</p>
            {dateStr && (
              <p className="text-sm text-primary font-medium">
                Expected resolution by {dateStr}
              </p>
            )}
          </div>
        </div>
      );
    }
    // Admin/Authority view: show internal "Rejected" with reason
    return (
      <div className="w-full">
        <div className="flex items-start gap-4">
          <div className="flex flex-col items-center">
            <div className="w-8 h-8 rounded-full flex items-center justify-center border-2 border-destructive bg-destructive/10 text-destructive">
              <XCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="flex-1">
            <p className="font-medium text-destructive">Rejected</p>
            <p className="text-sm text-muted-foreground mt-1">
              {rejectionReason || "This issue was not approved for resolution."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const currentIndex = statusOrder.indexOf(displayStatus);
  // When resolved, all steps including the last should show green tick (complete), not blinking
  const effectiveIndex =
    displayStatus === "resolved"
      ? statusOrder.length
      : currentIndex >= 0
        ? currentIndex
        : statusOrder.length - 1;

  const dateStr = expectedResolutionDate
    ? new Date(expectedResolutionDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : null;
  const resolutionDisplay = dateStr
    ? `Expected by ${dateStr}`
    : resolutionTimelineMessage;

  return (
    <div className="w-full">
      {resolutionDisplay && (displayStatus === "progress" || displayStatus === "budget_decision") && (
        <div className="mb-4 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3">
          <p className="text-sm font-medium text-foreground">Expected resolution</p>
          <p className="text-sm text-muted-foreground mt-0.5">{resolutionDisplay}</p>
        </div>
      )}
      <div className="flex items-start justify-between gap-1">
        {statuses.map((status, index) => {
          const isComplete = index < effectiveIndex;
          const isCurrent = index === effectiveIndex;
          const isUpcoming = index > effectiveIndex;
          const isBudgetStep = status.key === "budget_decision";
          const skippedBudget = isBudgetStep && budget && budget !== "high" && isComplete;

          return (
            <div key={status.key} className="flex-1 relative min-w-0">
              {index < statuses.length - 1 && (
                <div
                  className={cn(
                    "absolute top-4 left-1/2 w-full h-0.5 -z-10",
                    isComplete ? "bg-status-resolved" : "bg-border"
                  )}
                />
              )}

              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300",
                    isComplete && "bg-status-resolved border-status-resolved text-primary-foreground",
                    isCurrent && "bg-status-progress border-status-progress text-primary-foreground animate-pulse",
                    isUpcoming && "bg-muted border-border text-muted-foreground"
                  )}
                >
                  {isComplete ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Circle className={cn("w-3 h-3", isCurrent && "fill-current")} />
                  )}
                </div>

                <div className="mt-3 text-center">
                  <p
                    className={cn(
                      "text-xs sm:text-sm font-medium",
                      isCurrent ? "text-primary" : isComplete ? "text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {status.label}
                  </p>
                  <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 hidden sm:block">
                    {skippedBudget ? "Skipped (low/medium budget)" : status.description}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
