import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Link, useNavigate } from "react-router-dom";
import { Search, Shield, Users, Trash2, Pencil, KeyRound, UserX, LogIn, UserPlus, Building2, LayoutDashboard, Zap } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { usersApi, departmentsApi } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { ALL_DEPARTMENTS, RECOMMENDED_DEPARTMENTS_FOR_SETUP, getDepartmentLoginPath, getDepartmentLoginPathWithEmail, getDepartmentDashboardPath, getSlugFromDepartmentName } from "@/lib/departments";

type User = {
  _id: string;
  name: string;
  email: string;
  role: "citizen" | "authority" | "admin";
  createdAt: string;
  isActive?: boolean;
  department?: {
    _id: string;
    name: string;
  };
};

export default function AdminUserManagement() {
  const { impersonate } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [includeInactive, setIncludeInactive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editDepartment, setEditDepartment] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [departments, setDepartments] = useState<{ _id: string; name: string; category?: string }[]>([]);
  const [actionLoading, setActionLoading] = useState(false);
  const [createUsersLoading, setCreateUsersLoading] = useState(false);
  const [fullSetupLoading, setFullSetupLoading] = useState(false);
  const [impersonatingId, setImpersonatingId] = useState<string | null>(null);

  // Match department name/category to our expected category (flexible matching)
  const getCategoryFromDeptName = (name: string): string | null => {
    const n = (name || "").toLowerCase();
    if (n.includes("electricity")) return "Electricity";
    if (n.includes("water")) return "Water";
    if (n.includes("roads") || n.includes("road")) return "Roads";
    if (n.includes("sanitation")) return "Sanitation";
    if (n.includes("parks") || n.includes("garden")) return "Parks";
    if (n.includes("street") || n.includes("lighting") || n.includes("light")) return "Streetlights";
    if (n.includes("drainage") || n.includes("drain")) return "Drainage";
    if (n.includes("traffic")) return "Traffic";
    if (n.includes("environment")) return "Environment";
    if (n.includes("animal")) return "Animal Control";
    if (n.includes("other")) return "Other";
    return null;
  };

  // Normalize category for comparison (handles "Streetlights" vs "Street Lights" etc.)
  const normalizeCategory = (c: string): string =>
    (c || "")
      .toLowerCase()
      .replace(/\s+/g, "")
      .replace("-", "");

  // Departments that have at least one authority user (match by department _id, use String for consistent comparison)
  const deptIdsWithUsers = new Set(
    users
      .filter((u) => u.role === "authority" && u.department?._id)
      .map((u) => String(u.department!._id))
  );
  const departmentsWithoutUsers = departments.filter((d) => !deptIdsWithUsers.has(String(d._id)));

  // Full setup: create missing departments, then create missing users
  const handleFullSetup = async () => {
    setFullSetupLoading(true);
    const existingCategories = new Set(departments.map((d) => normalizeCategory((d.category || getCategoryFromDeptName(d.name) || "").toString())));
    const missingDepts = RECOMMENDED_DEPARTMENTS_FOR_SETUP.filter((r) => !existingCategories.has(normalizeCategory(r.category)));
    let deptsCreated = 0;
    for (const dept of missingDepts) {
      try {
        await departmentsApi.create(dept);
        deptsCreated++;
      } catch (err: any) {
        if (!err?.message?.includes("duplicate") && !err?.message?.includes("already exists")) {
          toast({ title: "Error", description: `Failed to create ${dept.name}`, variant: "destructive" });
        }
      }
    }
    let freshDepts = departments;
    if (deptsCreated > 0) {
      freshDepts = await departmentsApi.getAll();
      setDepartments(freshDepts);
    }
    const freshDeptIdsWithUsers = new Set(
      users.filter((u) => u.role === "authority" && u.department?._id).map((u) => String(u.department!._id))
    );
    const withoutUsers = freshDepts.filter((d) => !freshDeptIdsWithUsers.has(String(d._id)));
    const defaultPassword = "Department123!";
    let usersCreated = 0;
    for (const dept of withoutUsers) {
      const category = getCategoryFromDeptName(dept.name) || dept.category || "other";
      const slug = category.toLowerCase().replace(/\s+/g, "-");
      const email = `${slug.replace(/-/g, "")}-staff@civic.gov`;
      try {
        await usersApi.create({
          name: dept.name,
          email,
          password: defaultPassword,
          role: "authority",
          department: dept._id,
        });
        usersCreated++;
      } catch (err: any) {
        if (!err?.message?.includes("already exists") && !err?.message?.includes("duplicate")) {
          toast({ title: "Skipped", description: `${email}: ${err?.message}`, variant: "destructive" });
        }
      }
    }
    setFullSetupLoading(false);
    await fetchUsers();
    toast({
      title: "Full setup complete",
      description: `Departments: ${deptsCreated} created. Users: ${usersCreated} created. Password: ${defaultPassword}`,
    });
  };

  // Find department in DB for an ALL_DEPARTMENTS entry (unified matching for coverage + portals)
  const findDeptInDbFor = (d: (typeof ALL_DEPARTMENTS)[number]) => {
    const dCat = normalizeCategory(d.category);
    return departments.find((x) => {
      const xCat = (x.category || getCategoryFromDeptName(x.name) || "").toString();
      return (
        normalizeCategory(xCat) === dCat ||
        getCategoryFromDeptName(x.name) === d.category ||
        x.name.toLowerCase().includes(d.category.toLowerCase()) ||
        x.name.toLowerCase().includes(d.slug.replace(/-/g, " "))
      );
    }) || null;
  };

  // Admin: Open department dashboard directly via impersonate (no login needed)
  // When no user exists, creates department + user first, then opens
  const handleOpenAsDepartment = async (d: (typeof ALL_DEPARTMENTS)[number]) => {
    let deptInDb = findDeptInDbFor(d);
    let authorityUser = deptInDb
      ? users.find((u) => u.role === "authority" && u.department?._id && String(u.department._id) === String(deptInDb!._id))
      : null;

    // Create department if missing
    if (!deptInDb) {
      const setupDept = RECOMMENDED_DEPARTMENTS_FOR_SETUP.find((r) => normalizeCategory(r.category) === normalizeCategory(d.category));
      if (setupDept) {
        setImpersonatingId("creating");
        try {
          const created = await departmentsApi.create(setupDept);
          deptInDb = created;
          setDepartments((prev) => [...prev, created]);
        } catch (err: any) {
          setImpersonatingId(null);
          toast({ title: "Error", description: err?.message || "Failed to create department", variant: "destructive" });
          return;
        } finally {
          setImpersonatingId(null);
        }
      }
    }

    // Create user if missing
    if (deptInDb && !authorityUser) {
      const defaultPassword = "Department123!";
      const category = getCategoryFromDeptName(deptInDb.name) || deptInDb.category || d.category;
      const slug = (typeof category === "string" ? category : d.slug).toLowerCase().replace(/\s+/g, "-");
      const email = `${slug.replace(/-/g, "")}-staff@civic.gov`;
      setImpersonatingId("creating");
      try {
        const newUser = await usersApi.create({
          name: deptInDb.name,
          email,
          password: defaultPassword,
          role: "authority",
          department: deptInDb._id,
        });
        authorityUser = {
          _id: newUser._id,
          name: newUser.name || deptInDb.name,
          email: newUser.email || email,
          role: "authority",
          createdAt: newUser.createdAt || new Date().toISOString(),
          department: { _id: deptInDb._id, name: deptInDb.name },
        };
        setUsers((prev) => [...prev, authorityUser!]);
        toast({ title: "User created", description: `Password: ${defaultPassword}` });
      } catch (err: any) {
        setImpersonatingId(null);
        if (err?.message?.includes("already exists") || err?.message?.includes("duplicate")) {
          const freshUsers = await usersApi.getAll();
          authorityUser = freshUsers.find((u: any) => u.role === "authority" && String(u.department?._id) === String(deptInDb!._id)) || null;
          if (!authorityUser) {
            toast({ title: "User exists", description: "Assign the existing user to this department in Authority Management", variant: "destructive" });
            return;
          }
          setUsers(freshUsers);
        } else {
          toast({ title: "Error", description: err?.message || "Failed to create user", variant: "destructive" });
          return;
        }
      } finally {
        setImpersonatingId(null);
      }
    }

    if (!authorityUser) {
      toast({
        title: "Cannot open",
        description: "Run Full Setup first to create departments and users",
        variant: "destructive",
      });
      return;
    }

    setImpersonatingId(authorityUser._id);
    try {
      await impersonate(authorityUser._id);
      toast({ title: "Opened as department", description: `Viewing as ${authorityUser!.name}. Use logout to return to admin.` });
      navigate(getDepartmentDashboardPath(d.slug));
    } catch (err: any) {
      toast({ title: "Error", description: err?.message || "Failed to open", variant: "destructive" });
    } finally {
      setImpersonatingId(null);
    }
  };

  const handleCreateMissingDepartmentUsers = async () => {
    if (departmentsWithoutUsers.length === 0) {
      toast({ title: "All set", description: "Every department already has at least one authority user." });
      return;
    }
    setCreateUsersLoading(true);
    const defaultPassword = "Department123!";
    let created = 0;
    for (const dept of departmentsWithoutUsers) {
      const category = getCategoryFromDeptName(dept.name) || dept.category || "other";
      const slug = category.toLowerCase().replace(/\s+/g, "-");
      const email = `${slug.replace(/-/g, "")}-staff@civic.gov`;
      try {
        await usersApi.create({
          name: dept.name,
          email,
          password: defaultPassword,
          role: "authority",
          department: dept._id,
        });
        created++;
      } catch (err: any) {
        if (err?.message?.includes("already exists") || err?.message?.includes("duplicate")) {
          toast({ title: "Skipped", description: `${email} already exists. Assign manually.`, variant: "destructive" });
        }
      }
    }
    setCreateUsersLoading(false);
    await fetchUsers();
    toast({
      title: "Department users created",
      description: `Created ${created} authority user(s). Password: ${defaultPassword}`,
    });
  };

  useEffect(() => {
    fetchUsers();
    departmentsApi.getAll().then(setDepartments).catch(() => {});
  }, [includeInactive]);

  useEffect(() => {
    filterUsers();
  }, [searchQuery, roleFilter, users]);

  const fetchUsers = async () => {
    try {
      const data = await usersApi.getAll(undefined, includeInactive);
      setUsers(data);
      setFilteredUsers(data);
      setLoading(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load users",
        variant: "destructive",
      });
      setLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = [...users];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(
        (user) =>
          user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          user.email.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Role filter
    if (roleFilter !== "all") {
      filtered = filtered.filter((user) => user.role === roleFilter);
    }

    setFilteredUsers(filtered);
  };

  const handleChangeRole = async (userId: string, newRole: "citizen" | "authority" | "admin") => {
    try {
      await usersApi.updateRole(userId, newRole);
      setUsers((prev) =>
        prev.map((user) => (user._id === userId ? { ...user, role: newRole } : user))
      );
      toast({
        title: "Role Updated",
        description: `User role changed to ${newRole}`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update role",
        variant: "destructive",
      });
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to delete this user?")) return;

    try {
      await usersApi.delete(userId);
      setUsers((prev) => prev.filter((user) => user._id !== userId));
      toast({
        title: "User Deleted",
        description: "User account has been deleted successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete user",
        variant: "destructive",
      });
    }
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setEditName(user.name);
    setEditEmail(user.email);
    setEditDepartment(user.department?._id || "none");
    setEditDialogOpen(true);
  };

  const handleLoginAs = async (user: User) => {
    if (user.role !== "authority") {
      toast({
        title: "Not allowed",
        description: "Can only log in as authority (department) accounts.",
        variant: "destructive",
      });
      return;
    }
    if (user.isActive === false) {
      toast({
        title: "Cannot impersonate",
        description: "Cannot log in as a deactivated account.",
        variant: "destructive",
      });
      return;
    }
    setActionLoading(true);
    try {
      await impersonate(user._id);
      toast({
        title: "Logged in as department",
        description: `Now viewing as ${user.name}. Use logout to return to admin.`,
      });
      const deptSlug = user.department?.name ? getSlugFromDepartmentName(user.department.name) : null;
      navigate(deptSlug ? getDepartmentDashboardPath(deptSlug) : "/authority/dashboard");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to log in as user",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedUser) return;
    setActionLoading(true);
    try {
      const updateData: any = { name: editName, email: editEmail };
      if (selectedUser.role === "authority") {
        updateData.department = editDepartment && editDepartment !== "none" ? editDepartment : null;
      }
      await usersApi.update(selectedUser._id, updateData);
      setUsers((prev) =>
        prev.map((u) =>
          u._id === selectedUser._id
            ? { ...u, name: editName, email: editEmail, department: editDepartment && editDepartment !== "none" && departments.find((d) => d._id === editDepartment) ? { _id: editDepartment, name: departments.find((d) => d._id === editDepartment)!.name } : (editDepartment === "none" ? undefined : u.department) }
            : u
        )
      );
      toast({ title: "User Updated", description: "User details saved successfully" });
      setEditDialogOpen(false);
      setSelectedUser(null);
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to update", variant: "destructive" });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeactivate = async (user: User) => {
    if (!confirm(`Deactivate ${user.name}? They will not be able to log in.`)) return;
    setActionLoading(true);
    try {
      await usersApi.update(user._id, { isActive: false });
      setUsers((prev) => prev.map((u) => (u._id === user._id ? { ...u, isActive: false } : u)));
      toast({ title: "User Deactivated", description: `${user.name} has been deactivated` });
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to deactivate", variant: "destructive" });
    } finally {
      setActionLoading(false);
    }
  };

  const handleActivate = async (user: User) => {
    setActionLoading(true);
    try {
      await usersApi.update(user._id, { isActive: true });
      setUsers((prev) => prev.map((u) => (u._id === user._id ? { ...u, isActive: true } : u)));
      toast({ title: "User Activated", description: `${user.name} can log in again` });
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to activate", variant: "destructive" });
    } finally {
      setActionLoading(false);
    }
  };

  const handleResetPassword = (user: User) => {
    setSelectedUser(user);
    setNewPassword("");
    setResetDialogOpen(true);
  };

  const handleSaveResetPassword = async () => {
    if (!selectedUser || newPassword.length < 6) {
      toast({ title: "Error", description: "Password must be at least 6 characters", variant: "destructive" });
      return;
    }
    setActionLoading(true);
    try {
      await usersApi.resetPassword(selectedUser._id, newPassword);
      toast({ title: "Password Reset", description: "Password has been reset successfully" });
      setResetDialogOpen(false);
      setSelectedUser(null);
      setNewPassword("");
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to reset password", variant: "destructive" });
    } finally {
      setActionLoading(false);
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-purple-100 text-purple-800 border-purple-300";
      case "authority":
        return "bg-blue-100 text-blue-800 border-blue-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">User Management</h1>
          <p className="text-muted-foreground">
            View and manage citizen and authority accounts. Assign roles and manage user permissions.
          </p>
        </div>

        {/* Department Coverage - Match 11 departments to authority users */}
        <Card className="mb-8">
          <CardHeader className="pb-3">
            <div className="flex flex-row items-center justify-between flex-wrap gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-blue-600" />
                  Department Coverage (11 departments)
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Ensure each department has at least one authority user. Covered: {departments.length - departmentsWithoutUsers.length} | Missing: {departmentsWithoutUsers.length}
                </p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Button
                  variant="default"
                  disabled={fullSetupLoading || (departments.length >= 11 && departmentsWithoutUsers.length === 0)}
                  onClick={handleFullSetup}
                  className="gap-2"
                  title="Create missing departments and authority users in one click"
                >
                  {fullSetupLoading ? "Setting up..." : "Full Setup (Create All)"}
                </Button>
                <Button
                  variant="secondary"
                  disabled={createUsersLoading || departments.length === 0 || departmentsWithoutUsers.length === 0}
                  onClick={handleCreateMissingDepartmentUsers}
                  className="gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  {createUsersLoading ? "Creating..." : `Create Missing Users (${departmentsWithoutUsers.length})`}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {ALL_DEPARTMENTS.map((d) => {
                const deptInDb = findDeptInDbFor(d);
                const hasUser = deptInDb ? deptIdsWithUsers.has(String(deptInDb._id)) : false;
                return (
                  <div
                    key={d.id}
                    className={`flex items-center gap-2 p-3 rounded-lg border text-sm ${
                      hasUser ? "bg-green-50 border-green-200 dark:bg-green-950/20" : "bg-amber-50 border-amber-200 dark:bg-amber-950/20"
                    }`}
                  >
                    <span className="text-lg">{d.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{d.name.replace(" Department", "")}</p>
                      <p className="text-xs text-muted-foreground">
                        {hasUser ? "✓ Has user" : deptInDb ? "No user" : "No dept"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            {departments.length === 0 && (
              <p className="text-sm text-muted-foreground mt-2">
                Create departments first in{" "}
                <Link to="/admin/authorities" className="text-primary underline hover:no-underline font-medium">
                  Department Management
                </Link>{" "}
                → Create Missing
              </p>
            )}
            <div className="mt-4 pt-4 border-t">
              <Link to="/admin/authorities" className="text-sm text-primary hover:underline inline-flex items-center gap-1">
                <Building2 className="w-4 h-4" />
                Manage departments & create missing →
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Department Login Portals - Quick links for all 11 departments */}
        <Card className="mb-8">
          <CardHeader>
            <div className="flex flex-row items-center justify-between flex-wrap gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <LogIn className="w-5 h-5 text-blue-600" />
                  Department Login Portals
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  As admin: click <strong>Open as</strong> to view the department dashboard directly (no login). Share Login URLs with staff.
                </p>
              </div>
              <Link to="/admin/authorities">
                <Button variant="outline" size="sm" className="gap-2">
                  <Building2 className="w-4 h-4" />
                  Department Management
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {ALL_DEPARTMENTS.map((d) => {
                const deptInDb = findDeptInDbFor(d);
                const authorityUser = deptInDb
                  ? users.find((u) => u.role === "authority" && u.department?._id && String(u.department._id) === String(deptInDb._id))
                  : null;
                const isOpening = !!impersonatingId;
                const loginPath = getDepartmentLoginPath(d.slug);
                const dashboardPath = getDepartmentDashboardPath(d.slug);
                return (
                  <div
                    key={d.id}
                    className="flex flex-col gap-2 p-3 rounded-lg border border-border bg-card hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{d.icon}</span>
                      <p className="font-medium text-sm truncate flex-1">{d.name.replace(" Department", "")}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="gap-1 h-7 text-xs bg-primary hover:bg-primary/90"
                        onClick={() => handleOpenAsDepartment(d)}
                        disabled={isOpening}
                      >
                        {isOpening ? (
                          <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <Zap className="w-3 h-3" />
                        )}
                        Open as
                      </Button>
                      <Link to={getDepartmentLoginPathWithEmail(d.slug)} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="sm" className="gap-1 h-7 text-xs">
                          <LogIn className="w-3 h-3" />
                          Login
                        </Button>
                      </Link>
                      <Link to={dashboardPath} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="sm" className="gap-1 h-7 text-xs">
                          <LayoutDashboard className="w-3 h-3" />
                          Dashboard
                        </Button>
                      </Link>
                    </div>
                    <p className="text-[10px] text-muted-foreground font-mono truncate" title={loginPath}>
                      {loginPath}
                    </p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-600" />
                <span className="text-2xl font-bold">{users.length}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Citizens</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-gray-600" />
                <span className="text-2xl font-bold">
                  {users.filter((u) => u.role === "citizen").length}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Authorities</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-blue-600" />
                <span className="text-2xl font-bold">
                  {users.filter((u) => u.role === "authority").length}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="citizen">Citizens</SelectItem>
                  <SelectItem value="authority">Authorities</SelectItem>
                  <SelectItem value="admin">Admins</SelectItem>
                </SelectContent>
              </Select>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={includeInactive}
                  onChange={(e) => setIncludeInactive(e.target.checked)}
                />
                Include deactivated
              </label>
            </div>
          </CardContent>
        </Card>

        {/* Users Table */}
        <Card>
          <CardHeader>
            <CardTitle>User Accounts ({filteredUsers.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading...</div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No users found</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-4 font-semibold text-sm">Name</th>
                      <th className="text-left py-3 px-4 font-semibold text-sm">Email</th>
                      <th className="text-left py-3 px-4 font-semibold text-sm">Role</th>
                      <th className="text-left py-3 px-4 font-semibold text-sm">Department</th>
                      <th className="text-left py-3 px-4 font-semibold text-sm">Status</th>
                      <th className="text-left py-3 px-4 font-semibold text-sm">Joined</th>
                      <th className="text-left py-3 px-4 font-semibold text-sm">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user) => (
                      <tr key={user._id} className="border-b hover:bg-muted/50 transition-colors">
                        <td className="py-4 px-4">
                          <div className="font-medium">{user.name}</div>
                        </td>
                        <td className="py-4 px-4 text-sm text-muted-foreground">{user.email}</td>
                        <td className="py-4 px-4">
                          <Select
                            value={user.role}
                            onValueChange={(value) =>
                              handleChangeRole(user._id, value as "citizen" | "authority" | "admin")
                            }
                          >
                            <SelectTrigger className="w-32">
                              <Badge variant="outline" className={getRoleBadgeColor(user.role)}>
                                {user.role}
                              </Badge>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="citizen">Citizen</SelectItem>
                              <SelectItem value="authority">Authority</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="py-4 px-4 text-sm text-muted-foreground">
                          {user.department?.name || "-"}
                        </td>
                        <td className="py-4 px-4">
                          <Badge variant={user.isActive === false ? "secondary" : "default"}>
                            {user.isActive === false ? "Deactivated" : "Active"}
                          </Badge>
                        </td>
                        <td className="py-4 px-4 text-sm text-muted-foreground">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex flex-wrap gap-1">
                            {user.role === "authority" && user.isActive !== false && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleLoginAs(user)}
                                    disabled={actionLoading}
                                  >
                                    <LogIn className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Log in as this department</p>
                                </TooltipContent>
                              </Tooltip>
                            )}
                            <Button variant="outline" size="sm" onClick={() => handleEditUser(user)}>
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => handleResetPassword(user)}>
                              <KeyRound className="w-4 h-4" />
                            </Button>
                            {user.role !== "admin" && (
                              user.isActive === false ? (
                                <Button variant="outline" size="sm" onClick={() => handleActivate(user)} disabled={actionLoading}>
                                  Activate
                                </Button>
                              ) : (
                                <Button variant="outline" size="sm" onClick={() => handleDeactivate(user)} disabled={actionLoading}>
                                  <UserX className="w-4 h-4" />
                                </Button>
                              )
                            )}
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDeleteUser(user._id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Edit User Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>Update user details. Role changes use the Role dropdown in the table.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Name</Label>
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} className="mt-1" />
            </div>
            {selectedUser?.role === "authority" && (
              <div>
                <Label>Department</Label>
                <Select value={editDepartment || "none"} onValueChange={setEditDepartment}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {departments.map((d) => (
                      <SelectItem key={d._id} value={d._id}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveEdit} disabled={actionLoading}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
            <DialogDescription>
              Set a new password for {selectedUser?.name}. They will need to use this to log in.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Label>New Password</Label>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 6 characters"
              className="mt-1"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveResetPassword} disabled={actionLoading || newPassword.length < 6}>
              Reset Password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
