import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Shield, Plus, Building2, Users, Trash2, LogIn, LayoutDashboard, UserPlus, Zap } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { usersApi, departmentsApi, authApi } from "@/lib/api";
import { ALL_DEPARTMENTS, RECOMMENDED_DEPARTMENTS_FOR_SETUP, getDepartmentLoginPath, getDepartmentLoginPathWithEmail, getDepartmentDashboardPath } from "@/lib/departments";

type Authority = {
    _id: string;
    name: string;
    email: string;
    role: "authority";
    department?: {
        _id: string;
        name: string;
    };
    createdAt: string;
};

type Department = {
    _id: string;
    name: string;
    category?: string;
    description?: string;
    email: string;
    phone?: string;
    createdAt: string;
};

export default function AdminAuthorityManagement() {
    const navigate = useNavigate();
    const { impersonate } = useAuth();
    const [authorities, setAuthorities] = useState<Authority[]>([]);
    const [departments, setDepartments] = useState<Department[]>([]);
    const [loading, setLoading] = useState(true);
    const [impersonatingId, setImpersonatingId] = useState<string | null>(null);

    // Create Authority User Dialog State
    const [createAuthorityOpen, setCreateAuthorityOpen] = useState(false);
    const [newAuthority, setNewAuthority] = useState({
        name: "",
        email: "",
        password: "",
        departmentId: "",
    });

    // Create Department Dialog State
    const [createDepartmentOpen, setCreateDepartmentOpen] = useState(false);
    const [newDepartment, setNewDepartment] = useState({
        name: "",
        category: "",
        description: "",
        email: "",
        phone: "",
    });
    const [quickSetupLoading, setQuickSetupLoading] = useState(false);

    // All 11 departments - from central config (matches backend Department model)
    const RECOMMENDED_DEPARTMENTS = RECOMMENDED_DEPARTMENTS_FOR_SETUP;

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [usersData, deptData] = await Promise.all([
                usersApi.getAll("authority"),
                departmentsApi.getAll(),
            ]);

            setAuthorities(usersData);
            setDepartments(deptData);
            setLoading(false);
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to load data",
                variant: "destructive",
            });
            setLoading(false);
        }
    };

    const handleCreateAuthority = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!newAuthority.name || !newAuthority.email || !newAuthority.password) {
            toast({
                title: "Validation Error",
                description: "Please fill in all required fields",
                variant: "destructive",
            });
            return;
        }

        try {
            // Create authority user via admin endpoint (doesn't affect admin's token)
            await usersApi.create({
                name: newAuthority.name,
                email: newAuthority.email,
                password: newAuthority.password,
                role: "authority",
                department: newAuthority.departmentId || undefined,
            });

            toast({
                title: "Success",
                description: "Authority user created successfully",
            });

            setCreateAuthorityOpen(false);
            setNewAuthority({ name: "", email: "", password: "", departmentId: "" });
            fetchData();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to create authority user",
                variant: "destructive",
            });
        }
    };

    const handleCreateDepartment = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!newDepartment.name || !newDepartment.category || !newDepartment.email) {
            toast({
                title: "Validation Error",
                description: "Please fill in all required fields",
                variant: "destructive",
            });
            return;
        }

        try {
            await departmentsApi.create(newDepartment);

            toast({
                title: "Success",
                description: "Department created successfully",
            });

            setCreateDepartmentOpen(false);
            setNewDepartment({ name: "", category: "", description: "", email: "", phone: "" });
            fetchData();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to create department",
                variant: "destructive",
            });
        }
    };

    // Check which of the 11 department accounts exist (match by category)
    const existingCategories = new Set(departments.map((d: any) => (d.category || "").toString().trim()));
    const missingDepartments = RECOMMENDED_DEPARTMENTS.filter((r) => !existingCategories.has(r.category));

    const normalizeCategory = (c: string) => (c || "").toLowerCase().replace(/\s+/g, "").replace("-", "");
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

    const findDeptInDbFor = (dept: (typeof ALL_DEPARTMENTS)[number]) => {
        const dCat = normalizeCategory(dept.category);
        return departments.find((d: Department) => {
            const xCat = (d.category || getCategoryFromDeptName(d.name) || "").toString();
            return (
                normalizeCategory(xCat) === dCat ||
                getCategoryFromDeptName(d.name) === dept.category ||
                d.name.toLowerCase().includes(dept.category.toLowerCase()) ||
                d.name.toLowerCase().includes(dept.slug.replace(/-/g, " "))
            );
        }) || null;
    };

    // Admin: Open department dashboard directly via impersonate (no login needed)
    // When no user exists, creates department + user first, then opens
    const handleOpenAsDepartment = async (dept: (typeof ALL_DEPARTMENTS)[number]) => {
        let deptInDb = findDeptInDbFor(dept);
        let authority = deptInDb ? authorities.find((a) => a.department?._id === deptInDb!._id) : null;

        if (!deptInDb) {
            const setupDept = RECOMMENDED_DEPARTMENTS_FOR_SETUP.find((r) => normalizeCategory(r.category) === normalizeCategory(dept.category));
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

        if (deptInDb && !authority) {
            const defaultPassword = "Department123!";
            const category = getCategoryFromDeptName(deptInDb.name) || deptInDb.category || dept.category;
            const slug = (typeof category === "string" ? category : dept.slug).toLowerCase().replace(/\s+/g, "-");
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
                authority = {
                    _id: newUser._id,
                    name: newUser.name || deptInDb.name,
                    email: newUser.email || email,
                    role: "authority",
                    createdAt: newUser.createdAt || new Date().toISOString(),
                    department: { _id: deptInDb._id, name: deptInDb.name },
                };
                setAuthorities((prev) => [...prev, authority!]);
                toast({ title: "User created", description: `Password: ${defaultPassword}` });
            } catch (err: any) {
                setImpersonatingId(null);
                if (err?.message?.includes("already exists") || err?.message?.includes("duplicate")) {
                    const fresh = await usersApi.getAll("authority");
                    authority = fresh.find((a: any) => String(a.department?._id) === String(deptInDb!._id)) || null;
                    if (!authority) {
                        toast({ title: "User exists", description: "Assign in User Management", variant: "destructive" });
                        return;
                    }
                    setAuthorities(fresh);
                } else {
                    toast({ title: "Error", description: err?.message || "Failed to create user", variant: "destructive" });
                    return;
                }
            } finally {
                setImpersonatingId(null);
            }
        }

        if (!authority) {
            toast({ title: "Cannot open", description: "Run Full Setup first", variant: "destructive" });
            return;
        }

        setImpersonatingId(authority._id);
        try {
            await impersonate(authority._id);
            toast({ title: "Opened as department", description: `Viewing as ${authority!.name}. Use logout to return to admin.` });
            navigate(getDepartmentDashboardPath(dept.slug));
        } catch (err: any) {
            toast({ title: "Error", description: err?.message || "Failed to open", variant: "destructive" });
        } finally {
            setImpersonatingId(null);
        }
    };

    const handleCreateMissingDepartments = async () => {
        if (missingDepartments.length === 0) {
            toast({ title: "All set", description: "All 11 department accounts already exist." });
            return;
        }
        setQuickSetupLoading(true);
        let created = 0;
        for (const dept of missingDepartments) {
            try {
                await departmentsApi.create(dept);
                created++;
            } catch (err: any) {
                // Skip if duplicate (e.g. unique name constraint)
                if (!err?.message?.includes("duplicate") && !err?.message?.includes("already exists")) {
                    toast({ title: "Error", description: `Failed to create ${dept.name}: ${err?.message}`, variant: "destructive" });
                }
            }
        }
        setQuickSetupLoading(false);
        fetchData();
        toast({
            title: "Department accounts created",
            description: `Created ${created} missing department(s). ${missingDepartments.length - created} failed.`,
        });
    };

    const handleAssignDepartment = async (authorityId: string, departmentId: string) => {
        try {
            await usersApi.updateRole(authorityId, "authority", departmentId);

            setAuthorities((prev) =>
                prev.map((auth) => {
                    if (auth._id === authorityId) {
                        const dept = departments.find((d) => d._id === departmentId);
                        return { ...auth, department: dept ? { _id: dept._id, name: dept.name } : undefined };
                    }
                    return auth;
                })
            );

            toast({
                title: "Success",
                description: "Department assigned successfully",
            });
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to assign department",
                variant: "destructive",
            });
        }
    };

    const handleDeleteAuthority = async (authorityId: string) => {
        if (!confirm("Are you sure you want to delete this authority account?")) return;

        try {
            await usersApi.delete(authorityId);
            setAuthorities((prev) => prev.filter((auth) => auth._id !== authorityId));

            toast({
                title: "Success",
                description: "Authority account deleted successfully",
            });
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to delete authority",
                variant: "destructive",
            });
        }
    };

    const handleDeleteDepartment = async (deptId: string) => {
        if (!confirm("Are you sure you want to delete this department?")) return;

        try {
            await departmentsApi.delete(deptId);
            setDepartments((prev) => prev.filter((dept) => dept._id !== deptId));

            toast({
                title: "Success",
                description: "Department deleted successfully",
            });
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to delete department",
                variant: "destructive",
            });
        }
    };

    return (
        <div className="min-h-screen bg-background">
            <Header />
            <main className="container mx-auto px-4 py-8 max-w-7xl">
                {/* Page Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-foreground mb-2">Authority Account Management</h1>
                    <p className="text-muted-foreground">
                        Create and manage authority accounts, departments, and assign department access.
                    </p>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Total Authorities
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center gap-2">
                                <Shield className="w-5 h-5 text-blue-600" />
                                <span className="text-2xl font-bold">{authorities.length}</span>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Total Departments
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center gap-2">
                                <Building2 className="w-5 h-5 text-emerald-600" />
                                <span className="text-2xl font-bold">{departments.length}</span>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Unassigned
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center gap-2">
                                <Users className="w-5 h-5 text-orange-600" />
                                <span className="text-2xl font-bold">
                                    {authorities.filter((a) => !a.department).length}
                                </span>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Setup flow: Departments here, Authority users (logins) in User Management */}
                <Card className="mb-8 border-blue-200 dark:border-blue-900/50 bg-blue-50/30 dark:bg-blue-950/20">
                    <CardContent className="pt-6">
                        <div className="flex flex-wrap items-center gap-4">
                            <div className="flex-1 min-w-[200px]">
                                <p className="text-sm font-medium text-foreground">Setup flow</p>
                                <p className="text-sm text-muted-foreground mt-0.5">
                                    1. Create departments below (Create Missing) → 2. Create authority users (logins) in{" "}
                                    <Link to="/admin/users" className="text-primary underline hover:no-underline font-medium">User Management</Link>{" "}
                                    → 3. Share login URLs with department staff
                                </p>
                            </div>
                            <Link to="/admin/users">
                                <Button variant="outline" size="sm" className="gap-2">
                                    <UserPlus className="w-4 h-4" />
                                    User Management
                                </Button>
                            </Link>
                        </div>
                    </CardContent>
                </Card>

                {/* Department Accounts Status - Which of 11 exist, which are missing */}
                <Card className="mb-8">
                    <CardHeader>
                        <div className="flex flex-row items-center justify-between flex-wrap gap-4">
                            <div>
                                <CardTitle className="flex items-center gap-2">
                                    <Building2 className="w-5 h-5" />
                                    Department Accounts (11 required)
                                </CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">
                                    Present: {11 - missingDepartments.length} | Missing: {missingDepartments.length}. Create departments first; then create authority users (logins) in User Management.
                                </p>
                            </div>
                            <Button
                                variant="default"
                                disabled={quickSetupLoading || missingDepartments.length === 0}
                                onClick={handleCreateMissingDepartments}
                                className="gap-2"
                            >
                                {quickSetupLoading ? "Creating..." : `Create ${missingDepartments.length} Missing`}
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                            {RECOMMENDED_DEPARTMENTS.map((dept, i) => {
                                const exists = existingCategories.has(dept.category);
                                return (
                                    <div
                                        key={dept.category}
                                        className={`flex items-center gap-2 p-3 rounded-lg border text-sm ${
                                            exists ? "bg-green-50 border-green-200 dark:bg-green-950/20" : "bg-amber-50 border-amber-200 dark:bg-amber-950/20"
                                        }`}
                                    >
                                        <span className="text-lg">{ALL_DEPARTMENTS.find((a) => a.category === dept.category)?.icon || "📋"}</span>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-medium truncate">{dept.name.replace(" Department", "")}</p>
                                            <p className="text-xs text-muted-foreground">#{i + 1}</p>
                                        </div>
                                        {exists ? (
                                            <Badge variant="secondary" className="text-xs bg-green-100 text-green-800 shrink-0">✓ Present</Badge>
                                        ) : (
                                            <Badge variant="secondary" className="text-xs bg-amber-100 text-amber-800 shrink-0">Missing</Badge>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>

                {/* Department Portals - All 11 departments with Login & Dashboard links */}
                <Card className="mb-8">
                    <CardHeader>
                        <div className="flex flex-row items-center justify-between flex-wrap gap-4">
                            <div>
                                <CardTitle className="flex items-center gap-2">
                                    <Building2 className="w-5 h-5" />
                                    Department Portals (11)
                                </CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">
                                    As admin: click <strong>Open as</strong> to view the department dashboard directly (no login). Share Login URLs with department staff.
                                </p>
                            </div>
                            <Link to="/admin/users">
                                <Button variant="outline" size="sm" className="gap-2">
                                    <UserPlus className="w-4 h-4" />
                                    Create Logins
                                </Button>
                            </Link>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {ALL_DEPARTMENTS.map((dept, i) => {
                                const loginPath = getDepartmentLoginPath(dept.slug);
                                const dashboardPath = getDepartmentDashboardPath(dept.slug);
                                const isCreated = existingCategories.has(dept.category);
                                const deptInDb = findDeptInDbFor(dept);
                                const authorityForDept = deptInDb ? authorities.find((a) => a.department?._id === deptInDb._id) : null;
                                const isOpening = !!impersonatingId;
                                return (
                                    <div
                                        key={dept.id}
                                        className="flex flex-col gap-2 p-4 rounded-lg border border-border bg-card hover:bg-muted/30 transition-colors"
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="text-2xl">{dept.icon}</span>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-medium text-sm text-foreground truncate">{dept.name}</p>
                                                <p className="text-xs text-muted-foreground">#{i + 1} {dept.category}</p>
                                            </div>
                                            {isCreated && (
                                                <Badge variant="secondary" className="text-xs">Present</Badge>
                                            )}
                                        </div>
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            <Button
                                                size="sm"
                                                className="gap-1.5 h-8 bg-primary hover:bg-primary/90"
                                                onClick={() => handleOpenAsDepartment(dept)}
                                                disabled={isOpening}
                                            >
                                                {isOpening ? (
                                                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                ) : (
                                                    <Zap className="w-3.5 h-3.5" />
                                                )}
                                                Open as
                                            </Button>
                                            <Link to={getDepartmentLoginPathWithEmail(dept.slug)} target="_blank" rel="noopener noreferrer">
                                                <Button variant="outline" size="sm" className="gap-1.5 h-8">
                                                    <LogIn className="w-3.5 h-3.5" />
                                                    Login
                                                </Button>
                                            </Link>
                                            <Link to={dashboardPath} target="_blank" rel="noopener noreferrer">
                                                <Button variant="outline" size="sm" className="gap-1.5 h-8">
                                                    <LayoutDashboard className="w-3.5 h-3.5" />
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

                {/* Departments Section */}
                <Card className="mb-8">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Departments ({departments.length})</CardTitle>
                            <p className="text-sm text-muted-foreground mt-1">
                                Manage departments and their information. Create departments that match citizen report categories.
                            </p>
                        </div>

                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                disabled={quickSetupLoading || missingDepartments.length === 0}
                                onClick={handleCreateMissingDepartments}
                                title="Create only the department accounts that are missing"
                            >
                                {quickSetupLoading ? "Creating..." : `Create Missing (${missingDepartments.length})`}
                            </Button>
                            <Dialog open={createDepartmentOpen} onOpenChange={setCreateDepartmentOpen}>
                                <DialogTrigger asChild>
                                    <Button>
                                        <Plus className="w-4 h-4 mr-2" />
                                        Create Department
                                    </Button>
                                </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Create New Department</DialogTitle>
                                    <DialogDescription>
                                        Add a new department to the system. Authorities can be assigned to departments.
                                    </DialogDescription>
                                </DialogHeader>
                                <form onSubmit={handleCreateDepartment} className="space-y-4">
                                    <div>
                                        <Label htmlFor="dept-name">Department Name *</Label>
                                        <Input
                                            id="dept-name"
                                            value={newDepartment.name}
                                            onChange={(e) =>
                                                setNewDepartment({ ...newDepartment, name: e.target.value })
                                            }
                                            placeholder="e.g., Public Works"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="dept-category">Category *</Label>
                                        <Select
                                            value={newDepartment.category}
                                            onValueChange={(value) =>
                                                setNewDepartment({ ...newDepartment, category: value })
                                            }
                                        >
                                            <SelectTrigger id="dept-category">
                                                <SelectValue placeholder="Select category" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Electricity">1. Electricity</SelectItem>
                                                <SelectItem value="Water">2. Water</SelectItem>
                                                <SelectItem value="Roads">3. Roads</SelectItem>
                                                <SelectItem value="Sanitation">4. Sanitation</SelectItem>
                                                <SelectItem value="Parks">5. Parks</SelectItem>
                                                <SelectItem value="Streetlights">6. Streetlights</SelectItem>
                                                <SelectItem value="Drainage">7. Drainage</SelectItem>
                                                <SelectItem value="Traffic">8. Traffic</SelectItem>
                                                <SelectItem value="Environment">9. Environment</SelectItem>
                                                <SelectItem value="Animal Control">10. Animal Control</SelectItem>
                                                <SelectItem value="Other">11. Other</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div>
                                        <Label htmlFor="dept-desc">Description</Label>
                                        <Input
                                            id="dept-desc"
                                            value={newDepartment.description}
                                            onChange={(e) =>
                                                setNewDepartment({ ...newDepartment, description: e.target.value })
                                            }
                                            placeholder="Department description"
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="dept-email">Email *</Label>
                                        <Input
                                            id="dept-email"
                                            type="email"
                                            value={newDepartment.email}
                                            onChange={(e) =>
                                                setNewDepartment({ ...newDepartment, email: e.target.value })
                                            }
                                            placeholder="department@civic.gov"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="dept-phone">Phone</Label>
                                        <Input
                                            id="dept-phone"
                                            value={newDepartment.phone}
                                            onChange={(e) =>
                                                setNewDepartment({ ...newDepartment, phone: e.target.value })
                                            }
                                            placeholder="+1234567890"
                                        />
                                    </div>

                                    <div className="flex gap-2 justify-end">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setCreateDepartmentOpen(false)}
                                        >
                                            Cancel
                                        </Button>
                                        <Button type="submit">Create Department</Button>
                                    </div>
                                </form>
                            </DialogContent>
                            </Dialog>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <div className="text-center py-8">Loading...</div>
                        ) : departments.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                No departments yet. Create one to get started.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {departments.map((dept) => (
                                    <Card key={dept._id}>
                                        <CardHeader className="pb-3">
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-center gap-2">
                                                    <Building2 className="w-5 h-5 text-emerald-600" />
                                                    <CardTitle className="text-base">{dept.name}</CardTitle>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => handleDeleteDepartment(dept._id)}
                                                >
                                                    <Trash2 className="w-4 h-4 text-red-600" />
                                                </Button>
                                            </div>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="space-y-1 text-sm">
                                                {dept.description && (
                                                    <p className="text-muted-foreground">{dept.description}</p>
                                                )}
                                                <p className="text-xs text-muted-foreground">📧 {dept.email}</p>
                                                {dept.phone && (
                                                    <p className="text-xs text-muted-foreground">📞 {dept.phone}</p>
                                                )}
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Authority Accounts Section */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Authority Accounts ({authorities.length})</CardTitle>
                            <p className="text-sm text-muted-foreground mt-1">
                                Manage authority users and their department assignments
                            </p>
                        </div>

                        <Dialog open={createAuthorityOpen} onOpenChange={setCreateAuthorityOpen}>
                            <DialogTrigger asChild>
                                <Button>
                                    <Plus className="w-4 h-4 mr-2" />
                                    Create Authority
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Create Authority User</DialogTitle>
                                    <DialogDescription>
                                        Add a new authority user account with optional department assignment.
                                    </DialogDescription>
                                </DialogHeader>
                                <form onSubmit={handleCreateAuthority} className="space-y-4">
                                    <div>
                                        <Label htmlFor="auth-name">Name *</Label>
                                        <Input
                                            id="auth-name"
                                            value={newAuthority.name}
                                            onChange={(e) => setNewAuthority({ ...newAuthority, name: e.target.value })}
                                            placeholder="Full name"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="auth-email">Email *</Label>
                                        <Input
                                            id="auth-email"
                                            type="email"
                                            value={newAuthority.email}
                                            onChange={(e) => setNewAuthority({ ...newAuthority, email: e.target.value })}
                                            placeholder="email@civic.gov"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="auth-password">Password *</Label>
                                        <Input
                                            id="auth-password"
                                            type="password"
                                            value={newAuthority.password}
                                            onChange={(e) =>
                                                setNewAuthority({ ...newAuthority, password: e.target.value })
                                            }
                                            placeholder="Minimum 6 characters"
                                            required
                                            minLength={6}
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="auth-dept">Department (Optional)</Label>
                                        <Select
                                            value={newAuthority.departmentId}
                                            onValueChange={(value) =>
                                                setNewAuthority({ ...newAuthority, departmentId: value })
                                            }
                                        >
                                            <SelectTrigger id="auth-dept">
                                                <SelectValue placeholder="Select department" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {departments.map((dept) => (
                                                    <SelectItem key={dept._id} value={dept._id}>
                                                        {dept.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="flex gap-2 justify-end">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setCreateAuthorityOpen(false)}
                                        >
                                            Cancel
                                        </Button>
                                        <Button type="submit">Create Authority</Button>
                                    </div>
                                </form>
                            </DialogContent>
                        </Dialog>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <div className="text-center py-8">Loading...</div>
                        ) : authorities.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                No authority accounts yet. Create one to get started.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b">
                                            <th className="text-left py-3 px-4 font-semibold text-sm">Name</th>
                                            <th className="text-left py-3 px-4 font-semibold text-sm">Email</th>
                                            <th className="text-left py-3 px-4 font-semibold text-sm">Department</th>
                                            <th className="text-left py-3 px-4 font-semibold text-sm">Joined</th>
                                            <th className="text-left py-3 px-4 font-semibold text-sm">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {authorities.map((auth) => (
                                            <tr key={auth._id} className="border-b hover:bg-muted/50 transition-colors">
                                                <td className="py-4 px-4">
                                                    <div className="flex items-center gap-2">
                                                        <Shield className="w-4 h-4 text-blue-600" />
                                                        <span className="font-medium">{auth.name}</span>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-4 text-sm text-muted-foreground">{auth.email}</td>
                                                <td className="py-4 px-4">
                                                    <Select
                                                        value={auth.department?._id || ""}
                                                        onValueChange={(value) => handleAssignDepartment(auth._id, value)}
                                                    >
                                                        <SelectTrigger className="w-48">
                                                            {auth.department ? (
                                                                <Badge variant="outline" className="bg-blue-100 text-blue-800">
                                                                    {auth.department.name}
                                                                </Badge>
                                                            ) : (
                                                                <span className="text-muted-foreground text-sm">Unassigned</span>
                                                            )}
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {departments.map((dept) => (
                                                                <SelectItem key={dept._id} value={dept._id}>
                                                                    {dept.name}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </td>
                                                <td className="py-4 px-4 text-sm text-muted-foreground">
                                                    {new Date(auth.createdAt).toLocaleDateString()}
                                                </td>
                                                <td className="py-4 px-4">
                                                    <Button
                                                        variant="destructive"
                                                        size="sm"
                                                        onClick={() => handleDeleteAuthority(auth._id)}
                                                    >
                                                        <Trash2 className="w-4 h-4 mr-1" />
                                                        Delete
                                                    </Button>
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
        </div>
    );
}
