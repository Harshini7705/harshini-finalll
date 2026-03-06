import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Clock, TrendingDown, TrendingUp } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { isResolved } from "@/lib/statusUtils";
import { analyticsApi, issuesApi } from "@/lib/api";

export default function ResolutionTimeAnalysis() {
    const [stats, setStats] = useState<any>(null);
    const [issues, setIssues] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [statsData, issuesData] = await Promise.all([
                analyticsApi.getDashboardStats(),
                issuesApi.getAll(),
            ]);

            setStats(statsData);
            setIssues(issuesData);
            setLoading(false);
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to load resolution data",
                variant: "destructive",
            });
            setLoading(false);
        }
    };

    const resolvedIssues = issues.filter((i) => isResolved(i.status));

    const categoryResolutionTimes = resolvedIssues.reduce((acc: any, issue) => {
        const category = issue.category || 'Other';
        if (!acc[category]) {
            acc[category] = { total: 0, count: 0 };
        }

        const createdDate = new Date(issue.createdAt);
        const updatedDate = new Date(issue.updatedAt);
        const days = (updatedDate.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24);

        acc[category].total += days;
        acc[category].count++;
        return acc;
    }, {});

    const chartData = Object.entries(categoryResolutionTimes).map(([category, data]: [string, any]) => ({
        category,
        avgDays: (data.total / data.count).toFixed(1),
    }));

    const fastestResolved = resolvedIssues
        .map(issue => ({
            ...issue,
            resolutionTime: (new Date(issue.updatedAt).getTime() - new Date(issue.createdAt).getTime()) / (1000 * 60 * 60 * 24)
        }))
        .sort((a, b) => a.resolutionTime - b.resolutionTime)
        .slice(0, 5);

    const slowestResolved = resolvedIssues
        .map(issue => ({
            ...issue,
            resolutionTime: (new Date(issue.updatedAt).getTime() - new Date(issue.createdAt).getTime()) / (1000 * 60 * 60 * 24)
        }))
        .sort((a, b) => b.resolutionTime - a.resolutionTime)
        .slice(0, 5);

    return (
        <div className="min-h-screen bg-background">
            <Header />
            <main className="container mx-auto px-4 py-8 max-w-7xl">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-foreground mb-2">Resolution Time Analysis</h1>
                    <p className="text-muted-foreground">
                        Analyze resolution time metrics and performance across categories
                    </p>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : (
                    <>
                        {/* Key Metrics */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                            <Card className="border-l-4 border-l-purple-500">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">Average Resolution Time</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-center gap-3">
                                        <Clock className="w-8 h-8 text-purple-600" />
                                        <div className="text-3xl font-bold">
                                            {stats?.averageResolutionTime ? Math.round(stats.averageResolutionTime) : 0}d
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-l-4 border-l-green-500">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">Fastest Category</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-center gap-3">
                                        <TrendingDown className="w-8 h-8 text-green-600" />
                                        <div>
                                            <div className="text-2xl font-bold">
                                                {chartData.length > 0
                                                    ? chartData.reduce((min, cat) => parseFloat(cat.avgDays) < parseFloat(min.avgDays) ? cat : min).category
                                                    : 'N/A'}
                                            </div>
                                            <p className="text-xs text-muted-foreground">
                                                {chartData.length > 0
                                                    ? `${chartData.reduce((min, cat) => parseFloat(cat.avgDays) < parseFloat(min.avgDays) ? cat : min).avgDays} days avg`
                                                    : ''}
                                            </p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-l-4 border-l-orange-500">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">Slowest Category</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-center gap-3">
                                        <TrendingUp className="w-8 h-8 text-orange-600" />
                                        <div>
                                            <div className="text-2xl font-bold">
                                                {chartData.length > 0
                                                    ? chartData.reduce((max, cat) => parseFloat(cat.avgDays) > parseFloat(max.avgDays) ? cat : max).category
                                                    : 'N/A'}
                                            </div>
                                            <p className="text-xs text-muted-foreground">
                                                {chartData.length > 0
                                                    ? `${chartData.reduce((max, cat) => parseFloat(cat.avgDays) > parseFloat(max.avgDays) ? cat : max).avgDays} days avg`
                                                    : ''}
                                            </p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Resolution Time by Category Chart */}
                        <Card className="mb-8">
                            <CardHeader>
                                <CardTitle>Average Resolution Time by Category</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ResponsiveContainer width="100%" height={400}>
                                    <BarChart data={chartData}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="category" angle={-45} textAnchor="end" height={100} />
                                        <YAxis label={{ value: 'Days', angle: -90, position: 'insideLeft' }} />
                                        <Tooltip />
                                        <Bar dataKey="avgDays" fill="#8b5cf6" name="Avg Days" />
                                    </BarChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>

                        {/* Fastest and Slowest Resolutions */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <TrendingDown className="w-5 h-5 text-green-600" />
                                        Fastest Resolutions
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3">
                                        {fastestResolved.map((issue, index) => (
                                            <div key={issue._id} className="p-3 border rounded-lg">
                                                <div className="flex items-start justify-between">
                                                    <div className="flex-1">
                                                        <h4 className="font-medium text-sm">{issue.title}</h4>
                                                        <p className="text-xs text-muted-foreground mt-1">{issue.category}</p>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="text-lg font-bold text-green-600">
                                                            {issue.resolutionTime.toFixed(1)}d
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                        {fastestResolved.length === 0 && (
                                            <p className="text-center text-muted-foreground py-4">No resolved issues yet</p>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <TrendingUp className="w-5 h-5 text-orange-600" />
                                        Slowest Resolutions
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3">
                                        {slowestResolved.map((issue, index) => (
                                            <div key={issue._id} className="p-3 border rounded-lg">
                                                <div className="flex items-start justify-between">
                                                    <div className="flex-1">
                                                        <h4 className="font-medium text-sm">{issue.title}</h4>
                                                        <p className="text-xs text-muted-foreground mt-1">{issue.category}</p>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="text-lg font-bold text-orange-600">
                                                            {issue.resolutionTime.toFixed(1)}d
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                        {slowestResolved.length === 0 && (
                                            <p className="text-center text-muted-foreground py-4">No resolved issues yet</p>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}
