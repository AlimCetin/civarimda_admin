'use client';

import React, { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    fetch('/api/proxy/errors/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: 'admin',
        severity: 'fatal',
        message: error.message || 'Admin kök düzen hatası',
        stack: error.stack ? error.stack.slice(0, 4000) : undefined,
        path: typeof window !== 'undefined' ? window.location.pathname : undefined,
      }),
    }).catch(() => {});
  }, [error]);

  return (
    <html lang="tr">
      <body style={{ backgroundColor: '#090d16', color: '#fff', fontFamily: 'sans-serif', display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ maxWidth: 420, textAlign: 'center', background: '#111827', padding: 28, borderRadius: 12, border: '1px solid rgba(255,255,255,0.1)' }}>
          <h2 style={{ marginBottom: 8 }}>Sistem Hatası</h2>
          <p style={{ color: '#9ca3af', fontSize: 14, marginBottom: 18 }}>
            Panelde kritik bir hata oluştu ve kayıt altına alındı.
          </p>
          <button
            onClick={reset}
            style={{ background: '#4f46e5', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}
          >
            Yeniden Yükle
          </button>
        </div>
      </body>
    </html>
  );
}

