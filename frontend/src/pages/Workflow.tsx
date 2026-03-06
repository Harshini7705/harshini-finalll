import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { AnimatedSection, AnimatedItem } from "@/components/layout/AnimatedSection";
import { FileText, Building2, Shield, CheckCircle2, XCircle, ArrowRight } from "lucide-react";

const steps = [
  { icon: FileText, title: "Citizen Reports", desc: "Issue with location, photos, category" },
  { icon: Building2, title: "Authority Reviews", desc: "Assigns department, sets budget" },
  { icon: Shield, title: "Budget Decision", desc: "Low/Medium: proceed. High: admin approval" },
  { icon: CheckCircle2, title: "Admin Approves", desc: "Authority proceeds" },
  { icon: XCircle, title: "Admin Rejects", desc: "Notify citizen & authority. Re-submit or close" },
];

export default function Workflow() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <section className="relative overflow-hidden py-24 md:py-32">
          <div className="absolute inset-0 gradient-hero opacity-50" />
          <div className="container mx-auto px-4 relative">
            <AnimatedSection className="max-w-3xl">
              <h1 className="text-4xl md:text-5xl font-display font-bold text-foreground mb-6">Architecture & Workflow</h1>
              <p className="text-xl text-muted-foreground">End-to-end lifecycle from report to resolution.</p>
            </AnimatedSection>
          </div>
        </section>
        <section className="py-20 border-t border-border">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl font-display font-bold text-center mb-12">Budget-Based Workflow</h2>
            <div className="max-w-3xl mx-auto space-y-6">
              {steps.map((step, i) => (
                <AnimatedItem key={i}>
                  <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
                    className="flex gap-4 items-start p-6 rounded-xl border border-border bg-card/50">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                      <step.icon className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{step.title}</h3>
                      <p className="text-sm text-muted-foreground mt-1">{step.desc}</p>
                    </div>
                    {i < steps.length - 1 && <ArrowRight className="w-5 h-5 text-muted-foreground shrink-0 ml-auto hidden md:block" />}
                  </motion.div>
                </AnimatedItem>
              ))}
            </div>
          </div>
        </section>
        <section className="py-16 border-t border-border text-center">
          <Link to="/contact"><Button size="lg">Get in Touch</Button></Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
