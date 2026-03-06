import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { issuesApi, analyticsApi, departmentsApi } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { useSocketEvents } from "@/hooks/use-socket";
import { MapPin, Calendar, User, Filter, CheckCircle, XCircle, Clock, AlertTriangle, Link2, AlertOctagon, Zap, Building2 } from "lucide-react";
import { Link } from "react-router-dom";

const statusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: "Pending", color: "bg-yellow-100 text-yellow-800 border-yellow-200" },
  assigned: { label: "Assigned", color: "bg-slate-100 text-slate-800 border-slate-200" },
  verified: { label: "Verified", color: "bg-blue-100 text-blue-800 border-blue-200" },
  pending_approval: { label: "Pending Approval", color: "bg-amber-100 text-amber-800 border-amber-200" },
  "in-progress": { label: "In Progress", color: "bg-purple-100 text-purple-800 border-purple-200" },
  under_review: { label: "Under Review", color: "bg-indigo-100 text-indigo-800 border-indigo-200" },
  resolved: { label: "Resolved", color: "bg-green-100 text-green-800 border-green-200" },
  rejected: { label: "Rejected", color: "bg-red-100 text-red-800 border-red-200" },
  escalated: { label: "Escalated", color: "bg-red-200 text-red-900 border-red-300" },
};

const budgetConfig: Record<string, { label: string; color: string }> = {
  low: { label: "Low", color: "bg-gray-100 text-gray-800 border-gray-200" },
  medium: { label: "Medium", color: "bg-orange-100 text-orange-800 border-orange-200" },
  high: { label: "High", color: "bg-red-100 text-red-800 border-red-200" },
};

const PAGE_SIZE = 20;

