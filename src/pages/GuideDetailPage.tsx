import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Lightbulb } from 'lucide-react';
import { directoryService } from '../services/directoryService';
import { useI18n } from '../context/I18nContext';
import { useDirectory } from '../context/DirectoryContext';
import { ImageWithFallback } from '../components/ui/ImageWithFallback';
import { GuideCard } from '../components/ui/GuideCard';
import { NotFoundPage } from './LegalPages';

export function GuideDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang } = useI18n();
  const { openQuickBook } = useDirectory();

  const guide = slug ? directoryService.getGuideBySlug(slug) : undefined;
  if (!guide) return <NotFoundPage />;

  const relatedService = directoryService.getServiceById(guide.relatedServiceId);
  const otherGuides = directoryService
    .getGuides()
    .filter((g) => g.id !== guide.id)
    .slice(0, 3);

  const title = lang === 'bn' ? guide.titleBn : guide.title;
  const excerpt = lang === 'bn' ? guide.excerptBn : guide.excerpt;

  return (
    <div className="py-10 lg:py-14">
      <div className="hf-container">
        <Link
          to="/guides"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#0F172A] mb-6"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          All Fix Guides
        </Link>

        <article className="max-w-3xl mx-auto">
          <div className="text-xs font-medium text-[#475569] flex flex-wrap items-center gap-2 mb-3">
            <span className="font-semibold text-[#2563EB]">
              {lang === 'bn' ? guide.categoryBn : guide.category}
            </span>
            <span aria-hidden="true">·</span>
            <span>{lang === 'bn' ? guide.areaLabelBn : guide.areaLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{guide.readMinutes} min read</span>
            <span aria-hidden="true">·</span>
            <span>{guide.publishedAt}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A] leading-tight">
            {title}
          </h1>

          <p className="text-base sm:text-lg text-[#475569] mt-4 leading-relaxed">{excerpt}</p>

          <div className="mt-5 pb-6 border-b border-[#E2E8F0] text-sm">
            <span className="font-semibold text-[#0F172A]">{guide.authorName}</span>
            <span className="text-[#475569]"> — {guide.authorRole}</span>
          </div>

          {guide.coverUrl && (
            <div className="mt-7 rounded-[20px] overflow-hidden border border-[#E2E8F0] aspect-[16/9] bg-[#EEF2F7]">
              <ImageWithFallback
                src={guide.coverUrl}
                alt={title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="mt-8 space-y-8">
            {guide.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-xl font-bold text-[#0F172A]">{section.heading}</h2>
                <p className="text-base text-[#0F172A]/85 mt-2.5 leading-relaxed">
                  {section.body}
                </p>
                {section.tip && (
                  <div className="mt-4 rounded-2xl bg-[#EEF2F7]/75 border border-[#E2E8F0] p-4 flex items-start gap-3 text-sm text-[#0F172A]">
                    <Lightbulb className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                    <p className="leading-relaxed">
                      <strong>Technician Tip:</strong> {section.tip}
                    </p>
                  </div>
                )}
              </section>
            ))}
          </div>

          {relatedService && (
            <div className="mt-10 hf-card p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#F8FAFC]">
              <div>
                <div className="text-xs font-semibold text-[#2563EB]">NEED A PRO FOR THIS?</div>
                <h3 className="text-lg font-bold text-[#0F172A] mt-1">
                  Book Verified {relatedService.name} in Dhaka
                </h3>
                <p className="text-xs text-[#475569] mt-1">
                  Upfront BDT rate card · {relatedService.warrantyDays}-day service warranty
                </p>
              </div>
              <button
                type="button"
                onClick={() => openQuickBook({ mode: 'auto', serviceId: relatedService.id })}
                className="px-5 py-3 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
              >
                Book Now
              </button>
            </div>
          )}
        </article>

        <section className="mt-16 pt-12 border-t border-[#E2E8F0]">
          <h2 className="text-2xl font-bold text-[#0F172A] mb-6">More Fix Guides</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {otherGuides.map((g) => (
              <GuideCard key={g.id} guide={g} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
