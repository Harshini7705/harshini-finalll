import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

/**
 * Google Translate via cookie + reload. All content is English; when user selects a language,
 * we set the googtrans cookie and reload - Google Translate applies translation on load.
 */
export type Language = string;

type I18nContextValue = {
  language: Language;
  setLanguage: (lang: string) => void;
  t: (key: string) => string;
};

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

function setGoogTransCookie(lang: string) {
  const value = lang === "en" ? "" : `/en/${lang}`;
  document.cookie = `googtrans=${value}; path=/; max-age=86400`; // 24h
}

function getLanguageFromCookie(): string {
  const match = document.cookie.match(/googtrans=\/en\/([^;]+)/);
  return match ? match[1] : "en";
}

// English only - Google Translate translates the rendered page on reload
const translations: Record<string, string> = {
  "nav.home": "Home",
  "nav.about": "About",
  "nav.gettingStarted": "Getting Started",
  "nav.features": "Features",
  "nav.contact": "Contact",
  "nav.faq": "FAQ",
  "nav.viewIssues": "View Issues",
  "nav.reportIssue": "Report Issue",
  "nav.trackStatus": "Track Status",
  "nav.dashboard": "Dashboard",
  "nav.issueOversight": "Issue Oversight",
  "nav.issueManagement": "Issue Management",
  "nav.issueTracking": "Track & Update",
  "nav.mapView": "Map View",
  "nav.departmentIssues": "Department Issues",
  "nav.commentsAndCommunication": "Comments & Communication",
  "nav.notifications": "Notifications",
  "nav.reportsLimited": "Reports (Limited)",
  "nav.login": "Login",
  "nav.logout": "Logout",
  "nav.adminPanel": "Admin Panel",
  "nav.authorityDashboard": "Authority Dashboard",
  "header.tagline": "Report • Track • Resolve",
  "issues.title": "All Issues",
  "issues.subtitle": "Browse and support civic issues reported in your area",
  "home.hero.badge": "2,134 issues resolved this month",
  "home.hero.title": "Your Voice, Your City, Your Solution",
  "home.hero.ctaPrimary": "Report an Issue",
  "home.hero.ctaSecondary": "View All Issues",
  "home.hero.subtitle":
    "Report civic issues, track progress, and collaborate with your community to build better neighborhoods. Transparency meets action.",
  "home.map.title": "Issues Near You",
  "home.map.subtitle": "View reported issues in your area on the map",
  "home.map.button": "View All Issues",
  "home.recent.title": "Recent Reports",
  "home.recent.subtitle": "Latest civic issues reported by citizens",
  "home.recent.button": "See More",
  "home.features.title": "How It Works",
  "home.features.subtitle": "CivicPulse makes it simple to report issues and get them resolved quickly",
  "home.cta.title": "Ready to Make a Difference?",
  "home.cta.subtitle":
    "Join thousands of citizens working together to improve their communities. Your report could be the catalyst for change.",
  "home.cta.button": "Report Your First Issue",
  "home.stats.issuesReported": "Issues Reported",
  "home.stats.issuesResolved": "Issues Resolved",
  "home.stats.avgResolutionTime": "Avg. Resolution Time",
  "home.stats.activeCitizens": "Active Citizens",
  "home.stats.thisWeek": "this week",
  "home.stats.improvement": "improvement",
  "home.stats.newThisMonth": "new this month",
  "home.features.reportUnder1Min": "Report in Under 1 Minute",
  "home.features.reportUnder1MinDesc": "Quick and easy reporting with GPS auto-detection and photo upload.",
  "home.features.fullTransparency": "Full Transparency",
  "home.features.fullTransparencyDesc": "Track your issue from submission to resolution with real-time updates.",
  "home.features.directToAuthorities": "Direct to Authorities",
  "home.features.directToAuthoritiesDesc": "Issues go directly to relevant municipal departments for faster action.",
  "home.municipal.title": "Municipal Department Staff?",
  "home.municipal.subtitle": "Sign in to manage issues assigned to your department, update status, and communicate with citizens.",
  "home.municipal.departmentLogin": "Department Login",
  "map.statusLegend": "Status Legend",
  "map.newInProgress": "New / In Progress",
  "map.resolved": "Resolved",
  "map.highAlert": "High Alert",
  "map.normal": "Normal",
  "map.all": "All",
  "map.loading": "Loading map...",
  "report.steps.1": "Select Category",
  "report.steps.2": "Describe Issue",
  "report.steps.3": "Add Details",
  "report.steps.4": "Review & Submit",
  "track.title": "Track Your Issue",
  "track.subtitle": "Enter your issue ID or browse your reported issues below",
  "notFound.title": "404",
  "notFound.subtitle": "Oops! Page not found",
  "notFound.back": "Return to Home",
  "dashboard.authority.title": "Authority Dashboard",
  "dashboard.authority.subtitle": "Monitor and manage civic issues across your jurisdiction",
  "dashboard.admin.title": "Admin Analytics Dashboard",
  "dashboard.admin.subtitle": "Monitor system-wide civic issues, users, and performance",
  "login.title": "Welcome to CivicPulse",
  "login.subtitle": "Sign in to report issues and track your community",
  "login.email": "Email address",
  "login.password": "Password",
  "login.rememberMe": "Remember me",
  "login.forgotPassword": "Forgot password?",
  "login.signIn": "Sign in",
  "login.signingIn": "Signing in...",
  "login.register": "Register",
  "login.fullName": "Full Name",
  "login.phone": "Phone",
  "login.createAccount": "Create Account",
  "login.creating": "Creating...",
  "login.agreeTerms": "I agree to",
  "login.terms": "Terms",
  "login.privacy": "Privacy",
  "login.adminLogin": "Admin Login",
  "login.departmentLogin": "Department Login",
  "login.defaultPassword": "Default password:",
  "login.defaultEmail": "Default email:",
  "login.createAdminAccount": "Create Admin Account",
  "login.alreadyHaveAccount": "Already have an account?",
  "login.accessDepartmentDashboard": "Access {department} dashboard",
  "login.municipalStaffSignIn": "Municipal staff sign in",
  "login.adminAccess": "Admin access to manage the platform",
  "login.municipalStaffQuestion": "Municipal department staff?",
  "login.systemAdminQuestion": "System admin?",
  "login.minChars": "Min 6 characters",
  "login.firstTimeTitle": "First time logging in?",
  "login.firstTimeDesc":
    "Your department account must be created by an administrator. Ask your admin to run Full Setup in Admin → User Management, or create your account manually.",
  "login.troubleshootingTitle": "401 Unauthorized – Troubleshooting",
  "login.troubleshooting1": "Ensure your account exists: Admin → User Management → Full Setup",
  "login.troubleshooting2": "Use default password:",
  "login.troubleshooting3": "If you changed your password, use the new one or ask admin to reset it",
  "login.smartCityGovernance": "Smart City Governance",
  "login.manageDepartmentIssues": "Manage {department} issues",
  "login.crowdsourcedCivic": "Crowdsourced civic issue reporting for next-generation cities.",
  "login.signInToManage": "Sign in to view, update, and resolve civic issues assigned to your department.",
  "login.reportTrackResolve": "Report, track, and resolve civic issues with full transparency and real-time updates.",
  "login.enterpriseGrade": "Enterprise-grade • Real-time • Secure",
  "login.showPassword": "Show password",
  "login.hidePassword": "Hide password",
  "track.searchByIssueId": "Search by Issue ID",
  "track.searchPlaceholder": "Enter Issue ID (e.g., ISS-0001)",
  "track.trackButton": "Track Issue",
  "track.searching": "Searching...",
  "track.noIssueFound": "No issue found with ID",
  "track.yourReportedIssues": "Your Reported Issues",
  "track.noIssuesYet": "You haven't reported any issues yet.",
  "track.reportFirstIssue": "Report Your First Issue",
  "track.lastUpdate": "Last update",
  "track.reported": "Reported",
  "common.view": "View",
  "common.viewDetails": "View Details",
  "common.loading": "Loading...",
  "common.filters": "Filters",
  "common.clearAll": "Clear all",
  "common.showingOf": "Showing {count} of {total} issues",
  "common.noLocation": "No location",
  "common.category": "Category",
  "common.status": "Status",
  "common.priority": "Priority",
  "common.all": "All",
  "common.and": "and",
  "status.reported": "Reported",
  "status.verified": "Verified",
  "status.inProgress": "In Progress",
  "status.resolved": "Resolved",
  "status.pending": "Pending",
  "status.pendingApproval": "Pending Approval",
  "status.rejected": "Rejected",
  "status.assigned": "Assigned",
  "priority.low": "Low",
  "priority.medium": "Medium",
  "priority.high": "High",
  "category.roads": "Roads",
  "category.water": "Water",
  "category.electricity": "Electricity",
  "category.sanitation": "Sanitation",
  "category.streetlights": "Streetlights",
  "category.drainage": "Drainage",
  "category.parks": "Parks",
  "category.traffic": "Traffic",
  "category.environment": "Environment",
  "category.animalControl": "Animal Control",
  "issues.searchPlaceholder": "Search issues by title or location...",
  "issues.activeFilters": "Active filters:",
  "issues.noIssuesFound": "No issues found matching your criteria.",
  "issues.clearFilters": "Clear filters",
  "time.lessThanHour": "Less than an hour ago",
  "time.hoursAgo": "{count} hour{plural} ago",
  "time.daysAgo": "{count} day{plural} ago",
  "time.monthsAgo": "{count} month{plural} ago",
  "footer.tagline": "Report • Track • Resolve",
  "footer.empowering": "Empowering citizens to build better communities through transparent civic engagement.",
  "footer.quickLinks": "Quick Links",
  "footer.platform": "Platform",
  "footer.resources": "Resources",
  "footer.reportIssue": "Report Issue",
  "footer.viewIssues": "View Issues",
  "footer.trackStatus": "Track Status",
  "footer.liveDashboard": "Live Dashboard",
  "footer.departmentLogin": "Department Login",
  "footer.overview": "Overview",
  "footer.features": "Features",
  "footer.workflow": "Workflow",
  "footer.useCases": "Use Cases",
  "footer.trust": "Trust",
  "footer.contact": "Contact",
  "footer.aboutUs": "About Us",
  "footer.gettingStarted": "Getting Started",
  "footer.faqs": "FAQs",
  "footer.privacyPolicy": "Privacy Policy",
  "footer.termsOfService": "Terms of Service",
  "footer.allRightsReserved": "All rights reserved.",
  "footer.building": "Building transparent governance together.",
};

