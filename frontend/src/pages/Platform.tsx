import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { AnimatedSection, AnimatedItem } from "@/components/layout/AnimatedSection";
import {
  MapPin,
  Shield,
  Zap,
  BarChart3,
  Users,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

const capabilities = [
  { icon: MapPin, title: "Location Intelligence", desc: "GPS-precise reporting with map visualization" },
  { icon: Shield, title: "Budget Workflow", desc: "Approval gates for high-value civic projects" },
  { icon: Zap, title: "Real-time Updates", desc: "Status tracking and notifications" },
  { icon: BarChart3, title: "Analytics & Reports", desc: "Resolution metrics and trends" },
  { icon: Users, title: "Role-based Access", desc: "Citizen, Authority, Admin workflows" },
];

export default function Platform() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <section className="relative overflow-hidden py-24 md:py-32">
          <div className="absolute inset-0 gradient-hero opacity-50" />
          <div className="container mx-auto px-4 relative">
            <AnimatedSection className="max-w-3xl">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-foreground mb-6">
                Platform Overview
              </h1>
              <p className="text-xl text-muted-foreground mb-8">
                A complete civic issue reporting and resolution system designed for municipal governance.
              </p>
              <Link to="/features">
                <Button size="lg" className="gap-2">
                  Explore Features
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </AnimatedSection>
          </div>
        </section>

        <section className="py-20 border-t border-border">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl md:text-3xl font-display font-bold text-center mb-12">
              System Capabilities
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {capabilities.map((cap, i) => (
                <AnimatedItem key={i}>
                  <motion.div
                    whileHover={{ scale: 1.02, y: -4 }}
                    className="enterprise-card group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                      <cap.icon className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="font-semibold text-foreground mb-2">{cap.title}</h3>
                    <p className="text-sm text-muted-foreground">{cap.desc}</p>
                  </motion.div>
                </AnimatedItem>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 bg-card/50 border-t border-border">
          <div className="container mx-auto px-4 text-center">
            <AnimatedSection>
              <CheckCircle2 className="w-16 h-16 text-primary mx-auto mb-6" />
              <h2 className="text-2xl md:text-3xl font-display font-bold mb-4">
                Built for Scale
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto mb-8">
                Enterprise-grade architecture with role-based access, audit trails, and SLA tracking.
              </p>
              <Link to="/workflow">
                <Button variant="outline" size="lg">
                  View Workflow
                </Button>
              </Link>
            </AnimatedSection>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
