'use client';

import { useEffect, useState } from 'react';

const TOAST_EVENT = 'klynt:toast';
const TOAST_MS = 4000;

let seq = 0;

export type ToastAction = { label: string; onClick: () => void };

// Fire-and-forget: works from anywhere client-side, survives route changes
// because the toaster lives in the root layout.
export function toast(message: string, action?: ToastAction) {
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { message, action } }));
}

type Item = { id: number; text: string; action?: ToastAction };

export default function Toaster() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    const onToast = (e: Event) => {
      const { message, action } = (e as CustomEvent<{ message: string; action?: ToastAction }>).detail;
      const item = { id: ++seq, text: message, action };
      setItems(prev => [...prev, item]);
      setTimeout(() => setItems(prev => prev.filter(i => i.id !== item.id)), TOAST_MS);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-5 left-5 z-[80] flex flex-col gap-2 max-sm:bottom-[calc(60px+env(safe-area-inset-bottom)+12px)]">
      {items.map(item => (
        <div
          key={item.id}
          role="status"
          className="toast-enter pointer-events-auto flex items-center gap-3 rounded-lg bg-ink px-4 py-2.5 text-sm text-white shadow-float"
        >
          <span>{item.text}</span>
          {item.action && (
            <button
              onClick={() => {
                item.action!.onClick();
                setItems(prev => prev.filter(i => i.id !== item.id));
              }}
              className="font-medium underline underline-offset-2 transition hover:text-white/80"
            >
              {item.action.label}
            </button>
          )}
        </div>
      ))}
      <style jsx>{`
        .toast-enter {
          animation: klynt-toast 0.22s cubic-bezier(0.32, 0.72, 0, 1);
        }
        @keyframes klynt-toast {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
