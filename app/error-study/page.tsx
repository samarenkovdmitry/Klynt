'use client'

// Variant study: marks for the 404 page and the global crash screen.
// 404 metaphors: missing / lost card. Crash metaphors: broken / scattered stack.
// Safe to delete.

const C = { dark: '#3B1523', ice: '#A9C8DA', pink: '#E09FB4', light: '#F0EAEC' }

function Excl({ cx, cy, r = 15 }: { cx: number; cy: number; r?: number }) {
  const k = r / 15
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill="#fff" style={{ filter: 'drop-shadow(0 1px 3px rgba(21,26,35,0.16))' }} />
      <path d={`M${cx} ${cy - 6 * k}v${8 * k}M${cx} ${cy + 6 * k}v.01`} stroke="#3B1523" strokeWidth={3 * k} strokeLinecap="round" fill="none" />
    </>
  )
}

function Quest({ cx, cy, r = 15 }: { cx: number; cy: number; r?: number }) {
  const k = r / 15
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill="#fff" style={{ filter: 'drop-shadow(0 1px 3px rgba(21,26,35,0.16))' }} />
      <path
        d={`M${cx - 4.5 * k} ${cy - 3 * k}a${4.5 * k} ${4.5 * k} 0 1 1 ${cx} ${cy + 1.5 * k}M${cx} ${cy + 1.5 * k}v${3 * k}M${cx} ${cy + 8 * k}v.01`}
        stroke="#3B1523" strokeWidth={2.6 * k} strokeLinecap="round" fill="none"
      />
    </>
  )
}

function Spark({ cx, cy, s = 12 }: { cx: number; cy: number; s?: number }) {
  const q = s * 0.28
  return (
    <path
      d={`M${cx} ${cy - s}L${cx + q} ${cy - q}L${cx + s} ${cy}L${cx + q} ${cy + q}L${cx} ${cy + s}L${cx - q} ${cy + q}L${cx - s} ${cy}L${cx - q} ${cy - q}Z`}
      fill={C.pink}
    />
  )
}

/* ---------- 404 variants (viewBox 0 0 96 76) ---------- */

// A — текущее: колода + диск «!»
function NfDeckExcl({ w = 72 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="8" y="10" width="48" height="30" rx="3" fill={C.light} />
      <rect x="18" y="18" width="48" height="30" rx="3" fill={C.ice} />
      <rect x="28" y="26" width="48" height="30" rx="3" fill={C.dark} />
      <Excl cx={64} cy={46} r={16} />
    </svg>
  )
}

// B — передняя карта отсутствует, пунктирный слот
function NfEmptySlot({ w = 72 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="8" y="10" width="48" height="30" rx="3" fill={C.light} />
      <rect x="18" y="18" width="48" height="30" rx="3" fill={C.ice} />
      <rect x="28" y="26" width="48" height="30" rx="3" fill="none" stroke={C.dark} strokeWidth="2" strokeDasharray="5 4" opacity=".55" />
    </svg>
  )
}

// C — карта выпала из колоды
function NfFallen({ w = 72 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="4" y="8" width="44" height="28" rx="3" fill={C.light} />
      <rect x="12" y="16" width="44" height="28" rx="3" fill={C.ice} />
      <g transform="rotate(-16 58 50)"><rect x="36" y="36" width="44" height="28" rx="3" fill={C.dark} /></g>
    </svg>
  )
}

// D — колода + диск «?»
function NfDeckQuest({ w = 72 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="8" y="10" width="48" height="30" rx="3" fill={C.light} />
      <rect x="18" y="18" width="48" height="30" rx="3" fill={C.ice} />
      <rect x="28" y="26" width="48" height="30" rx="3" fill={C.dark} />
      <Quest cx={64} cy={44} r={16} />
    </svg>
  )
}

// E — в ленте пропала строка
function NfMissingRow({ w = 72 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="12" y="8" width="58" height="16" rx="3" fill={C.ice} />
      <rect x="12" y="28" width="58" height="16" rx="3" fill="none" stroke={C.dark} strokeWidth="2" strokeDasharray="5 4" opacity=".55" />
      <rect x="12" y="48" width="58" height="16" rx="3" fill={C.dark} />
    </svg>
  )
}

