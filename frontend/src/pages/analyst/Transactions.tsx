import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import RiskBadge from '../../components/RiskBadge';
import StatusBadge from '../../components/StatusBadge';
import { analystAPI } from '../../services/api';
import type { Transaction } from '../../types';
import { ChevronLeft, ChevronRight, Search, Filter } from 'lucide-react';

const RISK_LEVELS = ['', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const TXN_TYPES = ['', 'UPI', 'NEFT', 'IMPS', 'RTGS', 'ATM_WITHDRAW', 'DEPOSIT', 'POS', 'FUND_TRANSFER'];
const STATUSES = ['', 'pending', 'completed', 'failed', 'flagged'];

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ risk_level: '', transaction_type: '', status: '' });
  const [loading, setLoading] = useState(true);
  const PAGE_SIZE = 20;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, page_size: PAGE_SIZE };
      if (filters.risk_level) params.risk_level = filters.risk_level;
      if (filters.transaction_type) params.transaction_type = filters.transaction_type;
      if (filters.status) params.status = filters.status;

      const res = await analystAPI.getAllTransactions(params);
      setTransactions(res.data.transactions);
      setTotal(res.data.total);
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => { load(); }, [load]);

  function handleFilterChange(key: string, value: string) {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  }

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-white">All Transactions</h1>
          <span className="text-slate-400 text-sm">{total} total</span>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-6 bg-slate-900 border border-slate-700 rounded-xl p-4">
          <div className="flex items-center gap-2 text-slate-400">
            <Filter size={16} />
            <span className="text-sm">Filters:</span>
          </div>
          {[
            { key: 'risk_level', label: 'Risk Level', options: RISK_LEVELS },
            { key: 'transaction_type', label: 'Type', options: TXN_TYPES },
            { key: 'status', label: 'Status', options: STATUSES },
          ].map((f) => (
            <select key={f.key} value={filters[f.key as keyof typeof filters]}
              onChange={(e) => handleFilterChange(f.key, e.target.value)}
              className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
              <option value="">All {f.label}s</option>
              {f.options.filter(Boolean).map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          ))}
          <button onClick={() => { setFilters({ risk_level: '', transaction_type: '', status: '' }); setPage(1); }}
            className="text-slate-400 hover:text-white text-sm ml-auto">
            Clear filters
          </button>
        </div>

        <div className="bg-slate-900 border border-slate-700 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700">
                  {['ID', 'Type', 'Amount', 'From', 'To', 'Status', 'Risk', 'Fraud %', 'Date', ''].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {loading ? (
                  <tr><td colSpan={10} className="text-center py-12 text-slate-500">Loading...</td></tr>
                ) : transactions.length === 0 ? (
                  <tr><td colSpan={10} className="text-center py-12 text-slate-500">No transactions found</td></tr>
                ) : transactions.map((txn) => (
                  <tr key={txn.id} className={`hover:bg-slate-800/50 transition-colors ${txn.fraud_score?.risk_level === 'CRITICAL' ? 'bg-red-950/20' : ''}`}>
                    <td className="px-4 py-3 text-slate-400 text-sm">#{txn.id}</td>
                    <td className="px-4 py-3 text-white text-sm">{txn.transaction_type}</td>
                    <td className="px-4 py-3 text-white font-semibold text-sm">₹{Number(txn.amount).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs font-mono">{txn.sender_account_id ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs font-mono">{txn.receiver_account_id ?? '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={txn.status} /></td>
                    <td className="px-4 py-3"><RiskBadge level={txn.fraud_score?.risk_level} /></td>
                    <td className="px-4 py-3 text-sm">
                      {txn.fraud_score ? (
                        <span className={txn.fraud_score.fraud_probability >= 0.6 ? 'text-red-400' : 'text-green-400'}>
                          {(txn.fraud_score.fraud_probability * 100).toFixed(1)}%
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs">
                      {new Date(txn.created_at).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-4 py-3">
                      <Link to={`/analyst/transactions/${txn.id}`}
                        className="text-blue-400 hover:text-blue-300 text-xs px-2 py-1 border border-blue-800 rounded hover:bg-blue-900/30 transition-colors">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-700">
              <span className="text-slate-400 text-sm">Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <button onClick={() => setPage(p => p - 1)} disabled={page === 1}
                  className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-white disabled:opacity-40">
                  <ChevronLeft size={16} />
                </button>
                <button onClick={() => setPage(p => p + 1)} disabled={page === totalPages}
                  className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-white disabled:opacity-40">
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
