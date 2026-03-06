import { useState, useEffect, useRef } from "react";
import { useI18n } from "@/hooks/use-i18n";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { StatusTracker } from "@/components/issues/StatusTracker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, MapPin, Calendar, ArrowRight } from "lucide-react";
import { issuesApi } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { useSocketEvents } from "@/hooks/use-socket";

type TrackedIssueStatus = "pending" | "verified" | "pending_approval" | "in-progress" | "resolved" | "rejected";

const statusConfig: Record<string, { label: string; className: string }> = {
  pending: { label: "Reported", className: "bg-status-reported/10 text-status-reported border-status-reported/30" },
  verified: { label: "Verified", className: "bg-status-verified/10 text-status-verified border-status-verified/30" },
  pending_approval: { label: "Pending Approval", className: "bg-amber-500/10 text-amber-600 border-amber-500/30" },
  "in-progress": { label: "In Progress", className: "bg-status-progress/10 text-status-progress border-status-progress/30" },
  resolved: { label: "Resolved", className: "bg-status-resolved/10 text-status-resolved border-status-resolved/30" },
  rejected: { label: "Rejected", className: "bg-destructive/10 text-destructive border-destructive/30" },
};

export default function TrackIssue() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [issues, setIssues] = useState<any[]>([]);
  const [searchedIssue, setSearchedIssue] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [searchPerformed, setSearchPerformed] = useState(false);

  const fetchUserIssues = async () => {
    try {
      const allIssues = await issuesApi.getAll();
      // Filter issues created by the current user
      const userIssues = allIssues.filter(
        (issue: any) => {
          const reporterId = issue.reportedBy?._id || issue.reportedBy;
          return reporterId && String(reporterId) === String(user?._id);
        }
      );
      setIssues(userIssues);
      setLoading(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load your issues",
        variant: "destructive",
      });
      setLoading(false);
    }
  };

  const fetchRef = useRef(fetchUserIssues);
  const searchedIssueRef = useRef(searchedIssue);
  fetchRef.current = fetchUserIssues;
  searchedIssueRef.current = searchedIssue;

  useEffect(() => {
    fetchUserIssues();
  }, []);

  useSocketEvents({
    "issue:status": async (data: { id?: string }) => {
      fetchRef.current();
      if (data?.id && searchedIssueRef.current?._id && String(data.id) === String(searchedIssueRef.current._id)) {
        try {
          const updated = await issuesApi.getById(data.id);
          setSearchedIssue(updated);
        } catch {
          /* ignore */
        }
      }
    },
  });

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;

    setSearching(true);
    setSearchedIssue(null);
    setSearchPerformed(true);
    try {
      const result = await issuesApi.getByFriendlyId(query);

      // API returns an array; use first match if any
      if (Array.isArray(result) && result.length > 0) {
        setSearchedIssue(result[0]);
        return;
      }

      // Fallback: find in already-loaded user issues (by issueId or friendlyId)
      const idUpper = query.toUpperCase();
      const found = issues.find(
        (i: any) =>
          (i.issueId && i.issueId.toUpperCase() === idUpper) ||
          (i.friendlyId && i.friendlyId.toUpperCase() === idUpper)
      );
      if (found) {
        setSearchedIssue(found);
      }
    } catch (error: any) {
      // On API error, still try local lookup
      const idUpper = query.toUpperCase();
      const found = issues.find(
        (i: any) =>
          (i.issueId && i.issueId.toUpperCase() === idUpper) ||
          (i.friendlyId && i.friendlyId.toUpperCase() === idUpper)
      );
      if (found) {
        setSearchedIssue(found);
      } else {
        toast({
          title: "Error",
          description: error.message || "Failed to search issue",
          variant: "destructive",
        });
      }
    } finally {
      setSearching(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getTimeAgo = (dateString: string) => {
    const now = new Date();
    const past = new Date(dateString);
    const diffInMs = now.getTime() - past.getTime();
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));

    if (diffInHours < 1) return 'Less than an hour ago';
    if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 30) return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
    const diffInMonths = Math.floor(diffInDays / 30);
    return `${diffInMonths} month${diffInMonths > 1 ? 's' : ''} ago`;
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Page Header */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            {t("track.title")}
          </h1>
          <p className="text-muted-foreground">
            {t("track.subtitle")}
          </p>
        </div>

        {/* Search by ID */}
        <div className="bg-card rounded-xl border border-border p-6 mb-8">
          <h2 className="font-semibold text-foreground mb-4">{t("track.searchByIssueId")}</h2>
          <form onSubmit={handleSearch} className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder={t("track.searchPlaceholder")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button type="submit" disabled={searching}>
              {searching ? t("track.searching") : t("track.trackButton")}
            </Button>
          </form>

          {/* Search Result */}
          {searchPerformed && searchQuery && searchedIssue === null && !searching && (
            <div className="mt-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-center">
              <p className="text-destructive">{t("track.noIssueFound")} "{searchQuery}"</p>
            </div>
          )}

          {searchedIssue && (
            <div className="mt-6 pt-6 border-t border-border animate-fade-in">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                          <span className="font-mono text-sm text-muted-foreground">
                            {searchedIssue.issueId || searchedIssue.friendlyId || searchedIssue._id}
                          </span>
                    <Badge variant="secondary" className={`${statusConfig[searchedIssue.status as TrackedIssueStatus]?.className || ''} border`}>
                      {statusConfig[searchedIssue.status as TrackedIssueStatus]?.label || searchedIssue.status}
                    </Badge>
                  </div>
                  <h3 className="font-semibold text-foreground">{searchedIssue.title}</h3>
                </div>
                <Link to={`/issues/${searchedIssue._id}`}>
                  <Button variant="outline" size="sm">
                    {t("common.viewDetails")}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
              <div className="mb-6">
                <StatusTracker
                  currentStatus={searchedIssue.status}
                  budget={searchedIssue.budget}
                  approvalStatus={searchedIssue.approvalStatus}
                  citizenUpdateMessage={searchedIssue.citizenUpdateMessage}
                  expectedResolutionDate={searchedIssue.expectedResolutionDate}
                  resolutionTimelineMessage={searchedIssue.resolutionTimelineMessage}
                  isCitizenView={true}
                />
              </div>
            </div>
          )}
        </div>

        {/* User's Reported Issues */}
        <div>
          <h2 className="text-xl font-semibold text-foreground mb-4">{t("track.yourReportedIssues")}</h2>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-4">
              {issues.map((issue) => {
                const statusInfo = statusConfig[issue.status as TrackedIssueStatus] || statusConfig.pending;
                const location = typeof issue.location === 'object' ? issue.location?.address : issue.location;

                return (
                  <div
                    key={issue._id}
                    className="bg-card rounded-xl border border-border p-5 hover:shadow-md transition-shadow animate-fade-in"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-mono text-sm text-muted-foreground">
                            {issue.friendlyId || issue._id.slice(-6)}
                          </span>
                          <Badge variant="secondary" className={`${statusInfo.className} border`}>
                            {statusInfo.label}
                          </Badge>
                          <Badge variant="outline">{issue.category}</Badge>
                        </div>
                        <h3 className="font-semibold text-foreground mb-2">{issue.title}</h3>
                        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1.5">
                            <MapPin className="w-4 h-4" />
                            {location || t("common.noLocation")}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-4 h-4" />
                            {t("track.reported")}: {formatDate(issue.createdAt)}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <p className="text-xs text-muted-foreground">
                          {t("track.lastUpdate")}: {getTimeAgo(issue.updatedAt)}
                        </p>
                        <Link to={`/issues/${issue._id}`}>
                          <Button variant="outline" size="sm">
                            {t("common.viewDetails")}
                            <ArrowRight className="w-4 h-4" />
                          </Button>
                        </Link>
                      </div>
                    </div>

                    {/* Mini Status Tracker */}
                    <div className="mt-4 pt-4 border-t border-border">
                      <StatusTracker
                        currentStatus={issue.status}
                        budget={issue.budget}
                        approvalStatus={issue.approvalStatus}
                        citizenUpdateMessage={issue.citizenUpdateMessage}
                        expectedResolutionDate={issue.expectedResolutionDate}
                        resolutionTimelineMessage={issue.resolutionTimelineMessage}
                        isCitizenView={true}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Empty State */}
          {!loading && issues.length === 0 && (
            <div className="text-center py-12 bg-card rounded-xl border border-border">
              <p className="text-muted-foreground mb-4">{t("track.noIssuesYet")}</p>
              <Link to="/report">
                <Button>{t("track.reportFirstIssue")}</Button>
              </Link>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
