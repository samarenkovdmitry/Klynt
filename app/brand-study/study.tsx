'use client'

import { useState, type CSSProperties } from 'react'
import { logoSrc } from '@/lib/market'
import LayerArtwork from '@/components/LayerArtwork'
import { FigmaIcon, LinearIcon, SlackIcon, TelegramIcon } from '@/components/icons/BrandIcons'
import styles from './study.module.css'

const directions = [
  {
    name: 'Слои', english: 'Common ground', label: '01',
    description: 'Отдельные плоскости складываются в целое. Крупная геометрия, смещённые края и яркий акцент в точке соединения.',
    colors: ['#30283F', '#B9A0E6', '#D8ED71', '#EBE4F6'],
    line: <>Different perspectives.<br />Common ground.</>,
    note: 'A place for everything your team agrees on.',
  },
  {
    name: 'Связи', english: 'Coming together', label: '02',
    description: 'Дуги и прямые находят продолжение друг в друге. Более мягкий характер: соединения, открытые формы и спокойный цвет.',
    colors: ['#204E40', '#8FBCE4', '#EFA980', '#E3EBD9'],
    line: <>Separate threads.<br />One shared picture.</>,
    note: 'Bring your team’s decisions into the same picture.',
  },
  {
    name: 'Ритм', english: 'Falling into place', label: '03',
    description: 'Полосы разной длины собираются в устойчивую композицию. Плакатная простота, тёплая палитра и строгий ритм.',
    colors: ['#30332E', '#D9775D', '#EAD584', '#EDE8DC'],
    line: <>Less scattered.<br />More in sync.</>,
    note: 'Make room for clarity. Keep the whole team in sync.',
  },
]

const layerPalettes = [
  {
    name: 'Лиловый / лайм',
    colors: directions[0].colors,
    advice: 'Мой выбор для Klynt. Лиловый задаёт характер, сливовый удерживает композицию, лайм выделяет места соединений. Белый остаётся главным цветом страницы.',
  },
  {
    name: 'Синий / сливочный',
    colors: ['#26384A', '#A7BED4', '#E7D994', '#EDF1F3'],
    advice: 'Более сдержанный вариант. Хорош для спокойного рабочего продукта, но менее узнаваем: такая палитра чаще встречается в корпоративных интерфейсах.',
  },
  {
    name: 'Глина / шафран',
    colors: ['#452B38', '#D6A48D', '#E9CC7E', '#F4E6DE'],
    advice: 'Более тёплый, редакционный характер. Слои напоминают цветную бумагу; подходит, если хочется сделать бренд уютнее и менее технологичным.',
  },
]

