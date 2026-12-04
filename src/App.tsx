import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { I18nProvider } from './context/I18nContext';
import { DirectoryProvider } from './context/DirectoryContext';
import { AuthProvider } from './context/AuthContext';
import { AppDataProvider } from './context/AppDataContext';
import { Layout } from './components/layout/Layout';
import { RequireRole } from './components/auth/RequireRole';
import { HomePage } from './pages/HomePage';
import { PageLoader } from './components/ui/PageLoader';

// Every page except Home is split into its own chunk, so first visits only
// download what they need (the dashboards alone are ~5k lines).
function lazyNamed<T extends Record<string, React.ComponentType<any>>, K extends keyof T>(
  loader: () => Promise<T>,
  name: K,
) {
  return lazy(() => loader().then((m) => ({ default: m[name] })));
}

const ExplorePage = lazyNamed(() => import('./pages/ExplorePage'), 'ExplorePage');
const ServicesPage = lazyNamed(() => import('./pages/ServicesPage'), 'ServicesPage');
const ServiceDetailPage = lazyNamed(() => import('./pages/ServiceDetailPage'), 'ServiceDetailPage');
const AreasPage = lazyNamed(() => import('./pages/AreasPage'), 'AreasPage');
const AreaDetailPage = lazyNamed(() => import('./pages/AreaDetailPage'), 'AreaDetailPage');
const TechnicianProfilePage = lazyNamed(
  () => import('./pages/TechnicianProfilePage'),
  'TechnicianProfilePage',
);
const ShopProfilePage = lazyNamed(() => import('./pages/ShopProfilePage'), 'ShopProfilePage');
const GuidesPage = lazyNamed(() => import('./pages/GuidesPage'), 'GuidesPage');
const GuideDetailPage = lazyNamed(() => import('./pages/GuideDetailPage'), 'GuideDetailPage');
const HowItWorksPage = lazyNamed(() => import('./pages/PricingAndHowItWorksPages'), 'HowItWorksPage');
const PricingPage = lazyNamed(() => import('./pages/PricingAndHowItWorksPages'), 'PricingPage');
const ClaimProfilePage = lazyNamed(() => import('./pages/PartnerPages'), 'ClaimProfilePage');
const JoinTechnicianPage = lazyNamed(() => import('./pages/PartnerPages'), 'JoinTechnicianPage');
const RegisterShopPage = lazyNamed(() => import('./pages/PartnerPages'), 'RegisterShopPage');
const AboutPage = lazyNamed(() => import('./pages/InfoPages'), 'AboutPage');
const ContactPage = lazyNamed(() => import('./pages/InfoPages'), 'ContactPage');
const FaqPage = lazyNamed(() => import('./pages/InfoPages'), 'FaqPage');
const NotFoundPage = lazyNamed(() => import('./pages/LegalPages'), 'NotFoundPage');
const PrivacyPage = lazyNamed(() => import('./pages/LegalPages'), 'PrivacyPage');
const TermsPage = lazyNamed(() => import('./pages/LegalPages'), 'TermsPage');
const WarrantyPolicyPage = lazyNamed(() => import('./pages/LegalPages'), 'WarrantyPolicyPage');
const LoginPage = lazyNamed(() => import('./pages/LoginPage'), 'LoginPage');
const AdminLoginPage = lazyNamed(() => import('./pages/AdminLoginPage'), 'AdminLoginPage');
const CustomerDashboardPage = lazyNamed(
  () => import('./pages/dashboards/CustomerDashboardPage'),
  'CustomerDashboardPage',
);
const TechnicianDashboardPage = lazyNamed(
  () => import('./pages/dashboards/TechnicianDashboardPage'),
  'TechnicianDashboardPage',
);
const ShopDashboardPage = lazyNamed(
  () => import('./pages/dashboards/ShopDashboardPage'),
  'ShopDashboardPage',
);
const AdminDashboardPage = lazyNamed(
  () => import('./pages/dashboards/AdminDashboardPage'),
  'AdminDashboardPage',
);

export default function App() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  return (
    <I18nProvider>
      <AuthProvider>
        <AppDataProvider>
          <DirectoryProvider>
            <BrowserRouter>
              {mapsQuotaExceeded && (
                <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
                  <span>
                    Google Maps Platform quota reached. If you are the app owner, visit{' '}
                    <a
                      href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-semibold text-amber-950 hover:text-amber-800"
                    >
                      maps developer site
                    </a>{' '}
                    for instructions to update your account.
                  </span>
                </div>
              )}
              <Layout>
                <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/explore" element={<ExplorePage />} />
                  <Route path="/services" element={<ServicesPage />} />
                  <Route path="/services/:slug" element={<ServiceDetailPage />} />
                  <Route path="/areas" element={<AreasPage />} />
                  <Route path="/areas/:slug" element={<AreaDetailPage />} />
                  <Route path="/technicians/:id" element={<TechnicianProfilePage />} />
                  <Route path="/shops/:id" element={<ShopProfilePage />} />
                  <Route path="/guides" element={<GuidesPage />} />
                  <Route path="/guides/:slug" element={<GuideDetailPage />} />
                  <Route path="/pricing" element={<PricingPage />} />
                  <Route path="/how-it-works" element={<HowItWorksPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/faq" element={<FaqPage />} />
                  <Route path="/join-technician" element={<JoinTechnicianPage />} />
                  <Route path="/register-shop" element={<RegisterShopPage />} />
                  <Route path="/claim-profile" element={<ClaimProfilePage />} />
                  <Route path="/privacy" element={<PrivacyPage />} />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="/warranty-policy" element={<WarrantyPolicyPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/admin" element={<AdminLoginPage />} />
                  <Route
                    path="/dashboard/customer"
                    element={
                      <RequireRole role="customer">
                        <CustomerDashboardPage />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="/dashboard/technician"
                    element={
                      <RequireRole role="technician">
                        <TechnicianDashboardPage />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="/dashboard/shop"
                    element={
                      <RequireRole role="shop">
                        <ShopDashboardPage />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="/dashboard/admin"
                    element={
                      <RequireRole role="admin">
                        <AdminDashboardPage />
                      </RequireRole>
                    }
                  />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
                </Suspense>
              </Layout>
            </BrowserRouter>
          </DirectoryProvider>
        </AppDataProvider>
      </AuthProvider>
    </I18nProvider>
  );
}
