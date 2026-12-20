import { notFound } from 'next/navigation';
import FocusConcept from './focus-concept';

export const metadata = {
  title: 'Klynt — Focus concept',
  robots: { index: false, follow: false },
};

export default function FocusStudy() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <FocusConcept />;
}
