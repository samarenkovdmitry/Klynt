import type { Metadata } from 'next'
import StoryStudy from './study'

export const metadata: Metadata = {
  title: 'Klynt — Story treatments',
  robots: { index: false, follow: false },
}

export default function StoryStudyPage() {
  return <StoryStudy />
}
