import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import { transactionAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { ArrowRight } from 'lucide-react';

const TRANSFER_TYPES = ['FUND_TRANSFER', 'NEFT', 'IMPS', 'RTGS'];

export default function TransferPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    receiver_account_number: '',
    amount: '',
    description: '',
    transaction_type: 'FUND_TRANSFER',
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await transactionAPI.transfer({
        receiver_account_number: form.receiver_account_number,
        amount: parseFloat(form.amount),
        description: form.description,
        transaction_type: form.transaction_type,
      });
      setResult(res.data);
      toast.success('Transfer successful!');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Transfer failed');
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    const fs = result.fraud_score;
    return (
      <div className="min-h-screen bg-slate-950">
        <Navbar />
        <div className="max-w-lg mx-auto px-4 py-10">
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-8 text-center">
            <div className="text-5xl mb-4">✅</div>
            <h2 className="text-2xl font-bold text-white mb-2">Transfer Successful</h2>
            <p className="text-slate-400 mb-6">Transaction ID #{result.id}</p>
            <div className="bg-slate-800 rounded-lg p-4 text-left mb-6 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-400 text-sm">Amount</span>
                <span className="text-white font-semibold">₹{Number(result.amount).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 text-sm">Type</span>
                <span className="text-white">{result.transaction_type}</span>
              </div>
              {fs && (
                <div className="flex justify-between">
                  <span className="text-slate-400 text-sm">Risk Level</span>
                  <span className={`font-semibold ${fs.risk_level === 'LOW' ? 'text-green-400' : fs.risk_level === 'MEDIUM' ? 'text-yellow-400' : 'text-red-400'}`}>
                    {fs.risk_level} ({(fs.fraud_probability * 100).toFixed(1)}%)
                  </span>
                </div>
              )}
            </div>
            <button onClick={() => { setResult(null); setForm({ receiver_account_number: '', amount: '', description: '', transaction_type: 'FUND_TRANSFER' }); }}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold">
              New Transfer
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
        <h1 className="text-2xl font-bold text-white mb-6">Fund Transfer</h1>
        <div className="bg-slate-900 border border-slate-700 rounded-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Transfer Type</label>
              <select name="transaction_type" value={form.transaction_type} onChange={handleChange}
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500">
                {TRANSFER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Receiver Account Number</label>
              <input type="text" name="receiver_account_number" value={form.receiver_account_number} onChange={handleChange}
                required placeholder="12-digit account number"
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Amount (₹)</label>
              <input type="number" name="amount" value={form.amount} onChange={handleChange}
                required min="1" step="0.01" placeholder="0.00"
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Description (optional)</label>
              <input type="text" name="description" value={form.description} onChange={handleChange}
                placeholder="Payment note"
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" />
            </div>
            <button type="submit" disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-3 rounded-lg flex items-center justify-center gap-2">
              {loading ? 'Processing...' : <><ArrowRight size={18} /> Transfer Now</>}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
