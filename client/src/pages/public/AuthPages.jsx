import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mountain, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(user.role === 'CUSTOMER' ? '/dashboard' : '/admin');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (e, p) => {
    setEmail(e);
    setPassword(p);
  };

  return (
    <div className="min-h-screen pt-28 pb-16 px-4 flex items-center justify-center bg-ivory">
      <div className="bg-white rounded-3xl max-w-md w-full p-8 sm:p-10 shadow-editorial border border-forest/10">
        <div className="text-center mb-7">
          <div className="w-12 h-12 rounded-2xl bg-forest text-gold flex items-center justify-center mx-auto mb-3">
            <Mountain className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl font-bold text-forest">Welcome Back</h1>
          <p className="text-xs text-charcoal-muted mt-1">Sign in to your Jaunpur Soul Guest or Staff account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input required type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" />
          <input required type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" />

          <div className="text-right">
            <Link to="/forgot-password" className="text-xs text-forest hover:underline">Forgot password?</Link>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-xs text-red-700 bg-red-50 p-3 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs text-charcoal-muted mt-6">
          New to Jaunpur Soul? <Link to="/register" className="text-forest font-semibold hover:underline">Create an account</Link>
        </p>

        {/* Demo quick-fill helper */}
        <div className="mt-6 pt-5 border-t border-forest/10">
          <p className="text-[10px] font-bold uppercase tracking-widest text-charcoal-muted mb-2.5 text-center">Demo Quick-Fill Accounts</p>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <button type="button" onClick={() => quickFill('admin@jaunpursoul.com', 'Admin@123')} className="p-2 rounded-xl bg-ivory hover:bg-sand text-forest font-medium">Super Admin</button>
            <button type="button" onClick={() => quickFill('guest@jaunpursoul.com', 'Guest@123')} className="p-2 rounded-xl bg-ivory hover:bg-sand text-forest font-medium">Demo Guest</button>
            <button type="button" onClick={() => quickFill('reception@jaunpursoul.com', 'Staff@123')} className="p-2 rounded-xl bg-ivory hover:bg-sand text-forest font-medium">Receptionist</button>
            <button type="button" onClick={() => quickFill('guide@jaunpursoul.com', 'Staff@123')} className="p-2 rounded-xl bg-ivory hover:bg-sand text-forest font-medium">Trek Guide</button>
            <button type="button" onClick={() => quickFill('housekeeping@jaunpursoul.com', 'Staff@123')} className="p-2 rounded-xl bg-ivory hover:bg-sand text-forest font-medium">Housekeeping</button>
            <button type="button" onClick={() => quickFill('kitchen@jaunpursoul.com', 'Staff@123')} className="p-2 rounded-xl bg-ivory hover:bg-sand text-forest font-medium">Kitchen</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pt-28 pb-16 px-4 flex items-center justify-center bg-ivory">
      <div className="bg-white rounded-3xl max-w-md w-full p-8 sm:p-10 shadow-editorial border border-forest/10">
        <div className="text-center mb-7">
          <h1 className="font-display text-3xl font-bold text-forest">Create Guest Account</h1>
          <p className="text-xs text-charcoal-muted mt-1">Manage bookings, treks, and GST invoices in one place</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="input-field" />
          <input required type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
          <input required type="tel" placeholder="Mobile Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
          <input required type="password" minLength={6} placeholder="Password (min 6 characters)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-field" />
          {error && <p className="text-xs text-red-600 bg-red-50 p-3 rounded-xl">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>
        <p className="text-center text-xs text-charcoal-muted mt-6">
          Already have an account? <Link to="/login" className="text-forest font-semibold hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setResult(data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pt-28 pb-16 px-4 flex items-center justify-center bg-ivory">
      <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-editorial border border-forest/10 space-y-5">
        <h1 className="font-display text-3xl font-bold text-forest text-center">Forgot Password</h1>
        {result ? (
          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl text-xs text-emerald-800 space-y-2">
            <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="w-4 h-4" /> {result.message}</p>
            {result.devResetToken && (
              <p>
                Dev Mode Token: <code className="bg-white px-2 py-0.5 rounded">{result.devResetToken}</code>{' '}
                <Link to={`/reset-password?token=${result.devResetToken}`} className="underline font-bold">Reset Now →</Link>
              </p>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input required type="email" placeholder="Enter your registered email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" />
            <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">{loading ? 'Sending...' : 'Send Reset Link'}</button>
          </form>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [token, setToken] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post('/auth/reset-password', { token, newPassword });
      setMessage(data.message);
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reset password');
    }
  };

  return (
    <div className="min-h-screen pt-28 pb-16 px-4 flex items-center justify-center bg-ivory">
      <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-editorial border border-forest/10 space-y-5">
        <h1 className="font-display text-3xl font-bold text-forest text-center">Set New Password</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input required placeholder="Reset Token" value={token} onChange={(e) => setToken(e.target.value)} className="input-field" />
          <input required type="password" minLength={6} placeholder="New Password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="input-field" />
          {error && <p className="text-xs text-red-600">{error}</p>}
          {message && <p className="text-xs text-emerald-700 font-semibold">{message}</p>}
          <button type="submit" className="btn-primary w-full py-3.5">Update Password</button>
        </form>
      </div>
    </div>
  );
}
