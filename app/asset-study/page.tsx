'use client'

// Variant study: brand artwork for empty/system states, plane language.
// Safe to delete.
import { RiMailCheckLine, RiMailSendLine, RiLoader4Line, RiCheckLine } from '@remixicon/react'
import { FigmaIcon, SlackIcon, LinearIcon, TelegramIcon } from '@/components/icons/BrandIcons'
import { logoSrc } from '@/lib/market'

const C = { dark: '#3B1523', ice: '#A9C8DA', pink: '#E09FB4', light: '#F0EAEC' }

/* ---------- shared bits ---------- */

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

/* ---------- 1 · Check your inbox ---------- */

function InboxMock({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="flex h-24 items-center justify-center">{children}</div>
      <p className="mt-4 text-lg font-semibold text-ink">Check your inbox</p>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">We sent a sign-in link to hello@klynt.one.</p>
      <p className="mt-4 text-sm font-medium text-ink underline decoration-ink-ghost underline-offset-4">Send the link again</p>
    </div>
  )
}

function EnvelopePlanes() {
  return (
    <svg viewBox="0 0 120 84" width="104" aria-hidden="true">
      <rect x="8" y="20" width="104" height="60" fill={C.ice} />
      <polygon points="8,20 112,20 60,62" fill={C.dark} />
      <rect x="96" y="4" width="26" height="26" fill={C.pink} />
    </svg>
  )
}

/* Ступенька — минимум: три плоскости лесенкой */
function MinSteps() {
  return (
    <svg viewBox="0 0 120 64" width="104" aria-hidden="true">
      <rect x="8" y="36" width="66" height="24" fill={C.ice} />
      <rect x="44" y="14" width="52" height="26" fill={C.dark} />
      <rect x="88" y="26" width="22" height="16" fill={C.pink} />
    </svg>
  )
}

/* Лист — светлый лист с ледяными строчками, ледяная «оборотная» грань слева-снизу */
function MinSheet() {
  return (
    <svg viewBox="0 0 96 84" width="88" aria-hidden="true">
      <rect x="12" y="14" width="58" height="70" fill={C.ice} />
      <rect x="24" y="4" width="58" height="70" fill={C.light} />
      <rect x="33" y="18" width="34" height="4" fill={C.ice} />
      <rect x="33" y="28" width="26" height="4" fill={C.ice} />
      <rect x="33" y="38" width="30" height="4" fill={C.ice} />
      <rect x="71" y="4" width="14" height="14" fill={C.pink} />
    </svg>
  )
}

/* Бейдж — плоскости + розовый квадрат-уведомление в углу */
function MinBadge() {
  return (
    <svg viewBox="0 0 120 76" width="104" aria-hidden="true">
      <rect x="14" y="28" width="64" height="42" fill={C.ice} />
      <rect x="58" y="14" width="48" height="56" fill={C.dark} />
      <rect x="94" y="2" width="20" height="20" fill={C.pink} />
    </svg>
  )
}

/* Тот же мини-флаг, что у пустого проекта — один знак на все состояния */
function MinFlag() {
  return (
    <svg viewBox="0 0 160 88" width="120" aria-hidden="true">
      <rect x="0" y="0" width="60" height="26" fill={C.light} />
      <rect x="44" y="18" width="72" height="26" fill={C.ice} />
      <rect x="96" y="8" width="20" height="20" fill={C.pink} />
      <rect x="30" y="48" width="86" height="30" fill={C.dark} />
      <rect x="124" y="60" width="36" height="18" fill={C.ice} />
    </svg>
  )
}

/* ---------- 2 · Empty project ---------- */

function EmptyMock({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="flex h-24 items-center justify-center">{children}</div>
      <p className="mt-4 text-lg font-semibold text-ink">Create your first project</p>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">Connect the tools your team uses — Klynt will start tracking decisions.</p>
      <p className="mt-4 rounded-lg bg-ink px-5 py-2.5 text-sm font-medium text-white">New project</p>
    </div>
  )
}