// Category labels/descriptions - manual translations to avoid Google Translate bug (తెలుగు/ఆంగ్లం as headings)
const categoryByLang: Record<string, Record<string, { label: string; desc: string }>> = {
  en: {
    roads: { label: "Roads & Potholes", desc: "Road damage, potholes, cracks" },
    water: { label: "Water Supply", desc: "Leakage, contamination, no supply" },
    electricity: { label: "Electricity", desc: "Power outage, faulty wiring" },
    sanitation: { label: "Sanitation", desc: "Garbage, waste management" },
    streetlights: { label: "Street Lights", desc: "Broken or non-functional lights" },
    drainage: { label: "Drainage", desc: "Clogged drains, flooding" },
    parks: { label: "Parks & Gardens", desc: "Maintenance, broken equipment" },
    traffic: { label: "Traffic", desc: "Traffic signals, road safety" },
    environment: { label: "Environment", desc: "Pollution, green spaces" },
    "animal control": { label: "Animal Control", desc: "Stray animals, wildlife" },
    other: { label: "Other", desc: "Other civic issues" },
  },
  te: {
    roads: { label: "రోడ్లు & గుంతలు", desc: "రోడ్డు నష్టం, గుంతలు, పగుళ్లు" },
    water: { label: "నీటి సరఫరా", desc: "లీకేజీ, కాలుష్యం, సరఫరా లేకపోవడం" },
    electricity: { label: "విద్యుత్", desc: "విద్యుత్తు అంతరాయం, వైరింగ్ లోపం" },
    sanitation: { label: "పారిశుధ్యం", desc: "చెత్త, వ్యర్థాల నిర్వహణ" },
    streetlights: { label: "వీధి దీపాలు", desc: "విరిగిన లేదా పనిచేయని లైట్లు" },
    drainage: { label: "డ్రైనేజీ", desc: "మూసుకుపోయిన మురుగు కాలువలు, వరదలు" },
    parks: { label: "పార్కులు & తోటలు", desc: "నిర్వహణ, విరిగిన పరికరాలు" },
    traffic: { label: "ట్రాఫిక్", desc: "ట్రాఫిక్ సిగ్నల్స్, రోడ్డు భద్రత" },
    environment: { label: "పర్యావరణం", desc: "కాలుష్యం, పచ్చని ప్రదేశాలు" },
    "animal control": { label: "జంతు నియంత్రణ", desc: "విచ్చలవిడి జంతువులు, వన్యప్రాణులు" },
    other: { label: "ఇతర", desc: "ఇతర పౌర సమస్యలు" },
  },
  hi: {
    roads: { label: "सड़कें और गड्ढे", desc: "सड़क क्षति, गड्ढे, दरारें" },
    water: { label: "जल आपूर्ति", desc: "रिसाव, प्रदूषण, आपूर्ति नहीं" },
    electricity: { label: "बिजली", desc: "बिजली बंद, तारों की खराबी" },
    sanitation: { label: "सफाई", desc: "कचरा, अपशिष्ट प्रबंधन" },
    streetlights: { label: "स्ट्रीट लाइट्स", desc: "टूटी या काम न करने वाली लाइटें" },
    drainage: { label: "नाली", desc: "जाम नालियाँ, बाढ़" },
    parks: { label: "पार्क और बगीचे", desc: "रखरखाव, टूटे उपकरण" },
    traffic: { label: "यातायात", desc: "ट्रैफिक सिग्नल, सड़क सुरक्षा" },
    environment: { label: "पर्यावरण", desc: "प्रदूषण, हरित स्थान" },
    "animal control": { label: "पशु नियंत्रण", desc: "आवारा जानवर, वन्यजीव" },
    other: { label: "अन्य", desc: "अन्य नागरिक समस्याएं" },
  },
};

export function getCategoryLabel(id: string, lang: string): string {
  const byLang = categoryByLang[lang] ?? categoryByLang.en;
  return byLang[id]?.label ?? categoryByLang.en[id]?.label ?? id;
}

export function getCategoryDesc(id: string, lang: string): string {
  const byLang = categoryByLang[lang] ?? categoryByLang.en;
  return byLang[id]?.desc ?? categoryByLang.en[id]?.desc ?? "";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<string>(() => {
    if (typeof window === "undefined") return "en";
    return getLanguageFromCookie() || window.localStorage.getItem("civicpulse_lang") || "en";
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const fromCookie = getLanguageFromCookie();
    const fromStorage = window.localStorage.getItem("civicpulse_lang");
    if (fromCookie && fromCookie !== "en") setLanguageState(fromCookie);
    else if (fromStorage) setLanguageState(fromStorage);
  }, []);

  const setLanguage = (lang: string) => {
    window.localStorage.setItem("civicpulse_lang", lang);
    setGoogTransCookie(lang);
    window.location.reload();
  };

  const t = (key: string) => translations[key] ?? key;

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within an I18nProvider");
  return ctx;
}
