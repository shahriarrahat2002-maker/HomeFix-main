import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin } from 'lucide-react';
import { directoryService } from '../services/directoryService';
import { useI18n } from '../context/I18nContext';
import { useDirectory } from '../context/DirectoryContext';
import { buildDirectoryListings } from '../utils/directoryFilters';
import { ExpertCard } from '../components/ui/ExpertCard';
import { NotFoundPage } from './LegalPages';

export function AreaDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang } = useI18n();
  const { openQuickBook } = useDirectory();

  const area = slug ? directoryService.getAreaBySlug(slug) : undefined;
  if (!area) return <NotFoundPage />;

  const techs = directoryService.getTechniciansForArea(area.id);
  const shops = directoryService.getShopsForArea(area.id);
  const listings = buildDirectoryListings(techs, shops, directoryService.getServices());

  const title = lang === 'bn' ? area.nameBn : area.name;

  return (
    <div className="py-10 lg:py-14">
      <div className="hf-container">
        <Link
          to="/areas"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#0F172A] mb-6"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          All Dhaka areas
        </Link>

        <div className="hf-card p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] mb-2">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              {area.zone} Dhaka · {techs.length} technicians · {shops.length} shops
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A]">
              Home Repair Experts in {title}
            </h1>
            <p className="text-base text-[#475569] mt-2 leading-relaxed">
              {lang === 'bn' ? area.descriptionBn : area.description}
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openQuickBook({ mode: 'auto', areaId: area.id })}
              className="px-6 py-3 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors"
            >
              Book in {area.name}
            </button>
            <Link
              to={`/explore?area=${area.id}`}
              className="px-6 py-3 rounded-full text-sm font-semibold text-[#0F172A] border border-[#E2E8F0] hover:border-[#0F172A]/40"
            >
              Filter in Explore
            </Link>
          </div>
        </div>

        <section className="mt-12">
          <h2 className="text-2xl font-bold text-[#0F172A] mb-6">
            Available Technicians & Shops in {title} ({listings.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((item) => (
              <ExpertCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
