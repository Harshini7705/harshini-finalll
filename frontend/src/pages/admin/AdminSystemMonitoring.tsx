import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Activity,
    AlertCircle,
    CheckCircle2,
    Clock,
    TrendingUp,
    Users,
    FileText,
    Building2,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { analyticsApi, issuesApi, usersApi, departmentsApi } from "@/lib/api";

type DashboardStats = {
    totalIssues: number;
    pendingIssues: number;
    inProgressIssues: number;
    resolvedIssues: number;
    averageResolutionTime: number;
    issuesThisMonth: number;
    issuesLastMonth: number;
};

export default function AdminSystemMonitoring() {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [totalUsers, setTotalUsers] = useState(0);
    const [totalDepartments, setTotalDepartments] = useState(0);
    const [recentIssues, setRecentIssues] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchMonitoringData();
        // Refresh every 30 seconds
        const interval = setInterval(fetchMonitoringData, 30000);
        return () => clearInterval(interval);
    }, []);

    const fetchMonitoringData = async () => {
        try {
            const [dashboardData, usersData, departmentsData, issuesRes] = await Promise.all([
                analyticsApi.getDashboardStats(),
                usersApi.getAll(),
                departmentsApi.getAll(),
                issuesApi.getAll({ page: 1, limit: 10 }),
            ]);

            setStats(dashboardData);
            setTotalUsers(usersData.length);
            setTotalDepartments(departmentsData.length);
            const issuesList = Array.isArray(issuesRes) ? issuesRes : (issuesRes?.issues ?? []);
            setRecentIssues(issuesList.slice(0, 5));
            setLoading(false);
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to load monitoring data",
                variant: "destructive",
            });
            setLoading(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case "resolved":
                return "text-green-600";
            case "in-progress":
                return "text-blue-600";
            case "verified":
                return "text-purple-600";
            default:
                return "text-orange-600";
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case "resolved":
                return <CheckCircle2 className="w-4 h-4 text-green-600" />;
            case "in-progress":
                return <Activity className="w-4 h-4 text-blue-600" />;
            default:
                return <Clock className="w-4 h-4 text-orange-600" />;
        }
    };

    const calculateGrowth = () => {
        if (!stats || stats.issuesLastMonth === 0) return 0;
        return ((stats.issuesThisMonth - stats.issuesLastMonth) / stats.issuesLastMonth) * 100;
    };

    return (
        <div className="min-h-screen bg-background">
            <Header />
            <main className="container mx-auto px-4 py-8 max-w-7xl">
                {/* Page Header */}
                <div className="mb-8">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                        <h1 className="text-3xl font-bold text-foreground">System Monitoring</h1>
                    </div>
                    <p className="text-muted-foreground">
                        Real-time system activity, performance metrics, and health monitoring
                    </p>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="text-center">
                            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                            <p className="text-muted-foreground">Loading monitoring data...</p>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Overview Stats */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                            <Card>
                                <CardHeader className="pb-3">
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-sm font-medium text-muted-foreground">
                                            Total Issues
                                        </CardTitle>
                                        <FileText className="w-5 h-5 text-blue-600" />
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-3xl font-bold">{stats?.totalIssues || 0}</div>
                                    <p className="text-xs text-muted-foreground mt-1">All time</p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="pb-3">
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-sm font-medium text-muted-foreground">
                                            Active Users
                                        </CardTitle>
                                        <Users className="w-5 h-5 text-emerald-600" />
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-3xl font-bold">{totalUsers}</div>
                                    <p className="text-xs text-muted-foreground mt-1">Registered users</p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="pb-3">
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-sm font-medium text-muted-foreground">
                                            Departments
                                        </CardTitle>
                                        <Building2 className="w-5 h-5 text-purple-600" />
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-3xl font-bold">{totalDepartments}</div>
                                    <p className="text-xs text-muted-foreground mt-1">Active departments</p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="pb-3">
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-sm font-medium text-muted-foreground">
                                            Monthly Growth
                                        </CardTitle>
                                        <TrendingUp className="w-5 h-5 text-orange-600" />
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-3xl font-bold">
                                        {calculateGrowth() > 0 ? "+" : ""}
                                        {calculateGrowth().toFixed(1)}%
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-1">vs last month</p>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Issue Status Breakdown */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                            <Card className="border-l-4 border-l-orange-500">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">
                                        Pending Issues
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-center gap-3">
                                        <AlertCircle className="w-8 h-8 text-orange-600" />
                                        <div className="text-3xl font-bold">{stats?.pendingIssues || 0}</div>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-2">Awaiting verification</p>
                                </CardContent>
                            </Card>

                            <Card className="border-l-4 border-l-blue-500">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">
                                        In Progress
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-center gap-3">
                                        <Activity className="w-8 h-8 text-blue-600" />
                                        <div className="text-3xl font-bold">{stats?.inProgressIssues || 0}</div>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-2">Being worked on</p>
                                </CardContent>
                            </Card>

                            <Card className="border-l-4 border-l-green-500">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">
                                        Resolved
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-center gap-3">
                                        <CheckCircle2 className="w-8 h-8 text-green-600" />
                                        <div className="text-3xl font-bold">{stats?.resolvedIssues || 0}</div>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-2">Successfully resolved</p>
                                </CardContent>
                            </Card>

                            <Card className="border-l-4 border-l-purple-500">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">
                                        Avg Resolution Time
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-center gap-3">
                                        <Clock className="w-8 h-8 text-purple-600" />
                                        <div className="text-3xl font-bold">
                                            {stats?.averageResolutionTime
                                                ? `${Math.round(stats.averageResolutionTime)}d`
                                                : "N/A"}
                                        </div>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-2">Days to resolve</p>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Monthly Activity */}
                        <Card className="mb-8">
                            <CardHeader>
                                <CardTitle>Monthly Activity</CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">Issue submissions trend</p>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-medium">This Month</span>
                                            <span className="text-2xl font-bold text-primary">
                                                {stats?.issuesThisMonth || 0}
                                            </span>
                                        </div>
                                        <div className="w-full bg-muted rounded-full h-3">
                                            <div
                                                className="bg-primary rounded-full h-3 transition-all"
                                                style={{
                                                    width: `${Math.min(100, ((stats?.issuesThisMonth || 0) / Math.max(stats?.issuesThisMonth || 1, stats?.issuesLastMonth || 1)) * 100)}%`,
                                                }}
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-medium">Last Month</span>
                                            <span className="text-2xl font-bold text-muted-foreground">
                                                {stats?.issuesLastMonth || 0}
                                            </span>
                                        </div>
                                        <div className="w-full bg-muted rounded-full h-3">
                                            <div
                                                className="bg-muted-foreground/50 rounded-full h-3 transition-all"
                                                style={{
                                                    width: `${Math.min(100, ((stats?.issuesLastMonth || 0) / Math.max(stats?.issuesThisMonth || 1, stats?.issuesLastMonth || 1)) * 100)}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Recent Activity */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Recent Issues</CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">Latest reported issues</p>
                            </CardHeader>
                            <CardContent>
                                {recentIssues.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                        No recent issues found
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {recentIssues.map((issue) => (
                                            <div
                                                key={issue._id}
                                                className="flex items-start gap-4 p-4 rounded-lg border hover:bg-muted/50 transition-colors"
                                            >
                                                <div className="mt-1">{getStatusIcon(issue.status)}</div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="flex-1">
                                                            <h4 className="font-medium text-sm truncate">{issue.title}</h4>
                                                            <p className="text-xs text-muted-foreground mt-1">
                                                                {issue.category} • {typeof issue.location === 'object' ? issue.location?.address || 'N/A' : issue.location}
                                                            </p>
                                                        </div>
                                                        <span
                                                            className={`text-xs font-medium capitalize ${getStatusColor(issue.status)}`}
                                                        >
                                                            {issue.status.replace("-", " ")}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                                                        <span>ID: {issue.issueId || issue.friendlyId || issue._id?.slice(-6)}</span>
                                                        <span>
                                                            {new Date(issue.createdAt).toLocaleDateString(undefined, {
                                                                month: "short",
                                                                day: "numeric",
                                                                hour: "2-digit",
                                                                minute: "2-digit",
                                                            })}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </>
                )}
            </main>
        </div >
    );
}
