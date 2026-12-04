import { Link } from 'react-router-dom';
import { CheckCircle2, GitCompare, Star, X } from 'lucide-react';
import { useDirectory } from '../../context/DirectoryContext';
import { directoryService } from '../../services/directoryService';
import { formatBDT, getPriceLevelSymbol } from '../../utils/directoryFilters';

export function CompareBar() {
  const {
    compareIds,
    toggleCompare,
    clearCompare,
    compareModalOpen,
    setCompareModalOpen,
    openQuickBook,
  } = useDirectory();

  if (compareIds.length === 0) return null;

  const allListings = directoryService.getAllListings();
  const items = compareIds
    .map((id) => allListings.find((item) => item.id === id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <>
      <div
        role="region"
        aria-label="Compare selected experts"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl bg-[#0F172A] text-white rounded-full px-5 py-3 shadow-xl flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3 min-w-0">
          <GitCompare className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
          <span className="text-sm font-medium truncate">
            Comparing {items.length}/3: {items.map((i) => i.name).join(', ')}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={clearCompare}
            className="px-3 py-1.5 rounded-full text-xs text-white/75 hover:text-white transition-colors"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => setCompareModalOpen(true)}
            className="px-4 py-1.5 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors whitespace-nowrap"
          >
            Compare Now
          </button>
        </div>
      </div>

      {compareModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="compare-modal-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-[24px] border border-[#E2E8F0] max-w-4xl w-full max-h-[85vh] overflow-auto p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
              <div>
                <h2 id="compare-modal-title" className="text-xl font-bold text-[#0F172A]">
                  Compare Experts ({items.length})
                </h2>
                <p className="text-sm text-[#475569]">
                  Side-by-side ratings, response speed, starting prices, and Dhaka coverage.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                aria-label="Close comparison"
                className="p-2 rounded-full border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
              {items.map((item) => {
                const primaryArea = directoryService.getAreaById(item.primaryAreaId)?.name ?? item.primaryAreaId;
                const profilePath =
                  item.kind === 'shop' ? `/shops/${item.slugOrId}` : `/technicians/${item.slugOrId}`;
                return (
                  <div
                    key={item.id}
                    className="rounded-[18px] border border-[#E2E8F0] p-5 bg-[#F8FAFC] flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs text-[#475569]">{item.specialty}</div>
                          <Link
                            to={profilePath}
                            onClick={() => setCompareModalOpen(false)}
                            className="text-base font-bold text-[#0F172A] hover:text-[#2563EB]"
                          >
                            {item.name}
                          </Link>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCompare(item.id, item.name)}
                          aria-label={`Remove ${item.name} from compare`}
                          className="p-1 text-[#475569] hover:text-[#DC2626]"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <dl className="mt-4 space-y-2.5 text-sm tabular-nums">
                        <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
                          <dt className="text-[#475569]">Rating</dt>
                          <dd className="font-semibold inline-flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
                            {item.rating.toFixed(1)} ({item.ratingCount})
                          </dd>
                        </div>
                        <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
                          <dt className="text-[#475569]">Starting price</dt>
                          <dd className="font-semibold">
                            {formatBDT(item.startingPrice)} ({getPriceLevelSymbol(item.priceLevel)})
                          </dd>
                        </div>
                        <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
                          <dt className="text-[#475569]">Response time</dt>
                          <dd className="font-medium">~{item.responseMinutes} mins</dd>
                        </div>
                        <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
                          <dt className="text-[#475569]">Jobs completed</dt>
                          <dd className="font-medium">{item.jobsCompleted}</dd>
                        </div>
                        <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
                          <dt className="text-[#475569]">Primary area</dt>
                          <dd className="font-medium">{primaryArea}</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-[#475569]">Verification</dt>
                          <dd className="font-medium">
                            {item.isVerified ? (
                              <span className="inline-flex items-center gap-1 text-[#047857]">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                Verified
                              </span>
                            ) : (
                              'In review'
                            )}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setCompareModalOpen(false);
                        openQuickBook({
                          mode: 'direct',
                          entityKind: item.kind,
                          entityId: item.id,
                          entityName: item.name,
                          serviceId: item.serviceIds[0],
                          areaId: item.primaryAreaId,
                        });
                      }}
                      className="w-full py-2.5 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors"
                    >
                      {item.kind === 'shop' ? 'Book Shop' : `Book ${item.name.split(' ')[0]}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
