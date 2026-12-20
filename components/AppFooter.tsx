import Link from 'next/link';
import { t } from '@/lib/i18n';

export default function AppFooter({ center = false }: { center?: boolean }) {
  return (
    <footer className="hidden border-t border-line sm:block">
      <nav
        aria-label="Legal"
        className={`mx-auto flex w-full max-w-[1400px] flex-col items-center gap-y-2 px-3 py-5 text-xs text-ink-faint sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5 sm:px-8 ${center ? 'sm:justify-center' : ''}`}
      >
        <span className={`flex flex-wrap items-center justify-center gap-x-5 gap-y-2 ${center ? '' : 'sm:justify-start'}`}>
          <span>© 2026 Klynt</span>
          <a href="mailto:hello@klynt.one" className="transition-colors hover:text-ink">hello@klynt.one</a>
        </span>
        <span className="flex items-center gap-x-5">
          <Link href="/terms" className="transition-colors hover:text-ink">{t('landing.terms')}</Link>
          <Link href="/privacy" className="transition-colors hover:text-ink">{t('landing.privacy')}</Link>
          <Link href="/security" className="transition-colors hover:text-ink">{t('landing.security')}</Link>
        </span>
      </nav>
    </footer>
  );
}
