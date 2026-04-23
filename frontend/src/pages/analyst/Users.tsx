import { useEffect, useState } from 'react';
import Navbar from '../../components/Navbar';
import { analystAPI } from '../../services/api';
import type { User } from '../../types';
import toast from 'react-hot-toast';
import { Flag, Lock, Unlock, AlertCircle } from 'lucide-react';

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [filter, setFilter] = useState<'all' | 'flagged'>('all');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  async function loadUsers() {
    setLoading(true);
    try {
      const res = await analystAPI.getUsers(filter === 'flagged' ? true : undefined);
      setUsers(res.data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadUsers(); }, [filter]);

  async function doAction(userId: number, action_type: string) {
    setActionLoading(userId);
    try {
      await analystAPI.takeAction({ target_user_id: userId, action_type });
      toast.success(`Action "${action_type}" applied`);
      await loadUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Action failed');
    } finally {
      setActionLoading(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-white">Customer Users</h1>
          <div className="flex bg-slate-800 rounded-lg p-1">
            <button onClick={() => setFilter('all')}
              className={`px-4 py-1.5 rounded text-sm transition-colors ${filter === 'all' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}>
              All Users
            </button>
            <button onClick={() => setFilter('flagged')}
              className={`px-4 py-1.5 rounded text-sm transition-colors ${filter === 'flagged' ? 'bg-red-600 text-white' : 'text-slate-400 hover:text-white'}`}>
              Flagged
            </button>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-700 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-700">
                {['ID', 'Name', 'Email', 'Phone', 'Status', 'Flagged', 'Registered', 'Actions'].map((h) => (
                  <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {loading ? (
                <tr><td colSpan={8} className="text-center py-12 text-slate-500">Loading...</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12 text-slate-500">No users found</td></tr>
              ) : users.map((user) => (
                <tr key={user.id} className={`hover:bg-slate-800/50 transition-colors ${user.is_flagged ? 'bg-red-950/20' : ''}`}>
                  <td className="px-5 py-4 text-slate-400 text-sm">#{user.id}</td>
                  <td className="px-5 py-4 text-white font-medium text-sm">{user.name}</td>
                  <td className="px-5 py-4 text-slate-300 text-sm">{user.email}</td>
                  <td className="px-5 py-4 text-slate-300 text-sm font-mono">{user.phone}</td>
                  <td className="px-5 py-4">
                    <span className={`text-xs px-2 py-0.5 rounded ${user.is_active ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'}`}>
                      {user.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    {user.is_flagged ? (
                      <span className="flex items-center gap-1 text-red-400 text-xs">
                        <AlertCircle size={14} /> Flagged
                      </span>
                    ) : (
                      <span className="text-slate-500 text-xs">—</span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-slate-400 text-xs">
                    {new Date(user.created_at).toLocaleDateString('en-IN')}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      {user.is_flagged ? (
                        <button onClick={() => doAction(user.id, 'unflag_user')}
                          disabled={actionLoading === user.id}
                          title="Unflag user"
                          className="p-1.5 rounded bg-slate-700 hover:bg-slate-600 text-slate-300 disabled:opacity-50 transition-colors">
                          <Flag size={14} />
                        </button>
                      ) : (
                        <button onClick={() => doAction(user.id, 'flag_user')}
                          disabled={actionLoading === user.id}
                          title="Flag user"
                          className="p-1.5 rounded bg-red-900/50 hover:bg-red-800 text-red-300 disabled:opacity-50 transition-colors">
                          <Flag size={14} />
                        </button>
                      )}
                      <button onClick={() => doAction(user.id, 'block_account')}
                        disabled={actionLoading === user.id}
                        title="Block account"
                        className="p-1.5 rounded bg-orange-900/50 hover:bg-orange-800 text-orange-300 disabled:opacity-50 transition-colors">
                        <Lock size={14} />
                      </button>
                      <button onClick={() => doAction(user.id, 'unblock_account')}
                        disabled={actionLoading === user.id}
                        title="Unblock account"
                        className="p-1.5 rounded bg-green-900/50 hover:bg-green-800 text-green-300 disabled:opacity-50 transition-colors">
                        <Unlock size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
