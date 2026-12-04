import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Home,
  LifeBuoy,
  MapPin,
  MessageSquare,
  Plus,
  PlusCircle,
  Repeat,
  Send,
  ShieldCheck,
  Trash2,
  Wallet,
} from 'lucide-react';
import { DashboardShell, type DashboardNavItem } from '../../components/dashboard/DashboardShell';
import { ProfileEditorCard } from '../../components/dashboard/ProfileEditorCard';
import {
  BookingProgressBar,
  BookingStatusBadge,
  BookingTimeline,
  CalendarExportButtons,
  SectionTabs,
  StatCard,
  getCustomerNextStep,
} from '../../components/dashboard/StatusBadge';
import { DhakaGoogleMap, type DhakaMapMarker } from '../../components/maps/DhakaGoogleMap';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { useDirectory } from '../../context/DirectoryContext';
import { directoryService } from '../../services/directoryService';
import type { Booking, BookingMode, BookingType, PaymentMethod } from '../../types/dashboard';
import { calculateBookingTotals } from '../../utils/bookingEngine';
import { formatBdt } from '../../utils/directoryFilters';

const TONE_CLASSES = {
  action: 'bg-[#2563EB]/8 border-[#2563EB]/35 text-[#0F172A]',
  info: 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A]',
  success: 'bg-[#ECFDF5]/70 border-[#047857]/25 text-[#0F172A]',
  warn: 'bg-amber-50/80 border-amber-200 text-[#0F172A]',
} as const;

