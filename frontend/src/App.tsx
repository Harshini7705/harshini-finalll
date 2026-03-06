import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth, type UserRole } from "@/hooks/use-auth";
import { I18nProvider } from "@/hooks/use-i18n";
import Index from "./pages/Index";
import Platform from "./pages/Platform";
import Features from "./pages/Features";
import LiveDashboard from "./pages/LiveDashboard";
import UseCases from "./pages/UseCases";
import Workflow from "./pages/Workflow";
import Trust from "./pages/Trust";
import Contact from "./pages/Contact";
import Issues from "./pages/Issues";
import IssueDetail from "./pages/IssueDetail";
import ReportIssue from "./pages/ReportIssue";
import TrackIssue from "./pages/TrackIssue";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import NotFound from "./pages/NotFound";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import About from "./pages/About";
import Faq from "./pages/Faq";
import GettingStarted from "./pages/GettingStarted";
import AuthorityDashboard from "./pages/authority/AuthorityDashboard";
import AuthorityMap from "./pages/authority/AuthorityMap";
import AuthorityIssueManagement from "./pages/authority/AuthorityIssueManagement";
import AuthorityIssueTracking from "./pages/authority/AuthorityIssueTracking";
import AuthorityDepartmentIssues from "./pages/authority/AuthorityDepartmentIssues";
import AuthorityComments from "./pages/authority/AuthorityComments";
import AuthorityNotifications from "./pages/authority/AuthorityNotifications";
import AuthorityReports from "./pages/authority/AuthorityReports";
import AuthorityProfile from "./pages/authority/AuthorityProfile";
import AdminUserManagement from "./pages/admin/AdminUserManagement";
import AdminAuthorityManagement from "./pages/admin/AdminAuthorityManagement";
import AdminRoleManagement from "./pages/admin/AdminRoleManagement";
import AdminIssueOversight from "./pages/admin/AdminIssueOversight";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import AdminReports from "./pages/admin/AdminReports";
import AdminNotificationSettings from "./pages/admin/AdminNotificationSettings";
import AdminCategoryPrioritySettings from "./pages/admin/AdminCategoryPrioritySettings";
import AdminSystemConfiguration from "./pages/admin/AdminSystemConfiguration";
import AdminAuditLogs from "./pages/admin/AdminAuditLogs";
import AdminProfile from "./pages/admin/AdminProfile";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminSystemMonitoring from "./pages/admin/AdminSystemMonitoring";
import AnalyticsDashboard from "./pages/admin/analytics/AnalyticsDashboard";
import IssueStatistics from "./pages/admin/analytics/IssueStatistics";
import ResolutionTimeAnalysis from "./pages/admin/analytics/ResolutionTimeAnalysis";
import Heatmaps from "./pages/admin/analytics/Heatmaps";
import MonthlyYearlyReports from "./pages/admin/analytics/MonthlyYearlyReports";

const queryClient = new QueryClient();

