'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Mail, Send, Search, RefreshCw, User as UserIcon, Store } from 'lucide-react';
import api from '../../lib/api';
import { AdminMessageHistoryItem, User } from '../../lib/types';
import { useToast } from '../../context/ToastContext';

export default function MessagesAdminPage() {
  const { showToast } = useToast();

  const [history, setHistory] = useState<AdminMessageHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const [userSearch, setUserSearch] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const [title, setTitle] = useState('Civarımda Yönetim Mesajı');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await api.getAdminMessagesHistory(1, 30);
      setHistory(res.messages || []);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Mesaj geçmişi yüklenemedi.', 'error');
    } finally {
      setLoadingHistory(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    api
      .getAdminMessagesHistory(1, 30)
      .then((res) => {
        if (active) setHistory(res.messages || []);
      })
      .catch((err: unknown) => {
        if (active) {
          showToast(err instanceof Error ? err.message : 'Mesaj geçmişi yüklenemedi.', 'error');
        }
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const handleSearchUsers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userSearch.trim()) {
      showToast('Aramak için isim veya e-posta yazın.', 'warning');
      return;
    }
    setSearchingUsers(true);
    try {
      const res = await api.getUsers({ search: userSearch.trim(), limit: 10 });
      const list = res.users || res.data || [];
      setSearchResults(list);
      if (list.length === 0) {
        showToast('Eşleşen kullanıcı bulunamadı.', 'info');
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Kullanıcı araması başarısız.', 'error');
    } finally {
      setSearchingUsers(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) {
      showToast('Önce alıcı kullanıcı seçin.', 'warning');
      return;
    }
    if (!message.trim()) {
      showToast('Lütfen mesaj metnini yazın.', 'warning');
      return;
    }

    setSending(true);
    try {
      await api.sendMessageToUser(selectedUser.id, {
        title: title.trim() || 'Civarımda Yönetim Mesajı',
        message: message.trim(),
      });
      showToast(`${selectedUser.fullName} kullanıcısına mesaj gönderildi.`, 'success');
      setMessage('');
      await loadHistory();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Mesaj gönderilemedi.', 'error');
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
            <Mail size={24} color="#38bdf8" />
            Yönetim Mesajları
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
            Kullanıcılara veya işletmelere doğrudan yönetim mesajı gönderin ve geçmiş mesajları takip edin.
          </p>
        </div>
        <button className="btn btn-secondary" onClick={loadHistory} disabled={loadingHistory}>
          <RefreshCw size={15} />
          Yenile
        </button>
      </div>

      {/* Composer Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, alignItems: 'start' }}>
        {/* Left: User Search & Select */}
        <div className="glass-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
            <UserIcon size={17} color="#38bdf8" />
            1. Alıcı Kullanıcı Seçin
          </h2>

          <form onSubmit={handleSearchUsers} style={{ display: 'flex', gap: 8 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: 12, top: 13 }} />
              <input
                className="input"
                style={{ paddingLeft: 36 }}
                placeholder="İsim veya e-posta ara (ör: ali.cetin)"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-secondary" disabled={searchingUsers}>
              {searchingUsers ? 'Aranıyor...' : 'Ara'}
            </button>
          </form>

          {selectedUser && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                background: 'rgba(56, 189, 248, 0.14)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <div>
                <div style={{ fontWeight: 700, color: '#fff', fontSize: 13 }}>{selectedUser.fullName}</div>
                <div style={{ fontSize: 11, color: '#cbd5e1' }}>{selectedUser.email || selectedUser.id}</div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedUser(null)}
              >
                Değiştir
              </button>
            </div>
          )}

          {searchResults.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 230, overflowY: 'auto' }}>
              {searchResults.map((u) => {
                const isSelected = selectedUser?.id === u.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setSelectedUser(u)}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: isSelected ? '1px solid #38bdf8' : '1px solid var(--border-subtle)',
                      background: isSelected ? 'rgba(56, 189, 248, 0.1)' : 'rgba(255,255,255,0.02)',
                      color: '#fff',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{u.fullName}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>{u.email || u.id}</div>
                    </div>
                    {u.isBusiness && (
                      <span className="badge badge-info" style={{ fontSize: 10 }}>
                        <Store size={10} style={{ marginRight: 3 }} /> İşletme
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Compose Message */}
        <form onSubmit={handleSend} className="glass-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Send size={17} color="#38bdf8" />
            2. Mesaj Yaz & Gönder
          </h2>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
              Başlık
            </label>
            <input
              className="input"
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
              Mesaj
            </label>
            <textarea
              className="input"
              rows={5}
              maxLength={1000}
              placeholder="Kullanıcının bildirim kutusuna ve telefonuna gidecek mesaj..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              style={{ resize: 'vertical' }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={sending || !selectedUser}>
              <Send size={15} />
              {sending ? 'Gönderiliyor...' : 'Mesajı Gönder'}
            </button>
          </div>
        </form>
      </div>

      {/* History Table */}
      <div className="glass-card" style={{ padding: 22 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 14 }}>
          Gönderilen Yönetim Mesajları
        </h2>
        {history.length === 0 ? (
          <p style={{ color: 'var(--text-dim)', fontSize: 13 }}>
            {loadingHistory ? 'Yükleniyor...' : 'Henüz gönderilmiş yönetim mesajı yok.'}
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Alıcı</th>
                  <th>Başlık & Mesaj</th>
                  <th>Gönderen Admin</th>
                  <th>Tarih</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item.id}>
                    <td>
                      {item.targetUser ? (
                        <Link href={`/users/${item.targetUser.id}`} style={{ color: '#38bdf8', fontWeight: 600, textDecoration: 'underline' }}>
                          {item.targetUser.fullName}
                        </Link>
                      ) : (
                        <span style={{ color: 'var(--text-dim)' }}>Silinmiş Kullanıcı</span>
                      )}
                    </td>
                    <td style={{ maxWidth: 420 }}>
                      <div style={{ fontWeight: 700, color: '#fff', fontSize: 13 }}>{item.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{item.message}</div>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {item.senderAdmin?.fullName || 'Admin'}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-dim)', whiteSpace: 'nowrap' }}>
                      {new Date(item.createdAt).toLocaleString('tr-TR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
