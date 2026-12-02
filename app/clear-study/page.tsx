'use client'

// Variant study: «All-clear» mark for empty feed states (dashboard).
// Metaphor direction: list / stack of cleared items + check disc.
// Safe to delete.

const C = { dark: '#3B1523', ice: '#A9C8DA', pink: '#E09FB4', light: '#F0EAEC' }

function Check({ cx, cy, r = 15, sw = 2.4 }: { cx: number; cy: number; r?: number; sw?: number }) {
  const k = r / 15
  const d = `M${cx - 7 * k} ${cy + 0.5 * k} ${cx - 2 * k} ${cy + 5.5 * k} ${cx + 7.5 * k} ${cy - 4.5 * k}`
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill="#fff" style={{ filter: 'drop-shadow(0 1px 3px rgba(21,26,35,0.16))' }} />
      <path d={d} stroke="#151A23" strokeWidth={sw} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  )
}

/* ---------- variants (viewBox 0 0 96 76) ---------- */

function RowStagger({ w = 72 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="10" y="8"  width="58" height="18" fill={C.ice} />
      <rect x="16" y="26" width="58" height="18" fill={C.light} />
      <rect x="22" y="44" width="58" height="18" fill={C.dark} />
      <Check cx={66} cy={52} />
    </svg>
  )
}

function RowFlush({ w = 72 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="10" y="8"  width="58" height="18" fill={C.ice} />
      <rect x="10" y="26" width="58" height="18" fill={C.light} />
      <rect x="10" y="44" width="58" height="18" fill={C.dark} />
      <Check cx={68} cy={53} />
    </svg>
  )
}

function RowBullets({ w = 72 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="10" y="8"  width="58" height="18" fill={C.ice} />
      <rect x="10" y="26" width="58" height="18" fill={C.light} />
      <rect x="10" y="44" width="58" height="18" fill={C.dark} />
      <rect x="17" y="14" width="6" height="6" fill={C.dark} />
      <rect x="17" y="32" width="6" height="6" fill={C.dark} />
      <rect x="17" y="50" width="6" height="6" fill={C.ice} />
      <Check cx={60} cy={53} />
    </svg>
  )
}

function Deck({ w = 72 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="8"  y="10" width="48" height="30" fill={C.light} />
      <rect x="18" y="18" width="48" height="30" fill={C.ice} />
      <rect x="28" y="26" width="48" height="30" fill={C.dark} />
      <Check cx={64} cy={48} />
    </svg>
  )
}

function Shrunk({ w = 72 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="10" y="8"  width="64" height="16" fill={C.ice} />
      <rect x="10" y="27" width="44" height="16" fill={C.light} />
      <rect x="10" y="46" width="26" height="16" fill={C.dark} />
      <Check cx={48} cy={54} r={14} />
    </svg>
  )
}

function OneSheet({ w = 72 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="10" y="18" width="52" height="50" fill={C.ice} />
      <rect x="18" y="10" width="52" height="50" fill={C.light} />
      <rect x="26" y="24" width="32" height="4" fill={C.ice} />
      <rect x="26" y="34" width="26" height="4" fill={C.ice} />
      <rect x="26" y="44" width="20" height="4" fill={C.ice} />
      <Check cx={62} cy={48} />
    </svg>
  )
}

function StackUp({ w = 72 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="10" y="44" width="58" height="18" fill={C.dark} />
      <rect x="16" y="26" width="58" height="18" fill={C.light} />
      <rect x="22" y="8"  width="58" height="18" fill={C.ice} />
      <Check cx={68} cy={17} />
    </svg>
  )
}

function GapFeed({ w = 72 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="10" y="10" width="58" height="16" fill={C.ice} />
      <rect x="10" y="50" width="58" height="16" fill={C.dark} />
      <Check cx={48} cy={38} />
    </svg>
  )
}

