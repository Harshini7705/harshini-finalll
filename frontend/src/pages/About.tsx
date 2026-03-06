import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { AnimatedSection, AnimatedItem } from "@/components/layout/AnimatedSection";
import {
  MapPin,
  Eye,
  Shield,
  Target,
  Heart,
  Users,
  CheckCircle2,
  ArrowRight,
  Zap,
} from "lucide-react";

const values = [
  {
    icon: Target,
    title: "Transparency",
    description:
      "Every issue is visible. Every status update is tracked. No black boxes—citizens and authorities work with full visibility.",
  },
  {
    icon: Heart,
    title: "Community First",
    description:
      "We exist to serve neighborhoods. Your report matters. Your voice shapes how your city is maintained and improved.",
  },
  {
    icon: Shield,
    title: "Accountability",
    description:
      "Budget-based workflows ensure high-value fixes get proper approval. Authorities are accountable; citizens stay informed.",
  },
  {
    icon: Zap,
    title: "Speed",
    description:
      "Report in under a minute. Get notified in real time. Average resolution in 4.2 days—because your community can't wait.",
  },
];

const features = [
  {
    icon: MapPin,
    title: "Report Issues",
    description:
      "Citizens report civic issues—potholes, streetlight failures, sanitation problems, drainage issues—with photos and precise GPS location. Reports go directly to the relevant municipal department.",
  },
  {
    icon: Eye,
    title: "Track Progress",
    description:
      "Full transparency from submission to resolution. Track status updates, get real-time notifications, and see exactly when your issue is fixed. No more wondering what happened.",
  },
  {
    icon: Shield,
    title: "Budget-Based Workflow",
    description:
      "Low and medium budget issues are resolved directly by authorities. High-budget items require admin approval, ensuring proper governance and fiscal responsibility.",
  },
];

const stats = [
  { value: "2,847+", label: "Issues Reported" },
  { value: "2,134+", label: "Issues Resolved" },
  { value: "4.2 days", label: "Avg. Resolution Time" },
  { value: "12,459+", label: "Active Citizens" },
];

export default function About() {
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
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-foreground mb-6 leading-tight">
                About CivicPulse
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground leading-relaxed mb-8">
                CivicPulse is a crowdsourced civic issue reporting and resolution platform that connects citizens with municipal authorities. We believe every neighborhood deserves a direct line to the people who can fix it.
              </p>
              <Link to="/getting-started">
                <Button size="lg" className="gap-2">
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </AnimatedSection>
          </div>
        </section>

        {/* Mission */}
        <section className="py-20 border-t border-border bg-card/30">
          <div className="container mx-auto px-4 max-w-4xl text-center">
            <AnimatedSection>
              <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground mb-6">
                Our Mission
              </h2>
              <p className="text-lg md:text-xl text-muted-foreground leading-relaxed max-w-2xl mx-auto">
                To empower citizens to build better communities through transparent civic engagement. We bridge the gap between residents and municipal departments—making it easy to report, track, and resolve the issues that matter most.
              </p>
            </AnimatedSection>
          </div>
        </section>

        {/* Stats */}
        <section className="py-16 border-t border-border">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
              {stats.map((stat, i) => (
                <AnimatedItem key={i}>
                  <motion.div
                    whileHover={{ y: -4 }}
                    className="glass-card rounded-xl p-6 text-center"
                  >
                    <p className="text-2xl md:text-3xl font-bold text-primary">
                      {stat.value}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {stat.label}
                    </p>
                  </motion.div>
                </AnimatedItem>
              ))}
            </div>
          </div>
        </section>

        {/* What We Do */}
        <section className="py-20 border-t border-border">
          <div className="container mx-auto px-4">
            <AnimatedSection className="text-center mb-16">
              <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground mb-3">
                What We Do
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                Three pillars of civic engagement
              </p>
            </AnimatedSection>
            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {features.map((f, i) => (
                <AnimatedItem key={i}>
                  <motion.div
                    whileHover={{ y: -4, scale: 1.02 }}
                    className="glass-card rounded-2xl p-6 md:p-8 h-full border border-border/50 hover:border-primary/20 transition-colors"
                  >
                    <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-5">
                      <f.icon className="w-7 h-7 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold text-foreground mb-3">
                      {f.title}
                    </h3>
                    <p className="text-muted-foreground leading-relaxed">
                      {f.description}
                    </p>
                  </motion.div>
                </AnimatedItem>
              ))}
            </div>
          </div>
        </section>

        {/* Values */}
        <section className="py-20 border-t border-border bg-card/30">
          <div className="container mx-auto px-4">
            <AnimatedSection className="text-center mb-16">
              <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground mb-3">
                Our Values
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                What drives us every day
              </p>
            </AnimatedSection>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
              {values.map((v, i) => (
                <AnimatedItem key={i}>
                  <motion.div
                    whileHover={{ y: -4 }}
                    className="glass-card rounded-xl p-6 h-full"
                  >
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <v.icon className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="font-semibold text-foreground mb-2">
                      {v.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {v.description}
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
              <Users className="w-16 h-16 text-primary mx-auto mb-6" />
              <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground mb-4">
                Join the Community
              </h2>
              <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
                Thousands of citizens are already making a difference. Report your first issue today.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/report">
                  <Button size="lg" className="gap-2">
                    <CheckCircle2 className="w-5 h-5" />
                    Report an Issue
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button variant="outline" size="lg" className="gap-2">
                    Contact Us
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
