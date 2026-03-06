import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/hooks/use-i18n";
import { Header } from "@/components/layout/Header";
import { StatCard } from "@/components/dashboard/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  MapPin,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Download,
  Eye,
  ClipboardList,
  MessageSquare,
  TrendingUp,
  FileText,
  ArrowRight,
} from "lucide-react";

type DashboardStat = {
  title: string;
  value: string;
  change: string;
  changeType: "positive" | "negative" | "neutral";
  icon: typeof MapPin;
  iconColor: string;
};

// Mock stats for dashboards
const stats: DashboardStat[] = [
  { title: "Total Issues", value: "2,847", change: "+127 this week", changeType: "neutral", icon: MapPin, iconColor: "bg-primary/10 text-primary" },
  { title: "Resolved", value: "2,134", change: "75% resolution rate", changeType: "positive", icon: CheckCircle2, iconColor: "bg-status-resolved/10 text-status-resolved" },
  { title: "In Progress", value: "412", change: "23 assigned today", changeType: "neutral", icon: Clock, iconColor: "bg-status-progress/10 text-status-progress" },
  { title: "Pending", value: "301", change: "48 high priority", changeType: "negative", icon: AlertTriangle, iconColor: "bg-status-verified/10 text-status-verified" },
];

export default function Dashboard() {
  const [timeFilter, setTimeFilter] = useState("7d");
  const { role } = useAuth();
  const { t } = useI18n();

  const title =
    role === "admin" ? t("dashboard.admin.title") : t("dashboard.authority.title");
  const subtitle =
    role === "admin"
      ? t("dashboard.admin.subtitle")
      : t("dashboard.authority.subtitle");

  // Authority Dashboard Layout
  if (role === "authority") {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />

        <main className="container mx-auto px-4 py-8 max-w-6xl">
          {/* Page Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-slate-900 mb-2">
              Authority Dashboard
            </h1>
            <p className="text-slate-600 text-lg">
              Monitor and manage civic issues across your jurisdiction
            </p>
          </div>

          {/* Quick Stats Section - Clean Professional Design */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card className="border-l-4 border-l-slate-700 bg-white hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <p className="text-3xl font-bold text-slate-900">2,847</p>
                <p className="text-sm text-slate-600 mt-1 font-medium">Total Issues</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-slate-600 bg-white hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <p className="text-3xl font-bold text-slate-700">301</p>
                <p className="text-sm text-slate-600 mt-1 font-medium">Pending</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-slate-600 bg-white hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <p className="text-3xl font-bold text-slate-700">412</p>
                <p className="text-sm text-slate-600 mt-1 font-medium">In Progress</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-slate-600 bg-white hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <p className="text-3xl font-bold text-slate-700">2,134</p>
                <p className="text-sm text-slate-600 mt-1 font-medium">Resolved</p>
              </CardContent>
            </Card>
          </div>

          {/* Module Cards Grid - Clean Monochromatic Design */}
          <div className="grid grid-cols-1 md:grid-cols-1 gap-6 max-w-2xl">
            {/* View Issues */}
            <Card className="group hover:shadow-lg transition-all duration-300 border border-slate-200 bg-white">
              <CardHeader className="pb-3">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-lg bg-slate-100 flex items-center justify-center">
                    <Eye className="w-7 h-7 text-slate-700" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-xl text-slate-900 mb-1">View Issues</CardTitle>
                    <CardDescription className="text-sm text-slate-600">
                      View all reported civic issues
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-slate-600 leading-relaxed">
                  Access a comprehensive list of all civic issues reported by citizens in your jurisdiction with detailed information and status tracking.
                </p>
                <Link to="/issues" className="block">
                  <Button className="w-full bg-slate-700 hover:bg-slate-800 text-white transition-colors h-11">
                    <span className="font-medium">View All Issues</span>
                    <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  // Admin Dashboard Layout
  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">{title}</h1>
            <p className="text-muted-foreground mt-1">
              {subtitle}
            </p>
          </div>
          <div className="flex gap-3">
            <Select value={timeFilter} onValueChange={setTimeFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Time period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24h">Last 24 hours</SelectItem>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline">
              <Download className="w-4 h-4" />
              Export Report
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4 md:gap-6 mb-8">
          {stats.map((stat, index) => (
            <StatCard key={index} {...stat} />
          ))}
        </div>
      </main>
    </div>
  );
}
