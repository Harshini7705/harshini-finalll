// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

// Token management
const TOKEN_KEY = 'civic_connect_token';

export const getToken = (): string | null => {
    return localStorage.getItem(TOKEN_KEY);
};

export const setToken = (token: string): void => {
    localStorage.setItem(TOKEN_KEY, token);
};

export const removeToken = (): void => {
    localStorage.removeItem(TOKEN_KEY);
};

// API Error class
export class ApiError extends Error {
    constructor(
        public statusCode: number,
        message: string,
        public errors?: string[]
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

// Retry fetch on transient network errors (ERR_NETWORK_CHANGED, ERR_FAILED, etc.)
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;

async function fetchWithRetry(url: string, options: RequestInit): Promise<Response> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            const res = await fetch(url, options);
            return res;
        } catch (err) {
            lastError = err;
            const msg = err instanceof Error ? err.message : String(err);
            const isNetworkError = msg.includes('Failed to fetch') || msg.includes('NetworkError') || msg.includes('ERR_');
            if (attempt < MAX_RETRIES && isNetworkError) {
                await new Promise((r) => setTimeout(r, RETRY_DELAY_MS * (attempt + 1)));
            } else {
                throw err;
            }
        }
    }
    throw lastError;
}

// Generic API request function
async function apiRequest<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    const token = getToken();

    const headers: HeadersInit = {
        ...options.headers,
    };

    // Add authorization header if token exists
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    // Add content-type for JSON requests (unless it's FormData)
    if (!(options.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
    }

    const response = await fetchWithRetry(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
    });

    const text = await response.text();
    let data: { message?: string; data?: unknown; errors?: string[] };
    try {
        data = text ? JSON.parse(text) : {};
    } catch {
        data = { message: response.status === 429 ? 'Too many requests. Please slow down and try again.' : 'An error occurred' };
    }

    if (!response.ok) {
        throw new ApiError(
            response.status,
            data.message || (response.status === 429 ? 'Too many requests. Please try again later.' : 'An error occurred'),
            data.errors
        );
    }

    return data.data as T;
}

// Auth API
export const authApi = {
    register: async (data: {
        email: string;
        password: string;
        name: string;
        role?: string;
        phone?: string;
        location?: string;
    }) => {
        const response = await apiRequest<{ token: string; user: any }>('/auth/register', {
            method: 'POST',
            body: JSON.stringify(data),
        });
        setToken(response.token);
        return response;
    },

    login: async (data: { email: string; password: string }) => {
        const response = await apiRequest<{ token: string; user: any }>('/auth/login', {
            method: 'POST',
            body: JSON.stringify(data),
        });
        setToken(response.token);
        return response;
    },

    getCurrentUser: async () => {
        return apiRequest<any>('/auth/me');
    },

    logout: () => {
        removeToken();
    },

    forgotPassword: async (email: string) => {
        await apiRequest<null>('/auth/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email: email.trim().toLowerCase() }),
        });
    },

    resetPassword: async (email: string, otp: string, newPassword: string) => {
        await apiRequest<null>('/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify({
                email: email.trim().toLowerCase(),
                otp: otp.trim(),
                newPassword,
            }),
        });
    },

    /** Admin only: impersonate an authority user (login as them without credentials) */
    impersonate: async (userId: string) => {
        const response = await apiRequest<{ token: string; user: any }>('/auth/impersonate', {
            method: 'POST',
            body: JSON.stringify({ userId }),
        });
        setToken(response.token);
        return response;
    },
};