// F — плоскости разлетелись, не сложить
function NfScattered({ w = 72 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="4" y="18" width="30" height="22" rx="3" fill={C.light} />
      <rect x="33" y="34" width="30" height="22" rx="3" fill={C.ice} />
      <rect x="62" y="10" width="30" height="22" rx="3" fill={C.dark} />
    </svg>
  )
}

// G — карта ушла за край
function NfOffEdge({ w = 72 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="6" y="14" width="44" height="28" rx="3" fill={C.light} />
      <rect x="14" y="22" width="44" height="28" rx="3" fill={C.ice} />
      <rect x="58" y="30" width="44" height="28" rx="3" fill={C.dark} />
    </svg>
  )
}

// H — одна плоскость + розовая метка
function NfLone({ w = 72 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="26" y="20" width="44" height="34" rx="3" fill={C.ice} />
      <rect x="60" y="12" width="16" height="16" fill={C.pink} />
    </svg>
  )
}

/* ---------- crash variants (viewBox 0 0 96 76) ---------- */

// A — текущее: чистая колода
function CrDeck({ w = 64 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="8" y="10" width="48" height="30" rx="3" fill={C.light} />
      <rect x="18" y="18" width="48" height="30" rx="3" fill={C.ice} />
      <rect x="28" y="26" width="48" height="30" rx="3" fill={C.dark} />
    </svg>
  )
}

// B — колода рассыпалась
function CrFanned({ w = 64 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <g transform="rotate(-12 28 34)"><rect x="6" y="18" width="44" height="30" rx="3" fill={C.light} /></g>
      <rect x="24" y="22" width="44" height="30" rx="3" fill={C.ice} />
      <g transform="rotate(14 58 44)"><rect x="36" y="30" width="44" height="30" rx="3" fill={C.dark} /></g>
    </svg>
  )
}

// C — верхняя карта перекошена
function CrTilted({ w = 64 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="8" y="10" width="48" height="30" rx="3" fill={C.light} />
      <rect x="18" y="18" width="48" height="30" rx="3" fill={C.ice} />
      <g transform="rotate(8 52 41)"><rect x="28" y="26" width="48" height="30" rx="3" fill={C.dark} /></g>
    </svg>
  )
}

// D — карта треснула пополам
function CrSplit({ w = 64 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="10" y="12" width="44" height="30" rx="3" fill={C.light} />
      <rect x="24" y="20" width="22" height="36" rx="3" fill={C.dark} />
      <rect x="50" y="26" width="22" height="36" rx="3" fill={C.dark} />
    </svg>
  )
}

// E — колода + розовый бейдж-сигнал
function CrPinkBadge({ w = 64 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="8" y="10" width="48" height="30" rx="3" fill={C.light} />
      <rect x="18" y="18" width="48" height="30" rx="3" fill={C.ice} />
      <rect x="28" y="26" width="48" height="30" rx="3" fill={C.dark} />
      <rect x="64" y="10" width="18" height="18" fill={C.pink} />
    </svg>
  )
}

// F — колода + диск «!»
function CrDeckExcl({ w = 64 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="8" y="10" width="48" height="30" rx="3" fill={C.light} />
      <rect x="18" y="18" width="48" height="30" rx="3" fill={C.ice} />
      <rect x="28" y="26" width="48" height="30" rx="3" fill={C.dark} />
      <Excl cx={64} cy={46} r={16} />
    </svg>
  )
}

// G — карта встала на ребро
function CrUpright({ w = 64 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="8" y="18" width="44" height="28" rx="3" fill={C.light} />
      <rect x="16" y="26" width="44" height="28" rx="3" fill={C.ice} />
      <rect x="60" y="8" width="24" height="46" rx="3" fill={C.dark} />
    </svg>
  )
}

// H — колода + розовая искра
function CrSpark({ w = 64 }: { w?: number }) {
  return (
    <svg viewBox="0 0 96 76" width={w} aria-hidden="true">
      <rect x="8" y="14" width="48" height="30" rx="3" fill={C.light} />
      <rect x="18" y="22" width="48" height="30" rx="3" fill={C.ice} />
      <rect x="28" y="30" width="48" height="30" rx="3" fill={C.dark} />
      <Spark cx={70} cy={14} s={13} />
    </svg>
  )
}

/* ---------- shared bits ---------- */

