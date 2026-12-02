const defaultColors = ['#3B1523', '#A9C8DA', '#E09FB4', '#F0EAEC']

/** Opaque, flat shapes shared by the brand study and landing. */
export default function LayerArtwork({ side, colors = defaultColors }: {
  side: 'left' | 'right'
  colors?: string[]
}) {
  const [dark, primary, accent, light] = colors
  return (
    <svg viewBox="0 0 360 460" fill="none" aria-hidden="true">
      {side === 'left' ? <>
        <path d="M0 0h240v120H0z" fill={light} />
        <path d="M40 84h320v150H40z" fill={primary} />
        <path d="M0 234h200v110H0z" fill={dark} />
        <path d="M200 250h72v44H200z" fill={accent} />
        <path d="M96 344h160v52H96z" fill={primary} />
        <path d="M40 396h240v64H40z" fill={light} />
      </> : <>
        <path d="M140 0h220v120H140z" fill={light} />
        <path d="M0 84h300v150H0z" fill={primary} />
        <path d="M180 234h180v110H180z" fill={dark} />
        <path d="M124 250h56v44H124z" fill={accent} />
        <path d="M120 344h140v52H120z" fill={primary} />
        <path d="M80 396h260v64H80z" fill={light} />
      </>}
    </svg>
  )
}
