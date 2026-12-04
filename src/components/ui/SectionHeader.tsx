import { TextLink } from "@/components/ui/TextLink";

interface SectionHeaderProps {
  id: string;
  title: string;
  link?: { label: string; href: string };
}

export function SectionHeader({ id, title, link }: SectionHeaderProps) {
  return (
    <div
      data-reveal-group="default"
      className="relative flex items-baseline justify-between gap-6 pt-5"
    >
      <span
        aria-hidden="true"
        className="reveal-rule absolute inset-x-0 top-0 h-px bg-rule"
      />
      <h2 id={id} className="reveal text-base font-medium text-ink sm:text-lg">
        {title}
      </h2>
      {link && (
        <TextLink href={link.href} className="reveal text-base sm:text-lg">
          {link.label}
        </TextLink>
      )}
    </div>
  );
}
