export function CharlexFlowLogo({ variant = 'dark', size = 'md' }) {
  const iconDim = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-9 h-9' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';
  const wordmarkColor = variant === 'light' ? 'text-white' : 'text-[#101828]';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconDim}
        aria-hidden="true"
      >
        <rect
          width="36"
          height="36"
          rx="9"
          fill={variant === 'light' ? '#1E293B' : '#101828'}
        />
        <path
          d="M10 13.5C10 11.567 11.567 10 13.5 10H26L22.5 14.5H14.5V21.5L10 25V13.5Z"
          fill="#FFFFFF"
        />
        <path
          d="M26 22.5C26 24.433 24.433 26 22.5 26H10L13.5 21.5H21.5V14.5L26 11V22.5Z"
          fill="#3867FF"
        />
      </svg>
      <span className={`font-display font-bold tracking-tight ${textSize} ${wordmarkColor}`}>
        Charlex Flow
      </span>
    </span>
  );
}
