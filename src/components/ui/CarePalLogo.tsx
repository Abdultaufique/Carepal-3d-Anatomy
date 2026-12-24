interface CarePalLogoProps {
  size?: 'sm' | 'md' | 'lg';
  subtitle?: string;
  showWordmark?: boolean;
}

const SIZE_MAP = {
  sm: { img: 'h-7 w-7 rounded-lg', title: 'text-sm', sub: 'text-[10px]' },
  md: { img: 'h-9 w-9 rounded-xl', title: 'text-sm', sub: 'text-[10px]' },
  lg: { img: 'h-11 w-11 rounded-2xl', title: 'text-xl', sub: 'text-xs' },
};

export function CarePalLogo({
  size = 'md',
  subtitle,
  showWordmark = true,
}: CarePalLogoProps) {
  const s = SIZE_MAP[size];

  return (
    <div className="inline-flex items-center gap-2.5">
      <img
        src="/favicon.svg"
        alt="CarePal logo"
        className={`${s.img} shrink-0 border border-[#1E88FF]/30 bg-[#060D1F] shadow-sm shadow-[#1E88FF]/20`}
      />
      {showWordmark && (
        <div>
          <div className={`${s.title} font-bold tracking-tight text-white leading-tight`}>
            CarePal <span className="text-[#1E88FF]">3D</span>
          </div>
          {subtitle && (
            <div className={`${s.sub} text-slate-400 leading-tight`}>{subtitle}</div>
          )}
        </div>
      )}
    </div>
  );
}
