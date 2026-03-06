import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { issuesApi, departmentsApi } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { MapPin, Calendar, User, Building2, AlertTriangle, DollarSign, Send, LayoutGrid, List } from "lucide-react";
import { Link } from "react-router-dom";
import { IssueKanban } from "@/components/issues/IssueKanban";
import { countByStatusGroup } from "@/lib/statusUtils";

const statusConfig: Record<string, { label: string; color: string }> = {
    pending: { label: "Reported", color: "bg-yellow-100 text-yellow-800 border-yellow-200" },
    assigned: { label: "Reported", color: "bg-yellow-100 text-yellow-800 border-yellow-200" },
    verified: { label: "Verified", color: "bg-blue-100 text-blue-800 border-blue-200" },
    pending_approval: { label: "Pending Approval", color: "bg-amber-100 text-amber-800 border-amber-200" },
    "in-progress": { label: "In Progress", color: "bg-purple-100 text-purple-800 border-purple-200" },
    resolved: { label: "Resolved", color: "bg-green-100 text-green-800 border-green-200" },
    rejected: { label: "Rejected", color: "bg-red-100 text-red-800 border-red-200" },
    escalated: { label: "Escalated (Red Alert)", color: "bg-red-200 text-red-900 border-red-400 font-semibold" },
};

const STATUS_OPTIONS = [
    { value: "pending", label: "Reported" },
    { value: "assigned", label: "Assigned" },
    { value: "verified", label: "Verified" },
    { value: "in-progress", label: "In Progress" },
    { value: "resolved", label: "Resolved" },
    { value: "rejected", label: "Rejected" },
];

const budgetConfig: Record<string, { label: string; color: string }> = {
    low: { label: "Low", color: "bg-gray-100 text-gray-800 border-gray-200" },
    medium: { label: "Medium", color: "bg-orange-100 text-orange-800 border-orange-200" },
    high: { label: "High", color: "bg-red-100 text-red-800 border-red-200" },
};

const priorityConfig = {
    low: { label: "Low", color: "bg-gray-100 text-gray-800 border-gray-200" },
    medium: { label: "Medium", color: "bg-orange-100 text-orange-800 border-orange-200" },
    high: { label: "High", color: "bg-red-100 text-red-800 border-red-200" },
};

