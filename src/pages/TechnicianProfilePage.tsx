import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Bookmark,
  CheckCircle2,
  Clock,
  Flag,
  GitCompare,
  Languages,
  MapPin,
  Share2,
  ShieldCheck,
  Star,
  Store,
  X,
} from 'lucide-react';
import { directoryService } from '../services/directoryService';
import { useI18n } from '../context/I18nContext';
import { useDirectory } from '../context/DirectoryContext';
import {
  computeRatingBreakdown,
  formatBDT,
  getPriceLevelSymbol,
} from '../utils/directoryFilters';
import { ImageWithFallback } from '../components/ui/ImageWithFallback';
import { NotFoundPage } from './LegalPages';

export function TechnicianProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { lang, t } = useI18n();
  const {
    isSaved,
    toggleSave,
    isCompared,
    toggleCompare,
    openQuickBook,
    pushToast,
  } = useDirectory();

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Incorrect pricing or service info');
  const [reportNote, setReportNote] = useState('');

  const tech = id ? directoryService.getTechnicianById(id) : undefined;
  if (!tech) return <NotFoundPage />;

  const shop = tech.shopId ? directoryService.getShopBySlugOrId(tech.shopId) : undefined;
  const reviews = directoryService.getReviewsForTechnician(tech.id);
  const ratingBreakdown = computeRatingBreakdown(reviews);
  const primaryArea = directoryService.getAreaById(tech.primaryAreaId);

  const displayName = lang === 'bn' ? tech.nameBn : tech.name;
  const displaySpecialty = lang === 'bn' ? tech.specialtyBn : tech.specialty;
  const displayBio = lang === 'bn' ? tech.bioBn : tech.bio;
  const saved = isSaved(tech.id);
  const compared = isCompared(tech.id);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      pushToast('Profile link copied to clipboard', 'success');
    } catch {
      pushToast(`Share link: ${shareUrl}`, 'info');
    }
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    directoryService.recordDemoSubmission('report', {
      targetId: tech.id,
      targetName: tech.name,
      reason: reportReason,
      note: reportNote.trim(),
    });
    setReportOpen(false);
    setReportNote('');
    pushToast('Report submitted to HomeFix Trust & Safety team', 'info');
  };

  return (
    <div className="py-10 lg:py-14">
      <div className="hf-container">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#0F172A] mb-6"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Explore Experts
        </Link>

        {/* Top Profile Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Main Content */}
          <div className="lg:col-span-8 space-y-8">
            {/* Hero Profile Card */}
            <section className="hf-card p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                <div className="w-full sm:w-44 aspect-[4/3] sm:aspect-square rounded-[18px] overflow-hidden bg-[#EEF2F7] shrink-0">
                  <ImageWithFallback
                    src={tech.photoUrl}
                    alt={`${displayName} — ${displaySpecialty}`}
                    fallbackLabel={displayName}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs mb-2">
                    <span className="font-semibold text-[#2563EB]">{displaySpecialty}</span>
                    {tech.isVerified && (
                      <>
                        <span className="text-[#E2E8F0]" aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#047857]">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('verified')}
                        </span>
                      </>
                    )}
                    <span className="text-[#E2E8F0]" aria-hidden="true">·</span>
                    <span className="font-semibold text-[#0F172A]">{tech.tier} Tier</span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">{displayName}</h1>

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm tabular-nums">
                    <span className="inline-flex items-center gap-1 font-bold text-[#0F172A]">
                      <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
                      {tech.rating.toFixed(1)}
                      <span className="font-normal text-[#475569]">({tech.ratingCount} reviews)</span>
                    </span>
                    <span className="text-[#E2E8F0]" aria-hidden="true">·</span>
                    <span className="font-medium text-[#0F172A]">{getPriceLevelSymbol(tech.priceLevel)}</span>
                    <span className="text-[#E2E8F0]" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#475569]">
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      {primaryArea ? (lang === 'bn' ? primaryArea.nameBn : primaryArea.name) : tech.primaryAreaId}
                    </span>
                  </div>

                  <p className="mt-4 text-sm sm:text-base text-[#475569] leading-relaxed">
                    {displayBio}
                  </p>

                  {shop && (
                    <div className="mt-4 inline-flex items-center gap-2 text-xs text-[#475569]">
                      <Store className="w-4 h-4 text-[#0F172A]" aria-hidden="true" />
                      <span>Member of</span>
                      <Link
                        to={`/shops/${shop.slug}`}
                        className="font-semibold text-[#0F172A] underline underline-offset-2 hover:text-[#2563EB]"
                      >
                        {lang === 'bn' ? shop.nameBn : shop.name}
                      </Link>
                    </div>
                  )}
                </div>
              </div>

              {/* Key Performance Metrics */}
              <div className="mt-6 pt-6 border-t border-[#E2E8F0] grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
                <div>
                  <div className="text-xl font-bold text-[#0F172A]">{tech.experienceYears} yrs</div>
                  <div className="text-xs text-[#475569] mt-0.5">Experience</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-[#0F172A]">{tech.jobsCompleted}</div>
                  <div className="text-xs text-[#475569] mt-0.5">Jobs completed</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-[#0F172A]">~{tech.responseMinutes} min</div>
                  <div className="text-xs text-[#475569] mt-0.5">Avg. response</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-[#047857]">{tech.completionRate}%</div>
                  <div className="text-xs text-[#475569] mt-0.5">Completion rate</div>
                </div>
              </div>
            </section>

            {/* Services & Pricing */}
            <section className="hf-card p-6 sm:p-8">
              <h2 className="text-xl font-bold text-[#0F172A] mb-1">Services & Upfront Pricing</h2>
              <p className="text-sm text-[#475569] mb-5">
                Standard BDT starting rates within HomeFix Dhaka’s approved price limits.
              </p>

              <div className="divide-y divide-[#E2E8F0]">
                {tech.serviceIds.map((svcId) => {
                  const svc = directoryService.getServiceById(svcId);
                  if (!svc) return null;
                  const price = tech.priceOverrides[svc.id] ?? svc.basePrice;
                  return (
                    <div
                      key={svc.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <Link
                          to={`/services/${svc.slug}`}
                          className="text-base font-semibold text-[#0F172A] hover:text-[#2563EB]"
                        >
                          {lang === 'bn' ? svc.nameBn : svc.name}
                        </Link>
                        <div className="text-xs text-[#475569] mt-1 tabular-nums">
                          Visit fee {formatBDT(svc.visitFee)} · {svc.warrantyDays}-day warranty · SLA ~{svc.slaMinutes} min
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <div className="text-right tabular-nums">
                          <div className="text-base font-bold text-[#0F172A]">{formatBDT(price)}</div>
                          <div className="text-[11px] text-[#475569]">starting</div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            openQuickBook({
                              mode: 'direct',
                              entityKind: 'technician',
                              entityId: tech.id,
                              entityName: displayName,
                              serviceId: svc.id,
                              areaId: tech.primaryAreaId,
                            })
                          }
                          className="px-4 py-2 rounded-full text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#2563EB] transition-colors whitespace-nowrap"
                        >
                          Book
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Skills, Service Areas & Certifications */}
            <section className="hf-card p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A] mb-3">Specialties & Skills</h2>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-[#0F172A]">
                  {tech.skills.map((skill) => (
                    <span key={skill} className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-6 border-t border-[#E2E8F0]">
                <h2 className="text-lg font-bold text-[#0F172A] mb-3">Dhaka Service Areas</h2>
                <div className="flex flex-wrap gap-2">
                  {tech.areaIds.map((areaId) => {
                    const area = directoryService.getAreaById(areaId);
                    if (!area) return null;
                    return (
                      <Link
                        key={area.id}
                        to={`/areas/${area.slug}`}
                        className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB]"
                      >
                        {lang === 'bn' ? area.nameBn : area.name}
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="pt-6 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A] mb-2 inline-flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                    Certifications & Badges
                  </h3>
                  <ul className="space-y-1.5 text-sm text-[#475569]">
                    {tech.certifications.map((cert) => (
                      <li key={cert}>• {cert}</li>
                    ))}
                    {tech.badges.map((badge) => (
                      <li key={badge} className="text-[#047857] font-medium">
                        • {badge}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[#0F172A] mb-2 inline-flex items-center gap-1.5">
                    <Languages className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                    Languages & Schedule
                  </h3>
                  <p className="text-sm text-[#475569]">
                    Speaks: <strong className="text-[#0F172A]">{tech.languages.join(', ')}</strong>
                  </p>
                  <p className="text-sm text-[#475569] mt-1.5 inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4" aria-hidden="true" />
                    {tech.availabilityHours}
                  </p>
                </div>
              </div>
            </section>

            {/* Portfolio */}
            {tech.portfolio.length > 0 && (
              <section className="hf-card p-6 sm:p-8">
                <h2 className="text-xl font-bold text-[#0F172A] mb-5">Recent Dhaka Jobs</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {tech.portfolio.map((work) => (
                    <div
                      key={work.id}
                      className="rounded-[16px] border border-[#E2E8F0] overflow-hidden bg-[#F8FAFC]"
                    >
                      {work.imageUrl && (
                        <div className="aspect-[16/10] bg-[#EEF2F7]">
                          <ImageWithFallback
                            src={work.imageUrl}
                            alt={work.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="p-4">
                        <div className="text-xs text-[#475569]">
                          {work.area} · {work.completedDate}
                        </div>
                        <h3 className="text-sm font-bold text-[#0F172A] mt-1">{work.title}</h3>
                        <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">
                          {work.summary}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Rating Breakdown & Reviews */}
            <section className="hf-card p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
                <div>
                  <h2 className="text-xl font-bold text-[#0F172A]">Verified Customer Reviews</h2>
                  <p className="text-sm text-[#475569] mt-0.5">
                    Only Dhaka customers with completed bookings can leave ratings.
                  </p>
                </div>
                <div className="flex items-center gap-2 tabular-nums">
                  <Star className="w-6 h-6 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
                  <span className="text-3xl font-bold text-[#0F172A]">{tech.rating.toFixed(1)}</span>
                  <span className="text-sm text-[#475569]">({tech.ratingCount})</span>
                </div>
              </div>

              {reviews.length > 0 && (
                <div className="py-5 border-b border-[#E2E8F0] space-y-2 max-w-md tabular-nums">
                  {ratingBreakdown.map((row) => (
                    <div key={row.stars} className="flex items-center gap-3 text-xs">
                      <span className="w-8 font-semibold text-[#0F172A]">{row.stars}★</span>
                      <div className="flex-1 h-2 rounded-full bg-[#EEF2F7] overflow-hidden">
                        <div
                          className="h-full bg-[#F59E0B] rounded-full"
                          style={{ width: `${row.percentage}%` }}
                        />
                      </div>
                      <span className="w-10 text-right text-[#475569]">{row.percentage}%</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="divide-y divide-[#E2E8F0] mt-2">
                {reviews.length === 0 ? (
                  <p className="py-6 text-sm text-[#475569]">
                    Detailed written reviews will appear here as new verified bookings complete.
                  </p>
                ) : (
                  reviews.map((rev) => (
                    <article key={rev.id} className="py-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-semibold text-[#0F172A]">
                          {rev.customerName}{' '}
                          <span className="font-normal text-[#475569]">
                            · {rev.customerArea} · {rev.createdAt}
                          </span>
                        </div>
                        <div className="inline-flex items-center gap-1 text-sm font-bold tabular-nums">
                          <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
                          {rev.rating}.0
                        </div>
                      </div>
                      <div className="mt-1.5 text-xs text-[#047857] font-medium">
                        {rev.tags.join(' · ')}
                      </div>
                      <p className="mt-2.5 text-sm text-[#0F172A] leading-relaxed">{rev.comment}</p>
                      {rev.reply && (
                        <div className="mt-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 text-xs text-[#475569]">
                          <strong className="text-[#0F172A]">Reply from {tech.name}:</strong> {rev.reply}
                        </div>
                      )}
                    </article>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Right Sticky Action Sidebar */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
            <div className="hf-card p-6 space-y-5">
              <div className="flex items-center justify-between text-xs">
                <span className={tech.isOnline ? 'font-semibold text-[#047857]' : 'text-[#475569]'}>
                  {tech.isOnline ? 'Available now for instant dispatch' : 'Available for scheduled slots'}
                </span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {getPriceLevelSymbol(tech.priceLevel)}
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  openQuickBook({
                    mode: 'direct',
                    entityKind: 'technician',
                    entityId: tech.id,
                    entityName: displayName,
                    serviceId: tech.serviceIds[0],
                    areaId: tech.primaryAreaId,
                  })
                }
                className="w-full py-3.5 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors"
              >
                {t('bookNow')} — Direct Request
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => toggleSave(tech.id, displayName)}
                  aria-pressed={saved}
                  className={`py-2.5 px-3 rounded-full text-xs font-semibold border inline-flex items-center justify-center gap-1.5 transition-colors ${
                    saved
                      ? 'bg-[#EEF2F7] border-[#0F172A]/20 text-[#0F172A]'
                      : 'bg-white border-[#E2E8F0] text-[#0F172A] hover:border-[#0F172A]/40'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-[#2563EB] text-[#2563EB]' : ''}`} aria-hidden="true" />
                  {saved ? t('saved') : t('save')}
                </button>
                <button
                  type="button"
                  onClick={() => toggleCompare(tech.id, displayName)}
                  aria-pressed={compared}
                  className={`py-2.5 px-3 rounded-full text-xs font-semibold border inline-flex items-center justify-center gap-1.5 transition-colors ${
                    compared
                      ? 'bg-[#0F172A] border-[#0F172A] text-white'
                      : 'bg-white border-[#E2E8F0] text-[#0F172A] hover:border-[#0F172A]/40'
                  }`}
                >
                  <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('compare')}
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="py-2.5 px-3 rounded-full text-xs font-semibold border border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#0F172A]/40 inline-flex items-center justify-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('share')}
                </button>
              </div>

              <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5 text-xs text-[#475569]">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Phone & exact street address stay private until booking acceptance.</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Start & finish OTP verification plus 15–60 day HomeFix service warranty.</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="w-full py-2 text-xs text-[#475569] hover:text-[#DC2626] inline-flex items-center justify-center gap-1.5"
            >
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              Report an issue with this profile
            </button>
          </aside>
        </div>
      </div>

      {/* Report Modal */}
      {reportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-[24px] border border-[#E2E8F0] max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
              <h2 id="report-modal-title" className="text-lg font-bold text-[#0F172A]">
                Report Profile
              </h2>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                aria-label="Close report dialog"
                className="p-1.5 rounded-full border border-[#E2E8F0] text-[#475569]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleReportSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="report-reason" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  Reason
                </label>
                <select
                  id="report-reason"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                >
                  <option>Incorrect pricing or service info</option>
                  <option>Unverified identity concern</option>
                  <option>Duplicate listing</option>
                  <option>Other quality concern</option>
                </select>
              </div>
              <div>
                <label htmlFor="report-note" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  Details (optional)
                </label>
                <textarea
                  id="report-note"
                  rows={3}
                  value={reportNote}
                  onChange={(e) => setReportNote(e.target.value)}
                  placeholder="Share details so our ops team can review..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-[#475569]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full text-xs font-semibold text-white bg-[#DC2626]"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
