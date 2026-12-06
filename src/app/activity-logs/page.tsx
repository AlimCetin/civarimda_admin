'use client';

import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  FileCode,
  Lock,
  Search,
} from 'lucide-react';
import { Modal } from '../../components/Modal';
import { useToast } from '../../context/ToastContext';
import api from '../../lib/api';
import { ActivityLog, ActivityType, SecurityAuditLogItem, SecurityEventType } from '../../lib/types';

export default function ActivityLogsPage() {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'security' | 'admin'>('security');

  // Admin activity logs state
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState<ActivityType | ''>('');
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<ActivityLog | null>(null);

  // Security / Failed login audit logs state
  const [secLogs, setSecLogs] = useState<SecurityAuditLogItem[]>([]);
  const [secTotal, setSecTotal] = useState(0);
  const [secPage, setSecPage] = useState(1);
  const [secEventFilter, setSecEventFilter] = useState<SecurityEventType | ''>('');
  const [secEmailFilter, setSecEmailFilter] = useState('');
  const [secIpFilter, setSecIpFilter] = useState('');
  const [secSummary, setSecSummary] = useState({
    failedLast24h: 0,
    lockoutsLast24h: 0,
    activeLockedAccounts: 0,
  });
  const [secLoading, setSecLoading] = useState(true);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await api.getActivityLogs({
        page,
        limit: 20,
        activityType: typeFilter || undefined,
      });

      setLogs(res.logs || res.data || []);
      setTotal(res.total ?? res.pagination?.total ?? 0);
    } catch (err: any) {
      showToast(err.message || 'Yönetici günlükleri yüklenemedi.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchSecurityLogs = async () => {
    setSecLoading(true);
    try {
      const res = await api.getSecurityLogs({
        page: secPage,
        limit: 25,
        eventType: secEventFilter || undefined,
        email: secEmailFilter.trim() || undefined,
        ipAddress: secIpFilter.trim() || undefined,
      });
      setSecLogs(res.logs || []);
      setSecTotal(res.total ?? res.pagination?.total ?? 0);
      if (res.summary) setSecSummary(res.summary);
    } catch (err: any) {
      showToast(err.message || 'Giriş güvenlik günlükleri yüklenemedi.', 'error');
    } finally {
      setSecLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'admin') {
      fetchLogs();
    }
  }, [activeTab, page, typeFilter]);

  useEffect(() => {
    if (activeTab === 'security') {
      fetchSecurityLogs();
    }
  }, [activeTab, secPage, secEventFilter]);

  const totalPages = Math.ceil(total / 20) || 1;
  const secTotalPages = Math.ceil(secTotal / 25) || 1;

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  const getSecurityBadgeClass = (type: SecurityEventType) => {
    if (type === 'account_locked' || type === 'ip_rate_limited' || type === 'banned_login_attempt') {
      return 'badge-danger';
    }
    if (type === 'login_failed' || type === 'password_change_failed' || type === 'token_refresh_failed') {
      return 'badge-warning';
    }
    if (type === 'login_success' || type === 'account_unlocked') {
      return 'badge-success';
    }
    return 'badge-info';
  };

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <ShieldCheck size={24} color="#06b6d4" />
            <span>Güvenlik & Yönetici Günlükleri</span>
          </h1>
          <p className="page-subtitle">
            Hatalı giriş denemeleri, hesap kilitleri (brute-force koruması) ve yönetici denetim kayıtları
          </p>
        </div>
        <button
          onClick={activeTab === 'security' ? fetchSecurityLogs : fetchLogs}
          className="btn btn-secondary"
        >
          <RefreshCw
            size={14}
            className={(activeTab === 'security' ? secLoading : loading) ? 'animate-spin' : ''}
          />
          <span>Yenile</span>
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        <button
          onClick={() => setActiveTab('security')}
          className={`btn ${activeTab === 'security' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <ShieldAlert size={15} />
          <span>Hatalı Giriş & Güvenlik Logları</span>
        </button>
        <button
          onClick={() => setActiveTab('admin')}
          className={`btn ${activeTab === 'admin' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <ShieldCheck size={15} />
          <span>Yönetici İşlem Günlükleri</span>
        </button>
      </div>

      {activeTab === 'security' ? (
        <>
          {/* Summary KPI */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 20 }}>
            <div className="glass-card" style={{ padding: 18 }}>
              <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>SON 24 SAAT HATALI GİRİŞ</span>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#f59e0b', marginTop: 4 }}>
                {secSummary.failedLast24h}
              </div>
            </div>
            <div className="glass-card" style={{ padding: 18 }}>
              <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>SON 24 SAAT HESAP KİLİTLEME</span>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#ef4444', marginTop: 4 }}>
                {secSummary.lockoutsLast24h}
              </div>
            </div>
            <div className="glass-card" style={{ padding: 18 }}>
              <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>ŞU AN KİLİTLİ HESAP</span>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#38bdf8', marginTop: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Lock size={22} />
                <span>{secSummary.activeLockedAccounts}</span>
              </div>
            </div>
          </div>

          {/* Security Filter Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSecPage(1);
              fetchSecurityLogs();
            }}
            className="glass-card"
            style={{ padding: '16px 20px', marginBottom: 20, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}
          >
            <select
              className="select-field"
              value={secEventFilter}
              onChange={(e) => {
                setSecEventFilter(e.target.value as SecurityEventType | '');
                setSecPage(1);
              }}
              style={{ width: 220 }}
            >
              <option value="">Tüm Güvenlik Olayları</option>
              <option value="login_failed">Hatalı Giriş (login_failed)</option>
              <option value="account_locked">Hesap Kilitlendi (account_locked)</option>
              <option value="ip_rate_limited">IP Kilitlendi (ip_rate_limited)</option>
              <option value="banned_login_attempt">Banlı Giriş Denemesi</option>
              <option value="account_unlocked">Kilit Açıldı (account_unlocked)</option>
              <option value="login_success">Başarılı Giriş (login_success)</option>
              <option value="password_changed">Şifre Değişikliği</option>
              <option value="logout">Oturum Kapatma</option>
            </select>

            <input
              type="text"
              className="input-field"
              placeholder="E-posta filtrele..."
              value={secEmailFilter}
              onChange={(e) => setSecEmailFilter(e.target.value)}
              style={{ width: 220 }}
            />

            <input
              type="text"
              className="input-field"
              placeholder="IP adresi filtrele..."
              value={secIpFilter}
              onChange={(e) => setSecIpFilter(e.target.value)}
              style={{ width: 180 }}
            />

            <button type="submit" className="btn btn-primary btn-sm">
              <Search size={14} />
              <span>Filtrele</span>
            </button>
          </form>

          {/* Security Logs Table */}
          <div className="glass-card" style={{ overflow: 'hidden' }}>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Olay Türü</th>
                    <th>E-posta</th>
                    <th>IP Adresi</th>
                    <th>Deneme</th>
                    <th>Detay / Sebep</th>
                    <th>Tarih & Saat</th>
                  </tr>
                </thead>
                <tbody>
                  {secLoading ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0' }}>
                        <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 8px', color: 'var(--primary)' }} />
                        <p style={{ color: 'var(--text-muted)' }}>Güvenlik kayıtları yükleniyor...</p>
                      </td>
                    </tr>
                  ) : secLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-dim)' }}>
                        Güvenlik kaydı bulunamadı.
                      </td>
                    </tr>
                  ) : (
                    secLogs.map((log) => (
                      <tr key={log.id}>
                        <td>
                          <span className={`badge ${getSecurityBadgeClass(log.eventType)}`}>
                            {log.eventType}
                          </span>
                        </td>
                        <td>
                          <span style={{ color: '#fff', fontWeight: 500 }}>{log.email || '-'}</span>
                        </td>
                        <td>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#38bdf8' }}>
                            {log.ipAddress || '-'}
                          </span>
                        </td>
                        <td>
                          <span style={{ fontWeight: 600, color: (log.attemptCount || 0) >= 3 ? '#f87171' : 'var(--text-muted)' }}>
                            {log.attemptCount ?? '-'}
                          </span>
                        </td>
                        <td>
                          <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{log.reason || '-'}</span>
                        </td>
                        <td>
                          <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>{formatDate(log.createdAt)}</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div
              style={{
                padding: '16px 20px',
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 13,
                color: 'var(--text-muted)',
              }}
            >
              <div>
                Toplam <strong>{secTotal}</strong> güvenlik kaydı (Sayfa {secPage} / {secTotalPages})
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => setSecPage((p) => Math.max(p - 1, 1))}
                  disabled={secPage <= 1 || secLoading}
                  className="btn btn-secondary btn-sm"
                >
                  <ChevronLeft size={14} />
                  <span>Önceki</span>
                </button>
                <button
                  onClick={() => setSecPage((p) => Math.min(p + 1, secTotalPages))}
                  disabled={secPage >= secTotalPages || secLoading}
                  className="btn btn-secondary btn-sm"
                >
                  <span>Sonraki</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Admin Filter Bar */}
          <div className="glass-card" style={{ padding: '16px 20px', marginBottom: 20 }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                className="select-field"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as ActivityType | '');
                  setPage(1);
                }}
                style={{ width: 250 }}
              >
                <option value="">Tüm Aktivite Türleri</option>
                <option value="user_banned">🚫 Kullanıcı Yasaklama (user_banned)</option>
                <option value="user_unbanned">✅ Yasak Kaldırma (user_unbanned)</option>
                <option value="user_unlocked">🔓 Hesap Kilidi Açma (user_unlocked)</option>
                <option value="user_warned">⚠️ Uyarı Gönderme (user_warned)</option>
                <option value="role_changed">🛡️ Rol Değiştirme (role_changed)</option>
                <option value="post_deleted">🗑️ Gönderi Silme (post_deleted)</option>
                <option value="report_resolved">📋 Şikayet Çözümleme (report_resolved)</option>
                <option value="ad_created">📢 Reklam Oluşturma (ad_created)</option>
                <option value="ad_updated">✏️ Reklam Güncelleme (ad_updated)</option>
                <option value="ad_deleted">❌ Reklam Silme (ad_deleted)</option>
              </select>
            </div>
          </div>

          {/* Admin Activity Table */}
          <div className="glass-card" style={{ overflow: 'hidden' }}>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>İşlem Türü</th>
                    <th>Yönetici</th>
                    <th>Hedef</th>
                    <th>Gerekçe / Detay</th>
                    <th>Tarih & Saat</th>
                    <th style={{ textAlign: 'right' }}>Meta Detay</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0' }}>
                        <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 8px', color: 'var(--primary)' }} />
                        <p style={{ color: 'var(--text-muted)' }}>Günlükler yükleniyor...</p>
                      </td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-dim)' }}>
                        Kayıt bulunamadı.
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => {
                      const targetLabel =
                        log.targetUser?.fullName ||
                        log.targetUserId ||
                        log.targetPostId ||
                        log.targetId ||
                        '-';
                      const detailText = log.description || log.reason || '-';
                      const typeStr = String(log.activityType || '');
                      return (
                        <tr key={log.id}>
                          <td>
                            <span
                              className={`badge ${
                                typeStr.toLowerCase().includes('ban')
                                  ? 'badge-danger'
                                  : typeStr.toLowerCase().includes('role')
                                  ? 'badge-primary'
                                  : typeStr.toLowerCase().includes('warn')
                                  ? 'badge-warning'
                                  : 'badge-info'
                              }`}
                            >
                              {typeStr}
                            </span>
                          </td>
                          <td>
                            <span style={{ fontWeight: 600, color: '#fff' }}>
                              {log.admin?.fullName || log.adminId}
                            </span>
                          </td>
                          <td>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-dim)' }}>
                              {targetLabel.length > 18 ? `${targetLabel.substring(0, 14)}...` : targetLabel}
                            </span>
                          </td>
                          <td>
                            <span style={{ color: 'var(--text-muted)' }}>{detailText}</span>
                          </td>
                          <td>
                            <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>{formatDate(log.createdAt)}</span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              onClick={() => setSelectedLog(log)}
                              className="btn btn-ghost btn-sm"
                              title="JSON Detayını Gör"
                            >
                              <FileCode size={14} color="#818cf8" />
                              <span>Detay</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div
              style={{
                padding: '16px 20px',
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 13,
                color: 'var(--text-muted)',
              }}
            >
              <div>
                Toplam <strong>{total}</strong> denetim kaydı (Sayfa {page} / {totalPages})
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  disabled={page <= 1 || loading}
                  className="btn btn-secondary btn-sm"
                >
                  <ChevronLeft size={14} />
                  <span>Önceki</span>
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                  disabled={page >= totalPages || loading}
                  className="btn btn-secondary btn-sm"
                >
                  <span>Sonraki</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* --- METADATA MODAL --- */}
      <Modal
        isOpen={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        title="Aktivite Detay & Metadata"
        subtitle={`Log ID: ${selectedLog?.id}`}
        maxWidth={620}
      >
        {selectedLog && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ padding: 12, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>İŞLEM TÜRÜ</span>
                <p style={{ fontWeight: 600, color: '#fff', marginTop: 2 }}>{selectedLog.activityType}</p>
              </div>
              <div style={{ padding: 12, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>YÖNETİCİ</span>
                <p style={{ fontWeight: 600, color: '#818cf8', marginTop: 2, fontSize: 13 }}>
                  {selectedLog.admin?.fullName || selectedLog.adminId}
                </p>
              </div>
            </div>

            <div style={{ padding: 12, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
              <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>AÇIKLAMA & HEDEF</span>
              <p style={{ color: '#fff', marginTop: 2, fontSize: 13 }}>
                {selectedLog.description || selectedLog.reason || 'Yok'}
              </p>
              <p style={{ color: 'var(--text-dim)', marginTop: 4, fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                Hedef: {selectedLog.targetUserId || selectedLog.targetPostId || selectedLog.targetId || 'Yok'}
              </p>
            </div>

            <div>
              <span style={{ fontSize: 11, color: 'var(--text-dim)', fontWeight: 700 }}>HAM JSON METADATA</span>
              <pre
                style={{
                  background: '#090d16',
                  padding: 14,
                  borderRadius: 8,
                  fontSize: 12,
                  color: '#38bdf8',
                  fontFamily: 'var(--font-mono)',
                  overflowX: 'auto',
                  marginTop: 6,
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {JSON.stringify(selectedLog.metadata || {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
