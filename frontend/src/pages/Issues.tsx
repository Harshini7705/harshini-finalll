import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/hooks/use-i18n";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { IssueCard } from "@/components/issues/IssueCard";
import { IssueMap } from "@/components/map/IssueMap";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Map, List, SlidersHorizontal, X } from "lucide-react";
import { issuesApi } from "@/lib/api";
import { getIssueCoordinates } from "@/lib/mapUtils";
import { toast } from "@/hooks/use-toast";
import { useDebounce } from "@/hooks/use-debounce";

type Issue = {
  _id: string;
  issueId?: string;
  title: string;
  category: string;
  location: {
    address: string;
    coordinates?: { lat: number; lng: number };
  };
  status: string;
  priority: string;
  upvotes: number;
  images?: string[];
  createdAt: string;
  reportedBy?: any;
  isHighPriority?: boolean;
  redAlertAt?: string | null;
};

const categories = ["All", "roads", "water", "electricity", "sanitation", "streetlights", "drainage", "parks", "traffic", "environment", "animal control", "other"];
const statuses = ["All", "Reported", "Verified", "Pending Approval", "In Progress", "Resolved", "Rejected"];
const priorities = ["All", "Low", "Medium", "High"];

const statusToBackend: Record<string, string> = {
  Reported: "pending",
  Verified: "verified",
  "Pending Approval": "pending_approval",
  "In Progress": "in-progress",
  Resolved: "resolved",
  Rejected: "rejected",
};

export default function Issues() {
  const { role } = useAuth();
  const { t } = useI18n();
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedPriority, setSelectedPriority] = useState("All");
  const [showFilters, setShowFilters] = useState(false);

  // Fetch issues from API (debounced search to avoid excessive API calls)
  useEffect(() => {
    const fetchIssues = async () => {
      setLoading(true);
      try {
        const filters = {
          category: selectedCategory !== "All" ? selectedCategory.toLowerCase() : undefined,
          status: selectedStatus !== "All" ? (statusToBackend[selectedStatus] || selectedStatus.toLowerCase()) : undefined,
          priority: selectedPriority !== "All" ? selectedPriority.toLowerCase() : undefined,
          search: debouncedSearch || undefined,
        };
        const data = await issuesApi.getAll(filters);
        const list = Array.isArray(data) ? data : (data?.issues ?? []);
        setIssues(list);
      } catch (error: any) {
        toast({
          title: "Error loading issues",
          description: error.message || "Failed to load issues",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchIssues();
  }, [debouncedSearch, selectedCategory, selectedStatus, selectedPriority]);

  const activeFilters = [
    selectedCategory !== "All" && selectedCategory,
    selectedStatus !== "All" && selectedStatus,
    selectedPriority !== "All" && selectedPriority,
  ].filter(Boolean);

  const clearFilters = () => {
    setSelectedCategory("All");
    setSelectedStatus("All");
    setSelectedPriority("All");
    setSearchQuery("");
  };

  const filteredIssues = issues.filter((issue) => {
    const addr = issue.location?.address || (typeof issue.location === "string" ? issue.location : "") || "";
    const matchesSearch =
      issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      addr.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || issue.category?.toLowerCase() === selectedCategory.toLowerCase();
    const expectedStatus = statusToBackend[selectedStatus] || selectedStatus?.toLowerCase();
    const matchesStatus = selectedStatus === "All" || issue.status === expectedStatus;
    const matchesPriority = selectedPriority === "All" || issue.priority === selectedPriority.toLowerCase();

    return matchesSearch && matchesCategory && matchesStatus && matchesPriority;
  });

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            {t("issues.title")}
          </h1>
          <p className="text-muted-foreground">
            {t("issues.subtitle")}
          </p>
        </div>

        {/* Search and View Toggle */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder={t("issues.searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2">
            <Button
              variant={showFilters ? "default" : "outline"}
              onClick={() => setShowFilters(!showFilters)}
            >
              <SlidersHorizontal className="w-4 h-4" />
              {t("common.filters")}
              {activeFilters.length > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {activeFilters.length}
                </Badge>
              )}
            </Button>
            <div className="flex border border-border rounded-lg overflow-hidden">
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="icon"
                className="rounded-none"
                onClick={() => setViewMode("list")}
              >
                <List className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === "map" ? "default" : "ghost"}
                size="icon"
                className="rounded-none"
                onClick={() => setViewMode("map")}
              >
                <Map className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="bg-card border border-border rounded-xl p-4 mb-6 animate-fade-in">
            <div className="flex flex-wrap gap-4">
              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-medium text-foreground mb-2 block">
                  {t("common.category")}
                </label>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-medium text-foreground mb-2 block">
                  {t("common.status")}
                </label>
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {statuses.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-medium text-foreground mb-2 block">
                  {t("common.priority")}
                </label>
                <Select value={selectedPriority} onValueChange={setSelectedPriority}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    {priorities.map((priority) => (
                      <SelectItem key={priority} value={priority}>
                        {priority}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {activeFilters.length > 0 && (
              <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border">
                <span className="text-sm text-muted-foreground">{t("issues.activeFilters")}</span>
                <div className="flex flex-wrap gap-2">
                  {activeFilters.map((filter) => (
                    <Badge key={filter} variant="secondary" className="gap-1">
                      {filter}
                    </Badge>
                  ))}
                </div>
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  <X className="w-4 h-4 mr-1" />
                  {t("common.clearAll")}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Results Count */}
        <p className="text-sm text-muted-foreground mb-4">
          Showing {filteredIssues.length} of {issues.length} issues
        </p>

        {/* Content */}
        {viewMode === "list" ? (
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
                priority={issue.priority as "high" | "low" | "medium"}
                upvotes={issue.upvotes}
                comments={0}
                createdAt={new Date(issue.createdAt).toLocaleString()}
                imageUrl={issue.images?.[0] || undefined}
              />
            ))}
          </div>
        ) : (
          <IssueMap
            className="h-[600px]"
            showViewToggle
            markers={filteredIssues
              .map((issue) => {
                const coords = getIssueCoordinates(issue);
                if (!coords) return null;
                return {
                  id: issue._id,
                  lat: coords.lat,
                  lng: coords.lng,
                status: (issue.status === "pending"
                  ? "reported"
                  : issue.status === "assigned"
                    ? "assigned"
                    : issue.status === "in-progress"
                      ? "progress"
                      : issue.status === "pending_approval"
                        ? "pending_approval"
                        : issue.status === "rejected"
                          ? "rejected"
                          : issue.status) as "reported" | "verified" | "progress" | "resolved" | "pending_approval" | "rejected" | "assigned",
                title: issue.title,
                isHighPriority: issue.isHighPriority,
                redAlertAt: issue.redAlertAt,
              };
              })
              .filter((m): m is NonNullable<typeof m> => m !== null)}
          />
        )}

        {filteredIssues.length === 0 && (
          <div className="text-center py-16">
            <p className="text-muted-foreground">{t("issues.noIssuesFound")}</p>
            <Button variant="link" onClick={clearFilters}>
              {t("issues.clearFilters")}
            </Button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
