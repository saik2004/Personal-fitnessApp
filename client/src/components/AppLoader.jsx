export default function AppLoader({
  label = '',
  size = 'md',
  fullHeight = false,
  className = '',
}) {
  const barSizeClasses = {
    sm: 'w-[2.5px] h-3.5',
    md: 'w-[3px] h-5',
    lg: 'w-[4px] h-7',
  };

  const barClass = barSizeClasses[size] || barSizeClasses.md;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 ${
        fullHeight ? 'min-h-[45vh]' : 'py-6'
      } ${className}`}
    >
      <div className="flex items-center gap-1.5" aria-hidden="true">
        <span
          className={`${barClass} rounded-full bg-pxs-accent shadow-[0_0_10px_rgba(var(--pxs-accent-rgb),0.45)] animate-pulse`}
          style={{ animationDuration: '900ms', animationDelay: '0ms' }}
        />
        <span
          className={`${barClass} rounded-full bg-pxs-accent shadow-[0_0_10px_rgba(var(--pxs-accent-rgb),0.45)] animate-pulse`}
          style={{ animationDuration: '900ms', animationDelay: '180ms' }}
        />
        <span
          className={`${barClass} rounded-full bg-pxs-accent shadow-[0_0_10px_rgba(var(--pxs-accent-rgb),0.45)] animate-pulse`}
          style={{ animationDuration: '900ms', animationDelay: '360ms' }}
        />
      </div>

      {label ? (
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#6B7280]">
          {label}
        </span>
      ) : (
        <span className="sr-only">Loading</span>
      )}
    </div>
  );
}
