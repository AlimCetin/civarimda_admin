'use client';

import React, { useState, useEffect } from 'react';
import {
  Megaphone,
  Plus,
  BarChart3,
  Eye,
  MousePointer,
  Trash2,
  Edit,
  RefreshCw,
  Play,
  Pause,
  ExternalLink,
  Sliders,
  Save,
} from 'lucide-react';
import { Modal } from '../../components/Modal';
import { useToast } from '../../context/ToastContext';
import api from '../../lib/api';
import { Ad, AdPackage, AdScope, AdStats, AdStatus, FreeAdPolicy } from '../../lib/types';

export default function AdsPage() {
  const { showToast } = useToast();

  const [ads, setAds] = useState<Ad[]>([]);
  const [packages, setPackages] = useState<AdPackage[]>([]);
  const [stats, setStats] = useState<AdStats | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<AdStatus | ''>('');
  const [loading, setLoading] = useState(true);

  // Ücretsiz İşletme Reklamı Dinamik DB Ayarları
  const [freePolicy, setFreePolicy] = useState<FreeAdPolicy>({
    durationDays: 7,
    maxImpressions: 500,
    limitPerBusiness: 1,
  });
  const [policySaving, setPolicySaving] = useState(false);

  // Ad Create/Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<Ad | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formMediaUrl, setFormMediaUrl] = useState('');
  const [formMediaType, setFormMediaType] = useState<'image' | 'video'>('image');
  const [formTargetUrl, setFormTargetUrl] = useState('');
  const [formScope, setFormScope] = useState<AdScope>('national');
  const [formCity, setFormCity] = useState('');
  const [formStatus, setFormStatus] = useState<AdStatus>('active');
  const [formMaxImpressions, setFormMaxImpressions] = useState('0');
  const [formBudget, setFormBudget] = useState('');
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');

  // Package Create/Edit Modal State
  const [isPkgModalOpen, setIsPkgModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<AdPackage | null>(null);
  const [pkgCode, setPkgCode] = useState('');
  const [pkgName, setPkgName] = useState('');
  const [pkgDesc, setPkgDesc] = useState('');
  const [pkgScope, setPkgScope] = useState<AdScope>('regional');
  const [pkgDuration, setPkgDuration] = useState('7');
  const [pkgMaxImpressions, setPkgMaxImpressions] = useState('2500');
  const [pkgPrice, setPkgPrice] = useState('149');
  const [pkgSaving, setPkgSaving] = useState(false);

  const fetchAds = async () => {
    setLoading(true);
    try {
      const [adsRes, statsRes, pkgRes, policyRes] = await Promise.allSettled([
        api.getAds({ page, limit: 20, status: statusFilter || undefined }),
        api.getAdStats(),
        api.getAdPackagesAdmin(),
        api.getFreeAdPolicy(),
      ]);

      if (adsRes.status === 'fulfilled') {
        setAds(adsRes.value.ads || adsRes.value.data || []);
        setTotal(adsRes.value.total ?? adsRes.value.pagination?.total ?? 0);
      }
      if (statsRes.status === 'fulfilled') {
        setStats(statsRes.value);
      }
      if (pkgRes.status === 'fulfilled') {
        setPackages(pkgRes.value || []);
      }
      if (policyRes.status === 'fulfilled' && policyRes.value) {
        setFreePolicy(policyRes.value);
      }
    } catch (err: any) {
      showToast(err.message || 'Reklamlar yüklenemedi.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAds();
  }, [page, statusFilter]);

  const handleSaveFreePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setPolicySaving(true);
    try {
      const updated = await api.updateFreeAdPolicy({
        durationDays: Number(freePolicy.durationDays),
        maxImpressions: Number(freePolicy.maxImpressions),
        limitPerBusiness: Number(freePolicy.limitPerBusiness),
      });
      setFreePolicy(updated);
      showToast('Ücretsiz işletme reklamı kuralları veritabanına kaydedildi.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Ayarlar kaydedilemedi.', 'error');
    } finally {
      setPolicySaving(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingAd(null);
    setFormTitle('');
    setFormDesc('');
    setFormMediaUrl('');
    setFormMediaType('image');
    setFormTargetUrl('');
    setFormScope('national');
    setFormCity('');
    setFormStatus('active');
    setFormMaxImpressions('0');
    setFormBudget('');
    setFormStartDate(new Date().toISOString().split('T')[0]);
    setFormEndDate(new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (ad: Ad) => {
    setEditingAd(ad);
    setFormTitle(ad.title || '');
    setFormDesc(ad.description || '');
    setFormMediaUrl(ad.mediaUrl || '');
    setFormMediaType((ad.mediaType || ad.type || 'image') as 'image' | 'video');
    setFormTargetUrl(ad.targetUrl || ad.linkUrl || '');
    setFormScope((ad.scope || 'national') as AdScope);
    setFormCity(ad.city || '');
    setFormStatus(ad.status || 'active');
    setFormMaxImpressions(String(ad.maxImpressions ?? 0));
    setFormBudget(ad.budget?.toString() || '');
    setFormStartDate(ad.startDate ? ad.startDate.split('T')[0] : '');
    setFormEndDate(ad.endDate ? ad.endDate.split('T')[0] : '');
    setIsModalOpen(true);
  };

  const submitAdForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formMediaUrl || !formTargetUrl) {
      showToast('Lütfen başlık, medya URL ve hedef URL alanlarını doldurun.', 'warning');
      return;
    }
    if (formScope === 'regional' && !formCity.trim()) {
      showToast('Bölgesel reklamlar için şehir belirtmelisiniz.', 'warning');
      return;
    }

    setActionLoading(true);
    try {
      const payload: Partial<Ad> = {
        title: formTitle.trim(),
        description: formDesc.trim(),
        mediaUrl: formMediaUrl.trim(),
        type: formMediaType,
        linkUrl: formTargetUrl.trim(),
        scope: formScope,
        city: formScope === 'regional' ? formCity.trim() : null,
        status: formStatus,
        maxImpressions: formMaxImpressions ? parseInt(formMaxImpressions, 10) : 0,
        budget: formBudget ? parseFloat(formBudget) : 0,
        startDate: formStartDate ? new Date(formStartDate).toISOString() : new Date().toISOString(),
        endDate: formEndDate
          ? new Date(formEndDate).toISOString()
          : new Date(Date.now() + 30 * 86400000).toISOString(),
      };

      if (editingAd) {
        await api.updateAd(editingAd.id, payload);
        showToast('Reklam başarıyla güncellendi.', 'success');
      } else {
        await api.createAd(payload);
        showToast('Yeni reklam başarıyla oluşturuldu.', 'success');
      }

      setIsModalOpen(false);
      fetchAds();
    } catch (err: any) {
      showToast(err.message || 'İşlem başarısız oldu.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteAd = async (id: string) => {
    if (!confirm('Bu reklamı silmek istediğinize emin misiniz?')) return;

    try {
      await api.deleteAd(id);
      showToast('Reklam silindi.', 'success');
      fetchAds();
    } catch (err: any) {
      showToast(err.message || 'Silme işlemi başarısız.', 'error');
    }
  };

  const toggleAdStatus = async (ad: Ad) => {
    const nextStatus: AdStatus = ad.status === 'active' ? 'paused' : 'active';
    try {
      await api.updateAd(ad.id, { status: nextStatus });
      showToast(`Reklam durumu '${nextStatus}' olarak güncellendi.`, 'success');
      fetchAds();
    } catch (err: any) {
      showToast(err.message || 'Durum değiştirilemedi.', 'error');
    }
  };

  const handleApproveAd = async (ad: Ad) => {
    try {
      await api.approveAd(ad.id);
      showToast(`'${ad.title}' reklamı onaylandı ve yayına alındı.`, 'success');
      fetchAds();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Onaylama başarısız.', 'error');
    }
  };

  const togglePackageStatus = async (pkg: AdPackage) => {
    try {
      await api.updateAdPackage(pkg.id, { isActive: !pkg.isActive });
      showToast(`Paket '${pkg.name}' ${!pkg.isActive ? 'aktif' : 'pasif'} yapıldı.`, 'success');
      fetchAds();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Paket güncellenemedi.', 'error');
    }
  };

  const openCreatePackage = () => {
    setEditingPkg(null);
    setPkgCode('');
    setPkgName('');
    setPkgDesc('');
    setPkgScope('regional');
    setPkgDuration('7');
    setPkgMaxImpressions('2500');
    setPkgPrice('149');
    setIsPkgModalOpen(true);
  };

  const openEditPackage = (pkg: AdPackage) => {
    setEditingPkg(pkg);
    setPkgCode(pkg.code);
    setPkgName(pkg.name);
    setPkgDesc(pkg.description || '');
    setPkgScope(pkg.scope);
    setPkgDuration(String(pkg.durationDays));
    setPkgMaxImpressions(String(pkg.maxImpressions));
    setPkgPrice(String(pkg.price));
    setIsPkgModalOpen(true);
  };

  const submitPackageForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgName.trim() || (!editingPkg && !pkgCode.trim())) {
      showToast('Paket kodu ve adı zorunludur.', 'warning');
      return;
    }
    setPkgSaving(true);
    try {
      if (editingPkg) {
        await api.updateAdPackage(editingPkg.id, {
          name: pkgName.trim(),
          description: pkgDesc.trim(),
          scope: pkgScope,
          durationDays: parseInt(pkgDuration, 10),
          maxImpressions: parseInt(pkgMaxImpressions, 10),
          price: parseFloat(pkgPrice),
        });
        showToast('Reklam paketi güncellendi.', 'success');
      } else {
        await api.createAdPackage({
          code: pkgCode.trim().toUpperCase(),
          name: pkgName.trim(),
          description: pkgDesc.trim(),
          scope: pkgScope,
          durationDays: parseInt(pkgDuration, 10),
          maxImpressions: parseInt(pkgMaxImpressions, 10),
          price: parseFloat(pkgPrice),
          currency: 'TRY',
          isActive: true,
        });
        showToast('Yeni reklam paketi oluşturuldu.', 'success');
      }
      setIsPkgModalOpen(false);
      fetchAds();
    } catch (err: any) {
      showToast(err.message || 'Paket kaydedilemedi.', 'error');
    } finally {
      setPkgSaving(false);
    }
  };

  const handleDeletePackage = async (pkg: AdPackage) => {
    if (!confirm(`'${pkg.name}' paketini silmek istediğinize emin misiniz?`)) return;
    try {
      await api.deleteAdPackage(pkg.id);
      showToast('Reklam paketi silindi.', 'success');
      fetchAds();
    } catch (err: any) {
      showToast(err.message || 'Paket silinemedi.', 'error');
    }
  };

  const ctrValue = stats?.totalCTR ?? stats?.ctr ?? 0;

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Megaphone size={24} color="#10b981" />
            <span>Reklam & Sponsor Yönetimi</span>
          </h1>
          <p className="page-subtitle">
            Ulusal/bölgesel reklamlar, ücretsiz işletme hak kuralları (DB) ve ücretli reklam paketleri ({total} reklam)
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={handleOpenCreate} className="btn btn-primary">
            <Plus size={16} />
            <span>Yeni Reklam Ekle</span>
          </button>
          <button onClick={fetchAds} className="btn btn-secondary">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Yenile</span>
          </button>
        </div>
      </div>

      {/* Ücretsiz İşletme Reklamı Dinamik DB Ayarları */}
      <form
        onSubmit={handleSaveFreePolicy}
        className="glass-card"
        style={{ padding: '18px 20px', marginBottom: 20 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sliders size={16} color="#38bdf8" />
              <span>Ücretsiz İşletme Reklamı Kuralları (Veritabanından Dinamik)</span>
            </h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              Süre, görüntülenme limiti ve işletme başı ücretsiz hak sayısı (kullanıcı + normalize telefon bazlı) anlık olarak DB&apos;ye kaydedilir.
            </p>
          </div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={policySaving}>
            <Save size={14} />
            <span>{policySaving ? 'Kaydediliyor...' : 'Kuralları Kaydet'}</span>
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
          <div>
            <label className="form-label">Ücretsiz Reklam Süresi (Gün)</label>
            <input
              type="number"
              min={1}
              max={365}
              className="input-field"
              value={freePolicy.durationDays}
              onChange={(e) =>
                setFreePolicy((p) => ({ ...p, durationDays: parseInt(e.target.value, 10) || 1 }))
              }
            />
          </div>
          <div>
            <label className="form-label">Maksimum Görüntülenme Limiti</label>
            <input
              type="number"
              min={10}
              max={1000000}
              className="input-field"
              value={freePolicy.maxImpressions}
              onChange={(e) =>
                setFreePolicy((p) => ({ ...p, maxImpressions: parseInt(e.target.value, 10) || 10 }))
              }
            />
          </div>
          <div>
            <label className="form-label">İşletme Başına Ücretsiz Hak (0 = Kapalı)</label>
            <input
              type="number"
              min={0}
              max={100}
              className="input-field"
              value={freePolicy.limitPerBusiness}
              onChange={(e) =>
                setFreePolicy((p) => ({
                  ...p,
                  limitPerBusiness: Math.max(0, parseInt(e.target.value, 10) || 0),
                }))
              }
            />
          </div>
        </div>
      </form>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Aktif Kampanyalar</span>
            <Megaphone size={16} color="#10b981" />
          </div>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#34d399', marginTop: 4 }}>
            {stats?.activeAds ?? ads.filter((a) => a.status === 'active').length}
          </p>
        </div>

        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Toplam Gösterim</span>
            <Eye size={16} color="#38bdf8" />
          </div>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#38bdf8', marginTop: 4 }}>
            {stats?.totalImpressions?.toLocaleString('tr-TR') ?? '0'}
          </p>
        </div>

        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Toplam Tıklanma</span>
            <MousePointer size={16} color="#a855f7" />
          </div>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#c084fc', marginTop: 4 }}>
            {stats?.totalClicks?.toLocaleString('tr-TR') ?? '0'}
          </p>
        </div>

        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Ortalama CTR (Dönüşüm)</span>
            <BarChart3 size={16} color="#fbbf24" />
          </div>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#fbbf24', marginTop: 4 }}>
            %{Number(ctrValue).toFixed(2)}
          </p>
        </div>
      </div>

      {/* Ads Table */}
      <div className="glass-card" style={{ overflow: 'hidden', marginBottom: 24 }}>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Kampanya / Başlık</th>
                <th>Kapsam & Katman</th>
                <th>Durum</th>
                <th>Gösterim / Kota</th>
                <th>Tıklama</th>
                <th>Hedef Bağlantı</th>
                <th style={{ textAlign: 'right' }}>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '48px 0' }}>
                    <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 8px', color: 'var(--primary)' }} />
                    <p style={{ color: 'var(--text-muted)' }}>Reklamlar listeleniyor...</p>
                  </td>
                </tr>
              ) : ads.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-dim)' }}>
                    Henüz eklenmiş bir reklam kampanyası bulunmuyor.
                  </td>
                </tr>
              ) : (
                ads.map((ad) => {
                  const used = ad.impressions ?? ad.impressionCount ?? 0;
                  const max = ad.maxImpressions ?? 0;
                  const pct = max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
                  const rawUrl = ad.targetUrl || ad.linkUrl;
                  const isSafeUrl = typeof rawUrl === 'string' && /^https?:\/\//i.test(rawUrl);

                  return (
                    <tr key={ad.id}>
                      <td>
                        <div>
                          <p style={{ fontWeight: 600, color: '#fff' }}>{ad.title}</p>
                          {ad.description && (
                            <p style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 2 }}>{ad.description}</p>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <span className="badge badge-info" style={{ width: 'fit-content' }}>
                            {ad.scope === 'regional' ? `Bölgesel (${ad.city || 'Şehir'})` : 'Ulusal (Türkiye)'}
                          </span>
                          <span className={`badge ${ad.isFreeTier ? 'badge-warning' : 'badge-neutral'}`} style={{ width: 'fit-content' }}>
                            {ad.isFreeTier
                              ? `Ücretsiz Hak (${ad.maxImpressions || freePolicy.maxImpressions})`
                              : (ad.mediaType || ad.type || 'IMAGE').toUpperCase()}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            ad.status === 'active'
                              ? 'badge-success'
                              : ad.status === 'pending_review' || ad.status === 'paused'
                              ? 'badge-warning'
                              : 'badge-neutral'
                          }`}
                        >
                          {ad.status === 'pending_review' ? 'Onay Bekliyor' : ad.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ minWidth: 110 }}>
                          <span style={{ fontWeight: 600 }}>
                            {used.toLocaleString('tr-TR')}
                            {max > 0 ? ` / ${max.toLocaleString('tr-TR')}` : ''}
                          </span>
                          {max > 0 && (
                            <div style={{ height: 4, background: 'rgba(255,255,255,0.1)', borderRadius: 2, marginTop: 4, overflow: 'hidden' }}>
                              <div style={{ width: `${pct}%`, height: '100%', background: pct >= 90 ? '#ef4444' : '#10b981' }} />
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        <span style={{ fontWeight: 600, color: '#818cf8' }}>{ad.clicks ?? ad.clickCount ?? 0}</span>
                      </td>
                      <td>
                        {isSafeUrl ? (
                          <a
                            href={rawUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#38bdf8', fontSize: 12 }}
                          >
                            <span>Aç</span>
                            <ExternalLink size={12} />
                          </a>
                        ) : (
                          <span style={{ color: 'var(--text-dim)' }}>-</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          {ad.status === 'pending_review' && (
                            <button onClick={() => handleApproveAd(ad)} className="btn btn-primary btn-sm" title="Onayla ve Yayınla">
                              Onayla
                            </button>
                          )}
                          <button
                            onClick={() => toggleAdStatus(ad)}
                            className="btn btn-secondary btn-sm"
                            title={ad.status === 'active' ? 'Durdur' : 'Başlat'}
                          >
                            {ad.status === 'active' ? <Pause size={13} /> : <Play size={13} />}
                          </button>
                          <button onClick={() => handleOpenEdit(ad)} className="btn btn-secondary btn-sm" title="Düzenle">
                            <Edit size={13} />
                          </button>
                          <button onClick={() => handleDeleteAd(ad.id)} className="btn btn-danger btn-sm" title="Sil">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reklam Paketleri (Tam CRUD) */}
      <div className="glass-card" style={{ overflow: 'hidden', marginBottom: 24 }}>
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>İşletme Reklam Paketleri</h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              Ücretsiz hakkı ({freePolicy.durationDays} gün / {freePolicy.maxImpressions} görüntülenme) dolan işletmelerin satın alacağı tarifeler
            </p>
          </div>
          <button onClick={openCreatePackage} className="btn btn-primary btn-sm">
            <Plus size={14} />
            <span>Yeni Paket Ekle</span>
          </button>
        </div>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Paket Adı</th>
                <th>Kapsam</th>
                <th>Süre</th>
                <th>Görüntülenme Kotası</th>
                <th>Fiyat</th>
                <th>Durum</th>
                <th style={{ textAlign: 'right' }}>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {packages.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-dim)' }}>
                    Henüz tanımlı reklam paketi bulunmuyor.
                  </td>
                </tr>
              ) : (
                packages.map((pkg) => (
                  <tr key={pkg.id}>
                    <td>
                      <p style={{ fontWeight: 600, color: '#fff' }}>{pkg.name}</p>
                      <p style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                        {pkg.code} — {pkg.description}
                      </p>
                    </td>
                    <td>
                      <span className="badge badge-info">
                        {pkg.scope === 'national' ? 'Ulusal (Türkiye)' : 'Bölgesel (Şehir)'}
                      </span>
                    </td>
                    <td>{pkg.durationDays} Gün</td>
                    <td>{pkg.maxImpressions.toLocaleString('tr-TR')}</td>
                    <td style={{ fontWeight: 700, color: '#34d399' }}>
                      {Number(pkg.price).toLocaleString('tr-TR')} {pkg.currency}
                    </td>
                    <td>
                      <span className={`badge ${pkg.isActive ? 'badge-success' : 'badge-neutral'}`}>
                        {pkg.isActive ? 'Aktif' : 'Pasif'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button onClick={() => togglePackageStatus(pkg)} className="btn btn-secondary btn-sm">
                          {pkg.isActive ? 'Pasif Yap' : 'Aktif Yap'}
                        </button>
                        <button onClick={() => openEditPackage(pkg)} className="btn btn-secondary btn-sm" title="Düzenle">
                          <Edit size={13} />
                        </button>
                        <button onClick={() => handleDeletePackage(pkg)} className="btn btn-danger btn-sm" title="Sil">
                          <Trash2 size={13} />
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

      {/* --- AD CREATE / EDIT MODAL --- */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingAd ? 'Reklamı Düzenle' : 'Yeni Sponsor / Reklam Oluştur'}
        maxWidth={620}
      >
        <form onSubmit={submitAdForm}>
          <div className="form-group">
            <label className="form-label">Kampanya Başlığı *</label>
            <input
              type="text"
              className="input-field"
              placeholder="Örn: Hafta Sonu %40 İndirim Fırsatı"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Açıklama</label>
            <textarea
              className="textarea-field"
              placeholder="Kısa kampanya metni..."
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Kapsam (Ulusal / Bölgesel)</label>
              <select
                className="select-field"
                value={formScope}
                onChange={(e) => setFormScope(e.target.value as AdScope)}
              >
                <option value="national">Ulusal (Tüm Türkiye)</option>
                <option value="regional">Bölgesel (Şehir Bazlı)</option>
              </select>
            </div>
            {formScope === 'regional' ? (
              <div className="form-group">
                <label className="form-label">Hedef Şehir *</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Örn: Ankara"
                  value={formCity}
                  onChange={(e) => setFormCity(e.target.value)}
                  required
                />
              </div>
            ) : (
              <div className="form-group">
                <label className="form-label">Gösterim Kotası (0 = Sınırsız)</label>
                <input
                  type="number"
                  min={0}
                  className="input-field"
                  value={formMaxImpressions}
                  onChange={(e) => setFormMaxImpressions(e.target.value)}
                />
              </div>
            )}
          </div>

          {formScope === 'regional' && (
            <div className="form-group">
              <label className="form-label">Gösterim Kotası (0 = Sınırsız)</label>
              <input
                type="number"
                min={0}
                className="input-field"
                value={formMaxImpressions}
                onChange={(e) => setFormMaxImpressions(e.target.value)}
              />
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Medya Türü</label>
              <select
                className="select-field"
                value={formMediaType}
                onChange={(e) => setFormMediaType(e.target.value as 'image' | 'video')}
              >
                <option value="image">Görsel (Image)</option>
                <option value="video">Video</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Durum</label>
              <select
                className="select-field"
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as AdStatus)}
              >
                <option value="active">Aktif (Yayımda)</option>
                <option value="paused">Durduruldu (Paused)</option>
                <option value="draft">Taslak (Draft)</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Başlangıç Tarihi</label>
              <input
                type="date"
                className="input-field"
                value={formStartDate}
                onChange={(e) => setFormStartDate(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Bitiş Tarihi</label>
              <input
                type="date"
                className="input-field"
                value={formEndDate}
                onChange={(e) => setFormEndDate(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Bütçe (TRY)</label>
              <input
                type="number"
                min={0}
                className="input-field"
                value={formBudget}
                onChange={(e) => setFormBudget(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Görsel / Video URL *</label>
            <input
              type="url"
              className="input-field"
              placeholder="https://..."
              value={formMediaUrl}
              onChange={(e) => setFormMediaUrl(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Hedef URL *</label>
            <input
              type="url"
              className="input-field"
              placeholder="https://isletme.com"
              value={formTargetUrl}
              onChange={(e) => setFormTargetUrl(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24 }}>
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary" disabled={actionLoading}>
              İptal
            </button>
            <button type="submit" className="btn btn-primary" disabled={actionLoading}>
              {actionLoading ? 'Kaydediliyor...' : editingAd ? 'Güncellemeyi Kaydet' : 'Oluştur'}
            </button>
          </div>
        </form>
      </Modal>

      {/* --- PACKAGE CREATE / EDIT MODAL --- */}
      <Modal
        isOpen={isPkgModalOpen}
        onClose={() => setIsPkgModalOpen(false)}
        title={editingPkg ? 'Reklam Paketini Düzenle' : 'Yeni Reklam Paketi Oluştur'}
        maxWidth={540}
      >
        <form onSubmit={submitPackageForm}>
          {!editingPkg && (
            <div className="form-group">
              <label className="form-label">Paket Kodu *</label>
              <input
                type="text"
                className="input-field"
                placeholder="Örn: REGIONAL_VIP_25000"
                value={pkgCode}
                onChange={(e) => setPkgCode(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Paket Adı *</label>
            <input
              type="text"
              className="input-field"
              placeholder="Örn: Bölgesel Esnaf VIP"
              value={pkgName}
              onChange={(e) => setPkgName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Açıklama</label>
            <textarea
              className="textarea-field"
              value={pkgDesc}
              onChange={(e) => setPkgDesc(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Kapsam</label>
              <select
                className="select-field"
                value={pkgScope}
                onChange={(e) => setPkgScope(e.target.value as AdScope)}
              >
                <option value="regional">Bölgesel (Şehir)</option>
                <option value="national">Ulusal (Türkiye)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Fiyat (TRY) *</label>
              <input
                type="number"
                min={1}
                className="input-field"
                value={pkgPrice}
                onChange={(e) => setPkgPrice(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Süre (Gün) *</label>
              <input
                type="number"
                min={1}
                className="input-field"
                value={pkgDuration}
                onChange={(e) => setPkgDuration(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Görüntülenme Kotası *</label>
              <input
                type="number"
                min={100}
                className="input-field"
                value={pkgMaxImpressions}
                onChange={(e) => setPkgMaxImpressions(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" onClick={() => setIsPkgModalOpen(false)} className="btn btn-secondary" disabled={pkgSaving}>
              İptal
            </button>
            <button type="submit" className="btn btn-primary" disabled={pkgSaving}>
              {pkgSaving ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