export default function AuthorityIssueManagement() {
    const navigate = useNavigate();
    const { user, role } = useAuth();
    const departmentId = user?.department?._id || user?.department || null;
    const hasDepartment = Boolean(departmentId);

    const [issues, setIssues] = useState<any[]>([]);
    const [departments, setDepartments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // Action states
    const [selectedIssue, setSelectedIssue] = useState<any | null>(null);
    const [assignDialogOpen, setAssignDialogOpen] = useState(false);
    const [priorityDialogOpen, setPriorityDialogOpen] = useState(false);
    const [budgetDialogOpen, setBudgetDialogOpen] = useState(false);
    const [selectedDepartment, setSelectedDepartment] = useState("");
    const [selectedPriority, setSelectedPriority] = useState("");
    const [selectedBudget, setSelectedBudget] = useState("");
    const [viewMode, setViewMode] = useState<"list" | "kanban">("list");
    const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);

    const redAlertIssues = issues.filter((i) => (i.redAlertAt || i.isHighPriority) && i.status !== "resolved");
    const hasRedAlert = redAlertIssues.length > 0;

    // Department users: redirect to dashboard (Issue Management is admin/supervisor only)
    useEffect(() => {
        if (role === "authority" && hasDepartment) {
            navigate("/dashboard", { replace: true });
        }
    }, [role, hasDepartment, navigate]);

    useEffect(() => {
        if (role === "authority" && hasDepartment) return;
        fetchData();
    }, [role, hasDepartment]);

    const fetchData = async () => {
        try {
            const [issuesRes, deptData] = await Promise.all([
                issuesApi.getAll({ limit: 500 }),
                departmentsApi.getAll(),
            ]);
            const issuesData = Array.isArray(issuesRes) ? issuesRes : (issuesRes?.issues ?? []);
            setIssues(issuesData);
            setDepartments(deptData);
            setLoading(false);
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to load data",
                variant: "destructive",
            });
            setLoading(false);
        }
    };

    const handleStatusChange = async (issueId: string, newStatus: string) => {
        setStatusUpdatingId(issueId);
        try {
            await issuesApi.updateStatus(issueId, newStatus);
            toast({
                title: "Status updated",
                description: `Issue status changed to ${statusConfig[newStatus as keyof typeof statusConfig]?.label || newStatus}. Citizen will be notified.`,
            });
            setIssues((prev) =>
                prev.map((i) => {
                    if (i._id !== issueId) return i;
                    const updated = { ...i, status: newStatus };
                    if (newStatus === "resolved") {
                        updated.isHighPriority = false;
                        updated.redAlertAt = null;
                        updated.redAlertBy = undefined;
                    }
                    return updated;
                })
            );
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to update status",
                variant: "destructive",
            });
        } finally {
            setStatusUpdatingId(null);
        }
    };

    const handleAssignDepartment = async () => {
        if (!selectedIssue || !selectedDepartment) return;

        try {
            await issuesApi.assignIssue(selectedIssue._id, { department: selectedDepartment });
            toast({
                title: "Success",
                description: "Issue assigned to department successfully",
            });
            setAssignDialogOpen(false);
            setSelectedDepartment("");
            fetchData();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to assign department",
                variant: "destructive",
            });
        }
    };

    const handleSetPriority = async () => {
        if (!selectedIssue || !selectedPriority) return;

        try {
            await issuesApi.setPriority(selectedIssue._id, selectedPriority);
            toast({
                title: "Success",
                description: `Priority set to ${selectedPriority}`,
            });
            setPriorityDialogOpen(false);
            setSelectedPriority("");
            fetchData();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to set priority",
                variant: "destructive",
            });
        }
    };

    const handleSetBudget = async () => {
        if (!selectedIssue || !selectedBudget) return;

        try {
            await issuesApi.setBudget(selectedIssue._id, selectedBudget);
            toast({
                title: "Success",
                description: `Budget set to ${selectedBudget}`,
            });
            setBudgetDialogOpen(false);
            setSelectedBudget("");
            fetchData();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to set budget",
                variant: "destructive",
            });
        }
    };

    const handleRequestApproval = async (issue: any) => {
        try {
            await issuesApi.requestApproval(issue._id);
            toast({
                title: "Approval requested",
                description: "Admin has been notified. You can proceed once approved.",
            });
            fetchData();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to request approval",
                variant: "destructive",
            });
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    // Department users are redirected; show loading during redirect
    if (role === "authority" && hasDepartment) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className={`min-h-screen ${hasRedAlert ? "bg-red-50/20" : "bg-background"}`}>
            <Header />
            {hasRedAlert && (
                <div className="bg-red-600 text-white border-b-4 border-red-800 shadow-lg">
                    <div className="container mx-auto px-4 py-4 max-w-7xl">
                        <div className="flex items-center gap-3">
                            <span className="text-2xl font-bold animate-pulse">⚠</span>
                            <div>
                                <p className="font-bold text-lg">Red Alert / High Priority – Immediate action required</p>
                                <p className="text-sm text-red-100">
                                    {redAlertIssues.length} issue(s) require urgent attention. Resolve them below.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            <main className="container mx-auto px-4 py-8 max-w-7xl">
                {/* Page Header */}
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-foreground mb-2">Issue Management</h1>
                    <p className="text-muted-foreground">
                        View, filter, and manage civic issues. Assign departments and set priorities.
                    </p>
                </div>

                {/* Issue counts - from loaded data (consistent status grouping) */}
                {(() => {
                    const counts = countByStatusGroup(issues);
                    return (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                            <Card>
                                <CardContent className="pt-6 pb-4">
                                    <p className="text-2xl font-bold text-foreground">
                                        {loading ? "—" : counts.total}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">Total Issues</p>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardContent className="pt-6 pb-4">
                                    <p className="text-2xl font-bold text-amber-600">
                                        {loading ? "—" : counts.pending}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">Pending</p>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardContent className="pt-6 pb-4">
                                    <p className="text-2xl font-bold text-blue-600">
                                        {loading ? "—" : counts.inProgress}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">In Progress</p>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardContent className="pt-6 pb-4">
                                    <p className="text-2xl font-bold text-green-600">
                                        {loading ? "—" : counts.resolved}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">Resolved</p>
                                </CardContent>
                            </Card>
                        </div>
                    );
                })()}

                {/* View mode toggle */}
                <div className="mb-6 flex items-center justify-between flex-wrap gap-2">
                    <p className="text-sm text-muted-foreground">
                        {issues.length} issue{issues.length !== 1 ? "s" : ""}
                    </p>
                    <div className="flex items-center gap-2">
                        <Button
                            variant={viewMode === "list" ? "default" : "outline"}
                            size="sm"
                            onClick={() => setViewMode("list")}
                        >
                            <List className="w-4 h-4 mr-1" />
                            List
                        </Button>
                        <Button
                            variant={viewMode === "kanban" ? "default" : "outline"}
                            size="sm"
                            onClick={() => setViewMode("kanban")}
                        >
                            <LayoutGrid className="w-4 h-4 mr-1" />
                            Kanban
                        </Button>
                    </div>
                </div>

                {/* Issues List */}
                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : issues.length === 0 ? (
                    <Card>
                        <CardContent className="py-12 text-center">
                            <p className="text-muted-foreground">No issues found.</p>
                        </CardContent>
                    </Card>
                ) : viewMode === "kanban" ? (
                    <IssueKanban issues={issues} />
                ) : (
                    <div className="space-y-4">
                        {issues.map((issue) => {
                            const location = typeof issue.location === 'object'
                                ? issue.location?.address
                                : issue.location;

                            return (
                                <Card key={issue._id} className="hover:shadow-lg transition-shadow">
                                    <CardContent className="p-6">
                                        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                                            {/* Issue Details */}
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-2 flex-wrap">
                                                    <span className="font-mono text-sm text-muted-foreground">
                                                        {issue.friendlyId || issue._id.slice(-6)}
                                                    </span>
                                                    <Select
                                                        value={issue.status || "pending"}
                                                        onValueChange={(v) => handleStatusChange(issue._id, v)}
                                                        disabled={statusUpdatingId === issue._id}
                                                    >
                                                        <SelectTrigger className="w-[140px] h-8">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {STATUS_OPTIONS.map((opt) => (
                                                                <SelectItem key={opt.value} value={opt.value}>
                                                                    {opt.label}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    {issue.priority && (
                                                        <Badge className={`${priorityConfig[issue.priority as keyof typeof priorityConfig]?.color} border`}>
                                                            {priorityConfig[issue.priority as keyof typeof priorityConfig]?.label}
                                                        </Badge>
                                                    )}
                                                    {issue.budget && (
                                                        <Badge className={`${budgetConfig[issue.budget]?.color || ''} border`}>
                                                            {budgetConfig[issue.budget]?.label}
                                                        </Badge>
                                                    )}
                                                    <Badge variant="outline">{issue.category}</Badge>
                                                </div>

                                                <Link to={`/authority/issues/${issue._id}`}>
                                                    <h3 className="font-semibold text-lg text-foreground hover:text-primary mb-2">
                                                        {issue.title}
                                                    </h3>
                                                </Link>

                                                <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                                                    {issue.description}
                                                </p>

                                                <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                                                    <span className="flex items-center gap-1.5">
                                                        <MapPin className="w-4 h-4" />
                                                        {location || 'No location'}
                                                    </span>
                                                    <span className="flex items-center gap-1.5">
                                                        <Calendar className="w-4 h-4" />
                                                        {formatDate(issue.createdAt)}
                                                    </span>
                                                    {issue.createdBy && (
                                                        <span className="flex items-center gap-1.5">
                                                            <User className="w-4 h-4" />
                                                            {issue.createdBy.name || 'Anonymous'}
                                                        </span>
                                                    )}
                                                    {issue.department && (
                                                        <span className="flex items-center gap-1.5">
                                                            <Building2 className="w-4 h-4" />
                                                            {issue.department.name}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Action Buttons */}
                                            <div className="flex flex-col gap-2 lg:min-w-[200px]">
                                                <Dialog open={assignDialogOpen && selectedIssue?._id === issue._id} onOpenChange={setAssignDialogOpen}>
                                                    <DialogTrigger asChild>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="w-full"
                                                            onClick={() => setSelectedIssue(issue)}
                                                        >
                                                            <Building2 className="w-4 h-4 mr-2" />
                                                            Assign Department
                                                        </Button>
                                                    </DialogTrigger>
                                                    <DialogContent>
                                                        <DialogHeader>
                                                            <DialogTitle>Assign to Department</DialogTitle>
                                                            <DialogDescription>
                                                                Select a department to handle this issue
                                                            </DialogDescription>
                                                        </DialogHeader>
                                                        <div className="space-y-4 py-4">
                                                            <div className="space-y-2">
                                                                <Label>Department</Label>
                                                                <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                                                                    <SelectTrigger>
                                                                        <SelectValue placeholder="Select department" />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        {departments.map((dept) => (
                                                                            <SelectItem key={dept._id} value={dept._id}>
                                                                                {dept.name} - {dept.category}
                                                                            </SelectItem>
                                                                        ))}
                                                                    </SelectContent>
                                                                </Select>
                                                            </div>
                                                            <Button onClick={handleAssignDepartment} disabled={!selectedDepartment} className="w-full">
                                                                Assign
                                                            </Button>
                                                        </div>
                                                    </DialogContent>
                                                </Dialog>

                                                <Dialog open={priorityDialogOpen && selectedIssue?._id === issue._id} onOpenChange={setPriorityDialogOpen}>
                                                    <DialogTrigger asChild>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="w-full"
                                                            onClick={() => setSelectedIssue(issue)}
                                                        >
                                                            <AlertTriangle className="w-4 h-4 mr-2" />
                                                            Set Priority
                                                        </Button>
                                                    </DialogTrigger>
                                                    <DialogContent>
                                                        <DialogHeader>
                                                            <DialogTitle>Set Priority</DialogTitle>
                                                            <DialogDescription>
                                                                Assign a priority level to this issue
                                                            </DialogDescription>
                                                        </DialogHeader>
                                                        <div className="space-y-4 py-4">
                                                            <div className="space-y-2">
                                                                <Label>Priority Level</Label>
                                                                <Select value={selectedPriority} onValueChange={setSelectedPriority}>
                                                                    <SelectTrigger>
                                                                        <SelectValue placeholder="Select priority" />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        <SelectItem value="low">Low</SelectItem>
                                                                        <SelectItem value="medium">Medium</SelectItem>
                                                                        <SelectItem value="high">High</SelectItem>
                                                                    </SelectContent>
                                                                </Select>
                                                            </div>
                                                            <Button onClick={handleSetPriority} disabled={!selectedPriority} className="w-full">
                                                                Set Priority
                                                            </Button>
                                                        </div>
                                                    </DialogContent>
                                                </Dialog>

                                                <Dialog open={budgetDialogOpen && selectedIssue?._id === issue._id} onOpenChange={setBudgetDialogOpen}>
                                                    <DialogTrigger asChild>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="w-full"
                                                            onClick={() => { setSelectedIssue(issue); setSelectedBudget(issue.budget || 'medium'); }}
                                                        >
                                                            <DollarSign className="w-4 h-4 mr-2" />
                                                            Set Budget
                                                        </Button>
                                                    </DialogTrigger>
                                                    <DialogContent>
                                                        <DialogHeader>
                                                            <DialogTitle>Set Budget</DialogTitle>
                                                            <DialogDescription>
                                                                Budget classification determines workflow. High budget requires admin approval.
                                                            </DialogDescription>
                                                        </DialogHeader>
                                                        <div className="space-y-4 py-4">
                                                            <div className="space-y-2">
                                                                <Label>Budget Level</Label>
                                                                <Select value={selectedBudget} onValueChange={setSelectedBudget}>
                                                                    <SelectTrigger>
                                                                        <SelectValue placeholder="Select budget" />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        <SelectItem value="low">Low - Direct resolution</SelectItem>
                                                                        <SelectItem value="medium">Medium - Direct resolution</SelectItem>
                                                                        <SelectItem value="high">High - Admin approval required</SelectItem>
                                                                    </SelectContent>
                                                                </Select>
                                                            </div>
                                                            <Button onClick={handleSetBudget} disabled={!selectedBudget} className="w-full">
                                                                Set Budget
                                                            </Button>
                                                        </div>
                                                    </DialogContent>
                                                </Dialog>

                                                {issue.budget === 'high' && issue.approvalStatus !== 'approved' && issue.approvalStatus !== 'pending' && issue.status !== 'rejected' && (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="w-full border-amber-300 text-amber-700 hover:bg-amber-50"
                                                        onClick={() => handleRequestApproval(issue)}
                                                    >
                                                        <Send className="w-4 h-4 mr-2" />
                                                        Request Approval
                                                    </Button>
                                                )}

                                                <Link to={`/authority/issues/${issue._id}`} className="w-full">
                                                    <Button variant="default" size="sm" className="w-full">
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
                )}
            </main>
        </div>
    );
}
