import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown, Activity } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { issuesApi } from "@/lib/api";
import { countByStatusGroup } from "@/lib/statusUtils";

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function AnalyticsDashboard() {
    const [stats, setStats] = useState<any>(null);
    const [issues, setIssues] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchAnalytics();
    }, []);

    const fetchAnalytics = async () => {
        try {
            const issuesData = await issuesApi.getAll({ limit: 5000 });
            const list = Array.isArray(issuesData) ? issuesData : (issuesData as any)?.issues ?? [];
            setIssues(list);
            const now = new Date();
            const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
            const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const thisMonthIssues = list.filter((i) => new Date(i.createdAt) >= thisMonthStart);
            const lastMonthIssues = list.filter((i) => {
                const d = new Date(i.createdAt);
                return d >= lastMonthStart && d < thisMonthStart;
            });
            const resolvedWithTime = list.filter((i) => i.status === "resolved" && i.resolvedAt && i.createdAt);
            const avgResolutionDays =
                resolvedWithTime.length > 0
                    ? resolvedWithTime.reduce((sum, i) => {
                          const days = (new Date(i.resolvedAt).getTime() - new Date(i.createdAt).getTime()) / (1000 * 60 * 60 * 24);
                          return sum + days;
                      }, 0) / resolvedWithTime.length
                    : 0;
            const counts = countByStatusGroup(list);
            setStats({
                total: counts.total,
                pending: counts.pending,
                inProgress: counts.inProgress,
                resolved: counts.resolved,
                thisMonth: thisMonthIssues.length,
                lastMonth: lastMonthIssues.length,
                avgResolutionDays: Math.round(avgResolutionDays * 10) / 10,
            });
            setLoading(false);
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to load analytics",
                variant: "destructive",
            });
            setLoading(false);
        }
    };

    // Process data for charts
    const categoryData = issues.reduce((acc: any, issue) => {
        const category = issue.category || 'Other';
        acc[category] = (acc[category] || 0) + 1;
        return acc;
    }, {});

    const pieData = Object.entries(categoryData).map(([name, value]) => ({
        name,
        value
    }));

    const statusData = [
        { name: 'Pending', value: stats?.pending ?? 0 },
        { name: 'In Progress', value: stats?.inProgress ?? 0 },
        { name: 'Resolved', value: stats?.resolved ?? 0 },
    ];

    const monthlyData = [
        { month: 'Last Month', issues: stats?.lastMonth ?? 0 },
        { month: 'This Month', issues: stats?.thisMonth ?? 0 },
    ];

    const growth =
        (stats?.lastMonth ?? 0) === 0
            ? 0
            : (((stats?.thisMonth ?? 0) - (stats?.lastMonth ?? 0)) / (stats?.lastMonth ?? 1)) * 100;

    return (
        <div className="min-h-screen bg-background">
            <Header />
            <main className="container mx-auto px-4 py-8 max-w-7xl">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-foreground mb-2">Analytics Dashboard</h1>
                    <p className="text-muted-foreground">
                        Comprehensive data analytics and insights for civic issues
                    </p>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="text-center">
                            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                            <p className="text-muted-foreground">Loading analytics...</p>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Key Metrics */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                            <Card>
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">Total Issues</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-3xl font-bold">{stats?.total ?? 0}</div>
                                    <p className="text-xs text-muted-foreground mt-1">All time</p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">This Month</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-3xl font-bold">{stats?.thisMonth ?? 0}</div>
                                    <div className="flex items-center gap-1 mt-1">
                                        {growth >= 0 ? (
                                            <TrendingUp className="w-4 h-4 text-green-600" />
                                        ) : (
                                            <TrendingDown className="w-4 h-4 text-red-600" />
                                        )}
                                        <span className={`text-xs ${growth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                            {Number.isFinite(growth) ? `${Math.abs(growth).toFixed(1)}%` : '0%'} vs last month
                                        </span>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">Resolution Rate</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-3xl font-bold">
                                        {stats?.total ? (((stats.resolved ?? 0) / stats.total) * 100).toFixed(1) : 0}%
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {stats?.resolved ?? 0} of {stats?.total ?? 0} resolved
                                    </p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">Avg Resolution Time</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-3xl font-bold">
                                        {stats?.avgResolutionDays != null ? Math.round(stats.avgResolutionDays) : 0}d
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-1">Days to resolve</p>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Charts Section */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                            {/* Issues by Status */}
                            <Card>
                                <CardHeader>
                                    <CardTitle>Issues by Status</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <ResponsiveContainer width="100%" height={300}>
                                        <PieChart>
                                            <Pie
                                                data={statusData}
                                                cx="50%"
                                                cy="50%"
                                                labelLine={false}
                                                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                                outerRadius={80}
                                                fill="#8884d8"
                                                dataKey="value"
                                            >
                                                {statusData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Tooltip />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </CardContent>
                            </Card>

                            {/* Issues by Category */}
                            <Card>
                                <CardHeader>
                                    <CardTitle>Issues by Category</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <ResponsiveContainer width="100%" height={300}>
                                        <BarChart data={pieData}>
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                                            <YAxis />
                                            <Tooltip />
                                            <Bar dataKey="value" fill="#3b82f6" />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Monthly Trend */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Monthly Issues Trend</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ResponsiveContainer width="100%" height={300}>
                                    <LineChart data={monthlyData}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="month" />
                                        <YAxis />
                                        <Tooltip />
                                        <Legend />
                                        <Line type="monotone" dataKey="issues" stroke="#3b82f6" strokeWidth={2} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>
                    </>
                )}
            </main>
        </div>
    );
}
