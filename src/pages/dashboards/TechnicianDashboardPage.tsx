import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BellRing,
  CheckCircle2,
  Clock,
  DollarSign,
  Home,
  Lock,
  MapPin,
  Plus,
  Power,
  Send,
  ShieldCheck,
  Star,
  Wrench,
} from 'lucide-react';
import { DashboardShell, type DashboardNavItem } from '../../components/dashboard/DashboardShell';
import { ProfileEditorCard } from '../../components/dashboard/ProfileEditorCard';
import {
  BookingProgressBar,
  BookingStatusBadge,
  CalendarExportButtons,
  SectionTabs,
  StatCard,
} from '../../components/dashboard/StatusBadge';
import { DhakaGoogleMap, type DhakaMapMarker } from '../../components/maps/DhakaGoogleMap';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { useDirectory } from '../../context/DirectoryContext';
import { directoryService } from '../../services/directoryService';
import type { BookingStatus, QuoteLineItem } from '../../types/dashboard';
import { formatBdt } from '../../utils/directoryFilters';

export function TechnicianDashboardPage() {
  const { user, updateProfile } = useAuth();
  const {
    bookings,
    offers,
    payouts,
    platformSettings,
    techAreaOverrides,
    techPriceOverrides,
    isTechnicianOnline,
    toggleTechOnline,
    acceptOffer,
    declineOffer,
    advanceBookingStatus,
    sendBookingQuote,
    sendChatMessage,
    requestPayout,
    updateTechAreas,
    updateTechPriceOverride,
  } = useAppData();
  const { pushToast, directoryVersion } = useDirectory();

  const SERVICES = useMemo(() => directoryService.getServices(), [directoryVersion]);
  const AREAS = useMemo(() => directoryService.getAreas(), [directoryVersion]);
  const TECHNICIANS = useMemo(() => directoryService.getTechnicians(), [directoryVersion]);
  const REVIEWS = useMemo(() => directoryService.getReviews(), [directoryVersion]);
  const servicesById = useMemo(() => Object.fromEntries(SERVICES.map((s) => [s.id, s])), [SERVICES]);
  const areasById = useMemo(() => Object.fromEntries(AREAS.map((a) => [a.id, a])), [AREAS]);

  const techId = user?.technicianId ?? 'tech-1';
  const techProfile = TECHNICIANS.find((t) => t.id === techId) ?? TECHNICIANS[0];
  const isOnline = isTechnicianOnline(techProfile.id, techProfile.isOnline);
  const myAreaIds = techAreaOverrides[techProfile.id] ?? techProfile.areaIds;

  const myOffers = useMemo(
    () => offers.filter((o) => o.technicianId === techProfile.id && o.status === 'pending'),
    [offers, techProfile.id],
  );
  const myBookings = useMemo(
    () => bookings.filter((b) => b.technicianId === techProfile.id),
    [bookings, techProfile.id],
  );
  const activeJobs = myBookings.filter(
    (b) => !['COMPLETED', 'PAID', 'REVIEWED', 'CANCELLED'].includes(b.status),
  );
  const completedJobs = myBookings.filter((b) =>
    ['COMPLETED', 'PAID', 'REVIEWED'].includes(b.status),
  );
  const myPayouts = payouts.filter((p) => p.payeeId === techProfile.id);
  const myReviews = REVIEWS.filter((r) => r.technicianId === techProfile.id);

  const [activeTab, setActiveTab] = useState('overview');
  const [jobSubTab, setJobSubTab] = useState<'details' | 'quote' | 'chat'>('details');
  const [moreSubTab, setMoreSubTab] = useState<'earnings' | 'schedule' | 'setup' | 'profile'>('earnings');
  const [selectedJobId, setSelectedJobId] = useState<string>(activeJobs[0]?.id ?? myBookings[0]?.id ?? '');
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Active Job Controls
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');
  const [quoteLabor, setQuoteLabor] = useState('900');
  const [partName, setPartName] = useState('');
  const [partPrice, setPartPrice] = useState('');
  const [quoteParts, setQuoteParts] = useState<QuoteLineItem[]>([]);
  const [chatText, setChatText] = useState('');

  // Payout form
  const [payoutAmount, setPayoutAmount] = useState('4500');
  const [payoutMethod, setPayoutMethod] = useState<'bkash' | 'nagad' | 'bank'>('bkash');
  const [payoutAccount, setPayoutAccount] = useState('01712345678');

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const selectedJob =
    activeJobs.find((j) => j.id === selectedJobId) ?? activeJobs[0] ?? myBookings[0];

  const grossEarnings = completedJobs.reduce((sum, j) => sum + j.pricing.total, 0) + 14850;
  const netBalance = Math.round(grossEarnings * (1 - platformSettings.commissionRate / 100));

  const navItems: DashboardNavItem[] = [
    {
      id: 'overview',
      label: 'Today',
      subtitle: 'Your online status, active jobs, and new offers',
      icon: <Home className="w-4 h-4" />,
    },
    {
      id: 'offers',
      label: 'Job Requests',
      subtitle: 'Accept nearby Dhaka repair requests',
      icon: <BellRing className="w-4 h-4" />,
      badge: myOffers.length,
    },
    {
      id: 'active',
      label: 'Active Job',
      subtitle: 'Step-by-step job execution, quote builder, and chat',
      icon: <Wrench className="w-4 h-4" />,
      badge: activeJobs.length,
    },
    {
      id: 'earnings',
      label: 'Earnings & Setup',
      subtitle: 'Payouts, schedule history, service rates, and areas',
      icon: <DollarSign className="w-4 h-4" />,
    },
  ];

  const handleAdvance = (nextStatus: BookingStatus, requiresOtp?: 'start' | 'end') => {
    if (!selectedJob) return;
    if (requiresOtp === 'start' && otpInput.trim() !== selectedJob.otpStart) {
      setOtpError(`Ask customer for the 4-digit Start OTP (Demo: ${selectedJob.otpStart}).`);
      return;
    }
    if (requiresOtp === 'end' && otpInput.trim() !== selectedJob.otpEnd) {
      setOtpError(`Ask customer for the 4-digit Finish OTP (Demo: ${selectedJob.otpEnd}).`);
      return;
    }
    setOtpError('');
    setOtpInput('');
    advanceBookingStatus(selectedJob.id, nextStatus, techProfile.name);
    pushToast(`Job ${selectedJob.id} updated`, 'success');
  };

  const handleSendQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;
    const laborVal = Math.max(0, Number(quoteLabor) || 0);
    sendBookingQuote(selectedJob.id, laborVal, quoteParts, techProfile.name);
    setQuoteParts([]);
    setJobSubTab('details');
    pushToast(`Quote sent to ${selectedJob.customerName}`, 'success');
  };

  const activeJobMarkers: DhakaMapMarker[] = useMemo(() => {
    if (!selectedJob) return [];
    const primaryArea = areasById[techProfile.primaryAreaId];
    const markers: DhakaMapMarker[] = [
      {
        id: `job-${selectedJob.id}`,
        lat: selectedJob.address.lat,
        lng: selectedJob.address.lng,
        title: `${selectedJob.customerName} (${selectedJob.id})`,
        subtitle: selectedJob.address.line,
        meta: `${servicesById[selectedJob.serviceId]?.name} · ${formatBdt(selectedJob.pricing.total)}`,
        tone: 'booking',
      },
    ];
    if (primaryArea) {
      markers.push({
        id: 'tech-self',
        lat: primaryArea.lat,
        lng: primaryArea.lng,
        title: `${techProfile.name} (Your Base)`,
        subtitle: primaryArea.name,
        tone: 'technician',
      });
    }
    return markers;
  }, [selectedJob, techProfile]);

  return (
    <DashboardShell
      role="technician"
      roleTitle="Technician"
      activeTab={activeTab}
      onTabChange={setActiveTab}
      navItems={navItems}
      onOpenProfile={() => {
        setMoreSubTab('profile');
        setActiveTab('earnings');
      }}
      headerAction={
        <button
          type="button"
          onClick={() => {
            toggleTechOnline(techProfile.id, isOnline);
            pushToast(isOnline ? 'You are now Offline' : 'You are now Online for Dhaka jobs');
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
            isOnline
              ? 'bg-[#047857] text-white hover:bg-[#065F46]'
              : 'bg-neutral-200 text-[#0F172A] hover:bg-neutral-300'
          }`}
        >
          <Power className="w-3.5 h-3.5" aria-hidden="true" />
          {isOnline ? 'Online · Receiving Jobs' : 'Offline · Paused'}
        </button>
      }
    >
      {/* 1. TODAY */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <span
                className={`w-3.5 h-3.5 rounded-full ${
                  isOnline ? 'bg-[#047857]' : 'bg-neutral-400'
                }`}
              />
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">
                  {techProfile.name} · {techProfile.tier} Tier
                </h2>
                <p className="text-xs text-[#475569]">
                  {techProfile.specialty} · Covering {myAreaIds.length} Dhaka areas
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                toggleTechOnline(techProfile.id, isOnline);
                pushToast(isOnline ? 'Switched to Offline' : 'Now Online for jobs');
              }}
              className={`px-5 py-2.5 rounded-full text-xs font-semibold ${
                isOnline ? 'bg-[#047857] text-white' : 'bg-[#0F172A] text-white'
              }`}
            >
              {isOnline ? 'Go Offline' : 'Go Online Now'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label="Available Balance"
              value={formatBdt(netBalance)}
              hint={`After ${platformSettings.commissionRate}% platform fee`}
              accentClass="text-[#047857]"
              actionLabel="Withdraw →"
              onAction={() => {
                setMoreSubTab('earnings');
                setActiveTab('earnings');
              }}
            />
            <StatCard
              label="New Job Offers"
              value={myOffers.length}
              hint={myOffers.length > 0 ? 'Tap to accept or decline' : 'No waiting offers'}
              accentClass={myOffers.length > 0 ? 'text-[#2563EB]' : 'text-[#0F172A]'}
              actionLabel="Open queue →"
              onAction={() => setActiveTab('offers')}
            />
            <StatCard
              label="Rating & Jobs"
              value={`${techProfile.rating.toFixed(1)}★`}
              hint={`${techProfile.jobsCompleted + completedJobs.length} completed · ${techProfile.acceptanceRate}% accept`}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-[#0F172A]">Active Jobs ({activeJobs.length})</h3>
                {activeJobs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('active')}
                    className="text-xs font-semibold text-[#047857] hover:underline"
                  >
                    Open Active Console →
                  </button>
                )}
              </div>
              {activeJobs.length === 0 ? (
                <p className="text-xs text-[#475569] py-4">
                  No active jobs right now. Check Job Requests to accept new work.
                </p>
              ) : (
                <div className="space-y-3">
                  {activeJobs.map((job) => (
                    <div
                      key={job.id}
                      className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold tabular-nums">{job.id}</span>
                          <BookingStatusBadge status={job.status} />
                        </div>
                        <p className="text-sm font-bold text-[#0F172A] mt-1">
                          {servicesById[job.serviceId]?.name}
                        </p>
                        <p className="text-xs text-[#475569]">
                          {job.customerName} · {areasById[job.address.areaId]?.name}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedJobId(job.id);
                          setJobSubTab('details');
                          setActiveTab('active');
                        }}
                        className="px-4 py-2 rounded-full text-xs font-semibold bg-[#047857] text-white shrink-0"
                      >
                        Open Job
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6">
              <h3 className="text-sm font-bold text-[#0F172A] mb-3">Recent Customer Reviews</h3>
              <div className="space-y-3">
                {myReviews.slice(0, 3).map((r) => (
                  <div key={r.id} className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#0F172A]">{r.customerName}</span>
                      <span className="inline-flex items-center gap-1 font-bold text-[#0F172A] tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                        {r.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs text-[#475569] mt-1">{r.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. JOB REQUESTS */}
      {activeTab === 'offers' && (
        <div className="space-y-4">
          {myOffers.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center">
              <p className="text-sm font-bold text-[#0F172A]">No pending job requests right now</p>
              <p className="text-xs text-[#475569] mt-1">
                Keep your status Online to receive nearby Dhaka repair requests.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {myOffers.map((offer) => {
                const svc = servicesById[offer.serviceId];
                const area = areasById[offer.areaId];
                const booking = bookings.find((b) => b.id === offer.bookingId);
                const secsLeft = Math.max(
                  0,
                  Math.floor((new Date(offer.expiresAt).getTime() - nowMs) / 1000),
                );
                return (
                  <div
                    key={offer.id}
                    className="bg-white rounded-2xl border-2 border-[#047857]/30 p-6 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#475569] tabular-nums">
                          {offer.bookingId}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold tabular-nums">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          {secsLeft > 0 ? `${secsLeft}s left` : 'Extended'}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-[#0F172A] mt-2">
                        {svc?.name ?? offer.serviceId}
                      </h3>
                      <p className="text-xs text-[#475569] mt-1">
                        {booking?.problem ?? 'Customer requested home repair visit.'}
                      </p>

                      <div className="grid grid-cols-3 gap-2 mt-4 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs tabular-nums">
                        <div>
                          <span className="text-[#475569] block">Area</span>
                          <strong>{area?.name ?? offer.areaId}</strong>
                        </div>
                        <div>
                          <span className="text-[#475569] block">Distance</span>
                          <strong>{offer.distanceKm} km</strong>
                        </div>
                        <div>
                          <span className="text-[#475569] block">Visit Fee</span>
                          <strong className="text-[#047857]">{formatBdt(offer.visitFee)}</strong>
                        </div>
                      </div>

                      <p className="mt-3 text-[11px] text-[#475569] flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        Customer phone & exact flat appear after you accept
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          declineOffer(offer.id);
                          pushToast(`Declined ${offer.bookingId}`);
                        }}
                        className="py-3 rounded-full text-sm font-semibold border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          acceptOffer(offer.id, techProfile.name);
                          setSelectedJobId(offer.bookingId);
                          setJobSubTab('details');
                          setActiveTab('active');
                          pushToast(`Accepted ${offer.bookingId}!`, 'success');
                        }}
                        className="py-3 rounded-full text-sm font-semibold bg-[#047857] text-white hover:bg-[#065F46]"
                      >
                        Accept Job
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3. ACTIVE JOB */}
      {activeTab === 'active' && (
        <div className="space-y-5">
          {selectedJob ? (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-5">
              {/* Top Job Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#475569] tabular-nums">
                      {selectedJob.id}
                    </span>
                    <BookingStatusBadge status={selectedJob.status} />
                  </div>
                  <h2 className="text-lg font-bold text-[#0F172A] mt-1">
                    {servicesById[selectedJob.serviceId]?.name} · {selectedJob.applianceLabel}
                  </h2>
                </div>
                {activeJobs.length > 1 && (
                  <select
                    value={selectedJob.id}
                    aria-label="Switch active job"
                    onChange={(e) => setSelectedJobId(e.target.value)}
                    className="px-3.5 py-2 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold"
                  >
                    {activeJobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.id} ({areasById[j.address.areaId]?.name})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <BookingProgressBar status={selectedJob.status} />

              {/* Single Clear Next Step Box */}
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-3">
                <p className="text-xs font-bold text-[#0F172A]">Current Step</p>
                {['QUOTE_APPROVED', 'IN_PROGRESS'].includes(selectedJob.status) && (
                  <div>
                    <label htmlFor="tech-otp" className="block text-xs text-[#475569] mb-1">
                      {selectedJob.status === 'QUOTE_APPROVED'
                        ? `Ask customer for 4-digit Start OTP (Demo: ${selectedJob.otpStart})`
                        : `Ask customer for 4-digit Finish OTP (Demo: ${selectedJob.otpEnd})`}
                    </label>
                    <input
                      id="tech-otp"
                      type="text"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      placeholder="4-digit OTP"
                      className="w-full sm:w-56 px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-bold tracking-widest tabular-nums"
                    />
                    {otpError && (
                      <p role="alert" className="text-xs text-[#DC2626] mt-1 font-medium">
                        {otpError}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  {selectedJob.status === 'ASSIGNED' && (
                    <button
                      type="button"
                      onClick={() => handleAdvance('EN_ROUTE')}
                      className="px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-[#047857] text-white"
                    >
                      1. I’m On My Way
                    </button>
                  )}
                  {selectedJob.status === 'EN_ROUTE' && (
                    <button
                      type="button"
                      onClick={() => handleAdvance('ARRIVED')}
                      className="px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-[#047857] text-white"
                    >
                      2. I’ve Arrived
                    </button>
                  )}
                  {selectedJob.status === 'ARRIVED' && (
                    <button
                      type="button"
                      onClick={() => handleAdvance('DIAGNOSING')}
                      className="px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-[#047857] text-white"
                    >
                      3. Start Checkup / Diagnosis
                    </button>
                  )}
                  {selectedJob.status === 'DIAGNOSING' && (
                    <button
                      type="button"
                      onClick={() => setJobSubTab('quote')}
                      className="px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-[#2563EB] text-white"
                    >
                      4. Build & Send Price Quote →
                    </button>
                  )}
                  {selectedJob.status === 'QUOTE_SENT' && (
                    <p className="text-xs font-medium text-amber-900 bg-amber-50 px-3.5 py-2 rounded-xl border border-amber-200">
                      Waiting for customer to approve quote ({formatBdt(selectedJob.pricing.total)}).
                    </p>
                  )}
                  {selectedJob.status === 'QUOTE_APPROVED' && (
                    <button
                      type="button"
                      onClick={() => handleAdvance('IN_PROGRESS', 'start')}
                      className="px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-[#047857] text-white"
                    >
                      Verify Start OTP & Begin Repair
                    </button>
                  )}
                  {selectedJob.status === 'IN_PROGRESS' && (
                    <button
                      type="button"
                      onClick={() => handleAdvance('COMPLETED', 'end')}
                      className="px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-[#2563EB] text-white"
                    >
                      Verify Finish OTP & Complete Job
                    </button>
                  )}
                </div>
              </div>

              <SectionTabs
                value={jobSubTab}
                onChange={setJobSubTab}
                tabs={[
                  { id: 'details', label: 'Customer & Map' },
                  { id: 'quote', label: 'Price Quote' },
                  { id: 'chat', label: 'Customer Chat', badge: selectedJob.messages.length },
                ]}
              />

              {jobSubTab === 'details' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                    <div>
                      <span className="text-[#475569] block">Customer</span>
                      <strong className="text-sm text-[#0F172A]">{selectedJob.customerName}</strong>
                      <p className="text-[#047857] font-semibold tabular-nums mt-0.5">
                        {selectedJob.customerPhone}
                      </p>
                    </div>
                    <div>
                      <span className="text-[#475569] block">Exact Address</span>
                      <strong className="text-[#0F172A]">{selectedJob.address.line}</strong>
                      {selectedJob.address.notes && (
                        <p className="text-[#475569] mt-0.5">{selectedJob.address.notes}</p>
                      )}
                    </div>
                  </div>

                  <DhakaGoogleMap
                    markers={activeJobMarkers}
                    center={{ lat: selectedJob.address.lat, lng: selectedJob.address.lng }}
                    zoom={13}
                    heightClassName="h-[260px]"
                    ariaLabel="Active job customer map"
                  />
                </div>
              )}

              {jobSubTab === 'quote' && (
                <form onSubmit={handleSendQuote} className="max-w-lg space-y-4">
                  <div>
                    <label htmlFor="q-labor" className="block text-xs font-semibold text-[#475569] mb-1">
                      Labor Charge (BDT ৳)
                    </label>
                    <input
                      id="q-labor"
                      type="number"
                      min={0}
                      value={quoteLabor}
                      onChange={(e) => setQuoteLabor(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm tabular-nums"
                    />
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#475569]">Spare Parts (optional)</p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={partName}
                        onChange={(e) => setPartName(e.target.value)}
                        placeholder="Part name"
                        aria-label="Part name"
                        className="flex-1 px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs"
                      />
                      <input
                        type="number"
                        value={partPrice}
                        onChange={(e) => setPartPrice(e.target.value)}
                        placeholder="৳"
                        aria-label="Part price"
                        className="w-24 px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!partName.trim() || !Number(partPrice)) return;
                          setQuoteParts((prev) => [
                            ...prev,
                            {
                              id: `qp-${Date.now()}`,
                              label: partName.trim(),
                              kind: 'part',
                              qty: 1,
                              unitPrice: Number(partPrice),
                            },
                          ]);
                          setPartName('');
                          setPartPrice('');
                        }}
                        aria-label="Add part to quote"
                        className="p-2 rounded-xl bg-[#0F172A] text-white"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    {quoteParts.map((p) => (
                      <div
                        key={p.id}
                        className="flex justify-between text-xs px-3 py-2 bg-[#F8FAFC] rounded-lg tabular-nums"
                      >
                        <span>{p.label}</span>
                        <strong>{formatBdt(p.unitPrice)}</strong>
                      </div>
                    ))}
                  </div>

                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-full text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                  >
                    Send Quote to Customer
                  </button>
                </form>
              )}

              {jobSubTab === 'chat' && (
                <div className="max-w-lg space-y-3">
                  <div className="bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] p-3 space-y-2 h-56 overflow-y-auto">
                    {selectedJob.messages.length === 0 ? (
                      <p className="text-xs text-[#475569]">No messages yet.</p>
                    ) : (
                      selectedJob.messages.map((m) => (
                        <div
                          key={m.id}
                          className={`p-2.5 rounded-lg text-xs ${
                            m.senderRole === 'technician'
                              ? 'bg-[#047857] text-white ml-8'
                              : 'bg-white border border-[#E2E8F0] mr-8'
                          }`}
                        >
                          <p className="text-[10px] opacity-75 font-semibold">{m.senderName}</p>
                          <p className="mt-0.5">{m.text}</p>
                        </div>
                      ))
                    )}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!chatText.trim()) return;
                      sendChatMessage(
                        selectedJob.id,
                        user?.uid ?? 'user-tech-1',
                        techProfile.name,
                        'technician',
                        chatText,
                      );
                      setChatText('');
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={chatText}
                      onChange={(e) => setChatText(e.target.value)}
                      placeholder="Update customer on ETA or parts..."
                      className="flex-1 px-3.5 py-2 rounded-full border border-[#E2E8F0] text-xs"
                    />
                    <button
                      type="submit"
                      aria-label="Send message to customer"
                      className="p-2.5 rounded-full bg-[#047857] text-white"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center">
              <p className="text-sm text-[#475569]">Accept a job request to manage it here.</p>
            </div>
          )}
        </div>
      )}

      {/* 4. EARNINGS, SCHEDULE & SETUP */}
      {activeTab === 'earnings' && (
        <div className="space-y-6">
          <SectionTabs
            value={moreSubTab}
            onChange={setMoreSubTab}
            tabs={[
              { id: 'earnings', label: 'Earnings & Withdraw' },
              { id: 'schedule', label: 'Schedule & History', badge: myBookings.length },
              { id: 'setup', label: 'My Rates & Areas' },
              { id: 'profile', label: 'Profile & Photo' },
            ]}
          />

          {moreSubTab === 'earnings' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = Number(payoutAmount);
                  if (!amt || amt < 500) return;
                  requestPayout({
                    payeeId: techProfile.id,
                    payeeName: techProfile.name,
                    payeeType: 'technician',
                    period: 'On-Demand Settlement',
                    amount: amt,
                    method: payoutMethod,
                    accountMask: payoutAccount,
                  });
                  pushToast(`Withdrawal of ${formatBdt(amt)} requested`, 'success');
                }}
                className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4"
              >
                <h2 className="text-base font-bold text-[#0F172A]">Withdraw Earnings</h2>
                <p className="text-xs text-[#475569]">
                  Available balance:{' '}
                  <strong className="text-[#047857] tabular-nums">{formatBdt(netBalance)}</strong>
                </p>
                <div>
                  <label htmlFor="po-amt" className="block text-xs font-semibold mb-1">
                    Amount (min ৳500)
                  </label>
                  <input
                    id="po-amt"
                    type="number"
                    min={500}
                    value={payoutAmount}
                    onChange={(e) => setPayoutAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="po-method" className="block text-xs font-semibold mb-1">
                    Payout Method
                  </label>
                  <select
                    id="po-method"
                    value={payoutMethod}
                    onChange={(e) => setPayoutMethod(e.target.value as 'bkash' | 'nagad' | 'bank')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  >
                    <option value="bkash">bKash Personal/Agent</option>
                    <option value="nagad">Nagad</option>
                    <option value="bank">Bank Account</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="po-acc" className="block text-xs font-semibold mb-1">
                    Account Number
                  </label>
                  <input
                    id="po-acc"
                    type="text"
                    value={payoutAccount}
                    onChange={(e) => setPayoutAccount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full text-xs font-semibold bg-[#047857] text-white"
                >
                  Request Withdrawal
                </button>
              </form>

              <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-6">
                <h2 className="text-base font-bold text-[#0F172A] mb-4">Payout History</h2>
                <div className="divide-y divide-[#E2E8F0]">
                  {myPayouts.map((p) => (
                    <div key={p.id} className="py-3.5 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="font-bold text-[#0F172A]">
                          {p.id} · {p.period}
                        </p>
                        <p className="text-[#475569] uppercase">
                          {p.method} · {p.accountMask}
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="font-bold text-sm text-[#0F172A]">{formatBdt(p.amount)}</p>
                        <span
                          className={`text-[11px] font-semibold capitalize ${
                            p.status === 'paid' ? 'text-[#047857]' : 'text-amber-700'
                          }`}
                        >
                          {p.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {moreSubTab === 'schedule' && (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6">
              <h2 className="text-base font-bold text-[#0F172A] mb-4">Job Schedule & History</h2>
              <div className="divide-y divide-[#E2E8F0]">
                {myBookings.map((b) => (
                  <div
                    key={b.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold tabular-nums">{b.id}</span>
                        <BookingStatusBadge status={b.status} />
                      </div>
                      <p className="text-sm font-bold text-[#0F172A] mt-1">
                        {servicesById[b.serviceId]?.name} · {b.customerName}
                      </p>
                      <p className="text-xs text-[#475569] tabular-nums">
                        {new Date(b.scheduledAt).toLocaleString('en-GB', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}{' '}
                        · {areasById[b.address.areaId]?.name}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold tabular-nums">
                        {formatBdt(b.pricing.total)}
                      </span>
                      <CalendarExportButtons
                        booking={b}
                        serviceName={servicesById[b.serviceId]?.name ?? 'HomeFix Job'}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {moreSubTab === 'setup' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
                <h2 className="text-base font-bold text-[#0F172A]">Your Service Rates</h2>
                <div className="space-y-3">
                  {techProfile.serviceIds.map((svcId) => {
                    const svc = servicesById[svcId];
                    if (!svc) return null;
                    const currentPrice =
                      techPriceOverrides[techProfile.id]?.[svcId] ??
                      techProfile.priceOverrides[svcId] ??
                      svc.basePrice;
                    return (
                      <div
                        key={svcId}
                        className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-xs font-bold text-[#0F172A]">{svc.name}</p>
                          <p className="text-[11px] text-[#475569] tabular-nums">
                            Allowed: {formatBdt(svc.minPrice)} – {formatBdt(svc.maxPrice)}
                          </p>
                        </div>
                        <input
                          type="number"
                          min={svc.minPrice}
                          max={svc.maxPrice}
                          value={currentPrice}
                          aria-label={`Price for ${svc.name}`}
                          onChange={(e) => {
                            const val = Math.min(
                              svc.maxPrice,
                              Math.max(svc.minPrice, Number(e.target.value) || svc.minPrice),
                            );
                            updateTechPriceOverride(techProfile.id, svcId, val);
                          }}
                          className="w-28 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-bold text-right tabular-nums"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-5">
                <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6">
                  <h2 className="text-base font-bold text-[#0F172A] mb-3 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                    Dhaka Areas You Serve ({myAreaIds.length})
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {AREAS.map((area) => {
                      const selected = myAreaIds.includes(area.id);
                      return (
                        <button
                          key={area.id}
                          type="button"
                          onClick={() => {
                            const next = selected
                              ? myAreaIds.filter((id) => id !== area.id)
                              : [...myAreaIds, area.id];
                            if (next.length > 0) updateTechAreas(techProfile.id, next);
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                            selected
                              ? 'bg-[#047857] text-white border-[#047857]'
                              : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]'
                          }`}
                        >
                          {area.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-2.5">
                  <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                    Verification & Badges
                  </h2>
                  <p className="text-xs text-[#047857] font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    NID Verified · Police Cleared · Skill Tested
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {techProfile.badges.map((badge) => (
                      <span
                        key={badge}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EEF2F7] text-xs font-semibold text-[#0F172A]"
                      >
                        <Award className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                        {badge}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {moreSubTab === 'profile' && (
            <ProfileEditorCard
              title="Technician Name & Profile Photo"
              subtitle="Updates your account and public Dhaka technician listing."
              initialValues={{
                name: user?.name ?? techProfile.name,
                phone: user?.phone ?? '',
                areaId: user?.areaId ?? techProfile.primaryAreaId,
                photoUrl: user?.photoUrl ?? techProfile.photoUrl ?? '',
              }}
              onSave={async (values) => {
                await updateProfile({
                  name: values.name,
                  phone: values.phone,
                  areaId: values.areaId,
                  photoUrl: values.photoUrl,
                });
                pushToast('Technician profile updated', 'success');
              }}
            />
          )}
        </div>
      )}
    </DashboardShell>
  );
}
