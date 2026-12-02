import type { Metadata } from 'next'
import LayerArtwork from '@/components/LayerArtwork'
import styles from './study.module.css'

export const metadata: Metadata = {
  title: 'Klynt — Palette studies',
  robots: { index: false, follow: false },
}

const PALETTES = [
  {
    name: 'Бордо / лёд',
    tag: 'выразительный, но сдержанный — ближе к рефам',
    colors: ['#3B1523', '#A9C8DA', '#E09FB4', '#F0EAEC'],
  },
  {
    name: 'Ель / мята',
    tag: 'глубокий хвойный + ледяная мята, терракотовый акцент',
    colors: ['#10241C', '#AAD3C2', '#DBA48C', '#EDF2EF'],
  },
  {
    name: 'Шоколад / лёд',
    tag: 'горький шоколад + ледяной голубой, карамельный акцент',
    colors: ['#291710', '#A9C2D4', '#D69B74', '#EFEAE7'],
  },
]

export default function PaletteStudyPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>Klynt / Palettes</h1>
        <p>Same geometry — dark mass, mid planes, light field, small accent. Neutral UI, statuses untouched.</p>
      </header>

      {PALETTES.map((v) => {
        const [dark, mid, accent, light] = v.colors
        return (
          <section key={v.name} className={styles.variant}>
            <div className={styles.variantHead}>
              <h2>{v.name}</h2>
              <span className={styles.tag}>{v.tag}</span>
              <div className={styles.swatches}>
                {v.colors.map((c) => (
                  <span key={c} className={styles.swatch}><i style={{ background: c }} />{c}</span>
                ))}
              </div>
            </div>
            <div className={styles.stage}>
              <div className={styles.edgeL}><LayerArtwork side="left" colors={v.colors} /></div>
              <div className={styles.edgeR}><LayerArtwork side="right" colors={v.colors} /></div>
              <div className={styles.content}>
                <svg className={styles.flag} viewBox="0 0 200 120" fill="none" aria-hidden="true">
                  <path d="M44 24h20v96H44Z" fill={dark} />
                  <path d="M64 24h80v44H64Z" fill={mid} />
                  <path d="M64 68h44v24H64Z" fill={accent} />
                </svg>
                <h3>Know what&rsquo;s agreed.<br />See what&rsquo;s changed.</h3>
                <p>Klynt keeps track of project decisions across your team&rsquo;s tools — and flags changes that could put those decisions in question.</p>
                <button type="button" className={styles.btn}>Try Klynt</button>
              </div>
            </div>
          </section>
        )
      })}
    </main>
  )
}
