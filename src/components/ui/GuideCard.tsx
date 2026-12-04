import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { FixGuide } from '../../types/models';
import { useI18n } from '../../context/I18nContext';
import { ImageWithFallback } from './ImageWithFallback';

interface GuideCardProps {
  guide: FixGuide;
}

const TONE_CLASSES: Record<FixGuide['accentTone'], string> = {
  warm: 'bg-[#EEF2F7] text-[#0F172A]',
  forest: 'bg-[#ECFDF5] text-[#047857]',
  slate: 'bg-[#F1F5F9] text-[#0F172A]',
  amber: 'bg-[#FEF3C7] text-[#7A4B00]',
};

export function GuideCard({ guide }: GuideCardProps) {
  const { lang } = useI18n();
  const title = lang === 'bn' ? guide.titleBn : guide.title;
  const category = lang === 'bn' ? guide.categoryBn : guide.category;
  const areaLabel = lang === 'bn' ? guide.areaLabelBn : guide.areaLabel;
  const excerpt = lang === 'bn' ? guide.excerptBn : guide.excerpt;

  return (
    <Link
      to={`/guides/${guide.slug}`}
      className="group hf-card hf-lift h-full overflow-hidden flex flex-col"
    >
      {guide.coverUrl ? (
        <div className="aspect-[16/10] bg-[#EEF2F7] overflow-hidden">
          <ImageWithFallback
            src={guide.coverUrl}
            alt={title}
            fallbackLabel={category}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>
      ) : (
        <div
          className={`aspect-[16/10] p-6 flex flex-col justify-between ${TONE_CLASSES[guide.accentTone]}`}
        >
          <span className="text-xs font-semibold tracking-wide opacity-80">
            {category} · {areaLabel}
          </span>
          <p className="text-xl font-bold leading-snug line-clamp-3">{title}</p>
        </div>
      )}

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#475569] mb-2">
            <span className="font-medium text-[#0F172A]">{category}</span>
            <span aria-hidden="true">·</span>
            <span>{areaLabel}</span>
          </div>

          <h3 className="text-lg font-semibold text-[#0F172A] group-hover:text-[#2563EB] transition-colors leading-snug">
            {title}
          </h3>

          <p className="text-sm text-[#475569] mt-2 line-clamp-3 leading-relaxed">
            {excerpt}
          </p>
        </div>

        <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#475569] tabular-nums">
          <span>
            {guide.readMinutes} min read · {guide.publishedAt}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
            Read
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}