export default function AdminIssueOversight() {
  const [issues, setIssues] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [routeTypeFilter, setRouteTypeFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [departments, setDepartments] = useState<{ _id: string; name: string }[]>([]);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [approveConditions, setApproveConditions] = useState("");
  const [approveTimelineMonths, setApproveTimelineMonths] = useState("");
  const [approveBudgetAvailableAfter, setApproveBudgetAvailableAfter] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [adminActionId, setAdminActionId] = useState<string | null>(null);
  const [autoAssignLoading, setAutoAssignLoading] = useState(false);
  const [pendingApprovalIssues, setPendingApprovalIssues] = useState<any[]>([]);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});

  const categories = ["All", "roads", "water", "electricity", "sanitation", "parks", "streetlights", "drainage", "traffic", "environment", "animal control", "other"];

  useEffect(() => {
    fetchData();
  }, [page, categoryFilter, statusFilter, routeTypeFilter, departmentFilter]);

  useEffect(() => {
    departmentsApi.getAll().then(setDepartments).catch(() => {});
  }, []);

  useEffect(() => {
    fetchPendingApprovals();
  }, []);

  const refreshStats = () => {
    analyticsApi.getDashboardStats().then((s: any) => {
      setStatusCounts({
        inProgress: s?.inProgress ?? 0,
        resolved: s?.resolved ?? 0,
        rejected: s?.rejected ?? 0,
      });
    }).catch(() => {});
  };

  useSocketEvents({
    "issue:created": () => { fetchData(); fetchPendingApprovals(); refreshStats(); },
    "issue:status": () => { fetchData(); fetchPendingApprovals(); refreshStats(); },
  });

  useEffect(() => {
    refreshStats();
  }, []);

  const fetchPendingApprovals = async () => {
    try {
      const data = await issuesApi.getAll({ status: "pending_approval" });
      const list = Array.isArray(data) ? data : (data?.issues ?? []);
      setPendingApprovalIssues(list.filter((i: any) => i.approvalStatus === "pending"));
    } catch {
      setPendingApprovalIssues([]);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const filters: any = { page, limit: PAGE_SIZE };
      if (categoryFilter !== "All") filters.category = categoryFilter;
      if (statusFilter !== "All") filters.status = statusFilter;
      if (routeTypeFilter !== "All") filters.routeType = routeTypeFilter;
      if (departmentFilter !== "All") filters.department = departmentFilter;
      const data = await issuesApi.getAll(filters);
      const list = Array.isArray(data) ? data : (data?.issues ?? []);
      const totalCount = Array.isArray(data) ? data.length : (data?.total ?? list.length);
      setIssues(list);
      setTotal(totalCount);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load issues",
        variant: "destructive",
      });
      setIssues([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = () => setPage(1);

  const handleApprove = async () => {
    if (!selectedIssue) return;
    setActionLoading(true);
    try {
      const payload: { conditions?: string; timelineMonths?: number; budgetAvailableAfter?: string } = {};
      if (approveConditions.trim()) payload.conditions = approveConditions.trim();
      if (approveTimelineMonths && !isNaN(Number(approveTimelineMonths))) payload.timelineMonths = Number(approveTimelineMonths);
      if (approveBudgetAvailableAfter) payload.budgetAvailableAfter = approveBudgetAvailableAfter;
      await issuesApi.approve(selectedIssue._id, Object.keys(payload).length ? payload : undefined);
      toast({
        title: "Approved",
        description: `Issue ${selectedIssue.issueId} has been approved. Department will update timeline.`,
      });
      setApproveDialogOpen(false);
      setSelectedIssue(null);
      setApproveConditions("");
      setApproveTimelineMonths("");
      setApproveBudgetAvailableAfter("");
      fetchData();
      fetchPendingApprovals();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to approve",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedIssue) return;
    setActionLoading(true);
    try {
      await issuesApi.reject(selectedIssue._id, rejectionReason);
      toast({
        title: "Rejected",
        description: `Issue ${selectedIssue.issueId} has been rejected.`,
        variant: "destructive",
      });
      setRejectDialogOpen(false);
      setSelectedIssue(null);
      setRejectionReason("");
      fetchData();
      fetchPendingApprovals();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to reject",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const handleMarkHighPriority = async (issue: any) => {
    setAdminActionId(issue._id);
    try {
      await issuesApi.markHighPriority(issue._id);
      toast({ title: "Marked High Priority", description: `Issue ${issue.issueId} - Department notified` });
      fetchData();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setAdminActionId(null);
    }
  };

  const handleAutoAssignUnassigned = async () => {
    setAutoAssignLoading(true);
    try {
      const res = await issuesApi.autoAssignUnassignedIssues();
      const assigned = (res as any)?.assigned ?? 0;
      toast({
        title: "Auto-assign complete",
        description: `Assigned ${assigned} unassigned issue(s) to their departments by category.`,
      });
      fetchData();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setAutoAssignLoading(false);
    }
  };

  const handleRedAlert = async (issue: any) => {
    if (!confirm(`Send Red Alert for ${issue.issueId}? This will escalate to department head.`)) return;
    setAdminActionId(issue._id);
    try {
      await issuesApi.sendRedAlert(issue._id);
      toast({ title: "Red Alert Sent", description: `Issue ${issue.issueId} - Department and user notified` });
      fetchData();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setAdminActionId(null);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Issue Oversight</h1>
            <p className="text-muted-foreground">
              Monitor all issues, review high-budget approval requests, and ensure SLAs are met.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleAutoAssignUnassigned}
            disabled={autoAssignLoading}
            className="gap-2 shrink-0"
            title="Assign unassigned issues to departments by category"
          >
            <Building2 className="w-4 h-4" />
            {autoAssignLoading ? "Assigning..." : "Auto-Assign Unassigned"}
          </Button>
        </div>

        {/* Pending Approval Queue */}
        {pendingApprovalIssues.length > 0 && (
          <Card className="mb-8 border-amber-200 bg-amber-50/50 dark:bg-amber-950/20 dark:border-amber-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                Pending Approval ({pendingApprovalIssues.length})
              </CardTitle>
              <CardDescription>
                High-budget issues awaiting your approval. Approve to allow authority to proceed, or reject to close.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {pendingApprovalIssues.map((issue) => {
                  const loc = typeof issue.location === "object" ? issue.location?.address : issue.location;
                  return (
                    <div
                      key={issue._id}
                      className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-lg border border-amber-200 dark:border-amber-800 bg-card"
                    >
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className="font-mono text-sm text-muted-foreground">{issue.issueId}</span>
                          <Badge className={budgetConfig[issue.budget]?.color || ""}>{issue.budget || "medium"}</Badge>
                          <Badge variant="outline">{issue.category}</Badge>
                        </div>
                        <h3 className="font-semibold text-foreground">{issue.title}</h3>
                        <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{issue.description}</p>
                        <div className="flex flex-wrap gap-4 mt-2 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            {loc || "No location"}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {formatDate(issue.createdAt)}
                          </span>
                          {issue.reportedBy && (
                            <span className="flex items-center gap-1">
                              <User className="w-4 h-4" />
                              {issue.reportedBy.name}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                        {!issue.isHighPriority && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleMarkHighPriority(issue)}
                            disabled={actionLoading || adminActionId === issue._id}
                            title="Mark High Priority"
                          >
                            <Zap className="w-4 h-4 mr-1" />
                            High Priority
                          </Button>
                        )}
                        {!issue.redAlertAt && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleRedAlert(issue)}
                            disabled={actionLoading || adminActionId === issue._id}
                            title="Send Red Alert"
                          >
                            <AlertOctagon className="w-4 h-4 mr-1" />
                            Red Alert
                          </Button>
                        )}
                        <Link to={`/admin/issues/${issue._id}`}>
                          <Button variant="outline" size="sm">
                            <Link2 className="w-4 h-4 mr-1" />
                            View
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                          onClick={() => {
                            setSelectedIssue(issue);
                            setApproveDialogOpen(true);
                          }}
                          disabled={actionLoading}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => {
                            setSelectedIssue(issue);
                            setRejectDialogOpen(true);
                          }}
                          disabled={actionLoading}
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <Card>
            <CardContent className="pt-6 pb-4">
              <p className="text-2xl font-bold">{loading ? "—" : total}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 pb-4">
              <p className="text-2xl font-bold text-amber-600">{loading ? "—" : pendingApprovalIssues.length}</p>
              <p className="text-xs text-muted-foreground">Pending Approval</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 pb-4">
              <p className="text-2xl font-bold text-blue-600">{loading ? "—" : statusCounts.inProgress ?? 0}</p>
              <p className="text-xs text-muted-foreground">In Progress</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 pb-4">
              <p className="text-2xl font-bold text-green-600">{loading ? "—" : statusCounts.resolved ?? 0}</p>
              <p className="text-xs text-muted-foreground">Resolved</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 pb-4">
              <p className="text-2xl font-bold text-red-600">{loading ? "—" : statusCounts.rejected ?? 0}</p>
              <p className="text-xs text-muted-foreground">Rejected</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Filter Issues
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label>Category</Label>
                <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); handleFilterChange(); }}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c === "All" ? "All Categories" : c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); handleFilterChange(); }}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Statuses</SelectItem>
                    {Object.entries(statusConfig).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        {v.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Route Type</Label>
                <Select value={routeTypeFilter} onValueChange={(v) => { setRouteTypeFilter(v); handleFilterChange(); }}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Routes</SelectItem>
                    <SelectItem value="ADMIN_PATH">Admin Path</SelectItem>
                    <SelectItem value="DIRECT_PATH">Direct Path</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Department</Label>
                <Select value={departmentFilter} onValueChange={(v) => { setDepartmentFilter(v); handleFilterChange(); }}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Departments</SelectItem>
                    {departments.map((d) => (
                      <SelectItem key={d._id} value={d._id}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Issues List */}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : issues.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">No issues found.</p>
            </CardContent>
          </Card>
        ) : (
          <>
          <div className="space-y-4">
            {issues.map((issue) => {
              const loc = typeof issue.location === "object" ? issue.location?.address : issue.location;
              return (
                <Card key={issue._id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className="font-mono text-sm text-muted-foreground">{issue.issueId}</span>
                          <Badge className={statusConfig[issue.status]?.color || ""}>{statusConfig[issue.status]?.label || issue.status}</Badge>
                          {issue.routeType && (
                            <Badge variant="outline" className="text-xs">
                              {issue.routeType === 'ADMIN_PATH' ? 'Admin Path' : 'Direct Path'}
                            </Badge>
                          )}
                          {issue.budget && (
                            <Badge className={budgetConfig[issue.budget]?.color || ""}>{budgetConfig[issue.budget]?.label}</Badge>
                          )}
                          {issue.estimatedCost != null && (
                            <Badge variant="outline" className="text-xs">Est. {issue.estimatedCost.toLocaleString()}+</Badge>
                          )}
                          <Badge variant="outline">{issue.category}</Badge>
                        </div>
                        <Link to={`/admin/issues/${issue._id}`}>
                          <h3 className="font-semibold text-foreground hover:text-primary">{issue.title}</h3>
                        </Link>
                        <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{issue.description}</p>
                        <div className="flex flex-wrap gap-4 mt-2 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            {loc || "No location"}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {formatDate(issue.createdAt)}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                        {issue.status !== "rejected" && (
                          <>
                            {!issue.isHighPriority && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleMarkHighPriority(issue)}
                                disabled={adminActionId === issue._id}
                                title="Mark High Priority"
                              >
                                <Zap className="w-4 h-4 sm:mr-1" />
                                <span className="hidden sm:inline">High Priority</span>
                              </Button>
                            )}
                            {!issue.redAlertAt && (
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => handleRedAlert(issue)}
                                disabled={adminActionId === issue._id}
                                title="Send Red Alert"
                              >
                                <AlertOctagon className="w-4 h-4 sm:mr-1" />
                                <span className="hidden sm:inline">Red Alert</span>
                              </Button>
                            )}
                          </>
                        )}
                        <Link to={`/admin/issues/${issue._id}`}>
                          <Button variant="outline" size="sm">
                            View Details
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          {/* Pagination */}
          {total > PAGE_SIZE && (
            <div className="flex items-center justify-between mt-6">
              <p className="text-sm text-muted-foreground">
                Page {page} of {Math.ceil(total / PAGE_SIZE)}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= Math.ceil(total / PAGE_SIZE) || loading}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
          </>
        )}
      </main>

      {/* Approve Dialog */}
      <Dialog open={approveDialogOpen} onOpenChange={(open) => { setApproveDialogOpen(open); if (!open) setSelectedIssue(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Issue</DialogTitle>
            <DialogDescription>
              Approve to proceed, or add conditions (e.g. budget tight—allocated after a date, timeline). These are internal only—citizens receive a simple approval message.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="approve-conditions">Conditions (internal)</Label>
              <Textarea
                id="approve-conditions"
                placeholder="e.g., Budget currently tight; will be allocated after next fiscal. Phased implementation required..."
                value={approveConditions}
                onChange={(e) => setApproveConditions(e.target.value)}
                rows={3}
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="approve-timeline">Required timeline (months)</Label>
              <Input
                id="approve-timeline"
                type="number"
                min={1}
                placeholder="e.g., 6"
                value={approveTimelineMonths}
                onChange={(e) => setApproveTimelineMonths(e.target.value)}
                className="mt-2 w-32"
              />
            </div>
            <div>
              <Label htmlFor="approve-budget-date">Budget available after (date)</Label>
              <Input
                id="approve-budget-date"
                type="date"
                value={approveBudgetAvailableAfter}
                onChange={(e) => setApproveBudgetAvailableAfter(e.target.value)}
                className="mt-2 w-48"
              />
              <p className="text-xs text-muted-foreground mt-1">Use when budget is currently tight; specify when it will be allocated.</p>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setApproveDialogOpen(false)}>
                Cancel
              </Button>
              <Button className="bg-green-600 hover:bg-green-700" onClick={handleApprove} disabled={actionLoading}>
                Approve
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Issue</DialogTitle>
            <DialogDescription>
              Provide a reason for rejecting this high-budget issue (internal). The citizen will receive a professional message without internal details.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="rejection-reason">Rejection Reason (internal)</Label>
              <Textarea
                id="rejection-reason"
                placeholder="e.g., Budget constraints, duplicate issue, out of scope..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={4}
                className="mt-2"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleReject} disabled={!rejectionReason.trim() || actionLoading}>
                Reject Issue
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
