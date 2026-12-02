import type { Metadata } from 'next'
import BrandStudy from './study'

export const metadata: Metadata = {
  title: 'Klynt — Brand studies',
  robots: { index: false, follow: false },
}

export default function BrandStudyPage() {
  return <BrandStudy />
}
