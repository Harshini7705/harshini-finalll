import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { AnimatedSection, AnimatedItem } from "@/components/layout/AnimatedSection";
import { Building2, User, Shield, ArrowRight } from "lucide-react";

const useCases = [
  { icon: User, title: "Citizens", desc: "Report issues. Track status. Get notified when resolved." },
  { icon: Building2, title: "Authorities", desc: "Assign, set budget, request approval for high-cost work." },
  { icon: Shield, title: "Admins", desc: "Approve high-budget projects. Oversee metrics." },
];

export default function UseCases() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <section className="relative overflow-hidden py-24 md:py-32">
          <div className="absolute inset-0 gradient-hero opacity-50" />
          <div className="container mx-auto px-4 relative">
            <AnimatedSection className="max-w-3xl">
              <h1 className="text-4xl md:text-5xl font-display font-bold text-foreground mb-6">Use Cases</h1>
              <p className="text-xl text-muted-foreground">Built for real-world governance workflows.</p>
            </AnimatedSection>
          </div>
        </section>
        <section className="py-20 border-t border-border">
          <div className="container mx-auto px-4">
            <div className="space-y-12">
              {useCases.map((uc, i) => (
                <AnimatedItem key={i}>
                  <motion.div whileHover={{ x: 8 }} className="flex gap-6 p-8 rounded-xl border border-border hover:border-primary/30 transition-colors">
                    <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
                      <uc.icon className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-foreground mb-2">{uc.title}</h3>
                      <p className="text-muted-foreground">{uc.desc}</p>
                    </div>
                  </motion.div>
                </AnimatedItem>
              ))}
            </div>
          </div>
        </section>
        <section className="py-16 border-t border-border text-center">
          <Link to="/workflow"><Button size="lg" className="gap-2">See Workflow <ArrowRight className="w-4 h-4" /></Button></Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
