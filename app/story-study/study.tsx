'use client'

import { useEffect, useRef, useState } from 'react'
import { LinearIcon, SlackIcon } from '@/components/icons/BrandIcons'
import { logoMarkSrc } from '@/lib/market'
import { RiCheckLine, RiErrorWarningLine } from '@remixicon/react'
import styles from './story.module.css'

const palettes = {
  dark: '#30283f',
  primary: '#b9a0e6',
  accent: '#d8ed71',
  light: '#ebe4f6',
}

function Reveal({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setShown(true); io.disconnect() }
    }, { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return <div ref={ref} className={`${styles.reveal} ${shown ? styles.revealShown : ''} ${className}`}>{children}</div>
}

function ContextCard() {
  return (
    <div className={styles.card}>
      <div className={styles.cardHead}>
        <img src="/avatars/anna.jpg" alt="" className={styles.avatar} />
        <p className={styles.name}>Anna</p>
        <span className={styles.source}><LinearIcon size={14} />LUN-218</span>
      </div>
      <div className={styles.cardBody}>
        <p className={styles.title}>Remove guest checkout from release scope</p>
        <p className={styles.text}>Moved to In progress</p>
      </div>
    </div>
  )
}

function KlyntCard() {
  return (
    <div className={styles.card}>
      <div className={styles.cardHead}>
        <img src={logoMarkSrc()} alt="" className={styles.logoMark} />
        <p className={styles.name}>Klynt</p>
        <span className={styles.source}>now</span>
      </div>
      <div className={`${styles.cardBody} ${styles.klyntBody}`}>
        <p className={styles.title}>Release scope changed — guest checkout</p>
        <span className={`${styles.pill} ${styles.pillRose}`}><RiErrorWarningLine size={13} />Disputed</span>
      </div>
      <p className={styles.text}>“Guest checkout” was approved in the release scope, but Linear moved it out of scope. This conflicts with the agreed decision.</p>
      <div className={styles.actions}><span>Exclude from scope</span><span className={styles.actionInk}>Keep in scope</span></div>
    </div>
  )
}

function ResolutionCard() {
  return (
    <div className={styles.card}>
      <div className={styles.cardHead}>
        <img src="/avatars/anna.jpg" alt="" className={styles.avatar} />
        <p className={styles.name}>Anna</p>
        <span className={styles.source}><SlackIcon size={14} />#product-decisions</span>
      </div>
      <div className={`${styles.cardBody} ${styles.klyntBody}`}>
        <p className={styles.textInk}>You're right — reverting LUN-218. Guest checkout ships with the release.</p>
        <span className={`${styles.pill} ${styles.pillGreen}`}><RiCheckLine size={13} />Resolved</span>
      </div>
    </div>
  )
}

function StoryContent({ treatment }: { treatment: string }) {
  return (
    <div className={`${styles.story} ${styles[treatment]}`}>
      <div className={styles.beat}><Reveal><p className={styles.beatLabel}>Yesterday, in Linear:</p><ContextCard /><p className={styles.note}>Nobody flagged it.</p></Reveal></div>
      <div className={styles.beat}><Reveal><p className={styles.beatLabel}>Klynt connects the two:</p><KlyntCard /></Reveal></div>
      <div className={styles.beat}><Reveal><p className={styles.beatLabel}>Ten minutes later, back in Slack:</p><ResolutionCard /></Reveal></div>
    </div>
  )
}

const treatments = [
  { id: 'clean', name: 'Чистый', note: 'Контроль: только воздух и последовательность карточек.' },
  { id: 'spine', name: 'Диагональная связка', note: 'Одна цепочка слоёв связывает события, пока карточки остаются белыми.' },
  { id: 'backplates', name: 'Плоскости под карточками', note: 'Небольшие цветные сдвиги задают характер каждого актора.' },
  { id: 'monument', name: 'Разделитель', note: 'Отдельная фирменная фигура в чистом поле между карточками.' },
  { id: 'shelf', name: 'Сценическая плоскость', note: 'Широкий светлый слой выносит пару событий на фирменный фон.' },
]

export default function StoryStudy() {
  return (
    <main className={styles.study}>
      <header className={styles.header}>
        <span>Klynt / Story treatments</span>
        <span>Flat-layer system</span>
      </header>
      {treatments.map((item, index) => (
        <section key={item.id} className={styles.treatment} aria-label={item.name}>
          <div className={styles.treatmentInfo}><span>0{index + 1}</span><h2>{item.name}</h2><p>{item.note}</p></div>
          <div className={styles.treatmentCanvas}><StoryContent treatment={item.id} /></div>
        </section>
      ))}
    </main>
  )
}
