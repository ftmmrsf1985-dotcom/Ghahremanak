import type {
  AdminPermission,
  AuditLog,
  BootstrapData,
  Category,
  ContactMessage,
  FaqItem,
  OrderRecord,
  OrderStatus,
  OrderStatusHistoryItem,
  Product,
  PublicOrderTrackingResult,
  PublicUser,
  ShowcaseItem,
  SiteSettings,
  VideoItem,
  WorldPost,
} from '../shared/types.ts';

// Admin session token is held strictly in JS memory (never localStorage/sessionStorage)
let adminToken: string | null = null;

export function setAdminToken(token: string | null) {
  adminToken = token;
}

export function getAdminToken(): string | null {
  return adminToken;
}

async function request<T>(url: string, options: RequestInit = {}, auth = false): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (auth && adminToken) {
    headers.set('Authorization', `Bearer ${adminToken}`);
  }
  const res = await fetch(url, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) {
    const msg =
      typeof data === 'object' && data && 'error' in data
        ? String((data as { error: string }).error)
        : 'خطایی در ارتباط با سرور رخ داد.';
    throw new Error(msg);
  }
  return data as T;
}

export const api = {
  bootstrap: () => request<BootstrapData>('/api/bootstrap'),
  submitOrder: (formData: FormData) =>
    request<{ trackingCode: string; productTitle: string; status: OrderStatus; message: string }>(
      '/api/orders',
      { method: 'POST', body: formData }
    ),
  trackOrder: (trackingCode: string, phone: string) =>
    request<PublicOrderTrackingResult>('/api/orders/track', {
      method: 'POST',
      body: JSON.stringify({ trackingCode, phone }),
    }),
  sendMessage: (payload: {
    name: string;
    phone: string;
    subject: string;
    body: string;
    kind?: 'contact' | 'deletion_request';
    trackingCode?: string;
    website?: string;
  }) => request<{ message: string }>('/api/messages', { method: 'POST', body: JSON.stringify(payload) }),

  authStatus: () => request<{ needsSetup: boolean; hasEnvPasscode: boolean }>('/api/auth/status'),
  authSetup: (payload: { username: string; displayName: string; password: string }) =>
    request<{ token: string; user: PublicUser }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  authLogin: (username: string, password: string) =>
    request<{ token: string; user: PublicUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  authMe: () => request<{ user: PublicUser }>('/api/auth/me', {}, true),
  authLogout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }, true),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ message: string }>(
      '/api/auth/change-password',
      { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) },
      true
    ),

  dashboard: () =>
    request<{
      newOrders: number;
      reviewOrders: number;
      productionOrders: number;
      completedOrders: number;
      totalOrders: number;
      showcaseCount: number;
      publishedProductsCount: number;
      unreadMessages: number;
      totalMessages: number;
      recentOrders: OrderRecord[];
      recentLogs: AuditLog[];
    }>('/api/admin/dashboard', {}, true),

  getOrders: (q = '', status = 'all') =>
    request<OrderRecord[]>(
      `/api/admin/orders?q=${encodeURIComponent(q)}&status=${encodeURIComponent(status)}`,
      {},
      true
    ),
  getOrderDetail: (id: string) =>
    request<{ order: OrderRecord; history: OrderStatusHistoryItem[] }>(
      `/api/admin/orders/${encodeURIComponent(id)}`,
      {},
      true
    ),
  updateOrder: (
    id: string,
    payload: {
      status?: OrderStatus;
      proposedPrice?: string;
      priceDescription?: string;
      priceVisibleToCustomer?: boolean;
      internalNotes?: string;
      coordinationResult?: string;
      importantDates?: string;
      statusNote?: string;
      publicVisibleNote?: boolean;
    }
  ) =>
    request<OrderRecord>(
      `/api/admin/orders/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      true
    ),
  deleteOrder: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/orders/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),
  getPrivateFileToken: (orderId: string, fileId: string) =>
    request<{ url: string; expiresInSeconds: number }>(
      `/api/admin/orders/${encodeURIComponent(orderId)}/files/${encodeURIComponent(fileId)}/token`,
      {},
      true
    ),
  downloadOrdersCsv: async () => {
    const res = await fetch('/api/admin/orders-export/csv', {
      headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
    });
    if (!res.ok) throw new Error('خطا در دریافت فایل CSV');
    return res.blob();
  },
  downloadBackupJson: async () => {
    const res = await fetch('/api/admin/backup/json', {
      headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
    });
    if (!res.ok) throw new Error('خطا در دریافت فایل پشتیبان');
    return res.blob();
  },

  uploadPublicMedia: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return request<{ url: string; kind: string; sizeBytes: number }>(
      '/api/admin/upload-public',
      { method: 'POST', body: fd },
      true
    );
  },

  adminProducts: () => request<Product[]>('/api/admin/products', {}, true),
  saveProduct: (id: string | null, payload: Partial<Product>) =>
    request<Product>(
      id ? `/api/admin/products/${encodeURIComponent(id)}` : '/api/admin/products',
      { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) },
      true
    ),
  deleteProduct: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  adminCategories: () => request<Category[]>('/api/admin/categories', {}, true),
  saveCategory: (id: string | null, payload: Partial<Category>) =>
    request<Category>(
      id ? `/api/admin/categories/${encodeURIComponent(id)}` : '/api/admin/categories',
      { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) },
      true
    ),
  deleteCategory: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  adminShowcase: () => request<ShowcaseItem[]>('/api/admin/showcase', {}, true),
  saveShowcase: (id: string | null, payload: Partial<ShowcaseItem>) =>
    request<ShowcaseItem>(
      id ? `/api/admin/showcase/${encodeURIComponent(id)}` : '/api/admin/showcase',
      { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) },
      true
    ),
  deleteShowcase: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/showcase/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  adminVideos: () => request<VideoItem[]>('/api/admin/videos', {}, true),
  createVideo: (payload: Partial<VideoItem>) =>
    request<VideoItem>('/api/admin/videos', { method: 'POST', body: JSON.stringify(payload) }, true),
  deleteVideo: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/videos/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  adminWorld: () => request<WorldPost[]>('/api/admin/world', {}, true),
  saveWorld: (id: string | null, payload: Partial<WorldPost>) =>
    request<WorldPost>(
      id ? `/api/admin/world/${encodeURIComponent(id)}` : '/api/admin/world',
      { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) },
      true
    ),
  deleteWorld: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/world/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  adminFaqs: () => request<FaqItem[]>('/api/admin/faqs', {}, true),
  saveFaq: (id: string | null, payload: Partial<FaqItem>) =>
    request<FaqItem>(
      id ? `/api/admin/faqs/${encodeURIComponent(id)}` : '/api/admin/faqs',
      { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) },
      true
    ),
  deleteFaq: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/faqs/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  adminMessages: () => request<ContactMessage[]>('/api/admin/messages', {}, true),
  markMessageRead: (id: string, read: boolean) =>
    request<{ ok: boolean }>(
      `/api/admin/messages/${encodeURIComponent(id)}/read`,
      { method: 'PATCH', body: JSON.stringify({ read }) },
      true
    ),
  deleteMessage: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/messages/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  adminSettings: () => request<SiteSettings>('/api/admin/settings', {}, true),
  saveSettings: (payload: Partial<SiteSettings>) =>
    request<SiteSettings>('/api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) }, true),

  adminUsers: () => request<PublicUser[]>('/api/admin/users', {}, true),
  createUser: (payload: {
    username: string;
    displayName: string;
    password: string;
    role: 'admin' | 'operator';
    permissions: AdminPermission[];
  }) => request<PublicUser>('/api/admin/users', { method: 'POST', body: JSON.stringify(payload) }, true),
  updateUser: (
    id: string,
    payload: { active?: boolean; permissions?: AdminPermission[]; role?: 'admin' | 'operator'; password?: string }
  ) =>
    request<PublicUser>(
      `/api/admin/users/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      true
    ),
  adminAuditLogs: () => request<AuditLog[]>('/api/admin/audit-logs', {}, true),
};
