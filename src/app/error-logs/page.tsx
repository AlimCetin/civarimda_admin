'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Bug,
  RefreshCw,
  CheckCircle2,
  Server,
  Smartphone,
  Monitor,
  Eye,
} from 'lucide-react';
import { Modal } from '../../components/Modal';
import { useToast } from '../../context/ToastContext';
import api from '../../lib/api';
import { SystemErrorLog, SystemErrorSource } from '../../lib/types';

export default function ErrorLogsPage() {
  const { showToast } = useToast();

  const [items, setItems] = useState<SystemErrorLog[]>([]);
  const [stats, setStats] = useState({
    unresolvedCount: 0,
    backendCount: 0,
    mobileCount: 0,
    adminCount: 0,
  });
  const [sourceFilter, setSourceFilter] = useState<SystemErrorSource | ''>('');
  const [resolvedFilter, setResolvedFilter] = useState<'all' | 'false' | 'true'>('false');
  const [loading, setLoading] = useState(true);
  const [selectedError, setSelectedError] = useState<SystemErrorLog | null>(null);

  const fetchErrors = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getErrorLogs({
        source: sourceFilter || undefined,
        isResolved: resolvedFilter === 'all' ? undefined : resolvedFilter === 'true',
        limit: 50,
      });
      setItems(res.items || []);
      if (res.stats) setStats(res.stats);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Hata kayıtları yüklenemedi.', 'error');
    } finally {
      setLoading(false);
    }
  }, [sourceFilter, resolvedFilter, showToast]);

  useEffect(() => {
    fetchErrors();
  }, [fetchErrors]);

  const handleToggleResolve = async (entry: SystemErrorLog) => {
    try {
      await api.resolveErrorLog(entry.id, !entry.isResolved);
      showToast(
        entry.isResolved ? 'Kayıt yeniden açık olarak işaretlendi.' : 'Hata çözüldü olarak işaretlendi.',
        'success',
      );
      await fetchErrors();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Durum güncellenemedi.', 'error');
    }
  };

  const getSourceBadge = (source: SystemErrorSource) => {
    if (source === 'backend') {
      return (
        <span className="badge badge-danger" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <Server size={12} /> Backend
        </span>
      );
    }
    if (source === 'mobile') {
      return (
        <span className="badge badge-warning" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <Smartphone size={12} /> Mobil
        </span>
      );
    }
    return (
      <span className="badge badge-info" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <Monitor size={12} /> Admin
      </span>
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Bug size={24} color="#f87171" />
            <span>Canlı Sistem Hata Takibi</span>
          </h1>
          <p className="page-subtitle">
            Backend 5xx hatalarını, Mobil uygulama çökmelerini ve Admin arayüz hatalarını tek merkezden takip edin
          </p>
        </div>
        <button onClick={fetchErrors} className="btn btn-secondary">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Yenile</span>
        </button>
      </div>

      {/* Özet Kartları */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Açık Hatalar</span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#f87171', marginTop: 4 }}>{stats.unresolvedCount}</p>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Backend (5xx)</span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#fb923c', marginTop: 4 }}>{stats.backendCount}</p>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Mobil Çökmeler</span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#fbbf24', marginTop: 4 }}>{stats.mobileCount}</p>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Admin Hataları</span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#38bdf8', marginTop: 4 }}>{stats.adminCount}</p>
        </div>
      </div>

      {/* Filtreler */}
      <div className="glass-card" style={{ padding: 14, marginBottom: 20, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <select
          className="select-field"
          style={{ width: 180 }}
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value as SystemErrorSource | '')}
        >
          <option value="">Tüm Kaynaklar</option>
          <option value="backend">Backend</option>
          <option value="mobile">Mobil</option>
          <option value="admin">Admin Web</option>
        </select>

        <select
          className="select-field"
          style={{ width: 180 }}
          value={resolvedFilter}
          onChange={(e) => setResolvedFilter(e.target.value as 'all' | 'false' | 'true')}
        >
          <option value="false">Açık (Çözülmemiş)</option>
          <option value="true">Çözülenler</option>
          <option value="all">Tümü</option>
        </select>
      </div>

      {/* Tablo */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Kaynak</th>
                <th>Hata Mesajı</th>
                <th>Yol / Cihaz</th>
                <th>Durum</th>
                <th>Tarih</th>
                <th style={{ textAlign: 'right' }}>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0' }}>
                    <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 8px', color: 'var(--primary)' }} />
                    <p style={{ color: 'var(--text-muted)' }}>Hata kayıtları yükleniyor...</p>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-dim)' }}>
                    Seçili kriterlerde hata kaydı bulunmuyor.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id}>
                    <td>{getSourceBadge(item.source)}</td>
                    <td>
                      <div style={{ fontWeight: 600, color: '#fff', maxWidth: 340, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.message}
                      </div>
                      {item.statusCode && (
                        <span style={{ fontSize: 11, color: '#f87171' }}>HTTP {item.statusCode}</span>
                      )}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {item.method ? `${item.method} ` : ''}
                      {item.path || item.deviceInfo || '-'}
                    </td>
                    <td>
                      <span className={`badge ${item.isResolved ? 'badge-success' : 'badge-warning'}`}>
                        {item.isResolved ? 'Çözüldü' : 'Açık'}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {new Date(item.createdAt).toLocaleString('tr-TR')}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button onClick={() => setSelectedError(item)} className="btn btn-secondary btn-sm" title="Detay / Stack">
                          <Eye size={13} />
                        </button>
                        <button
                          onClick={() => handleToggleResolve(item)}
                          className={`btn btn-sm ${item.isResolved ? 'btn-secondary' : 'btn-primary'}`}
                          title={item.isResolved ? 'Tekrar Aç' : 'Çözüldü İşaretle'}
                        >
                          <CheckCircle2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Hata Detay Modalı */}
      <Modal isOpen={!!selectedError} onClose={() => setSelectedError(null)} title="Hata Detayı & Stack Trace" maxWidth={640}>
        {selectedError && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>{getSourceBadge(selectedError.source)}</div>
            <p style={{ fontWeight: 700, color: '#fff', fontSize: 14 }}>{selectedError.message}</p>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Yol: {selectedError.method || ''} {selectedError.path || '-'} | Cihaz: {selectedError.deviceInfo || '-'}
            </div>
            <pre
              style={{
                background: 'rgba(0,0,0,0.45)',
                padding: 12,
                borderRadius: 8,
                fontSize: 11,
                color: '#fca5a5',
                overflowX: 'auto',
                maxHeight: 300,
                whiteSpace: 'pre-wrap',
              }}
            >
              {selectedError.stack || 'Stack trace bulunmuyor.'}
            </pre>
          </div>
        )}
      </Modal>
    </div>
  );
}

