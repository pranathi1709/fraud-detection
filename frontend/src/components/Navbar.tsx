import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, LogOut, User } from 'lucide-react';

const customerLinks = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/transfer', label: 'Transfer' },
  { to: '/upi', label: 'UPI Pay' },
  { to: '/atm', label: 'ATM' },
  { to: '/history', label: 'History' },
];

const analystLinks = [
  { to: '/analyst/dashboard', label: 'Dashboard' },
  { to: '/analyst/transactions', label: 'Transactions' },
  { to: '/analyst/users', label: 'Users' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const links = user?.role === 'analyst' ? analystLinks : customerLinks;

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav className="bg-slate-900 border-b border-slate-700 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-16">
        <div className="flex items-center gap-8">
          <Link to={user?.role === 'analyst' ? '/analyst/dashboard' : '/dashboard'} className="flex items-center gap-2 text-blue-400 font-bold text-lg">
            <Shield size={22} />
            FraudGuard
          </Link>
          <div className="hidden md:flex items-center gap-1">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  location.pathname === link.to
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-slate-300 text-sm">
            <User size={16} />
            <span>{user?.name}</span>
            {user?.role === 'analyst' && (
              <span className="bg-purple-600 text-white text-xs px-2 py-0.5 rounded-full">Analyst</span>
            )}
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1 text-slate-400 hover:text-red-400 transition-colors text-sm"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
