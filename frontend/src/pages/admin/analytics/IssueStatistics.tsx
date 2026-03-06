import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { FileText, TrendingUp, AlertCircle } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { issuesApi } from "@/lib/api";
import { countByStatusGroup, isPending, isInProgress, isResolved } from "@/lib/statusUtils";

export default function IssueStatistics() {
    const [stats, setStats] = useState<any>(null);
    const [issues, setIssues] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const issuesData = await issuesApi.getAll();
            const list = Array.isArray(issuesData) ? issuesData : (issuesData as any)?.issues ?? [];
            setIssues(list);
            const counts = countByStatusGroup(list);
            setStats({
                total: counts.total,
                pending: counts.pending,
                inProgress: counts.inProgress,
                resolved: counts.resolved,
            });
            setLoading(false);
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to load statistics",
                variant: "destructive",
            });
            setLoading(false);
        }
    };

    const categoryStats = issues.reduce((acc: any, issue) => {
        const category = issue.category || 'Other';
        if (!acc[category]) {
            acc[category] = { pending: 0, inProgress: 0, resolved: 0, total: 0 };
        }
        acc[category].total++;
        if (isPending(issue.status)) acc[category].pending++;
        if (isInProgress(issue.status)) acc[category].inProgress++;
        if (isResolved(issue.status)) acc[category].resolved++;
        return acc;
    }, {});

    const chartData = Object.entries(categoryStats).map(([name, stats]: [string, any]) => ({
        category: name,
        Pending: stats.pending,
        'In Progress': stats.inProgress,
        Resolved: stats.resolved,
    }));

    return (
        <div className="min-h-screen bg-background">
            <Header />
            <main className="container mx-auto px-4 py-8 max-w-7xl">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-foreground mb-2">Issue Statistics</h1>
                    <p className="text-muted-foreground">
                        Comprehensive statistics and trends for all reported issues
                    </p>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : (
                    <>
                        {/* Summary Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                            <Card className="border-l-4 border-l-blue-500">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">Total Issues</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-center gap-3">
                                        <FileText className="w-8 h-8 text-blue-600" />
                                        <div className="text-3xl font-bold">{stats?.total ?? 0}</div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-l-4 border-l-orange-500">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">Pending</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-center gap-3">
                                        <AlertCircle className="w-8 h-8 text-orange-600" />
                                        <div className="text-3xl font-bold">{stats?.pending ?? 0}</div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-l-4 border-l-green-500">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">Resolved</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-center gap-3">
                                        <TrendingUp className="w-8 h-8 text-green-600" />
                                        <div className="text-3xl font-bold">{stats?.resolved ?? 0}</div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-l-4 border-l-purple-500">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">Success Rate</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-3xl font-bold">
                                        {stats?.total ? ((stats.resolved / stats.total) * 100).toFixed(1) : 0}%
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Category Breakdown Chart */}
                        <Card className="mb-8">
                            <CardHeader>
                                <CardTitle>Issues by Category and Status</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ResponsiveContainer width="100%" height={400}>
                                    <BarChart data={chartData}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="category" angle={-45} textAnchor="end" height={100} />
                                        <YAxis />
                                        <Tooltip />
                                        <Bar dataKey="Pending" fill="#f59e0b" />
                                        <Bar dataKey="In Progress" fill="#3b82f6" />
                                        <Bar dataKey="Resolved" fill="#10b981" />
                                    </BarChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>

                        {/* Detailed Category Stats */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Category Breakdown</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {Object.entries(categoryStats).map(([category, stats]: [string, any]) => (
                                        <div key={category} className="p-4 border rounded-lg">
                                            <div className="flex items-center justify-between mb-3">
                                                <h3 className="font-semibold text-lg">{category}</h3>
                                                <Badge variant="outline">{stats.total} total</Badge>
                                            </div>
                                            <div className="grid grid-cols-3 gap-4 text-sm">
                                                <div>
                                                    <div className="text-orange-600 font-medium">{stats.pending} Pending</div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {((stats.pending / stats.total) * 100).toFixed(1)}%
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className="text-blue-600 font-medium">{stats.inProgress} In Progress</div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {((stats.inProgress / stats.total) * 100).toFixed(1)}%
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className="text-green-600 font-medium">{stats.resolved} Resolved</div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {((stats.resolved / stats.total) * 100).toFixed(1)}%
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </>
                )}
            </main>
        </div>
    );
}
