import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiLogIn } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      toast.error('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await login({
        email: cleanEmail,
        password,
      });

      const userName = res?.user?.name || cleanEmail.split('@')[0] || 'Solar Owner';
      toast.success(`Welcome back, ${userName}`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err?.message || 'Login failed. Check your email and password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-2xs sm:p-7">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">
          <FiLogIn className="h-3.5 w-3.5" />
          Account Login
        </span>

        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
          Sign in to SolarGuard AI
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Access your personal solar workspace, logs, and bill checks.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-amber-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-amber-600"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-lg border border-amber-400/80 bg-amber-100/85 px-4 py-2.5 text-sm font-semibold text-amber-950 transition-colors hover:bg-amber-200/75 disabled:opacity-60"
          >
            {submitting ? 'Logging in...' : 'Login to Dashboard'}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-stone-100 pt-4 text-xs text-slate-600">
          <Link to="/" className="font-medium text-slate-600 hover:text-slate-900">
            &larr; Home Page
          </Link>
          <Link to="/register" className="font-medium text-amber-900 hover:underline">
            New user? Register here
          </Link>
        </div>
      </div>
    </div>
  );
}