import type { Metadata } from 'next'
import CtaStudy from './study'

export const metadata: Metadata = {
  title: 'Klynt — CTA emblems',
  robots: { index: false, follow: false },
}

export default function CtaStudyPage() {
  return <CtaStudy />
}
