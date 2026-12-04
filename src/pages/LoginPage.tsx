import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  User,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDirectory } from '../context/DirectoryContext';
import { AREAS, SERVICES } from '../data/seedData';
import { isValidBangladeshPhone } from '../utils/directoryFilters';

type PublicRole = 'customer' | 'technician' | 'shop';

const ROLE_OPTIONS: Array<{
  role: PublicRole;
  title: string;
  subtitle: string;
  demoEmail: string;
  icon: React.ReactNode;
}> = [
  {
    role: 'customer',
    title: 'Customer',
    subtitle: 'Book & track home repairs',
    demoEmail: 'tasnim.rahman@dhaka.demo',
    icon: <User className="w-4 h-4 text-[#2563EB]" />,
  },
  {
    role: 'technician',
    title: 'Technician',
    subtitle: 'Accept jobs & earn',
    demoEmail: 'kamrul.ac@homefix.demo',
    icon: <Wrench className="w-4 h-4 text-[#047857]" />,
  },
  {
    role: 'shop',
    title: 'Repair Shop',
    subtitle: 'Manage staff & parts',
    demoEmail: 'ops@dhakacoolair.demo',
    icon: <Building2 className="w-4 h-4 text-[#334155]" />,
  },
];

export function LoginPage() {
  const { user, loginWithCredentials, registerAccount } = useAuth();
  const { pushToast } = useDirectory();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const paramRole = searchParams.get('role');
  const initialRole: PublicRole =
    paramRole === 'technician' || paramRole === 'shop' ? paramRole : 'customer';

  const [mode, setMode] = useState<'login' | 'register'>(
    searchParams.get('mode') === 'register' ? 'register' : 'login',
  );
  const [role, setRole] = useState<PublicRole>(initialRole);

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Register fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [areaId, setAreaId] = useState('dhanmondi');
  const [regPassword, setRegPassword] = useState('');
  const [serviceId, setServiceId] = useState(SERVICES[0]?.id ?? 'ac-repair');
  const [experienceYears, setExperienceYears] = useState('3');
  const [shopName, setShopName] = useState('');
  const [shopAddress, setShopAddress] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(`/dashboard/${user.role}`, { replace: true });
    }
  }, [user, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Enter your email or phone number and password.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const account = await loginWithCredentials({
        identifier: identifier.trim(),
        password,
        role,
      });
      pushToast(`Welcome back, ${account.name}`, 'success');
      navigate(`/dashboard/${account.role}`);
    } catch (err: any) {
      setError(err?.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!isValidBangladeshPhone(phone)) {
      setError('Enter a valid Bangladesh phone number (e.g. 01712345678).');
      return;
    }
    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (role === 'shop' && !shopName.trim()) {
      setError('Please enter your repair shop name.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const account = await registerAccount({
        role,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password: regPassword,
        areaId,
        serviceId: role === 'technician' ? serviceId : undefined,
        experienceYears: role === 'technician' ? experienceYears : undefined,
        shopName: role === 'shop' ? shopName.trim() : undefined,
        shopAddress: role === 'shop' ? shopAddress.trim() : undefined,
      });
      pushToast(`Account created! Welcome, ${account.name}`, 'success');
      navigate(`/dashboard/${account.role}`);
    } catch (err: any) {
      setError(err?.message || 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCredentials = (targetRole: PublicRole) => {
    const opt = ROLE_OPTIONS.find((r) => r.role === targetRole);
    if (!opt) return;
    setRole(targetRole);
    setMode('login');
    setIdentifier(opt.demoEmail);
    setPassword('Demo@1234');
    setError('');
  };

  return (
    <div className="py-10 lg:py-16">
      <div className="hf-container max-w-4xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Context & Quick Demo Credentials */}
          <div className="lg:col-span-5 space-y-5">
            <div>
              <p className="text-xs font-semibold text-[#2563EB] mb-2">HOMEFIX DHAKA ACCOUNT</p>
              <h1 className="text-3xl font-bold text-[#0F172A]">
                {mode === 'login' ? 'Sign in to your account' : 'Create your account'}
              </h1>
              <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                Choose whether you are a Customer, Technician, or Repair Shop. Every account is saved in MongoDB and opens its own dedicated dashboard.
              </p>
            </div>

            <div className="hf-card p-5 space-y-3">
              <p className="text-xs font-bold text-[#0F172A]">Sample Accounts (MongoDB Seeded)</p>
              <p className="text-[11px] text-[#475569]">
                Click any role below to fill its demo email and password (<code className="font-mono">Demo@1234</code>):
              </p>
              <div className="space-y-2">
                {ROLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.role}
                    type="button"
                    onClick={() => fillDemoCredentials(opt.role)}
                    className="w-full text-left p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#2563EB] transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-white border border-[#E2E8F0] flex items-center justify-center shrink-0">
                        {opt.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0F172A]">{opt.title}</p>
                        <p className="text-[11px] text-[#475569] truncate">{opt.demoEmail}</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#2563EB] shrink-0">Fill →</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[#475569] px-1">
              <span>Want to join as a verified pro?</span>
              <Link to="/join-technician" className="font-semibold text-[#2563EB] hover:underline">
                Join as Technician →
              </Link>
            </div>
          </div>

          {/* Right Auth Card */}
          <div className="lg:col-span-7 hf-card p-6 sm:p-8 space-y-6">
            {/* Sign In / Create Account Tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  mode === 'login' ? 'bg-[#0F172A] text-white' : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  mode === 'register'
                    ? 'bg-[#0F172A] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Role Selection */}
            <div>
              <span className="block text-xs font-semibold text-[#0F172A] mb-2">
                1. Select your role
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {ROLE_OPTIONS.map((opt) => {
                  const selected = role === opt.role;
                  return (
                    <button
                      key={opt.role}
                      type="button"
                      onClick={() => {
                        setRole(opt.role);
                        setError('');
                      }}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        selected
                          ? 'bg-[#EEF2F7] border-[#2563EB] text-[#0F172A]'
                          : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        {opt.icon}
                        {selected && <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB]" />}
                      </div>
                      <span className="block text-xs font-bold text-[#0F172A]">{opt.title}</span>
                      <span className="block text-[10px] text-[#475569] leading-tight mt-0.5">
                        {opt.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="login-id" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Email or Mobile Number
                  </label>
                  <input
                    id="login-id"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. tasnim.rahman@dhaka.demo or 01711223344"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="login-pw" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Password
                  </label>
                  <input
                    id="login-pw"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs font-medium text-[#DC2626]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
                >
                  {submitting ? 'Signing in...' : `Sign in as ${ROLE_OPTIONS.find((r) => r.role === role)?.title}`}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-name" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                      Full Name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Tariq Mahmud"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-phone" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                      Mobile Number (BD)
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-email" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-area" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                      Dhaka Area
                    </label>
                    <select
                      id="reg-area"
                      value={areaId}
                      onChange={(e) => setAreaId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                    >
                      {AREAS.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {role === 'technician' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div>
                      <label htmlFor="reg-svc" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        Primary Skill
                      </label>
                      <select
                        id="reg-svc"
                        value={serviceId}
                        onChange={(e) => setServiceId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm"
                      >
                        {SERVICES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="reg-exp" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        Years of Experience
                      </label>
                      <input
                        id="reg-exp"
                        type="number"
                        min={0}
                        max={40}
                        value={experienceYears}
                        onChange={(e) => setExperienceYears(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm tabular-nums"
                      />
                    </div>
                  </div>
                )}

                {role === 'shop' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div>
                      <label htmlFor="reg-shop" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        Repair Shop Name
                      </label>
                      <input
                        id="reg-shop"
                        type="text"
                        value={shopName}
                        onChange={(e) => setShopName(e.target.value)}
                        placeholder="e.g. Dhaka Cool Care"
                        className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-shop-addr" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        Shop Address
                      </label>
                      <input
                        id="reg-shop-addr"
                        type="text"
                        value={shopAddress}
                        onChange={(e) => setShopAddress(e.target.value)}
                        placeholder="Road, Block, Dhaka"
                        className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="reg-pw" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Create Password (min 6 characters)
                  </label>
                  <input
                    id="reg-pw"
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Choose a password"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs font-medium text-[#DC2626]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
                >
                  {submitting
                    ? 'Creating account...'
                    : `Create ${ROLE_OPTIONS.find((r) => r.role === role)?.title} Account`}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
