'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { LegalSectionNav } from './LegalDocumentPage'

export function LegalToc({ sections }: { sections: LegalSectionNav[] }) {
  const [active, setActive] = useState(sections[0]?.id ?? '')

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id)
        }
      },
      { rootMargin: '-96px 0px -65% 0px' }
    )
    for (const s of sections) {
      const el = document.getElementById(s.id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [sections])

  return (
    <>
      {sections.map((section) => (
        <Link
          key={section.id}
          href={`#${section.id}`}
          className={`rounded-xl px-2.5 py-2 text-[13px] font-medium transition hover:bg-fill-soft hover:text-ink ${
            active === section.id ? 'bg-fill text-ink' : 'text-ink-faint'
          }`}
        >
          {section.title}
        </Link>
      ))}
    </>
  )
}
