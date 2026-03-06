import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useI18n } from "./use-i18n";

/**
 * Triggers Google Translate when language changes or on route change (SPA navigation).
 * Ensures the selected language is applied consistently across all pages.
 */
export function GoogleTranslateSync() {
  const { language } = useI18n();
  const location = useLocation();
  const lastLangRef = useRef<string | null>(null);

  const triggerTranslate = (lang: string) => {
    const el = document.querySelector("#google_translate_element .goog-te-combo") as HTMLSelectElement | null;
    if (!el || !el.options.length) return;
    const targetLang = lang;
    try {
      if (targetLang === "en") {
        // Restore original: widget replaces "en" with blank "Select Language" - trigger change twice
        el.value = "";
        el.dispatchEvent(new Event("change", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      } else if (el.value !== targetLang) {
        el.value = targetLang;
        el.dispatchEvent(new Event("change", { bubbles: true }));
      } else {
        // Same language but new content (route change) - force re-translate by toggling
        el.value = "en";
        el.dispatchEvent(new Event("change", { bubbles: true }));
        setTimeout(() => {
          el.value = targetLang;
          el.dispatchEvent(new Event("change", { bubbles: true }));
        }, 200);
      }
    } catch (_) {}
  };

  useEffect(() => {
    lastLangRef.current = language;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    const attempt = () => {
      const el = document.querySelector("#google_translate_element .goog-te-combo") as HTMLSelectElement | null;
      if (el && el.options && el.options.length > 0) {
        triggerTranslate(language);
        return true;
      }
      return false;
    };
    const t1 = setTimeout(() => {
      if (!attempt()) {
        intervalId = setInterval(() => {
          if (attempt() && intervalId) {
            clearInterval(intervalId);
            intervalId = null;
          }
        }, 200);
      }
    }, 500);
    return () => {
      clearTimeout(t1);
      if (intervalId) clearInterval(intervalId);
    };
  }, [language]);

  // Re-apply translation when route changes (new content in SPA)
  useEffect(() => {
    if (language !== "en" && lastLangRef.current === language) {
      const el = document.querySelector("#google_translate_element .goog-te-combo") as HTMLSelectElement | null;
      if (el && el.options?.length) {
        setTimeout(() => triggerTranslate(language), 400);
      }
    }
  }, [location.pathname, language]);

  return null;
}
