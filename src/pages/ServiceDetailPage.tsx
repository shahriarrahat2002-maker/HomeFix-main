import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, ShieldCheck, Wallet } from 'lucide-react';
import { directoryService } from '../services/directoryService';
import { useI18n } from '../context/I18nContext';
import { useDirectory } from '../context/DirectoryContext';
import { buildDirectoryListings, formatBDT } from '../utils/directoryFilters';
import { ServiceIcon } from '../components/ui/ServiceIcon';
import { ExpertCard } from '../components/ui/ExpertCard';
import { NotFoundPage } from './LegalPages';

export function ServiceDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang } = useI18n();
  const { openQuickBook } = useDirectory();

  const service = slug ? directoryService.getServiceBySlug(slug) : undefined;
  if (!service) return <NotFoundPage />;

  const matchingTechs = directoryService.getTechniciansForService(service.id);
  const listings = buildDirectoryListings(
    matchingTechs,
    [],
    directoryService.getServices(),
  );

  const name = lang === 'bn' ? service.nameBn : service.name;
  const description = lang === 'bn' ? service.descriptionBn : service.description;

  return (
    <div className="py-10 lg:py-14">
      <div className="hf-container">
        <Link
          to="/services"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#0F172A] mb-6"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          All services
        </Link>

        {/* Hero Summary */}
        <div className="hf-card p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-[#EEF2F7] text-[#2563EB] flex items-center justify-center">
                <ServiceIcon name={service.icon} className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold text-[#475569]">
                {lang === 'bn' ? service.categoryBn : service.category}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A]">{name}</h1>
            <p className="text-base text-[#475569] mt-3 leading-relaxed max-w-2xl">
              {description}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => openQuickBook({ mode: 'auto', serviceId: service.id })}
                className="px-6 py-3 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors"
              >
                Book {service.name}
              </button>
              <Link
                to={`/explore?service=${service.id}`}
                className="px-6 py-3 rounded-full text-sm font-semibold text-[#0F172A] border border-[#E2E8F0] hover:border-[#0F172A]/40 transition-colors"
              >
                Filter in Explore ({matchingTechs.length})
              </Link>
            </div>
          </div>

          {/* Standard Rate Card */}
          <div className="lg:col-span-4 rounded-[18px] bg-[#F8FAFC] border border-[#E2E8F0] p-5 space-y-4 tabular-nums">
            <h2 className="text-sm font-bold text-[#0F172A]">Standard Dhaka Rate Card</h2>
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                <dt className="text-[#475569] inline-flex items-center gap-1.5">
                  <Wallet className="w-4 h-4" aria-hidden="true" />
                  Visit / Diagnosis Fee
                </dt>
                <dd className="font-bold text-[#0F172A]">{formatBDT(service.visitFee)}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                <dt className="text-[#475569]">Standard Starting Rate</dt>
                <dd className="font-bold text-[#0F172A]">{formatBDT(service.basePrice)}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                <dt className="text-[#475569]">Approved Price Range</dt>
                <dd className="font-semibold text-[#0F172A]">
                  {formatBDT(service.minPrice)} – {formatBDT(service.maxPrice)}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                <dt className="text-[#475569] inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                  Service Warranty
                </dt>
                <dd className="font-semibold text-[#047857]">{service.warrantyDays} days</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#475569] inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4" aria-hidden="true" />
                  Target Arrival SLA
                </dt>
                <dd className="font-semibold text-[#0F172A]">~{service.slaMinutes} mins</dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Matching Technicians */}
        <section className="mt-14">
          <h2 className="text-2xl font-bold text-[#0F172A] mb-6">
            Verified Specialists for {name} ({listings.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((item) => (
              <ExpertCard key={item.id} item={item} />
            ))}
          </div>
        </section>

        {/* FAQs */}
        {service.faqs.length > 0 && (
          <section className="mt-14 max-w-3xl">
            <h2 className="text-2xl font-bold text-[#0F172A] mb-5">Frequently Asked Questions</h2>
            <div className="space-y-4">
              {service.faqs.map((faq) => (
                <div key={faq.question} className="hf-card p-5">
                  <h3 className="text-base font-semibold text-[#0F172A]">
                    {lang === 'bn' ? faq.questionBn : faq.question}
                  </h3>
                  <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                    {lang === 'bn' ? faq.answerBn : faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
