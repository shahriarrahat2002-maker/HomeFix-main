import { useState } from 'react';
import { directoryService } from '../services/directoryService';
import { useI18n } from '../context/I18nContext';
import type { ServiceCategory } from '../types/models';
import { ServiceCard } from '../components/ui/ServiceCard';

const CATEGORIES: Array<'All' | ServiceCategory> = [
  'All',
  'Cooling & AC',
  'Home Appliances',
  'Electrical & Power',
  'Plumbing & Water',
  'Internet & Security',
  'Home Improvement',
];

export function ServicesPage() {
  const { t } = useI18n();
  const services = directoryService.getServices();
  const [selectedCategory, setSelectedCategory] = useState<'All' | ServiceCategory>('All');

  const visible =
    selectedCategory === 'All'
      ? services
      : services.filter((s) => s.category === selectedCategory);

  return (
    <div className="py-10 lg:py-14">
      <div className="hf-container">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#2563EB] mb-2">17 HOME SERVICES</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A]">
            {t('exploreByServiceTitle')}
          </h1>
          <p className="text-sm sm:text-base text-[#475569] mt-2 leading-relaxed">
            Every category shows transparent visit fees, standard Dhaka BDT rate ranges, warranty coverage, and verified experts ready to help.
          </p>
        </div>

        <div className="mt-7 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-[#0F172A] text-white'
                  : 'bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {visible.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              technicianCount={directoryService.getTechnicianCountForService(service.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
