import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import RiskBadge from '../../components/RiskBadge';
import StatusBadge from '../../components/StatusBadge';
import { analystAPI } from '../../services/api';
import type { DashboardStats, LiveFeedItem } from '../../types';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import { ShieldAlert, TrendingUp, Users, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';

const POLL_INTERVAL = 5000;

const PIE_COLORS = ['#22c55e', '#ef4444'];

export default function AnalystDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [feed, setFeed] = useState<LiveFeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  async function fetchData() {
    try {
      const [statsRes, feedRes] = await Promise.all([
        analystAPI.getStats(),
        analystAPI.getFeed(15),
      ]);
      setStats(statsRes.data);
      setFeed(feedRes.data);
    } catch { /* silent on poll errors */ }
    finally { setLoading(false); }
  }

  useEffect(() => {
    fetchData();
    intervalRef.current = setInterval(fetchData, POLL_INTERVAL);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  const pieData = stats
    ? [
        { name: 'Safe', value: stats.safe_transactions },
        { name: 'Fraud', value: stats.fraud_transactions },
      ]
    : [];

  const riskData = stats
    ? [
        { name: 'HIGH', count: stats.high_risk_count, fill: '#f97316' },
        { name: 'CRITICAL', count: stats.critical_risk_count, fill: '#ef4444' },
      ]
    : [];

  const statCards = stats
    ? [
        { label: 'Total Transactions', value: stats.total_transactions, icon: <TrendingUp size={20} />, color: 'text-blue-400', bg: 'bg-blue-900/30' },
        { label: 'Fraud Detected', value: stats.fraud_transactions, icon: <ShieldAlert size={20} />, color: 'text-red-400', bg: 'bg-red-900/30' },
        { label: 'Fraud %', value: `${stats.fraud_percentage}%`, icon: <AlertTriangle size={20} />, color: 'text-orange-400', bg: 'bg-orange-900/30' },
        { label: 'Critical Alerts', value: stats.critical_risk_count, icon: <XCircle size={20} />, color: 'text-red-400', bg: 'bg-red-900/30' },
        { label: 'Flagged Users', value: stats.flagged_users, icon: <Users size={20} />, color: 'text-yellow-400', bg: 'bg-yellow-900/30' },
        { label: 'Blocked Accounts', value: stats.blocked_accounts, icon: <CheckCircle size={20} />, color: 'text-slate-400', bg: 'bg-slate-700/30' },
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-white">Fraud Analyst Dashboard</h1>
          <span className="text-xs text-slate-500 flex items-center gap-1">
            <span className="inline-block w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            Live · polling every 5s
          </span>
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-10 w-10 border-t-2 border-blue-500" /></div>
        ) : (
          <>
            {/* Stat Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
              {statCards.map((card) => (
                <div key={card.label} className={`${card.bg} border border-slate-700 rounded-xl p-4`}>
                  <div className={`${card.color} mb-2`}>{card.icon}</div>
                  <div className={`text-2xl font-bold ${card.color}`}>{card.value}</div>
                  <div className="text-slate-400 text-xs mt-1">{card.label}</div>
                </div>
              ))}
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              {/* Pie Chart */}
              <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
                <h3 className="text-white font-semibold mb-4">Transaction Distribution</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                      {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                    </Pie>
                    <Legend />
                    <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Risk Bar Chart */}
              <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
                <h3 className="text-white font-semibold mb-4">High Risk Transactions</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={riskData}>
                    <XAxis dataKey="name" stroke="#64748b" />
                    <YAxis stroke="#64748b" />
                    <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {riskData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Live Feed */}
            <div className="bg-slate-900 border border-slate-700 rounded-xl overflow-hidden">
              <div className="flex justify-between items-center px-6 py-4 border-b border-slate-700">
                <h3 className="text-white font-semibold flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  Live Transactions Feed
                </h3>
                <Link to="/analyst/transactions" className="text-blue-400 text-sm hover:underline">View all</Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-700">
                      {['ID', 'Type', 'Amount', 'Status', 'Risk', 'Time'].map((h) => (
                        <th key={h} className="text-left px-6 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/50">
                    {feed.length === 0 ? (
                      <tr><td colSpan={6} className="text-center py-10 text-slate-500">No transactions yet</td></tr>
                    ) : feed.map((item) => (
                      <tr key={item.id} className={`hover:bg-slate-800/50 transition-colors ${item.risk_level === 'CRITICAL' ? 'bg-red-950/30' : ''}`}>
                        <td className="px-6 py-3">
                          <Link to={`/analyst/transactions/${item.id}`} className="text-blue-400 hover:underline text-sm">
                            #{item.id}
                          </Link>
                        </td>
                        <td className="px-6 py-3 text-white text-sm">{item.transaction_type}</td>
                        <td className="px-6 py-3 text-white font-semibold text-sm">₹{Number(item.amount).toLocaleString('en-IN')}</td>
                        <td className="px-6 py-3"><StatusBadge status={item.status} /></td>
                        <td className="px-6 py-3"><RiskBadge level={item.risk_level} probability={item.fraud_probability} /></td>
                        <td className="px-6 py-3 text-slate-400 text-xs">
                          {new Date(item.created_at).toLocaleTimeString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
