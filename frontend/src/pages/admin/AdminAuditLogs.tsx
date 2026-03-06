import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { auditApi } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { History, User, FileText, Building2, ChevronLeft, ChevronRight } from "lucide-react";

const ACTION_LABELS: Record<string, string> = {
  role_change: "Role Change",
  user_delete: "User Deleted",
  user_create: "User Created",
  issue_approve: "Issue Approved",
  issue_reject: "Issue Rejected",
  issue_escalate: "Issue Escalated",
  department_create: "Department Created",
  department_delete: "Department Deleted",
  login: "Login",
};

const PAGE_SIZE = 25;

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, [page, actionFilter]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await auditApi.getLogs({
        page,
        limit: PAGE_SIZE,
        action: actionFilter === "all" ? undefined : actionFilter,
      });
      setLogs(res.logs ?? []);
      setTotal(res.total ?? 0);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load audit logs",
        variant: "destructive",
      });
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (d: string) =>
    new Date(d).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const getActionIcon = (action: string) => {
    if (action?.startsWith("user_")) return <User className="w-4 h-4" />;
    if (action?.startsWith("issue_")) return <FileText className="w-4 h-4" />;
    if (action?.startsWith("department_")) return <Building2 className="w-4 h-4" />;
    return <History className="w-4 h-4" />;
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Audit Logs</h1>
          <p className="text-muted-foreground">
            Review system activity logs and track important administrative actions.
          </p>
        </div>

        <Card className="mb-6">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center gap-4">
              <CardTitle className="text-lg">Activity Log</CardTitle>
              <Select value={actionFilter} onValueChange={(v) => { setActionFilter(v); setPage(1); }}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filter by action" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Actions</SelectItem>
                  {Object.entries(ACTION_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-12">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : logs.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                No audit logs found.
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {logs.map((log) => (
                    <div
                      key={log._id}
                      className="flex items-start gap-4 p-4 rounded-lg border bg-card hover:bg-muted/30 transition-colors"
                    >
                      <div className="mt-0.5 text-muted-foreground">
                        {getActionIcon(log.action)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline">
                            {ACTION_LABELS[log.action] || log.action}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {formatDate(log.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm mt-1">
                          <span className="font-medium">
                            {log.performedBy?.name || "System"}
                          </span>
                          {log.details && (
                            <span className="text-muted-foreground">
                              {" "}
                              {log.details.email && `(${log.details.email})`}
                              {log.details.issueId && ` • ${log.details.issueId}`}
                              {log.details.newRole && ` → ${log.details.newRole}`}
                              {log.details.count != null && ` • ${log.details.count} escalated`}
                            </span>
                          )}
                        </p>
                        {log.details?.reason && (
                          <p className="text-xs text-muted-foreground mt-1 truncate max-w-md">
                            Reason: {log.details.reason}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {total > PAGE_SIZE && (
                  <div className="flex items-center justify-between mt-6 pt-4 border-t">
                    <p className="text-sm text-muted-foreground">
                      Page {page} of {Math.ceil(total / PAGE_SIZE)} ({total} total)
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page <= 1 || loading}
                        onClick={() => setPage((p) => p - 1)}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page >= Math.ceil(total / PAGE_SIZE) || loading}
                        onClick={() => setPage((p) => p + 1)}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
