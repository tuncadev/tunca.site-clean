import { ProjectEnquiryPage } from "./project-enquiry-page";
import { AboutPage } from "@/components/sections/about-page";
import { ApproachPage } from "@/components/sections/approach-page";
import { CapabilitiesPage } from "@/components/sections/capabilities-page";
import { ContactPage } from "@/components/sections/contact-page";
import { IndependentWorkPage } from "@/components/sections/independent-work-page";
import { InsightsPage } from "@/components/sections/insights-page";
import type { AdditionalWorkspacePageId } from "@/content/pages";
import type { AppLocale } from "@/i18n/routing";

type WorkspacePageContentProps = {
  locale: AppLocale;
  pageId: AdditionalWorkspacePageId;
};

export function WorkspacePageContent({ locale, pageId }: WorkspacePageContentProps) {
  switch (pageId) {
    case "capabilities":
      return <CapabilitiesPage locale={locale} />;
    case "approach":
      return <ApproachPage locale={locale} />;
    case "independent-work":
      return <IndependentWorkPage locale={locale} />;
    case "insights":
      return <InsightsPage locale={locale} />;
    case "about":
      return <AboutPage locale={locale} />;
    case "discuss-project":
      return <ProjectEnquiryPage locale={locale} />;
    case "contact":
      return <ContactPage locale={locale} />;
  }
}
