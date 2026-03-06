import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { IssueCard } from "@/components/issues/IssueCard";
import { IssueMap } from "@/components/map/IssueMap";
import { StatCard } from "@/components/dashboard/StatCard";
import { AnimatedSection, AnimatedItem } from "@/components/layout/AnimatedSection";
import { useI18n } from "@/hooks/use-i18n";
import { issuesApi } from "@/lib/api";
import { getIssueCoordinates } from "@/lib/mapUtils";
import {
  MapPin,
  ArrowRight,
  CheckCircle2,
  Clock,
  Users,
  TrendingUp,
  Shield,
  Zap,
  Eye,
} from "lucide-react";
import { ALL_DEPARTMENTS, getDepartmentLoginPathWithEmail } from "@/lib/departments";


const getStats = (t: (k: string) => string) => [
  { title: t("home.stats.issuesReported"), value: "2,847", change: `+127 ${t("home.stats.thisWeek")}`, changeType: "neutral" as const, icon: MapPin, iconColor: "bg-primary/10 text-primary" },
  { title: t("home.stats.issuesResolved"), value: "2,134", change: `+89 ${t("home.stats.thisWeek")}`, changeType: "positive" as const, icon: CheckCircle2, iconColor: "bg-status-resolved/10 text-status-resolved" },
  { title: t("home.stats.avgResolutionTime"), value: "4.2 days", change: `-0.8 days ${t("home.stats.improvement")}`, changeType: "positive" as const, icon: Clock, iconColor: "bg-status-progress/10 text-status-progress" },
  { title: t("home.stats.activeCitizens"), value: "12,459", change: `+342 ${t("home.stats.newThisMonth")}`, changeType: "positive" as const, icon: Users, iconColor: "bg-accent/10 text-accent" },
];

const getFeatures = (t: (k: string) => string) => [
  { icon: Zap, title: t("home.features.reportUnder1Min"), description: t("home.features.reportUnder1MinDesc") },
  { icon: Eye, title: t("home.features.fullTransparency"), description: t("home.features.fullTransparencyDesc") },
  { icon: Shield, title: t("home.features.directToAuthorities"), description: t("home.features.directToAuthoritiesDesc") },
];

