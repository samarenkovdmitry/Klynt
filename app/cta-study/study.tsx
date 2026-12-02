'use client'

import styles from './cta.module.css'

const D = '#30283f', P = '#b9a0e6', A = '#d8ed71', L = '#ebe4f6'

function Emblem({ variant }: { variant: string }) {
  return (
    <svg viewBox="0 0 200 132" fill="none" aria-hidden="true" className={styles.emblem}>
      {variant === 'join' && <>
        {/* Two offset layers meet; lime marks the joint. (current /v2) */}
        <path d="M28 44 56 16H124V60H96V84H28Z" fill={P} />
        <path d="M104 72H128V48H152L176 72V116H76V92H104Z" fill={D} />
        <path d="M96 60H120V84H96Z" fill={A} />
      </>}
      {variant === 'keystone' && <>
        {/* Two pillars lean inward and are held by a lime keystone. */}
        <path d="M28 116V60L64 24V88H76V116Z" fill={P} />
        <path d="M172 116V60L136 24V88H124V116Z" fill={P} />
        <path d="M76 116V80H124V116Z" fill={D} />
        <path d="M88 44 100 20 112 44V80H88Z" fill={A} />
      </>}
      {variant === 'interlock' && <>
        {/* Two pieces notch into each other — one silhouette. */}
        <path d="M24 20H100V44H76V68H24Z" fill={P} />
        <path d="M24 68V92H124V116H176V44H100V68H124V92H100V68Z" fill={D} />
        <path d="M76 44H100V68H76Z" fill={A} />
      </>}
      {variant === 'weave' && <>
        {/* Bands pass over and under each other — threads crossing. */}
        <path d="M20 48H180V76H20Z" fill={P} />
        <path d="M64 12H96V112H64Z" fill={L} />
        <path d="M64 48H96V76H64Z" fill={D} />
        <path d="M96 76H128V108H96Z" fill={D} />
        <path d="M96 48H128V76H96Z" fill={A} />
      </>}
      {variant === 'signal' && <>
        {/* Ascending steps — the last one lit. */}
        <path d="M28 92H68V116H28Z" fill={L} />
        <path d="M72 68H112V116H72Z" fill={P} />
        <path d="M116 44H156V116H116Z" fill={D} />
        <path d="M116 44H156V68H116Z" fill={A} />
      </>}
      {variant === 'held' && <>
        {/* An open frame holds one small square in place. */}
        <path d="M28 28H60V44H44V100H28Z" fill={P} />
        <path d="M172 28H140V44H156V100H172Z" fill={P} />
        <path d="M28 100H172V116H28Z" fill={D} />
        <path d="M92 52H108V68H92Z" fill={A} />
      </>}
      {variant === 'compact' && <>
        {/* Two squares fused into one mass; lime chip sits at the seam. */}
        <path d="M40 16h80v80H40Z" fill={P} />
        <path d="M88 64h72v56H88Z" fill={D} />
        <path d="M88 40h32v24H88Z" fill={A} />
      </>}
      {variant === 'twins' && <>
        {/* Two equal squares merged into one silhouette on a shared base. */}
        <path d="M40 24h80v80H40Z" fill={L} />
        <path d="M80 24h80v80H80Z" fill={P} />
        <path d="M76 60h24v24H76Z" fill={A} />
        <path d="M56 104h88v16H56Z" fill={D} />
      </>}
      {variant === 'fold' && <>
        {/* Two squares overlap like folded paper; lime fills the inner corner. */}
        <path d="M48 16h72v72H48Z" fill={P} />
        <path d="M84 52h72v72H84Z" fill={D} />
        <path d="M84 52h36v36H84Z" fill={A} />
      </>}
      {variant === 'flag' && <>
        {/* Pole and flag — the product literally flags changes. */}
        <path d="M44 24h20v96H44Z" fill={D} />
        <path d="M64 24h80v44H64Z" fill={P} />
        <path d="M64 68h44v24H64Z" fill={A} />
      </>}
      {variant === 'masonry' && <>
        {/* Staggered bricks form a wall; lime brick marks the joint row. */}
        <path d="M36 20h72v28H36Z" fill={L} />
        <path d="M36 48h88v28H36Z" fill={P} />
        <path d="M124 48h48v28h-48Z" fill={A} />
        <path d="M64 76h108v32H64Z" fill={D} />
      </>}
      {variant === 'monolith' && <>
        {/* Tiered mass with flush right edge and a small lime cap. */}
        <path d="M44 80h112v40H44Z" fill={D} />
        <path d="M76 40h80v40H76Z" fill={P} />
        <path d="M76 20h36v20H76Z" fill={A} />
      </>}
      {variant === 'converge' && <>
        {/* Two diagonals close in — the shared edge glows. */}
        <path d="M24 116V20L96 92V116Z" fill={P} />
        <path d="M176 116V20L104 92V116Z" fill={D} />
        <path d="M92 68 100 56 108 68V116H92Z" fill={A} />
      </>}
    </svg>
  )
}

