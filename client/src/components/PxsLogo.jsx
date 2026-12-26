export default function PxsLogo({
  variant = 'accent',
  className = 'h-6 w-auto',
  ...props
}) {
  const xFill = variant === 'plain' ? 'currentColor' : 'var(--pxs-accent)';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1000 260"
      fill="none"
      role="img"
      aria-label="PXS"
      className={`text-white select-none shrink-0 ${className}`}
      {...props}
    >
      {/* P */}
      <path
        d="M0 0H250L300 50V130L250 180H75V260H0V115H225V65H0Z"
        fill="currentColor"
      />
      {/* X */}
      <path
        d="M345 0H435L500 82L565 0H655L548 130L655 260H565L500 178L435 260H345L452 130Z"
        fill={xFill}
      />
      {/* S */}
      <path
        d="M750 0H1000V65H775V98H950L1000 148V210L950 260H700V195H925V162H750L700 112V50Z"
        fill="currentColor"
      />
    </svg>
  );
}
