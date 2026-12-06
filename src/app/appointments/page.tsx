'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  CalendarClock,
  RefreshCw,
  Search,
  Check,
  CheckCheck,
  X,
  UserX,
  ListOrdered,
} from 'lucide-react';
import { Modal } from '../../components/Modal';
import { useToast } from '../../context/ToastContext';
import api from '../../lib/api';
import { AppointmentAnalyticsResponse, AppointmentItem, AppointmentStatus } from '../../lib/types';

export default function AppointmentsPage() {
  const { showToast } = useToast();

  const [items, setItems] = useState<AppointmentItem[]>([]);
  const [analytics, setAnalytics] = useState<AppointmentAnalyticsResponse | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [stats, setStats] = useState({
    total: 0,
    pendingCount: 0,
    confirmedCount: 0,
    completedCount: 0,
    cancelledCount: 0,
  });
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | ''>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [loading, setLoading] = useState(true);
  const [priceListBizName, setPriceListBizName] = useState('');
  const [priceList, setPriceList] = useState<Array<{ id: string; name: string; description: string; durationMinutes: number; price: number; currency: string }>>([]);
  const [priceModalOpen, setPriceModalOpen] = useState(false);

  const openPriceList = async (bizId: string, bizName: string) => {
    try {
      const list = await api.getBusinessPriceList(bizId);
      setPriceListBizName(bizName);
      setPriceList(list || []);
      setPriceModalOpen(true);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Fiyat listesi yüklenemedi.', 'error');
    }
  };

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const [res, analyticsRes] = await Promise.all([
        api.getAdminAppointments({
          status: statusFilter || undefined,
          search: searchTerm.trim() || undefined,
          page,
          limit: 25,
        }),
        api.getAdminAppointmentAnalytics(selectedMonth),
      ]);
      setItems(res.items || []);
      if (res.stats) setStats(res.stats);
      setHasMore(Boolean(res.pagination?.hasMore));
      setTotalFiltered(Number(res.pagination?.total || 0));
      setAnalytics(analyticsRes);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Randevular yüklenemedi.', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchTerm, selectedMonth, page, showToast]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const handleStatusChange = async (id: string, nextStatus: AppointmentStatus) => {
    try {
      await api.updateAdminAppointmentStatus(id, nextStatus);
      showToast('Randevu durumu güncellendi.', 'success');
      await fetchAppointments();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Durum güncellenemedi.', 'error');
    }
  };

  const getStatusBadge = (status: AppointmentStatus) => {
    switch (status) {
      case 'confirmed':
        return <span className="badge badge-info">Onaylandı</span>;
      case 'completed':
        return <span className="badge badge-success">Tamamlandı</span>;
      case 'cancelled':
        return <span className="badge badge-danger">İptal</span>;
      case 'no_show':
        return <span className="badge badge-neutral">Gelmedi</span>;
      default:
        return <span className="badge badge-warning">Bekliyor</span>;
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <CalendarClock size={24} color="#38bdf8" />
            <span>Kuaför & İşletme Randevu Yönetimi</span>
          </h1>
          <p className="page-subtitle">
            Platform genelindeki kuaför/işletme randevularını, yoğunluğu ve durumları yönetin
          </p>
        </div>
        <button onClick={fetchAppointments} className="btn btn-secondary">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Yenile</span>
        </button>
      </div>

      {/* Özet Kartları */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Toplam Randevu</span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#fff', marginTop: 4 }}>{stats.total}</p>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Onay Bekleyen</span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#fbbf24', marginTop: 4 }}>{stats.pendingCount}</p>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Onaylanan</span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#38bdf8', marginTop: 4 }}>{stats.confirmedCount}</p>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Tamamlanan</span>
          <p style={{ fontSize: 24, fontWeight: 800, color: '#34d399', marginTop: 4 }}>{stats.completedCount}</p>
        </div>
      </div>

      {/* Filtre Barı */}
      <div className="glass-card" style={{ padding: 14, marginBottom: 20, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
          <input
            type="text"
            className="input-field"
            style={{ paddingLeft: 36 }}
            placeholder="Hizmet adı veya tarih (YYYY-AA-GG) ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <select
          className="select-field"
          style={{ width: 190 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as AppointmentStatus | '')}
        >
          <option value="">Tüm Durumlar</option>
          <option value="pending">Bekleyenler</option>
          <option value="confirmed">Onaylananlar</option>
          <option value="completed">Tamamlananlar</option>
          <option value="cancelled">İptal Edilenler</option>
          <option value="no_show">Gelmeyenler</option>
        </select>
      </div>

      {/* Randevu Tablosu */}
      <div className="glass-card" style={{ overflow: 'hidden', marginBottom: 24 }}>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>İşletme / Kuaför</th>
                <th>Müşteri</th>
                <th>Hizmet & Ücret</th>
                <th>Tarih & Saat</th>
                <th>Durum</th>
                <th style={{ textAlign: 'right' }}>Kontroller</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0' }}>
                    <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 8px', color: 'var(--primary)' }} />
                    <p style={{ color: 'var(--text-muted)' }}>Randevular yükleniyor...</p>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-dim)' }}>
                    Kayıtlı randevu bulunamadı.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: '#fff' }}>
                        {item.business?.businessName || 'İşletme'}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                        {item.business?.businessCity || '-'}
                      </div>
                    </td>
                    <td style={{ color: '#e5e7eb', fontWeight: 500 }}>
                      {item.customer?.fullName || 'Müşteri'}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: '#fff' }}>{item.serviceName}</div>
                      <div style={{ fontSize: 12, color: '#34d399' }}>
                        {item.durationMinutes} dk • {Number(item.price).toLocaleString('tr-TR')} TRY
                      </div>
                      {item.requestedTreatment && (
                        <div style={{ fontSize: 11, color: '#e5e7eb', marginTop: 2 }}>
                          İstek: {item.requestedTreatment}
                        </div>
                      )}
                      {item.customerNote && (
                        <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 2 }}>
                          Not: {item.customerNote}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: '#fff' }}>{item.appointmentDate}</div>
                      <div style={{ fontSize: 12, color: '#38bdf8' }}>
                        {item.startTime} - {item.endTime}
                      </div>
                    </td>
                    <td>{getStatusBadge(item.status)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          onClick={() => openPriceList(item.businessUserId, item.business?.businessName || 'Kuaför')}
                          className="btn btn-secondary btn-sm"
                          title="Fiyat Listesi"
                        >
                          <ListOrdered size={13} />
                        </button>
                        {item.status === 'pending' && (
                          <button
                            onClick={() => handleStatusChange(item.id, 'confirmed')}
                            className="btn btn-primary btn-sm"
                            title="Onayla"
                          >
                            <Check size={13} />
                          </button>
                        )}
                        {(item.status === 'pending' || item.status === 'confirmed') && (
                          <>
                            <button
                              onClick={() => handleStatusChange(item.id, 'completed')}
                              className="btn btn-secondary btn-sm"
                              title="Tamamlandı"
                            >
                              <CheckCheck size={13} />
                            </button>
                            <button
                              onClick={() => handleStatusChange(item.id, 'no_show')}
                              className="btn btn-secondary btn-sm"
                              title="Gelmedi (No-Show)"
                            >
                              <UserX size={13} />
                            </button>
                            <button
                              onClick={() => handleStatusChange(item.id, 'cancelled')}
                              className="btn btn-danger btn-sm"
                              title="İptal Et"
                            >
                              <X size={13} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 16px',
            borderTop: '1px solid var(--border-subtle)',
            fontSize: 12,
            color: 'var(--text-muted)',
          }}
        >
          <span>Toplam {totalFiltered} randevu • Sayfa {page}</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
              className="btn btn-secondary btn-sm"
            >
              Önceki
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={!hasMore || loading}
              className="btn btn-secondary btn-sm"
            >
              Sonraki
            </button>
          </div>
        </div>
      </div>

      {/* Aylık Özet & Müşteri Sadakat / İptal Analitiği */}
      {analytics && (
        <div className="glass-card" style={{ overflow: 'hidden', marginBottom: 24 }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>Aylık Müşteri Analitiği & Sadakat Raporu</h2>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                Aylık tekil müşteri sayısı, kaç kere geldikleri ve iptal oranları
              </p>
            </div>
            <input
              type="month"
              className="input-field"
              style={{ width: 170 }}
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, padding: 16, borderBottom: '1px solid var(--border-subtle)' }}>
            <div>
              <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>Aylık Müşteri</span>
              <p style={{ fontSize: 20, fontWeight: 800, color: '#38bdf8' }}>{analytics.monthlySummary.uniqueCustomers}</p>
            </div>
            <div>
              <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>Gelen (Tamamlanan)</span>
              <p style={{ fontSize: 20, fontWeight: 800, color: '#34d399' }}>{analytics.monthlySummary.completedCount}</p>
            </div>
            <div>
              <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>Aylık İptal</span>
              <p style={{ fontSize: 20, fontWeight: 800, color: '#f87171' }}>{analytics.monthlySummary.cancelledCount}</p>
            </div>
            <div>
              <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>Sadık Müşteri (2+)</span>
              <p style={{ fontSize: 20, fontWeight: 800, color: '#fbbf24' }}>{analytics.monthlySummary.repeatCustomerCount}</p>
            </div>
            <div>
              <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>Aylık Ciro</span>
              <p style={{ fontSize: 20, fontWeight: 800, color: '#34d399' }}>
                {analytics.monthlySummary.totalRevenue.toLocaleString('tr-TR')} TRY
              </p>
            </div>
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Müşteri</th>
                  <th>Kaç Kere Geldi</th>
                  <th>Toplam Randevu</th>
                  <th>İptal Ettiği</th>
                  <th>Toplam Harcama</th>
                  <th>Son Randevu</th>
                </tr>
              </thead>
              <tbody>
                {analytics.customers.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-dim)' }}>
                      Henüz müşteri analitik verisi oluşmamış.
                    </td>
                  </tr>
                ) : (
                  analytics.customers.map((c) => (
                    <tr key={c.customerId}>
                      <td style={{ fontWeight: 600, color: '#fff' }}>{c.fullName}</td>
                      <td>
                        <span className="badge badge-success">{c.completedVisits} kez geldi</span>
                      </td>
                      <td>{c.totalBookings}</td>
                      <td>
                        <span className={`badge ${c.cancelledCount > 0 ? 'badge-danger' : 'badge-neutral'}`}>
                          {c.cancelledCount} iptal
                        </span>
                      </td>
                      <td style={{ fontWeight: 600, color: '#34d399' }}>
                        {c.totalSpent.toLocaleString('tr-TR')} TRY
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.lastVisitDate}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={priceModalOpen}
        onClose={() => setPriceModalOpen(false)}
        title={`${priceListBizName} — Fiyat Listesi`}
        maxWidth={520}
      >
        {priceList.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Bu işletme henüz hizmet/fiyat eklememiş.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {priceList.map((svc) => (
              <div
                key={svc.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, color: '#fff', fontSize: 14 }}>{svc.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>{svc.durationMinutes} dakika</div>
                </div>
                <div style={{ fontWeight: 700, color: '#34d399', fontSize: 14 }}>
                  {Number(svc.price).toLocaleString('tr-TR')} {svc.currency || 'TRY'}
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}