function EmptyPlanesIcons() {
  return (
    <div className="relative h-24 w-40" aria-hidden="true">
      <div className="absolute left-0 top-2 h-12 w-28" style={{ background: C.light }} />
      <div className="absolute left-6 top-6 h-14 w-32" style={{ background: C.ice }} />
      <div className="absolute left-16 top-14 h-10 w-24" style={{ background: C.dark }} />
      <div className="absolute left-4 top-16 flex gap-2">
        {[SlackIcon, LinearIcon].map((Icon, i) => (
          <span key={i} className="flex h-9 w-9 items-center justify-center rounded-lg bg-white shadow-sm"><Icon size={17} /></span>
        ))}
      </div>
      <div className="absolute right-0 top-0 flex gap-2">
        {[FigmaIcon, TelegramIcon].map((Icon, i) => (
          <span key={i} className="flex h-9 w-9 items-center justify-center rounded-lg bg-white shadow-sm"><Icon size={17} /></span>
        ))}
      </div>
    </div>
  )
}

function EmptyFlag() {
  return (
    <svg viewBox="0 0 160 88" width="150" aria-hidden="true">
      <rect x="0" y="0" width="60" height="26" fill={C.light} />
      <rect x="44" y="18" width="72" height="26" fill={C.ice} />
      <rect x="96" y="8" width="20" height="20" fill={C.pink} />
      <rect x="30" y="48" width="86" height="30" fill={C.dark} />
      <rect x="124" y="60" width="36" height="18" fill={C.ice} />
    </svg>
  )
}

function EmptyCurrent() {
  return (
    <div className="flex items-center justify-center gap-2" aria-hidden="true">
      {[FigmaIcon, SlackIcon, LinearIcon, TelegramIcon].map((Icon, i) => (
        <span key={i} className="flex h-9 w-9 items-center justify-center rounded-lg bg-fill-soft"><Icon size={18} /></span>
      ))}
    </div>
  )
}

/* ---------- 3 · Connect sources ---------- */