const RequireRole = ({ children, allowedRoles }: { children: JSX.Element; allowedRoles: UserRole[] }) => {
  const { isAuthenticated, role, loading } = useAuth();
  const location = useLocation();

  // Wait for auth check to finish (e.g. after refresh) before redirecting
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || !role) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <I18nProvider>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/platform" element={<Platform />} />
              <Route path="/features" element={<Features />} />
              <Route path="/live" element={<LiveDashboard />} />
              <Route path="/usecases" element={<UseCases />} />
              <Route path="/workflow" element={<Workflow />} />
              <Route path="/trust" element={<Trust />} />
              <Route path="/contact" element={<Contact />} />
              <Route
                path="/issues"
                element={
                  <RequireRole allowedRoles={["citizen", "authority", "admin"]}>
                    <Issues />
                  </RequireRole>
                }
              />
              {/* Authority/Admin issue management aliases */}
              <Route
                path="/authority/issues"
                element={
                  <RequireRole allowedRoles={["authority", "admin"]}>
                    <Issues />
                  </RequireRole>
                }
              />
              <Route
                path="/authority/issue-management"
                element={
                  <RequireRole allowedRoles={["authority", "admin"]}>
                    <AuthorityIssueManagement />
                  </RequireRole>
                }
              />
              <Route
                path="/authority/issue-tracking"
                element={
                  <RequireRole allowedRoles={["authority", "admin"]}>
                    <AuthorityIssueTracking />
                  </RequireRole>
                }
              />
              <Route
                path="/authority/issues/:id"
                element={
                  <RequireRole allowedRoles={["authority", "admin"]}>
                    <IssueDetail />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/issues"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <AdminIssueOversight />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/issues/:id"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <IssueDetail />
                  </RequireRole>
                }
              />
              <Route
                path="/issues/:id"
                element={
                  <RequireRole allowedRoles={["citizen", "authority", "admin"]}>
                    <IssueDetail />
                  </RequireRole>
                }
              />
              <Route
                path="/report"
                element={
                  <RequireRole allowedRoles={["citizen", "authority", "admin"]}>
                    <ReportIssue />
                  </RequireRole>
                }
              />
              <Route
                path="/track"
                element={
                  <RequireRole allowedRoles={["citizen", "authority", "admin"]}>
                    <TrackIssue />
                  </RequireRole>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <RequireRole allowedRoles={["authority", "admin"]}>
                    <AuthorityDashboard />
                  </RequireRole>
                }
              />
              {/* Department-specific dashboard: /department/electricity/dashboard etc. */}
              <Route
                path="/department/:slug/dashboard"
                element={
                  <RequireRole allowedRoles={["authority", "admin"]}>
                    <AuthorityDashboard />
                  </RequireRole>
                }
              />
              {/* Explicit dashboard paths for each role */}
              <Route
                path="/authority/dashboard"
                element={
                  <RequireRole allowedRoles={["authority", "admin"]}>
                    <AuthorityDashboard />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/dashboard"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <AdminDashboard />
                  </RequireRole>
                }
              />

              {/* Authority-only pages (admin has full access too) */}
              <Route
                path="/authority/map"
                element={
                  <RequireRole allowedRoles={["authority", "admin"]}>
                    <AuthorityMap />
                  </RequireRole>
                }
              />
              <Route
                path="/authority/departments/issues"
                element={
                  <RequireRole allowedRoles={["authority", "admin"]}>
                    <AuthorityDepartmentIssues />
                  </RequireRole>
                }
              />
              <Route
                path="/authority/comments"
                element={
                  <RequireRole allowedRoles={["authority", "admin"]}>
                    <AuthorityComments />
                  </RequireRole>
                }
              />
              <Route
                path="/authority/notifications"
                element={
                  <RequireRole allowedRoles={["authority", "admin"]}>
                    <AuthorityNotifications />
                  </RequireRole>
                }
              />
              <Route
                path="/authority/reports"
                element={
                  <RequireRole allowedRoles={["authority", "admin"]}>
                    <AuthorityReports />
                  </RequireRole>
                }
              />
              <Route
                path="/authority/profile"
                element={
                  <RequireRole allowedRoles={["authority", "admin"]}>
                    <AuthorityProfile />
                  </RequireRole>
                }
              />

              {/* Admin-only pages */}
              <Route
                path="/admin/users"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <AdminUserManagement />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/authorities"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <AdminAuthorityManagement />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/monitoring"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <AdminSystemMonitoring />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/analytics/dashboard"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <AnalyticsDashboard />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/analytics/issue-statistics"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <IssueStatistics />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/analytics/resolution-time"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <ResolutionTimeAnalysis />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/analytics/heatmaps"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <Heatmaps />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/analytics/reports"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <MonthlyYearlyReports />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/roles"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <AdminRoleManagement />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/analytics"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <AdminAnalytics />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/reports"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <AdminReports />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/notifications"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <AdminNotificationSettings />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/settings/categories"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <AdminCategoryPrioritySettings />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/settings/system"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <AdminSystemConfiguration />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/audit-logs"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <AdminAuditLogs />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/profile"
                element={
                  <RequireRole allowedRoles={["admin"]}>
                    <AdminProfile />
                  </RequireRole>
                }
              />
              <Route path="/login" element={<Login />} />
              <Route path="/department-login" element={<Login />} />
              <Route path="/department/:slug/login" element={<Login />} />
              <Route path="/authority-login" element={<Login />} />
              <Route path="/admin-login" element={<Login />} />
              <Route path="/admin-register" element={<Login />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/about" element={<About />} />
              <Route path="/faq" element={<Faq />} />
              <Route path="/getting-started" element={<GettingStarted />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </I18nProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