function Cluster({ w = 72 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="16" y="14" width="34" height="34" fill={C.ice} />
      <rect x="42" y="28" width="34" height="34" fill={C.dark} />
      <Check cx={62} cy={34} />
    </svg>
  )
}

/* ---------- shared bits ---------- */

const VARIANTS: { id: string; label: string; hint: string; Mark: (p: { w?: number }) => React.JSX.Element }[] = [
  { id: 'a', label: 'A · Ряды внахлёст', hint: 'текущее — строки ленты со сдвигом вправо', Mark: RowStagger },
  { id: 'b', label: 'B · Ровная лента', hint: 'строки по левому краю — строгий список', Mark: RowFlush },
  { id: 'c', label: 'C · Чекбоксы', hint: 'строки с квадратными маркерами — todo-лист', Mark: RowBullets },
  { id: 'd', label: 'D · Колода ✓ выбрано', hint: 'карточки веером друг за другом — в дашборде и каталоге', Mark: Deck },
  { id: 'e', label: 'E · Прочитано', hint: 'строки коротчают к низу — лента вычитана', Mark: Shrunk },
  { id: 'f', label: 'F · Один лист', hint: 'лента сведена к одному чистому листу', Mark: OneSheet },
  { id: 'g', label: 'G · Стопка вверх', hint: 'подъём к галочке — перевёрнутая лесенка', Mark: StackUp },
  { id: 'h', label: 'H · Прореженная', hint: 'середина ленты вычищена — галочка в пустоте', Mark: GapFeed },
  { id: 'i', label: 'I · Кластер', hint: 'минимум: две плоскости + диск, без ленты', Mark: Cluster },
]

function Card({ children, label, hint }: { children: React.ReactNode; label?: string; hint?: string }) {
  return (
    <div>
      <div className="flex flex-col items-center rounded-card bg-white p-8 shadow-md ring-1 ring-black/[.04]">{children}</div>
      {label && <p className="mt-3 text-sm font-medium text-ink">{label}</p>}
      {hint && <p className="text-xs text-ink-faint">{hint}</p>}
    </div>
  )
}

function Section({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section className="mt-16">
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-muted">{note}</p>
      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  )
}

function EmptyStateMock({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center py-2 text-center">
      <div className="flex h-24 items-center justify-center">{children}</div>
      <p className="mt-4 text-sm text-ink-faint">Nothing new — all decisions hold.</p>
    </div>
  )
}

function PillMock({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex w-full items-center gap-3.5 rounded-card bg-fill-soft p-5">
      <div className="shrink-0">{children}</div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink">All caught up</p>
        <p className="mt-0.5 text-[13px] leading-snug text-ink-faint">Every decision holds — nothing waits on you.</p>
      </div>
    </div>
  )
}

/* ---------- page ---------- */

export default function ClearStudy() {
  return (
    <main className="min-h-screen bg-[#f6f5f4] px-8 py-12">
      <div className="mx-auto max-w-5xl">
        <p className="text-xs font-medium uppercase tracking-[.14em] text-ink-faint">Klynt · clear study</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Метка «всё чисто» — варианты</h1>
        <p className="mt-1 text-sm text-ink-muted">Метафора: лента/стопка вычитанных элементов + диск с галочкой. A — текущее в проде.</p>

        <Section title="Пустое состояние ленты (72px)" note="Центрированная метка над текстом — как блок «Nothing new» в дашборде.">
          {VARIANTS.map(({ id, label, hint, Mark }) => (
            <Card key={id} label={label} hint={hint}><EmptyStateMock><Mark w={72} /></EmptyStateMock></Card>
          ))}
        </Section>

        <Section title="Пила «All caught up» (44px)" note="Компактный ряд в баннере — проверка читаемости на малом размере.">
          {VARIANTS.map(({ id, label, hint, Mark }) => (
            <Card key={id} label={label} hint={hint}><PillMock><Mark w={44} /></PillMock></Card>
          ))}
        </Section>
      </div>
    </main>
  )
}
