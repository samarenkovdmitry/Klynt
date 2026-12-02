import { logoMarkSrc, logoSrc } from '@/lib/market'

/* Brand planes */
const DARK = '#3B1523'
const ICE = '#A9C8DA'
const PINK = '#E09FB4'
const LIGHT = '#F0EAEC'
const INK = '#151A23'

const HEADLINE = <>Know what&apos;s agreed.<br />See what&apos;s changed.</>
const URL_TEXT = 'klynt.one'

/* Canvas: aspect-correct cover, children positioned in cqw/cqh units */
function Cover({ ratio, bg, children }: { ratio: string; bg: string; children: React.ReactNode }) {
  return (
    <div
      className="relative w-full overflow-hidden rounded-lg border border-line"
      style={{ aspectRatio: ratio, background: bg, containerType: 'size' }}
    >
      {children}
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

export default function CoverStudy() {
  return (
    <main className="min-h-screen bg-surface px-6 py-12">
      <div className="mx-auto max-w-[1240px]">
        <h1 className="text-xl font-semibold text-ink">Cover study</h1>
        <p className="mt-1 text-sm text-ink-faint">
          Варианты обложек для соцсетей: каждый концепт в OG 1200×630 и квадрате 1080×1080.
          Размеры пропорциональны — то что видно, то и будет при экспорте.
        </p>
        <nav className="mt-4 flex flex-wrap gap-2 text-[13px]">
          {['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id) => (
            <a key={id} href={`#${id}`} className="rounded-full border border-line px-3 py-1 uppercase text-ink-faint transition hover:text-ink">{id}</a>
          ))}
        </nav>

        {/* ============ A · Полоса-пол ============ */}
        <StudyRow id="a" title="A · Полоса-пол" note="Фирменная уступчатая полоса /v2 как «пол» внизу, над ней воздух с лого и заголовком. Самый прямой перенос лендинга.">
          <div className="w-full max-w-[760px]">
            <Cover ratio="1200/630" bg="#fff">
              <Logo style={{ left: '6cqw', top: '9cqh', height: '5.5cqw' }} />
              <p className="absolute font-semibold leading-[1.05] tracking-[-0.02em] text-ink" style={{ left: '6cqw', top: '30cqh', fontSize: '6cqw' }}>{HEADLINE}</p>
              <p className="absolute text-ink-faint" style={{ left: '6cqw', top: '56cqh', fontSize: '2.4cqw' }}>{URL_TEXT}</p>
              <FooterStrip style={{ bottom: 0, left: 0, width: '100cqw', height: '30cqh' }} />
            </Cover>
          </div>
          <div className="w-full max-w-[380px]">
            <Cover ratio="1/1" bg="#fff">
              <Logo style={{ left: '8cqw', top: '8cqh', height: '6cqw' }} />
              <p className="absolute font-semibold leading-[1.08] tracking-[-0.02em] text-ink" style={{ left: '8cqw', top: '26cqh', fontSize: '8cqw' }}>{HEADLINE}</p>
              <p className="absolute text-ink-faint" style={{ left: '8cqw', top: '48cqh', fontSize: '3cqw' }}>{URL_TEXT}</p>
              <FooterStrip style={{ bottom: 0, left: 0, width: '100cqw', height: '34cqh' }} />
            </Cover>
          </div>
        </StudyRow>

        {/* ============ B · Угловые террасы ============ */}
        <StudyRow id="b" title="B · Угловые террасы" note="Крупные уступчатые кластеры в противоположных углах — зеркально сбалансированы (поворот на 180°), центр свободен под лого и заголовок.">
          <div className="w-full max-w-[760px]">
            <Cover ratio="1200/630" bg="#fff">
              <svg className="absolute right-0 top-0" style={{ width: '44cqw', height: '52cqh' }} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <rect x="20" y="0" width="80" height="40" fill={LIGHT} />
                <rect x="48" y="18" width="52" height="50" fill={ICE} />
                <rect x="72" y="38" width="28" height="62" fill={DARK} />
                <rect x="48" y="68" width="24" height="16" fill={PINK} />
              </svg>
              <svg className="absolute bottom-0 left-0" style={{ width: '40cqw', height: '46cqh' }} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <rect x="0" y="60" width="80" height="40" fill={LIGHT} />
                <rect x="0" y="32" width="52" height="50" fill={ICE} />
                <rect x="0" y="0" width="28" height="62" fill={DARK} />
                <rect x="28" y="16" width="24" height="16" fill={PINK} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <img src={logoMarkSrc()} alt="" style={{ height: '9cqh' }} />
                <p className="font-semibold leading-[1.08] tracking-[-0.02em] text-ink" style={{ marginTop: '4cqh', fontSize: '4.6cqw' }}>{HEADLINE}</p>
                <p className="text-ink-faint" style={{ marginTop: '2.5cqh', fontSize: '2.2cqw' }}>{URL_TEXT}</p>
              </div>
            </Cover>
          </div>
          <div className="w-full max-w-[380px]">
            <Cover ratio="1/1" bg="#fff">
              <svg className="absolute right-0 top-0" style={{ width: '46cqw', height: '40cqh' }} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <rect x="20" y="0" width="80" height="40" fill={LIGHT} />
                <rect x="48" y="18" width="52" height="50" fill={ICE} />
                <rect x="72" y="38" width="28" height="62" fill={DARK} />
                <rect x="48" y="68" width="24" height="16" fill={PINK} />
              </svg>
              <svg className="absolute bottom-0 left-0" style={{ width: '42cqw', height: '36cqh' }} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <rect x="0" y="60" width="80" height="40" fill={LIGHT} />
                <rect x="0" y="32" width="52" height="50" fill={ICE} />
                <rect x="0" y="0" width="28" height="62" fill={DARK} />
                <rect x="28" y="16" width="24" height="16" fill={PINK} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <img src={logoMarkSrc()} alt="" style={{ height: '10cqh' }} />
                <p className="px-4 font-semibold leading-[1.08] tracking-[-0.02em] text-ink" style={{ marginTop: '5cqh', fontSize: '7.4cqw' }}>{HEADLINE}</p>
                <p className="text-ink-faint" style={{ marginTop: '3cqh', fontSize: '3cqw' }}>{URL_TEXT}</p>
              </div>
            </Cover>
          </div>
        </StudyRow>

        {/* ============ C · Сплит-панель ============ */}
        <StudyRow id="c" title="C · Сплит-панель" note="Вертикальный сплит: слева текст на белом, справа плоскости edge-to-edge. Самый плотный по бренду вариант.">
          <div className="w-full max-w-[760px]">
            <Cover ratio="1200/630" bg="#fff">
              <svg className="absolute inset-y-0 right-0" style={{ width: '36cqw', height: '100cqh' }} viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <rect x="14" y="0" width="86" height="34" fill={LIGHT} />
                <rect x="0" y="22" width="88" height="42" fill={ICE} />
                <rect x="22" y="58" width="78" height="30" fill={DARK} />
                <rect x="10" y="52" width="18" height="18" fill={PINK} />
                <rect x="16" y="88" width="54" height="20" fill={ICE} />
                <rect x="0" y="106" width="100" height="34" fill={LIGHT} />
              </svg>
              <Logo style={{ left: '6cqw', top: '10cqh', height: '5.5cqw' }} />
              <p className="absolute font-semibold leading-[1.05] tracking-[-0.02em] text-ink" style={{ left: '6cqw', top: '32cqh', width: '52cqw', fontSize: '5.8cqw' }}>{HEADLINE}</p>
              <p className="absolute text-ink-faint" style={{ left: '6cqw', bottom: '8cqh', fontSize: '2.4cqw' }}>{URL_TEXT}</p>
            </Cover>
          </div>
          <div className="w-full max-w-[380px]">
            <Cover ratio="1/1" bg="#fff">
              <svg className="absolute inset-x-0 bottom-0" style={{ width: '100cqw', height: '42cqh' }} viewBox="0 0 140 60" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
                <rect x="0" y="10" width="42" height="50" fill={ICE} />
                <rect x="18" y="26" width="46" height="34" fill={DARK} />
                <rect x="56" y="6" width="30" height="54" fill={LIGHT} />
                <rect x="44" y="16" width="14" height="14" fill={PINK} />
                <rect x="80" y="14" width="60" height="46" fill={ICE} />
                <rect x="112" y="0" width="28" height="60" fill={DARK} />
              </svg>
              <Logo style={{ left: '8cqw', top: '9cqh', height: '6cqw' }} />
              <p className="absolute font-semibold leading-[1.08] tracking-[-0.02em] text-ink" style={{ left: '8cqw', top: '24cqh', fontSize: '7.8cqw' }}>{HEADLINE}</p>
              <p className="absolute text-ink-faint" style={{ left: '8cqw', top: '48cqh', fontSize: '3cqw' }}>{URL_TEXT}</p>
            </Cover>
          </div>
        </StudyRow>

        {/* ============ D · Тёмное поле ============ */}
        <StudyRow id="d" title="D · Тёмное поле" note="Бордо-фон, белый текст, светлые плоскости — максимальный контраст в ленте, инверсия бренда.">
          <div className="w-full max-w-[760px]">
            <Cover ratio="1200/630" bg={DARK}>
              <Logo invert style={{ left: '6cqw', top: '9cqh', height: '5.5cqw' }} />
              <p className="absolute font-semibold leading-[1.05] tracking-[-0.02em] text-white" style={{ left: '6cqw', top: '30cqh', fontSize: '6cqw' }}>{HEADLINE}</p>
              <p className="absolute" style={{ left: '6cqw', top: '56cqh', fontSize: '2.4cqw', color: ICE }}>{URL_TEXT}</p>
              <svg className="absolute bottom-0 w-full" style={{ height: '30cqh' }} viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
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
            </Cover>
          </div>
          <div className="w-full max-w-[380px]">
            <Cover ratio="1/1" bg={DARK}>
              <Logo invert style={{ left: '8cqw', top: '8cqh', height: '6cqw' }} />
              <p className="absolute font-semibold leading-[1.08] tracking-[-0.02em] text-white" style={{ left: '8cqw', top: '24cqh', fontSize: '8cqw' }}>{HEADLINE}</p>
              <p className="absolute" style={{ left: '8cqw', top: '47cqh', fontSize: '3cqw', color: ICE }}>{URL_TEXT}</p>
              <svg className="absolute bottom-0 w-full" style={{ height: '34cqh' }} viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true">
                <rect x="0" y="12" width="26" height="22" fill={ICE} />
                <rect x="18" y="20" width="34" height="14" fill={LIGHT} />
                <rect x="44" y="4" width="16" height="30" fill={PINK} />
                <rect x="56" y="16" width="26" height="18" fill={ICE} />
                <rect x="76" y="6" width="24" height="28" fill={LIGHT} />
              </svg>
            </Cover>
          </div>
        </StudyRow>

        {/* ============ E · Центральная сцена ============ */}
        <StudyRow id="e" title="E · Центральная сцена" note="Вариант «Бордо / лёд» из palette-study: флаг, заголовок и адрес по центру, плоскости обрамляют края.">
          <div className="w-full max-w-[760px]">
            <Cover ratio="1200/630" bg="#fff">
              <svg className="absolute" style={{ left: '-18cqw', top: 0, width: '44cqw' }} viewBox="0 0 360 460" aria-hidden="true">
                <path d="M0 0h240v120H0z" fill={LIGHT} />
                <path d="M40 84h320v150H40z" fill={ICE} />
                <path d="M0 234h200v110H0z" fill={DARK} />
                <path d="M200 250h72v44H200z" fill={PINK} />
                <path d="M96 356h160v52H96z" fill={ICE} />
                <path d="M40 404h240v64H40z" fill={LIGHT} />
              </svg>
              <svg className="absolute" style={{ left: '74cqw', top: 0, width: '44cqw' }} viewBox="0 0 360 460" aria-hidden="true">
                <path d="M140 0h220v120H140z" fill={LIGHT} />
                <path d="M0 84h300v150H0z" fill={ICE} />
                <path d="M180 234h180v110H180z" fill={DARK} />
                <path d="M124 250h56v44H124z" fill={PINK} />
                <path d="M120 356h140v52H120z" fill={ICE} />
                <path d="M80 404h260v64H80z" fill={LIGHT} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <img src={logoSrc()} alt="Klynt" style={{ height: '7cqh' }} />
                <p className="font-semibold leading-[1.08] tracking-[-0.02em] text-ink" style={{ marginTop: '5cqh', fontSize: '4.8cqw' }}>{HEADLINE}</p>
                <p className="text-ink-faint" style={{ marginTop: '3cqh', fontSize: '2.2cqw' }}>{URL_TEXT}</p>
              </div>
            </Cover>
          </div>
          <div className="w-full max-w-[380px]">
            <Cover ratio="1/1" bg="#fff">
              <svg className="absolute" style={{ left: '-22cqw', top: 0, width: '44cqw', transform: 'scale(-1, -1)' }} viewBox="0 0 360 460" aria-hidden="true">
                <path d="M0 0h240v120H0z" fill={LIGHT} />
                <path d="M40 84h320v150H40z" fill={ICE} />
                <path d="M0 234h200v110H0z" fill={DARK} />
                <path d="M200 250h72v44H200z" fill={PINK} />
                <path d="M96 356h160v52H96z" fill={ICE} />
                <path d="M40 404h240v64H40z" fill={LIGHT} />
              </svg>
              <svg className="absolute" style={{ left: '-22cqw', bottom: 0, width: '44cqw', transform: 'scaleX(-1)' }} viewBox="0 0 360 460" aria-hidden="true">
                <path d="M0 0h240v120H0z" fill={LIGHT} />
                <path d="M40 84h320v150H40z" fill={ICE} />
                <path d="M0 234h200v110H0z" fill={DARK} />
                <path d="M200 250h72v44H200z" fill={PINK} />
                <path d="M96 356h160v52H96z" fill={ICE} />
                <path d="M40 404h240v64H40z" fill={LIGHT} />
              </svg>
              <svg className="absolute" style={{ left: '78cqw', top: 0, width: '44cqw', transform: 'scale(-1, -1)' }} viewBox="0 0 360 460" aria-hidden="true">
                <path d="M140 0h220v120H140z" fill={LIGHT} />
                <path d="M0 84h300v150H0z" fill={ICE} />
                <path d="M180 234h180v110H180z" fill={DARK} />
                <path d="M124 250h56v44H124z" fill={PINK} />
                <path d="M120 356h140v52H120z" fill={ICE} />
                <path d="M80 404h260v64H80z" fill={LIGHT} />
              </svg>
              <svg className="absolute" style={{ left: '78cqw', bottom: 0, width: '44cqw', transform: 'scaleX(-1)' }} viewBox="0 0 360 460" aria-hidden="true">
                <path d="M140 0h220v120H140z" fill={LIGHT} />
                <path d="M0 84h300v150H0z" fill={ICE} />
                <path d="M180 234h180v110H180z" fill={DARK} />
                <path d="M124 250h56v44H124z" fill={PINK} />
                <path d="M120 356h140v52H120z" fill={ICE} />
                <path d="M80 404h260v64H80z" fill={LIGHT} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <img src={logoSrc()} alt="Klynt" style={{ height: '6.5cqh' }} />
                <p className="px-10 font-semibold leading-[1.08] tracking-[-0.02em] text-ink" style={{ marginTop: '6cqh', fontSize: '7cqw' }}>{HEADLINE}</p>
                <p className="text-ink-faint" style={{ marginTop: '3.5cqh', fontSize: '3cqw' }}>{URL_TEXT}</p>
              </div>
            </Cover>
          </div>
        </StudyRow>

        {/* ============ F · Ступени ============ */}
        <StudyRow id="f" title="F · Ступени" note="Плоскости взбираются к центру по общей линии основания и спускаются — направленная волна-силуэт у нижнего края, текст сверху на белом.">
          <div className="w-full max-w-[760px]">
            <Cover ratio="1200/630" bg="#fff">
              <Logo style={{ left: '6cqw', top: '9cqh', height: '5.5cqw' }} />
              <p className="absolute font-semibold leading-[1.05] tracking-[-0.02em] text-ink" style={{ left: '6cqw', top: '26cqh', fontSize: '6cqw' }}>{HEADLINE}</p>
              <svg className="absolute bottom-0 w-full" style={{ height: '52cqh' }} viewBox="0 0 120 63" preserveAspectRatio="none" aria-hidden="true">
                <rect x="0" y="50" width="16" height="13" fill={LIGHT} />
                <rect x="16" y="42" width="18" height="21" fill={ICE} />
                <rect x="34" y="32" width="20" height="31" fill={DARK} />
                <rect x="54" y="38" width="9" height="25" fill={PINK} />
                <rect x="63" y="44" width="18" height="19" fill={ICE} />
                <rect x="81" y="50" width="39" height="13" fill={LIGHT} />
              </svg>
              <p className="absolute text-ink-faint" style={{ right: '6cqw', top: '10cqh', fontSize: '2.4cqw' }}>{URL_TEXT}</p>
            </Cover>
          </div>
          <div className="w-full max-w-[380px]">
            <Cover ratio="1/1" bg="#fff">
              <Logo style={{ left: '8cqw', top: '8cqh', height: '6cqw' }} />
              <p className="absolute font-semibold leading-[1.08] tracking-[-0.02em] text-ink" style={{ left: '8cqw', top: '20cqh', fontSize: '7.8cqw' }}>{HEADLINE}</p>
              <svg className="absolute bottom-0 w-full" style={{ height: '48cqh' }} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <rect x="0" y="72" width="14" height="28" fill={LIGHT} />
                <rect x="14" y="62" width="17" height="38" fill={ICE} />
                <rect x="31" y="52" width="20" height="48" fill={DARK} />
                <rect x="51" y="58" width="8" height="42" fill={PINK} />
                <rect x="59" y="66" width="17" height="34" fill={ICE} />
                <rect x="76" y="72" width="24" height="28" fill={LIGHT} />
              </svg>
              <p className="absolute text-ink-faint" style={{ right: '8cqw', top: '9cqh', fontSize: '3cqw' }}>{URL_TEXT}</p>
            </Cover>
          </div>
        </StudyRow>

        {/* ============ G · Поле ============ */}
        <StudyRow id="g" title="G · Поле" note="Одно цельное ледяное поле edge-to-edge + единственный розовый акцент на стыке. Максимум лаконичности — почти швейцарский плакат.">
          <div className="w-full max-w-[760px]">
            <Cover ratio="1200/630" bg="#fff">
              <div className="absolute inset-y-0 right-0" style={{ width: '36cqw', background: ICE }} />
              <div className="absolute" style={{ left: '61cqw', top: '58cqh', width: '8cqw', height: '12cqh', background: PINK }} />
              <Logo style={{ left: '6cqw', top: '10cqh', height: '5.5cqw' }} />
              <p className="absolute font-semibold leading-[1.05] tracking-[-0.02em] text-ink" style={{ left: '6cqw', top: '32cqh', width: '52cqw', fontSize: '6cqw' }}>{HEADLINE}</p>
              <p className="absolute text-ink-faint" style={{ left: '6cqw', bottom: '9cqh', fontSize: '2.4cqw' }}>{URL_TEXT}</p>
            </Cover>
          </div>
          <div className="w-full max-w-[380px]">
            <Cover ratio="1/1" bg="#fff">
              <div className="absolute inset-x-0 bottom-0" style={{ height: '40cqh', background: ICE }} />
              <div className="absolute" style={{ left: '18cqw', top: '56cqh', width: '12cqw', height: '8cqh', background: PINK }} />
              <Logo style={{ left: '8cqw', top: '9cqh', height: '6cqw' }} />
              <p className="absolute font-semibold leading-[1.08] tracking-[-0.02em] text-ink" style={{ left: '8cqw', top: '26cqh', fontSize: '7.8cqw' }}>{HEADLINE}</p>
              <p className="absolute font-medium" style={{ left: '8cqw', bottom: '7cqh', fontSize: '3cqw', color: DARK }}>{URL_TEXT}</p>
            </Cover>
          </div>
        </StudyRow>

        {/* ============ H · Корешок ============ */}
        <StudyRow id="h" title="H · Корешок" note="Аккуратная вертикальная полоса плоскостей слева во всю высоту — как фирменное поле на обложке. Всё остальное — белый лист с текстом.">
          <div className="w-full max-w-[760px]">
            <Cover ratio="1200/630" bg="#fff">
              <svg className="absolute inset-y-0 left-0" style={{ width: '9cqw', height: '100cqh' }} viewBox="0 0 12 100" preserveAspectRatio="none" aria-hidden="true">
                <rect x="0" y="0" width="12" height="26" fill={LIGHT} />
                <rect x="0" y="26" width="12" height="30" fill={ICE} />
                <rect x="0" y="56" width="12" height="24" fill={DARK} />
                <rect x="0" y="80" width="12" height="8" fill={PINK} />
                <rect x="0" y="88" width="12" height="12" fill={LIGHT} />
              </svg>
              <Logo style={{ left: '16cqw', top: '10cqh', height: '5.5cqw' }} />
              <p className="absolute font-semibold leading-[1.05] tracking-[-0.02em] text-ink" style={{ left: '16cqw', top: '32cqh', fontSize: '6cqw' }}>{HEADLINE}</p>
              <p className="absolute text-ink-faint" style={{ left: '16cqw', bottom: '9cqh', fontSize: '2.4cqw' }}>{URL_TEXT}</p>
            </Cover>
          </div>
          <div className="w-full max-w-[380px]">
            <Cover ratio="1/1" bg="#fff">
              <svg className="absolute inset-y-0 left-0" style={{ width: '12cqw', height: '100cqh' }} viewBox="0 0 12 100" preserveAspectRatio="none" aria-hidden="true">
                <rect x="0" y="0" width="12" height="26" fill={LIGHT} />
                <rect x="0" y="26" width="12" height="30" fill={ICE} />
                <rect x="0" y="56" width="12" height="24" fill={DARK} />
                <rect x="0" y="80" width="12" height="8" fill={PINK} />
                <rect x="0" y="88" width="12" height="12" fill={LIGHT} />
              </svg>
              <Logo style={{ left: '20cqw', top: '9cqh', height: '6cqw' }} />
              <p className="absolute font-semibold leading-[1.08] tracking-[-0.02em] text-ink" style={{ left: '20cqw', top: '28cqh', fontSize: '7.6cqw' }}>{HEADLINE}</p>
              <p className="absolute text-ink-faint" style={{ left: '20cqw', bottom: '9cqh', fontSize: '3cqw' }}>{URL_TEXT}</p>
            </Cover>
          </div>
        </StudyRow>
      </div>
    </main>
  )
}

function StudyRow({ id, title, note, children }: { id: string; title: string; note: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-12 scroll-mt-8 border-t border-line pt-8">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      <p className="mt-1 max-w-2xl text-sm text-ink-faint">{note}</p>
      <div className="mt-5 flex flex-wrap items-start gap-6">{children}</div>
    </section>
  )
}
