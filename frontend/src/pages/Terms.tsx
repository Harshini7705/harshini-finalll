import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function Terms() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-12 max-w-3xl">
        <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8">
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
        <h1 className="text-3xl font-bold text-foreground mb-6">Terms of Service</h1>
        <p className="text-muted-foreground mb-4">Last updated: February 2025</p>
        <div className="prose prose-slate dark:prose-invert max-w-none space-y-6 text-muted-foreground">
          <p>
            By using CivicPulse, you agree to these Terms of Service. Please read them carefully.
          </p>
          <h2 className="text-xl font-semibold text-foreground">1. Acceptance of Terms</h2>
          <p>
            By accessing or using the CivicPulse platform, you agree to be bound by these terms. If you do not agree, please do not use our services.
          </p>
          <h2 className="text-xl font-semibold text-foreground">2. Use of Service</h2>
          <p>
            CivicPulse is a civic issue reporting platform. You agree to use it only for lawful purposes and to report genuine civic issues. You must not submit false, misleading, or malicious reports.
          </p>
          <h2 className="text-xl font-semibold text-foreground">3. User Accounts</h2>
          <p>
            You are responsible for maintaining the confidentiality of your account credentials. You must provide accurate information when registering.
          </p>
          <h2 className="text-xl font-semibold text-foreground">4. Content and Conduct</h2>
          <p>
            You retain ownership of content you submit. By submitting content, you grant CivicPulse a license to use, display, and process it for the purpose of operating the platform and resolving reported issues.
          </p>
          <h2 className="text-xl font-semibold text-foreground">5. Contact</h2>
          <p>
            For questions about these terms, contact us at support@civicpulse.gov.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
