import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';
import { accountAPI, transactionAPI } from '../../services/api';
import type { Account, Transaction } from '../../types';
import StatusBadge from '../../components/StatusBadge';
import { ArrowUpRight, ArrowDownLeft, Wallet, CreditCard, Smartphone, Building } from 'lucide-react';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [accRes, txnRes] = await Promise.all([
          accountAPI.getMyAccounts(),
          transactionAPI.myHistory(1, 5),
        ]);
        setAccounts(accRes.data);
        setTransactions(txnRes.data.transactions);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const account = accounts[0];

  const quickActions = [
    { to: '/transfer', icon: <ArrowUpRight size={20} />, label: 'Transfer', color: 'bg-blue-600' },
    { to: '/upi', icon: <Smartphone size={20} />, label: 'UPI Pay', color: 'bg-purple-600' },
    { to: '/atm', icon: <Wallet size={20} />, label: 'ATM', color: 'bg-green-600' },
    { to: '/history', icon: <Building size={20} />, label: 'History', color: 'bg-orange-600' },
  ];

  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-white mb-6">
          Welcome back, {user?.name?.split(' ')[0]} 👋
        </h1>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-blue-500" />
          </div>
        ) : (
          <>
            {/* Account Card */}
            {account && (
              <div className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-2xl p-6 mb-6 shadow-xl">
                <div className="flex justify-between items-start mb-8">
                  <div>
                    <p className="text-blue-200 text-sm">FraudGuard Bank</p>
                    <p className="text-white text-xs mt-1 uppercase tracking-widest">{account.account_type} Account</p>
                  </div>
                  <div className={`px-2 py-1 rounded text-xs font-semibold ${account.status === 'active' ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
                    {account.status.toUpperCase()}
                  </div>
                </div>
                <div className="mb-6">
                  <p className="text-blue-200 text-sm mb-1">Available Balance</p>
                  <p className="text-4xl font-bold text-white">₹{Number(account.balance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                </div>
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-blue-200 text-xs">Account Number</p>
                    <p className="text-white font-mono text-sm tracking-widest">{account.account_number.replace(/(\d{4})/g, '$1 ').trim()}</p>
                  </div>
                  <div>
                    <p className="text-blue-200 text-xs">IFSC</p>
                    <p className="text-white font-mono text-sm">{account.ifsc_code}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="grid grid-cols-4 gap-4 mb-8">
              {quickActions.map((action) => (
                <Link key={action.to} to={action.to}
                  className="flex flex-col items-center gap-2 bg-slate-900 border border-slate-700 rounded-xl p-4 hover:border-blue-500 transition-colors">
                  <div className={`${action.color} p-3 rounded-full text-white`}>{action.icon}</div>
                  <span className="text-slate-300 text-sm font-medium">{action.label}</span>
                </Link>
              ))}
            </div>

            {/* Recent Transactions */}
            <div className="bg-slate-900 border border-slate-700 rounded-xl overflow-hidden">
              <div className="flex justify-between items-center px-6 py-4 border-b border-slate-700">
                <h2 className="text-white font-semibold">Recent Transactions</h2>
                <Link to="/history" className="text-blue-400 text-sm hover:underline">View all</Link>
              </div>
              {transactions.length === 0 ? (
                <p className="text-slate-500 text-center py-10">No transactions yet</p>
              ) : (
                <div className="divide-y divide-slate-700/50">
                  {transactions.map((txn) => (
                    <div key={txn.id} className="flex items-center justify-between px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full ${txn.sender_account_id === account?.id ? 'bg-red-900/50' : 'bg-green-900/50'}`}>
                          {txn.sender_account_id === account?.id
                            ? <ArrowUpRight size={16} className="text-red-400" />
                            : <ArrowDownLeft size={16} className="text-green-400" />
                          }
                        </div>
                        <div>
                          <p className="text-white text-sm font-medium">{txn.transaction_type}</p>
                          <p className="text-slate-500 text-xs">{new Date(txn.created_at).toLocaleDateString('en-IN')}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-semibold text-sm ${txn.sender_account_id === account?.id ? 'text-red-400' : 'text-green-400'}`}>
                          {txn.sender_account_id === account?.id ? '-' : '+'}₹{Number(txn.amount).toLocaleString('en-IN')}
                        </p>
                        <StatusBadge status={txn.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
