'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  User as UserIcon,
  Mail,
  Shield,
  Ban,
  CheckCircle2,
  AlertTriangle,
  Unlock,
  Trash2,
  Send,
  Store,
  Copy,
  RefreshCw,
} from 'lucide-react';
import api from '../../../lib/api';
import { User, UserRole } from '../../../lib/types';
import { useToast } from '../../../context/ToastContext';
import { useAuth } from '../../../context/AuthContext';
import { Modal } from '../../../components/Modal';

interface UserDetail extends User {
  followerCount?: number;
  followingCount?: number;
  postCount?: number;
  lastLoginAt?: string | null;
  recentActivity?: Array<{
    id: string;
    activityType: string;
    description: string;
    createdAt: string;
    admin?: { fullName?: string } | null;
  }>;
}

export default function UserDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { showToast } = useToast();
  const { user: currentUser } = useAuth();
  const userId = params?.id;

  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [msgTitle, setMsgTitle] = useState('Civarımda Yönetim Mesajı');
  const [msgBody, setMsgBody] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  const [isBanOpen, setIsBanOpen] = useState(false);
  const [banReason, setBanReason] = useState('');
  const [banDays, setBanDays] = useState('7');
  const [banPermanent, setBanPermanent] = useState(false);

  const [isWarnOpen, setIsWarnOpen] = useState(false);
  const [warnReason, setWarnReason] = useState('');

  const [isRoleOpen, setIsRoleOpen] = useState(false);
  const [newRole, setNewRole] = useState<UserRole>('user');

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteReason, setDeleteReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const res = (await api.getUserById(userId)) as UserDetail;
      setDetail(res);
      setNewRole((res.role as UserRole) || 'user');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Kullanıcı detayları alınamadı.', 'error');
    } finally {
      setLoading(false);
    }
  }, [userId, showToast]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    api
      .getUserById(userId)
      .then((res) => {
        if (!active) return;
        const d = res as UserDetail;
        setDetail(d);
        setNewRole((d.role as UserRole) || 'user');
      })
      .catch((err: unknown) => {
        if (active) {
          showToast(err instanceof Error ? err.message : 'Kullanıcı detayları alınamadı.', 'error');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId, showToast]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    if (!msgBody.trim()) {
      showToast('Lütfen gönderilecek mesajı yazın.', 'warning');
      return;
    }
    setSendingMsg(true);
    try {
      await api.sendMessageToUser(detail.id, {
        title: msgTitle.trim() || 'Civarımda Yönetim Mesajı',
        message: msgBody.trim(),
      });
      showToast('Mesaj ve bildirim kullanıcıya gönderildi.', 'success');
      setMsgBody('');
      await loadDetail();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Mesaj gönderilemedi.', 'error');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleBan = async () => {
    if (!detail || !banReason.trim()) {
      showToast('Yasaklama sebebi giriniz.', 'warning');
      return;
    }
    setActionLoading(true);
    try {
      await api.banUser(detail.id, {
        reason: banReason.trim(),
        durationDays: banPermanent ? undefined : parseInt(banDays, 10),
        isPermanent: banPermanent,
      });
      showToast('Kullanıcı yasaklandı.', 'success');
      setIsBanOpen(false);
      await loadDetail();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'İşlem başarısız.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnban = async () => {
    if (!detail) return;
    setActionLoading(true);
    try {
      await api.unbanUser(detail.id);
      showToast('Kullanıcı yasağı kaldırıldı.', 'success');
      await loadDetail();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'İşlem başarısız.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnlock = async () => {
    if (!detail) return;
    setActionLoading(true);
    try {
      await api.unlockUser(detail.id);
      showToast('Giriş kilidi açıldı.', 'success');
      await loadDetail();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'İşlem başarısız.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleWarn = async () => {
    if (!detail) return;
    setActionLoading(true);
    try {
      await api.warnUser(detail.id, warnReason.trim() || undefined);
      showToast('Kullanıcıya uyarı gönderildi.', 'success');
      setIsWarnOpen(false);
      setWarnReason('');
      await loadDetail();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Uyarı gönderilemedi.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRoleChange = async () => {
    if (!detail) return;
    setActionLoading(true);
    try {
      await api.changeUserRole(detail.id, newRole);
      showToast(`Kullanıcı rolü ${newRole} olarak güncellendi.`, 'success');
      setIsRoleOpen(false);
      await loadDetail();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Rol değiştirilemedi.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!detail) return;
    setActionLoading(true);
    try {
      await api.deleteUser(detail.id, deleteReason.trim() || undefined);
      showToast(`${detail.fullName} hesabı silindi.`, 'success');
      setIsDeleteOpen(false);
      router.push('/users');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Kullanıcı silinemedi.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading && !detail) {
    return (
      <div className="glass-card" style={{ padding: 32, color: 'var(--text-muted)' }}>
        Kullanıcı bilgileri yükleniyor...
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="glass-card" style={{ padding: 32 }}>
        <p style={{ color: '#ef4444', marginBottom: 12 }}>Kullanıcı bulunamadı.</p>
        <Link href="/users" className="btn btn-secondary">
          <ArrowLeft size={15} />
          Kullanıcılara Dön
        </Link>
      </div>
    );
  }

  const isBanned =
    detail.isPermanentlyBanned || (detail.bannedUntil && new Date(detail.bannedUntil) > new Date());
  const isAdminActor = currentUser?.role === 'admin' || currentUser?.role === 'super_admin';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Link href="/users" className="btn btn-secondary" style={{ padding: '8px 12px' }}>
            <ArrowLeft size={15} />
            Kullanıcılar
          </Link>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
              {detail.fullName}
              {detail.isVerified && <CheckCircle2 size={18} color="#38bdf8" />}
            </h1>
            <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="badge badge-primary">{detail.role}</span>
              {isBanned ? (
                <span className="badge badge-danger">
                  {detail.isPermanentlyBanned ? 'Kalıcı Ban' : 'Süreli Ban'}
                </span>
              ) : (
                <span className="badge badge-success">Aktif</span>
              )}
              {detail.isBusiness && (
                <span className="badge badge-info">
                  <Store size={11} style={{ marginRight: 4 }} />
                  {detail.businessName || 'İşletme'}
                </span>
              )}
            </div>
          </div>
        </div>
        <button className="btn btn-secondary" onClick={loadDetail} disabled={loading}>
          <RefreshCw size={15} />
          Yenile
        </button>
      </div>

      {/* Main Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, alignItems: 'start' }}>
        {/* Left: User Info */}
        <div className="glass-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
            <UserIcon size={17} color="#38bdf8" />
            Kullanıcı Bilgileri
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#e2e8f0' }}>
            <Mail size={14} color="#94a3b8" />
            <span>{detail.email || 'E-posta kayıtlı değil'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)' }}>
            <span><strong>ID:</strong> {detail.id}</span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(detail.id);
                showToast('ID kopyalandı.', 'info');
              }}
              style={{ background: 'transparent', border: 'none', color: '#38bdf8', cursor: 'pointer' }}
            >
              <Copy size={13} />
            </button>
          </div>
          <div><strong>Biyografi:</strong> {detail.bio || '—'}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 4 }}>
            <div style={{ padding: 10, borderRadius: 10, background: 'rgba(255,255,255,0.03)', textAlign: 'center' }}>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>{detail.postCount ?? 0}</div>
              <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>Gönderi</div>
            </div>
            <div style={{ padding: 10, borderRadius: 10, background: 'rgba(255,255,255,0.03)', textAlign: 'center' }}>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>{detail.followerCount ?? 0}</div>
              <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>Takipçi</div>
            </div>
            <div style={{ padding: 10, borderRadius: 10, background: 'rgba(255,255,255,0.03)', textAlign: 'center' }}>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#f59e0b' }}>{detail.warningCount ?? 0}</div>
              <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>Uyarı</div>
            </div>
          </div>
          <div><strong>Son Giriş:</strong> {detail.lastLoginAt ? new Date(detail.lastLoginAt).toLocaleString('tr-TR') : '—'}</div>
          <div><strong>Kayıt Tarihi:</strong> {new Date(detail.createdAt).toLocaleString('tr-TR')}</div>

          {detail.isBusiness && (
            <div style={{ marginTop: 8, paddingTop: 12, borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontWeight: 700, color: '#38bdf8' }}>İşletme Bilgileri</div>
              <div><strong>İşletme:</strong> {detail.businessName || '—'} ({detail.businessCategory || '—'})</div>
              <div><strong>Telefon:</strong> {detail.businessPhone || '—'}</div>
              <div><strong>Şehir / Adres:</strong> {detail.businessCity || '—'} / {detail.businessAddress || '—'}</div>
              <div><strong>Onay Durumu:</strong> {detail.businessVerified ? 'Onaylı' : 'Onay Bekliyor'}</div>
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
            {detail.isLocked && (
              <button className="btn btn-success btn-sm" onClick={handleUnlock} disabled={actionLoading}>
                <Unlock size={14} /> Kilidi Aç
              </button>
            )}
            {isBanned ? (
              <button className="btn btn-success btn-sm" onClick={handleUnban} disabled={actionLoading}>
                <CheckCircle2 size={14} /> Yasağı Kaldır
              </button>
            ) : (
              <button className="btn btn-danger btn-sm" onClick={() => setIsBanOpen(true)} disabled={actionLoading}>
                <Ban size={14} /> Banla
              </button>
            )}
            <button className="btn btn-secondary btn-sm" onClick={() => setIsWarnOpen(true)} disabled={actionLoading}>
              <AlertTriangle size={14} /> Uyar
            </button>
            {isAdminActor && (
              <button className="btn btn-secondary btn-sm" onClick={() => setIsRoleOpen(true)} disabled={actionLoading}>
                <Shield size={14} /> Rol Değiştir
              </button>
            )}
            {isAdminActor && currentUser?.id !== detail.id && (
              <button
                className="btn btn-danger btn-sm"
                onClick={() => setIsDeleteOpen(true)}
                disabled={actionLoading}
              >
                <Trash2 size={14} /> Kullanıcıyı Sil
              </button>
            )}
          </div>
        </div>

        {/* Right: Send Message to User */}
        <form onSubmit={handleSendMessage} className="glass-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Send size={17} color="#38bdf8" />
            Kullanıcıya Mesaj Gönder
          </h2>
          <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Gönderdiğiniz mesaj kullanıcının uygulama içi bildirim kutusuna düşer ve cihazına anlık push bildirimi olarak iletilir.
          </p>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
              Mesaj Başlığı
            </label>
            <input
              className="input"
              maxLength={100}
              value={msgTitle}
              onChange={(e) => setMsgTitle(e.target.value)}
            />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
              Mesaj İçeriği
            </label>
            <textarea
              className="input"
              rows={5}
              maxLength={1000}
              placeholder="Kullanıcıya iletmek istediğiniz mesajı yazın..."
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              style={{ resize: 'vertical' }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={sendingMsg}>
              <Send size={15} />
              {sendingMsg ? 'Gönderiliyor...' : 'Mesajı Gönder'}
            </button>
          </div>
        </form>
      </div>

      {/* Recent Activity */}
      <div className="glass-card" style={{ padding: 22 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginBottom: 12 }}>
          Son Moderasyon & İşlem Geçmişi
        </h2>
        {!detail.recentActivity || detail.recentActivity.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--text-dim)' }}>Bu kullanıcı için kayıtlı admin işlemi yok.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {detail.recentActivity.map((act) => (
              <div
                key={act.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                  fontSize: 13,
                }}
              >
                <div>
                  <span style={{ color: '#fff', fontWeight: 600 }}>{act.description}</span>
                  <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 2 }}>
                    İşlemi yapan: {act.admin?.fullName || 'Sistem'}
                  </div>
                </div>
                <span style={{ fontSize: 11, color: 'var(--text-dim)', whiteSpace: 'nowrap' }}>
                  {new Date(act.createdAt).toLocaleString('tr-TR')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Ban Modal */}
      <Modal isOpen={isBanOpen} onClose={() => setIsBanOpen(false)} title="Kullanıcıyı Yasakla">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#e2e8f0' }}>
            <input type="checkbox" checked={banPermanent} onChange={(e) => setBanPermanent(e.target.checked)} />
            Kalıcı olarak yasakla
          </label>
          {!banPermanent && (
            <input
              className="input"
              type="number"
              min={1}
              value={banDays}
              onChange={(e) => setBanDays(e.target.value)}
              placeholder="Gün sayısı"
            />
          )}
          <textarea
            className="input"
            rows={3}
            placeholder="Yasaklama sebebi..."
            value={banReason}
            onChange={(e) => setBanReason(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button className="btn btn-secondary" onClick={() => setIsBanOpen(false)}>İptal</button>
            <button className="btn btn-danger" onClick={handleBan} disabled={actionLoading}>Yasakla</button>
          </div>
        </div>
      </Modal>

      {/* Warn Modal */}
      <Modal isOpen={isWarnOpen} onClose={() => setIsWarnOpen(false)} title="Uyarı Gönder">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <textarea
            className="input"
            rows={3}
            placeholder="Uyarı sebebi (opsiyonel)..."
            value={warnReason}
            onChange={(e) => setWarnReason(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button className="btn btn-secondary" onClick={() => setIsWarnOpen(false)}>İptal</button>
            <button className="btn btn-primary" onClick={handleWarn} disabled={actionLoading}>Uyarı Gönder</button>
          </div>
        </div>
      </Modal>

      {/* Role Modal */}
      <Modal isOpen={isRoleOpen} onClose={() => setIsRoleOpen(false)} title="Rol Değiştir">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <select className="input" value={newRole} onChange={(e) => setNewRole(e.target.value as UserRole)}>
            <option value="user">user</option>
            <option value="moderator">moderator</option>
            <option value="admin">admin</option>
            <option value="super_admin">super_admin</option>
          </select>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button className="btn btn-secondary" onClick={() => setIsRoleOpen(false)}>İptal</button>
            <button className="btn btn-primary" onClick={handleRoleChange} disabled={actionLoading}>Kaydet</button>
          </div>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal isOpen={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} title="Kullanıcıyı Sil">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p style={{ fontSize: 13, color: '#fca5a5' }}>
            <strong>{detail.fullName}</strong> hesabı kalıcı olarak devre dışı bırakılacak, tüm oturumları ve bildirim tokenları iptal edilecektir.
          </p>
          <textarea
            className="input"
            rows={3}
            placeholder="Silme sebebi (opsiyonel)..."
            value={deleteReason}
            onChange={(e) => setDeleteReason(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button className="btn btn-secondary" onClick={() => setIsDeleteOpen(false)}>İptal</button>
            <button className="btn btn-danger" onClick={handleDeleteUser} disabled={actionLoading}>
              {actionLoading ? 'Siliniyor...' : 'Evet, Kullanıcıyı Sil'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
