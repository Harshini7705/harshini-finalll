import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function Privacy() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-12 max-w-3xl">
        <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8">
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
        <h1 className="text-3xl font-bold text-foreground mb-6">Privacy Policy</h1>
        <p className="text-muted-foreground mb-4">Last updated: February 2025</p>
        <div className="prose prose-slate dark:prose-invert max-w-none space-y-6 text-muted-foreground">
          <p>
            CivicPulse is committed to protecting your privacy. This policy explains how we collect, use, and safeguard your information.
          </p>
          <h2 className="text-xl font-semibold text-foreground">1. Information We Collect</h2>
          <p>
            We collect information you provide when registering (name, email, phone) and when reporting issues (location, photos, descriptions). We also collect usage data to improve our services.
          </p>
          <h2 className="text-xl font-semibold text-foreground">2. How We Use Your Information</h2>
          <p>
            Your information is used to operate the platform, process reports, communicate with you about your issues, and improve our services. We do not sell your personal data.
          </p>
          <h2 className="text-xl font-semibold text-foreground">3. Data Sharing</h2>
          <p>
            Issue reports and related information may be shared with municipal authorities and departments for resolution purposes. We share only what is necessary to address reported issues.
          </p>
          <h2 className="text-xl font-semibold text-foreground">4. Data Security</h2>
          <p>
            We implement appropriate security measures to protect your data. Passwords are hashed and stored securely.
          </p>
          <h2 className="text-xl font-semibold text-foreground">5. Contact</h2>
          <p>
            For privacy-related inquiries, contact support@civicpulse.gov.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
