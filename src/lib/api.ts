// src/lib/api.ts
const BASE = 'https://swifttrustapi.com/api/admin';

function getToken() { return localStorage.getItem('admin_token'); }

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json.data ?? json;
}

/** Strip commas and parse to number safely */
export const parseAmount = (v: any): number => {
  if (v === null || v === undefined) return 0;
  const n = Number(String(v).replace(/,/g, ''));
  return isNaN(n) ? 0 : n;
};

/** Format naira amount */
export const fmtNaira = (v: any) => `₦${parseAmount(v).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`;

export const api = {
  // ── Auth ──────────────────────────────────────────────────────────────────
  login: (email: string, password: string) =>
    request<any>('/login', { method: 'POST', body: JSON.stringify({ email, password }) }),

  // ── Dashboard ─────────────────────────────────────────────────────────────
  getStats:    ()            => request<any>('/stats'),
  getActivity: (limit = 10) => request<any>(`/activity?limit=${limit}`),

  // ── Customers ─────────────────────────────────────────────────────────────
  getCustomers: (params?: { search?: string; limit?: number; offset?: number }) => {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.limit)  q.set('limit',  String(params.limit));
    if (params?.offset) q.set('offset', String(params.offset));
    return request<any>(`/customers?${q}`);
  },
  getCustomerTxns:          (id: string)                             => request<any>(`/customers/${id}/transactions`),
  getCustomerBankOneTxns:   (id: string, from?: string, to?: string) => {
    const q = new URLSearchParams();
    if (from) q.set('fromDate', from);
    if (to)   q.set('toDate', to);
    return request<any>(`/customers/${id}/bankone-txns?${q}`);
  },
  getCustomerBankOneAccount: (id: string) => request<any>(`/customers/${id}/bankone-account`),
  getCustomerDevices:        (id: string) => request<any>(`/customers/${id}/devices`),

  updateCustomer:  (data: any)                                    => request<any>('/customers', { method: 'PUT', body: JSON.stringify(data) }),
  upgradeCustomer: (customerId: string, accessLevel: string)      => request<any>('/customers/upgrade',    { method: 'POST', body: JSON.stringify({ customerId, accessLevel }) }),
  togglePnd:       (customerId: string, pnd: boolean)             => request<any>('/customers/toggle-pnd', { method: 'POST', body: JSON.stringify({ customerId, pnd }) }),
  freezeAccount:   (customerId: string, reason?: string)          => request<any>('/customers/freeze',     { method: 'POST', body: JSON.stringify({ customerId, reason }) }),
  unfreezeAccount: (customerId: string, reason?: string)          => request<any>('/customers/unfreeze',   { method: 'POST', body: JSON.stringify({ customerId, reason }) }),
  suspendCustomer: (customerId: string, suspend: boolean)         => request<any>('/customers/suspend',    { method: 'POST', body: JSON.stringify({ customerId, suspend }) }),
  unlockPin:       (customerId: string)                           => request<any>('/customers/unlock-pin', { method: 'POST', body: JSON.stringify({ customerId }) }),
  revokeDevice:    (customerId: string, deviceFingerprint: string) => request<any>('/customers/revoke-device', { method: 'POST', body: JSON.stringify({ customerId, deviceFingerprint }) }),

  // ── Transactions ──────────────────────────────────────────────────────────
  getTransactions: (params?: { status?: string; type?: string; limit?: number; offset?: number }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.type)   q.set('type',   params.type);
    q.set('limit',  String(params?.limit  ?? 50));
    q.set('offset', String(params?.offset ?? 0));
    return request<any>(`/transactions?${q}`);
  },

  // ── Cards ──────────────────────────────────────────────────────────────────
  getCardStats:     ()                                                    => request<any>('/cards/stats'),
  getCards:         (params?: { limit?: number; offset?: number }) => {
    const q = new URLSearchParams();
    if (params?.limit)  q.set('limit',  String(params.limit));
    if (params?.offset) q.set('offset', String(params.offset));
    return request<any>(`/cards?${q}`);
  },
  updateCardStatus: (cardId: string, isBlocked: boolean) => request<any>('/cards/status', { method: 'PUT', body: JSON.stringify({ cardId, isBlocked }) }),

  // ── KYC ───────────────────────────────────────────────────────────────────
  getKyc:     (status?: string) => request<any>(`/kyc${status ? `?status=${status}` : ''}`),
  approveKyc: (id: string)      => request<any>(`/kyc/${id}/approve`, { method: 'POST' }),
  rejectKyc:  (id: string, reason?: string) => request<any>(`/kyc/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) }),

  // ── Fraud ──────────────────────────────────────────────────────────────────
  getFraudStats:  () => request<any>('/fraud/stats'),
  getFraudAlerts: () => request<any>('/fraud/alerts'),

  // ── Config ─────────────────────────────────────────────────────────────────
  getSystemStats: ()                                                       => request<any>('/config/stats'),
  getTiers:       ()                                                       => request<any>('/config/tiers'),
  updateTier:     (tierId: string, dailyLimit: number, singleLimit: number) => request<any>('/config/tiers', { method: 'PUT', body: JSON.stringify({ tierId, dailyLimit, singleLimit }) }),

  // ── Support ────────────────────────────────────────────────────────────────
  getSupportStats:   () => request<any>('/support/stats'),
  getSupportTickets: () => request<any>('/support/tickets'),

  // ── Staff / Access ─────────────────────────────────────────────────────────
  getStaff:      () => request<any>('/staff'),
  registerStaff: (data: { email: string; password: string; name: string; role: string }) =>
    request<any>('/register-staff', { method: 'POST', body: JSON.stringify(data) }),
  updateStaff:   (data: any) => request<any>('/staff', { method: 'PUT', body: JSON.stringify(data) }),

  // ── Loans ──────────────────────────────────────────────────────────────────
  getLoans:    (status?: string) => request<any>(`/loans${status ? `?status=${status}` : ''}`),
  getLoanMetrics: (field: string) => request<any>(`/loans/metrics?field=${field}`),
  approveLoan: (id: string)      => request<any>(`/loans/${id}/approve`, { method: 'POST' }),
  rejectLoan:  (id: string, adminNote?: string) => request<any>(`/loans/${id}/reject`, { method: 'POST', body: JSON.stringify({ adminNote }) }),
};
