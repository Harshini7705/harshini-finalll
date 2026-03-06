import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { StatusTracker } from "@/components/issues/StatusTracker";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  MapPin,
  ThumbsUp,
  Share2,
  Calendar,
  User,
  ArrowLeft,
  Send,
  Flag,
  Clock,
  Reply,
  CheckCircle,
  AlertTriangle,
  History,
  RotateCcw,
  AlertOctagon,
  Zap,
  RefreshCw,
  CalendarClock,
  FileWarning,
  DollarSign,
  XCircle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { issuesApi, commentsApi, departmentsApi } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { useSocketEvents } from "@/hooks/use-socket";

type IssueComment = {
  _id: string;
  user: {
    name: string;
    role?: string;
  };
  content: string;
  createdAt: string;
  parent?: string | null;
};

type Issue = {
  _id: string;
  issueId?: string;
  title: string;
  description: string;
  category: string;
  location: {
    address: string;
    coordinates?: { lat: number; lng: number };
  };
  status: "pending" | "verified" | "pending_approval" | "in-progress" | "resolved" | "rejected";
  priority: "low" | "medium" | "high";
  budget?: "low" | "medium" | "high";
  estimatedCost?: number;
  routeType?: "ADMIN_PATH" | "DIRECT_PATH";
  approvalStatus?: string;
  rejectionReason?: string;
  upvotes: number;
  upvotedBy?: string[];
  createdAt: string;
  updatedAt: string;
  reportedBy: {
    name: string;
    _id?: string;
  };
  assignedTo?: {
    name: string;
  };
  department?: {
    _id?: string;
    name: string;
  };
  images: string[];
  estimatedResolutionDays?: number;
  actionTakenNotes?: string;
  estimatedBudgetAmount?: number;
  resolutionTimelineMessage?: string;
  citizenUpdateMessage?: string;
  expectedResolutionDate?: string | null;
  adminConditions?: string;
  adminApprovalTimelineMonths?: number;
  adminBudgetAvailableAfter?: string;
  isHighPriority?: boolean;
  redAlertAt?: string;
  strictDeadline?: string;
  disciplinaryWarnings?: Array<{ note: string; warnedAt: string }>;
};

const priorityConfig = {
  low: { label: "Low Priority", className: "bg-priority-low/10 text-priority-low border-priority-low/30" },
  medium: { label: "Medium Priority", className: "bg-priority-medium/10 text-priority-medium border-priority-medium/30" },
  high: { label: "High Priority", className: "bg-priority-high/10 text-priority-high border-priority-high/30" },
};

const statusMap: Record<string, string> = {
  pending: "reported",
  verified: "verified",
  pending_approval: "budget_decision",
  "in-progress": "progress",
  resolved: "resolved",
  rejected: "rejected",
};

