/** Department theme for login & dashboard UI */
export type DepartmentTheme = {
  primary: string;
  gradient: string;
  bgGradient: string;
  accent: string;
  iconBg: string;
  pattern?: string; // CSS class for decorative pattern
};

/**
 * All 11 department categories - used for login URLs, dashboards, and admin panel
 */
export const ALL_DEPARTMENTS = [
  { id: "electricity", name: "Electricity Department", category: "Electricity", icon: "⚡", slug: "electricity" },
  { id: "water", name: "Water Supply Department", category: "Water", icon: "💧", slug: "water" },
  { id: "roads", name: "Roads Department", category: "Roads", icon: "🛣️", slug: "roads" },
  { id: "sanitation", name: "Sanitation Department", category: "Sanitation", icon: "🗑️", slug: "sanitation" },
  { id: "parks", name: "Parks & Gardens Department", category: "Parks", icon: "🌳", slug: "parks" },
  { id: "streetlights", name: "Street Lighting Department", category: "Streetlights", icon: "💡", slug: "streetlights" },
  { id: "drainage", name: "Drainage Department", category: "Drainage", icon: "🌊", slug: "drainage" },
  { id: "traffic", name: "Traffic Department", category: "Traffic", icon: "🚦", slug: "traffic" },
  { id: "environment", name: "Environment Department", category: "Environment", icon: "🌍", slug: "environment" },
  { id: "animal-control", name: "Animal Control Department", category: "Animal Control", icon: "🐕", slug: "animal-control" },
  { id: "other", name: "Other Department", category: "Other", icon: "📋", slug: "other" },
] as const;

/** Department-specific UI themes */
export const DEPARTMENT_THEMES: Record<string, DepartmentTheme> = {
  electricity: {
    primary: "from-amber-500 to-yellow-600",
    gradient: "bg-gradient-to-br from-amber-500/20 via-yellow-500/10 to-amber-600/5",
    bgGradient: "from-amber-50 via-yellow-50/80 to-amber-100/50",
    accent: "text-amber-600",
    iconBg: "bg-amber-500",
    pattern: "electricity-pattern",
  },
  water: {
    primary: "from-cyan-500 to-blue-600",
    gradient: "bg-gradient-to-br from-cyan-500/20 via-blue-500/10 to-cyan-600/5",
    bgGradient: "from-cyan-50 via-blue-50/80 to-sky-100/50",
    accent: "text-cyan-600",
    iconBg: "bg-cyan-500",
    pattern: "water-pattern",
  },
  roads: {
    primary: "from-stone-600 to-amber-700",
    gradient: "bg-gradient-to-br from-stone-500/20 via-amber-600/10 to-stone-600/5",
    bgGradient: "from-stone-50 via-amber-50/60 to-stone-100/50",
    accent: "text-stone-700",
    iconBg: "bg-stone-600",
    pattern: "roads-pattern",
  },
  sanitation: {
    primary: "from-emerald-600 to-green-700",
    gradient: "bg-gradient-to-br from-emerald-500/20 via-green-500/10 to-emerald-600/5",
    bgGradient: "from-emerald-50 via-green-50/80 to-emerald-100/50",
    accent: "text-emerald-700",
    iconBg: "bg-emerald-600",
    pattern: "sanitation-pattern",
  },
  parks: {
    primary: "from-green-500 to-emerald-600",
    gradient: "bg-gradient-to-br from-green-500/20 via-emerald-500/15 to-lime-500/10",
    bgGradient: "from-green-50 via-emerald-50/90 to-lime-50/60",
    accent: "text-green-600",
    iconBg: "bg-green-500",
    pattern: "parks-pattern",
  },
  streetlights: {
    primary: "from-yellow-400 to-amber-500",
    gradient: "bg-gradient-to-br from-yellow-400/20 via-amber-500/10 to-yellow-500/5",
    bgGradient: "from-yellow-50 via-amber-50/80 to-yellow-100/50",
    accent: "text-amber-600",
    iconBg: "bg-yellow-500",
    pattern: "streetlights-pattern",
  },
  drainage: {
    primary: "from-blue-600 to-indigo-700",
    gradient: "bg-gradient-to-br from-blue-500/20 via-indigo-500/10 to-blue-600/5",
    bgGradient: "from-blue-50 via-indigo-50/80 to-blue-100/50",
    accent: "text-blue-600",
    iconBg: "bg-blue-600",
    pattern: "drainage-pattern",
  },
  traffic: {
    primary: "from-red-500 to-orange-600",
    gradient: "bg-gradient-to-br from-red-500/20 via-orange-500/10 to-red-600/5",
    bgGradient: "from-red-50 via-orange-50/80 to-red-100/50",
    accent: "text-red-600",
    iconBg: "bg-red-500",
    pattern: "traffic-pattern",
  },
  environment: {
    primary: "from-teal-500 to-cyan-600",
    gradient: "bg-gradient-to-br from-teal-500/20 via-cyan-500/10 to-teal-600/5",
    bgGradient: "from-teal-50 via-cyan-50/80 to-teal-100/50",
    accent: "text-teal-600",
    iconBg: "bg-teal-500",
    pattern: "environment-pattern",
  },
  "animal-control": {
    primary: "from-orange-500 to-amber-600",
    gradient: "bg-gradient-to-br from-orange-500/20 via-amber-500/10 to-orange-600/5",
    bgGradient: "from-orange-50 via-amber-50/80 to-orange-100/50",
    accent: "text-orange-600",
    iconBg: "bg-orange-500",
    pattern: "animal-pattern",
  },
  other: {
    primary: "from-slate-500 to-slate-600",
    gradient: "bg-gradient-to-br from-slate-500/20 via-slate-600/10 to-slate-500/5",
    bgGradient: "from-slate-50 via-slate-100/80 to-slate-200/50",
    accent: "text-slate-600",
    iconBg: "bg-slate-500",
    pattern: "other-pattern",
  },
};

export type DepartmentSlug = (typeof ALL_DEPARTMENTS)[number]["slug"];

export const getDepartmentBySlug = (slug: string) =>
  ALL_DEPARTMENTS.find((d) => d.slug === slug);

export const getDepartmentLoginPath = (slug: string) => `/department/${slug}/login`;
export const getDepartmentDashboardPath = (slug: string) => `/department/${slug}/dashboard`;

/** Default email for department staff (used when creating users) */
export const getDefaultDepartmentEmail = (slug: string) =>
  `${slug.replace(/-/g, "")}-staff@civic.gov`;

/** Login URL with pre-filled email for admin quick access */
export const getDepartmentLoginPathWithEmail = (slug: string) =>
  `${getDepartmentLoginPath(slug)}?email=${encodeURIComponent(getDefaultDepartmentEmail(slug))}`;

/** Get department slug from department name or category (for redirect after impersonate) */
export const getSlugFromDepartmentName = (name: string): string | null => {
  const n = (name || "").toLowerCase();
  for (const d of ALL_DEPARTMENTS) {
    if (n.includes(d.category.toLowerCase()) || n.includes(d.slug.replace(/-/g, " "))) return d.slug;
  }
  return null;
};

export const getDepartmentTheme = (slug: string): DepartmentTheme =>
  DEPARTMENT_THEMES[slug] || DEPARTMENT_THEMES.other;

/** For Quick Setup - create department API payload */
export const RECOMMENDED_DEPARTMENTS_FOR_SETUP = ALL_DEPARTMENTS.map((d) => ({
  name: d.name,
  category: d.category,
  email: `${d.slug.replace("-", "")}@civic.gov`,
  description: `${d.name} - Civic issue management`,
}));
