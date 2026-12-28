'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Send,
  Smartphone,
  Users,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Sparkles,
  Clock,
  MapPin,
  Building2,
  UserCheck,
  Mail,
  Eye,
} from 'lucide-react';
import api from '../../lib/api';
import {
  AdminPushStats,
  PushAudienceType,
  PushCampaignItem,
  PushTargetScreen,
} from '../../lib/types';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../../components/Modal';

const TEMPLATES: Array<{
  label: string;
  title: string;
  body: string;
  audience: PushAudienceType;
  screen: PushTargetScreen;
}> = [
  {
    label: 'Hafta Sonu İndirimi',
    title: 'Civarımda Hafta Sonu Fırsatları!',
    body: 'Mahallendeki işletmelerin %20’ye varan indirim kodlarını hemen incele, fırsatı kaçırma.',
    audience: 'all',
    screen: 'discounts',
  },
  {
    label: 'Bölgesel Duyuru',
    title: 'Şehrinden Önemli Duyuru',
    body: 'Bölgendeki güncel haberler ve önemli gelişmeler Civarımda’da yayınlandı.',
    audience: 'city',
    screen: 'news',
  },
  {
    label: 'İşletmelere Özel',
    title: 'Kapı QR Kodunuzu Paylaşın',
    body: 'İşletmenize özel QR kodu indirip kapınıza asın, müşterilerinize kolayca ulaşın.',
    audience: 'business',
    screen: 'home',
  },
  {
    label: 'Uygulama Güncellemesi',
    title: 'Civarımda Yenilendi!',
    body: 'Daha hızlı randevu ve indirim deneyimi için uygulamayı açıp yenilikleri keşfedin.',
    audience: 'all',
    screen: 'home',
  },
];

const AUDIENCE_LABELS: Record<PushAudienceType, string> = {
  all: 'Tüm Kullanıcılar',
  city: 'Şehir Bazlı',
  business: 'Sadece İşletmeler',
  individual: 'Sadece Bireysel',
  single_user: 'Tek Kullanıcı (Test)',
};

const SCREEN_LABELS: Record<PushTargetScreen, string> = {
  home: 'Ana Sayfa',
  discounts: 'İndirimler',
  news: 'Haberler & Duyurular',
  appointments: 'Randevular',
};

