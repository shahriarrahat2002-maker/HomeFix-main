import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle2, LogIn, ShieldCheck, X } from 'lucide-react';
import { useDirectory } from '../../context/DirectoryContext';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { directoryService } from '../../services/directoryService';
import { formatBDT, validateBdPhone } from '../../utils/directoryFilters';

export function QuickBookModal() {
  const { quickBookTarget, closeQuickBook, pushToast } = useDirectory();
  const { user } = useAuth();
  const { createBooking } = useAppData();
  const navigate = useNavigate();

  const [services] = useState(() => directoryService.getServices());
  const [areas] = useState(() => directoryService.getAreas());

  const [serviceId, setServiceId] = useState(services[0]?.id ?? 'ac-repair');
  const [areaId, setAreaId] = useState(areas[0]?.id ?? 'dhanmondi');
  const [addressLine, setAddressLine] = useState('');
  const [scheduleType, setScheduleType] = useState<'instant' | 'scheduled'>('instant');
  const [preferredDate, setPreferredDate] = useState('2026-11-30');
  const [preferredSlot, setPreferredSlot] = useState('10:00');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdBookingId, setCreatedBookingId] = useState<string | null>(null);

  useEffect(() => {
    if (quickBookTarget) {
      setServiceId(quickBookTarget.serviceId ?? services[0]?.id ?? 'ac-repair');
      setAreaId(quickBookTarget.areaId ?? user?.areaId ?? areas[0]?.id ?? 'dhanmondi');
      setAddressLine('');
      setCustomerName(user?.role === 'customer' ? user.name : '');
      setPhone(user?.role === 'customer' ? user.phone : '');
      setNotes('');
      setError('');
      setSubmitting(false);
      setCreatedBookingId(null);
    }
  }, [quickBookTarget, services, areas, user]);

  if (!quickBookTarget) return null;

  const selectedService = directoryService.getServiceById(serviceId) ?? services[0];
  const selectedArea = directoryService.getAreaById(areaId) ?? areas[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || user.role !== 'customer') {
      closeQuickBook();
      navigate('/login?role=customer');
      return;
    }
    if (!customerName.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!validateBdPhone(phone)) {
      setError('Enter a valid Bangladesh mobile number (e.g. 01712345678).');
      return;
    }
    setError('');
    setSubmitting(true);

    try {
      const scheduledIso =
        scheduleType === 'instant'
          ? new Date(Date.now() + (selectedService?.slaMinutes ?? 45) * 60000).toISOString()
          : new Date(`${preferredDate}T${preferredSlot}:00`).toISOString();

      const booking = await createBooking({
        customerId: user.uid,
        customerName: customerName.trim(),
        customerPhone: phone.trim(),
        serviceId,
        applianceLabel: selectedService?.name ?? 'Home Appliance',
        problem: notes.trim() || `${selectedService?.name ?? 'Home repair'} visit requested`,
        address: {
          label: selectedArea?.name ?? 'Dhaka',
          line: addressLine.trim() || `${selectedArea?.name ?? 'Dhaka'}, Dhaka`,
          areaId,
          lat: selectedArea?.lat ?? 23.7808,
          lng: selectedArea?.lng ?? 90.4006,
        },
        mode: quickBookTarget.mode,
        type: scheduleType,
        scheduledAt: scheduledIso,
        technicianId: quickBookTarget.entityKind === 'technician' ? quickBookTarget.entityId : undefined,
        shopId: quickBookTarget.entityKind === 'shop' ? quickBookTarget.entityId : undefined,
        paymentMethod: 'cod',
      });

      setCreatedBookingId(booking.id);
      pushToast(`Booking ${booking.id} saved!`, 'success');
    } catch (err: any) {
      setError(err?.message || 'Could not create booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-book-title"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-[24px] border border-[#E2E8F0] max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div>
            <div className="text-xs font-semibold text-[#2563EB] mb-1">
              {quickBookTarget.mode === 'direct'
                ? `Direct Booking · ${quickBookTarget.entityName}`
                : 'Instant Auto-Dispatch · Dhaka'}
            </div>
            <h2 id="quick-book-title" className="text-xl font-bold text-[#0F172A]">
              Book a Technician
            </h2>
          </div>
          <button
            type="button"
            onClick={closeQuickBook}
            aria-label="Close booking dialog"
            className="p-2 rounded-full border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!user || user.role !== 'customer' ? (
          <div className="py-7 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#EEF2F7] text-[#2563EB] flex items-center justify-center mx-auto">
              <LogIn className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-[#0F172A]">Sign in as a Customer to Book</h3>
            <p className="text-sm text-[#475569] max-w-sm mx-auto">
              {user
                ? `You are currently signed in as "${user.role}". Please sign in with a Customer account to book home repairs.`
                : 'Create a free Customer account or sign in so your booking, OTP codes, and warranty are saved to your dashboard.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={closeQuickBook}
                className="px-5 py-2.5 rounded-full text-sm font-semibold text-[#475569] border border-[#E2E8F0]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  closeQuickBook();
                  navigate('/login?role=customer');
                }}
                className="px-6 py-2.5 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8]"
              >
                Login / Create Account →
              </button>
            </div>
          </div>
        ) : createdBookingId ? (
          <div className="py-6 text-center">
            <div className="w-12 h-12 rounded-full bg-[#ECFDF5] text-[#047857] flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-[#0F172A]">Booking Confirmed</h3>
            <p className="text-sm text-[#475569] mt-2">
              Your booking <strong className="text-[#0F172A] tabular-nums">{createdBookingId}</strong>{' '}
              for <strong>{selectedService?.name}</strong> is saved and dispatched.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={closeQuickBook}
                className="px-5 py-2.5 rounded-full text-sm font-semibold text-[#475569] border border-[#E2E8F0] hover:text-[#0F172A]"
              >
                Keep Browsing
              </button>
              <button
                type="button"
                onClick={() => {
                  closeQuickBook();
                  navigate('/dashboard/customer');
                }}
                className="px-6 py-2.5 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors"
              >
                Track in My Dashboard →
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="qb-service" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  Service
                </label>
                <select
                  id="qb-service"
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#0F172A]"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="qb-area" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  Dhaka Area
                </label>
                <select
                  id="qb-area"
                  value={areaId}
                  onChange={(e) => setAreaId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#0F172A]"
                >
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedService && (
              <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3 flex items-center justify-between text-xs tabular-nums">
                <span className="text-[#475569]">
                  Upfront visit fee:{' '}
                  <strong className="text-[#0F172A]">{formatBDT(selectedService.visitFee)}</strong>
                </span>
                <span className="text-[#047857] font-semibold inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  {selectedService.warrantyDays}-day warranty
                </span>
              </div>
            )}

            <div>
              <span className="block text-xs font-semibold text-[#0F172A] mb-1.5">When do you need help?</span>
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
                <button
                  type="button"
                  onClick={() => setScheduleType('instant')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                    scheduleType === 'instant'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  Right now (~{selectedService?.slaMinutes ?? 45} min)
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleType('scheduled')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
                    scheduleType === 'scheduled'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  Pick a date & time
                </button>
              </div>
            </div>

            {scheduleType === 'scheduled' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="qb-date" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Date
                  </label>
                  <input
                    id="qb-date"
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="qb-slot" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Time slot
                  </label>
                  <select
                    id="qb-slot"
                    value={preferredSlot}
                    onChange={(e) => setPreferredSlot(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  >
                    <option value="09:00">9:00 AM – 11:00 AM</option>
                    <option value="10:00">10:00 AM – 12:00 PM</option>
                    <option value="14:00">2:00 PM – 4:00 PM</option>
                    <option value="17:00">5:00 PM – 7:00 PM</option>
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="qb-name" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  Your Name
                </label>
                <input
                  id="qb-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Tariq Mahmud"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm"
                />
              </div>
              <div>
                <label htmlFor="qb-phone" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  Mobile Number (BD)
                </label>
                <input
                  id="qb-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="qb-address" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                House / Road / Flat (optional)
              </label>
              <input
                id="qb-address"
                type="text"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="e.g. House 22, Road 9/A, Flat 4B"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm"
              />
            </div>

            <div>
              <label htmlFor="qb-notes" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                What needs fixing? (optional)
              </label>
              <textarea
                id="qb-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. 1.5 ton Gree split AC blowing warm air since morning"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-[#DC2626]">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={closeQuickBook}
                className="px-4 py-2.5 rounded-full text-sm font-medium text-[#475569] hover:text-[#0F172A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
              >
                {submitting ? 'Booking...' : 'Confirm Booking'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
