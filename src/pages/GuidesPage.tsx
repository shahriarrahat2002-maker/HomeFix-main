import { useState } from 'react';
import { directoryService } from '../services/directoryService';
import { GuideCard } from '../components/ui/GuideCard';

export function GuidesPage() {
  const guides = directoryService.getGuides();
  const categories = ['All', ...Array.from(new Set(guides.map((g) => g.category)))];
  const [selected, setSelected] = useState('All');

  const visible = selected === 'All' ? guides : guides.filter((g) => g.category === selected);

  return (
    <div className="py-10 lg:py-14">
      <div className="hf-container">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#2563EB] mb-2">HOMEFIX EDITORIAL</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A]">Dhaka Fix Guides</h1>
          <p className="text-sm sm:text-base text-[#475569] mt-2 leading-relaxed">
            Practical troubleshooting checklists, seasonal AC & geyser advice, and energy-saving tips written by verified Dhaka specialists.
          </p>
        </div>

        <div className="mt-7 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelected(cat)}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                selected === cat
                  ? 'bg-[#0F172A] text-white'
                  : 'bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visible.map((guide) => (
            <GuideCard key={guide.id} guide={guide} />
          ))}
        </div>
      </div>
    </div>
  );
}
