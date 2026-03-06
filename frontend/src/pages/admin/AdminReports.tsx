import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FileText, Download, Calendar } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { analyticsApi } from "@/lib/api";
import { Link } from "react-router-dom";

export default function AdminReports() {
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<any>(null);

  const categories = ["all", "roads", "water", "electricity", "sanitation", "parks", "streetlights", "drainage", "traffic", "environment", "animal control", "other"];

  const fetchReport = async () => {
    setLoading(true);
    setReport(null);
    try {
      const res = await analyticsApi.generateReport({
        startDate,
        endDate,
        category: category === "all" ? undefined : category,
        status: status === "all" ? undefined : status,
      });
      setReport(res);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to generate report",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const exportAsText = () => {
    if (!report) return;
    const { summary, issues } = report;
    const lines = [
      `Civic Connect Report`,
      `Period: ${startDate} to ${endDate}`,
      ``,
      `Summary:`,
      `  Total Issues: ${summary?.totalIssues ?? 0}`,
      `  Resolved: ${summary?.resolved ?? 0}`,
      `  Pending: ${summary?.pending ?? 0}`,
      `  In Progress: ${summary?.inProgress ?? 0}`,
      `  Avg Resolution Time: ${summary?.averageResolutionTime ?? 0} days`,
      ``,
      `Issues:`,
      ...(issues || []).slice(0, 100).map((i: any) =>
        `  - ${i.issueId || i._id} | ${i.title} | ${i.status} | ${i.category}`
      ),
    ];
    if ((issues?.length ?? 0) > 100) {
      lines.push(`  ... and ${issues.length - 100} more`);
    }
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `civic-report-${startDate}-to-${endDate}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Downloaded", description: "Report exported as text file" });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Reports & Export</h1>
          <p className="text-muted-foreground">
            Generate and export detailed reports on issues, performance, and SLAs.
          </p>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Report Filters
            </CardTitle>
            <CardDescription>
              Select date range and filters to generate a custom report
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>End Date</Label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label>Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c === "all" ? "All Categories" : c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in-progress">In Progress</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button onClick={fetchReport} disabled={loading}>
              {loading ? "Generating..." : "Generate Report"}
            </Button>
          </CardContent>
        </Card>

        {report && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Report Summary
                </CardTitle>
                <CardDescription>
                  {startDate} to {endDate}
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={exportAsText}>
                <Download className="w-4 h-4 mr-2" />
                Export TXT
              </Button>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-4 mb-6">
                <div className="p-4 rounded-lg border">
                  <p className="text-sm text-muted-foreground">Total Issues</p>
                  <p className="text-2xl font-bold">{report.summary?.totalIssues ?? 0}</p>
                </div>
                <div className="p-4 rounded-lg border">
                  <p className="text-sm text-muted-foreground">Resolved</p>
                  <p className="text-2xl font-bold text-green-600">{report.summary?.resolved ?? 0}</p>
                </div>
                <div className="p-4 rounded-lg border">
                  <p className="text-sm text-muted-foreground">Pending</p>
                  <p className="text-2xl font-bold text-amber-600">{report.summary?.pending ?? 0}</p>
                </div>
                <div className="p-4 rounded-lg border">
                  <p className="text-sm text-muted-foreground">Avg Resolution (days)</p>
                  <p className="text-2xl font-bold">{report.summary?.averageResolutionTime ?? 0}</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                {report.issues?.length ?? 0} issues in this report. Use Export to download.
              </p>
            </CardContent>
          </Card>
        )}

        <Card className="mt-6">
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground mb-2">More report options:</p>
            <Link to="/admin/analytics/reports">
              <Button variant="outline" size="sm">
                Monthly / Yearly Reports
              </Button>
            </Link>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
