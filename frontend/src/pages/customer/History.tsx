import { useEffect, useState, useCallback } from 'react';
import Navbar from '../../components/Navbar';
import { transactionAPI, accountAPI } from '../../services/api';
import type { Transaction, Account } from '../../types';
import StatusBadge from '../../components/StatusBadge';
import RiskBadge from '../../components/RiskBadge';
import { ArrowUpRight, ArrowDownLeft, ChevronLeft, ChevronRight } from 'lucide-react';

export default function HistoryPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [account, setAccount] = useState<Account | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const PAGE_SIZE = 15;

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [accRes, txnRes] = await Promise.all([
        accountAPI.getMyAccounts(),
        transactionAPI.myHistory(page, PAGE_SIZE),
      ]);
      setAccount(accRes.data[0] || null);
      setTransactions(txnRes.data.transactions);
      setTotal(txnRes.data.total);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { loadData(); }, [loadData]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-white">Transaction History</h1>
          <span className="text-slate-400 text-sm">{total} total transactions</span>
        </div>

        <div className="bg-slate-900 border border-slate-700 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">ID</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Type</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Amount</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Risk</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {loading ? (
                  <tr><td colSpan={6} className="text-center py-12 text-slate-500">Loading...</td></tr>
                ) : transactions.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-12 text-slate-500">No transactions found</td></tr>
                ) : transactions.map((txn) => {
                  const isDebit = txn.sender_account_id === account?.id;
                  return (
                    <tr key={txn.id} className="hover:bg-slate-800/50 transition-colors">
                      <td className="px-6 py-4 text-slate-400 text-sm">#{txn.id}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className={isDebit ? 'text-red-400' : 'text-green-400'}>
                            {isDebit ? <ArrowUpRight size={16} /> : <ArrowDownLeft size={16} />}
                          </span>
                          <span className="text-white text-sm">{txn.transaction_type}</span>
                          {txn.merchant_name && <span className="text-slate-500 text-xs">· {txn.merchant_name}</span>}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`font-semibold ${isDebit ? 'text-red-400' : 'text-green-400'}`}>
                          {isDebit ? '-' : '+'}₹{Number(txn.amount).toLocaleString('en-IN')}
                        </span>
                      </td>
                      <td className="px-6 py-4"><StatusBadge status={txn.status} /></td>
                      <td className="px-6 py-4">
                        <RiskBadge level={txn.fraud_score?.risk_level} probability={txn.fraud_score?.fraud_probability} />
                      </td>
                      <td className="px-6 py-4 text-slate-400 text-sm">
                        {new Date(txn.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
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