// Issues API
export const issuesApi = {
    getAll: async (filters?: {
        category?: string;
        status?: string;
        priority?: string;
        budget?: string;
        approvalStatus?: string;
        search?: string;
        page?: number;
        limit?: number;
        routeType?: string;
        department?: string;
    }) => {
        const params = new URLSearchParams();
        if (filters?.category && filters.category !== 'All') params.append('category', filters.category);
        if (filters?.status && filters.status !== 'All') {
            const statusMap: Record<string, string> = {
                'Reported': 'pending',
                'Verified': 'verified',
                'Pending Approval': 'pending_approval',
                'In Progress': 'in-progress',
                'Resolved': 'resolved',
                'Rejected': 'rejected',
                'Escalated': 'escalated',
            };
            params.append('status', statusMap[filters.status] || filters.status.toLowerCase());
        }
        if (filters?.priority && filters.priority !== 'All') params.append('priority', filters.priority.toLowerCase());
        if (filters?.budget && filters.budget !== 'All') params.append('budget', filters.budget.toLowerCase());
        if (filters?.approvalStatus && filters.approvalStatus !== 'All') params.append('approvalStatus', filters.approvalStatus);
        if (filters?.search) params.append('search', filters.search);
        if (filters?.page != null) params.append('page', String(filters.page));
        if (filters?.limit != null) params.append('limit', String(filters.limit));
        if (filters?.routeType) params.append('routeType', filters.routeType);
        if (filters?.department) params.append('department', filters.department);

        const queryString = params.toString();
        const res = await apiRequest<any>(`/issues${queryString ? `?${queryString}` : ''}`);
        // Paginated response: { issues, total, page, limit }; otherwise array
        return res;
    },

    getRecent: async () => {
        const token = getToken();
        const headers: HeadersInit = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;
        const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'}/issues/recent`, { headers });
        const json = await res.json();
        if (!res.ok) throw new ApiError(res.status, (json as any).message || 'Failed to fetch');
        return (json as any).data || [];
    },

    getById: async (id: string) => {
        return apiRequest<any>(`/issues/${id}`);
    },

    getByFriendlyId: async (friendlyId: string) => {
        return apiRequest<any>(`/issues?friendlyId=${friendlyId}`);
    },

    getStatusHistory: async (id: string) => {
        return apiRequest<{ issueId: string; history: Array<{ status: string; changedAt: string; changedBy?: { name: string }; note?: string }> }>(`/issues/${id}/status-history`);
    },

    resubmit: async (id: string) => {
        return apiRequest<any>(`/issues/${id}/resubmit`, {
            method: 'PUT',
        });
    },

    checkEscalation: async () => {
        return apiRequest<{ escalated: number }>('/issues/check-escalation', {
            method: 'POST',
        });
    },

    autoAssignUnassignedIssues: async () => {
        return apiRequest<{ assigned: number }>('/issues/auto-assign-unassigned', {
            method: 'POST',
        });
    },


    create: async (formData: FormData) => {
        const token = getToken();
        const headers: HeadersInit = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;
        const response = await fetch(`${API_BASE_URL}/issues`, {
            method: 'POST',
            headers,
            body: formData,
        });

        const text = await response.text();
        let data: { message?: string; data?: unknown; errors?: string[] };
        try {
            data = text ? JSON.parse(text) : {};
        } catch {
            data = { message: response.status === 429 ? 'Too many requests. Please try again later.' : 'An error occurred' };
        }
        if (!response.ok) {
            throw new ApiError(response.status, (data as any).message || 'An error occurred', (data as any).errors);
        }
        return (data as any).data;
    },

    update: async (id: string, data: any) => {
        return apiRequest<any>(`/issues/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    },

    updateStatus: async (id: string, status: string, extras?: { estimatedResolutionDays?: number; actionTakenNotes?: string }) => {
        return apiRequest<any>(`/issues/${id}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status, ...extras }),
        });
    },

    assignIssue: async (id: string, data: { department?: string; assignedTo?: string }) => {
        return apiRequest<any>(`/issues/${id}/assign`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    },

    setPriority: async (id: string, priority: string) => {
        return apiRequest<any>(`/issues/${id}/priority`, {
            method: 'PUT',
            body: JSON.stringify({ priority }),
        });
    },

    setBudget: async (id: string, budget: string) => {
        return apiRequest<any>(`/issues/${id}/budget`, {
            method: 'PUT',
            body: JSON.stringify({ budget }),
        });
    },

    estimateBudget: async (id: string, data: { estimatedBudgetAmount: number; budget?: string }) => {
        return apiRequest<any>(`/issues/${id}/estimate-budget`, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },

    setResolutionTimeline: async (id: string, data: { resolutionTimelineMessage?: string; estimatedResolutionDays?: number; expectedResolutionDate?: string }) => {
        return apiRequest<any>(`/issues/${id}/resolution-timeline`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    },

    sendCitizenUpdate: async (id: string, data: { message?: string; expectedResolutionDate?: string }) => {
        return apiRequest<any>(`/issues/${id}/citizen-update`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    },

    requestApproval: async (id: string) => {
        return apiRequest<any>(`/issues/${id}/request-approval`, {
            method: 'POST',
        });
    },

    approve: async (id: string, data?: { conditions?: string; timelineMonths?: number; budgetAvailableAfter?: string }) => {
        return apiRequest<any>(`/issues/${id}/approve`, {
            method: 'PUT',
            body: JSON.stringify(data || {}),
        });
    },

    reject: async (id: string, reason?: string) => {
        return apiRequest<any>(`/issues/${id}/reject`, {
            method: 'PUT',
            body: JSON.stringify({ reason }),
        });
    },

    markHighPriority: async (id: string) => {
        return apiRequest<any>(`/issues/${id}/high-priority`, { method: 'PUT' });
    },

    sendRedAlert: async (id: string) => {
        return apiRequest<any>(`/issues/${id}/red-alert`, { method: 'POST' });
    },

    reassign: async (id: string, data: { department: string; assignedTo?: string }) => {
        return apiRequest<any>(`/issues/${id}/reassign`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    },

    addDisciplinaryWarning: async (id: string, note: string) => {
        return apiRequest<any>(`/issues/${id}/disciplinary-warning`, {
            method: 'POST',
            body: JSON.stringify({ note }),
        });
    },

    setStrictDeadline: async (id: string, deadline: string) => {
        return apiRequest<any>(`/issues/${id}/strict-deadline`, {
            method: 'PUT',
            body: JSON.stringify({ deadline }),
        });
    },

    upvote: async (id: string) => {
        return apiRequest<any>(`/issues/${id}/upvote`, {
            method: 'POST',
        });
    },

    delete: async (id: string) => {
        return apiRequest<void>(`/issues/${id}`, {
            method: 'DELETE',
        });
    },
};

// Departments API
export const departmentsApi = {
    getAll: async () => {
        return apiRequest<any[]>('/departments');
    },

    getById: async (id: string) => {
        return apiRequest<any>(`/departments/${id}`);
    },

    getIssues: async (id: string) => {
        return apiRequest<any[]>(`/departments/${id}/issues`);
    },

    create: async (data: any) => {
        return apiRequest<any>('/departments', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },

    update: async (id: string, data: any) => {
        return apiRequest<any>(`/departments/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    },

    delete: async (id: string) => {
        return apiRequest<void>(`/departments/${id}`, {
            method: 'DELETE',
        });
    },
};

// Comments API
export const commentsApi = {
    getByIssue: async (issueId: string) => {
        return apiRequest<any[]>(`/issues/${issueId}/comments`);
    },

    create: async (issueId: string, content: string, type?: string, parentId?: string) => {
        const body: { content: string; type?: string; parentId?: string } = { content };
        if (type) body.type = type;
        if (parentId) body.parentId = parentId;
        return apiRequest<any>(`/issues/${issueId}/comments`, {
            method: 'POST',
            body: JSON.stringify(body),
        });
    },

    update: async (id: string, content: string) => {
        return apiRequest<any>(`/comments/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ content }),
        });
    },

    delete: async (id: string) => {
        return apiRequest<void>(`/comments/${id}`, {
            method: 'DELETE',
        });
    },
};

// Notifications API
export const notificationsApi = {
    getAll: async (isRead?: boolean) => {
        const params = isRead !== undefined ? `?isRead=${isRead}` : '';
        return apiRequest<any[]>(`/notifications${params}`);
    },

    markAsRead: async (id: string) => {
        return apiRequest<any>(`/notifications/${id}/read`, {
            method: 'PUT',
        });
    },

    markAllAsRead: async () => {
        return apiRequest<void>('/notifications/read-all', {
            method: 'PUT',
        });
    },
};

// Analytics API
export const analyticsApi = {
    getDashboardStats: async () => {
        return apiRequest<any>('/analytics/dashboard');
    },

    getTrends: async (period?: 'day' | 'week' | 'month' | 'year') => {
        const params = period ? `?period=${period}` : '';
        return apiRequest<any>(`/analytics/trends${params}`);
    },

    getHeatmap: async () => {
        return apiRequest<any[]>('/analytics/heatmap');
    },

    generateReport: async (filters?: {
        startDate?: string;
        endDate?: string;
        category?: string;
        status?: string;
    }) => {
        const params = new URLSearchParams();
        if (filters?.startDate) params.append('startDate', filters.startDate);
        if (filters?.endDate) params.append('endDate', filters.endDate);
        if (filters?.category) params.append('category', filters.category);
        if (filters?.status) params.append('status', filters.status);

        const queryString = params.toString();
        return apiRequest<any>(`/analytics/reports${queryString ? `?${queryString}` : ''}`);
    },
};

// Audit Logs API
export const auditApi = {
    getLogs: async (filters?: { action?: string; page?: number; limit?: number }) => {
        const params = new URLSearchParams();
        if (filters?.action) params.append('action', filters.action);
        if (filters?.page != null) params.append('page', String(filters.page));
        if (filters?.limit != null) params.append('limit', String(filters.limit));
        const qs = params.toString();
        return apiRequest<{ logs: any[]; total: number; page: number; limit: number }>(`/audit-logs${qs ? `?${qs}` : ''}`);
    },
};

// Users API
export const usersApi = {
    getAll: async (role?: string, includeInactive?: boolean) => {
        const params = new URLSearchParams();
        if (role) params.append('role', role);
        if (includeInactive) params.append('includeInactive', 'true');
        const qs = params.toString();
        return apiRequest<any[]>(`/users${qs ? `?${qs}` : ''}`);
    },

    create: async (data: { name: string; email: string; password: string; role?: string; department?: string }) => {
        return apiRequest<any>('/users', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },

    getById: async (id: string) => {
        return apiRequest<any>(`/users/${id}`);
    },

    update: async (id: string, data: any) => {
        return apiRequest<any>(`/users/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    },

    updateRole: async (id: string, role: string, department?: string) => {
        return apiRequest<any>(`/users/${id}/role`, {
            method: 'PUT',
            body: JSON.stringify({ role, department }),
        });
    },

    delete: async (id: string) => {
        return apiRequest<void>(`/users/${id}`, {
            method: 'DELETE',
        });
    },

    resetPassword: async (id: string, newPassword: string) => {
        return apiRequest<void>(`/users/${id}/reset-password`, {
            method: 'PUT',
            body: JSON.stringify({ newPassword }),
        });
    },
};
