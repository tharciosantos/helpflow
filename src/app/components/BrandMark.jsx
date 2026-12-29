import { LuHeadphones } from 'react-icons/lu';

const SIZES = {
  sm: { box: 'h-7 w-7 rounded-lg', icon: 15, text: 'text-lg' },
  md: { box: 'h-8 w-8 rounded-lg', icon: 17, text: 'text-lg' },
  lg: { box: 'h-12 w-12 rounded-xl', icon: 24, text: 'text-2xl' },
};

export default function BrandMark({
  size = 'md',
  showWordmark = true,
  className = '',
  wordmarkClassName = '',
}) {
  const s = SIZES[size] ?? SIZES.md;

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span
        className={`flex shrink-0 items-center justify-center bg-brand text-brand-foreground ${s.box}`}
        aria-hidden="true"
      >
        <LuHeadphones size={s.icon} />
      </span>
      {showWordmark && (
        <span className={`font-bold tracking-tight text-text-primary ${s.text} ${wordmarkClassName}`}>
          HelpFlow
        </span>
      )}
    </span>
  );
}
