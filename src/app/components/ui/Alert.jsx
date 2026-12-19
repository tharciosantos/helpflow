const VARIANTS = {
  error:
    'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300',
  success:
    'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  warning:
    'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300',
  info:
    'border-border-strong bg-subtle text-text-secondary',
};

export default function Alert({
  variant = 'info',
  role,
  className = '',
  children,
  ...props
}) {
  const computedRole = role ?? (variant === 'error' ? 'alert' : 'status');
  return (
    <div
      role={computedRole}
      className={`rounded-lg border px-3.5 py-2.5 text-sm ${VARIANTS[variant] ?? VARIANTS.info} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
