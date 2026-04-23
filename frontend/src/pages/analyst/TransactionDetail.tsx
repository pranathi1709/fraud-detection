import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import RiskBadge from '../../components/RiskBadge';
import StatusBadge from '../../components/StatusBadge';
import { analystAPI, accountAPI } from '../../services/api';
import type { Transaction, User } from '../../types';
import toast from 'react-hot-toast';
import {
  ShieldX, ShieldCheck, Lock, Flag, Send, ChevronLeft, AlertCircle
} from 'lucide-react';

export default function TransactionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [txn, setTxn] = useState<Transaction | null>(null);
  const [senderUser, setSenderUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');
  const [alertMsg, setAlertMsg] = useState('');
  const [alertOpen, setAlertOpen] = useState(false);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await analystAPI.getTransaction(Number(id));
        setTxn(res.data);
        // Try to get sender user info
        if (res.data.sender_account_id) {
          try {
            const accRes = await accountAPI.getAccount(res.data.sender_account_id);
            if (accRes.data.user_id) {
              const userRes = await analystAPI.getUser(accRes.data.user_id);
              setSenderUser(userRes.data);
            }
          } catch { /* optional */ }
        }
      } catch {
        toast.error('Transaction not found');
        navigate('/analyst/transactions');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  async function doAction(action_type: string, extra?: object) {
    if (!txn) return;
    setActionLoading(action_type);
    try {
      await analystAPI.takeAction({
        transaction_id: txn.id,
        target_user_id: senderUser?.id,
        action_type,
        notes: notes || undefined,
        ...extra,
      });
      toast.success(`Action "${action_type}" applied`);
      // Refresh
      const res = await analystAPI.getTransaction(txn.id);
      setTxn(res.data);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Action failed');
    } finally {
      setActionLoading('');
    }
  }

  async function sendAlert() {
    if (!senderUser || !alertMsg.trim()) return;
    setActionLoading('send_alert');
    try {
      await analystAPI.sendAlert({ user_id: senderUser.id, transaction_id: txn?.id, message: alertMsg });
      toast.success('Alert sent via Email & SMS');
      setAlertOpen(false);
      setAlertMsg('');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to send alert');
    } finally {
      setActionLoading('');
    }
  }

  if (loading) return (
    <div className="min-h-screen bg-slate-950"><Navbar />
      <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-10 w-10 border-t-2 border-blue-500" /></div>
    </div>
  );

  if (!txn) return null;
  const fs = txn.fraud_score;

  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button onClick={() => navigate(-1)} className="text-slate-400 hover:text-white">
            <ChevronLeft size={24} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white">Transaction #{txn.id}</h1>
            <p className="text-slate-400 text-sm">{new Date(txn.created_at).toLocaleString('en-IN')}</p>
          </div>
          {fs?.risk_level === 'CRITICAL' && (
            <div className="ml-auto flex items-center gap-2 bg-red-900/50 border border-red-700 rounded-lg px-4 py-2">
              <AlertCircle size={18} className="text-red-400" />
              <span className="text-red-300 font-semibold">CRITICAL RISK</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Transaction details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Fraud Score Card */}
            {fs && (
              <div className={`rounded-xl border p-6 ${fs.risk_level === 'CRITICAL' ? 'bg-red-950/30 border-red-700' : fs.risk_level === 'HIGH' ? 'bg-orange-950/30 border-orange-700' : 'bg-slate-900 border-slate-700'}`}>
                <h3 className="text-white font-semibold mb-4">Fraud Analysis</h3>
                <div className="flex items-center gap-6 mb-4">
                  <div>
                    <p className="text-slate-400 text-sm mb-1">Fraud Probability</p>
                    <p className={`text-4xl font-bold ${fs.fraud_probability >= 0.6 ? 'text-red-400' : fs.fraud_probability >= 0.3 ? 'text-yellow-400' : 'text-green-400'}`}>
                      {(fs.fraud_probability * 100).toFixed(1)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm mb-1">Risk Level</p>
                    <RiskBadge level={fs.risk_level} />
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm mb-1">Model</p>
                    <p className="text-white text-sm font-mono">v{fs.model_version}</p>
                  </div>
                </div>

                {/* Fraud probability bar */}
                <div className="w-full bg-slate-700 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full transition-all ${fs.fraud_probability >= 0.85 ? 'bg-red-500' : fs.fraud_probability >= 0.6 ? 'bg-orange-500' : fs.fraud_probability >= 0.3 ? 'bg-yellow-500' : 'bg-green-500'}`}
                    style={{ width: `${fs.fraud_probability * 100}%` }}
                  />
                </div>

                {/* Feature Snapshot */}
                {fs.feature_snapshot && (
                  <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-3">
                    {Object.entries(fs.feature_snapshot as Record<string, any>)
                      .filter(([, v]) => v !== '' && v !== 0 && v !== null)
                      .map(([k, v]) => (
                        <div key={k} className="bg-slate-800/50 rounded-lg p-3">
                          <p className="text-slate-500 text-xs capitalize">{k.replace(/_/g, ' ')}</p>
                          <p className="text-white text-sm font-semibold truncate">{String(v)}</p>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* Transaction Details */}
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
              <h3 className="text-white font-semibold mb-4">Transaction Details</h3>
              <dl className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Transaction Type', value: txn.transaction_type },
                  { label: 'Amount', value: `₹${Number(txn.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` },
                  { label: 'Status', value: <StatusBadge status={txn.status} /> },
                  { label: 'From Account', value: txn.sender_account_id ? `#${txn.sender_account_id}` : '—' },
                  { label: 'To Account', value: txn.receiver_account_id ? `#${txn.receiver_account_id}` : '—' },
                  { label: 'UPI ID', value: txn.upi_id || '—' },
                  { label: 'Merchant', value: txn.merchant_name || '—' },
                  { label: 'Category', value: txn.merchant_category || '—' },
                  { label: 'Location', value: txn.location || '—' },
                  { label: 'Description', value: txn.description || '—' },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <dt className="text-slate-400 text-xs mb-1">{label}</dt>
                    <dd className="text-white text-sm">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* User Info */}
            {senderUser && (
              <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
                <h3 className="text-white font-semibold mb-4">Account Holder</h3>
                <div className="flex justify-between items-start">
                  <dl className="grid grid-cols-2 gap-4 flex-1">
                    {[
                      { label: 'Name', value: senderUser.name },
                      { label: 'Email', value: senderUser.email },
                      { label: 'Phone', value: senderUser.phone },
                      { label: 'Status', value: senderUser.is_active ? 'Active' : 'Inactive' },
                    ].map(({ label, value }) => (
                      <div key={label}>
                        <dt className="text-slate-400 text-xs mb-1">{label}</dt>
                        <dd className="text-white text-sm">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="flex flex-col gap-2 ml-4">
                    {senderUser.is_flagged && (
                      <span className="bg-red-900/50 border border-red-700 text-red-300 text-xs px-2 py-1 rounded">Flagged</span>
                    )}
                    <Link to={`/analyst/users`} className="text-blue-400 text-xs hover:underline">View profile</Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right: Actions Panel */}
          <div className="space-y-4">
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
              <h3 className="text-white font-semibold mb-4">Analyst Actions</h3>

              <div className="mb-4">
                <label className="block text-xs text-slate-400 mb-1">Notes (optional)</label>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
                  rows={3} placeholder="Add investigation notes..."
                  className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none" />
              </div>

              <div className="space-y-2">
                <button onClick={() => doAction('mark_fraud')} disabled={!!actionLoading}
                  className="w-full flex items-center gap-2 bg-red-900/50 hover:bg-red-800/60 border border-red-700 text-red-300 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
                  <ShieldX size={16} />
                  {actionLoading === 'mark_fraud' ? 'Processing...' : 'Mark as Fraud'}
                </button>

                <button onClick={() => doAction('mark_safe')} disabled={!!actionLoading}
                  className="w-full flex items-center gap-2 bg-green-900/50 hover:bg-green-800/60 border border-green-700 text-green-300 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
                  <ShieldCheck size={16} />
                  {actionLoading === 'mark_safe' ? 'Processing...' : 'Mark as Safe'}
                </button>

                {senderUser && (
                  <>
                    <div className="border-t border-slate-700 my-3" />

                    <button onClick={() => doAction('block_account')} disabled={!!actionLoading}
                      className="w-full flex items-center gap-2 bg-orange-900/50 hover:bg-orange-800/60 border border-orange-700 text-orange-300 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
                      <Lock size={16} />
                      {actionLoading === 'block_account' ? 'Processing...' : 'Block Account'}
                    </button>

                    <button onClick={() => doAction('block_card')} disabled={!!actionLoading}
                      className="w-full flex items-center gap-2 bg-yellow-900/50 hover:bg-yellow-800/60 border border-yellow-700 text-yellow-300 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
                      <Lock size={16} />
                      {actionLoading === 'block_card' ? 'Processing...' : 'Block Card'}
                    </button>

                    <button onClick={() => doAction('flag_user')} disabled={!!actionLoading}
                      className="w-full flex items-center gap-2 bg-red-900/50 hover:bg-red-800/60 border border-red-700 text-red-300 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
                      <Flag size={16} />
                      {actionLoading === 'flag_user' ? 'Processing...' : 'Flag User'}
                    </button>

                    <div className="border-t border-slate-700 my-3" />

                    <button onClick={() => setAlertOpen(true)}
                      className="w-full flex items-center gap-2 bg-blue-900/50 hover:bg-blue-800/60 border border-blue-700 text-blue-300 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors">
                      <Send size={16} />
                      Send Alert to User
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Alert Modal */}
      {alertOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 w-full max-w-md">
            <h3 className="text-white font-semibold mb-1">Send Alert to {senderUser?.name}</h3>
            <p className="text-slate-400 text-sm mb-4">This will send an Email & SMS to the customer.</p>
            <textarea
              value={alertMsg}
              onChange={(e) => setAlertMsg(e.target.value)}
              rows={4}
              placeholder="Type your alert message..."
              className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none mb-4"
            />
            <div className="flex gap-3">
              <button onClick={sendAlert} disabled={!alertMsg.trim() || !!actionLoading}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white py-2.5 rounded-lg text-sm font-semibold">
                {actionLoading === 'send_alert' ? 'Sending...' : 'Send Alert'}
              </button>
              <button onClick={() => setAlertOpen(false)}
                className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-2.5 rounded-lg text-sm">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