function ConnectMock({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full">
      <div className="flex h-16 items-center justify-center">{children}</div>
      <p className="mt-3 text-center text-base font-semibold text-ink">Connect your sources</p>
      <div className="mt-4 divide-y divide-line-soft rounded-card border border-line bg-white px-4 py-1">
        {[['slack', 'Slack'], ['linear', 'Linear']].map(([k, n]) => (
          <div key={k} className="flex items-center gap-3 py-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-fill-soft">{k === 'slack' ? <SlackIcon size={16} /> : <LinearIcon size={16} />}</span>
            <span className="text-sm text-ink">{n}</span>
            <span className="ml-auto text-xs text-ink-faint">Connect →</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function ConnectBanner() {
  return (
    <svg viewBox="0 0 200 44" width="190" aria-hidden="true">
      <rect x="0" y="6" width="56" height="38" fill={C.ice} />
      <rect x="44" y="0" width="40" height="26" fill={C.light} />
      <rect x="80" y="18" width="48" height="26" fill={C.dark} />
      <rect x="122" y="8" width="18" height="18" fill={C.pink} />
      <rect x="136" y="16" width="64" height="28" fill={C.ice} />
    </svg>
  )
}

function ConnectTiles() {
  return (
    <div className="flex items-center gap-2" aria-hidden="true">
      <span className="flex h-10 w-10 items-center justify-center rounded-lg" style={{ background: C.ice }}><FigmaIcon size={18} /></span>
      <span className="flex h-10 w-10 items-center justify-center rounded-lg" style={{ background: C.light }}><SlackIcon size={18} /></span>
      <span className="flex h-10 w-10 items-center justify-center rounded-lg text-white" style={{ background: C.dark }}><LinearIcon size={18} /></span>
      <span className="flex h-10 w-10 items-center justify-center rounded-lg" style={{ background: C.pink }}><TelegramIcon size={18} /></span>
    </div>
  )
}

/* ---------- 4 · Loading ---------- */

function LoadingMock({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex h-16 items-center justify-center">{children}</div>
      <p className="mt-3 text-sm text-ink-muted">Setting up your project…</p>
    </div>
  )
}

function LoadingPlanes() {
  return (
    <svg viewBox="0 0 96 44" width="88" aria-hidden="true">
      <rect x="0" y="10" width="34" height="24" fill={C.ice} className="animate-pulse" />
      <rect x="30" y="4" width="34" height="24" fill={C.light} className="animate-pulse" style={{ animationDelay: '.25s' }} />
      <rect x="58" y="14" width="34" height="24" fill={C.dark} className="animate-pulse" style={{ animationDelay: '.5s' }} />
    </svg>
  )
}

function LoadingTile() {
  return (
    <span className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: C.ice }} aria-hidden="true">
      <RiLoader4Line size={18} className="animate-spin" style={{ color: C.dark }} />
    </span>
  )
}

/* ---------- 5 · All clear ---------- */

function ClearMock({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-12 w-14 items-center justify-center">{children}</div>
      <p className="text-sm text-ink-faint">Nothing new — all decisions hold.</p>
    </div>
  )
}

function ClearMark() {
  return (
    <svg viewBox="0 0 56 44" width="50" aria-hidden="true">
      <rect x="0" y="8" width="30" height="18" fill={C.ice} />
      <rect x="12" y="18" width="30" height="18" fill={C.light} />
      <circle cx="36" cy="14" r="11" fill={C.dark} />
      <path d="M31 14.5 34.5 18 41.5 10.5" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  )
}

function ClearStrip() {
  return (
    <svg viewBox="0 0 56 44" width="50" aria-hidden="true">
      <rect x="0" y="4" width="26" height="10" fill={C.light} />
      <rect x="8" y="16" width="34" height="10" fill={C.ice} />
      <rect x="18" y="28" width="26" height="10" fill={C.dark} />
    </svg>
  )
}



/* ---------- loading variants ---------- */

function LoadStack() {
  return (
    <svg viewBox="0 0 96 44" width="88" aria-hidden="true">
      <rect x="6"  y="12" width="30" height="20" fill={C.ice}   className="as-slide" />
      <rect x="34" y="18" width="30" height="20" fill={C.light} className="as-slide" style={{ animationDelay: '.35s' }} />
      <rect x="62" y="8"  width="30" height="20" fill={C.dark}  className="as-slide" style={{ animationDelay: '.7s' }} />
    </svg>
  )
}

function LoadMarch() {
  return (
    <svg viewBox="0 0 120 40" width="110" aria-hidden="true">
      <rect x="0"  y="8"  width="26" height="14" fill={C.ice}   className="as-march" />
      <rect x="0"  y="22" width="18" height="10" fill={C.light} className="as-march" style={{ animationDelay: '.8s' }} />
      <rect x="0"  y="14" width="20" height="12" fill={C.dark}  className="as-march" style={{ animationDelay: '1.6s' }} />
    </svg>
  )
}

function LoadFill() {
  return (
    <svg viewBox="0 0 110 26" width="100" aria-hidden="true">
      <rect x="0" y="8" width="110" height="10" fill={C.light} />
      <rect x="0" y="8" width="110" height="10" fill={C.ice} className="as-fill" />
      <rect x="0" y="8" width="110" height="10" fill={C.dark} className="as-fill" style={{ animationDelay: '1.1s' }} />
    </svg>
  )
}

function LoadPop() {
  return (
    <svg viewBox="0 0 96 44" width="88" aria-hidden="true">
      <rect x="10" y="10" width="24" height="24" fill={C.ice}   className="as-pop" />
      <rect x="38" y="10" width="24" height="24" fill={C.light} className="as-pop" style={{ animationDelay: '.3s' }} />
      <rect x="66" y="10" width="24" height="24" fill={C.dark}  className="as-pop" style={{ animationDelay: '.6s' }} />
    </svg>
  )
}

/* ---------- invite variants ---------- */

function InviteBase({ children }: { children?: React.ReactNode }) {
  return (
    <div className="relative w-full overflow-hidden rounded-card border border-line bg-white">
      {children}
      <div className="relative px-6 pb-6 pt-5">
        <img src={logoSrc()} alt="Klynt" className="mx-auto h-5 w-auto" />
        <p className="mt-4 text-center text-base font-semibold text-ink">You've been invited to Lunar mobile</p>
        <p className="mt-4 w-full rounded-lg bg-ink py-2.5 text-center text-sm font-medium text-white">Accept invite</p>
      </div>
    </div>
  )
}

function InviteStrip() {
  return (
    <InviteBase>
      <svg viewBox="0 0 260 40" width="100%" aria-hidden="true" preserveAspectRatio="none" className="block h-10">
        <rect x="0" y="0" width="80" height="30" fill={C.light} />
        <rect x="60" y="10" width="70" height="30" fill={C.ice} />
        <rect x="150" y="0" width="50" height="24" fill={C.pink} />
        <rect x="190" y="14" width="70" height="26" fill={C.dark} />
      </svg>
    </InviteBase>
  )
}

function InviteCorners() {
  return (
    <InviteBase>
      <svg viewBox="0 0 300 220" className="absolute inset-0 h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
        <rect x="0" y="0" width="70" height="26" fill={C.ice} />
        <rect x="52" y="0" width="40" height="14" fill={C.light} />
        <rect x="238" y="196" width="62" height="24" fill={C.dark} />
        <rect x="262" y="180" width="38" height="18" fill={C.pink} />
      </svg>
    </InviteBase>
  )
}

function InviteSide() {
  return (
    <InviteBase>
      <svg viewBox="0 0 300 220" className="absolute inset-0 h-full w-full" aria-hidden="true" preserveAspectRatio="xMinYMid slice">
        <rect x="0" y="0" width="26" height="90" fill={C.ice} />
        <rect x="0" y="80" width="18" height="60" fill={C.light} />
        <rect x="0" y="130" width="30" height="56" fill={C.dark} />
      </svg>
    </InviteBase>
  )
}

function InviteEnvelope() {
  return (
    <InviteBase>
      <div className="flex justify-center pt-5"><EnvelopePlanes /></div>
    </InviteBase>
  )
}

function InviteBg() {
  return (
    <InviteBase>
      <svg viewBox="0 0 300 220" className="absolute inset-0 h-full w-full opacity-30" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
        <rect x="-20" y="150" width="140" height="80" fill={C.ice} />
        <rect x="200" y="170" width="140" height="60" fill={C.light} />
        <rect x="230" y="140" width="70" height="34" fill={C.pink} />
      </svg>
    </InviteBase>
  )
}

function Bare({ children, label, hint }: { children: React.ReactNode; label?: string; hint?: string }) {
  return (
    <div>
      {children}
      {label && <p className="mt-3 text-sm font-medium text-ink">{label}</p>}
      {hint && <p className="text-xs text-ink-faint">{hint}</p>}
    </div>
  )
}

/* ---------- page ---------- */

export default function AssetStudy() {
  return (
    <main className="min-h-screen bg-[#f6f5f4] px-8 py-12">
      <style>{`
        @keyframes asSlide { 0%{transform:translateX(-28px);opacity:0} 18%{transform:none;opacity:1} 72%{opacity:1} 100%{transform:translateX(14px);opacity:0} }
        .as-slide { animation: asSlide 2.4s ease-in-out infinite; }
        @keyframes asMarch { 0%{transform:translateX(0);opacity:0} 12%{opacity:1} 85%{opacity:1} 100%{transform:translateX(94px);opacity:0} }
        .as-march { animation: asMarch 3s linear infinite; }
        @keyframes asFill { 0%{transform:scaleX(0)} 65%{transform:scaleX(1)} 100%{transform:scaleX(1);opacity:1} }
        .as-fill { transform-origin: left; transform-box: fill-box; animation: asFill 2.8s ease-in-out infinite; }
        @keyframes asPop { 0%{transform:scale(0);opacity:0} 25%{transform:scale(1);opacity:1} 78%{opacity:1} 100%{transform:scale(1);opacity:0} }
        .as-pop { transform-box: fill-box; transform-origin: center; animation: asPop 2.6s ease-in-out infinite; }
      `}</style>
      <div className="mx-auto max-w-5xl">
        <p className="text-xs font-medium uppercase tracking-[.14em] text-ink-faint">Klynt · asset study</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Ассеты для пустых/системных состояний</h1>
        <p className="mt-1 text-sm text-ink-muted">Палитра — Бордо/лёд, язык — плоские плоскости.</p>

        <Section title="1 · Check your inbox" note="Модалка после отправки magic-link. Текущий конверт пересматриваем — новые варианты D–H.">
          <Card label="A · Плоскостной конверт" hint="принят — в AuthForm и каталоге"><InboxMock><EnvelopePlanes /></InboxMock></Card>
          <Card label="B · Флаг + mail" hint="запасной"><InboxMock>
            <div className="relative h-20 w-28" aria-hidden="true">
              <div className="absolute left-0 top-2 h-12 w-24" style={{ background: C.light }} />
              <div className="absolute left-4 top-8 h-14 w-24" style={{ background: C.dark }} />
              <div className="absolute left-[88px] top-0 h-4 w-6" style={{ background: C.pink }} />
              <div className="absolute left-8 top-8 flex h-14 w-16 items-center justify-center text-white"><RiMailSendLine size={24} /></div>
            </div>
          </InboxMock></Card>
          <Card label="C · Иконка на плитке" hint="самый скромный"><InboxMock>
            <div className="relative" aria-hidden="true">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl" style={{ background: C.ice, color: C.dark }}><RiMailCheckLine size={30} /></div>
              <div className="absolute -right-2 -top-2 h-4 w-4" style={{ background: C.pink }} />
            </div>
          </InboxMock></Card>
          <Card label="D · Ступенька" hint="три плоскости лесенкой — минимум"><InboxMock><MinSteps /></InboxMock></Card>
          <Card label="E · Лист" hint="лист со строчками, ледяная грань"><InboxMock><MinSheet /></InboxMock></Card>
          <Card label="F · Бейдж" hint="розовый квадрат = уведомление"><InboxMock><MinBadge /></InboxMock></Card>
          <Card label="G · Мини-флаг" hint="тот же знак, что у пустого проекта"><InboxMock><MinFlag /></InboxMock></Card>
        </Section>

        <Section title="2 · Пустой проект" note="Экран «Create your first project» — сейчас просто ряд серых иконок коннекторов.">
          <Card label="A · Иконки на плоскостях" hint="коннекторы сидят на брендовых плоскостях"><EmptyMock><EmptyPlanesIcons /></EmptyMock></Card>
          <Card label="B · Мини-флаг ✓ выбрано" hint="абстрактная композиция без иконок"><EmptyMock><EmptyFlag /></EmptyMock></Card>
          <Card label="C · Текущее" hint="серые плитки"><EmptyMock><EmptyCurrent /></EmptyMock></Card>
        </Section>

        <Section title="3 · Connect sources" note="Шапка экрана подключения источников — над списком коннекторов.">
          <Card label="A · Баннер-плоскости" hint="широкая композиция над списком"><ConnectMock><ConnectBanner /></ConnectMock></Card>
          <Card label="B · Цветные плитки" hint="коннекторы на брендовых цветах"><ConnectMock><ConnectTiles /></ConnectMock></Card>
          <Card label="C · Без визуала ✓ выбрано" hint="только список — текущее"><ConnectMock><span /></ConnectMock></Card>
        </Section>

        <Section title="4 · Loading" note="Экран «Setting up your project…» — варианты в направлении «пульс плоскостей».">
          <Card label="A · Пульс плоскостей" hint="три плоскости дышат по очереди"><LoadingMock><LoadingPlanes /></LoadingMock></Card>
          <Card label="B · Сборка слоёв" hint="плоскости складываются по очереди, цикл"><LoadingMock><LoadStack /></LoadingMock></Card>
          <Card label="C · Конвейер" hint="плоскости движутся слева направо"><LoadingMock><LoadMarch /></LoadingMock></Card>
          <Card label="D · Заливка" hint="полоса заполняется циклом"><LoadingMock><LoadFill /></LoadingMock></Card>
          <Card label="E · Поп-стек ✓ выбрано" hint="плоскости вырастают из центра"><LoadingMock><LoadPop /></LoadingMock></Card>
        </Section>

        <Section title="5 · Всё чисто / nothing new" note="Маленькая метка в дашборде, когда обновлений нет.">
          <Card label="A · Знак «в порядке»" hint="плоскости + диск с галочкой"><ClearMock><ClearMark /></ClearMock></Card>
          <Card label="B · Полоски" hint="просто ритм плоскостей"><ClearMock><ClearStrip /></ClearMock></Card>
        </Section>

        <Section title="6 · Invite" note="Страница приглашения — варианты фирменного оформления карточки.">
          <Bare label="A · Полоса сверху ✓ выбрано" hint="плоскости как шапка карточки"><InviteStrip /></Bare>
          <Bare label="B · Углы" hint="плоскости по диагональным углам"><InviteCorners /></Bare>
          <Bare label="C · Боковая колонна" hint="вертикальный стек у левого края"><InviteSide /></Bare>
          <Bare label="D · Конверт" hint="плоскостной конверт — метафора приглашения"><InviteEnvelope /></Bare>
          <Bare label="E · Подложка" hint="большие плоскости фоном за карточкой"><InviteBg /></Bare>
          <Bare label="F · Только лого" hint="текущее"><InviteBase /></Bare>
        </Section>
      </div>
    </main>
  )
}
