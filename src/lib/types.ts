export type UserRole = 'user' | 'moderator' | 'admin' | 'super_admin';

export interface User {
  id: string;
  email?: string | null;
  fullName: string;
  avatar: string | null;
  bio: string;
  role: UserRole;
  isVerified: boolean;
  isBusiness?: boolean;
  businessName?: string | null;
  businessCategory?: string | null;
  businessPhone?: string | null;
  businessCity?: string | null;
  businessAddress?: string | null;
  businessVerified?: boolean;
  warningCount: number;
  isPermanentlyBanned: boolean;
  bannedUntil: string | null;
  failedLoginAttempts?: number;
  lockedUntil?: string | null;
  isLocked?: boolean;
  lastLoginAt?: string | null;
  followers?: string[];
  following?: string[];
  blockedUsers?: string[];
  savedPosts?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalUsers: number;
  newUsersToday: number;
  newUsersThisWeek: number;
  bannedUsers: number;
  warnedUsers: number;
}

export type ReportStatus = 'pending' | 'in_progress' | 'resolved' | 'rejected';
export type ReportType = 'user' | 'post' | 'comment' | 'message' | 'place' | 'campaign' | 'confession';
export type ReportPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Report {
  id: string;
  reporterId: string;
  reportedId: string;
  type: ReportType;
  reason: string;
  description?: string;
  status: ReportStatus;
  priority: ReportPriority;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  resolutionNote?: string | null;
  createdAt: string;
  updatedAt: string;
  reporter?: {
    id: string;
    fullName: string;
    avatar?: string;
  };
  reportedUser?: {
    id: string;
    fullName: string;
    avatar?: string;
  };
}

export interface ReportStats {
  pending: number;
  in_progress: number;
  resolved: number;
  rejected: number;
  total: number;
}

export type AdStatus = 'draft' | 'active' | 'paused' | 'expired' | 'completed' | 'pending_review';
export type AdScope = 'national' | 'regional';

