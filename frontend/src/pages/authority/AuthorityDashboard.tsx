import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    Eye,
    ClipboardList,
    ArrowRight,
    CheckCircle2,
    FileBarChart,
} from "lucide-react";
import { issuesApi, departmentsApi } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { getDepartmentBySlug, getDepartmentTheme, getDepartmentDashboardPath, getSlugFromDepartmentName } from "@/lib/departments";
import { countByStatusGroup } from "@/lib/statusUtils";

const REFRESH_INTERVAL_MS = 30_000;

const CATEGORY_TO_DEPARTMENT: Record<string, string> = {
    water: "Water Department",
    roads: "Roads Department",
    electricity: "Electricity Department",
    sanitation: "Sanitation Department",
    parks: "Parks Department",
    streetlights: "Streetlights Department",
    drainage: "Drainage Department",
    traffic: "Traffic Department",
    environment: "Environment Department",
    "animal control": "Animal Control Department",
    other: "Other Department",
};

const CATEGORY_COLORS = ["#0ea5e9", "#22c55e", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316", "#6366f1", "#84cc16"];

function daysSince(dateStr: string): number {
    if (!dateStr) return 0;
    const d = new Date(dateStr);
    const now = new Date();
    return Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
}

export default function AuthorityDashboard() {
    const navigate = useNavigate();
    const { slug } = useParams<{ slug: string }>();
    const { user } = useAuth();
    const departmentInfo = slug ? getDepartmentBySlug(slug) : null;
    const theme = slug ? getDepartmentTheme(slug) : null;
    const departmentName = user?.department && typeof user.department === "object" ? user.department?.name : (departmentInfo?.name ?? "Authority");
    const [issues, setIssues] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [categoryDetailOpen, setCategoryDetailOpen] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const fetchRef = useRef<(() => Promise<void>) | null>(null);

    const departmentId = user?.department?._id || user?.department || null;
    const hasDepartment = Boolean(departmentId);

    // Redirect to department-specific dashboard when user has department but we're on generic /dashboard
    useEffect(() => {
        if (!slug && user?.department && typeof user.department === "object" && user.department?.name) {
            const deptSlug = getSlugFromDepartmentName(user.department.name);
            if (deptSlug) navigate(getDepartmentDashboardPath(deptSlug), { replace: true });
        }
    }, [slug, user?.department, user?.department?.name, navigate]);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            let data: any[] = [];
            if (departmentId) {
                const res = await departmentsApi.getIssues(departmentId);
                data = Array.isArray(res) ? res : (res?.issues ?? []);
            } else {
                const res = await issuesApi.getAll({ limit: 500 });
                data = Array.isArray(res) ? res : (res?.issues ?? []);
            }
            setIssues(data);
        } catch {
            setIssues([]);
        } finally {
            setLoading(false);
        }
    }, [departmentId]);

    useEffect(() => {
        fetchRef.current = fetchData;
    }, [fetchData]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    useEffect(() => {
        const id = setInterval(() => fetchRef.current?.(), REFRESH_INTERVAL_MS);
        return () => clearInterval(id);
    }, []);

    // Derive counts from issues list using consistent status grouping (pending/assigned/verified/pending_approval, in-progress/under_review/escalated, resolved)
    const { pending, inProgress, resolved, total } = countByStatusGroup(issues);
    const redAlertIssues = issues.filter((i) => (i.redAlertAt || i.isHighPriority) && i.status !== "resolved");
    const hasRedAlert = redAlertIssues.length > 0;

    // Issues by category for department view
    const byCategory = Object.entries(
        issues.reduce((acc: Record<string, number>, i: any) => {
            const cat = i.category || "other";
            acc[cat] = (acc[cat] || 0) + 1;
            return acc;
        }, {})
    ).map(([name, value]) => ({ name, value }));

    return (
        <div className={`min-h-screen bg-gradient-to-br ${hasRedAlert ? "from-red-50 via-red-50/50 to-slate-100" : theme ? theme.bgGradient : "from-slate-50 via-slate-50 to-slate-100"}`}>
            <Header />

            {/* Red Alert / High Priority Banner */}
            {hasRedAlert && (
                <div className="bg-red-600 text-white border-b-4 border-red-800 shadow-lg">
                    <div className="container mx-auto px-4 py-4 max-w-6xl">
                        <div className="flex items-center gap-3">
                            <span className="text-2xl font-bold animate-pulse">⚠</span>
                            <div>
                                <p className="font-bold text-lg">This issue has been marked as High Priority by Admin. Immediate action required.</p>
                                <p className="text-sm text-red-100">
                                    {redAlertIssues.length} issue(s) require urgent attention.{" "}
                                    <Link to={hasDepartment ? "/authority/departments/issues" : "/authority/issue-management"} className="underline font-medium">
                                        View & take action →
                                    </Link>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <main className="container mx-auto px-4 py-8 max-w-6xl">
                {/* Department Name - Main Heading */}
                <div className={`mb-8 p-6 rounded-2xl border-2 shadow-lg ${theme ? `bg-gradient-to-br ${theme.gradient} border-slate-200/80` : "bg-white border-slate-200"}`}>
                    <div className="flex items-center gap-4">
                        {departmentInfo && (
                            <span className={`text-5xl drop-shadow-md ${slug === "parks" || slug === "water" ? "animate-float" : ""}`}>
                                {departmentInfo.icon}
                            </span>
                        )}
                        <div>
                            <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-1">
                                {departmentName}
                            </h1>
                            <p className="text-slate-600 text-lg">
                                {user?.department
                                    ? "Monitor and manage civic issues assigned to your department"
                                    : "Monitor and manage civic issues across your jurisdiction"}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Module Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Issue Management - admin/supervisor only (no department) */}
                    {!hasDepartment && (
                        <Card className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-l-4 border-l-purple-500 bg-white">
                            <CardHeader className="pb-4">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 rounded-lg bg-purple-500/10 flex items-center justify-center">
                                            <ClipboardList className="w-6 h-6 text-purple-600" />
                                        </div>
                                        <div>
                                            <CardTitle className="text-xl text-slate-900">Issue Management</CardTitle>
                                        </div>
                                    </div>
                                </div>
                                <CardDescription className="text-base mt-3 text-slate-600">
                                    Manage issues, assign departments, and set priorities
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <p className="text-sm text-slate-500">
                                    Filter issues by category, location, and status. Assign departments and set priority levels for efficient management.
                                </p>
                                <Link to="/authority/issue-management" className="block">
                                    <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white group-hover:shadow-md transition-all">
                                        Manage Issues
                                        <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                                    </Button>
                                </Link>
                            </CardContent>
                        </Card>
                    )}

                    {/* View Issues */}
                    <Card className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-l-4 border-l-blue-500 bg-white">
                        <CardHeader className="pb-4">
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-lg bg-blue-500/10 flex items-center justify-center">
                                        <Eye className="w-6 h-6 text-blue-600" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-xl text-slate-900">View Issues</CardTitle>
                                    </div>
                                </div>
                            </div>
                            <CardDescription className="text-base mt-3 text-slate-600">
                                View and manage all reported civic issues
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <p className="text-sm text-slate-500">
                                Access a comprehensive list of all civic issues reported by citizens in your jurisdiction.
                            </p>
                            <div className="flex gap-2">
                                <Link to="/authority/departments/issues" className="flex-1">
                                    <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white group-hover:shadow-md transition-all">
                                        Department Issues
                                        <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                                    </Button>
                                </Link>
                                {!hasDepartment && (
                                    <Link to="/issues" className="flex-1">
                                        <Button variant="outline" className="w-full">
                                            All Issues
                                        </Button>
                                    </Link>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Issue Tracking & Status */}
                    <Card className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-l-4 border-l-emerald-500 bg-white">
                        <CardHeader className="pb-4">
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                                        <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-xl text-slate-900">Issue Tracking & Status</CardTitle>
                                    </div>
                                </div>
                            </div>
                            <CardDescription className="text-base mt-3 text-slate-600">
                                Update status and communicate with citizens
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <p className="text-sm text-slate-500">
                                Change issue status (Pending, In Progress, Resolved), respond to comments, and send notifications to citizens.
                            </p>
                            <Link to="/authority/issue-tracking" className="block">
                                <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white group-hover:shadow-md transition-all">
                                    Track & Update
                                    <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                                </Button>
                            </Link>
                        </CardContent>
                    </Card>

                    {/* Reporting */}
                    <Card className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-l-4 border-l-amber-500 bg-white">
                        <CardHeader className="pb-4">
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-lg bg-amber-500/10 flex items-center justify-center">
                                        <FileBarChart className="w-6 h-6 text-amber-600" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-xl text-slate-900">Reporting</CardTitle>
                                    </div>
                                </div>
                            </div>
                            <CardDescription className="text-base mt-3 text-slate-600">
                                Generate reports and analytics
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <p className="text-sm text-slate-500">
                                Create and download reports on issue trends, resolution rates, and department performance.
                            </p>
                            <Link to="/authority/reports" className="block">
                                <Button className="w-full bg-amber-600 hover:bg-amber-700 text-white group-hover:shadow-md transition-all">
                                    Generate Reports
                                    <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                                </Button>
                            </Link>
                        </CardContent>
                    </Card>
                </div>

                {/* Issues by Department/Category */}
                {!loading && byCategory.length > 0 && (
                    <div className="mt-10 mb-10">
                        <h2 className="text-xl font-bold text-slate-900 mb-4">Issues by Department</h2>
                        <p className="text-sm text-slate-600 mb-4">
                            {departmentId ? "Click a department to view reported issues in your jurisdiction" : "Click a department to view reported issues"}
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                            {byCategory.map((cat, i) => (
                                <Card
                                    key={cat.name}
                                    className="cursor-pointer hover:shadow-lg hover:-translate-y-0.5 transition-all border-l-4 bg-white"
                                    style={{ borderLeftColor: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}
                                    onClick={() => {
                                        setSelectedCategory(cat.name);
                                        setCategoryDetailOpen(true);
                                    }}
                                >
                                    <CardContent className="p-4">
                                        <p className="text-sm font-medium text-slate-900 capitalize">
                                            {CATEGORY_TO_DEPARTMENT[cat.name] || `${cat.name} Department`}
                                        </p>
                                        <p className="text-2xl font-bold mt-1" style={{ color: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}>
                                            {cat.value}
                                        </p>
                                        <p className="text-xs text-slate-500 mt-1">problems reported</p>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                )}

                {/* Quick Stats Section - from issues list (same as Monthly Report & Issue Management) */}
                <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-4">
                    {loading && issues.length === 0 ? (
                        <>
                            {[1, 2, 3, 4].map((i) => (
                                <div key={i} className="bg-white rounded-lg border border-slate-200 p-4 text-center">
                                    <div className="h-8 w-12 bg-slate-200 rounded animate-pulse mx-auto" />
                                    <p className="text-xs text-slate-500 mt-2">—</p>
                                </div>
                            ))}
                        </>
                    ) : (
                        <>
                            <div className="bg-white rounded-lg border border-slate-200 p-4 text-center">
                                <p className="text-2xl font-bold text-slate-900">{total}</p>
                                <p className="text-xs text-slate-600 mt-1">Total Issues</p>
                            </div>
                            <div className="bg-white rounded-lg border border-slate-200 p-4 text-center">
                                <p className="text-2xl font-bold text-amber-600">{pending}</p>
                                <p className="text-xs text-slate-600 mt-1">Pending</p>
                            </div>
                            <div className="bg-white rounded-lg border border-slate-200 p-4 text-center">
                                <p className="text-2xl font-bold text-blue-600">{inProgress}</p>
                                <p className="text-xs text-slate-600 mt-1">In Progress</p>
                            </div>
                            <div className="bg-white rounded-lg border border-slate-200 p-4 text-center">
                                <p className="text-2xl font-bold text-green-600">{resolved}</p>
                                <p className="text-xs text-slate-600 mt-1">Resolved</p>
                            </div>
                        </>
                    )}
                </div>
            </main>

            {/* Category Detail Dialog */}
            <Dialog open={categoryDetailOpen} onOpenChange={setCategoryDetailOpen}>
                <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
                    <DialogHeader>
                        <DialogTitle>
                            {selectedCategory
                                ? `${CATEGORY_TO_DEPARTMENT[selectedCategory] || `${selectedCategory} Department`} – Reported Issues`
                                : "Department Issues"}
                        </DialogTitle>
                        <DialogDescription>
                            Date reported, problem type, and days since report. Click View to see full details.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="overflow-y-auto flex-1 -mx-6 px-6">
                        {selectedCategory && (
                            <div className="space-y-3">
                                {issues
                                    .filter((i) => (i.category || "other").toLowerCase() === selectedCategory.toLowerCase())
                                    .sort((a, b) => new Date((b.createdAt || 0)).getTime() - new Date((a.createdAt || 0)).getTime())
                                    .map((issue) => (
                                        <div
                                            key={issue._id}
                                            className="flex items-center justify-between gap-4 p-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors"
                                        >
                                            <div className="flex-1 min-w-0">
                                                <p className="font-medium text-slate-900 truncate">{issue.title || "Untitled"}</p>
                                                <div className="flex flex-wrap gap-3 mt-1 text-sm text-slate-600">
                                                    <span>
                                                        Reported: {issue.createdAt ? new Date(issue.createdAt).toLocaleDateString() : "—"}
                                                    </span>
                                                    <span className="font-medium">
                                                        {daysSince(issue.createdAt)} day{daysSince(issue.createdAt) !== 1 ? "s" : ""} ago
                                                    </span>
                                                </div>
                                            </div>
                                            <Button
                                                size="sm"
                                                className="bg-blue-600 hover:bg-blue-700"
                                                onClick={() => {
                                                    setCategoryDetailOpen(false);
                                                    navigate(`/issues/${issue._id}`);
                                                }}
                                            >
                                                View
                                            </Button>
                                        </div>
                                    ))}
                                {issues.filter((i) => (i.category || "other").toLowerCase() === selectedCategory.toLowerCase()).length === 0 && (
                                    <p className="text-slate-600 text-center py-8">No issues in this category.</p>
                                )}
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
