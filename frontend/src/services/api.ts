import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  register: (data: { name: string; email: string; phone: string; password: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
};

// Accounts
export const accountAPI = {
  getMyAccounts: () => api.get('/accounts/me'),
  getAccount: (id: number) => api.get(`/accounts/${id}`),
  getByNumber: (number: string) => api.get(`/accounts/number/${number}`),
};

// Transactions (customer)
export const transactionAPI = {
  transfer: (data: { receiver_account_number: string; amount: number; description?: string; transaction_type?: string }) =>
    api.post('/transactions/transfer', data),
  upiPay: (data: { upi_id: string; amount: number; description?: string; merchant_name?: string; merchant_category?: string }) =>
    api.post('/transactions/upi', data),
  atm: (data: { amount: number; transaction_type: string; location?: string }) =>
    api.post('/transactions/atm', data),
  pos: (data: { amount: number; merchant_name: string; merchant_category?: string; location?: string }) =>
    api.post('/transactions/pos', data),
  myHistory: (page = 1, pageSize = 20) =>
    api.get(`/transactions/my-history?page=${page}&page_size=${pageSize}`),
  getById: (id: number) => api.get(`/transactions/${id}`),
};

// Analyst
export const analystAPI = {
  getStats: () => api.get('/analyst/stats'),
  getFeed: (limit = 20) => api.get(`/analyst/feed?limit=${limit}`),
  getAllTransactions: (params: { page?: number; page_size?: number; risk_level?: string; transaction_type?: string; status?: string }) =>
    api.get('/analyst/transactions', { params }),
  getTransaction: (id: number) => api.get(`/analyst/transactions/${id}`),
  takeAction: (data: { transaction_id?: number; target_user_id?: number; action_type: string; notes?: string }) =>
    api.post('/analyst/actions', data),
  sendAlert: (data: { user_id: number; transaction_id?: number; message: string; subject?: string }) =>
    api.post('/analyst/alert', data),
  getUsers: (isFlagged?: boolean) =>
    api.get('/analyst/users', { params: isFlagged !== undefined ? { is_flagged: isFlagged } : {} }),
  getUser: (id: number) => api.get(`/analyst/users/${id}`),
};

export default api;
