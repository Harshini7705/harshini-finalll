import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { notificationsApi } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { Bell, Check, CheckCheck, Loader2, MessageSquare, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";

type Notification = {
  _id: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
  issue?: string;
  link?: string;
};

const typeIcons: Record<string, React.ReactNode> = {
  issue_update: <AlertCircle className="w-4 h-4" />,
  comment: <MessageSquare className="w-4 h-4" />,
  assignment: <Bell className="w-4 h-4" />,
  resolution: <Check className="w-4 h-4" />,
  approval_request: <AlertCircle className="w-4 h-4" />,
  approval_granted: <Check className="w-4 h-4" />,
  approval_rejected: <AlertCircle className="w-4 h-4" />,
};

export default function AuthorityNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const data = await notificationsApi.getAll(filter === "unread" ? false : undefined);
      setNotifications(Array.isArray(data) ? data : []);
    } catch (error: any) {
      toast({
        title: "Error loading notifications",
        description: error.message || "Failed to load",
        variant: "destructive",
      });
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [filter]);

  const markAsRead = async (id: string) => {
    try {
      await notificationsApi.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch {
      toast({ title: "Failed to mark as read", variant: "destructive" });
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast({ title: "All marked as read" });
    } catch {
      toast({ title: "Failed to mark all as read", variant: "destructive" });
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Notifications</h1>
            <p className="text-muted-foreground">
              Alerts for new issues, comments, assignments, and approval requests.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant={filter === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("all")}
            >
              All
            </Button>
            <Button
              variant={filter === "unread" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("unread")}
            >
              Unread {unreadCount > 0 && `(${unreadCount})`}
            </Button>
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" onClick={markAllAsRead}>
                <CheckCheck className="w-4 h-4 mr-1" />
                Mark all read
              </Button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : notifications.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Bell className="w-12 h-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No notifications yet.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {notifications.map((n) => (
              <Card
                key={n._id}
                className={n.isRead ? "opacity-75" : "border-primary/30"}
              >
                <CardContent className="flex items-start gap-4 py-4">
                  <div
                    className={`mt-1 p-2 rounded-full ${
                      n.isRead ? "bg-muted" : "bg-primary/10 text-primary"
                    }`}
                  >
                    {typeIcons[n.type] || <Bell className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">{n.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {!n.isRead && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => markAsRead(n._id)}
                      >
                        <Check className="w-4 h-4" />
                      </Button>
                    )}
                    {(n.issue && (
                      <Link to={`/issues/${typeof n.issue === "object" ? (n.issue as any)?._id : n.issue}`}>
                        <Button variant="outline" size="sm">
                          View
                        </Button>
                      </Link>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
