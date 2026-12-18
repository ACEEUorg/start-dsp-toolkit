import { useTranslation, useLanguage } from "../i18n/hooks";
import { Link } from "react-router";

export default function Footer() {
  const { t } = useTranslation();
  const { language } = useLanguage();

  return (
    <footer className="bg-white border-t border-gray-200 mt-auto">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <img
            src={`${import.meta.env.BASE_URL}assets/logos/eu-logo-${language}.png`}
            alt={t("footer.euLogoAlt")}
            className="h-12 w-auto"
          />
          <p className="text-sm text-gray-600 text-justify max-w-6xl">
            {t("footer.euDisclaimer")}
          </p>
          <Link
            to="/image-credits"
            className="shrink-0 rounded-lg border border-seafoam-600 px-4 py-2 text-sm font-semibold text-seafoam-700 transition-colors duration-200 hover:bg-seafoam-50"
          >
            Image Credits
          </Link>
        </div>
      </div>
    </footer>
  );
}
