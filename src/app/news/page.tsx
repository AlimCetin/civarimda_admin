'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Newspaper,
  Plus,
  Search,
  Pin,
  Trash2,
  Edit,
  RefreshCw,
  Globe,
  MapPin,
  AlertOctagon,
  Rss,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { Modal } from '../../components/Modal';
import { useToast } from '../../context/ToastContext';
import api from '../../lib/api';
import { NewsCategory, NewsScope, NewsSourceItem, RegionalNews } from '../../lib/types';

export default function NewsPage() {
  const { showToast } = useToast();

  const [items, setItems] = useState<RegionalNews[]>([]);
  const [sources, setSources] = useState<NewsSourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [scraping, setScraping] = useState(false);
  const [scrapeCity, setScrapeCity] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [scopeFilter, setScopeFilter] = useState<NewsScope | ''>('');
  const [categoryFilter, setCategoryFilter] = useState<NewsCategory | ''>('');
  const [showSourcesPanel, setShowSourcesPanel] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSourceModalOpen, setIsSourceModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RegionalNews | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RegionalNews | null>(null);
  const [saving, setSaving] = useState(false);

  const [formTitle, setFormTitle] = useState('');
  const [formSummary, setFormSummary] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formCategory, setFormCategory] = useState<NewsCategory>('news');
  const [formScope, setFormScope] = useState<NewsScope>('regional');
  const [formCity, setFormCity] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formIsPinned, setFormIsPinned] = useState(false);
  const [formIsActive, setFormIsActive] = useState(true);
  const [formExpiresAt, setFormExpiresAt] = useState('');

  // RSS Kaynak Formu
  const [srcName, setSrcName] = useState('');
  const [srcUrl, setSrcUrl] = useState('');
  const [srcScope, setSrcScope] = useState<NewsScope>('national');
  const [srcCity, setSrcCity] = useState('');
  const [srcCategory, setSrcCategory] = useState<NewsCategory>('news');

  const fetchNews = useCallback(async () => {
    setLoading(true);
    try {
      const [res, srcList] = await Promise.all([
        api.getNews({
          scope: scopeFilter || undefined,
          category: categoryFilter || undefined,
          includeInactive: true,
          limit: 80,
        }),
        api.getNewsSources().catch(() => []),
      ]);
      setItems(res.items || []);
      setSources(srcList || []);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Haberler yüklenemedi.', 'error');
    } finally {
      setLoading(false);
    }
  }, [scopeFilter, categoryFilter, showToast]);

  useEffect(() => {
    fetchNews();
  }, [fetchNews]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        (item.city || '').toLowerCase().includes(q) ||
        (item.sourceName || '').toLowerCase().includes(q),
    );
  }, [items, searchTerm]);

  const handleScrapeNow = async () => {
    setScraping(true);
    try {
      const res = await api.scrapeNewsNow(scrapeCity.trim() || undefined);
      showToast(
        `Web taraması tamamlandı: ${res.sourcesProcessed} kaynak tarandı, ${res.inserted} yeni haber eklendi (${res.skipped} mükerrer atlandı).`,
        'success',
      );
      await fetchNews();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Web taraması başarısız.', 'error');
    } finally {
      setScraping(false);
    }
  };

  const handleCreateSource = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.createNewsSource({
        name: srcName.trim(),
        feedUrl: srcUrl.trim(),
        scope: srcScope,
        city: srcScope === 'regional' ? srcCity.trim() || undefined : undefined,
        category: srcCategory,
      });
      showToast('RSS / web haber kaynağı eklendi.', 'success');
      setIsSourceModalOpen(false);
      setSrcName('');
      setSrcUrl('');
      setSrcCity('');
      await fetchNews();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Kaynak eklenemedi.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSource = async (id: string) => {
    try {
      await api.deleteNewsSource(id);
      showToast('Haber kaynağı silindi.', 'success');
      await fetchNews();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Kaynak silinemedi.', 'error');
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setFormTitle('');
    setFormSummary('');
    setFormContent('');
    setFormCategory('news');
    setFormScope('regional');
    setFormCity('');
    setFormImageUrl('');
    setFormIsPinned(false);
    setFormIsActive(true);
    setFormExpiresAt('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: RegionalNews) => {
    setEditingItem(item);
    setFormTitle(item.title);
    setFormSummary(item.summary || '');
    setFormContent(item.content);
    setFormCategory(item.category);
    setFormScope(item.scope);
    setFormCity(item.city || '');
    setFormImageUrl(item.imageUrl || '');
    setFormIsPinned(item.isPinned);
    setFormIsActive(item.isActive);
    setFormExpiresAt(item.expiresAt ? item.expiresAt.slice(0, 10) : '');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formScope === 'regional' && !formCity.trim()) {
      showToast('Bölgesel haberler için şehir adı girmelisiniz.', 'warning');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: formTitle.trim(),
        summary: formSummary.trim(),
        content: formContent.trim(),
        category: formCategory,
        scope: formScope,
        city: formScope === 'national' ? null : formCity.trim(),
        imageUrl: formImageUrl.trim() || null,
        isPinned: formIsPinned,
        isActive: formIsActive,
        expiresAt: formExpiresAt ? new Date(formExpiresAt).toISOString() : null,
      };

      if (editingItem) {
        await api.updateNews(editingItem.id, payload);
        showToast('Haber/duyuru güncellendi.', 'success');
      } else {
        await api.createNews(payload);
        showToast('Haber/duyuru yayınlandı.', 'success');
      }
      setIsModalOpen(false);
      await fetchNews();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'İşlem başarısız.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.deleteNews(deleteTarget.id);
      showToast('Kayıt silindi.', 'success');
      setDeleteTarget(null);
      await fetchNews();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Silme işlemi başarısız.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const getCategoryBadge = (cat: NewsCategory) => {
    if (cat === 'emergency') return <span className="badge badge-danger">Acil Duyuru</span>;
    if (cat === 'announcement') return <span className="badge badge-warning">Önemli Duyuru</span>;
    return <span className="badge badge-info">Bölgesel Haber</span>;
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 10 }}>
            <Newspaper size={24} color="#38bdf8" />
            <span>Bölgesel Haberler ve Otomatik Web Tarama</span>
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
            Web/RSS kaynaklarından saatlik otomatik haber taramasını ve acil/yerel duyuruları yönetin
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            onClick={() => setShowSourcesPanel((v) => !v)}
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <Rss size={16} />
            <span>RSS Kaynakları ({sources.length})</span>
          </button>
          <button onClick={openCreateModal} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Plus size={16} />
            <span>Manuel Duyuru Ekle</span>
          </button>
        </div>
      </div>

      {/* Otomatik Web Tarama Çubuğu */}
      <div
        className="glass-card"
        style={{
          padding: 16,
          marginBottom: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          borderColor: 'rgba(56, 189, 248, 0.3)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Sparkles size={20} color="#38bdf8" />
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>
              Otomatik Web / Google News TR Tarayıcı (Saatlik Aktif)
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Şehir adı yazarak anında o ilin güncel haberlerini veya boş bırakarak tüm aktif kaynakları tarayın
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input
            type="text"
            className="input-field"
            style={{ width: 190 }}
            placeholder="Şehir (örn: İzmir) — opsiyonel"
            value={scrapeCity}
            onChange={(e) => setScrapeCity(e.target.value)}
          />
          <button
            onClick={handleScrapeNow}
            disabled={scraping}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}
          >
            <RefreshCw size={15} className={scraping ? 'animate-spin' : ''} />
            <span>{scraping ? 'Taranıyor...' : "Web'den Şimdi Tara"}</span>
          </button>
        </div>
      </div>

      {/* RSS Kaynakları Paneli */}
      {showSourcesPanel && (
        <div className="glass-card" style={{ padding: 18, marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Rss size={16} color="#fbbf24" />
              <span>Kayıtlı RSS / Web Haber Kaynakları</span>
            </h2>
            <button onClick={() => setIsSourceModalOpen(true)} className="btn btn-primary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Plus size={14} /> Kaynak Ekle
            </button>
          </div>
          {sources.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-dim)' }}>Henüz tanımlı kaynak yok.</p>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Kaynak</th>
                    <th>URL</th>
                    <th>Kapsam / Şehir</th>
                    <th>Son Tarama</th>
                    <th style={{ textAlign: 'right' }}>Sil</th>
                  </tr>
                </thead>
                <tbody>
                  {sources.map((src) => (
                    <tr key={src.id}>
                      <td style={{ fontWeight: 600, color: '#fff' }}>{src.name}</td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {src.feedUrl}
                      </td>
                      <td>
                        <span className="badge badge-info">
                          {src.scope === 'national' ? 'Ulusal' : src.city || 'Bölgesel'}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, color: src.lastError ? '#f87171' : 'var(--text-muted)' }}>
                        {src.lastError
                          ? `Hata: ${src.lastError}`
                          : src.lastFetchedAt
                            ? new Date(src.lastFetchedAt).toLocaleString('tr-TR')
                            : 'Henüz taranmadı'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button onClick={() => handleDeleteSource(src.id)} className="btn btn-danger btn-sm">
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* İstatistik Kartları */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Toplam Yayın</span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#fff', marginTop: 4 }}>{items.length}</p>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Otomatik Web Haberi</span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#38bdf8', marginTop: 4 }}>
            {items.filter((i) => i.isAutoFetched).length}
          </p>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Sabitlenen Duyurular</span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#fbbf24', marginTop: 4 }}>
            {items.filter((i) => i.isPinned).length}
          </p>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Acil Durum / Uyarı</span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#f87171', marginTop: 4 }}>
            {items.filter((i) => i.category === 'emergency').length}
          </p>
        </div>
      </div>

      {/* Filtre Barı */}
      <div className="glass-card" style={{ padding: 16, marginBottom: 20, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
          <input
            type="text"
            className="input-field"
            style={{ paddingLeft: 36 }}
            placeholder="Başlık, şehir veya kaynak ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <select
          className="input-field"
          style={{ width: 170 }}
          value={scopeFilter}
          onChange={(e) => setScopeFilter(e.target.value as NewsScope | '')}
        >
          <option value="">Tüm Kapsamlar</option>
          <option value="regional">Bölgesel</option>
          <option value="national">Ulusal</option>
        </select>
        <select
          className="input-field"
          style={{ width: 190 }}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as NewsCategory | '')}
        >
          <option value="">Tüm Kategoriler</option>
          <option value="news">Bölgesel Haber</option>
          <option value="announcement">Önemli Duyuru</option>
          <option value="emergency">Acil Duyuru</option>
        </select>
      </div>

      {/* Tablo */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Başlık & Kaynak</th>
                <th>Kategori</th>
                <th>Kapsam / Şehir</th>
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
                    <p style={{ color: 'var(--text-muted)' }}>Haberler yükleniyor...</p>
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-dim)' }}>
                    Kriterlere uygun haber veya duyuru bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {item.isPinned && <Pin size={14} color="#fbbf24" />}
                        {item.category === 'emergency' && <AlertOctagon size={14} color="#f87171" />}
                        <div>
                          <div style={{ fontWeight: 600, color: '#fff', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span>{item.title}</span>
                            {item.isAutoFetched && (
                              <span className="badge badge-primary" style={{ fontSize: 10 }}>
                                {item.sourceName || 'Otomatik Web'}
                              </span>
                            )}
                          </div>
                          {item.summary && (
                            <div style={{ fontSize: 12, color: 'var(--text-dim)', maxWidth: 340, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {item.summary}
                            </div>
                          )}
                          {item.sourceUrl && (
                            <a
                              href={item.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#38bdf8', marginTop: 3 }}
                            >
                              Kaynağı Aç <ExternalLink size={11} />
                            </a>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>{getCategoryBadge(item.category)}</td>
                    <td>
                      {item.scope === 'national' ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#a78bfa', fontSize: 12, fontWeight: 600 }}>
                          <Globe size={13} /> Türkiye Geneli
                        </span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#38bdf8', fontSize: 12, fontWeight: 600 }}>
                          <MapPin size={13} /> {item.city || 'Belirtilmemiş'}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${item.isActive ? 'badge-success' : 'badge-neutral'}`}>
                        {item.isActive ? 'Yayında' : 'Pasif'}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {new Date(item.publishedAt || item.createdAt).toLocaleDateString('tr-TR')}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button onClick={() => openEditModal(item)} className="btn btn-secondary btn-sm" title="Düzenle">
                          <Edit size={14} />
                        </button>
                        <button onClick={() => setDeleteTarget(item)} className="btn btn-danger btn-sm" title="Sil">
                          <Trash2 size={14} />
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

      {/* RSS Kaynağı Ekleme Modalı */}
      <Modal isOpen={isSourceModalOpen} onClose={() => setIsSourceModalOpen(false)} title="Yeni RSS / Web Haber Kaynağı" maxWidth={500}>
        <form onSubmit={handleCreateSource} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label className="form-label">Kaynak Adı</label>
            <input type="text" className="input-field" placeholder="Örn: Ankara Yerel Haberleri" value={srcName} onChange={(e) => setSrcName(e.target.value)} required />
          </div>
          <div>
            <label className="form-label">RSS / Atom Feed URL (HTTPS)</label>
            <input type="url" className="input-field" placeholder="https://..." value={srcUrl} onChange={(e) => setSrcUrl(e.target.value)} required />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label className="form-label">Kapsam</label>
              <select className="input-field" value={srcScope} onChange={(e) => setSrcScope(e.target.value as NewsScope)}>
                <option value="national">Ulusal</option>
                <option value="regional">Bölgesel</option>
              </select>
            </div>
            <div>
              <label className="form-label">Varsayılan Kategori</label>
              <select className="input-field" value={srcCategory} onChange={(e) => setSrcCategory(e.target.value as NewsCategory)}>
                <option value="news">Bölgesel Haber</option>
                <option value="announcement">Önemli Duyuru</option>
                <option value="emergency">Acil Duyuru</option>
              </select>
            </div>
          </div>
          {srcScope === 'regional' && (
            <div>
              <label className="form-label">Şehir</label>
              <input type="text" className="input-field" placeholder="Örn: Ankara" value={srcCity} onChange={(e) => setSrcCity(e.target.value)} required />
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button type="button" onClick={() => setIsSourceModalOpen(false)} className="btn btn-secondary">İptal</button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? 'Kaydediliyor...' : 'Kaynağı Kaydet'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Haber Ekleme / Düzenleme Modalı */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'Haber / Duyuru Düzenle' : 'Yeni Haber / Duyuru Yayınla'}
        maxWidth={560}
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label className="form-label">Başlık</label>
            <input type="text" className="input-field" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} required />
          </div>
          <div>
            <label className="form-label">Kısa Özet</label>
            <input type="text" className="input-field" value={formSummary} onChange={(e) => setFormSummary(e.target.value)} />
          </div>
          <div>
            <label className="form-label">Detaylı İçerik</label>
            <textarea className="input-field" rows={4} value={formContent} onChange={(e) => setFormContent(e.target.value)} required />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="form-label">Kategori</label>
              <select className="input-field" value={formCategory} onChange={(e) => setFormCategory(e.target.value as NewsCategory)}>
                <option value="news">Bölgesel Haber</option>
                <option value="announcement">Önemli Duyuru</option>
                <option value="emergency">Acil Duyuru</option>
              </select>
            </div>
            <div>
              <label className="form-label">Kapsam</label>
              <select className="input-field" value={formScope} onChange={(e) => setFormScope(e.target.value as NewsScope)}>
                <option value="regional">Bölgesel (Şehir Bazlı)</option>
                <option value="national">Ulusal (Tüm Türkiye)</option>
              </select>
            </div>
          </div>
          {formScope === 'regional' && (
            <div>
              <label className="form-label">Hedef Şehir</label>
              <input type="text" className="input-field" placeholder="Örn: Ankara" value={formCity} onChange={(e) => setFormCity(e.target.value)} required />
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="form-label">Görsel URL (Opsiyonel)</label>
              <input type="url" className="input-field" placeholder="https://..." value={formImageUrl} onChange={(e) => setFormImageUrl(e.target.value)} />
            </div>
            <div>
              <label className="form-label">Son Geçerlilik Tarihi</label>
              <input type="date" className="input-field" value={formExpiresAt} onChange={(e) => setFormExpiresAt(e.target.value)} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 20, paddingTop: 4 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#fff', cursor: 'pointer' }}>
              <input type="checkbox" checked={formIsPinned} onChange={(e) => setFormIsPinned(e.target.checked)} />
              Üstte Sabitle
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#fff', cursor: 'pointer' }}>
              <input type="checkbox" checked={formIsActive} onChange={(e) => setFormIsActive(e.target.checked)} />
              Yayında (Aktif)
            </label>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">İptal</button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? 'Kaydediliyor...' : editingItem ? 'Güncelle' : 'Yayınla'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Silme Onay Modalı */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Haberi Sil" maxWidth={420}>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 20 }}>
          <strong>{deleteTarget?.title}</strong> kaydını kalıcı olarak silmek istediğinize emin misiniz?
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button onClick={() => setDeleteTarget(null)} className="btn btn-secondary">Vazgeç</button>
          <button onClick={handleDelete} disabled={saving} className="btn btn-danger">
            {saving ? 'Siliniyor...' : 'Sil'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
