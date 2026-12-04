import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { CompareBar } from '../ui/CompareBar';
import { QuickBookModal } from '../ui/QuickBookModal';
import { ToastContainer } from '../ui/ToastContainer';

export function Layout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const isDashboard = pathname.startsWith('/dashboard/');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  if (isDashboard) {
    return (
      <>
        {children}
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <CompareBar />
      <QuickBookModal />
      <ToastContainer />
    </div>
  );
}
