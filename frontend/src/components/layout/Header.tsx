import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Menu, X, MapPin, Bell, User, CheckCheck } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/hooks/use-i18n";
import { LANGUAGES } from "@/lib/languages";
import { notificationsApi } from "@/lib/api";
import { toast } from "@/hooks/use-toast";

const NOTIFICATION_POLL_INTERVAL_MS = 10_000; // 10 seconds

type NotificationItem = {
  _id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  issue: string | { _id: string };
  createdAt: string;
};

function getIssueId(n: NotificationItem): string {
  return typeof n.issue === "object" && n.issue?._id ? n.issue._id : String(n.issue);
}

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, role, user, logout } = useAuth();
  const { language, setLanguage, t } = useI18n();

  const fetchNotifications = useCallback(async (silent = false) => {
    if (role !== "citizen") return;
    if (!silent) setNotificationsLoading(true);
    try {
      const list = await notificationsApi.getAll();
      const next = Array.isArray(list) ? list : [];
      setNotifications((prev) => {
        const prevUnread = prev.filter((n) => !n.isRead).length;
        const nextUnread = next.filter((n) => !n.isRead).length;
        if (silent && nextUnread > prevUnread && nextUnread > 0) {
          const latest = next.find((n) => !n.isRead);
          toast({
            title: "New notification",
            description: latest ? latest.title : "Your issue was updated",
          });
        }
        return next;
      });
    } catch {
      if (!silent) setNotifications([]);
    } finally {
      if (!silent) setNotificationsLoading(false);
    }
  }, [role]);

  useEffect(() => {
    if (isAuthenticated && role === "citizen") fetchNotifications();
  }, [isAuthenticated, role, fetchNotifications]);

  // Poll for new notifications when tab is visible so citizen sees updates soon after authority changes status
  useEffect(() => {
    if (!isAuthenticated || role !== "citizen") return;
    const poll = () => {
      if (document.visibilityState === "visible") fetchNotifications(true);
    };
    const id = setInterval(poll, NOTIFICATION_POLL_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") fetchNotifications(true);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [isAuthenticated, role, fetchNotifications]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleNotificationClick = async (n: NotificationItem) => {
    if (!n.isRead) {
      try {
        await notificationsApi.markAsRead(n._id);
        setNotifications((prev) => prev.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)));
      } catch {
        /* ignore */
      }
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      setNotifications((prev) => prev.map((x) => ({ ...x, isRead: true })));
    } catch {
      /* ignore */
    }
  };

  // Public nav links shown when not logged in - lets visitors explore before signing up
  const publicNavLinks = [
    { href: "/", labelKey: "nav.home" },
    { href: "/about", labelKey: "nav.about" },
    { href: "/getting-started", labelKey: "nav.gettingStarted" },
    { href: "/features", labelKey: "nav.features" },
    { href: "/contact", labelKey: "nav.contact" },
    { href: "/faq", labelKey: "nav.faq" },
  ];

  const citizenNavLinks = [
    { href: "/", labelKey: "nav.home" },
    { href: "/issues", labelKey: "nav.viewIssues" },
    { href: "/report", labelKey: "nav.reportIssue" },
    { href: "/track", labelKey: "nav.trackStatus" },
  ];

  // Full authority nav (admin/supervisor - no department): assign issues, set priorities
  const authorityNavLinks = [
    { href: "/dashboard", labelKey: "nav.dashboard" },
    { href: "/authority/departments/issues", labelKey: "nav.departmentIssues" },
    { href: "/authority/issue-management", labelKey: "nav.issueManagement" },
    { href: "/authority/issue-tracking", labelKey: "nav.issueTracking" },
    { href: "/authority/reports", labelKey: "nav.reportsLimited" },
  ];

  // Department-only nav: no Issue Management (assign/set priority is admin-level)
  const departmentNavLinks = [
    { href: "/dashboard", labelKey: "nav.dashboard" },
    { href: "/authority/departments/issues", labelKey: "nav.departmentIssues" },
    { href: "/authority/issue-tracking", labelKey: "nav.issueTracking" },
    { href: "/authority/reports", labelKey: "nav.reportsLimited" },
  ];

  const adminNavLinks = [
    { href: "/admin/dashboard", labelKey: "nav.dashboard" },
    { href: "/admin/issues", labelKey: "nav.issueOversight" },
  ];

  const hasDepartment = role === "authority" && user?.department && (typeof user.department === "object" ? user.department?._id : user.department);

  const navLinks =
    role === "authority" ? (hasDepartment ? departmentNavLinks : authorityNavLinks) :
      role === "admin" ? adminNavLinks :
        isAuthenticated ? citizenNavLinks : publicNavLinks;

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-card/95 backdrop-blur-sm border-b border-border">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-9 h-9 bg-primary rounded-lg">
              <MapPin className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-lg leading-tight text-foreground">CivicPulse</span>
              <span className="text-[10px] text-muted-foreground leading-tight">
                {t("header.tagline")}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${isActive(link.href)
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
              >
                {t(link.labelKey)}
              </Link>
            ))}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-3">
            {/* Language switcher - notranslate keeps labels readable; Google Translate handles page content */}
            <select
              value={LANGUAGES.some((l) => l.code === language) ? language : "en"}
              onChange={(e) => setLanguage(e.target.value)}
              className="notranslate h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground min-w-[120px]"
              aria-label="Select language"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name}
                </option>
              ))}
            </select>
            {isAuthenticated ? (
              <>
                {/* Notification box - citizen only */}
                {role === "citizen" && (
                  <DropdownMenu onOpenChange={(open) => open && fetchNotifications()}>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="relative">
                        <Bell className="w-5 h-5 text-foreground" />
                        {unreadCount > 0 && (
                          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-medium text-destructive-foreground">
                            {unreadCount > 9 ? "9+" : unreadCount}
                          </span>
                        )}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-80">
                      <DropdownMenuLabel className="flex items-center justify-between">
                        <span>Notifications</span>
                        {unreadCount > 0 && (
                          <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={handleMarkAllRead}>
                            <CheckCheck className="w-3.5 h-3.5 mr-1" />
                            Mark all read
                          </Button>
                        )}
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {notificationsLoading ? (
                        <div className="py-6 text-center text-sm text-muted-foreground">Loading...</div>
                      ) : notifications.length === 0 ? (
                        <div className="py-6 text-center text-sm text-muted-foreground">No notifications yet</div>
                      ) : (
                        <ScrollArea className="h-[280px]">
                          {notifications.map((n) => (
                            <DropdownMenuItem
                              key={n._id}
                              className="flex flex-col items-stretch gap-0.5 py-3 cursor-pointer"
                              onSelect={() => {
                                handleNotificationClick(n);
                                navigate(`/issues/${getIssueId(n)}`);
                              }}
                            >
                              <span className={`text-sm ${n.isRead ? "text-muted-foreground" : "font-medium text-foreground"}`}>
                                {n.title}
                              </span>
                              <span className="text-xs text-muted-foreground line-clamp-2">{n.message}</span>
                              <span className="text-[10px] text-muted-foreground mt-0.5">
                                {new Date(n.createdAt).toLocaleDateString()}
                              </span>
                            </DropdownMenuItem>
                          ))}
                        </ScrollArea>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  <User className="w-4 h-4 mr-1.5" />
                  {t("nav.logout")}
                </Button>
                {role === "citizen" && (
                  <Link to="/report">
                    <Button variant="accent" size="sm">
                      {t("nav.reportIssue")}
                    </Button>
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="outline" size="sm">
                    <User className="w-4 h-4 mr-1.5" />
                    {t("nav.login")}
                  </Button>
                </Link>
                <Link to="/report">
                  <Button variant="accent" size="sm">
                    {t("nav.reportIssue")}
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2 -mr-2"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? (
              <X className="w-6 h-6 text-foreground" />
            ) : (
              <Menu className="w-6 h-6 text-foreground" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-border animate-fade-in">
            <nav className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive(link.href)
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                    }`}
                >
                  {t(link.labelKey)}
                </Link>
              ))}
            </nav>
            <div className="flex flex-col gap-2 mt-4 pt-4 border-t border-border">
              {isAuthenticated ? (
                <>
                  {role === "citizen" && (
                    <DropdownMenu onOpenChange={(open) => open && fetchNotifications()}>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="w-full justify-start relative">
                          <Bell className="w-4 h-4 mr-1.5" />
                          Notifications
                          {unreadCount > 0 && (
                            <span className="ml-2 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-destructive px-1.5 text-xs font-medium text-destructive-foreground">
                              {unreadCount > 9 ? "9+" : unreadCount}
                            </span>
                          )}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="w-[calc(100vw-2rem)] max-w-sm">
                        <DropdownMenuLabel className="flex items-center justify-between">
                          <span>Notifications</span>
                          {unreadCount > 0 && (
                            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={handleMarkAllRead}>
                              Mark all read
                            </Button>
                          )}
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {notificationsLoading ? (
                          <div className="py-6 text-center text-sm text-muted-foreground">Loading...</div>
                        ) : notifications.length === 0 ? (
                          <div className="py-6 text-center text-sm text-muted-foreground">No notifications yet</div>
                        ) : (
                          <ScrollArea className="h-[260px]">
                            {notifications.map((n) => (
                              <DropdownMenuItem
                                key={n._id}
                                className="flex flex-col items-stretch gap-0.5 py-3"
                                onSelect={() => {
                                  handleNotificationClick(n);
                                  setMobileMenuOpen(false);
                                  navigate(`/issues/${getIssueId(n)}`);
                                }}
                              >
                                <span className={`text-sm ${n.isRead ? "text-muted-foreground" : "font-medium text-foreground"}`}>
                                  {n.title}
                                </span>
                                <span className="text-xs text-muted-foreground line-clamp-2">{n.message}</span>
                                <span className="text-[10px] text-muted-foreground mt-0.5">
                                  {new Date(n.createdAt).toLocaleDateString()}
                                </span>
                              </DropdownMenuItem>
                            ))}
                          </ScrollArea>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleLogout();
                    }}
                  >
                    <User className="w-4 h-4 mr-1.5" />
                    {t("nav.logout")}
                  </Button>
                  {role === "citizen" && (
                    <Link
                      to="/report"
                      onClick={() => {
                        setMobileMenuOpen(false);
                      }}
                    >
                      <Button variant="accent" className="w-full">
                        {t("nav.reportIssue")}
                      </Button>
                    </Link>
                  )}
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => {
                      setMobileMenuOpen(false);
                    }}
                  >
                    <Button variant="outline" className="w-full">
                      <User className="w-4 h-4 mr-1.5" />
                      {t("nav.login")}
                    </Button>
                  </Link>
                  <Link
                    to="/report"
                    onClick={() => {
                      setMobileMenuOpen(false);
                    }}
                  >
                    <Button variant="accent" className="w-full">
                      Report Issue
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
