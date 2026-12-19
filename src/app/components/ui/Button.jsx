'use client';

const VARIANTS = {
  primary:
    'bg-brand text-white hover:bg-brand-hover border border-transparent shadow-xs',
  secondary:
    'bg-surface text-text-primary border border-border-strong hover:bg-hover',
  ghost:
    'bg-transparent text-text-secondary border border-transparent hover:bg-hover hover:text-text-primary',
  danger:
    'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/30 hover:bg-red-600 hover:text-white hover:border-red-600',
};

const SIZES = {
  sm: 'h-8 px-2.5 text-xs',
  md: 'h-9 px-3.5 text-sm',
  lg: 'h-10 px-5 text-sm',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant] ?? VARIANTS.primary} ${SIZES[size] ?? SIZES.md} ${className}`}
      {...props}
    />
  );
}
