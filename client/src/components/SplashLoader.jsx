import { useEffect, useState } from 'react';
import AppLoader from './AppLoader';
import PxsLogo from './PxsLogo';

export default function SplashLoader({
  isReady = false,
  appName = 'PXS',
  minDurationMs = 700,
}) {
  const [minElapsed, setMinElapsed] = useState(false);
  const [shouldRender, setShouldRender] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMinElapsed(true);
    }, minDurationMs);

    return () => clearTimeout(timer);
  }, [minDurationMs]);

  const isFadingOut = isReady && minElapsed;

  useEffect(() => {
    if (!isFadingOut) return undefined;

    const unmountTimer = setTimeout(() => {
      setShouldRender(false);
    }, 320);

    return () => clearTimeout(unmountTimer);
  }, [isFadingOut]);

  if (!shouldRender) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060608] transition-opacity duration-300 ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative flex flex-col items-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 h-28 w-44 rounded-full bg-[var(--pxs-accent)]/12 blur-3xl"
        />

        <PxsLogo
          variant="accent"
          aria-label={appName}
          className="relative h-9 w-auto"
        />

        <p className="relative mt-3 font-mono text-[10px] uppercase tracking-[0.2em] text-[#6B7280]">
          Personal Fitness Tracker
        </p>

        <div className="relative mt-8">
          <AppLoader size="sm" />
        </div>
      </div>
    </div>
  );
}
