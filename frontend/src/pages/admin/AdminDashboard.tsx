import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { usersApi, issuesApi, analyticsApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { useSocketEvents } from "@/hooks/use-socket";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { countByStatusGroup, isPending, isInProgress } from "@/lib/statusUtils";
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
  LabelList,
} from "recharts";

const CATEGORY_COLORS = ["#0ea5e9", "#22c55e", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316", "#6366f1", "#84cc16"];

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

function daysSince(dateStr: string): number {
  if (!dateStr) return 0;
  const d = new Date(dateStr);
  const now = new Date();
  return Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalAuthorities, setTotalAuthorities] = useState(0);
  const [activeIssues, setActiveIssues] = useState(0);
  const [stats, setStats] = useState<any>(null);
  const [trends, setTrends] = useState<any[]>([]);
  const [byCategory, setByCategory] = useState<any[]>([]);
  const [issuesList, setIssuesList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [escalating, setEscalating] = useState(false);
  const [categoryDetailOpen, setCategoryDetailOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useSocketEvents({
    "issue:created": () => fetchDashboardData(),
    "issue:status": () => fetchDashboardData(),
  });

  const fetchDashboardData = async () => {
    try {
      const [allUsers, authorities, allIssuesRes, analyticsData, trendsData] = await Promise.all([
        usersApi.getAll(),
        usersApi.getAll("authority"),
        issuesApi.getAll({ limit: 500 }),
        analyticsApi.getDashboardStats().catch(() => null),
        analyticsApi.getTrends("week").catch(() => []),
      ]);

      setTotalUsers(allUsers.length);
      setTotalAuthorities(authorities.length);

      const list = Array.isArray(allIssuesRes) ? allIssuesRes : (allIssuesRes?.issues ?? []);
      setIssuesList(list);
      const counts = countByStatusGroup(list);
      const active = list.filter((i: any) => isPending(i.status) || isInProgress(i.status)).length;
      setActiveIssues(active);

      setStats({
        total: counts.total,
        pending: counts.pending,
        inProgress: counts.inProgress,
        resolved: counts.resolved,
        other: counts.rejected + (counts.total - counts.pending - counts.inProgress - counts.resolved - counts.rejected),
        adminPathCount: analyticsData?.adminPathCount ?? list.filter((i: any) => i.routeType === "ADMIN_PATH").length,
        directPathCount: analyticsData?.directPathCount ?? list.filter((i: any) => i.routeType === "DIRECT_PATH").length,
      });

      // Always derive byCategory from list for consistency with Issues by Department
      const byCat = Object.entries(
        list.reduce((acc: Record<string, number>, i: any) => {
          const cat = (i.category || "other").toString().toLowerCase();
          acc[cat] = (acc[cat] || 0) + 1;
          return acc;
        }, {})
      ).map(([name, value]) => ({ name, value }));
      setByCategory(byCat);

      if (Array.isArray(trendsData) && trendsData.length > 0) {
        setTrends(trendsData);
      } else {
        const last7 = [...Array(7)].map((_, i) => {
          const d = new Date();
          d.setDate(d.getDate() - (6 - i));
          const key = d.toISOString().slice(0, 10);
          const count = list.filter((x: any) => x.createdAt?.slice(0, 10) === key).length;
          return { date: key, issues: count };
        });
        setTrends(last7);
      }
      setLoading(false);
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to load", variant: "destructive" });
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="absolute inset-0 gradient-mesh pointer-events-none" />
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-7xl relative">
        <div className="mb-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">Command Center</h1>
            <p className="text-muted-foreground">Smart city governance dashboard • Real-time monitoring</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            disabled={escalating}
            onClick={async () => {
              setEscalating(true);
              try {
                const res = await issuesApi.checkEscalation();
                toast({ title: "SLA check complete", description: `${res?.escalated ?? 0} issues escalated` });
                fetchDashboardData();
              } catch {
                toast({ title: "Escalation check failed", variant: "destructive" });
              } finally {
                setEscalating(false);
              }
            }}
          >
            {escalating ? "Checking..." : "Check SLA / Escalate"}
          </Button>
        </div>

        {/* Issue Oversight - Prominent at top for admin approval workflow */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-1 h-8 bg-gradient-to-b from-amber-500 to-amber-600 rounded-full"></div>
            <h2 className="text-2xl font-bold text-foreground">Issue Oversight</h2>
          </div>
          <Link to="/admin/issues" className="group block">
            <Card className="overflow-hidden border-l-4 border-l-amber-500 hover:border-l-amber-500 hover:shadow-xl transition-all duration-300 group-hover:-translate-y-0.5 cursor-pointer bg-amber-500/5">
              <CardHeader>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl bg-amber-500/20 flex items-center justify-center">
                    <span className="text-3xl">✅</span>
                  </div>
                  <div>
                    <CardTitle className="text-xl group-hover:text-amber-600 transition-colors">
                      Approve / Reject Issues
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Review high-budget approval requests. Approve, reject, or add conditions (e.g. budget available after date).
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-10">
              <div className="kpi-card border-l-4 border-l-primary">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Total Users</p>
                <p className="text-3xl font-bold mt-1">{totalUsers.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground mt-2">Registered citizens</p>
              </div>
              <div className="kpi-card border-l-4 border-l-emerald-500">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Authorities</p>
                <p className="text-3xl font-bold mt-1">{totalAuthorities}</p>
                <p className="text-xs text-muted-foreground mt-2">Department accounts</p>
              </div>
              <div className="kpi-card border-l-4 border-l-amber-500">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">System</p>
                <p className="text-3xl font-bold mt-1 flex items-center gap-2"><span className="status-dot bg-emerald-500 animate-pulse" /> Online</p>
                <p className="text-xs text-muted-foreground mt-2">All services operational</p>
              </div>
              <div className="kpi-card border-l-4 border-l-primary">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Active Issues</p>
                <p className="text-3xl font-bold mt-1">{activeIssues}</p>
                <p className="text-xs text-muted-foreground mt-2">Pending + In Progress</p>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6 mb-10">
              <div className="command-card">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Total</p>
                <p className="text-2xl font-bold mt-1">{stats?.total ?? 0}</p>
              </div>
              <div className="command-card">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold mt-1 text-amber-500">{stats?.pending ?? 0}</p>
              </div>
              <div className="command-card">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">In Progress</p>
                <p className="text-2xl font-bold mt-1 text-primary">{stats?.inProgress ?? 0}</p>
              </div>
              <div className="command-card">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Resolved</p>
                <p className="text-2xl font-bold mt-1 text-emerald-500">{stats?.resolved ?? 0}</p>
              </div>
              {(stats?.other ?? 0) > 0 && (
                <div className="command-card">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Other</p>
                  <p className="text-2xl font-bold mt-1 text-slate-500">{stats?.other ?? 0}</p>
                  <p className="text-xs text-muted-foreground mt-1">verified, rejected, etc.</p>
                </div>
              )}
              <div className="command-card border-l-2 border-l-amber-500">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Admin Path</p>
                <p className="text-2xl font-bold mt-1">{stats?.adminPathCount ?? 0}</p>
              </div>
              <div className="command-card border-l-2 border-l-primary">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Direct Path</p>
                <p className="text-2xl font-bold mt-1">{stats?.directPathCount ?? 0}</p>
              </div>
            </div>

            {/* Charts */}
            <div className="grid gap-6 lg:grid-cols-2 mb-10">
              <Card className="overflow-hidden">
                <CardHeader>
                  <CardTitle>Issue Trends (7 days)</CardTitle>
                  <CardDescription>New issues over time</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[240px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trends}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Line type="monotone" dataKey="issues" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
              <Card className="overflow-hidden">
                <CardHeader>
                  <CardTitle>By Category</CardTitle>
                  <CardDescription>Issue distribution</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[240px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={byCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80}>
                          {byCategory.map((entry, i) => (
                            <Cell key={entry.name} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                          ))}
                          <LabelList dataKey="name" position="outside" formatter={(v: string) => CATEGORY_TO_DEPARTMENT[v] || v} />
                        </Pie>
                        <Tooltip formatter={(value: number, _name: string, props: any) => [`${value}`, CATEGORY_TO_DEPARTMENT[props?.payload?.name] || props?.payload?.name || "Other"]} />
                        <Legend formatter={(value) => CATEGORY_TO_DEPARTMENT[value] || value} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Issues by Department */}
            <div className="mb-10">
              <h2 className="text-xl font-bold text-foreground mb-4">Issues by Department</h2>
              <p className="text-sm text-muted-foreground mb-4">Click a department to view reported issues</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {byCategory.map((cat, i) => (
                  <Card
                    key={cat.name}
                    className="cursor-pointer hover:shadow-lg hover:-translate-y-0.5 transition-all border-l-4"
                    style={{ borderLeftColor: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}
                    onClick={() => {
                      setSelectedCategory(cat.name);
                      setCategoryDetailOpen(true);
                    }}
                  >
                    <CardContent className="p-4">
                      <p className="text-sm font-medium text-foreground capitalize">
                        {CATEGORY_TO_DEPARTMENT[cat.name] || `${cat.name} Department`}
                      </p>
                      <p className="text-2xl font-bold mt-1" style={{ color: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}>
                        {cat.value}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">problems reported</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            <div className="mb-10">
              <Card className="overflow-hidden">
                <CardHeader>
                  <CardTitle>Status Distribution</CardTitle>
                  <CardDescription>Issues by status</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={[{ name: "Pending", count: stats?.pending ?? 0 }, { name: "In Progress", count: stats?.inProgress ?? 0 }, { name: "Resolved", count: stats?.resolved ?? 0 }]}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="count" radius={[4, 4, 0, 0]} fill="hsl(var(--primary))" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}

        {/* Main Admin Features */}
        <div className="space-y-10">
          {/* User & Authority Management Section */}
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-1 h-8 bg-gradient-to-b from-blue-500 to-blue-600 rounded-full"></div>
              <h2 className="text-2xl font-bold text-foreground">User & Authority Management</h2>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Link to="/admin/users" className="group">
                <Card className="h-full overflow-hidden border-l-4 border-l-blue-500/50 hover:border-l-blue-500 hover:shadow-xl transition-all duration-300 group-hover:-translate-y-1 cursor-pointer">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="w-12 h-12 rounded-lg bg-blue-500/10 flex items-center justify-center mb-3">
                        <span className="text-2xl">👥</span>
                      </div>
                    </div>
                    <CardTitle className="text-xl group-hover:text-blue-600 transition-colors">
                      Manage User Accounts
                    </CardTitle>
                    <CardDescription className="mt-2">
                      Manage citizen user accounts, permissions, and profiles
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>

              <Link to="/admin/authorities" className="group">
                <Card className="h-full overflow-hidden border-l-4 border-l-blue-500/50 hover:border-l-blue-500 hover:shadow-xl transition-all duration-300 group-hover:-translate-y-1 cursor-pointer">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="w-12 h-12 rounded-lg bg-blue-500/10 flex items-center justify-center mb-3">
                        <span className="text-2xl">🏛️</span>
                      </div>
                    </div>
                    <CardTitle className="text-xl group-hover:text-blue-600 transition-colors">
                      Manage Authority Accounts
                    </CardTitle>
                    <CardDescription className="mt-2">
                      Manage local authority accounts and administrative access
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            </div>
          </div>

          {/* System Monitoring Section */}
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-1 h-8 bg-gradient-to-b from-emerald-500 to-emerald-600 rounded-full"></div>
              <h2 className="text-2xl font-bold text-foreground">System Monitoring</h2>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Link to="/admin/monitoring" className="group">
                <Card className="h-full overflow-hidden border-l-4 border-l-emerald-500/50 hover:border-l-emerald-500 hover:shadow-xl transition-all duration-300 group-hover:-translate-y-1 cursor-pointer">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="w-12 h-12 rounded-lg bg-emerald-500/10 flex items-center justify-center mb-3">
                        <span className="text-2xl">📊</span>
                      </div>
                    </div>
                    <CardTitle className="text-xl group-hover:text-emerald-600 transition-colors">
                      Monitor System Activity
                    </CardTitle>
                    <CardDescription className="mt-2">
                      Monitor overall system activity, performance, and health metrics
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            </div>
          </div>

          {/* Dashboard Section */}
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-1 h-8 bg-gradient-to-b from-purple-500 to-orange-500 rounded-full"></div>
              <h2 className="text-2xl font-bold text-foreground">Analytics & Reports</h2>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Link to="/admin/analytics/dashboard" className="group">
                <Card className="h-full overflow-hidden border-l-4 border-l-purple-500/50 hover:border-l-purple-500 hover:shadow-xl transition-all duration-300 group-hover:-translate-y-1 cursor-pointer">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="w-12 h-12 rounded-lg bg-purple-500/10 flex items-center justify-center mb-3">
                        <span className="text-2xl">📈</span>
                      </div>
                    </div>
                    <CardTitle className="text-xl group-hover:text-purple-600 transition-colors">
                      Data Analytics & Dashboards
                    </CardTitle>
                    <CardDescription className="mt-2">
                      View data analytics and comprehensive dashboard insights
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>

              <Link to="/admin/analytics/issue-statistics" className="group">
                <Card className="h-full overflow-hidden border-l-4 border-l-purple-500/50 hover:border-l-purple-500 hover:shadow-xl transition-all duration-300 group-hover:-translate-y-1 cursor-pointer">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="w-12 h-12 rounded-lg bg-purple-500/10 flex items-center justify-center mb-3">
                        <span className="text-2xl">📋</span>
                      </div>
                    </div>
                    <CardTitle className="text-xl group-hover:text-purple-600 transition-colors">
                      Issue Statistics
                    </CardTitle>
                    <CardDescription className="mt-2">
                      Access comprehensive issue statistics and trends
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>

              <Link to="/admin/analytics/resolution-time" className="group">
                <Card className="h-full overflow-hidden border-l-4 border-l-orange-500/50 hover:border-l-orange-500 hover:shadow-xl transition-all duration-300 group-hover:-translate-y-1 cursor-pointer">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="w-12 h-12 rounded-lg bg-orange-500/10 flex items-center justify-center mb-3">
                        <span className="text-2xl">⏱️</span>
                      </div>
                    </div>
                    <CardTitle className="text-xl group-hover:text-orange-600 transition-colors">
                      Resolution Time Analysis
                    </CardTitle>
                    <CardDescription className="mt-2">
                      Analyze resolution time metrics and performance
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>

              <Link to="/admin/analytics/heatmaps" className="group">
                <Card className="h-full overflow-hidden border-l-4 border-l-red-500/50 hover:border-l-red-500 hover:shadow-xl transition-all duration-300 group-hover:-translate-y-1 cursor-pointer">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="w-12 h-12 rounded-lg bg-red-500/10 flex items-center justify-center mb-3">
                        <span className="text-2xl">🗺️</span>
                      </div>
                    </div>
                    <CardTitle className="text-xl group-hover:text-red-600 transition-colors">
                      Heatmaps
                    </CardTitle>
                    <CardDescription className="mt-2">
                      View problem-prone areas and geographical issue distribution
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>

              <Link to="/admin/analytics/reports" className="group">
                <Card className="h-full overflow-hidden border-l-4 border-l-amber-500/50 hover:border-l-amber-500 hover:shadow-xl transition-all duration-300 group-hover:-translate-y-1 cursor-pointer">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="w-12 h-12 rounded-lg bg-amber-500/10 flex items-center justify-center mb-3">
                        <span className="text-2xl">📊</span>
                      </div>
                    </div>
                    <CardTitle className="text-xl group-hover:text-amber-600 transition-colors">
                      Monthly / Yearly Reports
                    </CardTitle>
                    <CardDescription className="mt-2">
                      Generate and export monthly and yearly performance reports
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            </div>
          </div>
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
                {issuesList
                  .filter((i) => (i.category || "other").toLowerCase() === selectedCategory.toLowerCase())
                  .sort((a, b) => new Date((b.createdAt || 0)).getTime() - new Date((a.createdAt || 0)).getTime())
                  .map((issue) => (
                    <div
                      key={issue._id}
                      className="flex items-center justify-between gap-4 p-3 rounded-lg border border-border bg-muted/30 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground truncate">{issue.title || "Untitled"}</p>
                        <div className="flex flex-wrap gap-3 mt-1 text-sm text-muted-foreground">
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
                        onClick={() => {
                          setCategoryDetailOpen(false);
                          navigate(`/issues/${issue._id}`);
                        }}
                      >
                        View
                      </Button>
                    </div>
                  ))}
                {issuesList.filter((i) => (i.category || "other").toLowerCase() === selectedCategory.toLowerCase()).length === 0 && (
                  <p className="text-muted-foreground text-center py-8">No issues in this category.</p>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
