/** Lightweight fallback shown while a lazily-loaded page chunk downloads. */
export function PageLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-[55vh] flex flex-col items-center justify-center gap-3 text-sm text-[#475569]"
    >
      <span
        aria-hidden="true"
        className="w-9 h-9 rounded-full border-[3px] border-[#E2E8F0] border-t-[#2563EB]"
        style={{ animation: 'hf-spin 0.8s linear infinite' }}
      />
      {label}
    </div>
  );
}
