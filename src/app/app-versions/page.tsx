'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Smartphone,
  Plus,
  RefreshCw,
  Trash2,
  Edit,
  ShieldAlert,
} from 'lucide-react';
import { Modal } from '../../components/Modal';
import { useToast } from '../../context/ToastContext';
import api from '../../lib/api';
import { AppVersionItem } from '../../lib/types';

export default function AppVersionsPage() {
  const { showToast } = useToast();

  const [versions, setVersions] = useState<AppVersionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AppVersionItem | null>(null);
  const [saving, setSaving] = useState(false);

  const [formVersion, setFormVersion] = useState('');
  const [formPlatform, setFormPlatform] = useState<'all' | 'android' | 'ios'>('all');
  const [formTitle, setFormTitle] = useState('');
  const [formReleaseNotes, setFormReleaseNotes] = useState('');
  const [formForceUpdate, setFormForceUpdate] = useState(false);
  const [formMinSupported, setFormMinSupported] = useState('');
  const [formAndroidUrl, setFormAndroidUrl] = useState(
    'https://play.google.com/store/apps/details?id=com.civarimda.app',
  );
  const [formIosUrl, setFormIosUrl] = useState('https://apps.apple.com/app/idYOUR_APP_ID');
  const [formIsActive, setFormIsActive] = useState(true);

  const fetchVersions = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.getAppVersions();
      setVersions(list || []);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Sürümler yüklenemedi.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchVersions();
  }, [fetchVersions]);

  const openCreate = () => {
    setEditing(null);
    setFormVersion('');
    setFormPlatform('all');
    setFormTitle('');
    setFormReleaseNotes('');
    setFormForceUpdate(false);
    setFormMinSupported('');
    setFormAndroidUrl('https://play.google.com/store/apps/details?id=com.civarimda.app');
    setFormIosUrl('https://apps.apple.com/app/idYOUR_APP_ID');
    setFormIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (item: AppVersionItem) => {
    setEditing(item);
    setFormVersion(item.version);
    setFormPlatform(item.platform);
    setFormTitle(item.title);
    setFormReleaseNotes(item.releaseNotes);
    setFormForceUpdate(item.forceUpdate);
    setFormMinSupported(item.minSupportedVersion || '');
    setFormAndroidUrl(item.androidStoreUrl);
    setFormIosUrl(item.iosStoreUrl);
    setFormIsActive(item.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d+\.\d+\.\d+$/.test(formVersion.trim())) {
      showToast('Sürüm numarası X.Y.Z formatında olmalıdır (örn: 1.0.4).', 'warning');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        version: formVersion.trim(),
        platform: formPlatform,
        title: formTitle.trim(),
        releaseNotes: formReleaseNotes.trim(),
        forceUpdate: formForceUpdate,
        minSupportedVersion: formMinSupported.trim() || null,
        androidStoreUrl: formAndroidUrl.trim(),
        iosStoreUrl: formIosUrl.trim(),
        isActive: formIsActive,
      };

      if (editing) {
        await api.updateAppVersion(editing.id, payload);
        showToast('Sürüm güncellendi.', 'success');
      } else {
        await api.createAppVersion(payload);
        showToast('Yeni sürüm yayınlandı.', 'success');
      }
      setModalOpen(false);
      await fetchVersions();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Sürüm kaydedilemedi.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: AppVersionItem) => {
    try {
      await api.deleteAppVersion(item.id);
      showToast('Sürüm kaydı silindi.', 'success');
      await fetchVersions();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Silinemedi.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Smartphone size={24} color="#38bdf8" />
            <span>Uygulama Versiyonlama & Bilgilendirme</span>
          </h1>
          <p className="page-subtitle">
            Mobil uygulama sürümlerini, yenilik notlarını ve zorunlu/opsiyonel güncelleme kurallarını yönetin
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={openCreate} className="btn btn-primary">
            <Plus size={16} />
            <span>Yeni Sürüm Yayınla</span>
          </button>
          <button onClick={fetchVersions} className="btn btn-secondary">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Yenile</span>
          </button>
        </div>
      </div>

      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Sürüm</th>
                <th>Platform</th>
                <th>Başlık & Yenilik Notları</th>
                <th>Güncelleme Politikası</th>
                <th>Durum</th>
                <th style={{ textAlign: 'right' }}>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0' }}>
                    <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 8px', color: 'var(--primary)' }} />
                    <p style={{ color: 'var(--text-muted)' }}>Sürümler yükleniyor...</p>
                  </td>
                </tr>
              ) : versions.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-dim)' }}>
                    Henüz tanımlı sürüm bulunmuyor.
                  </td>
                </tr>
              ) : (
                versions.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <span style={{ fontWeight: 800, color: '#38bdf8', fontSize: 15 }}>v{v.version}</span>
                      {v.minSupportedVersion && (
                        <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>Min: v{v.minSupportedVersion}</div>
                      )}
                    </td>
                    <td>
                      <span className="badge badge-info">{v.platform.toUpperCase()}</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: '#fff' }}>{v.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'pre-line', marginTop: 2 }}>
                        {v.releaseNotes}
                      </div>
                    </td>
                    <td>
                      {v.forceUpdate ? (
                        <span className="badge badge-danger" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <ShieldAlert size={12} /> Zorunlu
                        </span>
                      ) : (
                        <span className="badge badge-neutral">Opsiyonel</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${v.isActive ? 'badge-success' : 'badge-neutral'}`}>
                        {v.isActive ? 'Aktif' : 'Pasif'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button onClick={() => openEdit(v)} className="btn btn-secondary btn-sm" title="Düzenle">
                          <Edit size={13} />
                        </button>
                        <button onClick={() => handleDelete(v)} className="btn btn-danger btn-sm" title="Sil">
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

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `v${editing.version} Düzenle` : 'Yeni Uygulama Sürümü Yayınla'}
        maxWidth={560}
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="form-label">Sürüm (X.Y.Z) *</label>
              <input className="input-field" placeholder="1.0.4" value={formVersion} onChange={(e) => setFormVersion(e.target.value)} required />
            </div>
            <div>
              <label className="form-label">Platform</label>
              <select className="select-field" value={formPlatform} onChange={(e) => setFormPlatform(e.target.value as 'all' | 'android' | 'ios')}>
                <option value="all">Tümü (Android & iOS)</option>
                <option value="android">Yalnızca Android</option>
                <option value="ios">Yalnızca iOS</option>
              </select>
            </div>
          </div>

          <div>
            <label className="form-label">Bilgilendirme Başlığı *</label>
            <input className="input-field" placeholder="Yeni Özellikler & İyileştirmeler" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} required />
          </div>

          <div>
            <label className="form-label">Sürüm Notları (Kullanıcıya Gösterilecek) *</label>
            <textarea className="textarea-field" rows={4} placeholder="• Yeni özellikler..." value={formReleaseNotes} onChange={(e) => setFormReleaseNotes(e.target.value)} required />
          </div>

          <div>
            <label className="form-label">Minimum Desteklenen Sürüm (Opsiyonel)</label>
            <input className="input-field" placeholder="1.0.2" value={formMinSupported} onChange={(e) => setFormMinSupported(e.target.value)} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="form-label">Android Mağaza URL</label>
              <input type="url" className="input-field" value={formAndroidUrl} onChange={(e) => setFormAndroidUrl(e.target.value)} />
            </div>
            <div>
              <label className="form-label">iOS Mağaza URL</label>
              <input type="url" className="input-field" value={formIosUrl} onChange={(e) => setFormIosUrl(e.target.value)} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 20, paddingTop: 4 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#fff', cursor: 'pointer' }}>
              <input type="checkbox" checked={formForceUpdate} onChange={(e) => setFormForceUpdate(e.target.checked)} />
              Zorunlu Güncelleme
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#fff', cursor: 'pointer' }}>
              <input type="checkbox" checked={formIsActive} onChange={(e) => setFormIsActive(e.target.checked)} />
              Aktif
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button type="button" onClick={() => setModalOpen(false)} className="btn btn-secondary">İptal</button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? 'Kaydediliyor...' : editing ? 'Güncelle' : 'Yayınla'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