export interface Ad {
  id: string;
  title: string;
  description?: string;
  mediaUrl: string;
  mediaType?: 'image' | 'video';
  type?: 'image' | 'video';
  targetUrl?: string;
  linkUrl?: string;
  status: AdStatus;
  scope?: AdScope;
  city?: string | null;
  isFreeTier?: boolean;
  maxImpressions?: number;
  impressions?: number;
  clicks?: number;
  views?: number;
  impressionCount?: number;
  clickCount?: number;
  viewCount?: number;
  budget?: number;
  startDate?: string;
  endDate?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdPackage {
  id: string;
  code: string;
  name: string;
  description: string;
  scope: AdScope;
  durationDays: number;
  maxImpressions: number;
  price: number;
  currency: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type NewsCategory = 'news' | 'announcement' | 'emergency';
export type NewsScope = 'regional' | 'national';

export interface RegionalNews {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: NewsCategory;
  scope: NewsScope;
  city: string | null;
  imageUrl: string | null;
  sourceUrl?: string | null;
  sourceName?: string | null;
  isAutoFetched?: boolean;
  publishedAt?: string | null;
  isPinned: boolean;
  isActive: boolean;
  publishedBy: string;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NewsSourceItem {
  id: string;
  name: string;
  feedUrl: string;
  scope: NewsScope;
  city: string | null;
  category: NewsCategory;
  isActive: boolean;
  lastFetchedAt: string | null;
  lastError: string | null;
  fetchedCount?: number;
  createdAt: string;
}

export type ConfessionStatus = 'active' | 'hidden_by_reports' | 'removed';

export interface ConfessionAuthorSummary {
  id: string;
  fullName: string;
  isPermanentlyBanned: boolean;
  bannedUntil: string | null;
  confessionStrikeCount: number;
  confessionLockedUntil: string | null;
}

export interface AdminConfessionItem {
  id: string;
  text: string;
  city: string;
  status: ConfessionStatus;
  author?: ConfessionAuthorSummary | null;
  likeCount: number;
  commentCount: number;
  reportCount: number;
  createdAt: string;
}

export interface ReferralBusinessRow {
  id: string;
  businessUserId: string;
  code: string;
  businessName: string;
  city: string;
  isActive: boolean;
  scanCount: number;
  registeredUserCount: number;
  verifiedUserCount: number;
  flaggedFraudCount: number;
  rewardedMilestones: number;
  shareUrl: string;
  posterUrl: string;
  progressPercent: number;
  nextMilestone: number;
  createdAt: string;
}

export interface ReferralRewardAdminItem {
  id: string;
  businessUserId: string;
  referralCodeId: string;
  milestoneReached: number;
  rewardType: 'free_ad_credit' | 'cash_payout';
  status: 'granted' | 'pending_payout' | 'paid';
  adPurchaseId?: string | null;
  note?: string | null;
  createdAt: string;
}

export interface ReferralAdminOverview {
  rewardThreshold: number;
  publicBaseUrl: string;
  summary: {
    totalBusinesses: number;
    totalScans: number;
    totalRegistered: number;
    totalVerified: number;
    totalFlagged: number;
    totalRewards: number;
  };
  businesses: ReferralBusinessRow[];
  rewards: ReferralRewardAdminItem[];
}

export interface FreeAdPolicy {
  durationDays: number;
  maxImpressions: number;
  limitPerBusiness: number;
}

export interface AdStats {
  totalAds: number;
  activeAds: number;
  totalImpressions: number;
  totalClicks: number;
  totalViews: number;
  ctr: number;
  totalCTR?: number;
}

export type ActivityType =
  | 'user_banned'
  | 'user_unbanned'
  | 'user_warned'
  | 'user_unlocked'
  | 'role_changed'
  | 'post_deleted'
  | 'post_hidden'
  | 'report_resolved'
  | 'report_rejected'
  | 'ad_created'
  | 'ad_updated'
  | 'ad_deleted'
  | 'BAN_USER'
  | 'UNBAN_USER'
  | 'WARN_USER'
  | 'CHANGE_ROLE'
  | 'DELETE_POST'
  | 'UPDATE_REPORT'
  | 'CREATE_AD'
  | 'UPDATE_AD'
  | 'DELETE_AD';

export interface ActivityLog {
  id: string;
  adminId: string;
  activityType: ActivityType | string;
  targetId?: string;
  targetUserId?: string | null;
  targetPostId?: string | null;
  targetType?: string;
  reason?: string;
  description?: string;
  metadata?: Record<string, any>;
  ipAddress?: string;
  createdAt: string;
  admin?: {
    id: string;
    fullName: string;
    avatar?: string;
  };
  targetUser?: {
    id: string;
    fullName: string;
    avatar?: string;
  } | null;
}

export type SecurityEventType =
  | 'login_success'
  | 'login_failed'
  | 'account_locked'
  | 'account_unlocked'
  | 'ip_rate_limited'
  | 'banned_login_attempt'
  | 'password_changed'
  | 'password_change_failed'
  | 'logout'
  | 'token_refresh_failed';

export interface SecurityAuditLogItem {
  id: string;
  eventType: SecurityEventType;
  userId: string | null;
  email: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  reason: string | null;
  attemptCount: number | null;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface SecurityLogsResponse {
  logs: SecurityAuditLogItem[];
  total: number;
  summary: {
    failedLast24h: number;
    lockoutsLast24h: number;
    activeLockedAccounts: number;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
}

export interface AdminMessageHistoryItem {
  id: string;
  title: string;
  message: string;
  targetUser: {
    id: string;
    fullName: string;
    isBusiness: boolean;
    businessName: string | null;
  } | null;
  senderAdmin: {
    id: string;
    fullName: string;
  } | null;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  data?: T[];
  users?: T[];
  reports?: T[];
  ads?: T[];
  logs?: T[];
  total: number;
  page: number;
  limit: number;
  totalPages?: number;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    hasMore?: boolean;
  };
}

export interface SystemHealth {
  status: string;
  timestamp: string;
  database: {
    status: 'connected' | 'disconnected';
    latencyMs?: number;
  };
  memoryUsage?: {
    heapUsedMB: number;
    heapTotalMB: number;
    rssMB: number;
  };
  uptimeSeconds?: number;
  version?: string;
}

export interface Campaign {
  id: string;
  title: string;
  description: string;
  imageUrl?: string | null;
  city: string;
  businessName: string;
  discountRate: string;
  maxClaims?: number | null;
  currentClaims?: number;
  startDate?: string | null;
  endDate?: string | null;
  hasCode?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  distance?: number | null;
  userId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Place {
  id: string;
  name: string;
  title?: string;
  description: string;
  imageUrl?: string | null;
  images?: string[];
  city: string;
  businessName?: string;
  category: string;
  address?: string;
  phone?: string;
  workingHours?: string;
  entryFee?: string;
  priceLevel?: 'free' | 'budget' | 'moderate' | 'expensive';
  isHiddenGem?: boolean;
  averageRating?: number;
  ratingCount?: number;
  latitude?: number | null;
  longitude?: number | null;
  distance?: number | null;
  userId?: string;
  commentCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Feedback {
  id: string;
  userId?: string | null;
  userName: string;
  userEmail: string;
  rating: number;
  type: 'rating' | 'suggestion' | 'bug' | 'other';
  title?: string;
  message: string;
  deviceInfo?: string;
  status: 'pending' | 'reviewed' | 'resolved' | 'archived';
  adminNote?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FeedbackStats {
  totalCount: number;
  avgRating: number;
  suggestionCount: number;
  bugCount: number;
  ratingCount: number;
  pendingCount: number;
}

export interface AppSetting {
  key: string;
  value: string;
  description: string;
  type: 'string' | 'number' | 'boolean' | 'json';
  isSecret: boolean;
  isPublic: boolean;
  updatedAt: string;
}

export interface StorageQuotaStatus {
  provider: 'local' | 'r2';
  usedBytes: number;
  mediaBytes?: number;
  backupBytes?: number;
  quotaBytes: number;
  remainingBytes: number;
  usagePercent: number;
  fileCount: number;
  usedFormatted: string;
  mediaFormatted?: string;
  backupFormatted?: string;
  quotaFormatted: string;
  remainingFormatted: string;
  isWarning: boolean;
  isFull: boolean;
  syncedWithCloudflare?: boolean;
  lastSyncedAt?: string | null;
}

export type SystemErrorSource = 'backend' | 'mobile' | 'admin';

export interface SystemErrorLog {
  id: string;
  source: SystemErrorSource;
  severity: 'warning' | 'error' | 'fatal';
  message: string;
  stack: string | null;
  path: string | null;
  method: string | null;
  statusCode: number | null;
  userId: string | null;
  deviceInfo: string | null;
  isResolved: boolean;
  resolvedBy: string | null;
  createdAt: string;
}

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';

export interface AppointmentItem {
  id: string;
  businessUserId: string;
  customerId: string;
  serviceId: string;
  serviceName: string;
  durationMinutes: number;
  price: number;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  requestedTreatment?: string;
  customerNote: string;
  businessNote: string;
  createdAt: string;
  business?: {
    id: string;
    businessName: string;
    businessCity?: string | null;
    businessPhone?: string | null;
  } | null;
  customer?: {
    id: string;
    fullName: string;
  } | null;
}

export interface AppVersionItem {
  id: string;
  version: string;
  platform: 'all' | 'android' | 'ios';
  title: string;
  releaseNotes: string;
  forceUpdate: boolean;
  minSupportedVersion: string | null;
  androidStoreUrl: string;
  iosStoreUrl: string;
  isActive: boolean;
  createdAt: string;
}

export interface OtaReleaseItem {
  id: string;
  platform: 'android' | 'ios';
  channel: 'production' | 'staging';
  targetAppVersion: string;
  bundleUrl: string;
  fileHash: string;
  rsaSignature: string;
  fileSizeBytes: string;
  releaseNotes: string;
  shouldForceUpdate: boolean;
  rolloutPercentage: number;
  isEnabled: boolean;
  isRollback: boolean;
  downloadCount: number;
  createdAt: string;
}

export interface AppointmentCustomerStat {
  customerId: string;
  fullName: string;
  avatar: string | null;
  totalBookings: number;
  completedVisits: number;
  cancelledCount: number;
  noShowCount: number;
  totalSpent: number;
  lastVisitDate: string;
}

export interface AppointmentAnalyticsResponse {
  monthlySummary: {
    month: string;
    totalAppointments: number;
    uniqueCustomers: number;
    completedCount: number;
    cancelledCount: number;
    noShowCount: number;
    totalRevenue: number;
    repeatCustomerCount: number;
  };
  customers: AppointmentCustomerStat[];
}

export type PushAudienceType = 'all' | 'city' | 'business' | 'individual' | 'single_user';
export type PushTargetScreen = 'home' | 'discounts' | 'news' | 'appointments';

export interface AdminPushStats {
  activeDevicesCount: number;
  androidDevicesCount: number;
  iosDevicesCount: number;
  totalCampaigns: number;
  lastSentAt: string | null;
  availableCities: string[];
}

export interface PushCampaignItem {
  id: string;
  title: string;
  body: string;
  audience: PushAudienceType;
  targetCity: string | null;
  targetUserId: string | null;
  targetEmail: string | null;
  targetScreen: PushTargetScreen;
  totalTargetTokens: number;
  sentCount: number;
  failedCount: number;
  sentByAdminId: string;
  sentByAdminName: string;
  createdAt: string;
}

export interface AdminBusinessItem {
  id: string;
  fullName: string;
  email: string;
  avatar: string | null;
  businessName: string;
  businessCategory: string;
  businessPhone: string;
  businessCity: string;
  businessAddress: string;
  businessVerified: boolean;
  isPermanentlyBanned: boolean;
  bannedUntil: string | null;
  referralCode: string | null;
  verifiedReferrals: number;
  activeAdsCount: number;
  campaignsCount: number;
  appointmentsCount: number;
  createdAt: string;
}

export interface AdminBusinessesResponse {
  businesses: AdminBusinessItem[];
  summary: {
    totalBusinesses: number;
    verifiedBusinesses: number;
    pendingBusinesses: number;
    cities: string[];
    categories: string[];
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
}

export interface AdminMessageHistoryItem {
  id: string;
  title: string;
  message: string;
  targetUser: {
    id: string;
    fullName: string;
    isBusiness: boolean;
    businessName: string | null;
  } | null;
  senderAdmin: {
    id: string;
    fullName: string;
  } | null;
  createdAt: string;
}

