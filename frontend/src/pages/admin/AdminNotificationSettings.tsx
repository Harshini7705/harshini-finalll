import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import { Bell, Mail, MessageSquare, AlertTriangle } from "lucide-react";

const NOTIFICATION_KEYS = {
  approvalRequests: "civic_notify_approval",
  issueUpdates: "civic_notify_issue_updates",
  comments: "civic_notify_comments",
  escalations: "civic_notify_escalations",
} as const;

export default function AdminNotificationSettings() {
  const [approvalRequests, setApprovalRequests] = useState(true);
  const [issueUpdates, setIssueUpdates] = useState(true);
  const [comments, setComments] = useState(true);
  const [escalations, setEscalations] = useState(true);

  useEffect(() => {
    setApprovalRequests(localStorage.getItem(NOTIFICATION_KEYS.approvalRequests) !== "false");
    setIssueUpdates(localStorage.getItem(NOTIFICATION_KEYS.issueUpdates) !== "false");
    setComments(localStorage.getItem(NOTIFICATION_KEYS.comments) !== "false");
    setEscalations(localStorage.getItem(NOTIFICATION_KEYS.escalations) !== "false");
  }, []);

  const handleToggle = (key: keyof typeof NOTIFICATION_KEYS, value: boolean, setter: (v: boolean) => void) => {
    localStorage.setItem(NOTIFICATION_KEYS[key], String(value));
    setter(value);
    toast({ title: "Saved", description: "Notification preference updated" });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-2xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Notification Settings</h1>
          <p className="text-muted-foreground">
            Configure which notifications you receive. These settings are stored locally.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Notification Preferences
            </CardTitle>
            <CardDescription>
              Choose which types of notifications to receive in the app
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <div>
                  <Label htmlFor="approval">Approval Requests</Label>
                  <p className="text-sm text-muted-foreground">High-budget issues awaiting your approval</p>
                </div>
              </div>
              <Switch
                id="approval"
                checked={approvalRequests}
                onCheckedChange={(v) => handleToggle("approvalRequests", v, setApprovalRequests)}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-blue-600" />
                <div>
                  <Label htmlFor="updates">Issue Updates</Label>
                  <p className="text-sm text-muted-foreground">Status changes and assignments</p>
                </div>
              </div>
              <Switch
                id="updates"
                checked={issueUpdates}
                onCheckedChange={(v) => handleToggle("issueUpdates", v, setIssueUpdates)}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <MessageSquare className="w-5 h-5 text-green-600" />
                <div>
                  <Label htmlFor="comments">Comments</Label>
                  <p className="text-sm text-muted-foreground">New comments on issues you follow</p>
                </div>
              </div>
              <Switch
                id="comments"
                checked={comments}
                onCheckedChange={(v) => handleToggle("comments", v, setComments)}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                <div>
                  <Label htmlFor="escalations">SLA Escalations</Label>
                  <p className="text-sm text-muted-foreground">Issues escalated due to SLA breach</p>
                </div>
              </div>
              <Switch
                id="escalations"
                checked={escalations}
                onCheckedChange={(v) => handleToggle("escalations", v, setEscalations)}
              />
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