const NF: { id: string; label: string; hint: string; Mark: (p: { w?: number }) => React.JSX.Element }[] = [
  { id: 'a', label: 'A · Колода + «!»', hint: 'стопка с тревожным диском', Mark: NfDeckExcl },
  { id: 'b', label: 'B · Пустой слот', hint: 'карта отсутствует — пунктирный контур', Mark: NfEmptySlot },
  { id: 'c', label: 'C · Выпавшая ✓ выбрано', hint: 'карта вывалилась из колоды — в app/not-found.tsx', Mark: NfFallen },
  { id: 'd', label: 'D · Колода + «?»', hint: 'стопка с вопросительным диском', Mark: NfDeckQuest },
  { id: 'e', label: 'E · Пропавшая строка', hint: 'в ленте не хватает элемента', Mark: NfMissingRow },
  { id: 'f', label: 'F · Разнос', hint: 'плоскости разлетелись — не собрать', Mark: NfScattered },
  { id: 'g', label: 'G · За краем', hint: 'карта уехала за границу кадра', Mark: NfOffEdge },
  { id: 'h', label: 'H · Одиночка', hint: 'одна плоскость + розовая метка', Mark: NfLone },
]

const CR: typeof NF = [
  { id: 'a', label: 'A · Колода ✓ выбрано', hint: 'чистая стопка, только бренд — в app/global-error.tsx', Mark: CrDeck },
  { id: 'b', label: 'B · Рассыпалась', hint: 'плоскости разъехались веером', Mark: CrFanned },
  { id: 'c', label: 'C · Перекос', hint: 'верхняя карта перекошена', Mark: CrTilted },
  { id: 'd', label: 'D · Трещина', hint: 'карта разломилась на две части', Mark: CrSplit },
  { id: 'e', label: 'E · Розовый сигнал', hint: 'стопка + розовый бейдж — как у конверта', Mark: CrPinkBadge },
  { id: 'f', label: 'F · Колода + «!»', hint: 'стопка с тревожным диском', Mark: CrDeckExcl },
  { id: 'g', label: 'G · На ребре', hint: 'карта встала торчком — перевернулась', Mark: CrUpright },
  { id: 'h', label: 'H · Искра', hint: 'стопка + розовая искра-вспышка', Mark: CrSpark },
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

function NotFoundMock({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col items-center py-2 text-center">
      <div className="flex h-20 items-center justify-center">{children}</div>
      <p className="mt-4 text-sm font-semibold text-ink">Page not found</p>
      <p className="mt-1 text-xs text-ink-faint">The link is broken or the page doesn't exist.</p>
    </div>
  )
}

function CrashMock({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col items-center py-2 text-center">
      <div className="flex h-20 items-center justify-center">{children}</div>
      <p className="mt-4 text-sm font-semibold text-ink">Something went wrong.</p>
      <p className="mt-1 text-xs text-ink-faint">Klynt hit an unexpected error.</p>
      <div className="mt-3 flex items-center gap-2">
        <span className="rounded-md bg-[#3B1523] px-3 py-1.5 text-[11px] font-medium text-white">Try again</span>
        <span className="text-[11px] font-medium text-ink underline underline-offset-4">Back to home</span>
      </div>
    </div>
  )
}

/* ---------- page ---------- */

export default function ErrorStudy() {
  return (
    <main className="min-h-screen bg-[#f6f5f4] px-8 py-12">
      <div className="mx-auto max-w-5xl">
        <p className="text-xs font-medium uppercase tracking-[.14em] text-ink-faint">Klynt · error study</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Метки для экранов ошибок — варианты</h1>
        <p className="mt-1 text-sm text-ink-muted">404 — метафоры «не найдено/потеряно»; крах — «рассыпалось/сломано». A — текущее в проде.</p>

        <Section title="404 · Page not found" note="Метка 72px над заголовком — как в app/not-found.tsx.">
          {NF.map(({ id, label, hint, Mark }) => (
            <Card key={id} label={label} hint={hint}><NotFoundMock><Mark w={72} /></NotFoundMock></Card>
          ))}
        </Section>

        <Section title="Крах · Global error" note="Метка 64px над «Something went wrong» — как в app/global-error.tsx.">
          {CR.map(({ id, label, hint, Mark }) => (
            <Card key={id} label={label} hint={hint}><CrashMock><Mark w={64} /></CrashMock></Card>
          ))}
        </Section>
      </div>
    </main>
  )
}
