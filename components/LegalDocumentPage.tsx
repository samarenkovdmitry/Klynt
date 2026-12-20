import type { ReactNode } from "react";
import Link from "next/link";
import { logoSrc } from "@/lib/market";
import { t } from "@/lib/i18n";
import { LegalToc } from "./LegalToc";
const CONTENT_CONTAINER_CLASS = "mx-auto w-full max-w-[1040px]";
const CHROME_CONTAINER_CLASS = "mx-auto w-full max-w-6xl";

export type LegalSectionNav = {
  id: string;
  title: string;
};

type LegalDocumentPageProps = {
  title: string;
  lastUpdated: string;
  sections: LegalSectionNav[];
  children: ReactNode;
};

export function LegalDocumentPage({
  title,
  lastUpdated,
  sections,
  children,
}: LegalDocumentPageProps) {
  return (
    <div className="tasa-root" style={{ fontFamily: "'TASA Explorer', var(--font-switzer), system-ui, sans-serif", letterSpacing: '-0.01em' }}>
      <header className="sticky top-0 z-20 border-b border-line-soft bg-white/85 backdrop-blur-md">
        <div className={`${CHROME_CONTAINER_CLASS} flex items-center justify-between px-6 py-4`}>
          <Link href="/" aria-label="Klynt home">
            <img src={logoSrc()} alt="Klynt" className="h-6 w-auto" />
          </Link>
          <nav className="flex items-center gap-3">
            <Link
              href="/login"
              className="inline-flex min-h-10 items-center rounded-full px-4 text-sm font-medium text-ink-secondary transition hover:bg-black/5 hover:text-ink"
            >
              {t('landing.login')}
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-10 items-center rounded-full bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)] shadow-sm transition duration-200 active:scale-[0.98] hover:bg-[var(--accent-hover)] hover:shadow"
            >
              {t('landing.signup')}
            </Link>
          </nav>
        </div>
      </header>
      <main className="min-h-[calc(100dvh-68px)] bg-white px-4 pb-12 pt-6 text-ink md:px-6 md:pt-10">
        <div className={CONTENT_CONTAINER_CLASS}>
          <div className="grid min-w-0 gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[240px_minmax(0,1fr)]">
            <aside className="hidden min-w-0 lg:block lg:sticky lg:top-[88px] lg:self-start">
              <nav aria-label={t('legal.toc')} className="flex flex-col gap-0.5">
                <LegalToc sections={sections} />
              </nav>
            </aside>

            <article className="min-w-0">
              <header className="border-b border-line-soft pb-6">
                <h1 className="text-[32px] font-bold leading-[1.1] tracking-[-0.02em] text-ink md:text-[40px] md:leading-[1.05]">
                  {title}
                </h1>
                <p className="mt-3 text-[14px] text-ink-faint">
                  {t('legal.updated')}: {lastUpdated}
                </p>
              </header>

              <details className="mt-8 rounded-card bg-fill-soft px-4 py-3 lg:hidden">
                <summary className="cursor-pointer select-none text-sm font-medium text-ink-secondary">
                  {t('legal.toc')}
                </summary>
                <nav aria-label={t('legal.toc')} className="mt-3 flex flex-col gap-0.5">
                  <LegalToc sections={sections} />
                </nav>
              </details>

              <div className="legal-prose mt-8 max-w-[70ch] space-y-10 text-[15px] leading-7 text-ink-secondary md:text-[16px]">
                {children}
              </div>
            </article>
          </div>
        </div>
      </main>
      <footer className="border-t border-line-soft bg-white py-5">
        <div className={`${CHROME_CONTAINER_CLASS} flex flex-col items-center justify-center gap-3 px-6 text-xs text-ink-faint md:flex-row md:gap-6`}>
          <p>© Klynt</p>
          <div className="flex items-center gap-5">
            <a href="mailto:hello@klynt.one" className="transition-colors hover:text-ink">hello@klynt.one</a>
            <Link href="/terms" className="transition-colors hover:text-ink">{t('landing.terms')}</Link>
            <Link href="/privacy" className="transition-colors hover:text-ink">{t('landing.privacy')}</Link>
            <Link href="/security" className="transition-colors hover:text-ink">{t('landing.security')}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function LegalSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink md:text-[22px]">
        {title}
      </h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}
