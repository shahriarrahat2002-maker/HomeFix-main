import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../../context/I18nContext';
import { useDirectory } from '../../context/DirectoryContext';
import { directoryService } from '../../services/directoryService';
import { BrandLogo } from '../ui/BrandLogo';

export function Footer() {
  const { t } = useI18n();
  const { pushToast } = useDirectory();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    directoryService.recordDemoSubmission('newsletter', { email: cleaned });
    setSubscribed(true);
    setEmail('');
    pushToast('Subscribed to HomeFix Dhaka updates', 'success');
  };

  return (
    <footer className="bg-white border-t border-[#E2E8F0] mt-20">
      <div className="hf-container py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#E2E8F0]">
          <div className="lg:col-span-4 space-y-4">
            <BrandLogo />
            <p className="text-sm text-[#475569] leading-relaxed max-w-sm">
              {t('footerBlurb')}
            </p>
            <p className="text-xs text-[#475569]">
              House 18, Road 27, Dhanmondi, Dhaka 1209 · Support: 8:00 AM – 10:00 PM Daily
            </p>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-[#0F172A] mb-3.5">{t('footerExplore')}</h3>
            <ul className="space-y-2.5 text-sm text-[#475569]">
              <li><Link to="/explore" className="hover:text-[#0F172A]">Find Experts</Link></li>
              <li><Link to="/services" className="hover:text-[#0F172A]">All Services</Link></li>
              <li><Link to="/areas" className="hover:text-[#0F172A]">Dhaka Areas</Link></li>
              <li><Link to="/pricing" className="hover:text-[#0F172A]">Rate Card</Link></li>
              <li><Link to="/guides" className="hover:text-[#0F172A]">Fix Guides</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-[#0F172A] mb-3.5">{t('footerBusiness')}</h3>
            <ul className="space-y-2.5 text-sm text-[#475569]">
              <li><Link to="/join-technician" className="hover:text-[#0F172A]">Join as Technician</Link></li>
              <li><Link to="/register-shop" className="hover:text-[#0F172A]">Register a Shop</Link></li>
              <li><Link to="/claim-profile" className="hover:text-[#0F172A]">Claim a Profile</Link></li>
              <li><Link to="/how-it-works" className="hover:text-[#0F172A]">How It Works</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-4">
            <h3 className="text-sm font-semibold text-[#0F172A] mb-2">
              {t('footerNewsletterTitle')}
            </h3>
            <p className="text-sm text-[#475569] mb-4">{t('footerNewsletterSub')}</p>

            {subscribed ? (
              <div className="rounded-2xl bg-[#ECFDF5] text-[#047857] px-4 py-3 text-sm font-medium">
                You are subscribed. Look out for Dhaka seasonal appliance tips.
              </div>
            ) : (
              <form onSubmit={handleSubscribe} noValidate className="space-y-2">
                <div className="flex flex-col sm:flex-row gap-2">
                  <label htmlFor="footer-newsletter" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="footer-newsletter"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('footerNewsletterPlaceholder')}
                    className="flex-1 px-4 py-2.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#0F172A]"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-full text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#2563EB] transition-colors whitespace-nowrap shrink-0"
                  >
                    {t('footerSubscribe')}
                  </button>
                </div>
                {error && (
                  <p role="alert" className="text-xs text-[#DC2626] pl-2">
                    {error}
                  </p>
                )}
              </form>
            )}

            <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#475569]">
              <Link to="/about" className="hover:text-[#0F172A]">About</Link>
              <Link to="/contact" className="hover:text-[#0F172A]">Contact</Link>
              <Link to="/faq" className="hover:text-[#0F172A]">FAQ</Link>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#475569]">
          <p>© {new Date().getFullYear()} HomeFix Dhaka. {t('footerRights')}</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/privacy" className="hover:text-[#0F172A]">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-[#0F172A]">Terms of Service</Link>
            <Link to="/warranty-policy" className="hover:text-[#0F172A]">Refund & Warranty Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
