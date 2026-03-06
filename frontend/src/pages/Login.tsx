import { useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MapPin, Mail, Lock, User, Phone, Eye, EyeOff, Activity, Info, Shield } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useAuth, type UserRole } from "@/hooks/use-auth";
import { useI18n } from "@/hooks/use-i18n";
import { LANGUAGES } from "@/lib/languages";
import { getDepartmentBySlug, getDepartmentTheme, getDepartmentDashboardPath, getDefaultDepartmentEmail } from "@/lib/departments";

const DEFAULT_DEPARTMENT_PASSWORD = "Department123!";

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [searchParams] = useSearchParams();
  const prefillEmail = searchParams.get("email") || "";
  const navigate = useNavigate();
  const location = useLocation();
  const { slug } = useParams<{ slug: string }>();
  const { login, register } = useAuth();
  const { t, language, setLanguage } = useI18n();

  const path = location.pathname;
  const department = slug ? getDepartmentBySlug(slug) : null;
  const theme = slug ? getDepartmentTheme(slug) : null;
  const isDepartmentLogin =
    path === "/department-login" ||
    path === "/authority-login" ||
    (path.startsWith("/department/") && path.endsWith("/login"));
  const role: UserRole =
    isDepartmentLogin ? "authority" : path === "/admin-login" || path === "/admin-register" ? "admin" : "citizen";
  const isAdminRegisterOnly = path === "/admin-register";

  const defaultRedirect =
    role === "citizen"
      ? "/"
      : role === "authority" && slug
        ? getDepartmentDashboardPath(slug)
        : role === "authority"
          ? "/dashboard"
          : "/admin/dashboard";
  const from = (location.state as { from?: Location } | undefined)?.from?.pathname || defaultRedirect;

  const [loginError, setLoginError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setLoginError(null);
    const formData = new FormData(e.target as HTMLFormElement);
    const email = (formData.get("email") as string)?.trim()?.toLowerCase() || "";
    const password = formData.get("password") as string;
    try {
      await login(email, password);
      toast({ title: "Login successful", description: "Welcome back!" });
      navigate(from, { replace: true });
    } catch (error: any) {
      const msg = error?.message || "Invalid credentials";
      setLoginError(msg);
      toast({
        title: "Login failed",
        description: msg,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const formData = new FormData(e.target as HTMLFormElement);
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const phone = formData.get("phone") as string;
    const password = formData.get("password") as string;
    try {
      await register({ email, password, name, phone, role });
      toast({ title: "Account created", description: "Welcome!" });
      navigate(from, { replace: true });
    } catch (error: any) {
      toast({ title: "Registration failed", description: error.message || "Failed to create account", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const AuthForm = () => (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="login-email" className="text-sm font-medium text-slate-700">
          {t("login.email")}
        </Label>
        <div className="relative">
          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            id="login-email"
            name="email"
            type="email"
            placeholder="you@example.com"
            className="pl-11 h-12 rounded-xl border-2 border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            defaultValue={prefillEmail}
            required
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="login-password" className="text-sm font-medium text-slate-700">
          {t("login.password")}
        </Label>
        <div className="relative">
          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            className="pl-11 pr-12 h-12 rounded-xl border-2 border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label={showPassword ? t("login.hidePassword") : t("login.showPassword")}
          >
            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>
        {isDepartmentLogin && (
          <div className="text-xs text-slate-500 mt-1.5 space-y-1">
            <p className="flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0" />
              {t("login.defaultPassword")} <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-mono text-xs">{DEFAULT_DEPARTMENT_PASSWORD}</code>
            </p>
            {slug && (
              <p className="text-slate-500">
                {t("login.defaultEmail")} <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-mono text-xs">{getDefaultDepartmentEmail(slug)}</code>
              </p>
            )}
          </div>
        )}
      </div>
      <div className="flex items-center justify-between pt-1">
        <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
          <input type="checkbox" className="rounded border-slate-300 text-primary focus:ring-primary/20" />
          {t("login.rememberMe")}
        </label>
        <Link to="/forgot-password" className="text-sm font-medium text-primary hover:underline">
          {t("login.forgotPassword")}
        </Link>
      </div>
      <Button
        type="submit"
        className="w-full h-12 rounded-xl font-semibold text-base shadow-lg hover:shadow-xl transition-all"
        disabled={isLoading}
      >
        {isLoading ? (
          <span className="flex items-center gap-2">
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            {t("login.signingIn")}
          </span>
        ) : (
          t("login.signIn")
        )}
      </Button>
    </div>
  );

  const RegisterForm = () => (
    <div className="space-y-4">
      <div><Label className="text-slate-700">{t("login.fullName")}</Label><div className="relative mt-2"><User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" /><Input name="name" placeholder="John Doe" className="pl-11 h-11 rounded-xl border-2 border-slate-200 bg-white text-slate-900 placeholder:text-slate-400" required /></div></div>
      <div><Label className="text-slate-700">{t("login.email")}</Label><div className="relative mt-2"><Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" /><Input name="email" type="email" placeholder="you@example.com" className="pl-11 h-11 rounded-xl border-2 border-slate-200 bg-white text-slate-900 placeholder:text-slate-400" required /></div></div>
      <div><Label className="text-slate-700">{t("login.phone")}</Label><div className="relative mt-2"><Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" /><Input name="phone" type="tel" placeholder="+1 234 567 8900" className="pl-11 h-11 rounded-xl border-2 border-slate-200 bg-white text-slate-900 placeholder:text-slate-400" /></div></div>
      <div><Label className="text-slate-700">{t("login.password")}</Label><div className="relative mt-2"><Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" /><Input name="password" type={showPassword ? "text" : "password"} placeholder="••••••••" className="pl-11 pr-12 h-11 rounded-xl border-2 border-slate-200 bg-white text-slate-900 placeholder:text-slate-400" required minLength={6} /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">{showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}</button></div><p className="text-xs text-slate-500 mt-1">{t("login.minChars")}</p></div>
      <label className="flex items-start gap-2 text-sm text-slate-600"><input type="checkbox" className="rounded border-slate-300 mt-1" required /><span>{t("login.agreeTerms")} <Link to="/terms" className="text-primary hover:underline">{t("login.terms")}</Link> {t("common.and")} <Link to="/privacy" className="text-primary hover:underline">{t("login.privacy")}</Link></span></label>
      <Button type="submit" className="w-full h-11 rounded-xl font-semibold" disabled={isLoading}>{isLoading ? t("login.creating") : t("login.createAccount")}</Button>
    </div>
  );

  return (
    <div className={`min-h-screen flex flex-col lg:flex-row ${theme ? `bg-gradient-to-br ${theme.bgGradient}` : "bg-slate-50"}`}>
      {/* Left: Branding - department-specific or generic */}
      <div className={`hidden lg:flex lg:w-[45%] xl:w-1/2 flex-col justify-center px-12 xl:px-20 py-16 relative overflow-hidden ${theme ? `bg-gradient-to-br ${theme.gradient}` : "gradient-mesh bg-slate-50"}`}>
        <div className={`absolute inset-0 pointer-events-none ${theme ? theme.gradient : "bg-gradient-to-br from-primary/10 via-transparent to-accent/5"}`} aria-hidden="true" />
        <div className="relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center gap-4 mb-10"
          >
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-xl ${theme ? `bg-gradient-to-br ${theme.primary}` : "bg-primary shadow-primary/25"}`}>
              {department ? <span className="text-4xl">{department.icon}</span> : <MapPin className="w-8 h-8 text-white" />}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                {department ? department.name.replace(" Department", "") : "Civic Connect"}
              </h1>
              <p className="text-sm text-slate-600">{t("login.smartCityGovernance")}</p>
            </div>
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-2xl xl:text-3xl font-bold text-slate-900 leading-tight max-w-md"
          >
            {department
              ? t("login.manageDepartmentIssues").replace("{department}", department.name.replace(" Department", ""))
              : t("login.crowdsourcedCivic")}
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1}}
            transition={{ delay: 0.3 }}
            className="text-slate-600 mt-4 max-w-sm"
          >
            {department
              ? t("login.signInToManage")
              : t("login.reportTrackResolve")}
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="flex items-center gap-2 mt-10 text-sm text-slate-500"
          >
            <Activity className="w-4 h-4 text-primary shrink-0" />
            <span>{t("login.enterpriseGrade")}</span>
          </motion.div>
        </div>
      </div>

      {/* Right: Auth form */}
      <div className={`flex-1 flex items-center justify-center p-6 sm:p-8 lg:p-12 bg-white lg:bg-transparent min-h-[60vh] lg:min-h-screen relative`}>
        {/* Language selector - available on Login for Google Translate */}
        <div className="absolute top-4 right-4 z-10">
          <select
            value={LANGUAGES.some((l) => l.code === language) ? language : "en"}
            onChange={(e) => setLanguage(e.target.value)}
            className="notranslate h-9 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 min-w-[120px]"
            aria-label="Select language"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.name}
              </option>
            ))}
          </select>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          {/* Mobile: compact header */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${theme ? `bg-gradient-to-br ${theme.primary}` : "bg-primary"}`}>
              {department ? <span className="text-2xl">{department.icon}</span> : <MapPin className="w-6 h-6 text-white" />}
            </div>
            <div>
              <h1 className="font-bold text-lg text-slate-900">{department ? department.name.replace(" Department", "") : "Civic Connect"}</h1>
              <p className="text-xs text-slate-500">{t("login.departmentLogin")}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-8 sm:p-10 shadow-xl border border-slate-200/80">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-slate-900">
                {role === "citizen" ? t("login.title") : role === "authority" ? (department ? t("login.signIn") : t("login.departmentLogin")) : t("login.adminLogin")}
              </h2>
              <p className="text-slate-600 mt-1">
                {role === "citizen" ? t("login.subtitle") : role === "authority" ? (department ? t("login.accessDepartmentDashboard").replace("{department}", department.name) : t("login.municipalStaffSignIn")) : t("login.adminAccess")}
              </p>
            </div>

            {isAdminRegisterOnly ? (
              <>
                <h3 className="font-semibold text-slate-900 mb-4">{t("login.createAdminAccount")}</h3>
                <form onSubmit={handleRegister} className="space-y-4">
                  <div><Label className="text-slate-700">{t("login.fullName")}</Label><div className="relative mt-2"><User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" /><Input name="name" placeholder="John Doe" className="pl-11 h-11 rounded-xl border-2 border-slate-200 bg-white text-slate-900 placeholder:text-slate-400" required /></div></div>
                  <div><Label className="text-slate-700">{t("login.email")}</Label><div className="relative mt-2"><Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" /><Input name="email" type="email" placeholder="you@example.com" className="pl-11 h-11 rounded-xl border-2 border-slate-200 bg-white text-slate-900 placeholder:text-slate-400" required /></div></div>
                  <div><Label className="text-slate-700">{t("login.phone")}</Label><div className="relative mt-2"><Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" /><Input name="phone" type="tel" placeholder="+1 234 567 8900" className="pl-11 h-11 rounded-xl border-2 border-slate-200 bg-white text-slate-900 placeholder:text-slate-400" /></div></div>
                  <div><Label className="text-slate-700">{t("login.password")}</Label><div className="relative mt-2"><Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" /><Input name="password" type={showPassword ? "text" : "password"} placeholder="••••••••" className="pl-11 pr-12 h-11 rounded-xl border-2 border-slate-200 bg-white text-slate-900 placeholder:text-slate-400" required minLength={6} /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">{showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}</button></div><p className="text-xs text-slate-500 mt-1">{t("login.minChars")}</p></div>
                  <label className="flex items-start gap-2 text-sm text-slate-600"><input type="checkbox" className="rounded border-slate-300 mt-1" required /><span>{t("login.agreeTerms")} <Link to="/terms" className="text-primary hover:underline">{t("login.terms")}</Link> {t("common.and")} <Link to="/privacy" className="text-primary hover:underline">{t("login.privacy")}</Link></span></label>
                  <Button type="submit" className="w-full h-11 rounded-xl font-semibold" disabled={isLoading}>{isLoading ? t("login.creating") : t("login.createAdminAccount")}</Button>
                </form>
                <p className="text-sm text-slate-500 text-center mt-6">{t("login.alreadyHaveAccount")} <Link to="/admin-login" className="text-primary font-medium hover:underline">{t("login.signIn")}</Link></p>
              </>
            ) : role === "authority" || role === "admin" ? (
              <>
                <form onSubmit={handleLogin}><AuthForm /></form>
                {loginError && isDepartmentLogin && (
                  <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200">
                    <p className="text-sm font-medium text-amber-800 mb-2">{t("login.troubleshootingTitle")}</p>
                    <ol className="text-sm text-amber-700 space-y-1 list-decimal list-inside">
                      <li>{t("login.troubleshooting1")}</li>
                      <li>{t("login.troubleshooting2")} <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono text-xs">Department123!</code></li>
                      <li>{t("login.troubleshooting3")}</li>
                    </ol>
                  </div>
                )}
                {isDepartmentLogin && !loginError && (
                  <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex gap-3">
                      <Shield className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
                      <div className="text-sm text-slate-600">
                        <p className="font-medium text-slate-700 mb-1">{t("login.firstTimeTitle")}</p>
                        <p>{t("login.firstTimeDesc")}</p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <Tabs defaultValue="login" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6 h-12 rounded-xl bg-slate-100 p-1">
                  <TabsTrigger value="login" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">{t("nav.login")}</TabsTrigger>
                  <TabsTrigger value="register" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">{t("login.register")}</TabsTrigger>
                </TabsList>
                <TabsContent value="login"><form onSubmit={handleLogin}><AuthForm /></form></TabsContent>
                <TabsContent value="register"><form onSubmit={handleRegister}><RegisterForm /></form></TabsContent>
              </Tabs>
            )}

            {role === "citizen" && (
              <div className="mt-8 pt-6 border-t border-slate-200 space-y-2 text-center text-sm text-slate-600">
                <p>{t("login.municipalStaffQuestion")} <Link to="/department-login" className="text-primary font-medium hover:underline">{t("login.departmentLogin")}</Link></p>
                <p>{t("login.systemAdminQuestion")} <Link to="/admin-login" className="text-primary font-medium hover:underline">{t("login.adminLogin")}</Link></p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
