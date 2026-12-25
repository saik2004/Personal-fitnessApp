export default function AppLoader({
  label = '',
  size = 'md',
  fullHeight = false,
  className = '',
}) {
  const barSizeClasses = {
    sm: 'w-[3px] h-3.5',
    md: 'w-[4px] h-5',
    lg: 'w-[5px] h-7',
  };

  const barClass = barSizeClasses[size] || barSizeClasses.md;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-2.5 ${
        fullHeight ? 'min-h-[45vh]' : 'py-6'
      } ${className}`}
    >
      <div className="flex items-center gap-1.5" aria-hidden="true">
        <span
          className={`${barClass} rounded-full bg-[#007BFF] animate-pulse`}
          style={{ animationDuration: '900ms', animationDelay: '0ms' }}
        />
        <span
          className={`${barClass} rounded-full bg-[#007BFF] animate-pulse`}
          style={{ animationDuration: '900ms', animationDelay: '180ms' }}
        />
        <span
          className={`${barClass} rounded-full bg-[#007BFF] animate-pulse`}
          style={{ animationDuration: '900ms', animationDelay: '360ms' }}
        />
      </div>

      {label ? (
        <span className="text-xs font-medium tracking-wide text-[#9CA3AF]">
          {label}
        </span>
      ) : (
        <span className="sr-only">Loading</span>
      )}
    </div>
  );
}
