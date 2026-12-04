import React from 'react';
import type { Booking, BookingStatus } from '../../types/dashboard';
import { buildGoogleCalendarUrl, buildIcsContent, formatStatusLabel } from '../../utils/bookingEngine';
import { Calendar, Check, Download } from 'lucide-react';

const STATUS_STYLES: Record<BookingStatus, string> = {
  CREATED: 'bg-[#EEF2F7] text-[#0F172A] border-[#E2E8F0]',
  SEARCHING: 'bg-amber-50 text-amber-900 border-amber-200',
  NO_TECH_FOUND: 'bg-red-50 text-[#DC2626] border-red-200',
  ASSIGNED: 'bg-sky-50 text-sky-900 border-sky-200',
  EN_ROUTE: 'bg-sky-50 text-sky-900 border-sky-200',
  ARRIVED: 'bg-indigo-50 text-indigo-900 border-indigo-200',
  DIAGNOSING: 'bg-amber-50 text-amber-900 border-amber-200',
  QUOTE_SENT: 'bg-[#2563EB]/12 text-[#1D4ED8] border-[#2563EB]/30',
  QUOTE_APPROVED: 'bg-emerald-50 text-[#047857] border-emerald-200',
  IN_PROGRESS: 'bg-emerald-50 text-[#047857] border-emerald-200',
  COMPLETED: 'bg-[#047857] text-white border-[#047857]',
  PAID: 'bg-[#047857] text-white border-[#047857]',
  REVIEWED: 'bg-[#047857] text-white border-[#047857]',
  CANCELLED: 'bg-neutral-100 text-[#475569] border-neutral-200',
  DISPUTED: 'bg-red-50 text-[#DC2626] border-red-200',
  WARRANTY_REVISIT: 'bg-purple-50 text-purple-900 border-purple-200',
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${STATUS_STYLES[status]}`}
    >
      {formatStatusLabel(status)}
    </span>
  );
}

const PROGRESS_STEPS = [
  { key: 'requested', label: 'Requested' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'quote', label: 'Quote' },
  { key: 'repair', label: 'Repairing' },
  { key: 'done', label: 'Done' },
] as const;

export function getProgressStepIndex(status: BookingStatus): number {
  switch (status) {
    case 'CREATED':
    case 'SEARCHING':
    case 'NO_TECH_FOUND':
      return 0;
    case 'ASSIGNED':
    case 'EN_ROUTE':
    case 'ARRIVED':
    case 'WARRANTY_REVISIT':
      return 1;
    case 'DIAGNOSING':
    case 'QUOTE_SENT':
    case 'QUOTE_APPROVED':
      return 2;
    case 'IN_PROGRESS':
      return 3;
    case 'COMPLETED':
    case 'PAID':
    case 'REVIEWED':
      return 4;
    case 'CANCELLED':
    case 'DISPUTED':
    default:
      return -1;
  }
}

export function BookingProgressBar({ status }: { status: BookingStatus }) {
  const activeIdx = getProgressStepIndex(status);
  if (activeIdx < 0) return null;

  return (
    <div aria-label="Booking progress" className="w-full">
      <div className="flex items-center justify-between gap-1">
        {PROGRESS_STEPS.map((step, idx) => {
          const isDone = idx < activeIdx || (idx === activeIdx && activeIdx === 4);
          const isCurrent = idx === activeIdx && activeIdx < 4;
          return (
            <React.Fragment key={step.key}>
              <div className="flex flex-col items-center gap-1 min-w-0">
                <span
                  className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center transition-colors ${
                    isDone
                      ? 'bg-[#047857] text-white'
                      : isCurrent
                        ? 'bg-[#2563EB] text-white ring-4 ring-[#2563EB]/15'
                        : 'bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0]'
                  }`}
                >
                  {isDone ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : idx + 1}
                </span>
                <span
                  className={`text-[11px] text-center leading-tight truncate max-w-[68px] ${
                    isDone || isCurrent ? 'font-semibold text-[#0F172A]' : 'text-[#475569]'
                  }`}
                >
                  {step.label}
                </span>
              </div>
              {idx < PROGRESS_STEPS.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mb-4 rounded-full ${
                    idx < activeIdx ? 'bg-[#047857]' : 'bg-[#E2E8F0]'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

export function getCustomerNextStep(booking: Booking, techName?: string): {
  title: string;
  description: string;
  tone: 'action' | 'info' | 'success' | 'warn';
} {
  const pro = techName ?? 'your technician';
  switch (booking.status) {
    case 'CREATED':
    case 'SEARCHING':
      return {
        title: 'Finding a verified technician nearby',
        description:
          'We are notifying verified technicians in your Dhaka area. You will see who accepted shortly.',
        tone: 'info',
      };
    case 'NO_TECH_FOUND':
      return {
        title: 'Assigning via Dhaka Operations Desk',
        description:
          'Instant auto-match is expanding your search. Our team is assigning a nearby specialist manually.',
        tone: 'warn',
      };
    case 'ASSIGNED':
      return {
        title: `${pro} accepted your request`,
        description: `He is preparing to head to your address${booking.etaMinutes ? ` (~${booking.etaMinutes} min ETA)` : ''}. Keep your Start OTP (${booking.otpStart}) ready.`,
        tone: 'info',
      };
    case 'EN_ROUTE':
      return {
        title: `${pro} is on the way`,
        description: `Estimated arrival in ${booking.etaMinutes ?? 20} minutes. Keep Start OTP ${booking.otpStart} handy for when he arrives.`,
        tone: 'info',
      };
    case 'ARRIVED':
      return {
        title: `${pro} has arrived`,
        description: `He is ready to inspect your appliance and prepare an upfront quote.`,
        tone: 'info',
      };
    case 'DIAGNOSING':
      return {
        title: 'Inspection in progress',
        description: `${pro} is checking the issue and will send an itemized BDT quote here for your approval.`,
        tone: 'info',
      };
    case 'QUOTE_SENT':
      return {
        title: 'Action needed: Review and approve price quote',
        description:
          'Check the visit fee, labor, and parts below. Repair starts only after you approve the quote.',
        tone: 'action',
      };
    case 'QUOTE_APPROVED':
      return {
        title: `Share Start OTP ${booking.otpStart} to begin work`,
        description: `Give the 4-digit Start OTP to ${pro} so he can start the repair.`,
        tone: 'action',
      };
    case 'IN_PROGRESS':
      return {
        title: 'Repair is underway',
        description: `When the fix is tested and working, share Finish OTP ${booking.otpEnd} with ${pro} to close the job.`,
        tone: 'info',
      };
    case 'COMPLETED':
      return booking.payment.status === 'paid'
        ? {
            title: 'Job completed and paid',
            description: booking.warrantyUntil
              ? `Covered by HomeFix service warranty until ${booking.warrantyUntil}.`
              : 'Thank you for booking with HomeFix Dhaka.',
            tone: 'success',
          }
        : {
            title: 'Action needed: Complete payment',
            description:
              'Your repair is finished. Tap Pay Now below to confirm payment and activate your warranty.',
            tone: 'action',
          };
    case 'PAID':
    case 'REVIEWED':
      return {
        title: 'All done — covered by warranty',
        description: booking.warrantyUntil
          ? `Free warranty revisit available until ${booking.warrantyUntil}.`
          : 'This booking is completed and paid.',
        tone: 'success',
      };
    case 'CANCELLED':
      return {
        title: 'Booking cancelled',
        description: 'This request was cancelled. You can book a new visit anytime.',
        tone: 'warn',
      };
    case 'DISPUTED':
      return {
        title: 'Under Trust & Safety review',
        description: 'Our Dhaka support desk is reviewing this booking and will contact you.',
        tone: 'warn',
      };
    case 'WARRANTY_REVISIT':
      return {
        title: 'Warranty revisit scheduled',
        description: 'A technician is assigned to re-check the repaired issue at zero visit fee.',
        tone: 'info',
      };
  }
}

export function SectionTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: Array<{ id: T; label: string; badge?: number }>;
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-white border border-[#E2E8F0]">
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
              active
                ? 'bg-[#0F172A] text-white'
                : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
            }`}
          >
            <span>{tab.label}</span>
            {tab.badge !== undefined && tab.badge > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                  active ? 'bg-[#2563EB] text-white' : 'bg-[#EEF2F7] text-[#0F172A]'
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  accentClass = 'text-[#0F172A]',
  actionLabel,
  onAction,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  accentClass?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-col justify-between gap-2">
      <div>
        <p className="text-xs font-medium text-[#475569]">{label}</p>
        <p className={`text-2xl font-bold mt-1 tabular-nums ${accentClass}`}>{value}</p>
      </div>
      {(hint || actionLabel) && (
        <div className="flex items-center justify-between gap-2">
          {hint ? <p className="text-xs text-[#475569]">{hint}</p> : <span />}
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
            >
              {actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function BookingTimeline({ booking }: { booking: Booking }) {
  return (
    <ol className="space-y-3">
      {booking.timeline.map((step, idx) => {
        const isLast = idx === booking.timeline.length - 1;
        return (
          <li key={`${step.status}-${idx}`} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                  isLast ? 'bg-[#2563EB]' : 'bg-[#047857]'
                }`}
              />
              {!isLast && <span className="w-px flex-1 bg-[#E2E8F0] my-1" />}
            </div>
            <div className="pb-1 min-w-0">
              <p className="text-xs font-bold text-[#0F172A]">{formatStatusLabel(step.status)}</p>
              <p className="text-[11px] text-[#475569] tabular-nums">
                {step.by} ·{' '}
                {new Date(step.at).toLocaleString('en-GB', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </p>
              {step.note && <p className="text-xs text-[#0F172A]/85 mt-0.5">{step.note}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function CalendarExportButtons({
  booking,
  serviceName,
}: {
  booking: Booking;
  serviceName: string;
}) {
  const gcalUrl = buildGoogleCalendarUrl(booking, serviceName);

  const handleDownloadIcs = () => {
    const ics = buildIcsContent(booking, serviceName);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${booking.id}-homefix.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={gcalUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#0F172A]/40 transition-colors"
      >
        <Calendar className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
        Google Calendar
      </a>
      <button
        type="button"
        onClick={handleDownloadIcs}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#0F172A]/40 transition-colors"
      >
        <Download className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
        .ics File
      </button>
    </div>
  );
}
