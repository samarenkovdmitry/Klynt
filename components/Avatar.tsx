'use client';

import { useMemo } from 'react';

/**
 * Neutral placeholder: identity comes from the name next to it, while colour
 * stays reserved for project statuses.
 */
export default function Avatar({
  name,
  email,
  className,
}: {
  name?: string | null;
  email?: string | null;
  className?: string;
}) {
  const initials = useMemo(() => {
    const source = name || (email || '').split('@')[0];
    if (!source) return '?';
    const parts = source.split(' ').filter(Boolean);
    return parts.length > 1 ? `${parts[0][0]}${parts[1][0]}` : source.slice(0, 2);
  }, [name, email]);

  return (
    <span
      className={`flex h-full w-full items-center justify-center rounded-full bg-fill text-sm font-medium text-ink-secondary ${className || ''}`}
    >
      <span className="leading-none">{initials.toUpperCase()}</span>
    </span>
  );
}
