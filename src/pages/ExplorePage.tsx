import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  LayoutGrid,
  List,
  Map as MapIcon,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { directoryService } from '../services/directoryService';
import { useI18n } from '../context/I18nContext';
import { useDirectory } from '../context/DirectoryContext';
import type {
  ExpertEntityFilter,
  ExpertSortOption,
  ExploreFilters,
  PriceLevel,
} from '../types/models';
import { formatBdt, paginateItems } from '../utils/directoryFilters';
import { ExpertCard } from '../components/ui/ExpertCard';
import { EmptyState } from '../components/ui/EmptyState';
import { DhakaGoogleMap, type DhakaMapMarker } from '../components/maps/DhakaGoogleMap';

const PAGE_SIZE = 9;

export function ExplorePage() {
  const { lang, t } = useI18n();
  const { openQuickBook } = useDirectory();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const services = directoryService.getServices();
  const areas = directoryService.getAreas();
  const areasById = useMemo(
    () => Object.fromEntries(areas.map((a) => [a.id, a])),
    [areas],
  );

  const filters: ExploreFilters = {
    query: searchParams.get('q') ?? '',
    serviceId: searchParams.get('service') ?? '',
    areaId: searchParams.get('area') ?? '',
    minRating: Number(searchParams.get('rating') ?? '0') || 0,
    priceLevel: (Number(searchParams.get('price') ?? '0') as PriceLevel | 0) || 0,
    onlineOnly: searchParams.get('online') === '1',
    verifiedOnly: searchParams.get('verified') === '1',
    entityType: (searchParams.get('type') as ExpertEntityFilter) || 'all',
    sort: (searchParams.get('sort') as ExpertSortOption) || 'rating',
  };

  const viewParam = searchParams.get('view');
  const viewMode = viewParam === 'list' ? 'list' : viewParam === 'map' ? 'map' : 'grid';
  const currentPage = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);

  const updateParams = (patch: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (!v) next.delete(k);
      else next.set(k, v);
    }
    if (resetPage) next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const resetAllFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const matchingListings = useMemo(
    () => directoryService.searchListings(filters),
    [
      filters.query,
      filters.serviceId,
      filters.areaId,
      filters.minRating,
      filters.priceLevel,
      filters.onlineOnly,
      filters.verifiedOnly,
      filters.entityType,
      filters.sort,
    ],
  );

  const { items: pageItems, totalPages, safePage } = paginateItems(
    matchingListings,
    currentPage,
    PAGE_SIZE,
  );

  const exploreMapMarkers: DhakaMapMarker[] = useMemo(() => {
    return matchingListings.map((item, idx) => {
      const area = areasById[item.primaryAreaId];
      const baseLat = area?.lat ?? 23.7808;
      const baseLng = area?.lng ?? 90.4006;
      const offsetLat = ((idx % 5) - 2) * 0.0022;
      const offsetLng = ((Math.floor(idx / 5) % 5) - 2) * 0.0022;
      return {
        id: item.id,
        lat: baseLat + offsetLat,
        lng: baseLng + offsetLng,
        title: lang === 'bn' ? item.nameBn : item.name,
        subtitle: `${lang === 'bn' ? item.specialtyBn : item.specialty} · ${area?.name ?? 'Dhaka'}`,
        meta: `★ ${item.rating.toFixed(1)} (${item.ratingCount}) · From ${formatBdt(item.startingPrice)}`,
        tone: item.kind === 'shop' ? 'shop' : 'technician',
        actionLabel: 'View Profile',
        onAction: () =>
          navigate(item.kind === 'shop' ? `/shops/${item.slugOrId}` : `/technicians/${item.id}`),
      };
    });
  }, [matchingListings, areasById, lang, navigate]);

  const activeFilterCount = [
    filters.query,
    filters.serviceId,
    filters.areaId,
    filters.minRating > 0 ? 'r' : '',
    filters.priceLevel > 0 ? 'p' : '',
    filters.onlineOnly ? 'o' : '',
    filters.verifiedOnly ? 'v' : '',
    filters.entityType !== 'all' ? 'e' : '',
  ].filter(Boolean).length;

  const filterForm = (
    <div className="space-y-5">
      <div>
        <label htmlFor="explore-q" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
          Search name or skill
        </label>
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#475569] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="explore-q"
            type="search"
            value={filters.query}
            onChange={(e) => updateParams({ q: e.target.value || null })}
            placeholder="AC, inverter, Kamrul, mesh..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#0F172A]"
          />
        </div>
      </div>

      <div>
        <span className="block text-xs font-semibold text-[#0F172A] mb-1.5">Provider type</span>
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'individual', label: 'Individual' },
              { id: 'shop', label: 'Shop' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => updateParams({ type: opt.id === 'all' ? null : opt.id })}
              className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors ${
                filters.entityType === opt.id
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="explore-service" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
          Service
        </label>
        <select
          id="explore-service"
          value={filters.serviceId}
          onChange={(e) => updateParams({ service: e.target.value || null })}
          className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#0F172A]"
        >
          <option value="">All services (17)</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {lang === 'bn' ? s.nameBn : s.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="explore-area" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
          Dhaka Area
        </label>
        <select
          id="explore-area"
          value={filters.areaId}
          onChange={(e) => updateParams({ area: e.target.value || null })}
          className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#0F172A]"
        >
          <option value="">All Dhaka areas (18)</option>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {lang === 'bn' ? a.nameBn : a.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="explore-rating" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
          Minimum rating
        </label>
        <select
          id="explore-rating"
          value={String(filters.minRating)}
          onChange={(e) => updateParams({ rating: e.target.value === '0' ? null : e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#0F172A]"
        >
          <option value="0">Any rating</option>
          <option value="4.8">4.8★ & up</option>
          <option value="4.5">4.5★ & up</option>
          <option value="4.0">4.0★ & up</option>
        </select>
      </div>

      <div>
        <span className="block text-xs font-semibold text-[#0F172A] mb-1.5">Price level</span>
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
          {(
            [
              { val: 0, label: 'Any' },
              { val: 1, label: '৳' },
              { val: 2, label: '৳৳' },
              { val: 3, label: '৳৳৳' },
            ] as const
          ).map((p) => (
            <button
              key={p.val}
              type="button"
              onClick={() => updateParams({ price: p.val === 0 ? null : String(p.val) })}
              className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filters.priceLevel === p.val
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0]">
        <label className="flex items-center gap-2.5 text-sm text-[#0F172A] cursor-pointer">
          <input
            type="checkbox"
            checked={filters.onlineOnly}
            onChange={(e) => updateParams({ online: e.target.checked ? '1' : null })}
            className="w-4 h-4 accent-[#2563EB] rounded"
          />
          <span>Available now (Online)</span>
        </label>
        <label className="flex items-center gap-2.5 text-sm text-[#0F172A] cursor-pointer">
          <input
            type="checkbox"
            checked={filters.verifiedOnly}
            onChange={(e) => updateParams({ verified: e.target.checked ? '1' : null })}
            className="w-4 h-4 accent-[#047857] rounded"
          />
          <span>Verified pros & shops only</span>
        </label>
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={resetAllFilters}
          className="w-full py-2.5 rounded-full text-xs font-semibold text-[#0F172A] border border-[#E2E8F0] hover:border-[#0F172A]/40 transition-colors"
        >
          {t('clearFilters')} ({activeFilterCount})
        </button>
      )}
    </div>
  );

  return (
    <div className="py-10 lg:py-14">
      <div className="hf-container">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E2E8F0]">
          <div>
            <p className="text-xs font-semibold text-[#2563EB] mb-2">DHAKA DIRECTORY</p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A]">Explore Experts</h1>
            <p className="text-sm sm:text-base text-[#475569] mt-2">
              Compare verified individual technicians and repair shops across 18 Dhaka areas.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              openQuickBook({
                mode: 'auto',
                serviceId: filters.serviceId || undefined,
                areaId: filters.areaId || undefined,
              })
            }
            className="px-5 py-3 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap self-start md:self-auto"
          >
            Instant Auto-Dispatch
          </button>
        </div>

        {/* Main Grid */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Desktop Filter Sidebar */}
          <aside
            aria-label="Directory filters"
            className="hidden lg:block lg:col-span-3 hf-card p-5 sticky top-24"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-[#0F172A]">{t('filters')}</h2>
              {activeFilterCount > 0 && (
                <span className="text-xs font-semibold text-[#2563EB] tabular-nums">
                  {activeFilterCount} active
                </span>
              )}
            </div>
            {filterForm}
          </aside>

          {/* Listings Column */}
          <div className="lg:col-span-9">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#E2E8F0] bg-white text-sm font-semibold text-[#0F172A]"
                >
                  <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                  {t('filters')}
                  {activeFilterCount > 0 && ` (${activeFilterCount})`}
                </button>
                <p className="text-sm text-[#475569] tabular-nums">
                  Showing <strong className="text-[#0F172A]">{matchingListings.length}</strong>{' '}
                  {matchingListings.length === 1 ? 'expert' : 'experts'}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <label htmlFor="explore-sort" className="text-xs font-medium text-[#475569] hidden sm:inline">
                  {t('sortBy')}
                </label>
                <select
                  id="explore-sort"
                  value={filters.sort}
                  onChange={(e) => updateParams({ sort: e.target.value })}
                  className="px-3.5 py-2 rounded-full border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0F172A]"
                >
                  <option value="rating">Highest rated</option>
                  <option value="price_asc">Lowest price</option>
                  <option value="price_desc">Highest price</option>
                  <option value="response">Fastest response</option>
                  <option value="jobs">Most jobs done</option>
                </select>

                <div
                  role="group"
                  aria-label="View layout"
                  className="inline-flex items-center p-1 rounded-full border border-[#E2E8F0] bg-white"
                >
                  <button
                    type="button"
                    onClick={() => updateParams({ view: null }, false)}
                    aria-label="Grid view"
                    aria-pressed={viewMode === 'grid'}
                    className={`p-1.5 rounded-full transition-colors ${
                      viewMode === 'grid' ? 'bg-[#0F172A] text-white' : 'text-[#475569]'
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateParams({ view: 'list' }, false)}
                    aria-label="List view"
                    aria-pressed={viewMode === 'list'}
                    className={`p-1.5 rounded-full transition-colors ${
                      viewMode === 'list' ? 'bg-[#0F172A] text-white' : 'text-[#475569]'
                    }`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateParams({ view: 'map' }, false)}
                    aria-label="Map view"
                    aria-pressed={viewMode === 'map'}
                    className={`p-1.5 rounded-full transition-colors ${
                      viewMode === 'map' ? 'bg-[#0F172A] text-white' : 'text-[#475569]'
                    }`}
                  >
                    <MapIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {pageItems.length === 0 ? (
              <EmptyState
                title={t('noResultsTitle')}
                description={t('noResultsSub')}
                actionLabel={t('clearFilters')}
                onAction={resetAllFilters}
              />
            ) : viewMode === 'map' ? (
              <div className="space-y-4">
                <DhakaGoogleMap
                  markers={exploreMapMarkers}
                  center={
                    filters.areaId && areasById[filters.areaId]
                      ? { lat: areasById[filters.areaId].lat, lng: areasById[filters.areaId].lng }
                      : { lat: 23.7808, lng: 90.4006 }
                  }
                  zoom={filters.areaId ? 14 : 12}
                  heightClassName="h-[520px]"
                  ariaLabel="Explore Dhaka experts map"
                />
                <p className="text-xs text-[#475569]">
                  Green pins show verified individual technicians; slate pins show licensed Dhaka
                  repair shops. Click any pin for rates and profile links.
                </p>
              </div>
            ) : (
              <>
                <div
                  className={
                    viewMode === 'list'
                      ? 'flex flex-col gap-5'
                      : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5'
                  }
                >
                  {pageItems.map((item) => (
                    <ExpertCard key={item.id} item={item} layout={viewMode} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <nav
                    aria-label="Directory pagination"
                    className="mt-10 flex items-center justify-center gap-2 tabular-nums"
                  >
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => updateParams({ page: String(safePage - 1) }, false)}
                      className="px-4 py-2 rounded-full text-xs font-semibold border border-[#E2E8F0] bg-white text-[#0F172A] disabled:opacity-40"
                    >
                      Previous
                    </button>
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => updateParams({ page: String(pageNum) }, false)}
                        aria-current={pageNum === safePage ? 'page' : undefined}
                        className={`w-9 h-9 rounded-full text-xs font-semibold transition-colors ${
                          pageNum === safePage
                            ? 'bg-[#0F172A] text-white'
                            : 'bg-white border border-[#E2E8F0] text-[#0F172A] hover:border-[#0F172A]/40'
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => updateParams({ page: String(safePage + 1) }, false)}
                      className="px-4 py-2 rounded-full text-xs font-semibold border border-[#E2E8F0] bg-white text-[#0F172A] disabled:opacity-40"
                    >
                      Next
                    </button>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter experts"
          className="fixed inset-0 z-50 bg-black/45 flex justify-end lg:hidden"
        >
          <div className="bg-white w-full max-w-sm h-full overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E2E8F0]">
              <h2 className="text-base font-bold text-[#0F172A]">{t('filters')}</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-2 rounded-full border border-[#E2E8F0] text-[#475569]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {filterForm}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-6 w-full py-3 rounded-full text-sm font-semibold text-white bg-[#2563EB]"
            >
              Show {matchingListings.length} results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
