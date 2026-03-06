import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { analyticsApi, issuesApi } from "@/lib/api";
import { countByStatusGroup } from "@/lib/statusUtils";
import { toast } from "@/hooks/use-toast";
import {
  FileBarChart,
  Download,
  Loader2,
  BarChart3,
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
} from "lucide-react";

const CATEGORIES = [
  "electricity",
  "water",
  "roads",
  "sanitation",
  "parks",
  "streetlights",
  "drainage",
  "traffic",
  "environment",
  "animal control",
];

const STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "verified", label: "Verified" },
  { value: "in-progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
];

type DashboardStats = {
  total: number;
  pending: number;
  verified: number;
  inProgress: number;
  resolved: number;
  recentIssues?: number;
  byCategory?: { _id: string; count: number }[];
  byPriority?: { _id: string; count: number }[];
};

type ReportData = {
  summary: {
    totalIssues: number;
    resolved: number;
    pending: number;
    inProgress: number;
    averageResolutionTime: number;
  };
  issues: Array<{
    _id: string;
    title: string;
    category: string;
    status: string;
    priority?: string;
    createdAt: string;
    resolvedAt?: string;
    reportedBy?: { name: string };
    department?: { name: string };
    location?: { address?: string };
  }>;
};

export default function AuthorityReports() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [report, setReport] = useState<ReportData | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");

  useEffect(() => {
    const fetchStats = async () => {
      setStatsLoading(true);
      try {
        const issuesList = await issuesApi.getAll({ limit: 500 });
        const list = Array.isArray(issuesList) ? issuesList : (issuesList as any)?.issues ?? [];
        const counts = countByStatusGroup(list);
        setStats({
          total: counts.total,
          pending: counts.pending,
          inProgress: counts.inProgress,
          resolved: counts.resolved,
        });
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Failed to load statistics";
        toast({
          title: "Error",
          description: message,
          variant: "destructive",
        });
      } finally {
        setStatsLoading(false);
      }
    };
    fetchStats();
  }, []);

  const handleGenerateReport = async () => {
    setReportLoading(true);
    setReport(null);
    try {
      const filters: { startDate?: string; endDate?: string; category?: string; status?: string } = {};
      if (startDate) filters.startDate = startDate;
      if (endDate) filters.endDate = endDate;
      if (category && category !== "all") filters.category = category;
      if (status && status !== "all") filters.status = status;
      const data = await analyticsApi.generateReport(filters);
      setReport(data);
      toast({
        title: "Report generated",
        description: `${data.summary.totalIssues} issues in report.`,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to generate report";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setReportLoading(false);
    }
  };

  const exportPdf = () => {
    if (!report || report.issues.length === 0) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast({ title: "Popup blocked", description: "Allow popups to export PDF", variant: "destructive" });
      return;
    }
    const rows = report.issues
      .map(
        (i) =>
          `<tr><td>${(i.title || "").replace(/</g, "&lt;")}</td><td>${i.category || ""}</td><td>${i.status || ""}</td><td>${i.reportedBy?.name || ""}</td><td>${i.createdAt ? new Date(i.createdAt).toLocaleDateString() : ""}</td></tr>`
      )
      .join("");
    printWindow.document.write(`
      <!DOCTYPE html><html><head><title>Report</title><style>table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:8px}th{background:#f0f0f0}</style></head>
      <body><h1>Authority Report - ${new Date().toLocaleDateString()}</h1>
      <p>Total: ${report.summary.totalIssues} | Resolved: ${report.summary.resolved} | Pending: ${report.summary.pending}</p>
      <table><thead><tr><th>Title</th><th>Category</th><th>Status</th><th>Reported By</th><th>Created</th></tr></thead><tbody>${rows}</tbody></table>
      </body></html>`
    );
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
    toast({ title: "Print dialog opened", description: "Use 'Save as PDF' to export." });
  };

  const downloadCsv = () => {
    if (!report || report.issues.length === 0) return;
    const headers = [
      "Title",
      "Category",
      "Status",
      "Priority",
      "Reported By",
      "Department",
      "Location",
      "Created",
      "Resolved",
    ];
    const rows = report.issues.map((i) => [
      `"${(i.title || "").replace(/"/g, '""')}"`,
      i.category || "",
      i.status || "",
      i.priority || "",
      i.reportedBy?.name || "",
      i.department?.name || "",
      i.location?.address || "",
      i.createdAt ? new Date(i.createdAt).toLocaleDateString() : "",
      i.resolvedAt ? new Date(i.resolvedAt).toLocaleDateString() : "",
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `authority-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Download started", description: "Report exported as CSV." });
  };

  const formatCategory = (c: string) =>
    c.replace(/\b\w/g, (l) => l.toUpperCase()).replace(/-/g, " ");

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-2">
            <FileBarChart className="w-8 h-8 text-amber-600" />
            Authority Reports
          </h1>
          <p className="text-muted-foreground">
            View department-level statistics and generate custom reports for your jurisdiction.
          </p>
        </div>

        {/* Summary stats */}
        <section className="mb-8">
          <h2 className="text-lg font-semibold text-foreground mb-4">Overview</h2>
          {statsLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : stats ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <FileText className="w-4 h-4" />
                    <span className="text-sm">Total Issues</span>
                  </div>
                  <p className="text-2xl font-bold text-foreground">{stats.total}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    <span className="text-sm">Pending</span>
                  </div>
                  <p className="text-2xl font-bold text-amber-600">{stats.pending}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Clock className="w-4 h-4 text-blue-600" />
                    <span className="text-sm">In Progress</span>
                  </div>
                  <p className="text-2xl font-bold text-blue-600">{stats.inProgress}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                    <span className="text-sm">Resolved</span>
                  </div>
                  <p className="text-2xl font-bold text-green-600">{stats.resolved}</p>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                No statistics available.
              </CardContent>
            </Card>
          )}
        </section>

        {/* Generate report */}
        <section className="mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Generate Report
              </CardTitle>
              <CardDescription>
                Filter by date range, category, and status to generate a custom report. Leave filters empty for all issues.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startDate">Start date</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endDate">End date</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger>
                      <SelectValue placeholder="All categories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All categories</SelectItem>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {formatCategory(c)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger>
                      <SelectValue placeholder="All statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All statuses</SelectItem>
                      {STATUSES.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button
                onClick={handleGenerateReport}
                disabled={reportLoading}
                className="bg-amber-600 hover:bg-amber-700"
              >
                {reportLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating…
                  </>
                ) : (
                  <>
                    <FileBarChart className="w-4 h-4 mr-2" />
                    Generate Report
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </section>

        {/* Report results */}
        {report && (
          <section className="mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Report results</CardTitle>
                  <CardDescription>
                    Summary and issue list. Use "Download CSV" to export.
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={downloadCsv} disabled={report.issues.length === 0}>
                    <Download className="w-4 h-4 mr-2" />
                    CSV
                  </Button>
                  <Button variant="outline" size="sm" onClick={exportPdf} disabled={report.issues.length === 0}>
                    <FileText className="w-4 h-4 mr-2" />
                    PDF
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 p-4 bg-muted/50 rounded-lg">
                  <div>
                    <p className="text-xs text-muted-foreground">Total</p>
                    <p className="text-lg font-semibold">{report.summary.totalIssues}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Resolved</p>
                    <p className="text-lg font-semibold text-green-600">{report.summary.resolved}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Pending</p>
                    <p className="text-lg font-semibold text-amber-600">{report.summary.pending}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">In progress</p>
                    <p className="text-lg font-semibold text-blue-600">{report.summary.inProgress}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Avg. resolution (days)</p>
                    <p className="text-lg font-semibold">{report.summary.averageResolutionTime ?? "—"}</p>
                  </div>
                </div>

                {report.issues.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No issues match the selected filters.</p>
                ) : (
                  <div className="rounded-md border overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-muted/50">
                          <th className="text-left p-3 font-medium">Title</th>
                          <th className="text-left p-3 font-medium">Category</th>
                          <th className="text-left p-3 font-medium">Status</th>
                          <th className="text-left p-3 font-medium">Reported by</th>
                          <th className="text-left p-3 font-medium">Created</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.issues.map((issue) => (
                          <tr key={issue._id} className="border-b last:border-0">
                            <td className="p-3 max-w-[200px] truncate" title={issue.title}>
                              {issue.title}
                            </td>
                            <td className="p-3">{formatCategory(issue.category)}</td>
                            <td className="p-3 capitalize">{issue.status.replace(/-/g, " ")}</td>
                            <td className="p-3">{issue.reportedBy?.name ?? "—"}</td>
                            <td className="p-3 text-muted-foreground">
                              {issue.createdAt
                                ? new Date(issue.createdAt).toLocaleDateString()
                                : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </section>
        )}
      </main>
    </div>
  );
}
