'use client';

const VARIANTS = {
  primary:
    'bg-brand text-brand-foreground hover:bg-brand-hover border border-transparent',
  secondary:
    'bg-surface text-text-primary border border-border-strong hover:bg-hover',
  ghost:
    'bg-transparent text-text-secondary border border-transparent hover:bg-hover hover:text-text-primary',
  danger:
    'bg-error-soft text-error border border-error-border hover:bg-danger hover:text-danger-foreground hover:border-danger',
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
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant] ?? VARIANTS.primary} ${SIZES[size] ?? SIZES.md} ${className}`}
      {...props}
    />
  );
}
