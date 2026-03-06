import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { MapPin, Calendar } from "lucide-react";
import { motion } from "framer-motion";

const COLUMNS = [
  { id: "pending", label: "Pending", color: "border-amber-500/50 bg-amber-500/5" },
  { id: "verified", label: "Verified", color: "border-blue-500/50 bg-blue-500/5" },
  { id: "in-progress", label: "In Progress", color: "border-primary/50 bg-primary/5" },
  { id: "under_review", label: "Under Review", color: "border-purple-500/50 bg-purple-500/5" },
  { id: "resolved", label: "Completed", color: "border-emerald-500/50 bg-emerald-500/5" },
];

interface IssueKanbanProps {
  issues: any[];
  onStatusChange?: (issueId: string, newStatus: string) => void;
}

export function IssueKanban({ issues, onStatusChange }: IssueKanbanProps) {
  const getIssuesByColumn = (columnId: string) =>
    issues.filter((i) => i.status === columnId || (columnId === "resolved" && i.status === "resolved"));

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 min-h-[400px]">
      {COLUMNS.map((col) => {
        const colIssues = getIssuesByColumn(col.id);
        return (
          <div
            key={col.id}
            className={`flex-shrink-0 w-72 rounded-xl border-2 ${col.color} p-3`}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm">{col.label}</h3>
              <Badge variant="secondary" className="text-xs">
                {colIssues.length}
              </Badge>
            </div>
            <div className="space-y-2">
              {colIssues.map((issue) => (
                <motion.div
                  key={issue._id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="group"
                >
                  <Link to={`/issues/${issue._id}`}>
                    <Card className="overflow-hidden hover:shadow-md transition-all cursor-pointer border-border/50 group-hover:border-primary/30">
                      <CardHeader className="p-3 pb-1">
                        <p className="font-medium text-sm line-clamp-2 group-hover:text-primary transition-colors">
                          {issue.title}
                        </p>
                        {issue.issueId && (
                          <p className="text-xs text-muted-foreground font-mono">{issue.issueId}</p>
                        )}
                      </CardHeader>
                      <CardContent className="p-3 pt-0 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <MapPin className="w-3 h-3" />
                          <span className="truncate">
                            {issue.location?.address || (typeof issue.location === "string" ? issue.location : "—")}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Calendar className="w-3 h-3" />
                          {issue.createdAt ? new Date(issue.createdAt).toLocaleDateString() : "—"}
                        </div>
                        <Badge variant="outline" className="text-[10px] mt-1 capitalize">
                          {issue.category}
                        </Badge>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
