'use client'

import { useState } from 'react'
import Link from 'next/link'
import { RiArrowLeftSLine, RiCheckLine, RiProhibitedLine } from '@remixicon/react'
import { logoSrc } from '@/lib/market'
import { FigmaIcon, LinearIcon, SlackIcon, TelegramIcon } from '@/components/icons/BrandIcons'
import { t } from '@/lib/i18n'
import styles from './study.module.css'

const directions = [
  { id: 'facets', name: 'Макрограни — исходник', note: 'Базовая композиция: лёд слева сверху, перламутр справа снизу. Тонкое зерно.', material: 'Прозрачный · геометричный · тихий' },
  { id: 'facetsV2', name: 'Макрограни — перегранённая', note: 'Те же диагональные массы, но грани поделены иначе: больше плоскостей, приглушённая призма, зерно мельче и плотнее.', material: 'Больше граней · плотное зерно' },
  { id: 'facetsV3', name: 'Макрограни — широкая жила', note: 'Та же композиция с мягкими большими плоскостями и широкой светящейся жилой внутри грани. Зерно крупнее и мягче.', material: 'Мягкие грани · крупное зерно' },
  { id: 'facetsV4', name: 'Макрограни — инверсия', note: 'Диагональ перевёрнута: перламутр слева сверху, лёд справа снизу. Зерно самое заметное, сухое.', material: 'Обратная диагональ · сухое зерно' },
] as const

type Direction = typeof directions[number]['id']

function Grain({ id }: { id: string }) {
  return (
    <svg className={styles.grain} aria-hidden="true" width="100%" height="100%">
      <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".68" numOctaves={3} seed={8} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${id}-grain)`} opacity=".025" />
    </svg>
  )
}

const FACET_BG: Record<Direction, string> = {
  facets: "url('/auth-crystal.svg')",
  facetsV2: "url('/auth-crystal-2.svg')",
  facetsV3: "url('/auth-crystal-3.svg')",
  facetsV4: "url('/auth-crystal-4.svg')",
}

function Background({ kind }: { kind: Direction }) {
  return (
    <div
      className={`${styles.art} ${styles.facets}`}
      style={{ backgroundImage: FACET_BG[kind] }}
      aria-hidden="true"
    />
  )
}

// Landing hero preview — mirrors /landing-v3 markup, non-functional.
function HeroPreview() {
  return (
    <div className={styles.hero} role="img" aria-label="Пример hero-экрана лендинга на выбранном фоне">
      <header className={styles.heroTop} aria-hidden="true">
        <img src={logoSrc()} alt="" className={styles.heroLogo} />
        <div className={styles.heroActions}>
          <span className={styles.heroLogin}>{t('landing.login')}</span>
          <span className={styles.heroSignup}>{t('landing.signup')}</span>
        </div>
      </header>

      <div className={styles.heroFloatL} aria-hidden="true">
        <span className={styles.floatAvatarWrap}>
          <img src="/avatars/maya.jpg" alt="" className={styles.floatAvatar} />
          <span className={styles.floatSrcBadge}><SlackIcon size={12} /></span>
        </span>
        <div className={styles.floatPill}>
          <span className={styles.pillText}>Guest checkout</span>
          <span className={`${styles.pill} ${styles.pillOk}`}><RiCheckLine size={13} /> Approved</span>
        </div>
      </div>
      <div className={styles.heroFloatR} aria-hidden="true">
        <div className={styles.floatPill}>
          <span className={styles.pillText}>Guest checkout</span>
          <span className={`${styles.pill} ${styles.pillMuted}`}><RiProhibitedLine size={13} /> Out of scope</span>
        </div>
        <span className={styles.floatAvatarWrap}>
          <img src="/avatars/user2.jpg" alt="" className={styles.floatAvatar} />
          <span className={styles.floatSrcBadge}><LinearIcon size={12} /></span>
        </span>
      </div>

      <div className={styles.heroContent} aria-hidden="true">
        <h2 className={styles.heroTitle}>
          {t('landing.h1')}
          <br />
          {t('landing.h1.line2')}
        </h2>
        <p className={styles.heroSub}>{t('landing.sub')}</p>
        <div className={styles.capture}>
          <span className={styles.captureInput}>{t('landing.emailPlaceholder')}</span>
          <span className={styles.captureBtn}>{t('landing.submit')}</span>
        </div>
        <div className={styles.trust}>
          <span className={styles.trustIcons}>
            <FigmaIcon size={15} />
            <SlackIcon size={15} />
            <TelegramIcon size={15} />
            <LinearIcon size={15} />
          </span>
          <span>
            {t('landing.trustLine')}{' '}
            <span className={styles.trustLink}>{t('landing.learnMore')}</span>
          </span>
        </div>
      </div>
    </div>
  )
}

export default function CrystalStudy() {
  const [showContent, setShowContent] = useState(true)
  return (
    <main className={`${styles.page} tasa-root`}>
      <header className={styles.header}>
        <Link href="/landing-v3" className={styles.back}><RiArrowLeftSLine size={17} /> К лендингу</Link>
        <p className={styles.eyebrow}>KLYNT · BACKGROUND STUDY</p>
        <h1>Четыре версии макрограней</h1>
        <p className={styles.description}>Один hero-экран лендинга — четыре версии прозрачных граней: разная укладка плоскостей и текстура.</p>
      </header>
      <nav className={styles.navigation} aria-label="Варианты фона">
        <div className={styles.anchors}>
          {directions.map((direction, i) => (
            <a href={`#${direction.id}`} key={direction.id}><span>0{i + 1}</span> {direction.name}</a>
          ))}
        </div>
        <button type="button" aria-pressed={!showContent} onClick={() => setShowContent(!showContent)} className={styles.toggle}>
          {showContent ? 'Скрыть контент' : 'Показать контент'}
        </button>
      </nav>

      <div className={styles.gallery}>
        {directions.map((direction, i) => (
          <section id={direction.id} key={direction.id} className={styles.direction} aria-labelledby={`${direction.id}-title`}>
            <div className={styles.caption}>
              <div>
                <h2 id={`${direction.id}-title`}><span>0{i + 1}</span> {direction.name}</h2>
                <p>{direction.note}</p>
              </div>
              <span className={styles.material}>{direction.material}</span>
            </div>
            <div className={styles.scene}>
              <Background kind={direction.id} />
              {showContent && <HeroPreview />}
              <span className={styles.sceneNumber} aria-hidden="true">0{i + 1} / 04</span>
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}
