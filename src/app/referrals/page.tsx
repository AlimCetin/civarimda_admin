'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  QrCode,
  RefreshCw,
  Award,
  ExternalLink,
  ShieldAlert,
  Users,
  ScanLine,
  Save,
  CheckCircle2,
} from 'lucide-react';
import api from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { ReferralAdminOverview, ReferralRewardAdminItem } from '../../lib/types';

export default function ReferralsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<ReferralAdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [thresholdInput, setThresholdInput] = useState('500');
  const [savingThreshold, setSavingThreshold] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getReferralsAdminOverview();
      setData(res);
      setThresholdInput(String(res.rewardThreshold || 500));
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'QR referans verileri yüklenemedi.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleSaveThreshold = async () => {
    const val = Number(thresholdInput);
    if (!Number.isInteger(val) || val < 10) {
      showToast('Ödül eşiği en az 10 tam sayı olmalıdır.', 'warning');
      return;
    }
    setSavingThreshold(true);
    try {
      await api.updateReferralThreshold(val);
      showToast(`QR ödül eşiği ${val} doğrulanmış kullanıcı olarak güncellendi.`, 'success');
      await loadOverview();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Eşik güncellenemedi.', 'error');
    } finally {
      setSavingThreshold(false);
    }
  };

  const handleUpdateRewardStatus = async (
    reward: ReferralRewardAdminItem,
    status: 'granted' | 'pending_payout' | 'paid',
  ) => {
    try {
      await api.updateReferralReward(reward.id, { status });
      showToast('Ödül durumu güncellendi.', 'success');
      await loadOverview();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Ödül güncellenemedi.', 'error');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 10 }}>
            <QrCode size={24} color="#818cf8" />
            <span>İşletme QR Kodları & Kullanıcı Kazanım Ödülleri</span>
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
            Kapıya asılan işletme QR kodlarının tarama/kayıt performansını ve {data?.rewardThreshold ?? 500} kullanıcı ödüllerini takip edin ({data?.publicBaseUrl || 'https://civarimda.com.tr'})
          </p>
        </div>
        <button onClick={loadOverview} className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          <span>Yenile</span>
        </button>
      </div>

      {/* Dinamik DB Ödül Eşiği */}
      <div className="glass-card" style={{ padding: 18, marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Award size={18} color="#fbbf24" />
            <span>Ödül Eşiği Politikası (DB&apos;de Saklanır)</span>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
            İşletme bu kadar doğrulanmış yeni kullanıcı kazandırdığında sistem otomatik ücretsiz reklam paketi kredisi tanımlar.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input
            type="number"
            min={10}
            max={100000}
            className="input-field"
            style={{ width: 120 }}
            value={thresholdInput}
            onChange={(e) => setThresholdInput(e.target.value)}
          />
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>kullanıcı</span>
          <button
            onClick={handleSaveThreshold}
            disabled={savingThreshold}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <Save size={15} />
            <span>{savingThreshold ? 'Kaydediliyor...' : 'Kaydet'}</span>
          </button>
        </div>
      </div>

      {/* KPI Kartları */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div className="glass-card" style={{ padding: '16px 18px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <QrCode size={14} /> QR Sahibi İşletme
          </span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#fff', marginTop: 4 }}>{data?.summary.totalBusinesses ?? 0}</p>
        </div>
        <div className="glass-card" style={{ padding: '16px 18px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <ScanLine size={14} /> Toplam QR Okutma
          </span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#38bdf8', marginTop: 4 }}>{data?.summary.totalScans ?? 0}</p>
        </div>
        <div className="glass-card" style={{ padding: '16px 18px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Users size={14} /> Doğrulanmış Kullanıcı
          </span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#4ade80', marginTop: 4 }}>{data?.summary.totalVerified ?? 0}</p>
        </div>
        <div className="glass-card" style={{ padding: '16px 18px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldAlert size={14} /> Anti-Fraud Engellenen
          </span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#f87171', marginTop: 4 }}>{data?.summary.totalFlagged ?? 0}</p>
        </div>
        <div className="glass-card" style={{ padding: '16px 18px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Award size={14} /> Kazanılan Ödül
          </span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#fbbf24', marginTop: 4 }}>{data?.summary.totalRewards ?? 0}</p>
        </div>
      </div>

      {/* İşletme QR Liderlik Tablosu */}
      <div className="glass-card" style={{ overflow: 'hidden', marginBottom: 24 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)' }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>İşletme Bazlı QR Performansı</h2>
        </div>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>İşletme & Şehir</th>
                <th>QR Kodu</th>
                <th>Okutma</th>
                <th>Kayıt / Doğrulanmış</th>
                <th>Şüpheli</th>
                <th>Hedef İlerlemesi</th>
                <th style={{ textAlign: 'right' }}>Kapı Afişi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '40px 0' }}>Yükleniyor...</td>
                </tr>
              ) : !data || data.businesses.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-dim)' }}>
                    Henüz QR kodu oluşturan işletme bulunmuyor.
                  </td>
                </tr>
              ) : (
                data.businesses.map((biz) => (
                  <tr key={biz.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: '#fff' }}>{biz.businessName}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>{biz.city || 'Belirtilmemiş'}</div>
                    </td>
                    <td>
                      <code style={{ background: 'rgba(99,102,241,0.15)', color: '#a5b4fc', padding: '4px 8px', borderRadius: 6, fontWeight: 700 }}>
                        {biz.code}
                      </code>
                    </td>
                    <td style={{ fontWeight: 600, color: '#fff' }}>{biz.scanCount}</td>
                    <td>
                      <span style={{ color: '#4ade80', fontWeight: 700 }}>{biz.verifiedUserCount}</span>
                      <span style={{ color: 'var(--text-dim)', fontSize: 12 }}> / {biz.registeredUserCount}</span>
                    </td>
                    <td style={{ color: biz.flaggedFraudCount > 0 ? '#f87171' : 'var(--text-dim)' }}>
                      {biz.flaggedFraudCount}
                    </td>
                    <td style={{ minWidth: 160 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Sonraki: {biz.nextMilestone}</span>
                        <span style={{ color: '#818cf8', fontWeight: 700 }}>%{biz.progressPercent}</span>
                      </div>
                      <div style={{ height: 6, background: 'rgba(255,255,255,0.08)', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ width: `${biz.progressPercent}%`, height: '100%', background: '#6366f1' }} />
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <a
                        href={biz.posterUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        Afiş <ExternalLink size={12} />
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ödüller & Ödeme Takibi */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)' }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>Kazanılan Ödüller ve Ödeme Durumu</h2>
        </div>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Hedef</th>
                <th>Ödül Tipi</th>
                <th>Açıklama</th>
                <th>Durum</th>
                <th>Tarih</th>
                <th style={{ textAlign: 'right' }}>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {!data || data.rewards.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-dim)' }}>
                    Henüz ödüle ulaşan işletme yok.
                  </td>
                </tr>
              ) : (
                data.rewards.map((r) => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 700, color: '#fbbf24' }}>{r.milestoneReached} Kullanıcı</td>
                    <td>
                      <span className="badge badge-info">
                        {r.rewardType === 'free_ad_credit' ? 'Ücretsiz Reklam Kredisi' : 'Nakit Ödül'}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.note || '-'}</td>
                    <td>
                      <span
                        className={`badge ${
                          r.status === 'granted' || r.status === 'paid'
                            ? 'badge-success'
                            : 'badge-warning'
                        }`}
                      >
                        {r.status === 'granted'
                          ? 'Tanımlandı'
                          : r.status === 'paid'
                            ? 'Ödendi'
                            : 'Ödeme Bekliyor'}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {new Date(r.createdAt).toLocaleDateString('tr-TR')}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {r.status !== 'paid' && (
                        <button
                          onClick={() => handleUpdateRewardStatus(r, 'paid')}
                          className="btn btn-primary btn-sm"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <CheckCircle2 size={13} /> Ödendi İşaretle
                        </button>
                      )}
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
