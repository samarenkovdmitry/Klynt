'use client'

// Variant study: X (Twitter) profile header — 1500×500 (3:1).
// Same canvas system as /cover-study — артворки из дизайн-системы.
// Avatar overlaps the bottom-left corner (≈67% of header height).

import { logoMarkSrc, logoSrc } from '@/lib/market'

const DARK = '#3B1523'
const ICE = '#A9C8DA'
const PINK = '#E09FB4'
const LIGHT = '#F0EAEC'

const HEADLINE = <>Know what&apos;s agreed.<br />See what&apos;s changed.</>
const SLOGAN = <>Different perspectives.<br />Common ground.</>
const URL_TEXT = 'klynt.one'

function Cover({ bg, children }: { bg: string; children: React.ReactNode }) {
  return (
    <div
      className="relative w-full overflow-hidden rounded-lg border border-line"
      style={{ aspectRatio: '3/1', background: bg, containerType: 'size' }}
    >
      {children}
      {/* Avatar overlap zone — реальная пропорция (~133px на ~200px шапки) */}
      <div
        className="absolute rounded-full border-2 border-dashed border-ink/25 bg-white/60"
        style={{ left: '2.7cqw', bottom: '-32cqh', width: '67cqh', height: '67cqh' }}
        aria-hidden="true"
      />
    </div>
  )
}

function Logo({ style, invert }: { style: React.CSSProperties; invert?: boolean }) {
  return (
    <img
      src={logoSrc()}
      alt="Klynt"
      className={`absolute ${invert ? 'brightness-0 invert' : ''}`}
      style={style}
    />
  )
}

/* Footer strip — эталон из дизайн-системы (/v2) */
function FooterStrip({ style }: { style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 1600 320" preserveAspectRatio="xMidYMax slice" className="absolute" style={style} aria-hidden="true">
      <path d="M0 0h320v400H0z" fill={LIGHT} />
      <path d="M-80 32h480v400H-80z" fill={ICE} />
      <path d="M240 128h400v400H240z" fill={DARK} />
      <path d="M400 80h240v104H400z" fill={PINK} />
      <path d="M640 136h320v400H640z" fill={LIGHT} />
      <path d="M960 56h320v400H960z" fill={ICE} />
      <path d="M1280 0h400v400H1280z" fill={LIGHT} />
      <path d="M1120 128h320v400H1120z" fill={DARK} />
      <path d="M1440 56h240v400H1440z" fill={ICE} />
    </svg>
  )
}

/* LayerArtwork — эталонные крылья хиро /v2 (design-system → Артворк) */
function EdgePlanes({ side }: { side: 'left' | 'right' }) {
  const flip = side === 'right' ? 'scaleX(-1)' : undefined
  return (
    <svg viewBox="0 0 360 460" preserveAspectRatio="none" className="absolute inset-y-0 h-full" style={{ [side]: 0, width: '13cqw', transform: flip } as React.CSSProperties} aria-hidden="true">
      {side === 'left' ? <>
        <path d="M0 0h240v120H0z" fill={LIGHT} />
        <path d="M40 84h320v150H40z" fill={ICE} />
        <path d="M0 234h200v110H0z" fill={DARK} />
        <path d="M200 250h72v44H200z" fill={PINK} />
        <path d="M96 344h160v52H96z" fill={ICE} />
        <path d="M40 396h240v64H40z" fill={LIGHT} />
      </> : <>
        <path d="M140 0h220v120H140z" fill={LIGHT} />
        <path d="M0 84h300v150H0z" fill={ICE} />
        <path d="M180 234h180v110H180z" fill={DARK} />
        <path d="M124 250h56v44H124z" fill={PINK} />
        <path d="M120 344h140v52H120z" fill={ICE} />
        <path d="M80 396h260v64H80z" fill={LIGHT} />
      </>}
    </svg>
  )
}

