'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Rocket,
  Upload,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Power,
  Trash2,
  Cloud,
} from 'lucide-react';
import { Modal } from '../../components/Modal';
import { useToast } from '../../context/ToastContext';
import api from '../../lib/api';
import { OtaReleaseItem, StorageQuotaStatus } from '../../lib/types';

export default function OtaUpdatesPage() {
  const { showToast } = useToast();

  const [releases, setReleases] = useState<OtaReleaseItem[]>([]);
  const [quota, setQuota] = useState<StorageQuotaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [platform, setPlatform] = useState<'android' | 'ios'>('android');
  const [channel, setChannel] = useState<'production' | 'staging'>('production');
  const [targetAppVersion, setTargetAppVersion] = useState('1.0.4');
  const [rolloutPercentage, setRolloutPercentage] = useState('100');
  const [shouldForceUpdate, setShouldForceUpdate] = useState(false);
  const [releaseNotes, setReleaseNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const fetchReleases = useCallback(async () => {
    setLoading(true);
    try {
      const [list, q] = await Promise.all([
        api.getOtaReleases(),
        api.getStorageQuota().catch(() => null),
      ]);
      setReleases(list || []);
      if (q) setQuota(q);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'OTA sürümleri yüklenemedi.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchReleases();
  }, [fetchReleases]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      showToast('Lütfen bir OTA bundle dosyası (.zip, .br, .bundle, .js) seçin.', 'warning');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('platform', platform);
      formData.append('channel', channel);
      formData.append('targetAppVersion', targetAppVersion.trim());
      formData.append('rolloutPercentage', rolloutPercentage);
      formData.append('shouldForceUpdate', String(shouldForceUpdate));
      formData.append('releaseNotes', releaseNotes.trim());

      await api.uploadOtaRelease(formData);
      showToast('OTA güncellemesi RSA imzasıyla yayınlandı!', 'success');
      setModalOpen(false);
      setSelectedFile(null);
      setReleaseNotes('');
      await fetchReleases();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'OTA yüklenemedi.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleToggleEnabled = async (item: OtaReleaseItem) => {
    try {
      await api.updateOtaRelease(item.id, { isEnabled: !item.isEnabled });
      showToast(`OTA sürümü ${!item.isEnabled ? 'aktif' : 'pasif'} yapıldı.`, 'success');
      await fetchReleases();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Güncellenemedi.', 'error');
    }
  };

  const handleRollback = async (item: OtaReleaseItem) => {
    try {
      const res = await api.rollbackOtaRelease(item.id);
      showToast(
        res.restoredId
          ? 'Hatalı sürüm durduruldu ve önceki kararlı sürüme geri dönüldü.'
          : 'OTA sürümü durduruldu.',
        'success',
      );
      await fetchReleases();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Rollback başarısız.', 'error');
    }
  };

  const handleDelete = async (item: OtaReleaseItem) => {
    if (!window.confirm(`v${item.targetAppVersion} (${item.platform}) OTA paketini bulut depolamadan kalıcı olarak silmek istiyor musunuz?`)) {
      return;
    }
    try {
      await api.deleteOtaRelease(item.id);
      showToast('OTA paketi ve bulut dosyası silindi, depolama kotası açıldı.', 'success');
      await fetchReleases();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Silinemedi.', 'error');
    }
  };

  const totalDownloads = releases.reduce((sum, r) => sum + (r.downloadCount || 0), 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Rocket size={24} color="#10b981" />
            <span>OTA Güncellemeleri (RSA İmzalı)</span>
          </h1>
          <p className="page-subtitle">
            Mağaza onayı beklemeden RSA-SHA256 imzalı ve kademeli (%) JavaScript bundle güncellemeleri yayınlayın
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={() => setModalOpen(true)} className="btn btn-primary">
            <Upload size={16} />
            <span>Yeni OTA Bundle Yayınla</span>
          </button>
          <button onClick={fetchReleases} className="btn btn-secondary">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Yenile</span>
          </button>
        </div>
      </div>

      {/* Özet Kartları */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Toplam OTA Paketi</span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#fff', marginTop: 4 }}>{releases.length}</p>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Aktif Yayınlar</span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#34d399', marginTop: 4 }}>
            {releases.filter((r) => r.isEnabled).length}
          </p>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Toplam İndirme</span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#38bdf8', marginTop: 4 }}>
            {totalDownloads.toLocaleString('tr-TR')}
          </p>
        </div>
        {quota && (
          <div className="glass-card" style={{ padding: '16px 20px' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Cloud size={13} color="#38bdf8" /> Depolama (10 GB Sınır)
            </span>
            <p style={{ fontSize: 18, fontWeight: 800, color: quota.isFull ? '#f87171' : quota.isWarning ? '#fbbf24' : '#34d399', marginTop: 6 }}>
              {quota.usedFormatted} / {quota.quotaFormatted} (%{quota.usagePercent})
            </p>
          </div>
        )}
      </div>

      {/* Tablo */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Platform & Kanal</th>
                <th>Hedef Sürüm</th>
                <th>Güvenlik & Rollout</th>
                <th>İndirme</th>
                <th>Durum</th>
                <th style={{ textAlign: 'right' }}>Kontroller</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0' }}>
                    <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 8px', color: 'var(--primary)' }} />
                    <p style={{ color: 'var(--text-muted)' }}>OTA paketleri yükleniyor...</p>
                  </td>
                </tr>
              ) : releases.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-dim)' }}>
                    Henüz yayınlanmış bir OTA bundle bulunmuyor.
                  </td>
                </tr>
              ) : (
                releases.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <span className="badge badge-info">{r.platform.toUpperCase()}</span>
                        <span className="badge badge-neutral">{r.channel}</span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                        {r.releaseNotes}
                      </div>
                    </td>
                    <td>
                      <span style={{ fontWeight: 700, color: '#38bdf8' }}>v{r.targetAppVersion}</span>
                      <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>
                        {(Number(r.fileSizeBytes) / 1024).toFixed(1)} KB
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#34d399', fontSize: 12, fontWeight: 600 }}>
                        <ShieldCheck size={14} /> RSA İmzalı
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                        Dağıtım: %{r.rolloutPercentage} • SHA: {r.fileHash.slice(0, 10)}...
                      </div>
                    </td>
                    <td style={{ fontWeight: 700, color: '#fff' }}>{r.downloadCount}</td>
                    <td>
                      <span className={`badge ${r.isEnabled ? 'badge-success' : 'badge-danger'}`}>
                        {r.isEnabled ? (r.isRollback ? 'Rollback Aktif' : 'Yayında') : 'Durduruldu'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          onClick={() => handleToggleEnabled(r)}
                          className="btn btn-secondary btn-sm"
                          title={r.isEnabled ? 'Durdur' : 'Aktifleştir'}
                        >
                          <Power size={13} />
                        </button>
                        {r.isEnabled && (
                          <button
                            onClick={() => handleRollback(r)}
                            className="btn btn-danger btn-sm"
                            title="Geri Al (Rollback)"
                          >
                            <RotateCcw size={13} />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(r)}
                          className="btn btn-secondary btn-sm"
                          title="Kalıcı Sil & R2 Kota Aç"
                        >
                          <Trash2 size={13} color="#f87171" />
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

      {/* Yükleme Modalı */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Yeni OTA Bundle Yayınla" maxWidth={540}>
        <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="form-label">Platform</label>
              <select className="select-field" value={platform} onChange={(e) => setPlatform(e.target.value as 'android' | 'ios')}>
                <option value="android">Android</option>
                <option value="ios">iOS</option>
              </select>
            </div>
            <div>
              <label className="form-label">Kanal</label>
              <select className="select-field" value={channel} onChange={(e) => setChannel(e.target.value as 'production' | 'staging')}>
                <option value="production">Production</option>
                <option value="staging">Staging</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="form-label">Hedef Uygulama Sürümü *</label>
              <input className="input-field" value={targetAppVersion} onChange={(e) => setTargetAppVersion(e.target.value)} placeholder="1.0.4" required />
            </div>
            <div>
              <label className="form-label">Dağıtım Oranı (%)</label>
              <input type="number" min={0} max={100} className="input-field" value={rolloutPercentage} onChange={(e) => setRolloutPercentage(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="form-label">Güncelleme Notları *</label>
            <textarea className="textarea-field" rows={3} value={releaseNotes} onChange={(e) => setReleaseNotes(e.target.value)} placeholder="Bu yamada neler düzeltildi?" required />
          </div>

          <div>
            <label className="form-label">Bundle Dosyası (.zip, .br, .bundle, .js) *</label>
            <input
              type="file"
              accept=".zip,.br,.gz,.js,.hbc,.bundle"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              style={{ color: '#fff', fontSize: 13 }}
            />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#fff', cursor: 'pointer' }}>
            <input type="checkbox" checked={shouldForceUpdate} onChange={(e) => setShouldForceUpdate(e.target.checked)} />
            Zorunlu Olarak Hemen Yeniden Başlat
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button type="button" onClick={() => setModalOpen(false)} className="btn btn-secondary">İptal</button>
            <button type="submit" disabled={uploading} className="btn btn-primary">
              {uploading ? 'İmzalanıp Yükleniyor...' : 'İmzala ve Yayınla'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

