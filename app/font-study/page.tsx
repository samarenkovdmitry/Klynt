import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Klynt — Display type studies',
  robots: { index: false, follow: false },
}

// Fonts via <link> (same as /fonts) — next/font fetches at build time and a
// stalled download blocks dev-server compilation of the whole app.
const FONTS = [
  { name: 'Instrument Sans', tag: 'текущий — контрольный', weight: 600, family: "'Instrument Sans'" },
  { name: 'Satoshi', tag: 'Fontshare · аккуратный геометричный — преемник Instrument', weight: 500, family: "'Satoshi'" },
  { name: 'Switzer', tag: 'Fontshare · неогротеск, ближе к Suisse по духу', weight: 600, family: "'Switzer'" },
  { name: 'General Sans', tag: 'Fontshare · сдержанный, уже смотрели в UI на /fonts', weight: 600, family: "'General Sans'" },
  { name: 'Supreme', tag: 'Fontshare · собранный технический гротеск', weight: 600, family: "'Supreme'" },
  { name: 'Cabinet Grotesk', tag: 'Fontshare · характернее, с играющими деталями', weight: 700, family: "'Cabinet Grotesk'" },
  { name: 'Clash Display', tag: 'Fontshare · дисплейный, выразительный — смелый полюс', weight: 600, family: "'Clash Display'" },
]

export default function FontStudyPage() {
  return (
    <main className="min-h-screen bg-white py-12 text-ink">
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@500;600;700&display=swap"
      />
      <link
        rel="stylesheet"
        href="https://api.fontshare.com/v2/css?f[]=satoshi@500,700&f[]=switzer@500,600&f[]=general-sans@500,600&f[]=supreme@500,600&f[]=cabinet-grotesk@700&f[]=clash-display@500,600&display=swap"
      />

      <header className="mx-auto flex max-w-5xl items-baseline gap-4 px-6">
        <h1 className="text-xl font-semibold tracking-tight">Klynt / Display type</h1>
        <p className="text-[13px] text-ink-faint">Same headline, same layout — only the face changes. All at weight 600 (Unbounded 500).</p>
      </header>

      {FONTS.map((f) => (
        <section key={f.name} className="mx-auto mt-14 max-w-5xl border-t border-line px-6 pt-10">
          <div className="flex items-baseline gap-3">
            <h2 className="text-[15px] font-semibold">{f.name}</h2>
            <span className="text-[13px] text-ink-faint">{f.tag}</span>
          </div>
          <div style={{ fontFamily: `${f.family}, var(--font-switzer), sans-serif` }} className="mt-6">
            <p style={{ fontWeight: f.weight, letterSpacing: '-0.03em' }} className="text-[clamp(36px,4.4vw,60px)] leading-[1.05]">
              Know what&rsquo;s agreed.<br />See what&rsquo;s changed.
            </p>
            <p className="mt-5 max-w-md text-[16px] leading-relaxed text-ink-secondary">
              Klynt keeps track of project decisions across your team&rsquo;s tools — and flags changes that could put those decisions in question.
            </p>
            <p className="mt-4 flex items-center gap-2.5 text-[13px] text-ink-faint">
              <span className="font-medium text-ink">LUN-218</span>
              <span className="inline-flex items-center rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-800">Disputed</span>
              <span>Release scope · guest checkout</span>
            </p>
          </div>
        </section>
      ))}

      <footer className="mx-auto mt-16 max-w-5xl px-6 text-[13px] text-ink-faint">
        Все, кроме контрольного, — Fontshare (Indian Type Foundry): бесплатно, но качество выше среднего по Google Fonts. Suisse Intl и Neue Montreal остаются коммерческими — trial-файлы можно подключить отдельно, если бесплатный ряд не попадёт в цель.
      </footer>
    </main>
  )
}
