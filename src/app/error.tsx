"use client";

import { PageTitle } from "@/components/ui/PageTitle";
import { TextLink } from "@/components/ui/TextLink";
import { errorPage } from "@/content/layout/errors";

const button = "link-underline link-internal text-ink transition-colors";

export default function RouteError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="page-width flex min-h-[60dvh] flex-col justify-end pb-16">
      <PageTitle>{errorPage.title}</PageTitle>
      <p className="mt-6 max-w-md text-lg leading-relaxed text-ink-2">
        {errorPage.text}
      </p>
      <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-base sm:text-lg">
        <button type="button" onClick={() => reset()} className={button}>
          {errorPage.retry}
        </button>
        <TextLink href="/" arrow="none">
          {errorPage.home}
        </TextLink>
      </div>
    </section>
  );
}
