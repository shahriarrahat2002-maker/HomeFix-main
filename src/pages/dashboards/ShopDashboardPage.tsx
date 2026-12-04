import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Home,
  Minus,
  Plus,
  Star,
  UserPlus,
  Users,
} from 'lucide-react';
import { DashboardShell, type DashboardNavItem } from '../../components/dashboard/DashboardShell';
import { ProfileEditorCard } from '../../components/dashboard/ProfileEditorCard';
import {
  BookingStatusBadge,
  SectionTabs,
  StatCard,
} from '../../components/dashboard/StatusBadge';
import { DhakaGoogleMap, type DhakaMapMarker } from '../../components/maps/DhakaGoogleMap';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { useDirectory } from '../../context/DirectoryContext';
import { directoryService } from '../../services/directoryService';
import { formatBdt } from '../../utils/directoryFilters';

export function ShopDashboardPage() {
  const { user, updateProfile } = useAuth();
  const {
    bookings,
    payouts,
    shopParts,
    shopExtraStaff,
    reviewReplies,
    platformSettings,
    isTechnicianOnline,
    assignShopJobToStaff,
    updateShopPartStock,
    addShopPart,
    addShopStaffMember,
    toggleShopStaffActive,
    requestPayout,
    replyToReview,
  } = useAppData();
  const { pushToast, directoryVersion } = useDirectory();

  const SERVICES = useMemo(() => directoryService.getServices(), [directoryVersion]);
  const AREAS = useMemo(() => directoryService.getAreas(), [directoryVersion]);
  const SHOPS = useMemo(() => directoryService.getShops(), [directoryVersion]);
  const TECHNICIANS = useMemo(() => directoryService.getTechnicians(), [directoryVersion]);
  const REVIEWS = useMemo(() => directoryService.getReviews(), [directoryVersion]);
  const servicesById = useMemo(() => Object.fromEntries(SERVICES.map((s) => [s.id, s])), [SERVICES]);
  const areasById = useMemo(() => Object.fromEntries(AREAS.map((a) => [a.id, a])), [AREAS]);

  const shopId = user?.shopId ?? 'shop-1';
  const shop = SHOPS.find((s) => s.id === shopId) ?? SHOPS[0];
  const baseStaff = TECHNICIANS.filter((t) => shop.staffIds.includes(t.id) || t.shopId === shop.id);
  const extraStaff = shopExtraStaff[shop.id] ?? [];

  const shopBookings = useMemo(
    () =>
      bookings.filter(
        (b) =>
          b.shopId === shop.id ||
          (b.technicianId && baseStaff.some((s) => s.id === b.technicianId)),
      ),
    [bookings, shop.id, baseStaff],
  );

  const incomingRequests = shopBookings.filter(
    (b) => (b.status === 'SEARCHING' || b.status === 'CREATED') && !b.technicianId,
  );
  const liveJobs = shopBookings.filter(
    (b) =>
      b.technicianId &&
      !['COMPLETED', 'PAID', 'REVIEWED', 'CANCELLED'].includes(b.status),
  );
  const completedJobs = shopBookings.filter((b) =>
    ['COMPLETED', 'PAID', 'REVIEWED'].includes(b.status),
  );
  const myParts = shopParts.filter((p) => p.shopId === shop.id);
  const myPayouts = payouts.filter((p) => p.payeeId === shop.id);
  const shopReviews = REVIEWS.filter(
    (r) => r.shopId === shop.id || (r.technicianId && baseStaff.some((s) => s.id === r.technicianId)),
  );

  const [activeTab, setActiveTab] = useState('overview');
  const [teamSubTab, setTeamSubTab] = useState<'staff' | 'parts' | 'profile'>('staff');
  const [selectedStaffByBooking, setSelectedStaffByBooking] = useState<Record<string, string>>({});

  // Invite Staff Form
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffSpec, setNewStaffSpec] = useState('AC Repair & Gas Refill');

  // Add Part Form
  const [partName, setPartName] = useState('');
  const [partSku, setPartSku] = useState('');
  const [partPrice, setPartPrice] = useState('');
  const [partStock, setPartStock] = useState('10');

  // Payout & Review Reply
  const [payoutAmt, setPayoutAmt] = useState('15000');
  const [payoutMethod, setPayoutMethod] = useState<'bkash' | 'nagad' | 'bank'>('bank');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const shopRevenue = completedJobs.reduce((sum, b) => sum + b.pricing.total, 0) + 48600;

  const navItems: DashboardNavItem[] = [
    {
      id: 'overview',
      label: 'Overview & Queue',
      subtitle: 'Assign incoming shop requests and check staff status',
      icon: <Home className="w-4 h-4" />,
      badge: incomingRequests.length,
    },
    {
      id: 'live',
      label: 'Live Jobs & Map',
      subtitle: 'Track active team visits across Dhaka',
      icon: <ClipboardList className="w-4 h-4" />,
      badge: liveJobs.length,
    },
    {
      id: 'team',
      label: 'Team & Parts',
      subtitle: 'Manage staff technicians and spare parts stock',
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: 'finance',
      label: 'Earnings & Reviews',
      subtitle: 'Request payouts and reply to customer feedback',
      icon: <DollarSign className="w-4 h-4" />,
    },
  ];

  const liveMapMarkers: DhakaMapMarker[] = useMemo(() => {
    const hqArea = areasById[shop.primaryAreaId];
    const markers: DhakaMapMarker[] = [];
    if (hqArea) {
      markers.push({
        id: `hq-${shop.id}`,
        lat: hqArea.lat,
        lng: hqArea.lng,
        title: `${shop.name} (Shop HQ)`,
        subtitle: shop.address,
        tone: 'shop',
      });
    }
    shopBookings
      .filter((b) => !['COMPLETED', 'PAID', 'REVIEWED', 'CANCELLED'].includes(b.status))
      .forEach((b) => {
        const assignedTech = baseStaff.find((s) => s.id === b.technicianId);
        markers.push({
          id: `sb-${b.id}`,
          lat: b.address.lat,
          lng: b.address.lng,
          title: `${b.id} · ${servicesById[b.serviceId]?.name ?? b.serviceId}`,
          subtitle: assignedTech ? `Assigned to ${assignedTech.name}` : 'Unassigned shop request',
          meta: `${areasById[b.address.areaId]?.name} · ${formatBdt(b.pricing.total)}`,
          tone: assignedTech ? 'booking' : 'alert',
        });
      });
    return markers;
  }, [shop, shopBookings, baseStaff]);

  const handleAssignStaff = (bookingId: string) => {
    const staffId = selectedStaffByBooking[bookingId] || baseStaff[0]?.id;
    if (!staffId) return;
    assignShopJobToStaff(bookingId, staffId, shop.name);
    const staff = baseStaff.find((s) => s.id === staffId);
    pushToast(`Assigned ${bookingId} to ${staff?.name ?? 'staff'}`, 'success');
  };

  return (
    <DashboardShell
      role="shop"
      roleTitle="Repair Shop"
      activeTab={activeTab}
      onTabChange={setActiveTab}
      navItems={navItems}
      onOpenProfile={() => {
        setTeamSubTab('profile');
        setActiveTab('team');
      }}
      headerAction={
        <Link
          to={`/shops/${shop.slug}`}
          className="px-4 py-2 rounded-full text-xs font-semibold border border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#0F172A]/40 whitespace-nowrap"
        >
          Public Shop Page
        </Link>
      }
    >
      {/* 1. OVERVIEW & QUEUE */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <span className="w-11 h-11 rounded-2xl bg-[#334155] text-white flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">{shop.name}</h2>
                <p className="text-xs text-[#475569]">
                  {shop.address} · {baseStaff.length + extraStaff.length} Staff Technicians
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#047857]/12 text-[#047857] text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              Trade License Verified
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Monthly Revenue"
              value={formatBdt(shopRevenue)}
              hint={`${platformSettings.commissionRate}% platform fee`}
            />
            <StatCard
              label="Unassigned Jobs"
              value={incomingRequests.length}
              hint={incomingRequests.length > 0 ? 'Assign below' : 'Queue clear'}
              accentClass={incomingRequests.length > 0 ? 'text-[#2563EB]' : 'text-[#047857]'}
            />
            <StatCard
              label="Active Field Jobs"
              value={liveJobs.length}
              hint="Currently in progress"
              actionLabel="Live map →"
              onAction={() => setActiveTab('live')}
            />
            <StatCard
              label="Shop Rating"
              value={`${shop.rating.toFixed(1)}★`}
              hint={`${shop.jobsCompleted} total jobs`}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Inline Assignment Queue */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-[#0F172A]">
                  Incoming Bookings to Assign ({incomingRequests.length})
                </h3>
                <p className="text-xs text-[#475569]">
                  Pick an available staff technician to dispatch immediately.
                </p>
              </div>
              {incomingRequests.length === 0 ? (
                <p className="text-xs text-[#047857] font-semibold py-4">
                  All incoming shop bookings are assigned.
                </p>
              ) : (
                <div className="space-y-3">
                  {incomingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#475569] tabular-nums">
                              {req.id}
                            </span>
                            <BookingStatusBadge status={req.status} />
                          </div>
                          <p className="text-sm font-bold text-[#0F172A] mt-1">
                            {servicesById[req.serviceId]?.name} · {areasById[req.address.areaId]?.name}
                          </p>
                          <p className="text-xs text-[#475569]">
                            {req.customerName} — {req.problem}
                          </p>
                        </div>
                        <span className="text-sm font-bold text-[#0F172A] tabular-nums">
                          {formatBdt(req.pricing.total)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0]">
                        <select
                          aria-label={`Select staff for ${req.id}`}
                          value={selectedStaffByBooking[req.id] ?? baseStaff[0]?.id ?? ''}
                          onChange={(e) =>
                            setSelectedStaffByBooking((prev) => ({
                              ...prev,
                              [req.id]: e.target.value,
                            }))
                          }
                          className="flex-1 min-w-[180px] px-3 py-2 rounded-full border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0F172A]"
                        >
                          {baseStaff.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({isTechnicianOnline(s.id, s.isOnline) ? 'Online' : 'Offline'})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleAssignStaff(req.id)}
                          className="px-5 py-2 rounded-full text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                        >
                          Assign Tech
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-[#0F172A]">Staff Availability</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('team')}
                  className="text-xs font-semibold text-[#334155] hover:underline"
                >
                  Manage Team →
                </button>
              </div>
              <div className="space-y-3">
                {baseStaff.map((staff) => {
                  const online = isTechnicianOnline(staff.id, staff.isOnline);
                  const staffActive = liveJobs.filter((j) => j.technicianId === staff.id).length;
                  return (
                    <div
                      key={staff.id}
                      className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] last:border-0 last:pb-0 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#0F172A]">{staff.name}</p>
                        <p className="text-[#475569]">
                          {staff.specialty} · ★ {staff.rating.toFixed(1)}
                        </p>
                      </div>
                      <div className="text-right">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full font-semibold ${
                            online
                              ? 'bg-[#047857]/12 text-[#047857]'
                              : 'bg-neutral-100 text-[#475569]'
                          }`}
                        >
                          {online ? 'Online' : 'Offline'}
                        </span>
                        <p className="text-[11px] text-[#475569] mt-0.5 tabular-nums">
                          {staffActive} active
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. LIVE JOBS & MAP */}
      {activeTab === 'live' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">Team Coverage Map</h2>
                <p className="text-xs text-[#475569]">
                  Shop HQ (slate), active visits (orange), unassigned jobs (red)
                </p>
              </div>
              <span className="text-xs font-semibold text-[#334155] tabular-nums">
                {liveMapMarkers.length} pins
              </span>
            </div>
            <DhakaGoogleMap
              markers={liveMapMarkers}
              center={{
                lat: areasById[shop.primaryAreaId]?.lat ?? 23.7925,
                lng: areasById[shop.primaryAreaId]?.lng ?? 90.4078,
              }}
              zoom={12}
              heightClassName="h-[320px]"
              ariaLabel="Shop live jobs Dhaka map"
            />
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0]">
              <h3 className="text-sm font-bold text-[#0F172A]">Active Team Jobs ({liveJobs.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] text-[#475569] border-b border-[#E2E8F0]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Booking</th>
                    <th className="py-3 px-4 font-semibold">Service & Area</th>
                    <th className="py-3 px-4 font-semibold">Technician</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {liveJobs.map((job) => {
                    const tech = baseStaff.find((s) => s.id === job.technicianId);
                    return (
                      <tr key={job.id} className="hover:bg-[#F8FAFC]/60">
                        <td className="py-3 px-4 font-bold tabular-nums">{job.id}</td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#0F172A]">
                            {servicesById[job.serviceId]?.name}
                          </p>
                          <p className="text-[#475569]">
                            {job.customerName} · {areasById[job.address.areaId]?.name}
                          </p>
                        </td>
                        <td className="py-3 px-4 font-medium">{tech?.name ?? job.technicianId}</td>
                        <td className="py-3 px-4">
                          <BookingStatusBadge status={job.status} />
                        </td>
                        <td className="py-3 px-4 text-right font-bold tabular-nums">
                          {formatBdt(job.pricing.total)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. TEAM & PARTS */}
      {activeTab === 'team' && (
        <div className="space-y-6">
          <SectionTabs
            value={teamSubTab}
            onChange={setTeamSubTab}
            tabs={[
              { id: 'staff', label: 'Staff Roster', badge: baseStaff.length + extraStaff.length },
              { id: 'parts', label: 'Spare Parts Stock', badge: myParts.length },
              { id: 'profile', label: 'Profile & Photo' },
            ]}
          />

          {teamSubTab === 'staff' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-3">
                <h2 className="text-base font-bold text-[#0F172A]">Shop Technicians</h2>
                {baseStaff.map((s) => (
                  <div
                    key={s.id}
                    className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0F172A]">{s.name}</p>
                      <p className="text-xs text-[#475569]">
                        {s.specialty} · ★ {s.rating.toFixed(1)} · {s.jobsCompleted} jobs
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#047857]/12 text-[#047857]">
                      Verified
                    </span>
                  </div>
                ))}
                {extraStaff.map((m) => (
                  <div
                    key={m.id}
                    className="p-4 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0F172A]">{m.name}</p>
                      <p className="text-xs text-[#475569]">
                        {m.specialty} · {m.phone}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleShopStaffActive(shop.id, m.id)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        m.active
                          ? 'bg-[#047857]/12 text-[#047857]'
                          : 'bg-neutral-100 text-[#475569]'
                      }`}
                    >
                      {m.active ? 'Active' : 'Paused'}
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newStaffName.trim() || !newStaffPhone.trim()) return;
                  addShopStaffMember(shop.id, {
                    name: newStaffName.trim(),
                    phone: newStaffPhone.trim(),
                    specialty: newStaffSpec,
                  });
                  setNewStaffName('');
                  setNewStaffPhone('');
                  pushToast('Technician added to shop roster', 'success');
                }}
                className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4"
              >
                <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#334155]" aria-hidden="true" />
                  Add Staff Technician
                </h2>
                <input
                  type="text"
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  placeholder="Full name"
                  aria-label="Technician full name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                />
                <input
                  type="tel"
                  value={newStaffPhone}
                  onChange={(e) => setNewStaffPhone(e.target.value)}
                  placeholder="+88017XXXXXXXX"
                  aria-label="Technician phone"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm tabular-nums"
                />
                <input
                  type="text"
                  value={newStaffSpec}
                  onChange={(e) => setNewStaffSpec(e.target.value)}
                  placeholder="Specialty"
                  aria-label="Technician specialty"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full text-xs font-semibold bg-[#334155] text-white"
                >
                  Add to Roster
                </button>
              </form>
            </div>
          )}

          {teamSubTab === 'parts' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
                <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#0F172A]">Spare Parts Inventory</h2>
                  <span className="text-xs text-[#475569] tabular-nums">{myParts.length} SKUs</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] text-[#475569] border-b border-[#E2E8F0]">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Part & SKU</th>
                        <th className="py-3 px-4 font-semibold">Category</th>
                        <th className="py-3 px-4 font-semibold text-right">Price</th>
                        <th className="py-3 px-4 font-semibold text-right">Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {myParts.map((part) => (
                        <tr key={part.id}>
                          <td className="py-3 px-4">
                            <p className="font-bold text-[#0F172A]">{part.name}</p>
                            <p className="text-[#475569] font-mono text-[11px]">{part.sku}</p>
                          </td>
                          <td className="py-3 px-4">{part.category}</td>
                          <td className="py-3 px-4 text-right font-bold tabular-nums">
                            {formatBdt(part.unitPrice)}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-2 tabular-nums">
                              <button
                                type="button"
                                onClick={() => updateShopPartStock(part.id, -1)}
                                aria-label={`Decrease stock for ${part.name}`}
                                className="p-1 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC]"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span
                                className={`w-8 text-center font-bold ${
                                  part.stock < 8 ? 'text-[#DC2626]' : 'text-[#0F172A]'
                                }`}
                              >
                                {part.stock}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateShopPartStock(part.id, 1)}
                                aria-label={`Increase stock for ${part.name}`}
                                className="p-1 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC]"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!partName.trim() || !Number(partPrice)) return;
                  addShopPart({
                    shopId: shop.id,
                    name: partName.trim(),
                    sku: partSku.trim() || `SKU-${Math.floor(100 + Math.random() * 899)}`,
                    unitPrice: Number(partPrice),
                    stock: Number(partStock) || 5,
                    category: 'General',
                  });
                  setPartName('');
                  setPartSku('');
                  setPartPrice('');
                  pushToast('Spare part added', 'success');
                }}
                className="bg-white rounded-2xl border border-[#E2E8F0] p-6"
              >
                <h3 className="text-sm font-bold text-[#0F172A] mb-3">Add New Part</h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    value={partName}
                    onChange={(e) => setPartName(e.target.value)}
                    placeholder="Part name"
                    className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs"
                  />
                  <input
                    type="text"
                    value={partSku}
                    onChange={(e) => setPartSku(e.target.value)}
                    placeholder="SKU code"
                    className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs"
                  />
                  <input
                    type="number"
                    value={partPrice}
                    onChange={(e) => setPartPrice(e.target.value)}
                    placeholder="Price (৳)"
                    className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs tabular-nums"
                  />
                  <input
                    type="number"
                    value={partStock}
                    onChange={(e) => setPartStock(e.target.value)}
                    placeholder="Qty"
                    className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  className="mt-3 px-4 py-2 rounded-full text-xs font-semibold bg-[#0F172A] text-white"
                >
                  Add Part
                </button>
              </form>
            </div>
          )}

          {teamSubTab === 'profile' && (
            <ProfileEditorCard
              title="Shop Manager Name & Photo"
              subtitle="Update your display name, contact number, primary area, and profile picture."
              initialValues={{
                name: user?.name ?? shop.name,
                phone: user?.phone ?? '',
                areaId: user?.areaId ?? shop.primaryAreaId,
                photoUrl: user?.photoUrl ?? '',
              }}
              onSave={async (values) => {
                await updateProfile({
                  name: values.name,
                  phone: values.phone,
                  areaId: values.areaId,
                  photoUrl: values.photoUrl,
                });
                pushToast('Shop profile updated', 'success');
              }}
            />
          )}
        </div>
      )}

      {/* 4. EARNINGS & REVIEWS */}
      {activeTab === 'finance' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const amt = Number(payoutAmt);
                if (!amt || amt < 1000) return;
                requestPayout({
                  payeeId: shop.id,
                  payeeName: shop.name,
                  payeeType: 'shop',
                  period: 'Shop Settlement',
                  amount: amt,
                  method: payoutMethod,
                  accountMask: payoutMethod === 'bank' ? 'BRAC Bank ••••4412' : '018••••1122',
                });
                pushToast(`Payout of ${formatBdt(amt)} requested`, 'success');
              }}
              className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4"
            >
              <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#334155]" aria-hidden="true" />
                Request Shop Payout
              </h2>
              <input
                type="number"
                min={1000}
                value={payoutAmt}
                onChange={(e) => setPayoutAmt(e.target.value)}
                aria-label="Settlement amount"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm tabular-nums"
              />
              <select
                value={payoutMethod}
                aria-label="Settlement method"
                onChange={(e) => setPayoutMethod(e.target.value as 'bkash' | 'nagad' | 'bank')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
              >
                <option value="bank">BRAC Bank Corporate</option>
                <option value="bkash">bKash Merchant</option>
                <option value="nagad">Nagad Merchant</option>
              </select>
              <button
                type="submit"
                className="w-full py-2.5 rounded-full text-xs font-semibold bg-[#334155] text-white"
              >
                Request Payout
              </button>
            </form>

            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6">
              <h3 className="text-sm font-bold text-[#0F172A] mb-3">Payout History</h3>
              <div className="space-y-2.5 text-xs">
                {myPayouts.map((p) => (
                  <div key={p.id} className="flex justify-between pb-2 border-b border-[#E2E8F0] last:border-0">
                    <div>
                      <p className="font-bold">{p.id}</p>
                      <p className="text-[#475569] uppercase">{p.method}</p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-bold">{formatBdt(p.amount)}</p>
                      <span className="capitalize text-[#047857]">{p.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0F172A]">Customer Reviews</h2>
            <div className="space-y-4">
              {shopReviews.map((rev) => {
                const reply = reviewReplies[rev.id] ?? rev.reply;
                return (
                  <div
                    key={rev.id}
                    className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#0F172A]">
                        {rev.customerName} · {rev.customerArea}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                        {rev.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs text-[#475569]">{rev.comment}</p>
                    {reply ? (
                      <p className="text-xs bg-white p-2.5 rounded-lg border border-[#E2E8F0] text-[#0F172A]">
                        <strong className="text-[#047857]">Shop Reply:</strong> {reply}
                      </p>
                    ) : (
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={replyDrafts[rev.id] ?? ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                          }
                          placeholder="Write a public reply..."
                          className="flex-1 px-3 py-1.5 rounded-full border border-[#E2E8F0] bg-white text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const txt = replyDrafts[rev.id];
                            if (!txt?.trim()) return;
                            replyToReview(rev.id, txt);
                            pushToast('Reply posted', 'success');
                          }}
                          className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#0F172A] text-white"
                        >
                          Reply
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