export default function NotificationsPage() {
  const { showToast } = useToast();

  const [stats, setStats] = useState<AdminPushStats | null>(null);
  const [history, setHistory] = useState<PushCampaignItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<PushAudienceType>('all');
  const [targetCity, setTargetCity] = useState('');
  const [targetEmail, setTargetEmail] = useState('');
  const [targetScreen, setTargetScreen] = useState<PushTargetScreen>('home');

  const [previewCount, setPreviewCount] = useState<{
    targetUsersCount: number;
    targetTokensCount: number;
  } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, historyRes] = await Promise.all([
        api.getPushStats(),
        api.getPushHistory(1, 25),
      ]);
      setStats(statsRes);
      setHistory(historyRes.campaigns || []);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Bildirim verileri yüklenemedi.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    Promise.all([api.getPushStats(), api.getPushHistory(1, 25)])
      .then(([statsRes, historyRes]) => {
        if (!active) return;
        setStats(statsRes);
        setHistory(historyRes.campaigns || []);
      })
      .catch((err: unknown) => {
        if (!active) return;
        showToast(err instanceof Error ? err.message : 'Bildirim verileri yüklenemedi.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const handlePreviewCount = async (): Promise<{
    targetUsersCount: number;
    targetTokensCount: number;
  } | null> => {
    if (audience === 'city' && !targetCity.trim()) {
      showToast('Lütfen hedef şehir adını girin.', 'warning');
      return null;
    }
    if (audience === 'single_user' && !targetEmail.trim()) {
      showToast('Lütfen kullanıcı e-postası veya ID girin.', 'warning');
      return null;
    }

    setPreviewLoading(true);
    try {
      const res = await api.previewPushCount({
        audience,
        targetCity: audience === 'city' ? targetCity.trim() : undefined,
        targetEmail: audience === 'single_user' ? targetEmail.trim() : undefined,
      });
      setPreviewCount(res);
      return res;
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Hedef sayısı hesaplanamadı.', 'error');
      return null;
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleOpenConfirm = async () => {
    if (!title.trim()) {
      showToast('Bildirim başlığı zorunludur.', 'warning');
      return;
    }
    if (!body.trim()) {
      showToast('Bildirim mesajı zorunludur.', 'warning');
      return;
    }
    const counts = await handlePreviewCount();
    if (counts) {
      setConfirmOpen(true);
    }
  };

  const handleSend = async () => {
    setSending(true);
    try {
      const res = await api.sendAdminPush({
        title: title.trim(),
        body: body.trim(),
        audience,
        targetCity: audience === 'city' ? targetCity.trim() : undefined,
        targetEmail: audience === 'single_user' ? targetEmail.trim() : undefined,
        targetScreen,
      });
      showToast(
        `Bildirim gönderildi: ${res.sentCount}/${res.totalTargetTokens} cihaza ulaştı.`,
        res.sentCount > 0 ? 'success' : 'warning',
      );
      setConfirmOpen(false);
      setTitle('');
      setBody('');
      setPreviewCount(null);
      await loadData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Bildirim gönderilemedi.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 10 }}>
            <Bell size={24} color="#38bdf8" />
            Push Bildirim Merkezi
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
            Uygulama kapalıyken bile kullanıcılara şehir, rol veya tekil bazlı anlık bildirim gönderin.
          </p>
        </div>
        <button className="btn btn-secondary" onClick={loadData} disabled={loading}>
          <RefreshCw size={15} />
          Yenile
        </button>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        <div className="glass-card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Aktif Bildirim Cihazı</span>
            <Smartphone size={18} color="#38bdf8" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#fff', marginTop: 8 }}>
            {stats ? stats.activeDevicesCount : '—'}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>
            Android: {stats?.androidDevicesCount ?? 0} • iOS: {stats?.iosDevicesCount ?? 0}
          </div>
        </div>

        <div className="glass-card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Toplam Gönderim</span>
            <Send size={18} color="#22c55e" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#fff', marginTop: 8 }}>
            {stats ? stats.totalCampaigns : '—'}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>
            Kayıtlı toplu bildirim kampanyası
          </div>
        </div>

        <div className="glass-card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Son Gönderim</span>
            <Clock size={18} color="#f59e0b" />
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginTop: 12 }}>
            {stats?.lastSentAt ? new Date(stats.lastSentAt).toLocaleString('tr-TR') : 'Henüz yok'}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 6 }}>
            FCM 500’lü batch gönderim aktif
          </div>
        </div>
      </div>

      {/* Composer + Live Preview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1.4fr) minmax(280px, 1fr)', gap: 20, alignItems: 'start' }}>
        {/* Left: Form */}
        <div className="glass-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={17} color="#38bdf8" />
              Yeni Bildirim Oluştur
            </h2>
          </div>

          {/* Quick Templates */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                className="btn btn-secondary"
                style={{ fontSize: 12, padding: '6px 10px' }}
                onClick={() => {
                  setTitle(tpl.title);
                  setBody(tpl.body);
                  setAudience(tpl.audience);
                  setTargetScreen(tpl.screen);
                  setPreviewCount(null);
                }}
              >
                {tpl.label}
              </button>
            ))}
          </div>

          {/* Title */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>Bildirim Başlığı</label>
              <span style={{ fontSize: 11, color: title.length > 65 ? '#f59e0b' : 'var(--text-dim)' }}>
                {title.length}/100 (önerilen ≤ 65)
              </span>
            </div>
            <input
              className="input"
              maxLength={100}
              placeholder="Örn: Hafta sonuna özel %20 indirim!"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          {/* Body */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>Bildirim Metni</label>
              <span style={{ fontSize: 11, color: body.length > 180 ? '#f59e0b' : 'var(--text-dim)' }}>
                {body.length}/500 (önerilen ≤ 180)
              </span>
            </div>
            <textarea
              className="input"
              rows={3}
              maxLength={500}
              placeholder="Kullanıcıya gidecek kısa ve net mesajı yazın..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              style={{ resize: 'vertical', minHeight: 82 }}
            />
          </div>

          {/* Audience */}
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 8 }}>
              Hedef Kitle
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: 8 }}>
              {(
                [
                  { id: 'all', label: 'Tüm Kullanıcılar', icon: Users },
                  { id: 'city', label: 'Şehir Bazlı', icon: MapPin },
                  { id: 'business', label: 'İşletmeler', icon: Building2 },
                  { id: 'individual', label: 'Bireysel', icon: UserCheck },
                  { id: 'single_user', label: 'Tek Kullanıcı', icon: Mail },
                ] as const
              ).map((opt) => {
                const IconComp = opt.icon;
                const active = audience === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setAudience(opt.id);
                      setPreviewCount(null);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: active ? '1px solid #38bdf8' : '1px solid var(--border-subtle)',
                      background: active ? 'rgba(56, 189, 248, 0.14)' : 'rgba(255,255,255,0.02)',
                      color: active ? '#fff' : 'var(--text-muted)',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <IconComp size={15} color={active ? '#38bdf8' : 'currentColor'} />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Conditional City / Single User */}
          {audience === 'city' && (
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                Hedef Şehir
              </label>
              <input
                className="input"
                list="civarimda-cities"
                placeholder="Örn: İstanbul"
                value={targetCity}
                onChange={(e) => {
                  setTargetCity(e.target.value);
                  setPreviewCount(null);
                }}
              />
              <datalist id="civarimda-cities">
                {(stats?.availableCities || []).map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          )}

          {audience === 'single_user' && (
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                Kullanıcı E-posta veya ID (Test Gönderimi)
              </label>
              <input
                className="input"
                placeholder="Örn: isletme@a.com"
                value={targetEmail}
                onChange={(e) => {
                  setTargetEmail(e.target.value);
                  setPreviewCount(null);
                }}
              />
            </div>
          )}

          {/* Target Screen */}
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
              Bildirime Tıklanınca Açılacak Ekran
            </label>
            <select
              className="input"
              value={targetScreen}
              onChange={(e) => setTargetScreen(e.target.value as PushTargetScreen)}
            >
              <option value="home">Ana Sayfa</option>
              <option value="discounts">İndirimler</option>
              <option value="news">Haberler & Duyurular</option>
              <option value="appointments">Randevular</option>
            </select>
          </div>

          {previewCount && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                background: 'rgba(56, 189, 248, 0.1)',
                border: '1px solid rgba(56, 189, 248, 0.25)',
                fontSize: 13,
                color: '#e2e8f0',
              }}
            >
              Hedef kitle: <strong>{previewCount.targetUsersCount}</strong> kullanıcı /{' '}
              <strong>{previewCount.targetTokensCount}</strong> aktif cihaz tokenı
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap', marginTop: 4 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handlePreviewCount}
              disabled={previewLoading || sending}
            >
              <Eye size={15} />
              {previewLoading ? 'Hesaplanıyor...' : 'Hedef Sayısını Gör'}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleOpenConfirm}
              disabled={sending || previewLoading}
            >
              <Send size={15} />
              Bildirimi Gönder
            </button>
          </div>
        </div>

        {/* Right: Android Lockscreen Live Preview */}
        <div className="glass-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginBottom: 14 }}>
            Canlı Telefon Önizlemesi
          </h2>
          <div
            style={{
              background: 'linear-gradient(160deg, #0b1b32 0%, #152b4a 100%)',
              borderRadius: 24,
              padding: 18,
              border: '2px solid rgba(255,255,255,0.08)',
              minHeight: 270,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.85)', marginTop: 6 }}>
              <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: 1 }}>21:45</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)' }}>Pazar, 27 Aralık</div>
            </div>

            <div
              style={{
                background: 'rgba(255, 255, 255, 0.96)',
                borderRadius: 16,
                padding: 14,
                boxShadow: '0 10px 25px rgba(0,0,0,0.35)',
                marginTop: 22,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <div
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 6,
                    background: '#0b1b32',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Bell size={11} color="#38bdf8" />
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#334155' }}>
                  Civarımda • şimdi
                </span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', marginBottom: 3 }}>
                {title.trim() || 'Bildirim Başlığı Burada Görünür'}
              </div>
              <div style={{ fontSize: 12, color: '#475569', lineHeight: 1.4 }}>
                {body.trim() || 'Kullanıcılarınıza göndereceğiniz mesaj metni telefon ekranında bu şekilde görünür.'}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 18, fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>
              <span>Hedef: {AUDIENCE_LABELS[audience]}</span>
              <span>Ekran: {SCREEN_LABELS[targetScreen]}</span>
            </div>
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="glass-card" style={{ padding: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 16 }}>
          Gönderim Geçmişi
        </h2>
        {history.length === 0 ? (
          <p style={{ color: 'var(--text-dim)', fontSize: 13 }}>
            {loading ? 'Yükleniyor...' : 'Henüz admin panelinden gönderilmiş bildirim bulunmuyor.'}
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', textAlign: 'left' }}>
                  <th style={{ padding: '10px 8px' }}>Başlık & Mesaj</th>
                  <th style={{ padding: '10px 8px' }}>Hedef</th>
                  <th style={{ padding: '10px 8px' }}>Ulaşan / Hata</th>
                  <th style={{ padding: '10px 8px' }}>Gönderen</th>
                  <th style={{ padding: '10px 8px' }}>Tarih</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding: '12px 8px', maxWidth: 320 }}>
                      <div style={{ fontWeight: 700, color: '#fff' }}>{item.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{item.body}</div>
                    </td>
                    <td style={{ padding: '12px 8px' }}>
                      <span className="badge badge-primary">{AUDIENCE_LABELS[item.audience] || item.audience}</span>
                      {item.targetCity && (
                        <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>{item.targetCity}</div>
                      )}
                      {item.targetEmail && (
                        <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>{item.targetEmail}</div>
                      )}
                    </td>
                    <td style={{ padding: '12px 8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ color: '#22c55e', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700 }}>
                          <CheckCircle2 size={14} /> {item.sentCount}/{item.totalTargetTokens}
                        </span>
                        {item.failedCount > 0 && (
                          <span style={{ color: '#ef4444', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <XCircle size={14} /> {item.failedCount}
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>
                      {item.sentByAdminName || 'Admin'}
                    </td>
                    <td style={{ padding: '12px 8px', color: 'var(--text-dim)', whiteSpace: 'nowrap' }}>
                      {new Date(item.createdAt).toLocaleString('tr-TR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={confirmOpen}
        onClose={() => !sending && setConfirmOpen(false)}
        title="Bildirim Gönderimini Onayla"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ fontSize: 14, color: '#e2e8f0', lineHeight: 1.5 }}>
            <strong>{title}</strong> başlıklı bildirimi{' '}
            <strong>{previewCount?.targetTokensCount ?? 0} aktif cihaza</strong> (
            {AUDIENCE_LABELS[audience]}) göndermek üzeresiniz.
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button className="btn btn-secondary" onClick={() => setConfirmOpen(false)} disabled={sending}>
              İptal
            </button>
            <button className="btn btn-primary" onClick={handleSend} disabled={sending}>
              <Send size={15} />
              {sending ? 'Gönderiliyor...' : 'Onayla ve Gönder'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
