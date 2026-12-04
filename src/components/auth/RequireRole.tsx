import React from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import type { UserRole } from '../../types/models';
import { useAuth } from '../../context/AuthContext';

const ROLE_LABELS: Record<UserRole, string> = {
  customer: 'Customer',
  technician: 'Technician',
  shop: 'Repair Shop',
  admin: 'Admin Ops',
};

export function RequireRole({
  role,
  children,
}: {
  role: UserRole;
  children: React.ReactNode;
}) {
  const { user, authLoading, logout } = useAuth();
  const navigate = useNavigate();

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4 py-16 text-sm text-[#475569]">
        Loading your workspace...
      </div>
    );
  }

  if (!user) {
    if (role === 'admin') {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to={`/login?role=${role}`} replace />;
  }

  if (user.role !== role) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
        <div className="hf-card max-w-md w-full p-7 text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-800 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#0F172A]">Different Account Role</h1>
          <p className="text-sm text-[#475569] mt-2">
            You are signed in as <strong>{user.name}</strong> ({ROLE_LABELS[user.role]}). This
            page belongs to <strong>{ROLE_LABELS[role]}</strong> accounts.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => navigate(`/dashboard/${user.role}`)}
              className="w-full py-3 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors"
            >
              Open My {ROLE_LABELS[user.role]} Dashboard
            </button>
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate(role === 'admin' ? '/admin' : `/login?role=${role}`);
              }}
              className="w-full py-2.5 rounded-full text-sm font-semibold text-[#0F172A] border border-[#E2E8F0]"
            >
              Sign out & sign in as {ROLE_LABELS[role]}
            </button>
            <Link to="/" className="text-xs font-semibold text-[#475569] hover:text-[#0F172A] mt-1">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
