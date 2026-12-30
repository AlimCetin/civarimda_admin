'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  MessageCircleWarning,
  RefreshCw,
  CheckCircle2,
  EyeOff,
  Trash2,
  MapPin,
  Flag,
  Ban,
  Lock,
  Unlock,
  ShieldAlert,
} from 'lucide-react';
import api from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import {
  AdminConfessionItem,
  ConfessionAuthorSummary,
  ConfessionStatus,
} from '../../lib/types';

export default function ConfessionsAdminPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<AdminConfessionItem[]>([]);
  const [violators, setViolators] = useState<ConfessionAuthorSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<ConfessionStatus | ''>('');
  const [cityFilter, setCityFilter] = useState('');
  const [moderatingUserId, setModeratingUserId] = useState<string | null>(null);

  const loadConfessions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAdminConfessions({
        status: statusFilter || undefined,
        city: cityFilter.trim() || undefined,
        limit: 50,
      });
      setItems(res.items || []);
      setViolators(res.violators || []);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'İtiraflar yüklenemedi.', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, cityFilter, showToast]);

  const handleModerateAuthor = async (
    userId: string,
    fullName: string,
    action: 'confession_lock' | 'confession_unlock' | 'account_ban' | 'account_unban',
    durationHours?: number,
  ) => {
    setModeratingUserId(userId);
    try {
      await api.moderateConfessionAuthor(userId, { action, durationHours });
      const msg =
        action === 'confession_lock'
          ? `${fullName} için itiraf paylaşımı ${durationHours || 24} saat kapatıldı.`
          : action === 'confession_unlock'
            ? `${fullName} itiraf kilidi kaldırıldı.`
            : action === 'account_ban'
              ? `${fullName} hesabı kalıcı olarak banlandı.`
              : `${fullName} hesap banı kaldırıldı.`;
      showToast(msg, 'success');
      await loadConfessions();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'İşlem başarısız.', 'error');
    } finally {
      setModeratingUserId(null);
    }
  };

  useEffect(() => {
    let active = true;
    api
      .getAdminConfessions({
        status: statusFilter || undefined,
        city: cityFilter.trim() || undefined,
        limit: 50,
      })
      .then((res) => {
        if (!active) return;
        setItems(res.items || []);
        setViolators(res.violators || []);
      })
      .catch((err: unknown) => {
        if (!active) return;
        showToast(err instanceof Error ? err.message : 'İtiraflar yüklenemedi.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, cityFilter, showToast]);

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
                      <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                        <span>Beğeni: {c.likeCount} • Yorum: {c.commentCount}</span>
                        {c.author && (
                          <Link href={`/users/${c.author.id}`} style={{ color: '#38bdf8', textDecoration: 'underline' }}>
                            Yazar: {c.author.fullName}
                          </Link>
                        )}
                        {c.author && c.author.confessionStrikeCount > 0 && (
                          <span className="badge badge-warning" style={{ fontSize: 10 }}>
                            {c.author.confessionStrikeCount} Küfür/İhlal Uyarısı
                          </span>
                        )}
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
                      <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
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
                        {c.author && (
                          <button
                            onClick={() =>
                              handleModerateAuthor(
                                c.author!.id,
                                c.author!.fullName,
                                c.author!.isPermanentlyBanned ? 'account_unban' : 'account_ban',
                              )
                            }
                            disabled={moderatingUserId === c.author.id}
                            className={c.author.isPermanentlyBanned ? 'btn btn-secondary btn-sm' : 'btn btn-danger btn-sm'}
                            title={c.author.isPermanentlyBanned ? 'Hesap Banını Kaldır' : 'Yazarı Banla'}
                          >
                            <Ban size={14} />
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

      {/* Küfür / İhlal Uyarı Listesi */}
      <div className="glass-card" style={{ marginTop: 22, padding: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <ShieldAlert size={18} color="#f59e0b" />
          Küfür / Kural İhlali Yapan Kullanıcılar
        </h2>
        {violators.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--text-dim)' }}>
            Henüz küfür/hakaret uyarısı veya itiraf kilidi alan kullanıcı yok.
          </p>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Kullanıcı</th>
                  <th>İhlal Sayısı</th>
                  <th>İtiraf Durumu</th>
                  <th style={{ textAlign: 'right' }}>İşlem</th>
                </tr>
              </thead>
              <tbody>
                {violators.map((v) => {
                  const isConfessionLocked = Boolean(
                    v.confessionLockedUntil && new Date(v.confessionLockedUntil) > new Date(),
                  );
                  return (
                    <tr key={v.id}>
                      <td>
                        <Link href={`/users/${v.id}`} style={{ color: '#38bdf8', fontWeight: 600, textDecoration: 'underline' }}>
                          {v.fullName}
                        </Link>
                      </td>
                      <td>
                        <span className="badge badge-warning">{v.confessionStrikeCount} Uyarı</span>
                      </td>
                      <td>
                        {v.isPermanentlyBanned ? (
                          <span className="badge badge-danger">Hesap Banlı</span>
                        ) : isConfessionLocked ? (
                          <span className="badge badge-danger">
                            Kilitli ({new Date(v.confessionLockedUntil!).toLocaleString('tr-TR')} tarihine kadar)
                          </span>
                        ) : (
                          <span className="badge badge-neutral">Uyarıldı (Açık)</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          {isConfessionLocked ? (
                            <button
                              className="btn btn-secondary btn-sm"
                              disabled={moderatingUserId === v.id}
                              onClick={() => handleModerateAuthor(v.id, v.fullName, 'confession_unlock')}
                            >
                              <Unlock size={13} /> Kilidi Aç
                            </button>
                          ) : (
                            <button
                              className="btn btn-secondary btn-sm"
                              disabled={moderatingUserId === v.id}
                              onClick={() => handleModerateAuthor(v.id, v.fullName, 'confession_lock', 24)}
                            >
                              <Lock size={13} /> 24s Kapat
                            </button>
                          )}
                          {v.isPermanentlyBanned ? (
                            <button
                              className="btn btn-secondary btn-sm"
                              disabled={moderatingUserId === v.id}
                              onClick={() => handleModerateAuthor(v.id, v.fullName, 'account_unban')}
                            >
                              Banı Kaldır
                            </button>
                          ) : (
                            <button
                              className="btn btn-danger btn-sm"
                              disabled={moderatingUserId === v.id}
                              onClick={() => handleModerateAuthor(v.id, v.fullName, 'account_ban')}
                            >
                              <Ban size={13} /> Banla
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
