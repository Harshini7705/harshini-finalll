import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { AnimatedSection, AnimatedItem } from "@/components/layout/AnimatedSection";
import {
  FileText,
  Bell,
  MapPin,
  DollarSign,
  MessageSquare,
  BarChart3,
  ArrowRight,
  Zap,
  Shield,
  Users,
  Camera,
} from "lucide-react";

const features = [
  {
    icon: FileText,
    title: "Issue Reporting",
    desc: "Submit with title, description, category, photos, and GPS location",
    detail:
      "Choose from 10+ categories including roads, water, sanitation, streetlights, and drainage. Add multiple photos, precise location via GPS or address, and a clear description. Most reports take under a minute.",
  },
  {
    icon: Bell,
    title: "Real-time Notifications",
    desc: "Alerts for status changes, comments, and approvals",
    detail:
      "Get notified the moment your issue is verified, assigned, or resolved. Never miss an update—push-style notifications keep you in the loop without checking the app.",
  },
  {
    icon: MapPin,
    title: "Interactive Map View",
    desc: "Visualize issues by location with Leaflet maps",
    detail:
      "See all reported issues on an interactive map. Filter by category, status, or area. Understand the civic landscape of your neighborhood at a glance.",
  },
  {
    icon: DollarSign,
    title: "Budget-Based Workflow",
    desc: "Low/Medium: direct resolution. High: admin approval required",
    detail:
      "Low and medium budget issues are resolved directly by authorities. High-budget items require admin approval, ensuring proper governance and fiscal responsibility for larger projects.",
  },
  {
    icon: MessageSquare,
    title: "Comments & Communication",
    desc: "Citizen-authority communication on each issue",
    detail:
      "Ask questions, provide updates, or clarify details. Authorities can respond directly. Full conversation history is preserved for transparency.",
  },
  {
    icon: BarChart3,
    title: "Analytics & Reports",
    desc: "Resolution time, trends, heatmaps, and reports",
    detail:
      "Admins and authorities get insights into resolution times, category trends, geographic heatmaps, and monthly reports. Data-driven decisions for better civic management.",
  },
];

const useCases = [
  {
    icon: Camera,
    title: "Citizens",
    desc: "Report potholes, broken streetlights, sanitation issues, and more. Track progress and get notified when it's fixed.",
  },
  {
    icon: Users,
    title: "Municipal Departments",
    desc: "Receive, assign, and resolve issues. Update status, communicate with citizens, and manage workload efficiently.",
  },
  {
    icon: Shield,
    title: "Admins",
    desc: "Oversee the platform, approve high-budget resolutions, manage users and departments, and access analytics.",
  },
];

export default function Features() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden py-24 md:py-32">
          <div className="absolute inset-0 gradient-hero opacity-50" />
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
          <div className="container mx-auto px-4 relative">
            <AnimatedSection className="max-w-3xl">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-2 glass-panel px-4 py-2 rounded-full text-sm font-medium mb-6"
              >
                <Zap className="w-4 h-4 text-primary" />
                Built for transparency
              </motion.div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-foreground mb-6 leading-tight">
                Core Features
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
                Intelligent civic issue management with full lifecycle tracking. From report to resolution—every step is visible, accountable, and fast.
              </p>
            </AnimatedSection>
          </div>
        </section>

        {/* Features Grid */}
        <section className="py-20 border-t border-border">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {features.map((f, i) => (
                <AnimatedItem key={i}>
                  <motion.div
                    whileHover={{ y: -6, scale: 1.02 }}
                    className="glass-card rounded-2xl p-6 md:p-8 h-full border border-border/50 hover:border-primary/20 transition-colors group"
                  >
                    <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-5 group-hover:bg-primary/20 transition-colors">
                      <f.icon className="w-7 h-7 text-primary" />
                    </div>
                    <h3 className="font-semibold text-lg text-foreground mb-2">
                      {f.title}
                    </h3>
                    <p className="text-sm font-medium text-primary/80 mb-3">
                      {f.desc}
                    </p>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {f.detail}
                    </p>
                  </motion.div>
                </AnimatedItem>
              ))}
            </div>
          </div>
        </section>

        {/* Use Cases */}
        <section className="py-20 border-t border-border bg-card/30">
          <div className="container mx-auto px-4">
            <AnimatedSection className="text-center mb-16">
              <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground mb-3">
                Built for Everyone
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                Citizens, municipal staff, and admins—each role has the tools they need
              </p>
            </AnimatedSection>
            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {useCases.map((uc, i) => (
                <AnimatedItem key={i}>
                  <motion.div
                    whileHover={{ y: -4 }}
                    className="glass-card rounded-2xl p-6 md:p-8 text-center h-full"
                  >
                    <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                      <uc.icon className="w-7 h-7 text-primary" />
                    </div>
                    <h3 className="font-semibold text-lg text-foreground mb-3">
                      {uc.title}
                    </h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {uc.desc}
                    </p>
                  </motion.div>
                </AnimatedItem>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-20 border-t border-border">
          <div className="container mx-auto px-4 text-center">
            <AnimatedSection>
              <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground mb-4">
                See It in Action
              </h2>
              <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
                View the live dashboard to see real-time civic issues and resolution stats.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/live">
                  <Button size="lg" className="gap-2">
                    View Live Dashboard
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link to="/getting-started">
                  <Button variant="outline" size="lg" className="gap-2">
                    Get Started
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </AnimatedSection>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