// All illustrations share four opaque inks. Overlap is constructed with
// solid geometry rather than transparency, shadows or simulated depth.
function Artwork({ variant, small }: { variant: number; small?: 'connect' | 'resolved' | 'empty' }) {
  const [dark, primary, accent, light] = ['var(--study-dark)', 'var(--study-primary)', 'var(--study-accent)', 'var(--study-light)']
  if (small) {
    return (
      <svg viewBox="0 0 160 120" fill="none" aria-hidden="true">
        {small === 'connect' ? (
          variant === 1 ? <>
            <path d="M20 80V52a30 30 0 0 1 60 0v28H60V52a10 10 0 0 0-20 0v28Z" fill={primary} />
            <path d="M80 40v28a30 30 0 0 0 60 0V40h-20v28a10 10 0 0 1-20 0V40Z" fill={dark} />
            <path d="M60 48h40v24H60z" fill={accent} />
          </> : <>
            <path d="M16 26h56v56H16z" fill={primary} />
            <path d="M88 42h56v56H88z" fill={dark} />
            <path d="M52 52h56v24H52z" fill={accent} />
          </>
        ) : small === 'resolved' ? (
          variant === 1 ? <>
            <path d="M30 96V58a50 50 0 0 1 100 0v38Z" fill={dark} />
            <path d="M50 96V58a30 30 0 0 1 60 0v38Z" fill={primary} />
            <path d="M70 96V58a10 10 0 0 1 20 0v38Z" fill={accent} />
          </> : <>
            <path d="M28 72h104v24H28z" fill={dark} />
            <path d="M40 48h80v24H40z" fill={primary} />
            <path d="M52 24h56v24H52z" fill={accent} />
          </>
        ) : <>
          <path d="M24 30h78v62H24z" fill={light} />
          <path d="M42 46h78v46H42z" fill={primary} />
          <path d="M24 76h112v20H24z" fill={dark} />
          <path d="M106 20h28v20h-28z" fill={accent} />
        </>}
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 560 520" fill="none" aria-hidden="true">
      {variant === 0 && <>
        <path d="M64 80h216v216H64z" fill={light} />
        <path d="M136 8h216v216H136z" fill={primary} />
        <path d="M280 152h216v216H280z" fill={accent} />
        <path d="M208 224h216v216H208z" fill={dark} />
        <path d="M64 296h216v216H64z" fill={primary} />
        <path d="M208 224h72v72h-72z" fill={accent} />
        <path d="M208 296h72v144h-72z" fill={light} />
        <path d="M424 368h72v72h-72z" fill={light} />
      </>}
      {variant === 1 && <>
        <path d="M48 272V160a136 136 0 0 1 272 0v112h-80V160a56 56 0 0 0-112 0v112Z" fill={primary} />
        <path d="M240 248v112a136 136 0 0 0 272 0V248h-80v112a56 56 0 0 1-112 0V248Z" fill={dark} />
        <path d="M48 272h80v144H48z" fill={light} />
        <path d="M128 192h192v80H128z" fill={accent} />
        <path d="M240 248h80v80h-80z" fill={primary} />
        <path d="M432 104h80v144h-80z" fill={accent} />
        <path d="M352 104h80v80h-80z" fill={light} />
        <path d="M128 416h80v80h-80z" fill={dark} />
      </>}
      {variant === 2 && <>
        <path d="M120 32h336v72H120z" fill={dark} />
        <path d="M48 104h264v72H48z" fill={primary} />
        <path d="M312 104h144v72H312z" fill={light} />
        <path d="M120 176h408v72H120z" fill={accent} />
        <path d="M48 248h408v72H48z" fill={dark} />
        <path d="M48 248h144v72H48z" fill={light} />
        <path d="M192 320h336v72H192z" fill={primary} />
        <path d="M120 392h336v72H120z" fill={accent} />
        <path d="M384 392h72v72h-72z" fill={dark} />
      </>}
    </svg>
  )
}

export default function BrandStudy() {
  const [variant, setVariant] = useState(0)
  const [palette, setPalette] = useState(0)
  const [screen, setScreen] = useState<'hero' | 'centered' | 'signup'>('centered')
  const [sent, setSent] = useState(false)
  const direction = directions[variant]
  const colors = variant === 0 ? layerPalettes[palette].colors : direction.colors
  const variables = {
    '--study-dark': colors[0],
    '--study-primary': colors[1],
    '--study-accent': colors[2],
    '--study-light': colors[3],
  } as CSSProperties

  function changeScreen(next: 'hero' | 'centered' | 'signup') {
    setScreen(next)
    setSent(false)
  }

  return (
    <main className={styles.study} style={variables}>
      <div className={styles.controls}>
        <div className={styles.controlTitle}><span className={styles.controlDot} /> Klynt / Исследование стиля</div>
        <div className={styles.directions} aria-label="Визуальное направление">
          {directions.map((item, index) => (
            <button key={item.name} aria-pressed={variant === index} onClick={() => {
              setVariant(index)
              if (index !== 0 && screen === 'centered') changeScreen('hero')
            }}>
              <span>{item.label}</span> {item.name}
            </button>
          ))}
        </div>
        <div className={styles.screenSwitch} aria-label="Экран">
          <button aria-pressed={screen === 'hero'} onClick={() => changeScreen('hero')}>Hero</button>
          {variant === 0 && <button aria-pressed={screen === 'centered'} onClick={() => changeScreen('centered')}>Hero по центру</button>}
          <button aria-pressed={screen === 'signup'} onClick={() => changeScreen('signup')}>Sign up</button>
        </div>
      </div>

      {variant === 0 && (
        <div className={styles.paletteBar} aria-label="Палитра слоёв">
          <span>Цвет слоёв</span>
          <div className={styles.paletteOptions}>
            {layerPalettes.map((item, index) => (
              <button key={item.name} aria-pressed={palette === index} onClick={() => setPalette(index)}>
                <span className={styles.paletteDots} aria-hidden="true">
                  {item.colors.slice(0, 3).map(color => <i key={color} style={{ background: color }} />)}
                </span>
                {item.name}
                {index === 0 && <span className={styles.recommended}>Выбор</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      <section className={styles.canvas} aria-label={`${direction.name} — ${screen}`}>
        <header className={styles.header}>
          <button className={styles.logo} aria-label="Klynt — показать hero" onClick={() => changeScreen('hero')}>
            <img src={logoSrc()} alt="Klynt" width="100" height="28" />
          </button>
          {screen !== 'signup' ? (
            <button className={styles.navButton} onClick={() => changeScreen('signup')}>Get started <span>↗</span></button>
          ) : (
            <button className={styles.backButton} onClick={() => changeScreen('hero')}>← Back to home</button>
          )}
        </header>

        {screen !== 'signup' ? (
          <div className={`${styles.hero} ${screen === 'centered' ? styles.centeredHero : ''}`}>
            {screen === 'centered' && (
              <div className={styles.edgeComposition} aria-hidden="true">
                <div className={styles.edgeLeft}><LayerArtwork side="left" colors={colors} /></div>
                <div className={styles.edgeRight}><LayerArtwork side="right" colors={colors} /></div>
              </div>
            )}
            <div className={styles.heroCopy}>
              <div className={styles.eyebrow}><span /> A shared understanding</div>
              <h1>Know what’s agreed.<br />See what’s changed.</h1>
              <p>Klynt keeps track of project decisions across your team’s tools — and flags changes that could put those decisions in question.</p>
              <button className={styles.primaryButton} onClick={() => changeScreen('signup')}>Get started with Klynt <span>↗</span></button>
              <div className={styles.sources}>
                <span>Across your tools</span>
                <FigmaIcon size={17} /><SlackIcon size={17} /><TelegramIcon size={17} /><LinearIcon size={17} />
              </div>
            </div>
            {screen === 'hero' && <div className={styles.heroArt}>
              <Artwork variant={variant} />
              <div className={styles.artCaption}><span>{direction.english}</span><span>Fig. {direction.label}</span></div>
            </div>}
          </div>
        ) : (
          <div className={styles.signup}>
            <div className={styles.signupStory}>
              <div className={styles.signupArt}><Artwork variant={variant} /></div>
              <h2>{direction.line}</h2>
              <p>{direction.note}</p>
            </div>
            <div className={styles.formArea}>
              {sent ? (
                <div className={styles.success} role="status">
                  <div className={styles.successArt}><Artwork variant={variant} small="resolved" /></div>
                  <h1>Вариант просмотрен</h1>
                  <p>Это макет регистрации. Письмо не отправлялось.</p>
                  <button className={styles.backButton} onClick={() => setSent(false)}>Вернуться к форме</button>
                </div>
              ) : (
                <form className={styles.form} onSubmit={event => { event.preventDefault(); setSent(true) }}>
                  <div className={styles.formEyebrow}>A little clarity starts here.</div>
                  <h1>Create your account</h1>
                  <p>Keep your team on the same page.</p>
                  <label htmlFor="study-email">Work email</label>
                  <input id="study-email" type="email" placeholder="you@company.com" autoComplete="email" required />
                  <button type="submit" className={styles.primaryButton}>Continue with email <span>↗</span></button>
                  <p className={styles.formHint}>We’ll send you a sign-in link.<br />No password to remember.</p>
                  <div className={styles.formFootnote}>By continuing, you agree to our <a href="/terms" target="_blank" rel="noreferrer">Terms</a> and <a href="/privacy" target="_blank" rel="noreferrer">Privacy Policy</a>.</div>
                </form>
              )}
            </div>
          </div>
        )}
        <div className={styles.canvasFoot}><span>Decisions connect. Teams move forward.</span><span>Klynt</span></div>
      </section>

      <section className={styles.notes} aria-label="О направлении">
        <div className={styles.directionNote}>
          <span className={styles.sectionLabel}>Направление {direction.label}</span>
          <h2>{direction.name}</h2>
          <p>{direction.description}</p>
          <div className={styles.swatches}>
            {colors.map(color => <div key={color}><span style={{ background: color }} /><code>{color}</code></div>)}
          </div>
          {variant === 0 && <p className={styles.paletteAdvice}>{layerPalettes[palette].advice}</p>}
        </div>
        <div className={styles.assetCollection}>
          <div className={styles.assetTitle}><span className={styles.sectionLabel}>Тот же язык в маленьком масштабе</span><span>Empty states</span></div>
          <div className={styles.assets}>
            <div><Artwork variant={variant} small="connect" /><h3>Bring it together</h3><p>Подключить источники</p></div>
            <div><Artwork variant={variant} small="resolved" /><h3>All in place</h3><p>Всё разобрано</p></div>
            <div><Artwork variant={variant} small="empty" /><h3>Room to begin</h3><p>Пока нет решений</p></div>
          </div>
        </div>
      </section>
    </main>
  )
}
