import { Link } from 'react-router-dom';
import { Bookmark, CheckCircle2, Clock, GitCompare, MapPin, Star, Store } from 'lucide-react';
import type { DirectoryListingItem } from '../../types/models';
import { useI18n } from '../../context/I18nContext';
import { useDirectory } from '../../context/DirectoryContext';
import { directoryService } from '../../services/directoryService';
import { formatBDT, getPriceLevelSymbol } from '../../utils/directoryFilters';
import { ImageWithFallback } from './ImageWithFallback';

interface ExpertCardProps {
  item: DirectoryListingItem;
  layout?: 'grid' | 'list';
}

export function ExpertCard({ item, layout = 'grid' }: ExpertCardProps) {
  const { lang, t } = useI18n();
  const { isSaved, toggleSave, isCompared, toggleCompare, openQuickBook } = useDirectory();

  const area = directoryService.getAreaById(item.primaryAreaId);
  const displayName = lang === 'bn' ? item.nameBn : item.name;
  const displaySpecialty = lang === 'bn' ? item.specialtyBn : item.specialty;
  const displayTagline = lang === 'bn' ? item.taglineBn : item.tagline;
  const displayArea = area ? (lang === 'bn' ? area.nameBn : area.name) : item.primaryAreaId;

  const profilePath =
    item.kind === 'shop' ? `/shops/${item.slugOrId}` : `/technicians/${item.slugOrId}`;
  const saved = isSaved(item.id);
  const compared = isCompared(item.id);

  if (layout === 'list') {
    return (
      <article className="hf-card p-5 transition-transform duration-200 hover:-translate-y-0.5">
        <div className="flex flex-col sm:flex-row gap-5 items-stretch">
          <Link
            to={profilePath}
            className="sm:w-52 h-44 sm:h-auto shrink-0 rounded-[14px] overflow-hidden bg-[#EEF2F7] block"
          >
            <ImageWithFallback
              src={item.photoUrl}
              alt={`${displayName} — ${displaySpecialty}`}
              fallbackLabel={displayName}
              className="w-full h-full object-cover"
            />
          </Link>

          <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] mb-1.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-medium text-[#0F172A]">{displaySpecialty}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
                    {displayArea}
                    {item.areaIds.length > 1 && ` +${item.areaIds.length - 1}`}
                  </span>
                  {item.kind === 'shop' && item.staffCount && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Store className="w-3.5 h-3.5" aria-hidden="true" />
                        {item.staffCount} staff
                      </span>
                    </>
                  )}
                </div>

                {item.isVerified && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857]">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    {t('verified')}
                  </span>
                )}
              </div>

              <Link to={profilePath} className="group inline-block">
                <h3 className="text-lg font-semibold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                  {displayName}
                </h3>
              </Link>

              <p className="text-sm text-[#475569] mt-1 line-clamp-2">{displayTagline}</p>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-sm tabular-nums">
                <span className="inline-flex items-center gap-1 font-semibold text-[#0F172A]">
                  <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
                  {item.rating.toFixed(1)}
                  <span className="font-normal text-[#475569]">({item.ratingCount})</span>
                </span>
                <span className="text-[#E2E8F0]" aria-hidden="true">·</span>
                <span className="font-medium text-[#0F172A]">{getPriceLevelSymbol(item.priceLevel)}</span>
                <span className="text-[#E2E8F0]" aria-hidden="true">·</span>
                <span className="text-[#475569]">
                  {t('fromPrice')} <strong className="text-[#0F172A]">{formatBDT(item.startingPrice)}</strong>
                </span>
                <span className="text-[#E2E8F0]" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#475569]">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  ~{item.responseMinutes} {t('minReply')}
                </span>
                <span className="text-[#E2E8F0]" aria-hidden="true">·</span>
                <span className={item.isOnline ? 'text-[#047857] font-medium' : 'text-[#475569]'}>
                  {item.isOnline ? t('onlineNow') : t('offline')}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleSave(item.id, displayName)}
                  aria-label={`${saved ? 'Remove' : 'Save'} ${displayName}`}
                  aria-pressed={saved}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    saved
                      ? 'bg-[#EEF2F7] border-[#0F172A]/20 text-[#0F172A]'
                      : 'bg-white border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] hover:border-[#0F172A]/30'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-[#2563EB] text-[#2563EB]' : ''}`} aria-hidden="true" />
                  {saved ? t('saved') : t('save')}
                </button>
                <button
                  type="button"
                  onClick={() => toggleCompare(item.id, displayName)}
                  aria-label={`Compare ${displayName}`}
                  aria-pressed={compared}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    compared
                      ? 'bg-[#0F172A] border-[#0F172A] text-white'
                      : 'bg-white border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] hover:border-[#0F172A]/30'
                  }`}
                >
                  <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
                  {compared ? t('comparing') : t('compare')}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  to={profilePath}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-[#0F172A] border border-[#E2E8F0] hover:border-[#0F172A]/40 transition-colors whitespace-nowrap shrink-0"
                >
                  {t('viewProfile')}
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    openQuickBook({
                      mode: 'direct',
                      entityKind: item.kind,
                      entityId: item.id,
                      entityName: displayName,
                      serviceId: item.serviceIds[0],
                      areaId: item.primaryAreaId,
                    })
                  }
                  className="px-4 py-2 rounded-full text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
                >
                  {t('bookNow')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="hf-card hf-lift h-full overflow-hidden flex flex-col">
      <Link to={profilePath} className="relative block aspect-[4/3] bg-[#EEF2F7] overflow-hidden">
        <ImageWithFallback
          src={item.photoUrl}
          alt={`${displayName} — ${displaySpecialty}`}
          fallbackLabel={displayName}
          className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.03]"
        />
      </Link>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#475569] mb-1.5">
            <span className="truncate font-medium text-[#0F172A]">{displaySpecialty}</span>
            {item.isVerified && (
              <span className="inline-flex items-center gap-1 font-semibold text-[#047857] shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                {t('verified')}
              </span>
            )}
          </div>

          <Link to={profilePath} className="group block">
            <h3 className="text-lg font-semibold text-[#0F172A] group-hover:text-[#2563EB] transition-colors truncate">
              {displayName}
            </h3>
          </Link>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5 text-sm tabular-nums">
            <span className="inline-flex items-center gap-1 font-semibold text-[#0F172A]">
              <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
              {item.rating.toFixed(1)}
              <span className="font-normal text-[#475569]">({item.ratingCount})</span>
            </span>
            <span className="text-[#475569]" aria-hidden="true">·</span>
            <span className="font-medium text-[#0F172A]">{getPriceLevelSymbol(item.priceLevel)}</span>
            <span className="text-[#475569]" aria-hidden="true">·</span>
            <span className="text-[#475569] truncate">{displayArea}</span>
          </div>

          <p className="text-sm text-[#475569] mt-2.5 line-clamp-2 leading-relaxed">
            {displayTagline}
          </p>
        </div>

        <div className="pt-3.5 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
          <div className="text-xs text-[#475569] tabular-nums min-w-0">
            <div className="whitespace-nowrap">
              {t('fromPrice')}{' '}
              <strong className="text-[#0F172A] text-sm">{formatBDT(item.startingPrice)}</strong>
            </div>
            <div
              className={`whitespace-nowrap truncate mt-0.5 ${
                item.isOnline ? 'text-[#047857] font-medium' : 'text-[#475569]'
              }`}
            >
              {item.isOnline ? t('onlineNow') : t('offline')}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => toggleSave(item.id, displayName)}
              aria-label={`${saved ? 'Remove' : 'Save'} ${displayName}`}
              aria-pressed={saved}
              className={`p-1.5 rounded-full border transition-colors ${
                saved
                  ? 'bg-[#EEF2F7] border-[#0F172A]/20 text-[#2563EB]'
                  : 'bg-white border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-[#2563EB]' : ''}`} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => toggleCompare(item.id, displayName)}
              aria-label={`Compare ${displayName}`}
              aria-pressed={compared}
              className={`p-1.5 rounded-full border transition-colors ${
                compared
                  ? 'bg-[#0F172A] border-[#0F172A] text-white'
                  : 'bg-white border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <Link
              to={profilePath}
              className="px-3 py-1.5 rounded-full text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#2563EB] transition-colors whitespace-nowrap shrink-0"
            >
              {t('viewProfile')}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
