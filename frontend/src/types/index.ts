export type UserRole = 'customer' | 'analyst';

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  is_flagged: boolean;
  is_active: boolean;
  created_at: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
}

export interface Account {
  id: number;
  user_id: number;
  account_number: string;
  ifsc_code: string;
  bank_name: string;
  balance: number;
  account_type: 'savings' | 'current';
  status: 'active' | 'blocked' | 'suspended';
  created_at: string;
}

export interface FraudScore {
  fraud_probability: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  model_version: string;
}

export interface Transaction {
  id: number;
  sender_account_id: number | null;
  receiver_account_id: number | null;
  transaction_type: 'UPI' | 'NEFT' | 'IMPS' | 'RTGS' | 'ATM_WITHDRAW' | 'DEPOSIT' | 'POS' | 'FUND_TRANSFER';
  amount: number;
  description: string | null;
  upi_id: string | null;
  merchant_name: string | null;
  merchant_category: string | null;
  status: 'pending' | 'completed' | 'failed' | 'flagged' | 'reversed';
  location: string | null;
  created_at: string;
  fraud_score: FraudScore | null;
}

export interface TransactionListResponse {
  transactions: Transaction[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardStats {
  total_transactions: number;
  fraud_transactions: number;
  safe_transactions: number;
  fraud_percentage: number;
  high_risk_count: number;
  critical_risk_count: number;
  total_amount_transacted: number;
  flagged_users: number;
  blocked_accounts: number;
}

export interface LiveFeedItem {
  id: number;
  transaction_type: string;
  amount: number;
  status: string;
  risk_level: string | null;
  fraud_probability: number | null;
  sender_account_id: number | null;
  receiver_account_id: number | null;
  created_at: string;
}

export interface AnalystAction {
  id: number;
  analyst_id: number;
  transaction_id: number | null;
  target_user_id: number | null;
  action_type: string;
  notes: string | null;
  created_at: string;
}