const Index = () => {
  const { t } = useI18n();
  const [issues, setIssues] = useState<any[]>([]);

  useEffect(() => {
    const fetchIssues = async () => {
      try {
        const data = await issuesApi.getRecent();
        setIssues(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Failed to fetch issues:", error);
        setIssues([]);
      }
    };

    fetchIssues();
  }, []);
  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero Section - Command Center Aesthetic */}
      <section className="relative overflow-hidden min-h-[85vh] flex items-center">
        <div className="absolute inset-0 gradient-mesh" />
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/5" />
        <div className="container mx-auto px-4 py-16 md:py-24 relative">
          <div className="max-w-4xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 glass-panel px-4 py-2 rounded-full text-sm font-medium mb-8"
            >
              <TrendingUp className="w-4 h-4 text-primary" />
              {t("home.hero.badge")}
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-foreground leading-tight mb-6"
            >
              {t("home.hero.title")}
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed"
            >
              {t("home.hero.subtitle")}
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-4 justify-center"
            >
              <Link to="/report">
                <Button variant="hero" size="xl" className="gap-2 shadow-lg shadow-primary/20">
                  <MapPin className="w-5 h-5" />
                  {t("home.hero.ctaPrimary")}
                </Button>
              </Link>
              <Link to="/issues">
                <Button variant="heroSecondary" size="xl" className="gap-2">
                  {t("home.hero.ctaSecondary")}
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 bg-card border-y border-border">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {getStats(t).map((stat, index) => (
              <StatCard key={index} {...stat} />
            ))}
          </div>
        </div>
      </section>

      {/* Map Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                {t("home.map.title")}
              </h2>
              <p className="text-muted-foreground mt-1">
                {t("home.map.subtitle")}
              </p>
            </div>
            <Link to="/issues">
              <Button variant="outline">
                {t("home.map.button")}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
          <IssueMap
            className="h-[400px] md:h-[500px]"
            showViewToggle
            markers={issues
              .map((issue) => {
                const coords = getIssueCoordinates(issue);
                if (!coords) return null;
                return {
                  id: issue._id,
                  lat: coords.lat,
                  lng: coords.lng,
                status: (issue.status === "pending"
                  ? "reported"
                  : issue.status === "assigned"
                    ? "assigned"
                    : issue.status === "in-progress"
                      ? "progress"
                      : issue.status === "pending_approval"
                        ? "pending_approval"
                        : issue.status === "rejected"
                          ? "rejected"
                          : issue.status) as "reported" | "verified" | "progress" | "resolved" | "pending_approval" | "rejected" | "assigned",
                title: issue.title,
                isHighPriority: issue.isHighPriority,
                redAlertAt: issue.redAlertAt,
              };
              })
              .filter((m): m is NonNullable<typeof m> => m !== null)}
          />
        </div>
      </section>

      {/* Recent Issues */}
      <section className="py-16 bg-secondary/30">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                {t("home.recent.title")}
              </h2>
              <p className="text-muted-foreground mt-1">
                {t("home.recent.subtitle")}
              </p>
            </div>
            <Link to="/issues">
              <Button variant="outline">
                {t("home.recent.button")}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(issues.length > 0 ? issues.slice(0, 6) : []).map((issue) => (
              <IssueCard
                key={issue._id}
                id={issue._id}
                title={issue.title}
                category={issue.category}
                location={issue.location?.address || issue.location || "No location"}
                status={
                  issue.status === "pending" ? "reported" :
                  issue.status === "in-progress" ? "progress" :
                  issue.status === "pending_approval" ? "pending_approval" :
                  issue.status === "rejected" ? "rejected" :
                  (issue.status as "reported" | "verified" | "progress" | "resolved")
                }
                priority={issue.priority || "medium"}
                upvotes={issue.upvotes || 0}
                comments={0}
                createdAt={issue.createdAt ? new Date(issue.createdAt).toLocaleDateString() : ""}
                imageUrl={issue.images?.[0] || "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=400&h=300&fit=crop"}
                issueId={issue.issueId}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Features Section - Scroll storytelling */}
      <section className="py-20 border-t border-border">
        <div className="container mx-auto px-4">
          <AnimatedSection className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground mb-4">
              {t("home.features.title")}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t("home.features.subtitle")}
            </p>
          </AnimatedSection>
          <div className="grid md:grid-cols-3 gap-8">
            {getFeatures(t).map((feature, index) => (
              <AnimatedItem key={index}>
                <motion.div
                  whileHover={{ y: -4, scale: 1.02 }}
                  className="text-center p-6 rounded-xl enterprise-card"
                >
                  <div className="w-14 h-14 mx-auto bg-primary/10 rounded-xl flex items-center justify-center mb-4">
                    <feature.icon className="w-7 h-7 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
                </motion.div>
              </AnimatedItem>
            ))}
          </div>
        </div>
      </section>

      {/* Municipal Staff / Department Login */}
      <section className="py-12 bg-card border-t border-border">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center p-8 rounded-2xl border border-border bg-background/50">
            <h2 className="text-xl font-bold text-foreground mb-2">{t("home.municipal.title")}</h2>
            <p className="text-muted-foreground mb-6">
              {t("home.municipal.subtitle")}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/department-login">
                <Button variant="outline" size="lg" className="gap-2">
                  <Shield className="w-5 h-5" />
                  {t("home.municipal.departmentLogin")}
                </Button>
              </Link>
              <div className="flex flex-wrap justify-center gap-2 mt-2">
                {ALL_DEPARTMENTS.map((d) => (
                  <Link key={d.slug} to={getDepartmentLoginPathWithEmail(d.slug)}>
                    <Button variant="ghost" size="sm" className="gap-1.5 h-9">
                      <span>{d.icon}</span>
                      {d.name.replace(" Department", "")}
                    </Button>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-primary">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-primary-foreground mb-4">
            {t("home.cta.title")}
          </h2>
          <p className="text-primary-foreground/80 mb-8 max-w-xl mx-auto">
            {t("home.cta.subtitle")}
          </p>
          <Link to="/report">
            <Button variant="heroSecondary" size="xl">
              {t("home.cta.button")}
              <ArrowRight className="w-5 h-5" />
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Index;
