'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function AdminError({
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
        message: error.message || 'Admin arayüz hatası',
        stack: error.stack ? error.stack.slice(0, 4000) : undefined,
        path: typeof window !== 'undefined' ? window.location.pathname : undefined,
        deviceInfo: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 200) : undefined,
      }),
    }).catch(() => {
      // Hata bildirimi kurtarma ekranını engellememeli
    });
  }, [error]);

  return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div className="glass-card" style={{ maxWidth: 460, padding: 32, textAlign: 'center' }}>
        <AlertTriangle size={40} color="#f87171" style={{ margin: '0 auto 12px' }} />
        <h2 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 8 }}>
          Beklenmedik Bir Hata Oluştu
        </h2>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>
          Hata teknik kayıt altına alındı. Sayfayı yeniden yüklemeyi deneyebilirsiniz.
        </p>
        <button onClick={reset} className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <RefreshCw size={15} />
          <span>Tekrar Dene</span>
        </button>
      </div>
    </div>
  );
}

