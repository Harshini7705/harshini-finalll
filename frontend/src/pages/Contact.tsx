import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AnimatedSection, AnimatedItem } from "@/components/layout/AnimatedSection";
import {
  Mail,
  Phone,
  Send,
  Clock,
  MessageSquare,
  HelpCircle,
  ArrowRight,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";

const contactMethods = [
  {
    icon: Mail,
    title: "Email",
    value: "support@civicpulse.gov",
    description: "For general inquiries and support",
    href: "mailto:support@civicpulse.gov",
  },
  {
    icon: Phone,
    title: "Phone",
    value: "1800-CIVIC-PULSE",
    description: "Toll-free helpline",
    href: "tel:1800-CIVIC-PULSE",
  },
  {
    icon: Clock,
    title: "Response Time",
    value: "Within 24 hours",
    description: "We aim to respond quickly",
  },
];

const quickLinks = [
  { label: "How do I report an issue?", href: "/faq" },
  { label: "How do I track my issue?", href: "/faq" },
  { label: "Getting started guide", href: "/getting-started" },
];

export default function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast({ title: "Please fill all required fields", variant: "destructive" });
      return;
    }
    setSending(true);
    try {
      await new Promise((r) => setTimeout(r, 800));
      toast({ title: "Message sent successfully", description: "We'll get back to you within 24 hours." });
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch {
      toast({ title: "Failed to send message", variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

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
              <h1 className="text-4xl md:text-5xl font-display font-bold text-foreground mb-6">
                Contact Us
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground">
                Have questions about CivicPulse? Need help with an issue? We're here to help. Reach out and we'll get back to you within 24 hours.
              </p>
            </AnimatedSection>
          </div>
        </section>

        {/* Contact Cards */}
        <section className="py-12 border-t border-border">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
              {contactMethods.map((method, i) => (
                <AnimatedItem key={i}>
                  <motion.div
                    whileHover={{ y: -4 }}
                    className="glass-card rounded-xl p-6 text-center h-full"
                  >
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                      <method.icon className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="font-semibold text-foreground mb-1">
                      {method.title}
                    </h3>
                    {method.href ? (
                      <a
                        href={method.href}
                        className="text-primary hover:underline font-medium"
                      >
                        {method.value}
                      </a>
                    ) : (
                      <p className="text-foreground font-medium">{method.value}</p>
                    )}
                    <p className="text-sm text-muted-foreground mt-2">
                      {method.description}
                    </p>
                  </motion.div>
                </AnimatedItem>
              ))}
            </div>
          </div>
        </section>

        {/* Form + Quick Links */}
        <section className="py-20 border-t border-border">
          <div className="container mx-auto px-4">
            <div className="grid lg:grid-cols-5 gap-12 max-w-6xl mx-auto">
              {/* Form */}
              <div className="lg:col-span-3">
                <AnimatedSection>
                  <h2 className="text-2xl font-display font-bold text-foreground mb-2">
                    Send a Message
                  </h2>
                  <p className="text-muted-foreground mb-6">
                    Fill out the form below and we'll respond as soon as possible.
                  </p>
                  <motion.form
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    onSubmit={handleSubmit}
                    className="space-y-5 glass-card rounded-2xl p-6 md:p-8 border border-border/50"
                  >
                    <div className="grid sm:grid-cols-2 gap-5">
                      <div className="space-y-2">
                        <Label htmlFor="name">Name *</Label>
                        <Input
                          id="name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Your name"
                          className="bg-background/50"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email *</Label>
                        <Input
                          id="email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="bg-background/50"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="subject">Subject</Label>
                      <Input
                        id="subject"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="What is this regarding?"
                        className="bg-background/50"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="message">Message *</Label>
                      <textarea
                        id="message"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Tell us how we can help..."
                        rows={5}
                        className="flex w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={sending}
                      className="w-full gap-2"
                    >
                      {sending ? (
                        "Sending..."
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          Send Message
                        </>
                      )}
                    </Button>
                  </motion.form>
                </AnimatedSection>
              </div>

              {/* Quick Help */}
              <div className="lg:col-span-2">
                <AnimatedSection>
                  <div className="glass-card rounded-2xl p-6 border border-border/50 sticky top-24">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <HelpCircle className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground">
                          Quick Help
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          Common questions answered
                        </p>
                      </div>
                    </div>
                    <ul className="space-y-3">
                      {quickLinks.map((link, i) => (
                        <li key={i}>
                          <Link
                            to={link.href}
                            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors group"
                          >
                            <MessageSquare className="w-4 h-4 shrink-0" />
                            {link.label}
                            <ArrowRight className="w-3.5 h-3.5 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link to="/faq" className="mt-6 block">
                      <Button variant="outline" size="sm" className="w-full gap-2">
                        View All FAQs
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </Link>
                  </div>
                </AnimatedSection>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
