import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Globe,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import type { UserRole } from '../../types/models';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { useI18n } from '../../context/I18nContext';
import { useDirectory } from '../../context/DirectoryContext';
import { UserAvatar } from './ProfileEditorCard';

export interface DashboardNavItem {
  id: string;
  label: string;
  subtitle?: string;
  icon: React.ReactNode;
  badge?: number | string;
}

interface DashboardShellProps {
  role: UserRole;
  roleTitle: string;
  activeTab: string;
  onTabChange: (tabId: string) => void;
  navItems: DashboardNavItem[];
  headerAction?: React.ReactNode;
  onOpenProfile?: () => void;
  children: React.ReactNode;
}

const ROLE_THEMES: Record<
  UserRole,
  {
    sidebarBg: string;
    sidebarBorder: string;
    sidebarText: string;
    sidebarMuted: string;
    activeItem: string;
    hoverItem: string;
    badgeBg: string;
    rolePill: string;
    darkSidebar: boolean;
  }
> = {
  customer: {
    sidebarBg: 'bg-white',
    sidebarBorder: 'border-[#E2E8F0]',
    sidebarText: 'text-[#0F172A]',
    sidebarMuted: 'text-[#475569]',
    activeItem: 'bg-[#2563EB]/12 text-[#1D4ED8] font-semibold',
    hoverItem: 'hover:bg-[#F8FAFC] hover:text-[#0F172A]',
    badgeBg: 'bg-[#2563EB] text-white',
    rolePill: 'bg-[#2563EB]/12 text-[#1D4ED8]',
    darkSidebar: false,
  },
  technician: {
    sidebarBg: 'bg-white',
    sidebarBorder: 'border-[#E2E8F0]',
    sidebarText: 'text-[#0F172A]',
    sidebarMuted: 'text-[#475569]',
    activeItem: 'bg-[#047857]/12 text-[#047857] font-semibold',
    hoverItem: 'hover:bg-[#F8FAFC] hover:text-[#0F172A]',
    badgeBg: 'bg-[#047857] text-white',
    rolePill: 'bg-[#047857]/12 text-[#047857]',
    darkSidebar: false,
  },
  shop: {
    sidebarBg: 'bg-white',
    sidebarBorder: 'border-[#E2E8F0]',
    sidebarText: 'text-[#0F172A]',
    sidebarMuted: 'text-[#475569]',
    activeItem: 'bg-[#334155]/12 text-[#1E293B] font-semibold',
    hoverItem: 'hover:bg-[#F8FAFC] hover:text-[#0F172A]',
    badgeBg: 'bg-[#334155] text-white',
    rolePill: 'bg-[#334155]/12 text-[#1E293B]',
    darkSidebar: false,
  },
  admin: {
    sidebarBg: 'bg-[#0F172A]',
    sidebarBorder: 'border-white/10',
    sidebarText: 'text-white',
    sidebarMuted: 'text-white/65',
    activeItem: 'bg-[#2563EB] text-white font-semibold',
    hoverItem: 'hover:bg-white/10 hover:text-white',
    badgeBg: 'bg-[#2563EB] text-white',
    rolePill: 'bg-[#0F172A] text-white',
    darkSidebar: true,
  },
};

