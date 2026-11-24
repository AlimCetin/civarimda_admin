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
} from 'lucide-react';
import { Modal } from '../../components/Modal';
import { useToast } from '../../context/ToastContext';
import api from '../../lib/api';
import { NewsCategory, NewsScope, RegionalNews } from '../../lib/types';

export default function NewsPage() {
  const { showToast } = useToast();

  const [items, setItems] = useState<RegionalNews[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [scopeFilter, setScopeFilter] = useState<NewsScope | ''>('');
  const [categoryFilter, setCategoryFilter] = useState<NewsCategory | ''>('');

  const [isModalOpen, setIsModalOpen] = useState(false);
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

  const fetchNews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getNews({
        scope: scopeFilter || undefined,
        category: categoryFilter || undefined,
        includeInactive: true,
        limit: 50,
      });
      setItems(res.items || []);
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
        (item.city || '').toLowerCase().includes(q),
    );
  }, [items, searchTerm]);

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
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 10 }}>
            <Newspaper size={24} color="#38bdf8" />
            <span>Bölgesel Haberler ve Önemli Duyurular</span>
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
            Şehir bazlı yerel haberleri ve Türkiye geneli önemli duyuruları yönetin
          </p>
        </div>
        <button onClick={openCreateModal} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Plus size={16} />
          <span>Yeni Haber / Duyuru</span>
        </button>
      </div>

      {/* İstatistik Kartları */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Toplam Yayın</span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#fff', marginTop: 4 }}>{items.length}</p>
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
            placeholder="Başlık veya şehir ara..."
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
                <th>Başlık</th>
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
                          <div style={{ fontWeight: 600, color: '#fff' }}>{item.title}</div>
                          {item.summary && (
                            <div style={{ fontSize: 12, color: 'var(--text-dim)', maxWidth: 320, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {item.summary}
                            </div>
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
                      {new Date(item.createdAt).toLocaleDateString('tr-TR')}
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

      {/* Ekleme / Düzenleme Modalı */}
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

