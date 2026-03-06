import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, Calendar, FileText } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { analyticsApi, issuesApi } from "@/lib/api";
import { countByStatusGroup } from "@/lib/statusUtils";

export default function MonthlyYearlyReports() {
    const [stats, setStats] = useState<any>(null);
    const [issues, setIssues] = useState<any[]>([]);
    const [selectedPeriod, setSelectedPeriod] = useState("month");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [statsData, issuesRes] = await Promise.all([
                analyticsApi.getDashboardStats(),
                issuesApi.getAll({ limit: 5000 }),
            ]);

            setStats(statsData);
            const issuesData = Array.isArray(issuesRes) ? issuesRes : (issuesRes?.issues ?? []);
            setIssues(issuesData);
            setLoading(false);
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to load report data",
                variant: "destructive",
            });
            setLoading(false);
        }
    };

    const currentDate = new Date();
    const currentMonth = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const currentYear = currentDate.getFullYear();

    // Calculate monthly stats
    const thisMonthIssues = issues.filter(issue => {
        const issueDate = new Date(issue.createdAt);
        return issueDate.getMonth() === currentDate.getMonth() &&
            issueDate.getFullYear() === currentDate.getFullYear();
    });

    const lastMonthDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1);
    const lastMonthIssues = issues.filter(issue => {
        const issueDate = new Date(issue.createdAt);
        return issueDate.getMonth() === lastMonthDate.getMonth() &&
            issueDate.getFullYear() === lastMonthDate.getFullYear();
    });

    // Calculate yearly stats
    const thisYearIssues = issues.filter(issue => {
        const issueDate = new Date(issue.createdAt);
        return issueDate.getFullYear() === currentYear;
    });

    const categoryBreakdown = (issuesList: any[]) => {
        return issuesList.reduce((acc: any, issue) => {
            const category = issue.category || 'Other';
            acc[category] = (acc[category] || 0) + 1;
            return acc;
        }, {});
    };

    const statusBreakdown = (issuesList: any[]) => {
        const c = countByStatusGroup(issuesList);
        return { pending: c.pending, inProgress: c.inProgress, resolved: c.resolved };
    };

    const monthlyReport = {
        period: currentMonth,
        total: thisMonthIssues.length,
        ...statusBreakdown(thisMonthIssues),
        categories: categoryBreakdown(thisMonthIssues),
        growth: lastMonthIssues.length > 0
            ? ((thisMonthIssues.length - lastMonthIssues.length) / lastMonthIssues.length * 100).toFixed(1)
            : '0',
    };

    const yearlyReport = {
        period: currentYear.toString(),
        total: thisYearIssues.length,
        ...statusBreakdown(thisYearIssues),
        categories: categoryBreakdown(thisYearIssues),
        monthlyAverage: (thisYearIssues.length / (currentDate.getMonth() + 1)).toFixed(1),
    };

    const downloadReport = () => {
        const report = selectedPeriod === 'month' ? monthlyReport : yearlyReport;
        const reportText = `
CIVIC CONNECT - ${selectedPeriod.toUpperCase()} REPORT
Period: ${report.period}
Generated: ${new Date().toLocaleDateString()}

SUMMARY
-------
Total Issues: ${report.total}
Pending: ${report.pending}
In Progress: ${report.inProgress}
Resolved: ${report.resolved}
${selectedPeriod === 'month' ? `Growth: ${report.growth}%` : `Monthly Average: ${(report as any).monthlyAverage}`}

CATEGORY BREAKDOWN
------------------
${Object.entries(report.categories).map(([cat, count]) => `${cat}: ${count}`).join('\n')}

Resolution Rate: ${report.total > 0 ? ((report.resolved / report.total) * 100).toFixed(1) : 0}%
    `.trim();

        const blob = new Blob([reportText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `civic-connect-${selectedPeriod}-report-${new Date().getTime()}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        toast({
            title: "Success",
            description: "Report downloaded successfully",
        });
    };

    const currentReport = selectedPeriod === 'month' ? monthlyReport : yearlyReport;

    return (
        <div className="min-h-screen bg-background">
            <Header />
            <main className="container mx-auto px-4 py-8 max-w-7xl">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-foreground mb-2">Reports</h1>
                    <p className="text-muted-foreground">
                        Generate and export monthly and yearly performance reports
                    </p>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : (
                    <>
                        {/* Report Controls */}
                        <Card className="mb-8">
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <CardTitle>Report Generator</CardTitle>
                                    <div className="flex items-center gap-4">
                                        <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                                            <SelectTrigger className="w-40">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="month">Monthly</SelectItem>
                                                <SelectItem value="year">Yearly</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <Button onClick={downloadReport}>
                                            <Download className="w-4 h-4 mr-2" />
                                            Download Report
                                        </Button>
                                    </div>
                                </div>
                            </CardHeader>
                        </Card>

                        {/* Report Summary */}
                        <Card className="mb-8">
                            <CardHeader>
                                <div className="flex items-center gap-3">
                                    <Calendar className="w-6 h-6 text-primary" />
                                    <div>
                                        <CardTitle>{selectedPeriod === 'month' ? 'Monthly' : 'Yearly'} Report</CardTitle>
                                        <p className="text-sm text-muted-foreground mt-1">
                                            Period: {currentReport.period}
                                        </p>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                {/* Key Metrics */}
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
                                    <div className="p-4 bg-muted/50 rounded-lg">
                                        <div className="text-sm text-muted-foreground mb-1">Total Issues</div>
                                        <div className="text-3xl font-bold">{currentReport.total}</div>
                                    </div>
                                    <div className="p-4 bg-orange-50 rounded-lg">
                                        <div className="text-sm text-orange-600 mb-1">Pending</div>
                                        <div className="text-3xl font-bold text-orange-600">{currentReport.pending}</div>
                                    </div>
                                    <div className="p-4 bg-blue-50 rounded-lg">
                                        <div className="text-sm text-blue-600 mb-1">In Progress</div>
                                        <div className="text-3xl font-bold text-blue-600">{currentReport.inProgress}</div>
                                    </div>
                                    <div className="p-4 bg-green-50 rounded-lg">
                                        <div className="text-sm text-green-600 mb-1">Resolved</div>
                                        <div className="text-3xl font-bold text-green-600">{currentReport.resolved}</div>
                                    </div>
                                </div>

                                {/* Performance Metrics */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                                    <div className="p-4 border rounded-lg">
                                        <div className="text-sm font-medium mb-2">Resolution Rate</div>
                                        <div className="text-2xl font-bold">
                                            {currentReport.total > 0
                                                ? ((currentReport.resolved / currentReport.total) * 100).toFixed(1)
                                                : 0}%
                                        </div>
                                        <div className="text-xs text-muted-foreground mt-1">
                                            {currentReport.resolved} of {currentReport.total} issues resolved
                                        </div>
                                    </div>
                                    <div className="p-4 border rounded-lg">
                                        <div className="text-sm font-medium mb-2">
                                            {selectedPeriod === 'month' ? 'Monthly Growth' : 'Monthly Average'}
                                        </div>
                                        <div className="text-2xl font-bold">
                                            {selectedPeriod === 'month'
                                                ? `${parseFloat(currentReport.growth) >= 0 ? '+' : ''}${currentReport.growth}%`
                                                : `${(currentReport as any).monthlyAverage} issues/month`}
                                        </div>
                                        <div className="text-xs text-muted-foreground mt-1">
                                            {selectedPeriod === 'month' ? 'vs previous month' : 'year to date'}
                                        </div>
                                    </div>
                                </div>

                                {/* Category Breakdown */}
                                <div className="border-t pt-6">
                                    <h3 className="font-semibold mb-4">Category Breakdown</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {Object.entries(currentReport.categories).map(([category, count]) => (
                                            <div key={category} className="p-3 border rounded-lg">
                                                <div className="flex items-center justify-between">
                                                    <span className="font-medium">{category}</span>
                                                    <span className="text-lg font-bold">{count as number}</span>
                                                </div>
                                                <div className="text-xs text-muted-foreground mt-1">
                                                    {((count as number / currentReport.total) * 100).toFixed(1)}% of total
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Additional Info */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <FileText className="w-5 h-5" />
                                    Report History
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-muted-foreground">
                                    Download reports to maintain a historical record of system performance. Reports include detailed breakdowns by category, status, and time period.
                                </p>
                            </CardContent>
                        </Card>
                    </>
                )}
            </main>
        </div>
    );
}
