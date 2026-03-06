import { MapPin, ThumbsUp, MessageCircle, Clock, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/use-i18n";

interface IssueCardProps {
  id: string;
  issueId?: string;
  title: string;
  category: string;
  location: string;
  status: "reported" | "verified" | "progress" | "resolved" | "pending_approval" | "rejected";
  priority: "low" | "medium" | "high";
  upvotes: number;
  comments: number;
  createdAt: string;
  imageUrl?: string;
}

const getStatusConfig = (t: (k: string) => string): Record<string, { label: string; className: string }> => ({
  reported: { label: t("status.reported"), className: "bg-status-reported/10 text-status-reported border-status-reported/30" },
  verified: { label: t("status.verified"), className: "bg-status-verified/10 text-status-verified border-status-verified/30" },
  pending_approval: { label: t("status.pendingApproval"), className: "bg-amber-500/10 text-amber-600 border-amber-500/30" },
  progress: { label: t("status.inProgress"), className: "bg-status-progress/10 text-status-progress border-status-progress/30" },
  resolved: { label: t("status.resolved"), className: "bg-status-resolved/10 text-status-resolved border-status-resolved/30" },
  rejected: { label: t("status.rejected"), className: "bg-destructive/10 text-destructive border-destructive/30" },
});

const priorityConfig = {
  low: "bg-priority-low",
  medium: "bg-priority-medium",
  high: "bg-priority-high",
};

const categoryIcons: Record<string, string> = {
  "roads": "🛣️",
  "water": "💧",
  "electricity": "⚡",
  "sanitation": "🗑️",
  "streetlights": "💡",
  "parks": "🌳",
  "drainage": "🚰",
  "traffic": "🚦",
  "environment": "🌍",
  "animal control": "🐕",
  "other": "📋",
};

export function IssueCard({
  id,
  issueId,
  title,
  category,
  location,
  status,
  priority,
  upvotes,
  comments,
  createdAt,
  imageUrl,
}: IssueCardProps) {
  const { t } = useI18n();
  const statusConfig = getStatusConfig(t);
  const statusInfo = statusConfig[status] || statusConfig.reported;
  const priorityColor = priorityConfig[priority] || priorityConfig.medium;
  const categoryIcon = categoryIcons[category.toLowerCase()] || "📋";

  return (
    <div className="group bg-card rounded-xl border border-border overflow-hidden hover:shadow-lg transition-all duration-300 animate-fade-in">
      {/* Image Section */}
      {imageUrl && (
        <div className="relative h-40 overflow-hidden">
          <img
            src={imageUrl}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute top-3 left-3 flex gap-2">
            <Badge variant="secondary" className={`${statusInfo.className} border`}>
              {statusInfo.label}
            </Badge>
          </div>
          <div className="absolute top-3 right-3">
            <div className={`priority-indicator ${priorityColor}`} title={`${priority} priority`} />
          </div>
        </div>
      )}

      {/* Content Section */}
      <div className="p-4">
        <div className="flex items-start gap-3 mb-3">
          <span className="text-2xl">{categoryIcon}</span>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
              {title}
            </h3>
            <div className="flex flex-col gap-1 text-sm text-muted-foreground mt-1">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">{location}</span>
              </div>
              {issueId && (
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs font-semibold text-primary">{issueId}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {!imageUrl && (
          <div className="flex gap-2 mb-3">
            <Badge variant="secondary" className={`${statusInfo.className} border`}>
              {statusInfo.label}
            </Badge>
            <div className="flex items-center gap-1.5">
              <div className={`priority-indicator ${priorityColor}`} />
              <span className="text-xs text-muted-foreground capitalize">{priority}</span>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-border">
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <button className="flex items-center gap-1.5 hover:text-primary transition-colors">
              <ThumbsUp className="w-4 h-4" />
              <span>{upvotes}</span>
            </button>
            <button className="flex items-center gap-1.5 hover:text-primary transition-colors">
              <MessageCircle className="w-4 h-4" />
              <span>{comments}</span>
            </button>
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              <span>{createdAt}</span>
            </span>
          </div>
          <Link to={`/issues/${id}`}>
            <Button variant="ghost" size="sm" className="group/btn">
              {t("common.view")}
              <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
