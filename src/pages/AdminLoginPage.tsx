import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDirectory } from '../context/DirectoryContext';

export function AdminLoginPage() {
  const { user, loginAdmin } = useAuth();
  const { pushToast } = useDirectory();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.role === 'admin') {
      navigate('/dashboard/admin', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Enter your Admin ID / email and password.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const admin = await loginAdmin({ identifier: identifier.trim(), password });
      pushToast(`Signed in as ${admin.name}`, 'success');
      navigate('/dashboard/admin');
    } catch (err: any) {
      setError(err?.message || 'Invalid Admin credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-14">
      <div className="max-w-md w-full bg-[#0F172A] text-white rounded-[24px] p-7 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-[#2563EB] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div>
            <p className="text-[11px] font-semibold text-[#F59E0B] tracking-wide">
              HOMEFIX OPERATIONS CONTROL
            </p>
            <h1 className="text-xl font-bold">Admin Ops Sign In</h1>
          </div>
        </div>

        <p className="text-xs text-white/70 leading-relaxed">
          Restricted portal for the HomeFix platform owner to manage live Dhaka dispatch, approve technicians/shops, set BDT rates, and oversee payouts.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-id" className="block text-xs font-semibold text-white/85 mb-1.5">
              Admin ID or Email
            </label>
            <input
              id="admin-id"
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="admin@homefixdhaka.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/10 text-sm text-white placeholder:text-white/40"
            />
          </div>

          <div>
            <label htmlFor="admin-pw" className="block text-xs font-semibold text-white/85 mb-1.5">
              Password
            </label>
            <input
              id="admin-pw"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/10 text-sm text-white placeholder:text-white/40"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#FCA5A5]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
          >
            <Lock className="w-4 h-4" aria-hidden="true" />
            {submitting ? 'Verifying...' : 'Open Admin Ops Dashboard'}
          </button>
        </form>

        <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-white/65">
          <Link to="/" className="hover:text-white">
            ← Back to HomeFix
          </Link>
          <Link to="/login" className="hover:text-white">
            User Login
          </Link>
        </div>
      </div>
    </div>
  );
}