export function DashboardShell({
  role,
  roleTitle,
  activeTab,
  onTabChange,
  navItems,
  headerAction,
  onOpenProfile,
  children,
}: DashboardShellProps) {
  const { user, logout } = useAuth();
  const { notifications, markNotificationsRead } = useAppData();
  const { lang, toggleLang } = useI18n();
  const { pushToast } = useDirectory();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const theme = ROLE_THEMES[role];
  const roleNotifs = notifications.filter((n) => n.role === role || n.role === 'all');
  const unreadCount = roleNotifs.filter((n) => !n.read).length;
  const activeNav = navItems.find((item) => item.id === activeTab);

  const handleSignOut = async () => {
    await logout();
    pushToast('Signed out');
    navigate(role === 'admin' ? '/admin' : '/');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className={`px-5 h-16 flex items-center justify-between border-b ${theme.sidebarBorder}`}>
        <Link
          to="/"
          className={`text-lg font-bold tracking-tight flex items-center gap-2 ${theme.sidebarText}`}
        >
          <span
            className="inline-block w-2.5 h-2.5 rounded-sm bg-[#2563EB] rotate-45"
            aria-hidden="true"
          />
          HomeFix
        </Link>
        <span
          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
            theme.darkSidebar ? 'bg-white/15 text-white' : theme.rolePill
          }`}
        >
          {roleTitle}
        </span>
      </div>

      <div
        onClick={() => {
          if (onOpenProfile) {
            onOpenProfile();
            setMobileMenuOpen(false);
          }
        }}
        className={`px-4 py-3.5 border-b ${theme.sidebarBorder} flex items-center gap-3 ${
          onOpenProfile ? 'cursor-pointer hover:opacity-85 transition-opacity' : ''
        }`}
      >
        <UserAvatar
          name={user?.name ?? roleTitle}
          photoUrl={user?.photoUrl}
          sizeClass="w-9 h-9 text-xs"
        />
        <div className="min-w-0">
          <p className={`text-xs font-bold truncate ${theme.sidebarText}`}>
            {user?.name ?? roleTitle}
          </p>
          <p className={`text-[11px] truncate mt-0.5 tabular-nums ${theme.sidebarMuted}`}>
            {onOpenProfile ? 'Edit profile & photo' : user?.email || user?.phone}
          </p>
        </div>
      </div>

      <nav aria-label={`${roleTitle} navigation`} className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map((item) => {
          const isActive = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onTabChange(item.id);
                setMobileMenuOpen(false);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm transition-colors text-left ${
                isActive ? theme.activeItem : `${theme.sidebarMuted} ${theme.hoverItem}`
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="shrink-0">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && Number(item.badge) > 0 && (
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums shrink-0 ${
                    isActive && theme.darkSidebar ? 'bg-white text-[#0F172A]' : theme.badgeBg
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className={`p-3 border-t ${theme.sidebarBorder} space-y-1.5`}>
        <Link
          to="/explore"
          className={`w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
            theme.darkSidebar
              ? 'text-white/80 hover:bg-white/10 hover:text-white'
              : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Browse Technicians
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className={`w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
            theme.darkSidebar
              ? 'text-white/70 hover:bg-white/10 hover:text-white'
              : 'text-[#475569] hover:bg-red-50 hover:text-[#DC2626]'
          }`}
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      <aside
        className={`hidden lg:flex lg:flex-col w-60 shrink-0 border-r sticky top-0 h-screen ${theme.sidebarBg} ${theme.sidebarBorder}`}
      >
        {sidebarContent}
      </aside>

      <div className="flex-1 min-w-0 flex flex-col pb-20 lg:pb-0">
        <header className="sticky top-0 z-30 min-h-16 py-2.5 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open dashboard menu"
              className="lg:hidden p-2 rounded-xl border border-[#E2E8F0] text-[#0F172A]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-[#0F172A] truncate leading-tight">
                {activeNav?.label ?? 'Home'}
              </h1>
              {activeNav?.subtitle && (
                <p className="text-xs text-[#475569] truncate mt-0.5">{activeNav.subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerAction && <div>{headerAction}</div>}

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label={`Notifications (${unreadCount} unread)`}
                className="relative p-2 rounded-full border border-[#E2E8F0] bg-white hover:border-[#0F172A]/30 text-[#0F172A]"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#2563EB] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white rounded-2xl border border-[#E2E8F0] shadow-xl p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E2E8F0]">
                    <p className="text-xs font-bold text-[#0F172A]">Updates</p>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => markNotificationsRead(role)}
                        className="text-[11px] font-semibold text-[#2563EB] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto space-y-2">
                    {roleNotifs.length === 0 ? (
                      <p className="text-xs text-[#475569] py-4 text-center">No updates yet.</p>
                    ) : (
                      roleNotifs.slice(0, 8).map((n) => (
                        <div
                          key={n.id}
                          className={`p-2.5 rounded-xl border text-xs ${
                            n.read
                              ? 'bg-white border-[#E2E8F0]/70'
                              : 'bg-[#F8FAFC] border-[#2563EB]/30'
                          }`}
                        >
                          <p className="font-semibold text-[#0F172A]">{n.title}</p>
                          <p className="text-[#475569] mt-0.5 leading-relaxed">{n.body}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleLang}
              aria-label="Toggle language"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-2 rounded-full border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0F172A]"
            >
              <Globe className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
              {lang === 'en' ? 'বাংলা' : 'EN'}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1240px] w-full mx-auto">
          {children}
        </main>
      </div>

      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard navigation"
          className="fixed inset-0 z-50 bg-black/45 flex lg:hidden"
        >
          <div className={`w-72 max-w-[85vw] h-full shadow-2xl relative ${theme.sidebarBg}`}>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className={`absolute top-3.5 right-3.5 p-2 rounded-full ${
                theme.darkSidebar ? 'text-white hover:bg-white/10' : 'text-[#0F172A] hover:bg-[#F8FAFC]'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      <nav
        aria-label="Quick dashboard tabs"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E2E8F0] px-1.5 py-1.5 flex items-center justify-around"
      >
        {navItems.slice(0, 5).map((item) => {
          const isActive = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`relative flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[11px] font-semibold min-w-0 ${
                isActive ? 'text-[#2563EB]' : 'text-[#475569]'
              }`}
            >
              {item.icon}
              <span className="truncate max-w-[64px]">{item.label}</span>
              {item.badge !== undefined && Number(item.badge) > 0 && (
                <span className="absolute top-0 right-1 w-2 h-2 rounded-full bg-[#2563EB]" />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