function StudyRow({ id, title, note, children }: { id: string; title: string; note: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-14 scroll-mt-8 border-t border-line pt-8">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      <p className="mt-1 max-w-3xl text-xs leading-relaxed text-ink-muted">{note}</p>
      <div className="mt-4">{children}</div>
    </section>
  )
}

export default function XStudy() {
  return (
    <main className="min-h-screen bg-surface px-6 py-12">
      <div className="mx-auto max-w-[1100px]">
        <p className="text-xs font-medium uppercase tracking-[.14em] text-ink-faint">Klynt · x header study</p>
        <h1 className="mt-2 text-xl font-semibold text-ink">Обложка профиля X — варианты</h1>
        <p className="mt-1 text-sm text-ink-faint">
          Формат 1500×500 (3:1). Пунктирный круг — зона аватарки (~67% высоты, вылезает за низ).
          Артворки — эталонные из дизайн-системы (крылья LayerArtwork, footer strip, террасы, ступени, корешок).
        </p>
        <nav className="mt-4 flex flex-wrap gap-2 text-[13px]">
          {['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n'].map((id) => (
            <a key={id} href={`#${id}`} className="rounded-full border border-line px-3 py-1 uppercase text-ink-faint transition hover:text-ink">{id}</a>
          ))}
        </nav>

        {/* ============ A · Полоса-пол ============ */}
        <StudyRow id="a" title="A · Полоса-пол" note="Footer strip как «пол» внизу во всю ширину — аватар ляжет прямо на полосу (это нормально), сверху воздух с лого и заголовком.">
          <Cover bg="#fff">
            <FooterStrip style={{ bottom: 0, left: 0, width: '100cqw', height: '34cqh' }} />
            <div className="absolute inset-0 flex flex-col items-center" style={{ paddingTop: '8cqh' }}>
              <img src={logoSrc()} alt="Klynt" style={{ height: '11cqh' }} />
              <p className="font-semibold leading-[1.05] tracking-[-0.02em] text-ink" style={{ marginTop: '7cqh', fontSize: '8.5cqh' }}>{HEADLINE}</p>
              <p className="text-ink-faint" style={{ marginTop: '4cqh', fontSize: '4cqh' }}>{URL_TEXT}</p>
            </div>
          </Cover>
        </StudyRow>

        {/* ============ B · Угловые террасы ============ */}
        <StudyRow id="b" title="B · Угловые террасы" note="Кластеры в верхних углах (низ слева занят аватаром — террасы подняты вверх), центр — знак и заголовок.">
          <Cover bg="#fff">
            <svg className="absolute right-0 top-0" style={{ width: '30cqw', height: '56cqh' }} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <rect x="20" y="0" width="80" height="40" fill={LIGHT} />
              <rect x="48" y="18" width="52" height="50" fill={ICE} />
              <rect x="72" y="38" width="28" height="62" fill={DARK} />
              <rect x="48" y="68" width="24" height="16" fill={PINK} />
            </svg>
            <svg className="absolute left-0 top-0" style={{ width: '22cqw', height: '44cqh' }} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <rect x="0" y="0" width="80" height="40" fill={LIGHT} />
              <rect x="0" y="18" width="52" height="50" fill={ICE} />
              <rect x="0" y="38" width="28" height="62" fill={DARK} />
              <rect x="52" y="50" width="24" height="16" fill={PINK} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center" style={{ transform: 'translateY(10cqh)' }}>
              <img src={logoMarkSrc()} alt="" style={{ height: '14cqh' }} />
              <p className="font-semibold leading-[1.08] tracking-[-0.02em] text-ink" style={{ marginTop: '4cqh', fontSize: '7cqh' }}>{HEADLINE}</p>
              <p className="text-ink-faint" style={{ marginTop: '3cqh', fontSize: '4cqh' }}>{URL_TEXT}</p>
            </div>
          </Cover>
        </StudyRow>

        {/* ============ C · Сплит-панель ============ */}
        <StudyRow id="c" title="C · Сплит-панель" note="Вертикальный сплит: слева текст на белом, справа плотный кластер плоскостей edge-to-edge.">
          <Cover bg="#fff">
            <svg className="absolute inset-y-0 right-0" style={{ width: '30cqw', height: '100cqh' }} viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <rect x="14" y="0" width="86" height="34" fill={LIGHT} />
              <rect x="0" y="22" width="88" height="42" fill={ICE} />
              <rect x="22" y="58" width="78" height="30" fill={DARK} />
              <rect x="10" y="52" width="18" height="18" fill={PINK} />
              <rect x="16" y="88" width="54" height="20" fill={ICE} />
              <rect x="0" y="106" width="100" height="34" fill={LIGHT} />
            </svg>
            <Logo style={{ left: '6cqw', top: '14cqh', height: '11cqh' }} />
            <p className="absolute font-semibold leading-[1.05] tracking-[-0.02em] text-ink" style={{ left: '6cqw', top: '36cqh', fontSize: '9.5cqh' }}>{HEADLINE}</p>
            <p className="absolute text-ink-faint" style={{ right: '4cqw', bottom: '8cqh', fontSize: '4cqh' }}>{URL_TEXT}</p>
          </Cover>
        </StudyRow>

        {/* ============ D · Тёмное поле ============ */}
        <StudyRow id="d" title="D · Тёмное поле" note="Бордо-фон, белый текст, светлая уступчатая полоса по низу — максимальный контраст в ленте.">
          <Cover bg={DARK}>
            <Logo invert style={{ left: '6cqw', top: '14cqh', height: '11cqh' }} />
            <p className="absolute font-semibold leading-[1.05] tracking-[-0.02em] text-white" style={{ left: '6cqw', top: '36cqh', fontSize: '9.5cqh' }}>{HEADLINE}</p>
            <svg className="absolute bottom-0 right-0" style={{ width: '60cqw', height: '26cqh' }} viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
              <rect x="0" y="10" width="20" height="20" fill={ICE} />
              <rect x="14" y="18" width="30" height="12" fill={LIGHT} />
              <rect x="36" y="4" width="14" height="26" fill={PINK} />
              <rect x="46" y="14" width="30" height="16" fill={ICE} />
              <rect x="70" y="2" width="30" height="28" fill={LIGHT} />
              <rect x="88" y="16" width="12" height="14" fill={PINK} />
            </svg>
            <svg className="absolute right-0 top-0" style={{ width: '10cqw', height: '18cqh' }} viewBox="0 0 10 18" preserveAspectRatio="none" aria-hidden="true">
              <rect x="2" y="0" width="8" height="10" fill={ICE} />
              <rect x="0" y="8" width="6" height="10" fill={PINK} />
            </svg>
            <p className="absolute" style={{ left: '15cqw', bottom: '8cqh', fontSize: '4cqh', color: ICE }}>{URL_TEXT}</p>
          </Cover>
        </StudyRow>

        {/* ============ E · Центральная сцена ============ */}
        <StudyRow id="e" title="E · Центральная сцена" note="Крылья LayerArtwork по краям (левая часть частично уйдёт под аватар — так задумано), центр — лого и заголовок.">
          <Cover bg="#fff">
            <div className="absolute inset-y-0 left-0" style={{ width: '13cqw' }}><EdgePlanes side="left" /></div>
            <div className="absolute inset-y-0 right-0" style={{ width: '13cqw' }}><EdgePlanes side="right" /></div>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <img src={logoSrc()} alt="Klynt" style={{ height: '12cqh' }} />
              <p className="font-semibold leading-[1.05] tracking-[-0.02em] text-ink" style={{ marginTop: '6cqh', fontSize: '10cqh' }}>{HEADLINE}</p>
              <p className="text-ink-faint" style={{ marginTop: '4cqh', fontSize: '4.2cqh' }}>{URL_TEXT}</p>
            </div>
          </Cover>
        </StudyRow>

        {/* ============ F · Ступени ============ */}
        <StudyRow id="f" title="F · Ступени" note="Плоскости взбираются к центру и спускаются — направленная волна-силуэт у нижнего края, текст сверху на белом.">
          <Cover bg="#fff">
            <Logo style={{ left: '6cqw', top: '12cqh', height: '11cqh' }} />
            <p className="absolute font-semibold leading-[1.05] tracking-[-0.02em] text-ink" style={{ left: '6cqw', top: '30cqh', fontSize: '9.5cqh' }}>{HEADLINE}</p>
            <svg className="absolute bottom-0 right-0" style={{ width: '72cqw', height: '46cqh' }} viewBox="0 0 120 63" preserveAspectRatio="none" aria-hidden="true">
              <rect x="0" y="50" width="16" height="13" fill={LIGHT} />
              <rect x="16" y="42" width="18" height="21" fill={ICE} />
              <rect x="34" y="32" width="20" height="31" fill={DARK} />
              <rect x="54" y="38" width="9" height="25" fill={PINK} />
              <rect x="63" y="44" width="18" height="19" fill={ICE} />
              <rect x="81" y="50" width="39" height="13" fill={LIGHT} />
            </svg>
            <p className="absolute text-ink-faint" style={{ right: '6cqw', top: '13cqh', fontSize: '4cqh' }}>{URL_TEXT}</p>
          </Cover>
        </StudyRow>

        {/* ============ G · Поле ============ */}
        <StudyRow id="g" title="G · Поле" note="Цельное ледяное поле справа edge-to-edge + один розовый акцент на стыке — лаконичный плакат.">
          <Cover bg="#fff">
            <div className="absolute inset-y-0 right-0" style={{ width: '36cqw', background: ICE }} />
            <div className="absolute" style={{ left: '61cqw', top: '58cqh', width: '8cqw', height: '12cqh', background: PINK }} />
            <Logo style={{ left: '6cqw', top: '14cqh', height: '11cqh' }} />
            <p className="absolute font-semibold leading-[1.05] tracking-[-0.02em] text-ink" style={{ left: '6cqw', top: '36cqh', width: '52cqw', fontSize: '9.5cqh' }}>{HEADLINE}</p>
            <p className="absolute font-medium" style={{ right: '4cqw', bottom: '9cqh', fontSize: '4cqh', color: DARK }}>{URL_TEXT}</p>
          </Cover>
        </StudyRow>

        {/* ============ H · Корешок ============ */}
        <StudyRow id="h" title="H · Корешок" note="Вертикальная полоса плоскостей у правого края во всю высоту (левый край — аватар), остальное — белый лист с текстом.">
          <Cover bg="#fff">
            <svg className="absolute inset-y-0 right-0" style={{ width: '7cqw', height: '100cqh' }} viewBox="0 0 12 100" preserveAspectRatio="none" aria-hidden="true">
              <rect x="0" y="0" width="12" height="26" fill={LIGHT} />
              <rect x="0" y="26" width="12" height="30" fill={ICE} />
              <rect x="0" y="56" width="12" height="24" fill={DARK} />
              <rect x="0" y="80" width="12" height="8" fill={PINK} />
              <rect x="0" y="88" width="12" height="12" fill={LIGHT} />
            </svg>
            <Logo style={{ left: '6cqw', top: '14cqh', height: '11cqh' }} />
            <p className="absolute font-semibold leading-[1.05] tracking-[-0.02em] text-ink" style={{ left: '6cqw', top: '36cqh', fontSize: '9.5cqh' }}>{HEADLINE}</p>
            <p className="absolute text-ink-faint" style={{ left: '30cqw', bottom: '9cqh', fontSize: '4cqh' }}>{URL_TEXT}</p>
          </Cover>
        </StudyRow>

        {/* ============ I · Крылья · левый текст ============ */}
        <StudyRow id="i" title="I · Крылья · левый текст" note="Симметричные уступчатые кластеры по краям (мотив «Бордо/лёд» из palette-study), текст — только лого и заголовок по левому краю поверх плоскостей.">
          <Cover bg="#fff">
            <svg className="absolute left-0 top-0 h-full" style={{ width: '27cqw' }} viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
              <rect x="0" y="0" width="40" height="35" fill={LIGHT} />
              <rect x="0" y="36" width="92" height="52" fill={ICE} />
              <rect x="30" y="84" width="22" height="18" fill={PINK} />
              <rect x="0" y="84" width="30" height="40" fill={DARK} />
              <rect x="8" y="119" width="42" height="21" fill={ICE} />
            </svg>
            <svg className="absolute right-0 top-0 h-full" style={{ width: '27cqw' }} viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
              <rect x="60" y="0" width="40" height="35" fill={LIGHT} />
              <rect x="8" y="36" width="92" height="52" fill={ICE} />
              <rect x="48" y="84" width="22" height="18" fill={PINK} />
              <rect x="70" y="84" width="30" height="40" fill={DARK} />
              <rect x="50" y="119" width="42" height="21" fill={ICE} />
            </svg>
            <Logo style={{ left: '5cqw', top: '16cqh', height: '11cqh' }} />
            <p className="absolute font-semibold leading-[1.05] tracking-[-0.02em] text-ink" style={{ left: '5cqw', top: '36cqh', fontSize: '9cqh' }}>{HEADLINE}</p>
          </Cover>
        </StudyRow>

        {/* ============ J · Один край ============ */}
        <StudyRow id="j" title="J · Один край" note="Только правый кластер из «Бордо/лёд» — асимметрично и воздушнее, чем I. Текст по левому краю.">
          <Cover bg="#fff">
            <svg className="absolute right-0 top-0 h-full" style={{ width: '27cqw' }} viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
              <rect x="60" y="0" width="40" height="35" fill={LIGHT} />
              <rect x="8" y="36" width="92" height="52" fill={ICE} />
              <rect x="48" y="84" width="22" height="18" fill={PINK} />
              <rect x="70" y="84" width="30" height="40" fill={DARK} />
              <rect x="50" y="119" width="42" height="21" fill={ICE} />
            </svg>
            <Logo style={{ left: '5cqw', top: '16cqh', height: '11cqh' }} />
            <p className="absolute font-semibold leading-[1.05] tracking-[-0.02em] text-ink" style={{ left: '5cqw', top: '36cqh', width: '60cqw', fontSize: '9.5cqh' }}>{HEADLINE}</p>
          </Cover>
        </StudyRow>

        {/* ============ K · Тёмные крылья ============ */}
        <StudyRow id="k" title="K · Тёмные крылья" note="Инверсия I: бордо-поле, кластеры в айс/лайт/пинк по краям, белый текст слева.">
          <Cover bg={DARK}>
            <svg className="absolute left-0 top-0 h-full" style={{ width: '27cqw' }} viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
              <rect x="0" y="0" width="40" height="35" fill="#54303F" />
              <rect x="0" y="36" width="92" height="52" fill={ICE} />
              <rect x="30" y="84" width="22" height="18" fill={LIGHT} />
              <rect x="0" y="84" width="30" height="40" fill={PINK} />
              <rect x="8" y="119" width="42" height="21" fill={ICE} />
            </svg>
            <svg className="absolute right-0 top-0 h-full" style={{ width: '27cqw' }} viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
              <rect x="60" y="0" width="40" height="35" fill="#54303F" />
              <rect x="8" y="36" width="92" height="52" fill={ICE} />
              <rect x="48" y="84" width="22" height="18" fill={LIGHT} />
              <rect x="70" y="84" width="30" height="40" fill={PINK} />
              <rect x="50" y="119" width="42" height="21" fill={ICE} />
            </svg>
            <Logo invert style={{ left: '5cqw', top: '16cqh', height: '11cqh' }} />
            <p className="absolute font-semibold leading-[1.05] tracking-[-0.02em] text-white" style={{ left: '5cqw', top: '36cqh', fontSize: '9cqh' }}>{HEADLINE}</p>
          </Cover>
        </StudyRow>

        {/* ============ L · Полоса + левый текст ============ */}
        <StudyRow id="l" title="L · Полоса + левый текст" note="Footer strip внизу как в A, но текст — лого и заголовок по левому краю вместо центра.">
          <Cover bg="#fff">
            <FooterStrip style={{ bottom: 0, left: 0, width: '100cqw', height: '30cqh' }} />
            <Logo style={{ left: '5cqw', top: '14cqh', height: '11cqh' }} />
            <p className="absolute font-semibold leading-[1.05] tracking-[-0.02em] text-ink" style={{ left: '5cqw', top: '34cqh', fontSize: '9.5cqh' }}>{HEADLINE}</p>
            <p className="absolute font-medium" style={{ right: '4cqw', top: '15cqh', fontSize: '4cqh', color: DARK }}>{URL_TEXT}</p>
          </Cover>
        </StudyRow>

        {/* ============ M · Айс-поле ============ */}
        <StudyRow id="m" title="M · Айс-поле" note="Целый ледяной холст, тёмно-бордовый кластер в правом нижнем углу, чернильный текст слева.">
          <Cover bg={ICE}>
            <svg className="absolute bottom-0 right-0" style={{ width: '30cqw', height: '78cqh' }} viewBox="0 0 100 110" preserveAspectRatio="none" aria-hidden="true">
              <rect x="30" y="10" width="70" height="34" fill={LIGHT} />
              <rect x="0" y="40" width="80" height="30" fill={DARK} />
              <rect x="56" y="66" width="44" height="20" fill={PINK} />
              <rect x="20" y="80" width="80" height="30" fill={DARK} />
            </svg>
            <Logo style={{ left: '5cqw', top: '16cqh', height: '11cqh' }} />
            <p className="absolute font-semibold leading-[1.05] tracking-[-0.02em] text-ink" style={{ left: '5cqw', top: '36cqh', width: '55cqw', fontSize: '10cqh' }}>{HEADLINE}</p>
            <p className="absolute font-medium" style={{ left: '5cqw', bottom: '10cqh', fontSize: '4.4cqh', color: '#2A3340' }}>{URL_TEXT}</p>
          </Cover>
        </StudyRow>

        {/* ============ N · Верхняя кромка ============ */}
        <StudyRow id="n" title="N · Верхняя кромка" note="Плоскости свисают с верхнего края как куимка — текст ниже по левому краю, низ чистый.">
          <Cover bg="#fff">
            <svg className="absolute right-0 top-0" style={{ width: '64cqw', height: '40cqh' }} viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
              <rect x="0" y="0" width="18" height="22" fill={LIGHT} />
              <rect x="14" y="0" width="26" height="32" fill={ICE} />
              <rect x="40" y="0" width="12" height="16" fill={PINK} />
              <rect x="52" y="0" width="24" height="38" fill={DARK} />
              <rect x="76" y="0" width="24" height="20" fill={ICE} />
            </svg>
            <Logo style={{ left: '5cqw', top: '16cqh', height: '11cqh' }} />
            <p className="absolute font-semibold leading-[1.05] tracking-[-0.02em] text-ink" style={{ left: '5cqw', top: '36cqh', fontSize: '9cqh' }}>{HEADLINE}</p>
            <p className="absolute text-ink-faint" style={{ right: '4cqw', bottom: '10cqh', fontSize: '4cqh' }}>{URL_TEXT}</p>
          </Cover>
        </StudyRow>
      </div>
    </main>
  )
}
