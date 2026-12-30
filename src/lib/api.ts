import {
  User,
  DashboardStats,
  Report,
  ReportStats,
  Ad,
  AdPackage,
  AdStats,
  FreeAdPolicy,
  RegionalNews,
  NewsCategory,
  NewsScope,
  NewsSourceItem,
  ConfessionStatus,
  AdminConfessionItem,
  ConfessionAuthorSummary,
  ReferralAdminOverview,
  ReferralRewardAdminItem,
  ActivityLog,
  PaginatedResponse,
  SystemHealth,
  ReportStatus,
  ReportType,
  ReportPriority,
  AdStatus,
  ActivityType,
  AdminPushStats,
  PushAudienceType,
  PushCampaignItem,
  PushTargetScreen,
  Campaign,
  Place,
  Feedback,
  FeedbackStats,
  AppSetting,
  StorageQuotaStatus,
  SystemErrorLog,
  SystemErrorSource,
  AppointmentItem,
  AppointmentStatus,
  AppointmentAnalyticsResponse,
  AppVersionItem,
  OtaReleaseItem,
  SecurityEventType,
  SecurityLogsResponse,
  AdminBusinessesResponse,
  AdminMessageHistoryItem,
} from './types';

const DEFAULT_API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://civarimda.com.tr/api';

class ApiClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = DEFAULT_API_URL;
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('civarimda_api_url');
      if (
        stored &&
        !stored.includes('civarimda-api') &&
        !stored.includes('civarimda.onrender.com') &&
        !stored.includes('localhost') &&
        !stored.includes('127.0.0.1')
      ) {
        this.baseUrl = stored;
      } else {
        localStorage.setItem('civarimda_api_url', DEFAULT_API_URL);
      }
    }
  }

  setBaseUrl(url: string) {
    this.baseUrl = url;
    if (typeof window !== 'undefined') {
      localStorage.setItem('civarimda_api_url', url);
    }
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  private getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('civarimda_admin_token');
  }

  setToken(token: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('civarimda_admin_token', token);
    }
  }

  removeToken() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('civarimda_admin_token');
      localStorage.removeItem('civarimda_admin_user');
    }
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
    const url = typeof window !== 'undefined' ? `/api/proxy/${cleanEndpoint}` : `${this.baseUrl}/${cleanEndpoint}`;
    const token = this.getToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'x-target-url': this.baseUrl,
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (response.status === 401) {
        // Token expired or invalid
        if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
          this.removeToken();
          window.location.href = '/login?expired=1';
        }
      }

      if (!response.ok) {
        let errorMessage = `HTTP Error ${response.status}`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorData.error || errorMessage;
          if (Array.isArray(errorMessage)) errorMessage = errorMessage.join(', ');
        } catch {
          // Response was not JSON
        }
        throw new Error(errorMessage);
      }

      // Handle 204 No Content
      if (response.status === 204) {
        return {} as T;
      }

      return await response.json();
    } catch (err: any) {
      console.error(`API Error [${endpoint}]:`, err);
      throw err;
    }
  }

  // --- Auth ---
  async login(email: string, password: string): Promise<{ accessToken: string; user: User }> {
    const res = await this.request<{ accessToken: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.setToken(res.accessToken);
    if (typeof window !== 'undefined') {
      localStorage.setItem('civarimda_admin_user', JSON.stringify(res.user));
    }
    return res;
  }

  async getMe(): Promise<User> {
    return this.request<User>('/users/me');
  }

  async logout(): Promise<void> {
    try {
      if (this.getToken()) {
        await this.request('/auth/logout', { method: 'POST' });
      }
    } catch {
      // Sunucu hatası olsa bile yerel token'ı mutlaka temizle
    } finally {
      this.removeToken();
    }
  }

  // --- Health ---
  async getHealth(): Promise<SystemHealth> {
    try {
      // 1. Önce PostgreSQL, Redis ve bellek metriklerini içeren detaylı sağlık uç noktasını çağır
      const detailed = await this.request<any>('/health/detailed');
      const isDbConnected =
        detailed?.services?.database?.status === 'up' ||
        detailed?.services?.database?.state === 'connected';

      const isHealthy =
        detailed?.status === 'healthy' ||
        detailed?.status === 'ok' ||
        detailed?.status === 'OK' ||
        isDbConnected;

      const parseMb = (val?: string): number => {
        if (!val) return 0;
        const num = parseFloat(val.replace(/[^0-9.]/g, ''));
        return isNaN(num) ? 0 : Math.round(num);
      };

      return {
        status: isHealthy ? 'ok' : 'degraded',
        timestamp: detailed?.timestamp || new Date().toISOString(),
        database: {
          status: isDbConnected ? 'connected' : 'disconnected',
        },
        memoryUsage: {
          heapUsedMB: parseMb(detailed?.system?.memory?.heapUsed),
          heapTotalMB: parseMb(detailed?.system?.memory?.heapTotal),
          rssMB: parseMb(detailed?.system?.memory?.total),
        },
        uptimeSeconds: Math.floor(detailed?.uptime || 0),
        version: detailed?.version || 'v1.0.2',
      };
    } catch {
      // 2. Detaylı uç nokta erişilemezse standart /health ile doğrula (sahte bellek verisi üretme)
      const basic = await this.request<{ status?: string }>('/health');
      const isOk =
        typeof basic?.status === 'string' &&
        (basic.status.toLowerCase() === 'ok' || basic.status.toLowerCase() === 'healthy');

      return {
        status: isOk ? 'ok' : 'degraded',
        timestamp: new Date().toISOString(),
        database: {
          status: isOk ? 'connected' : 'disconnected',
        },
        memoryUsage: {
          heapUsedMB: 0,
          heapTotalMB: 0,
          rssMB: 0,
        },
        uptimeSeconds: 0,
        version: 'v1.0.2',
      };
    }
  }

  // --- Dashboard ---
  async getDashboardStats(): Promise<DashboardStats> {
    return this.request<DashboardStats>('/admin/dashboard');
  }

  // --- Users Management ---
  async getUsers(params: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
    isBanned?: boolean;
  }): Promise<PaginatedResponse<User>> {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page.toString());
    if (params.limit) query.append('limit', params.limit.toString());
    if (params.search) query.append('search', params.search);
    if (params.role) query.append('role', params.role);
    if (params.isBanned !== undefined) query.append('isBanned', params.isBanned.toString());

    return this.request<PaginatedResponse<User>>(`/admin/users?${query.toString()}`);
  }

  async getUserById(id: string): Promise<User> {
    return this.request<User>(`/admin/users/${id}`);
  }

  async banUser(id: string, data: { reason: string; durationDays?: number; isPermanent?: boolean }): Promise<any> {
    return this.request(`/admin/users/${id}/ban`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async unbanUser(id: string): Promise<any> {
    return this.request(`/admin/users/${id}/unban`, {
      method: 'POST',
    });
  }

  async unlockUser(id: string): Promise<any> {
    return this.request(`/admin/users/${id}/unlock`, {
      method: 'POST',
    });
  }

  async getSecurityLogs(params: {
    page?: number;
    limit?: number;
    eventType?: SecurityEventType | '';
    email?: string;
    ipAddress?: string;
  }): Promise<SecurityLogsResponse> {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page.toString());
    if (params.limit) query.append('limit', params.limit.toString());
    if (params.eventType) query.append('eventType', params.eventType);
    if (params.email) query.append('email', params.email);
    if (params.ipAddress) query.append('ipAddress', params.ipAddress);
    return this.request<SecurityLogsResponse>(`/admin/security-logs?${query.toString()}`);
  }

  async warnUser(id: string, reason?: string): Promise<any> {
    return this.request(`/admin/users/${id}/warn`, {
      method: 'POST',
      body: JSON.stringify({ reason: reason || 'Topluluk kurallarını ihlal' }),
    });
  }

  async changeUserRole(id: string, role: string): Promise<any> {
    return this.request(`/admin/users/${id}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    });
  }

  async deletePost(id: string, reason?: string): Promise<any> {
    return this.request(`/admin/posts/${id}`, {
      method: 'DELETE',
      body: JSON.stringify({ reason: reason || 'Yönetici tarafından kaldırıldı' }),
    });
  }

  // --- Reports & Moderation ---
  async getReports(params: {
    page?: number;
    limit?: number;
    status?: ReportStatus;
    type?: ReportType;
    priority?: ReportPriority;
  }): Promise<PaginatedResponse<Report>> {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page.toString());
    if (params.limit) query.append('limit', params.limit.toString());
    if (params.status) query.append('status', params.status);
    if (params.type) query.append('type', params.type);
    if (params.priority) query.append('priority', params.priority);

    return this.request<PaginatedResponse<Report>>(`/reports?${query.toString()}`);
  }

  async getReportStats(): Promise<ReportStats> {
    return this.request<ReportStats>('/reports/statistics');
  }

  async updateReport(id: string, data: { status: ReportStatus; resolutionNote?: string }): Promise<Report> {
    return this.request<Report>(`/reports/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // --- Ads Management ---
  private normalizeAd(ad: any): Ad {
    if (!ad) return ad;
    const mediaType = (ad.mediaType || ad.type || 'image') as 'image' | 'video';
    const targetUrl = ad.targetUrl || ad.linkUrl || '';
    return {
      ...ad,
      mediaType,
      type: mediaType,
      targetUrl,
      linkUrl: targetUrl,
      impressions: ad.impressions ?? ad.impressionCount ?? 0,
      clicks: ad.clicks ?? ad.clickCount ?? 0,
      views: ad.views ?? ad.viewCount ?? 0,
      impressionCount: ad.impressionCount ?? ad.impressions ?? 0,
      clickCount: ad.clickCount ?? ad.clicks ?? 0,
      viewCount: ad.viewCount ?? ad.views ?? 0,
    };
  }

  async getAds(params: { page?: number; limit?: number; status?: AdStatus }): Promise<PaginatedResponse<Ad>> {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page.toString());
    if (params.limit) query.append('limit', params.limit.toString());
    if (params.status) query.append('status', params.status);

    const res = await this.request<any>(`/ads?${query.toString()}`);
    const rawAds = res.ads || res.data || [];
    const normalizedAds = rawAds.map((a: any) => this.normalizeAd(a));

    return {
      ...res,
      ads: normalizedAds,
      data: normalizedAds,
    };
  }

  async getAdStats(adId?: string): Promise<AdStats> {
    const query = adId ? `?adId=${adId}` : '';
    return this.request<AdStats>(`/ads/statistics${query}`);
  }

  async getFreeAdPolicy(): Promise<FreeAdPolicy> {
    return this.request<FreeAdPolicy>('/ads/free-tier-policy');
  }

  async updateFreeAdPolicy(data: Partial<FreeAdPolicy>): Promise<FreeAdPolicy> {
    return this.request<FreeAdPolicy>('/ads/free-tier-policy', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async createAd(data: Partial<Ad>): Promise<Ad> {
    const payload: Record<string, any> = {
      title: data.title,
      type: data.type || data.mediaType || 'image',
      mediaUrl: data.mediaUrl,
      linkUrl: data.linkUrl || data.targetUrl || '',
      description: data.description || '',
      scope: data.scope || 'national',
      city: data.scope === 'regional' ? data.city || '' : null,
      status: data.status || 'active',
      startDate: data.startDate,
      endDate: data.endDate,
    };
    if (data.maxImpressions !== undefined) payload.maxImpressions = data.maxImpressions;
    if (data.budget !== undefined) payload.budget = data.budget;

    const res = await this.request<any>('/ads', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return this.normalizeAd(res);
  }

  async updateAd(id: string, data: Partial<Ad>): Promise<Ad> {
    const payload: Record<string, any> = {};
    if (data.title !== undefined) payload.title = data.title;
    if (data.type !== undefined || data.mediaType !== undefined) {
      payload.type = data.type || data.mediaType;
    }
    if (data.mediaUrl !== undefined) payload.mediaUrl = data.mediaUrl;
    if (data.linkUrl !== undefined || data.targetUrl !== undefined) {
      payload.linkUrl = data.linkUrl || data.targetUrl;
    }
    if (data.description !== undefined) payload.description = data.description;
    if (data.scope !== undefined) payload.scope = data.scope;
    if (data.city !== undefined) payload.city = data.scope === 'national' ? null : data.city;
    if (data.status !== undefined) payload.status = data.status;
    if (data.startDate !== undefined) payload.startDate = data.startDate;
    if (data.endDate !== undefined) payload.endDate = data.endDate;
    if (data.maxImpressions !== undefined) payload.maxImpressions = data.maxImpressions;
    if (data.budget !== undefined) payload.budget = data.budget;

    const res = await this.request<any>(`/ads/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return this.normalizeAd(res);
  }

  async deleteAd(id: string): Promise<any> {
    return this.request(`/ads/${id}`, {
      method: 'DELETE',
    });
  }

  async approveAd(id: string): Promise<Ad> {
    return this.request<Ad>(`/ads/${id}/approve`, {
      method: 'POST',
    });
  }

  // --- Activity / Audit Logs ---
  async getActivityLogs(params: {
    page?: number;
    limit?: number;
    adminId?: string;
    activityType?: ActivityType;
  }): Promise<PaginatedResponse<ActivityLog>> {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page.toString());
    if (params.limit) query.append('limit', params.limit.toString());
    if (params.adminId) query.append('adminId', params.adminId);
    if (params.activityType) query.append('activityType', params.activityType);

    return this.request<PaginatedResponse<ActivityLog>>(`/admin/activity-logs?${query.toString()}`);
  }

  // --- Kampanyalar (Campaigns) ---
  async getCampaigns(params: { city?: string; lat?: number; lng?: number; radius?: number } = {}): Promise<Campaign[]> {
    const query = new URLSearchParams();
    if (params.city) query.append('city', params.city);
    if (params.lat !== undefined) query.append('lat', params.lat.toString());
    if (params.lng !== undefined) query.append('lng', params.lng.toString());
    if (params.radius !== undefined) query.append('radius', params.radius.toString());

    return this.request<Campaign[]>(`/campaigns?${query.toString()}`);
  }

  async createCampaign(data: Partial<Campaign>): Promise<Campaign> {
    return this.request<Campaign>('/campaigns', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateCampaign(id: string, data: Partial<Campaign>): Promise<Campaign> {
    return this.request<Campaign>(`/campaigns/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteCampaign(id: string): Promise<any> {
    return this.request(`/campaigns/${id}`, {
      method: 'DELETE',
    });
  }

  // --- Keşif Yerleri & Mekanlar (Places) ---
  async getPlaces(params: { city?: string; category?: string; lat?: number; lng?: number; radius?: number } = {}): Promise<Place[]> {
    const query = new URLSearchParams();
    if (params.city) query.append('city', params.city);
    if (params.category) query.append('category', params.category);
    if (params.lat !== undefined) query.append('lat', params.lat.toString());
    if (params.lng !== undefined) query.append('lng', params.lng.toString());
    if (params.radius !== undefined) query.append('radius', params.radius.toString());

    return this.request<Place[]>(`/places?${query.toString()}`);
  }

  async createPlace(data: Partial<Place>): Promise<Place> {
    return this.request<Place>('/places', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updatePlace(id: string, data: Partial<Place>): Promise<Place> {
    return this.request<Place>(`/places/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deletePlace(id: string): Promise<any> {
    return this.request(`/places/${id}`, {
      method: 'DELETE',
    });
  }

  // --- Sistem ve Depolama Ayarları (Settings) ---
  async getSettings(): Promise<AppSetting[]> {
    return this.request<AppSetting[]>('/admin/settings');
  }

  async updateSettings(settings: Record<string, any>): Promise<{ success: boolean; updatedCount: number }> {
    return this.request('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  }

  async testStorage(provider: string, config?: Record<string, string>): Promise<{ success: boolean; message: string }> {
    return this.request('/admin/settings/test-storage', {
      method: 'POST',
      body: JSON.stringify({ provider, config }),
    });
  }

  async getStorageQuota(): Promise<StorageQuotaStatus> {
    return this.request<StorageQuotaStatus>('/admin/storage-quota');
  }

  async syncStorageQuota(): Promise<StorageQuotaStatus> {
    return this.request<StorageQuotaStatus>('/admin/storage-quota/sync', {
      method: 'POST',
    });
  }

  // --- Geri Bildirimler & Değerlendirmeler (Feedback) ---
  async getFeedbacks(params: { status?: string; type?: string } = {}): Promise<Feedback[]> {
    const query = new URLSearchParams();
    if (params.status) query.append('status', params.status);
    if (params.type) query.append('type', params.type);

    return this.request<Feedback[]>(`/admin/feedback?${query.toString()}`);
  }

  async getFeedbackStats(): Promise<FeedbackStats> {
    return this.request<FeedbackStats>('/admin/feedback/stats');
  }

  async updateFeedbackStatus(id: string, status: string, adminNote?: string): Promise<Feedback> {
    return this.request<Feedback>(`/admin/feedback/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, adminNote }),
    });
  }

  // --- Bölgesel Haberler ve Duyurular (News) ---
  async getNews(params: {
    city?: string;
    scope?: NewsScope;
    category?: NewsCategory;
    page?: number;
    limit?: number;
    includeInactive?: boolean;
  } = {}): Promise<{ items: RegionalNews[]; pagination: { page: number; limit: number; total: number; hasMore: boolean } }> {
    const query = new URLSearchParams();
    if (params.city) query.append('city', params.city);
    if (params.scope) query.append('scope', params.scope);
    if (params.category) query.append('category', params.category);
    if (params.page) query.append('page', params.page.toString());
    if (params.limit) query.append('limit', params.limit.toString());
    if (params.includeInactive) query.append('includeInactive', 'true');
    return this.request(`/news?${query.toString()}`);
  }

  async createNews(data: Partial<RegionalNews>): Promise<RegionalNews> {
    return this.request<RegionalNews>('/news', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateNews(id: string, data: Partial<RegionalNews>): Promise<RegionalNews> {
    return this.request<RegionalNews>(`/news/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteNews(id: string): Promise<{ success: boolean }> {
    return this.request(`/news/${id}`, { method: 'DELETE' });
  }

  async getNewsSources(): Promise<NewsSourceItem[]> {
    return this.request<NewsSourceItem[]>('/news/sources');
  }

  async createNewsSource(data: {
    name: string;
    feedUrl: string;
    scope: NewsScope;
    city?: string;
    category?: NewsCategory;
  }): Promise<NewsSourceItem> {
    return this.request<NewsSourceItem>('/news/sources', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteNewsSource(id: string): Promise<{ success: boolean }> {
    return this.request(`/news/sources/${id}`, { method: 'DELETE' });
  }

  async scrapeNewsNow(city?: string): Promise<{
    inserted: number;
    skipped: number;
    sourcesProcessed: number;
  }> {
    return this.request('/news/scrape-now', {
      method: 'POST',
      body: JSON.stringify(city ? { city } : {}),
    });
  }

  // --- İtiraf Moderasyonu (Confessions) ---
  async getAdminConfessions(params: {
    status?: ConfessionStatus;
    city?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<{
    items: AdminConfessionItem[];
    violators?: ConfessionAuthorSummary[];
    pagination: { page: number; limit: number; total: number; hasMore: boolean };
  }> {
    const query = new URLSearchParams();
    if (params.status) query.append('status', params.status);
    if (params.city) query.append('city', params.city);
    if (params.page) query.append('page', String(params.page));
    if (params.limit) query.append('limit', String(params.limit));
    return this.request(`/confessions/admin/all?${query.toString()}`);
  }

  async moderateConfessionAuthor(
    userId: string,
    payload: {
      action: 'confession_lock' | 'confession_unlock' | 'account_ban' | 'account_unban';
      durationHours?: number;
      reason?: string;
    },
  ): Promise<{
    success: boolean;
    userId: string;
    confessionStrikeCount: number;
    confessionLockedUntil: string | null;
    isPermanentlyBanned: boolean;
  }> {
    return this.request(`/confessions/admin/users/${userId}/moderate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updateAdminConfessionStatus(
    id: string,
    status: ConfessionStatus,
  ): Promise<AdminConfessionItem> {
    return this.request<AdminConfessionItem>(`/confessions/admin/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  // --- İşletme QR Kod & Referans Sistemi (Referrals) ---
  async getReferralsAdminOverview(): Promise<ReferralAdminOverview> {
    return this.request<ReferralAdminOverview>('/referrals/admin/overview');
  }

  async updateReferralThreshold(threshold: number): Promise<{ threshold: number }> {
    return this.request<{ threshold: number }>('/referrals/admin/threshold', {
      method: 'PUT',
      body: JSON.stringify({ threshold }),
    });
  }

  async updateReferralReward(
    id: string,
    patch: {
      status?: 'granted' | 'pending_payout' | 'paid';
      rewardType?: 'free_ad_credit' | 'cash_payout';
      note?: string;
    },
  ): Promise<ReferralRewardAdminItem> {
    return this.request<ReferralRewardAdminItem>(`/referrals/admin/rewards/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  }

  // --- Reklam Paketleri Yönetimi (Ad Packages) ---
  async getAdPackagesAdmin(): Promise<AdPackage[]> {
    return this.request<AdPackage[]>('/ads/packages/all');
  }

  async createAdPackage(data: Partial<AdPackage>): Promise<AdPackage> {
    return this.request<AdPackage>('/ads/packages', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateAdPackage(id: string, data: Partial<AdPackage>): Promise<AdPackage> {
    return this.request<AdPackage>(`/ads/packages/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteAdPackage(id: string): Promise<{ success: boolean }> {
    return this.request(`/ads/packages/${id}`, { method: 'DELETE' });
  }

  // --- Sistem Hata Takibi (Error Tracking) ---
  async getErrorLogs(params: {
    source?: SystemErrorSource;
    isResolved?: boolean;
    page?: number;
    limit?: number;
  } = {}): Promise<{
    items: SystemErrorLog[];
    stats: { unresolvedCount: number; backendCount: number; mobileCount: number; adminCount: number };
    pagination: { page: number; limit: number; total: number; hasMore: boolean };
  }> {
    const query = new URLSearchParams();
    if (params.source) query.append('source', params.source);
    if (params.isResolved !== undefined) query.append('isResolved', String(params.isResolved));
    if (params.page) query.append('page', String(params.page));
    if (params.limit) query.append('limit', String(params.limit));
    return this.request(`/admin/error-logs?${query.toString()}`);
  }

  async resolveErrorLog(id: string, isResolved = true): Promise<SystemErrorLog> {
    return this.request<SystemErrorLog>(`/admin/error-logs/${id}/resolve`, {
      method: 'PATCH',
      body: JSON.stringify({ isResolved }),
    });
  }

  // --- Kuaför & İşletme Randevu Yönetimi (Appointments) ---
  async getAdminAppointments(params: {
    status?: AppointmentStatus;
    search?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<{
    items: AppointmentItem[];
    stats: {
      total: number;
      pendingCount: number;
      confirmedCount: number;
      completedCount: number;
      cancelledCount: number;
    };
    pagination: { page: number; limit: number; total: number; hasMore: boolean };
  }> {
    const query = new URLSearchParams();
    if (params.status) query.append('status', params.status);
    if (params.search) query.append('search', params.search);
    if (params.page) query.append('page', String(params.page));
    if (params.limit) query.append('limit', String(params.limit));
    return this.request(`/appointments/admin/all?${query.toString()}`);
  }

  async updateAdminAppointmentStatus(
    id: string,
    status: AppointmentStatus,
    cancelReason?: string,
  ): Promise<AppointmentItem> {
    return this.request<AppointmentItem>(`/appointments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, cancelReason }),
    });
  }

  async getBusinessPriceList(businessId: string): Promise<Array<{
    id: string;
    name: string;
    description: string;
    durationMinutes: number;
    price: number;
    currency: string;
  }>> {
    return this.request(`/appointments/businesses/${businessId}/services`);
  }

  async getAdminAppointmentAnalytics(
    month?: string,
    businessId?: string,
  ): Promise<AppointmentAnalyticsResponse> {
    const query = new URLSearchParams();
    if (month) query.append('month', month);
    if (businessId) query.append('businessId', businessId);
    return this.request<AppointmentAnalyticsResponse>(
      `/appointments/analytics/admin?${query.toString()}`,
    );
  }

  // --- Uygulama Versiyonlama & Bilgilendirme ---
  async getAppVersions(): Promise<AppVersionItem[]> {
    return this.request<AppVersionItem[]>('/admin/app-versions');
  }

  async createAppVersion(data: Partial<AppVersionItem>): Promise<AppVersionItem> {
    return this.request<AppVersionItem>('/admin/app-versions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateAppVersion(id: string, data: Partial<AppVersionItem>): Promise<AppVersionItem> {
    return this.request<AppVersionItem>(`/admin/app-versions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteAppVersion(id: string): Promise<{ success: boolean }> {
    return this.request(`/admin/app-versions/${id}`, { method: 'DELETE' });
  }

  // --- OTA Güncellemeleri (Hot Updater Control Plane) ---
  async getOtaReleases(): Promise<OtaReleaseItem[]> {
    return this.request<OtaReleaseItem[]>('/admin/ota');
  }

  async uploadOtaRelease(formData: FormData): Promise<OtaReleaseItem> {
    const token = this.getToken();
    const targetUrl = `${this.baseUrl}/admin/ota/upload`;
    const res = await fetch('/api/proxy/admin/ota/upload', {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        'x-target-url': this.baseUrl,
      },
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `OTA yükleme hatası (${res.status}) - ${targetUrl}`);
    }
    return res.json();
  }

  async updateOtaRelease(
    id: string,
    data: Partial<Pick<OtaReleaseItem, 'isEnabled' | 'shouldForceUpdate' | 'rolloutPercentage' | 'releaseNotes'>>,
  ): Promise<OtaReleaseItem> {
    return this.request<OtaReleaseItem>(`/admin/ota/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async rollbackOtaRelease(id: string): Promise<{ disabledId: string; restoredId: string | null }> {
    return this.request(`/admin/ota/${id}/rollback`, { method: 'POST' });
  }

  async deleteOtaRelease(id: string): Promise<{ success: boolean }> {
    return this.request(`/admin/ota/${id}`, { method: 'DELETE' });
  }

  // Push Notifications (Admin)
  async getPushStats(): Promise<AdminPushStats> {
    return this.request<AdminPushStats>('/admin/notifications/stats');
  }

  async getPushHistory(
    page = 1,
    limit = 20,
  ): Promise<{ campaigns: PushCampaignItem[]; total: number; pagination: { page: number; limit: number; total: number; hasMore: boolean } }> {
    return this.request(`/admin/notifications/history?page=${page}&limit=${limit}`);
  }

  async previewPushCount(payload: {
    audience: PushAudienceType;
    targetCity?: string;
    targetEmail?: string;
  }): Promise<{ targetUsersCount: number; targetTokensCount: number }> {
    return this.request('/admin/notifications/preview-count', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async sendAdminPush(payload: {
    title: string;
    body: string;
    audience: PushAudienceType;
    targetCity?: string;
    targetEmail?: string;
    targetScreen?: PushTargetScreen;
  }): Promise<PushCampaignItem> {
    return this.request<PushCampaignItem>('/admin/notifications/send', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Businesses (Admin)
  async getBusinesses(params?: {
    page?: number;
    limit?: number;
    search?: string;
    verified?: 'true' | 'false';
    city?: string;
    category?: string;
  }): Promise<AdminBusinessesResponse> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.search) query.set('search', params.search);
    if (params?.verified) query.set('verified', params.verified);
    if (params?.city) query.set('city', params.city);
    if (params?.category) query.set('category', params.category);
    return this.request<AdminBusinessesResponse>(`/admin/businesses?${query.toString()}`);
  }

  async verifyBusiness(id: string, verified: boolean): Promise<{ id: string; businessVerified: boolean }> {
    return this.request(`/admin/businesses/${id}/verify`, {
      method: 'POST',
      body: JSON.stringify({ verified }),
    });
  }

  async sendMessageToUser(
    id: string,
    payload: { title?: string; message: string },
  ): Promise<{ sent: boolean; targetUserId: string }> {
    return this.request(`/admin/users/${id}/message`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async deleteUser(id: string, reason?: string): Promise<{ deleted: boolean; id: string }> {
    return this.request(`/admin/users/${id}`, {
      method: 'DELETE',
      body: JSON.stringify({ reason }),
    });
  }

  async getAdminMessagesHistory(
    page = 1,
    limit = 25,
  ): Promise<{ messages: AdminMessageHistoryItem[]; total: number }> {
    return this.request(`/admin/messages/history?page=${page}&limit=${limit}`);
  }
}

export const api = new ApiClient();
export default api;
