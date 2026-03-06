import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { AnimatedSection, AnimatedItem } from "@/components/layout/AnimatedSection";
import {
  MapPin,
  Eye,
  CheckCircle2,
  ArrowRight,
  UserPlus,
  Sparkles,
  Clock,
  Shield,
  Zap,
} from "lucide-react";

const steps = [
  {
    icon: UserPlus,
    title: "Create an Account",
    description:
      "Sign up as a citizen in under 30 seconds—no paperwork required. Municipal staff can log in with department credentials. Your account lets you report issues, track progress, and receive real-time notifications.",
    link: "/login",
    linkText: "Get Started",
    tip: "Free forever for citizens",
  },
  {
    icon: MapPin,
    title: "Report an Issue",
    description:
      "Select a category (roads, water, sanitation, streetlights, drainage, etc.), add a clear title and description, upload photos for evidence, and pin your location with one tap using GPS or by entering an address. Most reports take under a minute.",
    link: "/report",
    linkText: "Report Issue",
    tip: "Photos help authorities act faster",
  },
  {
    icon: Eye,
    title: "Track Progress",
    description:
      "Save your Issue ID (e.g., ISS-0001) or find it in your dashboard. Watch status updates in real time: Reported → Verified → In Progress → Resolved. Get notified at every step—no more wondering what happened.",
    link: "/track",
    linkText: "Track Status",
    tip: "Full transparency, always",
  },
  {
    icon: CheckCircle2,
    title: "See It Resolved",
    description:
      "Municipal authorities receive your report and work to fix it. Low and medium budget issues are resolved directly. High-budget items go through admin approval to ensure proper governance. You'll be notified when it's done.",
    link: "/issues",
    linkText: "View All Issues",
    tip: "Average resolution: 4.2 days",
  },
];

const benefits = [
  { icon: Clock, text: "Report in under 1 minute" },
  { icon: Shield, text: "Direct connection to authorities" },
  { icon: Zap, text: "Real-time status updates" },
];

export default function GettingStarted() {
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
                <Sparkles className="w-4 h-4 text-primary" />
                Simple 4-step process
              </motion.div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-foreground mb-6 leading-tight">
                Getting Started with CivicPulse
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
                CivicPulse connects you with municipal authorities to report and resolve civic issues. From potholes to streetlights—here's how to make a real difference in your community.
              </p>
              <div className="flex flex-wrap gap-4 mt-8">
                {benefits.map((b, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-2 text-sm text-muted-foreground"
                  >
                    <b.icon className="w-4 h-4 text-primary" />
                    {b.text}
                  </span>
                ))}
              </div>
            </AnimatedSection>
          </div>
        </section>

        {/* Steps */}
        <section className="py-20 border-t border-border">
          <div className="container mx-auto px-4 max-w-4xl">
            <AnimatedSection className="text-center mb-16">
              <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground mb-3">
                How It Works
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                Four simple steps from report to resolution
              </p>
            </AnimatedSection>
            <div className="space-y-8">
              {steps.map((step, index) => (
                <AnimatedItem key={index}>
                  <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-50px" }}
                    className="relative"
                  >
                    {index < steps.length - 1 && (
                      <div className="absolute left-7 top-16 bottom-0 w-0.5 bg-gradient-to-b from-primary/30 to-transparent hidden md:block" />
                    )}
                    <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-start glass-card rounded-2xl p-6 md:p-8 border border-border/50 hover:border-primary/20 transition-colors">
                      <div className="flex-shrink-0 flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 ring-2 ring-primary/20">
                        <step.icon className="w-7 h-7 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground text-sm font-bold">
                            {index + 1}
                          </span>
                          {step.tip && (
                            <span className="text-xs font-medium text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                              {step.tip}
                            </span>
                          )}
                        </div>
                        <h3 className="text-xl md:text-2xl font-semibold text-foreground mb-3">
                          {step.title}
                        </h3>
                        <p className="text-muted-foreground leading-relaxed mb-5">
                          {step.description}
                        </p>
                        <Link to={step.link}>
                          <Button variant="outline" size="sm" className="gap-2 group">
                            {step.linkText}
                            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </motion.div>
                </AnimatedItem>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-20 bg-card/50 border-t border-border">
          <div className="container mx-auto px-4 text-center">
            <AnimatedSection>
              <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground mb-4">
                Ready to Get Started?
              </h2>
              <p className="text-muted-foreground mb-8 max-w-xl mx-auto text-lg">
                Join thousands of citizens making their neighborhoods better. Your first report takes less than a minute—and could be the catalyst for change.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/report">
                  <Button size="lg" className="gap-2 shadow-lg shadow-primary/20">
                    <MapPin className="w-5 h-5" />
                    Report Your First Issue
                  </Button>
                </Link>
                <Link to="/about">
                  <Button variant="outline" size="lg" className="gap-2">
                    Learn More About Us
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
