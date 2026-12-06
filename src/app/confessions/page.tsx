'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  MessageCircleWarning,
  RefreshCw,
  CheckCircle2,
  EyeOff,
  Trash2,
  MapPin,
  Flag,
} from 'lucide-react';
import api from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { AdminConfessionItem, ConfessionStatus } from '../../lib/types';

export default function ConfessionsAdminPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<AdminConfessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<ConfessionStatus | ''>('');
  const [cityFilter, setCityFilter] = useState('');

  const loadConfessions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAdminConfessions({
        status: statusFilter || undefined,
        city: cityFilter.trim() || undefined,
        limit: 50,
      });
      setItems(res.items || []);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'İtiraflar yüklenemedi.', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, cityFilter, showToast]);

  useEffect(() => {
    loadConfessions();
  }, [loadConfessions]);

  const handleStatusChange = async (id: string, status: ConfessionStatus) => {
    try {
      await api.updateAdminConfessionStatus(id, status);
      showToast('İtiraf durumu güncellendi.', 'success');
      await loadConfessions();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'İşlem başarısız.', 'error');
    }
  };

  const getStatusBadge = (status: ConfessionStatus) => {
    if (status === 'active') return <span className="badge badge-success">Yayında</span>;
    if (status === 'hidden_by_reports')
      return <span className="badge badge-warning">Şikayetle Gizlendi</span>;
    return <span className="badge badge-danger">Kaldırıldı</span>;
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 10 }}>
            <MessageCircleWarning size={24} color="#c084fc" />
            <span>Bölgesel İtiraf Moderasyonu</span>
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
            Anonim bölgesel itirafları denetleyin, 3 şikayetle otomatik gizlenen içerikleri onaylayın veya kalıcı kaldırın
          </p>
        </div>
        <button onClick={loadConfessions} className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          <span>Yenile</span>
        </button>
      </div>

      {/* Filtreler */}
      <div className="glass-card" style={{ padding: 16, marginBottom: 20, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <select
          className="input-field"
          style={{ width: 220 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ConfessionStatus | '')}
        >
          <option value="">Tüm Durumlar</option>
          <option value="hidden_by_reports">Şikayetle Gizlenenler</option>
          <option value="active">Yayındakiler</option>
          <option value="removed">Kaldırılanlar</option>
        </select>
        <input
          type="text"
          className="input-field"
          style={{ width: 220 }}
          placeholder="Şehir filtrele (örn: İstanbul)"
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
        />
        <button onClick={loadConfessions} className="btn btn-primary">Filtrele</button>
      </div>

      {/* Tablo */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>İtiraf İçeriği</th>
                <th>Bölge / Şehir</th>
                <th>Şikayet</th>
                <th>Durum</th>
                <th>Tarih</th>
                <th style={{ textAlign: 'right' }}>Moderasyon</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '40px 0' }}>Yükleniyor...</td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-dim)' }}>
                    Gösterilecek itiraf kaydı bulunamadı.
                  </td>
                </tr>
              ) : (
                items.map((c) => (
                  <tr key={c.id}>
                    <td style={{ maxWidth: 420 }}>
                      <p style={{ color: '#fff', fontSize: 13, lineHeight: 1.5, margin: 0 }}>{c.text}</p>
                      <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>
                        Beğeni: {c.likeCount} • Yorum: {c.commentCount}
                      </div>
                    </td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#38bdf8', fontSize: 12, fontWeight: 600 }}>
                        <MapPin size={13} /> {c.city || 'Belirtilmemiş'}
                      </span>
                    </td>
                    <td>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          color: c.reportCount >= 3 ? '#f87171' : 'var(--text-muted)',
                          fontWeight: 700,
                        }}
                      >
                        <Flag size={13} /> {c.reportCount}
                      </span>
                    </td>
                    <td>{getStatusBadge(c.status)}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {new Date(c.createdAt).toLocaleString('tr-TR')}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        {c.status !== 'active' && (
                          <button
                            onClick={() => handleStatusChange(c.id, 'active')}
                            className="btn btn-secondary btn-sm"
                            title="Yayına Al"
                          >
                            <CheckCircle2 size={14} color="#4ade80" />
                          </button>
                        )}
                        {c.status === 'active' && (
                          <button
                            onClick={() => handleStatusChange(c.id, 'hidden_by_reports')}
                            className="btn btn-secondary btn-sm"
                            title="Gizle"
                          >
                            <EyeOff size={14} color="#fbbf24" />
                          </button>
                        )}
                        {c.status !== 'removed' && (
                          <button
                            onClick={() => handleStatusChange(c.id, 'removed')}
                            className="btn btn-danger btn-sm"
                            title="Kalıcı Kaldır"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
