import { ContactBlock } from "@/components/contact/ContactBlock";
import { LocalTime } from "@/components/contact/LocalTime";
import { TextLink } from "@/components/ui/TextLink";
import { contactPageData } from "@/content/contact/data";
import { navLabels } from "@/content/layout/nav";

export function Footer() {
  const currentYear = new Date().getFullYear();
  const { fullName } = contactPageData;

  return (
    <footer
      id="contact"
      className="relative z-10 mt-auto w-full shrink-0 scroll-mt-24 page-gutter"
    >
      <div data-reveal-group="default" className="relative page-width">
        <span
          aria-hidden="true"
          className="reveal-rule absolute inset-x-0 top-0 h-px bg-rule"
        />
        <div className="pt-10">
          <ContactBlock />
        </div>
        <LocalTime className="pt-14 pb-5 sm:pt-20" />

        <div className="relative flex items-center justify-between gap-6 pt-6 pb-[calc(1.75rem+env(safe-area-inset-bottom))] text-sm text-ink-3">
          <span
            aria-hidden="true"
            className="reveal-rule absolute inset-x-0 top-0 h-px bg-rule"
          />
          <p suppressHydrationWarning>
            © {currentYear} {fullName}
          </p>
          <div className="flex gap-6">
            <TextLink href="#top" arrow="up" className="touch-target relative">
              {navLabels.backToTop}
            </TextLink>
          </div>
        </div>
      </div>
    </footer>
  );
}
