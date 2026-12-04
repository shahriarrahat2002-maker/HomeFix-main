import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin, Search } from 'lucide-react';
import { directoryService } from '../services/directoryService';
import { useI18n } from '../context/I18nContext';

export function AreasPage() {
  const { lang } = useI18n();
  const areas = directoryService.getAreas();
  const [query, setQuery] = useState('');
  const [zone, setZone] = useState<'All' | 'North' | 'Central' | 'South' | 'East'>('All');

  const filtered = areas.filter((a) => {
    if (zone !== 'All' && a.zone !== zone) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        a.name.toLowerCase().includes(q) ||
        a.nameBn.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="py-10 lg:py-14">
      <div className="hf-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#2563EB] mb-2">18 DHAKA NEIGHBORHOODS</p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A]">Service Areas Across Dhaka</h1>
            <p className="text-sm sm:text-base text-[#475569] mt-2">
              Browse verified local technicians and repair shops stationed near your neighborhood for faster arrivals.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="w-4 h-4 text-[#475569] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search area (e.g. Uttara)"
              aria-label="Search Dhaka areas"
              className="w-full pl-10 pr-4 py-2.5 rounded-full border border-[#E2E8F0] bg-white text-sm"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {(['All', 'Central', 'North', 'East', 'South'] as const).map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setZone(z)}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                zone === z
                  ? 'bg-[#0F172A] text-white'
                  : 'bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {z === 'All' ? 'All Zones' : `${z} Dhaka`}
            </button>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((area) => {
            const techCount = directoryService.getTechnicianCountForArea(area.id);
            const shopCount = directoryService.getShopsForArea(area.id).length;
            return (
              <Link
                key={area.id}
                to={`/areas/${area.slug}`}
                className="group hf-card p-6 flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-transform"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569]">
                      <MapPin className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                      {area.zone} Dhaka
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#475569] group-hover:text-[#2563EB]" aria-hidden="true" />
                  </div>
                  <h2 className="text-xl font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                    {lang === 'bn' ? area.nameBn : area.name}
                    <span className="text-sm font-normal text-[#475569] ml-2">
                      {lang === 'bn' ? area.name : area.nameBn}
                    </span>
                  </h2>
                  <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                    {lang === 'bn' ? area.descriptionBn : area.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] text-xs font-medium text-[#0F172A] tabular-nums">
                  {techCount} technicians · {shopCount} repair shops
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
