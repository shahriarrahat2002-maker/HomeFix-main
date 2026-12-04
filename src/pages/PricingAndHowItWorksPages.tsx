import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Search, ShieldCheck, Smartphone, Zap } from 'lucide-react';
import { directoryService } from '../services/directoryService';
import { useI18n } from '../context/I18nContext';
import { useDirectory } from '../context/DirectoryContext';
import { formatBDT } from '../utils/directoryFilters';

export function PricingPage() {
  const { lang } = useI18n();
  const { openQuickBook } = useDirectory();
  const services = directoryService.getServices();
  const [query, setQuery] = useState('');

  const filtered = services.filter((s) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.nameBn.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="py-10 lg:py-14">
      <div className="hf-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#2563EB] mb-2">TRANSPARENT BDT PRICING</p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A]">
              Dhaka Service Rate Card
            </h1>
            <p className="text-sm sm:text-base text-[#475569] mt-2 leading-relaxed">
              Every verified technician and shop on HomeFix stays inside these approved Dhaka price ranges. Visit fees are adjusted into your bill when you proceed with the repair.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="w-4 h-4 text-[#475569] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search service rate..."
              aria-label="Search service rate card"
              className="w-full pl-10 pr-4 py-2.5 rounded-full border border-[#E2E8F0] bg-white text-sm"
            />
          </div>
        </div>

        <div className="mt-8 hf-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                  <th className="py-3.5 px-5">Service</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4 text-right">Visit Fee</th>
                  <th className="py-3.5 px-4 text-right">Approved Range</th>
                  <th className="py-3.5 px-4 text-right">Warranty</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm tabular-nums">
                {filtered.map((svc) => (
                  <tr key={svc.id} className="hover:bg-[#F8FAFC]/70 transition-colors">
                    <td className="py-4 px-5 font-semibold text-[#0F172A]">
                      <Link to={`/services/${svc.slug}`} className="hover:text-[#2563EB]">
                        {lang === 'bn' ? svc.nameBn : svc.name}
                      </Link>
                    </td>
                    <td className="py-4 px-4 text-xs text-[#475569]">{svc.category}</td>
                    <td className="py-4 px-4 text-right font-medium text-[#0F172A]">
                      {formatBDT(svc.visitFee)}
                    </td>
                    <td className="py-4 px-4 text-right font-semibold text-[#0F172A]">
                      {formatBDT(svc.minPrice)} – {formatBDT(svc.maxPrice)}
                    </td>
                    <td className="py-4 px-4 text-right text-xs font-semibold text-[#047857]">
                      {svc.warrantyDays} days
                    </td>
                    <td className="py-4 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => openQuickBook({ mode: 'auto', serviceId: svc.id })}
                        className="px-4 py-1.5 rounded-full text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#2563EB] transition-colors whitespace-nowrap"
                      >
                        Book
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HowItWorksPage() {
  const { openQuickBook } = useDirectory();

  return (
    <div className="py-10 lg:py-14">
      <div className="hf-container max-w-4xl">
        <p className="text-xs font-semibold text-[#2563EB] mb-2">HOW HOMEFIX WORKS</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A]">
          Two reliable ways to book verified Dhaka technicians
        </h1>
        <p className="text-base text-[#475569] mt-3 leading-relaxed">
          Whether you want to hand-pick a specific specialist from our directory or let HomeFix dispatch the closest verified technician immediately, every booking follows the same transparent, OTP-protected workflow.
        </p>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="hf-card p-7">
            <div className="w-11 h-11 rounded-2xl bg-[#EEF2F7] text-[#2563EB] flex items-center justify-center mb-4">
              <Smartphone className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-[#0F172A]">1. Direct Booking</h2>
            <p className="text-sm text-[#475569] mt-2 leading-relaxed">
              Browse profiles, read verified Dhaka reviews, compare up to 3 technicians, and send your request directly to the person or repair shop you trust. If they are busy, we suggest similar nearby pros or let you switch to auto-dispatch in one tap.
            </p>
            <Link
              to="/explore"
              className="mt-5 inline-flex text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
            >
              Browse verified experts →
            </Link>
          </div>

          <div className="hf-card p-7">
            <div className="w-11 h-11 rounded-2xl bg-[#ECFDF5] text-[#047857] flex items-center justify-center mb-4">
              <Zap className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-[#0F172A]">2. Instant Auto-Dispatch</h2>
            <p className="text-sm text-[#475569] mt-2 leading-relaxed">
              Describe your issue once without picking a name. HomeFix scores online, verified technicians near your Dhaka area by proximity, rating, and reliability, offering your job in fast 60–90 second waves until the first pro accepts.
            </p>
            <button
              type="button"
              onClick={() => openQuickBook({ mode: 'auto' })}
              className="mt-5 inline-flex text-sm font-semibold text-[#047857] hover:underline"
            >
              Try Instant Dispatch →
            </button>
          </div>
        </div>

        <section className="mt-12 hf-card p-7 sm:p-9 space-y-5">
          <h2 className="text-2xl font-bold text-[#0F172A]">On-site protection at every step</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
            {[
              {
                title: 'Masked contact before acceptance',
                desc: 'Your exact flat address and mobile number are shared only after a verified technician accepts the job.',
              },
              {
                title: 'Start & Finish OTP handshake',
                desc: 'Share a 4-digit Start OTP when the technician arrives and a Finish OTP only when you confirm the repair works.',
              },
              {
                title: 'In-app itemized quote approval',
                desc: 'After diagnosis, review labor and spare-parts costs clearly in BDT before any repair starts.',
              },
              {
                title: '15–60 day HomeFix Warranty',
                desc: 'Every completed booking generates a numbered invoice and warranty coverage for free revisits if the same issue returns.',
              },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#047857] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="font-semibold text-[#0F172A]">{item.title}</h3>
                  <p className="text-[#475569] mt-1 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#047857]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              Backed by HomeFix Dhaka Trust & Safety
            </div>
            <Link
              to="/warranty-policy"
              className="text-xs font-semibold text-[#0F172A] underline underline-offset-2 hover:text-[#2563EB]"
            >
              Read full Refund & Warranty Policy
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