const treatments = [
  { id: 'join', name: 'Стык', note: 'Два слоя со срезами под 45° соединены — лайм отмечает точку стыка. Сейчас на /v2.' },
  { id: 'keystone', name: 'Замковый камень', note: 'Две опоры наклонены друг к другу и удержаны лаймовым ключом — метафора общей устойчивости.' },
  { id: 'interlock', name: 'Замок', note: 'Части входят друг в друга выступами — единый силуэт без просветов.' },
  { id: 'weave', name: 'Плетение', note: 'Полосы проходят поверх и друг под другом — разные потоки переплетаются в одну картину.' },
  { id: 'signal', name: 'Восходящие ступени', note: 'Шаги слоёв вверх, верхний подсвечен — «видно раньше». Самая читаемая метафора продукта.' },
  { id: 'held', name: 'Рамка', note: 'Открытый каркас удерживает маленький квадрат — согласованное держится на месте.' },
  { id: 'converge', name: 'Схождение', note: 'Два диагональных слоя сходятся к общей кромке — чуть более абстрактно.' },
  { id: 'compact', name: 'Слитая масса', note: 'Два квадрата срослись в единую L-образную форму; лаймовый фрагмент сидит в углу стыка. Цельная серия.' },
  { id: 'twins', name: 'Двойники', note: 'Два одинаковых квадрата наложились в общий силуэт на общем основании — «разное стало одним».' },
  { id: 'fold', name: 'Сгиб', note: 'Два квадрата как сложенная бумага; лайм заполняет внутренний угол — плотная угловая масса.' },
  { id: 'flag', name: 'Флаг', note: 'Флагшток и полотно — прямое соответствие продукту: Klynt «flags» изменения. Самый узнаваемый силуэт.' },
  { id: 'masonry', note: 'Смещённые ряды складываются в стену; лаймовый кирпич отмечает ряд стыка.', name: 'Кладка' },
  { id: 'monolith', name: 'Монолит', note: 'Террасная масса с ровным правым краем и маленьким лаймовым завершением — спокойно и весомо.' },
]

export default function CtaStudy() {
  return (
    <main className={styles.study}>
      <header className={styles.header}>
        <span>Klynt / CTA emblems</span>
        <span>Flat-layer system</span>
      </header>
      <div className={styles.grid}>
        {treatments.map((item, index) => (
          <section key={item.id} className={styles.treatment} aria-label={item.name}>
            <div className={styles.treatmentInfo}>
              <span>0{index + 1}</span>
              <h2>{item.name}</h2>
              <p>{item.note}</p>
            </div>
            <div className={styles.canvas}>
              <Emblem variant={item.id} />
              <div className={styles.copy}>
                <h3>See changes before they surprise you.</h3>
                <p>Klynt watches the tools your team already uses and flags when new activity conflicts with what was agreed.</p>
                <div className={styles.form}>
                  <span className={styles.placeholder}>Enter your email</span>
                  <span className={styles.button}>Try Klynt</span>
                </div>
                <span className={styles.hint}>We&apos;ll email you a sign-in link.</span>
              </div>
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}
