import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { issuesApi, commentsApi } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { MapPin, Calendar, User, MessageSquare, Send, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";

const statusConfig = {
    pending: { label: "Reported", color: "bg-yellow-100 text-yellow-800 border-yellow-200" },
    assigned: { label: "Reported", color: "bg-yellow-100 text-yellow-800 border-yellow-200" },
    verified: { label: "Verified", color: "bg-blue-100 text-blue-800 border-blue-200" },
    pending_approval: { label: "Pending Approval", color: "bg-amber-100 text-amber-800 border-amber-200" },
    "in-progress": { label: "In Progress", color: "bg-purple-100 text-purple-800 border-purple-200" },
    resolved: { label: "Completed", color: "bg-green-100 text-green-800 border-green-200" },
    rejected: { label: "Rejected", color: "bg-red-100 text-red-800 border-red-200" },
    escalated: { label: "Escalated (Red Alert)", color: "bg-red-200 text-red-900 border-red-400 font-semibold" },
};

export default function AuthorityIssueTracking() {
    const [issues, setIssues] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedIssue, setSelectedIssue] = useState<any | null>(null);
    const [newComment, setNewComment] = useState("");
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [sendingComment, setSendingComment] = useState(false);

    useEffect(() => {
        fetchIssues();
    }, []);

    const fetchIssues = async () => {
        try {
            const data = await issuesApi.getAll({ limit: 500 });
            const list = Array.isArray(data) ? data : (data?.issues ?? []);
            setIssues(list);
            setLoading(false);
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to load issues",
                variant: "destructive",
            });
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (issueId: string, newStatus: string) => {
        setUpdatingStatus(true);
        try {
            await issuesApi.updateStatus(issueId, newStatus);

            toast({
                title: "Status Updated",
                description: `Issue status changed to ${statusConfig[newStatus as keyof typeof statusConfig]?.label}. Notification sent to citizen.`,
            });

            fetchIssues();
            if (selectedIssue?._id === issueId) {
                const updatedIssue = await issuesApi.getById(issueId);
                setSelectedIssue(updatedIssue);
            }
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to update status",
                variant: "destructive",
            });
        } finally {
            setUpdatingStatus(false);
        }
    };

    const handleCommentSubmit = async (issueId: string) => {
        if (!newComment.trim()) return;

        setSendingComment(true);
        try {
            await commentsApi.create(issueId, newComment);

            toast({
                title: "Response Sent",
                description: "Your response has been sent to the citizen.",
            });

            setNewComment("");
            const updatedIssue = await issuesApi.getById(issueId);
            setSelectedIssue(updatedIssue);
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to send response",
                variant: "destructive",
            });
        } finally {
            setSendingComment(false);
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    const redAlertIssues = issues.filter((i) => (i.redAlertAt || i.isHighPriority) && i.status !== "resolved");
    const hasRedAlert = redAlertIssues.length > 0;

    return (
        <div className={`min-h-screen ${hasRedAlert ? "bg-red-50/20" : "bg-background"}`}>
            <Header />
            {hasRedAlert && (
                <div className="bg-red-600 text-white border-b-4 border-red-800 shadow-lg">
                    <div className="container mx-auto px-4 py-4">
                        <div className="flex items-center gap-3">
                            <span className="text-2xl font-bold animate-pulse">⚠</span>
                            <div>
                                <p className="font-bold text-lg">Red Alert / High Priority – Immediate action required</p>
                                <p className="text-sm text-red-100">
                                    {redAlertIssues.length} issue(s) require urgent attention.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            <main className="container mx-auto px-4 py-8 max-w-7xl">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-foreground mb-2">Issue Tracking & Status</h1>
                    <p className="text-muted-foreground">
                        Update issue statuses, respond to comments, and communicate with citizens
                    </p>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Issues List */}
                        <div className="space-y-4">
                            <h2 className="text-xl font-semibold mb-4">All Issues</h2>
                            {issues.length === 0 ? (
                                <Card>
                                    <CardContent className="py-12 text-center">
                                        <p className="text-muted-foreground">No issues found</p>
                                    </CardContent>
                                </Card>
                            ) : (
                                issues.map((issue) => (
                                    <Card
                                        key={issue._id}
                                        className={`cursor-pointer transition-all hover:shadow-md ${selectedIssue?._id === issue._id ? "border-primary ring-2 ring-primary/20" : ""
                                            }`}
                                        onClick={() => setSelectedIssue(issue)}
                                    >
                                        <CardContent className="p-4">
                                            <div className="flex items-start justify-between mb-2">
                                                <div className="flex-1">
                                                    <h3 className="font-semibold text-foreground mb-1">{issue.title}</h3>
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <Badge className={`${statusConfig[issue.status as keyof typeof statusConfig]?.color} border`}>
                                                            {statusConfig[issue.status as keyof typeof statusConfig]?.label || issue.status}
                                                        </Badge>
                                                        <Badge variant="outline">{issue.category}</Badge>
                                                        <span className="text-sm text-muted-foreground font-mono">
                                                            {issue.friendlyId || issue._id.slice(-6)}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-4 text-sm text-muted-foreground mt-2">
                                                <span className="flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" />
                                                    {formatDate(issue.createdAt)}
                                                </span>
                                                {issue.comments && (
                                                    <span className="flex items-center gap-1">
                                                        <MessageSquare className="w-3 h-3" />
                                                        {issue.comments.length} comments
                                                    </span>
                                                )}
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))
                            )}
                        </div>

                        {/* Issue Details & Actions */}
                        <div className="lg:sticky lg:top-20 h-fit">
                            {selectedIssue ? (
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center justify-between">
                                            <span>Issue Details</span>
                                            <Link to={`/authority/issues/${selectedIssue._id}`}>
                                                <Button variant="outline" size="sm">View Full Details</Button>
                                            </Link>
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-6">
                                        {/* Issue Info */}
                                        <div>
                                            <h3 className="font-semibold text-lg mb-2">{selectedIssue.title}</h3>
                                            <p className="text-sm text-muted-foreground mb-3">{selectedIssue.description}</p>
                                            <div className="flex flex-wrap gap-2 text-sm">
                                                <span className="flex items-center gap-1">
                                                    <MapPin className="w-4 h-4" />
                                                    {typeof selectedIssue.location === 'object'
                                                        ? selectedIssue.location?.address
                                                        : selectedIssue.location || 'No location'}
                                                </span>
                                                {selectedIssue.reportedBy && (
                                                    <span className="flex items-center gap-1">
                                                        <User className="w-4 h-4" />
                                                        {selectedIssue.reportedBy.name || 'Anonymous'}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Status Update */}
                                        <div className="space-y-3 border-t pt-4">
                                            <h4 className="font-medium flex items-center gap-2">
                                                <CheckCircle2 className="w-5 h-5" />
                                                Update Status
                                            </h4>
                                            <Select
                                                value={selectedIssue.status}
                                                onValueChange={(value) => handleStatusUpdate(selectedIssue._id, value)}
                                                disabled={updatingStatus}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="pending">Pending</SelectItem>
                                                    <SelectItem value="verified">Verified</SelectItem>
                                                    <SelectItem value="in-progress">In Progress</SelectItem>
                                                    <SelectItem value="resolved">Resolved</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <p className="text-xs text-muted-foreground">
                                                💡 Citizen will be notified when status is updated
                                            </p>
                                        </div>

                                        {/* Comments Section */}
                                        <div className="space-y-3 border-t pt-4">
                                            <h4 className="font-medium flex items-center gap-2">
                                                <MessageSquare className="w-5 h-5" />
                                                Comments & Responses
                                            </h4>

                                            {/* Existing Comments */}
                                            {selectedIssue.comments && selectedIssue.comments.length > 0 && (
                                                <div className="space-y-3 max-h-60 overflow-y-auto">
                                                    {selectedIssue.comments.map((comment: any, index: number) => (
                                                        <div key={index} className="bg-muted/50 rounded-lg p-3">
                                                            <div className="flex items-center gap-2 mb-1">
                                                                <User className="w-3 h-3" />
                                                                <span className="text-sm font-medium">
                                                                    {comment.user?.name || 'User'}
                                                                </span>
                                                                <span className="text-xs text-muted-foreground">
                                                                    {formatDate(comment.createdAt)}
                                                                </span>
                                                            </div>
                                                            <p className="text-sm">{comment.comment}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            {/* Add Response */}
                                            <div className="space-y-2">
                                                <Textarea
                                                    placeholder="Type your response to the citizen..."
                                                    value={newComment}
                                                    onChange={(e) => setNewComment(e.target.value)}
                                                    rows={3}
                                                />
                                                <Button
                                                    onClick={() => handleCommentSubmit(selectedIssue._id)}
                                                    disabled={!newComment.trim() || sendingComment}
                                                    className="w-full"
                                                >
                                                    <Send className="w-4 h-4 mr-2" />
                                                    {sendingComment ? "Sending..." : "Send Response"}
                                                </Button>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ) : (
                                <Card>
                                    <CardContent className="py-20 text-center">
                                        <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                                        <p className="text-muted-foreground">Select an issue to view details and take action</p>
                                    </CardContent>
                                </Card>
                            )}
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
