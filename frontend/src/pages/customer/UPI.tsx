import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import { transactionAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { Smartphone } from 'lucide-react';

const MERCHANT_CATEGORIES = ['Food & Dining', 'Shopping', 'Entertainment', 'Travel', 'Utilities', 'Health', 'Education', 'Other'];

export default function UPIPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ upi_id: '', amount: '', description: '', merchant_name: '', merchant_category: 'Other' });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await transactionAPI.upiPay({
        upi_id: form.upi_id,
        amount: parseFloat(form.amount),
        description: form.description,
        merchant_name: form.merchant_name || undefined,
        merchant_category: form.merchant_category,
      });
      setResult(res.data);
      toast.success('UPI payment successful!');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Payment failed');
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
            <div className="text-5xl mb-4">💸</div>
            <h2 className="text-2xl font-bold text-white mb-2">Payment Successful</h2>
            <p className="text-3xl font-bold text-green-400 mb-6">₹{Number(result.amount).toLocaleString('en-IN')}</p>
            <div className="bg-slate-800 rounded-lg p-4 text-left mb-6 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-400 text-sm">UPI ID</span>
                <span className="text-white font-mono text-sm">{result.upi_id}</span>
              </div>
              {result.merchant_name && (
                <div className="flex justify-between">
                  <span className="text-slate-400 text-sm">Merchant</span>
                  <span className="text-white">{result.merchant_name}</span>
                </div>
              )}
              {fs && (
                <div className="flex justify-between">
                  <span className="text-slate-400 text-sm">Risk</span>
                  <span className={`font-semibold text-sm ${fs.risk_level === 'LOW' ? 'text-green-400' : fs.risk_level === 'MEDIUM' ? 'text-yellow-400' : 'text-red-400'}`}>
                    {fs.risk_level} ({(fs.fraud_probability * 100).toFixed(1)}%)
                  </span>
                </div>
              )}
            </div>
            <button onClick={() => { setResult(null); setForm({ upi_id: '', amount: '', description: '', merchant_name: '', merchant_category: 'Other' }); }}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white py-3 rounded-lg font-semibold">
              New Payment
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
          <Smartphone size={24} className="text-purple-400" /> UPI Payment
        </h1>
        <div className="bg-slate-900 border border-slate-700 rounded-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">UPI ID</label>
              <input type="text" name="upi_id" value={form.upi_id} onChange={handleChange}
                required placeholder="example@upi or mobile@paytm"
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Amount (₹)</label>
              <input type="number" name="amount" value={form.amount} onChange={handleChange}
                required min="1" step="0.01" placeholder="0.00"
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Merchant Name (optional)</label>
              <input type="text" name="merchant_name" value={form.merchant_name} onChange={handleChange}
                placeholder="Zomato, Amazon, etc."
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Category</label>
              <select name="merchant_category" value={form.merchant_category} onChange={handleChange}
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-purple-500">
                {MERCHANT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Note (optional)</label>
              <input type="text" name="description" value={form.description} onChange={handleChange}
                placeholder="Payment for..."
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500" />
            </div>
            <button type="submit" disabled={loading}
              className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-semibold py-3 rounded-lg">
              {loading ? 'Processing...' : 'Pay Now'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