export function CustomerDashboardPage() {
  const { user, updateProfile } = useAuth();
  const {
    bookings,
    addresses,
    appliances,
    coupons,
    warrantyClaims,
    tickets,
    platformSettings,
    createBooking,
    approveBookingQuote,
    payBooking,
    cancelBooking,
    sendChatMessage,
    addAddress,
    deleteAddress,
    addAppliance,
    toggleApplianceAmc,
    createWarrantyClaim,
    createSupportTicket,
  } = useAppData();
  const { savedIds, toggleSave, pushToast, directoryVersion } = useDirectory();

  const SERVICES = useMemo(() => directoryService.getServices(), [directoryVersion]);
  const AREAS = useMemo(() => directoryService.getAreas(), [directoryVersion]);
  const TECHNICIANS = useMemo(() => directoryService.getTechnicians(), [directoryVersion]);
  const SHOPS = useMemo(() => directoryService.getShops(), [directoryVersion]);
  const servicesById = useMemo(() => Object.fromEntries(SERVICES.map((s) => [s.id, s])), [SERVICES]);
  const areasById = useMemo(() => Object.fromEntries(AREAS.map((a) => [a.id, a])), [AREAS]);
  const techsById = useMemo(() => Object.fromEntries(TECHNICIANS.map((t) => [t.id, t])), [TECHNICIANS]);
  const shopsById = useMemo(() => Object.fromEntries(SHOPS.map((s) => [s.id, s])), [SHOPS]);

  const customerId = user?.uid ?? 'user-customer';
  const myBookings = useMemo(
    () => bookings.filter((b) => b.customerId === customerId),
    [bookings, customerId],
  );
  const myAddresses = useMemo(
    () => addresses.filter((a) => a.userId === customerId),
    [addresses, customerId],
  );
  const myAppliances = useMemo(
    () => appliances.filter((a) => a.userId === customerId),
    [appliances, customerId],
  );
  const myClaims = useMemo(
    () => warrantyClaims.filter((c) => c.customerId === customerId),
    [warrantyClaims, customerId],
  );
  const myTickets = useMemo(
    () => tickets.filter((t) => t.userId === customerId),
    [tickets, customerId],
  );

  const activeBookings = myBookings.filter(
    (b) => !['COMPLETED', 'PAID', 'REVIEWED', 'CANCELLED'].includes(b.status),
  );
  const completedBookings = myBookings.filter((b) =>
    ['COMPLETED', 'PAID', 'REVIEWED'].includes(b.status),
  );
  const actionRequiredCount = myBookings.filter(
    (b) => b.status === 'QUOTE_SENT' || (b.status === 'COMPLETED' && b.payment.status !== 'paid'),
  ).length;

  const [activeTab, setActiveTab] = useState('overview');
  const [selectedBookingId, setSelectedBookingId] = useState<string>(myBookings[0]?.id ?? '');
  const [requestFilter, setRequestFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [detailTab, setDetailTab] = useState<'status' | 'bill' | 'map'>('status');
  const [homeSubTab, setHomeSubTab] = useState<'appliances' | 'addresses' | 'saved'>('appliances');
  const [helpSubTab, setHelpSubTab] = useState<'wallet' | 'support' | 'settings'>('wallet');
  const [chatInput, setChatInput] = useState('');

  // Booking Wizard state
  const [wizServiceId, setWizServiceId] = useState(SERVICES[0].id);
  const [wizAppliance, setWizAppliance] = useState('Gree 1.5 Ton Inverter AC');
  const [wizProblem, setWizProblem] = useState('');
  const [wizMode, setWizMode] = useState<BookingMode>('auto');
  const [wizType, setWizType] = useState<BookingType>('instant');
  const [wizTechId, setWizTechId] = useState(TECHNICIANS[0].id);
  const [wizAreaId, setWizAreaId] = useState(myAddresses[0]?.areaId ?? 'dhanmondi');
  const [wizAddressLine, setWizAddressLine] = useState(
    myAddresses[0]?.line ?? 'House 22, Road 9/A, Flat 4B, Dhanmondi',
  );
  const [wizCoords, setWizCoords] = useState<{ lat: number; lng: number }>(
    myAddresses[0]
      ? { lat: myAddresses[0].lat, lng: myAddresses[0].lng }
      : { lat: 23.7461, lng: 90.3742 },
  );
  const [showWizMap, setShowWizMap] = useState(false);
  const [wizSchedule, setWizSchedule] = useState('2026-12-01T11:00');
  const [wizPayment, setWizPayment] = useState<PaymentMethod>('bkash');
  const [wizCoupon, setWizCoupon] = useState('');
  const [wizError, setWizError] = useState('');

  // New Address Form
  const [addrLabel, setAddrLabel] = useState('');
  const [addrLine, setAddrLine] = useState('');
  const [addrArea, setAddrArea] = useState('gulshan');
  const [addrCoords, setAddrCoords] = useState({ lat: 23.7925, lng: 90.4078 });

  // New Appliance Form
  const [appType, setAppType] = useState('');
  const [appBrand, setAppBrand] = useState('');
  const [appModel, setAppModel] = useState('');

  // Support / Warranty Form
  const [claimBookingId, setClaimBookingId] = useState(completedBookings[0]?.id ?? '');
  const [claimReason, setClaimReason] = useState('');
  const [ticketCategory, setTicketCategory] = useState<
    'Billing' | 'Service Quality' | 'App Issue' | 'Dispute' | 'Account'
  >('Service Quality');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');

  const selectedBooking: Booking | undefined =
    myBookings.find((b) => b.id === selectedBookingId) ?? myBookings[0];

  const spotlightBooking: Booking | undefined =
    myBookings.find((b) => b.status === 'QUOTE_SENT') ??
    activeBookings[0] ??
    myBookings[0];

  const wizardService = servicesById[wizServiceId] ?? SERVICES[0];
  const matchedCoupon = wizCoupon.trim()
    ? coupons.find((c) => c.code.toUpperCase() === wizCoupon.trim().toUpperCase())
    : null;
  const wizardEstimate = calculateBookingTotals({
    visitFee: wizardService.visitFee,
    labor: Math.max(0, wizardService.basePrice - wizardService.visitFee),
    parts: [],
    coupon: matchedCoupon,
    taxRate: platformSettings.taxRate,
  });

  const navItems: DashboardNavItem[] = [
    {
      id: 'overview',
      label: 'Home',
      subtitle: 'Your live repairs, next steps, and quick actions',
      icon: <Home className="w-4 h-4" />,
    },
    {
      id: 'book',
      label: 'Book Repair',
      subtitle: 'Pick a service, choose a time, and confirm in under a minute',
      icon: <PlusCircle className="w-4 h-4" />,
    },
    {
      id: 'requests',
      label: 'My Bookings',
      subtitle: 'Track technician arrival, approve quotes, and view receipts',
      icon: <ClipboardList className="w-4 h-4" />,
      badge: actionRequiredCount || activeBookings.length,
    },
    {
      id: 'home',
      label: 'My Home',
      subtitle: 'Your appliances, saved Dhaka addresses, and favorite pros',
      icon: <MapPin className="w-4 h-4" />,
    },
    {
      id: 'help',
      label: 'Wallet & Help',
      subtitle: 'Promo codes, free warranty claims, support, and profile',
      icon: <LifeBuoy className="w-4 h-4" />,
    },
  ];

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (wizProblem.trim().length < 8) {
      setWizError('Please briefly describe the problem (at least 8 characters).');
      return;
    }
    if (!wizAddressLine.trim()) {
      setWizError('Please enter your house, road, and flat number.');
      return;
    }
    setWizError('');

    try {
      const created = await createBooking({
        customerId,
        customerName: user?.name ?? 'Customer',
        customerPhone: user?.phone ?? '+8801711223344',
        serviceId: wizServiceId,
        applianceLabel: wizAppliance,
        problem: wizProblem,
        address: {
          label: areasById[wizAreaId]?.name ?? 'Dhaka',
          line: wizAddressLine.trim(),
          areaId: wizAreaId,
          lat: wizCoords.lat,
          lng: wizCoords.lng,
        },
        mode: wizMode,
        type: wizType,
        scheduledAt:
          wizType === 'instant'
            ? new Date(Date.now() + 45 * 60000).toISOString()
            : new Date(wizSchedule).toISOString(),
        technicianId: wizMode === 'direct' ? wizTechId : undefined,
        paymentMethod: wizPayment,
        couponCode: wizCoupon.trim() || undefined,
      });

      setWizProblem('');
      setSelectedBookingId(created.id);
      setDetailTab('status');
      setActiveTab('requests');
      pushToast(`Booking ${created.id} created!`, 'success');
    } catch (err: any) {
      setWizError(err?.message || 'Could not create booking. Please try again.');
    }
  };

  const handleRepeatLastBooking = () => {
    const last = myBookings[0];
    if (!last) {
      setActiveTab('book');
      return;
    }
    setWizServiceId(last.serviceId);
    setWizAppliance(last.applianceLabel);
    setWizProblem(`Repeat service: ${last.problem}`);
    setWizAreaId(last.address.areaId);
    setWizAddressLine(last.address.line);
    setWizCoords({ lat: last.address.lat, lng: last.address.lng });
    setActiveTab('book');
    pushToast('Loaded your last booking details');
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking || !chatInput.trim()) return;
    sendChatMessage(
      selectedBooking.id,
      customerId,
      user?.name ?? 'Customer',
      'customer',
      chatInput,
    );
    setChatInput('');
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrLabel.trim() || !addrLine.trim()) return;
    addAddress({
      userId: customerId,
      label: addrLabel.trim(),
      line: addrLine.trim(),
      areaId: addrArea,
      lat: addrCoords.lat,
      lng: addrCoords.lng,
    });
    setAddrLabel('');
    setAddrLine('');
    pushToast('Dhaka address saved', 'success');
  };

  const handleAddAppliance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!appType.trim() || !appBrand.trim()) return;
    addAppliance({
      userId: customerId,
      type: appType.trim(),
      brand: appBrand.trim(),
      model: appModel.trim() || 'Standard',
      installDate: new Date().toISOString().slice(0, 10),
      lastServiceAt: new Date().toISOString().slice(0, 10),
      nextServiceAt: new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10),
      amcActive: false,
    });
    setAppType('');
    setAppBrand('');
    setAppModel('');
    pushToast('Appliance added', 'success');
  };

  const filteredRequests = myBookings.filter((b) => {
    if (requestFilter === 'active') {
      return !['COMPLETED', 'PAID', 'REVIEWED', 'CANCELLED'].includes(b.status);
    }
    if (requestFilter === 'completed') {
      return ['COMPLETED', 'PAID', 'REVIEWED'].includes(b.status);
    }
    return true;
  });

  const savedExpertsList = useMemo(() => {
    return savedIds
      .map((id) => {
        const tech = techsById[id];
        if (tech)
          return {
            kind: 'technician' as const,
            id: tech.id,
            name: tech.name,
            sub: tech.specialty,
            rating: tech.rating,
            link: `/technicians/${tech.id}`,
          };
        const shop = shopsById[id];
        if (shop)
          return {
            kind: 'shop' as const,
            id: shop.id,
            name: shop.name,
            sub: shop.tagline,
            rating: shop.rating,
            link: `/shops/${shop.slug}`,
          };
        return null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [savedIds]);

  const requestMapMarkers: DhakaMapMarker[] = useMemo(() => {
    if (!selectedBooking) return [];
    const list: DhakaMapMarker[] = [
      {
        id: `addr-${selectedBooking.id}`,
        lat: selectedBooking.address.lat,
        lng: selectedBooking.address.lng,
        title: `${selectedBooking.address.label} (${selectedBooking.id})`,
        subtitle: selectedBooking.address.line,
        tone: 'customer',
      },
    ];
    if (selectedBooking.technicianId) {
      const tech = techsById[selectedBooking.technicianId];
      const tArea = tech ? areasById[tech.primaryAreaId] : undefined;
      if (tech && tArea) {
        list.push({
          id: `tech-${tech.id}`,
          lat: tArea.lat + 0.004,
          lng: tArea.lng - 0.003,
          title: tech.name,
          subtitle: `${tech.specialty} · ${selectedBooking.etaMinutes ? `ETA ${selectedBooking.etaMinutes} min` : 'Assigned'}`,
          tone: 'technician',
        });
      }
    }
    return list;
  }, [selectedBooking]);

  const renderBookingActionButton = (b: Booking) => {
    if (b.status === 'QUOTE_SENT') {
      return (
        <button
          type="button"
          onClick={() => {
            approveBookingQuote(b.id, user?.name ?? 'Customer');
            pushToast(`Approved quote for ${b.id}`, 'success');
          }}
          className="px-4 py-2 rounded-full text-xs font-semibold bg-[#047857] text-white hover:bg-[#065F46]"
        >
          Approve Quote ({formatBdt(b.pricing.total)})
        </button>
      );
    }
    if (b.status === 'COMPLETED' && b.payment.status !== 'paid') {
      return (
        <button
          type="button"
          onClick={() => {
            payBooking(b.id, b.payment.method, user?.name ?? 'Customer');
            pushToast(`Payment recorded for ${b.id}`, 'success');
          }}
          className="px-4 py-2 rounded-full text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
        >
          Pay Now ({formatBdt(b.pricing.total)})
        </button>
      );
    }
    return null;
  };

  return (
    <DashboardShell
      role="customer"
      roleTitle="Customer"
      activeTab={activeTab}
      onTabChange={setActiveTab}
      navItems={navItems}
      onOpenProfile={() => {
        setHelpSubTab('settings');
        setActiveTab('help');
      }}
      headerAction={
        <button
          type="button"
          onClick={() => setActiveTab('book')}
          className="px-4 py-2 rounded-full text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] whitespace-nowrap"
        >
          + Book Technician
        </button>
      }
    >
      {/* 1. HOME / OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Spotlight Card: Current / Next Action */}
          {spotlightBooking ? (
            (() => {
              const tech = spotlightBooking.technicianId
                ? techsById[spotlightBooking.technicianId]
                : undefined;
              const guidance = getCustomerNextStep(spotlightBooking, tech?.name);
              const svc = servicesById[spotlightBooking.serviceId];
              return (
                <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#475569] tabular-nums">
                          {spotlightBooking.id}
                        </span>
                        <BookingStatusBadge status={spotlightBooking.status} />
                      </div>
                      <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] mt-1.5">
                        {svc?.name ?? spotlightBooking.serviceId} — {spotlightBooking.applianceLabel}
                      </h2>
                      <p className="text-xs text-[#475569] mt-0.5">
                        {tech ? `Technician: ${tech.name}` : 'Matching a nearby technician'} ·{' '}
                        {areasById[spotlightBooking.address.areaId]?.name}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {renderBookingActionButton(spotlightBooking)}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBookingId(spotlightBooking.id);
                          setDetailTab('status');
                          setActiveTab('requests');
                        }}
                        className="px-4 py-2 rounded-full text-xs font-semibold border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#0F172A]/40"
                      >
                        Open Details
                      </button>
                    </div>
                  </div>

                  <BookingProgressBar status={spotlightBooking.status} />

                  <div className={`rounded-xl border p-4 ${TONE_CLASSES[guidance.tone]}`}>
                    <p className="text-sm font-bold">{guidance.title}</p>
                    <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                      {guidance.description}
                    </p>
                  </div>
                </section>
              );
            })()
          ) : (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-8 text-center">
              <h2 className="text-lg font-bold text-[#0F172A]">Welcome to HomeFix Dhaka</h2>
              <p className="text-sm text-[#475569] mt-1">
                Need an AC, fridge, plumbing, or electrical repair? Book a verified technician in under a minute.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('book')}
                className="mt-4 px-6 py-2.5 rounded-full text-sm font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
              >
                Book Your First Repair
              </button>
            </div>
          )}

          {/* 3 Simple Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label="Active Bookings"
              value={activeBookings.length}
              hint={
                actionRequiredCount > 0
                  ? `${actionRequiredCount} waiting for your action`
                  : 'All caught up'
              }
              accentClass={actionRequiredCount > 0 ? 'text-[#2563EB]' : 'text-[#0F172A]'}
              actionLabel="View all →"
              onAction={() => setActiveTab('requests')}
            />
            <StatCard
              label="Completed Visits"
              value={completedBookings.length}
              hint="Protected by 15–60 day warranty"
              accentClass="text-[#047857]"
            />
            <StatCard
              label="Wallet Credits"
              value={formatBdt(user?.walletBalance ?? 450)}
              hint={`${coupons.filter((c) => c.isActive).length} promo codes available`}
              actionLabel="Use coupon →"
              onAction={() => {
                setHelpSubTab('wallet');
                setActiveTab('help');
              }}
            />
          </div>

          {/* Recent Bookings List */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">Your Recent Bookings</h2>
                <p className="text-xs text-[#475569]">Click any booking to check status, OTP, or bill</p>
              </div>
              <div className="flex items-center gap-2">
                {myBookings.length > 0 && (
                  <button
                    type="button"
                    onClick={handleRepeatLastBooking}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#E2E8F0] text-[#0F172A] hover:border-[#0F172A]/40"
                  >
                    <Repeat className="w-3.5 h-3.5" aria-hidden="true" />
                    Repeat Last
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTab('requests')}
                  className="text-xs font-semibold text-[#2563EB] hover:underline px-2"
                >
                  See all ({myBookings.length})
                </button>
              </div>
            </div>

            <div className="divide-y divide-[#E2E8F0]">
              {myBookings.slice(0, 4).map((b) => {
                const svc = servicesById[b.serviceId];
                const tech = b.technicianId ? techsById[b.technicianId] : undefined;
                return (
                  <div
                    key={b.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#475569] tabular-nums">{b.id}</span>
                        <BookingStatusBadge status={b.status} />
                      </div>
                      <p className="text-sm font-bold text-[#0F172A] mt-1">
                        {svc?.name ?? b.serviceId} · {b.applianceLabel}
                      </p>
                      <p className="text-xs text-[#475569] mt-0.5">
                        {tech ? tech.name : 'Finding nearby technician'} ·{' '}
                        {areasById[b.address.areaId]?.name ?? b.address.areaId}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <p className="text-sm font-bold text-[#0F172A] tabular-nums">
                        {formatBdt(b.pricing.total)}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBookingId(b.id);
                          setDetailTab('status');
                          setActiveTab('requests');
                        }}
                        className="px-4 py-2 rounded-full text-xs font-semibold border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#0F172A]/40 text-[#0F172A]"
                      >
                        View
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 2. BOOK A REPAIR (CLEAN 3-STEP FLOW) */}
      {activeTab === 'book' && (
        <form onSubmit={handleSubmitBooking} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-5">
            {/* Step 1: What needs fixing */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#2563EB] text-white text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <h2 className="text-base font-bold text-[#0F172A]">What needs fixing?</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="wiz-service" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Service type
                  </label>
                  <select
                    id="wiz-service"
                    value={wizServiceId}
                    onChange={(e) => setWizServiceId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  >
                    {SERVICES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} (Visit {formatBdt(s.visitFee)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="wiz-appliance" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Appliance & brand
                  </label>
                  <input
                    id="wiz-appliance"
                    type="text"
                    value={wizAppliance}
                    onChange={(e) => setWizAppliance(e.target.value)}
                    placeholder="e.g. Gree 1.5 Ton Inverter AC"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="wiz-problem" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  Describe the issue
                </label>
                <textarea
                  id="wiz-problem"
                  rows={2}
                  value={wizProblem}
                  onChange={(e) => setWizProblem(e.target.value)}
                  placeholder="e.g. AC indoor unit is blinking E6 and not cooling..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                />
              </div>
            </section>

            {/* Step 2: How & When */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#2563EB] text-white text-xs font-bold flex items-center justify-center">
                  2
                </span>
                <h2 className="text-base font-bold text-[#0F172A]">Choose technician & time</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setWizMode('auto')}
                  className={`p-3.5 rounded-xl border text-left transition-colors ${
                    wizMode === 'auto'
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0]'
                  }`}
                >
                  <span className="block text-xs font-bold">Auto-assign best nearby pro</span>
                  <span className={`block text-[11px] mt-0.5 ${wizMode === 'auto' ? 'text-white/75' : 'text-[#475569]'}`}>
                    Fastest match from verified Dhaka techs
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setWizMode('direct')}
                  className={`p-3.5 rounded-xl border text-left transition-colors ${
                    wizMode === 'direct'
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0]'
                  }`}
                >
                  <span className="block text-xs font-bold">Pick a specific technician</span>
                  <span className={`block text-[11px] mt-0.5 ${wizMode === 'direct' ? 'text-white/75' : 'text-[#475569]'}`}>
                    Send directly to a pro you choose
                  </span>
                </button>
              </div>

              {wizMode === 'direct' && (
                <div>
                  <label htmlFor="wiz-tech" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Select technician
                  </label>
                  <select
                    id="wiz-tech"
                    value={wizTechId}
                    onChange={(e) => setWizTechId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  >
                    {TECHNICIANS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} — {t.specialty} ({t.rating}★)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setWizType('instant')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                    wizType === 'instant'
                      ? 'bg-[#EEF2F7] text-[#0F172A] border-[#0F172A]/30'
                      : 'bg-white text-[#475569] border-[#E2E8F0]'
                  }`}
                >
                  Right now (~45 min)
                </button>
                <button
                  type="button"
                  onClick={() => setWizType('scheduled')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                    wizType === 'scheduled'
                      ? 'bg-[#EEF2F7] text-[#0F172A] border-[#0F172A]/30'
                      : 'bg-white text-[#475569] border-[#E2E8F0]'
                  }`}
                >
                  Schedule date & time
                </button>
              </div>

              {wizType === 'scheduled' && (
                <div>
                  <label htmlFor="wiz-slot" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Preferred date & time
                  </label>
                  <input
                    id="wiz-slot"
                    type="datetime-local"
                    value={wizSchedule}
                    onChange={(e) => setWizSchedule(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm tabular-nums"
                  />
                </div>
              )}
            </section>

            {/* Step 3: Where */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#2563EB] text-white text-xs font-bold flex items-center justify-center">
                    3
                  </span>
                  <h2 className="text-base font-bold text-[#0F172A]">Your Dhaka address</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowWizMap((v) => !v)}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  {showWizMap ? 'Hide map pin' : 'Adjust map pin'}
                </button>
              </div>

              {myAddresses.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {myAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        setWizAreaId(addr.areaId);
                        setWizAddressLine(addr.line);
                        setWizCoords({ lat: addr.lat, lng: addr.lng });
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                        wizAddressLine === addr.line
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]'
                      }`}
                    >
                      {addr.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="wiz-area" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Area
                  </label>
                  <select
                    id="wiz-area"
                    value={wizAreaId}
                    onChange={(e) => {
                      const nextArea = areasById[e.target.value];
                      setWizAreaId(e.target.value);
                      if (nextArea) setWizCoords({ lat: nextArea.lat, lng: nextArea.lng });
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  >
                    {AREAS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="wiz-address" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    House, Road & Flat
                  </label>
                  <input
                    id="wiz-address"
                    type="text"
                    value={wizAddressLine}
                    onChange={(e) => setWizAddressLine(e.target.value)}
                    placeholder="House 12, Road 4, Flat 3A..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  />
                </div>
              </div>

              {showWizMap && (
                <DhakaGoogleMap
                  center={wizCoords}
                  zoom={14}
                  heightClassName="h-[240px]"
                  pickerMode
                  pickedCoords={wizCoords}
                  onPickCoords={setWizCoords}
                  ariaLabel="Booking address map pin picker"
                />
              )}

              {wizError && (
                <p role="alert" className="text-xs font-semibold text-[#DC2626]">
                  {wizError}
                </p>
              )}
            </section>
          </div>

          {/* Summary Sidebar */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-5 sticky top-24">
            <h3 className="text-base font-bold text-[#0F172A]">Price Summary</h3>
            <div className="space-y-2.5 text-sm border-b border-[#E2E8F0] pb-4 tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#475569]">Visit & Checkup</span>
                <span className="font-semibold">{formatBdt(wizardEstimate.visitFee)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569]">Estimated Base Labor</span>
                <span className="font-semibold">{formatBdt(wizardEstimate.labor)}</span>
              </div>
              {wizardEstimate.discount > 0 && (
                <div className="flex justify-between text-[#047857]">
                  <span>Coupon ({wizardEstimate.couponCode})</span>
                  <span className="font-semibold">-{formatBdt(wizardEstimate.discount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-[#E2E8F0] text-base font-bold">
                <span>Estimated Total</span>
                <span>{formatBdt(wizardEstimate.total)}</span>
              </div>
            </div>

            <div>
              <label htmlFor="wiz-coupon" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Promo Code (try DHAKA150)
              </label>
              <input
                id="wiz-coupon"
                type="text"
                value={wizCoupon}
                onChange={(e) => setWizCoupon(e.target.value)}
                placeholder="DHAKA150"
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm uppercase"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#0F172A] mb-1.5">Payment Method</span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'bkash', label: 'bKash' },
                    { id: 'nagad', label: 'Nagad' },
                    { id: 'cod', label: 'Cash (COD)' },
                    { id: 'card', label: 'Card' },
                  ] as const
                ).map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setWizPayment(pm.id)}
                    className={`py-2 rounded-xl text-xs font-semibold border ${
                      wizPayment === pm.id
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]'
                    }`}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-[11px] text-[#475569] leading-relaxed">
              Includes {wizardService.warrantyDays}-day service warranty. You approve the final quote before repair starts.
            </p>

            <button
              type="submit"
              className="w-full py-3 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors"
            >
              Confirm Booking
            </button>
          </div>
        </form>
      )}

      {/* 3. MY BOOKINGS */}
      {activeTab === 'requests' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Booking Selector List */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E2E8F0] p-4 space-y-3">
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
              {(['all', 'active', 'completed'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setRequestFilter(f)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                    requestFilter === f ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="space-y-2 max-h-[640px] overflow-y-auto">
              {filteredRequests.length === 0 ? (
                <p className="text-xs text-[#475569] py-8 text-center">No bookings in this filter.</p>
              ) : (
                filteredRequests.map((b) => {
                  const svc = servicesById[b.serviceId];
                  const isSel = selectedBooking?.id === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBookingId(b.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                        isSel
                          ? 'bg-[#F8FAFC] border-[#2563EB]'
                          : 'bg-white border-[#E2E8F0] hover:border-[#0F172A]/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#475569] tabular-nums">{b.id}</span>
                        <BookingStatusBadge status={b.status} />
                      </div>
                      <p className="text-sm font-bold text-[#0F172A] mt-1">
                        {svc?.name ?? b.serviceId}
                      </p>
                      <p className="text-xs text-[#475569] truncate">{b.applianceLabel}</p>
                      <div className="flex items-center justify-between mt-2 text-xs">
                        <span className="text-[#475569]">
                          {areasById[b.address.areaId]?.name ?? b.address.areaId}
                        </span>
                        <span className="font-bold text-[#0F172A] tabular-nums">
                          {formatBdt(b.pricing.total)}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Focused Booking Detail Card */}
          <div className="lg:col-span-8">
            {selectedBooking ? (
              (() => {
                const tech = selectedBooking.technicianId
                  ? techsById[selectedBooking.technicianId]
                  : undefined;
                const guidance = getCustomerNextStep(selectedBooking, tech?.name);
                return (
                  <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-5">
                    {/* Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#475569] tabular-nums">
                            {selectedBooking.id}
                          </span>
                          <BookingStatusBadge status={selectedBooking.status} />
                        </div>
                        <h2 className="text-lg font-bold text-[#0F172A] mt-1">
                          {servicesById[selectedBooking.serviceId]?.name} —{' '}
                          {selectedBooking.applianceLabel}
                        </h2>
                        <p className="text-xs text-[#475569] mt-1">{selectedBooking.problem}</p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="text-xl font-bold text-[#0F172A]">
                          {formatBdt(selectedBooking.pricing.total)}
                        </p>
                        <p className="text-xs text-[#475569] uppercase">
                          {selectedBooking.payment.method} · {selectedBooking.payment.status}
                        </p>
                      </div>
                    </div>

                    {/* Visual Progress + Plain English Next Step */}
                    <BookingProgressBar status={selectedBooking.status} />

                    <div className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${TONE_CLASSES[guidance.tone]}`}>
                      <div className="max-w-lg">
                        <p className="text-sm font-bold">{guidance.title}</p>
                        <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                          {guidance.description}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {renderBookingActionButton(selectedBooking)}
                        {['CREATED', 'SEARCHING', 'NO_TECH_FOUND', 'ASSIGNED'].includes(
                          selectedBooking.status,
                        ) && (
                          <button
                            type="button"
                            onClick={() => {
                              cancelBooking(selectedBooking.id, user?.name ?? 'Customer');
                              pushToast(`Cancelled ${selectedBooking.id}`);
                            }}
                            className="px-4 py-2 rounded-full text-xs font-semibold border border-red-200 bg-white text-[#DC2626] hover:bg-red-50"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Clean Sub-Tabs inside Booking Detail */}
                    <SectionTabs
                      value={detailTab}
                      onChange={setDetailTab}
                      tabs={[
                        { id: 'status', label: 'OTP & Progress' },
                        { id: 'bill', label: 'Price Breakdown' },
                        { id: 'map', label: 'Map & Chat' },
                      ]}
                    />

                    {detailTab === 'status' && (
                      <div className="space-y-5">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                          <div>
                            <span className="text-[#475569] block">Start OTP (at arrival)</span>
                            <span className="text-lg font-bold text-[#0F172A] tracking-widest tabular-nums">
                              {selectedBooking.otpStart}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#475569] block">Finish OTP (when fixed)</span>
                            <span className="text-lg font-bold text-[#047857] tracking-widest tabular-nums">
                              {selectedBooking.otpEnd}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#475569] block">Assigned Technician</span>
                            <span className="text-sm font-bold text-[#0F172A]">
                              {tech ? tech.name : 'Matching nearby pro...'}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <h3 className="text-xs font-bold text-[#0F172A]">Step History</h3>
                          <CalendarExportButtons
                            booking={selectedBooking}
                            serviceName={
                              servicesById[selectedBooking.serviceId]?.name ?? 'HomeFix Service'
                            }
                          />
                        </div>
                        <BookingTimeline booking={selectedBooking} />
                      </div>
                    )}

                    {detailTab === 'bill' && (
                      <div className="space-y-3 p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-sm tabular-nums">
                        <div className="flex justify-between">
                          <span className="text-[#475569]">Visit & Checkup Fee</span>
                          <span className="font-medium">{formatBdt(selectedBooking.pricing.visitFee)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#475569]">Labor Charge</span>
                          <span className="font-medium">{formatBdt(selectedBooking.pricing.labor)}</span>
                        </div>
                        {selectedBooking.pricing.parts.map((part) => (
                          <div key={part.id} className="flex justify-between">
                            <span className="text-[#475569]">
                              {part.label} × {part.qty}
                            </span>
                            <span className="font-medium">{formatBdt(part.unitPrice * part.qty)}</span>
                          </div>
                        ))}
                        {selectedBooking.pricing.discount > 0 && (
                          <div className="flex justify-between text-[#047857]">
                            <span>Discount ({selectedBooking.pricing.couponCode})</span>
                            <span>-{formatBdt(selectedBooking.pricing.discount)}</span>
                          </div>
                        )}
                        <div className="flex justify-between font-bold text-base pt-2.5 border-t border-[#E2E8F0]">
                          <span>Total Payable</span>
                          <span>{formatBdt(selectedBooking.pricing.total)}</span>
                        </div>
                      </div>
                    )}

                    {detailTab === 'map' && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                          <h3 className="text-xs font-bold text-[#0F172A] mb-2">
                            Service Location
                          </h3>
                          <DhakaGoogleMap
                            markers={requestMapMarkers}
                            center={{
                              lat: selectedBooking.address.lat,
                              lng: selectedBooking.address.lng,
                            }}
                            zoom={13}
                            heightClassName="h-[240px]"
                            ariaLabel="Live booking map"
                          />
                        </div>

                        <div className="flex flex-col">
                          <h3 className="text-xs font-bold text-[#0F172A] mb-2 flex items-center gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                            Message Technician
                          </h3>
                          <div className="flex-1 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] p-3 space-y-2 h-[196px] overflow-y-auto">
                            {selectedBooking.messages.length === 0 ? (
                              <p className="text-xs text-[#475569]">
                                Send a quick message about entry gate, parking, or symptoms.
                              </p>
                            ) : (
                              selectedBooking.messages.map((m) => (
                                <div
                                  key={m.id}
                                  className={`p-2 rounded-lg text-xs ${
                                    m.senderRole === 'customer'
                                      ? 'bg-[#0F172A] text-white ml-6'
                                      : 'bg-white border border-[#E2E8F0] mr-6'
                                  }`}
                                >
                                  <p className="font-semibold text-[10px] opacity-75">
                                    {m.senderName}
                                  </p>
                                  <p className="mt-0.5">{m.text}</p>
                                </div>
                              ))
                            )}
                          </div>
                          <form onSubmit={handleSendChat} className="mt-2 flex gap-2">
                            <input
                              type="text"
                              value={chatInput}
                              onChange={(e) => setChatInput(e.target.value)}
                              placeholder="Type a message..."
                              aria-label="Message technician"
                              className="flex-1 px-3 py-2 rounded-full border border-[#E2E8F0] bg-white text-xs"
                            />
                            <button
                              type="submit"
                              aria-label="Send message"
                              className="p-2 rounded-full bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>
                          </form>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()
            ) : (
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-8 text-center">
                <p className="text-sm text-[#475569]">Select a booking on the left to view details.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. MY HOME (APPLIANCES + ADDRESSES + SAVED EXPERTS) */}
      {activeTab === 'home' && (
        <div className="space-y-6">
          <SectionTabs
            value={homeSubTab}
            onChange={setHomeSubTab}
            tabs={[
              { id: 'appliances', label: 'My Appliances', badge: myAppliances.length },
              { id: 'addresses', label: 'Saved Addresses', badge: myAddresses.length },
              { id: 'saved', label: 'Saved Experts', badge: savedExpertsList.length },
            ]}
          />

          {homeSubTab === 'appliances' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myAppliances.map((app) => (
                  <div
                    key={app.id}
                    className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-[#475569]">{app.brand}</p>
                        <h3 className="text-base font-bold text-[#0F172A]">{app.type}</h3>
                        <p className="text-xs text-[#475569] mt-0.5">Model: {app.model}</p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          app.amcActive
                            ? 'bg-[#047857]/12 text-[#047857]'
                            : 'bg-[#EEF2F7] text-[#475569]'
                        }`}
                      >
                        {app.amcActive ? 'AMC Active' : 'No AMC'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs tabular-nums bg-[#F8FAFC] rounded-xl p-3 border border-[#E2E8F0]">
                      <div>
                        <span className="text-[#475569] block">Last Serviced</span>
                        <strong className="text-[#0F172A]">{app.lastServiceAt}</strong>
                      </div>
                      <div>
                        <span className="text-[#475569] block">Next Due</span>
                        <strong className="text-[#2563EB]">{app.nextServiceAt}</strong>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          toggleApplianceAmc(app.id);
                          pushToast(
                            app.amcActive
                              ? 'AMC auto-renewal paused'
                              : 'Yearly AMC Care Plan activated!',
                          );
                        }}
                        className="flex-1 py-2 rounded-full text-xs font-semibold border border-[#E2E8F0] hover:border-[#0F172A]/40"
                      >
                        {app.amcActive ? 'Pause AMC' : 'Add Yearly AMC (৳2,400/yr)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setWizAppliance(`${app.brand} ${app.type}`);
                          setActiveTab('book');
                        }}
                        className="px-4 py-2 rounded-full text-xs font-semibold bg-[#2563EB] text-white"
                      >
                        Book Fix
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddAppliance}
                className="bg-white rounded-2xl border border-[#E2E8F0] p-6"
              >
                <h3 className="text-sm font-bold text-[#0F172A] mb-3 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                  Add an Appliance
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={appType}
                    onChange={(e) => setAppType(e.target.value)}
                    placeholder="Type (e.g. Split AC 1.5 Ton)"
                    aria-label="Appliance type"
                    className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  />
                  <input
                    type="text"
                    value={appBrand}
                    onChange={(e) => setAppBrand(e.target.value)}
                    placeholder="Brand (e.g. Samsung, Gree)"
                    aria-label="Appliance brand"
                    className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  />
                  <input
                    type="text"
                    value={appModel}
                    onChange={(e) => setAppModel(e.target.value)}
                    placeholder="Model (optional)"
                    aria-label="Appliance model"
                    className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="mt-4 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#0F172A] text-white hover:bg-[#2563EB]"
                >
                  Save Appliance
                </button>
              </form>
            </div>
          )}

          {homeSubTab === 'addresses' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-3">
                {myAddresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="bg-white rounded-2xl border border-[#E2E8F0] p-4 flex items-start justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0F172A]">{addr.label}</p>
                      <p className="text-xs text-[#475569] mt-0.5">{addr.line}</p>
                      <p className="text-[11px] text-[#047857] mt-1 tabular-nums">
                        {areasById[addr.areaId]?.name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteAddress(addr.id)}
                      aria-label={`Delete ${addr.label}`}
                      className="p-1.5 rounded-full border border-[#E2E8F0] text-[#475569] hover:text-[#DC2626]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddAddress}
                className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4"
              >
                <h2 className="text-base font-bold text-[#0F172A]">Add New Address</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    placeholder="Label (e.g. Gulshan Office)"
                    aria-label="Address label"
                    className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  />
                  <select
                    value={addrArea}
                    aria-label="Address Dhaka area"
                    onChange={(e) => {
                      setAddrArea(e.target.value);
                      const a = areasById[e.target.value];
                      if (a) setAddrCoords({ lat: a.lat, lng: a.lng });
                    }}
                    className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  >
                    {AREAS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  value={addrLine}
                  onChange={(e) => setAddrLine(e.target.value)}
                  placeholder="House, road, apartment number..."
                  aria-label="Street address"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                />
                <DhakaGoogleMap
                  center={addrCoords}
                  zoom={14}
                  heightClassName="h-[220px]"
                  pickerMode
                  pickedCoords={addrCoords}
                  onPickCoords={setAddrCoords}
                  ariaLabel="Pick new address coordinates"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                >
                  Save Address
                </button>
              </form>
            </div>
          )}

          {homeSubTab === 'saved' && (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#0F172A]">Saved Technicians & Shops</h2>
                <Link to="/explore" className="text-xs font-semibold text-[#2563EB] hover:underline">
                  Browse Directory →
                </Link>
              </div>
              {savedExpertsList.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-sm text-[#475569]">
                    You haven’t saved any technicians or shops yet.
                  </p>
                  <Link
                    to="/explore"
                    className="inline-block mt-4 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#2563EB] text-white"
                  >
                    Explore Experts
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {savedExpertsList.map((ex) => (
                    <div
                      key={ex.id}
                      className="p-4 rounded-xl border border-[#E2E8F0] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0F172A] truncate">{ex.name}</p>
                        <p className="text-xs text-[#475569] truncate">
                          {ex.sub} · ★ {ex.rating.toFixed(1)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Link
                          to={ex.link}
                          className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#0F172A] text-white"
                        >
                          Profile
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleSave(ex.id, ex.name)}
                          aria-label={`Remove ${ex.name} from saved`}
                          className="p-1.5 rounded-full border border-[#E2E8F0] text-[#475569] hover:text-[#DC2626]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 5. WALLET & HELP (WALLET + WARRANTY/SUPPORT + SETTINGS) */}
      {activeTab === 'help' && (
        <div className="space-y-6">
          <SectionTabs
            value={helpSubTab}
            onChange={setHelpSubTab}
            tabs={[
              { id: 'wallet', label: 'Wallet & Coupons' },
              { id: 'support', label: 'Warranty & Help' },
              { id: 'settings', label: 'Profile Settings' },
            ]}
          />

          {helpSubTab === 'wallet' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#475569]">
                  <Wallet className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                  HOMEFIX WALLET BALANCE
                </div>
                <p className="text-3xl font-bold text-[#0F172A] tabular-nums">
                  {formatBdt(user?.walletBalance ?? 450)}
                </p>
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-xs font-semibold text-[#0F172A]">Your Referral Code</p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="text-base font-bold tracking-wider text-[#047857]">
                      {user?.referralCode ?? 'TASNIM150'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(user?.referralCode ?? 'TASNIM150').catch(() => {});
                        pushToast('Referral code copied!');
                      }}
                      className="px-3 py-1 rounded-full text-xs font-semibold bg-[#0F172A] text-white"
                    >
                      Copy
                    </button>
                  </div>
                  <p className="text-[11px] text-[#475569] mt-1.5">
                    Share with friends — both get ৳100 credit after their first repair.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-6">
                <h2 className="text-base font-bold text-[#0F172A] mb-4">Available Promo Coupons</h2>
                <div className="space-y-3">
                  {coupons
                    .filter((c) => c.isActive)
                    .map((c) => (
                      <div
                        key={c.id}
                        className="p-4 rounded-xl border border-dashed border-[#2563EB]/50 bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#0F172A]">{c.code}</p>
                          <p className="text-xs text-[#475569]">{c.description}</p>
                          <p className="text-[11px] text-[#475569] mt-0.5 tabular-nums">
                            Min order: {formatBdt(c.minOrder)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setWizCoupon(c.code);
                            setActiveTab('book');
                            pushToast(`Applied ${c.code} to booking form`);
                          }}
                          className="px-4 py-2 rounded-full text-xs font-semibold bg-[#2563EB] text-white"
                        >
                          Use Coupon
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {helpSubTab === 'support' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
                <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                  Claim Free Warranty Revisit
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!claimReason.trim() || !claimBookingId) return;
                    const b = myBookings.find((x) => x.id === claimBookingId);
                    createWarrantyClaim({
                      bookingId: claimBookingId,
                      customerId,
                      customerName: user?.name ?? 'Customer',
                      serviceId: b?.serviceId ?? 'ac-repair',
                      reason: claimReason.trim(),
                    });
                    setClaimReason('');
                    pushToast('Warranty claim submitted', 'success');
                  }}
                  className="space-y-3"
                >
                  <select
                    value={claimBookingId}
                    onChange={(e) => setClaimBookingId(e.target.value)}
                    aria-label="Booking for warranty claim"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  >
                    {myBookings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.id} — {servicesById[b.serviceId]?.name}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    value={claimReason}
                    onChange={(e) => setClaimReason(e.target.value)}
                    placeholder="What issue came back?"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-full text-xs font-semibold bg-[#047857] text-white"
                  >
                    Request Free Revisit
                  </button>
                </form>
                {myClaims.length > 0 && (
                  <div className="space-y-2 pt-3 border-t border-[#E2E8F0]">
                    {myClaims.map((c) => (
                      <div key={c.id} className="p-3 rounded-xl bg-[#F8FAFC] text-xs">
                        <div className="flex justify-between font-semibold">
                          <span>
                            {c.id} ({c.bookingId})
                          </span>
                          <span className="capitalize text-[#047857]">
                            {c.status.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-[#475569] mt-1">{c.reason}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
                <h2 className="text-base font-bold text-[#0F172A]">Need Help? Message Support</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!ticketSubject.trim() || !ticketMessage.trim()) return;
                    createSupportTicket({
                      userId: customerId,
                      userName: user?.name ?? 'Customer',
                      userRole: 'customer',
                      category: ticketCategory,
                      subject: ticketSubject.trim(),
                      message: ticketMessage.trim(),
                    });
                    setTicketSubject('');
                    setTicketMessage('');
                    pushToast('Support ticket sent', 'success');
                  }}
                  className="space-y-3"
                >
                  <select
                    value={ticketCategory}
                    onChange={(e) =>
                      setTicketCategory(
                        e.target.value as
                          | 'Billing'
                          | 'Service Quality'
                          | 'App Issue'
                          | 'Dispute'
                          | 'Account',
                      )
                    }
                    aria-label="Ticket category"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  >
                    <option value="Service Quality">Service Quality</option>
                    <option value="Billing">Billing & Invoice</option>
                    <option value="Dispute">Dispute</option>
                    <option value="App Issue">App Issue</option>
                  </select>
                  <input
                    type="text"
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    placeholder="Short subject"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  />
                  <textarea
                    rows={2}
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    placeholder="How can our support team help?"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-full text-xs font-semibold bg-[#0F172A] text-white"
                  >
                    Send Message
                  </button>
                </form>
                {myTickets.length > 0 && (
                  <div className="space-y-2 pt-3 border-t border-[#E2E8F0]">
                    {myTickets.map((t) => (
                      <div key={t.id} className="p-3 rounded-xl bg-[#F8FAFC] text-xs">
                        <div className="flex justify-between font-semibold">
                          <span>
                            {t.id} · {t.subject}
                          </span>
                          <span className="capitalize text-[#047857]">{t.status}</span>
                        </div>
                        <p className="text-[#475569] mt-1">{t.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {helpSubTab === 'settings' && (
            <ProfileEditorCard
              title="Your Profile & Photo"
              subtitle="Update your name, mobile number, primary Dhaka area, and profile picture."
              initialValues={{
                name: user?.name ?? '',
                phone: user?.phone ?? '',
                areaId: user?.areaId ?? 'gulshan',
                photoUrl: user?.photoUrl ?? '',
              }}
              onSave={async (values) => {
                await updateProfile({
                  name: values.name,
                  phone: values.phone,
                  areaId: values.areaId,
                  photoUrl: values.photoUrl,
                });
                pushToast('Profile updated', 'success');
              }}
            />
          )}
        </div>
      )}
    </DashboardShell>
  );
}