export default function IssueDetail() {
  const { id } = useParams();
  const { user, role } = useAuth();
  const [issue, setIssue] = useState<Issue | null>(null);
  const [comments, setComments] = useState<IssueComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasUpvoted, setHasUpvoted] = useState(false);
  const [upvotes, setUpvotes] = useState(0);
  const [newComment, setNewComment] = useState("");
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [budgetUpdating, setBudgetUpdating] = useState(false);
  const [approvalRequesting, setApprovalRequesting] = useState(false);
  const [statusHistory, setStatusHistory] = useState<Array<{ status: string; changedAt: string; changedBy?: { name: string }; note?: string }>>([]);
  const [resubmitting, setResubmitting] = useState(false);
  const [estimatedDays, setEstimatedDays] = useState<string>("");
  const [actionNotes, setActionNotes] = useState("");
  const [adminActionLoading, setAdminActionLoading] = useState(false);
  const [departments, setDepartments] = useState<{ _id: string; name: string }[]>([]);
  const [reassignDept, setReassignDept] = useState("");
  const [disciplinaryNote, setDisciplinaryNote] = useState("");
  const [strictDeadlineVal, setStrictDeadlineVal] = useState("");
  const [estimateBudgetAmount, setEstimateBudgetAmount] = useState("");
  const [estimateBudgetLevel, setEstimateBudgetLevel] = useState<"low" | "medium" | "high">("medium");
  const [estimateBudgetLoading, setEstimateBudgetLoading] = useState(false);
  const [resolutionTimelineMessage, setResolutionTimelineMessage] = useState("");
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [approveConditions, setApproveConditions] = useState("");
  const [approveTimelineMonths, setApproveTimelineMonths] = useState("");
  const [approveBudgetAvailableAfter, setApproveBudgetAvailableAfter] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [approvalActionLoading, setApprovalActionLoading] = useState(false);
  const [citizenUpdateMessage, setCitizenUpdateMessage] = useState("");
  const [expectedResolutionDateVal, setExpectedResolutionDateVal] = useState("");
  const [citizenUpdateLoading, setCitizenUpdateLoading] = useState(false);

  const fetchIssue = async () => {
    if (!id) return;

    setLoading(true);
    try {
      const [issueData, commentsData, historyData] = await Promise.all([
        issuesApi.getById(id),
        commentsApi.getByIssue(id),
        issuesApi.getStatusHistory(id).catch(() => ({ history: [] })),
      ]);

      setIssue(issueData);
      setComments(commentsData);
      setStatusHistory(historyData?.history || []);
      setUpvotes(issueData.upvotes);
      const userId = user?._id?.toString?.() || (user as any)?.id;
      setHasUpvoted(Array.isArray(issueData.upvotedBy) && userId && issueData.upvotedBy.some((uid: any) => String(uid) === userId));
    } catch (error: any) {
      setIssue(null);
      toast({
        title: "Error loading issue",
        description: error.message || "Failed to load issue details",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const idRef = useRef(id);
  const fetchRef = useRef(fetchIssue);
  idRef.current = id;
  fetchRef.current = fetchIssue;

  useEffect(() => {
    fetchIssue();
  }, [id, user?._id]);

  useSocketEvents({
    "issue:status": (data: { id?: string }) => {
      if (data?.id && idRef.current && String(data.id) === String(idRef.current)) {
        fetchRef.current();
      }
    },
  });

  useEffect(() => {
    if (role?.toLowerCase() === "admin" || user?.role?.toLowerCase() === "admin") {
      departmentsApi.getAll().then(setDepartments).catch(() => {});
    }
  }, [role, user?.role]);

  const handleUpvote = async () => {
    if (!id) return;

    try {
      const updated = await issuesApi.upvote(id) as any;
      if (updated) {
        setHasUpvoted(Array.isArray(updated.upvotedBy) && user?._id && updated.upvotedBy.some((uid: any) => String(uid) === String(user._id)));
        setUpvotes(updated.upvotes ?? upvotes);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to upvote",
        variant: "destructive",
      });
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!id) return;
    setStatusUpdating(true);
    try {
      const extras: { estimatedResolutionDays?: number; actionTakenNotes?: string } = {};
      if (estimatedDays) extras.estimatedResolutionDays = parseInt(estimatedDays, 10);
      if (actionNotes) extras.actionTakenNotes = actionNotes;
      const updated = await issuesApi.updateStatus(id, newStatus, extras);
      setIssue(updated);
      setEstimatedDays("");
      setActionNotes("");
      toast({ title: "Status updated", description: `Issue status set to ${newStatus}` });
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to update status", variant: "destructive" });
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleBudgetChange = async (newBudget: string) => {
    if (!id) return;
    setBudgetUpdating(true);
    try {
      const updated = await issuesApi.setBudget(id, newBudget);
      setIssue(updated);
      toast({ title: "Budget updated", description: `Budget set to ${newBudget}` });
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to update budget", variant: "destructive" });
    } finally {
      setBudgetUpdating(false);
    }
  };

  const handleRequestApproval = async () => {
    if (!id) return;
    setApprovalRequesting(true);
    try {
      const updated = await issuesApi.requestApproval(id);
      setIssue(updated);
      toast({ title: "Approval requested", description: "Admin has been notified. You can proceed once approved." });
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to request approval", variant: "destructive" });
    } finally {
      setApprovalRequesting(false);
    }
  };

  const handleEstimateBudget = async () => {
    if (!id || !estimateBudgetAmount) return;
    const amount = parseInt(estimateBudgetAmount.replace(/,/g, ""), 10);
    if (isNaN(amount) || amount < 0) {
      toast({ title: "Invalid amount", description: "Enter a valid budget in rupees", variant: "destructive" });
      return;
    }
    setEstimateBudgetLoading(true);
    try {
      const updated = await issuesApi.estimateBudget(id, { estimatedBudgetAmount: amount, budget: estimateBudgetLevel });
      setIssue(updated);
      setEstimateBudgetAmount("");
      toast({
        title: amount >= 30000000 ? "Special approval requested" : "Budget estimated",
        description: amount >= 30000000 ? "Admin has been notified. Proceed once approved." : "Resolution will proceed.",
      });
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to estimate budget", variant: "destructive" });
    } finally {
      setEstimateBudgetLoading(false);
    }
  };

  const handleSetResolutionTimeline = async () => {
    if (!id) return;
    setTimelineLoading(true);
    try {
      const payload: { resolutionTimelineMessage?: string; estimatedResolutionDays?: number; expectedResolutionDate?: string } = {};
      if (resolutionTimelineMessage.trim()) payload.resolutionTimelineMessage = resolutionTimelineMessage.trim();
      if (estimatedDays) payload.estimatedResolutionDays = parseInt(estimatedDays, 10);
      if (expectedResolutionDateVal) payload.expectedResolutionDate = expectedResolutionDateVal;
      const updated = await issuesApi.setResolutionTimeline(id, payload);
      setIssue(updated);
      setResolutionTimelineMessage("");
      setEstimatedDays("");
      setExpectedResolutionDateVal("");
      toast({ title: "Timeline updated", description: "Citizen has been notified with the resolution timeline." });
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to update timeline", variant: "destructive" });
    } finally {
      setTimelineLoading(false);
    }
  };

  const handleResubmit = async () => {
    if (!id) return;
    setResubmitting(true);
    try {
      const updated = await issuesApi.resubmit(id);
      setIssue(updated);
      setStatusHistory((prev) => [...prev, { status: "pending", changedAt: new Date().toISOString(), note: "Re-submitted after rejection" }]);
      toast({ title: "Re-submitted", description: "Your issue has been re-submitted for review." });
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to re-submit", variant: "destructive" });
    } finally {
      setResubmitting(false);
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({
      title: "Link copied!",
      description: "Issue link has been copied to clipboard.",
    });
  };

  const handleApprove = async () => {
    if (!id) return;
    setApprovalActionLoading(true);
    try {
      const payload: { conditions?: string; timelineMonths?: number; budgetAvailableAfter?: string } = {};
      if (approveConditions.trim()) payload.conditions = approveConditions.trim();
      if (approveTimelineMonths && !isNaN(Number(approveTimelineMonths))) payload.timelineMonths = Number(approveTimelineMonths);
      if (approveBudgetAvailableAfter) payload.budgetAvailableAfter = approveBudgetAvailableAfter;
      const updated = await issuesApi.approve(id, Object.keys(payload).length ? payload : undefined);
      setIssue(updated);
      setApproveDialogOpen(false);
      setApproveConditions("");
      setApproveTimelineMonths("");
      setApproveBudgetAvailableAfter("");
      toast({ title: "Approved", description: "Issue approved. Department can now update timeline." });
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to approve", variant: "destructive" });
    } finally {
      setApprovalActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!id) return;
    setApprovalActionLoading(true);
    try {
      const updated = await issuesApi.reject(id, rejectionReason);
      setIssue(updated);
      setRejectDialogOpen(false);
      setRejectionReason("");
      toast({ title: "Rejected", description: "Issue has been rejected.", variant: "destructive" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to reject", variant: "destructive" });
    } finally {
      setApprovalActionLoading(false);
    }
  };

  const handleSendCitizenUpdate = async () => {
    if (!id) return;
    if (!citizenUpdateMessage.trim() && !expectedResolutionDateVal) {
      toast({ title: "Enter message or date", description: "Provide at least one.", variant: "destructive" });
      return;
    }
    setCitizenUpdateLoading(true);
    try {
      const updated = await issuesApi.sendCitizenUpdate(id, {
        message: citizenUpdateMessage.trim() || undefined,
        expectedResolutionDate: expectedResolutionDateVal || undefined,
      });
      setIssue(updated);
      setCitizenUpdateMessage("");
      setExpectedResolutionDateVal("");
      toast({ title: "Update sent", description: "Citizen has been notified with your message." });
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to send update", variant: "destructive" });
    } finally {
      setCitizenUpdateLoading(false);
    }
  };

  const handleComment = async () => {
    if (!newComment.trim() || !id) return;

    try {
      const comment = await commentsApi.create(id, newComment);
      setComments((prev) => [...prev, comment]);
      toast({
        title: "Comment posted",
        description: "Your comment has been added to the discussion.",
      });
      setNewComment("");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to post comment",
        variant: "destructive",
      });
    }
  };

  const handleReply = async (parentId: string) => {
    if (!replyContent.trim() || !id) return;

    setSendingReply(true);
    try {
      const reply = await commentsApi.create(id, replyContent, undefined, parentId);
      setComments((prev) => [...prev, reply]);
      toast({
        title: "Reply posted",
        description: "Your reply has been added.",
      });
      setReplyContent("");
      setReplyingToId(null);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to post reply",
        variant: "destructive",
      });
    } finally {
      setSendingReply(false);
    }
  };

  // Build threaded structure: root comments (no parent) and replies per parent
  const rootComments = comments.filter((c) => !c.parent || c.parent === undefined);
  const getReplies = (parentId: string) =>
    comments
      .filter((c) => c.parent === parentId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  const totalCommentCount = comments.length;

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-secondary rounded w-1/4"></div>
            <div className="h-64 bg-secondary rounded"></div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <Link
            to="/issues"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Issues
          </Link>
          <div className="bg-card rounded-xl border border-border p-6">
            <h1 className="text-xl font-semibold text-foreground mb-2">Issue not found</h1>
            <p className="text-muted-foreground">
              The issue you're looking for doesn't exist or may have been removed.
            </p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const priorityInfo = priorityConfig[issue.priority] ?? priorityConfig.medium;

  const hasRedAlert = (issue.redAlertAt || issue.isHighPriority) && issue.status !== "resolved";

  return (
    <div className={`min-h-screen bg-background ${hasRedAlert ? "ring-2 ring-red-500/30" : ""}`}>
      <Header />

      {/* Red Alert Banner (for all users when issue has red alert) */}
      {hasRedAlert && (
        <div className="bg-red-600 text-white border-b-4 border-red-800">
          <div className="container mx-auto px-4 py-3">
            <p className="font-bold flex items-center gap-2">
              <AlertOctagon className="w-5 h-5" />
              {issue.redAlertAt ? "Red Alert issued by Admin. Issue escalated to department head." : "This issue has been marked as High Priority by Admin."}
            </p>
            {issue.estimatedResolutionDays != null && (
              <p className="text-sm text-red-100 mt-1">Expected resolution within {issue.estimatedResolutionDays} days</p>
            )}
            {issue.actionTakenNotes && (
              <p className="text-sm text-red-100 mt-1">Action Taken: {issue.actionTakenNotes}</p>
            )}
          </div>
        </div>
      )}

      <main className="container mx-auto px-4 py-8">
        {/* Back Button */}
        <Link to="/issues" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-6">
          <ArrowLeft className="w-4 h-4" />
          Back to Issues
        </Link>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header */}
            <div className="bg-card rounded-xl border border-border p-6">
              <div className="flex flex-wrap gap-2 mb-4">
                <Badge variant="secondary">{issue.category}</Badge>
                <Badge variant="outline" className={`${priorityInfo.className} border`}>
                  {priorityInfo.label}
                </Badge>
                {issue.estimatedCost != null && (
                  <Badge variant="outline" className="bg-muted">
                    Est. {issue.estimatedCost.toLocaleString()}+
                  </Badge>
                )}
                {issue.routeType && (
                  <Badge
                    variant="outline"
                    className={
                      issue.routeType === "ADMIN_PATH"
                        ? "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-800"
                        : "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-200 dark:border-emerald-800"
                    }
                  >
                    {issue.routeType === "ADMIN_PATH" ? "Admin Path" : "Direct Path"}
                  </Badge>
                )}
              </div>
              <h1 className="text-2xl font-bold text-foreground mb-4">
                {issue.title}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  {issue.location?.address || (typeof issue.location === "string" ? issue.location : "No location")}
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  {issue.createdAt}
                </span>
                <span className="flex items-center gap-1.5">
                  <User className="w-4 h-4" />
                  {issue.reportedBy?.name ?? "Unknown"}
                </span>
                {issue.issueId && (
                  <Badge variant="outline" className="bg-primary/10 text-primary border-primary font-mono font-semibold ml-auto">
                    Issue ID : {issue.issueId}
                  </Badge>
                )}
              </div>
            </div>

            {/* Status Tracker */}
            <div className="bg-card rounded-xl border border-border p-6">
              <h2 className="font-semibold text-foreground mb-6">Issue Status</h2>
              <StatusTracker
                currentStatus={issue.status}
                budget={issue.budget}
                approvalStatus={issue.approvalStatus}
                rejectionReason={issue.rejectionReason}
                citizenUpdateMessage={issue.citizenUpdateMessage}
                expectedResolutionDate={issue.expectedResolutionDate}
                resolutionTimelineMessage={issue.resolutionTimelineMessage}
                isCitizenView={role === "citizen"}
              />
              {issue.status === "rejected" &&
                user?._id &&
                issue.reportedBy?._id &&
                String(user._id) === String(issue.reportedBy._id) && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <Button onClick={handleResubmit} disabled={resubmitting} variant="outline" className="gap-2">
                      <RotateCcw className="w-4 h-4" />
                      {resubmitting ? "Re-submitting..." : "Re-submit Issue"}
                    </Button>
                    <p className="text-xs text-muted-foreground mt-2">
                      Revise your issue and submit again for review.
                    </p>
                  </div>
                )}
            </div>

            {/* Status History Timeline - citizens see sanitized version (no internal details) */}
            {statusHistory.length > 0 && (
              <div className="bg-card rounded-xl border border-border p-6">
                <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                  <History className="w-4 h-4" />
                  Status History
                </h2>
                <div className="space-y-3">
                  {[...statusHistory]
                    .reverse()
                    .map((h, i) => {
                      const isCitizen = role === "citizen";
                      const displayStatus = isCitizen && h.status === "rejected" ? "Under Review" : (h.status?.replace("_", " ") ?? "");
                      const isInternalNote = h.note?.toLowerCase().includes("reject") || h.note?.toLowerCase().includes("budget") || h.note?.toLowerCase().includes("admin") || h.status === "rejected";
                      const displayNote = isCitizen && isInternalNote ? null : h.note;
                      const showChangedBy = !isCitizen || (h.status !== "rejected" && h.status !== "pending_approval");
                      return (
                        <div key={i} className="flex gap-4 text-sm">
                          <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                          <div>
                            <p className="font-medium text-foreground capitalize">{displayStatus}</p>
                            <p className="text-muted-foreground text-xs">
                              {new Date(h.changedAt).toLocaleString()}
                              {showChangedBy && h.changedBy?.name && ` · ${h.changedBy.name}`}
                            </p>
                            {displayNote && <p className="text-muted-foreground text-xs mt-0.5">{displayNote}</p>}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Images */}
            <div className="bg-card rounded-xl border border-border p-6">
              <h2 className="font-semibold text-foreground mb-4">Photos</h2>
              <div className="space-y-4">
                {Array.isArray(issue.images) && issue.images.length > 0 ? (
                  <>
                    <div className="aspect-video rounded-xl overflow-hidden bg-secondary">
                      <img
                        src={issue.images[selectedImage] || issue.images[0]}
                        alt="Issue"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex gap-2">
                      {issue.images.map((img, index) => (
                        <button
                          key={index}
                          onClick={() => setSelectedImage(index)}
                          className={`w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${selectedImage === index ? "border-primary" : "border-border"
                            }`}
                        >
                          <img src={img} alt={`Thumbnail ${index + 1}`} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="aspect-video rounded-xl bg-secondary flex items-center justify-center text-muted-foreground">
                    No photos
                  </div>
                )}
              </div>
            </div>

            {/* Description */}
            <div className="bg-card rounded-xl border border-border p-6">
              <h2 className="font-semibold text-foreground mb-4">Description</h2>
              <p className="text-muted-foreground leading-relaxed">
                {issue.description}
              </p>
            </div>

            {/* Comments */}
            <div className="bg-card rounded-xl border border-border p-6">
              <h2 className="font-semibold text-foreground mb-6">
                Comments ({totalCommentCount})
              </h2>
              <div className="space-y-4 mb-6">
                {rootComments.map((comment) => {
                  const authorName = comment.user?.name ?? "Unknown";
                  const isAuthority = comment.user?.role === "authority" || comment.user?.role === "admin";
                  const replies = getReplies(comment._id);
                  const isReplyingToThis = replyingToId === comment._id;
                  return (
                    <div key={comment._id} className="space-y-2">
                      <div
                        className={`p-4 rounded-lg ${isAuthority ? "bg-primary/5 border border-primary/20" : "bg-secondary"
                          }`}
                      >
                        <div className="flex items-start gap-3">
                          <Avatar className="w-8 h-8 shrink-0">
                            <AvatarFallback className={isAuthority ? "bg-primary text-primary-foreground" : ""}>
                              {authorName.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span className="font-medium text-sm text-foreground">
                                {authorName}
                              </span>
                              {isAuthority && (
                                <Badge variant="secondary" className="text-xs">Official</Badge>
                              )}
                              <span className="text-xs text-muted-foreground">{comment.createdAt}</span>
                            </div>
                            <p className="text-sm text-muted-foreground">{comment.content}</p>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="mt-2 h-8 px-2 text-muted-foreground hover:text-foreground"
                              onClick={() => {
                                setReplyingToId(comment._id);
                                setReplyContent("");
                              }}
                            >
                              <Reply className="w-3.5 h-3.5 mr-1" />
                              Reply
                            </Button>
                          </div>
                        </div>
                      </div>
                      {isReplyingToThis && (
                        <div className="ml-10 flex gap-2 items-end">
                          <Textarea
                            placeholder={`Reply to ${authorName}...`}
                            value={replyContent}
                            onChange={(e) => setReplyContent(e.target.value)}
                            rows={2}
                            className="flex-1 min-w-0"
                            autoFocus
                          />
                          <div className="flex gap-1 shrink-0">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setReplyingToId(null);
                                setReplyContent("");
                              }}
                            >
                              Cancel
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleReply(comment._id)}
                              disabled={!replyContent.trim() || sendingReply}
                            >
                              <Send className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      )}
                      {replies.map((reply) => {
                        const replyAuthorName = reply.user?.name ?? "Unknown";
                        const replyIsAuthority = reply.user?.role === "authority" || reply.user?.role === "admin";
                        const isReplyingToReply = replyingToId === reply._id;
                        return (
                          <div key={reply._id} className="ml-10 space-y-2">
                            <div
                              className={`p-3 rounded-lg border-l-2 border-muted ${replyIsAuthority ? "bg-primary/5 border-l-primary/50" : "bg-muted/50"
                                }`}
                            >
                              <div className="flex items-start gap-2">
                                <Avatar className="w-6 h-6 shrink-0">
                                  <AvatarFallback className={replyIsAuthority ? "bg-primary text-primary-foreground text-xs" : "text-xs"}>
                                    {replyAuthorName.charAt(0)}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                                    <span className="font-medium text-xs text-foreground">
                                      {replyAuthorName}
                                    </span>
                                    {replyIsAuthority && (
                                      <Badge variant="secondary" className="text-xs">Official</Badge>
                                    )}
                                    <span className="text-xs text-muted-foreground">{reply.createdAt}</span>
                                  </div>
                                  <p className="text-sm text-muted-foreground">{reply.content}</p>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="mt-1 h-7 px-2 text-muted-foreground hover:text-foreground text-xs"
                                    onClick={() => {
                                      setReplyingToId(reply._id);
                                      setReplyContent("");
                                    }}
                                  >
                                    <Reply className="w-3 h-3 mr-1" />
                                    Reply
                                  </Button>
                                </div>
                              </div>
                            </div>
                            {isReplyingToReply && (
                              <div className="ml-6 flex gap-2 items-end">
                                <Textarea
                                  placeholder={`Reply to ${replyAuthorName}...`}
                                  value={replyContent}
                                  onChange={(e) => setReplyContent(e.target.value)}
                                  rows={2}
                                  className="flex-1 min-w-0"
                                  autoFocus
                                />
                                <div className="flex gap-1 shrink-0">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      setReplyingToId(null);
                                      setReplyContent("");
                                    }}
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    size="sm"
                                    onClick={() => handleReply(reply._id)}
                                    disabled={!replyContent.trim() || sendingReply}
                                  >
                                    <Send className="w-3.5 h-3.5" />
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {/* Add Comment */}
              <div className="flex gap-3">
                <Textarea
                  placeholder="Add your comment..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  rows={2}
                  className="flex-1"
                />
                <Button onClick={handleComment} disabled={!newComment.trim()}>
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Actions */}
            <div className="bg-card rounded-xl border border-border p-6 space-y-4">
              <Button
                variant={hasUpvoted ? "default" : "outline"}
                className="w-full"
                onClick={handleUpvote}
              >
                <ThumbsUp className={`w-4 h-4 ${hasUpvoted ? "fill-current" : ""}`} />
                Support This Issue ({upvotes})
              </Button>
              <Button variant="outline" className="w-full" onClick={handleShare}>
                <Share2 className="w-4 h-4" />
                Share
              </Button>
              <Button
                variant="ghost"
                className="w-full text-muted-foreground"
                onClick={() =>
                  toast({
                    title: "Report submitted",
                    description: "Thank you. Your report has been recorded for review.",
                  })
                }
              >
                <Flag className="w-4 h-4" />
                Report as Inappropriate
              </Button>
            </div>

            {/* Department: Send Update to Citizen - simple message and/or expected date (no internal details) */}
            {role === "authority" && (user?.department || (user as any)?.department) && (issue.status === "rejected" || issue.status === "in-progress" || issue.status === "pending_approval") && (
              <div className="bg-card rounded-xl border border-emerald-200 dark:border-emerald-800 p-6 space-y-4">
                <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Send className="w-4 h-4 text-emerald-600" />
                  Send Update to Citizen
                </h3>
                <p className="text-sm text-muted-foreground">
                  Send a simple, clear update to the citizen. Internal details (e.g. rejection reasons, budget) stay between Admin and Department only.
                </p>
                <div className="space-y-3">
                  <div>
                    <Label className="text-xs">Message (e.g. &quot;This issue will take time to resolve.&quot;)</Label>
                    <Textarea
                      placeholder="e.g. This issue will take time to resolve. / We are assessing the scope."
                      value={citizenUpdateMessage}
                      onChange={(e) => setCitizenUpdateMessage(e.target.value)}
                      rows={2}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Expected resolution date</Label>
                    <Input
                      type="date"
                      value={expectedResolutionDateVal}
                      onChange={(e) => setExpectedResolutionDateVal(e.target.value)}
                      className="mt-1 w-48"
                    />
                    <p className="text-xs text-muted-foreground mt-1">e.g. The issue is expected to be resolved by this date.</p>
                  </div>
                  <Button onClick={handleSendCitizenUpdate} disabled={citizenUpdateLoading || (!citizenUpdateMessage.trim() && !expectedResolutionDateVal)}>
                    {citizenUpdateLoading ? "Sending..." : "Send Update to Citizen"}
                  </Button>
                </div>
              </div>
            )}

            {/* Authority/Admin Management Panel */}
            {(role === "authority" || role === "admin") && issue.status !== "rejected" && (
              <div className="bg-card rounded-xl border border-border p-6 space-y-4">
                <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Manage Issue
                </h3>
                <div className="space-y-3">
                  {/* Department: Estimate Budget (when not yet estimated) */}
                  {role === "authority" && (user?.department || (user as any)?.department) && !issue.estimatedBudgetAmount && issue.status !== "pending_approval" && (
                    <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-3">
                      <h4 className="font-medium text-foreground flex items-center gap-2">
                        <DollarSign className="w-4 h-4" />
                        Estimate Budget
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        Analyze the issue and estimate the budget required. Typical issues: ₹1–2 lakhs. Major projects (₹3+ crores) require admin approval.
                      </p>
                      <div className="flex flex-wrap gap-3 items-end">
                        <div>
                          <label className="text-xs text-muted-foreground">Amount (₹)</label>
                          <Input
                            type="text"
                            placeholder="e.g. 150000 or 35000000"
                            value={estimateBudgetAmount}
                            onChange={(e) => setEstimateBudgetAmount(e.target.value.replace(/\D/g, "").replace(/\B(?=(\d{3})+(?!\d))/g, ","))}
                            className="mt-1 w-40"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-muted-foreground">Level</label>
                          <Select value={estimateBudgetLevel} onValueChange={(v: "low" | "medium" | "high") => setEstimateBudgetLevel(v)}>
                            <SelectTrigger className="mt-1 w-36">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="low">Low (&lt;₹1L)</SelectItem>
                              <SelectItem value="medium">Medium (₹1–2L)</SelectItem>
                              <SelectItem value="high">High (₹3+ cr)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <Button onClick={handleEstimateBudget} disabled={!estimateBudgetAmount || estimateBudgetLoading}>
                          {estimateBudgetLoading ? "Submitting..." : "Submit Estimate"}
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Department: Update Resolution Timeline (after admin approval) */}
                  {role === "authority" && (user?.department || (user as any)?.department) && (issue.approvalStatus === "approved" || issue.status === "in-progress") && issue.status !== "resolved" && (
                    <div className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20 p-4 space-y-3">
                      <h4 className="font-medium text-foreground flex items-center gap-2">
                        <CalendarClock className="w-4 h-4" />
                        Update Resolution Timeline
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        Set a user-facing message (e.g. &quot;approximately 3 months&quot;). The citizen will be notified.
                      </p>
                      {issue.adminConditions && (
                        <p className="text-xs text-amber-700 dark:text-amber-400">Admin conditions: {issue.adminConditions}</p>
                      )}
                      {issue.adminApprovalTimelineMonths != null && (
                        <p className="text-xs text-amber-700 dark:text-amber-400">Required timeline: {issue.adminApprovalTimelineMonths} month(s)</p>
                      )}
                      {issue.adminBudgetAvailableAfter && (
                        <p className="text-xs text-amber-700 dark:text-amber-400">Budget available after: {new Date(issue.adminBudgetAvailableAfter).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
                      )}
                      <div className="flex flex-wrap gap-3 items-end">
                        <div>
                          <label className="text-xs text-muted-foreground">User-facing message</label>
                          <Input
                            placeholder="e.g. approximately 3 months"
                            value={resolutionTimelineMessage}
                            onChange={(e) => setResolutionTimelineMessage(e.target.value)}
                            className="mt-1 w-64"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-muted-foreground">Expected resolution date</label>
                          <Input
                            type="date"
                            value={expectedResolutionDateVal || (issue.expectedResolutionDate ? new Date(issue.expectedResolutionDate).toISOString().slice(0, 10) : "")}
                            onChange={(e) => setExpectedResolutionDateVal(e.target.value)}
                            className="mt-1 w-40"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-muted-foreground">Est. days</label>
                          <Input
                            type="number"
                            min={1}
                            placeholder="e.g. 90"
                            value={estimatedDays}
                            onChange={(e) => setEstimatedDays(e.target.value)}
                            className="mt-1 w-24"
                          />
                        </div>
                        <Button onClick={handleSetResolutionTimeline} disabled={timelineLoading || (!resolutionTimelineMessage.trim() && !estimatedDays.trim() && !expectedResolutionDateVal)}>
                          {timelineLoading ? "Updating..." : "Update & Notify Citizen"}
                        </Button>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Status</label>
                    <Select
                      value={issue.status}
                      onValueChange={handleStatusChange}
                      disabled={statusUpdating}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="verified">Verified</SelectItem>
                        <SelectItem value="pending_approval" disabled>Pending Approval (awaiting admin)</SelectItem>
                        <SelectItem value="in-progress" disabled={issue.budget === "high" && issue.approvalStatus !== "approved"}>
                          In Progress {issue.budget === "high" && issue.approvalStatus !== "approved" ? "(needs approval)" : ""}
                        </SelectItem>
                        <SelectItem value="resolved">Resolved</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Est. Resolution (days)</label>
                    <Input
                      type="number"
                      min={1}
                      placeholder="e.g. 7"
                      value={estimatedDays}
                      onChange={(e) => setEstimatedDays(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Action Taken Notes</label>
                    <Textarea
                      placeholder="Describe action taken..."
                      value={actionNotes}
                      onChange={(e) => setActionNotes(e.target.value)}
                      rows={2}
                      className="mt-1"
                    />
                  </div>
                  {/* Budget: department users use estimate; admin/supervisor use dropdown */}
                  {!(role === "authority" && (user?.department || (user as any)?.department)) && (
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Budget</label>
                      <Select
                        value={issue.budget || "medium"}
                        onValueChange={handleBudgetChange}
                        disabled={budgetUpdating}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  {issue.estimatedBudgetAmount != null && (
                    <p className="text-xs text-muted-foreground">Est. budget: ₹{issue.estimatedBudgetAmount.toLocaleString("en-IN")}</p>
                  )}
                  {issue.budget === "high" && issue.approvalStatus !== "approved" && issue.approvalStatus !== "pending" && (
                    <Button
                      className="w-full"
                      variant="outline"
                      onClick={handleRequestApproval}
                      disabled={approvalRequesting}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Request Admin Approval
                    </Button>
                  )}
                  {issue.approvalStatus === "pending" && (
                    <p className="text-xs text-amber-600">Awaiting admin approval. You cannot proceed until approved.</p>
                  )}
                </div>
              </div>
            )}

            {/* Admin Controls - Reassign, Red Alert, etc. */}
            {(role?.toLowerCase() === "admin" || user?.role?.toLowerCase() === "admin") && issue.status !== "rejected" && (
              <div className="bg-card rounded-xl border border-amber-200 dark:border-amber-800 p-6 space-y-4">
                <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-600" />
                  Admin Controls
                </h3>
                {/* Approve/Reject for pending_approval issues */}
                {issue.status === "pending_approval" && issue.approvalStatus === "pending" && (
                  <div className="rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50/50 dark:bg-amber-950/30 p-4 space-y-3 mb-4">
                    <p className="text-sm font-medium text-foreground">High-budget approval required</p>
                    <p className="text-xs text-muted-foreground">Approve to allow department to proceed, or reject to close.</p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => setApproveDialogOpen(true)}
                        disabled={approvalActionLoading}
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Approve
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setRejectDialogOpen(true)}
                        disabled={approvalActionLoading}
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Reject
                      </Button>
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {!issue.isHighPriority && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        if (!id) return;
                        setAdminActionLoading(true);
                        try {
                          const updated = await issuesApi.markHighPriority(id);
                          setIssue(updated);
                          toast({ title: "Marked High Priority", description: "Department notified" });
                        } catch (e: any) {
                          toast({ title: "Error", description: e.message, variant: "destructive" });
                        } finally {
                          setAdminActionLoading(false);
                        }
                      }}
                      disabled={adminActionLoading}
                    >
                      <Zap className="w-4 h-4 mr-1" />
                      Mark High Priority
                    </Button>
                  )}
                  {!issue.redAlertAt && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={async () => {
                        if (!id || !confirm("Send Red Alert? This will escalate to department head.")) return;
                        setAdminActionLoading(true);
                        try {
                          const updated = await issuesApi.sendRedAlert(id);
                          setIssue(updated);
                          toast({ title: "Red Alert Sent", description: "Department and user notified" });
                        } catch (e: any) {
                          toast({ title: "Error", description: e.message, variant: "destructive" });
                        } finally {
                          setAdminActionLoading(false);
                        }
                      }}
                      disabled={adminActionLoading}
                    >
                      <AlertOctagon className="w-4 h-4 mr-1" />
                      Red Alert
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      if (!id || !reassignDept) {
                        toast({ title: "Select department", variant: "destructive" });
                        return;
                      }
                      setAdminActionLoading(true);
                      try {
                        const updated = await issuesApi.reassign(id, { department: reassignDept });
                        setIssue(updated);
                        setReassignDept("");
                        toast({ title: "Reassigned", description: "Issue reassigned to new department" });
                      } catch (e: any) {
                        toast({ title: "Error", description: e.message, variant: "destructive" });
                      } finally {
                        setAdminActionLoading(false);
                      }
                    }}
                    disabled={adminActionLoading || !reassignDept}
                  >
                    <RefreshCw className="w-4 h-4 mr-1" />
                    Reassign
                  </Button>
                  <Select value={reassignDept} onValueChange={setReassignDept}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Dept" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((d) => (
                        <SelectItem key={d._id} value={d._id}>{d.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-wrap gap-2 items-end">
                  <div>
                    <label className="text-xs text-muted-foreground">Strict Deadline</label>
                    <Input
                      type="date"
                      value={strictDeadlineVal}
                      onChange={(e) => setStrictDeadlineVal(e.target.value)}
                      className="mt-1 w-40"
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      if (!id) return;
                      setAdminActionLoading(true);
                      try {
                        const updated = await issuesApi.setStrictDeadline(id, strictDeadlineVal);
                        setIssue(updated);
                        setStrictDeadlineVal("");
                        toast({ title: "Deadline Set", description: "Strict deadline updated" });
                      } catch (e: any) {
                        toast({ title: "Error", description: e.message, variant: "destructive" });
                      } finally {
                        setAdminActionLoading(false);
                      }
                    }}
                    disabled={adminActionLoading || !strictDeadlineVal}
                  >
                    <CalendarClock className="w-4 h-4 mr-1" />
                    Set Deadline
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Disciplinary warning note..."
                    value={disciplinaryNote}
                    onChange={(e) => setDisciplinaryNote(e.target.value)}
                    className="flex-1"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      if (!id) return;
                      setAdminActionLoading(true);
                      try {
                        const updated = await issuesApi.addDisciplinaryWarning(id, disciplinaryNote);
                        setIssue(updated);
                        setDisciplinaryNote("");
                        toast({ title: "Warning Recorded", description: "Disciplinary warning added" });
                      } catch (e: any) {
                        toast({ title: "Error", description: e.message, variant: "destructive" });
                      } finally {
                        setAdminActionLoading(false);
                      }
                    }}
                    disabled={adminActionLoading}
                  >
                    <FileWarning className="w-4 h-4 mr-1" />
                    Add Warning
                  </Button>
                </div>
                {issue.disciplinaryWarnings && issue.disciplinaryWarnings.length > 0 && (
                  <div className="pt-2 border-t">
                    <p className="text-xs font-medium text-muted-foreground mb-1">Disciplinary Warnings</p>
                    {issue.disciplinaryWarnings.map((w, i) => (
                      <p key={i} className="text-sm text-amber-700 dark:text-amber-400">{w.note} — {new Date(w.warnedAt).toLocaleDateString()}</p>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Assignment Info */}
            <div className="bg-card rounded-xl border border-border p-6">
              <h3 className="font-semibold text-foreground mb-4">Assigned To</h3>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                  <User className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-sm text-foreground">{issue.assignedTo?.name || "Unassigned"}</p>
                  <p className="text-xs text-muted-foreground">Municipal Authority</p>
                </div>
              </div>
            </div>

            {/* Timeline */}
            <div className="bg-card rounded-xl border border-border p-6">
              {/* Timeline - Hidden for now since backend doesn't provide timeline */}
              {false && (
                <div key={index} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                      <Clock className="w-4 h-4 text-primary" />
                    </div>
                    {index < issue.timeline.length - 1 && (
                      <div className="w-0.5 flex-1 bg-border mt-2" />
                    )}
                  </div>
                  <div className="pb-4">
                    <p className="font-medium text-sm text-foreground">{event.status}</p>
                    <p className="text-xs text-muted-foreground">{event.date}</p>
                    <p className="text-sm text-muted-foreground mt-1">{event.description}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Approve Dialog (admin, pending_approval) */}
      <Dialog open={approveDialogOpen} onOpenChange={(o) => { setApproveDialogOpen(o); if (!o) { setApproveConditions(""); setApproveTimelineMonths(""); setApproveBudgetAvailableAfter(""); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Issue</DialogTitle>
            <DialogDescription>
              Approve to proceed, or add conditions (e.g. budget tight—allocated after a date, timeline). These are internal only—citizens receive a simple approval message.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="approve-conditions">Conditions (internal)</Label>
              <Textarea
                id="approve-conditions"
                placeholder="e.g., Budget currently tight; will be allocated after next fiscal..."
                value={approveConditions}
                onChange={(e) => setApproveConditions(e.target.value)}
                rows={3}
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="approve-timeline">Required timeline (months)</Label>
              <Input
                id="approve-timeline"
                type="number"
                min={1}
                placeholder="e.g., 6"
                value={approveTimelineMonths}
                onChange={(e) => setApproveTimelineMonths(e.target.value)}
                className="mt-2 w-32"
              />
            </div>
            <div>
              <Label htmlFor="approve-budget-date">Budget available after (date)</Label>
              <Input
                id="approve-budget-date"
                type="date"
                value={approveBudgetAvailableAfter}
                onChange={(e) => setApproveBudgetAvailableAfter(e.target.value)}
                className="mt-2 w-48"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setApproveDialogOpen(false)}>Cancel</Button>
              <Button className="bg-green-600 hover:bg-green-700" onClick={handleApprove} disabled={approvalActionLoading}>Approve</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog (admin, pending_approval) */}
      <Dialog open={rejectDialogOpen} onOpenChange={(o) => { setRejectDialogOpen(o); if (!o) setRejectionReason(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Issue</DialogTitle>
            <DialogDescription>
              Provide a reason for rejecting this high-budget issue (internal). The citizen will receive a professional message without internal details.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="rejection-reason">Rejection Reason (internal)</Label>
              <Textarea
                id="rejection-reason"
                placeholder="e.g., Budget constraints, duplicate issue, out of scope..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={4}
                className="mt-2"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
              <Button variant="destructive" onClick={handleReject} disabled={!rejectionReason.trim() || approvalActionLoading}>Reject Issue</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
