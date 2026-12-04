import { Link } from 'react-router-dom';
import { Wrench } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';

/** HomeFix wordmark: wrench tile + name, linking home. */
export function BrandLogo({ className = '' }: { className?: string }) {
  const { t } = useI18n();
  return (
    <Link
      to="/"
      aria-label={`${t('brand')} home`}
      className={`inline-flex items-center gap-2.5 text-xl font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 ${className}`}
    >
      <span
        aria-hidden="true"
        className="w-8 h-8 rounded-[10px] bg-[#2563EB] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(37,99,235,0.35)]"
      >
        <Wrench className="w-4 h-4" strokeWidth={2.5} />
      </span>
      <span>
        {t('brand')}
        <span className="text-[#2563EB]">.</span>
      </span>
    </Link>
  );
}
