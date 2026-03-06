import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { AnimatedSection, AnimatedItem } from "@/components/layout/AnimatedSection";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { HelpCircle, ArrowRight, MessageSquare } from "lucide-react";

const faqCategories = [
  {
    title: "Reporting Issues",
    items: [
      {
        q: "How do I report an issue?",
        a: "Click 'Report Issue' in the navigation (or use the button on the home page), select a category (roads, water, sanitation, streetlights, etc.), add a title and description, add your location using the 'Detect' button for GPS or by typing an address, and upload at least one photo. Submit the form and you'll receive an Issue ID (e.g., ISS-0001) to track progress.",
      },
      {
        q: "What categories can I report?",
        a: "You can report issues in categories including Roads, Water, Electricity, Sanitation, Streetlights, Drainage, Parks, Traffic, Environment, and Animal Control. Choose the category that best fits your issue.",
      },
      {
        q: "Do I need to create an account to report?",
        a: "Yes. You need to sign up as a citizen to report issues. Registration is free and takes under 30 seconds. This lets us notify you when your issue is updated or resolved.",
      },
      {
        q: "Can I add photos to my report?",
        a: "Yes. Photos are required and help authorities understand the issue better. You can upload multiple photos. Clear, well-lit photos of the problem area lead to faster resolution.",
      },
    ],
  },
  {
    title: "Tracking & Status",
    items: [
      {
        q: "How do I track my issue?",
        a: "Use the 'Track Status' page and enter your Issue ID (e.g., ISS-0001), or if you're logged in, view 'Your Reported Issues' on the same page. You'll see the current status: Reported → Verified → Budget Decision (if high budget) → In Progress → Resolved. You'll also receive notifications for each update.",
      },
      {
        q: "What do the different statuses mean?",
        a: "Reported: Your issue has been submitted. Verified: An authority has confirmed the issue. In Progress: Work has started. Resolved: The issue has been fixed. For high-budget issues, you may also see Pending Approval while an admin reviews the resolution request.",
      },
      {
        q: "How long does it take to resolve an issue?",
        a: "On average, issues are resolved in about 4.2 days. Simple fixes like streetlight repairs may be faster; complex infrastructure work may take longer. You'll receive updates throughout the process.",
      },
    ],
  },
  {
    title: "Budget & Approval",
    items: [
      {
        q: "What happens with high-budget issues?",
        a: "When an authority classifies an issue as high budget, they must request admin approval before resolving it. An admin reviews the request and either approves (allowing the authority to proceed) or rejects (with a reason). You'll be notified of the decision.",
      },
      {
        q: "Who decides if an issue is high budget?",
        a: "Municipal authorities assess each issue and classify it as low, medium, or high budget based on the estimated cost of resolution. This ensures proper governance for larger civic projects.",
      },
    ],
  },
  {
    title: "Privacy & Support",
    items: [
      {
        q: "Who can see my report?",
        a: "Municipal authorities and admins can see all issues. Other citizens can see issues on the public map and issues list (without your personal contact details). Your contact information is shared only with authorities for resolution purposes.",
      },
      {
        q: "How can I get help?",
        a: "Contact us at support@civicpulse.gov or call 1800-CIVIC-PULSE. For issue-specific updates, check your notifications when logged in. You can also visit our Contact page for the contact form.",
      },
      {
        q: "I'm municipal staff. How do I access the department dashboard?",
        a: "Use the Department Login link in the footer or go to /department-login. Your account must be created by an administrator first. If you're having trouble, ask your admin to run Full Setup in Admin → User Management.",
      },
    ],
  },
];

export default function Faq() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden py-24 md:py-32">
          <div className="absolute inset-0 gradient-hero opacity-50" />
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
          <div className="container mx-auto px-4 relative">
            <AnimatedSection className="max-w-3xl mx-auto text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-6">
                <HelpCircle className="w-8 h-8 text-primary" />
              </div>
              <h1 className="text-4xl md:text-5xl font-display font-bold text-foreground mb-6">
                Frequently Asked Questions
              </h1>
              <p className="text-lg text-muted-foreground">
                Find answers to common questions about reporting issues, tracking progress, and using CivicPulse.
              </p>
            </AnimatedSection>
          </div>
        </section>

        {/* FAQ Accordions */}
        <section className="py-20 border-t border-border">
          <div className="container mx-auto px-4 max-w-3xl">
            {faqCategories.map((category, catIndex) => (
              <AnimatedItem key={catIndex}>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  className="mb-12 last:mb-0"
                >
                  <h2 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-primary" />
                    {category.title}
                  </h2>
                  <Accordion
                    type="single"
                    collapsible
                    className="w-full space-y-2"
                  >
                    {category.items.map((item, i) => (
                      <AccordionItem
                        key={i}
                        value={`${catIndex}-${i}`}
                        className="glass-card rounded-xl border border-border/50 px-4 data-[state=open]:border-primary/20 transition-colors"
                      >
                        <AccordionTrigger className="hover:no-underline py-5 text-left font-medium">
                          {item.q}
                        </AccordionTrigger>
                        <AccordionContent className="text-muted-foreground pb-5 leading-relaxed">
                          {item.a}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </motion.div>
              </AnimatedItem>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="py-20 bg-card/50 border-t border-border">
          <div className="container mx-auto px-4 text-center">
            <AnimatedSection>
              <h2 className="text-2xl font-display font-bold text-foreground mb-4">
                Still have questions?
              </h2>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                We're here to help. Reach out and we'll get back to you within 24 hours.
              </p>
              <Link to="/contact">
                <Button size="lg" className="gap-2">
                  Contact Us
                  <ArrowRight className="w-4 h-4" />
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
