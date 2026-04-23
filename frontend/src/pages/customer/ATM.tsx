import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import { transactionAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { Wallet, ArrowUpFromLine, ArrowDownToLine } from 'lucide-react';

export default function ATMPage() {
  const navigate = useNavigate();
  const [type, setType] = useState<'ATM_WITHDRAW' | 'DEPOSIT'>('ATM_WITHDRAW');
  const [amount, setAmount] = useState('');
  const [location, setLocation] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await transactionAPI.atm({ amount: parseFloat(amount), transaction_type: type, location: location || undefined });
      setResult(res.data);
      toast.success(type === 'ATM_WITHDRAW' ? 'Withdrawal successful!' : 'Deposit successful!');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Transaction failed');
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    return (
      <div className="min-h-screen bg-slate-950">
        <Navbar />
        <div className="max-w-lg mx-auto px-4 py-10">
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-8 text-center">
            <div className="text-5xl mb-4">{type === 'ATM_WITHDRAW' ? '💵' : '🏦'}</div>
            <h2 className="text-2xl font-bold text-white mb-2">
              {type === 'ATM_WITHDRAW' ? 'Withdrawal' : 'Deposit'} Successful
            </h2>
            <p className="text-3xl font-bold text-green-400 mb-6">₹{Number(result.amount).toLocaleString('en-IN')}</p>
            <div className="bg-slate-800 rounded-lg p-4 text-left mb-6 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-400 text-sm">Transaction ID</span>
                <span className="text-white">#{result.id}</span>
              </div>
              {result.fraud_score && (
                <div className="flex justify-between">
                  <span className="text-slate-400 text-sm">Risk Level</span>
                  <span className={`font-semibold text-sm ${result.fraud_score.risk_level === 'LOW' ? 'text-green-400' : 'text-red-400'}`}>
                    {result.fraud_score.risk_level}
                  </span>
                </div>
              )}
            </div>
            <button onClick={() => { setResult(null); setAmount(''); setLocation(''); }}
              className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold">
              New Transaction
            </button>
            <button onClick={() => navigate('/dashboard')} className="w-full mt-3 text-slate-400 hover:text-white">
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar />
      <div className="max-w-lg mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
          <Wallet size={24} className="text-green-400" /> ATM Simulation
        </h1>

        {/* Type Toggle */}
        <div className="flex bg-slate-800 rounded-lg p-1 mb-6">
          <button
            onClick={() => setType('ATM_WITHDRAW')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-colors ${type === 'ATM_WITHDRAW' ? 'bg-red-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            <ArrowUpFromLine size={16} /> Withdraw
          </button>
          <button
            onClick={() => setType('DEPOSIT')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-colors ${type === 'DEPOSIT' ? 'bg-green-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            <ArrowDownToLine size={16} /> Deposit
          </button>
        </div>

        <div className="bg-slate-900 border border-slate-700 rounded-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Amount (₹)</label>
              <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)}
                required min="1" step="100" placeholder="0.00"
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-green-500" />
              <div className="flex gap-2 mt-2">
                {[500, 1000, 2000, 5000].map((v) => (
                  <button key={v} type="button" onClick={() => setAmount(String(v))}
                    className="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs py-1.5 rounded">
                    ₹{v}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Location (optional)</label>
              <input type="text" value={location} onChange={(e) => setLocation(e.target.value)}
                placeholder="ATM location"
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-green-500" />
            </div>
            <button type="submit" disabled={loading}
              className={`w-full disabled:opacity-50 text-white font-semibold py-3 rounded-lg ${type === 'ATM_WITHDRAW' ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}>
              {loading ? 'Processing...' : type === 'ATM_WITHDRAW' ? 'Withdraw Cash' : 'Deposit Cash'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
