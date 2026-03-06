import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { AnimatedSection } from "@/components/layout/AnimatedSection";
import { Shield, Lock, FileCheck } from "lucide-react";

export default function Trust() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <section className="relative overflow-hidden py-24 md:py-32">
          <div className="absolute inset-0 gradient-hero opacity-50" />
          <div className="container mx-auto px-4 relative">
            <AnimatedSection className="max-w-3xl">
              <h1 className="text-4xl md:text-5xl font-display font-bold text-foreground mb-6">
                Trust & Reliability
              </h1>
              <p className="text-xl text-muted-foreground">
                Enterprise-grade civic technology built for transparency and accountability.
              </p>
            </AnimatedSection>
          </div>
        </section>

        <section className="py-20 border-t border-border">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-3 gap-8">
              <AnimatedSection>
                <div className="glass-card rounded-xl p-6 h-full">
                  <Shield className="w-12 h-12 text-primary mb-4" />
                  <h3 className="font-semibold text-lg mb-2">Transparent Workflow</h3>
                  <p className="text-muted-foreground text-sm">
                    Full status history and audit trail for every issue.
                  </p>
                </div>
              </AnimatedSection>
              <AnimatedSection>
                <div className="glass-card rounded-xl p-6 h-full">
                  <Lock className="w-12 h-12 text-primary mb-4" />
                  <h3 className="font-semibold text-lg mb-2">Role-Based Security</h3>
                  <p className="text-muted-foreground text-sm">
                    Citizen, Authority, and Admin roles with appropriate permissions.
                  </p>
                </div>
              </AnimatedSection>
              <AnimatedSection>
                <div className="glass-card rounded-xl p-6 h-full">
                  <FileCheck className="w-12 h-12 text-primary mb-4" />
                  <h3 className="font-semibold text-lg mb-2">Governance Ready</h3>
                  <p className="text-muted-foreground text-sm">
                    Budget approval workflow and SLA tracking for institutional use.
                  </p>
                </div>
              </AnimatedSection>
            </div>
          </div>
        </section>

        <section className="py-16 border-t border-border text-center">
          <Link to="/about">
            <Button variant="outline" size="lg">About Us</Button>
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
