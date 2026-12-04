import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  MapPin,
  Share2,
  Star,
  Users,
} from 'lucide-react';
import { directoryService } from '../services/directoryService';
import { useI18n } from '../context/I18nContext';
import { useDirectory } from '../context/DirectoryContext';
import { buildDirectoryListings, formatBDT, getPriceLevelSymbol } from '../utils/directoryFilters';
import { ImageWithFallback } from '../components/ui/ImageWithFallback';
import { ExpertCard } from '../components/ui/ExpertCard';
import { NotFoundPage } from './LegalPages';

export function ShopProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { lang, t } = useI18n();
  const { isSaved, toggleSave, openQuickBook, pushToast } = useDirectory();

  const shop = id ? directoryService.getShopBySlugOrId(id) : undefined;
  if (!shop) return <NotFoundPage />;

  const staff = directoryService.getStaffForShop(shop);
  const staffListings = buildDirectoryListings(staff, [], directoryService.getServices());
  const reviews = directoryService.getReviewsForShop(shop.id);

  const name = lang === 'bn' ? shop.nameBn : shop.name;
  const about = lang === 'bn' ? shop.aboutBn : shop.about;
  const saved = isSaved(shop.id);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      pushToast('Shop link copied to clipboard', 'success');
    } catch {
      pushToast('Shop link ready to share', 'info');
    }
  };

  return (
    <div className="py-10 lg:py-14">
      <div className="hf-container">
        <Link
          to="/explore?type=shop"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#0F172A] mb-6"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          All verified repair shops
        </Link>

        {/* Cover & Header */}
        <section className="hf-card overflow-hidden">
          <div className="aspect-[21/8] min-h-[200px] bg-[#EEF2F7]">
            <ImageWithFallback
              src={shop.coverUrl}
              alt={`${name} workshop in Dhaka`}
              fallbackLabel={name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs mb-2">
                <span className="font-semibold text-[#2563EB]">VERIFIED REPAIR SHOP</span>
                {shop.isVerified && (
                  <>
                    <span className="text-[#E2E8F0]" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#047857]">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Trade License Verified
                    </span>
                  </>
                )}
                <span className="text-[#E2E8F0]" aria-hidden="true">·</span>
                <span className="text-[#475569]">Est. {shop.establishedYear}</span>
              </div>

              <h1 className="text-3xl font-bold text-[#0F172A]">{name}</h1>
              <p className="text-sm sm:text-base text-[#475569] mt-2 leading-relaxed">{about}</p>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm tabular-nums">
                <span className="inline-flex items-center gap-1 font-bold text-[#0F172A]">
                  <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
                  {shop.rating.toFixed(1)} ({shop.ratingCount})
                </span>
                <span className="text-[#475569]">{getPriceLevelSymbol(shop.priceLevel)}</span>
                <span className="inline-flex items-center gap-1 text-[#475569]">
                  <Users className="w-4 h-4" aria-hidden="true" />
                  {staff.length} verified staff
                </span>
                <span className="inline-flex items-center gap-1 text-[#475569]">
                  <Clock className="w-4 h-4" aria-hidden="true" />
                  {shop.hours}
                </span>
              </div>

              <p className="mt-3 text-xs text-[#475569] inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                {shop.address}
              </p>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap lg:flex-col gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  openQuickBook({
                    mode: 'direct',
                    entityKind: 'shop',
                    entityId: shop.id,
                    entityName: name,
                    serviceId: shop.serviceIds[0],
                    areaId: shop.primaryAreaId,
                  })
                }
                className="px-6 py-3 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
              >
                Book This Shop
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => toggleSave(shop.id, name)}
                  className="flex-1 px-4 py-2.5 rounded-full text-xs font-semibold border border-[#E2E8F0] bg-white text-[#0F172A] inline-flex items-center justify-center gap-1.5"
                >
                  <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-[#2563EB] text-[#2563EB]' : ''}`} aria-hidden="true" />
                  {saved ? t('saved') : t('save')}
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="flex-1 px-4 py-2.5 rounded-full text-xs font-semibold border border-[#E2E8F0] bg-white text-[#0F172A] inline-flex items-center justify-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('share')}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Services Offered */}
        <section className="mt-10 hf-card p-6 sm:p-8">
          <h2 className="text-xl font-bold text-[#0F172A] mb-4">Shop Services & Starting Rates</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            {shop.serviceIds.map((svcId) => {
              const svc = directoryService.getServiceById(svcId);
              if (!svc) return null;
              return (
                <Link
                  key={svc.id}
                  to={`/services/${svc.slug}`}
                  className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 hover:border-[#2563EB] transition-colors"
                >
                  <div className="text-sm font-semibold text-[#0F172A]">
                    {lang === 'bn' ? svc.nameBn : svc.name}
                  </div>
                  <div className="text-xs text-[#475569] mt-1">
                    From <strong className="text-[#0F172A]">{formatBDT(svc.basePrice)}</strong> · {svc.warrantyDays}d warranty
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Staff Roster */}
        <section className="mt-12">
          <h2 className="text-2xl font-bold text-[#0F172A] mb-6">
            Technicians at {name} ({staffListings.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {staffListings.map((item) => (
              <ExpertCard key={item.id} item={item} />
            ))}
          </div>
        </section>

        {/* Shop Reviews */}
        {reviews.length > 0 && (
          <section className="mt-12 hf-card p-6 sm:p-8">
            <h2 className="text-xl font-bold text-[#0F172A] mb-4">
              Recent Shop Reviews ({reviews.length})
            </h2>
            <div className="divide-y divide-[#E2E8F0]">
              {reviews.map((rev) => (
                <div key={rev.id} className="py-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-[#0F172A]">
                      {rev.customerName} · <span className="font-normal text-[#475569]">{rev.customerArea}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
                      {rev.rating}.0
                    </span>
                  </div>
                  <p className="text-sm text-[#475569] mt-1.5 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
