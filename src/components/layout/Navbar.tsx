import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Globe, LayoutDashboard, LogIn, LogOut, Menu, X } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../ui/BrandLogo';

export function Navbar() {
  const { lang, toggleLang, t } = useI18n();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { to: '/explore', label: t('navExplore') },
    { to: '/services', label: t('navServices') },
    { to: '/areas', label: t('navAreas') },
    { to: '/guides', label: t('navGuides') },
    { to: '/pricing', label: t('navPricing') },
  ];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header
      className={`sticky top-0 z-40 backdrop-blur-md border-b transition-[background-color,box-shadow,border-color] duration-300 ${
        scrolled
          ? 'bg-white/90 border-[#E2E8F0] shadow-[0_4px_20px_rgba(15,23,42,0.06)]'
          : 'bg-[#F8FAFC]/80 border-transparent'
      }`}
    >
      <div className="hf-container h-16 flex items-center justify-between gap-4">
        <BrandLogo />

        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#475569]"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 transition-colors hover:text-[#0F172A] ${
                  isActive ? 'text-[#0F172A] font-semibold' : ''
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            aria-label={lang === 'en' ? 'Switch to Bangla' : 'Switch to English'}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-[#0F172A] border border-[#E2E8F0] bg-white hover:border-[#0F172A]/35 transition-colors whitespace-nowrap shrink-0"
          >
            <Globe className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
            {lang === 'en' ? 'বাংলা' : 'EN'}
          </button>

          <Link
            to="/join-technician"
            className="hidden md:inline-flex items-center px-4 py-2 rounded-full text-xs font-semibold text-[#0F172A] border border-[#E2E8F0] bg-white hover:border-[#0F172A]/40 transition-colors whitespace-nowrap shrink-0"
          >
            {t('navJoin')}
          </Link>

          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to={`/dashboard/${user.role}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
              >
                <LayoutDashboard className="w-3.5 h-3.5" aria-hidden="true" />
                My Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                title="Sign out"
                className="p-2 rounded-full border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#DC2626]"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              Login
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden p-2 rounded-full border border-[#E2E8F0] bg-white text-[#0F172A]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-4">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2.5 rounded-xl text-sm font-medium ${
                    isActive
                      ? 'bg-[#EEF2F7] text-[#0F172A] font-semibold'
                      : 'text-[#475569] hover:bg-white hover:text-[#0F172A]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            <div className="pt-3 mt-2 border-t border-[#E2E8F0] flex flex-col gap-2">
              {user ? (
                <>
                  <Link
                    to={`/dashboard/${user.role}`}
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-full text-sm font-semibold text-white bg-[#2563EB]"
                  >
                    Open My Dashboard ({user.name})
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-center px-4 py-2.5 rounded-full text-sm font-semibold text-[#DC2626] border border-[#E2E8F0] bg-white"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center px-4 py-2.5 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8]"
                >
                  Login / Create Account
                </Link>
              )}
              <Link
                to="/join-technician"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center px-4 py-2.5 rounded-full text-sm font-semibold text-[#0F172A] border border-[#E2E8F0] bg-white"
              >
                {t('navJoin')}
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
