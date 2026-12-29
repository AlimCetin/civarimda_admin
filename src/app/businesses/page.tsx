'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ShieldOff,
  Phone,
  MapPin,
  QrCode,
  Megaphone,
  Tag,
  CalendarClock,
  Eye,
} from 'lucide-react';
import api from '../../lib/api';
import { AdminBusinessItem, AdminBusinessesResponse } from '../../lib/types';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../../components/Modal';

export default function BusinessesPage() {
  const { showToast } = useToast();

  const [data, setData] = useState<AdminBusinessesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [verifiedFilter, setVerifiedFilter] = useState<'' | 'true' | 'false'>('');
  const [cityFilter, setCityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [page, setPage] = useState(1);
  const [actionId, setActionId] = useState<string | null>(null);
  const [selectedBusiness, setSelectedBusiness] = useState<AdminBusinessItem | null>(null);

  const fetchBusinesses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getBusinesses({
        page,
        limit: 20,
        search: search.trim() || undefined,
        verified: verifiedFilter || undefined,
        city: cityFilter || undefined,
        category: categoryFilter || undefined,
      });
      setData(res);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'İşletmeler yüklenemedi.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, verifiedFilter, cityFilter, categoryFilter, showToast]);

  useEffect(() => {
    let active = true;
    api
      .getBusinesses({
        page,
        limit: 20,
        search: search.trim() || undefined,
        verified: verifiedFilter || undefined,
        city: cityFilter || undefined,
        category: categoryFilter || undefined,
      })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err: unknown) => {
        if (active) {
          showToast(err instanceof Error ? err.message : 'İşletmeler yüklenemedi.', 'error');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, search, verifiedFilter, cityFilter, categoryFilter, showToast]);

  const handleToggleVerify = async (biz: AdminBusinessItem, nextVerified: boolean) => {
    setActionId(biz.id);
    try {
      await api.verifyBusiness(biz.id, nextVerified);
      showToast(
        `${biz.businessName} ${nextVerified ? 'onaylandı' : 'onayı kaldırıldı'}.`,
        'success',
      );
      await fetchBusinesses();
      if (selectedBusiness?.id === biz.id) {
        setSelectedBusiness({ ...biz, businessVerified: nextVerified });
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'İşlem başarısız oldu.', 'error');
    } finally {
      setActionId(null);
    }
  };

  const summary = data?.summary;
  const businesses = data?.businesses || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 10 }}>
            <Building2 size={24} color="#38bdf8" />
            İşletme Yönetimi
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
            Kayıtlı işletmeleri inceleyin, doğrulama onayını yönetin ve QR / reklam / randevu performansını takip edin.
          </p>
        </div>
        <button className="btn btn-secondary" onClick={fetchBusinesses} disabled={loading}>
          <RefreshCw size={15} />
          Yenile
        </button>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
        <div className="glass-card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Toplam İşletme</span>
            <Building2 size={18} color="#38bdf8" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#fff', marginTop: 8 }}>
            {summary?.totalBusinesses ?? '—'}
          </div>
        </div>

        <div className="glass-card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Onaylı İşletmeler</span>
            <CheckCircle2 size={18} color="#22c55e" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#22c55e', marginTop: 8 }}>
            {summary?.verifiedBusinesses ?? '—'}
          </div>
        </div>

        <div className="glass-card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Onay Bekleyenler</span>
            <Clock size={18} color="#f59e0b" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#f59e0b', marginTop: 8 }}>
            {summary?.pendingBusinesses ?? '—'}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card" style={{ padding: 16, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <div style={{ position: 'relative' }}>
          <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: 12, top: 13 }} />
          <input
            className="input"
            style={{ paddingLeft: 36 }}
            placeholder="İşletme, telefon veya şehir ara..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
          />
        </div>

        <select
          className="input"
          value={verifiedFilter}
          onChange={(e) => {
            setPage(1);
            setVerifiedFilter(e.target.value as '' | 'true' | 'false');
          }}
        >
          <option value="">Tüm Durumlar</option>
          <option value="true">Onaylı İşletmeler</option>
          <option value="false">Onay Bekleyenler</option>
        </select>

        <select
          className="input"
          value={cityFilter}
          onChange={(e) => {
            setPage(1);
            setCityFilter(e.target.value);
          }}
        >
          <option value="">Tüm Şehirler</option>
          {(summary?.cities || []).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          className="input"
          value={categoryFilter}
          onChange={(e) => {
            setPage(1);
            setCategoryFilter(e.target.value);
          }}
        >
          <option value="">Tüm Kategoriler</option>
          {(summary?.categories || []).map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="glass-card" style={{ padding: 20 }}>
        {businesses.length === 0 ? (
          <p style={{ color: 'var(--text-dim)', fontSize: 13 }}>
            {loading ? 'Yükleniyor...' : 'Kriterlere uygun işletme bulunamadı.'}
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', textAlign: 'left' }}>
                  <th style={{ padding: '10px 8px' }}>İşletme</th>
                  <th style={{ padding: '10px 8px' }}>İletişim & Konum</th>
                  <th style={{ padding: '10px 8px' }}>Aktivite</th>
                  <th style={{ padding: '10px 8px' }}>Durum</th>
                  <th style={{ padding: '10px 8px', textAlign: 'right' }}>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {businesses.map((biz) => (
                  <tr key={biz.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding: '12px 8px' }}>
                      <div style={{ fontWeight: 700, color: '#fff' }}>{biz.businessName}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                        {biz.businessCategory || 'Kategori belirtilmemiş'} • {biz.fullName}
                      </div>
                    </td>

                    <td style={{ padding: '12px 8px' }}>
                      <div style={{ fontSize: 12, color: '#e2e8f0' }}>{biz.email || '—'}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 3, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span><Phone size={11} style={{ display: 'inline', marginRight: 3 }} />{biz.businessPhone || '—'}</span>
                        <span><MapPin size={11} style={{ display: 'inline', marginRight: 3 }} />{biz.businessCity || '—'}</span>
                      </div>
                    </td>

                    <td style={{ padding: '12px 8px' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 11, color: 'var(--text-muted)' }}>
                        <span title="QR Davet"><QrCode size={12} style={{ display: 'inline', marginRight: 3 }} />{biz.referralCode || 'Yok'} ({biz.verifiedReferrals})</span>
                        <span title="Aktif Reklam"><Megaphone size={12} style={{ display: 'inline', marginRight: 3 }} />{biz.activeAdsCount}</span>
                        <span title="Kampanya"><Tag size={12} style={{ display: 'inline', marginRight: 3 }} />{biz.campaignsCount}</span>
                        <span title="Randevu"><CalendarClock size={12} style={{ display: 'inline', marginRight: 3 }} />{biz.appointmentsCount}</span>
                      </div>
                    </td>

                    <td style={{ padding: '12px 8px' }}>
                      {biz.isPermanentlyBanned ? (
                        <span className="badge badge-danger">Askıda</span>
                      ) : biz.businessVerified ? (
                        <span className="badge badge-success">Onaylı</span>
                      ) : (
                        <span className="badge badge-warning">Onay Bekliyor</span>
                      )}
                    </td>

                    <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 8 }}>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '6px 10px', fontSize: 12 }}
                          onClick={() => setSelectedBusiness(biz)}
                        >
                          <Eye size={13} />
                          Detay
                        </button>
                        {biz.businessVerified ? (
                          <button
                            className="btn btn-secondary"
                            style={{ padding: '6px 10px', fontSize: 12, color: '#f59e0b' }}
                            disabled={actionId === biz.id}
                            onClick={() => handleToggleVerify(biz, false)}
                          >
                            <ShieldOff size={13} />
                            Onayı Kaldır
                          </button>
                        ) : (
                          <button
                            className="btn btn-primary"
                            style={{ padding: '6px 10px', fontSize: 12 }}
                            disabled={actionId === biz.id}
                            onClick={() => handleToggleVerify(biz, true)}
                          >
                            <ShieldCheck size={13} />
                            Onayla
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {data?.pagination && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, fontSize: 12, color: 'var(--text-dim)' }}>
            <span>Toplam {data.pagination.total} işletme</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="btn btn-secondary"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Önceki
              </button>
              <button
                className="btn btn-secondary"
                disabled={!data.pagination.hasMore || loading}
                onClick={() => setPage((p) => p + 1)}
              >
                Sonraki
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <Modal
        isOpen={Boolean(selectedBusiness)}
        onClose={() => setSelectedBusiness(null)}
        title={selectedBusiness?.businessName || 'İşletme Detayı'}
      >
        {selectedBusiness && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13, color: '#e2e8f0' }}>
            <div><strong>Yetkili:</strong> {selectedBusiness.fullName}</div>
            <div><strong>E-posta:</strong> {selectedBusiness.email || '—'}</div>
            <div><strong>Kategori:</strong> {selectedBusiness.businessCategory || '—'}</div>
            <div><strong>Telefon:</strong> {selectedBusiness.businessPhone || '—'}</div>
            <div><strong>Şehir:</strong> {selectedBusiness.businessCity || '—'}</div>
            <div><strong>Adres:</strong> {selectedBusiness.businessAddress || '—'}</div>
            <div><strong>QR Kodu:</strong> {selectedBusiness.referralCode || 'Oluşturulmamış'} ({selectedBusiness.verifiedReferrals} doğrulanmış kullanıcı)</div>
            <div><strong>Kayıt Tarihi:</strong> {new Date(selectedBusiness.createdAt).toLocaleString('tr-TR')}</div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
              <button
                className={selectedBusiness.businessVerified ? 'btn btn-secondary' : 'btn btn-primary'}
                disabled={actionId === selectedBusiness.id}
                onClick={() => handleToggleVerify(selectedBusiness, !selectedBusiness.businessVerified)}
              >
                {selectedBusiness.businessVerified ? 'Onayı Kaldır' : 'İşletmeyi Onayla'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
