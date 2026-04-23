import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

// Auth pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

// Customer pages
import CustomerDashboard from './pages/customer/Dashboard';
import TransferPage from './pages/customer/Transfer';
import UPIPage from './pages/customer/UPI';
import ATMPage from './pages/customer/ATM';
import HistoryPage from './pages/customer/History';

// Analyst pages
import AnalystDashboard from './pages/analyst/Dashboard';
import TransactionsPage from './pages/analyst/Transactions';
import TransactionDetailPage from './pages/analyst/TransactionDetail';
import UsersPage from './pages/analyst/Users';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ style: { background: '#1e293b', color: '#e2e8f0' } }} />
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Customer routes */}
          <Route element={<ProtectedRoute role="customer" />}>
            <Route path="/dashboard" element={<CustomerDashboard />} />
            <Route path="/transfer" element={<TransferPage />} />
            <Route path="/upi" element={<UPIPage />} />
            <Route path="/atm" element={<ATMPage />} />
            <Route path="/history" element={<HistoryPage />} />
          </Route>

          {/* Analyst routes */}
          <Route element={<ProtectedRoute role="analyst" />}>
            <Route path="/analyst/dashboard" element={<AnalystDashboard />} />
            <Route path="/analyst/transactions" element={<TransactionsPage />} />
            <Route path="/analyst/transactions/:id" element={<TransactionDetailPage />} />
            <Route path="/analyst/users" element={<UsersPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
