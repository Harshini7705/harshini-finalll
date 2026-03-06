import { Link } from "react-router-dom";
import { MapPin, Mail, Phone, Facebook, Twitter, Linkedin } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="flex items-center justify-center w-9 h-9 bg-primary-foreground/20 rounded-lg">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-lg leading-tight">CivicPulse</span>
                <span className="text-[10px] text-primary-foreground/70 leading-tight">{t("footer.tagline")}</span>
              </div>
            </div>
            <p className="text-sm text-primary-foreground/80 leading-relaxed">
              {t("footer.empowering")}
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold mb-4">{t("footer.quickLinks")}</h4>
            <ul className="space-y-2 text-sm text-primary-foreground/80">
              <li><Link to="/report" className="hover:text-primary-foreground transition-colors">{t("footer.reportIssue")}</Link></li>
              <li><Link to="/issues" className="hover:text-primary-foreground transition-colors">{t("footer.viewIssues")}</Link></li>
              <li><Link to="/track" className="hover:text-primary-foreground transition-colors">{t("footer.trackStatus")}</Link></li>
              <li><Link to="/live" className="hover:text-primary-foreground transition-colors">{t("footer.liveDashboard")}</Link></li>
              <li><Link to="/department-login" className="hover:text-primary-foreground transition-colors">{t("footer.departmentLogin")}</Link></li>
            </ul>
          </div>

          {/* Platform */}
          <div>
            <h4 className="font-semibold mb-4">{t("footer.platform")}</h4>
            <ul className="space-y-2 text-sm text-primary-foreground/80">
              <li><Link to="/platform" className="hover:text-primary-foreground transition-colors">{t("footer.overview")}</Link></li>
              <li><Link to="/features" className="hover:text-primary-foreground transition-colors">{t("footer.features")}</Link></li>
              <li><Link to="/workflow" className="hover:text-primary-foreground transition-colors">{t("footer.workflow")}</Link></li>
              <li><Link to="/usecases" className="hover:text-primary-foreground transition-colors">{t("footer.useCases")}</Link></li>
              <li><Link to="/trust" className="hover:text-primary-foreground transition-colors">{t("footer.trust")}</Link></li>
              <li><Link to="/contact" className="hover:text-primary-foreground transition-colors">{t("footer.contact")}</Link></li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h4 className="font-semibold mb-4">{t("footer.resources")}</h4>
            <ul className="space-y-2 text-sm text-primary-foreground/80">
              <li><Link to="/about" className="hover:text-primary-foreground transition-colors">{t("footer.aboutUs")}</Link></li>
              <li><Link to="/getting-started" className="hover:text-primary-foreground transition-colors">{t("footer.gettingStarted")}</Link></li>
              <li><Link to="/faq" className="hover:text-primary-foreground transition-colors">{t("footer.faqs")}</Link></li>
              <li><Link to="/privacy" className="hover:text-primary-foreground transition-colors">{t("footer.privacyPolicy")}</Link></li>
              <li><Link to="/terms" className="hover:text-primary-foreground transition-colors">{t("footer.termsOfService")}</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-semibold mb-4">{t("footer.contact")}</h4>
            <ul className="space-y-3 text-sm text-primary-foreground/80">
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                support@civicpulse.gov
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4" />
                1800-CIVIC-PULSE
              </li>
            </ul>
            <div className="flex gap-3 mt-4">
              <a href="#" className="p-2 bg-primary-foreground/10 rounded-lg hover:bg-primary-foreground/20 transition-colors">
                <Facebook className="w-4 h-4" />
              </a>
              <a href="#" className="p-2 bg-primary-foreground/10 rounded-lg hover:bg-primary-foreground/20 transition-colors">
                <Twitter className="w-4 h-4" />
              </a>
              <a href="#" className="p-2 bg-primary-foreground/10 rounded-lg hover:bg-primary-foreground/20 transition-colors">
                <Linkedin className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-primary-foreground/20 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-primary-foreground/60">
          <p>© 2025 CivicPulse. {t("footer.allRightsReserved")}</p>
          <p>{t("footer.building")}</p>
        </div>
      </div>
    </footer>
  );
}
