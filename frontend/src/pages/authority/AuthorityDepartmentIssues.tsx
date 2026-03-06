import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { IssueCard } from "@/components/issues/IssueCard";
import { useAuth } from "@/hooks/use-auth";
import { issuesApi, departmentsApi } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Building2, Search, Filter } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const categories = ["All", "roads", "water", "electricity", "sanitation", "parks", "streetlights", "drainage", "traffic", "environment", "animal control", "other"];
const statuses = ["All", "pending", "verified", "pending_approval", "in-progress", "resolved", "rejected", "escalated"];
const priorities = ["All", "low", "medium", "high"];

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

export default function AuthorityDepartmentIssues() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [issues, setIssues] = useState<any[]>([]);
  const [filteredIssues, setFilteredIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("All");
  const [priority, setPriority] = useState("All");
  const [search, setSearch] = useState("");
  const [departmentName, setDepartmentName] = useState<string | null>(null);
  const [categoryDetailOpen, setCategoryDetailOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const departmentId = user?.department?._id || user?.department || null;

  const byCategory = Object.entries(
    issues.reduce((acc: Record<string, number>, i: any) => {
      const cat = i.category || "other";
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  useEffect(() => {
    const fetchIssues = async () => {
      setLoading(true);
      try {
        let data: any[] = [];
        if (departmentId) {
          const res = await departmentsApi.getIssues(departmentId);
          data = Array.isArray(res) ? res : (res?.issues ?? []);
          const dept = await departmentsApi.getById(departmentId).catch(() => null);
          setDepartmentName(dept?.name || "Your Department");
        } else {
          const res = await issuesApi.getAll({ limit: 500 });
          data = Array.isArray(res) ? res : (res?.issues ?? []);
          setDepartmentName(null);
        }
        setIssues(data);
      } catch (error: any) {
        toast({
          title: "Error loading issues",
          description: error.message || "Failed to load department issues",
          variant: "destructive",
        });
        setIssues([]);
      } finally {
        setLoading(false);
      }
    };
    fetchIssues();
  }, [departmentId]);

  useEffect(() => {
    let filtered = [...issues];
    if (category !== "All") filtered = filtered.filter((i) => i.category?.toLowerCase() === category.toLowerCase());
    if (status !== "All") filtered = filtered.filter((i) => i.status === status);
    if (priority !== "All") filtered = filtered.filter((i) => (i.priority || "medium").toLowerCase() === priority.toLowerCase());
    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (i) =>
          i.title?.toLowerCase().includes(q) ||
          i.description?.toLowerCase().includes(q) ||
          i.issueId?.toLowerCase().includes(q) ||
          i.location?.address?.toLowerCase().includes(q)
      );
    }
    setFilteredIssues(filtered);
  }, [issues, category, status, priority, search]);

  const redAlertIssues = filteredIssues.filter((i) => (i.redAlertAt || i.isHighPriority) && i.status !== "resolved");
  const hasRedAlert = redAlertIssues.length > 0;

  return (
    <div className={`min-h-screen ${hasRedAlert ? "bg-red-50/30" : "bg-background"}`}>
      <Header />
      {hasRedAlert && (
        <div className="bg-red-600 text-white border-b-4 border-red-800 shadow-lg">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl font-bold animate-pulse">⚠</span>
              <div>
                <p className="font-bold text-lg">Red Alert / High Priority – Immediate action required</p>
                <p className="text-sm text-red-100">
                  {redAlertIssues.length} issue(s) require urgent attention.{" "}
                  <Link to="/authority/issue-management" className="underline font-medium">
                    View & take action →
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-2 mb-6">
          <Building2 className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold text-foreground">Department Issues</h1>
            <p className="text-muted-foreground">
              {departmentName
                ? `Issues assigned to ${departmentName}`
                : "All issues (no department assigned to your account)"}
            </p>
          </div>
        </div>

        {/* Issues by Department - clickable cards */}
        {!loading && byCategory.length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-foreground mb-3">Issues by Department</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {byCategory.map((cat, i) => (
                <div
                  key={cat.name}
                  className="cursor-pointer rounded-lg border border-border p-3 hover:shadow-md hover:-translate-y-0.5 transition-all border-l-4 bg-card"
                  style={{ borderLeftColor: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}
                  onClick={() => {
                    setSelectedCategory(cat.name);
                    setCategoryDetailOpen(true);
                  }}
                >
                  <p className="text-sm font-medium text-foreground capitalize">
                    {CATEGORY_TO_DEPARTMENT[cat.name] || `${cat.name} Department`}
                  </p>
                  <p className="text-xl font-bold mt-1" style={{ color: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}>
                    {cat.value}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">problems reported</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by title, description, or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-[140px]">
                <Filter className="w-4 h-4 mr-1" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {statuses.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.replace("_", " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger className="w-[130px]">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                {priorities.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12 text-muted-foreground">Loading...</div>
        ) : filteredIssues.length === 0 ? (
          <div className="text-center py-12 bg-secondary/30 rounded-xl border border-border">
            <p className="text-muted-foreground">No issues match your filters.</p>
            <Link to="/authority/issues" className="text-primary hover:underline mt-2 inline-block">
              Manage all issues →
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredIssues.map((issue) => (
              <IssueCard
                key={issue._id}
                id={issue._id}
                issueId={issue.issueId}
                title={issue.title}
                category={issue.category}
                location={issue.location?.address || (typeof issue.location === "string" ? issue.location : "") || "No location"}
                status={
                  issue.status === "pending" ? "reported" :
                  issue.status === "in-progress" ? "progress" :
                  issue.status === "pending_approval" ? "pending_approval" :
                  issue.status === "rejected" ? "rejected" :
                  (issue.status as "reported" | "verified" | "progress" | "resolved")
                }
                priority={(issue.priority || "medium") as "high" | "low" | "medium"}
                upvotes={issue.upvotes ?? 0}
                comments={0}
                createdAt={issue.createdAt ? new Date(issue.createdAt).toLocaleString() : ""}
                imageUrl={issue.images?.[0] || undefined}
              />
            ))}
          </div>
        )}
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
                {issues.filter((i) => (i.category || "other").toLowerCase() === selectedCategory.toLowerCase()).length === 0 && (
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
