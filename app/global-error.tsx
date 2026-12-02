'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);

    // Stale-chunk crash after a fresh deploy — reload once to fetch new assets
    try {
      if (error?.name === 'ChunkLoadError' && !sessionStorage.getItem('klynt:chunkReload')) {
        sessionStorage.setItem('klynt:chunkReload', '1');
        window.location.reload();
      }
    } catch {}
  }, [error]);

  return (
    <html>
      <body style={{ margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          textAlign: 'center',
          color: '#3B1523',
        }}>
          <svg viewBox="0 0 96 76" width="64" aria-hidden="true" style={{ display: 'block', margin: '0 auto 24px' }}>
            <rect x="4" y="8" width="52" height="34" rx="3" fill="#F0EAEC" />
            <rect x="16" y="18" width="52" height="34" rx="3" fill="#A9C8DA" />
            <rect x="28" y="28" width="52" height="34" rx="3" fill="#3B1523" />
          </svg>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 600 }}>Something went wrong.</h2>
          <p style={{ margin: '8px 0 0', fontSize: '14px', color: '#7a6470' }}>Klynt hit an unexpected error.</p>
          <div style={{ marginTop: '20px', display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button
              onClick={() => reset()}
              style={{
                padding: '10px 20px',
                fontSize: '14px',
                fontWeight: 500,
                color: '#fff',
                background: '#3B1523',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
              }}
            >
              Try again
            </button>
            <a
              href="/"
              style={{
                padding: '10px 20px',
                fontSize: '14px',
                fontWeight: 500,
                color: '#3B1523',
                textDecoration: 'underline',
                textUnderlineOffset: '4px',
                alignSelf: 'center',
              }}
            >
              Back to home
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
